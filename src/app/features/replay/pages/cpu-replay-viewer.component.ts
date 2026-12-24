import {
  ChangeDetectionStrategy,
  Component,
  DestroyRef,
  computed,
  inject,
  signal,
} from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { RouterLink } from '@angular/router';
import { I18nService } from '../../../services/i18n.service';
import { CpuReplayService } from '../../../core/duel-lab/cpu-replay.service';
import { ProtocolCatalogService } from '../../../core/duel-lab/protocol-catalog.service';

@Component({
  selector: 'app-cpu-replay-viewer',
  standalone: true,
  imports: [CommonModule, FormsModule, RouterLink],
  templateUrl: './cpu-replay-viewer.component.html',
  styleUrl: './cpu-replay-viewer.component.css',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class CpuReplayViewerComponent {
  private readonly i18n = inject(I18nService);
  private readonly catalog = inject(ProtocolCatalogService);
  private readonly destroy = inject(DestroyRef);
  readonly replay = inject(CpuReplayService);
  readonly selected = this.replay.selection;
  readonly report = this.replay.report;
  readonly busy = signal(false);
  readonly error = signal('');
  readonly frameIndex = signal(0);
  readonly frame = computed(() => this.report()?.trace?.frames[this.frameIndex()] ?? null);
  readonly frames = computed(() => this.report()?.trace?.frames ?? []);
  readonly goalIndex = computed(() => {
    const goal = this.selected()?.series.goalId;
    return goal
      ? this.frames().findIndex((f) =>
          f.own.monsters.some((c) => c?.code === goal && !!(c.position & 5)),
        )
      : -1;
  });
  private controller: AbortController | null = null;
  constructor() {
    this.destroy.onDestroy(() => this.controller?.abort());
    void this.catalog.load().catch(() => {});
    if (this.selected() && !this.report()) void this.run();
  }
  t(it: string, en: string): string {
    return this.i18n.lang() === 'it' ? it : en;
  }
  async run() {
    if (this.busy() || !this.selected()) return;
    this.error.set('');
    this.busy.set(true);
    this.frameIndex.set(0);
    this.replay.report.set(null);
    const ctl = new AbortController();
    this.controller = ctl;
    try {
      await this.replay.replay(ctl.signal);
    } catch (e) {
      if (!ctl.signal.aborted) this.error.set(e instanceof Error ? e.message : 'Replay failed.');
      else this.error.set(this.t('Replay interrotto.', 'Replay cancelled.'));
    } finally {
      if (this.controller === ctl) {
        this.controller = null;
        this.busy.set(false);
      }
    }
  }
  cancel() {
    this.controller?.abort();
  }
  choose(index: number) {
    if (this.busy()) return;
    try {
      this.replay.choose(Number(index));
      void this.run();
    } catch (e) {
      this.error.set(String(e));
    }
  }
  step(index: number) {
    const n = this.frames().length;
    this.frameIndex.set(Math.max(0, Math.min(n - 1, Number(index) || 0)));
  }
  name(id: number | null): string {
    return id === null
      ? this.t('Carta coperta / ignota', 'Face-down / unknown')
      : (this.catalog.data()?.cards.get(id)?.name ?? this.t('Carta ', 'Card ') + id);
  }
  art(id: number | null): string | null {
    return id === null ? null : (this.catalog.data()?.cards.get(id)?.imageSmall ?? null);
  }
  actor(seat: number | null): string {
    return seat === null
      ? '—'
      : seat === this.selected()?.series.rows[this.selected()!.index].testedSeat
        ? this.t('Mazzo in prova', 'Tested deck')
        : this.t('Avversario', 'Opponent');
  }
  result(name: string): string {
    return (
      (
        {
          win: this.t('Vittoria', 'Win'),
          loss: this.t('Sconfitta', 'Loss'),
          draw: this.t('Pareggio', 'Draw'),
          capped: this.t('Limite raggiunto', 'Capped'),
          failed: this.t('Errore motore', 'Engine failure'),
        } as Record<string, string>
      )[name] ?? name
    );
  }
  action(name: string): string {
    return (
      (
        {
          start: this.t('Apertura osservata', 'Observed opening'),
          summon: this.t('Evocazione normale', 'Normal summon'),
          special: this.t('Evocazione speciale', 'Special summon'),
          activate: this.t('Attivazione', 'Activation'),
          attack: this.t('Attacco', 'Attack'),
          phase: this.t('Passaggio fase', 'Phase change'),
          position: this.t('Posizione', 'Position'),
          place: this.t('Collocazione', 'Place'),
          select: this.t('Selezione', 'Select'),
          unselect: this.t('Deselezione', 'Unselect'),
          confirm: this.t('Conferma', 'Confirm'),
          'set-monster': this.t('Set mostro', 'Set monster'),
          'set-spell': this.t('Set magia/trappola', 'Set spell/trap'),
          other: this.t('Risposta al motore', 'Core response'),
        } as Record<string, string>
      )[name] ?? name
    );
  }
  phase(name: string): string {
    return (
      (
        {
          '1': 'Draw',
          '2': 'Standby',
          '4': 'Main 1',
          '8': 'Battle start',
          '16': 'Battle step',
          '32': 'Damage',
          '64': 'Damage calculation',
          '128': 'Battle',
          '256': 'Main 2',
          '512': 'End',
        } as Record<string, string>
      )[name] ?? name
    );
  }
}
