import { bpeTableProblems, crossEntropy, decode, encode, perplexity, spelling, trainBpe, tokenCost, vocabulary, type BpeTable, type LogBase } from './bpe';
import { cosine, dot, embeddingSpaceProblems, findVector, nearest, norm, project, type EmbeddingSpace, type Metric } from './embedding';
import { beam, beamProblems, MAX_WIDTH, probability, ranked, repeat, repeatProblems, type Repeat } from './decoder';
import { callResult, retryRun, serviceProblems, type RetryPolicy, type ServiceExplorer } from './call';
import { cachedRuns, contextProblems, factsIn, firstOver, requestAt, sentUpTo, type CacheExplorer, type CacheOrder, type ContextExplorer, type HistoryExplorer, type Strategy } from './context';
import { changes, checkVersion, evalProblems, passedCount, ruleNames, type EvalExplorer } from './evals';
import { chatProblems, chatTokens, cleaned, kindsOf, lookOver, type ChatExplorer } from './prompt';
import { parseNumber } from '@/lib/number-answer';
import { isSeed } from './prng';
import { contextFor, distribution, generate, settingsProblems, toyModelProblems, type DecodeSettings, type ToyModel } from './sampling';
import type { Json } from './schema-check';
import { candidates, DONE, judge, structuredProblems, switchesOf, written, type ConstrainExplorer, type SchemaExplorer, type StructuredExplorer, type Switches } from './structured';
import { chunkProblems, chunkRun, type ChunkExplorer, type ChunkSettings } from './chunking';
import { answerRank, hybridProblems, hybridRun, meanReciprocal, type HybridExplorer, type HybridWay } from './hybrid';
import { adapterProblems, inGb, methodsOf, roomOf, train, type AdapterExplorer, type MemoryExplorer, type Method, type RankExplorer, type TuningKind } from './adapter';
import { bestLength, cacheRun, gain, inferenceProblems, keepChance, keptShare, positionBytes, slotsRun, wordsARound, type DraftExplorer, type InferenceExplorer, type Way } from './inference';
import { bitsEach, FORMATS, gridRun, modelGb, packingOf, quantizeProblems, storedAs, FP16 as SIXTEEN, type Format, type QuantizeExplorer } from './quantize';
import { goldenProblems, movedTo, regression, report, watched, type Fault, type GoldenExplorer, type Move, type WatchExplorer } from './golden';
import { GUARD_WORDS, guardCount, guardProblems, guardRun, type GuardExplorer, type GuardSettings } from './guard';
import { bestBeta, labelCount, preferenceProblems, push, type LabelExplorer, type PreferenceExplorer, type PushExplorer } from './preference';
import { batchesOf, caseOf, distanceProblems, mean, spread, wholeDistance, SIDES, type DistanceExplorer, type Side } from './distance';
import { gradeProblems, judgeCount, scoresRun, SCORE_SETS, type GradeExplorer, type JudgeExplorer, type JudgeOrder, type ScoreSet, type ScoresExplorer } from './scores';
import { meanRecall, nearestProblems, nearestRun, type NearestExplorer } from './graph-search';
import { OUTCOMES, ragProblems, ragRun, type RagExplorer } from './retrieval';
import { runCase, toolProblems, type ToolExplorer } from './tool';

/*
 * LLM-0 (2026-11-22, docs/curriculum/LLM0_LANGUAGE_MODEL_CAPABILITY.md): the llm-explorer lesson capability. A lesson of
 * the large-language-models or generative-ai island carries explorers (`content.llm`), shown in its sections by id like
 * any example, and exercises checked by value. Everything is computed in the browser from the lesson's own small,
 * authored data (示意資料): a BPE merge table (token-explorer), a recorded toy model of next-token logits
 * (sampling-explorer; LLM-2b: also beam search and the repetition penalty) and hand-written vectors (embedding-space). There is no real model, API call or key anywhere.
 *
 * Every exercise writes its answer, and says where it comes from (a query on the lesson's explorers); llmContentProblems
 * recomputes each answer from the data, checks that every typical mistake is rejected, and that the explorers' recorded
 * data is consistent (a table whose merges resolve, training that reproduces the table, probabilities that sum to 1,
 * per-token probabilities that match the tokens, vectors with a well-defined projection).
 */

export { parseNumber };

// ---- explorers ----------------------------------------------------------------------------------------------------
/** Recorded per-token probabilities of a text under a model (LLM05: cross-entropy and perplexity). 示意資料. */
export interface TokenScoring { id: string; label: string; text: string; probabilities: number[] }
export interface TokenizerExplorer {
  id: string; title: string; description: string;
  table: BpeTable;
  /** The text shown first; the learner can edit it. */
  text: string;
  /** Other texts offered as buttons. */
  presets?: string[];
  /** Price per 1,000 tokens for the cost estimate (an illustrative price, not any provider's). */
  pricePer1k?: number;
  /** Where the merges come from: training on this corpus must give exactly the table's merges. */
  training?: { corpus: string; minCount?: number };
  scoring?: TokenScoring[];
}
export interface SamplingExplorer {
  id: string; title: string; description: string;
  model: ToyModel;
  /** The tokens generation starts from. */
  prompt: string[];
  settings: DecodeSettings & { seed: number };
  /** At most this many generated tokens (1–40). */
  maxSteps: number;
}
interface DecoderBase { id: string; title: string; description: string; model: ToyModel; prompt: string[]; /** At most so many tokens are written. */ most: number }
/** Beam search, width 1 to 4, step by step (decoder.ts). */
export interface BeamExplorer extends DecoderBase { view: 'beam'; /** The width shown first. */ width: number }
/** The repetition penalty and a stop sequence, on greedy decoding (decoder.ts). */
export interface RepeatExplorer extends DecoderBase { view: 'repeat'; /** The penalties offered, 1 (none) among them, and the one shown first. */ penalties: number[]; penalty: number; /** The stop sequences offered, one at a time, and the one shown first. */ stops: string[]; stop?: string }
export type DecoderExplorer = BeamExplorer | RepeatExplorer;
/** Why writing ended, as the page says it and as an exercise asks for it. */
export const STOP_WORDS: Readonly<Record<Repeat['stop'], string>> = { end: '選到結束 token', stop: '出現停止序列', most: '到達長度上限' };
export type EmbeddingExplorer = { id: string; title: string; description: string; space: EmbeddingSpace };

// ---- exercises ----------------------------------------------------------------------------------------------------
/** Where an answer comes from. `explorer` is the id of an explorer of the lesson, of the kind the query needs. */
export type LlmQuery =
  | { of: 'tokens' | 'token-ids'; explorer: string; text: string }
  | { of: 'token-count' | 'byte-count' | 'merge-steps'; explorer: string; text: string }
  | { of: 'decode'; explorer: string; ids: number[] }
  | { of: 'cost'; explorer: string; text: string }
  /** The merge learned at `rank` (0 is the first) from the explorer's training corpus: the merged token. */
  | { of: 'trained-merge'; explorer: string; rank: number }
  | { of: 'cross-entropy'; explorer: string; scoring: string; base: LogBase }
  | { of: 'perplexity'; explorer: string; scoring: string }
  /** The final probability of `token` after `context` with these settings. */
  | { of: 'probability'; explorer: string; context: string[]; token: string; settings: DecodeSettings }
  /** The candidates that survive the settings (a set). */
  | { of: 'kept'; explorer: string; context: string[]; settings: DecodeSettings }
  | { of: 'greedy'; explorer: string; context: string[] }
  /** The tokens generated from the explorer's prompt (in order). */
  | { of: 'generate'; explorer: string; settings: DecodeSettings; seed: number; steps: number }
  /** What a beam search of this width ends with: its first sentence (without the end token), by the total or by a token's average; its probability; how often the model was asked. */
  | { of: 'beam-best'; explorer: string; width: number; by?: 'total' | 'average' }
  | { of: 'beam-probability' | 'beam-asked'; explorer: string; width: number }
  /** With this penalty and stop sequence: the text written, why it ended (STOP_WORDS), or the probability of `token` at `step` (from 1). */
  | { of: 'repeat-text' | 'repeat-stop'; explorer: string; penalty: number; stop?: string }
  | { of: 'repeat-probability'; explorer: string; penalty: number; stop?: string; step: number; token: string }
  /** A chat's tokens, those that are marks, or those instruction tuning scores: its first `messages` ones (all without it), with the assistant's opening mark after them for `reply`. */
  | { of: 'chat-tokens' | 'chat-marks' | 'chat-scored'; explorer: string; messages?: number; reply?: boolean }
  /** Of a set of instructions: the rows that repeat an earlier one, that have no answer, that are left without both; and a kind's share. */
  | { of: 'rows-repeated' | 'rows-empty' | 'rows-left'; explorer: string }
  | { of: 'kind-share'; explorer: string; kind: string; cleaned?: boolean }
  /** A call with this limit: its tokens, why it stopped (end, limit), and what so many calls cost. */
  | { of: 'call-input' | 'call-output' | 'call-stop'; explorer: string; limit: number }
  | { of: 'call-cost'; explorer: string; limit: number; model: string; calls?: number }
  /** With this server and the explorer's own rule: how often it is called, and the seconds it waits or takes. */
  | { of: 'retry-attempts' | 'retry-waited' | 'retry-total'; explorer: string; server: string; attempts?: number; wait?: RetryPolicy['wait'] }
  /** Of versions of a prompt: how many cases pass in one (by every rule, or the rules of one name), how many got better or worse `against` another, and which got worse (a set of case ids). */
  | { of: 'version-passed'; explorer: string; version: string; rule?: string }
  | { of: 'version-better' | 'version-worse' | 'version-lost'; explorer: string; version: string; against: string }
  /** Of a chat that is sent again at every turn: the input tokens of this turn's request or of all up to it, the turns in it word for word, the facts (Fact.text) in it. Without `limit`, the explorer's own. */
  | { of: 'context-input' | 'context-total' | 'context-kept' | 'context-facts'; explorer: string; turn: number; strategy: Strategy; limit?: number }
  /** The first turn at which the whole conversation is too long (0: none). */
  | { of: 'context-over'; explorer: string; limit?: number }
  /** Of a prompt cache: the tokens read from it by one request, or the cost of all of them in tokens read without a cache. */
  | { of: 'cache-hit'; explorer: string; order: CacheOrder; turn: number }
  | { of: 'cache-cost'; explorer: string; order: CacheOrder }
  /** Of one answer and a schema (with the explorer's switches, or these): how many things are wrong, where the first is, and the fields that fit but are not right (a set). */
  | { of: 'schema-faults' | 'schema-first' | 'schema-wrong'; explorer: string; output: string; switches?: Partial<Switches> }
  /** Of decoding held to a format, after these tokens: the tokens still allowed (a set), and a token's probability once the others are out. */
  | { of: 'format-allowed'; explorer: string; tokens: string[] }
  | { of: 'format-share'; explorer: string; tokens: string[]; token: string }
  /** Of a tool call: the parameters refused (a set of paths), and a value of what the tool gave back. */
  | { of: 'tool-refused'; explorer: string; case: string }
  | { of: 'tool-result'; explorer: string; case: string; field: string }
  /** Of a question and the k passages looked up for it: their titles in order, where the one with the answer stands among all, a passage's score, and what became of the answer (its name). */
  | { of: 'rag-passages' | 'rag-outcome'; explorer: string; question: string; k: number }
  | { of: 'rag-rank'; explorer: string; question: string }
  | { of: 'rag-score'; explorer: string; question: string; passage: string }
  /** Of a walk over the graph of neighbours: the distances worked out, the recall, the points found in order; or the mean of the first two over all the queries. */
  | { of: 'walk-count' | 'walk-recall'; explorer: string; width: number; /** Without it, the mean. */ query?: string }
  | { of: 'walk-found'; explorer: string; width: number; query: string }
  /** Of a document cut one way: how many chunks, where the first with the whole answer stands (0: the answer was cut in two), the characters sent, the best score. */
  | { of: 'chunk-count' | 'chunk-rank' | 'chunk-sent' | 'chunk-best'; explorer: string; question: string; settings: ChunkSettings }
  /** Of passages ranked one way: where the one with the answer stands (0: not found), the titles of the first `k`, a passage's score, or the mean over the questions of 1 / the answer's rank. */
  | { of: 'hybrid-rank'; explorer: string; question: string; way: HybridWay; rewritten?: boolean }
  | { of: 'hybrid-top'; explorer: string; question: string; way: HybridWay; k: number; rewritten?: boolean }
  | { of: 'hybrid-score'; explorer: string; question: string; way: HybridWay; passage: string; rewritten?: boolean }
  | { of: 'hybrid-mean'; explorer: string; way: HybridWay; rewritten?: boolean }
  /** Of messages on their way past the checks: how many are stopped, wrongly stopped, missed, or bring personal data to the model; the name of the check one stops at; what the model is given of it. */
  | { of: 'guard-stopped' | 'guard-wrongly' | 'guard-missed' | 'guard-leaked'; explorer: string; settings: GuardSettings }
  | { of: 'guard-stop' | 'guard-sent'; explorer: string; message: string; settings: GuardSettings }
  /** Of answers pushed by a reward: one's probability (0 to 1), the mean reward, the mean of the real quality, the β where that is best. */
  | { of: 'push-probability'; explorer: string; answer: string; beta: number }
  | { of: 'push-reward' | 'push-quality'; explorer: string; beta: number }
  | { of: 'push-best'; explorer: string }
  /** Of pairs that two people chose from: how many they agree on, and in how many of those they took the longer answer. */
  | { of: 'label-agreed' | 'label-longer'; explorer: string }
  /** Of two models on the same questions: how many one gets right, how many only it gets right, and how often luck would split them so unevenly (0 to 1). */
  | { of: 'score-right' | 'score-only'; explorer: string; model: string; set: ScoreSet }
  | { of: 'score-chance'; explorer: string; set: ScoreSet }
  /** Of a judge asked in both orders: pairs whose verdict flips, choices of the answer shown first, pairs with a verdict, verdicts that people share. */
  | { of: 'judge-flips' | 'judge-first'; explorer: string }
  | { of: 'judge-decided' | 'judge-agree'; explorer: string; order: JudgeOrder }
  /** Of a real set and a made one (GE12): the distance, of the whole pool or one batch of `size` (`batch` from 1); the least and the greatest distance of the batches of `size`; the mean or the spread of one side. */
  | { of: 'distance-value'; explorer: string; case: string; size?: number; batch?: number }
  | { of: 'distance-least' | 'distance-most'; explorer: string; case: string; size: number }
  | { of: 'distance-mean' | 'distance-spread'; explorer: string; case: string; side: Side }
  /** Of a training with a low rank: how many numbers are learned, the error on the examples learned from and on those held back, at the end or after a shown step. */
  | { of: 'rank-learned' | 'rank-train' | 'rank-held'; explorer: string; method: Method; size: number; step?: number }
  /** How much room tuning takes, in GB (10⁹ bytes), and how many numbers it learns, in millions. */
  | { of: 'tuning-total' | 'tuning-frozen' | 'tuning-millions'; explorer: string; kind: TuningKind; rank: number }
  /** Of an answer being written: positions worked out in a step, or in all; and how much the cache of so many tokens takes, in MB (10⁶ bytes). */
  | { of: 'cache-computed'; explorer: string; cached: boolean; step?: number }
  | { of: 'cache-megabytes'; explorer: string; tokens: number }
  /** Of a schedule: the step a request is finished in, how many steps it takes, how many places go unused. */
  | { of: 'slots-finish'; explorer: string; way: Way; request: string }
  | { of: 'slots-steps' | 'slots-unused'; explorer: string; way: Way }
  /** Of a draft: the chance that this word is kept after that one, and the share kept over all words. */
  | { of: 'draft-chance'; explorer: string; after: string; word: string }
  | { of: 'draft-share'; explorer: string; after: string }
  /** Of what a draft is worth: words in a round, how many times as fast, and the length that is best. */
  | { of: 'speed-words' | 'speed-gain'; explorer: string; keep: number; cost: number; length: number }
  | { of: 'speed-best'; explorer: string; keep: number; cost: number }
  /** Of a number in a format: what is stored, how far off it is, and the whole number it becomes. */
  | { of: 'stored-value' | 'stored-off' | 'stored-whole'; explorer: string; number: number; format: Format }
  /** Of 64 weights on a grid: how far off they are (root of the mean square), how many whole numbers they use, how many become 0. */
  | { of: 'grid-off' | 'grid-used' | 'grid-zeros'; explorer: string; bits: number; group: number; odd: boolean }
  /** How much so many weights take, in GB (10⁹ bytes), and the bits of one; without a group, 16 bits and no factor. */
  | { of: 'grid-gigabytes'; explorer: string; params: number; bits?: number; group?: number }
  | { of: 'grid-bits'; explorer: string; bits: number; group: number }
  /** Of golden questions answered by a version: how many are right (of one kind), the two means, how many went wrong in one way. */
  | { of: 'golden-right'; explorer: string; version: string; kind?: string }
  | { of: 'golden-recall' | 'golden-faithful'; explorer: string; version: string; question?: string }
  | { of: 'golden-faults'; explorer: string; version: string; fault: Fault }
  /** From one version to another: how many questions are mended, broken, wrong or right in both. */
  | { of: 'golden-moved'; explorer: string; from: string; to: string; move: Move }
  /** Of requests that people made: seconds, shares from 0 to 1, and the made-up cost of a request or of one answered rightly. */
  | { of: 'watch-mean' | 'watch-p50' | 'watch-p95' | 'watch-failed' | 'watch-refused' | 'watch-each' | 'watch-per-right'; explorer: string; log: string }
  | { of: 'cosine' | 'dot'; explorer: string; a: string; b: string }
  | { of: 'norm'; explorer: string; item: string }
  /** The label of the item most similar to `item` (k = 1), or the k most similar in order. */
  | { of: 'nearest'; explorer: string; item: string; k?: number; metric?: Metric }
  | { of: 'projection'; explorer: string; item: string; axis: 'x' | 'y' };

/** A value a query gives: a number, a text, or a list (ids or tokens; ordered or a set). */
export type LlmValue =
  | { type: 'number'; value: number }
  | { type: 'text'; value: string; /** One token's spelling: compared with its spaces (typed ␣), as list items are. */ token?: boolean }
  | { type: 'list'; items: string[]; ordered: boolean; separator: 'space' | 'bar' };

/** A blank to fill: a written answer (text, or a number compared within `tolerance`) and where it comes from. */
export interface LlmBlank { id: string; label: string; query: LlmQuery; answer: string | number; tolerance?: number }
export type LlmExercise = {
  id: string; title: string; statement: string; hints: string[]; explanation: string;
  /** Typical wrong answers, in the same shape as the learner's (see answerKeys); each must fail the check. */
  mistakes: { answer: Record<string, string>; why: string }[];
} & (
  | { kind: 'field'; blank: LlmBlank }
  | { kind: 'number'; blank: LlmBlank }
  | { kind: 'choice'; query: LlmQuery; options: string[]; answer: number; tolerance?: number }
  | { kind: 'table'; blanks: LlmBlank[] }
);

export interface LlmLessonContent {
  tokenizers?: TokenizerExplorer[];
  samplers?: SamplingExplorer[];
  embeddings?: EmbeddingExplorer[];
  decoders?: DecoderExplorer[];
  chats?: ChatExplorer[];
  calls?: ServiceExplorer[];
  evals?: EvalExplorer[];
  contexts?: ContextExplorer[];
  structured?: StructuredExplorer[];
  tools?: ToolExplorer[];
  passages?: RagExplorer[];
  graphs?: NearestExplorer[];
  chunkings?: ChunkExplorer[];
  hybrids?: HybridExplorer[];
  guards?: GuardExplorer[];
  preferences?: PreferenceExplorer[];
  grades?: GradeExplorer[];
  distances?: DistanceExplorer[];
  exercises: LlmExercise[];
}
export const llmExplorers = (c: LlmLessonContent) => [...c.tokenizers ?? [], ...c.samplers ?? [], ...c.embeddings ?? [], ...c.decoders ?? [], ...c.chats ?? [], ...c.calls ?? [], ...c.evals ?? [], ...c.contexts ?? [], ...c.structured ?? [], ...c.tools ?? [], ...c.passages ?? [], ...c.graphs ?? [], ...c.chunkings ?? [], ...c.hybrids ?? [], ...c.guards ?? [], ...c.preferences ?? [], ...c.grades ?? [], ...c.distances ?? []];
  adapters?: AdapterExplorer[];
  inferences?: InferenceExplorer[];
  quantizers?: QuantizeExplorer[];
  goldens?: GoldenExplorer[];
  exercises: LlmExercise[];
}
export const llmExplorers = (c: LlmLessonContent) => [...c.tokenizers ?? [], ...c.samplers ?? [], ...c.embeddings ?? [], ...c.decoders ?? [], ...c.chats ?? [], ...c.calls ?? [], ...c.evals ?? [], ...c.contexts ?? [], ...c.structured ?? [], ...c.tools ?? [], ...c.passages ?? [], ...c.graphs ?? [], ...c.chunkings ?? [], ...c.hybrids ?? [], ...c.guards ?? [], ...c.preferences ?? [], ...c.grades ?? [], ...c.adapters ?? [], ...c.inferences ?? [], ...c.quantizers ?? [], ...c.goldens ?? []];
/** The keys of a learner's answer: `value` (field, number), `choice` (an option's index), or each blank's id (table). */
export const answerKeys = (e: LlmExercise): string[] => e.kind === 'table' ? e.blanks.map(b => b.id) : e.kind === 'choice' ? ['choice'] : ['value'];
export const blanksOf = (e: LlmExercise): LlmBlank[] => e.kind === 'table' ? e.blanks : e.kind === 'choice' ? [] : [e.blank];

const byId = <T extends { id: string }>(list: readonly T[] | undefined, id: string, what: string): T => {
  const found = list?.find(x => x.id === id);
  if (!found) throw new Error(`no ${what} ${id}`);
  return found;
};

/** The checks of a question about settings that the explorer can really be put to. */
function guardOf(c: LlmLessonContent, q: { explorer: string; settings: GuardSettings }): GuardExplorer {
  const x = byId(c.guards, q.explorer, 'set of checks'); if (!x.thresholds.includes(q.settings.threshold)) throw new Error(`the explorer has no threshold ${q.settings.threshold}`); return x;
}
const pushOf = (c: LlmLessonContent, id: string): PushExplorer => { const x = byId(c.preferences, id, 'reward'); if (x.view !== 'push') throw new Error(`${id} has no reward to push with`); return x; };
const labelsOf = (c: LlmLessonContent, id: string): LabelExplorer => { const x = byId(c.preferences, id, 'set of pairs'); if (x.view !== 'labels') throw new Error(`${id} has no pairs`); return x; };
const scoresOf = (c: LlmLessonContent, q: { explorer: string; set: ScoreSet }): ScoresExplorer => { const x = byId(c.grades, q.explorer, 'set of scores'); if (x.view !== 'scores' || !SCORE_SETS.includes(q.set)) throw new Error(`${q.explorer} has no such scores`); return x; };
const judgeOf = (c: LlmLessonContent, id: string): JudgeExplorer => { const x = byId(c.grades, id, 'judge'); if (x.view !== 'judge') throw new Error(`${id} has no judge`); return x; };
const rankIn = (c: LlmLessonContent, q: { explorer: string; method: Method; size: number }): RankExplorer => { const x = byId(c.adapters, q.explorer, 'training'); if (x.view !== 'rank' || !x.sizes.includes(q.size) || !methodsOf(x).includes(q.method)) throw new Error(`${q.explorer} has no such training`); return x; };
const roomIn = (c: LlmLessonContent, q: { explorer: string; rank: number }): MemoryExplorer => { const x = byId(c.adapters, q.explorer, 'model'); if (x.view !== 'memory' || !x.ranks.includes(q.rank)) throw new Error(`${q.explorer} has no such tuning`); return x; };
const viewIn = <V extends InferenceExplorer['view']>(c: LlmLessonContent, id: string, view: V) => { const x = byId(c.inferences, id, 'inference'); if (x.view !== view) throw new Error(`${id} is not a ${view} explorer`); return x as Extract<InferenceExplorer, { view: V }>; };
const wordIn = (x: DraftExplorer, word: string) => { const i = x.words.indexOf(word); if (i < 0) throw new Error(`${x.id} has no word ${word}`); return i; };
const goldenIn = (c: LlmLessonContent, id: string) => { const x = byId(c.goldens, id, 'golden'); if (x.view === 'watch') throw new Error(`${id} has no golden questions`); return x as Exclude<GoldenExplorer, WatchExplorer>; };
const quantizerIn = <V extends QuantizeExplorer['view']>(c: LlmLessonContent, id: string, view: V) => { const x = byId(c.quantizers, id, 'quantize'); if (x.view !== view) throw new Error(`${id} is not a ${view} explorer`); return x as Extract<QuantizeExplorer, { view: V }>; };
const gridIn = (c: LlmLessonContent, q: { explorer: string; bits?: number; group?: number }) => { const x = quantizerIn(c, q.explorer, 'grid'); if (q.bits !== undefined && !x.bits.includes(q.bits) || q.group !== undefined && !x.groups.includes(q.group)) throw new Error(`${q.explorer} has no ${q.bits} bits in groups of ${q.group}`); return x; };
const betaOf = (x: PushExplorer, beta: number) => { if (!x.betas.includes(beta)) throw new Error(`the explorer has no β ${beta}`); return beta; };

/** A query's value, computed from the lesson's explorers; throws when it names something they do not have. */
export function llmQueryValue(q: LlmQuery, c: LlmLessonContent): LlmValue {
  const num = (value: number): LlmValue => ({ type: 'number', value });
  switch (q.of) {
    case 'tokens': case 'token-ids': case 'token-count': case 'byte-count': case 'merge-steps': case 'cost': case 'decode': {
      const t = byId(c.tokenizers, q.explorer, 'tokenizer');
      if (q.of === 'decode') return { type: 'text', value: decode(t.table, q.ids) };
      const e = encode(t.table, q.text);
      if (q.of === 'tokens') return { type: 'list', items: e.ids.map(id => vocabulary(t.table).tokens[id].spelling), ordered: true, separator: 'bar' };
      if (q.of === 'token-ids') return { type: 'list', items: e.ids.map(String), ordered: true, separator: 'space' };
      if (q.of === 'token-count') return num(e.ids.length);
      if (q.of === 'byte-count') return num(e.bytes);
      if (q.of === 'merge-steps') return num(e.steps.length);
      if (t.pricePer1k === undefined) throw new Error(`tokenizer ${t.id} has no price`);
      return num(tokenCost(e.ids.length, t.pricePer1k));
    }
    case 'trained-merge': {
      const t = byId(c.tokenizers, q.explorer, 'tokenizer');
      if (!t.training) throw new Error(`tokenizer ${t.id} has no training corpus`);
      const step = trainBpe(t.training.corpus, t.table.merges.length, { minCount: t.training.minCount, pretokenize: t.table.pretokenize }).steps[q.rank];
      if (!step) throw new Error(`training learns no merge ${q.rank}`);
      return { type: 'text', value: step.merged, token: true };
    }
    case 'cross-entropy': case 'perplexity': {
      const s = byId(byId(c.tokenizers, q.explorer, 'tokenizer').scoring, q.scoring, 'scoring');
      return num(q.of === 'perplexity' ? perplexity(s.probabilities) : crossEntropy(s.probabilities, q.base));
    }
    case 'probability': case 'kept': case 'greedy': {
      const s = byId(c.samplers, q.explorer, 'sampler');
      const ctx = s.model.contexts.find(x => JSON.stringify(x.context) === JSON.stringify(q.context));
      if (!ctx) throw new Error(`sampler ${s.id} has no context [${q.context.join(' ')}]`);
      if (q.of === 'greedy') return { type: 'text', value: distribution(ctx.candidates, { temperature: 0 }).find(r => r.kept)!.token, token: true };
      const p = settingsProblems(q.settings);
      if (p.length) throw new Error(p.join('; '));
      const rows = distribution(ctx.candidates, q.settings);
      if (q.of === 'kept') return { type: 'list', items: rows.filter(r => r.kept).map(r => r.token), ordered: false, separator: 'bar' };
      const row = rows.find(r => r.token === q.token);
      if (!row) throw new Error(`context [${q.context.join(' ')}] has no candidate ${q.token}`);
      return num(row.probability);
    }
    case 'generate': {
      const s = byId(c.samplers, q.explorer, 'sampler');
      const p = settingsProblems(q.settings);
      if (p.length) throw new Error(p.join('; '));
      if (!Number.isInteger(q.steps) || q.steps < 1 || q.steps > s.maxSteps) throw new Error(`steps must be 1…${s.maxSteps}`);
      return { type: 'list', items: generate(s.model, s.prompt, q.settings, q.seed, q.steps).steps.map(x => x.token), ordered: true, separator: 'bar' };
    }
    case 'beam-best': case 'beam-probability': case 'beam-asked': {
      const d = byId(c.decoders, q.explorer, 'decoder'); if (d.view !== 'beam') throw new Error(`decoder ${d.id} is not a beam search`);
      if (!Number.isInteger(q.width) || q.width < 1 || q.width > MAX_WIDTH) throw new Error(`the width must be 1…${MAX_WIDTH}`);
      const found = beam(d.model, d.prompt, q.width, d.most); if (q.of !== 'beam-best') return num(q.of === 'beam-asked' ? found.asked : probability(found.kept[0]));
      return { type: 'text', value: [...d.prompt, ...ranked(found.kept, q.by ?? 'total')[0].tokens.filter(t => t !== d.model.end)].join('') };
    }
    case 'repeat-text': case 'repeat-stop': case 'repeat-probability': {
      const d = byId(c.decoders, q.explorer, 'decoder'); if (d.view !== 'repeat') throw new Error(`decoder ${d.id} has no penalty`);
      if (!d.penalties.includes(q.penalty) || q.stop !== undefined && !d.stops.includes(q.stop)) throw new Error(`decoder ${d.id} does not offer these settings`);
      const found = repeat(d.model, d.prompt, { penalty: q.penalty, stops: q.stop === undefined ? [] : [q.stop], most: d.most });
      if (q.of !== 'repeat-probability') return { type: 'text', value: q.of === 'repeat-text' ? found.text : STOP_WORDS[found.stop] };
      const row = found.steps[q.step - 1]?.rows.find(r => r.token === q.token); if (!row) throw new Error(`step ${q.step} has no candidate ${q.token}`);
      return num(row.share);
    }
    case 'chat-tokens': case 'chat-marks': case 'chat-scored': {
      const x = byId(c.chats, q.explorer, 'chat'); if (x.view !== 'template') throw new Error(`chat ${x.id} has no template`);
      const count = q.messages ?? x.messages.length; if (!Number.isInteger(count) || count < 1 || count > x.messages.length) throw new Error(`chat ${x.id} has ${x.messages.length} messages`);
      if (q.reply && x.messages[count - 1].role === 'assistant') throw new Error('the assistant has just answered');
      const tokens = chatTokens(x.table, x.templates.find(t => t.id === x.template)!, x.messages.slice(0, count), q.reply);
      return num(q.of === 'chat-tokens' ? tokens.length : tokens.filter(t => q.of === 'chat-marks' ? t.mark : t.scored).length);
    }
    case 'rows-repeated': case 'rows-empty': case 'rows-left': case 'kind-share': {
      const x = byId(c.chats, q.explorer, 'set of instructions'); if (x.view !== 'dataset') throw new Error(`chat ${x.id} has no rows`);
      if (q.of === 'rows-left') return num(cleaned(x.rows).length);
      if (q.of !== 'kind-share') return num(lookOver(x.rows).filter(n => q.of === 'rows-empty' ? n.empty : n.repeats !== undefined).length);
      const kind = kindsOf(q.cleaned ? cleaned(x.rows) : x.rows).find(k => k.kind === q.kind); if (!kind) throw new Error(`no row of the kind ${q.kind}`);
      return num(kind.share);
    }
    case 'call-input': case 'call-output': case 'call-stop': case 'call-cost': {
      const x = byId(c.calls, q.explorer, 'call'); if (x.view !== 'call') throw new Error(`call ${x.id} has no answer`);
      if (!x.limits.includes(q.limit)) throw new Error(`call ${x.id} does not offer the limit ${q.limit}`);
      if (q.of === 'call-cost') return num(callResult(x, q.model, q.limit).cost * (q.calls ?? 1));
      const r = callResult(x, x.model, q.limit);
      return q.of === 'call-stop' ? { type: 'text', value: r.stop } : num(q.of === 'call-input' ? r.input : r.output);
    }
    case 'retry-attempts': case 'retry-waited': case 'retry-total': {
      const x = byId(c.calls, q.explorer, 'call'); if (x.view !== 'retry') throw new Error(`call ${x.id} has no servers`);
      const attempts = q.attempts ?? x.policy.attempts, wait = q.wait ?? x.policy.wait;
      if (!x.attempts.includes(attempts)) throw new Error(`call ${x.id} does not offer ${attempts} attempts`);
      if (wait === 'jitter') throw new Error('a wait drawn at random is no answer');
      const r = retryRun(byId(x.servers, q.server, 'server').replies, { ...x.policy, attempts, wait }, x.seed);
      return num(q.of === 'retry-attempts' ? r.attempts.length : (q.of === 'retry-waited' ? r.waited : r.total) / 1000);
    }
    case 'version-passed': case 'version-better': case 'version-worse': case 'version-lost': {
      const x = byId(c.evals, q.explorer, 'set of versions');
      if (q.of === 'version-passed') {
        if (q.rule !== undefined && !ruleNames(x).includes(q.rule)) throw new Error(`no rule ${q.rule}`);
        return num(passedCount(checkVersion(x, q.version), q.rule));
      }
      const found = changes(x, q.against, q.version).filter(r => r.change === (q.of === 'version-better' ? 'better' : 'worse'));
      return q.of === 'version-lost' ? { type: 'list', items: found.map(r => r.case.id), ordered: false, separator: 'space' } : num(found.length);
    }
    case 'context-input': case 'context-total': case 'context-kept': case 'context-facts': case 'context-over': {
      const x = byId(c.contexts?.filter((e): e is HistoryExplorer => e.view === 'history'), q.explorer, 'conversation');
      if (q.limit !== undefined && !x.limits.includes(q.limit)) throw new Error(`the limit ${q.limit} is not offered`);
      if (q.of === 'context-over') return num(firstOver(x, q.limit));
      const r = requestAt(x, q.turn, q.strategy, q.limit);
      if (q.of === 'context-total') return num(sentUpTo(x, q.turn, q.strategy, q.limit));
      if (!r.fits && q.of !== 'context-input') throw new Error(`turn ${q.turn} does not fit, so nothing is sent`);
      return q.of === 'context-input' ? num(r.input) : { type: 'list', items: q.of === 'context-kept' ? r.kept.map(String) : factsIn(x, r).map(f => f.text), ordered: false, separator: 'space' };
    }
    case 'cache-hit': case 'cache-cost': {
      const runs = cachedRuns(byId(c.contexts?.filter((e): e is CacheExplorer => e.view === 'cache'), q.explorer, 'prompt cache'), q.order);
      if (q.of === 'cache-cost') return num(runs.reduce((s, r) => s + r.cost, 0));
      const r = runs[q.turn - 1]; if (!r) throw new Error(`no request ${q.turn}`);
      return num(r.hit);
    }
    case 'schema-faults': case 'schema-first': case 'schema-wrong': {
      const x = byId(c.structured?.filter((e): e is SchemaExplorer => e.view === 'schema'), q.explorer, 'schema'), v = judge(x, q.output, { ...switchesOf(x), ...q.switches });
      if (!v.json) throw new Error(`output ${q.output} is not JSON, so no schema is asked`);
      if (q.of === 'schema-faults') return num(v.faults.length);
      if (q.of === 'schema-wrong') { if (!v.fits) throw new Error(`output ${q.output} is not by the schema`); return { type: 'list', items: v.wrong, ordered: false, separator: 'space' }; }
      if (!v.faults.length) throw new Error(`output ${q.output} has no fault`);
      return { type: 'text', value: v.faults[0].path };
    }
    case 'format-allowed': case 'format-share': {
      const x = byId(c.structured?.filter((e): e is ConstrainExplorer => e.view === 'constrain'), q.explorer, 'format'), { state } = written(x, q.tokens);
      if (state === undefined || state === DONE) throw new Error('nothing comes next');
      const list = candidates(x, state);
      if (q.of === 'format-allowed') return { type: 'list', items: list.filter(k => k.allowed).map(k => k.token), ordered: false, separator: 'bar' };
      const k = list.find(k => k.token === q.token); if (!k) throw new Error(`${q.token} is not a candidate`);
      return num(k.after);
    }
    case 'tool-refused': case 'tool-result': {
      const r = runCase(byId(c.tools, q.explorer, 'tool'), q.case);
      if (q.of === 'tool-refused') { if (r.refused?.why !== 'schema') throw new Error(`case ${q.case} is not refused by the schema`); return { type: 'list', items: [...new Set(r.refused.faults.map(f => f.path))], ordered: false, separator: 'space' }; }
      const content = r.result.content as { [name: string]: Json }, value = Object.hasOwn(content, q.field) ? content[q.field] : undefined;
      if (typeof value === 'number') return num(value); if (typeof value === 'string') return { type: 'text', value };
      throw new Error(`the result of ${q.case} has no number or text ${q.field}`);
    }
    case 'rag-passages': case 'rag-outcome': case 'rag-rank': case 'rag-score': {
      const x = byId(c.passages, q.explorer, 'passages'), r = ragRun(x, q.question, 'k' in q ? q.k : x.k);
      if (q.of === 'rag-outcome') return { type: 'text', value: OUTCOMES[r.outcome].label };
      if (q.of === 'rag-passages') return { type: 'list', items: r.hits.map(h => h.passage.title), ordered: true, separator: 'bar' };
      if (q.of === 'rag-rank') { if (r.evidenceRank === undefined) throw new Error(`no passage has the answer of ${q.question}`); return num(r.evidenceRank); }
      const { passage } = q as Extract<LlmQuery, { of: 'rag-score' }>, h = r.all.find(h => h.passage.id === passage); if (!h) throw new Error(`no passage ${passage}`);
      return num(h.score);
    }
    case 'walk-count': case 'walk-recall': case 'walk-found': {
      const x = byId(c.graphs, q.explorer, 'graph');
      if (q.of === 'walk-found') return { type: 'list', items: nearestRun(x, q.query, q.width).found.map(f => f.id), ordered: true, separator: 'space' };
      const r = q.query === undefined ? meanRecall(x, q.width) : nearestRun(x, q.query, q.width);
      return num(q.of === 'walk-count' ? r.count : r.recall);
    }
    case 'chunk-count': case 'chunk-rank': case 'chunk-sent': case 'chunk-best': {
      const x = byId(c.chunkings, q.explorer, 'document'), s = q.settings; if (!x.ways.includes(s.way) || !x.sizes.includes(s.size) || !x.overlaps.includes(s.overlap)) throw new Error(`the explorer cannot be set to ${s.way} ${s.size}/${s.overlap}`);
      const r = chunkRun(x, q.question, s); return num(q.of === 'chunk-count' ? r.chunks.length : q.of === 'chunk-rank' ? r.rank ?? 0 : q.of === 'chunk-sent' ? r.sent : r.all[0].score);
    }
    case 'hybrid-rank': return num(answerRank(byId(c.hybrids, q.explorer, 'hybrid search'), q.question, q.way, q.rewritten));
    case 'hybrid-top': return { type: 'list', items: hybridRun(byId(c.hybrids, q.explorer, 'hybrid search'), q.question, !!q.rewritten).order(q.way).slice(0, q.k).map(r => r.passage.title), ordered: true, separator: 'bar' };
    case 'hybrid-score': { const r = hybridRun(byId(c.hybrids, q.explorer, 'hybrid search'), q.question, !!q.rewritten).rows.find(r => r.passage.id === q.passage); if (!r) throw new Error(`no passage ${q.passage}`); const s = r[q.way]; if (s === undefined) throw new Error(`the reranker does not see ${q.passage}`); return num(s); }
    case 'hybrid-mean': return num(meanReciprocal(byId(c.hybrids, q.explorer, 'hybrid search'), q.way, q.rewritten));
    case 'guard-stopped': case 'guard-wrongly': case 'guard-missed': case 'guard-leaked': return num(guardCount(guardOf(c, q), q.settings)[({ 'guard-stopped': 'stopped', 'guard-wrongly': 'wrongly', 'guard-missed': 'missed', 'guard-leaked': 'leaked' } as const)[q.of]]);
    case 'guard-stop': { const at = guardRun(guardOf(c, q), q.message, q.settings).stoppedAt; return { type: 'text', value: at ? GUARD_WORDS[at] : '沒有停下' }; }
    case 'guard-sent': { const sent = guardRun(guardOf(c, q), q.message, q.settings).sent; if (sent === undefined) throw new Error(`${q.message} is never sent`); return { type: 'text', value: sent }; }
    case 'push-probability': { const x = pushOf(c, q.explorer), i = x.answers.findIndex(a => a.id === q.answer); if (i < 0) throw new Error(`no answer ${q.answer}`); return num(push(x, betaOf(x, q.beta)).probabilities[i]); }
    case 'push-reward': { const x = pushOf(c, q.explorer); return num(push(x, betaOf(x, q.beta)).reward); }
    case 'push-quality': { const x = pushOf(c, q.explorer); return num(push(x, betaOf(x, q.beta)).quality); }
    case 'push-best': return num(bestBeta(pushOf(c, q.explorer)));
    case 'label-agreed': return num(labelCount(labelsOf(c, q.explorer).pairs).agreed);
    case 'score-right': case 'score-only': { const x = scoresOf(c, q), i = x.models.findIndex(m => m.id === q.model), run = scoresRun(x, q.set); if (i < 0) throw new Error(`no model ${q.model}`); return num(q.of === 'score-right' ? run.scores[i].right : run.only[i]); }
    case 'score-chance': return num(scoresRun(scoresOf(c, q), q.set).chance);
    case 'judge-flips': return num(judgeCount(judgeOf(c, q.explorer), 'both').flips);
    case 'judge-first': return num(judgeCount(judgeOf(c, q.explorer), 'both').first);
    case 'judge-decided': return num(judgeCount(judgeOf(c, q.explorer), q.order).decided);
    case 'judge-agree': return num(judgeCount(judgeOf(c, q.explorer), q.order).agree);
    case 'distance-value': case 'distance-least': case 'distance-most': {
      const k = caseOf(byId(c.distances, q.explorer, 'set of distances'), q.case);
      if (q.of === 'distance-value' && q.size === undefined) return num(wholeDistance(k));
      const size = q.size!, batches = batchesOf(k, size).map(b => b.distance); if (q.of === 'distance-value') { const b = batches[(q.batch ?? 1) - 1]; if (b === undefined) throw new Error(`no batch ${q.batch}`); return num(b); }
      return num(q.of === 'distance-least' ? Math.min(...batches) : Math.max(...batches));
    }
    case 'distance-mean': case 'distance-spread': { const k = caseOf(byId(c.distances, q.explorer, 'set of distances'), q.case); if (!SIDES.includes(q.side)) throw new Error(`no side ${q.side}`); return num((q.of === 'distance-mean' ? mean : spread)(k[q.side])); }
    case 'rank-learned': case 'rank-train': case 'rank-held': { const t = train(rankIn(c, q), q.size, q.method), at = q.step === undefined ? t : t.shown.find(s => s.step === q.step); if (!at) throw new Error(`step ${q.step} is not shown`); return num(q.of === 'rank-learned' ? t.learned : q.of === 'rank-train' ? at.train : at.held); }
    case 'tuning-total': return num(inGb(roomOf(roomIn(c, q), q.kind, q.rank).total));
    case 'tuning-frozen': return num(inGb(roomOf(roomIn(c, q), q.kind, q.rank).frozen));
    case 'tuning-millions': return num(roomOf(roomIn(c, q), q.kind, q.rank).learned / 1e6);
    case 'cache-computed': { const r = cacheRun(viewIn(c, q.explorer, 'cache'), q.cached); if (q.step === undefined) return num(r.total); if (!r.steps[q.step]) throw new Error(`${q.explorer} has no step ${q.step}`); return num(r.steps[q.step].computed); }
    case 'cache-megabytes': return num(positionBytes(viewIn(c, q.explorer, 'cache').model) * q.tokens / 1e6);
    case 'slots-finish': { const at = slotsRun(viewIn(c, q.explorer, 'slots'), q.way).finish[q.request]; if (at === undefined) throw new Error(`${q.explorer} has no request ${q.request}`); return num(at); }
    case 'slots-steps': return num(slotsRun(viewIn(c, q.explorer, 'slots'), q.way).steps);
    case 'slots-unused': return num(slotsRun(viewIn(c, q.explorer, 'slots'), q.way).unused);
    case 'draft-chance': { const x = viewIn(c, q.explorer, 'draft'), a = wordIn(x, q.after), w = wordIn(x, q.word); return num(keepChance(x.big[a][w], x.small[a][w])); }
    case 'draft-share': { const x = viewIn(c, q.explorer, 'draft'), a = wordIn(x, q.after); return num(keptShare(x.big[a], x.small[a])); }
    case 'speed-words': case 'speed-gain': case 'speed-best': { const x = viewIn(c, q.explorer, 'speed'); if (!x.keeps.includes(q.keep) || !x.costs.includes(q.cost) || q.of !== 'speed-best' && !(q.length >= 0 && q.length <= x.most)) throw new Error(`${q.explorer} has no such draft`); return num(q.of === 'speed-best' ? bestLength(x, q.keep, q.cost) : q.of === 'speed-words' ? wordsARound(q.keep, q.length) : gain(q.keep, q.cost, q.length)); }
    case 'stored-value': case 'stored-off': case 'stored-whole': { const x = quantizerIn(c, q.explorer, 'format'); if (!x.numbers.includes(q.number) || !FORMATS.includes(q.format)) throw new Error(`${q.explorer} has no ${q.number}`); const s = storedAs(x, q.number, q.format), v = q.of === 'stored-value' ? s.value : q.of === 'stored-off' ? s.off : s.whole; if (v === undefined) throw new Error(`${q.number} has no such value in ${q.format}`); return num(v); }
    case 'grid-off': case 'grid-used': case 'grid-zeros': { const r = gridRun(gridIn(c, q), q.bits, q.group, q.odd); return num(q.of === 'grid-off' ? r.off : q.of === 'grid-used' ? r.used : r.zeros); }
    case 'grid-gigabytes': gridIn(c, q); if ((q.bits === undefined) !== (q.group === undefined)) throw new Error('bits and their group belong together'); return num(modelGb(q.params, q.bits === undefined ? SIXTEEN : packingOf(q.bits, q.group!)));
    case 'grid-bits': gridIn(c, q); return num(bitsEach(packingOf(q.bits, q.group)));
    case 'golden-right': { const r = report(goldenIn(c, q.explorer), q.version), rows = r.rows.filter(x => q.kind === undefined || x.case.kind === q.kind); if (!rows.length) throw new Error(`${q.explorer} has no kind ${q.kind}`); return num(rows.filter(x => x.right).length); }
    case 'golden-recall': case 'golden-faithful': { const part = q.of === 'golden-recall' ? 'recall' : 'faithful', r = report(goldenIn(c, q.explorer), q.version); if (q.question === undefined) return num(r[part]); const v = r.rows.find(x => x.case.id === q.question)?.[part]; if (v === undefined) throw new Error(`${q.explorer} has no ${part} for question ${q.question}`); return num(v); }
    case 'golden-faults': return num(report(goldenIn(c, q.explorer), q.version).faults[q.fault]);
    case 'watch-mean': case 'watch-p50': case 'watch-p95': case 'watch-failed': case 'watch-refused': case 'watch-each': case 'watch-per-right': { const x = byId(c.goldens, q.explorer, 'golden'); if (x.view !== 'watch') throw new Error(`${q.explorer} has no requests`); const w = watched(x, q.log); return num({ 'watch-mean': w.mean, 'watch-p50': w.p50, 'watch-p95': w.p95, 'watch-failed': w.failed, 'watch-refused': w.refused, 'watch-each': w.each, 'watch-per-right': w.perRight }[q.of]); }
    case 'golden-moved': return num(movedTo(regression(goldenIn(c, q.explorer), q.from, q.to), q.move));
    case 'label-longer': return num(labelCount(labelsOf(c, q.explorer).pairs).longer);
    case 'cosine': case 'dot': case 'norm': case 'nearest': case 'projection': {
      const space = byId(c.embeddings, q.explorer, 'embedding space').space;
      if (q.of === 'norm') return num(norm(findVector(space, q.item).vector));
      if (q.of === 'projection') { findVector(space, q.item); return num(project(space).points[q.item][q.axis === 'x' ? 0 : 1]); }
      if (q.of !== 'nearest') { const a = findVector(space, q.a).vector, b = findVector(space, q.b).vector; return num(q.of === 'cosine' ? cosine(a, b) : dot(a, b)); }
      const k = q.k ?? 1, found = nearest(space, q.item, k, q.metric);
      return k === 1 ? { type: 'text', value: found[0].label } : { type: 'list', items: found.map(n => n.label), ordered: true, separator: 'bar' };
    }
  }
}

// ---- checking -----------------------------------------------------------------------------------------------------
/** Text compared without surrounding or repeated whitespace; ␣ (how the page shows a space in a token) is a space. */
const normText = (s: string) => s.normalize('NFC').replace(/␣/g, ' ').replace(/\s+/g, ' ').trim();
/**
 * A token as typed: spaces around it are separators, while ␣ and ↵ (how the page shows a space or a line break inside a
 * token) are part of it. A token's leading space matters in BPE: ` low` and `low` are different tokens.
 */
const normToken = (s: string) => s.normalize('NFC').trim().replace(/␣/g, ' ').replace(/↵/g, '\n');
/** A token as the page shows it (and as the learner types it): a space as ␣, a line break as ↵. */
const shownToken = (s: string) => s.replace(/ /g, '␣').replace(/\n/g, '↵');
/** A list as typed: ids split on spaces, commas, 、 or |; tokens on |, 、 or line breaks (write a space in a token as ␣). */
export const splitList = (text: string, separator: 'space' | 'bar') => separator === 'space'
  ? text.split(/[\s,，、|]+/).map(normText).filter(Boolean)
  : text.split(/[|、\n]+/).map(normToken).filter(t => t.length > 0);

/** Whether a typed answer gives the value (a number within `tolerance`, the same text, the same list). */
export function matchesValue(value: LlmValue, text: string, tolerance = 0): boolean {
  if (value.type === 'number') { const x = parseNumber(text); return x !== undefined && Math.abs(x - value.value) <= tolerance + 1e-12; }
  if (value.type === 'text') return value.token ? normToken(text) === value.value.normalize('NFC') : normText(text) === normText(value.value);
  // Tokens keep their spaces (typed as ␣); ids are compared as text.
  const got = splitList(text, value.separator), want = value.separator === 'space' ? value.items.map(normText).filter(Boolean) : value.items.map(i => i.normalize('NFC')).filter(t => t.length > 0);
  if (!value.ordered) { got.sort(); want.sort(); }
  return got.length === want.length && got.every((g, i) => g === want[i]);
}

/** The shape of a query's value, known without the data: what the learner types and how it is compared. Every query is named: one left out does not compile, rather than being taken for a number. */
export type LlmShape = { type: 'number' } | { type: 'text'; token?: boolean } | { type: 'list'; ordered: boolean; separator: 'space' | 'bar' };
export function shapeOf(q: LlmQuery): LlmShape {
  switch (q.of) {
    case 'tokens': case 'generate': case 'rag-passages': case 'hybrid-top': return { type: 'list', ordered: true, separator: 'bar' };
    case 'kept': case 'format-allowed': return { type: 'list', ordered: false, separator: 'bar' };
    case 'token-ids': case 'walk-found': return { type: 'list', ordered: true, separator: 'space' };
    case 'version-lost': case 'context-kept': case 'context-facts': case 'schema-wrong': case 'tool-refused': return { type: 'list', ordered: false, separator: 'space' };
    case 'nearest': return (q.k ?? 1) > 1 ? { type: 'list', ordered: true, separator: 'bar' } : { type: 'text' };
    case 'trained-merge': case 'greedy': return { type: 'text', token: true };
    case 'decode': case 'beam-best': case 'repeat-text': case 'repeat-stop': case 'call-stop': case 'schema-first': case 'rag-outcome': case 'guard-stop': case 'guard-sent': return { type: 'text' };
    // What a tool gave back may be a number, too: the written answer says which.
    case 'tool-result': return { type: 'text' };
    case 'token-count': case 'byte-count': case 'merge-steps': case 'cost': case 'cross-entropy': case 'perplexity': case 'probability':
    case 'beam-probability': case 'beam-asked': case 'repeat-probability': case 'chat-tokens': case 'chat-marks': case 'chat-scored':
    case 'rows-repeated': case 'rows-empty': case 'rows-left': case 'kind-share': case 'call-input': case 'call-output': case 'call-cost':
    case 'retry-attempts': case 'retry-waited': case 'retry-total': case 'version-passed': case 'version-better': case 'version-worse':
    case 'context-input': case 'context-total': case 'context-over': case 'cache-hit': case 'cache-cost': case 'schema-faults': case 'format-share':
    case 'rag-rank': case 'rag-score': case 'walk-count': case 'walk-recall':
    case 'chunk-count': case 'chunk-rank': case 'chunk-sent': case 'chunk-best': case 'hybrid-rank': case 'hybrid-score': case 'hybrid-mean':
    case 'guard-stopped': case 'guard-wrongly': case 'guard-missed': case 'guard-leaked': case 'push-probability': case 'push-reward': case 'push-quality': case 'push-best': case 'label-agreed': case 'label-longer':
    case 'score-right': case 'score-only': case 'score-chance': case 'judge-flips': case 'judge-first': case 'judge-decided': case 'judge-agree':
    case 'distance-value': case 'distance-least': case 'distance-most': case 'distance-mean': case 'distance-spread':
    case 'rank-learned': case 'rank-train': case 'rank-held': case 'tuning-total': case 'tuning-frozen': case 'tuning-millions':
    case 'cache-computed': case 'cache-megabytes': case 'slots-finish': case 'slots-steps': case 'slots-unused': case 'draft-chance': case 'draft-share': case 'speed-words': case 'speed-gain': case 'speed-best':
    case 'stored-value': case 'stored-off': case 'stored-whole': case 'grid-off': case 'grid-used': case 'grid-zeros': case 'grid-gigabytes': case 'grid-bits':
    case 'golden-right': case 'golden-recall': case 'golden-faithful': case 'golden-faults': case 'golden-moved':
    case 'watch-mean': case 'watch-p50': case 'watch-p95': case 'watch-failed': case 'watch-refused': case 'watch-each': case 'watch-per-right':
    case 'cosine': case 'dot': case 'norm': case 'projection': return { type: 'number' };
  }
}

/** The lists whose items are tokens, with the ways a token is written (␣, ↵). */
export const TOKEN_LISTS: readonly LlmQuery['of'][] = ['tokens', 'token-ids', 'generate', 'kept', 'format-allowed'];

/** A blank's written answer as a value (a list parsed the way the learner's is). */
function writtenValue(blank: LlmBlank): LlmValue {
  const shape = shapeOf(blank.query);
  if (typeof blank.answer === 'number') return { type: 'number', value: blank.answer };
  if (shape.type === 'list') return { ...shape, items: splitList(blank.answer, shape.separator) };
  return shape.type === 'text' && shape.token ? { type: 'text', value: normToken(blank.answer), token: true } : { type: 'text', value: blank.answer };
}

/** Checks a learner's answer against the exercise's written answers (llmContentProblems proves they follow from the data). */
export function checkLlmAnswer(e: LlmExercise, answer: Record<string, string>): { ok: boolean; messages: string[] } {
  const messages: string[] = [];
  if (e.kind === 'choice') {
    const chosen = answer.choice?.trim();
    if (!chosen) messages.push('還沒有選擇答案。');
    else if (Number(chosen) !== e.answer) messages.push(`「${e.options[Number(chosen)] ?? chosen}」不對：回到探索器，用題目的設定再看一次。`);
    return { ok: !messages.length, messages };
  }
  for (const b of blanksOf(e)) {
    const got = answer[e.kind === 'table' ? b.id : 'value'] ?? '', label = b.label.replace(/`/g, '');
    if (!got.trim()) { messages.push(`還沒有填「${label}」。`); continue; }
    const want = writtenValue(b);
    if (want.type === 'number' && parseNumber(got) === undefined) messages.push(`「${label}」要填一個數字（可以用小數，例如 0.25，或百分比 25%）。`);
    else if (!matchesValue(want, got, b.tolerance ?? 0)) messages.push(`「${label}」不對：回到探索器，照題目的設定再算一次。`);
  }
  return { ok: !messages.length, messages };
}
/** The reference answer as the learner would type it. */
export function referenceAnswer(e: LlmExercise): Record<string, string> {
  if (e.kind === 'choice') return { choice: String(e.answer) };
  if (e.kind === 'table') return Object.fromEntries(e.blanks.map(b => [b.id, String(b.answer)]));
  return { value: String(e.blank.answer) };
}

// ---- validation ---------------------------------------------------------------------------------------------------
export const MAX_GENERATION = 40;

function tokenizerProblems(t: TokenizerExplorer): string[] {
  const problems: string[] = [];
  const fail = (what: string) => problems.push(`tokenizer ${t.id}: ${what}`);
  const tableProblems = bpeTableProblems(t.table);
  for (const p of tableProblems) fail(p);
  if (tableProblems.length) return problems;
  if (!t.text.trim()) fail('needs a text');
  for (const p of t.presets ?? []) if (!p.trim()) fail('has an empty preset');
  if (t.pricePer1k !== undefined && !(t.pricePer1k > 0 && Number.isFinite(t.pricePer1k))) fail('the price per 1,000 tokens must be a positive number');
  if (t.training) {
    if (!t.training.corpus.trim()) fail('training needs a corpus');
    const learned = trainBpe(t.training.corpus, t.table.merges.length, { minCount: t.training.minCount, pretokenize: t.table.pretokenize }).merges;
    const want = t.table.merges.map(([l, r]) => `${l} + ${r}`), got = learned.map(([l, r]) => `${l} + ${r}`);
    const at = want.findIndex((m, i) => m !== got[i]);
    if (at >= 0) fail(`training on the corpus gives ${got[at] === undefined ? 'no merge' : `"${got[at]}"`} at rank ${at}, but the table has "${want[at]}"`);
  }
  const scorings = new Set<string>();
  for (const s of t.scoring ?? []) {
    if (scorings.has(s.id)) fail(`duplicate scoring ${s.id}`);
    scorings.add(s.id);
    if (!s.label.trim()) fail(`scoring ${s.id} needs a label`);
    const n = encode(t.table, s.text).ids.length;
    if (s.probabilities.length !== n) fail(`scoring ${s.id} has ${s.probabilities.length} probabilities for ${n} tokens`);
    if (s.probabilities.some(p => !(p > 0 && p <= 1))) fail(`scoring ${s.id} has a probability outside (0, 1]`);
  }
  // Every spelling must say the same bytes back (a literal "<0x41>" in a merge would not).
  for (const tok of vocabulary(t.table).tokens) if (!tok.special && spelling(tok.bytes) !== tok.spelling) fail(`token ${tok.id} cannot be written back`);
  return problems;
}

function samplerProblems(s: SamplingExplorer): string[] {
  const problems: string[] = [];
  const fail = (what: string) => problems.push(`sampler ${s.id}: ${what}`);
  for (const p of toyModelProblems(s.model)) fail(p);
  for (const p of settingsProblems(s.settings)) fail(p);
  if (!isSeed(s.settings.seed)) fail(`seed ${s.settings.seed} must be an integer 0…4294967295`);
  if (!Number.isInteger(s.maxSteps) || s.maxSteps < 1 || s.maxSteps > MAX_GENERATION) fail(`maxSteps must be 1…${MAX_GENERATION}`);
  if (!problems.length && !contextFor(s.model, s.prompt)) fail('no context matches the prompt, so nothing can be generated');
  return problems;
}

function decoderProblems(d: DecoderExplorer): string[] {
  const problems = toyModelProblems(d.model); if (d.model.end === undefined) problems.push('needs an end token'); if (problems.length) return problems;
  if (d.view === 'beam') return [...Number.isInteger(d.width) && d.width >= 1 && d.width <= MAX_WIDTH ? [] : [`the width must be 1…${MAX_WIDTH}`],
    ...Array.from({ length: MAX_WIDTH }, (_, i) => i + 1).flatMap(w => beamProblems(d.model, d.prompt, w, d.most).map(p => `width ${w}: ${p}`))];
  return [...d.penalties.includes(1) && d.penalties.includes(d.penalty) && d.penalties.every((v, i) => !i || v > d.penalties[i - 1]) ? [] : ['the penalties go up, with 1 and the first one shown among them'],
    ...new Set(d.stops).size === d.stops.length && (d.stop === undefined || d.stops.includes(d.stop)) ? [] : ['the stop sequences differ, with the one shown first among them'],
    ...d.penalties.flatMap(penalty => [undefined, ...d.stops].flatMap(stop => repeatProblems(d.model, d.prompt, { penalty, stops: stop === undefined ? [] : [stop], most: d.most }).map(p => `penalty ${penalty}${stop === undefined ? '' : `, stop ${stop}`}: ${p}`)))];
}

/**
 * Everything the validator checks in `content.llm` (validateContent wires it in): unique ids, consistent explorers, and
 * exercises whose written answers follow from the data and whose typical mistakes are rejected.
 */
export function llmContentProblems(c: LlmLessonContent): string[] {
  const problems: string[] = [];
  const ids = new Set<string>();
  const unique = (id: string) => { if (ids.has(id)) problems.push(`duplicate id ${id}`); ids.add(id); };
  const explorers = llmExplorers(c);
  if (!explorers.length) problems.push('an llm-explorer lesson needs at least one explorer');
  for (const x of explorers) {
    unique(x.id);
    if (!x.title.trim() || !x.description.trim()) problems.push(`explorer ${x.id} needs a title and a description`);
  }
  for (const t of c.tokenizers ?? []) problems.push(...tokenizerProblems(t));
  for (const s of c.samplers ?? []) problems.push(...samplerProblems(s));
  for (const e of c.embeddings ?? []) problems.push(...embeddingSpaceProblems(e.space).map(p => `embedding space ${e.id}: ${p}`));
  for (const d of c.decoders ?? []) problems.push(...decoderProblems(d).map(p => `decoder ${d.id}: ${p}`));
  for (const x of c.chats ?? []) problems.push(...chatProblems(x).map(p => `chat ${x.id}: ${p}`));
  for (const x of c.calls ?? []) problems.push(...serviceProblems(x).map(p => `call ${x.id}: ${p}`));
  for (const x of c.evals ?? []) problems.push(...evalProblems(x).map(p => `versions ${x.id}: ${p}`));
  for (const x of c.contexts ?? []) problems.push(...contextProblems(x).map(p => `context ${x.id}: ${p}`));
  for (const x of c.structured ?? []) problems.push(...structuredProblems(x).map(p => `structured ${x.id}: ${p}`));
  for (const x of c.tools ?? []) problems.push(...toolProblems(x).map(p => `tool ${x.id}: ${p}`));
  for (const x of c.passages ?? []) problems.push(...ragProblems(x).map(p => `passages ${x.id}: ${p}`));
  for (const x of c.graphs ?? []) problems.push(...nearestProblems(x).map(p => `graph ${x.id}: ${p}`));
  for (const x of c.chunkings ?? []) problems.push(...chunkProblems(x).map(p => `document ${x.id}: ${p}`));
  for (const x of c.hybrids ?? []) problems.push(...hybridProblems(x).map(p => `hybrid search ${x.id}: ${p}`));
  for (const x of c.guards ?? []) problems.push(...guardProblems(x).map(p => `checks ${x.id}: ${p}`));
  for (const x of c.preferences ?? []) problems.push(...preferenceProblems(x).map(p => `preference ${x.id}: ${p}`));
  for (const x of c.grades ?? []) problems.push(...gradeProblems(x).map(p => `evaluation ${x.id}: ${p}`));
  for (const x of c.distances ?? []) problems.push(...distanceProblems(x).map(p => `distance ${x.id}: ${p}`));
  for (const x of c.adapters ?? []) problems.push(...adapterProblems(x).map(p => `tuning ${x.id}: ${p}`));
  for (const x of c.inferences ?? []) problems.push(...inferenceProblems(x).map(p => `inference ${x.id}: ${p}`));
  for (const x of c.quantizers ?? []) problems.push(...quantizeProblems(x).map(p => `quantizer ${x.id}: ${p}`));
  for (const x of c.goldens ?? []) problems.push(...goldenProblems(x).map(p => `golden ${x.id}: ${p}`));
  if (problems.length) return problems;

  for (const e of c.exercises) {
    unique(e.id);
    const fail = (what: string) => problems.push(`exercise ${e.id}: ${what}`);
    if (!e.title.trim() || !e.statement.trim()) fail('needs a title and a statement');
    if (!e.hints.length || e.hints.some(h => !h.trim())) fail('needs hints');
    if (!e.explanation.trim()) fail('needs an explanation');
    if (!e.mistakes.length) fail('needs at least one typical mistake (it shows the check rejects it)');
    const keys = answerKeys(e);
    if (e.kind === 'table') {
      if (!e.blanks.length) fail('a table needs blanks');
      if (new Set(keys).size !== keys.length || keys.some(k => k === 'value' || k === 'choice')) fail('blank ids must be distinct (and not value or choice)');
    }
    let sound = true;
    for (const b of blanksOf(e)) {
      try {
        const derived = llmQueryValue(b.query, c);
        if (!b.label.trim()) fail(`blank ${b.id} needs a label`);
        if ((typeof b.answer === 'number') !== (derived.type === 'number')) {
          fail(`blank ${b.id}: the query gives a ${derived.type}, so the answer is ${derived.type === 'number' ? 'a number' : 'text'}`); sound = false; continue;
        }
        if (e.kind === 'number' && derived.type !== 'number') fail(`blank ${b.id}: a number exercise asks for a number`);
        if (e.kind === 'field' && derived.type === 'number') fail(`blank ${b.id}: a numeric answer is a number exercise`);
        if (derived.type === 'number') {
          const tol = b.tolerance ?? 0, answer = b.answer as number;
          if (!(tol >= 0) || (!Number.isInteger(derived.value) && !(tol > 0))) { fail(`blank ${b.id}: a non-integer answer needs a tolerance > 0`); sound = false; continue; }
          if (!(Math.abs(answer - derived.value) <= tol / 2 + 1e-12)) { fail(`blank ${b.id}: the answer ${answer} does not follow from the data (${derived.value}; it must be within half the tolerance ${tol})`); sound = false; }
        } else {
          const written = writtenValue(b);
          // Rejoined as the learner types it: a token's spaces and line breaks as ␣ and ↵, so they are not trimmed away.
          const text = written.type === 'list' ? (written.separator === 'space' ? written.items.join(' ') : written.items.map(shownToken).join('|')) : String(b.answer);
          if (!matchesValue(derived, text)) { fail(`blank ${b.id}: the answer "${b.answer}" does not follow from the data (${derived.type === 'list' ? derived.items.join(' | ') : derived.value})`); sound = false; }
        }
      } catch (err) { fail(`blank ${b.id}: ${(err as Error).message}`); sound = false; }
    }
    if (e.kind === 'choice') {
      try {
        const derived = llmQueryValue(e.query, c);
        if (e.options.length < 2 || new Set(e.options.map(o => o.normalize('NFC').trim())).size !== e.options.length) fail('needs at least two distinct options');
        if (!Number.isInteger(e.answer) || e.answer < 0 || e.answer >= e.options.length) { fail('the answer is not one of the options'); sound = false; }
        const matching = e.options.flatMap((o, i) => matchesValue(derived, o, e.tolerance ?? 0) ? [i] : []);
        if (matching.length !== 1 || matching[0] !== e.answer) { fail(`the data makes ${matching.length ? matching.map(i => `"${e.options[i]}"`).join(', ') : 'no option'} right, not only "${e.options[e.answer]}"`); sound = false; }
      } catch (err) { fail((err as Error).message); sound = false; }
    }
    if (!sound) continue;
    if (!checkLlmAnswer(e, referenceAnswer(e)).ok) fail('the reference answer fails its own check');
    for (const m of e.mistakes) {
      const unknown = Object.keys(m.answer).filter(k => !keys.includes(k));
      if (unknown.length) fail(`the typical mistake "${m.why}" answers ${unknown.join(', ')}, which the exercise does not ask`);
      else if (checkLlmAnswer(e, m.answer).ok) fail(`the typical mistake "${m.why}" passes the check`);
      if (!m.why.trim()) fail('a typical mistake needs its reason');
    }
  }
  return problems;
}
