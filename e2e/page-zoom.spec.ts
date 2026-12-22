import { mkdir, writeFile } from 'node:fs/promises';
import { chromium, expect, firefox, test, type BrowserContext, type Page } from '@playwright/test';
import { byOnePixel, missed, results, sameWidth } from './resize-exercises';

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
 * P1-57, not solved here: Firefox at 90% has no 600 px. The frame says 600 and is 599.65 px, so `min-width: 600px` is not
 * met. Whoever solves it finds these two passing, and takes them out.
 */
const NO_SUCH_WIDTH = (browserName: string, zoom: number) => browserName === 'firefox' && zoom === 0.9 ? ['rwd07-ex-three-tiers', 'rwd11-ex-reflow'] : [];
let context: BrowserContext, page: Page, close: () => Promise<void> = async () => {};
/** A page at this zoom, with the ratio of its pixels as the proof. */
async function zoomed(zoom: number, folder: string, use: { baseURL?: string }, browserName: string) {
  // The project's own size and scale would stand in the zoom's way.
  const at = { baseURL: use.baseURL, reducedMotion: 'reduce', viewport: null, deviceScaleFactor: undefined, isMobile: undefined } as const;
  if (browserName === 'firefox') {
    const browser = await firefox.launch({ firefoxUserPrefs: { 'layout.css.devPixelsPerPx': String(zoom) } });
    context = await browser.newContext(at); page = await context.newPage(); close = () => browser.close();
    return async () => {};
  }
  await mkdir(`${folder}/zoom`, { recursive: true });
  await writeFile(`${folder}/zoom/manifest.json`, JSON.stringify({ manifest_version: 3, name: 'zoom', version: '1', background: { service_worker: 'zoom.js' }, permissions: ['tabs'] }));
  await writeFile(`${folder}/zoom/zoom.js`, 'self.zoom = async by => { const [tab] = await chrome.tabs.query({ active: true }); await chrome.tabs.setZoom(tab.id, by); };');
  context = await chromium.launchPersistentContext(`${folder}/profile`, { ...at, channel: 'chromium', args: [`--disable-extensions-except=${folder}/zoom`, `--load-extension=${folder}/zoom`] });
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
    const wrong = missed(await results(page, x, x.solution));
    if (NO_SUCH_WIDTH(browserName, zoom).includes(x.id)) expect(wrong, `${x.id} at ${zoom}: P1-57`).not.toEqual([]);
    else expect(wrong, `${x.id} at ${zoom}`).toEqual([]);
  }
});
