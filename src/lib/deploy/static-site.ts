import { existsSync, readdirSync, readFileSync, rmSync, statSync, writeFileSync } from 'node:fs';
import path from 'node:path';
import { CONNECTIONS } from './connections';
import type { SiteRedirect } from './redirects';

/**
 * INFRA-CF-01: what `out/` (a static export) needs before Cloudflare can serve it as `next start` serves the site.
 * Used by scripts/deploy/static-site.ts and tests/static-site.test.ts.
 */

/** Pages, free plan (developers.cloudflare.com/pages/platform/limits, read 2026-12-28); Workers Static Assets has the same. */
export const HOST_LIMITS = { files: 20_000, fileBytes: 25 * 1024 * 1024 } as const;

/** What Next.js writes into a prerendered page that called notFound(). */
const NOT_FOUND = 'NEXT_HTTP_ERROR_FALLBACK;404';

export const filesIn = (dir: string, base = dir): string[] => readdirSync(dir, { withFileTypes: true }).flatMap(e =>
  e.isDirectory() ? filesIn(path.join(dir, e.name), base) : [path.relative(base, path.join(dir, e.name)).split(path.sep).join('/')]);

/**
 * Removes the pages that answered notFound() (a route behind a flag that is off, and the stand-in of
 * static-export.ts): a static host would serve them with 200. `404.html` stays: the host answers with it, and status 404.
 */
export function removeNotFoundPages(out: string): string[] {
  const gone = filesIn(out).filter(f => f.endsWith('.html') && f !== '404.html' && (f === '_not-found.html' || readFileSync(path.join(out, f), 'utf8').includes(NOT_FOUND))).map(f => f.slice(0, -5));
  for (const page of gone) {
    for (const ext of ['.html', '.txt']) rmSync(path.join(out, page + ext), { force: true });
    // The page's payloads for client navigation; the pages below it are files and folders of their own.
    const dir = path.join(out, page);
    if (existsSync(dir)) for (const f of readdirSync(dir)) if (f.startsWith('__next.')) rmSync(path.join(dir, f), { recursive: true });
  }
  const prune = (dir: string) => { for (const e of readdirSync(dir, { withFileTypes: true })) if (e.isDirectory()) prune(path.join(dir, e.name)); if (dir !== out && !readdirSync(dir).length) rmSync(dir, { recursive: true }); };
  prune(out);
  return gone.map(p => `/${p}`).sort();
}

export const redirectsFile = (list: readonly SiteRedirect[]) => list.map(r => `${r.source} ${r.destination} ${r.permanent ? 308 : 307}`).join('\n') + '\n';

export type SiteEnvironment = 'production' | 'preview';

/**
 * Every file is asked for again, the hashed ones too, although they never change: the host puts the headers of a path on
 * its 404 as well, and cannot tell them apart by status. While a deployment reaches the host's places one by one, a page
 * can ask a place for a hashed file it does not have (yet, or any more). With `immutable`, the browser kept that 404 for a
 * year, and the lesson stayed broken long after the deployment. Asking again costs a 304 without a body for each file.
 * A long time may come back only when no deployment can cause such a 404 (INFRA-CF-02). Search engines stay out of a test site.
 */
export const headersFile = (environment: SiteEnvironment) => `/_next/static/*
  Cache-Control: public, max-age=0, must-revalidate
/version.json
  Cache-Control: no-store
/*
  Strict-Transport-Security: max-age=63072000
  X-Content-Type-Options: nosniff
  Referrer-Policy: strict-origin-when-cross-origin
  ${CONNECTIONS.name}: ${CONNECTIONS.value}
${environment === 'production' ? '' : '  X-Robots-Tag: noindex\n'}`;

/** The addresses a search engine may list: every page but the ones that say noindex. */
export function sitePages(out: string): string[] {
  return filesIn(out).filter(f => f.endsWith('.html') && !f.startsWith('_next/') && f !== '404.html' && !/<meta name="robots" content="[^"]*noindex/.test(readFileSync(path.join(out, f), 'utf8')))
    .map(f => f === 'index.html' ? '/' : `/${f.slice(0, -5)}`).sort();
}
const escaped = (s: string) => s.replace(/&/g, '&amp;').replace(/</g, '&lt;');
export const sitemapFile = (origin: string, pages: readonly string[]) => `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">
${pages.map(p => `  <url><loc>${escaped(origin + p)}</loc></url>`).join('\n')}
</urlset>
`;
/** A test site is kept out by its X-Robots-Tag, which a crawler must be let in to read: so neither site forbids anything. */
export const robotsFile = (origin?: string) => `User-agent: *\nAllow: /\n${origin ? `\nSitemap: ${origin}/sitemap.xml\n` : ''}`;

/**
 * What no file of the site may hold. The unpublished questions themselves can only be looked for where the private bank
 * is (pnpm trials:leak-scan --dir out, on the owner's machine): this build never has them. Lessons do show made-up PEM
 * keys (src/lib/terminal), so those are not listed, nor is /home/runner, which the
 * GitHub Actions lessons write about.
 */
const SECRETS: [string, RegExp][] = [
  ['a GitHub token', /\bgh[pousr]_[A-Za-z0-9]{30,}|\bgithub_pat_[A-Za-z0-9_]{30,}/], ['an AWS key', /\bAKIA[0-9A-Z]{16}\b/], ['an API key', /\bsk-(?!test-0000-FAKE-KEY-FOR-LESSON)[A-Za-z0-9_-]{24,}/],
  ['a Slack token', /\bxox[abprs]-[0-9A-Za-z-]{10,}/], ['a path of a builder\'s machine', /\/Users\/[a-z][a-z0-9]*\//], ['the private bank', /LOGIC_ISLAND_PRIVATE_BANK|private\/question-bank/],
  ['a deployment variable', /CLOUDFLARE_API_TOKEN|UPSTASH_REDIS|KV_REST_API/],
];
/** Features that are not released: their pages are not on the public site, in any form. Releasing one takes it off this list. */
const UNRELEASED = /^(trials|world|p9|preview|off|cs|ai|design|web|sys)([./]|$)/;

export interface SiteReport { files: number; bytes: number; largest: { file: string; bytes: number }[]; problems: string[] }
/** Counts the site and lists what must stop a deployment: over the host's limits, no part of a site, a secret, or (public site) an unreleased page. */
export function inspectSite(out: string, environment: SiteEnvironment = 'preview'): SiteReport {
  const sizes = filesIn(out).map(file => ({ file, bytes: statSync(path.join(out, file)).size })).sort((a, b) => b.bytes - a.bytes);
  const problems = sizes.filter(s => s.bytes > HOST_LIMITS.fileBytes).map(s => `${s.file}: larger than 25 MiB`);
  if (sizes.length > HOST_LIMITS.files) problems.push(`${sizes.length} files: more than ${HOST_LIMITS.files}`);
  for (const { file } of sizes) {
    if (/(^|\/)(private|\.env|\.git|node_modules)([./]|$)|\.(blend|bundle|pem|key|sqlite|db)$/i.test(file)) problems.push(`${file}: not part of the site`);
    // With one of these, Pages runs code for requests, which count against the account's daily limit; a site of files has none.
    if (/^(_worker\.js|_routes\.json|functions)(\/|$)/.test(file)) problems.push(`${file}: would make the host run code`);
    // The bundler leaves an empty map (53 bytes); one with sources would publish them.
    if (file.endsWith('.map') && /"sources":\["|"sourcesContent"/.test(readFileSync(path.join(out, file), 'utf8'))) problems.push(`${file}: a source map with sources`);
    if (file.endsWith('.html')) {
      const away = new Set([...readFileSync(path.join(out, file), 'utf8').matchAll(/<a\b[^>]*\shref="(?:https?:)?\/\/([^/"]+)/g)].map(m => m[1]));
      if (away.size) problems.push(`${file}: a link to ${[...away].sort().join(', ')}, which ${CONNECTIONS.name} stops (src/lib/deploy/connections.ts)`);
    }
    if (environment === 'production' && UNRELEASED.test(file)) problems.push(`${file}: a page that is not released`);
    if (/\.(html|txt|js|css|json|xml|ts|svg|webmanifest)$/.test(file) || file.startsWith('_') && !file.includes('/')) {
      const text = readFileSync(path.join(out, file), 'utf8');
      // The name of what was found, never the text.
      for (const [what, pattern] of SECRETS) if (pattern.test(text)) problems.push(`${file}: holds ${what}`);
    }
  }
  for (const need of ['index.html', '404.html', 'curriculum.html']) if (!sizes.some(s => s.file === need)) problems.push(`${need} is missing`);
  return { files: sizes.length, bytes: sizes.reduce((sum, s) => sum + s.bytes, 0), largest: sizes.slice(0, 30), problems };
}

/** The whole step, in place. The version says which commit the site was built from; it holds nothing else. */
export function finishSite(out: string, version: { commit: string; environment: SiteEnvironment }, redirects: readonly SiteRedirect[], origin?: string): SiteReport & { removed: string[]; pages: number } {
  const production = version.environment === 'production', removed = removeNotFoundPages(out), pages = sitePages(out);
  writeFileSync(path.join(out, '_redirects'), redirectsFile(redirects));
  writeFileSync(path.join(out, '_headers'), headersFile(version.environment));
  writeFileSync(path.join(out, 'version.json'), JSON.stringify(version) + '\n');
  writeFileSync(path.join(out, 'robots.txt'), robotsFile(production ? origin : undefined));
  const report = inspectSite(out, version.environment);
  if (production) {
    if (!origin) report.problems.push('the public site needs LOGIC_ISLAND_SITE_ORIGIN');
    else {
      writeFileSync(path.join(out, 'sitemap.xml'), sitemapFile(origin, pages));
      for (const p of pages) if (!readFileSync(path.join(out, p === '/' ? 'index.html' : `${p.slice(1)}.html`), 'utf8').includes(`<link rel="canonical" href="${origin}${p === '/' ? '' : p}"`)) report.problems.push(`${p}: its canonical link does not name it`);
    }
  }
  return { ...report, removed, pages: pages.length };
}
