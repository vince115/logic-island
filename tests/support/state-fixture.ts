import { activity, machine } from '@/lib/model/build';
import type { ModelDiagram, ModelDiagramExample, ModelExercise, ModelLessonContent } from '@/lib/model/types';

/*
 * Synthetic lessons for MD5's notations (no published lesson uses them): an order at a web shop as a state machine,
 * and how the shop handles it as an activity diagram with partitions. The tests change one thing at a time in them.
 */

type Machine = Parameters<typeof machine>[0];
export const STATES: Machine['nodes'] = [['initial', '開始'], ['state', '購物中'], ['state', '待付款'], ['state', '已付款'], ['state', '已出貨'], ['final', '結案'], ['final', '取消']];
export const EVENTS = ['加入商品', '結帳', '付款', '出貨', '送達', '取消訂單'];
export const TRANSITIONS: NonNullable<Machine['transitions']> = [
  ['開始', '購物中'],
  ['購物中', '購物中', '加入商品 / 重算總額'],
  ['購物中', '待付款', '結帳 [有商品]'],
  ['待付款', '已付款', '付款 [金額正確] / 寄出收據'],
  ['待付款', '購物中', '加入商品'],
  ['待付款', '取消', '取消訂單'],
  ['已付款', '已出貨', '出貨'],
  ['已出貨', '結案', '送達'],
];
export const IGNORES: NonNullable<Machine['ignores']> = [
  ['購物中', ['付款', '出貨', '送達', '取消訂單']],
  ['待付款', ['結帳', '出貨', '送達']],
  ['已付款', ['加入商品', '結帳', '付款', '送達', '取消訂單']],
  ['已出貨', ['加入商品', '結帳', '付款', '出貨', '取消訂單']],
];
/** The order's state machine, with some of its parts changed. */
export const order = (over: Partial<Machine> = {}): ModelDiagram => machine({ nodes: STATES, transitions: TRANSITIONS, events: EVENTS, ignores: IGNORES, ...over });
/** The order with one transition replaced (by position, from 1), or left out. */
export const withTransition = (at: number, ...to: NonNullable<Machine['transitions']>): ModelDiagram => order({ transitions: [...TRANSITIONS.slice(0, at - 1), ...to, ...TRANSITIONS.slice(at)], ignores: [] });

type Activity = Parameters<typeof activity>[0];
export const PARTITIONS = ['顧客', '倉庫', '物流'];
export const ACTIONS: Activity['nodes'] = [['initial', '開始', '顧客'], ['action', '送出訂單', '顧客'], ['decision', '庫存足夠？', '倉庫'], ['action', '通知缺貨', '倉庫'], ['final', '缺貨結束', '倉庫'],
  ['fork', '分頭進行', '倉庫'], ['action', '包裝商品', '倉庫'], ['action', '安排貨車', '物流'], ['join', '都備妥', '物流'], ['action', '送貨', '物流'], ['final', '完成', '物流']];
export const FLOWS: NonNullable<Activity['flows']> = [['開始', '送出訂單'], ['送出訂單', '庫存足夠？'], ['庫存足夠？', '通知缺貨', 'else'], ['通知缺貨', '缺貨結束'], ['庫存足夠？', '分頭進行', '庫存足夠'],
  ['分頭進行', '包裝商品'], ['分頭進行', '安排貨車'], ['包裝商品', '都備妥'], ['安排貨車', '都備妥'], ['都備妥', '送貨'], ['送貨', '完成']];
export const handling = (over: Partial<Activity> = {}): ModelDiagram => activity({ partitions: PARTITIONS, nodes: ACTIONS, flows: FLOWS, ...over }, 'a');
/** An activity diagram without partitions: elements [kind, name] and flows. */
export const steps = (nodes: Activity['nodes'], flows: NonNullable<Activity['flows']>): ModelDiagram => activity({ nodes, flows }, 's');

export const stateExample = (over: Partial<ModelDiagramExample> = {}): ModelDiagramExample => ({ id: 'state-example', title: '訂單', description: '訂單的狀態圖。', diagram: order(), play: true, ...over });
export const activityExample = (over: Partial<ModelDiagramExample> = {}): ModelDiagramExample => ({ id: 'activity-example', title: '處理訂單', description: '處理訂單的活動圖。', diagram: handling(), ...over });

export function stateExercise(over: Partial<ModelExercise> = {}): ModelExercise {
  return {
    id: 'state-exercise', kind: 'build', title: '訂單的狀態圖', statement: '依需求畫出訂單的狀態圖。',
    terms: [...STATES.map(([kind, name]) => ({ name, kinds: [kind] })), { name: '訂單編號', kinds: ['state'] }],
    labels: [...EVENTS, '列印'], guards: ['有商品', '金額正確'], actions: ['重算總額', '寄出收據'],
    rules: ['state.unhandled'],
    checks: [
      { id: 'q-pay', label: '買了商品、付對金額之後，訂單已付款', check: 'run', events: [{ event: '加入商品' }, { event: '結帳', holds: ['有商品'] }, { event: '付款', holds: ['金額正確'] }], ends: '已付款' },
      { id: 'q-wrong', label: '金額不對，付款不會成功', check: 'run', events: [{ event: '結帳', holds: ['有商品'] }, { event: '付款' }], refuses: 2 },
      { id: 'q-hidden', label: '沒有公開的事件序列', check: 'run', hidden: true, events: [{ event: '加入商品' }, { event: '結帳' }], refuses: 2 },
    ],
    fromReference: true,
    starter: order({ nodes: STATES.slice(0, 2), transitions: [], ignores: [] }),
    solution: order(),
    hints: ['先找出訂單會處於哪幾個狀態。'],
    explanation: '每個狀態對每個事件都有交代。',
    mistakes: [
      { diagram: order({ ignores: IGNORES.slice(1) }), rule: 'state.unhandled', why: '沒有說購物中收到付款時怎麼辦。' },
      { diagram: withTransition(3, ['購物中', '待付款', '結帳']), rule: 'q-hidden', why: '沒有寫守衛。' },
      { diagram: withTransition(4, ['待付款', '已付款', '付款 / 寄出收據']), rule: 'q-wrong', why: '付款沒有守衛，金額不對也成功。' },
    ],
    ...over,
  };
}

export function activityExercise(over: Partial<ModelExercise> = {}): ModelExercise {
  return {
    id: 'activity-exercise', kind: 'build', title: '處理訂單的活動圖', statement: '依需求畫出處理訂單的活動圖。',
    terms: [...PARTITIONS.map(name => ({ name, kinds: ['partition'] })), ...ACTIONS.map(([kind, name]) => ({ name, kinds: kind === 'join' ? ['join', 'merge'] : [kind] })), { name: '列印發票', kinds: ['action'] }],
    labels: ['庫存足夠', 'else', '金額正確'],
    checks: [{ id: 'q-ship', label: '送貨之前一定先包裝商品', check: 'no-path', from: '送出訂單', to: '送貨', avoid: '分頭進行' }],
    fromReference: true,
    starter: handling({ nodes: ACTIONS.slice(0, 2), flows: [] }),
    solution: handling(),
    hints: ['先排出每一步由誰做。'],
    explanation: '包裝與安排貨車可以同時進行，都備妥才送貨。',
    mistakes: [
      { diagram: handling({ nodes: ACTIONS.map(([kind, name, where]) => [kind === 'join' ? 'merge' : kind, name, where]) }), rule: 'act.pairing', why: '用合併收回分叉。' },
      { diagram: handling({ flows: FLOWS.map(([a, b, g]) => g === 'else' ? [a, b] : g ? [a, b, g] : [a, b]) }), rule: 'act.guards', why: '缺貨那條沒有寫守衛。' },
    ],
    ...over,
  };
}

export const stateContent = (over: Partial<ModelExercise> = {}, example: Partial<ModelDiagramExample> = {}): ModelLessonContent => ({ diagrams: [stateExample(example)], exercises: [stateExercise(over)] });
export const activityContent = (over: Partial<ModelExercise> = {}, example: Partial<ModelDiagramExample> = {}): ModelLessonContent => ({ diagrams: [activityExample(example)], exercises: [activityExercise(over)] });
