import { duelBridgeUrl } from '../../core/duel-lab/bridge-endpoint';
import { Injectable } from '@angular/core';
import type { LabDeck } from '../../core/duel-lab/deck-engine';
import type { ArchiveDuel, ArenaCommand, ArenaHint, ArenaState } from './protocollo.models';

export interface ArenaSetup {
  deck: LabDeck;
  opponent: LabDeck;
  seat: 0 | 1;
  seed: number;
  opening?: number[];
  cpuProfile: 'rogue-goat' | 'hat-v1';
  goalId?: number | null;
  goalPolicy?: boolean;
}
@Injectable({ providedIn: 'root' })
export class ProtocolloBridgeService {
  private readonly base = duelBridgeUrl();
  async health() {
    return this.request<{
      ok: boolean;
      arenaSupported: boolean;
      archiveSupported: boolean;
      engineVersion: string;
    }>('/health');
  }
  async start(setup: ArenaSetup) {
    return this.request<{ id: string; state: ArenaState }>('/arena/start', setup);
  }
  async command(id: string, command: ArenaCommand) {
    return this.request<{ state?: ArenaState; hint?: ArenaHint }>('/arena/command', {
      id,
      command,
    });
  }
  async branch(id: string, decisions: number) {
    return this.request<{ id: string; state: ArenaState; decisions: number }>('/arena/branch', {
      id,
      decisions,
    });
  }
  async close(id: string) {
    return this.request<{ closed: boolean }>('/arena/close', { id });
  }
  async archive(row: number) {
    return this.request<ArchiveDuel>('/archive/duel', { row });
  }
  private async request<T>(path: string, body?: unknown): Promise<T> {
    const response = await fetch(this.base + path, {
      method: body ? 'POST' : 'GET',
      credentials: 'omit',
      cache: 'no-store',
      headers: body ? { 'Content-Type': 'application/json' } : undefined,
      body: body ? JSON.stringify(body) : undefined,
      signal: AbortSignal.timeout(body ? 35000 : 6000),
    });
    const value = await response.json();
    if (!response.ok) throw Error(value.error ?? 'Local engine unavailable');
    return value as T;
  }
}
