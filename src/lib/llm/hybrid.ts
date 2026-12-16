import { log } from '@/lib/ml/strict';
import { cosine } from './embedding';
import { MIN_GAP, vectorOf, wordListProblems, type Passage, type WordList } from './retrieval';

/*
 * ENG-LLM-H (docs/curriculum/LLM10_APPLICATION_ENGINES.md §5 H), LLM17: the same passages ranked by their words (BM25) and by their vectors,
 * the two put together by rank (RRF), and the first few put in order again by a reranker whose scores are the course's own (示意資料). BM25 as
 * Lucene has it, with Elasticsearch's k1 and b; RRF with the constant of Cormack et al. 2009. A word is found by the longest match in the word
 * list and `terms`: names and codes that the vectors know nothing about.
 */
export const K1 = 1.2, B = 0.75, RRF_K = 60;
export const HYBRID_WAYS = ['bm25', 'vector', 'rrf', 'rerank'] as const;
export type HybridWay = typeof HYBRID_WAYS[number];
export const HYBRID_WORDS: Readonly<Record<HybridWay, string>> = { bm25: '關鍵字（BM25）', vector: '向量', rrf: '融合（RRF）', rerank: '重排序' };
export interface HybridQuestion {
  id: string; label: string; text: string; /** The passage that answers it. */ answer: string; /** What the reranker gives each passage for this text, 0 to 1. */ scores: { [passage: string]: number };
  /** The same question put so that it can be looked up, and what the reranker gives for that. */ rewritten?: { text: string; scores: { [passage: string]: number } };
}
export interface HybridExplorer {
  view: 'hybrid'; id: string; title: string; description: string; list: WordList; terms: string[]; passages: Passage[];
  questions: HybridQuestion[]; question: string; way: HybridWay; /** How many the reranker sees, and how many are kept. */ candidates: number; k: number;
}

/** The words of a text for BM25, the longest match first. */
export function termsOf(list: WordList, terms: readonly string[], text: string): string[] {
  const all = [...new Set([...Object.keys(list.words), ...terms])].sort((a, b) => b.length - a.length || (a < b ? -1 : 1)), found: string[] = [];
  for (let i = 0; i < text.length;) { const w = all.find(t => text.startsWith(t, i)); if (w) { found.push(w); i += w.length; } else i++; }
  return found;
}
/** BM25 of each document for a query: rare words weigh more, the same word again adds less and less, and a long document needs more of them. */
export function bm25(documents: readonly (readonly string[])[], query: readonly string[], k1 = K1, b = B): number[] {
  const n = documents.length, mean = documents.reduce((s, d) => s + d.length, 0) / n, words = [...new Set(query)];
  return documents.map(d => words.reduce((sum, w) => {
    const tf = d.filter(t => t === w).length; if (!tf) return sum;
    const df = documents.filter(o => o.includes(w)).length;
    return sum + log(1 + (n - df + 0.5) / (df + 0.5)) * tf * (k1 + 1) / (tf + k1 * (1 - b + b * d.length / mean));
  }, 0));
}
/** The rank of each from 1, by score; undefined for a score of 0, which was not found. The same score keeps the order written. */
export function ranksOf(scores: readonly number[]): (number | undefined)[] {
  const order = scores.map((s, i) => ({ s, i })).filter(x => x.s > 0).sort((a, b) => b.s - a.s || a.i - b.i), out: (number | undefined)[] = scores.map(() => undefined);
  order.forEach((x, r) => { out[x.i] = r + 1; }); return out;
}
/** Reciprocal rank fusion: 1 / (k + rank) from each list that has it. */
export const rrf = (lists: readonly (readonly (number | undefined)[])[], k = RRF_K): number[] => lists[0].map((_, i) => lists.reduce((s, l) => s + (l[i] === undefined ? 0 : 1 / (k + l[i]!)), 0));

export interface HybridRow { passage: Passage; bm25: number; vector: number; rrf: number; /** Undefined when the reranker did not see it. */ rerank?: number; ranks: Record<HybridWay, number | undefined>; words: string[] }
export interface HybridRun { text: string; rows: HybridRow[]; order: (way: HybridWay) => HybridRow[] }
export function hybridRun(x: HybridExplorer, questionId: string, rewritten: boolean): HybridRun {
  const q = x.questions.find(c => c.id === questionId); if (!q) throw new Error(`no question ${questionId}`);
  if (rewritten && !q.rewritten) throw new Error(`question ${questionId} is not rewritten`);
  const { text, scores } = rewritten ? q.rewritten! : q, body = (p: Passage) => p.title + p.text, asked = termsOf(x.list, x.terms, text), v = vectorOf(x.list, text);
  const docs = x.passages.map(p => termsOf(x.list, x.terms, body(p))), words = bm25(docs, asked), vectors = x.passages.map(p => { const d = vectorOf(x.list, body(p)); return v && d ? cosine(v, d) : 0; });
  const byWord = ranksOf(words), byVector = ranksOf(vectors), fused = rrf([byWord, byVector]), byBoth = ranksOf(fused);
  const seen = x.passages.map((p, i) => byBoth[i] !== undefined && byBoth[i]! <= x.candidates ? scores[p.id] ?? 0 : 0), again = ranksOf(seen);
  const rows = x.passages.map((passage, i): HybridRow => ({ passage, bm25: words[i], vector: vectors[i], rrf: fused[i], ...(byBoth[i] !== undefined && byBoth[i]! <= x.candidates ? { rerank: seen[i] } : {}),
    ranks: { bm25: byWord[i], vector: byVector[i], rrf: byBoth[i], rerank: again[i] }, words: [...new Set(docs[i].filter(w => asked.includes(w)))] }));
  return { text, rows, order: way => rows.filter(r => r.ranks[way] !== undefined).sort((a, b) => a.ranks[way]! - b.ranks[way]!) };
}
/** Where the passage with the answer stands, from 1; 0 when it was not found. */
export const answerRank = (x: HybridExplorer, questionId: string, way: HybridWay, rewritten = false) => hybridRun(x, questionId, rewritten).rows.find(r => r.passage.id === x.questions.find(q => q.id === questionId)!.answer)!.ranks[way] ?? 0;
/** The mean over the questions of 1 / the answer's rank (0 when it was not found). */
export const meanReciprocal = (x: HybridExplorer, way: HybridWay, rewritten = false) => x.questions.reduce((s, q) => { const r = answerRank(x, q.id, way, rewritten && !!q.rewritten); return s + (r ? 1 / r : 0); }, 0) / x.questions.length;

export function hybridProblems(x: HybridExplorer): string[] {
  const problems = wordListProblems(x.list), own = (all: { id: string }[], what: string) => { if (new Set(all.map(a => a.id)).size !== all.length) problems.push(`two ${what} have the same id`); };
  own(x.passages, 'passages'); own(x.questions, 'questions');
  if (x.terms.some(t => !t || t in x.list.words) || new Set(x.terms).size !== x.terms.length) problems.push('a term is a word that the list does not have, once');
  if (!(Number.isInteger(x.k) && x.k >= 1 && Number.isInteger(x.candidates) && x.candidates > x.k && x.candidates < x.passages.length)) problems.push('the reranker sees more than are kept and fewer than there are');
  if (!x.questions.some(q => q.id === x.question)) problems.push(`no question ${x.question}`);
  for (const q of x.questions) {
    if (!x.passages.some(p => p.id === q.answer)) problems.push(`question ${q.id}: no passage ${q.answer}`);
    for (const [id, s] of [...Object.entries(q.scores), ...Object.entries(q.rewritten?.scores ?? {})]) { if (!x.passages.some(p => p.id === id)) problems.push(`question ${q.id} scores ${id}, which is no passage`); if (!(s > 0 && s <= 1)) problems.push(`question ${q.id}: a reranker's score is above 0 and at most 1`); }
    for (const t of [q.text, ...(q.rewritten ? [q.rewritten.text] : [])]) if (!termsOf(x.list, x.terms, t).length) problems.push(`question ${q.id} has no word of the list: ${t}`);
  }
  if (problems.length) return problems;
  for (const q of x.questions) for (const rewritten of q.rewritten ? [false, true] : [false]) {
    const { rows, order } = hybridRun(x, q.id, rewritten), name = `question ${q.id}${rewritten ? ' rewritten' : ''}`;
    for (const r of rows) if (r.rerank === 0) problems.push(`${name}: the reranker has no score for ${r.passage.id}`);
    // Scores that decide a place are clearly apart, or exactly the same by the same sum (RRF: two ranks swapped), and then the order written decides.
    for (const way of ['bm25', 'vector', 'rerank'] as const) { const s = order(way).map(r => r[way]!); for (let i = 1; i < s.length; i++) if (s[i - 1] - s[i] < MIN_GAP) problems.push(`${name}: ${way} has ${i} and ${i + 1} almost the same`); }
  }
  return problems;
}
