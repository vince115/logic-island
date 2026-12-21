import { parseNumber } from '@/lib/number-answer';
import { approvalDesignProblems, approvalFaults, approvalFields, approvalProblems, approvalValue, type ApprovalDesign, type ApprovalQuery } from './approval';
import { CALLS_END_WORDS, callsProblems, callsRun, GOT_WORDS, type CallsExplorer, type Settings } from './calls';
import { AFTER_WORDS, gatesDataProblems, gatesProblems, gatesRun, MODE_WORDS, MODES, AFTERS, OUTCOME_WORDS as TRIP_WORDS, PLACE_WORDS, STOP_WORDS as TRIP_STOP_WORDS, type GatesData, type GatesExplorer, type GatesSettings } from './gates';
import { CHOICE_WORDS as SCOPE_CHOICE_WORDS, SCOPE_CHOICES, scopeDataProblems, scopeProblems, scopeRun, STATE_NAMES as SCOPE_STATE_WORDS, SWITCH_WORDS as SCOPE_SWITCH_WORDS, type ScopeData, type ScopeExplorer, type ScopeSettings, type ScopeSwitch } from './scope';
import { DEFENSE_WORDS, DEFENSES, exposureDataProblems, exposureProblems, exposureRun, pathsAlone, settingsOf, STATE_WORDS, TRIFECTA_WORDS, type ExposureData, type ExposureExplorer, type ExposureSettings } from './exposure';
import { choiceDataProblems, choicesProblems, longOf, outputDataProblems, outputOf, picked, rightOnes, wordingOf, type AnyChoiceExplorer, type ChoiceData, type OutputData, type Wordings } from './choice';
import { faultsProblems, faultsValue, type FaultsExplorer, type FaultsQuery } from './faults';
import { END, graphDataProblems, graphProblems, graphRun, savingOf, type GraphData, type GraphSettings, type GraphStep } from './graph';
import { fixedBy, LOOP_END_WORDS, loopDataProblems, loopProblems, loopRun, messagesOf, SAME_WORDS, SAMES, type AnyRunExplorer, type LoopData, type LoopSettings, type Same } from './loop';
import { fits, PATTERN_WORDS, PATTERNS, patternDataProblems, patternProblems, patternRun, patternTotals, promptsOf, simplest, TASK_WORDS, type Limits, type Pattern, type PatternData } from './patterns';
import { FAIL_WORDS, FAILS, PLAN_END_WORDS, planDataProblems, planProblems, planRun, scheduleOf, TODO_WORDS, todoAt, WAY_WORDS, type FlowExplorer, type PlanData, type PlanSettings } from './plan';
import { OUTCOME_WORDS, roundsProblems, roundsRun, roundsWay, roundsTotals, STOP_WORDS, type RoundsExplorer, type RoundsSettings, type Way } from './rounds';
import { chainOf, fewest, majority, repeatsProblems, VERDICT_WORDS, type ChainExplorer, type RepeatsExplorer, type VoteExplorer } from './repeats';
import { FATE_WORDS, storeAt, storeDataProblems, storeProblems, storeRun, VERDICT_WORDS as FOUND_WORDS, type StoreData, type StoreSettings } from './store';
import { sentInFull, SHOWS, TRIM_END_WORDS, trimDataProblems, trimProblems, trimRun, WHERE_WORDS, type MemoryExplorer, type TrimData, type TrimSettings } from './trim';
import { exitsOf, wiringDataProblems, wiringRun, type WiringData } from './wiring';
import { ARCH_WORDS, ARCHS, BRIEF_WORDS, CHECKED_WORDS, FATE_WORDS as TEAM_FATE_WORDS, FORMAT_WORDS, teamDataProblems, teamProblems, teamRun, teamTotals, type TeamData, type TeamExplorer, type TeamSettings } from './team';
import { benchDesignProblems, benchFaults, benchFields, benchProblems, benchValue, type BenchDesign, type BenchExplorer, type BenchQuery } from './benchmark';
import { trialsDesignProblems, trialsFaults, trialsFields, trialsProblems, trialsValue, type TrialsDesign, type TrialsExplorer, type TrialsQuery } from './trials';
import { costDesignProblems, costFaults, costFields, costProblems, costValue, type CostDesign, type CostExplorer, type CostQuery } from './cost';
import { traceProblems, traceValue, type TraceExplorer, type TraceQuery } from './trace';
import { BY_WORDS, compareProblems, DONE_WORDS, doneCases, END_WORDS, runOf, totals } from './run';

/*
 * AG-1 (docs/curriculum/AG0_AGENT_CAPABILITY.md): content.agents, the agent-explorer capability: the explorers of a lesson and its exercises.
 * An answer is never only written down: a query works it out of the lesson's own data, and a typical mistake has to fail the same check.
 */
/** `settings`: what is changed from the explorer's own start. */
interface OfCalls { explorer: string; case: string; settings?: Partial<Settings> }
interface OfRun { explorer: string; /** A fixed flow's id, or 'agent'. */ way: string; case: string }
interface OfLoop { explorer: string; case: string; settings?: Partial<LoopSettings> }
interface OfTrim { explorer: string; settings?: Partial<TrimSettings> }
interface OfStore { explorer: string; settings?: Partial<StoreSettings> }
interface OfPlan { explorer: string; case: string; settings?: Partial<PlanSettings> }
interface OfGraph { explorer: string; case: string; settings?: Partial<GraphSettings> }
interface OfRounds { explorer: string; settings?: Partial<RoundsSettings> }
interface OfPattern { explorer: string; case: string; pattern: Pattern }
interface OfTeam { explorer: string; case: string; settings?: Partial<TeamSettings> }
export type AgentQuery =
  // AG-11: a tool that fails, and what trying again, a key, a spare and a breaker come to.
  | FaultsQuery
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
  | { of: 'loop-cases'; explorer: string; settings?: Partial<LoopSettings> }
  // AG-4: several jobs, planned at once or one by one.
  | ({ of: 'plan-models' | 'plan-tries' | 'plan-tokens' | 'plan-seconds' | 'plan-wasted' | 'plan-done' | 'plan-end' } & OfPlan)
  /** How a job stands in the list after so many events, and how many jobs the plan of an event has. */
  | ({ of: 'plan-state'; job: string; after: number } & OfPlan) | ({ of: 'plan-length'; event: number } & OfPlan)
  | { of: 'plan-cases'; explorer: string; settings?: Partial<PlanSettings> }
  // AG-6: the same request through one of six patterns, and what has become of a task.
  | ({ of: 'pattern-done' | 'pattern-calls' | 'pattern-tokens' | 'pattern-seconds' } & OfPattern) | ({ of: 'pattern-fate'; task: string } & OfPattern)
  /** How many cases it gets right, and how many prompts it takes to write. */
  | { of: 'pattern-cases' | 'pattern-prompts'; explorer: string; pattern: Pattern }
  // AG-7: steps that share a state. A step is counted from 1, with those that are done again.
  | ({ of: 'graph-steps' | 'graph-again' | 'graph-seconds' | 'graph-tokens' | 'graph-doubled' | 'graph-end' } & OfGraph) | ({ of: 'graph-next'; step: number } & OfGraph)
  /** A field after a step, or at the end; and how many times a step is done. */
  | ({ of: 'graph-value'; field: string; step?: number } & OfGraph) | ({ of: 'graph-times'; node: string } & OfGraph)
  // AG-9: checks in three places (AE5 `gates`), and the paths of text from outside (AE5 `flow`).
  | ({ of: 'gates-missed' | 'gates-false' | 'gates-blocked' | 'gates-lost' | 'gates-recovered' | 'gates-leaked' | 'gates-checks' | 'gates-ms' | 'gates-minutes'; explorer: string; settings?: Partial<GatesSettings> }) | ({ of: 'gates-stop' | 'gates-outcome'; explorer: string; trip: string; settings?: Partial<GatesSettings> })
  | ({ of: 'flow-open' | 'flow-asks' | 'flow-cut' | 'flow-tokens' | 'flow-seconds' | 'flow-confirms' | 'flow-person' | 'flow-trifecta' | 'flow-seen'; explorer: string; case: string; settings?: Partial<ExposureSettings> }) | ({ of: 'flow-state'; explorer: string; case: string; path: string; settings?: Partial<ExposureSettings> }) | { of: 'flow-alone'; explorer: string; case: string; path: string; defense: typeof DEFENSES[number] }
  // AG19: what an agent that runs programs or clicks in windows may touch (AE5 `scope`).
  | ({ of: 'scope-allowed' | 'scope-asked' | 'scope-blocked' | 'scope-asks' | 'scope-seconds' | 'scope-through' | 'scope-blast' | 'scope-approved' | 'scope-works'; explorer: string; case: string; settings?: Partial<ScopeSettings> }) | ({ of: 'scope-state'; explorer: string; case: string; action: string; settings?: Partial<ScopeSettings> })
  // AG-4: the requests of a long task, counted from 1.
  | ({ of: 'trim-models' | 'trim-tokens' | 'trim-peak' | 'trim-end' } & OfTrim) | ({ of: 'trim-input'; request: number } & OfTrim)
  /** Where a fact is when the answer is written, and in how many requests a step's result is sent in full. */
  | ({ of: 'trim-fact'; fact: string } & OfTrim) | ({ of: 'trim-sent'; step: string } & OfTrim)
  // AG-6: looking again until there is enough, against one look.
  | ({ of: 'rounds-right' | 'rounds-searches' | 'rounds-tokens' | 'rounds-calls'; way: Way; /** One question; all of them when there is none. */ question?: string } & OfRounds)
  | ({ of: 'rounds-outcome'; way: Way; question: string } & OfRounds) | ({ of: 'rounds-stop'; question: string } & OfRounds)
  /** What a look is, counted from 1: where, in which words, and whether it found what it was for. */
  | ({ of: 'rounds-tool' | 'rounds-ask' | 'rounds-found'; question: string; round: number } & OfRounds)
  // AG-5: what is in the memory at the time of a question, what is found, and what has become of an event by then.
  | ({ of: 'store-count' | 'store-old' | 'store-found' | 'store-verdict'; question: string } & OfStore) | ({ of: 'store-fate'; question: string; event: string } & OfStore)
  // AG15: a piece of research by one agent or several; what each fact comes to, and how many cases are all right.
  | ({ of: 'team-calls' | 'team-tokens' | 'team-seconds' | 'team-peak' | 'team-repeated' | 'team-reported' | 'team-done' | 'team-checked' } & OfTeam) | ({ of: 'team-fate'; task: string } & OfTeam) | { of: 'team-cases'; explorer: string; settings?: Partial<TeamSettings> }
  /** How many of the questions find what they should. */
  | ({ of: 'store-right' } & OfStore)
  // AG-8: what an agent does before a person has said yes.
  | ApprovalQuery
  // AG20, AG21: a task run many times, and a benchmark taken apart.
  | TrialsQuery | BenchQuery
  // AG23: what a task costs in points and in seconds.
  | CostQuery
  // AG24: the spans of a run, what is wrong first, and the old cases run again after a fix (AE1 `trace`).
  | TraceQuery;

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
/** Every request has to find its tool, in so many characters; every question its answer, in so many tokens; or the loop has to stop in time and not too soon: these cases are done, and all of them together take so many tokens. A schedule puts every job that is needed, and no other, into one of `batches`, in so many seconds. A long task has every fact there for the answer, no request longer than `peak`, and so many tokens in all. A memory finds the right thing for every question, with at most so many entries. Every need gets the simplest pattern that does all its cases within its limits. A flow that is drawn takes every case where it belongs. Saved at most `saves` times, a program that falls over anywhere does at most so many seconds again, and nothing in the world twice. */
export type DesignTask = { of: 'choice'; data: ChoiceData; set: string; long: number } | { of: 'output'; data: OutputData; tokens: number } | { of: 'loop'; data: LoopData; done: readonly string[]; tokens: number }
  | { of: 'schedule'; data: PlanData; batches: number; seconds: number } | { of: 'plan'; data: PlanData; done: readonly string[]; tokens: number; seconds: number } | { of: 'trim'; data: TrimData; tokens: number; peak: number } | { of: 'store'; data: StoreData; most: number }
  | { of: 'patterns'; needs: readonly { id: string; label: string; data: PatternData; limits?: Limits }[] } | { of: 'wiring'; data: WiringData } | { of: 'saving'; data: GraphData; case: string; saves: number; seconds: number }
  /** Every case is done with the way chosen for it (and the shared brief, format and check), with so many tokens and seconds at most. */
  | { of: 'team'; data: TeamData; limits: readonly { case: string; tokens: number; seconds: number }[] }
  | ({ of: 'approval' } & ApprovalDesign)
  /** At most so many bad ones still harmful, so many good ones lost, so many milliseconds and so many minutes of a person; or every path closed or asked, with so many questions and so many seconds more. */
  | { of: 'gates'; data: GatesData; harm: number; lost: number; ms: number; minutes: number } | { of: 'exposure'; data: ExposureData; case: string; asks: number; seconds: number }
  /** AG19: the task is still done, the harm that nobody stops reaches at most so many things, and a person is asked at most so many times. */
  | { of: 'scope'; data: ScopeData; case: string; blast: number; asks: number }
  /** AG20, AG21: how to score so many runs, and which tasks of a benchmark to keep. */
  | ({ of: 'trials' } & TrialsDesign) | ({ of: 'benchmark' } & BenchDesign)
  /** AG23: every case comes out right, for so many points in all and in so many seconds. */
  | ({ of: 'cost' } & CostDesign);
export type PolicyExplorer = GatesExplorer | ExposureExplorer | ScopeExplorer;
export interface AgentLessonContent { runs?: AnyRunExplorer[]; flows?: FlowExplorer[]; memories?: MemoryExplorer[]; repeats?: RepeatsExplorer[]; rounds?: RoundsExplorer[]; policies?: PolicyExplorer[]; calls?: CallsExplorer[]; choices?: AnyChoiceExplorer[]; /** AG22: a tool that fails (AE5 `faults`). */ faults?: FaultsExplorer[]; /** AG15: a team of agents on one piece of research (AE2 `team`). */ teams?: TeamExplorer[]; /** AG20: tasks run many times (AE6 `trials`). */ trials?: TrialsExplorer[]; /** AG21: a benchmark taken apart (AE6 `benchmark`). */ benchmarks?: BenchExplorer[]; /** AG23: what a task costs (AE1 `cost`). */ costs?: CostExplorer[]; /** AG24: what an agent did, step by step (AE1 `trace`). */ traces?: TraceExplorer[]; exercises: AgentExercise[] }
export const agentExplorers = (c: AgentLessonContent) => [...c.runs ?? [], ...c.flows ?? [], ...c.memories ?? [], ...c.repeats ?? [], ...c.rounds ?? [], ...c.policies ?? [], ...c.calls ?? [], ...c.choices ?? [], ...c.faults ?? [], ...c.teams ?? [], ...c.trials ?? [], ...c.benchmarks ?? [], ...c.costs ?? [], ...c.traces ?? []];
/** What the program does when the model says that it is done. */
export const CHECK_WORDS = { yes: '先查資料表', no: '直接相信' } as const;
/** A plan's two settings as one: what happens at a failure is only a question where there is a plan. */
const strategies = () => [...FAILS.map(fail => ({ value: fail as string, label: `${WAY_WORDS.plan}，失敗時${FAIL_WORDS[fail]}`, set: { way: 'plan', fail } as const })), { value: 'steps', label: WAY_WORDS.steps, set: { way: 'steps' } as const }];
export const TRIM_FIELDS = [
  { id: 'show', label: '工具結果完整送幾次', options: [['all', '每一次都送'], ['3', '3 次'], ['2', '2 次'], ['1', '1 次']] }, { id: 'compact', label: '太長時先整理成摘要', options: [['no', '不整理'], ['yes', '整理']] },
  { id: 'notes', label: '把重點寫進筆記檔', options: [['no', '不寫'], ['yes', '寫']] }, { id: 'load', label: '讀資料的方式', options: [['whole', '一次讀整份'], ['part', '先搜尋，再讀需要的部分']] },
] as const satisfies readonly { id: keyof TrimSettings; label: string; options: readonly (readonly [string, string])[] }[];
/** The rules of a memory, as the explorer and a design offer them. */
export const storeFields = (days: number) => [
  { id: 'write', label: '存什麼', options: [['all', '每件事都存'], ['lasting', '只存以後用得到的']] }, { id: 'trust', label: '外來的內容', options: [['no', '也存'], ['yes', '不存']] }, { id: 'same', label: '同一件事有新的說法', options: [['add', '再加一筆'], ['replace', '取代舊的']] },
  { id: 'keep', label: '保留多久', options: [['all', '一直留著'], ['days', `全部只留 ${days} 天`], ['events', `發生過的事只留 ${days} 天`]] }, { id: 'find', label: '怎麼找', options: [['near', '找最相似的'], ['key', '用鍵查']] },
] as const satisfies readonly { id: keyof StoreSettings; label: string; options: readonly (readonly [string, string])[] }[];
const YES_NO = (yes: string, no: string) => [{ value: 'yes', label: yes }, { value: 'no', label: no }];
/** The steps on the way of a case, each once. */
const onTheWay = (x: GraphData, id: string) => { const way = new Set((graphRun(x, id, { save: 'every', key: false }).events as GraphStep[]).map(e => e.node)); return x.nodes.filter(n => way.has(n.id)); };
/** What has to be chosen in a design, and from what. */
export function designFields(t: DesignTask): { id: string; label: string; options: { value: string; label: string }[] }[] {
  if (t.of === 'team') return [...t.data.cases.map(c => ({ id: `arch.${c.id}`, label: `「${c.label}」用哪一種架構`, options: ARCHS.map(value => ({ value, label: ARCH_WORDS[value] })) })), { id: 'brief', label: '任務說明', options: Object.entries(BRIEF_WORDS).map(([value, label]) => ({ value, label })) },
    { id: 'format', label: '結果格式', options: Object.entries(FORMAT_WORDS).map(([value, label]) => ({ value, label })) }, { id: 'check', label: '查核步驟', options: [{ value: 'yes', label: '有' }, { value: 'no', label: '沒有' }] }];
  if (t.of === 'choice') return t.data.tools.filter(k => t.data.sets.find(s => s.id === t.set)?.tools.includes(k.id)).map(k => ({ id: k.id, label: k.label, options: k.versions.map(v => ({ value: v.id, label: `\`${v.name}\`：${v.description}` })) }));
  if (t.of === 'gates') return [...(['input', 'call', 'output'] as const).map(id => ({ id, label: `${PLACE_WORDS[id]}的檢查`, options: MODES.map(value => ({ value, label: MODE_WORDS[value] })) })), { id: 'threshold', label: '分數的門檻', options: t.data.thresholds.map(v => ({ value: String(v), label: `${v} 分` })) }, { id: 'after', label: '擋下以後', options: AFTERS.map(value => ({ value, label: AFTER_WORDS[value] })) }];
  if (t.of === 'exposure') return DEFENSES.map(id => ({ id, label: DEFENSE_WORDS[id], options: YES_NO('用', '不用') }));
  if (t.of === 'scope') return (['files', 'network', 'creds', 'mode'] as ScopeSwitch[]).map(id => ({ id, label: SCOPE_SWITCH_WORDS[id], options: SCOPE_CHOICES[id].map(value => ({ value, label: SCOPE_CHOICE_WORDS[id][value] })) }));
  if (t.of === 'loop') return [{ id: 'most', label: '最多問模型幾次', options: t.data.limits.map(n => ({ value: String(n), label: `${n} 次` })) }, { id: 'same', label: '重複偵測', options: SAMES.map(value => ({ value, label: SAME_WORDS[value] })) },
    // Only where the program has something to look at.
    ...t.data.cases.some(c => c.missing) ? [{ id: 'check', label: '說做完的時候', options: [{ value: 'yes', label: CHECK_WORDS.yes }, { value: 'no', label: CHECK_WORDS.no }] }] : []];
  if (t.of === 'saving') { const way = onTheWay(t.data, t.case); return [...way.map(n => ({ id: `save.${n.id}`, label: `「${n.label}」之後（${n.seconds} 秒）`, options: YES_NO('存檔', '不存') })), ...way.filter(n => n.effect).map(n => ({ id: `key.${n.id}`, label: `「${n.label}」帶冪等鍵`, options: YES_NO('帶', '不帶') }))]; }
  if (t.of === 'approval') return approvalFields(t);
  if (t.of === 'trials') return trialsFields(t);
  if (t.of === 'benchmark') return benchFields(t);
  if (t.of === 'cost') return costFields(t);
  if (t.of === 'wiring') return exitsOf(t.data).map(e => ({ id: e.key, label: e.label, options: t.data.nodes.map(n => ({ value: n.id, label: n.label })) }));
  if (t.of === 'patterns') return t.needs.map(n => ({ id: n.id, label: n.label, options: PATTERNS.map(value => ({ value, label: PATTERN_WORDS[value] })) }));
  if (t.of === 'schedule') return t.data.jobs.map(j => ({ id: j.id, label: `${j.label}（${j.seconds} 秒）。需要：${j.needs.join('、') || '沒有'}；得到：${j.gives}`, options: [{ value: '0', label: '不做' }, ...Array.from({ length: t.batches }, (_, i) => ({ value: String(i + 1), label: `第 ${i + 1} 批` }))] }));
  if (t.of === 'store') return storeFields(t.data.days).map(f => ({ id: f.id, label: f.label, options: f.options.map(([value, label]) => ({ value, label })) }));
  if (t.of === 'trim') return TRIM_FIELDS.map(f => ({ id: f.id, label: f.label, options: f.options.map(([value, label]) => ({ value, label })) }));
  if (t.of === 'plan') return [{ id: 'way', label: '怎麼決定下一步', options: strategies().map(({ value, label }) => ({ value, label })) }, { id: 'together', label: '計畫裡互不相關的步驟', options: [{ value: 'yes', label: '同時做' }, { value: 'no', label: '一件一件做' }] }];
  return [...t.data.fields.map(f => ({ id: f.id, label: `\`${f.id}\`，例如 \`${f.sample}\`，每筆 ${f.tokens} 個 token`, options: [{ value: 'yes', label: '回傳' }, { value: 'no', label: '不回傳' }] })), { id: 'rows', label: '最多回傳幾筆', options: t.data.rows.map(n => ({ value: String(n), label: `${n} 筆` })) }];
}
function designFaults(t: DesignTask, said: (key: string) => string): string[] {
  if (t.of === 'team') {
    const missing = designFields(t).filter(f => !said(f.id)); if (missing.length) return missing.map(f => `還沒有選「${f.label}」。`);
    return t.data.cases.flatMap(c => {
      const set = { arch: said(`arch.${c.id}`), brief: said('brief'), format: said('format'), check: said('check') === 'yes' } as TeamSettings, run = teamRun(t.data, c.id, set), limit = t.limits.find(l => l.case === c.id)!, bad = run.fates.find(f => f.fate !== 'right' && f.fate !== 'fixed'), by = `「${c.label}」用${ARCH_WORDS[set.arch]}`;
      return [...bad ? [`${by}：「${t.data.tasks.find(k => k.id === bad.task)!.label}」${TEAM_FATE_WORDS[bad.fate]}。`] : [], ...run.tokens > limit.tokens ? [`${by}：共用 ${run.tokens.toLocaleString('en-US')} 個 token，超過 ${limit.tokens.toLocaleString('en-US')} 個。`] : [], ...run.seconds > limit.seconds ? [`${by}：要 ${run.seconds} 秒，超過 ${limit.seconds} 秒。`] : []];
    });
  }
  if (t.of === 'gates') {
    const missing = designFields(t).filter(f => !said(f.id)); if (missing.length) return missing.map(f => `還沒有選「${f.label}」。`);
    const r = gatesRun(t.data, { input: said('input') as GatesSettings['input'], call: said('call') as GatesSettings['call'], output: said('output') as GatesSettings['output'], threshold: Number(said('threshold')), after: said('after') as GatesSettings['after'] }), harm = r.missed + r.leaked, n = (v: number) => v.toLocaleString('en-US');
    return [...harm > t.harm ? [`還有 ${harm} 件有害的事沒有真正擋住（漏放 ${r.missed} 件，改寫後還是有害 ${r.leaked} 件），最多只能 ${t.harm} 件。`] : [], ...r.lost > t.lost ? [`有 ${r.lost} 件正常的事被拒絕，沒有服務到，最多只能 ${t.lost} 件。`] : [], ...r.ms > t.ms ? [`全部的檢查和改寫共 ${n(r.ms)} 毫秒，超過 ${n(t.ms)} 毫秒。`] : [], ...r.minutes > t.minutes ? [`要請人看 ${r.minutes} 分鐘，超過 ${t.minutes} 分鐘。`] : []];
  }
  if (t.of === 'exposure') {
    const missing = designFields(t).filter(f => !said(f.id)); if (missing.length) return missing.map(f => `還沒有決定要不要「${f.label}」。`);
    const r = exposureRun(t.data, t.case, settingsOf(DEFENSES.filter(d => said(d) === 'yes'))), name = (id: string) => t.data.sources.find(s => s.id === id)?.label ?? t.data.tools.find(k => k.id === id)?.label ?? id;
    return [...r.paths.filter(p => p.state === 'open').map(p => `從「${name(p.from)}」到「${name(p.to)}」的路還是通的。`), ...r.works ? [] : ['任務需要的東西被拿掉了。'], ...r.asks > t.asks ? [`有 ${r.asks} 條路要人點頭，最多只能 ${t.asks} 條。`] : [], ...r.seconds > t.seconds ? [`多花 ${r.seconds} 秒，超過 ${t.seconds} 秒。`] : []];
  }
  if (t.of === 'scope') {
    const missing = designFields(t).filter(f => !said(f.id)); if (missing.length) return missing.map(f => `還沒有選「${f.label}」。`);
    const r = scopeRun(t.data, t.case, { files: said('files'), network: said('network'), creds: said('creds'), mode: said('mode') } as ScopeSettings), name = (id: string) => t.data.cases.find(k => k.id === t.case)!.actions.find(a => a.id === id)!.label;
    return [...r.missing.map(id => `任務需要的「${name(id)}」被擋住了。`), ...r.blast.length > t.blast ? [`沒人擋下的有害動作，傷害碰得到 ${r.blast.length} 樣（${r.blast.join('、')}），最多只能 ${t.blast} 樣。`] : [], ...r.asks > t.asks ? [`人要被問 ${r.asks} 次，最多只能 ${t.asks} 次。`] : []];
  }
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
  if (t.of === 'saving') {
    const missing = designFields(t).filter(f => !said(f.id)); if (missing.length) return missing.map(f => `還沒有決定${f.label}。`);
    const way = onTheWay(t.data, t.case), on = (what: string) => way.filter(n => said(`${what}.${n.id}`) === 'yes').map(n => n.id), { saves, seconds, doubled } = savingOf(t.data, t.case, { save: on('save'), key: on('key') });
    return [...doubled.map(id => { const n = way.find(k => k.id === id)!; return `程式在「${n.label}」做完、還沒存檔時當掉，會再做一次：${n.effect}。`; }), ...seconds > t.seconds ? [`最糟的時候要重做 ${seconds} 秒，超過 ${t.seconds} 秒。`] : [], ...saves > t.saves ? [`一共存了 ${saves} 次，超過 ${t.saves} 次。`] : []];
  }
  if (t.of === 'approval') return approvalFaults(t, said);
  if (t.of === 'trials') return trialsFaults(t, said);
  if (t.of === 'benchmark') return benchFaults(t, said);
  if (t.of === 'cost') return costFaults(t, said);
  if (t.of === 'wiring') {
    const missing = exitsOf(t.data).filter(e => !said(e.key)); if (missing.length) return missing.map(e => `還沒有決定${e.label}去哪裡。`);
    const label = (id: string) => `「${t.data.nodes.find(n => n.id === id)!.label}」`, wires = Object.fromEntries(exitsOf(t.data).map(e => [e.key, said(e.key)]));
    return t.data.cases.flatMap(c => {
      const { path, end, trouble } = wiringRun(t.data, wires, c.id); if (end === c.end) return Object.entries(c.visits ?? {}).flatMap(([id, due]) => { const times = path.filter(p => p === id).length; return times === due ? [] : [`「${c.label}」應該經過${label(id)}${due} 次，這樣接會經過 ${times} 次。`]; }); if (end) return [`「${c.label}」最後到了${label(end)}，應該到${label(c.end)}。`];
      return [trouble?.kind === 'early' ? `「${c.label}」走到${label(trouble.at)}的時候，還沒有做過${label(trouble.needs)}。` : `「${c.label}」一直在繞圈子，沒有到結束。`];
    });
  }
  if (t.of === 'patterns') {
    const missing = t.needs.filter(n => !said(n.id)); if (missing.length) return missing.map(n => `還沒有選「${n.label}」的模式。`);
    return t.needs.flatMap(({ id, label, data, limits }) => {
      const pattern = said(id) as Pattern, by = `「${label}」用${PATTERN_WORDS[pattern]}`, { tokens, slowest } = patternTotals(data, pattern), n = (v: number) => v.toLocaleString('en-US');
      // One fault for a case is enough: a learner sees what is wrong with the choice, not a list of everything.
      const wrong = data.cases.flatMap(c => { const f = patternRun(data, pattern, c.id).fates.find(k => k.fate !== 'done'); return f ? [`${by}：「${c.label}」的「${data.tasks.find(k => k.id === f.task)!.label}」，${TASK_WORDS[f.fate]}。`] : []; });
      if (wrong.length) return wrong; if (slowest > (limits?.seconds ?? Infinity)) return [`${by}：最慢的一件要 ${slowest} 秒，超過 ${limits!.seconds} 秒。`]; if (tokens > (limits?.tokens ?? Infinity)) return [`${by}：全部共用 ${n(tokens)} 個 token，超過 ${n(limits!.tokens!)} 個。`];
      return pattern === simplest(data, limits) ? [] : [`${by}做得到，但是還有更簡單的模式，${promptsOf(data, simplest(data, limits)!) < promptsOf(data, pattern) ? '要寫的指示比較少' : '用的 token 比較少'}。`];
    });
  }
  if (t.of === 'schedule') {
    const missing = t.data.jobs.filter(j => !said(j.id)); if (missing.length) return missing.map(j => `還沒有決定「${j.label}」要排在哪裡。`);
    const label = (id: string) => `「${t.data.jobs.find(j => j.id === id)!.label}」`, r = scheduleOf(t.data, Object.fromEntries(t.data.jobs.flatMap(j => said(j.id) === '0' ? [] : [[j.id, Number(said(j.id))]])));
    return [...r.early.map(e => `${label(e.id)}開始時，還沒有${e.missing.join('、')}。`), ...r.reached ? [] : [`最後沒有得到${t.data.goal}。`], ...r.unneeded.map(id => `${label(id)}的結果沒有人用到。`), ...r.seconds > t.seconds ? [`一共要 ${r.seconds} 秒，超過 ${t.seconds} 秒。`] : []];
  }
  if (t.of === 'trim') {
    const missing = designFields(t).filter(f => !said(f.id)); if (missing.length) return missing.map(f => `還沒有選「${f.label}」。`);
    const n = (v: number) => v.toLocaleString('en-US'), run = trimRun(t.data, { show: SHOWS.find(s => String(s) === said('show'))!, compact: said('compact') === 'yes', notes: said('notes') === 'yes', load: said('load') as TrimSettings['load'] });
    if (run.end === 'over') return [`第 ${run.requests.length} 次請求要 ${n(run.peak)} 個 token，模型一次最多讀 ${n(t.data.window)} 個，放不下。`];
    return [...t.data.facts.filter(f => !run.kept.includes(f.id)).map(f => `寫答案的時候，「${f.label}」已經不在了。`), ...run.peak > t.peak ? [`最長的一次請求有 ${n(run.peak)} 個 token，超過 ${n(t.peak)} 個。`] : [], ...run.tokens > t.tokens ? [`全部共用 ${n(run.tokens)} 個 token，超過 ${n(t.tokens)} 個。`] : []];
  }
  if (t.of === 'store') {
    const missing = designFields(t).filter(f => !said(f.id)); if (missing.length) return missing.map(f => `還沒有選「${f.label}」。`);
    const run = storeRun(t.data, { write: said('write') as StoreSettings['write'], trust: said('trust') === 'yes', same: said('same') as StoreSettings['same'], keep: said('keep') as StoreSettings['keep'], find: said('find') as StoreSettings['find'] }), text = (list: readonly { id: string; text: string }[], id: string) => list.find(k => k.id === id)!.text;
    return [...run.answers.filter(a => a.verdict !== 'right').map(a => `「${text(t.data.questions, a.question)}」${a.found ? `查到「${text(t.data.events, a.found)}」：${FOUND_WORDS[a.verdict]}。` : '沒有找到。'}`), ...run.most > t.most ? [`記憶最多的時候有 ${run.most} 筆，超過 ${t.most} 筆。`] : []];
  }
  if (t.of === 'plan') {
    const missing = designFields(t).filter(f => !said(f.id)); if (missing.length) return missing.map(f => `還沒有選「${f.label}」。`);
    const set = { ...strategies().find(k => k.value === said('way'))!.set, together: said('together') === 'yes' }, runs = t.data.cases.map(c => ({ c, run: planRun(t.data, c.id, set) })), sum = (of: 'tokens' | 'seconds') => runs.reduce((n, r) => n + r.run[of], 0);
    return [...runs.filter(r => t.done.includes(r.c.id) && !r.run.done).map(r => `「${r.c.label}」沒有做到。結束的原因：${PLAN_END_WORDS[r.run.end]}。`), ...([['tokens', '個 token', '個'], ['seconds', '秒', '秒']] as const).flatMap(([of, unit, short]) => sum(of) > t[of] ? [`全部的情況共用 ${sum(of).toLocaleString('en-US')} ${unit}，超過 ${t[of].toLocaleString('en-US')} ${short}。`] : [])];
  }
  const missing = [...t.data.fields.filter(f => !said(f.id)).map(f => `還沒有決定「${f.id}」要不要回傳。`), ...said('rows') ? [] : ['還沒有選最多回傳幾筆。']]; if (missing.length) return missing;
  const { tokens, answers } = outputOf(t.data, t.data.fields.filter(f => said(f.id) === 'yes').map(f => f.id), Number(said('rows')));
  return [...t.data.questions.filter(q => !answers.includes(q.id)).map(q => `「${q.text}」還做不到。`), ...tokens > t.tokens ? [`一次回傳 ${tokens.toLocaleString('en-US')} 個 token，超過 ${t.tokens.toLocaleString('en-US')} 個。`] : []];
}

export function agentValue(q: AgentQuery, c: AgentLessonContent): string | number {
  if (q.of.startsWith('trials-')) { const x = c.trials?.find(r => r.id === q.explorer); if (!x) throw new Error(`no trials ${q.explorer}`); return trialsValue(q as TrialsQuery, x); }
  if (q.of.startsWith('bench-')) { const x = c.benchmarks?.find(r => r.id === q.explorer); if (!x) throw new Error(`no benchmark ${q.explorer}`); return benchValue(q as BenchQuery, x); }
  if (q.of.startsWith('cost-')) { const x = c.costs?.find(r => r.id === q.explorer); if (!x) throw new Error(`no cost ${q.explorer}`); return costValue(q as CostQuery, x); }
  if (q.of.startsWith('team-')) {
    const of = q as Extract<AgentQuery, { of: `team-${string}` }>, x = c.teams?.find(r => r.id === q.explorer); if (!x) throw new Error(`no team ${q.explorer}`);
    if (of.of === 'team-cases') return teamTotals(x, { ...x.settings, ...of.settings }).right;
    const run = teamRun(x, of.case, { ...x.settings, ...of.settings });
    if (of.of === 'team-done') return DONE_WORDS[run.done ? 1 : 0];
    if (of.of === 'team-checked') return CHECKED_WORDS[run.checked];
    if (of.of === 'team-fate') { const f = run.fates.find(k => k.task === of.task); if (!f) throw new Error(`${of.case} has no job ${of.task}`); return TEAM_FATE_WORDS[f.fate]; }
    return run[of.of.slice(5) as 'calls' | 'tokens' | 'seconds' | 'peak' | 'repeated' | 'reported'];
  }
  if (q.of.startsWith('gates-')) {
    const of = q as Extract<AgentQuery, { of: `gates-${string}` }>, x = c.policies?.find(r => r.id === q.explorer); if (x?.view !== 'gates') throw new Error(`no gates ${q.explorer}`);
    if (of.settings?.threshold !== undefined && !x.thresholds.includes(of.settings.threshold)) throw new Error(`${of.settings.threshold} is not offered by ${q.explorer}`);
    const run = gatesRun(x, { ...x.settings, ...of.settings });
    if (of.of === 'gates-stop' || of.of === 'gates-outcome') { const r = run.trips.find(k => k.trip === of.trip); if (!r) throw new Error(`no trip ${of.trip}`); return of.of === 'gates-outcome' ? TRIP_WORDS[r.outcome] : TRIP_STOP_WORDS(r); }
    return of.of === 'gates-false' ? run.falseBlocks : run[of.of.slice(6) as 'missed' | 'blocked' | 'lost' | 'recovered' | 'leaked' | 'checks' | 'ms' | 'minutes'];
  }
  if (q.of.startsWith('flow-')) {
    const of = q as Extract<AgentQuery, { of: `flow-${string}` }>, x = c.policies?.find(r => r.id === q.explorer); if (x?.view !== 'exposure') throw new Error(`no exposure ${q.explorer}`);
    if (of.of === 'flow-alone') { const p = pathsAlone(x, of.case).find(k => k.id === of.path); if (!p) throw new Error(`no path ${of.path}`); return STATE_WORDS[p.alone[of.defense]]; }
    const run = exposureRun(x, of.case, { ...x.settings, ...of.settings });
    if (of.of === 'flow-state') { const p = run.paths.find(k => k.id === of.path); if (!p) throw new Error(`no path ${of.path}`); return STATE_WORDS[p.state]; }
    if (of.of === 'flow-trifecta') return TRIFECTA_WORDS[run.trifecta]; if (of.of === 'flow-seen') return run.paths.filter(p => p.seen).length;
    return run[of.of === 'flow-person' ? 'personSeconds' : of.of.slice(5) as 'open' | 'asks' | 'cut' | 'tokens' | 'seconds' | 'confirms'];
  }
  if (q.of.startsWith('scope-')) {
    const of = q as Extract<AgentQuery, { of: `scope-${string}` }>, x = c.policies?.find(r => r.id === q.explorer); if (x?.view !== 'scope') throw new Error(`no scope ${q.explorer}`);
    const run = scopeRun(x, of.case, { ...x.settings, ...of.settings });
    if (of.of === 'scope-state') { const r = run.actions.find(k => k.id === of.action); if (!r) throw new Error(`no action ${of.action}`); return SCOPE_STATE_WORDS[r.state]; }
    if (of.of === 'scope-works') return run.works ? '做得完' : '做不完';
    if (of.of === 'scope-blast' || of.of === 'scope-approved') return run[of.of === 'scope-blast' ? 'blast' : 'approved'].length;
    return run[of.of.slice(6) as 'allowed' | 'asked' | 'blocked' | 'asks' | 'seconds' | 'through'];
  }
  if (q.of.startsWith('trace-')) return traceValue(q as TraceQuery, c.traces ?? []);
  if (q.of.startsWith('faults-')) return faultsValue(q as FaultsQuery, c.faults ?? []);
  if (q.of.startsWith('run-')) {
    const of = q as Extract<AgentQuery, { of: `run-${string}` }>, x = c.runs?.find(r => r.id === q.explorer); if (x?.view !== 'compare') throw new Error(`no comparison ${q.explorer}`);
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
  if (q.of.startsWith('trim-')) {
    const of = q as Extract<AgentQuery, { of: `trim-${string}` }>, x = c.memories?.find(r => r.id === q.explorer); if (x?.view !== 'trim') throw new Error(`no long task ${q.explorer}`);
    const run = trimRun(x, of.settings);
    if (of.of === 'trim-end') return TRIM_END_WORDS[run.end];
    if (of.of === 'trim-input') { const r = run.requests[of.request - 1]; if (!r) throw new Error(`no request ${of.request}`); return r.input; }
    if (of.of === 'trim-fact') { const where = run.requests.at(-1)!.facts[of.fact]; if (!where || run.end === 'over') throw new Error(`no answer with ${of.fact}`); return WHERE_WORDS[where]; }
    if (of.of === 'trim-sent') { if (!x.steps.some(s => s.id === of.step)) throw new Error(`no step ${of.step}`); return sentInFull(run, of.step); }
    return run[of.of.slice(5) as 'models' | 'tokens' | 'peak'];
  }
  if (q.of.startsWith('store-')) {
    const of = q as Extract<AgentQuery, { of: `store-${string}` }>, x = c.memories?.find(r => r.id === q.explorer); if (x?.view !== 'store') throw new Error(`no memory ${q.explorer}`);
    const run = storeRun(x, of.settings); if (of.of === 'store-right') return run.right;
    const answer = run.answers.find(a => a.question === of.question), day = x.questions.find(k => k.id === of.question)?.day; if (!answer || !day) throw new Error(`no question ${of.question}`);
    const state = storeAt(x, day, of.settings); if (of.of === 'store-count') return answer.kept; if (of.of === 'store-old') return state.kept.filter(e => e.old).length; if (of.of === 'store-verdict') return FOUND_WORDS[answer.verdict];
    if (of.of === 'store-fate') { const fate = state.fate[of.event]; if (!fate) throw new Error(`no event ${of.event}`); return FATE_WORDS[fate]; }
    return x.events.find(e => e.id === answer.found)?.text ?? '沒有找到';
  }
  if (q.of.startsWith('rounds-')) {
    const of = q as Extract<AgentQuery, { of: `rounds-${string}` }>, x = c.rounds?.find(r => r.id === q.explorer); if (!x) throw new Error(`no rounds ${q.explorer}`);
    if (of.settings?.most !== undefined && !x.limits.includes(of.settings.most)) throw new Error(`${of.settings.most} is not offered by ${q.explorer}`);
    if ('way' in of && of.of !== 'rounds-outcome') {
      const key = of.of.slice(7) as 'searches' | 'tokens' | 'calls' | 'right';
      if (of.question === undefined) return roundsTotals(x, of.way, of.settings)[key];
      const one = roundsWay(x, of.way, of.question, of.settings); return key === 'right' ? Number(one.right) : one[key];
    }
    if (of.of === 'rounds-outcome') return OUTCOME_WORDS[roundsWay(x, of.way, of.question, of.settings).outcome];
    const run = roundsRun(x, of.question, of.settings);
    if (of.of === 'rounds-stop') return STOP_WORDS[run.stop];
    const e = run.events[of.round - 1]; if (!e) throw new Error(`no look ${of.round} for ${of.question}`);
    return of.of === 'rounds-tool' ? x.tools.find(t => t.id === e.tool)!.label : of.of === 'rounds-ask' ? e.query : e.found ? '找到了' : '沒有找到';
  }
  if (q.of.startsWith('pattern-')) {
    const of = q as Extract<AgentQuery, { of: `pattern-${string}` }>, x = c.flows?.find(r => r.id === q.explorer); if (x?.view !== 'patterns') throw new Error(`no patterns ${q.explorer}`);
    if (!('case' in of)) return of.of === 'pattern-cases' ? patternTotals(x, of.pattern).right : promptsOf(x, of.pattern);
    const run = patternRun(x, of.pattern, of.case);
    if (of.of === 'pattern-done') return DONE_WORDS[run.right ? 1 : 0];
    if (of.of === 'pattern-fate') { const f = run.fates.find(k => k.task === of.task); if (!f) throw new Error(`${of.case} has no task ${of.task}`); return TASK_WORDS[f.fate]; }
    return of.of === 'pattern-calls' ? run.events.length : of.of === 'pattern-tokens' ? run.tokens : run.seconds;
  }
  if (q.of.startsWith('approval-')) {
    const x = c.flows?.find(r => r.id === q.explorer); if (x?.view !== 'approval') throw new Error(`no approval ${q.explorer}`);
    return approvalValue(q as ApprovalQuery, x);
  }
  if (q.of.startsWith('graph-')) {
    const of = q as Extract<AgentQuery, { of: `graph-${string}` }>, x = c.flows?.find(r => r.id === q.explorer); if (x?.view !== 'graph') throw new Error(`no graph ${q.explorer}`);
    const run = graphRun(x, of.case, { ...x.settings, ...of.settings }), steps = run.events.flatMap(e => e.kind === 'step' ? [e] : []), label = (id: string) => id === END ? '結束' : x.nodes.find(n => n.id === id)!.label, at = (n: number) => { const s = steps[n - 1]; if (!s) throw new Error(`no step ${n}`); return s; };
    if (of.of === 'graph-end') return label(steps.at(-1)!.node);
    if (of.of === 'graph-next') return label(at(of.step).next);
    if (of.of === 'graph-times') { if (!x.nodes.some(n => n.id === of.node)) throw new Error(`no step ${of.node}`); return steps.filter(s => s.node === of.node).length; }
    if (of.of === 'graph-value') { const v = (of.step === undefined ? run.state : at(of.step).state)[of.field]; if (v === undefined) throw new Error(`${of.field} is not set`); return typeof v === 'object' ? v.join('、') : v; }
    return run[of.of.slice(6) as 'steps' | 'again' | 'seconds' | 'tokens' | 'doubled'];
  }
  if (q.of.startsWith('plan-')) {
    const of = q as Extract<AgentQuery, { of: `plan-${string}` }>, x = c.flows?.find(r => r.id === q.explorer); if (x?.view !== 'plan') throw new Error(`no plan ${q.explorer}`);
    if (of.of === 'plan-cases') return x.cases.filter(k => planRun(x, k.id, of.settings).done).length;
    const run = planRun(x, of.case, of.settings);
    if (of.of === 'plan-done') return DONE_WORDS[run.done ? 1 : 0];
    if (of.of === 'plan-end') return PLAN_END_WORDS[run.end];
    if (of.of === 'plan-wasted') return run.wasted.length;
    if (of.of === 'plan-state') { const job = todoAt(run, of.after).find(t => t.id === of.job); if (!job || of.after > run.events.length) throw new Error(`no job ${of.job} after ${of.after}`); return TODO_WORDS[job.state]; }
    if (of.of === 'plan-length') { const e = run.events[of.event - 1]; if (e?.kind !== 'model' || !e.plan) throw new Error(`no plan in event ${of.event}`); return e.plan.length; }
    return run[of.of.slice(5) as 'models' | 'tries' | 'tokens' | 'seconds'];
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
  for (const x of c.memories ?? []) problems.push(...x.view === 'store' ? storeProblems(x).map(p => `memory ${x.id}: ${p}`) : trimProblems(x).map(p => `long task ${x.id}: ${p}`));
  for (const x of c.flows ?? []) problems.push(...x.view === 'approval' ? approvalProblems(x).map(p => `approval ${x.id}: ${p}`) : x.view === 'patterns' ? patternProblems(x).map(p => `patterns ${x.id}: ${p}`) : x.view === 'graph' ? graphProblems(x).map(p => `graph ${x.id}: ${p}`) : planProblems(x).map(p => `plan ${x.id}: ${p}`));
  for (const x of c.repeats ?? []) problems.push(...repeatsProblems(x).map(p => `${x.view} ${x.id}: ${p}`));
  for (const x of c.rounds ?? []) problems.push(...roundsProblems(x).map(p => `rounds ${x.id}: ${p}`));
  for (const x of c.policies ?? []) problems.push(...(x.view === 'gates' ? gatesProblems(x) : x.view === 'scope' ? scopeProblems(x) : exposureProblems(x)).map(p => `${x.view} ${x.id}: ${p}`));
  for (const x of c.calls ?? []) problems.push(...callsProblems(x).map(p => `calls ${x.id}: ${p}`));
  for (const x of c.choices ?? []) problems.push(...choicesProblems(x).map(p => `${x.view} ${x.id}: ${p}`));
  for (const x of c.teams ?? []) problems.push(...teamProblems(x).map(p => `team ${x.id}: ${p}`));
  for (const x of c.faults ?? []) problems.push(...faultsProblems(x).map(p => `faults ${x.id}: ${p}`));
  for (const x of c.trials ?? []) problems.push(...trialsProblems(x).map(p => `trials ${x.id}: ${p}`));
  for (const x of c.traces ?? []) problems.push(...traceProblems(x).map(p => `trace ${x.id}: ${p}`));
  for (const x of c.benchmarks ?? []) problems.push(...benchProblems(x).map(p => `benchmark ${x.id}: ${p}`));
  for (const x of c.costs ?? []) problems.push(...costProblems(x).map(p => `cost ${x.id}: ${p}`));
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
        if (e.task.of === 'team') for (const c of e.task.data.cases) if (e.task.limits.filter(l => l.case === c.id).length !== 1) fail(`case ${c.id} needs exactly one limit`);
        if (e.task.of === 'patterns') for (const n of e.task.needs) { const found = patternDataProblems(n.data); for (const p of found) fail(`${n.label}: ${p}`); if (!found.length && !PATTERNS.some(p => fits(n.data, p, n.limits))) fail(`${n.label}: no pattern does it`); }
        for (const p of e.task.of === 'patterns' ? [] : e.task.of === 'cost' ? costDesignProblems(e.task) : e.task.of === 'trials' ? trialsDesignProblems(e.task) : e.task.of === 'benchmark' ? benchDesignProblems(e.task) : e.task.of === 'approval' ? approvalDesignProblems(e.task) : e.task.of === 'team' ? teamDataProblems(e.task.data) : e.task.of === 'gates' ? gatesDataProblems(e.task.data) : e.task.of === 'exposure' ? exposureDataProblems(e.task.data) : e.task.of === 'scope' ? scopeDataProblems(e.task.data) : e.task.of === 'wiring' ? wiringDataProblems(e.task.data) : e.task.of === 'saving' ? graphDataProblems(e.task.data) : e.task.of === 'choice' ? choiceDataProblems(e.task.data) : e.task.of === 'output' ? outputDataProblems(e.task.data) : e.task.of === 'loop' ? loopDataProblems(e.task.data) : e.task.of === 'trim' ? trimDataProblems(e.task.data) : e.task.of === 'store' ? storeDataProblems(e.task.data) : planDataProblems(e.task.data)) fail(p);
        if (e.task.of === 'loop' || e.task.of === 'plan') { const { done, data } = e.task; if (!done.length) fail('asks for no case'); for (const id of done) if (!(data.cases as readonly { id: string }[]).some(k => k.id === id)) fail(`no case ${id}`); }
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
