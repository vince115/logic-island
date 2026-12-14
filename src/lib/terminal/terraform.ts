import type { FsState } from './fs';
import { HclFault, type Diag } from './hcl-lex';
import type { Value } from './hcl-eval';
import { formatHcl } from './hcl-fmt';
import { parseHcl } from './hcl-parse';
import { loadConfig, type Config } from './tf-config';
import { convert } from './tf-graph';
import type { VarOption } from './tf-vars';
import { isEmpty } from './tf-plan';
import { applyPlan } from './tf-apply';
import { boxLines, formatValue, outputLines, planLines, RULE, stateLines, wrap } from './tf-render';
import { PROVIDER_SOURCE } from './tf-provider';
import { LOCK_FILE, lockedVersion, meets, newestFor, lockText, pluginFile, signature, STATE_FILE, TERRAFORM_VERSION, typeJson, writable, write, type Reader, type StateResource, type TfState } from './tf-state';
import { planFileText, Stop, stop, Workspace, type Planned } from './tf-workspace';
import { COMMANDS, TERRAFORM_HELP, UNSUPPORTED } from './terraform-help';
import type { ShellProfile } from './shell';

/*
 * Engine stage E42 (docs/curriculum/CLD0_E42_TERRAFORM.md §2): terraform — init, fmt, validate, plan, apply, destroy,
 * output and show over the .tf files of the current folder and the machine's 白鷺雲 account. Output, errors and exit
 * statuses follow hashicorp/terraform v1.17.3; the spec lists the sources and every deliberate difference.
 */
export interface TerraformIo {
  out(line: string): void; raw(text: string): void; err(line: string): void; stdin: string | null; profile: ShellProfile; env: Readonly<Record<string, string>>;
  /** Reads a file of a state as the session's user (the state changes while apply runs). */
  read(s: FsState, name: string): { text: string } | { error: string };
}
export interface TerraformResult { state: FsState; status: number }
interface Options { pos: string[]; on: Set<string>; vars: VarOption[]; out?: string }
const FLAGS: Readonly<Record<string, readonly string[]>> = {
  init: ['upgrade'], fmt: ['check'], validate: [], plan: ['destroy', 'detailed-exitcode'], apply: ['auto-approve', 'destroy'], destroy: ['auto-approve'], output: ['raw', 'json'], show: [], version: [],
};
const MOST: Readonly<Record<string, number>> = { apply: 1, output: 1, show: 1 };
/** Options that the real subcommands have (v1.17.3) and the simulation does not: named as such, never ignored. */
const RUN = ['allow-deferral', 'backup', 'invoke', 'json', 'minimal-refresh', 'parallelism', 'policies', 'refresh', 'refresh-only', 'replace', 'state', 'state-out', 'target'];
const MISSING: Readonly<Record<string, readonly string[]>> = {
  init: ['backend', 'backend-config', 'cloud', 'force-copy', 'from-module', 'get', 'ignore-remote-version', 'json', 'lockfile', 'migrate-state', 'plugin-dir', 'policies', 'reconfigure', 'state-provider-lock-file', 'target', 'test-directory', 'var', 'var-file'],
  fmt: ['diff', 'list', 'recursive', 'write'], validate: ['json', 'no-tests', 'query', 'test-directory', 'var', 'var-file'], plan: [...RUN, 'generate-config-out'], apply: RUN, destroy: [...RUN, 'destroy'], output: ['state'], show: ['json', 'var', 'var-file'], version: ['json'],
};
const HAS_VARS = ['plan', 'apply', 'destroy'];

function options(command: string, args: readonly string[]): Options | { bad: string } | { missing: string } {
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
    else if (FLAGS[command].includes(name) && (inline === undefined || inline === 'true')) o.on.add(name);
    else if (['input', 'no-color', 'compact-warnings', 'lock', 'lock-timeout'].includes(name)) continue; // accepted, and they change nothing here
    else if (MISSING[command].includes(name)) return { missing: name };
    else return { bad: `flag provided but not defined: -${name}` };
  }
  return o;
}

export function terraform(s0: FsState, args: readonly string[], io: TerraformIo): TerraformResult {
  let s = s0;
  const [command, ...rest] = args, read: Reader = name => io.read(s, name), result = (status: number): TerraformResult => ({ state: s, status });
  if (command === undefined) { TERRAFORM_HELP[''].forEach(io.out); return result(127); }
  if (/^--?(help|h)$/.test(command) || command === 'help') { TERRAFORM_HELP[''].forEach(io.out); return result(0); }
  if (/^--?chdir\b/.test(command)) { io.err('terraform：模擬環境不支援選項 -chdir（請先用 cd 換到那個資料夾）'); return result(1); }
  const name = /^--?(version|v)$/.test(command) ? 'version' : command;
  if (!COMMANDS.includes(name)) {
    if (UNSUPPORTED.includes(name)) { io.err(`terraform：模擬環境不支援 terraform ${name}（支援：${COMMANDS.join('、')}）`); return result(1); }
    const near = COMMANDS.find(c => [...c].sort().join('') === [...name].sort().join('') || c.startsWith(name) || name.startsWith(c));
    ['Terraform has no command named ' + JSON.stringify(name) + '.' + (near ? ` Did you mean "${near}"?` : ''), '', 'To see all of Terraform\'s top-level commands, run:', '  terraform -help', ''].forEach(io.err);
    return result(1);
  }
  if (rest.some(a => /^--?(help|h)$/.test(a))) { TERRAFORM_HELP[name].forEach(io.out); return result(0); }
  const o = options(name, rest);
  if ('missing' in o) { io.err(`terraform ${name}：模擬環境不支援選項 -${o.missing}（支援的選項：terraform ${name} -help）`); return result(1); }
  if ('bad' in o) { boxLines({ severity: 'error', summary: 'Failed to parse command-line flags', detail: o.bad }).forEach(io.err); return result(1); }

  const w = new Workspace(s0, { env: io.env, vars: o.vars, read: io.read, warn: diags => say(diags) });
  const say = (diags: readonly Diag[]) => diags.forEach(d => boxLines(d, w.config).forEach(d.severity === 'error' ? io.err : io.out));
  const refreshing = (r: StateResource) => io.out(`${r.address}: Refreshing state... [id=${r.attrs.id}]`);
  const carryOut = ({ config, vars, state, plan }: Planned, file: Workspace['file'], word: 'Apply' | 'Destroy') => {
    if (!writable(s, STATE_FILE) || !writable(s, `${STATE_FILE}.backup`)) stop('Failed to save state', `open ${STATE_FILE}: permission denied`);
    const r = applyPlan(s, config, vars, file, state, plan, io.profile, io.out), { add, change, destroy } = r.counts;
    s = r.state;
    if (r.errors.length) throw new Stop(r.errors);
    io.out('');
    io.out(word === 'Destroy' ? `Destroy complete! Resources: ${destroy} destroyed.` : `Apply complete! Resources: ${add} added, ${change} changed, ${destroy} destroyed.`);
    if (word === 'Apply' && Object.keys(r.outputs).length) ['', 'Outputs:', '', ...outputLines(r.outputs)].forEach(io.out);
    return result(0);
  };

  try {
    if (o.pos.length > (MOST[name] ?? 0)) stop('Too many command line arguments', `terraform ${name} 後面${MOST[name] ? '最多接一個參數' : '只能接選項'}。-var 的值有空白時要加引號，例如 -var "name=web 1"。`);
    switch (name) {
      case 'version': {
        const v = lockedVersion(read);
        [`Terraform v${TERRAFORM_VERSION}`, 'on linux_amd64', ...v ? [`+ provider ${PROVIDER_SOURCE} v${v}`] : []].forEach(io.out);
        return result(0);
      }
      case 'init': {
        const c = w.load();
        if (!c.files.size) { ['Terraform initialized in an empty directory!', '', 'The directory has no Terraform configuration files. You may begin working', 'with Terraform immediately by creating Terraform configuration files.'].forEach(io.out); return result(0); }
        if (!writable(s, LOCK_FILE)) stop('Failed to save dependency lock file', `open ${LOCK_FILE}: permission denied`);
        s = init(s, c, o.on.has('upgrade'), io);
        ['', 'Terraform has been successfully initialized!', '', 'You may now begin working with Terraform. Try running "terraform plan" to see', 'any changes that are required for your infrastructure. All Terraform commands', 'should now work.', '',
          'If you ever set or change modules or backend configuration for Terraform,', 'rerun this command to reinitialize your working directory. If you forget, other', 'commands will detect it and remind you to do so if necessary.'].forEach(io.out);
        return result(0);
      }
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
        io.out('Success! The configuration is valid.');
        io.out('');
        return result(0);
      }
      case 'plan': {
        const { config, vars, state, plan } = w.plan(o.on.has('destroy'), 'plan', refreshing);
        planLines(plan).forEach(io.out);
        if (o.out !== undefined) {
          if (!writable(s, o.out)) stop('Failed to write plan file', `The plan file could not be written: open ${o.out}: permission denied.`);
          s = write(s, [[o.out, planFileText({ files: Object.fromEntries(config.files), read: w.used, vars: Object.fromEntries(vars), state, plan })]]);
        }
        if (o.out !== undefined) ['', RULE, '', `Saved the plan to: ${o.out}`, '', 'To perform exactly these actions, run the following command to apply:', `    terraform apply ${JSON.stringify(o.out)}`].forEach(io.out);
        else if (!isEmpty(plan)) ['', RULE, '', ...wrap('Note: You didn\'t use the -out option to save this plan, so Terraform can\'t guarantee to take exactly these actions if you run "terraform apply" now.')].forEach(io.out);
        return result(o.on.has('detailed-exitcode') && !isEmpty(plan) ? 2 : 0);
      }
      case 'apply': case 'destroy': {
        if (o.pos.length) {
          const f = w.saved(o.pos[0]), now = w.state();
          if (o.vars.length) stop('Can\'t set variables when applying a saved plan', 'The -var and -var-file options cannot be used when applying a saved plan file, because a saved plan includes the variable values that were set when it was created.');
          if (now?.serial !== f.state?.serial || now?.lineage !== f.state?.lineage) stop('Saved plan is stale', 'The given plan file can no longer be applied because the state was changed by another operation after the plan was created.');
          w.config = loadConfig(new Map(Object.entries(f.files))).config;
          return carryOut({ config: w.config, vars: new Map(Object.entries(f.vars)), state: now, plan: f.plan }, p => Object.hasOwn(f.read, p) ? { text: f.read[p] } : w.file(p), 'Apply');
        }
        const gone = name === 'destroy' || o.on.has('destroy'), p = w.plan(gone, 'apply', refreshing);
        planLines(p.plan).forEach(io.out);
        if (!isEmpty(p.plan) && !o.on.has('auto-approve')) {
          (gone ? ['', 'Do you really want to destroy all resources?', '  Terraform will destroy all your managed infrastructure, as shown above.', '  There is no undo. Only \'yes\' will be accepted to confirm.'] : ['', 'Do you want to perform these actions?', '  Terraform will perform the actions described above.', '  Only \'yes\' will be accepted to approve.']).forEach(io.out);
          ['', '  Enter a value: '].forEach(io.out);
          if (io.stdin === null) { io.err(`（模擬環境沒有鍵盤可以回答；請寫成 echo yes | terraform ${name}，或加上 -auto-approve）`); return result(1); }
          if (io.stdin.split('\n')[0].trim() !== 'yes') { io.out(gone ? 'Destroy cancelled.' : 'Apply cancelled.'); return result(1); }
        }
        return carryOut(p, w.file, gone ? 'Destroy' : 'Apply');
      }
      case 'output': return output(w.state(), o, io, result);
      default: {
        if (!o.pos.length) { stateLines(w.state()).forEach(io.out); return result(0); }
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

function init(s: FsState, c: Config, upgrade: boolean, io: TerraformIo): FsState {
  const read: Reader = name => io.read(s, name);
  ['Initializing the backend...', 'Initializing provider plugins...'].forEach(io.out);
  const source = c.provider?.source ?? 'hashicorp/egret', wants = c.provider?.constraint, locked = upgrade ? undefined : lockedVersion(read);
  const bad = (why: string) => stop('Failed to query available provider packages', `Could not retrieve the list of available versions for provider ${source}: ${why}`);
  if (!c.provider && !c.resources.size && !c.region) return s;
  if (source !== PROVIDER_SOURCE) return bad(c.provider ? `the provider registry does not have a provider named ${source}（模擬環境只有 ${PROVIDER_SOURCE}）`
    : `the provider registry registry.terraform.io does not have a provider named registry.terraform.io/hashicorp/egret\n\n設定裡沒有 required_providers，Terraform 就猜它是 hashicorp/egret。請在 terraform 區塊的 required_providers 寫明 source = "${PROVIDER_SOURCE}"。`);
  if (meets('1.0.0', wants) === undefined) return stop('Invalid version constraint', `This string does not use correct version constraint syntax: "${wants}".`);
  if (locked && !meets(locked, wants)) return bad(`locked provider ${source} ${locked} does not match configured version constraint ${wants}; must use terraform init -upgrade to allow selection of new versions`);
  const version = locked ?? newestFor(wants) ?? bad(`no available releases match the given constraints ${wants}`);
  io.out(locked ? `- Reusing previous version of ${source} from the dependency lock file` : `- Finding ${wants ? `${source} versions matching "${wants}"` : `latest version of ${source}`}...`);
  const had = 'text' in read(pluginFile(version)), text = lockText(version, wants), before = read(LOCK_FILE);
  if (had) io.out(`- Using previously-installed ${source} v${version}`);
  else [`- Installing ${source} v${version}...`, `- Installed ${source} v${version} (self-signed, key ID ${signature()})`, 'Partner and community providers are signed by their developers.', 'If you\'d like to know more about provider signing, you can read about it here:', 'https://developer.hashicorp.com/terraform/cli/plugins/signing'].forEach(io.out);
  if ('error' in before) ['Terraform has created a lock file .terraform.lock.hcl to record the provider', 'selections it made above. Include this file in your version control repository', 'so that Terraform can guarantee to make the same selections by default when', 'you run "terraform init" in the future.'].forEach(io.out);
  else if (before.text !== text) ['Terraform has made some changes to the provider dependency selections recorded', 'in the .terraform.lock.hcl file. Review those changes and commit them to your', 'version control system if they represent changes you intended to make.'].forEach(io.out);
  return write(s, [...had ? [] : [[pluginFile(version), '（模擬環境：provider 的程式檔，真實的檔案有幾十 MB。）\n'] as const], ...'text' in before && before.text === text ? [] : [[LOCK_FILE, text] as const]]);
}

function output(state: TfState | null, o: Options, io: TerraformIo, result: (status: number) => TerraformResult): TerraformResult {
  const outputs = state?.outputs ?? {}, name = o.pos[0], json = (v: Value) => ({ sensitive: false, type: typeJson(v), value: v });
  if (name !== undefined && !Object.hasOwn(outputs, name)) stop(`Output "${name}" not found`, 'The output variable requested could not be found in the state file. If you recently added this to your configuration, be sure to run `terraform apply`, since the state won\'t be updated with new output variables until that command is run.');
  if (name === undefined && o.on.has('raw')) stop('Output name required', 'You must give the name of a single output value when using the -raw option.');
  if (o.on.has('json')) { JSON.stringify(name === undefined ? Object.fromEntries(Object.entries(outputs).map(([k, v]) => [k, json(v)])) : outputs[name], null, 2).split('\n').forEach(io.out); return result(0); }
  if (name === undefined) {
    if (Object.keys(outputs).length) outputLines(outputs).forEach(io.out);
    else boxLines({ severity: 'warning', summary: 'No outputs found', detail: 'The state file either has no outputs defined, or all the defined outputs are empty. Please define an output in your configuration with the `output` keyword and run `terraform refresh` for it to become available.' }).forEach(io.out);
    return result(0);
  }
  if (!o.on.has('raw')) { formatValue(outputs[name]).split('\n').forEach(io.out); return result(0); }
  const text = convert(outputs[name], 'string');
  if ('error' in text) return stop('Unsupported value for raw output', `The -raw option only supports strings, numbers, and boolean values, but output value "${name}" is ${Array.isArray(outputs[name]) ? 'tuple' : 'object'}.\n\nUse the -json option for machine-readable representations of output values that have complex types.`);
  io.raw(String(text.value));
  return result(0);
}
