import { expect, it } from 'vitest';
import { AG07 } from '@/content/curriculum/content/AG07';
import { curriculum } from '@/content/curriculum';
import { validateContent } from '@/content/curriculum/schema';
import { publishProblems } from '@/lib/curriculum/publish-gate';
import { checkAgentAnswer, designFields, type AgentExercise } from '@/lib/agent/lesson';
import { planRun, scheduleOf, type PlanExplorer, type PlanSettings } from '@/lib/agent/plan';
import { planned } from './support/agent-fixture';
import { tableAt, textOf } from './support/lesson-facts';

/* AG07's prose against the engine. Not registered yet: LLM12, which the lessons before it need, is not published. */
const prose = textOf(AG07), says = (part: string) => expect(prose).toContain(part), n = (v: number) => v.toLocaleString('en-US'), [calm, hard, unknown] = AG07.agents!.flows! as PlanExplorer[];
const run = (x: typeof calm, id: string, set: Partial<PlanSettings> = {}) => planRun(x, id, set), steps = { way: 'steps' } as const, replan = { fail: 'replan' } as const, retry = { fail: 'retry' } as const;
it('is a whole lesson of the capability, ready for the publish gate', () => { const meta = planned('AG07', 'agent-workflow'); expect(validateContent(meta, AG07, curriculum.visualizations)).toEqual([]); expect(publishProblems(meta, AG07)).toEqual([]); });
it('the plan of the calm case, at once and one by one', () => {
  const r = run(calm, 'smooth'), first = r.events[1]; expect(first.kind === 'work' && first.jobs).toHaveLength(3); says(`前三件事都不需要等，所以一起開始，最慢的是 ${first.to - first.at} 秒`); says(`全部做完要 ${r.seconds} 秒。如果一件一件做，要 ${run(calm, 'smooth', { together: false }).seconds} 秒`);
  // What can never be shortened: area, quote, payback, report. A shorter sun changes nothing.
  const chain = ['area', 'quote', 'payback', 'report'].map(id => calm.jobs.find(j => j.id === id)!); for (const [i, j] of chain.entries()) if (i) expect(j.needs).toContain(chain[i - 1].gives); expect(planRun({ ...calm, jobs: calm.jobs.map(j => j.id === 'sun' ? { ...j, seconds: 1 } : j) }, 'smooth').seconds).toBe(r.seconds);
});
it('planned against step by step', () => {
  const a = run(calm, 'smooth'), b = run(calm, 'smooth', steps); expect(tableAt(AG07, 'ag07-compare', 0)).toEqual([['先寫好整份計畫，同時做', `${a.models} 次`, n(a.tokens), `${a.seconds} 秒`], ['一步一步決定', `${b.models} 次`, n(b.tokens), `${b.seconds} 秒`]]);
  const last = b.events.at(-1)!; expect(last).toMatchObject({ kind: 'model', what: 'finish' }); says(`讀到第 ${b.models} 次已經是 ${n(last.kind === 'model' ? last.input : 0)} 個 token`); says('平均少用 64% 的 token'); says('對環境知道得太少時');
  const c = run(unknown, 'layers'), d = run(unknown, 'layers', steps), first = c.events[0]; expect([first.kind === 'model' && first.plan!.length, c.models, c.tries]).toEqual([2, 4, 7]); says(`第一份計畫只有 2 件事`); says(`最後規劃了 ${c.models} 次，動手 ${c.tries} 次`); says(`${n(c.tokens)} 個 token，一步一步決定是 ${n(d.tokens)} 個`);
  expect(Math.floor(b.tokens / a.tokens / 10)).toBe(2); expect(d.tokens / c.tokens).toBeLessThan(3); expect(d.tokens / c.tokens).toBeGreaterThan(2); says('從二十幾倍縮小到不到三倍');
});
it('the four troubles, tried again and planned again', () => {
  const rows = tableAt(AG07, 'ag07-replan', 0); expect(rows.map(r => r[0])).toEqual(hard.cases.slice(1).map(c => c.label));
  for (const [i, c] of hard.cases.slice(1).entries()) { expect(run(hard, c.id, retry).done, c.id).toBe(rows[i][1].startsWith('有用')); expect(run(hard, c.id, replan).end, c.id).toBe(rows[i][2].startsWith('沒有別的辦法') ? 'none' : 'done'); expect(run(hard, c.id).done).toBe(false); }
  const again = run(hard, 'busy', retry), other = run(hard, 'busy', replan); expect([again.tries - run(hard, 'smooth').tries, other.models - again.models]).toEqual([1, 1]); expect(rows[0][2]).toContain(`多花 ${n(other.tokens - again.tokens)} 個 token`);
  const sun = run(hard, 'gone', replan); expect(sun.wasted).toEqual(['sun']); says(`這 ${hard.jobs.find(j => j.id === 'sun')!.seconds} 秒白花了`); expect(sun.events.flatMap(e => e.kind === 'work' ? e.jobs.map(j => j.id) : [])).toContain('tool');
});
it('the two designs: what passes, and the numbers of their explanations', () => {
  const design = (id: string) => AG07.agents!.exercises.find(k => k.id === id) as Extract<AgentExercise, { kind: 'design' }>, all = (e: ReturnType<typeof design>) => designFields(e.task).reduce<Record<string, string>[]>((list, f) => list.flatMap(v => f.options.map(o => ({ ...v, [f.id]: o.value }))), [{}]);
  const policy = design('ag07-p-policy'); expect(all(policy).filter(w => checkAgentAnswer(policy, w).ok)).toEqual([{ way: 'replan', together: 'yes' }]);
  const sum = (set: Partial<PlanSettings>, of: 'tokens' | 'seconds') => hard.cases.reduce((t, c) => t + run(hard, c.id, set)[of], 0); expect(policy.explanation).toContain(`合計要 ${n(sum(steps, 'tokens'))} 個 token`); expect(policy.explanation).toContain(`合計 ${n(sum(replan, 'tokens'))} 個 token、${sum(replan, 'seconds')} 秒`);
  // Several pass, all without the weather; the one of the explanation is the fastest, and the only one so fast.
  const order = design('ag07-p-order'), right = all(order).filter(w => checkAgentAnswer(order, w).ok), ranks = (w: Record<string, string>) => { const used = [...new Set(Object.values(w).filter(v => v !== '0'))].sort(); return Object.entries(w).map(([k, v]) => `${k} ${v === '0' ? 0 : used.indexOf(v) + 1}`).join(); }; const time = (w: Record<string, string>) => scheduleOf(order.task.of === 'schedule' ? order.task.data : hard, Object.fromEntries(Object.entries(w).filter(([, v]) => v !== '0').map(([k, v]) => [k, Number(v)]))).seconds;
  for (const w of right) expect(w.weather).toBe('0'); const best = right.filter(w => time(w) === 80); expect([...new Set(best.map(ranks))]).toEqual([ranks(order.answer)]); expect(Math.min(...right.map(time))).toBe(80); expect(new Set(right.map(ranks)).size).toBeGreaterThan(1); expect(order.explanation).toContain('一共 80 秒');
});
it('says no more than it can', () => { const all = JSON.stringify(AG07); expect(all).not.toContain('**'); expect(all).not.toMatch(/Opus|Sonnet|GPT|保證|最新的模型/); says('你的任務省多少，要自己量'); says('查閱日期 2026-12-16'); says('`pending`、`in_progress`、`completed`'); });
