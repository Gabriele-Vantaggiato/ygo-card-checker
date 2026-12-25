import { Injectable, signal } from '@angular/core';
import type { LabDeck, HandReport } from './deck.models';
import {
  handLearning,
  mergeHandLearning,
  type HandLearning,
  batchLearning,
  mergeLearning,
  type LearningRow,
  observationValid,
} from './duel-learning';

const STORAGE = 'ygocc.duel-learning.v1';
const HANDS_STORAGE = 'ygocc.hand-learning.v1';
@Injectable({ providedIn: 'root' })
export class DuelLearningService {
  readonly rows = signal<LearningRow[]>(this.read());
  readonly persistent = signal(true);
  readonly hands = signal<HandLearning[]>(this.readHands());
  private readHands(): HandLearning[] {
    try {
      const x = JSON.parse(localStorage.getItem(HANDS_STORAGE) ?? '[]');
      return Array.isArray(x)
        ? x
            .slice(-80)
            .filter(
              (v) =>
                typeof v.deck === 'string' && Array.isArray(v.cards) && Number.isInteger(v.trials),
            )
        : [];
    } catch {
      return [];
    }
  }
  recordHands(deck: LabDeck, markers: readonly number[], report: HandReport | null) {
    const entry = handLearning(deck, markers, report);
    if (!entry) return;
    this.hands.set(mergeHandLearning(this.readHands(), entry));
    try {
      localStorage.setItem(HANDS_STORAGE, JSON.stringify(this.hands()));
    } catch {
      this.persistent.set(false);
    }
  }
  private read(): LearningRow[] {
    try {
      const value = JSON.parse(localStorage.getItem(STORAGE) ?? '[]');
      if (!Array.isArray(value)) return [];
      return value.slice(-1200).filter((r: LearningRow) => {
        try {
          const deck = JSON.parse(r.deck);
          return (
            Array.isArray(deck) &&
            Array.isArray(deck[0]) &&
            observationValid(r.learning, deck[0]) &&
            ['win', 'loss', 'draw'].includes(r.result) &&
            typeof r.signature === 'string' &&
            typeof r.profile === 'string'
          );
        } catch {
          return false;
        }
      });
    } catch {
      return [];
    }
  }
  record(deck: LabDeck, opponent: LabDeck, report: unknown) {
    const next = batchLearning(deck, opponent, report);
    if (!next.length) return;
    this.rows.set(mergeLearning(mergeLearning(this.read(), this.rows()), next));
    try {
      localStorage.setItem(STORAGE, JSON.stringify(this.rows()));
      this.persistent.set(true);
    } catch {
      this.persistent.set(false);
    }
  }
  clear() {
    this.rows.set([]);
    this.hands.set([]);
    try {
      localStorage.removeItem(STORAGE);
      localStorage.removeItem(HANDS_STORAGE);
    } catch {
      this.persistent.set(false);
    }
  }
}
