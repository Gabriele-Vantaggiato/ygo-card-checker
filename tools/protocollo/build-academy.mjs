import fs from 'node:fs';
import { gunzipSync } from 'node:zlib';
import path from 'node:path';
import { safeScene } from '../rogue-duel/archive-store.mjs';

export function buildAcademy(db, perOpponent = 16) {
  const kinds = ['opening', 'chain', 'recovery', 'battle'];
  const cards = {};
  const counts = Object.fromEntries(kinds.map((k) => [k, 0]));
  const drills = [];
  let positions = 0,
    partial = 0;
  const rows = new Set();
  for (const [op, packed] of Object.entries(db.boards)) {
    const samples = Object.fromEntries(kinds.map((k) => [k, []]));
    for (const [row, scenes] of JSON.parse(gunzipSync(Buffer.from(packed, 'base64')))) {
      if (rows.has(row) || db.slim[row]?.[1] !== +op) throw Error('Archive index mismatch');
      rows.add(row);
      for (const [scene, s] of scenes.entries()) {
        positions++;
        if (s.partial) partial++;
        if (s.partial || !s.next?.startsWith('P64')) continue;
        const eligible = [
          s.mode === 'main' && s.t <= 2 && !s.own?.length && s.hand?.length >= 5,
          s.mode === 'chain',
          s.mode === 'main' && s.t >= 3 && !s.own?.length && s.opp?.length && s.hand?.length,
          s.mode === 'battle' && s.own?.length,
        ];
        kinds.forEach((kind, i) => {
          if (eligible[i]) {
            counts[kind]++;
            samples[kind].push({
              row,
              scene,
              op: +op,
              kind,
              score:
                ((Math.imul((row + 1) ^ (scene + 1), 0x9e3779b9) >>> 0) ^
                  (Math.imul(scene + 1, 0x85ebca6b) >>> 0)) >>>
                0,
              s,
            });
          }
        });
      }
    }
    for (const kind of kinds)
      for (const { score, s, ...r } of samples[kind]
        .sort((a, b) => a.score - b.score || a.row - b.row || a.scene - b.scene)
        .slice(0, perOpponent))
        drills.push({ ...r, ...safeScene(s) });
  }
  if (rows.size !== db.slim.length || positions !== db.counts.reduce((a, b) => a + b, 0))
    throw Error('Archive totals mismatch');
  return {
    version: 1,
    duels: rows.size,
    positions,
    partial,
    counts,
    opponents: db.opponents.map((o) => o.name),
    deck: db.decks.v1,
    drills,
  };
}
if (process.argv[2]) {
  const db = JSON.parse(fs.readFileSync(process.argv[2], 'utf8'));
  const out = process.argv[3] ?? 'src/assets/data/protocollo/academy.json';
  const academy = buildAcademy(db);
  fs.mkdirSync(path.dirname(out), { recursive: true });
  fs.writeFileSync(out, JSON.stringify(academy));
  console.log(
    JSON.stringify({
      duels: academy.duels,
      positions: academy.positions,
      drills: academy.drills.length,
    }),
  );
}
