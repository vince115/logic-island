import type { LessonContent, LessonMeta } from '@/content/curriculum/schema';
import { saFromBlueprint } from '@/content/curriculum/lessons';
import type { ModelDiagram, ModelDiagramExample, ModelEdge, ModelExercise, ModelGroup, ModelLessonContent, ModelNode } from '@/lib/model/types';

/*
 * MD2: BPMN and DFD data checked by hand (docs/curriculum/SA0_MODEL_DIAGRAM_CAPABILITY.md, "MD2 實作紀錄"), and a
 * synthetic SA07-shaped lesson (process modeling: a BPMN exercise with a pool and two lanes, and a level-1 DFD exercise
 * beside its fixed context diagram) that passes validateContent and the publish gate. No real lesson file uses it, and
 * it is never registered in the curriculum.
 */

type Link = [kind: string, from: string, to: string, label?: string];

/**
 * A BPMN diagram from names: pools (each with its lanes, or none), elements [kind, name, the lane or pool they are in],
 * and flows by name. Ids: groups `${prefix}g1…` (a pool, then its lanes), elements `${prefix}n1…`, flows `${prefix}e1…`.
 */
export function bpmn(spec: { pools?: [name: string, lanes?: string[]][]; lanes?: string[]; nodes: [kind: string, name: string, where?: string][]; links?: Link[] }, prefix = ''): ModelDiagram {
  const groups: ModelGroup[] = [];
  const group = (g: Omit<ModelGroup, 'id'>) => { const x = { id: `${prefix}g${groups.length + 1}`, ...g }; groups.push(x); return x; };
  for (const [name, lanes] of spec.pools ?? []) { const pool = group({ kind: 'pool', name }); for (const lane of lanes ?? []) group({ kind: 'lane', name: lane, in: pool.id }); }
  for (const lane of spec.lanes ?? []) group({ kind: 'lane', name: lane });
  const groupId = (name: string) => groups.find(g => g.name === name)?.id ?? `missing:${name}`;
  const nodes: ModelNode[] = spec.nodes.map(([kind, name, where], i) => ({ id: `${prefix}n${i + 1}`, kind, name, ...where ? { in: groupId(where) } : {} }));
  return { notation: 'bpmn', nodes, edges: links(nodes, spec.links ?? [], prefix), ...groups.length ? { groups } : {} };
}

/** A DFD from names: elements [kind, name] and data flows by name (ids `${prefix}n1…`, `${prefix}e1…`). */
export function dfd(spec: { nodes: [kind: string, name: string][]; links?: Link[]; refines?: { diagram: string; node: string }; view?: 'context' }, prefix = ''): ModelDiagram {
  const nodes: ModelNode[] = spec.nodes.map(([kind, name], i) => ({ id: `${prefix}n${i + 1}`, kind, name }));
  return { notation: 'dfd', nodes, edges: links(nodes, spec.links ?? [], prefix), ...spec.refines ? { refines: spec.refines } : {}, ...spec.view ? { view: spec.view } : {} };
}

function links(nodes: readonly ModelNode[], list: readonly Link[], prefix: string): ModelEdge[] {
  const id = (name: string) => nodes.find(n => n.name === name)?.id ?? `missing:${name}`;
  return list.map(([kind, from, to, label], i) => ({ id: `${prefix}e${i + 1}`, kind, from: id(from), to: id(to), ...label ? { label } : {} }));
}

// ---- BPMN: the web shop's order handling (網路商店) ---------------------------------------------------------------
/**
 * An order arrives (業務), stock is checked, and an exclusive gateway splits: with stock, the warehouse picks the goods,
 * then packing (倉庫) and invoicing (業務) run in parallel and are joined before shipping; without stock, the customer is
 * told. Both branches meet at an exclusive merge before the end. Splits pair with merges of their kind; nothing loops.
 */
export const ORDER_NODES: [string, string, string][] = [
  ['start', '收到訂單', '業務'], ['task', '確認庫存', '業務'], ['xor', '庫存足夠？', '業務'], ['task', '通知缺貨', '業務'], ['task', '揀貨', '倉庫'],
  ['and', '同時準備', '倉庫'], ['task', '包裝', '倉庫'], ['task', '開立發票', '業務'], ['and', '準備完成', '倉庫'], ['task', '寄出商品', '倉庫'],
  ['xor', '處理完畢', '業務'], ['end', '訂單完成', '業務'],
];
export const ORDER_LINKS: Link[] = [
  ['sequence', '收到訂單', '確認庫存'], ['sequence', '確認庫存', '庫存足夠？'], ['sequence', '庫存足夠？', '揀貨', '有庫存'], ['sequence', '庫存足夠？', '通知缺貨', '缺貨'],
  ['sequence', '揀貨', '同時準備'], ['sequence', '同時準備', '包裝'], ['sequence', '同時準備', '開立發票'], ['sequence', '包裝', '準備完成'],
  ['sequence', '開立發票', '準備完成'], ['sequence', '準備完成', '寄出商品'], ['sequence', '寄出商品', '處理完畢'], ['sequence', '通知缺貨', '處理完畢'],
  ['sequence', '處理完畢', '訂單完成'],
];
export const SHOP: [string, string[]][] = [['網路商店', ['業務', '倉庫']]];
export const order = (patch: { nodes?: [string, string, string][]; links?: Link[] } = {}, prefix = '') =>
  bpmn({ pools: SHOP, nodes: patch.nodes ?? ORDER_NODES, links: patch.links ?? ORDER_LINKS }, prefix);
/** The order flow with one link replaced (by its from and to names), or removed (`undefined`). */
export const orderWith = (from: string, to: string, replacement?: Link) =>
  order({ links: ORDER_LINKS.flatMap(l => l[1] === from && l[2] === to ? replacement ? [replacement] : [] : [l]) });

/** Two pools without lanes and two message flows between them (the customer's order and the parcel). */
export const purchase = (): ModelDiagramExample => ({
  id: 'bpmn-purchase', title: '兩個池之間的訊息流', description: '顧客與網路商店是兩個參與者，各畫成一個池；池裡用順序流，池與池之間只用虛線的訊息流。',
  diagram: bpmn({ pools: [['顧客'], ['網路商店']], nodes: [
    ['start', '想買書', '顧客'], ['task', '下訂單', '顧客'], ['task', '收貨', '顧客'], ['end', '完成購買', '顧客'],
    ['start', '收到訂單', '網路商店'], ['task', '寄出商品', '網路商店'], ['end', '訂單結案', '網路商店'],
  ], links: [
    ['sequence', '想買書', '下訂單'], ['sequence', '下訂單', '收貨'], ['sequence', '收貨', '完成購買'],
    ['sequence', '收到訂單', '寄出商品'], ['sequence', '寄出商品', '訂單結案'],
    ['message', '下訂單', '收到訂單', '訂單'], ['message', '寄出商品', '收貨', '商品'],
  ] }, 'p'),
});

/** An exclusive split joined by a parallel merge: the one rule it breaks is flow.pairing. */
export const unpaired = (): ModelDiagramExample => ({
  id: 'bpmn-unpaired', title: '錯誤示範：互斥分歧配上平行合併', description: '互斥閘道只會走其中一條分支，平行合併卻要等每一條分支都到，流程會卡在合併前面。',
  diagram: bpmn({ nodes: [['start', '收到申請'], ['xor', '資料齊全？'], ['task', '受理'], ['task', '退件'], ['and', '結束處理'], ['end', '申請結案']], links: [
    ['sequence', '收到申請', '資料齊全？'], ['sequence', '資料齊全？', '受理', '齊全'], ['sequence', '資料齊全？', '退件', '不齊全'],
    ['sequence', '受理', '結束處理'], ['sequence', '退件', '結束處理'], ['sequence', '結束處理', '申請結案'],
  ] }, 'u'),
  shows: ['flow.pairing'],
});

// ---- DFD: the online order system (線上訂單系統) --------------------------------------------------------------------
export const CONTEXT_NODES: [string, string][] = [['process', '線上訂單系統'], ['external', '顧客'], ['external', '金流公司'], ['external', '物流公司']];
export const CONTEXT_LINKS: Link[] = [
  ['flow', '顧客', '線上訂單系統', '訂單'], ['flow', '線上訂單系統', '顧客', '訂單確認'], ['flow', '線上訂單系統', '金流公司', '付款請求'],
  ['flow', '金流公司', '線上訂單系統', '付款結果'], ['flow', '線上訂單系統', '物流公司', '出貨單'],
];
/** The context diagram (level 0): the system as one process (`${prefix}n1`) and the three external entities. */
export const context = (prefix = 'c') => dfd({ view: 'context', nodes: CONTEXT_NODES, links: CONTEXT_LINKS }, prefix);

export const LEVEL1_NODES: [string, string][] = [
  ['process', '接收訂單'], ['process', '處理付款'], ['process', '安排出貨'], ['store', '訂單檔'], ['external', '顧客'], ['external', '金流公司'], ['external', '物流公司'],
];
export const LEVEL1_LINKS: Link[] = [
  ['flow', '顧客', '接收訂單', '訂單'], ['flow', '接收訂單', '訂單檔', '新訂單'], ['flow', '接收訂單', '處理付款', '應付金額'],
  ['flow', '處理付款', '金流公司', '付款請求'], ['flow', '金流公司', '處理付款', '付款結果'], ['flow', '處理付款', '訂單檔', '付款狀態'],
  ['flow', '訂單檔', '安排出貨', '已付款訂單'], ['flow', '安排出貨', '物流公司', '出貨單'], ['flow', '安排出貨', '顧客', '訂單確認'],
];
/**
 * The level-1 decomposition of 線上訂單系統: processes 1 接收訂單, 2 處理付款, 3 安排出貨 and data store D1 訂單檔 (local to
 * the decomposition, so not on the boundary). Its boundary flows are the context diagram's five, by data, direction and
 * external entity. `refines`: the diagram id the context diagram has where it is used.
 */
export const level1 = (refines: string, patch: { nodes?: [string, string][]; links?: Link[] } = {}, prefix = '') =>
  dfd({ refines: { diagram: refines, node: 'cn1' }, nodes: patch.nodes ?? LEVEL1_NODES, links: patch.links ?? LEVEL1_LINKS }, prefix);
export const level1With = (refines: string, from: string, to: string, replacement?: Link) =>
  level1(refines, { links: LEVEL1_LINKS.flatMap(l => l[1] === from && l[2] === to ? replacement ? [replacement] : [] : [l]) });

export const FIXED = 'order-context';

export const dfdExamples = (): ModelDiagramExample[] => [
  { id: 'dfd-context', title: '線上訂單系統的環境圖', description: '環境圖（第 0 層）把整個系統畫成一個處理，只畫它與外部實體之間的資料流，不畫資料儲存。', diagram: context() },
  { id: 'dfd-level1', title: '第 1 層 DFD', description: '把環境圖唯一的處理拆成三個處理與一個資料儲存；邊界上的資料流與環境圖逐條相同。', diagram: level1('dfd-context', {}, 'l') },
  { id: 'dfd-unbalanced', title: '錯誤示範：少了一條資料流', description: '環境圖有送給顧客的「訂單確認」，分解圖卻沒有畫出來，兩層不平衡。',
    diagram: level1('dfd-context', { links: LEVEL1_LINKS.filter(l => l[3] !== '訂單確認') }, 'b'), shows: ['dfd.balance'] },
];

// ---- the exercises -----------------------------------------------------------------------------------------------
export const orderTerms = () => [
  { name: '網路商店', kinds: ['pool'] }, { name: '業務', kinds: ['lane'] }, { name: '倉庫', kinds: ['lane'] }, { name: '財務', kinds: ['lane'] },
  { name: '收到訂單', kinds: ['start'] }, { name: '訂單完成', kinds: ['end'] },
  ...['確認庫存', '通知缺貨', '揀貨', '包裝', '開立發票', '寄出商品', '顧客滿意度調查'].map(name => ({ name, kinds: ['task'] })),
  ...['庫存足夠？', '同時準備', '準備完成', '處理完畢'].map(name => ({ name, kinds: ['xor', 'and'] })),
];

/** The BPMN exercise: draw the order handling with the pool, its two lanes, both gateways and their merges. */
export const bpmnExercise = (): ModelExercise => ({
  id: 'x-order-bpmn', kind: 'build', title: '畫出訂單處理的 BPMN 圖', statement: '「網路商店」池裡有「業務」與「倉庫」兩條泳道。業務收到訂單後確認庫存：有庫存時倉庫先揀貨，再同時進行包裝（倉庫）與開立發票（業務），兩件都完成才寄出商品；缺貨時由業務通知顧客。兩種結果最後都走到「訂單完成」。',
  hints: ['先畫池與泳道，再把每個元素放進負責它的泳道。', '「同時進行」的兩件工作用平行閘道分歧，也要用平行閘道收回。', '有庫存與缺貨是互斥閘道的兩條分支，兩條分支最後以互斥閘道合併。'],
  explanation: '庫存的判斷是互斥分歧，以互斥合併「處理完畢」收回；包裝與開立發票是平行分歧，以平行合併「準備完成」收回，兩件都做完才寄出商品。',
  terms: orderTerms(), labels: ['有庫存', '缺貨'],
  starter: bpmn({ pools: SHOP, nodes: [['start', '收到訂單', '業務']] }),
  solution: order(),
  alternatives: [orderWith('庫存足夠？', '通知缺貨', ['sequence', '庫存足夠？', '通知缺貨'])],
  checks: [
    { id: 'lanes', check: 'node', name: '倉庫', kind: 'lane', in: '網路商店', label: '「倉庫」是「網路商店」池裡的一條泳道' },
    { id: 'start', check: 'node', name: '收到訂單', kind: 'start', in: '業務', label: '「收到訂單」是開始事件，在「業務」泳道' },
    { id: 'pick', check: 'node', name: '揀貨', kind: 'task', in: '倉庫', label: '「揀貨」是「倉庫」泳道的工作' },
    { id: 'pack', check: 'node', name: '包裝', kind: 'task', in: '倉庫', label: '「包裝」是「倉庫」泳道的工作' },
    { id: 'invoice', check: 'node', name: '開立發票', kind: 'task', in: '業務', label: '「開立發票」是「業務」泳道的工作' },
    { id: 'stock-gate', check: 'node', name: '庫存足夠？', kind: 'xor', label: '「庫存足夠？」是互斥閘道' },
    { id: 'parallel', check: 'node', name: '同時準備', kind: 'and', label: '「同時準備」是平行閘道' },
    { id: 'stock-yes', check: 'edge', kind: 'sequence', from: '庫存足夠？', to: '揀貨', edgeLabel: '有庫存', label: '有庫存時從「庫存足夠？」走到「揀貨」' },
    { id: 'ship-path', check: 'path', from: '收到訂單', to: '寄出商品', via: '揀貨', label: '從「收到訂單」經過「揀貨」走得到「寄出商品」' },
    { id: 'shortage-path', check: 'path', from: '收到訂單', to: '訂單完成', via: '通知缺貨', label: '缺貨時通知顧客，也走得到「訂單完成」' },
    { id: 'no-ship-after-shortage', check: 'no-path', from: '通知缺貨', to: '寄出商品', label: '通知缺貨之後不會寄出商品' },
    { id: 'joined', check: 'no-path', from: '同時準備', to: '寄出商品', avoid: '準備完成', label: '從「同時準備」到「寄出商品」都要經過「準備完成」' },
    { id: 'pack-branch', check: 'path', from: '同時準備', to: '準備完成', via: '包裝', label: '「包裝」是平行分支之一' },
    { id: 'invoice-branch', check: 'path', from: '同時準備', to: '準備完成', via: '開立發票', label: '「開立發票」是平行分支之一' },
  ],
  mistakes: [
    { diagram: order({ nodes: ORDER_NODES.map(n => n[1] === '準備完成' ? ['xor', n[1], n[2]] : n) }), rule: 'flow.pairing', why: '用互斥閘道收回平行分支：互斥合併不等待，寄出商品會執行兩次。' },
    { diagram: orderWith('揀貨', '同時準備', ['sequence', '揀貨', '同時準備', '有庫存']), rule: 'flow.condition-use', why: '條件寫在工作之後的順序流上，而不是互斥閘道的分歧上。' },
    { diagram: { ...order(), nodes: order().nodes.map(n => n.name === '開立發票' ? { ...n, in: 'g1' } : n) }, rule: 'bpmn.lane', why: '「開立發票」直接放在池裡，看不出由誰負責。' },
    { diagram: order({ links: ORDER_LINKS.map(l => l[2] === '揀貨' ? [l[0], l[1], l[2], '缺貨'] as Link : l[2] === '通知缺貨' ? [l[0], l[1], l[2], '有庫存'] as Link : l) }), rule: 'stock-yes', why: '兩條分支的條件寫反了。' },
    { diagram: orderWith('通知缺貨', '處理完畢', ['sequence', '通知缺貨', '揀貨']), rule: 'no-ship-after-shortage', why: '通知缺貨之後又去揀貨，缺貨的訂單也會寄出。' },
    { diagram: order({ links: ORDER_LINKS.map(l => l[1] === '庫存足夠？' ? l.slice(0, 3) as Link : l) }), rule: 'flow.conditions', why: '互斥分歧的兩條流出都沒有寫條件，看不出各在什麼情況走。' },
    { diagram: orderWith('通知缺貨', '處理完畢'), rule: 'flow.dead-end', why: '通知缺貨之後沒有接回流程，走不到結束事件。' },
  ],
});

export const dfdTerms = () => [
  ...['接收訂單', '處理付款', '安排出貨'].map(name => ({ name, kinds: ['process'] })),
  { name: '訂單檔', kinds: ['store'] }, { name: '員工薪資檔', kinds: ['store'] },
  ...['顧客', '金流公司', '物流公司', '銀行'].map(name => ({ name, kinds: ['external'] })),
];
export const DFD_LABELS = ['訂單', '新訂單', '應付金額', '付款請求', '付款結果', '付款狀態', '已付款訂單', '出貨單', '訂單確認'];

/** The DFD exercise: decompose the context diagram (shown fixed) into a balanced level-1 DFD. */
export const dfdExercise = (): ModelExercise => ({
  id: 'x-order-dfd', kind: 'build', title: '把環境圖分解成第 1 層 DFD', statement: '旁邊是線上訂單系統的環境圖。把它唯一的處理拆成「接收訂單」「處理付款」「安排出貨」三個處理，加上資料儲存「訂單檔」：接收的訂單寫進訂單檔，付款狀態也寫進訂單檔，安排出貨從訂單檔讀出已付款的訂單。',
  hints: ['先畫出環境圖上的三個外部實體，邊界上的資料流要與環境圖逐條相同。', '每個處理都要有流入與流出；資料儲存要有處理寫入，也要有處理讀取。'],
  explanation: '分解圖邊界上的五條資料流（訂單、訂單確認、付款請求、付款結果、出貨單）與環境圖相同，所以兩層平衡；訂單檔只出現在第 1 層，是處理內部的資料，不算在邊界上。',
  terms: dfdTerms(), labels: DFD_LABELS, fixed: [{ id: FIXED, title: '線上訂單系統的環境圖（第 0 層）', diagram: context() }],
  starter: dfd({ refines: { diagram: FIXED, node: 'cn1' }, nodes: [['external', '顧客'], ['external', '金流公司'], ['external', '物流公司']] }),
  solution: level1(FIXED), rules: ['dfd.store-use'], fromReference: true,
  checks: [{ id: 'order-to-shipping', check: 'path', from: '顧客', to: '物流公司', via: '訂單檔', label: '顧客的訂單經過訂單檔，最後變成給物流公司的出貨單' }],
  mistakes: [
    { diagram: level1With(FIXED, '金流公司', '處理付款', ['flow', '處理付款', '金流公司', '付款結果']), rule: 'dfd.balance', why: '付款結果的方向畫反了。' },
    { diagram: level1With(FIXED, '安排出貨', '顧客'), rule: 'dfd.balance', why: '少了送給顧客的訂單確認，兩層不平衡。' },
    { diagram: level1(FIXED, { links: [...LEVEL1_LINKS, ['flow', '顧客', '訂單檔', '訂單']] }), rule: 'dfd.process-end', why: '顧客的資料不經過處理就直接寫進訂單檔。' },
    { diagram: level1(FIXED, { links: LEVEL1_LINKS.filter(l => l[1] !== '安排出貨') }), rule: 'dfd.black-hole', why: '安排出貨只有流入、沒有流出。' },
    { diagram: level1(FIXED, { nodes: LEVEL1_NODES.map(n => n[1] === '金流公司' ? ['external', '銀行'] : n), links: LEVEL1_LINKS.map(l => l.map(x => x === '金流公司' ? '銀行' : x) as Link) }), rule: 'dfd.new-external', why: '第 1 層多了環境圖沒有的外部實體。' },
    { diagram: level1With(FIXED, '訂單檔', '安排出貨', ['flow', '處理付款', '安排出貨', '已付款訂單']), rule: 'dfd.store-use', why: '訂單檔只有寫入、沒有處理讀取。' },
  ],
});

export const flowModelContent = (): ModelLessonContent => ({ diagrams: [...dfdExamples(), purchase(), unpaired()], exercises: [dfdExercise(), bpmnExercise()] });

const show = (id: string) => ({ type: 'example' as const, id });
/** A synthetic SA07 (process modeling) lesson on model-diagram alone; passes validateContent and the publish gate. */
export const flowLesson = (): LessonContent => ({
  lessonId: 'SA07', motivation: '同一個線上訂單流程，DFD 回答「資料從哪裡來、經過哪些處理、存在哪裡」，BPMN 回答「誰在什麼時候做哪一步、遇到什麼情況走哪條路」；兩種圖各看一面。',
  sections: [
    { id: 'dfd', title: '環境圖與 DFD 分層', blocks: [
      { type: 'p', text: '環境圖（第 0 層 DFD）把整個系統畫成一個處理，只畫它與外部實體之間的資料流。分解成第 1 層時，把這個處理拆成幾個編號的處理與資料儲存；分解圖邊界上的資料流要與上一層逐條相同，稱為平衡。' },
      show('dfd-context'), show('dfd-level1'), show('dfd-unbalanced') ] },
    { id: 'bpmn', title: 'BPMN 的事件、工作、閘道與泳道', blocks: [
      { type: 'p', text: 'BPMN 以開始與結束事件標出流程的起點與終點，工作是一個步驟，閘道決定分歧與合併：互斥閘道只走一條分支，平行閘道的分支同時進行。池代表一個參與者，泳道是池裡負責的角色；池與池之間用訊息流。' },
      show('bpmn-purchase'), show('bpmn-unpaired') ] },
    { id: 'compare', title: '何時用 DFD、何時用 BPMN', blocks: [
      { type: 'p', text: 'DFD 不畫順序與條件，適合看資料的來源、去向與資料儲存；BPMN 畫出順序、判斷與負責的泳道，適合討論現況與未來流程的改善。分析時常先畫環境圖確認範圍，再用 BPMN 描述現況與未來流程。' } ] },
  ],
  examples: [],
  quiz: [
    { id: 'q1', prompt: '環境圖（第 0 層 DFD）裡應該畫什麼？', options: ['整個系統一個處理與外部實體', '每個處理與資料儲存', '泳道與閘道'], answer: 0, explanation: '環境圖把整個系統畫成一個處理，只畫它與外部實體之間的資料流，資料儲存留到第 1 層。' },
    { id: 'q2', prompt: '一個處理只有流入、沒有流出，稱為什麼錯誤？', options: ['黑洞', '奇蹟', '平衡'], answer: 0, explanation: '只進不出的處理稱為黑洞；只出不進的處理稱為奇蹟，兩者都表示資料流畫錯或漏畫。' },
    { id: 'q3', prompt: '兩件工作要同時進行、都完成才繼續，應該用哪一種閘道？', options: ['平行閘道分歧，再以平行閘道合併', '互斥閘道分歧，再以平行閘道合併', '不用閘道'], answer: 0, explanation: '平行閘道的分支同時進行，平行合併等每一條分支都到齊才繼續；互斥閘道只走一條分支。' },
    { id: 'q4', prompt: '想討論誰負責哪一步、遇到缺貨時怎麼走，較適合哪一種圖？', options: ['BPMN', 'DFD', '環境圖'], answer: 0, explanation: 'BPMN 畫出順序、條件與泳道，看得出誰負責哪一步；DFD 不畫順序與條件，著重資料的流向。' },
  ],
  exercises: [],
  models: flowModelContent(),
});

/** The lesson's metadata: SA07's outline from the blueprint, built by saFromBlueprint (MD1 and MD2 are built). */
export function flowMeta(): LessonMeta {
  const o = saFromBlueprint('SA07', '以線上訂單畫出平衡的兩層 DFD 與含泳道的 BPMN 圖（測試用大綱）。', 60);
  return { lessonId: 'SA07', islandId: 'systems-analysis', slug: o.slug, title: o.title, summary: o.summary, learningObjectives: o.objectives,
    difficulty: o.difficulty, estimatedMinutes: o.minutes, prerequisites: o.prerequisites, concepts: o.concepts, apcsRelevance: o.apcs, supportedLanguages: [],
    visualizationType: o.visualization, lessonStatus: 'complete', version: '1.0.0', capabilities: o.capabilities, activity: o.activity };
}
