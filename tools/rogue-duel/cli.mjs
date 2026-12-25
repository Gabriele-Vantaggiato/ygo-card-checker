import { ArchiveStore } from './archive-store.mjs';
import { ArenaSessions } from './arena-sessions.mjs';
import { Worker } from 'node:worker_threads';
import {
  policyFingerprint,
  engineFingerprint,
  simulationFingerprint,
} from './simulation-fingerprint.mjs';
import { createServer } from 'node:http';
import fs from 'node:fs';
import path from 'node:path';
import {
  read,
  profile,
  limitations,
  defaultEngine,
  checkEngine,
  supportsFixedOpening,
  validateJob,
  gameInfo,
  summarize,
  csv,
} from './common.mjs';
import { CPU_PROFILES } from './cpu-profiles.mjs';
import { engineCompatSource } from './engine-compat.mjs';
import { effectLabelSource } from './effect-labels.mjs';
const args = process.argv.slice(2),
  cmd = args.shift(),
  option = (k, d) => {
    const i = args.indexOf(k);
    return i < 0 ? d : args[i + 1];
  };
const dir = option('--engine', process.env.ROGUE_DUEL_ENGINE || defaultEngine());
const policySignature = policyFingerprint();
function fingerprintFor(source, compat = engineCompatSource()) {
  if (policyFingerprint() !== policySignature)
    throw Error('Local bridge code changed. Restart the bridge before running a new simulation.');
  return simulationFingerprint(
    policySignature,
    engineFingerprint(dir),
    source.fingerprint,
    compat.fingerprint,
  );
}
function run(job) {
  const engineVersion = checkEngine(dir).version;
  const labelSource = effectLabelSource();
  const compatSource = engineCompatSource();
  const simulationSignature = fingerprintFor(labelSource, compatSource);
  let labelStats = null,
    compatStats = null;
  return new Promise((resolve) => {
    const results = [];
    let settled = false,
      lastTimer,
      batchTimer;
    const worker = new Worker(new URL('./worker.mjs', import.meta.url), {
      workerData: { dir, job, labelSource, compatSource },
    });
    function finish(reason) {
      if (settled) return;
      settled = true;
      clearTimeout(lastTimer);
      clearTimeout(batchTimer);
      worker.terminate();
      if (reason)
        while (results.length < job.games)
          results.push({
            ...gameInfo(job, results.length),
            result: 'failed',
            turns: 0,
            decisions: 0,
            lp: null,
            reason: 'worker-stopped',
            error: job.replay ? 'Replay worker stopped' : reason,
          });
      let unchanged = false;
      try {
        unchanged = fingerprintFor(effectLabelSource()) === simulationSignature;
      } catch {}
      if (!unchanged) {
        resolve({
          status: 'invalidated',
          error: 'Simulation inputs changed while the worker was running. Repeat the batch.',
        });
        return;
      }
      resolve({
        ...summarize(job, results, reason ? 'partial' : 'complete'),
        engineVersion,
        simulationSignature,
        effectLabels: { source: labelSource.reason, ...labelStats },
        engineCompat: compatStats,
      });
    }
    function timer() {
      clearTimeout(lastTimer);
      lastTimer = setTimeout(() => finish('per-duel worker timeout (30s)'), 30000);
    }
    timer();
    batchTimer = setTimeout(() => finish('batch timeout (180s)'), 180000);
    worker.on('message', (m) => {
      if (m.ready) {
        labelStats = m.labelStats;
        compatStats = m.compatStats;
        timer();
      }
      if (m.result) {
        results.push(m.result);
        timer();
      }
      if (m.fatal) finish(m.fatal);
      if (m.done) finish();
    });
    worker.on('error', (e) => finish(String(e.message)));
    worker.on('exit', (code) => {
      if (!settled) finish('worker exited ' + code);
    });
  });
}
// Personal local icon library: allowlisted images only. No game assets are copied to the repository.
const ICONS = {
  level: new Set(['level-star.png']),
  'attribute-orbs': new Set(
    ['dark', 'light', 'earth', 'water', 'fire', 'wind', 'divine'].map((x) => x + '.png'),
  ),
  pixel: new Set(
    [
      'action-card-stack',
      'action-card',
      'action-monster',
      'action-level-up',
      'action-summon',
      'action-collection',
      'action-negate',
      'action-destroy',
      'action-chain',
      'action-battle',
      'action-attack',
      'type-effect',
      'type-normal',
      'type-spell',
      'type-trap',
      'type-xyz',
      'type-synchro',
      'type-fusion',
      'type-ritual',
      'symbol-spell',
      'symbol-trap',
    ].map((x) => x + '.png'),
  ),
  yugipedia: new Set(
    [
      'types-aqua',
      'types-beast',
      'types-beastwarrior',
      'types-creatorgod',
      'types-cyberse',
      'types-dinosaur',
      'types-divinebeast',
      'types-dragon',
      'types-fairy',
      'types-fiend',
      'types-fish',
      'types-illusion',
      'types-insect',
      'types-machine',
      'types-plant',
      'types-psychic',
      'types-pyro',
      'types-reptile',
      'types-rock',
      'types-seaserpent',
      'types-spellcaster',
      'types-thunder',
      'types-warrior',
      'types-wingedbeast',
      'types-wyrm',
      'types-zombie',
      'genres-type',
      'genres-search-deck',
      'genres-special-summon',
      'genres-cancel-out-effect',
      'genres-destroy-monster',
      'genres-destroy-spell-trap',
      'genres-recover-cards-from-graveyard',
      'genres-increase-draw',
      'genres-remove-card-from-play',
      'genres-return-card',
      'genres-attribute',
      'genres-fusion-material',
    ].map((x) => x + '.png'),
  ),
};
function localIcon(req, res) {
  const match = /^\/icons\/(attribute-orbs|pixel|yugipedia|level)\/([a-z0-9-]+\.png)$/.exec(
    req.url,
  );
  if (!match || !ICONS[match[1]]?.has(match[2])) {
    res.writeHead(404);
    res.end();
    return;
  }
  const file =
    match[1] === 'level'
      ? path.join(dir, 'assets', 'icons', match[2])
      : path.join(dir, 'assets', 'icons', match[1], match[2]);
  try {
    const b = fs.readFileSync(file);
    const png = b.subarray(0, 8).toString('hex') === '89504e470d0a1a0a',
      webp = b.subarray(0, 4).toString() === 'RIFF' && b.subarray(8, 12).toString() === 'WEBP';
    if (b.length > 128 * 1024 || (!png && !webp)) throw Error('invalid image');
    res.writeHead(200, {
      'Content-Type': png ? 'image/png' : 'image/webp',
      'Cache-Control': 'private, max-age=3600',
      'Content-Length': b.length,
      'X-Content-Type-Options': 'nosniff',
    });
    res.end(b);
  } catch {
    res.writeHead(404);
    res.end();
  }
}
function startServer() {
  const port = Number(option('--port', '4219'));
  if (!Number.isInteger(port) || port < 1024 || port > 65535) throw new Error('Invalid port');
  const origins = new Set([
    'https://ygo-card-checker.vercel.app',
    'http://localhost:4200',
    'http://localhost:4217',
    'http://127.0.0.1:4200',
    'http://127.0.0.1:4217',
  ]);
  const allowed = option('--origin');
  if (allowed) {
    const u = new URL(allowed);
    if (!['http:', 'https:'].includes(u.protocol) || u.origin !== allowed)
      throw new Error('Use an exact --origin');
    origins.add(allowed);
  }
  let busy = false;
  let metadataWindow = Date.now(),
    metadataRequests = 0;
  const arena = new ArenaSessions(dir);
  const archive = new ArchiveStore(option('--archive', process.env.PROTOCOLLO_ARCHIVE));
  const server = createServer(async (req, res) => {
    if (!['127.0.0.1:' + port, 'localhost:' + port].includes(req.headers.host)) {
      res.writeHead(403);
      res.end('Host denied');
      return;
    }
    const origin = req.headers.origin;
    const allowedOrigin = origin && origins.has(origin);
    if (origin && !allowedOrigin) {
      res.writeHead(403);
      res.end('Origin denied');
      return;
    }
    if (allowedOrigin) {
      res.setHeader('Access-Control-Allow-Origin', origin);
      res.setHeader('Vary', 'Origin');
      res.setHeader('Access-Control-Allow-Methods', 'GET,POST,OPTIONS');
      res.setHeader('Access-Control-Allow-Headers', 'Content-Type');
      if (req.headers['access-control-request-private-network'] === 'true')
        res.setHeader('Access-Control-Allow-Private-Network', 'true');
    }
    const send = (code, value) => {
      res.writeHead(code, { 'Content-Type': 'application/json', 'Cache-Control': 'no-store' });
      res.end(JSON.stringify(value));
    };
    if (req.method === 'OPTIONS') {
      if (!allowedOrigin) {
        send(403, { error: 'Origin required' });
        return;
      }
      res.writeHead(204);
      res.end();
      return;
    }
    if (req.method === 'GET' && req.url.startsWith('/icons/')) {
      localIcon(req, res);
      return;
    }
    if (
      req.method === 'GET' &&
      (req.url === '/card-metadata' || req.url.startsWith('/card-metadata?'))
    ) {
      if (req.url.length > 160) {
        send(400, { error: 'Invalid card metadata query' });
        return;
      }
      if (Date.now() - metadataWindow >= 60000) {
        metadataWindow = Date.now();
        metadataRequests = 0;
      }
      if (++metadataRequests > 180) {
        send(429, { error: 'Card metadata request limit reached' });
        return;
      }
      const query = new URL(req.url, 'http://127.0.0.1').searchParams;
      const id = query.get('id'),
        lang = query.get('lang');
      if (
        query.size !== 2 ||
        !id ||
        !/^\d{1,10}$/.test(id) ||
        Number(id) < 1 ||
        Number(id) > 0xffffffff ||
        !['en', 'it'].includes(lang)
      ) {
        send(400, { error: 'Use one numeric card id and en/it language' });
        return;
      }
      try {
        const { getLocalCardMetadata } = await import('./card-metadata.mjs');
        const result = await getLocalCardMetadata(Number(id), lang);
        if (!result) {
          send(404, { error: 'Card metadata unavailable locally' });
          return;
        }
        send(200, result);
      } catch {
        send(400, { error: 'Card metadata unavailable or unsupported ID' });
      }
      return;
    }
    if (req.method === 'GET' && req.url === '/health') {
      try {
        const spec = checkEngine(dir);
        const labelSource = effectLabelSource();
        const compat = engineCompatSource();
        send(200, {
          ok: true,
          engineVersion: spec.version,
          profile,
          cpuProfiles: CPU_PROFILES,
          archiveSupported: archive.available,
          arenaSupported: true,
          replaySupported: true,
          cardMetadataSupported: fs.existsSync(new URL('./card-metadata.mjs', import.meta.url)),
          simulationSignature: fingerprintFor(labelSource, compat),
          engineCompat: { chainEnabled: compat.enabled, redmdEnabled: compat.redmdEnabled },
          effectLabels: { available: labelSource.available, source: labelSource.reason },
          trainingSupported: supportsFixedOpening(spec.version),
          limitations,
        });
      } catch (e) {
        send(503, {
          ok: false,
          profile,
          cpuProfiles: CPU_PROFILES,
          trainingSupported: false,
          limitations,
          error: e.message,
        });
      }
      return;
    }
    if (req.method === 'POST' && (req.url.startsWith('/arena/') || req.url === '/archive/duel')) {
      try {
        if (!/^application\/json(?:;|$)/i.test(req.headers['content-type'] || '')) {
          send(415, { error: 'application/json required' });
          return;
        }
        let body = '',
          n = 0;
        for await (const chunk of req) {
          n += chunk.length;
          if (n > 32768) {
            send(413, { error: 'Payload too large' });
            return;
          }
          body += chunk;
        }
        const input = JSON.parse(body);
        if (req.url === '/archive/duel') {
          send(200, archive.duel(input.row));
          return;
        }
        if (req.url === '/arena/start') {
          send(200, await arena.start(input));
          return;
        }
        if (req.url === '/arena/command') {
          send(200, await arena.command(input.id, input.command));
          return;
        }
        if (req.url === '/arena/branch') {
          send(200, await arena.branch(input.id, input.decisions));
          return;
        }
        if (req.url === '/arena/close') {
          send(200, arena.close(input.id));
          return;
        }
        send(404, { error: 'Not found' });
      } catch (e) {
        send(400, { error: String(e.message).slice(0, 250) });
      }
      return;
    }
    if (req.method !== 'POST' || !['/simulate', '/replay'].includes(req.url)) {
      send(404, { error: 'Not found' });
      return;
    }
    if (!/^application\/json(?:;|$)/i.test(req.headers['content-type'] || '')) {
      send(415, { error: 'application/json required' });
      return;
    }
    if (busy) {
      send(429, { error: 'A simulation is already running' });
      return;
    }
    busy = true;
    try {
      let body = '',
        n = 0;
      for await (const chunk of req) {
        n += chunk.length;
        if (n > 32768) {
          send(413, { error: 'Payload too large' });
          return;
        }
        body += chunk;
      }
      let job;
      try {
        job = validateJob(JSON.parse(body));
        if ((req.url === '/replay') !== !!job.replay)
          throw Error('Replay mode is only available via /replay');
        checkEngine(dir);
      } catch (e) {
        send(400, { error: e.message });
        return;
      }
      send(200, await run(job));
    } catch (e) {
      send(500, { error: String(e.message || e) });
    } finally {
      busy = false;
    }
  });
  server.requestTimeout = 30000;
  server.listen(port, '127.0.0.1', () =>
    console.log('Rogue Duel Lab: http://127.0.0.1:' + port + ' (' + profile + ')'),
  );
}
try {
  if (cmd === 'serve') startServer();
  else if (cmd === 'simulate') {
    const input = option('--input');
    if (!input) throw new Error('Provide --input <JSON file>');
    checkEngine(dir);
    const summary = await run(validateJob(read(input)));
    const output = option('--output'),
      csvFile = option('--csv');
    if (output) fs.writeFileSync(output, JSON.stringify(summary, null, 2) + '\n');
    else console.log(JSON.stringify(summary, null, 2));
    if (csvFile) fs.writeFileSync(csvFile, csv(summary));
    if (summary.failed) process.exitCode = 2;
  } else {
    console.log(
      'node tools/rogue-duel/cli.mjs serve --port 4219\nnode tools/rogue-duel/cli.mjs simulate --input job.json [--output results.json] [--csv results.csv] [--engine path]',
    );
    process.exitCode = 1;
  }
} catch (e) {
  console.error(e.message);
  process.exitCode = 1;
}
