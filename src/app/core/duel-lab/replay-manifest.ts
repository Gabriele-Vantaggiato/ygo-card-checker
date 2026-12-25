import { type CpuReplaySelection, replayRows, validReplaySelection } from './cpu-replay.models';

/** Reproducible CPU test setup, not a savegame or a live-opponent replay. */
export type ReplayManifest = {
  schema: 'ygocc.cpu-scenario.v1';
  format: 'HAT';
  selection: CpuReplaySelection;
};
export function buildReplayManifest(value: unknown): ReplayManifest | null {
  if (!validReplaySelection(value)) return null;
  const { series: s, index } = value;
  const deck = (d: typeof s.deck) => ({
    main: [...d.main],
    extra: [...d.extra],
    side: [...d.side],
  });
  return {
    schema: 'ygocc.cpu-scenario.v1',
    format: 'HAT',
    selection: {
      index,
      series: {
        source: s.source,
        label: s.label,
        deck: deck(s.deck),
        opponent: deck(s.opponent),
        opponentName: s.opponentName,
        cpuProfile: s.cpuProfile,
        opponentCpuProfile: s.opponentCpuProfile,
        goalId: s.goalId,
        goalPolicy: s.goalPolicy,
        engineVersion: s.engineVersion,
        simulationSignature: s.simulationSignature,
        maxTurns: s.maxTurns,
        maxDecisions: s.maxDecisions,
        rows: replayRows(s.rows),
      },
    },
  };
}
export function readReplayManifest(text: string): CpuReplaySelection | null {
  if (text.length > 200_000) return null;
  try {
    const value = JSON.parse(text);
    if (value?.schema !== 'ygocc.cpu-scenario.v1' || value.format !== 'HAT') return null;
    return buildReplayManifest(value.selection)?.selection ?? null;
  } catch {
    return null;
  }
}
