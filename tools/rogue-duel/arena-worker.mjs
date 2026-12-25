import { parentPort, workerData } from 'node:worker_threads';
import { loadRuntime } from './runtime.mjs';
import { arenaView, createPrompt } from './arena-view.mjs';
import { createArenaTelemetry } from './arena-telemetry.mjs';
import { createPolicy } from './cpu-profiles.mjs';
import { goalChoice } from './goal-policy.mjs';
const { dir, job, seat } = workerData;
let engine,
  state,
  prompt,
  hintResponse,
  serial = 0,
  decisions = 0;
try {
  const { MobileDuel, shuffleCPUDeck, api, data, scripts, cards } = await loadRuntime(dir, job);
  engine = await new MobileDuel([...cards.values()]).init([data, scripts]);
  const telemetry = createArenaTelemetry(api, seat, cards);
  const onMessage = engine.onMessage?.bind(engine);
  engine.onMessage = (message) => {
    telemetry.observe(message);
    return onMessage?.(message);
  };
  const pair = seat === 0 ? [job.deck, job.opponent] : [job.opponent, job.deck];
  const shuffled = pair.map((d, i) => {
    if (!job.training || i !== seat) return shuffleCPUDeck(d.main, job.seed, i);
    const rest = [...d.main];
    for (const id of job.training.opening) rest.splice(rest.indexOf(id), 1);
    return [...shuffleCPUDeck(rest, job.seed, i), ...job.training.opening];
  });
  state = engine.start(
    shuffled[0],
    shuffled[1],
    8000,
    8000,
    5,
    job.seed,
    pair[0].extra,
    pair[1].extra,
    '',
    5,
    null,
    2,
  );
  engine.replayRecord.noStore = true;
  const name = (id) => cards.get(id)?.name ?? 'Card ' + id;
  if (job.training) {
    const observed = engine
      .query(seat, api.OcgLocation.HAND)
      .filter(Boolean)
      .map((c) => c.code)
      .sort((a, b) => a - b);
    if (
      JSON.stringify(observed) !== JSON.stringify([...job.training.opening].sort((a, b) => a - b))
    )
      throw Error('Opening not verified by core');
  }
  const cpu = createPolicy(job.opponentCpuProfile),
    coach = createPolicy(job.cpuProfile);
  function advance() {
    hintResponse = null;
    while (
      !state.finished &&
      engine.pending?.player !== seat &&
      decisions < job.maxDecisions &&
      state.turn <= job.maxTurns
    ) {
      const p = engine.pending?.player;
      if (p !== 1 - seat) throw Error('Unrecognized pending seat');
      const preferred = cpu.choose(engine, p, data, api, cpu.memory);
      state = engine.respond(preferred?.response ?? engine.auto());
      decisions++;
      if (engine.errors?.length) throw Error('Engine reported a script error');
    }
    const view = arenaView(engine, state, seat, api);
    const capped = !state.finished && (decisions >= job.maxDecisions || state.turn > job.maxTurns);
    prompt =
      state.finished || capped
        ? null
        : createPrompt(engine, api, seat, view, ++serial, name, telemetry, cards);
    return {
      ...view,
      seat,
      decisions,
      capped,
      chain: telemetry.snapshot(),
      prompt: prompt?.public ?? null,
    };
  }
  function respond(command) {
    if (!prompt) throw Error('No current decision');
    if (command.kind === 'hint') {
      if (command.serial !== serial) throw Error('Stale prompt');
      if (hintResponse) return { hint: { ...prompt.hint(hintResponse), basis: 'previous-hint' } };
      const guided = job.goalPolicy ? goalChoice(engine, seat, job.goalId, data, api) : null;
      const preferred = !guided ? coach.choose(engine, seat, data, api, coach.memory) : null;
      hintResponse = guided ?? preferred?.response ?? engine.auto();
      return {
        hint: {
          ...prompt.hint(hintResponse),
          basis: guided ? 'goal-route' : preferred ? 'hat-policy' : 'engine-baseline',
        },
      };
    }
    const chosen =
      command.kind === 'apply-hint' && command.serial === serial && hintResponse
        ? hintResponse
        : prompt.resolve(command);
    telemetry.beforeResponse(engine.pending, chosen, arenaView(engine, state, seat, api));
    state = engine.respond(chosen);
    decisions++;
    if (engine.errors?.length) throw Error('Engine reported a script error');
    return { state: advance() };
  }
  parentPort.on('message', (message) => {
    try {
      parentPort.postMessage({ requestId: message.requestId, ...respond(message.command) });
    } catch (e) {
      parentPort.postMessage({
        requestId: message.requestId,
        error: String(e.message).slice(0, 250),
      });
    }
  });
  parentPort.postMessage({ ready: true, state: advance() });
} catch (e) {
  try {
    engine?.destroy();
  } catch {}
  parentPort.postMessage({ fatal: String(e.message).slice(0, 250) });
}
