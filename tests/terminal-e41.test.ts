import { describe, expect, it } from 'vitest';
import { machineState, terminalContentProblems, type TerminalMachine } from '@/lib/terminal/lesson';
import { ALL_COMMANDS, AUTOSCALING_PROFILE, CLOUD_PROFILE, E41_COMMANDS, PROFILES } from '@/lib/terminal/shell';
import { EGRET_HELP } from '@/lib/terminal/egret-help';
import { DEFAULT_TYPES } from '@/lib/terminal/egret-model';
import { cloudLab, CREATE_WEB, IMPORT, KEY, lab, OTHER_KEY, session, withCloud } from './support/cloud-fixture';

/*
 * Engine stage E41 (docs/curriculum/CLD0_E41_CLOUD.md §1–§3, §6): the cloud profile and its boundary, the lesson data of the
 * 白鷺雲 account, egret's listings, help pages and errors, and determinism.
 */
const problems = (m: TerminalMachine) => terminalContentProblems({ machines: [m], examples: [], exercises: [] });
const cells = (line: string) => line.trim().split(/\s{2,}/);

describe('the cloud profile and its boundary', () => {
  it('adds egret above autoscaling; no profile below has it, and the stages built on cloud keep it', () => {
    expect(E41_COMMANDS).toEqual(['egret']);
    expect([...CLOUD_PROFILE.commands].filter(c => !AUTOSCALING_PROFILE.commands.includes(c))).toEqual(['egret']);
    expect(CLOUD_PROFILE.features).toEqual([...AUTOSCALING_PROFILE.features!, 'cloud']);
    expect(ALL_COMMANDS).toContain('egret');
    // E42 (CLD-4): the terraform profile is cloud with one more command; E43 (CLD-5) and E44 (CLD-6): tf-state and tf-network have the same commands.
    expect(Object.values(PROFILES).filter(p => (p.commands as readonly string[]).includes('egret')).map(p => p.id)).toEqual(['cloud', 'terraform', 'tf-state', 'tf-network']);
  });
  it('is "command not found" below the cloud profile, and the data and checks name E41', () => {
    const below = session({ ...cloudLab, profile: 'autoscaling', cloud: undefined }, AUTOSCALING_PROFILE, 'egret vm list');
    expect(below.last.err[0]).toMatch(/^bash: egret: command not found（模擬環境支援：/);
    expect(problems({ ...cloudLab, profile: 'autoscaling' })).toEqual(['machine cld-41: cloud needs the cloud profile (engine stage E41)']);
    expect(problems(cloudLab)).toEqual([]);
  });
  it('lists egret in help and has a manual page', () => {
    const s = lab('help', 'man egret');
    expect(s.log[0].out.some(l => l.startsWith('  egret account | vm images|types|create|list|show|stop|start|terminate|resize|console'))).toBe(true);
    expect(s.log[1].out[0]).toBe('EGRET(1)        User Commands        EGRET(1)');
  });
  it('says so when the machine has no account', () => {
    const s = session({ ...cloudLab, cloud: undefined }, CLOUD_PROFILE, 'egret vm list', 'egret --help');
    expect(s.log[0]).toEqual({ out: [], err: ['egret: error: no account is configured on this machine（模擬環境：這台機器沒有白鷺雲的帳號資料）'], status: 1 });
    expect(s.log[1].status).toBe(0);
  });
});

describe('the lesson data', () => {
  const bad = (cloud: object) => problems(withCloud(cloud as never));
  it('checks the account, region, types and images', () => {
    expect(problems({ ...cloudLab, cloud: { account: 'Bad Name' } })).toEqual(['machine cld-41: cloud: needs an account name (lowercase letters, digits and hyphens)']);
    expect(bad({ region: 'North 1' })).toEqual(['machine cld-41: cloud: region and zone are lowercase names such as egret-north-1 and egret-north-1a']);
    expect(bad({ types: [{ name: 'tiny', vcpus: 0, memory: 1, price: 1, use: 'x' }] })).toEqual(['machine cld-41: cloud: type tiny: needs a name, 1..64 vCPUs, 1..512 GiB, a price above 0 with at most one decimal and a use']);
    expect(bad({ types: [{ name: 'tiny', vcpus: 1, memory: 1, price: 1.25, use: 'x' }] })[0]).toMatch(/at most one decimal/);
    expect(bad({ images: [] })).toEqual(['machine cld-41: cloud: images is a list of 1..8 images']);
    expect(bad({ types: [DEFAULT_TYPES[0], DEFAULT_TYPES[0]] })).toEqual(['machine cld-41: cloud: type names must be unique']);
  });
  it('checks key pairs, seeded VMs and static IPs', () => {
    expect(bad({ keypairs: [{ name: 'k', publicKey: 'ssh-rsa AAAA x' }] })).toEqual(['machine cld-41: cloud: key pair k: needs a name and an ssh-ed25519 public key line (or the path of a .pub file of the machine)']);
    expect(bad({ keypairs: [{ name: 'k', publicKey: '/home/mei/.ssh/id_ed25519' }] })[0]).toMatch(/key pair k: needs/);
    expect(bad({ keypairs: [{ name: 'k', publicKey: '/home/mei/.ssh/id_ed25519.pub' }, { name: 'ops', publicKey: OTHER_KEY.publicLine }] })).toEqual([]);
    expect(bad({ vms: [{ name: 'web-1', type: 'huge', image: 'ubuntu-24.04', key: 'nope' }] })).toEqual(['machine cld-41: cloud: vm web-1: unknown type huge', 'machine cld-41: cloud: vm web-1: unknown key pair nope']);
    expect(bad({ vms: [{ name: 'mei-laptop', type: 'std-2', image: 'ubuntu-24.04' }] })[0]).toMatch(/vm mei-laptop: needs a name .* that no other machine has/);
    expect(bad({ vms: [{ name: 'a', type: 'std-2', image: 'ubuntu-24.04', userData: '#cloud-config\n' }] })).toEqual(['machine cld-41: cloud: vm a: userData is a #!/bin/bash or #!/bin/sh script of at most 4000 characters']);
    expect(bad({ vms: [{ name: 'a', type: 'std-2', image: 'ubuntu-24.04' }, { name: 'a', type: 'std-2', image: 'ubuntu-24.04' }] })).toEqual(['machine cld-41: cloud: running and stopped VM names must be unique']);
    expect(bad({ vms: [{ name: 'a', type: 'std-2', image: 'ubuntu-24.04', status: 'terminated' }], addresses: [{ vm: 'a' }] })).toEqual(['machine cld-41: cloud: a static IP is attached to a, which is not a running or stopped seeded VM']);
    expect(bad({ packages: { repositories: [], available: [{ name: 'x', version: '1', repo: 'none', description: 'x' }] } })).toContain('machine cld-41: cloud: packages: package x 1: unknown repository none');
  });
  it('seeds key pairs, VMs (running, stopped, terminated) and static IPs through the same operations', () => {
    const m = withCloud({
      keypairs: [{ name: 'mei-laptop', publicKey: '/home/mei/.ssh/id_ed25519.pub' }, { name: 'ops', publicKey: OTHER_KEY.publicLine }],
      vms: [{ name: 'old-web', type: 'micro-1', image: 'ubuntu-22.04', key: 'ops', status: 'stopped' }, { name: 'gone', type: 'std-2', image: 'ubuntu-24.04', status: 'terminated', keepDisk: true },
        { name: 'api', type: 'std-2', image: 'ubuntu-24.04', key: 'mei-laptop', tags: { env: 'dev' } }],
      addresses: [{ vm: 'api' }, {}],
    });
    expect(problems(m)).toEqual([]);
    const s = session(m, CLOUD_PROFILE, 'egret vm list', 'egret keypair list', 'egret ip list', 'egret disk list');
    expect(s.log[0].out.map(cells)).toEqual([['ID', 'NAME', 'TYPE', 'IMAGE', 'STATUS', 'PUBLIC IP', 'PRIVATE IP'], ['vm-0001', 'old-web', 'micro-1', 'ubuntu-22.04', 'stopped', '-', '10.0.1.11'],
      ['vm-0002', 'gone', 'std-2', 'ubuntu-24.04', 'terminated', '-', '-'], ['vm-0003', 'api', 'std-2', 'ubuntu-24.04', 'running', '198.51.100.20', '10.0.1.13']]);
    expect(s.log[1].out.map(cells).map(r => r.slice(0, 2))).toEqual([['NAME', 'TYPE'], ['mei-laptop', 'ED25519'], ['ops', 'ED25519']]);
    expect(s.log[2].out.map(cells)).toEqual([['ADDRESS', 'VM'], ['198.51.100.20', 'vm-0003 (api) running'], ['198.51.100.21', '-']]);
    expect(s.log[3].out.map(cells)).toEqual([['ID', 'SIZE', 'STATUS', 'VM', 'DELETE ON TERMINATION'], ['disk-0001', '20 GB', 'in-use', 'vm-0001 (old-web)', 'yes'], ['disk-0002', '20 GB', 'available', '-', 'no'], ['disk-0003', '20 GB', 'in-use', 'vm-0003 (api)', 'yes']]);
  });
});

describe('egret: listings, help and errors', () => {
  it('shows the account, the machine types with their teaching prices, and the images', () => {
    const s = lab('egret account', 'egret vm types', 'egret vm images');
    expect(s.log[0].out).toEqual(['Account: lighthouse-dev', 'Region:  egret-north-1', 'Zone:    egret-north-1a']);
    expect(s.log[1].out.map(cells).slice(0, 3)).toEqual([['TYPE', 'VCPU', 'MEMORY', 'PRICE/HR', 'FOR'], ['micro-1', '1', '1 GiB', '1.5', '測試、流量很小的網站'], ['std-2', '2', '8 GiB', '12.0', '一般網站與應用程式（CPU 與記憶體平衡）']]);
    expect(s.log[1].out.at(-1)).toBe('（價格是教學用的虛構數字，單位：元；停止的虛擬機不收機型的費用）');
    expect(s.log[2].out.map(cells)).toEqual([['IMAGE', 'OS', 'LOGIN USER'], ['ubuntu-24.04', 'Ubuntu 24.04 LTS', 'ubuntu'], ['ubuntu-22.04', 'Ubuntu 22.04 LTS', 'ubuntu']]);
  });
  it('has a help page for every command, with --help, -h or egret help', () => {
    for (const topic of Object.keys(EGRET_HELP)) {
      const s = lab(`${topic} --help`, `${topic} -h`, `egret help ${topic.split(' ').slice(1).join(' ')}`.trim());
      expect(s.log.map(l => l.out), topic).toEqual([EGRET_HELP[topic], EGRET_HELP[topic], EGRET_HELP[topic]]);
      expect(s.log.every(l => l.status === 0 && !l.err.length), topic).toBe(true);
      expect(EGRET_HELP[topic][0], topic).toMatch(/^用法：egret/);
    }
    expect(lab('egret').last.out).toEqual(EGRET_HELP.egret);
    expect(lab('egret vm').last.out).toEqual(EGRET_HELP['egret vm']);
  });
  it('reports usage errors like a CLI, with the command\'s help to run', () => {
    const s = lab('egret frob', 'egret vm frob', 'egret vm create --name web-1', 'egret vm create --name web-1 --image ubuntu-24.04 --type std-2 --size 9', 'egret vm stop',
      'egret vm list extra', 'egret vm create --name a --image ubuntu-24.04 --type std-2 --tag bad', 'egret vm create --name a --image ubuntu-24.04 --type std-2 --disk-size big', 'egret vm stop web-1 --keep-disk', 'egret ip attach 198.51.100.20');
    expect(s.log.map(l => l.err)).toEqual([
      ['egret: error: unknown command "frob" for "egret"', "Run 'egret --help' for usage."],
      ['egret: error: unknown command "frob" for "egret vm"', "Run 'egret vm --help' for usage."],
      ['egret: error: required flags not set: --image, --type', "Run 'egret vm create --help' for usage."],
      ['egret: error: unknown flag: --size', "Run 'egret vm create --help' for usage."],
      ['egret: error: vm stop needs one argument', "Run 'egret vm stop --help' for usage."],
      ['egret: error: unexpected argument "extra"', "Run 'egret vm list --help' for usage."],
      ['egret: error: invalid tag "bad": write key=value', "Run 'egret vm create --help' for usage."],
      ['egret: error: invalid disk size "big": a whole number of GB', "Run 'egret vm create --help' for usage."],
      ['egret: error: unknown flag: --keep-disk', "Run 'egret vm stop --help' for usage."],
      ['egret: error: required flag not set: --vm', "Run 'egret ip attach --help' for usage."],
    ]);
    expect(s.log.every(l => l.status === 1 && !l.out.length)).toBe(true);
  });
  it('refuses wrong names, missing resources and the private key', () => {
    const s = lab(IMPORT, 'egret vm create --name Web_1 --image ubuntu-24.04 --type std-2', 'egret vm create --name a --image windows --type std-2', 'egret vm create --name a --image ubuntu-24.04 --type huge',
      'egret vm create --name a --image ubuntu-24.04 --type std-2 --key nope', 'egret vm create --name a --image ubuntu-24.04 --type std-2 --disk-size 4', 'egret vm create --name mei-laptop --image ubuntu-24.04 --type std-2',
      'egret vm show nothing', 'egret keypair import --name k --public-key-file ~/.ssh/id_ed25519', 'egret keypair import --name mei-laptop --public-key-file other.pub', 'egret keypair import --name k --public-key-file nope.pub',
      'egret keypair delete nope', 'egret disk delete disk-0009', 'egret ip release 198.51.100.99');
    expect(s.log.slice(1).map(l => l.err)).toEqual([
      ['egret: error: invalid name "Web_1": use lowercase letters, digits and hyphens (the name becomes the host name)'],
      ['egret: error: no image named windows (egret vm images lists them)'],
      ['egret: error: no machine type named huge (egret vm types lists them)'],
      ['egret: error: no key pair named nope (egret keypair list shows them)'],
      ['egret: error: the disk size is a whole number of GB from 8 to 1000'],
      ['egret: error: the name mei-laptop is taken by another machine of the network'],
      ['egret: error: no VM named nothing (egret vm list shows them)'],
      ['egret: error: the file is not an OpenSSH public key (ssh-ed25519 AAAA… comment); import the .pub file, never the private key'],
      ['egret: error: a key pair named mei-laptop already exists'],
      ['egret: error: cannot read nope.pub: no such file or directory'],
      ['egret: error: no key pair named nope'],
      ['egret: error: no disk disk-0009 (egret disk list shows them)'],
      ['egret: error: no static IP 198.51.100.99 in the account (egret ip list shows them)'],
    ]);
    expect(s.state.cloud!.vms).toEqual([]);
  });
  it('imports the learner\'s public key with ssh-keygen\'s fingerprint, lists and deletes key pairs', () => {
    const s = lab('ssh-keygen -lf ~/.ssh/id_ed25519.pub', IMPORT, 'egret keypair list', 'egret keypair delete mei-laptop', 'egret keypair list');
    const fp = s.log[0].out[0].split(' ')[1];
    expect(s.log[1].out).toEqual([`Imported key pair mei-laptop (ED25519 ${fp})`]);
    expect(s.log[2].out.map(cells)).toEqual([['NAME', 'TYPE', 'FINGERPRINT'], ['mei-laptop', 'ED25519', fp]]);
    expect(s.log[3].out).toEqual(['Deleted key pair mei-laptop']);
    expect(s.log[4].out).toEqual(['No key pairs.']);
    expect(s.state.cloud!.keys).toEqual([]);
    expect(KEY.publicLine.startsWith('ssh-ed25519 ')).toBe(true);
  });
});

describe('determinism', () => {
  it('gives the same ids, addresses, host keys and output on every run', () => {
    const cmds = [IMPORT, CREATE_WEB, 'egret vm stop web-1', 'egret vm start web-1', 'egret vm show web-1', 'egret vm console web-1', 'egret billing'];
    const a = lab(...cmds), b = lab(...cmds);
    expect(a.log).toEqual(b.log);
    expect(a.state.cloud!.vms.map(v => [v.id, v.publicIp, v.privateIp, v.disk])).toEqual([['vm-0001', '203.0.113.11', '10.0.1.11', 'disk-0001']]);
    expect(machineState(cloudLab).cloud).toEqual(machineState(cloudLab).cloud);
  });
  it('builds the account quickly', () => {
    const t0 = Date.now();
    lab(IMPORT, CREATE_WEB, 'egret vm create --name web-2 --image ubuntu-24.04 --type std-2 --key mei-laptop --user-data init-web.sh', 'egret vm stop web-1', 'egret vm start web-1', 'egret vm terminate web-2');
    expect(Date.now() - t0).toBeLessThan(2000);
  });
});
