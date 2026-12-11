import { classes, memberBank, type ClassLink } from '@/lib/model/build';
import type { ModelDiagram, ModelDiagramExample, ModelExercise, ModelLessonContent } from '@/lib/model/types';

/*
 * A synthetic class-diagram lesson (no published lesson uses it): the enrolment system of a school, as an example and
 * an exercise. The tests of MD3 change one thing at a time in it.
 */

export const CLASS_NODES: [kind: string, name: string, members?: string[]][] = [
  ['abstract', '使用者', ['-帳號：String', '+登入(密碼)：boolean', '+通知(訊息) {abstract}']],
  ['class', '學生', ['-學號：String', '+選課(課程)：boolean']],
  ['class', '教師', ['-職稱：String']],
  ['class', '課程', ['-名稱：String', '-人數上限：int', '+是否額滿()：boolean']],
  ['class', '章節', ['-標題：String']],
  ['interface', '可匯出', ['+匯出()：String']],
  ['enumeration', '課程狀態', ['開放', '額滿', '關閉']],
];
export const CLASS_LINKS: ClassLink[] = [
  ['generalization', '學生', '使用者'],
  ['generalization', '教師', '使用者'],
  ['association', '學生', '課程', ['0..*', '0..*'], '選修'],
  ['association', '教師', '課程', ['1', '1..*'], '開設'],
  ['composition', '課程', '章節', ['1', '1..*']],
  ['realization', '課程', '可匯出'],
  ['dependency', '課程', '課程狀態'],
];
export const enrolment = (links: ClassLink[] = CLASS_LINKS, nodes = CLASS_NODES): ModelDiagram => classes({ nodes, links });

/** The school's domain model: no members, seven classes, every kind of line. */
export const domain = (): ModelDiagram => classes({
  nodes: [['class', '學校'], ['class', '社團'], ['class', '學生'], ['class', '活動'], ['class', '報名紀錄'], ['class', '場地'], ['class', '課程']],
  links: [['composition', '學校', '社團', ['1', '0..*']], ['aggregation', '社團', '學生', ['0..*', '1..*']], ['association', '社團', '活動', ['1', '0..*'], '舉辦'],
    ['association', '學生', '報名紀錄', ['1', '0..*']], ['association', '活動', '報名紀錄', ['1', '0..*']], ['navigable', '活動', '場地', ['0..*', '1'], '借用'],
    ['navigable', '課程', '課程', ['0..*', '0..*'], '先修']],
}, 'd');

export const classExample = (over: Partial<ModelDiagramExample> = {}): ModelDiagramExample =>
  ({ id: 'class-example', title: '選課系統', description: '選課系統的類別圖。', diagram: enrolment(), ...over });

export const CLASS_BANK = memberBank(['帳號：String', '登入(密碼)：boolean', '通知(訊息) {abstract}', '學號：String', '選課(課程)：boolean', '職稱：String', '名稱：String', '人數上限：int',
  '是否額滿()：boolean', '標題：String', '匯出()：String', '畫面背景：String'], ['開放', '額滿', '關閉']);

const without = (d: ModelDiagram, name: string): ModelDiagram => {
  const id = d.nodes.find(n => n.name === name)!.id;
  return { ...d, nodes: d.nodes.filter(n => n.id !== id), edges: d.edges.filter(e => e.from !== id && e.to !== id) };
};
export const swap = (from: ClassLink, to: ClassLink): ModelDiagram => enrolment(CLASS_LINKS.map(l => l === from ? to : l));

export function classExercise(over: Partial<ModelExercise> = {}): ModelExercise {
  return {
    id: 'class-exercise', kind: 'build', title: '選課系統的類別圖', statement: '依需求畫出選課系統的類別圖。',
    terms: [{ name: '使用者', kinds: ['class', 'abstract'] }, { name: '學生', kinds: ['class', 'abstract'] }, { name: '教師', kinds: ['class'] }, { name: '課程', kinds: ['class'] }, { name: '章節', kinds: ['class'] },
      { name: '可匯出', kinds: ['interface', 'class'] }, { name: '課程狀態', kinds: ['enumeration', 'class'] }, { name: '按鈕', kinds: ['class'] }],
    labels: ['選修', '開設'],
    members: CLASS_BANK,
    multiplicities: ['1', '0..1', '0..*', '1..*', '*'],
    rules: ['class.multiplicity-written'],
    checks: [{ id: 'q-capacity', label: '課程知道自己的人數上限', check: 'member', of: '課程', member: 'attribute', name: '人數上限' },
      { id: 'q-chapters', label: '章節屬於課程，課程至少有一個章節', check: 'edge', kind: 'composition', from: '課程', to: '章節', ends: { to: '1..*' } }],
    fromReference: true,
    starter: classes({ nodes: [['class', '課程']] }),
    solution: enrolment(),
    mistakes: [
      { rule: 'class.generalization-kinds', why: '課程用繼承連到介面。', diagram: swap(CLASS_LINKS[5], ['generalization', '課程', '可匯出']) },
      { rule: 'class.composite-end', why: '組合的整體那一端寫成多個。', diagram: swap(CLASS_LINKS[4], ['composition', '課程', '章節', ['*', '1..*']]) },
      { rule: 'class.multiplicity-written', why: '選修沒有寫出多重性。', diagram: swap(CLASS_LINKS[2], ['association', '學生', '課程', undefined, '選修']) },
      { rule: 'ref:edge:association:教師>課程:開設', why: '把開設的多重性寫反。', diagram: swap(CLASS_LINKS[3], ['association', '教師', '課程', ['1..*', '1'], '開設']) },
      { rule: 'ref:node:章節', why: '沒有畫出章節。', diagram: without(enrolment(), '章節') },
    ],
    hints: ['先找出名詞，再決定哪些是類別。'], explanation: '學生與教師都是使用者。',
    ...over,
  };
}
export const classContent = (over: Partial<ModelLessonContent> = {}): ModelLessonContent => ({ diagrams: [classExample()], exercises: [classExercise()], ...over });
