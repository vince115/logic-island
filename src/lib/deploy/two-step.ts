import { copyFileSync, existsSync, mkdirSync, readFileSync } from 'node:fs';
import path from 'node:path';
import { filesIn, inspectSite, type SiteEnvironment, type SiteReport } from './static-site';

/**
 * INFRA-CF-02: a new version reaches the host's places one by one, and each version serves only its own files. A page and
 * the hashed files it names can therefore come from different versions. So a deployment has two steps, and in each of them
 * every place has the hashed files of both versions: first the pages that are online, then the new pages.
 * Used by scripts/deploy/two-step.ts and tests/two-step-deploy.test.ts.
 */
const HASHED = '_next/static/';
/** How pages, their data for client navigation, and scripts name a hashed file. */
const NAMES = /static\/((?:chunks|media)\/[\w.~-]+\.(?:js|css|wasm|ts|woff2?))/g;

const PAGES = 14;

/** `pages`: some that both sites have and that name a file only one version has; the ones to visit while the site changes. */
export interface TwoSteps { own: { online: string[]; next: string[] }; pages: string[]; first: SiteReport; second: SiteReport; problems: string[] }

/** Gives `online` (the site that is online, built again) and `next` the hashed files of each other, and nothing else. */
export function twoSteps(online: string, next: string, environment: SiteEnvironment): TwoSteps {
  const hashed = (site: string) => filesIn(site).filter(f => f.startsWith(HASHED)).sort(), a = hashed(online), b = hashed(next), inA = new Set(a), inB = new Set(b);
  const own = { online: a.filter(f => !inB.has(f)), next: b.filter(f => !inA.has(f)) }, problems: string[] = [];
  for (const f of a) if (inB.has(f) && !readFileSync(path.join(online, f)).equals(readFileSync(path.join(next, f)))) problems.push(`${f}: one name, two contents`);
  for (const [from, to, files] of [[online, next, own.online], [next, online, own.next]] as const) for (const f of files) { mkdirSync(path.dirname(path.join(to, f)), { recursive: true }); copyFileSync(path.join(from, f), path.join(to, f)); }
  // Whatever names a hashed file must find it in both steps. A missing one stops the deployment.
  const differ = new Set([...own.online, ...own.next].map(f => f.slice(HASHED.length))), changed = new Set<string>();
  for (const site of [online, next]) for (const f of filesIn(site).filter(f => /\.(html|txt|js|css)$/.test(f)).sort()) {
    if (f.startsWith(HASHED) && !(site === online ? inA : inB).has(f)) continue; // a copy: looked at in its own site
    for (const name of new Set([...readFileSync(path.join(site, f), 'utf8').matchAll(NAMES)].map(m => m[1]))) {
      if (f.endsWith('.html') && f !== '404.html' && differ.has(name) && [online, next].every(s => existsSync(path.join(s, f)))) changed.add(f === 'index.html' ? '/' : `/${f.slice(0, -5)}`);
      if (![online, next].every(s => existsSync(path.join(s, HASHED, name)))) problems.push(`${path.basename(site)}/${f} names ${name}, which neither version has`);
    }
  }
  const all = [...changed].sort(), step = Math.max(1, all.length / PAGES), pages = Array.from({ length: Math.min(PAGES, all.length) }, (_, i) => all[Math.floor(i * step)]);
  const first = inspectSite(online, environment), second = inspectSite(next, environment);
  for (const [site, report] of [[online, first], [next, second]] as const) problems.push(...report.problems.map(p => `${path.basename(site)}: ${p}`));
  return { own, pages, first, second, problems };
}
