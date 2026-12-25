import { matchChoice } from '../models/filter-selection';
import { matchesPublicEffectEvidence } from '../models/public-effect-evidence.model';
import { matchesCycleFlag } from '../core/duel-lab/cycle-options';
import { Injectable, inject } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable, shareReplay, catchError, of, map } from 'rxjs';
import {
  SearchDictionary,
  isSetMember,
  normalizeSearchText,
  matchesNameTerms,
} from '../models/search-dictionary.model';
import type { CardKnowledgeRosterMember } from '../models/card-knowledge.model';
import { NativeMetadataIndex, matchesNativeFilter } from '../models/native-metadata.model';
import {
  AdvancedCardSearchFilters,
  normalizeAdvancedSearchFilters,
} from '../models/card-search-filters.model';

export interface SearchIndexEntry {
  id: number;
  name: string;
  type: string;
  race: string | null;
  attribute: string | null;
  level: number | null;
  atk: number | null;
  def: number | null;
  archetype: string | null;
  desc: string;
  tags: string[];
}

const INDEX_URL = 'assets/data/card-knowledge/search-index.json';

@Injectable({ providedIn: 'root' })
export class CardSearchIndexService {
  private readonly http = inject(HttpClient);
  private index$: Observable<SearchIndexEntry[]> | null = null;
  private dictionary$: Observable<SearchDictionary | null> | null = null;
  private roster$: Observable<Record<string, CardKnowledgeRosterMember>> | null = null;
  loadRoster$() {
    return (this.roster$ ??= this.http
      .get<{
        roster: Record<string, CardKnowledgeRosterMember>;
      }>('assets/data/card-knowledge/roster.json')
      .pipe(
        map((x) => x.roster),
        catchError(() => of({})),
        shareReplay({ bufferSize: 1, refCount: false }),
      ));
  }
  loadDictionary$(): Observable<SearchDictionary | null> {
    return (this.dictionary$ ??= this.http
      .get<SearchDictionary>('assets/data/card-knowledge/search-dictionary.json')
      .pipe(
        catchError(() => of(null)),
        shareReplay({ bufferSize: 1, refCount: false }),
      ));
  }

  loadIndex$(): Observable<SearchIndexEntry[]> {
    if (!this.index$) {
      this.index$ = this.http
        .get<SearchIndexEntry[]>(INDEX_URL)
        .pipe(shareReplay({ bufferSize: 1, refCount: false }));
    }
    return this.index$;
  }

  filterIndex(
    entries: readonly SearchIndexEntry[],
    query: string,
    filters: AdvancedCardSearchFilters,
    metadata?: NativeMetadataIndex | null,
    dictionary?: SearchDictionary | null,
    nameOnly = false,
    allowed?: ReadonlySet<number>,
  ): number[] {
    const trimmedQuery = normalizeSearchText(query.trim());

    const matches = entries.filter((entry) => {
      if (allowed && !allowed.has(entry.id)) return false;
      if (
        filters.nameTerms &&
        !matchesNameTerms(entry.name, filters.nameTerms) &&
        !matchesNameTerms(dictionary?.italian[entry.id] ?? '', filters.nameTerms)
      )
        return false;
      if (trimmedQuery) {
        const nameMatch =
          normalizeSearchText(entry.name).includes(trimmedQuery) ||
          normalizeSearchText(dictionary?.italian[entry.id] ?? '').includes(trimmedQuery) ||
          String(entry.id) === trimmedQuery;
        const descMatch = !nameOnly && normalizeSearchText(entry.desc).includes(trimmedQuery);
        if (!nameMatch && !descMatch) return false;
      }
      return matchesAdvancedFilters(entry, filters, metadata);
    });

    return matches
      .sort((a, b) => {
        const key = filters.sort;
        if (key === 'atk' || key === 'def' || key === 'level') {
          const n = (x: SearchIndexEntry) =>
            key === 'level' ? (metadata?.entries[x.id]?.[2]?.[5] ?? x.level ?? -1) : (x[key] ?? -1);
          const delta = n(b) - n(a);
          if (delta) return delta;
        }
        return a.name.localeCompare(b.name) || a.id - b.id;
      })
      .map((entry) => entry.id);
  }

  sortIdsWithin(entries: readonly SearchIndexEntry[], ids: ReadonlySet<number>): number[] {
    return entries
      .filter((entry) => ids.has(entry.id))
      .sort((a, b) => a.name.localeCompare(b.name))
      .map((entry) => entry.id);
  }
}

/**
 * Konami's official English card text switched from spelling out "Graveyard" (pre-~2020
 * cards) to the abbreviated "GY" (modern cards). Canonicalizing both to the same form lets
 * a search for either wording match cards printed with the other.
 */

function inRange(
  value: number | null | undefined,
  min: number | undefined,
  max: number | undefined,
): boolean {
  if (min === undefined && max === undefined) return true;
  if (value === null || value === undefined) return false;
  if (min !== undefined && value < min) return false;
  if (max !== undefined && value > max) return false;
  return true;
}

interface FilterableCard {
  id?: number;
  type: string;
  race?: string | null;
  attribute?: string | null;
  archetype?: string | null;
  level?: number | null;
  atk?: number | null;
  def?: number | null;
  tags?: string[];
}

export function matchesAdvancedFilters(
  card: FilterableCard,
  filters: AdvancedCardSearchFilters,
  metadata?: NativeMetadataIndex | null,
): boolean {
  const normalized = normalizeAdvancedSearchFilters(filters);
  if (
    normalized.nativeEvidence &&
    !matchesPublicEffectEvidence(
      metadata?.publicComparison,
      card.id ?? 0,
      normalized.nativeEvidence,
    )
  )
    return false;
  if (
    normalized.cycleProfile &&
    !matchesCycleFlag(metadata?.cycleFacts?.[card.id ?? 0]?.[0], normalized.cycleProfile)
  )
    return false;
  if (!matchChoice(normalized.type, (x) => card.type === x)) return false;
  if (!matchChoice(normalized.race, (x) => card.race === x)) return false;
  if (!matchChoice(normalized.attribute, (x) => card.attribute === x)) return false;
  if (normalized.archetype && card.archetype !== normalized.archetype) return false;
  const facts = metadata?.entries[String(card.id)]?.[2];
  if (normalized.setcode && !isSetMember(facts?.[11] ?? [], Number(normalized.setcode)))
    return false;
  if (
    !matchChoice(normalized.nativeType, (x) =>
      matchesNativeFilter(metadata?.entries[String(card.id)], x),
    )
  )
    return false;
  if (
    !matchChoice(normalized.nativeCategory, (x) =>
      matchesNativeFilter(metadata?.entries[String(card.id)], x),
    )
  )
    return false;
  if (
    (normalized.scaleMin !== undefined || normalized.scaleMax !== undefined) &&
    (!inRange(facts?.[8], normalized.scaleMin, normalized.scaleMax) ||
      !inRange(facts?.[9], normalized.scaleMin, normalized.scaleMax))
  )
    return false;
  if (normalized.categoryTag) {
    if (normalized.categoryTag.startsWith('mdpro:')) {
      if (!matchesNativeFilter(metadata?.entries[String(card.id)], normalized.categoryTag))
        return false;
    } else if (!card.tags?.includes(normalized.categoryTag)) return false;
  }
  const level = card.level ?? ((facts?.[2] ?? 0) & 1 ? facts?.[5] : null);
  if (!matchChoice(normalized.levels, (x) => level != null && Number(x) === level)) return false;
  if (!inRange(level, normalized.levelMin, normalized.levelMax)) return false;
  if (!inRange(card.atk, normalized.atkMin, normalized.atkMax)) return false;
  if (!inRange(card.def, normalized.defMin, normalized.defMax)) return false;
  return true;
}
