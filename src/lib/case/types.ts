/*
 * SA-0a: the case-analysis capability's data (docs/curriculum/SA0_MODEL_DIAGRAM_CAPABILITY.md §6, "SA-0a 實作紀錄").
 * A lesson writes scenarios (tables, cards, decision tables, cash flows) and exercises; every value a learner must find
 * is computed from the scenario by the engine (query.ts, decision.ts, finance.ts), never written in the lesson.
 * Stages built: CA1 (scenarios, classify, order, matrix, value questions over tables), CA2 (decision tables) and CA3
 * (payback, ROI, NPV). CA4–CA6 (contrast, coverage, schedules) are not built.
 */

/** A table of illustrative data. Cells are text; the columns named in `numeric` hold decimal numbers ("1200", "-3.5"). */
export interface CaseTable { id: string; title: string; head: string[]; rows: string[][]; numeric?: string[] }
/** An item a learner classifies or orders: an interview sentence, a work item, a story. */
export interface CaseCard { id: string; text: string; source?: string }

/** CA2: a decision table. A rule's `when` gives a condition's value or '-' (any value); a condition it leaves out is '-'. */
export interface DecisionTable {
  id: string; title: string;
  conditions: { id: string; label: string; values: string[] }[];
  actions: { id: string; label: string }[];
  rules: { id: string; when: Record<string, string>; then: string[] }[];
  /** Show every combination of condition values with its rules and actions under the table (an example, never an exercise's table). */
  expand?: boolean;
}

/** CA3: year 0 is the initial investment; amounts are whole 元; the discount rate is in basis points (500 = 5%). */
export interface CaseFinance {
  rateBasisPoints: number;
  years: { cost: number; benefit: number }[];
  /** Show the computed net, cumulative and discounted flows, payback, ROI and NPV under the data (an example only). */
  worked?: boolean;
}

export interface CaseScenario {
  id: string; title: string; description: string;
  tables?: CaseTable[]; cards?: CaseCard[]; decisionTables?: DecisionTable[]; finance?: CaseFinance;
}

/** A row filter: a column compared with a value, or with another column of the same row (`other`). */
export interface CaseFilter { column: string; op: '==' | '!=' | '<' | '<=' | '>' | '>='; value?: string | number; other?: string }
/** What a ranking sorts by: a numeric column, the product of two, or a weighted sum (integer weights). */
export type CaseScore = { column: string } | { product: [string, string] } | { weights: Record<string, number> };
export const FINANCE_METRICS = ['net', 'cumulative', 'discounted', 'total-cost', 'total-benefit', 'payback', 'roi', 'npv'] as const;
export type FinanceMetric = typeof FINANCE_METRICS[number];
export const DECISION_METRICS = ['combinations', 'uncovered', 'contradictions', 'rules'] as const;
export type DecisionMetric = typeof DECISION_METRICS[number];

/**
 * A value computed from the exercise's scenario (§6.3). Tables: one cell (by row number from 1, or the one row `where`
 * selects), a sum (of a column or of a score), a count, the values of the rows `where` selects (a list, any order), or a ranking (the row at
 * `position`, or the whole order when it is left out). CA2: the actions a decision table gives for `when`, or a count
 * about the table. CA3: a finance metric (net, cumulative and discounted need `year`).
 */
export type CaseQuery =
  | { query: 'cell'; table: string; column: string; row?: number; where?: CaseFilter[]; unit?: string }
  /** `column`, or `by` a score (the product of two columns: a count times a unit cost). */
  | { query: 'sum'; table: string; column?: string; by?: CaseScore; where?: CaseFilter[]; unit?: string }
  | { query: 'count'; table: string; where?: CaseFilter[]; unit?: string }
  | { query: 'select'; table: string; column: string; where: CaseFilter[] }
  | { query: 'rank'; table: string; by: CaseScore; order: 'desc' | 'asc'; label: string; position?: number; tieBreak?: string[]; where?: CaseFilter[] }
  | { query: 'rule'; table: string; when: Record<string, string> }
  | { query: 'decision'; table: string; metric: DecisionMetric }
  | { query: 'finance'; metric: FinanceMetric; year?: number };

export interface CaseBlank { id: string; label: string; query: CaseQuery }
export interface CaseOption { id: string; label: string }
/**
 * classify `limits`: per category, the total of a numeric column of `table` over the items placed in it, each item's
 * row being the one whose `match` column holds the item's id (MoSCoW against a capacity).
 */
export interface ClassifyLimits { table: string; match: string; column: string; min?: Record<string, number>; max?: Record<string, number> }
/** A matrix rule, shown before the check: how many cells of a line hold a value, or one cell that must (not) hold it. */
export type MatrixRule =
  | { rule: 'count'; label: string; per: 'row' | 'column'; value: string; min?: number; max?: number; lines?: string[]; of?: string[] }
  | { rule: 'cell'; label: string; row: string; column: string; value: string; must: boolean };

/** The rule a failed check names (each typical mistake says which one it breaks). */
export const CASE_RULES = {
  'classify.missing': '每個項目都要分類',
  'classify.category': '項目放在對的類別',
  'classify.distinct': '每個類別最多用一次',
  'classify.limit': '類別的合計在限制之內',
  'order.missing': '每個項目恰好排一次',
  'order.before': '先後關係',
  'matrix.value': '格子的值是選項之一',
  'matrix.count': '每列或每欄的數量規則',
  'matrix.cell': '必須有或不可有的格子',
  'value.missing': '每格都要填',
  'value.format': '填一個數字',
  'value.wrong': '值與資料算出的相同',
  'choice.missing': '選一個答案',
  'choice.wrong': '選項與資料算出的相同',
  'decision.missing': '每個空格都要填',
  'decision.incomplete': '決策表完整：每種條件組合都有規則',
  'decision.contradiction': '決策表沒有矛盾：同一組合的規則動作一致',
  'decision.differs': '每種組合的動作與政策相同',
} as const;
export type CaseRule = keyof typeof CASE_RULES;

/** A learner's answer, by key: an item's category, `order`, a matrix cell `row|column`, `value`, `choice`, a blank's id, or a decision-table cell `rule.field`. */
export type CaseAnswer = Record<string, string>;

export type CaseExercise = {
  id: string; title: string; statement: string; hints: string[]; explanation: string;
  /** The scenario the exercise is about (its tables, cards and data). */
  scenario: string;
  /** Typical wrong answers in the learner's shape; each must fail, and fail on `rule`. */
  mistakes: { answer: CaseAnswer; rule: CaseRule; why: string }[];
} & (
  | { kind: 'classify'; items: string[]; categories: CaseOption[]; answer: Record<string, string>; accept?: Record<string, string[]>; distinct?: boolean; limits?: ClassifyLimits }
  /** `items` (card ids) in the order the learner starts from; `before` pairs [a, b] say a comes before b. */
  | { kind: 'order'; items: string[]; before: [string, string][] }
  /** Cells hold one of `values` or nothing (''); `reference` is one matrix that keeps every rule. */
  | { kind: 'matrix'; rows: CaseOption[]; columns: CaseOption[]; values: CaseOption[]; rules: MatrixRule[]; reference: Record<string, string> }
  | { kind: 'number'; blank: CaseBlank }
  | { kind: 'field'; blank: CaseBlank }
  /** Options carry the value they stand for; the data must make exactly one of them right. */
  | { kind: 'choice'; query: CaseQuery; options: { value: string; label: string }[] }
  | { kind: 'table'; blanks: CaseBlank[] }
  /** CA2: the scenario's decision table with these cells left blank (`fields` left out: the whole rule). */
  | { kind: 'decision-table'; table: string; blanks: { rule: string; fields?: string[] }[] }
);
export type CaseExerciseKind = CaseExercise['kind'];

export interface CaseLessonContent { scenarios: CaseScenario[]; exercises: CaseExercise[] }

/** §6.2 limits, kept small so checks stay cheap and pages fit a phone. */
export const CASE_LIMITS = { tableRows: 50, tableColumns: 10, cards: 30, classifyItems: 20, orderItems: 12, matrixRows: 12, matrixColumns: 8,
  conditions: 6, combinations: 256, financeYears: 10, maxRateBasisPoints: 5000, maxAmount: 10_000_000_000, maxDecimals: 4 } as const;
