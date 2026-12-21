import { createServer } from 'node:http';
import type { AddressInfo } from 'node:net';
import { expect, test, type Page } from '@playwright/test';
import { curriculum } from '../src/content/curriculum';
import { record } from './requests';
import { openLists } from './support/catalog';

/*
 * 2026-12-16: /curriculum folds each island's lesson list away. What stays in view, opening by mouse and keyboard,
 * 全部展開／全部收合, and the addresses, links and Back that have to find a list open.
 */
const islands = curriculum.islands.filter(i => curriculum.lessons.some(l => l.islandId === i.id));
const lessonsOf = (id: string) => curriculum.lessons.filter(l => l.islandId === id);
const opened = (page: Page) => page.locator('main details[data-list][open]').evaluateAll(all => all.map(d => (d as HTMLElement).dataset.list));
const summary = (page: Page, id: string) => page.locator('main summary').filter({ has: page.locator(`#island-${id}`) });
const link = (page: Page, id: string, n = 0) => page.locator(`main ol a[href="/curriculum/${lessonsOf(id)[n].slug}"]`);
/** How far the island's heading is from the top of the window: under the site's header, not below the list above it. */
const top = (page: Page, id: string) => page.locator(`#island-${id}`).evaluate(h => Math.round(h.getBoundingClientRect().top));
async function atTop(page: Page, id: string) {
  await expect.poll(() => top(page, id), { message: id }).toBeLessThanOrEqual(120);
  expect(await top(page, id), id).toBeGreaterThanOrEqual(40);
}

/** Adds up how far the page's parts are moved without the learner having done anything (Chromium's layout-shift). */
const watchShift = (page: Page) => page.addInitScript(() => {
  const w = window as unknown as { __shift: number }; w.__shift = 0;
  new PerformanceObserver(list => { for (const e of list.getEntries() as (PerformanceEntry & { value: number; hadRecentInput: boolean })[]) if (!e.hadRecentInput) w.__shift += e.value; }).observe({ type: 'layout-shift', buffered: true });
});
const shift = (page: Page) => page.evaluate(() => (window as unknown as { __shift: number }).__shift);

/**
 * The site behind a slow network: the curriculum page's HTML comes in parts, cut after each of these texts, with
 * a wait after each part in which the browser draws what it has. Everything else comes as it is.
 */
async function slowly(base: string, cuts: string[]) {
  const server = createServer(async (request, response) => {
    const answer = await fetch(new URL(request.url!, base)), type = answer.headers.get('content-type') ?? '', body = Buffer.from(await answer.arrayBuffer());
    response.writeHead(answer.status, { 'content-type': type });
    if (request.url !== '/curriculum' || !type.includes('text/html')) { response.end(body); return; }
    let from = 0;
    for (const cut of cuts) {
      const at = body.indexOf(cut, from) + cut.length;
      if (at < from + cut.length) throw new Error(`沒有 ${cut}`);
      response.write(body.subarray(from, at)); from = at;
      await new Promise(done => setTimeout(done, 600));
    }
    response.end(body.subarray(from));
  });
  await new Promise<void>(done => server.listen(0, '127.0.0.1', done));
  return { origin: `http://127.0.0.1:${(server.address() as AddressInfo).port}`, close: () => new Promise(done => { server.closeAllConnections(); server.close(done); }) };
}

test('課綱的課程清單預設收合，名稱、堂數、分級與進度仍看得到；滑鼠與鍵盤都能展開收合，可同時展開多座島', async ({ page }) => {
  await page.goto('/curriculum');
  expect(await opened(page)).toEqual([]);
  for (const island of islands) {
    const head = summary(page, island.id);
    await expect(head.getByRole('heading', { level: 2 }), island.id).toContainText(island.name);
    await expect(head, island.id).toContainText(`${lessonsOf(island.id).length} 堂 · `);
    await expect(head.locator('[data-state]'), island.id).toBeVisible();
    await expect(link(page, island.id), island.id).toBeHidden();
  }
  await summary(page, 'foundations').click();
  await expect(link(page, 'foundations')).toBeVisible();
  await summary(page, 'databases').focus();
  await page.keyboard.press('Enter');
  await expect(link(page, 'databases')).toBeVisible();
  expect(await opened(page)).toEqual(['foundations', 'databases']);
  await page.keyboard.press('Space');
  await expect(link(page, 'databases')).toBeHidden();
  await summary(page, 'foundations').locator('svg').first().click();
  expect(await opened(page)).toEqual([]);
  expect(await page.evaluate(() => document.documentElement.scrollWidth - innerWidth)).toBeLessThanOrEqual(0);
});

test('全部展開與全部收合：所有清單一起動，按下的按鈕留在原處，展開後不水平捲動', async ({ page }) => {
  await page.goto('/curriculum');
  const all = await page.locator('main details[data-list]').count(), region = page.locator('#region-web');
  for (const [name, count] of [['全部展開', all], ['全部收合', 0]] as const) {
    const button = region.getByRole('button', { name });
    await button.scrollIntoViewIfNeeded();
    const y = (await button.boundingBox())!.y;
    await button.click();
    await expect(page.locator('main details[data-list][open]')).toHaveCount(count);
    await expect.poll(async () => Math.abs((await button.boundingBox())!.y - y)).toBeLessThanOrEqual(2);
    expect(await page.evaluate(() => document.documentElement.scrollWidth - innerWidth)).toBeLessThanOrEqual(0);
  }
});

test('網址錨點：每座島的網址直接打開它的清單並停在標題，載入時版面不跳動', async ({ page }) => {
  test.setTimeout(120_000);
  await watchShift(page);
  for (const island of islands) {
    await page.goto('about:blank');
    await page.goto(`/curriculum#island-${island.id}`);
    await atTop(page, island.id);
    expect(await opened(page)).toEqual([island.id]);
    await expect(page.getByRole('button', { name: '全部展開' }).first()).toBeEnabled();
    expect(await shift(page), island.id).toBeLessThan(0.1);
  }
});

test('HTML 分段送達時，網址指到的清單與重新整理要還原的清單，第一次畫出來就是展開的', async ({ page, baseURL }) => {
  await watchShift(page);
  // Once in the middle of the list's island, and once with the islands after it on the screen but the page not yet read to its end.
  const site = await slowly(baseURL!, ['id="island-interaction-design">', 'id="region-sys"']);
  const settled = () => expect(page.getByRole('button', { name: '全部展開' }).first()).toBeEnabled();
  try {
    await page.goto(`${site.origin}/curriculum#island-interaction-design`);
    await settled();
    await atTop(page, 'interaction-design');
    expect(await opened(page)).toEqual(['interaction-design']);
    expect(await shift(page), '網址指到的清單').toBeLessThan(0.1);
    await summary(page, 'design-systems').click();
    await expect.poll(() => page.evaluate(() => (history.state as { lessonLists?: { open: string[] } }).lessonLists?.open)).toEqual(['interaction-design', 'design-systems']);
    await page.reload();
    await settled();
    expect(await opened(page)).toEqual(['interaction-design', 'design-systems']);
    expect(await shift(page), '重新整理後還原的清單').toBeLessThan(0.1);
  } finally { await site.close(); }
});

test('卡片、課程頁與上一頁：都打開對應的清單；收合後再按同一張卡片會再打開；返回時保留先前展開的清單', async ({ page }) => {
  await page.goto('/curriculum');
  const card = page.locator('article[aria-labelledby="card-databases"]').getByRole('link', { name: '查看課程' });
  for (let i = 0; i < 2; i++) {
    await card.click();
    await expect(link(page, 'databases')).toBeVisible();
    await atTop(page, 'databases');
    await summary(page, 'databases').click();
    expect(await opened(page)).toEqual([]);
  }
  // A lesson page's way back to its island, inside the site.
  await page.goto(`/curriculum/${lessonsOf('structures')[0].slug}`);
  await page.locator('.breadcrumbs').locator('a[href="/curriculum#island-structures"]').click();
  await expect(link(page, 'structures')).toBeVisible();
  await atTop(page, 'structures');
  // Into a lesson from another open list, and Back.
  await summary(page, 'databases').click();
  const last = link(page, 'databases', 15);
  await last.scrollIntoViewIfNeeded();
  const y = (await last.boundingBox())!.y;
  await last.click();
  await expect(page).toHaveURL(`/curriculum/${lessonsOf('databases')[15].slug}`);
  await page.goBack();
  await expect(last).toBeVisible();
  expect(await opened(page)).toEqual(['structures', 'databases']);
  await expect.poll(async () => Math.abs((await last.boundingBox())!.y - y), { message: '回到原來的捲動位置' }).toBeLessThanOrEqual(2);
  // From a card of this page into a lesson, and Back: the page is the curriculum again, not the lesson under its address.
  await page.goto('/curriculum');
  await card.click();
  await link(page, 'databases', 3).click();
  await expect(page).toHaveURL(`/curriculum/${lessonsOf('databases')[3].slug}`);
  await page.goBack();
  await expect(link(page, 'databases', 3)).toBeVisible();
  expect(await opened(page)).toEqual(['databases']);
  // A reload keeps them too; a new visit starts folded again.
  await page.reload();
  expect(await opened(page)).toEqual(['databases']);
  await page.goto('/curriculum');
  expect(await opened(page)).toEqual([]);
});

test('按了卡片馬上按課程，再按上一頁：路由器要的資料還沒送到，也回得到課綱', async ({ page }) => {
  // What the router asks for about the curriculum page itself (not the page the browser loads) comes three seconds late.
  await page.route(url => /^\/curriculum(\.txt|\/__.*)?$/.test(url.pathname), async route => {
    if (!route.request().isNavigationRequest()) await new Promise(done => setTimeout(done, 3000));
    await route.continue().catch(() => {});
  });
  await page.goto('/curriculum');
  await expect(page.getByRole('button', { name: '全部展開' }).first()).toBeEnabled();
  const card = page.locator('article[aria-labelledby="card-databases"]').getByRole('link', { name: '查看課程' });
  // Twice: the second press is on a card whose address is the page's already.
  await card.click(); await card.click();
  await atTop(page, 'databases');
  await link(page, 'databases', 3).click();
  await expect(page).toHaveURL(`/curriculum/${lessonsOf('databases')[3].slug}`);
  await page.goBack();
  await expect(page).toHaveURL('/curriculum#island-databases');
  await expect(link(page, 'databases', 3)).toBeVisible();
  expect(await opened(page)).toEqual(['databases']);
  await page.goBack();
  await expect(page).toHaveURL('/curriculum');
  await expect(page.getByRole('heading', { level: 1 })).toContainText('座島');
});

test('頁面正忙時展開：瀏覽器把「看不到」和「看得到」一次告訴路由器，看得到的課還是會先取', async ({ page }) => {
  // What a busy page does by itself now and then: what the browser saw before and after the press comes in one go, in order.
  await page.addInitScript(() => {
    const held: (() => void)[] = [], w = window as unknown as { __seen?: () => void }; let hold = true;
    w.__seen = () => { hold = false; for (const tell of held.splice(0)) tell(); };
    window.IntersectionObserver = class extends IntersectionObserver {
      constructor(callback: IntersectionObserverCallback, options?: IntersectionObserverInit) {
        let entries: IntersectionObserverEntry[] = [];
        super((seen, observer) => {
          if (!hold) { callback(seen, observer); return; }
          if (!entries.length) held.push(() => { callback(entries, observer); entries = []; });
          entries.push(...seen);
        }, options);
      }
    };
  });
  const { asked } = record(page.context()), first = lessonsOf('databases')[0], other = lessonsOf(islands.find(i => i.id !== 'databases')!.id)[1];
  await page.goto('/curriculum');
  await expect(page.getByRole('button', { name: '全部展開' }).first()).toBeEnabled();
  const frames = () => page.evaluate(() => new Promise<void>(done => requestAnimationFrame(() => requestAnimationFrame(() => setTimeout(done, 50)))));
  await frames();
  await openLists(page, 'databases');
  await expect(link(page, 'databases', 0)).toBeInViewport();
  await frames();
  await page.evaluate(() => (window as unknown as { __seen: () => void }).__seen());
  await expect.poll(() => asked(`/curriculum/${first.slug}`), { message: '畫面上的課已經先取' }).toBe(true);
  expect(asked(`/curriculum/${other.slug}`), '別座島收合著的課不先取').toBe(false);
});

test('按卡片只多一筆瀏覽紀錄，同一張再按不再增加；上一頁、下一頁、焦點與 :target 都照瀏覽器原本的', async ({ page, browserName }) => {
  await page.goto('/curriculum');
  await expect(page.getByRole('button', { name: '全部展開' }).first()).toBeEnabled();
  const card = page.locator('article[aria-labelledby="card-databases"]').getByRole('link', { name: '查看課程' });
  const entries = () => page.evaluate(() => history.length), target = () => page.evaluate(() => document.querySelector(':target')?.id);
  const before = await entries();
  await card.focus(); await page.keyboard.press('Enter');
  await expect(page).toHaveURL('/curriculum#island-databases');
  await atTop(page, 'databases');
  expect(await entries()).toBe(before + 1);
  expect(await target()).toBe('island-databases');
  // The next Tab goes on from the list, not from the card. Safari does not stop at links unless it is told to.
  if (browserName !== 'webkit') {
    await page.keyboard.press('Tab');
    expect(await page.evaluate(() => document.activeElement!.closest('details')?.dataset.list)).toBe('databases');
  }
  await card.click();
  await atTop(page, 'databases');
  expect(await entries()).toBe(before + 1);
  await link(page, 'databases', 3).click();
  await expect(page).toHaveURL(`/curriculum/${lessonsOf('databases')[3].slug}`);
  await page.goBack();
  await expect(page).toHaveURL('/curriculum#island-databases');
  await expect(link(page, 'databases', 3)).toBeVisible();
  await page.goBack();
  await expect(page).toHaveURL('/curriculum');
  await expect(page.getByRole('heading', { level: 1 })).toContainText('座島');
  await page.goForward();
  await expect(page).toHaveURL('/curriculum#island-databases');
  await expect(link(page, 'databases', 3)).toBeVisible();
  await page.goForward();
  await expect(page).toHaveURL(`/curriculum/${lessonsOf('databases')[3].slug}`);
  await expect(page.getByRole('heading', { level: 1 })).not.toContainText('座島');
});

test('帶著 Ctrl／⌘、Shift 或用中鍵按卡片：這一頁不動；直接改網址的 #，從課程按上一頁也回得來', async ({ page, isMobile, browserName }) => {
  await page.goto('/curriculum');
  await expect(page.getByRole('button', { name: '全部展開' }).first()).toBeEnabled();
  const card = page.locator('article[aria-labelledby="card-databases"]').getByRole('link', { name: '查看課程' });
  const before = await page.evaluate(() => history.length);
  if (!isMobile) for (const how of [{ modifiers: ['ControlOrMeta'] }, { modifiers: ['Shift'] }, { button: 'middle' }] satisfies Parameters<typeof card.click>[0][]) {
    // Playwright's WebKit follows a link pressed with the middle button in the same tab, on a page without scripts too.
    if (browserName === 'webkit' && 'button' in how) continue;
    await card.click(how);
    await expect(page).toHaveURL('/curriculum');
    expect(await page.evaluate(() => history.length)).toBe(before);
    expect(await opened(page)).toEqual([]);
  }
  await page.evaluate(() => { location.hash = '#island-databases'; });
  await atTop(page, 'databases');
  expect(await opened(page)).toEqual(['databases']);
  await expect.poll(() => page.evaluate(() => !!history.state)).toBe(true);
  await link(page, 'databases', 3).click();
  await expect(page).toHaveURL(`/curriculum/${lessonsOf('databases')[3].slug}`);
  await page.goBack();
  await expect(page).toHaveURL('/curriculum#island-databases');
  await expect(link(page, 'databases', 3)).toBeVisible();
});

test('級別的錨點展開它所在的島；同一頁換錨點，再按上一頁與下一頁，都看得到對應的清單', async ({ page }) => {
  const level = `#island-networks-${lessonsOf('networks')[0].difficulty.toLowerCase()}`;
  await page.goto(`/curriculum${level}`);
  expect(await opened(page)).toEqual(['networks']);
  await expect(page.locator(level)).toBeInViewport();
  await page.evaluate(() => { location.hash = '#island-ui-design'; });
  await expect(link(page, 'ui-design')).toBeVisible();
  await atTop(page, 'ui-design');
  await page.goBack();
  await expect(page.locator(level)).toBeInViewport();
  await page.goForward();
  await atTop(page, 'ui-design');
});

// AG-1 opened the last island that was all outlines; its closed outline is checked in tests/outline-island-dom.test.tsx.
test('沒有規劃中的島：全部展開會打開每一座島的清單', async ({ page }) => {
  await page.goto('/curriculum');
  await expect(page.locator('article[id^="island-"] details')).toHaveCount(0);
  await page.getByRole('button', { name: '全部展開' }).first().click();
  await expect(page.locator('main details[data-list][open]')).toHaveCount(islands.length);
});

test('列印時每座島的課名都印得出來', async ({ page }) => {
  await page.goto('/curriculum');
  await page.emulateMedia({ media: 'print' });
  for (const island of islands) await expect(link(page, island.id), island.id).toBeVisible();
});

test.describe('沒有 JavaScript', () => {
  test.use({ javaScriptEnabled: false });
  test('清單仍能展開，課程連結可用', async ({ page }) => {
    await page.goto('/curriculum');
    await expect(link(page, 'foundations')).toBeHidden();
    await summary(page, 'foundations').click();
    await expect(link(page, 'foundations')).toBeVisible();
  });
});
