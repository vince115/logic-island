import { expect, it } from 'vitest';
import { AG15 } from '@/content/curriculum/content/AG15';
import { curriculum } from '@/content/curriculum';
import { validateContent } from '@/content/curriculum/schema';
import { publishProblems } from '@/lib/curriculum/publish-gate';
import { agentContentProblems, checkAgentAnswer, designFields, type AgentExercise } from '@/lib/agent/lesson';
import { ARCHS, FATE_WORDS, teamRun, type Arch, type TeamExplorer, type TeamSettings } from '@/lib/agent/team';
import { planned } from './support/agent-fixture';
import { tableAt, textOf } from './support/lesson-facts';

/* AG15's prose against the engine: one piece of research by one agent, a lead with helpers, a hand-over and a group. It is not registered in this copy. */
const [arch, brief, error] = AG15.agents!.teams!, prose = textOf(AG15), says = (part: string) => expect(prose).toContain(part), n = (x: number) => x.toLocaleString('en-US');
const run = (id: string, a: Arch, more: Partial<TeamSettings> = {}, x: TeamExplorer = arch) => teamRun(x, id, { arch: a, brief: 'full', format: 'fixed', check: false, ...more });
const fates = (r: ReturnType<typeof run>) => r.fates.map(f => f.fate);
const exercise = (id: string) => AG15.agents!.exercises.find(e => e.id === id) as Extract<AgentExercise, { kind: 'design' }>;
const every = (e: ReturnType<typeof exercise>) => designFields(e.task).reduce<Record<string, string>[]>((list, f) => list.flatMap(v => f.options.map(o => ({ ...v, [f.id]: o.value }))), [{}]);

it('is a whole lesson of the capability, ready for the publish gate', () => {
  const meta = planned('AG15', 'multi-agent-board'); expect(validateContent(meta, AG15, curriculum.visualizations)).toEqual([]); expect(publishProblems(meta, AG15)).toEqual([]); expect(agentContentProblems(AG15.agents!)).toEqual([]);
  expect(AG15.agents!.teams).toHaveLength(3); expect(AG15.agents!.exercises.map(e => e.kind)).toEqual(['table', 'table', 'design', 'classify']);
});
it('four ways, four questions that have to be read: one agent loses the first, the lead is quick, the hand-over is cheap, the group is dear', () => {
  const r = Object.fromEntries(ARCHS.map(a => [a, run('whole', a)])); expect(r.single).toMatchObject({ tokens: 32920, seconds: 102, peak: 10060, calls: 4, reported: 3 }); expect(fates(r.single)).toEqual(['lost', 'right', 'right', 'right']); expect(arch.model.window).toBe(12000);
  expect(r.team).toMatchObject({ tokens: 23100, seconds: 57, peak: 4840, calls: 6, reported: 4 }); expect(r.team.events.map(e => e.who)).toEqual(['lead', 'agent', 'agent', 'agent', 'agent', 'merge']); expect(r.team.events.at(-2)!.tasks).toEqual(['cost']); expect(r.team.events.at(-2)!.at).toBe(r.team.events[1].to);
  expect(r.handoff).toMatchObject({ tokens: 19870, seconds: 102, peak: 5440, reported: 4 }); expect(r.group).toMatchObject({ tokens: 57540, seconds: 114, peak: 10300, calls: 8, reported: 3 }); expect(fates(r.group)[0]).toBe('lost');
  for (const part of ['放不下，最舊的「車價與補助」被擠掉', '四件事只對三件，用了 32,920 個 token，花 102 秒', '呼叫 6 次：1 次分配、4 位子 Agent 各 1 次、1 次合成', '用了 23,100 個 token，只要 57 秒', '最長的一次請求只有 4,840 個', '「每年的使用費用」要用到車價的結果', '只用 19,870 個 token', '時間和單一 Agent 一樣，102 秒', '57,540 個 token', '每一輪還要多一次呼叫', '上限是 12,000 個 token']) says(part);
  expect(tableAt(AG15, 'ag15-compare', 0)).toEqual(['single', 'team', 'handoff', 'group'].map(a => { const x = r[a as Arch]; return [{ single: '單一 Agent', team: '協調者加子 Agent', handoff: '交接', group: '群組協作' }[a]!, `${x.reported}`, n(x.tokens), `${x.seconds}`, n(x.peak)]; }));
  expect(Math.max(...ARCHS.map(a => r[a].tokens))).toBe(r.group.tokens); expect(r.handoff.tokens).toBeLessThan(r.team.tokens); expect(r.team.tokens).toBeLessThan(r.single.tokens);
});
it('with little to read the one agent is the cheapest, and the lead is dearer by its own two calls', () => {
  const s = run('small', 'single'), t = run('small', 'team'); expect(s).toMatchObject({ tokens: 4090, seconds: 10, reported: 2 }); expect(t).toMatchObject({ tokens: 7490, seconds: 11, reported: 2 }); for (const a of ARCHS.slice(1)) expect(run('small', a).tokens).toBeGreaterThan(s.tokens);
  expect(t.events.filter(e => e.who === 'lead' || e.who === 'merge')).toHaveLength(2); says('單一 Agent 只要 4,090 個 token、10 秒，兩件都對'); says('協調者要 7,490 個 token、11 秒');
});
it('a short brief: faster and cheaper, and wrong twice, with a page read twice', () => {
  const full = run('whole', 'team', {}, brief), one = run('whole', 'team', { brief: 'one' }, brief); expect(one).toMatchObject({ tokens: 22060, seconds: 37, repeated: 1, reported: 2 }); expect(fates(one)).toEqual(['right', 'right', 'early', 'thin']); expect(full.tokens - one.tokens).toBe(1040); expect(full.seconds - one.seconds).toBe(20);
  for (const part of ['只要 37 秒，用了 22,060 個 token，比原來省 1,040 個 token 和 20 秒', '四件事只對兩件', '重複讀了 1 份']) says(part); expect(brief.tasks.find(t => t.id === 'warranty')!.gap).toBe('電池保固的年限和里程');
  expect(brief.overlaps).toEqual([expect.objectContaining({ a: 'charge', b: 'cost' })]);
});
it('a free format: a little longer for the lead, and for a hand-over the whole conversation, which no longer fits', () => {
  const fixed = run('whole', 'team', {}, brief), free = run('whole', 'team', { format: 'free' }, brief), pass = run('whole', 'handoff', { format: 'free' }, brief); expect(brief.model.more).toBe(60); expect(free.tokens).toBe(24192); expect(fixed.tokens).toBe(23100);
  expect(pass).toMatchObject({ tokens: 34730, peak: 10448 }); expect(fates(pass)[0]).toBe('lost'); expect(run('whole', 'handoff', {}, brief).tokens).toBe(19870); for (const part of ['token 從 23,100 變成 24,192', '最長的一次請求有 10,448 個 token，token 從 19,870 變成 34,730', '長 60%']) says(part);
});
it('an old source goes on to the job that uses it, and a check finds it only where there is something to compare', () => {
  const none = run('old', 'team', {}, error), checked = run('old', 'team', { check: true }, error), blind = run('old', 'team', { check: true, format: 'free' }, error), hand = run('old', 'handoff', {}, error);
  expect(fates(none)).toEqual(['stale', 'right', 'passed', 'right']); expect(none.fates[2].from).toBe('price'); expect(none.reported).toBe(2); expect(fates(hand)).toEqual(['stale', 'right', 'passed', 'right']);
  expect(checked).toMatchObject({ tokens: 37300, seconds: 114, calls: 10, reported: 4, checked: 'caught' }); expect(fates(checked)).toEqual(['fixed', 'right', 'fixed', 'right']); expect(checked.tokens - none.tokens).toBe(14200); expect(checked.seconds - none.seconds).toBe(57);
  expect(blind).toMatchObject({ tokens: 27272, checked: 'blind', reported: 2 }); const clean = run('whole', 'team', { check: true }, error); expect(clean.checked).toBe('clean'); expect(clean.tokens - run('whole', 'team', {}, error).tokens).toBe(2600); expect(clean.seconds - run('whole', 'team', {}, error).seconds).toBe(3);
  for (const part of ['37,300 個 token、114 秒、10 次呼叫，原來是 23,100 個、57 秒、6 次', '多了 14,200 個 token 和 57 秒', '從 23,100 變成 25,700，多 2,600 個 token，多 3 秒', '（27,272 個）', '四件事仍然只對兩件', '四件事只對兩件。「車價與補助」用了舊資料']) says(part);
});
it('every number in the prose, the tables and the explanations is the engine’s or a quotation', () => {
  const engine = new Set<number>(); for (const id of ['small', 'whole', 'old']) for (const a of ARCHS) for (const set of [{}, { brief: 'one' }, { format: 'free' }, { check: true }, { check: true, format: 'free' }] as Partial<TeamSettings>[]) { const r = run(id, a, set); for (const v of [r.tokens, r.seconds, r.peak, r.calls, r.reported, r.repeated, ...r.events.flatMap(e => [e.input, e.output])]) engine.add(v); }
  for (const v of [80, 7000, 27000, 40000, 70, 120, 32920 - 23100, 14200, 2600, 1040, 20, 57, 3, 60, 12000, 90.2, 4, 15, 2025, 2026, 2021, 12, 21, 6, 1600, 7, 14, 1, 2, 0]) engine.add(v);
  const cells = AG15.sections.flatMap(s => s.blocks.flatMap(b => b.type === 'table' ? b.rows.flat() : [])), text = [prose, ...cells, ...AG15.agents!.exercises.map(e => e.explanation), AG15.motivation].join('\n').replace(/AG\d+|ag15-\w+|Claude \w+ 4|2026-12-21|\d{4} 年 \d+ 月 \d+ 日/g, '');
  const stray = [...text.matchAll(/\d[\d,]*(?:\.\d+)?/g)].map(m => m[0].replace(/,/g, '')).map(Number).filter(v => !engine.has(v)); expect(stray).toEqual([]);
});
it('sources: every claim about a product or a paper carries the date it was read, and there is no bold', () => {
  for (const part of ['90.2%', '約是一般對話的 4 倍，多 Agent 系統約 15 倍（查閱日期 2026-12-21）', 'transfer_to_refund_agent', '（查閱日期 2026-12-21）', '1,600 多筆', '14 種失敗']) says(part); expect(prose.match(/查閱日期 2026-12-21/g)!.length).toBeGreaterThanOrEqual(4);
  expect(JSON.stringify(AG15)).not.toContain('**'); for (const s of AG15.sections) expect(s.blocks.some(b => b.type === 'p')).toBe(true);
});
it('the design: only a few ways work, and each typical mistake fails for the reason it gives', () => {
  const e = exercise('ag15-p-design'), ok = every(e).filter(a => checkAgentAnswer(e, a).ok); expect(every(e)).toHaveLength(4 ** 3 * 8); expect(ok).toEqual([{ 'arch.small': 'single', 'arch.whole': 'team', 'arch.old': 'team', brief: 'full', format: 'fixed', check: 'yes' }, { 'arch.small': 'handoff', 'arch.whole': 'team', 'arch.old': 'team', brief: 'full', format: 'fixed', check: 'yes' }].sort((a, b) => JSON.stringify(ok).indexOf(JSON.stringify(a)) - JSON.stringify(ok).indexOf(JSON.stringify(b))));
  const said = (m: number) => checkAgentAnswer(e, e.mistakes[m].answer).messages.join(' '); expect(said(0)).toContain('超過 7,000 個'); expect(said(1)).toContain('超過 27,000 個'); expect(said(2)).toContain(FATE_WORDS.stale); expect(said(3)).toMatch(/超過/); expect(said(4)).toContain(FATE_WORDS.stale);
  const t = e.task; if (t.of !== 'team') throw new Error('team'); const heavy = teamRun(t.data, 'old', { arch: 'team', brief: 'one', format: 'fixed', check: true }); expect(heavy.tokens).toBeGreaterThan(40000); expect(run('whole', 'handoff', { check: true }).seconds).toBe(105); expect(run('whole', 'handoff').seconds).toBe(102);
  for (const part of ['交接要 105 秒', '超過 7,000 個 token', '80 秒']) expect(e.explanation).toContain(part);
});
it('the tables ask what the engine says, and a classification uses every category', () => {
  for (const id of ['ag15-p-compare', 'ag15-p-brief']) { const e = exercise(id) as unknown as Extract<AgentExercise, { kind: 'table' }>; expect(checkAgentAnswer(e, Object.fromEntries(e.blanks.map(b => [b.id, String(b.answer)]))).ok).toBe(true); }
  const c = AG15.agents!.exercises[3] as Extract<AgentExercise, { kind: 'classify' }>; expect(new Set(c.items.map(i => i.answer))).toEqual(new Set([0, 1, 2, 3])); expect(c.categories).toEqual(['單一 Agent', '協調者加子 Agent', '交接', '群組協作']);
  for (const e of AG15.agents!.exercises) expect(e.mistakes.length).toBeGreaterThanOrEqual(2);
});
it('the quiz: eight questions, the right answer in every place, and not always the longest', () => {
  const q = AG15.quiz; expect(q).toHaveLength(8); expect([0, 1, 2, 3].map(i => q.filter(x => x.answer === i).length)).toEqual([2, 2, 2, 2]);
  const longest = q.filter(x => x.options[x.answer].length === Math.max(...x.options.map(o => o.length))); expect(longest.length).toBeLessThanOrEqual(3);
});
