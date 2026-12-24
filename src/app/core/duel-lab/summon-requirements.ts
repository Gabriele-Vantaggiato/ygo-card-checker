import type { LabCard } from './deck.models';
import { summonIndex } from './summon-index.generated';

/** Parsed procedure evidence, not a legality decision. EDOPro validates the actual play. */
export type SummonRequirement =
  | { kind: 'xyz'; exact: true; count: number; level: number; race?: string; attribute?: string }
  | { kind: 'xyz' | 'synchro' | 'fusion' | 'link' | 'ritual' | 'pendulum'; exact: false };

type Method = SummonRequirement['kind'];
const races: Record<string, string> = {
  AQUA: 'Aqua',
  BEAST: 'Beast',
  BEASTWARRIOR: 'Beast-Warrior',
  DINOSAUR: 'Dinosaur',
  DIVINE: 'Divine-Beast',
  DRAGON: 'Dragon',
  FAIRY: 'Fairy',
  FIEND: 'Fiend',
  FISH: 'Fish',
  INSECT: 'Insect',
  MACHINE: 'Machine',
  PLANT: 'Plant',
  PSYCHIC: 'Psychic',
  PYRO: 'Pyro',
  REPTILE: 'Reptile',
  ROCK: 'Rock',
  SEASERPENT: 'Sea Serpent',
  SPELLCASTER: 'Spellcaster',
  THUNDER: 'Thunder',
  WARRIOR: 'Warrior',
  WINGEDBEAST: 'Winged Beast',
  ZOMBIE: 'Zombie',
};

export function summonRequirement(card: LabCard | undefined): SummonRequirement | null {
  if (!card) return null;
  const row = summonIndex[card.id];
  if (!row) return null;
  const [kind, count, level, race, attribute] = row;
  if (kind === 'xyz' && count && level)
    return {
      kind,
      exact: true,
      count,
      level,
      ...(race ? { race } : {}),
      ...(attribute ? { attribute } : {}),
    };
  return { kind, exact: false };
}

/** Only accept complete standard registrations. Extra arguments/filters stay unknown. */
export function extractSummonRequirement(source: string): SummonRequirement | null {
  const clean = source.replace(/--\[\[[\s\S]*?\]\]/g, '').replace(/--[^\r\n]*/g, '');
  const xyz = clean.match(
    /\b(?:aux\.AddXyzProcedure|Xyz\.AddProcedure)\s*\(\s*c\s*,\s*(nil|aux\.FilterBoolFunction\s*\(\s*Card\.Is(?:Race|Attribute)\s*,\s*(?:RACE|ATTRIBUTE)_[A-Z]+\s*\))\s*,\s*(\d+)\s*,\s*(\d+)\s*\)/,
  );
  if (xyz) {
    const [, filter, l, n] = xyz;
    const level = Number(l),
      count = Number(n);
    const race = filter.match(/RACE_([A-Z]+)/)?.[1];
    const attr = filter.match(/ATTRIBUTE_([A-Z]+)/)?.[1];
    if (level >= 1 && level <= 12 && count >= 2 && count <= 5 && (!race || races[race]))
      return {
        kind: 'xyz',
        exact: true,
        level,
        count,
        ...(race ? { race: races[race] } : {}),
        ...(attr ? { attribute: attr } : {}),
      };
  }
  const registrations: [Method, RegExp][] = [
    ['xyz', /\b(?:aux\.AddXyzProcedure|Xyz\.AddProcedure)\s*\(/],
    ['synchro', /\b(?:aux\.AddSynchroProcedure\w*|Synchro\.AddProcedure)\s*\(/],
    ['fusion', /\b(?:aux\.AddFusionProc\w*|Fusion\.AddProc\w*)\s*\(/],
    ['link', /\b(?:aux\.AddLinkProcedure|Link\.AddProcedure)\s*\(/],
    ['ritual', /\b(?:aux\.AddRitualProc\w*|Ritual\.AddProc\w*)\s*\(/],
    ['pendulum', /\b(?:aux\.EnablePendulumAttribute|Pendulum\.AddProcedure)\s*\(/],
  ];
  for (const [kind, re] of registrations) if (re.test(clean)) return { kind, exact: false };
  return null;
}

export function requirementLabel(req: SummonRequirement | null, english = false): string {
  if (!req) return english ? 'Procedure not indexed' : 'Procedura non indicizzata';
  if (!req.exact)
    return english
      ? `${req.kind.toUpperCase()}: procedure found; materials require engine validation`
      : `${req.kind.toUpperCase()}: procedura rilevata; materiali da verificare nel motore`;
  return english
    ? `${req.count} Level ${req.level} ${[req.attribute, req.race].filter(Boolean).join(' ')} monsters`.replace(
        / +/g,
        ' ',
      )
    : `${req.count} mostri Lv${req.level} ${[req.attribute, req.race].filter(Boolean).join(' ')}`.trim();
}
