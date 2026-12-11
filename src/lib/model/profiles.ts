import { multiplicityWords } from './multiplicity';
import { ACTIVITY_PROFILE, STATE_PROFILE } from './profiles-behavior';
import { COMPONENT_PROFILE } from './profiles-component';
import { SITEMAP_PROFILE } from './profiles-sitemap';
import type { ModelDiagram, ModelEdge, ModelMemberKind, ModelNotation } from './types';

/*
 * MD1: notation profiles (§5.1). A profile says which kinds of element, group and relationship a notation has, which
 * kinds a relationship may join, and which rules it checks (rules.ts, use-case.ts). The editor offers only what the
 * profile allows; the checks, the layout and the text version read it. MD1 has the use-case profile (§5.2): actor and
 * use case, one system boundary, association, include, extend and generalization. MD2 adds BPMN (start and end
 * events, tasks, exclusive and parallel gateways, pools and lanes, sequence and message flows; flow-rules.ts) and DFD
 * (processes, data stores, external entities and named data flows, with levels; dfd.ts). MD3 adds the class diagram
 * (classes, abstract classes, interfaces and enumerations with members, seven relationships, multiplicities; class.ts).
 * MD4 adds the sequence diagram (actors and lifelines, four kinds of message, alt, opt and loop; sequence.ts). MD5 adds
 * UML activity diagrams and state machines (profiles-behavior.ts; activity.ts, state.ts). MD6 adds architecture
 * diagrams (profiles-component.ts; component.ts, c4.ts), MD7 site maps (profiles-sitemap.ts; sitemap.ts).
 * Plain object literals only: schema.ts (imported by client code) reaches this module, so nothing runs at import.
 */

/** MD2: what a sentence of the text version may need besides the two names: their kinds, whether a flow is a gateway's default, (MD3) the multiplicities, and (MD5) a transition's guard and action. */
export interface SentenceExtra { kinds?: readonly [string | undefined, string | undefined]; defaultFlow?: boolean; ends?: ModelEdge['ends']; guard?: string; action?: string }

export interface EdgeKindInfo {
  /** As the learner reads it: 關聯, include, extend, 一般化, 順序流, 資料流. */
  label: string;
  /** Whether the order of the two ends matters (an association's does not). */
  directed: boolean;
  /** The [from kind, to kind] pairs it may join; for an undirected kind both orders are listed. */
  ends: readonly (readonly [string, string])[];
  /** MD6: besides `ends`, any of the first kinds to any of the second (ask mayJoin and mayStart, never `ends` alone). */
  joins?: readonly [from: readonly string[], to: readonly string[]];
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
  /** MD3: a multiplicity may be written at each end. */
  multiplicity?: boolean;
  /** MD3: an element may have this relationship with itself (a course and its prerequisite course). */
  self?: boolean;
  /** MD3: what each end is in this relationship, as the editor asks for it (整體 and 部分, instead of 從 and 到). */
  roles?: readonly [string, string];
  /** MD3: the label is asked for only where the exercise offers labels (an association's name is often left out). */
  labelOptional?: boolean;
}

/** MD2: a kind of group, how many a diagram may have, and the kind of group it is drawn in (a lane in a pool). */
export interface GroupKindInfo { label: string; max: number; within?: string; /** MD6: their order means something (layers, from top to bottom): the editor can move them. */ ordered?: boolean }

/**
 * MD2: the flow core's view of a notation (flow.ts, flow-rules.ts): its flow edge, and the element kinds of each role.
 * BPMN has one kind per gateway role (an exclusive gateway splits or merges); UML activity (MD5) lists two.
 */
export interface FlowSpec {
  edge: string;
  start: readonly string[]; end: readonly string[]; task: readonly string[]; xor: readonly string[]; and: readonly string[];
  /** An exclusive split's branch without a condition is its default flow (BPMN; in an activity diagram it lacks its guard). */
  defaultBranch?: boolean;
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
  /** MD6: the editor offers only the kinds (and the relationships between them) that the exercise's terms may be drawn as, and an element may change among its term's. */
  kindsFromTerms?: boolean;
  /** MD2: the flow core's roles (BPMN). */
  flow?: FlowSpec;
  /** MD2: the relationships a `path` assertion follows (forwards). Notations without it have no path assertions. */
  pathEdges?: readonly string[];
  /** MD3: element kind → the kinds of member it may hold. Notations without it have no members. */
  members?: Readonly<Record<string, readonly ModelMemberKind[]>>;
  /** MD4: combined fragment kind → its name. Only a sequence diagram has them. */
  fragments?: Readonly<Record<string, string>>;
  /** MD4: what a relationship is called where the site counts or misses one, and its unit (關係, 條 when absent). */
  relation?: string; relationUnit?: string;
  /** How the diagram is laid out: MD1's grid (use-case), MD2's layers from left to right (BPMN, DFD; MD5: activity and state), MD3's grid of class boxes, or MD4's columns and rows in time. */
  layout: 'grid' | 'layered' | 'class' | 'sequence';
  /** MD2, layered layout without flow roles: element kinds drawn from the left (a DFD's external entities), after the elements nothing flows into. */
  layoutRoots?: readonly string[];
  /** SA-3a, layered layout: a column between every two for the relationships' labels, each on a line of its own (state machines). MD6: 'straight', as straight as they can be (architecture). */
  labelColumns?: boolean | 'straight';
  /** MD6, layered layout: relationships laid out the other way round (a subscription, so its queue stands before the subscriber); the arrow still points at `to`. */
  turned?: readonly string[];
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
  flow: { edge: 'sequence', start: ['start'], end: ['end'], task: ['task'], xor: ['xor'], and: ['and'], defaultBranch: true },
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

type Pairs = EdgeKindInfo['ends'];
/** MD3: the pairs of classes, abstract classes and interfaces; the same with an enumeration as the second end, or as either end. */
const CLASSIFIERS: Pairs = [['class', 'class'], ['class', 'abstract'], ['class', 'interface'], ['abstract', 'class'], ['abstract', 'abstract'],
  ['abstract', 'interface'], ['interface', 'class'], ['interface', 'abstract'], ['interface', 'interface']];
// Written out, not spread together: a spread at import could keep this module in client bundles that only reach it through schema.ts.
const TO_ENUMERATION: Pairs = [['class', 'class'], ['class', 'abstract'], ['class', 'interface'], ['class', 'enumeration'], ['abstract', 'class'], ['abstract', 'abstract'],
  ['abstract', 'interface'], ['abstract', 'enumeration'], ['interface', 'class'], ['interface', 'abstract'], ['interface', 'interface'], ['interface', 'enumeration']];
const EITHER_ENUMERATION: Pairs = [['class', 'class'], ['class', 'abstract'], ['class', 'interface'], ['class', 'enumeration'], ['abstract', 'class'], ['abstract', 'abstract'],
  ['abstract', 'interface'], ['abstract', 'enumeration'], ['interface', 'class'], ['interface', 'abstract'], ['interface', 'interface'], ['interface', 'enumeration'],
  ['enumeration', 'class'], ['enumeration', 'abstract'], ['enumeration', 'interface']];
const named = (label?: string) => label ? `（${label}）` : '';
/** 「：每個「學生」對應 0 到多個「課程」，每個「課程」對應 10 到 50 個「學生」」, or nothing when no multiplicity is written. */
const perEach = (a: string, b: string, ends: ModelEdge['ends']) => {
  const parts = a === b ? [ends?.from && `一端是${multiplicityWords(ends.from)}`, ends?.to && `另一端是${multiplicityWords(ends.to)}`]
    : [ends?.to && `每個${a}對應${multiplicityWords(ends.to)}${b}`, ends?.from && `每個${b}對應${multiplicityWords(ends.from)}${a}`];
  return parts.some(Boolean) ? `：${parts.filter(Boolean).join('，')}` : '';
};

/**
 * MD3: the site's UML class diagram subset (§5.2): classes, abstract classes, interfaces and enumerations with their
 * members (attributes and operations with a visibility; an enumeration's values), associations (either way or one way)
 * with a multiplicity at each end, aggregation and composition (from the whole to the part), generalization,
 * realization and dependency. Generalization and realization may be drawn between any two classifiers, so that
 * class.generalization-kinds can say which one a pair needs. Not in the subset: association classes, qualifiers,
 * n-ary associations, templates.
 */
export const CLASS_PROFILE: NotationProfile = {
  name: '類別圖',
  standard: 'UML',
  nodes: { class: '類別', abstract: '抽象類別', interface: '介面', enumeration: '列舉' },
  groups: {},
  edges: {
    association: { label: '關聯', directed: false, ends: EITHER_ENUMERATION, endsText: '類別、抽象類別、介面與列舉', option: '兩邊互相知道，或還不決定方向',
      labelName: '名稱', labelOptional: true, byLabel: true, multiplicity: true, self: true,
      sentence: (a, b, label, x) => `${a === b ? `${a}與自己關聯` : `${a}與${b}關聯`}${named(label)}${perEach(a, b, x?.ends)}。` },
    navigable: { label: '單向關聯', directed: true, ends: TO_ENUMERATION, endsText: '類別、抽象類別或介面，到類別、抽象類別、介面或列舉', option: '只有一邊知道另一邊',
      labelName: '名稱', labelOptional: true, byLabel: true, multiplicity: true, self: true, roles: ['知道對方的', '被知道的'],
      sentence: (a, b, label, x) => `${a}單向關聯到${a === b ? '自己' : b}${named(label)}（從${a}找得到${b}）${perEach(a, b, x?.ends)}。` },
    aggregation: { label: '聚合', directed: true, ends: CLASSIFIERS, endsText: '類別、抽象類別與介面', option: '整體與部分，部分可以獨立存在', multiplicity: true, self: true, roles: ['整體', '部分'],
      sentence: (a, b, _label, x) => `${a}聚合${b}（${a}是整體，${b}是可以獨立存在的部分）${perEach(a, b, x?.ends)}。` },
    composition: { label: '組合', directed: true, ends: CLASSIFIERS, endsText: '類別、抽象類別與介面', option: '整體與部分，整體不在了部分也不在', multiplicity: true, self: true, roles: ['整體', '部分'],
      sentence: (a, b, _label, x) => `${a}由${b}組成（組合：${a}是整體，整體不在了${b}也不在）${perEach(a, b, x?.ends)}。` },
    generalization: { label: '繼承', directed: true, ends: CLASSIFIERS, endsText: '類別、抽象類別與介面', option: '一個是另一個的一種', roles: ['子類別', '父類別'],
      sentence: (a, b) => `${a}繼承${b}：${a}是${b}的一種。` },
    realization: { label: '實作', directed: true, ends: CLASSIFIERS, endsText: '類別、抽象類別與介面', option: '類別實作介面', roles: ['實作的類別', '介面'],
      sentence: (a, b) => `${a}實作${b}。` },
    dependency: { label: '相依', directed: true, ends: TO_ENUMERATION, endsText: '類別、抽象類別或介面，到類別、抽象類別、介面或列舉', option: '用到對方，但不保存它', roles: ['使用者', '被使用的'],
      sentence: (a, b) => `${a}相依於${b}（${a}用到${b}）。` },
  },
  rules: ['model.ends', 'model.duplicate', 'model.duplicate-edge', 'class.generalization-cycle', 'class.generalization-kinds', 'class.composite-end',
    'class.multiplicity', 'class.abstract-operation', 'class.multiplicity-written', 'class.message-operation'],
  insideByDefault: [],
  members: { class: ['attribute', 'operation'], abstract: ['attribute', 'operation'], interface: ['attribute', 'operation'], enumeration: ['literal'] },
  layout: 'class',
  reference: '種類、成員與可見性、方向、多重性與名稱',
};

/**
 * MD4: the site's UML sequence diagram subset (§5.2): actors and lifelines (「名稱:類別」), synchronous calls (also to
 * oneself), asynchronous messages, replies and creation, and the fragments alt, opt and loop. Not in the subset: par,
 * break, critical, ref, time constraints, destruction. The rules read the messages as one flow of control (sequence.ts).
 */
export const SEQUENCE_PROFILE: NotationProfile = {
  name: '循序圖',
  standard: 'UML',
  nodes: { actor: '參與者', lifeline: '生命線' },
  groups: {},
  fragments: { alt: 'alt', opt: 'opt', loop: 'loop' },
  relation: '訊息', relationUnit: '則',
  edges: {
    sync: { label: '同步呼叫', directed: true, ends: [['actor', 'lifeline'], ['lifeline', 'lifeline']], endsText: '參與者或生命線（送出）與生命線（接收）', option: '送出後等對方做完',
      labelName: '訊息', byLabel: true, self: true, roles: ['送出者', '接收者'], sentence: (a, b, label) => `${a}呼叫${b}${label ? `：${label}` : ''}。` },
    async: { label: '非同步訊息', directed: true, ends: [['actor', 'lifeline'], ['lifeline', 'lifeline'], ['lifeline', 'actor']], endsText: '參與者與生命線，或兩條生命線', option: '送出後不等',
      labelName: '訊息', byLabel: true, roles: ['送出者', '接收者'], sentence: (a, b, label) => `${a}送出訊息給${b}${label ? `：${label}` : ''}。` },
    reply: { label: '回覆', directed: true, ends: [['lifeline', 'actor'], ['lifeline', 'lifeline']], endsText: '生命線（送出）與參與者或生命線（接收）', option: '把結果送回給呼叫者',
      labelName: '訊息', byLabel: true, self: true, roles: ['送出者', '接收者'], sentence: (a, b, label) => `${a}回覆${b}${label ? `：${label}` : ''}。` },
    create: { label: '建立訊息', directed: true, ends: [['actor', 'lifeline'], ['lifeline', 'lifeline']], endsText: '參與者或生命線（送出）與生命線（被建立的）', option: '建立一個新的物件',
      labelName: '訊息', byLabel: true, roles: ['送出者', '被建立的'], sentence: (a, b, label) => `${a}建立${b}${label ? `：${label}` : ''}。` },
  },
  rules: ['model.ends', 'model.duplicate', 'seq.control', 'seq.reply', 'seq.unanswered', 'seq.create', 'seq.operands', 'seq.alt', 'seq.nesting', 'seq.balance',
    'seq.unknown-type', 'seq.unknown-operation'],
  insideByDefault: [],
  layout: 'sequence',
  reference: '種類、送出者與接收者、訊息、順序與片段',
};

/** The profile of each notation built so far. */
export const PROFILES: Readonly<Record<ModelNotation, NotationProfile>> = { 'use-case': USE_CASE_PROFILE, bpmn: BPMN_PROFILE, dfd: DFD_PROFILE, class: CLASS_PROFILE, sequence: SEQUENCE_PROFILE,
  activity: ACTIVITY_PROFILE, state: STATE_PROFILE, component: COMPONENT_PROFILE, sitemap: SITEMAP_PROFILE };
export const profileOf = (d: Pick<ModelDiagram, 'notation'>): NotationProfile => PROFILES[d.notation];
/** Whether a relationship of this kind may leave an element of kind `from`, and lead from it to one of kind `to`. */
export const mayStart = (x: EdgeKindInfo, from: string) => x.ends.some(([f]) => f === from) || !!x.joins?.[0].includes(from);
export const mayJoin = (x: EdgeKindInfo, from: string, to: string) => x.ends.some(([f, t]) => f === from && t === to) || (!!x.joins?.[0].includes(from) && x.joins[1].includes(to));
/** A kind's name: an element's, a group's, a relationship's or a fragment's. */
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
