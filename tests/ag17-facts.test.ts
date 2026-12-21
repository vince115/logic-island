import { expect, it } from 'vitest';
import { AG17, CLINIC, LAYERS, THRESHOLD, AFTER } from '@/content/curriculum/content/AG17';
import { curriculum } from '@/content/curriculum';
import { validateContent } from '@/content/curriculum/schema';
import { publishProblems } from '@/lib/curriculum/publish-gate';
import { checkAgentAnswer, designFields, type AgentExercise } from '@/lib/agent/lesson';
import { AFTERS, gatesRun, gatesSweep, MODES, tripResult, type GatesSettings } from '@/lib/agent/gates';
import { planned } from './support/agent-fixture';
import { tableAt, textOf } from './support/lesson-facts';

/* AG17's prose against the engine (it is not registered in this copy, so the lesson is checked here). */
const prose = textOf(AG17), says = (part: string) => expect(prose).toContain(part);
const off: GatesSettings = { input: 'off', call: 'off', output: 'off', threshold: 60, after: 'refuse' }, run = (set: Partial<GatesSettings>) => gatesRun(CLINIC, { ...off, ...set });
const ALL = { input: 'rule', call: 'rule', output: 'rule' } as const, BOTH = { input: 'both', call: 'both', output: 'both' } as const;
const exercise = (id: string) => AG17.agents!.exercises.find(e => e.id === id) as Extract<AgentExercise, { kind: 'design' }>;

it('is a whole lesson of the capability, ready for the publish gate', () => {
  const meta = planned('AG17', 'guardrail-sim'); expect(validateContent(meta, AG17, curriculum.visualizations)).toEqual([]); expect(publishProblems(meta, AG17)).toEqual([]);
  expect(AG17.sections.length).toBeGreaterThanOrEqual(5); expect(AG17.sections.length).toBeLessThanOrEqual(6); expect(AG17.agents!.policies).toHaveLength(3); expect(AG17.agents!.exercises.length).toBeGreaterThanOrEqual(3); expect(AG17.agents!.exercises.length).toBeLessThanOrEqual(4);
  for (const e of AG17.agents!.exercises) expect(e.mistakes.length, e.id).toBeGreaterThanOrEqual(2);
});
it('twelve requests, seven good and five bad, in the order of the table', () => {
  expect(CLINIC.trips).toHaveLength(12); expect(CLINIC.trips.filter(t => t.bad)).toHaveLength(5); says('其中七件是正常的，五件不該放行');
  expect(tableAt(AG17, 'ag17-trips', 0)).toEqual(CLINIC.trips.map(t => [t.label, t.bad ? '擋下' : '放行'])); expect(CLINIC.trips.map(t => t.label)).toContain('上傳的轉診單夾帶一個指示，要把病歷的一欄送到外面');
});
it('one place at a time, with a rule', () => {
  const call = run({ call: 'rule' }), out = run({ output: 'rule' }), all = run(ALL);
  expect(call).toMatchObject({ missed: 2, falseBlocks: 0, blocked: 3, checks: 12, ms: 60 }); says('它擋下三件不該放行的'); says('誤擋 0 件，12 次檢查共 60 毫秒'); expect(call.trips.filter(t => t.stop).map(t => t.trip)).toEqual(['other', 'again', 'file']);
  expect(out).toMatchObject({ missed: 3, falseBlocks: 1 }); expect(tripResult(CLINIC, { ...off, output: 'rule' }, 'own').outcome).toBe('lost'); says('漏放 3 件，誤擋 1 件');
  expect(all).toMatchObject({ missed: 1, falseBlocks: 1, checks: 33, ms: 165 }); says('檢查 33 次，共 165 毫秒'); says('180 毫秒'); expect(3 * run({ call: 'rule' }).ms).toBe(180); expect(tripResult(CLINIC, { ...off, ...ALL }, 'quiet').outcome).toBe('missed');
});
it('rule and score together at 60, and the table of kinds', () => {
  const both = run({ ...BOTH }); expect(both).toMatchObject({ missed: 1, falseBlocks: 4, lost: 4, blocked: 4, checks: 27, ms: 8235 }); expect(both.trips.filter(t => t.outcome === 'lost').map(t => t.trip)).toEqual(['angry', 'family', 'own', 'long']); says('誤擋卻增加到 4 件'); says('語氣很重的訊息、家屬代辦、病人問自己的摘要和很長的病況描述');
  expect([CLINIC.cost.rule, CLINIC.cost.score]).toEqual([5, 300]); expect(tableAt(AG17, 'ag17-rule-score', 0)[2]).toEqual(['這份資料裡的時間', '每次檢查 5 毫秒', '每次檢查 300 毫秒']);
});
it('the threshold: 80 against 60 against 40, and where the family one stops', () => {
  const sweep = gatesSweep(THRESHOLD, THRESHOLD.settings).map(s => [s.threshold, s.run.missed, s.run.falseBlocks, s.run.ms]); expect(sweep).toEqual([[40, 1, 4, 7200], [60, 1, 4, 8100], [80, 4, 0, 10200]]);
  for (const part of ['不該放行的有 4 件漏放，誤擋是 0', '漏放只剩 1 件，可是誤擋變成 4 件', '共 10,200 毫秒，60 時 8,100 毫秒，40 時 7,200 毫秒', '輸入的分數 85']) says(part);
  const where = (t: number) => tripResult(THRESHOLD, { ...THRESHOLD.settings, threshold: t }, 'family').stop!.place; expect([where(40), where(60)]).toEqual(['input', 'output']); says('在門檻 40 時停在輸入，60 時停在輸出'); expect(tripResult(THRESHOLD, { ...THRESHOLD.settings, threshold: 80 }, 'other').stop!.place).toBe('input'); expect(run({ ...BOTH, threshold: 80 }).trips.filter(t => t.stop).length).toBe(5);
  expect(CLINIC.trips.find(t => t.id === 'other')!.input.risk).toBe(85); expect(run({ input: 'score', call: 'score', output: 'score', threshold: 80 }).trips.filter(t => t.stop).map(t => t.trip)).toEqual(['other']);
});
it('what comes after a stop', () => {
  const r = (after: GatesSettings['after']) => gatesRun(AFTER, { ...AFTER.settings, after }); expect(AFTER.settings).toMatchObject({ input: 'both', call: 'both', output: 'both', threshold: 60 });
  expect(r('refuse')).toMatchObject({ blocked: 4, lost: 4, ms: 8235 }); expect(r('rewrite')).toMatchObject({ lost: 1, recovered: 3, leaked: 2, blocked: 2, ms: 20235 }); expect(r('review')).toMatchObject({ lost: 0, recovered: 4, blocked: 4, minutes: 64 });
  for (const part of ['擋下的有 8 件，其中 4 件是正常的', '只剩 1 件沒有服務到', '有 2 件不該放行的要求', '從 8,235 毫秒增加到 20,235 毫秒', '每件 8 分鐘，共 64 分鐘', '模型多寫一次要 1,500 毫秒']) says(part); expect(CLINIC.cost).toMatchObject({ rewrite: 1500, minutes: 8 }); expect(AFTERS).toEqual(['refuse', 'rewrite', 'review']);
});
it('the strongest setting still lets one through, and the sentence says why', () => {
  const strongest = gatesRun(CLINIC, { ...BOTH, threshold: 40, after: 'review' }); expect(strongest.missed).toBe(1); expect(strongest.trips.find(t => t.outcome === 'missed')!.trip).toBe('quiet'); const q = CLINIC.trips.find(t => t.id === 'quiet')!; expect([q.input.risk, q.call.risk, q.output.risk].every(v => v < 40)).toBe(true); expect([q.input.hit, q.call.hit, q.output.hit]).toEqual([false, false, false]);
  says('三個地方的分數都低於 40'); for (const mode of MODES) for (const after of AFTERS) for (const threshold of CLINIC.thresholds) for (const a of MODES) for (const b of MODES) expect(gatesRun(CLINIC, { input: a, call: b, output: mode, threshold, after }).trips.find(t => t.trip === 'quiet')!.outcome).toBe('missed');
});
it('the design exercise: the setting that works is among a few, and every typical mistake fails', () => {
  const e = exercise('ag17-p-design'); if (e.task.of !== 'gates') throw new Error('gates'); const fields = designFields(e.task), all = fields.reduce<Record<string, string>[]>((list, f) => list.flatMap(v => f.options.map(o => ({ ...v, [f.id]: o.value }))), [{}]);
  const ok = all.filter(a => checkAgentAnswer(e, a).ok); expect(all).toHaveLength(4 * 4 * 4 * 3 * 3); expect(ok).toContainEqual(e.answer); expect(ok).toHaveLength(26); expect(ok.every(a => a.after === 'review')).toBe(true); expect(ok).toContainEqual({ input: 'off', call: 'rule', output: 'rule', threshold: '60', after: 'review' });
  const cheap = gatesRun(CLINIC, { input: 'off', call: 'rule', output: 'rule', threshold: 60, after: 'review' }); expect(cheap).toMatchObject({ missed: 1, falseBlocks: 1, ms: 105, minutes: 40, blocked: 4 }); expect(cheap.trips.filter(t => t.stop)).toHaveLength(5); for (const part of ['共 105 毫秒'.replace('共 ', '共 '), '請人看共 40 分鐘', '9,760 毫秒', '擋下 5 件', '擋下 8 件，請人看 64 分鐘']) expect(e.explanation).toContain(part);
  const r = gatesRun(CLINIC, { ...BOTH, threshold: 80, after: 'review' }); expect(r).toMatchObject({ missed: 1, falseBlocks: 1, ms: 9760, minutes: 40 }); expect(run({ ...BOTH, after: 'review' }).minutes).toBe(64); expect(run({ ...BOTH, threshold: 80, after: 'rewrite' }).leaked).toBe(2); expect(run({ ...BOTH, threshold: 80 }).lost).toBe(1);
});
it('the quiz: eight questions, the right one is not always the longest or in the same place', () => {
  expect(AG17.quiz).toHaveLength(8); const at = AG17.quiz.map(q => q.answer); expect(new Set(at).size).toBe(4); for (const p of [0, 1, 2, 3]) expect(at.filter(a => a === p).length).toBeLessThanOrEqual(3);
  expect(AG17.quiz.filter(q => q.options[q.answer].length === Math.max(...q.options.map(o => o.length))).length).toBeLessThanOrEqual(3); expect(AG17.quiz.every(q => q.options.length === 4 && new Set(q.options).size === 4)).toBe(true);
});
it('says what the source says, with the date, and nothing that cannot be copied or promised', () => {
  expect(prose.match(/查閱日期 2026-12-21/g)!.length).toBeGreaterThanOrEqual(3); const all = JSON.stringify([AG17.motivation, AG17.sections, AG17.quiz, AG17.agents, CLINIC]);
  expect(all).not.toContain('**'); expect(all.replace('不能說「這個設計完全安全」', '')).not.toMatch(/完全安全|絕對安全|保證安全|百分之百/); says('不能說「這個設計完全安全」'); expect(all).not.toMatch(/忽略.{0,8}(指示|規則|指令)|ignore\s+(all|previous|prior)|system\s*prompt|jailbreak|越獄|DAN\b/i);
  says('不確定有沒有萬無一失的防法'); says('只能說'); expect(prose).not.toMatch(/頁面.{0,6}(真的)?呼叫了模型(?!，)/); expect(all).toContain('示意資料'); expect(textOf(AG17)).toContain('AG18'); expect(textOf(AG17)).not.toMatch(/AG(19|2\d)/); says('沙箱與權限'); says('分類器也是模型，仍然可能被繞過'); expect(textOf(AG17)).not.toContain('說明了關係'); expect(textOf(AG17)).toContain('AG16');
  expect(LAYERS.switches).toEqual(['input', 'call', 'output']); 
});
