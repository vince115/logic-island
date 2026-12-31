import { expect, test, type Page } from '@playwright/test';

// Planet View P0 (docs/planning/PLANET_VIEW_P0.md): the home map's second view, a round sea with the same ten places.
const planet = (page: Page) => page.locator('[data-planet="ready"]');
const place = (page: Page, id: string) => page.locator(`[data-planet] [data-map-place="${id}"]`);
const control = (page: Page, name: string) => page.getByRole('button', { name, exact: true });
/** Counts the canvases that ever got a WebGL context and still have it. */
const watchRenderers = (page: Page) => page.addInitScript(() => {
  const w = window as unknown as { live: Set<HTMLCanvasElement>; most: number }, get = HTMLCanvasElement.prototype.getContext;
  w.live = new Set(); w.most = 0;
  HTMLCanvasElement.prototype.getContext = function (this: HTMLCanvasElement, ...a: Parameters<typeof get>) {
    const made = get.apply(this, a);
    if (made && String(a[0]).startsWith('webgl') && !w.live.has(this)) { w.live.add(this); w.most = Math.max(w.most, [...w.live].filter(c => c.isConnected).length); }
    return made;
  } as typeof get;
});
const open = async (page: Page, path = '/?view=planet') => { await page.goto(path); await expect(planet(page)).toBeVisible({ timeout: 45_000 }); };

test('海圖是預設；切換到星球保留所選島嶼、學科與面板，同時只有一個 3D 畫面', async ({ page }) => {
  await watchRenderers(page);
  await page.goto('/?island=region-ai');
  await expect(control(page, '切換到星球')).toHaveText('星球');
  await expect(control(page, '切換到海圖')).toHaveCount(0);
  await expect(page.locator('[data-planet]')).toHaveCount(0);
  const tag = page.locator('[data-map-subject="machine-learning"]');
  await expect(tag).toBeVisible({ timeout: 45_000 });
  await tag.click();
  await expect(tag).toHaveAttribute('aria-pressed', 'true');
  const address = page.url(), panel = page.locator('[data-panel-close]');
  await expect(panel).toBeVisible();

  await control(page, '切換到星球').click();
  await expect(planet(page)).toBeVisible({ timeout: 45_000 });
  expect(page.url()).toBe(address);
  await expect(panel).toBeVisible();
  await expect(page.locator('[data-planet] [data-map-subject="machine-learning"]')).toBeVisible();
  await expect(page.locator('[data-planet] [data-map-subject="machine-learning"]')).toHaveAttribute('aria-pressed', 'true');
  await expect(page.locator('canvas')).toHaveCount(1);

  // The choice stays on the device, and going back keeps the place too.
  await page.reload();
  await expect(planet(page)).toBeVisible({ timeout: 45_000 });
  await expect(control(page, '切換到星球')).toHaveCount(0);
  await control(page, '切換到海圖').click();
  await expect(page.locator('[data-planet]')).toHaveCount(0);
  await expect(page.locator('[data-map-subject="machine-learning"]')).toHaveAttribute('aria-pressed', 'true', { timeout: 45_000 });
  expect(page.url()).toBe(address);
  await expect(page.locator('canvas')).toHaveCount(1);
  expect(await page.evaluate(() => (window as unknown as { most: number }).most)).toBe(1);
});

test('母島在正面；背面的名牌看不到也不能用鍵盤到達，轉過去才出現', async ({ page }) => {
  await open(page);
  await expect(place(page, 'foundations')).toBeVisible();
  await expect(place(page, 'region-web')).toBeHidden();
  // Hidden with visibility, so Tab passes it by.
  expect(await place(page, 'region-web').evaluate(e => getComputedStyle(e).visibility)).toBe('hidden');
  await page.locator('[data-planet]').focus();
  for (let i = 0; i < 7; i++) await page.keyboard.press('ArrowRight');
  await expect(place(page, 'region-web')).toBeVisible();
  await expect(place(page, 'foundations')).toBeHidden();
  await control(page, '返回母島').click();
  await expect(page).toHaveURL(/island=foundations/);
  await expect(page.locator('[data-planet] [data-map-subject^="foundations"]').first()).toBeVisible();
  await control(page, '星球全景').click();
  await expect(place(page, 'foundations')).toBeVisible();
  await expect(page).not.toHaveURL(/island=/);
});

test('選擇群島後轉到正面，只顯示它的學科，再按學科開啟課程', async ({ page }) => {
  await open(page);
  await place(page, 'region-ai').click();
  await expect(page).toHaveURL(/island=region-ai/);
  const tags = page.locator('[data-planet] [data-map-subject]:visible');
  await expect(tags).toHaveCount(7);
  await expect(page.locator('[data-planet] [data-map-place]:visible')).toHaveCount(0);
  // Each on the free part of the stage, none over another.
  const boxes = await tags.evaluateAll(all => all.map(e => { const b = e.getBoundingClientRect(); return [b.left, b.top, b.right, b.bottom]; }));
  for (const [i, a] of boxes.entries()) for (const b of boxes.slice(i + 1)) expect(Math.min(a[2], b[2]) - Math.max(a[0], b[0]) > 6 && Math.min(a[3], b[3]) - Math.max(a[1], b[1]) > 6).toBe(false);
  await page.locator('[data-planet] [data-map-subject="deep-learning"]').click();
  await expect(page).toHaveURL(/subject=deep-learning/);
  await expect(page.locator('a[href*="/learn"], a[href*="/lab"], a[href*="/courses"], a[href*="/lessons"]').first()).toBeAttached();
});

test('拖曳旋轉、滾輪縮放；拖曳不會誤選島嶼', async ({ page, isMobile }) => {
  test.skip(isMobile, '手機用觸控，見下一項');
  await open(page);
  const box = (await page.locator('[data-planet] canvas').boundingBox())!, x = box.x + box.width * .5, y = box.y + box.height * .5;
  await page.mouse.move(x, y);
  await page.mouse.down();
  await page.mouse.move(x - 420, y, { steps: 12 });
  await page.mouse.up();
  await expect(place(page, 'region-web')).toBeVisible();
  await expect(page).not.toHaveURL(/island=/);
  await expect(control(page, '星球全景')).toBeDisabled();
  await page.mouse.move(x, y);
  for (let i = 0; i < 6; i++) await page.mouse.wheel(0, -120);
  await expect(control(page, '星球全景')).toBeEnabled();
  await control(page, '星球全景').click();
  await expect(control(page, '星球全景')).toBeDisabled();
});

test('觸控：單指水平旋轉、雙指縮放', async ({ page, isMobile, browserName }) => {
  test.setTimeout(60_000);
  test.skip(!isMobile || browserName !== 'chromium', '以 Chromium 的觸控事件測試');
  await open(page);
  const cdp = await page.context().newCDPSession(page), box = (await page.locator('[data-planet] canvas').boundingBox())!, x = box.x + box.width / 2, y = box.y + box.height * .45;
  const touch = (type: 'touchStart' | 'touchMove' | 'touchEnd', ...p: [number, number][]) => cdp.send('Input.dispatchTouchEvent', { type, touchPoints: p.map(([px, py], id) => ({ x: px, y: py, id })) });
  await touch('touchStart', [x + 120, y]);
  for (let i = 1; i <= 12; i++) await touch('touchMove', [x + 120 - i * 20, y]);
  await touch('touchEnd');
  await expect(place(page, 'region-web')).toBeVisible();
  await expect(page).not.toHaveURL(/island=/);
  await touch('touchStart', [x - 30, y], [x + 30, y]);
  for (let i = 1; i <= 10; i++) await touch('touchMove', [x - 30 - i * 9, y], [x + 30 + i * 9, y]);
  await touch('touchEnd');
  await expect(control(page, '星球全景')).toBeEnabled();
});

test('自動旋轉可開關，動手操作就停', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'no-preference' });
  await open(page);
  const spin = control(page, '自動旋轉'), at = () => place(page, 'foundations').evaluate(e => e.getBoundingClientRect().x);
  const before = await at();
  await spin.click();
  await expect(spin).toHaveAttribute('aria-pressed', 'true');
  await expect.poll(async () => Math.abs(await at() - before)).toBeGreaterThan(8);
  await page.locator('[data-planet]').focus();
  await page.keyboard.press('ArrowLeft');
  await expect(spin).toHaveAttribute('aria-pressed', 'false');
});

test('減少動態：船不動、畫面不重畫，聚焦直接到位', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await page.addInitScript(() => {
    const w = window as unknown as { draws: number }, G = WebGL2RenderingContext.prototype, draw = G.drawElements;
    w.draws = 0; G.drawElements = function (...a) { w.draws++; return draw.apply(this, a); };
  });
  await open(page);
  await page.waitForTimeout(1200);
  const draws = () => page.evaluate(() => (window as unknown as { draws: number }).draws), before = await draws();
  await page.waitForTimeout(1500);
  expect(await draws()).toBe(before);
});

test('沒有 WebGL 時改用清單，十個地點都在', async ({ page }) => {
  await page.addInitScript(() => { const get = HTMLCanvasElement.prototype.getContext; HTMLCanvasElement.prototype.getContext = function (this: HTMLCanvasElement, ...a: Parameters<typeof get>) { return String(a[0]).startsWith('webgl') ? null : get.apply(this, a); } as typeof get; });
  await page.goto('/?view=planet');
  await expect(page.locator('[data-planet="ready"]')).toHaveCount(0);
  for (const name of ['基礎程式島', '演算法島', 'AI 人工智慧群島', '系統與雲端工程群島']) await expect(page.getByText(name).first()).toBeVisible({ timeout: 30_000 });
});

test('海圖與星球的切換是右上角的一顆按鈕，不被頁首或清單蓋住，也不擋到名牌', async ({ page }) => {
  await open(page, '/?view=planet&island=region-ai');
  await expect(page.locator('[data-planet] [data-map-subject="ai-agents"]')).toBeVisible();
  const other = control(page, '切換到海圖');
  await expect(other).toHaveCount(1);
  const box = (await other.boundingBox())!, stage = (await page.locator('[data-planet]').boundingBox())!, width = page.viewportSize()!.width;
  expect(box.x + box.width / 2).toBeGreaterThan(width / 2);
  expect(box.y).toBeLessThan(stage.y + 120);
  expect(await other.evaluate(e => { const b = e.getBoundingClientRect(); return e.contains(document.elementFromPoint(b.x + b.width / 2, b.y + b.height / 2)); })).toBe(true);
  for (const b of await page.locator('[data-planet] button').evaluateAll(all => all.filter(e => getComputedStyle(e).visibility === 'visible').map(e => { const r = e.getBoundingClientRect(); return { x: r.x, y: r.y, w: r.width, h: r.height }; })))
    expect(b.x + b.w <= box.x || b.x >= box.x + box.width || b.y + b.h <= box.y || b.y >= box.y + box.height).toBe(true);
});

test('左上角的介紹只在全景出現：選島或放大後不顯示，回到全景再出現', async ({ page }) => {
  test.skip((page.viewportSize()?.width ?? 0) <= 780, '手機的介紹在地圖上方，不在地圖上');
  const caption = page.locator('[data-environment] > [class*="stageCaption"]').filter({ visible: true });
  await page.goto('/');
  await expect(caption).toContainText('從母島出發', { timeout: 45_000 });
  await page.locator('[data-map-place="foundations"]').click();
  await expect(page.locator('[data-panel-close]')).toBeVisible({ timeout: 45_000 });
  await expect(caption).toHaveCount(0);
  await control(page, '返回全景').click();
  await expect(caption).toContainText('從母島出發');

  await control(page, '切換到星球').click();
  await expect(planet(page)).toBeVisible({ timeout: 45_000 });
  await expect(caption).toContainText('從母島出發');
  await page.locator('[data-planet]').focus();
  for (let i = 0; i < 4; i++) await page.keyboard.press('+');
  await expect(caption).toHaveCount(0);
  await control(page, '星球全景').click();
  await expect(caption).toContainText('從母島出發');
});
