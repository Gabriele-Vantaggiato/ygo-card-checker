import { DuelLearningService } from './duel-learning.service';
import { validTrainingOpponents } from './training-opponents';
import { type BatchCpuProfile, supportedBatchProfiles } from './cpu-profile';
import { replaySeriesFromReport } from './cpu-replay.models';
import { Injectable, inject, signal } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { firstValueFrom, forkJoin } from 'rxjs';
import { type LabCard, type ReferenceDeck, buildHatCatalog, deckErrors } from './deck-engine';
import type { BanlistSnapshot, YgoFormat } from '../../models/ygo-format.model';
import type { FormatLegalityIndex } from '../../models/card-knowledge.model';
import type { SearchDictionary } from '../../models/search-dictionary.model';
import type { SemanticCardProfile } from '../../models/semantic-card.model';
import {
  observedMonsterGoal,
  type ProtocolCatalog,
  type ProtocolSnapshot,
  type ProtocolMatch,
} from './protocol-analysis';
import { duelBridgeUrl } from './bridge-endpoint';
const LOOPBACK = duelBridgeUrl();
@Injectable({ providedIn: 'root' })
export class ProtocolCatalogService {
  private readonly learning = inject(DuelLearningService);
  private readonly http = inject(HttpClient);
  readonly data = signal<ProtocolCatalog | null>(null);
  private pending: Promise<ProtocolCatalog> | null = null;
  load(): Promise<ProtocolCatalog> {
    if (this.data()) return Promise.resolve(this.data()!);
    if (this.pending) return this.pending;
    this.pending = firstValueFrom(
      forkJoin({
        dictionary: this.http.get<SearchDictionary>(
          '/assets/data/card-knowledge/search-dictionary.json',
        ),
        cards: this.http.get<Omit<LabCard, 'max'>[]>('/assets/data/deck-builder/catalog.json'),
        roster: this.http.get<{ roster: Record<string, Pick<LabCard, 'tcgDate' | 'imageSmall'>> }>(
          '/assets/data/card-knowledge/roster.json',
        ),
        semantic: this.http.get<{ profiles: Record<string, SemanticCardProfile> }>(
          '/assets/data/card-knowledge/semantic.json',
        ),
        list: this.http.get<BanlistSnapshot>('/assets/data/banlists/hat-2014-04.json'),
        indexed: this.http.get<FormatLegalityIndex>(
          '/assets/data/card-knowledge/format-legality.json',
        ),
        formats: this.http.get<YgoFormat[]>('/assets/data/formats.json'),
        refs: this.http.get<{ decks: ReferenceDeck[] }>('/assets/data/deck-roulette/hat.json'),
      }),
    )
      .then(({ cards, roster, semantic, list, indexed, formats, refs, dictionary }) => {
        const format = formats.find((x) => x.id === 'hat');
        if (!format?.cardPoolEndDate || list.id !== 'hat-2014-04')
          throw Error('Dati HAT non corrispondenti.');
        const catalog = buildHatCatalog(
          cards,
          roster.roster,
          list,
          indexed,
          format.cardPoolEndDate,
        );
        if (!catalog.size) throw Error('Catalogo HAT non disponibile.');
        const opponents = refs.decks
          .map((x) => ({ ...x, side: x.side ?? [], extra: x.extra ?? [] }))
          .filter((x) => !deckErrors(x, catalog).length);
        const data = {
          cards: catalog,
          aliases: dictionary.italian,
          families: dictionary.sets,
          profiles: new Map(Object.entries(semantic.profiles).map(([id, p]) => [Number(id), p])),
          opponents,
          trainingOpponents: validTrainingOpponents(catalog),
        };
        this.data.set(data);
        return data;
      })
      .finally(() => (this.pending = null));
    return this.pending;
  }
  async match(
    snapshot: ProtocolSnapshot,
    opponent: ReferenceDeck,
    games: number,
    seed: number,
    signal: AbortSignal,
    cpuProfile: BatchCpuProfile = 'rogue-goat',
    goalPolicy = false,
  ): Promise<ProtocolMatch> {
    if (!Number.isInteger(games) || games < 2 || games > 10 || games % 2 !== 0)
      throw Error('Scegli 2–10 duelli (numero pari).');
    const data = await this.load();
    if (deckErrors(snapshot.deck, data.cards).length || deckErrors(opponent, data.cards).length)
      throw Error('Lista non valida HAT.');
    let check: Response;
    try {
      check = await fetch(LOOPBACK + '/health', {
        credentials: 'omit',
        cache: 'no-store',
        signal: AbortSignal.any([signal, AbortSignal.timeout(6000)]),
      });
    } catch (error) {
      if (signal.aborted) throw error;
      throw Error(
        'Bridge locale non disponibile. Avvia il motore EDOPro sul PC per i duelli CPU; l’analisi delle mani resta disponibile.',
      );
    }
    if (!check.ok) throw Error('Bridge locale non disponibile.');
    const health = await check.json();
    if (!health.ok) throw Error('Motore locale non pronto.');
    // Require explicit profile support. Never silently label the upstream GOAT CPU as HAT.
    if (!supportedBatchProfiles(health.cpuProfiles).some((p) => p.id === cpuProfile))
      throw Error('Il bridge locale non supporta il profilo CPU selezionato.');
    const observableGoal = observedMonsterGoal(data.cards.get(snapshot.goalId ?? -1));
    const response = await fetch(LOOPBACK + '/simulate', {
      method: 'POST',
      credentials: 'omit',
      headers: { 'Content-Type': 'application/json' },
      signal: AbortSignal.any([signal, AbortSignal.timeout(195000)]),
      body: JSON.stringify({
        deck: snapshot.deck,
        opponent: { main: opponent.main, extra: opponent.extra, side: opponent.side },
        seed,
        games,
        goalId: observableGoal,
        goalPolicy: goalPolicy && observableGoal !== null,
        cpuProfile,
        opponentCpuProfile: 'rogue-goat',
      }),
    });
    const body = await response.json();
    if (!response.ok || !['complete', 'partial'].includes(body.status))
      throw Error(String(body.error ?? 'Simulazione non completata').slice(0, 180));
    const { wins, losses, draws, capped, failed, played } = body;
    if (
      ![wins, losses, draws, capped, failed, played].every((n) => Number.isInteger(n) && n >= 0) ||
      wins + losses + draws !== played ||
      played + capped + failed !== games ||
      body.seed !== seed ||
      body.games !== games
    )
      throw Error('Report del motore non valido.');
    if (
      body.cpuProfile !== cpuProfile ||
      body.opponentCpuProfile !== 'rogue-goat' ||
      body.goalPolicy !== (goalPolicy && observableGoal !== null)
    )
      throw Error('Il motore non ha confermato il profilo CPU richiesto.');
    this.learning.record(snapshot.deck, opponent, body);
    const goalRate = body.goalRate;
    const replay = replaySeriesFromReport(
      {
        source: 'intent',
        label: snapshot.goalName ?? 'Protocollo HAT',
        deck: snapshot.deck,
        opponent,
        opponentName: opponent.name,
      },
      body,
    );
    return {
      opponentId: opponent.id,
      opponentName: opponent.name,
      cpuProfile,
      goalPolicy: body.goalPolicy === true,
      engineVersion: String(health.engineVersion ?? 'unknown'),
      seed,
      games,
      wins,
      losses,
      draws,
      capped,
      failed,
      played,
      winRate: played ? wins / played : null,
      goalRate: typeof goalRate === 'number' && goalRate >= 0 && goalRate <= 1 ? goalRate : null,
      ...(replay ? { replay } : {}),
      averageTurns:
        typeof body.averageTurns === 'number' && body.averageTurns >= 0 ? body.averageTurns : null,
    };
  }
}
