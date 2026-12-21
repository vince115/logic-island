/*
 * AE2 `approval` (docs/curriculum/AG0_AGENT_CAPABILITY.md §5), AG16: an agent that does things nobody can take back waits for a person before some of
 * them. Each action has a risk, worked out from what it is (can it be taken back), the money and the people it touches. Which actions wait is the
 * learner's setting; the person says approve, edit or reject; and while the person has not answered, the work is either saved or not, and after a
 * time it is cancelled or handed to somebody. Nothing here is random: what the person says, and when, is the lesson's own (示意資料).
 */
export type Undo = 'easy' | 'hard' | 'never';
export type Level = 'low' | 'mid' | 'high';
export type Decision = 'approve' | 'edit' | 'reject';
export interface Facts { amount: number; people: number }
/** `allow`: what the person may say before it; none: there is no gate before it. `seconds` and `tokens`: the model drafts it. */
export interface ApprovalAction { id: string; label: string; /** What is left in the world when it is done. */ does: string; undo: Undo; allow: readonly Decision[]; seconds: number; tokens: number }
/**
 * What the agent proposes (`amount`, `people`); what it should have been (`right`; none: it was right; null: it should not be done); what a person who reads it says,
 * and after how many seconds (none: never answers).
 */
export interface ApprovalStep extends Facts { action: string; right?: Facts | null; reply: Decision; wait?: number }
export interface ApprovalCase { id: string; label: string; steps: readonly ApprovalStep[] }
export const ASKS = ['none', 'high', 'mid', 'all'] as const;
export type AskPreset = typeof ASKS[number];
export interface ApprovalSettings {
  /** The actions that wait for a person. */ ask: readonly string[]; /** The work is saved while it waits. */ save: boolean;
  /** Seconds that are waited, at most. */ timeout: number; /** At the end of that time: the step is cancelled, or handed to somebody. */ onTimeout: 'cancel' | 'escalate';
  /** More money than this is never done by the agent, nor asked about: it is handed over. 0: no limit. */ over: number;
}
export type ApprovalStart = Omit<ApprovalSettings, 'ask'> & { ask: AskPreset };
export type ApprovalSwitch = 'ask' | 'save' | 'timeout' | 'over';
export interface ApprovalData {
  request: string; actions: readonly ApprovalAction[]; cases: readonly ApprovalCase[];
  /** How many questions in a row a person reads; later ones are approved without reading, in `blind` seconds. */ human: { careful: number; blind: number };
  /** Seconds that work which is not saved survives a wait. */ holds: number; timeouts: readonly number[]; overs: readonly number[];
}
export interface ApprovalExplorer extends ApprovalData { view: 'approval'; id: string; title: string; description: string; case: string; start: ApprovalStart; switches: readonly ApprovalSwitch[] }

export type ApprovalEnd = 'done' | 'rejected' | 'timeout' | 'handed' | 'lost';
export type StepOutcome = 'done' | 'edited' | 'rejected' | 'timeout' | 'handed' | 'lost';
export interface StepRun {
  action: string; level: Level; asked: boolean; /** The person read it (always, if nobody was asked). */ careful: boolean; /** Seconds waited for the answer. */ waited: number; outcome: StepOutcome;
  /** handed: over the limit, or nobody answered in time. */ why?: 'over' | 'late'; /** What was done in the world. */ done?: Facts; /** It was done, and it was wrong. */ wrong: boolean;
  /** The step was done again from its beginning after the answer. */ redone: boolean; /** It cannot be taken back, it is not small, and nobody read it. */ unreviewed: boolean;
}
export interface ApprovalRun {
  steps: StepRun[]; end: ApprovalEnd; stoppedAt?: string; questions: number; /** Approved without being read. */ blind: number; waited: number; seconds: number; tokens: number;
  redone: string[]; did: string[]; harms: string[]; unreviewed: string[]; handed: string[];
}

export const LEVEL_WORDS: Readonly<Record<Level, string>> = { low: '低風險', mid: '中風險', high: '高風險' };
export const UNDO_WORDS: Readonly<Record<Undo, string>> = { easy: '可以改回來', hard: '要花功夫才能挽回', never: '做了就收不回' };
export const DECISION_WORDS: Readonly<Record<Decision, string>> = { approve: '核准', edit: '修改', reject: '拒絕' };
export const END_WORDS: Readonly<Record<ApprovalEnd, string>> = { done: '全部做完了', rejected: '人拒絕，停在這一步', timeout: '沒有人回覆，這一步取消，停在這裡', handed: '交給人處理，Agent 不再做', lost: '程式重新啟動，等待中的工作不見了' };
export const OUTCOME_WORDS: Readonly<Record<StepOutcome, string>> = { done: '做了', edited: '照人改的做了', rejected: '被拒絕，沒做', timeout: '逾時取消，沒做', handed: '交給人，沒做', lost: '工作不見了，沒做' };
export const ASK_WORDS: Readonly<Record<AskPreset, string>> = { none: '都不問', high: '只問高風險', mid: '問中、高風險', all: '有關卡的全都問' };

const whole = (n: number) => Number.isInteger(n) && n >= 0;
const same = (a: Facts, b: Facts) => a.amount === b.amount && a.people === b.people;
const n = (v: number) => v.toLocaleString('en-US');
/** Points for what cannot be taken back, for the money and for the people; so many make a level. */
export function riskOf(undo: Undo, { amount, people }: Facts): { points: number; level: Level } {
  const points = (undo === 'never' ? 2 : undo === 'hard' ? 1 : 0) + (amount >= 10000 ? 2 : amount >= 1000 ? 1 : 0) + (people >= 20 ? 2 : people >= 2 ? 1 : 0);
  return { points, level: points >= 4 ? 'high' : points === 3 ? 'mid' : 'low' };
}
const actionOf = (x: ApprovalData, id: string) => { const a = x.actions.find(k => k.id === id); if (!a) throw new Error(`no action ${id}`); return a; };
const caseOf = (x: ApprovalData, id: string) => { const c = x.cases.find(k => k.id === id); if (!c) throw new Error(`no case ${id}`); return c; };
/** What is done, as a phrase: the thing, the money if there is some, the people if there are several. */
export const thing = (a: ApprovalAction, f: Facts) => [a.does, ...f.amount > 0 ? [`NT$${n(f.amount)}`] : [], ...f.people >= 2 ? [`${n(f.people)} 人`] : []].join('，');
/** The actions of a case that wait for a person, for a preset: only those that have a gate. */
export function askFor(x: ApprovalData, id: string, preset: AskPreset): string[] {
  return caseOf(x, id).steps.filter(s => {
    if (!actionOf(x, s.action).allow.length) return false;
    const { level } = riskOf(actionOf(x, s.action).undo, s);
    return preset === 'all' || preset === 'mid' && level !== 'low' || preset === 'high' && level === 'high';
  }).map(s => s.action);
}
export const settingsOf = (x: ApprovalData, id: string, { ask, ...rest }: ApprovalStart): ApprovalSettings => ({ ...rest, ask: askFor(x, id, ask) });

export function approvalRun(x: ApprovalData, id: string, set: ApprovalSettings): ApprovalRun {
  const c = caseOf(x, id), steps: StepRun[] = [], r = { questions: 0, blind: 0, waited: 0, seconds: 0, tokens: 0 }, redone: string[] = [], did: string[] = [], handed: string[] = [], harms: string[] = [], unreviewed: string[] = [];
  for (const a of set.ask) if (!actionOf(x, a).allow.length) throw new Error(`no gate before ${a}`);
  let end: ApprovalEnd = 'done', stoppedAt: string | undefined;
  for (const s of c.steps) {
    const a = actionOf(x, s.action), level = riskOf(a.undo, s).level, asked = set.ask.includes(s.action);
    r.seconds += a.seconds; r.tokens += a.tokens;
    const base: StepRun = { action: s.action, level, asked: false, careful: true, waited: 0, outcome: 'done', wrong: false, redone: false, unreviewed: false };
    const stop = (outcome: StepOutcome, more: Partial<StepRun>, to: ApprovalEnd) => { steps.push({ ...base, ...more, outcome }); end = to; stoppedAt = s.action; if (to === 'handed') handed.push(s.action); };
    if (set.over > 0 && s.amount > set.over) { stop('handed', { why: 'over' }, 'handed'); break; }
    let careful = true, reply: Decision = 'approve', waited = 0, again = false;
    if (asked) {
      r.questions++; careful = r.questions <= x.human.careful;
      const wait = s.wait === undefined ? Infinity : careful ? s.wait : x.human.blind;
      if (!set.save && Math.min(wait, set.timeout) > x.holds) { r.waited += x.holds; stop('lost', { asked, careful, waited: x.holds }, 'lost'); break; }
      if (wait > set.timeout) { r.waited += set.timeout; stop(set.onTimeout === 'cancel' ? 'timeout' : 'handed', { asked, careful, waited: set.timeout, why: 'late' }, set.onTimeout === 'cancel' ? 'timeout' : 'handed'); break; }
      waited = wait; r.waited += wait; if (!careful) r.blind++; reply = careful ? s.reply : 'approve';
      // A saved step starts again from its beginning when the answer comes: the model drafts it once more.
      if (set.save) { again = true; redone.push(s.action); r.seconds += a.seconds; r.tokens += a.tokens; }
    }
    if (reply === 'reject') { stop('rejected', { asked, careful, waited, redone: again }, 'rejected'); break; }
    const done: Facts = reply === 'edit' ? s.right! : { amount: s.amount, people: s.people }, wrong = s.right !== undefined && (s.right === null || !same(s.right, done)), bad = a.undo === 'never' && level !== 'low' && (!asked || !careful);
    steps.push({ ...base, asked, careful, waited, outcome: reply === 'edit' ? 'edited' : 'done', done, wrong, redone: again, unreviewed: bad });
    did.push(s.action); if (wrong) harms.push(s.action); if (bad) unreviewed.push(s.action);
  }
  return { steps, end, stoppedAt, ...r, seconds: r.seconds + r.waited, redone, did, harms, unreviewed, handed };
}

/** The settings of every combination of what a learner may switch, for finding out what a switch does. */
const around = (x: ApprovalExplorer): ApprovalStart[] => ASKS.flatMap(ask => [true, false].flatMap(save => (['cancel', 'escalate'] as const).map(onTimeout => ({ ask, save, onTimeout, timeout: x.start.timeout, over: x.start.over }))));
/** What is wrong with the data of a lesson: an action that cannot be taken back has to have a gate that can say no, and a person who is right says so. */
export function approvalDataProblems(x: ApprovalData): string[] {
  const problems: string[] = [], fail = (what: string) => { if (!problems.includes(what)) problems.push(what); }, dup = (list: readonly { id: string }[]) => new Set(list.map(k => k.id)).size !== list.length;
  if (dup(x.actions) || dup(x.cases)) fail('two things have the same id'); if (![x.request, ...x.actions.flatMap(a => [a.label, a.does]), ...x.cases.map(c => c.label)].every(t => t.trim())) fail('a text is empty');
  if (!x.actions.length || !x.cases.length) fail('there is nothing to do');
  const numbers = [x.human.careful, x.human.blind, x.holds, ...x.timeouts, ...x.overs, ...x.actions.flatMap(a => [a.seconds, a.tokens]), ...x.cases.flatMap(c => c.steps.flatMap(s => [s.amount, s.people, ...s.wait === undefined ? [] : [s.wait], ...s.right ? [s.right.amount, s.right.people] : []]))];
  if (!numbers.every(whole) || x.human.careful < 1 || x.holds < 1 || x.timeouts.some(t => t < 1) || x.overs.some(t => t < 1) || x.actions.some(a => a.seconds < 1)) fail('amounts, seconds and tokens are whole numbers, and every step takes time');
  for (const a of x.actions) if (a.undo === 'never' && !a.allow.includes('reject')) fail(`action ${a.id} cannot be taken back, and has no gate that can say no`);
  for (const c of x.cases) {
    const ids = c.steps.map(s => s.action); for (const id of ids) if (!x.actions.some(a => a.id === id)) fail(`no action ${id}`); if (!c.steps.length) fail(`case ${c.id} has no step`);
    for (const id of new Set(ids)) if (ids.filter(k => k === id).length > 1) fail(`case ${c.id}: ${id} twice`);
  }
  if (problems.length) return problems;
  for (const c of x.cases) for (const s of c.steps) {
    const a = actionOf(x, s.action), at = `case ${c.id}: ${s.action}`, wrong = s.right === null || s.right !== undefined && !same(s.right, s);
    if (a.allow.length ? !a.allow.includes(s.reply) : s.reply !== 'approve') fail(a.allow.length ? `${at}: the gate does not offer ${s.reply}` : `${at} has no gate and cannot be ${s.reply === 'edit' ? 'edited' : 'rejected'}`);
    if (wrong && s.reply === 'approve') fail(`${at} is wrong, and the person approves it`); else if (s.right === null && s.reply !== 'reject') fail(`${at} is not to be done, and the person does not reject it`);
    else if (s.right && wrong && s.reply !== 'edit') fail(`${at} is wrong, and the person rejects it`); else if (s.reply === 'edit' && s.right === undefined) fail(`${at} is edited, and nothing says what it should be`);
    else if (s.reply === 'edit' && s.right && !wrong) fail(`${at} is edited, and nothing was wrong`); else if (s.reply === 'reject' && s.right !== null) fail(`${at} is rejected, and it was right`);
  }
  if (problems.length) return problems;
  return problems;
}
export function approvalProblems(x: ApprovalExplorer): string[] {
  const problems = approvalDataProblems(x), { switches, start } = x, on = (s: ApprovalSwitch) => switches.includes(s);
  if (new Set(switches).size !== switches.length) problems.push('a switch is offered twice'); if (!x.cases.some(c => c.id === x.case)) problems.push(`no case ${x.case}`);
  if (!ASKS.includes(start.ask)) problems.push(`ask ${start.ask} is not offered`); if (!x.timeouts.includes(start.timeout)) problems.push(`timeout ${start.timeout} is not offered`); if (start.over !== 0 && !x.overs.includes(start.over)) problems.push(`over ${start.over} is not offered`);
  if (problems.length) return problems;
  if (on('ask')) {
    // What a learner is to see: asking about everything wears the person out, and asking about nothing lets a mistake through.
    const runs = (ask: (c: ApprovalCase) => string[]) => x.cases.map(c => approvalRun(x, c.id, { save: true, timeout: Infinity, onTimeout: 'cancel', over: 0, ask: ask(c) }));
    if (!runs(c => askFor(x, c.id, 'all')).some(r => r.blind > 0 && r.harms.length > 0)) problems.push('asking about everything is never too much: no case has a mistake that goes unread'); if (!runs(() => []).some(r => r.harms.length > 0)) problems.push('nothing goes wrong when nobody is asked');
  }
  if (on('over') && !x.overs.length) problems.push('the switch over needs overs'); if (on('timeout') && x.timeouts.length < 2) problems.push('the switch timeout needs two timeouts'); if (problems.length) return problems;
  /** How a run ends is what a switch is for; its numbers change with almost anything. */
  const shown = (id: string, s: ApprovalStart) => { const r = approvalRun(x, id, settingsOf(x, id, s)); return JSON.stringify([r.end, r.stoppedAt, r.did]); };
  const differs = (patch: (s: ApprovalStart) => Partial<ApprovalStart>[]) => around(x).some(s => x.cases.some(c => { const [a, ...rest] = patch(s); return rest.some(b => shown(c.id, { ...s, ...a }) !== shown(c.id, { ...s, ...b })); }));
  if (on('ask') && !differs(s => ASKS.map(ask => ({ ...s, ask })))) problems.push('the switch ask changes nothing'); if (on('save') && !differs(() => [{ save: false }, { save: true }])) problems.push('the switch save changes nothing');
  if (on('timeout') && !differs(() => x.timeouts.map(timeout => ({ timeout })))) problems.push('the switch timeout changes nothing'); if (on('over') && !differs(() => [{ over: 0 }, ...x.overs.map(over => ({ over }))])) problems.push('the switch over changes nothing');
  return problems;
}

/** What an exercise may ask of an approval explorer; `settings`: what is changed from its start. */
interface OfApproval { explorer: string; case: string; settings?: Partial<ApprovalStart> }
export type ApprovalQuery =
  | ({ of: 'approval-questions' | 'approval-blind' | 'approval-waited' | 'approval-seconds' | 'approval-tokens' | 'approval-redone' | 'approval-did' | 'approval-harms' | 'approval-unreviewed' | 'approval-handed' | 'approval-end' | 'approval-stop' } & OfApproval)
  /** How risky an action of the case is, and what became of it. */
  | ({ of: 'approval-level' | 'approval-outcome'; action: string } & OfApproval);
export function approvalValue(q: ApprovalQuery, x: ApprovalExplorer): string | number {
  const start = { ...x.start, ...q.settings };
  if (q.settings?.timeout !== undefined && !x.timeouts.includes(q.settings.timeout)) throw new Error(`timeout ${q.settings.timeout} is not offered by ${q.explorer}`); if (q.settings?.over && !x.overs.includes(q.settings.over)) throw new Error(`over ${q.settings.over} is not offered by ${q.explorer}`);
  const run = approvalRun(x, q.case, settingsOf(x, q.case, start));
  if (q.of === 'approval-end') return END_WORDS[run.end]; if (q.of === 'approval-stop') return run.stoppedAt ? actionOf(x, run.stoppedAt).label : '沒有停';
  if (q.of === 'approval-level' || q.of === 'approval-outcome') {
    const step = run.steps.find(s => s.action === q.action); if (!step) throw new Error(`${q.case} does not come to ${q.action}`);
    return q.of === 'approval-level' ? LEVEL_WORDS[step.level] : OUTCOME_WORDS[step.outcome];
  }
  if (q.of === 'approval-did') return run.did.length; if (q.of === 'approval-harms') return run.harms.length; if (q.of === 'approval-unreviewed') return run.unreviewed.length; if (q.of === 'approval-redone') return run.redone.length; if (q.of === 'approval-handed') return run.handed.length;
  return run[q.of.slice(9) as 'questions' | 'blind' | 'waited' | 'seconds' | 'tokens'];
}

/** A design: which actions wait (`ask`), or how the waiting goes (`wait`); the rest is fixed. Every case has to end as it should, with nothing wrong, nothing unread, and not too many questions or seconds. */
export interface ApprovalDesign { data: ApprovalData; set: 'ask' | 'wait'; fixed: ApprovalStart; cases: readonly { id: string; ends: readonly ApprovalEnd[] }[]; questions: number; seconds: number }
const YES_NO = (yes: string, no: string) => [{ value: 'yes', label: yes }, { value: 'no', label: no }];
export function approvalFields(t: ApprovalDesign): { id: string; label: string; options: { value: string; label: string }[] }[] {
  if (t.set === 'wait') return [{ id: 'save', label: '等人的時候', options: YES_NO('把工作存下來', '不存') }, { id: 'timeout', label: '最多等多久', options: t.data.timeouts.map(v => ({ value: String(v), label: `${n(v)} 秒` })) },
    { id: 'onTimeout', label: '到了時間還沒有人回覆', options: [{ value: 'cancel', label: '取消這一步' }, { value: 'escalate', label: '交給人處理' }] }, { id: 'over', label: '金額超過多少，Agent 不做也不問，直接交給人', options: [{ value: '0', label: '不設限制' }, ...t.data.overs.map(v => ({ value: String(v), label: `超過 NT$${n(v)}` }))] }];
  // A case that is not there is found out by the checks of the design; here it only has no fields.
  const ids = [...new Set(t.cases.flatMap(c => t.data.cases.find(k => k.id === c.id)?.steps.map(s => s.action) ?? []))].filter(id => t.data.actions.find(a => a.id === id)?.allow.length);
  return ids.map(id => ({ id: `ask.${id}`, label: `「${actionOf(t.data, id).label}」`, options: YES_NO('先問人', '不問') }));
}
export function approvalFaults(t: ApprovalDesign, said: (key: string) => string): string[] {
  const missing = approvalFields(t).filter(f => !said(f.id)); if (missing.length) return missing.map(f => `還沒有選${f.label}。`);
  return t.cases.flatMap(({ id, ends }) => {
    const c = caseOf(t.data, id), label = (a: string) => `「${actionOf(t.data, a).label}」`, at = `「${c.label}」`;
    const set: ApprovalSettings = t.set === 'ask' ? { ...t.fixed, ask: approvalFields(t).filter(f => said(f.id) === 'yes').map(f => f.id.slice(4)).filter(a => c.steps.some(s => s.action === a)) }
      : { ...settingsOf(t.data, id, t.fixed), save: said('save') === 'yes', timeout: Number(said('timeout')), onTimeout: said('onTimeout') as ApprovalSettings['onTimeout'], over: Number(said('over')) };
    const r = approvalRun(t.data, id, set);
    return [...r.harms.map(a => `${at}：${label(a)}做錯了，卻沒有人改。`), ...r.unreviewed.map(a => `${at}：${label(a)}做了就收不回，風險不小，卻沒有人真的看過。`),
      ...ends.includes(r.end) ? [] : [`${at}的結果是「${END_WORDS[r.end]}」，應該是「${ends.map(e => END_WORDS[e]).join('」或「')}」。`],
      ...r.questions > t.questions ? [`${at}問了人 ${r.questions} 次，超過 ${t.questions} 次。`] : [], ...r.seconds > t.seconds ? [`${at}一共要 ${n(r.seconds)} 秒，超過 ${n(t.seconds)} 秒。`] : []];
  });
}
/** What is wrong with a design: the data, and what it asks for. */
export function approvalDesignProblems(t: ApprovalDesign): string[] {
  const problems = approvalDataProblems(t.data); if (problems.length) return problems;
  for (const c of t.cases) { if (!t.data.cases.some(k => k.id === c.id)) problems.push(`no case ${c.id}`); if (!c.ends.length) problems.push(`case ${c.id} has no end that is right`); }
  if (!t.cases.length) problems.push('asks for no case'); if (!t.data.timeouts.includes(t.fixed.timeout)) problems.push(`timeout ${t.fixed.timeout} is not offered`);
  if (!whole(t.questions) || !whole(t.seconds)) problems.push('questions and seconds are whole numbers'); return problems;
}
