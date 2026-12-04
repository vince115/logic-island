import { TS_STOPPED, TS_UNAVAILABLE, type TsCompiler } from './lesson';
import type { TsOutcome } from './typescript';

/*
 * FE-0 (W11): the compiler in the learner's browser. One worker per page, started the first time a script.ts is run or
 * checked (no page without TypeScript ever loads it) and kept for the rest of the visit. The worker and the compiler
 * it imports are chunks of this site's own build (src/lib/webcode/typescript.worker.ts); checking happens off the main
 * thread, so the page stays responsive while it runs.
 *
 * Failures: a compiler that cannot be loaded (no connection, a failed chunk) or does not say it is ready in time ends
 * the worker and rejects with TS_UNAVAILABLE; a check that is not answered in time, or a worker that crashes after it
 * was ready, ends the worker and rejects what was waiting with TS_STOPPED. Either way the next question starts a new
 * worker.
 */
const START_MS = 45_000;
const CHECK_MS = 20_000;

interface Started { worker: Worker; ready: Promise<void> }
interface Waiting { resolve: (outcome: TsOutcome) => void; reject: (error: Error) => void; timer: number; worker: Worker }
let current: Started | null = null, serial = 0;
const waiting = new Map<number, Waiting>();

/** Ends one worker: every question it still owes fails with `reason`; the next question starts a new worker. */
function stop(worker: Worker, reason: string): void {
  for (const [id, w] of waiting) if (w.worker === worker) { window.clearTimeout(w.timer); waiting.delete(id); w.reject(new Error(reason)); }
  worker.terminate();
  if (current?.worker === worker) current = null;
}

function start(): Started {
  if (current) return current;
  const worker = new Worker(new URL('./typescript.worker.ts', import.meta.url), { name: 'typescript' });
  let isReady = false, settle: { ok: () => void; fail: (error: Error) => void } = { ok: () => {}, fail: () => {} };
  const ready = new Promise<void>((ok, fail) => { settle = { ok, fail }; });
  ready.catch(() => {}); // a question waiting on it is told; nobody else needs to be
  const unavailable = () => { window.clearTimeout(timer); settle.fail(new Error(TS_UNAVAILABLE)); stop(worker, TS_UNAVAILABLE); };
  const timer = window.setTimeout(unavailable, START_MS);
  worker.onmessage = event => {
    const data = (event.data ?? {}) as { ready?: boolean; initError?: string; id?: number; outcome?: TsOutcome; error?: string };
    if (data.ready) { isReady = true; window.clearTimeout(timer); settle.ok(); return; }
    if (data.initError !== undefined) { unavailable(); return; }
    const w = data.id === undefined ? undefined : waiting.get(data.id);
    if (!w) return;
    waiting.delete(data.id!);
    window.clearTimeout(w.timer);
    if (data.outcome) w.resolve(data.outcome); else w.reject(new Error(TS_STOPPED));
  };
  // The worker's script could not be loaded or evaluated, or it threw outside a question: before it was ready that is
  // a compiler that is not there; after, a worker that stopped.
  worker.onerror = event => { event.preventDefault(); if (isReady) stop(worker, TS_STOPPED); else unavailable(); };
  worker.onmessageerror = () => stop(worker, TS_STOPPED);
  current = { worker, ready };
  return current;
}

/** Checks and transpiles a script.ts in the worker; rejects with TS_UNAVAILABLE or TS_STOPPED (see above). */
export const compileInWorker: TsCompiler = async (source, probes) => {
  let started: Started;
  try { started = start(); } catch { throw new Error(TS_UNAVAILABLE); }
  await started.ready;
  if (current !== started) throw new Error(TS_UNAVAILABLE);
  return new Promise<TsOutcome>((resolve, reject) => {
    const id = ++serial;
    const timer = window.setTimeout(() => stop(started.worker, TS_STOPPED), CHECK_MS);
    waiting.set(id, { resolve, reject, timer, worker: started.worker });
    started.worker.postMessage({ id, source, probes });
  });
};
