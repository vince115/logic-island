/**
 * Prepares the two steps of a deployment (docs/planning/INFRA_CF_02.md), from two finished sites:
 *   two-step.ts <site that is online, built again> <its commit> <new site> <own.json> [--production]
 * Adds to each site the hashed files of the other, and writes which files are each one's own, and some pages that use them
 * (for visitors.mjs).
 * Needs no installed package. Deploys nothing. Exits 1 when the deployment must not start.
 */
import { readFileSync, writeFileSync } from 'node:fs';
import path from 'node:path';
import { twoSteps } from '@/lib/deploy/two-step';

const [online, commit, next, list, flag] = process.argv.slice(2), environment = flag === '--production' ? 'production' : 'preview';
if (!list || flag && flag !== '--production') { console.error('usage: two-step.ts <online> <its commit> <new site> <own.json> [--production]'); process.exit(2); }
const version = JSON.parse(readFileSync(path.join(online, 'version.json'), 'utf8'));
if (version.commit !== commit || version.environment !== environment) { console.error(`${online} was built from ${version.commit} for ${version.environment}, not from ${commit} for ${environment}`); process.exit(1); }
const r = twoSteps(online, next, environment);
writeFileSync(list, JSON.stringify({ ...r.own, pages: r.pages }));
console.log(`first step: the pages of ${commit} and ${r.own.next.length} files of the new version, ${r.first.files} files in all`);
console.log(`second step: the new pages and ${r.own.online.length} files of ${commit}, ${r.second.files} files in all`);
console.log(`pages to visit meanwhile: ${r.pages.join(' ') || 'the usual ones, as no page uses a file that differs'}`);
if (r.problems.length) { console.error(r.problems.join('\n')); process.exit(1); }
