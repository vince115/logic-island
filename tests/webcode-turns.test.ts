import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { WEB_LIMITS, type WebRun, type WebRunner } from '@/lib/webcode/lesson';
import { askTurn, checkInTurn, TURN_MS } from '@/lib/webcode/turns';
import { greetExercise } from './support/webcode-fixture';

/*
 * FIX-CHECK-TURNS: the frames of a lesson page share one thread, and a check's 6 s run on the wall clock, so a check
 * that runs while nine previews load can run out of time on a slow device (FE15 on GitHub, 2026-12-12). These are the
 * rules of who waits for whom (lib/webcode/turns.ts); the components are in tests/webcode-lesson-dom.test.tsx and the
 * real browser in e2e/preview-focus.spec.ts and e2e/check-turns.spec.ts.
 */
beforeEach(() => { vi.useFakeTimers(); });
// Every turn has an end of its own, so nothing is left for the next test.
afterEach(() => { vi.runAllTimers(); vi.useRealTimers(); });

/** Asks for a turn and writes its name down when it begins. */
function asker() {
  const began: string[] = [];
  const ask = (name: string, kind: Parameters<typeof askTurn>[0], ms?: number) => askTurn(kind, () => began.push(name), { ms });
  return { began, ask };
}

describe('previews', () => {
  it('without tests begin at once and all together, as they did before there were turns', () => {
    const { began, ask } = asker();
    for (let i = 0; i < 9; i++) ask(`page ${i}`, 'page');
    expect(began).toEqual(Array.from({ length: 9 }, (_, i) => `page ${i}`));
  });
  it('that run tests take turns among themselves, in order, and hold up no other preview', () => {
    const { began, ask } = asker();
    const first = ask('tests 1', 'tests');
    ask('tests 2', 'tests'); ask('page', 'page');
    expect(began).toEqual(['tests 1', 'page']);
    first();
    expect(began).toEqual(['tests 1', 'page', 'tests 2']);
  });
  it('that begin no more (the learner went on, the page was run again) are no longer waited for', () => {
    const { began, ask } = asker();
    const check = ask('check', 'check'), gone = ask('gone', 'page');
    ask('page', 'page');
    gone(); check();
    expect(began).toEqual(['check', 'page']);
  });
});

describe('a check', () => {
  it('waits for the previews that are loading, not for those that have not begun', () => {
    const { began, ask } = asker();
    const a = ask('page 1', 'page'), b = ask('page 2', 'page');
    ask('check', 'check'); ask('page 3', 'page');
    a();
    expect(began).toEqual(['page 1', 'page 2']);
    b();
    expect(began).toEqual(['page 1', 'page 2', 'check']);
  });
  it('goes before the previews that wait for a turn with their tests', () => {
    const { began, ask } = asker();
    const first = ask('tests 1', 'tests');
    ask('tests 2', 'tests'); ask('tests 3', 'tests'); ask('check', 'check');
    first();
    expect(began).toEqual(['tests 1', 'check']);
  });
  it('waits at most one turn for previews that are stuck, however many there are', () => {
    const { began, ask } = asker();
    for (let i = 0; i < 5; i++) ask(`page ${i}`, 'page');
    ask('tests 1', 'tests'); ask('tests 2', 'tests');
    vi.advanceTimersByTime(1000);
    ask('check', 'check');
    vi.advanceTimersByTime(TURN_MS - 1001);
    expect(began).not.toContain('check');
    vi.advanceTimersByTime(1);
    expect(began.at(-1)).toBe('check');
    expect(began).not.toContain('tests 2');
  });
  it('has the page to itself: every preview waits until it ends, and then every one goes on', () => {
    const { began, ask } = asker();
    const end = ask('check', 'check');
    ask('page 1', 'page'); const tests = ask('tests 1', 'tests'); ask('page 2', 'page'); ask('tests 2', 'tests');
    expect(began).toEqual(['check']);
    end();
    expect(began).toEqual(['check', 'page 1', 'tests 1', 'page 2']);
    tests();
    expect(began.at(-1)).toBe('tests 2');
  });
  it('waits for the check before it', () => {
    const { began, ask } = asker();
    const first = ask('check 1', 'check');
    ask('page', 'page'); ask('check 2', 'check');
    first();
    expect(began).toEqual(['check 1', 'check 2']);
  });
  it('that never ends gives the page back after its own limit', () => {
    const { began, ask } = asker();
    ask('check', 'check', 5000); ask('page', 'page');
    vi.advanceTimersByTime(4999);
    expect(began).toEqual(['check']);
    vi.advanceTimersByTime(1);
    expect(began).toEqual(['check', 'page']);
  });
});

describe('a turn', () => {
  it('is over once, by its end or its limit, and ending it again changes nothing', () => {
    const over: string[] = [], { began, ask } = asker();
    const a = askTurn('tests', () => began.push('a'), { over: () => over.push('a') });
    ask('b', 'tests'); ask('c', 'tests');
    a(); a();
    expect([began, over]).toEqual([['a', 'b'], ['a']]);
    vi.advanceTimersByTime(TURN_MS);
    expect(began).toEqual(['a', 'b', 'c']);
    const waits = askTurn('tests', () => began.push('d'), { over: () => over.push('d') });
    waits();
    expect(over).toEqual(['a']);
  });
});

describe('checking an exercise in its turn', () => {
  const passed = (steps: readonly unknown[]): WebRun => ({ results: steps.map(() => ({ ok: true })), console: [] }) as unknown as WebRun;
  it('runs the page and its variants in one turn, and the previews go on afterwards', async () => {
    const { began, ask } = asker(), exercise = greetExercise();
    const preview = ask('loading', 'page');
    const run: WebRunner = page => { began.push('run'); return Promise.resolve(passed(page.steps)); };
    const checked = checkInTurn(exercise, exercise.solution, run);
    ask('waiting', 'page');
    await vi.advanceTimersByTimeAsync(0);
    expect(began).toEqual(['loading']);
    preview();
    expect((await checked).ok).toBe(true);
    expect(began).toEqual(['loading', 'run', 'run', 'waiting']);
  });
  it('gives the page back when its runs fail too', async () => {
    const { began, ask } = asker(), exercise = greetExercise();
    const checked = checkInTurn(exercise, exercise.solution, () => Promise.reject(new Error('timeout')));
    ask('waiting', 'page');
    expect((await checked).ok).toBe(false);
    expect(began).toEqual(['waiting']);
  });
  it('keeps its turn as long as its runs may take, and gives the page back should one never answer', async () => {
    const { began, ask } = asker(), exercise = greetExercise(), most = WEB_LIMITS.timeoutMs * (1 + exercise.variants!.length);
    void checkInTurn(exercise, exercise.solution, () => new Promise(() => {}));
    ask('waiting', 'page');
    await vi.advanceTimersByTimeAsync(most);
    expect(began).toEqual([]);
    await vi.advanceTimersByTimeAsync(TURN_MS);
    expect(began).toEqual(['waiting']);
  });
});

describe('the limits', () => {
  it('are the ones a check had before: 6 s for a run, and 10 s for a turn', () => {
    expect([WEB_LIMITS.timeoutMs, TURN_MS]).toEqual([6000, 10_000]);
  });
});
