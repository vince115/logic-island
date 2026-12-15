import { existsSync, readFileSync } from 'node:fs';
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
  it('runs every test exactly once, as it is: no retry, no ignored failure, and the one filter comes with its opposite', () => {
    const rows = [...workflow.matchAll(/^ {10}- \{ group: ([\w-]+), select: (\S+), shard: (\d+)\/(\d+) \}$/gm)].map(m => ({ group: m[1], select: m[2], at: Number(m[3]), of: Number(m[4]) }));
    expect(rows).toHaveLength(workflow.match(/^ {10}- /gm)!.length); expect(new Set(rows.map(r => r.group)).size).toBe(rows.length);
    // A test either matches the pattern or does not, so the two selections share nothing and leave nothing out; and each is run whole.
    expect([...new Set(rows.map(r => r.select))].sort()).toEqual(['--grep', '--grep-invert']);
    for (const select of ['--grep', '--grep-invert']) {
      const of = rows.filter(r => r.select === select);
      expect(of.map(r => `${r.at}/${r.of}`), select).toEqual(of.map((_, i) => `${i + 1}/${of.length}`));
    }
    expect(workflow.match(/playwright test/g)).toHaveLength(1);
    expect(workflow).toContain("run: pnpm exec playwright test --workers=1 ${{ matrix.select }} 'large-text\\.spec\\.ts' --shard=${{ matrix.shard }} --reporter=list,json\n");
    expect(existsSync(path.join(__dirname, '../e2e/large-text.spec.ts')), 'the pattern names a spec there is').toBe(true);
    expect(workflow).not.toMatch(/continue-on-error|--retries|--pass-with-no-tests|\|\| true/);
    expect(workflow).toContain('fail-fast: false');
  });
  it('a group without a test fails: Playwright passes it, and the tests it should have had are in another group', () => {
    expect(workflow).toContain("run: jq -e '.stats | .expected + .unexpected + .flaky + .skipped > 0' test-results/report.json\n");
    expect(workflow).toMatch(/PLAYWRIGHT_JSON_OUTPUT_FILE: test-results\/report\.json\n/);
  });
  it('a group that does not end in time fails: the limit stays what it was', () => expect(workflow).toContain('timeout-minutes: 45\n'));
  it('frequent merges cannot starve it: a main run under way is never cancelled', () => {
    expect(workflow).toContain("cancel-in-progress: ${{ github.event_name == 'pull_request' }}");
    expect(workflow).toContain('group: e2e-${{ github.ref }}');
  });
  it('keeps the report of every run under its commit', () => expect(workflow).toMatch(/if: always\(\)\n.*upload-artifact.*\n {8}with:\n {10}name: e2e-\$\{\{ github\.sha \}\}-\$\{\{ matrix\.group \}\}\n/));
  it('tests the site with the flags production has', () => expect(workflow).not.toMatch(/LOGIC_ISLAND_/));
});
