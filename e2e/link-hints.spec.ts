import { createServer, type Server } from 'node:http';
import type { AddressInfo } from 'node:net';
import { chromium, expect, test, type BrowserContext, type Page } from '@playwright/test';
import { lessons } from '../src/content/curriculum';
import { WEB_FILE_LABELS } from '../src/lib/webcode/lesson';
import { CONNECTIONS } from '../src/lib/deploy/connections';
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
const HINTS = ['preconnect', 'prerender', 'dns-prefetch', 'prefetch'];
/** One server for each hint, on this machine: what arrives there says by itself which hint it came from. */
const outside: Record<string, Server> = {};
let got: string[] = [], context: BrowserContext;
test.beforeAll(async () => {
  for (const rel of HINTS) {
    const server = outside[rel] = createServer((q, r) => { got.push(`${rel}: ${q.url}`); r.writeHead(200, { 'content-type': 'text/html' }); r.end('<!DOCTYPE html>x'); });
    server.on('connection', () => got.push(`${rel}: connection`));
    await new Promise<void>(done => server.listen(0, '::', done));
  }
});
test.afterAll(() => { for (const server of Object.values(outside)) { server.closeAllConnections(); server.close(); } });
test.beforeEach(async ({}, info) => {
  got = [];
  // Playwright starts a browser with this switch, and with it Chromium makes no early connection at all.
  context = await chromium.launchPersistentContext(info.outputPath('profile'), { channel: 'chromium', ignoreDefaultArgs: ['--disable-background-networking'], baseURL: info.project.use.baseURL, reducedMotion: 'reduce' });
});
test.afterEach(async () => { await context.close(); });

/** An exercise's preview runs a page that asks for every hint: in the page itself, or in a frame of its own without a script. */
async function hint(page: Page, where: 'page' | 'nested') {
  await page.goto(`/curriculum/${lessons.find(l => l.lessonId === 'WEB08')!.slug}`);
  await settled(page);
  const x = page.locator('[data-web-exercise="web08-x-debug"]'), links = HINTS.map(rel => ({ rel, href: `http://made-up-words.localhost:${(outside[rel].address() as AddressInfo).port}/${where}?made-up-words` }));
  await x.getByRole('textbox', { name: `：${WEB_FILE_LABELS.js}` }).fill(where === 'page'
    ? `for (const link of ${JSON.stringify(links)}) document.head.append(Object.assign(document.createElement('link'), link));
console.log('asked');`
    : `addEventListener('DOMContentLoaded', () => {
  const inner = document.createElement('iframe');
  inner.srcdoc = ${JSON.stringify(links.map(l => `<link rel="${l.rel}" href="${l.href}">`).join(''))};
  inner.onload = () => console.log('asked');
  document.body.append(inner);
});`);
  await x.getByRole('button', { name: '執行' }).click();
  await expect(x.locator('[data-web-preview] [data-kind="log"]')).toContainText(['asked']);
}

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
    await hint(page, where);
    await expect.poll(() => got).toContain(`prerender: /${where}?made-up-words`);
    await expect.poll(() => got).toContain('preconnect: connection');
  });
  test(`${name}用 <link> 要瀏覽器先準備別的主機：沒有請求，也沒有連線`, async () => {
    await hint(await context.newPage(), where);
    // The control's have all arrived within a second.
    await new Promise(done => setTimeout(done, 3000));
    expect(got).toEqual([]);
  });
}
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
