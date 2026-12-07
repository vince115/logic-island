// Scratch only: page-level evidence in Production, desktop 1440 and iPhone 13: the island entry (/regions/design), the
// curriculum's UI island, the UI15 lesson top (breadcrumbs and sidebar), and a wrong-answer verdict naming a code answer.
// Usage: node accept-pages.mjs <outdir>
import { chromium, devices } from '@playwright/test';
import { mkdirSync } from 'node:fs';
const BASE = 'https://logic-island-psi.vercel.app';
const [out] = process.argv.slice(2);
mkdirSync(out, { recursive: true });
const PROJ = { desktop: { viewport: { width: 1440, height: 1000 } }, mobile: { ...devices['iPhone 13'] } };
const browser = await chromium.launch();
for (const [p, opts] of Object.entries(PROJ)) for (const scheme of ['light', 'dark']) {
  const ctx = await browser.newContext({ ...opts, colorScheme: scheme, reducedMotion: 'reduce' });
  const page = await ctx.newPage();
  const errors = [];
  page.on('pageerror', e => errors.push(String(e)));
  page.on('console', m => { if (m.type() === 'error') errors.push(m.text()); });
  const suffix = `${p}${scheme === 'dark' ? '-dark' : ''}`;
  const shot = async (name, fn) => { await fn(); await page.waitForTimeout(600); console.log(`${out}/${name}-${suffix}.png`); };
  if (scheme === 'light') {
    await page.goto(`${BASE}/regions/design`, { waitUntil: 'networkidle' });
    await shot('entry-regions-design', async () => {
      await page.getByText('UI 設計島', { exact: false }).first().evaluate(e => e.scrollIntoView({ block: 'center' }));
      await page.waitForTimeout(400);
      await page.screenshot({ path: `${out}/entry-regions-design-${suffix}.png` });
    });
    await page.goto(`${BASE}/curriculum`, { waitUntil: 'networkidle' });
    await shot('curriculum-ui-island', async () => {
      const r = page.getByRole('region', { name: /UI 設計島/ });
      await r.scrollIntoViewIfNeeded();
      await r.screenshot({ path: `${out}/curriculum-ui-island-${suffix}.png`, style: '.skip-link{visibility:hidden!important}' });
    });
    await page.goto(`${BASE}/curriculum/ui-design-capstone`, { waitUntil: 'networkidle' });
    await shot('ui15-top', () => page.screenshot({ path: `${out}/ui15-top-${suffix}.png` }));
  }
  // Wrong answers: the verdict names the correct option with <code>, as the option list shows it.
  await page.goto(`${BASE}/curriculum/cjk-and-multilingual-typography`, { waitUntil: 'networkidle' });
  const quiz = page.locator('#quiz'), qs = quiz.locator('fieldset');
  const n = await qs.count();
  for (let i = 0; i < n; i++) await qs.nth(i).getByRole('radio').first().check();
  await quiz.getByRole('button', { name: '提交答案' }).click();
  await quiz.getByRole('status').waitFor();
  const idx = await qs.evaluateAll(sets => sets.findIndex(s => s.querySelector(':scope > div[data-result] > p:first-child code')));
  await shot('quiz-verdict-code', async () => {
    const f = qs.nth(idx);
    await f.scrollIntoViewIfNeeded();
    await f.screenshot({ path: `${out}/quiz-verdict-code-${suffix}.png`, style: '.skip-link{visibility:hidden!important}' });
  });
  if (errors.length) console.log(`ERRORS ${p} ${scheme}: ${errors.join(' | ').slice(0, 300)}`);
  await ctx.close();
}
await browser.close();
