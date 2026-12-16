import { spawnSync } from 'node:child_process';
import { existsSync, readdirSync, readFileSync } from 'node:fs';
import path from 'node:path';
import { describe, expect, it } from 'vitest';
import { GROUPS, problems, REQUIRED } from '../scripts/ci/gates.mjs';

// GOV-01: `gates` is the one check a merge waits for, so it must not pass unless every required job did.
const ROOT = path.join(__dirname, '..');
const workflow = readFileSync(path.join(ROOT, '.github/workflows/trials-ci.yml'), 'utf8');
/** The jobs of a workflow file: id → its text. */
const jobsOf = (text: string) => new Map(text.slice(text.indexOf('\njobs:\n') + 7).split(/^(?= {2}[\w-]+:\n)/m)
  .flatMap(block => { const m = /^ {2}([\w-]+):\n/.exec(block); return m ? [[m[1], block] as const] : []; }));
const jobs = jobsOf(workflow), gates = jobs.get('gates') ?? '';
const said = (groups: readonly string[]) => Object.fromEntries(groups.map(g => [g, 'success']));
const passed = Object.fromEntries(REQUIRED.map(job => [job, { result: 'success', outputs: said(GROUPS[job] ?? []) }]));
const run = (NEEDS?: string) => spawnSync(process.execPath, [path.join(ROOT, 'scripts/ci/gates.mjs')], { env: { ...process.env, NEEDS }, encoding: 'utf8' });

describe('the verdict fails closed', () => {
  it('passes only when every required job succeeded', () => {
    expect(problems(passed)).toEqual([]);
    expect(run(JSON.stringify(passed)).status).toBe(0);
  });
  it.each(['failure', 'cancelled', 'skipped', 'timed_out', 'neutral', '', null, undefined, 'SUCCESS'])('a required job that reports %s fails it', result => {
    for (const job of REQUIRED) {
      expect(problems({ ...passed, [job]: { result } })).toHaveLength(1);
      expect(run(JSON.stringify({ ...passed, [job]: { result } })).status).toBe(1);
    }
  });
  it('one bad job among good ones fails it', () => {
    const two = ['verify', 'ml-python'];
    expect(problems({ verify: { result: 'success' }, 'ml-python': { result: 'success' } }, two)).toEqual([]);
    for (const result of ['failure', 'cancelled', 'skipped']) expect(problems({ verify: { result: 'success' }, 'ml-python': { result } }, two)).toEqual([`ml-python: ${result}`]);
    expect(problems({ verify: { result: 'success' } }, two)).toEqual(['ml-python: no result']);
  });
  it('a job in groups fails it when one group is missing, though the job itself reports success', () => {
    expect(GROUPS).toEqual({ 'dl-python': ['engines', 'lessons-1', 'lessons-2'] });
    for (const [job, groups] of Object.entries(GROUPS)) for (const left of groups) {
      // What GitHub hands over when a group is taken out of the matrix: the others succeeded, so the job did.
      const needs = { ...passed, [job]: { result: 'success', outputs: said(groups.filter(g => g !== left)) } };
      expect(problems(needs)).toEqual([`${job}: the group ${left} did not say that it passed`]);
      const verdict = run(JSON.stringify(needs));
      expect(verdict.status).toBe(1); expect(verdict.stdout).toContain('gates: FAILED');
      // A group that was skipped, cancelled or failed has said nothing; whatever else it says is not a pass either.
      for (const word of ['', 'failure', 'cancelled', 'skipped', 'SUCCESS', null, true]) expect(problems({ ...passed, [job]: { result: 'success', outputs: { ...said(groups), [left]: word } } }), String(word)).toHaveLength(1);
      // And a group that passed does not make up for a job that did not.
      for (const result of ['failure', 'cancelled', 'skipped']) expect(problems({ ...passed, [job]: { result, outputs: said(groups) } })).toEqual([`${job}: ${result}`]);
    }
    expect(problems({ ...passed, 'dl-python': { result: 'success' } })).toHaveLength(GROUPS['dl-python'].length);
  });
  it('a missing, unreadable or undeclared result fails it', () => {
    for (const needs of [undefined, '', 'null', '[]', '{}', '{', '"success"']) expect(run(needs).status, String(needs)).toBe(1);
    expect(problems({ ...passed, extra: { result: 'success' } })).toEqual(['extra: not declared in scripts/ci/gates.mjs']);
    expect(problems(passed, [])).not.toEqual([]);
  });
});

describe('the workflow gives the verdict every job', () => {
  it('every job but gates is required, and gates waits for each of them', () => {
    expect([...jobs.keys()].filter(id => id !== 'gates').sort()).toEqual([...REQUIRED].sort());
    const needs = /^ {4}needs: \[([^\]]*)\]$/m.exec(gates)?.[1].split(',').map(s => s.trim()) ?? [];
    expect([...needs].sort()).toEqual([...REQUIRED].sort());
  });
  it('every job in groups is declared with all of them, and each group says by its own name that it passed', () => {
    const matrix = [...jobs].filter(([, job]) => /^ {4}strategy:$/m.test(job));
    expect(matrix.map(([id]) => id)).toEqual(Object.keys(GROUPS));
    for (const [id, job] of matrix) {
      expect([...job.matchAll(/^ {10}- group: (.+)$/gm)].map(m => m[1]), id).toEqual(GROUPS[id]);
      expect(/^ {4}outputs:\n((?: {6}.*\n)+)/m.exec(job)?.[1], id).toBe(GROUPS[id].map(g => `      ${g}: \${{ steps.passed.outputs.${g} }}\n`).join(''));
      // Said in the step right after the tests, which runs only when every step before it succeeded.
      const steps = job.split(/^(?= {6}- )/m).slice(1), tests = steps.findIndex(s => s.includes('pnpm exec vitest run'));
      expect(steps[tests + 1], id).toBe('      - name: This group passed\n        id: passed\n        run: echo "${{ matrix.group }}=success" >> "$GITHUB_OUTPUT"\n');
      expect(job.match(/GITHUB_OUTPUT/g), id).toHaveLength(1);
    }
  });
  it('gates runs whatever became of the others, and reads their results', () => {
    expect(gates).toMatch(/^ {4}if: always\(\)$/m);
    expect(gates).toContain('NEEDS: ${{ toJSON(needs) }}');
    expect(gates).toMatch(/^ {8}run: node scripts\/ci\/gates\.mjs$/m);
    // One check is called gates: no job renames itself to it or away from it.
    expect(workflow).not.toMatch(/^ {4}name:/m);
  });
  it('no required job can be left out or failed quietly', () => {
    expect(workflow).not.toContain('continue-on-error');
    for (const id of REQUIRED) expect(jobs.get(id), id).not.toMatch(/^ {4}if:/m);
    // A step may be conditional only as declared here: the base step fails the job when either is wrongly left out.
    const conditions = [...workflow.matchAll(/^ {8}if: (.+)$/gm)].map(m => m[1]);
    const declared = ["github.event_name == 'push' && github.event.forced", "steps.base.outputs.mode == 'bootstrap'", 'always()'];
    expect(conditions.filter(c => !declared.includes(c))).toEqual([]);
  });
  it('a newer push cancels only its own pull request; each main commit keeps its own run', () => {
    expect(workflow).toContain("group: trials-ci-${{ github.event_name == 'push' && github.sha || github.ref }}");
  });
  it('every test file runs: what the full run leaves out, another job runs by name', () => {
    // A job with fixed groups (dl-python) runs its one command once for each group's files.
    const commands = [...jobs.values()].flatMap(job => [...job.matchAll(/^ {8}run: (.*pnpm exec vitest run.*)$/gm)].flatMap(([, command]) =>
      command.includes('${{ matrix.files }}') ? [...job.matchAll(/^ {12}files: (.+)$/gm)].map(m => command.replace('${{ matrix.files }}', m[1])) : [command]));
    expect(commands.join('\n')).not.toContain('${{ matrix');
    const full = commands.filter(c => c.includes('--exclude'));
    expect(full).toHaveLength(1);
    expect(jobs.get('unit')).toContain(full[0]);
    // The full run takes every file: no path, no name filter, no shard, nothing that passes without tests.
    expect(full[0].replace(/ --exclude \S+/g, '')).toBe('pnpm exec vitest run --maxWorkers=2');
    const excluded = [...full[0].matchAll(/--exclude (\S+)/g)].map(m => m[1]);
    expect(new Set(excluded).size).toBe(excluded.length);
    for (const file of excluded) {
      expect(existsSync(path.join(ROOT, file)), file).toBe(true);
      const by = commands.filter(c => c !== full[0] && c.split(' ').includes(file));
      expect(by, file).toHaveLength(1);
      expect(by[0], file).not.toMatch(/--(?:testNamePattern|shard|passWithNoTests|exclude)\b| -t /);
    }
  });
  it('a test file that starts a browser runs in the job that installs it', () => {
    const files = readdirSync(__dirname).filter(f => /\.test\.tsx?$/.test(f) && /from '\.\/support\/webcode-browser'/.test(readFileSync(path.join(__dirname, f), 'utf8')));
    expect(files).toContain('webcode-runner.test.ts');
    const job = jobs.get('webcode') ?? '', command = /^ {8}run: (pnpm exec vitest run.*)$/m.exec(job)?.[1].split(' ') ?? [];
    expect(job).toContain('run: pnpm exec playwright install --with-deps --only-shell chromium');
    for (const f of files) expect(command, f).toContain(`tests/${f}`);
  });
  it('the jobs that run compiled programs fail when a compiler is missing: those tests would be skipped', () => {
    for (const id of ['unit', 'programs']) expect(jobs.get(id), id).toContain('run: javac -version && java -version && g++ --version && python3 --version');
  });
  it('the time limit stays', () => { expect(jobs.get('verify')).toMatch(/^ {4}timeout-minutes: 45$/m); });
  it('the job reader sees a job that nobody declared', () => {
    expect([...jobsOf(workflow + '  sneaky:\n    runs-on: ubuntu-latest\n').keys()]).toContain('sneaky');
  });
});
