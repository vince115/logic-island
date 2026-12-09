/*
 * MD1: the model-diagram capability's data (docs/curriculum/SA0_MODEL_DIAGRAM_CAPABILITY.md §5, "MD1 實作紀錄"). One
 * typed graph for every notation: nodes, edges and groups whose kinds a notation profile declares (profiles.ts). A
 * lesson writes example diagrams and build exercises: a term bank (with distractors), a starting diagram, a reference
 * diagram, requirements written as assertions, and typical mistakes that must fail on the rule they name. The learner
 * builds the diagram from the term bank with the structured editor; the engine checks it by structure.
 * Stages built: MD1 (the core and the use-case notation) and MD2 (the flow core, BPMN with pools and lanes, DFD with
 * levels, numbering, balancing and `refines`, the layered layout, path assertions and fixed diagrams, "MD2 實作紀錄").
 * MD3–MD6 add notations, rules and assertions.
 */

/** The notations built so far (MD1: use-case; MD2: bpmn, dfd; class, sequence, activity, state and component come later). */
export const MODEL_NOTATIONS = ['use-case', 'bpmn', 'dfd'] as const;
export type ModelNotation = typeof MODEL_NOTATIONS[number];

/** An element: its kind (from the notation's profile), its name (a term of the exercise), and the group it is drawn in. */
export interface ModelNode { id: string; kind: string; name: string; in?: string }
/**
 * A relationship from one element to another. For an undirected kind (an association) the order does not matter.
 * `label`: an extend's condition, a sequence flow's condition, a message flow's message, a data flow's data.
 */
export interface ModelEdge { id: string; kind: string; from: string; to: string; label?: string }
/** A group drawn around elements: a use-case diagram's system boundary, a BPMN pool or lane (MD2: a lane may be `in` a pool). */
export interface ModelGroup { id: string; kind: string; name: string; in?: string }
export interface ModelDiagram {
  notation: ModelNotation; nodes: ModelNode[]; edges: ModelEdge[]; groups?: ModelGroup[];
  /** MD2, DFD: this diagram decomposes the process `node` (its id) of the diagram `diagram` (an example's or a fixed diagram's id). */
  refines?: { diagram: string; node: string };
  /** MD2, DFD: the context diagram (level 0: the whole system as one process, no data stores). */
  view?: 'context';
}
/** MD2: other diagrams a diagram's rules may read (DFD balancing reads the level above), by example or fixed-diagram id. */
export type ModelContext = Readonly<Record<string, ModelDiagram>>;

/** A term of the term bank: a name and the kinds of element it may be drawn as. */
export interface ModelTerm { name: string; kinds: string[] }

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
 * one to the other passes through it).
 */
export type ModelAssertion = { id: string; label: string; hint?: string } & (
  | { check: 'node'; name: string; kind?: string; in?: string }
  | { check: 'no-node'; name: string; kind?: string }
  /** `edgeLabel`: the label the relationship must carry (an extend's condition, a flow's data). */
  | { check: 'edge'; kind: string; from: string; to: string; edgeLabel?: string }
  | { check: 'no-edge'; kind?: string; from: string; to: string }
  | { check: 'count'; of: 'node' | 'edge' | 'group'; kind?: string; min?: number; max?: number }
  | { check: 'rule'; rule: string }
  | { check: 'path'; from: string; to: string; via?: string; avoid?: string }
  | { check: 'no-path'; from: string; to: string; avoid?: string }
);
export type ModelAssertionKind = ModelAssertion['check'];

/** An example diagram, shown in a section by id. `shows`: the rules it deliberately breaks (exactly these fail). */
export interface ModelDiagramExample {
  id: string; title: string; description: string; diagram: ModelDiagram;
  /** Use-case grid cells: an element inside the boundary [column, row]; an actor [side (0 left, 1 right), row]. */
  at?: Record<string, readonly [number, number]>;
  shows?: string[];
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
export const MODEL_LIMITS = { nodes: 30, edges: 50, groups: 8, terms: 40, labels: 20, name: 24, checks: 40, mistakes: 12, alternatives: 4, fixed: 3 } as const;
