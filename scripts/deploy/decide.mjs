/**
 * Whether a commit needs deploying (.github/workflows/deploy.yml): decide.mjs <origin> <commit> <production|staging>
 * Writes deploy=true|false for the workflow. Fails when the commit is older than what is online, or when that cannot be told.
 */
import { execFileSync } from 'node:child_process';
import { appendFileSync } from 'node:fs';

const [origin, commit, site] = process.argv.slice(2);
if (!/^https:\/\/[a-z0-9.-]+$/.test(origin ?? '') || !/^[0-9a-f]{40}$/.test(commit ?? '')) { console.error('the environment needs the variable SITE_ORIGIN (https://<host>), and a full commit id'); process.exit(2); }
const git = (...args) => { try { return execFileSync('git', args, { encoding: 'utf8', stdio: ['ignore', 'pipe', 'ignore'] }).trim(); } catch { return undefined; } };
const say = (deploy, why) => { console.log(why); if (process.env.GITHUB_OUTPUT) appendFileSync(process.env.GITHUB_OUTPUT, `deploy=${deploy}\n`); if (process.env.GITHUB_STEP_SUMMARY) appendFileSync(process.env.GITHUB_STEP_SUMMARY, `${why}\n`); };

const response = await fetch(`${origin}/version.json`, { redirect: 'manual' });
if (site === 'staging') say(true, 'A test site is deployed whenever it is asked for.');
else if (response.status === 404) say(true, 'Nothing is online yet.');
else if (!response.ok) { console.error(`${origin}/version.json answered ${response.status}: what is online cannot be told`); process.exit(1); }
else {
  const online = (await response.json()).commit;
  if (online === commit) say(false, `${commit} is online already.`);
  else if (git('merge-base', '--is-ancestor', online, commit) === undefined) { console.error(`${online} is online, and ${commit} does not follow it`); process.exit(1); }
  else {
    const changed = git('diff', '--name-only', online, commit).split('\n').filter(f => f && !/^(docs|tests|e2e|perf)\//.test(f) && !/^[^/]+\.md$/.test(f));
    say(changed.length > 0, changed.length ? `${changed.length} files of the site changed since ${online}.` : `Only documents and tests changed since ${online}: the site stays as it is.`);
  }
}
