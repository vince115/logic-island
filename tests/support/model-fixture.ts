import type { LessonContent, LessonMeta } from '@/content/curriculum/schema';
import { saFromBlueprint } from '@/content/curriculum/lessons';
import type { CaseLessonContent } from '@/lib/case/types';
import type { ModelDiagram, ModelDiagramExample, ModelEdge, ModelExercise, ModelLessonContent, ModelTerm } from '@/lib/model/types';

/*
 * MD1: use-case data checked by hand (docs/curriculum/SA0_MODEL_DIAGRAM_CAPABILITY.md, "MD1 實作紀錄"), and a synthetic
 * SA06-shaped lesson (use-case modeling: a use-case diagram exercise on model-diagram, the use-case description's flows
 * on case-analysis) that passes validateContent and the publish gate. No real lesson file uses it, and it is never
 * registered in the curriculum.
 */

type Link = [kind: string, from: string, to: string, label?: string];
/**
 * A use-case diagram from names: actors (outside the boundary), use cases inside the boundary, use cases outside it,
 * actors drawn inside it (a mistake), and relationships by name. Ids are `${prefix}n1…`, `${prefix}e1…` in that order.
 * Without a boundary, nothing is inside one.
 */
export function ucDiagram(spec: { boundary?: string; actors?: string[]; inside?: string[]; outside?: string[]; actorsInside?: string[]; links?: Link[] }, prefix = ''): ModelDiagram {
  const g = `${prefix}g1`;
  const nodes = [
    ...(spec.actors ?? []).map(name => ({ kind: 'actor', name })),
    ...(spec.actorsInside ?? []).map(name => ({ kind: 'actor', name, ...spec.boundary ? { in: g } : {} })),
    ...(spec.inside ?? []).map(name => ({ kind: 'use-case', name, ...spec.boundary ? { in: g } : {} })),
    ...(spec.outside ?? []).map(name => ({ kind: 'use-case', name })),
  ].map((n, i) => ({ id: `${prefix}n${i + 1}`, ...n }));
  const id = (name: string) => nodes.find(n => n.name === name)?.id ?? `missing:${name}`;
  const edges: ModelEdge[] = (spec.links ?? []).map(([kind, from, to, label], i) => ({ id: `${prefix}e${i + 1}`, kind, from: id(from), to: id(to), ...label ? { label } : {} }));
  return { notation: 'use-case', nodes, edges, ...spec.boundary ? { groups: [{ id: g, kind: 'boundary', name: spec.boundary }] } : {} };
}

export const SYSTEM = '圖書借閱系統';
const ACTORS = ['讀者', '館員'];
const CASES = ['借書', '還書', '續借', '驗證身分', '繳交罰款', '管理館藏'];
/**
 * The self-service library (圖書借閱系統). Readers borrow, return and renew; the librarian manages the collection. Every
 * borrowing and renewal includes verifying the reader (so 驗證身分 is shared by two use cases); paying a fine extends
 * returning a book, on the condition that it is overdue. Every use case is reached: 借書, 還書, 續借 by 讀者; 管理館藏 by
 * 館員; 驗證身分 through include; 繳交罰款 through extend (from its base 還書).
 */
export const LINKS: Link[] = [
  ['association', '讀者', '借書'], ['association', '讀者', '還書'], ['association', '讀者', '續借'], ['association', '館員', '管理館藏'],
  ['include', '借書', '驗證身分'], ['include', '續借', '驗證身分'], ['extend', '繳交罰款', '還書', '逾期歸還'],
];
export const library = (links: Link[] = LINKS, spec: Partial<Parameters<typeof ucDiagram>[0]> = {}) =>
  ucDiagram({ boundary: SYSTEM, actors: ACTORS, inside: CASES, links, ...spec });
const without = (...drop: string[]) => LINKS.filter(l => !drop.includes(l.slice(0, 3).join(' ')));

/** Every person and action term may be drawn as an actor or a use case: choosing the kind is part of the exercise. */
export const terms = (): ModelTerm[] => [
  { name: SYSTEM, kinds: ['boundary'] },
  ...[...ACTORS, ...CASES, '借閱紀錄', '書架'].map(name => ({ name, kinds: ['actor', 'use-case'] })),
];

export const exercise = (): ModelExercise => ({
  id: 'x-library', title: '自助借書的使用案例圖', kind: 'build',
  statement: '依需求 R1–R7 畫出圖書借閱系統的使用案例圖：參與者、系統邊界、使用案例，以及關聯、include 與 extend。',
  hints: ['先找出誰會使用系統（參與者），再找出他們要系統完成的事（使用案例）。', '每次都一定會發生的共同步驟用 include；只在某個條件下才多出來的步驟用 extend。'],
  explanation: '讀者自助借書、還書與續借，館員管理館藏；借書與續借都 include 驗證身分，逾期歸還時繳交罰款 extend 還書。借閱紀錄是資料、書架是實體物品，都不是使用案例圖的元素。',
  terms: terms(), labels: ['逾期歸還', '館藏不足'],
  starter: ucDiagram({ boundary: SYSTEM, actors: ['讀者'], inside: ['借書'], links: [['association', '讀者', '借書']] }),
  solution: library(),
  // The same diagram drawn another way: other ids, elements and relationships in another order, associations from the use case's end.
  alternatives: [ucDiagram({ boundary: SYSTEM, actors: ['館員', '讀者'], inside: [...CASES].reverse(),
    links: [...LINKS].reverse().map(([k, a, b, l]) => k === 'association' ? [k, b, a] : [k, a, b, l] as Link) }, 'x')],
  rules: ['uc.include-shared'],
  fromReference: true,
  checks: [
    { id: 'R1', label: '需求 R1：讀者可以自己借書', check: 'edge', kind: 'association', from: '讀者', to: '借書' },
    { id: 'R2', label: '需求 R2：每次借書都要先驗證身分', check: 'edge', kind: 'include', from: '借書', to: '驗證身分', hint: 'include 的箭頭從「一定會用到它」的使用案例指出去。' },
    { id: 'R3', label: '需求 R3：逾期歸還時，還書多一個繳交罰款的步驟', check: 'edge', kind: 'extend', from: '繳交罰款', to: '還書', edgeLabel: '逾期歸還' },
    { id: 'R4', label: '需求 R4：借書由讀者自助完成，館員不經手', check: 'no-edge', kind: 'association', from: '館員', to: '借書' },
    { id: 'R5', label: '需求 R5：系統只有讀者與館員兩種使用者', check: 'count', of: 'node', kind: 'actor', min: 2, max: 2 },
    { id: 'R6', label: '需求 R6：寫出每個 extend 發生的條件', check: 'rule', rule: 'uc.extend-condition' },
    { id: 'R7', label: '需求 R7：管理館藏是館員在系統裡的工作', check: 'node', name: '管理館藏', kind: 'use-case', in: SYSTEM },
  ],
  mistakes: [
    { diagram: library(LINKS, { actors: ['讀者'], actorsInside: ['館員'] }), rule: 'uc.actor-outside', why: '館員是系統外部的人，不是系統的一部分，要畫在邊界外。' },
    { diagram: library([...without('include 借書 驗證身分'), ['include', '驗證身分', '借書']]), rule: 'R2', why: 'include 的方向反了：是借書一定會用到驗證身分。' },
    { diagram: library([...without('extend 繳交罰款 還書'), ['include', '還書', '繳交罰款']]), rule: 'R3', why: '繳交罰款只在逾期時才發生，是 extend 而不是 include。' },
    { diagram: library(LINKS, { inside: CASES.filter(c => c !== '繳交罰款'), outside: ['繳交罰款'] }), rule: 'uc.boundary', why: '繳交罰款是系統提供的功能，要畫在系統邊界內。' },
    { diagram: library(without('association 館員 管理館藏'), { actors: ['讀者'] }), rule: 'uc.orphan', why: '刪掉館員之後，沒有人能觸發管理館藏。' },
    { diagram: ucDiagram({ boundary: SYSTEM, actors: ACTORS, inside: [...CASES, '借閱紀錄'], links: [...LINKS, ['association', '讀者', '借閱紀錄']] }), rule: 'distractor:借閱紀錄', why: '借閱紀錄是系統保存的資料，不是使用者要系統完成的事。' },
    { diagram: library([...without('extend 繳交罰款 還書'), ['extend', '繳交罰款', '還書']]), rule: 'R6', why: 'extend 沒有寫出條件，讀者看不出什麼時候才要繳罰款。' },
    { diagram: library(without('include 續借 驗證身分')), rule: 'uc.include-shared', why: '續借也要驗證身分；只剩一處 include 時，本課的規則要求把它寫回流程裡。' },
    { diagram: library([...LINKS, ['include', '驗證身分', '借書']]), rule: 'uc.include-cycle', why: '借書與驗證身分互相 include，形成循環。' },
    { diagram: library([...LINKS, ['association', '讀者', '借書']]), rule: 'model.duplicate-edge', why: '同一條關聯畫了兩次。' },
    { diagram: library([...LINKS, ['association', '館員', '借書']]), rule: 'R4', why: '借書是讀者自助完成，館員不參與。' },
    { diagram: ucDiagram({ boundary: SYSTEM, actors: ['館員'], inside: ['讀者', ...CASES], links: [['association', '館員', '管理館藏'], ...LINKS.slice(4)] }),
      rule: 'ref:node:讀者', why: '讀者是使用系統的人，是參與者，不是使用案例。' },
  ],
});

/** A cafeteria ordering system: 點餐 and 付款 both include 驗證學生證; 使用優惠券 extends 付款 when there is a coupon. */
export const cafeteria = (): ModelDiagramExample => ({
  id: 'uc-cafeteria', title: '校園餐廳點餐系統的使用案例圖', description: '學生點餐與付款，店員準備餐點；點餐與付款都會驗證學生證，有優惠券時付款多一個使用優惠券的步驟。',
  diagram: ucDiagram({ boundary: '校園餐廳點餐系統', actors: ['學生', '店員'], inside: ['點餐', '付款', '驗證學生證', '使用優惠券', '準備餐點'],
    links: [['association', '學生', '點餐'], ['association', '學生', '付款'], ['association', '店員', '準備餐點'], ['include', '點餐', '驗證學生證'],
      ['include', '付款', '驗證學生證'], ['extend', '使用優惠券', '付款', '有優惠券']] }),
});
/** Generalization: 學生 and 教職員 are kinds of 使用者 (sharing 查詢課表); 加選 is a kind of 選課. */
export const generalization = (): ModelDiagramExample => ({
  id: 'uc-generalization', title: '一般化：參與者與使用案例都可以有「一種」關係', description: '學生與教職員都是使用者，所以都能查詢課表；加選是選課的一種。',
  diagram: ucDiagram({ boundary: '選課系統', actors: ['使用者', '學生', '教職員'], inside: ['查詢課表', '選課', '加選', '開課'],
    links: [['generalization', '學生', '使用者'], ['generalization', '教職員', '使用者'], ['association', '使用者', '查詢課表'],
      ['association', '學生', '選課'], ['association', '教職員', '開課'], ['generalization', '加選', '選課']] }),
});
/** On purpose: 館員 inside the boundary (UML's rule) and 列印收據 reached by nobody (the lesson's rule). */
export const wrong = (): ModelDiagramExample => ({
  id: 'uc-wrong', title: '兩個常見的錯誤', description: '館員被畫進系統邊界裡；列印收據沒有任何參與者能觸發。', shows: ['uc.actor-outside', 'uc.orphan'],
  diagram: ucDiagram({ boundary: SYSTEM, actors: ['讀者'], actorsInside: ['館員'], inside: ['借書', '管理館藏', '列印收據'],
    links: [['association', '讀者', '借書'], ['association', '館員', '管理館藏']] }),
});
export const modelContent = (): ModelLessonContent => ({ diagrams: [cafeteria(), generalization(), wrong()], exercises: [exercise()] });

/** The use-case description of 借書: the main flow to order, and the other parts of the description to classify. */
export const flowContent = (): CaseLessonContent => ({
  scenarios: [{ id: 'borrow-flow', title: '使用案例描述：借書', description: '自助借書機上「借書」的使用案例描述，句子已經打散。',
    cards: [
      { id: 'm1', text: '讀者在自助借書機刷借書證' }, { id: 'm2', text: '系統驗證讀者身分' }, { id: 'm3', text: '讀者放上要借的書' },
      { id: 'm4', text: '系統記錄借閱並計算到期日' }, { id: 'm5', text: '系統印出借閱收據' },
      { id: 'c1', text: '讀者持有有效的借書證' }, { id: 'c2', text: '借閱紀錄已建立，書的狀態改為借出' },
      { id: 'f1', text: '借書證已停用：系統拒絕借書，請讀者洽館員' }, { id: 'f2', text: '讀者忘記帶借書證：改用手機條碼登入後繼續' },
      { id: 'f3', text: '一次借超過五本：系統只借前五本並提示上限' },
    ] }],
  exercises: [
    { id: 'x-main-flow', kind: 'order', scenario: 'borrow-flow', title: '排出主要流程', statement: '把借書的主要流程排成正確的順序。', items: ['m3', 'm1', 'm5', 'm2', 'm4'],
      before: [['m1', 'm2'], ['m2', 'm3'], ['m3', 'm4'], ['m4', 'm5']], hints: ['先確認是誰，才能借書。'], explanation: '刷證、驗證、放書、記錄、印收據。',
      mistakes: [{ answer: { order: 'm1,m2,m4,m3,m5' }, rule: 'order.before', why: '書還沒放上就記錄借閱。' }] },
    { id: 'x-flow-parts', kind: 'classify', scenario: 'borrow-flow', title: '描述的其他部分', statement: '把每個句子歸到前置條件、替代流程、例外流程或後置條件。',
      items: ['c1', 'c2', 'f1', 'f2', 'f3'], categories: [{ id: 'pre', label: '前置條件' }, { id: 'alt', label: '替代流程' }, { id: 'exc', label: '例外流程' }, { id: 'post', label: '後置條件' }],
      answer: { c1: 'pre', c2: 'post', f1: 'exc', f2: 'alt', f3: 'alt' }, hints: ['替代流程最後仍達成目標；例外流程沒有達成。'], explanation: '停用的借書證讓借書失敗，是例外流程；改用條碼與只借五本仍借到書，是替代流程。',
      mistakes: [{ answer: { c1: 'pre', c2: 'post', f1: 'alt', f2: 'alt', f3: 'alt' }, rule: 'classify.category', why: '借書證停用時借書失敗，不是替代流程。' }] },
  ],
});

const show = (id: string) => ({ type: 'example' as const, id });
/** A synthetic SA06 (use-case modeling) lesson: model-diagram and case-analysis; passes validateContent and the publish gate. */
export const modelLesson = (): LessonContent => ({
  lessonId: 'SA06', motivation: '需求寫成一長串句子時，很難看出誰會使用系統、系統的範圍到哪裡；使用案例圖把參與者、系統邊界與使用案例畫在一起，讓團隊一眼對齊範圍。',
  sections: [
    { id: 'actors', title: '參與者、系統邊界與使用案例', blocks: [
      { type: 'p', text: '參與者是系統外部、會使用系統的人或其他系統；使用案例是參與者要系統完成的一件有意義的事；系統邊界框出這個系統負責的範圍。同一個人可能扮演不同的參與者角色。' },
      show('uc-cafeteria'), show('uc-generalization') ] },
    { id: 'include-extend', title: 'include／extend 與常見錯誤', blocks: [
      { type: 'p', text: 'include 表示基礎使用案例每次都一定會執行被包含的步驟；extend 表示只在某個條件成立時，擴充的使用案例才會插入基礎使用案例。箭頭的方向不同，是最常見的錯誤之一。' },
      show('uc-wrong') ] },
    { id: 'description', title: '使用案例描述：主要與替代流程', blocks: [
      { type: 'p', text: '使用案例描述寫出前置與後置條件、主要流程，以及替代流程與例外流程。替代流程最後仍達成目標，例外流程則沒有；它們都要接回主要流程的某一步。' },
      show('borrow-flow') ] },
  ],
  examples: [],
  quiz: [
    { id: 'q1', prompt: '每次借書都一定要先驗證身分，借書與驗證身分之間是哪一種關係？', options: ['借書 include 驗證身分', '驗證身分 extend 借書', '借書 extend 驗證身分'], answer: 0, explanation: '每次都一定會執行的共同步驟用 include，箭頭從借書指向驗證身分。' },
    { id: 'q2', prompt: '參與者應該畫在哪裡？', options: ['系統邊界外', '系統邊界內', '邊界的線上'], answer: 0, explanation: '參與者代表系統外部的人或其他系統，所以畫在系統邊界外，以關聯連到使用案例。' },
    { id: 'q3', prompt: '替代流程與例外流程的差別是什麼？', options: ['替代流程最後仍達成目標，例外流程沒有', '兩者完全相同', '例外流程一定比較長'], answer: 0, explanation: '替代流程換一條路仍完成使用案例的目標；例外流程因為錯誤或條件不符而沒有完成。' },
    { id: 'q4', prompt: '「借閱紀錄」適合畫成使用案例嗎？', options: ['不適合，它是資料', '適合，它是參與者', '適合，它是系統邊界'], answer: 0, explanation: '使用案例是參與者要系統完成的事；借閱紀錄是系統保存的資料，屬於資料模型而不是使用案例圖。' },
  ],
  exercises: [],
  models: modelContent(),
  cases: flowContent(),
});

/** The lesson's metadata: SA06's outline from the blueprint, built by saFromBlueprint (MD1 and CA1 are built). */
export function modelMeta(): LessonMeta {
  const o = saFromBlueprint('SA06', '以圖書借閱系統畫出使用案例圖並撰寫使用案例描述（測試用大綱）。', 55);
  return { lessonId: 'SA06', islandId: 'systems-analysis', slug: o.slug, title: o.title, summary: o.summary, learningObjectives: o.objectives,
    difficulty: o.difficulty, estimatedMinutes: o.minutes, prerequisites: o.prerequisites, concepts: o.concepts, apcsRelevance: o.apcs, supportedLanguages: [],
    visualizationType: o.visualization, lessonStatus: 'complete', version: '1.0.0', capabilities: o.capabilities, activity: o.activity };
}
