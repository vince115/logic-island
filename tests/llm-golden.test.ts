import { describe, expect, it } from 'vitest';
import { goldenProblems, judge, movedTo, regression, report, type FaultsExplorer, type GoldenCase, type GoldenRun, type RegressionExplorer, type Sentence } from '@/lib/llm/golden';

const ask = (id: string, needs: string[], expected: string, must = false): GoldenCase => ({ id, kind: '規則', question: `問題 ${id}`, needs, expected, must, rules: [{ name: '答案', kind: 'contains', text: expected }] });
const say = (text: string, support?: string): Sentence => ({ text, support, reason: '理由' }), run = (passages: string[], ...answer: Sentence[]): GoldenRun => ({ passages, answer });
const base = { id: 'g', title: 't', description: 'd', passages: ['1', '2', '3'].map(id => ({ id, text: `段落 ${id}` })), cases: [ask('a', ['1'], '十本', true), ask('b', ['1', '2'], '五天'), ask('c', ['3'], '八點'), ask('d', ['2'], '可以'), ask('e', [], '不能回答')] };
const old = { id: 'old', label: '舊', changed: '原本', runs: { a: run(['1'], say('十本。', '1')), b: run(['1', '3'], say('三天。', '1')), c: run(['3'], say('五點。', '3')), d: run(['2'], say('不行。', '')), e: run([], say('不能回答這個。')) } };
const now = { id: 'new', label: '新', changed: '改了', runs: { ...old.runs, a: run(['1'], say('三本。', '')), b: run(['1', '2'], say('五天。', '2'), say('很快。', '')), d: run(['2'], say('可以。', '2')) } };
const faults: FaultsExplorer = { ...base, view: 'faults', versions: [old, now], version: 'old' }, change: RegressionExplorer = { ...base, view: 'regression', versions: [old, now], version: 'new', against: 'old' };
describe('golden questions (ENG-LLM-D, LLM24)', () => {
  it('what went wrong: not found, not followed, or followed and still wrong', () => {
    const r = report(faults, 'old'); expect(r.rows.map(x => x.fault)).toEqual([undefined, 'missed', 'source', 'ignored', undefined]); expect(r.faults).toEqual({ missed: 1, ignored: 1, source: 1 }); expect(r.right).toBe(2); expect(r.rows.map(x => x.recall)).toEqual([1, 0.5, 1, 1, undefined]); expect(r.recall).toBe(3.5 / 4); expect(r.faithful).toBe(3 / 4);
  });
  it('faithful is not right, and right is not faithful', () => { const [, b, c] = report(faults, 'new').rows; expect([c.faithful, c.right]).toEqual([1, false]); expect([b.faithful, b.right]).toEqual([0.5, true]); expect(judge(base.cases[4], run([], say('不能回答這個。')))).toMatchObject({ recall: undefined, faithful: undefined, right: true }); });
  it('what a change mends and breaks; a question that must stay right stops the release even where the total went up', () => {
    const r = regression(change, 'old', 'new'); expect(r.moves.map(m => m.move)).toEqual(['broken', 'fixed', 'wrong', 'fixed', 'right']); expect([r.before.right, r.now.right]).toEqual([2, 3]); expect(r.blocked.map(c => c.id)).toEqual(['a']); expect(r.release).toBe(false);
    const lax = { ...change, cases: change.cases.map(c => ({ ...c, must: false })) }; expect(regression(lax, 'old', 'new').release).toBe(true); expect(regression(lax, 'new', 'old').release).toBe(false); expect(movedTo(r, 'fixed')).toBe(2); expect(regression(change, 'old', 'old').release).toBe(true);
  });
  it('a lesson that cannot be', () => {
    expect(goldenProblems(faults)).toEqual([]); expect(goldenProblems(change)).toEqual([]);
    const without = (id: string, r: GoldenRun): FaultsExplorer => ({ ...faults, versions: [{ ...old, runs: { ...old.runs, [id]: r } }, now] });
    expect(goldenProblems(without('c', run(['3'], say('八點。', '3'))))).toEqual(['no answer is faithful and still wrong']); expect(goldenProblems(without('d', run(['2'], say('可以。', '2'))))).toHaveLength(1);
    expect(goldenProblems(without('a', run(['1'], say('十本。', '2'))))[0]).toContain('was not found'); expect(goldenProblems(without('a', run(['1'], { text: '十本。', support: '1', reason: ' ' })))[0]).toContain('no reason'); expect(goldenProblems(without('a', run(['9'], say('十本。', '')))).some(p => p.includes('not there'))).toBe(true); expect(goldenProblems({ ...change, against: 'new' })).toHaveLength(1); expect(goldenProblems({ ...faults, version: 'x' })).toEqual(['no version x']);
  });
});
