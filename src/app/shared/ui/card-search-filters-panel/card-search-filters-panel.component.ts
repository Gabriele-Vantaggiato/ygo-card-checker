import { filterChoices, selectedChoice, toggleChoice } from '../../../models/filter-selection';
import { evidenceTagOptions } from '../../../models/public-effect-evidence.model';
import { CYCLE_OPTIONS } from '../../../core/duel-lab/cycle-options';
import {
  ChangeDetectionStrategy,
  afterNextRender,
  ElementRef,
  viewChild,
  Component,
  HostListener,
  computed,
  inject,
  input,
  output,
  signal,
} from '@angular/core';
import {
  AdvancedCardSearchFilters,
  hasActiveAdvancedFilters,
  normalizeAdvancedSearchFilters,
} from '../../../models/card-search-filters.model';
import {
  SEARCH_TYPES,
  SEARCH_RACES,
  SEARCH_ATTRIBUTES,
  SEARCH_CATEGORY_TAGS,
} from '../../../models/card-search-options';
import { TranslatePipe } from '../../pipes/translate.pipe';
import { I18nService } from '../../../services/i18n.service';
import { toSignal } from '@angular/core/rxjs-interop';
import { combineLatest, catchError, of } from 'rxjs';
import { CardSearchIndexService } from '../../../services/card-search-index.service';
import { CardKnowledgeIndexService } from '../../../services/card-knowledge-index.service';
import { FormatStore } from '../../../core/stores/format.store';
import { bannedMechanicFor } from '../../../utils/format-mechanics.utils';
import { NativeMetadataService } from '../../../services/native-metadata.service';
import {
  SearchFacet,
  buildSearchFacets,
  normalizeSearchText,
} from '../../../models/search-dictionary.model';
import { duelBridgeUrl } from '../../../core/duel-lab/bridge-endpoint';
import { nativeFilterOptions } from '../../../models/native-metadata.model';

type StringFilterKey =
  | 'type'
  | 'race'
  | 'attribute'
  | 'archetype'
  | 'categoryTag'
  | 'nativeType'
  | 'nativeCategory'
  | 'cycleProfile'
  | 'nativeEvidence'
  | 'setcode'
  | 'nameTerms'
  | 'legalOnly'
  | 'sort'
  | 'levels';
type NumericFilterKey =
  | 'levelMin'
  | 'levelMax'
  | 'atkMin'
  | 'atkMax'
  | 'defMin'
  | 'defMax'
  | 'scaleMin'
  | 'scaleMax';

const STRING_KEYS: readonly StringFilterKey[] = [
  'type',
  'race',
  'attribute',
  'archetype',
  'categoryTag',
  'nativeType',
  'nativeCategory',
  'cycleProfile',
  'nativeEvidence',
  'setcode',
  'nameTerms',
  'legalOnly',
  'sort',
  'levels',
];
const NUMERIC_KEYS: readonly NumericFilterKey[] = [
  'levelMin',
  'levelMax',
  'atkMin',
  'atkMax',
  'defMin',
  'defMax',
  'scaleMin',
  'scaleMax',
];

@Component({
  selector: 'app-card-search-filters-panel',
  standalone: true,
  imports: [TranslatePipe],
  changeDetection: ChangeDetectionStrategy.OnPush,
  templateUrl: './card-search-filters-panel.component.html',
})
export class CardSearchFiltersPanelComponent {
  private readonly modal = viewChild.required<ElementRef<HTMLDialogElement>>('panel');
  constructor() {
    afterNextRender(() => {
      const dialog = this.modal().nativeElement;
      if (!dialog.open) dialog.showModal();
    });
  }
  readonly filters = input.required<AdvancedCardSearchFilters>();
  readonly filtersChange = output<AdvancedCardSearchFilters>();
  readonly close = output<void>();

  private readonly nativeI18n = inject(I18nService);
  private readonly index = inject(CardSearchIndexService);
  private readonly native = inject(NativeMetadataService);
  private readonly formats = inject(FormatStore);
  private readonly knowledge = inject(CardKnowledgeIndexService);
  private readonly data = toSignal(
    combineLatest([
      this.index.loadIndex$(),
      this.native.load$(),
      this.index.loadDictionary$(),
      this.knowledge.formatLegality$,
    ]).pipe(catchError(() => of(null))),
    { initialValue: null },
  );
  readonly facets = computed(() => {
    const d = this.data();
    if (!d) return null;
    const format = this.formats.formatId();
    const legal = d[3]
      ? new Set(
          d[0]
            .filter(
              (c) =>
                d[3]?.playable[c.id]?.includes(format) &&
                !bannedMechanicFor(format, c.type) &&
                !/Skill Card|Token/i.test(c.type),
            )
            .map((c) => c.id),
        )
      : undefined;
    return buildSearchFacets(d[0], d[1], d[2], this.nativeI18n.lang(), legal);
  });
  readonly searchTypes = computed(() => this.facets()?.types.map((x) => x.value) ?? SEARCH_TYPES);
  readonly searchRaces = computed(() => this.facets()?.races.map((x) => x.value) ?? SEARCH_RACES);
  readonly searchAttributes = computed(
    () => this.facets()?.attributes.map((x) => x.value) ?? SEARCH_ATTRIBUTES,
  );
  facetLabel(option: SearchFacet): string {
    return (
      option.label +
      ' (' +
      (option.playableCount === undefined ? '' : option.playableCount + '/') +
      option.count +
      ')'
    );
  }
  readonly archetypeQuery = signal('');
  readonly setQuery = signal('');
  readonly archetypeOptions = computed(() =>
    this.visible(this.facets()?.archetypes ?? [], this.archetypeQuery(), this.filters().archetype),
  );
  readonly setOptions = computed(() =>
    this.visible(this.facets()?.sets ?? [], this.setQuery(), this.filters().setcode),
  );
  private visible(options: SearchFacet[], query: string, selected?: string) {
    const q = normalizeSearchText(query.trim());
    return options.filter(
      (x) =>
        x.value === selected ||
        ((!this.filters().legalOnly || x.playableCount === undefined || x.playableCount > 0) &&
          (!q || normalizeSearchText(x.label + ' ' + (x.aliases ?? '')).includes(q))),
    );
  }
  applyNameDiscovery(value: string) {
    const next = { ...this.filters(), nameTerms: value };
    delete next.archetype;
    delete next.setcode;
    this.filtersChange.emit(normalizeAdvancedSearchFilters(next));
  }
  t(it: string, en: string) {
    return this.nativeI18n.lang() === 'it' ? it : en;
  }

  private readonly iconRoot = duelBridgeUrl() + '/icons/';
  readonly typeChips = [
    { value: '', icon: 'action-card-stack', it: 'Tutti', en: 'All' },
    { value: '1', icon: 'action-monster', it: 'Mostri', en: 'Monsters' },
    { value: '2', icon: 'type-spell', it: 'Magie', en: 'Spells' },
    { value: '4', icon: 'type-trap', it: 'Trappole', en: 'Traps' },
    { value: '64', icon: 'type-fusion', it: 'Fusione', en: 'Fusion' },
    { value: '128', icon: 'type-ritual', it: 'Rituale', en: 'Ritual' },
    { value: '8192', icon: 'type-synchro', it: 'Synchro', en: 'Synchro' },
    { value: '8388608', icon: 'type-xyz', it: 'Xyz', en: 'Xyz' },
  ];
  readonly cycleOptions = CYCLE_OPTIONS;
  readonly categoryChips = [
    { value: '9', icon: 'genres-search-deck', it: 'Ricerca', en: 'Search' },
    { value: '18', icon: 'genres-special-summon', it: 'Ev. Speciale', en: 'Special Summon' },
    { value: '10', icon: 'genres-recover-cards-from-graveyard', it: 'Recupero', en: 'Recovery' },
    { value: '8', icon: 'genres-increase-draw', it: 'Pescata', en: 'Draw' },
    { value: '2', icon: 'genres-remove-card-from-play', it: 'Bandire', en: 'Banish' },
    { value: '31', icon: 'genres-cancel-out-effect', it: 'Negazione', en: 'Negate' },
  ];
  icon(group: 'attribute-orbs' | 'pixel' | 'yugipedia', file: string): string {
    return this.iconRoot + group + '/' + file + '.png';
  }
  levelIcon() {
    return this.iconRoot + 'level/level-star.png';
  }
  iconMissing(event: Event) {
    (event.target as HTMLImageElement).style.display = 'none';
  }
  chipType(value: string) {
    const next = { ...this.filters() };
    delete next.type;
    const selected = toggleChoice(next.nativeType, value ? 'mdpro:type:' + value : '');
    if (selected) next.nativeType = selected;
    else delete next.nativeType;
    this.filtersChange.emit(normalizeAdvancedSearchFilters(next));
  }
  readonly levelChoices = Array.from({ length: 14 }, (_, i) => String(i));
  selected = selectedChoice;
  selectionLabel(value?: string) {
    return filterChoices(value).join(' / ');
  }
  singleOrMultiple(value?: string) {
    return filterChoices(value).length > 1 ? '__multi__' : (value ?? '');
  }
  toggleField(key: StringFilterKey, value: string) {
    this.setField(key, toggleChoice(this.filters()[key], value));
  }
  chipFamily(value: string) {
    const next = { ...this.filters(), setcode: value };
    delete next.archetype;
    this.filtersChange.emit(normalizeAdvancedSearchFilters(next));
  }
  readonly searchCategoryTags = SEARCH_CATEGORY_TAGS;
  readonly publicEvidenceOptions = evidenceTagOptions;
  readonly nativeOptions = computed(() => nativeFilterOptions(this.nativeI18n.lang() === 'en'));
  readonly nativeTypes = computed(() =>
    this.nativeOptions().filter((x) => x.value.startsWith('mdpro:type:')),
  );
  readonly nativeCategories = computed(() =>
    this.nativeOptions().filter((x) => x.value.startsWith('mdpro:category:')),
  );

  readonly activeCount = computed(
    () => Object.keys(normalizeAdvancedSearchFilters(this.filters())).length,
  );
  readonly hasActive = computed(() => hasActiveAdvancedFilters(this.filters()));

  @HostListener('document:keydown', ['$event'])
  onKeydown(event: KeyboardEvent): void {
    if (event.key === 'Escape') {
      event.preventDefault();
      this.close.emit();
    }
  }

  setField(key: StringFilterKey | NumericFilterKey, rawValue: string): void {
    const current = this.filters();
    const next: AdvancedCardSearchFilters = { ...current };

    if ((STRING_KEYS as readonly string[]).includes(key)) {
      const trimmed = rawValue.trim();
      if (trimmed) {
        (next as Record<string, string>)[key] = trimmed;
      } else {
        delete (next as Record<string, unknown>)[key];
      }
    } else if ((NUMERIC_KEYS as readonly string[]).includes(key)) {
      const parsed = rawValue.trim() === '' ? NaN : Number(rawValue);
      if (Number.isFinite(parsed)) {
        (next as Record<string, number>)[key] = parsed;
      } else {
        delete (next as Record<string, unknown>)[key];
      }
    }

    this.filtersChange.emit(next);
  }

  reset(): void {
    this.archetypeQuery.set('');
    this.setQuery.set('');
    this.filtersChange.emit({});
  }
}
