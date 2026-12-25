// Format policy registry. A profile augments the upstream legal-choice CPU, never the rule engine.
import { hatChoice, createHatMemory } from './hat-policy.mjs';
import { tacticalChoice, createTacticalMemory } from './tactical-policy.mjs';
import {
  DECLARATIVE_PROFILES,
  STRATEGY_BY_ID,
  createDeclarativePolicy,
} from './declarative-policy.mjs';

export const CPU_PROFILES = Object.freeze([
  Object.freeze({
    id: 'rogue-goat',
    label: 'Rogue CPU (GOAT-tuned)',
    format: 'hat',
    status: 'baseline',
  }),
  Object.freeze({ id: 'hat-v1', label: 'HAT CPU v1', format: 'hat', status: 'experimental' }),
  Object.freeze({
    id: 'hat-tactical-v1',
    label: 'HAT Tactical v1',
    format: 'hat',
    status: 'experimental',
  }),
  Object.freeze({
    id: 'hat-tactical-v2',
    label: 'HAT Tactical v2 (replay)',
    format: 'hat',
    status: 'experimental',
  }),
  ...DECLARATIVE_PROFILES.map((p) =>
    Object.freeze({
      id: p.id,
      label: p.label,
      format: 'hat',
      status: 'experimental',
      strategySchema: p.version,
      archetype: p.archetype,
    }),
  ),
]);
export function validatedCpuProfile(id, label = 'cpuProfile') {
  const value = id ?? 'rogue-goat';
  if (!CPU_PROFILES.some((profile) => profile.id === value))
    throw Error(label + ' must be ' + CPU_PROFILES.map((p) => p.id).join(' or '));
  return value;
}
export function createPolicy(id) {
  // Additional formats can be registered independently after their own pool, rules and benchmarks.
  id = validatedCpuProfile(id);
  if (id === 'hat-tactical-v1') return { choose: tacticalChoice, memory: createTacticalMemory() };
  if (id === 'hat-tactical-v2')
    return { choose: tacticalChoice, memory: createTacticalMemory(true) };
  if (Object.hasOwn(STRATEGY_BY_ID, id)) return createDeclarativePolicy(STRATEGY_BY_ID[id]);
  return id === 'hat-v1'
    ? { choose: hatChoice, memory: createHatMemory() }
    : { choose: () => null, memory: null };
}
