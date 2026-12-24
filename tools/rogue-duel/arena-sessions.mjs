import { Worker } from 'node:worker_threads';
import { randomUUID, createHash } from 'node:crypto';
import { validateJob } from './common.mjs';

const fingerprint = (value) => createHash('sha256').update(JSON.stringify(value)).digest('hex');

export class ArenaSessions {
  sessions = new Map();
  constructor(dir) {
    this.dir = dir;
    this.cleanup = setInterval(() => {
      for (const [id, s] of this.sessions) if (Date.now() - s.last > 15 * 60_000) this.close(id);
    }, 60_000).unref();
  }
  async start(input) {
    if (this.sessions.size >= 2) throw Error('Close an existing duel first');
    if (input.seat !== 0 && input.seat !== 1) throw Error('Invalid player seat');
    const job = validateJob({
      ...input,
      games: 1,
      training: input.opening ? { seat: input.seat, opening: input.opening } : undefined,
    });
    const id = randomUUID(),
      worker = new Worker(new URL('./arena-worker.mjs', import.meta.url), {
        workerData: { dir: this.dir, job, seat: input.seat },
      });
    const session = {
      worker,
      last: Date.now(),
      busy: true,
      seq: 0,
      setup: structuredClone(input),
      journal: [],
      initial: null,
      current: null,
    };
    this.sessions.set(id, session);
    try {
      const response = await this.wait(session, (m) => m.ready || m.fatal, 30000);
      if (response.fatal) throw Error(response.fatal);
      session.busy = false;
      session.initial = response.state;
      session.current = response.state;
      return { id, state: response.state };
    } catch (e) {
      this.close(id);
      throw e;
    }
  }
  wait(session, filter, ms) {
    return new Promise((resolve, reject) => {
      const clean = () => {
        clearTimeout(timer);
        session.worker.off('message', onMessage);
        session.worker.off('error', onError);
        session.worker.off('exit', onExit);
      };
      const onMessage = (m) => {
        if (filter(m)) {
          clean();
          resolve(m);
        }
      };
      const onError = (e) => {
        clean();
        reject(e);
      };
      const onExit = () => {
        clean();
        reject(Error('Duel worker stopped'));
      };
      const timer = setTimeout(() => {
        clean();
        reject(Error('Duel worker timed out'));
      }, ms);
      session.worker.on('message', onMessage);
      session.worker.once('error', onError);
      session.worker.once('exit', onExit);
    });
  }
  async command(id, command) {
    const s = this.sessions.get(id);
    if (!s || s.busy) throw Error('Duel expired or busy');
    if (!command || !['option', 'select', 'hint', 'apply-hint'].includes(command.kind))
      throw Error('Unknown command');
    s.busy = true;
    s.last = Date.now();
    const requestId = ++s.seq;
    try {
      const answer = this.wait(s, (m) => m.requestId === requestId || m.fatal, 30000);
      s.worker.postMessage({ requestId, command });
      const result = await answer;
      if (result.error || result.fatal) throw Error(result.error ?? result.fatal);
      const { requestId: _, ...value } = result;
      if (s.journal.length < 800)
        s.journal.push({ command: structuredClone(command), hash: fingerprint(value) });
      else s.historyCapped = true;
      if (value.state) s.current = value.state;
      return value;
    } finally {
      s.busy = false;
    }
  }
  async branch(id, decisions) {
    const original = this.sessions.get(id);
    if (
      !original ||
      original.busy ||
      original.historyCapped ||
      !Number.isInteger(decisions) ||
      decisions < 0 ||
      decisions > 200
    )
      throw Error('Invalid or unavailable rewind');
    const steps = [];
    let count = 0;
    for (const entry of original.journal) {
      if (count === decisions) break;
      steps.push(entry);
      if (entry.command.kind !== 'hint') count++;
    }
    if (count !== decisions) throw Error('Rewind beyond journal');
    original.busy = true;
    let branch;
    const deadline = Date.now() + 25000;
    try {
      branch = await this.start(original.setup);
      if (fingerprint(branch.state) !== fingerprint(original.initial))
        throw Error('Initial state diverged');
      let state = branch.state;
      for (const entry of steps) {
        if (Date.now() > deadline) throw Error('Rewind time limit');
        const answer = await this.command(branch.id, entry.command);
        if (fingerprint(answer) !== entry.hash) throw Error('Replay diverged; original preserved');
        if (answer.state) state = answer.state;
      }
      return { id: branch.id, state, decisions };
    } catch (e) {
      if (branch) this.close(branch.id);
      throw e;
    } finally {
      original.busy = false;
    }
  }
  close(id) {
    const s = this.sessions.get(id);
    if (s) {
      this.sessions.delete(id);
      void s.worker.terminate();
    }
    return { closed: !!s };
  }
}
