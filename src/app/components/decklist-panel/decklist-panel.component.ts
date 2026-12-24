import {
  ChangeDetectionStrategy,
  Component,
  DestroyRef,
  effect,
  inject,
  signal,
  viewChild,
} from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { ActivatedRoute, Router } from '@angular/router';
import { map } from 'rxjs/operators';
import { FormsModule } from '@angular/forms';
import { A11yModule } from '@angular/cdk/a11y';
import { DecklistEditorComponent } from '../decklist-editor/decklist-editor.component';
import { DecklistGridComponent } from '../decklist-grid/decklist-grid.component';
import { AiDeckGenerateDialogComponent } from './ai-deck-generate-dialog.component';
import { DeckRouletteDialogComponent } from './deck-roulette-dialog.component';
import { DeckCheckDialogComponent } from './deck-check-dialog.component';
import { I18nService } from '../../services/i18n.service';
import { DecklistStore } from '../../features/decklist/stores/decklist.store';

type DecklistView = 'grid' | 'editor';

import { TranslatePipe } from '../../shared/pipes/translate.pipe';
@Component({
  changeDetection: ChangeDetectionStrategy.OnPush,
  selector: 'app-decklist-panel',
  standalone: true,
  imports: [
    A11yModule,
    FormsModule,
    DecklistGridComponent,
    DecklistEditorComponent,
    AiDeckGenerateDialogComponent,
    DeckRouletteDialogComponent,
    DeckCheckDialogComponent,
    TranslatePipe,
  ],
  template: `
    <section class="flex flex-col min-h-0 gap-4">
      @if (createOpen()) {
        <dialog
          class="modal modal-open"
          open
          aria-modal="true"
          aria-labelledby="create-deck-title"
          (keydown.escape)="cancelCreateDeck()"
        >
          <div class="modal-box duel-modal" cdkTrapFocus [cdkTrapFocusAutoCapture]="true">
            <h3 id="create-deck-title" class="font-display font-semibold text-2xl">
              {{ 'decklist.create.title' | translate }}
            </h3>
            <input
              cdkFocusInitial
              type="text"
              maxlength="100"
              [attr.aria-label]="'decklist.create.placeholder' | translate"
              class="input input-bordered w-full mt-4"
              [placeholder]="'decklist.create.placeholder' | translate"
              [ngModel]="newDeckName()"
              (ngModelChange)="newDeckName.set($event)"
              (keydown.enter)="submitCreateDeck()"
            />
            <div class="modal-action justify-between">
              <button type="button" class="btn btn-outline btn-sm gap-2" (click)="openAiGenerate()">
                <span aria-hidden="true">✦</span>{{ 'decklist.aiGen.openButton' | translate }}
              </button>
              <button type="button" class="btn btn-outline btn-sm gap-2" (click)="openRoulette()">
                <span aria-hidden="true">🎲</span>{{ 'decklist.roulette.openButton' | translate }}
              </button>
              <div class="flex gap-2">
                <button type="button" class="btn btn-ghost" (click)="cancelCreateDeck()">
                  {{ 'decklist.dialog.cancel' | translate }}
                </button>
                <button type="button" class="btn btn-primary" (click)="submitCreateDeck()">
                  {{ 'decklist.create.confirm' | translate }}
                </button>
              </div>
            </div>
          </div>
          <form method="dialog" class="modal-backdrop">
            <button type="button" (click)="cancelCreateDeck()">close</button>
          </form>
        </dialog>
      }

      <app-ai-deck-generate-dialog (deckReady)="onAiDeckReady($event)" />
      <app-deck-roulette-dialog (deckReady)="onAiDeckReady($event)" />
      <app-deck-check-dialog (deckSelected)="openEditor($event)" />

      @if (view() === 'grid') {
        <app-decklist-grid
          (deckSelected)="openEditor($event)"
          (createRequested)="openCreateDeck()"
          (checkRequested)="openDeckCheck()"
        />
      } @else if (decklistStore.activeDecklist(); as deck) {
        <app-decklist-editor
          [deck]="deck"
          [focusCardId]="focusCardId()"
          [entryAction]="editorAction()"
          (entryActionOpened)="resetTool()"
          (back)="closeEditor()"
        />
      }
    </section>
  `,
})
export class DecklistPanelComponent {
  protected readonly decklistStore = inject(DecklistStore);
  protected readonly i18n = inject(I18nService);
  private readonly route = inject(ActivatedRoute);
  private readonly router = inject(Router);
  private readonly destroyRef = inject(DestroyRef);
  private readonly aiDialog = viewChild(AiDeckGenerateDialogComponent);
  private readonly rouletteDialog = viewChild(DeckRouletteDialogComponent);
  private readonly checkDialog = viewChild(DeckCheckDialogComponent);

  readonly view = signal<DecklistView>('grid');
  readonly createOpen = signal(false);
  readonly newDeckName = signal('');
  private readonly gridAction = signal<{ kind: 'create' | 'check'; deckId: string | null } | null>(
    null,
  );
  readonly editorAction = signal<
    'import' | 'export' | 'import-ydke' | 'export-ydke' | 'analysis' | null
  >(null);
  readonly focusCardId = signal<number | null>(null);

  openAiGenerate(): void {
    this.createOpen.set(false);
    this.aiDialog()?.show();
  }

  openDeckCheck(deckId?: string): void {
    this.checkDialog()?.show(deckId);
  }

  openRoulette(): void {
    this.createOpen.set(false);
    this.rouletteDialog()?.show();
  }

  onAiDeckReady(deckId: string): void {
    this.openEditor(deckId);
  }

  constructor() {
    this.route.queryParamMap
      .pipe(
        map((params) => ({
          deckId: params.get('deckId'),
          cardId: params.get('cardId'),
          editor: params.get('editor'),
          tool: params.get('tool'),
        })),
        takeUntilDestroyed(this.destroyRef),
      )
      .subscribe(({ deckId, cardId, editor, tool }) => {
        this.editorAction.set(
          tool === 'import' ||
            tool === 'export' ||
            tool === 'import-ydke' ||
            tool === 'export-ydke' ||
            tool === 'analysis'
            ? tool
            : null,
        );
        this.gridAction.set(tool === 'create' || tool === 'check' ? { kind: tool, deckId } : null);
        if (!deckId || editor !== '1' || !this.decklistStore.getDeckById(deckId)) {
          this.view.set('grid');
          this.focusCardId.set(null);
          return;
        }
        this.decklistStore.setActiveDecklist(deckId);
        this.view.set('editor');
        this.focusCardId.set(cardId && /^\d+$/.test(cardId) ? Number(cardId) : null);
      });

    effect(() => {
      const action = this.gridAction();
      if (!action || (action.kind === 'check' && !this.checkDialog())) return;
      this.resetTool();
      if (action.kind === 'create') this.openCreateDeck();
      else this.openDeckCheck(action.deckId ?? undefined);
    });
  }

  resetTool(): void {
    this.gridAction.set(null);
    this.editorAction.set(null);
    void this.router.navigate([], {
      relativeTo: this.route,
      queryParams: { tool: null },
      queryParamsHandling: 'merge',
      replaceUrl: true,
    });
  }

  openEditor(deckId: string): void {
    this.focusCardId.set(null);
    this.decklistStore.setActiveDecklist(deckId);
    this.view.set('editor');
    void this.router.navigate([], {
      relativeTo: this.route,
      queryParams: { deckId, editor: '1', cardId: null },
      queryParamsHandling: 'merge',
    });
  }

  closeEditor(): void {
    this.focusCardId.set(null);
    this.view.set('grid');
    void this.router.navigate([], {
      relativeTo: this.route,
      queryParams: { deckId: null, editor: null, cardId: null },
      queryParamsHandling: 'merge',
    });
  }

  openCreateDeck(): void {
    this.newDeckName.set('');
    this.createOpen.set(true);
  }

  cancelCreateDeck(): void {
    this.createOpen.set(false);
    this.newDeckName.set('');
  }

  submitCreateDeck(): void {
    const name = this.newDeckName().trim();
    const id = this.decklistStore.createDecklist(name || undefined);
    this.createOpen.set(false);
    this.newDeckName.set('');
    this.openEditor(id);
  }
}
