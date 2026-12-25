/** Batch-only profile registry. Interactive Arena keeps its existing choices. */
export const BATCH_CPU_PROFILES = [
  { id: 'rogue-goat', label: 'Rogue GOAT', experimental: false },
  { id: 'hat-v1', label: 'HAT v1', experimental: true },
  { id: 'hat-tactical-v1', label: 'HAT Tactical v1', experimental: true },
  { id: 'hat-tactical-v2', label: 'HAT Tactical v2 (replay)', experimental: true },
  { id: 'hat-dark-world-v1', label: 'Dark World', experimental: true },
  { id: 'hat-scrap-v1', label: 'Scrap', experimental: true },
  { id: 'hat-astral-v1', label: 'Astral Rank-Up', experimental: true },
] as const;
export type BatchCpuProfile = (typeof BATCH_CPU_PROFILES)[number]['id'];
export function isBatchCpuProfile(value: unknown): value is BatchCpuProfile {
  return typeof value === 'string' && BATCH_CPU_PROFILES.some((p) => p.id === value);
}
export function supportedBatchProfiles(advertised: unknown) {
  const values = Array.isArray(advertised) ? advertised : [];
  return BATCH_CPU_PROFILES.filter(
    (p) =>
      p.id === 'rogue-goat' ||
      values.some((v) => v === p.id || (v && typeof v === 'object' && 'id' in v && v.id === p.id)),
  );
}
