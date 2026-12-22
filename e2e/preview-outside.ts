import { createServer, type RequestListener } from 'node:http';
import type { AddressInfo } from 'node:net';
import { expect, type Page } from '@playwright/test';
import { lessons } from '../src/content/curriculum';
import { CONNECTIONS } from '../src/lib/deploy/connections';
import { drawn } from './browser-input';
import { openLists } from './support/catalog';

/*
 * Used by preview-isolation.spec.ts (every browser) and link-hints.spec.ts (the whole Chromium): previews that leave for an
 * address outside at once, the site with one of its two rules or both taken out, and what arrived outside.
 *
 * All of it is real servers on this machine, and nothing is Playwright's, for two reasons seen on 2026-12-22. The whole
 * Chromium and Chrome run a sandboxed frame in a process of its own, and Playwright does not see where such a frame goes at
 * its very start: without any rule ten requests were at the server and Playwright had seen none, so "Playwright saw
 * nothing" says nothing there. And a page that Playwright answers for (`route.fulfill`) is one from the internet to
 * Chrome, which then keeps its requests from this machine by a rule that has nothing to do with the site's.
 */
export const WEB08 = `/curriculum/${lessons.find(l => l.lessonId === 'WEB08')!.slug}`;
async function serve(answer: RequestListener) {
  const server = createServer(answer);
  await new Promise<void>(done => server.listen(0, '127.0.0.1', done));
  return { server, origin: `http://127.0.0.1:${(server.address() as AddressInfo).port}`, close: () => { server.closeAllConnections(); return new Promise<void>(done => server.close(() => done())); } };
}
export interface Outside { address: string; requests: string[]; connections: number; close(): Promise<void> }
export async function outside(): Promise<Outside> {
  const { server, origin, close } = await serve((q, r) => { got.requests.push(`${q.method} ${q.url}`); r.writeHead(200, { 'content-type': 'text/html' }); r.end('<p>outside</p>'); });
  const got: Outside = { address: `${origin}/left`, requests: [], connections: 0, close };
  server.on('connection', () => { got.connections++; });
  return got;
}
/**
 * The site at another address of this machine, without its header (connections.ts), which Chromium knows and the others do
 * not, so that Chromium too has only the lesson's own rule to go by: with both, either could fail and the other would hide
 * it. And without that rule too, in what it sends for the lesson: the document, and the page data of a link within the site.
 */
export async function siteWithout(what: 'the header' | 'the header and the rule', base: string) {
  return serve(async (q, r) => {
    const headers = Object.fromEntries(Object.entries(q.headers).filter(([name]) => !['host', 'connection', 'accept-encoding'].includes(name))) as Record<string, string>;
    try {
      const answer = await fetch(new URL(q.url!, base), { method: q.method, headers, redirect: 'manual' });
      const own = [...answer.headers].filter(([name]) => ![CONNECTIONS.name.toLowerCase(), 'content-encoding', 'content-length', 'transfer-encoding', 'connection', 'keep-alive'].includes(name));
      const body = Buffer.from(await answer.arrayBuffer());
      r.writeHead(answer.status, Object.fromEntries(own));
      r.end(what === 'the header and the rule' && q.url!.startsWith(WEB08) ? body.toString('utf8').replaceAll('Content-Security-Policy', 'x-nothing') : body);
    } catch { r.destroy(); }
  });
}
/** Every page that the site gives to a frame, a preview's or a check's, with `to` in place of `from`. */
export const rewritten = (page: Page, from: RegExp, to: string) => page.addInitScript(([source, to]) => {
  if (top !== window) return;
  const data = 'data:text/html;charset=utf-8,', other = (html: string) => html.replace(new RegExp(source), to);
  const changed = (name: string, text: string) => name === 'srcdoc' ? other(text) : name === 'src' && text.startsWith(data) ? data + encodeURIComponent(other(decodeURIComponent(text.slice(data.length)))) : text;
  const set = Element.prototype.setAttribute;
  Element.prototype.setAttribute = function (name, value) { set.call(this, name, this instanceof HTMLIFrameElement ? changed(name.toLowerCase(), String(value)) : value); };
  for (const name of ['srcdoc', 'src']) {
    const own = Object.getOwnPropertyDescriptor(HTMLIFrameElement.prototype, name)!;
    Object.defineProperty(HTMLIFrameElement.prototype, name, { ...own, set(this: HTMLIFrameElement, value: string) { own.set!.call(this, changed(name, String(value))); } });
  }
}, [from.source, to]);
/** The page's own policy, before which nothing of it can stand. */
export const PAGE_POLICY = /<meta data-li-harness http-equiv="Content-Security-Policy"[^>]*>/;
/**
 * Every preview's page goes to the address outside before anything else in it runs, even before its own policy, which no
 * page can. The lesson's page counts them (`__gone`).
 */
export async function goAtOnce(page: Page, address: string) {
  await page.addInitScript(() => {
    if (top !== window) return;
    const w = window as unknown as { __gone: number }; w.__gone = 0;
    addEventListener('message', e => { if (e.data === 'gone') w.__gone++; });
  });
  await rewritten(page, PAGE_POLICY, `<script>parent.postMessage('gone', '*'); location.replace('${address}');</script>$&`);
}
/** All of the lesson's previews have gone, and what they sent has arrived: a request of the test's own, asked for after that, is through, and some time more. */
export async function allGone(page: Page) {
  await expect.poll(() => page.evaluate(() => { const all = document.querySelectorAll('[data-web-preview]').length; return all > 0 && (window as unknown as { __gone: number }).__gone >= all; }), { timeout: 30_000 }).toBe(true);
  await page.evaluate(() => fetch('/version.json').catch(() => undefined));
  await drawn(page);
  await new Promise(done => setTimeout(done, 1000));
}
/** To the lesson by a link of the site: the page around it stays, and had no rule until now. */
export async function bySiteLink(page: Page, site: string) {
  await page.goto(`${site}/curriculum`);
  await page.evaluate(() => { (window as unknown as { __same: boolean }).__same = true; });
  await openLists(page, 'web-foundations');
  await page.locator(`a[href="${WEB08}"]`).first().evaluate(a => (a as HTMLElement).click());
  await page.waitForURL(`${site}${WEB08}`);
  expect(await page.evaluate(() => (window as unknown as { __same?: boolean }).__same), '沒有重新載入整頁').toBe(true);
}
