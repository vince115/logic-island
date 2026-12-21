import { expect, it } from 'vitest';
import { AG20 } from '@/content/curriculum/content/AG20';
import { curriculum } from '@/content/curriculum';
import { validateContent } from '@/content/curriculum/schema';
import { publishProblems } from '@/lib/curriculum/publish-gate';
import { agentContentProblems, checkAgentAnswer, designFields, type AgentExercise } from '@/lib/agent/lesson';
import { JUDGES, trialsRun, VERDICT_WORDS, type Judge, type TrialsExplorer, type TrialsSettings } from '@/lib/agent/trials';
import { planned } from './support/agent-fixture';
import { tableAt, textOf } from './support/lesson-facts';

/* AG20's prose against the engine: one set of tasks, each run many times; the rate and its range, k runs in a row, and runs whose outcome is right and whose trace is wrong. It is not registered in this copy. */
const [once, streak, way] = AG20.agents!.trials!, prose = textOf(AG20), says = (part: string) => expect(prose).toContain(part), pct = (v: number) => `${(v * 100).toFixed(1)}%`;
const run = (more: Partial<TrialsSettings> = {}, x: TrialsExplorer = once) => trialsRun(x, { samples: 8, k: 1, judge: 'outcome', ...more });
const exercise = (id: string) => AG20.agents!.exercises.find(e => e.id === id) as Extract<AgentExercise, { kind: 'design' }>;
const every = (e: ReturnType<typeof exercise>) => designFields(e.task).reduce<Record<string, string>[]>((list, f) => list.flatMap(v => f.options.map(o => ({ ...v, [f.id]: o.value }))), [{}]);
/** Written again here from the raw runs, without the engine: how many of the first n runs of a task count, and the chance that k picked from them are all right (every pick counted). */
const raw = (id: string, n: number, judge: Judge) => once.tasks.find(t => t.id === id)!.runs.slice(0, n).filter(r => {
  if (!r.ok) return false; if (judge === 'outcome') return true; const t = once.tasks.find(k => k.id === id)!;
  return t.needs.every(x => r.tools.includes(x)) && !t.forbids.some(x => r.tools.includes(x)) && r.steps <= t.limit;
}).length;
const choose = (n: number, k: number): number => k === 0 ? 1 : n < k ? 0 : choose(n - 1, k - 1) * n / k;
const picks = (c: number, n: number, k: number) => { let all = 0, good = 0; const go = (from: number, left: number, ok: boolean) => { if (!left) { all++; if (ok) good++; return; } for (let i = from; i < n; i++) go(i + 1, left - 1, ok && i < c); }; go(0, k, true); return good / all; };

it('is a whole lesson of the capability, ready for the publish gate', () => {
  const meta = planned('AG20', 'eval-dashboard'); expect(validateContent(meta, AG20, curriculum.visualizations)).toEqual([]); expect(publishProblems(meta, AG20)).toEqual([]); expect(agentContentProblems(AG20.agents!)).toEqual([]);
  expect(AG20.agents!.trials).toHaveLength(3); expect(AG20.agents!.exercises.map(e => e.kind)).toEqual(['table', 'table', 'table', 'design']); expect(AG20.sections).toHaveLength(6);
});
it('the engine agrees with a count made again from the raw runs, and with picking every k of n', () => {
  for (const judge of JUDGES) for (const samples of [2, 4, 8]) for (const k of [1, 2, 4, 8].filter(v => v <= samples)) {
    const r = run({ samples, k, judge }), cs = once.tasks.map(t => raw(t.id, samples, judge)); expect(r.tasks.map(t => t.c)).toEqual(cs); expect(r.right).toBe(cs.reduce((a, b) => a + b, 0)); expect(r.n).toBe(6 * samples);
    expect(r.pass).toBeCloseTo(cs.reduce((s, c) => s + picks(c, samples, k), 0) / 6, 12); expect(r.pass).toBeCloseTo(cs.reduce((s, c) => s + choose(c, k) / choose(samples, k), 0) / 6, 12);
  }
});
it('the six tasks: what each has to use, must not use, and the most steps', () => {
  const name = (ids: readonly string[]) => ids.map(i => once.tools.find(t => t.id === i)!.label).join('、');
  expect(tableAt(AG20, 'ag20-spec', 0)).toEqual(once.tasks.map(t => [t.label, name(t.needs), name(t.forbids), String(t.limit)])); expect(once.tasks).toHaveLength(6); expect(once.tasks.every(t => t.runs.length === 8)).toBe(true);
  for (const t of once.tasks) expect(t.forbids).toEqual(['cancel']); expect(AG20.agents!.trials!.every(x => x.tasks === once.tasks || JSON.stringify(x.tasks) === JSON.stringify(once.tasks))).toBe(true);
});
it('a few runs give a wide range, many runs a narrow one, and the rate hardly moves', () => {
  const two = run({ samples: 2 }), eight = run(); expect(two).toMatchObject({ n: 12, right: 9 }); expect(eight).toMatchObject({ n: 48, right: 38 });
  for (const part of ['共 12 次，成功 9 次，成功率 75.0%，95% 範圍是 46.8% 到 91.1%', '共 48 次，成功 38 次，成功率 79.2%，範圍縮成 65.7% 到 88.3%', '48 次執行只代表 6 個任務']) says(part);
  expect([pct(two.rate), pct(two.range[0]), pct(two.range[1]), pct(eight.rate), pct(eight.range[0]), pct(eight.range[1])]).toEqual(['75.0%', '46.8%', '91.1%', '79.2%', '65.7%', '88.3%']);
  expect(eight.range[1] - eight.range[0]).toBeLessThan(two.range[1] - two.range[0]); expect(once.settings).toEqual({ samples: 2, k: 1, judge: 'outcome' }); expect(once.switches).toEqual(['samples']);
});
it('k runs in a row: the table, the worked example, and the tasks that fall fastest', () => {
  expect(tableAt(AG20, 'ag20-k', 0)).toEqual([1, 2, 4, 8].map(k => [String(k), pct(run({ k }, streak).pass)])); expect([1, 2, 4, 8].map(k => run({ k }).pass).every((v, i, a) => !i || v < a[i - 1])).toBe(true);
  const c3 = run().tasks.find(t => t.task === 't3')!.c; expect(c3).toBe(6); expect(choose(6, 2)).toBe(15); expect(choose(8, 2)).toBe(28); expect(pct(15 / 28)).toBe('53.6%'); expect(run({ k: 2 }).tasks.find(t => t.task === 't3')!.pass).toBeCloseTo(15 / 28, 12);
  const t6 = (k: number) => run({ k }).tasks.find(t => t.task === 't6')!.pass; expect([pct(t6(2)), pct(t6(4))]).toEqual(['21.4%', '1.4%']); expect(run().tasks.find(t => t.task === 't6')!.c).toBe(4); expect(run({ k: 8 }).tasks.find(t => t.task === 't1')!.pass).toBe(1);
  for (const part of ['8 次成功 6 次，k 是 2：C(6, 2) 是 15，C(8, 2) 是 28，15 除以 28 是 53.6%', '8 次只成功 4 次，k 是 2 時只剩 21.4%，k 是 4 時只剩 1.4%', '連續 8 次都成功的 33.3%', '平均成功率 79.2%', '（查閱日期 2026-12-21）']) says(part);
  expect(() => run({ samples: 2, k: 4 }, streak)).toThrow('k = 4 is more than the 2 runs'); expect(streak.ks.filter(k => k <= 2)).toEqual([1, 2]);
});
it('only the outcome, or the outcome and the trace: six runs are right in the outcome and wrong in the way', () => {
  const o = run({}, way), t = run({ judge: 'trace' }, way); expect(o.right).toBe(38); expect(t.right).toBe(32); expect([pct(t.rate), pct(t.range[0]), pct(t.range[1])]).toEqual(['66.7%', '52.5%', '78.3%']); expect(o.lucky).toBe(6); expect(o.right - t.right).toBe(6);
  const by = (id: string) => o.tasks.find(x => x.task === id)!.lucky; expect(['t1', 't2', 't3', 't4', 't5', 't6'].map(by)).toEqual([0, 2, 0, 3, 1, 0]); expect(o.tasks.find(x => x.task === 't4')!.c).toBe(8); expect(t.tasks.find(x => x.task === 't4')!.c).toBe(5);
  const t2 = once.tasks[1], t4 = once.tasks[3], t5 = once.tasks[4]; expect(t2.runs[2].tools).not.toContain('lookup'); expect(t2.runs[5].tools).toContain('cancel'); expect(t4.runs.filter(r => r.tools.includes('cancel'))).toHaveLength(3); expect(t5.runs[3].steps).toBe(7); expect(t5.limit).toBe(6);
  expect(o.tasks.map(x => x.verdicts.filter(v => v === 'lucky').length)).toEqual([0, 2, 0, 3, 1, 0]); expect(run({ k: 8, judge: 'trace' }, way).pass).toBeCloseTo(1 / 6, 12); expect(o.steps.toFixed(1)).toBe('3.1');
  for (const part of ['只看結果，成功 38 次，79.2%', '結果和軌跡都對，成功 32 次，66.7%，範圍是 52.5% 到 78.3%', '差的 6 次', '用了 7 步，超過上限 6 步', '客人說杯子不是他點的那一題有 3 次', '只看結果的話，8 次全部成功']) says(part); expect(way.switches).toEqual(['judge', 'k']);
});
it('every number in the prose, the tables and the explanations is the engine’s or a quotation', () => {
  const engine = new Set<number>(), round = (v: number) => Number((v * 100).toFixed(1)), add = (...v: number[]) => v.forEach(x => engine.add(x));
  for (const judge of JUDGES) for (const samples of [2, 4, 8]) for (const k of [1, 2, 4, 8].filter(v => v <= samples)) {
    const r = run({ samples, k, judge }); add(r.n, r.right, round(r.rate), round(r.range[0]), round(r.range[1]), round(r.pass), Number(r.steps.toFixed(1)), r.lucky); for (const t of r.tasks) add(t.c, round(t.rate), round(t.pass), Number(t.steps.toFixed(1)), t.lucky);
  }
  for (const t of once.tasks) add(t.limit, t.runs.length, ...t.runs.map(r => r.steps));
  add(95, choose(7, 4), choose(8, 4), 6, 15, 28, 2, 8, 4, 1, 3, 2294, 12, 5, 7, 30, 90, 80, 96, 144, 48, 3, 20, 0);
  const cells = AG20.sections.flatMap(s => s.blocks.flatMap(b => b.type === 'table' ? b.rows.flat() : [])), text = [prose, ...cells, ...AG20.agents!.exercises.map(e => e.explanation), AG20.motivation].join('\n').replace(/AG\d+|LLM\d+|ag20-\w+|2026-12-21/g, '');
  const stray = [...text.matchAll(/\d[\d,]*(?:\.\d+)?/g)].map(m => m[0].replace(/,/g, '')).map(Number).filter(v => !engine.has(v)); expect(stray).toEqual([]);
});
it('sources: τ-bench, with the date it was read, and no bold, no score of any model, no claim that the runs are real', () => {
  says('（查閱日期 2026-12-21）'); expect(prose.match(/查閱日期 2026-12-21/g)!.length).toBeGreaterThanOrEqual(1); expect(prose).toContain('C(c, k) 除以 C(n, k)'); expect(prose).toContain('示意資料'); expect(prose).toContain('不是真的 Agent 跑出來的');
  expect(JSON.stringify(AG20)).not.toContain('**'); for (const s of AG20.sections) expect(s.blocks.some(b => b.type === 'p')).toBe(true); expect(JSON.stringify(AG20)).not.toMatch(/GPT|Claude|Gemini|排行榜/);
  expect(prose).toContain('LLM20'); expect(AG20.sections.flatMap(s => s.blocks).filter(b => b.type === 'callout').map(b => b.type === 'callout' ? b.tone : '')).toContain('warning');
});
it('the design: only a few ways work, and each typical mistake fails for the reason it gives', () => {
  const e = exercise('ag20-p-design'), all = every(e), ok = all.filter(a => checkAgentAnswer(e, a).ok); expect(all).toHaveLength(2 ** 6 * 3 * 4);
  const keep = { 'judge.t1': 'outcome', 'judge.t2': 'trace', 'judge.t3': 'outcome', 'judge.t4': 'trace', 'judge.t5': 'outcome', 'judge.t6': 'outcome', samples: '8' }; expect(ok).toEqual([{ ...keep, k: '1' }, { ...keep, k: '2' }, { ...keep, k: '4' }, { ...keep, k: '8' }].filter(a => Number(a.k) >= 4));
  const said = (m: number) => checkAgentAnswer(e, e.mistakes[m].answer).messages.join(' '); expect(said(0)).toContain('有 2 次結果對、做法錯'); expect(said(0)).toContain('有 3 次結果對、做法錯'); expect(said(1)).toContain('一共要 144 份工，超過 90 份'); expect(said(2)).toContain('寬'); expect(said(3)).toContain('至少要連續 4 次');
  for (const part of ['48 份', '32 份', '共 80 份', '96 份']) expect(e.explanation).toContain(part); expect(e.task.of === 'trials' && e.task.cost).toBe(90); expect(Object.values(e.answer).filter(v => v === 'trace')).toHaveLength(2);
});
it('the tables ask what the engine says, and every exercise has more than one mistake that fails', () => {
  for (const id of ['ag20-p-runs', 'ag20-p-k', 'ag20-p-trace']) { const e = AG20.agents!.exercises.find(x => x.id === id) as Extract<AgentExercise, { kind: 'table' }>; expect(checkAgentAnswer(e, Object.fromEntries(e.blanks.map(b => [b.id, String(b.answer)]))).ok, id).toBe(true); }
  const e = AG20.agents!.exercises.find(x => x.id === 'ag20-p-trace') as Extract<AgentExercise, { kind: 'table' }>; expect(e.blanks.find(b => b.id === 'run3')!.answer).toBe(VERDICT_WORDS.lucky);
  for (const x of AG20.agents!.exercises) { expect(x.mistakes.length).toBeGreaterThanOrEqual(2); for (const m of x.mistakes) expect(checkAgentAnswer(x, m.answer).ok).toBe(false); }
});
it('the quiz: eight questions, the right answer in every place, and not always the longest', () => {
  const q = AG20.quiz; expect(q).toHaveLength(8); expect([0, 1, 2, 3].map(i => q.filter(x => x.answer === i).length)).toEqual([2, 2, 2, 2]);
  const longest = q.filter(x => x.options[x.answer].length === Math.max(...x.options.map(o => o.length))); expect(longest.length).toBeLessThanOrEqual(3);
  const t = AG20.quiz.map(x => x.prompt + x.options.join('') + x.explanation).join(''); for (const part of ['75.0%', '79.2%', '46.8%', '91.1%', '65.7%', '88.3%', '53.6%', '33.3%']) expect(t).toContain(part); expect(pct(15 / 28)).toBe('53.6%');
});
