import { expect, type Page } from '@playwright/test';
import { ON, phone, test } from './world-helpers';

/*
 * The island labels of the hex maps (2026-12-14). A label is drawn beside the coast: the map puts it on a point near
 * the shore and CSS moves it outward by its own size. The box it was moved out of stays behind, transparent, over the
 * island's land. It must not take the mouse or a finger: the land there lights and opens its island like the rest,
 * while the label itself still answers the mouse, touch and the keyboard. `sea`: labels whose box lies on open sea.
 */
const MAPS: { path: string; islands: number; sea?: string[] }[] = [
  { path: '/', islands: 5 }, { path: '/islands/candidate', islands: 3 }, { path: '/islands/hex/scale/37', islands: 3 },
  { path: '/world/cs', islands: 8 }, { path: '/world/ai', islands: 7 }, { path: '/world/sys', islands: 6, sea: ['聚焦網路與伺服器島'] },
];
const HOME = ['基礎程式島', '資料結構島', '演算法島', '互動實驗島', '資料庫應用島'].map(name => `聚焦${name}`);
const labels = (page: Page) => page.locator('button[aria-label^="聚焦"][data-side]');
async function load(page: Page, { path, islands }: Pick<(typeof MAPS)[number], 'path' | 'islands'>) {
  await page.goto(path);
  await expect(labels(page)).toHaveCount(islands, { timeout: 30_000 });
  // Its buildings have loaded, where an island has any (a planned landscape has none).
  await expect(page.locator('button[data-model-source="loading"]')).toHaveCount(0, { timeout: 30_000 });
  await settled(page);
}
/** The view is settled when no label has moved between two looks. */
async function settled(page: Page) {
  let seen = '';
  await expect.poll(async () => { const before = seen; seen = JSON.stringify(await uncovered(page)); return seen === before; }, { message: '名牌停在定位', intervals: [100] }).toBe(true);
}
/** For each label, the point of the box it was moved out of that lies deepest in its island: the box's inner edge. */
const uncovered = (page: Page) => labels(page).evaluateAll(all => all.map(button => {
  const now = button.getBoundingClientRect(), own = new DOMMatrix(getComputedStyle(button).transform);
  const inset = Math.min(8, now.width / 6), along = (size: number, moved: number) => moved && Math.sign(moved) * (size / 2 - inset);
  return { name: button.getAttribute('aria-label')!, x: now.x + now.width / 2 - own.e - along(now.width, own.e), y: now.y + now.height / 2 - own.f - along(now.height, own.f) };
}));
/** The labels there are, whatever their order in the page. */
const names = (page: Page) => labels(page).evaluateAll(all => all.map(b => b.getAttribute('aria-label')!).sort());
const pointerState = (page: Page) => page.evaluate(async () => {
  await new Promise(resolve => requestAnimationFrame(resolve));
  return {
    lit: [...document.querySelectorAll('button[data-hovered="true"]')].map(b => b.getAttribute('aria-label')),
    clickable: getComputedStyle(document.querySelector('canvas')!).cursor === 'pointer',
  };
});

for (const map of MAPS) {
  test(`${map.path}：名牌旁邊的陸地，滑鼠移上去會點亮自己的島`, async ({ page }) => {
    test.skip(phone(), '觸控沒有 hover');
    test.skip(map.path.startsWith('/world') && !ON, 'built without LOGIC_ISLAND_REGIONAL_WORLD=1');
    await load(page, map);
    for (const { name, x, y } of await uncovered(page)) {
      await page.mouse.move(x, y);
      await expect.poll(() => pointerState(page), `${name} (${Math.round(x)}, ${Math.round(y)})`).toEqual(map.sea?.includes(name) ? { lit: [], clickable: false } : { lit: [name], clickable: true });
    }
  });
}

test('首頁：點名牌旁邊的陸地會選取那座島', async ({ page }) => {
  await load(page, MAPS[0]);
  expect((await uncovered(page)).map(point => point.name)).toEqual(HOME);
  for (const name of HOME) {
    // Looked up each time: on a phone the page has scrolled a little after an island was open.
    const { x, y } = (await uncovered(page)).find(point => point.name === name)!;
    if (phone()) await page.touchscreen.tap(x, y); else await page.mouse.click(x, y);
    // The chosen island's own label gives way; the other four stay.
    await expect.poll(() => names(page), `${name} (${Math.round(x)}, ${Math.round(y)})`).toEqual(HOME.filter(other => other !== name).sort());
    await page.getByRole('button', { name: '返回全景' }).click();
    await expect(labels(page)).toHaveCount(5);
    await settled(page);
  }
});

test('首頁：名牌本身照常接收滑鼠與觸控，Tab 依序聚焦，Enter 選取', async ({ page }) => {
  await load(page, MAPS[0]);
  // All over the label, its edges included, the label is what is under the pointer.
  expect(await labels(page).evaluateAll(all => all.map(b => {
    const r = b.getBoundingClientRect(), at = (x: number, y: number) => b.contains(document.elementFromPoint(x, y)), cx = r.x + r.width / 2, cy = r.y + r.height / 2;
    return [at(cx, cy), at(r.left + 2, cy), at(r.right - 2, cy), at(cx, r.top + 2), at(cx, r.bottom - 2)];
  }))).toEqual(HOME.map(() => [true, true, true, true, true]));
  const focused = () => page.evaluate(() => { const e = document.activeElement!; return [e.getAttribute('aria-label'), e.matches(':focus-visible') && getComputedStyle(e).outlineStyle !== 'none']; });
  await labels(page).first().focus();
  for (const name of HOME) { if (name !== HOME[0]) await page.keyboard.press('Tab'); expect(await focused()).toEqual([name, true]); }
  await page.keyboard.press('Enter');
  await expect(labels(page)).toHaveCount(4);
  await page.getByRole('button', { name: '返回全景' }).click();
  await expect(labels(page)).toHaveCount(5);
  const last = labels(page).nth(4);
  if (phone()) await last.tap(); else await last.click();
  await expect(page).toHaveURL(/island=databases$/);
});

test('首頁：手指從名牌橫向拖 12 px 是轉動地圖，不會選取；放開在名牌旁邊的短按仍然會', async ({ page }) => {
  test.skip(!phone(), '觸控操作（滑鼠的短距離拖曳在 candidate-integration.spec.ts）');
  await load(page, MAPS[0]);
  const box = (await labels(page).first().boundingBox())!, x = box.x + box.width / 2, y = box.y + box.height / 2;
  const before = JSON.stringify(await uncovered(page));
  const cdp = await page.context().newCDPSession(page);
  const touch = (type: 'touchStart' | 'touchMove' | 'touchEnd', at?: number) => cdp.send('Input.dispatchTouchEvent', { type, touchPoints: at === undefined ? [] : [{ x: at, y }] });
  await touch('touchStart', x);
  for (const moved of [4, 8, 12]) await touch('touchMove', x + moved);
  await touch('touchEnd');
  await settled(page);
  await expect(labels(page)).toHaveCount(5);
  expect(JSON.stringify(await uncovered(page))).not.toBe(before);
  // A tap beside the pin, not on it: the browser hands it to the pin, 8 px away, and that is a tap and not a drag.
  const now = (await labels(page).first().boundingBox())!;
  await page.touchscreen.tap(now.x + now.width + 6, now.y + now.height / 2);
  await expect(page).toHaveURL(/island=foundations$/);
});
