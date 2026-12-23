import { mkdir, writeFile } from 'node:fs/promises';
import { chromium, expect, firefox, test, type BrowserContext, type Page } from '@playwright/test';
import { byOnePixel, exercise, missed, results, sameWidth } from './resize-exercises';

/*
 * PAGE-ZOOM (KNOWN_ISSUES P1-56): a learner who zooms the page (⌘＋, ⌘−). The browser then rounds a frame's size to the
 * screen's pixels: at 90% a frame that is to be 599 px wide says 598, at 67% one of 360 px says 359. So a check that gives
 * its page another width can neither wait for the exact number, nor take a width 1 px off for the new one when it is the
 * old one still. The right answers of the exercises that step over a breakpoint pass, and of those that ask for a width
 * the page has already (only the height is new), which never changes at all.
 * `deviceScaleFactor` is no zoom: with it every width is exact. So this is the browser's own: the whole Chromium, set by an
 * extension as its menu sets it, and Firefox by the setting its zoom changes. Playwright's WebKit has none.
 * And at 100% in the whole Chromium, which draws a frame no one sees less often, as Chrome does; the headless shell of the
 * other specs draws every one. There the right answer to RWD10's first exercise was refused two times in three.
 * Run by playwright.isolation.config.ts only.
 */
const ZOOMS = [0.67, 0.9, 1, 1.1, 1.25, 1.5];
/**
 * P1-57: a zoomed page has no 600 px and no border of 4 px (at 90% they are 599.65 and 3.33), so right answers were refused,
 * and wrong ones let by. These did, at one zoom or another; a check's page is not zoomed any more (src/lib/webcode/frame-scale.ts).
 */
const NOT_WHOLE = ['ui15-x-states', 'web05-ex-floors', 'web06-ex-content-width', 'rwd02-ex-percent-columns', 'rwd12-x-finish', 'rwd07-ex-overlap',
  'rwd07-ex-two-columns', 'rwd07-ex-three-tiers', 'rwd08-ex-units', 'rwd09-ex-cap', 'rwd09-ex-two-points', 'rwd11-ex-reflow'].map(exercise);
/** Screens whose own scale is no whole number, at 100%: Windows at 150%, and a phone's. */
const SCREENS = [1.5, 2.625];
let context: BrowserContext, page: Page, close: () => Promise<void> = async () => {};
/** A page at this zoom, with the ratio of its pixels as the proof. */
async function zoomed(zoom: number, folder: string, use: { baseURL?: string }, browserName: string, screen = 1) {
  // The project's own size and scale would stand in the zoom's way.
  const at = { baseURL: use.baseURL, reducedMotion: 'reduce', viewport: null, deviceScaleFactor: undefined, isMobile: undefined } as const;
  if (browserName === 'firefox') {
    const browser = await firefox.launch({ firefoxUserPrefs: { 'layout.css.devPixelsPerPx': String(zoom * screen) } });
    context = await browser.newContext(at); page = await context.newPage(); close = () => browser.close();
    return async () => {};
  }
  await mkdir(`${folder}/zoom`, { recursive: true });
  await writeFile(`${folder}/zoom/manifest.json`, JSON.stringify({ manifest_version: 3, name: 'zoom', version: '1', background: { service_worker: 'zoom.js' }, permissions: ['tabs'] }));
  await writeFile(`${folder}/zoom/zoom.js`, 'self.zoom = async by => { const [tab] = await chrome.tabs.query({ active: true }); await chrome.tabs.setZoom(tab.id, by); };');
  context = await chromium.launchPersistentContext(`${folder}/profile`, { ...at, channel: 'chromium', args: [`--disable-extensions-except=${folder}/zoom`, `--load-extension=${folder}/zoom`, ...(screen === 1 ? [] : [`--force-device-scale-factor=${screen}`])] });
  const worker = context.serviceWorkers()[0] ?? await context.waitForEvent('serviceworker');
  page = context.pages()[0]; close = () => context.close();
  return () => worker.evaluate(by => (self as unknown as { zoom: (by: number) => Promise<void> }).zoom(by), zoom);
}
test.afterEach(() => close());

test.describe.configure({ timeout: 120_000 });
for (const zoom of ZOOMS) test(`頁面縮放 ${Math.round(zoom * 100)}%：會換寬度的練習，正確答案仍然通過`, async ({ browserName }, info) => {
  const set = await zoomed(zoom, info.outputPath('browser'), info.project.use, browserName);
  expect(sameWidth.map(f => f.x.id)).toContain('mob06-ex-dvh-shell');
  const list = [...byOnePixel, ...sameWidth];
  for (const { slug, x } of zoom === 1 ? [...list, ...list, ...list] : list) {
    await page.goto(`/curriculum/${slug}`);
    await set();
    // Firefox's zoom is a whole number of its units (60 to a CSS pixel), so a little off.
    await expect.poll(() => page.evaluate(() => devicePixelRatio), `${zoom}`).toBeCloseTo(zoom, 1);
    expect(missed(await results(page, x, x.solution)), `${x.id} at ${zoom}`).toEqual([]);
  }
});
// The mistakes of every exercise are run at 100% by tests/curriculum-webcode.test.ts. Here: those of the two that let one by, and the first of the others.
const LET_BY = ['rwd07-ex-overlap', 'rwd07-ex-two-columns'];
for (const [name, zoom, screen] of [...[0.67, 0.9, 1.1, 1.25].map(z => [`頁面縮放 ${Math.round(z * 100)}%`, z, 1] as const), ...SCREENS.map(s => [`螢幕比例 ${s}`, 1, s] as const)])
  test(`${name}：尺寸除不盡的練習，正確答案通過，常見錯誤仍然不通過`, async ({ browserName }, info) => {
    const set = await zoomed(zoom, info.outputPath('browser'), info.project.use, browserName, screen);
    let open = '';
    for (const { slug, x } of NOT_WHOLE) {
      if (slug !== open) {
        await page.goto(`/curriculum/${slug}`);
        await set();
        await expect.poll(() => page.evaluate(() => devicePixelRatio), name).toBeCloseTo(zoom * screen, 1);
        open = slug;
      }
      expect(missed(await results(page, x, x.solution)), `${x.id}, ${name}`).toEqual([]);
      expect(x.mistakes.length, x.id).toBeGreaterThan(0);
      for (const { files, why } of LET_BY.includes(x.id) ? x.mistakes : x.mistakes.slice(0, 1)) expect(missed(await results(page, x, files)), `${x.id}, ${name}: ${why}`).not.toEqual([]);
    }
  });
