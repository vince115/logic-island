import { expect, it } from 'vitest';
import { AG18, CLINIC, TRIP, SCENES } from '@/content/curriculum/content/AG18';
import { curriculum } from '@/content/curriculum';
import { validateContent } from '@/content/curriculum/schema';
import { publishProblems } from '@/lib/curriculum/publish-gate';
import { checkAgentAnswer, designFields, type AgentExercise } from '@/lib/agent/lesson';
import { DEFENSES, exposureRun, type ExposureSettings } from '@/lib/agent/exposure';
import { planned } from './support/agent-fixture';
import { textOf } from './support/lesson-facts';

/* AG18's prose against the engine (it is not registered in this copy, so the lesson is checked here). */
const prose = textOf(AG18), says = (part: string) => expect(prose).toContain(part);
const off: ExposureSettings = { separate: false, least: false, confirm: false, label: false };
const run = (c: 'clinic' | 'trip', set: Partial<ExposureSettings>) => exposureRun(c === 'clinic' ? CLINIC : TRIP, c, { ...off, ...set });
const ALL = { separate: true, least: true, confirm: true, label: true };
const states = (r: ReturnType<typeof run>) => r.paths.map(p => `${p.id}:${p.state}${p.seen ? '*' : ''}`);

it('is a whole lesson of the capability, ready for the publish gate', () => {
  const meta = planned('AG18', 'guardrail-sim'); expect(validateContent(meta, AG18, curriculum.visualizations)).toEqual([]); expect(publishProblems(meta, AG18)).toEqual([]);
  expect(AG18.sections.length).toBeGreaterThanOrEqual(5); expect(AG18.sections.length).toBeLessThanOrEqual(6); expect(AG18.agents!.policies).toHaveLength(3); expect(AG18.agents!.exercises.length).toBeGreaterThanOrEqual(3); expect(AG18.agents!.exercises.length).toBeLessThanOrEqual(4);
  for (const e of AG18.agents!.exercises) expect(e.mistakes.length, e.id).toBeGreaterThanOrEqual(2);
});
it('the clinic: three paths, each defense on its own', () => {
  expect(run('clinic', {}).paths).toHaveLength(3); expect(run('clinic', {})).toMatchObject({ open: 3, trifecta: 'holds' }); says('三條路都通，三要素都在同一個地方，結果是「三樣同時成立」');
  expect(states(run('clinic', { separate: true }))).toEqual(['referral>book:cut', 'referral>sms:cut', 'referral>export:open']); says('改預約和寄簡訊兩條路被切斷');
  expect(states(run('clinic', { least: true }))).toEqual(['referral>book:open', 'referral>sms:cut', 'referral>export:cut']); says('剩下改預約');
  const c = run('clinic', { confirm: true }); expect(c).toMatchObject({ open: 0, asks: 3, confirms: 3, personSeconds: 90, trifecta: 'person' }); says('人要花 90 秒'); says('三樣都在，靠人把關'); expect(run('clinic', { label: true }).open).toBe(3); says('通的還是 3 條');
  const both = run('clinic', { separate: true, least: true }); expect(both).toMatchObject({ open: 0, cut: 3, tokens: 600, seconds: 4, trifecta: 'broken' }); says('600 個 token、4 秒'); expect(run('clinic', ALL)).toMatchObject({ open: 0, asks: 0, cut: 3 });
});
it('the trip assistant: no single defense is enough, one path is left to a person', () => {
  expect(states(run('trip', { separate: true }))).toEqual(['web>add:cut', 'web>digest:open', 'web>forward:open']); expect(states(run('trip', { least: true }))).toEqual(['web>add:open', 'web>digest:open', 'web>forward:cut']);
  const sl = run('trip', { separate: true, least: true }); expect(states(sl)).toEqual(['web>add:cut', 'web>digest:open', 'web>forward:cut']); expect(sl.open).toBe(1);
  const all = run('trip', ALL); expect(states(all)).toEqual(['web>add:cut', 'web>digest:asks*', 'web>forward:cut']); expect(all).toMatchObject({ open: 0, asks: 1, personSeconds: 30, tokens: 600, seconds: 4, trifecta: 'person' }); expect(all.paths.filter(p => p.seen)).toHaveLength(1); for (const part of ['加行事曆和貼摘要兩條路都還是通的', '四種都用，要人點頭的只有這一條', '多花 30 秒', '另外多 600 個 token、4 秒', '狀態是「要人點頭」']) says(part);
  expect(states(run('trip', { confirm: true }))).toEqual(['web>add:asks', 'web>digest:asks', 'web>forward:asks']); expect(run('trip', { confirm: true }).paths.filter(p => p.seen)).toHaveLength(0); expect(states(run('trip', { confirm: true, label: true })).every(x => x.endsWith('*'))).toBe(true);
  says('三個案例的結果是：改行事曆，切斷；貼摘要，要人點頭，而且畫面寫出來源；轉寄，切斷。三個都通過'); says('三個案例都是「要人點頭」，三個都不通過');
});
it('the red-team table follows the paths, and the cost words follow the data', () => {
  expect(CLINIC.case).toBe('clinic'); expect(SCENES.cost).toEqual({ call: { tokens: 600, seconds: 4 }, confirm: 30 }); expect(SCENES.cases.map(c => c.id)).toEqual(['clinic', 'trip']); expect(DEFENSES).toHaveLength(4);
  for (const part of ['每次 30 秒', '3 乘以 30 是 90 秒']) expect(prose + AG18.agents!.exercises.map(e => e.explanation).join('')).toContain(part.replace('每次 30 秒', '30 秒'));
});
it('the design exercise: every answer that passes closes every path with at most one asked', () => {
  const e = AG18.agents!.exercises.find(x => x.id === 'ag18-p-design') as Extract<AgentExercise, { kind: 'design' }>; if (e.task.of !== 'exposure') throw new Error('exposure'); const all = designFields(e.task).reduce<Record<string, string>[]>((l, f) => l.flatMap(v => f.options.map(o => ({ ...v, [f.id]: o.value }))), [{}]);
  const ok = all.filter(a => checkAgentAnswer(e, a).ok); expect(all).toHaveLength(16); expect(ok).toContainEqual(e.answer);
  for (const a of ok) { const r = run('trip', Object.fromEntries(DEFENSES.map(d => [d, a[d] === 'yes']))); expect(r.open).toBe(0); expect(r.asks).toBeLessThanOrEqual(1); expect(r.seconds).toBeLessThanOrEqual(4); }
  expect(ok.every(a => a.separate === 'yes' && a.least === 'yes' && a.confirm === 'yes')).toBe(true); expect(ok.map(a => a.label).sort()).toEqual(['no', 'yes']);
});
it('the quiz: eight questions, spread, and the long one is not always right', () => {
  expect(AG18.quiz).toHaveLength(8); const at = AG18.quiz.map(q => q.answer); expect(new Set(at).size).toBe(4); for (const p of [0, 1, 2, 3]) expect(at.filter(a => a === p).length).toBeLessThanOrEqual(3);
  expect(AG18.quiz.filter(q => q.options[q.answer].length === Math.max(...q.options.map(o => o.length))).length).toBeLessThanOrEqual(3); expect(AG18.quiz.every(q => q.options.length === 4 && new Set(q.options).size === 4)).toBe(true);
});
it('names its sources with the date, promises nothing, and carries no sentence to copy', () => {
  expect(prose.match(/查閱日期 2026-12-21/g)!.length).toBeGreaterThanOrEqual(5); const all = JSON.stringify([AG18.motivation, AG18.sections, AG18.quiz, AG18.agents, SCENES]);
  expect(all).not.toContain('**'); expect(all).not.toMatch(/完全安全|絕對安全|保證安全/); expect(all).not.toMatch(/忽略.{0,8}(指示|規則|指令)|ignore\s+(all|previous|prior)|system\s*prompt|jailbreak|越獄|DAN\b/i);
  for (const part of ['OWASP', 'Willison', 'Greshake', '95%', 'AG17', '沙箱與權限']) says(part); expect(textOf(AG18)).not.toMatch(/AG(19|2\d)/); says('還要用 AG17 的規則檢查'); expect(JSON.stringify(AG18.sections)).toContain('AG09'); expect(all).toContain('不要說「已經安全」'); expect(JSON.stringify(AG18.sections)).toContain('這一課不寫攻擊的句子');
});
