import fs from 'node:fs';
import path from 'node:path';
import { createHash } from 'node:crypto';
import { fileURLToPath } from 'node:url';
import { asset } from './common.mjs';

const dir = path.dirname(fileURLToPath(import.meta.url));
const root = path.resolve(dir, '../..');
const sha = () => createHash('sha256');
function hashFiles(files) {
  const h = sha();
  for (const [name, file] of files.sort(([a], [b]) => a.localeCompare(b))) {
    h.update(name);
    h.update('\0');
    h.update(fs.readFileSync(file));
    h.update('\0');
  }
  return h.digest('hex');
}
function listFiles(folder, include) {
  return fs
    .readdirSync(folder, { withFileTypes: true })
    .filter((x) => x.isFile() && include(x.name))
    .map((x) => x.name);
}
/** Only policy/runtime sources and deterministic legal/semantic inputs; never reads player saves or media. */
export function policyFingerprint() {
  const sources = listFiles(
    dir,
    (n) => /\.(mjs|json)$/.test(n) && !/(?:test|fixture)\./.test(n) && !n.startsWith('benchmark'),
  );
  const files = sources.map((n) => ['tools/rogue-duel/' + n, path.join(dir, n)]);
  const core = path.join(root, 'src/app/core/duel-lab');
  for (const n of listFiles(core, (n) =>
    /^(?:summon-index|native-recipe-index)\.generated\.ts$/.test(n),
  ))
    files.push(['core/' + n, path.join(core, n)]);
  for (const n of [
    'card-knowledge/search-index.json',
    'card-knowledge/roster.json',
    'card-knowledge/format-legality.json',
    'card-knowledge/hat-permanent-names.json',
    'banlists/hat-2014-04.json',
  ])
    files.push(['asset/' + n, asset(n)]);
  return hashFiles(files);
}
export function engineFingerprint(engineDir) {
  const files = [];
  for (const name of [
    'content.json',
    'scripts-0.json',
    'engine-data.json',
    ...listFiles(engineDir, (n) => /\.js$/.test(n)),
  ])
    files.push(['runtime/' + name, path.join(engineDir, name)]);
  for (let i = 0; i < 64; i++)
    files.push(['edopro-cards/' + i + '.json', path.join(engineDir, 'edopro-cards', i + '.json')]);
  const vendor = path.join(engineDir, 'vendor/package/dist');
  for (const name of listFiles(vendor, (n) => /\.(?:js|wasm)$/.test(n)))
    files.push(['vendor/' + name, path.join(vendor, name)]);
  return hashFiles(files);
}
export function simulationFingerprint(policy, engine, labels, compat) {
  return sha()
    .update(JSON.stringify([policy, engine, labels, compat]))
    .digest('hex');
}
