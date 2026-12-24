import fs from 'node:fs';
import {
  metadataSourceRows,
  labelMask,
  nameMatches,
  strings,
} from '../rogue-duel/card-metadata.mjs';
import { buildHatCatalog } from '../../src/app/core/duel-lab/deck-rules.ts';
const json = (p) =>
  JSON.parse(fs.readFileSync(new URL('../../src/assets/data/' + p, import.meta.url), 'utf8'));
const { catalog, datas, en, it, base, mod } = metadataSourceRows();
const hat = buildHatCatalog(
  [...catalog.values()],
  json('card-knowledge/roster.json').roster,
  json('banlists/hat-2014-04.json'),
  json('card-knowledge/format-legality.json'),
);
const scripts = json('effect-scripts/scripts.json').scripts;
const codes = (n) => {
  let b = BigInt.asUintN(64, n),
    a = [];
  while (b) {
    let v = Number(b & 0xffffn);
    if (v) a.push(v);
    b >>= 16n;
  }
  return a;
};
function md(row) {
  const type = Number(row.type),
    level = Number(BigInt.asUintN(32, row.level)),
    link = (type & 0x4000000) !== 0;
  return [
    Number(row.alias),
    Number(row.ot),
    type,
    Number(row.race),
    Number(row.attribute),
    level & 255,
    Number(row.atk),
    link ? null : Number(row.def),
    type & 0x1000000 ? (level >>> 24) & 255 : null,
    type & 0x1000000 ? (level >>> 16) & 255 : null,
    link ? Number(row.def) : null,
    codes(row.setcode),
    Number(BigInt.asUintN(32, row.category)),
  ];
}
function rd(row) {
  const r = row.data;
  if (!r || !Number.isSafeInteger(r.type)) return null;
  const t = r.type,
    link = (t & 0x4000000) !== 0;
  return [
    r.alias ?? 0,
    null,
    t,
    Number(r.race),
    r.attribute,
    r.level,
    r.attack,
    link ? null : r.defense,
    t & 0x1000000 ? r.lscale : null,
    t & 0x1000000 ? r.rscale : null,
    link ? r.link_marker : null,
    r.setcodes ?? [],
    null,
  ];
}
const scriptKeys = ['SetCode', 'SetType', 'SetProperty', 'SetCategory', 'SetRange'];
const restrictions = [
  'EnableReviveLimit',
  'EFFECT_SPSUMMON_CONDITION',
  'EFFECT_SPSUMMON_PROC',
  'EFFECT_SPSUMMON_PROC_G',
  'EFFECT_CANNOT_SUMMON',
  'EFFECT_CANNOT_SPECIAL_SUMMON',
  'EFFECT_CANNOT_MSET',
  'EFFECT_CANNOT_FLIP_SUMMON',
  'EFFECT_CANNOT_DISABLE_SPSUMMON',
  'EFFECT_SUMMON_PROC',
  'EFFECT_LIMIT_SUMMON_PROC',
];
const dictionary = [],
  dict = new Map();
const token = (t) => {
  if (!dict.has(t)) {
    dict.set(t, dictionary.length);
    dictionary.push(t);
  }
  return dict.get(t);
};
function luaFacts(id) {
  const script = scripts[id];
  if (script?.source !== 'manual' || !script.luaSource) return null;
  const source = script.luaSource.replace(/--\[\[[\s\S]*?\]\]/g, '').replace(/--[^\r\n]*/g, '');
  const out = new Set();
  for (const key of scriptKeys)
    for (const m of source.matchAll(new RegExp(':' + key + '\\s*\\(([^)\\r\\n]*)\\)', 'g')))
      for (const v of m[1].matchAll(/\b(?:EFFECT|EVENT|CATEGORY|LOCATION|TIMING)_[A-Z0-9_]+\b/g))
        out.add(key + ':' + v[0]);
  for (const k of restrictions)
    if (new RegExp('\\b' + k + '\\b').test(source)) out.add('RestrictionEvidence:' + k);
  if (/:SetCountLimit\(/.test(source)) out.add('RestrictionEvidence:SetCountLimit');
  return [...out].sort().map(token);
}
const entries = {},
  report = {
    catalog: catalog.size,
    hat: hat.size,
    matched: 0,
    matchedHat: 0,
    mdpro: 0,
    rogue: 0,
    mod: 0,
    hatMdpro: 0,
    hatRogue: 0,
    hatMod: 0,
    labelsEn: 0,
    labelsIt: 0,
    hatLabelsEn: 0,
    hatLabelsIt: 0,
    labelsRogue: 0,
    hatLabelsRogue: 0,
    labelsMod: 0,
    hatLabelsMod: 0,
    missing: 0,
    hatMissing: 0,
    conflicts: 0,
    scriptEvidence: 0,
    hatScriptEvidence: 0,
  };
for (const [id, c] of catalog) {
  const h = hat.has(id),
    a = datas.get(id),
    e = en.get(id),
    i = it.get(id),
    b = base.get(id),
    m = mod.get(id);
  const mdOK = !!a && !!e && nameMatches(id, e.name, c.name),
    bOK = !!b && nameMatches(id, b.name, c.name) && !!rd(b),
    mOK = !!m && nameMatches(id, m.name, c.name) && !!rd(m);
  const src = (mdOK ? 1 : 0) + (bOK ? 2 : 0) + (mOK ? 4 : 0),
    preferred = mdOK ? 1 : bOK ? 2 : mOK ? 4 : 0,
    data = mdOK ? md(a) : bOK ? rd(b) : mOK ? rd(m) : null;
  const marks = [
    mdOK ? labelMask(strings(e)) : 0,
    mdOK && i ? labelMask(strings(i)) : 0,
    bOK ? labelMask(b.strings) : 0,
    mOK ? labelMask(m.strings) : 0,
  ];
  const fieldDiff = (row) =>
    [2, 3, 4, 5, 6, 7, 8, 9, 10, 11].some(
      (k) =>
        JSON.stringify(k === 11 ? [...data[k]].sort((a, b) => a - b) : data[k]) !==
        JSON.stringify(k === 11 ? [...row[k]].sort((a, b) => a - b) : row[k]),
    );
  const dif = data && ((bOK && fieldDiff(rd(b))) || (mOK && fieldDiff(rd(m)))) ? 1 : 0;
  const lua = luaFacts(id);
  if (data || lua) entries[id] = [src, preferred, data, marks, dif, lua];
  if (data) {
    report.matched++;
    if (h) report.matchedHat++;
  } else {
    report.missing++;
    if (h) report.hatMissing++;
  }
  if (mdOK) {
    report.mdpro++;
    if (h) report.hatMdpro++;
  }
  if (bOK) {
    report.rogue++;
    if (h) report.hatRogue++;
  }
  if (mOK) {
    report.mod++;
    if (h) report.hatMod++;
  }
  for (const [j, key, hatKey] of [
    [0, 'labelsEn', 'hatLabelsEn'],
    [1, 'labelsIt', 'hatLabelsIt'],
    [2, 'labelsRogue', 'hatLabelsRogue'],
    [3, 'labelsMod', 'hatLabelsMod'],
  ])
    if (marks[j]) {
      report[key]++;
      if (h) report[hatKey]++;
    }
  if (dif) report.conflicts++;
  if (lua) {
    report.scriptEvidence++;
    if (h) report.hatScriptEvidence++;
  }
}
const asset = {
  version: 1,
  sources: ['MDPro4', 'YGORD', 'YGORD All-in-One'],
  coverage: report,
  dictionary,
  entries,
};
fs.writeFileSync(
  new URL('../../src/assets/data/card-knowledge/native-metadata.json', import.meta.url),
  JSON.stringify(asset),
);
console.log(JSON.stringify(report, null, 2));
