/*
 * SA-0a: the case-analysis capability's data (docs/curriculum/SA0_MODEL_DIAGRAM_CAPABILITY.md §6, "SA-0a 實作紀錄").
 * A lesson writes scenarios (tables, cards, decision tables, cash flows) and exercises; every value a learner must find
 * is computed from the scenario by the engine (query.ts, decision.ts, finance.ts), never written in the lesson.
 * Stages built: CA1 (scenarios, classify, order, matrix, value questions over tables), CA2 (decision tables) and CA3
 * (payback, ROI, NPV). CA4–CA6 (contrast, coverage, schedules) are not built. MIS-2 (MIS0_CASE_ANALYSIS_CAPABILITY.md §14):
 * CA7 (derived columns, totals, ratio, rankings within groups, matrix counts over several values), CA8 (bar and line
 * charts, the chart query, decision tables drawn as a grid) and CA9 (data-quality rules, violations, the rules exercise).
 * Every new field is optional. MIS-4a (§16): CA10 (the supply-chain cycle simulation: `supply`, whose run supply.ts gives
 * as virtual tables). CA11 is not built. UI-3 (docs/curriculum/UI0_DESIGN_LAB_CAPABILITY.md, "CA4
 * 對比查詢"): CA4, the contrast query of a solid #rrggbb colour pair (src/lib/contrast.ts) and colour columns drawn with
 * a swatch (`colors`). CA6 (SA0 §28): project schedules by the critical path method and a team's velocity (`schedule`,
 * `velocity`, whose results schedule.ts and velocity.ts give as virtual tables). CA5 is not built.
 */

/** A table of illustrative data. Cells are text; the columns named in `numeric` hold decimal numbers ("1200", "-3.5"). */
export interface CaseTable {
  id: string; title: string; head: string[]; rows: string[][]; numeric?: string[];
  /** CA7: columns the engine computes (derive.ts), in order, after the written ones; shown only with `show`. */
  derive?: DerivedColumn[];
  /** CA7: sums the validator checks (each group's probabilities add up to 1, weights to 100). */
  totals?: CaseTotal[];
  /** CA9: the column that names a row (distinct, never blank): violations and the rules exercise list rows by it. */
  key?: string;
  /** CA4: text columns of #rrggbb colours; each cell is drawn with a swatch (aria-hidden) beside its hex text. */
  colors?: string[];
}
/** CA7: a numeric column (written, or derived earlier) or a constant written like a table number ("100", "0.25"). */
export type Operand = { column: string } | { value: string };
/**
 * CA7: a derived column. Arithmetic is exact and rounded once, to `decimals`, when the column is computed (a half toward
 * +∞; `round: 'up'` rounds a division up, for the number of staff or boxes needed). `change` compares with the row before
 * (its first row is blank); `cumulative` adds from the first row; `bin` gives the label of the first `min` at or below
 * the value (thresholds from the largest down; numeric when every label is a number); `rule` looks the row up in one of
 * the scenario's decision tables (condition id → column) and gives the action's label.
 */
export type DerivedColumn = { name: string; show?: boolean } & (
  | { op: 'add' | 'sub' | 'mul'; a: Operand; b: Operand; decimals: number }
  | { op: 'div'; a: Operand; b: Operand; decimals: number; percent?: boolean; round?: 'half-up' | 'up' }
  | { op: 'abs'; a: Operand; decimals: number }
  | { op: 'change'; a: string; mode: 'diff' | 'growth' | 'ratio'; decimals: number }
  | { op: 'cumulative'; a: string; decimals: number }
  | { op: 'bin'; a: string; bins: { min: string; label: string }[] }
  | { op: 'rule'; table: string; inputs: Record<string, string> }
  /** MIS-4b CA11: a metric of the cash flow whose id the row's `flow` cell holds (a blank cell gives a blank value); payback only when every flow pays back. */
  | { op: 'finance'; flow: string; metric: 'npv' | 'roi' | 'payback' | 'total-cost' | 'total-benefit'; decimals: number }
);
/** CA7: a column's total, or each group's (by the `group` column), must equal `equals`. */
export interface CaseTotal { column: string; group?: string; equals: string }
/** CA9: a data-quality rule on one written column of one table (quality.ts); blanks are judged by `required` only. */
export type QualityRule = { id: string; label: string; dimension: string; table: string; column: string } & (
  | { check: 'required' }
  /** Every row whose value repeats; `normalize` compares NFKC, trimmed, single-spaced and lower-cased. */
  | { check: 'unique'; normalize?: boolean }
  | { check: 'one-of'; values: string[] }
  /** A number from `min` to `max` (both included); a value that is not a number breaks it. */
  | { check: 'range'; min?: string; max?: string }
  /** The site's simplified formats (not full standards): email, a YYYY-MM-DD date that exists, digits (of a length). */
  | { check: 'format'; format: 'email' | 'date' | 'digits'; length?: number }
  /** The value appears in a column of another table (a reference, master data). */
  | { check: 'in'; ref: { table: string; column: string } }
  /** The value equals the other table's, on the row whose `key` is this row's key; a key it lacks is not judged. */
  | { check: 'same-as'; ref: { table: string; key: string; column: string } }
  /** A date at most `days` before `asOf` (YYYY-MM-DD); a date that does not exist is not judged. */
  | { check: 'not-older'; days: number; asOf: string }
);
/** CA8: a bar or line chart of a table, drawn on the server (case-chart.tsx); its table is its text version. */
export interface CaseChart {
  id: string; title: string; table: string; kind: 'bar' | 'line';
  /** A text column: the categories or periods (at most CASE_LIMITS.chartCategories). */
  x: string;
  /** 1–4 numeric columns, written or derived with `show`. */
  series: string[];
  /** Where the value axis starts ("0" when left out); not 0 is said on the chart and in its caption. */
  axisFrom?: string;
  /** Categories marked with a hatched band and ★, and named in the caption. */
  highlight?: string[];
}
/**
 * CA10: a supply chain of 2–4 tiers run week by week on the lesson's fixed ordering rule (supply.ts, MIS0 §5.4). The
 * engine adds virtual tables to the scenario: one per tier, `supply:<tier id>` (週, 收到的需求, 到貨, 訂單, 庫存), and
 * `supply:summary` (one row per tier: 層, 訂單最小, 訂單最大, 訂單全距, 放大倍數), which the usual queries and charts read.
 */
export interface CaseSupply {
  /** From downstream to upstream (the retailer first): lead time 0–4 weeks, starting inventory a whole number. */
  tiers: { id: string; label: string; leadTime: number; start: number }[];
  /** The end customers' demand each week: whole numbers 0–10000, 2–26 weeks. */
  demand: number[];
  /** The forecast: this week's demand received (`last`), or the average of the last 1–4 weeks. */
  forecast: 'last' | { average: number };
  /** Every tier forecasts from the end customers' demand (information sharing) instead of the orders it receives. */
  share: boolean;
  /** An example only: show the generated tables and the week-by-week explorer (an exercise never asks about them). */
  worked?: boolean;
}
/** CA6: one task of a schedule: its code (a capital letter, or one and a digit), whole days, and the tasks it waits for. */
export interface ScheduleTask { id: string; name: string; days: number; after: string[] }
/**
 * CA6: a project's tasks, scheduled by the critical path method (schedule.ts). The engine adds two virtual tables:
 * `schedule:tasks` (代號, 工作, 天數, 前置工作, 最早開始, 最早完成, 最晚開始, 最晚完成, 總浮時; one row a task) and
 * `schedule:summary` (情況, 總工期, 多幾天, 要徑的條數, 要徑: the plan as written, then each of `changes`).
 */
export interface CaseSchedule {
  tasks: ScheduleTask[];
  /** What if some tasks took a different number of days: each change is a row of the summary. */
  changes?: { label: string; days: Record<string, number> }[];
  /** An example only: show the computed tables, the Gantt chart and the explorer (an exercise never asks about them). */
  worked?: boolean;
}
/**
 * CA6: a Scrum team's completed points, sprint by sprint (the oldest first), and the points left (velocity.ts). The engine
 * adds the virtual table `velocity:summary`, one row: 採計的 Sprint 數, 點數合計, 速度, 剩餘點數, 還要幾個 Sprint, 最快幾個 Sprint,
 * 最慢幾個 Sprint.
 */
export interface CaseVelocity {
  sprints: number[];
  /** The velocity is the average of this many of the latest sprints. */
  last: number;
  remaining: number;
  /** An example only: show the computed table. */
  worked?: boolean;
}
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
  /** CA8: also draw it as a grid (two conditions: rows the first, columns the second; an example, never an exercise's table). */
  grid?: boolean;
}

/** CA3: year 0 is the initial investment; amounts are whole 元; the discount rate is in basis points (500 = 5%). */
export interface CaseFinance {
  rateBasisPoints: number;
  years: { cost: number; benefit: number }[];
  /** Show the computed net, cumulative and discounted flows, payback, ROI and NPV under the data (an example only). */
  worked?: boolean;
}
/** MIS-4b CA11: one of several cash flows of a scenario (a project, an option), named for queries and finance columns. */
export type CaseCashFlow = CaseFinance & { id: string; label: string };

export interface CaseScenario {
  id: string; title: string; description: string;
  tables?: CaseTable[]; cards?: CaseCard[]; decisionTables?: DecisionTable[]; finance?: CaseFinance;
  /** CA11: several cash flows (at most 12), instead of one `finance`; a finance query names one with `flow`. */
  cashFlows?: CaseCashFlow[];
  /** CA8: charts of the scenario's tables. */
  charts?: CaseChart[];
  /** CA9: the scenario's rule library. */
  rules?: QualityRule[];
  /** CA10: a supply chain the engine runs (its tables are `supply:<tier id>` and `supply:summary`). */
  supply?: CaseSupply;
  /** CA6: a project schedule (its tables are `schedule:tasks` and `schedule:summary`). */
  schedule?: CaseSchedule;
  /** CA6: a team's velocity (its table is `velocity:summary`). */
  velocity?: CaseVelocity;
}

/** A row filter: a column compared with a value, or with another column of the same row (`other`). */
export interface CaseFilter { column: string; op: '==' | '!=' | '<' | '<=' | '>' | '>='; value?: string | number; other?: string }
/** What a ranking sorts by: a numeric column, the product of two, or a weighted sum (integer weights). */
export type CaseScore = { column: string } | { product: [string, string] } | { weights: Record<string, number> };
export const FINANCE_METRICS = ['net', 'cumulative', 'discounted', 'total-cost', 'total-benefit', 'payback', 'roi', 'npv'] as const;
export type FinanceMetric = typeof FINANCE_METRICS[number];
export const DECISION_METRICS = ['combinations', 'uncovered', 'contradictions', 'rules'] as const;
export type DecisionMetric = typeof DECISION_METRICS[number];
/** CA7: how a ranking within groups scores each group from its rows (`count` needs no score; `range` is max − min). */
export const GROUP_AGGREGATES = ['sum', 'avg', 'min', 'max', 'count', 'range'] as const;
export type GroupAggregate = typeof GROUP_AGGREGATES[number];

/**
 * A value computed from the exercise's scenario (§6.3). Tables: one cell (by row number from 1, or the one row `where`
 * selects), a sum (of a column or of a score), a count, the values of the rows `where` selects (a list, any order), or a ranking (the row at
 * `position`, or the whole order when it is left out). CA2: the actions a decision table gives for `when`, or a count
 * about the table. CA3: a finance metric (net, cumulative and discounted need `year`). CA7: a ratio of two values (a cell,
 * sum, count or violations count), rounded once at the end; a ranking of groups (`group`, `agg`). CA9: the rows that
 * break any of the rules (a list in any order), how many do, or how many break none. CA8: how many times one category's
 * bar or point looks (from the axis start) or is (from 0) another's. Blank cells (a derived column's) take no part in
 * sums, rankings or comparisons; a cell query on one is an error. CA4: a contrast measure of a row's colour pair, or the
 * candidate fix that reaches AA with the smallest change.
 */
export type CaseQuery =
  | { query: 'cell'; table: string; column: string; row?: number; where?: CaseFilter[]; unit?: string }
  /** `column`, or `by` a score (the product of two columns: a count times a unit cost). */
  | { query: 'sum'; table: string; column?: string; by?: CaseScore; where?: CaseFilter[]; unit?: string }
  | { query: 'count'; table: string; where?: CaseFilter[]; unit?: string }
  | { query: 'select'; table: string; column: string; where: CaseFilter[] }
  /** `by` may be left out only for `agg: 'count'`; with `group`, `label` is the group and there is no `tieBreak`. */
  | { query: 'rank'; table: string; by?: CaseScore; order: 'desc' | 'asc'; label: string; position?: number; tieBreak?: string[]; where?: CaseFilter[]; group?: string; agg?: GroupAggregate }
  | { query: 'rule'; table: string; when: Record<string, string> }
  | { query: 'decision'; table: string; metric: DecisionMetric }
  /** CA11: `flow` names one of the scenario's `cashFlows` (needed when it has them). */
  | { query: 'finance'; metric: FinanceMetric; year?: number; flow?: string }
  /** `of` and `to` are cell, sum, count or violations (count, passing) queries; `unit` is % with `percent`. */
  | { query: 'ratio'; of: CaseQuery; to: CaseQuery; percent?: boolean; decimals: number; unit?: string }
  | { query: 'violations'; table: string; rules: string[]; metric: 'rows' | 'count' | 'passing'; unit?: string }
  /** `series` is needed when the chart has more than one. */
  | { query: 'chart'; chart: string; metric: 'visual-ratio' | 'actual-ratio'; a: string; b: string; series?: string; decimals: number }
  /**
   * CA4: WCAG 2.x on one solid colour pair of a row (`row` from 1, or the one row `where` selects), with
   * src/lib/contrast.ts. `text` and `background` are #rrggbb columns. ratio: two decimals; luminance-text and
   * luminance-background: four decimals; a number blank takes either the value rounded down or rounded half up.
   * level: AAA, AA or 未達 AA, compared on the exact ratio, for the text size of `size` (px, a numeric column) and `bold`
   * (是 or 否; not bold when left out), large text by isLargeText. Text contrast only (1.4.3, 1.4.6), not non-text (1.4.11).
   */
  | { query: 'contrast'; table: string; text: string; background: string; row?: number; where?: CaseFilter[];
      measure: 'ratio' | 'luminance-text' | 'luminance-background' | 'level'; size?: string; bold?: string }
  /**
   * CA4: the candidate fix. Among the rows `where` selects (every row when left out), the `label` of the one whose pair
   * reaches AA (for its `size` and `bold`) with the smallest `change`, a numeric column of 0 or more (the lesson's
   * lightness change, written or derived): "which candidate reaches AA with the smallest change".
   */
  | { query: 'contrast'; table: string; text: string; background: string; where?: CaseFilter[]; measure: 'fix'; size: string; bold?: string; label: string; change: string };

export interface CaseBlank { id: string; label: string; query: CaseQuery }
export interface CaseOption { id: string; label: string }
/**
 * classify `limits`: per category, the total of a numeric column of `table` over the items placed in it, each item's
 * row being the one whose `match` column holds the item's id (MoSCoW against a capacity).
 */
export interface ClassifyLimits { table: string; match: string; column: string; min?: Record<string, number>; max?: Record<string, number> }
/**
 * A matrix rule, shown before the check: how many cells of a line hold a value, or one cell that must (not) hold it.
 * FIX-MATRIX: its label says what is checked and never which cell holds what; a check never names a cell left blank.
 * CA7: a count's `value` may list several values, any of which counts (exactly one A, where A／R is an A too).
 */
export type MatrixRule =
  | { rule: 'count'; label: string; per: 'row' | 'column'; value: string | string[]; min?: number; max?: number; lines?: string[]; of?: string[] }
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
  'rules.missed': '規則抓到每一筆有問題的資料',
  'rules.extra': '規則不誤判沒有問題的資料',
  'rules.too-many': '規則數不超過上限',
  'portfolio.mandatory': '必選的項目都要投資',
  'portfolio.requires': '相依的項目一起投資',
  'portfolio.excludes': '互斥的項目最多投資一個',
  'portfolio.budget': '成本合計不超過預算',
  'portfolio.optimal': '在符合條件的組合中價值最高',
} as const;
export type CaseRule = keyof typeof CASE_RULES;

/** A learner's answer, by key: an item's category, `order`, a matrix cell `row|column`, `value`, `choice`, a blank's id, a decision-table cell `rule.field`, or a rule id ('yes' when chosen). */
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
  /** CA9: choose rules from `bank` (at most `max`) that catch exactly the rows of `table` the `reference` rules catch. */
  | { kind: 'rules'; table: string; bank: string[]; reference: string[]; max?: number }
  /**
   * CA11: invest in each item (a card) or not ('yes' or ''). Each item has one row of `table` whose `match` column holds
   * its id; `cost` is a numeric column and `value` a score of the row; the total cost stays within `budget` (a number).
   * `mandatory` items are chosen, `requires` [a, b]: choosing a needs b, `excludes` [a, b]: not both. Every portfolio that
   * keeps the conditions with the best total value passes (portfolio.ts lists them all, at most 2¹² = 4,096).
   */
  | { kind: 'portfolio'; items: string[]; table: string; match: string; cost: string; value: CaseScore; budget: string;
      mandatory?: string[]; requires?: [string, string][]; excludes?: [string, string][] }
);
export type CaseExerciseKind = CaseExercise['kind'];

export interface CaseLessonContent { scenarios: CaseScenario[]; exercises: CaseExercise[] }

/** §6.2 limits, kept small so checks stay cheap and pages fit a phone (MIS0 §5.7 adds CA7–CA9's). */
export const CASE_LIMITS = { tableRows: 50, tableColumns: 10, cards: 30, classifyItems: 20, orderItems: 12, matrixRows: 12, matrixColumns: 8,
  conditions: 6, combinations: 256, financeYears: 10, maxRateBasisPoints: 5000, maxAmount: 10_000_000_000, maxDecimals: 4,
  derivedColumns: 6, chartCategories: 24, chartSeries: 4, qualityRules: 12, supplyTiers: 4, supplyWeeks: 26, supplyLeadTime: 4,
  supplyAverage: 4, supplyDemand: 10_000, supplyStart: 100_000,
  scheduleTasks: 30, scheduleDays: 90, scheduleName: 14, scheduleChanges: 6, criticalPaths: 4,
  velocitySprints: 26, velocityPoints: 1000, velocityRemaining: 100_000, cashFlows: 12, portfolioItems: 12 } as const;
