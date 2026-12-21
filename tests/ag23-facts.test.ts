import { expect, it } from 'vitest';
import { AG23 } from '@/content/curriculum/content/AG23';
import { curriculum } from '@/content/curriculum';
import { validateContent } from '@/content/curriculum/schema';
import { publishProblems } from '@/lib/curriculum/publish-gate';
import { agentContentProblems, checkAgentAnswer, designFields, type AgentExercise } from '@/lib/agent/lesson';
import { costDataProblems, costProblems, costRun, costTotals, seconds, type CostExplorer, type CostSettings } from '@/lib/agent/cost';
import { planned } from './support/agent-fixture';
import { tableAt, textOf } from './support/lesson-facts';

/* AG23's prose against the engine: a travel agency's trip helper, what a task costs, how long it takes, and what each setting does. It is not registered in this copy. */
const [bill, save, limit] = AG23.agents!.costs!, prose = textOf(AG23), says = (part: string) => expect(prose).toContain(part), n = (x: number) => x.toLocaleString('en-US');
const BIG: CostSettings = { cache: false, pick: 'big', tools: 'parallel', check: true, rounds: 12, budget: 4000 };
const run = (id: string, more: Partial<CostSettings> = {}, x: CostExplorer = bill) => costRun(x, id, { ...BIG, ...more });
const sec = (ms: number) => `${seconds(ms).toFixed(1)} 秒`;
const exercise = (id: string) => AG23.agents!.exercises.find(e => e.id === id) as Extract<AgentExercise, { kind: 'design' }>;
const every = (e: ReturnType<typeof exercise>) => designFields(e.task).reduce<Record<string, string>[]>((list, f) => list.flatMap(v => f.options.map(o => ({ ...v, [f.id]: o.value }))), [{}]);

it('is a whole lesson of the capability, ready for the publish gate', () => {
  const meta = planned('AG23', 'cost-calculator'); expect(validateContent(meta, AG23, curriculum.visualizations)).toEqual([]); expect(publishProblems(meta, AG23)).toEqual([]); expect(agentContentProblems(AG23.agents!)).toEqual([]);
  expect(AG23.agents!.costs).toHaveLength(3); expect(AG23.agents!.exercises.map(e => e.kind)).toEqual(['table', 'table', 'design', 'classify']);
  for (const x of [bill, save, limit]) { expect(costDataProblems(x)).toEqual([]); expect(costProblems(x)).toEqual([]); }
});
it('a task of five calls: what is read, what is written, what it costs, and where the seconds go', () => {
  const r = run('trip'); expect(r).toMatchObject({ input: 26290, output: 1030, cost: 1886, ms: 112800 }); expect(r.calls.map(c => c.input)).toEqual([2660, 4460, 6040, 6390, 6740]); expect(r.calls.map(c => c.output)).toEqual([100, 80, 150, 200, 500]); expect(r.calls.map(c => c.cost)).toEqual([190, 292, 407, 443, 554]);
  expect([r.read, r.write, r.wait]).toEqual([5200, 20600, 87000]); expect(Math.round(26290 * 60 / 1000)).toBe(1577); expect(Math.round(1030 * 300 / 1000)).toBe(309);
  expect(tableAt(AG23, 'ag23-bill', 0)).toEqual([['1 查天氣、營業時間和交通', '2,660', '100', '190 點'], ['2 查住宿的空房與房價', '4,460', '80', '292 點'], ['3 挑一間，向民宿確認', '6,040', '150', '407 點'], ['4 排兩天的參觀順序', '6,390', '200', '443 點'], ['5 寫成行程給客人', '6,740', '500', '554 點'], ['合計', '26,290', '1,030', '1,886 點']]);
  expect(tableAt(AG23, 'ag23-bill', 1).map(r => r[1])).toEqual([sec(r.read), sec(r.write), sec(r.wait), sec(r.ms)]); for (const part of ['26,290 個 token', '1,030 個', '1,577 點', '309 點', '87 秒', '75 秒']) says(part);
});
it('tools at the same time save seconds and not one token', () => {
  const rows = tableAt(AG23, 'ag23-parallel', 0);
  for (const [i, id] of [[0, 'day'], [1, 'trip']] as const) { const p = run(id), s = run(id, { tools: 'serial' }); expect(rows[i].slice(1)).toEqual([sec(p.ms), sec(s.ms), `${n(p.input)}／${n(p.output)}`, `${n(p.cost)} 點`]); expect([p.input, p.output, p.cost]).toEqual([s.input, s.output, s.cost]); }
  expect(run('trip', { tools: 'serial' }).ms - run('trip').ms).toBe(4000); expect(run('day', { tools: 'serial' }).calls[0].wait).toBe(7000); expect(run('day').calls[0].wait).toBe(3000); expect(bill.tools.find(t => t.id === 'sheet')!.parallel).toBe(false); says('4 秒');
});
it('the cache: cheaper with a next call, dearer for one call, and gone after a long wait', () => {
  const rows = tableAt(AG23, 'ag23-cache', 0), costs = (cache: boolean) => ['faq', 'day', 'trip'].map(id => `${n(run(id, { cache }, save).cost)} 點`);
  expect(rows[0].slice(1)).toEqual(costs(false)); expect(rows[1].slice(1)).toEqual(costs(true)); expect(run('faq', { cache: true }).cost - run('faq').cost).toBe(38); expect(run('day').cost - run('day', { cache: true }).cost).toBe(307);
  const t = run('trip', { cache: true }); expect(t.calls[3]).toMatchObject({ cached: 0, input: 6390, cost: 539 }); expect(run('trip').calls[3].cost).toBe(443); expect(t.calls[2].at + save.model.ttl * 1000).toBeLessThan(t.calls[3].at); expect(t.calls[4].cached).toBe(6390);
  expect(save.model).toMatchObject({ read: 10, write: 125, ttl: 60 }); for (const part of ['38 點', '307 點', '539 點', '443 點', '60 秒', '75 秒', '10%', '125%', '0.1 倍', '5 分鐘']) says(part);
});
it('model tiers: the cheapest is wrong, the careful one costs more, and the easy-only one wins', () => {
  const rows = tableAt(AG23, 'ag23-tiers', 0), show = (id: string, more: Partial<CostSettings>) => { const r = run(id, more, save); return `${n(r.cost)} 點${r.end === 'wrong' ? '，答案是錯的' : ''}`; };
  expect(rows[0].slice(1)).toEqual(['889 點，答案正確', '1,886 點，答案正確']); expect(rows[1].slice(1)).toEqual([show('day', { pick: 'mixed' }) + '，答案正確', show('trip', { pick: 'mixed' }) + '，答案正確']);
  expect(rows[2].slice(1)).toEqual([show('day', { pick: 'small', check: false }), show('trip', { pick: 'small', check: false })]); expect(rows[3].slice(1)).toEqual([`${n(run('day', { pick: 'small' }).cost)} 點（${run('day', { pick: 'small' }).calls.length} 次呼叫）`, `${n(run('trip', { pick: 'small' }).cost)} 點（${run('trip', { pick: 'small' }).calls.length} 次呼叫）`]);
  for (const id of ['day', 'trip']) { expect(run(id, { pick: 'mixed' }).end).toBe('right'); expect(run(id, { pick: 'small', check: false }).end).toBe('wrong'); expect(run(id, { pick: 'small' }).end).toBe('right'); }
  expect(sec(run('trip', { pick: 'small' }).ms)).toBe('196.1 秒'); expect(sec(run('trip').ms)).toBe('112.8 秒'); expect(run('day', { pick: 'mixed', cache: true }).cost).toBe(544); expect(run('day', { pick: 'mixed' }).cost).toBe(502); expect(run('day', { pick: 'small', check: false }).wrongAt).toBe('order');
  expect(bill.cases.flatMap(c => c.steps.filter(s => s.hard).map(s => s.label))).toEqual(['排出參觀順序', '挑一間，向民宿確認', '排兩天的參觀順序']); for (const part of ['196.1 秒', '112.8 秒', '544 點', '502 點']) says(part);
});
it('limits: a task stops halfway and the money is already spent', () => {
  const rows = tableAt(AG23, 'ag23-limits', 0), a = run('trip', { rounds: 3 }, limit), b = run('trip', { budget: 1500 }, limit), c = run('trip', { pick: 'small', rounds: 5 }, limit), d = run('trip', { rounds: 5, budget: 2500 }, limit);
  const label = (id: string, r: ReturnType<typeof run>) => limit.cases.find(k => k.id === id)!.steps.find(s => s.id === r.stoppedAt)!.label;
  expect([a.end, b.end, c.end, d.end]).toEqual(['rounds', 'budget', 'rounds', 'right']); expect([a.cost, b.cost, c.cost, d.cost]).toEqual([889, 1332, 629, 1886]); expect([label('trip', a), label('trip', b), label('trip', c)]).toEqual(['排兩天的參觀順序', '寫成行程給客人', '挑一間，向民宿確認']); expect(c.wrongAt).toBe('pick'); expect(b.calls).toHaveLength(4);
  expect(rows[0][1]).toBe('停在「排兩天的參觀順序」，已花 889 點，沒有行程'); expect(rows[1][1]).toBe('停在「寫成行程給客人」，已花 1,332 點，沒有行程'); expect(rows[2][1]).toContain('已花 629 點'); expect(rows[3][1]).toBe('做完，花 1,886 點');
  expect(run('trip', { pick: 'small' }, limit)).toMatchObject({ cost: 2033 }); expect(run('trip', { pick: 'small' }, limit).calls).toHaveLength(8); expect(run('trip').calls).toHaveLength(5); for (const part of ['2,033 點', '1,886 點', '8 次', '5 次']) says(part);
});
it('the choice: three tasks together, and the slowest', () => {
  const rows = tableAt(AG23, 'ag23-choose', 0), t = (more: Partial<CostSettings>) => costTotals(save, { ...BIG, ...more }), line = (more: Partial<CostSettings>) => { const r = t(more); return [`${n(r.cost)} 點`, sec(r.slowest), r.right === 3 ? '都對' : `只有 ${r.right} 件對`]; };
  expect(rows.map(r => r.slice(1))).toEqual([line({}), line({ cache: true }), line({ pick: 'mixed' }), line({ pick: 'mixed', cache: true }), line({ pick: 'small' }), line({ pick: 'small', check: false })]);
  expect(t({ pick: 'small', check: false }).right).toBe(1); says('1,759 點');
});
it('what the exercises say', () => {
  const rows = (id: string, i: number, set: Partial<CostSettings> = {}, x = bill) => run(id, set, x)[(['input', 'cost'] as const)[i]];
  expect(rows('trip', 0)).toBe(26290); expect(run('faq').output).toBe(120); expect(run('day', { tools: 'serial' })).toMatchObject({ cost: 889, ms: 24900 }); expect(run('trip').calls[4].input).toBe(6740);
  const d = exercise('ag23-p-set'); const ok = every(d).filter(a => checkAgentAnswer(d, a).ok);
  expect(every(d)).toHaveLength(2 * 3 * 2 * 2 * 3 * 3); expect(ok).toContainEqual(d.answer); expect(ok.every(a => a.cache === 'no' && a.pick === 'mixed' && a.tools === 'parallel' && Number(a.rounds) >= 5 && Number(a.budget) >= 1500)).toBe(true);
  expect(ok).toHaveLength(2 * 2 * 2); expect(costTotals(save, { ...BIG, pick: 'mixed' })).toMatchObject({ cost: 1759, slowest: 103000, right: 3 }); expect(costTotals(save, { ...BIG, pick: 'mixed', tools: 'serial' }).slowest).toBe(107000);
  for (const m of d.mistakes) expect(checkAgentAnswer(d, m.answer).ok).toBe(false);
  expect(costTotals(save, { ...BIG, cache: true }).cost).toBe(2155); expect(costTotals(save, BIG).cost).toBe(2961); expect(costTotals(save, { ...BIG, pick: 'small' }).cost).toBe(3101); expect(costTotals(save, { ...BIG, pick: 'mixed', cache: true }).cost).toBe(2010);
});
it('wording: sources dated, no bold, a paragraph in every section, and every number of a quiz explanation is the engine\'s', () => {
  expect((prose.match(/查閱日期 2026-12-21/g) ?? []).length).toBeGreaterThanOrEqual(4); expect(JSON.stringify(AG23)).not.toContain('**'); for (const s of AG23.sections) expect(s.blocks.some(b => b.type === 'p'), s.id).toBe(true);
  says('示意資料');
  const ex = Object.fromEntries(AG23.quiz.map(q => [q.id, q.explanation])); expect(ex['ag23-q-bill']).toContain('1,577 點'); expect(ex['ag23-q-redo']).toContain('308 加 401'); expect(run('day', { pick: 'small' }, save).calls.slice(3).map(c => c.cost)).toEqual([308, 401]);
  expect(ex['ag23-q-rounds']).toContain('889'); expect(ex['ag23-q-budget']).toContain('2,033');
});
it('quiz: four of each place and the right answer is not always the longest', () => {
  expect(AG23.quiz).toHaveLength(8); expect([0, 1, 2, 3].map(i => AG23.quiz.filter(q => q.answer === i).length)).toEqual([2, 2, 2, 2]);
  const longest = AG23.quiz.filter(q => q.options[q.answer].length === Math.max(...q.options.map(o => o.length))).length; expect(longest).toBeLessThanOrEqual(3);
});
