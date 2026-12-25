import { evolutionResearch } from '../../core/duel-lab/evolution-exploration';
import { DuelLearningService } from '../../core/duel-lab/duel-learning.service';
import {
  deckIdentity,
  applyLearningSwap,
  latestHandLearning,
  rejectedLearningSwap,
  liveLearning,
  learningSummary,
  evaluateLearningComparison,
  type LearningSwap,
} from '../../core/duel-lab/duel-learning';
import {
  familyFacets,
  cardFamilyKeys,
  matchesFamily,
  type FamilyDictionary,
} from '../../core/duel-lab/family-filters';
import { quantityByName } from '../../core/duel-lab/deck-rules';
import {
  matchChoice,
  selectedChoice,
  toggleChoice,
  filterChoices,
} from '../../models/filter-selection';
import {
  reviewDeckFit,
  type FitReport,
  type FitSwap,
  type FitLinkKind,
} from '../../core/duel-lab/deck-fit-helper';
import { type BatchCpuProfile, supportedBatchProfiles } from '../../core/duel-lab/cpu-profile';
import { pairedGoalDelta } from '../../core/duel-lab/duel-comparison';
import { CpuReplayService } from '../../core/duel-lab/cpu-replay.service';
import {
  type CpuReplaySeries,
  replaySeriesFromReport,
} from '../../core/duel-lab/cpu-replay.models';
import { summonRequirement, requirementLabel } from '../../core/duel-lab/summon-requirements';
import {
  nativeBlueprint,
  nativeMarkers,
  nativeRouteLabel,
} from '../../core/duel-lab/native-planner';
import { darkMagicianDirectRate } from '../../core/duel-lab/anchor-diagnostics';
import { planAnchor } from '../../core/duel-lab/anchor-planner';
import { cyclicPlan, type CycleVariant } from '../../core/duel-lab/cycle-construction';
import { normalizedSeedName, observedMonsterGoal } from '../../core/duel-lab/protocol-analysis';
import { ProtocolCatalogService } from '../../core/duel-lab/protocol-catalog.service';
import { duelBridgeUrl } from '../../core/duel-lab/bridge-endpoint';
import {
  ChangeDetectionStrategy,
  Component,
  DestroyRef,
  computed,
  effect,
  inject,
  signal,
} from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { ActivatedRoute, Router } from '@angular/router';
import {
  EffectGraphIndex,
  effectLinks,
  studyProtocol,
  validOpening,
} from '../../core/duel-lab/effect-graph';
import {
  bujinBlueprint,
  bujinCompact,
  bujinMetrics,
  BUJIN_YAMATO,
  BUJIN_MARKERS,
} from '../../core/duel-lab/bujin-blueprint';
import { FormsModule } from '@angular/forms';
import { CardPreviewDirective } from '../../shared/ui/card-preview/card-preview.directive';
import { NativeCardMetadataComponent } from '../../shared/ui/native-card-metadata/native-card-metadata.component';
import { PreviewCard } from '../../shared/ui/card-preview/card-preview.component';
import { TranslatePipe } from '../../shared/pipes/translate.pipe';
import { YgoCard } from '../../models/ygo-card.model';
import { YgoApiService } from '../../services/ygo-api.service';
import { CardSearchIndexService, SearchIndexEntry } from '../../services/card-search-index.service';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { DecklistStore } from '../decklist/stores/decklist.store';
import { I18nService } from '../../services/i18n.service';
import { FormatStore } from '../../core/stores/format.store';
import { DecklistCard, DeckSection } from '../../models/decklist.model';
import { SemanticCardProfile } from '../../models/semantic-card.model';
import {
  splitDeckIntoYdkeSections,
  ydkeSectionsToUrl,
  parseYdkeUrl,
} from '../../services/ydke.service';
import {
  LabDeck,
  LabCard,
  ReferenceDeck,
  Candidate,
  HandReport,
  EMPTY_DECK,
  cloneDeck,
  deckErrors,
  bag,
  parseYdk,
  serializeYdk,
  editDeck,
  evaluateHands,
  recommend,
  DuelOutcome,
  pairedWinDelta,
  rankUpRoutes,
  rank4Blueprint,
  modeledGoalAccess,
  directRank4Blueprint,
  pairedSwapOpening,
} from '../../core/duel-lab/deck-engine';

interface Health {
  ok: boolean;
  trainingSupported?: boolean;
  cpuProfiles?: Array<string | { id: string; name?: string }>;
  engineVersion?: string;
  engineCompat?: { chainEnabled: boolean; redmdEnabled: boolean };
  effectLabels?: { available: boolean; source: string };
  profile?: unknown;
  limitations?: unknown;
}
interface DuelReport {
  cpuProfile?: string;
  effectLabels?: { source: string; labeledCards?: number; labels?: number };
  training?: boolean;
  trainingOpening?: number[];
  goalId?: number | null;
  goalReached?: number | null;
  goalRate?: number | null;
  status: string;
  profile: unknown;
  seed: number;
  games: number;
  wins: number;
  losses: number;
  draws: number;
  capped: number;
  failed: number;
  winRate: number | null;
  averageTurns: number | null;
  results?: (DuelOutcome & {
    openingMatch?: boolean;
    openingIds?: number[];
    turns?: number;
    goalReached?: boolean;
  })[];
}
interface Comparison {
  base: HandReport | null;
  draft: HandReport | null;
  goalBase?: number | null;
  goalDraft?: number | null;
}
const LOOPBACK = duelBridgeUrl();
type DeckRow = { id: number; cards: number; card?: LabCard; section: DeckSection };
@Component({
  selector: 'app-adaptive-lab',
  standalone: true,
  imports: [FormsModule, CardPreviewDirective, TranslatePipe, NativeCardMetadataComponent],
  changeDetection: ChangeDetectionStrategy.OnPush,
  templateUrl: './adaptive-lab.page.html',
  styleUrls: [
    './adaptive-lab.page.css',
    './adaptive-lab.controls.css',
    './adaptive-lab.cards.css',
    './adaptive-lab.compact.css',
  ],
})
export class AdaptiveLabPage {
  readonly store = inject(DecklistStore);
  readonly formats = inject(FormatStore);
  readonly i18n = inject(I18nService);
  private readonly http = inject(HttpClient);
  private readonly destroy = inject(DestroyRef);
  readonly catalog = signal<ReadonlyMap<number, LabCard>>(new Map());
  readonly aliases = signal<Readonly<Record<string, string>>>({});
  readonly families = signal<FamilyDictionary>({});
  readonly profiles = signal<ReadonlyMap<number, SemanticCardProfile>>(new Map());
  readonly corpus = signal<ReferenceDeck[]>([]);
  readonly localRefs = signal<ReferenceDeck[]>([]);
  readonly dataReady = signal(false);
  readonly loading = signal(true);
  readonly loadError = signal(false);
  readonly base = signal<LabDeck>(EMPTY_DECK());
  readonly draft = signal<LabDeck>(EMPTY_DECK());
  readonly source = signal('');
  readonly variantName = signal('');
  readonly savedChoice = signal('');
  readonly refChoice = signal('');
  readonly seedGoal = signal<number | null>(null);
  readonly cyclePlan = signal<ReturnType<typeof cyclicPlan> | null>(null);
  readonly cycleChoice = signal<string | null>(null);
  readonly referenceYdke = computed(() =>
    this.cyclePlan()?.reference.deck ? ydkeSectionsToUrl(this.cyclePlan()!.reference.deck!) : '',
  );
  readonly bujinPlan = computed(() => bujinBlueprint(this.goalCard(), this.catalog()));
  readonly bujinReport = computed(() =>
    this.seedGoal() === BUJIN_YAMATO
      ? bujinMetrics(
          this.draft(),
          this.catalog(),
          Number(this.seed()) >>> 0,
          Math.min(5000, Math.max(100, Math.trunc(Number(this.trials()) || 1500))),
          this.handSize(),
        )
      : null,
  );
  readonly goalCard = computed(() =>
    this.seedGoal() !== null ? this.catalog().get(this.seedGoal()!) : undefined,
  );
  readonly observableGoal = computed(() => observedMonsterGoal(this.goalCard()));
  readonly goalRequirement = computed(() => summonRequirement(this.goalCard()));
  materialLabel(card: LabCard): string {
    return (
      nativeRouteLabel(card, this.catalog(), this.i18n.lang() !== 'it') ??
      requirementLabel(summonRequirement(card), this.i18n.lang() !== 'it')
    );
  }
  readonly goalRoutes = computed(() => rankUpRoutes(this.goalCard(), this.catalog()));
  readonly goalBlueprint = computed(() => {
    const goal = this.goalCard();
    return goal
      ? (rank4Blueprint(goal, this.catalog()) ??
          directRank4Blueprint(goal, this.catalog()) ??
          nativeBlueprint(goal, this.catalog()))
      : null;
  });
  readonly generalPlan = computed(() => {
    const goal = this.goalCard();
    if (!goal || this.goalBlueprint() || this.bujinPlan()) return null;
    return planAnchor(goal, this.catalog(), this.profiles(), this.corpus());
  });
  readonly anchor = signal<number | null>(null);
  readonly query = signal('');
  readonly section = signal<'main' | 'extra'>('main');
  readonly rogue = signal(true);
  readonly cut = signal<number | null>(null);
  readonly workspaceTab = signal<'build' | 'test' | 'protocol'>('build');
  readonly deckSection = signal<DeckSection>('main');
  readonly poolMode = signal<'synergy' | 'all' | 'effect'>('synergy');
  readonly poolRevealed = signal(false);
  readonly poolQuery = signal('');
  readonly filterKind = signal('all');
  readonly filterAttr = signal('all');
  readonly filterRace = signal('all');
  readonly filterArchetype = signal('all');
  readonly filterSupport = signal('all');
  readonly filterLevels = signal('all');
  readonly levelChoices = Array.from({ length: 14 }, (_, i) => String(i));
  selected = selectedChoice;
  selectionLabel(v: string) {
    return filterChoices(v).join(' / ');
  }
  readonly filterPage = signal(0);
  readonly inspected = signal<LabCard | null>(null);
  readonly detail = signal<YgoCard | null>(null);
  readonly detailLoading = signal(false);
  readonly localDetails = signal<ReadonlyMap<number, SearchIndexEntry>>(new Map());
  readonly exportOpen = signal(false);
  readonly goalPolicy = signal(false);
  readonly ydkeCode = computed(() => ydkeSectionsToUrl(this.draft()));
  readonly kindFilters = [
    { id: 'all', glyph: '◉', it: 'Tutte', en: 'All' },
    { id: 'monster', glyph: '♞', it: 'Mostri', en: 'Monsters' },
    { id: 'spell', glyph: '✧', it: 'Magie', en: 'Spells' },
    { id: 'trap', glyph: '⛨', it: 'Trappole', en: 'Traps' },
    { id: 'xyz', glyph: '✦', it: 'Xyz', en: 'Xyz' },
    { id: 'synchro', glyph: '✷', it: 'Synchro', en: 'Synchro' },
    { id: 'fusion', glyph: '◇', it: 'Fusioni', en: 'Fusion' },
  ];
  readonly attributeFilters = [
    { id: 'all', glyph: '◉' },
    { id: 'DARK', glyph: '☾' },
    { id: 'LIGHT', glyph: '☀' },
    { id: 'EARTH', glyph: '▲' },
    { id: 'WATER', glyph: '💧' },
    { id: 'FIRE', glyph: '♨' },
    { id: 'WIND', glyph: '≋' },
    { id: 'DIVINE', glyph: '✴' },
  ];
  readonly supportFilters = [
    { id: 'all', glyph: '◉', it: 'Tutto', en: 'All' },
    { id: 'rankup', glyph: '↟', it: 'Rank-Up', en: 'Rank-Up' },
    { id: 'starter', glyph: '⚡', it: 'Starter', en: 'Starter' },
    { id: 'extender', glyph: '⤴', it: 'Extender', en: 'Extender' },
    { id: 'engine_piece', glyph: '⚙', it: 'Engine', en: 'Engine' },
    { id: 'handtrap', glyph: '⚔', it: 'Handtrap', en: 'Handtrap' },
    { id: 'boardbreaker', glyph: '✹', it: 'Rimozione', en: 'Breaker' },
  ];
  readonly races = computed(() =>
    [
      ...new Set(
        [...this.catalog().values()]
          .filter((c) => /Monster/.test(c.type))
          .map((c) => c.race)
          .filter((x): x is string => !!x),
      ),
    ].sort(),
  );
  readonly archetypes = computed(() => familyFacets(this.catalog().values(), this.families()));
  readonly quickArchetypes = computed(() => {
    const keys = new Set<string>();
    for (const card of [
      this.goalCard(),
      ...[...this.draft().main, ...this.draft().extra].map((id) => this.catalog().get(id)),
    ]) {
      if (card) for (const key of cardFamilyKeys(card)) keys.add(key);
    }
    const index = new Map(this.archetypes().map((x) => [x.value, x]));
    return [...keys].flatMap((k) => (index.has(k) ? [index.get(k)!] : [])).slice(0, 8);
  });
  readonly selectedFamilies = computed(() =>
    this.archetypes().filter((a) => filterChoices(this.filterArchetype()).includes(a.value)),
  );
  familyNames() {
    return this.selectedFamilies()
      .map((a) => a.label)
      .join(' / ');
  }
  readonly visibleDeckRows = computed(() =>
    this.cards().filter((r) => r.section === this.deckSection()),
  );
  readonly manualMarkers = signal<number[]>([]);
  readonly marked = computed(() => new Set(this.manualMarkers()));
  readonly pairFirst = signal<number | null>(null);
  readonly pairSecond = signal<number | null>(null);
  readonly seed = signal(64);
  readonly trials = signal(1500);
  readonly handSize = signal(6);
  readonly samples = signal<Comparison | null>(null);
  readonly directDarkMagician = computed(() => {
    const r = this.samples()?.draft;
    return this.seedGoal() === 46986414 && r
      ? darkMagicianDirectRate(this.draft(), r.seed, r.trials, r.handSize)
      : null;
  });
  readonly undoStack = signal<LabDeck[]>([]);
  readonly feedback = signal('');
  readonly opponentChoice = signal('');
  readonly trainingRefs = signal<ReferenceDeck[]>([]);
  readonly duelGames = signal(20);
  readonly health = signal<Health | null>(null);
  readonly engineStatus = signal<'idle' | 'connecting' | 'ready' | 'unavailable'>('idle');
  readonly duelBusy = signal(false);
  private readonly cpuReplay = inject(CpuReplayService);
  readonly duelReports = signal<{
    base: DuelReport;
    draft: DuelReport;
    opponent: string;
    baseReplay: CpuReplaySeries | null;
    draftReplay: CpuReplaySeries | null;
  } | null>(null);
  readonly duelError = signal('');
  private controller: AbortController | null = null;
  private readonly route = inject(ActivatedRoute);
  private readonly router = inject(Router);
  readonly graph = signal<EffectGraphIndex | null>(null);
  readonly graphStatus = signal<'idle' | 'loading' | 'ready' | 'error'>('idle');
  readonly anchorGraph = computed(() => this.graph()?.cards[this.anchor() ?? -1] ?? null);
  readonly inspectedGraph = computed(() => this.graph()?.cards[this.inspected()?.id ?? -1] ?? null);
  readonly graphLinks = computed(() =>
    effectLinks(this.catalog().get(this.anchor() ?? -1), this.graph(), this.catalog()),
  );
  readonly anchorRoutes = computed(() =>
    rankUpRoutes(this.catalog().get(this.anchor() ?? -1), this.catalog()),
  );
  readonly helpfulLinks = computed(() =>
    this.graphLinks()
      .filter((x) => !x.excluded)
      .slice(0, 40),
  );
  readonly blockedLinks = computed(() =>
    this.graphLinks()
      .filter((x) => x.excluded)
      .slice(0, 12),
  );
  readonly protocolReport = signal<ReturnType<typeof studyProtocol>>(null);
  readonly fitReport = signal<FitReport | null>(null);
  readonly learning = inject(DuelLearningService);
  readonly trainingLearningCount = computed(
    () =>
      this.learning
        .rows()
        .filter((r) => r.deck === deckIdentity(this.draft()) && (r.training || r.guided)).length,
  );
  readonly handDiagnosis = computed(() =>
    latestHandLearning(this.learning.hands(), this.draft(), [...this.marked()], this.handSize()),
  );
  readonly learningNotice = signal<'batch' | 'evolution' | null>(null);
  readonly learningSuggestions = signal<LearningSwap[]>([]);
  readonly learningPanelOpen = signal(false);
  readonly learningDiagnosis = computed(() =>
    learningSummary(
      liveLearning(this.learning.rows(), this.draft(), this.effectiveProfile()),
      this.draft(),
      this.observableGoal(),
    ),
  );
  readonly learningProgress = signal('');
  readonly learningResult = signal<{
    source: string;
    deck: LabDeck;
    rounds: {
      swap: LearningSwap;
      exploration: ReturnType<typeof evaluateLearningComparison>;
      holdout: ReturnType<typeof evaluateLearningComparison> | null;
    }[];
    message: string;
    accepted: boolean;
    searchedMain: number;
    searchedExtra: number;
    candidateCount: number;
    hypotheses: LearningSwap[];
  } | null>(null);
  readonly evolutionDuelResult = signal<{
    opponent: string;
    games: number;
    seed: number;
    profile: string;
    goalPolicy: boolean;
    baseline: DuelReport;
    recommendedId: number | null;
    rows: {
      id: number;
      cut: number;
      report: DuelReport;
      win: ReturnType<typeof pairedWinDelta>;
      goal: ReturnType<typeof pairedGoalDelta>;
    }[];
  } | null>(null);
  readonly evolutionDuelPending = signal(false);
  readonly evolutionCut = signal<number | null>(null);
  readonly evolutionResults = signal<
    Array<{
      id: number;
      cut: number;
      goal: number | null;
      noStarter: number;
      multipleStarters: number;
      trialCount: number;
      deltaNoStarter: number;
      recoveryNextDraw: number | null;
      recoverySample: number;
      deltaGoal: number | null;
    }>
  >([]);
  readonly cpuProfile = signal<BatchCpuProfile>('rogue-goat');
  readonly cpuOptions = computed(() => supportedBatchProfiles(this.health()?.cpuProfiles));
  readonly profileAvailable = computed(() => this.cpuOptions().length > 1);
  readonly effectiveProfile = computed(() => this.cpuProfile());
  readonly selectedProfileAvailable = computed(() =>
    this.cpuOptions().some((p) => p.id === this.cpuProfile()),
  );
  readonly scenarioSeat = signal<0 | 1>(0);
  readonly scenarioHand = signal<number[]>([]);
  readonly scenarioReport = signal<DuelReport | null>(null);
  readonly scenarioCount = computed(() => (this.scenarioSeat() === 0 ? 6 : 5));
  readonly scenarioValid = computed(() =>
    validOpening(this.draft(), this.scenarioHand(), this.scenarioCount()),
  );
  readonly scenarioRows = computed(() => this.mainRows().filter((r) => !!r.card));
  readonly scenarioBag = computed(() => bag(this.scenarioHand()));
  private readonly api = inject(YgoApiService);
  private readonly searchIndex = inject(CardSearchIndexService);
  readonly inspectedLocal = computed(() => {
    const card = this.inspected();
    return card ? this.localDetails().get(card.id) : undefined;
  });
  readonly detailText = computed(() => this.detail()?.desc || this.inspectedLocal()?.desc || '');
  readonly detailFallback = computed(
    () => !this.detail()?.desc && !!this.inspectedLocal()?.desc && this.i18n.lang() === 'it',
  );
  readonly errors = computed(() =>
    this.dataReady() ? deckErrors(this.draft(), this.catalog()) : [],
  );
  readonly baseErrors = computed(() =>
    this.dataReady() ? deckErrors(this.base(), this.catalog()) : [],
  );
  readonly cards = computed(() => this.rows(this.draft()));
  readonly baseRows = computed(() => this.rows(this.base()));
  readonly mainRows = computed(() => this.cards().filter((r) => r.section === 'main'));
  readonly searchCards = computed(() => {
    const q = normalizedSeedName(this.query());
    if (q.length < 2) return [];
    return [...this.catalog().values()]
      .filter(
        (c) =>
          normalizedSeedName(c.name).includes(q) ||
          normalizedSeedName(this.aliases()[c.id] ?? '').includes(q) ||
          String(c.id) === q,
      )
      .sort(
        (a, b) =>
          Number(
            normalizedSeedName(b.name) === q ||
              normalizedSeedName(this.aliases()[b.id] ?? '') === q ||
              String(b.id) === q,
          ) -
          Number(
            normalizedSeedName(a.name) === q ||
              normalizedSeedName(this.aliases()[a.id] ?? '') === q ||
              String(a.id) === q,
          ),
      )
      .slice(0, 12);
  });
  readonly rawSuggestions = computed(() =>
    this.dataReady()
      ? recommend(
          this.draft(),
          this.anchor(),
          this.catalog(),
          this.profiles(),
          this.corpus(),
          this.section(),
          this.rogue(),
          160,
        )
      : [],
  );
  readonly filteredPool = computed(() => {
    const q = this.poolQuery().trim().toLowerCase(),
      section = this.section(),
      glyph = this.filterKind(),
      attr = this.filterAttr(),
      race = this.filterRace(),
      arch = this.filterArchetype(),
      support = this.filterSupport(),
      levels = this.filterLevels();
    const owned = bag([...this.draft().main, ...this.draft().extra, ...this.draft().side]);
    const effectCandidates = this.graphLinks().filter((x) => !x.excluded);
    const graphIds = new Set([
      ...effectCandidates.map((x) => x.id),
      ...this.anchorRoutes().flatMap((r) => [r.spell.id, ...r.targets.map((c) => c.id)]),
    ]);
    const source =
      this.poolMode() === 'effect'
        ? [...this.catalog().values()]
            .filter((c) => graphIds.has(c.id) && !!c.isExtraDeck === (section === 'extra'))
            .sort((a, b) => a.name.localeCompare(b.name))
            .map(
              (card) =>
                ({
                  card,
                  score: 0,
                  cohortHits: 0,
                  cohortSize: 0,
                  globalHits: 0,
                  reasons: ['lua'],
                  roles: this.profiles().get(card.id)?.roles ?? [],
                }) as Candidate,
            )
        : this.poolMode() === 'all'
          ? [...this.catalog().values()]
              .filter((c) => !!c.isExtraDeck === (section === 'extra'))
              .sort((a, b) => a.name.localeCompare(b.name))
              .map(
                (card) =>
                  ({
                    card,
                    score: 0,
                    cohortHits: 0,
                    cohortSize: 0,
                    globalHits: 0,
                    reasons: ['pool'],
                    roles: this.profiles().get(card.id)?.roles ?? [],
                  }) as Candidate,
              )
          : this.rawSuggestions();
    return source.filter((v) => {
      const c = v.card,
        t = c.type.toLowerCase();
      return (
        matchChoice(glyph, (value) => t.includes(value)) &&
        matchChoice(attr, (value) => c.attribute === value) &&
        matchChoice(race, (value) => c.race === value) &&
        matchChoice(arch, (value) => matchesFamily(c, value)) &&
        matchChoice(levels, (value) => c.level != null && Number(value) === c.level) &&
        matchChoice(support, (value) =>
          value === 'rankup'
            ? c.name.startsWith('Rank-Up-Magic') || v.reasons.includes('rankup')
            : v.roles.includes(value),
        ) &&
        (!q ||
          c.name.toLowerCase().includes(q) ||
          String(c.id) === q ||
          (c.archetype ?? '').toLowerCase().includes(q)) &&
        (this.poolMode() === 'all' || (owned.get(c.id) ?? 0) < c.max)
      );
    });
  });
  readonly suggestions = computed(() =>
    this.filteredPool().slice(this.filterPage() * 42, this.filterPage() * 42 + 42),
  );
  readonly poolPages = computed(() => Math.max(1, Math.ceil(this.filteredPool().length / 42)));
  readonly selectedOpponent = computed(
    () =>
      [...this.localRefs(), ...this.corpus(), ...this.trainingRefs()].find(
        (d) => d.id === this.opponentChoice(),
      ) ?? null,
  );
  readonly representativeOpponents = computed(() => {
    const items: ReferenceDeck[] = [],
      seen = new Set<string>();
    for (const d of [...this.localRefs(), ...this.corpus()]) {
      const a = d.archetype || d.name.split(' — ')[0];
      if (!seen.has(a)) {
        items.push(d);
        seen.add(a);
      }
    }
    return [...items.slice(0, 100 - this.trainingRefs().length), ...this.trainingRefs()];
  });
  readonly paired = computed(() => {
    const r = this.duelReports();
    return pairedWinDelta(r?.base.results ?? [], r?.draft.results ?? []);
  });
  readonly changed = computed(() => JSON.stringify(this.base()) !== JSON.stringify(this.draft()));
  readonly eligibleToDuel = computed(
    () =>
      this.engineStatus() === 'ready' &&
      this.selectedProfileAvailable() &&
      !this.baseErrors().length &&
      !this.errors().length &&
      !!this.selectedOpponent() &&
      this.dataReady(),
  );
  constructor() {
    this.load();
    this.searchIndex
      .loadIndex$()
      .pipe(takeUntilDestroyed(this.destroy))
      .subscribe({
        next: (rows) => this.localDetails.set(new Map(rows.map((row) => [row.id, row]))),
        error: () => {},
      });
    effect((onCleanup) => {
      const card = this.inspected(),
        lang = this.i18n.lang();
      this.detail.set(null);
      this.detailLoading.set(!!card);
      if (!card) return;
      const request = this.api.getCardById$(card.id, lang).subscribe({
        next: (detail) => {
          this.detail.set(detail);
          this.detailLoading.set(false);
        },
        error: () => this.detailLoading.set(false),
      });
      onCleanup(() => request.unsubscribe());
    });
    this.destroy.onDestroy(() => this.controller?.abort());
  }
  preview(c: LabCard | undefined): PreviewCard | null {
    if (!c) return null;
    const local = this.localDetails().get(c.id);
    return {
      id: c.id,
      name: c.name,
      type: c.type,
      attribute: c.attribute ?? undefined,
      level: c.level ?? undefined,
      atk: local?.atk ?? undefined,
      def: local?.def ?? undefined,
      imageUrlSmall: this.art(c),
      desc: this.i18n.lang() === 'en' ? local?.desc : undefined,
      fallbackDesc: local?.desc,
    };
  }
  t(it: string, en: string) {
    return this.i18n.lang() === 'it' ? it : en;
  }
  name(id: number): string {
    return this.catalog().get(id)?.name ?? this.t('Carta', 'Card') + ' ' + id;
  }
  private readonly sharedCatalog = inject(ProtocolCatalogService);
  async load() {
    this.loading.set(true);
    this.loadError.set(false);
    try {
      const data = await this.sharedCatalog.load();
      if (this.destroy.destroyed) return;
      this.catalog.set(data.cards);
      this.aliases.set(data.aliases ?? {});
      this.families.set(data.families ?? {});
      this.profiles.set(data.profiles);
      this.corpus.set([...data.opponents]);
      this.trainingRefs.set([...(data.trainingOpponents ?? [])]);
      this.dataReady.set(true);
      this.loading.set(false);
      const active = this.store.activeDecklist();
      if (active && active.cards.length) {
        this.savedChoice.set(active.id);
        this.setBaseline(splitDeckIntoYdkeSections(active.cards), active.name);
      } else if (data.opponents.length) {
        this.refChoice.set(data.opponents[0].id);
        this.setBaseline(data.opponents[0], data.opponents[0].name);
      } else this.setBaseline(EMPTY_DECK(), this.t('Nuovo engine', 'New engine'));
      this.applyTransfer();
      const first = this.representativeOpponents()[0];
      if (first) this.opponentChoice.set(first.id);
    } catch {
      this.loadError.set(true);
      this.loading.set(false);
    }
  }
  rows(deck: LabDeck): DeckRow[] {
    return (['main', 'extra', 'side'] as const).flatMap((section) =>
      [...bag(deck[section])].map(([id, cards]) => ({
        id,
        cards,
        card: this.catalog().get(id),
        section,
      })),
    );
  }
  sectionCount(d: LabDeck, s: DeckSection) {
    return d[s].length;
  }
  setBaseline(deck: LabDeck, name: string) {
    this.controller?.abort();
    this.seedGoal.set(null);
    this.cyclePlan.set(null);
    this.cycleChoice.set(null);
    this.poolRevealed.set(false);
    this.base.set(cloneDeck(deck));
    this.draft.set(cloneDeck(deck));
    this.source.set(name);
    this.variantName.set(name + ' · Adaptive');
    this.anchor.set(deck.main[0] ?? deck.extra[0] ?? null);
    this.cut.set(null);
    this.undoStack.set([]);
    this.feedback.set('');
    this.manualMarkers.set(
      [...new Set(deck.main)].filter(
        (id) =>
          this.profiles().get(id)?.roles.includes('starter') || [41386308, 72537897].includes(id),
      ),
    );
    this.pairFirst.set(null);
    this.pairSecond.set(null);
    this.scenarioHand.set([]);
    this.invalidate();
  }
  useSaved(id: string) {
    this.savedChoice.set(id);
    const d = this.store.decklists().find((x) => x.id === id);
    if (d) {
      this.refChoice.set('');
      this.setBaseline(splitDeckIntoYdkeSections(d.cards), d.name);
    }
  }
  useReference(id: string) {
    this.refChoice.set(id);
    const d = this.corpus().find((x) => x.id === id);
    if (d) {
      this.savedChoice.set('');
      this.setBaseline(d, d.name);
    }
  }
  startSeed(card: LabCard) {
    this.savedChoice.set('');
    this.refChoice.set('');
    const result = cyclicPlan(card, this.catalog(), this.profiles(), this.corpus());
    const ref = result.reference;
    const d = ref.deck ?? EMPTY_DECK();
    if (!ref.deck) d[card.isExtraDeck ? 'extra' : 'main'] = [card.id];
    this.setBaseline(d, card.name);
    this.cyclePlan.set(result);
    this.seedGoal.set(card.id);
    this.anchor.set(card.id);
    this.query.set('');
    this.section.set('main');
    this.poolMode.set('synergy');
    this.resetFilters();
    this.workspaceTab.set('build');
    if (ref.deck) {
      this.manualMarkers.set(ref.markers.filter((id) => d.main.includes(id)));
      if (result.recommendation) this.selectCycleVariant(result.recommendation);
      else {
        this.feedback.set(
          this.t(
            result.variants.some((v) => v.source.startsWith('resource-route:'))
              ? 'Nucleo scelto dalle condizioni di evocazione; esplora le alternative.'
              : 'Nessuna variante ciclica sufficientemente supportata; mantengo il riferimento.',
            result.variants.some((v) => v.source.startsWith('resource-route:'))
              ? 'Core selected by summon conditions; explore alternatives.'
              : 'No sufficiently supported cyclic variant; keeping the reference.',
          ),
        );
        this.sample();
      }
    }
  }
  selectCycleVariant(variant: CycleVariant | null) {
    const result = this.cyclePlan();
    if (!result?.reference.deck) return;
    const deck = variant?.deck ?? result.reference.deck;
    this.commitDraft(cloneDeck(deck));
    this.cycleChoice.set(variant?.id ?? null);
    this.manualMarkers.set(
      (variant?.markers ?? result.reference.markers).filter((id) => deck.main.includes(id)),
    );
    this.variantName.set(
      variant
        ? this.name(this.seedGoal()!) + ' / ' + variant.title
        : this.name(this.seedGoal()!) + ' / ' + this.t('Riferimento', 'Reference'),
    );
    this.feedback.set(
      variant
        ? this.t(
            'Variante ciclica sperimentale: riferimento conservato per il confronto.',
            'Experimental cyclic candidate: reference retained for comparison.',
          )
        : this.t('Riferimento ripristinato.', 'Reference restored.'),
    );
    this.sample();
  }
  cycleTitle(v: CycleVariant) {
    const [label, suffix] = v.title.split(' / ');
    if (!suffix) return v.title;
    const title = label.replace(/\b\w/g, (c) => c.toUpperCase());
    const labels: Record<string, [string, string]> = {
      'discovered package': ['Nuovo pacchetto', 'Discovered package'],
      'starter core': ['Core di partenza', 'Starter core'],
      cycle: ['Recupero', 'Recovery'],
    };
    const l = labels[suffix];
    return l ? title + ' · ' + this.t(l[0], l[1]) : v.title;
  }
  cycleKeyCards(variant: CycleVariant, goalId: number): LabCard[] {
    const present = new Set([...variant.deck.main, ...variant.deck.extra]);
    const score = new Map<number, number>();
    for (const e of variant.metrics.connections) {
      for (const id of [e.card, e.partner]) {
        if (id === goalId || !present.has(id)) continue;
        score.set(
          id,
          (score.get(id) ?? 0) + e.weight + (e.card === goalId || e.partner === goalId ? 100 : 0),
        );
      }
    }
    const ids = [...new Set([...score.keys(), ...variant.added])]
      .filter((id) => id !== goalId && present.has(id) && this.catalog().has(id))
      .sort(
        (a, b) =>
          (score.get(b) ?? 0) - (score.get(a) ?? 0) ||
          Number(variant.added.includes(b)) - Number(variant.added.includes(a)) ||
          a - b,
      );
    return ids.slice(0, 3).map((id) => this.catalog().get(id)!);
  }
  cycleLabel(kind: string) {
    const labels: Record<string, [string, string]> = {
      'summon-resource': ['Risorsa per evocazione', 'Summon resource'],
      'summon-setup': ['Preparazione evocazione', 'Summon setup'],
      'alternate-summon': ['Via alternativa di evocazione', 'Alternative summon route'],
      'effect-cost-resource': ['Risorsa per costo effetto', 'Effect cost resource'],
      'effect-lock': ['Effetti complementari', 'Complementary effects'],
      'lock-protection': ['Protezione del lock', 'Lock protection'],
      'rankup-detach': ['Materiale trasferito, trigger GY', 'Transferred material, GY trigger'],
      'detach-trigger': ['Stacco, trigger GY', 'Detach, GY trigger'],
      'material-reload': [
        'Ricarica materiali (condizioni da rispettare)',
        'Material refill (conditions apply)',
      ],
      'grave-return': ['Recupero dal GY', 'GY recovery'],
      'grave-setup': ['Deck verso GY', 'Deck to GY'],
      'banish-cycle': ['Recupero dei banditi', 'Banished recovery'],
      'discard-effect': ['Scarto per effetto', 'Discard by effect'],
      'discard-cost-trigger': [
        'Scarto per costo, trigger compatibile',
        'Discard cost, compatible trigger',
      ],
      'destroy-cycle': ['Distruzione e trigger', 'Destruction and trigger'],
      resource: ['Risorsa compatibile', 'Compatible resource'],
      named: ['Riferimento nominativo', 'Named reference'],
    };
    const l = labels[kind] ?? [kind, kind];
    return this.t(l[0], l[1]);
  }
  compareBujinCompact() {
    const compact = bujinCompact(this.base(), this.catalog());
    if (compact) {
      this.commitDraft(compact);
      this.variantName.set('Bujin · Cycle Lab - Compact');
      this.manualMarkers.set(BUJIN_MARKERS);
      this.sample();
      this.workspaceTab.set('test');
      this.feedback.set(
        this.t(
          'Variante compatta: meno carte dipendenti dal banish.',
          'Compact variant: fewer banish-dependent cards.',
        ),
      );
    }
  }
  setAnchor(id: number) {
    this.fitReport.set(null);
    this.anchor.set(id);
    this.query.set('');
    this.poolMode.set('synergy');
    this.resetFilters();
  }
  async importFile(event: Event) {
    const el = event.target as HTMLInputElement,
      file = el.files?.[0];
    if (!file) return;
    try {
      if (file.size > 100_000) throw Error('file-size');
      const d = parseYdk(await file.text());
      this.savedChoice.set('');
      this.refChoice.set('');
      this.setBaseline(d, file.name.replace(/\.ydk$/i, ''));
    } catch {
      this.feedback.set(
        this.t(
          'File YDK non valido. Nessun mazzo modificato.',
          'Invalid YDK file. No deck changed.',
        ),
      );
    } finally {
      el.value = '';
    }
  }
  addLocalOpponent(event: Event) {
    const el = event.target as HTMLInputElement,
      file = el.files?.[0];
    if (!file) return;
    void (async () => {
      try {
        if (file.size > 100_000) throw Error('size');
        const d = parseYdk(await file.text());
        if (deckErrors(d, this.catalog()).length) throw Error('legality');
        const ref: ReferenceDeck = {
          ...d,
          id: 'local-' + crypto.randomUUID(),
          name: file.name.replace(/\.ydk$/i, ''),
          archetype: file.name,
        };
        this.localRefs.update((x) => [ref, ...x]);
        this.opponentChoice.set(ref.id);
        this.duelReports.set(null);
        this.feedback.set(
          this.t(
            'Avversario importato solo in questa sessione.',
            'Opponent imported for this session only.',
          ),
        );
      } catch {
        this.feedback.set(
          this.t(
            'Avversario non importato: controlla formato HAT e copie.',
            'Opponent not imported: check HAT legality and copies.',
          ),
        );
      } finally {
        el.value = '';
      }
    })();
  }
  invalidate() {
    this.fitReport.set(null);
    this.learningResult.set(null);
    this.learningNotice.set(null);
    this.learningSuggestions.set([]);
    this.controller?.abort();
    this.evolutionResults.set([]);
    this.evolutionDuelResult.set(null);
    this.protocolReport.set(null);
    this.scenarioReport.set(null);
    this.samples.set(null);
    this.duelReports.set(null);
    this.duelError.set('');
  }
  setSection(section: 'main' | 'extra') {
    this.section.set(section);
    this.cut.set(null);
    this.resetFilters();
  }
  tryAdd(c: Candidate) {
    const next = editDeck(this.draft(), this.section(), c.card.id, this.cut(), this.catalog());
    if (!next) {
      this.feedback.set(
        this.t(
          'Limite raggiunto: scegli una carta da sostituire.',
          'Limit reached: choose a card to replace.',
        ),
      );
      return;
    }
    this.commitDraft(next);
    this.cut.set(null);
    this.feedback.set(
      this.t(
        'Variante aggiornata; il mazzo originale è intatto.',
        'Variant updated; original deck unchanged.',
      ),
    );
  }
  remove(row: DeckRow) {
    const next = editDeck(this.draft(), row.section, null, row.id, this.catalog());
    if (next) this.commitDraft(next);
  }
  commitDraft(d: LabDeck) {
    this.undoStack.update((s) => [...s.slice(-19), cloneDeck(this.draft())]);
    this.draft.set(d);
    const matching = this.cyclePlan()?.variants.find(
      (v) => ydkeSectionsToUrl(v.deck) === ydkeSectionsToUrl(d),
    );
    this.cycleChoice.set(matching?.id ?? null);
    this.invalidate();
  }
  undo() {
    const x = this.undoStack();
    if (!x.length) return;
    this.draft.set(x[x.length - 1]);
    this.undoStack.set(x.slice(0, -1));
    this.invalidate();
  }
  reset() {
    this.draft.set(cloneDeck(this.base()));
    this.undoStack.set([]);
    this.cut.set(null);
    this.invalidate();
  }
  toggleMarker(id: number) {
    this.manualMarkers.update((m) => (m.includes(id) ? m.filter((x) => x !== id) : [...m, id]));
    this.invalidate();
  }
  sample() {
    const seed = Math.max(0, Math.min(0xffffffff, Math.trunc(Number(this.seed()) || 0))) >>> 0;
    this.seed.set(seed);
    const trials = Math.max(100, Math.min(5000, Math.trunc(Number(this.trials()) || 1500)));
    this.trials.set(trials);
    const pair = [this.pairFirst(), this.pairSecond()].filter((x): x is number => x != null);
    const markers = this.marked(),
      cats = this.catalog(),
      n = this.handSize();
    const a = evaluateHands(this.base(), cats, markers, pair, seed, trials, n),
      b = evaluateHands(this.draft(), cats, markers, pair, seed, trials, n);
    this.learning.recordHands(this.base(), [...markers], a);
    this.learning.recordHands(this.draft(), [...markers], b);
    this.samples.set({
      base: a,
      draft: b,
      goalBase: modeledGoalAccess(this.base(), this.goalCard(), cats, seed, trials, n),
      goalDraft: modeledGoalAccess(this.draft(), this.goalCard(), cats, seed, trials, n),
    });
  }
  pct(v: number | null | undefined) {
    return v == null ? '—' : (100 * v).toFixed(1) + '%';
  }
  delta(a: number | null | undefined, b: number | null | undefined) {
    return a == null || b == null
      ? '—'
      : (b - a >= 0 ? '+' : '') + ((b - a) * 100).toFixed(1) + ' pp';
  }
  analyzeDeckFit() {
    const deck = this.draft();
    const candidates = recommend(
      deck,
      this.anchor(),
      this.catalog(),
      this.profiles(),
      this.corpus(),
      'main',
      this.rogue(),
      48,
    );
    this.fitReport.set(
      reviewDeckFit(deck, candidates, this.catalog(), this.profiles(), {
        markers: this.marked(),
        anchor: this.anchor(),
        goal: this.goalCard(),
        seed: Number(this.seed()) >>> 0,
        handSize: this.handSize(),
      }),
    );
  }
  fitReason(kind: FitLinkKind) {
    return {
      named: this.t('Riferimento positivo', 'Positive named reference'),
      'family-support': this.t('Supporto famiglia', 'Family support'),
      resource: this.t('Risorsa compatibile', 'Compatible resource'),
      'discard-effect': this.t('Scarto per effetto', 'Discard by effect'),
      'grave-setup': this.t('Setup cimitero', 'Graveyard setup'),
      'banish-cycle': this.t('Recupero dal banish (condizionale)', 'Banish recovery (conditional)'),
      'detach-trigger': this.t('Materiale Xyz con trigger GY', 'Xyz material with GY trigger'),
    }[kind];
  }
  applyFitSwap(swap: FitSwap) {
    // The report is invalidated on every draft change, including undo/reset.
    if (!this.fitReport()?.swaps.includes(swap)) return;
    const next = editDeck(this.draft(), 'main', swap.add, swap.cut, this.catalog());
    if (!next || deckErrors(next, this.catalog()).length) return;
    this.commitDraft(next);
    this.feedback.set(
      this.t(
        'Scambio applicato alla variante; originale intatto.',
        'Swap applied to variant; original unchanged.',
      ),
    );
  }
  reason(r: string) {
    return (
      (
        {
          pool: this.t('Pool HAT', 'HAT pool'),
          lua: this.t('Evidenza LUA da verificare', 'Lua evidence to verify'),
          rankup: this.t('Via Rank-Up compatibile', 'Compatible Rank-Up route'),
          direct: this.t('Citazione diretta', 'Direct mention'),
          'named-support': this.t('Supporto nominale positivo', 'Positive named support'),
          'engine-support': this.t('Supporto al motore', 'Engine support'),
          'resource-fit': this.t('Risorse compatibili', 'Compatible resources'),
          'discard-effect': this.t('Scarto per effetto', 'Discard by effect'),
          'grave-setup': this.t('Setup cimitero', 'Graveyard setup'),
          conditional: this.t('Sinergia condizionale', 'Conditional synergy'),
          'dependency-missing': this.t('Requisito mancante', 'Missing dependency'),
          'discard-cost': this.t('Scarto per costo', 'Discard as cost'),
          family: this.t('Archetipo / famiglia', 'Archetype / family'),
          cohort: this.t('Co-presenza in liste HAT', 'HAT list co-occurrence'),
          mechanic: this.t('Compatibilità effetto da verificare', 'Effect interaction to verify'),
          level: this.t('Stesso Tipo e Livello', 'Same Type and Level'),
          copy: this.t('Aumenta copie', 'Increase copies'),
        } as Record<string, string>
      )[r] ?? r
    );
  }
  validation(error: string) {
    const [kind, id, cap] = error.split(':');
    if (kind === 'main-size')
      return this.t('Main: servono 40–60 carte.', 'Main: 40–60 cards required.');
    if (kind === 'extra-size' || kind === 'side-size')
      return this.t(
        kind === 'extra-size' ? 'Extra: massimo 15.' : 'Side: massimo 15.',
        kind === 'extra-size' ? 'Extra: maximum 15.' : 'Side: maximum 15.',
      );
    if (kind === 'card')
      return (
        this.name(+id) +
        this.t(' non presente nel pool HAT verificato.', ' is not in the checked HAT pool.')
      );
    if (kind === 'limit') return this.name(+id) + this.t(': massimo ', ': maximum ') + cap;
    return this.name(+id) + this.t(': sezione non corretta.', ': invalid section.');
  }
  saveVariant() {
    if (!this.dataReady() || this.errors().length) return;
    const name = this.variantName().trim();
    if (!name) {
      this.feedback.set(this.t('Dai un nome alla variante.', 'Name your variant.'));
      return;
    }
    const cards: DecklistCard[] = this.cards().map((row) => ({
      id: row.id,
      name: row.card!.name,
      type: row.card!.type,
      imageUrlSmall: row.card!.imageSmall ?? null,
      quantity: row.cards,
      section: row.section,
      banlistStatus:
        row.card!.max === 1 ? 'Limited' : row.card!.max === 2 ? 'Semi-Limited' : 'Unlimited',
      legalityVerdict: row.card!.max < 3 ? 'restricted' : 'legal',
    }));
    this.store.createDecklistFromCards(name, cards);
    this.feedback.set(
      this.t(
        'Salvata come nuovo mazzo; nessun mazzo preesistente è stato sovrascritto.',
        'Saved as a new deck; no existing deck overwritten.',
      ),
    );
  }
  resetFilters() {
    this.poolQuery.set('');
    this.filterKind.set('all');
    this.filterAttr.set('all');
    this.filterRace.set('all');
    this.filterArchetype.set('all');
    this.filterSupport.set('all');
    this.filterLevels.set('all');
    this.filterPage.set(0);
  }
  chooseKind(id: string) {
    this.filterKind.update((v) => toggleChoice(v, id) || 'all');
    this.filterPage.set(0);
    if (selectedChoice(this.filterKind(), id) && ['xyz', 'synchro', 'fusion'].includes(id))
      this.section.set('extra');
    if (selectedChoice(this.filterKind(), id) && ['spell', 'trap'].includes(id))
      this.section.set('main');
  }
  setPoolMode(mode: 'synergy' | 'all' | 'effect') {
    this.poolRevealed.set(true);
    if (mode === 'effect') this.loadGraph();
    this.poolMode.set(mode);
    this.filterPage.set(0);
  }
  changePage(n: number) {
    this.filterPage.set(Math.max(0, Math.min(this.poolPages() - 1, n)));
  }
  icon(
    group: 'kind' | 'attribute' | 'support' | 'race' | 'archetype' | 'stage',
    id: string,
  ): string {
    const path = (folder: string, file: string) =>
      LOOPBACK + '/icons/' + folder + '/' + file + '.png';
    if (group === 'attribute' && id !== 'all') return path('attribute-orbs', id.toLowerCase());
    if (group === 'race' && id !== 'all')
      return path('yugipedia', 'types-' + id.toLowerCase().replace(/[^a-z]/g, ''));
    if (group === 'kind') {
      const k =
        (
          {
            monster: 'type-effect',
            spell: 'type-spell',
            trap: 'type-trap',
            xyz: 'type-xyz',
            synchro: 'type-synchro',
            fusion: 'type-fusion',
            ritual: 'type-ritual',
          } as Record<string, string>
        )[id] ?? 'action-card-stack';
      return path('pixel', k);
    }
    if (group === 'support') {
      const k = (
        {
          starter: 'genres-search-deck',
          extender: 'genres-special-summon',
          engine_piece: 'genres-recover-cards-from-graveyard',
          handtrap: 'genres-cancel-out-effect',
          boardbreaker: 'genres-destroy-monster',
        } as Record<string, string>
      )[id];
      if (k) return path('yugipedia', k);
      return path('pixel', id === 'rankup' ? 'action-level-up' : 'action-card-stack');
    }
    if (group === 'archetype') return path('yugipedia', 'genres-type');
    if (group === 'stage')
      return path(
        'pixel',
        id === 'build'
          ? 'action-card-stack'
          : id === 'test'
            ? 'action-battle'
            : id === 'protocol'
              ? 'action-collection'
              : 'action-card',
      );
    return path('pixel', 'action-card-stack');
  }
  iconMissing(e: Event) {
    const t = e.target as HTMLImageElement;
    t.style.display = 'none';
  }
  chooseRace(id: string) {
    this.filterRace.update((v) => toggleChoice(v, id) || 'all');
    this.filterPage.set(0);
  }
  chooseArchetype(id: string) {
    this.filterArchetype.update((v) => toggleChoice(v, id) || 'all');
    if (this.filterArchetype() !== 'all') this.setPoolMode('all');
    this.filterPage.set(0);
  }
  selectArchetype(id: string) {
    this.filterArchetype.set(id);
    if (id !== 'all') this.setPoolMode('all');
    this.filterPage.set(0);
  }
  ownedCopies(c: LabCard) {
    return quantityByName(this.draft(), this.catalog(), c);
  }
  canTryAdd(c: LabCard) {
    return editDeck(this.draft(), this.section(), c.id, this.cut(), this.catalog()) !== null;
  }
  levelIcon() {
    return LOOPBACK + '/icons/level/level-star.png';
  }

  chooseAttr(id: string) {
    this.filterAttr.update((v) => toggleChoice(v, id) || 'all');
    this.filterPage.set(0);
  }
  chooseSupport(id: string) {
    this.filterSupport.update((v) => toggleChoice(v, id) || 'all');
    this.filterPage.set(0);
  }
  chooseLevel(id: string) {
    this.filterLevels.update((v) => toggleChoice(v, id) || 'all');
    this.filterPage.set(0);
  }
  art(c: LabCard | undefined) {
    return (
      c?.imageSmall ??
      (c ? 'https://images.ygoprodeck.com/images/cards_small/' + c.id + '.jpg' : '')
    );
  }
  kind(c: LabCard | undefined) {
    if (!c) return '';
    return /xyz/i.test(c.type)
      ? 'xyz'
      : /synchro/i.test(c.type)
        ? 'synchro'
        : /fusion/i.test(c.type)
          ? 'fusion'
          : /spell/i.test(c.type)
            ? 'spell'
            : /trap/i.test(c.type)
              ? 'trap'
              : 'monster';
  }
  inspectCard(c: LabCard | undefined) {
    if (c) {
      this.detail.set(null);
      this.detailLoading.set(true);
      this.inspected.set(c);
    }
  }
  increase(row: DeckRow) {
    const n = editDeck(this.draft(), row.section, row.id, null, this.catalog());
    if (n) this.commitDraft(n);
  }
  addInspected() {
    const card = this.inspected();
    if (!card) return;
    const n = editDeck(
      this.draft(),
      card.isExtraDeck ? 'extra' : 'main',
      card.id,
      null,
      this.catalog(),
    );
    if (n) {
      this.commitDraft(n);
      this.feedback.set(this.t('Carta aggiunta alla variante.', 'Card added to variant.'));
    } else this.feedback.set(this.t('Limite copie o sezione.', 'Copy or section limit.'));
  }
  async copyYdke() {
    const value = this.ydkeCode();
    const check = parseYdkeUrl(value);
    if (JSON.stringify(check) !== JSON.stringify(this.draft())) {
      this.feedback.set(this.t('Errore di verifica YDKE.', 'YDKE validation error.'));
      return;
    }
    this.exportOpen.set(true);
    try {
      await navigator.clipboard.writeText(value);
      this.feedback.set(this.t('YDKE copiato e verificato.', 'YDKE copied and checked.'));
      return;
    } catch {}
    const area = document.createElement('textarea');
    area.value = value;
    area.readOnly = true;
    area.style.position = 'fixed';
    area.style.opacity = '0';
    document.body.appendChild(area);
    area.select();
    let copied = false;
    try {
      copied = document.execCommand('copy');
    } catch {
    } finally {
      area.remove();
    }
    this.feedback.set(
      copied
        ? this.t('YDKE copiato e verificato.', 'YDKE copied and checked.')
        : this.t(
            'Seleziona il codice qui sotto e premi Ctrl+C.',
            'Select the code below and press Ctrl+C.',
          ),
    );
  }
  downloadYdk() {
    const blob = new Blob([serializeYdk(this.draft())], { type: 'text/plain;charset=utf-8' });
    const url = URL.createObjectURL(blob),
      a = document.createElement('a');
    a.href = url;
    a.download =
      (this.variantName()
        .replace(/[^\w .-]/g, '')
        .trim() || 'adaptive') + '.ydk';
    a.click();
    setTimeout(() => URL.revokeObjectURL(url), 2000);
  }
  private applyTransfer() {
    const p = this.route.snapshot.queryParamMap;
    const code = p.get('ydke'),
      id = p.get('deckId'),
      seed = p.get('seed'),
      goal = p.get('seedGoal');
    if (code && code.length < 2000) {
      try {
        const parsed = parseYdkeUrl(code);
        if (!parsed || !parsed.main.length || deckErrors(parsed, this.catalog()).length)
          throw Error('deck');
        this.setBaseline(
          parsed,
          (p.get('name') ?? this.t('Variante Intent', 'Intent variant')).slice(0, 180),
        );
        this.savedChoice.set('');
        this.refChoice.set('');
        const g = Number(goal);
        if (goal && this.catalog().has(g) && [...parsed.main, ...parsed.extra].includes(g)) {
          this.seedGoal.set(g);
          this.anchor.set(g);
          const construction = cyclicPlan(
            this.catalog().get(g)!,
            this.catalog(),
            this.profiles(),
            this.corpus(),
          );
          const selected = construction.variants.find(
            (v) => ydkeSectionsToUrl(v.deck) === ydkeSectionsToUrl(parsed),
          );
          if (selected && construction.reference.deck) {
            this.base.set(cloneDeck(construction.reference.deck));
            this.cyclePlan.set(construction);
            this.cycleChoice.set(selected.id);
          }
        }
        const rawMarkers = p.get('markers');
        if (rawMarkers !== null && rawMarkers.length < 800) {
          const ids = rawMarkers
            .split(',')
            .filter((x) => /^\d+$/.test(x))
            .map(Number)
            .filter((x) => parsed.main.includes(x));
          this.manualMarkers.set([...new Set(ids)]);
        } else if (g === BUJIN_YAMATO) {
          this.manualMarkers.set(BUJIN_MARKERS.filter((id) => parsed.main.includes(id)));
        } else if (g === 69757518) {
          this.manualMarkers.set(
            [65367484, 25259669, 18063928, 94656263, 423585, 45950291].filter((id) =>
              parsed.main.includes(id),
            ),
          );
        }
        this.feedback.set(
          this.t(
            'Variante ricevuta da Intent; originale intatto.',
            'Variant received from Intent; original intact.',
          ),
        );
      } catch {
        this.feedback.set(this.t('Trasferimento non valido per HAT.', 'Invalid HAT transfer.'));
      }
    } else if (id) {
      const saved = this.store.decklists().find((x) => x.id === id);
      if (saved) this.useSaved(id);
    } else if (seed) {
      const c = this.catalog().get(Number(seed));
      if (c) this.startSeed(c);
      else
        this.feedback.set(
          this.t(
            'Carta assente o non legale in HAT. Nessun prototipo generato.',
            'Card unavailable or illegal in HAT. No prototype generated.',
          ),
        );
    }
  }
  openProtocolStudio(arena = false) {
    if (this.errors().length) return;
    void this.router.navigate(['/protocollo'], {
      queryParams: {
        ydke: this.ydkeCode(),
        name: this.variantName().slice(0, 180),
        seedGoal: this.seedGoal(),
        markers: [...this.marked()].join(','),
        tab: arena ? 'arena' : 'study',
        opening: arena ? this.scenarioHand().join(',') : null,
      },
    });
  }
  openIntent() {
    if (this.errors().length) return;
    void this.router.navigate(['/intent'], {
      queryParams: {
        ydke: this.ydkeCode(),
        name: this.variantName().slice(0, 180),
        seedGoal: this.seedGoal(),
        markers: [...this.marked()].join(','),
      },
    });
  }
  openProtocol() {
    this.workspaceTab.set('protocol');
    this.loadGraph();
    this.runProtocol();
  }
  loadGraph() {
    if (this.graphStatus() === 'loading' || this.graphStatus() === 'ready') return;
    this.graphStatus.set('loading');
    this.http
      .get<EffectGraphIndex>('/assets/data/effect-scripts/hat-effect-graph.json')
      .pipe(takeUntilDestroyed(this.destroy))
      .subscribe({
        next: (g) => {
          if (g.version !== 1 || g.format !== 'hat' || !g.cards) {
            this.graphStatus.set('error');
            return;
          }
          this.graph.set(g);
          this.graphStatus.set('ready');
        },
        error: () => this.graphStatus.set('error'),
      });
  }
  graphRelation(r: string) {
    return (
      (
        {
          'effect-discard': this.t('Scarta per effetto', 'Discards by effect'),
          'cost-discard': this.t(
            'Scarta per costo: non attiva il trigger',
            'Discard cost: does not trigger',
          ),
          'grave-setup': this.t('Può alimentare il cimitero', 'May fill the GY'),
          'grave-recursion': this.t('Recupero dal cimitero', 'GY recursion'),
        } as Record<string, string>
      )[r] ?? r
    );
  }
  learningCutName(s: LearningSwap) {
    return s.cut === 0 ? this.t('Slot Extra libero', 'Free Extra slot') : this.name(s.cut);
  }
  learningSwapReason(s: LearningSwap) {
    const cards = this.learningDiagnosis().cards;
    const cut = cards.find((c) => c.id === s.cut),
      add = cards.find((c) => c.id === s.add);
    const axis = s.axis;
    const axisLabel =
      axis === 'resource'
        ? this.t('Risorse per il boss', 'Boss resources')
        : axis === 'body'
          ? this.t('Più corpi giocabili', 'More playable bodies')
          : axis === 'extra'
            ? this.t('Materiali Extra compatibili', 'Compatible Extra materials')
            : axis === 'interaction'
              ? this.t('Interazione', 'Interaction')
              : axis === 'ratio'
                ? this.t('Proporzioni', 'Ratios')
                : this.t('Sinergia dagli effetti', 'Effect synergy');
    if (!cut) return axisLabel;
    return (
      axisLabel +
      ' · ' +
      this.t('Trattenuta in mano', 'Retained in hand') +
      ' ' +
      cut.retained +
      '/' +
      cut.seen +
      (add?.seen
        ? ' · ' +
          this.t('Carta proposta uscita dalla mano', 'Proposed card left hand') +
          ' ' +
          add.left +
          '/' +
          add.seen
        : ' · ' + this.t('Sinergia dagli effetti', 'Effect-based synergy'))
    );
  }
  private showLearningNotice() {
    const deck = this.draft(),
      catalog = this.catalog(),
      profile = this.effectiveProfile();
    const rows = liveLearning(this.learning.rows(), deck, profile);
    if (!rows.length || deckErrors(deck, catalog).length) return;
    const protectedIds = new Set([
      ...this.marked(),
      ...[this.anchor(), this.seedGoal()].filter((id): id is number => id !== null),
    ]);
    const fit = reviewDeckFit(
      deck,
      recommend(
        deck,
        this.anchor(),
        catalog,
        this.profiles(),
        this.corpus(),
        'main',
        this.rogue(),
        48,
      ),
      catalog,
      this.profiles(),
      {
        markers: protectedIds,
        anchor: this.anchor(),
        goal: this.goalCard(),
        seed: Number(this.seed()) >>> 0,
        handSize: this.handSize(),
      },
    );
    const research = evolutionResearch(
      rows,
      deck,
      catalog,
      this.profiles(),
      protectedIds,
      fit.swaps,
      this.handDiagnosis(),
      this.goalCard(),
      (s) => {
        const variant = applyLearningSwap(deck, s, catalog);
        return !variant || rejectedLearningSwap(this.learning.rows(), deck, variant, profile);
      },
    );
    this.learningSuggestions.set(research.swaps.slice(0, 6));
    this.learningNotice.set('batch');
  }
  openLearningFromNotice(test = false) {
    this.learningNotice.set(null);
    this.openProtocol();
    this.learningPanelOpen.set(true);
    if (test) void this.learnAndEvolve();
  }
  async importLearningComparison(event: Event) {
    const input = event.target as HTMLInputElement,
      file = input.files?.[0];
    if (!file) return;
    input.value = '';
    try {
      if (file.size > 5_000_000) throw Error('Report too large');
      const data = JSON.parse(await file.text());
      const reports: Array<{
        schema: number;
        baseline: LabDeck;
        variant: LabDeck;
        opponent: LabDeck;
        reports: { base: unknown; draft: unknown };
      }> = data.schema === 1 && Array.isArray(data.comparisons) ? data.comparisons : [data];
      if (
        !reports.length ||
        reports.length > 30 ||
        reports.some(
          (r) =>
            r.schema !== 1 ||
            !r.reports ||
            !r.baseline ||
            !r.variant ||
            !r.opponent ||
            [r.baseline, r.variant, r.opponent].some((d) => deckErrors(d, this.catalog()).length),
        )
      )
        throw Error('Invalid HAT report');
      for (const report of reports) {
        this.learning.record(report.baseline, report.opponent, report.reports.base);
        this.learning.record(report.variant, report.opponent, report.reports.draft);
      }
      this.feedback.set(
        this.t(
          'Osservazioni importate nella memoria locale senza duplicare i duelli.',
          'Imported observations into local memory without duplicating duels.',
        ),
      );
    } catch {
      this.feedback.set(this.t('Report non valido.', 'Invalid report.'));
    }
  }
  // One bounded research/holdout loop. No saved list is overwritten, even when the candidate wins.
  async learnAndEvolve() {
    if (
      this.duelBusy() ||
      this.errors().length ||
      this.engineStatus() !== 'ready' ||
      !this.selectedProfileAvailable()
    )
      return;
    const source = cloneDeck(this.draft()),
      profile = this.effectiveProfile(),
      catalog = this.catalog();
    const cohorts = ['86929', '86526', '83776', '81727', '86532', '84122']
      .map((id) => this.corpus().find((d) => d.id === 'formatlibrary-' + id))
      .filter((d): d is ReferenceDeck => !!d && !deckErrors(d, catalog).length);
    if (cohorts.length !== 6) {
      this.duelError.set(
        this.t(
          'Servono sei avversari HAT di riferimento.',
          'Six HAT reference opponents are required.',
        ),
      );
      return;
    }
    const ctl = new AbortController();
    this.controller = ctl;
    this.duelBusy.set(true);
    this.learningResult.set(null);
    this.duelError.set('');
    const timer = setTimeout(() => ctl.abort(), 900000);
    const games = 8;
    const confirmGames = 12;
    let usedSeed = (Number(this.seed()) + 0x6a09e667) >>> 0;
    const historySeeds = new Set(this.learning.rows().map((r) => r.seed));
    const freshSeed = () => {
      do {
        usedSeed = (usedSeed + 0x85ebca6b) >>> 0;
      } while (
        Array.from({ length: 6 }, (_, i) => (usedSeed + Math.imul(i, 0x9e3779b9)) >>> 0).some(
          (seed) => historySeeds.has(seed),
        )
      );
      for (let i = 0; i < 6; i++) historySeeds.add((usedSeed + Math.imul(i, 0x9e3779b9)) >>> 0);
      return usedSeed;
    };
    let signature: string | null = null;
    const run = async (deck: LabDeck, foe: ReferenceDeck, seed: number, games = 8) => {
      const response = await fetch(LOOPBACK + '/simulate', {
        method: 'POST',
        credentials: 'omit',
        headers: { 'Content-Type': 'application/json' },
        signal: ctl.signal,
        body: JSON.stringify({
          deck,
          opponent: { main: foe.main, extra: foe.extra, side: foe.side },
          seed,
          games,
          cpuProfile: profile,
          opponentCpuProfile: 'rogue-goat',
          goalPolicy: false,
          goalId:
            this.observableGoal() !== null &&
            [...deck.main, ...deck.extra].includes(this.observableGoal()!)
              ? this.observableGoal()
              : null,
        }),
      });
      const body = await response.json();
      if (
        !response.ok ||
        !['complete', 'partial'].includes(body.status) ||
        body.games !== games ||
        body.seed !== seed ||
        body.cpuProfile !== profile ||
        body.opponentCpuProfile !== 'rogue-goat' ||
        body.goalPolicy !== false ||
        !Array.isArray(body.results) ||
        body.results.length !== games ||
        typeof body.simulationSignature !== 'string' ||
        (signature !== null && signature !== body.simulationSignature)
      )
        throw Error('Invalid simulation report or changed engine');
      signature = body.simulationSignature;
      this.learning.record(deck, foe, body);
      return body as DuelReport;
    };
    const prepare = async (
      base: LabDeck,
      foes: ReferenceDeck[],
      batchGames: number,
      label: string,
    ) => {
      const prepared: Array<{ foe: ReferenceDeck; seed: number; report: DuelReport }> = [];
      for (const [i, foe] of foes.entries()) {
        this.learningProgress.set(label + ' ' + (i + 1) + '/' + foes.length + ' · ' + foe.name);
        const seed = freshSeed(),
          report = await run(base, foe, seed, batchGames);
        prepared.push({ foe, seed, report });
      }
      return prepared;
    };
    const compare = async (
      variant: LabDeck,
      prepared: Awaited<ReturnType<typeof prepare>>,
      batchGames: number,
      label: string,
    ) => {
      const pairs = [];
      for (const [i, item] of prepared.entries()) {
        this.learningProgress.set(
          label + ' ' + (i + 1) + '/' + prepared.length + ' · ' + item.foe.name,
        );
        const b = await run(variant, item.foe, item.seed, batchGames);
        pairs.push({
          base: item.report.results ?? [],
          variant: b.results ?? [],
          expected: batchGames,
        });
      }
      return evaluateLearningComparison(pairs);
    };
    const rounds: NonNullable<ReturnType<typeof this.learningResult>>['rounds'] = [];
    let best = source;
    let message = this.t(
      'Nessuna sostituzione sufficientemente supportata.',
      'No sufficiently supported substitution.',
    );
    let accepted = false;
    try {
      // The first half is used to discover weaknesses; the second half stays out of
      // proposal selection and is used only to check a promising candidate.
      const discovery = cohorts.slice(0, 3),
        holdoutFoes = cohorts.slice(3);
      let rows = liveLearning(this.learning.rows(), best, profile);
      if (rows.length < 12 || new Set(rows.map((r) => r.opponent)).size < 3) {
        for (const [i, foe] of discovery.entries()) {
          this.learningProgress.set(
            this.t('Analisi iniziale', 'Initial diagnosis') + ' ' + (i + 1) + '/3 · ' + foe.name,
          );
          await run(best, foe, freshSeed());
        }
        rows = liveLearning(this.learning.rows(), best, profile);
      }
      // Diagnose the deck once, then score the full legal pool and run varied hypotheses
      // against the same physical randomized openings. Holdout is reserved for the winner.
      const candidates = recommend(
        best,
        this.anchor(),
        catalog,
        this.profiles(),
        this.corpus(),
        'main',
        this.rogue(),
        48,
      );
      const protectedIds = new Set([
        ...this.marked(),
        ...[this.anchor(), this.seedGoal()].filter((id): id is number => id !== null),
      ]);
      const fit = reviewDeckFit(best, candidates, catalog, this.profiles(), {
        markers: protectedIds,
        anchor: this.anchor(),
        goal: this.goalCard(),
        seed: freshSeed(),
        handSize: this.handSize(),
      });
      let handEvidence = latestHandLearning(
        this.learning.hands(),
        best,
        [...this.marked()],
        this.handSize(),
      );
      if (!handEvidence) {
        this.learning.recordHands(
          best,
          [...this.marked()],
          evaluateHands(best, catalog, this.marked(), [], freshSeed(), 1500, this.handSize()),
        );
        handEvidence = latestHandLearning(
          this.learning.hands(),
          best,
          [...this.marked()],
          this.handSize(),
        );
      }
      const research = evolutionResearch(
        rows,
        best,
        catalog,
        this.profiles(),
        protectedIds,
        fit.swaps,
        handEvidence,
        this.goalCard(),
        (s) => {
          const variant = applyLearningSwap(best, s, catalog);
          return !variant || rejectedLearningSwap(this.learning.rows(), best, variant, profile);
        },
      );
      const goal = this.goalCard(),
        samplerSeed = freshSeed();
      const before = modeledGoalAccess(best, goal, catalog, samplerSeed, 384, this.handSize());
      const viable = research.swaps.flatMap((s) => {
        const candidate = applyLearningSwap(best, s, catalog);
        if (!candidate) return [];
        const after = modeledGoalAccess(
          candidate,
          goal,
          catalog,
          samplerSeed,
          384,
          this.handSize(),
          s.zone === 'extra'
            ? undefined
            : (i, n) => pairedSwapOpening(best.main, samplerSeed, i, n, s.cut, s.add),
        );
        // Keep supported goal access, but do not require a modeled rate when there is no model.
        return before !== null && (after === null || after < before)
          ? []
          : [{ swap: s, variant: candidate }];
      });
      const tested = viable.slice(0, 6);
      if (tested.length) {
        const baseline = await prepare(
          best,
          discovery,
          games,
          this.t('Riferimento comune', 'Shared baseline'),
        );
        for (const [i, h] of tested.entries()) {
          const exploration = await compare(
            h.variant,
            baseline,
            games,
            this.t('Ipotesi', 'Hypothesis') +
              ' ' +
              (i + 1) +
              '/' +
              tested.length +
              ' · ' +
              this.name(h.swap.add),
          );
          rounds.push({ swap: h.swap, exploration, holdout: null });
          if (ctl.signal.aborted) break;
        }
        const winner = rounds
          .filter(
            (r) =>
              r.exploration.count === r.exploration.expected &&
              r.exploration.count >= 24 &&
              (r.exploration.delta ?? 0) > 0,
          )
          .sort((a, b) => (b.exploration.delta ?? 0) - (a.exploration.delta ?? 0))[0];
        if (winner && !ctl.signal.aborted) {
          const h = tested.find(
            (h) =>
              h.swap.cut === winner.swap.cut &&
              h.swap.add === winner.swap.add &&
              h.swap.zone === winner.swap.zone,
          )!;
          const holdBase = await prepare(
            best,
            holdoutFoes,
            confirmGames,
            this.t('Riferimento conferma', 'Holdout baseline'),
          );
          winner.holdout = await compare(
            h.variant,
            holdBase,
            confirmGames,
            this.t('Conferma indipendente', 'Independent holdout'),
          );
          if (winner.holdout.promising) {
            best = h.variant;
            accepted = true;
            message = this.t(
              'Miglioramento promettente nei due campioni CPU. L’originale resta intatto.',
              'Promising improvement in both CPU samples. Original unchanged.',
            );
          }
        }
        if (!accepted)
          message = this.t(
            'Ipotesi testate, nessun vantaggio confermato. I risultati restano in memoria: il prossimo ciclo cercherà altre carte.',
            'Hypotheses tested, no confirmed advantage. Results remain in memory: the next cycle searches for other cards.',
          );
      } else
        message = this.t(
          'Nessuna nuova ipotesi supera i controlli o tutte sono già state testate: esamina i vincoli e le debolezze.',
          'No fresh hypothesis passed the checks or all have been tested: review constraints and weaknesses.',
        );
      this.learningSuggestions.set(
        viable.map((v) => v.swap).slice(tested.length, tested.length + 6),
      );
      if (!ctl.signal.aborted && deckIdentity(this.draft()) === deckIdentity(source)) {
        this.learningResult.set({
          source: deckIdentity(source),
          deck: best,
          rounds,
          message,
          accepted,
          searchedMain: research.searchedMain,
          searchedExtra: research.searchedExtra,
          candidateCount: research.candidateCount,
          hypotheses: viable.map((v) => v.swap).slice(tested.length, tested.length + 6),
        });
        this.learningNotice.set('evolution');
      }
    } catch (e) {
      this.duelError.set(
        ctl.signal.aborted
          ? this.t('Apprendimento interrotto.', 'Learning cancelled.')
          : this.t('Apprendimento non completato: ', 'Learning incomplete: ') +
              String((e as Error).message).slice(0, 180),
      );
    } finally {
      clearTimeout(timer);
      if (this.controller === ctl) {
        this.controller = null;
        this.duelBusy.set(false);
        this.learningProgress.set('');
      }
    }
  }
  adoptLearnedVariant() {
    const result = this.learningResult();
    if (
      !result?.accepted ||
      result.source !== deckIdentity(this.draft()) ||
      deckErrors(result.deck, this.catalog()).length
    )
      return;
    this.commitDraft(cloneDeck(result.deck));
    this.feedback.set(
      this.t(
        'Variante appresa applicata; puoi annullarla.',
        'Learned variant applied; undo is available.',
      ),
    );
  }

  buildEvolution() {
    this.evolutionDuelResult.set(null);
    const cut = this.evolutionCut(),
      deck = this.draft(),
      catalog = this.catalog(),
      profiles = this.profiles(),
      marks = this.marked();
    if (
      cut === null ||
      !deck.main.includes(cut) ||
      !marks.size ||
      deckErrors(deck, catalog).length
    ) {
      this.evolutionResults.set([]);
      return;
    }
    const seed = Number(this.seed()) >>> 0,
      trialCount = Math.min(1500, Math.max(100, Math.trunc(Number(this.trials()) || 1500))),
      n = this.handSize(),
      goal = this.goalCard();
    const baseline = studyProtocol(deck, catalog, profiles, marks, seed, trialCount, n);
    if (!baseline) return;
    const goalRate = modeledGoalAccess(deck, goal, catalog, seed, trialCount, n);
    const candidates = [
      ...new Set([
        ...this.graphLinks()
          .filter((v) => !v.excluded)
          .map((v) => v.id)
          .slice(0, 6),
        ...recommend(
          deck,
          this.anchor(),
          catalog,
          profiles,
          this.corpus(),
          'main',
          this.rogue(),
          24,
        ).map((v) => v.card.id),
      ]),
    ]
      .filter((id) => id !== cut)
      .slice(0, 18);
    const options = [];
    for (const id of candidates) {
      const variant = editDeck(deck, 'main', id, cut, catalog);
      if (!variant || deckErrors(variant, catalog).length) continue;
      // Compare on the same user-confirmed marker criterion; generic semantic tags
      // cannot turn an otherwise dead card into a starter.
      const candidateMarks = new Set(marks);
      const sampler = (i: number, count: number) =>
        pairedSwapOpening(deck.main, seed, i, count, cut, id);
      const report = studyProtocol(
        variant,
        catalog,
        profiles,
        candidateMarks,
        seed,
        trialCount,
        n,
        sampler,
      );
      if (!report) continue;
      const rate = modeledGoalAccess(variant, goal, catalog, seed, trialCount, n, sampler);
      if (
        goalRate !== null &&
        rate !== null &&
        rate <= goalRate &&
        report.noStarter >= baseline.noStarter &&
        report.multipleStarters <= baseline.multipleStarters
      )
        continue;
      options.push({
        id,
        cut,
        goal: rate,
        noStarter: report.noStarter,
        multipleStarters: report.multipleStarters,
        trialCount,
        deltaNoStarter: report.noStarter - baseline.noStarter,
        recoveryNextDraw: report.recoveryNextDraw,
        recoverySample: report.recoverySample,
        deltaGoal: rate !== null && goalRate !== null ? rate - goalRate : null,
      });
    }
    options.sort(
      (a, b) =>
        (b.deltaGoal ?? 0) - (a.deltaGoal ?? 0) ||
        a.deltaNoStarter - b.deltaNoStarter ||
        b.multipleStarters - a.multipleStarters ||
        a.id - b.id,
    );
    this.evolutionResults.set(options.slice(0, 8));
  }
  async verifyEvolution() {
    if (!this.eligibleToDuel() || this.duelBusy() || !this.evolutionResults().length) return;
    const foe = this.selectedOpponent()!,
      deck = cloneDeck(this.draft()),
      seed = Number(this.seed()) >>> 0;
    const profile = this.effectiveProfile(),
      goalId = this.observableGoal(),
      goalPolicy = goalId !== null && this.goalPolicy(),
      games = 6;
    const options = this.evolutionResults()
      .slice(0, 3)
      .flatMap((r) => {
        const variant = editDeck(deck, 'main', r.id, r.cut, this.catalog());
        return variant && !deckErrors(variant, this.catalog()).length
          ? [{ id: r.id, cut: r.cut, deck: variant }]
          : [];
      });
    if (!options.length) return;
    const ctl = new AbortController();
    this.controller = ctl;
    this.duelBusy.set(true);
    this.evolutionDuelPending.set(true);
    this.evolutionDuelResult.set(null);
    this.duelError.set('');
    const timer = setTimeout(() => ctl.abort(), 390000);
    const run = async (candidate: LabDeck): Promise<DuelReport> => {
      const response = await fetch(LOOPBACK + '/simulate', {
        method: 'POST',
        credentials: 'omit',
        headers: { 'Content-Type': 'application/json' },
        signal: ctl.signal,
        body: JSON.stringify({
          deck: candidate,
          opponent: { main: foe.main, extra: foe.extra, side: foe.side },
          seed,
          games,
          cpuProfile: profile,
          opponentCpuProfile: 'rogue-goat',
          goalPolicy,
          goalId:
            goalId !== null && [...candidate.main, ...candidate.extra].includes(goalId)
              ? goalId
              : null,
        }),
      });
      const report = (await response.json()) as DuelReport;
      if (
        !response.ok ||
        !['complete', 'partial'].includes(report.status) ||
        report.seed !== seed ||
        report.games !== games ||
        report.cpuProfile !== profile ||
        !Array.isArray(report.results) ||
        report.results.length !== games
      )
        throw Error('Invalid simulation report');
      this.learning.record(candidate, foe, report);
      return report;
    };
    try {
      const baseline = await run(deck),
        rows = [];
      for (const r of options) {
        const report = await run(r.deck);
        rows.push({
          id: r.id,
          cut: r.cut,
          report,
          win: pairedWinDelta(baseline.results ?? [], report.results ?? []),
          goal: pairedGoalDelta(baseline.results ?? [], report.results ?? []),
        });
      }
      // Both rates only for matched complete duels. Unverified or partial results
      // rank below full batches, and no card is applied automatically.
      rows.sort(
        (a, b) =>
          Number(b.win.count === games) - Number(a.win.count === games) ||
          (b.win.delta ?? -2) - (a.win.delta ?? -2) ||
          (b.goal.delta ?? -2) - (a.goal.delta ?? -2) ||
          a.id - b.id,
      );
      const recommendedId =
        rows.find(
          (row) =>
            row.win.count === games &&
            row.win.delta !== null &&
            row.win.delta > 0 &&
            (goalId === null ||
              (row.goal.count === games && row.goal.delta !== null && row.goal.delta >= 0)) &&
            (row.win.delta > 0 || (row.goal.delta ?? 0) > 0),
        )?.id ?? null;
      if (!ctl.signal.aborted)
        this.evolutionDuelResult.set({
          opponent: foe.name,
          games,
          seed,
          profile,
          goalPolicy,
          baseline,
          recommendedId,
          rows,
        });
    } catch (e) {
      this.duelError.set(
        ctl.signal.aborted
          ? this.t('Verifica interrotta.', 'Verification cancelled.')
          : this.t('Verifica non completata: ', 'Verification failed: ') +
              String((e as Error).message).slice(0, 180),
      );
    } finally {
      clearTimeout(timer);
      if (this.controller === ctl) {
        this.controller = null;
        this.duelBusy.set(false);
        this.evolutionDuelPending.set(false);
      }
    }
  }
  applyEvolution(id: number, cut: number) {
    const next = editDeck(this.draft(), 'main', id, cut, this.catalog());
    if (!next || deckErrors(next, this.catalog()).length) return;
    // New starters must be explicitly classified by the user.
    this.manualMarkers.set(this.manualMarkers().filter((marker) => next.main.includes(marker)));
    this.commitDraft(next);
    this.runProtocol();
    this.feedback.set(
      this.t('Variante applicata, puoi annullarla.', 'Variant applied; undo is available.'),
    );
  }
  runProtocol() {
    const trials = Math.max(100, Math.min(5000, Math.trunc(Number(this.trials()) || 1500)));
    this.learning.recordHands(
      this.draft(),
      [...this.marked()],
      evaluateHands(
        this.draft(),
        this.catalog(),
        this.marked(),
        [],
        Number(this.seed()) >>> 0,
        trials,
        this.handSize(),
      ),
    );
    this.protocolReport.set(
      studyProtocol(
        this.draft(),
        this.catalog(),
        this.profiles(),
        this.marked(),
        Number(this.seed()) >>> 0,
        trials,
        this.handSize(),
      ),
    );
  }
  scenarioAdd(id: number) {
    if (
      this.scenarioHand().length >= this.scenarioCount() ||
      (this.scenarioBag().get(id) ?? 0) >= (bag(this.draft().main).get(id) ?? 0)
    )
      return;
    this.scenarioHand.update((h) => [...h, id]);
    this.scenarioReport.set(null);
  }
  scenarioRemove(i: number) {
    this.scenarioHand.update((h) => h.filter((_, idx) => idx !== i));
    this.scenarioReport.set(null);
  }
  scenarioUse(hand: number[]) {
    this.scenarioSeat.set(hand.length === 5 ? 1 : 0);
    if (validOpening(this.draft(), hand, hand.length)) {
      this.scenarioHand.set([...hand]);
      this.scenarioReport.set(null);
    }
  }
  async runScenario() {
    if (!this.scenarioValid() || !this.eligibleToDuel() || this.duelBusy()) return;
    const foe = this.selectedOpponent()!,
      deck = cloneDeck(this.draft()),
      ctl = new AbortController();
    this.controller = ctl;
    this.duelBusy.set(true);
    this.duelError.set('');
    this.scenarioReport.set(null);
    const timer = setTimeout(() => ctl.abort(), 60_000);
    try {
      const response = await fetch(LOOPBACK + '/simulate', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        credentials: 'omit',
        body: JSON.stringify({
          deck,
          opponent: { main: foe.main, extra: foe.extra, side: foe.side },
          seed: Number(this.seed()) >>> 0,
          games: 1,
          cpuProfile: this.effectiveProfile(),
          training: { seat: this.scenarioSeat(), opening: this.scenarioHand() },
        }),
        signal: ctl.signal,
      });
      const result = await response.json();
      if (!response.ok || result.training !== true)
        throw Error(result.error ?? 'training unavailable');
      this.learning.record(deck, foe, result);
      this.scenarioReport.set(result);
    } catch (e) {
      this.duelError.set(
        this.t('Scenario non completato: ', 'Scenario incomplete: ') +
          String((e as Error).message).slice(0, 150),
      );
    } finally {
      clearTimeout(timer);
      if (this.controller === ctl) {
        this.controller = null;
        this.duelBusy.set(false);
      }
    }
  }
  async connect() {
    this.engineStatus.set('connecting');
    this.health.set(null);
    this.duelError.set('');
    try {
      const response = await fetch(LOOPBACK + '/health', {
        credentials: 'omit',
        cache: 'no-store',
        signal: AbortSignal.timeout(6000),
      });
      if (!response.ok) throw Error('health');
      const health = (await response.json()) as Health;
      if (!health.ok) throw Error('engine');
      this.health.set(health);
      this.engineStatus.set('ready');
    } catch {
      this.engineStatus.set('unavailable');
      this.duelError.set(
        this.t(
          'Motore locale non raggiungibile. Avvialo sul PC oppure usa le simulazioni di mano.',
          'Local engine unavailable. Start it on the PC or use hand sampling.',
        ),
      );
    }
  }
  async simulate() {
    if (!this.eligibleToDuel() || this.duelBusy()) return;
    const foe = this.selectedOpponent()!,
      a = cloneDeck(this.base()),
      b = cloneDeck(this.draft()),
      seed = Number(this.seed()) >>> 0;
    const games = Math.max(2, Math.min(100, Math.trunc(Number(this.duelGames()) || 20)));
    this.duelGames.set(games);
    const ctl = new AbortController();
    this.controller = ctl;
    this.duelBusy.set(true);
    this.duelReports.set(null);
    this.duelError.set('');
    const profile = this.effectiveProfile(),
      goalId = this.observableGoal(),
      goalPolicy = goalId !== null && this.goalPolicy();
    const run = async (deck: LabDeck) => {
      const response = await fetch(LOOPBACK + '/simulate', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        credentials: 'omit',
        body: JSON.stringify({
          deck,
          opponent: { main: foe.main, extra: foe.extra, side: foe.side },
          seed,
          games,
          cpuProfile: profile,
          opponentCpuProfile: 'rogue-goat',
          goalPolicy,
          goalId: goalId !== null && [...deck.main, ...deck.extra].includes(goalId) ? goalId : null,
        }),
        signal: ctl.signal,
      });
      const body = await response.json();
      if (!response.ok || !['complete', 'partial'].includes(body.status))
        throw Error(body.error ?? 'simulation');
      this.learning.record(deck, foe, body);
      return body as DuelReport;
    };
    const timer = setTimeout(() => ctl.abort(), 390_000);
    try {
      const base = await run(a),
        draft = await run(b);
      if (!ctl.signal.aborted) {
        const opponent = { main: [...foe.main], extra: [...foe.extra], side: [...foe.side] };
        const baseReplay = replaySeriesFromReport(
          {
            source: 'adaptive',
            label: this.source() + ' · Base',
            deck: a,
            opponent,
            opponentName: foe.name,
          },
          base,
        );
        const draftReplay = replaySeriesFromReport(
          {
            source: 'adaptive',
            label: this.variantName() + ' · Variant',
            deck: b,
            opponent,
            opponentName: foe.name,
          },
          draft,
        );
        this.duelReports.set({ base, draft, opponent: foe.name, baseReplay, draftReplay });
        try {
          this.showLearningNotice();
        } catch {
          this.learningSuggestions.set([]);
          if (this.learningDiagnosis().games) this.learningNotice.set('batch');
        }
      }
    } catch (e) {
      if (!ctl.signal.aborted)
        this.duelError.set(
          this.t('Simulazione non completata: ', 'Simulation failed: ') +
            String((e as Error).message).slice(0, 180),
        );
      else this.duelError.set(this.t('Simulazione interrotta.', 'Simulation cancelled.'));
    } finally {
      clearTimeout(timer);
      if (this.controller === ctl) {
        this.controller = null;
        this.duelBusy.set(false);
      }
    }
  }
  async openCpuReplay(series: CpuReplaySeries, index: number) {
    try {
      this.cpuReplay.select(series, index);
      await this.router.navigate(['/protocollo/replay'], { queryParams: { cpu: 1 } });
    } catch (e) {
      this.duelError.set(String((e as Error).message));
    }
  }
  downloadComparison() {
    const reports = this.duelReports();
    if (!reports) return;
    const content = {
      schema: 1,
      source: this.source(),
      variantName: this.variantName(),
      baseline: this.base(),
      variant: this.draft(),
      opponent: this.selectedOpponent(),
      reports,
      paired: this.paired(),
    };
    const url = URL.createObjectURL(
        new Blob([JSON.stringify(content, null, 2)], { type: 'application/json' }),
      ),
      a = document.createElement('a');
    a.href = url;
    a.download = 'adaptive-duel-comparison.json';
    a.click();
    setTimeout(() => URL.revokeObjectURL(url), 2000);
  }
  cancel() {
    this.controller?.abort();
  }
}
