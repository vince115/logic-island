import { encode, bpeTableProblems, bytesToText, utf8, vocabulary, type BpeTable } from './bpe';

/*
 * LLM-2c (docs/curriculum/LLM0_LANGUAGE_MODEL_CAPABILITY.md §15.4 C), LLM08: a chat is a text with marks between the turns, only the
 * assistant's part of it is scored in instruction tuning, and a set of instructions can be looked over before it is used.
 * All of it is the lesson's own data (示意資料): no answer here was written by a model.
 */
export type Role = 'system' | 'user' | 'assistant';
export const ROLES: readonly Role[] = ['system', 'user', 'assistant'];
export interface ChatMessage { role: Role; content: string }
/** How the turns are put into one text. Each mark is one special token of the table. */
export interface ChatTemplate { id: string; label: string; open: Readonly<Record<Role, string>>; close: string }
export interface TemplateExplorer {
  view: 'template'; id: string; title: string; description: string;
  table: BpeTable; templates: ChatTemplate[]; template: string;
  messages: ChatMessage[];
}

/** One token of the chat: where it comes from, and whether instruction tuning scores it (its own place as the next token to guess). */
export interface ChatToken { id: number; spelling: string; role: Role; mark: boolean; scored: boolean }
/**
 * The chat as tokens. What a person typed is never read as a mark: 「<|assistant|>」 inside a message is spelled out in ordinary
 * tokens, or anybody could write the assistant's turn. The assistant's words and the mark that ends its turn are scored: it must learn to stop.
 * `reply` adds the assistant's opening mark, which is how a chat model is asked to go on.
 */
export function chatTokens(table: BpeTable, template: ChatTemplate, messages: readonly ChatMessage[], reply = false): ChatToken[] {
  const tokens = vocabulary(table).tokens, plain: BpeTable = { ...table, special: [] };
  const mark = (text: string, role: Role, scored = false): ChatToken => { const [id] = encode(table, text).ids; return { id, spelling: tokens[id].spelling, role, mark: true, scored }; };
  const out = messages.flatMap(({ role, content }) => {
    const scored = role === 'assistant';
    return [mark(template.open[role], role), ...encode(plain, content).ids.map((id): ChatToken => ({ id, spelling: tokens[id].spelling, role, mark: false, scored })), mark(template.close, role, scored)];
  });
  return reply ? [...out, mark(template.open.assistant, 'assistant')] : out;
}
/** The chat as the text a person would read. */
export const chatText = (template: ChatTemplate, messages: readonly ChatMessage[], reply = false) =>
  messages.map(m => `${template.open[m.role]}${m.content}${template.close}`).join('') + (reply ? template.open.assistant : '');

export function templateProblems(x: TemplateExplorer): string[] {
  const problems = bpeTableProblems(x.table); if (problems.length) return problems;
  const special = new Set(x.table.special ?? []);
  if (!x.templates.length) return ['there is no template'];
  if (new Set(x.templates.map(t => t.id)).size !== x.templates.length) problems.push('two templates have the same id');
  if (!x.templates.some(t => t.id === x.template)) problems.push(`no template ${x.template}`);
  for (const t of x.templates) {
    for (const m of [...ROLES.map(r => t.open[r]), t.close]) if (!special.has(m)) problems.push(`template ${t.id}: ${m} is not a special token of the table`);
    if (new Set([...ROLES.map(r => t.open[r]), t.close]).size !== ROLES.length + 1) problems.push(`template ${t.id} uses one mark twice`);
  }
  if (!x.messages.length) problems.push('there is no message');
  x.messages.forEach((m, i) => {
    if (!m.content.trim()) problems.push(`message ${i + 1} is empty`);
    if (m.role === 'system' && i) problems.push('the system message comes first');
    const before = x.messages[i - 1]?.role;
    if (m.role === 'assistant' && before !== 'user') problems.push(`message ${i + 1}: the assistant answers a user`);
    if (m.role === 'user' && before === 'user') problems.push(`message ${i + 1}: two user messages in a row`);
  });
  return problems;
}

/** The same prompt, answered twice: both answers are the course's own words, and the screen says so. */
export interface ComparedAnswer { label: string; text: string; note: string }
export interface CompareExplorer { view: 'compare'; id: string; title: string; description: string; cases: { id: string; label: string; prompt: string; answers: [ComparedAnswer, ComparedAnswer] }[] }
export function compareProblems(x: CompareExplorer): string[] {
  const problems: string[] = [];
  if (!x.cases.length) problems.push('there is no case');
  if (new Set(x.cases.map(c => c.id)).size !== x.cases.length) problems.push('two cases have the same id');
  for (const c of x.cases) {
    if (![c.label, c.prompt, ...c.answers.flatMap(a => [a.label, a.text, a.note])].every(t => t.trim())) problems.push(`case ${c.id} has an empty text`);
    if (c.answers[0].text === c.answers[1].text) problems.push(`case ${c.id}: both answers are the same`);
  }
  return problems;
}

export interface InstructionRow { id: string; kind: string; prompt: string; answer: string }
export interface DatasetExplorer { view: 'dataset'; id: string; title: string; description: string; rows: InstructionRow[] }
export const MAX_ROWS = 16;
/** Two prompts are the same when only spaces, case and the last punctuation differ. */
export const samePrompt = (text: string) => text.normalize('NFKC').toLowerCase().replace(/\s+/g, ' ').trim().replace(/[。.!?！？]+$/u, '').trim();
export interface RowNote { row: InstructionRow; /** The row it repeats. */ repeats?: string; empty: boolean }
export function lookOver(rows: readonly InstructionRow[]): RowNote[] {
  const first = new Map<string, string>();
  return rows.map(row => { const key = samePrompt(row.prompt), repeats = first.get(key); if (repeats === undefined) first.set(key, row.id); return { row, ...repeats === undefined ? {} : { repeats }, empty: !row.answer.trim() }; });
}
/** How many rows of each kind, the most first; kinds of the same size in the order they come. */
export function kindsOf(rows: readonly InstructionRow[]): { kind: string; count: number; share: number }[] {
  const counts = new Map<string, number>(); for (const r of rows) counts.set(r.kind, (counts.get(r.kind) ?? 0) + 1);
  return [...counts].map(([kind, count]) => ({ kind, count, share: count / rows.length })).sort((a, b) => b.count - a.count);
}
/** What is left when the repeated and the unanswered rows are taken out. */
export const cleaned = (rows: readonly InstructionRow[]) => lookOver(rows).filter(n => n.repeats === undefined && !n.empty).map(n => n.row);
export function datasetProblems(x: DatasetExplorer): string[] {
  const problems: string[] = [];
  if (!x.rows.length || x.rows.length > MAX_ROWS) problems.push(`a set has 1 to ${MAX_ROWS} rows`);
  if (new Set(x.rows.map(r => r.id)).size !== x.rows.length) problems.push('two rows have the same id');
  for (const r of x.rows) if (!r.kind.trim() || !r.prompt.trim()) problems.push(`row ${r.id} has no kind or no prompt`);
  if (x.rows.length && !cleaned(x.rows).length) problems.push('nothing is left of the set when it is cleaned');
  return problems;
}

/** What chat-explorer.tsx draws. */
export type ChatExplorer = TemplateExplorer | CompareExplorer | DatasetExplorer;
export const chatProblems = (x: ChatExplorer) => x.view === 'template' ? templateProblems(x) : x.view === 'compare' ? compareProblems(x) : datasetProblems(x);


/** A table in which every character of these texts is one token, so that a person can count them: each is put together from its bytes, the first two, then the next. */
export function characterTable(texts: readonly string[], special: string[] = []): BpeTable {
  const merges = new Map<string, [string, string]>();
  for (const c of new Set(texts.join(''))) {
    const bytes = utf8(c);
    for (let n = 2; n <= bytes.length; n++) { const pair: [string, string] = [bytesToText(bytes.slice(0, n - 1)), bytesToText(bytes.slice(n - 1, n))]; merges.set(pair.join(''), pair); }
  }
  return { merges: [...merges.values()], special };
}
