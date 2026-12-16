import { exp, log } from '@/lib/ml/strict';
import { contextFor, type Candidate, type ToyModel } from './sampling';

/*
 * ENG-LLM-B (docs/curriculum/LLM0_LANGUAGE_MODEL_CAPABILITY.md §15.4 B): beam search, the repetition penalty and stop
 * sequences, on the toy models of sampling.ts (示意資料), which stays as it is.
 *
 * - A sentence's score is the sum of the natural logarithms of its tokens' probabilities, at temperature 1.
 * - Beam search: every unfinished sentence is followed by each of its candidates; of those and the finished ones the
 *   `width` with the highest scores stay. It ends when all that stay are finished, or at `most` tokens. Width 1 is greedy.
 * - The penalty is the dividing one: the logit of a token that is already there (in the prompt or written) is divided by
 *   it when above 0 and multiplied by it otherwise, before softmax. 1 changes nothing. Others subtract instead, and the
 *   numbers of the two do not carry over.
 * - A stop sequence is looked for in the text written so far, so it may lie across tokens; the text ends before it.
 */
const logits = (candidates: readonly Candidate[]) => candidates.map(c => c.logit ?? log(c.probability!));
const first = (values: readonly number[]) => values.reduce((at, v, i) => v > values[at] ? i : at, 0);
/** The logarithm of each candidate's probability. */
export function logShares(values: readonly number[]): number[] {
  const most = Math.max(...values), total = log(values.reduce((sum, v) => sum + exp(v - most), 0));
  return values.map(v => v - most - total);
}

export interface Sentence { /** Written after the prompt, the end token included. */ tokens: string[]; /** The sum of the logarithms. */ score: number; done: boolean }
export interface BeamStep { /** Every sentence that was weighed, the best first: the kept ones, then the others. */ all: (Sentence & { kept: boolean; /** Its place among the kept ones of the step before. */ from: number })[]; /** How many times the model was asked so far. */ asked: number }
export interface Beam { steps: BeamStep[]; /** What is left, the best first. */ kept: Sentence[]; asked: number; stop: 'done' | 'most' }
export const MAX_WIDTH = 4, MAX_TOKENS = 24;
export const average = (s: Sentence) => s.score / s.tokens.length;
export const probability = (s: Sentence) => exp(s.score);
/** In the order of the total, or of the average of a token, which does not favour the short ones. */
export const ranked = (all: readonly Sentence[], by: 'total' | 'average') => [...all].sort((a, b) => by === 'total' ? b.score - a.score : average(b) - average(a));

export function beam(model: ToyModel, prompt: readonly string[], width: number, most: number): Beam {
  if (!Number.isInteger(width) || width < 1 || !Number.isInteger(most) || most < 1) throw new Error('a width and a number of tokens of 1 or more');
  const steps: BeamStep[] = []; let kept: Sentence[] = [{ tokens: [], score: 0, done: false }], asked = 0;
  while (steps.length < most && kept.some(s => !s.done)) {
    const all = kept.flatMap((s, from) => {
      if (s.done) return [{ ...s, from }];
      const context = contextFor(model, [...prompt, ...s.tokens]); if (!context) throw new Error(`nothing is recorded after [${[...prompt, ...s.tokens].join(' ')}]`);
      asked++; const shares = logShares(logits(context.candidates));
      return context.candidates.map((c, i) => ({ tokens: [...s.tokens, c.token], score: s.score + shares[i], done: c.token === model.end, from }));
    }).sort((a, b) => b.score - a.score);
    steps.push({ all: all.map((s, i) => ({ ...s, kept: i < width })), asked });
    kept = all.slice(0, width).map(({ tokens, score, done }) => ({ tokens, score, done }));
  }
  return { steps, kept, asked, stop: kept.every(s => s.done) ? 'done' : 'most' };
}

export interface RepeatSettings { penalty: number; /** Texts that end it. */ stops: readonly string[]; most: number }
export interface RepeatRow { token: string; /** Already there: the penalty applies. */ seen: boolean; before: number; after: number; /** The probability with the penalty. */ share: number; /** And without it. */ plain: number }
export interface RepeatStep { rows: RepeatRow[]; /** The place of the one chosen. */ chosen: number; /** The text so far, a stop sequence and all. */ text: string }
export interface Repeat { steps: RepeatStep[]; text: string; stop: 'end' | 'stop' | 'most'; /** The stop sequence that ended it. */ by?: string }
export const punished = (logit: number, penalty: number) => logit > 0 ? logit / penalty : logit * penalty;

/** Writes the likeliest token each time, with the penalty, until the end token, a stop sequence or `most` tokens. */
export function repeat(model: ToyModel, prompt: readonly string[], { penalty, stops, most }: RepeatSettings): Repeat {
  if (!(penalty >= 1 && Number.isFinite(penalty)) || stops.some(s => !s) || !Number.isInteger(most) || most < 1) throw new Error('a penalty of 1 or more, stop sequences with something in them, and 1 token or more');
  const tokens = [...prompt], steps: RepeatStep[] = []; let text = '';
  while (steps.length < most) {
    const context = contextFor(model, tokens); if (!context) throw new Error(`nothing is recorded after [${tokens.join(' ')}]`);
    const before = logits(context.candidates), seen = context.candidates.map(c => tokens.includes(c.token)), after = before.map((v, i) => seen[i] ? punished(v, penalty) : v);
    const share = logShares(after).map(exp), plain = logShares(before).map(exp), chosen = first(after), token = context.candidates[chosen].token, end = token === model.end;
    tokens.push(token); if (!end) text += token;
    steps.push({ rows: context.candidates.map((c, i) => ({ token: c.token, seen: seen[i], before: before[i], after: after[i], share: share[i], plain: plain[i] })), chosen, text });
    if (end) return { steps, text, stop: 'end' };
    const by = stops.filter(s => text.includes(s)).sort((a, b) => text.indexOf(a) - text.indexOf(b) || b.length - a.length)[0];
    if (by !== undefined) return { steps, text: text.slice(0, text.indexOf(by)), stop: 'stop', by };
  }
  return { steps, text, stop: 'most' };
}

/** Closer than this, and rounding could decide which sentence stays. */
export const TIE = 1e-9;
/** What is wrong with a beam search a lesson offers: two scores too close where one of them goes, or at the end for the order shown, or no end. */
export function beamProblems(model: ToyModel, prompt: readonly string[], width: number, most: number): string[] {
  if (!Number.isInteger(width) || width < 1 || width > MAX_WIDTH) return [`a width from 1 to ${MAX_WIDTH}`];
  if (!Number.isInteger(most) || most < 1 || most > MAX_TOKENS) return [`1 to ${MAX_TOKENS} tokens`];
  let result: Beam; try { result = beam(model, prompt, width, most); } catch (e) { return [(e as Error).message]; }
  const close = (values: readonly number[]) => values.some((v, i) => i > 0 && Math.abs(values[i - 1] - v) < TIE);
  return [...result.steps.flatMap(({ all }, i) => close(all.slice(0, width + 1).map(s => s.score)) ? [`step ${i + 1}: two sentences score the same`] : []),
    ...close(ranked(result.kept, 'average').map(average)) ? ['two sentences have the same average'] : [], ...result.stop === 'done' ? [] : ['it does not end']];
}
export function repeatProblems(model: ToyModel, prompt: readonly string[], settings: RepeatSettings): string[] {
  if (settings.most > MAX_TOKENS) return [`1 to ${MAX_TOKENS} tokens`];
  let result: Repeat; try { result = repeat(model, prompt, settings); } catch (e) { return [(e as Error).message]; }
  return result.steps.flatMap(({ rows, chosen }, i) => rows.some((r, k) => k !== chosen && Math.abs(r.after - rows[chosen].after) < TIE) ? [`step ${i + 1}: two tokens score the same`] : []);
}
