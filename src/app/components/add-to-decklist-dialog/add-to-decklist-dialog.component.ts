import {
  ChangeDetectionStrategy,
  Component,
  computed,
  effect,
  ElementRef,
  inject,
  input,
  output,
  signal,
  viewChild,
  afterNextRender,
} from '@angular/core';
import { deckInitial } from '../../shared/utils/deck-display.utils';
import { FormsModule } from '@angular/forms';
import { BanlistStatus } from '../../models/ygo-format.model';
import { AddToDecklistPayload } from '../../models/decklist.model';
import { I18nService } from '../../services/i18n.service';
import { ToastService } from '../../services/toast.service';
import { DecklistStore } from '../../features/decklist/stores/decklist.store';

import { TranslatePipe } from '../../shared/pipes/translate.pipe';
@Component({
  changeDetection: ChangeDetectionStrategy.OnPush,
  selector: 'app-add-to-decklist-dialog',
  standalone: true,
  imports: [FormsModule, TranslatePipe],
  template: `
    <dialog #dialogEl class="modal modal-open w-full max-w-md p-0 border-0 bg-transparent shadow-none">
      <div class="modal-box max-w-md p-0 overflow-hidden duel-modal" (click)="$event.stopPropagation()">
        <div class="bg-gradient-to-br from-primary/10 to-base-200 px-4 py-4 border-b border-base-300">
          <h3 class="font-bold text-lg">{{ 'decklist.dialog.title' | translate }}</h3>
          <p class="text-xs text-base-content/60 mt-0.5">{{ 'decklist.dialog.subtitle' | translate }}</p>
        </div>

        <div class="p-4 space-y-4 max-h-[min(70vh,32rem)] overflow-y-auto">
          <div class="flex items-center gap-3 rounded-xl bg-base-200/60 p-3 border border-base-300">
            @if (payload().imageUrlSmall; as src) {
              <img [src]="src" [alt]="" class="w-12 h-[4.25rem] object-cover rounded-lg shadow shrink-0" />
            } @else {
              <span class="w-12 h-[4.25rem] rounded-lg bg-base-300 shrink-0"></span>
            }
            <div class="min-w-0">
              <p class="font-semibold text-sm leading-snug line-clamp-2">{{ payload().name }}</p>
              <p class="text-xs text-base-content/60 mt-0.5">{{ payload().type }}</p>
            </div>
          </div>

          @if (isForbidden()) {
            <div class="alert alert-warning py-2 text-xs">
              <span>{{ 'decklist.feedback.forbidden' | translate }}</span>
            </div>
          } @else {
            <div>
              <p class="text-sm font-medium mb-2">{{ 'decklist.dialog.pickDeck' | translate }}</p>
              <div class="space-y-2 max-h-36 overflow-y-auto pr-1">
                @for (deck of decklistStore.decklists(); track deck.id) {
                  <button
                    type="button"
                    class="w-full flex items-center gap-3 p-3 rounded-xl border-2 text-left transition-all"
                    [class.border-primary]="deck.id === selectedDeckId()"
                    [class.bg-primary/10]="deck.id === selectedDeckId()"
                    [class.shadow-sm]="deck.id === selectedDeckId()"
                    [class.border-base-300]="deck.id !== selectedDeckId()"
                    [class.bg-base-100]="deck.id !== selectedDeckId()"
                    (click)="selectDeck(deck.id)"
                  >
                    <div
                      class="w-10 h-10 rounded-lg flex items-center justify-center shrink-0 text-lg font-bold"
                      [class.bg-primary]="deck.id === selectedDeckId()"
                      [class.text-primary-content]="deck.id === selectedDeckId()"
                      [class.bg-base-300]="deck.id !== selectedDeckId()"
                    >
                      {{ deckInitial(deck.name) }}
                    </div>
                    <div class="flex-1 min-w-0">
                      <p class="font-semibold text-sm truncate">{{ deck.name }}</p>
                      <p class="text-xs text-base-content/60">
                        {{ deckSummary(deck.id) }}
                      </p>
                    </div>
                    @if (cardQtyInDeck(deck.id) > 0) {
                      <span class="badge badge-sm badge-primary badge-outline shrink-0">
                        ×{{ cardQtyInDeck(deck.id) }}
                      </span>
                    }
                  </button>
                }
              </div>
            </div>

            @if (selectedDeck()) {
              <label class="form-control w-full">
                <span class="label py-0 mb-1">
                  <span class="label-text font-medium">{{ 'decklist.dialog.renameDeck' | translate }}</span>
                </span>
                <input
                  type="text"
                  class="input input-bordered input-sm w-full"
                  [ngModel]="renameDraft()"
                  (ngModelChange)="renameDraft.set($event)"
                />
              </label>

              <div class="rounded-xl border border-dashed border-base-300 bg-base-200/30 p-3 grid grid-cols-3 gap-2 text-center text-xs">
                <div>
                  <p class="text-base-content/50">{{ 'decklist.dialog.inDeck' | translate }}</p>
                  <p class="font-bold tabular-nums text-sm mt-0.5">{{ inDeckQty() }}/{{ maxCopies() }}</p>
                </div>
                <div>
                  <p class="text-base-content/50">{{ 'decklist.dialog.canAdd' | translate }}</p>
                  <p class="font-bold tabular-nums text-sm mt-0.5 text-primary">{{ remaining() }}</p>
                </div>
                <div>
                  <p class="text-base-content/50">{{ 'decklist.dialog.deckTotal' | translate }}</p>
                  <p class="font-bold tabular-nums text-sm mt-0.5">
                    {{ decklistStore.totalCardsForDeck(selectedDeckId()) }}
                  </p>
                </div>
              </div>

              <div>
                <p class="text-sm font-medium mb-2">{{ 'decklist.dialog.quantity' | translate }}</p>
                <div class="flex flex-wrap gap-2">
                  @for (preset of quantityPresets(); track preset) {
                    <button
                      type="button"
                      class="btn btn-sm min-w-12"
                      [class.btn-primary]="quantity() === preset"
                      [class.btn-outline]="quantity() !== preset"
                      [disabled]="preset > remaining()"
                      (click)="quantity.set(preset)"
                    >
                      ×{{ preset }}
                    </button>
                  }
                  <button
                    type="button"
                    class="btn btn-sm btn-outline"
                    [disabled]="remaining() <= 0"
                    (click)="quantity.set(remaining())"
                  >
                    {{ 'decklist.dialog.max' | translate }}
                  </button>
                </div>
              </div>
            }

            @if (showNewDeck()) {
              <div class="rounded-xl border border-primary/30 bg-primary/5 p-3 space-y-2">
                <p class="text-sm font-medium">{{ 'decklist.dialog.newDeck' | translate }}</p>
                <div class="flex gap-2">
                  <input
                    type="text"
                    class="input input-bordered input-sm flex-1"
                    [placeholder]="'decklist.dialog.newDeckPlaceholder' | translate"
                    [ngModel]="newDeckName()"
                    (ngModelChange)="newDeckName.set($event)"
                    (keydown.enter)="createAndSelectDeck()"
                  />
                  <button type="button" class="btn btn-primary btn-sm" (click)="createAndSelectDeck()">
                    {{ 'decklist.dialog.create' | translate }}
                  </button>
                </div>
              </div>
            } @else {
              <button type="button" class="btn btn-ghost btn-sm w-full" (click)="showNewDeck.set(true)">
                + {{ 'decklist.dialog.newDeck' | translate }}
              </button>
            }
          }
        </div>

        <div class="flex gap-2 justify-end px-4 py-4 border-t border-base-300 bg-base-100">
          <button type="button" class="btn btn-ghost btn-sm" (click)="close()">
            {{ 'decklist.dialog.cancel' | translate }}
          </button>
          @if (!isForbidden()) {
            <button
              type="button"
              class="btn btn-primary btn-sm"
              [disabled]="!canConfirm()"
              (click)="confirmAdd()"
            >
              {{ 'decklist.dialog.confirm' | translate }}
            </button>
          }
        </div>
      </div>
      <form method="dialog" class="modal-backdrop bg-black/50">
        <button type="button" (click)="close()">{{ 'decklist.dialog.cancel' | translate }}</button>
      </form>
    </dialog>
  `,
})
export class AddToDecklistDialogComponent {
  readonly payload = input.required<AddToDecklistPayload>();
  readonly banlistStatus = input<BanlistStatus | null>(null);
  readonly closed = output<void>();

  protected readonly decklistStore = inject(DecklistStore);
  protected readonly i18n = inject(I18nService);
  private readonly toast = inject(ToastService);
  private readonly dialogEl = viewChild<ElementRef<HTMLDialogElement>>('dialogEl');

  readonly selectedDeckId = signal('');
  readonly quantity = signal(1);
  readonly newDeckName = signal('');
  readonly renameDraft = signal('');
  readonly showNewDeck = signal(false);

  readonly selectedDeck = computed(() => this.decklistStore.getDeckById(this.selectedDeckId()));
  readonly maxCopies = computed(() => this.decklistStore.maxCopies(this.banlistStatus()));
  readonly inDeckQty = computed(() =>
    this.selectedDeckId()
      ? this.decklistStore.quantityInDeck(this.selectedDeckId(), this.payload().id)
      : 0,
  );
  readonly remaining = computed(() =>
    this.selectedDeckId()
      ? this.decklistStore.remainingCopies(
          this.selectedDeckId(),
          this.payload().id,
          this.banlistStatus(),
        )
      : 0,
  );

  constructor() {
    afterNextRender(() => {
      if (this.decklistStore.decklists().length === 0) {
        this.showNewDeck.set(true);
      } else {
        const activeId =
          this.decklistStore.activeDecklistId() ?? this.decklistStore.decklists()[0]?.id ?? '';
        if (activeId) {
          this.selectDeck(activeId);
        }
      }

      const dialog = this.dialogEl()?.nativeElement;
      if (dialog && !dialog.open) {
        try {
          dialog.showModal();
        } catch {
          dialog.setAttribute('open', '');
        }
      }
    });

    effect(() => {
      const deck = this.decklistStore.getDeckById(this.selectedDeckId());
      if (deck) {
        this.renameDraft.set(deck.name);
      }
    });
  }

  quantityPresets(): number[] {
    const rem = this.remaining();
    return [1, 2, 3].filter((n) => n <= rem);
  }

  isForbidden(): boolean {
    return this.decklistStore.maxCopies(this.banlistStatus()) === 0;
  }

  canConfirm(): boolean {
    return (
      this.renameDraft().trim().length > 0 &&
      this.remaining() > 0 &&
      this.quantity() >= 1 &&
      this.quantity() <= this.remaining()
    );
  }

  protected readonly deckInitial = deckInitial;

  deckSummary(deckId: string): string {
    return this.i18n.t('decklist.deckCardCount', {
      total: `${this.decklistStore.totalCardsForDeck(deckId)}`,
      unique: `${this.decklistStore.uniqueCardsForDeck(deckId)}`,
    });
  }

  cardQtyInDeck(deckId: string): number {
    return this.decklistStore.quantityInDeck(deckId, this.payload().id);
  }

  close(): void {
    const dialog = this.dialogEl()?.nativeElement;
    if (dialog?.open) {
      dialog.close();
    }
    this.closed.emit();
  }

  selectDeck(deckId: string): void {
    this.selectedDeckId.set(deckId);
    const deck = this.decklistStore.getDeckById(deckId);
    this.renameDraft.set(deck?.name ?? '');
    const rem = this.decklistStore.remainingCopies(deckId, this.payload().id, this.banlistStatus());
    this.quantity.set(rem > 0 ? Math.min(1, rem) : 1);
  }

  createAndSelectDeck(): void {
    const name = this.newDeckName().trim();
    if (!name) {
      this.toast.error(this.i18n.t('decklist.dialog.newDeckPlaceholder'));
      return;
    }
    const id = this.decklistStore.createDecklist(name);
    this.selectDeck(id);
    this.showNewDeck.set(false);
    this.newDeckName.set('');
    this.toast.success(this.i18n.t('decklist.feedback.created', { name }));
  }

  confirmAdd(): void {
    const deckId = this.selectedDeckId();
    if (!deckId) {
      this.toast.error(this.i18n.t('decklist.feedback.noDecklist'));
      return;
    }

    const renamed = this.renameDraft().trim();
    const deck = this.decklistStore.getDeckById(deckId);
    if (renamed && deck && renamed !== deck.name) {
      this.decklistStore.renameDecklist(deckId, renamed);
    }

    const qty = this.quantity();
    const ok = this.decklistStore.addCardToDeck(
      deckId,
      { ...this.payload(), banlistStatus: this.banlistStatus() },
      qty,
    );

    if (ok) {
      const deckName = this.decklistStore.getDeckById(deckId)?.name ?? '';
      this.toast.success(
        this.i18n.t('decklist.feedback.addedTo', {
          qty: `${qty}`,
          card: this.payload().name,
          deck: deckName,
        }),
      );
      this.close();
      return;
    }

    if (this.isForbidden()) {
      this.toast.error(this.i18n.t('decklist.feedback.forbidden'));
    } else if (this.remaining() <= 0) {
      this.toast.error(this.i18n.t('decklist.feedback.maxReached'));
    } else {
      this.toast.error(this.i18n.t('decklist.feedback.addFailed'));
    }
  }
}
