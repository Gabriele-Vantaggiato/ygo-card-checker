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
