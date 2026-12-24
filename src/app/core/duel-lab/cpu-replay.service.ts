import { Injectable, signal } from '@angular/core';
import { duelBridgeUrl } from './bridge-endpoint';
import {
  type CpuReplaySelection,
  type CpuReplaySeries,
  type CpuReplayReport,
  validReplaySelection,
  validReplayTrace,
  replayRows,
  compareOutcome,
} from './cpu-replay.models';
const KEY = 'ygo-cpu-replay-selection-v1';
@Injectable({ providedIn: 'root' })
export class CpuReplayService {
  readonly selection = signal<CpuReplaySelection | null>(this.read());
  readonly report = signal<CpuReplayReport | null>(null);
  private read(): CpuReplaySelection | null {
    try {
      const item = JSON.parse(sessionStorage.getItem(KEY) ?? 'null');
      return validReplaySelection(item) ? item : null;
    } catch {
      return null;
    }
  }
  select(series: CpuReplaySeries, index: number): void {
    const x = { series, index };
    if (!validReplaySelection(x)) throw Error('Replay non riproducibile: dati originali mancanti.');
    this.selection.set(x);
    this.report.set(null);
    try {
      sessionStorage.setItem(KEY, JSON.stringify(x));
    } catch {}
  }
  choose(index: number): void {
    const x = this.selection();
    if (x) this.select(x.series, index);
  }
  async replay(signal: AbortSignal): Promise<CpuReplayReport> {
    const selected = this.selection();
    if (!selected) throw Error('Seleziona un duello CPU in Adaptive o Intent.');
    const { series: s, index } = selected,
      expected = s.rows[index];
    const base = duelBridgeUrl();
    const healthResp = await fetch(base + '/health', {
      credentials: 'omit',
      cache: 'no-store',
      signal: AbortSignal.any([signal, AbortSignal.timeout(6000)]),
    });
    if (!healthResp.ok) throw Error('Bridge locale non disponibile.');
    const health = await healthResp.json();
    if (!health.replaySupported) throw Error('Il bridge locale non supporta ancora il replay CPU.');
    if (
      health.engineVersion !== s.engineVersion ||
      health.simulationSignature !== s.simulationSignature
    )
      throw Error(
        'Il motore o la CPU sono cambiati dopo la simulazione originale. Esegui un nuovo batch.',
      );
    const response = await fetch(base + '/replay', {
      method: 'POST',
      credentials: 'omit',
      headers: { 'Content-Type': 'application/json' },
      signal: AbortSignal.any([signal, AbortSignal.timeout(195000)]),
      body: JSON.stringify({
        deck: s.deck,
        opponent: s.opponent,
        games: 1,
        seed: expected.seed,
        replay: { seat: expected.testedSeat },
        goalId: s.goalId,
        goalPolicy: s.goalPolicy,
        cpuProfile: s.cpuProfile,
        opponentCpuProfile: s.opponentCpuProfile,
        maxTurns: s.maxTurns,
        maxDecisions: s.maxDecisions,
      }),
    });
    const body = await response.json();
    if (
      !response.ok ||
      body.replay !== true ||
      body.games !== 1 ||
      body.cpuProfile !== s.cpuProfile ||
      body.opponentCpuProfile !== s.opponentCpuProfile ||
      !Array.isArray(body.results) ||
      body.results.length !== 1
    )
      throw Error('Risposta replay non valida: ' + String(body.error ?? '').slice(0, 160));
    const [outcome] = replayRows(body.results);
    if (!outcome)
      throw Error('Il motore si è fermato prima di registrare una sequenza verificabile.');
    if (
      body.engineVersion !== s.engineVersion ||
      body.simulationSignature !== s.simulationSignature
    )
      throw Error('Il motore è cambiato durante il replay.');
    const raw = body.results[0].trace;
    if (raw && !validReplayTrace(raw, expected.testedSeat))
      throw Error('Sequenza replay non valida o non visibile.');
    const trace = raw ?? null,
      issues = compareOutcome(expected, outcome);
    const report = {
      engineVersion: body.engineVersion,
      simulationSignature: body.simulationSignature,
      outcome,
      trace,
      matched: issues.length === 0,
      issues,
    };
    if (this.selection() === selected && !signal.aborted) this.report.set(report);
    return report;
  }
}
