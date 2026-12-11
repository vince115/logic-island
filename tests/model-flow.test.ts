import { describe, expect, it } from 'vitest';
import { textWidth } from '@/lib/diagram/geometry';
import { assertionMessage } from '@/lib/model/assert';
import { checkList, checkModel, fixedContext } from '@/lib/model/check';
import { dfdBalance, dfdLevel, dfdNumbers } from '@/lib/model/dfd';
import { backEdges, flowGraph, flowStructure, EXIT, hasPath } from '@/lib/model/flow';
import { layoutFlow, type FlowLayout } from '@/lib/model/flow-layout';
import { BPMN_PROFILE, DFD_PROFILE, PROFILES } from '@/lib/model/profiles';
import { alwaysRules, optionalRules, ruleDef, ruleFailures, ruleLabel } from '@/lib/model/rules';
import { describeModel } from '@/lib/model/text';
import type { ModelAssertion, ModelContext, ModelDiagram, ModelExercise } from '@/lib/model/types';
import { exampleContext, exampleViolations, modelContentProblems } from '@/lib/model/validate';
import { modelExerciseNotice, MODEL_EXERCISE_NOTICE } from '@/components/curriculum/model-lesson';
import { modelContent } from './support/model-fixture';
import {
  bpmn, bpmnExercise, context, dfd, dfdExamples, dfdExercise, FIXED, flowModelContent, LEVEL1_LINKS, LEVEL1_NODES, level1, level1With, order, ORDER_LINKS,
  ORDER_NODES, orderWith, purchase, SHOP, unpaired,
} from './support/model-flow-fixture';

/*
 * MD2 (docs/curriculum/SA0_MODEL_DIAGRAM_CAPABILITY.md §5, §7, "MD2 實作紀錄"): the flow core (reachability, back edges,
 * dominators and post-dominators, gateway pairing, paths), BPMN with pools and lanes, DFD levels, numbering, balancing
 * and `refines`, the layered layout and the validator's MD2 checks. Every rule holding and failing with its message and
 * its standard / lesson scope; every kind of unpaired gateway; structured loops against illegal back edges; DFD balance
 * missing, extra, renamed and reversed, with local data stores not counted; black holes and miracles. Registration is
 * tests/model-capability.test.ts, the editor tests/model-editor-dom.test.tsx.
 */

const fails = (d: ModelDiagram, ids?: readonly string[], ctx: ModelContext = {}) =>
  [...new Set(ruleFailures(d, ids ?? PROFILES[d.notation].rules, ctx).map(f => f.rule))];
const messages = (d: ModelDiagram, id: string, ctx: ModelContext = {}) => ruleFailures(d, [id], ctx).map(f => f.message);
/** A BPMN diagram without pools from elements [kind, name] and sequence flows [from, to, condition?]. */
const flow = (nodes: [string, string][], seq: [string, string, string?][]) => bpmn({ nodes, links: seq.map(([a, b, c]) => ['sequence', a, b, c] as [string, string, string, string?]) });
const S = (name: string): [string, string] => ['start', name], E = (name: string): [string, string] => ['end', name], T = (name: string): [string, string] => ['task', name];
const X = (name: string): [string, string] => ['xor', name], A = (name: string): [string, string] => ['and', name];
const ctx = { [FIXED]: context() };
type Bare = ModelAssertion extends infer Q ? Q extends ModelAssertion ? Omit<Q, 'id' | 'label'> : never : never;
const ask = (a: Bare, d: ModelDiagram) => assertionMessage({ id: 'T', label: 't', ...a } as ModelAssertion, d);

describe('the notations: rules, scopes and labels', () => {
  it('lists BPMN\'s and DFD\'s rules in order (DFD\'s store-use is optional)', () => {
    expect(alwaysRules('bpmn')).toEqual(['model.ends', 'model.duplicate', 'model.duplicate-edge', 'flow.start-end', 'flow.unreachable', 'flow.dead-end', 'flow.degree',
      'flow.conditions', 'flow.condition-use', 'flow.loop', 'flow.pairing', 'bpmn.lane', 'bpmn.sequence-pool', 'bpmn.message-flow']);
    expect(optionalRules('bpmn')).toEqual([]);
    expect(alwaysRules('dfd')).toEqual(['model.ends', 'model.duplicate', 'model.duplicate-edge', 'dfd.process-end', 'dfd.flow-name', 'dfd.black-hole', 'dfd.miracle',
      'dfd.context', 'dfd.new-external', 'dfd.balance']);
    expect(optionalRules('dfd')).toEqual(['dfd.store-use']);
  });
  it('marks each rule standard or lesson; a lesson rule says 「本課的規則」 and what the notation itself allows', () => {
    const scopes = (ids: readonly string[]) => Object.fromEntries(ids.filter(id => !id.startsWith('model.')).map(id => [id, ruleDef(id)!.scope]));
    expect(scopes(BPMN_PROFILE.rules)).toEqual({ 'flow.start-end': 'lesson', 'flow.unreachable': 'lesson', 'flow.dead-end': 'lesson', 'flow.degree': 'lesson',
      'flow.conditions': 'standard', 'flow.condition-use': 'lesson', 'flow.loop': 'lesson', 'flow.pairing': 'lesson', 'bpmn.lane': 'lesson',
      'bpmn.sequence-pool': 'standard', 'bpmn.message-flow': 'standard' });
    expect(scopes(DFD_PROFILE.rules)).toEqual({ 'dfd.process-end': 'standard', 'dfd.flow-name': 'lesson', 'dfd.black-hole': 'standard', 'dfd.miracle': 'standard',
      'dfd.context': 'standard', 'dfd.new-external': 'standard', 'dfd.balance': 'lesson', 'dfd.store-use': 'lesson' });
    for (const [notation, standard] of [['bpmn', 'BPMN'], ['dfd', 'DFD']] as const) for (const id of PROFILES[notation].rules) {
      const lesson = ruleDef(id)!.scope === 'lesson';
      expect(ruleLabel(notation, id).startsWith(lesson ? '本課的規則：' : `${standard} 的規定：`), id).toBe(true);
      if (lesson && !id.startsWith('model.')) expect(ruleDef(id)!.note, id).toMatch(standard);
    }
    expect(ruleLabel('bpmn', 'flow.pairing')).toBe('本課的規則：分歧與合併成對（同種閘道，平行分支全部收回）');
    expect(ruleLabel('bpmn', 'flow.conditions')).toBe('BPMN 的規定：互斥閘道的分歧：除了一條預設流，每條流出都寫條件');
    expect(ruleLabel('dfd', 'dfd.balance')).toBe('本課的規則：與上一層平衡：邊界上的資料流（資料名稱、方向與對象）逐條相同');
  });
  it('says 「本課的規則」 in every message of a lesson rule and never in a standard rule\'s', () => {
    const broken = [
      ...flowModelContent().exercises.flatMap(e => e.mistakes.map(m => [m.diagram, fixedContext(e)] as const)),
      [flow([T('a'), X('g'), A('p')], [['a', 'g', '有'], ['g', 'p', '有'], ['g', 'a', '有']]), {}] as const,
      [{ ...context(), nodes: [...context().nodes, { id: 's', kind: 'store', name: '訂單檔' }] } as ModelDiagram, {}] as const,
    ];
    const failures = broken.flatMap(([d, c]) => ruleFailures(d, PROFILES[d.notation].rules, c));
    expect(new Set(failures.map(f => f.rule)).size).toBeGreaterThan(12);
    for (const f of failures) expect(f.message.includes('本課的規則'), `${f.rule}: ${f.message}`).toBe(ruleDef(f.rule)!.scope === 'lesson');
  });
});

describe('BPMN: the reference and the examples', () => {
  it('keeps every rule on the order flow, the purchase between two pools and the exercise\'s alternative', () => {
    expect(fails(order())).toEqual([]);
    expect(fails(purchase().diagram)).toEqual([]);
    expect(fails(bpmnExercise().alternatives![0])).toEqual([]);
  });
  it('breaks exactly flow.pairing in the unpaired example', () => {
    expect(fails(unpaired().diagram)).toEqual(['flow.pairing']);
    expect(exampleViolations(unpaired()).map(f => f.message)).toEqual(['互斥閘道「資料齊全？」的分支由平行閘道「結束處理」收回：互斥分歧只走其中一條分支，平行合併卻要等每一條都到，流程會卡住（本課的規則：分歧與合併成對）。']);
  });
});

describe('the flow core: reachability, ends and degrees', () => {
  it('needs a start and an end event', () => {
    expect(messages(flow([T('a'), E('完')], [['a', '完']]), 'flow.start-end')).toEqual(['流程還沒有開始事件（本課的規則：流程至少有一個開始事件與一個結束事件）。']);
    expect(messages(flow([S('始'), T('a')], [['始', 'a']]), 'flow.start-end')).toEqual(['流程還沒有結束事件（本課的規則：流程至少有一個開始事件與一個結束事件）。']);
    expect(messages(flow([T('a')], []), 'flow.start-end')).toEqual(['流程還沒有開始事件與結束事件（本課的規則：流程至少有一個開始事件與一個結束事件）。']);
    expect(messages(bpmn({ nodes: [] }), 'flow.start-end')).toEqual([]);
  });
  it('reaches every element from a start event and an end event from every element', () => {
    const d = flow([S('始'), T('a'), T('b'), T('孤'), E('完')], [['始', 'a'], ['a', '完'], ['孤', 'b']]);
    expect(messages(d, 'flow.unreachable')).toEqual(['從開始事件走不到工作「b」（本課的規則：每個元素都能從開始事件沿順序流到達）。', '從開始事件走不到工作「孤」（本課的規則：每個元素都能從開始事件沿順序流到達）。']);
    expect(ruleFailures(d, ['flow.unreachable']).map(f => f.elements)).toEqual([['n3'], ['n4']]);
    expect(messages(d, 'flow.dead-end')).toEqual(['從工作「b」走不到任何結束事件（本課的規則：每個元素都走得到結束事件）。', '從工作「孤」走不到任何結束事件（本課的規則：每個元素都走得到結束事件）。']);
    // A loop nobody leaves never ends.
    const stuck = flow([S('始'), X('入'), T('a'), X('判'), E('完')], [['始', '入'], ['入', 'a'], ['a', '判'], ['判', '入', '再一次'], ['判', 'a', '又一次']]);
    expect(messages(stuck, 'flow.dead-end')).toHaveLength(4);
    // No start (or no end): the other rule reports it, these two say nothing.
    expect(messages(flow([T('a')], []), 'flow.unreachable')).toEqual([]);
    expect(messages(flow([T('a')], []), 'flow.dead-end')).toEqual([]);
  });
  it('gives tasks and events one way in and out, and a gateway one job', () => {
    const d = flow([S('始'), T('a'), T('b'), T('c'), X('過'), A('雙'), E('完')],
      [['始', 'a'], ['a', 'b'], ['a', 'c'], ['b', '過'], ['過', '雙'], ['c', '雙'], ['b', '雙'], ['雙', '完'], ['雙', 'c']]);
    expect(messages(d, 'flow.degree')).toEqual([
      '工作「a」有 2 條流出（本課的規則：工作與事件只有一條流出，要分岔時畫一個分歧閘道）。',
      '工作「b」有 2 條流出（本課的規則：工作與事件只有一條流出，要分岔時畫一個分歧閘道）。',
      '工作「c」有 2 條流入（本課的規則：工作與事件只有一條流入，多條路徑要先以合併閘道收回）。',
      '互斥閘道「過」只有一條流入與一條流出，沒有分歧也沒有合併（本課的規則：閘道只用來分歧或合併）。',
      '平行閘道「雙」有 3 條流入、2 條流出，同時是合併與分歧（本課的規則：一個閘道只做分歧或只做合併，請拆成兩個閘道）。',
    ]);
  });
});

describe('conditions', () => {
  const split = (a?: string, b?: string, c?: string) => flow([S('始'), X('判'), T('a'), T('b'), T('c'), X('合'), E('完')],
    [['始', '判'], ['判', 'a', a], ['判', 'b', b], ['判', 'c', c], ['a', '合'], ['b', '合'], ['c', '合'], ['合', '完']]);
  it('lets one branch of an exclusive split go without a condition (the default flow), never two (BPMN\'s own rule)', () => {
    expect(fails(split('甲', '乙', '丙'))).toEqual([]);
    expect(fails(split('甲', '乙'))).toEqual([]);
    expect(messages(split('甲'), 'flow.conditions')).toEqual(['互斥閘道「判」有 2 條流出沒有寫條件：互斥分歧的每條流出都要寫條件，只有一條可以不寫（沒有寫條件的那一條是預設流）。']);
    expect(ruleFailures(split('甲'), ['flow.conditions'])[0].elements).toEqual(['e3', 'e4']);
  });
  it('reads the default flow as one in the text version and draws it with a slash', () => {
    expect(describeModel(split('甲', '乙'))).toContain('互斥閘道「判」在其他條件都不成立時接到工作「c」（預設流）。');
    expect(describeModel(split('甲', '乙'))).toContain('互斥閘道「判」在條件「甲」成立時接到工作「a」。');
  });
  it('puts conditions on exclusive splits only, each different', () => {
    expect(messages(flow([S('始'), T('a'), E('完')], [['始', 'a', '甲'], ['a', '完']]), 'flow.condition-use'))
      .toEqual(['「始」 → 「a」的順序流寫了條件「甲」（本課的規則：條件只寫在互斥閘道的分歧上；要依條件走不同的路，先畫互斥閘道）。']);
    const and = flow([S('始'), A('分'), T('a'), T('b'), A('合'), E('完')], [['始', '分'], ['分', 'a', '甲'], ['分', 'b'], ['a', '合'], ['b', '合'], ['合', '完']]);
    expect(messages(and, 'flow.condition-use')).toEqual(['平行閘道「分」的流出寫了條件「甲」：平行分歧的每條分支都會執行，不評估條件（本課的規則：條件只寫在互斥閘道的分歧上）。']);
    expect(messages(split('甲', '甲', '乙'), 'flow.condition-use')).toEqual(['互斥閘道「判」有 2 條流出的條件都是「甲」（本課的規則：同一個分歧的條件互不相同，否則無法決定要走哪一條）。']);
  });
});

describe('loops: structured loops pass, other back edges fail', () => {
  // 始 → 入(xor merge) → 做 → 判(xor split) → 完, and 判 → 入 when it must be done again.
  const loop = flow([S('始'), X('入'), T('做'), X('判'), E('完')], [['始', '入'], ['入', '做'], ['做', '判'], ['判', '完', '完成'], ['判', '入', '重做']]);
  it('finds back edges by a depth-first search in model order', () => {
    const g = flowGraph(loop, BPMN_PROFILE.flow!);
    expect([...backEdges(g.nodes.map(n => n.id), g.starts, g.out)]).toEqual(['e5']);
    expect([...flowStructure(g).back]).toEqual(['e5']);
  });
  it('accepts an exclusive split that goes back to an earlier exclusive merge', () => {
    expect(fails(loop)).toEqual([]);
    expect(describeModel(loop)).toContain('互斥閘道「判」在條件「重做」成立時接到互斥閘道「入」。');
  });
  it('rejects a back edge from a task, to a task, or into a loop with two entries', () => {
    const fromTask = flow([S('始'), X('入'), T('做'), T('查'), X('判'), E('完')], [['始', '入'], ['入', '做'], ['做', '查'], ['查', '判'], ['判', '完', '好'], ['判', '做', '再']]);
    expect(messages(fromTask, 'flow.loop')).toEqual(['互斥閘道「判」的順序流回到工作「做」：迴圈要回到之前的互斥合併（本課的規則：迴圈只由互斥閘道的分歧回到之前的互斥合併）。']);
    const fromAnd = flow([S('始'), X('入'), A('分'), T('a'), T('b'), A('合'), E('完')],
      [['始', '入'], ['入', '分'], ['分', 'a'], ['分', 'b'], ['a', '合'], ['b', '合'], ['合', '完'], ['分', '入']]);
    expect(messages(fromAnd, 'flow.loop')).toEqual(['從平行閘道「分」回到互斥閘道「入」的順序流形成迴圈：回頭的順序流要從互斥閘道的分歧出發（本課的規則：迴圈只由互斥閘道的分歧回到之前的互斥合併）。']);
    // Two ways into the loop: 跳 enters at 做 without passing the loop's merge 入.
    const twoEntries = flow([S('始'), X('岔'), X('入'), X('併'), T('做'), X('判'), E('完')],
      [['始', '岔'], ['岔', '入', '從頭'], ['岔', '併', '跳'], ['入', '併'], ['併', '做'], ['做', '判'], ['判', '完', '好'], ['判', '入', '再']]);
    expect(messages(twoEntries, 'flow.loop')).toEqual(['互斥閘道「判」回到互斥閘道「入」，但不經過互斥閘道「入」也走得到互斥閘道「判」：這個迴圈有不只一個入口（本課的規則：迴圈只由互斥閘道的分歧回到之前的互斥合併）。']);
  });
});

describe('gateway pairing: every kind of unpaired gateway and its message', () => {
  const tail = '（本課的規則：分歧與合併成對）。';
  it('pairs nested blocks and lets exclusive branches end on their own', () => {
    expect(fails(order(), ['flow.pairing'])).toEqual([]);
    const s = flowStructure(flowGraph(order(), BPMN_PROFILE.flow!));
    expect(Object.fromEntries(s.ipdom)).toEqual({ n3: 'n11', n6: 'n9' });
    const ends = flow([S('始'), X('判'), T('a'), T('b'), E('完一'), E('完二')], [['始', '判'], ['判', 'a', '甲'], ['判', 'b', '乙'], ['a', '完一'], ['b', '完二']]);
    expect(fails(ends)).toEqual([]);
    expect(flowStructure(flowGraph(ends, BPMN_PROFILE.flow!)).ipdom.get('n2')).toBe(EXIT);
  });
  it('rejects an exclusive split joined by a parallel merge, or meeting at a task', () => {
    expect(messages(unpaired().diagram, 'flow.pairing')[0]).toContain('互斥分歧只走其中一條分支，平行合併卻要等每一條都到，流程會卡住');
    const atTask = flow([S('始'), X('判'), T('a'), T('b'), T('c'), E('完')], [['始', '判'], ['判', 'a', '甲'], ['判', 'b', '乙'], ['a', 'c'], ['b', 'c'], ['c', '完']]);
    expect(messages(atTask, 'flow.pairing')).toEqual([`互斥閘道「判」的分支在工作「c」會合，前面沒有互斥合併${tail}`]);
  });
  it('rejects parallel branches that end on their own, meet at an exclusive merge, at a task, or a merge that collects only some', () => {
    const alone = flow([S('始'), A('分'), T('a'), T('b'), E('完一'), E('完二')], [['始', '分'], ['分', 'a'], ['分', 'b'], ['a', '完一'], ['b', '完二']]);
    expect(messages(alone, 'flow.pairing')).toEqual([`平行閘道「分」的 2 條分支沒有以平行合併收回就各自結束：平行分支要全部到齊才繼續${tail}`]);
    const noSync = flow([S('始'), A('分'), T('a'), T('b'), X('合'), T('寄'), E('完')], [['始', '分'], ['分', 'a'], ['分', 'b'], ['a', '合'], ['b', '合'], ['合', '寄'], ['寄', '完']]);
    expect(messages(noSync, 'flow.pairing')).toEqual([`平行閘道「分」的分支由互斥閘道「合」收回：互斥合併不等待，工作「寄」會因每條分支各執行一次（缺少同步）${tail}`]);
    const atTask = flow([S('始'), A('分'), T('a'), T('b'), T('c'), E('完')], [['始', '分'], ['分', 'a'], ['分', 'b'], ['a', 'c'], ['b', 'c'], ['c', '完']]);
    expect(messages(atTask, 'flow.pairing')).toEqual([`平行閘道「分」的分支在工作「c」會合，前面沒有平行合併${tail}`]);
    const some = flow([S('始'), A('分'), T('a'), T('b'), T('c'), A('合一'), A('合二'), E('完')],
      [['始', '分'], ['分', 'a'], ['分', 'b'], ['分', 'c'], ['a', '合一'], ['b', '合一'], ['合一', '合二'], ['c', '合二'], ['合二', '完']]);
    expect(messages(some, 'flow.pairing')).toEqual([
      `平行閘道「分」有 3 條分支，平行閘道「合二」卻收回 2 條：平行合併收回同一個分歧的全部分支${tail}`,
      `平行閘道「合一」合併的分支不是來自同一個分歧的全部分支：有分支各自結束時，把要合併的分支放進內層的分歧${tail}`,
    ]);
  });
  it('rejects a merge no split pairs with, and one merge for two nested splits', () => {
    const twoStarts = flow([S('始一'), S('始二'), X('合'), E('完')], [['始一', '合'], ['始二', '合'], ['合', '完']]);
    expect(messages(twoStarts, 'flow.pairing')).toEqual([`互斥閘道「合」合併的分支不是來自同一個分歧的全部分支：有分支各自結束時，把要合併的分支放進內層的分歧${tail}`]);
    const shared = flow([S('始'), X('外'), X('內'), T('a'), T('b'), T('c'), X('合'), E('完')],
      [['始', '外'], ['外', 'a', '甲'], ['外', '內', '乙'], ['內', 'b', '丙'], ['內', 'c', '丁'], ['a', '合'], ['b', '合'], ['c', '合'], ['合', '完']]);
    expect(messages(shared, 'flow.pairing')).toEqual([`互斥閘道「合」同時收回互斥閘道「外」與互斥閘道「內」的分支：內層的分歧要先用自己的合併收回${tail}`]);
  });
});

describe('BPMN pools, lanes, sequence and message flows', () => {
  it('puts every element in a lane once lanes are drawn, and every lane in a pool once pools are', () => {
    const inPool = { ...order(), nodes: order().nodes.map(n => n.name === '包裝' ? { ...n, in: 'g1' } : n) };
    expect(messages(inPool, 'bpmn.lane')).toEqual(['工作「包裝」直接放在池「網路商店」裡，但這個池畫了泳道（本課的規則：有泳道時，每個元素都在一條泳道裡）。']);
    const loose = { ...order(), nodes: order().nodes.map(n => n.name === '包裝' ? { id: n.id, kind: n.kind, name: n.name } : n) };
    expect(messages(loose, 'bpmn.lane')).toEqual(['工作「包裝」不在任何泳道裡（本課的規則：有泳道時，每個元素都在一條泳道裡）。']);
    const stray = bpmn({ pools: [['網路商店']], lanes: ['客服'], nodes: [['start', '始', '客服'], ['end', '完', '客服']], links: [['sequence', '始', '完']] });
    expect(messages(stray, 'bpmn.lane')).toEqual(['泳道「客服」不在任何池裡（本課的規則：圖上有池時，每條泳道都畫在一個池裡）。']);
    // Lanes without any pool are fine (BPMN draws them in an implicit pool); no lanes at all, nothing to check.
    expect(messages(bpmn({ lanes: ['客服'], nodes: [['start', '始', '客服']] }), 'bpmn.lane')).toEqual([]);
    expect(messages(purchase().diagram, 'bpmn.lane')).toEqual([]);
    // A pool without lanes beside one with lanes (another company): its elements need no lane; an element outside every
    // pool still does.
    const partner = bpmn({ pools: [['網路商店', ['客服']], ['物流公司']], nodes: [['start', '始', '客服'], ['end', '完', '客服'], ['start', '收件', '物流公司'], ['end', '送達', '物流公司']],
      links: [['sequence', '始', '完'], ['sequence', '收件', '送達']] });
    expect(messages(partner, 'bpmn.lane')).toEqual([]);
    const outside = { ...partner, nodes: partner.nodes.map(n => n.name === '送達' ? { id: n.id, kind: n.kind, name: n.name } : n) };
    expect(messages(outside, 'bpmn.lane')).toEqual(['結束事件「送達」不在任何泳道裡（本課的規則：有泳道時，每個元素都在一條泳道裡）。']);
  });
  it('keeps sequence flows inside a pool and message flows between pools (BPMN\'s own rules)', () => {
    const d = purchase().diagram;
    const across = { ...d, edges: [...d.edges, { id: 'x1', kind: 'sequence', from: 'pn2', to: 'pn5' }] };
    expect(messages(across, 'bpmn.sequence-pool')).toEqual(['順序流「下訂單」 → 「收到訂單」跨了池：「下訂單」在池「顧客」、「收到訂單」在池「網路商店」。順序流只在一個池（參與者）裡，不同參與者之間用訊息流。']);
    const inside = { ...d, edges: [...d.edges, { id: 'x2', kind: 'message', from: 'pn2', to: 'pn3', label: '提醒' }] };
    expect(messages(inside, 'bpmn.message-flow')).toEqual(['訊息流「下訂單」 → 「收貨」在同一個池「顧客」裡：同一個參與者內部用順序流，訊息流只畫在不同的池之間。']);
    const none = bpmn({ nodes: [['task', 'a'], ['task', 'b']], links: [['message', 'a', 'b', '通知']] });
    expect(messages(none, 'bpmn.message-flow')).toEqual(['訊息流「a」 → 「b」的兩端都不在池裡：訊息流只畫在兩個池（參與者）之間。']);
  });
  it('tells two message flows between the same tasks apart by their message', () => {
    const d = purchase().diagram, twice = { ...d, edges: [...d.edges, { id: 'x3', kind: 'message', from: 'pn2', to: 'pn5', label: '付款' }] };
    expect(fails(twice, ['model.duplicate-edge'])).toEqual([]);
    const same = { ...d, edges: [...d.edges, { id: 'x4', kind: 'message', from: 'pn2', to: 'pn5', label: '訂單' }] };
    expect(messages(same, 'model.duplicate-edge')[0]).toContain('（訊息：訂單）');
  });
  it('writes pools, lanes and message flows in the text version', () => {
    const text = describeModel(order());
    expect(text.slice(0, 3)).toEqual(['池「網路商店」：裡面有泳道「業務」、泳道「倉庫」。',
      '泳道「業務」（在池「網路商店」內）：裡面有開始事件「收到訂單」、工作「確認庫存」、互斥閘道「庫存足夠？」、工作「通知缺貨」、工作「開立發票」、互斥閘道「處理完畢」、結束事件「訂單完成」。',
      '泳道「倉庫」（在池「網路商店」內）：裡面有工作「揀貨」、平行閘道「同時準備」、工作「包裝」、平行閘道「準備完成」、工作「寄出商品」。']);
    expect(text).toContain('互斥閘道「庫存足夠？」在條件「有庫存」成立時接到工作「揀貨」。');
    expect(describeModel(purchase().diagram).filter(l => l.includes('訊息'))).toHaveLength(2);
  });
});

describe('DFD: numbering, levels and the context diagram', () => {
  it('numbers the context diagram 0, level 1 1, 2, 3 and stores D1, D2', () => {
    expect(Object.fromEntries(dfdNumbers(context(), {}))).toEqual({ cn1: '0' });
    expect(dfdLevel(context())).toBe(0);
    expect(Object.fromEntries(dfdNumbers(level1(FIXED), ctx))).toEqual({ n1: '1', n2: '2', n3: '3', n4: 'D1' });
    expect(dfdLevel(level1(FIXED), ctx)).toBe(1);
    // Without its context a decomposition is numbered as a top diagram (level 1).
    expect(dfdLevel(level1(FIXED))).toBe(1);
  });
  it('numbers a level-2 diagram after the process it refines, and keeps a store\'s number from the level above', () => {
    const two = dfd({ refines: { diagram: 'L1', node: 'n2' }, nodes: [['process', '計算金額'], ['process', '送出請求'], ['store', '訂單檔'], ['store', '付款紀錄']] }, 'z');
    const c = { ...ctx, L1: level1(FIXED) };
    expect(Object.fromEntries(dfdNumbers(two, c))).toEqual({ zn1: '2.1', zn2: '2.2', zn3: 'D1', zn4: 'D2' });
    expect(dfdLevel(two, c)).toBe(2);
    expect(describeModel(two, new Map(), c)[0]).toBe('這張是處理 2「處理付款」的分解圖（第 2 層）。');
  });
  it('writes the level and the numbers in the text version', () => {
    expect(describeModel(context())[0]).toBe('這張是環境圖（第 0 層）：整個系統畫成一個處理，只畫它與外部實體之間的資料流。');
    const text = describeModel(level1(FIXED), new Map(), ctx);
    expect(text[0]).toBe('這張是處理 0「線上訂單系統」的分解圖（第 1 層）。');
    expect(text).toContain('處理 1「接收訂單」把「新訂單」寫入資料儲存 D1「訂單檔」。');
    expect(text).toContain('處理 3「安排出貨」從資料儲存 D1「訂單檔」讀取「已付款訂單」。');
    expect(text).toContain('外部實體「金流公司」送出「付款結果」給處理 2「處理付款」。');
  });
  it('draws the context diagram as one process and no store (DFD\'s own rule)', () => {
    expect(fails(context())).toEqual([]);
    const two = dfd({ view: 'context', nodes: [['process', '甲'], ['process', '乙'], ['store', '訂單檔'], ['external', '顧客']],
      links: [['flow', '顧客', '甲', '訂單'], ['flow', '甲', '乙', '資料'], ['flow', '乙', '顧客', '確認'], ['flow', '甲', '訂單檔', '紀錄']] });
    expect(messages(two, 'dfd.context')).toEqual(['環境圖（第 0 層）把整個系統畫成一個處理，這張圖有 2 個處理。', '環境圖（第 0 層）不畫資料儲存：資料儲存 D1「訂單檔」屬於系統內部，在第 1 層才畫。']);
    expect(messages({ ...two, view: undefined }, 'dfd.context')).toEqual([]);
  });
});

describe('DFD: flows, black holes and miracles', () => {
  it('keeps every rule on the reference, store-use included', () => {
    expect(fails(level1(FIXED), DFD_PROFILE.rules, ctx)).toEqual([]);
  });
  it('needs a process at one end of every flow, and a name on every flow', () => {
    expect(messages(level1(FIXED, { links: [...LEVEL1_LINKS, ['flow', '顧客', '訂單檔', '訂單']] }), 'dfd.process-end', ctx))
      .toEqual(['資料流「訂單」從外部實體「顧客」直接到資料儲存 D1「訂單檔」：資料流至少有一端是處理（資料要經過處理才能進出資料儲存；外部實體之間的往來不在系統裡，不畫）。']);
    expect(messages(level1(FIXED, { links: LEVEL1_LINKS.map(l => l[3] === '新訂單' ? l.slice(0, 3) as typeof l : l) }), 'dfd.flow-name', ctx))
      .toEqual(['處理 1「接收訂單」 → 資料儲存 D1「訂單檔」的資料流沒有寫出資料名稱（本課的規則：每條資料流都寫出資料名稱）。']);
  });
  it('finds black holes (only in, or nothing at all) and miracles (only out)', () => {
    const hole = level1(FIXED, { links: LEVEL1_LINKS.filter(l => l[1] !== '安排出貨') });
    expect(messages(hole, 'dfd.black-hole', ctx)).toEqual(['處理 3「安排出貨」只有流入、沒有流出（黑洞）：處理一定會產生輸出。']);
    const idle = level1(FIXED, { links: LEVEL1_LINKS.filter(l => l[1] !== '安排出貨' && l[2] !== '安排出貨') });
    expect(messages(idle, 'dfd.black-hole', ctx)).toEqual(['處理 3「安排出貨」沒有任何資料流：處理要有輸入也有輸出。']);
    expect(messages(idle, 'dfd.miracle', ctx)).toEqual([]);
    const miracle = level1(FIXED, { links: LEVEL1_LINKS.filter(l => l[2] !== '安排出貨') });
    expect(messages(miracle, 'dfd.miracle', ctx)).toEqual(['處理 3「安排出貨」只有流出、沒有流入（奇蹟）：處理的輸出要由輸入算出來。']);
  });
  it('turns on store-use where an exercise asks: every store written and read by processes', () => {
    const unread = level1With(FIXED, '訂單檔', '安排出貨', ['flow', '處理付款', '安排出貨', '已付款訂單']);
    expect(messages(unread, 'dfd.store-use', ctx)).toEqual(['資料儲存 D1「訂單檔」有寫入、沒有被讀取（本課的規則：每個資料儲存都有處理寫入、也有處理讀取）。']);
    expect(fails(unread, alwaysRules('dfd'), ctx)).toEqual([]);
  });
});

describe('DFD balancing (refines): missing, extra, renamed and reversed flows; local stores do not count', () => {
  const tail = '（本課的規則：分解圖邊界上的資料流與上一層逐條相同）。';
  it('compares the boundary flows of the refined process by data, direction and the element on the other end', () => {
    const b = dfdBalance(level1(FIXED), ctx)!;
    expect(b.process.name).toBe('線上訂單系統');
    expect([b.missing, b.extra]).toEqual([[], []]);
    expect(dfdBalance(level1('nowhere'), ctx)).toBeUndefined();
    expect(messages(level1('nowhere'), 'dfd.balance', ctx)).toEqual([]);
  });
  it('reports a missing flow (and marks the element it should join)', () => {
    const missing = level1With(FIXED, '安排出貨', '顧客');
    expect(messages(missing, 'dfd.balance', ctx)).toEqual([`上一層有處理 0「線上訂單系統」 → 「顧客」的「訂單確認」，這一層沒有${tail}`]);
    expect(ruleFailures(missing, ['dfd.balance'], ctx)[0].elements).toEqual(['n5']);
    expect(exampleViolations(dfdExamples()[2], exampleContext(dfdExamples())).map(f => f.rule)).toEqual(['dfd.balance']);
  });
  it('reports an extra flow to an outer element, but not a flow to a store only the decomposition draws', () => {
    const extra = level1(FIXED, { links: [...LEVEL1_LINKS, ['flow', '接收訂單', '顧客', '應付金額']] });
    expect(messages(extra, 'dfd.balance', ctx)).toEqual([`這一層多出子處理送給外部實體「顧客」的「應付金額」，上一層的處理 0「線上訂單系統」沒有這條資料流${tail}`]);
    const local = level1(FIXED, { nodes: [...LEVEL1_NODES, ['store', '付款紀錄']], links: [...LEVEL1_LINKS, ['flow', '處理付款', '付款紀錄', '付款狀態'], ['flow', '付款紀錄', '安排出貨', '付款狀態']] });
    expect(messages(local, 'dfd.balance', ctx)).toEqual([]);
    // A store the level above draws is on the boundary: its flows are compared too.
    const shared = dfd({ nodes: [['process', '系統'], ['store', '訂單檔'], ['external', '顧客']], links: [['flow', '顧客', '系統', '訂單'], ['flow', '系統', '訂單檔', '訂單']] }, 's');
    const child = dfd({ refines: { diagram: 'S', node: 'sn1' }, nodes: [['process', '收單'], ['store', '訂單檔'], ['external', '顧客']], links: [['flow', '顧客', '收單', '訂單']] });
    expect(messages(child, 'dfd.balance', { S: shared })).toEqual([`上一層有處理 1「系統」 → 「訂單檔」的「訂單」，這一層沒有${tail}`]);
  });
  it('reports a renamed flow and a reversed one as such', () => {
    const renamed = level1(FIXED, { links: LEVEL1_LINKS.map(l => l[3] === '出貨單' ? [l[0], l[1], l[2], '訂單確認'] as typeof l : l) });
    expect(messages(renamed, 'dfd.balance', ctx)).toEqual([`「物流公司」與處理 0「線上訂單系統」之間的資料名稱和上一層不同：上一層是「出貨單」，這一層是「訂單確認」${tail}`]);
    const reversed = level1With(FIXED, '金流公司', '處理付款', ['flow', '處理付款', '金流公司', '付款結果']);
    expect(messages(reversed, 'dfd.balance', ctx)).toEqual([`資料流「付款結果」的方向與上一層相反：上一層是「金流公司」 → 處理 0「線上訂單系統」的「付款結果」，這一層是外部實體「金流公司」收到子處理送出的「付款結果」${tail}`]);
  });
  it('allows no new external entity in a decomposition (DFD\'s own rule)', () => {
    const bank = level1(FIXED, { nodes: [...LEVEL1_NODES, ['external', '銀行']], links: [...LEVEL1_LINKS, ['flow', '處理付款', '銀行', '付款請求']] });
    expect(messages(bank, 'dfd.new-external', ctx)).toEqual(['外部實體「銀行」沒有出現在上一層的圖：分解圖只是把一個處理拆開，系統外部的對象不會因此變多。']);
  });
});

describe('path and no-path checks', () => {
  it('follows the notation\'s directed flows, through via and around avoid', () => {
    const d = order();
    expect(hasPath(d, BPMN_PROFILE, '收到訂單', '寄出商品')).toBe(true);
    expect(hasPath(d, BPMN_PROFILE, '寄出商品', '收到訂單')).toBe(false);
    expect(hasPath(d, BPMN_PROFILE, '收到訂單', '寄出商品', { via: '通知缺貨' })).toBe(false);
    expect(hasPath(d, BPMN_PROFILE, '收到訂單', '訂單完成', { avoid: '揀貨' })).toBe(true);
    expect(hasPath(d, BPMN_PROFILE, '同時準備', '寄出商品', { avoid: '準備完成' })).toBe(false);
    // A path from an element to itself needs a step (a loop).
    expect(hasPath(d, BPMN_PROFILE, '揀貨', '揀貨')).toBe(false);
    // Message flows are part of a path; DFD follows data flows.
    expect(hasPath(purchase().diagram, BPMN_PROFILE, '想買書', '訂單結案')).toBe(true);
    expect(hasPath(level1(FIXED), DFD_PROFILE, '顧客', '物流公司', { via: '訂單檔' })).toBe(true);
  });
  it('says what is wrong in the learner\'s own terms', () => {
    const d = orderWith('揀貨', '同時準備');
    expect(ask({ check: 'path', from: '收到訂單', to: '寄出商品' }, d)).toBe('從「收到訂單」走不到「寄出商品」。');
    expect(ask({ check: 'path', from: '收到訂單', to: '訂單完成', via: '揀貨' }, d)).toBe('從「收到訂單」到「訂單完成」沒有經過「揀貨」的路徑。');
    expect(ask({ check: 'path', from: '收到訂單', to: '退款' }, d)).toBe('要先畫出「退款」，才能檢查從「收到訂單」到「退款」的路徑。');
    expect(ask({ check: 'path', from: '收到訂單', to: '訂單完成', avoid: '確認庫存' }, order())).toBe('從「收到訂單」到「訂單完成」的每條路徑都經過「確認庫存」。');
    expect(ask({ check: 'no-path', from: '通知缺貨', to: '寄出商品' }, order())).toBeUndefined();
    expect(ask({ check: 'no-path', from: '收到訂單', to: '寄出商品' }, order())).toBe('從「收到訂單」走得到「寄出商品」，這張圖不應該有這條路徑。');
    expect(ask({ check: 'no-path', from: '同時準備', to: '寄出商品', avoid: '準備完成' }, orderWith('包裝', '準備完成', ['sequence', '包裝', '寄出商品'])))
      .toBe('從「同時準備」不經過「準備完成」也走得到「寄出商品」。');
  });
});

describe('the exercises: fixed diagrams, checks and typical mistakes', () => {
  it('checks the DFD exercise against its fixed context diagram', () => {
    const e = dfdExercise();
    expect(checkModel(e, e.solution).ok).toBe(true);
    expect(checkModel(e, e.starter).results.filter(r => !r.ok).map(r => r.id)).toEqual(['dfd.balance', 'order-to-shipping', 'reference']);
    for (const m of e.mistakes) expect(checkModel(e, m.diagram).failures.map(f => f.rule), m.why).toContain(m.rule);
    // Without the fixed diagram there is nothing to balance against.
    expect(checkModel({ ...e, fixed: undefined }, level1With(FIXED, '安排出貨', '顧客')).results.find(r => r.id === 'dfd.balance')!.ok).toBe(true);
  });
  it('lists the BPMN exercise\'s rules and checks before the check, with the BPMN reference line', () => {
    const list = checkList(bpmnExercise());
    expect(list.find(x => x.id === 'flow.pairing')).toMatchObject({ scope: 'lesson', label: '本課的規則：分歧與合併成對（同種閘道，平行分支全部收回）' });
    expect(list.find(x => x.id === 'flow.pairing')!.note).toMatch(/BPMN 不要求閘道成對/);
    expect(checkList(dfdExercise()).find(x => x.id === 'reference')!.label).toBe('與參考模型一致：該畫的每個元素與關係都畫了（種類、方向與資料名稱），每種關係的數量也相同');
    for (const m of bpmnExercise().mistakes) expect(checkModel(bpmnExercise(), m.diagram).failures.map(f => f.rule), m.why).toContain(m.rule);
  });
  it('words the exercise notice per notation, and keeps the use-case notice exactly as published', () => {
    expect(modelExerciseNotice(modelContent())).toBe(MODEL_EXERCISE_NOTICE);
    expect(modelExerciseNotice(undefined)).toBe('');
    expect(modelExerciseNotice(flowModelContent())).toContain('資料流要看方向，資料名稱依名稱比對；順序流與訊息流要看方向，條件與訊息依名稱比對。');
  });
});

describe('the validator\'s MD2 checks', () => {
  const content = () => flowModelContent();
  const withExample = (patch: Partial<ModelDiagram>, id = 'dfd-level1') =>
    modelContentProblems({ ...content(), diagrams: content().diagrams.map(x => x.id === id ? { ...x, diagram: { ...x.diagram, ...patch } } : x) });
  const withExercise = (patch: (e: ModelExercise) => ModelExercise, id = 'x-order-dfd') =>
    modelContentProblems({ ...content(), exercises: content().exercises.map(e => e.id === id ? patch(e) : e) });
  it('accepts the lesson content', () => {
    expect(modelContentProblems(content())).toEqual([]);
  });
  it('resolves refines to a process of another DFD, never itself and never in a loop', () => {
    expect(withExample({ refines: { diagram: 'nowhere', node: 'cn1' } })).toEqual(['diagram dfd-level1: refines nowhere, which is not a diagram it can refer to']);
    expect(withExample({ refines: { diagram: 'dfd-level1', node: 'ln1' } })).toEqual(['diagram dfd-level1: refines itself']);
    expect(withExample({ refines: { diagram: 'dfd-context', node: 'cn2' } })).toEqual(['diagram dfd-level1: refines dfd-context:cn2, which is not a process of a DFD']);
    expect(withExample({ refines: { diagram: 'bpmn-purchase', node: 'pn2' } })).toEqual(['diagram dfd-level1: refines bpmn-purchase:pn2, which is not a process of a DFD']);
    const loop = modelContentProblems({ ...content(), diagrams: content().diagrams.map(x =>
      x.id === 'dfd-context' ? { ...x, diagram: { ...x.diagram, view: undefined, refines: { diagram: 'dfd-level1', node: 'ln1' } } } : x) });
    expect(loop).toEqual(['diagram dfd-context: refines dfd-level1, which leads back to it', 'diagram dfd-level1: refines dfd-context, which leads back to it',
      'diagram dfd-unbalanced: refines dfd-context, whose levels above refine each other in a loop']);
  });
  it('keeps view and refines to DFDs (and, MD6, architecture diagrams), lanes in pools, and grid cells to use-case (and, MD3, class) diagrams', () => {
    expect(withExample({ view: 'context' }, 'bpmn-purchase')).toEqual(['diagram bpmn-purchase: only a DFD or an architecture diagram can be a context view']);
    expect(withExample({ refines: { diagram: 'dfd-context', node: 'cn1' } })).toEqual([]);
    expect(withExample({ refines: { diagram: 'dfd-context', node: 'cn1' } }, 'dfd-context')).toEqual(expect.arrayContaining(['diagram dfd-context: a context diagram is the top level and refines nothing']));
    expect(withExample({ refines: { diagram: 'dfd-context', node: 'cn1' } }, 'bpmn-purchase')).toEqual(['diagram bpmn-purchase: only a DFD refines a process of another diagram, and a C4 container diagram a system']);
    const shop = bpmn({ pools: SHOP, nodes: ORDER_NODES, links: ORDER_LINKS });
    const laneInLane = { ...shop, groups: shop.groups!.map(g => g.id === 'g3' ? { ...g, in: 'g2' } : g) };
    expect(modelContentProblems({ ...content(), diagrams: [...content().diagrams, { id: 'shop', title: 't', description: 'd', diagram: laneInLane }] }))
      .toContain('diagram shop: g3 is in g2, which is not a pool of the diagram');
    const poolInPool = { ...shop, groups: [...shop.groups!, { id: 'g9', kind: 'pool', name: '顧客', in: 'g1' }] };
    expect(modelContentProblems({ ...content(), diagrams: [...content().diagrams, { id: 'shop', title: 't', description: 'd', diagram: poolInPool }] }))
      .toContain('diagram shop: g9: a pool is not drawn inside another group');
    expect(modelContentProblems({ ...content(), diagrams: content().diagrams.map(x => x.id === 'bpmn-purchase' ? { ...x, at: { pn1: [0, 0] as const } } : x) }))
      .toEqual(['diagram bpmn-purchase: at gives grid cells, which only use-case and class diagrams have (MD2 diagrams are laid out by the engine)']);
  });
  it('checks an example\'s balance against the lesson\'s examples', () => {
    expect(modelContentProblems({ ...content(), diagrams: content().diagrams.map(x => x.id === 'dfd-unbalanced' ? { ...x, shows: [] } : x) }))
      .toEqual(['diagram dfd-unbalanced: breaks dfd.balance, which it does not say it shows']);
  });
  it('validates fixed diagrams and keeps every diagram of an exercise refining what the reference refines', () => {
    // The exercise's fixed diagrams without a non-null assertion: Tailwind scans tests/ too, and the property name
    // followed by an exclamation mark reads as an important utility class that would be added to the site's CSS.
    const shown = (e: ModelExercise) => e.fixed ?? [];
    expect(withExercise(e => ({ ...e, fixed: [...shown(e), ...shown(e)] }))).toEqual(expect.arrayContaining(['exercise x-order-dfd: needs fixed diagrams with distinct ids and titles']));
    expect(withExercise(e => ({ ...e, fixed: [1, 2, 3, 4].map(i => ({ ...shown(e)[0], id: `f${i}` })) }))).toEqual(expect.arrayContaining(['exercise x-order-dfd: shows more than 3 fixed diagrams']));
    expect(withExercise(e => ({ ...e, fixed: [{ ...shown(e)[0], diagram: { ...context(), edges: [] } }] })))
      .toEqual(expect.arrayContaining(['exercise x-order-dfd: fixed diagram order-context breaks dfd.black-hole']));
    expect(withExercise(e => ({ ...e, fixed: undefined }))).toEqual(expect.arrayContaining(['exercise x-order-dfd: the reference refines order-context, which is not a diagram it can refer to']));
    expect(withExercise(e => ({ ...e, starter: { ...e.starter, refines: undefined } }))).toEqual(['exercise x-order-dfd: the starting diagram does not refine the same diagram (or show the same view) as the reference']);
    expect(withExercise(e => ({ ...e, fixed: [{ ...shown(e)[0], diagram: order() }] })))
      .toEqual(expect.arrayContaining(['exercise x-order-dfd: fixed diagram order-context is a bpmn diagram, not dfd']));
    // Fixed ids share the lesson's id space.
    expect(withExercise(e => ({ ...e, fixed: [{ ...shown(e)[0], id: 'dfd-context' }], starter: { ...e.starter, refines: { diagram: 'dfd-context', node: 'cn1' } },
      solution: { ...e.solution, refines: { diagram: 'dfd-context', node: 'cn1' } }, alternatives: [], mistakes: [] }))).toContain('duplicate id dfd-context');
  });
  it('checks path assertions: terms, and a notation with flows', () => {
    const path = (c: ModelAssertion) => withExercise(e => ({ ...e, checks: [...e.checks, c] }), 'x-order-bpmn');
    expect(path({ id: 'p', label: 'p', check: 'path', from: '收到訂單', to: '退款' })).toContain('exercise x-order-bpmn: check p names 退款, which is not a term');
    expect(path({ id: 'p', label: 'p', check: 'path', from: '收到訂單', to: '寄出商品', via: '寄出商品' })).toContain('exercise x-order-bpmn: check p: via and avoid name an element other than both ends');
    const uc = modelContent().exercises[0];
    expect(modelContentProblems({ ...modelContent(), exercises: [{ ...uc, checks: [...uc.checks, { id: 'p', label: 'p', check: 'path', from: '讀者', to: '借書' }] }] }))
      .toContain(`exercise ${uc.id}: check p: the use-case notation has no flows to follow`);
  });
});

describe('the layered layout', () => {
  const overlap = (a: { x: number; y: number; width: number; height: number }, b: typeof a) => a.x < b.x + b.width && b.x < a.x + a.width && a.y < b.y + b.height && b.y < a.y + a.height;
  const json = (l: FlowLayout) => JSON.stringify({ ...l, nodes: [...l.nodes] });
  const all = [order(), purchase().diagram, unpaired().diagram, context(), level1(FIXED), bpmnExercise().starter];
  it('is deterministic: the same diagram, the same drawing', () => {
    for (const d of all) expect(json(layoutFlow(d))).toBe(json(layoutFlow(JSON.parse(JSON.stringify(d)))));
  });
  it('never overlaps two shapes, keeps elements inside their lane, lanes inside their pool, and fits the drawing', () => {
    for (const d of all) {
      const l = layoutFlow(d), boxes = [...l.nodes.values()];
      for (let i = 0; i < boxes.length; i++) for (let j = i + 1; j < boxes.length; j++) expect(overlap(boxes[i], boxes[j]), `${boxes[i].id} ${boxes[j].id}`).toBe(false);
      for (const n of d.nodes) {
        const s = l.nodes.get(n.id)!, band = l.bands.find(b => b.id === (n.in ?? 'free'))!;
        expect(s.y >= band.y && s.y + s.height <= band.y + band.height, `${n.name} in its band`).toBe(true);
        expect(s.x + s.width <= l.width && s.y + s.height <= l.height).toBe(true);
      }
      for (const p of l.pools) for (const b of l.bands.filter(x => x.group?.in === p.id)) expect(b.y >= p.y && b.y + b.height <= p.y + p.height, b.id).toBe(true);
      for (let i = 1; i < l.bands.length; i++) expect(l.bands[i].y).toBeGreaterThanOrEqual(l.bands[i - 1].y + l.bands[i - 1].height);
    }
  });
  it('draws flows left to right from shape edge to shape edge, and back edges over the top', () => {
    const l = layoutFlow(order());
    for (const e of l.edges) {
      const a = l.nodes.get(e.edge.from)!, b = l.nodes.get(e.edge.to)!, [p0] = e.points, pn = e.points.at(-1)!;
      expect(e.back).toBe(false);
      expect(p0.x).toBeCloseTo(a.sx + a.sw);
      expect(pn.x).toBeCloseTo(b.sx);
      expect(b.x).toBeGreaterThan(a.x);
    }
    const loop = layoutFlow(flow([S('始'), X('入'), T('做'), X('判'), E('完')], [['始', '入'], ['入', '做'], ['做', '判'], ['判', '完', '完成'], ['判', '入', '重做']]));
    const back = loop.edges.find(e => e.back)!;
    expect(back.edge.id).toBe('e5');
    expect(Math.min(...back.points.map(p => p.y))).toBeLessThan(Math.min(loop.nodes.get('n2')!.sy, loop.nodes.get('n4')!.sy));
  });
  it('spreads parallel flows between two boxes apart', () => {
    const d = level1(FIXED), l = layoutFlow(d);
    const pay = l.edges.filter(e => ['e4', 'e5'].includes(e.edge.id));
    expect(new Set(pay.map(e => e.points[0].y)).size).toBe(2);
  });
  it('never puts a label on another label, a shape or a lane\'s border, even where a forward flow and a return flow share a gap', () => {
    // An external entity that both sends to a process and receives from a later one: its return flow is drawn right to
    // left and enters the same gap as the forward flow beside it. Placed in model order, the return flow's label used to
    // take the only free place of the forward flow's short line.
    const desk = dfd({
      nodes: [['process', '處理預約'], ['process', '登記借還'], ['process', '產生逾期清單'], ['store', '預約檔'], ['store', '借閱檔'], ['external', '讀者'], ['external', '校務系統'], ['external', '館員']],
      links: [['flow', '讀者', '處理預約', '預約申請'], ['flow', '處理預約', '校務系統', '資格查詢'], ['flow', '校務系統', '處理預約', '在學資格'],
        ['flow', '處理預約', '預約檔', '預約紀錄'], ['flow', '館員', '登記借還', '借還書紀錄'], ['flow', '預約檔', '登記借還', '預約紀錄'],
        ['flow', '登記借還', '借閱檔', '借閱紀錄'], ['flow', '登記借還', '讀者', '到書通知'], ['flow', '借閱檔', '產生逾期清單', '借閱紀錄'],
        ['flow', '產生逾期清單', '館員', '逾期清單']],
    });
    // A loop in the upper of two lanes: its channel runs just under the lane's top line, so its label goes below the channel.
    const resubmit = bpmn({
      pools: [['書店', ['學生', '客服']]],
      nodes: [['start', '提出退貨', '學生'], ['xor', '開始上傳', '學生'], ['task', '上傳文件', '學生'], ['task', '檢查文件', '客服'], ['xor', '資料齊全？', '客服'], ['task', '審核退貨', '客服'], ['end', '進入審核', '客服']],
      links: [['sequence', '提出退貨', '開始上傳'], ['sequence', '開始上傳', '上傳文件'], ['sequence', '上傳文件', '檢查文件'], ['sequence', '檢查文件', '資料齊全？'],
        ['sequence', '資料齊全？', '審核退貨', '齊全'], ['sequence', '資料齊全？', '開始上傳', '缺少文件'], ['sequence', '審核退貨', '進入審核']],
    });
    expect(fails(resubmit)).toEqual([]);
    for (const d of [...all, desk, resubmit]) {
      const l = layoutFlow(d);
      const labels = l.edges.filter(e => e.edge.label?.trim()).map(e => ({ id: e.edge.id, x: e.label.x - (textWidth(e.edge.label!) + 4) / 2, y: e.label.y - 12, width: textWidth(e.edge.label!) + 4, height: 15 }));
      const borders = l.bands.filter(b => b.group).flatMap(b => [b.y, b.y + b.height].map(y => ({ id: b.id, x: b.x, y: y - 1, width: b.width, height: 2 })));
      for (let i = 0; i < labels.length; i++) {
        for (let j = i + 1; j < labels.length; j++) expect(overlap(labels[i], labels[j]), `${labels[i].id} ${labels[j].id}`).toBe(false);
        for (const s of l.nodes.values()) expect(overlap(labels[i], { x: s.sx, y: s.sy, width: s.sw, height: s.sh }), `${labels[i].id} on ${s.id}`).toBe(false);
        for (const b of borders) expect(overlap(labels[i], b), `${labels[i].id} on the border of ${b.id}`).toBe(false);
      }
    }
  });
});
