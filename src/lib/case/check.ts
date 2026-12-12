import { formatAnswer, listWords, matchesAnswer, normWord, parseAnswerNumber, type AnswerValue } from '@/lib/answers/match';
import { analyzeDecisionTable, ANY, comboText, firstDifference, ruleValue } from './decision';
import { analyzePortfolio, chosenItems, groupedText, portfolioBudget, portfolioItems, totalText } from './portfolio';
import { caughtRows, qualityRuleById, rowKeys } from './quality';
import { add, cmp, parseDecimal, toDecimal, ZERO, type Rat } from './rational';
import { caseQueryValue, columnIndex, decisionTableById, tableById } from './query';
import { CASE_RULES, type CaseAnswer, type CaseBlank, type CaseExercise, type CaseRule, type CaseScenario, type DecisionTable } from './types';

/*
 * SA-0a: checking a learner's answer to a case-analysis exercise (§6.3). Every failure names the rule it breaks
 * (CASE_RULES) and says which item, line, cell or blank, never the reference value. classify: the category is the
 * answer or an accepted one; `distinct`: a category holds at most one item; `limits`: each category's total of a
 * column stays within its limits, so every split that keeps them and the fixed items passes. order: only the `before`
 * pairs are checked, so every order that keeps them passes. matrix: the rules listed with the exercise. Value questions:
 * the answer matches the value computed from the scenario. decision-table: the learner's filled table is complete,
 * not contradictory and gives the policy's actions for every combination. CA7: a matrix count may count any of several
 * values. CA9 rules: the rows the chosen rules catch are exactly the rows the reference rules catch (any choice that
 * catches the same rows passes), within the number of rules allowed. CA4: a contrast ratio or luminance matches rounded
 * down or half up (AnswerValue's `roundings`), and a ratio may be typed with its 「:1」 (no other unit: CASE_UNIT is
 * unchanged for every other value). MIS-4b CA11 portfolio: the conditions in order (mandatory, requires, excludes, the
 * budget), then, only when all hold, the total value against the best (portfolio.ts): every best portfolio passes, and a
 * worse one is told only that a better one exists.
 */

export interface CaseFailure { rule: CaseRule; message: string; key?: string }
export interface CaseCheck { ok: boolean; failures: CaseFailure[] }

/** The units a typed case-analysis number may carry. */
export const CASE_UNIT = /(萬元|元|%|個月|年|月|週|天|小時|分鐘|點|人|個|次|件|項|筆|條|種|倍|分|位|家|單|杯|箱)$/;
/** CA4: a contrast ratio may carry its 「:1」 (4.47:1, 4.47：1); a relative luminance carries nothing. */
const RATIO_UNIT = /:1$/, NO_UNIT = /(?!)/;
const unitOf = (v: AnswerValue) => v.type === 'number' && v.roundings ? v.roundings.ratio ? RATIO_UNIT : NO_UNIT : CASE_UNIT;
export const parseCaseNumber = (t: string) => parseAnswerNumber(t, CASE_UNIT);
/** A case value matches as in the devops-explorer, and a list from `select` (unordered) matches in any order. */
export function matchesCaseValue(v: AnswerValue, t: string): boolean {
  if (v.type === 'number' && v.roundings) return [v.roundings.down, v.roundings.halfUp].some(x => matchesAnswer({ ...v, value: x }, t, unitOf(v)));
  if (v.type === 'text' && v.unordered && v.list) {
    const want = v.list.map(normWord).sort(), typed = listWords(t).sort();
    if (want.length === typed.length && want.every((x, i) => x === typed[i])) return true;
  }
  return matchesAnswer(v, t, CASE_UNIT);
}
export const formatCaseValue = formatAnswer;
/** A value as the reference answer writes it: CA4's two roundings, each named, when they differ. */
export const caseValueText = (v: AnswerValue) => v.type === 'number' && v.roundings && v.roundings.down !== v.roundings.halfUp
  ? `${formatAnswer({ ...v, value: v.roundings.down })}（無條件捨去）或 ${formatAnswer({ ...v, value: v.roundings.halfUp })}（四捨五入）` : formatAnswer(v);

export const scenarioOf = (scenarios: readonly CaseScenario[], e: Pick<CaseExercise, 'id' | 'scenario'>) => {
  const s = scenarios.find(x => x.id === e.scenario);
  if (!s) throw new Error(`exercise ${e.id} names unknown scenario ${e.scenario}`);
  return s;
};
const short = (text: string) => text.length > 24 ? `${text.slice(0, 24)}…` : text;
export const cardText = (s: CaseScenario, id: string) => s.cards?.find(c => c.id === id)?.text ?? id;
/**
 * A card named in plain words: its text without the `code` marks (Rich draws them as code; a name, a message or an
 * announcement must not carry the backticks), shortened to 24 characters. Every select, button, message and announcement
 * that names a card uses this (IXD-2: IXD08's cards are the first whose marks fall in the first 24 characters).
 */
export const cardName = (s: CaseScenario, id: string) => short(cardText(s, id).replace(/`/g, ''));
export const matrixKey = (row: string, column: string) => `${row}|${column}`;
export const decisionKey = (rule: string, field: string) => `${rule}.${field}`;
export const blanksOf = (e: CaseExercise): CaseBlank[] => e.kind === 'table' ? e.blanks : e.kind === 'number' || e.kind === 'field' ? [e.blank] : [];

/** Each blank cell of a decision-table exercise: its key, the rule, and the condition or action it is. */
export function decisionBlanks(e: CaseExercise & { kind: 'decision-table' }, t: DecisionTable) {
  return e.blanks.flatMap(b => (b.fields ?? [...t.conditions.map(c => c.id), ...t.actions.map(a => a.id)])
    .map(field => ({ key: decisionKey(b.rule, field), rule: b.rule, field, condition: t.conditions.find(c => c.id === field), action: t.actions.find(a => a.id === field) })));
}
/** The keys a learner's answer may have (typical mistakes may answer no others). */
export function answerKeys(e: CaseExercise, s: CaseScenario): string[] {
  switch (e.kind) {
    case 'classify': return e.items;
    case 'order': return ['order'];
    case 'matrix': return e.rows.flatMap(r => e.columns.map(c => matrixKey(r.id, c.id)));
    case 'choice': return ['choice'];
    case 'table': return e.blanks.map(b => b.id);
    case 'decision-table': return decisionBlanks(e, decisionTableById(s, e.table)).map(b => b.key);
    case 'rules': return [...e.bank];
    case 'portfolio': return [...e.items];
    default: return ['value'];
  }
}
/** The order a learner typed: ids separated by commas or spaces. */
export const parseOrder = (text = '') => text.split(/[\s,，、]+/).filter(Boolean);

function itemTotals(e: CaseExercise & { kind: 'classify' }, s: CaseScenario, answer: CaseAnswer): Map<string, Rat> {
  const { table, match, column } = e.limits!, t = tableById(s, table), m = columnIndex(t, match), c = columnIndex(t, column);
  const totals = new Map<string, Rat>();
  for (const item of e.items) {
    const category = answer[item], row = t.rows.find(r => r[m] === item);
    if (!category || !row) continue;
    totals.set(category, add(totals.get(category) ?? ZERO, parseDecimal(row[c]) ?? ZERO));
  }
  return totals;
}
/** classify `limits`: each category's total over the items placed in it, as shown beside the exercise. */
export function classifyTotals(e: CaseExercise & { kind: 'classify' }, s: CaseScenario, answer: CaseAnswer): Record<string, string> {
  const totals = itemTotals(e, s, answer);
  return Object.fromEntries(e.categories.map(c => [c.id, toDecimal(totals.get(c.id) ?? ZERO, 4).replace(/\.?0+$/, '') || '0']));
}

function checkClassify(e: CaseExercise & { kind: 'classify' }, s: CaseScenario, answer: CaseAnswer): CaseFailure[] {
  const out: CaseFailure[] = [], label = (id: string) => e.categories.find(c => c.id === id)?.label ?? id;
  for (const item of e.items) {
    const chosen = answer[item], text = cardName(s, item);
    if (!chosen || !e.categories.some(c => c.id === chosen)) out.push({ rule: 'classify.missing', key: item, message: `「${text}」還沒有分類。` });
    else if (chosen !== e.answer[item] && !e.accept?.[item]?.includes(chosen)) out.push({ rule: 'classify.category', key: item, message: `「${text}」不屬於「${label(chosen)}」。` });
  }
  if (e.distinct) for (const c of e.categories) {
    const placed = e.items.filter(i => answer[i] === c.id);
    if (placed.length > 1) out.push({ rule: 'classify.distinct', key: c.id, message: `「${c.label}」放了 ${placed.length} 個項目（${placed.map(i => `「${cardName(s, i)}」`).join('、')}）；每個類別最多一個。` });
  }
  if (e.limits) {
    const totals = itemTotals(e, s, answer), shown = (r: Rat) => toDecimal(r, 4).replace(/\.?0+$/, '') || '0';
    for (const c of e.categories) {
      const total = totals.get(c.id) ?? ZERO, max = e.limits.max?.[c.id], min = e.limits.min?.[c.id];
      if (max !== undefined && cmp(total, parseDecimal(String(max))!) > 0) out.push({ rule: 'classify.limit', key: c.id, message: `「${c.label}」的「${e.limits.column}」合計 ${shown(total)}，超過上限 ${max}。` });
      if (min !== undefined && cmp(total, parseDecimal(String(min))!) < 0) out.push({ rule: 'classify.limit', key: c.id, message: `「${c.label}」的「${e.limits.column}」合計 ${shown(total)}，少於下限 ${min}。` });
    }
  }
  return out;
}

function checkOrder(e: CaseExercise & { kind: 'order' }, s: CaseScenario, answer: CaseAnswer): CaseFailure[] {
  const order = parseOrder(answer.order);
  if (order.length !== e.items.length || new Set(order).size !== order.length || order.some(i => !e.items.includes(i)))
    return [{ rule: 'order.missing', message: '排序要包含每個項目，而且每個只出現一次。' }];
  return e.before.filter(([a, b]) => order.indexOf(a) > order.indexOf(b)).map(([a, b]) => ({ rule: 'order.before' as const, key: b,
    message: `「${cardName(s, b)}」排在「${cardName(s, a)}」之前；「${cardName(s, a)}」要先於「${cardName(s, b)}」。` }));
}

function checkMatrix(e: CaseExercise & { kind: 'matrix' }, answer: CaseAnswer): CaseFailure[] {
  const out: CaseFailure[] = [], rowLabel = (id: string) => e.rows.find(r => r.id === id)?.label ?? id, colLabel = (id: string) => e.columns.find(c => c.id === id)?.label ?? id;
  for (const r of e.rows) for (const c of e.columns) {
    const v = answer[matrixKey(r.id, c.id)];
    if (v && !e.values.some(x => x.id === v)) out.push({ rule: 'matrix.value', key: matrixKey(r.id, c.id), message: `「${r.label} × ${c.label}」的值不是選項之一。` });
  }
  for (const rule of e.rules) {
    if (rule.rule === 'cell') {
      const key = matrixKey(rule.row, rule.column);
      // FIX-MATRIX: a cell the learner left blank is never named, only its row: naming it would say where an answer goes.
      if ((answer[key] === rule.value) !== rule.must) out.push(answer[key]
        ? { rule: 'matrix.cell', key, message: `「${rowLabel(rule.row)} × ${colLabel(rule.column)}」不符合「${rule.label}」。` }
        : { rule: 'matrix.cell', key: rule.row, message: `「${rowLabel(rule.row)}」不符合「${rule.label}」。` });
      continue;
    }
    const lines = rule.lines ?? (rule.per === 'row' ? e.rows : e.columns).map(x => x.id);
    const cells = rule.of ?? (rule.per === 'row' ? e.columns : e.rows).map(x => x.id);
    const values: readonly string[] = typeof rule.value === 'string' ? [rule.value] : rule.value;
    for (const line of lines) {
      const n = cells.filter(x => values.includes(answer[rule.per === 'row' ? matrixKey(line, x) : matrixKey(x, line)])).length;
      if ((rule.min !== undefined && n < rule.min) || (rule.max !== undefined && n > rule.max))
        out.push({ rule: 'matrix.count', key: line, message: `「${rule.per === 'row' ? rowLabel(line) : colLabel(line)}」不符合「${rule.label}」：目前 ${n} 個。` });
    }
  }
  return out;
}

/** The learner's decision table: the policy's table with the blank cells as the learner filled them. */
export function filledTable(e: CaseExercise & { kind: 'decision-table' }, t: DecisionTable, answer: CaseAnswer): DecisionTable {
  const blanks = decisionBlanks(e, t);
  return { ...t, rules: t.rules.map(r => {
    const mine = blanks.filter(b => b.rule === r.id);
    if (!mine.length) return r;
    const when = Object.fromEntries(t.conditions.map(c => { const b = mine.find(x => x.field === c.id); return [c.id, b ? answer[b.key] || ANY : ruleValue(r, c.id)]; }));
    const then = t.actions.filter(a => { const b = mine.find(x => x.field === a.id); return b ? answer[b.key] === 'yes' : r.then.includes(a.id); }).map(a => a.id);
    return { ...r, when, then };
  }) };
}
function checkDecision(e: CaseExercise & { kind: 'decision-table' }, s: CaseScenario, answer: CaseAnswer): CaseFailure[] {
  const t = decisionTableById(s, e.table), blanks = decisionBlanks(e, t);
  const missing = blanks.filter(b => b.condition ? !(b.condition.values.includes(answer[b.key]) || answer[b.key] === ANY) : !['yes', 'no'].includes(answer[b.key]));
  if (missing.length) return missing.map(b => ({ rule: 'decision.missing', key: b.key, message: `規則 ${b.rule} 的「${(b.condition ?? b.action)!.label}」還沒有選。` }));
  const mine = filledTable(e, t, answer), a = analyzeDecisionTable(mine), out: CaseFailure[] = [];
  if (a.uncovered.length) out.push({ rule: 'decision.incomplete', message: `沒有任何規則涵蓋這個組合：${comboText(t, a.uncovered[0].combo)}${a.uncovered.length > 1 ? `（還有 ${a.uncovered.length - 1} 個組合也沒有）` : ''}。` });
  for (const c of a.contradictions.slice(0, 1))
    out.push({ rule: 'decision.contradiction', message: `規則 ${c.rules.join('、')} 都涵蓋 ${comboText(t, c.combo)}，動作卻不同${a.contradictions.length > 1 ? `（共 ${a.contradictions.length} 個組合有矛盾）` : ''}。` });
  const diff = firstDifference(t, mine);
  if (diff) out.push({ rule: 'decision.differs', message: `${comboText(t, diff.combo)} 時的動作和政策不同。` });
  return out;
}

/** The rules a learner chose (in the bank's order). */
export const chosenRules = (e: CaseExercise & { kind: 'rules' }, answer: CaseAnswer) => e.bank.filter(id => answer[id] === 'yes');
function checkRules(e: CaseExercise & { kind: 'rules' }, s: CaseScenario, answer: CaseAnswer): CaseFailure[] {
  const out: CaseFailure[] = [], chosen = chosenRules(e, answer), keys = rowKeys(s, e.table);
  if (e.max !== undefined && chosen.length > e.max) out.push({ rule: 'rules.too-many', message: `選了 ${chosen.length} 條規則，最多 ${e.max} 條。` });
  const want = new Set(caughtRows(s, e.table, e.reference)), got = new Set(caughtRows(s, e.table, chosen));
  keys.forEach((key, i) => { if (want.has(i) && !got.has(i)) out.push({ rule: 'rules.missed', key, message: `「${key}」有問題，但選的規則沒有抓到。` }); });
  keys.forEach((key, i) => {
    if (got.has(i) && !want.has(i)) {
      const by = chosen.filter(id => caughtRows(s, e.table, [id]).includes(i)).map(id => `「${qualityRuleById(s, id).label}」`);
      out.push({ rule: 'rules.extra', key, message: `「${key}」沒有問題，卻被${by.join('、')}抓到。` });
    }
  });
  return out;
}

function checkPortfolio(e: CaseExercise & { kind: 'portfolio' }, s: CaseScenario, answer: CaseAnswer): CaseFailure[] {
  const out: CaseFailure[] = [], chosen = new Set(chosenItems(e, answer)), name = (id: string) => cardName(s, id);
  for (const id of e.mandatory ?? []) if (!chosen.has(id)) out.push({ rule: 'portfolio.mandatory', key: id, message: `「${name(id)}」是必選的項目，要投資。` });
  for (const [a, b] of e.requires ?? []) if (chosen.has(a) && !chosen.has(b)) out.push({ rule: 'portfolio.requires', key: a, message: `選了「${name(a)}」就要一起投資「${name(b)}」。` });
  for (const [a, b] of e.excludes ?? []) if (chosen.has(a) && chosen.has(b)) out.push({ rule: 'portfolio.excludes', key: a, message: `「${name(a)}」和「${name(b)}」互斥，最多投資一個。` });
  const items = portfolioItems(e, s).filter(x => chosen.has(x.id)), budget = portfolioBudget(e);
  const cost = items.reduce((t, x) => add(t, x.cost), ZERO), value = items.reduce((t, x) => add(t, x.value), ZERO);
  if (cmp(cost, budget) > 0) out.push({ rule: 'portfolio.budget', message: `成本合計 ${groupedText(totalText(cost))}，超過預算 ${groupedText(totalText(budget))}。` });
  if (out.length) return out;
  const best = analyzePortfolio(e, s).best;
  if (best && cmp(value, best) < 0) out.push({ rule: 'portfolio.optimal', message: `符合所有條件，價值合計 ${groupedText(totalText(value))}；還有符合條件、價值更高的組合。` });
  return out;
}

/** Checks a learner's answer; every failure names its rule. */
export function checkCaseAnswer(e: CaseExercise, s: CaseScenario, answer: CaseAnswer): CaseCheck {
  const failures = ((): CaseFailure[] => {
    switch (e.kind) {
      case 'classify': return checkClassify(e, s, answer);
      case 'order': return checkOrder(e, s, answer);
      case 'matrix': return checkMatrix(e, answer);
      case 'decision-table': return checkDecision(e, s, answer);
      case 'rules': return checkRules(e, s, answer);
      case 'portfolio': return checkPortfolio(e, s, answer);
      case 'choice': {
        const chosen = answer.choice?.trim();
        if (!chosen) return [{ rule: 'choice.missing', message: '還沒有選擇答案。' }];
        return Number(chosen) === correctOption(e, s) ? [] : [{ rule: 'choice.wrong', message: `「${e.options[Number(chosen)]?.label ?? chosen}」不對：回到情境的資料，照題目再查一次。` }];
      }
      default: return blanksOf(e).flatMap((b): CaseFailure[] => {
        const key = e.kind === 'table' ? b.id : 'value', got = answer[key] ?? '', label = b.label.replace(/`/g, '');
        if (!got.trim()) return [{ rule: 'value.missing', key, message: `還沒有填「${label}」。` }];
        const want = caseQueryValue(b.query, s);
        if (want.type === 'number' && parseAnswerNumber(got, unitOf(want)) === undefined) return [{ rule: 'value.format', key, message: `「${label}」要填一個數字${want.decimals ? `（到小數點後 ${want.decimals} 位）` : '（整數）'}。` }];
        return matchesCaseValue(want, got) ? [] : [{ rule: 'value.wrong', key, message: `「${label}」不對：回到情境的資料，照題目的規則再算一次。` }];
      });
    }
  })();
  return { ok: !failures.length, failures };
}
/** The index of the option the data makes right (validation guarantees exactly one). */
export function correctOption(e: CaseExercise & { kind: 'choice' }, s: CaseScenario): number {
  const v = caseQueryValue(e.query, s);
  return e.options.findIndex(o => matchesCaseValue(v, o.value));
}

/** One order that keeps every `before` pair: the starting order, each item placed as soon as its predecessors are. */
export function referenceOrder(e: CaseExercise & { kind: 'order' }): string[] | undefined {
  const out: string[] = [], left = [...e.items];
  while (left.length) {
    const i = left.findIndex(x => e.before.every(([a, b]) => b !== x || out.includes(a)));
    if (i < 0) return undefined;
    out.push(...left.splice(i, 1));
  }
  return out;
}
/** The reference answer in the learner's shape: written by the lesson (classify, matrix) or computed (everything else). */
export function referenceCaseAnswer(e: CaseExercise, s: CaseScenario): CaseAnswer {
  switch (e.kind) {
    case 'classify': return { ...e.answer };
    case 'order': return { order: (referenceOrder(e) ?? []).join(',') };
    case 'matrix': return { ...e.reference };
    case 'choice': return { choice: String(correctOption(e, s)) };
    case 'decision-table': {
      const t = decisionTableById(s, e.table);
      return Object.fromEntries(decisionBlanks(e, t).map(b => {
        const r = t.rules.find(x => x.id === b.rule)!;
        return [b.key, b.condition ? ruleValue(r, b.field) : r.then.includes(b.field) ? 'yes' : 'no'];
      }));
    }
    case 'rules': return Object.fromEntries(e.reference.map(id => [id, 'yes']));
    case 'portfolio': {
      const best = analyzePortfolio(e, s).optimal[0] ?? [];
      return Object.fromEntries(e.items.map(id => [id, best.includes(id) ? 'yes' : '']));
    }
    default: {
      const shown = (b: CaseBlank) => { const v = caseQueryValue(b.query, s); return v.type === 'text' ? v.shown : v.value.toFixed(v.decimals); };
      return e.kind === 'table' ? Object.fromEntries(e.blanks.map(b => [b.id, shown(b)])) : { value: shown(e.blank) };
    }
  }
}
/** A failure's rule in words, for the result list. */
export const ruleLabel = (rule: CaseRule) => CASE_RULES[rule];
