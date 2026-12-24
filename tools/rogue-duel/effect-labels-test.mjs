import assert from 'node:assert/strict';
import { DatabaseSync } from 'node:sqlite';
import { mkdtempSync, rmSync } from 'node:fs';
import path from 'node:path';
import os from 'node:os';
import { effectLabelSource, readEffectLabels, enrichFallbackCards } from './effect-labels.mjs';

const tmp = mkdtempSync(path.join(os.tmpdir(), 'ygocc-effect-labels-'));
try {
  const file = path.join(tmp, 'cards.cdb'),
    db = new DatabaseSync(file);
  db.exec(
    'CREATE TABLE texts(id INTEGER PRIMARY KEY,name TEXT,' +
      Array.from({ length: 16 }, (_, i) => 'str' + (i + 1) + ' TEXT').join(',') +
      ')',
  );
  db.prepare('INSERT INTO texts(id,name,str1,str3) VALUES(?,?,?,?)').run(
    1,
    'Test Card',
    'First',
    'Third',
  );
  db.prepare('INSERT INTO texts(id,name,str1) VALUES(?,?,?)').run(2, 'Wrong Card', 'Incorrect');
  db.prepare('INSERT INTO texts(id,name,str1) VALUES(?,?,?)').run(
    3,
    'Existing',
    'Do not overwrite',
  );
  db.prepare('INSERT INTO texts(id,name,str1) VALUES(?,?,?)').run(4, 'No Script', 'No script');
  db.close();
  const source = effectLabelSource(file),
    records = readEffectLabels(source);
  assert.ok(source.available && /^[a-f0-9]{64}$/.test(source.fingerprint));
  assert.equal(records.get(1).strings.length, 16);
  assert.equal(records.get(1).strings[1], '');
  assert.equal(records.get(1).strings[2], 'Third');
  const cards = new Map([
    [1, { name: 'Test Card', strings: [], data: { type: 1 } }],
    [2, { name: 'Different', strings: [] }],
    [3, { name: 'Existing', strings: ['Original'] }],
    [4, { name: 'No Script', strings: [] }],
  ]);
  const stats = enrichFallbackCards(cards, new Set([1, 2, 3, 4, 5]), records, {
    'c1.lua': 'return 1',
    'c2.lua': 'return 1',
    'c3.lua': 'return 1',
  });
  assert.deepEqual(stats, {
    candidates: 5,
    matched: 3,
    labeledCards: 1,
    labels: 2,
    mismatchedNames: 1,
    missing: 1,
    withoutScripts: 1,
  });
  assert.equal(cards.get(1).strings[2], 'Third');
  assert.deepEqual(cards.get(1).data, { type: 1 });
  assert.deepEqual(cards.get(3).strings, ['Original']);
  assert.deepEqual(cards.get(2).strings, []);
  assert.deepEqual(cards.get(4).strings, []);
  assert.equal(effectLabelSource('off').available, false);
  const updated = new DatabaseSync(file);
  updated.prepare('UPDATE texts SET str1=? WHERE id=1').run('Changed');
  updated.close();
  assert.throws(() => readEffectLabels(source), /changed/);
  console.log(
    'PASS read-only label source, stable indexes, name and script validation, existing labels preserved, source fingerprint',
  );
} finally {
  assert.equal(path.dirname(path.resolve(tmp)), path.resolve(os.tmpdir()));
  rmSync(tmp, { recursive: true, force: true });
}

if (process.argv.includes('--real')) {
  const { loadRuntime } = await import('./runtime.mjs');
  const { defaultEngine } = await import('./common.mjs');
  const job = { deck: { main: [18511599], extra: [] }, opponent: { main: [53244294], extra: [] } };
  const a = await loadRuntime(defaultEngine(), job);
  const b = await loadRuntime(defaultEngine(), job, { effectLabels: true });
  assert.ok(b.labelStats && b.labelStats.labeledCards > 0, 'Local label database not available');
  const orig = await new a.MobileDuel([...a.cards.values()]).init([a.data, a.scripts]);
  const enriched = await new b.MobileDuel([...b.cards.values()]).init([b.data, b.scripts]);
  try {
    let decoded = 0,
      previousBlank = 0;
    for (const [id, c] of b.cards) {
      if (a.cards.get(id)?.strings?.some((s) => s.trim())) continue;
      for (let i = 0; i < c.strings?.length; i++) {
        if (!c.strings[i]?.trim()) continue;
        const code = (BigInt(id) << 20n) | BigInt(i);
        const old = orig.description(code),
          now = enriched.description(code);
        if (now === c.strings[i]) decoded++;
        if (!old && now) previousBlank++;
      }
    }
    assert.ok(decoded > 0 && previousBlank > 0);
    assert.ok(decoded <= b.labelStats.labels);
    console.log(
      'PASS real prompt decoder',
      JSON.stringify({ stats: b.labelStats, decoded, previousBlank }),
    );
  } finally {
    orig.destroy();
    enriched.destroy();
  }
}
