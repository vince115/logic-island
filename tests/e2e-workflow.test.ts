import { readFileSync } from 'node:fs';
import path from 'node:path';
import { describe, expect, it } from 'vitest';

// GOV-CI-02: the browser suite's workflow (.github/workflows/e2e.yml), read as text. It says nothing about a run.
const file = (name: string) => readFileSync(path.join(__dirname, '..', '.github/workflows', name), 'utf8');
const workflow = file('e2e.yml'), gates = file('trials-ci.yml');
const uses = [...workflow.matchAll(/uses: (\S+) # (v[\d.]+)/g)].map(m => m[1]);

describe('the browser suite on main', () => {
  it('reads only: no write scope, no secret, no token, no privileged trigger', () => {
    expect(workflow).toMatch(/^permissions:\n {2}contents: read\n\n/m);
    expect(workflow.match(/^\s*permissions:/gm)).toHaveLength(1);
    expect(workflow).not.toMatch(/:\s*write\b|secrets\.|GITHUB_TOKEN|github\.token|pull_request_target|workflow_run/);
    expect(workflow).toContain('persist-credentials: false');
  });
  it('uses only the actions trials-ci pins', () => {
    expect(uses).toHaveLength(workflow.match(/uses:/g)!.length);
    for (const u of uses) expect(gates, u).toContain(u);
  });
  it('runs every spec of every shard, as it is: no retry, no filter, no ignored failure', () => {
    const shards = /shard: \[([\d, ]+)\]/.exec(workflow)![1].split(',').map(Number);
    expect(shards).toEqual(shards.map((_, i) => i + 1));
    expect(workflow).toContain(`run: pnpm exec playwright test --workers=1 --shard=\${{ matrix.shard }}/${shards.length} --reporter=list,json\n`);
    expect(workflow).not.toMatch(/continue-on-error|--retries|--grep|\|\| true/);
    expect(workflow).toContain('fail-fast: false');
  });
  it('frequent merges cannot starve it: a main run under way is never cancelled', () => {
    expect(workflow).toContain("cancel-in-progress: ${{ github.event_name == 'pull_request' }}");
    expect(workflow).toContain('group: e2e-${{ github.ref }}');
  });
  it('keeps the report of every run under its commit', () => expect(workflow).toMatch(/if: always\(\)\n.*upload-artifact.*\n {8}with:\n {10}name: e2e-\$\{\{ github\.sha \}\}-/));
  it('tests the site with the flags production has', () => expect(workflow).not.toMatch(/LOGIC_ISLAND_/));
});
