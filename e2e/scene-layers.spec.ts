import { test as base, expect, type Page } from '@playwright/test';
import { moveDrawn } from './browser-input';

/*
 * UI layers over a 3D map (docs/handoff/UI_LAYERS.md). What a scene hangs over its canvas (place tips such as 碼頭,
 * island names, info bubbles) belongs to the map; the subjects sheet, the island list, the site header and the map's
 * own buttons lie over the map and so over all of it. 2026-12-16: on the home map a tip was drawn on top of the
 * subjects sheet, because the tips' z-index (up to 16, from their depth) met the sheet's (3) in one stacking context.
 *
 * Nothing here reads a z-index. A tip under a sheet is found by geometry (their boxes overlap) and judged by the
 * browser's own hit test: the element on top at a point is the one the browser painted last there. The tips let the
 * pointer through (pointer-events: none), so the test asks twice: once with everything in the map made to take the
 * pointer (what is painted on top), once as the page is (what a click or a tap reaches). A real click then confirms it.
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
const REGIONAL = process.env.LOGIC_ISLAND_REGIONAL_WORLD === '1', P9 = process.env.LOGIC_ISLAND_P9_PROTOTYPE === '1';
/** Width × height. The desktop project runs the first three, the phone project the rest (320 px is the narrowest supported). */
const SIZES = { desktop: [[1440, 900], [1280, 800], [1024, 768]], phone: [[390, 844], [375, 812], [320, 568]] } as const;
const sizes = () => phone() ? SIZES.phone : SIZES.desktop;

/** A map: the element every scene puts its canvas and overlays in. */
const SCENE = '[class*="canvasWrap"]';
/** What lies over a map, highest first. A page has those it has. */
const LAYERS = {
  header: 'header.site-header',
  menu: 'aside[aria-label$="清單"]',
  list: '[class*="sideNavigation"]',
  controls: '[class*="stageBottom"] button, [class*="stageBottom"] select',
} as const;
type Layer = keyof typeof LAYERS;
interface Overlap { overlay: string; layer: Layer; points: number; paintedAbove: number; hitAbove: number; at: [number, number] }

/**
 * Every place a scene overlay and a layer share, by their boxes, and who is on top there. `paintedAbove` counts the
 * points where the overlay is painted over the layer, `hitAbove` those where a pointer would reach the map instead of
 * the layer. A point counts only where the layer itself is on top of everything outside the maps (not past a rounded
 * corner, not under a higher layer).
 */
const overlaps = (page: Page) => page.evaluate(({ scene, layers }) => {
  const maps = [...document.querySelectorAll<HTMLElement>(scene)];
  const inMap = (e: Element | null) => Boolean(e && maps.some(map => map.contains(e)));
  const shown = (e: HTMLElement) => { const s = getComputedStyle(e), r = e.getBoundingClientRect(); return r.width > 0 && r.height > 0 && s.visibility !== 'hidden' && Number(s.opacity) > 0; };
  const overlays = maps.flatMap(map => [...map.querySelectorAll<HTMLElement>('[data-anchor], [data-target], button, a')]).filter(shown);
  const style = document.head.appendChild(document.createElement('style'));
  const top = (x: number, y: number, css: string) => { style.textContent = css; return document.elementFromPoint(x, y); };
  const WITHOUT_MAPS = `${scene}, ${scene} * { pointer-events: none !important }`, MAPS_TAKE_ALL = `${scene} * { pointer-events: auto !important }`;
  const found: { overlay: string; layer: string; points: number; paintedAbove: number; hitAbove: number; at: [number, number] }[] = [];
  for (const [layer, selector] of Object.entries(layers)) for (const cover of [...document.querySelectorAll<HTMLElement>(selector)].filter(shown)) {
    const c = cover.getBoundingClientRect();
    for (const overlay of overlays) {
      const o = overlay.getBoundingClientRect();
      const x0 = Math.max(o.left, c.left, 0), x1 = Math.min(o.right, c.right, innerWidth), y0 = Math.max(o.top, c.top, 0), y1 = Math.min(o.bottom, c.bottom, innerHeight);
      if (x1 - x0 < 4 || y1 - y0 < 4) continue;
      const record = { overlay: overlay.dataset.anchor ?? overlay.dataset.target ?? overlay.getAttribute('aria-label') ?? overlay.textContent ?? '', layer, points: 0, paintedAbove: 0, hitAbove: 0, at: [0, 0] as [number, number] };
      for (const [fx, fy] of [[.5, .5], [.25, .25], [.75, .25], [.25, .75], [.75, .75]]) {
        const x = x0 + (x1 - x0) * fx, y = y0 + (y1 - y0) * fy;
        if (!cover.contains(top(x, y, WITHOUT_MAPS))) continue;
        if (!record.points++) record.at = [x, y];
        if (inMap(top(x, y, MAPS_TAKE_ALL))) record.paintedAbove++;
        if (inMap(top(x, y, ''))) record.hitAbove++;
      }
      if (record.points) found.push(record);
    }
  }
  style.remove();
  return found;
}, { scene: SCENE, layers: LAYERS }) as Promise<Overlap[]>;

/** No overlay is painted over a layer or takes its pointer, anywhere they share. Returns what was checked. */
async function expectLayersOnTop(page: Page, when: string) {
  const found = await overlaps(page);
  expect(found.filter(o => o.paintedAbove).map(o => `${o.overlay} 畫在 ${o.layer} 上面`), `${when}：地圖上的標示不蓋住上層`).toEqual([]);
  expect(found.filter(o => o.hitAbove).map(o => `${o.overlay} 攔住 ${o.layer} 的點擊`), `${when}：地圖上的標示不攔截上層的點擊`).toEqual([]);
  return found;
}

/** The map is drawn and its overlays are placed: each has the z-index its depth gives it (set with the first frame that places it). */
async function mapReady(page: Page, overlay = '[data-anchor]') {
  await expect(page.locator(SCENE).locator('canvas')).toBeVisible({ timeout: 30_000 });
  await expect(page.locator(SCENE).locator(overlay).first()).toBeVisible({ timeout: 30_000 });
  await expect.poll(() => page.evaluate(scene => {
    const placed = [...document.querySelectorAll<HTMLElement>(`${scene} canvas`)].flatMap(canvas => [...canvas.parentElement!.parentElement!.children].filter(e => !e.contains(canvas))) as HTMLElement[];
    return placed.every(e => e.style.zIndex !== '');
  }, SCENE), { message: '標示已定位', timeout: 30_000 }).toBe(true);
  await settled(page);
}
/** The overlays have stopped moving (two readings a frame apart agree). */
async function settled(page: Page) {
  const read = () => page.evaluate(async scene => {
    await new Promise(resolve => requestAnimationFrame(() => requestAnimationFrame(resolve)));
    return [...document.querySelectorAll(`${scene} [data-anchor], ${scene} button`)].map(e => { const r = e.getBoundingClientRect(); return `${Math.round(r.x)},${Math.round(r.y)}`; }).join(' ');
  }, SCENE);
  let before = await read();
  await expect.poll(async () => { const was = before; before = await read(); return before === was; }, { message: '標示停在定位', intervals: [120], timeout: 15_000 }).toBe(true);
}
/** A point of the map nothing lies over, as near the middle of the open map as there is: where the camera is driven from. */
const openPoint = (page: Page) => page.evaluate(scene => {
  const canvas = document.querySelector(`${scene} canvas`)!, box = canvas.getBoundingClientRect(), open: [number, number][] = [];
  for (let i = 1; i < 16; i++) for (let j = 1; j < 16; j++) {
    const x = box.left + box.width * i / 16, y = box.top + box.height * j / 16;
    if (x > 0 && y > 0 && x < innerWidth && y < innerHeight && document.elementFromPoint(x, y) === canvas) open.push([x, y]);
  }
  const cx = open.reduce((s, p) => s + p[0], 0) / open.length, cy = open.reduce((s, p) => s + p[1], 0) / open.length;
  const [x, y] = open.sort((a, b) => Math.hypot(a[0] - cx, a[1] - cy) - Math.hypot(b[0] - cx, b[1] - cy))[0];
  return { x, y };
}, SCENE);
async function drag(page: Page, dx: number, dy = 0) {
  const from = await openPoint(page);
  await page.mouse.move(from.x, from.y);
  await page.mouse.down();
  // Drawn after each step: the camera takes one move a frame, and WebKit sends all eight within a few milliseconds.
  for (let i = 1; i <= 8; i++) { await page.mouse.move(from.x + dx * i / 8, from.y + dy * i / 8); await moveDrawn(page); }
  await page.mouse.up();
  await settled(page);
}
async function zoom(page: Page, steps: number) {
  const at = await openPoint(page);
  await page.mouse.move(at.x, at.y);
  // A frame between steps: each step zooms from the zoom the last frame left.
  for (let i = 0; i < Math.abs(steps); i++) { await page.mouse.wheel(0, steps > 0 ? -240 : 240); await page.waitForTimeout(90); }
  await settled(page);
}
/** Presses at a point as the project does (a tap on phones) and says what took it, without letting it act. */
async function pressAt(page: Page, [x, y]: [number, number]) {
  await page.evaluate(() => {
    const w = window as unknown as { __pressed?: string[] };
    w.__pressed = [];
    addEventListener('click', event => {
      event.preventDefault();
      event.stopPropagation();
      const path = event.composedPath().filter((e): e is HTMLElement => e instanceof HTMLElement);
      w.__pressed!.push(path.map(e => e.tagName.toLowerCase() + (e.getAttribute('aria-label') ? `[${e.getAttribute('aria-label')}]` : '')).join(' < '));
    }, { capture: true, once: true });
  });
  if (phone()) await page.touchscreen.tap(x, y); else await page.mouse.click(x, y);
  return page.evaluate(() => (window as unknown as { __pressed: string[] }).__pressed.join());
}
const shot = async (page: Page, name: string) => test.info().attach(name, { body: await page.screenshot(), contentType: 'image/png' });
const menu = (page: Page, island = '基礎程式島') => page.getByRole('complementary', { name: new RegExp(`^${island}(科目|實驗)清單$`) });
const label = (page: Page, name: string) => page.getByRole('button', { name: `聚焦${name}`, exact: true });

for (const [width, height] of [...SIZES.desktop, ...SIZES.phone]) {
  test(`首頁基礎程式島 ${width}×${height}：科目選單、島嶼清單與頁首蓋住地圖上的標示，轉動縮放後也是；關掉選單標示回來`, async ({ page }) => {
    test.skip(!sizes().some(([w, h]) => w === width && h === height), '另一個專案的尺寸');
    test.skip(P9, 'P9 原型的建置中，首頁是世界總覽');
    test.setTimeout(120_000);
    await page.setViewportSize({ width, height });
    await page.goto('/?island=foundations');
    await mapReady(page);
    await expect(menu(page)).toBeVisible();
    await menu(page).scrollIntoViewIfNeeded();
    await settled(page);

    // 1. As the page opens: the tips of the island's places are there, and what the menu covers is under it.
    const opened = await expectLayersOnTop(page, '開啟時');
    await shot(page, `menu-open-${width}x${height}`);
    let underMenu = opened.filter(o => o.layer === 'menu');
    // The island is framed clear of its menu and the map names no other place meanwhile (World Redesign P1), so the map is
    // moved until a tip goes under it.
    for (const move of [() => zoom(page, 3), () => drag(page, 70), () => drag(page, -140), () => drag(page, -140)]) {
      if (underMenu.length) break;
      await move();
      underMenu = (await expectLayersOnTop(page, '放大或轉動後')).filter(o => o.layer === 'menu');
    }
    expect(underMenu.length, '有標示在科目選單底下（這個測試要有東西可量）').toBeGreaterThan(0);
    // A real press where a tip lies under the menu reaches the menu.
    expect(await pressAt(page, underMenu[0].at), `按在「${underMenu[0].overlay}」與選單重疊處`).toMatch(/aside\[基礎程式島科目清單\]/);

    // 2. The camera turned, zoomed and turned back: the layers hold in every view, and the other layers get their turn.
    const seen = [...opened, ...underMenu];
    if (phone()) {
      for (const dx of [70, -140, 110]) { await drag(page, dx); seen.push(...await expectLayersOnTop(page, `拖曳 ${dx}px 後`)); }
    } else {
      await zoom(page, 3); seen.push(...await expectLayersOnTop(page, '放大後'));
      for (const dx of [160, -320]) { await drag(page, dx); seen.push(...await expectLayersOnTop(page, `放大並轉動 ${dx}px 後`)); }
      await shot(page, `turned-${width}x${height}`);
      await zoom(page, -5); seen.push(...await expectLayersOnTop(page, '縮小後'));
      await drag(page, 200); seen.push(...await expectLayersOnTop(page, '縮小並轉動後'));
      // Wide screens: the island list lies over the map's right side, and the header over its top.
      expect(seen.filter(o => o.layer === 'list').length, '有標示到過島嶼清單底下').toBeGreaterThan(0);
    }
    expect(new Set(seen.filter(o => o.layer === 'menu').map(o => o.overlay)).size, '到過科目選單底下的標示').toBeGreaterThan(0);

    // 3. The menu closed: the tips it covered are back on the map, in front of it, and what is under a tip is the map.
    await menu(page).getByRole('button', { name: /^關閉(科目|實驗)清單$/ }).click();
    await expect(menu(page)).toHaveCount(0);
    await settled(page);
    await shot(page, `menu-closed-${width}x${height}`);
    await expectLayersOnTop(page, '關掉選單後');
    const tips = await page.evaluate(({ scene, layers }) => {
      const canvas = document.querySelector(`${scene} canvas`)!, covers = [...document.querySelectorAll(Object.values(layers).join())].map(e => e.getBoundingClientRect());
      const style = document.head.appendChild(document.createElement('style'));
      const tips = [...document.querySelectorAll<HTMLElement>(`${scene} [data-anchor]`)].map(tip => {
        const r = tip.getBoundingClientRect(), x = r.left + r.width / 2, y = r.top + r.height / 2;
        const clear = x > 0 && y > 0 && x < innerWidth && y < innerHeight && !covers.some(c => c.width > 0 && x > c.left && x < c.right && y > c.top && y < c.bottom);
        // What is drawn has a class of its own; the bare boxes that hold it are empty where a name has been moved out of them.
        style.textContent = `${scene} [class] { pointer-events: auto !important }`;
        // A subject's name takes a finger a little outside itself (44 px, island-status.module.css). Nothing is painted there, so a tip
        // may stand in it; under the name itself it may not.
        const touchArea = (e: Element | null) => { const b = e?.closest('[data-map-subject]')?.getBoundingClientRect(); return !!b && (x < b.left || x > b.right || y < b.top || y > b.bottom); };
        const on = document.elementFromPoint(x, y), painted = tip.contains(on) || touchArea(on);
        style.textContent = '';
        const under = document.elementFromPoint(x, y);
        return { name: tip.textContent, clear, painted, reachesMap: under === canvas || touchArea(under) };
      });
      style.remove();
      return tips;
    }, { scene: SCENE, layers: LAYERS });
    const clear = tips.filter(t => t.clear);
    expect(clear.length, '選單關掉後，地圖上有不在任何面板底下的地點標示').toBeGreaterThan(0);
    for (const tip of clear) {
      expect(tip.painted, `「${tip.name}」畫在地圖最上面`).toBe(true);
      expect(tip.reachesMap, `「${tip.name}」不攔截點擊：按下去是地圖`).toBe(true);
    }

    // 4. The map's own button still works, and so do the island names it brings back.
    const back = page.getByRole('button', { name: '返回全景' });
    await back.scrollIntoViewIfNeeded();
    expect(await back.evaluate(e => { const r = e.getBoundingClientRect(); return e.contains(document.elementFromPoint(r.x + r.width / 2, r.y + r.height / 2)); }), '返回全景沒被遮住').toBe(true);
    await back.click();
    await expect(label(page, '基礎程式島')).toBeVisible();
    await settled(page);
    await expectLayersOnTop(page, '全景');
    if (phone()) await label(page, '資料結構島').tap(); else await label(page, '資料結構島').click();
    await expect(page).toHaveURL(/\?island=structures$/);
    await expect(menu(page, '資料結構島')).toBeVisible();
    await settled(page);
    await expectLayersOnTop(page, '改選資料結構島後');
  });
}

test('首頁每一座島：聚焦時其他島的名牌與本島的地點標示都在選單、清單與頁首底下', async ({ page }) => {
  test.skip(P9, 'P9 原型的建置中，首頁是世界總覽');
  test.setTimeout(120_000);
  const [width, height] = sizes()[1];
  await page.setViewportSize({ width, height });
  await page.goto('/');
  await mapReady(page, 'button');
  await expectLayersOnTop(page, '全景');
  for (const id of ['foundations', 'structures', 'algorithms', 'labs', 'databases']) {
    // The address chooses the island without a reload (islands-world-explorer.tsx).
    await page.evaluate(island => { history.replaceState(history.state, '', `?island=${island}`); dispatchEvent(new PopStateEvent('popstate')); }, id);
    await expect(page.getByRole('complementary', { name: /(科目|實驗)清單$/ })).toBeVisible();
    await settled(page);
    const found = await expectLayersOnTop(page, id);
    if (!phone()) { await zoom(page, 2); found.push(...await expectLayersOnTop(page, `${id} 放大後`)); await zoom(page, -2); }
    test.info().annotations.push({ type: 'overlaps', description: `${id}: ${found.map(o => `${o.overlay}<${o.layer}`).join(', ') || '無'}` });
  }
});

/** The other pages that draw a map with the shared scene: nothing of theirs comes over their own layers either. */
for (const path of ['/islands', '/islands/candidate', '/islands/hex', '/islands/hex/scale/37', '/islands/legacy']) {
  test(`${path}：地圖上的標示不蓋住頁首與地圖按鈕`, async ({ page }) => {
    test.setTimeout(90_000);
    const [width, height] = sizes()[0];
    await page.setViewportSize({ width, height });
    await page.goto(path);
    await mapReady(page, 'button');
    await expectLayersOnTop(page, '全景');
    // Focus the first island from its name on the map: its place tips come up.
    const first = page.locator(SCENE).getByRole('button', { name: /^聚焦/ }).first();
    if (phone()) await first.tap(); else await first.click();
    await settled(page);
    await expectLayersOnTop(page, '聚焦後');
    if (!phone() && await page.locator(`${SCENE}[data-camera="free"]`).count()) { await zoom(page, 3); await expectLayersOnTop(page, '放大後'); await drag(page, 180); await expectLayersOnTop(page, '轉動後'); }
  });
}

/*
 * The regional world (a build made with LOGIC_ISLAND_REGIONAL_WORLD=1) and the P9 review pages (LOGIC_ISLAND_P9_PROTOTYPE=1):
 * the world overview and the region maps, which use the same explorer and the same layers. Run with the build's variables.
 */
const FLAGGED = [
  ...['/world', '/world/cs', '/world/cs?island=foundations', '/world/sys?island=devops-cicd', '/world/ai?island=ai-agents'].map(path => ({ path, on: REGIONAL, needs: 'LOGIC_ISLAND_REGIONAL_WORLD=1' })),
  ...['/p9', '/p9/cs', '/p9/cs?island=foundations', '/p9/design'].map(path => ({ path, on: P9, needs: 'LOGIC_ISLAND_P9_PROTOTYPE=1' })),
];
for (const { path, on, needs } of FLAGGED) {
  test(`${path}：地圖上的標示在選單、清單、頁首與地圖按鈕底下，移動縮放後也是`, async ({ page }) => {
    test.skip(!on, `needs a build with ${needs}`);
    test.setTimeout(120_000);
    for (const [width, height] of [sizes()[0], sizes()[2]]) {
      await page.setViewportSize({ width, height });
      await page.goto(path);
      await mapReady(page, 'button, a');
      const found = await expectLayersOnTop(page, `${width}×${height} 開啟時`);
      if (!phone()) {
        await zoom(page, 2); found.push(...await expectLayersOnTop(page, `${width}×${height} 放大後`));
        await drag(page, 150, 40); found.push(...await expectLayersOnTop(page, `${width}×${height} 移動後`));
        await drag(page, -300, -60); found.push(...await expectLayersOnTop(page, `${width}×${height} 再移動後`));
      } else { await drag(page, 60); found.push(...await expectLayersOnTop(page, `${width}×${height} 拖曳後`)); }
      test.info().annotations.push({ type: 'overlaps', description: `${width}×${height}: ${found.map(o => `${o.overlay}<${o.layer}`).join(', ') || '無'}` });
    }
  });
}
