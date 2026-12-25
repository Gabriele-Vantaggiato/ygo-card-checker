import { readFileSync, writeFileSync } from 'node:fs';
const data = JSON.parse(
  readFileSync(new URL('../../src/assets/data/card-knowledge/search-index.json', import.meta.url)),
);
// Conditional opponent-board or attack gates; never count as an autonomous refill path.
const opponent = data
  .filter((c) =>
    /^If your opponent controls (?:a face-up |an? )?Xyz Monster that has Xyz Material:|^When a face-up Xyz Monster you control is targeted for an attack:/i.test(
      c.desc,
    ),
  )
  .map((c) => c.id);
const direct = data
  .filter((c) =>
    /^Target 1 face-up Xyz Monster on the field; attach this card to it as an Xyz Material\./i.test(
      c.desc,
    ),
  )
  .map((c) => c.id);
writeFileSync(
  new URL('../../src/app/core/duel-lab/cycle-gates.generated.ts', import.meta.url),
  '// Printed activation gate: cannot rely on the opposing Xyz or attack to recycle our cards.\nexport const OPPONENT_GATED_RECYCLERS = new Set<number>(' +
    JSON.stringify(opponent) +
    ');\nexport const OWN_MATERIAL_REFILL = new Set<number>(' +
    JSON.stringify(direct) +
    ');\n',
);
