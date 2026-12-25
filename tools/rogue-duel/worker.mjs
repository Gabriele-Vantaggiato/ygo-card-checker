import fs from 'node:fs';
import path from 'node:path';
import { pathToFileURL } from 'node:url';
import { registerHooks } from 'node:module';
import { parentPort, workerData } from 'node:worker_threads';
import { read, asset, checkEngine, gameInfo } from './common.mjs';
import { goalChoice } from './goal-policy.mjs';
import { createPolicy } from './cpu-profiles.mjs';
import { loadRuntime } from './runtime.mjs';
import { createLearningObserver } from './learning-observer.mjs';
import { transcriptHash, createReplayRecorder, actionDescriptor } from './cpu-replay.mjs';
const { dir, job, labelSource, compatSource } = workerData;
try {
  const { MobileDuel, shuffleCPUDeck, api, data, scripts, cards, labelStats, compatStats } =
    await loadRuntime(dir, job, { effectLabels: true, labelSource, compatSource });
  parentPort.postMessage({ ready: true, labelStats, compatStats });
  for (let i = 0; i < job.games; i++) {
    const info = gameInfo(job, i);
    let engine,
      state,
      decisions = 0,
      opening,
      openingIds,
      openingMatch,
      goalTurn = null;
    const transcript = transcriptHash();
    let learner = null,
      recorder = null,
      lastAction = null;
    const policies = [0, 1].map((s) =>
      createPolicy(s === info.testedSeat ? job.cpuProfile : job.opponentCpuProfile),
    );
    const counts = { tested: 0, opponent: 0 };
    try {
      engine = await new MobileDuel([...cards.values()]).init([data, scripts]);
      const pair = info.testedSeat === 0 ? [job.deck, job.opponent] : [job.opponent, job.deck];
      const shuffled = pair.map((d, seat) => {
        if (!job.training || seat !== info.testedSeat)
          return shuffleCPUDeck(d.main, info.seed, seat);
        const rest = [...d.main];
        for (const id of job.training.opening) rest.splice(rest.indexOf(id), 1);
        // The installed engine inserts at deck sequence 0; the final ordered segment is drawn first.
        return [...shuffleCPUDeck(rest, info.seed, seat), ...job.training.opening];
      });
      state = engine.start(
        shuffled[0],
        shuffled[1],
        8000,
        8000,
        5,
        info.seed,
        pair[0].extra,
        pair[1].extra,
        '',
        5,
        null,
        2,
      );
      engine.replayRecord.noStore = true;
      opening = state.players.map((p) => p.hand.length);
      if (job.training) {
        const readHand = () =>
          engine
            .query(info.testedSeat, api.OcgLocation.HAND)
            .filter(Boolean)
            .map((c) => c.code);
        openingIds = engine.viewedBy ? engine.viewedBy(info.testedSeat, readHand) : readHand();
        const sort = (a) => [...a].sort((a, b) => a - b).join(',');
        openingMatch = sort(openingIds) === sort(job.training.opening);
        if (!openingMatch)
          throw Error('Fixed opening was not observed by the EDOPro engine; training stopped');
      }
      // Only the engine's documented knowledge-masked CPU decides; do not expose state to external strategist.
      const observeGoal = () => {
        if (
          job.goalId &&
          goalTurn === null &&
          state.players?.[info.testedSeat]?.monsters?.some(
            (c) => c?.code === job.goalId && c.position & 5,
          )
        )
          goalTurn = state.turn;
      };
      observeGoal();
      if (!job.replay) {
        learner = createLearningObserver(engine, info.testedSeat, api, job.deck.main);
        learner.capture(state);
      }
      if (job.replay) {
        recorder = createReplayRecorder(engine, info.testedSeat, api, job.goalId);
        recorder.capture(state, 0, null, true);
      }
      while (!state.finished && state.turn <= job.maxTurns && decisions < job.maxDecisions) {
        const guided = job.goalPolicy
          ? goalChoice(engine, info.testedSeat, job.goalId, data, api)
          : null;
        const seat = engine.pending?.player,
          policy = policies[seat];
        const choice =
          !guided && policy ? policy.choose(engine, seat, data, api, policy.memory) : null;
        if (choice && !choice.passthrough)
          counts[seat === info.testedSeat ? 'tested' : 'opponent']++;
        const response = guided ?? choice?.response ?? engine.auto();
        const message = engine.pending;
        transcript.add(message, response);
        let action = null;
        if (recorder) {
          try {
            action = actionDescriptor(message, response, api);
          } catch {}
        }
        state = engine.respond(response);
        decisions++;
        observeGoal();
        learner?.capture(state);
        lastAction = action;
        if (recorder) recorder.capture(state, decisions, action, !!state.finished);
      }
      if (recorder) recorder.capture(state, decisions, lastAction, true);
      let result, reason, error;
      if (engine.errors?.length) {
        result = 'failed';
        reason = 'engine-error';
        error = JSON.stringify(engine.errors.slice(0, 3)).slice(0, 800);
      } else if (!state.finished) {
        result = 'capped';
        reason = state.turn > job.maxTurns ? 'turn-limit' : 'decision-limit';
      } else if (state.finished.player === 0 || state.finished.player === 1) {
        result = state.finished.player === info.testedSeat ? 'win' : 'loss';
        reason = 'engine-win';
      } else if (state.finished.player === 2) {
        result = 'draw';
        reason = 'engine-draw';
      } else {
        result = 'failed';
        reason = 'unrecognized-engine-result';
        error = JSON.stringify(state.finished).slice(0, 200);
      }
      parentPort.postMessage({
        result: {
          ...info,
          result,
          turns: state.turn,
          decisions,
          lp: state.lp,
          opening,
          reason,
          ...(job.training ? { training: true, openingIds, openingMatch } : {}),
          decisionTranscriptHash: transcript.finish(),
          ...(recorder ? { trace: recorder.finish() } : {}),
          ...(learner && ['win', 'loss', 'draw'].includes(result)
            ? { learning: learner.finish() }
            : {}),
          cpuInterventions: counts,
          cpuRules: {
            tested: policies[info.testedSeat].memory?.interventions ?? {},
            opponent: policies[1 - info.testedSeat].memory?.interventions ?? {},
          },
          ...(job.goalId ? { goalReached: goalTurn !== null, goalTurn } : {}),
          ...(error ? { error: job.replay ? 'Engine script error in replay' : error } : {}),
        },
      });
    } catch (e) {
      parentPort.postMessage({
        result: {
          ...info,
          result: 'failed',
          turns: state?.turn ?? 0,
          decisions,
          lp: state?.lp ?? null,
          opening,
          ...(job.training ? { training: true, openingIds, openingMatch } : {}),
          decisionTranscriptHash: transcript.finish(),
          ...(recorder ? { trace: recorder.finish() } : {}),
          cpuInterventions: counts,
          cpuRules: {
            tested: policies[info.testedSeat].memory?.interventions ?? {},
            opponent: policies[1 - info.testedSeat].memory?.interventions ?? {},
          },
          ...(job.goalId ? { goalReached: goalTurn !== null, goalTurn } : {}),
          reason: 'engine-exception',
          error: job.replay ? 'Engine exception in replay' : String(e.message || e).slice(0, 800),
        },
      });
    } finally {
      try {
        engine?.destroy();
      } catch {}
    }
  }
  parentPort.postMessage({ done: true });
} catch (e) {
  parentPort.postMessage({
    fatal: job.replay
      ? 'Replay engine initialization failed'
      : String(e.message || e).slice(0, 800),
  });
}
