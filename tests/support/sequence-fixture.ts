import { classes, sequence, type Link } from '@/lib/model/build';
import type { ModelDiagram, ModelDiagramExample, ModelExercise, ModelLessonContent } from '@/lib/model/types';

/*
 * A synthetic sequence-diagram lesson (no published lesson uses it): borrowing a book at a library's counter, as an
 * example and an exercise. The tests of MD4 change one thing at a time in it.
 */

type Spec = Parameters<typeof sequence>[0];
export const LIFELINES: Spec['nodes'] = [['actor', '讀者'], ['lifeline', '櫃台', '借閱服務'], ['lifeline', '庫存', '館藏'], ['lifeline', '紀錄', '借閱紀錄'], ['lifeline', '通知', '通知服務']];
export const MESSAGES: Link[] = [
  ['sync', '讀者', '櫃台', '借書(書號)'],
  ['sync', '櫃台', '庫存', '查詢(書號)'],
  ['reply', '庫存', '櫃台', '可借'],
  ['create', '櫃台', '紀錄', '建立(讀者)'],
  ['async', '櫃台', '通知', '寄出(到期日)'],
  ['sync', '櫃台', '櫃台', '登記預約(書號)'],
  ['reply', '櫃台', '讀者', '結果'],
];
export const FRAGMENTS: Spec['fragments'] = [['alt', [['有庫存', 4, 5], ['else', 6, 6]]]];
export const borrow = (messages: Link[] = MESSAGES, fragments: Spec['fragments'] = FRAGMENTS, nodes = LIFELINES): ModelDiagram => sequence({ nodes, messages, fragments });
/** The reference with one message replaced (by position, from 1), or left out. */
export const changed = (at: number, ...to: Link[]): ModelDiagram => borrow([...MESSAGES.slice(0, at - 1), ...to, ...MESSAGES.slice(at)], to.length === 1 ? FRAGMENTS : []);

/** Returning several books: a loop with an opt inside, then an alt. */
export const returning = (): ModelDiagram => sequence({
  nodes: [['actor', '讀者'], ['lifeline', '櫃台', '借閱服務'], ['lifeline', '罰款', '罰款服務']],
  messages: [
    ['sync', '讀者', '櫃台', '還書(清單)'], ['sync', '櫃台', '櫃台', '登記(書)'], ['sync', '櫃台', '罰款', '計算(天數)'], ['reply', '罰款', '櫃台', '金額'],
    ['async', '櫃台', '讀者', '提醒繳費'], ['async', '櫃台', '讀者', '完成'], ['reply', '櫃台', '讀者'],
  ],
  fragments: [['loop', [['每一本書', 2, 4]]], ['opt', [['逾期', 3, 4]]], ['alt', [['有罰款', 5, 5], ['else', 6, 6]]]],
}, 'r');

/** The library's classes: the counter's service inherits 登記預約 from its base. */
export const library = (over: { inherits?: boolean; without?: string } = {}): ModelDiagram => classes({
  nodes: ([['abstract', '服務', ['+登記預約(書號)']], ['class', '借閱服務', ['+借書(書號)：boolean']], ['class', '館藏', ['+查詢(書號)：boolean']],
    ['class', '借閱紀錄', []], ['class', '通知服務', ['+寄出(到期日)']]] as [string, string, string[]][]).filter(([, name]) => name !== over.without),
  links: over.inherits === false ? [] : [['generalization', '借閱服務', '服務']],
}, 'c');

export const sequenceExample = (over: Partial<ModelDiagramExample> = {}): ModelDiagramExample =>
  ({ id: 'sequence-example', title: '借書', description: '借書的循序圖。', diagram: borrow(), ...over });

export function sequenceExercise(over: Partial<ModelExercise> = {}): ModelExercise {
  return {
    id: 'sequence-exercise', kind: 'build', title: '借書的循序圖', statement: '依需求畫出借書的循序圖。',
    terms: [{ name: '讀者', kinds: ['actor'] }, { name: '櫃台', kinds: ['lifeline'], type: '借閱服務' }, { name: '庫存', kinds: ['lifeline'], type: '館藏' }, { name: '紀錄', kinds: ['lifeline'], type: '借閱紀錄' },
      { name: '通知', kinds: ['lifeline'], type: '通知服務' }, { name: '印表機', kinds: ['lifeline'], type: '列印服務' }],
    labels: ['借書(書號)', '查詢(書號)', '可借', '建立(讀者)', '寄出(到期日)', '登記預約(書號)', '結果', '列印()'],
    guards: ['有庫存', '逾期'],
    checks: [
      { id: 'q-order', label: '有庫存時，查詢庫存之後才建立紀錄與通知', check: 'order', messages: ['查詢(書號)', '建立(讀者)', '寄出(到期日)'], given: { holds: ['有庫存'] } },
      { id: 'q-else', label: '沒有庫存時，只登記預約', check: 'order', exact: true, messages: ['借書(書號)', '查詢(書號)', '可借', '登記預約(書號)', '結果'], given: { holds: [] } },
    ],
    fromReference: true,
    starter: borrow([], [], LIFELINES.slice(0, 2)),
    solution: borrow(),
    hints: ['先排出誰呼叫誰。'],
    explanation: '櫃台握有控制權的期間，查詢、建立與通知都由它送出。',
    mistakes: [
      { diagram: changed(2, ['sync', '讀者', '庫存', '查詢(書號)']), rule: 'seq.control', why: '由讀者直接查詢庫存。' },
      { diagram: changed(3, ['reply', '櫃台', '庫存', '可借']), rule: 'seq.reply', why: '回覆的方向相反。' },
      { diagram: borrow(MESSAGES, []), rule: 'q-else', why: '沒有畫出沒有庫存的情況。' },
    ],
    ...over,
  };
}

/** The same exercise beside the library's class diagram, whose operations its messages call. */
export const besideClasses = (over: Partial<ModelExercise> = {}, model = library()): ModelExercise =>
  sequenceExercise({ fixed: [{ id: 'library', title: '圖書館的類別圖', diagram: model }], rules: ['seq.unknown-type', 'seq.unknown-operation'], ...over });

export const sequenceContent = (over: Partial<ModelExercise> = {}, example: Partial<ModelDiagramExample> = {}): ModelLessonContent => ({ diagrams: [sequenceExample(example)], exercises: [sequenceExercise(over)] });
