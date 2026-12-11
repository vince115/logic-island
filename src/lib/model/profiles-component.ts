import type { NotationProfile } from './profiles';

/*
 * MD6: the notation of architecture diagrams, kept beside profiles.ts (which holds the others) so each file stays
 * short. Plain literals only, like profiles.ts: nothing runs at import.
 */

/** The parts a system is built of: what calls, reads, writes, publishes and subscribes. */
const SOFTWARE = ['component', 'service', 'model', 'view', 'controller', 'container', 'system'] as const;
const CALLERS = ['component', 'service', 'model', 'view', 'controller', 'container', 'system', 'external-system'] as const;
/** A call may be drawn to or from a data store too, so comp.ends can say what to draw instead. */
const ANY = ['component', 'service', 'model', 'view', 'controller', 'container', 'system', 'external-system', 'database', 'queue'] as const;
const FILTERS = ['component', 'service', 'container'] as const;
const says = (label?: string) => label ? `：${label}` : '';

/**
 * The site's architecture diagram (§5.2): UML's component diagram with the relationships told apart, and C4's context
 * and container views (`view`; a container diagram `refines` the system of a context diagram). Layers are drawn from
 * top to bottom in the order of `groups`; the boundary is the system a container diagram opens. Every relationship
 * points from the element that starts it. Not in the subset: ports and provided or required interfaces, deployment
 * diagrams, C4's component and code views.
 */
export const COMPONENT_PROFILE: NotationProfile = {
  name: '架構圖',
  standard: 'UML 與 C4',
  nodes: { component: '元件', service: '服務', model: '模型', view: '畫面', controller: '控制器', database: '資料庫', queue: '佇列', person: '人物', system: '系統', 'external-system': '外部系統', container: '容器' },
  groups: { layer: { label: '層', max: 6, ordered: true }, boundary: { label: '系統邊界', max: 1 } },
  edges: {
    use: { label: '使用', directed: true, kinded: true, labelName: '說明', labelOptional: true, option: '人物操作系統或它的一部分', roles: ['人物', '被使用的'],
      ends: [], joins: [['person'], CALLERS], endsText: '從人物連到系統、外部系統或它們的一部分',
      sentence: (a, b, label) => `${a}使用${b}${says(label)}。` },
    call: { label: '呼叫', directed: true, kinded: true, labelName: '說明', labelOptional: true, option: '要對方做事，等它的結果', roles: ['呼叫的', '被呼叫的'],
      ends: [], joins: [ANY, ANY], endsText: '連接系統的各個部分與外部系統',
      sentence: (a, b, label) => `${a}呼叫${b}${says(label)}。` },
    read: { label: '讀取', directed: true, kinded: true, labelName: '說明', labelOptional: true, option: '從資料庫取出資料', roles: ['讀取的', '資料庫'],
      ends: [], joins: [SOFTWARE, ['database']], endsText: '從系統的一個部分連到資料庫',
      sentence: (a, b, label) => `${a}從${b}讀取資料${says(label)}。` },
    write: { label: '寫入', directed: true, kinded: true, labelName: '說明', labelOptional: true, option: '把資料存進資料庫', roles: ['寫入的', '資料庫'],
      ends: [], joins: [SOFTWARE, ['database']], endsText: '從系統的一個部分連到資料庫',
      sentence: (a, b, label) => `${a}把資料寫入${b}${says(label)}。` },
    publish: { label: '發布', directed: true, kinded: true, labelName: '說明', labelOptional: true, byLabel: true, option: '把事件放進佇列，不等誰來處理', roles: ['發布的', '佇列'],
      ends: [], joins: [CALLERS, ['queue']], endsText: '從系統的一個部分或外部系統連到佇列',
      sentence: (a, b, label) => `${a}把事件${label ? `「${label}」` : ''}發布到${b}。` },
    subscribe: { label: '訂閱', directed: true, kinded: true, labelName: '說明', labelOptional: true, byLabel: true, option: '佇列裡有事件時來處理', roles: ['訂閱的', '佇列'],
      ends: [], joins: [CALLERS, ['queue']], endsText: '從系統的一個部分或外部系統連到佇列',
      sentence: (a, b, label) => `${a}訂閱${b}的事件${label ? `「${label}」` : ''}。` },
    pipe: { label: '管線', directed: true, kinded: true, labelName: '說明', labelOptional: true, option: '輸出直接送進下一個過濾器', roles: ['上一個', '下一個'],
      ends: [], joins: [FILTERS, FILTERS], endsText: '連接兩個元件、服務或容器',
      sentence: (a, b, label) => `${a}的輸出經由管線送進${b}${says(label)}。` },
  },
  rules: ['comp.ends', 'comp.duplicate', 'model.duplicate-edge', 'c4.context', 'c4.container', 'c4.refine',
    'style.layered', 'style.layered-strict', 'style.mvc', 'style.pipeline', 'style.events-via-queue', 'style.own-database'],
  insideByDefault: ['component', 'service', 'model', 'view', 'controller', 'database', 'queue', 'container'],
  placeOnAdd: true,
  kindsFromTerms: true,
  pathEdges: ['use', 'call', 'read', 'write', 'publish', 'pipe'],
  layout: 'layered',
  layoutRoots: ['person'],
  turned: ['subscribe'],
  labelColumns: 'straight',
  reference: '種類、所在的層或邊界、方向與說明',
};
