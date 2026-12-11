import { describe, expect, it } from 'vitest';
import { assertionMessage } from '@/lib/model/assert';
import { ACTIVITY_RULES } from '@/lib/model/activity';
import { bpmn } from '@/lib/model/build';
import { checkModel, referenceItem } from '@/lib/model/check';
import { layoutFlow } from '@/lib/model/flow-layout';
import { ACTIVITY_PROFILE } from '@/lib/model/profiles-behavior';
import { alwaysRules, optionalRules, ruleDef, ruleFailures, ruleLabel } from '@/lib/model/rules';
import { describeModel, isDefaultFlow } from '@/lib/model/text';
import type { ModelAssertion, ModelDiagram } from '@/lib/model/types';
import { modelContentProblems } from '@/lib/model/validate';
import { ACTIONS, activityContent, activityExercise, FLOWS, handling, PARTITIONS, steps } from './support/state-fixture';

/*
 * MD5 (docs/curriculum/SA0_MODEL_DIAGRAM_CAPABILITY.md §5.2, §5.6.1, §5.6.4, "MD5 實作紀錄"): UML activity diagrams. They
 * share BPMN's flow checks, said in this notation's words; UML's own rules are told from this site's stricter ones.
 */

type Nodes = Parameters<typeof steps>[0];
type Flows = Parameters<typeof steps>[1];
const messages = (d: ModelDiagram, rule: string) => ruleFailures(d, [rule]).map(f => f.message);
const broken = (d: ModelDiagram) => [...new Set(ruleFailures(d, alwaysRules('activity')).map(f => f.rule))];
/** 始 and 終, and actions with these names. */
const acts = (...names: string[]): Nodes => [['initial', '始'], ['final', '終'], ...names.map((n): Nodes[number] => ['action', n])];
/** A chain 始 → … → 終. */
const chain = (...names: string[]): Flows => ['始', ...names, '終'].slice(1).map((b, i) => [['始', ...names, '終'][i], b]);
/** A choice between 甲 and 乙, gathered by 收 (of this kind) before 終. */
const choice = (split: string, gather: string, guards: [string?, string?] = ['a', 'else']) => steps([...acts('甲', '乙'), [split, '分'], [gather, '收']], [['始', '分'], ['分', '甲', guards[0]], ['分', '乙', guards[1]], ['甲', '收'], ['乙', '收'], ['收', '終']]);

describe('the rules of activity diagrams', () => {
  it('say whose each one is; a lesson rule says so in its label and what UML itself allows', () => {
    expect(alwaysRules('activity')).toEqual(ACTIVITY_PROFILE.rules);
    expect(optionalRules('activity')).toEqual([]);
    expect(ACTIVITY_PROFILE.rules.filter(r => ruleDef(r)!.scope === 'standard')).toEqual(['model.ends', 'act.node-degree']);
    for (const [id, r] of Object.entries(ACTIVITY_RULES)) {
      expect(ruleLabel('activity', id)).toBe(`${r.scope === 'lesson' ? '本課的規則' : 'UML 的規定'}：${r.label}`);
      if (r.scope === 'lesson') expect(r.note, id).toContain('UML'); else expect(r.note).toBeUndefined();
      // Said in UML's words, not BPMN's.
      expect(`${r.label}${r.note}`, id).not.toMatch(/閘道|順序流|開始事件|結束事件|互斥|平行/);
    }
  });
  it('a whole diagram keeps them all, with partitions or without', () => {
    expect(ruleFailures(handling(), ACTIVITY_PROFILE.rules)).toEqual([]);
    expect(broken(steps(acts('甲'), chain('甲')))).toEqual([]);
    expect(broken(choice('decision', 'merge'))).toEqual([]);
    expect(broken(choice('fork', 'join', []))).toEqual([]);
  });
  it('every message of a lesson rule says it is one', () => {
    const wrong = [steps(acts('甲'), [['始', '甲']]), steps([['action', '甲']], []), choice('decision', 'join'), choice('fork', 'merge', []), choice('decision', 'merge', ['a', 'a']), choice('decision', 'merge', ['a']),
      steps(acts('甲', '乙'), [['始', '甲'], ['甲', '乙'], ['乙', '甲'], ['乙', '終']]), handling({ nodes: ACTIONS.map(([k, n]) => [k, n]) }), steps(acts('甲', '甲'), [])];
    const rules = new Set<string>();
    for (const d of wrong) for (const f of ruleFailures(d, ACTIVITY_PROFILE.rules)) if (ruleDef(f.rule)!.scope === 'lesson') { rules.add(f.rule); expect(f.message, f.rule).toContain('本課的規則'); }
    expect([...rules].sort()).toEqual(['act.dead-end', 'act.degree', 'act.duplicate', 'act.guards', 'act.loop', 'act.pairing', 'act.partition', 'act.start-end', 'act.unreachable']);
  });
  it('model.ends: nothing enters the initial node or leaves a final one', () => {
    expect(messages(steps(acts('甲'), [['甲', '始']]), 'model.ends')).toEqual(['控制流只能連接起始點、動作、決策、合併、分叉或匯合到動作、決策、合併、分叉、匯合或終點（起始點沒有流入、終點沒有流出）：「甲」是動作、「始」是起始點。']);
    expect(messages(steps(acts('甲'), [['終', '甲']]), 'model.ends')).toHaveLength(1);
  });
  it('act.duplicate: this site\'s own rule, for UML allows two actions of a name', () => {
    expect(messages(steps(acts('甲', '乙', '甲'), []), 'act.duplicate')).toEqual(['「甲」畫了 2 次（本課的規則：每個元素的名稱都不同）。']);
    expect(messages(handling(), 'act.duplicate')).toEqual([]);
    expect(ACTIVITY_PROFILE.rules).not.toContain('model.duplicate');
  });
  it('act.start-end, act.unreachable and act.dead-end: from a start to an end, through every element', () => {
    expect(messages(steps([['action', '甲']], []), 'act.start-end')).toEqual(['流程還沒有起始點與終點（本課的規則：流程至少有一個起始點與一個終點）。']);
    expect(messages(steps([['initial', '始']], []), 'act.start-end')).toEqual(['流程還沒有終點（本課的規則：流程至少有一個起始點與一個終點）。']);
    expect(messages(steps(acts('甲', '乙'), [...chain('甲'), ['乙', '終']]), 'act.unreachable')).toEqual(['從起始點走不到動作「乙」（本課的規則：每個元素都能從起始點沿控制流到達）。']);
    expect(messages(steps([...acts('甲', '乙'), ['fork', '分']], [['始', '分'], ['分', '甲'], ['分', '乙'], ['甲', '終']]), 'act.dead-end')).toEqual(['從動作「乙」走不到任何終點（本課的規則：每個元素都走得到終點）。']);
  });
  it('act.node-degree, UML\'s own: one way into a decision or a fork, one way out of a merge or a join', () => {
    const d = (kind: string, flows: Flows) => messages(steps([...acts('甲', '乙', '丙'), [kind, '點']], flows), 'act.node-degree');
    expect(d('decision', [['始', '點'], ['甲', '點'], ['點', '乙', 'a'], ['點', '丙', 'else']])).toEqual(['決策「點」有 2 條流入：決策只有一條流入，多條路徑要先收回成一條。']);
    expect(d('fork', [['始', '點'], ['甲', '點'], ['點', '乙'], ['點', '丙']])).toEqual(['分叉「點」有 2 條流入：分叉只有一條流入，多條路徑要先收回成一條。']);
    expect(d('merge', [['甲', '點'], ['乙', '點'], ['點', '丙'], ['點', '終']])).toEqual(['合併「點」有 2 條流出：合併只有一條流出，要分開走時另外畫決策。']);
    expect(d('join', [['甲', '點'], ['乙', '點'], ['點', '丙'], ['點', '終']])).toEqual(['匯合「點」有 2 條流出：匯合只有一條流出，要分開走時另外畫分叉。']);
    for (const f of ruleFailures(steps([...acts('甲'), ['merge', '點']], [['甲', '點'], ['點', '甲'], ['點', '終']]), ['act.node-degree'])) expect(f.message).not.toContain('本課的規則');
  });
  it('act.degree: an action goes one way in and one way out; splits split and gathers gather', () => {
    const d = (nodes: Nodes, flows: Flows) => messages(steps(nodes, flows), 'act.degree');
    expect(d(acts('甲', '乙'), [['始', '甲'], ['始', '乙'], ['甲', '終'], ['乙', '終']])).toEqual([
      '起始點「始」有 2 條流出（本課的規則：起始點只有一條流出。依條件選一條走，畫決策；同時進行，畫分叉）。', '終點「終」有 2 條流入（本課的規則：終點只有一條流入。幾條路選一條來的，先畫合併；同時進行、要等齊的，先畫匯合）。']);
    expect(d([...acts('甲'), ['decision', '問'], ['merge', '收']], [['始', '收'], ['收', '問'], ['問', '甲', 'a'], ['甲', '終']])).toEqual(['決策「問」只有一條流出，沒有分開（本課的規則：決策與分叉至少分成兩條）。', '合併「收」只有一條流入，沒有東西要收回（本課的規則：合併與匯合至少收回兩條）。']);
    // Nothing joined yet is not a wrong degree (act.unreachable says it).
    expect(d([...acts(), ['decision', '問']], [])).toEqual([]);
  });
  it('act.guards: every branch of a decision has its own guard, and nothing else has one', () => {
    expect(messages(choice('decision', 'merge', ['a', undefined]), 'act.guards')).toEqual(['決策「分」有 1 條流出沒有寫守衛（本課的規則：決策的每條流出都寫守衛，其餘情況寫 else）。']);
    expect(messages(choice('decision', 'merge', ['else', 'ELSE']), 'act.guards')).toEqual(['決策「分」有 2 條流出的守衛都是「else」（本課的規則：同一個決策的守衛互不相同，否則無法決定走哪一條）。']);
    expect(messages(choice('fork', 'join', ['a', 'b']), 'act.guards')).toEqual(['分叉「分」 → 動作「甲」的控制流寫了守衛「a」（本課的規則：守衛只寫在決策的流出，要依條件走不同的路，先畫決策）。', '分叉「分」 → 動作「乙」的控制流寫了守衛「b」（本課的規則：守衛只寫在決策的流出，要依條件走不同的路，先畫決策）。'].map(m => expect.stringContaining(m.slice(m.indexOf('的控制流')))));
    expect(ruleFailures(choice('decision', 'merge', ['a', 'a']), ['act.guards'])).toMatchObject([{ elements: ['se2', 'se3'] }]);
  });
  it('act.loop: only a decision goes back, to an earlier merge', () => {
    const back = (nodes: Nodes, flows: Flows) => messages(steps(nodes, flows), 'act.loop');
    expect(back([...acts('試'), ['merge', '再'], ['decision', '好？']], [['始', '再'], ['再', '試'], ['試', '好？'], ['好？', '終', '好'], ['好？', '再', 'else']])).toEqual([]);
    expect(back(acts('甲', '乙'), [['始', '甲'], ['甲', '乙'], ['乙', '甲'], ['乙', '終']])).toEqual(['從動作「乙」回到動作「甲」的控制流形成迴圈：回頭的控制流要從決策出發（本課的規則：迴圈只由決策回到之前的合併）。']);
    expect(back([...acts('試'), ['decision', '好？']], [['始', '試'], ['試', '好？'], ['好？', '終', '好'], ['好？', '試', 'else']])).toEqual(['決策「好？」的控制流回到動作「試」：迴圈要回到之前的合併（本課的規則：迴圈只由決策回到之前的合併）。']);
  });
  it('act.pairing: a join gathers a fork, a merge a decision', () => {
    expect(messages(choice('decision', 'join'), 'act.pairing')).toEqual(['決策「分」的分支由匯合「收」收回：決策只走其中一條分支，匯合卻要等每一條都到，流程會卡住（本課的規則：決策與合併、分叉與匯合成對）。']);
    expect(messages(choice('fork', 'merge', []), 'act.pairing')).toHaveLength(1);
    expect(messages(choice('fork', 'merge', []), 'act.pairing')[0]).toMatch(/合併不等待.*缺少同步.*本課的規則：決策與合併、分叉與匯合成對/);
    const apart = steps([...acts('甲', '乙'), ['fork', '分'], ['final', '了']], [['始', '分'], ['分', '甲'], ['分', '乙'], ['甲', '終'], ['乙', '了']]);
    expect(messages(apart, 'act.pairing')).toEqual(['分叉「分」的 2 條分支沒有以匯合收回就各自結束：平行分支要全部到齊才繼續（本課的規則：決策與合併、分叉與匯合成對）。']);
    // The branches of a decision may end apart.
    const ends = steps([...acts('甲', '乙'), ['decision', '分'], ['final', '了']], [['始', '分'], ['分', '甲', 'a'], ['分', '乙', 'else'], ['甲', '終'], ['乙', '了']]);
    expect(broken(ends)).toEqual([]);
  });
  it('act.partition: with partitions, every element is in one', () => {
    const d = handling({ nodes: ACTIONS.map(([k, n, where]) => n === '送貨' ? [k, n] : [k, n, where]) });
    expect(messages(d, 'act.partition')).toEqual(['動作「送貨」不在任何泳道裡（本課的規則：有泳道時，每個元素都在一條泳道裡）。']);
    expect(messages(steps(acts('甲'), chain('甲')), 'act.partition')).toEqual([]);
  });
  it('BPMN keeps its own words for the checks the two notations share', () => {
    const d = bpmn({ nodes: [['start', '始'], ['task', '甲'], ['xor', '分'], ['task', '乙'], ['task', '丙'], ['and', '收'], ['end', '終']], links: [['sequence', '始', '甲'], ['sequence', '甲', '分'], ['sequence', '分', '乙', 'a'], ['sequence', '分', '丙', 'b'], ['sequence', '乙', '收'], ['sequence', '丙', '收'], ['sequence', '收', '終']] });
    const said = ruleFailures(d, ['flow.pairing']).map(f => f.message);
    expect(said).toEqual(['互斥閘道「分」的分支由平行閘道「收」收回：互斥分歧只走其中一條分支，平行合併卻要等每一條都到，流程會卡住（本課的規則：分歧與合併成對）。']);
    expect(ruleFailures(bpmn({ nodes: [['task', '甲']] }), ['flow.start-end']).map(f => f.message)).toEqual(['流程還沒有開始事件與結束事件（本課的規則：流程至少有一個開始事件與一個結束事件）。']);
  });
});

describe('an activity diagram in an exercise', () => {
  it('passes with its reference; what it lacks is told in the words of the notation', () => {
    const e = activityExercise();
    expect(checkModel(e, e.solution)).toMatchObject({ ok: true, failures: [] });
    for (const m of e.mistakes) expect(checkModel(e, m.diagram).failures.map(f => f.rule), m.why).toContain(m.rule);
    expect(referenceItem('activity').label).toBe('與參考模型一致：該畫的每個元素與關係都畫了（種類、所在的泳道、方向與守衛），每種關係的數量也相同');
    const without = handling({ flows: FLOWS.slice(0, -1) });
    expect(checkModel(e, without).failures.map(f => f.message)).toContain('「送貨」與「完成」之間少了一條關係。');
    expect(checkModel(e, handling({ flows: FLOWS.map(([a, b, g]) => g === 'else' ? [a, b, '金額正確'] : [a, b, g]) })).failures.map(f => f.message)).toContain('「庫存足夠？」 控制流 「通知缺貨」 的守衛不對。');
  });
  it('follows paths along the flows', () => {
    const ask = (a: object) => assertionMessage({ id: 'T', label: 't', ...a } as ModelAssertion, handling());
    expect(ask({ check: 'path', from: '送出訂單', to: '送貨', via: '包裝商品' })).toBeUndefined();
    expect(ask({ check: 'no-path', from: '通知缺貨', to: '送貨' })).toBeUndefined();
    expect(ask({ check: 'path', from: '通知缺貨', to: '送貨' })).toBe('從「通知缺貨」走不到「送貨」。');
  });
  it('is accepted by the validator, and one with a state machine\'s parts is not', () => {
    expect(modelContentProblems(activityContent())).toEqual([]);
    expect(modelContentProblems(activityContent({}, { diagram: { ...handling(), events: ['x'] } }))).toContain('diagram activity-example: the activity notation has no events');
    expect(modelContentProblems(activityContent({}, { play: true }))).toContain('diagram activity-example: only a sequence diagram plays its scenarios, and a state machine its events');
    expect(modelContentProblems(activityContent({ actions: ['x'] }))).toContain('exercise activity-exercise: offers actions, but the activity notation has none');
    expect(modelContentProblems(activityContent({ checks: [{ id: 'q', label: 'q', check: 'run', events: [{ event: 'x' }], ends: '送貨' }] }))).toContain('exercise activity-exercise: check q: the activity notation does not run');
  });
});

describe('the text version and the layout', () => {
  it('reads each flow as a sentence, with its guard; a branch without one is not a default flow', () => {
    expect(describeModel(handling())).toEqual(expect.arrayContaining(['泳道「顧客」：裡面有起始點「開始」、動作「送出訂單」。', '分叉「分頭進行」（在泳道「倉庫」內）。', '決策「庫存足夠？」在「庫存足夠」成立時接到分叉「分頭進行」。', '決策「庫存足夠？」在其他守衛都不成立時（else）接到動作「通知缺貨」。', '動作「送貨」之後是終點「完成」。']));
    const bare = choice('decision', 'merge', ['a', undefined]);
    expect(bare.edges.map(e => isDefaultFlow(bare, e))).toEqual(bare.edges.map(() => false));
    expect(describeModel(bare)).toContain('決策「分」之後是動作「乙」。');
  });
  it('draws a band per partition in order, the flow from left to right, and each kind with its own shape', () => {
    const d = handling(), l = layoutFlow(d), at = (name: string) => l.nodes.get(d.nodes.find(n => n.name === name)!.id)!;
    expect(l.bands.map(b => b.group?.name)).toEqual(PARTITIONS);
    for (const [, name, where] of ACTIONS) {
      const band = l.bands.find(b => b.group!.name === where)!, n = at(name);
      expect(n.y >= band.y && n.y + n.height <= band.y + band.height, name).toBe(true);
    }
    for (const [a, b] of FLOWS) expect(at(a).x, `${a}<${b}`).toBeLessThan(at(b).x + at(b).width);
    expect(ACTIONS.map(([, name]) => at(name).shape)).toEqual(['initial', 'task', 'diamond', 'task', 'final', 'bar', 'task', 'task', 'bar', 'task', 'final']);
    expect(at('分頭進行')).toMatchObject({ sw: 8, sh: 60 });
    // The flows of a bar leave it apart, not from one point.
    const ys = l.edges.filter(e => e.edge.from === d.nodes.find(n => n.name === '分頭進行')!.id).map(e => e.points[0].y);
    expect(new Set(ys).size).toBe(2);
  });
});
