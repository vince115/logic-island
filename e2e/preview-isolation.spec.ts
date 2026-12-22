import { expect, test, type Locator, type Page, type Route } from '@playwright/test';
import { getContent, lessons } from '../src/content/curriculum';
import { WEB_FILE_LABELS, WEB_SANDBOX } from '../src/lib/webcode/lesson';
import { framesOf, recordFrames, rightFrame } from '../tests/support/frame-record';
import { isolationTests, openIsolation, SECRETS } from '../tests/support/webcode-isolation';
import { drawn } from './browser-input';
import { allGone, bySiteLink, goAtOnce, outside, rewritten, siteWithout, WEB08 } from './preview-outside';
import { settled } from './web-previews';

/*
 * WEBKIT-PREVIEW: a learner's page stays in its frame, in every browser and both ways a page gets there (`srcdoc`, and
 * `data:` where WebKit would hide the page's errors). The attempts are in tests/support/webcode-isolation.ts, which
 * tests/webcode-runner.test.ts runs in Chromium for every pull request. (This WebKit is Playwright's, not an iPhone.)
 */
// Playwright's Firefox makes no early connection and sends no STUN packet to this machine; people's Firefox does both.
test.use({ launchOptions: { firefoxUserPrefs: { 'network.http.speculative-parallel-limit': 6, 'media.peerconnection.ice.loopback': true } } });
isolationTests((name, fn) => test(name, async ({ page }) => {
  test.setTimeout(90_000);
  const isolation = await openIsolation(page);
  try { await fn(isolation); } finally { await isolation.close(); }
}), expect, text => test.info().annotations.push({ type: 'isolation', description: text }));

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

test('課程頁本身：預覽與檢查的框架，放進頁面時就已經關好、還是空的，頁面碰不到它，之後才放進內容', async ({ page }) => {
  await page.addInitScript(recordFrames);
  await page.goto(WEB08);
  await settled(page);
  const x = page.locator('[data-web-exercise="web08-x-debug"]'), history = await page.evaluate(() => window.history.length), previews = await page.locator('[data-web-preview]').count();
  await x.getByRole('button', { name: '執行' }).click();
  await settled(page);
  await x.getByRole('button', { name: '檢查' }).click();
  await expect(x.getByText(/^(?:還沒通過|沒有檢查完)：/)).toBeVisible({ timeout: 30_000 });
  // The frames without a title are the site's own trials (frame-page.ts): they never hold a learner's page.
  const frames = (await page.evaluate(framesOf)).filter(f => f.title);
  expect(frames.filter(f => f.title === 'check').length).toBeGreaterThan(0);
  expect(frames.filter(f => f.title !== 'check').length).toBeGreaterThan(previews);
  expect(frames).toEqual(frames.map(f => rightFrame(f.title, WEB_SANDBOX)));
  expect(await page.evaluate(() => window.history.length), '「上一頁」沒有多出一步').toBe(history);
});

/** The harness takes its nonce out of the page, so a test tells the page: that of the next run. */
async function nextNonce(preview: Locator) {
  const given = await preview.locator('iframe').evaluate(f => f.getAttribute('srcdoc') ?? decodeURIComponent((f as HTMLIFrameElement).src)), [, now] = /NONCE = '([^']+)'/.exec(given)!;
  const nonce = now.replace(/r(\d+)(c\d+)$/, (_, run, cleared) => `r${Number(run) + 1}${cleared}`);
  expect(nonce).not.toBe(now);
  return nonce;
}
/** What the harness tells the lesson's page, as code. */
const says = (title: string, li: string) => `{ li: '${li}', kind: 'update', title: '${title}', console: [], tree: [], height: 100, navigations: [], submissions: [], standards: true }`;
test('課程頁本身：別的框冒用名義，或帶錯的代號，預覽都不採信', async ({ page }) => {
  await page.goto(`/curriculum/${lessons.find(l => l.lessonId === 'WEB08')!.slug}`);
  await settled(page);
  const x = page.locator('[data-web-exercise="web08-x-debug"]'), preview = x.locator('[data-web-preview]');
  const nonce = await nextNonce(preview);
  // One message for each click. The other frame has the page's own script: one that the page wrote for it would not run
  // (script-policy.ts), and a frame that says nothing would pass here for one that is not believed.
  await x.getByRole('textbox', { name: `：${WEB_FILE_LABELS.js}` }).fill(`if (parent !== top) {
  addEventListener('message', () => top.postMessage(${says('forged by another frame', nonce)}, '*'));
} else {
  const own = document.currentScript.textContent;
  // This exercise's script runs before the body is there.
  addEventListener('DOMContentLoaded', () => {
    const inner = document.createElement('iframe');
    inner.srcdoc = '<script>' + own + '<' + '/script>';
    inner.onload = () => console.log('ready to forge');
    document.body.append(inner);
    const send = [() => parent.postMessage(${says('forged with another nonce', 'wrong')}, '*'), () => inner.contentWindow.postMessage('go', '*'), () => parent.postMessage(${says('said by the page itself', nonce)}, '*')];
    addEventListener('click', () => send.shift()());
  });
}`);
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

for (const listed of [true, false]) {
  test(listed ? '課程頁本身：子框架裡新寫的冒充程式不執行，課程頁收不到它的訊息' : '對照：拿掉預覽的程式清單，子框架裡同一段程式就送得出訊息', async ({ page }) => {
    await page.addInitScript(() => {
      if (top !== window) return;
      const w = window as unknown as { __said: string[] }; w.__said = [];
      addEventListener('message', e => w.__said.push((e.data as { title?: string } | null)?.title ?? ''));
    });
    if (!listed) await rewritten(page, /(<meta data-li-harness http-equiv="Content-Security-Policy"[^>]* script-src )[^;]*/, "$1'unsafe-inline'");
    await page.goto(WEB08);
    await settled(page);
    const x = page.locator('[data-web-exercise="web08-x-debug"]'), nonce = await nextNonce(x.locator('[data-web-preview]'));
    // The page speaks when that frame has loaded, so whatever the script in it had to say was said before.
    await x.getByRole('textbox', { name: `：${WEB_FILE_LABELS.js}` }).fill(`addEventListener('DOMContentLoaded', () => {
  const inner = document.createElement('iframe');
  inner.srcdoc = ${JSON.stringify(`<script>top.postMessage(${says('forged by a new script', nonce)}, '*');</`)} + 'script>';
  inner.onload = () => parent.postMessage(${says('said after it by the page', nonce)}, '*');
  document.body.append(inner);
});`);
    await x.getByRole('button', { name: '執行' }).click();
    const said = () => page.evaluate(() => (window as unknown as { __said: string[] }).__said);
    await expect.poll(said).toContain('said after it by the page');
    expect((await said()).filter(title => /^forged/.test(title))).toEqual(listed ? [] : ['forged by a new script']);
  });
}

for (const [how, go] of [['直接開啟', (page: Page, site: string) => page.goto(`${site}${WEB08}`)], ['從站內連結換過來', bySiteLink]] as const) {
  test(`課程頁本身：${how}，每個預覽一開始就把自己換到外面，外面什麼也沒收到`, async ({ page, baseURL }) => {
    const out = await outside(), site = await siteWithout('the header', baseURL!);
    await goAtOnce(page, out.address);
    await go(page, site.origin);
    await allGone(page);
    expect(out.requests).toEqual([]);
    expect(page.url()).toBe(`${site.origin}${WEB08}`);
    await site.close(); await out.close();
  });
  test(`對照：${how}，拿掉課程頁的規則，同樣的預覽就到得了外面`, async ({ page, baseURL }) => {
    const out = await outside(), site = await siteWithout('the header and the rule', baseURL!);
    await goAtOnce(page, out.address);
    await go(page, site.origin);
    await allGone(page);
    // Every one of them: one that stayed in here would be missing above for a reason of its own.
    const previews = await page.locator('[data-web-preview]').count();
    await expect.poll(() => out.requests.filter(r => r === 'GET /left').length).toBeGreaterThanOrEqual(previews);
    await site.close(); await out.close();
  });
}

test('課程頁本身：程式想離開預覽之後，再執行、重設與檢查都照常', async ({ page }) => {
  // A check of a page that has gone waits for its whole time limit.
  test.setTimeout(90_000);
  const out = await outside();
  await page.goto(WEB08);
  await settled(page);
  const x = page.locator('[data-web-exercise="web08-x-debug"]'), code = x.getByRole('textbox', { name: `：${WEB_FILE_LABELS.js}` });
  const exercise = getContent('WEB08')!.webCode!.exercises.find(e => e.id === 'web08-x-debug')!, shown = x.locator('[data-web-preview]'), lines = shown.locator('[data-kind="log"]');
  // The page says when it goes, so the next thing here comes after that.
  await page.evaluate(() => { const w = window as unknown as { __gone: number }; w.__gone = 0; addEventListener('message', e => { if (e.data === 'gone') w.__gone++; }); });
  const gone = () => page.evaluate(() => (window as unknown as { __gone: number }).__gone), goes = `parent.postMessage('gone', '*'); location.href = '${out.address}';`;
  const leave = async () => {
    const before = await gone();
    await code.fill(goes);
    await x.getByRole('button', { name: '執行' }).click();
    await expect.poll(gone).toBeGreaterThan(before);
    await drawn(page);
  };
  await leave();
  await code.fill("console.log('back');");
  await x.getByRole('button', { name: '執行' }).click();
  await expect(lines).toHaveText(['back']);
  await leave();
  await x.getByRole('button', { name: '重設' }).click();
  await expect(code).toHaveValue(exercise.starter.js!);
  await expect(shown.locator('[data-kind="error"]')).toContainText(['TypeError']);
  // A check of code that leaves ends, and the next one is a check like any other.
  const check = x.getByRole('button', { name: '檢查' });
  await code.fill(goes);
  await check.click();
  await expect(x.getByText(/^(還沒通過|沒有檢查完)：\d+ 項/)).toBeVisible({ timeout: 30_000 });
  await code.fill(exercise.solution.js!);
  await x.getByRole('textbox', { name: `：${WEB_FILE_LABELS.html}` }).fill(exercise.solution.html!);
  await check.click();
  await expect(x.getByText('全部通過。')).toBeVisible({ timeout: 30_000 });
  expect(out.requests).toEqual([]);
  await out.close();
});

/** The site's answer, in an encoding that Playwright can read: some hosts send what the browser asks for and it cannot unpack. */
const fetched = (route: Route) => route.fetch({ headers: { ...route.request().headers(), 'accept-encoding': 'gzip' } });
test('網站如果加上不含 data: 的 frame-src：預覽照樣執行（WebKit 退回 srcdoc，又看不到錯誤的內容）', async ({ page, browserName }) => {
  // A data: page takes over the site's policy, and may be refused its frame by it. The site has none today (INFRA-CF-01).
  await page.route('**/curriculum/*', async route => {
    if (route.request().resourceType() !== 'document') return route.continue();
    const response = await fetched(route);
    expect(response.headers()['content-security-policy'], '網站目前沒有 CSP').toBeUndefined();
    await route.fulfill({ response, headers: { ...response.headers(), 'content-security-policy': "frame-src 'self'" } });
  });
  await page.goto(`/curriculum/${lessons.find(l => l.lessonId === 'WEB08')!.slug}`);
  await settled(page);
  const preview = page.locator('[data-web-exercise="web08-x-debug"] [data-web-preview]');
  expect(await preview.locator('iframe').evaluate(f => f.hasAttribute('srcdoc') && !f.hasAttribute('src'))).toBe(true);
  await expect(preview.locator('[data-kind="error"]')).toContainText(browserName === 'webkit' ? 'Script error.' : 'TypeError');
});
