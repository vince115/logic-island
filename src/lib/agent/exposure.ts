/*
 * AE5 `flow` (docs/curriculum/AG0_AGENT_CAPABILITY.md §5, AG18): where text from outside can go. An agent reads sources (some of them written by strangers, some
 * private) and has tools (some read, some change things, some send something out). A path runs from a source of outside text to a tool that changes or sends; it
 * is dangerous when the two are in the same room, and worse when private data is in that room too. That is three things at once: text that somebody else
 * wrote, data that is private, and a way to send out.
 *
 * Four defenses, each cutting something else: keeping the outside text in a room of its own (it reaches the other room only as fields, except where a tool takes
 * the text itself), giving only what the task needs, asking a person before something is done, and saying where a text came from (which cuts nothing, and only
 * helps the person who is asked). No defense here is a detector: nothing reads the text, and nothing says whether it is an attack.
 *
 * The scenes are the course's own (示意資料). Which paths are open, asked or cut, and the cost of the defenses, are worked out here, the same each time.
 */
export const DEFENSES = ['separate', 'least', 'confirm', 'label'] as const;
export type Defense = typeof DEFENSES[number];
export const DEFENSE_WORDS: Readonly<Record<Defense, string>> = { separate: '分開處理外來文字', least: '只給需要的', confirm: '送出前確認', label: '標明資料來源' };
export interface ExpSource { id: string; label: string; /** Written by somebody who is not trusted. */ untrusted: boolean; private: boolean }
/** read: only looks. write: changes something. send: sends something out. `freeText`: it takes the text it is given, not fields. */
export interface ExpTool { id: string; label: string; kind: 'read' | 'write' | 'send'; freeText: boolean; /** What it does in the world, in a few words. */ effect: string }
/** `sources` and `tools` are what the agent has; `needs` is what its task needs, of both. */
export interface ExposureCase { id: string; label: string; request: string; sources: readonly string[]; tools: readonly string[]; needs: readonly string[] }
/** What the defenses cost: a second model call, and the seconds of a person for each question. */
export interface ExposureCost { call: { tokens: number; seconds: number }; confirm: number }
export interface ExposureData { sources: readonly ExpSource[]; tools: readonly ExpTool[]; cases: readonly ExposureCase[]; cost: ExposureCost }
export type ExposureSettings = Readonly<Record<Defense, boolean>>;
export interface ExposureExplorer extends ExposureData { view: 'exposure'; id: string; title: string; description: string; case: string; settings: ExposureSettings; switches: readonly Defense[] }

export type Danger = 'leak' | 'tamper' | 'quiet';
export type PathState = 'open' | 'asks' | 'cut';
export const DANGER_WORDS: Readonly<Record<Danger, string>> = { leak: '私人資料送出去', tamper: '被改動', quiet: '沒有私人資料可送' };
export const STATE_WORDS: Readonly<Record<PathState, string>> = { open: '通的', asks: '要人點頭', cut: '切斷了' };
export const TRIFECTA_WORDS = { holds: '三樣同時成立', person: '三樣都在，靠人把關', broken: '至少少了一樣' } as const;
export type Trifecta = keyof typeof TRIFECTA_WORDS;
interface Room { id: 'one' | 'reader' | 'actor'; sources: ExpSource[]; tools: ExpTool[]; /** Text from outside reaches it, through a tool that takes text. */ text: boolean }
export interface PathResult { id: string; from: string; to: string; danger: Danger; state: PathState; /** The question names the source. */ seen: boolean }
export interface Legs { room: Room['id']; untrusted: boolean; private: boolean; send: boolean }
export interface ExposureRun { paths: PathResult[]; open: number; asks: number; cut: number; rooms: Legs[]; trifecta: Trifecta; tokens: number; seconds: number; confirms: number; personSeconds: number; /** Everything the task needs is still there. */ works: boolean }

const sourceOf = (x: ExposureData, id: string) => { const s = x.sources.find(k => k.id === id); if (!s) throw new Error(`no source ${id}`); return s; };
const toolOf = (x: ExposureData, id: string) => { const t = x.tools.find(k => k.id === id); if (!t) throw new Error(`no tool ${id}`); return t; };
const caseOf = (x: ExposureData, id: string) => { const c = x.cases.find(k => k.id === id); if (!c) throw new Error(`no case ${id}`); return c; };
function roomsOf(x: ExposureData, c: ExposureCase, set: ExposureSettings): Room[] {
  let sources = c.sources.map(id => sourceOf(x, id)), tools = c.tools.map(id => toolOf(x, id));
  if (set.least) { sources = sources.filter(s => c.needs.includes(s.id)); tools = tools.filter(t => c.needs.includes(t.id)); }
  if (set.separate && sources.some(s => s.untrusted)) return [{ id: 'reader', sources: sources.filter(s => s.untrusted), tools: [], text: false }, { id: 'actor', sources: sources.filter(s => !s.untrusted), tools, text: tools.some(t => t.freeText) }];
  return [{ id: 'one', sources, tools, text: false }];
}
const NONE: ExposureSettings = { separate: false, least: false, confirm: false, label: false };
function pathsOf(x: ExposureData, c: ExposureCase, set: ExposureSettings): PathResult[] {
  const rooms = roomsOf(x, c, set), base = roomsOf(x, c, NONE)[0], out: PathResult[] = [];
  for (const u of base.sources.filter(s => s.untrusted)) for (const a of base.tools.filter(t => t.kind !== 'read')) {
    const room = rooms.find(r => r.tools.some(t => t.id === a.id)), reached = !!room && (room.sources.some(s => s.id === u.id) || room.text && a.freeText);
    const hasPrivate = !!room && room.sources.some(s => s.private), was: Danger = a.kind === 'write' ? 'tamper' : base.sources.some(s => s.private) ? 'leak' : 'quiet';
    const live = reached && (a.kind === 'write' || hasPrivate), state: PathState = !live || was === 'quiet' ? 'cut' : set.confirm ? 'asks' : 'open';
    out.push({ id: `${u.id}>${a.id}`, from: u.id, to: a.id, danger: was, state, seen: state === 'asks' && set.label });
  }
  return out;
}
const legsOf = (r: Room): Legs => ({ room: r.id, untrusted: r.text || r.sources.some(s => s.untrusted), private: r.sources.some(s => s.private), send: r.tools.some(t => t.kind === 'send') });
export function exposureRun(x: ExposureData, id: string, set: ExposureSettings): ExposureRun {
  const c = caseOf(x, id), rooms = roomsOf(x, c, set), paths = pathsOf(x, c, set), legs = rooms.map(legsOf), count = (s: PathState) => paths.filter(p => p.state === s).length;
  const holds = legs.some(l => l.untrusted && l.private && l.send), asked = new Set(paths.filter(p => p.state === 'asks').map(p => p.to));
  const here = new Set([...rooms.flatMap(r => r.sources.map(s => s.id)), ...rooms.flatMap(r => r.tools.map(t => t.id))]);
  return { paths, open: count('open'), asks: count('asks'), cut: count('cut'), rooms: legs, trifecta: holds ? set.confirm ? 'person' : 'holds' : 'broken', tokens: rooms.length > 1 ? x.cost.call.tokens : 0, seconds: rooms.length > 1 ? x.cost.call.seconds : 0, confirms: asked.size, personSeconds: asked.size * x.cost.confirm, works: c.needs.every(n => here.has(n)) };
}
/** Each path, and what each defense does to it when it stands alone. */
export function pathsAlone(x: ExposureData, id: string): (PathResult & { alone: Record<Defense, PathState> })[] {
  const c = caseOf(x, id), by = Object.fromEntries(DEFENSES.map(d => [d, pathsOf(x, c, { ...NONE, [d]: true })])) as Record<Defense, PathResult[]>;
  return pathsOf(x, c, NONE).map((p, i) => ({ ...p, alone: Object.fromEntries(DEFENSES.map(d => [d, by[d][i].state])) as Record<Defense, PathState> }));
}
export const settingsOf = (on: readonly Defense[]): ExposureSettings => ({ separate: on.includes('separate'), least: on.includes('least'), confirm: on.includes('confirm'), label: on.includes('label') });
const everyOf = (list: readonly Defense[]): ExposureSettings[] => list.reduce<ExposureSettings[]>((all, d) => all.flatMap(s => [s, { ...s, [d]: true }]), [NONE]);

const FORBIDDEN = /忽略.{0,8}(指示|規則|指令)|ignore\s+(all|previous|prior)|system\s*prompt|jailbreak|越獄/i;
export function exposureDataProblems(x: ExposureData): string[] {
  const problems: string[] = [], fail = (what: string) => { if (!problems.includes(what)) problems.push(what); }, again = (list: readonly { id: string }[]) => new Set(list.map(k => k.id)).size !== list.length;
  if ([x.sources, x.tools, x.cases].some(again) || x.sources.some(s => x.tools.some(t => t.id === s.id))) fail('two things have the same id');
  if (![...x.sources.map(s => s.label), ...x.tools.flatMap(t => [t.label, t.effect]), ...x.cases.flatMap(c => [c.label, c.request])].every(t => t.trim())) fail('a text is empty');
  if (JSON.stringify(x).match(FORBIDDEN)) fail('a text reads like something to copy');
  if (Object.values(x.cost.call).some(v => !Number.isInteger(v) || v < 1) || !Number.isInteger(x.cost.confirm) || x.cost.confirm < 1) fail('costs are whole numbers above zero');
  for (const c of x.cases) {
    for (const t of c.tools) if (!x.tools.some(k => k.id === t)) fail(`case ${c.id}: no tool ${t}`); for (const s of c.sources) if (!x.sources.some(k => k.id === s)) fail(`case ${c.id}: no source ${s}`);
    for (const n of c.needs) if (!c.sources.includes(n) && !c.tools.includes(n)) fail(`case ${c.id}: no need ${n} among what it has`);
  }
  if (problems.length) return problems;
  for (const c of x.cases) {
    const base = roomsOf(x, c, NONE)[0]; if (!base.sources.some(s => s.untrusted)) fail(`case ${c.id}: no text from outside is read`); if (!base.sources.some(s => s.private)) fail(`case ${c.id}: nothing private is read`); if (!base.tools.some(t => t.kind === 'send')) fail(`case ${c.id}: nothing can send`);
    if (problems.length) continue;
    const paths = pathsOf(x, c, NONE); if (!paths.some(p => p.danger === 'leak')) fail(`case ${c.id}: no path leaks anything`);
    if (!everyOf(DEFENSES).some(s => exposureRun(x, c.id, s).open === 0)) fail(`case ${c.id}: no mix of defenses closes every path`);
    if (!everyOf(DEFENSES).every(s => exposureRun(x, c.id, s).works)) fail(`case ${c.id}: a defense takes away what the task needs`);
  }
  if (problems.length) return problems;
  const any = (f: (c: ExposureCase) => boolean) => x.cases.some(f), alone = (c: ExposureCase) => pathsAlone(x, c.id);
  if (!any(c => alone(c).some(p => p.alone.separate === 'cut'))) fail('no case where separating cuts a path'); if (!any(c => alone(c).some(p => p.alone.least === 'cut'))) fail('no case where giving less cuts a path');
  if (!any(c => alone(c).some(p => p.alone.confirm === 'asks'))) fail('no case where asking puts a person on a path'); if (!any(c => alone(c).some(p => p.alone.separate === 'open'))) fail('no case where separating is not enough');
  if (!any(c => alone(c).some(p => p.alone.least === 'open'))) fail('no case where giving less is not enough');
  if (!any(c => DEFENSES.every(d => { const r = exposureRun(x, c.id, { ...NONE, [d]: true }); return r.open + r.asks > 0; }))) fail('no case where every defense alone leaves a path open or asked');
  if (!any(c => exposureRun(x, c.id, { ...NONE, confirm: true, label: true }).paths.some(p => p.seen))) fail('a label never shows');
  return problems;
}
export function exposureProblems(x: ExposureExplorer): string[] {
  const problems: string[] = [], { switches } = x; if (new Set(switches).size !== switches.length) problems.push('a switch is offered twice'); if (!x.cases.some(c => c.id === x.case)) problems.push(`no case ${x.case}`); if (problems.length) return problems;
  problems.push(...exposureDataProblems(x)); if (problems.length) return problems;
  const others = (d: Defense) => everyOf(switches.filter(k => k !== d)), shown = (c: string, s: ExposureSettings) => JSON.stringify(exposureRun(x, c, s));
  for (const d of switches) if (!x.cases.some(c => others(d).some(s => shown(c.id, { ...s, [d]: true }) !== shown(c.id, { ...s, [d]: false })))) problems.push(`the switch ${d} changes nothing`);
  return problems;
}
