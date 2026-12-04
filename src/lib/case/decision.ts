import { CASE_LIMITS, type DecisionTable } from './types';

/*
 * SA-0a CA2: decision tables (docs/curriculum/SA0_MODEL_DIAGRAM_CAPABILITY.md §6.4). Every combination of condition
 * values is expanded (the product of the conditions' value lists, the first condition varying slowest); a rule's '-'
 * (or a condition it leaves out) matches any value. Complete: every combination has at least one rule. Contradiction:
 * a combination whose rules give different sets of actions. Two tables are equivalent when every combination gives the
 * same set of actions. A lookup gives the actions of one combination, and needs it covered without contradiction.
 */

export const ANY = '-';
export type Combination = Record<string, string>;
type Rule = DecisionTable['rules'][number];

export const ruleValue = (rule: Pick<Rule, 'when'>, condition: string) => rule.when[condition] ?? ANY;
export const combinationCount = (t: Pick<DecisionTable, 'conditions'>) => t.conditions.reduce((n, c) => n * c.values.length, 1);

/** Every combination, the first condition varying slowest (the order a decision table is usually written in). */
export function combinations(t: Pick<DecisionTable, 'conditions'>): Combination[] {
  let out: Combination[] = [{}];
  for (const c of t.conditions) out = out.flatMap(combo => c.values.map(v => ({ ...combo, [c.id]: v })));
  return out;
}
export const ruleMatches = (t: Pick<DecisionTable, 'conditions'>, rule: Pick<Rule, 'when'>, combo: Combination) =>
  t.conditions.every(c => { const v = ruleValue(rule, c.id); return v === ANY || v === combo[c.id]; });

/** A set of actions as a key: the action ids in the table's order. */
const actionKey = (t: Pick<DecisionTable, 'actions'>, ids: readonly string[]) => t.actions.filter(a => ids.includes(a.id)).map(a => a.id).join(',');

export interface CombinationResult { combo: Combination; rules: string[]; actions?: string[]; contradiction: boolean }
export interface DecisionAnalysis { combinations: CombinationResult[]; uncovered: CombinationResult[]; contradictions: CombinationResult[] }

export function analyzeDecisionTable(t: Pick<DecisionTable, 'conditions' | 'actions' | 'rules'>): DecisionAnalysis {
  const results = combinations(t).map(combo => {
    const rules = t.rules.filter(r => ruleMatches(t, r, combo));
    const keys = new Set(rules.map(r => actionKey(t, r.then)));
    const contradiction = keys.size > 1;
    return { combo, rules: rules.map(r => r.id), contradiction, ...rules.length && !contradiction ? { actions: t.actions.filter(a => rules[0].then.includes(a.id)).map(a => a.id) } : {} };
  });
  return { combinations: results, uncovered: results.filter(r => !r.rules.length), contradictions: results.filter(r => r.contradiction) };
}

/** A combination in words: 「會員」是「是」、「金額」是「大」. */
export function comboText(t: Pick<DecisionTable, 'conditions'>, combo: Combination): string {
  return t.conditions.map(c => `「${c.label}」是「${combo[c.id]}」`).join('、');
}
/** Actions in words, or that nothing is done. */
export function actionsText(t: Pick<DecisionTable, 'actions'>, ids: readonly string[]): string {
  const labels = t.actions.filter(a => ids.includes(a.id)).map(a => `「${a.label}」`);
  return labels.length ? labels.join('、') : '不執行任何動作';
}
/** A rule in words, for the text version of a table. */
export function ruleText(t: Pick<DecisionTable, 'conditions' | 'actions'>, rule: Rule): string {
  const when = t.conditions.filter(c => ruleValue(rule, c.id) !== ANY).map(c => `「${c.label}」是「${ruleValue(rule, c.id)}」`);
  return `規則 ${rule.id}：${when.length ? `當 ${when.join('、')}` : '任何情況'}，${rule.then.length ? `執行 ${actionsText(t, rule.then)}` : '不執行任何動作'}。`;
}

/** The actions of one combination (every condition given); throws when it is not covered or is contradictory. */
export function lookupActions(t: DecisionTable, when: Record<string, string>): string[] {
  for (const c of t.conditions) if (!c.values.includes(when[c.id])) throw new Error(`decision table ${t.id}: the lookup needs one of ${c.values.join(', ')} for ${c.id}`);
  for (const k of Object.keys(when)) if (!t.conditions.some(c => c.id === k)) throw new Error(`decision table ${t.id} has no condition ${k}`);
  const rules = t.rules.filter(r => ruleMatches(t, r, when));
  if (!rules.length) throw new Error(`decision table ${t.id}: no rule covers ${comboText(t, when)}`);
  if (new Set(rules.map(r => actionKey(t, r.then))).size > 1) throw new Error(`decision table ${t.id}: rules ${rules.map(r => r.id).join(', ')} contradict for ${comboText(t, when)}`);
  return t.actions.filter(a => rules[0].then.includes(a.id)).map(a => a.id);
}

/** The first combination on which two tables (same conditions and actions) give different actions, if any. */
export function firstDifference(reference: DecisionTable, other: Pick<DecisionTable, 'conditions' | 'actions' | 'rules'>): CombinationResult | undefined {
  const a = analyzeDecisionTable(reference), b = analyzeDecisionTable(other);
  return b.combinations.find((x, i) => !x.contradiction && x.rules.length && actionKey(reference, x.actions!) !== actionKey(reference, a.combinations[i].actions ?? []));
}

/** The shape checks of a decision table (ids, values, the §6.2 limits); content problems, never thrown. */
export function decisionTableProblems(t: DecisionTable): string[] {
  const problems: string[] = [];
  const fail = (what: string) => problems.push(`decision table ${t.id}: ${what}`);
  if (!t.title?.trim()) fail('needs a title');
  if (!t.conditions.length || t.conditions.length > CASE_LIMITS.conditions) fail(`needs 1–${CASE_LIMITS.conditions} conditions`);
  if (new Set(t.conditions.map(c => c.id)).size !== t.conditions.length) fail('repeats a condition id');
  for (const c of t.conditions) {
    if (!c.label?.trim()) fail(`condition ${c.id} needs a label`);
    if (c.values.length < 2 || new Set(c.values).size !== c.values.length || c.values.some(v => !v.trim() || v === ANY)) fail(`condition ${c.id} needs at least two distinct values (not '${ANY}')`);
  }
  if (combinationCount(t) > CASE_LIMITS.combinations) fail(`has ${combinationCount(t)} combinations; at most ${CASE_LIMITS.combinations}`);
  if (!t.actions.length || new Set(t.actions.map(a => a.id)).size !== t.actions.length || t.actions.some(a => !a.label?.trim())) fail('needs actions with distinct ids and labels');
  if (!t.rules.length || new Set(t.rules.map(r => r.id)).size !== t.rules.length) fail('needs rules with distinct ids');
  for (const r of t.rules) {
    for (const [k, v] of Object.entries(r.when)) {
      const c = t.conditions.find(x => x.id === k);
      if (!c) fail(`rule ${r.id} names unknown condition ${k}`);
      else if (v !== ANY && !c.values.includes(v)) fail(`rule ${r.id}: ${v} is not a value of ${k}`);
    }
    if (r.then.some(a => !t.actions.some(x => x.id === a)) || new Set(r.then).size !== r.then.length) fail(`rule ${r.id} names an unknown or repeated action`);
  }
  return problems;
}
