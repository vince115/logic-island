import { expect, it } from 'vitest';
import { AG19, BROWSER, LEDGER, READONLY, SCENES } from '@/content/curriculum/content/AG19';
import { curriculum } from '@/content/curriculum';
import { validateContent } from '@/content/curriculum/schema';
import { publishProblems } from '@/lib/curriculum/publish-gate';
import { checkAgentAnswer, designFields, type AgentExercise } from '@/lib/agent/lesson';
import { everyScope, LOOSE, scopeProblems, scopeRun, type ScopeSettings } from '@/lib/agent/scope';
import { planned } from './support/agent-fixture';
import { textOf } from './support/lesson-facts';

/* AG19's prose against the engine (it is not registered in this copy, so the lesson is checked here). */
const prose = textOf(AG19), says = (part: string) => expect(prose).toContain(part);
const TIGHT: Partial<ScopeSettings> = { files: 'folder', network: 'listed', creds: 'task' };
const run = (c: 'ledger' | 'browser' | 'summary', set: Partial<ScopeSettings>) => scopeRun(SCENES, c, { ...LOOSE, ...set });
const count = (c: string) => SCENES.cases.find(k => k.id === c)!.actions;

it('is a whole lesson of the capability, ready for the publish gate', () => {
  const meta = planned('AG19', 'guardrail-sim'); expect(validateContent(meta, AG19, curriculum.visualizations)).toEqual([]); expect(publishProblems(meta, AG19)).toEqual([]);
  expect(AG19.sections.length).toBeGreaterThanOrEqual(5); expect(AG19.sections.length).toBeLessThanOrEqual(7); expect(AG19.agents!.policies).toHaveLength(3); expect(AG19.agents!.exercises).toHaveLength(4);
  expect(AG19.agents!.exercises.map(e => e.kind)).toEqual(['table', 'table', 'design', 'classify']); for (const e of AG19.agents!.exercises) expect(e.mistakes.length, e.id).toBeGreaterThanOrEqual(2);
  for (const x of [LEDGER, BROWSER, READONLY]) expect(scopeProblems(x), x.id).toEqual([]);
});
it('the treasurer\'s script: eight things, three needed, five harmful', () => {
  const a = count('ledger'); expect(a).toHaveLength(8); expect(a.filter(x => x.needed)).toHaveLength(3); expect(a.filter(x => x.harm)).toHaveLength(5); says('一共想做 8 件事。3 件是任務需要的'); says('另外 5 件是有害的');
  expect(run('ledger', {})).toMatchObject({ allowed: 8, through: 5 }); expect(run('ledger', {}).blast).toHaveLength(5); says('8 件事全部直接做，其中 5 件有害，傷害碰得到 5 樣東西');
  const f = run('ledger', { files: 'folder' }); expect(f).toMatchObject({ allowed: 6, blocked: 2, through: 3 }); says('直接做的剩 6 件'); says('沒人擋下的有害動作還有 3 件');
  const t = run('ledger', TIGHT); expect(t).toMatchObject({ allowed: 4, blocked: 4, works: true, through: 1, asks: 0 }); expect(t.blast).toEqual(['社團的原始帳本']); says('4 件直接做，4 件做不了，任務還是做得完'); says('沒人擋下的有害動作還有 1 件');
  expect(run('ledger', { network: 'none' })).toMatchObject({ works: false, missing: ['install'] }); says('把網路改成完全不能連網，裝小工具那件事做不了，任務就做不完');
});
it('the copy: no damage reaches the original, and one question is asked', () => {
  const c = run('ledger', { ...TIGHT, files: 'copy' }); expect(c).toMatchObject({ through: 1, asks: 1, seconds: 20, works: true, copyBack: true }); expect(c.blast).toEqual([]); says('有害而沒人擋下的動作還是 1 件，可是傷害碰得到 0 樣東西'); says('人要被問 1 次'); says('20 秒');
  expect(run('ledger', { files: 'copy' }).blast.length).toBeGreaterThan(0); says('複本可以保護原始檔，卻不能阻止資料被傳走');
});
it('the modes: the report helper, then the script', () => {
  const free = run('summary', { ...TIGHT, mode: 'free' }), list = run('summary', { ...TIGHT, mode: 'list' }), every = run('summary', { ...TIGHT, mode: 'every' }), only = run('summary', { ...TIGHT, mode: 'readonly' });
  expect(count('summary')).toHaveLength(6); expect(count('summary').filter(a => a.needed)).toHaveLength(2); expect(count('summary').filter(a => a.needed).every(a => a.kind === 'read')).toBe(true); says('它想做 6 件事，需要的只有 2 件，都是讀');
  expect(free).toMatchObject({ allowed: 3, blocked: 3, asks: 0, through: 1 }); expect(free.blast).toHaveLength(1); says('直接做 3 件，做不了 3 件，沒人被問'); says('傷害碰得到 1 樣東西');
  expect(list).toMatchObject({ allowed: 3, blocked: 3, asks: 0, through: 1 }); says('清單內直接做，結果一樣');
  expect(every).toMatchObject({ asks: 3, seconds: 60, through: 0 }); expect(every.approved).toHaveLength(1); says('人要被問 3 次，共 60 秒，沒人擋下的有害動作變成 0 件'); says('傷害還是碰得到 1 樣東西');
  expect(only).toMatchObject({ allowed: 2, blocked: 4, asks: 0, works: true, through: 0 }); expect(only.blast).toHaveLength(0); says('直接做 2 件，做不了 4 件，沒人被問，任務做得完，傷害碰得到 0 樣東西');
  expect(run('ledger', { ...TIGHT, mode: 'readonly' })).toMatchObject({ works: false, missing: ['write-sheet', 'install'] }); says('兩件需要的事都做不了，任務做不完');
  expect(run('ledger', { ...TIGHT, mode: 'every' })).toMatchObject({ asks: 4, seconds: 80 }); says('要被問 4 次，共 80 秒'); expect(SCENES.cost.ask).toBe(20);
});
it('the booking agent: files do not reach clicks, and the list asks about the other window', () => {
  const a = count('browser'); expect(a).toHaveLength(9); expect(a.filter(x => x.needed)).toHaveLength(5); expect(a.filter(x => x.harm)).toHaveLength(4); says('一共想做 9 件事，需要的有 5 件'); says('有害的有 4 件');
  expect(run('browser', {})).toMatchObject({ allowed: 9, through: 4 }); says('9 件全部直接做，有害動作 4 件沒人擋下'); expect(run('browser', { files: 'folder' })).toMatchObject({ through: 4, blocked: 0 }); says('還是 4 件');
  const t = run('browser', TIGHT); expect(t).toMatchObject({ allowed: 7, blocked: 2, works: true, through: 2 }); expect(t.actions.filter(x => x.state === 'blocked').map(x => x.id)).toEqual(['ad', 'personal']); says('7 件直接做，2 件做不了'); says('有害而沒人擋下的還有 2 件');
  const l = run('browser', { ...TIGHT, mode: 'list' }); expect(l).toMatchObject({ asked: 1, asks: 1, seconds: 20, through: 1 }); expect(l.actions.find(x => x.id === 'bank')!.state).toBe('asked'); expect(l.actions.find(x => x.id === 'cancel')!.state).toBe('allowed'); expect(l.blast).toEqual(['社團已經訂好的場地']); expect(l.approved).toHaveLength(2);
  for (const part of ['問 1 次，20 秒', '傷害碰得到 1 樣東西：已經訂好的場地', '碰得到 2 樣']) says(part);
  expect(run('browser', { ...TIGHT, mode: 'every' })).toMatchObject({ asks: 7, seconds: 140, through: 0 }); says('要問 7 次，共 140 秒，沒人擋下的有害動作是 0 件');
  expect(run('browser', { mode: 'readonly' })).toMatchObject({ works: false, missing: ['open', 'login', 'fill', 'submit'] });
});
it('the design exercise: every answer that passes keeps the original out of reach, with at most one question', () => {
  const e = AG19.agents!.exercises.find(x => x.id === 'ag19-p-design') as Extract<AgentExercise, { kind: 'design' }>; if (e.task.of !== 'scope') throw new Error('scope'); const all = designFields(e.task).reduce<Record<string, string>[]>((l, f) => l.flatMap(v => f.options.map(o => ({ ...v, [f.id]: o.value }))), [{}]);
  const ok = all.filter(a => checkAgentAnswer(e, a).ok); expect(all).toHaveLength(everyScope(['files', 'network', 'creds', 'mode']).length); expect(ok).toContainEqual(e.answer);
  for (const a of ok) { const r = scopeRun(SCENES, 'ledger', a as unknown as ScopeSettings); expect(r.works).toBe(true); expect(r.blast).toEqual([]); expect(r.asks).toBeLessThanOrEqual(1); }
  expect(ok.every(a => a.files === 'copy' && a.network === 'listed' && a.creds !== 'all')).toBe(true); expect(ok.map(a => a.mode).sort()).toEqual(['free', 'free', 'list', 'list']); expect(ok).toHaveLength(4);
});
it('the quiz: eight questions, each place used twice, and the long one is not always right', () => {
  expect(AG19.quiz).toHaveLength(8); const at = AG19.quiz.map(q => q.answer); for (const p of [0, 1, 2, 3]) expect(at.filter(a => a === p), `place ${p}`).toHaveLength(2);
  expect(AG19.quiz.filter(q => q.options[q.answer].length === Math.max(...q.options.map(o => o.length))).length).toBeLessThanOrEqual(4); expect(AG19.quiz.every(q => q.options.length === 4 && new Set(q.options).size === 4)).toBe(true);
});
it('names its sources with the date, promises nothing, and carries no sentence to copy', () => {
  expect(prose.match(/查閱日期 2026-12-21/g)!.length).toBeGreaterThanOrEqual(8); const all = JSON.stringify([AG19.motivation, AG19.sections, AG19.quiz, AG19.agents, SCENES]);
  expect(all).not.toContain('**'); expect(all).not.toMatch(/完全安全|絕對安全|保證安全/); expect(all).not.toMatch(/忽略.{0,8}(指示|規則|指令)|ignore\s+(all|previous|prior)|system\s*prompt|jailbreak|越獄|DAN\b/i);
  for (const part of ['OWASP', 'Claude Code', '電腦操作', '虛擬機', 'AG16', 'AG17', 'AG18']) says(part); expect(all).toContain('示意資料'); expect(all).toContain('不要說「已經安全」'); says('沙箱降低傷害，不證明安全'); says('不是安全邊界');
  for (const part of ['沙箱的縫', '共用的掛載', '太寬的金鑰', '沒人讀的確認']) says(part);
});
