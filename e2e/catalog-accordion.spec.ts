import { expect, test, type Page } from '@playwright/test';
import { curriculum } from '../src/content/curriculum';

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
  await page.addInitScript(() => {
    const w = window as unknown as { __shift: number }; w.__shift = 0;
    new PerformanceObserver(list => { for (const e of list.getEntries() as (PerformanceEntry & { value: number; hadRecentInput: boolean })[]) if (!e.hadRecentInput) w.__shift += e.value; }).observe({ type: 'layout-shift', buffered: true });
  });
  for (const island of islands) {
    await page.goto('about:blank');
    await page.goto(`/curriculum#island-${island.id}`);
    await atTop(page, island.id);
    expect(await opened(page)).toEqual([island.id]);
    await expect(page.getByRole('button', { name: '全部展開' }).first()).toBeEnabled();
    expect(await page.evaluate(() => (window as unknown as { __shift: number }).__shift), island.id).toBeLessThan(0.1);
  }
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

test('規劃中的島維持原本的大綱，全部展開不會動到它', async ({ page }) => {
  await page.goto('/curriculum');
  const outline = page.locator('article[id^="island-"] details');
  const count = await outline.count();
  await page.getByRole('button', { name: '全部展開' }).first().click();
  await expect(page.locator('main details[data-list][open]')).toHaveCount(islands.length);
  for (let i = 0; i < count; i++) await expect(outline.nth(i)).not.toHaveAttribute('open');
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
