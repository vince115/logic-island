import { expect, test, type Locator, type Page } from '@playwright/test';
import { lessons } from '@/content/curriculum';
import { DIFFICULTY_LABELS } from '@/content/curriculum/registry';
import { islandsInRegion, orderedRegions, subjectIslands } from '@/content/world';

/*
 * V1.0.1: the sidebar follows the page. Beside a lesson or an island it lists that island alone, beside a region that region's
 * islands, beside the whole curriculum everything. Every island is walked as a learner does it, by its links. The data of all 520
 * lessons is in tests/contextual-sidebar.test.tsx. The suite runs this in Chromium at both sizes. How a page learns of its address
 * differs between engines, so a change of use-hash.ts is to be run in WebKit and Firefox too (docs/handoff/TESTING_STATUS.md, V1.0.1).
 */
type Lesson = (typeof lessons)[number];
const at = (l: Lesson) => `/curriculum/${l.slug}`, lessonsOf = (id: string) => lessons.filter(l => l.islandId === id);
const side = (page: Page) => page.locator('#site-sidebar'), list = (page: Page) => side(page).locator('nav[aria-label$="目錄"]');
const menu = (page: Page) => page.getByRole('button', { name: '選單', exact: true });
/**
 * Below 1024px the sidebar is a drawer, and it closes with the page it was opened on. On Back the address changes before the page
 * does: `arrived` is something the new page alone has, so that the old page's drawer is never taken for the new one's.
 */
async function open(page: Page, arrived: Locator) { await expect(arrived).toBeAttached(); if (await menu(page).isVisible() && !await side(page).isVisible()) { await menu(page).click(); await expect(side(page)).toHaveAttribute('role', 'dialog'); } }
const title = (page: Page, name: string) => page.locator('main h1').filter({ hasText: name }), courses = (page: Page) => page.locator('main details[data-list]').first();
/** The rows of the list, as they are read: the groups by their names, the links by their addresses. */
const rows = (nav: Locator) => nav.evaluate(el => ({ groups: [...el.querySelectorAll('button')].map(b => (b as HTMLElement).dataset.kind), links: [...el.querySelectorAll('a')].map(a => a.getAttribute('href')!) }));

async function expectIsland(page: Page, id: string, current?: Lesson) {
  const island = subjectIslands.find(i => i.id === id)!, region = orderedRegions.find(r => r.id === island.regionId)!, own = lessonsOf(id), levels = new Set(own.map(l => l.difficulty)).size;
  await open(page, current ? title(page, current.title) : courses(page)); const box = side(page);
  await expect(box.getByRole('navigation', { name: `${island.name}目錄`, exact: true })).toBeVisible();
  await expect(box.locator('strong')).toHaveText(island.name); await expect(box.getByText(`島嶼 · ${region.name}`)).toBeVisible(); await expect(box.getByText(new RegExp(`^已完成 \\d+／${own.length} 堂$`))).toBeVisible();
  const cover = box.locator('img'); await expect(cover).toHaveAttribute('src', `/images/islands/${id}.webp`); await expect.poll(() => cover.evaluate((img: HTMLImageElement) => img.naturalWidth)).toBe(960);
  await expect(box.getByRole('navigation', { name: '上一層' }).getByRole('link')).toHaveAttribute('href', `/regions/${region.id}`);
  await expect(box.getByRole('navigation', { name: '學習區域' }).getByRole('link')).toHaveText(['Logic Island 世界地圖', '五大群島 · 完整課綱']);
  const { groups, links } = await rows(list(page)); expect(groups).toEqual(Array(levels).fill('level')); expect(links.filter(h => !own.some(l => at(l) === h)), '別的島的課').toEqual([]);
  if (current) {
    await expect(list(page).locator('[aria-current="page"]')).toHaveAttribute('href', at(current)); await expect(list(page).locator('[aria-current="page"]')).toBeInViewport();
    await expect(list(page).getByRole('button', { name: new RegExp(`^${DIFFICULTY_LABELS[current.difficulty]}`) })).toHaveAttribute('aria-expanded', 'true');
  } else { expect([...links].sort()).toEqual(own.map(at).sort()); await expect(list(page).locator('[aria-current="page"]')).toHaveCount(0); }
}
async function expectRegion(page: Page, id: string) {
  const region = orderedRegions.find(r => r.id === id)!; await open(page, title(page, region.name));
  await expect(side(page).getByRole('navigation', { name: `${region.name}目錄`, exact: true })).toBeVisible(); await expect(side(page).locator('strong')).toHaveText(region.name);
  expect((await rows(list(page))).links.sort()).toEqual([`/regions/${id}`, ...islandsInRegion(region.id).map(i => `/curriculum#island-${i.id}`)].sort());
}
async function expectWhole(page: Page) { await open(page, courses(page)); await expect(side(page).getByRole('navigation', { name: '學習群島目錄' })).toBeVisible(); await expect(list(page).locator('button[data-kind="region"]')).toHaveCount(orderedRegions.length); }
const url = (page: Page) => { const u = new URL(page.url()); return u.pathname + u.hash; };

test.describe('每座島：課程 → 群島 → 島嶼入口 → 課程，側欄每一步只有自己的內容', () => {
  for (const island of subjectIslands) test(`${island.code} ${island.name}`, async ({ page }) => {
    const own = lessonsOf(island.id), last = own.at(-1)!, first = own[0], errors: string[] = []; page.on('pageerror', e => errors.push(e.message));
    await page.goto(at(last)); await expectIsland(page, island.id, last);
    await side(page).getByRole('navigation', { name: '上一層' }).getByRole('link').click(); await expect(page).toHaveURL(`/regions/${island.regionId}`); await expectRegion(page, island.regionId!);
    await list(page).locator(`a[href="/curriculum#island-${island.id}"]`).click(); await expect(page).toHaveURL(`/curriculum#island-${island.id}`); await expectIsland(page, island.id);
    await list(page).locator(`a[href="${at(first)}"]`).click(); await expect(page).toHaveURL(at(first)); await expect(page.getByRole('heading', { level: 1 })).toHaveText(first.title); await expectIsland(page, island.id, first);
    expect(errors).toEqual([]);
  });
});

const [A, B] = ['ux-research', 'networks'].map(id => ({ id, own: lessonsOf(id) }));
test('直接開啟、重新整理：島嶼入口與課程頁都是自己的島', async ({ page }) => {
  await page.goto(`/curriculum#island-${A.id}`); await expectIsland(page, A.id); await page.reload(); await expectIsland(page, A.id);
  await page.goto(at(B.own[3])); await expectIsland(page, B.id, B.own[3]); await page.reload(); await expectIsland(page, B.id, B.own[3]);
});

for (const native of [true, false]) test(`上一頁、下一頁：側欄跟著網址走，不留下別的島${native ? '' : '（沒有 Navigation API 的瀏覽器）'}`, async ({ page }) => {
  // Safari before 26.2 and Firefox before 147 do not have it.
  if (!native) await page.addInitScript(() => Object.defineProperty(window, 'navigation', { value: undefined }));
  await page.goto('/curriculum'); await expectWhole(page); if (await menu(page).isVisible()) await page.keyboard.press('Escape');
  // On the page itself: the card of an island and its list are the page's own links to #island-….
  await page.evaluate(id => { const a = document.createElement('a'); a.href = `/curriculum#island-${id}`; a.textContent = 'x'; document.querySelector('main')!.prepend(a); a.click(); }, A.id);
  await expect(page).toHaveURL(`/curriculum#island-${A.id}`); await expectIsland(page, A.id);
  await list(page).locator(`a[href="${at(A.own[1])}"]`).click(); await expect(page).toHaveURL(at(A.own[1])); await expectIsland(page, A.id, A.own[1]);
  await side(page).getByRole('link', { name: '五大群島 · 完整課綱' }).click(); await expect(page).toHaveURL('/curriculum'); await expectWhole(page);
  await page.goto(at(B.own[0])); await expectIsland(page, B.id, B.own[0]);
  await page.goBack(); await expect.poll(() => url(page)).toBe('/curriculum'); await expectWhole(page);
  await page.goBack(); await expect(page).toHaveURL(at(A.own[1])); await expectIsland(page, A.id, A.own[1]);
  await page.goBack(); await expect.poll(() => url(page)).toBe(`/curriculum#island-${A.id}`); await expectIsland(page, A.id);
  await page.goBack(); await expect.poll(() => url(page)).toBe('/curriculum'); await expectWhole(page);
  await page.goForward(); await expect.poll(() => url(page)).toBe(`/curriculum#island-${A.id}`); await expectIsland(page, A.id);
  await page.goForward(); await expect(page).toHaveURL(at(A.own[1])); await expectIsland(page, A.id, A.own[1]);
});

test('上一課、下一課跨越難度時，新的一課所在的難度自動展開', async ({ page }) => {
  const i = A.own.findIndex((l, n) => n > 0 && l.difficulty !== A.own[n - 1].difficulty), [before, after] = [A.own[i - 1], A.own[i]];
  await page.goto(at(before)); await expectIsland(page, A.id, before); if (await side(page).getAttribute('role') === 'dialog') await page.keyboard.press('Escape');
  await page.locator(`main a[href="${at(after)}"]`).last().click(); await expect(page).toHaveURL(at(after)); await expectIsland(page, A.id, after);
});

test('鍵盤：順序是島嶼、返回群島、課程、世界地圖與完整課綱；難度用鍵盤開合', async ({ page, browserName }) => {
  await page.goto(at(A.own[0])); await expectIsland(page, A.id, A.own[0]);
  const order = await side(page).evaluate(el => [...el.querySelectorAll<HTMLElement>('a[href], button')].filter(e => e.tabIndex >= 0 && e.offsetParent).map(e => e.closest('nav')?.getAttribute('aria-label') ?? e.textContent!.trim()).filter((x, i, all) => x && x !== all[i - 1]));
  expect(order).toEqual(['返回 3D 世界', '上一層', 'UX 研究島目錄', '學習區域']);
  const closed = list(page).getByRole('button', { expanded: false }).first(), id = await closed.getAttribute('aria-controls'); const level = list(page).locator(`button[aria-controls="${id}"]`);
  await level.focus(); await page.keyboard.press('Enter'); await expect(level).toHaveAttribute('aria-expanded', 'true'); await expect(level).toBeFocused();
  // Safari goes to links with Option and Tab, unless its settings say otherwise.
  await page.keyboard.press(browserName === 'webkit' ? 'Alt+Tab' : 'Tab'); await expect(page.locator(`#${id} a`).first()).toBeFocused();
  await level.focus(); await page.keyboard.press('Space'); await expect(level).toHaveAttribute('aria-expanded', 'false'); await expect(page.locator(`#${id}`)).toHaveCount(0);
});

test('平板的抽屜與收合後的圖示列：同一座島，都有回到群島、世界與完整課綱的路', async ({ page }, info) => {
  test.skip(info.project.name.startsWith('mobile'), '自己設定視窗大小，一種裝置就夠');
  await page.setViewportSize({ width: 820, height: 1180 }); await page.goto(at(A.own[0])); await expect(page.getByText(`UX 研究島 · ${A.own[0].lessonId}`, { exact: true }).filter({ visible: true }).first()).toBeVisible();
  await expectIsland(page, A.id, A.own[0]); await page.keyboard.press('Escape'); await expect(menu(page)).toBeFocused();
  await page.setViewportSize({ width: 1100, height: 900 }); await expect(list(page)).toBeHidden();
  const icons = side(page).getByRole('link').filter({ visible: true }); await expect(icons).toHaveCount(4);
  expect(await icons.evaluateAll(all => all.map(a => [a.getAttribute('aria-label'), a.getAttribute('href')]))).toEqual([['Logic Island 世界地圖', '/'], ['返回 3D：Logic Island 世界', '/'], ['返回數位設計群島', '/regions/design'], ['完整課綱', '/curriculum']]);
  await side(page).getByRole('button', { name: '展開側欄' }).click(); await expectIsland(page, A.id, A.own[0]);
});
