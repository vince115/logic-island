import { architecture } from '@/lib/model/build';
import type { ModelDiagram, ModelDiagramExample, ModelExercise, ModelLessonContent } from '@/lib/model/types';

/*
 * Synthetic lessons for MD6's notation (no published lesson uses them): a web shop drawn in every style the rules know,
 * and as C4's context and container diagrams. The tests change one thing at a time in them.
 */

type Spec = Parameters<typeof architecture>[0];
export const LAYERS = ['介面層', '業務層', '資料層'];
export const PARTS: Spec['nodes'] = [['component', '購物頁', '介面層'], ['component', '訂單管理', '業務層'], ['component', '庫存管理', '業務層'], ['component', '訂單存取', '資料層'], ['database', '訂單庫']];
export const CALLS: NonNullable<Spec['links']> = [['call', '購物頁', '訂單管理'], ['call', '訂單管理', '庫存管理'], ['call', '訂單管理', '訂單存取'], ['read', '訂單存取', '訂單庫'], ['write', '訂單存取', '訂單庫']];
/** The shop in three layers, the database outside them. */
export const layered = (over: Partial<Spec> = {}): ModelDiagram => architecture({ layers: LAYERS, nodes: PARTS, links: CALLS, ...over });
export const withCall = (...more: NonNullable<Spec['links']>): ModelDiagram => layered({ links: [...CALLS, ...more] });

export const SERVICES: Spec['nodes'] = [['service', '訂單服務'], ['queue', '訂單事件'], ['service', '出貨服務'], ['service', '通知服務'], ['database', '訂單庫'], ['database', '出貨庫']];
export const EVENTS: NonNullable<Spec['links']> = [['publish', '訂單服務', '訂單事件', '訂單成立'], ['subscribe', '出貨服務', '訂單事件', '訂單成立'], ['subscribe', '通知服務', '訂單事件', '訂單成立'], ['write', '訂單服務', '訂單庫'], ['write', '出貨服務', '出貨庫']];
/** The shop as services that pass events through a queue, each with a database of its own. */
export const services = (over: Partial<Spec> = {}): ModelDiagram => architecture({ nodes: SERVICES, links: EVENTS, ...over }, 's');

export const FILTERS: Spec['nodes'] = [['component', '讀檔'], ['component', '清理'], ['component', '統計'], ['component', '輸出']];
export const PIPES: NonNullable<Spec['links']> = [['pipe', '讀檔', '清理'], ['pipe', '清理', '統計'], ['pipe', '統計', '輸出']];
export const pipeline = (over: Partial<Spec> = {}): ModelDiagram => architecture({ nodes: FILTERS, links: PIPES, ...over }, 'p');

export const mvc = (...links: NonNullable<Spec['links']>): ModelDiagram => architecture({ nodes: [['view', '商品畫面'], ['controller', '購物控制器'], ['model', '購物車']], links }, 'm');

export const OUTSIDE: Spec['nodes'] = [['person', '顧客'], ['external-system', '金流服務'], ['external-system', '物流系統']];
/** The shop's context diagram: a customer uses it, it calls the payment service, and the carrier calls it. */
export const context = (over: Partial<Spec> = {}): ModelDiagram => architecture({ view: 'context', nodes: [['system', '網路商店'], ...OUTSIDE], links: [['use', '顧客', '網路商店', '購物'], ['call', '網路商店', '金流服務', '請款'], ['call', '物流系統', '網路商店']], ...over }, 'c');
export const SHOP = { diagram: 'shop-context', node: 'cn1' };
export const INSIDE: Spec['nodes'] = [['container', '購物網站', '網路商店'], ['container', '訂單API', '網路商店'], ['database', '商店庫', '網路商店'], ...OUTSIDE];
export const DEALS: NonNullable<Spec['links']> = [['use', '顧客', '購物網站'], ['call', '購物網站', '訂單API'], ['read', '訂單API', '商店庫'], ['call', '訂單API', '金流服務'], ['call', '物流系統', '訂單API']];
/** Its container diagram, inside the boundary that carries the system's name. */
export const containers = (over: Partial<Spec> = {}): ModelDiagram => architecture({ view: 'container', refines: SHOP, boundary: '網路商店', nodes: INSIDE, links: DEALS, ...over }, 'k');
export const CONTEXT = { 'shop-context': context() };

export const layeredExample = (over: Partial<ModelDiagramExample> = {}): ModelDiagramExample => ({ id: 'layered-example', title: '分層的商店', description: '三層的架構圖。', diagram: layered(), impact: ['訂單存取', '購物頁'], ...over });
export const contextExample = (over: Partial<ModelDiagramExample> = {}): ModelDiagramExample => ({ id: 'shop-context', title: '商店的脈絡圖', description: '脈絡圖。', diagram: context(), ...over });
export const containerExample = (over: Partial<ModelDiagramExample> = {}): ModelDiagramExample => ({ id: 'shop-containers', title: '商店的容器圖', description: '容器圖。', diagram: containers(), ...over });

/** The layered shop as an exercise, with the style's rules and what a change may affect. */
export function layeredExercise(over: Partial<ModelExercise> = {}): ModelExercise {
  return {
    id: 'layered-exercise', kind: 'build', title: '把商店分成三層', statement: '依需求畫出三層的架構圖。',
    terms: [...LAYERS.map(name => ({ name, kinds: ['layer'] })), ...PARTS.map(([kind, name]) => ({ name, kinds: [kind] })), { name: '員工', kinds: ['component'] }],
    rules: ['style.layered', 'style.layered-strict'],
    checks: [
      { id: 'q-way', label: '購物頁一定經過訂單管理才到得了訂單庫', check: 'no-path', from: '購物頁', to: '訂單庫', avoid: '訂單管理' },
      { id: 'q-impact', label: '改動購物頁不會影響別的元件', check: 'impact', of: '購物頁', is: [] },
      { id: 'q-change', label: '改動訂單存取會影響訂單管理與購物頁', check: 'impact', of: '訂單存取', is: ['訂單管理', '購物頁'], spares: ['庫存管理'] },
    ],
    fromReference: true,
    starter: layered({ nodes: PARTS.slice(0, 1), links: [] }),
    solution: layered(),
    hints: ['先決定每個元件在哪一層。'],
    explanation: '每一層只呼叫下面的層。',
    mistakes: [
      { diagram: withCall(['call', '訂單存取', '購物頁']), rule: 'style.layered', why: '下層呼叫了上層。' },
      { diagram: withCall(['call', '購物頁', '訂單存取']), rule: 'style.layered-strict', why: '介面層跳過了業務層。' },
      { diagram: withCall(['call', '訂單庫', '訂單存取']), rule: 'comp.ends', why: '資料庫不會主動呼叫。' },
      { diagram: withCall(['call', '庫存管理', '購物頁']), rule: 'q-impact', why: '改購物頁會影響庫存管理。' },
    ],
    ...over,
  };
}

/** The container diagram as an exercise, with the context diagram beside it. */
export function containerExercise(over: Partial<ModelExercise> = {}): ModelExercise {
  return {
    id: 'container-exercise', kind: 'build', title: '打開商店', statement: '依脈絡圖畫出容器圖。',
    terms: [{ name: '網路商店', kinds: ['boundary', 'system'] }, ...INSIDE.map(([kind, name]) => ({ name, kinds: [kind] })), { name: '供應商', kinds: ['external-system'] }],
    labels: ['購物', '請款'],
    checks: [{ id: 'q-site', label: '顧客使用購物網站', check: 'edge', kind: 'use', from: '顧客', to: '購物網站' }],
    fixed: [{ id: 'shop-context', title: '商店的脈絡圖', diagram: context() }],
    starter: containers({ nodes: [], links: [] }),
    solution: containers(),
    hints: ['脈絡圖上的每一個對象都還在。'],
    explanation: '兩張圖往來的對象與方向都相同。',
    mistakes: [
      { diagram: containers({ links: DEALS.filter(([, a]) => a !== '物流系統') }), rule: 'c4.refine', why: '少了物流系統。' },
      { diagram: containers({ nodes: INSIDE.map(([kind, name]) => [kind, name]) }), rule: 'c4.container', why: '容器畫在邊界外。' },
    ],
    ...over,
  };
}

export const layeredContent = (over: Partial<ModelExercise> = {}, example: Partial<ModelDiagramExample> = {}): ModelLessonContent => ({ diagrams: [layeredExample(example)], exercises: [layeredExercise(over)] });
export const c4Content = (over: Partial<ModelExercise> = {}, example: Partial<ModelDiagramExample> = {}): ModelLessonContent => ({ diagrams: [contextExample(), containerExample(example)], exercises: [containerExercise({ fixed: [{ id: 'fixed-context', title: '商店的脈絡圖', diagram: context() }], ...refined(), ...over })] });
/** The container exercise refining a fixed diagram of another id (an example and a fixed diagram may not share one). */
function refined(): Partial<ModelExercise> {
  const refines = { diagram: 'fixed-context', node: 'cn1' };
  return { starter: containers({ nodes: [], links: [], refines }), solution: containers({ refines }), mistakes: [{ diagram: containers({ refines, links: DEALS.slice(0, 4) }), rule: 'c4.refine', why: '少了物流系統。' }] };
}
