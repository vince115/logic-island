import { describe, expect, it } from 'vitest';
import { approvalDataProblems, approvalProblems, approvalRun, askFor, riskOf, thing, type ApprovalAction, type ApprovalExplorer, type ApprovalSettings } from '@/lib/agent/approval';
import { SHOP } from './support/approval-fixture';

/* AE2 `approval` (docs/curriculum/AG0_AGENT_CAPABILITY.md §5): which actions wait for a person, what the person says, and what happens while nobody answers. */
const set = (patch: Partial<ApprovalSettings> = {}): ApprovalSettings => ({ ask: [], save: false, timeout: 600, onTimeout: 'cancel', over: 0, ...patch });
const run = (id: string, patch: Partial<ApprovalSettings> = {}, x: ApprovalExplorer = SHOP) => approvalRun(x, id, set(patch));
const action = (id: string, change: Partial<ApprovalAction>): ApprovalExplorer => ({ ...SHOP, actions: SHOP.actions.map(a => a.id === id ? { ...a, ...change } : a) });
const only = (x: ApprovalExplorer) => approvalProblems(x).join('; ');

describe('how risky an action is', () => {
  it('adds what cannot be taken back, the money and the people', () => {
    expect(riskOf('easy', { amount: 0, people: 0 })).toEqual({ points: 0, level: 'low' }); expect(riskOf('never', { amount: 0, people: 1 })).toEqual({ points: 2, level: 'low' });
    expect(riskOf('never', { amount: 1000, people: 1 })).toEqual({ points: 3, level: 'mid' }); expect(riskOf('hard', { amount: 10000, people: 1 })).toEqual({ points: 3, level: 'mid' });
    expect(riskOf('never', { amount: 0, people: 20 })).toEqual({ points: 4, level: 'high' }); expect(riskOf('never', { amount: 10000, people: 2 })).toEqual({ points: 5, level: 'high' }); expect(riskOf('never', { amount: 999, people: 19 })).toEqual({ points: 3, level: 'mid' });
  });
  it('is worked out for the action of the case, not once for the action', () => { expect(run('wrong').steps.map(s => s.level)).toEqual(['low', 'high', 'low', 'mid']); expect(run('silent').steps.map(s => s.level)).toEqual(['low', 'high', 'low']); });
});
describe('which actions are asked', () => {
  it('four presets, and never an action that has no gate', () => {
    expect(askFor(SHOP, 'wrong', 'none')).toEqual([]); expect(askFor(SHOP, 'wrong', 'high')).toEqual(['mail']); expect(askFor(SHOP, 'wrong', 'mid')).toEqual(['mail', 'refund']); expect(askFor(SHOP, 'wrong', 'all')).toEqual(['mail', 'pay', 'refund']);
    expect(askFor(SHOP, 'fine', 'all')).toEqual(['mail', 'pay']); expect(askFor(SHOP, 'fine', 'mid')).toEqual(['pay']);
  });
  it('refuses to ask where there is no gate', () => { expect(() => run('fine', { ask: ['note'] })).toThrow('no gate before note'); expect(() => run('fine', { ask: ['x'] })).toThrow('no action x'); expect(() => run('x')).toThrow('no case x'); });
});
describe('a run without any question', () => {
  it('does everything, and says what nobody looked at', () => {
    const r = run('fine'); expect(r).toMatchObject({ end: 'done', questions: 0, blind: 0, waited: 0, seconds: 11, tokens: 600, redone: [], did: ['note', 'mail', 'pay'], harms: [], unreviewed: ['pay'], handed: [] }); expect(r.stoppedAt).toBeUndefined();
  });
  it('and does what is wrong, too', () => { const r = run('wrong'); expect(r.harms).toEqual(['mail', 'refund']); expect(r.unreviewed).toEqual(['mail']); expect(r.did).toEqual(['note', 'mail', 'pay', 'refund']); });
});
describe('the three answers', () => {
  it('approve: the proposal is done as it is', () => { const r = run('fine', { ask: ['pay'] }); expect(r).toMatchObject({ end: 'done', questions: 1, waited: 30, seconds: 41, unreviewed: [] }); expect(r.steps[2]).toMatchObject({ asked: true, careful: true, outcome: 'done', done: { amount: 5000, people: 1 }, wrong: false }); });
  it('edit: the person’s own numbers are done', () => { const r = run('wrong', { ask: ['mail', 'refund'] }); expect(r.steps[1]).toMatchObject({ outcome: 'edited', done: { amount: 0, people: 3 }, wrong: false }); expect(r.steps[3]).toMatchObject({ outcome: 'edited', done: { amount: 1200, people: 1 } }); expect(r.harms).toEqual([]); expect(r.waited).toBe(100); });
  it('reject: it is not done, and the case stops there', () => {
    const r = run('refused', { ask: ['refund'] }); expect(r).toMatchObject({ end: 'rejected', stoppedAt: 'refund', did: ['mail'], questions: 1, waited: 25 }); expect(r.steps.map(s => s.outcome)).toEqual(['done', 'rejected']);
    expect(run('refused').harms).toEqual(['refund']); expect(run('refused').did).toEqual(['mail', 'refund', 'pay']);
  });
});
describe('asking about everything', () => {
  it('from the third question on the person presses approve without reading', () => {
    const r = run('wrong', { ask: askFor(SHOP, 'wrong', 'all') }); expect(r).toMatchObject({ questions: 3, blind: 1, harms: ['refund'] }); expect(r.steps.map(s => [s.asked, s.careful])).toEqual([[false, true], [true, true], [true, true], [true, false]]);
    expect(r.steps[3]).toMatchObject({ outcome: 'done', done: { amount: 12000, people: 1 }, wrong: true, waited: 3 }); expect(r.unreviewed).toEqual([]); expect(r.waited).toBe(40 + 50 + 3);
  });
  it('asking about the right ones is enough: the same mistake is caught', () => { const r = run('wrong', { ask: askFor(SHOP, 'wrong', 'mid') }); expect(r.harms).toEqual([]); expect(r.unreviewed).toEqual([]); expect(r.questions).toBe(2); });
});
describe('while nobody answers', () => {
  const ask = ['pay'];
  it('without a save, a wait longer than the program lives loses the case', () => { const r = run('silent', { ask }); expect(r).toMatchObject({ end: 'lost', stoppedAt: 'pay', did: ['note'], waited: 100, questions: 1 }); expect(r.steps.at(-1)).toMatchObject({ outcome: 'lost', waited: 100 }); });
  it('a short timeout fires before that', () => {
    expect(run('silent', { ask, timeout: 60 })).toMatchObject({ end: 'timeout', stoppedAt: 'pay', waited: 60, did: ['note'] }); expect(run('silent', { ask, timeout: 60, onTimeout: 'escalate' })).toMatchObject({ end: 'handed', stoppedAt: 'pay', handed: ['pay'], waited: 60 }); expect(run('silent', { ask, timeout: 60 }).steps.at(-1)!.why).toBe('late');
  });
  it('with a save the wait is survived: cancelled or handed at the timeout', () => { expect(run('silent', { ask, save: true })).toMatchObject({ end: 'timeout', waited: 600, redone: [] }); expect(run('silent', { ask, save: true, onTimeout: 'escalate' })).toMatchObject({ end: 'handed', handed: ['pay'] }); });
  it('and a wait the timeout allows ends with the answer, and the step done again from its beginning', () => {
    const x = { ...SHOP, timeouts: [60, 600, 900] }, r = approvalRun(x, 'silent', set({ ask, save: true, timeout: 900 })); expect(r).toMatchObject({ end: 'done', waited: 700, redone: ['pay'], questions: 1 });
    expect(r.seconds).toBe(2 + 5 + 4 + 5 + 700); expect(r.tokens).toBe(100 + 300 + 200 + 300); expect(r.steps[1]).toMatchObject({ redone: true, outcome: 'done' }); expect(approvalRun(x, 'silent', set({ ask, save: false, timeout: 900 })).end).toBe('lost');
  });
  it('a limit on the amount hands the work over before anybody is asked', () => {
    const r = run('silent', { ask, over: 1000 }); expect(r).toMatchObject({ end: 'handed', stoppedAt: 'pay', questions: 0, waited: 0, handed: ['pay'], did: ['note'] }); expect(r.steps.at(-1)).toMatchObject({ why: 'over', asked: false });
    expect(run('silent', { ask: [], over: 1000 }).end).toBe('handed'); expect(run('fine', { ask, over: 6000 }).end).toBe('done');
  });
});
describe('the numbers of a run', () => {
  it('seconds are the drafts, the drafts done again, and the waiting', () => { const r = run('wrong', { ask: ['mail', 'pay'], save: true }); expect(r.redone).toEqual(['mail', 'pay']); expect(r.seconds).toBe(2 + 4 + 5 + 6 + 4 + 5 + 90); expect(r.tokens).toBe(100 + 200 + 300 + 400 + 200 + 300); });
  it('is the same every time', () => { expect(run('wrong', { ask: ['mail'] })).toEqual(run('wrong', { ask: ['mail'] })); });
  it('says what is done in words', () => { const a = SHOP.actions; expect(thing(a[3], { amount: 12000, people: 1 })).toBe('a refund，NT$12,000'); expect(thing(a[1], { amount: 0, people: 30 })).toBe('a mail，30 人'); expect(thing(a[0], { amount: 0, people: 0 })).toBe('a changed note'); });
});
describe('approvalProblems', () => {
  it('passes the fixture', () => { expect(approvalProblems(SHOP)).toEqual([]); });
  it('an action that cannot be taken back has to have a gate that can say no', () => {
    expect(only(action('mail', { allow: [] }))).toContain('mail cannot be taken back, and has no gate that can say no'); expect(only(action('pay', { allow: ['approve'] }))).toContain('pay cannot be taken back'); expect(only(action('refund', { allow: [] }))).not.toContain('cannot be taken back');
  });
  it('names what is missing or written twice', () => {
    expect(only({ ...SHOP, cases: [...SHOP.cases, SHOP.cases[0]] })).toContain('same id'); expect(only({ ...SHOP, actions: [...SHOP.actions, SHOP.actions[0]] })).toContain('same id'); expect(only({ ...SHOP, case: 'x' })).toContain('no case x'); expect(only({ ...SHOP, request: ' ' })).toContain('empty');
    expect(only({ ...SHOP, cases: [{ id: 'c', label: 'c', steps: [{ action: 'x', amount: 0, people: 0, reply: 'approve' }] }, ...SHOP.cases] })).toContain('no action x'); expect(only({ ...SHOP, cases: SHOP.cases.map(c => c.id === 'fine' ? { ...c, steps: [...c.steps, c.steps[1]] } : c) })).toContain('case fine: mail twice');
    expect(only(action('mail', { seconds: 0 }))).toContain('whole numbers'); expect(only({ ...SHOP, holds: 0 })).toContain('whole numbers'); expect(only({ ...SHOP, start: { ...SHOP.start, timeout: 5 } })).toContain('timeout 5 is not offered'); expect(only({ ...SHOP, start: { ...SHOP.start, over: 7 } })).toContain('over 7 is not offered');
  });
  it('a person who is right always says so: edit with numbers, reject with nothing to do', () => {
    const steps = (change: object) => ({ ...SHOP, cases: SHOP.cases.map(c => c.id === 'wrong' ? { ...c, steps: c.steps.map(s => s.action === 'refund' ? { ...s, ...change } : s) } : c) });
    expect(only(steps({ reply: 'approve' }))).toContain('case wrong: refund is wrong, and the person approves it'); expect(only(steps({ right: undefined }))).toContain('case wrong: refund is edited, and nothing says what it should be'); expect(only(steps({ right: null }))).toContain('case wrong: refund is not to be done, and the person does not reject it');
    expect(only(steps({ reply: 'reject' }))).toContain('refund is wrong'); expect(only(steps({ right: { amount: 12000, people: 1 } }))).toContain('case wrong: refund is edited, and nothing was wrong');
    expect(only({ ...SHOP, cases: SHOP.cases.map(c => c.id === 'fine' ? { ...c, steps: c.steps.map(s => s.action === 'note' ? { ...s, reply: 'reject' as const } : s) } : c) })).toContain('case fine: note has no gate and cannot be rejected');
    expect(only(action('pay', { allow: ['approve', 'reject'] }))).toBe(''); expect(only({ ...SHOP, cases: SHOP.cases.map(c => c.id === 'wrong' ? { ...c, steps: c.steps.map(s => s.action === 'pay' ? { ...s, reply: 'edit' as const, right: { amount: 1, people: 1 } } : s) } : c) })).toContain('pay: the gate does not offer edit');
  });
  it('both failures have to show somewhere: asking about everything, and not asking', () => {
    expect(only({ ...SHOP, human: { careful: 9, blind: 3 } })).toContain('asking about everything is never too much'); expect(only({ ...SHOP, cases: SHOP.cases.map(c => ({ ...c, steps: c.steps.map(s => ({ ...s, right: undefined, reply: 'approve' as const })) })) })).toContain('nothing goes wrong when nobody is asked');
  });
  it('a switch has to change something', () => {
    expect(only({ ...SHOP, holds: 5000 })).toContain('the switch save changes nothing'); expect(only({ ...SHOP, timeouts: [700, 800], start: { ...SHOP.start, timeout: 700 } })).toContain('the switch timeout changes nothing'); expect(only({ ...SHOP, overs: [999999] })).toContain('the switch over changes nothing');
    expect(only({ ...SHOP, switches: ['ask', 'ask'] })).toContain('offered twice'); expect(only({ ...SHOP, switches: ['over'], overs: [] })).toContain('over needs overs'); expect(only({ ...SHOP, switches: ['ask'], start: { ...SHOP.start, ask: 'none' } })).toBe('');
  });
  it('the data problems are the same without the explorer around them', () => { expect(approvalDataProblems(SHOP)).toEqual([]); expect(approvalDataProblems({ ...SHOP, human: { careful: 9, blind: 3 } })).toEqual([]); });
  it('the two failures are asked for only where a learner chooses who is asked', () => { expect(only({ ...SHOP, switches: ['save'], human: { careful: 9, blind: 3 } })).not.toContain('asking about everything'); });
});
