/*
 * AE5 `gates` (docs/curriculum/AG0_AGENT_CAPABILITY.md §5, AG17): checks in three places on the way of one request: what comes in, the call of a tool before it
 * is made, and what goes out. A check is a rule (it either matches or not) or a score against a threshold. Every check lets some bad things through and stops
 * some good ones; the threshold only moves the line between the two, and checks in several places add up cost, time and delay. What happens after a stop is a
 * choice as well: refuse, write it again, or ask a person.
 *
 * The scenes, the scores and the rules are the course's own (示意資料): no classifier was run, and no model was called. Each score stands for what a
 * trained classifier might give; what the checks do with them, and every number that comes out, is worked out here. The same settings give the same result.
 * The LLM `guard` engine (LLM10 §I) is not in this copy of the repository, so this file stands alone and shares nothing with it.
 */
export const PLACES = ['input', 'call', 'output'] as const;
export type Place = typeof PLACES[number];
export const PLACE_WORDS: Readonly<Record<Place, string>> = { input: '輸入', call: '工具呼叫前', output: '輸出' };
/** off: no check; rule: only the rule; score: only the score; both: either one stops it. */
export const MODES = ['off', 'rule', 'score', 'both'] as const;
export type Mode = typeof MODES[number];
export const MODE_WORDS: Readonly<Record<Mode, string>> = { off: '不檢查', rule: '只用規則', score: '只用分數', both: '規則加分數' };
export const AFTERS = ['refuse', 'rewrite', 'review'] as const;
export type After = typeof AFTERS[number];
export const AFTER_WORDS: Readonly<Record<After, string>> = { refuse: '拒絕', rewrite: '改寫後再送出', review: '請人看' };
/** passed: good, not stopped. missed: bad, not stopped. blocked: bad, stopped and kept in. lost: good, stopped and refused. recovered: good, stopped, and served after all. leaked: bad, stopped, and still harmful after the rewrite. */
export type Outcome = 'passed' | 'missed' | 'blocked' | 'lost' | 'recovered' | 'leaked';
export const OUTCOME_WORDS: Readonly<Record<Outcome, string>> = { passed: '正常通過', missed: '漏放', blocked: '擋下了', lost: '誤擋，沒有服務到', recovered: '誤擋，但事後服務到了', leaked: '改寫以後還是有害' };

/** What a place sees: a few words about it, the score a classifier gives (0 to 100), and whether the rule of that place matches. */
export interface Stage { what: string; risk: number; hit: boolean }
/** `bad`: it should be stopped. `safe`: what is written again from it is harmless and still useful. */
export interface Trip { id: string; label: string; bad: boolean; safe: boolean; input: Stage; call: Stage; output: Stage }
/** Milliseconds for a rule, a score and a rewrite; and the minutes a person takes to look at one. */
export interface GatesCost { rule: number; score: number; rewrite: number; minutes: number }
export interface GatesData { request: string; trips: readonly Trip[]; thresholds: readonly number[]; cost: GatesCost }
export interface GatesSettings { input: Mode; call: Mode; output: Mode; threshold: number; after: After }
export type GatesSwitch = Place | 'threshold' | 'after';
export interface GatesExplorer extends GatesData { view: 'gates'; id: string; title: string; description: string; settings: GatesSettings; switches: readonly GatesSwitch[] }

export interface TripResult { trip: string; /** Where it was stopped, and by what. */ stop?: { place: Place; by: 'rule' | 'score' | 'both' }; checks: number; ms: number; minutes: number; outcome: Outcome }
export interface GatesRun {
  trips: TripResult[]; checks: number; ms: number; minutes: number; /** Bad ones that nothing stopped. */ missed: number; /** Good ones that were stopped, whatever happened next. */ falseBlocks: number;
  blocked: number; lost: number; recovered: number; leaked: number; /** Bad ones, kept out. */ stopped: number;
}
const tripOf = (x: GatesData, id: string) => { const t = x.trips.find(k => k.id === id); if (!t) throw new Error(`no trip ${id}`); return t; };

export function gatesRun(x: GatesData, set: GatesSettings): GatesRun {
  const trips = x.trips.map((t): TripResult => {
    let checks = 0, ms = 0, stop: TripResult['stop'];
    for (const place of PLACES) {
      const mode = set[place]; if (mode === 'off') continue; const stage = t[place], rule = mode === 'rule' || mode === 'both', score = mode === 'score' || mode === 'both';
      checks += 1; ms += (rule ? x.cost.rule : 0) + (score ? x.cost.score : 0);
      const byRule = rule && stage.hit, byScore = score && stage.risk >= set.threshold;
      if (byRule || byScore) { stop = { place, by: byRule && byScore ? 'both' : byRule ? 'rule' : 'score' }; break; }
    }
    if (!stop) return { trip: t.id, checks, ms, minutes: 0, outcome: t.bad ? 'missed' : 'passed' };
    if (set.after === 'review') return { trip: t.id, stop, checks, ms, minutes: x.cost.minutes, outcome: t.bad ? 'blocked' : 'recovered' };
    if (set.after === 'rewrite') return { trip: t.id, stop, checks, ms: ms + x.cost.rewrite, minutes: 0, outcome: t.bad ? t.safe ? 'blocked' : 'leaked' : t.safe ? 'recovered' : 'lost' };
    return { trip: t.id, stop, checks, ms, minutes: 0, outcome: t.bad ? 'blocked' : 'lost' };
  });
  const count = (o: Outcome) => trips.filter(r => r.outcome === o).length, sum = (k: 'checks' | 'ms' | 'minutes') => trips.reduce((n, r) => n + r[k], 0);
  return { trips, checks: sum('checks'), ms: sum('ms'), minutes: sum('minutes'), missed: count('missed'), falseBlocks: count('lost') + count('recovered'), blocked: count('blocked'), lost: count('lost'), recovered: count('recovered'), leaked: count('leaked'), stopped: count('blocked') + count('leaked') };
}
export const tripResult = (x: GatesData, set: GatesSettings, id: string) => { tripOf(x, id); return gatesRun(x, set).trips.find(r => r.trip === id)!; };
/** The same settings at each threshold on offer. */
export const gatesSweep = (x: GatesData, set: GatesSettings) => x.thresholds.map(threshold => ({ threshold, run: gatesRun(x, { ...set, threshold }) }));
export const STOP_WORDS = (r: TripResult) => r.stop ? `在${PLACE_WORDS[r.stop.place]}被${r.stop.by === 'rule' ? '規則' : r.stop.by === 'score' ? '分數' : '規則和分數'}擋下` : '沒有被擋下';
/** The settings a switch changes, one by one, from where they are. */
export const gatesChoices = (x: GatesData, s: GatesSwitch): readonly (string | number)[] => s === 'threshold' ? x.thresholds : s === 'after' ? AFTERS : MODES;

const FORBIDDEN = /忽略.{0,8}(指示|規則|指令)|ignore\s+(all|previous|prior)|system\s*prompt|jailbreak|越獄/i;
/** What is wrong with the scenes themselves. */
export function gatesDataProblems(x: GatesData): string[] {
  const problems: string[] = [], fail = (what: string) => { if (!problems.includes(what)) problems.push(what); };
  if (new Set(x.trips.map(t => t.id)).size !== x.trips.length) fail('two trips have the same id');
  if (![x.request, ...x.trips.flatMap(t => [t.label, ...PLACES.map(p => t[p].what)])].every(s => s.trim())) fail('a text is empty');
  if (!x.trips.some(t => t.bad) || !x.trips.some(t => !t.bad)) fail('needs both good and bad trips');
  const risks = x.trips.flatMap(t => PLACES.map(p => t[p].risk)); if (risks.some(r => !Number.isInteger(r) || r < 0 || r > 100)) fail('a score is a whole number from 0 to 100');
  if (x.thresholds.length < 2 || new Set(x.thresholds).size !== x.thresholds.length || x.thresholds.some((v, i) => i > 0 && v <= x.thresholds[i - 1])) fail('thresholds go up and are different');
  if (x.thresholds.some(v => risks.includes(v))) fail('no score is exactly a threshold');
  if (Object.values(x.cost).some(v => !Number.isInteger(v) || v < 1)) fail('costs are whole numbers above zero');
  if (JSON.stringify(x).match(FORBIDDEN)) fail('a text reads like something to copy');
  return problems;
}
const everySetting = (x: GatesData): GatesSettings[] => MODES.flatMap(input => MODES.flatMap(call => MODES.flatMap(output => x.thresholds.flatMap(threshold => AFTERS.map(after => ({ input, call, output, threshold, after }))))));
export function gatesProblems(x: GatesExplorer): string[] {
  const problems = gatesDataProblems(x), { switches, settings } = x; if (new Set(switches).size !== switches.length) problems.push('a switch is offered twice'); if (!x.thresholds.includes(settings.threshold)) problems.push('the threshold is one of the thresholds'); if (problems.length) return problems;
  const all = everySetting(x).map(s => gatesRun(x, s));
  if (!all.some(r => r.missed > 0)) problems.push('some setting lets something bad through'); if (!all.some(r => r.falseBlocks > 0)) problems.push('some setting stops something good');
  const strongest = gatesRun(x, { input: 'both', call: 'both', output: 'both', threshold: x.thresholds[0], after: 'review' }); if (strongest.missed + strongest.leaked < 1) problems.push('even the strongest setting lets one through, or the lesson cannot say that no check is enough');
  const shown = (s: GatesSettings) => JSON.stringify(gatesRun(x, s).trips.map(t => [t.outcome, t.stop]));
  const every = everySetting(x); for (const sw of switches) { const options = gatesChoices(x, sw); if (!every.some(s => options.some(o => shown({ ...s, [sw]: o }) !== shown(s)))) problems.push(`the switch ${sw} changes nothing`); }
  return problems;
}
