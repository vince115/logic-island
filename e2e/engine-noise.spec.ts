import { createServer, type Server, type ServerResponse } from 'node:http';
import type { AddressInfo } from 'node:net';
import { expect, test, type Page } from '@playwright/test';
import { isSiteConsoleError, trackNavigation } from './browser-input';

/*
 * The rule for Firefox's NS_BINDING_ABORTED (engine-noise.ts), in the browser itself: where the message comes from, and
 * that nothing else gets by with it. The pages are a server's of this test, with nothing of the site on them: a page that
 * starts workers, and a quiet one. tests/engine-noise.test.ts has the rule's text; this has the message.
 */
const ABORTED = /^\[JavaScript Error: "NS_BINDING_ABORTED: " \{file: "chrome:\/\/juggler\/content\/content\/WorkerMain\.js" line: \d+\}\]$/;
const AS_ABORTED = '[JavaScript Error: "NS_BINDING_ABORTED: " {file: "chrome://juggler/content/content/WorkerMain.js" line: 6}]';
/** For the workers that the page stops itself: how often it tries. */
const TRIES = 60;
/** How often the page is left while workers start. Every one of them has to bring the message. */
const LEAVES = 5;
let server: Server, at = '';
/** The answer of `/late`, which waits until the test gives it: until then its page is on the way. */
let late: ServerResponse | undefined;
test.beforeAll(async () => {
  server = createServer((request, response) => {
    const worker = request.url!.startsWith('/worker.js');
    response.setHeader('content-type', worker ? 'text/javascript' : 'text/html');
    if (request.url === '/late') { late = response; return; }
    response.end(worker ? 'postMessage(1);' : '<!DOCTYPE html><p>a page</p>');
  });
  await new Promise<void>(done => server.listen(0, '127.0.0.1', done));
  at = `http://127.0.0.1:${(server.address() as AddressInfo).port}`;
});
test.afterAll(() => new Promise<void>(done => { server.close(() => done()); server.closeAllConnections(); }));
const START = () => { const w = window as unknown as { workers: Worker[] }; w.workers = []; for (let i = 0; i < 4; i++) w.workers.push(new Worker(`/worker.js?${Math.random()}`)); };
/**
 * Workers that are still starting whenever the page is left, on a fast computer and on a slow one: the message comes from
 * a file that Playwright has each new worker load, and that load needs the page's main thread. A timer comes every 4 ms at
 * the most, so a page that is busy for 20 ms each time never has a free moment: the loads move on one step at a time,
 * while the next worker starts. Left to chance instead it was 1 try in 4 on a Mac, and 2 in 60 on GitHub.
 */
const KEEP_STARTING = () => new Promise<void>(started => {
  const w = window as unknown as { workers: Worker[] }; w.workers = [];
  setInterval(() => {
    if (w.workers.length < 200) w.workers.push(new Worker(`/worker.js?${Math.random()}`));
    for (const until = performance.now() + 20; performance.now() < until;);
    if (w.workers.length > 10) started();
  }, 0);
});
/** The page's errors as the guard of every other spec sorts them. */
function sorted(page: Page) {
  const site: string[] = [], let_by: string[] = [];
  page.on('console', message => { if (message.type() === 'error') (isSiteConsoleError(page, message) ? site : let_by).push(message.text()); });
  return { site, let_by };
}

test('leaving a page whose workers are just starting: Firefox says so, the guard knows it, and no other browser says anything', async ({ page, browserName }) => {
  trackNavigation(page);
  const { site, let_by } = sorted(page);
  for (let i = 0; i < LEAVES; i++) {
    const before = let_by.length;
    await page.goto(`${at}/starts`);
    await page.evaluate(KEEP_STARTING);
    await page.goto(`${at}/quiet`);
    if (browserName === 'firefox') await expect.poll(() => let_by.length, { message: `the message came when the page was left for time ${i + 1}` }).toBeGreaterThan(before);
  }
  expect(site).toEqual([]);
  expect(let_by.filter(text => !ABORTED.test(text))).toEqual([]);
  if (browserName === 'firefox') expect(let_by.length, 'the message came, so the rule was tried').toBeGreaterThanOrEqual(3);
  else expect(let_by).toEqual([]);
  expect(test.info().annotations.filter(a => a.type === 'engine-noise')).toHaveLength(let_by.length);
});

test('the same text on a page that is not leaving is an error, and so is any other text while it leaves', async ({ page }) => {
  trackNavigation(page);
  const { site, let_by } = sorted(page);
  late = undefined;
  await page.goto(`${at}/quiet`);
  await page.evaluate(text => console.error(text), AS_ABORTED);
  await expect.poll(() => site).toEqual([AS_ABORTED]);
  // The old page goes on speaking while the next one is on its way.
  await page.evaluate(() => { setInterval(() => console.error('a chunk of the site failed'), 20); });
  const gone = page.goto(`${at}/late`);
  await expect.poll(() => late !== undefined).toBe(true);
  const before = site.length;
  await expect.poll(() => site.length).toBeGreaterThan(before + 2);
  late!.end('<!DOCTYPE html><p>late</p>');
  await gone;
  expect(new Set(site)).toEqual(new Set([AS_ABORTED, 'a chunk of the site failed']));
  expect(let_by).toEqual([]);
});

test('a worker that the page itself stops is no such message', async ({ page }) => {
  trackNavigation(page);
  const { site, let_by } = sorted(page);
  await page.goto(`${at}/starts`);
  for (let i = 0; i < TRIES; i++) {
    await page.evaluate(START);
    await page.evaluate(() => (window as unknown as { workers: Worker[] }).workers.forEach(worker => worker.terminate()));
  }
  expect([site, let_by]).toEqual([[], []]);
});
