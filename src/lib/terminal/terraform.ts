import type { FsState } from './fs';
import { fault, HclFault, type Diag } from './hcl-lex';
import type { Value } from './hcl-eval';
import { formatHcl } from './hcl-fmt';
import { parseHcl } from './hcl-parse';
import { convert } from './tf-graph';
import { sourcesOf } from './tf-module';
import type { VarOption } from './tf-vars';
import { isEmpty } from './tf-plan';
import { applyPlan } from './tf-apply';
import { boxLines, formatValue, outputLines, planLines, RULE, stateLines, wrap } from './tf-render';
import { PROVIDER_SOURCE } from './tf-provider';
import { lockedVersion, STATE_FILE, TERRAFORM_VERSION, typeJson, writable, write, type Reader, type StateResource, type TfState } from './tf-state';
import { planFileText, Stop, stop, Workspace, type Planned } from './tf-workspace';
import { acquire, LOCAL, release, releaseFailed, savedBackend, storeOf } from './tf-backend';
import { forceUnlock } from './terraform-backend';
import { helpOf, pageOf, TERRAFORM_HELP } from './terraform-help';
import { init } from './terraform-init';
import { importCommand, STATE_COMMANDS, stateCommand, type Holding } from './terraform-state';
import type { ShellProfile } from './shell';

/*
 * Engine stage E42 (docs/curriculum/CLD0_E42_TERRAFORM.md §2): terraform — init, fmt, validate, plan, apply, destroy,
 * output and show over the .tf files of the current folder and the machine's 白鷺雲 account. Output, errors and exit
 * statuses follow hashicorp/terraform v1.17.3; the spec lists the sources and every deliberate difference. E43
 * (docs/curriculum/CLD0_E43_STATE.md §2): state, import, modules, sensitive and a state on a server, from the tf-state
 * profile on.
 */
export interface TerraformIo {
  out(line: string): void; raw(text: string): void; err(line: string): void; stdin: string | null; profile: ShellProfile; env: Readonly<Record<string, string>>;
  /** Reads a file of a state as the session's user (the state changes while apply runs). */
  read(s: FsState, name: string): { text: string } | { error: string };
}
export interface TerraformResult { state: FsState; status: number }
interface Options { pos: string[]; on: Set<string>; vars: VarOption[]; out?: string }
const FLAGS: Readonly<Record<string, readonly string[]>> = {
  init: ['upgrade'], fmt: ['check'], validate: [], plan: ['destroy', 'detailed-exitcode'], apply: ['auto-approve', 'destroy'], destroy: ['auto-approve'], output: ['raw', 'json'], show: [], version: [], import: [], state: [], 'state list': [], 'state mv': ['dry-run'], 'state rm': ['dry-run'], 'state pull': [], 'force-unlock': ['force'],
};
/** Options from the tf-state profile on. */
const MORE: Readonly<Record<string, readonly string[]>> = { init: ['migrate-state', 'reconfigure'] };
const ANY = ['import', 'state list', 'state mv', 'state rm', 'force-unlock']; // they count their arguments themselves
const MOST: Readonly<Record<string, number>> = { apply: 1, output: 1, show: 1 };
/** Options that the real subcommands have (v1.17.3) and the simulation does not: named as such, never ignored. */
const RUN = ['allow-deferral', 'backup', 'invoke', 'json', 'minimal-refresh', 'parallelism', 'policies', 'refresh', 'refresh-only', 'replace', 'state', 'state-out', 'target'];
const MISSING: Readonly<Record<string, readonly string[]>> = {
  init: ['backend', 'backend-config', 'cloud', 'force-copy', 'from-module', 'get', 'ignore-remote-version', 'json', 'lockfile', 'migrate-state', 'plugin-dir', 'policies', 'reconfigure', 'state-provider-lock-file', 'target', 'test-directory', 'var', 'var-file'],
  fmt: ['diff', 'list', 'recursive', 'write'], validate: ['json', 'no-tests', 'query', 'test-directory', 'var', 'var-file'], plan: [...RUN, 'generate-config-out'], apply: RUN, destroy: [...RUN, 'destroy'], output: ['state'], show: ['json', 'var', 'var-file'], version: ['json'],
  import: ['backup', 'config', 'ignore-remote-version', 'parallelism', 'state', 'state-out', 'target'], state: [], 'state list': ['id', 'state', 'var', 'var-file'], 'state mv': ['backup', 'backup-out', 'ignore-remote-version', 'state', 'state-out', 'var', 'var-file'],
  'state rm': ['backup', 'ignore-remote-version', 'state', 'var', 'var-file'], 'state pull': ['var', 'var-file'], 'force-unlock': [],
};
const HAS_VARS = ['plan', 'apply', 'destroy', 'import'];

function options(command: string, args: readonly string[], modules: boolean): Options | { bad: string } | { missing: string } {
  const o: Options = { pos: [], on: new Set(), vars: [] };
  for (let i = 0; i < args.length; i++) {
    const m = /^--?([a-z-]+)(?:=([\s\S]*))?$/.exec(args[i]);
    if (!m) { o.pos.push(args[i]); continue; }
    const [, name, inline] = m, value = () => inline ?? args[++i];
    if ((name === 'var' || name === 'var-file') && HAS_VARS.includes(command)) {
      const v = value();
      if (v === undefined) return { bad: `flag needs an argument: -${name}` };
      o.vars.push(name === 'var' ? { kind: 'var', text: v } : { kind: 'file', name: v });
    } else if (name === 'out' && command === 'plan') { o.out = value(); if (!o.out) return { bad: 'flag needs an argument: -out' }; }
    else if ((FLAGS[command].includes(name) || (modules && MORE[command]?.includes(name))) && (inline === undefined || inline === 'true')) o.on.add(name);
    else if (name === 'lock' && inline === 'false') o.on.add('no-lock');
    else if (['input', 'no-color', 'compact-warnings', 'lock', 'lock-timeout'].includes(name)) continue; // accepted, and they change nothing here
    else if (MISSING[command].includes(name)) return { missing: name };
    else return { bad: `flag provided but not defined: -${name}` };
  }
  return o;
}

export function terraform(s0: FsState, args: readonly string[], io: TerraformIo): TerraformResult {
  let s = s0;
  const modules = !!io.profile.features?.includes('tf-state'), { help: HELP, commands: COMMANDS, missing: UNSUPPORTED } = helpOf(modules);
  const [command, ...rest] = args, read: Reader = name => io.read(s, name), result = (status: number): TerraformResult => ({ state: s, status });
  if (command === undefined) { HELP.forEach(io.out); return result(127); }
  if (/^--?(help|h)$/.test(command) || command === 'help') { HELP.forEach(io.out); return result(0); }
  if (/^--?chdir\b/.test(command)) { io.err('terraform：模擬環境不支援選項 -chdir（請先用 cd 換到那個資料夾）'); return result(1); }
  let name = /^--?(version|v)$/.test(command) ? 'version' : command;
  if (!COMMANDS.includes(name)) {
    if (UNSUPPORTED.includes(name)) { io.err(`terraform：模擬環境不支援 terraform ${name}（支援：${COMMANDS.join('、')}）`); return result(1); }
    const near = COMMANDS.find(c => [...c].sort().join('') === [...name].sort().join('') || c.startsWith(name) || name.startsWith(c));
    ['Terraform has no command named ' + JSON.stringify(name) + '.' + (near ? ` Did you mean "${near}"?` : ''), '', 'To see all of Terraform\'s top-level commands, run:', '  terraform -help', ''].forEach(io.err);
    return result(1);
  }
  if (name === 'state') {
    const sub = rest[0], known = STATE_COMMANDS.some(x => x === sub);
    if (!known && sub !== undefined && /^[a-z-]+$/.test(sub) && ['show', 'push', 'replace-provider', 'identities'].includes(sub)) { io.err(`terraform：模擬環境不支援 terraform state ${sub}（支援：${STATE_COMMANDS.join('、')}）`); return result(1); }
    if (known) { name = `state ${sub}`; rest.shift(); }
    else if (!rest.some(a => /^--?(help|h)$/.test(a))) { TERRAFORM_HELP.state.forEach(io.err); return result(1); } // hashicorp/cli: a command that only has subcommands
  }
  if (rest.some(a => /^--?(help|h)$/.test(a))) { pageOf(name, modules).forEach(io.out); return result(0); }
  const o = options(name, rest, modules);
  if ('missing' in o) { io.err(`terraform ${name}：模擬環境不支援選項 -${o.missing}（支援的選項：terraform ${name} -help）`); return result(1); }
  if ('bad' in o) { boxLines({ severity: 'error', summary: 'Failed to parse command-line flags', detail: o.bad }).forEach(io.err); return result(1); }

  const w = new Workspace(s0, { env: io.env, vars: o.vars, read: io.read, warn: diags => say(diags), modules });
  const say = (diags: readonly Diag[]) => diags.forEach(d => boxLines(d, w.config && sourcesOf(w.config)).forEach(d.severity === 'error' ? io.err : io.out));
  const refreshing = (r: StateResource) => io.out(`${r.address}: Refreshing state... [id=${r.attrs.id}]`);
  const carryOut = ({ config, vars, state, plan }: Planned, file: Workspace['file'], word: 'Apply' | 'Destroy') => {
    if (w.store().type === 'local' && (!writable(s, STATE_FILE) || !writable(s, `${STATE_FILE}.backup`))) stop('Failed to save state', `open ${STATE_FILE}: permission denied`);
    const r = applyPlan(s, w.store(), config, vars, file, state, plan, io.profile, io.out), { add, change, destroy } = r.counts;
    s = r.state;
    if (r.errors.length) throw new Stop(r.errors);
    io.out('');
    io.out(word === 'Destroy' ? `Destroy complete! Resources: ${destroy} destroyed.` : `Apply complete! Resources: ${add} added, ${change} changed, ${destroy} destroyed.`);
    if (word === 'Apply' && Object.keys(r.outputs).length) ['', 'Outputs:', '', ...outputLines(r.outputs, r.sensitive)].forEach(io.out);
    return result(0);
  };
  /** Runs a command that may change the state: the backend, the state, its lock, then the command; the lock is released also after an error. */
  const holding: Holding = (operation, run) => {
    if (!modules) return run(s);
    const store = w.store();
    w.state();
    if (o.on.has('no-lock')) return run(s);
    const lock = acquire(s, store, operation);
    s = lock.state;
    const free = () => { const r = release(s, store, lock.id); if ('failed' in r) return releaseFailed(r.failed); s = r.state; return undefined; };
    let done: TerraformResult;
    try { done = run(s); } catch (e) { const wrong = free(); if (wrong && e instanceof Stop) throw new Stop([...e.diags, ...wrong.diags], e.note); throw e; }
    s = done.state;
    const wrong = free();
    if (wrong) throw wrong;
    return result(done.status);
  };

  try {
    if (!ANY.includes(name) && o.pos.length > (MOST[name] ?? 0)) stop('Too many command line arguments', `terraform ${name} 後面${MOST[name] ? '最多接一個參數' : '只能接選項'}。-var 的值有空白時要加引號，例如 -var "name=web 1"。`);
    switch (name) {
      case 'version': {
        const v = lockedVersion(read);
        [`Terraform v${TERRAFORM_VERSION}`, 'on linux_amd64', ...v ? [`+ provider ${PROVIDER_SOURCE} v${v}`] : []].forEach(io.out);
        return result(0);
      }
      case 'init': { s = init(s, w, { upgrade: o.on.has('upgrade'), migrate: o.on.has('migrate-state'), reconfigure: o.on.has('reconfigure'), lock: !o.on.has('no-lock') }, io, next => { s = next; }); return result(0); }
      case 'import': return importCommand(s, w, o.pos, io, holding);
      case 'force-unlock': return forceUnlock(s, w, o.pos, o.on.has('force'), pageOf(name, modules), io);
      case 'state list': case 'state mv': case 'state rm': case 'state pull': return stateCommand(s, w, name.slice(6) as typeof STATE_COMMANDS[number], o.pos, o.on.has('dry-run'), io, holding);
      case 'fmt': {
        const changed: [string, string][] = [];
        for (const n of w.names.filter(x => /\.(tf|tfvars)$/.test(x))) {
          const r = read(n), text = 'text' in r ? r.text : stop('Failed to read file', n), p = parseHcl(n, text);
          if ('error' in p) { boxLines(p.error, { files: new Map([[n, text]]), bodies: new Map() }).forEach(io.err); return result(2); }
          const neat = formatHcl(text);
          if (neat !== text) changed.push([n, neat]);
        }
        changed.forEach(([n]) => io.out(n));
        if (o.on.has('check')) return result(changed.length ? 3 : 0);
        s = write(s, changed);
        return result(0);
      }
      case 'validate': {
        const c = w.load();
        w.initialized(c, false);
        w.validate(c);
        if (c.backend && c.backend.type !== 'http') fault({ ...c.backend.block.at, col: c.backend.block.at.col + 'backend '.length }, 'Unsupported backend type', `There is no backend type named "${c.backend.type}".`);
        io.out('Success! The configuration is valid.');
        io.out('');
        return result(0);
      }
      case 'plan': return holding('OperationTypePlan', () => {
        const { config, vars, state, plan } = w.plan(o.on.has('destroy'), 'plan', refreshing);
        planLines(plan).forEach(io.out);
        if (o.out !== undefined) {
          if (!writable(s, o.out)) stop('Failed to write plan file', `The plan file could not be written: open ${o.out}: permission denied.`);
          s = write(s, [[o.out, planFileText({ ...w.store().type === 'http' ? { backend: savedBackend(read) } : {}, files: Object.fromEntries(config.files), ...config.modules?.size ? { modules: Object.fromEntries([...config.modules.values()].map(m => [m.name, { dir: m.child!.within!.dir, files: Object.fromEntries(m.child!.files) }])) } : {}, read: w.used, vars: Object.fromEntries(vars), state, plan })]]);
        }
        if (o.out !== undefined) ['', RULE, '', `Saved the plan to: ${o.out}`, '', 'To perform exactly these actions, run the following command to apply:', `    terraform apply ${JSON.stringify(o.out)}`].forEach(io.out);
        else if (!isEmpty(plan)) ['', RULE, '', ...wrap('Note: You didn\'t use the -out option to save this plan, so Terraform can\'t guarantee to take exactly these actions if you run "terraform apply" now.')].forEach(io.out);
        return result(o.on.has('detailed-exitcode') && !isEmpty(plan) ? 2 : 0);
      });
      case 'apply': case 'destroy': {
        if (o.pos.length) {
          const f = w.saved(o.pos[0]);
          if (modules) w.use(f.backend ? storeOf(f.backend, io.env) : LOCAL); // the plan knows where its state is
          return holding('OperationTypeApply', () => {
            const now = w.state();
            if (o.vars.length) stop('Can\'t set variables when applying a saved plan', 'The -var and -var-file options cannot be used when applying a saved plan file, because a saved plan includes the variable values that were set when it was created.');
            if (now?.serial !== f.state?.serial || now?.lineage !== f.state?.lineage) stop('Saved plan is stale', 'The given plan file can no longer be applied because the state was changed by another operation after the plan was created.');
            w.config = Workspace.configOf(f, modules, !!s.cloud?.networks);
            return carryOut({ config: w.config, vars: new Map(Object.entries(f.vars)), state: now, plan: f.plan }, p => Object.hasOwn(f.read, p) ? { text: f.read[p] } : w.file(p), 'Apply');
          });
        }
        return holding('OperationTypeApply', () => {
          const gone = name === 'destroy' || o.on.has('destroy'), p = w.plan(gone, 'apply', refreshing);
          planLines(p.plan).forEach(io.out);
          if (!isEmpty(p.plan) && !o.on.has('auto-approve')) {
            (gone ? ['', 'Do you really want to destroy all resources?', '  Terraform will destroy all your managed infrastructure, as shown above.', '  There is no undo. Only \'yes\' will be accepted to confirm.'] : ['', 'Do you want to perform these actions?', '  Terraform will perform the actions described above.', '  Only \'yes\' will be accepted to approve.']).forEach(io.out);
            ['', '  Enter a value: '].forEach(io.out);
            if (io.stdin === null) { io.err(`（模擬環境沒有鍵盤可以回答；請寫成 echo yes | terraform ${name}，或加上 -auto-approve）`); return result(1); }
            if (io.stdin.split('\n')[0].trim() !== 'yes') { io.out(gone ? 'Destroy cancelled.' : 'Apply cancelled.'); return result(1); }
          }
          return carryOut(p, w.file, gone ? 'Destroy' : 'Apply');
        });
      }
      case 'output': return output(w.state('Failed to load state'), o, io, result);
      default: {
        if (!o.pos.length) { stateLines(w.state('Failed to load state manager')).forEach(io.out); return result(0); }
        planLines(w.saved(o.pos[0]).plan).forEach(io.out);
        return result(0);
      }
    }
  } catch (e) {
    if (e instanceof HclFault) { say([e.diag]); return result(1); }
    if (!(e instanceof Stop)) throw e;
    say(e.diags);
    if (e.note) io.err(e.note);
    return result(1);
  }
}

function output(state: TfState | null, o: Options, io: TerraformIo, result: (status: number) => TerraformResult): TerraformResult {
  const outputs = state?.outputs ?? {}, name = o.pos[0], json = (k: string, v: Value) => ({ sensitive: !!state?.sensitive?.includes(k), type: typeJson(v), value: v });
  if (name !== undefined && !Object.hasOwn(outputs, name)) stop(`Output "${name}" not found`, 'The output variable requested could not be found in the state file. If you recently added this to your configuration, be sure to run `terraform apply`, since the state won\'t be updated with new output variables until that command is run.');
  if (name === undefined && o.on.has('raw')) stop('Output name required', 'You must give the name of a single output value when using the -raw option.');
  if (o.on.has('json')) { JSON.stringify(name === undefined ? Object.fromEntries(Object.entries(outputs).map(([k, v]) => [k, json(k, v)])) : outputs[name], null, 2).split('\n').forEach(io.out); return result(0); }
  if (name === undefined) {
    if (Object.keys(outputs).length) outputLines(outputs, state?.sensitive).forEach(io.out);
    else boxLines({ severity: 'warning', summary: 'No outputs found', detail: 'The state file either has no outputs defined, or all the defined outputs are empty. Please define an output in your configuration with the `output` keyword and run `terraform refresh` for it to become available.' }).forEach(io.out);
    return result(0);
  }
  if (!o.on.has('raw')) { formatValue(outputs[name]).split('\n').forEach(io.out); return result(0); }
  const text = convert(outputs[name], 'string');
  if ('error' in text) return stop('Unsupported value for raw output', `The -raw option only supports strings, numbers, and boolean values, but output value "${name}" is ${Array.isArray(outputs[name]) ? 'tuple' : 'object'}.\n\nUse the -json option for machine-readable representations of output values that have complex types.`);
  io.raw(String(text.value));
  return result(0);
}
