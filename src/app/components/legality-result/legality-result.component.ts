import { ChangeDetectionStrategy, Component, input, output } from '@angular/core';
import { RouterLink } from '@angular/router';
import { CardTilt3dComponent } from '../card-tilt-3d/card-tilt-3d.component';
import { AddToDecklistButtonComponent } from '../add-to-decklist-btn/add-to-decklist-btn.component';
import { LegalityResult, YgoCard } from '../../models/ygo-card.model';
import { AddToDecklistPayload } from '../../models/decklist.model';
import { SearchHistoryEntry } from '../../models/search-history.model';
import { YgoFormat } from '../../models/ygo-format.model';
import { I18nService } from '../../services/i18n.service';
import {
  banlistStatusLabelKey,
  verdictBadgeClass,
  verdictLabelKey,
} from '../../utils/legality-display.utils';

import { TranslatePipe } from '../../shared/pipes/translate.pipe';
import { VerdictBadgeComponent } from '../../shared/ui/verdict-badge/verdict-badge.component';
import { EmptyStateComponent } from '../../shared/ui/empty-state/empty-state.component';
import { DuelPanelComponent } from '../../shared/ui/duel-panel/duel-panel.component';
import { NativeCardMetadataComponent } from '../../shared/ui/native-card-metadata/native-card-metadata.component';

@Component({
  changeDetection: ChangeDetectionStrategy.OnPush,
  selector: 'app-legality-result',
  standalone: true,
  imports: [
    CardTilt3dComponent,
    AddToDecklistButtonComponent,
    TranslatePipe,
    VerdictBadgeComponent,
    EmptyStateComponent,
    DuelPanelComponent,
    NativeCardMetadataComponent,
    RouterLink,
  ],
  template: `
    @if (!card()) {
      <app-empty-state
        icon="✦"
        titleKey="result.emptyTitle"
        hintKey="result.selectCard"
        hostClass="min-h-44 lg:min-h-[calc(100vh-14rem)]"
      >
        @if (quickPickEntry(); as entry) {
          <button
            type="button"
            class="btn btn-outline btn-sm gap-2.5 mt-3 quick-pick-btn"
            (click)="historyPick.emit(entry)"
          >
            @if (entry.imageUrlSmall; as src) {
              <img [src]="src" [alt]="" class="w-6 h-8 object-cover rounded" />
            }
            {{ entry.name }}
          </button>
        }
      </app-empty-state>
    } @else if (result(); as res) {
      <app-duel-panel [panelClass]="embedded() ? 'border-0 shadow-none bg-transparent' : ''">
        <div class="card-body !items-start !justify-start p-4 sm:p-6">
          <div
            class="grid w-full grid-cols-1 content-start gap-6 lg:grid-cols-[280px_minmax(0,1fr)] lg:gap-8 lg:items-start"
          >
            @if (cardImageLarge(); as src) {
              <div
                class="mx-auto h-fit w-full max-w-[220px] self-start sm:max-w-[260px] lg:mx-0 lg:max-w-[280px] card-art-frame"
              >
                @defer (on idle) {
                  <app-card-tilt-3d [src]="src" [alt]="card()!.name" />
                } @placeholder {
                  <img [src]="src" [alt]="card()!.name" class="w-full" />
                }
              </div>
            }

            <div class="min-w-0 self-start space-y-4 w-full">
              <header class="space-y-3">
                <div class="space-y-1">
                  <h2 class="text-xl sm:text-2xl font-bold leading-tight">{{ card()!.name }}</h2>
                  <p class="text-sm text-base-content/70">
                    {{ card()!.type }}
                    @if (card()!.attribute) {
                      · {{ card()!.attribute }}
                    }
                    @if (card()!.race) {
                      · {{ card()!.race }}
                    }
                  </p>
                  <div class="flex flex-wrap gap-2 text-xs">
                    <span class="badge badge-outline">ID {{ card()!.id }}</span>
                    @if (res.tcgDate) {
                      <span class="badge badge-outline">TCG {{ res.tcgDate }}</span>
                    }
                    @if (card()!.archetype) {
                      <a
                        class="badge badge-primary"
                        routerLink="/search"
                        [queryParams]="{ q: '', archetype: card()!.archetype }"
                        >{{ card()!.archetype }} ↗</a
                      >
                    }
                  </div>
                </div>

                <div
                  class="rounded-xl border border-base-300 bg-base-200/40 p-3 w-full sm:max-w-sm flex flex-col gap-2"
                >
                  <app-verdict-badge
                    mode="verdict"
                    [verdict]="res.verdict"
                    size="lg"
                    [fullWidth]="true"
                  />
                  <app-verdict-badge
                    mode="quantity"
                    [banlistStatus]="res.banlistStatus"
                    size="sm"
                    [fullWidth]="true"
                  />
                </div>

                <a
                  class="btn btn-sm btn-outline btn-primary mr-2"
                  routerLink="/adaptive-lab"
                  [queryParams]="{ seed: card()!.id }"
                  >{{
                    i18n.lang() === 'it' ? 'Parti da questa carta' : 'Build from this card'
                  }}
                  ↗</a
                >
                <app-add-to-decklist-btn
                  variant="labeled"
                  [payload]="deckPayload()"
                  [banlistStatus]="res.banlistStatus"
                />
              </header>

              @if (card()!.desc) {
                <section class="rounded-lg bg-base-200/50 p-4">
                  <h3
                    class="font-semibold mb-2 text-sm uppercase tracking-wide text-base-content/80"
                  >
                    {{ 'result.effect' | translate }}
                  </h3>
                  @if (card()!.local_catalog) {
                    <p class="text-xs text-base-content/65 mb-2">
                      {{
                        i18n.lang() === 'it'
                          ? 'Catalogo locale · testo EN; edizioni e dati live non disponibili.'
                          : 'Local catalog · EN effect text; live printings unavailable.'
                      }}
                    </p>
                  }
                  <p class="text-base leading-relaxed whitespace-pre-line text-base-content/90">
                    {{ card()!.desc }}
                  </p>
                </section>
              }

              <app-native-card-metadata [cardId]="card()!.id" [archetype]="card()!.archetype" />
              @if (card()!.card_sets?.length) {
                <details class="rounded-lg border border-base-300/80 bg-base-200/20 p-3">
                  <summary class="text-sm font-semibold cursor-pointer">
                    {{ i18n.lang() === 'it' ? 'Edizioni e rarità' : 'Printings and rarities' }} ·
                    {{ card()!.card_sets!.length }}
                  </summary>
                  <ul class="mt-3 space-y-2">
                    @for (print of card()!.card_sets; track $index) {
                      <li
                        class="flex flex-wrap items-center justify-between gap-2 text-xs border-t border-base-300 pt-2"
                      >
                        <span>{{ print.set_name }}</span
                        ><span class="text-base-content/65"
                          >{{ print.set_code }} · {{ print.set_rarity }}</span
                        >
                      </li>
                    }
                  </ul>
                </details>
              }
              <details class="rounded-lg border border-base-300/80 bg-base-200/20 group">
                <summary
                  class="cursor-pointer px-4 py-3 text-sm font-semibold text-base-content/80 list-none flex items-center justify-between"
                >
                  <span>{{ 'result.detailsLegality' | translate }}</span>
                  <span
                    class="text-base-content/40 group-open:rotate-180 transition-transform"
                    aria-hidden="true"
                    >▾</span
                  >
                </summary>
                <div class="px-4 pb-4 space-y-3 border-t border-base-300/60 pt-3">
                  <div class="grid grid-cols-1 sm:grid-cols-2 gap-x-4 gap-y-2 text-sm">
                    @if (res.tcgDate) {
                      <div>
                        <span class="font-medium">{{ 'result.tcgDate' | translate }}:</span>
                        {{ res.tcgDate }}
                      </div>
                    }
                    <div>
                      <span class="font-medium">{{ 'result.banlistStatus' | translate }}:</span>
                      {{ banlistStatusLabelKey(res.banlistStatus) | translate }}
                    </div>
                    @if (format()?.banlistEffectiveDate) {
                      <div>
                        <span class="font-medium">{{ 'result.banlistDate' | translate }}:</span>
                        {{ format()!.banlistEffectiveDate }}
                      </div>
                    }
                    @if (format()?.cardPoolEndDate) {
                      <div>
                        <span class="font-medium">{{ 'result.cardPool' | translate }}:</span>
                        {{ format()!.cardPoolEndDate }}
                      </div>
                    }
                  </div>

                  <div>
                    <h4 class="font-medium mb-1 text-sm">{{ 'result.reasons' | translate }}</h4>
                    <ul class="list-disc list-inside text-sm space-y-1 text-base-content/80">
                      @for (reason of res.reasons; track $index) {
                        <li>{{ reason.key | translate: reason.params }}</li>
                      }
                    </ul>
                  </div>
                </div>
              </details>
            </div>
          </div>
        </div>
      </app-duel-panel>
    }
  `,
})
export class LegalityResultComponent {
  readonly card = input<YgoCard | null>(null);
  readonly result = input<LegalityResult | null>(null);
  readonly format = input<YgoFormat | null>(null);
  readonly embedded = input(false);
  readonly historyEntries = input<SearchHistoryEntry[]>([]);

  readonly historyPick = output<SearchHistoryEntry>();

  constructor(protected readonly i18n: I18nService) {}

  quickPickEntry(): SearchHistoryEntry | null {
    return this.historyEntries()[0] ?? null;
  }

  cardImageLarge(): string | null {
    return (
      this.card()?.card_images?.[0]?.image_url ??
      this.card()?.card_images?.[0]?.image_url_small ??
      null
    );
  }

  deckPayload(): AddToDecklistPayload {
    const card = this.card()!;
    return {
      id: card.id,
      name: card.name,
      type: card.type,
      imageUrlSmall: card.card_images?.[0]?.image_url_small ?? null,
    };
  }

  protected readonly verdictBadgeClass = verdictBadgeClass;
  protected readonly verdictLabelKey = verdictLabelKey;
  protected readonly banlistStatusLabelKey = banlistStatusLabelKey;
}
