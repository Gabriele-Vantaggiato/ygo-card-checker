import { CYCLE_FACTS } from './cycle-facts.generated';
import { matchesCycleFlag } from './cycle-options';
export { Cycle, CYCLE_OPTIONS } from './cycle-options';
export const cycle = (id: number, flag: number) => !!((CYCLE_FACTS[id]?.[0] ?? 0) & flag);
export function matchesCycleProfile(id: number, value: string): boolean {
  return matchesCycleFlag(CYCLE_FACTS[id]?.[0], value);
}
