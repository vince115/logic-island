import type { ModelDiagram, ModelNotation } from './types';

/*
 * MD1: notation profiles (§5.1). A profile says which kinds of element, group and relationship a notation has, which
 * kinds a relationship may join, and which rules it checks (rules.ts, use-case.ts). The editor offers only what the
 * profile allows; the checks, the layout and the text version read it. MD1 has the use-case profile (§5.2): actor and
 * use case, one system boundary, association, include, extend and generalization; MD2–MD6 add one profile each.
 * Plain object literals only: schema.ts (imported by client code) reaches this module, so nothing runs at import.
 */

export interface EdgeKindInfo {
  /** As the learner reads it: 關聯, include, extend, 一般化. */
  label: string;
  /** Whether the order of the two ends matters (an association's does not). */
  directed: boolean;
  /** The [from kind, to kind] pairs it may join; for an undirected kind both orders are listed. */
  ends: readonly (readonly [string, string])[];
  /** What the ends may be, in words, for the message of model.ends. */
  endsText: string;
  /** The name of the label it may carry (an extend's condition); no label when absent. */
  labelName?: string;
  /** One sentence of the text version, given the two ends as 「name」 (with their kinds first when `kinded`). */
  sentence: (from: string, to: string, label?: string) => string;
  kinded?: boolean;
}

export interface NotationProfile {
  /** The diagram's name, e.g. 使用案例圖. */
  name: string;
  /** Whose rules the `standard` ones are, e.g. UML (no version is ever named). */
  standard: string;
  /** Node kind → its name. */
  nodes: Readonly<Record<string, string>>;
  /** Group kind → its name and how many a diagram may have. */
  groups: Readonly<Record<string, { label: string; max: number }>>;
  edges: Readonly<Record<string, EdgeKindInfo>>;
  /** The rules of the notation, always-checked and optional (each rule says which it is), in the order they are listed. */
  rules: readonly string[];
  /** Element kinds the editor puts inside the (first) group when one is drawn; the learner can move them out. */
  insideByDefault: readonly string[];
}

export const USE_CASE_PROFILE: NotationProfile = {
  name: '使用案例圖',
  standard: 'UML',
  nodes: { actor: '參與者', 'use-case': '使用案例' },
  groups: { boundary: { label: '系統邊界', max: 1 } },
  edges: {
    association: { label: '關聯', directed: false, ends: [['actor', 'use-case'], ['use-case', 'actor']], endsText: '參與者與使用案例', kinded: true,
      sentence: (a, b) => `${a}與${b}關聯。` },
    include: { label: 'include', directed: true, ends: [['use-case', 'use-case']], endsText: '兩個使用案例',
      sentence: (a, b) => `${a} include ${b}：執行${a}時一定會執行${b}。` },
    extend: { label: 'extend', directed: true, ends: [['use-case', 'use-case']], endsText: '兩個使用案例', labelName: '條件',
      sentence: (a, b, label) => `${a} extend ${b}${label ? `（條件：${label}）` : ''}：${label ? '條件成立時' : '在某些情況下'}，${a}擴充${b}。` },
    generalization: { label: '一般化', directed: true, ends: [['actor', 'actor'], ['use-case', 'use-case']], endsText: '兩個參與者或兩個使用案例',
      sentence: (a, b) => `${a}是${b}的一種（一般化）。` },
  },
  rules: ['model.ends', 'model.duplicate', 'model.duplicate-edge', 'uc.actor-outside', 'uc.boundary', 'uc.include-cycle', 'uc.generalization-cycle',
    'uc.orphan', 'uc.idle-actor', 'uc.extend-condition', 'uc.include-shared'],
  insideByDefault: ['use-case'],
};

/** The profile of each notation built so far. */
export const PROFILES: Readonly<Record<ModelNotation, NotationProfile>> = { 'use-case': USE_CASE_PROFILE };
export const profileOf = (d: Pick<ModelDiagram, 'notation'>): NotationProfile => PROFILES[d.notation];
/** A kind's name: an element's, a group's or a relationship's. */
export const kindLabel = (p: NotationProfile, kind: string): string => p.nodes[kind] ?? p.groups[kind]?.label ?? p.edges[kind]?.label ?? kind;

/** Names are compared as the learner reads them: NFKC, without surrounding spaces, ignoring case (§5.3). */
export const normName = (name: string) => name.normalize('NFKC').trim().toLowerCase();
/** A name as the learner sees it in messages: 「借書」. */
export const quote = (name: string) => `「${name}」`;
/**
 * A message with a space between Chinese and Latin words (「include 有 2 條」, not 「include有」), as the site writes them;
 * names inside 「」 are left exactly as the term bank spells them.
 */
export const spaced = (text: string) => text.split(/(「[^」]*」)/).map(part => part.startsWith('「') ? part
  : part.replace(/([\u3400-\u9fff])(?=[A-Za-z0-9«])/g, '$1 ').replace(/([A-Za-z0-9»])(?=[\u3400-\u9fff])/g, '$1 ')).join('');
