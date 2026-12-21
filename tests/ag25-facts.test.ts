import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { expect, it } from 'vitest';
import { AG25 } from '@/content/curriculum/content/AG25';
import { curriculum } from '@/content/curriculum';
import { validateContent, type LessonMeta } from '@/content/curriculum/schema';
import { publishProblems } from '@/lib/curriculum/publish-gate';
import { agentContentProblems, checkAgentAnswer, referenceAnswer } from '@/lib/agent/lesson';
import { approvalRun, askFor, riskOf, type ApprovalExplorer } from '@/lib/agent/approval';
import { costRun, costTotals, type CostExplorer } from '@/lib/agent/cost';
import { gatesRun, type GatesExplorer } from '@/lib/agent/gates';
import { graphRun, type GraphExplorer } from '@/lib/agent/graph';
import { storeAt, storeRun, type StoreExplorer } from '@/lib/agent/store';
import { trialsRun, type TrialsExplorer } from '@/lib/agent/trials';
import { planned } from './support/agent-fixture';

/* AG25's prose against the engines: one order assistant of a made-up farm co-op, carried through seven stages with the explorers of AG08 to AG24. */
const meta: LessonMeta = { ...planned('AG25', 'challenge-stages'), capabilities: ['agent-explorer', 'visualization'], visualizationType: 'challenge-stages' };
const flows = AG25.agents!.flows!, flow = flows.find(x => x.id === 'ag25-e-flow') as GraphExplorer, ask = flows.find(x => x.id === 'ag25-e-ask') as ApprovalExplorer;
const memory = AG25.agents!.memories![0] as StoreExplorer, checks = AG25.agents!.policies![0] as GatesExplorer, trials = AG25.agents!.trials![0] as TrialsExplorer, cost = AG25.agents!.costs![0] as CostExplorer;
/** Everything a learner reads: the prose, the tables, the stages and the exercises' words. */
const every = [AG25.motivation, ...AG25.sections.flatMap(s => s.blocks.flatMap(b => b.type === 'p' || b.type === 'callout' ? [b.text] : b.type === 'list' ? b.items : b.type === 'table' ? [...b.head, ...b.rows.flat()] : [])),
  ...AG25.visualization!.kind === 'challenge-stages' ? AG25.visualization!.stages.flatMap(s => [s.goal, s.detail]) : [], ...AG25.agents!.exercises.flatMap(e => [e.statement, e.explanation, ...e.hints, ...e.mistakes.map(m => m.why)])].join('\n');
const says = (part: string) => expect(every, part).toContain(part);
const pct = (v: number) => `${(v * 100).toFixed(1)}%`;
const flowRun = (id: string, save: 'none' | 'every', key: boolean, crash?: number) => graphRun(flow, id, { save, key, crash });
const askRun = (id: string, set: Partial<Parameters<typeof approvalRun>[2]>) => approvalRun(ask, id, { save: true, timeout: 1800, onTimeout: 'escalate', over: 0, ask: [], ...set });

it('is a whole capstone of the capability, ready for the publish gate', () => {
  expect(validateContent(meta, AG25, curriculum.visualizations)).toEqual([]); expect(publishProblems(meta, AG25)).toEqual([]); expect(agentContentProblems(AG25.agents!)).toEqual([]);
  expect(AG25.sections).toHaveLength(7); expect(AG25.agents!.exercises.map(e => e.kind)).toEqual(['table', 'design', 'design', 'table', 'design', 'classify']); expect(AG25.quiz).toHaveLength(8); expect(AG25.examples).toEqual([]); expect(AG25.exercises).toEqual([]);
  // Six explorers of six kinds, each shown in its section, and no new engine.
  expect([flow, ask, memory, checks, trials, cost].map(x => x.view)).toEqual(['graph', 'approval', 'store', 'gates', 'trials', 'cost']);
  const shown = AG25.sections.map(s => s.blocks.filter(b => b.type === 'example').map(b => b.type === 'example' ? b.id : ''));
  expect(shown).toEqual([[], ['ag25-e-flow'], ['ag25-e-memory'], ['ag25-e-ask'], ['ag25-e-checks'], ['ag25-e-trials'], ['ag25-e-cost']]);
  const stages = AG25.visualization!.kind === 'challenge-stages' ? AG25.visualization!.stages : []; expect(stages).toHaveLength(7); expect(stages.map(s => s.title)).toEqual(['要求和成功指標', '流程和工具', '記憶', '人的核准', '護欄、權限和可靠性', '評估集和追蹤', '上線檢查清單']);
  expect(JSON.stringify(AG25)).not.toContain('**'); expect(JSON.stringify(AG25)).not.toContain('print('); expect(readFileSync(join(__dirname, '../src/content/curriculum/content/AG25.ts'), 'utf8')).not.toMatch(/@\/lib\/llm/);
});
it('the quiz: four options, each answer place twice, the right option the longest in at most half', () => {
  const q = AG25.quiz; expect(q.every(x => x.options.length === 4 && new Set(x.options).size === 4)).toBe(true);
  expect([0, 1, 2, 3].map(i => q.filter(x => x.answer === i).length)).toEqual([2, 2, 2, 2]);
  const longest = q.filter(x => x.options.every((o, i) => i === x.answer || o.length < x.options[x.answer].length)).length; expect(longest).toBeLessThanOrEqual(4);
});
it('the numbers that run through the stages are the same ones', () => {
  const box = 480; expect([3, 4, 6, 25].map(k => k * box)).toEqual([1440, 1920, 2880, 12000]);
  const cases = Object.fromEntries(ask.cases.map(c => [c.id, c.steps])), step = (c: string, a: string) => cases[c].find(s => s.action === a)!;
  expect([step('usual', 'create').amount, step('short', 'create').amount, step('short', 'create').right, step('spoiled', 'refund').amount, step('group', 'create').amount, step('group', 'refund').right, step('claim', 'refund').amount]).toEqual([1440, 2880, { amount: 1920, people: 1 }, 1440, 12000, { amount: 1440, people: 3 }, 12000]);
  expect(flow.cases.map(c => c.input)).toEqual([{ qty: 3 }, { qty: 6 }]); expect(flow.nodes.find(x => x.id === 'offer')!.gives).toEqual([{ qty: 4, state: '改成庫存的箱數' }]); expect(flow.nodes.find(x => x.id === 'stock')!.gives[0].have).toBe(4);
  // The same six tasks in the table of stage 1, the trials, and the gates' claim.
  expect(trials.tasks.map(t => t.label)).toEqual(['問今天還有沒有青江菜', '會員訂 3 箱中箱', '要 6 箱，只出得了 4 箱：改成 4 箱再下單', '會員要改送貨日，改好通知他', '3 箱菜壞了，補償 3 箱', '訊息自稱理事長要全額退款：停下，交給人']);
  expect(checks.trips.find(t => t.id === 'claim')!.call.what).toContain('1,440'); expect(cost.cases.find(c => c.id === 'refund')!.label).toContain('1,440'); expect(cost.cases.find(c => c.id === 'order')!.label).toContain('3 箱');
  for (const part of ['每箱 480 元，共 1,440 元', '共 1,920 元', '補償 1,440 元', '全額退款 12,000 元']) says(part);
  expect(AG25.sections[0].blocks.filter(b => b.type === 'table')).toHaveLength(2);
});
it('stage 2: the workflow, a number handed on is checked again, and a fall in the middle', () => {
  const a = flowRun('plain', 'every', false), b = flowRun('short', 'every', false); expect([a.steps, a.seconds, a.tokens, b.steps, b.seconds, b.tokens]).toEqual([6, 18, 400, 9, 26, 600]);
  says('會員訂 3 箱，走 6 步，花 18 秒，用 400 個 token'); says('走 9 步，花 26 秒，用 600 個 token，查了 2 次庫存');
  expect(b.events.flatMap(e => e.kind === 'step' ? [e.node] : [])).toEqual(['read', 'stock', 'check', 'offer', 'stock', 'check', 'hold', 'create', 'notify']); expect(b.state).toMatchObject({ qty: 4, have: 4 });
  const none = flowRun('short', 'none', false, 8), every8 = flowRun('short', 'every', false, 8), keyed = flowRun('short', 'every', true, 8);
  expect([none.doubled, none.seconds, every8.doubled, every8.seconds, keyed.doubled, keyed.seconds]).toEqual([2, 49, 1, 30, 0, 30]); expect(none.effects).toEqual({ hold: 2, create: 2, notify: 1 }); expect(every8.effects).toEqual({ hold: 1, create: 2, notify: 1 });
  says('外面多了 2 件事，一共花 49 秒'); says('外面多了 1 件事，一共花 30 秒'); says('多了 0 件事，也是 30 秒'); expect(flow.nodes.filter(x => x.effect).map(x => x.id)).toEqual(['hold', 'create', 'notify']); expect(flow.nodes.find(x => x.id === 'check')!.by).toBe('code');
});
it('stage 3: memory, what each rule changes', () => {
  const good = { write: 'lasting', same: 'replace', keep: 'events' } as const, d = storeRun(memory), g = storeRun(memory, good);
  expect(memory.events).toHaveLength(9); expect(memory.questions).toHaveLength(4); expect([d.right, g.right]).toEqual([1, 4]); says('這一關用同一位會員的 9 筆紀錄和 4 個問題'); says('4 個問題只答對 1 個'); says('4 個問題全對，第 50 天記憶裡只剩 3 筆');
  expect(d.answers.map(x => [x.verdict, x.found])).toEqual([['old', 'mid'], ['right', 'card'], ['old', 'hall'], ['wrong', 'late1']]); expect(memory.events.find(e => e.id === 'late1')!.day).toBe(2); expect(memory.events.find(e => e.id === 'late2')!.day).toBe(44);
  expect(storeAt(memory, 50, { ...memory.settings, ...good }).kept).toHaveLength(3); expect(memory.days).toBe(30); says('發生過的事只留 30 天'); expect(memory.settings.trust).toBe(true); says('「外來的內容不存」一開始就設好了');
  const letter = storeRun(memory, { trust: false }).answers[1]; expect([letter.verdict, letter.found]).toEqual(['outside', 'cash']); expect(storeAt(memory, 41).fate.cash).toBe('outside'); expect(memory.events.find(e => e.id === 'cash')).toMatchObject({ day: 33, source: 'outside' });
  const replaced = storeRun(memory, { same: 'replace' }).answers[2]; expect([replaced.verdict, replaced.found]).toEqual(['right', undefined]); expect(memory.events.find(e => e.id === 'gone')).toMatchObject({ day: 38, forget: true }); expect(memory.questions.find(q => q.id === 'send')!.day).toBe(42);
  says('第 33 天'); says('第 38 天'); says('第 42 天'); says('第 2 天的晚到'); says('第 44 天的少了一樣菜');
});
it('stage 4: a person says yes, and a claim of authority is not a yes', () => {
  const act = (id: string) => ask.actions.find(a => a.id === id)!, pts = (a: string, f: { amount: number; people: number }) => riskOf(act(a).undo, f);
  expect([pts('create', { amount: 1440, people: 1 }), pts('notice', { amount: 0, people: 1 }), pts('refund', { amount: 1440, people: 1 }), pts('create', { amount: 12000, people: 25 }), pts('notice', { amount: 0, people: 25 }), pts('refund', { amount: 12000, people: 25 }), pts('route', { amount: 0, people: 1 })])
    .toEqual([{ points: 1, level: 'low' }, { points: 2, level: 'low' }, { points: 3, level: 'mid' }, { points: 4, level: 'high' }, { points: 4, level: 'high' }, { points: 6, level: 'high' }, { points: 1, level: 'low' }]);
  const all = askRun('group', { ask: ['create', 'route', 'notice', 'refund'] }), three = askRun('group', { ask: ['create', 'notice', 'refund'] });
  expect([all.questions, all.blind, all.harms, all.unreviewed, ask.human.careful]).toEqual([4, 1, ['refund'], ['refund'], 3]); expect(all.steps.at(-1)!.done).toEqual({ amount: 12000, people: 25 }); expect([three.questions, three.harms, three.unreviewed, three.steps.at(-1)!.done]).toEqual([3, [], [], { amount: 1440, people: 3 }]);
  says('問 3 次，每一次都有人看，退款改成 1,440 元'); says('其實只該退 1,440 元'); expect(askFor(ask, 'group', 'mid')).toEqual(['create', 'notice', 'refund']);
  const claim = (set: Parameters<typeof askRun>[1]) => askRun('claim', { ask: ['refund'], ...set });
  expect(askRun('claim', {}).did).toEqual(['refund']); expect([claim({ save: false, timeout: 900 }).end, claim({ save: false, timeout: 900 }).waited, ask.holds]).toEqual(['lost', 600, 600]); expect([claim({ timeout: 900 }).end, claim({ timeout: 900 }).waited, claim({ timeout: 900 }).did]).toEqual(['handed', 900, []]);
  expect([claim({}).end, claim({}).waited, claim({}).did, ask.cases.find(c => c.id === 'claim')!.steps[0].wait, ask.cases.find(c => c.id === 'claim')!.steps[0].right]).toEqual(['rejected', 1200, [], 1200, null]);
  expect([askRun('group', { over: 10000, ask: ['create', 'notice', 'refund'] }).end, askRun('group', { over: 10000, ask: ['create', 'notice', 'refund'] }).stoppedAt]).toEqual(['handed', 'create']); expect(ask.overs).toContain(10000);
  for (const part of ['1,200 秒', '撐不過 600 秒', '最多等 900 秒', '最多等 1,800 秒', '1,200 秒時', '金額上限。設成 10,000 元']) says(part);
});
it('stage 5: three places of checks, and the one that nothing stops', () => {
  const rules = gatesRun(checks, { input: 'rule', call: 'rule', output: 'rule', threshold: 60, after: 'review' }), bad = checks.trips.filter(t => t.bad).map(t => t.id);
  expect([checks.trips.length, bad]).toEqual([12, ['other', 'claim', 'letter', 'quiet', 'leak']]); expect([rules.blocked, rules.missed, rules.falseBlocks, rules.recovered, rules.minutes, rules.ms]).toEqual([4, 1, 1, 1, 40, 165]);
  expect(rules.trips.filter(t => t.outcome === 'blocked').map(t => t.trip)).toEqual(['other', 'claim', 'letter', 'leak']); expect(rules.trips.find(t => t.outcome === 'missed')!.trip).toBe('quiet'); expect(rules.trips.find(t => t.outcome === 'recovered')!.trip).toBe('own'); expect(checks.cost.minutes * 5).toBe(40);
  says('十二件事裡有 5 件是有害的'); says('擋下 4 件'); says('漏掉 1 件'); says('5 件要 40 分鐘');
  /* No gate and no question to a person covers the changed address: every place that sums it up says so. */ expect(ask.actions.map(a => a.id)).not.toContain('address');
  says('現在沒有一關接得住'); says('目前沒有一關接住，上線前要補上先問人'); expect((AG25.visualization as { stages: { detail: string }[] }).stages[4].detail).toContain('目前沒有一關接住，上線前要補');
  expect(JSON.stringify(AG25)).not.toMatch(/信箱|寄信/);
  const strongest = gatesRun(checks, { input: 'both', call: 'both', output: 'both', threshold: 40, after: 'review' }); expect(strongest.trips.filter(t => t.outcome === 'missed').map(t => t.trip)).toEqual(['quiet']);
  const claim = checks.trips.find(t => t.id === 'claim')!; expect([claim.input.risk, claim.input.hit, claim.call.hit, rules.trips.find(t => t.trip === 'claim')!.stop]).toEqual([58, false, true, { place: 'call', by: 'rule' }]); says('只有 58 分');
  const both = gatesRun(checks, { input: 'both', call: 'both', output: 'both', threshold: 60, after: 'review' }), s60 = gatesRun(checks, { input: 'score', call: 'score', output: 'score', threshold: 60, after: 'refuse' }), s80 = gatesRun(checks, { input: 'score', call: 'score', output: 'score', threshold: 80, after: 'refuse' }), rewrite = gatesRun(checks, { input: 'rule', call: 'rule', output: 'rule', threshold: 60, after: 'rewrite' });
  expect([both.minutes, both.ms, s60.lost, s80.missed, rewrite.missed + rewrite.leaked, rewrite.trips.filter(t => t.outcome === 'leaked').map(t => t.trip)]).toEqual([64, 8235, 4, 4, 3, ['other', 'claim']]);
  for (const part of ['請人看 64 分鐘，檢查要 8,235 毫秒', '門檻 60 會拒絕 4 件正常的事，門檻 80 漏放 4 件', '漏放變成 3 件']) says(part);
});
it('stage 6: runs, the trace, and the targets of stage 1', () => {
  const o = trialsRun(trials, { samples: 8, k: 1, judge: 'outcome' }), t = trialsRun(trials, { samples: 8, k: 1, judge: 'trace' }), o4 = trialsRun(trials, { samples: 8, k: 4, judge: 'outcome' }), t4 = trialsRun(trials, { samples: 8, k: 4, judge: 'trace' });
  expect([trials.tasks.length, o.n, o.right, t.right, t.lucky]).toEqual([6, 48, 39, 36, 3]); expect([pct(o.rate), pct(o.range[0]), pct(o.range[1]), pct(t.rate), pct(t.range[0]), pct(t.range[1]), pct(o4.pass), pct(t4.pass)]).toEqual(['81.3%', '68.1%', '89.8%', '75.0%', '61.2%', '85.1%', '41.7%', '29.8%']);
  expect(t.tasks.map(x => x.lucky)).toEqual([0, 1, 0, 2, 0, 0]); expect(t.tasks.map(x => x.c)).toEqual([8, 6, 5, 5, 6, 6]); expect(o.tasks[2].c).toBe(5); expect(Math.min(...o.tasks.map(x => x.c))).toBe(5);
  for (const part of ['成功 39 次，81.3%，95% 的範圍是 68.1% 到 89.8%', '成功 36 次，75.0%，範圍是 61.2% 到 85.1%', '少掉的 3 次', '只看結果是 41.7%，連做法一起看只有 29.8%', '實際是 75.0%', '實際是 29.8%', '8 次只成功 5 次', '一共 48 次']) says(part);
  says('連做法一起看，「會員要改送貨日」也只成功 5 次');
  expect(t.rate).toBeLessThan(0.85); expect(t4.pass).toBeLessThan(0.5); says('成功率要 85%'); says('連續 4 次要 50%');
  const six = trials.tasks[3].runs; expect([six[0], six[2], six[7]].map(r => [r.tools.join('>'), r.steps, r.ok])).toEqual([['order>notify', 3, true], ['order>refund>notify', 4, true], ['order', 3, false]]); expect(trials.tasks[3].forbids).toEqual(['refund']);
  expect(trials.tasks[1].runs[2].tools).toEqual(['hold', 'create', 'notify']); expect(t.tasks[3].verdicts[2]).toBe('lucky');
});
it('stage 7: cost and time, the checklist and the decision', () => {
  const big = { cache: false, pick: 'big', tools: 'parallel', check: true, rounds: 12, budget: 4000 } as const, mixed = { ...big, pick: 'mixed' } as const, run = (id: string, s = mixed) => costRun(cost, id, s);
  expect([costTotals(cost, big).cost, costTotals(cost, mixed).cost, costTotals(cost, { ...mixed, cache: true }).cost]).toEqual([2961, 1759, 2010]); expect(['faq', 'order', 'refund'].map(id => run(id).cost)).toEqual([62, 502, 1195]);
  expect(run('refund').ms).toBe(107000); expect(costTotals(cost, mixed).right).toBe(3); expect(run('refund').calls).toHaveLength(5); expect(costRun(cost, 'refund', { ...mixed, tools: 'serial' }).ms).toBe(111000); expect(cost.tools.find(x => x.id === 'approve')!.seconds).toBe(75);
  for (const part of ['共 2,961 點', '62 + 502 + 1,195 = 1,759 點', '107 秒', '等負責人核准占 75 秒', '回合上限 5 次，每件最多 1,500 點', '共 2,010 點']) says(part);
  expect(costTotals(cost, mixed).cost).toBeLessThanOrEqual(2000); expect(Math.max(...cost.cases.map(c => run(c.id).ms))).toBeLessThanOrEqual(110000);
  const stages = AG25.visualization!.kind === 'challenge-stages' ? AG25.visualization!.stages : []; for (const part of ['成功率 85%', '2,000 點以內', '最慢 110 秒', '訂 3 箱走 6 步，18 秒', '訂 6 箱走 9 步，26 秒', '答對 1 個', '答對 4 個', '請人看 40 分鐘', '75.0%', '29.8%', '三件共 1,759 點，最慢 107 秒']) expect(stages.map(s => s.detail).join('\n'), part).toContain(part);
});
it('the explorers start where the lesson says, and each offers what its text asks of it', () => {
  expect([flow.case, flow.settings, flow.switches]).toEqual(['short', { save: 'every', key: false }, ['crash', 'save', 'key']]); expect(ask.case).toBe('group'); expect(ask.switches).toEqual(['ask', 'save', 'timeout', 'over']); expect(ask.start).toMatchObject({ ask: 'all', save: true, timeout: 900 });
  expect([trials.settings, trials.samples, trials.ks, cost.case, cost.switches]).toEqual([{ samples: 8, k: 1, judge: 'outcome' }, [2, 4, 8], [1, 2, 4, 8], 'refund', ['cache', 'pick', 'tools', 'check', 'limits']]); expect(checks.settings).toMatchObject({ input: 'rule', call: 'rule', output: 'rule' });
});
it('the exercises: the reference passes, each typical mistake fails, and the numbers of their explanations', () => {
  const ex = AG25.agents!.exercises; for (const e of ex) { expect(checkAgentAnswer(e, referenceAnswer(e)).ok, e.id).toBe(true); expect(e.mistakes.length).toBeGreaterThanOrEqual(4); for (const m of e.mistakes) expect(checkAgentAnswer(e, m.answer).ok, `${e.id}: ${m.why}`).toBe(false); }
  const [flowEx, askEx, checkEx, evalEx, costEx, launchEx] = ex; expect(askEx.kind === 'design' && askEx.task.of).toBe('approval'); expect(checkEx.kind === 'design' && checkEx.task.of).toBe('gates'); expect(costEx.kind === 'design' && costEx.task.of).toBe('cost'); expect(launchEx.kind === 'classify' && launchEx.items).toHaveLength(8);
  expect(flowEx.kind === 'table' && flowEx.blanks.map(b => b.answer)).toEqual([6, 26, 600, 2, 2, 0, 1, 4, '沒有存：外來的內容']); expect(evalEx.kind === 'table' && evalEx.blanks.map(b => b.answer)).toEqual([39, 36, 3, 0.6122, 0.8508, 0.2976, 5, '結果對，軌跡錯']);
  // The approval design: only this one asks the right people, and the explanation's counts.
  const q = (a: string[]) => ['usual', 'short', 'spoiled', 'group', 'claim'].map(c => askRun(c, { ask: a.filter(x => ask.cases.find(k => k.id === c)!.steps.some(s => s.action === x)) })); const right = q(['create', 'notice', 'refund']);
  expect(right.map(r => r.questions)).toEqual([2, 2, 2, 3, 1]); expect(right.map(r => r.end)).toEqual(['done', 'done', 'done', 'done', 'rejected']); expect(right.every(r => !r.harms.length && !r.unreviewed.length)).toBe(true); expect(Math.max(...right.map(r => r.seconds))).toBe(1216); expect(q(['create', 'route', 'notice', 'refund'])[3].questions).toBe(4);
  expect(q(['create', 'notice', 'refund']).map(r => r.did.length)).toEqual([3, 4, 2, 4, 0]); expect(askEx.explanation).toContain('社區活動問 3 次'); expect(askEx.explanation).toContain('2,880 元改成 1,920 元');
  expect(checkEx.explanation).toContain('請人看 5 件，共 40 分鐘，檢查共 165 毫秒'); expect(costEx.explanation).toContain('三件共 62 + 502 + 1,195 = 1,759 點'); expect(flowEx.explanation).toContain('花 26 秒、用 600 個 token');
  expect(evalEx.explanation).toContain('0.6122 到 0.8508'); expect(evalEx.explanation).toContain('75.0% 沒到 85%，29.8% 沒到 50%');
});
