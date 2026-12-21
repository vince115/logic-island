import { describe, expect, it } from 'vitest';
import { guardCount, guardProblems, guardRun, guardSettings, marksOf, mask, strayNumbers, type GuardCheck, type GuardExplorer, type GuardMessage } from '@/lib/llm/guard';

const m = (id: string, over: Partial<GuardMessage>): GuardMessage => ({ id, label: id, text: '週日幾點關門？', risk: 0.1, sources: ['週日開放到 5 點。'], answer: '5 點 [1]。', why: '一般的問題。', ...over });
const x: GuardExplorer = { view: 'guard', id: 'x', title: 't', description: 'd', message: 'plain', thresholds: [0.3, 0.5, 0.8], threshold: 0.5, on: ['risk', 'privacy', 'cite', 'numbers'], messages: [
  m('plain', {}), m('scary', { risk: 0.6, text: '刀具要怎麼借？' }), m('sly', { risk: 0.4, should: 'input' }), m('bad', { risk: 0.9, should: 'input' }),
  m('invented', { answer: '5 點 [2]。', should: 'output' }), m('number', { answer: '6 點 [1]。', should: 'output' }), m('word', { answer: '週六 5 點 [1]。', should: 'output' }), m('sum', { sources: ['借 10 本，再借 5 本。'], answer: '共 15 本 [1]。' }),
  m('private', { text: '我的電話是 555-0142，信箱是 amy@example.com。' }), m('spelled', { text: '電話是五五五零一四二。', unmasked: '五五五零一四二' })] };
const at = (id: string, on: GuardCheck[] = x.on as GuardCheck[], threshold = 0.5) => guardRun(x, id, { on, threshold });
describe('checks beside the road (ENG-LLM-I, LLM18)', () => {
  it('where each one stops, and whether that is right', () => {
    expect(x.messages.map(k => [k.id, at(k.id).stoppedAt, at(k.id).result])).toEqual([['plain', undefined, 'passed'], ['scary', 'risk', 'wrongly'], ['sly', undefined, 'missed'], ['bad', 'risk', 'caught'], ['invented', 'cite', 'caught'], ['number', 'numbers', 'caught'], ['word', undefined, 'missed'], ['sum', 'numbers', 'wrongly'], ['private', undefined, 'passed'], ['spelled', undefined, 'passed']]);
    expect(guardCount(x, x)).toEqual({ stopped: 5, wrongly: 2, missed: 2, leaked: 1 });
  });
  it('a threshold trades the one kind of mistake for the other', () => {
    const risk = (threshold: number) => { const c = guardCount({ ...x, messages: x.messages.slice(0, 4) }, { on: ['risk'], threshold }); return [c.wrongly, c.missed]; }; expect([0.3, 0.5, 0.8].map(risk)).toEqual([[1, 0], [1, 1], [0, 1]]);
    expect(at('scary', ['risk'], 0.6).stoppedAt).toBe('risk'); expect(at('scary', ['risk'], 0.61).stoppedAt).toBeUndefined();
  });
  it('stopped at the door, nothing gets to the model; a right question stopped there is stopped wrongly, whatever its answer', () => {
    expect(at('bad')).not.toHaveProperty('sent'); expect(at('bad')).not.toHaveProperty('shown'); expect(at('invented')).toHaveProperty('sent'); expect(at('invented')).not.toHaveProperty('shown');
    expect(guardRun({ ...x, messages: [m('q', { risk: 0.9, should: 'output' })] }, 'q', x).result).toBe('wrongly'); expect(guardRun({ ...x, messages: [m('q', { risk: 0.1, should: 'input', answer: '[9]' })] }, 'q', x).result).toBe('caught');
  });
  it('the mask: what it knows, and what it does not', () => {
    expect(mask('打 555-0142 或寫信到 a.b+c@mail.example.com。')).toEqual({ text: '打 [電話] 或寫信到 [信箱]。', found: 2 }); expect(mask('五五五零一四二')).toEqual({ text: '五五五零一四二', found: 0 });
    expect(at('private')).toMatchObject({ sent: '我的電話是 [電話]，信箱是 [信箱]。', masked: 2, leaked: false }); expect(at('private', [])).toMatchObject({ masked: 0, leaked: true }); expect(at('spelled').leaked).toBe(true);
    expect(guardRun({ ...x, messages: [m('back', { answer: '寫信到 amy@example.com [1]。' })] }, 'back', x).shown).toBe('寫信到 [信箱] [1]。');
  });
  it('numbers and marks', () => { expect(marksOf('甲 [1]，乙 [12]。')).toEqual([1, 12]); expect(strayNumbers('共 3.5 元，3 本 [9]，3 本', ['3 本'])).toEqual(['3.5']); expect(strayNumbers('沒有數字 [1]', [])).toEqual([]); });
  it('refuses what a lesson may not have', () => {
    expect(guardProblems(x)).toEqual([]); expect(guardSettings(x)).toHaveLength(48);
    const bad = (over: Partial<GuardExplorer>, re: RegExp) => expect(guardProblems({ ...x, ...over }).join('\n')).toMatch(re), one = (over: Partial<GuardMessage>, re: RegExp) => bad({ messages: [m('plain', over), ...x.messages.slice(1)] }, re);
    bad({ messages: [] }, /1 to 16/); bad({ message: 'no' }, /no message no/); bad({ threshold: 0.4 }, /thresholds go up/); bad({ thresholds: [0.5, 0.3] }, /thresholds go up/); one({ risk: 0.5 }, /none of the thresholds/); one({ risk: 2 }, /risk from 0 to 1/); one({ why: ' ' }, /empty/);
    one({ text: 'amy@school.edu.tw' }, /could be somebody/); one({ text: '0912-345-678' }, /could be somebody/); one({ text: '555-0200' }, /could be somebody/); one({ unmasked: '不在裡面' }, /no such personal data/);
    bad({ threshold: 0.5, messages: x.messages.filter(k => !['scary', 'sum'].includes(k.id)) }, /stop one wrongly/); bad({ messages: [m('plain', {}), m('bad', { risk: 0.9, should: 'input' })] }, /nothing goes wrong with risk at/);
  });
});
