import fs from 'node:fs';
import path from 'node:path';
import { createHash } from 'node:crypto';
import { fileURLToPath } from 'node:url';
import { Worker } from 'node:worker_threads';
import { engineCompatSource } from './engine-compat.mjs';
import { effectLabelSource } from './effect-labels.mjs';
import { strategyDecks } from './strategy-decks.fixture.mjs';
import { asset, read, validateJob, gameInfo, checkEngine, defaultEngine } from './common.mjs';

export const sha = (x) => createHash('sha256').update(x).digest('hex');
export const deckHash = (d) => sha(JSON.stringify([d.main, d.extra, d.side ?? []]));
export const parseYdk = (text) => {
  const d = { main: [], extra: [], side: [] };
  let section = null;
  for (const raw of text.replace(/^\uFEFF/, '').split(/\r?\n/)) {
    const line = raw.trim();
    if (line === '#main' || line === '#extra' || line === '!side') {
      section = line.slice(1);
      continue;
    }
    if (!line || line.startsWith('#')) continue;
    if (!section || !/^\d+$/.test(line)) throw Error('Invalid YDK line');
    d[section].push(Number(line));
  }
  return d;
};
const done = (r) => r && ['win', 'loss', 'draw'].includes(r.result);
const score = (r) => (r.result === 'win' ? 1 : r.result === 'draw' ? 0.5 : 0);
const rate = (a, b) => (b ? a / b : null);
export function compare(rows) {
  const valid = rows.filter((x) => done(x.baseline) && done(x.candidate));
  const outcomes = (arm) =>
    Object.fromEntries(
      ['win', 'loss', 'draw', 'failed', 'capped', 'missing'].map((k) => [
        k,
        rows.filter((r) => (r[arm]?.result ?? 'missing') === k).length,
      ]),
    );
  const b = outcomes('baseline'),
    c = outcomes('candidate');
  const rv = valid.map((r) => score(r.candidate) - score(r.baseline));
  // Cluster both seats of the same seed/matchup in bootstrap. No i.i.d. assumption between mirrored seats.
  const groups = new Map();
  for (const r of valid) {
    const k = r.matchup + '|' + r.seed;
    const a = groups.get(k) ?? [];
    a.push(score(r.candidate) - score(r.baseline));
    groups.set(k, a);
  }
  const clusters = [...groups.values()];
  let ci = null;
  if (clusters.length >= 2) {
    let z = 6419;
    const rand = () => (z = (Math.imul(z, 1664525) + 1013904223) >>> 0) / 4294967296;
    const draws = [];
    for (let i = 0; i < 2000; i++) {
      let sum = 0,
        n = 0;
      for (let j = 0; j < clusters.length; j++) {
        let g = clusters[Math.floor(rand() * clusters.length)];
        sum += g.reduce((a, b) => a + b, 0);
        n += g.length;
      }
      draws.push(sum / n);
    }
    draws.sort((a, b) => a - b);
    ci = [draws[50], draws[1949]];
  }
  const rules = {};
  for (const r of rows)
    for (const [k, v] of Object.entries(r.candidate?.cpuRules?.tested ?? {}))
      rules[k] = (rules[k] ?? 0) + v;
  return {
    scheduled: rows.length,
    pairedComplete: valid.length,
    coverage: rate(valid.length, rows.length),
    baseline: b,
    candidate: c,
    baselineScore: rate(
      valid.reduce((s, r) => s + score(r.baseline), 0),
      valid.length,
    ),
    candidateScore: rate(
      valid.reduce((s, r) => s + score(r.candidate), 0),
      valid.length,
    ),
    delta: rate(
      rv.reduce((s, x) => s + x, 0),
      valid.length,
    ),
    clusterCount: groups.size,
    ci95: ci,
    better: rv.filter((x) => x > 0).length,
    worse: rv.filter((x) => x < 0).length,
    tied: rv.filter((x) => x === 0).length,
    rules,
  };
}
export function promotion(rows, unchanged) {
  const hold = rows.filter((r) => r.split === 'holdout'),
    h = compare(hold),
    cohorts = ['replay-deck', 'existing-deck'].map((key) => ({
      key,
      ...compare(hold.filter((r) => r.cohort === key)),
    }));
  const reasons = [];
  if (!unchanged) reasons.push('Simulation inputs changed during benchmark');
  if (hold.length < 100 || cohorts.some((x) => x.scheduled < 50 || x.pairedComplete < 45))
    reasons.push('Insufficient held-out pairs (minimum 50/cohort, 45 complete)');
  if ((h.coverage ?? 0) < 0.9 || cohorts.some((x) => (x.coverage ?? 0) < 0.9))
    reasons.push('Paired coverage below 90%');
  if (h.ci95 === null || h.ci95[0] <= 0)
    reasons.push('Held-out paired score improvement not distinguishable from noise');
  if (cohorts.some((x) => x.delta === null || x.delta < -0.02))
    reasons.push('Held-out cohort regression >2 percentage points');
  const strata = [...new Set(hold.map((r) => r.matchup))].map((k) =>
    compare(hold.filter((r) => r.matchup === k)),
  );
  if (strata.some((x) => x.pairedComplete < 8 || x.delta === null || x.delta < -0.1))
    reasons.push('Matchup regression >10pp or fewer than 8 completed pairs');
  if (
    h.candidate.failed > h.baseline.failed ||
    h.candidate.capped > h.baseline.capped ||
    h.candidate.missing ||
    h.baseline.missing
  )
    reasons.push('Increased failures/caps or missing games');
  if (!Object.values(h.rules).some((n) => n > 0))
    reasons.push('No candidate interventions in held-out cohort');
  return {
    status: reasons.length ? 'retain-experimental' : 'eligible-for-human-review',
    reasons,
    heldOut: h,
    cohorts,
  };
}
const corpus = [
  ['replay-deck', 'development', '38622', '86929'],
  ['replay-deck', 'development', '38622', '81727'],
  ['replay-deck', 'development', '38622', '83776'],
  ['replay-deck', 'development', '38622', '81731'],
  ['replay-deck', 'development', '38622', '86526'],
  ['replay-deck', 'holdout', '38622', '72771'],
  ['replay-deck', 'holdout', '38622', '72774'],
  ['replay-deck', 'holdout', '38622', '81741'],
  ['replay-deck', 'holdout', '38622', '51548'],
  ['replay-deck', 'holdout', '38622', '52670'],
  ['existing-deck', 'development', '86929', '81727'],
  ['existing-deck', 'development', '83776', '86526'],
  ['existing-deck', 'development', '81731', '86532'],
  ['existing-deck', 'development', '70769', '86936'],
  ['existing-deck', 'development', '70491', '83776'],
  ['existing-deck', 'holdout', '72774', '72771'],
  ['existing-deck', 'holdout', '81741', '51548'],
  ['existing-deck', 'holdout', '52670', '81754'],
  ['existing-deck', 'holdout', '86542', '80084'],
  ['existing-deck', 'holdout', '69080', '81750'],
];
// Every row is a pre-registered matchup; no dropping awkward decks after seeing outcomes.
export function makePlan({
  deck,
  profile = 'hat-v1',
  baseline = 'rogue-goat',
  pairsPerCohort = 100,
  seed = 64,
  split = 'both',
  localDeck = null,
  localDeckLabel = 'local-replay-deck',
  maxTurns = 80,
  maxDecisions = 5000,
}) {
  const pick = (id) => deck.find((d) => d.id === 'formatlibrary-' + id);
  const selected = corpus.filter((x) => split === 'both' || x[1] === split);
  const per = pairsPerCohort / (selected.length / 2);
  if (!Number.isInteger(per) || per < 2 || per % 2 || per > 100)
    throw Error('pairsPerCohort must allocate even 2..100 slots per matchup');
  const plan = selected.map(([cohort, phase, a, b], idx) => {
    const lookupA = pick(a),
      lookupB = pick(b),
      actual = cohort === 'replay-deck' && localDeck ? localDeck : lookupA;
    if (!actual || !lookupB) throw Error('Missing registered corpus deck ' + a + '/' + b);
    const id = cohort === 'replay-deck' && localDeck ? localDeckLabel : 'formatlibrary-' + a;
    const matchup = phase + ':' + id + '-vs-formatlibrary-' + b;
    const offset = corpus.findIndex(
      (x) => x[0] === cohort && x[1] === phase && x[2] === a && x[3] === b,
    );
    const job = validateJob({
      deck: actual,
      opponent: lookupB,
      seed: (seed + Math.imul(offset, 0x85ebca6b)) >>> 0,
      games: per,
      maxTurns,
      maxDecisions,
      opponentCpuProfile: 'rogue-goat',
      cpuProfile: baseline,
    });
    const candidate = validateJob({ ...job, cpuProfile: profile });
    return {
      cohort,
      split: phase,
      matchup,
      deckId: id,
      opponentId: lookupB.id,
      deckHash: deckHash(job.deck),
      opponentHash: deckHash(job.opponent),
      job,
      candidate,
    };
  });
  return plan;
}
export function runBatch(dir, job, ms = 120000) {
  return new Promise((resolve) => {
    let settled = false;
    const results = [];
    const worker = new Worker(new URL('./worker.mjs', import.meta.url), {
      workerData: {
        dir,
        job,
        labelSource: effectLabelSource(),
        compatSource: engineCompatSource(),
      },
      stdout: true,
      stderr: true,
    });
    worker.stdout.resume();
    worker.stderr.resume();
    let lastTimer;
    const batchTimer = setTimeout(() => finish('batch-timeout'), ms);
    const arm = () => {
      clearTimeout(lastTimer);
      lastTimer = setTimeout(() => finish('duel-timeout'), Math.min(30000, ms));
    };
    arm();
    async function finish(reason) {
      if (settled) return;
      settled = true;
      clearTimeout(batchTimer);
      clearTimeout(lastTimer);
      await worker.terminate().catch(() => {});
      while (results.length < job.games)
        results.push({
          ...gameInfo(job, results.length),
          result: 'missing',
          reason: reason ?? 'worker-ended',
        });
      resolve(results);
    }
    worker.on('message', (m) => {
      if (m.ready) arm();
      if (m.result) {
        results.push(m.result);
        arm();
      }
      if (m.fatal) finish('worker-fatal');
      if (m.done) finish();
    });
    worker.on('error', () => finish('worker-error'));
    worker.on('exit', () => finish('worker-exit'));
  });
}
const key = (r) => r.seed + '|' + r.testedSeat;
export function pairing(p, a, b) {
  const map = (arm) => {
    const m = new Map();
    for (const r of arm) {
      if (m.has(key(r))) throw Error('Duplicate seed/seat');
      m.set(key(r), r);
    }
    return m;
  };
  const am = map(a),
    bm = map(b);
  return Array.from({ length: p.job.games }, (_, i) => {
    const expected = gameInfo(p.job, i),
      k = key(expected);
    return {
      cohort: p.cohort,
      split: p.split,
      matchup: p.matchup,
      ...expected,
      baseline: am.get(k) ?? null,
      candidate: bm.get(k) ?? null,
    };
  });
}
export function reviewDivergence(a, b, expected) {
  const matches = (actual, ref) =>
    actual?.decisionTranscriptHash &&
    actual.decisionTranscriptHash === ref?.decisionTranscriptHash &&
    actual.result === ref.result;
  if (!matches(a, expected.baseline) || !matches(b, expected.candidate))
    return {
      verified: false,
      reason: 'Transcript or outcome differs from original; inspect runtime nondeterminism',
    };
  if (
    !a.trace?.frames?.length ||
    !b.trace?.frames?.length ||
    a.trace.captureError ||
    b.trace.captureError
  )
    return { verified: false, reason: 'Missing observation' };
  const B = new Map(b.trace.frames.map((f) => [f.decision, f]));
  let first = null;
  for (const f of a.trace.frames) {
    const g = B.get(f.decision);
    if (g && JSON.stringify(f) !== JSON.stringify(g)) {
      first = {
        decision: f.decision,
        baseline: { actor: f.actor, action: f.action, prompt: f.prompt, turn: f.turn },
        candidate: { actor: g.actor, action: g.action, prompt: g.prompt, turn: g.turn },
      };
      break;
    }
  }
  return {
    verified: true,
    firstObservedDifference: first,
    baselineResult: a.result,
    candidateResult: b.result,
    baselineOmittedFrames: a.trace.omittedFrames,
    candidateOmittedFrames: b.trace.omittedFrames,
    note: 'Observed frames only; not causal attribution, legal response comparison, or exact board restore',
  };
}
export function fingerprint(dir) {
  const h = createHash('sha256'),
    base = path.dirname(fileURLToPath(import.meta.url));
  h.update(engineCompatSource().fingerprint);
  const files = fs
    .readdirSync(base)
    .filter(
      (x) =>
        (x.endsWith('.mjs') && !/test|benchmark|\.fixture\./.test(x)) ||
        x.endsWith('profiles.json'),
    )
    .sort();
  for (const x of files) {
    h.update(x);
    h.update(fs.readFileSync(path.join(base, x)));
  }
  for (const p of [
    'deck-roulette/hat.json',
    'card-knowledge/roster.json',
    'card-knowledge/format-legality.json',
    'banlists/hat-2014-04.json',
    'card-knowledge/search-index.json',
  ]) {
    h.update(p);
    h.update(fs.readFileSync(asset(p)));
  }
  const spec = checkEngine(dir);
  for (const p of [
    'content.json',
    'engine-data.json',
    'scripts-0.json',
    'vendor/package/dist/index.js',
    ...Array.from({ length: 64 }, (_, i) => 'edopro-cards/' + i + '.json'),
    ...(spec.mode === 'bundled' ? [spec.duel, spec.shuffle] : ['duel.js', 'cpu-deck-model.js']),
  ]) {
    h.update(p);
    h.update(fs.readFileSync(path.join(dir, p)));
  }
  h.update(effectLabelSource().fingerprint);
  h.update(
    fs.readFileSync(path.join(base, '../../src/app/core/duel-lab/summon-index.generated.ts')),
  );
  h.update(
    fs.readFileSync(
      path.join(base, '../../src/app/core/duel-lab/native-recipe-index.generated.ts'),
    ),
  );
  return h.digest('hex');
}
export const compact = (r) =>
  r && {
    ...Object.fromEntries(
      Object.entries(r).filter(([k]) => k !== 'trace' && k !== 'openingIds' && k !== 'error'),
    ),
    ...(r.error
      ? {
          errorScripts: [...new Set(String(r.error).match(/c\d+\.lua/g) ?? [])],
          errorClass: /CHAININFO/i.test(r.error)
            ? 'CHAININFO'
            : /lua/i.test(r.error)
              ? 'Lua'
              : r.reason,
        }
      : {}),
  };
function md(report) {
  const p = (x) => (x == null ? '—' : (100 * x).toFixed(1) + '%');
  const lines = [
    '# HAT CPU paired benchmark',
    '',
    `Engine ${report.engineVersion}; ${report.baseline} → ${report.profile}. ${report.actualExecutions}/${report.plannedExecutions} executions. No automatic promotion.`,
    '',
    `Source cohort: ${report.sourceCohort}. CPU only, not a tournament win rate. Failed/capped/missing excluded from paired score; counted separately.`,
    '',
    '| Cohort / split | Complete / planned pairs | Baseline W/L/D/F/C/M | Candidate W/L/D/F/C/M | Paired score delta | 95% cluster bootstrap |',
    '|---|---:|---|---|---:|---:|',
  ];
  for (const [name, s] of Object.entries(report.summaries)) {
    const o = (x) =>
      ['win', 'loss', 'draw', 'failed', 'capped', 'missing'].map((k) => x[k]).join('/');
    lines.push(
      `| ${name} | ${s.pairedComplete}/${s.scheduled} | ${o(s.baseline)} | ${o(s.candidate)} | ${p(s.delta)} | ${s.ci95 ? s.ci95.map(p).join(' … ') : '—'} |`,
    );
  }
  lines.push(
    '',
    `**${report.promotion.status}**`,
    ...report.promotion.reasons.map((x) => '- ' + x),
    '',
    'Replay review (selected paired slots, deterministic transcript check):',
    ...report.reviews.map((x) => '- ' + JSON.stringify(x)),
    '',
    'Only pre-registered IDs/seed settings were used. No private replay archive, raw trace, or owner identifiers are embedded. Historical archive scenarios inspired the coverage only.',
  );
  return lines.join('\n') + '\n';
}
async function main() {
  const args = process.argv.slice(2),
    opt = (k, d) => {
      const i = args.indexOf(k);
      return i < 0 ? d : args[i + 1];
    };
  const dir = opt('--engine', process.env.ROGUE_DUEL_ENGINE || defaultEngine()),
    profile = opt('--profile', 'hat-v1'),
    baseline = opt('--baseline', 'rogue-goat');
  const replayPath = opt('--replay-deck', null),
    strategy = opt('--strategy', null);
  if (replayPath && strategy)
    throw Error('Choose a replay deck or a synthetic strategy fixture, not both');
  if (strategy && !strategyDecks[strategy]) throw Error('Unknown strategy fixture');
  const localDeck = replayPath
    ? parseYdk(fs.readFileSync(replayPath, 'utf8'))
    : strategy
      ? strategyDecks[strategy]
      : null;
  const split = opt('--split', 'both');
  if (!['both', 'development', 'holdout'].includes(split))
    throw Error('split must be both, development or holdout');
  const pairsPerCohort = Number(opt('--pairs-per-cohort', 100)),
    seed = Number(opt('--seed', 64)),
    maxWall = Number(opt('--max-wall-ms', 480000));
  if (!Number.isInteger(maxWall) || maxWall < 10000 || maxWall > 900000)
    throw Error('wall budget 10000..900000 ms');
  const plan = makePlan({
    deck: read(asset('deck-roulette/hat.json')).decks,
    profile,
    baseline,
    pairsPerCohort,
    seed,
    split,
    localDeck,
    localDeckLabel: strategy ? `synthetic-${strategy}` : undefined,
  });
  const signature = fingerprint(dir),
    benchmarkScriptSha = sha(fs.readFileSync(fileURLToPath(import.meta.url))),
    started = Date.now(),
    rows = [],
    reviews = [];
  for (const p of plan) {
    const remaining = maxWall - (Date.now() - started);
    if (remaining < 5000) {
      rows.push(...pairing(p, [], []));
      continue;
    }
    const [a, b] = await Promise.all([
      runBatch(dir, p.job, Math.min(remaining, 120000)),
      runBatch(dir, p.candidate, Math.min(remaining, 120000)),
    ]);
    rows.push(...pairing(p, a, b));
    console.error(
      p.matchup,
      compare(rows.filter((r) => r.matchup === p.matchup)).pairedComplete + '/' + p.job.games,
    );
  }
  if (args.includes('--review'))
    for (const cohort of ['replay-deck', 'existing-deck']) {
      const choices = rows.filter(
        (r) =>
          r.cohort === cohort && r.split === 'holdout' && done(r.baseline) && done(r.candidate),
      );
      const row =
        choices.find((r) => score(r.candidate) < score(r.baseline)) ??
        choices.find((r) => score(r.candidate) !== score(r.baseline)) ??
        choices.find(
          (r) => r.baseline.decisionTranscriptHash !== r.candidate.decisionTranscriptHash,
        );
      const p = row && plan.find((x) => x.matchup === row.matchup);
      if (!p || maxWall - (Date.now() - started) < 10000) continue;
      const remaining = maxWall - (Date.now() - started),
        replay = { seat: row.testedSeat };
      const [a, b] = await Promise.all([
        runBatch(
          dir,
          validateJob({ ...p.job, games: 1, seed: row.seed, replay }),
          Math.min(remaining, 60000),
        ),
        runBatch(
          dir,
          validateJob({ ...p.candidate, games: 1, seed: row.seed, replay }),
          Math.min(remaining, 60000),
        ),
      ]);
      reviews.push({
        matchup: row.matchup,
        seed: row.seed,
        seat: row.testedSeat,
        ...reviewDivergence(a[0], b[0], row),
      });
    }
  const unchanged =
      signature === fingerprint(dir) &&
      benchmarkScriptSha === sha(fs.readFileSync(fileURLToPath(import.meta.url))),
    summaries = { all: compare(rows) };
  for (const c of ['replay-deck', 'existing-deck'])
    for (const s of ['development', 'holdout'])
      summaries[c + '/' + s] = compare(rows.filter((r) => r.cohort === c && r.split === s));
  const report = {
    schema: 1,
    engineVersion: checkEngine(dir).version,
    node: process.version,
    signature,
    benchmarkScriptSha,
    labelFingerprint: effectLabelSource().fingerprint,
    unchanged,
    profile,
    baseline,
    seed,
    split,
    sourceCohort: replayPath
      ? 'local replay-deck YDK (hash only)'
      : strategy
        ? 'synthetic strategy fixture; NOT replay deck'
        : 'public Raccoon Turbo proxy; NOT replay deck',
    plannedExecutions: rows.length * 2,
    actualExecutions: rows.reduce(
      (n, r) =>
        n +
        Number(!!r.baseline && r.baseline.result !== 'missing') +
        Number(!!r.candidate && r.candidate.result !== 'missing'),
      0,
    ),
    durationMs: Date.now() - started,
    plan: plan.map(({ job, candidate, ...p }) => ({
      ...p,
      seed: job.seed,
      games: job.games,
      maxTurns: job.maxTurns,
      maxDecisions: job.maxDecisions,
    })),
    summaries,
    promotion: promotion(rows, unchanged),
    reviews,
    rows: rows.map((r) => ({
      ...r,
      baseline: compact(r.baseline),
      candidate: compact(r.candidate),
    })),
  };
  if (!replayPath && report.promotion.status === 'eligible-for-human-review') {
    report.promotion.status = 'retain-experimental';
    report.promotion.reasons.push('Proxy used; provide the replay-deck YDK for validation');
  }
  const prefix = opt('--out', null);
  if (prefix) {
    fs.writeFileSync(prefix + '.json', JSON.stringify(report, null, 2));
    fs.writeFileSync(prefix + '.md', md(report));
  } else console.log(md(report));
  if (!unchanged) process.exitCode = 2;
}
if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url))
  main().catch((e) => {
    console.error(e.message);
    process.exitCode = 1;
  });
