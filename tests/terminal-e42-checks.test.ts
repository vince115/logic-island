import { describe, expect, it } from 'vitest';
import { checkTerminalExercise, describeCheck, terminalContentProblems, type TerminalCheck, type TerminalExercise, type TerminalMachine } from '@/lib/terminal/lesson';
import { cloudLab } from './support/cloud-fixture';
import { APPLY, FILES, STATIC_IP, tfLab } from './support/terraform-fixture';

/*
 * Engine stage E42 (docs/curriculum/CLD0_E42_TERRAFORM.md §6): the checks tf-plan, tf-resource and tf-config, their
 * validation, and a whole exercise (solution, mistakes, variants) the way CLD10 will write one.
 */
const DIR = '/home/mei/infra', INIT = 'terraform init';
const ex = (checks: TerminalCheck[], solution: string[], more: Partial<TerminalExercise> = {}): TerminalExercise => ({
  id: 'x', title: 'x', machine: 'cld-42', statement: 'x', checks, solution, mistakes: [{ commands: ['true'], why: 'x' }], hints: [], explanation: 'x', ...more });
const run = (checks: TerminalCheck[], commands: string[], m: TerminalMachine = tfLab()) => checkTerminalExercise(ex(checks, commands), [m], commands).results.map(r => r.ok ? 'ok' : r.message.split('，但')[1]);
const plan = (more: object = {}): TerminalCheck => ({ kind: 'tf-plan', dir: DIR, ...more } as TerminalCheck);
const resource = (address: string, more: object = {}): TerminalCheck => ({ kind: 'tf-resource', dir: DIR, address, ...more } as TerminalCheck);
const config = (address: string, argument: string, uses: string): TerminalCheck => ({ kind: 'tf-config', dir: DIR, address, argument, uses });

describe('the check tf-plan', () => {
  it('plans again from the learner\'s last files: nothing left to do, or exactly these changes', () => {
    expect(run([plan()], [INIT, APPLY])).toEqual(['ok']);
    expect(run([plan({ add: 2 })], [INIT])).toEqual(['ok']);
    expect(run([plan()], [INIT])).toEqual(['terraform plan 還有變更：egret_keypair.me 要新增、egret_vm.web 要新增']);
    expect(run([plan({ change: 1 })], [INIT, APPLY, 'sed -i s/std-2/std-4/ variables.tf'])).toEqual(['ok']);
    expect(run([plan({ replace: 1 })], [INIT, APPLY, 'sed -i s/std-2/std-4/ variables.tf'])).toEqual(['計畫是新增 0、修改 1、重建 0、刪除 0（egret_vm.web 要修改）']);
    expect(run([plan()], [INIT, APPLY, 'egret vm terminate web-1'])).toEqual(['terraform plan 還有變更：egret_vm.web 要新增']);
    expect(run([plan()], [INIT, APPLY, 'echo \'output "key" { value = egret_keypair.me.name }\' >> outputs.tf'])).toEqual(['輸出值還沒有套用：key']);
  });
  it('reads a variable file, and never counts what the learner typed with -var or TF_VAR_', () => {
    const files = tfLab({ ...FILES, 'prod.tfvars': 'env  = "prod"\ntype = "std-4"\n' });
    expect(run([plan({ varFile: 'prod.tfvars' })], [INIT, `${APPLY} -var-file=prod.tfvars`], files)).toEqual(['ok']);
    expect(run([plan({ varFile: 'prod.tfvars' })], [INIT, APPLY], files)).toEqual(['terraform plan -var-file=prod.tfvars 還有變更：egret_vm.web 要修改']);
    expect(run([plan()], [INIT, 'export TF_VAR_env=prod', APPLY], files)).toEqual(['terraform plan 還有變更：egret_vm.web 要修改']);
  });
  it('compares what the plan would make of a resource: the values of an environment nobody applies', () => {
    const files = { ...FILES, 'prod.tfvars': 'type = "std-4"\nenv  = "prod"\n', 'half.tfvars': 'env = "prod"\n' }, done = [INIT, APPLY];
    const prod = (attributes: object, varFile = 'prod.tfvars') => run([plan({ varFile, change: 1, planned: { address: 'egret_vm.web', attributes } })], done, tfLab(files));
    expect(prod({ type: 'std-4', tags: { env: 'prod' } })).toEqual(['ok']);
    expect(prod({ type: 'std-4' }, 'half.tfvars')).toEqual(['計畫裡 egret_vm.web 的 type 是 "std-2"']);
    expect(prod({ tags: { env: 'live' } })).toEqual(['計畫裡 egret_vm.web 的 tags 的 env 是 "prod"']);
    expect(prod({ public_ip: '203.0.113.10' })).toEqual(['計畫裡 egret_vm.web 的 public_ip 要套用之後才知道']);
    expect(run([plan({ planned: { address: 'egret_vm.db', attributes: { type: 'std-2' } } })], done, tfLab(files))).toEqual(['計畫裡沒有 egret_vm.db']);
  });
  it('says why there is no plan', () => {
    expect(run([plan()], [])).toEqual(['terraform plan 失敗：Inconsistent dependency lock file']);
    expect(run([plan()], [INIT, APPLY, 'echo "x = 1" >> main.tf'])).toEqual(['terraform plan 失敗：Unsupported argument（main.tf 第 29 行）']);
    expect(run([plan()], ['rm main.tf variables.tf outputs.tf'])).toEqual(['terraform plan 失敗：No configuration files']);
    expect(run([plan({ dir: '/home/mei/nope' })], [])).toEqual(['沒有 /home/mei/nope 這個資料夾']);
  });
});

describe('the checks tf-resource and tf-config', () => {
  it('says so when part of the configuration is a file the simulation cannot read', () => {
    const start = tfLab({ ...FILES, 'extra.tf.json': '{}' });
    expect(run([config('egret_vm.web', 'key', 'egret_keypair.me.name')], [], start)).toEqual(['設定檔有錯誤：模擬環境不支援 extra.tf.json']);
    expect(run([plan()], [], start)).toEqual(['terraform plan 失敗：模擬環境不支援 extra.tf.json']);
  });
  it('finds a resource and its attributes in the state', () => {
    const web = (attributes: object) => resource('egret_vm.web', { attributes });
    expect(run([web({ type: 'std-2', disk_size: 20, keep_disk: false, tags: { env: 'dev' } }), resource('egret_keypair.me'), resource('egret_vm.api', { absent: true })], [INIT, APPLY])).toEqual(['ok', 'ok', 'ok']);
    expect(run([web({ type: 'std-4' })], [INIT, APPLY])).toEqual(['它的 type 是 "std-2"']);
    expect(run([web({ tags: { env: 'prod' } })], [INIT, APPLY])).toEqual(['它的 tags 的 env 是 "dev"']);
    expect(run([web({ tags: { team: 'ops' } })], [INIT, APPLY])).toEqual(['它的 tags 沒有 team']);
    expect(run([resource('egret_vm.web', { absent: true }), resource('egret_vm.api')], [INIT, APPLY])).toEqual(['state 裡還有它', 'state 裡沒有它']);
    expect(run([resource('egret_vm.web')], [INIT])).toEqual(['還沒有 state（沒有執行過 terraform apply）']);
  });
  it('sees that an argument refers to something instead of repeating its value', () => {
    const files = { ...FILES, 'ip.tf': STATIC_IP, 'locals.tf': 'locals {\n  size = var.type\n}\n' };
    expect(run([config('egret_vm.web', 'key', 'egret_keypair.me.name'), config('egret_vm.web', 'type', 'var.type'), config('egret_vm.web', 'tags', 'var.env'), config('egret_static_ip.web', 'vm', 'egret_vm.web'), config('output.ip', 'value', 'egret_vm.web.public_ip')], [], tfLab(files))).toEqual(['ok', 'ok', 'ok', 'ok', 'ok']);
    expect(run([config('egret_vm.web', 'type', 'var.type')], ['sed -i "s/var.type/local.size/" main.tf'], tfLab(files))).toEqual(['ok']);
    expect(run([config('egret_vm.web', 'key', 'egret_keypair.me')], ['sed -i s/egret_keypair.me.name/\'"mei-laptop"\'/ main.tf'])).toEqual(['它的 key 沒有用到 egret_keypair.me']);
    expect(run([config('egret_vm.web', 'disk_size', 'var.size'), config('egret_vm.api', 'type', 'var.type'), config('output.url', 'value', 'var.env')], [])).toEqual(['它沒有寫 disk_size', '設定裡沒有 egret_vm.api', '設定裡沒有 output.url']);
    expect(run([config('egret_vm.web', 'type', 'var.ty')], [])).toEqual(['它的 type 沒有用到 var.ty']);
    expect(run([config('egret_vm.web', 'type', 'var.type')], ['echo "{" >> main.tf'])).toEqual([expect.stringMatching(/^設定檔有錯誤：.*（main\.tf 第 29 行）$/)]);
  });
  it('describes what it wants', () => {
    expect(describeCheck(plan())).toBe('在 /home/mei/infra 執行 terraform plan，應該沒有變更');
    expect(describeCheck(plan({ varFile: 'prod.tfvars', add: 1, replace: 2 }))).toBe('在 /home/mei/infra 執行 terraform plan -var-file=prod.tfvars，應該是新增 1、修改 0、重建 2、刪除 0');
    expect(describeCheck(plan({ planned: { address: 'egret_vm.web', attributes: { type: 'std-4' } } }))).toBe('在 /home/mei/infra 執行 terraform plan，應該沒有變更，egret_vm.web 的 type 是 "std-4"');
    expect(describeCheck(resource('egret_vm.web', { attributes: { type: 'std-4', tags: { env: 'prod' } } }))).toBe('/home/mei/infra 的 state 應該有 egret_vm.web（type 是 "std-4"、tags 有 env = "prod"）');
    expect(describeCheck(resource('egret_vm.web', { absent: true }))).toBe('/home/mei/infra 的 state 應該沒有 egret_vm.web');
    expect(describeCheck(config('egret_vm.web', 'key', 'egret_keypair.me.name'))).toBe('/home/mei/infra 的設定裡，egret_vm.web 的 key 應該用 egret_keypair.me.name，不是把值寫死');
  });
  it('checks the checks', () => {
    const problems = (c: TerminalCheck, m: TerminalMachine = tfLab()) => terminalContentProblems({ machines: [m], examples: [], exercises: [ex([c], [INIT], { machine: m.id })] });
    const COUNT = 'exercise x: a tf-plan check\'s add, change, replace and destroy are whole numbers', ADDRESS = 'exercise x: a tf-resource check needs the address of a resource, like egret_vm.web';
    expect(problems(plan({ add: -1 }))).toContain(COUNT);
    expect(problems(plan({ add: '2' }))).toContain(COUNT);
    expect(problems(plan({ dir: 'infra' }))).toContain('exercise x: a tf-plan check needs dir: the absolute path of the folder with the .tf files');
    expect(problems(plan({ planned: { address: 'web', attributes: {} } }))).toContain('exercise x: a tf-plan check\'s planned needs the address of a resource, like egret_vm.web');
    expect(problems(plan({ planned: { address: 'egret_vm.web', attributes: { size: 'x' } } }))).toContain('exercise x: a tf-plan check\'s attributes are attributes of egret_vm with a text, a number, true, false or a map of texts');
    expect(problems(plan({ varFile: '../x.tfvars' }))).toContain('exercise x: a tf-plan check\'s varFile is a .tfvars file of the folder');
    expect(problems(resource('egret_vm'))).toContain(ADDRESS);
    expect(problems(resource('egret_lb.web'))).toContain(ADDRESS);
    expect(problems(resource('egret_vm.web', { attributes: { typ: 'x' } }))).toContain('exercise x: a tf-resource check\'s attributes are attributes of egret_vm with a text, a number, true, false or a map of texts');
    expect(problems(resource('egret_vm.web', { attributes: { type: 'x' }, absent: true }))).toContain('exercise x: a tf-resource check with absent checks nothing else');
    expect(problems(config('egret_vm.web', 'typ', 'var.type'))).toContain('exercise x: a tf-config check needs an argument of the resource (value for an output)');
    expect(problems(config('egret_vm.web', 'type', 'std-2'))).toContain('exercise x: a tf-config check\'s uses is a reference, like var.type, local.name or egret_keypair.me.name');
    expect(problems(plan(), { ...cloudLab })).toContain('exercise x: a tf-plan check needs a terraform machine (engine stage E42)');
  });
});

describe('an exercise the way CLD10 writes one', () => {
  const start = { ...FILES, 'main.tf': FILES['main.tf'].replace('egret_keypair.me.name', '"mei-laptop"').replace('var.type', '"micro-1"'), 'prod.tfvars': 'type = "std-4"\nenv  = "prod"\n' };
  const machine = tfLab(start);
  const exercise = ex([
    config('egret_vm.web', 'key', 'egret_keypair.me.name'), config('egret_vm.web', 'type', 'var.type'), plan({ varFile: 'prod.tfvars' }), resource('egret_vm.web', { attributes: { tags: { env: 'prod' } } }),
    { kind: 'cloud-vm', name: 'web-1', status: 'running', type: 'std-4', http: { status: 200, body: 'lighthouse web-1' } },
  ], [`sed -i 's/"mei-laptop"$/egret_keypair.me.name/; s/"micro-1"/var.type/' main.tf`, 'sed -i \'s/name       = egret_keypair.me.name/name       = "mei-laptop"/\' main.tf', INIT, 'terraform plan -var-file=prod.tfvars', 'echo yes | terraform apply -var-file=prod.tfvars'], {
    mistakes: [
      { commands: [INIT, 'echo yes | terraform apply -var-file=prod.tfvars'], why: '值寫死在設定裡' },
      { commands: ['sed -i \'s/"micro-1"/var.type/\' main.tf', INIT, 'echo yes | terraform apply'], why: '沒有使用 prod.tfvars' },
    ],
    variants: [
      { label: '正式環境用另一種機型的標籤', files: [{ path: `${DIR}/prod.tfvars`, kind: 'file', mode: 0o644, owner: 'mei', content: 'type = "std-4"\nenv  = "prod"\n# reviewed\n' }] },
      { label: '帳號裡已經有別人的虛擬機', files: [], cloud: { account: 'lighthouse-dev', vms: [{ name: 'api', type: 'std-2', image: 'ubuntu-24.04' }] } },
    ],
  });
  it('validates: the solution passes on the machine and its variants, every mistake fails', () => {
    expect(terminalContentProblems({ machines: [machine], examples: [], exercises: [exercise] })).toEqual([]);
    expect(checkTerminalExercise(exercise, [machine], exercise.solution).ok).toBe(true);
    expect(checkTerminalExercise(exercise, [machine], exercise.mistakes[0].commands).results.map(r => r.ok)).toEqual([false, false, true, true, false]);
  });
});
