import { mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { expect, it } from 'vitest';
import { AG14 } from '@/content/curriculum/content/AG14';
import { D16 } from '@/content/curriculum/content/D16';
import { SA12 } from '@/content/curriculum/content/SA12';
import { curriculum } from '@/content/curriculum';
import { validateContent } from '@/content/curriculum/schema';
import { publishProblems } from '@/lib/curriculum/publish-gate';
import { checkAgentAnswer, designFields, type AgentExercise } from '@/lib/agent/lesson';
import { graphRun, savingOf, type GraphExplorer, type GraphSettings, type GraphStep } from '@/lib/agent/graph';
import { exitsOf, wiringRun } from '@/lib/agent/wiring';
import { planned } from './support/agent-fixture';
import { tableAt, textOf } from './support/lesson-facts';
import { runProcess } from './support/run-program';

/* AG14's prose against the engine, and every program of the lesson (it is not registered in this copy, so the programs are run here). */
const prose = textOf(AG14), says = (part: string) => expect(prose).toContain(part), [walk, crash, back] = AG14.agents!.flows! as GraphExplorer[], n = (x: number) => x.toLocaleString('en-US');
const run = (x: GraphExplorer, id: string, set: Partial<GraphSettings> = {}) => graphRun(x, id, { ...x.settings, ...set });
const path = (x: GraphExplorer, id: string, set: Partial<GraphSettings> = {}) => (run(x, id, set).events.filter(e => e.kind === 'step') as GraphStep[]).map(e => e.node);
const example = (id: string) => AG14.examples.find(e => e.id === id)!, exercise = (id: string) => AG14.agents!.exercises.find(e => e.id === id) as Extract<AgentExercise, { kind: 'design' }>;
const every = (e: ReturnType<typeof exercise>) => designFields(e.task).reduce<Record<string, string>[]>((list, f) => list.flatMap(v => f.options.map(o => ({ ...v, [f.id]: o.value }))), [{}]);
function python(code: string, stdin = '', seed = '0') { const dir = mkdtempSync(join(tmpdir(), 'ag14-')); try { writeFileSync(join(dir, 'main.py'), code); return runProcess('python3', [join(dir, 'main.py')], stdin, undefined, { PYTHONHASHSEED: seed }).stdout; } finally { rmSync(dir, { recursive: true, force: true }); } }

it('is a whole lesson of the capability, ready for the publish gate', () => {
  const meta = planned('AG14', 'agent-workflow', true); expect(validateContent(meta, AG14, curriculum.visualizations)).toEqual([]); expect(publishProblems(meta, AG14)).toEqual([]);
});
it('three budgets, and the walk through the graph', () => {
  expect(walk.cases.map(c => c.input.budget)).toEqual([10000, 8000, 5000]); expect(path(walk, 'plenty')).toEqual(['read', 'quote', 'compare', 'order', 'mail']); expect(path(walk, 'once')).toEqual(['read', 'quote', 'compare', 'cheaper', 'quote', 'compare', 'order', 'mail']);
  expect(path(walk, 'never')).toEqual(['read', 'quote', 'compare', 'cheaper', 'quote', 'compare', 'cheaper', 'quote', 'compare', 'ask']); const once = run(walk, 'once'), plenty = run(walk, 'plenty');
  says(`一共 ${once.steps} 步，${once.seconds} 秒，${n(once.tokens)} 個 token`); says(`只要 ${plenty.steps} 步`); expect(walk.nodes.find(k => k.id === 'quote')!.gives.map(g => g.price)).toEqual([9600, 7600, 6400]); says('廠商三次的報價是 9,600、7,600 和 6,400 元'); says('預算有 10,000、8,000 和 5,000 元三種');
  expect(once.state.tried).toEqual(['純棉 9,600', '棉麻 7,600']); says('「純棉 9,600、棉麻 7,600」'); expect(once.state.price).toBe(7600); expect(run(walk, 'never').state.state).toBe('等負責人決定');
  const rows = tableAt(AG14, 'ag14-edges', 0); expect(rows).toEqual(walk.cases.map(c => { const r = run(walk, c.id); return [c.label.replace('預算 ', '預算 ').replace(/ 元$/, ' 元'), `${r.steps}`, `${r.events.filter(e => e.kind === 'step' && e.node === 'quote').length}`, r.state.state === '等負責人決定' ? '請負責人決定' : '下訂單、寄確認信']; })); says('三次報價 9,600、7,600、6,400 都超過');
  expect(walk.fields.map(f => [f.label, f.list ? '接在清單後面' : '覆蓋'])).toEqual(tableAt(AG14, 'ag14-state', 0).map(r => [r[0], r[1]])); expect(graphRun(walk, 'never', walk.settings).events.filter(e => e.kind === 'step' && e.node === 'compare').length).toBe(3);
});
it('a fall at the second quote, with and without a save', () => {
  const every5 = run(crash, 'once', { crash: 5 }), none5 = run(crash, 'once', { crash: 5, save: 'none' }), whole = run(crash, 'once'); expect(path(crash, 'once', { crash: 5 }).length).toBe(every5.steps); expect(every5.steps).toBe(whole.steps + 1); expect(every5.seconds).toBe(whole.seconds + 20);
  says(`共 ${every5.steps} 步，比原來多 1 步，多花 20 秒，一共 ${every5.seconds} 秒`); says(`共 ${none5.steps} 步，${none5.seconds} 秒，token 也從 ${n(whole.tokens)} 個變成 ${n(none5.tokens)} 個`); expect(none5.state).toEqual(whole.state); expect(crash.nodes.find(k => k.id === 'quote')!.seconds).toBe(20);
  expect(tableAt(AG14, 'ag14-checkpoint', 0).map(r => r[0])).toEqual(['`exit`', '`async`', '`sync`']); says('super-step');
});
it('a fall at the order: twice, unless the same key comes with it', () => {
  const plain = run(crash, 'once', { crash: 7 }), keyed = run(crash, 'once', { crash: 7, key: true }), mail = run(crash, 'once', { crash: 8 }); expect(path(crash, 'once')[6]).toBe('order'); expect(path(crash, 'once')[7]).toBe('mail');
  expect(plain.effects).toEqual({ order: 2, mail: 1 }); says(`訂單 ${plain.effects.order} 張，比該有的多 ${plain.doubled} 張`); expect(keyed.effects).toEqual({ order: 1, mail: 1 }); says(`訂單剩 ${keyed.effects.order} 張`); expect(mail.effects).toEqual({ order: 1, mail: 2 }); says('確認信寄了兩封');
  expect(keyed.events.flatMap(e => e.kind === 'step' && e.effect ? [`${e.node} ${e.effect}`] : [])).toEqual(['order done', 'order known', 'mail done']); says('對方認得這把鍵');
});
it('going back to a save: the steps again, the other branch, and what stays outside', () => {
  const more = run(back, 'once', { from: 2, change: 'more' }), less = run(back, 'once', { from: 2, change: 'less' }), six = run(back, 'once', { from: 6, change: 'less' }), nothing = run(back, 'once', { from: 6 });
  expect(more.again).toBe(3); says(`新的這一段重做了 ${more.again} 步`); expect(more.state).toMatchObject({ fabric: '純棉', price: 9600, tried: ['純棉 9,600'] }); says('布料還是純棉，報過的價只有一筆'); expect(less.state.state).toBe('等負責人決定'); expect(less.effects).toEqual({ order: 1, mail: 1 }); says('走到「請負責人決定」');
  expect(six.state).toMatchObject({ budget: 5000, price: 7600, state: '已通知' }); says('不管預算改成多少，都會直接下訂單'); expect(nothing.effects).toEqual({ order: 2, mail: 2 }); expect(back.changes!.map(c => c.value)).toEqual([9800, 5000]); says('預算改成 9,800 元'); says('改成 5,000 元就不一樣');
});
it('the first program walks the same way as the engine, and the cap stops a graph that has none', () => {
  const lines = example('ag14-e-graph').output!.trimEnd().split('\n'); expect(lines).toHaveLength(7); for (const [i, c] of walk.cases.entries()) expect(lines[i * 2].split('：')[1]).toBe(path(walk, c.id).join(' ')); expect(lines[6]).toBe('沒有上限： 超過 20 步，停下來'); says('只靠執行器的總步數上限 20 才停下來');
  for (const [i, c] of walk.cases.entries()) expect(lines[i * 2 + 1]).toContain(`報過 ${path(walk, c.id).filter(p => p === 'quote').length} 次，最後的報價 ${run(walk, c.id).state.price}`); expect(example('ag14-e-graph').code.Python).toContain('QUOTES = [9600, 7600, 6400]');
  expect(prose).not.toMatch(/10,?007|10,?000 super|預設值是/); says('預設值隨版本不同');
});
it('the merge rules and the save, as the programs print them', () => {
  const out = example('ag14-e-reducer').output!.trimEnd().split('\n'); expect(out[0]).toContain("'tried': ['棉麻 7600']"); expect(out[1]).toContain("'tried': ['純棉 9600', '棉麻 7600']"); expect(out[1]).toContain("'tokens': 550"); expect(walk.nodes.find(k => k.id === 'read')!.tokens + walk.nodes.find(k => k.id === 'cheaper')!.tokens).toBe(550);
  const cp = example('ag14-e-checkpoint').output!.trimEnd().split('\n'); expect(cp[2]).toBe("當掉以後 → {'done': 2, 'state': {'price': 9600}}"); expect(cp[3]).toBe('直接覆寫 → 存檔讀不回來'); expect(example('ag14-e-checkpoint').code.Python).toContain('os.replace');
});
it('the second program: twice, twice again with a new key each time, once with the same key', () => {
  const [a, b, c] = example('ag14-e-twice').output!.trimEnd().split('\n'); expect(a).toBe('不帶鍵： 訂單 2 張，確認信 1 封'); expect(b).toBe('每次重做都換新的鍵： 訂單 2 張，確認信 1 封'); expect(c).toBe('同一把鍵： 訂單 1 張，確認信 1 封'); says('每次重做都產生新的鍵'); expect(run(crash, 'once', { crash: 7 }).effects.order).toBe(2); expect(run(crash, 'once', { crash: 7, key: true }).effects.order).toBe(1);
});
it('every program runs, prints what the lesson says, and the same whatever the hash seed', () => {
  for (const e of AG14.examples) for (const seed of ['0', '1', 'random']) expect(python(e.code.Python!, '', seed), `${e.id} ${seed}`).toBe(e.output);
  for (const x of AG14.exercises) { const code = x.solution.Python!; for (const t of [...x.samples, ...x.tests]) expect(python(code, t.input), `${x.id}: ${t.note}`).toBe(t.output); expect(x.tests.map(t => t.kind)).toEqual(expect.arrayContaining(['normal', 'edge', 'error'])); }
  const code = [...AG14.examples.map(e => e.code.Python!), ...AG14.exercises.map(e => e.solution.Python!)].join('\n'); expect(new Set([...code.matchAll(/^(?:import|from) (\w+)/gm)].map(m => m[1]))).toEqual(new Set(['json', 'os', 'sys', 'tempfile'])); expect(code).not.toMatch(/import (requests|urllib|http|socket|random|time)|eval\(|open\(['"]\//);
});
it('the exercise on resuming agrees with the engine', () => {
  const x = AG14.exercises[1], code = x.solution.Python!, steps = ['read', 'quote', 'draft', 'order', 'mail'], line = (crash: number, key: string, saved = 'read quote') => `${steps.join(' ')}\norder mail\n${saved}\n${key}\n${crash}\n`;
  const saving = exercise('ag14-p-save'); if (saving.task.of !== 'saving') throw new Error('saving'); for (let crash = 1; crash <= 5; crash++) for (const key of ['key', 'nokey']) {
    const engine = graphRun(saving.task.data, 'smooth', { save: ['read', 'quote'], key: key === 'key', crash }), got = python(code, line(crash, key)).trimEnd().split('\n'); expect(got[0], `${crash} ${key}`).toBe(`ran ${engine.steps}`); expect(got.slice(1)).toEqual([`order ${engine.effects.order}`, `mail ${engine.effects.mail}`]);
  }
});
it('where to save: of all the choices, one passes, and every typical mistake fails', () => {
  const e = exercise('ag14-p-save'); if (e.task.of !== 'saving') throw new Error('saving'); const all = every(e); expect(all).toHaveLength(128); expect(all.filter(a => checkAgentAnswer(e, a).ok)).toEqual([e.answer]);
  const set = { save: ['read', 'quote'], key: ['order', 'mail'] }, r = savingOf(e.task.data, 'smooth', set); expect(r).toEqual({ saves: 2, seconds: 165, doubled: [] }); for (const part of ['150 加 10 加 5，是 165 秒', '報價加整理草稿要 240 秒', '會存 5 次', '讀需求和報價加起來 210 秒']) expect(e.explanation + e.hints.join()).toContain(part.replace('，是 165 秒', '，是 165 秒'));
  expect(e.task.data.nodes.map(k => k.seconds)).toEqual([120, 90, 150, 10, 5]); expect(e.task).toMatchObject({ saves: 2, seconds: 170 }); expect(savingOf(e.task.data, 'smooth', { save: ['read', 'draft'], key: ['order', 'mail'] }).seconds).toBe(240); expect(savingOf(e.task.data, 'smooth', { save: 'every', key: true }).saves).toBe(5);
});
it('the flow to draw: one way to wire it, and no other', () => {
  const e = exercise('ag14-p-draw'); if (e.task.of !== 'wiring') throw new Error('wiring'); const { data } = e.task, right = e.answer; expect(exitsOf(data)).toHaveLength(9); for (const c of data.cases) expect(wiringRun(data, right, c.id).end).toBe(c.end);
  expect(wiringRun(data, right, 'never').path.filter(p => p === 'quote')).toHaveLength(3); const other = exitsOf(data).flatMap(x => data.nodes.filter(k => k.id !== right[x.key]).map(k => ({ ...right, [x.key]: k.id }))); expect(other.filter(a => checkAgentAnswer(e, a).ok)).toEqual([]);
});
it('the two tables of questions: the numbers of their explanations', () => {
  const t = (id: string) => AG14.agents!.exercises.find(e => e.id === id)!.explanation, ex1 = t('ag14-p-walk'), ex2 = t('ag14-p-crash'); expect(run(walk, 'once').steps).toBe(8); expect(ex1).toContain('共 8 步'); expect(run(walk, 'plenty')).toMatchObject({ steps: 5, seconds: 40 }); expect(ex1).toContain('共 5 步，40 秒');
  expect(ex2).toContain('67 加 20 是 87 秒'); expect(run(crash, 'once', { crash: 5, save: 'none' }).steps).toBe(8 + 5); expect(ex2).toContain('8 步加上重做的 5 步，共 13 步'); expect(run(back, 'once', { from: 2, change: 'more' }).state.price).toBe(9600); expect(run(back, 'once', { from: 6 }).doubled).toBe(2);
});
it('the quiz: eight questions, the right one is not always the longest or in the same place', () => {
  expect(AG14.quiz).toHaveLength(8); const at = AG14.quiz.map(q => q.answer); expect(new Set(at).size).toBe(4); for (const p of [0, 1, 2, 3]) expect(at.filter(a => a === p).length).toBeLessThanOrEqual(3);
  const longest = AG14.quiz.filter(q => q.options[q.answer].length === Math.max(...q.options.map(o => o.length))); expect(longest.length).toBeLessThanOrEqual(3); expect(AG14.quiz.find(q => q.id === 'ag14-q-merge')!.answer).toBe(1);
  const code = AG14.quiz[0].code!.text; expect(python(`${code}\nprint(state)`)).toBe("{'tried': ['棉麻 7600']}\n"); expect(AG14.quiz.find(q => q.id === 'ag14-q-durability')!.options[2]).toBe('`sync`');
});
it('says what the sources say, with the date, and no more; and what the other lessons teach', () => {
  expect(prose.match(/查閱日期 2026-12-21/g)!.length).toBeGreaterThanOrEqual(5); expect(JSON.stringify(AG14)).not.toMatch(/最新的模型|保證安全|完全隔離|絕對安全/); expect(JSON.stringify([AG14.motivation, AG14.sections, AG14.quiz, AG14.agents])).not.toContain('**');
  says('`GraphRecursionError`'); says('沒有 reducer 的欄位，新的值會覆寫舊的'); says('被中斷的節點會從它的開頭重新開始'); says('檢查點之後的節點會再執行一次，包括模型呼叫和 API 請求'); says('原來的歷史還在'); says('Activity 做完的結果會記下來'); expect(prose).not.toMatch(/頁面.{0,6}(真的)?呼叫了模型(?!，)/);
  expect(textOf(D16)).toContain('有向'); expect(JSON.stringify(D16.sections)).toContain('環'); expect(JSON.stringify(SA12.sections)).toContain('取捨'); expect(JSON.stringify(SA12.sections)).toContain('品質屬性');
});
