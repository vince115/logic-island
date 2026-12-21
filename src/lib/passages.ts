import { cosine } from './vectors';

/*
 * Passages ranked by a lesson's own word list (ENG-LLM-H): used by the passage explorers (src/lib/llm/retrieval.ts) and by the searching agent of AG10
 * (src/lib/agent/rounds.ts). A file of its own, so that a lesson about agents does not download the language explorers' engine (LLM-LAZY).
 */
export interface Passage { id: string; title: string; text: string }
/** Each word's vector. The words of a text are found from its beginning, the longest one first; what is not in the list is passed over. */
export interface WordList { dimensions: string[]; words: { [word: string]: number[] } }
export function wordsOf(list: WordList, text: string): string[] {
  const all = Object.keys(list.words).sort((a, b) => b.length - a.length || (a < b ? -1 : 1)), found: string[] = [];
  for (let i = 0; i < text.length;) { const w = all.find(k => text.startsWith(k, i)); if (w) { found.push(w); i += w.length; } else i++; }
  return found;
}
/** Undefined when the list has none of the words: there is nothing to compare. */
export function vectorOf(list: WordList, text: string): number[] | undefined {
  const words = wordsOf(list, text); if (!words.length) return undefined;
  return list.dimensions.map((_, d) => words.reduce((s, w) => s + list.words[w][d], 0));
}
export interface Hit { passage: Passage; score: number; words: string[] }
/** Every passage, best first; a tie keeps the order they were written in (a lesson may not have one where it matters: retrievalProblems). */
export function ranked(list: WordList, passages: readonly Passage[], question: string): Hit[] {
  const q = vectorOf(list, question);
  return passages.map((passage, i) => { const v = vectorOf(list, passage.title + passage.text); return { passage, i, score: q && v ? cosine(q, v) : 0, words: [...new Set(wordsOf(list, passage.title + passage.text))] }; })
    .sort((a, b) => b.score - a.score || a.i - b.i).map(({ passage, score, words }) => ({ passage, score, words }));
}

/** The least two neighbours in a ranking may differ by where the one is kept and the other is not. */
export const MIN_GAP = 0.001;
export function wordListProblems(list: WordList): string[] {
  const problems: string[] = [], d = list.dimensions.length;
  if (d < 2 || new Set(list.dimensions).size !== d) problems.push('the word list has two or more dimensions with names of their own');
  for (const [w, v] of Object.entries(list.words)) if (!w || v.length !== d || v.some(n => !Number.isFinite(n) || n < 0) || !v.some(n => n > 0)) problems.push(`the vector of ${w || '(empty)'} has ${d} numbers from 0 up, not all 0`);
  return problems;
}
