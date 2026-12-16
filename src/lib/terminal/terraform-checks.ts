import { can, groupsOf, resolvePath, type FsState } from './fs';
import { isList, isMap, isUnknown, refsOf, same, type Value } from './hcl-eval';
import { HclFault, type Diag } from './hcl-lex';
import type { Attr } from './hcl-parse';
import type { Config } from './tf-config';
import { placedResources } from './tf-graph';
import { cleaned } from './tf-module';
import { isEmpty, type Action, type Plan } from './tf-plan';
import { resourcesOf } from './tf-network';
import { isoText } from './clock';
import { LOCAL, loadState, sameSettings, savedBackend, settingsOf, storeOf } from './tf-backend';
import { isStateAddress, keptAt, STATE_SERVER } from './tf-remote';
import { isBare, readState, type Reader } from './tf-state';
import { Stop, Workspace } from './tf-workspace';

/*
 * Engine stage E42 (docs/curriculum/CLD0_E42_TERRAFORM.md §6): the checks of a folder with .tf files.
 *   tf-plan      terraform plan with the learner's last files (and a .tfvars file) wants exactly these changes; none named:
 *                nothing is left to do. Values typed with -var or TF_VAR_ do not count: they are in no file. planned: what
 *                the plan would make of one resource (the values of an environment that nobody applies here);
 *   tf-resource  the state has (or has not) a resource, with these attributes;
 *   tf-config    an argument refers to something (directly or through a local value) instead of repeating its value.
 * E43 (docs/curriculum/CLD0_E43_STATE.md §6), from the tf-state profile on: resources of a module (module.web.egret_vm.main),
 * a module block's own arguments in tf-config (module.web), and
 *   tf-module    the folder calls this local module, and init has installed it;
 *   tf-backend   the folder keeps its state at this address of the state server, as its files say (a value typed in an
 *                environment variable is in no file), and has none of its own left. locking: it locks the state while it works;
 *   tf-lock      whether the state at an address is locked.
 * These checks see the server without a password, and a lock does not stop them.
 */
type Wanted = string | number | boolean | Readonly<Record<string, string>>;
type Attributes = Readonly<Record<string, Wanted>>;
export type TerraformCheck =
  | { kind: 'tf-plan'; dir: string; varFile?: string; add?: number; change?: number; replace?: number; destroy?: number; planned?: { address: string; attributes: Attributes } }
  | { kind: 'tf-resource'; dir: string; address: string; absent?: true; attributes?: Attributes }
  | { kind: 'tf-config'; dir: string; address: string; argument: string; uses: string }
  | { kind: 'tf-module'; dir: string; name: string; source: string }
  | { kind: 'tf-backend'; dir: string; address: string; locking?: true }
  | { kind: 'tf-lock'; address: string; held: boolean };

const COUNTS = ['add', 'change', 'replace', 'destroy'] as const;
const WORD = { create: '新增', update: '修改', replace: '重建', delete: '刪除', noop: '' } as const satisfies Record<Action, string>;
const TFVARS = /^[\w.-]+\.tfvars$/, REFERENCE = /^(?:var|local|module|egret_[a-z_]+)\.[A-Za-z_][\w-]*(?:\.[a-z_]+)*$/;
const NAME = '[A-Za-z_][\\w-]*', RESOURCE = new RegExp(`^(module\\.${NAME}\\.)?(egret_[a-z_]+)\\.${NAME}$`), MODULE = new RegExp(`^module\\.${NAME}$`);
const specOf = (address: string, modules: boolean, networks: boolean) => { const m = RESOURCE.exec(address), all = resourcesOf(networks); return m && (modules || !m[1]) && Object.hasOwn(all, m[2]) ? { type: m[2], spec: all[m[2]] } : undefined; };
const isText = (v: unknown) => typeof v === 'string' && v.length <= 200;

export function terraformCheckProblems(c: TerraformCheck, terraform: boolean, modules: boolean, networks = false): string | null {
  const a = `a ${c.kind} check`;
  if (!terraform) return `${a} needs a terraform machine (engine stage E42)`;
  if (c.kind === 'tf-backend' || c.kind === 'tf-lock') {
    if (!modules) return `${a} needs a tf-state machine (engine stage E43)`;
    if (typeof c.address !== 'string' || !isStateAddress(c.address)) return `${a} needs the address of a state, like ${STATE_SERVER}lighthouse/dev`;
    if (c.kind === 'tf-lock') return typeof c.held === 'boolean' ? null : `${a} needs held: true or false`;
  }
  if (typeof c.dir !== 'string' || !c.dir.startsWith('/') || c.dir.length > 200 || c.dir.split('/').includes('..')) return `${a} needs dir: the absolute path of the folder with the .tf files`;
  const good = (v: unknown) => isText(v) || typeof v === 'number' || typeof v === 'boolean' || (typeof v === 'object' && v !== null && !Array.isArray(v) && Object.values(v).every(isText));
  const wrong = (of: NonNullable<ReturnType<typeof specOf>>, attributes: Attributes = {}) =>
    Object.entries(attributes).every(([k, v]) => Object.hasOwn(of.spec.attributes, k) && good(v)) ? null : `${a}'s attributes are attributes of ${of.type} with a text, a number, true, false or a map of texts`;
  switch (c.kind) {
    case 'tf-plan': {
      if (c.varFile !== undefined && !TFVARS.test(c.varFile)) return `${a}'s varFile is a .tfvars file of the folder`;
      if (!COUNTS.every(k => c[k] === undefined || (Number.isInteger(c[k]) && c[k]! >= 0))) return `${a}'s add, change, replace and destroy are whole numbers`;
      const of = c.planned && specOf(c.planned.address, modules, networks);
      return !c.planned ? null : of ? wrong(of, c.planned.attributes) : `${a}'s planned needs the address of a resource, like egret_vm.web`;
    }
    case 'tf-resource': {
      const of = specOf(c.address, modules, networks);
      if (!of) return `${a} needs the address of a resource, like egret_vm.web`;
      if (c.absent && c.attributes !== undefined) return `${a} with absent checks nothing else`;
      return wrong(of, c.attributes);
    }
    case 'tf-config': {
      if (modules && MODULE.test(c.address)) return !new RegExp(`^${NAME}$`).test(c.argument) || ['source', 'depends_on'].includes(c.argument) ? `${a} needs the name of one of the module's variables` : REFERENCE.test(c.uses) ? null : `${a}'s uses is a reference, like var.type, local.name or egret_keypair.me.name`;
      const of = specOf(c.address, modules, networks), output = /^output\.[A-Za-z_][\w-]*$/.test(c.address);
      if (!of && !output) return `${a} needs the address of a resource or an output, like egret_vm.web or output.ip`;
      if (of ? !Object.hasOwn(of.spec.attributes, c.argument) || of.spec.attributes[c.argument].use === 'computed' : c.argument !== 'value') return `${a} needs an argument of the resource (value for an output)`;
      return REFERENCE.test(c.uses) ? null : `${a}'s uses is a reference, like var.type, local.name or egret_keypair.me.name`;
    }
    case 'tf-backend': return null;
    case 'tf-module':
      if (!modules) return `${a} needs a tf-state machine (engine stage E43)`;
      if (!new RegExp(`^${NAME}$`).test(c.name)) return `${a} needs the name of a module block`;
      return /^\.\.?\//.test(c.source) ? null : `${a}'s source is a local path that starts with ./ or ../`;
  }
}

const planCommand = (c: { varFile?: string }) => `terraform plan${c.varFile ? ` -var-file=${c.varFile}` : ''}`;
const shown = (v: Value | undefined): string => v === undefined || v === null ? '沒有值' : JSON.stringify(v);
const listed = (attributes: Attributes = {}) =>
  Object.entries(attributes).map(([k, v]) => typeof v === 'object' ? `${k} 有 ${Object.entries(v).map(([n, x]) => `${n} = ${JSON.stringify(x)}`).join('、')}` : `${k} 是 ${JSON.stringify(v)}`).join('、');
/** The first attribute that is not the wanted one, as 「type 是 "std-2"」 (null: they all are). */
function differs(attrs: Readonly<Record<string, Value>>, attributes: Attributes = {}): string | null {
  for (const [k, want] of Object.entries(attributes)) {
    const got = attrs[k] ?? null;
    if (isUnknown(got)) return `${k} 要套用之後才知道`;
    if (typeof want !== 'object') { if (!same(got, want)) return `${k} 是 ${shown(got)}`; continue; }
    for (const [n, x] of Object.entries(want)) {
      const has = isMap(got) && !isList(got) && Object.hasOwn(got, n) ? got[n] : undefined;
      if (has !== x) return has === undefined ? `${k} 沒有 ${n}` : `${k} 的 ${n} 是 ${shown(has)}`;
    }
  }
  return null;
}
export function describeTerraformCheck(c: TerraformCheck): string {
  switch (c.kind) {
    case 'tf-plan': return `在 ${c.dir} 執行 ${planCommand(c)}，應該${COUNTS.some(k => c[k]) ? `是新增 ${c.add ?? 0}、修改 ${c.change ?? 0}、重建 ${c.replace ?? 0}、刪除 ${c.destroy ?? 0}` : '沒有變更'}${c.planned ? `，${c.planned.address} 的 ${listed(c.planned.attributes)}` : ''}`;
    case 'tf-resource': return `${c.dir} 的 state 應該${c.absent ? '沒有' : '有'} ${c.address}${listed(c.attributes) && `（${listed(c.attributes)}）`}`;
    case 'tf-config': return `${c.dir} 的設定裡，${c.address} 的 ${c.argument} 應該用 ${c.uses}，不是把值寫死`;
    case 'tf-module': return `${c.dir} 應該用 module "${c.name}" 呼叫 ${c.source}，而且已經執行過 terraform init`;
    case 'tf-backend': return `${c.dir} 的 state 應該放在 ${c.address}，${c.locking ? '執行時會鎖定，' : ''}本機不留 state`;
    case 'tf-lock': return `${c.address} 這份 state 應該${c.held ? '還鎖著（別人的工作還沒有結束）' : '沒有鎖'}`;
  }
}

const where = (d: Diag) => `${d.summary}${d.at ? `（${d.at.file} 第 ${d.at.line} 行）` : ''}`;
/** A file as the learner reads it (the folder's own files; links are not followed). */
function reader(s: FsState, name: string): { text: string } | { error: string } {
  const node = s.nodes.get(resolvePath(s, name));
  return !node ? { error: 'ENOENT' } : node.kind === 'dir' ? { error: 'EISDIR' } : !can(node, s.user, 'r', groupsOf(s)) ? { error: 'EACCES' } : { text: node.content ?? '' };
}

/** The folder the way terraform reads it, without any value typed on a command line. */
const workspace = (s: FsState, varFile?: string) => new Workspace(s, { env: {}, vars: varFile ? [{ kind: 'file', name: varFile }] : [], read: reader, warn: () => {}, modules: true, trusted: true });
/** What went wrong in go (null: nothing did). */
function failing<T>(go: () => T): { ok: T } | { wrong: string } {
  try { return { ok: go() }; } catch (e) {
    if (!(e instanceof Stop) && !(e instanceof HclFault)) throw e;
    const d = e instanceof Stop ? e.diags.find(x => x.severity === 'error')! : e.diag;
    return { wrong: d.summary !== 'Module not installed' ? where(d) : /not yet installed/.test(d.detail ?? '') ? '還沒有安裝模組（沒有執行過 terraform init）' : '讀不到模組的資料夾' };
  }
}

export function terraformCheckFailure(c: TerraformCheck, end: FsState): string | null {
  if (c.kind === 'tf-lock') {
    const { lock } = keptAt(end, c.address);
    return !!lock === c.held ? null : lock ? `還鎖著（${lock.who}，${lock.operation}，${isoText(lock.created)}）` : '沒有鎖';
  }
  if (end.nodes.get(c.dir)?.kind !== 'dir') return `沒有 ${c.dir} 這個資料夾`;
  const s: FsState = { ...end, cwd: c.dir }, read = (name: string) => reader(s, name);
  switch (c.kind) {
    case 'tf-plan': {
      const got = failing(() => workspace(s, c.varFile).plan(false).plan);
      return 'wrong' in got ? `${planCommand(c)} 失敗：${got.wrong}` : planFailure(c, got.ok);
    }
    case 'tf-resource': {
      const saved = savedBackend(read), got = failing(() => loadState(s, saved ? storeOf(saved, {}, true) : LOCAL, read)); // where the last init has put it
      const r = 'ok' in got && 'state' in got.ok ? got.ok : undefined;
      if (!r) return 'state 檔案壞了，讀不出來';
      if (!r.state) return c.absent ? null : '還沒有 state（沒有執行過 terraform apply）';
      const of = r.state.resources.find(x => x.address === c.address);
      if (c.absent) return of ? 'state 裡還有它' : null;
      if (!of) return 'state 裡沒有它';
      const no = differs(of.attrs, c.attributes);
      return no && `它的 ${no}`;
    }
    case 'tf-config': {
      const got = failing(() => /^module\./.test(c.address) && !MODULE.test(c.address) ? workspace(s).load() : workspace(s).root());
      if ('wrong' in got) return `設定檔有錯誤：${got.wrong}`;
      const { config: at, attrs } = argumentsAt(got.ok, c.address) ?? {};
      if (!at || !attrs) return `設定裡沒有 ${c.address}`;
      const a = attrs.find(x => x.name === c.argument);
      return !a ? `它沒有寫 ${c.argument}` : uses(at, a, c.uses.split('.')) ? null : `它的 ${c.argument} 沒有用到 ${c.uses}`;
    }
    case 'tf-backend': return backendFailure(c, s, read);
    case 'tf-module': {
      const w = workspace(s), root = failing(() => w.root());
      if ('wrong' in root) return `設定檔有錯誤：${root.wrong}`;
      const call = root.ok.modules!.get(c.name);
      if (!call) return `設定裡沒有 module "${c.name}"`;
      if (cleaned(call.source) !== cleaned(c.source)) return `它的 source 是 ${call.source}`;
      const all = failing(() => w.load());
      return 'ok' in all ? null : /^(還沒有安裝|讀不到)模組/.test(all.wrong) ? all.wrong : `設定檔有錯誤：${all.wrong}`;
    }
  }
}
function backendFailure(c: Extract<TerraformCheck, { kind: 'tf-backend' }>, s: FsState, read: Reader): string | null {
  const got = failing(() => { const { backend } = workspace(s).root(); return backend && settingsOf(backend); });
  if ('wrong' in got) return `設定檔有錯誤：${got.wrong}`;
  const now = got.ok, saved = savedBackend(read), lock = `${c.address}/lock`;
  if (!now) return '設定裡沒有 backend "http"，state 還在本機';
  if (now.address !== c.address) return now.address ? `backend 的 address 是 ${now.address}` : 'backend 沒有寫 address';
  if (c.locking) {
    if (!now.lock_address) return 'backend 沒有設定 lock_address，執行時不會鎖定';
    if (!now.unlock_address) return 'backend 沒有設定 unlock_address，執行完鎖不會解開';
    for (const k of ['lock_address', 'unlock_address']) if (now[k] !== lock) return `backend 的 ${k} 是 ${now[k]}`;
  }
  if (now.password !== undefined) return 'backend 裡寫了密碼，它會跟著設定檔進 Git；改用環境變數 TF_HTTP_PASSWORD';
  if (!saved) return '還沒有執行 terraform init';
  if (!sameSettings(saved, now)) return 'backend 改過之後還沒有重新執行 terraform init';
  if (keptAt(s, c.address).text === undefined) return `${c.address} 還沒有 state`;
  const left = readState(read);
  return 'error' in left || (left.state && !isBare(left.state)) ? '本機的 terraform.tfstate 還有內容' : null;
}
function planFailure(c: Extract<TerraformCheck, { kind: 'tf-plan' }>, plan: Plan): string | null {
  const todo = plan.changes.filter(x => x.action !== 'noop'), each = todo.map(x => `${x.address} 要${WORD[x.action]}`).join('、'), n = (a: Action) => todo.filter(x => x.action === a).length;
  const got = { add: n('create'), change: n('update'), replace: n('replace'), destroy: n('delete') };
  if (!COUNTS.some(k => c[k])) { if (!isEmpty(plan)) return each ? `${planCommand(c)} 還有變更：${each}` : `輸出值還沒有套用：${plan.outputs.map(o => o.name).join('、')}`; }
  else if (!COUNTS.every(k => got[k] === (c[k] ?? 0))) return `計畫是新增 ${got.add}、修改 ${got.change}、重建 ${got.replace}、刪除 ${got.destroy}${each ? `（${each}）` : ''}`;
  if (!c.planned) return null;
  const after = plan.changes.find(x => x.address === c.planned!.address)?.after, no = after && differs(after, c.planned.attributes);
  return !after ? `計畫裡沒有 ${c.planned.address}` : no ? `計畫裡 ${c.planned.address} 的 ${no}` : null;
}
/** The arguments of a resource, an output or a module block, with the configuration they are written in. */
function argumentsAt(root: Config, address: string): { config: Config; attrs: readonly Attr[] } | undefined {
  if (MODULE.test(address)) { const call = root.modules?.get(address.slice(7)); return call && { config: root, attrs: call.args }; }
  if (address.startsWith('output.')) { const o = root.outputs.get(address.slice(7)); return o && { config: root, attrs: [{ name: 'value', expr: o.value, at: o.value.at }] }; }
  const of = placedResources(root).get(address);
  return of && { config: of.config, attrs: of.resource.attrs };
}
function uses(c: Config, a: Attr, path: readonly string[], seen = new Set<string>()): boolean {
  return refsOf(a.expr).some(r => {
    if (path.every((p, i) => r.path[i] === p)) return true;
    const local = r.path[0] === 'local' && !seen.has(r.path[1]) ? c.locals.get(r.path[1]) : undefined;
    return !!local && uses(c, local, path, seen.add(r.path[1]));
  });
}
