import { describe, expect, it } from 'vitest';
import { exitsOf, wiringDataProblems, wiringRun, type WiringData } from '@/lib/agent/wiring';
import { agentContentProblems, checkAgentAnswer, designFields, type AgentExercise } from '@/lib/agent/lesson';
import { POSTS } from './support/agent-fixture';

/* AG11: a flow that a learner draws: where each step leads. It is tried out on the cases, so any drawing that works passes. */
const good = { look: 'ok', 'ok.yes': 'show', 'ok.no': 'ask' }, run = (wires: Record<string, string>, id: string) => wiringRun(POSTS, wires, id);
describe('a flow that was drawn', () => {
  it('a decision looks at the case, and each way out leads on', () => {
    expect(exitsOf(POSTS).map(e => e.key)).toEqual(['look', 'ok.yes', 'ok.no']); expect(run(good, 'fine')).toEqual({ path: ['look', 'ok', 'show'], end: 'show', trouble: undefined }); expect(run(good, 'ad')).toMatchObject({ path: ['look', 'ok', 'ask'], end: 'ask' });
  });
  it('what goes wrong: too early, round and round, and nowhere to go', () => {
    expect(wiringRun({ ...POSTS, start: 'ok' }, good, 'fine')).toEqual({ path: ['ok'], end: undefined, trouble: { kind: 'early', at: 'ok', needs: 'look' } }); expect(run({ ...good, 'ok.no': 'look' }, 'ad')).toMatchObject({ end: undefined, trouble: { kind: 'round' } }); expect(run({ look: 'ok' }, 'fine')).toMatchObject({ trouble: { kind: 'open', at: 'ok' } });
  });
  it('may go round as often as a decision allows', () => {
    const again: WiringData = { ...POSTS, nodes: [...POSTS.nodes.slice(0, 1), { id: 'ok', label: 'ok', kind: 'decide', asks: 'fine', after: 2, needs: 'look' }, ...POSTS.nodes.slice(2)], cases: [{ id: 'late', label: 'late', facts: { fine: false }, end: 'show' }] };
    expect(wiringRun(again, { ...good, 'ok.no': 'look' }, 'late')).toEqual({ path: ['look', 'ok', 'look', 'ok', 'show'], end: 'show', trouble: undefined });
  });
});
describe('a case that has to pass a step so many times', () => {
  it('is not through when it only ends where it belongs', () => {
    const data: WiringData = { start: 'w', nodes: [{ id: 'w', label: '寫', kind: 'work' }, { id: 'd', label: '可以嗎？', kind: 'decide', asks: 'fine', after: 2, needs: 'w' }, { id: 'e', label: '寄出', kind: 'end' }], cases: [{ id: 'c', label: '太兇的信', facts: { fine: false }, end: 'e', visits: { w: 2 } }] };
    const x: AgentExercise = { title: 't', statement: 's', hints: ['h'], explanation: 'e', id: 'w', kind: 'design', task: { of: 'wiring', data }, answer: { w: 'd', 'd.yes': 'e', 'd.no': 'w' }, mistakes: [] };
    expect(checkAgentAnswer(x, { w: 'd', 'd.yes': 'e', 'd.no': 'w' }).messages).toEqual([]); expect(checkAgentAnswer(x, { w: 'd', 'd.yes': 'e', 'd.no': 'e' }).messages).toEqual(['「太兇的信」應該經過「寫」2 次，這樣接會經過 1 次。']); const once: AgentExercise = { ...x, task: { of: 'wiring', data: { ...data, cases: [{ ...data.cases[0], visits: { w: 1 } }] } } }; expect(checkAgentAnswer(once, { w: 'd', 'd.yes': 'e', 'd.no': 'w' }).messages).toEqual(['「太兇的信」應該經過「寫」1 次，這樣接會經過 2 次。']);
    expect(wiringDataProblems({ ...data, cases: [{ ...data.cases[0], visits: { z: 1 } }] })).toContain('no step z');
  });
});
describe('as an exercise', () => {
  const words = { title: 't', statement: 's', hints: ['h'], explanation: 'e' }, x: AgentExercise = { ...words, id: 'w', kind: 'design', task: { of: 'wiring', data: POSTS }, answer: good, mistakes: [{ answer: { ...good, 'ok.yes': 'ask' }, why: 'w' }] }, say = (v: Record<string, string>) => checkAgentAnswer(x, { ...good, ...v }).messages;
  it('asks where each way out leads, and says what becomes of a case', () => {
    expect(designFields(x.kind === 'design' ? x.task : undefined!).map(f => [f.id, f.label])).toEqual([['look', '「檢查貼文」之後'], ['ok.yes', '「通過了嗎？」：是'], ['ok.no', '「通過了嗎？」：否']]); expect(say({})).toEqual([]); expect(say({ look: '' })).toEqual(['還沒有決定「檢查貼文」之後去哪裡。']);
    expect(say({ 'ok.yes': 'ask' })).toEqual(['「旅行的照片」最後到了「交給人看」，應該到「公開」。']); expect(say({ look: 'show' })).toEqual(['「賣手錶的廣告」最後到了「公開」，應該到「交給人看」。']); expect(say({ 'ok.no': 'look' })).toEqual(['「賣手錶的廣告」一直在繞圈子，沒有到結束。']);
  });
  it('is checked with the rest', () => { const all = (data: WiringData) => wiringDataProblems(data).join(); expect(all(POSTS)).toBe(''); expect(all({ ...POSTS, start: 'z' })).toContain('no step z'); expect(all({ ...POSTS, cases: [{ ...POSTS.cases[0], end: 'look' }] })).toContain('case fine: look is no end'); expect(all({ ...POSTS, cases: [{ ...POSTS.cases[0], facts: {} }] })).toContain('case fine: nothing says whether fine'); expect(all({ ...POSTS, cases: [POSTS.cases[0]] })).toContain('no case ends at ask');
    expect(agentContentProblems({ flows: [], exercises: [x] }).join()).toContain('needs at least one explorer'); });
});
