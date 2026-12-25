// Batch-only opt-in compatibility for verified installed Rogue Duelist 0.2.67 / 0.2.68.
import { createHash } from 'node:crypto';
import { getCatalog } from './common.mjs';
import path from 'node:path';
import { readZipMember } from './card-metadata.mjs';
export const ENGINE_COMPAT_ID = 'hat-batch-compat-v1';
const sha = (s) => createHash('sha256').update(s).digest('hex');
const EXPECTED = Object.freeze({
  'chain.lua': '03fb53d06a9077eaec1c9eaa6ee6f63a6bd82d6d9cd1a2d82648f5fa9ce281e6',
  'constant.lua': '40668e301018e943970134b371accec28d6d3db12b53b68a534fd54e9c8ea06f',
  'proc_workaround.lua': 'a591a567d43d9c8f347e006ef4ad2b0e6619904faeb6e3aa7e0e95169278aa77',
  'c23434538.lua': 'ff77e69f085ead924ee153dbec57c03f2bd73fb2dfe8a5e08ab077f41d0b68d0',
  localRedmd: '4b80f8bff91f319d19be490aaa7ac9cc33f86baca07f2bc8688d103eee72d414',
});
const TARGET = `local function get_all_triggering_properties(ch)
\tlocal t={}
\tfor _,prop in ipairs(CARD_PROPERTIES) do
\t\tlocal fn=Chain["GetTriggering"..prop]
\t\tif prop=="Code" or prop=="SetCard" then
\t\t\tt[prop]={fn(ch)}
\t\telse
\t\t\tt[prop]=fn(ch)
\t\tend
\tend
\treturn t
end`;
const PATCHED = `local function get_all_triggering_properties(ch)
\tlocal t={}
\tfor _,prop in ipairs(CARD_PROPERTIES) do
\t\t-- HAT batch compatibility only: deck validation excludes Pendulum/Link cards.
\t\t-- This core lacks CHAININFO_TRIGGERING_LSCALE. Omit that field, never manufacture a value.
\t\tif prop~="Scale" then
\t\t\tlocal fn=Chain["GetTriggering"..prop]
\t\t\tif prop=="Code" or prop=="SetCard" then
\t\t\t\tt[prop]={fn(ch)}
\t\t\telse
\t\t\t\tt[prop]=fn(ch)
\t\t\tend
\t\tend
\tend
\treturn t
end`;
function localRedmd() {
  try {
    return readZipMember(
      process.env.YGOCC_ROGUE_MOD_ZIP ||
        path.join(
          process.env.USERPROFILE || process.env.HOME || process.cwd(),
          'Downloads',
          'Rogue_Duelist_All_In_One_3.0.19.zip',
        ),
      'cards/scripts/c88264978.lua',
      16384,
    );
  } catch {
    return null;
  }
}
// CLI snapshots this once; pass the object to worker, but report only fingerprint/mode metadata.
export function engineCompatSource() {
  const enabled = process.env.YGOCC_HAT_ENGINE_COMPAT === 'on',
    redmdEnabled = process.env.YGOCC_HAT_REDMD_MODERN === 'on';
  const raw = redmdEnabled ? localRedmd() : null;
  const redmdSource = typeof raw === 'string' && sha(raw) === EXPECTED.localRedmd ? raw : null;
  const fingerprint = sha(
    JSON.stringify({
      id: ENGINE_COMPAT_ID,
      enabled,
      redmdEnabled,
      redmd: redmdEnabled
        ? redmdSource
          ? EXPECTED.localRedmd
          : 'unavailable-or-unverified'
        : 'off',
    }),
  );
  return { enabled, redmdEnabled, redmdSource, fingerprint };
}
export function applyEngineCompat({
  scripts,
  data,
  job,
  version,
  enabled = false,
  redmdEnabled = false,
  redmdSource,
}) {
  const stats = {
    id: enabled || redmdEnabled ? ENGINE_COMPAT_ID : 'off',
    chainEnabled: enabled,
    redmdEnabled,
    applied: [],
    skipped: [],
  };
  if (!enabled && !redmdEnabled) return { scripts, stats };
  if (!['0.2.67', '0.2.68'].includes(version)) {
    stats.skipped.push('Unsupported runtime version');
    return { scripts, stats };
  }
  const { roster } = getCatalog();
  const ids = [
    ...new Set([job.deck, job.opponent].flatMap((d) => [...d.main, ...d.extra, ...(d.side ?? [])])),
  ];
  // Do not assume format label alone; two Pendulum monsters exist in the HAT data.
  const unsupported = ids.some((id) => !roster[id] || /Pendulum|Link/i.test(roster[id].type));
  const matches = (k) => typeof scripts[k] === 'string' && sha(scripts[k]) === EXPECTED[k];
  const common = matches('constant.lua') && matches('proc_workaround.lua');
  let out = scripts;
  const replace = (k, v) => {
    if (out === scripts) out = { ...scripts };
    out[k] = v;
    stats.applied.push({ script: k, sha256: sha(v) });
  };
  if (enabled && ids.includes(23434538)) {
    if (unsupported)
      stats.skipped.push(
        'Chain compatibility blocked by Pendulum/Link/unknown cards in either deck',
      );
    else if (
      !common ||
      !matches('chain.lua') ||
      !matches('c23434538.lua') ||
      scripts['chain.lua'].split(TARGET).length !== 2
    )
      stats.skipped.push('Unverified chain/core script combination');
    else replace('chain.lua', scripts['chain.lua'].replace(TARGET, PATCHED));
  }
  if (redmdEnabled && version !== '0.2.67')
    stats.skipped.push('REDMD compatibility only verified for 0.2.67');
  if (redmdEnabled && version === '0.2.67' && ids.includes(88264978) && !scripts['c88264978.lua']) {
    // Restore only the known contemporary-errata exact local member; do not copy it to the repo.
    let source = redmdSource;
    if (source === undefined) source = localRedmd();
    if (
      !common ||
      !data?.[88264978] ||
      typeof source !== 'string' ||
      sha(source) !== EXPECTED.localRedmd
    )
      stats.skipped.push('Unverified or unavailable local REDMD source/core');
    else replace('c88264978.lua', source);
  }
  return { scripts: out, stats };
}
