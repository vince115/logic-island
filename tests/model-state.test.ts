import { describe, expect, it } from 'vitest';
import { textWidth } from '@/lib/diagram/geometry';
import { assertionMessage, fromReference } from '@/lib/model/assert';
import { machine } from '@/lib/model/build';
import { checkList, checkModel, itemLabel, referenceItem } from '@/lib/model/check';
import { layoutFlow } from '@/lib/model/flow-layout';
import { STATE_PROFILE } from '@/lib/model/profiles-behavior';
import { alwaysRules, optionalRules, ruleDef, ruleFailures, ruleLabel } from '@/lib/model/rules';
import { eventsOf, guardsUsed, lineText, playMachine, runMachine, startState, stateTable, stepMachine, stepText, transitionText } from '@/lib/model/state';
import { eventsText } from '@/lib/model/state-assert';
import { describeModel } from '@/lib/model/text';
import { MODEL_LIMITS, type ModelAssertion, type ModelDiagram, type ModelEvent, type ModelExercise } from '@/lib/model/types';
import { modelContentProblems } from '@/lib/model/validate';
import { EVENTS, IGNORES, order, stateContent, stateExercise, STATES, TRANSITIONS, withTransition } from './support/state-fixture';

/*
 * MD5 (docs/curriculum/SA0_MODEL_DIAGRAM_CAPABILITY.md §5.2, §5.6.1–§5.6.3, §7, "MD5 實作紀錄"): UML state machines.
 * Sequences of events worked out by hand (taken, ignored, refused at which event, ambiguous), the state table, every
 * rule and whose it is, the run check (hidden ones too), the validator, the text version and the drawing's layout.
 * Activity diagrams are tests/model-activity.test.ts; the editor and the player tests/model-state-dom.test.tsx.
 */

const id = (d: ModelDiagram, name: string) => d.nodes.find(n => n.name === name)!.id;
const E = (...list: (string | [string, ...string[]])[]): ModelEvent[] => list.map(x => typeof x === 'string' ? { event: x } : { event: x[0], holds: x.slice(1) });
const messages = (d: ModelDiagram, rule: string) => ruleFailures(d, [rule]).map(f => f.message);
const broken = (d: ModelDiagram) => [...new Set(ruleFailures(d, alwaysRules('state')).map(f => f.rule))];
type Bare = ModelAssertion extends infer A ? A extends ModelAssertion ? Omit<A, 'id' | 'label'> : never : never;
const ask = (a: Bare, d: ModelDiagram = order()) => assertionMessage({ id: 'T', label: 't', ...a } as ModelAssertion, d);
/** States 甲, 乙, 丙 after an initial pseudostate, with these transitions. */
const plain = (...transitions: [string, string, string?][]) => machine({ nodes: [['initial', '始'], ['state', '甲'], ['state', '乙'], ['state', '丙'], ['final', '終']], transitions: [['始', '甲'], ...transitions] });

describe('a transition as it is written', () => {
  it('has an event, a guard in brackets and an action after a slash, whichever there are', () => {
    expect(TRANSITIONS.map(([, , t]) => t ?? '')).toEqual(order().edges.map(transitionText));
    expect(order().edges[3]).toEqual({ id: 'e4', kind: 'transition', from: id(order(), '待付款'), to: id(order(), '已付款'), label: '付款', guard: '金額正確', action: '寄出收據' });
    expect(transitionText({})).toBe('');
    expect(transitionText({ guard: 'x' })).toBe('[x]');
    expect(transitionText({ label: ' 付款 ', action: '記帳' })).toBe('付款 / 記帳');
    // An activity flow's guard is in brackets; every other notation's label is as it is.
    expect(lineText({ notation: 'activity' }, { id: 'e', kind: 'flow', from: 'a', to: 'b', label: '足夠' })).toBe('[足夠]');
    expect(lineText({ notation: 'bpmn' }, { id: 'e', kind: 'sequence', from: 'a', to: 'b', label: '足夠' })).toBe('足夠');
    expect(lineText({ notation: 'activity' }, { id: 'e', kind: 'flow', from: 'a', to: 'b' })).toBe('');
  });
  it('is refused by the builder when it is not one', () => {
    expect(() => plain(['甲', '乙', '付款 [金額'])).toThrow('not a transition: 付款 [金額');
  });
});

describe('running a state machine', () => {
  const ends = (...list: Parameters<typeof E>) => { const r = runMachine(order(), E(...list)); return [r.at?.name, r.refused]; };
  it('starts where the initial pseudostate leads, and takes each event', () => {
    expect(startState(order())!.name).toBe('購物中');
    expect(ends()).toEqual(['購物中', undefined]);
    expect(ends('加入商品', '加入商品')).toEqual(['購物中', undefined]);
    expect(ends('加入商品', ['結帳', '有商品'], ['付款', '金額正確'], '出貨', '送達')).toEqual(['結案', undefined]);
    expect(ends(['結帳', '有商品'], '加入商品', ['結帳', '有商品'], '取消訂單')).toEqual(['取消', undefined]);
  });
  it('a guard must hold when the event arrives, whatever held before; another guard does not help', () => {
    expect(ends('結帳')).toEqual(['購物中', 1]);
    expect(ends(['結帳', '有商品'], '付款')).toEqual(['待付款', 2]);
    expect(ends(['結帳', '有商品'], ['付款', '有商品'])).toEqual(['待付款', 2]);
    expect(ends(['結帳', '金額正確', '有商品'])).toEqual(['待付款', undefined]);
  });
  it('an event the state ignores changes nothing; one it says nothing about is refused', () => {
    expect(ends('出貨', '送達', '付款')).toEqual(['購物中', undefined]);
    const silent = order({ ignores: IGNORES.slice(1) });
    expect(runMachine(silent, E('加入商品', '付款', '加入商品'))).toMatchObject({ refused: 2, at: { name: '購物中' }, steps: [{ outcome: { kind: 'taken' } }, { outcome: { kind: 'none', edges: [] } }] });
    expect(runMachine(silent, E('沒聽過的事'))).toMatchObject({ refused: 1, steps: [{ outcome: { kind: 'none' } }] });
  });
  it('a final state takes no more events', () => {
    const done = ['加入商品', ['結帳', '有商品'], '取消訂單'] as Parameters<typeof E>;
    expect(ends(...done, '加入商品')).toEqual(['取消', 4]);
    expect(runMachine(order(), E(...done, '加入商品')).steps.at(-1)!.outcome).toEqual({ kind: 'ended', edges: [] });
  });
  it('stops where two transitions may be taken: UML does not say which', () => {
    const both = plain(['甲', '乙', '走 [a]'], ['甲', '丙', '走 [b]']);
    expect(runMachine(both, E(['走', 'a']))).toMatchObject({ at: { name: '乙' } });
    expect(runMachine(both, E(['走', 'b']))).toMatchObject({ at: { name: '丙' } });
    expect(runMachine(both, E('走'))).toMatchObject({ refused: 1, steps: [{ outcome: { kind: 'guarded' } }] });
    const ambiguous = runMachine(both, E(['走', 'a', 'b']));
    expect(ambiguous).toMatchObject({ refused: 1, at: { name: '甲' }, steps: [{ outcome: { kind: 'ambiguous' } }] });
    expect(ambiguous.steps[0].outcome).toMatchObject({ edges: [{ id: 'e2' }, { id: 'e3' }] });
  });
  it('does not run without a start', () => {
    const lost = order({ nodes: STATES.slice(1), transitions: TRANSITIONS.slice(1) });
    expect(startState(lost)).toBeUndefined();
    expect(runMachine(lost, E('加入商品'))).toEqual({ steps: [] });
    // An initial pseudostate that leads nowhere, or only to itself, does not start it either.
    expect(startState(machine({ nodes: [['initial', '始'], ['state', '甲']], transitions: [['始', '始']] }))).toBeUndefined();
    expect(startState(machine({ nodes: [['initial', '始'], ['state', '甲']], transitions: [['始', '始'], ['始', '甲']] }))!.name).toBe('甲');
    expect(startState(order({ transitions: TRANSITIONS.slice(1) }))).toBeUndefined();
  });
  it('compares events and guards as the checks compare names: any width, any case', () => {
    const d = plain(['甲', '乙', 'PAY [ok]']);
    expect(stepMachine(d, id(d, '甲'), { event: 'ｐａｙ', holds: ['OK'] })).toMatchObject({ kind: 'taken' });
  });
  it('the reader\'s own events go on after one that is refused', () => {
    const r = playMachine(order({ ignores: [] }), E('付款', '加入商品', ['結帳', '有商品'], '付款', ['付款', '金額正確']));
    expect(r.at!.name).toBe('已付款');
    expect(r.refused).toBeUndefined();
    expect(r.steps.map(stepText)).toEqual(['在「購物中」收到「付款」：被拒絕，沒有轉移在等這個事件，留在原來的狀態。', '在「購物中」收到「加入商品」：留在原來的狀態，並執行「重算總額」。',
      '在「購物中」收到「結帳」（「有商品」成立）：換到「待付款」。', '在「待付款」收到「付款」：被拒絕，有轉移在等這個事件，但守衛不成立，留在原來的狀態。', '在「待付款」收到「付款」（「金額正確」成立）：換到「已付款」，並執行「寄出收據」。']);
    expect(playMachine(order(), E('出貨')).steps.map(stepText)).toEqual(['在「購物中」收到「出貨」：圖上寫明這個狀態忽略它，留在原來的狀態。']);
    expect(playMachine(order(), E(['結帳', '有商品'], '取消訂單', '出貨')).steps.slice(-1).map(stepText)).toEqual(['在「取消」收到「出貨」：被拒絕，已經到了結束狀態，留在原來的狀態。']);
    expect(playMachine(plain(['甲', '乙', '走'], ['甲', '丙', '走']), E('走')).steps.map(stepText)).toEqual(['在「甲」收到「走」：被拒絕，有 2 條轉移都可以走，無法決定走哪一條，留在原來的狀態。']);
  });
});

describe('the state table', () => {
  it('has a row per state and a column per event, the declared ones first', () => {
    const t = stateTable(order());
    expect(t.events).toEqual(EVENTS);
    expect(t.rows.map(r => r.state.name)).toEqual(['購物中', '待付款', '已付款', '已出貨']);
    expect(t.rows[0].cells[0]).toMatchObject({ transitions: [{ to: '購物中', edge: { action: '重算總額' } }], ignored: false });
    expect(t.rows[1].cells.map(c => c.ignored ? '忽略' : c.transitions.map(x => x.to).join())).toEqual(['購物中', '忽略', '已付款', '忽略', '忽略', '取消']);
    // Not declared: the events of the transitions, in their order; the initial transition has none.
    expect(eventsOf(order({ events: undefined }))).toEqual(['加入商品', '結帳', '付款', '取消訂單', '出貨', '送達']);
    expect(eventsOf(order({ events: ['送達', '遺失'] }))).toEqual(['送達', '遺失', '加入商品', '結帳', '付款', '取消訂單', '出貨']);
    expect(guardsUsed(order())).toEqual(['有商品', '金額正確']);
  });
  it('shows every transition of a cell', () => {
    const t = stateTable(plain(['甲', '乙', '走 [a]'], ['甲', '丙', '走 [b]'], ['乙', '甲', '回']));
    expect(t.rows.map(r => r.cells.map(c => c.transitions.map(x => `${x.edge.guard ?? ''}→${x.to}`).join()))).toEqual([['a→乙,b→丙', ''], ['', '→甲'], ['', '']]);
  });
});

describe('the rules', () => {
  it('say whose each one is; a lesson rule says so in its label, its messages and what UML itself allows', () => {
    expect(alwaysRules('state')).toEqual(['model.ends', 'model.duplicate', 'state.initial', 'state.unreachable', 'state.event', 'state.nondeterministic']);
    expect(optionalRules('state')).toEqual(['state.dead-end', 'state.unhandled']);
    expect(STATE_PROFILE.rules.filter(r => ruleDef(r)!.scope === 'standard')).toEqual(['model.ends', 'model.duplicate', 'state.initial']);
    for (const r of STATE_PROFILE.rules) {
      const def = ruleDef(r)!;
      expect(ruleLabel('state', r)).toBe(`${def.scope === 'lesson' ? '本課的規則' : 'UML 的規定'}：${def.label}`);
      if (def.scope === 'lesson') expect(def.note, r).toMatch(/^UML/); else expect(def.note).toBeUndefined();
    }
    const wrong = [plain(['乙', '甲', '走']), machine({ nodes: [['state', '甲']] }), plain(['甲', '乙']), plain(['甲', '乙', '走'], ['甲', '丙', '走'], ['乙', '丙', '走'])];
    for (const d of wrong) for (const f of ruleFailures(d, STATE_PROFILE.rules)) if (ruleDef(f.rule)!.scope === 'lesson') expect(f.message).toContain('本課的規則');
  });
  it('a whole machine keeps them all', () => {
    expect(ruleFailures(order(), STATE_PROFILE.rules)).toEqual([]);
    expect(broken(machine({ nodes: [] }))).toEqual([]);
  });
  it('model.ends: the initial pseudostate leads to a state; nothing enters it or leaves a final state', () => {
    const at = (a: string, b: string) => messages(plain([a, b, '走']), 'model.ends');
    expect(at('甲', '甲')).toEqual([]);
    expect(at('甲', '終')).toEqual([]);
    expect(at('甲', '始')).toEqual(['轉移只能連接起始點到狀態，狀態到狀態（可以是自己）或結束狀態（起始點沒有流入、結束狀態沒有流出）：「甲」是狀態、「始」是起始點。']);
    expect(at('終', '甲')[0]).toContain('「終」是結束狀態、「甲」是狀態');
    expect(messages(machine({ nodes: [['initial', '始'], ['final', '終']], transitions: [['始', '終']] }), 'model.ends')).toHaveLength(1);
  });
  it('state.initial: one start, one transition from it, waiting for nothing (an action is allowed)', () => {
    expect(messages(machine({ nodes: [['initial', '始'], ['initial', '起'], ['state', '甲']], transitions: [['始', '甲'], ['起', '甲']] }), 'state.initial')).toEqual(['圖上有 2 個起始點：一個狀態機只從一個地方開始。']);
    expect(messages(plain(['始', '乙']), 'state.initial')).toEqual(['起始點「始」有 2 條轉移離開它：只能有一條，指出一開始在哪個狀態。']);
    expect(messages(withTransition(1, ['開始', '購物中', '登入 [是會員]']), 'state.initial')).toEqual(['離開起始點「開始」的轉移寫了「登入 [是會員]」：狀態機一開始就走這條轉移，不等任何事件，也不看守衛。']);
    expect(messages(withTransition(1, ['開始', '購物中', '[是會員]']), 'state.initial')).toHaveLength(1);
    expect(messages(withTransition(1, ['開始', '購物中', '/ 清空購物車']), 'state.initial')).toEqual([]);
  });
  it('state.unreachable: there is a start, and every state is reached from it', () => {
    expect(messages(machine({ nodes: [['state', '甲']] }), 'state.unreachable')).toEqual(['圖上還沒有起始點，看不出一開始在哪個狀態（本課的規則：有起始點，而且從它走得到每個狀態）。']);
    // 丙 only leads back to what is reached; 乙 and 丙 reach each other, but nothing reaches them.
    expect(ruleFailures(plain(['甲', '終', '走'], ['乙', '丙', '走'], ['丙', '乙', '走'], ['丙', '甲', '走']), ['state.unreachable']).map(f => [f.elements, f.message])).toEqual([
      [['n3'], '從起始點走不到狀態「乙」（本課的規則：從起始點走得到每個狀態）。'], [['n4'], '從起始點走不到狀態「丙」（本課的規則：從起始點走得到每個狀態）。']]);
    expect(messages(plain(['甲', '乙', '走'], ['乙', '丙', '走']), 'state.unreachable')).toEqual(['從起始點走不到結束狀態「終」（本課的規則：從起始點走得到每個狀態）。']);
  });
  it('state.event: a transition out of a state says what makes it happen', () => {
    expect(ruleFailures(plain(['甲', '乙'], ['甲', '丙', '[餘額足夠] / 扣款'], ['乙', '丙', '走']), ['state.event']).map(f => [f.elements, f.message])).toEqual([
      [['e2'], '轉移「甲」 → 「乙」沒有寫事件，看不出什麼時候發生（本課的規則：離開狀態的每條轉移都寫出事件）。'], [['e3'], '轉移「甲」 → 「丙」沒有寫事件，看不出什麼時候發生（本課的規則：離開狀態的每條轉移都寫出事件）。']]);
    expect(messages(order(), 'state.event')).toEqual([]);
  });
  it('state.nondeterministic: one event in one state never has two ways out', () => {
    const said = (...t: [string, string, string?][]) => messages(plain(...t), 'state.nondeterministic');
    expect(said(['甲', '乙', '走 [a]'], ['甲', '丙', '走 [b]'])).toEqual([]);
    expect(said(['甲', '乙', '走'], ['乙', '丙', '走'])).toEqual([]);
    expect(said(['甲', '乙', '走'], ['甲', '丙', '走'])).toEqual(['在「甲」收到「走」，有 2 條轉移可以走，其中 2 條沒有寫守衛，無法決定走哪一條（本課的規則：同一個狀態、同一個事件，最多只有一條轉移可以走）。']);
    expect(said(['甲', '乙', '走 [a]'], ['甲', '丙', '走'])).toEqual(['在「甲」收到「走」，有 2 條轉移可以走，其中 1 條沒有寫守衛，無法決定走哪一條（本課的規則：同一個狀態、同一個事件，最多只有一條轉移可以走）。']);
    expect(said(['甲', '乙', '走 [A]'], ['甲', '丙', '走 [a]'])).toEqual(['在「甲」收到「走」，有 2 條轉移可以走，守衛卻相同，無法決定走哪一條（本課的規則：同一個狀態、同一個事件，最多只有一條轉移可以走）。']);
    // The same transition drawn twice is one of these.
    expect(ruleFailures(plain(['甲', '乙', '走'], ['甲', '乙', '走']), ['state.nondeterministic'])).toMatchObject([{ elements: ['e2', 'e3'] }]);
  });
  it('state.dead-end: every state leads to another', () => {
    expect(messages(plain(['甲', '乙', '走'], ['甲', '丙', '跑'], ['乙', '乙', '走'], ['丙', '終', '走']), 'state.dead-end')).toEqual(['狀態「乙」沒有任何轉移通往別的狀態，進去之後就出不來了（本課的規則：每個狀態都離得開，真的結束就畫成結束狀態）。']);
  });
  it('state.unhandled: every state says what it does with every event, once', () => {
    expect(messages(order({ ignores: IGNORES.slice(2) }), 'state.unhandled')).toEqual([
      '在「購物中」收到「付款」、「出貨」、「送達」、「取消訂單」，圖上沒有說該怎麼辦（本課的規則：每個狀態對每個事件都有轉移，或列為忽略）。',
      '在「待付款」收到「結帳」、「出貨」、「送達」，圖上沒有說該怎麼辦（本課的規則：每個狀態對每個事件都有轉移，或列為忽略）。']);
    expect(messages(order({ ignores: [...IGNORES, ['購物中', ['結帳']]] }), 'state.unhandled')).toEqual(['「購物中」對「結帳」有轉移，又列為忽略（本課的規則：每個狀態對每個事件都有轉移，或列為忽略，不能兩者都有）。']);
    // A guarded transition handles its event (that the guard may fail is what a run check is for).
    expect(messages(plain(['甲', '乙', '走 [a]'], ['乙', '甲', '走'], ['丙', '甲', '走']), 'state.unhandled')).toEqual([]);
  });
});

describe('the checks on a state machine', () => {
  it('run: where the events lead, in the learner\'s own terms', () => {
    expect(ask({ check: 'run', events: E('加入商品', ['結帳', '有商品'], ['付款', '金額正確']), ends: '已付款' })).toBeUndefined();
    expect(ask({ check: 'run', events: E('加入商品', ['結帳', '有商品']), ends: '已付款' })).toBe('依序收到「加入商品」 → 「結帳」（「有商品」成立）之後停在「待付款」，應該停在「已付款」。');
    expect(ask({ check: 'run', events: E('結帳', '出貨'), ends: '已出貨' })).toBe('依序收到「結帳」 → 「出貨」，第 1 個事件「結帳」在「購物中」被拒絕：有轉移在等這個事件，但守衛不成立。');
    expect(ask({ check: 'run', events: E(['結帳', '有商品'], '取消訂單', '出貨'), ends: '已出貨' })).toBe('依序收到「結帳」（「有商品」成立） → 「取消訂單」 → 「出貨」，第 3 個事件「出貨」在「取消」被拒絕：已經到了結束狀態。');
    expect(ask({ check: 'run', events: E('走'), ends: '乙' }, plain(['甲', '丙', '跑']))).toBe('依序收到「走」，第 1 個事件「走」在「甲」被拒絕：沒有轉移在等這個事件。');
    expect(ask({ check: 'run', events: E('走'), ends: '乙' }, machine({ nodes: [['state', '甲']] }))).toBe('圖上還沒有起始點指出一開始在哪個狀態，還不能執行事件。');
  });
  it('run: an event that must be refused', () => {
    expect(ask({ check: 'run', events: E(['結帳', '有商品'], '付款'), refuses: 2 })).toBeUndefined();
    expect(ask({ check: 'run', events: E(['結帳', '有商品'], ['付款', '金額正確']), refuses: 2 })).toBe('依序收到「結帳」（「有商品」成立） → 「付款」（「金額正確」成立），第 2 個事件「付款」應該被拒絕，你的圖卻接受了它。');
    // Ignoring an event is not refusing it.
    expect(ask({ check: 'run', events: E('出貨'), refuses: 1 })).toContain('你的圖卻接受了它');
    expect(ask({ check: 'run', events: E('結帳', '付款'), refuses: 2 })).toBe('依序收到「結帳」 → 「付款」，第 1 個事件「結帳」在「購物中」就被拒絕了（有轉移在等這個事件，但守衛不成立），應該到第 2 個「付款」才被拒絕。');
    // What comes after the refused event does not matter.
    expect(ask({ check: 'run', events: E('結帳', '付款'), refuses: 1 })).toBeUndefined();
  });
  it('run: an ambiguous event is neither taken nor refused', () => {
    const both = plain(['甲', '乙', '走'], ['甲', '丙', '走']);
    for (const a of [{ ends: '乙' }, { ends: '甲' }, { refuses: 1 }]) expect(ask({ check: 'run', events: E('走'), ...a }, both)).toBe('依序收到「走」，到第 1 個事件時在「甲」：有 2 條轉移都可以走，無法決定走哪一條。');
  });
  it('run: a hidden sequence only says that one failed', () => {
    const said = ask({ check: 'run', events: E('結帳'), ends: '待付款', hidden: true })!;
    expect(said).toBe('有一組沒有公開的事件序列，執行的結果和題目的要求不同：對照題目，再檢查每個狀態收到每個事件時會怎樣。');
    expect(ask({ check: 'run', events: E('加入商品'), ends: '購物中', hidden: true })).toBeUndefined();
  });
  it('says events with the guards that hold', () => {
    expect(eventsText(E('a', ['b', 'x', 'y']))).toBe('「a」 → 「b」（「x」、「y」成立）');
  });
  it('edge: the event, the guard and the action of a transition', () => {
    const pay = { check: 'edge', kind: 'transition', from: '待付款', to: '已付款', edgeLabel: '付款' } as const;
    expect(ask({ ...pay, guard: '金額正確', action: '寄出收據' })).toBeUndefined();
    expect(ask({ ...pay, guard: '金額正確' }, withTransition(4, ['待付款', '已付款', '付款']))).toBe('從「待付款」到「已付款」、事件是「付款」的轉移還沒有寫出守衛。');
    expect(ask({ ...pay, guard: '金額正確' }, withTransition(4, ['待付款', '已付款', '付款 [有商品]']))).toBe('從「待付款」到「已付款」、事件是「付款」的轉移的守衛不對（你寫的是「有商品」）。');
    expect(ask({ ...pay, guard: '金額正確', action: '寄出收據' }, withTransition(4, ['待付款', '已付款', '付款 [金額正確]']))).toBe('從「待付款」到「已付款」、事件是「付款」的轉移還沒有寫出動作。');
    expect(ask({ ...pay, guard: '', action: '' })).toBe('從「待付款」到「已付款」、事件是「付款」的轉移不需要寫守衛（你寫的是「金額正確」）。');
    expect(ask({ ...pay, edgeLabel: '送達' })).toBe('「待付款」 轉移 「已付款」 的事件不對。');
    // One of several transitions with the same event will do; the nearest one is told.
    const two = plain(['甲', '乙', '走 [a] / x'], ['甲', '乙', '走 [b] / y']);
    const go = { check: 'edge', kind: 'transition', from: '甲', to: '乙', edgeLabel: '走' } as const;
    expect(ask({ ...go, guard: 'b', action: 'y' }, two)).toBeUndefined();
    expect(ask({ ...go, guard: 'b', action: 'x' }, two)).toBe('從「甲」到「乙」、事件是「走」的轉移的動作不對（你寫的是「y」）。');
    // Without an event: the message does not say one.
    expect(ask({ check: 'edge', kind: 'transition', from: '始', to: '甲', action: '' }, machine({ nodes: [['initial', '始'], ['state', '甲']], transitions: [['始', '甲', '/ 清空']] }))).toBe('從「始」到「甲」的轉移不需要寫動作（你寫的是「清空」）。');
  });
  it('fromReference asks for each transition with its guard and action, told apart by event and guard', () => {
    const checks = fromReference(plain(['甲', '乙', '走 [a] / x'], ['甲', '乙', '走 [b]'], ['乙', '乙', '停']));
    expect(checks.filter(c => c.check === 'edge')).toEqual([
      expect.objectContaining({ id: 'ref:edge:transition:始>甲', guard: '', action: '' }), expect.objectContaining({ id: 'ref:edge:transition:甲>乙:走 [a]', edgeLabel: '走', guard: 'a', action: 'x' }),
      expect.objectContaining({ id: 'ref:edge:transition:甲>乙:走 [b]', guard: 'b', action: '' }), expect.objectContaining({ id: 'ref:edge:transition:乙>乙:停' })]);
    expect(checks.at(-1)).toMatchObject({ check: 'count', kind: 'transition', min: 4, max: 4 });
    expect(fromReference(order()).map(c => assertionMessage(c, order())).filter(Boolean)).toEqual([]);
    expect(referenceItem('state').label).toBe('與參考模型一致：該畫的每個元素與轉移都畫了（種類、方向、事件、守衛與動作），每種轉移的數量也相同');
  });
  it('an exercise passes with its reference; its starting diagram and its mistakes do not', () => {
    const e = stateExercise();
    expect(checkModel(e, e.solution)).toMatchObject({ ok: true, failures: [] });
    expect(checkModel(e, e.starter).ok).toBe(false);
    for (const m of e.mistakes) expect(checkModel(e, m.diagram).failures.map(f => f.rule), m.why).toContain(m.rule);
    expect(checkList(e).map(x => x.id)).toEqual(['model.ends', 'model.duplicate', 'state.initial', 'state.unreachable', 'state.event', 'state.nondeterministic', 'state.unhandled', 'q-pay', 'q-wrong', 'q-hidden', 'reference', 'distractors']);
    // The hidden sequence is in the list by its label alone.
    expect(itemLabel(e, 'q-hidden')).toBe('沒有公開的事件序列');
    expect(JSON.stringify(checkModel(e, e.mistakes[1].diagram).results.find(r => r.id === 'q-hidden'))).not.toContain('加入商品');
  });
});

describe('the validator', () => {
  const problems = (over: Partial<ModelExercise> = {}, diagram?: ModelDiagram) => modelContentProblems(stateContent(over, diagram ? { diagram } : {}));
  it('accepts the fixture, and an example that breaks the rules it says it shows', () => {
    expect(problems()).toEqual([]);
    expect(modelContentProblems(stateContent({}, { diagram: plain(['甲', '乙', '走']), shows: ['state.unreachable'], play: undefined }))).toEqual([]);
    expect(modelContentProblems(stateContent({}, { diagram: order({ ignores: [] }), shows: ['state.unhandled'] }))).toEqual([]);
  });
  it('refuses diagrams that are not whole', () => {
    const at = (over: Partial<ModelDiagram>) => problems({}, { ...order(), ...over });
    expect(at({ events: ['結帳', ' 結帳'] })).toContain('diagram state-example: needs distinct events');
    expect(at({ ignores: [{ node: 'n2', event: '付款' }, { node: 'n2', event: '付款' }] })).toContain('diagram state-example: ignores an event twice in the same state');
    expect(at({ ignores: [{ node: 'n1', event: '付款' }] })).toContain('diagram state-example: ignores 付款 in n1, which is not a state');
    expect(at({ ignores: [{ node: 'n2', event: '遺失' }] })).toContain('diagram state-example: ignores 遺失, which is not one of its events');
    expect(at({ edges: order().edges.map(e => ({ ...e, guard: e.guard ?? ' ' })) })[0]).toBe(`diagram state-example: e1 needs a guard and an action of 1–${MODEL_LIMITS.name} characters, or none`);
    expect(at({ events: Array.from({ length: 9 }, (_, i) => `e${i}`) })[0]).toBe('diagram state-example: is larger than 12 states and 8 events');
    // Only a state machine has events, guards and actions.
    const plainUseCase: ModelDiagram = { notation: 'use-case', nodes: [{ id: 'a', kind: 'actor', name: '人' }, { id: 'b', kind: 'use-case', name: '做' }], edges: [{ id: 'e', kind: 'association', from: 'a', to: 'b', guard: 'x' }], events: ['x'] };
    expect(problems({}, plainUseCase)).toEqual(expect.arrayContaining(['diagram state-example: the use-case notation has no events', 'diagram state-example: e: only a state machine\'s transition has a guard or an action']));
  });
  it('refuses exercises whose events, guards, actions and runs are not there to be used', () => {
    expect(problems({ guards: ['有商品'] })).toContain('exercise state-exercise: the reference: the guard 金額正確 is not one of the guards');
    expect(problems({ actions: ['重算總額'] })).toContain('exercise state-exercise: the reference: the action 寄出收據 is not one of the actions');
    expect(problems({ actions: ['重算總額', '重算總額', '寄出收據'] })).toContain('exercise state-exercise: needs at most 12 distinct actions');
    expect(problems({ labels: EVENTS.slice(1) })).toContain('exercise state-exercise: the reference: the event 加入商品 is not one of the labels');
    expect(problems({ starter: order({ nodes: STATES.slice(0, 2), transitions: [], ignores: [], events: ['結帳'] }) })).toContain('exercise state-exercise: the starting diagram does not declare the same events as the reference');
    const run = (a: Partial<Extract<ModelAssertion, { check: 'run' }>>) => problems({ checks: [{ id: 'q', label: 'q', check: 'run', events: E('加入商品'), ...a }], mistakes: [] });
    expect(run({})).toContain('exercise state-exercise: check q says either where the events end or which one is refused');
    expect(run({ ends: '購物中', refuses: 1 })).toContain('exercise state-exercise: check q says either where the events end or which one is refused');
    expect(run({ ends: '遺失' })).toContain('exercise state-exercise: check q ends in 遺失, which is not a term');
    expect(run({ refuses: 2 })).toContain('exercise state-exercise: check q refuses an event it does not have');
    expect(run({ events: [], ends: '購物中' })).toContain('exercise state-exercise: check q needs 1–12 events');
    expect(run({ events: E('遺失'), ends: '購物中' })).toContain('exercise state-exercise: check q names the event 遺失, which is not one of the labels');
    expect(run({ events: E(['加入商品', '下雨']), ends: '購物中' })).toContain('exercise state-exercise: check q names the guard 下雨, which the exercise does not offer');
    const edge = (a: object) => problems({ checks: [{ id: 'q', label: 'q', check: 'edge', kind: 'transition', from: '待付款', to: '已付款', ...a } as ModelAssertion], mistakes: [] });
    expect(edge({ guard: '下雨' })).toContain('exercise state-exercise: check q names the guard 下雨, which the exercise does not offer');
    expect(edge({ action: '跳舞' })).toContain('exercise state-exercise: check q names the action 跳舞, which the exercise does not offer');
    expect(problems({ checks: [{ id: 'q', label: 'q', check: 'rule', rule: 'state.initial' }], mistakes: [] })[0]).toContain('not an optional rule');
  });
});

describe('the text version', () => {
  it('reads each transition as a sentence, and says what each state ignores', () => {
    expect(describeModel(order()).slice(7)).toEqual(['一開始在狀態「購物中」。', '狀態「購物中」收到「加入商品」時，留在原來的狀態，並執行「重算總額」。', '狀態「購物中」收到「結帳」而且「有商品」成立時，換到狀態「待付款」。',
      '狀態「待付款」收到「付款」而且「金額正確」成立時，換到狀態「已付款」，並執行「寄出收據」。', '狀態「待付款」收到「加入商品」時，換到狀態「購物中」。', '狀態「待付款」收到「取消訂單」時，換到結束狀態「取消」。', '狀態「已付款」收到「出貨」時，換到狀態「已出貨」。',
      '狀態「已出貨」收到「送達」時，換到結束狀態「結案」。', '狀態「購物中」忽略「付款」、「出貨」、「送達」、「取消訂單」。', '狀態「待付款」忽略「結帳」、「出貨」、「送達」。', '狀態「已付款」忽略「加入商品」、「結帳」、「付款」、「送達」、「取消訂單」。', '狀態「已出貨」忽略「加入商品」、「結帳」、「付款」、「出貨」、「取消訂單」。']);
  });
  it('says what is wrong as it is drawn', () => {
    const d = machine({ nodes: [['initial', '始'], ['state', '甲'], ['state', '乙']], transitions: [['始', '甲', '登入 [是會員]'], ['甲', '乙', '[下雨]']] });
    expect(describeModel(d, new Map([['e2', ['沒有事件']]])).slice(3)).toEqual(['一開始（轉移上寫了「登入」「是會員」）在狀態「甲」。', '狀態「甲」（沒有寫事件，守衛是「下雨」），換到狀態「乙」。（違反：沒有事件）']);
  });
});

describe('the drawing\'s layout', () => {
  const overlap = (p: { x: number; y: number; width: number; height: number }, q: typeof p) => p.x < q.x + q.width && q.x < p.x + p.width && p.y < q.y + q.height && q.y < p.y + p.height;
  it('puts the start at the left, and draws a transition back as a line from right to left', () => {
    const d = order(), l = layoutFlow(d), x = (name: string) => l.nodes.get(id(d, name))!.x;
    expect(layoutFlow(order())).toEqual(l);
    for (const [a, b] of [['開始', '購物中'], ['購物中', '待付款'], ['待付款', '已付款'], ['已付款', '已出貨'], ['已出貨', '結案']]) expect(x(a), `${a}<${b}`).toBeLessThan(x(b));
    // Whatever order the elements were added in, and with a wrong transition into the start.
    const late = order({ nodes: [...STATES].reverse(), transitions: [...TRANSITIONS, ['已出貨', '開始', '出貨']] }), l2 = layoutFlow(late);
    expect([...late.nodes].sort((a, b) => l2.nodes.get(a.id)!.x - l2.nodes.get(b.id)!.x).map(n => n.name)[0]).toBe('開始');
    const back = l.edges.find(e => e.edge.label === '加入商品' && e.edge.from === id(d, '待付款'))!;
    expect(back).toMatchObject({ back: true, out: { x: 1, y: 0 } });
    expect(back.points[0].x).toBeGreaterThan(back.points.at(-1)!.x);
    expect([...l.nodes.values()].map(n => n.shape)).toEqual(['initial', 'task', 'task', 'task', 'task', 'final', 'final']);
  });
  it('draws a state\'s transitions to itself as one loop above it, one text above the other, clear of its neighbours', () => {
    const d = plain(['甲', '甲', '等待 / 記下時間與地點'], ['甲', '甲', '再等'], ['甲', '乙', '走']), l = layoutFlow(d), box = l.nodes.get(id(d, '甲'))!;
    const [one, two] = l.edges.filter(e => e.edge.from === e.edge.to);
    expect(one.points).toEqual(two.points);
    expect(one.points[0].y).toBe(box.sy);
    expect(one.points.at(-1)!.y).toBe(box.sy);
    expect(two.label.y).toBe(one.label.y - 16);
    expect(one.label.y).toBeLessThan(box.sy - 16);
    // The column is as wide as the longer text, and the texts stay inside the drawing.
    expect(l.nodes.get(id(d, '乙'))!.x - (one.label.x + textWidth('等待 / 記下時間與地點') / 2)).toBeGreaterThan(0);
    for (const e of [one, two]) expect(e.label.y - 12).toBeGreaterThan(0);
    // Without them the box is higher: it needs no room above.
    const top = (...t: [string, string, string][]) => layoutFlow(machine({ nodes: [['initial', '始'], ['state', '甲']], transitions: [['始', '甲'], ...t] })).nodes.get('n2')!.sy;
    expect(top(['甲', '甲', '等待']) - top()).toBeGreaterThan(16);
  });
  it('keeps every transition\'s text apart from the other texts, the states and every line, however many transitions there are', () => {
    type Box = { x: number; y: number; width: number; height: number };
    let seed = 11;
    const next = (n: number) => { seed = (seed * 1103515245 + 12345) % 2147483648; return seed % n; };
    const machines = [order(), plain(['甲', '乙', '一'], ['甲', '乙', '二'], ['乙', '甲', '三'], ['甲', '乙', '四 [很長很長的守衛] / 很長很長的動作'], ['甲', '甲', '五'])];
    for (let k = 0; k < 60; k++) {
      const n = 2 + next(5), names = ['始', ...Array.from({ length: n }, (_, i) => `狀態${i}`), '終甲', '終乙'], nodes = names.map((x, i): [string, string] => [i === 0 ? 'initial' : i > n ? 'final' : 'state', x]);
      const transitions = Array.from({ length: n + next(8) }, (): [string, string, string] => [names[1 + next(n)], names[1 + next(n + 2)], `事件${next(5)}${next(2) ? ` [守衛${next(3)}]` : ''}${next(3) ? '' : ' / 做一件事'}`]);
      machines.push(machine({ nodes, transitions: [['始', '狀態0'], ...transitions] }));
    }
    for (const [k, d] of machines.entries()) {
      const l = layoutFlow(d), texts = l.edges.filter(e => lineText(d, e.edge)).map(e => { const w = textWidth(lineText(d, e.edge)); return { id: e.edge.id, box: { x: e.label.x - w / 2, y: e.label.y - 11, width: w, height: 13 } }; });
      const shapes = d.nodes.flatMap((n): Box[] => {
        const b = l.nodes.get(n.id)!, w = textWidth(n.name);
        return [{ x: b.sx, y: b.sy, width: b.sw, height: b.sh }, ...b.shape === 'task' ? [] : [{ x: b.sx + b.sw / 2 - w / 2, y: b.sy + b.sh, width: w, height: 18 }]];
      });
      const lines = l.edges.flatMap(e => e.points.slice(1).map((q, i): Box => ({ x: Math.min(q.x, e.points[i].x), y: Math.min(q.y, e.points[i].y), width: Math.abs(q.x - e.points[i].x), height: Math.abs(q.y - e.points[i].y) })));
      for (const [i, t] of texts.entries()) {
        for (const u of texts.slice(i + 1)) expect(overlap(t.box, u.box), `${k}: ${t.id} 與 ${u.id}`).toBe(false);
        for (const b of [...shapes, ...lines]) expect(overlap(t.box, b), `${k}: ${t.id} 與 ${JSON.stringify(b)}`).toBe(false);
      }
    }
  });
  it('takes any machine a learner can make: 60 random ones, always the same, states apart, texts inside the drawing', () => {
    let seed = 7;
    const next = (n: number) => { seed = (seed * 1103515245 + 12345) % 2147483648; return seed % n; };
    for (let k = 0; k < 60; k++) {
      const n = 1 + next(9), nodes: [string, string][] = [['initial', '始'], ...Array.from({ length: n }, (_, i): [string, string] => ['state', `狀態${i}`]), ['final', '終']];
      const names = nodes.map(x => x[1]);
      const transitions = Array.from({ length: next(14) }, (): [string, string, string] => [names[next(names.length)], names[next(names.length)], `事件${next(5)}${next(2) ? ` [守衛${next(3)}]` : ''}${next(3) ? '' : ' / 做一件事'}`]);
      const d = machine({ nodes, transitions: [['始', '狀態0'], ...transitions] }), l = layoutFlow(d), boxes = [...l.nodes.values()];
      expect(layoutFlow(d)).toEqual(l);
      for (const [i, a] of boxes.entries()) {
        for (const b of boxes.slice(i + 1)) expect(overlap(a, b), `${k}: ${a.id} over ${b.id}`).toBe(false);
        expect(a.x >= 0 && a.y >= 0 && a.x + a.width <= l.width && a.y + a.height <= l.height, `${k}: ${a.id}`).toBe(true);
      }
      expect(l.edges).toHaveLength(d.edges.length);
      for (const e of l.edges) {
        const w = textWidth(lineText(d, e.edge)) / 2;
        expect(e.label.y - 12 >= 0 && e.label.y <= l.height, `${k}: ${e.edge.id} up or down`).toBe(true);
        expect(e.label.x - w >= -1 && e.label.x + w <= l.width + 1, `${k}: ${e.edge.id} ${lineText(d, e.edge)} at ${e.label.x} of ${l.width}`).toBe(true);
      }
    }
  });
});
