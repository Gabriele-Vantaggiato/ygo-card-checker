import { Directive, ElementRef, HostListener, inject, input, output } from '@angular/core';
import { decodeAddress } from './arena-interaction';
import type { ArenaAddress } from './protocollo.models';

export interface ArenaDrag {
  source: ArenaAddress;
  x: number;
  y: number;
}

/** Both mouse and touch use the same pointer gesture. Keyboard uses the usual button click. */
@Directive({
  selector: '[arenaSource]',
  standalone: true,
  host: { '[class.arena-touch]': 'arenaCanDrag()' },
})
export class ArenaGestureDirective {
  readonly arenaSource = input.required<ArenaAddress>();
  readonly arenaCanDrag = input(false);
  readonly arenaPick = output<ArenaAddress>();
  readonly arenaDrop = output<{ source: ArenaAddress; destination: ArenaAddress }>();
  readonly arenaDrag = output<ArenaDrag | null>();
  private readonly ref = inject<ElementRef<HTMLElement>>(ElementRef);
  private pointer: number | null = null;
  private start = { x: 0, y: 0 };
  private moving = false;
  @HostListener('pointerdown', ['$event'])
  begin(e: PointerEvent) {
    if (e.button !== 0 || !this.arenaCanDrag()) return;
    this.pointer = e.pointerId;
    this.start = { x: e.clientX, y: e.clientY };
    this.moving = false;
    this.ref.nativeElement.setPointerCapture(e.pointerId);
  }
  @HostListener('pointermove', ['$event'])
  move(e: PointerEvent) {
    if (this.pointer !== e.pointerId) return;
    if (!this.moving && Math.hypot(e.clientX - this.start.x, e.clientY - this.start.y) < 9) return;
    this.moving = true;
    e.preventDefault();
    this.arenaDrag.emit({ source: this.arenaSource(), x: e.clientX, y: e.clientY });
  }
  @HostListener('pointerup', ['$event'])
  end(e: PointerEvent) {
    if (this.pointer !== e.pointerId) return;
    if (this.moving) {
      e.preventDefault();
      const target = document.elementFromPoint(e.clientX, e.clientY)?.closest('[data-arena-drop]');
      const destination = decodeAddress(target?.getAttribute('data-arena-drop'));
      if (destination) this.arenaDrop.emit({ source: this.arenaSource(), destination });
      this.arenaDrag.emit(null);
    }
    this.pointer = null;
  }
  @HostListener('pointercancel')
  cancel() {
    this.pointer = null;
    this.moving = false;
    this.arenaDrag.emit(null);
  }
  @HostListener('click', ['$event'])
  pick(e: MouseEvent) {
    if (this.moving) {
      this.moving = false;
      e.preventDefault();
      return;
    }
    this.arenaPick.emit(this.arenaSource());
  }
}
