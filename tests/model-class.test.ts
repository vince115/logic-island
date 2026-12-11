import { describe, expect, it } from 'vitest';
import { assertionMessage, distractors, effectiveChecks, fromReference, memberDistractors } from '@/lib/model/assert';
import { classes, member, memberBank, type ClassLink } from '@/lib/model/build';
import { checkList, checkModel, itemLabel } from '@/lib/model/check';
import { CLASS_RULES, memberText, sameMember } from '@/lib/model/class';
import { layoutClass, type ClassBoxLayout, type ClassLayout } from '@/lib/model/class-layout';
import { DEFAULT_MULTIPLICITIES, multiplicityWords, parseMultiplicity, sameMultiplicity } from '@/lib/model/multiplicity';
import { CLASS_PROFILE, PROFILES } from '@/lib/model/profiles';
import { alwaysRules, optionalRules, ruleDef, ruleFailures, ruleLabel } from '@/lib/model/rules';
import { describeModel } from '@/lib/model/text';
import { MODEL_LIMITS, type ModelAssertion, type ModelDiagram, type ModelExercise } from '@/lib/model/types';
import { exampleViolations, modelContentProblems } from '@/lib/model/validate';
import { CLASS_BANK, CLASS_LINKS, CLASS_NODES, classContent, classExample, classExercise, domain, enrolment, swap } from './support/class-fixture';

/*
 * MD3 (docs/curriculum/SA0_MODEL_DIAGRAM_CAPABILITY.md §5.2, §5.6.1, §7, "MD3 實作紀錄"): class diagrams. Multiplicities
 * compared as ranges, each rule holding and not holding (message and scope), assertions on members and multiplicities,
 * fromReference with members and the member bank's distractors, the validator, the text version and the class grid
 * (no box overlaps another, no line crosses a box). The editor and the drawing are tests/model-class-dom.test.tsx; the
 * pairing with program-code is tests/model-class-capability.test.tsx.
 */

const messages = (d: ModelDiagram, id: string) => ruleFailures(d, [id]).map(f => f.message);
type Bare = ModelAssertion extends infer A ? A extends ModelAssertion ? Omit<A, 'id' | 'label'> : never : never;
const ask = (a: Bare, d: ModelDiagram = enrolment()) => assertionMessage({ id: 'T', label: 't', ...a } as ModelAssertion, d);
const plain = (links: ClassLink[], nodes: [string, string, string[]?][] = [['class', '甲'], ['class', '乙'], ['interface', '介'], ['abstract', '抽'], ['interface', '面'], ['enumeration', '列']]) => classes({ nodes, links });

describe('multiplicities', () => {
  it('reads 1, 0..1, *, 1..*, n, n..m and n..* as ranges, full-width and spaced text too, and nothing else', () => {
    expect(['1', '0..1', '*', '0..*', '1..*', '5', '2..4', '3..*'].map(parseMultiplicity)).toEqual([{ lower: 1, upper: 1 }, { lower: 0, upper: 1 }, { lower: 0, upper: Infinity },
      { lower: 0, upper: Infinity }, { lower: 1, upper: Infinity }, { lower: 5, upper: 5 }, { lower: 2, upper: 4 }, { lower: 3, upper: Infinity }]);
    expect(parseMultiplicity('１..＊')).toEqual({ lower: 1, upper: Infinity });
    expect(parseMultiplicity(' 0 .. 1 ')).toEqual({ lower: 0, upper: 1 });
    // A range the wrong way round is read (class.multiplicity reports it).
    expect(parseMultiplicity('5..2')).toEqual({ lower: 5, upper: 2 });
    for (const bad of ['', 'n', '1-3', '1...*', '*..1', '-1', '1,2', '0..', '..1', 'many', '1.5']) expect(parseMultiplicity(bad), bad).toBeUndefined();
  });
  it('compares by what they mean: * is 0..*, and 1 is not 0..1', () => {
    expect([sameMultiplicity('*', '0..*'), sameMultiplicity('1', '1..1'), sameMultiplicity('１', '1')]).toEqual([true, true, true]);
    expect([sameMultiplicity('1', '0..1'), sameMultiplicity('1..*', '*'), sameMultiplicity(undefined, '1')]).toEqual([false, false, false]);
    expect(sameMultiplicity(undefined, '')).toBe(true);
  });
  it('says them in words', () => {
    expect(['1', '0..1', '*', '0..*', '1..*', '3..*', '2..4', '5'].map(multiplicityWords)).toEqual(['1 個', '0 或 1 個', '0 到多個', '0 到多個', '1 到多個', '至少 3 個', '2 到 4 個', '5 個']);
    for (const t of DEFAULT_MULTIPLICITIES) expect(parseMultiplicity(t), t).toBeDefined();
  });
});

describe('members, as a lesson writes them', () => {
  it('reads a visibility, a name, parameters, a type and {abstract}; an enumeration holds plain values', () => {
    expect(member('-學號：String')).toEqual({ kind: 'attribute', name: '學號', type: 'String', visibility: '-' });
    expect(member('+ 選課(課程) : boolean')).toEqual({ kind: 'operation', name: '選課', params: '課程', type: 'boolean', visibility: '+' });
    expect(member('#計算() {abstract}')).toEqual({ kind: 'operation', name: '計算', params: '', abstract: true, visibility: '#' });
    expect(member('名稱')).toEqual({ kind: 'attribute', name: '名稱' });
    expect(member('-1 樓', true)).toEqual({ kind: 'literal', name: '-1 樓' });
    expect(() => member('(無名)')).toThrow('not a member: (無名)');
    expect(memberBank(['+選課(課程)：boolean'], ['開放'])).toEqual([{ kind: 'operation', name: '選課', params: '課程', type: 'boolean' }, { kind: 'literal', name: '開放' }]);
  });
  it('compares members by kind, name and parameters (two operations may share a name)', () => {
    expect(sameMember(member('-學號：String'), member('+ 學號'))).toBe(true);
    expect(sameMember(member('列印()'), member('列印(份數)'))).toBe(false);
    expect(sameMember(member('名稱'), member('名稱()'))).toBe(false);
    expect([member('+選課(課程)：boolean'), member('名稱')].map(memberText)).toEqual(['選課(課程)：boolean', '名稱']);
  });
});

describe('the class notation\'s rules', () => {
  it('holds every rule on the reference and the domain model; lists five standard rules and one optional lesson rule', () => {
    expect(ruleFailures(enrolment(), CLASS_PROFILE.rules)).toEqual([]);
    expect(ruleFailures(domain(), CLASS_PROFILE.rules)).toEqual([]);
    expect(alwaysRules('class')).toEqual(['model.ends', 'model.duplicate', 'model.duplicate-edge', 'class.generalization-cycle', 'class.generalization-kinds', 'class.composite-end', 'class.multiplicity', 'class.abstract-operation']);
    // MD4 adds class.message-operation, which reads a sequence diagram beside (tests/model-sequence.test.ts).
    expect(optionalRules('class')).toEqual(['class.multiplicity-written', 'class.message-operation']);
    for (const [id, def] of Object.entries(CLASS_RULES)) {
      expect(def.scope, id).toBe(id === 'class.multiplicity-written' ? 'lesson' : 'standard');
      expect(!!def.note, id).toBe(def.scope === 'lesson');
    }
    expect(ruleLabel('class', 'class.multiplicity-written')).toBe('本課的規則：每條關聯、聚合與組合的兩端都寫出多重性');
    expect(ruleLabel('class', 'class.composite-end')).toContain('UML 的規定');
    expect(ruleDef('class.multiplicity-written')!.note).toContain('UML 允許');
  });
  it('model.ends: enumerations take associations and dependencies only; four kinds may join an element to itself', () => {
    expect(messages(plain([['association', '甲', '列'], ['association', '列', '甲'], ['navigable', '甲', '列'], ['dependency', '介', '列']]), 'model.ends')).toEqual([]);
    expect(messages(plain([['generalization', '列', '甲']]), 'model.ends')).toEqual(['繼承只能連接類別、抽象類別與介面：「列」是列舉、「甲」是類別。']);
    expect(messages(plain([['composition', '甲', '列']]), 'model.ends')).toEqual(['組合只能連接類別、抽象類別與介面：「甲」是類別、「列」是列舉。']);
    expect(messages(plain([['navigable', '列', '甲']]), 'model.ends')).toHaveLength(1);
    expect(messages(plain([['association', '甲', '甲'], ['navigable', '甲', '甲'], ['aggregation', '甲', '甲'], ['composition', '甲', '甲']]), 'model.ends')).toEqual([]);
    for (const kind of ['generalization', 'realization', 'dependency']) expect(messages(plain([[kind, '甲', '甲']]), 'model.ends'), kind).toEqual([`「甲」不能和自己有${CLASS_PROFILE.edges[kind].label}。`]);
  });
  it('model.duplicate-edge: an association is the same either way round; two with different names are two', () => {
    expect(messages(plain([['association', '甲', '乙'], ['association', '乙', '甲']]), 'model.duplicate-edge')).toHaveLength(1);
    expect(messages(plain([['association', '甲', '乙', undefined, '擁有'], ['association', '甲', '乙', undefined, '租用']]), 'model.duplicate-edge')).toEqual([]);
    expect(messages(plain([['navigable', '甲', '乙'], ['navigable', '乙', '甲'], ['composition', '甲', '乙'], ['dependency', '甲', '乙']]), 'model.duplicate-edge')).toEqual([]);
  });
  it('class.generalization-cycle: a class is never its own kind, said along the cycle', () => {
    const d = plain([['generalization', '甲', '乙'], ['generalization', '乙', '抽'], ['generalization', '抽', '甲']]);
    expect(messages(d, 'class.generalization-cycle')).toEqual(['繼承形成循環：「甲」 → 「乙」 → 「抽」 → 「甲」。一個類別不能直接或間接是自己的一種。']);
    expect(ruleFailures(d, ['class.generalization-cycle'])[0].elements).toEqual(['n1', 'n2', 'n4']);
    // Two ways up to one parent are not a cycle.
    expect(messages(plain([['generalization', '甲', '抽'], ['generalization', '乙', '抽']]), 'class.generalization-cycle')).toEqual([]);
  });
  it('class.generalization-kinds: classes inherit classes, interfaces inherit interfaces, and a class realizes an interface', () => {
    expect(messages(plain([['generalization', '甲', '乙'], ['generalization', '甲', '抽'], ['generalization', '抽', '乙'], ['generalization', '介', '面'], ['realization', '甲', '介'], ['realization', '抽', '面']]), 'class.generalization-kinds')).toEqual([]);
    expect(messages(plain([['generalization', '甲', '介'], ['generalization', '介', '甲'], ['realization', '甲', '抽'], ['realization', '介', '面'], ['realization', '介', '抽']]), 'class.generalization-kinds')).toEqual([
      '類別「甲」繼承介面「介」：類別到介面用實作，不用繼承。', '介面「介」繼承類別「甲」：介面只能繼承介面。', '類別「甲」實作抽象類別「抽」：實作的對象是介面，類別到類別用繼承。',
      '介面「介」實作介面「面」：介面到介面用繼承，不用實作。', '介面「介」實作抽象類別「抽」：介面不能實作類別。']);
  });
  it('class.composite-end: a part belongs to one whole; aggregation has no such limit', () => {
    expect(messages(swap(CLASS_LINKS[4], ['composition', '課程', '章節', ['*', '1..*']]), 'class.composite-end')).toEqual(['「課程」與「章節」是組合，但整體「課程」那一端寫成「*」：一個部分同時只能屬於一個整體（1 或 0..1）。']);
    for (const whole of ['2', '0..2', '1..*', '0..*']) expect(messages(plain([['composition', '甲', '乙', [whole, '1']]]), 'class.composite-end'), whole).toHaveLength(1);
    for (const whole of ['1', '0..1']) expect(messages(plain([['composition', '甲', '乙', [whole, '*']]]), 'class.composite-end'), whole).toEqual([]);
    expect(messages(plain([['composition', '甲', '乙']]), 'class.composite-end')).toEqual([]);
    expect(messages(plain([['aggregation', '甲', '乙', ['*', '1..*']]]), 'class.composite-end')).toEqual([]);
  });
  it('class.multiplicity: written as a range, with its lower bound not above its upper one', () => {
    expect(messages(plain([['association', '甲', '乙', ['5..2', 'many']]]), 'class.multiplicity')).toEqual(['「甲」與「乙」的關聯：「甲」那一端的多重性「5..2」的下限 5 大於上限 2。',
      '「甲」與「乙」的關聯：「乙」那一端的多重性「many」寫法不對，要寫成 1、0..1、*、1..*、n 或 n..m。']);
    expect(messages(plain([['association', '甲', '乙', ['1', '0..*']], ['composition', '甲', '乙', ['1', '1..4']]]), 'class.multiplicity')).toEqual([]);
  });
  it('class.abstract-operation: only abstract classes and interfaces leave an operation without a body', () => {
    const nodes = (kind: string): [string, string, string[]][] => [[kind, '甲', ['+計算() {abstract}', '+列印()']]];
    expect(messages(plain([], nodes('class')), 'class.abstract-operation')).toEqual(['類別「甲」有抽象操作「計算()」，但它不是抽象類別或介面：抽象操作沒有內容，有抽象操作的類別不能直接建立物件。']);
    expect(messages(plain([], nodes('abstract')), 'class.abstract-operation')).toEqual([]);
    expect(messages(plain([], nodes('interface')), 'class.abstract-operation')).toEqual([]);
  });
  it('class.multiplicity-written (optional, the lesson\'s rule): both ends of every association, aggregation and composition', () => {
    const d = plain([['association', '甲', '乙'], ['composition', '抽', '甲', ['1', '']], ['generalization', '甲', '抽'], ['dependency', '甲', '列']]);
    expect(messages(d, 'class.multiplicity-written')).toEqual(['「甲」與「乙」的關聯沒有寫出「甲」與「乙」那一端的多重性（本課的規則：每條關聯、聚合與組合的兩端都寫出多重性）。',
      '「抽」與「甲」的組合沒有寫出「甲」那一端的多重性（本課的規則：每條關聯、聚合與組合的兩端都寫出多重性）。']);
  });
});

describe('assertions on members and multiplicities', () => {
  it('member: the class, the member, its place and its visibility', () => {
    expect(ask({ check: 'member', of: '學生', member: 'attribute', name: '學號' })).toBeUndefined();
    expect(ask({ check: 'member', of: '學生', member: 'operation', name: '選課', params: '課程', visibility: '+' })).toBeUndefined();
    expect(ask({ check: 'member', of: '館員', member: 'attribute', name: '學號' })).toBe('要先畫出「館員」，才能檢查它的屬性。');
    expect(ask({ check: 'member', of: '教師', member: 'attribute', name: '學號' })).toBe('屬性「學號」不應該放在「學生」裡。');
    expect(ask({ check: 'member', of: '教師', member: 'attribute', name: '辦公室' })).toBe('還沒有把屬性「辦公室」放進類別裡。');
    expect(ask({ check: 'member', of: '學生', member: 'operation', name: '選課', params: '' })).toBe('還沒有把操作「選課()」放進類別裡。');
    expect(ask({ check: 'member', of: '學生', member: 'attribute', name: '學號', visibility: '#' })).toBe('「學生」的屬性「學號」可見性不對（你選的是私有）。');
    const bare = enrolment(CLASS_LINKS, CLASS_NODES.map(([k, n, m]) => [k, n, m?.map(t => t.replace(/^[-+]/, ''))]));
    expect(ask({ check: 'member', of: '學生', member: 'attribute', name: '學號', visibility: '-' }, bare)).toBe('「學生」的屬性「學號」還沒有寫出可見性。');
  });
  it('no-member: in a class, or in any', () => {
    expect(ask({ check: 'no-member', of: '教師', member: 'attribute', name: '學號' })).toBeUndefined();
    expect(ask({ check: 'no-member', of: '學生', member: 'attribute', name: '學號' })).toBe('「學生」不應該有屬性「學號」。');
    expect(ask({ check: 'no-member', member: 'attribute', name: '學號' })).toBe('「學生」不應該有屬性「學號」。');
  });
  it('count of members: in a class or in the diagram, of a kind or all; a class not drawn is another check\'s failure', () => {
    expect(ask({ check: 'count', of: 'member', in: '課程', min: 3, max: 3 })).toBeUndefined();
    expect(ask({ check: 'count', of: 'member', in: '課程', kind: 'attribute', max: 1 })).toContain('「課程」的屬性有 2 個');
    expect(ask({ check: 'count', of: 'member', kind: 'literal', min: 4 })).toContain('值有 3 個');
    expect(ask({ check: 'count', of: 'member', in: '館員', min: 1 })).toBeUndefined();
  });
  it('edge with ends: by the assertion\'s own two names, however the association was drawn, and * as 0..*', () => {
    const reversed = swap(CLASS_LINKS[3], ['association', '課程', '教師', ['1..*', '1'], '開設']);
    for (const d of [enrolment(), reversed]) {
      expect(ask({ check: 'edge', kind: 'association', from: '教師', to: '課程', ends: { from: '1', to: '1..*' } }, d)).toBeUndefined();
      expect(ask({ check: 'edge', kind: 'association', from: '課程', to: '教師', ends: { from: '1..*', to: '1' } }, d)).toBeUndefined();
    }
    expect(ask({ check: 'edge', kind: 'association', from: '學生', to: '課程', ends: { from: '*', to: '*' } })).toBeUndefined();
    // What is wrong is said about the learner's own diagram: which end, what it says, what it means. Never the answer.
    expect(ask({ check: 'edge', kind: 'association', from: '教師', to: '課程', ends: { to: '0..1' } })).toBe('「教師」與「課程」的關聯，「課程」那一端的多重性不對（你寫的是 1..*）：它說的是每個「教師」對應幾個「課程」。');
    expect(ask({ check: 'edge', kind: 'association', from: '教師', to: '課程', ends: { from: '1' } }, swap(CLASS_LINKS[3], ['association', '教師', '課程', undefined, '開設'])))
      .toBe('「教師」與「課程」的關聯，「教師」那一端還沒有寫出多重性：它說的是每個「課程」對應幾個「教師」。');
    // Without `ends` the multiplicities do not matter; a label that does not match is said first.
    expect(ask({ check: 'edge', kind: 'association', from: '教師', to: '課程' })).toBeUndefined();
    expect(ask({ check: 'edge', kind: 'association', from: '教師', to: '課程', edgeLabel: '選修', ends: { from: '9' } })).toContain('名稱');
  });
  it('edge with ends on an element joined to itself reads either way round', () => {
    expect(ask({ check: 'edge', kind: 'navigable', from: '課程', to: '課程', ends: { from: '0..*', to: '0..*' } }, domain())).toBeUndefined();
    const boss = classes({ nodes: [['class', '員工']], links: [['association', '員工', '員工', ['0..1', '*'], '主管']] });
    expect(ask({ check: 'edge', kind: 'association', from: '員工', to: '員工', ends: { from: '*', to: '0..1' } }, boss)).toBeUndefined();
    expect(ask({ check: 'edge', kind: 'association', from: '員工', to: '員工', ends: { from: '1', to: '*' } }, boss)).toBe('「員工」與自己的關聯，兩端的多重性不對。');
  });
});

describe('fromReference and the distractors of a class exercise', () => {
  it('asks for every element, relationship (with its name and multiplicities) and member, and the exact number of each', () => {
    const checks = fromReference(enrolment());
    expect(checks.find(c => c.id === 'ref:edge:association:學生>課程:選修')).toMatchObject({ check: 'edge', kind: 'association', from: '學生', to: '課程', edgeLabel: '選修', ends: { from: '0..*', to: '0..*' } });
    expect(checks.find(c => c.id === 'ref:edge:composition:課程>章節')).toMatchObject({ ends: { from: '1', to: '1..*' } });
    expect(checks.find(c => c.id === 'ref:edge:generalization:學生>使用者')).not.toHaveProperty('ends');
    expect(checks.filter(c => c.id.startsWith('ref:member:')).map(c => c.id)).toHaveLength(CLASS_NODES.flatMap(([, , m]) => m ?? []).length);
    expect(checks.find(c => c.id === 'ref:member:學生.選課(課程)')).toMatchObject({ check: 'member', of: '學生', member: 'operation', name: '選課', params: '課程', visibility: '+' });
    expect(checks.find(c => c.id === 'ref:members:課程')).toMatchObject({ check: 'count', of: 'member', in: '課程', min: 3, max: 3 });
    // A domain model without members asks nothing about members.
    expect(fromReference(domain()).some(c => c.id.startsWith('ref:member'))).toBe(false);
    // No other notation gains a check.
    expect(checks.every(c => !!c.label)).toBe(true);
  });
  it('makes a bank member that no correct diagram uses a distractor, said without naming it before the check', () => {
    const e = classExercise();
    expect(distractors(e).map(t => t.name)).toEqual(['按鈕']);
    expect(memberDistractors(e).map(memberText)).toEqual(['畫面背景：String']);
    expect(effectiveChecks(e).find(c => c.id === 'distractor:member:畫面背景')).toMatchObject({ check: 'no-member', member: 'attribute', name: '畫面背景' });
    expect(checkList(e).at(-1)).toEqual({ id: 'distractors', label: '詞庫與成員庫中不需要的詞與成員沒有畫進圖裡' });
    expect(checkList(e).some(x => x.label.includes('畫面背景') || x.label.includes('按鈕'))).toBe(false);
    const withIt = enrolment(CLASS_LINKS, CLASS_NODES.map(([k, n, m]) => [k, n, n === '章節' ? [...m!, '-畫面背景：String'] : m]));
    const r = checkModel(e, withIt);
    expect(r.results.filter(x => !x.ok).map(x => x.id)).toEqual(['reference', 'distractors']);
    expect(r.failures.map(f => f.message)).toEqual(expect.arrayContaining(['「章節」不應該有屬性「畫面背景」。']));
    // Without a bank of its own (or without spare members) the label is the one every other exercise has.
    expect(checkList(classExercise({ members: CLASS_BANK.filter(m => m.name !== '畫面背景') })).at(-1)!.label).toBe('詞庫中不需要的詞沒有畫進圖裡');
  });
  it('accepts an association drawn the other way round with its multiplicities, and rejects each typical mistake on the rule it names', () => {
    const e = classExercise();
    expect(checkModel(e, e.solution)).toMatchObject({ ok: true, failures: [] });
    expect(checkModel(e, swap(CLASS_LINKS[3], ['association', '課程', '教師', ['1..*', '1'], '開設'])).ok).toBe(true);
    expect(checkModel(e, swap(CLASS_LINKS[2], ['association', '學生', '課程', ['*', '0..*'], '選修'])).ok).toBe(true);
    for (const m of e.mistakes) expect(checkModel(e, m.diagram).failures.map(f => f.rule), m.why).toContain(m.rule);
    expect(itemLabel(e, 'class.composite-end')).toContain('組合的整體那一端');
    expect(checkList(e).find(x => x.id === 'reference')!.label).toContain('種類、成員與可見性、方向、多重性與名稱');
  });
});

describe('the validator on class diagrams', () => {
  const problems = (over: Partial<ModelExercise>) => modelContentProblems(classContent({ exercises: [classExercise(over)] }));
  const example = (d: ModelDiagram, over = {}) => modelContentProblems(classContent({ diagrams: [classExample({ diagram: d, ...over })], exercises: [] }));
  it('accepts the fixture', () => { expect(modelContentProblems(classContent())).toEqual([]); expect(example(domain())).toEqual([]); });
  it('keeps members to the kinds an element holds, once each, ten at most, with only the parts their kind has', () => {
    const with1 = (kind: string, members: unknown[]) => example({ notation: 'class', nodes: [{ id: 'n1', kind, name: '甲', members: members as never }], edges: [] });
    expect(with1('class', [{ kind: 'literal', name: '開' }])).toEqual(['diagram class-example: n1: a class has no literal']);
    expect(with1('enumeration', [{ kind: 'attribute', name: '開' }])).toEqual(['diagram class-example: n1: a enumeration has no attribute']);
    expect(with1('class', [member('名稱'), member('-名稱：String')])).toEqual(['diagram class-example: n1 has 名稱 twice']);
    expect(with1('class', Array.from({ length: MODEL_LIMITS.members + 1 }, (_, i) => member(`欄位${i}`)))).toEqual(['diagram class-example: n1 has more than 10 members']);
    expect(with1('class', [{ kind: 'attribute', name: ' ' }])).toEqual([`diagram class-example: n1: a member needs a name of 1–${MODEL_LIMITS.name} characters`]);
    expect(with1('class', [{ kind: 'attribute', name: '名稱', params: '' }])).toEqual(['diagram class-example: n1: the member 名稱 is not an operation, so it has no parameters and is not abstract']);
    expect(with1('class', [{ kind: 'attribute', name: '名稱', type: 'x'.repeat(25) }])).toEqual(['diagram class-example: n1: the member 名稱 needs a type and parameters of at most 24 characters']);
    expect(with1('enumeration', [{ kind: 'literal', name: '開', visibility: '+' }])).toEqual(['diagram class-example: n1: 開 has a visibility it cannot have']);
    expect(with1('class', [{ kind: 'attribute', name: '名稱', visibility: '?' }])).toEqual(['diagram class-example: n1: 名稱 has a visibility it cannot have']);
    // Only class diagrams have members and multiplicities.
    expect(example({ notation: 'use-case', nodes: [{ id: 'n1', kind: 'actor', name: '甲', members: [member('名稱')] }], edges: [] })).toContain('diagram class-example: n1: a actor of the use-case notation has no members');
  });
  it('keeps multiplicities to the relationships that carry them', () => {
    const d = plain([['generalization', '甲', '乙', ['1', '1']]]);
    expect(example(d)).toContain('diagram class-example: e1: generalization carries no multiplicities');
    expect(example({ ...d, edges: [{ ...d.edges[0], kind: 'association', ends: { from: ' ' } }] })).toEqual(['diagram class-example: e1 needs multiplicities of 1–9 characters']);
  });
  it('lets a class example give cells, four columns at most, one box each', () => {
    expect(example(enrolment(), { at: { n1: [0, 0], n2: [3, 1] } })).toEqual([]);
    expect(example(enrolment(), { at: { n1: [4, 0] } })).toEqual(['diagram class-example: at gives n1 a cell that is not a grid cell']);
    expect(example(enrolment(), { at: { n1: [0, 0], n2: [0, 0] } })).toEqual(['diagram class-example: at puts two elements in the same cell']);
  });
  it('shows an example that breaks a rule on purpose, with what the engine finds', () => {
    const wrong = classExample({ diagram: swap(CLASS_LINKS[4], ['composition', '課程', '章節', ['*', '1..*']]), shows: ['class.composite-end'] });
    expect(modelContentProblems(classContent({ diagrams: [wrong], exercises: [] }))).toEqual([]);
    expect(exampleViolations(wrong).map(f => f.rule)).toEqual(['class.composite-end']);
    expect(modelContentProblems(classContent({ diagrams: [{ ...wrong, shows: undefined }], exercises: [] }))).toEqual(['diagram class-example: breaks class.composite-end, which it does not say it shows']);
  });
  it('draws an exercise\'s members from its member bank, written the same way', () => {
    const where = ['the reference', 'mistake 1', 'mistake 2', 'mistake 3', 'mistake 4', 'mistake 5'];
    expect(problems({ members: CLASS_BANK.filter(m => m.name !== '學號') })).toEqual(where.map(w => `exercise class-exercise: ${w}: the member 學號 is not in the member bank`));
    expect(problems({ members: CLASS_BANK.map(m => m.name === '學號' ? { ...m, type: 'int' } : m) })).toEqual(where.map(w => `exercise class-exercise: ${w}: the member 學號 is not written as in the member bank`));
    expect(problems({ members: [...CLASS_BANK, member('學號')] })).toEqual(['exercise class-exercise: member bank: 學號 twice']);
    expect(problems({ members: [...CLASS_BANK, { kind: 'field' as never, name: '欄' }] })).toContain('exercise class-exercise: member bank: 欄 is a field, which no element of the notation holds');
  });
  it('offers multiplicities that can be read, and every diagram uses only those', () => {
    expect(problems({ multiplicities: ['1'] })).toContain('exercise class-exercise: needs 2–10 distinct multiplicities');
    expect(problems({ multiplicities: ['1', '1..*', '0..*', '*', 'many'] })).toContain('exercise class-exercise: offers the multiplicity many, which is not 1, 0..1, *, 1..*, n or n..m');
    expect(problems({ multiplicities: ['1', '0..*', '1..*'] })).toEqual(['exercise class-exercise: mistake 2: the multiplicity * is not one of those the editor offers']);
  });
  it('checks the new assertions: terms, members of the bank, visibilities, and ends where there are some', () => {
    const check = (a: Bare) => problems({ checks: [{ id: 'q', label: 'q', ...a } as ModelAssertion] });
    expect(check({ check: 'member', of: '館員', member: 'attribute', name: '學號' })).toContain('exercise class-exercise: check q names 館員, which is not a term');
    expect(check({ check: 'member', of: '學生', member: 'attribute', name: '身高' })).toContain('exercise class-exercise: check q names the member 身高, which is not in the member bank');
    expect(check({ check: 'no-member', member: 'field' as never, name: '身高' })).toContain('exercise class-exercise: check q: the class notation has no field');
    expect(check({ check: 'member', of: '學生', member: 'attribute', name: '學號', visibility: '?' as never })).toContain('exercise class-exercise: check q: ? is not a visibility');
    expect(check({ check: 'count', of: 'node', in: '學生', min: 1 })).toContain('exercise class-exercise: check q: only members are counted in a class');
    expect(check({ check: 'count', of: 'member', in: '館員', min: 1 })).toContain('exercise class-exercise: check q names 館員, which is not a term');
    expect(check({ check: 'edge', kind: 'generalization', from: '學生', to: '使用者', ends: { from: '1' } })).toContain('exercise class-exercise: check q: ends gives the multiplicities of a relationship that has them');
    expect(check({ check: 'edge', kind: 'composition', from: '課程', to: '章節', ends: {} })).toContain('exercise class-exercise: check q: ends gives the multiplicities of a relationship that has them');
  });
});

describe('the text version of a class diagram', () => {
  it('says each class with its members, and each relationship with what its multiplicities mean', () => {
    expect(describeModel(enrolment())).toEqual([
      '抽象類別「使用者」：屬性 帳號：String（私有）；操作 登入(密碼)：boolean（公開）、通知(訊息)（抽象、公開）。', '類別「學生」：屬性 學號：String（私有）；操作 選課(課程)：boolean（公開）。',
      '類別「教師」：屬性 職稱：String（私有）。', '類別「課程」：屬性 名稱：String（私有）、人數上限：int（私有）；操作 是否額滿()：boolean（公開）。', '類別「章節」：屬性 標題：String（私有）。',
      '介面「可匯出」：操作 匯出()：String（公開）。', '列舉「課程狀態」：值 開放、額滿、關閉。',
      '「學生」繼承「使用者」：「學生」是「使用者」的一種。', '「教師」繼承「使用者」：「教師」是「使用者」的一種。',
      '「學生」與「課程」關聯（選修）：每個「學生」對應 0 到多個「課程」，每個「課程」對應 0 到多個「學生」。', '「教師」與「課程」關聯（開設）：每個「教師」對應 1 到多個「課程」，每個「課程」對應 1 個「教師」。',
      '「課程」由「章節」組成（組合：「課程」是整體，整體不在了「章節」也不在）：每個「課程」對應 1 到多個「章節」，每個「章節」對應 1 個「課程」。', '「課程」實作「可匯出」。', '「課程」相依於「課程狀態」（「課程」用到「課程狀態」）。']);
    expect(describeModel(domain()).slice(-2)).toEqual(['「活動」單向關聯到「場地」（借用）（從「活動」找得到「場地」）：每個「活動」對應 1 個「場地」，每個「場地」對應 0 到多個「活動」。',
      '「課程」單向關聯到自己（先修）（從「課程」找得到「課程」）：一端是 0 到多個，另一端是 0 到多個。']);
  });
});

describe('the class grid', () => {
  const inside = (b: ClassBoxLayout, x: number, y: number) => x > b.x + 0.5 && x < b.x + b.width - 0.5 && y > b.y + 0.5 && y < b.y + b.height - 0.5;
  /** Every box apart from every other, every line outside every box, and all of it inside the drawing. */
  function clean(l: ClassLayout) {
    const boxes = [...l.boxes.values()];
    for (const [i, a] of boxes.entries()) for (const b of boxes.slice(i + 1))
      expect(a.x + a.width < b.x || b.x + b.width < a.x || a.y + a.height < b.y || b.y + b.height < a.y, `${a.id} and ${b.id} overlap`).toBe(true);
    for (const e of l.edges) for (const [i, p] of e.points.entries()) {
      const q = e.points[i + 1];
      if (!q) continue;
      expect(p.x === q.x || p.y === q.y, `${e.edge.id} is straight`).toBe(true);
      for (let t = 0; t <= 40; t++) for (const b of boxes) expect(inside(b, p.x + (q.x - p.x) * t / 40, p.y + (q.y - p.y) * t / 40), `${e.edge.id} crosses ${b.id}`).toBe(false);
    }
    for (const b of boxes) expect(b.x >= 0 && b.y >= 0 && b.x + b.width <= l.width && b.y + b.height <= l.height).toBe(true);
    for (const p of l.edges.flatMap(e => e.points)) expect(p.x >= 0 && p.y >= 0 && p.x <= l.width && p.y <= l.height).toBe(true);
  }
  const boxEdge = (b: ClassBoxLayout, p: { x: number; y: number }) => p.x >= b.x && p.x <= b.x + b.width && p.y >= b.y && p.y <= b.y + b.height && (p.x === b.x || p.x === b.x + b.width || p.y === b.y || p.y === b.y + b.height);

  it('is deterministic, and a copy of the diagram gives the same numbers', () => {
    expect(layoutClass(enrolment())).toEqual(layoutClass(JSON.parse(JSON.stringify(enrolment()))));
  });
  it('keeps boxes apart and lines out of them, each line from the edge of its box to the edge of the other', () => {
    for (const d of [enrolment(), domain()]) {
      const l = layoutClass(d);
      clean(l);
      for (const e of l.edges) { expect(boxEdge(l.boxes.get(e.edge.from)!, e.points[0])).toBe(true); expect(boxEdge(l.boxes.get(e.edge.to)!, e.points.at(-1)!)).toBe(true); }
    }
  });
  it('stays clean on every pair of relationships and on dense diagrams (a pseudo-random sweep, the same every run)', () => {
    let seed = 7;
    const next = (n: number) => { seed = (seed * 48271) % 2147483647; return seed % n; };
    const names = ['甲', '乙', '丙', '丁', '戊', '己', '庚', '辛', '壬'], kinds = Object.keys(CLASS_PROFILE.edges);
    for (let round = 0; round < 60; round++) {
      const some = names.slice(0, 2 + next(8));
      const links = Array.from({ length: 1 + next(12) }, (): ClassLink => [kinds[next(kinds.length)], some[next(some.length)], some[next(some.length)], next(2) ? ['1', '0..*'] : undefined, next(3) ? undefined : '名稱']);
      clean(layoutClass(classes({ nodes: some.map((n): [string, string, string[]?] => ['class', n, next(2) ? ['-甲：String', '+乙()'] : undefined]), links })));
    }
  });
  it('puts parents above what inherits them, elements outside the hierarchy in its last rows, and follows an example\'s cells', () => {
    const l = layoutClass(enrolment()), y = (id: string) => l.boxes.get(id)!.y;
    for (const child of ['n2', 'n3']) expect(y(child)).toBeGreaterThan(y('n1'));
    expect(y('n4')).toBeGreaterThan(y('n6'));
    expect(y('n5')).toBeGreaterThan(y('n1'));
    // A loop of inheritance (a typical mistake) still gets a place.
    clean(layoutClass(plain([['generalization', '甲', '乙'], ['generalization', '乙', '甲']])));
    const at = layoutClass(domain(), { dn1: [2, 5], dn2: [0, 9] }).boxes;
    expect(at.get('dn1')!.x).toBeGreaterThan(at.get('dn2')!.x);
    expect(at.get('dn1')!.y).toBeLessThan(at.get('dn2')!.y);
  });
  it('writes members in their compartments only when the diagram shows members, and multiplicities and names beside the lines', () => {
    const l = layoutClass(enrolment());
    expect(l.boxes.get('n2')!.sections.map(s => s.members.map(m => m.name))).toEqual([['學號'], ['選課']]);
    expect(l.boxes.get('n7')!.sections.map(s => s.members.map(m => m.name))).toEqual([['開放', '額滿', '關閉']]);
    expect([l.boxes.get('n1')!.stereotype, l.boxes.get('n6')!.stereotype, l.boxes.get('n7')!.stereotype, l.boxes.get('n2')!.stereotype]).toEqual(['{abstract}', '«interface»', '«enumeration»', undefined]);
    expect(l.edges.find(e => e.edge.id === 'e4')).toMatchObject({ ends: [{ text: '1' }, { text: '1..*' }], label: { text: '開設' } });
    expect(l.edges.find(e => e.edge.id === 'e1')!.ends).toEqual([]);
    for (const b of layoutClass(domain()).boxes.values()) expect(b.sections).toEqual([]);
    expect(layoutClass({ notation: 'class', nodes: [], edges: [] })).toMatchObject({ edges: [] });
  });
});

describe('the other notations', () => {
  it('have no members, no multiplicities and no self-relationship, and keep their own layouts', () => {
    for (const n of ['use-case', 'bpmn', 'dfd'] as const) {
      const p = PROFILES[n];
      expect(p.members, n).toBeUndefined();
      for (const [kind, e] of Object.entries(p.edges)) expect([e.multiplicity, e.self, e.roles, e.labelOptional], `${n} ${kind}`).toEqual([undefined, undefined, undefined, undefined]);
    }
    expect([PROFILES['use-case'].layout, PROFILES.bpmn.layout, PROFILES.dfd.layout, PROFILES.class.layout]).toEqual(['grid', 'layered', 'layered', 'class']);
  });
});
