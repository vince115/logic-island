import { ACTIVITY_RULES } from './activity';
import { C4_RULES } from './c4';
import { CLASS_RULES } from './class';
import { COMPONENT_RULES } from './component';
import { DFD_RULES } from './dfd';
import { BPMN_RULES, FLOW_RULES } from './flow-rules';
import { nodeMap } from './graph';
import { kindLabel, mayJoin, normName, PROFILES, profileOf, quote, spaced, type NotationProfile } from './profiles';
import { CLASS_SEQUENCE_RULES, SEQUENCE_RULES } from './sequence-rules';
import { SITEMAP_RULES } from './sitemap';
import { STATE_RULES } from './state-rules';
import type { ModelContext, ModelDiagram, ModelFailure, ModelNotation, ModelRuleScope } from './types';
import { USE_CASE_RULES } from './use-case';

/*
 * MD1: the rule framework (§5.6.1). A notation's rules are always checked, or optional (an exercise turns them on with
 * `rules`, and they are listed before the check). Each rule carries its scope, as the product owner decided (§14.1a,
 * 3): `standard`, the notation's own rule, or `lesson`, a teaching constraint of this site stricter than the notation.
 * A lesson rule's label starts with 「本課的規則」, every one of its messages says 「本課的規則」, and its note says what
 * the notation itself allows, so a simplification is never presented as a universal requirement. The common rules are
 * here; each notation's own are in its module (use-case.ts; MD2: flow-rules.ts for BPMN, dfd.ts for DFD; MD3: class.ts; MD4: sequence-rules.ts;
 * MD5: activity.ts, state-rules.ts; MD6: component.ts, c4.ts; MD7: sitemap.ts). MD2: a rule
 * may read other diagrams (`ctx`, DFD balancing reads the level above), and two relationships of a kind that tells its
 * relationships apart by label (`byLabel`: data flows, messages) are different relationships when their labels differ.
 */

export interface ModelRuleDef {
  label: string;
  scope: ModelRuleScope;
  /** MD6: whose rule it is, when that is not the notation's `standard` (an architecture diagram's C4 rules). */
  standard?: string;
  /** MD6: an always-checked rule that says nothing about a diagram of another view is not listed for it (C4's two views). */
  view?: ModelDiagram['view'];
  /** Checked only when an exercise turns it on (or names it in `shows` or in a rule check). */
  optional?: boolean;
  /** A lesson rule: what the notation itself allows, and why this site asks for more. */
  note?: string;
  check: (d: ModelDiagram, p: NotationProfile, ctx: ModelContext) => ModelFailure[];
}

const COMMON_RULES: Readonly<Record<string, ModelRuleDef>> = {
  'model.ends': {
    label: '關係連接的元素種類合乎記法', scope: 'standard',
    check: (d, p) => {
      const nodes = nodeMap(d), out: ModelFailure[] = [];
      for (const e of d.edges) {
        const info = p.edges[e.kind], a = nodes.get(e.from), b = nodes.get(e.to);
        const fail = (message: string) => out.push({ rule: 'model.ends', message, elements: [e.id] });
        if (!info) fail(`${kindLabel(p, e.kind)}不是${p.name}的關係。`);
        else if (!a || !b) fail(`有一${p.relationUnit ?? '條'}${info.label}的一端不在圖上。`);
        else if (a.id === b.id && !info.self) fail(`${quote(a.name)}不能和自己有${info.label}。`);
        else if (!mayJoin(info, a.kind, b.kind))
          fail(`${info.label}只能連接${info.endsText}：${quote(a.name)}是${kindLabel(p, a.kind)}、${quote(b.name)}是${kindLabel(p, b.kind)}。`);
      }
      return out;
    },
  },
  'model.duplicate': {
    label: '每個元素只畫一次', scope: 'standard',
    check: d => {
      const by = new Map<string, { name: string; ids: string[] }>();
      for (const x of [...d.nodes, ...d.groups ?? []]) {
        const k = normName(x.name), entry = by.get(k) ?? { name: x.name, ids: [] };
        entry.ids.push(x.id); by.set(k, entry);
      }
      return [...by.values()].filter(x => x.ids.length > 1).map(x => ({ rule: 'model.duplicate',
        message: `${quote(x.name)}畫了 ${x.ids.length} 次：同一張圖裡同名的元素就是同一個元素，只畫一次。`, elements: x.ids }));
    },
  },
  'model.duplicate-edge': {
    label: '同一種關係在兩個元素之間只畫一次', scope: 'lesson',
    note: '記法本身沒有禁止在兩個元素之間畫兩條相同的關係，只是第二條不會多表達任何事；本課要求每條關係只畫一次，讓圖與需求可以一一對應。',
    check: (d, p) => {
      const nodes = nodeMap(d), by = new Map<string, string[]>();
      for (const e of d.edges) {
        const info = p.edges[e.kind], directed = info?.directed ?? true;
        const k = `${e.kind}|${directed ? `${e.from}>${e.to}` : [e.from, e.to].sort().join('|')}|${info?.byLabel ? normName(e.label ?? '') : ''}`;
        by.set(k, [...by.get(k) ?? [], e.id]);
      }
      const name = (id: string) => quote(nodes.get(id)?.name ?? id);
      return [...by.values()].filter(ids => ids.length > 1).map(ids => {
        const e = d.edges.find(x => x.id === ids[0])!, info = p.edges[e.kind], label = kindLabel(p, e.kind);
        const data = info?.byLabel && e.label?.trim() ? `（${info.labelName}：${e.label}）` : '';
        const what = info?.directed === false ? `${name(e.from)}與${name(e.to)}之間畫了 ${ids.length} 條${label}` : `${name(e.from)} ${label} ${name(e.to)}${data} 畫了 ${ids.length} 條`;
        return { rule: 'model.duplicate-edge', message: `${what}（本課的規則：同一種關係在兩個元素之間只畫一次）。`, elements: ids };
      });
    },
  },
};

/** The rules of every notation (common first), looked up without building a table at import time. */
export function ruleDef(id: string): ModelRuleDef | undefined {
  for (const table of [COMMON_RULES, USE_CASE_RULES, FLOW_RULES, BPMN_RULES, DFD_RULES, CLASS_RULES, SEQUENCE_RULES, CLASS_SEQUENCE_RULES, ACTIVITY_RULES, STATE_RULES, COMPONENT_RULES, C4_RULES, SITEMAP_RULES]) if (Object.hasOwn(table, id)) return table[id];
  return undefined;
}
/** Whether `id` is one of the rules of the notation (optional ones included). */
export const isRuleOf = (notation: ModelNotation, id: string) => PROFILES[notation].rules.includes(id) && !!ruleDef(id);
export const alwaysRules = (notation: ModelNotation) => PROFILES[notation].rules.filter(id => !ruleDef(id)?.optional);
export const optionalRules = (notation: ModelNotation) => PROFILES[notation].rules.filter(id => ruleDef(id)?.optional);

/** How a rule's scope is named beside it: 本課的規則, or the notation's own (UML 的規定). */
export const scopeLabel = (notation: ModelNotation, scope: ModelRuleScope) => scope === 'lesson' ? '本課的規則' : spaced(`${PROFILES[notation].standard}的規定`);
/** A rule as the learner reads it, its scope first: 「本課的規則：每個使用案例都畫在系統邊界內」. */
export function ruleLabel(notation: ModelNotation, id: string): string {
  const r = ruleDef(id);
  return r ? spaced(`${r.standard ? `${r.standard} 的規定` : scopeLabel(notation, r.scope)}：${r.label}`) : id;
}

/** The failures of the given rules on a diagram, rule by rule in the order given (`ctx`: the other diagrams it may refer to). */
export function ruleFailures(d: ModelDiagram, ids: readonly string[], ctx: ModelContext = {}): ModelFailure[] {
  const p = profileOf(d);
  return ids.flatMap(id => ruleDef(id)?.check(d, p, ctx) ?? []).map(f => ({ ...f, message: spaced(f.message) }));
}
