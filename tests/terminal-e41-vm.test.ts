import { describe, expect, it } from 'vitest';
import { createVm, stopVm, startVm, terminateVm, vmMachine } from '@/lib/terminal/egret-account';
import { machineState } from '@/lib/terminal/lesson';
import { CLOUD_PROFILE } from '@/lib/terminal/shell';
import { cloudLab, CREATE_WEB, IMPORT, lab, SSH } from './support/cloud-fixture';

/*
 * Engine stage E41 (docs/curriculum/CLD0_E41_CLOUD.md §3–§5): a VM's life — create (user data run once by the E8
 * interpreter), ssh into it with the imported key (E7), curl the web server its user data installed, stop and start (a new
 * public IP unless a static IP is attached; the data stays; user data does not run again), resize, terminate (the root disk
 * deleted unless kept), the bill, and the account operations E42 will share.
 */
const cells = (line: string) => line.trim().split(/\s{2,}/);
const web = (...more: string[]) => lab(IMPORT, CREATE_WEB, ...more);

describe('create: a VM booted from the template, its user data run once by cloud-init', () => {
  it('prints the new VM, lists it and shows it', () => {
    const s = web('egret vm list', 'egret vm show web-1');
    expect(s.log[1].out).toEqual(['Created vm-0001 (web-1) in egret-north-1a', '  Type:       std-2 (2 vCPU, 8 GiB)', '  Image:      ubuntu-24.04', '  Public IP:  203.0.113.10', '  Private IP: 10.0.1.11',
      '  User data:  exit status 0 (egret vm console web-1 shows its output)', 'Log in with: ssh ubuntu@203.0.113.10']);
    expect(s.log[2].out.map(cells)).toEqual([['ID', 'NAME', 'TYPE', 'IMAGE', 'STATUS', 'PUBLIC IP', 'PRIVATE IP'], ['vm-0001', 'web-1', 'std-2', 'ubuntu-24.04', 'running', '203.0.113.10', '10.0.1.11']]);
    expect(s.log[3].out).toEqual(['ID:         vm-0001', 'Name:       web-1', 'Status:     running', 'Type:       std-2 (2 vCPU, 8 GiB, 12.0/hr)', 'Image:      ubuntu-24.04 (Ubuntu 24.04 LTS)',
      'Zone:       egret-north-1a', 'Key pair:   mei-laptop', 'Public IP:  203.0.113.10 (ephemeral: it changes when the VM is stopped and started)', 'Private IP: 10.0.1.11',
      'Root disk:  disk-0001, 20 GB, deleted on termination', 'User data:  succeeded at the first boot (exit status 0)', 'Launched:   2026-11-22 10:00:00', 'Tags:       -']);
  });
  it('runs the user data as root with the E8 interpreter: apt installs nginx, which starts and serves the page', () => {
    const s = web('egret vm console web-1', 'curl -s http://203.0.113.10/', 'curl -sI http://203.0.113.10/');
    const console = s.log[2].out;
    expect(console.slice(0, 3)).toEqual(['Booting Ubuntu 24.04 LTS on std-2 (2 vCPU, 8 GiB)', 'cloud-init: set the host name to web-1', 'cloud-init: added key pair mei-laptop to /home/ubuntu/.ssh/authorized_keys']);
    expect(console[3]).toBe('-----BEGIN SSH HOST KEY FINGERPRINTS-----');
    expect(console[4]).toMatch(/^256 SHA256:\S+ root@web-1 \(ED25519\)$/);
    expect(console).toContain('cloud-init: running user data (/var/lib/cloud/instance/scripts/part-001)');
    expect(console).toContain('Setting up nginx (1.24.0-2ubuntu7) ...');
    expect(console.slice(-2)).toEqual(['cloud-init: user data finished with exit status 0', 'web-1 login:']);
    expect(s.log[3].out).toEqual(['<h1>lighthouse web-1</h1>']);
    expect(s.log[4].out[0]).toBe('HTTP/1.1 200 OK');
  });
  it('keeps a failing user data\'s output and status, and refuses #cloud-config and other files', () => {
    const s = lab(IMPORT, 'egret vm create --name bad --image ubuntu-24.04 --type micro-1 --key mei-laptop --user-data broken.sh', 'egret vm console bad',
      'egret vm create --name c --image ubuntu-24.04 --type micro-1 --user-data cloud.yaml', 'egret vm create --name c --image ubuntu-24.04 --type micro-1 --user-data other.pub',
      'egret vm create --name c --image ubuntu-24.04 --type micro-1 --user-data nope.sh');
    expect(s.log[1].out).toContain('  User data:  exit status 100 (egret vm console bad shows its output)');
    expect(s.log[2].out).toContain('E: Unable to locate package nginxx');
    expect(s.log[2].out).not.toContain('never');
    expect(s.log[2].out.at(-2)).toBe('cloud-init: user data finished with exit status 100');
    expect(s.log.slice(3).map(l => l.err)).toEqual([
      ['egret: error: cloud.yaml: user data must be a shell script starting with #!/bin/bash or #!/bin/sh（模擬環境不處理 #cloud-config，只在課文說明）'],
      ['egret: error: other.pub: user data must be a shell script starting with #!/bin/bash or #!/bin/sh'],
      ['egret: error: cannot read nope.sh: no such file or directory'],
    ]);
    expect(s.state.cloud!.vms.map(v => v.name)).toEqual(['bad']);
  });
});

describe('ssh into the VM (E7) with the imported key', () => {
  it('logs in as ubuntu with the learner\'s key and sees what the user data did', () => {
    const s = web(`${SSH} ubuntu@203.0.113.10 'hostname; whoami; systemctl is-active nginx; systemctl is-enabled nginx; dpkg -l nginx | tail -1 | cut -c1-30'`,
      'ssh ubuntu@203.0.113.10 \'sudo cat /var/log/cloud-init-output.log | tail -1; ls -l /var/log/cloud-init-output.log | tr -s " " | cut -d" " -f1,2,3; head -1 /etc/os-release\'', 'ssh ubuntu@203.0.113.10 \'ip -br addr; df -h / | tail -1\'');
    expect(s.log[2].err).toEqual(["Warning: Permanently added '203.0.113.10' (ED25519) to the list of known hosts."]);
    expect(s.log[2].out).toEqual(['web-1', 'ubuntu', 'active', 'enabled', 'ii  nginx          1.24.0-2ubu']);
    expect(s.log[3].out).toEqual(['cloud-init: user data finished with exit status 0', '-rw-r----- root adm', 'PRETTY_NAME="Ubuntu 24.04.1 LTS"']);
    expect(s.log[4].out.map(cells)).toEqual([['lo', 'UNKNOWN', '127.0.0.1/8 ::1/128'], ['eth0', 'UP', expect.stringMatching(/^10\.0\.1\.11\/24 fe80::/)], ['/dev/vda1', '20G', '2.1G', '18G', '11% /']]);
  });
  it('accepts the host key the console printed, refuses another key, and has no password login', () => {
    const s = web('egret vm console web-1', `${SSH} ubuntu@203.0.113.10 true`, 'ssh-keygen -lf ~/.ssh/known_hosts', `${SSH} -i other.pub ubuntu@203.0.113.10 true`,
      'egret vm create --name nokey --image ubuntu-24.04 --type micro-1', `${SSH} ubuntu@203.0.113.11 true`);
    const fp = s.log[2].out[4].split(' ')[1];
    expect(s.log[4].out.join('\n')).toContain(fp);
    expect(s.log[6].out).toEqual(['Created vm-0002 (nokey) in egret-north-1a', '  Type:       micro-1 (1 vCPU, 1 GiB)', '  Image:      ubuntu-24.04', '  Public IP:  203.0.113.11', '  Private IP: 10.0.1.12',
      '  User data:  none', 'No key pair: nobody can log in with a key (password login is off in the image).']);
    expect(s.log[7]).toMatchObject({ status: 255, err: ["Warning: Permanently added '203.0.113.11' (ED25519) to the list of known hosts.", 'ubuntu@203.0.113.11: Permission denied (publickey).'] });
  });
  it('reaches a VM\'s private IP only from its subnet: from the learner\'s machine it times out, from another VM it answers', () => {
    const s = web('egret vm create --name db-1 --image ubuntu-24.04 --type micro-1 --key mei-laptop', 'curl -s -m 2 http://10.0.1.11/', `${SSH} ubuntu@10.0.1.11 true`,
      `${SSH} ubuntu@203.0.113.11 'curl -s http://10.0.1.11/'`, 'ssh web-1 true');
    expect(s.log[3].status).toBe(28);
    expect(s.log[4].err).toEqual(['ssh: connect to host 10.0.1.11 port 22: Connection timed out']);
    expect(s.log[5].out).toEqual(['<h1>lighthouse web-1</h1>']);
    expect(s.log[6].err).toEqual(['ssh: Could not resolve hostname web-1: Name or service not known']);
  });
});

describe('stop and start: the disk stays, the public IP changes', () => {
  it('releases the public IP on stop and gives a new one on start; the page and the files are still there; user data does not run again', () => {
    const s = web(`${SSH} ubuntu@203.0.113.10 'echo kept > notes.txt'`, 'egret vm stop web-1', 'curl -s -m 2 http://203.0.113.10/', 'egret vm list', 'egret vm start web-1', 'egret vm list',
      'curl -s http://203.0.113.11/', `${SSH} ubuntu@203.0.113.11 'cat notes.txt; systemctl is-active nginx; uptime'`, 'egret vm console web-1');
    expect(s.log[3].out).toEqual(['Stopped vm-0001 (web-1)', 'Released public IP 203.0.113.10']);
    expect(s.log[4].status).toBe(28);
    expect(cells(s.log[5].out[1])).toEqual(['vm-0001', 'web-1', 'std-2', 'ubuntu-24.04', 'stopped', '-', '10.0.1.11']);
    expect(s.log[6].out).toEqual(['Started vm-0001 (web-1)', 'Public IP: 203.0.113.11']);
    expect(cells(s.log[7].out[1])).toEqual(['vm-0001', 'web-1', 'std-2', 'ubuntu-24.04', 'running', '203.0.113.11', '10.0.1.11']);
    expect(s.log[8].out).toEqual(['<h1>lighthouse web-1</h1>']);
    expect(s.log[9].out.slice(0, 2)).toEqual(['kept', 'active']);
    expect(s.log[9].out[2]).toMatch(/ up 0 min,/);
    const console = s.log[10].out;
    expect(console.filter(l => l === 'cloud-init: running user data (/var/lib/cloud/instance/scripts/part-001)')).toHaveLength(1);
    expect(console.slice(-6)).toEqual(['Booting Ubuntu 24.04 LTS on std-2', 'cloud-init: user data runs only at the first boot (not again)', '-----BEGIN SSH HOST KEY FINGERPRINTS-----', console[4], '-----END SSH HOST KEY FINGERPRINTS-----', 'web-1 login:']);
    expect(s.state.cloud!.vms[0].events.map(e => e.what)).toEqual(['created', 'stopped', 'started']);
  });
  it('keeps the host key through stop and start: known_hosts still matches at a static IP', () => {
    const s = web('egret ip allocate', 'egret ip attach 198.51.100.20 --vm web-1', `${SSH} ubuntu@198.51.100.20 true`, 'egret vm stop web-1', 'egret vm start web-1',
      'ssh -o StrictHostKeyChecking=yes ubuntu@198.51.100.20 hostname');
    expect(s.last).toEqual({ out: ['web-1'], err: [], status: 0 });
  });
  it('keeps a static IP through stop and start, and detaching gives a new ephemeral IP', () => {
    const s = web('egret ip allocate', 'egret ip attach 198.51.100.20 --vm web-1', 'curl -s http://198.51.100.20/', 'curl -s -m 2 http://203.0.113.10/', 'egret vm stop web-1', 'egret vm show web-1',
      'egret vm start web-1', 'curl -s http://198.51.100.20/', 'egret ip release 198.51.100.20', 'egret ip detach 198.51.100.20', 'egret ip release 198.51.100.20', 'egret ip list');
    expect(s.log[2].out).toEqual(['Allocated static IP 198.51.100.20']);
    expect(s.log[3].out).toEqual(['Attached 198.51.100.20 to vm-0001 (web-1)', 'Released public IP 203.0.113.10']);
    expect(s.log[4].out).toEqual(['<h1>lighthouse web-1</h1>']);
    expect(s.log[5].status).toBe(28);
    expect(s.log[6].out).toEqual(['Stopped vm-0001 (web-1)', 'Static IP 198.51.100.20 stays attached']);
    expect(s.log[7].out).toContain('Public IP:  198.51.100.20 (static, attached)');
    expect(s.log[8].out).toEqual(['Started vm-0001 (web-1)', 'Public IP: 198.51.100.20 (static)']);
    expect(s.log[9].out).toEqual(['<h1>lighthouse web-1</h1>']);
    expect(s.log[10].err).toEqual(['egret: error: 198.51.100.20 is attached to a VM; detach it first']);
    expect(s.log[11].out).toEqual(['Detached 198.51.100.20 from vm-0001 (web-1)', 'New public IP: 203.0.113.11']);
    expect(s.log[12].out).toEqual(['Released static IP 198.51.100.20']);
    expect(s.log[13].out).toEqual(['No static IPs.']);
  });
  it('refuses to start a running VM, stop a stopped one, or resize a running one; resize changes the CPUs at the next start', () => {
    const s = web('egret vm start web-1', 'egret vm resize web-1 --type std-4', 'egret vm stop web-1', 'egret vm stop web-1', 'egret vm resize web-1 --type std-2', 'egret vm resize web-1 --type cpu-4',
      'egret vm start web-1', `${SSH} ubuntu@203.0.113.11 'free -m | head -2'`, 'egret vm show web-1');
    expect(s.log.slice(2, 7).map(l => [...l.out, ...l.err])).toEqual([
      ['egret: error: vm-0001 (web-1) is running'], ['egret: error: stop vm-0001 (web-1) before changing its type (it is running)'], ['Stopped vm-0001 (web-1)', 'Released public IP 203.0.113.10'],
      ['egret: error: vm-0001 (web-1) is stopped'], ['egret: error: vm-0001 (web-1) is already std-2'],
    ]);
    expect(s.log[7].out).toEqual(['Changed vm-0001 (web-1) from std-2 to cpu-4']);
    expect(s.log[10].out).toContain('Type:       cpu-4 (4 vCPU, 8 GiB, 20.0/hr)');
    expect(vmMachine(s.state, s.state.cloud!.vms[0])!.clock!.cpus).toBe(4);
  });
});

describe('terminate: the VM is gone and so is its root disk, unless kept', () => {
  it('deletes the root disk and its data by default', () => {
    const s = web('egret vm terminate web-1', 'egret vm list', 'egret disk list', 'curl -s -m 2 http://203.0.113.10/', 'egret vm terminate web-1', 'egret vm start web-1', 'egret vm console web-1', 'egret billing');
    expect(s.log[2].out).toEqual(['Terminated vm-0001 (web-1)', 'Deleted root disk disk-0001 (20 GB)']);
    expect(cells(s.log[3].out[1])).toEqual(['vm-0001', 'web-1', 'std-2', 'ubuntu-24.04', 'terminated', '-', '-']);
    expect(s.log[4].out).toEqual(['No disks.']);
    expect(s.log[5].status).toBe(28);
    expect(s.log[6].err).toEqual(['egret: error: vm-0001 (web-1) is already terminated']);
    expect(s.log[7].err).toEqual(['egret: error: vm-0001 (web-1) is terminated']);
    expect(s.log[8].out).toEqual(['（模擬環境：終止的虛擬機沒有主控台）']);
    expect(s.log[9].out.slice(0, -1).map(cells)).toEqual([['RESOURCE', 'STATUS', 'PER HOUR', 'PER MONTH'], ['TOTAL', '0.00', '0']]);
    expect(s.state.net!.hosts).toEqual([]);
  });
  it('keeps a --keep-disk root disk with its files (billed) until it is deleted; the name can be used again', () => {
    const s = lab(IMPORT, 'egret vm create --name db-1 --image ubuntu-22.04 --type mem-2 --key mei-laptop --user-data note.sh --keep-disk --disk-size 50 --tag env=dev', 'egret vm stop db-1', 'egret vm terminate db-1',
      'egret disk list', 'egret billing', 'egret disk delete disk-0001', 'egret disk list', 'egret vm create --name db-1 --image ubuntu-22.04 --type mem-2', 'egret disk delete disk-0002');
    expect(s.log[3].out).toEqual(['Terminated vm-0001 (db-1)', 'Kept root disk disk-0001 (50 GB): it is billed until you delete it (egret disk delete disk-0001)']);
    expect(s.log[4].out.map(cells)).toEqual([['ID', 'SIZE', 'STATUS', 'VM', 'DELETE ON TERMINATION'], ['disk-0001', '50 GB', 'available', '-', 'no']]);
    expect(s.log[5].out.slice(1, -1).map(cells)).toEqual([['disk-0001 (50 GB)', 'available', '0.21', '150'], ['TOTAL', '0.21', '150']]);
    expect(s.log[6].out).toEqual(['Deleted disk-0001 (50 GB)']);
    expect(s.log[7].out).toEqual(['No disks.']);
    expect(s.log[8].out[0]).toBe('Created vm-0002 (db-1) in egret-north-1a');
    expect(s.log[9].err).toEqual(['egret: error: disk-0002 is the root disk of vm-0002 (db-1); terminate the VM to free it']);
  });
});

describe('the bill', () => {
  it('charges running VMs by type, every disk by size and idle static IPs; a stopped VM costs only its disk', () => {
    const s = web('egret billing', 'egret ip allocate', 'egret vm stop web-1', 'egret billing');
    expect(s.log[2].out.slice(0, -1).map(cells)).toEqual([['RESOURCE', 'STATUS', 'PER HOUR', 'PER MONTH'], ['vm-0001 web-1 (std-2)', 'running', '12.00', '8760'], ['disk-0001 (20 GB)', 'in-use', '0.08', '60'], ['TOTAL', '12.08', '8820']]);
    expect(s.log[2].out.at(-1)).toBe('（價格是教學用的虛構數字，單位：元；一個月以 730 小時計）');
    expect(s.log[5].out.slice(1, -1).map(cells)).toEqual([['vm-0001 web-1 (std-2)', 'stopped', '0.00', '0'], ['disk-0001 (20 GB)', 'in-use', '0.08', '60'], ['198.51.100.20', 'idle', '0.50', '365'], ['TOTAL', '0.58', '425']]);
  });
});

describe('the account operations (egret-account.ts, shared with E42)', () => {
  it('are pure functions of the state that egret only prints', () => {
    const s0 = machineState(cloudLab);
    const r = createVm(s0, { name: 'app', image: 'ubuntu-24.04', type: 'micro-1' }, CLOUD_PROFILE);
    if ('error' in r) throw new Error(r.error);
    expect(s0.cloud!.vms).toEqual([]);
    expect(r.vm).toMatchObject({ id: 'vm-0001', status: 'running', publicIp: '203.0.113.10' });
    const stopped = stopVm(r.state, 'app');
    if ('error' in stopped) throw new Error(stopped.error);
    const started = startVm(stopped.state, 'vm-0001');
    if ('error' in started) throw new Error(started.error);
    expect(started.vm.publicIp).toBe('203.0.113.11');
    const gone = terminateVm(started.state, 'app');
    expect('error' in gone ? gone.error : gone.disk).toBe('deleted');
    expect(createVm(s0, { name: 'app', image: 'nope', type: 'micro-1' }, CLOUD_PROFILE)).toEqual({ error: 'no image named nope (egret vm images lists them)' });
  });
});
