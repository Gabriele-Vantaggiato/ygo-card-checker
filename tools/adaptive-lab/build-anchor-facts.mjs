import fs from 'node:fs';
import { buildHatCatalog } from '../../src/app/core/duel-lab/deck-rules.ts';
const json = (p) =>
  JSON.parse(fs.readFileSync(new URL('../../src/assets/data/' + p, import.meta.url)));
const c = buildHatCatalog(
  json('deck-builder/catalog.json'),
  json('card-knowledge/roster.json').roster,
  json('banlists/hat-2014-04.json'),
  json('card-knowledge/format-legality.json'),
);
const meta = json('card-knowledge/native-metadata.json').entries,
  index = new Map(json('card-knowledge/search-index.json').map((x) => [x.id, x])),
  facts = {};
const races = [
  'Aqua',
  'Beast',
  'Beast-Warrior',
  'Cyberse',
  'Dinosaur',
  'Divine-Beast',
  'Dragon',
  'Fairy',
  'Fiend',
  'Fish',
  'Illusion',
  'Insect',
  'Machine',
  'Plant',
  'Psychic',
  'Pyro',
  'Reptile',
  'Rock',
  'Sea Serpent',
  'Spellcaster',
  'Thunder',
  'Warrior',
  'Winged Beast',
  'Wyrm',
  'Zombie',
];
const attrs = ['EARTH', 'WATER', 'FIRE', 'WIND', 'LIGHT', 'DARK', 'DIVINE'];
for (const [id, card] of c) {
  const row = meta[id]?.[2],
    d = index.get(id)?.desc ?? '',
    mentionsRace = races.filter((r) =>
      new RegExp('\\b' + r + '(?:-Type)? monsters?\\b', 'i').test(d),
    ),
    mentionsAttr = attrs.filter((a) => new RegExp('\\b' + a + ' monsters?\\b', 'i').test(d));
  const level = [
    ...d.matchAll(/\bLevel (\d{1,2})(?: or (higher|lower))? (?:[\w-]+ )?monsters?\b/gi),
  ].map((m) => [Number(m[1]), m[2] ?? 'exact']);
  const normal = /\bNormal Monsters?\b/i.test(d),
    tuner = /\bTuner Monsters?\b/i.test(d),
    atk = [...d.matchAll(/\b(?:with )?(\d{1,4}) or (less|more) ATK\b/gi)].map((m) => [
      Number(m[1]),
      m[2],
    ]);
  const patterns = [
    /attacks?|battle phase|battle damage/i,
    /\bnegat(?:e|es|ed|ion)\b/i,
    /\b(?:ATK|DEF)\b/i,
    /\b(?:destroy|banish|remove from play)\b/i,
    /\bdraw\b/i,
    /inflict.{0,70}damage.{0,20}(?:opponent|each player|both players)/i,
    /(?:gain|increase|recover).{0,55}(?:LP|Life Points)/i,
    /return.{0,55}(?:hand|Deck)/i,
    /Spell(?:\/Trap)? Cards?|Trap Cards?/i,
    /Special Summon/i,
    /\bTribut(?:e|es|ing)\b/i,
    /\bdiscard\b/i,
    /Graveyard|\bGY\b/i,
    /\bequip\b/i,
    /\bTokens?\b/i,
    /\bcontrol\b/i,
    /\b(?:target|select)\b/i,
    /\b(?:look|see|reveal|declare|excavate)\b/i,
    /\b(?:shuffle|send|mill)\b/i,
    /\b(?:position|Defense Position|Attack Position)\b/i,
    /\b(?:phase|turn)\b/i,
    /\bLP\b|Life Points/i,
  ];
  const behavior = patterns.reduce((n, re, i) => n + (re.test(d) ? 2 ** i : 0), 0),
    quoted = [...d.matchAll(/"([^"\r\n]+)"/g)].map((m) => m[1]);
  const quotedNamed = quoted.flatMap((name) =>
    [...c.values()]
      .filter((x) => x.id !== id && x.name.toLowerCase() === name.toLowerCase())
      .map((x) => x.id),
  );
  const ritual =
    card.type === 'Spell Card' && card.race === 'Ritual'
      ? quotedNamed.filter((id) => /Ritual/i.test(c.get(id)?.type ?? ''))
      : [];
  const restrictedFusion = Number(
    /(?:cannot be Fusion Summoned|must (?:first )?be Special Summoned|must be Special Summoned by|only (?:be )?Special Summoned by)/i.test(
      d,
    ),
  );
  // Named quotations, not inferred dependencies. Generic lexical traits only when no other quoted names/terms.
  facts[id] = [
    row?.[12] ?? null,
    card.atk ?? row?.[6] ?? null,
    card.def ?? row?.[7] ?? null,
    mentionsRace,
    mentionsAttr,
    level,
    Number(normal),
    Number(tuner),
    atk,
    behavior,
    Number(quoted.some((n) => n.toLowerCase() !== card.name.toLowerCase())),
    [...new Set(quotedNamed)],
    ritual,
    restrictedFusion,
    row?.[2] ?? null,
  ];
}
fs.writeFileSync(
  new URL('../../src/app/core/duel-lab/anchor-facts.generated.ts', import.meta.url),
  '// Generated derived numerical facts and literal trait mentions; no description text.\nexport type AnchorFacts=readonly [number|null,number|null,number|null,readonly string[],readonly string[],readonly (readonly [number,string])[],number,number,readonly (readonly [number,string])[],number,number,readonly number[],readonly number[],number,number|null];\nexport const ANCHOR_FACTS:Readonly<Record<number,AnchorFacts>>=' +
    JSON.stringify(facts) +
    ';\n',
);
console.log('Derived anchor facts', Object.keys(facts).length);
