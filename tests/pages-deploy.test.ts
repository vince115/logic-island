import { existsSync, mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { expect, it } from 'vitest';
import { inspectSite } from '@/lib/deploy/static-site';

// INFRA-CF-04 (docs/planning/INFRA_CF_04.md): the site on Cloudflare Pages, as files only. The workflow is read as text.
const ROOT = path.join(__dirname, '..'), workflow = readFileSync(path.join(ROOT, '.github/workflows/deploy.yml'), 'utf8');
const uploads = [...workflow.matchAll(/bin\/wrangler pages deploy (.*)/g)].map(m => m[1]);

it('uploads only to the project and the branch that the run stands for', () => {
  expect(uploads.map(u => u.split(' ')[0])).toEqual(['online', 'out', 'online']);
  for (const u of uploads) expect(u).toContain('--project-name "$PROJECT"');
  // `main` is the public site: only a run that follows main may name it, and the rehearsal never does.
  expect(uploads.map(u => /--branch (\S+)/.exec(u)?.[1])).toEqual(['"$BRANCH"', '"$BRANCH"', 'staging']);
  expect(workflow).toContain("  BRANCH: ${{ github.event_name == 'workflow_run' && 'main' || 'staging' }}\n");
  expect(workflow).not.toMatch(/bin\/wrangler (deploy|rollback|versions)\b/);
});
it('deploys nothing until the owner names the project, and does not write its name or address here', () => {
  expect(workflow).toMatch(/if: >-\n\s+vars\.CLOUDFLARE_PAGES_PROJECT != '' && \(/);
  expect(workflow).not.toMatch(/\w\.pages\.dev|--project-name (?!"\$PROJECT")/);
});
it('checks both addresses of the public site after a deployment: the official one, and the project\'s own, whose pages name the official one', () => {
  const at = workflow.indexOf("- name: Check the project's own address too"), step = workflow.slice(at, workflow.indexOf('\n      - ', at));
  expect(at).toBeGreaterThan(workflow.indexOf('- name: Check the deployed site'));
  expect(step).toContain("if: env.SITE == 'production'");
  expect(step).toContain('smoke.mjs "https://${PROJECT}.pages.dev" --commit "$COMMIT" --site production --official "$SITE_ORIGIN"');
});
it('gives the host no code to run: requests for files are free, requests that run code are counted', () => {
  // Wrangler would also take a folder `functions` beside the site.
  expect(existsSync(path.join(ROOT, 'functions'))).toBe(false);
  const out = mkdtempSync(path.join(os.tmpdir(), 'pages-'));
  try {
    for (const f of ['index.html', '404.html', 'curriculum.html', '_worker.js', '_routes.json', 'functions/a.js', 'learn/functions.html']) { mkdirSync(path.dirname(path.join(out, f)), { recursive: true }); writeFileSync(path.join(out, f), ''); }
    expect(inspectSite(out).problems.sort()).toEqual(['_routes.json', '_worker.js', 'functions/a.js'].map(f => `${f}: would make the host run code`));
  } finally { rmSync(out, { recursive: true, force: true }); }
});
