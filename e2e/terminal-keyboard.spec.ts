import { test, expect, type Locator, type Page } from '@playwright/test';

/*
 * 2026-12-17, found on the iOS simulator: with the on-screen keyboard open, a command's output was above what could be seen. The
 * terminal's first lines stood at the top of its 240 px screen (320 px in the lab), the input row below it, and only the input row
 * stayed in view. No browser here has an on-screen keyboard, so these tests put a stand-in for window.visualViewport on the page:
 * the keyboard is a height, and what is visible ends above it. It follows Chrome on Android, where the page's own window keeps its
 * height and its menu bar stays at the top. How iOS counts is in tests/keyboard-view.test.ts; a real phone was not used.
 */
const VISIBLE = 300; // what is left above the keyboard: about an iPhone SE, the shortest phone we look at
const PAGES = [
  { name: '終端機課', path: '/curriculum/linux-overview-and-distributions', first: 'uname -a', long: 'cat /etc/os-release' },
  { name: '終端機實驗室', path: '/learn/linux-terminal', first: 'cat README.txt', long: 'help' },
];
const terminal = (page: Page) => page.locator('div:has(> [role=log])').first();

async function open(page: Page, path: string) {
  await page.addInitScript(() => {
    const at = Object.assign(new EventTarget(), { keyboard: 0, offsetTop: 0, offsetLeft: 0, scale: 1 });
    Object.defineProperties(at, { height: { get: () => document.documentElement.clientHeight - at.keyboard }, width: { get: () => innerWidth }, pageTop: { get: () => scrollY + at.offsetTop }, pageLeft: { get: () => 0 } });
    Object.defineProperty(window, 'visualViewport', { value: at });
  });
  await page.goto(path);
  const input = terminal(page).locator('form input');
  await expect(input).toBeEnabled(); await input.focus();
  return input;
}
/** The keyboard opens, and the browser brings the focused input to the middle of what is left, as phones do. */
async function keyboard(page: Page) {
  await page.evaluate(visible => {
    const v = visualViewport as VisualViewport & { keyboard: number }, form = document.activeElement!.closest('form')!.getBoundingClientRect();
    v.keyboard = document.documentElement.clientHeight - visible; scrollBy({ top: (form.top + form.bottom - visible) / 2, behavior: 'instant' });
    v.dispatchEvent(new Event('resize')); v.dispatchEvent(new Event('scroll'));
  }, VISIBLE);
}
/** Where things are: the menu bar's bottom, the last command's line, the last line of output and the input row. */
const places = (page: Page) => terminal(page).evaluate(box => {
  const log = box.querySelector('[role=log]')!, commands = log.querySelectorAll('[data-kind=cmd]'), at = (e: Element) => { const r = e.getBoundingClientRect(); return { top: Math.round(r.top), bottom: Math.round(r.bottom) }; };
  const bar = document.querySelector('[aria-controls=site-sidebar]')!.parentElement!;
  return { bar: Math.round(bar.getBoundingClientRect().bottom), command: at(commands[commands.length - 1] ?? log.firstElementChild!), last: at(log.lastElementChild!), form: at(box.querySelector('form')!), log: at(log), inLog: Math.round(log.scrollTop), page: Math.round(scrollY) };
});
const settle = (page: Page) => page.evaluate(() => new Promise<void>(done => requestAnimationFrame(() => requestAnimationFrame(() => done()))));
async function run(page: Page, command: string) {
  await page.keyboard.type(command); await page.keyboard.press('Enter');
  await expect(terminal(page).locator('[data-kind=cmd]').last()).toContainText(command); await settle(page);
}
/** A command without a key press: for a typed key, the browser itself brings the focused field into view. */
async function send(page: Page, input: Locator, command: string) {
  await input.evaluate((e: HTMLInputElement, value) => { Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, 'value')!.set!.call(e, value); e.dispatchEvent(new Event('input', { bubbles: true })); }, command);
  await input.evaluate((e: HTMLInputElement) => e.form!.requestSubmit());
  await expect(terminal(page).locator('[data-kind=cmd]').last()).toContainText(command); await settle(page);
}

for (const { name, path, first, long } of PAGES) test.describe(name, () => {
  test.describe('開著螢幕鍵盤', () => {
    test.beforeEach(({ isMobile }) => test.skip(!isMobile, '桌面沒有螢幕鍵盤'));

    test('第一個指令：輸入的那一行、全部的輸出與輸入列都看得到', async ({ page }) => {
      await open(page, path); await keyboard(page);
      await run(page, first);
      const at = await places(page);
      expect(at.command.top, '指令沒有被上面的選單列蓋住').toBeGreaterThanOrEqual(at.bar); expect(at.last.bottom).toBeLessThanOrEqual(at.form.top); expect(at.form.bottom, '輸入列在鍵盤上方').toBeLessThanOrEqual(VISIBLE);
      await run(page, 'pwd');
      const next = await places(page);
      expect(next.command.top).toBeGreaterThanOrEqual(next.bar); expect(next.form.bottom).toBeLessThanOrEqual(VISIBLE); expect(next.page, '已經看得到，就不再移動頁面').toBe(at.page);
    });

    test('輸出比畫面長：看得到最後幾行與輸入列', async ({ page }) => {
      await open(page, path); await keyboard(page);
      await run(page, long); await run(page, long);
      const at = await places(page);
      expect(at.last.top).toBeGreaterThanOrEqual(at.bar); expect(at.last.bottom).toBeLessThanOrEqual(at.form.top); expect(at.form.bottom).toBeLessThanOrEqual(VISIBLE);
    });

    test('輸入列在鍵盤後面：只移動到剛好露出來', async ({ page }) => {
      const input = await open(page, path); await keyboard(page);
      await page.evaluate(visible => scrollBy({ top: document.activeElement!.closest('form')!.getBoundingClientRect().bottom - visible - 60, behavior: 'instant' }), VISIBLE);
      expect((await places(page)).form.bottom).toBe(VISIBLE + 60);
      await send(page, input, 'pwd');
      expect((await places(page)).form.bottom).toBe(VISIBLE);
    });

    test('往上看之前的輸出或題目時，位置不會被搶走', async ({ page }) => {
      await open(page, path); await keyboard(page);
      for (let i = 0; i < 3; i++) await run(page, long);
      await terminal(page).getByRole('log').evaluate(e => { e.scrollTop = 20; }); await page.evaluate(() => scrollBy({ top: -90, behavior: 'instant' })); await settle(page);
      const before = await places(page); expect(before.inLog).toBe(20);
      for (const size of [340, 0]) { // the keyboard grows by a row of suggestions, then closes
        await page.evaluate(size => { const v = visualViewport as VisualViewport & { keyboard: number }; v.keyboard = size; for (const type of ['resize', 'scroll']) v.dispatchEvent(new Event(type)); }, size); await settle(page);
      }
      const after = await places(page);
      expect([after.page, after.inLog]).toEqual([before.page, before.inLog]);
    });
  });

  test('沒有螢幕鍵盤：執行指令不會移動頁面；桌面的第一行仍在最上面', async ({ page, isMobile }) => {
    const input = await open(page, path); await settle(page);
    const before = await places(page);
    await send(page, input, first);
    const after = await places(page);
    expect(after.page).toBe(before.page);
    if (!isMobile) { expect(before.last.top - before.log.top, '桌面：從最上面開始').toBe(12); expect(after.command.top, '第一個指令接在歡迎文字下面').toBe(before.last.bottom); }
  });
});
