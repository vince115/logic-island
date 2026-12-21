import { mkdirSync, mkdtempSync, readdirSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { CONNECTIONS } from '@/lib/deploy/connections';
import { productionDeployment, siteOrigin } from '@/lib/deploy/env';
import { siteRedirects } from '@/lib/deploy/redirects';
import { exportableParams } from '@/lib/deploy/static-export';
import { filesIn, finishSite, headersFile, inspectSite, robotsFile, sitePages, HOST_LIMITS, redirectsFile, removeNotFoundPages } from '@/lib/deploy/static-site';
import { networkPreviewEnabled } from '@/lib/network/preview';
import { p9PrototypeEnabled } from '@/lib/p9/flag';
import { worldReviewEnabled } from '@/lib/world/flag';

/* INFRA-CF-01 (docs/planning/INFRA_CF_01.md): the static site for Cloudflare. */
let out = '';
const put = (files: Record<string, string>) => { for (const [f, text] of Object.entries(files)) { const p = path.join(out, f); mkdirSync(path.dirname(p), { recursive: true }); writeFileSync(p, text); } };
const GONE = '<template data-dgst="NEXT_HTTP_ERROR_FALLBACK;404"></template>';
const SITE = { 'index.html': 'home', '404.html': `the 404 page ${GONE}`, 'curriculum.html': 'list', 'curriculum/a.html': 'a', 'curriculum/a/__next._tree.txt': 't' };
beforeEach(() => { out = mkdtempSync(path.join(os.tmpdir(), 'site-')); put(SITE); });
afterEach(() => { rmSync(out, { recursive: true, force: true }); vi.unstubAllEnvs(); });

describe('pages that answered notFound()', () => {
  it('go with their payloads, so the host answers 404; the pages below them and the 404 page stay', () => {
    put({ 'trials.html': GONE, 'trials.txt': 'x', 'trials/__next._tree.txt': 'x', 'trials/real.html': 'open', 'trials/off/off.html': GONE, 'trials/off/off/__next._full.txt': 'x', '_not-found.html': 'x', '_not-found/__next._tree.txt': 'x' });
    expect(removeNotFoundPages(out)).toEqual(['/_not-found', '/trials', '/trials/off/off']);
    expect(filesIn(out).sort()).toEqual([...Object.keys(SITE), 'trials/real.html'].sort());
  });
});

describe('a route with no page', () => {
  it('gets a stand-in only in a static export', () => {
    vi.stubEnv('LOGIC_ISLAND_STATIC_EXPORT', '');
    expect(exportableParams([], 'exam', 'paper')).toEqual([]);
    vi.stubEnv('LOGIC_ISLAND_STATIC_EXPORT', '1');
    expect(exportableParams([], 'exam', 'paper')).toEqual([{ exam: 'off', paper: 'off' }]);
    expect(exportableParams([{ region: 'cs' }], 'region')).toEqual([{ region: 'cs' }]);
  });
});

describe('the public deployment', () => {
  it('refuses every review build on either host, whatever variable is set', () => {
    for (const name of ['LOGIC_ISLAND_P9_PROTOTYPE', 'LOGIC_ISLAND_WORLD_REVIEW', 'LOGIC_ISLAND_NETWORK_PREVIEW']) vi.stubEnv(name, '1');
    const on = () => [productionDeployment(), p9PrototypeEnabled(), worldReviewEnabled(), networkPreviewEnabled()];
    vi.stubEnv('VERCEL_ENV', ''); vi.stubEnv('LOGIC_ISLAND_DEPLOY_ENV', '');
    expect(on()).toEqual([false, true, true, true]);
    vi.stubEnv('LOGIC_ISLAND_DEPLOY_ENV', 'production');
    expect(on()).toEqual([true, false, false, false]);
    vi.stubEnv('LOGIC_ISLAND_DEPLOY_ENV', ''); vi.stubEnv('VERCEL_ENV', 'production');
    expect(on()).toEqual([true, false, false, false]);
  });
});

describe('what a search engine sees', () => {
  const O = 'https://example.test', page = (p: string) => `<link rel="canonical" href="${O}${p}"/>`;
  beforeEach(() => put({ 'index.html': page(''), 'curriculum.html': page('/curriculum'), 'curriculum/a.html': page('/curriculum/a'), 'islands/old.html': '<meta name="robots" content="noindex, nofollow"/>' }));
  const finish = (environment: 'production' | 'preview', origin?: string) => finishSite(out, { commit: 'c'.repeat(40), environment }, [], origin);
  it('the public site lists its pages, without those that say noindex, and each names itself', () => {
    expect(finish('production', O).problems).toEqual([]);
    expect(sitePages(out)).toEqual(['/', '/curriculum', '/curriculum/a']);
    expect(readFileSync(path.join(out, 'sitemap.xml'), 'utf8').match(/<loc>.*?<\/loc>/g)).toEqual([`<loc>${O}/</loc>`, `<loc>${O}/curriculum</loc>`, `<loc>${O}/curriculum/a</loc>`]);
    expect(readFileSync(path.join(out, 'robots.txt'), 'utf8')).toBe(`User-agent: *\nAllow: /\n\nSitemap: ${O}/sitemap.xml\n`);
    put({ 'curriculum/a.html': page('/curriculum/b') });
    expect(finish('production', O).problems).toEqual(['/curriculum/a: its canonical link does not name it']);
  });
  it('a test site has no sitemap and says noindex; the public site is refused without its address', () => {
    expect(finish('preview', O).problems).toEqual([]);
    expect(filesIn(out)).not.toContain('sitemap.xml');
    expect(robotsFile()).not.toContain('Sitemap');
    expect(finish('production').problems).toEqual(['the public site needs LOGIC_ISLAND_SITE_ORIGIN']);
  });
  it('the address is a bare https origin', () => {
    vi.stubEnv('LOGIC_ISLAND_SITE_ORIGIN', ''); expect(siteOrigin()).toBeUndefined();
    vi.stubEnv('LOGIC_ISLAND_SITE_ORIGIN', O); expect(siteOrigin()).toBe(O);
    for (const bad of [`${O}/`, 'http://example.test', `${O}/a`]) { vi.stubEnv('LOGIC_ISLAND_SITE_ORIGIN', bad); expect(() => siteOrigin()).toThrow(); }
  });
});

describe('what may not be uploaded', () => {
  it('a secret is refused by name, never shown; a lesson\'s made-up key is not one', () => {
    // Put together here, so that no token-like text is in the repository.
    const token = ['ghp', 'a'.repeat(36)].join('_'), key = ['sk', 'b'.repeat(32)].join('-');
    put({ 'a.html': `x ${token}`, 'b.txt': `"${key}"`, '_next/c.js': '"/Users/someone/site"', 'd.html': "'sk-test-0000-FAKE-KEY-FOR-LESSON' /home/runner/work" });
    const { problems } = inspectSite(out);
    expect(problems.sort()).toEqual(["_next/c.js: holds a path of a builder's machine", 'a.html: holds a GitHub token', 'b.txt: holds an API key']);
    expect(problems.join()).not.toContain(token);
  });
  it('the public site has no page, payload or data of a feature that is not released', () => {
    const left = ['trials/review.html', 'trials.txt', 'world/cs/__next._tree.txt', 'preview/network-protocol.html', 'off.html', 'cs.html'];
    put(Object.fromEntries(left.map(f => [f, 'x'])));
    expect(inspectSite(out, 'production').problems.sort()).toEqual(left.map(f => `${f}: a page that is not released`).sort());
    expect(inspectSite(out).problems).toEqual([]);
  });
  it('a source map with sources', () => {
    put({ '_next/a.js.map': '{"version":3,"sources":[],"sections":[]}', '_next/b.js.map': '{"version":3,"sources":["x.ts"]}' });
    expect(inspectSite(out).problems).toEqual(['_next/b.js.map: a source map with sources']);
  });
});

describe('the names of the hashed files', () => {
  it('carry one salt in every build, set in next.config.ts alone: without it the names that browsers hold a 404 for come back', async () => {
    const salt = async (env: Record<string, string>) => { vi.resetModules(); for (const [name, value] of Object.entries(env)) vi.stubEnv(name, value); const config = (await import('../next.config')).default; return [config.output, config.outputHashSalt]; };
    const plain = await salt({ LOGIC_ISLAND_STATIC_EXPORT: '', LOGIC_ISLAND_DEPLOY_ENV: '' }), test = await salt({ LOGIC_ISLAND_STATIC_EXPORT: '1' }), live = await salt({ LOGIC_ISLAND_STATIC_EXPORT: '1', LOGIC_ISLAND_DEPLOY_ENV: 'production' });
    expect(plain[1]).toMatch(/^\d{4}-\d\d-\d\d$/);
    expect([plain, test, live]).toEqual([[undefined, plain[1]], ['export', plain[1]], ['export', plain[1]]]);
    // Next.js would add this variable to the salt: a build of the same commit elsewhere would then have other names.
    for (const f of ['package.json', ...readdirSync('.github/workflows').map(w => `.github/workflows/${w}`)]) expect(readFileSync(f, 'utf8'), f).not.toContain('NEXT_HASH_SALT');
  });
});

describe('the build id', () => {
  it('is the commit when the workflow names it, so that a second build of what is online is the same site; else Next.js makes one', async () => {
    const id = async (commit: string) => { vi.resetModules(); vi.stubEnv('LOGIC_ISLAND_SITE_COMMIT', commit); return (await import('../next.config')).default.generateBuildId?.(); };
    expect(await id('c'.repeat(40))).toBe('c'.repeat(40));
    expect(await id('')).toBeUndefined();
  });
});

describe('the finished site', () => {
  it('carries the redirects of next.config.ts, the headers and its version', () => {
    vi.stubEnv('LOGIC_ISLAND_P9_PROTOTYPE', '');
    const report = finishSite(out, { commit: 'c'.repeat(40), environment: 'preview' }, siteRedirects());
    expect(report.problems).toEqual([]);
    expect(readFileSync(path.join(out, '_redirects'), 'utf8')).toBe('/visualize /learn 308\n/visualize/:slug /learn/:slug 308\n');
    expect(readFileSync(path.join(out, '_headers'), 'utf8')).toContain('/_next/static/*\n  Cache-Control: public, max-age=0, must-revalidate\n');
    expect([headersFile('preview'), headersFile('production')].map(h => h.includes('X-Robots-Tag: noindex'))).toEqual([true, false]);
    expect(JSON.parse(readFileSync(path.join(out, 'version.json'), 'utf8'))).toEqual({ commit: 'c'.repeat(40), environment: 'preview' });
    vi.stubEnv('LOGIC_ISLAND_P9_PROTOTYPE', '1'); vi.stubEnv('VERCEL_ENV', ''); vi.stubEnv('LOGIC_ISLAND_DEPLOY_ENV', '');
    expect(redirectsFile(siteRedirects())).toContain('/p9 / 307\n/p9/cs /cs 307\n');
  });
  it('lets a page connect to this site only, on both hosts and in every build that has a server (KNOWN_ISSUES P1-44)', async () => {
    const line = `${CONNECTIONS.name}: ${CONNECTIONS.value}`;
    expect(line).toBe('Connection-Allowlist: (response-origin); redirects=allow');
    for (const site of ['preview', 'production'] as const) expect(headersFile(site).split('\n/*\n')[1]).toContain(`  ${line}\n`);
    const config = async (exported: string) => { vi.resetModules(); vi.stubEnv('LOGIC_ISLAND_STATIC_EXPORT', exported); return (await import('../next.config')).default; };
    expect(await (await config('')).headers?.()).toEqual([{ source: '/:path*', headers: [{ key: CONNECTIONS.name, value: CONNECTIONS.value }] }]);
    expect((await config('1')).headers).toBeUndefined();
    // Redirects are let through, so none of the site's own may lead away.
    vi.stubEnv('LOGIC_ISLAND_P9_PROTOTYPE', '1');
    for (const r of siteRedirects()) expect(r.destination).toMatch(/^\/(?!\/)/);
  });
  it('is refused with a link to another site, which that header would stop in Chromium', () => {
    put({ 'curriculum/a.html': '<a class="x" href="https://example.test/docs">docs</a><a href="//example.org">x</a><a href="/curriculum">list</a>', 'curriculum/b.html': '<link rel="canonical" href="https://example.test/b"/>&lt;a href="https://shown.test"&gt;' });
    expect(inspectSite(out).problems).toEqual(['curriculum/a.html: a link to example.org, example.test, which Connection-Allowlist stops (src/lib/deploy/connections.ts)']);
  });
  it('lets no browser keep an answer without asking again: the rule of a path is also the rule of its 404', () => {
    for (const site of ['preview', 'production'] as const) {
      const rules = headersFile(site).match(/Cache-Control: .*/g) ?? [];
      expect(rules).toHaveLength(2);
      for (const rule of rules) expect(rule).toMatch(/no-store|max-age=0, must-revalidate/);
      expect(headersFile(site)).not.toContain('immutable');
    }
  });
  it('is refused over the host\'s limits, with a private file, or without its main pages', () => {
    put({ 'private/questions.json': '{}', 'a/.env.local': 'x', 'models/world.blend': 'x' });
    writeFileSync(path.join(out, 'big.glb'), Buffer.alloc(HOST_LIMITS.fileBytes + 1));
    rmSync(path.join(out, '404.html'));
    expect(inspectSite(out).problems.sort()).toEqual(['404.html is missing', 'a/.env.local: not part of the site', 'big.glb: larger than 25 MiB', 'models/world.blend: not part of the site', 'private/questions.json: not part of the site']);
  });
});
