import { expect, test, type Locator, type Page, type Route } from '@playwright/test';
import { lessons } from '@/content/curriculum';
import { record } from './requests';
import { openLists } from './support/catalog';

/*
 * PRESS-KEPT (2026-12-16): a lesson followed by a link shows 「…正在載入…」 where a part will be, until the part's file is there.
 * The part is higher than those words (a case exercise by 421 px and more, the terminal lab by 931), so what is below goes
 * down, and someone who was holding a button there just then let go of something else: the press did nothing.
 *
 * Nothing here is left to chance: the files are held at the network, the button goes down, the files are let through, the
 * parts are there, the button goes up. What must happen is what the press is for, not just a click event.
 */
const at = (id: string) => `/curriculum/${lessons.find(l => l.lessonId === id)!.slug}`, LAB = '/learn/linux-terminal';
/** What stands for a part on its way: the lessons' parts and the lab's, the case exercises and their explorers. */
const waiting = (page: Page) => page.locator('main p').filter({ hasText: /^(終端機|部署紀錄|部署模擬|監控儀表板|日誌檢視|追蹤檢視|SLO 圖表|斷詞探索器|取樣探索器|向量空間|練習|探索器)正在載入…/ });

/** Every time the page itself asked the window to scroll, whoever asked. The browser's own scroll anchoring does not ask. */
const scrolled = (page: Page) => page.evaluate(() => (window as unknown as { asked: number[] }).asked);

/** Follows the link to `path`, with every script it asks for from then on held: release() lets them all through, release(1) the first of them. */
async function followHeld(page: Page, path: string) {
  await page.addInitScript(() => { const asked: number[] = [], by = window.scrollBy as (to: ScrollToOptions) => void; Object.assign(window, { asked, scrollBy: (to: ScrollToOptions) => { asked.push(to.top!); by.call(window, to); } }); });
  const { asked, settled } = record(page.context());
  await page.goto(path === LAB ? '/learn' : '/curriculum');
  if (path !== LAB) await openLists(page, lessons.find(l => path === `/curriculum/${l.slug}`)!.islandId);
  const link = page.locator(`main a[href="${path}"]`).first(); await link.scrollIntoViewIfNeeded();
  // The page itself has been fetched ahead, with its scripts: held back, it would not be shown at all. What is asked for after the press is its parts'.
  await expect.poll(() => asked(path), { message: '那一頁的資料已經先取' }).toBe(true); await settled(page);
  const held: Route[] = []; let open = false;
  await page.route('**/_next/static/**/*.js', route => { if (open) return route.continue(); held.push(route); });
  await link.click(); await expect(page).toHaveURL(path); await expect(waiting(page).first()).toBeVisible();
  return async (n = Infinity) => { open = n === Infinity; await Promise.all(held.splice(0, n).map(route => route.continue())); return held.length; };
}
/** Holds the button down on `control`, `edge` of the window, while `meanwhile` happens; returns how far it was moved from under the pointer. */
async function hold(page: Page, control: Locator, edge: 'center' | 'end', meanwhile: () => Promise<void>) {
  // Firefox goes back to a whole pixel of the screen one frame after it scrolled, with or without a press: the place is taken once it stays.
  await control.evaluate(async (x, block) => {
    x.scrollIntoView({ block, behavior: 'instant' });
    for (let y = NaN; y !== scrollY;) { y = scrollY; for (let i = 0; i < 2; i++) await new Promise(requestAnimationFrame); }
  }, edge);
  const before = (await control.boundingBox())!;
  await page.mouse.move(before.x + Math.min(20, before.width / 2), before.y + before.height / 2); await page.mouse.down();
  await meanwhile();
  const after = (await control.boundingBox())!; await page.mouse.up();
  return Math.abs(after.y - before.y);
}

type Case = { name: string; path: string; control: (page: Page) => Locator; edge: 'center' | 'end'; did: (page: Page, control: Locator) => Promise<void> };
const opened = async (_: Page, summary: Locator) => { await expect(summary.locator('xpath=..')).toHaveAttribute('open', ''); };
/** The first 「提示」 after a part that is on its way, which is right above it in the window. */
const hints = (page: Page) => page.locator('main summary').filter({ hasText: /^提示/ }).first();
const CASES: Case[] = [
  { name: 'SA01 個案練習下面的「提示」', path: at('SA01'), control: hints, edge: 'end', did: opened },
  { name: 'MIS10 個案的探索器與練習下面的「提示」', path: at('MIS10'), control: hints, edge: 'end', did: opened },
  { name: 'LNX02 終端機練習下面的「提示」', path: at('LNX02'), control: hints, edge: 'end', did: opened },
  { name: 'CICD11 DevOps 探索器與練習下面的「我已讀完本課內容」', path: at('CICD11'), edge: 'center', control: page => page.getByRole('button', { name: '我已讀完本課內容' }),
    did: async (_, button) => { await expect(button).toHaveCount(0); } },
  { name: 'LLM01 語言模型練習下面的「提示」', path: at('LLM01'), control: hints, edge: 'end', did: opened },
  { name: '終端機實驗頁下面的課程連結', path: LAB, control: page => page.locator('main').getByRole('link', { name: '容器與 Docker' }).first(), edge: 'end', did: async page => { await expect(page).not.toHaveURL(LAB); } },
];

test.describe('PRESS-KEPT：按著的時候，上面的部分載入完成', () => {
  for (const { name, path, control, edge, did } of CASES) test(`${name}：留在手指下，放開後有作用`, async ({ page }) => {
    const release = await followHeld(page, path), it = control(page);
    const moved = await hold(page, it, edge, async () => { await release(); await expect(waiting(page)).toHaveCount(0); });
    await did(page, it); expect(moved).toBeLessThanOrEqual(1);
  });

  test('按著的時候按鈕被往下推兩次（先多一段內容，再載入完成）：兩次都補回來', async ({ page }) => {
    // No lesson has two parts of different files in view above one button, so the first push is put there by the test.
    const release = await followHeld(page, at('SA01')), it = hints(page);
    const moved = await hold(page, it, 'end', async () => {
      await waiting(page).first().evaluate(x => { const more = document.createElement('p'); more.style.height = '120px'; x.before(more); });
      await release(); await expect(waiting(page)).toHaveCount(0);
    });
    await opened(page, it); expect(moved).toBeLessThanOrEqual(1); expect((await scrolled(page)).length).toBeGreaterThanOrEqual(2);
  });

  // The parts are above the window: there the browser's scroll anchoring keeps the place, and nothing may be added to it.
  test('按著的時候分兩次載入完成，都在畫面上方：瀏覽器自己補，不會補兩次', async ({ page }) => {
    const release = await followHeld(page, at('CICD15')), read = page.getByRole('button', { name: '我已讀完本課內容' }), left = [await waiting(page).count()];
    const moved = await hold(page, read, 'center', async () => {
      // One file after another: this lesson's terminal and its explorers do not come in the same ones.
      for (let files = 1; files;) { files = await release(1); await page.waitForTimeout(150); left.push(await waiting(page).count()); }
      await release(); await expect(waiting(page)).toHaveCount(0);
    });
    expect(new Set(left).size, `還在載入的部分：${left.join(' → ')}`).toBeGreaterThanOrEqual(3);
    await expect(read).toHaveCount(0); expect(moved).toBeLessThanOrEqual(1);
  });

  test('放開之後才載入完成：不捲動，按下去的結果還在', async ({ page }) => {
    const release = await followHeld(page, at('SA01')), it = hints(page);
    await hold(page, it, 'end', async () => {}); await opened(page, it);
    await release(); await expect(waiting(page)).toHaveCount(0);
    await opened(page, it); expect(await scrolled(page)).toEqual([]);
  });

  test('手指正在滑動頁面：不被打斷，也不多捲', async ({ page, isMobile }) => {
    test.skip(!isMobile || page.context().browser()?.browserType().name() !== 'chromium', '真的觸控滑動只有 Chromium 的 DevTools 通道送得出來');
    const release = await followHeld(page, at('SA01')), it = hints(page), finger = await page.context().newCDPSession(page);
    await it.evaluate(x => x.scrollIntoView({ block: 'end', behavior: 'instant' }));
    const box = (await it.boundingBox())!, x = box.x + 20, y = box.y + box.height / 2, start = await page.evaluate(() => scrollY);
    const to = (type: 'touchStart' | 'touchMove', up: number) => finger.send('Input.dispatchTouchEvent', { type, touchPoints: [{ x, y: y - up }] });
    await to('touchStart', 0); for (let up = 10; up <= 100; up += 10) await to('touchMove', up);
    const halfway = await page.evaluate(() => scrollY); expect(halfway - start).toBeGreaterThan(50);
    await release(); await expect(waiting(page)).toHaveCount(0);
    for (let up = 110; up <= 200; up += 10) await to('touchMove', up);
    await finger.send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] });
    expect(await page.evaluate(() => scrollY) - halfway, '後半段也是手指滑多少就捲多少').toBeGreaterThanOrEqual(95);
    expect(await scrolled(page)).toEqual([]); await expect(it.locator('xpath=..')).not.toHaveAttribute('open');
  });

  for (const key of ['Space', 'Enter']) test(`用鍵盤按著 ${key}：放開後有作用，焦點不動`, async ({ page }) => {
    const release = await followHeld(page, at('SA01')), it = hints(page);
    await it.evaluate(x => x.scrollIntoView({ block: 'end', behavior: 'instant' })); await it.focus(); await page.keyboard.down(key);
    await release(); await expect(waiting(page)).toHaveCount(0); await page.keyboard.up(key);
    await opened(page, it); await expect(it).toBeFocused(); expect(await scrolled(page)).toEqual([]);
  });
});
