import type { FsState } from './fs';
import { configsOf, placeOf } from './tf-graph';
import { installModules, providerOf } from './tf-module';
import { PROVIDER_SOURCE } from './tf-provider';
import { LOCK_FILE, lockedVersion, lockText, meets, newestFor, pluginFile, signature, writable, write, type Reader } from './tf-state';
import { loadState, savedBackend, storeOf } from './tf-backend';
import { HclFault } from './hcl-lex';
import { setUpBackend, type Asking, type InitMode } from './terraform-backend';
import { Stop, stop, type Workspace } from './tf-workspace';

/*
 * Engine stage E42 (docs/curriculum/CLD0_E42_TERRAFORM.md §2, §5): terraform init — the provider under .terraform/ and the
 * version in .terraform.lock.hcl. E43 (docs/curriculum/CLD0_E43_STATE.md §3, §4): the backend and the modules before it.
 */
const DONE = ['', 'Terraform has been successfully initialized!', '', 'You may now begin working with Terraform. Try running "terraform plan" to see', 'any changes that are required for your infrastructure. All Terraform commands', 'should now work.', '',
  'If you ever set or change modules or backend configuration for Terraform,', 'rerun this command to reinitialize your working directory. If you forget, other', 'commands will detect it and remind you to do so if necessary.'];
const EMPTY = ['Terraform initialized in an empty directory!', '', 'The directory has no Terraform configuration files. You may begin working', 'with Terraform immediately by creating Terraform configuration files.'];

/** keep: told about the state after each step, since a later step may fail. */
export function init(s0: FsState, w: Workspace, mode: InitMode, io: Asking, keep: (s: FsState) => void): FsState {
  if (mode.migrate && mode.reconfigure) stop('Invalid init options', 'The -migrate-state and -reconfigure options are mutually-exclusive.');
  const c = w.root(), read = w.read, { upgrade } = mode, out = io.out;
  let s = s0;
  if (!c.files.size) { EMPTY.forEach(out); return s; }
  w.version(c);
  if (!writable(s, LOCK_FILE)) stop('Failed to save dependency lock file', `open ${LOCK_FILE}: permission denied`);
  out('Initializing the backend...');
  const wrong = backendStep(() => {
    const r = setUpBackend(s, c, read, mode, io);
    s = r.state;
    keep(s);
    if (r.said) out('');
  });
  if (!wrong && c.backend) {
    const got = loadState(s, storeOf(savedBackend(name => w.readAt(s, name))!, io.env), read);
    if ('failed' in got) stop(`Error loading state: ${got.failed}`);
  }
  const modules = installModules(s, read, c, upgrade, out);
  w.check(modules.diags);
  keep(s = write(s, modules.files));
  if (wrong) throw wrong;
  w.version(c);
  out('Initializing provider plugins...');
  const next = write(s, providerFiles(w, upgrade, read, out));
  DONE.forEach(out);
  return next;
}

/** What is wrong with the backend is shown after the modules have been installed; a question that nobody answers ends init at once. */
function backendStep(run: () => void): Stop | undefined {
  try { run(); return undefined; } catch (e) {
    if (e instanceof HclFault) return new Stop([e.diag]);
    if (e instanceof Stop && e.diags.length) return e;
    throw e;
  }
}

function providerFiles(w: Workspace, upgrade: boolean, read: Reader, out: (line: string) => void): (readonly [string, string])[] {
  const c = w.config!, of = providerOf(c);
  if (!of) return [];
  const { source, constraint: wants, silent } = of, locked = upgrade ? undefined : lockedVersion(read);
  const bad = (why: string) => stop('Failed to query available provider packages', `Could not retrieve the list of available versions for provider ${source}: ${why}`);
  if (source !== PROVIDER_SOURCE) return bad(!silent ? `the provider registry does not have a provider named ${source}（模擬環境只有 ${PROVIDER_SOURCE}）`
    : `the provider registry registry.terraform.io does not have a provider named registry.terraform.io/hashicorp/egret\n\n${silent.within ? `模組 ${placeOf(silent)}（${silent.within.dir}）沒有 required_providers` : '設定裡沒有 required_providers'}，Terraform 就猜它是 hashicorp/egret。請在${silent.within ? '模組自己的' : ''} terraform 區塊的 required_providers 寫明 source = "${PROVIDER_SOURCE}"。`);
  const malformed = configsOf(c).find(x => x.provider?.constraint !== undefined && meets('1.0.0', x.provider.constraint) === undefined);
  if (malformed) return stop('Invalid version constraint', `This string does not use correct version constraint syntax: "${malformed.provider!.constraint}".`);
  if (locked && !meets(locked, wants)) return bad(`locked provider ${source} ${locked} does not match configured version constraint ${wants}; must use terraform init -upgrade to allow selection of new versions`);
  const version = locked ?? newestFor(wants) ?? bad(`no available releases match the given constraints ${wants}`);
  out(locked ? `- Reusing previous version of ${source} from the dependency lock file` : `- Finding ${wants ? `${source} versions matching "${wants}"` : `latest version of ${source}`}...`);
  const had = 'text' in read(pluginFile(version)), text = lockText(version, wants), before = read(LOCK_FILE);
  if (had) out(`- Using previously-installed ${source} v${version}`);
  else [`- Installing ${source} v${version}...`, `- Installed ${source} v${version} (self-signed, key ID ${signature()})`, 'Partner and community providers are signed by their developers.', 'If you\'d like to know more about provider signing, you can read about it here:', 'https://developer.hashicorp.com/terraform/cli/plugins/signing'].forEach(out);
  if ('error' in before) ['Terraform has created a lock file .terraform.lock.hcl to record the provider', 'selections it made above. Include this file in your version control repository', 'so that Terraform can guarantee to make the same selections by default when', 'you run "terraform init" in the future.'].forEach(out);
  else if (before.text !== text) ['Terraform has made some changes to the provider dependency selections recorded', 'in the .terraform.lock.hcl file. Review those changes and commit them to your', 'version control system if they represent changes you intended to make.'].forEach(out);
  return [...had ? [] : [[pluginFile(version), '（模擬環境：provider 的程式檔，真實的檔案有幾十 MB。）\n'] as const], ...'text' in before && before.text === text ? [] : [[LOCK_FILE, text] as const]];
}
