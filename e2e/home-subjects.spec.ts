import { test as base, expect, type Page } from '@playwright/test';
import { UNITS } from '../src/content/curriculum/units';
import { getLessonById } from '../src/content/curriculum';
import { islandsInRegion } from '../src/content/world';
import { contrastRatio, parseHex, type Rgb } from '../src/lib/contrast';
import { MAP_TAGS, TONES, mapTone } from '../src/lib/world/tones';
import { chooseIsland, withoutWebGL } from './fallbacks';

/*
 * World Redesign P1: semantic zoom on the home map's islands. From afar only the ten places are named; in focus
 * an island names its subjects at their landmarks; a subject opens its units, lessons and progress; and each step leads back.
 * One map all the way: the canvas is never replaced.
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
const place = (page: Page, name: string) => page.getByRole('button', { name: `聚焦${name}`, exact: true });
const subjects = (page: Page) => page.locator('[data-map-subject]');
const subject = (page: Page, id: string) => page.locator(`[data-map-subject="${id}"]`);
const press = (page: Page, target: ReturnType<Page['locator']>) => phone() ? target.tap() : target.click();
const NEAR = [['foundations', '基礎程式島'], ['structures', '資料結構島'], ['algorithms', '演算法島'], ['databases', '資料庫應用島']] as const;
const REGIONS = [['ai', 'AI 人工智慧群島'], ['cs', '程式與資訊群島'], ['design', '數位設計群島'], ['web', '網頁與應用開發群島'], ['sys', '系統與雲端工程群島']] as const;
/** Every place with subjects: an island's units, an archipelago's islands (but those with a place of their own on the map). */
const PLACES = [
  ...NEAR.map(([id, name]) => ({ id: id as string, name: name as string, aside: `${name}科目清單`, ids: UNITS[id]!.map((_, i) => `${id}-${i + 1}`) })),
  ...REGIONS.map(([id, name]) => ({ id: `region-${id}`, name: name as string, aside: `${name}學科島清單`, ids: islandsInRegion(id).map(i => i.id as string).filter(i => !NEAR.some(([n]) => n === i)) })),
  { id: 'labs', name: '互動實驗島', aside: '互動實驗島實驗清單', ids: ['labs-1', 'labs-2', 'labs-3'] },
];
const MOTHER = PLACES[0], AI_PLACE = PLACES[4];
async function load(page: Page, url = '/') {
  await page.goto(url);
  await expect(page.locator('canvas')).toBeVisible({ timeout: 30_000 });
  await expect(page.locator('[data-map-place], [data-map-subject]').first()).toBeAttached({ timeout: 30_000 });
}
/** The names' boxes once they have stopped moving. */
async function settledBoxes(page: Page, selector: string) {
  const read = () => page.locator(selector).evaluateAll(all => all.map(e => { const b = e.getBoundingClientRect(); return { name: e.textContent!, x: Math.round(b.x), y: Math.round(b.y), w: Math.round(b.width), h: Math.round(b.height) }; }).filter(b => b.w));
  let boxes = await read();
  await expect.poll(async () => { const before = JSON.stringify(boxes); await page.waitForTimeout(300); boxes = await read(); return JSON.stringify(boxes) === before; }, { intervals: [250], timeout: 15_000 }).toBe(true);
  return boxes;
}
type Boxes = Awaited<ReturnType<typeof settledBoxes>>;
function expectApart(boxes: Boxes) {
  for (const [i, a] of boxes.entries()) for (const b of boxes.slice(i + 1))
    expect(a.x < b.x + b.w && b.x < a.x + a.w && a.y < b.y + b.h && b.y < a.y + a.h, `${a.name}／${b.name}`).toBe(false);
}

for (const sample of PLACES) {
  test(`${sample.name}：全景只有地點名稱，聚焦後出現學科地標名稱，互不遮擋、都在地圖可見範圍內`, async ({ page }) => {
    await load(page);
    await expect(subjects(page)).toHaveCount(0);
    await page.locator('canvas').evaluate(c => { (c as HTMLElement).dataset.first = 'yes'; });
    await press(page, place(page, sample.name));
    await expect(subjects(page)).toHaveCount(sample.ids.length, { timeout: 15_000 });
    expect(await subjects(page).evaluateAll(all => all.map(e => (e as HTMLElement).dataset.mapSubject))).toEqual(sample.ids);
    // In focus the map names what is on this place, and none of the other nine.
    await expect(page.locator('[data-map-place]')).toHaveCount(0);
    const boxes = await settledBoxes(page, '[data-map-subject], [data-anchor]');
    expectApart(boxes);
    const map = (await page.locator('canvas').boundingBox())!, panel = (await page.getByRole('complementary', { name: sample.aside }).boundingBox())!;
    const header = await page.evaluate(() => Math.max(0, ...[...document.querySelectorAll('header')].map(h => h.getBoundingClientRect().bottom)));
    for (const b of boxes) {
      expect(b.y, `${b.name} 不在頁首底下`).toBeGreaterThanOrEqual(Math.max(map.y, header) - 1);
      expect(b.x >= map.x && b.x + b.w <= map.x + map.width, `${b.name} 在地圖內`).toBe(true);
      expect(b.x + b.w <= panel.x || b.x >= panel.x + panel.width || b.y + b.h <= panel.y || b.y >= panel.y + panel.height, `${b.name} 不在面板底下`).toBe(true);
    }
    // Still the same map.
    await expect(page.locator('canvas')).toHaveCount(1);
    await expect(page.locator('canvas')).toHaveAttribute('data-first', 'yes');
    await page.getByRole('button', { name: '返回全景' }).click();
    await expect(subjects(page)).toHaveCount(0);
    await expect(place(page, sample.name)).toBeVisible();
    await expect(page.locator('[data-map-place]')).toHaveCount(10);
    await expect(page).toHaveURL(/\/$/);
  });
}

test('點選學科地標：顯示單元、課程與進度，課程網址不變，回到群島與全景各一步', async ({ page }) => {
  const units = UNITS['machine-learning'], lessons = units.flatMap(u => u.lessonIds).map(id => getLessonById(id)!);
  await page.addInitScript(([done, begun]) => {
    const at = '2026-12-20T10:00:00.000Z';
    localStorage.setItem('logic-island.progress', JSON.stringify({ version: 1, lessons: { [done]: { startedAt: at, readAt: at, quiz: { correct: 9, total: 9, at }, completedAt: at }, [begun]: { startedAt: at } } }));
  }, [lessons[0].lessonId, lessons[2].lessonId]);
  await load(page, '/?island=region-ai');
  await expect(subjects(page)).toHaveCount(7, { timeout: 15_000 });
  await settledBoxes(page, '[data-map-subject]');
  await press(page, subject(page, 'machine-learning'));
  await expect(page).toHaveURL(/\?island=region-ai&subject=machine-learning$/);
  await expect(subject(page, 'machine-learning')).toHaveAttribute('aria-pressed', 'true');
  const panel = page.getByRole('complementary', { name: AI_PLACE.aside });
  await expect(panel.getByRole('heading', { name: '機器學習島' })).toBeVisible();
  await expect(panel.getByText('機器學習島：已完成 1／25 堂')).toBeVisible();
  await expect(panel.getByRole('list', { name: '機器學習島的單元' }).locator(':scope > li')).toHaveCount(units.length);
  expect(await panel.locator('ol a[href^="/curriculum/"]').evaluateAll(as => as.map(a => a.getAttribute('href')))).toEqual(lessons.map(l => `/curriculum/${l.slug}`));
  // The way in is in sight without scrolling, on a phone as well.
  await expect(panel.getByRole('link', { name: /繼續學習/ })).toBeInViewport({ ratio: .9 });
  // One begun comes before the first unfinished one.
  await expect(panel.getByRole('link', { name: /繼續學習/ })).toHaveAttribute('href', `/curriculum/${lessons[2].slug}`);
  await panel.getByRole('button', { name: 'AI 人工智慧群島' }).click();
  await expect(page).toHaveURL(/\?island=region-ai$/);
  await expect(panel.getByRole('list', { name: 'AI 人工智慧群島的學科島' }).getByRole('button')).toHaveCount(7);
  await panel.getByRole('button', { name: /機器學習島/ }).click();
  await panel.getByRole('link', { name: /繼續學習/ }).click();
  await expect(page).toHaveURL(new RegExp(`/curriculum/${lessons[2].slug}$`));
  await page.goBack();
  await expect(page).toHaveURL(/subject=machine-learning$/);
  await expect(panel.getByRole('heading', { name: '機器學習島' })).toBeVisible();
});

for (const width of [820, 1024]) test(`平板寬度 ${width}：學科名稱都不在面板底下，開始學習不必捲動就看得到`, async ({ page }) => {
  test.skip(phone(), '桌面專案改視窗大小');
  await page.setViewportSize({ width, height: 1100 });
  await load(page, '/?island=region-ai&subject=deep-learning');
  await expect(subjects(page)).toHaveCount(7, { timeout: 15_000 });
  const boxes = await settledBoxes(page, '[data-map-subject]'), panel = (await page.getByRole('complementary', { name: AI_PLACE.aside }).boundingBox())!;
  expectApart(boxes);
  for (const b of boxes) expect(b.x + b.w <= panel.x || b.x >= panel.x + panel.width || b.y + b.h <= panel.y || b.y >= panel.y + panel.height, b.name).toBe(true);
  await expect(page.getByRole('link', { name: /開始學習.*DL01/ })).toBeInViewport({ ratio: 1 });
});

test('程式與資訊群島的清單：在地圖上有自己位置的島，會前往那座島；堆疊與佇列的兩座地標都能點', async ({ page }) => {
  await load(page, '/?island=region-cs');
  await expect(subjects(page)).toHaveCount(4, { timeout: 15_000 });
  await press(page, page.locator('[data-subject-choice="structures"]'));
  await expect(page).toHaveURL(/\?island=structures$/);
  await expect(subjects(page)).toHaveCount(5, { timeout: 15_000 });
  await settledBoxes(page, '[data-map-subject]');
  await press(page, subject(page, 'structures-2'));
  await expect(page).toHaveURL(/\?island=structures&subject=structures-2$/);
  await expect(page.getByRole('complementary', { name: '資料結構島科目清單' }).getByRole('heading', { name: '堆疊與佇列' })).toBeVisible();
});

/** The colours an element shows, and the contrast between them (src/lib/contrast.ts). */
async function colours(target: ReturnType<Page['locator']>) {
  const [bg, fg] = await target.evaluate(e => { const s = getComputedStyle(e); return [s.backgroundColor, s.color]; });
  const rgb = (text: string) => text.match(/[\d.]+/g)!.slice(0, 3).map(Number) as unknown as Rgb;
  return { bg, fg, ratio: contrastRatio(rgb(bg), rgb(fg)) };
}
// Without the console guard: leaving a lesson at once cuts its links' prefetches short, which WebKit reports as errors.
for (const theme of ['light', 'dark'] as const) base(`AI 群島配色（${theme}）：地圖上的名牌${theme === 'light' ? '白天淡底深字，滑過與選取反白' : '夜裡深底淺字，滑過與選取加亮'}；課程頁與側欄用自己的色票，文字對比都在 4.5:1 以上`, async ({ page }) => {
  await page.addInitScript(t => localStorage.setItem('logiclab-theme', t), theme);
  const css = (hex: string) => `rgb(${parseHex(hex)!.join(', ')})`;
  const pair = (bg: string, fg: string) => ({ bg: css(bg), fg: css(fg) });
  const rest = (id: string) => theme === 'light' ? pair(MAP_TAGS[id].soft, MAP_TAGS[id].ink) : pair(mapTone(id)!.dark.bg, mapTone(id)!.dark.fg);
  const lit = (id: string) => theme === 'light' ? pair(MAP_TAGS[id].brick, '#ffffff') : pair(mapTone(id)!.light.bg, mapTone(id)!.light.fg);
  await load(page, '/');
  await expect(page.locator('[data-map-place]')).toHaveCount(10);
  for (const [id, name] of [...NEAR, ...REGIONS.map(([r, n]) => [`region-${r}`, n] as const), ['labs', '互動實驗島'] as const])
    expect(await colours(place(page, name)), name).toMatchObject(rest(id));
  if (!phone()) {
    await settledBoxes(page, '[data-map-place]');
    await place(page, 'AI 人工智慧群島').hover();
    await expect.poll(() => colours(place(page, 'AI 人工智慧群島'))).toMatchObject(lit('region-ai'));
  }
  await load(page, '/?island=region-ai');
  await expect(subjects(page)).toHaveCount(7, { timeout: 15_000 });
  // The discs before the names in the lists: the bright colour itself in both themes.
  const disc = page.locator('[data-subject-choice="machine-learning"] [data-tone]').locator('visible=true').first();
  expect((await colours(disc)).bg).toBe(css(TONES['machine-learning'].light.bg));
  const seen = new Set<string>();
  for (const id of AI_PLACE.ids) {
    const shown = await colours(subject(page, id));
    expect(shown.ratio, `${id} ${shown.bg} ${shown.fg}`).toBeGreaterThanOrEqual(4.5);
    expect(shown, id).toMatchObject(rest(id));
    seen.add(shown.bg);
  }
  expect(seen.size).toBe(7);
  await settledBoxes(page, '[data-map-subject]');
  await press(page, subject(page, 'machine-learning'));
  await expect(subject(page, 'machine-learning')).toHaveAttribute('aria-pressed', 'true');
  // Away from it, so what shows is that it is chosen, not that the pointer is on it.
  if (!phone()) await page.mouse.move(2, 2);
  await expect.poll(() => colours(subject(page, 'machine-learning'))).toMatchObject(lit('machine-learning'));
  // The blocks of the panel and of the guide beside it: a pastel by day, the deep ground at dusk; the button lights up as the names do.
  const block = theme === 'light' ? MAP_TAGS['machine-learning'].soft : TONES['machine-learning'].dark.bg;
  const start = page.locator('[data-tone="machine-learning"] a[href^="/curriculum/"]', { hasText: '開始學習' }).locator('visible=true').first();
  expect((await colours(start)).bg).toBe(css(block));
  if (!phone()) {
    expect((await colours(page.getByRole('region', { name: /教材入口$/ }))).bg).toBe(css(theme === 'light' ? MAP_TAGS['region-ai'].soft : TONES['region-ai'].dark.bg));
    await start.hover();
    await expect.poll(async () => (await colours(start)).bg).toBe(css(theme === 'light' ? MAP_TAGS['machine-learning'].brick : TONES['machine-learning'].light.bg));
    expect((await colours(start)).ratio).toBeGreaterThanOrEqual(4.5);
  }
  await page.goto('/curriculum/linear-regression');
  const capsule = page.locator('main header[data-tone] .eyebrow');
  await expect(capsule).toContainText('機器學習島');
  const here = await colours(capsule);
  expect(here.bg).toBe(css(theme === 'light' ? MAP_TAGS['machine-learning'].soft : TONES['machine-learning'].dark.bg));
  expect(here.ratio).toBeGreaterThanOrEqual(4.5);
  if (!phone()) expect((await colours(page.locator('#site-sidebar a[aria-current="page"]'))).bg).toBe(here.bg);
  // The other places have theirs on the home map; their lessons look as they did until the palette is chosen for the site.
  await load(page, '/?island=region-web');
  await expect(subjects(page)).toHaveCount(4, { timeout: 15_000 });
  for (const id of ['web-foundations', 'frontend', 'responsive-design', 'mobile-apps']) {
    const shown = await colours(subject(page, id));
    expect(shown.ratio, id).toBeGreaterThanOrEqual(4.5);
    expect(shown, id).toMatchObject(rest(id));
  }
  await page.goto('/curriculum/how-the-web-works');
  await expect(page.locator('main header').first()).toBeVisible();
  await expect(page.locator('main header[data-tone]')).toHaveCount(0);
});

test('航行指南：聚焦後先顯示目前所在，左右不重複；可以直接切換到其他群島與島嶼', async ({ page }) => {
  test.skip(phone(), '手機的地圖旁沒有航行指南');
  await load(page, '/?island=region-ai');
  const here = page.getByRole('region', { name: /教材入口$/ }), regions = page.getByRole('group', { name: '切換群島' });
  await expect(here).toContainText('AI 人工智慧群島');
  await expect(here).toContainText('我的進度：已完成 0／160 堂');
  await expect(here).not.toContainText('7 座學科島');
  expect((await here.boundingBox())!.y).toBeLessThan((await regions.boundingBox())!.y);
  await expect(regions.getByRole('button')).toHaveCount(5);
  await expect(regions.getByRole('button', { pressed: true })).toHaveText('AI 人工智慧群島');
  await regions.getByRole('button', { name: '數位設計群島' }).click();
  await expect(page).toHaveURL(/\?island=region-design$/);
  await expect(subjects(page)).toHaveCount(4, { timeout: 15_000 });
  await expect(here).toContainText('數位設計群島');
  await chooseIsland(page, '演算法島').click();
  await expect(page).toHaveURL(/\?island=algorithms$/);
  await expect(subjects(page)).toHaveCount(6, { timeout: 15_000 });
  await page.getByRole('button', { name: '返回全景' }).click();
  await expect(regions).toHaveCount(0);
  await expect(page.locator('[data-map-place]')).toHaveCount(10);
});

test('母島的科目：每個地標開啟自己的單元；沒有進度時是開始學習', async ({ page }) => {
  await load(page, '/?island=foundations');
  await expect(subjects(page)).toHaveCount(5, { timeout: 15_000 });
  const panel = page.getByRole('complementary', { name: MOTHER.aside });
  for (const [i, unit] of UNITS.foundations.entries()) {
    await settledBoxes(page, '[data-map-subject]');
    await press(page, subject(page, `foundations-${i + 1}`));
    await expect(panel.getByRole('heading', { name: unit.title })).toBeVisible();
    await expect(panel.locator('ol a[href^="/curriculum/"]')).toHaveCount(unit.lessonIds.length);
    await expect(panel.getByRole('link', { name: /開始學習/ })).toHaveAttribute('href', `/curriculum/${getLessonById(unit.lessonIds[0])!.slug}`);
  }
});

test('鍵盤：Enter 開啟學科，Esc 一次退一層，焦點回到原本的位置', async ({ page }) => {
  test.skip(phone(), '手機沒有實體鍵盤');
  await load(page);
  await place(page, 'AI 人工智慧群島').focus();
  await page.keyboard.press('Enter');
  await expect(subjects(page)).toHaveCount(7, { timeout: 15_000 });
  await subject(page, 'deep-learning').focus();
  await page.keyboard.press('Enter');
  await expect(page).toHaveURL(/subject=deep-learning$/);
  await page.keyboard.press('Escape');
  await expect(page).toHaveURL(/\?island=region-ai$/);
  await expect(page.locator(':focus')).toContainText('深度學習');
  await page.keyboard.press('Escape');
  await expect(page).toHaveURL(/\/$/);
  await expect(place(page, 'AI 人工智慧群島')).toBeFocused({ timeout: 5_000 });
});

test('鍵盤：一路用 Enter 與 Esc，焦點不會掉到頁面外；沒有 WebGL 時也一樣', async ({ page, browser }) => {
  test.skip(phone(), '手機沒有實體鍵盤');
  const inside = (p: Page) => p.evaluate(() => document.activeElement !== document.body);
  await load(page);
  await place(page, 'AI 人工智慧群島').focus();
  await page.keyboard.press('Enter');
  await expect(page.getByRole('button', { name: '關閉學科島清單' })).toBeFocused();
  await page.locator('[data-subject-choice="ai-agents"]').focus();
  await page.keyboard.press('Enter');
  await expect(page.locator('[data-subject-back]')).toBeFocused();
  await page.keyboard.press('Enter');
  await expect(page.locator('[data-subject-choice="ai-agents"]')).toBeFocused();
  await page.keyboard.press('Escape');
  await expect(place(page, 'AI 人工智慧群島')).toBeFocused();
  const list = await browser.newPage();
  await withoutWebGL(list);
  await list.goto('/?island=region-ai');
  // The list takes over from the map once WebGL has proved missing; only then is the panel the one that stays.
  await expect(list.getByRole('status').filter({ hasText: '此裝置的 3D 場景無法使用' })).toBeVisible({ timeout: 20_000 });
  await list.locator('[data-subject-choice="ai-agents"]').focus();
  await list.keyboard.press('Enter');
  await expect(list.locator('[data-subject-back]')).toBeFocused();
  await list.keyboard.press('Escape');
  await expect(list.locator('[data-subject-choice="ai-agents"]')).toBeFocused();
  await list.keyboard.press('Escape');
  await expect(list).toHaveURL(/\/$/);
  await expect.poll(() => inside(list)).toBe(true);
  await list.close();
});

test('關掉面板、回到全景後，再點島會重新打開面板；點島上的地面不會丟掉已選的學科', async ({ page }) => {
  test.skip(phone(), '以滑鼠檢查');
  await load(page, '/?island=region-ai');
  await page.getByRole('button', { name: '關閉學科島清單' }).click();
  await page.getByRole('button', { name: '返回全景' }).click();
  await expect(subjects(page)).toHaveCount(0);
  await settledBoxes(page, '[data-map-place]');
  // The archipelago's own landmark, well above its name.
  const name = (await place(page, 'AI 人工智慧群島').boundingBox())!;
  await page.mouse.click(name.x + name.width / 2 - 30, name.y - 60);
  await expect(page).toHaveURL(/\?island=region-ai$/);
  await expect(page.getByRole('complementary', { name: AI_PLACE.aside })).toBeVisible();
  await subject(page, 'ai-agents').click();
  await expect(page).toHaveURL(/subject=ai-agents$/);
  await settledBoxes(page, '[data-map-subject]');
  const agents = (await subject(page, 'ai-agents').boundingBox())!;
  await page.mouse.click(agents.x + agents.width / 2 - 40, agents.y + 330);
  await page.waitForTimeout(300);
  await expect(page).toHaveURL(/subject=ai-agents$/);
});

// One test for each place to drag from, and one for the still map: every redraw is slow on a runner without a graphics card.
for (const on of ['學科名牌', '建築'] as const) test(`拖曳不會被當成點擊：在${on}上拖曳只旋轉地圖`, async ({ page }) => {
  test.skip(phone(), '以滑鼠檢查；觸控的旋轉由同一個控制器處理');
  await load(page, '/?island=region-ai');
  await expect(subjects(page)).toHaveCount(7, { timeout: 15_000 });
  await settledBoxes(page, '[data-map-subject]');
  const name = (await subject(page, 'ai-agents').boundingBox())!, x = name.x + name.width / 2;
  // On the name, or on the dome under it.
  const y = on === '學科名牌' ? name.y + name.height / 2 : name.y + name.height + 90;
  await page.mouse.move(x, y); await page.mouse.down(); await page.mouse.move(x - 60, y, { steps: 6 }); await page.mouse.up();
  await settledBoxes(page, '[data-map-subject]');
  await expect(page).toHaveURL(/\?island=region-ai$/);
  expectApart(await settledBoxes(page, '[data-map-subject]'));
  await page.reload();
  await expect(subjects(page)).toHaveCount(7, { timeout: 15_000 });
  await settledBoxes(page, '[data-map-subject]');
  // Without the drag, the same place opens its subject.
  await page.mouse.click(x, y);
  await expect(page).toHaveURL(/subject=ai-agents$/);
});

/**
 * Turns the wheel until `done`, at most 20 times, a drawn frame apart: a turn zooms from the zoom the last frame left, so turns
 * within one slow frame count as one. No more turns than it takes, as each is a redraw.
 */
async function wheelUntil(page: Page, by: number, done: () => Promise<boolean>) {
  for (let i = 0; i < 20 && !await done(); i++) {
    await page.mouse.wheel(0, by);
    await page.evaluate(() => new Promise<void>(resolve => requestAnimationFrame(() => requestAnimationFrame(() => resolve()))));
  }
}
/** The map's opening view, zoomed in on the mother island with the wheel until its subjects have names. */
async function zoomedIn(page: Page) {
  await load(page);
  await settledBoxes(page, '[data-map-place]');
  // The wheel zooms in on what is under the pointer: here the mother island, whose name hangs just below it.
  const name = (await place(page, '基礎程式島').boundingBox())!;
  await page.mouse.move(name.x + name.width / 2 + 40, name.y - 90);
  await wheelUntil(page, -240, async () => await subjects(page).count() === 5);
  await expect(subjects(page)).toHaveCount(5, { timeout: 15_000 });
}
test('語意縮放：不選島只放大，也會出現學科名稱；縮回就收起', async ({ page }) => {
  test.skip(phone(), '以滾輪檢查');
  // Each turn of the wheel is a redraw of the whole map, and they cannot be split over tests: up to 40 s on a slow runner.
  test.setTimeout(90_000);
  await zoomedIn(page);
  await expect(page).toHaveURL(/\/$/);
  await wheelUntil(page, 240, async () => await subjects(page).count() === 0);
  await expect(subjects(page)).toHaveCount(0, { timeout: 15_000 });
});

test('語意縮放：放大停下來之後，地圖不再重畫', async ({ page }) => {
  test.skip(phone(), '以滾輪檢查');
  // Each turn of the wheel is a redraw of the whole map, and they cannot be split over tests: up to 40 s on a slow runner.
  test.setTimeout(90_000);
  await zoomedIn(page);
  // Once it has come to rest a still map draws nothing (Reduced Motion: no boats).
  await settledBoxes(page, '[data-map-subject]');
  await page.waitForTimeout(1000);
  await page.evaluate(() => {
    const w = window as unknown as { __draws: number }, gl = WebGL2RenderingContext.prototype as unknown as Record<string, (...args: unknown[]) => unknown>;
    w.__draws = 0;
    for (const name of ['drawElements', 'drawArrays', 'drawElementsInstanced', 'drawArraysInstanced']) { const draw = gl[name]; gl[name] = function (...args) { w.__draws++; return draw.apply(this, args); }; }
  });
  await page.waitForTimeout(600);
  expect(await page.evaluate(() => (window as unknown as { __draws: number }).__draws), '停下來之後不再重畫').toBe(0);
});

base('減少動態效果：聚焦直接到位，學科名稱照樣出現，地圖停下來', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'reduce' });
  // The map's own draw calls: a screenshot also has the panel's blur, which may be composed again a shade (1/255) apart.
  await page.addInitScript(() => {
    const gl = WebGL2RenderingContext.prototype as unknown as Record<string, (...a: unknown[]) => unknown>, count = window as unknown as { draws: number };
    count.draws = 0;
    for (const name of ['drawElements', 'drawArrays', 'drawElementsInstanced', 'drawArraysInstanced']) { const draw = gl[name]; gl[name] = function (this: unknown, ...a) { count.draws++; return draw.apply(this, a); }; }
  });
  const draws = () => page.evaluate(() => (window as unknown as { draws: number }).draws);
  await load(page, '/?island=region-ai');
  await expect(subjects(page)).toHaveCount(7, { timeout: 15_000 });
  await settledBoxes(page, '[data-map-subject]');
  await page.waitForTimeout(500);
  const first = await draws();
  expect(first).toBeGreaterThan(0);
  await page.waitForTimeout(1500);
  expect(await draws()).toBe(first);
});

base('沒有 WebGL：清單一樣能走到學科、單元與課程', async ({ page }) => {
  await withoutWebGL(page);
  await page.goto('/?island=region-ai');
  await expect(page.getByRole('status').filter({ hasText: '此裝置的 3D 場景無法使用' })).toBeVisible({ timeout: 20_000 });
  await page.getByRole('button', { name: /生成式 AI 島/ }).click();
  await expect(page.getByRole('heading', { name: '生成式 AI 島' })).toBeVisible();
  await expect(page.getByRole('link', { name: /開始學習.*GEN01/ })).toBeVisible();
  await chooseIsland(page, '基礎程式島').click();
  await expect(page.getByRole('region', { name: '基礎程式島教材入口' }).getByRole('link', { name: /程式與演算法入門/ })).toBeVisible();
});

test('互動實驗島：三座地標各是一類實驗，點選後列出該類的實驗，返回回到整座島', async ({ page }) => {
  await load(page, '/?island=labs');
  const panel = page.getByRole('complementary', { name: '互動實驗島實驗清單' });
  await expect(subject(page, 'labs-2')).toHaveText('搜尋與排序', { timeout: 30_000 });
  await settledBoxes(page, '[data-map-subject]');
  await press(page, subject(page, 'labs-2'));
  await expect(page).toHaveURL(/island=labs&subject=labs-2$/);
  await expect(panel.getByRole('heading', { name: '搜尋與排序' })).toBeVisible();
  await expect(panel.locator('a[href^="/learn/"]')).toHaveCount(2);
  await expect(panel.locator('a[href="/learn/binary-search"]')).toBeVisible();
  await press(page, panel.locator('[data-subject-back]'));
  await expect(panel.locator('a[href^="/learn/"]')).toHaveCount(6);
});
