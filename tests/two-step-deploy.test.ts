import { execFile } from 'node:child_process';
import { existsSync, mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { createServer, type Server } from 'node:http';
import type { AddressInfo } from 'node:net';
import os from 'node:os';
import path from 'node:path';
import { afterAll, afterEach, beforeAll, beforeEach, describe, expect, it } from 'vitest';
import { filesIn } from '@/lib/deploy/static-site';
import { twoSteps } from '@/lib/deploy/two-step';

/* INFRA-CF-02 (docs/planning/INFRA_CF_02.md): a deployment in two steps, so that a visitor never misses a hashed file. */
const ROOT = path.join(__dirname, '..');
let dir = '';
beforeEach(() => { dir = mkdtempSync(path.join(os.tmpdir(), 'two-step-')); });
afterEach(() => { rmSync(dir, { recursive: true, force: true }); });

const uses = (...files: string[]) => files.map(f => `<script src="/_next/static/chunks/${f}"></script>`).join('');
const put = (site: string, files: Record<string, string>) => { for (const [f, text] of Object.entries(files)) { const p = path.join(dir, site, f); mkdirSync(path.dirname(p), { recursive: true }); writeFileSync(p, text); } };
const page = (version: string, ...files: string[]) => ({ 'index.html': uses(...files), '404.html': version, 'curriculum.html': uses('same.js'), 'version.json': version });
const OLD = { ...page('old', 'same.js', 'old.js'), 'curriculum/gone.html': uses('old.js'), 'curriculum/gone.txt': 'a page taken down', 'data/gone.json': '{}', '_next/static/chunks/same.js': 's', '_next/static/chunks/old.js': 'o', '_next/static/old-id/_buildManifest.js': 'm' };
const NEW = { ...page('new', 'same.js', 'new.js'), '_next/static/chunks/same.js': 's', '_next/static/chunks/new.js': 'import("static/chunks/late.js")', '_next/static/chunks/late.js': 'l', '_next/static/new-id/_buildManifest.js': 'm' };
const run = (environment: 'production' | 'preview' = 'production') => twoSteps(path.join(dir, 'online'), path.join(dir, 'out'), environment);

describe('the two sites of a deployment', () => {
  it('each keep their own pages and get the hashed files of both; nothing else of the old site comes along', () => {
    put('online', OLD); put('out', NEW);
    const report = run();
    expect(report.problems).toEqual([]);
    expect(report.own).toEqual({ online: ['_next/static/chunks/old.js', '_next/static/old-id/_buildManifest.js'], next: ['_next/static/chunks/late.js', '_next/static/chunks/new.js', '_next/static/new-id/_buildManifest.js'] });
    expect(filesIn(path.join(dir, 'online')).sort()).toEqual([...Object.keys(OLD), ...report.own.next].sort());
    expect(filesIn(path.join(dir, 'out')).sort()).toEqual([...Object.keys(NEW), ...report.own.online].sort());
    expect(existsSync(path.join(dir, 'out/curriculum/gone.html'))).toBe(false);
    for (const [site, version] of [['online', 'old'], ['out', 'new']]) expect(readFileSync(path.join(dir, site, 'version.json'), 'utf8')).toBe(version);
  });
  it('say which pages use a file that differs, for the visits during the change: at most 14, from all over the site', () => {
    put('online', OLD); put('out', NEW);
    expect(run().pages).toEqual(['/']); // not /curriculum (the same files), nor the page taken down
    const lessons = (version: string) => Object.fromEntries(Array.from({ length: 40 }, (_, i) => [`curriculum/l${String(i).padStart(2, '0')}.html`, uses(`${version}.js`)]));
    for (const site of ['online', 'out']) rmSync(path.join(dir, site), { recursive: true }); // the first run gave each the other's files
    put('online', { ...OLD, ...lessons('old') }); put('out', { ...NEW, ...lessons('new') });
    const { pages } = run();
    expect(new Set(pages).size).toBe(14); expect(pages[0]).toBe('/'); expect(pages[13]).toBe('/curriculum/l37');
  });
  it('are refused when a page, its data or a script names a file that is in neither build', () => {
    put('online', { ...OLD, 'curriculum/gone.txt': '"/_next/static/chunks/lost.css"' }); put('out', { ...NEW, 'curriculum.html': uses('none.js'), '_next/static/chunks/late.js': '"static/media/w.wasm"' });
    expect(run().problems).toEqual(['online/curriculum/gone.txt names chunks/lost.css, which neither version has', 'out/_next/static/chunks/late.js names media/w.wasm, which neither version has', 'out/curriculum.html names chunks/none.js, which neither version has']);
  });
  it('are refused when one name stands for two contents', () => {
    put('online', { ...OLD, '_next/static/chunks/same.js': 'other' }); put('out', NEW);
    expect(run().problems).toEqual(['_next/static/chunks/same.js: one name, two contents']);
  });
  it('are inspected like any site, the old files too', () => {
    put('online', { ...OLD, '_next/static/chunks/old.js': ['ghp', 'a'.repeat(36)].join('_'), 'trials.html': 'x' }); put('out', NEW);
    expect(run().problems.sort()).toEqual(['online: _next/static/chunks/old.js: holds a GitHub token', 'online: trials.html: a page that is not released', 'out: _next/static/chunks/old.js: holds a GitHub token']);
  });
});

describe('visitors.mjs: what visitors get while a deployment reaches the site\'s places', () => {
  // A place answers with one version's pages and files; `places` says which one the next connection reaches.
  const asked = new Set<string>(), FILES = { old: ['/_next/static/chunks/old.js'], new: ['/_next/static/chunks/new.js'] };
  let server: Server, origin = '', seen = 0, place: (n: number) => { page: 'old' | 'new'; has: ('old' | 'new')[] };
  const places = new WeakMap<object, ReturnType<typeof place>>();
  beforeAll(async () => {
    server = createServer((q, r) => {
      if (!places.has(q.socket)) places.set(q.socket, place(seen++));
      asked.add(q.url!); const here = places.get(q.socket)!, has = here.has.some(v => FILES[v].includes(q.url!));
      r.statusCode = q.url!.startsWith('/_next/') && !has ? 404 : 200; r.end(q.url!.startsWith('/_next/') ? '' : `${uses(`${here.page}.js`)}<script>self.__next_f.push([1,"{\\"b\\":\\"id-of-${here.page}\\"}"])</script></html>`);
    });
    await new Promise<void>(done => server.listen(0, '127.0.0.1', done)); origin = `http://127.0.0.1:${(server.address() as AddressInfo).port}`;
  });
  afterAll(() => { server.close(); });
  let own: { online?: string[]; next?: string[] } = {};
  const visit = (mode: string, where: typeof place, ...more: string[]) => new Promise<[number, string]>(done => {
    seen = 0; asked.clear(); place = where; writeFileSync(path.join(dir, 'own.json'), JSON.stringify({ pages: ['/learn/changed', '/curriculum/changed'], online: ['_next/static/chunks/old.js', '_next/static/id-of-old/_buildManifest.js'], next: ['_next/static/chunks/new.js', '_next/static/id-of-new/_buildManifest.js'], ...own }));
    execFile(process.execPath, [path.join(ROOT, 'scripts/deploy/visitors.mjs'), mode, origin, path.join(dir, 'own.json'), '--every', '0.005', ...more], (e, out, err) => done([e ? Number(e.code) : 0, out + err]));
  });
  const BOTH: ('old' | 'new')[] = ['old', 'new'];
  it('arrived: waits for enough new connections in a row that have the new files, and for the time', async () => {
    const [code, said] = await visit('arrived', n => ({ page: 'old', has: n < 7 && n % 3 === 0 ? ['old'] : BOTH }), '--clean', '5', '--seconds', '0.3', '--limit', '20');
    expect(said).toMatch(/new files .*since the last miss/); expect(code).toBe(0); expect(seen).toBeGreaterThanOrEqual(12);
  });
  it('arrived: gives up at the limit, so that the second step never starts', async () => {
    const [code, said] = await visit('arrived', n => ({ page: 'old', has: n % 4 ? BOTH : ['old'] }), '--clean', '5', '--seconds', '0.1', '--limit', '0.6');
    expect(code).toBe(1); expect(said).toContain('the first step has not reached every place');
  });
  it('arrived: says that there is nothing to wait for when no file has a new name, and asks for nothing (#235)', async () => {
    own = { online: ['_next/static/id-of-old/_buildManifest.js'], next: ['_next/static/id-of-new/_buildManifest.js'] };
    let asked = 0; const [code, said] = await visit('arrived', () => { asked++; return { page: 'old', has: BOTH }; }, '--seconds', '60'); own = {};
    expect([code, said.trim(), asked]).toEqual([0, 'No script or style has a new name: there is nothing to wait for, and nothing in this deployment that a visitor could miss.', 0]);
  });
  it('watch: passes while places change from the first step to the second, in any order', async () => {
    const [code, said] = await visit('watch', n => ({ page: n % 2 ? 'new' : 'old', has: BOTH }), '--clean', '20', '--seconds', '0.1');
    expect(said).toMatch(/\d\d visits .* 0 files missing/); expect(code).toBe(0);
    expect([...asked].filter(u => !u.startsWith('/_next/')).sort()).toEqual(['/curriculum/changed', '/learn/changed']);
  });
  it('watch: says how many visits got a page of each version, and when the version changed for the last time', async () => {
    const [, changing] = await visit('watch', n => ({ page: n < 9 && n % 3 === 0 ? 'old' : 'new', has: BOTH }), '--clean', '20', '--seconds', '0');
    expect(changing).toMatch(/pages: 3 of the version before, 17 of the new one; the version changed 5 times, the last time after \d+ s/);
    const [, settled] = await visit('watch', () => ({ page: 'new', has: BOTH }), '--clean', '20', '--seconds', '0');
    expect(settled).toContain('pages: 0 of the version before, 20 of the new one; the version never changed');
    // A deployment that renames no file: only the build id tells the versions apart.
    own = { online: ['_next/static/id-of-old/_buildManifest.js'], next: ['_next/static/id-of-new/_buildManifest.js'] };
    const [, same] = await visit('watch', n => ({ page: n < 4 ? 'old' : 'new', has: BOTH }), '--clean', '20', '--seconds', '0'); own = {};
    expect(same).toMatch(/pages: 4 of the version before, 16 of the new one; the version changed 1 times/);
  });
  it('watch: one missing file is a failure, in either direction', async () => {
    for (const [page, has, file] of [['new', 'old', 'new.js'], ['old', 'new', 'old.js']] as const) {
      const [code, said] = await visit('watch', n => n === 11 ? { page, has: [has] } : { page: 'new', has: BOTH }, '--clean', '20', '--seconds', '0.1');
      expect(code).toBe(1); expect(said).toContain(`/_next/static/chunks/${file}: 404`);
    }
  });
  it('known: refuses a rebuilt site without a file that the pages online name', async () => {
    put('out', { '_next/static/chunks/new.js': 'n' });
    expect((await visit('known', () => ({ page: 'new', has: BOTH }), '--site', path.join(dir, 'out')))[0]).toBe(0);
    const [code, said] = await visit('known', () => ({ page: 'old', has: BOTH }), '--site', path.join(dir, 'out'));
    expect(code).toBe(1); expect(said).toContain('names /_next/static/chunks/old.js, which the rebuilt site does not have');
  });
});
