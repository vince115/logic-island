import { describe, expect, it } from 'vitest';
import { changes, checkVersion, evalProblems, lengthOf, meets, passedCount, ruleNames, ruleText, type Rule, type VersionsExplorer } from '@/lib/llm/evals';

/* ENG-LLM-D: rules, what passes, and what changed between two versions. */
const rule = (r: object) => ({ name: 'r', ...r }) as Rule;
const x: VersionsExplorer = {
  view: 'versions', id: 'v', title: 't', description: 'd', version: 'a', against: 'b',
  cases: [
    { id: '1', input: 'i', expected: 'yes', rules: [{ name: 'form', kind: 'one-of', options: ['yes', 'no'] }, { name: 'sense', kind: 'contains', text: 'yes' }] },
    { id: '2', input: 'i', expected: 'no', rules: [{ name: 'form', kind: 'one-of', options: ['yes', 'no'] }, { name: 'sense', kind: 'contains', text: 'no' }] },
    { id: '3', input: 'i', expected: 'short', rules: [{ name: 'form', kind: 'at-most', count: 3 }] },
  ],
  versions: [{ id: 'a', label: 'A', changed: 'c', prompt: 'p', answers: { 1: 'It is yes', 2: 'no', 3: 'long answer' } }, { id: 'b', label: 'B', changed: 'c', prompt: 'p', answers: { 1: 'yes', 2: 'yes', 3: 'abc' } }],
};
describe('the rules', () => {
  it.each([
    [{ kind: 'equals', text: '設施' }, ' 設施 ', '設施。', '只能是「設施」'], [{ kind: 'contains', text: '週三' }, '在週三', '在週四', '要有「週三」'], [{ kind: 'lacks', text: '歡迎' }, '好', '歡迎參加', '不能有「歡迎」'],
    [{ kind: 'at-most', count: 3 }, '三個字', '四個字呢', '最多 3 個字'], [{ kind: 'one-of', options: ['甲', '乙'] }, '乙', '甲乙', '只能是「甲」、「乙」其中一個'], [{ kind: 'json' }, '{"a":1}', '{a:1}', '要是合法的 JSON'],
  ])('%j', (r, good, bad, words) => { expect(meets(rule(r), good)).toBe(true); expect(meets(rule(r), bad)).toBe(false); expect(ruleText(rule(r))).toBe(words); });
  it('counts characters as a person does', () => { expect(lengthOf(' 說「好」。😀 ')).toBe(6); });
});
describe('versions', () => {
  it('a case passes when every rule is met; the rules of one name can be counted alone', () => {
    expect(checkVersion(x, 'a').map(c => c.passed)).toEqual([false, true, false]); expect(checkVersion(x, 'a')[0].broken.map(r => r.name)).toEqual(['form']);
    expect(['a', 'b'].map(v => passedCount(checkVersion(x, v)))).toEqual([1, 2]); expect(passedCount(checkVersion(x, 'a'), 'form')).toBe(1); expect(passedCount(checkVersion(x, 'a'), 'sense')).toBe(3); expect(ruleNames(x)).toEqual(['form', 'sense']);
  });
  it('a change has a direction, and a version against itself has none', () => {
    expect(changes(x, 'a', 'b').map(c => c.change)).toEqual(['better', 'worse', 'better']); expect(changes(x, 'b', 'a').map(c => c.change)).toEqual(['worse', 'better', 'worse']); expect(changes(x, 'a', 'a').every(c => c.change === 'same')).toBe(true);
    expect(() => checkVersion(x, 'z')).toThrow('no version z');
  });
  it('refuses data that cannot be compared', () => {
    const [a, b] = x.versions, bad = (over: Partial<VersionsExplorer>) => evalProblems({ ...x, ...over }).join('; ');
    expect(evalProblems(x)).toEqual([]);
    expect(bad({ versions: [a] })).toContain('2 to 5 versions'); expect(bad({ cases: x.cases.slice(0, 2) })).toContain('3 to 12 cases'); expect(bad({ version: 'z' })).toContain('no version z');
    expect(bad({ versions: [a, { ...b, answers: { 1: 'yes', 2: 'no' } }] })).toContain('no answer to case 3'); expect(bad({ versions: [a, { ...b, answers: { ...b.answers, 9: 'x' } }] })).toContain('a case 9');
    expect(bad({ versions: [a, { ...b, id: 'a' }], against: 'a' })).toContain('versions have the same id'); expect(bad({ cases: [x.cases[0], x.cases[1], { ...x.cases[2], rules: [] }] })).toContain('has no rule');
    expect(bad({ cases: [x.cases[0], x.cases[1], { ...x.cases[2], rules: [rule({ kind: 'contains', text: '' })] }] })).toContain('checks nothing');
    const right = { 1: 'yes', 2: 'no', 3: 'abc' }; expect(bad({ versions: [{ ...a, answers: right }, { ...b, answers: right }] })).toContain('no answer fails'); expect(bad({ versions: [a, { ...b, answers: { ...b.answers, 1: 'no' } }] })).toContain('case 1 passes in no version');
  });
});
