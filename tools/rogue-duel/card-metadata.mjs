import fs from 'node:fs';
import path from 'node:path';
import { inflateRawSync } from 'node:zlib';
import { DatabaseSync } from 'node:sqlite';
const ROOT = process.env.YGOCC_MDPRO_LOCALES || String.raw`C:\Games\MDPro4\Data\locales`;
const INSTALL =
  process.env.YGOCC_ROGUE_INSTALL ||
  path.join(
    process.env.LOCALAPPDATA || process.env.HOME || process.cwd(),
    'Programs',
    'Yu-Gi-Oh! Rogue Duelist',
    'Data',
  );
const MOD =
  process.env.YGOCC_ROGUE_MOD_ZIP ||
  path.join(
    process.env.USERPROFILE || process.env.HOME || process.cwd(),
    'Downloads',
    'Rogue_Duelist_All_In_One_3.0.19.zip',
  );
export const SITE_CATALOG = new URL(
  '../../src/assets/data/deck-builder/catalog.json',
  import.meta.url,
);
const MAX = 64 * 1024 * 1024,
  COLS = Array.from({ length: 16 }, (_, i) => 'str' + (i + 1));
const norm = (s) =>
  String(s ?? '')
    .normalize('NFKD')
    .replace(/\p{M}/gu, '')
    .replace(/Ω/gi, 'Omega')
    .replace(/β/gi, 'Beta')
    .replace(/[^a-z0-9]/gi, '')
    .toLowerCase();
export function nameMatches(id, a, b) {
  return (
    norm(a) === norm(b) ||
    ([35537860, 61032879].includes(id) &&
      norm(a).replace(/synchronized|synchro/, 'synch') ===
        norm(b).replace(/synchronized|synchro/, 'synch'))
  );
}
const site = () => new Map(JSON.parse(fs.readFileSync(SITE_CATALOG, 'utf8')).map((c) => [c.id, c]));
let siteCache;
const DB = (lang) => path.join(ROOT, lang === 'it' ? 'it-IT' : 'en-US', 'cards.cdb');
function openDb(lang) {
  const file = DB(lang);
  if (
    !fs.existsSync(file) ||
    fs.statSync(file).size > MAX ||
    (fs.existsSync(file + '-wal') && fs.statSync(file + '-wal').size > 0)
  )
    return null;
  return new DatabaseSync(file, { readOnly: true });
}
export function stringSlots(a) {
  return Array.from({ length: 16 }, (_, i) =>
    typeof a?.[i] === 'string' && a[i].length <= 2048 ? a[i] : '',
  );
}
export function labelMask(a) {
  return stringSlots(a).reduce((n, s, i) => n + (s.trim() ? 2 ** i : 0), 0);
}
// Read one exact JSON member from the ordinary ZIP index without extracting or running any mod code.
// Local path is fixed/configured by operator, never supplied by HTTP.
export function readZipMember(file, name, max = 16 * 1024 * 1024) {
  const fd = fs.openSync(file, 'r');
  try {
    const size = fs.fstatSync(fd).size,
      tail = Buffer.alloc(Math.min(size, 65557));
    fs.readSync(fd, tail, 0, tail.length, size - tail.length);
    let end = -1;
    for (let i = tail.length - 22; i >= 0; i--)
      if (
        tail.readUInt32LE(i) === 0x06054b50 &&
        i + 22 + tail.readUInt16LE(i + 20) === tail.length
      ) {
        end = i;
        break;
      }
    if (end < 0 || tail.readUInt16LE(end + 4) !== 0 || tail.readUInt16LE(end + 6) !== 0)
      throw Error('Unsupported ZIP archive');
    const length = tail.readUInt32LE(end + 12),
      offset = tail.readUInt32LE(end + 16);
    if (length > MAX || offset + length > size) throw Error('Invalid ZIP index');
    const cd = Buffer.alloc(length);
    fs.readSync(fd, cd, 0, length, offset);
    for (let i = 0; i + 46 <= length; ) {
      if (cd.readUInt32LE(i) !== 0x02014b50) throw Error('Invalid ZIP record');
      const flags = cd.readUInt16LE(i + 8),
        method = cd.readUInt16LE(i + 10),
        compressed = cd.readUInt32LE(i + 20),
        plain = cd.readUInt32LE(i + 24),
        n = cd.readUInt16LE(i + 28),
        x = cd.readUInt16LE(i + 30),
        c = cd.readUInt16LE(i + 32),
        local = cd.readUInt32LE(i + 42);
      if (i + 46 + n + x + c > length) throw Error('Truncated ZIP index');
      if (cd.toString('utf8', i + 46, i + 46 + n) === name) {
        if (flags & 1 || plain > max || compressed > max || local + 30 > size)
          throw Error('Unsupported ZIP member');
        const h = Buffer.alloc(30);
        fs.readSync(fd, h, 0, 30, local);
        if (h.readUInt32LE(0) !== 0x04034b50) throw Error('Invalid ZIP local member');
        const start = local + 30 + h.readUInt16LE(26) + h.readUInt16LE(28);
        if (start + compressed > size) throw Error('Truncated ZIP member');
        const b = Buffer.alloc(compressed);
        fs.readSync(fd, b, 0, compressed, start);
        const data =
          method === 0 ? b : method === 8 ? inflateRawSync(b, { maxOutputLength: max }) : null;
        if (!data || data.length !== plain) throw Error('Unsupported ZIP compression');
        return data.toString('utf8');
      }
      i += 46 + n + x + c;
    }
    return null;
  } finally {
    fs.closeSync(fd);
  }
}
export function readRogueCards() {
  let base = [],
    mod = [];
  try {
    const version = fs.readFileSync(path.join(INSTALL, 'last-version.txt'), 'utf8').trim();
    if (!/^\d+\.\d+\.\d+$/.test(version)) throw Error('Unsupported runtime version');
    const b = path.join(INSTALL, 'Game', version, 'content.json');
    if (fs.statSync(b).size <= MAX) base = JSON.parse(fs.readFileSync(b, 'utf8')).cards ?? [];
  } catch {}
  try {
    mod = JSON.parse(readZipMember(MOD, 'cards/cards.json')).add ?? [];
  } catch {}
  return { base: new Map(base.map((c) => [c.id, c])), mod: new Map(mod.map((c) => [c.id, c])) };
}
let rogueCache;
function localRecord(db, id) {
  return db?.prepare('SELECT id,name,' + COLS.join(',') + ' FROM texts WHERE id=?').get(id);
}
const strings = (r) => stringSlots(COLS.map((k) => r?.[k]));
export function getLocalCardMetadata(id, lang) {
  if (typeof id === 'string' && !/^\d{1,10}$/.test(id)) throw Error('Invalid card ID');
  id = Number(id);
  if (!Number.isSafeInteger(id) || id <= 0 || !['it', 'en'].includes(lang))
    throw Error('Invalid card metadata request');
  siteCache ??= site();
  const card = siteCache.get(id);
  if (!card) throw Error('Card ID outside the site catalog');
  let en, it;
  try {
    en = openDb('en');
    const r = localRecord(en, id);
    if (r && nameMatches(id, r.name, card.name)) {
      if (lang === 'it') {
        it = openDb('it');
        const t = localRecord(it, id);
        if (t && labelMask(strings(t)))
          return { id, language: 'it', source: 'MDPro4', strings: strings(t), fallback: false };
      }
      if (labelMask(strings(r)))
        return {
          id,
          language: 'en',
          source: 'MDPro4',
          strings: strings(r),
          fallback: lang === 'it',
        };
    }
  } finally {
    en?.close();
    it?.close();
  }
  rogueCache ??= readRogueCards();
  for (const [key, map] of [
    ['YGORD', rogueCache.base],
    ['YGORD All-in-One', rogueCache.mod],
  ]) {
    const r = map.get(id);
    if (r && nameMatches(id, r.name, card.name) && labelMask(r.strings))
      return {
        id,
        language: 'en',
        source: key,
        strings: stringSlots(r.strings),
        fallback: lang === 'it',
      };
  }
  // Known local card with no labels is different from a missing data source.
  const b = rogueCache.base.get(id),
    m = rogueCache.mod.get(id);
  if (b && nameMatches(id, b.name, card.name))
    return {
      id,
      language: 'en',
      source: 'YGORD',
      strings: stringSlots([]),
      fallback: lang === 'it',
    };
  if (m && nameMatches(id, m.name, card.name))
    return {
      id,
      language: 'en',
      source: 'YGORD All-in-One',
      strings: stringSlots([]),
      fallback: lang === 'it',
    };
  try {
    const db = openDb('en');
    try {
      const r = localRecord(db, id);
      if (r && nameMatches(id, r.name, card.name))
        return {
          id,
          language: 'en',
          source: 'MDPro4',
          strings: stringSlots([]),
          fallback: lang === 'it',
        };
    } finally {
      db?.close();
    }
  } catch {}
  return null;
}
export function metadataSourceRows() {
  const dbEn = openDb('en'),
    dbIt = openDb('it');
  try {
    const en = dbEn?.prepare('SELECT * FROM datas');
    en?.setReadBigInts(true);
    const datas = new Map((en?.all() ?? []).map((row) => [Number(row.id), row]));
    const readText = (db) =>
      new Map(
        (db?.prepare('SELECT id,name,' + COLS.join(',') + ' FROM texts').all() ?? []).map((r) => [
          r.id,
          r,
        ]),
      );
    return { catalog: site(), datas, en: readText(dbEn), it: readText(dbIt), ...readRogueCards() };
  } finally {
    dbEn?.close();
    dbIt?.close();
  }
}
export { norm, strings };
