import { createServer, type Server, type ServerResponse } from 'node:http';
import type { AddressInfo } from 'node:net';
import { expect, test, type Page } from '@playwright/test';
import { isSiteConsoleError, isSitePageError, trackNavigation } from './browser-input';

/*
 * Two rules of engine-noise.ts in the browser itself: where the message comes from, and that nothing else gets by with it.
 * Firefox's NS_BINDING_ABORTED, and WebKit's "due to access control checks" for the three pages the header links to. The
 * pages are a server's of this test, with nothing of the site on them. tests/engine-noise.test.ts has the rules' texts;
 * this has the messages.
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
/** The addresses asked for, in order, and what a test answers for one instead of a page. `/held` gets no answer. */
const asked: string[] = [], answers = new Map<string, (response: ServerResponse) => void>();
test.beforeAll(async () => {
  server = createServer((request, response) => {
    const worker = request.url!.startsWith('/worker.js');
    asked.push(request.url!);
    if (request.url!.startsWith('/held')) return;
    if (answers.has(request.url!)) { answers.get(request.url!)!(response); return; }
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

/*
 * The header links to the home page, the catalog and the labs, and Next fetches the pages of its links ahead: on the static
 * site a HEAD request for the page, then its data. Leaving the page cuts the data off; Next asks for the link again at once,
 * and WebKit refuses, as the page is already going: it names the link's address and says "due to access control checks".
 * Nothing is sent. Measured on the public site (TESTING_STATUS, WEBKIT-LINKS); here a page that does the same.
 */
const AHEAD = ['/', '/curriculum', '/learn'];
/** Asks as Next does, which takes a failure quietly: what is left is what the browser says by itself. */
const ask = (paths: string[]) => { for (const path of paths) fetch(path, { method: 'HEAD' }).catch(() => {}); };
/** Waits for a link's data, which `/held` never gives, and asks for the link again when that fails. */
const askAgain = (paths: string[]) => { for (const path of paths) fetch(`/held?${path}`).catch(() => fetch(path, { method: 'HEAD' })).catch(() => {}); };
const cut = (host: string, path: string) => `Fetch API cannot load http: /${host}${path} due to access control checks.`;
/** Uncaught errors and console errors as the guard of every other spec sorts them. */
function all(page: Page) {
  const site: string[] = [], let_by: string[] = [];
  page.on('console', message => { if (message.type() === 'error') (isSiteConsoleError(page, message) ? site : let_by).push(message.text()); });
  page.on('pageerror', error => (isSitePageError(page, error) ? site : let_by).push(`${error.name}: ${error.message}`));
  return { site, let_by };
}

test('leaving a page that fetches the three pages of the header ahead: WebKit names each, the guard knows it, and no other browser says anything', async ({ page, browserName }) => {
  trackNavigation(page);
  const { site, let_by } = all(page), host = new URL(at).host, webkit = browserName === 'webkit';
  asked.length = 0;
  await page.goto(`${at}/quiet`);
  await page.evaluate(askAgain, AHEAD);
  await expect.poll(() => asked.filter(url => url.startsWith('/held')).length).toBe(AHEAD.length);
  await page.goto(`${at}/quiet?next`);
  if (webkit) await expect.poll(() => site.length + let_by.length).toBe(AHEAD.length);
  expect(site).toEqual([]);
  expect([...let_by].sort()).toEqual(webkit ? AHEAD.map(path => cut(host, path)).sort() : []);
  if (webkit) expect(asked.filter(url => AHEAD.includes(url)), 'refused before they were sent: no answer of the server has a part in it').toEqual([]);
});

test('the same three addresses still fail when they really fail: an error of the server, sent elsewhere, an answer of the wrong kind', async ({ page, browserName }) => {
  trackNavigation(page);
  const { site, let_by } = all(page);
  await page.goto(`${at}/quiet`);
  for (const path of AHEAD) {
    const before = site.length;
    answers.set(path, response => { response.statusCode = 500; response.end(); });
    await page.evaluate(ask, [path]);
    if (browserName !== 'firefox') await expect.poll(() => site.slice(before).join(), path).toContain('500');
    // Sent on to a server that does not let this page read it.
    const middle = site.length;
    answers.set(path, response => { response.statusCode = 302; response.setHeader('location', `${at.replace('127.0.0.1', 'localhost')}/quiet`); response.end(); });
    await page.evaluate(ask, [path]);
    await expect.poll(() => site.slice(middle).length, path).toBeGreaterThan(0);
    // The rule's message to the letter, on a page that stays: WebKit says it of a page that is sent on against the request's word.
    if (browserName === 'webkit') {
      await page.evaluate(p => { fetch(p, { method: 'HEAD', redirect: 'error' }).catch(() => {}); }, path);
      await expect.poll(() => site, path).toContain(cut(new URL(at).host, path));
    }
    const last = site.length;
    answers.set(path, response => response.end('<!DOCTYPE html><p>not what was asked for</p>'));
    await page.evaluate(p => { void fetch(p).then(r => r.json()); }, path);
    await expect.poll(() => site.slice(last).join(), path).toMatch(/SyntaxError/);
  }
  expect(let_by).toEqual([]);
  answers.clear();
});
