import { useLayoutEffect, useRef } from 'react';
import { checkWebExercise, WEB_LIMITS, type WebExercise, type WebFilesPart, type WebRunner, type WebVerdict } from './lesson';

/*
 * FIX-CHECK-TURNS: who waits for whom among the frames of a lesson page. They all share the page's one thread, and the
 * 6 s a check has run on the wall clock, so on a slow device a check that ran while nine previews loaded ran out of time
 * with a correct answer (FE15 on GitHub, 2026-12-12: in that time the check's own page was hardly ever at work).
 *
 * - A check has the page to itself. It begins once the previews that are loading have reported, before any that have not
 *   begun, and they begin when it ends.
 * - Previews that run tests do so one at a time (FE-5: their tests click and type, and took the focus from each other).
 * - Every other preview begins at once, together with the others, unless a check runs or waits.
 * - Every turn has a limit of its own, so a frame that never answers holds up a check for one turn at most, and a check
 *   that never ends gives the page back.
 */
export const TURN_MS = 10_000;
export type TurnKind = 'check' | 'tests' | 'page';
interface Turn { kind: TurnKind; start: () => void; over?: () => void; ms: number; timer: ReturnType<typeof setTimeout> | undefined }

const running = new Set<Turn>();
let waiting: Turn[] = [];

const free = (kind: TurnKind) => ![...running].some(t => kind === 'page' ? t.kind === 'check' : kind === 'tests' ? t.kind !== 'page' : true);

function next() {
  // The first check that waits goes before every preview, and no preview begins while one waits.
  const check = waiting.find(t => t.kind === 'check');
  for (const turn of check ? [check] : [...waiting]) {
    if (!free(turn.kind)) continue;
    waiting = waiting.filter(t => t !== turn);
    running.add(turn);
    turn.timer = setTimeout(() => end(turn), turn.ms);
    turn.start();
  }
}
function end(turn: Turn) {
  clearTimeout(turn.timer);
  waiting = waiting.filter(t => t !== turn);
  if (running.delete(turn)) turn.over?.();
  next();
}

/**
 * Asks for a turn. `start` is called when it begins: before this returns, when nothing is in its way. The function
 * returned ends the turn (or takes the request back); `over` is called once when a turn that had begun is over, by its
 * end or by its limit `ms`.
 */
export function askTurn(kind: TurnKind, start: () => void, { ms = TURN_MS, over }: { ms?: number; over?: () => void } = {}): () => void {
  const turn: Turn = { kind, start, over, ms, timer: undefined };
  waiting.push(turn);
  next();
  return () => end(turn);
}

/**
 * Checks an exercise in a turn of its own: the page as edited and then its variants, with no preview loading beside them.
 * `asked` is given the function that ends the turn early.
 */
export async function checkInTurn(exercise: WebExercise, edited: WebFilesPart, run: WebRunner, asked?: (end: () => void) => void): Promise<WebVerdict> {
  // As long as its runs may take one after another, and a turn's time for what comes before them (the compiler).
  const ms = WEB_LIMITS.timeoutMs * (1 + (exercise.variants?.length ?? 0)) + TURN_MS;
  let over!: () => void, begun = false;
  const turn = new Promise<void>(begin => { over = askTurn('check', () => { begun = true; begin(); }, { ms }); });
  asked?.(over);
  // With nothing to wait for, the check begins with the press, as it did before there were turns.
  if (!begun) await turn;
  try { return await checkWebExercise(exercise, edited, run); } finally { over(); }
}

/**
 * `checkInTurn` for an exercise on the page. Its turn ends with the exercise: a learner who goes on to another lesson
 * while a check runs, or waits, does not leave the previews there waiting for it.
 */
export function useCheckInTurn() {
  const end = useRef<(() => void) | undefined>(undefined);
  // A layout effect: the exercise's is cleaned up before its preview's, whose end would otherwise begin the waiting check.
  useLayoutEffect(() => () => end.current?.(), []);
  return (exercise: WebExercise, edited: WebFilesPart, run: WebRunner) => checkInTurn(exercise, edited, run, over => { end.current = over; });
}
