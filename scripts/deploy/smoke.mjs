/**
 * The check after a deployment (docs/planning/INFRA_CF_01.md): some thirty requests, not a scan.
 *   node scripts/deploy/smoke.mjs <origin> [--commit <sha>] [--site production|staging] [--official <origin>] [/curriculum/<changed lesson> ...]
 * --official: the address that the pages, robots.txt and the sitemap must name, when <origin> is another address of the same site.
 * Prints what it cost (requests, bytes, seconds) for the acceptance record. Exits 1 when anything differs.
 */
import { SAMPLE_PAGES } from './pages.mjs';

const [origin, ...rest] = process.argv.slice(2), option = name => { const at = rest.indexOf(name); return at >= 0 ? rest.splice(at, 2)[1] : undefined; };
const commit = option('--commit'), site = option('--site'), official = option('--official') ?? origin;
if (!/^https?:\/\/[^/]+$/.test(origin ?? '')) { console.error('usage: smoke.mjs <origin> [--commit <sha>] [--site production|staging] [--official <origin>] [paths]'); process.exit(2); }
const PAGES = [...SAMPLE_PAGES, ...rest];
// Behind a flag that is off, or no page at all.
const GONE = ['/trials', '/trials/review', '/world', '/world/cs', '/cs', '/p9', '/preview/network-protocol', '/off', '/curriculum/no-such-lesson',
  // Their payloads for client navigation, which a static host would serve by name.
  '/trials.txt', '/world.txt', '/trials/review/__next._full.txt', '/preview/network-protocol.txt'];
const REDIRECTS = [['/visualize?a=1', '/learn?a=1'], ['/visualize/bfs', '/learn/bfs']];
const problems = [], cost = { requests: 0, bytes: 0 }, start = Date.now();
const ask = async url => { const r = await fetch(origin + url, { redirect: 'manual' }), body = await r.arrayBuffer(); cost.requests++; cost.bytes += body.byteLength; return { r, text: () => new TextDecoder().decode(body), bytes: body.byteLength }; };
const expect = (ok, text) => { if (!ok) problems.push(text); };

// A new version takes some seconds to reach every place it is served from.
if (commit) for (let i = 0; i < 12; i++) { const r = await fetch(`${origin}/version.json`, { redirect: 'manual' }); if (r.ok && (await r.json()).commit === commit) break; await new Promise(done => setTimeout(done, 5000)); }
let assets = [], lesson = '', lessonHeaders;
for (const p of PAGES) { const a = await ask(p); expect(a.r.status === 200 && a.text().includes('</html>'), `${p}: ${a.r.status}`); if (p === '/curriculum/frontend-testing') { lesson = a.text(); lessonHeaders = a.r.headers; assets = [...a.text().matchAll(/(?:src|href)="(\/_next\/static\/[^"]+\.(?:js|css))"/g)].map(m => m[1]); } }
for (const p of GONE) { const a = await ask(p); expect(a.r.status === 404, `${p}: ${a.r.status}, not 404`); }
for (const [from, to] of REDIRECTS) { const a = await ask(from), where = a.r.headers.get('location') ?? ''; expect(a.r.status === 308 && where.replace(origin, '') === to, `${from}: ${a.r.status} ${where}`); }
expect(assets.length > 0, 'no script found on a lesson page');
// A browser must ask again, above all for a file it was told is missing: with a long time it keeps that 404 (static-site.ts, headersFile).
const asksAgain = r => r.headers.get('cache-control') === 'public, max-age=0, must-revalidate';
// Pages answers a 404 with no-store, whatever the path's rule says: a browser keeps nothing of it.
const keepsNothing = r => asksAgain(r) || r.headers.get('cache-control') === 'no-store';
// On a domain of one's own, the zone's Browser Cache TTL (4 h by default) replaces a shorter time of a script or style that is
// there (INFRA_CF_04.md §3). It does no harm to a hashed file, which never changes; the 404 of a missing one stays as above.
const found = r => asksAgain(r) || r.headers.get('cache-control') === 'public, max-age=14400, must-revalidate';
for (const p of [assets.find(a => a.endsWith('.js')), assets.find(a => a.endsWith('.css'))].filter(Boolean)) { const a = await ask(p); expect(a.r.status === 200 && found(a.r), `${p}: ${a.r.status} ${a.r.headers.get('cache-control')}`); }
const none = await ask('/_next/static/chunks/no-such-file.js'); expect(none.r.status === 404 && keepsNothing(none.r), `a missing file: ${none.r.status} ${none.r.headers.get('cache-control')}`);
const glb = await ask('/models/islands/basics-island.v2.1.glb'); expect(glb.r.status === 200 && glb.bytes > 500_000, `GLB: ${glb.r.status}, ${glb.bytes} bytes`);
for (const h of ['strict-transport-security', 'x-content-type-options', 'referrer-policy', 'connection-allowlist']) expect(lessonHeaders.get(h), `no ${h} header`);
const robots = await ask('/robots.txt'), sitemap = await ask('/sitemap.xml'), noindex = /noindex/.test(lessonHeaders.get('x-robots-tag') ?? ''), canonical = /<link rel="canonical" href="([^"]+)"/.exec(lesson)?.[1];
if (site === 'production') {
  expect(!noindex, 'the public site says noindex');
  expect(canonical === `${official}/curriculum/frontend-testing`, `canonical ${canonical}`);
  expect(robots.r.status === 200 && robots.text().includes(`Sitemap: ${official}/sitemap.xml`) && !/^Disallow: \/\s*$/m.test(robots.text()), 'robots.txt does not name the sitemap, or forbids the site');
  const listed = (sitemap.text().match(/<loc>/g) ?? []).length;
  expect(sitemap.r.status === 200 && listed > 400 && sitemap.text().includes(`<loc>${official}/curriculum/`), `sitemap.xml: ${sitemap.r.status}, ${listed} pages, or other addresses than ${official}`);
}
if (site === 'staging') expect(noindex && !canonical && sitemap.r.status === 404, 'the test site can be indexed');
const version = await ask('/version.json'), said = version.r.ok ? JSON.parse(version.text()) : {};
expect(!site || said.environment === (site === 'production' ? 'production' : 'preview'), `built for ${said.environment}`);
expect(!commit || said.commit === commit, `version ${said.commit}, not ${commit}`);
console.log(`${origin} ${said.commit ?? 'no version'}: ${cost.requests} requests, ${(cost.bytes / 1e6).toFixed(1)} MB uncompressed, ${((Date.now() - start) / 1000).toFixed(1)} s`);
if (problems.length) { console.error(problems.join('\n')); process.exit(1); }
console.log('ok');
