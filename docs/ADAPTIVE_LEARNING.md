# Adaptive Learning Lab (experimental)

## Feedback loop

Adaptive, Intent HAT workspaces and Protocollo share the same browser-local observation store.
Normal completed CPU games provide own-hand codes seen, counts that decreased between
observations, codes present at the start and end of completed own turns, own turns ending
without a monster and whether a board lost during an opponent turn was rebuilt during a
subsequent own turn. These are observations, not causal interpretations. A retained trap
might be optimal; a card leaving the hand might have been discarded as a cost. No
opponent hidden hand or deck order is collected. Query failures exclude telemetry,
not the underlying duel outcome.

The hand sampler also records per-card presence, duplicate presence and presence with
no explicit marker. These are hand-sampling proxies, not rulings or wins.

The memory is capped at 1,200 completed CPU observations and 80 distinct hand samples.
It is stored in this browser, not uploaded or synchronized across devices. Decks are
matched by their Main/Extra/Side multisets. CPU observations are separated by simulation
signature, CPU profiles, matchup, seed and seat; repeating a normal seed does not add
another independent observation. Forced opening and boss-oriented training remain in
separate strata. Failed/capped games do not enter the learning store. Older bridges
without telemetry do not fabricate observations.

## Evolution

Open Adaptive > Protocollo > Find the next variant > Analyze and evolve.

1. Reuse earlier normal observations for the current deck and CPU profile, or gather
   a starter sample versus Geargia, Artifact Traptrix and Mermail.
2. Select hypotheses from observed hand friction, the effect-aware Deck Helper and
   copy-ratio experiments. Protect the explicit markers, anchor and Rank-Up spells;
   copy-ratio experiments retain both card identities and preserve role/type/level.
   Hand evidence ranks otherwise close candidates. Keep the same physical slot for
   opening and CPU comparisons. Reject proposed changes that reduce supported modeled
   boss access. No-marker probabilities are not real brick rates.
3. Compare a candidate with its unchanged reference on fresh seeds and both seats,
   four games per opponent across three archetypes. The objective is whole-deck wins.
   Only a positive aggregate with complete paired games and no negative matchup
   enters a fresh three-opponent confirmation (Infernity, Lightsworn Ruler, Madolche).
   A partially completed or tied confirmation is inconclusive, not a promotion.
4. An accepted candidate is only an optional new draft; the user must adopt or save
   it explicitly. Rejected comparable variants are down-selected from future
   hypotheses using the already observed paired data. The loop is bounded and
   cancellable. Repeating it can refine the new draft, but this remains a heuristic
   search, not neural training or a proof of tournament performance.

## Native EDOPro 0.2.68 checked sample

The final seed-paired benchmark (see tools/adaptive-lab/benchmark-learning.mjs)
ran 60 games for the cyclic C5 prototype. The 12 initial discovery games yielded
12 observations, 6 wins, 53 completed own turns (13 no-monster), 7 duels with
observed opponent-turn board loss, and 6 with subsequent rebuild. Advanced Heraldry
Art was observed in hand in seven games and retained through a completed own turn
in all seven. This motivated a copy-ratio test (one Advanced Heraldry Art -> one
Soul Charge), not a claim that Heraldry Art is a bad card.

- Discovery comparison: 12/12 pairs complete; 8/12 vs 9/12 wins (66.7% -> 75%).
- Confirmation: 10/12 pairs complete; 5/10 vs 5/10 (50% -> 50%). Two paired slots
  excluded for engine failures. No confirmed improvement; retain the reference.
- Total matched comparisons: 22/24; 56/60 completed games with usable observations.
  The initial discovery games are not part of the paired win comparison.
- A real CPU replay reproduced seed 64 exactly: loss T14, 287 decisions, goal T9,
  129 observed frames. The telemetry observer did not alter the replay transcript.

The sample is deliberately small. It demonstrates the feedback, evaluation and
abstention mechanism rather than a global increase in win rate. New independent
matchups, larger seed cohorts and explicit engine-event/negation diagnostics are
needed before promoting a new default deck generator.

## Live browser verification

On the isolated 0.2.68 preview, a fresh 390 x 844 browser executed the actual
Analyze and evolve flow: 15 bridge batches, 60 real completed CPU duels, 60
observations, 2 retained hand-sample records, no horizontal overflow or page errors.
The C5 source had 36 observations (20 wins). Both considered swaps tied 7/12
against 7/12 (Advanced Heraldry Art -> Soul Charge; Advanced Heraldry Art ->
Rank-Up-Magic Argent Chaos Force). Neither was promoted. Reloading the browser
restored all 60 observations and the opening sample. This is a separate sample
from the command-line benchmark above.
## Last Warrior: feedback and targeted experiments (0.2.68)

With the verified Maxx C compatibility active, 100+100 matches against
Bujin completed with no failures. Baseline 31%, cyclic draft 34%; 19/100
draft summons of the target were observed, with 13/19 wins versus 21/81
without observing the target. An association, not proof of causation.
The learning loop also tried E - Emergency Call -> Fusion Sage (5/12 vs
3/12) and Polymerization -> Fusion Sage (5/12 vs 5/12); both rejected.

Three pre-specified manual tech packages were explored at eight games per
matchup (Bujin/Geargia/Mermail), same seeds and both seats, Tactical v2 vs
Rogue GOAT. Baseline 11/24; two Dark Bribe replacing Fusion Recovery 12/24;
Earth Hex + Lance 12/24; Fusion Gate + Dark Bribe 13/24. Gate was tested
on Infernity/Lightsworn/Madolche with fresh seeds, 13/24 against baseline
14/24, and not promoted. Two fixed alternative packages then had a
separate 36-pair confirmation (12 per opponent, seed 823229+i*314159):
Protection 20/36 vs 21/36; Earth route 23/36 vs 21/36 (positive against
Infernity/Lightsworn, negative against Madolche). Across discovery and
confirmation Earth route 35/60 vs 32/60; boss 27/60 vs 21/60. Keep the
candidate experimental; no statistically proven general improvement.
Changes: -2 E - Emergency Call, -1 Fusion Recovery, -1 Miracle Fusion;
+2 The Earth - Hex-Sealed Fusion, +2 Forbidden Lance. Deck still 40/11.
Reproduction: benchmark-last-warrior.mjs <exported comparison> <result>,
then benchmark-last-warrior-secondary.mjs <result> <confirmation>.

The UI now retains actual observed goal outcomes by goal ID, preserving
them across same-seed imports; a comparison can be imported from its
own JSON export without double-counting rows. Normal (unguided) learning
comparisons request goal observations but do not optimize the CPU to
summon the goal. The end-of-batch popup shows up to two candidate swaps,
reasons and the route into the verified evolution loop. On completion it
shows the actual paired result and only offers Apply if confirmed.
### Learned swap and larger verification

After importing the corrected duel report and testing from the actual
notification, Adaptive selected one Polymerization -> one The Warrior Returning
Alive. Discovery 3/12 vs 1/12, holdout 10/12 vs 9/12, all pairs completed.
Daniele adopted it experimentally. Independent larger validation on fresh
seeds used 100 Bujin pairs and 12 pairs each for five other archetypes:
320/320 completed; 58/160 vs 56/160 wins (36.25% vs 35%, paired bootstrap
95% interval -1.875 to +4.375 percentage points), target observed 44 times
in each arm. Bujin 26/100 vs 27/100. Small improvement, not statistically
conclusive. Saved as a separate legal draft (40/11), original preserved.

The benchmark script accepts the original exported comparison and output
path: benchmark-last-warrior-learned.mjs <exported comparison> <result>.
A local bundle of the independent comparisons can be loaded by the UI's
single JSON import. It is generated only after verifying the complete
simulation fingerprint matches the corrected GUI report; no data from the
failed runtime is combined with this stratum.

## 2026-12-25 — full-pool exploration

Evolution now diagnoses the current deck from completed observations, scores every legal card in the active HAT catalog (5,505 Main, 578 Extra), generates bounded structural hypotheses across resource setup, bodies, effect synergy, interaction, copy ratios and Extra materials, then runs up to six different candidates against a shared 24-duel discovery baseline. A positive discovery candidate receives an independent 36-duel holdout. Only a holdout with whole-deck improvement and no matchup regression may be presented for explicit adoption. A tie or loss does not stop the next search: tested rejections are kept in memory and alternatives remain visible. Static hypotheses are not claimed to be proven combos. Unknown or unsupported prerequisites are filtered conservatively; the system scans the entire pool, not all combinatorial decks.

Full suite and production build passed. Observed the actual browser cycle on the existing Desert Twister / Koa'ki Meiru deck; after the successful cycle the applied draft exchanged one Core Compression for Mathematician and showed 29W/68 observed duels across six opponents. The user had adopted the change; the original was preserved as a separate saved list. This does not imply a tournament win rate or a causal estimate from unpaired historic games.

Umi regression: Neo-Daedalus now requires a named Levia-Dragon - Daedalus tribute and a Umi field-cost source in generated variants. Exact permanent-name grouping is enforced in validation and the local bridge, including Umi/A Legendary Ocean/Lemuria (three combined) and Harpie Lady permanent aliases. Temporary field-only aliases such as Forgotten Temple are not subject to that shared cap. The exact named parser refuses to truncate a multi-name tribute condition. Learned swaps also preserve the named inventory where it was present.

Umi exploratory CPU comparison (old simulation signature, local Rogue Duelist 0.2.68 opt-in chain compatibility, unforced rogue-goat on both sides, 24 duels per opponent): A Legendary Ocean baseline 46/71 paired wins (64.8%); mixed Atlantean/Mermail 41/71 (57.7%), one capped baseline excluded; 2 Ocean/1 Lemuria with Rank 2–7 Extra 46/71 (64.8%). No overall improvement proven. These are exploratory CPU comparisons, not historical tournament odds.

Shark/Umi exploratory comparison (new legality signature): 40/15 V1 4/24 wins, Nimble/Diva V2 10/24 with matched seeds and all 24 pairs complete, Neo-Daedalus seen 0/24 vs 2/24. This is a small development cohort, not an independent holdout; retain as a playable test hypothesis.
