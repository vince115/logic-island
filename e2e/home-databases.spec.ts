import { test as base, expect, type Page } from '@playwright/test';
import { Vector3 } from 'three';
import { UNITS } from '../src/content/curriculum/units';
import { getLessonById } from '../src/content/curriculum';
import { HEX_EDGES, hexDistance, hexKey, hexNeighbor, hexSpiral, hexCorner, hexToWorld, type Axial } from '../src/lib/islands/hex';
import { VIEW, CAPTION_ASIDE, captionBelow } from '../src/lib/islands/hex-framing';
import { LAND_TOP, WATER_LEVEL, tileHeight } from '../src/lib/islands/hex-world';
import { homeMap } from '../src/lib/islands/home-map';
import { chooseIsland, withoutWebGL } from './fallbacks';

/*
 * Phase F.2 (2026-11-02): 資料庫應用島 on the home map, the fifth island, next to the four that were there. Visible,
 * reachable by mouse, keyboard and touch, its subjects panel lists the six units and DB01–DB20 with the written lessons
 * (content) kept apart from this learner's progress, and the list fallback without WebGL names it too.
 */
const test = base.extend<{ consoleGuard: void }>({
  consoleGuard: [async ({ page }, use) => {
    const errors: string[] = [];
    page.on('console', message => { if (message.type() === 'error') errors.push(message.text()); });
    page.on('pageerror', error => errors.push(error.message));
    await use();
    expect(errors, 'Console 與未捕捉錯誤').toEqual([]);
  }, { auto: true }],
});
const phone = () => test.info().project.name.startsWith('mobile');
const ISLANDS = ['基礎程式島', '資料結構島', '演算法島', '互動實驗島', '資料庫應用島'];
const label = (page: Page, name: string) => page.getByRole('button', { name: `聚焦${name}`, exact: true });
const panel = (page: Page) => page.getByRole('complementary', { name: '資料庫應用島科目清單' });
const lessons = UNITS.databases.flatMap(u => u.lessonIds.map(id => getLessonById(id)!));
const noOverflow = (page: Page) => page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth);

async function load(page: Page) {
  await page.goto('/');
  await expect(label(page, '基礎程式島')).toHaveAttribute('data-model-source', 'glb', { timeout: 30_000 });
}
/** Every label inside the viewport and no two overlapping. */
async function expectLabelsClear(page: Page) {
  const boxes = await Promise.all(Object.values(LABEL_OF).map(async name => ({ name, box: (await label(page, name).boundingBox())! })));
  const view = page.viewportSize()!;
  for (const { name, box } of boxes) {
    expect(box.x >= 0 && box.y >= 0 && box.x + box.width <= view.width && box.y + box.height <= view.height, `${name} 在畫面內`).toBe(true);
  }
  for (const [i, a] of boxes.entries()) for (const b of boxes.slice(i + 1)) {
    const overlap = a.box.x < b.box.x + b.box.width && b.box.x < a.box.x + a.box.width && a.box.y < b.box.y + b.box.height && b.box.y < a.box.y + a.box.height;
    expect(overlap, `${a.name}／${b.name}`).toBe(false);
  }
}

test('首頁五座島都看得到：名牌在畫面內、不互相重疊，畫布說明含資料庫應用島；清單有五座島', async ({ page }) => {
  await load(page);
  for (const name of ISLANDS) await expect(label(page, name)).toBeVisible();
  await expect(label(page, '資料庫應用島')).toHaveAttribute('data-model-source', 'geometry');
  await expectLabelsClear(page);
  await expect(page.locator('canvas')).toHaveAttribute('aria-label', /資料庫應用/);
  if (!phone()) {
    const list = page.getByRole('group', { name: '選擇學習島嶼' });
    await expect(list.getByRole('button')).toHaveCount(5);
    // The four keep their numbers; the new island is fifth.
    await expect(list.getByRole('button').nth(3)).toContainText('互動實驗島');
    await expect(list.getByRole('button').nth(4)).toContainText('05資料庫應用島20 堂課 · 6 個科目');
  }
  expect(await noOverflow(page)).toBeLessThanOrEqual(0);
});

test('點選資料庫應用島：6 個科目、DB01–DB20 連到各自的課；教材開放數與個人進度分開；完整課綱連到本島', async ({ page }) => {
  await load(page);
  if (phone()) await label(page, '資料庫應用島').tap(); else await label(page, '資料庫應用島').click();
  const subjects = panel(page);
  await expect(subjects).toBeVisible();
  await expect(subjects).toContainText('THE DATA VAULT');
  await expect(subjects.getByText('教材：已開放 20／20 堂')).toBeVisible();
  await expect(subjects.getByText('資料庫應用島：已完成 0／20 堂')).toBeVisible();
  const units = subjects.getByRole('list', { name: '資料庫應用島的科目' }).locator(':scope > li');
  await expect(units).toHaveCount(6);
  for (const [i, unit] of UNITS.databases.entries()) await expect(units.nth(i)).toContainText(unit.title);
  // Every lesson is in its unit (closed units still hold their links), pointing at its own page.
  const links = subjects.locator('a[href^="/curriculum/"]');
  await expect(links).toHaveCount(20);
  expect(await links.evaluateAll(as => as.map(a => a.getAttribute('href')))).toEqual(lessons.map(l => `/curriculum/${l.slug}`));
  await expect(subjects.getByRole('link', { name: '查看完整課綱' })).toHaveAttribute('href', '/curriculum#island-databases');
  // The island is focused: the map names its subjects only, no longer the ten places.
  for (const name of ISLANDS) await expect(label(page, name)).toHaveCount(0);
  await expect(page.locator('[data-map-subject]')).toHaveCount(6, { timeout: 15_000 });
  expect(await noOverflow(page)).toBeLessThanOrEqual(0);
});

test('鍵盤：名牌可以聚焦並以 Enter 選取資料庫應用島，返回全景後五座島都在', async ({ page }) => {
  await load(page);
  await label(page, '資料庫應用島').focus();
  await page.keyboard.press('Enter');
  await expect(panel(page)).toBeVisible();
  await page.getByRole('button', { name: '返回全景' }).click();
  for (const name of ISLANDS) await expect(label(page, name)).toBeVisible();
});

/** The label of each island on the home map, written out here so that a label on the wrong island is noticed. */
const LABEL_OF: Record<string, string> = { foundations: '基礎程式島', structures: '資料結構島', algorithms: '演算法島', labs: '互動實驗島', databases: '資料庫應用島',
  'region-cs': '程式與資訊群島', 'region-ai': 'AI 人工智慧群島', 'region-design': '數位設計群島', 'region-web': '網頁與應用開發群島', 'region-sys': '系統與雲端工程群島' };
// The project decides the arrangement: a phone held upright shows the tall one.
const worldHere = () => homeMap(phone() ? 'tall' : 'wide').layout.world;
type Settlement = ReturnType<typeof worldHere>['settlements'][number];
const captionOf = (world: ReturnType<typeof worldHere>, s: Settlement) => captionBelow(world, s, undefined, CAPTION_ASIDE[s.islandId]);
/**
 * Where a point of the map is on the screen. The camera looks along VIEW without perspective, so two labels give the
 * scale and the position; the others must agree. A label hangs off its point by a CSS transform, taken off here.
 */
async function mapOnScreen(page: Page) {
  const world = worldHere();
  const right = new Vector3().crossVectors(new Vector3(0, 1, 0), VIEW).normalize(), up = new Vector3().crossVectors(VIEW, right);
  const flat = (x: number, y: number, z: number) => { const p = new Vector3(x, y, z); return [p.dot(right), -p.dot(up)]; };
  const read = () => Promise.all(world.settlements.map(s => label(page, LABEL_OF[s.islandId]).evaluate(button => {
    const box = button.getBoundingClientRect(), own = new DOMMatrix(getComputedStyle(button).transform);
    return [box.x + box.width / 2 - own.e, box.y + box.height / 2 - own.f];
  })));
  let shown = await read();
  await expect.poll(async () => { const before = shown; shown = await read(); return JSON.stringify(shown) === JSON.stringify(before); }, { message: '名牌停在定位', intervals: [100] }).toBe(true);
  const points = world.settlements.map(s => { const [x, z] = captionOf(world, s).point; return flat(x, WATER_LEVEL, z); });
  const scale = Math.hypot(shown[1][0] - shown[0][0], shown[1][1] - shown[0][1]) / Math.hypot(points[1][0] - points[0][0], points[1][1] - points[0][1]);
  const onScreen = (x: number, y: number, z: number) => flat(x, y, z).map((v, i) => shown[0][i] + scale * (v - points[0][i]));
  for (const [i, s] of world.settlements.entries()) {
    const [x, z] = captionOf(world, s).point, [px, py] = onScreen(x, WATER_LEVEL, z);
    expect(Math.hypot(px - shown[i][0], py - shown[i][1]), `${LABEL_OF[s.islandId]}的名牌在它的島旁邊`).toBeLessThan(2);
  }
  return { shown, onScreen };
}
/** What the mouse does where it is now: the lit labels, and whether the map shows that a click would act. */
const pointerState = (page: Page) => page.evaluate(async () => {
  await new Promise(resolve => requestAnimationFrame(resolve));
  return {
    lit: [...document.querySelectorAll('button[data-hovered="true"]')].map(b => b.getAttribute('aria-label')),
    clickable: getComputedStyle(document.querySelector('canvas')!).cursor === 'pointer',
  };
});

/*
 * Issue #36: this test used to sweep 264 points of the canvas, a frame each, which took up to 28 of its 30 s where the
 * map is drawn without a graphics card. It now goes where the islands are. Every tile with land on all six sides lights
 * the label of its own island and no other; the open sea (three steps from any land) lights none. One island at a time,
 * then some sea: the map is drawn again only when the lit label changes, and that is what takes long there.
 * Not checked, then or now: that all of an island's land answers; some next to each label does not (KNOWN_ISSUES, 2026-12-14).
 */
test('滑鼠 hover：每座島只點亮自己的名牌並顯示可點擊游標，移到海面就熄滅', async ({ page }) => {
  test.skip(phone(), '觸控沒有 hover');
  await load(page);
  const world = worldHere(), { shown, onScreen } = await mapOnScreen(page);
  const at = (hex: Axial, y: number) => { const [x, z] = hexToWorld(hex, world.size); return onScreen(x, y, z); };
  const tiles = world.settlements.flatMap(s => s.tiles), land = new Set(tiles.map(hexKey));
  const inland = (s: Settlement) => s.tiles.filter(t => HEX_EDGES.every(edge => land.has(hexKey(hexNeighbor(t, edge)))));
  // Only between the labels, so it is the map that is under the mouse and not the header or the island list.
  const [xs, ys] = [0, 1].map(i => shown.map(point => point[i]));
  // A landmark stands up over the sea behind it, and leads to its island as well: such a point is not open sea.
  const landmarks = homeMap('wide').sites.flatMap(s => s.tiles.map(tile => { const h = tileHeight(world.settlements.find(w => w.islandId === s.on)!.tiles.find(t => hexKey(t) === hexKey(tile))!); return [at(tile, LAND_TOP + h), at(tile, LAND_TOP + h + 4.4)]; }));
  const behind = ([x, y]: number[]) => landmarks.some(([foot, top]) => Math.abs(x - foot[0]) < 34 && y < foot[1] + 20 && y > top[1] - 8);
  const sea = hexSpiral({ q: 0, r: 0 }, Math.max(...tiles.map(t => hexDistance(t, { q: 0, r: 0 }))))
    .filter(hex => Math.min(...tiles.map(t => hexDistance(t, hex))) === 3).map(hex => at(hex, WATER_LEVEL))
    .filter(([x, y]) => x > Math.min(...xs) && x < Math.max(...xs) && y > Math.min(...ys) && y < Math.max(...ys) && !behind([x, y]));
  expect(sea.length, '每座島之後都有海面可以移過去').toBeGreaterThanOrEqual(world.settlements.length);
  const hover = async ([x, y]: number[], where: string, expected: { lit: string[]; clickable: boolean }) => {
    await page.mouse.move(x, y);
    await expect.poll(() => pointerState(page), `${where} (${Math.round(x)}, ${Math.round(y)})`).toEqual(expected);
  };
  const lit = new Set<string>();
  for (const [i, s] of world.settlements.entries()) {
    const name = LABEL_OF[s.islandId];
    for (const tile of inland(s)) {
      await hover(at(tile, LAND_TOP + tileHeight(tile)), name, { lit: [`聚焦${name}`], clickable: true });
      lit.add(`聚焦${name}`);
    }
    for (const point of sea.filter((_, k) => k % world.settlements.length === i)) await hover(point, `離開${name}，海面`, { lit: [], clickable: false });
  }
  expect([...lit].sort()).toEqual(Object.values(LABEL_OF).map(name => `聚焦${name}`).sort());
});

test('學習群島：在地圖上點選，面板列出它的學科島並可進入群島總覽；清單仍是五座島', async ({ page }) => {
  await load(page);
  await label(page, 'AI 人工智慧群島').click();
  await expect(page).toHaveURL(/\?island=region-ai$/);
  const list = page.getByRole('list', { name: 'AI 人工智慧群島的學科島' });
  await expect(list.getByRole('listitem')).toHaveCount(7);
  await expect(list.getByRole('button', { name: /機器學習島/ })).toContainText('25 堂課');
  await expect(page.getByRole('group', { name: '選擇學習島嶼' }).getByRole('button')).toHaveCount(5);
  await page.getByRole('link', { name: '進入群島總覽' }).click();
  await expect(page).toHaveURL(/\/regions\/ai$/);
});

test('學習進度沿用原本的資料：已完成的課顯示在面板上，教材開放數不受影響', async ({ page }) => {
  await page.addInitScript(() => {
    const at = '2026-11-02T10:00:00.000Z';
    localStorage.setItem('logic-island.progress', JSON.stringify({ version: 1, lessons: {
      DB01: { startedAt: at, readAt: at, quiz: { correct: 7, total: 7, at }, completedAt: at }, DB02: { startedAt: at } } }));
  });
  await load(page);
  await label(page, '資料庫應用島').click();
  await expect(panel(page).getByText('資料庫應用島：已完成 1／20 堂')).toBeVisible();
  await expect(panel(page).getByText('教材：已開放 20／20 堂')).toBeVisible();
  await expect(panel(page).locator(`a[href="/curriculum/${lessons[0].slug}"]`)).toContainText('已完成');
  await expect(panel(page).locator(`a[href="/curriculum/${lessons[1].slug}"]`)).toContainText('進行中');
  expect(JSON.parse((await page.evaluate(() => localStorage.getItem('logic-island.progress')))!).lessons.DB01.completedAt).toBe('2026-11-02T10:00:00.000Z');
});

test('世界的數量與每個地點的身分：群島、學科島與課程數，母島與群島的標示，群島面板說明是同一份課程', async ({ page }) => {
  await load(page);
  const summary = '5 個群島、29 座學科島、520 堂課';
  await expect(page.getByText(summary).filter({ visible: true }).first()).toBeVisible();
  await expect(page.getByText('05 ISLANDS')).toHaveCount(0);
  await expect(label(page, '基礎程式島')).toContainText('母島');
  await label(page, '程式與資訊群島').click();
  const cs = page.getByRole('complementary', { name: '程式與資訊群島學科島清單' });
  await expect(cs).toContainText('基礎程式島、資料結構島、演算法島、資料庫應用島在地圖上另有自己的位置，課程和進度是同一份');
  await expect(cs.getByRole('listitem')).toHaveCount(8);
  await expect(cs.getByRole('listitem').filter({ hasText: '地圖上另有位置' })).toHaveCount(4);
});

// Coast to coast, as measured 2026-12-28: ten places side by side leave the smallest island (databases) 82 px on a tall
// phone screen and 61 px in the height Safari leaves on an iPhone 13 (664 px), above a finger's 44 px.
for (const [height, least] of [[844, 80], [664, 60]] as const) test(`手機直向 390×${height}：十個名牌都看得到島名，每座島至少 ${least} px 寬；轉成橫向時改用橫式地圖`, async ({ page }) => {
  test.skip(!phone(), '只有手機直向用直式地圖');
  await page.setViewportSize({ width: 390, height });
  await load(page);
  for (const name of Object.values(LABEL_OF)) expect((await label(page, name).getByText(name).boundingBox())!.width, name).toBeGreaterThan(40);
  const world = worldHere(), { onScreen } = await mapOnScreen(page);
  for (const s of world.settlements) {
    const xs = s.tiles.flatMap(t => [0, 1, 2, 3, 4, 5].map(i => { const [x, z] = hexCorner(t, world.size, i); return onScreen(x, LAND_TOP, z)[0]; }));
    expect(Math.max(...xs) - Math.min(...xs), LABEL_OF[s.islandId]).toBeGreaterThan(least);
  }
  const canvas = page.locator('canvas'), width = 390;
  await page.setViewportSize({ width: height, height: width });
  await expect.poll(async () => (await canvas.boundingBox())!.width).toBeGreaterThan(400);
  await expect(label(page, '基礎程式島')).toBeVisible();
  await page.setViewportSize({ width, height });
  await expect(async () => expectLabelsClear(page)).toPass({ timeout: 5_000 });
});

base('沒有 WebGL 時改為清單導航，清單裡有資料庫應用島與它的簡介', async ({ page }) => {
  await withoutWebGL(page);
  await page.goto('/');
  await expect(page.getByRole('status').filter({ hasText: '此裝置的 3D 場景無法使用' })).toBeVisible({ timeout: 20_000 });
  await expect(page.locator('canvas')).toHaveCount(0);
  await chooseIsland(page, '資料庫應用島').click();
  await expect(page.getByRole('region', { name: '資料庫應用島教材入口' })).toContainText('從資料表與 SQL 查詢出發');
  // The panel over the map is not there, so the list itself leads to the lessons, and to the five archipelagos.
  await expect(page.getByRole('region', { name: '資料庫應用島教材入口' }).getByRole('link', { name: '查看完整課綱' })).toBeVisible();
  await expect(page.getByText('5 個群島、29 座學科島、520 堂課')).toBeVisible();
  await expect(page.getByRole('navigation', { name: '更多學習群島' }).getByRole('link')).toHaveCount(5);
});

test('DB01–DB20 每一堂都能開啟', async ({ request }) => {
  for (const lesson of lessons) expect((await request.get(`/curriculum/${lesson.slug}`)).status(), lesson.lessonId).toBe(200);
});
