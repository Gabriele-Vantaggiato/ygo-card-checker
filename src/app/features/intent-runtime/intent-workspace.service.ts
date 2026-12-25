import { DuelLearningService } from '../../core/duel-lab/duel-learning.service';
import { Injectable, computed, signal } from '@angular/core';
import type { Decklist } from '../../models/decklist.model';
import type { LabDeck } from '../../core/duel-lab/deck-engine';
import { inject } from '@angular/core';
import { splitDeckIntoYdkeSections } from '../../services/ydke.service';
import {
  buildProtocol,
  type ProtocolSnapshot,
  type ProtocolMatch,
} from '../../core/duel-lab/protocol-analysis';
import { ProtocolCatalogService } from '../../core/duel-lab/protocol-catalog.service';
import {
  CAPABILITIES,
  interpretWorkspaceRequest,
  readIntentStarters,
  validWorkspace,
  type PanelKind,
  type WorkspaceDefinition,
  type WorkspaceTheme,
} from './intent-contract';
import { deckFingerprint, mainDeckSnapshot, simulateOpeningHands } from './intent-simulator';

const STORAGE_KEY = 'ygo-intent-runtime-workspaces-v1';
const MAX_WORKSPACES = 20;

function loadWorkspaces(): WorkspaceDefinition[] {
  try {
    const data: unknown = JSON.parse(localStorage.getItem(STORAGE_KEY) ?? '[]');
    return Array.isArray(data) ? data.filter(validWorkspace).slice(0, MAX_WORKSPACES) : [];
  } catch {
    return [];
  }
}

@Injectable({ providedIn: 'root' })
export class IntentWorkspaceService {
  /** Developer-controlled capabilities; the UI cannot grant new permissions. */
  readonly capabilities = CAPABILITIES;
  private readonly learning = inject(DuelLearningService);
  private readonly protocolEngine = inject(ProtocolCatalogService);
  readonly workspaces = signal<WorkspaceDefinition[]>(loadWorkspaces());
  readonly activeId = signal<string | null>(this.workspaces()[0]?.id ?? null);
  readonly active = computed(() => this.workspaces().find((w) => w.id === this.activeId()) ?? null);
  readonly storageWarning = signal('');

  async create(
    prompt: string,
    deck: Decklist,
    chosenStarters: readonly number[],
    samplesFallback = 10_000,
    protocolOpts?: {
      goalId: number | null;
      source: ProtocolSnapshot['source'];
      deckSnapshot?: LabDeck;
    },
  ): Promise<WorkspaceDefinition> {
    this.assertCapability('deck.read');
    this.assertCapability('hand.simulate');
    this.assertCapability('workspace.compose');
    const cards = mainDeckSnapshot(deck.cards);
    const config = interpretWorkspaceRequest(prompt);
    const samples = config.samples ?? samplesFallback;
    const handSize = config.handSize ?? (protocolOpts ? 6 : 5);
    const seed = protocolOpts ? (config.seed ?? 64) >>> 0 : (config.seed ?? Date.now());
    if (protocolOpts && samples > 5000)
      throw Error('Protocollo usa fino a 5.000 mani per campione condiviso con Adaptive.');
    const starterIds = readIntentStarters(prompt, cards, chosenStarters);
    const simulation = simulateOpeningHands({
      cards,
      samples,
      handSize,
      starterIds,
      seed,
      ...(protocolOpts ? { method: 'adaptive' as const } : {}),
    });
    let protocol: ProtocolSnapshot | undefined;
    if (protocolOpts) {
      this.assertCapability('protocol.assess');
      if (protocolOpts.source === 'blueprint') this.assertCapability('adaptive.prototype');
      protocol = buildProtocol(
        protocolOpts.deckSnapshot ?? splitDeckIntoYdkeSections(deck.cards),
        await this.protocolEngine.load(),
        {
          ...protocolOpts,
          markers: simulation.starterIds,
          seed: simulation.seed,
          trials: simulation.samples,
          handSize,
        },
      );
      this.learning.recordHands(protocol.deck, protocol.markers, protocol.report);
      config.panels.unshift({
        id: 'protocol',
        kind: 'protocol',
        title: 'Protocollo · Adaptive',
        visible: true,
      });
    }
    const now = new Date().toISOString();
    const next: WorkspaceDefinition = {
      schemaVersion: 1,
      id: crypto.randomUUID(),
      name: `${deck.name} · Simulazioni`,
      deckId: deck.id,
      deckName: deck.name,
      createdAt: now,
      updatedAt: now,
      theme: config.theme,
      columns: config.columns,
      scale: config.scale,
      panels: config.panels,
      cards,
      simulation,
      revision: 1,
      ...(protocol ? { protocol } : {}),
    };
    this.workspaces.update((all) => [next, ...all].slice(0, MAX_WORKSPACES));
    this.activeId.set(next.id);
    this.persist();
    return next;
  }

  async modify(prompt: string): Promise<void> {
    this.assertCapability('workspace.compose');
    const previous = this.active();
    if (!previous) throw new Error('Apri prima un ambiente di lavoro.');
    const next = interpretWorkspaceRequest(prompt, previous);
    const changes: Partial<WorkspaceDefinition> = {
      columns: next.columns,
      theme: next.theme,
      scale: next.scale,
      panels: next.panels,
    };
    const samples = next.samples ?? previous.simulation.samples;
    const handSize = next.handSize ?? previous.simulation.handSize;
    if (previous.protocol && samples > 5000)
      throw Error('Protocollo usa fino a 5.000 mani per campione condiviso con Adaptive.');
    const seed = next.seed ?? previous.simulation.seed;
    const starterIds = readIntentStarters(prompt, previous.cards, previous.simulation.starterIds);
    if (
      samples !== previous.simulation.samples ||
      handSize !== previous.simulation.handSize ||
      seed !== previous.simulation.seed ||
      starterIds !== previous.simulation.starterIds
    ) {
      this.assertCapability('hand.simulate');
      changes.simulation = simulateOpeningHands({
        cards: previous.cards,
        samples,
        handSize,
        starterIds,
        seed,
        ...(previous.protocol ? { method: 'adaptive' as const } : {}),
      });
    }
    if (previous.protocol && changes.simulation)
      changes.protocol = await this.refreshProtocol(previous, changes.simulation);
    this.updateWorkspace(previous.id, changes);
  }

  async updateCriterion(starterIds: readonly number[]): Promise<void> {
    const current = this.active();
    if (!current) return;
    this.assertCapability('hand.simulate');
    const simulation = simulateOpeningHands({
      cards: current.cards,
      samples: current.simulation.samples,
      handSize: current.simulation.handSize,
      starterIds,
      seed: current.simulation.seed,
      ...(current.protocol ? { method: 'adaptive' as const } : {}),
    });
    this.updateWorkspace(current.id, {
      simulation,
      ...(current.protocol ? { protocol: await this.refreshProtocol(current, simulation) } : {}),
    });
  }

  async rerun(): Promise<void> {
    const current = this.active();
    if (!current) return;
    this.assertCapability('hand.simulate');
    const simulation = simulateOpeningHands({
      cards: current.cards,
      samples: current.simulation.samples,
      handSize: current.simulation.handSize,
      starterIds: current.simulation.starterIds,
      seed: Date.now(),
      ...(current.protocol ? { method: 'adaptive' as const } : {}),
    });
    this.updateWorkspace(current.id, {
      simulation,
      ...(current.protocol ? { protocol: await this.refreshProtocol(current, simulation) } : {}),
    });
  }

  updatePresentation(patch: {
    columns?: 1 | 2 | 3;
    theme?: WorkspaceTheme;
    scale?: WorkspaceDefinition['scale'];
  }): void {
    this.updateActive(patch);
  }

  setPanelVisible(kind: PanelKind, visible: boolean): void {
    const w = this.active();
    if (!w) return;
    this.updateActive({ panels: w.panels.map((p) => (p.kind === kind ? { ...p, visible } : p)) });
  }

  movePanel(kind: PanelKind, delta: -1 | 1): void {
    const w = this.active();
    if (!w) return;
    const panels = w.panels.map((p) => ({ ...p }));
    const i = panels.findIndex((p) => p.kind === kind);
    const other = i + delta;
    if (i < 0 || other < 0 || other >= panels.length) return;
    [panels[i], panels[other]] = [panels[other]!, panels[i]!];
    this.updateActive({ panels });
  }

  renameActive(name: string): void {
    if (name.trim()) this.updateActive({ name: name.trim().slice(0, 100) });
  }

  setActive(id: string): void {
    if (this.workspaces().some((w) => w.id === id)) this.activeId.set(id);
  }

  deleteWorkspace(id: string): void {
    this.workspaces.update((all) => all.filter((w) => w.id !== id));
    if (this.activeId() === id) this.activeId.set(this.workspaces()[0]?.id ?? null);
    this.persist();
  }

  isStale(w: WorkspaceDefinition, currentDeck: Decklist | null): boolean {
    if (!currentDeck || currentDeck.id !== w.deckId) return false;
    return w.simulation.deckFingerprint !== deckFingerprint(mainDeckSnapshot(currentDeck.cards));
  }

  storeMatch(workspaceId: string, match: ProtocolMatch): void {
    this.assertCapability('duel.local');
    const workspace = this.workspaces().find((w) => w.id === workspaceId);
    if (!workspace?.protocol) return;
    const matches = [
      match,
      ...workspace.protocol.matches.filter(
        (r) =>
          r.opponentId !== match.opponentId ||
          r.cpuProfile !== match.cpuProfile ||
          r.seed !== match.seed ||
          (r.goalPolicy === true) !== (match.goalPolicy === true),
      ),
    ].slice(0, 5);
    this.updateWorkspace(workspaceId, { protocol: { ...workspace.protocol, matches } });
  }

  private async refreshProtocol(
    w: WorkspaceDefinition,
    simulation: WorkspaceDefinition['simulation'],
  ): Promise<ProtocolSnapshot> {
    const p = w.protocol!;
    const next = buildProtocol(p.deck, await this.protocolEngine.load(), {
      goalId: p.goalId,
      source: p.source,
      markers: simulation.starterIds,
      seed: simulation.seed,
      trials: simulation.samples,
      handSize: simulation.handSize,
    });
    this.learning.recordHands(next.deck, next.markers, next.report);
    return { ...next, matches: p.matches };
  }

  private updateActive(changes: Partial<WorkspaceDefinition>): void {
    const current = this.active();
    if (!current) return;
    this.updateWorkspace(current.id, changes);
  }

  private updateWorkspace(id: string, changes: Partial<WorkspaceDefinition>): void {
    this.workspaces.update((all) =>
      all.map((w) =>
        w.id === id
          ? { ...w, ...changes, revision: w.revision + 1, updatedAt: new Date().toISOString() }
          : w,
      ),
    );
    this.persist();
  }

  private assertCapability(id: (typeof CAPABILITIES)[number]['id']): void {
    if (!CAPABILITIES.some((cap) => cap.id === id))
      throw new Error(`Capability non autorizzata: ${id}`);
  }

  private persist(): void {
    this.assertCapability('workspace.persist');
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(this.workspaces()));
      this.storageWarning.set('');
    } catch {
      this.storageWarning.set(
        'Memoria locale esaurita o non disponibile: queste modifiche potrebbero non essere conservate.',
      );
    }
  }
}
