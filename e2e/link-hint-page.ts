import { createServer, type Server } from 'node:http';
import type { AddressInfo } from 'node:net';
import { expect, type Page } from '@playwright/test';
import { lessons } from '../src/content/curriculum';
import { WEB_FILE_LABELS } from '../src/lib/webcode/lesson';
import { settled } from './web-previews';

/* Used by link-hints.spec.ts (Chromium) and link-hints-gap.spec.ts (WebKit, Firefox): the page that asks, and the hosts it asks for. */
const HINTS = ['preconnect', 'prerender', 'dns-prefetch', 'prefetch'];
export type Outside = Record<string, Server>;
/** One server for each hint, on this machine: what arrives there says by itself which hint it came from. */
export async function listen(arrived: (what: string) => void): Promise<Outside> {
  const outside: Outside = {};
  for (const rel of HINTS) {
    const server = outside[rel] = createServer((q, r) => { arrived(`${rel}: ${q.url}`); r.writeHead(200, { 'content-type': 'text/html' }); r.end('<!DOCTYPE html>x'); });
    server.on('connection', () => arrived(`${rel}: connection`));
    await new Promise<void>(done => server.listen(0, '::', done));
  }
  return outside;
}
export const close = (outside: Outside) => { for (const server of Object.values(outside)) { server.closeAllConnections(); server.close(); } };

export const addressOf = (outside: Outside, rel: string, path: string) => `http://made-up-words.localhost:${(outside[rel].address() as AddressInfo).port}/${path}?made-up-words`;

/** An exercise's preview runs a page that asks for every hint: in the page itself, or in a frame of its own without a script. */
export async function hint(page: Page, outside: Outside, where: 'page' | 'nested') {
  await page.goto(`/curriculum/${lessons.find(l => l.lessonId === 'WEB08')!.slug}`);
  await settled(page);
  const x = page.locator('[data-web-exercise="web08-x-debug"]'), links = HINTS.map(rel => ({ rel, href: addressOf(outside, rel, where) }));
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
