import { DuelLearningService } from '../../core/duel-lab/duel-learning.service';
import { arenaScenarioParams, parseArenaScenario } from './arena-scenario';
import { observedMonsterGoal } from '../../core/duel-lab/protocol-analysis';
import { ArenaGestureDirective, type ArenaDrag } from './arena-gesture.directive';
import {
  sameAddress,
  cardActions,
  dropActions,
  placeAction,
  addressKey,
} from './arena-interaction';
import type {
  ArenaAddress,
  ArenaZone,
  ArenaCard,
  ArenaOption,
  ArenaChainStatus,
  ArenaEffectSource,
} from './protocollo.models';
import {
  afterNextRender,
  ElementRef,
  Injector,
  viewChild,
  ChangeDetectionStrategy,
  Component,
  DestroyRef,
  computed,
  inject,
  signal,
} from '@angular/core';
import { ActivatedRoute, RouterLink, Router } from '@angular/router';
import { HttpClient } from '@angular/common/http';
import { FormsModule } from '@angular/forms';
import { firstValueFrom } from 'rxjs';
import { YgoApiService } from '../../services/ygo-api.service';
import { I18nService } from '../../services/i18n.service';
import {
  parseYdkeUrl,
  splitDeckIntoYdkeSections,
  ydkeSectionsToUrl,
} from '../../services/ydke.service';
import { DecklistStore } from '../decklist/stores/decklist.store';
import {
  bag,
  deckErrors,
  EMPTY_DECK,
  parseYdk,
  type LabDeck,
  type LabCard,
} from '../../core/duel-lab/deck-engine';
import {
  buildProtocol,
  suggestedMarkers,
  type ProtocolSnapshot,
} from '../../core/duel-lab/protocol-analysis';
import { ProtocolCatalogService } from '../../core/duel-lab/protocol-catalog.service';
import type { PreviewCard } from '../../shared/ui/card-preview/card-preview.component';
import { CardPreviewDirective } from '../../shared/ui/card-preview/card-preview.directive';
import { ArenaCardComponent } from './arena-card.component';
import { ProtocolloBridgeService, type ArenaSetup } from './protocollo-bridge.service';
import type {
  Academy,
  ArchiveDuel,
  ArenaCommand,
  ArenaHint,
  ArenaState,
  DrillKind,
} from './protocollo.models';

@Component({
  selector: 'app-protocollo',
  standalone: true,
  imports: [
    FormsModule,
    RouterLink,
    ArenaCardComponent,
    CardPreviewDirective,
    ArenaGestureDirective,
  ],
  templateUrl: './protocollo.page.html',
  styleUrls: ['./protocollo.page.css', './protocollo.arena-extras.css'],
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class ProtocolloPage {
  private readonly route = inject(ActivatedRoute);
  private readonly injector = inject(Injector);
  private readonly arenaPanel = viewChild<ElementRef<HTMLElement>>('arenaPanel');
  private readonly router = inject(Router);
  private readonly http = inject(HttpClient);
  private readonly protocol = inject(ProtocolCatalogService);
  private readonly bridge = inject(ProtocolloBridgeService);
  private readonly i18n = inject(I18nService);
  private readonly cardApi = inject(YgoApiService);
  private readonly destroy = inject(DestroyRef);
  readonly store = inject(DecklistStore);
  readonly tab = signal<'study' | 'arena' | 'academy'>('study');
  readonly data = this.protocol.data;
  readonly academy = signal<Academy | null>(null);
  readonly loading = signal(true);
  readonly error = signal('');
  readonly name = signal('Protocollo64');
  readonly deck = signal<LabDeck>(EMPTY_DECK());
  readonly input = signal('');
  readonly choice = signal('');
  readonly goal = signal<number | null>(null);
  readonly markers = signal<number[]>([]);
  readonly seed = signal(64);
  readonly report = signal<ProtocolSnapshot | null>(null);
  readonly opponents = computed(() => {
    const unique = new Map<
      string,
      NonNullable<ReturnType<typeof this.data>>['opponents'][number]
    >();
    for (const d of [...(this.data()?.opponents ?? []), ...(this.data()?.trainingOpponents ?? [])])
      if (!unique.has(d.archetype || d.name)) unique.set(d.archetype || d.name, d);
    return [...unique.values()];
  });
  readonly opponentId = signal('');
  readonly opponent = computed(
    () => this.opponents().find((d) => d.id === this.opponentId()) ?? null,
  );
  readonly listErrors = computed(() =>
    this.data() ? deckErrors(this.deck(), this.data()!.cards) : ['loading'],
  );
  readonly rows = computed(() => [...bag(this.deck().main)].map(([id, count]) => ({ id, count })));
  readonly seat = signal<0 | 1>(0);
  readonly opening = signal<number[]>([]);
  readonly openingCount = computed(() => (this.seat() === 0 ? 6 : 5));
  readonly openingValid = computed(
    () =>
      !this.opening().length ||
      (this.opening().length === this.openingCount() &&
        [...bag(this.opening())].every(([id, n]) => n <= (bag(this.deck().main).get(id) ?? 0))),
  );
  readonly cpu = signal<'rogue-goat' | 'hat-v1'>('hat-v1');
  readonly busy = signal(false);
  readonly local = signal<'unchecked' | 'ready' | 'unavailable'>('unchecked');
  readonly scenarioUrl = signal('');
  readonly scenarioCopied = signal(false);
  readonly scenarioInvalid = signal(false);
  readonly archiveReady = signal(false);
  readonly arena = signal<ArenaState | null>(null);
  readonly hint = signal<ArenaHint | null>(null);
  readonly selected = signal<number[]>([]);
  readonly inspection = signal<{ code: number | null; address?: ArenaAddress } | null>(null);
  readonly inspectionText = signal('');
  readonly inspectionLoading = signal(false);
  private inspectionSerial = 0;
  inspectReserve(address: ArenaAddress) {
    const card = this.cardAt(address);
    if (card) this.inspectCard(card.code, address);
  }
  inspectCard(code: number | null, address?: ArenaAddress) {
    const serial = ++this.inspectionSerial;
    this.inspection.set({ code, address });
    this.inspectionText.set('');
    this.inspectionLoading.set(!!code);
    if (!code) return;
    // Local inspection never submits a duel command or changes the current selection.
    void firstValueFrom(this.cardApi.getCardById$(code, this.i18n.lang()))
      .then((detail) => {
        if (serial === this.inspectionSerial) this.inspectionText.set(detail?.desc ?? '');
      })
      .catch(() => {})
      .finally(() => {
        if (serial === this.inspectionSerial) this.inspectionLoading.set(false);
      });
  }
  closeInspection() {
    this.inspectionSerial++;
    this.inspection.set(null);
    this.inspectionLoading.set(false);
    this.inspectionText.set('');
  }
  canReserveAct(address: ArenaAddress): boolean {
    const prompt = this.arena()?.prompt;
    return (
      !!prompt &&
      (cardActions(prompt.options, address).length > 0 ||
        prompt.selection.some((o) => sameAddress(o.source, address)))
    );
  }
  chainStatus(status: ArenaChainStatus) {
    const labels: Record<ArenaChainStatus, [string, string]> = {
      pending: ['In attesa', 'Pending'],
      resolving: ['In risoluzione', 'Resolving'],
      resolved: ['Risolta', 'Resolved'],
      negated: ['Negata', 'Negated'],
      unknown: ['Esito non osservato', 'Outcome not observed'],
    };
    return this.t(...labels[status]);
  }
  effectSourceLabel(source: ArenaEffectSource) {
    return source.number
      ? this.t('Catena', 'Chain') + ' ' + source.number
      : source.kind === 'mandatory'
        ? this.t('Effetto obbligatorio (fonte dal motore)', 'Mandatory effect (engine source)')
        : this.t('Fonte indicata dal motore', 'Engine-provided source');
  }

  readonly logs = signal<string[]>([]);
  readonly drillKind = signal<DrillKind>('opening');
  readonly drillOpponent = signal(-1);
  readonly drillIndex = signal(0);
  readonly reveal = signal(false);
  readonly drillList = computed(
    () =>
      this.academy()?.drills.filter(
        (d) =>
          d.kind === this.drillKind() &&
          (this.drillOpponent() === -1 || d.op === this.drillOpponent()),
      ) ?? [],
  );
  readonly drill = computed(
    () => this.drillList()[this.drillIndex() % Math.max(1, this.drillList().length)] ?? null,
  );
  readonly archiveRow = signal(1);
  readonly archiveDuel = signal<ArchiveDuel | null>(null);
  readonly archivePosition = signal(0);
  readonly archiveScene = computed(
    () => this.archiveDuel()?.positions[this.archivePosition()] ?? null,
  );
  readonly nameIndex = computed(
    () => new Map([...(this.data()?.cards.values() ?? [])].map((c) => [c.name, c])),
  );
  readonly branchFrom = signal(0);
  readonly alternative = signal(false);
  readonly hasBranch = signal(false);
  private otherBranch: { id: string; state: ArenaState; logs: string[] } | null = null;
  readonly focused = signal<ArenaAddress | null>(null);
  readonly desiredPlace = signal<ArenaAddress | null>(null);
  readonly dragging = signal<ArenaDrag | null>(null);
  readonly focusedOptions = computed(() => {
    const options = this.arena()?.prompt?.options ?? [],
      focus = this.focused(),
      target = this.desiredPlace();
    if (!focus) return options;
    const relevant = target ? dropActions(options, focus, target) : cardActions(options, focus);
    return relevant.length ? relevant : options;
  });
  addr(owner: number, zone: ArenaZone, sequence: number): ArenaAddress {
    return { owner, zone, sequence };
  }
  addrKey(address: ArenaAddress) {
    return addressKey(address);
  }
  isFocused(address: ArenaAddress) {
    return sameAddress(address, this.focused());
  }
  isPlace(address: ArenaAddress) {
    return !!placeAction(this.arena()?.prompt?.options ?? [], address);
  }
  isMaterial(address: ArenaAddress) {
    return (this.arena()?.prompt?.selection ?? []).some(
      (o) => sameAddress(o.source, address) && this.selected().includes(o.id),
    );
  }
  focusedCard(): ArenaCard | null {
    const focus = this.focused();
    return focus ? this.cardAt(focus) : null;
  }
  reserveGroups(
    a: ArenaState,
  ): { label: string; owner: number; zone: ArenaZone; cards: ArenaCard[] }[] {
    return [
      {
        label: this.t('Tuo cimitero', 'Your graveyard'),
        owner: a.seat,
        zone: 'GRAVE',
        cards: a.own.grave,
      },
      {
        label: this.t('Tuo Extra Deck', 'Your Extra Deck'),
        owner: a.seat,
        zone: 'EXTRA',
        cards: a.own.extra,
      },
      {
        label: this.t('Tue bandite', 'Your banished cards'),
        owner: a.seat,
        zone: 'REMOVED',
        cards: a.own.banished,
      },
      {
        label: this.t('Cimitero avversario', 'Opponent graveyard'),
        owner: 1 - a.seat,
        zone: 'GRAVE',
        cards: a.enemy.grave,
      },
      {
        label: this.t('Bandite avversario', 'Opponent banished cards'),
        owner: 1 - a.seat,
        zone: 'REMOVED',
        cards: a.enemy.banished,
      },
    ];
  }
  cardAt(address: ArenaAddress): ArenaCard | null {
    const state = this.arena();
    if (!state) return null;
    const player = address.owner === state.seat ? state.own : state.enemy;
    const list =
      address.zone === 'HAND'
        ? player.hand
        : address.zone === 'MZONE'
          ? player.monsters
          : address.zone === 'SZONE'
            ? player.spells
            : address.zone === 'EXTRA'
              ? player.extra
              : address.zone === 'GRAVE'
                ? player.grave
                : address.zone === 'REMOVED'
                  ? player.banished
                  : [];
    return list.find((c) => c?.sequence === address.sequence) ?? null;
  }
  clearFocus() {
    this.focused.set(null);
    this.desiredPlace.set(null);
  }
  pickCard(address: ArenaAddress) {
    if (this.busy()) return;
    const prompt = this.arena()?.prompt;
    if (!prompt) return;
    const place = placeAction(prompt.options, address);
    if (place) {
      void this.action('option', place.id, this.actionLabel(place));
      return;
    }
    const selection = prompt.selection.find((o) => sameAddress(o.source, address));
    if (selection) {
      this.toggleSelection(selection.id, prompt.max);
      this.focused.set(address);
      return;
    }
    this.desiredPlace.set(null);
    this.focused.set(address);
  }
  dropCard(source: ArenaAddress, destination: ArenaAddress) {
    if (this.busy() || this.cardAt(destination)) return;
    const prompt = this.arena()?.prompt;
    if (!prompt) return;
    const legal = dropActions(prompt.options, source, destination);
    this.focused.set(source);
    if (!legal.length) {
      this.desiredPlace.set(null);
      this.error.set(
        this.t('Nessuna mossa offerta per questa zona.', 'No offered action for this zone.'),
      );
      return;
    }
    this.desiredPlace.set(destination);
    this.error.set('');
    if (legal.length === 1) void this.action('option', legal[0].id, this.actionLabel(legal[0]));
  }
  actionLabel(option: ArenaOption) {
    const labels: Record<string, [string, string]> = {
      summon: ['Evoca', 'Summon'],
      special: ['Evoca speciale', 'Special summon'],
      'set-monster': ['Posiziona mostro', 'Set monster'],
      'set-spell': ['Posiziona magia/trappola', 'Set spell/trap'],
      activate: ['Attiva', 'Activate'],
      position: ['Cambia posizione', 'Change position'],
      attack: ['Attacca', 'Attack'],
      select: ['Seleziona', 'Select'],
      unselect: ['Deseleziona', 'Unselect'],
      place: ['Scegli zona', 'Choose zone'],
    };
    const pair = labels[option.action ?? ''];
    if (!pair || !option.code) return option.label;
    const localized = this.t(...pair) + ' · ' + this.cardName(option.code);
    // Preserve the core's description; otherwise two effects of one card get identical buttons.
    const suffix = option.effectText || option.label.split(' — ').slice(1).join(' — ');
    if (suffix) return localized + ' — ' + suffix;
    if (
      option.action === 'activate' &&
      this.arena()?.prompt?.options.some(
        (other) =>
          other.id !== option.id &&
          other.code === option.code &&
          other.action === option.action &&
          sameAddress(other.source, option.source),
      )
    ) {
      return localized + ' · ' + this.t('Opzione motore', 'Engine option') + ' ' + (option.id + 1);
    }
    return localized;
  }

  private session: string | null = null;
  private disposed = false;
  constructor() {
    this.destroy.onDestroy(() => {
      this.disposed = true;
      void this.closeArena();
    });
    void this.load();
  }
  t(it: string, en: string) {
    return this.i18n.lang() === 'it' ? it : en;
  }
  private async load() {
    try {
      const [data, academy] = await Promise.all([
        this.protocol.load(),
        firstValueFrom(this.http.get<Academy>('/assets/data/protocollo/academy.json')),
      ]);
      this.academy.set(academy);
      const fragment = this.route.snapshot.fragment;
      const scenarioFragment = fragment?.startsWith('scenario=') ?? false;
      const query = scenarioFragment
        ? new URLSearchParams(fragment!.length <= 3500 ? fragment! : 'scenario=invalid')
        : this.route.snapshot.queryParamMap;
      const code = query.get('ydke');
      const imported = code && code.length < 2000 ? parseYdkeUrl(code) : null;
      const scenarioRequested = query.get('scenario') !== null;
      const saved = this.store.decklists().find((d) => d.id === query.get('deckId'));
      this.setDeck(
        imported ?? (saved ? splitDeckIntoYdkeSections(saved.cards) : parseYdk(academy.deck)),
        query.get('name')?.slice(0, 180) ?? saved?.name ?? 'Protocollo64 · V1',
      );
      const goal = Number(query.get('seedGoal'));
      if (data.cards.has(goal) && [...this.deck().main, ...this.deck().extra].includes(goal))
        this.goal.set(goal);
      const raw = query.get('markers');
      if (raw !== null && raw.length < 800)
        this.markers.set([
          ...new Set(
            raw
              .split(',')
              .map(Number)
              .filter((x) => this.deck().main.includes(x)),
          ),
        ]);
      const opening = query.get('opening');
      if (opening && opening.length < 100) {
        const ids = opening.split(',').map(Number);
        this.seat.set(ids.length === 5 ? 1 : 0);
        this.opening.set(ids);
        if (!this.openingValid()) this.opening.set([]);
      }
      this.tab.set(query.get('tab') === 'arena' ? 'arena' : 'study');
      this.opponentId.set(this.opponents()[0]?.id ?? '');
      if (scenarioRequested) {
        const scenario =
          imported && !deckErrors(imported, data.cards).length
            ? parseArenaScenario(
                query,
                imported,
                this.opponents().map((d) => d.id),
              )
            : null;
        if (scenario) {
          this.seed.set(scenario.seed);
          this.seat.set(scenario.seat);
          this.cpu.set(scenario.cpu);
          this.opponentId.set(scenario.opponent);
          this.opening.set(scenario.opening);
          this.tab.set('arena');
        } else {
          this.scenarioInvalid.set(true);
          this.error.set(
            this.t(
              'Scenario non valido: controlla il mazzo, l’avversario e la mano prima di iniziare.',
              'Invalid scenario: check deck, opponent and opening before starting.',
            ),
          );
        }
      }
      this.analyze();
      if (scenarioFragment || this.route.snapshot.queryParamMap.keys.length)
        await this.router.navigate([], {
          relativeTo: this.route,
          queryParams: {},
          replaceUrl: true,
        });
      void this.checkBridge();
    } catch (e) {
      this.error.set(String((e as Error).message));
    } finally {
      this.loading.set(false);
    }
  }
  private setDeck(deck: LabDeck, name: string) {
    this.deck.set({ main: [...deck.main], extra: [...deck.extra], side: [...deck.side] });
    this.name.set(name);
    this.goal.set(null);
    this.markers.set(
      name.startsWith('Protocollo64')
        ? [92729410, 72537897, 41386308].filter((id) => deck.main.includes(id))
        : suggestedMarkers(deck, this.data()?.profiles ?? new Map()),
    );
    this.opening.set([]);
    this.report.set(null);
    this.error.set('');
    this.input.set(ydkeSectionsToUrl(deck));
  }
  useSaved(id: string) {
    if (this.arena()) return;
    this.choice.set(id);
    const saved = this.store.decklists().find((d) => d.id === id);
    if (saved) {
      this.setDeck(splitDeckIntoYdkeSections(saved.cards), saved.name);
      this.analyze();
    }
  }
  useOriginal() {
    if (!this.arena() && this.academy()) {
      this.setDeck(parseYdk(this.academy()!.deck), 'Protocollo64 · V1');
      this.analyze();
    }
  }
  importDeck() {
    if (this.arena()) return;
    try {
      const parsed = parseYdkeUrl(this.input());
      if (!parsed || !this.data() || deckErrors(parsed, this.data()!.cards).length)
        throw Error(this.t('Lista non valida HAT', 'Invalid HAT deck'));
      this.setDeck(parsed, this.t('Mazzo importato', 'Imported deck'));
      this.analyze();
    } catch (e) {
      this.error.set(String((e as Error).message));
    }
  }
  card(id: number | null | undefined): LabCard | undefined {
    return id ? this.data()?.cards.get(id) : undefined;
  }
  preview(id: number | null | undefined): PreviewCard | null {
    const c = this.card(id);
    return c
      ? {
          id: c.id,
          name: c.name,
          type: c.type,
          attribute: c.attribute ?? undefined,
          level: c.level ?? undefined,
          imageUrlSmall: c.imageSmall ?? null,
        }
      : null;
  }
  art(id: number) {
    return (
      this.card(id)?.imageSmall ?? 'https://images.ygoprodeck.com/images/cards_small/' + id + '.jpg'
    );
  }
  cardName(id: number | null | undefined) {
    return this.card(id)?.name ?? (id ? 'Card ' + id : this.t('Carta coperta', 'Hidden card'));
  }
  archiveCard(name: string) {
    return this.nameIndex().get(name);
  }
  toggleMarker(id: number) {
    this.markers.update((m) => (m.includes(id) ? m.filter((v) => v !== id) : [...m, id]));
    this.report.set(null);
  }
  private readonly learning = inject(DuelLearningService);
  analyze() {
    const data = this.data();
    if (!data || this.listErrors().length) return;
    try {
      const snapshot = buildProtocol(this.deck(), data, {
        goalId: this.goal(),
        source: 'adaptive',
        markers: this.markers(),
        seed: Number(this.seed()) >>> 0,
        trials: 1500,
        handSize: this.openingCount(),
      });
      this.report.set(snapshot);
      this.learning.recordHands(snapshot.deck, snapshot.markers, snapshot.report);
    } catch (e) {
      this.error.set(String((e as Error).message));
    }
  }
  pct(n: number | null) {
    return n === null ? 'N/D' : (100 * n).toFixed(1) + '%';
  }
  transfer() {
    return {
      ydke: ydkeSectionsToUrl(this.deck()),
      name: this.name(),
      seedGoal: this.goal(),
      markers: this.markers().join(','),
    };
  }
  addOpening(id: number) {
    if (
      this.arena() ||
      this.opening().length >= this.openingCount() ||
      (bag(this.opening()).get(id) ?? 0) >= (bag(this.deck().main).get(id) ?? 0)
    )
      return;
    this.opening.update((h) => [...h, id]);
  }
  removeOpening(i: number) {
    if (!this.arena()) this.opening.update((h) => h.filter((_, j) => i !== j));
  }
  countOpening(id: number) {
    return bag(this.opening()).get(id) ?? 0;
  }
  train(hand: number[]) {
    this.seat.set(hand.length === 5 ? 1 : 0);
    this.opening.set([...hand]);
    this.tab.set('arena');
  }
  setSeat(value: number) {
    this.seat.set(value === 1 ? 1 : 0);
    this.opening.set([]);
    this.report.set(null);
  }
  async checkBridge() {
    try {
      const h = await this.bridge.health();
      this.local.set(h.ok && h.arenaSupported ? 'ready' : 'unavailable');
      this.archiveReady.set(!!h.archiveSupported);
    } catch {
      this.local.set('unavailable');
      this.archiveReady.set(false);
    }
  }
  async copyScenario() {
    if (
      !this.opponent() ||
      this.listErrors().length ||
      !this.openingValid() ||
      !Number.isSafeInteger(Number(this.seed())) ||
      Number(this.seed()) < 0 ||
      Number(this.seed()) > 0xffffffff
    )
      return;
    const params = new URLSearchParams({
      ...arenaScenarioParams({
        seed: Number(this.seed()),
        seat: this.seat(),
        cpu: this.cpu(),
        opponent: this.opponentId(),
        opening: this.opening(),
      }),
      ydke: ydkeSectionsToUrl(this.deck()),
      name: this.name().slice(0, 180),
      seedGoal: this.goal() === null ? '' : String(this.goal()),
      markers: this.markers().join(','),
      tab: 'arena',
    });
    // Fragment is client-only and does not send the deck as a server query or referrer.
    const url = new URL(
      this.router.serializeUrl(
        this.router.createUrlTree(['/protocollo'], { fragment: params.toString() }),
      ),
      location.origin,
    ).href;
    this.scenarioUrl.set(url);
    this.scenarioCopied.set(false);
    try {
      await navigator.clipboard.writeText(url);
      this.scenarioCopied.set(true);
    } catch {
      /* Visible readonly fallback can be copied manually. */
    }
  }
  async startArena() {
    if (
      this.scenarioInvalid() ||
      this.busy() ||
      this.arena() ||
      this.listErrors().length ||
      !this.openingValid() ||
      !this.opponent()
    )
      return;
    this.busy.set(true);
    this.error.set('');
    this.logs.set([]);
    this.branchFrom.set(0);
    try {
      const setup: ArenaSetup = {
        deck: this.deck(),
        opponent: this.opponent()!,
        seat: this.seat(),
        seed: Number(this.seed()) >>> 0,
        cpuProfile: this.cpu(),
        goalId: observedMonsterGoal(this.data()?.cards.get(this.goal() ?? -1)),
        goalPolicy: observedMonsterGoal(this.data()?.cards.get(this.goal() ?? -1)) !== null,
        ...(this.opening().length ? { opening: this.opening() } : {}),
      };
      const r = await this.bridge.start(setup);
      if (this.disposed) {
        await this.bridge.close(r.id);
        return;
      }
      this.session = r.id;
      this.arena.set(r.state);
      afterNextRender(() => this.arenaPanel()?.nativeElement.scrollIntoView({ block: 'start' }), {
        injector: this.injector,
      });
      this.hint.set(null);
      this.selected.set([]);
    } catch (e) {
      this.error.set(String((e as Error).message));
    } finally {
      this.busy.set(false);
    }
  }
  async action(kind: 'option' | 'select' | 'hint' | 'apply-hint', id?: number, label?: string) {
    const session = this.session,
      prompt = this.arena()?.prompt;
    if (!session || !prompt || this.busy()) return;
    this.busy.set(true);
    this.error.set('');
    const command: ArenaCommand =
      kind === 'option'
        ? { kind, id: id!, serial: prompt.serial }
        : kind === 'select'
          ? { kind, ids: [...this.selected()], serial: prompt.serial }
          : { kind, serial: prompt.serial };
    try {
      let response = await this.bridge.command(session, command);
      if (session !== this.session) return;
      if (response.hint) this.hint.set(response.hint);
      if (response.state) {
        this.logs.update((v) => [
          ...v,
          label ?? (kind === 'apply-hint' ? (this.hint()?.label ?? 'Hint') : 'Selection'),
        ]);
        this.arena.set(response.state);
        this.closeInspection();
        const target = this.desiredPlace();
        this.desiredPlace.set(null);
        this.focused.set(null);
        if (kind === 'option' && target && response.state.prompt) {
          const placement = placeAction(response.state.prompt.options, target);
          if (placement) {
            const next = await this.bridge.command(session, {
              kind: 'option',
              serial: response.state.prompt.serial,
              id: placement.id,
            });
            if (next.state && session === this.session) {
              this.arena.set(next.state);
              this.closeInspection();
              this.clearFocus();
              this.logs.update((v) => [...v, placement.label]);
            }
          }
        }
        this.hint.set(null);
        this.selected.set([]);
      }
    } catch (e) {
      this.error.set(String((e as Error).message));
    } finally {
      this.busy.set(false);
    }
  }
  toggleSelection(id: number, max: number) {
    this.selected.update((v) =>
      v.includes(id) ? v.filter((x) => x !== id) : v.length < max ? [...v, id] : v,
    );
  }
  async forkArena() {
    if (!this.session || !this.arena() || this.busy() || this.otherBranch) return;
    const original = { id: this.session, state: this.arena()!, logs: [...this.logs()] };
    this.busy.set(true);
    this.error.set('');
    try {
      const b = await this.bridge.branch(original.id, this.branchFrom());
      if (this.disposed) {
        await this.bridge.close(b.id);
        return;
      }
      this.otherBranch = original;
      this.session = b.id;
      this.arena.set(b.state);
      this.closeInspection();
      this.clearFocus();
      this.logs.set(original.logs.slice(0, b.decisions));
      this.alternative.set(true);
      this.hasBranch.set(true);
      this.hint.set(null);
      this.selected.set([]);
    } catch (e) {
      this.error.set(String((e as Error).message));
    } finally {
      this.busy.set(false);
    }
  }
  switchBranch() {
    if (!this.otherBranch || !this.session || !this.arena() || this.busy()) return;
    const next = this.otherBranch;
    this.otherBranch = { id: this.session, state: this.arena()!, logs: [...this.logs()] };
    this.session = next.id;
    this.arena.set(next.state);
    this.closeInspection();
    this.clearFocus();
    this.logs.set(next.logs);
    this.alternative.update((v) => !v);
    this.hint.set(null);
    this.selected.set([]);
  }
  async closeArena() {
    const session = this.session;
    this.session = null;
    const other = this.otherBranch;
    this.otherBranch = null;
    this.alternative.set(false);
    this.hasBranch.set(false);
    if (other) void this.bridge.close(other.id).catch(() => {});
    this.arena.set(null);
    this.closeInspection();
    this.clearFocus();
    this.dragging.set(null);
    this.hint.set(null);
    this.selected.set([]);
    if (session)
      try {
        await this.bridge.close(session);
      } catch {}
  }
  phase(code: string) {
    return (
      (
        {
          '1': 'Draw',
          '2': 'Standby',
          '4': 'Main 1',
          '8': 'Battle Start',
          '16': 'Battle Step',
          '32': 'Damage',
          '64': 'Damage Calculation',
          '128': 'Battle',
          '256': 'Main 2',
          '512': 'End',
        } as Record<string, string>
      )[code] ?? code
    );
  }
  nextDrill() {
    this.drillIndex.update((i) => i + 1);
    this.reveal.set(false);
  }
  changeKind(kind: DrillKind) {
    this.drillKind.set(kind);
    this.drillIndex.set(0);
    this.reveal.set(false);
  }
  changeOpponent(id: number) {
    this.drillOpponent.set(id);
    this.drillIndex.set(0);
    this.reveal.set(false);
  }
  async openArchive(row: number) {
    if (!this.archiveReady() || this.busy()) return;
    this.busy.set(true);
    this.error.set('');
    try {
      const duel = await this.bridge.archive(row - 1);
      this.archiveDuel.set(duel);
      this.archivePosition.set(0);
      this.reveal.set(false);
    } catch (e) {
      this.error.set(String((e as Error).message));
    } finally {
      this.busy.set(false);
    }
  }
  moveArchive(delta: number) {
    const max = (this.archiveDuel()?.positions.length ?? 1) - 1;
    this.archivePosition.update((i) => Math.max(0, Math.min(max, i + delta)));
    this.reveal.set(false);
  }
}
