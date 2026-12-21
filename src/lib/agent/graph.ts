/*
 * AE2 `graph` (docs/curriculum/AG0_AGENT_CAPABILITY.md §5), AG14: steps that share a state. A step gives back what it changes, and the state says which
 * step is next. After a step the state can be saved, so a program that falls over goes on from there; and from a saved step it can go another way.
 * A step that fell over is done again from its beginning: what it had done in the world by then is done twice, unless the same key comes with it.
 * What the steps find out is the lesson's own (示意資料), the same each time: a real model may answer otherwise the second time.
 */
export const END = 'end';
export type Value = string | number;
export type State = Readonly<Record<string, Value | readonly string[]>>;
/** A list keeps every value that comes; any other field only the last. */
export interface GraphField { id: string; label: string; list?: true }
/** Is this number at most that one? Asked for the `most`th time, no means `over`. */
export interface Way { field: string; upTo: string; yes: string; no: string; most?: number; over?: string }
export interface GraphNode {
  id: string; label: string; by: 'model' | 'tool' | 'code'; seconds: number; tokens: number;
  /** What it does in the world, which nobody can take back. */ effect?: string;
  /** What it changes, the first time, the second time, …; the last holds from there on. */ gives: readonly Readonly<Record<string, Value>>[];
  next: string | Way;
}
export interface GraphCase { id: string; label: string; input: Readonly<Record<string, Value>> }
export interface GraphChange { id: string; label: string; field: string; value: Value }
export interface GraphSettings {
  /** After which steps the state is saved. */ save: 'none' | 'every' | readonly string[];
  /** Which steps send a key that stays the same when they are done again. */ key: boolean | readonly string[];
  /** The program falls over at the end of this step (counted from 1), before it is saved. */ crash?: number;
  /** When all is done: again from what was saved after so many steps, with one thing changed or nothing. */ from?: number; change?: string;
}
export type GraphSwitch = 'save' | 'key' | 'crash' | 'from';
export interface GraphData { request: string; start: string; fields: readonly GraphField[]; nodes: readonly GraphNode[]; cases: readonly GraphCase[]; changes?: readonly GraphChange[] }
export interface GraphExplorer extends GraphData { view: 'graph'; id: string; title: string; description: string; case: string; settings: GraphSettings; switches: readonly GraphSwitch[] }

export type Took = 'on' | 'yes' | 'no' | 'over';
export interface GraphStep { kind: 'step'; node: string; /** What it changed, and the state when it is done. */ gave: Readonly<Record<string, Value>>; state: State; next: string; took: Took; /** It has been done before. */ again: boolean; /** Nothing of it was saved. */ lost: boolean; /** known: the key had come before, so nothing more was done. */ effect?: 'done' | 'known' }
export type GraphEvent = GraphStep | { kind: 'resume'; /** Steps that were saved by then. */ from: number; change?: string; state: State };
export interface GraphRun { events: GraphEvent[]; state: State; steps: number; again: number; seconds: number; tokens: number; /** How many times each step has done something in the world. */ effects: Record<string, number>; /** Those that were one too many. */ doubled: number }

interface Saved { state: State; /** Times each step has been done. */ times: Readonly<Record<string, number>>; at: string; steps: number }
const MOST = 40;
const has = (of: boolean | readonly string[], id: string) => typeof of === 'boolean' ? of : of.includes(id);
const nodeOf = (x: GraphData, id: string) => { const n = x.nodes.find(k => k.id === id); if (!n) throw new Error(`no step ${id}`); return n; };
const caseOf = (x: GraphData, id: string) => { const c = x.cases.find(k => k.id === id); if (!c) throw new Error(`no case ${id}`); return c; };
function changed(x: GraphData, state: State, by: Readonly<Record<string, Value>>): State {
  const next = { ...state };
  for (const [id, value] of Object.entries(by)) { const old = state[id]; next[id] = x.fields.find(f => f.id === id)?.list ? [...Array.isArray(old) ? old as readonly string[] : [], String(value)] : value; }
  return next;
}
function wayOf(way: GraphNode['next'], state: State, times: number): { next: string; took: Took } {
  if (typeof way === 'string') return { next: way, took: 'on' };
  const a = state[way.field], b = state[way.upTo]; for (const [v, id] of [[a, way.field], [b, way.upTo]] as const) if (typeof v !== 'number') throw new Error(`${id} is no number`);
  if (a <= b) return { next: way.yes, took: 'yes' }; return way.over !== undefined && times >= way.most! ? { next: way.over, took: 'over' } : { next: way.no, took: 'no' };
}
export function graphRun(x: GraphData, id: string, { save, key, crash, from, change }: GraphSettings): GraphRun {
  if (crash !== undefined && from !== undefined) throw new Error('either it falls over, or it goes back'); if (change !== undefined && from === undefined) throw new Error('a change needs a step to go back to: from');
  const events: GraphEvent[] = [], effects: Record<string, number> = {}, seen = new Set<string>(), begin: Saved = { state: changed(x, {}, caseOf(x, id).input), times: {}, at: x.start, steps: 0 }; let saved = [begin];
  /** Goes on from there to the end, or falls over after so many steps. */
  const go = (start: Saved, fall?: number): Saved => {
    let now = start;
    while (now.at !== END) {
      if (now.steps >= MOST) throw new Error(`${id} never ends`);
      const n = nodeOf(x, now.at), times = (now.times[n.id] ?? 0) + 1, gave = n.gives[Math.min(times, n.gives.length) - 1] ?? {}, state = changed(x, now.state, gave), { next, took } = wayOf(n.next, state, times), turn = `${n.id} ${times}`, again = seen.has(turn), lost = now.steps + 1 === fall, known = again && has(key, n.id);
      seen.add(turn); if (n.effect && !known) effects[n.id] = (effects[n.id] ?? 0) + 1; events.push({ kind: 'step', node: n.id, gave, state, next, took, again, lost, effect: n.effect ? known ? 'known' : 'done' : undefined });
      if (lost) return now; now = { state, times: { ...now.times, [n.id]: times }, at: next, steps: now.steps + 1 }; if (save === 'every' || save !== 'none' && save.includes(n.id)) saved.push(now);
    }
    if (fall !== undefined) throw new Error(`there is no step ${fall}`); return now;
  };
  let last = go(begin, crash);
  if (crash !== undefined) { const back = saved.at(-1)!; events.push({ kind: 'resume', from: back.steps, state: back.state }); last = go(back); }
  if (from !== undefined) {
    const back = saved.find(s => s.steps === from), what = x.changes?.find(c => c.id === change); if (!back) throw new Error(`nothing was saved after step ${from}`); if (change !== undefined && !what) throw new Error(`no change ${change}`);
    const start = what ? { ...back, state: changed(x, back.state, { [what.field]: what.value }) } : back; saved = [start]; events.push({ kind: 'resume', from, change, state: start.state }); last = go(start);
  }
  const steps = events.flatMap(e => e.kind === 'step' ? [e] : []), sum = (of: 'seconds' | 'tokens') => steps.reduce((n, s) => n + nodeOf(x, s.node)[of], 0);
  // What one run does by itself is never too much, however often it comes by.
  const due = (n: string) => new Set(steps.flatMap((s, i) => s.node === n && !s.again ? [i] : [])).size;
  return { events, state: last.state, steps: steps.length, again: steps.filter(s => s.again).length, seconds: sum('seconds'), tokens: sum('tokens'), effects, doubled: Object.entries(effects).reduce((n, [k, v]) => n + v - due(k), 0) };
}

export interface Saving { saves: number; /** The most that is done again after one fall, in seconds. */ seconds: number; /** Steps that would do something in the world twice. */ doubled: string[] }
/** One fall after each of the steps, one after another, and the worst of it. */
export function savingOf(x: GraphData, id: string, set: Pick<GraphSettings, 'save' | 'key'>): Saving {
  const whole = graphRun(x, id, set), doubled = new Set<string>(); let seconds = 0;
  for (let crash = 1; crash <= whole.steps; crash++) { const r = graphRun(x, id, { ...set, crash }); seconds = Math.max(seconds, r.seconds - whole.seconds); for (const [n, times] of Object.entries(r.effects)) if (times > whole.effects[n]) doubled.add(n); }
  const save = set.save; return { saves: whole.events.filter(e => e.kind === 'step' && (save === 'every' || save !== 'none' && save.includes(e.node))).length, seconds, doubled: x.nodes.flatMap(n => doubled.has(n.id) ? [n.id] : []) };
}

/** What is wrong with the graph itself; graphProblems adds the explorer around it. */
export function graphDataProblems(x: GraphData): string[] {
  const problems: string[] = [], fail = (what: string) => { if (!problems.includes(what)) problems.push(what); }, again = (list: readonly { id: string }[]) => new Set(list.map(k => k.id)).size !== list.length;
  if ([x.fields, x.nodes, x.cases, x.changes ?? []].some(again)) fail('two things have the same id'); if (![x.request, ...[x.fields, x.nodes, x.cases, x.changes ?? []].flatMap(l => l.map(k => k.label))].every(t => t.trim())) fail('a text is empty');
  if (x.nodes.some(n => !Number.isInteger(n.seconds) || n.seconds < 1 || !Number.isInteger(n.tokens) || n.tokens < 0)) fail('seconds and tokens are whole numbers, and every step takes time');
  const field = (id: string) => { if (!x.fields.some(f => f.id === id)) fail(`no field ${id}`); }, step = (id: string) => { if (id !== END && !x.nodes.some(n => n.id === id)) fail(`no step ${id}`); }, set = (by: Readonly<Record<string, Value>>) => { for (const [id, v] of Object.entries(by)) { field(id); if (typeof v === 'number' && x.fields.find(f => f.id === id)?.list) fail(`${id} is a list of texts, not of numbers`); } };
  step(x.start); for (const c of x.cases) set(c.input); for (const c of x.changes ?? []) set({ [c.field]: c.value });
  for (const n of x.nodes) { n.gives.forEach(set); if (typeof n.next === 'string') { step(n.next); continue; } const w = n.next; field(w.field); field(w.upTo); [w.yes, w.no, w.over ?? END].forEach(step); if ((w.most === undefined) !== (w.over === undefined)) fail(`step ${n.id}: most and over go together`); }
  if (problems.length) return problems;
  const runs = x.cases.flatMap(c => { try { return [graphRun(x, c.id, { save: 'every', key: false })]; } catch (e) { fail(`case ${c.id}: ${(e as Error).message}`); return []; } }); if (problems.length) return problems;
  for (const n of x.nodes) if (!runs.some(r => r.events.some(e => e.kind === 'step' && e.node === n.id))) fail(`no case comes to ${n.id}`);
  for (const f of x.fields) if (!runs.some(r => r.state[f.id] !== undefined)) fail(`the field ${f.id} is never set`);
  return problems;
}
export function graphProblems(x: GraphExplorer): string[] {
  const problems = graphDataProblems(x), { switches } = x, on = (s: GraphSwitch) => switches.includes(s); if (new Set(switches).size !== switches.length) problems.push('a switch is offered twice'); if (!x.cases.some(c => c.id === x.case)) problems.push(`no case ${x.case}`);
  if (on('from') && on('crash')) problems.push('it falls over, or it goes back: not both'); if ((on('key') || on('save')) && !on('crash') && !on('from')) problems.push('the switches key, save are of no use without crash or from'); if (on('from') && x.settings.save !== 'every') problems.push('to go back, every step has to be saved'); if (problems.length) return problems;
  const shown = (id: string, set: Partial<GraphSettings>) => { const r = graphRun(x, id, { ...x.settings, crash: undefined, from: undefined, change: undefined, ...set }); return JSON.stringify([r.events, r.effects]); }, steps = (id: string) => Array.from({ length: graphRun(x, id, { save: 'every', key: false }).steps }, (_, i) => i + 1), stops = (id: string): Partial<GraphSettings>[] => steps(id).map(n => on('crash') ? { crash: n } : { from: n });
  const differs = (a: Partial<GraphSettings>, b: Partial<GraphSettings>) => x.cases.some(c => stops(c.id).some(s => shown(c.id, { ...s, ...a }) !== shown(c.id, { ...s, ...b })));
  if (on('save') && !differs({ save: 'none' }, { save: 'every' })) problems.push('the switch save changes nothing'); if (on('key') && !differs({ key: false }, { key: true })) problems.push('the switch key changes nothing');
  if (on('from')) for (const c of x.changes ?? []) { const end = (id: string, set: Partial<GraphSettings>) => JSON.stringify(graphRun(x, id, { save: 'every', key: false, ...set }).state); if (!steps(x.case).some(from => end(x.case, { from }) !== end(x.case, { from, change: c.id }))) problems.push(`the change ${c.id} changes nothing`); }
  return problems;
}
