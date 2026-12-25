import { type BatchCpuProfile, BATCH_CPU_PROFILES } from '../../core/duel-lab/cpu-profile';
import { CpuReplayService } from '../../core/duel-lab/cpu-replay.service';
import type { CpuReplaySeries } from '../../core/duel-lab/cpu-replay.models';
import {
  ChangeDetectionStrategy,
  Component,
  DestroyRef,
  computed,
  inject,
  signal,
} from '@angular/core';
import { toSignal } from '@angular/core/rxjs-interop';
import { AuthService } from '../../services/auth.service';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { ActivatedRoute, Router, RouterLink } from '@angular/router';
import { DecklistStore } from '../decklist/stores/decklist.store';
import { IntentWorkspaceService } from './intent-workspace.service';
import {
  PANEL_CATALOG,
  type PanelKind,
  type WorkspaceDefinition,
  type WorkspaceTheme,
} from './intent-contract';
import type { Decklist } from '../../models/decklist.model';
import { I18nService } from '../../services/i18n.service';
import {
  parseYdkeUrl,
  splitDeckIntoYdkeSections,
  ydkeSectionsToUrl,
} from '../../services/ydke.service';
import { type LabDeck, type ReferenceDeck, deckErrors } from '../../core/duel-lab/deck-engine';
import { planAnchor } from '../../core/duel-lab/anchor-planner';
import { cyclicPlan } from '../../core/duel-lab/cycle-construction';
import { ProtocolCatalogService } from '../../core/duel-lab/protocol-catalog.service';
import {
  type ProtocolSnapshot,
  resolveGoal,
  observedMonsterGoal,
  deckFromSections,
  suggestedMarkers,
} from '../../core/duel-lab/protocol-analysis';
import type { SimulationCard } from './intent-simulator';
import { hypergeometricPmf } from '../../utils/hypergeo.utils';
import {
  computeTypeStats,
  deckSections,
  sectionCardCount,
  splitDeckSections,
} from '../../utils/deck-card.utils';
import { INTENT_EXAMPLES, interpretIntentAction } from './intent-actions';
import { mainDeckSnapshot } from './intent-simulator';

@Component({
  selector: 'app-intent-workspace-page',
  standalone: true,
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [CommonModule, FormsModule, RouterLink],
  templateUrl: './intent-workspace.page.html',
  styleUrls: [
    './intent-workspace.page.surface.css',
    './intent-workspace.page.panels.css',
    './intent-workspace.page.css',
    './intent-workspace.protocol.css',
  ],
})
export class IntentWorkspacePage {
  private readonly router = inject(Router);
  private readonly cpuReplay = inject(CpuReplayService);
  private readonly route = inject(ActivatedRoute);
  private readonly i18n = inject(I18nService);
  private readonly destroy = inject(DestroyRef);
  protected readonly protocolEngine = inject(ProtocolCatalogService);
  protected readonly transferredDeck = signal<Decklist | null>(null);
  protected readonly transferredGoal = signal<number | null>(null);
  private readonly transferredSections = signal<LabDeck | null>(null);
  protected readonly protocolBusy = signal(false);
  protected readonly protocolError = signal('');
  protected readonly cpuChoice = signal<BatchCpuProfile>('rogue-goat');
  protected readonly cpuOptions = BATCH_CPU_PROFILES;
  protected readonly goalPolicy = signal(false);
  protected readonly opponentChoice = signal('');
  protected readonly duelCount = signal(4);
  private duelController: AbortController | null = null;
  protected readonly examples = INTENT_EXAMPLES;
  protected readonly store = inject(DecklistStore);
  protected readonly runtime = inject(IntentWorkspaceService);
  protected readonly panelCatalog = PANEL_CATALOG;
  protected readonly request = signal(
    'Prendi il mio mazzo e simula 10.000 mani iniziali. Mostrami le probabilità di pescata, le mani più frequenti e un grafico con tema scuro su due colonne.',
  );
  protected readonly modification = signal('');
  protected readonly deckSelection = signal(this.store.activeDecklistId() ?? '');
  protected readonly selectedStarters = signal<number[]>([]);
  protected readonly sampleIndex = signal(0);
  protected readonly errorMessage = signal('');
  protected readonly platformSession = toSignal(inject(AuthService).session$, {
    initialValue: null,
  });
  protected readonly planning = signal(false);
  protected readonly notice = signal('');
  protected readonly selectedDeck = computed<Decklist | null>(() =>
    this.transferredDeck()?.id === this.deckSelection()
      ? this.transferredDeck()
      : (this.store.decklists().find((d) => d.id === this.deckSelection()) ??
        this.store.activeDecklist()),
  );
  protected readonly deckCounts = computed(() => {
    const decks = splitDeckSections(this.selectedDeck()?.cards ?? []);
    return {
      main: sectionCardCount(decks.main),
      extra: sectionCardCount(decks.extra),
      side: sectionCardCount(decks.side),
    };
  });
  protected readonly showDeckAnalysis = signal(false);
  protected readonly deckAnalysis = computed(() =>
    deckSections(this.selectedDeck()?.cards ?? []).map(({ key, cards }) => ({
      name: key === 'main' ? 'Main Deck' : key === 'extra' ? 'Extra Deck' : 'Side Deck',
      copies: sectionCardCount(cards),
      distinct: new Set(cards.map((card) => card.id)).size,
      ...computeTypeStats(cards),
    })),
  );
  protected readonly candidateStarters = computed(() =>
    mainDeckSnapshot(this.selectedDeck()?.cards ?? []),
  );
  protected readonly visiblePanels = computed(
    () => this.runtime.active()?.panels.filter((p) => p.visible) ?? [],
  );
  protected readonly opponents = computed(() => {
    const data = this.protocolEngine.data(),
      refs = data?.opponents ?? [],
      seen = new Set<string>();
    const result: ReferenceDeck[] = [];
    for (const ref of refs) {
      const archetype = ref.archetype || ref.name.split(' - ')[0];
      if (!seen.has(archetype)) {
        seen.add(archetype);
        result.push(ref);
      }
    }
    const training = data?.trainingOpponents ?? [];
    return [...result.slice(0, 100 - training.length), ...training];
  });
  constructor() {
    this.destroy.onDestroy(() => this.duelController?.abort());
    const q = this.route.snapshot.queryParamMap;
    if (q.has('ydke'))
      void this.receiveAdaptive(
        q.get('ydke')!,
        q.get('name') ?? 'Adaptive variant',
        q.get('seedGoal'),
        q.get('markers'),
      );
    else if (this.runtime.active()?.protocol) {
      this.goalPolicy.set(this.runtime.active()?.protocol?.goalId != null);
      void this.loadProtocolOptions();
    }
  }
  protected tr(it: string, en: string): string {
    return this.i18n.lang() === 'it' ? it : en;
  }
  private async loadProtocolOptions(): Promise<void> {
    try {
      await this.protocolEngine.load();
      if (!this.opponentChoice()) this.opponentChoice.set(this.opponents()[0]?.id ?? '');
    } catch {
      this.protocolError.set(this.tr('Catalogo HAT non disponibile.', 'HAT catalog unavailable.'));
    }
  }
  private async receiveAdaptive(
    ydke: string,
    name: string,
    goalValue: string | null,
    markerValue: string | null,
  ): Promise<void> {
    this.planning.set(true);
    try {
      if (ydke.length > 3000) throw Error('YDKE non valido.');
      const sections = parseYdkeUrl(ydke);
      if (
        ydkeSectionsToUrl(sections) !== ydke ||
        sections.main.length > 60 ||
        sections.extra.length > 15 ||
        sections.side.length > 15
      )
        throw Error('YDKE non valido.');
      const data = await this.protocolEngine.load(),
        issues = deckErrors(sections, data.cards);
      if (issues.length)
        throw Error(
          'La variante deve superare la legalità HAT prima del trasferimento: ' +
            issues.slice(0, 3).join(', '),
        );
      const goalId = goalValue && /^\d{1,10}$/.test(goalValue) ? Number(goalValue) : null;
      const deck = deckFromSections(
        sections,
        data.cards,
        name.slice(0, 100) || 'Adaptive variant',
        'intent:' + crypto.randomUUID(),
      );
      this.transferredDeck.set(deck);
      this.transferredGoal.set(goalId);
      this.transferredSections.set(sections);
      this.deckSelection.set(deck.id);
      const anchor = goalId !== null ? data.cards.get(goalId) : undefined;
      const importedPlan = anchor
        ? planAnchor(anchor, data.cards, data.profiles, data.opponents)
        : null;
      const imported =
        markerValue === null ? null : markerValue === '' ? [] : markerValue.split(',').map(Number);
      if (
        imported !== null &&
        (!imported.every((id) => Number.isSafeInteger(id) && sections.main.includes(id)) ||
          imported.length > 60)
      )
        throw Error('Marker Adaptive non validi.');
      this.selectedStarters.set(
        imported === null
          ? (importedPlan?.markers.filter((id) => sections.main.includes(id)) ??
              suggestedMarkers(sections, data.profiles))
          : [...new Set(imported)],
      );
      this.request.set(
        'Protocollo HAT: analizza brick, starter e debolezze. Simula 1500 mani seed:64',
      );
      await this.runtime.create(this.request(), deck, this.selectedStarters(), 1500, {
        goalId,
        source: 'adaptive',
        deckSnapshot: sections,
      });
      this.notice.set(
        this.tr(
          'Variante Adaptive importata in una scrivania indipendente, senza salvare un nuovo mazzo.',
          'Adaptive variant imported into an independent workspace without saving a new deck.',
        ),
      );
      this.opponentChoice.set(this.opponents()[0]?.id ?? '');
      this.goalPolicy.set(goalId !== null);
      await this.router.navigate([], { relativeTo: this.route, queryParams: {}, replaceUrl: true });
    } catch (e) {
      this.errorMessage.set(e instanceof Error ? e.message : 'Import non valido.');
    } finally {
      this.planning.set(false);
    }
  }
  private async createProtocol(
    prompt: string,
    goalText: string | null,
    duels: number | null,
  ): Promise<void> {
    const data = await this.protocolEngine.load();
    let deck = this.selectedDeck(),
      goalId: number | null = null,
      source: ProtocolSnapshot['source'] = 'saved';
    let markers = this.selectedStarters();
    if (goalText) {
      const goal = resolveGoal(goalText, data.cards, data.aliases);
      if (!goal)
        throw Error(
          'Carta obiettivo HAT non trovata o ambigua. Usa il nome italiano/inglese completo, il passcode o C5.',
        );
      goalId = goal.id;
      const construction = cyclicPlan(goal, data.cards, data.profiles, data.opponents);
      const plan = construction.reference;
      const blueprint = construction.recommendation?.deck ?? plan.deck;
      if (!blueprint) {
        this.notice.set(
          this.tr(
            'Nessun prototipo verificato per questa carta. Aprila in Adaptive per costruire il mazzo manualmente.',
            'No supported blueprint for this card. Open Adaptive to build manually.',
          ),
        );
        await this.router.navigate(['/adaptive-lab'], { queryParams: { seed: goalId } });
        return;
      }
      // Enforce explicit exclusion rather than silently ignoring it.
      if (
        /\bsenza utopia\b|\bwithout utopia\b/i.test(prompt) &&
        [...blueprint.main, ...blueprint.extra].some((id) =>
          /utopia/i.test(data.cards.get(id)?.name ?? ''),
        )
      )
        throw Error('Il prototipo verificato non soddisfa l’esclusione Utopia.');
      deck = deckFromSections(
        blueprint,
        data.cards,
        goal.name +
          (construction.recommendation
            ? ' / ' + construction.recommendation.title + ' (experimental)'
            : ' · Adaptive'),
        'intent:' + crypto.randomUUID(),
      );
      source = 'blueprint';
      markers = construction.recommendation?.markers ?? plan.markers;
      this.transferredDeck.set(deck);
      this.transferredGoal.set(goalId);
      this.transferredSections.set(blueprint);
      this.deckSelection.set(deck.id);
      this.selectedStarters.set(markers);
    } else if (deck?.id === this.transferredDeck()?.id) {
      source = 'adaptive';
      goalId = this.transferredGoal();
    }
    if (!deck) throw Error('Seleziona un mazzo HAT o specifica una carta obiettivo.');
    const sections =
      (deck.id === this.transferredDeck()?.id ? this.transferredSections() : null) ??
      splitDeckIntoYdkeSections(deck.cards);
    if (!markers.length) markers = suggestedMarkers(sections, data.profiles);
    const workspace = await this.runtime.create(prompt, deck, markers, 1500, {
      goalId,
      source,
      deckSnapshot: sections,
    });
    this.opponentChoice.set(this.opponents()[0]?.id ?? '');
    this.goalPolicy.set(
      observedMonsterGoal(data.cards.get(goalId ?? -1)) !== null &&
        !/\b(?:senza|disattiva) (?:la )?cpu orientata\b/i.test(prompt),
    );
    this.notice.set(
      this.tr(
        'Protocollo creato con campione condiviso Adaptive. Nessuna modifica alle decklist originali.',
        'Protocol created using the shared Adaptive sample. Original decklists unchanged.',
      ),
    );
    if (duels !== null && workspace.protocol && this.opponentChoice()) {
      if (/\bcpu\s+hat(?:[- ]v1)?\b/i.test(prompt)) this.cpuChoice.set('hat-v1');
      this.duelCount.set(duels);
      await this.runProtocolMatch(workspace);
    }
  }
  protected async runProtocolMatch(workspace: WorkspaceDefinition): Promise<void> {
    if (this.protocolBusy() || !workspace.protocol) return;
    this.protocolError.set('');
    this.protocolBusy.set(true);
    const ctl = new AbortController();
    this.duelController = ctl;
    try {
      const data = await this.protocolEngine.load();
      const opponent =
        [...data.opponents, ...(data.trainingOpponents ?? [])].find(
          (d) => d.id === this.opponentChoice(),
        ) ?? this.opponents()[0];
      if (!opponent) throw Error('Avversario HAT non disponibile.');
      const count = Number(this.duelCount());
      const match = await this.protocolEngine.match(
        workspace.protocol,
        opponent,
        count,
        workspace.simulation.seed,
        ctl.signal,
        this.cpuChoice(),
        this.goalPolicy(),
      );
      if (!ctl.signal.aborted) this.runtime.storeMatch(workspace.id, match);
    } catch (e) {
      this.protocolError.set(
        ctl.signal.aborted
          ? this.tr('Simulazione interrotta.', 'Simulation cancelled.')
          : this.tr('Duelli non completati: ', 'Duels not completed: ') +
              (e instanceof Error ? e.message : 'Errore del bridge'),
      );
    } finally {
      if (this.duelController === ctl) {
        this.duelController = null;
        this.protocolBusy.set(false);
      }
    }
  }
  protected async openCpuReplay(series: CpuReplaySeries, index: number) {
    try {
      this.cpuReplay.select(series, index);
      await this.router.navigate(['/protocollo/replay'], { queryParams: { cpu: 1 } });
    } catch (e) {
      this.protocolError.set(String((e as Error).message));
    }
  }
  protected cancelMatch(): void {
    this.duelController?.abort();
  }
  protected async openProtocolStudio(w: WorkspaceDefinition): Promise<void> {
    if (!w.protocol) return;
    await this.router.navigate(['/protocollo'], {
      queryParams: {
        ydke: ydkeSectionsToUrl(w.protocol.deck),
        name: w.deckName,
        seedGoal: w.protocol.goalId,
        markers: w.protocol.markers.join(','),
      },
    });
  }
  protected async openAdaptive(w: WorkspaceDefinition): Promise<void> {
    if (!w.protocol) return;
    await this.router.navigate(['/adaptive-lab'], {
      queryParams: {
        ydke: ydkeSectionsToUrl(w.protocol.deck),
        name: w.deckName,
        seedGoal: w.protocol.goalId,
        markers: w.protocol.markers.join(','),
      },
    });
  }
  protected protocolRate(value: number | null): string {
    return value === null ? 'N/D' : this.percent(value);
  }
  protected reasonLabel(value: string): string {
    return (
      (
        {
          rankup: this.tr('Via Rank-Up', 'Rank-Up route'),
          direct: this.tr('Citazione diretta', 'Direct mention'),
          family: this.tr('Archetipo / famiglia', 'Archetype / family'),
          cohort: this.tr('Presenza in liste HAT', 'HAT list co-occurrence'),
          mechanic: this.tr('Interazione da verificare', 'Interaction to verify'),
          level: this.tr('Tipo e livello', 'Type and Level'),
          copy: this.tr('Aumenta copie', 'Increase copies'),
        } as Record<string, string>
      )[value] ?? value
    );
  }

  protected async create(): Promise<void> {
    if (this.planning()) return;
    this.errorMessage.set('');
    this.notice.set('');
    const deck = this.selectedDeck();
    this.planning.set(true);
    try {
      const action = interpretIntentAction(this.request());
      switch (action.kind) {
        case 'search':
          await this.router.navigate(['/search'], {
            queryParams: { q: action.query, ...action.filters },
          });
          return;
        case 'decks':
          await this.router.navigate(['/decklist'], {
            queryParams:
              action.action === 'list'
                ? {}
                : { tool: action.action, deckId: action.action === 'check' ? deck?.id : undefined },
          });
          return;
        case 'combo':
          await this.router.navigate([action.view === 'sheets' ? '/combo' : '/flow'], {
            queryParams: action.view === 'sheets' && deck ? { deckId: deck.id } : {},
          });
          return;
        case 'deck':
          if (!deck) throw new Error('Scegli o crea prima una decklist.');
          await this.router.navigate(['/decklist'], {
            queryParams: {
              deckId: deck.id,
              editor: '1',
              tool: action.action === 'edit' ? null : action.action,
            },
          });
          return;
        case 'deck-analysis':
          if (!deck) throw new Error('Scegli o crea prima una decklist.');
          this.showDeckAnalysis.set(true);
          this.notice.set('Composizione del mazzo calcolata dalle carte selezionate.');
          return;
        case 'protocol':
          await this.createProtocol(this.request(), action.goal, action.duels);
          this.sampleIndex.set(0);
          return;
        case 'workspace':
          if (!deck) throw new Error('Scegli o crea prima una decklist.');
          await this.runtime.create(this.request(), deck, this.selectedStarters());
      }
      this.sampleIndex.set(0);
      this.notice.set(
        'Ambiente creato e salvato nel browser. Puoi modificarlo, sospenderlo e riaprirlo.',
      );
    } catch (error) {
      this.errorMessage.set(
        error instanceof Error ? error.message : 'Simulazione non disponibile.',
      );
    } finally {
      this.planning.set(false);
    }
  }

  protected async modify(): Promise<void> {
    if (this.planning()) return;
    this.errorMessage.set('');
    this.notice.set('');
    if (!this.modification().trim()) return;
    this.planning.set(true);
    try {
      await this.runtime.modify(this.modification());
      this.notice.set('Composizione aggiornata e salvata.');
      this.modification.set('');
    } catch (error) {
      this.errorMessage.set(error instanceof Error ? error.message : 'Modifica non disponibile.');
    } finally {
      this.planning.set(false);
    }
  }

  protected chooseWorkspace(id: string): void {
    this.runtime.setActive(id);
    this.goalPolicy.set(this.runtime.active()?.protocol?.goalId != null);
    if (this.runtime.active()?.protocol) void this.loadProtocolOptions();
    this.sampleIndex.set(0);
    this.errorMessage.set('');
    this.notice.set('Ambiente ripristinato dalla memoria locale.');
  }

  protected async toggleCriterion(
    id: number,
    value: boolean,
    workspace: WorkspaceDefinition,
  ): Promise<void> {
    const current = workspace.simulation.starterIds;
    try {
      await this.runtime.updateCriterion(
        value ? [...current, id] : current.filter((candidate) => candidate !== id),
      );
    } catch (e) {
      this.errorMessage.set(e instanceof Error ? e.message : 'Errore Protocollo');
      return;
    }
    this.notice.set(
      'Criterio aggiornato: le statistiche sono state ricalcolate sullo stesso campione.',
    );
  }

  protected toggleBeforeCreate(id: number, value: boolean): void {
    this.selectedStarters.update((ids) =>
      value ? [...ids, id] : ids.filter((candidate) => candidate !== id),
    );
  }

  protected setTheme(value: WorkspaceTheme): void {
    this.runtime.updatePresentation({ theme: value });
  }
  protected setScale(value: WorkspaceDefinition['scale']): void {
    this.runtime.updatePresentation({ scale: value });
  }
  protected setColumns(value: number | string): void {
    const count = Number(value);
    if (count === 1 || count === 2 || count === 3)
      this.runtime.updatePresentation({ columns: count });
  }

  protected async drawAgain(): Promise<void> {
    try {
      await this.runtime.rerun();
    } catch (e) {
      this.errorMessage.set(e instanceof Error ? e.message : 'Errore Protocollo');
      return;
    }
    this.sampleIndex.set(0);
    this.notice.set('Nuova simulazione eseguita e salvata.');
  }

  protected deleteCurrent(): void {
    const active = this.runtime.active();
    if (
      active &&
      confirm(`Eliminare l'ambiente «${active.name}»? La decklist rimarrà invariata.`)
    ) {
      this.runtime.deleteWorkspace(active.id);
    }
  }

  protected exampleHand(workspace: WorkspaceDefinition): readonly number[] {
    return workspace.simulation.exampleHands.at(this.sampleIndex()) ?? [];
  }

  protected cardById(workspace: WorkspaceDefinition, id: number): SimulationCard | undefined {
    return workspace.cards.find((card) => card.id === id);
  }
  protected percent(value: number): string {
    return (value * 100).toLocaleString('it-IT', { maximumFractionDigits: 2 }) + '%';
  }
  protected percentage(value: number): number {
    return Math.min(100, Math.max(0, value * 100));
  }
  protected drawPercent(value: number, samples: number): string {
    return this.percent(value / samples);
  }
  protected hasStarter(workspace: WorkspaceDefinition, id: number): boolean {
    return workspace.simulation.starterIds.includes(id);
  }
  protected panelLabel(kind: PanelKind): string {
    return PANEL_CATALOG.find((p) => p.kind === kind)?.title ?? kind;
  }
  protected appearanceCount(workspace: WorkspaceDefinition): number {
    return workspace.simulation.appearances.length;
  }
  protected humanDate(value: string): string {
    return new Date(value).toLocaleString('it-IT');
  }
  protected exactBrickRate(workspace: WorkspaceDefinition): number | null {
    const { starterIds, deckSize, handSize } = workspace.simulation;
    if (!starterIds.length) return null;
    const copies = workspace.cards.reduce(
      (total, card) => total + (starterIds.includes(card.id) ? card.quantity : 0),
      0,
    );
    return hypergeometricPmf(deckSize, copies, handSize, 0);
  }
}
