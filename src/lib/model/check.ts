import { assertionMessage, effectiveChecks, isGenerated, memberDistractors } from './assert';
import { PROFILES } from './profiles';
import { alwaysRules, ruleDef, ruleFailures, ruleLabel } from './rules';
import type { ModelContext, ModelDiagram, ModelExercise, ModelFailure, ModelNotation, ModelRuleScope } from './types';

/*
 * MD1: checking a learner's diagram (§5.6). Two layers, reported in one format: the notation's rules (always-checked,
 * plus the optional ones the exercise turns on), then the exercise's checks (its own requirements, the reference's
 * when `fromReference`, and the distractors'). The result lists every rule and requirement with whether it holds and,
 * when it does not, what is wrong in the learner's own diagram; the generated checks are summed up as two items, so the
 * list before the check never shows the reference answer. The same function is the validator's (validate.ts).
 * MD2: rules that read other diagrams (DFD balancing) read the exercise's fixed diagrams. MD6: C4's rules are listed only
 * for the view they are about.
 */

export interface ModelResult {
  id: string; label: string; source: 'rule' | 'check';
  /** A rule's scope: the notation's own, or this site's stricter teaching rule. */
  scope?: ModelRuleScope;
  /** A lesson rule: what the notation itself allows. */
  note?: string;
  ok: boolean; failures: ModelFailure[];
}
export interface ModelCheck { ok: boolean; failures: ModelFailure[]; results: ModelResult[] }

/** The rules an exercise checks: every always-checked rule of its notation and the optional ones it turns on. */
export const activeRules = (e: Pick<ModelExercise, 'solution' | 'rules'>) => [...alwaysRules(e.solution.notation).filter(id => [undefined, e.solution.view].includes(ruleDef(id)?.view)), ...e.rules ?? []];

/** The summary lines that stand for the generated checks (REFERENCE_ITEM: the use-case notation's; referenceItem: any notation's). */
export const referenceItem = (notation: ModelNotation) =>
  ({ id: 'reference', label: `與參考模型一致：該畫的每個元素與${PROFILES[notation].relation ?? '關係'}都畫了（${PROFILES[notation].reference}），每種${PROFILES[notation].relation ?? '關係'}的數量也相同` });
// A literal, not a call: nothing runs when schema.ts (imported by client code) reaches this module.
export const REFERENCE_ITEM = { id: 'reference', label: '與參考模型一致：該畫的每個元素與關係都畫了（種類、所在的邊界、方向與條件），每種關係的數量也相同' };
export const DISTRACTOR_ITEM = { id: 'distractors', label: '詞庫中不需要的詞沒有畫進圖裡' };
/** MD3: the same for an exercise whose member bank has members no class needs. */
export const distractorItem = (e: Pick<ModelExercise, 'members' | 'solution' | 'alternatives'>) =>
  memberDistractors(e).length ? { id: 'distractors', label: '詞庫與成員庫中不需要的詞與成員沒有畫進圖裡' } : DISTRACTOR_ITEM;

/** What the learner sees before checking: each rule (with its scope) and each requirement, by label. */
export function checkList(e: ModelExercise): { id: string; label: string; scope?: ModelRuleScope; note?: string }[] {
  const notation = e.solution.notation;
  return [
    ...activeRules(e).map(id => ({ id, label: ruleLabel(notation, id), scope: ruleDef(id)?.scope, note: ruleDef(id)?.note })),
    ...e.checks.map(c => ({ id: c.id, label: c.label })),
    ...e.fromReference ? [referenceItem(notation)] : [],
    distractorItem(e),
  ];
}

/** The label of a rule or check id, as a typical mistake names it: a rule with its scope, a requirement, or the summary item a generated check belongs to. */
export function itemLabel(e: ModelExercise, id: string): string {
  if (ruleDef(id)) return ruleLabel(e.solution.notation, id);
  if (id.startsWith('ref:')) return REFERENCE_ITEM.label.split('：')[0];
  if (id.startsWith('distractor:')) return distractorItem(e).label;
  return e.checks.find(c => c.id === id)?.label ?? id;
}

/** MD2: the diagrams an exercise's diagrams may refer to (its fixed diagrams, by id). */
export const fixedContext = (e: Pick<ModelExercise, 'fixed'>): ModelContext => Object.fromEntries((e.fixed ?? []).map(f => [f.id, f.diagram]));

export function checkModel(e: ModelExercise, d: ModelDiagram): ModelCheck {
  const notation = e.solution.notation, ctx = fixedContext(e);
  const results: ModelResult[] = activeRules(e).map(id => {
    const failures = ruleFailures(d, [id], ctx);
    return { id, label: ruleLabel(notation, id), source: 'rule', scope: ruleDef(id)?.scope, note: ruleDef(id)?.note, ok: !failures.length, failures };
  });
  const generated: Record<'reference' | 'distractors', ModelFailure[]> = { reference: [], distractors: [] };
  for (const c of effectiveChecks(e)) {
    const message = assertionMessage(c, d, ctx);
    const failure = message === undefined ? undefined : { rule: c.id, message: c.hint ? `${message}提示：${c.hint}` : message };
    if (isGenerated(c.id)) { if (failure) generated[c.id.startsWith('ref:') ? 'reference' : 'distractors'].push(failure); }
    else results.push({ id: c.id, label: c.label, source: 'check', ok: !failure, failures: failure ? [failure] : [] });
  }
  if (e.fromReference) results.push({ ...referenceItem(notation), source: 'check', ok: !generated.reference.length, failures: generated.reference });
  results.push({ ...distractorItem(e), source: 'check', ok: !generated.distractors.length, failures: generated.distractors });
  const failures = results.flatMap(r => r.failures);
  return { ok: !failures.length, failures, results };
}
