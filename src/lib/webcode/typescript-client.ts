import { TS_UNAVAILABLE, type TsCompiler } from './lesson';
import { TS_WORKER_PATH, type TsOutcome } from './typescript';

/*
 * FE-0 (W11): the compiler in the learner's browser. One worker per page, made the first time a script.ts is run or
 * checked (the script is about a megabyte compressed; no page without TypeScript ever asks for it) and kept for the
 * rest of the visit. Checking happens off the main thread, so the page stays responsive while it runs.
 */
const FIRST_ANSWER_MS = 30_000;
let worker: Worker | null = null, serial = 0;
const waiting = new Map<number, { resolve: (outcome: TsOutcome) => void; reject: (error: Error) => void; timer: number }>();

/** Every question still open fails the same way: the compiler is not there (the script did not load, or it stopped answering). */
function giveUp(): void {
  for (const w of waiting.values()) { window.clearTimeout(w.timer); w.reject(new Error(TS_UNAVAILABLE)); }
  waiting.clear();
  worker?.terminate();
  worker = null;
}
function theWorker(): Worker {
  if (worker) return worker;
  const made = new Worker(TS_WORKER_PATH);
  made.onmessage = event => {
    const data = event.data as { id: number; outcome?: TsOutcome; error?: string };
    const w = waiting.get(data.id);
    if (!w) return;
    waiting.delete(data.id);
    window.clearTimeout(w.timer);
    if (data.outcome) w.resolve(data.outcome); else w.reject(new Error(TS_UNAVAILABLE));
  };
  // The script could not be fetched or evaluated: the next question makes a new worker and tries again.
  made.onerror = giveUp;
  worker = made;
  return made;
}

/** Checks and transpiles a script.ts in the worker; rejects with TS_UNAVAILABLE when the compiler cannot be had. */
export const compileInWorker: TsCompiler = (source, probes) => new Promise((resolve, reject) => {
  let made: Worker;
  try { made = theWorker(); } catch { reject(new Error(TS_UNAVAILABLE)); return; }
  const id = ++serial;
  waiting.set(id, { resolve, reject, timer: window.setTimeout(giveUp, FIRST_ANSWER_MS) });
  made.postMessage({ id, source, probes });
});
