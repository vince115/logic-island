import { useLayoutEffect, useRef, useState } from 'react';
import { checkWebExercise, WEB_LIMITS, type WebExercise, type WebFilesPart, type WebRunner, type WebVerdict } from './lesson';

/*
 * FIX-CHECK-TURNS: who waits for whom among the frames of a lesson page. They all share the page's one thread, and the
 * 6 s a check has run on the wall clock, so on a slow device a check that ran while nine previews loaded ran out of time
 * with a correct answer (FE15 slowed down 30 times, 2026-12-12: 2 of 5; none of 5 with these rules).
 *
 * - A check has the page to itself, from the press (or from the end of the check before it). The previews that are still
 *   loading are stopped, and start over when it ends; those that have not begun begin after them. It does not wait for
 *   them: nine pages took longer than any turn there, and went on loading beside the check that had waited.
 * - What a preview does on that thread before it begins waits for a check too (outsideChecks): taking in nine pages'
 *   compiled files and building their documents took more than 1 s of the first 6 there, with no frame of theirs yet.
 * - Previews that run tests do so one at a time (FE-5: their tests click and type, and took the focus from each other).
 * - Every other preview begins at once, together with the others, unless a check runs.
 * - Every turn has a limit of its own, so a page whose tests never end holds up the next one for one turn at most, and a
 *   check that never ends gives the page back.
 * - A check that its learner overtakes (an edit, 「重設」, leaving the lesson) is over at once: checkInTurn's `signal`.
 */
export const TURN_MS = 10_000;
export type TurnKind = 'check' | 'tests' | 'page';
interface Turn { kind: TurnKind; start: () => void; held?: () => void; over?: () => void; ms: number; timer: ReturnType<typeof setTimeout> | undefined }

const running = new Set<Turn>();
/** Previews that outran their turn: nothing waits for them any more, but they are still loading. */
const late = new Set<Turn>();
let waiting: Turn[] = [];

const free = (kind: TurnKind) => ![...running].some(t => t.kind === 'check' || (kind === 'tests' && t.kind === 'tests'));

function next() {
  // The first check that waits goes before every preview.
  const check = waiting.find(t => t.kind === 'check');
  for (const turn of check ? [check] : [...waiting]) {
    // A turn that ends as it begins has already let others begin.
    if (!waiting.includes(turn) || !free(turn.kind)) continue;
    waiting = waiting.filter(t => t !== turn);
    if (turn.kind === 'check') holdPreviews();
    running.add(turn);
    turn.timer = setTimeout(() => { if (turn.kind !== 'check') late.add(turn); leave(turn); next(); }, turn.ms);
    turn.start();
  }
}
/** The turn is over, if it had begun. */
function leave(turn: Turn) {
  clearTimeout(turn.timer);
  if (running.delete(turn)) turn.over?.();
}
/** A check begins: what is still loading goes back to the front of the queue, and everything there is told. */
function holdPreviews() {
  const loading = [...late, ...running];
  for (const turn of loading) leave(turn);
  late.clear();
  waiting = [...loading, ...waiting];
  for (const turn of waiting) turn.held?.();
}
function end(turn: Turn) {
  waiting = waiting.filter(t => t !== turn);
  late.delete(turn);
  leave(turn);
  next();
}

/**
 * Asks for a turn. `start` is called when it begins: before this returns, when nothing is in its way. The function
 * returned (also given to `start`) ends the turn, or takes the request back. `over` is called when a turn that had begun
 * is over: by its end, by its limit `ms`, or by a check. `held` is called when a check stops the preview, which is then to
 * be taken away, or keeps it from beginning; `start` is called (again) when the check has ended.
 */
export function askTurn(kind: TurnKind, start: (end: () => void) => void, { ms = TURN_MS, over, held }: { ms?: number; over?: () => void; held?: () => void } = {}): () => void {
  const turn: Turn = { kind, start: () => start(() => end(turn)), held, over, ms, timer: undefined };
  waiting.push(turn);
  next();
  if (waiting.includes(turn) && [...running].some(t => t.kind === 'check')) turn.held?.();
  return () => end(turn);
}

/**
 * Does `work` at once, or, while a check runs or waits, when it has ended: for what a preview does before its own turn.
 * The function returned drops work that has not been done.
 */
export function outsideChecks(work: () => void): () => void {
  return askTurn('page', end => { work(); end(); });
}

/**
 * Checks an exercise in a turn of its own: the page as edited and then its variants, with no preview beside them.
 * Once `signal` is aborted the check is over: its turn ends at once (or its request is taken back), its frame goes, none
 * of its other runs starts, and it answers undefined.
 */
export async function checkInTurn(exercise: WebExercise, edited: WebFilesPart, run: WebRunner, signal?: AbortSignal): Promise<WebVerdict | undefined> {
  // As long as its runs may take one after another, and a turn's time for what comes before them (the compiler).
  const ms = WEB_LIMITS.timeoutMs * (1 + (exercise.variants?.length ?? 0)) + TURN_MS;
  let over!: () => void, begun = false, go!: () => void;
  const turn = new Promise<void>(begin => { go = begin; over = askTurn('check', () => { begun = true; begin(); }, { ms }); });
  const cancel = () => { over(); go(); };
  signal?.addEventListener('abort', cancel);
  try {
    // With no other check under way, this one begins with the press, as it did before there were turns.
    if (!begun) await turn;
    if (signal?.aborted) return undefined;
    const verdict = await checkWebExercise(exercise, edited, page => signal?.aborted ? Promise.reject(new Error('cancelled')) : run({ ...page, signal }));
    return signal?.aborted ? undefined : verdict;
  } finally { signal?.removeEventListener('abort', cancel); over(); }
}

/**
 * The checks of one exercise on the page, one at a time: a press while one runs does nothing. `cancel` stops the one that
 * runs or waits, for an answer that has changed since (`check` then answers undefined, however late its page is, so an
 * old result is never shown for a new answer); so does leaving the lesson, which leaves no preview there waiting.
 */
export function useCheckInTurn() {
  const current = useRef<AbortController | undefined>(undefined), [busy, setBusy] = useState(false);
  useLayoutEffect(() => () => { current.current?.abort(); current.current = undefined; }, []);
  return {
    busy,
    cancel() {
      if (!current.current) return;
      current.current.abort(); current.current = undefined;
      setBusy(false);
    },
    async check(exercise: WebExercise, edited: WebFilesPart, run: WebRunner): Promise<WebVerdict | undefined> {
      if (current.current) return undefined;
      const mine = current.current = new AbortController();
      setBusy(true);
      try { return await checkInTurn(exercise, edited, run, mine.signal); }
      finally { if (current.current === mine) { current.current = undefined; setBusy(false); } }
    },
  };
}
