import fs from 'node:fs';
import path from 'node:path';
import { createHash } from 'node:crypto';
import { DatabaseSync } from 'node:sqlite';

const DEFAULT_DB = String.raw`C:\Games\MDPro4\Data\locales\en-US\cards.cdb`;
const MAX_DB = 64 * 1024 * 1024;
const COLS = Array.from({ length: 16 }, (_, i) => 'str' + (i + 1));
const normalizedName = (s) =>
  String(s ?? '')
    .normalize('NFKC')
    .replace(/[’‘]/g, "'")
    .replace(/[‐‑–—]/g, '-')
    .replace(/\s+/g, ' ')
    .trim()
    .toLowerCase();

function fingerprint(file) {
  const stat = fs.statSync(file);
  if (!stat.isFile() || stat.size > MAX_DB)
    throw Error('Effect label database is not a supported file');
  // Do not read a live WAL database: use its stable on-disk read-only snapshot.
  if (fs.existsSync(file + '-wal') && fs.statSync(file + '-wal').size > 0)
    throw Error('Local effect label database has a pending WAL');
  return createHash('sha256').update(fs.readFileSync(file)).digest('hex');
}

/** Local configuration only. The HTTP API never accepts arbitrary database paths. */
export function effectLabelSource(config = process.env.YGOCC_MDPRO_LABEL_DB) {
  if (config === 'off') return { available: false, fingerprint: 'disabled', reason: 'disabled' };
  const file = config || (process.platform === 'win32' ? DEFAULT_DB : null);
  if (!file || !path.isAbsolute(file))
    return { available: false, fingerprint: 'unavailable', reason: 'unavailable' };
  try {
    return { available: true, file, fingerprint: fingerprint(file), reason: 'local-mdpro' };
  } catch {
    return { available: false, fingerprint: 'unavailable', reason: 'unavailable' };
  }
}

export function readEffectLabels(source) {
  if (!source?.available) return new Map();
  if (fingerprint(source.file) !== source.fingerprint)
    throw Error('Local effect label data changed; restart or repeat the batch');
  const db = new DatabaseSync(source.file, { readOnly: true });
  try {
    const rows = db.prepare('SELECT id,name,' + COLS.join(',') + ' FROM texts').all();
    const out = new Map(
      rows
        .filter((r) => Number.isSafeInteger(r.id) && r.id > 0)
        .map((r) => [
          r.id,
          {
            name: r.name,
            // All 16 positions are preserved: Stringid indices are not ordinal among nonempty labels.
            strings: COLS.map((k) => (typeof r[k] === 'string' && r[k].length <= 2048 ? r[k] : '')),
          },
        ]),
    );
    if (fingerprint(source.file) !== source.fingerprint)
      throw Error('Local effect label data changed during read');
    return out;
  } finally {
    db.close();
  }
}

/** Enrich only the fallback English metadata. Keep installed YGORD labels and numerical engine data intact. */
export function enrichFallbackCards(cards, fallbackIds, records, scripts) {
  const stats = {
    candidates: fallbackIds.size,
    matched: 0,
    labeledCards: 0,
    labels: 0,
    mismatchedNames: 0,
    missing: 0,
    withoutScripts: 0,
  };
  for (const id of fallbackIds) {
    const c = cards.get(id),
      r = records.get(id);
    if (!r) {
      stats.missing++;
      continue;
    }
    if (!c || normalizedName(c.name) !== normalizedName(r.name)) {
      stats.mismatchedNames++;
      continue;
    }
    stats.matched++;
    if (!scripts['c' + id + '.lua']) {
      stats.withoutScripts++;
      continue;
    }
    if (c.strings?.some((x) => typeof x === 'string' && x.trim())) continue;
    const valid = r.strings.filter((x) => x.trim()).length;
    if (!valid) continue;
    cards.set(id, { ...c, strings: [...r.strings] });
    stats.labeledCards++;
    stats.labels += valid;
  }
  return stats;
}
