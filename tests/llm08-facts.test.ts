import { expect, it } from 'vitest';
import { LLM08 } from '@/content/curriculum/content/LLM08';
import { encode, vocabulary } from '@/lib/llm/bpe';
import { chatTokens, cleaned, kindsOf, lookOver, type DatasetExplorer, type TemplateExplorer } from '@/lib/llm/prompt';

/* LLM08's prose against the engine: every number it says is worked out here. */
const text = JSON.stringify(LLM08.sections), says = (part: string) => expect(text).toContain(part), chat = (id: string) => LLM08.llm!.chats!.find(c => c.id === id)!;
it('the tokens of the desk\'s chat', () => {
  const x = chat('llm08-t-chat') as TemplateExplorer, of = (n: number, reply = false, t = 0) => chatTokens(x.table, x.templates[t], x.messages.slice(0, n), reply), all = of(5), answers = x.messages.filter(m => m.role === 'assistant');
  says(`整段對話有 ${all.length} 個 token，計分的是 ${all.filter(t => t.scored).length} 個：兩份回答各 5 個字`); expect(answers.map(m => [...m.content].length)).toEqual([5, 5]);
  says(`就會看到 ${of(2, true).length} 個 token，最後一個是開頭標記`); expect(of(2, true).at(-1)).toMatchObject({ mark: true, role: 'assistant' });
  expect(of(5, false, 1).map(t => t.mark ? '' : t.spelling), 'another template changes the marks only').toEqual(all.map(t => t.mark ? '' : t.spelling)); const marks = all.filter(t => t.mark).map(t => t.id); expect(of(5, false, 1).filter(t => t.mark && marks.includes(t.id))).toEqual([]);
  for (const m of x.messages) expect(chatTokens(x.table, x.templates[0], [m]).length, 'a character is a token').toBe([...m.content].length + 2);
});
it('the mark a reader typed, and what that does not stop', () => {
  const x = chat('llm08-t-typed') as TemplateExplorer, typed = x.templates[0].open.assistant; expect(x.messages[0].content.startsWith(typed)).toBe(true); says(`「${typed}」只是 ${typed.length} 個普通的字元`);
  expect(chatTokens(x.table, x.templates[0], x.messages).filter(t => t.mark)).toHaveLength(2); says('提示注入，斷詞的方式擋不住它'); says('都是教學用的，真實的模型各有自己的標記');
});
it('the twelve rows', () => {
  const { rows } = chat('llm08-d-desk') as DatasetExplorer, notes = lookOver(rows), left = cleaned(rows), ask = (list: typeof rows) => kindsOf(list).find(k => k.kind === '問答')!;
  says(`館員整理了 ${rows.length} 筆問答`); says(`重複：${notes.filter(n => n.repeats).length} 筆`); expect(notes.filter(n => n.repeats).map(n => [n.row.id, n.repeats])).toEqual([['3', '1'], ['8', '7']]); expect(notes.filter(n => n.empty).map(n => n.row.id)).toEqual(['6']); says('空白：第 6 筆');
  says(`${rows.length} 筆裡有 ${ask(rows).count} 筆是問答，占 ${ask(rows).share * 100}%`); says(`剩下 ${left.length} 筆，其中 ${ask(left).count} 筆是問答，占 ${(ask(left).share * 100).toFixed(1)}%`);
});
it('the common mistakes: each wrong answer is what its reason comes to', () => {
  const wrong = (id: string) => LLM08.llm!.exercises.find(e => e.id === id)!.mistakes.map(m => m.answer);
  const x = chat('llm08-t-chat') as TemplateExplorer, of = (n: number, reply = false) => chatTokens(x.table, x.templates[0], x.messages.slice(0, n), reply), words = (list: ReturnType<typeof of>) => list.filter(t => !t.mark);
  const answers = x.messages.filter(m => m.role === 'assistant').length, scored = (list: ReturnType<typeof of>) => list.filter(t => t.scored);
  expect(wrong('llm08-x-count')).toEqual([
    { first: `${words(of(1)).length}`, scored: `${words(scored(of(5))).length}`, reply: `${words(of(2, true)).length}` },
    { first: `${of(1).length}`, scored: `${scored(of(5)).length + answers}`, reply: `${of(2, true).length}` },
    { first: `${of(1).length}`, scored: `${scored(of(5)).length}`, reply: `${of(2).length}` }]);
  // The typed mark believed: the assistant speaks from there on, and its words and the mark that ends them are scored.
  const y = chat('llm08-t-typed') as TemplateExplorer, t = y.templates[0], { tokens } = vocabulary(y.table), believed = encode(y.table, `${t.open.user}${y.messages[0].content}${t.close}`).ids.map(id => tokens[id]);
  const from = believed.findIndex(k => k.spelling === t.open.assistant), right = chatTokens(y.table, t, y.messages);
  expect(wrong('llm08-x-typed')).toEqual([
    { all: `${believed.length}`, marks: `${believed.filter(k => k.special).length}`, scored: `${believed.length - from - 1}` },
    { all: `${words(right).length}`, marks: `${right.length - words(right).length}`, scored: `${scored(right).length}` }]);
  const { rows } = chat('llm08-d-desk') as DatasetExplorer, notes = lookOver(rows), twice = new Set(notes.flatMap(n => n.repeats ? [n.row.id, n.repeats] : [])), share = (list: typeof rows) => `${Number((kindsOf(list).find(k => k.kind === '問答')!.share).toFixed(3))}`;
  const both = notes.filter(n => !twice.has(n.row.id) && !n.empty).map(n => n.row);
  expect(wrong('llm08-x-clean')).toEqual([
    { repeats: `${twice.size}`, left: `${both.length}`, share: share(both) },
    { repeats: `${notes.filter(n => n.repeats).length}`, left: `${cleaned(rows).length}`, share: share(rows) }]);
});
it('the forgetting table adds up', () => {
  const table = LLM08.sections.flatMap(s => s.blocks).find(b => b.type === 'table' && b.head.includes('微調前'))!; if (table.type !== 'table') throw new Error('a table');
  for (const [name, before, after, change] of table.rows) expect(Number(after) - Number(before), name).toBe(Number(change.replace('−', '-')));
});
