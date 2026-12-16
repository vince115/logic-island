// GOV-01: the one verdict of trials-ci. The `gates` job runs this after every other job, whatever became of them
// (if: always()), and it fails closed: only `success` from every required job passes. failure, cancelled, skipped, a
// result GitHub has not got, a job that is not there or one nobody declared all fail. (A job that times out reports
// `failure` or `cancelled` here.) GitHub itself counts a skipped required check as passed, so the rule is kept here.
import { pathToFileURL } from 'node:url';

/** Every job of .github/workflows/trials-ci.yml except `gates`. tests/ci-gates.test.ts holds the two together. */
export const REQUIRED = ['verify', 'unit', 'programs', 'webcode', 'ml-python', 'dl-python'];
/**
 * The jobs that run in fixed groups (a matrix), with every group. GitHub reports such a job as `success` when the groups
 * that ran succeeded, also after one was taken out; so each group says by its own name that it passed, and all are asked for.
 * @type {Readonly<Record<string, readonly string[]>>}
 */
export const GROUPS = { 'dl-python': ['engines', 'lessons-1', 'lessons-2'] };

/**
 * @param {unknown} needs the `needs` context of the gates job
 * @param {readonly string[]} required
 * @returns {string[]} what is wrong; empty when the run passes
 */
export function problems(needs, required = REQUIRED) {
  if (!required.length) return ['no required job is declared'];
  if (!needs || typeof needs !== 'object' || Array.isArray(needs)) return ['the job results are missing'];
  const results = new Map(Object.entries(needs));
  return [
    ...required.flatMap(job => {
      const { result, outputs } = results.get(job) ?? {};
      if (result !== 'success') return [`${job}: ${result ?? 'no result'}`];
      return (GROUPS[job] ?? []).filter(group => outputs?.[group] !== 'success').map(group => `${job}: the group ${group} did not say that it passed`);
    }),
    ...[...results.keys()].filter(job => !required.includes(job)).map(job => `${job}: not declared in scripts/ci/gates.mjs`),
  ];
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  let needs;
  try { needs = JSON.parse(process.env.NEEDS ?? ''); } catch { needs = undefined; }
  const found = problems(needs);
  for (const p of found) console.log(`::error::gates: ${p}`);
  console.log(found.length ? 'gates: FAILED' : `gates: passed (${REQUIRED.join(', ')})`);
  process.exitCode = found.length ? 1 : 0;
}
