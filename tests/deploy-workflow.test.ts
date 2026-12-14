import { execFile, execFileSync } from 'node:child_process';
import { mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { createServer, type Server } from 'node:http';
import type { AddressInfo } from 'node:net';
import os from 'node:os';
import path from 'node:path';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';

// INFRA-CF-01: the deployment's workflow and Wrangler's configuration, read as text. It says nothing about a run.
const ROOT = path.join(__dirname, '..');
const file = (name: string) => readFileSync(path.join(ROOT, name), 'utf8');
const workflow = file('.github/workflows/deploy.yml'), pins = file('docs/exam-system/governance/ACTION_PINS.md');
const decide = workflow.slice(workflow.indexOf('\n  decide:'), workflow.indexOf('\n  build:')), build = workflow.slice(workflow.indexOf('\n  build:'), workflow.indexOf('\n  deploy:')), deploy = workflow.slice(workflow.indexOf('\n  deploy:'));

describe('the deployment', () => {
  it('never starts from a pull request or a bare push', () => {
    const on = workflow.slice(workflow.indexOf('\non:'), workflow.indexOf('\npermissions:'));
    expect([...on.matchAll(/^ {2}(\w+):/gm)].map(m => m[1])).toEqual(['workflow_run', 'workflow_dispatch']);
    expect(on).toContain('workflows: [trials-ci]');
  });
  it('the public site follows only a successful trials-ci run of a push to this repository\'s main, once switched on', () => {
    for (const need of ["vars.CLOUDFLARE_PRODUCTION == 'on'", "vars.PRODUCTION_ORIGIN != ''", "workflow_run.conclusion == 'success'", "workflow_run.event == 'push'", "workflow_run.head_branch == 'main'", 'workflow_run.head_repository.full_name == github.repository']) expect(decide).toContain(need);
    expect(build).toContain("needs: decide\n    if: needs.decide.outputs.deploy == 'true'\n");
    expect(deploy).toContain('needs: [decide, build]\n');
    expect(workflow).not.toMatch(/always\(\)|continue-on-error|\|\| true/);
  });
  it('the token reaches only the steps of Wrangler, in the job that installs nothing of the site', () => {
    expect(decide + build).not.toContain('secrets.');
    expect([...workflow.matchAll(/secrets\.(\w+)/g)].map(m => m[1])).toEqual(['CLOUDFLARE_API_TOKEN', 'CLOUDFLARE_API_TOKEN']);
    for (const step of deploy.split(/\n {6}- /)) if (step.includes('secrets.')) expect(step).toContain('tools/deploy/node_modules/.bin/wrangler');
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

describe('decide.mjs: is there anything to deploy', () => {
  let repo = '', server: Server, origin = '', online: string | undefined;
  const git = (...args: string[]) => execFileSync('git', ['-c', 'user.name=t', '-c', 'user.email=t@example.test', ...args], { cwd: repo, encoding: 'utf8' }).trim();
  const commit = (name: string) => { mkdirSync(path.dirname(path.join(repo, name)), { recursive: true }); writeFileSync(path.join(repo, name), `${Math.random()}`); git('add', '-A'); git('commit', '-qm', name); return git('rev-parse', 'HEAD'); };
  // The script asks for https; here it is given a plain local address through a copy with that one check widened.
  const run = async (sha: string, site = 'production') => {
    const script = path.join(repo, '..', `${path.basename(repo)}.mjs`), out = `${script}.out`;
    writeFileSync(script, file('scripts/deploy/decide.mjs').replace('/^https:\\/\\/[a-z0-9.-]+$/', '/^http:/')); writeFileSync(out, '');
    const code = await new Promise<number>(done => execFile(process.execPath, [script, origin, sha, site], { cwd: repo, env: { ...process.env, GITHUB_OUTPUT: out, GITHUB_STEP_SUMMARY: '' } }, e => done(e ? Number(e.code) : 0)));
    const said = readFileSync(out, 'utf8').trim(); rmSync(script); rmSync(out);
    return [code, said];
  };
  beforeAll(async () => {
    repo = mkdtempSync(path.join(os.tmpdir(), 'decide-')); git('init', '-q');
    server = createServer((_, r) => { r.statusCode = online ? 200 : 404; r.end(online ? JSON.stringify({ commit: online }) : ''); });
    await new Promise<void>(done => server.listen(0, '127.0.0.1', done));
    origin = `http://127.0.0.1:${(server.address() as AddressInfo).port}`;
  });
  afterAll(() => { server.close(); rmSync(repo, { recursive: true, force: true }); });
  it('yes for the first one and for a change of the site; no for the same commit or documents only; a failure for an older commit', async () => {
    const first = commit('src/a.ts'), docs = commit('docs/b.md'), site = commit('src/c.ts');
    online = undefined; expect(await run(first)).toEqual([0, 'deploy=true']);
    online = first; expect(await run(first)).toEqual([0, 'deploy=false']);
    expect(await run(docs)).toEqual([0, 'deploy=false']);
    expect(await run(site)).toEqual([0, 'deploy=true']);
    online = site; expect(await run(docs)).toEqual([1, '']);
    online = 'f'.repeat(40); expect(await run(site)).toEqual([1, '']);
    expect(await run(docs, 'staging')).toEqual([0, 'deploy=true']);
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
