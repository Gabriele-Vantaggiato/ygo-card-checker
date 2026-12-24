// Format policy registry. A profile augments the upstream legal-choice CPU, never the rule engine.
import { hatChoice, createHatMemory } from './hat-policy.mjs';

export const CPU_PROFILES = Object.freeze([
  Object.freeze({
    id: 'rogue-goat',
    label: 'Rogue CPU (GOAT-tuned)',
    format: 'hat',
    status: 'baseline',
  }),
  Object.freeze({ id: 'hat-v1', label: 'HAT CPU v1', format: 'hat', status: 'experimental' }),
]);
export function validatedCpuProfile(id, label = 'cpuProfile') {
  const value = id ?? 'rogue-goat';
  if (!CPU_PROFILES.some((profile) => profile.id === value))
    throw Error(label + ' must be ' + CPU_PROFILES.map((p) => p.id).join(' or '));
  return value;
}
export function createPolicy(id) {
  // Additional formats can be registered independently after their own pool, rules and benchmarks.
  validatedCpuProfile(id);
  return id === 'hat-v1'
    ? { choose: hatChoice, memory: createHatMemory() }
    : { choose: () => null, memory: null };
}
