import { ChangeDetectionStrategy, Component, input } from '@angular/core';
import { CardPreviewDirective } from '../../shared/ui/card-preview/card-preview.directive';
import type { PreviewCard } from '../../shared/ui/card-preview/card-preview.component';
import type { ArenaCard } from './protocollo.models';
@Component({
  selector: 'app-protocollo-card',
  standalone: true,
  imports: [CardPreviewDirective],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `<div
    class="slot"
    [class.defence]="(card()?.position ?? 0) === 4 || (card()?.position ?? 0) === 8"
  >
    @if (card(); as c) {
      @if (c.code && faceUp(c.position)) {
        <img
          [cardPreview]="preview()"
          [src]="
            preview()?.imageUrlSmall ||
            'https://images.ygoprodeck.com/images/cards_small/' + c.code + '.jpg'
          "
          [alt]="preview()?.name || 'Card ' + c.code"
          loading="lazy"
        />
      } @else {
        <span
          class="back"
          [cardPreview]="preview()"
          [attr.aria-label]="preview()?.name || 'Hidden card'"
          >◇</span
        >
      }
      @if (stats() && c.attack !== null && faceUp(c.position)) {
        <span class="stats">{{ c.attack }} / {{ c.defense ?? '–' }}</span>
      }
    } @else {
      <span class="empty">{{ label() }}</span>
    }
  </div>`,
  styles: [
    `
      :host {
        display: block;
        min-width: 0;
      }
      .slot {
        height: clamp(54px, 10vh, 105px);
        display: grid;
        place-items: center;
        position: relative;
        background: var(--ygo-surface-strong);
        border: 1px solid var(--ygo-edge);
        border-radius: 8px;
        overflow: hidden;
      }
      .slot img,
      .back {
        height: 90%;
        max-width: 90%;
        aspect-ratio: 0.69;
        object-fit: contain;
        display: block;
      }
      .back {
        display: grid;
        place-items: center;
        color: var(--color-accent);
        background: repeating-radial-gradient(
          ellipse at center,
          #1d1814 0 7px,
          #8d5b29 8px 10px,
          #1d1814 11px 16px
        );
        border: 2px solid #6f4a24;
        border-radius: 4px;
      }
      .defence img,
      .defence .back {
        transform: rotate(90deg);
        height: 80%;
      }
      .stats {
        position: absolute;
        bottom: 0;
        left: 0;
        right: 0;
        background: #10171ee6;
        text-align: center;
        color: #fff;
        font-size: 0.68rem;
        font-weight: 700;
      }
      .empty {
        font-size: 0.64rem;
        color: var(--ygo-muted);
        text-align: center;
      }
      @media (max-width: 600px) {
        .slot {
          height: clamp(50px, 8vh, 72px);
        }
        .stats {
          font-size: 0.55rem;
        }
      }
    `,
  ],
})
export class ArenaCardComponent {
  faceUp(position: number): boolean {
    return Boolean(position & 5);
  }
  card = input<ArenaCard | null>(null);
  preview = input<PreviewCard | null>(null);
  label = input('');
  stats = input(false);
}
