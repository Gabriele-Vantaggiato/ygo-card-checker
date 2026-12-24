import fs from 'node:fs';
import { gunzipSync } from 'node:zlib';

const names = (values) => (values ?? []).filter((v) => typeof v === 'string').slice(0, 100);
const field = (values, enemy = false) =>
  (values ?? []).slice(0, 7).map((c) => {
    const hidden = enemy && !(Number(c[3]) & 5);
    return {
      name: hidden ? null : String(c[0]),
      attack: hidden ? null : Number(c[1]),
      defense: hidden ? null : Number(c[2]),
      position: Number(c[3]),
    };
  });
/** Only simulation player's own and opponent-public zones. Never return opponent hand or raw rows. */
export function safeScene(s) {
  return {
    turn: s.t,
    mode: s.mode,
    lp: s.lp,
    hand: names(s.hand),
    own: field(s.own),
    enemy: field(s.opp, true),
    spells: names((s.st ?? []).map((t) => t[0])),
    grave: names(s.gy),
    enemyGrave: names(s.theirGY),
    enemyHandCount: Number.isInteger(s.oppN) ? s.oppN : null,
    enemyBackCount: s.back?.length ?? 0,
    partial: !!s.partial,
    answer: String(s.next ?? '').slice(0, 300),
  };
}
export class ArchiveStore {
  constructor(file) {
    this.file = file;
    this.db = null;
    this.cache = null;
  }
  get available() {
    return !!this.file && fs.existsSync(this.file);
  }
  load() {
    if (!this.available) throw Error('Full simulation archive not configured');
    if (!this.db) this.db = JSON.parse(fs.readFileSync(this.file, 'utf8'));
    return this.db;
  }
  duel(row) {
    const db = this.load();
    if (!Number.isInteger(row) || row < 0 || row >= db.slim.length)
      throw Error('Invalid simulation duel');
    const op = db.slim[row][1];
    if (this.cache?.op !== op)
      this.cache = {
        op,
        rows: new Map(JSON.parse(gunzipSync(Buffer.from(db.boards[op], 'base64')))),
      };
    const scenes = this.cache.rows.get(row);
    if (!scenes) throw Error('Archived duel missing');
    return { row, opponent: db.opponents[op]?.name ?? 'Unknown', positions: scenes.map(safeScene) };
  }
}
