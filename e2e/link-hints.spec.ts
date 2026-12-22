import { chromium, expect, test, type BrowserContext } from '@playwright/test';
import { lessons } from '../src/content/curriculum';
import { CONNECTIONS } from '../src/lib/deploy/connections';
import { close, hint, listen, type Outside } from './link-hint-page';
import { allGone, goAtOnce, outside as outsideServer, siteWithout, WEB08 } from './preview-outside';
import { settled } from './web-previews';

/*
 * LINK-HINTS (issue 340, KNOWN_ISSUES P1-44): a <link> can ask the browser to get another host ready. In Chrome that is a connection
 * (`preconnect`) or the whole request with its path (`prerender`), and neither the page's policy nor the sandbox stops it.
 * The site's own Connection-Allowlist header does (src/lib/deploy/connections.ts), for the lesson and the frames in it.
 *
 * The browser of the other specs, Chromium's headless shell, knows neither: there these tests would pass without the header. So this
 * one starts the whole Chromium with a profile like a person's, and the control shows that both do leave without the header.
 * Run by playwright.isolation.config.ts only.
 */
let outside: Outside, got: string[] = [], context: BrowserContext;
test.beforeAll(async () => { outside = await listen(what => got.push(what)); });
test.afterAll(() => close(outside));
test.beforeEach(async ({}, info) => {
  got = [];
  // Playwright starts a browser with this switch, and with it Chromium makes no early connection at all.
  context = await chromium.launchPersistentContext(info.outputPath('profile'), { channel: 'chromium', ignoreDefaultArgs: ['--disable-background-networking'], baseURL: info.project.use.baseURL, reducedMotion: 'reduce' });
});
test.afterEach(async () => { await context.close(); });

// A browser does not ask twice for the same: the two of each pair have a new profile each.
for (const [where, name] of [['page', '預覽的頁面'], ['nested', '預覽裡沒有程式的子框架']] as const) {
  test(`對照：沒有這個標頭時，${name}用 <link> 送得出完整的請求，也會先連線`, async () => {
    const page = await context.newPage();
    await page.route('**/curriculum/*', async route => {
      if (route.request().resourceType() !== 'document') return route.fallback();
      const response = await route.fetch(), headers = response.headers();
      delete headers[CONNECTIONS.name.toLowerCase()];
      await route.fulfill({ response, headers });
    });
    await hint(page, outside, where);
    await expect.poll(() => got).toContain(`prerender: /${where}?made-up-words`);
    await expect.poll(() => got).toContain('preconnect: connection');
  });
  test(`${name}用 <link> 要瀏覽器先準備別的主機：沒有請求，也沒有連線`, async () => {
    await hint(await context.newPage(), outside, where);
    // The control's have all arrived within a second.
    await new Promise(done => setTimeout(done, 3000));
    expect(got).toEqual([]);
  });
}
// A preview that leaves at once (preview-isolation.spec.ts): the lesson's own rule stops the request, and only the header the connection before it.
for (const header of [false, true]) test(header ? '預覽一開始就把自己換到外面：沒有請求，也沒有連線' : '對照：拿掉這個標頭，只剩課程頁的規則時，同樣的預覽沒有送出請求，但會先連線到外面', async ({}, info) => {
  const base = info.project.use.baseURL!, page = await context.newPage(), out = await outsideServer(), site = header ? undefined : await siteWithout('the header', base);
  await goAtOnce(page, out.address);
  await page.goto(`${site?.origin ?? base}${WEB08}`);
  await allGone(page);
  expect(out.requests).toEqual([]);
  if (header) expect(out.connections).toBe(0); else expect(out.connections).toBeGreaterThan(0);
  await site?.close(); await out.close();
});
test('課程頁自己照常：站內的連結、檔案與預覽都沒有被擋下', async () => {
  const page = await context.newPage(), failed: string[] = [];
  page.on('requestfailed', r => failed.push(`${r.url()} ${r.failure()?.errorText}`));
  const answer = await page.goto('/curriculum');
  expect(answer!.headers()[CONNECTIONS.name.toLowerCase()]).toBe(CONNECTIONS.value);
  await page.goto(`/curriculum/${lessons.find(l => l.lessonId === 'WEB08')!.slug}`);
  await settled(page);
  await page.goto('/visualize/bfs');
  await expect(page).toHaveURL(/\/learn\/bfs$/);
  // A request that a page gives up when it is left is not one that was refused.
  expect(failed.filter(f => !f.endsWith('net::ERR_ABORTED'))).toEqual([]);
});
