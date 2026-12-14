/**
 * Finishes a static export for Cloudflare (docs/planning/INFRA_CF_01.md), after
 * `LOGIC_ISLAND_STATIC_EXPORT=1 next build`:
 *   pnpm site:finish --commit <sha> [--production]
 * Changes only `out/`; deploys nothing. Exits 1 when the site must not be deployed.
 */
import { finishSite } from '@/lib/deploy/static-site';
import { siteOrigin } from '@/lib/deploy/env';
import { siteRedirects } from '@/lib/deploy/redirects';

const args = process.argv.slice(2), at = args.indexOf('--commit'), commit = at >= 0 ? args[at + 1] : '', production = args.includes('--production');
if (!/^[0-9a-f]{40}$/.test(commit ?? '')) { console.error('--commit needs the full commit id'); process.exit(1); }
if (production !== (process.env.LOGIC_ISLAND_DEPLOY_ENV === 'production')) { console.error('--production and LOGIC_ISLAND_DEPLOY_ENV=production go together (the build needs the variable too)'); process.exit(1); }
const r = finishSite('out', { commit, environment: production ? 'production' : 'preview' }, siteRedirects(), siteOrigin());
console.log(`${r.files} files, ${(r.bytes / 1e6).toFixed(1)} MB; largest ${r.largest[0].file} ${(r.largest[0].bytes / 1048576).toFixed(2)} MiB`);
console.log(`${r.pages} pages a search engine may list`);
console.log(`answer 404: ${r.removed.join(' ')}`);
if (r.problems.length) { console.error(r.problems.join('\n')); process.exit(1); }
