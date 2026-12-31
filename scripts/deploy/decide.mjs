/**
 * Whether a commit needs deploying (.github/workflows/deploy.yml): decide.mjs <origin> <commit> <production|staging>
 * Writes for the workflow: deploy=true|false; online=<the commit that is online, to be built again for its files, or nothing
 * for a deployment in one step>; versions=<what to build, as JSON>. Fails when the commit is older than what is online, or
 * when that cannot be told.
 */
import { execFileSync } from 'node:child_process';
import { appendFileSync } from 'node:fs';

const [origin, commit, site] = process.argv.slice(2);
if (!/^https:\/\/[a-z0-9.-]+$/.test(origin ?? '') || !/^[0-9a-f]{40}$/.test(commit ?? '')) { console.error('the environment needs the variable SITE_ORIGIN (https://<host>), and a full commit id'); process.exit(2); }
const git = (...args) => { try { return execFileSync('git', args, { encoding: 'utf8', stdio: ['ignore', 'pipe', 'ignore'] }).trim(); } catch { return undefined; } };
// A new row in this file's table takes something down that must not stay online for one more deployment (INFRA_CF_02.md §4).
// Any line of the table but its head counts, however its date is written; a changed text does not (#236).
const TAKEN_DOWN = 'scripts/deploy/TAKEN_DOWN.md';
const rows = at => (git('show', `${at}:${TAKEN_DOWN}`) ?? '').split('\n').filter(l => l.startsWith('|') && !/^\|\s*(日期|-)/.test(l));
const say = (deploy, why, online = '') => { console.log(why); const heading = deploy ? online ? 'Two steps' : 'One step, without the files of the version before' : 'No deployment';
  const versions = deploy ? [{ name: 'site', commit }, ...online ? [{ name: 'online', commit: online }] : []] : [];
  if (process.env.GITHUB_OUTPUT) appendFileSync(process.env.GITHUB_OUTPUT, `deploy=${deploy}\nonline=${online}\nversions=${JSON.stringify(versions)}\n`); if (process.env.GITHUB_STEP_SUMMARY) appendFileSync(process.env.GITHUB_STEP_SUMMARY, `## ${heading}\n\n${why}\n`); };

const response = await fetch(`${origin}/version.json`, { redirect: 'manual' });
if (site === 'staging') {
  const there = response.ok ? await response.json().then(v => v.commit, () => undefined) : undefined, known = /^[0-9a-f]{40}$/.test(there ?? '') && there !== commit && git('cat-file', '-e', `${there}^{commit}`) !== undefined;
  const why = known ? `${there} is online there.` : there === commit ? 'It shows this commit already.' : 'What it shows is no commit of this repository.';
  say(true, `A test site is deployed whenever it is asked for. ${why}`, known ? there : '');
}
else if (response.status === 404) say(true, 'Nothing is online yet.');
else if (!response.ok) { console.error(`${origin}/version.json answered ${response.status}: what is online cannot be told`); process.exit(1); }
else {
  const online = (await response.json()).commit;
  if (online === commit) say(false, `${commit} is online already.`);
  else if (!/^[0-9a-f]{40}$/.test(online) || git('merge-base', '--is-ancestor', online, commit) === undefined) { console.error(`${online} is online, and ${commit} does not follow it`); process.exit(1); }
  else {
    const changed = git('diff', '--name-only', online, commit).split('\n').filter(f => f && !/^(docs|tests|e2e|perf)\//.test(f) && !/^[^/]+\.md$/.test(f));
    const had = new Set(rows(online)), down = rows(commit).some(r => !had.has(r));
    // The site's address is built into its pages. When PRODUCTION_ORIGIN has changed, those online still name the one before.
    const robots = await fetch(`${origin}/robots.txt`, { redirect: 'manual' }).then(r => r.ok ? r.text() : ''), named = /^Sitemap: (\S+)\/sitemap\.xml\s*$/m.exec(robots)?.[1], moved = named !== undefined && named !== origin;
    say(changed.length > 0 || moved, changed.length ? `${changed.length} files of the site changed since ${online}.${down ? ` ${TAKEN_DOWN} has a new row: no file of the version before stays online.` : ''}` : moved ? `The site has another address than the one its pages name: they are built again.${down ? ` ${TAKEN_DOWN} has a new row: no file of the version before stays online.` : ''}` : `Only documents and tests changed since ${online}: the site stays as it is.`, (changed.length || moved) && !down ? online : '');
  }
}
