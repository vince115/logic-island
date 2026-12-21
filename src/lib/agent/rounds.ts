import { MIN_GAP, ranked, vectorOf, wordListProblems, type Passage, type WordList } from '@/lib/llm/retrieval';

/*
 * AE `rounds` (docs/curriculum/AG0_AGENT_CAPABILITY.md §5, "H 加一個多輪的檢視"; AG10): an agent that decides whether to look something up, in which of three
 * places, whether what came back is enough, and how to ask again; and the same question put to a pipeline that looks once, in the documents, and answers.
 * This file only reads src/lib/llm/retrieval.ts (the ranking of H, LLM14), and changes nothing in it.
 *
 * The places, the word list and every wording are the course's own (示意資料): no model chose them. What each look brings back, whether it holds the thing that is
 * needed, how often the agent looked, what it read, and what became of the question are worked out here and never written down. The rules are a table: what is
 * known so far -> the next look. The same settings give the same run every time.
 */
/** `docs` and `web` are searched by the likeness of their words; `table` is read by a row and a column, written `row/column`. */
export type RoundsTool = { id: string; kind: 'docs' | 'web'; label: string; passages: Passage[] } | { id: string; kind: 'table'; label: string; columns: string[]; rows: { key: string; cells: Readonly<Record<string, string>> }[] };
/** `evidence` is what an item has to say, word for word. A need without one cannot be met by anything: nobody has it. `ask` are the wordings, the first one first. */
export interface RoundsNeed { fact: string; tool: string; ask: string[]; evidence?: string; /** What an answer says when it has this. */ claim: string;
  /** What an answer says when it is written without it: a sentence, and the words of the best passage that it leans on, if there are any. */ guess?: { text: string; says?: string } }
export interface RoundsQuestion { id: string; text: string; /** What has to be known to answer; nothing when the model can answer without looking anything up. */ needs: RoundsNeed[] }
export interface RoundsSettings {
  /** When what came back is not it, ask in other words. */ rewrite: boolean; /** After a look, decide whether there is enough; otherwise answer at once. */ judge: boolean;
  route: 'pick' | 'docs'; /** What needs nothing is answered without looking. */ skip: 'self' | 'always'; /** The most looks. */ most: number;
}
export type RoundsSwitch = keyof RoundsSettings;
export interface RoundsData {
  tools: RoundsTool[]; list: WordList; /** How many passages a look brings back. */ k: number; /** The instruction and the question, read at every call. */ base: number; /** What the model writes to ask for a look. */ step: number;
  /** What it writes as its answer. */ reply: number; /** Tokens for each character of what comes back. */ perChar: number; questions: RoundsQuestion[]; settings: RoundsSettings; limits: number[];
}
export interface RoundsExplorer extends RoundsData { view: 'rounds'; id: string; title: string; description: string; question: string; switches: RoundsSwitch[] }

export interface Hit { id: string; text: string; score?: number }
export interface RoundsEvent { round: number; /** What the look is for. Nothing when it is not for a need. */ need?: string; tool: string; query: string; hits: Hit[]; found: boolean; /** What comes back, in tokens. */ tokens: number }
/** Why it answers: it did not look; it has what it needs; it looked once and answered; every wording is used up; the most looks are done. */
export type Stop = 'direct' | 'enough' | 'once' | 'nothing' | 'limit';
export const STOP_WORDS: Readonly<Record<Stop, string>> = { direct: '不用查，直接回答', enough: '資料夠了', once: '查一次就回答', nothing: '能換的問法都用完了', limit: '到了最多的次數' };
/** What became of a question. */
export type RoundsOutcome = 'right' | 'partial' | 'unsupported' | 'missed' | 'declined';
export const OUTCOME_WORDS: Readonly<Record<RoundsOutcome, string>> = { right: '答對，而且有根據', partial: '只查到一部分，卻照樣回答', unsupported: '沒有查到答案，卻照樣回答', missed: '沒有查到，照實說（資料裡其實有）', declined: '資料裡沒有，照實說' };
export const CORRECT: Readonly<Record<RoundsOutcome, boolean>> = { right: true, partial: false, unsupported: false, missed: false, declined: true };
/** Whether the passage a sentence names says what the sentence says. */
export type Backing = 'says-so' | 'does-not' | 'none';
export const BACKING_WORDS: Readonly<Record<Backing, string>> = { 'says-so': '那一筆真的這樣寫', 'does-not': '那一筆沒有這樣寫', none: '沒有查到任何東西' };
export interface RoundsClaim { need: string; text: string; cites?: string; support: Backing }
export type Way = 'fixed' | 'agent';
export interface RoundsRun {
  way: Way; question: string; events: RoundsEvent[]; /** The facts that were found. */ known: string[]; stop: Stop; outcome: RoundsOutcome; right: boolean; searches: number; calls: number;
  /** What the model reads at each call, in tokens. */ inputs: number[]; tokens: number; claims: RoundsClaim[];
}

const tokensOf = (x: RoundsData, text: string) => Math.ceil(text.length * x.perChar), fail = (what: string): never => { throw new Error(what); };
const toolOf = (x: RoundsData, id: string) => x.tools.find(t => t.id === id) ?? fail(`no tool ${id}`), questionOf = (x: RoundsData, id: string) => x.questions.find(q => q.id === id) ?? fail(`no question ${id}`);
const firstDocs = (x: RoundsData) => x.tools.find(t => t.kind === 'docs') ?? fail('no documents');
/** One look. A table is read by `row/column`; the others bring back the best passages for the words. */
export function search(x: RoundsData, tool: RoundsTool, query: string): Hit[] {
  if (tool.kind !== 'table') return ranked(x.list, tool.passages, query).slice(0, x.k).map(h => ({ id: h.passage.id, text: h.passage.text, score: h.score }));
  const [key, column, ...more] = query.split('/'), row = tool.rows.find(r => r.key === key);
  if (column === undefined || more.length) return [{ id: `${tool.id}:format`, text: '要寫成「列/欄」' }];
  if (!row) return [{ id: `${tool.id}:none`, text: `查無「${key}」這一列` }];
  if (!tool.columns.includes(column)) return [{ id: `${tool.id}:none`, text: `查無「${column}」這一欄` }];
  return [{ id: `${tool.id}:${key}/${column}`, text: `${key}，${column}：${row.cells[column]}` }];
}
const hasEvidence = (n: RoundsNeed, hits: readonly Hit[]) => n.evidence !== undefined && hits.some(h => h.text.includes(n.evidence!));
function look(x: RoundsData, round: number, need: RoundsNeed | undefined, tool: RoundsTool, query: string): RoundsEvent {
  const hits = search(x, tool, query); return { round, ...need ? { need: need.fact } : {}, tool: tool.id, query, hits, found: need ? hasEvidence(need, hits) : false, tokens: hits.reduce((n, h) => n + tokensOf(x, h.text), 0) };
}
function finish(x: RoundsData, way: Way, q: RoundsQuestion, events: RoundsEvent[], known: Set<string>, stop: Stop, decides: boolean): RoundsRun {
  const all = q.needs.every(n => known.has(n.fact)), answerable = q.needs.every(n => n.evidence !== undefined);
  const outcome: RoundsOutcome = all ? 'right' : stop === 'once' ? known.size ? 'partial' : 'unsupported' : answerable ? 'missed' : 'declined';
  // What the model reads: the instruction, then everything that has come back so far. A pipeline that looks first has no call that asks for a look.
  const inputs: number[] = []; let read = x.base; if (decides) for (const e of events) { inputs.push(read); read += e.tokens; } else read += events.reduce((n, e) => n + e.tokens, 0);
  inputs.push(read);
  const shown = events.flatMap(e => e.hits), claims = q.needs.flatMap((n): RoundsClaim[] => {
    // Said with a source when it was found; said anyway, with the best passage of the last look, when the model answers without having it; not said at all when it says it could not find.
    const source = known.has(n.fact) ? shown.find(h => n.evidence !== undefined && h.text.includes(n.evidence)) : stop === 'once' ? events.at(-1)?.hits[0] : undefined;
    if (!all && stop !== 'once') return []; if (!known.has(n.fact) && stop !== 'once') return [];
    const said = known.has(n.fact) ? n.evidence : n.guess?.says;
    return [{ need: n.fact, text: known.has(n.fact) ? n.claim : n.guess?.text ?? n.claim, ...source ? { cites: source.id } : {}, support: !source ? 'none' : said !== undefined && source.text.includes(said) ? 'says-so' : 'does-not' }];
  });
  return { way, question: q.id, events, known: [...known], stop, outcome, right: CORRECT[outcome], searches: events.length, calls: inputs.length, inputs, tokens: inputs.reduce((n, v) => n + v, 0) + (decides ? events.length * x.step : 0) + x.reply, claims };
}
/** One look in the documents with the question as it stands, then the answer, whatever came back. */
export function fixedRun(x: RoundsData, questionId: string): RoundsRun {
  const q = questionOf(x, questionId), event = look(x, 1, undefined, firstDocs(x), q.text), known = new Set(q.needs.filter(n => hasEvidence(n, event.hits)).map(n => n.fact));
  return finish(x, 'fixed', q, [{ ...event, found: known.size > 0 }], known, 'once', false);
}
/** The agent: it looks while something that is needed is not known, as often as the settings allow. */
export function roundsRun(x: RoundsData, questionId: string, settings: Partial<RoundsSettings> = {}): RoundsRun {
  const set = { ...x.settings, ...settings }, q = questionOf(x, questionId), events: RoundsEvent[] = [], known = new Set<string>(), tries: Record<string, number> = {};
  let stop: Stop = 'limit';
  if (!q.needs.length) {
    if (set.skip === 'self') stop = 'direct'; else { events.push(look(x, 1, undefined, firstDocs(x), q.text)); stop = set.judge ? 'enough' : 'once'; }
  } else {
    while (events.length < set.most) {
      const need = q.needs.find(n => !known.has(n.fact)); if (!need) { stop = 'enough'; break; }
      const at = tries[need.fact] ?? 0; if (set.rewrite && at >= need.ask.length) { stop = 'nothing'; break; }
      tries[need.fact] = at + 1; const event = look(x, events.length + 1, need, set.route === 'pick' ? toolOf(x, need.tool) : firstDocs(x), need.ask[set.rewrite ? at : 0]); events.push(event); if (event.found) known.add(need.fact);
      if (!set.judge) { stop = 'once'; break; }
    }
    if (stop === 'limit' && q.needs.every(n => known.has(n.fact))) stop = 'enough';
  }
  return finish(x, 'agent', q, events, known, stop, true);
}
export const roundsWay = (x: RoundsData, way: Way, questionId: string, settings: Partial<RoundsSettings> = {}) => way === 'fixed' ? fixedRun(x, questionId) : roundsRun(x, questionId, settings);
export function roundsTotals(x: RoundsData, way: Way, settings: Partial<RoundsSettings> = {}) {
  const runs = x.questions.map(q => roundsWay(x, way, q.id, settings)); return { right: runs.filter(r => r.right).length, searches: runs.reduce((n, r) => n + r.searches, 0), calls: runs.reduce((n, r) => n + r.calls, 0), tokens: runs.reduce((n, r) => n + r.tokens, 0) };
}

/** The switches, as the explorer and the lesson's exercises name them. */
export const ROUNDS_FIELDS = [
  { id: 'rewrite', label: '沒查到想要的時候', options: [['yes', '換個問法再查'], ['no', '用同樣的問法再查']] }, { id: 'judge', label: '查完一次以後', options: [['yes', '先判斷資料夠不夠'], ['no', '直接回答']] },
  { id: 'route', label: '用哪個工具', options: [['pick', '依問題選：文件、資料表或網頁'], ['docs', '一律查文件']] }, { id: 'skip', label: '不需要資料的問題', options: [['self', '直接回答'], ['always', '也先查一次']] },
] as const satisfies readonly { id: RoundsSwitch; label: string; options: readonly (readonly [string, string])[] }[];
/** A setting as a text, and back. */
export const roundsText = (set: RoundsSettings, id: RoundsSwitch): string => id === 'rewrite' || id === 'judge' ? set[id] ? 'yes' : 'no' : String(set[id]);
export const roundsWith = (id: RoundsSwitch, value: string): Partial<RoundsSettings> => id === 'rewrite' || id === 'judge' ? { [id]: value === 'yes' } : id === 'most' ? { most: Number(value) } : { [id]: value };
export const ROUNDS_SWITCHES: readonly RoundsSwitch[] = ['rewrite', 'judge', 'route', 'skip', 'most'];

const lookups = (x: RoundsData, n: RoundsNeed) => n.ask.map(query => ({ query, hits: search(x, toolOf(x, n.tool), query) }));
/** What is wrong with the places, the questions and the wordings. */
export function roundsDataProblems(x: RoundsData): string[] {
  const problems: string[] = [], fail1 = (what: string) => { if (!problems.includes(what)) problems.push(what); }, again = (list: readonly string[]) => new Set(list).size !== list.length;
  const items = x.tools.flatMap(t => t.kind === 'table' ? t.rows.map(r => `${t.id}:${r.key}`) : t.passages.map(p => p.id));
  if (again(x.tools.map(t => t.id)) || again(items)) fail1('two items have the same id'); if (again(x.questions.map(q => q.id))) fail1('two questions have the same id'); if (!x.tools.some(t => t.kind === 'docs')) fail1('there are no documents to look in');
  const list = wordListProblems(x.list); if (list.length) return [...problems, ...list];
  if (!Number.isInteger(x.k) || x.k < 1 || ![x.base, x.step, x.reply, x.perChar].every(v => Number.isFinite(v) && v > 0)) fail1('k is a whole number from 1, and the tokens are above 0');
  if (x.limits.some((n, i) => !Number.isInteger(n) || n < 1 || (i > 0 && n <= x.limits[i - 1]))) fail1('the limits are whole numbers that go up, from 1'); if (!x.limits.includes(x.settings.most)) fail1('the most is one of the limits');
  for (const t of x.tools) {
    if (t.kind === 'table') { if (t.rows.some(r => t.columns.some(c => r.cells[c] === undefined))) fail1(`the table ${t.id} has an empty cell`); }
    else { for (const p of t.passages) if (!vectorOf(x.list, p.title + p.text)) fail1(`passage ${p.id} has no word of the list`); if (t.passages.length <= x.k) fail1(`${t.id} has no passage to leave out`); }
  }
  const text = (t: RoundsTool) => t.kind === 'table' ? t.rows.flatMap(r => t.columns.map(c => `${r.key}，${c}：${r.cells[c]}`)) : t.passages.map(p => p.text);
  for (const q of x.questions) {
    if (!q.text.trim()) fail1(`question ${q.id} has no text`);
    for (const n of q.needs) {
      const at = `question ${q.id}`; if (!x.tools.some(t => t.id === n.tool)) { fail1(`${at}: no tool ${n.tool}`); continue; }
      if (!n.ask.length || n.ask.some(a => !a.trim())) fail1(`${at}: ${n.fact} has no wording`); if (!n.claim.trim() || n.guess?.text.trim() === '') fail1(`${at}: ${n.fact} has no sentence`);
      if (n.evidence !== undefined && (!n.evidence.trim() || x.tools.flatMap(t => text(t).filter(s => s.includes(n.evidence!)).map(() => t.id)).join() !== n.tool)) fail1(`${at}: the evidence of ${n.fact} is in one item of ${n.tool}, word for word, and in no other`);
    }
  }
  if (problems.length) return problems;
  // Every look at a ranking has a passage that is clearly better than the next one, at the place where the lookup is cut (where nothing at all is like the words, what is taken is only the first ones written).
  const rank = (query: string, t: RoundsTool, at: string) => { if (t.kind === 'table') return; if (!vectorOf(x.list, query)) { fail1(`${at}: “${query}” has no word of the list`); return; } const all = ranked(x.list, t.passages, query); if (all[x.k - 1].score > 0 && all[x.k - 1].score - all[x.k].score < MIN_GAP) fail1(`${at}: the passages at ${x.k} and ${x.k + 1} score almost the same for “${query}”`); };
  const docs = firstDocs(x);
  for (const q of x.questions) {
    rank(q.text, docs, `question ${q.id}`);
    for (const n of q.needs) {
      const t = toolOf(x, n.tool), found = lookups(x, n).map(l => hasEvidence(n, l.hits)); for (const l of lookups(x, n)) rank(l.query, t, `question ${q.id}`);
      if (n.evidence === undefined) { if (found.some(Boolean)) fail1(`question ${q.id}: ${n.fact} has no evidence, and a wording finds it`); continue; }
      if (!found.at(-1)) fail1(`question ${q.id}: the last wording of ${n.fact} does not find its evidence`); if (found.slice(0, -1).some(Boolean)) fail1(`question ${q.id}: a wording of ${n.fact} before the last one finds its evidence already`);
    }
  }
  return problems;
}
const ways = (x: RoundsData): Partial<RoundsSettings>[] => [true, false].flatMap(rewrite => [true, false].flatMap(judge => (['pick', 'docs'] as const).flatMap(route => (['self', 'always'] as const).flatMap(skip => x.limits.map(most => ({ rewrite, judge, route, skip, most }))))));
export function roundsProblems(x: RoundsExplorer): string[] {
  const problems = roundsDataProblems(x); if (!x.questions.some(q => q.id === x.question)) problems.push(`no question ${x.question}`); if (new Set(x.switches).size !== x.switches.length) problems.push('a switch is offered twice'); if (problems.length) return problems;
  const answerable = x.questions.filter(q => q.needs.every(n => n.evidence !== undefined)), top = Math.max(...x.limits), best = { rewrite: true, judge: true, route: 'pick', skip: 'self', most: top } as const;
  if (x.questions.some(q => roundsRun(x, q.id, best).outcome !== (answerable.includes(q) ? 'right' : 'declined'))) problems.push('the best settings do not answer every question rightly');
  if (x.questions.every(q => fixedRun(x, q.id).right)) problems.push('one look answers every question'); if (!x.questions.some(q => fixedRun(x, q.id).right)) problems.push('one look answers no question');
  if (!x.questions.some(q => roundsRun(x, q.id, best).searches >= 2)) problems.push('no question needs a second look');
  const all = ways(x), summary = (w: Partial<RoundsSettings>) => JSON.stringify(x.questions.map(q => { const r = roundsRun(x, q.id, w); return [r.outcome, r.searches, r.tokens]; }));
  for (const s of x.switches) { const values = [...new Set(all.map(w => JSON.stringify(w[s])))]; if (!all.some(w => values.some(v => summary(w) !== summary({ ...w, [s]: JSON.parse(v) })))) problems.push(`the switch ${s} changes nothing`); }
  return problems;
}
