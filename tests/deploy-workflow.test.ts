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
    expect([...workflow.matchAll(/secrets\.(\w+)/g)].map(m => m[1])).toEqual(Array(4).fill('CLOUDFLARE_API_TOKEN'));
    for (const step of deploy.split(/\n {6}- /)) if (step.includes('secrets.')) expect(step).toContain('tools/deploy/node_modules/.bin/wrangler');
    expect([...deploy.matchAll(/pnpm install.*\n\s+(.*)/g)].map(m => m[1])).toEqual(['working-directory: tools/deploy']);
    expect(workflow).toMatch(/^permissions:\n {2}contents: read\n\n/m);
    expect(workflow.match(/^\s*permissions:/gm)).toHaveLength(1);
  });
  it('builds what is online again, without a secret, and uploads nothing before both sites are found complete', () => {
    expect(build).toContain('matrix:\n        version: ${{ fromJSON(needs.decide.outputs.versions) }}\n');
    expect(build).toContain('ref: ${{ matrix.version.commit }}\n');
    const order = ['Give both sites the files of both versions', 'Compare with the pages that are online', 'First step', 'Wait until the new files are there', 'Second step', 'Visit the site while it changes', 'Check the deployed site'].map(name => deploy.indexOf(`- name: ${name}`));
    expect(order.every(at => at > 0)).toBe(true);
    expect([...order].sort((a, b) => a - b)).toEqual(order);
    expect(deploy.indexOf('wrangler deploy ')).toBeGreaterThan(order[1]);
  });
  it('can stop after the first step or go back to it only on the test site, when asked by hand', () => {
    const inputs = workflow.slice(workflow.indexOf('  workflow_dispatch:'), workflow.indexOf('\npermissions:'));
    expect([...inputs.matchAll(/^ {10}- (.*)$/gm)].map(m => m[1])).toEqual(['both steps', 'stop after the first step', 'both steps and back to the first']);
    // A run that follows main has no inputs: it does both steps, and none of the rehearsals.
    const rules = [...deploy.matchAll(/ if: (.*inputs\..*)/g)].map(m => m[1]);
    expect(rules).toHaveLength(6);
    for (const rule of rules) expect(rule).toMatch(/inputs\.rehearse != 'stop after the first step'$|^github\.event_name == 'workflow_dispatch' && inputs\.rehearse == '/);
    expect(decide + build).not.toContain('inputs.');
    expect(deploy.match(/bin\/wrangler rollback/g)).toHaveLength(1);
    expect(deploy.slice(deploy.lastIndexOf('- name:', deploy.indexOf('bin/wrangler rollback')), deploy.indexOf('bin/wrangler rollback'))).toContain("if: github.event_name == 'workflow_dispatch' && inputs.rehearse == 'both steps and back to the first'");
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
  // What the workflow reads: whether to deploy, the commit that is online and is built again for its files, and what to build.
  const says = (deploy: boolean, sha: string, online = '') => `deploy=${deploy}\nonline=${online}\nversions=${JSON.stringify(deploy ? [{ name: 'site', commit: sha }, ...online ? [{ name: 'online', commit: online }] : []] : [])}`;
  it('yes for the first one and for a change of the site; no for the same commit or documents only; a failure for an older commit', async () => {
    const first = commit('src/a.ts'), docs = commit('docs/b.md'), site = commit('src/c.ts');
    online = undefined; expect(await run(first)).toEqual([0, says(true, first)]);
    online = first; expect(await run(first)).toEqual([0, says(false, first)]);
    expect(await run(docs)).toEqual([0, says(false, docs)]);
    expect(await run(site)).toEqual([0, says(true, site, first)]);
    online = site; expect(await run(docs)).toEqual([1, '']);
    online = 'f'.repeat(40); expect(await run(site)).toEqual([1, '']);
    // The test site may show any commit: it is built again when this repository has it, and is another one.
    expect(await run(docs, 'staging')).toEqual([0, says(true, docs)]);
    online = site; expect(await run(docs, 'staging')).toEqual([0, says(true, docs, site)]);
    expect(await run(site, 'staging')).toEqual([0, says(true, site)]);
    online = 'not a commit"}]'; expect(await run(docs, 'staging')).toEqual([0, says(true, docs)]);
    expect(await run(site)).toEqual([1, '']);
  });
  it('carries no old file when the commit, or one before it that is not online yet, says that something is taken down', async () => {
    const before = commit('src/d.ts'), gone = commit('scripts/deploy/TAKEN_DOWN.md'), later = commit('src/e.ts'), after = commit('src/f.ts');
    online = before; expect(await run(gone)).toEqual([0, says(true, gone)]);
    expect(await run(later)).toEqual([0, says(true, later)]);
    online = later; expect(await run(after)).toEqual([0, says(true, after, later)]);
  });
});

describe('smoke.mjs: the check after a deployment', () => {
  const ASK = 'public, max-age=0, must-revalidate', YEAR = 'public, max-age=31536000, immutable';
  let server: Server, origin = '', found = ASK, missing = ASK, missingStatus = 404;
  const PAGE = /^\/($|curriculum$|learn$|learn\/bfs$|islands|regions\/|curriculum\/(frontend-testing|logistic-regression|mis-capstone)$)/;
  const run = () => new Promise<[number, string]>(done => execFile(process.execPath, [path.join(ROOT, 'scripts/deploy/smoke.mjs'), origin], (e, out, err) => done([e ? Number(e.code) : 0, (out + err).trim()])));
  beforeAll(async () => {
    server = createServer((q, r) => {
      const url = q.url!, send = (status: number, body: string | Buffer = '', headers = {}) => { r.writeHead(status, { 'strict-transport-security': 'x', 'x-content-type-options': 'nosniff', 'referrer-policy': 'x', ...headers }); r.end(body); };
      if (url.startsWith('/visualize')) return send(308, '', { location: url.replace('/visualize', '/learn') });
      if (url === '/_next/static/chunks/a.js' || url === '/_next/static/chunks/a.css') return send(200, 'x', { 'cache-control': found });
      if (url.startsWith('/_next/static/')) return send(missingStatus, 'x', missing ? { 'cache-control': missing } : {});
      if (url.endsWith('.glb')) return send(200, Buffer.alloc(500_001));
      return PAGE.test(url) ? send(200, '<link href="/_next/static/chunks/a.css"/><script src="/_next/static/chunks/a.js"></script></html>') : send(404);
    });
    await new Promise<void>(done => server.listen(0, '127.0.0.1', done));
    origin = `http://127.0.0.1:${(server.address() as AddressInfo).port}`;
  });
  afterAll(() => { server.close(); });
  it('passes a site whose files, and whose 404s for files, are asked for again', async () => {
    const [code, said] = await run();
    expect(said).toMatch(/\nok$/); expect(code).toBe(0);
  });
  it('fails when a browser may keep a file, or the 404 of a missing one, for long; and when a missing file is not a 404', async () => {
    found = YEAR; let [code, said] = await run(); found = ASK;
    expect([code, said.match(/a\.(js|css): 200 public, max-age=31536000, immutable/g)]).toEqual([1, ['a.js: 200 public, max-age=31536000, immutable', 'a.css: 200 public, max-age=31536000, immutable']]);
    for (const bad of [YEAR, 'public, max-age=3600', '']) {
      missing = bad; [code, said] = await run(); missing = ASK;
      expect(code).toBe(1); expect(said.split('\n').slice(1)).toEqual([expect.stringContaining(`a missing file: 404 ${bad || 'null'}`)]);
    }
    missingStatus = 200; [code, said] = await run(); missingStatus = 404;
    expect(code).toBe(1); expect(said).toContain('a missing file: 200');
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
