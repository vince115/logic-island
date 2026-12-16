import { cosine } from '@/lib/llm/embedding';

/*
 * AE3 (docs/curriculum/AG0_AGENT_CAPABILITY.md §5), AG04: which tool is taken for a request, and what a tool gives back. The "model" only knows a
 * short list of words, each with a few numbers written for the lesson (示意資料): the words of a tool's name and description are added up, and the
 * tool most like the request is taken. A real model reads the whole text and the conversation; the page says so.
 */
export interface Wording { id: string; label: string; /** What the model reads. */ name: string; description: string }
export interface ChoiceTool { id: string; /** What it does, for the reader; the model does not see it. */ label: string; versions: readonly Wording[] }
export interface ToolSet { id: string; label: string; tools: readonly string[] }
export interface Wish { id: string; text: string; /** The tools that can do it: one in every set. */ right: readonly string[] }
/** Which wording each tool has, by their ids. */
export type Wordings = Readonly<Record<string, string>>;
export interface ChoiceData { topics: readonly string[]; /** In small letters; a number for each topic. */ words: Readonly<Record<string, readonly number[]>>; tools: readonly ChoiceTool[]; sets: readonly ToolSet[]; requests: readonly Wish[] }
export interface ChoiceExplorer extends ChoiceData { view: 'choice'; id: string; title: string; description: string; set: string; start: Wordings }

/** The words of the list that are in the text: the longest first, so that a part of a word already read does not count again. */
export function knownWords(x: ChoiceData, text: string): string[] {
  let left = text.toLowerCase();
  return Object.keys(x.words).sort((a, b) => b.length - a.length || (a < b ? -1 : 1)).filter(w => { if (!left.includes(w)) return false; left = left.replaceAll(w, '\n'); return true; }).sort((a, b) => text.toLowerCase().indexOf(a) - text.toLowerCase().indexOf(b));
}
const sumOf = (x: ChoiceData, text: string) => knownWords(x, text).reduce((sum, w) => sum.map((n, i) => n + x.words[w][i]), x.topics.map(() => 0));
const find = <T extends { id: string }>(list: readonly T[], id: string, what: string): T => { const found = list.find(i => i.id === id); if (!found) throw new Error(`no ${what} ${id}`); return found; };
export const wordingOf = (x: ChoiceData, versions: Wordings, tool: string): Wording => { const t = find(x.tools, tool, 'tool'), v = t.versions.find(k => k.id === versions[tool]); if (!v) throw new Error(`no wording ${versions[tool] ?? ''} of ${tool}`); return v; };
/** Nearer than this, two tools count as the same. */
export const SAME = 1e-9, LEAST_GAP = 0.001;
export interface Picked { /** The best first. */ scores: { tool: string; score: number }[]; /** None when nothing is alike or two are the same. */ tool: string | undefined; /** Between the first two. */ gap: number; right: boolean }
export function picked(x: ChoiceData, set: string, versions: Wordings, request: string): Picked {
  const { tools } = find(x.sets, set, 'set'), r = find(x.requests, request, 'request'), wanted = sumOf(x, r.text);
  const scores = tools.map(tool => { const v = wordingOf(x, versions, tool), has = sumOf(x, `${v.name} ${v.description}`); return { tool, score: has.some(n => n) && wanted.some(n => n) ? cosine(has, wanted) : 0 }; }).sort((a, b) => b.score - a.score);
  const gap = scores.length > 1 ? scores[0].score - scores[1].score : scores[0].score, tool = scores[0].score > 0 && gap > SAME ? scores[0].tool : undefined;
  return { scores, tool, gap: gap > SAME ? gap : 0, right: tool !== undefined && r.right.includes(tool) };
}
export const rightOnes = (x: ChoiceData, set: string, versions: Wordings) => x.requests.filter(r => picked(x, set, versions, r.id).right).length;
/** How many characters the model reads for the tools of a set. */
export const longOf = (x: ChoiceData, set: string, versions: Wordings) => find(x.sets, set, 'set').tools.reduce((n, t) => { const v = wordingOf(x, versions, t); return n + v.name.length + v.description.length; }, 0);
/** Every way the tools of a set may be worded. */
const everyWording = (x: ChoiceData, set: ToolSet) => set.tools.reduce<Wordings[]>((list, id) => list.flatMap(v => find(x.tools, id, 'tool').versions.map(w => ({ ...v, [id]: w.id }))), [{}]);

export const MAX_WORDINGS = 256;
export function choiceDataProblems(x: ChoiceData): string[] {
  const problems: string[] = [], fail = (what: string) => { if (!problems.includes(what)) problems.push(what); }, ids = (list: readonly { id: string }[], what: string) => { if (!list.length || new Set(list.map(i => i.id)).size !== list.length) fail(`the ${what} need different ids`); };
  ids(x.tools, 'tools'); ids(x.sets, 'sets'); ids(x.requests, 'requests'); for (const t of x.tools) ids(t.versions, `wordings of ${t.id}`);
  for (const [w, v] of Object.entries(x.words)) { if (v.length !== x.topics.length) fail(`${w} has ${v.length} numbers, not ${x.topics.length}`); else if (v.every(n => !n)) fail(`${w} says nothing`); if (v.some(n => !(n >= 0))) fail(`${w} has a number below 0`); if (!w.trim() || w !== w.toLowerCase()) fail(`${w} is not in small letters`); }
  for (const s of x.sets) { for (const t of s.tools) if (!x.tools.some(k => k.id === t)) fail(`no tool ${t}`); if (!s.tools.length || new Set(s.tools).size !== s.tools.length) fail(`set ${s.id} needs different tools`); }
  for (const t of x.tools) { if (!x.sets.some(s => s.tools.includes(t.id))) fail(`${t.id} is in no set`); for (const v of t.versions) { if (!/^[a-z][a-z0-9_]*$/.test(v.name)) fail(`${v.name} is no name for a tool`); if (![t.label, v.label, v.description].every(k => k.trim())) fail(`${t.id} has an empty text`); } }
  if (problems.length) return problems;
  for (const r of x.requests) {
    if (!knownWords(x, r.text).length) fail(`request ${r.id} has none of the words`);
    for (const s of x.sets) { const n = s.tools.filter(t => r.right.includes(t)).length; if (n !== 1) fail(`request ${r.id} has ${n} right tools in ${s.id}`); }
  }
  for (const s of x.sets) {
    const all = everyWording(x, s); if (all.length > MAX_WORDINGS) { fail(`set ${s.id} can be worded in more than ${MAX_WORDINGS} ways`); continue; }
    for (const v of all) for (const r of x.requests) { const { gap, tool } = picked(x, s.id, v, r.id); if (tool !== undefined && gap < LEAST_GAP) fail(`request ${r.id} in ${s.id} (${Object.values(v).join(', ')}) is a matter of less than ${LEAST_GAP}`); }
  }
  return problems;
}
export function choiceProblems(x: ChoiceExplorer): string[] {
  const problems = choiceDataProblems(x); if (problems.length) return problems;
  if (!x.sets.some(s => s.id === x.set)) return [`no set ${x.set}`];
  for (const t of x.tools) if (!t.versions.some(v => v.id === x.start[t.id])) problems.push(`no wording for ${t.id} to start with`);
  // One tool alone is always the one taken, which says nothing of its wording.
  const counts = x.sets.filter(s => s.tools.length > 1).flatMap(s => everyWording(x, s).map(v => rightOnes(x, s.id, v)));
  if (counts.every(n => n === x.requests.length)) problems.push('no wording goes wrong'); if (!counts.includes(x.requests.length)) problems.push('no wording is right for every request');
  return problems;
}

// ---- what a tool gives back ---------------------------------------------------------------------------------------
export interface OutputField { id: string; /** One value of it. */ sample: string; /** For one row, its name included. */ tokens: number }
export interface OutputData {
  /** The rows there are, and how many at most are given back: the choices. */ found: number; rows: readonly number[]; fields: readonly OutputField[];
  /** What the model has to do with them. `every`: only with every row that was found. */ questions: readonly { id: string; text: string; needs: readonly string[]; every?: true }[];
}
export interface OutputExplorer extends OutputData { view: 'output'; id: string; title: string; description: string; row: number; start: readonly string[] }
export function outputOf(x: OutputData, chosen: readonly string[], rows: number): { tokens: number; answers: string[] } {
  const unknown = chosen.find(id => !x.fields.some(f => f.id === id)); if (unknown !== undefined) throw new Error(`no field ${unknown}`); if (!x.rows.includes(rows)) throw new Error(`${rows} rows are not offered`);
  return { tokens: Math.min(rows, x.found) * x.fields.filter(f => chosen.includes(f.id)).reduce((n, f) => n + f.tokens, 0), answers: x.questions.filter(q => q.needs.every(n => chosen.includes(n)) && (!q.every || rows >= x.found)).map(q => q.id) };
}
export function outputDataProblems(x: OutputData): string[] {
  const problems: string[] = [], has = (id: string) => { if (!x.fields.some(f => f.id === id)) problems.push(`no field ${id}`); };
  if (new Set(x.fields.map(f => f.id)).size !== x.fields.length || new Set(x.questions.map(q => q.id)).size !== x.questions.length || new Set(x.rows).size !== x.rows.length) problems.push('two fields, questions or choices of rows are the same');
  if ([x.found, ...x.rows, ...x.fields.map(f => f.tokens)].some(n => !Number.isInteger(n) || n < 1)) problems.push('rows and tokens are whole numbers above 0');
  for (const q of x.questions) { if (!q.text.trim() || !q.needs.length) problems.push(`question ${q.id} needs a text and a field`); q.needs.forEach(has); }
  if (!problems.length && x.fields.every(f => x.questions.some(q => q.needs.includes(f.id)))) problems.push('every field is needed, so there is nothing to leave out');
  return problems;
}
export function outputProblems(x: OutputExplorer): string[] {
  const problems = outputDataProblems(x); if (!x.rows.includes(x.row)) problems.push(`${x.row} rows are not offered`);
  for (const id of x.start) if (!x.fields.some(f => f.id === id)) problems.push(`no field ${id}`);
  return problems;
}
export type AnyChoiceExplorer = ChoiceExplorer | OutputExplorer;
export const choicesProblems = (x: AnyChoiceExplorer) => x.view === 'choice' ? choiceProblems(x) : outputProblems(x);
