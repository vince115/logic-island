import { isSeed } from '@/lib/llm/prng';
import { columnIndex, columnOf, rowsOf, type MlDataset } from './data';
import { splitRows, type Part, type PrepSpec, type Split } from './prep';
import { exp, log } from './strict';

/*
 * ME2 (ENG-ML3a, docs/curriculum/ML3A_CLASSIFICATION_EXPLORER.md): a naive Bayes classifier of texts by the words they
 * have, as scikit-learn's MultinomialNB over CountVectorizer counts. A text is written with spaces between its words, so
 * a lesson decides what a word is (Chinese has no spaces of its own). Words never seen in training are left out.
 */
export interface BayesSpec {
  /** A text column. */
  text: string;
  /** A category column of two or three values. */
  target: string;
  split: PrepSpec['split'];
  /** Added to every word count (Laplace's smoothing is 1); 0 lets a single unseen word make a probability 0. */
  smoothing: number;
}
export const SMOOTHINGS = [0, 0.1, 0.5, 1, 2, 10];
export const MAX_TEXT = 300;
/** The words of a text, in order. */
export const wordsOf = (text: string) => text.normalize('NFKC').toLowerCase().split(/\s+/).filter(Boolean);

export interface Bayes {
  spec: BayesSpec; split: Split; classes: string[];
  /** Training texts of each class, and the words in them, repeats counted. */
  texts: number[]; totals: number[];
  /** Every word seen in training, in the order first seen. */
  vocabulary: string[];
  /** How often each word appears in each class. */
  counts: Map<string, number[]>;
}
export function bayesSplit(d: MlDataset, spec: BayesSpec): Split {
  const at = [spec.text, spec.target].map(id => columnIndex(d, id));
  return splitRows(rowsOf(d).flatMap((row, i) => at.every(j => row[j] !== null) ? [i] : []), spec.split);
}
const textOf = (d: MlDataset, spec: BayesSpec, row: number) => rowsOf(d)[row][columnIndex(d, spec.text)] as string;
const classAt = (d: MlDataset, spec: BayesSpec, classes: readonly string[], row: number) => classes.indexOf(rowsOf(d)[row][columnIndex(d, spec.target)] as string);

export function fitBayes(d: MlDataset, spec: BayesSpec): Bayes {
  const target = columnOf(d, spec.target);
  if (target.type !== 'category') throw new Error(`column ${spec.target} is not a category column`);
  const split = bayesSplit(d, spec), classes = target.values, counts = new Map<string, number[]>(), texts = classes.map(() => 0), totals = classes.map(() => 0);
  for (const row of [...split.train].sort((a, b) => a - b)) {
    const k = classAt(d, spec, classes, row);
    texts[k]++;
    for (const w of wordsOf(textOf(d, spec, row))) {
      let n = counts.get(w);
      if (!n) counts.set(w, n = classes.map(() => 0));
      n[k]++;
      totals[k]++;
    }
  }
  return { spec, split, classes, texts, totals, vocabulary: [...counts.keys()], counts };
}
/** The share of a class's training texts: the probability before reading a word. */
export const priorOf = (b: Bayes, k: number) => b.texts[k] / b.texts.reduce((s, n) => s + n, 0);
/** The smoothed probability of a word in a class; undefined for a word never seen in training. */
export function wordProbability(b: Bayes, word: string, k: number): number | undefined {
  const n = b.counts.get(word), a = b.spec.smoothing;
  return n && (n[k] + a) / (b.totals[k] + a * b.vocabulary.length);
}

export interface Reading {
  /** The text's known words, in the order they first appear, with how often they do and their probability in each class. */
  words: { word: string; times: number; probabilities: number[] }[];
  unknown: string[];
  /** ln of the prior times every word's probability, for each class. */
  scores: number[];
  /** The scores as probabilities that add up to 1; undefined when every class's is 0. */
  posterior?: number[];
  /** The class, by index; undefined when none is ahead of the others. */
  said?: number;
}
export function readText(b: Bayes, text: string): Reading {
  const times = new Map<string, number>();
  for (const w of wordsOf(text)) times.set(w, (times.get(w) ?? 0) + 1);
  const known = [...times].filter(([w]) => b.counts.has(w)), unknown = [...times.keys()].filter(w => !b.counts.has(w));
  const words = known.map(([word, n]) => ({ word, times: n, probabilities: b.classes.map((_, k) => wordProbability(b, word, k)!) }));
  const scores = b.classes.map((_, k) => words.reduce((s, w) => s + w.times * log(w.probabilities[k]), log(priorOf(b, k))));
  const top = scores.reduce((a, s) => Math.max(a, s), -Infinity);
  if (top === -Infinity) return { words, unknown, scores };
  const e = scores.map(s => s === -Infinity ? 0 : exp(s - top)), total = e.reduce((a, v) => a + v, 0), leaders = scores.filter(s => s === top).length;
  return { words, unknown, scores, posterior: e.map(v => v / total), said: leaders === 1 ? scores.indexOf(top) : undefined };
}
export interface BayesScore { n: number; correct: number; accuracy: number; /** Rows with no class ahead of the others. */ undecided: number }
export function scoreBayes(d: MlDataset, b: Bayes, part: Part): BayesScore {
  const said = [...b.split[part]].map(r => ({ said: readText(b, textOf(d, b.spec, r)).said, y: classAt(d, b.spec, b.classes, r) })), correct = said.filter(s => s.said === s.y).length;
  return { n: said.length, correct, accuracy: correct / said.length, undecided: said.filter(s => s.said === undefined).length };
}
/** Every text of a part, read. */
export const readPart = (d: MlDataset, b: Bayes, part: Part) => [...b.split[part]].sort((x, y) => x - y).map(row => ({ row, text: textOf(d, b.spec, row), y: classAt(d, b.spec, b.classes, row), reading: readText(b, textOf(d, b.spec, row)) }));

/** Everything wrong with a naive Bayes classifier of this dataset. */
export function bayesProblems(d: MlDataset, spec: BayesSpec): string[] {
  const problems: string[] = [], { test, validation = 0, seed } = spec.split;
  for (const id of [spec.text, spec.target]) if (!d.columns.some(c => c.id === id)) problems.push(`there is no column ${id}`);
  if (problems.length) return problems;
  const target = columnOf(d, spec.target);
  if (columnOf(d, spec.text).type !== 'text') problems.push(`the column ${spec.text} must be a text column`);
  if (target.type !== 'category' || target.values.length < 2 || target.values.length > 3) problems.push(`the target ${spec.target} must be a category column of 2…3 values`);
  if (!isSeed(seed)) problems.push(`seed ${seed} must be an integer 0…4294967295`);
  if (!(test > 0) || !(validation >= 0) || !(test + validation < 1)) problems.push('the test share is above 0, the validation share at least 0, and together below 1');
  if (!(spec.smoothing >= 0)) problems.push('the smoothing must be at least 0');
  if (problems.length) return problems;
  const b = fitBayes(d, spec);
  if (!b.split.test.length || (validation > 0 && !b.split.validation.length)) return ['every part of the split needs at least one row'];
  if (b.texts.some(n => !n) || b.totals.some(n => !n)) return ['every class needs a training text'];
  return [];
}
