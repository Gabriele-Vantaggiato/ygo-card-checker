import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { validatedCpuProfile } from './cpu-profiles.mjs';
export const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../..');
export const read = (file) => JSON.parse(fs.readFileSync(file, 'utf8').replace(/^\uFEFF/, ''));
export const asset = (name) => path.join(root, 'src/assets/data', name);
export const profile = 'HAT-MR2-experimental';
export const limitations = [
  'Contemporary EDOPro card scripts and errata, not a historically certified rules engine.',
  'Rogue Duelist CPU heuristics were developed for GOAT; the experimental HAT vertical adds focused rules and uses the original policy as fallback. Neither is a human tournament opponent.',
  'No relics or passives; local wrapper retains its utility scripts.',
  'Results measure this CPU policy only, not tournament win rate.',
];
export function defaultEngine() {
  const data = path.join(
      process.env.LOCALAPPDATA || '',
      'Programs',
      'Yu-Gi-Oh! Rogue Duelist',
      'Data',
    ),
    game = path.join(data, 'Game');
  let version = '0.2.66';
  try {
    const current = fs.readFileSync(path.join(data, 'last-version.txt'), 'utf8').trim();
    if (/^\d+\.\d+\.\d+$/.test(current)) version = current;
  } catch {}
  return path.join(game, version);
}
export function runtimeSpec(dir) {
  for (const f of [
    'content.json',
    'engine-data.json',
    'scripts-0.json',
    'edopro-cards/63.json',
    'vendor/package/dist/index.js',
  ])
    if (!fs.existsSync(path.join(dir, f)))
      throw new Error('Missing local Rogue Duelist runtime file: ' + f);
  let version = path.basename(dir);
  try {
    const build = read(path.join(dir, 'build.json'));
    if (/^\d+\.\d+\.\d+$/.test(build.version)) version = build.version;
  } catch {}
  if (
    fs.existsSync(path.join(dir, 'duel.js')) &&
    fs.existsSync(path.join(dir, 'cpu-deck-model.js'))
  )
    return { version, mode: 'legacy' };
  const files = fs
    .readdirSync(dir)
    .filter((n) => /^client-mod-deck-test-worker-[A-Za-z0-9_-]+\.js$/.test(n));
  if (files.length !== 1) throw Error('Unsupported Rogue Duelist runtime layout: ' + version);
  const source = fs.readFileSync(path.join(dir, files[0]), 'utf8');
  const duel = source.match(/import\{([^}]+)\}from["']\.\/(client-duel-[A-Za-z0-9_-]+\.js)["']/),
    shuffle = source.match(
      /import\{([^}]+)\}from["']\.\/(client-cpu-deck-model-[A-Za-z0-9_-]+\.js)["']/,
    );
  const alias = (m, name) =>
    m?.[1]
      .split(',')
      .map((x) => x.trim())
      .map((x) => x.match(/^([\w$]+)\s+as\s+([\w$]+)$/))
      .find((a) => a?.[2] === name)?.[1];
  const spec = {
    version,
    mode: 'bundled',
    duel: duel?.[2],
    shuffle: shuffle?.[2],
    duelInit: alias(duel, 'init_duel'),
    duelExport: alias(duel, 'MobileDuel'),
    shuffleInit: alias(shuffle, 'init_cpu_deck_model'),
    shuffleExport: alias(shuffle, 'shuffleCPUDeck'),
  };
  for (const k of ['duel', 'shuffle', 'duelInit', 'duelExport', 'shuffleInit', 'shuffleExport'])
    if (!spec[k]) throw Error('Unsupported bundled engine export: ' + k);
  return spec;
}
export function supportsFixedOpening(version) {
  return ['0.2.67', '0.2.68'].includes(version);
}
export function checkEngine(dir) {
  return runtimeSpec(dir);
}
let catalog;
export function getCatalog() {
  if (!catalog)
    catalog = {
      roster: read(asset('card-knowledge/roster.json')).roster,
      legality: read(asset('card-knowledge/format-legality.json')),
      ban: read(asset('banlists/hat-2014-04.json')),
      permanentNames: read(asset('card-knowledge/hat-permanent-names.json')),
    };
  return catalog;
}
const extraType = (t) => /Fusion|Synchro|XYZ|Xyz|Link/i.test(t);
export function validateJob(input) {
  const { roster, legality, ban, permanentNames } = getCatalog();
  function validateDeck(d, label) {
    if (
      !d ||
      !Array.isArray(d.main) ||
      !Array.isArray(d.extra) ||
      !(d.side === undefined || Array.isArray(d.side))
    )
      throw new Error(label + ': main/extra arrays required, optional side array');
    if (
      d.main.length < 40 ||
      d.main.length > 60 ||
      d.extra.length > 15 ||
      (d.side || []).length > 15
    )
      throw new Error(label + ': invalid Main/Extra/Side size (40–60/0–15/0–15)');
    const counts = new Map();
    for (const zone of ['main', 'extra', 'side'])
      for (const id of d[zone] || []) {
        if (
          !Number.isSafeInteger(id) ||
          id <= 0 ||
          !roster[id] ||
          !legality.playable[id]?.includes('hat') ||
          /Pendulum|Link|Skill Card|Token/i.test(roster[id]?.type ?? '') ||
          (roster[id]?.tcgDate &&
            (!/^\d{4}-\d{2}-\d{2}$/.test(roster[id].tcgDate) ||
              roster[id].tcgDate > '2014-07-13' ||
              roster[id].tcgDate < '2002-03-08'))
        )
          throw new Error(label + ': not in HAT roster: ' + id);
        const c = roster[id];
        if ((zone === 'main' && extraType(c.type)) || (zone === 'extra' && !extraType(c.type)))
          throw new Error(label + ': wrong deck zone: ' + c.name);
        const key = (permanentNames[id] ?? c.name).toLowerCase();
        const n = (counts.get(key) || 0) + 1;
        counts.set(key, n);
        const banStatus =
          ban.cards[id] || ban.nameIndex[c.name.toLowerCase().replace(/[^a-z0-9]/g, '')];
        const max = Math.min(
          legality.maxCopies[id]?.hat ?? 0,
          { Forbidden: 0, Limited: 1, 'Semi-Limited': 2 }[banStatus] ?? 3,
          { Forbidden: 0, Limited: 1, 'Semi-Limited': 2 }[
            ban.nameIndex[key.replace(/[^a-z0-9]/g, '')]
          ] ?? 3,
        );
        if (n > max)
          throw new Error(label + ': exceeds HAT copy limit: ' + c.name + ' (' + max + ')');
      }
    return { main: [...d.main], extra: [...d.extra], side: [...(d.side || [])] };
  }
  if (!input || typeof input !== 'object') throw new Error('JSON job object required');
  const bounded = (x, min, max, name, def) => {
    x = x ?? def;
    if (!Number.isInteger(x) || x < min || x > max)
      throw new Error(name + ' must be an integer ' + min + '..' + max);
    return x;
  };
  const validatedDeck = validateDeck(input.deck, 'deck'),
    validatedOpponent = validateDeck(input.opponent, 'opponent');
  let training = null;
  if (input.training !== undefined && input.training !== null) {
    const t = input.training;
    if (
      typeof t !== 'object' ||
      Array.isArray(t) ||
      ![0, 1].includes(t.seat) ||
      !Array.isArray(t.opening) ||
      t.opening.length !== (t.seat === 0 ? 6 : 5)
    )
      throw Error('Training requires seat 0 with 6 cards or seat 1 with 5 cards');
    const rest = [...validatedDeck.main];
    for (const id of t.opening) {
      if (!Number.isSafeInteger(id) || !rest.includes(id))
        throw Error('Training opening exceeds physical copies in Main: ' + id);
      rest.splice(rest.indexOf(id), 1);
    }
    if (input.games !== undefined && input.games !== 1)
      throw Error('Training requires exactly one duel');
    training = { seat: t.seat, opening: [...t.opening] };
  }
  let replay = null;
  if (input.replay !== undefined && input.replay !== null) {
    const r = input.replay;
    if (
      !r ||
      typeof r !== 'object' ||
      Array.isArray(r) ||
      ![0, 1].includes(r.seat) ||
      Object.keys(r).some((k) => k !== 'seat')
    )
      throw Error('Replay requires seat 0 or 1');
    if (input.games !== undefined && input.games !== 1)
      throw Error('Replay requires exactly one duel');
    if (training) throw Error('Batch replay cannot replay a fixed training opening');
    replay = { seat: r.seat };
  }
  const target = input.goalId ?? null;
  if (
    target !== null &&
    (!Number.isSafeInteger(target) ||
      !roster[target] ||
      (!input.deck?.extra?.includes(target) && !input.deck?.main?.includes(target)))
  )
    throw Error('Goal must be a card in the tested deck');
  return {
    cpuProfile: validatedCpuProfile(input.cpuProfile),
    opponentCpuProfile: validatedCpuProfile(input.opponentCpuProfile, 'opponentCpuProfile'),
    goalId: target,
    goalPolicy: input.goalPolicy === true && target !== null,
    training,
    replay,
    deck: validatedDeck,
    opponent: validatedOpponent,
    games: training || replay ? 1 : bounded(input.games, 1, 100, 'games', 10),
    seed: bounded(input.seed, 0, 4294967295, 'seed', 42),
    maxTurns: bounded(input.maxTurns, 1, 200, 'maxTurns', 80),
    maxDecisions: bounded(input.maxDecisions, 1, 20000, 'maxDecisions', 5000),
  };
}
export function gameInfo(job, index) {
  return {
    seed: (job.seed + Math.imul(Math.floor(index / 2), 0x9e3779b9)) >>> 0,
    testedSeat: job.replay?.seat ?? job.training?.seat ?? index % 2,
  };
}
export function summarize(job, results, status = 'complete') {
  const count = (k) => results.filter((r) => r.result === k).length;
  const wins = count('win'),
    losses = count('loss'),
    draws = count('draw'),
    capped = count('capped'),
    failed = count('failed'),
    played = wins + losses + draws;
  const goalReached = job.goalId
    ? results.filter((r) => ['win', 'loss', 'draw'].includes(r.result) && r.goalReached).length
    : null;
  return {
    status,
    profile,
    limitations,
    training: !!job.training,
    replay: !!job.replay,
    maxTurns: job.maxTurns,
    maxDecisions: job.maxDecisions,
    ...(job.training ? { trainingOpening: job.training.opening } : {}),
    cpuProfile: job.cpuProfile ?? 'rogue-goat',
    opponentCpuProfile: job.opponentCpuProfile ?? 'rogue-goat',
    cpuInterventions: results.reduce(
      (total, row) => ({
        tested: total.tested + (row.cpuInterventions?.tested ?? 0),
        opponent: total.opponent + (row.cpuInterventions?.opponent ?? 0),
      }),
      { tested: 0, opponent: 0 },
    ),
    goalId: job.goalId ?? null,
    goalPolicy: job.goalPolicy === true,
    goalReached,
    goalRate: !job.training && !job.replay && job.goalId && played ? goalReached / played : null,
    seed: job.seed,
    games: job.games,
    wins,
    losses,
    draws,
    capped,
    failed,
    played,
    winRate: !job.training && !job.replay && played ? wins / played : null,
    scoreRate: !job.training && !job.replay && played ? (wins + draws / 2) / played : null,
    averageTurns: played
      ? results
          .filter((r) => ['win', 'loss', 'draw'].includes(r.result))
          .reduce((a, r) => a + r.turns, 0) / played
      : null,
    results,
  };
}
export function csv(summary) {
  return (
    [
      'result,seed,testedSeat,turns,decisions,lp0,lp1,reason,error',
      ...summary.results.map((r) =>
        [
          r.result,
          r.seed,
          r.testedSeat,
          r.turns,
          r.decisions,
          ...(r.lp || ['', '']),
          r.reason,
          r.error || '',
        ]
          .map((v) => '"' + String(v ?? '').replaceAll('"', '""') + '"')
          .join(','),
      ),
    ].join('\n') + '\n'
  );
}
