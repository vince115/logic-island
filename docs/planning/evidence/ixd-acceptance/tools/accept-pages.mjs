// Evidence tool (not part of the product or CI): page-level evidence in Production, desktop 1440 and iPhone 13: the island
// entry (/regions/design), the curriculum's IXD island and the IXD14 lesson top (breadcrumbs and sidebar), light and dark.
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
  const errors = [], frameErrors = []; // frameErrors: messages from a lesson's sandboxed preview frame (about:srcdoc)
  page.on('pageerror', e => errors.push(String(e)));
  page.on('console', m => { if (m.type() === 'error') (m.location().url === 'about:srcdoc' ? frameErrors : errors).push(m.text()); });
  const suffix = `${p}${scheme === 'dark' ? '-dark' : ''}`;
  const shot = async (name, fn) => { await fn(); await page.waitForTimeout(600); console.log(`${out}/${name}-${suffix}.png`); };
  {
    await page.goto(`${BASE}/regions/design`, { waitUntil: 'networkidle' });
    await shot('entry-regions-design', async () => {
      await page.getByText('互動設計島', { exact: false }).first().evaluate(e => e.scrollIntoView({ block: 'center' }));
      await page.waitForTimeout(400);
      await page.screenshot({ path: `${out}/entry-regions-design-${suffix}.png` });
    });
    await page.goto(`${BASE}/curriculum`, { waitUntil: 'networkidle' });
    await shot('curriculum-ixd-island', async () => {
      const r = page.getByRole('region', { name: /互動設計島/ });
      await r.scrollIntoViewIfNeeded();
      await r.screenshot({ path: `${out}/curriculum-ixd-island-${suffix}.png`, style: '.skip-link{visibility:hidden!important}' });
    });
    await page.goto(`${BASE}/curriculum/interaction-design-capstone`, { waitUntil: 'networkidle' });
    await shot('ixd14-top', () => page.screenshot({ path: `${out}/ixd14-top-${suffix}.png` }));
  }
  if (errors.length) console.log(`ERRORS ${p} ${scheme}: ${errors.join(' | ').slice(0, 300)}`);
  await ctx.close();
}
await browser.close();
