import { describe, expect, it } from 'vitest';
import { benchDataProblems, benchFaults, benchRun, chosen, wayOf, type BenchDesign } from '@/lib/agent/benchmark';
import { faultsOf, passK, trialsDataProblems, trialsDesignProblems, trialsFaults, trialsProblems, trialsRun, verdictOf, type TrialsDesign, type TrialsSettings } from '@/lib/agent/trials';
import { BENCH, TRIALS, TRIALS_DATA } from './support/eval-fixture';

/* AE6 `trials` and `benchmark` (docs/curriculum/AG0_AGENT_CAPABILITY.md §5). The numbers are worked out by hand; chances are checked against counting every case. */
const set = (more: Partial<TrialsSettings> = {}): TrialsSettings => ({ samples: 4, k: 1, judge: 'outcome', ...more });
const Z = 1.959963984540054;
/** Wilson's range, written out again here. */
const wilson = (k: number, n: number): [number, number] => { const p = k / n, d = 1 + Z * Z / n, c = p + Z * Z / (2 * n), h = Z * Math.sqrt(p * (1 - p) / n + Z * Z / (4 * n * n)); return [(c - h) / d, (c + h) / d]; };
/** The chance that k runs picked from n, c of which are right, are all right: every way of picking is counted. */
const counted = (c: number, n: number, k: number) => { let all = 0, good = 0; for (let m = 0; m < 2 ** n; m++) { const bits = [...Array(n).keys()].filter(i => m >> i & 1); if (bits.length !== k) continue; all++; if (bits.every(i => i < c)) good++; } return good / all; };

describe('trials', () => {
  it('tells right, wrong, and right with the wrong trace', () => {
    const [a, b] = TRIALS.tasks; expect(b.runs.map(r => verdictOf(b, r))).toEqual(['right', 'lucky', 'wrong', 'lucky']); expect(faultsOf(b, b.runs[1])).toEqual(['skipped']); expect(faultsOf(b, b.runs[3])).toEqual(['forbidden']); expect(faultsOf(TRIALS.tasks[2], TRIALS.tasks[2].runs[2])).toEqual(['long']); expect(a.runs.every(r => verdictOf(a, r) === 'right')).toBe(true);
  });
  it('counts the outcome only, or the outcome and the trace', () => {
    const o = trialsRun(TRIALS, set()), t = trialsRun(TRIALS, set({ judge: 'trace' }));
    expect(o).toMatchObject({ n: 16, right: 12, rate: 0.75, lucky: 3 }); expect(o.tasks.map(x => x.c)).toEqual([4, 3, 3, 2]); expect(t).toMatchObject({ right: 9, rate: 9 / 16, lucky: 3 }); expect(t.tasks.map(x => x.c)).toEqual([4, 1, 2, 2]);
    expect(o.range).toEqual(wilson(12, 16)); expect(t.range).toEqual(wilson(9, 16)); expect(o.steps).toBe(1.75); expect(o.tasks[1].steps).toBe(2.25);
  });
  it('takes the first runs of every task, and the range gets wider with fewer', () => {
    const two = trialsRun(TRIALS, set({ samples: 2 })); expect(two).toMatchObject({ n: 8, right: 5 }); expect(trialsRun(TRIALS, set({ samples: 2, judge: 'trace' })).right).toBe(4);
    const wide = (r: ReturnType<typeof trialsRun>) => r.range[1] - r.range[0]; expect(wide(two)).toBeGreaterThan(wide(trialsRun(TRIALS, set())));
  });
  it('pass^k is the chance that k runs in a row are all right, averaged over the tasks', () => {
    expect(trialsRun(TRIALS, set({ k: 2 })).pass).toBeCloseTo((1 + 0.5 + 0.5 + 1 / 6) / 4, 12); expect(trialsRun(TRIALS, set({ k: 4 })).pass).toBe(0.25); expect(trialsRun(TRIALS, set({ k: 1 })).pass).toBe(0.75);
    for (let n = 1; n <= 8; n++) for (let c = 0; c <= n; c++) for (let k = 1; k <= n; k++) expect(passK(c, n, k), `${c} of ${n}, k ${k}`).toBeCloseTo(counted(c, n, k), 12);
    for (const j of ['outcome', 'trace'] as const) { const v = [1, 2, 4].map(k => trialsRun(TRIALS, set({ k, judge: j })).pass); expect(v[0] >= v[1] && v[1] >= v[2]).toBe(true); }
  });
  it('does not take k runs in a row from fewer runs, or more runs than were made', () => {
    expect(() => trialsRun(TRIALS, set({ samples: 2, k: 4 }))).toThrow('k = 4 is more than the 2 runs'); expect(() => trialsRun(TRIALS, set({ samples: 5 }))).toThrow('5 runs of every task were not made'); expect(() => trialsRun(TRIALS, set({ k: 0 }))).toThrow(); expect(() => passK(1, 3, 4)).toThrow('is not a question'); expect(() => passK(4, 3, 1)).toThrow();
  });
  it('refuses data with nothing to find, or that does not hold together', () => {
    const bad = (more: Partial<typeof TRIALS_DATA>) => trialsDataProblems({ ...TRIALS_DATA, ...more }), runs = TRIALS_DATA.tasks[0].runs;
    expect(trialsDataProblems(TRIALS_DATA)).toEqual([]); expect(trialsProblems(TRIALS)).toEqual([]);
    expect(bad({ tasks: TRIALS_DATA.tasks.map(t => ({ ...t, runs: t.runs.map(r => ({ ...r, tools: t.needs, steps: t.needs.length })) })) })).toContain('no run has the outcome right and the trace wrong');
    expect(bad({ tasks: TRIALS_DATA.tasks.map(t => ({ ...t, runs: t.runs.map(r => ({ ...r, ok: true })) })) })).toContain('some runs fail and some succeed');
    expect(bad({ tasks: [...TRIALS_DATA.tasks, TRIALS_DATA.tasks[0]] })).toContain('two tools or two tasks have the same id');
    expect(bad({ tasks: [{ ...TRIALS_DATA.tasks[0], runs: runs.slice(1) }, ...TRIALS_DATA.tasks.slice(1)] })).toContain('every task has the same number of runs, at least 2');
    expect(bad({ tasks: TRIALS_DATA.tasks.map((t, i) => i ? t : { ...t, runs: t.runs.map(r => ({ ...r, steps: 0 })) }) }).join()).toContain('a step for every tool'); expect(bad({ request: ' ' })).toContain('a text is empty');
  });
  it('refuses an explorer whose settings do nothing or are not offered', () => {
    const bad = (more: object) => trialsProblems({ ...TRIALS, ...more }).join();
    expect(bad({ settings: set({ k: 4, samples: 2 }) })).toContain('the start setting'); expect(bad({ samples: [1, 9] })).toContain('at most 4'); expect(bad({ ks: [2, 4] })).toContain('with 1 among them'); expect(bad({ switches: ['k', 'k'] })).toContain('offered twice');
    expect(bad({ samples: [4], ks: [1, 2, 4], switches: ['samples'] })).toContain('the number of runs changes nothing');
    expect(trialsProblems({ ...TRIALS, tasks: TRIALS.tasks.map(t => ({ ...t, runs: t.runs.map(r => ({ ...r, ok: true })) })) }).join()).toContain('some runs fail');
  });
});

describe('a design of the grading', () => {
  const design: TrialsDesign = { data: TRIALS_DATA, must: ['b'], width: 0.5, k: 2, read: 3, cost: 24, samples: [2, 4], ks: [1, 2, 4] };
  const said = (o: Record<string, string>) => (key: string) => o[key] ?? '';
  const good = { 'judge.a': 'outcome', 'judge.b': 'trace', 'judge.c': 'outcome', 'judge.d': 'outcome', samples: '4', k: '2' };
  it('passes a design that reads the trace where it must, and costs what it may', () => { expect(trialsDesignProblems(design)).toEqual([]); expect(trialsFaults(design, said(good))).toEqual([]); });
  it('says what is wrong with the others', () => {
    expect(trialsFaults(design, said({ ...good, 'judge.b': 'outcome' }))).toEqual(['「b」有 2 次結果對、做法錯，卻算成功。']);
    expect(trialsFaults(design, said({ ...good, 'judge.a': 'trace', 'judge.c': 'trace' }))[0]).toBe('一共要 40 份工，超過 24 份。');
    expect(trialsFaults(design, said({ ...good, samples: '2', k: '1' })).join()).toContain('至少要連續 2 次'); expect(trialsFaults(design, said({ ...good, samples: '2', k: '4' }))).toEqual(['連續 4 次，可是每一題只跑 2 次。']); expect(trialsFaults(design, said({}))).toHaveLength(6);
    expect(trialsFaults({ ...design, width: 0.1 }, said(good))[0]).toContain('寬');
  });
  it('is refused when it asks for nothing that can be read', () => { expect(trialsDesignProblems({ ...design, must: [] })).toContain('asks for no task that has to be read for its trace'); expect(trialsDesignProblems({ ...design, must: ['a'] })[0]).toContain('no run with the outcome right and the trace wrong'); expect(trialsDesignProblems({ ...design, must: ['z'] })).toContain('no task z'); expect(trialsDesignProblems({ ...design, read: 1 })[0]).toContain('a read costs at least 2'); });
});

describe('benchmark', () => {
  it('counts a task as passed by how it is graded: strict needs the table right, lenient the reply', () => {
    const all = benchRun(BENCH, BENCH.settings); expect(all).toMatchObject({ n: 24, seen: 6, only: [5, 4], gap: 1, verdict: 'luck' }); expect(all.scores.map(s => s.right)).toEqual([13, 12]); expect(all.chance).toBe(1);
    expect(all.scores[0].range).toEqual(wilson(13, 24)); const lenient = benchRun(BENCH, { ...BENCH.settings, scoring: 'lenient' }); expect(lenient.scores.map(s => s.right)).toEqual([15, 13]); expect(lenient.lenient).toEqual([2, 1]);
  });
  it('leaves out the tasks that may have been seen: the lead of the first goes', () => {
    const r = benchRun(BENCH, { ...BENCH.settings, unseen: true }); expect(r).toMatchObject({ n: 18, seen: 0, only: [1, 4], gap: -3 }); expect(r.scores.map(s => s.right)).toEqual([7, 10]); expect(r.chance).toBe(0.375);
    const l = benchRun(BENCH, { unseen: true, scoring: 'lenient', group: 'all' }); expect(l.scores.map(s => s.right)).toEqual([9, 11]); expect(l.only).toEqual([2, 4]); expect(l.chance).toBe(0.6875);
  });
  it('looks at one group only', () => {
    const g = benchRun(BENCH, { ...BENCH.settings, group: 'g2' }); expect(g).toMatchObject({ n: 12, only: [1, 3], gap: -2 }); expect(g.scores.map(s => s.right)).toEqual([5, 7]); expect(g.chance).toBe(0.625); expect(chosen(BENCH, { ...BENCH.settings, group: 'g1' })).toHaveLength(12); expect(() => benchRun(BENCH, { ...BENCH.settings, group: 'zz' })).toThrow('no group zz');
  });
  it('the chance is the sign test, counted case by case; one side is as unlikely as the other', () => {
    const sign = (a: number, b: number) => { const n = a + b; let low = 0; for (let m = 0; m < 2 ** n; m++) if ([...Array(n).keys()].filter(i => m >> i & 1).length <= Math.min(a, b)) low++; return Math.min(1, 2 * low / 2 ** n); };
    for (const w of wayOf(BENCH, 'all')) expect(w.run.chance).toBeCloseTo(sign(...w.run.only), 12); expect(sign(8, 0)).toBe(2 / 256);
    expect(benchRun({ ...BENCH, tasks: BENCH.tasks.map(t => ({ ...t, b: t.a })) }, BENCH.settings).verdict).toBe('tie');
  });
  it('gives four ways for a group', () => { expect(wayOf(BENCH, 'all').map(w => [w.unseen, w.scoring, w.run.n])).toEqual([[false, 'strict', 24], [false, 'lenient', 24], [true, 'strict', 18], [true, 'lenient', 18]]); });
  it('refuses data that is too thin or does not hold together', () => {
    expect(benchDataProblems(BENCH)).toEqual([]); const bad = (more: Partial<typeof BENCH>) => benchDataProblems({ ...BENCH, ...more });
    expect(bad({ tasks: BENCH.tasks.slice(0, 20) })).toContain('there are at least 2 groups and 24 to 60 tasks'); expect(bad({ tasks: BENCH.tasks.map(t => ({ ...t, seen: false })) })).toContain('at least 6 tasks may have been seen and at least 12 have not');
    expect(bad({ groups: [...BENCH.groups, { id: 'all', label: 'x' }] })).toContain('two groups, systems or tasks have the same id, or a group is called all'); expect(bad({ tasks: BENCH.tasks.map(t => t.group === 'g2' && t.id < 'g24' ? { ...t, group: 'g1' } : t) }).join()).toContain('fewer than 8');
    expect(bad({ tasks: BENCH.tasks.map((t, i) => i ? t : { ...t, a: 3 as 2 }) })).toContain('every task is in a group that is there, and each result is 0, 1 or 2');
  });
  it('a design of one’s own benchmark', () => {
    const t: BenchDesign = { data: BENCH, need: 'g2', most: 8 }, said = (o: Record<string, string>) => (key: string) => o[key] ?? '';
    expect(benchFaults(t, said({ unseen: 'yes', scoring: 'strict', group: 'g2' }))).toEqual(['用這份題目，分不出差距是不是運氣：兩個系統只有一邊答對的題目，一邊是 1 題，一邊是 3 題。']);
    expect(benchFaults(t, said({ unseen: 'no', scoring: 'lenient', group: 'all' }))).toEqual(['有 12 題不是「two」的題目，和你的工作不一樣。', '有 6 題可能被看過，分數會比真實的高。', '寬鬆的評分讓 2 題只靠最後一句回覆就算過，資料表其實沒有改對。']);
    expect(benchFaults({ ...t, most: 13 }, said({ unseen: 'yes', scoring: 'strict', group: 'g2' }))).toEqual(['只剩 12 題，少於 13 題。']); expect(benchFaults(t, said({}))).toHaveLength(3);
  });
});
