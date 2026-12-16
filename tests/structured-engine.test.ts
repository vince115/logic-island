import { describe, expect, it } from 'vitest';
import { checkSchema, readJson, schemaProblems, type Json, type Schema } from '@/lib/llm/schema-check';
import { candidates, constrainProblems, DONE, greedyWritten, judge, sameJson, schemaExplorerProblems, withSwitches, written, type ConstrainExplorer, type SchemaExplorer } from '@/lib/llm/structured';

/* ENG-LLM-F: a part of JSON Schema 2020-12, three levels of right, and decoding held to a format. */
const keywords = (s: Schema, v: Json) => checkSchema(s, v).map(f => `${f.path}:${f.keyword}`);
describe('the schema', () => {
  // Each keyword with what it lets through and what it does not.
  it.each<[string, Schema, Json[], Json[]]>([
    ['type object', { type: 'object' }, [{}], [[], null, 'a']], ['type array', { type: 'array' }, [[]], [{}, null]], ['type string', { type: 'string' }, ['', '1'], [1, null]],
    ['type number', { type: 'number' }, [1, 1.5, -0], ['1', true, null]], ['type integer: 3.0 is one', { type: 'integer' }, [3, JSON.parse('3.0'), -2], [3.5, '3', true]], ['type boolean', { type: 'boolean' }, [true, false], [0, 'true', null]], ['type null', { type: 'null' }, [null], [0, '', false]],
    ['enum', { enum: ['a', 1, null] }, ['a', 1, null], ['A', '1', false]], ['minimum, itself allowed; nothing said of a text', { minimum: 2 } as Schema, [2, 3, 'a'], [1, 1.99]], ['maximum', { maximum: 2 } as Schema, [2, -5, 'a'], [2.01, 3]],
    ['items, every one; an empty list has none', { type: 'array', items: { type: 'integer' } }, [[], [1, 2]], [['a'], [1, null]]],
    ['required', { type: 'object', properties: { a: {} }, required: ['a'] }, [{ a: null }, { a: 1, b: 2 }], [{}, { b: 1 }]],
    ['properties: one not required may be missing, one not named may be there', { type: 'object', properties: { a: { type: 'string' } } }, [{}, { a: 'x' }, { b: 1 }], [{ a: 1 }]],
    ['additionalProperties false', { type: 'object', properties: { a: {} }, additionalProperties: false }, [{}, { a: 1 }], [{ b: 1 }, { a: 1, toString: 1 }]],
  ])('%s', (_, s, good, bad) => { for (const v of good) expect(checkSchema(s, v), JSON.stringify(v)).toEqual([]); for (const v of bad) expect(checkSchema(s, v).length, JSON.stringify(v)).toBeGreaterThan(0); });
  it('says where, and names of every object do not count as fields', () => {
    const s: Schema = { type: 'object', required: ['toString', 'books'], properties: { toString: {}, books: { type: 'array', items: { type: 'object', properties: { year: { type: 'integer', maximum: 2030 } }, required: ['year'] } } } };
    expect(keywords(s, { books: [{ year: 2031 }, {}, { year: 'x' }, 5] })).toEqual(['toString:required', 'books[0].year:maximum', 'books[1].year:required', 'books[2].year:type', 'books[3]:type']);
    expect(checkSchema({ type: 'integer' }, 2.5)[0].message).toBe('要是整數，這裡是有小數的數字'); expect(checkSchema({ type: 'integer' }, '2')[0].message).toBe('要是整數，這裡是文字');
  });
  it('refuses a keyword it would pass over, and a schema that cannot be meant', () => {
    const bad = (s: object) => schemaProblems(s as Schema).join('; '); expect(bad({ type: 'object', properties: { a: { type: 'array', items: { enum: ['x'] } } }, required: ['a'], additionalProperties: false })).toBe('');
    for (const key of ['pattern', 'oneOf', 'format', '$ref', 'minLength']) expect(bad({ type: 'object', properties: { a: { type: 'string', [key]: 'x' } } })).toContain(`a: the keyword ${key} is not supported`);
    expect(bad({ type: 'text' })).toContain('no type text'); expect(bad({ type: 'object', required: ['a'] })).toContain('a is required and not among'); expect(bad({ type: 'integer', minimum: 3, maximum: 2 })).toContain('above maximum'); expect(bad({ type: 'string', enum: [1] })).toContain('not of the type'); expect(bad({ type: 'string', minimum: 1 })).toContain('type of numbers');
    expect(bad({ type: 'string', items: {} })).toContain('needs the type array'); expect(bad({ enum: ['a', 'a'] })).toContain('different single values'); expect(bad({ type: 'object', additionalProperties: {} })).toContain('true or false');
  });
  it('reads JSON only, and compares it by value', () => {
    expect(readJson('null')).toEqual({ value: null }); for (const t of ['', "{'a': 1}", '{"a": 1,}', '```json\n{}\n```', '{} ok', 'NaN']) expect(readJson(t), t).toBeUndefined();
    expect(sameJson({ a: [1, { b: null }], c: 2 }, { c: 2, a: [1, { b: null }] })).toBe(true); for (const [a, b] of [[{ a: 1 }, { b: 1 }], [[1, 2], [2, 1]], [[], {}], [null, {}], [1, '1']] as [Json, Json][]) expect(sameJson(a, b)).toBe(false);
  });
});
const S: SchemaExplorer = {
  view: 'schema', id: 's', title: 't', description: 'd', source: 'two cats', schema: { type: 'object', properties: { n: { type: 'integer' }, kind: { type: 'string', enum: ['cat', 'dog'] } }, required: ['n', 'kind'], additionalProperties: false }, expected: { n: 2, kind: 'cat' }, output: 'a',
  outputs: [{ id: 'a', label: 'a', way: 'prompt', text: 'Sure: {"n":2}', note: 'n' }, { id: 'b', label: 'b', way: 'json', text: '{"n":"2","color":"red"}', note: 'n' }, { id: 'c', label: 'c', way: 'constrained', text: '{"n":3,"kind":"cat"}', note: 'n' }, { id: 'd', label: 'd', way: 'constrained', text: '{"kind":"cat","n":2}', note: 'n' }, { id: 'e', label: 'e', way: 'constrained', text: '{"n":2,"ki', note: 'n', broken: 'limit' }],
};
describe('an answer', () => {
  it('is JSON, then by the schema, then right', () => {
    expect(S.outputs.map(o => { const v = judge(S, o.id); return [v.json, v.fits, v.right, v.wrong.join()]; })).toEqual([[false, false, false, ''], [true, false, false, ''], [true, true, false, 'n'], [true, true, true, ''], [false, false, false, '']]);
    expect(judge(S, 'b').faults.map(f => `${f.path}:${f.keyword}`)).toEqual(['kind:required', 'n:type', 'color:additionalProperties']); expect(() => judge(S, 'z')).toThrow('no output z');
  });
  it('the switches take a rule away and nothing else', () => {
    const faults = (required: boolean, closed: boolean) => judge(S, 'b', { required, closed }).faults.map(f => f.keyword); expect(faults(false, true)).toEqual(['type', 'additionalProperties']); expect(faults(true, false)).toEqual(['required', 'type']); expect(faults(false, false)).toEqual(['type']);
    expect(withSwitches(S.schema, { required: true, closed: true })).toEqual(S.schema); expect(S.schema.required).toEqual(['n', 'kind']);
  });
  it('refuses outputs that promise what their way does not give, or show too little', () => {
    const bad = (over: Partial<SchemaExplorer>) => schemaExplorerProblems({ ...S, ...over }).join('; '), output = (i: number, over: object) => S.outputs.map((o, k) => k === i ? { ...o, ...over } : o); expect(schemaExplorerProblems(S)).toEqual([]);
    expect(bad({ outputs: output(1, { text: 'no' }) })).toContain('a json answer that was not cut is JSON'); expect(bad({ outputs: output(2, { text: '{"n":3}' }) })).toContain('fits the schema'); expect(bad({ outputs: output(3, { broken: 'limit' }) })).toContain('nothing broke it');
    expect(bad({ outputs: S.outputs.slice(0, 3) })).toContain('do not show all four'); expect(bad({ expected: { n: 2 } })).toContain('the right answer does not fit'); expect(bad({ output: 'z' })).toContain('no output z'); expect(bad({ schema: { ...S.schema, pattern: 'x' } as Schema })).toContain('not supported');
  });
});
const C: ConstrainExplorer = {
  view: 'constrain', id: 'c', title: 't', description: 'd', prompt: 'p', schema: { type: 'object', properties: { kind: { type: 'string', enum: ['cat', 'dog'] } }, required: ['kind'] }, start: 'open',
  states: { open: { chances: [{ token: 'Sure', p: 0.6 }, { token: '{"kind":"', p: 0.4 }], next: { '{"kind":"': 'value' } }, value: { chances: [{ token: 'unsure', p: 0.5 }, { token: 'dog', p: 0.3 }, { token: 'cat', p: 0.2 }], next: { dog: 'close', cat: 'close' } }, close: { chances: [{ token: '"}', p: 0.9 }, { token: '",', p: 0.1 }], next: { '"}': DONE } } },
};
describe('constrained decoding', () => {
  it('leaves out what the format does not allow, and shares its chance among the rest', () => {
    const list = candidates(C, 'value'); expect(list.map(c => c.allowed)).toEqual([false, true, true]); expect(list.map(c => c.after)[0]).toBe(0); expect(list[1].after).toBeCloseTo(0.6, 12); expect(list[2].after).toBeCloseTo(0.4, 12);
    for (const id of Object.keys(C.states)) expect(candidates(C, id).reduce((s, c) => s + c.after, 0)).toBeCloseTo(1, 12); expect(() => candidates(C, 'toString')).toThrow('no state');
  });
  it('always ends as JSON, even where the model would rather not say; without it, the first word leaves the format', () => {
    expect(greedyWritten(C, true)).toEqual({ tokens: ['{"kind":"', 'dog', '"}'], text: '{"kind":"dog"}', state: DONE }); expect(greedyWritten(C, false)).toEqual({ tokens: ['Sure'], text: 'Sure', state: undefined });
    expect(written(C, ['{"kind":"', 'cat']).state).toBe('close'); expect(() => written(C, ['Sure', 'dog'])).toThrow('nothing comes after'); expect(() => written(C, ['dog'])).toThrow('not a candidate');
  });
  it('refuses a format that can get stuck, go round, or end as something else', () => {
    const bad = (states: object, over: Partial<ConstrainExplorer> = {}) => constrainProblems({ ...C, ...over, states: { ...C.states, ...states } }).join('; '); expect(constrainProblems(C)).toEqual([]);
    expect(bad({ value: { ...C.states.value, next: {} } })).toContain('no token is allowed'); expect(bad({ value: { ...C.states.value, next: { dog: 'value' } } })).toContain('does not end within'); expect(bad({ value: { ...C.states.value, next: { dog: 'close', unsure: 'close' } } })).toContain('is not JSON by the schema');
    expect(bad({ value: { ...C.states.value, next: { dog: 'nowhere' } } })).toContain('no state nowhere'); expect(bad({ extra: C.states.close })).toContain('extra is never reached'); expect(bad({ close: { chances: [{ token: '"}', p: 0.9 }], next: { '"}': DONE } } })).toContain('add up to 1');
    expect(bad({ open: { chances: [{ token: '{"kind":"', p: 1 }], next: { '{"kind":"': 'value' } }, value: { chances: [{ token: 'dog', p: 1 }], next: { dog: 'close' } } })).toContain('changes nothing'); expect(bad({}, { start: 'x' })).toContain('no state x');
  });
});
