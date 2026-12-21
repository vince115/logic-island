import { DONE, type ConstrainExplorer, type SchemaExplorer } from '@/lib/llm/structured';
import type { ToolExplorer } from '@/lib/llm/tool';

/* Small explorers of ENG-LLM-F and ENG-LLM-G, for the tests of the engines and of the pages. */
export const SCHEMA: SchemaExplorer = {
  view: 'schema', id: 's', title: 't', description: 'd', source: 'two cats', schema: { type: 'object', properties: { n: { type: 'integer' }, kind: { type: 'string', enum: ['cat', 'dog'] } }, required: ['n', 'kind'], additionalProperties: false }, expected: { n: 2, kind: 'cat' }, output: 'a',
  outputs: [{ id: 'a', label: 'a', way: 'prompt', text: 'Sure: {"n":2}', note: 'n' }, { id: 'b', label: 'b', way: 'json', text: '{"n":"2","color":"red"}', note: 'n' }, { id: 'c', label: 'c', way: 'constrained', text: '{"n":3,"kind":"cat"}', note: 'n' }, { id: 'd', label: 'd', way: 'constrained', text: '{"kind":"cat","n":2}', note: 'n' }, { id: 'e', label: 'e', way: 'constrained', text: '{"n":2,"ki', note: 'n', broken: 'limit' }],
};
export const FORMAT: ConstrainExplorer = {
  view: 'constrain', id: 'c', title: 't', description: 'd', prompt: 'p', schema: { type: 'object', properties: { kind: { type: 'string', enum: ['cat', 'dog'] } }, required: ['kind'] }, start: 'open',
  states: { open: { chances: [{ token: 'Sure', p: 0.6 }, { token: '{"kind":"', p: 0.4 }], next: { '{"kind":"': 'value' } }, value: { chances: [{ token: 'unsure', p: 0.5 }, { token: 'dog', p: 0.3 }, { token: 'cat', p: 0.2 }], next: { dog: 'close', cat: 'close' } }, close: { chances: [{ token: '"}', p: 0.9 }, { token: '",', p: 0.1 }], next: { '"}': DONE } } },
};
const request = (id: string, args: string, name = 'find_book') => ({ id, name, arguments: args });
export const TOOL: ToolExplorer = {
  view: 'tool', id: 't', title: 't', description: 'd', key: 'code', rows: { A1: { title: 'Cats', left: 2 } }, case: 'ok',
  tool: { name: 'find_book', description: 'd', parameters: { type: 'object', properties: { code: { type: 'string' }, days: { type: 'integer', minimum: 1, maximum: 14 } }, required: ['code'], additionalProperties: false } },
  cases: [
    { id: 'ok', label: 'ok', question: 'A1?', request: request('r1', '{"code":"A1"}'), answer: '2 left' }, { id: 'none', label: 'none', question: 'B7?', request: request('r2', '{"code":"B7"}'), answer: 'no B7' },
    { id: 'far', label: 'far', question: 'A1, 90 days?', request: request('r3', '{"code":"A1","days":90}'), answer: 'at most 14 days' }, { id: 'kind', label: 'kind', question: 'q', request: request('r4', '{"code":5,"sort":"x"}'), answer: 'a' },
    { id: 'cut', label: 'cut', question: 'q', request: request('r5', '{"code":"A'), answer: 'a' }, { id: 'other', label: 'other', question: 'q', request: request('r6', '{}', 'delete_book'), answer: 'a' }, { id: 'proto', label: 'proto', question: 'q', request: request('r7', '{"code":"toString"}'), answer: 'a' },
  ],
};
