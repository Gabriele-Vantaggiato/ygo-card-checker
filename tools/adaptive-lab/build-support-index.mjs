import fs from 'node:fs';
import { buildHatCatalog } from '../../src/app/core/duel-lab/deck-rules.ts';
import {
  nameKey,
  SupportTrait as S,
  selectiveFilter,
} from '../../src/app/core/duel-lab/support-model.ts';
const json = (p) =>
  JSON.parse(fs.readFileSync(new URL('../../src/assets/data/' + p, import.meta.url)));
const catalog = buildHatCatalog(
  json('deck-builder/catalog.json'),
  json('card-knowledge/roster.json').roster,
  json('banlists/hat-2014-04.json'),
  json('card-knowledge/format-legality.json'),
  json('formats.json').find((x) => x.id === 'hat').cardPoolEndDate,
);
const textCards = new Map(json('card-knowledge/search-index.json').map((c) => [c.id, c]));
const graph = json('effect-scripts/hat-effect-graph.json').cards;
const scripts = json('effect-scripts/scripts.json').scripts;
const names = new Map([...catalog.values()].map((c) => [nameKey(c.name), c.id]));
const archetypes = new Set(
  [...catalog.values()].map((c) => nameKey(c.archetype ?? '')).filter(Boolean),
);
const normalizedNames = [...names.keys()].map((n) => ' ' + n + ' ');
const knownFamilies = new Map();
const isFamily = (f) => {
  if (!f || f.length < 2 || /\btokens?\b/.test(f)) return false;
  if (archetypes.has(f)) return true;
  if (!knownFamilies.has(f))
    knownFamilies.set(f, normalizedNames.filter((n) => n.includes(' ' + f + ' ')).length >= 2);
  return knownFamilies.get(f);
};
const unique = (a) => [...new Set(a)];
const raceKeys = unique(
  [...catalog.values()]
    .map((c) => nameKey(c.race ?? ''))
    .filter(
      (c) =>
        c &&
        c !== 'normal' &&
        c !== 'continuous' &&
        c !== 'counter' &&
        c !== 'equip' &&
        c !== 'field' &&
        c !== 'quick play' &&
        c !== 'ritual',
    ),
).sort((a, b) => b.length - a.length);
const mentionWords =
  /\b(?:target|add|search|summon|draw|return|destroy|send|discard|banish|tribute|control|have|equip|reveal|material|choose|shuffle|attach|detach|place|select|set|activate|flip|monsters?|cards?)\b/i;
const exclusion =
  /\b(?:except(?:\s+for)?|other\s+than|excluding|non[- ]|cannot(?:\s+be)?|must\s+not|does\s+not|is\s+not|are\s+not)\b[^;.:]*$/i;
const opponentOnly = /\b(?:your opponent(?:'s)?|opponent controls)\b/i;
function quoted(text, id, force = false) {
  const named = [],
    families = [];
  for (const m of text.matchAll(/"([^"\r\n]{1,100})"/g)) {
    const key = nameKey(m[1]),
      target = names.get(key),
      start = m.index ?? 0;
    if (target === id) continue;
    const earlier = text.slice(0, start);
    const local = earlier.slice(
      Math.max(earlier.lastIndexOf(':'), earlier.lastIndexOf(';'), earlier.lastIndexOf('.')) + 1,
    );
    // Exclusions and material/summon locks are not positive support.
    if (exclusion.test(local) || /\b(?:cannot|except)\s+(?:special\s+)?summon\b/i.test(local))
      continue;
    const after = text
      .slice(start + m[0].length)
      .split(/[;.:]/, 1)[0]
      .slice(0, 100);
    if (
      opponentOnly.test(local + ' ' + after) &&
      !/\b(?:your|you control)\b/i.test(local.replace(/your opponent(?:'s)?/gi, ''))
    )
      continue;
    if (!force && !mentionWords.test(local + ' ' + after)) continue;
    if (target) named.push(target);
    else if (isFamily(key) && !target) families.push(key);
  }
  return { named: unique(named), families: unique(families) };
}
function filterFor(phrase, zone, kind, id, min = 1) {
  const qu = quoted(phrase, id, true),
    nameLess = phrase.replace(/"[^"]+"/g, ' ');
  const normalized = ' ' + nameKey(nameLess) + ' ';
  const races = [];
  // Prefer longest race so Beast-Warrior doesn't also accidentally match Beast or Warrior.
  let remaining = normalized;
  for (const race of raceKeys)
    if (remaining.includes(' ' + race + ' ')) {
      races.push(race);
      remaining = remaining.replaceAll(' ' + race + ' ', ' ');
    }
  const attrs = ['dark', 'light', 'earth', 'water', 'fire', 'wind', 'divine'].filter((x) =>
    remaining.includes(' ' + x + ' '),
  );
  const level = /\bLevel\s+(\d{1,2})(?:\s+or\s+(lower|higher|less|more))?/i.exec(phrase);
  const categories = [];
  if (/\bmonsters?\b/i.test(nameLess)) categories.push('monster');
  if (/\bspells?\b/i.test(nameLess)) categories.push('spell');
  if (/\btraps?\b/i.test(nameLess)) categories.push('trap');
  const monsterKinds = [
    'normal',
    'fusion',
    'synchro',
    'xyz',
    'ritual',
    'spirit',
    'tuner',
    'union',
    'gemini',
    'toon',
    'flip',
  ].filter((k) => new RegExp('\\b' + k + '\\s+(?:Tuner\\s+)?Monster\\b', 'i').test(nameLess));
  const filter = {
    zone,
    kind,
    ...(min > 1 ? { min } : {}),
    ...(qu.named.length ? { named: qu.named } : {}),
    ...(qu.families.length ? { families: qu.families } : {}),
    ...(races.length ? { races } : {}),
    ...(attrs.length ? { attributes: attrs } : {}),
    ...(level && level[2] !== 'lower' && level[2] !== 'less' ? { levelMin: Number(level[1]) } : {}),
    ...(level && level[2] !== 'higher' && level[2] !== 'more'
      ? { levelMax: Number(level[1]) }
      : {}),
    ...(categories.length ? { categories } : {}),
    ...(monsterKinds.length ? { monsterKinds } : {}),
    ...(/\b(?:ATK|DEF|different names|whose|with the same|with a different)\b/i.test(phrase)
      ? { uncertain: true }
      : {}),
  };
  return filter;
}
function extract(c, description) {
  const clean = description.replace(/\s+/g, ' ').trim(),
    lastStop = clean.lastIndexOf('.');
  // The local index may append MDPro button labels after the final full
  // sentence. They are interface text, not additional card operations.
  const trailing = lastStop >= 0 ? clean.slice(lastStop + 1).trim() : '';
  const text =
    lastStop >= 0 && trailing.length > 0 && trailing.length <= 200 && !/[;:]/.test(trailing)
      ? clean.slice(0, lastStop + 1)
      : clean;
  const effects = graph[c.id]?.effects ?? [];
  const rawLua = scripts[c.id]?.source === 'manual' ? (scripts[c.id]?.luaSource ?? '') : '';
  const named = quoted(text, c.id),
    gates = [],
    sends = [],
    discards = [];
  const g = (phrase, zone, kind, min, suffix = '') => {
    const filter = filterFor(phrase, zone, kind, c.id, min);
    // A candidate's copy can also be the only legal target (unless expressly excluded).
    const excludedNamed = [],
      excludedFamilies = [];
    for (const m of suffix.matchAll(
      /\b(?:except(?: for)?|other than|excluding)\s+(?:a |an |any )?"([^"]{1,100})"/gi,
    )) {
      const key = nameKey(m[1]),
        target = names.get(key);
      if (target === c.id) filter.excludeSelf = true;
      else if (target) excludedNamed.push(target);
      else if (isFamily(key)) excludedFamilies.push(key);
    }
    if (excludedNamed.length) filter.excludedNamed = unique(excludedNamed);
    if (excludedFamilies.length) filter.excludedFamilies = unique(excludedFamilies);
    if (/\b(?:whose|that was|which was|with different|during this turn)\b/i.test(suffix))
      filter.uncertain = true;
    if (selectiveFilter(filter)) gates.push(filter);
  };
  // Specific resources in your own deck. A missing target prevents this particular
  // operation, but another independent effect might still work.
  for (const m of text.matchAll(
    /\b(?:add|search|Special Summon)\s+(\d+)\s+([^;:.]{1,150}?)\s+from\s+your\s+(Extra Deck|Deck|GY|Graveyard|hand)\b/gi,
  )) {
    const zone = /extra/i.test(m[3])
      ? 'extra'
      : /deck/i.test(m[3])
        ? 'deck'
        : /hand/i.test(m[3])
          ? 'hand'
          : 'grave';
    if (!/opponent/i.test(m[2]))
      g(
        m[2],
        zone,
        /^special summon/i.test(m[0]) ? 'summon' : 'search',
        Number(m[1]),
        text.slice(m.index + m[0].length).split(/[;.:]/, 1)[0],
      );
  }
  // Explicit cost selection in PSCT. Don't treat "discarded by effect" or a
  // general reason mention as a player's discard.
  for (const m of text.matchAll(
    /(?:^|[:.]\s*)(?:You can\s+)?(?:discard|banish|tribute|send)\s+(\d+)\s+([^;:.]{1,140});/gi,
  )) {
    const zone = /\bfrom your hand\b/i.test(m[2])
      ? 'hand'
      : /\bfrom your\s+(?:GY|Graveyard)\b/i.test(m[2])
        ? 'grave'
        : /you control|your (?:field|side of the field)/i.test(m[2])
          ? 'field'
          : 'hand';
    g(m[2], zone, 'cost', Number(m[1]));
  }
  for (const m of text.matchAll(
    /\btarget\s+(\d+)\s+([^;:.]{1,130}?)\s+(?:in|from)\s+your\s+(GY|Graveyard)\b([^;:.]{0,80});\s*(?:you can\s+)?(?:Special Summon|add|return)/gi,
  ))
    g(m[2], 'grave', 'revive', Number(m[1]));
  for (const m of text.matchAll(
    /\b(?:must control|if you control)\s+(?:a |an |1 )?([^;:.]{1,80}?\bmonster)\b/gi,
  ))
    g(m[1], 'field', 'condition', 1);
  // Clear summon-procedure resource requirements are conditional until the
  // actual zone state is known. Recognize distinct attribute costs separately.
  for (const m of text.matchAll(
    /\bby\s+(?:banishing|sending|discarding)\s+(\d+)\s+([^.;:]{1,110}?)\s+from\s+your\s+(GY|Graveyard|hand)\b/gi,
  )) {
    const zone = /hand/i.test(m[3]) ? 'hand' : 'grave';
    const halves = m[2].split(/\s+and\s+\d+\s+/i);
    if (
      halves.length === 2 &&
      /\b(?:DARK|LIGHT|EARTH|WATER|FIRE|WIND|DIVINE)\b/i.test(halves[0]) &&
      /\b(?:DARK|LIGHT|EARTH|WATER|FIRE|WIND|DIVINE)\b/i.test(halves[1])
    ) {
      g(halves[0] + ' monster', zone, 'cost', Number(m[1]));
      g(halves[1], zone, 'cost', 1);
    } else g(m[2], zone, 'cost', Number(m[1]));
  }
  for (const m of text.matchAll(
    /\btarget\s+(\d+)\s+([^;:.]{1,130}?)\s+you control\b[^;:.]{0,65};\s*(?:equip|it gains|that target gains|increase|double)/gi,
  ))
    g(m[2], 'field', 'condition', Number(m[1]));
  for (const m of text.matchAll(
    /\b(?:place|return|shuffle|banish|remove|send)\s+(\d+)\s+([^;:.]{1,130}?)\s+from\s+your\s+(?:GY|Graveyard)\b/gi,
  ))
    g(m[2], 'grave', 'cost', Number(m[1]), text.slice(m.index + m[0].length).split(/[;.:]/, 1)[0]);
  for (const m of text.matchAll(
    /\bsend\s+the same number of\s+([^;:.]{1,100}?)\s+from\s+your\s+Deck\s+to\s+the\s+(?:GY|Graveyard)\b/gi,
  ))
    g(m[1], 'deck', 'cost', 1);
  for (const m of text.matchAll(
    /\bif\s+(?:a |an |1 )?("[^"]+"\s+(?:monster|card|spell|trap))\s+was added from your Deck\b/gi,
  ))
    g(m[1], 'deck', 'condition', 1);
  for (const m of text.matchAll(
    /\bsend\s+(\d+)\s+([^;:.]{1,130}?)\s+from\s+your\s+Deck\s+to\s+the\s+(?:GY|Graveyard)\b/gi,
  )) {
    if (!/\btop\b/.test(m[2])) sends.push(filterFor(m[2], 'deck', 'send', c.id, Number(m[1])));
  }
  let traits = 0;
  const discardConsumer =
    effects.some((e) => e.condition?.requiresDiscardEffect) ||
    /\b(?:if|when) this card (?:is|was) discarded[^.;:]*\bby (?:a |an? opponent'?s )?card effect\b/i.test(
      text,
    );
  if (discardConsumer) traits |= S.discardConsumer;
  const cost =
    effects.some((e) => e.cost?.discard === 'cost') ||
    /(?:^|[:.]\s*)(?:You can\s+)?discard\s+\d+[^.;:]*;/i.test(text);
  if (cost) traits |= S.discardCost;
  // A discard provider is not a consumer; don't match past tense "discarded".
  const luaEffectDiscard = effects.some((e) => e.operation?.discard === 'effect');
  // Direction matters: Lua can discard another player's hand. Recognize
  // positive local selection/own discard patterns, not just REASON_DISCARD.
  const ownLua =
    /Duel\.DiscardHand\(\s*tp\s*,/.test(rawLua) ||
    /Duel\.GetFieldGroup\(\s*tp\s*,\s*LOCATION_HAND\s*,/.test(rawLua) ||
    /Duel\.SelectMatchingCard\(\s*tp\s*,[^\r\n]{1,110}?\btp\s*,\s*LOCATION_HAND\s*,/.test(rawLua);
  for (const m of text.matchAll(
    /\bdiscards?\s+(?:(?:up to\s+)?(\d+)|any number of|as many|the chosen|your entire|all)\s+([^,;:.]{0,120})/gi,
  )) {
    const earlier = text.slice(0, m.index),
      local = earlier.slice(
        Math.max(earlier.lastIndexOf(':'), earlier.lastIndexOf(';'), earlier.lastIndexOf('.')) + 1,
      );
    // Opponent subject or "they" is not our discard; an explicit "you" or
    // both players after the mention is a legitimate own-side operation.
    if (
      /(?:your opponent|\bopponent\b|they|opponent's hand)[^.;:]{0,75}\b(?:must|can|may)?\s*$/i.test(
        local,
      ) &&
      !/(?:\byou|both players|each player)\s+(?:can|must|may)?\s*$/i.test(local)
    )
      continue;
    if (/\b(?:was|is|were|be|been)\s*$/i.test(local)) continue;
    if (
      /\b(?:their|(?:your )?opponent'?s?)\s+hand\b/i.test(m[2]) &&
      !/\b(?:each|both) players?\b/i.test(local + ' ' + m[2])
    )
      continue;
    const after = text.slice((m.index ?? 0) + m[0].length);
    const looksCost = after.trimStart().startsWith(';');
    const selfSubject =
      /(?:\byou|both players|each player)\s+(?:can|must|may)?\s*$/i.test(local) ||
      /\b(?:your hand|from their hands|both players' hands)\b/i.test(m[2]);
    if (looksCost || (!luaEffectDiscard && (cost || !selfSubject)) || (!ownLua && !selfSubject))
      continue;
    // For a verified Lua operation a bare imperative ("then discard") is our
    // choice unless the subject was explicitly opponent-only.
    const phrase = m[2].replace(
      /\b(?:cards?|monsters?)\s+(?:from|to)\s+.*$/i,
      (v) => v.split(/\s+(?:from|to)\s+/i)[0],
    );
    discards.push(
      filterFor(phrase, 'hand', 'send', c.id, /\bup to\b/i.test(m[0]) ? 1 : Number(m[1] ?? 1)),
    );
  }
  if (discards.length) {
    traits |= S.discardEffect;
    if (
      /\b(?:coin|roll a die|otherwise you discard|your opponent does not have|your opponent's monster declares an attack)\b/i.test(
        text,
      )
    )
      traits |= S.constrainedDiscard;
    else if (
      /\bOnce per turn:\s*You can (?:discard\b|target\s+1\s+monster in your opponent's (?:GY|Graveyard)\s*;\s*discard)/i.test(
        text,
      )
    )
      traits |= S.reliableDiscard;
  }
  const graveConsumer =
    effects.some((e) => e.range.includes('LOCATION_GRAVE')) ||
    /\b(?:if|when) this card is sent (?:from your Deck |from the field )?to the (?:GY|Graveyard)[^.;:]*/i.test(
      text,
    ) ||
    /\bSpecial Summon this card\s*\(from your (?:GY|Graveyard)\)/i.test(text);
  if (graveConsumer) traits |= S.graveConsumer;
  const usableInGrave =
    effects.some((e) => e.range.includes('LOCATION_GRAVE')) ||
    /\bif this card is in (?:your|the) (?:GY|Graveyard)\b/i.test(text);
  const sentFromDeckOrAny =
    /\b(?:if|when) this card is sent (?:from your Deck )?to the (?:GY|Graveyard)\b/i.test(text);
  const wrongSource =
    /\b(?:in (?:your|the) (?:GY|Graveyard) because (?:it|this card) was destroyed by battle|sent from (?:the|your) field to the (?:GY|Graveyard)|sent from (?:the|your) hand to the (?:GY|Graveyard))\b/i.test(
      text,
    );
  if ((usableInGrave || sentFromDeckOrAny) && !wrongSource) traits |= S.deckGraveConsumer;
  if (sends.length) traits |= S.deckToGrave;
  if (/\bsend (?:the )?top \d+ cards? of your Deck to the (?:GY|Graveyard)\b/i.test(text))
    traits |= S.randomMill;
  if (
    /\b(?:if|while) you have no (?:other )?cards? in your hand|must have no cards? in your hand|if your hand is empty/i.test(
      text,
    )
  )
    traits |= S.emptyHand;
  if (/\bCannot be Normal Summoned(?:\/Set| or Set)?\b/i.test(text)) traits |= S.cannotNormal;
  if (/\bSpecial Summon this card\b/i.test(text)) traits |= S.selfSpecial;
  if (/\b(?:cannot|can only)\s+Special Summon\b/i.test(text)) traits |= S.summonRestriction;
  const uniqueGates = [...new Map(gates.map((g) => [JSON.stringify(g), g])).values()];
  const uniqueSends = [...new Map(sends.map((g) => [JSON.stringify(g), g])).values()];
  const uniqueDiscards = [...new Map(discards.map((g) => [JSON.stringify(g), g])).values()];
  return {
    ...(named.named.length ? { named: named.named } : {}),
    ...(named.families.length ? { families: named.families } : {}),
    ...(uniqueGates.length ? { gates: uniqueGates } : {}),
    ...(uniqueSends.length ? { sends: uniqueSends } : {}),
    ...(uniqueDiscards.length ? { discards: uniqueDiscards } : {}),
    ...(traits ? { traits } : {}),
  };
}
const out = {};
for (const [id, c] of catalog) {
  const row = textCards.get(id);
  if (!row?.desc) continue;
  const cue = extract(c, row.desc);
  if (Object.keys(cue).length) out[id] = cue;
}
const output =
  '// Generated from the local HAT catalog/search-index and registered LUA callbacks.\n// Do not edit by hand; run tools/adaptive-lab/build-support-index.mjs with tsx.\nimport type { SupportCue } from "./support-model";\nexport const SUPPORT_INDEX: Readonly<Record<number, SupportCue>> = ' +
  JSON.stringify(out) +
  ';\n';
fs.writeFileSync(
  new URL('../../src/app/core/duel-lab/support-index.generated.ts', import.meta.url),
  output,
);
console.log(
  'Support cues',
  Object.keys(out).length,
  'of',
  catalog.size,
  'cards; bytes',
  Buffer.byteLength(output),
);
