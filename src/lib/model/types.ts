/*
 * MD1: the model-diagram capability's data (docs/curriculum/SA0_MODEL_DIAGRAM_CAPABILITY.md §5, "MD1 實作紀錄"). One
 * typed graph for every notation: nodes, edges and groups whose kinds a notation profile declares (profiles.ts). A
 * lesson writes example diagrams and build exercises: a term bank (with distractors), a starting diagram, a reference
 * diagram, requirements written as assertions, and typical mistakes that must fail on the rule they name. The learner
 * builds the diagram from the term bank with the structured editor; the engine checks it by structure.
 * Stage built: MD1 (the core and the use-case notation). MD2–MD6 add notations, rules and assertions.
 */

/** The notations built so far (MD1: use-case; class, sequence, activity, state, dfd, bpmn and component come later). */
export const MODEL_NOTATIONS = ['use-case'] as const;
export type ModelNotation = typeof MODEL_NOTATIONS[number];

/** An element: its kind (from the notation's profile), its name (a term of the exercise), and the group it is drawn in. */
export interface ModelNode { id: string; kind: string; name: string; in?: string }
/** A relationship from one element to another. For an undirected kind (an association) the order does not matter. */
export interface ModelEdge { id: string; kind: string; from: string; to: string; label?: string }
/** A group drawn around elements: a use-case diagram's system boundary. */
export interface ModelGroup { id: string; kind: string; name: string }
export interface ModelDiagram { notation: ModelNotation; nodes: ModelNode[]; edges: ModelEdge[]; groups?: ModelGroup[] }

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
 * are. rule: an optional rule of the notation holds.
 */
export type ModelAssertion = { id: string; label: string; hint?: string } & (
  | { check: 'node'; name: string; kind?: string; in?: string }
  | { check: 'no-node'; name: string; kind?: string }
  /** `edgeLabel`: the label the relationship must carry (an extend's condition). */
  | { check: 'edge'; kind: string; from: string; to: string; edgeLabel?: string }
  | { check: 'no-edge'; kind?: string; from: string; to: string }
  | { check: 'count'; of: 'node' | 'edge' | 'group'; kind?: string; min?: number; max?: number }
  | { check: 'rule'; rule: string }
);
export type ModelAssertionKind = ModelAssertion['check'];

/** An example diagram, shown in a section by id. `shows`: the rules it deliberately breaks (exactly these fail). */
export interface ModelDiagramExample {
  id: string; title: string; description: string; diagram: ModelDiagram;
  /** Grid cells: an element inside the boundary [column, row]; an actor [side (0 left, 1 right), row]. */
  at?: Record<string, readonly [number, number]>;
  shows?: string[];
}

export interface ModelExercise {
  id: string; title: string; statement: string; hints: string[]; explanation: string;
  /** MD1 builds diagrams; `query` exercises (answer a value read from a diagram) come with later stages. */
  kind: 'build';
  terms: ModelTerm[];
  /** Labels a relationship may carry (an extend's condition), chosen from this list. */
  labels?: string[];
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
export const MODEL_LIMITS = { nodes: 30, edges: 50, groups: 8, terms: 40, labels: 20, name: 24, checks: 40, mistakes: 12, alternatives: 4 } as const;
