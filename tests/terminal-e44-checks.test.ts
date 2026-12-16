import { describe, expect, it } from 'vitest';
import { checkTerminalExercise, describeCheck, machineState, terminalContentProblems, variantMachine, type TerminalCheck, type TerminalExercise } from '@/lib/terminal/lesson';
import { TF_NETWORK_PROFILE, TF_STATE_PROFILE } from '@/lib/terminal/shell';
import { APPLY, INFRA, INIT, ROOT } from './support/terraform-state-fixture';
import { BALANCER, host, net, networkLab, rule, NETWORK, TIERS } from './support/network-fixture';

/*
 * Engine stage E44 (docs/curriculum/CLD0_E44_NETWORK.md §4, §6): the check cloud-reach in an exercise the way CLD15's
 * second stage writes one: solution, other right answers, five typical mistakes, a variant and starting again.
 * (terminal-e42.test.ts loads every file of the stage first: they and shell.ts import each other.)
 */
const dir = `${INFRA}/net`;
const SPLIT = NETWORK.indexOf('resource "egret_ingress_rule" "lb_https"');
/** Everything but the rules is there; the learner writes rules.tf. */
const given = { ...TIERS, 'net/network.tf': NETWORK.slice(0, SPLIT).trimEnd() + '\n' };
const machine = networkLab(given);
const write = (...rules: string[]) => rules.map(r => `cat >> rules.tf <<'END'\n${r}END`);
const HTTPS = rule('lb_https', 'lb', 443, '0.0.0.0/0'), HTTP = rule('app_http', 'app', 8080, 'lb'), DB = rule('db_postgres', 'db', 5432, 'app');
const reach: TerminalCheck[] = [
  { kind: 'cloud-reach', to: 'lb-prod', port: 443, from: 'anywhere' }, { kind: 'cloud-reach', to: 'app-a', port: 8080, from: ['lb-prod'] },
  { kind: 'cloud-reach', to: 'app-b', port: 8080, from: ['lb-prod'] }, { kind: 'cloud-reach', to: 'db-prod', port: 5432, from: ['app-a', 'app-b'] },
];
const exercise: TerminalExercise = {
  id: 'x', title: '三層的連線規則', machine: machine.id, statement: 'x', checks: [...reach, { kind: 'tf-plan', dir }], hints: [], explanation: 'x',
  solution: [...write(HTTPS, HTTP, DB), INIT, APPLY],
  mistakes: [
    { commands: [...write(HTTPS, HTTP, rule('db_postgres', 'db', 5432, '0.0.0.0/0')), INIT, APPLY], why: '資料庫對所有位址開放' },
    { commands: [...write(HTTPS, HTTP, rule('db_postgres', 'db', 5432, '10.40.0.0/16')), INIT, APPLY], why: '整個網路都連得到資料庫' },
    { commands: [...write(HTTPS, rule('app_http', 'app', 8080, 'app'), DB), INIT, APPLY], why: '來源寫成應用主機自己的群組' },
    { commands: [...write(HTTP, DB), INIT, APPLY], why: '負載平衡器沒有放行 443' },
    { commands: [...write(HTTPS, HTTP, DB), INIT, 'terraform plan'], why: '只有計畫，沒有套用' },
  ],
  variants: [{ label: '另一個環境也在這個帳號裡', files: [{ path: `${dir}/extra.tf`, kind: 'file', mode: 0o644, owner: 'mei', content: 'resource "egret_network" "staging" {\n  name = "staging"\n  cidr = "10.50.0.0/16"\n}\n' }] }],
};
const result = (commands: string[], of = exercise) => checkTerminalExercise(of, [machine], commands);

describe('an exercise the way CLD15\'s second stage writes one', () => {
  it('validates: the solution passes on the machine and its variant, every mistake fails', () => {
    expect(terminalContentProblems({ machines: [machine], examples: [], exercises: [exercise] })).toEqual([]);
    expect(result(exercise.solution).ok).toBe(true);
  });
  it('tells each mistake by its source and the rule that lets it in', () => {
    const said = exercise.mistakes.map(m => result(m.commands).results.filter(r => !r.ok).map(r => r.message));
    expect(said).toEqual([
      ['應該只有 app-a、app-b 連得到 db-prod 的 TCP 5432，但同一個網路裡沒有掛安全群組的其他主機也連得到（安全群組 sg-db 的規則 rule-0001，5432，來源 0.0.0.0/0）；lb-prod 也連得到（安全群組 sg-db 的規則 rule-0001，5432，來源 0.0.0.0/0）'],
      ['應該只有 app-a、app-b 連得到 db-prod 的 TCP 5432，但同一個網路裡沒有掛安全群組的其他主機也連得到（安全群組 sg-db 的規則 rule-0001，5432，來源 10.40.0.0/16）；lb-prod 也連得到（安全群組 sg-db 的規則 rule-0001，5432，來源 10.40.0.0/16）'],
      ['應該只有 lb-prod 連得到 app-a 的 TCP 8080，但 app-b 也連得到（安全群組 sg-app 的規則 rule-0001，8080，來源 sg-app）；lb-prod 連不到：沒有規則放行它',
        '應該只有 lb-prod 連得到 app-b 的 TCP 8080，但 app-a 也連得到（安全群組 sg-app 的規則 rule-0001，8080，來源 sg-app）；lb-prod 連不到：沒有規則放行它'],
      [expect.stringMatching(/^任何來源都應該連得到 lb-prod 的 TCP 443，但網際網路連不到：沒有規則放行它；/)],
      expect.arrayContaining(['任何來源都應該連得到 lb-prod 的 TCP 443，但帳號裡沒有名為 lb-prod 的主機、負載平衡器或資料庫']),
    ]);
    for (const line of said.flat()) expect(line).not.toMatch(/應該寫|改成|請/); // what is wrong, not what to write
  });
  it('takes other right answers', () => {
    const ranges = [rule('db_a', 'db', 5432, '10.40.8.0/22'), rule('db_b', 'db', 5432, '10.40.12.0/22')], halves = [rule('lb_low', 'lb', 443, '0.0.0.0/1'), rule('lb_high', 'lb', 443, '128.0.0.0/1')];
    for (const rules of [[HTTPS, HTTP, ...ranges], [...halves, HTTP, DB], [HTTPS, rule('app_a', 'app', 8080, '10.40.0.0/24'), rule('app_b', 'app', 8080, '10.40.1.0/24'), rule('db', 'db', 5432, '10.40.8.0/21')]]) {
      expect(result([...write(...rules), INIT, APPLY]).results.filter(r => !r.ok)).toEqual([]);
    }
  });
  it('starting again gives the same output, after a failed apply and after a destroy, too', () => {
    const first = net(machineState(machine), ...exercise.solution);
    for (const before of [exercise.mistakes[0].commands, [INIT, APPLY, 'terraform destroy -auto-approve']]) { net(machineState(machine), ...before); expect(net(machineState(machine), ...exercise.solution).log).toEqual(first.log); }
    expect(machineState(machine).cloud).toEqual(machineState(machine).cloud);
    expect(machineState(variantMachine(machine, exercise.variants![0])).cloud!.networks!.networks).toEqual([]);
  });
});

describe('what an author may write', () => {
  const problems = (c: object, m = machine) => terminalContentProblems({ machines: [m], examples: [], exercises: [{ ...exercise, checks: [c as TerminalCheck] }] }).filter(p => p.includes('cloud-reach'));
  it('needs the profile, names, a port and a list or "anywhere"', () => {
    const c = reach[3];
    expect(problems(c)).toEqual([]);
    expect(problems(c, { ...machine, profile: 'tf-state' })).toEqual(['exercise x: a cloud-reach check needs a tf-network machine (engine stage E44)']);
    expect(problems({ ...c, port: 0 })).toEqual(['exercise x: a cloud-reach check needs a port from 1 to 65535']);
    expect(problems({ ...c, to: 'DB' })).toEqual(['exercise x: a cloud-reach check needs to: the name of a VM, a load balancer or a database']);
    for (const from of ['everyone', ['app a'], ['app-a', 'app-a'], ['db-prod'], undefined]) expect(problems({ ...c, from })[0], String(from)).toContain('a cloud-reach check needs from: "anywhere"');
  });
  it('a name that no resource has is found by the solution itself, not by a learner', () => {
    const typo: TerminalExercise = { ...exercise, checks: [{ kind: 'cloud-reach', to: 'db-prd', port: 5432, from: ['app-a', 'app-b'] }] };
    expect(terminalContentProblems({ machines: [machine], examples: [], exercises: [typo] }).join()).toMatch(/帳號裡沒有名為 db-prd|solution/);
  });
  it('the Terraform checks know the new resources from this profile on', () => {
    const c: TerminalCheck = { kind: 'tf-resource', dir, address: 'egret_database.main', attributes: { type: 'db-std-2', multi_zone: true } };
    const all = (m: typeof machine) => terminalContentProblems({ machines: [m], examples: [], exercises: [{ ...exercise, checks: [c] }] }).filter(p => p.includes('tf-resource'));
    expect(all(machine)).toEqual([]);
    expect(all({ ...machine, profile: 'tf-state' })).toEqual(['exercise x: a tf-resource check needs the address of a resource, like egret_vm.web']);
    expect(checkTerminalExercise({ ...exercise, checks: [c] }, [machine], exercise.solution).ok).toBe(true);
    const planned: TerminalCheck = { kind: 'tf-plan', dir, add: 17, planned: { address: 'egret_database.main', attributes: { multi_zone: true } } };
    expect(terminalContentProblems({ machines: [machine], examples: [], exercises: [{ ...exercise, checks: [planned], solution: [...exercise.solution.slice(0, -1), 'terraform validate'], mistakes: [{ commands: ['true'], why: 'x' }], variants: undefined }] })).toEqual([]);
  });
  it('says what it looks for', () => {
    expect([...reach, { kind: 'cloud-reach', to: 'app-a', port: 22, from: [] }, { kind: 'cloud-reach', to: 'x', port: 80, from: ['internet', 'network'] }].map(c => describeCheck(c as TerminalCheck))).toEqual([
      '任何來源都應該連得到 lb-prod 的 TCP 443', '應該只有 lb-prod 連得到 app-a 的 TCP 8080', '應該只有 lb-prod 連得到 app-b 的 TCP 8080', '應該只有 app-a、app-b 連得到 db-prod 的 TCP 5432',
      '應該沒有任何來源連得到 app-a 的 TCP 22', '應該只有網際網路、同一個網路裡沒有掛安全群組的其他主機連得到 x 的 TCP 80',
    ]);
  });
});

describe('the profile', () => {
  it('has the commands of tf-state, and man terraform says what is new', () => {
    expect(TF_NETWORK_PROFILE.commands).toBe(TF_STATE_PROFILE.commands);
    const man = net({}, 'man terraform', 'man egret').log.map(l => l.out.join('\n'));
    for (const type of ['egret_network', 'egret_subnet', 'egret_security_group', 'egret_ingress_rule', 'egret_load_balancer', 'egret_database']) expect(man[0]).toContain(type);
    expect(man[0]).toContain('terraform state list'); // what tf-state adds is still there
    expect(man[1]).toContain('sg list');
    expect(man[1]).not.toMatch(/不處理[^。]*安全群組/);
  });
  it('egret billing lists the load balancer', () => {
    const s = net({ 'net/main.tf': ROOT, 'net/x.tf': `${NETWORK}\n${host('app_a', 'public_a').replace(/ {2}user_data.*\n/, '')}\n${host('app_b', 'app_b').replace(/ {2}user_data.*\n/, '')}\n${BALANCER}` }, INIT, APPLY, 'egret billing');
    expect(s.last.out.map(l => l.trim().split(/ {2,}/)).filter(l => /lb-|TOTAL/.test(l[0]))).toEqual([['lb-0001 lb-prod', 'running', '2.00', '1460'], ['TOTAL', expect.any(String), expect.any(String)]]);
  });
});
