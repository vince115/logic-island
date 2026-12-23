import { existsSync, readFileSync } from 'node:fs';
import path from 'node:path';
import { describe, expect, it } from 'vitest';
import suite from '../playwright.config';
import config from '../playwright.isolation.config';
import { chromiumOf } from './support/webcode-chromium';
import { lacking, owed, UNSURE } from './support/webcode-isolation';

// GOV-CI-02: the browser suite's workflow (.github/workflows/e2e.yml), read as text. It says nothing about a run.
const file = (name: string) => readFileSync(path.join(__dirname, '..', '.github/workflows', name), 'utf8');
const whole = file('e2e.yml'), gates = file('trials-ci.yml');
// The suite, the isolation tests in the engines it does not run in, and the web exercises in the whole Chromium.
const [workflow, isolation, exercises] = whole.split(/^(?= {2}# (?:ISOLATION-BROWSERS|WHOLE-CHROMIUM))/m);
const uses = [...whole.matchAll(/uses: (\S+) # (v[\d.]+)/g)].map(m => m[1]);

describe('the browser suite on main', () => {
  it('reads only: no write scope, no secret, no token, no privileged trigger', () => {
    expect(workflow).toMatch(/^permissions:\n {2}contents: read\n\n/m);
    expect(whole.match(/^\s*permissions:/gm)).toHaveLength(1);
    expect(whole).not.toMatch(/:\s*write\b|secrets\.|GITHUB_TOKEN|github\.token|pull_request_target|workflow_run/);
    expect(whole.match(/persist-credentials: false/g)).toHaveLength(whole.match(/actions\/checkout@/g)!.length);
  });
  it('uses only the actions trials-ci pins', () => {
    expect(uses).toHaveLength(whole.match(/uses:/g)!.length);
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
  it('tests the site with the flags production has', () => expect(whole).not.toMatch(/LOGIC_ISLAND_/));
});

// ISOLATION-BROWSERS: each engine keeps a learner's page in its frame by rules of its own, so Chromium's pass says nothing of the others'.
describe('the isolation tests in WebKit and Firefox', () => {
  it('is a job of its own with the same tests as Chromium has, in both engines, and with the tests that need the whole Chromium', () => {
    expect(isolation).toBeTruthy();
    expect(config.testMatch).toEqual(['preview-isolation.spec.ts', 'engine-noise.spec.ts', 'responsive-images.spec.ts', 'one-pixel-resize.spec.ts', 'link-hints-gap.spec.ts']);
    // The suite's browser is the headless shell, which never connects early: there link-hints.spec.ts could not fail.
    expect(config.testIgnore).toEqual([]);
    expect(suite.testIgnore).toEqual(['link-hints.spec.ts', 'link-hints-gap.spec.ts', 'page-zoom.spec.ts']);
    expect(config.projects!.map(p => p.testMatch)).toEqual([undefined, [...config.testMatch as string[], 'page-zoom.spec.ts'], ['link-hints.spec.ts', 'page-zoom.spec.ts', 'preview-start.spec.ts', 'preview-heights.spec.ts']]);
    for (const spec of [...config.testMatch as string[], 'link-hints.spec.ts', 'page-zoom.spec.ts', 'preview-start.spec.ts', 'preview-heights.spec.ts']) expect(existsSync(path.join(__dirname, '../e2e', spec)), spec).toBe(true);
    expect(config.projects!.map(p => [p.name, p.use!.defaultBrowserType, p.use!.isMobile ?? false])).toEqual([['mobile-webkit', 'webkit', true], ['desktop-firefox', 'firefox', false], ['whole-chromium', 'chromium', false]]);
    expect(isolation).toContain('run: pnpm exec playwright install --with-deps ${{ matrix.engine }}\n');
    // One job for each engine, each with its own engine and the same time limit.
    expect(isolation).toContain(`          - { project: mobile-webkit, engine: webkit }\n          - { project: desktop-firefox, engine: firefox }\n          # Without the headless shell, so that no test of this one can run in it.\n          - { project: whole-chromium, engine: --no-shell chromium }\n`);
    // Without a channel Playwright takes the headless shell for a test's `page`, whatever the project is called.
    expect(config.projects!.map(p => p.use!.channel)).toEqual([undefined, undefined, 'chromium']);
    expect(isolation).toMatch(/fail-fast: false\n/);
    expect(isolation).toMatch(/timeout-minutes: 20\n/);
    expect(config.projects?.map(p => p.name)).toEqual(['mobile-webkit', 'desktop-firefox', 'whole-chromium']);
    expect(isolation).toContain('run: pnpm exec playwright test --config=playwright.isolation.config.ts --project=${{ matrix.project }} --workers=1 --reporter=list,json\n');
  });
  it('takes nothing from the suite, and no pull request waits for it', () => {
    expect(workflow).not.toMatch(/isolation|webkit|firefox/i);
    expect(gates).not.toMatch(/isolation|e2e\.yml/);
    expect(isolation).not.toMatch(/^ {4}(?:if|needs):/m);
  });
  it('the controls ask for every attempt, but for three that Firefox now and then begins and cuts off', () => {
    expect(UNSURE).toEqual({ firefox: ['child-blank: form', 'child-blank: form-post', 'child-blank: link'] });
    const three = UNSURE.firefox, one = ['child-blank: link'];
    expect(owed('firefox', three, three)).toEqual([]);
    // Not without the browser's own word for it, and in no other browser.
    expect(owed('firefox', three, one)).toEqual(['child-blank: form', 'child-blank: form-post']);
    expect(owed('firefox', three, [])).toEqual(three);
    for (const browser of ['webkit', 'chromium']) expect(owed(browser, one, one), browser).toEqual(one);
    // The same three of any other document, and anything else of that one, fail in Firefox too.
    for (const other of ['child-srcdoc: form', 'child-written: form-post', 'written: link', 'child-blank: fetch', 'child-blank: beacon']) expect(owed('firefox', [...three, other], [...three, other])).toEqual([other]);
  });
  it('WebTransport is let off in WebKit alone, and only where the page has no such function', () => {
    const t = (page: string[], nested = page) => ({ page: { can: { globals: page } }, nested: { can: { globals: nested } } });
    expect(lacking('webkit', t(['WebTransport']))).toEqual([]);
    expect(lacking('webkit', t([]))).toEqual(['page: webtransport', 'nested: webtransport']);
    expect(lacking('webkit', t(['WebTransport'], []))).toEqual(['nested: webtransport']);
    for (const browser of ['chromium', 'firefox']) expect(lacking(browser, t([])), browser).toEqual([]);
  });
  it('a failure is a failure: no retry, none ignored, and a test that skips itself is not a pass', () => {
    expect(config.retries).toBe(0);
    expect(isolation).not.toMatch(/continue-on-error|--retries|--pass-with-no-tests|\|\| true/);
    // The job's engine and no other, with all of its tests, and every one passed: an engine or a test that is not there is no pass either.
    expect(isolation).toContain(`jq -e '[.. | objects | select(has("projectName") and has("results"))] | group_by(.projectName) | length == 1 and all(.[0].projectName == $ENV.PROJECT and length >= ({"mobile-webkit": 73, "desktop-firefox": 85, "whole-chromium": 51}[.[0].projectName] // 1e9) and all(.status == "expected"))' test-results/report.json\n`);
    expect(isolation).toContain('PROJECT: ${{ matrix.project }}\n');
    expect(isolation).toMatch(/if: always\(\)\n.*upload-artifact.*\n {8}with:\n {10}name: e2e-\$\{\{ github\.sha \}\}-isolation-\$\{\{ matrix\.project \}\}\n/);
  });
});

// WHOLE-CHROMIUM: a sandboxed frame has a process of its own in Chrome and in the whole Chromium, not in the headless shell of trials-ci.
describe('the web exercises in the whole Chromium', () => {
  it('is a job of its own: every right answer and typical mistake, in a browser that is not the headless shell', () => {
    expect(exercises).toBeTruthy();
    // Without the shell on the machine, a test that asked for it would have no browser, and CI fails without one.
    expect(exercises).toContain('run: pnpm exec playwright install --with-deps --no-shell chromium\n');
    expect(exercises).toContain('run: pnpm exec vitest run tests/curriculum-webcode.test.ts --maxWorkers=1 --reporter=default --reporter=json --outputFile.json=web-exercises.json\n');
    expect(exercises).toMatch(/env:\n {10}WEB_CODE_CHROMIUM: whole\n/);
    expect(existsSync(path.join(__dirname, 'curriculum-webcode.test.ts'))).toBe(true);
    expect(exercises).toMatch(/timeout-minutes: 20\n/);
  });
  it('a failure is a failure, and a test that did not run is not a pass; no pull request waits for it', () => {
    expect(exercises).toContain("run: jq -e '.success and .numPassedTests >= 191 and .numPassedTests == .numTotalTests' web-exercises.json\n");
    expect(exercises).not.toMatch(/continue-on-error|--retry|--passWithNoTests|\|\| true|^ {4}(?:if|needs):/m);
    expect(gates).not.toMatch(/WEB_CODE_CHROMIUM/);
  });
  it('the browser of the web-code tests is the headless shell, or the whole Chromium when that is asked for, and nothing else', () => {
    expect(chromiumOf(undefined)).toEqual({});
    expect(chromiumOf('whole')).toEqual({ channel: 'chromium' });
    for (const other of ['', 'shell', 'Whole', 'chrome']) expect(() => chromiumOf(other), other).toThrow('WEB_CODE_CHROMIUM');
  });
});
