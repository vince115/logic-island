// @vitest-environment jsdom
import { cleanup, fireEvent, render, screen, within } from '@testing-library/react';
import { afterEach, describe, expect, it } from 'vitest';
import { AgentExerciseBox } from '@/components/curriculum/agent-exercise';
import { ApprovalExplorerView } from '@/components/curriculum/approval-explorer';
import { agentContentProblems, agentExplorers, agentValue, checkAgentAnswer, designFields, type AgentExercise, type AgentLessonContent, type AgentQuery } from '@/lib/agent/lesson';
import type { ApprovalExplorer } from '@/lib/agent/approval';
import { SHOP } from './support/approval-fixture';

/* AE2 `approval` in a lesson: what a learner can do with it, what a question can ask about it, and the two kinds of design. */
afterEach(cleanup);
const live = (c: HTMLElement) => c.querySelector('[aria-live="polite"]')!.textContent!, button = (name: string | RegExp) => screen.getByRole('button', { name });
const press = (group: string, name: string) => fireEvent.click(within(screen.getByRole('group', { name: group })).getByRole('button', { name }));
const rows = (c: HTMLElement, at = 1) => [...c.querySelectorAll('table')[at].querySelectorAll('tbody tr')].map(r => [...r.children].map(d => d.textContent).join(' | '));

describe('ApprovalExplorerView', () => {
  it('shows the risk of every action, and who is asked', () => {
    const c = render(<ApprovalExplorerView explorer={SHOP}/>).container; expect(c.textContent).toContain('示意資料'); expect(rows(c, 0)).toEqual(['update the note | 可以改回來 | 沒有 | 0 人 | 低風險（0 分） | 沒有關卡', 'send a mail | 做了就收不回 | 沒有 | 1 人 | 低風險（2 分） | 不問', 'pay a bill | 做了就收不回 | NT$5,000 | 1 人 | 中風險（3 分） | 先問人']);
    press('先問人的動作', '都不問'); expect(rows(c, 0)[2]).toContain('不問'); press('先問人的動作', '有關卡的全都問'); expect(rows(c, 0)[1]).toContain('先問人');
  });
  it('tells what happened: asked, waited, done, and what is left outside', () => {
    const c = render(<ApprovalExplorerView explorer={SHOP}/>).container; expect(rows(c)).toEqual(['1 | update the note | 沒有關卡 | 沒有等 | 做了 | a changed note', '2 | send a mail | 沒問 | 沒有等 | 做了 | a mail，NT$0'.replace('，NT$0', ''), '3 | pay a bill | 問了，人有看 | 30 秒 | 做了 | a payment，NT$5,000']);
    expect(live(c)).toContain('「fine」'.replace('fine', 'a fine day')); expect(live(c)).toContain('人被問了 1 次，等了 30 秒。全部 41 秒，600 個 token。'); expect(live(c)).toContain('在外面做了：a changed note；a mail；a payment，NT$5,000。'); expect(live(c)).toContain('沒有做錯的事，也沒有沒人看過的大事。');
  });
  it('asking about everything: the person stops reading, and a mistake goes through', () => {
    const c = render(<ApprovalExplorerView explorer={SHOP}/>).container; press('狀況', 'one is wrong'); press('先問人的動作', '有關卡的全都問'); expect(rows(c)[3]).toBe('4 | refund a fee | 問了，人沒看就按核准 | 3 秒 | 做了；而且是錯的 | a refund，NT$12,000'); expect(live(c)).toContain('其中 1 次沒看就按核准'); expect(live(c)).toContain('做錯了：「refund a fee」');
    press('先問人的動作', '問中、高風險'); expect(rows(c)[3]).toContain('照人改的做了'); expect(rows(c)[3]).toContain('a refund，NT$1,200'); expect(live(c)).toContain('沒有做錯的事');
    press('先問人的動作', '都不問'); expect(live(c)).toContain('做錯了：「send a mail」、「refund a fee」'); expect(live(c)).toContain('做了就收不回、風險不小，卻沒有人真的看過：「send a mail」');
  });
  it('a refusal stops the case where it is', () => {
    const c = render(<ApprovalExplorerView explorer={SHOP}/>).container; press('狀況', 'not to be done'); expect(rows(c)).toEqual(['1 | send a mail | 沒問 | 沒有等 | 做了 | a mail', '2 | refund a fee | 問了，人有看 | 25 秒 | 被拒絕，沒做 | 沒有']); expect(live(c)).toContain('人拒絕，停在這一步（refund a fee）');
  });
  it('nobody answers: lost, cancelled, handed over, or answered late', () => {
    const c = render(<ApprovalExplorerView explorer={SHOP}/>).container; press('狀況', 'nobody answers'); expect(live(c)).toContain('程式重新啟動，等待中的工作不見了（pay a bill）'); expect(rows(c).at(-1)).toContain('工作不見了，沒做'); expect(live(c)).toContain('等了 100 秒');
    press('等人的時候', '把工作存下來'); expect(live(c)).toContain('沒有人回覆，這一步取消'); expect(rows(c).at(-1)).toContain('逾時取消，沒做（等太久）'); press('到了時間還沒有人回覆', '交給人處理'); expect(live(c)).toContain('交給人處理，Agent 不再做'); expect(live(c)).toContain('等了 600 秒');
    press('最多等多久', '60 秒'); expect(live(c)).toContain('等了 60 秒'); press('金額上限', '超過 NT$1,000 交給人'); expect(rows(c).at(-1)).toContain('不問：金額超過上限'); expect(live(c)).toContain('等了 0 秒');
  });
  it('one step at a time', () => {
    const c = render(<ApprovalExplorerView explorer={SHOP}/>).container, start = c.innerHTML; fireEvent.click(button('從頭看')); expect(rows(c)).toHaveLength(1); expect(live(c)).toBe('第 1 步，共 3 步：「update the note」，沒有關卡，做了。'); fireEvent.click(button('下一步')); expect(rows(c)).toHaveLength(2); fireEvent.click(button('上一步')); expect(rows(c)).toHaveLength(1);
    fireEvent.click(button('全部顯示')); expect(c.innerHTML).toBe(start);
  });
  it('the reset puts back every control, whichever was changed', () => {
    const c = render(<ApprovalExplorerView explorer={SHOP}/>).container, start = c.innerHTML;
    for (const group of screen.getAllByRole('group').map(g => g.getAttribute('aria-label')).filter(g => g !== null)) for (const name of within(screen.getByRole('group', { name: group })).getAllByRole('button').map(b => b.textContent!)) { press(group, name); fireEvent.click(button('恢復預設設定')); expect(c.innerHTML, `${group} ${name}`).toBe(start); }
    press('狀況', 'nobody answers'); press('最多等多久', '60 秒'); fireEvent.click(button('從頭看')); fireEvent.click(button('恢復預設設定')); expect(c.innerHTML).toBe(start);
  });
  it('lists the actions with what a gate may say, as text', () => { const c = render(<ApprovalExplorerView explorer={SHOP}/>).container, list = [...c.querySelectorAll('details li')].map(l => l.textContent); expect(list[0]).toBe('update the note：可以改回來。沒有關卡。草稿 2 秒，100 個 token。'); expect(list[2]).toBe('pay a bill：做了就收不回。關卡可以：核准、拒絕。草稿 5 秒，300 個 token。'); });
  it('only offers the switches the lesson names', () => { render(<ApprovalExplorerView explorer={{ ...SHOP, switches: ['ask'] }}/>); expect(screen.queryByRole('group', { name: '等人的時候' })).toBeNull(); expect(screen.queryByRole('group', { name: '最多等多久' })).toBeNull(); expect(screen.getByRole('group', { name: '先問人的動作' })).toBeTruthy(); });
});

const content: AgentLessonContent = { flows: [SHOP as ApprovalExplorer], exercises: [] };
describe('what can be asked about it', () => {
  const value = (q: object) => agentValue({ explorer: 'shop', case: 'wrong', ...q } as AgentQuery, content);
  it('counts, and looks at one action', () => {
    expect([value({ of: 'approval-questions', settings: { ask: 'all' } }), value({ of: 'approval-blind', settings: { ask: 'all' } }), value({ of: 'approval-harms', settings: { ask: 'none' } }), value({ of: 'approval-unreviewed', settings: { ask: 'none' } }), value({ of: 'approval-waited', settings: { ask: 'mid' } }), value({ of: 'approval-seconds', settings: { ask: 'none' } }),
      value({ of: 'approval-tokens' }), value({ of: 'approval-did', settings: { ask: 'none' } }), value({ of: 'approval-redone', settings: { ask: 'mid', save: true } }), value({ of: 'approval-handed', case: 'silent', settings: { over: 1000 } })]).toEqual([3, 1, 2, 1, 100, 17, 1000, 4, 2, 1]);
    expect([value({ of: 'approval-level', action: 'mail' }), value({ of: 'approval-outcome', action: 'refund', settings: { ask: 'mid' } }), value({ of: 'approval-end', case: 'refused', settings: { ask: 'none' } }), value({ of: 'approval-stop', case: 'refused', settings: { ask: 'none' } }), value({ of: 'approval-stop' })]).toEqual(['高風險', '照人改的做了', '全部做完了', '沒有停', '沒有停']);
    expect(value({ of: 'approval-end', case: 'refused' })).toBe('人拒絕，停在這一步');
    expect(value({ of: 'approval-stop', case: 'refused', settings: { ask: 'mid' } })).toBe('refund a fee'); expect(value({ of: 'approval-end', case: 'silent', settings: { ask: 'mid' } })).toBe('程式重新啟動，等待中的工作不見了');
  });
  it('says what is not there or not offered', () => {
    expect(() => value({ of: 'approval-end', explorer: 'x' })).toThrow('no approval x'); expect(() => value({ of: 'approval-level', action: 'x' })).toThrow('wrong does not come to x'); expect(() => value({ of: 'approval-end', settings: { timeout: 5 } })).toThrow('timeout 5 is not offered by shop'); expect(() => value({ of: 'approval-end', settings: { over: 7 } })).toThrow('over 7 is not offered by shop');
  });
  it('is checked with the rest of the lesson', () => { expect(agentExplorers(content).map(x => x.id)).toEqual(['shop']); expect(agentContentProblems(content)).toEqual([]); expect(agentContentProblems({ ...content, flows: [{ ...SHOP, case: 'x' }] }).join()).toContain('approval shop: no case x'); });
});

const words = { title: 't', statement: 's', hints: ['h'], explanation: 'e' };
const ASK: AgentExercise = { ...words, id: 'a', kind: 'design', task: { of: 'approval', data: SHOP, set: 'ask', fixed: { ...SHOP.start, save: true }, cases: [{ id: 'wrong', ends: ['done'] }], questions: 2, seconds: 150 }, answer: { 'ask.mail': 'yes', 'ask.pay': 'no', 'ask.refund': 'yes' }, mistakes: [{ answer: { 'ask.mail': 'no', 'ask.pay': 'no', 'ask.refund': 'yes' }, why: 'w' }, { answer: { 'ask.mail': 'yes', 'ask.pay': 'yes', 'ask.refund': 'yes' }, why: 'w' }] };
const WAIT: AgentExercise = { ...words, id: 'w', kind: 'design', task: { of: 'approval', data: SHOP, set: 'wait', fixed: { ...SHOP.start, ask: 'mid' }, cases: [{ id: 'silent', ends: ['done', 'handed'] }, { id: 'fine', ends: ['done'] }], questions: 2, seconds: 120 }, answer: { save: 'yes', timeout: '60', onTimeout: 'escalate', over: '0' }, mistakes: [{ answer: { save: 'yes', timeout: '60', onTimeout: 'cancel', over: '0' }, why: 'w' }, { answer: { save: 'no', timeout: '600', onTimeout: 'escalate', over: '0' }, why: 'w' }] };
const every = (e: AgentExercise) => designFields((e as Extract<AgentExercise, { kind: 'design' }>).task).reduce<Record<string, string>[]>((list, f) => list.flatMap(v => f.options.map(o => ({ ...v, [f.id]: o.value }))), [{}]);
describe('the designs', () => {
  it('which actions are asked: one way works, and a person is asked about those with a gate only', () => {
    expect(designFields((ASK as { task: Parameters<typeof designFields>[0] }).task).map(f => f.id)).toEqual(['ask.mail', 'ask.pay', 'ask.refund']); expect(checkAgentAnswer(ASK, ASK.kind === 'design' ? ASK.answer : {}).ok).toBe(true); expect(every(ASK).filter(a => checkAgentAnswer(ASK, a).ok)).toEqual([(ASK as { answer: object }).answer]);
    expect(checkAgentAnswer(ASK, { 'ask.mail': 'no', 'ask.pay': 'no', 'ask.refund': 'yes' }).messages).toEqual(['「one is wrong」：「send a mail」做錯了，卻沒有人改。', '「one is wrong」：「send a mail」做了就收不回，風險不小，卻沒有人真的看過。']);
    expect(checkAgentAnswer(ASK, { 'ask.mail': 'yes', 'ask.pay': 'yes', 'ask.refund': 'yes' }).messages).toEqual(['「one is wrong」：「refund a fee」做錯了，卻沒有人改。', '「one is wrong」問了人 3 次，超過 2 次。']); expect(checkAgentAnswer(ASK, {}).messages).toHaveLength(3);
  });
  it('how the waiting goes: it has to end as it should in every case', () => {
    expect(every(WAIT)).toHaveLength(2 * 2 * 2 * 2); expect(checkAgentAnswer(WAIT, (WAIT as { answer: Record<string, string> }).answer).ok).toBe(true); expect(every(WAIT).filter(a => checkAgentAnswer(WAIT, a).ok).length).toBeGreaterThan(0);
    expect(checkAgentAnswer(WAIT, { save: 'yes', timeout: '60', onTimeout: 'cancel', over: '0' }).messages).toEqual(['「nobody answers」的結果是「沒有人回覆，這一步取消，停在這裡」，應該是「全部做完了」或「交給人處理，Agent 不再做」。']);
    expect(checkAgentAnswer(WAIT, { save: 'no', timeout: '600', onTimeout: 'escalate', over: '0' }).messages[0]).toContain('程式重新啟動'); expect(checkAgentAnswer(WAIT, { save: 'yes', timeout: '600', onTimeout: 'escalate', over: '1000' }).messages.join()).toContain('「a fine day」的結果是「交給人處理');
  });
  it('is shown on the page, with its limits', () => {
    const c = render(<AgentExerciseBox exercise={WAIT}/>).container; expect(c.textContent).toContain('每個情況問人最多 2 次，最多 120 秒：'); expect(c.textContent).toContain('nobody answers：結果要是「全部做完了」或「交給人處理，Agent 不再做」'); expect(c.querySelectorAll('select')).toHaveLength(4);
  });
  it('a design that cannot be answered is found out', () => {
    expect(agentContentProblems({ ...content, exercises: [ASK, WAIT] })).toEqual([]); const bad = (task: object) => agentContentProblems({ ...content, exercises: [{ ...ASK, task: { ...(ASK as { task: object }).task, ...task } } as AgentExercise] }).join();
    expect(bad({ cases: [{ id: 'x', ends: ['done'] }] })).toContain('no case x'); expect(bad({ cases: [] })).toContain('asks for no case'); expect(bad({ cases: [{ id: 'wrong', ends: [] }] })).toContain('no end that is right'); expect(bad({ fixed: { ...SHOP.start, timeout: 5 } })).toContain('timeout 5 is not offered');
  });
});
