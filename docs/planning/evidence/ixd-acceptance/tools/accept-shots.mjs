// Scratch only: element screenshots of representative interactions in Production, desktop and mobile.
// Usage: node accept-shots.mjs <outdir> <spec.json>; spec = [{ name, slug, selector, nth?, check?: bool, scheme?: 'dark', projects?: ['desktop','mobile'] }]
// With check: true, presses the exercise's 檢查 button first (after hydration) so the feedback is in the shot.
import { chromium, devices } from '@playwright/test';
import { mkdirSync, readFileSync } from 'node:fs';

const BASE = 'https://logic-island-psi.vercel.app';
const [out, specFile] = process.argv.slice(2);
mkdirSync(out, { recursive: true });
const specs = JSON.parse(readFileSync(specFile, 'utf8'));
const PROJ = { desktop: { viewport: { width: 1440, height: 1000 } }, mobile: { ...devices['iPhone 13'] } };
const browser = await chromium.launch();
for (const s of specs) for (const p of s.projects ?? ['desktop', 'mobile']) {
  const ctx = await browser.newContext({ ...PROJ[p], colorScheme: s.scheme ?? 'light', reducedMotion: 'reduce' });
  const page = await ctx.newPage();
  const errors = [], frameErrors = []; // frameErrors: messages from a lesson's sandboxed preview frame (about:srcdoc)
  page.on('pageerror', e => errors.push(String(e)));
  page.on('console', m => { if (m.type() === 'error') (m.location().url === 'about:srcdoc' ? frameErrors : errors).push(m.text()); });
  await page.goto(`${BASE}/curriculum/${s.slug}`, { waitUntil: 'networkidle' });
  const el = page.locator(s.selector).nth(s.nth ?? 0);
  await el.scrollIntoViewIfNeeded();
  // Preview iframes paint after they scroll into view: wait until each one has a body with content.
  for (const f of await el.locator('iframe').elementHandles()) {
    await f.scrollIntoViewIfNeeded();
    const fr = await f.contentFrame();
    if (fr) await fr.waitForFunction(() => (document.body?.innerText.trim().length ?? 0) > 0, null, { timeout: 15000 }).catch(() => {});
  }
  await el.scrollIntoViewIfNeeded();
  await page.waitForTimeout(1200);
  if (s.check) {
    const btn = el.getByRole('button', { name: /^檢查/ }).first();
    await btn.waitFor({ state: 'visible' });
    await page.waitForFunction(b => !b.disabled && !b.closest('fieldset:disabled'), await btn.elementHandle());
    await btn.click();
    await page.waitForTimeout(1500);
  }
  if (s.click) { await el.getByRole(s.click.role, { name: new RegExp(s.click.name) }).first().click(); await page.waitForTimeout(600); }
  const file = `${out}/${s.name}-${p}${s.scheme === 'dark' ? '-dark' : ''}.png`;
  await el.screenshot({ path: file, animations: 'disabled' });
  // A tall element captured beyond the viewport leaves its iframes unpainted (Chromium): also shoot the viewport
  // with the first preview frame in view, as a learner sees it.
  const frame = el.locator('iframe').first();
  if (await frame.count()) {
    await frame.evaluate(f => f.scrollIntoView({ block: 'center' }));
    await page.waitForTimeout(800);
    await page.screenshot({ path: file.replace(/\.png$/, '-view.png') });
  }
  console.log(file, errors.length ? `ERRORS ${errors.join(' | ').slice(0, 300)}` : 'no-errors', frameErrors.length ? `preview-frame: ${[...new Set(frameErrors)].join(' | ').slice(0, 200)}` : '');
  await ctx.close();
}
await browser.close();
