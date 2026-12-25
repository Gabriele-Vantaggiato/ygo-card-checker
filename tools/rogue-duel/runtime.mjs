import fs from 'node:fs';
import path from 'node:path';
import { pathToFileURL } from 'node:url';
import { registerHooks } from 'node:module';
import { read, asset, checkEngine, gameInfo, supportsFixedOpening } from './common.mjs';
import { applyEngineCompat } from './engine-compat.mjs';
import { effectLabelSource, readEffectLabels, enrichFallbackCards } from './effect-labels.mjs';
export async function loadRuntime(dir, job, options = {}) {
  const spec = checkEngine(dir);
  if (job.training && !supportsFixedOpening(spec.version))
    throw Error('Fixed opening requires a verified Rogue Duelist runtime');
  let MobileDuel, shuffleCPUDeck;
  if (spec.mode === 'legacy') {
    ({ MobileDuel } = await import(pathToFileURL(path.join(dir, 'duel.js'))));
    ({ shuffleCPUDeck } = await import(pathToFileURL(path.join(dir, 'cpu-deck-model.js'))));
  } else {
    // 0.2.67 bundles modules under hashed filenames but the browser expects a virtual vendor path.
    // Scope the correction to the official installed runtime and that exact import; game files stay untouched.
    const runtimeRoot = pathToFileURL(path.resolve(dir) + path.sep).href;
    registerHooks({
      resolve(s, c, next) {
        if (c.parentURL?.startsWith(runtimeRoot) && s === '../../vendor/package/dist/index.js')
          return next(pathToFileURL(path.join(dir, 'vendor/package/dist/index.js')).href, c);
        return next(s, c);
      },
    });
    const dm = await import(pathToFileURL(path.join(dir, spec.duel)));
    await dm[spec.duelInit]();
    MobileDuel = dm[spec.duelExport];
    const sm = await import(pathToFileURL(path.join(dir, spec.shuffle)));
    await sm[spec.shuffleInit]();
    shuffleCPUDeck = sm[spec.shuffleExport];
    if (typeof MobileDuel !== 'function' || typeof shuffleCPUDeck !== 'function')
      throw Error('Invalid bundled runtime exports');
  }
  const api = await import(pathToFileURL(path.join(dir, 'vendor/package/dist/index.js')));
  const base = read(path.join(dir, 'content.json')),
    data = read(path.join(dir, 'engine-data.json')),
    scripts = read(path.join(dir, 'scripts-0.json'));
  for (let i = 0; i < 64; i++) {
    const b = read(path.join(dir, 'edopro-cards', i + '.json'));
    for (const [id, d] of Object.entries(b.d || {})) data[id] ??= d;
    for (const [id, s] of Object.entries(b.s || {})) scripts[id] ??= s;
  }
  const cards = new Map(base.cards.map((c) => [c.id, c]));
  const fallbackIds = new Set();
  const { roster } = read(asset('card-knowledge/roster.json'));
  for (const c of read(asset('card-knowledge/search-index.json'))) {
    if (!cards.has(c.id) && data[c.id] && roster[c.id]?.tcgDate <= '2014-07-13') {
      cards.set(c.id, { ...c, defense: c.def, data: data[c.id], strings: [] });
      fallbackIds.add(c.id);
    }
  }
  for (const id of [
    ...job.deck.main,
    ...job.deck.extra,
    ...job.opponent.main,
    ...job.opponent.extra,
  ])
    if (!cards.has(id) || !data[id]) throw new Error('Missing local runtime data for ' + id);

  // Interactive Arena does not opt into this experiment. Batch/replay callers do.
  const source = options.effectLabels ? (options.labelSource ?? effectLabelSource()) : null;
  const labelStats = source?.available
    ? enrichFallbackCards(cards, fallbackIds, readEffectLabels(source), scripts)
    : null;
  const compat = options.compatSource
    ? applyEngineCompat({ ...options.compatSource, scripts, data, job, version: spec.version })
    : { scripts, stats: null };
  return {
    MobileDuel,
    shuffleCPUDeck,
    api,
    data,
    scripts: compat.scripts,
    cards,
    labelStats,
    compatStats: compat.stats,
  };
}
