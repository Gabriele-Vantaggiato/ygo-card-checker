import fs from 'node:fs';
import { buildHatCatalog } from '../../src/app/core/duel-lab/deck-rules.ts';
const read = (p) =>
  JSON.parse(fs.readFileSync(new URL('../../src/assets/data/' + p + '.json', import.meta.url)));
const catalog = buildHatCatalog(
  read('deck-builder/catalog'),
  read('card-knowledge/roster').roster,
  read('banlists/hat-2014-04'),
  read('card-knowledge/format-legality'),
);
const graph = read('effect-scripts/hat-effect-graph').cards;
const facts = {};
// A text mention is not a ruling. Only phase/zone facts supported by both printed text
// and indexed callbacks are exported. No original text or executable Lua.
for (const c of read('card-knowledge/search-index')) {
  if (!catalog.has(c.id)) continue;
  const d = c.desc.replace(/Graveyard/gi, 'GY').replace(/remove(?:d|s)? from play/gi, 'banish');
  const effects = graph[c.id]?.effects ?? [];
  const toGrave = effects.some(
    (e) =>
      e.event.includes('EVENT_TO_GRAVE') &&
      !(e.condition?.reasons ?? []).some((r) => /DESTROY|BATTLE|EFFECT|DISCARD/.test(r)) &&
      !(e.condition?.zones ?? []).some((z) => /HAND|DECK|MZONE|SZONE/.test(z)),
  );
  const detach = /detach\s+(?:\d+|1 or more|all)(?:\s+Xyz)?\s+materials?\s+from this card/i.test(d);
  // The optional 'when ... you can' misses timing if another action occurs after the detach.
  const anyGy =
    toGrave &&
    /(?:If|When) this card is sent to (?:the |your )?GY\s*:\s*/i.test(d) &&
    !/When this card is sent to (?:the |your )?GY\s*:\s*you can/i.test(d);
  const ownRecover =
    /target\s+(?:1|\d+|up to \d+) of your banished (?:Level \d+ or lower )?monsters?/i.test(d) &&
    effects.some((e) =>
      e.operation?.calls.some((x) => x === 'SpecialSummon' || x === 'SendtoHand'),
    );
  const lv = ownRecover
    ? Number(d.match(/of your banished Level (\d+) or lower monsters?/i)?.[1] ?? 0)
    : 0;
  const selfBanish =
    /banish this card(?: from (?:your|the) GY)?\b/i.test(d) &&
    effects.some(
      (e) =>
        [...(e.cost?.calls ?? []), ...(e.operation?.calls ?? [])].includes('Remove') ||
        e.range.includes('LOCATION_GRAVE'),
    );
  const banishDeck =
    /banish (?:1|a|the top) [^.;:]{0,80}(?:from|of) your Deck/i.test(d) &&
    effects.some((e) => e.operation?.calls.includes('Remove'));
  const refill =
    /attach[^.;:]{0,120}(?:as (?:an? )?(?:Xyz )?materials?)/i.test(d) &&
    /target (?:1|one) (?:face-up )?Xyz Monster (?:you control|on the field|in your GY)/i.test(d) &&
    effects.some((e) => e.operation?.calls.includes('Overlay'));
  const emptyOnly = refill && /with no Xyz Materials/i.test(d);
  const selfReload =
    /attach[^.;:]{0,80}to this card as (?:an? )?(?:Xyz )?materials?/i.test(d) &&
    effects.some((e) => e.operation?.calls.includes('Overlay'));
  const ownSpecialOnly =
    /cannot be Special Summoned by other ways|must be Special Summoned by|must first be Special Summoned/i.test(
      d,
    );
  // Separate cause, side and timing: current ATK is not original ATK; destruction is not discard.
  const destroyOwn =
    /(?:target [^.;:]{0,100}you control[^.;:]{0,120}; destroy (?:them|those)|destroy all monsters on the field|destroy 1 card in your hand or that you control)/i.test(
      d,
    ) && effects.some((e) => e.operation?.calls.includes('Destroy'));
  const destroyTrigger =
    /(?:this card (?:was|is) destroyed (?:by a card effect|and sent to (?:the |your )?GY)|this card was destroyed by a card effect and sent)/i.test(
      d,
    ) &&
    effects.some((e) => e.event.includes('EVENT_TO_GRAVE') || e.event.includes('EVENT_DESTROYED'));
  const alteredAtkPayoff =
    /current ATK is different from its original ATK/i.test(d) &&
    effects.some((e) => e.operation?.calls.includes('Destroy'));
  const alterEnemyAtk =
    /(?:target 1 face-up monster on the field[^.]{0,150}(?:loses|gains) \d+ ATK|(?:each|all) face-up monsters? your opponent controls (?:loses|lose) \d+ ATK|target 1 Special Summoned monster your opponent controls; its ATK becomes 0)/i.test(
      d,
    ) && !/original ATK (?:is halved|becomes|become)/i.test(d);
  const nonEffectRevive =
    /target 1 non-Effect Monster in your GY; Special Summon/i.test(d) &&
    effects.some((e) => e.operation?.calls.includes('SpecialSummon'));
  const bounceOpponent =
    /target 1 card your opponent controls; return that target to the hand/i.test(d) &&
    effects.some((e) => e.operation?.calls.includes('SendtoHand'));
  // Distinguish hand discard by effect from any actual discard, and from sending cards.
  const discardTriggerEffect =
    /if this card is discarded (?:from your hand )?to (?:the |your )?GY by a card effect/i.test(
      d,
    ) &&
    effects.some((e) => e.event.includes('EVENT_TO_GRAVE') && e.condition?.requiresDiscardEffect);
  const discardTriggerAny =
    /if this card is discarded (?:from your hand )?to (?:the |your )?GY\s*:/i.test(d) &&
    effects.some(
      (e) =>
        e.event.includes('EVENT_TO_GRAVE') &&
        e.condition?.reasons?.includes('REASON_DISCARD') &&
        !e.condition?.requiresDiscardEffect,
    );
  const discardEffectProvider = effects.some((e) => e.operation?.discard === 'effect');
  const genericDiscardCost =
    /discard 1 card(?:, then target[^;]{0,180})?\s*;/i.test(d) &&
    effects.some((e) => e.cost?.discard === 'cost');
  const graveSummonTrigger =
    /when this card is Special Summoned from (?:the |your )?GY\s*:/i.test(d) &&
    effects.some(
      (e) =>
        e.event.includes('EVENT_SPSUMMON_SUCCESS') &&
        e.condition?.zones?.includes('LOCATION_GRAVE'),
    );
  const boardLimit = c.id === 35059553 && /opponent cannot place a monster on the field/i.test(d);
  const drawRankUp = c.id === 57734012 && /normal draw.*Draw Phase/i.test(d);
  const output =
    (detach ? 1 : 0) |
    (anyGy ? 2 : 0) |
    (ownRecover ? 4 : 0) |
    (selfBanish ? 8 : 0) |
    (banishDeck ? 16 : 0) |
    (refill ? 32 : 0) |
    (emptyOnly ? 64 : 0) |
    (ownSpecialOnly ? 128 : 0) |
    (selfReload ? 256 : 0) |
    (destroyOwn ? 512 : 0) |
    (destroyTrigger ? 1024 : 0) |
    (alteredAtkPayoff ? 2048 : 0) |
    (alterEnemyAtk ? 4096 : 0) |
    (nonEffectRevive ? 8192 : 0) |
    (bounceOpponent ? 16384 : 0) |
    (discardTriggerEffect ? 32768 : 0) |
    (discardTriggerAny ? 65536 : 0) |
    (discardEffectProvider ? 131072 : 0) |
    (genericDiscardCost ? 262144 : 0) |
    (graveSummonTrigger ? 524288 : 0) |
    (boardLimit ? 1048576 : 0) |
    (drawRankUp ? 2097152 : 0);
  if (output) facts[c.id] = [output, lv];
}
fs.writeFileSync(
  new URL('../../src/app/core/duel-lab/cycle-facts.generated.ts', import.meta.url),
  '// Printed-text + registered-callback observations. No original effect text.\nexport const CYCLE_FACTS: Readonly<Record<number, readonly [number, number]>> = ' +
    JSON.stringify(facts) +
    ';\n',
);
console.log('Indexed cycle observations', Object.keys(facts).length);

const metadataPath = new URL(
  '../../src/assets/data/card-knowledge/native-metadata.json',
  import.meta.url,
);
const metadata = JSON.parse(fs.readFileSync(metadataPath, 'utf8'));
metadata.cycleFacts = facts;
fs.writeFileSync(metadataPath, JSON.stringify(metadata) + '\n');
