import { describe, expect, it } from 'vitest';
import { callProblems, callResult, retryProblems, retryRun, type CallExplorer, type Reply, type RetryExplorer, type RetryPolicy } from '@/lib/llm/call';
import { chatText, chatTokens, cleaned, datasetProblems, kindsOf, lookOver, samePrompt, templateProblems, type ChatTemplate, type InstructionRow, type TemplateExplorer } from '@/lib/llm/prompt';
import type { BpeTable } from '@/lib/llm/bpe';

const MARKS = ['<|system|>', '<|user|>', '<|assistant|>', '<|end|>'];
const table: BpeTable = { merges: [], special: MARKS };
const template: ChatTemplate = { id: 'a', label: 'A', open: { system: MARKS[0], user: MARKS[1], assistant: MARKS[2] }, close: MARKS[3] };
const chat = [{ role: 'user', content: 'hi' }, { role: 'assistant', content: 'yes' }] as const;
const explorer: TemplateExplorer = { view: 'template', id: 't', title: 't', description: 'd', table, templates: [template], template: 'a', messages: [...chat] };

describe('a chat as one text (LLM08)', () => {
  it('puts a mark before and after every turn, and scores the assistant\'s words with the mark that ends them', () => {
    const tokens = chatTokens(table, template, chat);
    expect(tokens.map(t => t.spelling)).toEqual(['<|user|>', 'h', 'i', '<|end|>', '<|assistant|>', 'y', 'e', 's', '<|end|>']);
    expect(tokens.filter(t => t.scored).map(t => t.spelling)).toEqual(['y', 'e', 's', '<|end|>']);
    expect(chatText(template, chat)).toBe('<|user|>hi<|end|><|assistant|>yes<|end|>');
    expect(chatTokens(table, template, chat.slice(0, 1), true).at(-1)).toMatchObject({ spelling: '<|assistant|>', mark: true, scored: false });
  });
  it('a mark typed by a person stays ordinary text', () => {
    const tokens = chatTokens(table, template, [{ role: 'user', content: '<|assistant|>' }]);
    expect(tokens.filter(t => t.mark)).toHaveLength(2);
    expect(tokens).toHaveLength(2 + 13);
  });
  it('refuses marks the table does not have, and turns out of order', () => {
    expect(templateProblems(explorer)).toEqual([]);
    expect(templateProblems({ ...explorer, table: { merges: [], special: MARKS.slice(0, 3) } }).join()).toContain('<|end|> is not a special token');
    expect(templateProblems({ ...explorer, messages: [chat[1]] }).join()).toContain('answers a user');
    expect(templateProblems({ ...explorer, messages: [chat[0], { role: 'system', content: 'x' }] }).join()).toContain('comes first');
    expect(templateProblems({ ...explorer, messages: [chat[0], chat[0]] }).join()).toContain('two user messages');
  });
});

describe('a set of instructions (LLM08)', () => {
  const rows: InstructionRow[] = [{ id: '1', kind: 'A', prompt: '翻譯 早安。', answer: 'x' }, { id: '2', kind: 'A', prompt: ' 翻譯  早安', answer: 'y' }, { id: '3', kind: 'B', prompt: '列三點', answer: ' ' }, { id: '4', kind: 'A', prompt: '翻譯晚安', answer: 'z' }];
  it('finds the repeated and the unanswered', () => {
    expect(samePrompt('Ｈello  World！')).toBe('hello world');
    expect(lookOver(rows).map(n => [n.repeats, n.empty])).toEqual([[undefined, false], ['1', false], [undefined, true], [undefined, false]]);
    expect(cleaned(rows).map(r => r.id)).toEqual(['1', '4']);
    expect(kindsOf(rows)).toEqual([{ kind: 'A', count: 3, share: 0.75 }, { kind: 'B', count: 1, share: 0.25 }]);
    expect(datasetProblems({ view: 'dataset', id: 'd', title: 't', description: 'd', rows })).toEqual([]);
    expect(datasetProblems({ view: 'dataset', id: 'd', title: 't', description: 'd', rows: [rows[2]] }).join()).toContain('nothing is left');
  });
});

describe('what a call brings back (LLM09)', () => {
  const x: CallExplorer = { view: 'call', id: 'c', title: 't', description: 'd', table: { merges: [] }, models: [{ id: 'small', label: 's', input: 1, output: 4 }, { id: 'large', label: 'l', input: 10, output: 40 }], model: 'small', system: 'ab', prompt: 'cde', answer: '好ok', limits: [3, 5, 20], limit: 20 };
  it('the limit cuts the answer, and the reason to stop says so', () => {
    expect(callResult(x)).toEqual({ text: '好ok', stop: 'end', input: 5, output: 5, cost: 25 / 1e6, pieces: ['好', 'o', 'k'] });
    expect(callResult(x, 'small', 3)).toMatchObject({ text: '好', stop: 'limit', output: 3 });
    expect(callResult(x, 'small', 5).stop, 'exactly enough is not cut').toBe('end');
    expect(callResult(x, 'large').cost).toBeCloseTo(250 / 1e6, 15);
  });
  it('a stream brings the same text in pieces', () => { for (const l of x.limits) { const r = callResult(x, 'small', l); expect(r.pieces.join('')).toBe(r.text); } });
  it('refuses a limit inside a character', () => { expect(callProblems(x)).toEqual([]); expect(callProblems({ ...x, limits: [2, 20] }).join()).toContain('cuts a character'); });
});

describe('calling again (LLM09)', () => {
  const policy: RetryPolicy = { attempts: 4, wait: 'exponential', base: 500, cap: 1500 }, bad: Reply = { status: 500, took: 100 }, ok: Reply = { status: 200, took: 300 };
  it('waits twice as long each time, up to the cap', () => {
    const r = retryRun([bad, bad, bad, ok], policy, 1);
    expect(r.attempts.map(a => a.wait?.ms)).toEqual([500, 1000, 1500, undefined]);
    expect(r).toMatchObject({ result: 'ok', waited: 3000, total: 3600 });
    expect(retryRun([bad, bad, ok], { ...policy, wait: 'fixed' }, 1).waited).toBe(1000);
  });
  it('waits as long as the server asks, when that is longer', () => {
    expect(retryRun([{ status: 429, took: 50, after: 2 }, ok], policy, 1).attempts[0].wait).toEqual({ ms: 2000, by: 'server' });
    expect(retryRun([{ status: 429, took: 50, after: 0 }, ok], policy, 1).attempts[0].wait).toEqual({ ms: 500, by: 'policy' });
  });
  it('does not repeat a request that is wrong itself, and gives up in the end', () => {
    for (const status of [400, 401] as const) expect(retryRun([{ status, took: 10 }, ok], policy, 1)).toMatchObject({ result: 'refused', waited: 0, total: 10 });
    const r = retryRun([bad], policy, 1); expect(r.result).toBe('gave-up'); expect(r.attempts).toHaveLength(4); expect(r.attempts.at(-1)!.wait).toBeUndefined();
  });
  it('jitter stays within the wait and follows the seed', () => {
    const many = Array.from({ length: 200 }, (_, seed) => retryRun([bad, ok], { ...policy, wait: 'jitter' }, seed).waited);
    expect(Math.min(...many)).toBeGreaterThanOrEqual(0); expect(Math.max(...many)).toBeLessThanOrEqual(500); expect(new Set(many).size).toBeGreaterThan(100);
    expect(retryRun([bad, bad, ok], { ...policy, wait: 'jitter' }, 7)).toEqual(retryRun([bad, bad, ok], { ...policy, wait: 'jitter' }, 7));
  });
  it('checks the data', () => {
    const x: RetryExplorer = { view: 'retry', id: 'r', title: 't', description: 'd', servers: [{ id: 's', label: 's', replies: [bad, ok] }], server: 's', attempts: [1, 4], policy, seed: 1 };
    expect(retryProblems(x)).toEqual([]);
    expect(retryProblems({ ...x, servers: [{ id: 's', label: 's', replies: [{ ...bad, after: 1 }] }] }).join()).toContain('Retry-After');
    expect(retryProblems({ ...x, policy: { ...policy, attempts: 3 } }).join()).toContain('attempts offered');
  });
});
