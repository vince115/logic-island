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
    expect(deploy.indexOf('wrangler pages deploy ')).toBeGreaterThan(order[1]);
  });
  it('can stop after the first step or go back to it only on the test site, when asked by hand', () => {
    const inputs = workflow.slice(workflow.indexOf('  workflow_dispatch:'), workflow.indexOf('\npermissions:'));
    expect([...inputs.matchAll(/^ {10}- (.*)$/gm)].map(m => m[1])).toEqual(['both steps', 'stop after the first step', 'both steps and back to the first']);
    // A run that follows main has no inputs: it does both steps, and none of the rehearsals.
    const rules = [...deploy.matchAll(/ if: (.*inputs\..*)/g)].map(m => m[1]);
    expect(rules).toHaveLength(6);
    for (const rule of rules) expect(rule).toMatch(/inputs\.rehearse != 'stop after the first step'$|^github\.event_name == 'workflow_dispatch' && inputs\.rehearse == '/);
    expect(decide + build).not.toContain('inputs.');
    const back = deploy.lastIndexOf('bin/wrangler pages deploy online');
    expect(deploy.slice(deploy.lastIndexOf('- name:', back), back)).toContain("if: github.event_name == 'workflow_dispatch' && inputs.rehearse == 'both steps and back to the first'");
  });
  it('uses only pinned actions that ACTION_PINS.md records', () => {
    const uses = [...workflow.matchAll(/uses: (\S+)@([0-9a-f]{40}) # (v[\d.]+)/g)];
    expect(uses).toHaveLength(workflow.match(/uses:/g)!.length);
    for (const [, name, sha, tag] of uses) expect(pins).toMatch(new RegExp(`\`${name}\`.*\`${tag.replaceAll('.', '\\.')}\`.*\`${sha}\``));
  });
});

describe('decide.mjs: is there anything to deploy', () => {
  let repo = '', server: Server, origin = '', online: string | undefined, robots = '', summary = '';
  const git = (...args: string[]) => execFileSync('git', ['-c', 'user.name=t', '-c', 'user.email=t@example.test', ...args], { cwd: repo, encoding: 'utf8' }).trim();
  const commit = (name: string, text = `${Math.random()}`) => { mkdirSync(path.dirname(path.join(repo, name)), { recursive: true }); writeFileSync(path.join(repo, name), text); git('add', '-A'); git('commit', '-qm', name); return git('rev-parse', 'HEAD'); };
  // The script asks for https; here it is given a plain local address through a copy with that one check widened.
  const run = async (sha: string, site = 'production') => {
    const script = path.join(repo, '..', `${path.basename(repo)}.mjs`), out = `${script}.out`;
    writeFileSync(script, file('scripts/deploy/decide.mjs').replace('/^https:\\/\\/[a-z0-9.-]+$/', '/^http:/')); writeFileSync(out, ''); writeFileSync(`${out}.md`, '');
    const code = await new Promise<number>(done => execFile(process.execPath, [script, origin, sha, site], { cwd: repo, env: { ...process.env, GITHUB_OUTPUT: out, GITHUB_STEP_SUMMARY: `${out}.md` } }, e => done(e ? Number(e.code) : 0)));
    const said = readFileSync(out, 'utf8').trim(); summary = readFileSync(`${out}.md`, 'utf8'); for (const f of [script, out, `${out}.md`]) rmSync(f);
    return [code, said];
  };
  beforeAll(async () => {
    repo = mkdtempSync(path.join(os.tmpdir(), 'decide-')); git('init', '-q');
    server = createServer((q, r) => { if (q.url === '/robots.txt') { r.statusCode = robots ? 200 : 404; r.end(robots); return; } r.statusCode = online ? 200 : 404; r.end(online ? JSON.stringify({ commit: online }) : ''); });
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
  it('yes for documents only when the pages online name another address of the site', async () => {
    const site = commit('src/moved.ts'), docs = commit('docs/moved.md'); online = site;
    robots = `User-agent: *\nAllow: /\n\nSitemap: ${origin}/sitemap.xml\n`; expect(await run(docs)).toEqual([0, says(false, docs)]);
    robots = 'User-agent: *\nAllow: /\n\nSitemap: https://before.example/sitemap.xml\n'; expect(await run(docs)).toEqual([0, says(true, docs, site)]);
    expect(summary).toMatch(/^## Two steps\n\n.*another address/);
    robots = ''; expect(await run(docs)).toEqual([0, says(false, docs)]);
  });
  const DOWN = 'scripts/deploy/TAKEN_DOWN.md', table = (words: string, ...rows: string[]) => `${words}\n\n| 日期 | 原因 | PR |\n|---|---|---|\n${rows.map(r => `${r}\n`).join('')}`;
  it('carries no old file when the commit, or one before it that is not online yet, adds a row to TAKEN_DOWN.md', async () => {
    const before = commit(DOWN, table('a', '| 2026-12-01 | x | #1 |')), gone = commit(DOWN, table('a', '| 2026-12-01 | x | #1 |', '| 2026-12-02 | y | #2 |')), later = commit('src/e.ts'), after = commit('src/f.ts');
    online = before; expect(await run(gone)).toEqual([0, says(true, gone)]);
    expect(await run(later)).toEqual([0, says(true, later)]);
    online = later; expect(await run(after)).toEqual([0, says(true, after, later)]);
    // A row whose date is not written as it should be still counts: to keep something online by mistake is the worse error.
    const odd = commit(DOWN, table('a', '| 2026-12-01 | x | #1 |', '| 2026-12-02 | y | #2 |', '|12/3|z|#3|')); online = after; expect(await run(odd)).toEqual([0, says(true, odd)]);
  });
  it('deploys in two steps when TAKEN_DOWN.md is new without a row, explains something else, or loses a row (#236 was deployed in one step for the first of these)', async () => {
    git('rm', '-q', DOWN); git('commit', '-qm', 'without the file');
    const none = git('rev-parse', 'HEAD'), empty = commit(DOWN, table('a')), words = commit(DOWN, table('b')), row = commit(DOWN, table('b', '| 2026-12-01 | x | #1 |')), lost = commit(DOWN, table('b'));
    for (const [from, to] of [[none, empty], [empty, words], [row, lost]]) { online = from; expect(await run(to)).toEqual([0, says(true, to, from)]); }
  });
  it('says first in the summary whether it deploys in two steps, in one, or not at all, and why', async () => {
    const site = commit('src/g.ts'), next = commit('src/h.ts'), docs = commit('docs/i.md'), down = commit(DOWN, table('b', '| 2026-12-09 | z | #9 |'));
    const heading = async (from: string | undefined, to: string, where?: string) => { online = from; await run(to, where); return summary; };
    expect(await heading(site, next)).toMatch(new RegExp(`^## Two steps\\n\\n.*1 files of the site changed since ${site}`));
    expect(await heading(docs, down)).toMatch(/^## One step, without the files of the version before\n\n.*TAKEN_DOWN\.md has a new row/);
    expect(await heading(undefined, next)).toMatch(/^## One step, .*\n\nNothing is online yet/);
    expect(await heading(next, docs)).toMatch(/^## No deployment\n\nOnly documents and tests changed/);
    expect(await heading(site, next, 'staging')).toMatch(/^## Two steps\n\n/);
    expect(await heading(next, next, 'staging')).toMatch(/^## One step, .*\n\n.*shows this commit already/);
    expect(await heading('not a commit', next, 'staging')).toMatch(/^## One step, .*\n\n.*no commit of this repository/);
  });
  it('TAKEN_DOWN.md keeps its form, so that no row is overlooked: after the head of the table only rows with a date and a reason', () => {
    const lines = file('scripts/deploy/TAKEN_DOWN.md').trimEnd().split('\n'), head = lines.indexOf('|---|---|---|');
    expect(lines[head - 1]).toBe('| 日期 | 原因 | PR |');
    expect(lines.slice(0, head - 1).filter(l => l.startsWith('|'))).toEqual([]);
    for (const row of lines.slice(head + 1)) expect(row).toMatch(/^\| \d{4}-\d{2}-\d{2} \| [^|]+ \| [^|]* \|$/);
  });
});

describe('smoke.mjs: the check after a deployment', () => {
  const ASK = 'public, max-age=0, must-revalidate', YEAR = 'public, max-age=31536000, immutable';
  let server: Server, origin = '', found = ASK, missing = ASK, missingStatus = 404;
  const PAGE = /^\/($|curriculum$|learn$|learn\/bfs$|islands|regions\/|curriculum\/(frontend-testing|logistic-regression|mis-capstone)$)/;
  const run = () => new Promise<[number, string]>(done => execFile(process.execPath, [path.join(ROOT, 'scripts/deploy/smoke.mjs'), origin], (e, out, err) => done([e ? Number(e.code) : 0, (out + err).trim()])));
  beforeAll(async () => {
    server = createServer((q, r) => {
      const url = q.url!, send = (status: number, body: string | Buffer = '', headers = {}) => { r.writeHead(status, { 'strict-transport-security': 'x', 'x-content-type-options': 'nosniff', 'referrer-policy': 'x', 'connection-allowlist': 'x', ...headers }); r.end(body); };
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
  it('passes what Cloudflare Pages answers: no-store with a 404, and on a domain of one\'s own four hours for a file that is there', async () => {
    missing = 'no-store'; found = 'public, max-age=14400, must-revalidate'; const [code, said] = await run(); missing = found = ASK;
    expect(said).toMatch(/\nok$/); expect(code).toBe(0);
  });
  it('fails when a browser may keep a file, or the 404 of a missing one, for long; and when a missing file is not a 404', async () => {
    found = YEAR; let [code, said] = await run(); found = ASK;
    expect([code, said.match(/a\.(js|css): 200 public, max-age=31536000, immutable/g)]).toEqual([1, ['a.js: 200 public, max-age=31536000, immutable', 'a.css: 200 public, max-age=31536000, immutable']]);
    for (const bad of [YEAR, 'public, max-age=3600', 'public, max-age=14400, must-revalidate', '']) {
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
