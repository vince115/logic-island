import { expect, test } from '@playwright/test';
import { lessons } from '../src/content/curriculum';
import { WEB_FILE_LABELS } from '../src/lib/webcode/lesson';
import { isolationTests, openIsolation, SECRETS } from '../tests/support/webcode-isolation';
import { drawn } from './browser-input';
import { settled } from './web-previews';

/*
 * WEBKIT-PREVIEW: a learner's page stays in its frame, in every browser and both ways a page gets there (`srcdoc`, and
 * `data:` where WebKit would hide the page's errors). The attempts are in tests/support/webcode-isolation.ts, which
 * tests/webcode-runner.test.ts runs in Chromium for every pull request. (This WebKit is Playwright's, not an iPhone.)
 */
isolationTests((name, fn) => test(name, async ({ page }) => {
  test.setTimeout(90_000);
  const isolation = await openIsolation(page);
  try { await fn(isolation); } finally { await isolation.close(); }
}), expect);

test('課程頁本身：練習裡的程式讀不到網站的資料，印出的 HTML 只顯示成文字', async ({ page }) => {
  await page.goto(`/curriculum/${lessons.find(l => l.lessonId === 'WEB08')!.slug}`);
  await page.evaluate(s => { document.cookie = `secret=${s[1]}; path=/`; localStorage.setItem('secret', s[2]); sessionStorage.setItem('secret', s[3]); }, [...SECRETS]);
  await page.reload();
  await settled(page);
  const x = page.locator('[data-web-exercise="web08-x-debug"]'), address = page.url();
  await x.getByRole('textbox', { name: `：${WEB_FILE_LABELS.js}` }).fill(`const own = (of, name) => Object.getOwnPropertyDescriptor(of, name);
const reads = {
  title: () => parent.document.title, top: () => top.document.title, frame: () => String(frameElement), address: () => parent.location.href, stored: () => parent.localStorage.getItem('secret'),
  cookie: () => own(Document.prototype, 'cookie').get.call(document),
  pretend: () => JSON.stringify([document.cookie, localStorage.getItem('secret'), sessionStorage.getItem('secret')]),
};
for (const name of Object.keys(reads)) {
  // WebKit answers a page without an origin with no cookies at all, where the others throw.
  try { console.log(name + ': ' + (reads[name]() || 'nothing')); } catch (e) { console.log(name + ': ' + (name === 'cookie' ? 'nothing' : 'refused')); }
}
console.log('<img src="x" onerror="window.pwned = 1"><b id="pwned">x</b>');
document.title = '<b id="pwned">title</b>';`);
  await x.getByRole('button', { name: '執行' }).click();
  await expect(x.locator('[data-web-preview] [data-kind="log"]')).toContainText(['title: refused', 'top: refused', 'frame: null', 'address: refused', 'stored: refused', 'cookie: nothing', 'pretend: ["",null,null]', '<img src="x" onerror="window.pwned = 1"><b id="pwned">x</b>']);
  for (const secret of SECRETS) await expect(x).not.toContainText(secret);
  expect(await page.evaluate(() => [document.querySelectorAll('#pwned, img[src="x"]').length, 'pwned' in window])).toEqual([0, false]);
  expect(page.url()).toBe(address);
});

test('課程頁本身：別的框冒用名義，或帶錯的代號，預覽都不採信', async ({ page }) => {
  await page.goto(`/curriculum/${lessons.find(l => l.lessonId === 'WEB08')!.slug}`);
  await settled(page);
  const x = page.locator('[data-web-exercise="web08-x-debug"]'), preview = x.locator('[data-web-preview]');
  // The harness takes its nonce out of the page, so the page is told it here: that of the next run.
  const given = await preview.locator('iframe').evaluate(f => f.getAttribute('srcdoc') ?? decodeURIComponent((f as HTMLIFrameElement).src)), [, now] = /NONCE = '([^']+)'/.exec(given)!;
  const nonce = now.replace(/r(\d+)(c\d+)$/, (_, run, cleared) => `r${Number(run) + 1}${cleared}`);
  expect(nonce).not.toBe(now);
  const says = (title: string, li: string) => `{ li: '${li}', kind: 'update', title: '${title}', console: [], tree: [], height: 100, navigations: [], submissions: [], standards: true }`;
  // One message for each click.
  await x.getByRole('textbox', { name: `：${WEB_FILE_LABELS.js}` }).fill(`// This exercise's script runs before the body is there.
addEventListener('DOMContentLoaded', () => {
  const inner = document.createElement('iframe');
  inner.srcdoc = ${JSON.stringify(`<script>addEventListener('message', () => top.postMessage(${says('forged by another frame', nonce)}, '*'));</`)} + 'script>';
  inner.onload = () => console.log('ready to forge');
  document.body.append(inner);
  const send = [() => parent.postMessage(${says('forged with another nonce', 'wrong')}, '*'), () => inner.contentWindow.postMessage('go', '*'), () => parent.postMessage(${says('said by the page itself', nonce)}, '*')];
  addEventListener('click', () => send.shift()());
});`);
  await x.getByRole('button', { name: '執行' }).click();
  await expect(preview.locator('[data-kind="log"]')).toContainText(['ready to forge']);
  await settled(page);
  // Everything the lesson page receives, and every title the preview ever shows: the page reports again 0.1 s after a click,
  // and what a forged message had put there would be gone when the test looks.
  await preview.evaluate(p => {
    const w = window as unknown as { __got: string[]; __shown: string[] }; w.__got = []; w.__shown = [];
    addEventListener('message', e => w.__got.push((e.data as { title?: string } | null)?.title ?? ''));
    new MutationObserver(() => w.__shown.push(p.querySelector('figcaption')!.textContent!)).observe(p, { subtree: true, childList: true, characterData: true });
  });
  const record = () => page.evaluate(() => { const w = window as unknown as { __got: string[]; __shown: string[] }; return { got: w.__got, shown: w.__shown.join('\n') }; });
  const titles = ['forged with another nonce', 'forged by another frame', 'said by the page itself'];
  for (const title of titles) {
    await preview.locator('iframe').contentFrame().locator('html').evaluate(e => (e as HTMLElement).click());
    await expect.poll(async () => (await record()).got, title).toContain(title);
    await drawn(page);
  }
  // The last one is the control: the frame itself, with the right nonce, is heard. A page speaks for itself only.
  const { shown } = await record();
  expect(titles.map(title => shown.includes(title))).toEqual([false, false, true]);
});

test('網站如果加上不含 data: 的 frame-src：預覽照樣執行（WebKit 退回 srcdoc，又看不到錯誤的內容）', async ({ page, browserName }) => {
  // A data: page takes over the site's policy, and may be refused its frame by it. The site has none today (INFRA-CF-01).
  await page.route('**/curriculum/*', async route => {
    if (route.request().resourceType() !== 'document') return route.continue();
    const response = await route.fetch();
    expect(response.headers()['content-security-policy'], '網站目前沒有 CSP').toBeUndefined();
    await route.fulfill({ response, headers: { ...response.headers(), 'content-security-policy': "frame-src 'self'" } });
  });
  await page.goto(`/curriculum/${lessons.find(l => l.lessonId === 'WEB08')!.slug}`);
  await settled(page);
  const preview = page.locator('[data-web-exercise="web08-x-debug"] [data-web-preview]');
  expect(await preview.locator('iframe').evaluate(f => f.hasAttribute('srcdoc') && !f.hasAttribute('src'))).toBe(true);
  await expect(preview.locator('[data-kind="error"]')).toContainText(browserName === 'webkit' ? 'Script error.' : 'TypeError');
});
