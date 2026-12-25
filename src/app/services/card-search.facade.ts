import { Injectable, inject } from '@angular/core';
import { Observable, combineLatest, of, timeout, catchError } from 'rxjs';
import { map, switchMap } from 'rxjs/operators';
import { LegalityResult, YgoCard } from '../models/ygo-card.model';
import { YgoFormat } from '../models/ygo-format.model';
import { AdvancedCardSearchFilters } from '../models/card-search-filters.model';
import { Lang } from './i18n.service';
import { CardLegalityFacade } from './card-legality.facade';
import { CardKnowledgeIndexService } from './card-knowledge-index.service';
import { CardSearchIndexService, SearchIndexEntry } from './card-search-index.service';
import { YgoApiService } from './ygo-api.service';
import type { SearchDictionary } from '../models/search-dictionary.model';
import type { CardKnowledgeRosterMember } from '../models/card-knowledge.model';
import { bannedMechanicFor } from '../utils/format-mechanics.utils';
import { NativeMetadataService } from './native-metadata.service';

export interface CardSearchPage {
  cards: YgoCard[];
  totalRows: number;
  hasMore: boolean;
}

@Injectable({ providedIn: 'root' })
export class CardSearchFacade {
  private readonly ygoApi = inject(YgoApiService);
  private readonly cardLegality = inject(CardLegalityFacade);
  private readonly searchIndex = inject(CardSearchIndexService);
  private readonly knowledgeIndex = inject(CardKnowledgeIndexService);
  private readonly native = inject(NativeMetadataService);
  private nativeFor(filters: AdvancedCardSearchFilters) {
    return filters.categoryTag?.startsWith('mdpro:') ||
      filters.nativeType ||
      filters.nativeCategory ||
      filters.nativeEvidence ||
      filters.cycleProfile ||
      filters.setcode ||
      filters.scaleMin !== undefined ||
      filters.scaleMax !== undefined ||
      filters.levels ||
      filters.levelMin !== undefined ||
      filters.levelMax !== undefined ||
      filters.sort === 'level'
      ? this.native.load$()
      : of(null);
  }

  evaluateLegality$(
    cards: readonly YgoCard[],
    format: YgoFormat,
  ): Observable<Map<number, LegalityResult>> {
    if (cards.length === 0) {
      return of(new Map());
    }
    return this.cardLegality.evaluateMany$(cards, format);
  }

  browseFormat$(
    formatId: string,
    lang: Lang,
    limit: number,
    offset: number,
  ): Observable<CardSearchPage> {
    return combineLatest([
      this.searchIndex.loadIndex$(),
      this.knowledgeIndex.formatLegality$,
      this.searchIndex.loadDictionary$(),
    ]).pipe(
      switchMap(([entries, legality, dictionary]) => {
        const entryTypes = new Map(entries.map((e) => [e.id, e.type]));
        const allowed = new Set(
          Object.entries(legality?.playable ?? {})
            .filter(
              ([id, formats]) =>
                formats.includes(formatId) &&
                !bannedMechanicFor(formatId, entryTypes.get(Number(id))) &&
                !/Skill Card|Token/i.test(entryTypes.get(Number(id)) ?? ''),
            )
            .map(([id]) => Number(id)),
        );
        return this.hydratePage$(
          this.searchIndex.sortIdsWithin(entries, allowed),
          lang,
          limit,
          offset,
          entries,
          dictionary,
        );
      }),
    );
  }
  searchCombined$(
    query: string,
    filters: AdvancedCardSearchFilters,
    lang: Lang,
    limit: number,
    offset: number,
    formatId?: string,
  ): Observable<CardSearchPage> {
    return this.searchLocal$(query, filters, lang, limit, offset, false, formatId);
  }
  searchByName$(
    query: string,
    filters: AdvancedCardSearchFilters,
    lang: Lang,
    limit: number,
    offset: number,
    formatId?: string,
  ): Observable<CardSearchPage> {
    return this.searchLocal$(query, filters, lang, limit, offset, true, formatId);
  }
  private searchLocal$(
    query: string,
    filters: AdvancedCardSearchFilters,
    lang: Lang,
    limit: number,
    offset: number,
    nameOnly: boolean,
    formatId?: string,
  ): Observable<CardSearchPage> {
    const trimmed = query.trim();
    return combineLatest([
      this.searchIndex.loadIndex$(),
      this.searchIndex.loadDictionary$(),
      this.nativeFor(filters),
      filters.legalOnly === 'yes' && formatId ? this.knowledgeIndex.formatLegality$ : of(null),
    ]).pipe(
      switchMap(([entries, dictionary, metadata, legality]) => {
        const entryTypes = new Map(entries.map((e) => [e.id, e.type]));
        const allowed =
          filters.legalOnly === 'yes' && formatId
            ? new Set(
                Object.entries(legality?.playable ?? {})
                  .filter(
                    ([id, formats]) =>
                      formats.includes(formatId) &&
                      !bannedMechanicFor(formatId, entryTypes.get(Number(id))) &&
                      !/Skill Card|Token/i.test(entryTypes.get(Number(id)) ?? ''),
                  )
                  .map(([id]) => Number(id)),
              )
            : undefined;
        const ids = this.searchIndex.filterIndex(
          entries,
          trimmed,
          filters,
          metadata,
          dictionary,
          nameOnly,
          allowed,
        );
        // All local names, effects and exact IDs are searched before pagination. Use the live name API only if no indexed hit exists.
        if (ids.length || !trimmed)
          return this.hydratePage$(ids, lang, limit, offset, entries, dictionary);
        return this.ygoApi.searchCards$(trimmed, lang).pipe(
          timeout(2500),
          catchError(() => of([] as YgoCard[])),
          switchMap((cards) => {
            const candidate = new Set(
              cards.map((c) => c.id).filter((id) => !allowed || allowed.has(id)),
            );
            const remoteIds = this.searchIndex.filterIndex(
              entries,
              '',
              filters,
              metadata,
              dictionary,
              false,
              candidate,
            );
            return this.hydratePage$(remoteIds, lang, limit, offset, entries, dictionary);
          }),
        );
      }),
    );
  }
  detail$(id: number, lang: Lang): Observable<YgoCard | null> {
    return this.ygoApi.getCardById$(id, lang).pipe(
      timeout(5000),
      catchError(() => of(null)),
      switchMap((card) =>
        card
          ? of(card)
          : combineLatest([
              this.searchIndex.loadIndex$(),
              this.searchIndex.loadDictionary$(),
              this.searchIndex.loadRoster$(),
            ]).pipe(
              map(([entries, d, roster]) => {
                const entry = entries.find((x) => x.id === id);
                return entry ? this.toLocalCard(entry, d, lang, roster[id]) : null;
              }),
            ),
      ),
    );
  }
  private toLocalCard(
    entry: SearchIndexEntry,
    dictionary: SearchDictionary | null | undefined,
    lang: Lang,
    roster?: CardKnowledgeRosterMember,
  ): YgoCard {
    const id = entry.id;
    const artwork = 'https://images.ygoprodeck.com/images/cards/';
    const small = 'https://images.ygoprodeck.com/images/cards_small/';
    return {
      id,
      name: lang === 'it' ? (dictionary?.italian[id] ?? entry.name) : entry.name,
      type: entry.type,
      desc: entry.desc,
      archetype: entry.archetype ?? undefined,
      race: entry.race ?? undefined,
      attribute: entry.attribute ?? undefined,
      level: entry.level ?? undefined,
      atk: entry.atk ?? undefined,
      def: entry.def ?? undefined,
      card_images: [{ id, image_url: artwork + id + '.jpg', image_url_small: small + id + '.jpg' }],
      local_catalog: true,
      misc_info: roster?.tcgDate ? [{ tcg_date: roster.tcgDate }] : undefined,
    };
  }

  private hydratePage$(
    ids: readonly number[],
    lang: Lang,
    limit: number,
    offset: number,
    entries: readonly SearchIndexEntry[],
    dictionary: SearchDictionary | null,
  ): Observable<CardSearchPage> {
    const pageIds = ids.slice(offset, offset + limit);
    const totalRows = ids.length;
    const hasMore = offset + limit < totalRows;
    if (pageIds.length === 0) {
      return of({ cards: [] as YgoCard[], totalRows, hasMore });
    }
    return this.ygoApi.getCardsByIds$(pageIds, lang).pipe(
      timeout(3500),
      catchError(() => of([] as YgoCard[])),
      switchMap((cards) =>
        cards.length >= pageIds.length
          ? of({ cards, roster: {} })
          : this.searchIndex.loadRoster$().pipe(map((roster) => ({ cards, roster }))),
      ),
      map(({ cards, roster }) => {
        const byId = new Map(cards.map((c) => [c.id, c]));
        const local = new Map(entries.map((e) => [e.id, e]));
        const ordered = pageIds
          .map(
            (id) =>
              byId.get(id) ??
              (local.has(id)
                ? this.toLocalCard(
                    local.get(id)!,
                    dictionary,
                    lang,
                    (roster as Record<string, CardKnowledgeRosterMember>)[id],
                  )
                : undefined),
          )
          .filter((c): c is YgoCard => !!c);
        return { cards: ordered, totalRows, hasMore };
      }),
    );
  }
}
