import type { FsState } from './fs';
import type { Diag } from './hcl-lex';
import type { Config } from './tf-config';
import { partsOf, placedResources } from './tf-graph';
import { resourcesIn } from './tf-network';
import { post, storeState, type Store } from './tf-backend';
import { STATE_FILE, stateText, writable, write, type StateResource, type TfState } from './tf-state';
import { Stop, stop, type Workspace } from './tf-workspace';

/*
 * Engine stage E43 (docs/curriculum/CLD0_E43_STATE.md §2): terraform state list, mv, rm and pull, and terraform import —
 * what changes the state without changing anything in the cloud. Texts and statuses: hashicorp/terraform v1.17.3,
 * internal/command/state_*.go and import.go.
 */
export interface Printer { out(line: string): void; err(line: string): void }
export interface Outcome { state: FsState; status: number }
export const STATE_COMMANDS = ['list', 'mv', 'rm', 'pull'] as const;
const NO_STATE = ['No state file was found!', '', 'State management commands require a state file. Run this command', 'in a directory where Terraform has been run or use the -state flag', 'to point the command to a specific state location.'];
const RESERVED = ['count', 'each', 'local', 'path', 'self', 'terraform', 'var', 'template', 'lazy', 'arg'];

/** An address of a module or a resource. The simulation has no count and no for_each, so there are no instance keys. */
type Address = { address: string; module: string } | { address: string; type: string; name: string; module?: string };
const isResource = (a: Address): a is Extract<Address, { type: string }> => 'type' in a;
function invalid(text: string, detail: string, where?: string): never { throw new Stop([{ severity: 'error', summary: 'Invalid address', detail, at: { file: where ?? '', line: 1, col: 1 }, ...where ? { source: text } : {} }]); }
function addressOf(text: string, where?: string): Address {
  const bad = (detail: string) => invalid(text, detail, where);
  if (/\[/.test(text)) return stop(`模擬環境不支援 ${text} 裡的索引`, '模擬環境沒有 count 與 for_each，所以每個資源只有一個，位址後面不用加 [0] 或 ["名稱"]。');
  const all = text.split('.');
  if (all.some(x => !/^[A-Za-z_][\w-]*$/.test(x))) return bad('A resource address is written as TYPE.NAME, with module.NAME in front for a resource of a module.');
  const inModule: string[] = [];
  while (all[0] === 'module') { if (all.length < 2) return bad('Prefix "module." must be followed by a module name.'); inModule.push(...all.splice(0, 2)); }
  if (!all.length) return { address: text, module: text };
  if (RESERVED.includes(all[0])) return bad(`The keyword "${all[0]}" is reserved and cannot be used to target a resource address. If you are targeting a resource type that uses a reserved keyword, please prefix your address with "resource.".`);
  if (all.length < 2) return bad('Resource specification must include a resource type and name.');
  if (all.length > 2) return bad(all.length === 3 ? 'Resource instance key must be given in square brackets.' : 'Unexpected extra operators after address.');
  return { address: text, type: all[0], name: all[1], ...inModule.length ? { module: inModule.join('.') } : {} };
}
const inside = (address: string, module: string) => address.startsWith(`${module}.`);
const matching = (s: TfState, a: Address) => s.resources.map(r => r.address).filter(x => isResource(a) ? x === a.address : inside(x, a.module)).sort();

/** Saves a state that a command has changed; the one before goes into a file with the time in its name (a server keeps none). */
function save(s: FsState, store: Store, old: TfState, resources: readonly StateResource[]): FsState {
  if (store.type === 'http') return post(s, store, { ...old, resources }, old);
  const backup = `${STATE_FILE}.${s.clock?.now ?? 0}.backup`;
  for (const name of [STATE_FILE, backup]) if (!writable(s, name)) stop('Failed to save state', `open ${name}: permission denied`);
  return write(s, [[backup, stateText(old)], [STATE_FILE, stateText({ ...old, resources, serial: old.serial + 1 })]]);
}

/** Runs with the state's lock held: terraform.ts. */
export type Holding = (operation: string, run: (s: FsState) => Outcome) => Outcome;
const loading = (why: string) => [...`Error loading the state: ${why}`.split('\n'), '', 'Please ensure that your Terraform state exists and that you\'ve', 'configured it properly. You can use the "-state" flag to point', 'Terraform at another state file.'];

export function stateCommand(s0: FsState, w: Workspace, command: typeof STATE_COMMANDS[number], args: readonly string[], dry: boolean, io: Printer, holding: Holding): Outcome {
  if (command === 'mv' && args.length !== 2) stop('Required argument missing', 'Exactly two arguments expected: the source and destination addresses.');
  if (command === 'rm' && !args.length) stop('Required argument missing', 'At least one address is required.');
  const failed = (why: string): Outcome => { loading(why).forEach(io.err); return { state: s0, status: 1 }; }, writes = command === 'mv' || command === 'rm';
  try { w.store(); } catch (e) {
    if (!writes || !(e instanceof Stop) || e.diags.length !== 1 || e.diags[0].at) throw e;
    return failed([e.diags[0].summary, e.diags[0].detail].filter(Boolean).join(': ')); // these two put every error of the backend into their own words
  }
  const got = w.fetch();
  if ('failed' in got) return failed(got.failed);
  return writes ? holding(`state-${command}`, s => run(s, w, command, args, dry, io)) : run(s0, w, command, args, dry, io);
}
function run(s: FsState, w: Workspace, command: typeof STATE_COMMANDS[number], args: readonly string[], dry: boolean, io: Printer): Outcome {
  const done = (status: number, state = s): Outcome => ({ state, status }), error = (summary: string, detail: string): Diag => ({ severity: 'error', summary, detail });
  const state = w.state(), store = w.store();
  if (command === 'pull') { if (state) stateText(state).split('\n').forEach(io.out); return done(0); } // the file's text and one more line end
  if (!state) { NO_STATE.forEach(io.err); return done(1); }
  switch (command) {
    case 'list': {
      const found = args.length ? args.flatMap(text => {
        const a = addressOf(text), all = matching(state, a);
        if (!all.length) stop(`Unknown ${isResource(a) ? 'resource' : 'module'}`, isResource(a) ? `The current state contains no resource ${text}. If you've just added this resource to the configuration, you must run "terraform apply" first to create the resource's entry in the state.`
          : `The current state contains no module at ${text}. If you've just added this module to the configuration, you must run "terraform apply" first to create the module's entry in the state.`);
        return all;
      }) : state.resources.map(r => r.address).sort();
      found.forEach(io.out);
      return done(0);
    }
    case 'rm': {
      const gone = args.flatMap(text => matching(state, addressOf(text))), what = new Set(gone);
      gone.forEach(a => io.out(`${dry ? 'Would remove' : 'Removed'} ${a}`));
      if (dry) { if (!gone.length) io.out('Would have removed nothing.'); return done(0); }
      if (!gone.length) stop('Invalid target address', 'No matching objects found. To view the available instances, use "terraform state list". Please modify the address to reference a specific instance.');
      const next = save(s, store, state, state.resources.filter(r => !what.has(r.address)));
      io.out(`Successfully removed ${gone.length} resource instance(s).`);
      return done(0, next);
    }
    default: return move(s, store, state, addressOf(args[0]), addressOf(args[1]), dry, io, done, error);
  }
}

function move(s: FsState, store: Store, state: TfState, from: Address, to: Address, dry: boolean, io: Printer, done: (status: number, state?: FsState) => Outcome, error: (summary: string, detail: string) => Diag): Outcome {
  const sources = matching(state, from), cannot = `Cannot move ${from.address}`;
  if (!sources.length) stop('Invalid source address', `${cannot}: does not match anything in the current state.`);
  if (!isResource(from) && isResource(to)) stop('Invalid target address', `${cannot} to ${to.address}: the target must also be a module.`);
  if (isResource(from) && !isResource(to)) stop('Invalid target address', `${cannot} to ${to.address}: the target must also be a resource instance.`);
  const taken = matching(state, to), wrong: Diag[] = [];
  if (!isResource(to) && taken.length) {
    ['Error moving state: destination module already exists', '', 'Please ensure your addresses and state paths are valid. No', 'state was persisted. Your existing states are untouched.'].forEach(io.err);
    return done(1);
  }
  if (isResource(from) && isResource(to)) {
    if (from.type !== to.type) wrong.push(error('Invalid state move request', `${cannot} to ${to.address}: resource types don't match.`));
    if (taken.length) wrong.push(error('Invalid target address', `Cannot move to ${to.address}: there is already a resource instance at that address in the current state.`));
  }
  if (wrong.length) throw new Stop(wrong);
  io.out(`${dry ? 'Would move' : 'Move'} "${from.address}" to "${to.address}"`);
  if (dry) return done(0);
  const moved = new Set(sources), named = (address: string) => { const { type, name } = partsOf(address); return { address, type, name }; };
  const next = save(s, store, state, state.resources.map(r => ({
    ...r, ...moved.has(r.address) ? named(to.address + r.address.slice(from.address.length)) : {},
    dependencies: r.dependencies.some(d => moved.has(d)) ? [] : r.dependencies, // Terraform drops them, and the next apply writes them again
  })));
  io.out('Successfully moved 1 object(s).');
  return done(0, next);
}

function resourceAddress(text: string, io: Printer) {
  const where = '<import-address>';
  try {
    const a = addressOf(text, where);
    return isResource(a) ? a : invalid(text, 'A resource instance address is required here. The module path must be followed by a resource instance specification.', where);
  } catch (e) { ['For information on valid syntax, see:', 'https://developer.hashicorp.com/terraform/cli/state/resource-addressing'].forEach(io.out); throw e; }
}
/** terraform import: an object that the account already has becomes the resource of an address. */
export function importCommand(s0: FsState, w: Workspace, args: readonly string[], io: Printer, holding: Holding): Outcome {
  if (args.length !== 2) stop('Wrong number of arguments', 'The import command expects two arguments: ADDR and ID.');
  const [text, id] = args, a = resourceAddress(text, io);
  const c = w.root();
  if (!c.files.size) stop('No Terraform configuration files', `The directory ${s0.cwd} does not contain any Terraform configuration files (.tf or .tf.json). To specify a different configuration directory, use the -config="..." command line option.`);
  const config = w.load(), at = placedResources(config).get(a.address);
  if (a.module && !config.modules?.has(a.module.split('.').slice(1).join('.'))) stop('Import to non-existent module', `${a.module} is not defined in the configuration. Please add configuration for this module before importing into it.`);
  if (!at) {
    [`Error: resource address "${a.address}" does not exist in the configuration.`, '', `Before importing this resource, please create its configuration in ${a.module ?? 'the root module'}. For example:`, '', `resource "${a.type}" "${a.name}" {`, '  # (resource arguments)', '}', ''].forEach(io.err);
    return { state: s0, status: 1 };
  }
  return holding('OperationTypeInvalid', s => bring(s, w, config, a, id, io));
}
function bring(s: FsState, w: Workspace, config: Config, a: ReturnType<typeof resourceAddress>, id: string, io: Printer): Outcome {
  w.ready(config);
  const state = w.state(), store = w.store();
  if (state?.resources.some(r => r.address === a.address)) stop('Resource already managed by Terraform', `Terraform is already managing a remote object for ${a.address}. To import to this address you must first remove the existing object from the state.`);
  [`Importing from ID "${id}"...`, 'Import prepared!'].forEach(l => io.out(`${a.address}: ${l}`));
  io.out(`  Prepared ${a.type} for import`);
  io.out(`${a.address}: Refreshing state... [id=${id}]`);
  const attrs = resourcesIn(s)[a.type].read(s, { id });
  if (!attrs) return stop('Cannot import non-existent remote object', `While attempting to import an existing object to "${a.address}", the provider detected that no object exists with the given id. Only pre-existing objects can be imported; check that the id is correct and that it is associated with the provider's configured region or endpoint, or use "terraform apply" to create a new remote object for this resource.`);
  if (store.type === 'local') for (const name of [STATE_FILE, `${STATE_FILE}.backup`]) if (!writable(s, name)) stop('Failed to save state', `open ${name}: permission denied`);
  const next = storeState(s, store, state, { outputs: state?.outputs ?? {}, ...state?.sensitive ? { sensitive: state.sensitive } : {}, resources: [...state?.resources ?? [], { address: a.address, type: a.type, name: a.name, attrs, dependencies: [] }] });
  ['', 'Import successful!', '', 'The resources that were imported are shown above. These resources are now in', 'your Terraform state and will henceforth be managed by Terraform.', ''].forEach(io.out);
  return { state: next, status: 0 };
}
