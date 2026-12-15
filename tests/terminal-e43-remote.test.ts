import { describe, expect, it } from 'vitest';
import { machineState } from '@/lib/terminal/lesson';
import { tf, unbox } from './support/terraform-fixture';
import { DEV_URL, HOST, http, keptAt, LOCKING, LOGIN, PASSWORD, REMOTE, remoteIds, remoteLab, remoteState } from './support/terraform-remote-fixture';
import { APPLY, FILES, idsOf, INIT, put, stateLab, stateOf, summary, textOf, tfs } from './support/terraform-state-fixture';

/*
 * Engine stage E43b (docs/curriculum/CLD0_E43_STATE.md §4, §5): a state on a server — the backend "http" block, terraform
 * init's questions and the moves of a state. Texts and order: hashicorp/terraform v1.17.3, internal/command/meta_backend.go,
 * meta_backend_migrate.go, meta_backend_errors.go and internal/backend/remote-state/http.
 */
const YES = 'echo yes | terraform init', QUESTION = 'Do you want to copy existing state to the new backend?';
const CONFIGURED = ['Successfully configured the backend "http"! Terraform will automatically', 'use this backend unless the backend configuration changes.'];
const err = (l: { err: string[] }) => unbox(l.err).join(' ').replace(/ +/g, ' ').trim();
/** dev applied with a local state; then the backend block is written. */
const local = tfs(remoteLab(FILES), INIT, APPLY).state, written = put(local, 'dev/backend.tf', REMOTE['dev/backend.tf']);
const remote = tfs(remoteLab(), LOGIN, INIT, APPLY).state;
const moved = tfs(written, LOGIN, YES);

describe('a backend block', () => {
  it('needs init before any command that reads the state, and says why', () => {
    const s = tfs(written, 'terraform plan', APPLY, 'terraform output', 'terraform show', 'terraform state list', 'terraform state pull', 'terraform import egret_keypair.me mei-laptop', 'terraform force-unlock 1', 'terraform validate', 'terraform fmt');
    expect(unbox(s.log[0].err).slice(0, 3)).toEqual(['Error: Backend initialization required, please run "terraform init"', '', 'Reason: Initial configuration of the requested backend "http"']);
    expect(err(s.log[0])).toContain('Changes to backend configurations require reinitialization. This allows Terraform to set up the new configuration, copy existing state, etc. Please run "terraform init" with either the "-reconfigure" or "-migrate-state" flags to use the current configuration.');
    for (const l of s.log.slice(0, 8)) { expect(unbox(l.err)[0]).toBe('Error: Backend initialization required, please run "terraform init"'); expect(l.status).toBe(1); expect(l.out).toEqual([]); }
    expect(s.log.slice(8).map(l => l.status)).toEqual([0, 0]);
    const mv = tfs(written, 'terraform state rm egret_keypair.me').last;
    expect(mv.err[0]).toBe('Error loading the state: Backend initialization required, please run "terraform init": Reason: Initial configuration of the requested backend "http"');
    expect(mv.err.slice(-3)).toEqual(['Please ensure that your Terraform state exists and that you\'ve', 'configured it properly. You can use the "-state" flag to point', 'Terraform at another state file.']);
  });
  it('without a local state is configured without a question, and the first apply writes the state there', () => {
    const s = tfs(remoteLab(), LOGIN, INIT, APPLY, 'terraform plan', 'terraform output ip');
    expect(s.log[1].out.slice(0, 6)).toEqual(['Initializing the backend...', '', ...CONFIGURED, '', 'Initializing modules...']);
    expect(s.log[1].out.join('\n')).not.toContain(QUESTION);
    expect(remoteState(s.state)).toMatchObject({ version: 4, serial: 1, outputs: { ip: { value: '198.51.100.20' } } });
    expect(remoteIds(s.state)).toEqual({ 'egret_keypair.me': 'mei-laptop', 'module.web.egret_static_ip.main': '198.51.100.20', 'module.web.egret_vm.main': 'vm-0001' });
    expect(textOf(s.state, 'dev/terraform.tfstate')).toBeUndefined();
    expect(textOf(s.state, 'dev/terraform.tfstate.backup')).toBeUndefined();
    expect(summary(s.log[3].out)).toMatch(/^No changes\./);
    expect(s.log[4].out).toEqual(['"198.51.100.20"']);
  });
  it('is remembered under .terraform with what the files say, so a password in a file is there in plain text', () => {
    const s = tfs(remoteLab({ ...FILES, 'dev/backend.tf': http({ ...LOCKING, username: 'mei', password: PASSWORD }) }), INIT);
    const kept = JSON.parse(textOf(s.state, 'dev/.terraform/terraform.tfstate')!);
    expect(kept).toMatchObject({ version: 3, terraform_version: '1.17.3', backend: { type: 'http', config: { address: DEV_URL, lock_address: `${DEV_URL}/lock`, username: 'mei', password: PASSWORD, retry_max: null } } });
    expect(Number.isInteger(kept.backend.hash)).toBe(true);
    expect(textOf(remote, 'dev/.terraform/terraform.tfstate')).not.toContain(PASSWORD);
    expect(JSON.parse(textOf(remote, 'dev/.terraform/terraform.tfstate')!).backend.config).toMatchObject({ username: null, password: null });
    expect(tfs(s.state, INIT).last.out.slice(0, 2)).toEqual(['Initializing the backend...', 'Initializing modules...']); // nothing changed, nothing said
  });
  it('is read by every command that reads a state, and state pull prints it', () => {
    const s = tfs(remote, 'terraform state list', 'terraform state pull', 'terraform show', 'terraform output -json ip', 'ls -a');
    expect(s.log[0].out).toEqual(['egret_keypair.me', 'module.web.egret_static_ip.main', 'module.web.egret_vm.main']);
    expect(s.log[1].out.join('\n')).toBe(`${keptAt(remote)!.text}`);
    expect(s.log[2].out[0]).toBe('# egret_keypair.me:');
    expect(s.log[3].out).toEqual(['"198.51.100.20"']);
    expect(s.log[4].out.join(' ')).not.toContain('tfstate');
  });
  it('raises the serial with each change, and state mv and rm leave no backup file', () => {
    const s = tfs(remote, 'terraform apply -auto-approve -var x=1', 'terraform state mv module.web module.site', 'terraform state rm egret_keypair.me', 'ls -a');
    expect(s.log[0].status).toBe(1); // an unknown variable: nothing is written
    expect(remoteState(s.state).serial).toBe(remoteState(remote).serial + 2);
    expect(remoteState(s.state).lineage).toBe(remoteState(remote).lineage);
    expect(Object.keys(remoteIds(s.state))).toEqual(['module.site.egret_static_ip.main', 'module.site.egret_vm.main']);
    expect(s.log[3].out.join(' ')).not.toContain('backup');
    const settled = tfs(remote, APPLY).state; // the VM's address has changed since it was created: one apply writes that down
    expect(keptAt(tfs(settled, APPLY).state)).toEqual(keptAt(settled)); // no changes: the same text
  });
  it('is destroyed and imported into like a local one', () => {
    const s = tfs(remote, 'terraform state rm module.web.egret_static_ip.main', 'terraform import module.web.egret_static_ip.main 198.51.100.20', 'terraform plan', 'terraform destroy -auto-approve', 'terraform state list', 'terraform state pull');
    expect(s.log[1].out).toContain('Import successful!');
    expect(summary(s.log[2].out)).toMatch(/^No changes\./);
    expect(s.log[3].out.at(-1)).toBe('Destroy complete! Resources: 3 destroyed.');
    expect(s.log[4]).toEqual({ out: [], err: [], status: 0 });
    expect(remoteState(s.state)).toMatchObject({ resources: [], outputs: {} });
    expect(tfs(remoteLab(), LOGIN, INIT, 'terraform state pull', 'terraform state list').log.slice(2)).toMatchObject([{ out: [], err: [], status: 0 }, { status: 1, err: ['No state file was found!', '', 'State management commands require a state file. Run this command', 'in a directory where Terraform has been run or use the -state flag', 'to point the command to a specific state location.'] }]);
  });
  it('takes a saved plan, and refuses it after the state has changed', () => {
    const s = tfs(remoteLab(), LOGIN, INIT, 'terraform plan -out=first.tfplan', 'terraform apply first.tfplan', 'terraform apply first.tfplan');
    expect(s.log[3].out.filter(l => l.startsWith('Apply complete'))).toEqual(['Apply complete! Resources: 3 added, 0 changed, 0 destroyed.']);
    expect(err(s.log[4])).toContain('Error: Saved plan is stale');
    expect(Object.keys(remoteIds(s.state))).toHaveLength(3);
    const elsewhere = tfs(put(tfs(remoteLab(), LOGIN, INIT, 'terraform plan -out=p').state, 'dev/backend.tf', ''), 'terraform apply p'); // the plan knows its own backend
    expect(elsewhere.last.status).toBe(0);
    expect(Object.keys(remoteIds(elsewhere.state))).toHaveLength(3);
  });
});

describe('what a backend block may say', () => {
  const said = (files: Record<string, string>, ...before: string[]) => { const s = tfs(remoteLab({ ...FILES, ...files }), ...before, INIT); return { text: err(s.last), status: s.last.status, state: s.state }; };
  it('no variables and no expressions with names', () => {
    const s = said({ 'dev/backend.tf': `${http({ address: 'var.url' })}\nvariable "url" {\n  default = "x"\n}\n` });
    expect(s.text).toContain('Error: Variables not allowed on backend.tf line 3, in terraform: 3: address = var.url Variables may not be used here.');
    expect(s.status).toBe(1);
  });
  it('an address, from the file or from TF_HTTP_ADDRESS, that is a web address', () => {
    expect(said({ 'dev/backend.tf': http() }).text).toBe('Error: address argument is required');
    expect(said({ 'dev/backend.tf': http({ address: 'state/dev' }) }).text).toBe('Error: address must be HTTP or HTTPS');
    expect(said({ 'dev/backend.tf': http({ ...LOCKING, lock_address: 'lock' }) }).text).toBe('Error: lock_address must be HTTP or HTTPS');
    expect(said({ 'dev/backend.tf': http({ ...LOCKING, unlock_address: 'lock' }) }).text).toBe('Error: unlock_address must be HTTP or HTTPS');
    const env = tfs(remoteLab({ ...FILES, 'dev/backend.tf': http() }), LOGIN, `export TF_HTTP_ADDRESS=${DEV_URL}`, INIT, APPLY);
    expect(env.last.status).toBe(0);
    expect(Object.keys(remoteIds(env.state))).toHaveLength(3);
  });
  it('only arguments that exist, and the simulation names the ones it does not have', () => {
    expect(said({ 'dev/backend.tf': http({ adress: DEV_URL }) }).text).toContain('Error: Unsupported argument on backend.tf line 3, in terraform: 3: adress = "https://state.shirasagi.example/lighthouse/dev" An argument named "adress" is not expected here.');
    expect(said({ 'dev/backend.tf': http({ ...LOCKING, lock_method: 'POST' }) }).text).toMatch(/模擬環境不支援 lock_method.* on backend\.tf line 6/);
    expect(said({ 'dev/backend.tf': http({ address: 'https://gitlab.example/state/dev' }) }).text).toMatch(/模擬環境不支援 https:\/\/gitlab\.example\/state\/dev/);
    expect(said({ 'dev/backend.tf': 'terraform {\n  backend "s3" {\n    bucket = "x"\n  }\n}\n' }).text).toMatch(/模擬環境不支援 backend "s3".* on backend\.tf line 2/);
    expect(said({ 'dev/backend.tf': 'terraform {\n  backend "htpp" {\n  }\n}\n' }).text).toContain('Error: The backend "htpp" could not be found. This is the backend specified in your Terraform configuration file.');
    const type = tfs(remoteLab(), LOGIN, INIT).state, v = tfs(put(type, 'dev/backend.tf', 'terraform {\n  backend "htpp" {\n  }\n}\n'), 'terraform validate').last;
    expect(err(v)).toContain('Error: Unsupported backend type on backend.tf line 2, in terraform: 2: backend "htpp" { There is no backend type named "htpp".');
    expect(said({ 'dev/backend.tf': `${http(LOCKING)}${http(LOCKING)}` }).text).toContain('Error: Duplicate \'backend\' configuration block');
    expect(said({ 'modules/web/main.tf': `${http(LOCKING)}${FILES['modules/web/main.tf']}` }).text).toMatch(/模擬環境不支援模組裡的 backend/);
  });
  it('below the tf-state profile it is still named as not simulated', () => {
    const below = tf({ 'main.tf': http(LOCKING) }, INIT, 'terraform init -migrate-state', 'terraform force-unlock 1');
    expect(err(below.log[0])).toContain('模擬環境不支援 backend');
    expect(below.log[1].err.join()).toContain('模擬環境不支援選項 -migrate-state');
    expect(below.log[2].err.join()).toContain('模擬環境不支援 terraform force-unlock');
    const lab = { ...remoteLab(), profile: 'terraform' as const };
    const { cloud, ...rest } = lab, { states: _s, ...account } = cloud!;
    void _s;
    const s = machineState({ ...rest, cloud: account });
    expect(s.cloud?.states).toBeUndefined();
  });
});

describe('the server', () => {
  const REQUIRES = 'HTTP remote state endpoint requires auth', INVALID = 'HTTP remote state endpoint invalid auth';
  it('wants the user name and the password, and each command says so in its own words', () => {
    const anon = tfs(remote, 'unset TF_HTTP_USERNAME TF_HTTP_PASSWORD', 'terraform plan', 'terraform output', 'terraform show', 'terraform state list', 'terraform state rm egret_keypair.me', 'terraform state pull', 'terraform force-unlock -force 1');
    expect(anon.log.slice(1).map(l => l.status)).toEqual([1, 1, 1, 1, 1, 1, 1]);
    expect(err(anon.log[1])).toBe(`Error: error loading state: ${REQUIRES}`);
    expect(err(anon.log[2])).toBe(`Error: Failed to load state: ${REQUIRES}`);
    expect(err(anon.log[3])).toBe(`Error: Failed to load state manager: ${REQUIRES}`);
    for (const i of [4, 5, 6]) expect(anon.log[i].err[0]).toBe(`Error loading the state: ${REQUIRES}`);
    expect(anon.log[7].err).toEqual([`Failed to load state: ${REQUIRES}`]);
    expect(anon.state.cloud).toEqual(remote.cloud);
    const wrong = tfs(remote, 'export TF_HTTP_PASSWORD=FAKE-wrong', 'terraform plan');
    expect(err(wrong.last)).toBe(`Error: error loading state: ${INVALID}`);
  });
  it('is asked during init, and a state that cannot be moved stays where it is', () => {
    const s = tfs(remoteLab(), INIT);
    expect(err(s.last)).toBe(`Error: Error loading state: ${REQUIRES}`);
    expect(s.last.out).toEqual(['Initializing the backend...', '', ...CONFIGURED, '']);
    expect(s.last.status).toBe(1);
    const copy = tfs(written, YES); // there is a state to move: the new place must answer first
    expect(err(copy.last)).toContain(`Error: Error loading state: ${REQUIRES} Terraform failed to load the default state from the "http" backend. State migration cannot occur unless the state can be loaded.`);
    expect(textOf(copy.state, 'dev/terraform.tfstate')).toBe(textOf(written, 'dev/terraform.tfstate'));
    expect(textOf(copy.state, 'dev/.terraform/modules/modules.json')).toBeDefined();
    expect(err(tfs(copy.state, 'terraform plan').last)).toContain('Backend initialization required');
  });
  it('may need no password', () => {
    expect(tfs(remoteLab(REMOTE, { username: undefined, password: undefined }), INIT, APPLY).last.status).toBe(0);
  });
});

describe('moving a local state to the server', () => {
  it('asks, copies it and leaves an empty file — and the whole old state in the backup', () => {
    expect(moved.last.out.slice(0, 13)).toEqual(['Initializing the backend...', QUESTION,
      '  Pre-existing state was found while migrating the previous "local" backend to the', '  newly configured "http" backend. No existing state was found in the newly',
      '  configured "http" backend. Do you want to copy this state to the new "http"', '  backend? Enter "yes" to copy and "no" to start with an empty state.', '', '  Enter a value: ', '', ...CONFIGURED, '', 'Initializing modules...']);
    expect(moved.last.status).toBe(0);
    expect(textOf(moved.state, 'dev/terraform.tfstate')).toBe('');
    expect(textOf(moved.state, 'dev/terraform.tfstate.backup')).toBe(textOf(local, 'dev/terraform.tfstate'));
    expect(remoteIds(moved.state)).toEqual(idsOf(local));
    expect(remoteState(moved.state).serial).toBe(1); // a place without a state starts a lineage of its own
    expect(remoteState(moved.state).lineage).not.toBe(stateOf(local).lineage);
    const after = tfs(moved.state, 'terraform plan', INIT);
    expect(summary(after.log[0].out)).toMatch(/^No changes\./);
    expect(after.log[1].out.join('\n')).not.toContain(QUESTION);
  });
  it('takes no answer, or something else twice, as no: the state is not copied, and the local file is empty all the same', () => {
    for (const answer of ['echo no', 'echo maybe', 'printf "maybe\\nperhaps\\n"']) {
      const s = tfs(written, LOGIN, `${answer} | terraform init`, 'terraform plan');
      expect(s.log[1].status).toBe(0);
      expect(keptAt(s.state)?.text).toBeUndefined();
      expect(textOf(s.state, 'dev/terraform.tfstate')).toBe('');
      expect(textOf(s.state, 'dev/terraform.tfstate.backup')).toBe(textOf(local, 'dev/terraform.tfstate'));
      expect(summary(s.log[2].out)).toBe('Plan: 3 to add, 0 to change, 0 to destroy.');
    }
    expect(tfs(written, LOGIN, 'printf "maybe\\nYES\\n" | terraform init').last.out.filter(l => l === QUESTION)).toHaveLength(2);
    expect(keptAt(tfs(written, LOGIN, 'printf "maybe\\nYES\\n" | terraform init').state)?.text).toBeDefined();
  });
  it('changes nothing when nobody can answer', () => {
    const s = tfs(written, LOGIN, INIT);
    expect(s.last.status).toBe(1);
    expect(s.last.err.join(' ')).toMatch(/echo yes \| terraform init/);
    expect(textOf(s.state, 'dev/terraform.tfstate')).toBe(textOf(local, 'dev/terraform.tfstate'));
    expect(s.state.cloud).toEqual(written.cloud);
  });
  it('asks as for a free place when the state there has no resources left', () => {
    const empty = keptAt(tfs(remote, 'terraform destroy -auto-approve').state)!.text!;
    const lab = tfs(remoteLab(FILES, { at: [{ path: 'lighthouse/dev', state: empty }] }), INIT, APPLY).state, s = tfs(put(lab, 'dev/backend.tf', REMOTE['dev/backend.tf']), LOGIN, YES);
    expect(s.last.out[3]).toBe('  newly configured "http" backend. No existing state was found in the newly');
    expect(remoteIds(s.state)).toEqual(idsOf(lab));
    expect(remoteState(s.state).serial).toBe(stateOf(lab).serial + 1);
  });
  it('is done before the modules are installed: a module that is missing does not undo it', () => {
    const s = tfs(put(written, 'dev/more.tf', 'module "gone" {\n  source = "../modules/gone"\n}\n'), LOGIN, YES);
    expect(s.last.status).toBe(1);
    expect(err(s.last)).toContain('../modules/gone');
    expect(remoteIds(s.state)).toEqual(idsOf(local));
    expect(textOf(s.state, 'dev/terraform.tfstate')).toBe('');
  });
  it('warns when the server has another state at that address: yes writes over it, no keeps it', () => {
    const other = remoteState(tfs(remoteLab({ ...REMOTE, 'dev/main.tf': FILES['dev/main.tf'].replace('"dev"', '"old"') }), LOGIN, INIT, APPLY).state);
    const text = `${JSON.stringify({ ...other, serial: 9 }, null, 2)}\n`, lab = tfs(remoteLab(FILES, { at: [{ path: 'lighthouse/dev', state: text }] }), INIT, APPLY).state;
    const ready = put(lab, 'dev/backend.tf', REMOTE['dev/backend.tf']), yes = tfs(ready, LOGIN, YES), no = tfs(ready, LOGIN, 'echo no | terraform init');
    expect(yes.last.out.slice(1, 16)).toEqual([QUESTION,
      '  Pre-existing state was found while migrating the previous "local" backend to the', '  newly configured "http" backend. An existing non-empty state already exists in', '  the new backend. The two states have been saved to temporary files that will be', '  removed after responding to this query.', '  ',
      expect.stringMatching(/^ {2}Previous \(backend "local"\): \/tmp\/terraform\d+\/1-local\.tfstate$/), expect.stringMatching(/^ {2}New {6}\(backend "http"\): \/tmp\/terraform\d+\/2-http\.tfstate$/), '  ',
      '  Do you want to overwrite the state in the new backend with the previous state?', '  Enter "yes" to copy and "no" to start with the existing state in the newly', '  configured "http" backend.', '', '  Enter a value: ', '']);
    expect(remoteState(yes.state)).toMatchObject({ lineage: stateOf(lab).lineage, serial: stateOf(lab).serial + 1 });
    expect(remoteIds(yes.state)).toEqual(idsOf(lab));
    expect(keptAt(no.state)!.text).toBe(text);
    for (const s of [yes, no]) expect(textOf(s.state, 'dev/terraform.tfstate')).toBe('');
  });
});

describe('changing the backend', () => {
  const NEW_URL = `${HOST}/lighthouse/dev-2`, changed = put(remote, 'dev/backend.tf', http({ address: NEW_URL }));
  it('needs to be told what to do with the state', () => {
    const s = tfs(changed, 'terraform plan', INIT, 'terraform init -migrate-state -reconfigure');
    expect(unbox(s.log[0].err)[2]).toBe('Reason: Backend configuration block has changed');
    expect(err(s.log[1])).toBe('Error: Backend configuration changed A change in the backend configuration has been detected, which may require migrating existing state. If you wish to attempt automatic migration of the state, run "terraform init -migrate-state". If you wish to store the current configuration with no changes to the state, run "terraform init -reconfigure".');
    expect(err(s.log[2])).toBe('Error: Invalid init options The -migrate-state and -reconfigure options are mutually-exclusive.');
    expect(s.log.map(l => l.status)).toEqual([1, 1, 1]);
  });
  it('-migrate-state copies the state to the new address; the old one keeps its copy', () => {
    const s = tfs(changed, 'echo yes | terraform init -migrate-state', 'terraform plan');
    expect(s.log[0].out.slice(0, 8)).toEqual(['Initializing the backend...', 'Backend configuration changed!', '', 'Terraform has detected that the configuration specified for the backend', 'has changed. Terraform will now check for existing state in the backends.', '', QUESTION, '  Pre-existing state was found while migrating the previous "http" backend to the']);
    expect(remoteIds(s.state, NEW_URL)).toEqual(remoteIds(remote));
    expect(keptAt(s.state)).toEqual(keptAt(remote));
    expect(summary(s.log[1].out)).toMatch(/^No changes\./);
  });
  it('-reconfigure only uses the new address: the plan would build everything again', () => {
    const s = tfs(changed, 'terraform init -reconfigure', 'terraform plan');
    expect(s.log[0].out.slice(0, 4)).toEqual(['Initializing the backend...', '', ...CONFIGURED]);
    expect(keptAt(s.state, NEW_URL)).toBeUndefined();
    expect(summary(s.log[1].out)).toBe('Plan: 3 to add, 0 to change, 0 to destroy.');
  });
  it('every argument counts, not only the address', () => {
    for (const args of [{ address: DEV_URL }, { ...LOCKING, username: 'mei' }, { ...LOCKING, unlock_address: `${HOST}/other/lock` }]) {
      const s = tfs(put(remote, 'dev/backend.tf', http(args)), 'terraform plan', INIT);
      expect(unbox(s.log[0].err)[2]).toBe('Reason: Backend configuration block has changed');
      expect(err(s.log[1])).toMatch(/^Error: Backend configuration changed/);
    }
  });
  it('does not ask when there is nothing to copy: the old state is empty, or the new place has the same one', () => {
    const empty = tfs(remote, 'terraform destroy -auto-approve').state, s = tfs(put(empty, 'dev/backend.tf', http({ address: NEW_URL })), 'terraform init -migrate-state');
    expect(s.last.status).toBe(0);
    expect(s.last.out).not.toContain(QUESTION);
    expect(keptAt(s.state, NEW_URL)?.text).toBeUndefined();
    const back = tfs(put(remote, 'dev/backend.tf', ''), 'echo yes | terraform init -migrate-state').state, again = tfs(put(back, 'dev/backend.tf', REMOTE['dev/backend.tf']), INIT);
    expect(again.last.status).toBe(0);
    expect(again.last.out).not.toContain(QUESTION);
    expect(keptAt(again.state)).toEqual(keptAt(remote));
    expect(textOf(again.state, 'dev/terraform.tfstate')).toBe('');
  });
  it('taking the block away moves the state back into the folder', () => {
    const gone = put(remote, 'dev/backend.tf', ''), s = tfs(gone, 'terraform plan', INIT, 'echo yes | terraform init -migrate-state', 'terraform plan');
    expect(unbox(s.log[0].err)[2]).toBe('Reason: Unsetting the previously set backend "http"');
    expect(err(s.log[1])).toContain('Error: Backend configuration changed');
    expect(s.log[2].out.slice(0, 4)).toEqual(['Initializing the backend...', 'Terraform has detected you\'re unconfiguring your previously set "http" backend.', QUESTION, '  Pre-existing state was found while migrating the previous "http" backend to the']);
    expect(s.log[2].out.slice(9, 13)).toEqual(['', '', 'Successfully unset the backend "http". Terraform will now operate locally.', '']);
    expect(textOf(s.state, 'dev/terraform.tfstate')).toBe(keptAt(remote)!.text);
    expect(keptAt(s.state)).toEqual(keptAt(remote));
    expect(summary(s.log[3].out)).toMatch(/^No changes\./);
    const still = tfs(gone, 'terraform init -reconfigure', 'terraform plan'); // Terraform's own trap: -reconfigure does not forget the old one
    expect(unbox(still.last.err)[2]).toBe('Reason: Unsetting the previously set backend "http"');
  });
  it('an empty terraform.tfstate is no state', () => {
    const s = tfs(put(stateLabState(), 'dev/terraform.tfstate', ''), INIT, 'terraform state list', APPLY);
    expect(s.log.map(l => l.status)).toEqual([0, 1, 0]);
    expect(stateOf(s.state).serial).toBe(1);
  });
});

describe('a replay', () => {
  it('of the same commands from the same start is the same, byte for byte', () => {
    const go = () => tfs(remoteLab(FILES), INIT, APPLY, `printf '${REMOTE['dev/backend.tf'].replaceAll('\n', '\\n')}' > backend.tf`, LOGIN, YES, 'terraform state pull', 'terraform state rm egret_keypair.me', 'cat .terraform/terraform.tfstate');
    const a = go(), b = go();
    expect(a.log.map(l => l.status)).toEqual([0, 0, 0, 0, 0, 0, 0, 0]);
    expect(b.log).toEqual(a.log);
    expect(b.state).toEqual(a.state);
  });
});
function stateLabState() { return machineState(stateLab(FILES)); }
