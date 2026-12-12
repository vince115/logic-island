import { mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { productionDeployment } from '@/lib/deploy/env';
import { siteRedirects } from '@/lib/deploy/redirects';
import { exportableParams } from '@/lib/deploy/static-export';
import { filesIn, finishSite, headersFile, inspectSite, HOST_LIMITS, redirectsFile, removeNotFoundPages } from '@/lib/deploy/static-site';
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

describe('the finished site', () => {
  it('carries the redirects of next.config.ts, the headers and its version', () => {
    vi.stubEnv('LOGIC_ISLAND_P9_PROTOTYPE', '');
    const report = finishSite(out, { commit: 'c'.repeat(40), environment: 'preview' }, siteRedirects());
    expect(report.problems).toEqual([]);
    expect(readFileSync(path.join(out, '_redirects'), 'utf8')).toBe('/visualize /learn 308\n/visualize/:slug /learn/:slug 308\n');
    expect(readFileSync(path.join(out, '_headers'), 'utf8')).toContain('/_next/static/*\n  Cache-Control: public, max-age=31536000, immutable');
    expect([headersFile('preview'), headersFile('production')].map(h => h.includes('X-Robots-Tag: noindex'))).toEqual([true, false]);
    expect(JSON.parse(readFileSync(path.join(out, 'version.json'), 'utf8'))).toEqual({ commit: 'c'.repeat(40), environment: 'preview' });
    vi.stubEnv('LOGIC_ISLAND_P9_PROTOTYPE', '1'); vi.stubEnv('VERCEL_ENV', ''); vi.stubEnv('LOGIC_ISLAND_DEPLOY_ENV', '');
    expect(redirectsFile(siteRedirects())).toContain('/p9 / 307\n/p9/cs /cs 307\n');
  });
  it('is refused over the host\'s limits, with a private file, or without its main pages', () => {
    put({ 'private/questions.json': '{}', 'a/.env.local': 'x', 'models/world.blend': 'x' });
    writeFileSync(path.join(out, 'big.glb'), Buffer.alloc(HOST_LIMITS.fileBytes + 1));
    rmSync(path.join(out, '404.html'));
    expect(inspectSite(out).problems.sort()).toEqual(['404.html is missing', 'a/.env.local: not part of the site', 'big.glb: larger than 25 MiB', 'models/world.blend: not part of the site', 'private/questions.json: not part of the site']);
  });
});
