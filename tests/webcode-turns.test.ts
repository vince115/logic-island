import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { WEB_LIMITS, type WebRun, type WebRunner } from '@/lib/webcode/lesson';
import { askTurn, checkInTurn, outsideChecks, TURN_MS } from '@/lib/webcode/turns';
import { greetExercise } from './support/webcode-fixture';

/*
 * FIX-CHECK-TURNS: the frames of a lesson page share one thread, and a check's 6 s run on the wall clock, so a check
 * that runs while nine previews load can run out of time on a slow device (FE15 on GitHub, 2026-12-12). These are the
 * rules of who waits for whom (lib/webcode/turns.ts); the components are in tests/webcode-lesson-dom.test.tsx and the
 * real browser in e2e/preview-focus.spec.ts and e2e/check-turns.spec.ts.
 */
beforeEach(() => { vi.useFakeTimers(); });
// As the lesson page does when it goes away: every turn asked for is ended, so nothing is left for the next test.
const ends: (() => void)[] = [];
afterEach(() => { vi.runAllTimers(); for (const end of ends.splice(0)) end(); vi.useRealTimers(); });

/** Asks for a turn and writes its name down when it begins, and when a check stops it or keeps it waiting. */
function asker() {
  const began: string[] = [], held: string[] = [];
  const ask = (name: string, kind: Parameters<typeof askTurn>[0], ms?: number) => {
    const end = askTurn(kind, () => began.push(name), { ms, held: kind === 'check' ? undefined : () => held.push(name) });
    ends.push(end);
    return end;
  };
  return { began, held, ask };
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
  it('begins at once and stops the previews that are loading: they start over when it ends, before those that had not begun', () => {
    const { began, ask } = asker();
    ask('page 1', 'page'); ask('tests 1', 'tests'); ask('tests 2', 'tests'); ask('page 2', 'page');
    const end = ask('check', 'check');
    expect(began).toEqual(['page 1', 'tests 1', 'page 2', 'check']);
    ask('page 3', 'page');
    end();
    expect(began.slice(4)).toEqual(['page 1', 'tests 1', 'page 2', 'page 3']);
  });
  it('tells every preview it stops or keeps waiting, and none that waits for another page\'s tests only', () => {
    const { began, held, ask } = asker();
    ask('page', 'page'); ask('tests 1', 'tests'); ask('tests 2', 'tests');
    expect(held).toEqual([]);
    const end = ask('check', 'check'); ask('check 2', 'check');
    expect(held).toEqual(['page', 'tests 1', 'tests 2']);
    ask('asked meanwhile', 'page');
    expect(held.slice(3)).toEqual(['asked meanwhile']);
    end();
    // The second check has the page at once: none of them began in between.
    expect(began).toEqual(['page', 'tests 1', 'check', 'check 2']);
  });
  it('leaves alone a preview that has loaded', () => {
    const { began, held, ask } = asker();
    ask('page', 'page')();
    ask('check', 'check')();
    expect([began, held]).toEqual([['page', 'check'], []]);
  });
  it('stops a preview that has outrun its turn too, since it is still loading; it goes on afterwards', () => {
    const { began, held, ask } = asker();
    const slow = ask('slow', 'tests'); ask('tests', 'tests');
    vi.advanceTimersByTime(TURN_MS);
    expect(began).toEqual(['slow', 'tests']);
    const end = ask('check', 'check');
    expect([began.at(-1), held]).toEqual(['check', ['slow', 'tests']]);
    end();
    expect(began.slice(3)).toEqual(['slow']);
    slow();
    expect(began.slice(3)).toEqual(['slow', 'tests']);
  });
  it('does not wait for previews that are stuck, however many there are', () => {
    const { began, ask } = asker();
    for (let i = 0; i < 5; i++) ask(`page ${i}`, 'page');
    ask('tests 1', 'tests'); ask('tests 2', 'tests');
    ask('check', 'check');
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

describe('what a preview does before its own turn (taking in its compiled files, building its document)', () => {
  it('is done at once when no check runs or waits, beside the previews that load, and is not waited for itself', () => {
    const { began, ask } = asker();
    const page = ask('page', 'page');
    outsideChecks(() => began.push('work'));
    page();
    ask('check', 'check');
    expect(began).toEqual(['page', 'work', 'check']);
  });
  it('waits while a check runs, and for one that waits; then all of it is done once, in order', () => {
    const { began, ask } = asker();
    const first = ask('check 1', 'check'), second = ask('check 2', 'check');
    outsideChecks(() => began.push('work 1'));
    first();
    outsideChecks(() => began.push('work 2'));
    expect(began).toEqual(['check 1', 'check 2']);
    second();
    expect(began).toEqual(['check 1', 'check 2', 'work 1', 'work 2']);
    // It is over as soon as it is done: no later check has it done again.
    ask('check 3', 'check')();
    expect(began).toEqual(['check 1', 'check 2', 'work 1', 'work 2', 'check 3']);
  });
  it('is dropped when it is no longer wanted', () => {
    const { began, ask } = asker();
    const check = ask('check', 'check'), drop = outsideChecks(() => began.push('gone'));
    outsideChecks(() => began.push('work'));
    drop(); check();
    expect(began).toEqual(['check', 'work']);
  });
  it('may ask for the turn of the page it prepared, which begins once', () => {
    const { began, ask } = asker();
    const check = ask('check', 'check');
    for (const name of ['a', 'b', 'c']) outsideChecks(() => { began.push(`work ${name}`); ask(`page ${name}`, 'page'); });
    check();
    expect([...began].sort()).toEqual(['check', 'page a', 'page b', 'page c', 'work a', 'work b', 'work c']);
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
  it('that a check stops is over then, before the preview is taken away, and over again when it has started over', () => {
    const said: string[] = [], { ask } = asker();
    const page = askTurn('tests', () => said.push('start'), { over: () => said.push('over'), held: () => said.push('stop') });
    const check = ask('check', 'check');
    expect(said).toEqual(['start', 'over', 'stop']);
    check(); page();
    expect(said).toEqual(['start', 'over', 'stop', 'start', 'over']);
    // One that had outrun its turn is not over a second time.
    const late = askTurn('page', () => said.push('late'), { over: () => said.push('late over'), held: () => said.push('late stop') });
    vi.advanceTimersByTime(TURN_MS);
    const again = ask('check', 'check');
    late(); again();
    expect(said.slice(5)).toEqual(['late', 'late over', 'late stop']);
  });
});

describe('checking an exercise in its turn', () => {
  const passed = (steps: readonly unknown[]): WebRun => ({ results: steps.map(() => ({ ok: true })), console: [] }) as unknown as WebRun;
  it('runs the page and its variants in one turn, begun with the press, and the previews go on afterwards', async () => {
    const { began, ask } = asker(), exercise = greetExercise();
    ask('loading', 'page');
    const run: WebRunner = page => { began.push('run'); return Promise.resolve(passed(page.steps)); };
    const checked = checkInTurn(exercise, exercise.solution, run);
    expect(began).toEqual(['loading', 'run']);
    ask('waiting', 'page');
    expect((await checked)!.ok).toBe(true);
    expect(began).toEqual(['loading', 'run', 'run', 'loading', 'waiting']);
  });
  it('gives the page back when its runs fail too', async () => {
    const { began, ask } = asker(), exercise = greetExercise();
    const checked = checkInTurn(exercise, exercise.solution, () => Promise.reject(new Error('timeout')));
    ask('waiting', 'page');
    expect((await checked)!.ok).toBe(false);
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

describe('a check that is cancelled', () => {
  it('ends its turn at once, starts none of its other runs, and answers nothing', async () => {
    const { began, ask } = asker(), exercise = { ...greetExercise(), variants: [...greetExercise().variants!, ...greetExercise().variants!] };
    expect(exercise.variants.length).toBeGreaterThan(1);
    const given: (AbortSignal | undefined)[] = [], cancel = new AbortController();
    let late!: (r: WebRun) => void;
    const checked = checkInTurn(exercise, exercise.solution, page => { began.push('run'); given.push(page.signal); return new Promise(r => { late = r; }); }, cancel.signal);
    ask('waiting', 'page');
    expect(began).toEqual(['run']);
    cancel.abort();
    expect(began).toEqual(['run', 'waiting']);
    expect(given.map(s => s?.aborted)).toEqual([true]);
    // Its page answers all the same, too late.
    late({ results: [] } as unknown as WebRun);
    expect(await checked).toBeUndefined();
    expect(began).toEqual(['run', 'waiting']);
  });
  it('never begins when it was still waiting for another check, and holds up nothing', async () => {
    const { began, ask } = asker(), cancel = new AbortController(), exercise = greetExercise();
    const end = ask('check', 'check');
    const waited = checkInTurn(exercise, exercise.solution, () => { began.push('run'); return new Promise(() => {}); }, cancel.signal);
    ask('page', 'page');
    cancel.abort();
    expect(await waited).toBeUndefined();
    end();
    expect(began).toEqual(['check', 'page']);
  });
});

describe('the limits', () => {
  it('are the ones a check had before: 6 s for a run, and 10 s for a turn', () => {
    expect([WEB_LIMITS.timeoutMs, TURN_MS]).toEqual([6000, 10_000]);
  });
});
