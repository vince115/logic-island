import { baseName, childrenOf, type FsState } from './fs';
import { evaluate, UNKNOWN, type Scope, type Value } from './hcl-eval';
import type { Diag } from './hcl-lex';
import { isConfigFile, loadConfig, type Config } from './tf-config';
import { configsOf } from './tf-graph';
import { openModules, providerOf } from './tf-module';
import { makePlan, refresh, type Plan } from './tf-plan';
import { PROVIDER_SOURCE } from './tf-provider';
import { problemsOf, scopesOf, type Env } from './tf-scope';
import { lockedVersion, meets, pluginFile, TERRAFORM_VERSION, type Reader, type StateResource, type TfState } from './tf-state';
import { LOCAL, loadState, storeFor, type Settings, type Store } from './tf-backend';
import { Stop, stop } from './tf-stop';
import { brokenRules, variablesOf, type VarOption } from './tf-vars';

/*
 * Engine stage E42 (docs/curriculum/CLD0_E42_TERRAFORM.md §5): a folder with .tf files, read the way every subcommand needs
 * it — its configuration, whether init has run, the variables' values, the state and the plan. The practice checks
 * (terraform-checks.ts) use the same code, so a check never judges a plan that terraform itself would not show. E43: with
 * the folders of the modules it calls (tf-module.ts), and with its state on a server (tf-backend.ts).
 */
export { Stop, stop };

export interface WorkspaceIo {
  env: Readonly<Record<string, string>>; vars: readonly VarOption[];
  /** Reads a file of a state as the session's user. */
  read(s: FsState, name: string): { text: string } | { error: string };
  warn(diags: readonly Diag[]): void;
  /** E43: module blocks, sensitive and the http backend are simulated (the tf-state profile). */
  modules?: boolean;
  /** For the practice checks: the state server answers without a password. */
  trusted?: true;
}
export interface Planned { config: Config; vars: Map<string, Value>; state: TfState | null; plan: Plan }

/** A saved plan: the configuration's files, the variables and the state it was made from, so applying it does the same actions. */
export interface PlanFile { backend?: Settings; files: Record<string, string>; modules?: Record<string, { dir: string; files: Record<string, string> }>; read: Record<string, string>; vars: Record<string, Value>; state: TfState | null; plan: Plan }
const PLAN_HEAD = '（模擬環境的計畫檔。真正的計畫檔是壓縮檔，而且和 state 一樣含有明文的值，不要放進公開的 Git。）';
/** How a plan file writes a value that only the apply can tell. */
const LATER = '\u0000known after apply';
export const planFileText = (f: PlanFile) => `${PLAN_HEAD}\n${JSON.stringify(f, (_, v) => v === UNKNOWN ? LATER : v)}\n`;

export class Workspace {
  config?: Config;
  /** The files of the folder, and the texts that file() has read (a saved plan keeps them). */
  readonly names: readonly string[];
  readonly used: Record<string, string> = {};
  readonly read: Reader;
  /** Whether config has been read without an error (root). */
  private sound = false;
  private at?: Store;
  private got?: ReturnType<typeof loadState>;
  constructor(private readonly s: FsState, private readonly io: WorkspaceIo) {
    this.names = childrenOf(s.nodes, s.cwd).filter(p => s.nodes.get(p)!.kind !== 'dir').map(baseName).sort();
    this.read = name => io.read(s, name);
  }
  /** Reads a file of a later state. */
  readAt(s: FsState, name: string) { return this.io.read(s, name); }
  readonly file: Scope['file'] = path => {
    const r = this.read(path);
    if ('text' in r) { this.used[path] = r.text; return r; }
    return { error: `no file exists at "${path}"; this function works only with files that are distributed as part of the configuration source code, so if this file will be created by a resource in this configuration you must instead obtain this result from an attribute of that resource` };
  };
  check(diags: readonly Diag[]) { if (diags.some(d => d.severity === 'error')) throw new Stop(diags); this.io.warn(diags); }

  /** The folder's own files; load also reads the modules that init has installed. */
  root(): Config {
    if (this.sound) return this.config!;
    const files = new Map<string, string>();
    for (const n of this.names.filter(isConfigFile)) { const r = this.read(n); files.set(n, 'text' in r ? r.text : stop('Failed to read file', `The file "${n}" could not be read.`)); }
    const { config, diags } = loadConfig(files, { modules: this.io.modules, networks: !!this.s.cloud?.networks });
    this.config = config;
    this.check(diags);
    this.sound = true;
    return config;
  }
  load(): Config {
    const config = this.root();
    this.check(openModules(this.s, this.read, config));
    this.version(config);
    return config;
  }
  version(c: Config) {
    for (const { requiredVersion: wants } of configsOf(c)) if (wants && !meets(TERRAFORM_VERSION, wants)) stop('Unsupported Terraform Core version', `This configuration does not support Terraform version ${TERRAFORM_VERSION}. To proceed, either choose another supported Terraform version or update this version constraint. Version constraints are normally set for good reason, so updating the constraint may lead to other errors or unexpected behavior.`);
  }
  /** terraform init must have installed the provider that the lock file selects (full: and that the configuration accepts). */
  initialized(c: Config, full: boolean) {
    const of = providerOf(c), { source, constraint = '' } = of ?? { source: '' }, locked = lockedVersion(this.read);
    if (!of) return;
    const inconsistent = (why: string, hint: string) => stop('Inconsistent dependency lock file', `The following dependency selections recorded in the lock file are inconsistent with the current configuration:\n  - provider ${source}: ${why}\n\n${hint}`);
    if (full && (!locked || source !== PROVIDER_SOURCE)) inconsistent('required by this configuration but no version is selected', 'To make the initial dependency selections that will initialize the dependency lock file, run:\n  terraform init');
    if (full && !meets(locked!, constraint)) inconsistent(`locked version selection ${locked} doesn't match the updated version constraints "${constraint}"`, 'To update the locked dependency selections to match a changed configuration, run:\n  terraform init -upgrade');
    if (!locked || source !== PROVIDER_SOURCE || 'error' in this.read(pluginFile(locked))) stop('Missing required provider', `This configuration requires provider ${source}, but that provider isn't available. You may be able to install it automatically by running:\n  terraform init`);
  }
  /** Reports what is wrong with the configuration, whatever the variables' values are. */
  validate(c: Config) { this.check(problemsOf(c, this.file)); }
  /** Where the state is kept; stops when terraform init has not set up what the files say now. */
  store(): Store { return this.at ??= this.io.modules ? storeFor(this.root(), this.read, this.io.env, this.io.trusted) : LOCAL; }
  use(store: Store) { this.at = store; }
  /** The state, or what the server answered instead of giving it. */
  fetch() { return this.got ??= loadState(this.s, this.store(), this.read); }
  state(words = 'error loading state'): TfState | null { const r = this.fetch(); return 'failed' in r ? stop(`${words}: ${r.failed}`) : r.state; }

  /** The names before anything is planned. */
  private early(vars: Env['vars']): Env { return { vars, file: this.file, resource: () => undefined }; }
  private variables(c: Config) {
    const v = variablesOf(c, { env: this.io.env, options: this.io.vars, names: this.names, read: this.read });
    if (v.missing.length) throw new Stop(v.diags, `（真正的 terraform 會在終端機詢問 ${v.missing.join('、')} 的值；模擬環境沒有鍵盤，請用 -var、-var-file 或 terraform.tfvars 給值）`);
    this.check(v.diags);
    const scopes = scopesOf(this.early(v.values)), each = configsOf(c);
    this.check(each.filter(x => x.within).flatMap(x => [...x.variables.values()].flatMap(y => { const r = scopes(x).ref(['var', y.name], y.block.at); return 'error' in r ? [r.error] : []; })));
    this.check(each.flatMap(x => brokenRules(x, scopes(x))));
    return v.values;
  }
  private account(c: Config, vars: ReadonlyMap<string, Value>) {
    const cloud = this.s.cloud ?? stop('no account is configured on this machine', '（模擬環境：這台機器沒有白鷺雲的帳號資料。）');
    const r = c.region ? evaluate(c.region.expr, scopesOf(this.early(vars))(c)) : undefined;
    if (r && 'error' in r) throw new Stop([r.error]);
    if (r && typeof r.value === 'string' && r.value !== cloud.region) throw new Stop([{ severity: 'error', summary: `the account ${cloud.account} has no region ${r.value}`, address: `provider["${PROVIDER_SOURCE}"]`, at: c.region!.at }]);
  }
  /** A configuration that can be run now: installed, valid, with the variables' values and an account. */
  ready(config: Config): Map<string, Value> {
    this.initialized(config, true);
    this.validate(config);
    const vars = this.variables(config);
    this.account(config, vars);
    return vars;
  }
  /** What apply (or destroy) would do now; each: told about every resource of the state before it is read again. */
  plan(destroy: boolean, word: 'plan' | 'apply' = 'plan', each: (r: StateResource) => void = () => {}): Planned {
    const config = this.load(), [Word, doing] = word === 'plan' ? ['Plan', 'Planning'] : ['Apply', 'Applying'];
    if (!config.files.size && !destroy) stop('No configuration files', `${Word} requires configuration to be present. ${doing} without a configuration would mark everything for destruction, which is normally not what is desired. If you would like to destroy everything, ${word === 'plan' ? 'run plan with the -destroy option' : 'please run \'terraform destroy\' which does not require any configuration files'}.`);
    const vars = this.ready(config), state = this.state();
    [...state?.resources ?? []].sort((a, b) => a.address < b.address ? -1 : 1).forEach(each);
    const r = makePlan(this.s, config, vars, this.file, state, refresh(this.s, state), destroy);
    if ('error' in r) throw new Stop([r.error]);
    return { config, vars, state, plan: r.plan };
  }
  /** A saved plan's own configuration, with the modules as they were when it was made. */
  static configOf(f: PlanFile, modules: boolean, networks: boolean): Config {
    const config = loadConfig(new Map(Object.entries(f.files)), { modules, networks }).config;
    for (const call of config.modules?.values() ?? []) { const m = f.modules![call.name]; call.child = loadConfig(new Map(Object.entries(m.files)), { modules: true, networks, within: { parent: config, call, dir: m.dir } }).config; }
    return config;
  }
  saved(path: string): PlanFile {
    const r = this.read(path), bad = (why: string) => stop(`Failed to load "${path}" as a plan file`, `Error: ${why}`);
    if ('error' in r) return bad(r.error === 'ENOENT' ? `stat ${path}: no such file or directory` : r.error === 'EISDIR' ? 'the path is a directory' : 'the file could not be read');
    if (!r.text.startsWith(PLAN_HEAD)) return bad('zip: not a valid zip file');
    try { return JSON.parse(r.text.slice(PLAN_HEAD.length), (_, v) => v === LATER ? UNKNOWN : v); } catch { return bad('the plan file is damaged'); }
  }
}
