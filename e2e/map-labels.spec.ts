import { expect, type Page } from '@playwright/test';
import { ON, phone, test } from './world-helpers';
import { tabKey } from './browser-input';
import { LABEL_OF, landByName, untilStill } from './home-places';

/*
 * The island labels of the hex maps (2026-12-14). A label is drawn beside the coast: the map puts it on a point near
 * the shore and CSS moves it outward by its own size. The box it was moved out of stays behind, transparent, over the
 * island's land. It must not take the mouse or a finger: the land there lights and opens its island like the rest,
 * while the label itself still answers the mouse, touch and the keyboard. `sea`: labels whose box lies on open sea.
 */
const MAPS: { path: string; islands: number; sea?: string[] }[] = [
  { path: '/', islands: 10 }, { path: '/islands/candidate', islands: 3 }, { path: '/islands/hex/scale/37', islands: 3 },
  { path: '/world/cs', islands: 8 }, { path: '/world/ai', islands: 7 }, { path: '/world/sys', islands: 6, sea: ['聚焦網路與伺服器島'] },
];
/** The home map's ten places (World Redesign P1), in the order of the Tab key. While one is open the map names no other. */
const HOME = Object.values(LABEL_OF).map(name => `聚焦${name}`);
const idOf = (name: string) => Object.keys(LABEL_OF).find(id => `聚焦${LABEL_OF[id]}` === name);
const labels = (page: Page) => page.locator('button[aria-label^="聚焦"][data-side]');
async function load(page: Page, { path, islands }: Pick<(typeof MAPS)[number], 'path' | 'islands'>) {
  await page.goto(path);
  await expect(labels(page)).toHaveCount(islands, { timeout: 30_000 });
  // Its buildings have loaded, where an island has any (a planned landscape has none).
  await expect(page.locator('button[data-model-source="loading"]')).toHaveCount(0, { timeout: 30_000 });
  await settled(page);
}
/** The view is settled when no label moves while the map is drawn a few times more. */
const settled = (page: Page) => untilStill(page, () => uncovered(page));
/** For each label, the point of the box it was moved out of that lies deepest in its island: the box's inner edge. */
const uncovered = (page: Page) => labels(page).evaluateAll(all => all.map(button => {
  const now = button.getBoundingClientRect(), own = new DOMMatrix(getComputedStyle(button).transform);
  const inset = Math.min(8, now.width / 6), along = (size: number, moved: number) => moved && Math.sign(moved) * (size / 2 - inset);
  return { name: button.getAttribute('aria-label')!, x: now.x + now.width / 2 - own.e - along(now.width, own.e), y: now.y + now.height / 2 - own.f - along(now.height, own.f) };
}));
const middle = (page: Page, name: string) => labels(page).and(page.locator(`[aria-label="${name}"]`)).evaluate(button => { const r = button.getBoundingClientRect(); return { x: r.x + r.width / 2, y: r.y + r.height / 2 }; });
/** The labels there are, whatever their order in the page. */
const names = (page: Page) => labels(page).evaluateAll(all => all.map(b => b.getAttribute('aria-label')!).sort());
const pointerState = (page: Page) => page.evaluate(async () => {
  await new Promise(resolve => requestAnimationFrame(resolve));
  return {
    lit: [...document.querySelectorAll('button[data-hovered="true"]')].map(b => b.getAttribute('aria-label')),
    clickable: getComputedStyle(document.querySelector('canvas')!).cursor === 'pointer',
  };
});

// Not the home map: its names hang below the coast, so what they were moved out of is shore or sea. There the land itself is
// checked, tile by tile, in home-databases.spec.ts, and below that no name's old box takes the pointer.
for (const map of MAPS.slice(1)) {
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

test('首頁：名牌原來的位置不攔截滑鼠與觸控，按下去是地圖', async ({ page }) => {
  await load(page, MAPS[0]);
  // On a phone a name takes a finger in a square of 44 px around its middle, which may reach that far (island-status.module.css).
  const taken = await page.evaluate(({ points, reach }) => points.filter(p => {
    const name = document.elementFromPoint(p.x, p.y)?.closest('button[aria-label^="聚焦"]'), r = name?.getBoundingClientRect();
    return r && name!.getAttribute('aria-label') === p.name && Math.max(Math.abs(p.x - r.x - r.width / 2), Math.abs(p.y - r.y - r.height / 2)) > reach;
  }).map(p => p.name), { points: await uncovered(page), reach: phone() ? 22 : 0 });
  expect(taken).toEqual([]);
});

// One test for each island, and one for each distance below: every redraw is slow on a runner without a graphics card.
for (const name of HOME) test(`首頁：點${name.slice(2)}的名牌、點名牌旁邊的陸地，都選取那座島，不會選到別座`, async ({ page }) => {
  await load(page, MAPS[0]);
  expect((await uncovered(page)).map(point => point.name)).toEqual(HOME);
  for (const where of ['名牌', '旁邊的陸地']) {
    // Looked up each time: on a phone the page has scrolled a little after an island was open.
    const { x, y } = where === '名牌' ? await middle(page, name) : await landByName(page, name.slice(2));
    if (phone()) await page.touchscreen.tap(x, y); else await page.mouse.click(x, y);
    // Its own island and no other: the address names it, and the map names no island meanwhile.
    await expect.poll(() => new URL(page.url()).searchParams.get('island'), `${where} (${Math.round(x)}, ${Math.round(y)})`).toBe(idOf(name));
    await expect(labels(page)).toHaveCount(0);
    await page.getByRole('button', { name: '返回全景' }).click();
    await expect(labels(page)).toHaveCount(10);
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
  for (const name of HOME) { if (name !== HOME[0]) await page.keyboard.press(tabKey(page)); expect(await focused()).toEqual([name, true]); }
  await page.keyboard.press('Enter');
  await expect(labels(page)).toHaveCount(0);
  await page.getByRole('button', { name: '返回全景' }).click();
  await expect(labels(page)).toHaveCount(10);
  const last = labels(page).nth(9);
  if (phone()) await last.tap(); else await last.click();
  await expect(page).toHaveURL(/island=region-sys$/);
});

/** Fingers on the screen, through the browser's own touch handling: `down` and `move` give where each one is, `up` lifts the rest. */
async function fingers(page: Page) {
  const cdp = await page.context().newCDPSession(page);
  const send = (type: 'touchStart' | 'touchMove' | 'touchEnd') => (...at: { x: number; y: number }[]) => cdp.send('Input.dispatchTouchEvent', { type, touchPoints: at.map((point, id) => ({ ...point, id })) });
  return { down: send('touchStart'), move: send('touchMove'), up: send('touchEnd') };
}
/** Nothing was chosen: every label is still there, and the address names no island. */
async function nothingChosen(page: Page, what: string) {
  await settled(page);
  expect(await names(page), what).toEqual([...HOME].sort());
  expect(new URL(page.url()).search, what).toBe('');
}
const places = async (page: Page) => JSON.stringify(await uncovered(page));

for (const far of [8, 12, 40]) test(`首頁：從名牌橫向拖 ${far} px（超過 6 px）是轉動地圖，不會選取；之後點名牌仍會選取`, async ({ page }) => {
  await load(page, MAPS[0]);
  const { x, y } = await middle(page, HOME[0]), before = await places(page), steps = [.25, .5, .75, 1].map(part => ({ x: x + far * part, y }));
  if (phone()) { const touch = await fingers(page); await touch.down({ x, y }); for (const at of steps) await touch.move(at); await touch.up(); }
  else { await page.mouse.move(x, y); await page.mouse.down(); for (const at of steps) await page.mouse.move(at.x, at.y); await page.mouse.up(); }
  await nothingChosen(page, `拖 ${far} px`);
  expect(await places(page), `拖 ${far} px 會轉動地圖`).not.toBe(before);
  const now = await middle(page, HOME[0]);
  if (phone()) await page.touchscreen.tap(now.x, now.y); else await page.mouse.click(now.x, now.y);
  await expect(page).toHaveURL(/island=foundations$/);
});

test('首頁：按在名牌旁邊 6 px，瀏覽器把點擊移到名牌上，仍然會選取', async ({ page }) => {
  test.skip(!phone(), '只有觸控會移動點擊的位置');
  await load(page, MAPS[0]);
  // Chromium moves the press for some of the names only (it weighs what else is under the finger): 資料結構島 is one of them.
  const box = (await labels(page).nth(1).boundingBox())!;
  await page.touchscreen.tap(box.x + box.width + 6, box.y + box.height / 2);
  await expect(page).toHaveURL(/island=structures$/);
});

// Finger A rests on the label or beside it while finger B moves away; then B is lifted first, A first, or both at once.
for (const start of ['名牌', '名牌旁邊的陸地']) test(`首頁：一指在${start}上，雙指縮放後放開不會選取；之後點名牌仍會選取`, async ({ page }) => {
  test.skip(!phone(), '觸控操作');
  await load(page, MAPS[0]);
  const touch = await fingers(page);
  for (const lift of ['另一指先放開', '這一指先放開', '同時放開']) {
    const before = await places(page);
    const a = start === '名牌' ? await middle(page, HOME[0]) : await landByName(page, HOME[0].slice(2)), b = (moved: number) => ({ x: a.x + 90 + moved, y: a.y });
    await touch.down(a); await touch.down(a, b(0));
    for (const moved of [10, 20, 30, 40]) await touch.move(a, b(moved));
    if (lift === '另一指先放開') await touch.up(a); else if (lift === '這一指先放開') await touch.up(b(40));
    await touch.up();
    await nothingChosen(page, lift);
    expect(await places(page), `${lift}：會縮放地圖`).not.toBe(before);
    await page.getByRole('button', { name: '返回全景' }).click();
    await settled(page);
  }
  const { x, y } = await middle(page, HOME[0]);
  await page.touchscreen.tap(x, y);
  await expect(page).toHaveURL(/island=foundations$/);
});

// P1-53 (2026-12-21): the names keep their size when the map is drawn smaller, so at these widths some were cut by its edge.
for (const [width, height] of [[744, 1133], [820, 1180], [1024, 768], [1133, 744], [1440, 900]]) test(`首頁 ${width} × ${height}：每座島的名牌都完整留在地圖裡`, async ({ page }) => {
  test.skip(phone(), '平板與桌機的寬度，同一份版面量一次');
  await page.setViewportSize({ width, height });
  await load(page, MAPS[0]);
  const cut = await page.evaluate(() => { const map = document.querySelector('canvas')!.getBoundingClientRect(); return [...document.querySelectorAll('button[aria-label^="聚焦"][data-side]')].map(e => { const r = e.getBoundingClientRect(); return { name: e.getAttribute('aria-label')!, room: Math.round(Math.min(r.left - map.left, map.right - r.right)) }; }).filter(l => l.room < 0); });
  expect(cut).toEqual([]);
});
