import { Injectable, computed, inject, signal } from '@angular/core';
import { forkJoin, Observable, of } from 'rxjs';
import { catchError, map, switchMap } from 'rxjs/operators';
import { BanlistStatus } from '../../../models/ygo-format.model';
import {
  AddToDecklistPayload,
  Decklist,
  DecklistCard,
  DecklistStorage,
  DeckSection,
  maxCopiesForStatus,
} from '../../../models/decklist.model';
import { DecklistService } from '../../../services/decklist.service';
import { AuthService } from '../../../services/auth.service';
import { DeckSyncService } from '../../../services/deck-sync.service';
import { CardLegalityFacade } from '../../../services/card-legality.facade';
import { I18nService, Lang } from '../../../services/i18n.service';
import { YgoApiService } from '../../../services/ygo-api.service';
import {
  YdkeService,
  YdkeSections,
  passcodesToQuantityMap,
  resolveDeckSection,
} from '../../../services/ydke.service';
import {
  TextDeckLine,
  TextDeckSections,
  countTextDeckLines,
  formatDeckText,
  parseDeckText,
  resolveImportedSection,
} from '../../../services/deck-text.service';
import { YgoFormat } from '../../../models/ygo-format.model';
import { YgoCard, LegalityResult } from '../../../models/ygo-card.model';
import { DeckBuilderAdd } from '../../deck-builder/deck-builder.model';

@Injectable({ providedIn: 'root' })
export class DecklistStore {
  private readonly decklistService = inject(DecklistService);
  private readonly i18n = inject(I18nService);
  private readonly ydkeService = inject(YdkeService);
  private readonly ygoApi = inject(YgoApiService);
  private readonly cardLegality = inject(CardLegalityFacade);
  private readonly authService = inject(AuthService);
  private readonly deckSyncService = inject(DeckSyncService);

  /** True once a logged-in session's decks (local-import-if-first-login) have loaded — from then on, persist() writes to Supabase instead of localStorage. */
  private cloudSyncEnabled = false;

  private readonly storage = signal(this.decklistService.load());

  readonly decklists = computed(() => this.storage().decklists);
  readonly activeDecklistId = computed(() => this.storage().activeId);

  readonly activeDecklist = computed(() => {
    const { decklists, activeId } = this.storage();
    return decklists.find((d) => d.id === activeId) ?? decklists[0] ?? null;
  });

  readonly activeTotalCards = computed(() => {
    const deck = this.activeDecklist();
    return deck ? this.decklistService.totalCards(deck.cards) : 0;
  });

  constructor() {
    if (this.storage().decklists.length === 0) {
      this.bootstrapDefaultDecklist();
    } else if (!this.storage().activeId) {
      this.patchStorage((s) => ({ ...s, activeId: s.decklists[0]?.id ?? null }));
    }

    this.authService.session$.subscribe((session) => {
      if (session) {
        void this.enableCloudSync();
      } else {
        this.cloudSyncEnabled = false;
      }
    });
  }

  /** On login: adopt the account's existing decks, or (first login, empty account) import the local ones once. */
  private async enableCloudSync(): Promise<void> {
    try {
      const localSnapshot = this.storage();
      const remote = await this.deckSyncService.load();

      if (remote.decklists.length === 0 && localSnapshot.decklists.length > 0) {
        await this.deckSyncService.importLocalDecks(localSnapshot);
        this.cloudSyncEnabled = true;
        return;
      }

      if (remote.decklists.length > 0) {
        this.storage.set(remote);
      }
      this.cloudSyncEnabled = true;
    } catch {
      // Network/RLS failure — stay on localStorage for this session rather than losing edits.
      this.cloudSyncEnabled = false;
    }
  }

  setActiveDecklist(id: string): void {
    this.patchStorage((s) => ({ ...s, activeId: id }));
  }

  createDecklist(name?: string): string {
    const deck = this.decklistService.createDecklist(
      name?.trim() ||
        this.i18n.t('decklist.defaultName', { n: `${this.storage().decklists.length + 1}` }),
    );
    this.patchStorage((s) => ({
      activeId: deck.id,
      decklists: [deck, ...s.decklists],
    }));
    return deck.id;
  }

  /** Deliberately save an independently validated lab variant without mutating its source. */
  createDecklistFromCards(name: string, cards: readonly DecklistCard[]): string {
    const deck = {
      ...this.decklistService.createDecklist(name.trim()),
      cards: cards.map((c) => ({ ...c })),
    };
    this.patchStorage((s) => ({ activeId: deck.id, decklists: [deck, ...s.decklists] }));
    return deck.id;
  }

  renameDecklist(deckId: string, name: string): void {
    const trimmed = name.trim();
    if (!trimmed) {
      return;
    }
    this.patchStorage((s) => ({
      ...s,
      decklists: s.decklists.map((d) =>
        d.id === deckId ? { ...d, name: trimmed, updatedAt: new Date().toISOString() } : d,
      ),
    }));
  }

  renameActiveDecklist(name: string): void {
    const activeId = this.activeDecklistId();
    if (!activeId) {
      return;
    }
    this.renameDecklist(activeId, name);
  }

  deleteActiveDecklist(): void {
    const activeId = this.activeDecklistId();
    if (!activeId) {
      return;
    }
    this.deleteDecklist(activeId);
  }

  deleteDecklist(deckId: string): void {
    this.patchStorage((s) => {
      const decklists = s.decklists.filter((d) => d.id !== deckId);
      if (decklists.length === 0) {
        const deck = this.decklistService.createDecklist(
          this.i18n.t('decklist.defaultName', { n: '1' }),
        );
        return { activeId: deck.id, decklists: [deck] };
      }
      const activeId = s.activeId === deckId ? decklists[0]!.id : s.activeId;
      return { activeId, decklists };
    });
  }

  sortActiveDeck(): void {
    const deck = this.activeDecklist();
    if (!deck) {
      return;
    }
    this.replaceDeck(this.decklistService.sortDecklist(deck));
  }

  clearActiveDeck(): void {
    const deck = this.activeDecklist();
    if (!deck) {
      return;
    }
    this.replaceDeck(this.decklistService.replaceCards(deck, []));
  }

  addCard(payload: AddToDecklistPayload, quantity = 1): void {
    const deckId = this.activeDecklistId();
    if (!deckId) {
      return;
    }
    this.addCardToDeck(deckId, payload, quantity);
  }

  addCardToDeck(deckId: string, payload: AddToDecklistPayload, quantity: number): boolean {
    const deck = this.getDeckById(deckId);
    if (!deck) {
      return false;
    }

    const max = maxCopiesForStatus(payload.banlistStatus);
    if (max === 0) {
      return false;
    }

    const current = this.quantityInDeck(deckId, payload.id);
    const allowed = max - current;
    if (allowed <= 0) {
      return false;
    }

    const addQty = Math.min(Math.max(1, quantity), allowed);
    const updated = this.decklistService.addCardToDecklist(deck, payload, addQty);
    // Preserve manual / DnD order — new cards append; Sort button remains explicit.
    this.replaceDeck(updated);
    this.patchStorage((s) => ({ ...s, activeId: deckId }));
    return true;
  }

  removeCard(cardId: number): void {
    const deck = this.activeDecklist();
    if (!deck) {
      return;
    }
    this.replaceDeck(this.decklistService.removeCard(deck, cardId));
  }

  incrementCard(cardId: number, banlistStatus: BanlistStatus | null = null): void {
    const deck = this.activeDecklist();
    if (!deck) {
      return;
    }
    const card = deck.cards.find((c) => c.id === cardId);
    if (!card) {
      return;
    }
    const max = maxCopiesForStatus(banlistStatus ?? card.banlistStatus);
    if (card.quantity >= max) {
      return;
    }
    this.replaceDeck(this.decklistService.setCardQuantity(deck, cardId, card.quantity + 1, max));
  }

  decrementCard(cardId: number, banlistStatus: BanlistStatus | null = null): void {
    const deck = this.activeDecklist();
    if (!deck) {
      return;
    }
    const card = deck.cards.find((c) => c.id === cardId);
    if (!card) {
      return;
    }
    const max = maxCopiesForStatus(banlistStatus ?? card.banlistStatus);
    this.replaceDeck(this.decklistService.setCardQuantity(deck, cardId, card.quantity - 1, max));
  }

  totalCardsForDeck(deckId: string): number {
    const deck = this.getDeckById(deckId);
    return deck ? this.decklistService.totalCards(deck.cards) : 0;
  }

  uniqueCardsForDeck(deckId: string): number {
    return this.getDeckById(deckId)?.cards.length ?? 0;
  }

  getDeckById(deckId: string): Decklist | null {
    return this.storage().decklists.find((d) => d.id === deckId) ?? null;
  }

  quantityInDeck(deckId: string, cardId: number): number {
    const deck = this.getDeckById(deckId);
    if (!deck) {
      return 0;
    }
    return deck.cards.filter((c) => c.id === cardId).reduce((sum, c) => sum + c.quantity, 0);
  }

  moveOneCopyToSection(cardId: number, fromSection: DeckSection, toSection: DeckSection): boolean {
    const deck = this.activeDecklist();
    if (!deck) {
      return false;
    }
    const updated = this.decklistService.moveOneCopyToSection(deck, cardId, fromSection, toSection);
    if (updated === deck) {
      return false;
    }
    this.replaceDeck(updated);
    return true;
  }

  /** DnD: reorder within a section or move a copy between sections at a drop index. */
  applyCopyDrop(
    fromSection: DeckSection,
    toSection: DeckSection,
    previousIndex: number,
    currentIndex: number,
  ): boolean {
    const deck = this.activeDecklist();
    if (!deck) {
      return false;
    }
    const updated = this.decklistService.applyCopyDrop(
      deck,
      fromSection,
      toSection,
      previousIndex,
      currentIndex,
    );
    if (updated === deck) {
      return false;
    }
    this.replaceDeck(updated);
    return true;
  }

  removeOneCopy(cardId: number, section?: DeckSection): void {
    const deck = this.activeDecklist();
    if (!deck) {
      return;
    }
    const card =
      section != null
        ? deck.cards.find((c) => c.id === cardId && resolveDeckSection(c) === section)
        : deck.cards.find((c) => c.id === cardId);
    if (!card) {
      return;
    }
    if (card.quantity <= 1) {
      if (section != null) {
        this.replaceDeck(
          this.decklistService.replaceCards(
            deck,
            deck.cards.filter((c) => !(c.id === cardId && resolveDeckSection(c) === section)),
          ),
        );
        return;
      }
      this.removeCard(cardId);
      return;
    }
    if (section != null) {
      this.replaceDeck(
        this.decklistService.replaceCards(
          deck,
          deck.cards.map((c) =>
            c.id === cardId && resolveDeckSection(c) === section
              ? { ...c, quantity: c.quantity - 1 }
              : c,
          ),
        ),
      );
      return;
    }
    this.decrementCard(cardId, card.banlistStatus ?? null);
  }

  quantityInActive(cardId: number): number {
    const activeId = this.activeDecklistId();
    return activeId ? this.quantityInDeck(activeId, cardId) : 0;
  }

  remainingCopies(
    deckId: string,
    cardId: number,
    banlistStatus: BanlistStatus | null | undefined,
  ): number {
    const max = maxCopiesForStatus(banlistStatus);
    return Math.max(0, max - this.quantityInDeck(deckId, cardId));
  }

  maxCopies(banlistStatus: BanlistStatus | null | undefined): number {
    return maxCopiesForStatus(banlistStatus);
  }

  canAddToDeck(
    deckId: string,
    cardId: number,
    banlistStatus: BanlistStatus | null | undefined,
  ): boolean {
    return this.remainingCopies(deckId, cardId, banlistStatus) > 0;
  }

  canAdd(payload: AddToDecklistPayload): boolean {
    const activeId = this.activeDecklistId();
    if (!activeId) {
      return false;
    }
    return this.canAddToDeck(activeId, payload.id, payload.banlistStatus);
  }

  encodeYdke(deckId?: string): string | null {
    const deck = deckId ? this.getDeckById(deckId) : this.activeDecklist();
    if (!deck) {
      return null;
    }
    return this.ydkeService.encodeDeck(deck);
  }

  exportDeckText$(deckId?: string, lang?: Lang): Observable<string | null> {
    const deck = deckId ? this.getDeckById(deckId) : this.activeDecklist();
    if (!deck || deck.cards.length === 0) {
      return of(null);
    }

    const resolvedLang = lang ?? this.i18n.lang();
    const ids = deck.cards.map((card) => card.id);
    return this.ygoApi.getCardsByIds$(ids, resolvedLang).pipe(
      map((cards) => {
        const nameById = new Map(cards.map((card) => [card.id, card.name]));
        return formatDeckText(deck, nameById);
      }),
    );
  }

  importFromText(text: string, deckId: string, replace: boolean, format: YgoFormat): void {
    this.importFromText$(text, deckId, replace, format).subscribe();
  }

  importFromText$(
    text: string,
    deckId: string,
    replace: boolean,
    format: YgoFormat,
  ): Observable<{
    ok: boolean;
    total: number;
    unique: number;
    unresolved: string[];
    errorKey?: string;
  }> {
    let sections: TextDeckSections;
    try {
      sections = parseDeckText(text);
    } catch {
      return of({
        ok: false,
        total: 0,
        unique: 0,
        unresolved: [],
        errorKey: 'decklist.feedback.textInvalid',
      });
    }

    const counts = countTextDeckLines(sections);
    const total = counts.main + counts.extra + counts.side;
    if (total === 0) {
      return of({
        ok: false,
        total: 0,
        unique: 0,
        unresolved: [],
        errorKey: 'decklist.feedback.textEmpty',
      });
    }

    const deck = this.getDeckById(deckId);
    if (!deck) {
      return of({
        ok: false,
        total: 0,
        unique: 0,
        unresolved: [],
        errorKey: 'decklist.feedback.noDecklist',
      });
    }

    const lines = this.flattenTextLines(sections);
    const primaryLang = this.i18n.lang();

    return forkJoin(
      lines.map((line) =>
        this.ygoApi
          .resolveCardByName$(line.name, primaryLang)
          .pipe(map((card) => ({ line, card }))),
      ),
    ).pipe(
      switchMap((resolved) => {
        const unresolved = resolved.filter((item) => !item.card).map((item) => item.line.name);
        const matched = resolved.filter(
          (item): item is { line: TextDeckLine; card: YgoCard } => !!item.card,
        );
        if (matched.length === 0) {
          return of({
            ok: false,
            total: 0,
            unique: 0,
            unresolved,
            errorKey: 'decklist.feedback.textResolveFailed',
          });
        }

        const sectionEntries = this.buildTextSectionEntries(matched);
        const uniqueIds = [
          ...new Set(sectionEntries.flatMap((entry) => [...entry.quantities.keys()])),
        ];
        const cards = matched.map((item) => item.card);

        return this.cardLegality.evaluateMany$(cards, format).pipe(
          map((legality) => {
            const cardById = new Map(cards.map((card) => [card.id, card]));
            const imported = this.buildImportedCards(sectionEntries, cardById, legality);
            if (imported.length === 0) {
              return {
                ok: false,
                total: 0,
                unique: 0,
                unresolved,
                errorKey: 'decklist.feedback.textResolveFailed',
              };
            }

            const updated = replace
              ? this.decklistService.replaceCards(deck, imported)
              : this.decklistService.mergeCards(deck, imported);
            this.replaceDeck(updated);
            this.patchStorage((s) => ({ ...s, activeId: deckId }));

            return {
              ok: true,
              total: this.decklistService.totalCards(updated.cards),
              unique: updated.cards.length,
              unresolved,
            };
          }),
        );
      }),
      catchError(() =>
        of({
          ok: false,
          total: 0,
          unique: 0,
          unresolved: [],
          errorKey: 'decklist.feedback.textResolveFailed',
        }),
      ),
    );
  }

  importFromYdke(text: string, deckId: string, replace: boolean, format: YgoFormat): void {
    this.importFromYdke$(text, deckId, replace, format).subscribe();
  }

  importFromYdke$(
    text: string,
    deckId: string,
    replace: boolean,
    format: YgoFormat,
    options: { preserveSource?: boolean } = {},
  ): Observable<{ ok: boolean; total: number; unique: number; errorKey?: string }> {
    let sections: YdkeSections;
    try {
      sections = this.ydkeService.parseUrl(text);
    } catch {
      return of({ ok: false, total: 0, unique: 0, errorKey: 'decklist.feedback.ydkeInvalid' });
    }

    const total = sections.main.length + sections.extra.length + sections.side.length;
    if (total === 0) {
      return of({ ok: false, total: 0, unique: 0, errorKey: 'decklist.feedback.ydkeEmpty' });
    }

    const deck = this.getDeckById(deckId);
    if (!deck) {
      return of({ ok: false, total: 0, unique: 0, errorKey: 'decklist.feedback.noDecklist' });
    }

    const sectionEntries: Array<{ section: DeckSection; quantities: Map<number, number> }> = [
      { section: 'main', quantities: passcodesToQuantityMap(sections.main) },
      { section: 'extra', quantities: passcodesToQuantityMap(sections.extra) },
      { section: 'side', quantities: passcodesToQuantityMap(sections.side) },
    ];

    const uniqueIds = [...new Set(sectionEntries.flatMap((entry) => [...entry.quantities.keys()]))];

    return this.ygoApi.getCardsByIds$(uniqueIds, 'en').pipe(
      switchMap((cards) => {
        const cardById = new Map(cards.map((card) => [card.id, card]));
        if (options.preserveSource && uniqueIds.some((id) => !cardById.has(id))) {
          return of({
            ok: false,
            total: 0,
            unique: 0,
            errorKey: 'decklist.feedback.ydkeResolveFailed',
          });
        }
        if (cards.length === 0) {
          return of({
            ok: false,
            total: 0,
            unique: 0,
            errorKey: 'decklist.feedback.ydkeResolveFailed',
          });
        }
        return this.cardLegality.evaluateMany$(cards, format).pipe(
          map((legality) => {
            const imported = this.buildImportedCards(
              sectionEntries,
              cardById,
              legality,
              options.preserveSource,
            );
            if (imported.length === 0) {
              return {
                ok: false,
                total: 0,
                unique: 0,
                errorKey: 'decklist.feedback.ydkeResolveFailed',
              };
            }

            const updated = replace
              ? this.decklistService.replaceCards(deck, imported)
              : this.decklistService.mergeCards(deck, imported);
            this.replaceDeck(updated);
            this.patchStorage((s) => ({ ...s, activeId: deckId }));

            return {
              ok: true,
              total: this.decklistService.totalCards(updated.cards),
              unique: updated.cards.length,
            };
          }),
        );
      }),
      catchError(() =>
        of({ ok: false, total: 0, unique: 0, errorKey: 'decklist.feedback.ydkeResolveFailed' }),
      ),
    );
  }

  applyDeckBuilderAdds(deckId: string, adds: readonly DeckBuilderAdd[]): boolean {
    if (adds.length === 0) {
      return false;
    }

    const deck = this.getDeckById(deckId);
    if (!deck) {
      return false;
    }

    let updated = deck;
    for (const add of adds) {
      const payload: AddToDecklistPayload = {
        id: add.cardId,
        name: add.name,
        type: add.type,
        imageUrlSmall: add.imageUrlSmall,
        section: add.section,
      };
      updated = this.decklistService.addCardToDecklist(updated, payload, add.quantity);
    }

    this.replaceDeck(updated);
    this.patchStorage((s) => ({ ...s, activeId: deckId }));
    return true;
  }

  /** Puts a previously captured version of a deck back (used to undo a bulk change such as completion). */
  restoreDeck(snapshot: Decklist): void {
    if (!this.getDeckById(snapshot.id)) {
      return;
    }
    this.replaceDeck(snapshot);
    this.patchStorage((s) => ({ ...s, activeId: snapshot.id }));
  }

  refreshActiveDeckLegality(format: YgoFormat): void {
    const deck = this.activeDecklist();
    if (!deck || deck.cards.length === 0) {
      return;
    }

    forkJoin(
      deck.cards.map((card) =>
        this.ygoApi.getCardById$(card.id, this.i18n.lang()).pipe(
          switchMap((full) => {
            if (!full) {
              return of({
                id: card.id,
                banlistStatus: card.banlistStatus ?? null,
                legalityVerdict: card.legalityVerdict ?? null,
              });
            }
            return this.cardLegality.evaluate$(full, format).pipe(
              map((result) => ({
                id: card.id,
                banlistStatus: result.banlistStatus,
                legalityVerdict: result.verdict,
              })),
            );
          }),
        ),
      ),
    ).subscribe((updates) => {
      const byId = new Map(updates.map((item) => [item.id, item]));
      const updated = {
        ...deck,
        updatedAt: new Date().toISOString(),
        cards: deck.cards.map((card) => {
          const update = byId.get(card.id);
          if (!update) {
            return card;
          }
          return {
            ...card,
            banlistStatus: update.banlistStatus ?? card.banlistStatus ?? null,
            legalityVerdict: update.legalityVerdict ?? card.legalityVerdict ?? null,
          };
        }),
      };
      this.replaceDeck(updated);
    });
  }

  private flattenTextLines(sections: TextDeckSections): TextDeckLine[] {
    return [
      ...sections.main.map((line) => ({ ...line, section: 'main' as const })),
      ...sections.extra.map((line) => ({ ...line, section: 'extra' as const })),
      ...sections.side.map((line) => ({ ...line, section: 'side' as const })),
    ];
  }

  private buildTextSectionEntries(
    matched: Array<{ line: TextDeckLine; card: YgoCard }>,
  ): Array<{ section: DeckSection; quantities: Map<number, number> }> {
    const bySection = new Map<DeckSection, Map<number, number>>([
      ['main', new Map()],
      ['extra', new Map()],
      ['side', new Map()],
    ]);

    for (const { line, card } of matched) {
      const section = resolveImportedSection(line.section, card.type);
      const quantities = bySection.get(section)!;
      quantities.set(card.id, (quantities.get(card.id) ?? 0) + line.quantity);
    }

    return (['main', 'extra', 'side'] as const)
      .map((section) => ({ section, quantities: bySection.get(section)! }))
      .filter((entry) => entry.quantities.size > 0);
  }

  private buildImportedCards(
    sectionEntries: Array<{ section: DeckSection; quantities: Map<number, number> }>,
    cardById: Map<number, YgoCard>,
    legality: Map<number, LegalityResult>,
    preserveSource = false,
  ): DecklistCard[] {
    const merged = new Map<string | number, DecklistCard>();

    for (const { section, quantities } of sectionEntries) {
      for (const [passcode, quantity] of quantities) {
        const card = cardById.get(passcode);
        if (!card) {
          continue;
        }
        const verdict = legality.get(card.id);
        const banlistStatus = verdict?.banlistStatus ?? card.banlist_info?.ban_tcg ?? null;
        const max = preserveSource ? Number.POSITIVE_INFINITY : maxCopiesForStatus(banlistStatus);
        if (max === 0) {
          continue;
        }

        const entryKey = preserveSource ? `${section}:${card.id}` : card.id;
        const existing = merged.get(entryKey);
        const nextQty = Math.min((existing?.quantity ?? 0) + quantity, max);
        merged.set(entryKey, {
          id: card.id,
          name: card.name,
          type: card.type,
          imageUrlSmall: card.card_images[0]?.image_url_small ?? null,
          quantity: nextQty,
          section,
          banlistStatus,
          legalityVerdict: verdict?.verdict ?? null,
        });
      }
    }

    return [...merged.values()];
  }

  private bootstrapDefaultDecklist(): void {
    const deck = this.decklistService.createDecklist(
      this.i18n.t('decklist.defaultName', { n: '1' }),
    );
    this.storage.set({ activeId: deck.id, decklists: [deck] });
    this.persist();
  }

  private replaceDeck(updated: Decklist): void {
    this.patchStorage((s) => ({
      ...s,
      decklists: s.decklists.map((d) => (d.id === updated.id ? updated : d)),
    }));
  }

  private patchStorage(mutate: (storage: DecklistStorage) => DecklistStorage): void {
    this.storage.update((s) => mutate(s));
    this.persist();
  }

  private persist(): void {
    if (this.cloudSyncEnabled) {
      void this.deckSyncService.save(this.storage());
      return;
    }
    this.decklistService.save(this.storage());
  }
}
