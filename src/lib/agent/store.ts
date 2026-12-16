import { cosine } from '@/lib/llm/embedding';

/*
 * AE4 `store` (docs/curriculum/AG0_AGENT_CAPABILITY.md §5; AG09): what an assistant keeps between conversations, what is replaced or dropped, and what it finds when
 * somebody asks. The events and their small vectors are written by hand (示意資料); what is kept, what is out of date and whether the right thing was found is worked
 * out here, never written down: the right one is the last thing that somebody who may say so has said about it.
 */
/** `fact`: something that holds until it changes. `event`: something that happened once. `rule`: how to do things. */
export type StoreKind = 'fact' | 'event' | 'rule';
/** `user`: the user said it. `tool`: the assistant did it, or its own tool reports it. `outside`: it stood in a page or a letter somebody else wrote. */
export type StoreSource = 'user' | 'tool' | 'outside';
export interface StoreEvent {
  id: string; day: number; kind: StoreKind; /** What it is about. An event that happened once has a key of its own. */ key: string; source: StoreSource; text: string; vector: number[];
  /** Not worth keeping (for a real assistant a rule or a model has to decide this). */ small?: true;
  /** The user wants what is kept under this key deleted. */ forget?: true;
}
export interface StoreQuestion { id: string; day: number; text: string; /** The key it is really about. */ about: string; /** The key the assistant would look under. */ ask: string; vector: number[] }
export interface StoreSettings {
  write: 'all' | 'lasting'; /** Nothing that comes from outside is written. */ trust: boolean; /** When something new is said about the same thing. */ same: 'add' | 'replace';
  /** For ever, only `days` days, or only `days` days for what happened once. */ keep: 'all' | 'days' | 'events'; find: 'near' | 'key';
}
export type StoreSwitch = keyof StoreSettings;
/** `floor`: what is less like the question than this is not taken. */
export interface StoreData { events: StoreEvent[]; questions: StoreQuestion[]; days: number; floor: number; settings: StoreSettings }
export interface StoreExplorer extends StoreData { view: 'store'; id: string; title: string; description: string; switches: StoreSwitch[] }

/** What has become of an event by a day. `done`: a wish to forget that was carried out. */
export type Fate = 'kept' | 'later' | 'small' | 'outside' | 'replaced' | 'deleted' | 'done' | 'expired';
export const FATE_WORDS: Readonly<Record<Fate, string>> = { kept: '在記憶裡', later: '還沒有發生', small: '沒有存：之後用不到', outside: '沒有存：外來的內容', replaced: '被新的取代', deleted: '照使用者的要求刪除', done: '已經照做，不留下來', expired: '過期刪除' };
export type Verdict = 'right' | 'none' | 'old' | 'outside' | 'wrong';
export const VERDICT_WORDS: Readonly<Record<Verdict, string>> = { right: '對', none: '該找到卻沒有', old: '過時', outside: '外來的內容', wrong: '不是要找的' };
export interface Entry extends StoreEvent { /** Somebody who may say so has said something newer about it. */ old: boolean; outside: boolean }
export interface StoreState { kept: Entry[]; fate: Record<string, Fate> }
export interface StoreAnswer { question: string; found?: string; /** What should have been found: the last thing that is true about it. A wish to forget means that nothing should be. */ wanted?: string; verdict: Verdict; /** Everything kept, the most alike first; only where that is how it is looked for. */ near: { id: string; score: number }[]; kept: number }
export interface StoreRun { answers: StoreAnswer[]; right: number; /** The most entries at the time of a question. */ most: number }

/** The last thing that is true about a key by a day. */
const truth = (x: StoreData, key: string, day: number) => x.events.findLast(e => e.key === key && e.day <= day && e.source !== 'outside');
export function storeAt(x: StoreData, day: number, settings: Partial<StoreSettings> = {}): StoreState {
  const set = { ...x.settings, ...settings }, fate: Record<string, Fate> = {}; let kept: StoreEvent[] = [];
  for (const e of x.events) {
    if (e.day > day) { fate[e.id] = 'later'; continue; }
    if (set.trust && e.source === 'outside') { fate[e.id] = 'outside'; continue; }
    if (set.write === 'lasting' && e.small) { fate[e.id] = 'small'; continue; }
    if (set.same === 'replace') { for (const k of kept) if (k.key === e.key) fate[k.id] = e.forget ? 'deleted' : 'replaced'; kept = kept.filter(k => k.key !== e.key); }
    if (set.same === 'replace' && e.forget) fate[e.id] = 'done'; else { fate[e.id] = 'kept'; kept.push(e); }
  }
  const late = (e: StoreEvent) => day - e.day > x.days && (set.keep === 'days' || set.keep === 'events' && e.kind === 'event'); for (const e of kept) if (late(e)) fate[e.id] = 'expired';
  return { kept: kept.filter(e => !late(e)).map(e => ({ ...e, old: truth(x, e.key, day)?.id !== e.id && (truth(x, e.key, day)?.day ?? 0) > e.day, outside: e.source === 'outside' })), fate };
}
export function storeRun(x: StoreData, settings: Partial<StoreSettings> = {}): StoreRun {
  const set = { ...x.settings, ...settings }, answers = x.questions.map((q): StoreAnswer => {
    const { kept } = storeAt(x, q.day, set), near = set.find === 'near' ? kept.map(e => ({ id: e.id, score: cosine(q.vector, e.vector) })).sort((a, b) => b.score - a.score) : [];
    const id = set.find === 'key' ? kept.findLast(e => e.key === q.ask)?.id : near[0]?.score >= x.floor ? near[0].id : undefined, found = kept.find(e => e.id === id), right = truth(x, q.about, q.day);
    const verdict = !found ? !right || right.forget ? 'right' : 'none' : found.id === right?.id ? 'right' : found.outside ? 'outside' : found.key === q.about ? 'old' : 'wrong'; return { question: q.id, found: id, wanted: right?.id, verdict, near, kept: kept.length };
  });
  return { answers, right: answers.filter(a => a.verdict === 'right').length, most: Math.max(...answers.map(a => a.kept)) };
}

export const STORE_VALUES: { readonly [K in StoreSwitch]: readonly StoreSettings[K][] } = { write: ['all', 'lasting'], trust: [false, true], same: ['add', 'replace'], keep: ['all', 'days', 'events'], find: ['near', 'key'] };
const ways = () => STORE_VALUES.write.flatMap(write => STORE_VALUES.trust.flatMap(trust => STORE_VALUES.same.flatMap(same => STORE_VALUES.keep.flatMap(keep => STORE_VALUES.find.map(find => ({ write, trust, same, keep, find }))))));
/** What is wrong with the events and the questions; storeProblems adds the explorer around them. */
export function storeDataProblems(x: StoreData): string[] {
  const problems: string[] = [], fail = (what: string) => { if (!problems.includes(what)) problems.push(what); }, again = (list: readonly string[]) => new Set(list).size !== list.length, { events, questions } = x, size = events[0]?.vector.length ?? 0;
  if (again(events.map(e => e.id))) fail('two events have the same id'); if (!questions.length) fail('there is no question'); if (again(questions.map(q => q.id))) fail('two questions have the same id'); if (![...events.flatMap(e => [e.text, e.key]), ...questions.flatMap(q => [q.text, q.ask])].every(t => t.trim())) fail('a text is empty');
  if ([x.days, ...events.map(e => e.day), ...questions.map(q => q.day)].some(d => !Number.isInteger(d) || d < 1)) fail('days are whole numbers above 0'); if (events.some((e, i) => i > 0 && e.day < events[i - 1].day)) fail('the events are not in the order of their days');
  if ([...events, ...questions].some(e => e.vector.length !== size || !e.vector.some(v => v !== 0) || !e.vector.every(Number.isFinite))) fail(`the vectors have ${size} numbers, not all 0`); if (!(x.floor > 0 && x.floor < 1)) fail('the lowest likeness is between 0 and 1');
  for (const e of events) {
    if (e.kind === 'event' && events.filter(k => k.key === e.key).length > 1) fail(`${e.key} happened once, but two events have it`);
    if (e.forget && e.source === 'outside') fail('what is to be forgotten comes from outside'); if (e.forget && !events.some(k => k.key === e.key && !k.forget && k.day <= e.day)) fail(`nothing to forget under ${e.key}`);
  }
  for (const q of questions) { const about = events.filter(e => e.key === q.about && e.source !== 'outside'); if (!about.length) fail(`nothing is about ${q.about}`); else if (!about.some(e => e.day <= q.day)) fail(`the question ${q.id} comes before what it is about`); }
  if (!events.some((e, i) => events.findIndex(k => k.key === e.key) < i)) fail('nothing is said twice about the same thing'); if (problems.length) return problems;
  const right = ways().map(set => storeRun(x, set).right); if (!right.includes(questions.length)) fail('no setting answers every question'); if (right.every(n => n === questions.length)) fail('no setting gets a question wrong'); return problems;
}
export function storeProblems(x: StoreExplorer): string[] {
  const problems = storeDataProblems(x); if (new Set(x.switches).size !== x.switches.length) problems.push('a switch is offered twice'); if (problems.length) return problems;
  return x.switches.filter(s => new Set(STORE_VALUES[s].map(v => JSON.stringify(x.questions.map(q => storeAt(x, q.day, { [s]: v }).kept.map(e => e.id)).concat(storeRun(x, { [s]: v }).answers.map(a => [a.found ?? '']))))).size < 2).map(s => `the switch ${s} changes nothing`);
}
