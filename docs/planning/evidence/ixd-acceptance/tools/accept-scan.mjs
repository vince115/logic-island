// Evidence tool (not part of the product or CI): render each IXD lesson in Production (desktop + mobile, light + dark) and record what a learner would see:
// console/page errors, literal Markdown markers in rendered text, horizontal overflow, and the lesson's section anatomy.
// Usage: node accept-scan.mjs <outdir> <slug>...   (run from a folder that has @playwright/test and Chromium installed)
import { chromium, devices } from '@playwright/test';
import { mkdirSync, writeFileSync } from 'node:fs';

const BASE = 'https://logic-island-psi.vercel.app';
const [out, ...slugs] = process.argv.slice(2);
mkdirSync(out, { recursive: true });
const projects = [
  { name: 'desktop', opts: { viewport: { width: 1440, height: 1000 } } },
  { name: 'mobile', opts: { ...devices['iPhone 13'] } },
];
const browser = await chromium.launch();
const rows = [];
for (const slug of slugs) for (const p of projects) for (const scheme of ['light', 'dark']) {
  const ctx = await browser.newContext({ ...p.opts, colorScheme: scheme, reducedMotion: 'reduce' });
  const page = await ctx.newPage();
  const errors = [];
  // Messages from a lesson's sandboxed preview frame (location about:srcdoc) are kept apart from the site's own, as the
  // repository's E2E console guards do; both are recorded.
  const frameErrors = [];
  page.on('console', m => { if (m.type() === 'error') (m.location().url === 'about:srcdoc' ? frameErrors : errors).push(`console: ${m.text().slice(0, 200)}`); });
  page.on('pageerror', e => errors.push(`pageerror: ${String(e).slice(0, 200)}`));
  const res = await page.goto(`${BASE}/curriculum/${slug}`, { waitUntil: 'networkidle' });
  await page.waitForTimeout(800);
  const info = await page.evaluate(() => {
    const main = document.querySelector('main');
    const text = main ? main.innerText : '';
    const all = main ? main.textContent : '';
    const hits = [];
    for (const [re, label] of [[/`/g, 'backtick'], [/\*\*/g, 'double-star'], [/\]\(/g, 'md-link']]) {
      let m; while ((m = re.exec(all))) hits.push(`${label}: …${all.slice(Math.max(0, m.index - 40), m.index + 40).replace(/\s+/g, ' ')}…`);
    }
    const sw = document.documentElement.scrollWidth, cw = document.documentElement.clientWidth;
    const count = sel => document.querySelectorAll(sel).length;
    return {
      title: document.title, visibleChars: text.length, hits: hits.slice(0, 12), overflow: sw > cw + 1 ? `${sw}>${cw}` : '',
      webExamples: count('[data-web-example]'), webExercises: count('[data-web-exercise]'),
      caseExercises: count('article[aria-labelledby$="-title"]'),
      stageViz: count('ol[class*="stageList"]'), headings: [...document.querySelectorAll('main h2')].map(h => h.textContent.trim()).slice(0, 12),
      theme: getComputedStyle(document.body).backgroundColor,
    };
  });
  rows.push({ slug, project: p.name, scheme, status: res?.status(), errors, frameErrors, ...info });
  await ctx.close();
}
await browser.close();
writeFileSync(`${out}/scan.json`, JSON.stringify(rows, null, 2));
for (const r of rows) console.log([r.slug, r.project, r.scheme, r.status, `err=${r.errors.length}`, `frameErr=${r.frameErrors.length}`, `md=${r.hits.length}`, r.overflow ? `OVERFLOW ${r.overflow}` : 'no-overflow',
  `ex=${r.webExamples}/${r.webExercises}/${r.caseExercises}`, `stages=${r.stageViz}`, `bg=${r.theme}`].join('\t'));
