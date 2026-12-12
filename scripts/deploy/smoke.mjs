/**
 * The check after a deployment (docs/planning/INFRA_CF_01.md): some thirty requests, not a scan.
 *   node scripts/deploy/smoke.mjs <origin> [--commit <sha>] [/curriculum/<changed lesson> ...]
 * Prints what it cost (requests, bytes, seconds) for the acceptance record. Exits 1 when anything differs.
 */
const [origin, ...rest] = process.argv.slice(2), at = rest.indexOf('--commit'), commit = at >= 0 ? rest.splice(at, 2)[1] : undefined;
if (!/^https?:\/\/[^/]+$/.test(origin ?? '')) { console.error('usage: smoke.mjs <origin> [--commit <sha>] [paths]'); process.exit(2); }
const PAGES = ['/', '/curriculum', '/learn', '/learn/bfs', '/islands', '/islands/hex', '/regions/cs', '/regions/ai', '/regions/design', '/regions/web', '/regions/sys',
  '/curriculum/frontend-testing', '/curriculum/logistic-regression', '/curriculum/mis-capstone', ...rest];
// Behind a flag that is off, or no page at all.
const GONE = ['/trials', '/trials/review', '/world', '/world/cs', '/cs', '/p9', '/preview/network-protocol', '/off', '/curriculum/no-such-lesson'];
const REDIRECTS = [['/visualize?a=1', '/learn?a=1'], ['/visualize/bfs', '/learn/bfs']];
const problems = [], cost = { requests: 0, bytes: 0 }, start = Date.now();
const ask = async url => { const r = await fetch(origin + url, { redirect: 'manual' }), body = await r.arrayBuffer(); cost.requests++; cost.bytes += body.byteLength; return { r, text: () => new TextDecoder().decode(body), bytes: body.byteLength }; };
const expect = (ok, text) => { if (!ok) problems.push(text); };

let assets = [];
for (const p of PAGES) { const a = await ask(p); expect(a.r.status === 200 && a.text().includes('</html>'), `${p}: ${a.r.status}`); if (p === '/curriculum/frontend-testing') assets = [...a.text().matchAll(/(?:src|href)="(\/_next\/static\/[^"]+\.(?:js|css))"/g)].map(m => m[1]); }
for (const p of GONE) { const a = await ask(p); expect(a.r.status === 404, `${p}: ${a.r.status}, not 404`); }
for (const [from, to] of REDIRECTS) { const a = await ask(from), where = a.r.headers.get('location') ?? ''; expect(a.r.status === 308 && where.replace(origin, '') === to, `${from}: ${a.r.status} ${where}`); }
expect(assets.length > 0, 'no script found on a lesson page');
for (const p of [assets.find(a => a.endsWith('.js')), assets.find(a => a.endsWith('.css'))].filter(Boolean)) { const a = await ask(p); expect(a.r.status === 200 && /immutable/.test(a.r.headers.get('cache-control') ?? ''), `${p}: ${a.r.status} ${a.r.headers.get('cache-control')}`); }
const glb = await ask('/models/islands/basics-island.v2.1.glb'); expect(glb.r.status === 200 && glb.bytes > 500_000, `GLB: ${glb.r.status}, ${glb.bytes} bytes`);
const version = await ask('/version.json'), said = version.r.ok ? JSON.parse(version.text()) : {};
expect(!commit || said.commit === commit, `version ${said.commit}, not ${commit}`);
console.log(`${origin} ${said.commit ?? 'no version'}: ${cost.requests} requests, ${(cost.bytes / 1e6).toFixed(1)} MB uncompressed, ${((Date.now() - start) / 1000).toFixed(1)} s`);
if (problems.length) { console.error(problems.join('\n')); process.exit(1); }
console.log('ok');
