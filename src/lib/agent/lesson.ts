import { parseNumber } from '@/lib/number-answer';
import { CALLS_END_WORDS, callsProblems, callsRun, GOT_WORDS, type CallsExplorer, type Settings } from './calls';
import { choiceDataProblems, choicesProblems, longOf, outputDataProblems, outputOf, picked, rightOnes, wordingOf, type AnyChoiceExplorer, type ChoiceData, type OutputData, type Wordings } from './choice';
import { fixedBy, LOOP_END_WORDS, loopDataProblems, loopProblems, loopRun, messagesOf, SAME_WORDS, SAMES, type AnyRunExplorer, type LoopData, type LoopSettings, type Same } from './loop';
import { chainOf, fewest, majority, repeatsProblems, VERDICT_WORDS, type ChainExplorer, type RepeatsExplorer, type VoteExplorer } from './repeats';
import { BY_WORDS, compareProblems, DONE_WORDS, doneCases, END_WORDS, runOf, totals } from './run';

/*
 * AG-1 (docs/curriculum/AG0_AGENT_CAPABILITY.md): content.agents, the agent-explorer capability: the explorers of a lesson and its exercises.
 * An answer is never only written down: a query works it out of the lesson's own data, and a typical mistake has to fail the same check.
 */
/** `settings`: what is changed from the explorer's own start. */
interface OfCalls { explorer: string; case: string; settings?: Partial<Settings> }
interface OfRun { explorer: string; /** A fixed flow's id, or 'agent'. */ way: string; case: string }
interface OfLoop { explorer: string; case: string; settings?: Partial<LoopSettings> }
export type AgentQuery =
  | ({ of: 'run-models' | 'run-tools' | 'run-tokens' | 'run-seconds' | 'run-done' | 'run-end' } & OfRun)
  /** Who does a step (counted from 1), and which tool it calls. */
  | ({ of: 'run-by' | 'run-tool'; step: number } & OfRun)
  | { of: 'run-cases'; explorer: string; way: string }
  | { of: 'vote-right'; explorer: string; chance: number; count: number; alike?: number }
  | { of: 'vote-tokens'; explorer: string; count: number }
  | { of: 'vote-fewest'; explorer: string; chance: number; target: number }
  | { of: 'chain-first'; explorer: string; chain: string }
  | { of: 'chain-answer'; explorer: string; chain: string; /** Its sums done by a calculator. */ tool?: boolean }
  | { of: 'chain-verdict'; explorer: string; chain: string; step: number }
  // AG-2: a conversation with tools, which tool is taken, and what a tool gives back.
  | ({ of: 'calls-models' | 'calls-ran' | 'calls-refused' | 'calls-seconds' | 'calls-done' | 'calls-end' } & OfCalls)
  | ({ of: 'calls-status'; ask: string } & OfCalls)
  /** The id of the request whose result is back first, second, … in a turn (both counted from 1). */
  | ({ of: 'calls-arrives'; turn: number; place: number } & OfCalls)
  /** `versions`: what is changed from the explorer's start. */
  | { of: 'choice-right'; explorer: string; set: string; versions: Wordings }
  | { of: 'choice-takes'; explorer: string; set: string; versions: Wordings; request: string }
  | { of: 'output-tokens' | 'output-answers'; explorer: string; fields: readonly string[]; rows: number }
  // AG-3: thinking, acting and looking in turns.
  | ({ of: 'loop-models' | 'loop-tools' | 'loop-tokens' | 'loop-seconds' | 'loop-done' | 'loop-end' | 'loop-messages' } & OfLoop)
  /** What the model reads in a round, counted from 1. */
  | ({ of: 'loop-reads'; round: number } & OfLoop)
  /** The round that is the wrong step. */
  | { of: 'loop-wrong'; explorer: string; case: string }
  | { of: 'loop-cases'; explorer: string; settings?: Partial<LoopSettings> };

export interface AgentBlank { id: string; label: string; query: AgentQuery; answer: string | number; /** For a number that is not whole. */ tolerance?: number; /** A text is chosen from these. */ options?: string[] }
export type AgentExercise = {
  id: string; title: string; statement: string; hints: string[]; explanation: string;
  /** Typical wrong answers, as the learner would give them: each must fail. */ mistakes: { answer: Record<string, string>; why: string }[];
} & (
  | { kind: 'table'; blanks: AgentBlank[] }
  | { kind: 'choice'; query: AgentQuery; options: string[]; answer: number }
  /** A judgement the data cannot make: each item says why. */
  | { kind: 'classify'; categories: string[]; items: { id: string; text: string; answer: number; why: string }[] }
  /** A design is tried out on its own data: any one that works passes. `answer` is one of them. */
  | { kind: 'design'; task: DesignTask; answer: Record<string, string> });
/** Every request has to find its tool, in so many characters; every question its answer, in so many tokens; or the loop has to stop in time and not too soon: these cases are done, and all of them together take so many tokens. */
export type DesignTask = { of: 'choice'; data: ChoiceData; set: string; long: number } | { of: 'output'; data: OutputData; tokens: number } | { of: 'loop'; data: LoopData; done: readonly string[]; tokens: number };
export interface AgentLessonContent { runs?: AnyRunExplorer[]; repeats?: RepeatsExplorer[]; calls?: CallsExplorer[]; choices?: AnyChoiceExplorer[]; exercises: AgentExercise[] }
export const agentExplorers = (c: AgentLessonContent) => [...c.runs ?? [], ...c.repeats ?? [], ...c.calls ?? [], ...c.choices ?? []];
/** What the program does when the model says that it is done. */
export const CHECK_WORDS = { yes: '先查資料表', no: '直接相信' } as const;
/** What has to be chosen in a design, and from what. */
export function designFields(t: DesignTask): { id: string; label: string; options: { value: string; label: string }[] }[] {
  if (t.of === 'choice') return t.data.tools.filter(k => t.data.sets.find(s => s.id === t.set)?.tools.includes(k.id)).map(k => ({ id: k.id, label: k.label, options: k.versions.map(v => ({ value: v.id, label: `\`${v.name}\`：${v.description}` })) }));
  if (t.of === 'loop') return [{ id: 'most', label: '最多問模型幾次', options: t.data.limits.map(n => ({ value: String(n), label: `${n} 次` })) }, { id: 'same', label: '重複偵測', options: SAMES.map(value => ({ value, label: SAME_WORDS[value] })) },
    // Only where the program has something to look at.
    ...t.data.cases.some(c => c.missing) ? [{ id: 'check', label: '說做完的時候', options: [{ value: 'yes', label: CHECK_WORDS.yes }, { value: 'no', label: CHECK_WORDS.no }] }] : []];
  return [...t.data.fields.map(f => ({ id: f.id, label: `\`${f.id}\`，例如 \`${f.sample}\`，每筆 ${f.tokens} 個 token`, options: [{ value: 'yes', label: '回傳' }, { value: 'no', label: '不回傳' }] })), { id: 'rows', label: '最多回傳幾筆', options: t.data.rows.map(n => ({ value: String(n), label: `${n} 筆` })) }];
}
function designFaults(t: DesignTask, said: (key: string) => string): string[] {
  if (t.of === 'choice') {
    const missing = designFields(t).filter(f => !said(f.id)); if (missing.length) return missing.map(f => `還沒有選「${f.label}」的寫法。`);
    const versions = Object.fromEntries(designFields(t).map(f => [f.id, said(f.id)])), long = longOf(t.data, t.set, versions);
    const wrong = t.data.requests.flatMap(r => { const p = picked(t.data, t.set, versions, r.id); return p.right ? [] : [p.tool === undefined ? `「${r.text}」分不出該用哪一個工具。` : `「${r.text}」選到的工具做不了這件事。`]; });
    return [...wrong, ...long > t.long ? [`名稱和說明共 ${long} 個字，超過 ${t.long} 個字。`] : []];
  }
  if (t.of === 'loop') {
    const missing = designFields(t).filter(f => !said(f.id)); if (missing.length) return missing.map(f => `還沒有選「${f.label}」。`);
    const set = { way: 'loop', most: Number(said('most')), same: said('same') as Same, check: said('check') === 'yes', fix: 0 } as const, runs = t.data.cases.map(c => ({ c, run: loopRun(t.data, c.id, set) })), tokens = runs.reduce((n, r) => n + r.run.tokens, 0);
    return [...runs.filter(r => t.done.includes(r.c.id) && !r.run.done).map(r => `「${r.c.label}」沒有做到。結束的原因：${LOOP_END_WORDS[r.run.end]}。`), ...tokens > t.tokens ? [`全部的情況共用 ${tokens.toLocaleString('en-US')} 個 token，超過 ${t.tokens.toLocaleString('en-US')} 個。`] : []];
  }
  const missing = [...t.data.fields.filter(f => !said(f.id)).map(f => `還沒有決定「${f.id}」要不要回傳。`), ...said('rows') ? [] : ['還沒有選最多回傳幾筆。']]; if (missing.length) return missing;
  const { tokens, answers } = outputOf(t.data, t.data.fields.filter(f => said(f.id) === 'yes').map(f => f.id), Number(said('rows')));
  return [...t.data.questions.filter(q => !answers.includes(q.id)).map(q => `「${q.text}」還做不到。`), ...tokens > t.tokens ? [`一次回傳 ${tokens.toLocaleString('en-US')} 個 token，超過 ${t.tokens.toLocaleString('en-US')} 個。`] : []];
}

export function agentValue(q: AgentQuery, c: AgentLessonContent): string | number {
  if (q.of.startsWith('run-')) {
    const of = q as Extract<AgentQuery, { way: string }>, x = c.runs?.find(r => r.id === q.explorer); if (x?.view !== 'compare') throw new Error(`no comparison ${q.explorer}`);
    if (of.of === 'run-cases') return doneCases(x, of.way);
    const run = runOf(x, of.way, of.case);
    if (of.of === 'run-done') return DONE_WORDS[run.done ? 1 : 0];
    if (of.of === 'run-end') return END_WORDS[run.end];
    if (of.of === 'run-by' || of.of === 'run-tool') {
      const step = run.steps[of.step - 1]; if (!step) throw new Error(`no step ${of.step}`);
      if (of.of === 'run-by') return BY_WORDS[step.by];
      if (step.by !== 'tool') throw new Error(`step ${of.step} is no tool`);
      return step.tool;
    }
    return totals(run)[of.of.slice(4) as 'models' | 'tools' | 'tokens' | 'seconds'];
  }
  if (q.of.startsWith('loop-')) {
    const of = q as Extract<AgentQuery, { of: `loop-${string}` }>, x = c.runs?.find(r => r.id === q.explorer); if (x?.view !== 'loop') throw new Error(`no loop ${q.explorer}`);
    if (of.of === 'loop-wrong') { const round = fixedBy(x, of.case); if (round === undefined) throw new Error(`case ${of.case} has no one wrong step`); return round; }
    if (of.settings?.most !== undefined && !x.limits.includes(of.settings.most)) throw new Error(`${of.settings.most} is not offered by ${q.explorer}`);
    if (of.of === 'loop-cases') return x.cases.filter(k => loopRun(x, k.id, of.settings).done).length;
    const run = loopRun(x, of.case, of.settings);
    if (of.of === 'loop-done') return DONE_WORDS[run.done ? 1 : 0];
    if (of.of === 'loop-end') return LOOP_END_WORDS[run.end];
    if (of.of === 'loop-messages') return messagesOf(x, of.case, of.settings).length;
    if (of.of === 'loop-reads') { const round = run.rounds[of.round - 1]; if (!round) throw new Error(`no round ${of.round}`); return round.input; }
    return run[of.of.slice(5) as 'models' | 'tools' | 'tokens' | 'seconds'];
  }
  if (q.of.startsWith('calls-')) {
    const of = q as Extract<AgentQuery, { of: `calls-${string}` }>, x = c.calls?.find(r => r.id === q.explorer); if (!x) throw new Error(`no calls ${q.explorer}`);
    const run = callsRun(x, of.case, of.settings);
    if (of.of === 'calls-done') return DONE_WORDS[run.done ? 1 : 0];
    if (of.of === 'calls-end') return CALLS_END_WORDS[run.end];
    if (of.of === 'calls-status') { const a = run.rounds.flatMap(r => r.answers).find(k => k.key === of.ask); if (!a) throw new Error(`no request ${of.ask}`); return GOT_WORDS[a.status]; }
    if (of.of === 'calls-arrives') { const a = run.rounds[of.turn - 1]?.answers[of.place - 1]; if (!a) throw new Error(`no result ${of.place} in turn ${of.turn}`); return a.id; }
    return run[of.of.slice(6) as 'models' | 'ran' | 'refused' | 'seconds'];
  }
  if (q.of.startsWith('choice-')) {
    const of = q as Extract<AgentQuery, { of: `choice-${string}` }>, x = c.choices?.find(r => r.id === q.explorer); if (x?.view !== 'choice') throw new Error(`no choice ${q.explorer}`);
    const versions = { ...x.start, ...of.versions }; if (of.of === 'choice-right') return rightOnes(x, of.set, versions);
    const { tool } = picked(x, of.set, versions, of.request); return tool === undefined ? '分不出來' : wordingOf(x, versions, tool).name;
  }
  if (q.of === 'output-tokens' || q.of === 'output-answers') {
    const x = c.choices?.find(r => r.id === q.explorer); if (x?.view !== 'output') throw new Error(`no output ${q.explorer}`);
    const { tokens, answers } = outputOf(x, q.fields, q.rows); return q.of === 'output-tokens' ? tokens : answers.length;
  }
  const x = c.repeats?.find(r => r.id === q.explorer);
  if (q.of.startsWith('vote-')) {
    const of = q as Extract<AgentQuery, { of: `vote-${string}` }>; if (x?.view !== 'vote') throw new Error(`no vote ${q.explorer}`);
    const offered = (list: readonly number[], v: number | undefined) => { if (v !== undefined && !list.includes(v)) throw new Error(`${v} is not offered by ${q.explorer}`); }, vote: VoteExplorer = x;
    if ('chance' in of) offered(vote.chances, of.chance);
    if ('count' in of) offered(vote.counts, of.count);
    if (of.of === 'vote-tokens') return of.count * vote.tokens;
    if (of.of === 'vote-right') { offered(vote.alikes, of.alike); return majority(of.chance, of.count, of.alike); }
    const n = fewest(vote, of.chance, of.target); if (n === undefined) throw new Error(`no count reaches ${of.target}`);
    return n;
  }
  const of = q as Extract<AgentQuery, { of: `chain-${string}` }>; if (x?.view !== 'chain') throw new Error(`no chain explorer ${q.explorer}`);
  const checked = chainOf(x satisfies ChainExplorer, of.chain, of.of === 'chain-answer' && !!of.tool);
  if (of.of === 'chain-answer') return checked.answer;
  if (of.of === 'chain-first') { if (!checked.first) throw new Error(`chain ${of.chain} has no wrong step`); return checked.first; }
  const step = checked.steps[of.step - 1]; if (!step) throw new Error(`no step ${of.step}`);
  return VERDICT_WORDS[step.verdict];
}

const near = (value: number, got: number, tolerance: number) => Math.abs(value - got) <= tolerance + 1e-12;
const norm = (s: string) => s.normalize('NFC').trim();
/** What an answer is filled in by, in order. */
export const answerKeys = (e: AgentExercise): string[] => e.kind === 'table' ? e.blanks.map(b => b.id) : e.kind === 'classify' ? e.items.map(i => i.id) : e.kind === 'design' ? designFields(e.task).map(f => f.id) : ['choice'];
export interface AgentResult { ok: boolean; messages: string[] }
export function checkAgentAnswer(e: AgentExercise, answer: Record<string, string>): AgentResult {
  const messages: string[] = [], said = (key: string) => norm(answer[key] ?? ''), name = (label: string) => label.replace(/`/g, '');
  if (e.kind === 'design') messages.push(...designFaults(e.task, said));
  else if (e.kind === 'choice') {
    if (!said('choice')) messages.push('還沒有選擇答案。');
    else if (Number(said('choice')) !== e.answer) messages.push(`「${name(e.options[Number(said('choice'))] ?? said('choice'))}」不對：回到探索器，照題目的設定再看一次。`);
  } else if (e.kind === 'classify') for (const i of e.items) {
    if (!said(i.id)) messages.push(`還沒有分類「${name(i.text)}」。`);
    else if (Number(said(i.id)) !== i.answer) messages.push(`「${name(i.text)}」的分類不對。`);
  } else for (const b of e.blanks) {
    const got = said(b.id), number = parseNumber(got);
    if (!got) messages.push(`還沒有填「${name(b.label)}」。`);
    else if (typeof b.answer === 'number' && number === undefined) messages.push(`「${name(b.label)}」要填一個數字（可以用小數，例如 0.25，或百分比 25%）。`);
    else if (typeof b.answer === 'number' ? !near(b.answer, number!, b.tolerance ?? 0) : got !== norm(b.answer)) messages.push(`「${name(b.label)}」不對：回到探索器，照題目的設定再看一次。`);
  }
  return { ok: !messages.length, messages };
}
/** The right answer, as a learner would give it. */
export const referenceAnswer = (e: AgentExercise): Record<string, string> => e.kind === 'design' ? e.answer : e.kind === 'choice' ? { choice: String(e.answer) } : Object.fromEntries(e.kind === 'table' ? e.blanks.map(b => [b.id, String(b.answer)]) : e.items.map(i => [i.id, String(i.answer)]));

/** Everything the validator checks in content.agents. */
export function agentContentProblems(c: AgentLessonContent): string[] {
  const problems: string[] = [], ids = new Set<string>(), unique = (id: string) => { if (ids.has(id)) problems.push(`duplicate id ${id}`); ids.add(id); };
  if (!agentExplorers(c).length) problems.push('an agent-explorer lesson needs at least one explorer');
  for (const x of agentExplorers(c)) { unique(x.id); if (!x.title.trim() || !x.description.trim()) problems.push(`explorer ${x.id} needs a title and a description`); }
  for (const x of c.runs ?? []) problems.push(...x.view === 'loop' ? loopProblems(x).map(p => `loop ${x.id}: ${p}`) : compareProblems(x).map(p => `run ${x.id}: ${p}`));
  for (const x of c.repeats ?? []) problems.push(...repeatsProblems(x).map(p => `${x.view} ${x.id}: ${p}`));
  for (const x of c.calls ?? []) problems.push(...callsProblems(x).map(p => `calls ${x.id}: ${p}`));
  for (const x of c.choices ?? []) problems.push(...choicesProblems(x).map(p => `${x.view} ${x.id}: ${p}`));
  if (problems.length) return problems;
  for (const e of c.exercises) {
    unique(e.id);
    const before = problems.length, fail = (what: string) => problems.push(`exercise ${e.id}: ${what}`), keys = answerKeys(e);
    if (![e.title, e.statement, e.explanation, ...e.hints, ...e.mistakes.map(m => m.why)].every(t => t.trim()) || !e.hints.length) fail('needs a title, a statement, hints and an explanation, none of them empty');
    if (!e.mistakes.length) fail('needs at least one typical mistake (it shows the check rejects it)');
    if (!keys.length || new Set(keys).size !== keys.length) fail('needs things to answer, each with its own id');
    const follows = (query: AgentQuery, answer: string | number, tolerance = 0): string | number | undefined => { const value = agentValue(query, c); return typeof value === 'number' ? typeof answer === 'number' && near(value, answer, tolerance / 2) ? undefined : value : norm(value) === norm(String(answer)) ? undefined : value; };
    try {
      if (e.kind === 'table') for (const b of e.blanks) {
        const value = follows(b.query, b.answer, b.tolerance); if (!b.label.trim()) fail(`blank ${b.id} needs a label`);
        if (value !== undefined) fail(`blank ${b.id}: the answer ${b.answer} does not follow from the data (${value})`);
        else if (typeof b.answer === 'number' ? !Number.isInteger(agentValue(b.query, c)) && !(b.tolerance! > 0) : false) fail(`blank ${b.id}: a number that is not whole needs a tolerance`);
        if (b.options && (new Set(b.options).size !== b.options.length || b.options.length < 2 || !b.options.includes(String(b.answer)))) fail(`blank ${b.id}: the answer is not one of its options, or they repeat`);
      }
      if (e.kind === 'choice') {
        const right = e.options.flatMap((o, i) => follows(e.query, typeof agentValue(e.query, c) === 'number' ? parseNumber(o) ?? o : o) === undefined ? [i] : []);
        if (e.options.length < 2 || new Set(e.options.map(norm)).size !== e.options.length) fail('needs at least two different options');
        if (right.length !== 1 || right[0] !== e.answer) fail(`the data makes ${right.length ? right.map(i => `"${e.options[i]}"`).join(', ') : 'no option'} right, not only "${e.options[e.answer]}"`);
      }
      if (e.kind === 'classify') {
        if (e.categories.length < 2 || new Set(e.categories.map(norm)).size !== e.categories.length) fail('needs at least two different categories');
        for (const i of e.items) if (!i.text.trim() || !i.why.trim() || !e.categories[i.answer]) fail(`item ${i.id} needs a text, a reason and one of the categories`);
        for (const [k, category] of e.categories.entries()) if (!e.items.some(i => i.answer === k)) fail(`nothing belongs to ${category}`);
      }
      if (e.kind === 'design') {
        for (const p of e.task.of === 'choice' ? choiceDataProblems(e.task.data) : e.task.of === 'output' ? outputDataProblems(e.task.data) : loopDataProblems(e.task.data)) fail(p);
        if (e.task.of === 'loop') { const { done, data } = e.task; if (!done.length) fail('asks for no case'); for (const id of done) if (!data.cases.some(k => k.id === id)) fail(`no case ${id}`); }
        const fields = new Map(designFields(e.task).map(f => [f.id, f.options.map(o => o.value)]));
        for (const a of [e.answer, ...e.mistakes.map(m => m.answer)]) for (const [k, v] of Object.entries(a)) if (fields.has(k) && !fields.get(k)!.includes(v)) fail(`${k} has no choice ${v}`);
      }
    } catch (error) { fail((error as Error).message); }
    if (problems.length > before) continue;
    if (!checkAgentAnswer(e, referenceAnswer(e)).ok) fail('the reference answer fails its own check');
    for (const m of e.mistakes) {
      const unknown = Object.keys(m.answer).filter(k => !keys.includes(k));
      if (unknown.length) fail(`the typical mistake "${m.why}" answers ${unknown.join(', ')}, which the exercise does not ask`);
      else if (checkAgentAnswer(e, m.answer).ok) fail(`the typical mistake "${m.why}" passes the check`);
    }
  }
  return problems;
}
