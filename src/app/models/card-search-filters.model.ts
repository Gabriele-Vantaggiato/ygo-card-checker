import { normalizeChoices } from './filter-selection';
import { validEvidenceFilter } from './public-effect-evidence.model';
import { CYCLE_OPTIONS } from '../core/duel-lab/cycle-options';
export interface CardSearchFilters {
  type?: string;
  race?: string;
  attribute?: string;
  level?: string;
  atk?: string;
  def?: string;
  archetype?: string;
}
export const SEARCH_FILTER_KEYS = [
  'type',
  'race',
  'attribute',
  'level',
  'atk',
  'def',
  'archetype',
] as const;
export function normalizeSearchFilters(filters: CardSearchFilters): CardSearchFilters {
  const result: CardSearchFilters = {};
  for (const key of SEARCH_FILTER_KEYS) {
    const value = filters[key]?.trim();
    if (!value) continue;
    if (['level', 'atk', 'def'].includes(key) && !/^\d+$/.test(value)) continue;
    result[key] = value;
  }
  return result;
}

export interface AdvancedCardSearchFilters {
  type?: string;
  race?: string;
  attribute?: string;
  archetype?: string;
  categoryTag?: string;
  nativeType?: string;
  nativeCategory?: string;
  cycleProfile?: string;
  nativeEvidence?: string;
  setcode?: string;
  nameTerms?: string;
  legalOnly?: string;
  sort?: string;
  scaleMin?: number;
  scaleMax?: number;
  levels?: string;
  levelMin?: number;
  levelMax?: number;
  atkMin?: number;
  atkMax?: number;
  defMin?: number;
  defMax?: number;
}

export const ADVANCED_STRING_KEYS = [
  'type',
  'race',
  'attribute',
  'archetype',
  'categoryTag',
  'nativeType',
  'nativeCategory',
  'cycleProfile',
  'nativeEvidence',
  'setcode',
  'nameTerms',
  'legalOnly',
  'sort',
  'levels',
] as const;
const ADVANCED_RANGE_PAIRS = [
  ['levelMin', 'levelMax'],
  ['atkMin', 'atkMax'],
  ['defMin', 'defMax'],
  ['scaleMin', 'scaleMax'],
] as const;

export function normalizeAdvancedSearchFilters(
  filters: AdvancedCardSearchFilters,
): AdvancedCardSearchFilters {
  const result: AdvancedCardSearchFilters = {};
  for (const key of ADVANCED_STRING_KEYS) {
    const value = filters[key]?.trim();
    if (!value) continue;
    if (
      key === 'setcode' &&
      (!/^\d{1,5}$/.test(value) || Number(value) < 1 || Number(value) > 65535)
    )
      continue;
    if (key === 'nameTerms' && (value.length > 120 || !/[\p{L}\p{N}]/u.test(value))) continue;
    if (key === 'legalOnly' && value !== 'yes') continue;
    if (key === 'sort' && !['atk', 'level', 'def'].includes(value)) continue;
    if (['type', 'race', 'attribute', 'nativeType', 'nativeCategory', 'levels'].includes(key)) {
      const valid = (x: string) =>
        key === 'nativeType'
          ? /^mdpro:type:\d+$/.test(x)
          : key === 'nativeCategory'
            ? /^mdpro:category:\d+$/.test(x)
            : key === 'levels'
              ? /^(?:[0-9]|1[0-3])$/.test(x)
              : x.length <= 80;
      const choices = normalizeChoices(value, valid);
      if (choices) result[key] = choices;
      continue;
    }
    if (key === 'nativeEvidence' && !validEvidenceFilter(value)) continue;
    if (key === 'cycleProfile' && !CYCLE_OPTIONS.some((o) => o.value === value)) continue;

    result[key] = value;
  }
  for (const [minKey, maxKey] of ADVANCED_RANGE_PAIRS) {
    let min = filters[minKey];
    let max = filters[maxKey];
    if (min !== undefined && (!Number.isFinite(min) || min < 0)) min = undefined;
    if (max !== undefined && (!Number.isFinite(max) || max < 0)) max = undefined;
    if (min !== undefined && max !== undefined && min > max) {
      [min, max] = [max, min];
    }
    if (min !== undefined) result[minKey] = min;
    if (max !== undefined) result[maxKey] = max;
  }
  return result;
}

export function hasActiveAdvancedFilters(filters: AdvancedCardSearchFilters): boolean {
  return Object.keys(normalizeAdvancedSearchFilters(filters)).length > 0;
}

export function readAdvancedSearchParams(params: {
  get(name: string): string | null;
}): AdvancedCardSearchFilters {
  const filters: AdvancedCardSearchFilters = {};
  for (const key of ADVANCED_STRING_KEYS) {
    const value = params.get(key)?.trim();
    if (
      value &&
      value.length <=
        (['type', 'race', 'attribute', 'nativeType', 'nativeCategory', 'levels'].includes(key)
          ? 512
          : 120)
    )
      filters[key] = value;
  }
  for (const keys of ADVANCED_RANGE_PAIRS) {
    for (const key of keys) {
      const value = params.get(key);
      if (value && /^\d{1,5}$/.test(value)) filters[key] = Number(value);
    }
  }
  return normalizeAdvancedSearchFilters(filters);
}
