import { checkCaseAnswer, answerKeys, blanksOf, decisionBlanks, formatCaseValue, matchesCaseValue, referenceCaseAnswer, referenceOrder } from './check';
import { analyzeDecisionTable, decisionTableProblems } from './decision';
import { resolveScenario } from './derive';
import { financeOf, financeProblems } from './finance';
import { analyzePortfolio, portfolioItems } from './portfolio';
import { isSupplyTable, supplyProblems, withSupplyTables } from './supply';
import { cmp, decimalsOf, isWhole, parseDecimal, rat, ZERO } from './rational';
import { scheduleProblems } from './schedule';
import { caseQueryValue, columnIndex, decisionTableById, isNumeric, scoreColumns, tableById } from './query';
import { CASE_LIMITS, CASE_RULES, type CaseExercise, type CaseLessonContent, type CaseQuery, type CaseScenario } from './types';
import { queryColumns, rulesExerciseProblems, stageQueryProblems, stageScenarioProblems } from './validate-stages';
import { isPlanTable, planTableShown, velocityProblems } from './velocity';

/*
 * SA-0a: everything the validator checks in `content.cases` (§6.5; validateContent runs it and prefixes the lesson id).
 * Scenarios: unique ids, tables that are not ragged with numbers in their numeric columns, decision tables and cash flows
 * of the right shape, all within CASE_LIMITS. Exercises: a scenario that exists, items and fields that exist, every
 * query computable with the type its kind asks for, exactly one right option, a starting point that does not already
 * pass, a reference answer that passes its own check, and typical mistakes that answer only what is asked and fail on
 * the rule they name. MIS-2: the CA7–CA9 parts (validate-stages.ts); exercises are checked on the scenario with its
 * derived columns computed (derive.ts resolveScenario), as the page and the board see it. MIS-4a (CA10): a supply chain
 * of the right shape (supply.ts), no authored table named like its virtual tables, and no exercise about a virtual table
 * the page shows (a worked example's, or one a chart draws). CA6: the same for a schedule and a velocity (schedule.ts,
 * velocity.ts), which charts cannot draw. MIS-4b CA11: either one cash flow (finance) or 2–12 (cashFlows) with distinct
 * ids and labels, each of CA3's shape; a portfolio whose items have one row each, whole costs and budget, conditions on
 * its own items, at least one portfolio that keeps them, and choosing nothing failing (portfolio.ts).
 */

function scenarioProblems(s: CaseScenario): string[] {
  const problems: string[] = [];
  const fail = (what: string) => problems.push(`scenario ${s.id}: ${what}`);
  if (!s.title?.trim() || !s.description?.trim()) fail('needs a title and a description');
  if (!s.tables?.length && !s.cards?.length && !s.decisionTables?.length && !s.finance && !s.cashFlows?.length && !s.supply && !s.schedule && !s.velocity) fail('needs data: tables, cards, decision tables, cash flows, a supply chain, a schedule or a velocity');
  const ids = [...(s.tables ?? []).map(t => t.id), ...(s.cards ?? []).map(c => c.id), ...(s.decisionTables ?? []).map(t => t.id)];
  if (new Set(ids).size !== ids.length) fail('repeats an id among its tables, cards and decision tables');
  if (new Set((s.charts ?? []).map(c => c.id)).size !== (s.charts ?? []).length || s.charts?.some(c => !c.id?.trim())) fail('needs charts with distinct ids');
  for (const t of s.tables ?? []) {
    if (isSupplyTable(t.id)) fail(`table ${t.id}: ids starting with supply: are the supply chain's (the engine computes them)`);
    if (isPlanTable(t.id)) fail(`table ${t.id}: ids starting with schedule: or velocity: are the engine's`);
    if (!t.title?.trim() || !t.head.length || t.head.length > CASE_LIMITS.tableColumns || new Set(t.head).size !== t.head.length) fail(`table ${t.id} needs a title and 1–${CASE_LIMITS.tableColumns} distinct column names`);
    if (!t.rows.length || t.rows.length > CASE_LIMITS.tableRows) fail(`table ${t.id} needs 1–${CASE_LIMITS.tableRows} rows`);
    if (t.rows.some(r => r.length !== t.head.length)) fail(`table ${t.id} is ragged`);
    for (const column of t.numeric ?? []) {
      const i = t.head.indexOf(column);
      if (i < 0) { fail(`table ${t.id} has no column ${column}`); continue; }
      for (const r of t.rows) {
        const v = parseDecimal(r[i] ?? '');
        if (!v || decimalsOf(r[i]) > CASE_LIMITS.maxDecimals || Math.abs(Number(r[i])) > CASE_LIMITS.maxAmount) fail(`table ${t.id}: ${r[i]} in ${column} is not a number with at most ${CASE_LIMITS.maxDecimals} decimals and a magnitude up to ${CASE_LIMITS.maxAmount}`);
      }
    }
  }
  if ((s.cards?.length ?? 0) > CASE_LIMITS.cards) fail(`has more than ${CASE_LIMITS.cards} cards`);
  for (const c of s.cards ?? []) if (!c.text?.trim()) fail(`card ${c.id} needs text`);
  for (const t of s.decisionTables ?? []) problems.push(...decisionTableProblems(t).map(p => `scenario ${s.id}: ${p}`));
  if (s.finance) problems.push(...financeProblems(s.finance).map(p => `scenario ${s.id}: ${p}`));
  if (s.cashFlows) {
    const flows = s.cashFlows;
    if (s.finance) fail('has either one cash flow (finance) or several (cashFlows), not both');
    if (flows.length < 2) fail('several cash flows (cashFlows) are at least 2; one goes in finance');
    if (flows.length > CASE_LIMITS.cashFlows) fail(`has ${flows.length} cash flows; at most ${CASE_LIMITS.cashFlows} cash flows`);
    if (flows.some(f => !f.id?.trim() || !f.label?.trim()) || new Set(flows.map(f => f.id)).size !== flows.length || new Set(flows.map(f => f.label.trim())).size !== flows.length)
      fail('cash flows need distinct ids and labels');
    for (const f of flows) problems.push(...financeProblems(f).map(p => `scenario ${s.id}: cash flow ${f.id}: ${p}`));
  }
  if (s.supply) problems.push(...supplyProblems(s.supply).map(p => `scenario ${s.id}: ${p}`));
  if (s.schedule) problems.push(...scheduleProblems(s.schedule).map(p => `scenario ${s.id}: ${p}`));
  if (s.velocity) problems.push(...velocityProblems(s.velocity).map(p => `scenario ${s.id}: ${p}`));
  // CA10: charts may draw the supply chain's virtual tables, so the stages see them.
  if (!problems.length) problems.push(...stageScenarioProblems(withSupplyTables(s)).map(p => `scenario ${s.id}: ${p}`));
  return problems;
}

/** The kind-specific checks of an exercise's data; `sound` is false when its answers cannot be computed. */
function exerciseDataProblems(e: CaseExercise, s: CaseScenario, fail: (what: string) => void): boolean {
  let sound = true;
  const bad = (what: string) => { fail(what); sound = false; };
  const cards = (items: string[], max: number) => {
    if (items.length < 2 || items.length > max || new Set(items).size !== items.length) bad(`needs 2–${max} distinct items`);
    for (const i of items) if (!s.cards?.some(c => c.id === i)) bad(`item ${i} is not a card of scenario ${s.id}`);
  };
  const options = (list: { id: string; label: string }[], what: string, min: number) => {
    if (list.length < min || new Set(list.map(o => o.id)).size !== list.length || new Set(list.map(o => o.label.trim())).size !== list.length || list.some(o => !o.id || !o.label.trim()))
      bad(`needs at least ${min} ${what} with distinct ids and labels`);
  };
  const value = (q: Parameters<typeof caseQueryValue>[0], what: string) => {
    try { return caseQueryValue(q, s); } catch (err) { bad(`${what}: ${(err as Error).message}`); }
  };
  switch (e.kind) {
    case 'classify': {
      cards(e.items, CASE_LIMITS.classifyItems);
      options(e.categories, 'categories', 2);
      const known = (c: string) => e.categories.some(x => x.id === c);
      for (const i of e.items) if (!known(e.answer[i] ?? '')) bad(`item ${i} needs a category in answer`);
      for (const k of Object.keys(e.answer)) if (!e.items.includes(k)) bad(`answer names ${k}, which is not an item`);
      for (const [i, list] of Object.entries(e.accept ?? {}))
        if (!e.items.includes(i) || list.some(c => !known(c) || c === e.answer[i]) || new Set(list).size !== list.length) bad(`accept for ${i} lists unknown, repeated or reference categories`);
      if (e.limits) {
        const { table, match, column, min = {}, max = {} } = e.limits;
        try {
          const t = tableById(s, table), m = columnIndex(t, match);
          columnIndex(t, column);
          if (!isNumeric(t, column)) bad(`limits: column ${column} of table ${table} is not numeric`);
          for (const i of e.items) if (t.rows.filter(r => r[m] === i).length !== 1) bad(`limits: item ${i} needs exactly one row of ${table} whose ${match} is ${i}`);
        } catch (err) { bad(`limits: ${(err as Error).message}`); }
        const limits = [...Object.entries(min), ...Object.entries(max)];
        if (!limits.length) bad('limits need a min or max');
        for (const [c, v] of limits) if (!known(c) || !Number.isFinite(v) || v < 0 || v > CASE_LIMITS.maxAmount) bad(`limits: ${c} ${v} is not a category with a limit from 0 to ${CASE_LIMITS.maxAmount}`);
      }
      break;
    }
    case 'order': {
      cards(e.items, CASE_LIMITS.orderItems);
      if (!e.before.length) bad('needs before pairs');
      for (const [a, b] of e.before) if (!e.items.includes(a) || !e.items.includes(b) || a === b) bad(`the pair ${a} → ${b} names an unknown item or the same one twice`);
      if (new Set(e.before.map(p => p.join('→'))).size !== e.before.length) bad('repeats a pair');
      if (sound && !referenceOrder(e)) bad('the before pairs form a cycle');
      if (sound && checkCaseAnswer(e, s, { order: e.items.join(',') }).ok) bad('the starting order already keeps every pair');
      break;
    }
    case 'matrix': {
      options(e.rows, 'rows', 1); options(e.columns, 'columns', 1); options(e.values, 'values', 1);
      if (e.rows.length > CASE_LIMITS.matrixRows || e.columns.length > CASE_LIMITS.matrixColumns) bad(`is larger than ${CASE_LIMITS.matrixRows} × ${CASE_LIMITS.matrixColumns}`);
      if (!e.rules.length) bad('needs rules');
      const row = (id: string) => e.rows.some(r => r.id === id), col = (id: string) => e.columns.some(c => c.id === id), val = (id: string) => e.values.some(v => v.id === id);
      for (const r of e.rules) {
        if (!r.label?.trim()) bad('a rule needs a label');
        const values = typeof r.value === 'string' ? [r.value] : r.value;
        if (!Array.isArray(values) || !values.length || new Set(values).size !== values.length) bad(`rule "${r.label}" counts a value or a list of distinct values`);
        else for (const v of values) if (!val(v)) bad(`rule "${r.label}" counts unknown value ${v}`);
        if (r.rule === 'cell' && (!row(r.row) || !col(r.column))) bad(`rule "${r.label}" names an unknown cell`);
        if (r.rule === 'count') {
          const [lines, cells] = r.per === 'row' ? [row, col] : [col, row];
          if ((r.lines ?? []).some(x => !lines(x)) || (r.of ?? []).some(x => !cells(x))) bad(`rule "${r.label}" names an unknown row or column`);
          if (r.min === undefined && r.max === undefined) bad(`rule "${r.label}" needs a min or max`);
        }
      }
      for (const [k, v] of Object.entries(e.reference)) { const [r, c] = k.split('|'); if (!row(r) || !col(c) || (v && !val(v))) bad(`the reference cell ${k} is not a cell with one of the values`); }
      if (sound && checkCaseAnswer(e, s, {}).ok) bad('an empty matrix already keeps every rule');
      break;
    }
    case 'choice': {
      const v = value(e.query, 'the query');
      if (e.options.length < 2 || new Set(e.options.map(o => o.value.trim())).size !== e.options.length || new Set(e.options.map(o => o.label.trim())).size !== e.options.length)
        bad('needs at least two options with distinct values and labels');
      if (v) {
        const right = e.options.flatMap((o, i) => matchesCaseValue(v, o.value) ? [i] : []);
        if (right.length !== 1) bad(`the data (${formatCaseValue(v)}) makes ${right.length ? right.map(i => `"${e.options[i].label}"`).join(', ') : 'no option'} right; exactly one option must be`);
      }
      break;
    }
    case 'decision-table': {
      try {
        const t = decisionTableById(s, e.table), a = analyzeDecisionTable(t);
        if (a.uncovered.length || a.contradictions.length) bad(`the policy's table ${t.id} must be complete and without contradictions`);
        if (t.expand) bad(`the table ${t.id} expands its combinations, which shows the blanks; an exercise's table does not`);
        if (t.grid) bad(`the table ${t.id} is drawn as a grid, which shows the blanks; an exercise's table is not`);
        if (!e.blanks.length) bad('needs blanks');
        for (const b of e.blanks) {
          if (!t.rules.some(r => r.id === b.rule)) bad(`blank names unknown rule ${b.rule}`);
          for (const f of b.fields ?? []) if (!t.conditions.some(c => c.id === f) && !t.actions.some(x => x.id === f)) bad(`blank of rule ${b.rule} names unknown field ${f}`);
        }
        const keys = decisionBlanks(e, t).map(b => b.key);
        if (new Set(keys).size !== keys.length) bad('blanks a cell twice');
      } catch (err) { bad((err as Error).message); }
      break;
    }
    case 'rules': rulesExerciseProblems(e, s, bad); break;
    case 'portfolio': {
      cards(e.items, CASE_LIMITS.portfolioItems);
      const item = (id: string) => e.items.includes(id), mandatory = e.mandatory ?? [];
      const budget = parseDecimal(e.budget ?? '');
      if (!budget || !isWhole(budget) || cmp(budget, ZERO) < 0 || cmp(budget, rat(CASE_LIMITS.maxAmount)) > 0) bad(`the budget ${e.budget} is a whole number from 0 to ${CASE_LIMITS.maxAmount}`);
      for (const id of mandatory) if (!item(id)) bad(`mandatory names ${id}, which is not an item`);
      if (new Set(mandatory).size !== mandatory.length) bad('mandatory repeats an item');
      for (const [what, pairs, ordered] of [['requires', e.requires ?? [], true], ['excludes', e.excludes ?? [], false]] as const) {
        for (const [a, b] of pairs) if (!item(a) || !item(b) || a === b) bad(`${what}: the pair ${a}, ${b} names an unknown item or the same one twice`);
        const keys = pairs.map(([a, b]) => ordered ? `${a}→${b}` : [a, b].sort().join('|'));
        if (new Set(keys).size !== keys.length) bad(`${what} repeats a pair`);
      }
      try {
        const t = tableById(s, e.table);
        columnIndex(t, e.match);
        for (const c of [e.cost, ...scoreColumns(e.value)]) if (!isNumeric(t, c)) bad(`column ${c} of table ${e.table} is not numeric`);
        for (const x of portfolioItems(e, s)) if (!isWhole(x.cost) || cmp(x.cost, ZERO) < 0) bad(`the cost of ${x.id} is a whole number, at least 0`);
      } catch (err) { bad((err as Error).message); }
      if (!sound) break;
      try {
        if (!analyzePortfolio(e, s).optimal.length) bad('no portfolio keeps every condition (mandatory, requires, excludes and the budget)');
        else if (checkCaseAnswer(e, s, {}).ok) bad('choosing nothing already passes');
      } catch (err) { bad((err as Error).message); }
      break;
    }
    default: {
      if (e.kind === 'table') {
        const ids = e.blanks.map(b => b.id);
        if (!ids.length || new Set(ids).size !== ids.length || ids.some(k => k === 'value' || k === 'choice' || k === 'order' || k.includes('|'))) bad('needs blanks with distinct ids (not value, choice or order)');
      }
      for (const b of blanksOf(e)) {
        if (!b.label?.trim()) bad(`blank ${b.id} needs a label`);
        const v = value(b.query, `blank ${b.id}`);
        if (v && e.kind === 'number' && v.type !== 'number') bad(`blank ${b.id}: a number exercise asks for a number (this one is ${v.shown})`);
        if (v && e.kind === 'field' && v.type !== 'text') bad(`blank ${b.id}: a numeric answer is a number exercise`);
      }
    }
  }
  return sound;
}

export function caseContentProblems(c: CaseLessonContent): string[] {
  const problems: string[] = [];
  const ids = new Set<string>();
  const unique = (id: string) => { if (ids.has(id)) problems.push(`duplicate id ${id}`); ids.add(id); };
  if (!c.scenarios.length) problems.push('a case-analysis lesson needs at least one scenario');
  for (const s of c.scenarios) { unique(s.id); problems.push(...scenarioProblems(s)); }
  if (problems.length) return problems;
  const blanked = new Set(c.exercises.flatMap(e => e.kind === 'decision-table' ? [`${e.scenario}/${e.table}`] : []));
  for (const s of c.scenarios) for (const t of s.decisionTables ?? []) if (t.expand && blanked.has(`${s.id}/${t.id}`)) problems.push(`scenario ${s.id}: decision table ${t.id} is an exercise's, so it cannot expand its combinations`);
  // CA7: a shown rule column would give away a blanked decision table's actions row by row.
  for (const s of c.scenarios) for (const t of s.tables ?? []) for (const d of t.derive ?? [])
    if (d.op === 'rule' && d.show && blanked.has(`${s.id}/${d.table}`)) problems.push(`scenario ${s.id}: table ${t.id} shows ${d.name}, looked up in decision table ${d.table}, which an exercise blanks`);
  const resolved = new Map(c.scenarios.map(s => [s.id, resolveScenario(s)]));
  for (const e of c.exercises) {
    unique(e.id);
    const fail = (what: string) => problems.push(`exercise ${e.id}: ${what}`);
    if (!e.title?.trim() || !e.statement?.trim()) fail('needs a title and a statement');
    if (!e.hints.length || e.hints.some(h => !h.trim())) fail('needs hints');
    if (!e.explanation?.trim()) fail('needs an explanation');
    if (!e.mistakes.length) fail('needs at least one typical mistake (it shows the check rejects it)');
    const s = resolved.get(e.scenario);
    if (!s) { fail(`names unknown scenario ${e.scenario}`); continue; }
    // Answers a worked example already shows are not exercises: worked cash flows, expanded decision tables.
    const queries = [...blanksOf(e).map(b => b.query), ...e.kind === 'choice' ? [e.query] : []];
    // CA11: each cash flow is its own worked example or not (a query that names no flow is reported with the query).
    const worked = new Set(queries.flatMap(q => { try { return q.query === 'finance' && financeOf(s, q.flow).worked ? [q.flow ?? ''] : []; } catch { return []; } }));
    for (const flow of worked) fail(`asks about the cash flows${flow ? ` ${flow}` : ''} of scenario ${s.id}, whose worked example shows the answers`);
    // CA11: a shown finance column gives the metric of every flow its rows name.
    for (const q of queries) if (q.query === 'finance' && q.flow !== undefined) for (const t of s.tables ?? []) for (const d of t.derive ?? [])
      if (d.op === 'finance' && d.show && d.metric === q.metric && t.rows.some(r => r[t.head.indexOf(d.flow)] === q.flow))
        fail(`asks for the ${q.metric} of cash flow ${q.flow}, which table ${t.id} shows in ${d.name}`);
    for (const q of queries) if ((q.query === 'rule' || q.query === 'decision') && s.decisionTables?.find(t => t.id === q.table)?.expand)
      fail(`asks about decision table ${q.table}, whose expanded combinations show the answer`);
    for (const q of queries) if ((q.query === 'rule' || q.query === 'decision') && s.decisionTables?.find(t => t.id === q.table)?.grid)
      fail(`asks about decision table ${q.table}, whose grid shows the answer`);
    stageQueryProblems(queries, s).forEach(fail);
    // CA10: a worked example shows the supply chain's tables, and a chart of one shows its values.
    // A chart query asks how a chart looks, so it may read a drawn table; any other query of a drawn supply table may not.
    const read = (q: CaseQuery) => q.query === 'chart' ? (s.charts ?? []).filter(c => c.id === q.chart).map(c => c.table) : queryColumns(q).map(([t]) => t);
    for (const t of new Set(queries.flatMap(read))) if (isSupplyTable(t) && s.supply?.worked) fail(`asks about the supply table ${t} of scenario ${s.id}, whose worked example shows it`);
    for (const t of new Set(queries.filter(q => q.query !== 'chart').flatMap(read)))
      if (isSupplyTable(t) && !s.supply?.worked && s.charts?.some(c => c.table === t)) fail(`asks about the supply table ${t} of scenario ${s.id}, which a chart shows`);
    for (const t of new Set(queries.flatMap(read))) if (planTableShown(t, s)) fail(`asks about the computed table ${t} of scenario ${s.id}, whose worked example shows it`);
    if (!exerciseDataProblems(e, s, fail)) continue;
    const reference = checkCaseAnswer(e, s, referenceCaseAnswer(e, s));
    if (!reference.ok) fail(`the reference answer fails its own check: ${reference.failures.map(f => `${f.rule} ${f.message}`).join(' ')}`);
    const keys = answerKeys(e, s);
    for (const m of e.mistakes) {
      if (!m.why?.trim()) fail('a typical mistake needs its reason');
      if (!(m.rule in CASE_RULES)) { fail(`the typical mistake "${m.why}" names unknown rule ${m.rule}`); continue; }
      const unknown = Object.keys(m.answer).filter(k => !keys.includes(k));
      if (unknown.length) { fail(`the typical mistake "${m.why}" answers ${unknown.join(', ')}, which the exercise does not ask`); continue; }
      const result = checkCaseAnswer(e, s, m.answer);
      if (result.ok) fail(`the typical mistake "${m.why}" passes the check`);
      else if (!result.failures.some(f => f.rule === m.rule)) fail(`the typical mistake "${m.why}" fails on ${[...new Set(result.failures.map(f => f.rule))].join(', ')}, not on ${m.rule}`);
    }
  }
  return problems;
}
