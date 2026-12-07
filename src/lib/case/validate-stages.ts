import { analyzeDecisionTable } from './decision';
import { deriveTable } from './derive';
import { caughtRows, dayNumber, isBlank, rowKeys, ruleViolations } from './quality';
import { scoreColumns } from './query';
import { add, cmp, parseDecimal, toDecimal, ZERO, type Rat } from './rational';
import { CASE_LIMITS, type CaseExercise, type CaseFilter, type CaseQuery, type CaseScenario, type CaseTable } from './types';
import { colorColumnProblems, contrastProblems } from './validate-contrast';

/*
 * MIS-2: what caseContentProblems (validate.ts) checks in the CA7–CA9 parts (docs/curriculum/MIS0_CASE_ANALYSIS_CAPABILITY.md
 * §5.1–§5.3, §5.7). CA7: derived columns of the right shape that compute for every row (no division by zero, every value
 * in a bin, every lookup covered by its decision table with one action), at most six a table, and totals that hold. CA9:
 * a key column with distinct names, rules of a known shape on columns that exist, at most twelve a scenario. CA8: charts
 * of a text column against 1–4 numeric series without blanks, at most 24 categories, an axis start no larger than the
 * smallest value; a grid table has exactly two conditions. Exercises may not ask about a derived column the page shows.
 * UI-3 CA4: colour columns and a contrast query's colour columns hold #rrggbb only; size and bold columns are numbers of
 * px and 是／否; and no answer depends on rounding (validate-contrast.ts).
 */

const decimalsOk = (n: unknown) => Number.isInteger(n) && (n as number) >= 0 && (n as number) <= CASE_LIMITS.maxDecimals;
/** The names of the derived columns the page shows, by table. */
const shownDerived = (t: CaseTable) => new Set((t.derive ?? []).filter(d => d.show).map(d => d.name));
const derivedOf = (t: CaseTable) => new Set((t.derive ?? []).map(d => d.name));

/** The shape of a table's derived columns; false when they cannot be computed. */
function derivedShapeProblems(t: CaseTable, s: CaseScenario, report: (what: string) => void): boolean {
  let ok = true;
  const fail = (what: string) => { report(what); ok = false; };
  const derive = t.derive ?? [];
  if (derive.length > CASE_LIMITS.derivedColumns) fail(`table ${t.id} has ${derive.length} derived columns; at most ${CASE_LIMITS.derivedColumns}`);
  for (const d of derive) if (t.head.includes(d.name)) fail(`table ${t.id}: the derived column "${d.name}" needs a name no other column has`);
  for (const d of derive) {
    if (d.op === 'bin') {
      const mins = d.bins.map(b => parseDecimal(b.min ?? ''));
      if (!d.bins.length || mins.some(m => !m) || d.bins.some(b => !b.label?.trim()) || new Set(d.bins.map(b => b.label)).size !== d.bins.length)
        fail(`table ${t.id}: the bins of ${d.name} need numbers as thresholds and distinct labels`);
      else if (mins.some((m, i) => i && cmp(m!, mins[i - 1]!) >= 0)) fail(`table ${t.id}: the bins of ${d.name} go from the largest threshold down, each different`);
    } else if (d.op === 'rule') {
      const dt = s.decisionTables?.find(x => x.id === d.table);
      if (dt) {
        const a = analyzeDecisionTable(dt);
        if (a.uncovered.length || a.contradictions.length) fail(`table ${t.id}: the derived column ${d.name} looks up decision table ${dt.id}, which must be complete and without contradictions`);
      }
    } else {
      if (!decimalsOk(d.decimals)) fail(`table ${t.id}: the derived column ${d.name} needs 0–${CASE_LIMITS.maxDecimals} decimals`);
      if (d.op === 'change' && !['diff', 'growth', 'ratio'].includes(d.mode)) fail(`table ${t.id}: the change column ${d.name} is diff, growth or ratio`);
      if (d.op === 'div' && d.round !== undefined && d.round !== 'half-up' && d.round !== 'up') fail(`table ${t.id}: the division ${d.name} rounds half-up or up`);
    }
  }
  return ok;
}

function tableProblems(t: CaseTable, s: CaseScenario, fail: (what: string) => void) {
  colorColumnProblems(t, fail);
  if (t.key !== undefined) {
    const i = t.head.indexOf(t.key);
    if (i < 0) fail(`table ${t.id} has no key column ${t.key}`);
    else if (t.rows.some(r => isBlank(r[i])) || new Set(t.rows.map(r => r[i])).size !== t.rows.length) fail(`table ${t.id}: the key column ${t.key} needs a distinct, non-blank name in every row`);
  }
  if (!t.derive?.length && !t.totals?.length) return;
  if (!derivedShapeProblems(t, s, fail)) return;
  let d: CaseTable;
  try { d = deriveTable(t, s); } catch (err) { fail((err as Error).message); return; }
  for (const total of t.totals ?? []) {
    const c = d.head.indexOf(total.column), g = total.group === undefined ? -1 : d.head.indexOf(total.group), want = parseDecimal(total.equals ?? '');
    if (c < 0 || !d.numeric?.includes(total.column) || (total.group !== undefined && g < 0) || !want) { fail(`table ${t.id}: the total of ${total.column} needs a numeric column, a known group column and a number`); continue; }
    const sums = new Map<string, Rat>();
    for (const r of d.rows) if (r[c] !== '') sums.set(g < 0 ? '' : r[g], add(sums.get(g < 0 ? '' : r[g]) ?? ZERO, parseDecimal(r[c])!));
    for (const [group, got] of sums) if (cmp(got, want) !== 0)
      fail(`table ${t.id}: the total of ${total.column}${g < 0 ? '' : ` for ${group}`} is ${toDecimal(got, CASE_LIMITS.maxDecimals).replace(/\.?0+$/, '')}; it must be ${total.equals}`);
  }
}

function qualityProblems(s: CaseScenario, fail: (what: string) => void) {
  const rules = s.rules ?? [];
  if (rules.length > CASE_LIMITS.qualityRules) fail(`has ${rules.length} quality rules; at most ${CASE_LIMITS.qualityRules}`);
  if (new Set(rules.map(r => r.id)).size !== rules.length || rules.some(r => !r.id?.trim())) fail('needs quality rules with distinct ids');
  if (new Set(rules.map(r => r.label?.trim())).size !== rules.length) fail('needs quality rules with distinct labels');
  const column = (table: string, column: string) => !!s.tables?.find(t => t.id === table)?.head.includes(column);
  for (const r of rules) {
    let ok = true;
    const bad = (what: string) => { fail(`rule ${r.id}: ${what}`); ok = false; };
    if (!r.label?.trim() || !r.dimension?.trim()) bad('needs a label and a dimension');
    if (!column(r.table, r.column)) { bad(`checks ${r.table}/${r.column}, which is not a column the scenario writes`); continue; }
    switch (r.check) {
      case 'required': case 'unique': break;
      case 'one-of': if (!r.values?.length || new Set(r.values).size !== r.values.length) bad('lists distinct values'); break;
      case 'range': {
        const min = r.min === undefined ? undefined : parseDecimal(r.min), max = r.max === undefined ? undefined : parseDecimal(r.max);
        if ((r.min === undefined && r.max === undefined) || (r.min !== undefined && !min) || (r.max !== undefined && !max) || (min && max && cmp(min, max) > 0)) bad('needs a number min, max or both, min not above max');
        break;
      }
      case 'format':
        if (!['email', 'date', 'digits'].includes(r.format)) bad('is an email, date or digits format');
        else if (r.length !== undefined && (r.format !== 'digits' || !Number.isInteger(r.length) || r.length < 1)) bad('a length is a positive whole number of digits');
        break;
      case 'in': if (!column(r.ref?.table, r.ref?.column)) bad('refers to a column the scenario does not write'); break;
      case 'same-as': {
        const ref = s.tables?.find(t => t.id === r.ref?.table), k = ref?.head.indexOf(r.ref.key) ?? -1;
        if (!ref || k < 0 || !ref.head.includes(r.ref.column)) bad('refers to a key and a column the scenario does not write');
        else if (new Set(ref.rows.map(x => x[k])).size !== ref.rows.length) bad(`the key ${r.ref.key} of ${ref.id} repeats a value`);
        if (!s.tables?.find(t => t.id === r.table)?.key) bad(`table ${r.table} needs a key column to be compared row by row`);
        break;
      }
      case 'not-older': if (!Number.isInteger(r.days) || r.days < 0 || dayNumber(r.asOf) === undefined) bad('needs whole days and an asOf date (YYYY-MM-DD)'); break;
      default: bad(`has an unknown check ${(r as { check: string }).check}`); continue;
    }
    if (ok) try { ruleViolations(r, s); } catch (err) { bad((err as Error).message); }
  }
}

function chartProblems(s: CaseScenario, fail: (what: string) => void) {
  for (const c of s.charts ?? []) {
    const bad = (what: string) => fail(`chart ${c.id}: ${what}`);
    const authored = s.tables?.find(t => t.id === c.table);
    if (!c.title?.trim() || !authored) { bad(`needs a title and a table of the scenario (not ${c.table})`); continue; }
    if (c.kind !== 'bar' && c.kind !== 'line') bad('is a bar or a line chart');
    let t: CaseTable;
    try { t = deriveTable(authored, s); } catch { continue; } // reported with the table
    const x = t.head.indexOf(c.x);
    if (x < 0 || t.numeric?.includes(c.x)) bad(`its categories (x) are a text column of ${t.id}, not ${c.x}`);
    else if (t.rows.some(r => isBlank(r[x])) || new Set(t.rows.map(r => r[x])).size !== t.rows.length) bad(`its categories (${c.x}) need distinct, non-blank names`);
    if (t.rows.length > CASE_LIMITS.chartCategories) bad(`has ${t.rows.length} categories; at most ${CASE_LIMITS.chartCategories}`);
    if (!c.series?.length || c.series.length > CASE_LIMITS.chartSeries || new Set(c.series).size !== c.series.length) bad(`needs 1–${CASE_LIMITS.chartSeries} distinct series`);
    const hidden = new Set([...derivedOf(authored)].filter(n => !shownDerived(authored).has(n)));
    const from = parseDecimal(c.axisFrom ?? '0');
    if (!from) bad(`its axis start ${c.axisFrom} is not a number`);
    for (const name of c.series ?? []) {
      const i = t.head.indexOf(name);
      if (i < 0 || !t.numeric?.includes(name)) { bad(`its series ${name} is not a numeric column of ${t.id}`); continue; }
      if (hidden.has(name)) { bad(`draws ${name}, a derived column the page does not show (an exercise may ask for it)`); continue; }
      if (t.rows.some(r => r[i] === '')) { bad(`its series ${name} has a blank value`); continue; }
      if (from && t.rows.some(r => cmp(parseDecimal(r[i])!, from) < 0)) bad(`its axis starts at ${c.axisFrom ?? '0'}, above a value of ${name}`);
    }
    const names = x < 0 ? [] : t.rows.map(r => r[x]);
    if ((c.highlight ?? []).some(h => !names.includes(h)) || new Set(c.highlight ?? []).size !== (c.highlight ?? []).length) bad('highlights only its own categories, each once');
  }
  for (const t of s.decisionTables ?? []) if (t.grid && t.conditions.length !== 2) fail(`decision table ${t.id} is drawn as a grid, which needs exactly two conditions`);
}

/** The CA7–CA9 problems of a scenario (validate.ts prefixes the scenario). */
export function stageScenarioProblems(s: CaseScenario): string[] {
  const problems: string[] = [];
  const fail = (what: string) => problems.push(what);
  for (const t of s.tables ?? []) tableProblems(t, s, fail);
  qualityProblems(s, fail);
  chartProblems(s, fail);
  return problems;
}

const filterColumns = (where: readonly CaseFilter[] = []) => where.flatMap(f => f.other === undefined ? [f.column] : [f.column, f.other]);
/** A query and the queries inside it (a ratio's two parts). */
const parts = (q: CaseQuery): CaseQuery[] => q.query === 'ratio' ? [q, ...parts(q.of), ...parts(q.to)] : [q];
/** The table columns a query reads, by table (ratio: both of its parts). */
export function queryColumns(q: CaseQuery): [string, string[]][] {
  switch (q.query) {
    case 'cell': return [[q.table, [q.column, ...filterColumns(q.where)]]];
    case 'sum': return [[q.table, [...q.column ? [q.column] : [], ...scoreColumns(q.by), ...filterColumns(q.where)]]];
    case 'count': return [[q.table, filterColumns(q.where)]];
    case 'select': return [[q.table, [q.column, ...filterColumns(q.where)]]];
    case 'rank': return [[q.table, [q.label, ...q.group ? [q.group] : [], ...scoreColumns(q.by), ...q.tieBreak ?? [], ...filterColumns(q.where)]]];
    case 'ratio': return [...queryColumns(q.of), ...queryColumns(q.to)];
    case 'contrast': return [[q.table, [q.text, q.background, ...q.size !== undefined ? [q.size] : [], ...q.bold !== undefined ? [q.bold] : [],
      ...q.measure === 'fix' ? [q.label, q.change] : [], ...filterColumns(q.where)]]];
    default: return [];
  }
}
/** An exercise's queries: decimals in range, and no derived column the page already shows. */
export function stageQueryProblems(queries: readonly CaseQuery[], s: CaseScenario): string[] {
  const problems: string[] = [];
  // A ratio's parts are visited one by one (parts), so a ratio's own columns are not read twice.
  for (const q of queries.flatMap(parts)) {
    if ((q.query === 'ratio' || q.query === 'chart') && !decimalsOk(q.decimals)) problems.push(`a ${q.query} query needs 0–${CASE_LIMITS.maxDecimals} decimals`);
    if (q.query === 'violations' && (!q.rules?.length || new Set(q.rules).size !== q.rules.length)) problems.push('a violations query names its rules, each once');
    if (q.query === 'contrast') problems.push(...contrastProblems(q, s));
    if (q.query !== 'ratio') for (const [table, columns] of queryColumns(q)) {
      const t = s.tables?.find(x => x.id === table), shown = t ? shownDerived(t) : new Set<string>();
      for (const c of new Set(columns)) if (shown.has(c)) problems.push(`asks about the derived column ${c} of table ${table}, which the page shows (only hidden derived columns are asked)`);
    }
  }
  return problems;
}

/** The rules exercise (§5.3): a table with a key, a bank of the scenario's rules on it, a reference that catches some rows but not all. */
export function rulesExerciseProblems(e: CaseExercise & { kind: 'rules' }, s: CaseScenario, bad: (what: string) => void) {
  try { rowKeys(s, e.table); } catch (err) { bad((err as Error).message); return; }
  const known = (id: string) => s.rules?.find(r => r.id === id);
  if (e.bank.length < 2 || e.bank.length > CASE_LIMITS.qualityRules || new Set(e.bank).size !== e.bank.length) bad(`needs a bank of 2–${CASE_LIMITS.qualityRules} distinct rules`);
  for (const id of e.bank) if (known(id)?.table !== e.table) bad(`bank rule ${id} is not a rule of the scenario on table ${e.table}`);
  if (!e.reference.length || new Set(e.reference).size !== e.reference.length || e.reference.some(id => !e.bank.includes(id))) bad('needs reference rules, each once and in the bank');
  if (e.bank.length < e.reference.length + 1) bad('needs at least one rule in the bank besides the reference (a distractor)');
  if (e.max !== undefined && (!Number.isInteger(e.max) || e.max < e.reference.length || e.max > e.bank.length)) bad('a max is a whole number from the reference\'s size to the bank\'s');
  try {
    const rows = caughtRows(s, e.table, e.reference), all = s.tables!.find(t => t.id === e.table)!.rows.length;
    if (!rows.length || rows.length === all) bad(`the reference rules catch ${rows.length} of ${all} rows; they must catch some rows but not all`);
  } catch (err) { bad((err as Error).message); }
}
