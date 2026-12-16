import { cosine } from './embedding';

/*
 * ENG-LLM-H (docs/curriculum/LLM10_APPLICATION_ENGINES.md §5 H), LLM14: passages are looked up, put in a prompt, and an answer is held against
 * them. A vector here is the sum of the small vectors a lesson's own word list gives to the words of a text (示意資料): no embedding model, and
 * it cannot tell the order of words or a negation, which the page says. The answers are the course's own; what is looked up, whether a source
 * says what is claimed, and which kind of failure it is, are worked out.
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

/** One sentence of an answer. `cites` is the passage it names; `says` is the part of that passage it rests on, word for word. */
export interface Claim { text: string; cites?: string; says?: string }
export interface RagAnswer { claims: Claim[]; /** It says that the passages do not have it. */ declines?: boolean }
export interface RagQuestion {
  id: string; label: string; text: string;
  /** What a passage has to say for the question to be answerable, word for word; nothing when no passage has it. */ evidence?: string;
  /** What a right answer says. */ truth?: string;
  /** What the model says when the evidence was looked up, and when it was not. */ found?: RagAnswer; missing: RagAnswer;
  /** This one shows a source that was never looked up. */ fabricates?: boolean;
}
export interface RagExplorer {
  view: 'answer'; id: string; title: string; description: string;
  list: WordList; passages: Passage[]; questions: RagQuestion[]; question: string; ks: number[]; k: number;
}
/** What became of a question. Whether a passage with the answer exists, was looked up, and was used are three things, and each is mended elsewhere. */
export type Outcome = 'grounded' | 'generation' | 'overcautious' | 'retrieval' | 'missed' | 'lucky' | 'made-up' | 'declined';
export const OUTCOMES: Readonly<Record<Outcome, { label: string; why: string }>> = {
  grounded: { label: '答對，而且有根據', why: '答案在取回的段落裡，回答也說對了。' },
  generation: { label: '生成失敗', why: '答案就在取回的段落裡，回答卻說錯了。要改的是提示或模型。' },
  overcautious: { label: '生成失敗：有資料卻說沒有', why: '答案就在取回的段落裡，回答卻說找不到。' },
  retrieval: { label: '檢索失敗', why: '知識庫裡有答案，這次沒有取回，模型就自己編了一個。先改檢索，再要求沒有資料時直說。' },
  missed: { label: '檢索失敗，但是照實說了', why: '知識庫裡有答案，這次沒有取回。回答沒有亂編，要改的是檢索。' },
  lucky: { label: '說對了，但是沒有根據', why: '取回的段落沒有答案。這次說對，下次不一定，而且沒有出處可以查。' },
  'made-up': { label: '編造', why: '知識庫裡根本沒有答案，回答卻寫得像真的。檢索再好也沒有用，要改的是提示，並查證出處。' },
  declined: { label: '沒有資料，也照實說了', why: '知識庫裡沒有答案，回答沒有亂編。這是正確的結果。' },
};
/** Whether a sentence's source holds: it was looked up and says so; it was looked up and does not; it was never looked up; or none is named. */
export type Support = 'says-so' | 'does-not' | 'not-looked-up' | 'none';
export const SUPPORT: Readonly<Record<Support, string>> = { 'says-so': '那一段真的這樣寫', 'does-not': '那一段沒有這樣寫', 'not-looked-up': '沒有這個編號的段落', none: '沒有寫出處' };
export interface RagRun {
  hits: Hit[]; /** All of them, with the ones left out. */ all: Hit[]; prompt: string; answer: RagAnswer;
  claims: { claim: Claim; /** As the answer writes it: [2]. */ mark: string; support: Support }[];
  evidenceFound: boolean; /** Where the passage with the evidence stands among all of them, from 1; undefined when there is none. */ evidenceRank?: number; outcome: Outcome;
}
export const INSTRUCTION = '只根據下面的資料回答。每一句後面用 [編號] 寫出處。資料裡沒有答案，就說「資料裡沒有」。';
export function ragRun(x: RagExplorer, questionId: string, k: number): RagRun {
  const q = x.questions.find(c => c.id === questionId); if (!q) throw new Error(`no question ${questionId}`);
  const all = ranked(x.list, x.passages, q.text), hits = all.slice(0, k), has = (p: Passage) => q.evidence !== undefined && p.text.includes(q.evidence);
  const rank = all.findIndex(h => has(h.passage)), evidenceFound = rank >= 0 && rank < k;
  const answer = evidenceFound ? q.found! : q.missing, right = q.truth !== undefined && answer.claims.some(c => c.text.includes(q.truth!));
  const claims = answer.claims.map(claim => {
    const at = hits.findIndex(h => h.passage.id === claim.cites);
    const support: Support = !claim.cites ? 'none' : at < 0 ? 'not-looked-up' : claim.says && hits[at].passage.text.includes(claim.says) ? 'says-so' : 'does-not';
    return { claim, mark: !claim.cites ? '' : `[${at < 0 ? k + 1 : at + 1}]`, support };
  });
  const outcome: Outcome = answer.declines ? evidenceFound ? 'overcautious' : rank >= 0 ? 'missed' : 'declined' : evidenceFound ? right ? 'grounded' : 'generation' : right ? 'lucky' : rank >= 0 ? 'retrieval' : 'made-up';
  const prompt = `${INSTRUCTION}\n\n${hits.map((h, i) => `[${i + 1}] ${h.passage.title}：${h.passage.text}`).join('\n')}\n\n問題：${q.text}`;
  return { hits, all, prompt, answer, claims, evidenceFound, ...(rank >= 0 ? { evidenceRank: rank + 1 } : {}), outcome };
}

/** The least two neighbours in a ranking may differ by where the one is kept and the other is not. */
export const MIN_GAP = 0.001;
export function wordListProblems(list: WordList): string[] {
  const problems: string[] = [], d = list.dimensions.length;
  if (d < 2 || new Set(list.dimensions).size !== d) problems.push('the word list has two or more dimensions with names of their own');
  for (const [w, v] of Object.entries(list.words)) if (!w || v.length !== d || v.some(n => !Number.isFinite(n) || n < 0) || !v.some(n => n > 0)) problems.push(`the vector of ${w || '(empty)'} has ${d} numbers from 0 up, not all 0`);
  return problems;
}
export function ragProblems(x: RagExplorer): string[] {
  const problems = wordListProblems(x.list); if (problems.length) return problems;
  const ids = (all: { id: string }[], what: string) => { if (new Set(all.map(a => a.id)).size !== all.length) problems.push(`two ${what} have the same id`); };
  ids(x.passages, 'passages'); ids(x.questions, 'questions');
  if (!x.ks.includes(x.k) || x.ks.some((k, i) => !Number.isInteger(k) || k < 1 || k >= x.passages.length || (i > 0 && k <= x.ks[i - 1]))) problems.push('the numbers of passages go up, leave at least one out, and include the first one shown');
  if (!x.questions.some(q => q.id === x.question)) problems.push(`no question ${x.question}`);
  for (const p of x.passages) if (!vectorOf(x.list, p.title + p.text)) problems.push(`passage ${p.id} has no word of the list`);
  for (const q of x.questions) {
    if (!vectorOf(x.list, q.text)) problems.push(`question ${q.id} has no word of the list`);
    if (q.evidence !== undefined && x.passages.filter(p => p.text.includes(q.evidence!)).length !== 1) problems.push(`question ${q.id}: its evidence is in one passage, word for word`);
    if ((q.evidence === undefined) !== (q.found === undefined) || (q.evidence === undefined) !== (q.truth === undefined)) problems.push(`question ${q.id} has evidence, a truth and an answer that has seen it, or none of them`);
  }
  if (problems.length) return problems;
  for (const q of x.questions) {
    const all = ranked(x.list, x.passages, q.text);
    for (const k of x.ks) if (all[k - 1].score - all[k].score < MIN_GAP) problems.push(`question ${q.id}: the passages at ${k} and ${k + 1} score almost the same`);
    const runs = x.ks.map(k => ragRun(x, q.id, k));
    for (const answer of [q.found, q.missing]) for (const c of answer?.claims ?? []) {
      if (!c.text.trim()) problems.push(`question ${q.id} has an empty sentence`);
      if (c.cites && !x.passages.some(p => p.id === c.cites) && !q.fabricates) problems.push(`question ${q.id} cites ${c.cites}, which is no passage`);
      if (c.says && !x.passages.some(p => p.id === c.cites && p.text.includes(c.says!))) problems.push(`question ${q.id}: ${c.cites} does not say “${c.says}”`);
      if (answer!.declines && c.cites) problems.push(`question ${q.id} says there is nothing, and names a source`);
    }
    // A source that was never looked up is only there to be caught, and then it is really there.
    const made = runs.some(r => r.claims.some(c => c.support === 'not-looked-up')); if (made !== Boolean(q.fabricates)) problems.push(`question ${q.id} ${made ? 'names a source that was not looked up without saying so' : 'says that it makes up a source and does not'}`);
  }
  return problems;
}
