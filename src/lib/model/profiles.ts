import type { ModelDiagram, ModelNotation } from './types';

/*
 * MD1: notation profiles (§5.1). A profile says which kinds of element, group and relationship a notation has, which
 * kinds a relationship may join, and which rules it checks (rules.ts, use-case.ts). The editor offers only what the
 * profile allows; the checks, the layout and the text version read it. MD1 has the use-case profile (§5.2): actor and
 * use case, one system boundary, association, include, extend and generalization. MD2 adds BPMN (start and end
 * events, tasks, exclusive and parallel gateways, pools and lanes, sequence and message flows; flow-rules.ts) and DFD
 * (processes, data stores, external entities and named data flows, with levels; dfd.ts); MD3–MD6 add one profile each.
 * Plain object literals only: schema.ts (imported by client code) reaches this module, so nothing runs at import.
 */

/** MD2: what a sentence of the text version may need besides the two names: their kinds, and whether a flow is a gateway's default. */
export interface SentenceExtra { kinds?: readonly [string | undefined, string | undefined]; defaultFlow?: boolean }

export interface EdgeKindInfo {
  /** As the learner reads it: 關聯, include, extend, 一般化, 順序流, 資料流. */
  label: string;
  /** Whether the order of the two ends matters (an association's does not). */
  directed: boolean;
  /** The [from kind, to kind] pairs it may join; for an undirected kind both orders are listed. */
  ends: readonly (readonly [string, string])[];
  /** What the ends may be, in words, for the message of model.ends. */
  endsText: string;
  /** MD2: what the editor's kind menu says beside the label, when shorter than `endsText`. */
  option?: string;
  /** The name of the label it may carry (an extend's condition, a data flow's data); no label when absent. */
  labelName?: string;
  /** MD2: two relationships of this kind with different labels are different relationships (two data flows, two messages). */
  byLabel?: boolean;
  /** One sentence of the text version, given the two ends as 「name」 (with their kinds first when `kinded`). */
  sentence: (from: string, to: string, label?: string, extra?: SentenceExtra) => string;
  kinded?: boolean;
}

/** MD2: a kind of group, how many a diagram may have, and the kind of group it is drawn in (a lane in a pool). */
export interface GroupKindInfo { label: string; max: number; within?: string }

/**
 * MD2: the flow core's view of a notation (flow.ts, flow-rules.ts): its flow edge, and the element kinds of each role.
 * BPMN has one kind per gateway role (an exclusive gateway splits or merges); UML activity (MD5) will list two.
 */
export interface FlowSpec {
  edge: string;
  start: readonly string[]; end: readonly string[]; task: readonly string[]; xor: readonly string[]; and: readonly string[];
}

export interface NotationProfile {
  /** The diagram's name, e.g. 使用案例圖. */
  name: string;
  /** Whose rules the `standard` ones are, e.g. UML (no version is ever named). */
  standard: string;
  /** Node kind → its name. */
  nodes: Readonly<Record<string, string>>;
  /** Group kind → its name and how many a diagram may have. */
  groups: Readonly<Record<string, GroupKindInfo>>;
  edges: Readonly<Record<string, EdgeKindInfo>>;
  /** The rules of the notation, always-checked and optional (each rule says which it is), in the order they are listed. */
  rules: readonly string[];
  /** Element kinds the editor puts inside the (first) group when one is drawn; the learner can move them out. */
  insideByDefault: readonly string[];
  /** MD2: the editor asks where a new element goes (a lane) when it is added, instead of putting it in the first group. */
  placeOnAdd?: boolean;
  /** MD2: the flow core's roles (BPMN). */
  flow?: FlowSpec;
  /** MD2: the relationships a `path` assertion follows (forwards). Notations without it have no path assertions. */
  pathEdges?: readonly string[];
  /** How the diagram is laid out: MD1's grid (use-case), or MD2's layers from left to right (BPMN, DFD). */
  layout: 'grid' | 'layered';
  /** MD2, layered layout without flow roles: element kinds drawn from the left (a DFD's external entities), after the elements nothing flows into. */
  layoutRoots?: readonly string[];
  /** What the summary item of the reference checks says is compared (the part in parentheses). */
  reference: string;
}

export const USE_CASE_PROFILE: NotationProfile = {
  name: '使用案例圖',
  standard: 'UML',
  nodes: { actor: '參與者', 'use-case': '使用案例' },
  groups: { boundary: { label: '系統邊界', max: 1 } },
  edges: {
    association: { label: '關聯', directed: false, ends: [['actor', 'use-case'], ['use-case', 'actor']], endsText: '參與者與使用案例', kinded: true,
      sentence: (a, b) => `${a}與${b}關聯。` },
    include: { label: 'include', directed: true, ends: [['use-case', 'use-case']], endsText: '兩個使用案例',
      sentence: (a, b) => `${a} include ${b}：執行${a}時一定會執行${b}。` },
    extend: { label: 'extend', directed: true, ends: [['use-case', 'use-case']], endsText: '兩個使用案例', labelName: '條件',
      sentence: (a, b, label) => `${a} extend ${b}${label ? `（條件：${label}）` : ''}：${label ? '條件成立時' : '在某些情況下'}，${a}擴充${b}。` },
    generalization: { label: '一般化', directed: true, ends: [['actor', 'actor'], ['use-case', 'use-case']], endsText: '兩個參與者或兩個使用案例',
      sentence: (a, b) => `${a}是${b}的一種（一般化）。` },
  },
  rules: ['model.ends', 'model.duplicate', 'model.duplicate-edge', 'uc.actor-outside', 'uc.boundary', 'uc.include-cycle', 'uc.generalization-cycle',
    'uc.orphan', 'uc.idle-actor', 'uc.extend-condition', 'uc.include-shared'],
  insideByDefault: ['use-case'],
  layout: 'grid',
  reference: '種類、所在的邊界、方向與條件',
};

/**
 * MD2: the site's BPMN subset (§5.2): start and end events, tasks, exclusive (xor) and parallel (and) gateways, pools
 * (participants) and lanes (who does each step), sequence flows inside a pool (a condition on an exclusive gateway's
 * branches, the one without a condition being its default flow) and message flows between pools. Not in the subset:
 * inclusive and event-based gateways, intermediate and boundary events, sub-processes, compensation, data objects.
 */
export const BPMN_PROFILE: NotationProfile = {
  name: 'BPMN 流程圖',
  standard: 'BPMN',
  nodes: { start: '開始事件', end: '結束事件', task: '工作', xor: '互斥閘道', and: '平行閘道' },
  groups: { pool: { label: '池', max: 3 }, lane: { label: '泳道', max: 6, within: 'pool' } },
  edges: {
    sequence: { label: '順序流', directed: true, kinded: true, labelName: '條件', option: '同一個池裡的下一步',
      endsText: '開始事件、工作或閘道到工作、閘道或結束事件（開始事件沒有流入、結束事件沒有流出）',
      ends: [['start', 'task'], ['start', 'xor'], ['start', 'and'], ['start', 'end'], ['task', 'task'], ['task', 'xor'], ['task', 'and'], ['task', 'end'],
        ['xor', 'task'], ['xor', 'xor'], ['xor', 'and'], ['xor', 'end'], ['and', 'task'], ['and', 'xor'], ['and', 'and'], ['and', 'end']],
      sentence: (a, b, label, x) => label ? `${a}在條件「${label}」成立時接到${b}。`
        : x?.defaultFlow ? `${a}在其他條件都不成立時接到${b}（預設流）。` : `${a}之後是${b}。` },
    message: { label: '訊息流', directed: true, kinded: true, labelName: '訊息', byLabel: true, option: '不同的池之間',
      endsText: '工作或結束事件到工作或開始事件（訊息由工作或結束事件送出，由工作或開始事件接收）',
      ends: [['task', 'task'], ['task', 'start'], ['end', 'task'], ['end', 'start']],
      sentence: (a, b, label) => `${a}傳送訊息${label ? `「${label}」` : ''}給${b}（訊息流）。` },
  },
  rules: ['model.ends', 'model.duplicate', 'model.duplicate-edge', 'flow.start-end', 'flow.unreachable', 'flow.dead-end', 'flow.degree',
    'flow.conditions', 'flow.condition-use', 'flow.loop', 'flow.pairing', 'bpmn.lane', 'bpmn.sequence-pool', 'bpmn.message-flow'],
  insideByDefault: ['start', 'end', 'task', 'xor', 'and'],
  placeOnAdd: true,
  flow: { edge: 'sequence', start: ['start'], end: ['end'], task: ['task'], xor: ['xor'], and: ['and'] },
  pathEdges: ['sequence', 'message'],
  layout: 'layered',
  reference: '種類、所在的泳道與池、方向、條件與訊息',
};

/**
 * MD2: the site's DFD subset (§5.2, Gane–Sarson symbols; the lesson compares Yourdon/DeMarco): processes (numbered by
 * the engine per level), data stores (D1, D2, …), external entities and data flows that carry named data. The context
 * diagram (`view: 'context'`) is level 0; a diagram that `refines` a process is its decomposition (level 1, 2.1, …).
 * Not in the subset: splitting data in a data dictionary, physical DFDs, control flows.
 */
export const DFD_PROFILE: NotationProfile = {
  name: '資料流程圖',
  standard: 'DFD',
  nodes: { process: '處理', store: '資料儲存', external: '外部實體' },
  groups: {},
  edges: {
    flow: { label: '資料流', directed: true, kinded: true, labelName: '資料', byLabel: true, option: '處理、資料儲存與外部實體之間',
      endsText: '處理、資料儲存與外部實體',
      ends: [['process', 'process'], ['process', 'store'], ['process', 'external'], ['store', 'process'], ['store', 'store'], ['store', 'external'],
        ['external', 'process'], ['external', 'store'], ['external', 'external']],
      sentence: (a, b, label, x) => {
        const data = label ? `「${label}」` : '沒有寫出名稱的資料';
        if (x?.kinds?.[0] === 'store' && x.kinds[1] === 'process') return `${b}從${a}讀取${data}。`;
        if (x?.kinds?.[1] === 'store' && x.kinds[0] === 'process') return `${a}把${data}寫入${b}。`;
        return `${a}送出${data}給${b}。`;
      } },
  },
  rules: ['model.ends', 'model.duplicate', 'model.duplicate-edge', 'dfd.process-end', 'dfd.flow-name', 'dfd.black-hole', 'dfd.miracle',
    'dfd.context', 'dfd.new-external', 'dfd.balance', 'dfd.store-use'],
  insideByDefault: [],
  pathEdges: ['flow'],
  layout: 'layered',
  layoutRoots: ['external'],
  reference: '種類、方向與資料名稱',
};

/** The profile of each notation built so far. */
export const PROFILES: Readonly<Record<ModelNotation, NotationProfile>> = { 'use-case': USE_CASE_PROFILE, bpmn: BPMN_PROFILE, dfd: DFD_PROFILE };
export const profileOf = (d: Pick<ModelDiagram, 'notation'>): NotationProfile => PROFILES[d.notation];
/** A kind's name: an element's, a group's or a relationship's. */
export const kindLabel = (p: NotationProfile, kind: string): string => p.nodes[kind] ?? p.groups[kind]?.label ?? p.edges[kind]?.label ?? kind;

/** Names are compared as the learner reads them: NFKC, without surrounding spaces, ignoring case (§5.3). */
export const normName = (name: string) => name.normalize('NFKC').trim().toLowerCase();
/** A name as the learner sees it in messages: 「借書」. */
export const quote = (name: string) => `「${name}」`;
/**
 * A message with a space between Chinese and Latin words (「include 有 2 條」, not 「include有」), as the site writes them;
 * names inside 「」 are left exactly as the term bank spells them.
 */
export const spaced = (text: string) => text.split(/(「[^」]*」)/).map(part => part.startsWith('「') ? part
  : part.replace(/([㐀-鿿])(?=[A-Za-z0-9«])/g, '$1 ').replace(/([A-Za-z0-9»])(?=[㐀-鿿])/g, '$1 ')).join('');
