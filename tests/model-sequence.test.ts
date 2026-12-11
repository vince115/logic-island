import { describe, expect, it } from 'vitest';
import { assertionMessage, effectiveChecks, fromReference } from '@/lib/model/assert';
import { classes, sequence, type Link } from '@/lib/model/build';
import { checkList, checkModel, itemLabel } from '@/lib/model/check';
import { SEQUENCE_PROFILE } from '@/lib/model/profiles';
import { alwaysRules, optionalRules, ruleDef, ruleFailures, ruleLabel } from '@/lib/model/rules';
import { control, exclusive, expand, EXPANSION_LIMIT, fragmentProblems, guardsOf, lifelineText, operationName, sequenceRows, structure } from '@/lib/model/sequence';
import { addMessage, keepMessages, moveMessage } from '@/lib/model/sequence-edit';
import { FIGURE, HEAD, layoutSequence, NAME, TAG_W } from '@/lib/model/sequence-layout';
import { fragmentText, operationsOf } from '@/lib/model/sequence-rules';
import { sequenceLines } from '@/lib/model/sequence-text';
import { describeModel } from '@/lib/model/text';
import { MODEL_LIMITS, type ModelAssertion, type ModelDiagram, type ModelExercise } from '@/lib/model/types';
import { modelContentProblems } from '@/lib/model/validate';
import { besideClasses, borrow, changed, FRAGMENTS, library, LIFELINES, MESSAGES, returning, sequenceContent, sequenceExample, sequenceExercise } from './support/sequence-fixture';

/*
 * MD4 (docs/curriculum/SA0_MODEL_DIAGRAM_CAPABILITY.md §5.2, §5.6.1, §5.6.3, §5.6.4, §7, "MD4 實作紀錄"): sequence
 * diagrams. The structure fragments give the messages, every way control and replies go wrong, scenarios (guards, else,
 * loop counts), the class diagram beside a sequence diagram (unknown and inherited operations), the checks on messages,
 * order and fragments, the validator, the text version, the edits and the time layout. The editor, the drawing and the
 * player are tests/model-sequence-dom.test.tsx.
 */

const messages = (d: ModelDiagram, id: string, ctx = {}) => ruleFailures(d, [id], ctx).map(f => f.message);
type Bare = ModelAssertion extends infer A ? A extends ModelAssertion ? Omit<A, 'id' | 'label'> : never : never;
const ask = (a: Bare, d: ModelDiagram = borrow()) => assertionMessage({ id: 'T', label: 't', ...a } as ModelAssertion, d);
/** A caller 人 and three lifelines 甲, 乙, 丙. */
type Fragments = Parameters<typeof sequence>[0]['fragments'];
const plain = (list: Link[], fragments: Fragments = []) => sequence({ nodes: [['actor', '人'], ['lifeline', '甲'], ['lifeline', '乙'], ['lifeline', '丙']], messages: list, fragments });
const call = (from: string, to: string, label = `${to}做`): Link => ['sync', from, to, label];
const back = (from: string, to: string, label?: string): Link => label ? ['reply', from, to, label] : ['reply', from, to];
/** n messages that keep every rule: a person who sends n messages without waiting. */
const run = (n: number, fragments: Fragments = []) => plain(Array.from({ length: n }, (_, i): Link => ['async', '人', '甲', `m${i + 1}`]), fragments);
const broken = (d: ModelDiagram) => [...new Set(ruleFailures(d, alwaysRules('sequence')).map(f => f.rule))];

describe('the fragments around the messages', () => {
  it('give the messages a structure: parts in order, fragments inside parts', () => {
    expect(structure(borrow())).toMatchObject([{ message: 0 }, { message: 1 }, { message: 2 }, { fragment: { kind: 'alt' }, parts: [[{ message: 3 }, { message: 4 }], [{ message: 5 }]] }, { message: 6 }]);
    expect(structure(returning())).toMatchObject([{ message: 0 }, { fragment: { kind: 'loop' }, parts: [[{ message: 1 }, { fragment: { kind: 'opt' }, parts: [[{ message: 2 }, { message: 3 }]] }]] },
      { fragment: { kind: 'alt' }, parts: [[{ message: 4 }], [{ message: 5 }]] }, { message: 6 }]);
    expect(structure(run(0))).toEqual([]);
    // Two fragments over the same messages: the one added first is the outer one.
    expect(structure(run(2, [['loop', [['x', 1, 2]]], ['opt', [['y', 1, 2]]]]))).toMatchObject([{ fragment: { kind: 'loop' }, parts: [[{ fragment: { kind: 'opt' } }]] }]);
    expect(structure(run(3, [['opt', [['y', 1, 1]]], ['alt', [['x', 1, 1], ['else', 2, 3]]]]))).toMatchObject([{ fragment: { kind: 'alt' }, parts: [[{ fragment: { kind: 'opt' } }], [{ message: 1 }, { message: 2 }]] }]);
  });
  it('are wrong when a part covers no run of messages, parts leave a gap, or two fragments cross', () => {
    const kinds = (d: ModelDiagram) => fragmentProblems(d).map(p => [p.kind, p.fragments.map(f => f.id).join(), p.part]);
    expect(kinds(run(4, [['opt', [['x', 3, 2]]]]))).toEqual([['range', 'f1', 0]]);
    expect(kinds(run(4, [['opt', [['x', 3, 9]]]]))).toEqual([['range', 'f1', 0]]);
    expect(kinds(run(4, [['alt', [['x', 1, 1], ['else', 3, 3]]]]))).toEqual([['gap', 'f1', 1]]);
    expect(kinds(run(4, [['alt', [['x', 1, 2], ['else', 2, 3]]]]))).toEqual([['gap', 'f1', 1]]);
    expect(kinds(run(4, [['opt', [['x', 1, 2]]], ['loop', [['y', 2, 3]]]]))).toEqual([['cross', 'f1,f2', undefined]]);
    // A fragment over the line between two parts of an alt crosses it.
    expect(kinds(run(4, [['alt', [['x', 1, 2], ['else', 3, 4]]], ['loop', [['y', 2, 3]]]]))).toEqual([['cross', 'f1,f2', undefined]]);
    expect(kinds(run(4, [['alt', [['x', 1, 2], ['else', 3, 4]]], ['loop', [['y', 3, 4]]], ['opt', [['z', 4, 4]]]]))).toEqual([]);
    // Fragments that are wrong give no structure; the others still do.
    expect(structure(run(4, [['opt', [['x', 1, 2]]], ['loop', [['y', 2, 3]]], ['opt', [['z', 4, 4]]]]))).toMatchObject([{ message: 0 }, { message: 1 }, { message: 2 }, { fragment: { id: 'f3' } }]);
  });
  it('are walked row by row, crossing ones too, with how deep each row is', () => {
    const rows = (d: ModelDiagram) => sequenceRows(d).map(r => `${' '.repeat(r.depth)}${r.row === 'message' ? r.message + 1 : r.row === 'part' ? `${r.fragment.kind}/${r.part + 1}` : `${r.row === 'start' ? '<' : '>'}${r.fragment.kind}`}`);
    expect(rows(returning())).toEqual(['1', '<loop', ' 2', ' <opt', '  3', '  4', ' >opt', '>loop', '<alt', ' 5', 'alt/2', ' 6', '>alt', '7']);
    expect(rows(run(3, [['opt', [['x', 1, 2]]], ['loop', [['y', 2, 3]]]]))).toEqual(['<opt', ' 1', ' <loop', '  2', ' >opt', ' 3', '>loop']);
  });
  it('tell which messages can never both be sent', () => {
    const apart = exclusive(borrow());
    expect([apart(3, 5), apart(5, 4), apart(3, 4), apart(0, 5), apart(5, 6)]).toEqual([true, true, false, false, false]);
  });
});

describe('control', () => {
  it('starts with the first sender, goes to whoever is called and comes back with the reply', () => {
    const c = control(borrow()), name = (id: string) => borrow().nodes.find(n => n.id === id)!.name;
    expect(c.issues).toEqual([]);
    expect(c.holders.map(name)).toEqual(['櫃台', '庫存', '櫃台', '櫃台', '櫃台', '櫃台', '讀者']);
    expect(c.activations.map(a => [name(a.lifeline), a.from, a.to, a.depth, a.self])).toEqual([['櫃台', 0, 6, 0, false], ['庫存', 1, 2, 0, false], ['櫃台', 5, undefined, 1, true]]);
    expect(broken(borrow())).toEqual([]);
    expect(broken(returning())).toEqual([]);
    expect(control(run(0))).toEqual({ issues: [], activations: [], holders: [] });
  });
  it('seq.control: calls, asynchronous messages and creation come from whoever has it; the message names both', () => {
    expect(messages(plain([call('人', '甲'), call('人', '乙', '檢查庫存()'), back('乙', '人'), back('甲', '人')]), 'seq.control'))
      .toEqual(['第 2 則「檢查庫存()」由「人」送出，但這時控制權在「甲」（本課的規則：訊息由握有控制權的那一方送出）。']);
    expect(messages(plain([call('人', '甲'), ['async', '乙', '丙', '通知()'], back('甲', '人')]), 'seq.control')).toEqual([expect.stringContaining('第 2 則「通知()」由「乙」送出，但這時控制權在「甲」')]);
    expect(messages(plain([call('人', '甲'), ['create', '乙', '丙'], back('甲', '人')]), 'seq.control')).toEqual([expect.stringContaining('第 2 則訊息由「乙」送出')]);
    // An asynchronous message and a creation do not pass control on.
    expect(broken(plain([['async', '人', '甲', 'a()'], ['create', '人', '乙'], call('人', '丙'), back('丙', '人')]))).toEqual([]);
    expect(messages(plain([['async', '人', '甲', 'a()'], call('甲', '乙'), back('乙', '甲')]), 'seq.control')).toHaveLength(1);
    // After the reply it is the caller's again.
    expect(broken(plain([call('人', '甲'), back('甲', '人'), call('人', '乙'), back('乙', '人')]))).toEqual([]);
    expect(messages(plain([call('人', '甲'), back('甲', '人'), call('甲', '乙'), back('乙', '甲')]), 'seq.control')).toEqual([expect.stringContaining('控制權在「人」')]);
  });
  it('seq.reply: no call to answer, the innermost first, from the one called, to the one that called', () => {
    const reply = (...list: Link[]) => messages(plain(list), 'seq.reply');
    expect(reply(back('甲', '人'))).toEqual(['第 1 則回覆沒有可以回覆的呼叫：這時沒有還在等待回覆的同步呼叫。']);
    expect(reply(['async', '人', '甲', 'a()'], back('甲', '人', '好'))).toEqual([expect.stringContaining('第 2 則「好」沒有可以回覆的呼叫')]);
    expect(reply(call('人', '甲'), back('甲', '人'), back('甲', '人'))).toEqual([expect.stringContaining('第 3 則回覆沒有可以回覆的呼叫')]);
    expect(reply(call('人', '甲', '借書()'), call('甲', '乙', '查詢()'), back('甲', '人'))).toEqual(['第 3 則回覆送得太早：更裡面的第 2 則「查詢()」（由「乙」執行）還沒有回覆，要先回覆最內層的呼叫。']);
    expect(reply(call('人', '甲'), call('甲', '乙', '查詢()'), back('甲', '乙', '有'), back('甲', '人'))).toEqual(['第 3 則「有」的方向和呼叫相同：回覆由被呼叫的「乙」送回給「甲」。']);
    expect(reply(call('人', '甲'), call('甲', '乙', '查詢()'), back('乙', '丙', '有'), back('甲', '人'))).toEqual(['第 3 則「有」送給了「丙」，但第 2 則「查詢()」是「甲」呼叫的：回覆要送回給呼叫者。']);
    expect(reply(call('人', '甲'), call('甲', '乙', '查詢()'), back('丙', '甲', '有'), back('乙', '甲'), back('甲', '人'))).toEqual(['第 3 則「有」由「丙」送出，但這時等待回覆的是第 2 則「查詢()」（由「乙」執行）。']);
    // One mistake is said once: what follows it is read as the diagram means it.
    expect(broken(plain([call('人', '甲'), call('甲', '乙'), back('乙', '丙'), back('甲', '人')]))).toEqual(['seq.reply']);
  });
  it('seq.unanswered: every call but one to oneself is answered, said as a rule of the lesson', () => {
    expect(messages(plain([call('人', '甲', '借書()')]), 'seq.unanswered')).toEqual(['第 1 則「借書()」還沒有回覆（本課的規則：每個同步呼叫都畫出回覆）。']);
    expect(messages(plain([call('人', '甲'), call('甲', '乙')]), 'seq.unanswered')).toHaveLength(2);
    expect(broken(plain([call('人', '甲'), call('甲', '甲'), back('甲', '人')]))).toEqual([]);
    expect(broken(plain([call('人', '甲'), call('甲', '甲'), back('甲', '甲'), back('甲', '人')]))).toEqual([]);
    expect(broken(plain([call('人', '甲'), call('甲', '甲'), call('甲', '乙'), back('乙', '甲'), back('甲', '人')]))).toEqual([]);
    expect(broken(plain([call('人', '甲'), call('甲', '甲')]))).toEqual(['seq.unanswered']);
  });
  it('seq.balance: a call and its reply are in the same part, and each part starts where the fragment does', () => {
    const alt = (...parts: [string, number, number][]): Fragments => [['alt', parts]];
    // The common UML drawing: called outside, answered in each part.
    const split = plain([call('人', '甲', '借書()'), back('甲', '人', '成功'), back('甲', '人', '失敗')], alt(['有', 2, 2], ['else', 3, 3]));
    expect(messages(split, 'seq.balance')).toEqual(['第 2 則「成功」回覆的是片段外面的第 1 則「借書()」（本課的規則：呼叫與它的回覆在同一個操作數裡）。', expect.stringContaining('第 3 則「失敗」回覆的是片段外面的')]);
    // SA-2c: the call has replies, so only seq.balance says what is wrong with them (it was also reported as never answered).
    expect(broken(split)).toEqual(['seq.balance']);
    // Called in a part, answered after the fragment.
    const late = plain([call('人', '甲'), call('甲', '乙', '查詢()'), back('乙', '甲'), back('甲', '人')], [['opt', [['x', 2, 2]]]]);
    expect(messages(late, 'seq.balance')).toEqual([expect.stringContaining('第 2 則「查詢()」在 opt 片段的操作數裡，但它的回覆不在同一個操作數裡')]);
    expect(broken(plain([call('人', '甲'), call('甲', '乙'), back('乙', '甲'), call('甲', '丙'), back('丙', '甲'), back('甲', '人')], alt(['x', 2, 3], ['else', 4, 5])))).toEqual([]);
    // A call to oneself at the end of a part needs no reply there either.
    expect(broken(borrow())).toEqual([]);
  });
  it('follows a list of messages that a scenario sends', () => {
    const d = returning(), sent = expand(d, { holds: ['逾期', '有罰款'], times: { 每一本書: 2 } });
    const c = control(d, sent.map(message => ({ message })));
    expect(c.holders).toHaveLength(sent.length);
    expect(c.issues).toEqual([]);
  });
});

describe('the other rules', () => {
  it('say whose rule each one is, and a lesson rule says so in its label, its note and every message', () => {
    expect(alwaysRules('sequence')).toEqual(['model.ends', 'model.duplicate', 'seq.control', 'seq.reply', 'seq.unanswered', 'seq.create', 'seq.operands', 'seq.alt', 'seq.nesting', 'seq.balance']);
    expect(optionalRules('sequence')).toEqual(['seq.unknown-type', 'seq.unknown-operation']);
    expect(optionalRules('class')).toContain('class.message-operation');
    const lesson = alwaysRules('sequence').filter(id => ruleDef(id)?.scope === 'lesson');
    expect(lesson).toEqual(['seq.control', 'seq.unanswered', 'seq.alt', 'seq.balance']);
    for (const id of lesson) { expect(ruleLabel('sequence', id)).toMatch(/^本課的規則：/); expect(ruleDef(id)!.note).toContain('本課'); }
    expect(ruleLabel('sequence', 'seq.reply')).toBe('UML 的規定：回覆由被呼叫的生命線送回給呼叫它的那一方，先回覆最內層的呼叫');
    const bad = plain([call('人', '甲'), call('乙', '丙'), back('丙', '乙'), back('甲', '人'), call('人', '甲')], [['alt', [['x', 1, 1]]], ['opt', [['y', 3, 3]]]]);
    for (const f of ruleFailures(bad, lesson)) expect(f.message, f.rule).toContain('本課的規則');
    expect(new Set(ruleFailures(bad, lesson).map(f => f.rule))).toEqual(new Set(lesson));
  });
  it('model.ends: an actor is not called, a lifeline does not reply to nobody, and only a call or its reply goes to oneself', () => {
    expect(messages(plain([call('甲', '人')]), 'model.ends')).toEqual(['同步呼叫只能連接參與者或生命線（送出）與生命線（接收）：「甲」是生命線、「人」是參與者。']);
    expect(messages(plain([['reply', '人', '甲']]), 'model.ends')).toHaveLength(1);
    expect(messages(plain([['async', '甲', '甲', 'a()']]), 'model.ends')).toEqual(['「甲」不能和自己有非同步訊息。']);
    expect(messages(plain([['create', '甲', '甲']]), 'model.ends')).toHaveLength(1);
    expect(messages(plain([call('甲', '甲'), back('甲', '甲'), ['async', '甲', '人', 'a()']]), 'model.ends')).toEqual([]);
    expect(messages({ ...plain([call('人', '甲')]), nodes: [] }, 'model.ends')).toEqual(['有一則同步呼叫的一端不在圖上。']);
  });
  it('seq.create: nothing happens on a lifeline before it is created, and it is created once', () => {
    const make: Link = ['create', '甲', '乙'];
    expect(messages(plain([call('人', '甲'), call('甲', '乙', '開啟()'), back('乙', '甲'), make, back('甲', '人')]), 'seq.create')).toEqual(['第 2 則「開啟()」用到「乙」，但它到第 4 則訊息才建立。', expect.stringContaining('第 3 則回覆用到「乙」')]);
    expect(messages(plain([call('人', '甲'), make, make, back('甲', '人')]), 'seq.create')).toEqual(['「乙」建立了兩次：第 2 則訊息已經建立它了。']);
    expect(messages(plain([call('人', '甲'), make, call('甲', '乙'), back('乙', '甲'), back('甲', '人')]), 'seq.create')).toEqual([]);
    // Two alternatives may each create it, and the one that does not may use an older one.
    expect(messages(plain([call('人', '甲'), make, make, back('甲', '人')], [['alt', [['x', 2, 2], ['else', 3, 3]]]]), 'seq.create')).toEqual([]);
  });
  it('seq.operands: one part in an opt or a loop, each part a run of messages, no else outside an alt', () => {
    const of = (...f: NonNullable<Fragments>) => messages(run(4, f), 'seq.operands');
    expect(of(['opt', [['x', 1, 1], ['y', 2, 2]]])).toEqual(['opt 片段（第 1 到第 2 則）有 2 個操作數：opt 只有一個，有兩種以上的情況要用 alt。']);
    expect(of(['loop', [['else', 1, 2]]])).toEqual([expect.stringContaining('loop 片段（第 1 到第 2 則）的守衛寫成 else')]);
    expect(of(['loop', [['x', 3, 1]]])).toEqual(['loop 片段的第 1 個操作數沒有包住訊息：它的第一則要在最後一則之前（或同一則）。']);
    expect(of(['alt', [['x', 1, 1], ['else', 3, 4]]])).toEqual(['alt 片段（第 1 到第 4 則）的第 2 個操作數沒有緊接在前一個操作數後面。']);
    expect(of(['alt', [['x', 1, 1], ['y', 2, 3], ['else', 4, 4]]], ['opt', [['z', 2, 2]]], ['loop', [['w', 2, 3]]])).toEqual([]);
  });
  it('seq.alt: two parts or more, else last; seq.nesting: fragments do not cross', () => {
    expect(messages(run(2, [['alt', [['x', 1, 2]]]]), 'seq.alt')).toEqual(['alt 片段（第 1 到第 2 則）只有一個操作數，只有一種情況時用 opt（本課的規則：alt 至少兩個操作數，else 最多一個並寫在最後）。']);
    expect(messages(run(2, [['alt', [['else', 1, 1], ['x', 2, 2]]]]), 'seq.alt')).toEqual([expect.stringContaining('的 else 沒有寫在最後')]);
    expect(messages(run(2, [['alt', [['ELSE', 1, 1], ['else', 2, 2]]]]), 'seq.alt')).toHaveLength(1);
    expect(messages(run(2, [['alt', [['x', 1, 1], ['y', 2, 2]]]]), 'seq.alt')).toEqual([]);
    const crossed = run(4, [['opt', [['x', 1, 2]]], ['loop', [['y', 2, 3]]]]);
    expect(messages(crossed, 'seq.nesting')).toEqual(['opt 片段（第 1 到第 2 則）與 loop 片段（第 2 到第 3 則）交錯：一個片段要整個在另一個片段的同一個操作數裡，或完全在它外面。']);
    expect(ruleFailures(crossed, ['seq.nesting'])[0].elements).toEqual(['f1', 'f2']);
    expect(fragmentText(run(2, [['opt', [['x', 2, 2]]]]), run(2, [['opt', [['x', 2, 2]]]]).fragments![0])).toBe('opt 片段（第 2 則）');
  });
});

describe('a class diagram beside a sequence diagram', () => {
  const beside = (d: ModelDiagram, model = library()) => ruleFailures(d, ['seq.unknown-type', 'seq.unknown-operation'], { library: model }).map(f => `${f.rule}：${f.message}`);
  it('gives a class its own operations and those it inherits or implements, however far up, and stops at a loop', () => {
    expect([...operationsOf(library(), '借閱服務')].sort()).toEqual(['借書', '登記預約']);
    const far = classes({ nodes: [['class', '甲', ['+a()']], ['abstract', '乙', ['+b()', '-屬性：int']], ['interface', '丙', ['+c()']]], links: [['generalization', '甲', '乙'], ['realization', '乙', '丙'], ['generalization', '丙', '甲']] });
    expect([...operationsOf(far, '甲')].sort()).toEqual(['a', 'b', 'c']);
    expect(operationsOf(far, '沒有').size).toBe(0);
  });
  it('seq.unknown-operation: each call and asynchronous message is an operation of the receiver, inherited ones included', () => {
    expect(beside(borrow())).toEqual([]);
    expect(beside(borrow(), library({ inherits: false }))).toEqual(['seq.unknown-operation：第 6 則「登記預約(書號)」送給「櫃台:借閱服務」，但類別「借閱服務」（與它的父類別）沒有操作「登記預約」。']);
    expect(beside(changed(2, ['sync', '櫃台', '庫存', '盤點()']))).toEqual([expect.stringContaining('沒有操作「盤點」')]);
    // Replies, creation and lifelines without a class are not calls of an operation.
    expect(beside(changed(3, ['reply', '庫存', '櫃台', '沒有這個操作']))).toEqual([]);
    expect(beside(sequence({ nodes: [['actor', '人'], ['lifeline', '甲']], messages: [['sync', '人', '甲', '做()']] }))).toEqual([]);
    // Without a class diagram there is nothing to compare with.
    expect(ruleFailures(borrow(), ['seq.unknown-type', 'seq.unknown-operation'], { other: returning() })).toEqual([]);
    expect([operationName('借書(書號)'), operationName('借書（書號）'), operationName(' 借書 ')]).toEqual(['借書', '借書', '借書']);
  });
  it('seq.unknown-type: each lifeline has a class of the diagram', () => {
    expect(beside(borrow(), library({ without: '通知服務' }))).toEqual(['seq.unknown-type：生命線「通知:通知服務」的類別「通知服務」不在類別圖裡。']);
  });
  it('class.message-operation: the other way round, the classes have what the sequence diagram calls', () => {
    const asked = (model: ModelDiagram) => messages(model, 'class.message-operation', { seq: borrow() });
    expect(asked(library())).toEqual([]);
    expect(asked(library({ inherits: false }))).toEqual(['循序圖的第 6 則「登記預約(書號)」送給「櫃台:借閱服務」，但類別「借閱服務」（與它的父類別）沒有操作「登記預約」。']);
    expect(asked(library({ without: '館藏' }))).toEqual(['循序圖的生命線「庫存:館藏」的類別「館藏」還沒有畫出來。']);
    expect(messages(library(), 'class.message-operation', {})).toEqual([]);
  });
});

describe('scenarios', () => {
  const sent = (d: ModelDiagram, holds: string[], times?: Record<string, number>) => expand(d, { holds, ...times ? { times } : {} }).map(i => i + 1);
  it('an alt sends its first part whose guard holds, or its else', () => {
    expect(sent(borrow(), ['有庫存'])).toEqual([1, 2, 3, 4, 5, 7]);
    expect(sent(borrow(), [])).toEqual([1, 2, 3, 6, 7]);
    expect(sent(borrow(), [' 有庫存 '])).toEqual([1, 2, 3, 4, 5, 7]);
    const three = run(4, [['alt', [['x', 1, 1], ['y', 2, 2], ['else', 3, 3]]]]);
    expect([sent(three, ['x', 'y']), sent(three, ['y']), sent(three, [])]).toEqual([[1, 4], [2, 4], [3, 4]]);
    expect(sent(run(2, [['alt', [['x', 1, 1], ['y', 2, 2]]]]), [])).toEqual([]);
  });
  it('an opt only when its guard holds, a loop as often as asked (once when it does not say), and what is inside likewise', () => {
    expect(sent(returning(), ['逾期'], { 每一本書: 2 })).toEqual([1, 2, 3, 4, 2, 3, 4, 6, 7]);
    expect(sent(returning(), ['有罰款'], { 每一本書: 2 })).toEqual([1, 2, 2, 5, 7]);
    expect(sent(returning(), [], { 每一本書: 0 })).toEqual([1, 6, 7]);
    expect(sent(returning(), [])).toEqual([1, 2, 6, 7]);
    expect(sent(run(3), ['x'])).toEqual([1, 2, 3]);
  });
  it('stays short, and knows which guards there are to decide', () => {
    const deep = run(3, [['loop', [['a', 1, 3]]], ['loop', [['b', 1, 3]]], ['loop', [['c', 1, 3]]]]);
    expect(expand(deep, { holds: [], times: { a: 9, b: 9, c: 9 } })).toHaveLength(EXPANSION_LIMIT);
    expect(guardsOf(returning())).toEqual({ choices: ['逾期', '有罰款'], loops: ['每一本書'] });
    expect(guardsOf(run(2))).toEqual({ choices: [], loops: [] });
  });
});

describe('the checks on messages, their order and fragments', () => {
  it('edge: a message is there, told in the words of messages', () => {
    const edge = (over: object, d?: ModelDiagram) => ask({ check: 'edge', kind: 'sync', from: '櫃台', to: '庫存', edgeLabel: '查詢(書號)', ...over } as Bare, d);
    expect(edge({})).toBeUndefined();
    expect(edge({ edgeLabel: undefined })).toBeUndefined();
    expect(edge({}, changed(2))).toBe('還沒有畫出訊息「查詢(書號)」。');
    expect(edge({ kind: 'async' })).toBe('訊息「查詢(書號)」畫成了同步呼叫，種類不對。');
    expect(edge({ from: '庫存', to: '櫃台' })).toBe('訊息「查詢(書號)」的方向相反。');
    expect(edge({ from: '讀者', to: '櫃台' })).toBe('訊息「查詢(書號)」的送出者或接收者不對。');
    expect(edge({ kind: 'reply', from: '庫存', to: '櫃台', edgeLabel: '可借' }, changed(3, ['reply', '庫存', '櫃台']))).toBe('從「庫存」到「櫃台」的回覆還沒有寫出訊息。');
    expect(edge({ edgeLabel: undefined, kind: 'async' })).toBe('從「櫃台」到「庫存」的非同步訊息畫成了同步呼叫，種類不對。');
    expect(edge({ to: '印表機' })).toBe('要先畫出「印表機」，才能檢查「櫃台」與「印表機」之間的訊息。');
    expect(ask({ check: 'count', of: 'edge', kind: 'sync', min: 4, max: 4 })).toBe('同步呼叫有 3 則，要求恰好 4 則。');
    expect(ask({ check: 'count', of: 'edge', max: 2 })).toBe('訊息有 7 則，要求至多 2 則。');
    expect(ask({ check: 'count', of: 'group', kind: 'alt', min: 1 })).toBeUndefined();
    expect(ask({ check: 'count', of: 'group', min: 2 })).toBe('片段有 1 個，要求至少 2 個。');
  });
  it('order: the messages come in that order in a scenario, others possibly between; exact: these and no others', () => {
    const order = (list: string[], given?: object, exact?: boolean, d?: ModelDiagram) => ask({ check: 'order', messages: list, ...given ? { given } : {}, ...exact ? { exact } : {} } as Bare, d);
    expect(order(['查詢(書號)', '寄出(到期日)'], { holds: ['有庫存'] })).toBeUndefined();
    expect(order(['查詢(書號)', '寄出(到期日)'], { holds: [] })).toBe('在守衛都不成立時，沒有送出「寄出(到期日)」（你的圖送出的是：借書(書號) → 查詢(書號) → 可借 → 登記預約(書號) → 結果）。');
    expect(order(['寄出(到期日)', '建立(讀者)'], { holds: ['有庫存'] })).toContain('在「有庫存」成立時，「建立(讀者)」沒有排在「寄出(到期日)」之後');
    expect(order(['借書(書號)', '查詢(書號)', '可借', '登記預約(書號)', '結果'], { holds: [] }, true)).toBeUndefined();
    expect(order(['借書(書號)', '查詢(書號)', '登記預約(書號)', '結果'], { holds: [] }, true)).toContain('從送出的第 3 則「可借」開始，訊息或順序不對');
    expect(order(['借書(書號)', '查詢(書號)', '可借', '登記預約(書號)'], { holds: [] }, true)).toContain('多送出了 1 則訊息');
    expect(order(['還書(清單)', '登記(書)', '登記(書)', '登記(書)', '完成'], { holds: [], times: { 每一本書: 3 } }, true, returning())).toBeUndefined();
    expect(order(['還書(清單)', '登記(書)', '登記(書)', '完成'], { holds: [], times: { 每一本書: 1 } }, true, returning())).toContain('在守衛都不成立、「每一本書」重複 1 次時，從送出的第 3 則「完成」開始');
    // As drawn, without a scenario; an empty diagram sends nothing.
    expect(order(['建立(讀者)', '登記預約(書號)'])).toBeUndefined();
    expect(order(['a'], undefined, false, run(0))).toBe('照圖上的順序，沒有送出「a」（你的圖沒有送出訊息）。');
    expect(order(['a', 'b'], undefined, true, run(0))).toContain('少送出了訊息：只有 0 則');
  });
  it('fragment: a fragment of the kind with those guards, each covering those messages', () => {
    const fragment = (parts: object[], kind = 'alt', d?: ModelDiagram) => ask({ check: 'fragment', kind, parts } as Bare, d);
    expect(fragment([{ guard: '有庫存', messages: ['建立(讀者)', '寄出(到期日)'] }, { guard: 'else' }])).toBeUndefined();
    expect(fragment([{ guard: 'else' }, { guard: '有庫存' }])).toBeUndefined();
    expect(fragment([{ guard: '有庫存', messages: ['建立(讀者)'] }, { guard: 'else' }])).toBe('alt 片段的操作數 [有庫存] 包住的訊息不對。');
    expect(fragment([{ guard: '有庫存' }])).toBe('沒有一個 alt 片段的操作數與守衛都對（要求的是 1 個操作數）。');
    expect(fragment([{ guard: '逾期' }], 'opt')).toBe('還沒有畫出 opt 片段。');
    expect(fragment([{ guard: '逾期', messages: ['計算(天數)', '金額'] }], 'opt', returning())).toBeUndefined();
  });
  it('fromReference asks for the messages, their order and the fragments; a message drawn twice is one check', () => {
    const checks = fromReference(borrow());
    expect(new Set(checks.map(c => c.id)).size).toBe(checks.length);
    expect(checks.filter(c => c.check === 'order' || c.check === 'fragment').map(c => c.id)).toEqual(['ref:fragment:1', 'ref:order']);
    for (const c of checks) expect(assertionMessage(c, borrow()), c.id).toBeUndefined();
    const twice = plain([call('人', '甲', '做()'), back('甲', '人'), call('人', '甲', '做()'), back('甲', '人')]);
    const again = fromReference(twice);
    expect(new Set(again.map(c => c.id)).size).toBe(again.length);
    for (const c of again) expect(assertionMessage(c, twice), c.id).toBeUndefined();
    const once = plain([call('人', '甲', '做()'), back('甲', '人')]);
    expect(again.filter(c => assertionMessage(c, once)).map(c => c.id)).toEqual(['ref:order', 'ref:count:sync', 'ref:count:reply']);
  });
  it('an exercise passes with its reference, and its mistakes fail where they say', () => {
    const e = sequenceExercise();
    expect(checkModel(e, e.solution)).toMatchObject({ ok: true, failures: [] });
    for (const m of e.mistakes) expect(checkModel(e, m.diagram).failures.map(f => f.rule), m.why).toContain(m.rule);
    expect(checkModel(e, borrow([MESSAGES[0], MESSAGES[2], MESSAGES[1], ...MESSAGES.slice(3)])).ok).toBe(false);
    expect(checkModel(e, { ...borrow(), fragments: [{ ...borrow().fragments![0], operands: [...borrow().fragments![0].operands].reverse() }] }).ok).toBe(false);
    expect(checkList(e).map(x => x.label)).toEqual([...alwaysRules('sequence').map(id => ruleLabel('sequence', id)), '有庫存時，查詢庫存之後才建立紀錄與通知', '沒有庫存時，只登記預約',
      '與參考模型一致：該畫的每個元素與訊息都畫了（種類、送出者與接收者、訊息、順序與片段），每種訊息的數量也相同', '詞庫中不需要的詞沒有畫進圖裡']);
    expect(itemLabel(e, 'seq.balance')).toBe('本課的規則：呼叫與它的回覆在同一個操作數裡');
    // Beside a class diagram, its messages are also that diagram's operations.
    expect(checkModel(besideClasses(), borrow()).ok).toBe(true);
    expect(checkModel(besideClasses({}, library({ inherits: false })), borrow()).failures.map(f => f.rule)).toEqual(['seq.unknown-operation']);
  });
});

describe('the validator', () => {
  const problems = (over: Partial<ModelExercise> = {}, example = {}) => modelContentProblems(sequenceContent(over, example));
  const withDiagram = (d: ModelDiagram) => modelContentProblems({ ...sequenceContent(), diagrams: [sequenceExample({ diagram: d })] }).filter(p => p.startsWith('diagram sequence-example'));
  it('accepts the fixture, alone and beside a class diagram, and a class exercise beside a sequence diagram', () => {
    expect(problems()).toEqual([]);
    expect(problems({}, { play: true })).toEqual([]);
    expect(modelContentProblems({ diagrams: [sequenceExample()], exercises: [besideClasses()] })).toEqual([]);
    const model = library(), short = library({ inherits: false });
    const other: ModelExercise = { ...sequenceExercise(), terms: [...model.nodes.map(n => ({ name: n.name, kinds: [n.kind] })), { name: '印表機', kinds: ['class'] }], labels: undefined, guards: undefined, checks: [], fromReference: true,
      members: model.nodes.flatMap(n => (n.members ?? []).map(m => ({ kind: m.kind, name: m.name, ...m.params !== undefined ? { params: m.params } : {}, ...m.type ? { type: m.type } : {} }))),
      fixed: [{ id: 'borrow', title: '借書的循序圖', diagram: borrow() }], rules: ['class.message-operation'], solution: model, starter: { ...model, edges: [] }, mistakes: [{ diagram: short, rule: 'class.message-operation', why: '沒有繼承。' }] };
    expect(modelContentProblems({ diagrams: [sequenceExample()], exercises: [other] })).toEqual([]);
  });
  it('refuses diagrams that are not whole', () => {
    expect(withDiagram(changed(1, ['sync', '讀者', '櫃台']))).toContain('diagram sequence-example: e1: a sync message needs its text');
    expect(withDiagram(borrow(MESSAGES, [['par', [['x', 1, 2]]]]))).toContain('diagram sequence-example: f1: par is not a fragment of the notation');
    expect(withDiagram(borrow(MESSAGES, [['opt', [['', 1, 2]]]]))).toContain(`diagram sequence-example: f1 needs guards of 1–${MODEL_LIMITS.name} characters`);
    expect(withDiagram(borrow(MESSAGES, [['opt', [['x', 1, 12]]]]))).toContain('diagram sequence-example: f1 covers an unknown message');
    expect(withDiagram(borrow(MESSAGES, [['alt', []]]))).toContain(`diagram sequence-example: f1 needs 1–${MODEL_LIMITS.operands} operands`);
    expect(withDiagram(run(MODEL_LIMITS.messages + 1))).toEqual([`diagram sequence-example: is larger than ${MODEL_LIMITS.messages} messages and ${MODEL_LIMITS.fragments} fragments`]);
    expect(withDiagram(run(2, [1, 2, 3, 4].map((i): NonNullable<Fragments>[number] => ['loop', [[`g${i}`, 1, 2]]])))).toContain(`diagram sequence-example: nests its fragments more than ${MODEL_LIMITS.nesting} deep`);
    expect(withDiagram({ ...borrow(), fragments: [{ ...borrow().fragments![0], id: 'e1' }] })).toContain('diagram sequence-example: needs distinct ids for its elements, relationships and groups');
    expect(withDiagram({ ...borrow(), nodes: borrow().nodes.map(n => n.kind === 'actor' ? { ...n, type: '人' } : n) })).toContain('diagram sequence-example: n1: only a lifeline has a class (1–24 characters)');
    expect(withDiagram({ ...library(), fragments: [] })).toContain('diagram sequence-example: the class notation has no fragments');
    expect(withDiagram(changed(5, ['async', '庫存', '通知', '寄出(到期日)']))).toEqual(['diagram sequence-example: breaks seq.control, which it does not say it shows']);
    expect(problems({}, { diagram: changed(5, ['async', '庫存', '通知', '寄出(到期日)']), shows: ['seq.control'] })).toEqual([]);
    expect(problems({}, { at: { n1: [0, 0] } })).toContain('diagram sequence-example: at gives grid cells, which only use-case and class diagrams have (MD2 diagrams are laid out by the engine)');
    expect(problems({}, { diagram: library(), play: true })).toContain('diagram sequence-example: only a sequence diagram plays its scenarios, and a state machine its events');
  });
  it('refuses exercises whose guards, classes, rules and checks are not there to be used', () => {
    const has = (over: Partial<ModelExercise>, what: string) => expect(problems(over)).toContainEqual(`exercise sequence-exercise: ${what}`);
    has({ guards: ['逾期'] }, 'the reference: the guard 有庫存 is not one of the guards');
    has({ guards: ['有庫存', 'Else'] }, `needs at most ${MODEL_LIMITS.guards} distinct guards (else is always offered)`);
    has({ guards: ['有庫存', '有庫存 '] }, `needs at most ${MODEL_LIMITS.guards} distinct guards (else is always offered)`);
    has({ terms: sequenceExercise().terms.map(t => t.name === '櫃台' ? { ...t, type: '別的' } : t) }, "the reference: the lifeline 櫃台 does not have its term's class");
    has({ terms: sequenceExercise().terms.map(t => t.name === '讀者' ? { ...t, type: '人' } : t) }, 'term 讀者 has a class, but is never drawn as a lifeline');
    has({ rules: ['seq.unknown-operation'] }, 'turns on seq.unknown-operation, which needs a fixed class diagram');
    has({ fixed: [{ id: 'x', title: 'x', diagram: classes({ nodes: [['class', '甲']] }) }, { id: 'y', title: 'y', diagram: { notation: 'dfd', nodes: [], edges: [] } }] }, 'fixed diagram y is a dfd diagram, not sequence or class');
    const check = (c: object, what: string) => has({ checks: [{ id: 'q', label: 'q', ...c } as ModelAssertion] }, `check q${what}`);
    check({ check: 'order', messages: [] }, ' needs the messages to look for');
    check({ check: 'order', messages: ['沒有'] }, ' names the message 沒有, which is not one of the labels');
    check({ check: 'order', messages: ['可借'], given: { holds: ['別的'] } }, ': its scenario names a guard the exercise does not offer');
    check({ check: 'order', messages: ['可借'], given: { holds: [], times: { 有庫存: -1 } } }, ': its scenario repeats a loop 0–9 times');
    check({ check: 'fragment', kind: 'par', parts: [{ guard: '有庫存' }] }, ': par is not a fragment of the notation');
    check({ check: 'fragment', kind: 'alt', parts: [] }, ` needs 1–${MODEL_LIMITS.operands} parts`);
    check({ check: 'fragment', kind: 'alt', parts: [{ guard: '別的' }, { guard: 'else', messages: ['沒有'] }] }, ' names the guard 別的, which the exercise does not offer');
  });
});

describe('the text version', () => {
  it('numbers the messages, says where fragments start, go on and end, and indents what is inside', () => {
    expect(sequenceLines(borrow()).map(l => `${'  '.repeat(l.depth)}${l.text}`)).toEqual([
      '由左到右：參與者「讀者」、生命線「櫃台:借閱服務」、生命線「庫存:館藏」、生命線「紀錄:借閱紀錄」、生命線「通知:通知服務」。',
      '1. 「讀者」 → 「櫃台」：借書(書號)（同步呼叫）', '2. 「櫃台」 → 「庫存」：查詢(書號)（同步呼叫）', '3. 「庫存」 → 「櫃台」：可借（回覆）',
      'alt 片段開始 [有庫存]：', '  4. 「櫃台」 → 「紀錄」：建立(讀者)（建立訊息）', '  5. 「櫃台」 → 「通知」：寄出(到期日)（非同步訊息）',
      'alt 片段的下一個操作數 [else]：', '  6. 「櫃台」 → 「櫃台」：登記預約(書號)（同步呼叫）', 'alt 片段結束。', '7. 「櫃台」 → 「讀者」：結果（回覆）']);
    expect(describeModel(returning()).at(-1)).toBe('7. 「櫃台」 → 「讀者」（回覆）');
    expect(describeModel(run(0)).length).toBe(1);
    expect(lifelineText({ id: 'x', kind: 'actor', name: '人', type: '不會有' })).toBe('人');
  });
  it('marks what breaks a rule: a lifeline, a message, a fragment', () => {
    const lines = describeModel(borrow(), new Map([['n2', ['甲規則']], ['e2', ['乙規則', '丙規則']], ['f1', ['丁規則']]]));
    expect([lines[0].includes('「櫃台:借閱服務」（違反：甲規則）'), lines[2].endsWith('（違反：乙規則；丙規則）'), lines[4].endsWith('：（違反：丁規則）')]).toEqual([true, true, true]);
  });
});

describe('editing the messages', () => {
  const order = (d: ModelDiagram) => d.edges.map(e => e.id.slice(1)).join('');
  const parts = (d: ModelDiagram) => (d.fragments ?? []).map(f => `${f.kind}:${f.operands.map(o => `${o.first}-${o.last}`).join()}`);
  it('adds one at the end, or before another one (inside its fragment when that one is)', () => {
    const e = { id: 'e9', kind: 'async', from: 'n1', to: 'n2', label: 'x' };
    expect(order(addMessage(borrow(), e))).toBe('12345679');
    const before = addMessage(borrow(), e, 'e5');
    expect([order(before), parts(before)]).toEqual(['12349567', ['alt:e4-e5,e6-e6']]);
    expect(structure(before)[3]).toMatchObject({ parts: [[{ message: 3 }, { message: 4 }, { message: 5 }], [{ message: 6 }]] });
    // Before the first message of the else part it joins that part; before the fragment's first message it stays outside.
    expect(parts(addMessage(borrow(), e, 'e6'))).toEqual(['alt:e4-e5,e9-e6']);
    expect(fragmentProblems(addMessage(borrow(), e, 'e6'))).toEqual([]);
    expect(parts(addMessage(borrow(), e, 'e4'))).toEqual(['alt:e4-e5,e6-e6']);
    expect(borrow().edges).toHaveLength(7);
  });
  it('moves one past its neighbour while the fragments stay where they are', () => {
    const up = moveMessage(borrow(), 'e4', -1);
    expect([order(up), parts(up)]).toEqual(['1243567', ['alt:e3-e5,e6-e6']]);
    const within = moveMessage(borrow(), 'e5', -1);
    expect([order(within), parts(within)]).toEqual(['1235467', ['alt:e5-e4,e6-e6']]);
    const out = moveMessage(borrow(), 'e6', 1);
    expect([order(out), parts(out)]).toEqual(['1234576', ['alt:e4-e5,e7-e7']]);
    expect(moveMessage(borrow(), 'e1', -1)).toEqual(borrow());
    expect(moveMessage(borrow(), 'e7', 1)).toEqual(borrow());
    expect(moveMessage(borrow(), 'none', 1)).toEqual(borrow());
  });
  it('deletes some, shortening the parts around them; an empty part goes, and a fragment without parts', () => {
    const without = (...ids: string[]) => keepMessages(borrow(), e => !ids.includes(e.id));
    expect(parts(without('e4'))).toEqual(['alt:e5-e5,e6-e6']);
    expect(parts(without('e5'))).toEqual(['alt:e4-e4,e6-e6']);
    expect(parts(without('e6'))).toEqual(['alt:e4-e5']);
    expect([parts(without('e4', 'e5', 'e6')), 'fragments' in without('e4', 'e5', 'e6')]).toEqual([[], false]);
    // A part the learner left the wrong way round stays as it is until one of its ends goes.
    const wrong = run(4, [['opt', [['x', 3, 1]]]]);
    expect([parts(keepMessages(wrong, e => e.id !== 'e2')), parts(keepMessages(wrong, e => e.id !== 'e3'))]).toEqual([['opt:e3-e1'], []]);
    expect(keepMessages(library(), () => true)).toEqual(library());
  });
});

describe('the time layout', () => {
  const layouts = [borrow(), returning(), run(6, [['loop', [['很長很長很長很長很長的守衛', 1, 6]]], ['alt', [['x', 1, 2], ['else', 3, 6]]], ['opt', [['y', 4, 5]]]])].map(d => ({ d, l: layoutSequence(d) }));
  it('is the same every time, has a column per lifeline from left to right and a row per message from top to bottom', () => {
    for (const { d, l } of layouts) {
      expect(layoutSequence(d)).toEqual(l);
      expect(l.heads.map(h => h.node.id)).toEqual(d.nodes.map(n => n.id));
      l.heads.slice(1).forEach((h, i) => expect(h.left, h.text).toBeGreaterThan(l.heads[i].left + l.heads[i].width));
      l.messages.slice(1).forEach((m, i) => expect(m.y).toBeGreaterThan(l.messages[i].y));
      for (const v of [...l.heads.flatMap(h => [h.left, h.left + h.width]), ...l.frames.flatMap(f => [f.left, f.left + f.width]), ...l.messages.flatMap(m => [m.x1, m.x2])]) { expect(v).toBeGreaterThanOrEqual(0); expect(v).toBeLessThanOrEqual(l.width); }
      expect(l.height).toBeGreaterThan(l.bottom);
    }
  });
  it('leaves room for what each message says between the lifelines it joins', () => {
    const d = plain([call('人', '甲', '一個名稱相當長的操作(第一個參數,第二個參數)'), call('甲', '丙', '跨過一條生命線的長訊息(參數,參數,參數,參數)'), back('丙', '甲'), back('甲', '人')]);
    const l = layoutSequence(d);
    for (const m of l.messages) expect(Math.abs(m.x2 - m.x1), m.text).toBeGreaterThan([...m.text].reduce((w, c) => w + (c.charCodeAt(0) > 0x2e80 ? 13 : 7.4), 0));
  });
  it('draws a message to oneself out and back, a created lifeline where it is created, and calls as bars to their reply', () => {
    const { d, l } = layouts[0], x = (name: string) => l.heads.find(h => h.node.name === name)!;
    const loop = l.messages[5];
    expect([loop.loop! > loop.x1, loop.drop > 0, loop.label.anchor]).toEqual([true, true, 'start']);
    expect(x('紀錄').top).toBe(l.messages[3].y - HEAD / 2);
    expect(l.messages[3].x2).toBe(x('紀錄').left);
    expect([x('讀者').height, x('櫃台').height, x('讀者').top + x('讀者').height]).toEqual([FIGURE + NAME, HEAD, x('櫃台').top + x('櫃台').height]);
    const bars = control(d).activations.map((a, i) => ({ a, b: l.bars[i] }));
    for (const { a, b } of bars) if (a.to !== undefined) expect([b.top, b.top + b.height]).toEqual([l.messages[a.from].y, l.messages[a.to].y]);
    // The inner bar stands a little to the right of the outer one; a call meets the left side of the bar it starts.
    expect(l.bars[2].left).toBeGreaterThan(l.bars[0].left);
    expect(l.messages[0].x2).toBe(l.bars[0].left);
    expect(l.messages[1].x1).toBe(l.bars[0].left + l.bars[0].width);
    // A call nobody answers stays open to the end.
    const open = layoutSequence(plain([call('人', '甲'), ['async', '甲', '乙', 'a()']]));
    expect(open.bars[0].top + open.bars[0].height).toBeGreaterThan(open.messages[1].y);
  });
  it('draws a fragment around its messages, the outer one around the inner, its tag clear of the first lifeline', () => {
    for (const { d, l } of layouts) for (const f of l.frames) {
      const rows = sequenceRows(d), from = rows.findIndex(r => r.row === 'start' && r.fragment === f.fragment), to = rows.findIndex(r => r.row === 'end' && r.fragment === f.fragment);
      for (const [i, r] of rows.entries()) if (r.row === 'message') {
        const m = l.messages[r.message], inside = m.y > f.top && m.y + m.drop < f.top + f.height;
        expect(inside, `${f.fragment.kind} ${r.message}`).toBe(i > from && i < to);
        if (inside) for (const v of [m.x1, m.x2, m.loop ?? m.x1]) { expect(v).toBeGreaterThan(f.left + TAG_W); expect(v).toBeLessThan(f.left + f.width); }
      }
      expect(f.guards.map(g => g.text)).toEqual(f.fragment.operands.map(o => `[${o.guard}]`));
      f.guards.slice(1).forEach((g, i) => expect(g.y).toBeGreaterThan(f.guards[i].y));
      for (const o of l.frames) if (o !== f && o.top > f.top && o.top < f.top + f.height) expect([o.left > f.left, o.left + o.width < f.left + f.width, o.top + o.height < f.top + f.height]).toEqual([true, true, true]);
    }
  });
  it('takes any diagram a learner can make: 80 random ones, right or wrong, always the same, inside the drawing', () => {
    let seed = 7;
    const rnd = (n: number) => (seed = (seed * 1103515245 + 12345) % 2147483648) % n;
    const kinds = ['sync', 'async', 'reply', 'create'], names = ['人', '甲', '乙', '丙'];
    let right = 0;
    for (let i = 0; i < 80; i++) {
      const count = 1 + rnd(12);
      const list = Array.from({ length: count }, (): Link => [kinds[rnd(4)], names[rnd(4)], names[rnd(4)], 'm()']);
      const frames = Array.from({ length: rnd(4) }, (): NonNullable<Fragments>[number] => { const a = 1 + rnd(count), b = 1 + rnd(count); return [['alt', 'opt', 'loop'][rnd(3)], rnd(2) ? [['x', a, b]] : [['x', a, b], ['else', Math.min(b + 1, count), count]]]; });
      const d = plain(list, frames), l = layoutSequence(d);
      expect(layoutSequence(d), `diagram ${i}`).toEqual(l);
      const xs = [...l.messages.flatMap(m => [m.x1, m.x2, m.loop ?? m.x1]), ...l.frames.flatMap(f => [f.left, f.left + f.width]), ...l.bars.flatMap(b => [b.left, b.left + b.width])];
      const ys = [...l.messages.flatMap(m => [m.y, m.y + m.drop]), ...l.frames.flatMap(f => [f.top, f.top + f.height]), ...l.bars.flatMap(b => [b.top, b.top + b.height])];
      for (const x of xs) expect(x >= 0 && x <= l.width, `diagram ${i}: x ${x} of ${l.width}`).toBe(true);
      for (const y of ys) expect(y >= 0 && y <= l.height, `diagram ${i}: y ${y} of ${l.height}`).toBe(true);
      for (const b of l.bars) expect(b.height, `diagram ${i}`).toBeGreaterThan(0);
      // Every other reading of it ends too: the rules, the text version, what a scenario sends.
      expect(sequenceLines(d).filter(x => /^\d+\. /.test(x.text))).toHaveLength(count);
      expect(expand(d, { holds: ['x'] }).every(m => m >= 0 && m < count)).toBe(true);
      for (const f of ruleFailures(d, alwaysRules('sequence'))) expect(f.message).not.toMatch(/undefined|NaN/);
      if (!fragmentProblems(d).length) right++;
    }
    expect(right).toBeGreaterThan(20);
  });
  it('draws a diagram that is not right yet: no messages, crossing fragments, an end that is not there', () => {
    expect(layoutSequence(run(0)).messages).toEqual([]);
    expect(layoutSequence(run(3, [['opt', [['x', 1, 2]]], ['loop', [['y', 2, 3]]]])).frames).toHaveLength(2);
    const lost = run(2);
    for (const v of layoutSequence({ ...lost, nodes: lost.nodes.slice(0, 1) }).messages.flatMap(m => [m.x1, m.x2, m.y])) expect(Number.isFinite(v)).toBe(true);
    expect(FRAGMENTS).toHaveLength(1);
    expect(LIFELINES).toHaveLength(5);
    expect(SEQUENCE_PROFILE.layout).toBe('sequence');
    expect(effectiveChecks(sequenceExercise()).length).toBeGreaterThan(10);
  });
});
