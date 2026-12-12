import { existsSync, readdirSync, readFileSync, rmSync, statSync, writeFileSync } from 'node:fs';
import path from 'node:path';
import type { SiteRedirect } from './redirects';

/**
 * INFRA-CF-01: what `out/` (a static export) needs before Cloudflare can serve it as `next start` serves the site.
 * Used by scripts/deploy/static-site.ts and tests/static-site.test.ts.
 */

/** Workers Static Assets, free plan (developers.cloudflare.com/workers/static-assets/billing-and-limitations, read 2026-12-12). */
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

/** Hashed files never change; everything else is asked for again (the host's default). Search engines stay out of a test site. */
export const headersFile = (environment: SiteEnvironment) => `/_next/static/*
  Cache-Control: public, max-age=31536000, immutable
/version.json
  Cache-Control: no-store
/*
  Strict-Transport-Security: max-age=63072000
  X-Content-Type-Options: nosniff
  Referrer-Policy: strict-origin-when-cross-origin
${environment === 'production' ? '' : '  X-Robots-Tag: noindex\n'}`;

export interface SiteReport { files: number; bytes: number; largest: { file: string; bytes: number }[]; problems: string[] }
/** Counts the site and lists what must stop a deployment: over the host's limits, or a file that is no part of a site. */
export function inspectSite(out: string): SiteReport {
  const sizes = filesIn(out).map(file => ({ file, bytes: statSync(path.join(out, file)).size })).sort((a, b) => b.bytes - a.bytes);
  const problems = sizes.filter(s => s.bytes > HOST_LIMITS.fileBytes).map(s => `${s.file}: larger than 25 MiB`);
  if (sizes.length > HOST_LIMITS.files) problems.push(`${sizes.length} files: more than ${HOST_LIMITS.files}`);
  for (const { file } of sizes) if (/(^|\/)(private|\.env|\.git|node_modules)([./]|$)|\.(blend|bundle|pem|key|sqlite|db)$/i.test(file)) problems.push(`${file}: not part of the site`);
  for (const need of ['index.html', '404.html', 'curriculum.html']) if (!sizes.some(s => s.file === need)) problems.push(`${need} is missing`);
  return { files: sizes.length, bytes: sizes.reduce((sum, s) => sum + s.bytes, 0), largest: sizes.slice(0, 30), problems };
}

/** The whole step, in place. The version says which commit the site was built from; it holds nothing else. */
export function finishSite(out: string, version: { commit: string; environment: SiteEnvironment }, redirects: readonly SiteRedirect[]): SiteReport & { removed: string[] } {
  const removed = removeNotFoundPages(out);
  writeFileSync(path.join(out, '_redirects'), redirectsFile(redirects));
  writeFileSync(path.join(out, '_headers'), headersFile(version.environment));
  writeFileSync(path.join(out, 'version.json'), JSON.stringify(version) + '\n');
  return { ...inspectSite(out), removed };
}
