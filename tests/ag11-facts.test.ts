import { expect, it } from 'vitest';
import { AG11 } from '@/content/curriculum/content/AG11';
import { curriculum } from '@/content/curriculum';
import { validateContent } from '@/content/curriculum/schema';
import { publishProblems } from '@/lib/curriculum/publish-gate';
import { checkAgentAnswer, designFields, type AgentExercise } from '@/lib/agent/lesson';
import { PATTERN_WORDS, PATTERNS, patternRun, patternTotals, promptsOf, simplest, type PatternExplorer, type PatternName } from '@/lib/agent/patterns';
import { exitsOf, wiringRun } from '@/lib/agent/wiring';
import { planned } from './support/agent-fixture';
import { tableAt, textOf } from './support/lesson-facts';

/* AG11's prose against the engine: what each pattern makes of the shop's letters. Not registered yet: AG06, which it needs, is not published. */
const prose = textOf(AG11), says = (part: string) => expect(prose).toContain(part), [fixed, all, quick] = AG11.agents!.flows! as PatternExplorer[], n = (x: number) => x.toLocaleString('en-US');
const run = (p: PatternName, id: string, x = all) => patternRun(x, p, id), not = (p: PatternName, id: string, x = all) => run(p, id, x).fates.filter(f => f.fate !== 'done').map(f => `${f.task} ${f.fate}`);
const exercise = (id: string) => AG11.agents!.exercises.find(e => e.id === id) as Extract<AgentExercise, { kind: 'design' }>, every = (e: ReturnType<typeof exercise>) => designFields(e.task).reduce<Record<string, string>[]>((list, f) => list.flatMap(v => f.options.map(o => ({ ...v, [f.id]: o.value }))), [{}]);
it('is a whole lesson of the capability, ready for the publish gate', () => { const meta = planned('AG11', 'agent-workflow'); expect(validateContent(meta, AG11, curriculum.visualizations)).toEqual([]); expect(publishProblems(meta, AG11)).toEqual([]); });
it('three letters, and what the fixed patterns make of them', () => {
  expect(fixed.cases.map(c => c.id)).toEqual(['where', 'return', 'two']); expect(fixed.kinds).toHaveLength(3); expect(fixed.focus).toBe(5); says('一次最多顧到 5 件事；每多帶一類，就少一件');
  const one = run('single', 'return', fixed), chain = run('chain', 'return', fixed), route = run('route', 'return', fixed); expect(fixed.cases[1].tasks).toHaveLength(4); says('「鞋子太小，我要退」有四件事要做'); expect(not('single', 'return', fixed)).toEqual(['sorry missed']); says('只顧到三件，漏掉了道歉');
  expect(not('chain', 'return', fixed)).toEqual([]); expect(chain.events).toHaveLength(2); says(`從 ${n(one.tokens)} 個 token 變成 ${n(chain.tokens)} 個，從 ${one.seconds} 秒變成 ${chain.seconds} 秒`); expect(not('route', 'return', fixed)).toEqual([]); says(`只要 ${n(route.tokens)} 個 token，四件也都做對`);
  for (const p of fixed.offered) expect(route.tokens).toBeLessThanOrEqual(run(p, 'return', fixed).tokens); expect(not('route', 'two', fixed)).toEqual(['status rules', 'date rules']); says('包裹的兩件事都答不出來'); expect(fixed.parts).toHaveLength(3); expect(not('parallel', 'return', fixed)).toEqual(['sum early', 'back early']); says('退貨那封信做錯了兩件');
  const events = run('parallel', 'return', fixed).events; expect(events.every(e => e.at === 0)).toBe(true); expect(run('parallel', 'return', fixed).seconds).toBe(Math.max(...events.map(e => e.to))); for (const p of ['chain', 'parallel'] as const) expect(not(p, 'two', fixed)).toContain('unlock unplanned'); says('流程裡沒有「重設密碼」這一步，串接和平行化就不會做');
});
it('the two that look at the letter', () => {
  const many = run('workers', 'many'); expect(all.cases.find(c => c.id === 'many')!.tasks).toHaveLength(6); expect(not('workers', 'many')).toEqual([]); expect(many.events).toHaveLength(5); says(`3 個工作者，每人只帶自己那一類規則，六件都做對，用 ${n(many.tokens)} 個 token`); expect(run('workers', 'where').events).toHaveLength(3); says('它只派 1 個工作者');
  for (const p of PATTERNS) if (p !== 'review') expect(not(p, 'angry')).toContain('sorry slip'); expect(all.cases.find(c => c.id === 'angry')!.tasks).toHaveLength(2); expect(not('review', 'angry')).toEqual([]); const review = run('review', 'angry'), one = run('single', 'angry'); expect(review.events).toHaveLength(4);
  says(`代價是 ${n(review.tokens)} 個 token，一次呼叫只要 ${n(one.tokens)} 個，大約是 ${(review.tokens / one.tokens).toFixed(1)} 倍`);
});
it('the table of the six', () => {
  const rows = tableAt(AG11, 'ag11-choose', 0); expect(rows).toEqual(PATTERNS.map(p => { const t = patternTotals(all, p); return [PATTERN_WORDS[p], `${promptsOf(all, p)}`, `${t.right}`, n(t.tokens), `${t.slowest} 秒`]; }));
  const t = (p: PatternName) => patternTotals(all, p), best = <K extends 'tokens' | 'slowest'>(k: K) => PATTERNS.reduce((a, b) => t(b)[k] < t(a)[k] ? b : a); expect(best('tokens')).toBe('route'); expect(best('slowest')).toBe('parallel'); expect(PATTERNS.filter(p => t(p).right === 5)).toEqual(['review']); says(`大約是協調者與工作者的 ${(t('review').tokens / t('workers').tokens).toFixed(1)} 倍`);
});
it('another need, another answer: the posts', () => {
  const t = (p: PatternName) => patternTotals(quick, p); for (const p of PATTERNS) { expect(t(p).right, p).toBe(3); expect(t(p).tokens).toBeGreaterThanOrEqual(t('single').tokens); expect(t(p).slowest).toBeGreaterThanOrEqual(t('parallel').slowest); } says('六種模式都做對了'); says(`三篇共 ${n(t('single').tokens)} 個 token，但是每篇要 ${t('single').slowest} 秒`); says(`每篇只要 ${t('parallel').slowest} 秒，代價是 ${n(t('parallel').tokens)} 個 token`);
  for (const c of quick.cases) { expect(run('single', c.id, quick).seconds).toBe(t('single').slowest); expect(run('parallel', c.id, quick).seconds).toBe(t('parallel').slowest); }
});
it('the simplest for each need, with the numbers of the explanation, and no other choice passes', () => {
  const e = exercise('ag11-p-choose'); if (e.task.of !== 'patterns') throw new Error('patterns'); const need = (id: string) => (e.task as Extract<typeof e.task, { of: 'patterns' }>).needs.find(k => k.id === id)!, t = (id: string, p: PatternName) => patternTotals(need(id).data, p), tells = (part: string) => expect(e.explanation).toContain(part);
  for (const k of e.task.needs) expect(simplest(k.data, k.limits), k.id).toBe(e.answer[k.id]); expect(every(e).filter(a => checkAgentAnswer(e, a).ok)).toEqual([e.answer]);
  tells(`三封共 ${n(t('clinic', 'route').tokens)} 個 token`); expect(t('clinic', 'parallel').right).toBe(3); tells(`要 ${n(t('clinic', 'parallel').tokens)} 個`); expect(t('ads', 'single').right).toBe(2); tells(`要 ${t('ads', 'single').slowest} 秒，同時檢查只要 ${t('ads', 'parallel').slowest} 秒`); tells(`協調者用 ${n(t('report', 'workers').tokens)} 個 token`); expect(t('report', 'review').right).toBe(2); tells(`要 ${n(t('report', 'review').tokens)} 個`);
  expect(need('product').data.focus).toBe(3); for (const p of PATTERNS) if (t('product', p).right === 2 && p !== 'chain') expect(t('product', p).tokens).toBeGreaterThan(t('product', 'chain').tokens);
});
it('the flow to draw: the cases leave one way for each way out', () => {
  const e = exercise('ag11-p-draw'); if (e.task.of !== 'wiring') throw new Error('wiring'); const { data } = e.task, right = e.answer as Record<string, string>; expect(exitsOf(data)).toHaveLength(8); for (const c of data.cases) expect(wiringRun(data, right, c.id).end).toBe(c.end); expect(wiringRun(data, right, 'phone').path.filter(p => p === 'note')).toHaveLength(2);
  const other = exitsOf(data).flatMap(x => data.nodes.filter(k => k.id !== right[x.key]).map(k => ({ ...right, [x.key]: k.id }))); expect(other.filter(a => checkAgentAnswer(e, a).ok)).toEqual([]);
});
it('the trace’s numbers are in its explanation', () => { const e = AG11.agents!.exercises[0]; expect(run('workers', 'many').events).toHaveLength(5); expect(run('review', 'return').events).toHaveLength(4); for (const part of ['共 5 次', '共 4 次']) expect(e.explanation).toContain(part); });
