import { expect, it } from 'vitest';
import { LLM10 } from '@/content/curriculum/content/LLM10';
import { changes, checkVersion, passedCount } from '@/lib/llm/evals';

/* LLM10's prose against the engine: every count it says is worked out here. */
const text = JSON.stringify(LLM10.sections), says = (part: string) => expect(text).toContain(part), of = (id: string) => LLM10.llm!.evals!.find(e => e.id === id)!, sort = of('llm10-v-sort'), message = of('llm10-v-message');
const passed = (x: typeof sort, v: string, rule?: string) => passedCount(checkVersion(x, v), rule), moved = (x: typeof sort, from: string, to: string, change: string) => changes(x, from, to).filter(c => c.change === change).map(c => c.case.id);
it('the five versions', () => {
  says(`下面有 ${sort.cases.length} 則留言、${sort.versions.length} 個版本的提示`);
  says(`第 1 版通過 ${passed(sort, 'v1')} 個。有 ${passed(sort, 'v1', '內容')} 則的內容其實對了`); says(`第 2 版通過 ${passed(sort, 'v2')} 個。說清楚四個類別之後，內容對的變成 ${passed(sort, 'v2', '內容')} 則`);
  says(`第 3 版通過 ${passed(sort, 'v3')} 個。${passed(sort, 'v3', '格式')} 則的格式都對了`); expect(passed(sort, 'v3', '格式')).toBe(sort.cases.length);
  const eight = (v: string) => checkVersion(sort, v).find(c => c.case.id === '8')!.broken.map(r => r.name); expect([eight('v2'), eight('v3')]).toEqual([['格式'], ['內容']]);
  says(`變好 ${moved(sort, 'v3', 'v4', 'better').length} 個，變差 ${moved(sort, 'v3', 'v4', 'worse').length} 個。通過的從 ${passed(sort, 'v3')} 個變成 ${passed(sort, 'v4')} 個，可是情境 ${moved(sort, 'v3', 'v4', 'worse')}「${sort.cases[3].input}」`);
  says(`情境 ${moved(sort, 'v4', 'v5', 'better').join(' 和 ')} 變好，這次換成情境 ${moved(sort, 'v4', 'v5', 'worse')} 變差`);
});
it('the record of the changes', () => {
  const table = LLM10.sections.flatMap(s => s.blocks).find(b => b.type === 'table' && b.head.includes('變差'))!; if (table.type !== 'table') throw new Error('a table');
  const ids = (list: string[]) => list.join('、') || '無';
  expect(table.rows.map(r => [r[0], ...r.slice(2, 5)])).toEqual([3, 4, 5].map(n => [`第 ${n} 版`, `${passed(sort, `v${n}`)}／${sort.cases.length}`, ids(moved(sort, `v${n - 1}`, `v${n}`, 'better')), ids(moved(sort, `v${n - 1}`, `v${n}`, 'worse'))]));
});
it('no case of the explorer is among the examples of a prompt, as the lesson asks', () => {
  for (const v of sort.versions) for (const c of sort.cases) expect(v.prompt, `${v.id} ${c.id}`).not.toContain(c.input.replace(/[。？]$/, ''));
  expect(sort.versions.slice(1).every((v, i) => v.changed !== sort.versions[i].changed)).toBe(true);
});
it('the two steps', () => {
  const broken = (v: string) => checkVersion(message, v).filter(c => !c.passed).map(c => [c.case.id, ...c.broken.map(r => 'text' in r ? r.text : r.name)]);
  expect(passed(message, 'v2', '長度')).toBe(4); says('4 則都夠短，但是有兩則漏了重點'); expect(broken('v2')).toEqual([['1', '一點'], ['2', '一樓']]); expect(broken('v3')).toEqual([['4', '月底']]); expect(moved(message, 'v2', 'v3', 'better')).toEqual(['1', '2']);
});
it('the common mistakes: each wrong answer is what its reason comes to', () => {
  const wrong = (id: string) => LLM10.llm!.exercises.find(e => e.id === id)!.mistakes.map(m => m.answer), n = (v: number) => String(v), lost = (list: string[]) => list.join(' ');
  const named = checkVersion(sort, 'v2').filter(c => ['借閱', '設施', '活動', '其他'].some(k => c.answer.includes(k))).length, content = passed(sort, 'v2', '內容');
  expect(wrong('llm10-x-table')).toEqual([{ both: n(passed(sort, 'v2', '格式')), format: n(passed(sort, 'v2', '格式')), content: n(content) }, { both: n(content), format: n(named), content: n(content) }]);
  const failed = (v: string) => checkVersion(sort, v).filter(c => !c.passed).map(c => c.case.id), twice = failed('v4').filter(id => failed('v3').includes(id)), back = (c: string) => moved(sort, 'v4', 'v3', c);
  expect(wrong('llm10-x-regress')).toEqual([{ better: n(passed(sort, 'v4') - passed(sort, 'v3')), worse: '0', lost: lost(twice) }, { better: n(back('better').length), worse: n(back('worse').length), lost: lost(back('worse')) }]);
  expect(wrong('llm10-x-chain')).toEqual([{ short: n(passed(message, 'v1', '內容')), passed: n(passed(message, 'v3')), lost: lost(moved(message, 'v2', 'v3', 'worse')) }, { short: n(passed(message, 'v1', '長度')), passed: n(passed(message, 'v3', '長度')), lost: lost(moved(message, 'v2', 'v3', 'worse')) }]);
});
