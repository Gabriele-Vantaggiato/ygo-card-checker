import { cardEvidenceManifest, evidenceLabel } from '../../../models/public-effect-evidence.model';
import {
  Component,
  ChangeDetectionStrategy,
  input,
  inject,
  effect,
  signal,
  computed,
} from '@angular/core';
import { KeyValuePipe } from '@angular/common';
import { toSignal } from '@angular/core/rxjs-interop';
import { RouterLink } from '@angular/router';
import { CardSearchIndexService } from '../../../services/card-search-index.service';
import { displaySetLabel } from '../../../models/search-dictionary.model';
import { NativeMetadataService } from '../../../services/native-metadata.service';
import {
  NativeMetadataIndex,
  LocalEffectLabels,
  attributeLabels,
  raceLabels,
  nativeTypeLabels,
  nativeCategoryLabels,
  linkArrows,
  hasBit,
  labelSlots,
} from '../../../models/native-metadata.model';
import { I18nService } from '../../../services/i18n.service';
@Component({
  selector: 'app-native-card-metadata',
  standalone: true,
  imports: [RouterLink, KeyValuePipe],
  changeDetection: ChangeDetectionStrategy.OnPush,
  templateUrl: './native-card-metadata.component.html',
  styles: [
    `
      :host {
        display: block;
        min-width: 0;
      }
      .facts,
      .chips {
        display: flex;
        flex-wrap: wrap;
        gap: 0.3rem;
      }
      .chip {
        display: inline-flex;
        gap: 0.25rem;
        border: 1px solid color-mix(in srgb, currentColor 24%, transparent);
        border-radius: 0.35rem;
        padding: 0.13rem 0.38rem;
        font-size: 0.73rem;
        line-height: 1.35;
      }
      .group {
        border-top: 1px solid color-mix(in srgb, currentColor 20%, transparent);
        padding-top: 0.45rem;
        margin-top: 0.45rem;
      }
      .muted {
        opacity: 0.7;
        font-size: 0.72rem;
      }
      .native-panel {
        padding: 0.75rem;
        border-radius: 0.65rem;
        background: color-mix(in srgb, currentColor 4%, transparent);
        border: 1px solid color-mix(in srgb, currentColor 15%, transparent);
      }
      summary {
        cursor: pointer;
        font-weight: 600;
        font-size: 0.84rem;
      }
      .labels li {
        font-size: 0.8rem;
        margin: 0.25rem 0;
        overflow-wrap: anywhere;
      }
      .script {
        font-family: monospace;
        font-size: 0.68rem;
        overflow-wrap: anywhere;
      }
      .compact {
        margin: 0.25rem 0;
      }
      .evidence-actions {
        display: flex;
        flex-wrap: wrap;
        gap: 0.4rem;
        margin-block: 0.4rem;
      }
      @media (max-width: 640px) {
        .evidence-actions > button {
          min-height: 44px;
          width: 100%;
          margin: 0;
          scroll-margin-block: 7rem;
        }
      }
      .warn {
        color: inherit;
        background: color-mix(in srgb, orange 14%, transparent);
        padding: 0.35rem;
        border-radius: 0.35rem;
        font-size: 0.73rem;
      }
    `,
  ],
})
export class NativeCardMetadataComponent {
  readonly cardId = input.required<number>();
  readonly compact = input(false);
  readonly archetype = input<string | null | undefined>();
  private readonly svc = inject(NativeMetadataService);
  private readonly searchIndex = inject(CardSearchIndexService);
  private readonly dictionary = toSignal(this.searchIndex.loadDictionary$(), {
    initialValue: null,
  });
  readonly i18n = inject(I18nService);
  readonly index = signal<NativeMetadataIndex | null>(null);
  readonly loaded = signal(false);
  readonly detailsOpen = signal(false);
  readonly labels = signal<LocalEffectLabels | null>(null);
  readonly loadingLabels = signal(false);
  readonly labelsRequested = signal(false);
  readonly row = computed(() => this.index()?.entries[String(this.cardId())]);
  readonly facts = computed(() => this.row()?.[2]);
  readonly crosswalkOpen = signal(false);
  readonly showEvidenceJson = signal(false);
  readonly crosswalk = computed(() => this.index()?.publicComparison?.cards[this.cardId()]);
  readonly evidenceManifest = computed(() =>
    cardEvidenceManifest(this.index()?.publicComparison, this.cardId()),
  );
  readonly crosswalkLabels = computed(() => {
    const r = this.crosswalk(),
      comparison = this.index()?.publicComparison;
    if (!r || !comparison) return null;
    const label = (idx: number) =>
      evidenceLabel(comparison.tagDictionary[idx], this.lang() === 'en');
    return {
      script: r[8].map(label),
      md: r[9].map(label),
      rd: r[10].map(label),
      differences: comparison.fields.filter((_, i) => ((r[1] ?? 0) & (1 << i)) !== 0),
    };
  });
  readonly lang = computed(() => this.i18n.lang());
  readonly families = computed(() => {
    const codes = new Set<number>();
    for (const code of this.facts()?.[11] ?? []) {
      codes.add(code);
      if ((code & 0xfff) > 0) codes.add(code & 0xfff);
    }
    return [...codes]
      .map((code) => ({
        code,
        label: displaySetLabel(this.dictionary(), code, this.lang()),
        direct: (this.facts()?.[11] ?? []).includes(code),
      }))
      .sort((a, b) => a.label.localeCompare(b.label));
  });
  readonly sources = computed(() =>
    [1, 2, 4].flatMap((b, i) =>
      hasBit(this.row()?.[0], b) ? [this.index()?.sources[i] ?? ''] : [],
    ),
  );
  readonly selectedSource = computed(() => {
    const b = this.row()?.[1];
    return b === 1 ? 'MDPro4' : b === 2 ? 'YGORD' : b === 4 ? 'YGORD All-in-One' : null;
  });
  readonly types = computed(() => nativeTypeLabels(this.facts()?.[2] ?? 0, this.lang() === 'en'));
  readonly race = computed(() => raceLabels(this.facts()?.[3] ?? 0));
  readonly attr = computed(() => attributeLabels(this.facts()?.[4] ?? 0));
  readonly categories = computed(() =>
    nativeCategoryLabels(this.facts()?.[12], this.lang() === 'en'),
  );
  readonly labelCounts = computed(
    () => this.row()?.[3].map((x) => labelSlots(x).length) ?? [0, 0, 0, 0],
  );
  readonly availableLabels = computed(() => this.labelCounts().some((n) => n > 0));
  readonly slots = computed(
    () =>
      this.labels()
        ?.strings.map((value, i) => ({ slot: i + 1, value }))
        .filter((x) => x.value.trim()) ?? [],
  );
  readonly script = computed(
    () =>
      this.row()?.[5]
        ?.map((i) => this.index()?.dictionary[i])
        .filter(Boolean) ?? [],
  );
  readonly restriction = computed(() =>
    this.script()
      .filter((x) => x?.startsWith('RestrictionEvidence:'))
      .map((x) => x!.split(':')[1]),
  );
  readonly otherScript = computed(() =>
    this.script().filter((x) => !x?.startsWith('RestrictionEvidence:')),
  );
  constructor() {
    effect((onCleanup) => {
      const sub = this.svc.load$().subscribe((v) => {
        this.index.set(v);
        this.loaded.set(true);
      });
      onCleanup(() => sub.unsubscribe());
    });
    effect(() => {
      this.cardId();
      this.lang();
      this.detailsOpen.set(false);
      this.crosswalkOpen.set(false);
      this.showEvidenceJson.set(false);
      this.labelsRequested.set(false);
      this.labels.set(null);
      this.loadingLabels.set(false);
    });
    effect((onCleanup) => {
      const id = this.cardId(),
        lang = this.lang();
      if (!this.labelsRequested()) return;
      this.loadingLabels.set(true);
      const sub = this.svc.labels$(id, lang).subscribe((x) => {
        this.labels.set(x);
        this.loadingLabels.set(false);
      });
      onCleanup(() => sub.unsubscribe());
    });
  }
  readonly evidenceJson = computed(() =>
    this.evidenceManifest() ? JSON.stringify(this.evidenceManifest(), null, 2) : '',
  );
  exportEvidence() {
    const manifest = this.evidenceManifest();
    if (!manifest) return;
    const url = URL.createObjectURL(
      new Blob([JSON.stringify(manifest, null, 2)], { type: 'application/json' }),
    );
    const anchor = document.createElement('a');
    anchor.href = url;
    anchor.download = 'ygocc-card-' + manifest.cardId + '-evidence.json';
    document.body.appendChild(anchor);
    anchor.click();
    anchor.remove();
    setTimeout(() => URL.revokeObjectURL(url), 30000);
  }
  t(it: string, en: string) {
    return this.lang() === 'en' ? en : it;
  }
  bit(v: number | null | undefined, b: number) {
    return hasBit(v, b);
  }
  arrows(mask: number) {
    return linkArrows(mask);
  }
  hex(n: number) {
    return '0x' + n.toString(16).toUpperCase();
  }
  stat(n: number | null) {
    return n === null || n < 0 ? '?' : String(n);
  }
  get labelSourceNames() {
    return ['MDPro4 EN', 'MDPro4 IT', 'YGORD', 'YGORD All-in-One'];
  }
}
