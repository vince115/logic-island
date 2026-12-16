import { describe, expect, it } from 'vitest';
import { flips, gradeProblems, judgeCount, range95, scoresRun, splitChance, verdict, Z95, type JudgeExplorer, type JudgePair, type ScoreCase, type ScoresExplorer } from '@/lib/llm/scores';

const choose = (n: number, k: number): number => k === 0 ? 1 : choose(n, k - 1) * (n - k + 1) / k;
describe('how far a score can be trusted (ENG-LLM-D, LLM20)', () => {
  it('the range: the numbers of the specification, and its ends by their definition', () => {
    const percent = (k: number, n: number) => range95(k, n).map(v => Math.round(v * 100)); expect([percent(8, 10), percent(9, 10), percent(80, 100)]).toEqual([[49, 94], [60, 98], [71, 87]]);
    // An end is a share from which the score found is exactly 1.96 of its own standard deviations away.
    for (const [k, n] of [[1, 7], [8, 10], [15, 20], [7, 12], [80, 100], [499, 500]]) for (const end of range95(k, n)) expect(Math.abs(k / n - end)).toBeCloseTo(Z95 * Math.sqrt(end * (1 - end) / n), 12);
    expect(range95(0, 5)[0]).toBe(0); expect(range95(5, 5)[1]).toBe(1); expect(() => range95(6, 5)).toThrow('not a share'); expect(() => range95(0, 0)).toThrow('not a share');
  });
  it('the range holds the true share about 95 times in 100, counted over every possible score', () => {
    const n = 40, shares = Array.from({ length: 81 }, (_, i) => 0.1 + i / 100), held = shares.map(p => { let sum = 0; for (let k = 0; k <= n; k++) { const [low, high] = range95(k, n); if (low <= p && p <= high) sum += choose(n, k) * p ** k * (1 - p) ** (n - k); } return sum; });
    const mean = held.reduce((s, v) => s + v, 0) / held.length; expect(mean).toBeGreaterThan(0.94); expect(mean).toBeLessThan(0.965); expect(Math.min(...held)).toBeGreaterThan(0.9);
  });
  it('the split: the numbers of the specification, and every way the questions could fall', () => {
    expect([splitChance(6, 1), splitChance(8, 1), splitChance(0, 0), splitChance(5, 5)]).toEqual([0.125, 0.0390625, 1, 1]);
    for (const [a, b] of [[0, 5], [1, 6], [2, 4], [3, 3], [5, 4], [9, 1]]) { const n = a + b, gap = Math.abs(a - b); let as = 0; for (let m = 0; m < 2 ** n; m++) { let ones = 0; for (let i = 0; i < n; i++) ones += m >> i & 1; if (Math.abs(2 * ones - n) >= gap) as++; } expect(splitChance(a, b), `${a}:${b}`).toBeCloseTo(as / 2 ** n, 12); expect(splitChance(b, a)).toBe(splitChance(a, b)); }
  });
});
const CASE = (i: number): ScoreCase => ({ id: `${i}`, input: `q${i}`, expected: `${i}`, seen: i < 4, rules: [{ name: '答案', kind: 'equals', text: `${i}` }] });
const cases = Array.from({ length: 10 }, (_, i) => CASE(i)), wrong = (...ids: number[]) => Object.fromEntries(cases.map((c, i) => [c.id, ids.includes(i) ? 'x' : c.expected]));
const x: ScoresExplorer = { view: 'scores', id: 's', title: 't', description: 'd', cases, models: [{ id: 'a', label: '甲', answers: wrong(5, 6, 7) }, { id: 'b', label: '乙', answers: wrong(0, 1, 2, 3, 7) }] };
describe('two models on the same questions', () => {
  it('counts who is right, and without the questions that may have been seen', () => {
    const all = scoresRun(x, 'all'), fresh = scoresRun(x, 'unseen'); expect([all.scores.map(s => s.right), all.only, fresh.scores.map(s => `${s.right}/${s.of}`), fresh.only]).toEqual([[7, 5], [4, 2], ['3/6', '5/6'], [0, 2]]); expect(all.chance).toBe(splitChance(4, 2));
  });
  it('refuses what a lesson may not have', () => {
    expect(gradeProblems(x)).toEqual([]); const bad = (over: Partial<ScoresExplorer>, re: RegExp) => expect(gradeProblems({ ...x, ...over }).join('\n')).toMatch(re);
    bad({ cases: cases.slice(1) }, /10 to 24/); bad({ cases: cases.map(c => ({ ...c, seen: false })) }, /may have been seen/); bad({ cases: [{ ...cases[0], expected: '7' }, ...cases.slice(1)] }, /its own right answer breaks/); bad({ models: [x.models[0], { ...x.models[1], answers: { ...x.models[1].answers, 0: ' ' } }] }, /no answer to 0/);
    bad({ models: [x.models[0], { ...x.models[1], answers: { ...x.models[1].answers, z: '1' } }] }, /answers z/); bad({ models: [x.models[0], { ...x.models[1], answers: wrong() }] }, /everything right/); bad({ models: [x.models[0], x.models[0]] }, /two models/);
  });
});
describe('a model as the judge', () => {
  const pair = (id: string, human: 0 | 1, judge: [0 | 1, 0 | 1]): JudgePair => ({ id, question: 'q', answers: ['a', 'b'], human, judge, note: 'n' });
  const j: JudgeExplorer = { view: 'judge', id: 'j', title: 't', description: 'd', prompt: 'p', pairs: [pair('1', 0, [0, 0]), pair('2', 1, [0, 1]), pair('3', 0, [0, 1]), pair('4', 0, [1, 1]), pair('5', 1, [1, 1])] };
  it('the same question in both orders: what flips, what agrees, and how often the first one shown is taken', () => {
    expect(j.pairs.map(flips)).toEqual([false, true, true, false, false]); expect(judgeCount(j, 'first')).toEqual({ pairs: 5, flips: 2, decided: 5, agree: 3, first: 7 }); expect(judgeCount(j, 'swapped')).toMatchObject({ decided: 5, agree: 3 }); expect(judgeCount(j, 'both')).toMatchObject({ decided: 3, agree: 2 }); expect(verdict(j.pairs[1], 'both')).toBeUndefined();
    const fair = { ...j, pairs: j.pairs.map(p => ({ ...p, judge: [p.human, p.human] as [0 | 1, 0 | 1] })) }; expect(judgeCount(fair, 'both').first).toBe(5);
  });
  it('refuses what a lesson may not have', () => {
    expect(gradeProblems(j)).toEqual([]); const bad = (pairs: JudgePair[], re: RegExp) => expect(gradeProblems({ ...j, pairs }).join('\n')).toMatch(re);
    bad(j.pairs.slice(1), /5 to 12/); bad(j.pairs.map(p => ({ ...p, judge: [p.judge[0], p.judge[0]] as [0 | 1, 0 | 1] })), /changes nothing/); bad(j.pairs.map(p => p.id === '4' ? { ...p, human: 1 } : p), /always right/); bad([{ ...j.pairs[0], answers: ['a', 'a'] }, ...j.pairs.slice(1)], /the same/); bad([{ ...j.pairs[0], note: '' }, ...j.pairs.slice(1)], /empty/); expect(gradeProblems({ ...j, prompt: ' ' })).toEqual(['the judge is asked nothing']);
  });
});
