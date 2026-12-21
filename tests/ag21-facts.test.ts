import { expect, it } from 'vitest';
import { AG21 } from '@/content/curriculum/content/AG21';
import { curriculum } from '@/content/curriculum';
import { validateContent } from '@/content/curriculum/schema';
import { publishProblems } from '@/lib/curriculum/publish-gate';
import { agentContentProblems, checkAgentAnswer, designFields, type AgentExercise } from '@/lib/agent/lesson';
import { benchRun, BENCH_WORDS, type BenchSettings } from '@/lib/agent/benchmark';
import { planned } from './support/agent-fixture';
import { tableAt, textOf } from './support/lesson-facts';

/* AG21's prose against the engine: 36 tasks of a clinic's booking assistant, two systems, seen tasks, two ways of grading, two environments. It is not registered in this copy. */
const [seen, grading, env] = AG21.agents!.benchmarks!, prose = textOf(AG21), says = (part: string) => expect(prose).toContain(part), pct = (v: number) => `${(v * 100).toFixed(1)}%`;
const run = (more: Partial<BenchSettings> = {}) => benchRun(seen, { unseen: false, scoring: 'strict', group: 'all', ...more });
const exercise = (id: string) => AG21.agents!.exercises.find(e => e.id === id) as AgentExercise;
/** The sign test written again: of the d tasks only one system passed, how likely is a split at least as uneven as (a, b) if each is as likely to go either way (two-sided, 2 × the tail, at most 1). */
const sign = (a: number, b: number) => { const d = a + b; if (!d) return 1; const lo = Math.min(a, b); let tail = 0, c = 1; for (let i = 0; i <= lo; i++) { tail += c; c = c * (d - i) / (i + 1); } return Math.min(1, 2 * tail / 2 ** d); };

it('is a whole lesson of the capability, ready for the publish gate', () => {
  const meta = planned('AG21', 'eval-dashboard'); expect(validateContent(meta, AG21, curriculum.visualizations)).toEqual([]); expect(publishProblems(meta, AG21)).toEqual([]); expect(agentContentProblems(AG21.agents!)).toEqual([]);
  expect(AG21.agents!.benchmarks).toHaveLength(3); expect(AG21.agents!.exercises.map(e => e.kind)).toEqual(['table', 'table', 'design', 'classify']); expect(AG21.sections).toHaveLength(5);
});
it('the 36 tasks: 12 may have been seen, 18 are in each environment, and the sign test agrees with a count made again', () => {
  expect(seen.tasks).toHaveLength(36); expect(seen.tasks.filter(t => t.seen)).toHaveLength(12); expect(seen.tasks.filter(t => t.group === 'clean')).toHaveLength(18); expect(seen.tasks.filter(t => t.group === 'messy')).toHaveLength(18);
  expect(seen.tasks.filter(t => t.group === 'clean' && t.seen)).toHaveLength(9); expect(seen.tasks.filter(t => t.group === 'messy' && t.seen)).toHaveLength(3); expect(new Set(seen.tasks.map(t => t.id)).size).toBe(36);
  for (const unseen of [false, true]) for (const scoring of ['strict', 'lenient'] as const) for (const group of ['all', 'clean', 'messy']) {
    const r = run({ unseen, scoring, group }), list = seen.tasks.filter(t => (!unseen || !t.seen) && (group === 'all' || t.group === group)), ok = (v: number) => scoring === 'strict' ? v === 2 : v >= 1;
    expect(r.n).toBe(list.length); expect(r.scores.map(s => s.right)).toEqual([list.filter(t => ok(t.a)).length, list.filter(t => ok(t.b)).length]);
    expect(r.only).toEqual([list.filter(t => ok(t.a) && !ok(t.b)).length, list.filter(t => ok(t.b) && !ok(t.a)).length]); expect(r.chance).toBeCloseTo(sign(...r.only), 10); expect(r.verdict).toBe(r.gap === 0 ? 'tie' : sign(...r.only) < 0.05 ? 'apart' : 'luck');
  }
});
it('seen tasks: the scores with and without them, and a gap that was only luck', () => {
  const all = run(), unseen = run({ unseen: true });
  expect(all.scores.map(s => s.right)).toEqual([19, 14]); expect(all.scores.map(s => pct(s.right / s.of))).toEqual(['52.8%', '38.9%']); expect(all.only).toEqual([13, 8]); expect(pct(all.chance)).toBe('38.3%'); expect(all.verdict).toBe('luck');
  expect(unseen.n).toBe(24); expect(unseen.scores.map(s => s.right)).toEqual([8, 9]); expect(unseen.scores.map(s => pct(s.right / s.of))).toEqual(['33.3%', '37.5%']); expect(unseen.only).toEqual([7, 8]); expect(pct(unseen.chance)).toBe('100.0%'); expect(unseen.verdict).toBe('luck');
  for (const part of ['36 題全部算，嚴格評分：系統甲過 19 題，52.8%；系統乙過 14 題，38.9%', '甲多 5 題', '剩下 24 題。甲掉到 8 題，33.3%；乙是 9 題，37.5%', '只有甲過的有 13 題，只有乙過的有 8 題', '38.3%', '12 題的題目和答案']) says(part);
  expect(seen.switches).toEqual(['unseen']); expect(seen.settings).toEqual({ unseen: false, scoring: 'strict', group: 'all' });
});
it('grading: lenient scoring lifts both systems, and in the real environment it turns a loss into a tie', () => {
  const lenient = run({ scoring: 'lenient' }); expect(lenient.scores.map(s => s.right)).toEqual([30, 25]); expect(lenient.scores.map(s => pct(s.right / s.of))).toEqual(['83.3%', '69.4%']); expect(lenient.scores.map((s, i) => s.right - run().scores[i].right)).toEqual([11, 11]);
  const mess = run({ group: 'messy' }), messLenient = run({ group: 'messy', scoring: 'lenient' }); expect(mess.scores.map(s => s.right)).toEqual([4, 10]); expect(mess.lenient).toEqual([10, 4]); expect(messLenient.scores.map(s => s.right)).toEqual([14, 14]); expect(messLenient.verdict).toBe('tie');
  for (const part of ['甲從 19 題變成 30 題，83.3%；乙從 14 題變成 25 題，69.4%', '各多了 11 題', '甲有 10 題只靠回覆算過，乙只有 4 題', '嚴格評分是甲 4 題、乙 10 題，寬鬆評分卻變成兩邊都是 14 題，打平']) says(part);
  expect(tableAt(AG21, 'ag21-grading', 0)).toHaveLength(2); expect(grading.switches).toEqual(['scoring']);
});
it('environment: the clean tables favour one system, the real ones the other, and only a part of it is luck', () => {
  const clean = run({ group: 'clean' }), cleanUnseen = run({ group: 'clean', unseen: true }), mess = run({ group: 'messy', unseen: true });
  expect(clean.scores.map(s => s.right)).toEqual([15, 4]); expect(clean.scores.map(s => pct(s.right / s.of))).toEqual(['83.3%', '22.2%']); expect(clean.only).toEqual([11, 0]); expect(pct(clean.chance)).toBe('0.1%'); expect(clean.verdict).toBe('apart');
  expect(cleanUnseen.n).toBe(9); expect(cleanUnseen.scores.map(s => s.right)).toEqual([7, 1]); expect(cleanUnseen.verdict).toBe('apart');
  expect(mess.n).toBe(15); expect(mess.scores.map(s => s.right)).toEqual([1, 8]); expect(mess.scores.map(s => pct(s.right / s.of))).toEqual(['6.7%', '53.3%']); expect(mess.only).toEqual([1, 8]); expect(pct(mess.chance)).toBe('3.9%'); expect(mess.verdict).toBe('apart'); expect(mess.chance).toBeLessThan(0.05);
  expect(run({ group: 'messy', unseen: true, scoring: 'lenient' }).verdict).toBe('luck');
  for (const part of ['甲過 15 題，83.3%；乙只過 4 題，22.2%', '只有甲過的有 11 題，只有乙過的是 0 題，光靠運氣的機會只有 0.1%', '剩 15 題：甲只過 1 題，6.7%；乙過 8 題，53.3%', '機會是 3.9%', '那一組裡有 9 題可能被看過']) says(part);
  expect(env.switches).toEqual(['group', 'unseen', 'scoring']); expect(env.settings).toEqual({ unseen: true, scoring: 'strict', group: 'all' });
});
it('the three public benchmarks: only what they measure, with the date they were read, and no score of any system', () => {
  const t = tableAt(AG21, 'ag21-what', 0); expect(t.map(r => r[0])).toEqual(['SWE-bench', 'τ-bench', 'WebArena']); expect(t[0][2]).toContain('2,294'); expect(t[0][2]).toContain('12 個');
  says('查閱日期 2026-12-21'); expect(prose.match(/查閱日期 2026-12-21/g)!.length).toBeGreaterThanOrEqual(1); says('這是這一課的推論，不是論文的結論'); expect(prose).toContain('不列任何模型的排行或分數'); expect(prose).toContain('示意資料');
  expect(JSON.stringify(AG21)).not.toContain('**'); expect(JSON.stringify(AG21)).not.toMatch(/GPT|Claude|Gemini/); expect(prose).toContain('LLM20'); expect(AG21.sections.flatMap(s => s.blocks).some(b => b.type === 'callout' && b.tone === 'warning')).toBe(true);
});
it('every number in the prose, the tables and the explanations is the engine’s or a quotation', () => {
  const engine = new Set<number>(), round = (v: number) => Number((v * 100).toFixed(1)), add = (...v: number[]) => v.forEach(x => engine.add(x));
  for (const unseen of [false, true]) for (const scoring of ['strict', 'lenient'] as const) for (const group of ['all', 'clean', 'messy']) {
    const r = run({ unseen, scoring, group }); add(r.n, r.seen, r.gap, Math.abs(r.gap), round(r.chance), ...r.only, ...r.lenient); for (const s of r.scores) add(s.right, round(s.right / s.of), round(s.range[0]), round(s.range[1]));
  }
  add(36, 12, 18, 9, 3, 15, 5, 11, 2294, 5, 0, 1, 3, 2, 4, 6, 10);
  const cells = AG21.sections.flatMap(s => s.blocks.flatMap(b => b.type === 'table' ? b.rows.flat() : [])), text = [prose, ...cells, ...AG21.agents!.exercises.map(e => e.explanation), AG21.motivation].join('\n').replace(/AG\d+|LLM\d+|ag21-\w+|2026-12-21|T\d\d/g, '');
  const stray = [...text.matchAll(/\d[\d,]*(?:\.\d+)?/g)].map(m => m[0].replace(/,/g, '')).map(Number).filter(v => !engine.has(v)); expect(stray).toEqual([]);
});
it('the design: one choice works, and each typical mistake fails for the reason it gives', () => {
  const e = exercise('ag21-p-design') as Extract<AgentExercise, { kind: 'design' }>, fields = designFields(e.task), all = fields.reduce<Record<string, string>[]>((list, f) => list.flatMap(v => f.options.map(o => ({ ...v, [f.id]: o.value }))), [{}]);
  expect(all).toHaveLength(2 * 2 * 3); expect(all.filter(a => checkAgentAnswer(e, a).ok)).toEqual([{ unseen: 'yes', scoring: 'strict', group: 'messy' }]);
  const said = (m: number) => checkAgentAnswer(e, e.mistakes[m].answer).messages.join(' '); expect(said(0)).toContain('3 題可能被看過'); expect(said(1)).toContain('只靠最後一句回覆'); expect(said(2)).toContain('有 9 題不是'); expect(said(3)).toContain('只剩 9 題');
  for (const part of ['剩 15 題', '3.9%']) expect(e.explanation).toContain(part); expect(BENCH_WORDS.apart).toBe('差距不太像只是運氣');
});
it('the tables and the sorting ask what the engine says, and every exercise has more than one mistake that fails', () => {
  for (const x of AG21.agents!.exercises) {
    if (x.kind === 'table') expect(checkAgentAnswer(x, Object.fromEntries(x.blanks.map(b => [b.id, String(b.answer)]))).ok, x.id).toBe(true);
    expect(x.mistakes.length).toBeGreaterThanOrEqual(2); for (const m of x.mistakes) expect(checkAgentAnswer(x, m.answer).ok, x.id).toBe(false);
  }
  const c = exercise('ag21-p-ask') as Extract<AgentExercise, { kind: 'classify' }>; expect(c.items).toHaveLength(8); expect([0, 1, 2, 3].map(i => c.items.filter(x => x.answer === i).length)).toEqual([2, 2, 2, 2]);
});
it('the quiz: eight questions, the right answer in every place, and not always the longest', () => {
  const q = AG21.quiz; expect(q).toHaveLength(8); expect([0, 1, 2, 3].map(i => q.filter(x => x.answer === i).length)).toEqual([2, 2, 2, 2]);
  expect(q.filter(x => x.options[x.answer].length === Math.max(...x.options.map(o => o.length))).length).toBeLessThanOrEqual(3);
  const t = q.map(x => x.prompt + x.options.join('') + x.explanation).join(''); for (const part of ['52.8%', '33.3%', '38.3%', '13 題', '8 題']) expect(t).toContain(part); expect(pct(run().chance)).toBe('38.3%');
});
