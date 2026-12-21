import { describe, expect, it } from 'vitest';
import { sentInFull, trimDataProblems, trimProblems, trimRun, type TrimData, type TrimExplorer, type TrimSettings } from '@/lib/agent/trim';
import { TRIM } from './support/agent-fixture';

/* AE4 `trim` (AG08): what each request of a long task sends again, and what is no longer there when the answer is written. */
const run = (set: Partial<TrimSettings> = {}, x: TrimData = TRIM) => trimRun(x, set), reads = (set: Partial<TrimSettings> = {}, x?: TrimData) => run(set, x).requests.map(r => r.input), facts = (set: Partial<TrimSettings> = {}, x?: TrimData) => run(set, x).requests.at(-1)!.facts;
const patch = (p: Partial<TrimExplorer>): TrimExplorer => ({ ...TRIM, ...p }), why = (p: Partial<TrimExplorer>) => trimProblems(patch(p)).join('\n');

describe('a long task, request by request', () => {
  it('sends everything again each time', () => {
    const r = run(); expect(reads()).toEqual([50, 160, 370, 680, 740]); expect(r.requests.map(q => q.output)).toEqual([10, 10, 10, 10, 40]); expect(r).toMatchObject({ end: 'done', models: 5, peak: 740, tokens: 2000 + 80, kept: ['f', 'g'] });
    expect(r.requests.map(q => `${q.kind} ${q.label}`)).toEqual(['step read a', 'step read b', 'step read c', 'step read d', 'answer ']); expect(r.requests[2].pieces.map(p => `${p.id} ${p.state} ${p.tokens}`)).toEqual(['base kept 50', 'a full 110', 'b full 210']);
    expect(r.requests.map(q => q.facts.f)).toEqual(['unread', 'full', 'full', 'full', 'full']);
  });
  it('the sum by the formula: what came at step j is read in every request after it', () => { const { base, call } = TRIM.model, n = TRIM.steps.length; expect(reads().reduce((a, b) => a + b)).toBe((n + 1) * base + TRIM.steps.reduce((sum, s, j) => sum + (n - j) * (s.result + call), 0)); });
  it('clears a result once it has been sent so many times, from the next request on', () => {
    expect(reads({ show: 1 })).toEqual([50, 160, 275, 390, 155]); expect(run({ show: 1 }).requests[2].pieces[1]).toMatchObject({ id: 'a', state: 'cleared', tokens: 15 }); expect(facts({ show: 1 })).toEqual({ f: 'gone', g: 'gone' }); expect(facts({ show: 2 })).toEqual({ f: 'gone', g: 'full' }); expect(run({ show: 2 }).kept).toEqual(['g']);
    for (const show of [1, 2, 3] as const) expect(sentInFull(run({ show }), 'a')).toBe(show); expect(sentInFull(run(), 'a')).toBe(4); expect(sentInFull(run({ show: 3 }), 'd')).toBe(1);
  });
  it('a note is written when the fact has been read, and is at the end of every request after that', () => {
    const r = run({ show: 1, notes: true }); expect(r.requests.map(q => q.input)).toEqual([50, 160, 279, 394, 165]); expect(r.requests.map(q => q.output)).toEqual([10, 14, 10, 16, 40]); expect(facts({ show: 1, notes: true })).toEqual({ f: 'note', g: 'note' }); expect(r.requests[2].pieces.at(-1)).toMatchObject({ id: 'notes', tokens: 4, state: 'kept' });
    expect(r.requests.map(q => q.facts.f)).toEqual(['unread', 'full', 'note', 'note', 'note']); expect(facts({ notes: true }).f).toBe('full');
    // What the last step brings is there in full for the answer: nobody writes it down.
    const late = run({ notes: true }, patch({ facts: [{ ...TRIM.facts[0], from: 'd' }] })); expect(late.requests.map(q => q.output)).toEqual([10, 10, 10, 10, 40]); expect(late.requests.at(-1)!.pieces.map(p => p.id)).not.toContain('notes');
  });
  it('sums up what is before the last result once a request gets too long, and a summary keeps what looked important', () => {
    const r = run({ compact: true }); expect(r.requests.map(q => `${q.kind} ${q.input}`)).toEqual(['step 50', 'step 160', 'step 370', 'summary 680', 'step 390', 'summary 450', 'answer 140']); expect(r.requests[3].output).toBe(30); expect(r).toMatchObject({ models: 7, tokens: 2240 + 140, kept: ['g'] });
    expect(r.requests[4].pieces.map(p => p.id)).toEqual(['base', 'summary', 'c']); expect(r.requests.map(q => q.facts.f)).toEqual(['unread', 'full', 'full', 'full', 'gone', 'gone', 'gone']); expect(facts({ compact: true }).g).toBe('summary');
    // What was cleared before cannot be in a summary.
    expect(facts({ compact: true, show: 1 }, patch({ limit: 280, facts: [{ ...TRIM.facts[0], summed: true }] })).f).toBe('gone'); expect(facts({ compact: true }, patch({ limit: 280, facts: [{ ...TRIM.facts[0], summed: true }] })).f).toBe('summary');
    expect(facts({ compact: true, notes: true })).toEqual({ f: 'note', g: 'note' });
  });
  it('sums up over the limit, not at it', () => { expect(run({ compact: true }, patch({ limit: 370 })).requests.map(q => q.kind).slice(0, 4)).toEqual(['step', 'step', 'step', 'summary']); expect(run({ compact: true }, patch({ limit: 369 })).requests.map(q => q.kind).slice(0, 4)).toEqual(['step', 'step', 'summary', 'step']); });
  it('does not sum up a single result again and again', () => { expect(run({ compact: true }, patch({ limit: 60 })).requests.map(q => q.kind)).toEqual(['step', 'step', 'summary', 'step', 'summary', 'step', 'summary', 'answer']); });
  it('loading what is needed is one request more, and much less to read', () => {
    const r = run({ load: 'part' }); expect(r.requests.map(q => q.input)).toEqual([50, 160, 190, 240, 550, 610]); expect(r.requests.map(q => q.label)).toEqual(['read a', 'search b', 'read a page of b', 'read c', 'read d', '']); expect(facts({ load: 'part' })).toEqual({ f: 'full', g: 'full' });
    // The fact comes with what is read, not with the search.
    const b = patch({ facts: [{ ...TRIM.facts[0], from: 'b' }] }); expect(run({ load: 'part' }, b).requests.map(q => q.facts.f)).toEqual(['unread', 'unread', 'unread', 'full', 'full', 'full']);
  });
  it('stops where a request does not fit any more; nobody reads that one', () => {
    const r = run({}, patch({ window: 600 })); expect(r.requests.map(q => !!q.over)).toEqual([false, false, false, true]); expect(r).toMatchObject({ end: 'over', models: 3, peak: 680, tokens: 50 + 160 + 370 + 30, kept: [] }); expect(r.requests[3].output).toBe(0); expect(sentInFull(r, 'a')).toBe(2);
    expect(run({ compact: true }, patch({ window: 690 })).end).toBe('done'); expect(run({ compact: true }, patch({ window: 600 })).end).toBe('over'); expect(run({}, patch({ window: 740 })).end).toBe('done');
  });
});

describe('what a lesson may not say', () => {
  it('the fixture is sound', () => { expect(trimProblems(TRIM)).toEqual([]); });
  it.each<[string, Partial<TrimExplorer>]>([
    ['two steps have the same id', { steps: [...TRIM.steps, TRIM.steps[0]] }], ['two steps have the same id', { steps: [...TRIM.steps, { id: 'b-find', label: 'x', result: 50 }] }], ['two facts have the same id', { facts: [TRIM.facts[0], TRIM.facts[0]] }], ['there are 3 to 12 steps', { steps: TRIM.steps.slice(0, 2) }], ['there is no fact', { facts: [] }],
    ['tokens are whole numbers above 0', { steps: TRIM.steps.map(s => ({ ...s, result: 1.5 })) }], ['tokens are whole numbers above 0', { model: { ...TRIM.model, call: 0 } }], ['tokens are whole numbers above 0', { facts: TRIM.facts.map(f => ({ ...f, note: 0 })) }], ['a text is empty', { request: ' ' }], ['a text is empty', { facts: TRIM.facts.map(f => ({ ...f, label: '' })) }],
    ['a text is empty', { steps: TRIM.steps.map(s => s.part ? { ...s, part: { ...s.part, find: { ...s.part.find, label: '' } } } : s) }], ['no step z', { facts: [{ ...TRIM.facts[0], from: 'z' }] }], ['what is left of a result is no shorter than b', { model: { ...TRIM.model, cleared: 20 } }], ['loading a part of b is no shorter', { steps: TRIM.steps.map(s => s.part ? { ...s, part: { ...s.part, read: { label: 'x', result: 180 } } } : s) }],
    ['the limit is not below the window', { limit: 1000 }], ['no setting keeps every fact', { window: 170, limit: 160 }], ['no setting loses a fact', { facts: [{ ...TRIM.facts[0], from: 'd' }] }], ['no setting loses a fact', { facts: [{ ...TRIM.facts[0], from: 'd' }], window: 700 }], ['the switch compact changes nothing', { limit: 900 }], ['the switch load changes nothing', { steps: TRIM.steps.map(s => ({ ...s, part: undefined })) }], ['a switch is offered twice', { switches: ['show', 'show'] }],
  ])('%s', (problem, p) => { expect(why(p)).toContain(problem); });
  it('a part that nobody needs is no problem where it is not offered', () => { expect(trimProblems(patch({ switches: ['show'], limit: 900, steps: TRIM.steps.map(s => ({ ...s, part: undefined })) }))).toEqual([]); expect(trimDataProblems(TRIM)).toEqual([]); });
});
