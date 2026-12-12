import { readFileSync } from 'node:fs';
import path from 'node:path';
import { describe, expect, it } from 'vitest';

// INFRA-CF-01: the deployment's workflow and Wrangler's configuration, read as text. It says nothing about a run.
const ROOT = path.join(__dirname, '..');
const file = (name: string) => readFileSync(path.join(ROOT, name), 'utf8');
const workflow = file('.github/workflows/deploy.yml'), pins = file('docs/exam-system/governance/ACTION_PINS.md');
const build = workflow.slice(workflow.indexOf('\n  build:'), workflow.indexOf('\n  deploy:')), deploy = workflow.slice(workflow.indexOf('\n  deploy:'));

describe('the deployment', () => {
  it('never starts from a pull request or a bare push', () => {
    const on = workflow.slice(workflow.indexOf('\non:'), workflow.indexOf('\npermissions:'));
    expect([...on.matchAll(/^ {2}(\w+):/gm)].map(m => m[1])).toEqual(['workflow_run', 'workflow_dispatch']);
    expect(on).toContain('workflows: [trials-ci]');
  });
  it('the public site follows only a successful trials-ci run of a push to this repository\'s main, once switched on', () => {
    for (const need of ["vars.CLOUDFLARE_PRODUCTION == 'on'", "workflow_run.conclusion == 'success'", "workflow_run.event == 'push'", "workflow_run.head_branch == 'main'", 'workflow_run.head_repository.full_name == github.repository']) expect(build).toContain(need);
    expect(deploy).toContain('needs: build\n');
    expect(workflow).not.toMatch(/always\(\)|continue-on-error|\|\| true/);
  });
  it('the token reaches one step, in the job that installs nothing of the site', () => {
    expect(build).not.toContain('secrets.');
    expect([...workflow.matchAll(/secrets\.(\w+)/g)].map(m => m[1])).toEqual(['CLOUDFLARE_API_TOKEN', 'CLOUDFLARE_ACCOUNT_ID']);
    expect([...deploy.matchAll(/pnpm install.*\n\s+(.*)/g)].map(m => m[1])).toEqual(['working-directory: tools/deploy']);
    expect(workflow).toMatch(/^permissions:\n {2}contents: read\n\n/m);
    expect(workflow.match(/^\s*permissions:/gm)).toHaveLength(1);
  });
  it('uses only pinned actions that ACTION_PINS.md records', () => {
    const uses = [...workflow.matchAll(/uses: (\S+)@([0-9a-f]{40}) # (v[\d.]+)/g)];
    expect(uses).toHaveLength(workflow.match(/uses:/g)!.length);
    for (const [, name, sha, tag] of uses) expect(pins).toMatch(new RegExp(`\`${name}\`.*\`${tag.replaceAll('.', '\\.')}\`.*\`${sha}\``));
  });
});

describe('wrangler.jsonc', () => {
  const config = JSON.parse(file('wrangler.jsonc').replace(/^\s*\/\/.*$/gm, ''));
  it('serves files only: no code, no binding, no variable, no domain', () => {
    expect(Object.keys(config).sort()).toEqual(['$schema', 'assets', 'compatibility_date', 'env', 'name']);
    expect(config.assets).toEqual({ directory: './out', html_handling: 'auto-trailing-slash', not_found_handling: '404-page' });
  });
  it('keeps the test site and the public one apart', () => {
    expect(config.env).toEqual({ staging: { name: 'logic-island-staging', workers_dev: true, preview_urls: false }, production: { name: 'logic-island', workers_dev: true, preview_urls: false } });
  });
});
