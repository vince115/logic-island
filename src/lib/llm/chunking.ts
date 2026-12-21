import { cosine } from './embedding';
import { MIN_GAP, vectorOf, wordListProblems, type WordList } from './retrieval';

/*
 * ENG-LLM-H (docs/curriculum/LLM10_APPLICATION_ENGINES.md §5 H), LLM16: one document cut in three ways, and what each way does to what is found.
 * Sizes are in characters, so that a learner can count them; real systems mostly count tokens, which the page says. The vectors are the word
 * list's sums, as in LLM14.
 */
export const CHUNK_WAYS = ['fixed', 'recursive', 'heading'] as const;
export type ChunkWay = typeof CHUNK_WAYS[number];
export const CHUNK_WORDS: Readonly<Record<ChunkWay, string>> = { fixed: '固定長度', recursive: '遞迴', heading: '依標題' };
/** Where a chunk stands in the document, and the heading it is under (cut by headings only): kept beside the text, as metadata. */
export interface Chunk { from: number; to: number; text: string; heading?: string }
export interface ChunkQuestion { id: string; label: string; text: string; /** What a chunk has to hold for the question to be answered, word for word. */ evidence: string }
export interface ChunkExplorer {
  view: 'chunk'; id: string; title: string; description: string; list: WordList;
  /** Paragraphs apart by an empty line; a heading is a line that begins with `# `. */ document: string;
  questions: ChunkQuestion[]; question: string; ways: ChunkWay[]; way: ChunkWay; sizes: number[]; size: number; overlaps: number[]; overlap: number; k: number;
}

const SEPARATORS = ['\n\n', '\n', '。', '，'];
/** The largest pieces that fit, cut at paragraphs, then lines, sentences and commas, and only then anywhere. */
function pieces(doc: string, from: number, to: number, size: number, level = 0): [number, number][] {
  if (to - from <= size) return [[from, to]];
  if (level === SEPARATORS.length) { const out: [number, number][] = []; for (let i = from; i < to; i += size) out.push([i, Math.min(to, i + size)]); return out; }
  const out: [number, number][] = [], sep = SEPARATORS[level];
  for (let i = from; i < to;) { const at = doc.indexOf(sep, i), end = at < 0 || at + sep.length > to ? to : at + sep.length; out.push(...pieces(doc, i, end, size, level + 1)); i = end; }
  return out;
}
/** Neighbouring pieces put together while they fit; the next chunk begins again with the last pieces, as many as the overlap holds. */
function together(all: [number, number][], size: number, overlap: number): [number, number][] {
  const out: [number, number][] = [];
  for (let i = 0; i < all.length;) {
    let j = i; while (j + 1 < all.length && all[j + 1][1] - all[i][0] <= size) j++;
    out.push([all[i][0], all[j][1]]); if (j + 1 >= all.length) break;
    let back = j + 1; while (back - 1 > i && all[j][1] - all[back - 1][0] <= overlap && all[j + 1][1] - all[back - 1][0] <= size) back--;
    i = back;
  }
  return out;
}
export function chunksOf(document: string, way: ChunkWay, size: number, overlap: number): Chunk[] {
  const cut = (ranges: [number, number][], heading?: string) => ranges.flatMap(([a, b]) => {
    const raw = document.slice(a, b), text = raw.trim(); if (!text) return [];
    const from = a + raw.indexOf(text); return [{ from, to: from + text.length, text, ...(heading === undefined ? {} : { heading }) }];
  });
  if (way === 'fixed') { const out: [number, number][] = []; for (let i = 0; ; i += size - overlap) { out.push([i, Math.min(document.length, i + size)]); if (i + size >= document.length) break; } return cut(out); }
  if (way === 'recursive') return cut(together(pieces(document, 0, document.length, size), size, overlap));
  const marks = [...document.matchAll(/^# (.+)$/gm)];
  return marks.flatMap((m, i) => { const from = m.index + m[0].length, to = marks[i + 1]?.index ?? document.length; return cut(together(pieces(document, from, to, size), size, overlap), m[1]); });
}

export interface ChunkHit { chunk: Chunk; /** Its place in the document, from 1. */ number: number; score: number; has: boolean }
export interface ChunkRun { chunks: Chunk[]; /** All of them, best first. */ all: ChunkHit[]; /** Where the first with the whole answer stands, from 1; undefined when the answer was cut in two. */ rank?: number; found: boolean; /** Characters that go into the prompt. */ sent: number }
export interface ChunkSettings { way: ChunkWay; size: number; overlap: number }
export function chunkRun(x: ChunkExplorer, questionId: string, { way, size, overlap }: ChunkSettings): ChunkRun {
  const q = x.questions.find(c => c.id === questionId); if (!q) throw new Error(`no question ${questionId}`);
  const chunks = chunksOf(x.document, way, size, overlap), v = vectorOf(x.list, q.text);
  // Nine decimals: the same words in another order may add up to a last digit that differs, and a tie keeps the order of the document.
  const all = chunks.map((chunk, i) => { const c = vectorOf(x.list, (chunk.heading ?? '') + chunk.text); return { chunk, number: i + 1, score: v && c ? Math.round(cosine(v, c) * 1e9) / 1e9 : 0, has: chunk.text.includes(q.evidence) }; })
    .sort((a, b) => b.score - a.score || a.number - b.number);
  const at = all.findIndex(h => h.has);
  return { chunks, all, ...(at < 0 ? {} : { rank: at + 1 }), found: at >= 0 && at < x.k, sent: all.slice(0, x.k).reduce((s, h) => s + h.chunk.text.length, 0) };
}
export const chunkSettings = (x: ChunkExplorer): ChunkSettings[] => x.ways.flatMap(way => x.sizes.flatMap(size => x.overlaps.map(overlap => ({ way, size, overlap }))));

export function chunkProblems(x: ChunkExplorer): string[] {
  const problems = wordListProblems(x.list), up = (all: number[], least: number) => all.length > 0 && all.every((n, i) => Number.isInteger(n) && n >= least && (i === 0 || n > all[i - 1]));
  if (!up(x.sizes, 8) || !x.sizes.includes(x.size)) problems.push('the sizes go up from 8 characters or more, and include the first one shown');
  if (!up(x.overlaps, 0) || !x.overlaps.includes(x.overlap) || x.overlaps.at(-1)! * 2 > x.sizes[0]) problems.push('the overlaps go up from 0, include the first one shown, and are at most half the least size');
  if (!x.ways.length || new Set(x.ways).size !== x.ways.length || !x.ways.includes(x.way)) problems.push('the ways are different ones, and include the first one shown');
  if (!Number.isInteger(x.k) || x.k < 1) problems.push('k is a whole number from 1');
  if (!x.document.startsWith('# ') || x.document.split(/^# .+$/m).slice(1).some(s => !s.trim())) problems.push('the document begins with a heading, and every heading has text under it');
  if (new Set(x.questions.map(q => q.id)).size !== x.questions.length || !x.questions.some(q => q.id === x.question)) problems.push('the questions have ids of their own, and include the first one shown');
  for (const q of x.questions) {
    if (!vectorOf(x.list, q.text)) problems.push(`question ${q.id} has no word of the list`);
    if (!q.evidence || x.document.split(q.evidence).length !== 2) problems.push(`question ${q.id}: its evidence is in the document once, word for word`);
    else if (q.evidence.length > x.sizes.at(-1)!) problems.push(`question ${q.id}: its evidence fits in the largest chunk`);
  }
  if (problems.length) return problems;
  for (const s of chunkSettings(x)) for (const q of x.questions) {
    const { all } = chunkRun(x, q.id, s), name = `question ${q.id}, ${s.way} ${s.size}/${s.overlap}`;
    if (all.length <= x.k) { problems.push(`${name}: there are only ${all.length} chunks, and all of them are taken`); continue; }
    const gap = all[x.k - 1].score - all[x.k].score; if (gap > 0 && gap < MIN_GAP) problems.push(`${name}: the chunks at ${x.k} and ${x.k + 1} score almost the same`);
    if (all[x.k - 1].score === 0) problems.push(`${name}: a chunk without any word of the list is taken`);
  }
  return problems;
}
