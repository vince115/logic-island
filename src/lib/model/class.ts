import { cyclesOf, nameIn, nodeMap } from './graph';
import { parseMultiplicity } from './multiplicity';
import { kindLabel, normName, quote } from './profiles';
import type { ModelRuleDef } from './rules';
import type { ModelDiagram, ModelEdge, ModelFailure, ModelMember, ModelMemberKind, ModelMemberTerm, ModelNode, ModelVisibility } from './types';

/*
 * MD3: class diagrams (§5.2, §5.6.1): what a member is called, and the notation's rules. Standard (UML's own):
 * generalization never forms a cycle; generalization joins classes with classes and interfaces with interfaces, and a
 * class takes an interface by realization; a part belongs to at most one whole at a time (the composition's whole end is
 * 1 or 0..1); a multiplicity is a range whose lower bound is not above its upper one; only an abstract class or an
 * interface has abstract operations. One optional lesson rule, stricter than UML and said as 「本課的規則」: every
 * association, aggregation and composition states the multiplicity at both ends. Messages name the learner's own
 * elements, never the reference answer.
 */

/** Member kind → what it is called. */
export const MEMBER_LABELS: Readonly<Record<ModelMemberKind, string>> = { attribute: '屬性', operation: '操作', literal: '值' };
export const VISIBILITY_NAMES: Readonly<Record<ModelVisibility, string>> = { '+': '公開', '-': '私有', '#': '保護', '~': '套件' };
export const VISIBILITIES: readonly ModelVisibility[] = ['+', '-', '#', '~'];

/** A member as it is written, without its visibility: 「學號：String」, 「選課(課程)：boolean」. */
export function memberText(m: ModelMemberTerm): string {
  return `${m.name}${m.kind === 'operation' ? `(${m.params ?? ''})` : ''}${m.type ? `：${m.type}` : ''}`;
}
/** Whether two members are the same one: the same kind, name and parameters (an operation's overloads differ by parameters). */
export const sameMember = (a: ModelMemberTerm, b: ModelMemberTerm) =>
  a.kind === b.kind && normName(a.name) === normName(b.name) && normName(a.params ?? '') === normName(b.params ?? '');

const classes = (d: ModelDiagram) => d.nodes.filter(n => n.kind === 'class');
/** 類別「學生」、介面「可列印」: an element with its kind. */
const whoIn = (d: ModelDiagram, names: { nodes: Readonly<Record<string, string>> }) => (n: ModelNode) => `${names.nodes[n.kind] ?? n.kind}${quote(n.name)}`;

/** The multiplicities written on a relationship: the one at its `from` end and the one at its `to` end, with the element there. */
function endsOf(d: ModelDiagram, e: ModelEdge): { node: ModelNode | undefined; text: string }[] {
  const nodes = nodeMap(d);
  return ([['from', e.from], ['to', e.to]] as const).flatMap(([side, id]) => { const text = e.ends?.[side]?.trim(); return text ? [{ node: nodes.get(id), text }] : []; });
}

export const CLASS_RULES: Readonly<Record<string, ModelRuleDef>> = {
  'class.generalization-cycle': {
    label: '繼承不形成循環', scope: 'standard',
    check: d => cyclesOf(d, 'generalization').map(c => ({ rule: 'class.generalization-cycle', elements: [...new Set(c)],
      message: `繼承形成循環：${c.map(nameIn(d)).join(' → ')}。一個類別不能直接或間接是自己的一種。` })),
  },
  'class.generalization-kinds': {
    label: '類別繼承類別、介面繼承介面，類別到介面用實作', scope: 'standard',
    check: (d, p) => {
      const nodes = nodeMap(d), who = whoIn(d, p), out: ModelFailure[] = [];
      for (const e of d.edges) {
        const a = nodes.get(e.from), b = nodes.get(e.to);
        if (!a || !b || (e.kind !== 'generalization' && e.kind !== 'realization')) continue;
        const from = a.kind === 'interface', to = b.kind === 'interface';
        const why = e.kind === 'generalization'
          ? from === to ? '' : to ? `${who(a)}繼承${who(b)}：類別到介面用實作，不用繼承。` : `${who(a)}繼承${who(b)}：介面只能繼承介面。`
          : !from && to ? '' : from && to ? `${who(a)}實作${who(b)}：介面到介面用繼承，不用實作。`
            : from ? `${who(a)}實作${who(b)}：介面不能實作類別。` : `${who(a)}實作${who(b)}：實作的對象是介面，類別到類別用繼承。`;
        if (why) out.push({ rule: 'class.generalization-kinds', message: why, elements: [e.id] });
      }
      return out;
    },
  },
  'class.composite-end': {
    label: '組合的整體那一端是 1 或 0..1', scope: 'standard',
    check: d => {
      const name = nameIn(d);
      return d.edges.filter(e => e.kind === 'composition' && (parseMultiplicity(e.ends?.from ?? '')?.upper ?? 1) > 1).map(e => ({ rule: 'class.composite-end', elements: [e.id],
        message: `${name(e.from)}與${name(e.to)}是組合，但整體${name(e.from)}那一端寫成「${e.ends!.from}」：一個部分同時只能屬於一個整體（1 或 0..1）。` }));
    },
  },
  'class.multiplicity': {
    label: '多重性寫成 1、0..1、*、1..*、n 或 n..m，下限不大於上限', scope: 'standard',
    check: (d, p) => d.edges.filter(e => p.edges[e.kind]?.multiplicity).flatMap(e => {
      const name = nameIn(d), at = `${name(e.from)}與${name(e.to)}的${kindLabel(p, e.kind)}：`;
      return endsOf(d, e).flatMap(({ node, text }) => {
        const r = parseMultiplicity(text), end = node ? `${quote(node.name)}那一端的多重性「${text}」` : `多重性「${text}」`;
        const why = !r ? `${end}寫法不對，要寫成 1、0..1、*、1..*、n 或 n..m。` : r.lower > r.upper ? `${end}的下限 ${r.lower} 大於上限 ${r.upper}。` : '';
        return why ? [{ rule: 'class.multiplicity', message: at + why, elements: [e.id] }] : [];
      });
    }),
  },
  'class.abstract-operation': {
    label: '有抽象操作的是抽象類別或介面', scope: 'standard',
    check: d => classes(d).flatMap(n => (n.members ?? []).filter(m => m.abstract).map(m => ({ rule: 'class.abstract-operation', elements: [n.id],
      message: `類別${quote(n.name)}有抽象操作${quote(memberText(m))}，但它不是抽象類別或介面：抽象操作沒有內容，有抽象操作的類別不能直接建立物件。` }))),
  },
  'class.multiplicity-written': {
    label: '每條關聯、聚合與組合的兩端都寫出多重性', scope: 'lesson', optional: true,
    note: 'UML 允許不寫多重性，這時圖只是沒有說明數量；本課在開啟這條規則的練習要求兩端都寫出來，「一個對應幾個」才看得出來、也才能檢查。',
    check: (d, p) => {
      const name = nameIn(d);
      return d.edges.filter(e => p.edges[e.kind]?.multiplicity && endsOf(d, e).length < 2).map(e => {
        const lack = [!e.ends?.from?.trim() && e.from, !e.ends?.to?.trim() && e.to].filter(x => x !== false).map(name);
        return { rule: 'class.multiplicity-written', elements: [e.id],
          message: `${name(e.from)}與${name(e.to)}的${kindLabel(p, e.kind)}沒有寫出${[...new Set(lack)].join('與')}那一端的多重性（本課的規則：每條關聯、聚合與組合的兩端都寫出多重性）。` };
      });
    },
  },
};

/** A class's members in the text version: 「屬性 學號：String（私有）；操作 選課(課程)（公開）」 (empty when it has none). */
export function membersText(members: readonly ModelMember[] | undefined): string {
  const part = (kind: ModelMemberKind) => {
    const list = (members ?? []).filter(m => m.kind === kind);
    if (!list.length) return [];
    const marks = (m: ModelMember) => [m.abstract ? '抽象' : '', m.visibility ? VISIBILITY_NAMES[m.visibility] : ''].filter(Boolean).join('、');
    return [`${MEMBER_LABELS[kind]} ${list.map(m => `${memberText(m)}${marks(m) ? `（${marks(m)}）` : ''}`).join('、')}`];
  };
  return [...part('attribute'), ...part('operation'), ...part('literal')].join('；');
}
