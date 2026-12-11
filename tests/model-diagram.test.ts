import { createHash } from 'node:crypto';
import { describe, expect, it } from 'vitest';
import { layoutDiagram } from '@/lib/er/layout';
import type { ErModel } from '@/lib/er/model';
import { assertionMessage, distractors, effectiveChecks, fromReference } from '@/lib/model/assert';
import { activeRules, checkList, checkModel, itemLabel } from '@/lib/model/check';
import { layoutModel, type ModelLayout, type ShapeLayout } from '@/lib/model/layout';
import { normName, spaced, USE_CASE_PROFILE } from '@/lib/model/profiles';
import { alwaysRules, optionalRules, ruleDef, ruleFailures, ruleLabel } from '@/lib/model/rules';
import { describeModel } from '@/lib/model/text';
import type { ModelAssertion, ModelDiagram, ModelExercise } from '@/lib/model/types';
import { exampleViolations, modelContentProblems } from '@/lib/model/validate';
import { cafeteria, exercise, generalization, library, LINKS, modelContent, SYSTEM, terms, ucDiagram, wrong } from './support/model-fixture';

/*
 * MD1 (docs/curriculum/SA0_MODEL_DIAGRAM_CAPABILITY.md §5, §7, "MD1 實作紀錄"): the model-diagram core and the use-case
 * notation. Each use-case rule holding and not holding (with its message and its standard / lesson scope), the
 * assertions and their direction, fromReference and the distractors, the validator, the deterministic layout (no
 * overlapping shapes, lines from shape edges) and the ER output, unchanged since the geometry moved to a shared module.
 * Registration is tests/sa-capability.test.ts; the editor is tests/model-editor-dom.test.tsx.
 */

const rulesOf = (d: ModelDiagram, ids = USE_CASE_PROFILE.rules) => ruleFailures(d, ids);
const failing = (d: ModelDiagram, ids = USE_CASE_PROFILE.rules) => [...new Set(rulesOf(d, ids).map(f => f.rule))];
const messages = (d: ModelDiagram, id: string) => ruleFailures(d, [id]).map(f => f.message);
/** An assertion without its id and label (each member of the union on its own). */
type Bare = ModelAssertion extends infer A ? A extends ModelAssertion ? Omit<A, 'id' | 'label'> : never : never;
const ask = (a: Bare, d: ModelDiagram = library()) => assertionMessage({ id: 'T', label: 't', ...a } as ModelAssertion, d);

describe('the use-case notation: every rule holds on the reference', () => {
  it('keeps every rule, the optional ones included, and so do the examples that show nothing', () => {
    expect(rulesOf(library())).toEqual([]);
    expect(rulesOf(cafeteria().diagram)).toEqual([]);
    expect(rulesOf(generalization().diagram, alwaysRules('use-case'))).toEqual([]);
  });
  it('lists its rules in order, always-checked first and two optional ones', () => {
    expect(alwaysRules('use-case')).toEqual(['model.ends', 'model.duplicate', 'model.duplicate-edge', 'uc.actor-outside', 'uc.boundary', 'uc.include-cycle',
      'uc.generalization-cycle', 'uc.orphan', 'uc.idle-actor']);
    expect(optionalRules('use-case')).toEqual(['uc.extend-condition', 'uc.include-shared']);
  });
});

describe('each use-case rule, holding and not holding', () => {
  it('model.ends: relationships join the kinds the notation allows, and two different elements', () => {
    const d = library([...LINKS, ['include', '館員', '借書'], ['association', '借書', '還書'], ['generalization', '讀者', '借書']]);
    expect(messages(d, 'model.ends')).toEqual([
      'include 只能連接兩個使用案例：「館員」是參與者、「借書」是使用案例。',
      '關聯只能連接參與者與使用案例：「借書」是使用案例、「還書」是使用案例。',
      '一般化只能連接兩個參與者或兩個使用案例：「讀者」是參與者、「借書」是使用案例。',
    ]);
    expect(messages(library([...LINKS, ['include', '借書', '借書']]), 'model.ends')).toEqual(['「借書」不能和自己有 include。']);
    expect(messages({ ...library(), edges: [...library().edges, { id: 'x', kind: 'association', from: 'n1', to: 'gone' }] }, 'model.ends')).toEqual(['有一條關聯的一端不在圖上。']);
    // An association reads either way round.
    expect(messages(library(LINKS.map(([k, a, b, l]) => k === 'association' ? [k, b, a] : [k, a, b, l] as typeof LINKS[number])), 'model.ends')).toEqual([]);
  });
  it('model.duplicate: an element is drawn once (names compared as the learner reads them)', () => {
    const d = ucDiagram({ boundary: SYSTEM, actors: ['讀者'], inside: ['借書', ' 借書 '], links: [['association', '讀者', '借書']] });
    expect(messages(d, 'model.duplicate')).toEqual(['「借書」畫了 2 次：同一張圖裡同名的元素就是同一個元素，只畫一次。']);
    expect(rulesOf(d, ['model.duplicate'])[0].elements).toEqual(['n2', 'n3']);
    expect(messages(library(), 'model.duplicate')).toEqual([]);
  });
  it('model.duplicate-edge: a relationship of a kind is drawn once between two elements (undirected ones either way round)', () => {
    expect(messages(library([...LINKS, ['association', '借書', '讀者']]), 'model.duplicate-edge'))
      .toEqual(['「讀者」與「借書」之間畫了 2 條關聯（本課的規則：同一種關係在兩個元素之間只畫一次）。']);
    expect(messages(library([...LINKS, ['include', '借書', '驗證身分']]), 'model.duplicate-edge'))
      .toEqual(['「借書」 include 「驗證身分」 畫了 2 條（本課的規則：同一種關係在兩個元素之間只畫一次）。']);
    // Opposite directions of a directed kind are two different relationships (the cycle rule judges them).
    expect(messages(library([...LINKS, ['include', '驗證身分', '借書']]), 'model.duplicate-edge')).toEqual([]);
  });
  it('uc.actor-outside: an actor stands outside the system boundary (UML\'s own rule)', () => {
    const d = library(LINKS, { actors: ['讀者'], actorsInside: ['館員'] });
    expect(messages(d, 'uc.actor-outside')).toEqual(['參與者「館員」畫在系統邊界「圖書借閱系統」裡面：參與者代表系統外部的人或其他系統，要畫在邊界外。']);
    expect(messages(library(), 'uc.actor-outside')).toEqual([]);
  });
  it('uc.boundary: one boundary is drawn and every use case is inside it (the lesson\'s rule)', () => {
    expect(messages(library(LINKS, { inside: ['借書', '還書', '續借', '驗證身分', '管理館藏'], outside: ['繳交罰款'] }), 'uc.boundary'))
      .toEqual(['使用案例「繳交罰款」畫在系統邊界外（本課的規則：每個使用案例都畫在系統邊界內）。']);
    expect(messages(library(LINKS, { boundary: undefined }), 'uc.boundary')).toEqual(['圖裡還沒有系統邊界（本課的規則：使用案例圖畫出一個系統邊界，使用案例都放在裡面）。']);
    // Nothing to place: a diagram of actors only keeps it.
    expect(messages(ucDiagram({ actors: ['讀者'] }), 'uc.boundary')).toEqual([]);
  });
  it('uc.include-cycle: include never forms a cycle, said along the cycle', () => {
    const d = library([...LINKS, ['include', '驗證身分', '續借']]);
    // Found from the first element in model order that leads into it (借書 → 驗證身分), said from where it closes.
    expect(messages(d, 'uc.include-cycle')).toEqual(['include 形成循環：「驗證身分」 → 「續借」 → 「驗證身分」。一個使用案例不能直接或間接 include 自己。']);
    const three = library([...LINKS, ['include', '驗證身分', '繳交罰款'], ['include', '繳交罰款', '借書']]);
    expect(messages(three, 'uc.include-cycle')).toEqual(['include 形成循環：「借書」 → 「驗證身分」 → 「繳交罰款」 → 「借書」。一個使用案例不能直接或間接 include 自己。']);
    expect(rulesOf(three, ['uc.include-cycle'])[0].elements).toEqual(['n3', 'n6', 'n7']);
  });
  it('uc.generalization-cycle: generalization never forms a cycle', () => {
    const d = generalization().diagram;
    const cyc = { ...d, edges: [...d.edges, { id: 'back', kind: 'generalization', from: d.nodes.find(n => n.name === '使用者')!.id, to: d.nodes.find(n => n.name === '學生')!.id }] };
    expect(messages(cyc, 'uc.generalization-cycle')).toEqual(['一般化形成循環：「使用者」 → 「學生」 → 「使用者」。一個元素不能直接或間接是自己的一種。']);
    expect(messages(d, 'uc.generalization-cycle')).toEqual([]);
  });
  it('uc.orphan: every use case is reached from an actor through association, include, extend or generalization', () => {
    expect(messages(library(LINKS.filter(l => l[2] !== '管理館藏')), 'uc.orphan'))
      .toEqual(['沒有任何參與者能觸發使用案例「管理館藏」（本課的規則：每個使用案例都要能從某個參與者，經由關聯、include、extend 或一般化到達）。']);
    // 驗證身分 only through include, 繳交罰款 only as the extension of its base 還書: both reached.
    expect(messages(library(), 'uc.orphan')).toEqual([]);
    // An extension is reached from its base, not the other way round: with 還書 unassociated, both are orphans.
    expect(messages(library(LINKS.filter(l => l.join() !== 'association,讀者,還書')), 'uc.orphan').length).toBe(2);
    // 加選 is reached as a kind of 選課 (and a parent through its child).
    expect(messages(generalization().diagram, 'uc.orphan')).toEqual([]);
    const childOnly = ucDiagram({ boundary: '選課系統', actors: ['學生'], inside: ['選課', '加選'], links: [['association', '學生', '加選'], ['generalization', '加選', '選課']] });
    expect(messages(childOnly, 'uc.orphan')).toEqual([]);
  });
  it('uc.idle-actor: every actor uses a use case, directly or through generalization', () => {
    const d = library(LINKS, { actors: ['讀者', '館員', '訪客'] });
    expect(messages(d, 'uc.idle-actor')).toEqual(['參與者「訪客」沒有使用任何使用案例（本課的規則：每個參與者至少關聯一個使用案例）。']);
    // 學生 and 教職員 have their own; 使用者 too; a child with none of its own shares its parent's.
    expect(messages(generalization().diagram, 'uc.idle-actor')).toEqual([]);
    const inherits = ucDiagram({ boundary: '選課系統', actors: ['使用者', '旁聽生'], inside: ['查詢課表'], links: [['association', '使用者', '查詢課表'], ['generalization', '旁聽生', '使用者']] });
    expect(messages(inherits, 'uc.idle-actor')).toEqual([]);
  });
  it('uc.extend-condition (optional): every extend states its condition', () => {
    const d = library([...LINKS.slice(0, 6), ['extend', '繳交罰款', '還書']]);
    expect(messages(d, 'uc.extend-condition')).toEqual(['「繳交罰款」 extend 「還書」 沒有寫出條件（本課的規則：每個 extend 都寫出在什麼條件下擴充）。']);
    expect(messages(library(), 'uc.extend-condition')).toEqual([]);
    // Optional: not checked unless turned on.
    expect(failing(d, alwaysRules('use-case'))).toEqual([]);
  });
  it('uc.include-shared (optional): an included use case is shared by at least two', () => {
    const d = library(LINKS.filter(l => l.join() !== 'include,續借,驗證身分'));
    expect(messages(d, 'uc.include-shared')).toEqual(['「驗證身分」只被 「借書」 include（本課的規則：被 include 的使用案例至少由兩個使用案例共用；只有一處用到時，寫在那個使用案例的流程裡）。']);
    expect(messages(library(), 'uc.include-shared')).toEqual([]);
  });
});

describe('standard and lesson rules (§14.1a, 3)', () => {
  const ids = USE_CASE_PROFILE.rules;
  it('flags every rule standard or lesson, and says which beside the rule', () => {
    expect(Object.fromEntries(ids.map(id => [id, ruleDef(id)!.scope]))).toEqual({
      'model.ends': 'standard', 'model.duplicate': 'standard', 'model.duplicate-edge': 'lesson', 'uc.actor-outside': 'standard', 'uc.boundary': 'lesson',
      'uc.include-cycle': 'standard', 'uc.generalization-cycle': 'standard', 'uc.orphan': 'lesson', 'uc.idle-actor': 'lesson',
      'uc.extend-condition': 'lesson', 'uc.include-shared': 'lesson',
    });
    for (const id of ids) {
      const lesson = ruleDef(id)!.scope === 'lesson';
      expect(ruleLabel('use-case', id).startsWith(lesson ? '本課的規則：' : 'UML 的規定：'), id).toBe(true);
      // A lesson rule says what UML itself allows; a standard rule needs no such note.
      expect(!!ruleDef(id)!.note, id).toBe(lesson);
      if (lesson) expect(ruleDef(id)!.note, id).toMatch(/UML|記法本身/);
    }
    expect(ruleLabel('use-case', 'uc.boundary')).toBe('本課的規則：畫出一個系統邊界，每個使用案例都在邊界內');
    expect(ruleLabel('use-case', 'uc.actor-outside')).toBe('UML 的規定：參與者畫在系統邊界外');
  });
  it('says 「本課的規則」 in every message of a lesson rule, and never in a standard rule\'s', () => {
    // Three diagrams that break every rule between them.
    const d = ucDiagram({ actors: ['讀者', '訪客'], outside: ['借書', '驗證身分', '繳交罰款', '孤兒'], links: [
      ['include', '讀者', '借書'], ['association', '讀者', '借書'], ['association', '讀者', '借書'], ['include', '借書', '驗證身分'], ['include', '驗證身分', '借書'],
      ['extend', '繳交罰款', '借書'], ['generalization', '訪客', '讀者'], ['generalization', '讀者', '訪客']] });
    const inside = ucDiagram({ boundary: SYSTEM, actors: ['讀者', '路人'], actorsInside: ['館員'], inside: ['借書'], links: [['association', '讀者', '借書'], ['association', '館員', '借書']] });
    const twice = ucDiagram({ boundary: SYSTEM, actors: ['讀者'], inside: ['借書', '借書'], links: [['association', '讀者', '借書']] });
    const failures = [...rulesOf(d), ...rulesOf(inside), ...rulesOf(twice)];
    expect(new Set(failures.map(f => f.rule))).toEqual(new Set(ids));
    for (const f of failures) expect(f.message.includes('本課的規則'), `${f.rule}: ${f.message}`).toBe(ruleDef(f.rule)!.scope === 'lesson');
  });
});

describe('assertions and their direction', () => {
  it('node: missing, the wrong kind, outside the named group; names compared after NFKC, trimming and case', () => {
    expect(ask({ check: 'node', name: '借書', kind: 'use-case', in: SYSTEM })).toBeUndefined();
    expect(ask({ check: 'node', name: '盤點', kind: 'use-case' })).toBe('「盤點」還沒有畫進圖裡。');
    expect(ask({ check: 'node', name: '借書', kind: 'actor' })).toBe('「借書」畫成了使用案例，種類不對。');
    expect(ask({ check: 'node', name: '借書', in: '另一個系統' })).toBe('「借書」不在「另一個系統」裡。');
    expect(ask({ check: 'node', name: SYSTEM, kind: 'boundary' })).toBeUndefined();
    const wide = ucDiagram({ boundary: 'ＬＩＢＲＡＲＹ', actors: ['Reader'], inside: ['Ｂｏｒｒｏｗ'], links: [['association', 'Reader', 'Ｂｏｒｒｏｗ']] });
    expect(ask({ check: 'node', name: ' borrow ', kind: 'use-case', in: 'library' }, wide)).toBeUndefined();
    expect(normName('ＡＢＣ　')).toBe('abc');
  });
  it('no-node: an element that must not be drawn, or not as a kind', () => {
    expect(ask({ check: 'no-node', name: '借閱紀錄' })).toBeUndefined();
    expect(ask({ check: 'no-node', name: '借書' })).toBe('「借書」不需要畫進這張圖。');
    expect(ask({ check: 'no-node', name: '借書', kind: 'actor' })).toBeUndefined();
    expect(ask({ check: 'no-node', name: '讀者', kind: 'actor' })).toBe('「讀者」不應該畫成參與者。');
  });
  it('edge: directed kinds by direction, associations either way, and what is wrong: direction, kind, missing, label', () => {
    expect(ask({ check: 'edge', kind: 'include', from: '借書', to: '驗證身分' })).toBeUndefined();
    expect(ask({ check: 'edge', kind: 'include', from: '驗證身分', to: '借書' })).toBe('「驗證身分」與「借書」之間的 include 方向相反。');
    expect(ask({ check: 'edge', kind: 'extend', from: '借書', to: '驗證身分' })).toBe('「借書」與「驗證身分」之間的關係種類不對（你畫的是 include）。');
    expect(ask({ check: 'edge', kind: 'include', from: '還書', to: '驗證身分' })).toBe('「還書」與「驗證身分」之間少了一條關係。');
    expect(ask({ check: 'edge', kind: 'association', from: '借書', to: '讀者' })).toBeUndefined();
    expect(ask({ check: 'edge', kind: 'association', from: '讀者', to: '借書' })).toBeUndefined();
    expect(ask({ check: 'edge', kind: 'include', from: '借書', to: '盤點' })).toBe('要先畫出「盤點」，才能檢查「借書」與「盤點」之間的關係。');
    expect(ask({ check: 'edge', kind: 'extend', from: '繳交罰款', to: '還書', edgeLabel: '逾期歸還' })).toBeUndefined();
    expect(ask({ check: 'edge', kind: 'extend', from: '繳交罰款', to: '還書', edgeLabel: '館藏不足' })).toBe('「繳交罰款」 extend 「還書」 的條件不對。');
    const bare = library([...LINKS.slice(0, 6), ['extend', '繳交罰款', '還書']]);
    expect(ask({ check: 'edge', kind: 'extend', from: '繳交罰款', to: '還書', edgeLabel: '逾期歸還' }, bare)).toBe('「繳交罰款」 extend 「還書」 還沒有寫出條件。');
  });
  it('no-edge: a kind in its direction, an association either way, or any relationship at all', () => {
    expect(ask({ check: 'no-edge', kind: 'association', from: '館員', to: '借書' })).toBeUndefined();
    expect(ask({ check: 'no-edge', kind: 'association', from: '借書', to: '讀者' })).toBe('「借書」與「讀者」之間不應該有關聯。');
    expect(ask({ check: 'no-edge', kind: 'include', from: '借書', to: '驗證身分' })).toBe('「借書」 不應該 include 「驗證身分」。');
    expect(ask({ check: 'no-edge', kind: 'include', from: '驗證身分', to: '借書' })).toBeUndefined();
    expect(ask({ check: 'no-edge', from: '驗證身分', to: '借書' })).toBe('「驗證身分」與「借書」之間不應該有關係（你畫了 include）。');
    expect(ask({ check: 'no-edge', from: '館員', to: '借書' })).toBeUndefined();
  });
  it('count: exactly, at least, at most, of a kind or of all elements, relationships or groups', () => {
    expect(ask({ check: 'count', of: 'node', kind: 'actor', min: 2, max: 2 })).toBeUndefined();
    expect(ask({ check: 'count', of: 'node', kind: 'actor', min: 3, max: 3 })).toBe('參與者有 2 個，要求恰好 3 個。');
    expect(ask({ check: 'count', of: 'edge', kind: 'include', max: 1 })).toBe('include 有 2 條，要求至多 1 條。');
    expect(ask({ check: 'count', of: 'edge', min: 8 })).toBe('關係有 7 條，要求至少 8 條。');
    expect(ask({ check: 'count', of: 'group', kind: 'boundary', min: 1, max: 1 })).toBeUndefined();
    expect(ask({ check: 'count', of: 'node', min: 9, max: 12 })).toBe('元素有 8 個，要求 9 到 12 個。');
  });
  it('rule: an optional rule holds, said in the rule\'s own words', () => {
    expect(ask({ check: 'rule', rule: 'uc.extend-condition' })).toBeUndefined();
    expect(ask({ check: 'rule', rule: 'uc.extend-condition' }, library([...LINKS.slice(0, 6), ['extend', '繳交罰款', '還書']]))).toContain('本課的規則');
  });
});

describe('fromReference and the distractors', () => {
  it('turns the reference into node and edge checks and an exact count of each kind of relationship', () => {
    const checks = fromReference(library());
    expect(checks.map(c => c.id)).toEqual([
      `ref:node:${SYSTEM}`, 'ref:node:讀者', 'ref:node:館員', 'ref:node:借書', 'ref:node:還書', 'ref:node:續借', 'ref:node:驗證身分', 'ref:node:繳交罰款', 'ref:node:管理館藏',
      'ref:edge:association:借書>讀者', 'ref:edge:association:讀者>還書', 'ref:edge:association:續借>讀者', 'ref:edge:association:管理館藏>館員',
      'ref:edge:include:借書>驗證身分', 'ref:edge:include:續借>驗證身分', 'ref:edge:extend:繳交罰款>還書',
      'ref:count:association', 'ref:count:include', 'ref:count:extend', 'ref:count:generalization',
    ]);
    expect(checks.find(c => c.id === 'ref:node:借書')).toMatchObject({ check: 'node', kind: 'use-case', in: SYSTEM });
    expect(checks.find(c => c.id === 'ref:edge:extend:繳交罰款>還書')).toMatchObject({ edgeLabel: '逾期歸還' });
    expect(checks.find(c => c.id === 'ref:count:generalization')).toMatchObject({ min: 0, max: 0 });
    for (const c of checks) expect(assertionMessage(c, library()), c.id).toBeUndefined();
    // An extra relationship the reference does not have fails its count.
    expect(checks.flatMap(c => assertionMessage(c, library([...LINKS, ['association', '館員', '還書']])) ? [c.id] : [])).toEqual(['ref:count:association']);
  });
  it('makes every term no correct diagram uses a distractor that must not be drawn', () => {
    expect(distractors(exercise()).map(t => t.name)).toEqual(['借閱紀錄', '書架']);
    const e = exercise(), ids = effectiveChecks(e).map(c => c.id);
    expect(ids.slice(0, 7)).toEqual(['R1', 'R2', 'R3', 'R4', 'R5', 'R6', 'R7']);
    expect(ids.slice(-2)).toEqual(['distractor:借閱紀錄', 'distractor:書架']);
    const drawn = ucDiagram({ boundary: SYSTEM, actors: ['讀者', '館員', '書架'], inside: ['借書', '還書', '續借', '驗證身分', '繳交罰款', '管理館藏'], links: LINKS });
    expect(checkModel(e, drawn).failures.filter(f => f.rule.startsWith('distractor:'))).toEqual([{ rule: 'distractor:書架', message: '「書架」不需要畫進這張圖。' }]);
    // A term an alternative uses is not a distractor.
    expect(distractors({ ...e, alternatives: [drawn] }).map(t => t.name)).toEqual(['借閱紀錄']);
  });
});

describe('checking a learner\'s diagram (checkModel)', () => {
  const e = exercise();
  it('passes the reference and the alternative, and lists every rule and requirement with whether it holds', () => {
    for (const d of [e.solution, ...e.alternatives!]) expect(checkModel(e, d)).toMatchObject({ ok: true, failures: [] });
    const r = checkModel(e, e.solution);
    expect(r.results.map(x => x.id)).toEqual([...alwaysRules('use-case'), 'uc.include-shared', 'R1', 'R2', 'R3', 'R4', 'R5', 'R6', 'R7', 'reference', 'distractors']);
    expect(r.results.every(x => x.ok)).toBe(true);
    expect(activeRules(e)).toEqual([...alwaysRules('use-case'), 'uc.include-shared']);
  });
  it('fails the starting diagram on what is still missing, without naming the reference\'s answer in the list before the check', () => {
    const r = checkModel(e, e.starter);
    expect(r.ok).toBe(false);
    expect(r.results.filter(x => !x.ok).map(x => x.id)).toEqual(['R2', 'R3', 'R5', 'R7', 'reference']);
    const list = checkList(e);
    expect(list.map(x => x.id)).toEqual(r.results.map(x => x.id));
    // The list names the rules (scope first) and the requirements; the reference and the distractors are one line each.
    expect(list.find(x => x.id === 'uc.boundary')).toMatchObject({ label: '本課的規則：畫出一個系統邊界，每個使用案例都在邊界內', scope: 'lesson' });
    for (const name of ['借閱紀錄', '書架', '續借', '還書', '繳交罰款', '管理館藏', '驗證身分', '館員'])
      expect(list.filter(x => !/^R\d$/.test(x.id)).some(x => x.label.includes(name)), name).toBe(false);
  });
  it('appends a check\'s own hint to its message, and names each typical mistake\'s rule by its label', () => {
    const r = checkModel(e, e.mistakes[1].diagram);
    expect(r.failures.find(f => f.rule === 'R2')!.message).toBe('「借書」與「驗證身分」之間的 include 方向相反。提示：include 的箭頭從「一定會用到它」的使用案例指出去。');
    expect(e.mistakes.map(m => itemLabel(e, m.rule))).toEqual([
      'UML 的規定：參與者畫在系統邊界外', '需求 R2：每次借書都要先驗證身分', '需求 R3：逾期歸還時，還書多一個繳交罰款的步驟',
      '本課的規則：畫出一個系統邊界，每個使用案例都在邊界內', '本課的規則：每個使用案例都有參與者能觸發', '詞庫中不需要的詞沒有畫進圖裡',
      '需求 R6：寫出每個 extend 發生的條件', '本課的規則：被 include 的使用案例至少由兩個使用案例共用', 'UML 的規定：include 不形成循環',
      '本課的規則：同一種關係在兩個元素之間只畫一次', '需求 R4：借書由讀者自助完成，館員不經手', '與參考模型一致',
    ]);
  });
});

describe('the validator (modelContentProblems)', () => {
  it('accepts the fixture, and every typical mistake fails on the rule it names (listed for review)', () => {
    expect(modelContentProblems(modelContent())).toEqual([]);
    const e = exercise();
    expect(e.mistakes.map(m => [m.rule, checkModel(e, m.diagram).failures.some(f => f.rule === m.rule)])).toEqual(e.mistakes.map(m => [m.rule, true]));
    // What else each one breaks (the review table of the "MD1 實作紀錄").
    expect(e.mistakes.map(m => [...new Set(checkModel(e, m.diagram).failures.map(f => f.rule.replace(/^(ref:\w+).*/, '$1')))].join(' '))).toEqual([
      'uc.actor-outside', 'uc.include-shared R2 ref:edge', 'uc.include-shared R3 ref:edge ref:count', 'uc.boundary ref:node',
      'uc.orphan R5 ref:node ref:edge ref:count', 'ref:count distractor:借閱紀錄', 'R3 R6 ref:edge', 'uc.include-shared ref:edge ref:count',
      'uc.include-cycle uc.include-shared ref:count', 'model.duplicate-edge ref:count', 'R4 ref:count', 'uc.orphan R1 R5 ref:node ref:edge ref:count',
    ]);
  });
  it('checks examples: every always-checked rule holds, and `shows` is exactly what the example breaks', () => {
    expect(exampleViolations(wrong()).map(f => f.rule)).toEqual(['uc.actor-outside', 'uc.orphan']);
    const bad = (x: object) => modelContentProblems({ ...modelContent(), diagrams: [{ ...cafeteria(), ...x }] });
    expect(bad({ shows: ['uc.orphan'] })).toEqual(['diagram uc-cafeteria: says it shows uc.orphan, which it does not break']);
    expect(bad({ diagram: wrong().diagram })).toEqual(['diagram uc-cafeteria: breaks uc.actor-outside, uc.orphan, which it does not say it shows']);
    expect(bad({ diagram: wrong().diagram, shows: ['uc.orphan'] })).toEqual(['diagram uc-cafeteria: breaks uc.actor-outside, which it does not say it shows']);
    expect(bad({ shows: ['nope'] })).toContain('diagram uc-cafeteria: shows nope, which is not a rule of the use-case notation');
    // An optional rule an example names in `shows` is checked for it.
    const noCondition = { ...cafeteria().diagram, edges: cafeteria().diagram.edges.map(x => x.kind === 'extend' ? { id: x.id, kind: x.kind, from: x.from, to: x.to } : x) };
    expect(bad({ diagram: noCondition, shows: ['uc.extend-condition'] })).toEqual([]);
    expect(bad({ at: { n1: [0, 0], n2: [0, 0] } })).toEqual(['diagram uc-cafeteria: at puts two elements in the same cell']);
    expect(bad({ at: { n9: [0, 0] } })).toEqual(['diagram uc-cafeteria: at names unknown element n9']);
    expect(bad({ at: { n1: [2, 0] } })).toEqual(['diagram uc-cafeteria: at gives n1 a cell that is not a grid cell']);
    expect(bad({ title: '' })).toEqual(['diagram uc-cafeteria: needs a title and a description']);
  });
  it('checks the shape of every diagram', () => {
    const d = library();
    const shape = (x: Partial<ModelDiagram>) => modelContentProblems({ ...modelContent(), diagrams: [{ ...cafeteria(), diagram: { ...d, ...x } }] });
    expect(shape({ notation: 'flowchart' as never })).toEqual(['diagram uc-cafeteria: unknown notation flowchart']);
    expect(shape({ nodes: [...d.nodes, { id: 'n1', kind: 'actor', name: '訪客' }] })).toContain('diagram uc-cafeteria: needs distinct ids for its elements, relationships and groups');
    expect(shape({ nodes: [...d.nodes, { id: 'z', kind: 'class', name: '書' }] })).toContain('diagram uc-cafeteria: z: class is not an element of the use-case notation');
    expect(shape({ nodes: [...d.nodes, { id: 'z', kind: 'actor', name: '訪客', in: 'g9' }] })).toContain('diagram uc-cafeteria: z is in unknown group g9');
    expect(shape({ edges: [...d.edges, { id: 'z', kind: 'flow', from: 'n1', to: 'n3' }] })).toContain('diagram uc-cafeteria: z: flow is not a relationship of the use-case notation');
    expect(shape({ edges: [...d.edges, { id: 'z', kind: 'association', from: 'n1', to: 'n99' }] })).toContain('diagram uc-cafeteria: z joins an unknown element');
    expect(shape({ edges: [...d.edges, { id: 'z', kind: 'association', from: 'n1', to: 'n3', label: '每天' }] })).toContain('diagram uc-cafeteria: z: association carries no label');
    expect(shape({ groups: [...d.groups!, { id: 'g2', kind: 'boundary', name: '另一個系統' }] })).toContain('diagram uc-cafeteria: has more than 1 boundary');
    expect(shape({ nodes: [...d.nodes, { id: 'z', kind: 'actor', name: '一二三四五六七八九十一二三四五六七八九十一二三四五' }] })).toContain('diagram uc-cafeteria: z needs a name of 1–24 characters');
    expect(shape({ nodes: Array.from({ length: 31 }, (_, i) => ({ id: `a${i}`, kind: 'actor', name: `參與者${i}` })), edges: [] }))
      .toContain('diagram uc-cafeteria: is larger than 30 elements, 50 relationships and 8 groups');
  });
  it('checks every exercise: terms and distractors, rules, checks, the reference, the starting diagram and the mistakes', () => {
    const bad = (x: Partial<ModelExercise>) => modelContentProblems({ ...modelContent(), exercises: [{ ...exercise(), ...x }] });
    expect(bad({ terms: terms().filter(t => t.name !== '借閱紀錄' && t.name !== '書架') })).toContain('exercise x-library: needs at least one distractor: a term no correct diagram uses');
    expect(bad({ terms: terms().filter(t => t.name !== '還書') })).toContain('exercise x-library: the reference: 還書 is not a term');
    expect(bad({ terms: terms().map(t => t.name === '館員' ? { ...t, kinds: ['use-case'] } : t) })).toContain('exercise x-library: the reference: the term 館員 is not offered as actor');
    expect(bad({ terms: [...terms(), { name: '書', kinds: ['class'] }] })).toContain('exercise x-library: term 書 needs distinct kinds of the use-case notation');
    expect(bad({ terms: [...terms(), { name: ' 讀者', kinds: ['actor'] }] })).toContain('exercise x-library: needs terms with distinct names');
    expect(bad({ labels: ['館藏不足'] })).toEqual(expect.arrayContaining(['exercise x-library: the reference: the label 逾期歸還 is not one of the labels']));
    expect(bad({ rules: ['uc.orphan'] })).toContain('exercise x-library: turns on uc.orphan, which is not an optional rule of the use-case notation');
    expect(bad({ starter: library() })).toContain('exercise x-library: the starting diagram already passes');
    // Without 讀者's association to 借書, 借書 is an orphan and R1 fails.
    expect(bad({ solution: library(LINKS.slice(1)) })).toEqual(expect.arrayContaining([expect.stringMatching(/^exercise x-library: the reference fails its own check: uc\.orphan .* R1 /)]));
    expect(bad({ alternatives: [library(LINKS.slice(0, 6))] })).toEqual([expect.stringMatching(/^exercise x-library: alternative 1 fails its own check: uc\.orphan .* R3 /)]);
    expect(bad({ mistakes: [] })).toEqual(['exercise x-library: needs at least one typical mistake (it shows the check rejects it)']);
    expect(bad({ mistakes: [{ diagram: library(), rule: 'R1', why: '一樣' }] })).toEqual(['exercise x-library: the typical mistake "一樣" passes the check']);
    expect(bad({ mistakes: [{ ...exercise().mistakes[0], rule: 'uc.orphan' }] }))
      .toEqual(['exercise x-library: the typical mistake "館員是系統外部的人，不是系統的一部分，要畫在邊界外。" fails on uc.actor-outside, not on uc.orphan']);
    expect(bad({ mistakes: [{ ...exercise().mistakes[0], rule: 'uc.extend-condition' }] }))
      .toEqual(['exercise x-library: the typical mistake "館員是系統外部的人，不是系統的一部分，要畫在邊界外。" names uc.extend-condition, which this exercise does not check']);
    const checks = (c: ModelAssertion) => bad({ checks: [...exercise().checks, c] });
    expect(checks({ id: 'R9', label: 'x', check: 'node', name: '盤點' })).toContain('exercise x-library: check R9 names 盤點, which is not a term');
    expect(checks({ id: 'R9', label: 'x', check: 'edge', kind: 'flow', from: '讀者', to: '借書' })).toContain('exercise x-library: check R9: flow is not a relationship of the notation');
    expect(checks({ id: 'R9', label: 'x', check: 'count', of: 'node' })).toContain('exercise x-library: check R9 needs a min or max: whole numbers, min not above max');
    expect(checks({ id: 'R9', label: 'x', check: 'rule', rule: 'uc.orphan' })).toContain('exercise x-library: check R9 names uc.orphan, which is not an optional rule of the notation (always-checked rules need no check)');
    expect(checks({ id: 'ref:node:x', label: 'x', check: 'node', name: '讀者' })).toContain('exercise x-library: needs checks with distinct ids (not reference, distractors or a generated prefix)');
    expect(checks({ id: 'R1', label: 'x', check: 'node', name: '讀者' })).toContain('exercise x-library: needs checks with distinct ids (not reference, distractors or a generated prefix)');
    expect(checks({ id: 'R9', label: '', check: 'node', name: '讀者' })).toContain('exercise x-library: check R9 needs a label');
    expect(bad({ checks: [], fromReference: false })).toEqual(expect.arrayContaining(['exercise x-library: needs checks or fromReference (what the diagram must show)']));
    expect(bad({ kind: 'query' as never })).toContain('exercise x-library: kind query is not built yet (MD1 has build exercises)');
    expect(bad({ hints: [] })).toContain('exercise x-library: needs hints');
    expect(modelContentProblems({ diagrams: [], exercises: [] })).toEqual(['a model-diagram lesson needs at least one example diagram']);
    expect(modelContentProblems({ ...modelContent(), exercises: [exercise(), exercise()] })).toEqual(['duplicate id x-library']);
  });
});

describe('the text version', () => {
  it('writes every group, element and relationship as a sentence, actors first in associations', () => {
    expect(describeModel(cafeteria().diagram)).toEqual([
      '系統邊界「校園餐廳點餐系統」：裡面有使用案例「點餐」、使用案例「付款」、使用案例「驗證學生證」、使用案例「使用優惠券」、使用案例「準備餐點」。',
      '參與者「學生」（在系統邊界外）。', '參與者「店員」（在系統邊界外）。',
      '使用案例「點餐」（在系統邊界「校園餐廳點餐系統」內）。', '使用案例「付款」（在系統邊界「校園餐廳點餐系統」內）。',
      '使用案例「驗證學生證」（在系統邊界「校園餐廳點餐系統」內）。', '使用案例「使用優惠券」（在系統邊界「校園餐廳點餐系統」內）。',
      '使用案例「準備餐點」（在系統邊界「校園餐廳點餐系統」內）。',
      '參與者「學生」與使用案例「點餐」關聯。', '參與者「學生」與使用案例「付款」關聯。', '參與者「店員」與使用案例「準備餐點」關聯。',
      '「點餐」 include 「驗證學生證」：執行「點餐」時一定會執行「驗證學生證」。', '「付款」 include 「驗證學生證」：執行「付款」時一定會執行「驗證學生證」。',
      '「使用優惠券」 extend 「付款」（條件：有優惠券）：條件成立時，「使用優惠券」擴充「付款」。',
    ]);
    const reversed = ucDiagram({ boundary: 'S', actors: ['讀者'], inside: ['借書'], links: [['association', '借書', '讀者'], ['generalization', '借書', '借書']] });
    expect(describeModel(reversed).slice(-2)).toEqual(['參與者「讀者」與使用案例「借書」關聯。', '「借書」是「借書」的一種（一般化）。']);
    expect(describeModel(library(), new Map([['n2', ['UML 的規定：參與者畫在系統邊界外']]]))[2]).toBe('參與者「館員」（在系統邊界外）。（違反：UML 的規定：參與者畫在系統邊界外）');
    expect(spaced('include有 2 條，「API金鑰」extend')).toBe('include 有 2 條，「API金鑰」extend');
  });
});

describe('the grid layout', () => {
  const diagrams = [library(), cafeteria().diagram, generalization().diagram, wrong().diagram, library(LINKS, { boundary: undefined }),
    library([...LINKS, ['association', '借書', '讀者'], ['association', '讀者', '借書'], ['include', '驗證身分', '借書']]), ucDiagram({ actors: ['讀者'] })];
  const boxes = (l: ModelLayout) => [...l.nodes.values()];
  const overlap = (a: { x: number; y: number; width: number; height: number }, b: typeof a) => a.x < b.x + b.width && b.x < a.x + a.width && a.y < b.y + b.height && b.y < a.y + a.height;
  const within = (a: { x: number; y: number; width: number; height: number }, b: typeof a) => a.x >= b.x && a.y >= b.y && a.x + a.width <= b.x + b.width && a.y + a.height <= b.y + b.height;
  /** On the shape's outline: the use case's ellipse, the actor's box. */
  const onOutline = (p: { x: number; y: number }, s: ShapeLayout) => {
    if (s.shape === 'ellipse') {
      const a = s.width / 2, b = s.height / 2;
      return Math.abs(((p.x - s.x - a) / a) ** 2 + ((p.y - s.y - b) / b) ** 2 - 1) < 1e-6;
    }
    const near = (u: number, v: number) => Math.abs(u - v) < 1e-6, inside = p.x >= s.x - 1e-6 && p.x <= s.x + s.width + 1e-6 && p.y >= s.y - 1e-6 && p.y <= s.y + s.height + 1e-6;
    return inside && (near(p.x, s.x) || near(p.x, s.x + s.width) || near(p.y, s.y) || near(p.y, s.y + s.height));
  };
  it('is deterministic: the same diagram gives the same numbers, and so does a copy of it', () => {
    for (const d of diagrams) {
      const json = (l: ModelLayout) => JSON.stringify({ ...l, nodes: [...l.nodes.entries()] });
      expect(json(layoutModel(d))).toBe(json(layoutModel(d)));
      expect(json(layoutModel(JSON.parse(JSON.stringify(d))))).toBe(json(layoutModel(d)));
    }
  });
  it('never overlaps two shapes, keeps each group\'s elements inside it and everything else outside, and fits the drawing', () => {
    for (const d of diagrams) {
      const l = layoutModel(d), all = boxes(l);
      for (let i = 0; i < all.length; i++) for (let j = i + 1; j < all.length; j++) expect(overlap(all[i], all[j]), `${all[i].id} ${all[j].id}`).toBe(false);
      for (const g of l.groups) for (const n of d.nodes) {
        const s = l.nodes.get(n.id)!;
        if (n.in === g.id) expect(within(s, { ...g, y: g.y + 30, height: g.height - 30 }), n.name).toBe(true);
        else expect(overlap(s, g), n.name).toBe(false);
      }
      for (const s of [...all, ...l.groups]) expect(s.x >= 0 && s.y >= 0 && s.x + s.width <= l.width && s.y + s.height <= l.height).toBe(true);
    }
  });
  it('puts actors in the side columns, the first half on the left', () => {
    const l = layoutModel(library()), g = l.groups[0];
    expect(l.nodes.get('n1')!.x + l.nodes.get('n1')!.width).toBeLessThan(g.x);
    expect(l.nodes.get('n2')!.x).toBeGreaterThan(g.x + g.width);
    const three = layoutModel(generalization().diagram);
    expect(['n1', 'n2', 'n3'].map(id => three.nodes.get(id)!.x < three.groups[0].x)).toEqual([true, true, false]);
  });
  it('starts every line on the edge of its shapes, parallel lines apart, and loops off the right side', () => {
    for (const d of diagrams) {
      const l = layoutModel(d);
      for (const e of l.edges) {
        expect(onOutline(e.a, l.nodes.get(e.edge.from)!), `${e.edge.id} from`).toBe(true);
        expect(onOutline(e.b, l.nodes.get(e.edge.to)!), `${e.edge.id} to`).toBe(true);
      }
    }
    // Three relationships between 讀者 and 借書 (the reference's, a second drawn the other way, a third): three different lines.
    const l = layoutModel(diagrams[5]), pair = l.edges.filter(e => [e.edge.from, e.edge.to].sort().join() === 'n1,n3');
    expect(pair).toHaveLength(3);
    expect(new Set(pair.map(e => `${Math.round(e.a.x)},${Math.round(e.a.y)}`)).size).toBe(3);
    const loop = layoutModel(library([...LINKS, ['include', '借書', '借書']])).edges.at(-1)!;
    expect(loop.loop).toHaveLength(4);
    expect(loop.label.x).toBeGreaterThan(loop.a.x);
  });
  it('follows the cells an example gives', () => {
    const base = layoutModel(cafeteria().diagram), moved = layoutModel(cafeteria().diagram, { n3: [1, 2], n1: [1, 0] });
    expect(moved.nodes.get('n3')!.y).toBeGreaterThan(base.nodes.get('n3')!.y);
    expect(moved.nodes.get('n1')!.x).toBeGreaterThan(moved.groups[0].x + moved.groups[0].width);
  });
});

describe('the ER output, unchanged since the geometry moved to src/lib/diagram/geometry.ts', () => {
  // The same models were laid out before the move (recorded in "MD1 實作紀錄"): reading order, cells, parallel lines,
  // loops on one entity, wide and empty boxes. Any change to the shared geometry changes this digest.
  const library = (): ErModel => ({
    entities: [
      { id: 'reader', name: '讀者', attributes: [{ name: '借書證號', key: true }, { name: '電話', multivalued: true }] },
      { id: 'book', name: '書', attributes: [{ name: 'ISBN', key: true }] },
      { id: 'copy', name: '館藏複本', weak: true, attributes: [{ name: '複本序號', key: true }] },
    ],
    relationships: [
      { id: 'has', name: '擁有', a: 'book', b: 'copy', aToB: '1..N', bToA: '1..1', identifying: true },
      { id: 'borrow', name: '借閱', a: 'reader', b: 'copy', aToB: '0..N', bToA: '0..1', attributes: [{ name: '到期日' }] },
    ],
  });
  const company = (): ErModel => ({
    entities: [
      { id: 'emp', name: '員工', attributes: [{ name: '員工編號', key: true }, { name: 'name' }, { name: 'OrderLineItemDetail' }] },
      { id: 'dept', name: '部門', attributes: [{ name: '部門代碼', key: true }] },
      { id: 'proj', name: 'Project', attributes: [{ name: 'code', key: true }] },
      { id: 'site', name: '辦公地點', attributes: [] },
    ],
    relationships: [
      { id: 'in', name: '隸屬', a: 'emp', b: 'dept', aToB: '1..1', bToA: '1..N' },
      { id: 'heads', name: '管理', a: 'dept', b: 'emp', aToB: '0..1', bToA: '1..1' },
      { id: 'works', name: '參與', a: 'emp', b: 'proj', aToB: '0..N', bToA: '1..N', attributes: [{ name: '時數' }] },
      { id: 'boss', name: '督導', a: 'emp', b: 'emp', aToB: '0..N', bToA: '0..1' },
      { id: 'mentor', name: '指導', a: 'emp', b: 'emp', aToB: '0..N', bToA: '0..1' },
      { id: 'at', name: '位於', a: 'dept', b: 'site', aToB: '1..1', bToA: '0..N' },
    ],
  });
  const fixtures = (): [ErModel, Record<string, readonly [number, number]>?][] => [
    [library()], [library(), { reader: [0, 1], book: [1, 0], copy: [1, 1] }], [company()], [company(), { site: [2, 2], proj: [0, 2] }],
    [{ entities: [{ id: 'only', name: '單一', attributes: [] }], relationships: [] }],
  ];
  it('lays out the same ER models to the same numbers as before', () => {
    const serial = JSON.stringify(fixtures().map(([m, at]) => { const l = layoutDiagram(m, at); return { ...l, boxes: [...l.boxes.entries()] }; }));
    expect(createHash('sha256').update(serial).digest('hex')).toBe('3779bba80b376a5ec1b60e4ae77c2d314e4136fdd2cabc684d110e4b15095b64');
  });
});
