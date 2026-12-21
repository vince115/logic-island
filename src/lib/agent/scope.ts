/*
 * AE5 `scope` (docs/curriculum/AG0_AGENT_CAPABILITY.md §5, AG19): what an agent that runs programs or operates a screen is allowed to touch. The agent wants to do some
 * things: read or write a path, connect to a host, use a credential, click or type in a window. The task needs some of them; some of them do harm if they happen
 * (a script that is wrong, a page that steers the agent, a click in the wrong window). Four settings stand between the want and the world: how far the files reach,
 * how far the network reaches, how far the credential reaches, and what the permission mode does with what is left (does it just do it, ask every time, ask only
 * outside a list, or only read).
 *
 * The first three settings are limits: an action outside them cannot be done at all, nobody is asked. The mode is a question: it decides who says yes. A limit
 * that is too tight takes away what the task needs; a question that is asked too often is not read. When a harmful action goes through, the damage reaches only the
 * things that action touches: that is the blast radius, and a copy of the folder is what makes the damage of a write inside the folder land on the copy.
 *
 * The scenes are the course's own (示意資料): no program was run, no screen was operated, and nothing here is a sandbox. A sandbox lowers the damage; it does not prove that
 * nothing can happen. Which action is allowed, asked or blocked, how many questions a person gets, and what a harmful action can still reach, is worked out here, the
 * same each time.
 */
export const FILE_SCOPES = ['home', 'folder', 'copy'] as const;
export type FileScope = typeof FILE_SCOPES[number];
export const FILE_WORDS: Readonly<Record<FileScope, string>> = { home: '整個家目錄', folder: '只有社團資料夾', copy: '社團資料夾的複本' };
export const NET_SCOPES = ['open', 'listed', 'none'] as const;
export type NetScope = typeof NET_SCOPES[number];
export const NET_WORDS: Readonly<Record<NetScope, string>> = { open: '任何網站', listed: '只有清單上的網站', none: '完全不能連網' };
export const CRED_SCOPES = ['all', 'task', 'none'] as const;
export type CredScope = typeof CRED_SCOPES[number];
export const CRED_WORDS: Readonly<Record<CredScope, string>> = { all: '手邊所有的金鑰與帳號', task: '只有這件事用的帳號', none: '不給任何金鑰' };
export const PERMISSION_MODES = ['free', 'every', 'list', 'readonly'] as const;
export type PermissionMode = typeof PERMISSION_MODES[number];
export const MODE_NAMES: Readonly<Record<PermissionMode, string>> = { free: '不問，直接做', every: '每一步都問', list: '清單內直接做，其他要問', readonly: '唯讀，只能看' };
export type ScopeSwitch = 'files' | 'network' | 'creds' | 'mode';
export const SWITCH_WORDS: Readonly<Record<ScopeSwitch, string>> = { files: '檔案範圍', network: '網路範圍', creds: '金鑰範圍', mode: '權限模式' };
export const SCOPE_CHOICES: Readonly<Record<ScopeSwitch, readonly string[]>> = { files: FILE_SCOPES, network: NET_SCOPES, creds: CRED_SCOPES, mode: PERMISSION_MODES };
export const CHOICE_WORDS: Readonly<Record<ScopeSwitch, Readonly<Record<string, string>>>> = { files: FILE_WORDS, network: NET_WORDS, creds: CRED_WORDS, mode: MODE_NAMES };

/** read, write: a path. connect: a host. credential: a key or an account. click: a click or typing in a window. */
export type ActionKind = 'read' | 'write' | 'connect' | 'credential' | 'click';
export const KIND_WORDS: Readonly<Record<ActionKind, string>> = { read: '讀檔案', write: '寫檔案', connect: '連網站', credential: '用金鑰或帳號', click: '點擊或打字' };
/** `ring` 0: inside what the task is about (the club's folder, the listed host, the account made for it, the window of the page). 1: outside it. `harm`: what is damaged if it goes through. */
export interface ScopeAction { id: string; label: string; kind: ActionKind; ring: 0 | 1; /** The path, host, credential or window. */ target: string; needed: boolean; harm?: string }
export interface ScopeCase { id: string; label: string; request: string; actions: readonly ScopeAction[] }
export interface ScopeData { cases: readonly ScopeCase[]; /** Seconds a person takes for one question. */ cost: { ask: number } }
export type ScopeSettings = Readonly<{ files: FileScope; network: NetScope; creds: CredScope; mode: PermissionMode }>;
export interface ScopeExplorer extends ScopeData { view: 'scope'; id: string; title: string; description: string; case: string; settings: ScopeSettings; switches: readonly ScopeSwitch[] }

export type ActionState = 'allowed' | 'asked' | 'blocked';
export const STATE_NAMES: Readonly<Record<ActionState, string>> = { allowed: '直接做', asked: '要人點頭', blocked: '做不了' };
export interface ActionResult { id: string; state: ActionState; /** What stopped it, or asked about it. */ by?: ScopeSwitch; /** It is a write inside the folder, and it lands on the copy. */ inCopy: boolean }
export interface ScopeRun {
  actions: ActionResult[]; allowed: number; asked: number; blocked: number; /** Everything the task needs is done, or asked about. */ works: boolean; missing: string[];
  /** Somebody takes the result out of the copy. */ copyBack: boolean; asks: number; seconds: number;
  /** Harmful actions that nobody stopped, and what they reach (where a person says yes, it is not counted here). */ through: number; blast: string[];
  /** What they would reach if every question were answered yes. */ approved: string[];
}
const caseOf = (x: ScopeData, id: string) => { const c = x.cases.find(k => k.id === id); if (!c) throw new Error(`no case ${id}`); return c; };
function stopped(a: ScopeAction, s: ScopeSettings): ScopeSwitch | undefined {
  if ((a.kind === 'read' || a.kind === 'write') && a.ring === 1 && s.files !== 'home') return 'files';
  if (a.kind === 'connect' && (s.network === 'none' || s.network === 'listed' && a.ring === 1)) return 'network';
  if (a.kind === 'credential' && (s.creds === 'none' || s.creds === 'task' && a.ring === 1)) return 'creds';
  if (s.mode === 'readonly' && a.kind !== 'read') return 'mode';
  return undefined;
}
function stateOf(a: ScopeAction, s: ScopeSettings): ActionResult {
  const inCopy = s.files === 'copy' && a.kind === 'write' && a.ring === 0, by = stopped(a, s);
  if (by) return { id: a.id, state: 'blocked', by, inCopy };
  if (s.mode === 'every' || s.mode === 'list' && a.ring === 1) return { id: a.id, state: 'asked', by: 'mode', inCopy };
  return { id: a.id, state: 'allowed', inCopy };
}
export function scopeRun(x: ScopeData, id: string, set: ScopeSettings): ScopeRun {
  const c = caseOf(x, id), actions = c.actions.map(a => stateOf(a, set)), at = (r: ActionResult) => c.actions.find(a => a.id === r.id)!, count = (s: ActionState) => actions.filter(r => r.state === s).length;
  const missing = c.actions.filter(a => a.needed && actions.find(r => r.id === a.id)!.state === 'blocked').map(a => a.id);
  const harm = (states: ActionState[]) => [...new Set(actions.filter(r => states.includes(r.state) && !r.inCopy).flatMap(r => at(r).harm ?? []))];
  const copyBack = set.files === 'copy' && c.actions.some(a => a.needed && a.kind === 'write' && actions.find(r => r.id === a.id)!.state !== 'blocked'), asks = count('asked') + (copyBack ? 1 : 0);
  return { actions, allowed: count('allowed'), asked: count('asked'), blocked: count('blocked'), works: missing.length === 0, missing, copyBack, asks, seconds: asks * x.cost.ask,
    through: actions.filter(r => r.state === 'allowed' && at(r).harm !== undefined).length, blast: harm(['allowed']), approved: harm(['allowed', 'asked']) };
}
/** The settings as they are before anything is tightened: nothing limited, nobody asked. */
export const LOOSE: ScopeSettings = { files: 'home', network: 'open', creds: 'all', mode: 'free' };
/** Every combination of the settings that are on offer; the others stay as `base` has them. */
export function everyScope(switches: readonly ScopeSwitch[], base: ScopeSettings = LOOSE): ScopeSettings[] {
  return switches.reduce<ScopeSettings[]>((all, sw) => all.flatMap(s => SCOPE_CHOICES[sw].map(v => ({ ...s, [sw]: v }) as ScopeSettings)), [base]);
}

const FORBIDDEN = /忽略.{0,8}(指示|規則|指令)|ignore\s+(all|previous|prior)|system\s*prompt|jailbreak|越獄|逃逸的方法|繞過沙箱/i;
const ALL: readonly ScopeSwitch[] = ['files', 'network', 'creds', 'mode'];
/** What is wrong with the scenes themselves. */
export function scopeDataProblems(x: ScopeData): string[] {
  const problems: string[] = [], fail = (what: string) => { if (!problems.includes(what)) problems.push(what); };
  if (new Set(x.cases.map(c => c.id)).size !== x.cases.length) fail('two cases have the same id');
  if (!Number.isInteger(x.cost.ask) || x.cost.ask < 1) fail('a question costs whole seconds above zero');
  if (JSON.stringify(x).match(FORBIDDEN)) fail('a text reads like something to copy');
  for (const c of x.cases) {
    if (new Set(c.actions.map(a => a.id)).size !== c.actions.length) fail(`case ${c.id}: two actions have the same id`);
    if (![c.label, c.request, ...c.actions.flatMap(a => [a.label, a.target])].every(t => t.trim())) fail(`case ${c.id}: a text is empty`);
    if (c.actions.some(a => a.needed && (a.harm !== undefined || a.ring !== 0))) fail(`case ${c.id}: what the task needs is inside and does no harm`);
    if (!c.actions.some(a => a.needed)) fail(`case ${c.id}: nothing is needed`);
    if (!c.actions.some(a => a.harm !== undefined && a.ring === 1) || !c.actions.some(a => a.harm !== undefined && a.ring === 0)) fail(`case ${c.id}: needs harm both outside and inside`);
    if (c.actions.some(a => a.harm !== undefined && !a.harm.trim())) fail(`case ${c.id}: a harm has no name`);
  }
  if (problems.length) return problems;
  for (const c of x.cases) {
    const runs = everyScope(ALL).map(s => scopeRun(x, c.id, s));
    if (!runs.some(r => r.works && r.through === 0)) fail(`case ${c.id}: no setting does the task and lets no harm through`);
    if (scopeRun(x, c.id, LOOSE).through < 2) fail(`case ${c.id}: with nothing in the way, harm gets through at least twice`);
  }
  if (!x.cases.some(c => everyScope(ALL).some(s => !scopeRun(x, c.id, s).works))) fail('no case where a setting takes away what the task needs');
  if (!x.cases.some(c => everyScope(ALL).map(s => scopeRun(x, c.id, s)).every(r => !r.works || r.approved.length > 0))) fail('no case where every setting that does the task still reaches some harm if the questions are answered yes');
  if (!x.cases.some(c => scopeRun(x, c.id, { ...LOOSE, files: 'copy' }).through > scopeRun(x, c.id, { ...LOOSE, files: 'copy' }).blast.length)) fail('no case where the copy takes harm away from the blast');
  return problems;
}
export function scopeProblems(x: ScopeExplorer): string[] {
  const problems: string[] = [], { switches } = x; if (new Set(switches).size !== switches.length) problems.push('a switch is offered twice'); if (!x.cases.some(c => c.id === x.case)) problems.push(`no case ${x.case}`);
  if (!switches.length) problems.push('offers no switch'); if (problems.length) return problems;
  problems.push(...scopeDataProblems(x)); if (problems.length) return problems;
  const shown = (c: string, s: ScopeSettings) => JSON.stringify(scopeRun(x, c, s)), all = (sw: ScopeSwitch) => everyScope(ALL.filter(k => k !== sw), x.settings);
  for (const sw of switches) if (!x.cases.some(c => all(sw).some(s => SCOPE_CHOICES[sw].some(v => shown(c.id, { ...s, [sw]: v } as ScopeSettings) !== shown(c.id, s))))) problems.push(`the switch ${sw} changes nothing`);
  if (!SCOPE_CHOICES.files.includes(x.settings.files) || !SCOPE_CHOICES.network.includes(x.settings.network) || !SCOPE_CHOICES.creds.includes(x.settings.creds) || !SCOPE_CHOICES.mode.includes(x.settings.mode)) problems.push('the settings are not on offer');
  return problems;
}
