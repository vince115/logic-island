/**
 * What visitors get around a deployment in two steps (docs/planning/INFRA_CF_02.md). A new version reaches the host's places
 * one by one, so every visit here is a new connection, and no waiting time alone proves anything.
 *   visitors.mjs known   <origin> <own.json> --site <dir>   before: every hashed file the pages online name is in the rebuilt site
 *   visitors.mjs arrived <origin> <own.json>                after the first step: until the new files are there on visit after visit
 *   visitors.mjs watch   <origin> <own.json>                after the second step, at once: no visit may miss a file
 * The longest change recorded took 37 s (#231): hence 120 s without a miss before the second step, and 90 s of visits after it.
 * own.json is written by two-step.ts. Options: --clean <visits> --seconds <n> --every <seconds> --limit <seconds>.
 * Only reads; some 60 to 200 requests. Exits 1 when a visitor missed a file, or the first step did not arrive in time.
 */
import { existsSync, readFileSync } from 'node:fs';
import http from 'node:http';
import https from 'node:https';
import path from 'node:path';
import { SAMPLE_PAGES } from './pages.mjs';

const [mode, origin, list, ...rest] = process.argv.slice(2), option = (name, otherwise) => { const at = rest.indexOf(name); return at >= 0 ? rest[at + 1] : otherwise; };
if (!['known', 'arrived', 'watch'].includes(mode) || !/^https?:\/\/[^/]+$/.test(origin ?? '') || !list) { console.error('usage: visitors.mjs known|arrived|watch <origin> <own.json> [options]'); process.exit(2); }
const own = JSON.parse(readFileSync(list, 'utf8')), CLEAN = Number(option('--clean', 20)), SECONDS = Number(option('--seconds', mode === 'arrived' ? 120 : 90)), EVERY = Number(option('--every', mode === 'arrived' ? 3 : 1.5)), LIMIT = Number(option('--limit', 300));
const lib = origin.startsWith('https') ? https : http, wait = s => new Promise(done => setTimeout(done, s * 1000));
let requests = 0;
const once = (method, url, agent) => new Promise(done => {
  requests++;
  const r = lib.request(origin + url, { method, agent, timeout: 15_000 }, s => { const parts = []; s.on('data', d => parts.push(d)); s.on('end', () => done({ status: s.statusCode, text: Buffer.concat(parts).toString('utf8') })); s.on('error', () => done({ status: 0, text: '' })); });
  r.on('timeout', () => r.destroy(new Error('timeout'))); r.on('error', () => done({ status: 0, text: '' })); r.end();
});
// No answer at all says nothing about the versions: it is asked once more.
const ask = async (method, url, agent) => { const a = await once(method, url, agent); return a.status ? a : once(method, url, agent); };
const visit = async f => { const agent = new lib.Agent({ keepAlive: true, maxSockets: 1 }); try { return await f(agent); } finally { agent.destroy(); } };
const named = html => [...new Set([...html.matchAll(/\/_next\/static\/[\w./~-]+\.(?:js|css)/g)].map(m => m[0]))];
const missing = async (files, agent) => { const out = []; for (const f of files) { const { status } = await ask('HEAD', f, agent); if (status !== 200) out.push(`${f}: ${status}`); } return out; };
// The three manifests in the folder of the build id are never loaded by this site's pages (INFRA_CF_02.md §4).
const real = files => files.filter(f => !f.endsWith('Manifest.js')).map(f => `/${f}`), next = real(own.next), differ = new Set([...own.online, ...own.next].map(f => `/${f}`));
const start = Date.now(), since = t => (Date.now() - t) / 1000;

if (mode === 'known') {
  const site = option('--site', 'out'), problems = [];
  for (const p of SAMPLE_PAGES) { const a = await visit(agent => ask('GET', p, agent)); if (a.status === 200) for (const f of named(a.text)) if (!existsSync(path.join(site, f))) problems.push(`${p} names ${f}, which the rebuilt site does not have`); }
  if (problems.length) { console.error([...new Set(problems)].join('\n')); process.exit(1); }
  console.log(`the pages online name no hashed file that the rebuilt site does not have (${requests} requests)`);
} else if (mode === 'arrived' && !next.length) {
  // A lesson of text only changes pages, but no script or style (#235).
  console.log(`No script or style has a new name: there is nothing to wait for${real(own.online).length ? '' : ', and nothing in this deployment that a visitor could miss'}.`);
} else if (mode === 'arrived') {
  let clean = 0, lastMiss = start, misses = 0, at = 0;
  while (clean < CLEAN || since(lastMiss) < SECONDS) {
    if (since(start) > LIMIT) { console.error(`the first step has not reached every place after ${LIMIT} s (${misses} visits missed a new file): the second step does not start, and the site online is complete`); process.exit(1); }
    const some = [...new Set([0, 1, 2].map(i => next[(at + i) % next.length]))]; at += 3;
    const lost = await visit(agent => missing(some, agent));
    if (lost.length) { misses++; clean = 0; lastMiss = Date.now(); } else clean++;
    await wait(EVERY);
  }
  console.log(`new files there on ${clean} visits in a row, ${since(lastMiss).toFixed(0)} s since the last miss (${misses} misses, ${requests} requests)`);
} else {
  const problems = [], pages = own.pages?.length ? own.pages : SAMPLE_PAGES, got = { before: 0, new: 0, neither: 0 }; let visits = 0, last = '', changes = 0, changed = 0;
  // A page holds the build id of its version, also when the deployment renames no file.
  const id = files => /^_next\/static\/([^/]+)\/_buildManifest\.js$/m.exec(files.join('\n'))?.[1], ids = { before: id(own.online), new: id(own.next) };
  const note = html => { const which = ['before', 'new'].find(v => ids[v] && html.includes(ids[v])) ?? 'neither'; got[which]++; if (which !== 'neither') { if (last && which !== last) { changes++; changed = since(start); } last = which; } };
  while (visits < CLEAN || since(start) < SECONDS) {
    const p = pages[visits++ % pages.length], at = since(start).toFixed(1);
    await visit(async agent => { const a = await ask('GET', p, agent); if (a.status !== 200) problems.push(`${at} s ${p}: ${a.status}`); else { note(a.text); for (const lost of await missing(named(a.text).filter(f => differ.has(f)), agent)) problems.push(`${at} s ${p} ${lost}`); } });
    await wait(EVERY);
  }
  console.log(`${visits} visits in ${since(start).toFixed(0)} s, ${requests} requests, ${problems.length} files missing`);
  console.log(`pages: ${got.before} of the version before, ${got.new} of the new one${got.neither ? `, ${got.neither} that do not tell` : ''}; the version ${changes ? `changed ${changes} times, the last time after ${changed.toFixed(0)} s` : 'never changed'}`);
  if (problems.length) { console.error(problems.join('\n')); process.exit(1); }
}
