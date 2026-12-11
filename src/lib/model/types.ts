/*
 * MD1: the model-diagram capability's data (docs/curriculum/SA0_MODEL_DIAGRAM_CAPABILITY.md §5, "MD1 實作紀錄"). One
 * typed graph for every notation: nodes, edges and groups whose kinds a notation profile declares (profiles.ts). A
 * lesson writes example diagrams and build exercises: a term bank (with distractors), a starting diagram, a reference
 * diagram, requirements written as assertions, and typical mistakes that must fail on the rule they name. The learner
 * builds the diagram from the term bank with the structured editor; the engine checks it by structure.
 * Stages built: MD1 (the core and the use-case notation) and MD2 (the flow core, BPMN with pools and lanes, DFD with
 * levels, numbering, balancing and `refines`, the layered layout, path assertions and fixed diagrams, "MD2 實作紀錄"),
 * MD3 (class diagrams: members, multiplicities at both ends, the class grid, "MD3 實作紀錄") and MD4 (sequence diagrams:
 * lifelines, messages in order, combined fragments, scenarios, "MD4 實作紀錄") and MD5 (activity diagrams on the flow
 * core; state machines: events, guards, actions, ignored events, runs, the state table, "MD5 實作紀錄") and MD6
 * (architecture diagrams with layers, C4's context and container views, and what a change affects, "MD6 實作紀錄") and MD7
 * (site maps: pages as a tree, and how deep a page is, "MD7 實作紀錄").
 */

/** The notations (MD1: use-case; MD2: bpmn, dfd; MD3: class; MD4: sequence; MD5: activity, state; MD6: component, architecture diagrams; MD7: sitemap). */
export const MODEL_NOTATIONS = ['use-case', 'bpmn', 'dfd', 'class', 'sequence', 'activity', 'state', 'component', 'sitemap'] as const;
export type ModelNotation = typeof MODEL_NOTATIONS[number];

/** MD3: what a class holds: attributes and operations; an enumeration holds its values (`literal`). */
export type ModelMemberKind = 'attribute' | 'operation' | 'literal';
/** MD3: UML's visibility marks: public, private, protected, package. */
export type ModelVisibility = '+' | '-' | '#' | '~';
/** MD3: a member of the exercise's member bank: what it is called, its type (an operation's return type) and its parameters, as written. */
export interface ModelMemberTerm { kind: ModelMemberKind; name: string; type?: string; params?: string; /** An operation without a body. */ abstract?: boolean }
/** MD3: a member of a class: a bank member, and the visibility it has there (not written when absent). */
export interface ModelMember extends ModelMemberTerm { visibility?: ModelVisibility }

/** An element: its kind (from the notation's profile), its name (a term of the exercise), the group it is drawn in, (MD3) a class's members, and (MD4) a lifeline's class. */
export interface ModelNode { id: string; kind: string; name: string; in?: string; members?: ModelMember[]; type?: string }
/**
 * A relationship from one element to another. For an undirected kind (an association) the order does not matter.
 * `label`: an extend's condition, a sequence flow's condition, a message flow's message, a data flow's data, an
 * association's name. `ends` (MD3): the multiplicity written at each end (`ends.to`: how many `to` for each `from`).
 * MD4: in a sequence diagram the relationships are messages, in the order they are sent (the order of `edges`).
 * MD5: an activity diagram's flow has its guard as `label`; a state machine's transition has its event as `label`, and
 * its `guard` and `action`.
 */
export interface ModelEdge { id: string; kind: string; from: string; to: string; label?: string; ends?: { from?: string; to?: string }; guard?: string; action?: string }
/** A group drawn around elements: a use-case diagram's system boundary, a BPMN pool or lane (MD2: a lane may be `in` a pool), an architecture's layer (MD6: from top to bottom in the order of `groups`). */
export interface ModelGroup { id: string; kind: string; name: string; in?: string }
/** MD4: one part of a fragment: the guard under which it happens and the messages it covers, from the first to the last (message ids). */
export interface ModelOperand { guard: string; first: string; last: string }
/** MD4: a combined fragment of a sequence diagram: alternatives (alt), an optional part (opt) or a repeated one (loop). */
export interface ModelFragment { id: string; kind: string; operands: ModelOperand[] }
/** MD4: which guards hold and how often each loop (by its guard) repeats: what decides the messages that are really sent. */
export interface ModelScenario { holds: readonly string[]; times?: Readonly<Record<string, number>> }
/** MD5: an event sent to a state machine, and the guards that hold when it arrives. */
export interface ModelEvent { event: string; holds?: readonly string[] }
export interface ModelDiagram {
  notation: ModelNotation; nodes: ModelNode[]; edges: ModelEdge[]; groups?: ModelGroup[];
  /** MD4, sequence: the combined fragments around the messages. */
  fragments?: ModelFragment[];
  /** MD5, state: the events the machine knows (whichever its transitions name besides), and those a state ignores on purpose. */
  events?: string[];
  ignores?: { node: string; event: string }[];
  /** MD2, DFD: this diagram decomposes the process `node` (its id) of the diagram `diagram` (an example's or a fixed diagram's id). MD6: a C4 container diagram opens the system `node` of a context diagram. */
  refines?: { diagram: string; node: string };
  /** MD2, DFD: the context diagram (level 0: the whole system as one process, no data stores). MD6, architecture: C4's context or container diagram. */
  view?: 'context' | 'container';
}
/** MD2: other diagrams a diagram's rules may read (DFD balancing reads the level above), by example or fixed-diagram id. */
export type ModelContext = Readonly<Record<string, ModelDiagram>>;

/** A term of the term bank: a name and the kinds of element it may be drawn as. MD4: `type`: the class of the lifeline it is drawn as. */
export interface ModelTerm { name: string; kinds: string[]; type?: string }

/**
 * Whether a rule is the notation's own (`standard`) or a teaching constraint of this site that is stricter than the
 * notation (`lesson`): every lesson rule says 「本課的規則」 in its label and in each message, never as a universal rule.
 */
export type ModelRuleScope = 'standard' | 'lesson';

/**
 * A requirement the exercise states before the check (§5.6.2), by the learner's names (terms), never by ids.
 * node / no-node: an element (or a group) of that name, of that kind, in the group of that name. edge / no-edge: a
 * relationship between two named elements; directed kinds by direction, undirected ones either way; no-edge without a
 * kind forbids any relationship between the two. count: how many elements, relationships or groups (of a kind) there
 * are. rule: an optional rule of the notation holds. MD2: path: some path from one element to another along the
 * notation's directed flows (through `via`, avoiding `avoid`); no-path: no such path (avoiding `avoid`: every path from
 * one to the other passes through it). MD3: edge may ask for the multiplicities at its ends (`ends`, by the same two
 * names as `from` and `to`); member / no-member: a class has (or no class, or that class, has) a member of the member
 * bank; count `of: 'member'` counts the members of the class `in` (or of every class). MD4: order: in a scenario (or as
 * drawn, without one), the messages with these labels are sent in this order, others possibly between them (`exact`:
 * these and no other labelled message); fragment: a fragment of that kind with exactly these parts, each by its guard,
 * and the labelled messages it covers. MD5: edge may ask for a transition's `guard` and `action` ('' for none); run:
 * the state machine takes these events one by one and ends in the state named `ends`, or refuses the event number
 * `refuses` (from 1) after taking those before it (`hidden`: the sequence is not told when it fails). MD6: impact: a
 * change of the element `of` affects exactly the elements `is`, or none of `spares` (impact.ts: who depends on it). MD7: depth: a site
 * map's page is on the level `is`, or no deeper than `max` (from 1, the page at the top).
 */
export type ModelAssertion = { id: string; label: string; hint?: string } & (
  | { check: 'node'; name: string; kind?: string; in?: string }
  | { check: 'no-node'; name: string; kind?: string }
  /** `edgeLabel`: the label the relationship must carry (an extend's condition, a flow's data). */
  | { check: 'edge'; kind: string; from: string; to: string; edgeLabel?: string; ends?: { from?: string; to?: string }; guard?: string; action?: string }
  | { check: 'no-edge'; kind?: string; from: string; to: string }
  | { check: 'count'; of: 'node' | 'edge' | 'group' | 'member'; kind?: string; in?: string; min?: number; max?: number }
  | { check: 'rule'; rule: string }
  | { check: 'path'; from: string; to: string; via?: string; avoid?: string }
  | { check: 'no-path'; from: string; to: string; avoid?: string }
  | { check: 'member'; of: string; member: ModelMemberKind; name: string; params?: string; visibility?: ModelVisibility }
  | { check: 'no-member'; of?: string; member: ModelMemberKind; name: string; params?: string }
  | { check: 'order'; messages: readonly string[]; given?: ModelScenario; exact?: boolean }
  | { check: 'fragment'; kind: string; parts: readonly { guard: string; messages?: readonly string[] }[] }
  | { check: 'run'; events: readonly ModelEvent[]; ends?: string; refuses?: number; hidden?: boolean }
  | { check: 'impact'; of: string; is?: readonly string[]; spares?: readonly string[] }
  | { check: 'depth'; name: string; is?: number; max?: number }
);
export type ModelAssertionKind = ModelAssertion['check'];

/** An example diagram, shown in a section by id. `shows`: the rules it deliberately breaks (exactly these fail). */
export interface ModelDiagramExample {
  id: string; title: string; description: string; diagram: ModelDiagram;
  /** Grid cells. Use-case: an element inside the boundary [column, row]; an actor [side (0 left, 1 right), row]. MD3, class: [column, row]. */
  at?: Record<string, readonly [number, number]>;
  shows?: string[];
  /** MD4, sequence: the reader may choose a scenario and step through the messages it sends. MD5, state: the reader may send events one by one. */
  play?: boolean;
  /** MD6, class and architecture: elements (by name) whose change the page follows: the engine says which elements depend on each, directly or not. */
  impact?: string[];
}

/** MD2: a read-only diagram an exercise shows beside the editor (SA07's context diagram); cross-diagram rules read it. */
export interface ModelFixedDiagram { id: string; title: string; diagram: ModelDiagram }

export interface ModelExercise {
  id: string; title: string; statement: string; hints: string[]; explanation: string;
  /** MD1 builds diagrams; `query` exercises (answer a value read from a diagram) come with later stages. */
  kind: 'build';
  terms: ModelTerm[];
  /** Labels a relationship may carry (an extend's condition, a flow's condition, a message, a data flow's data), chosen from this list. */
  labels?: string[];
  /** MD3: the member bank: the attributes, operations and values a class may be given (some are distractors). */
  members?: ModelMemberTerm[];
  /** MD3: the multiplicities the editor offers (multiplicity.ts DEFAULT_MULTIPLICITIES when absent). */
  multiplicities?: string[];
  /** MD4: the guards a fragment's parts may have (`else` is always offered in an alt), chosen from this list. MD5: the guards of a transition. */
  guards?: string[];
  /** MD5: the actions a transition may carry, chosen from this list. */
  actions?: string[];
  /** MD2: diagrams shown read-only beside the editor; every diagram of the exercise may `refines` one of them. */
  fixed?: ModelFixedDiagram[];
  starter: ModelDiagram; solution: ModelDiagram;
  /** Other correct diagrams; each must pass every rule and check. */
  alternatives?: ModelDiagram[];
  /** Optional rules of the notation this exercise turns on (listed before the check). */
  rules?: string[];
  /** Also check everything the reference shows (fromReference): each element and relationship, and how many of each kind. */
  fromReference?: boolean;
  checks: ModelAssertion[];
  /** Typical wrong diagrams; each must fail, and fail on `rule` (a rule id or a check id). */
  mistakes: { diagram: ModelDiagram; rule: string; why: string }[];
}

export interface ModelLessonContent { diagrams: ModelDiagramExample[]; exercises: ModelExercise[] }

/** A failed rule or check: its id, what is wrong in the learner's own diagram, and the elements involved (ids). */
export interface ModelFailure { rule: string; message: string; elements?: string[] }

/** §5.1 limits, kept small so layout and checks stay cheap and a diagram fits a phone with scrolling inside its box. */
export const MODEL_LIMITS = { nodes: 30, edges: 50, groups: 8, terms: 40, labels: 20, name: 24, checks: 40, mistakes: 12, alternatives: 4, fixed: 3,
  /** MD3: members per class; the member bank is as large as the term bank; a member's type or parameters; multiplicities offered. */
  members: 10, memberText: 24, multiplicities: 10,
  /** MD4: messages and fragments of a sequence diagram, how deep fragments nest, the parts of one fragment, and the guards offered. */
  messages: 24, fragments: 6, nesting: 3, operands: 4, guards: 12,
  /** MD5: a state machine's states and events, the actions offered, the events of one run, and those the reader may send. */
  states: 12, events: 8, actions: 12, run: 12, play: 20,
  /** MD6: the elements of an example whose change the page follows. */
  impact: 6 } as const;
