import { expect, test, type Page } from '@playwright/test';
import { curriculum, lessons } from '@/content/curriculum';
import { WEB_FILE_LABELS } from '@/lib/webcode/lesson';
import { focusReady } from './browser-input';

/*
 * STEADY-REQUESTS (2026-12-16): a page that asks its server again and again (every 10 s here) adds a line to 「網路請求」
 * each time. The list used to grow by it, so everything below moved 23–48 px at every poll, for as long as the page was
 * open: a press at that moment could miss its button. The list of such a page now has one height from its first line and
 * scrolls inside. The newest line is in view, unless the learner has scrolled up to read: then the list stays there.
 */
const lesson = (id: string) => `/curriculum/${lessons.find(l => l.lessonId === id)!.slug}`;
/** What is below the list in its own preview and on the page: where it is now, from the top of the page. */
const below = (page: Page, list: string) => page.evaluate(name => {
  const ol = document.querySelector(`ol[aria-label="${name}"]`)!, place = ol.closest('[data-web-preview]')!, all = [...document.querySelectorAll('main h2, main h3, main button, main summary')];
  const after = all.filter(e => ol.compareDocumentPosition(e) & Node.DOCUMENT_POSITION_FOLLOWING), own = after.filter(e => place.contains(e));
  return { own: own.map(e => Math.round(e.getBoundingClientRect().top + scrollY)), last: Math.round(after.at(-1)!.getBoundingClientRect().top + scrollY) };
}, list);

for (const id of ['MOB01', 'MOB10', 'MOB13']) test(`${id}：每 10 秒輪詢的範例，兩次輪詢之後下面的內容沒有移動`, async ({ page }) => {
  test.setTimeout(90_000);
  await page.goto(lesson(id));
  const title = curriculum.contents[id as 'MOB01']!.webCode!.examples.find(e => /setInterval\(/.test([e.files.js, e.files.ts].join('\n')))!.title, name = `${title}：網路請求`;
  const list = page.getByRole('list', { name }), lines = list.getByRole('listitem');
  await expect(lines.first()).toContainText('200', { timeout: 30_000 });
  // The page has come to rest: MOB01 has an example that fails to connect on purpose, and its console came some ms after this first
  // answer and moved the end of the page by 74 px, once. That is the page loading, not a poll.
  let before = await below(page, name);
  await expect(async () => { before = await below(page, name); await page.waitForTimeout(1000); expect(await below(page, name)).toEqual(before); }).toPass({ timeout: 8000 });
  const asked = await lines.count();
  expect(before.own.length, '清單下面有東西可以量').toBeGreaterThan(0);
  for (const poll of [1, 2]) {
    await lines.nth(asked + poll - 1).waitFor({ timeout: 15_000 });
    await expect(lines.nth(asked + poll - 1)).toContainText('200');
    expect(await below(page, name), `第 ${poll} 次輪詢之後`).toEqual(before);
  }
});

/** MOB10's example, changed by the learner to ask every `ms` instead of every 10 s, with more lines than its list shows. */
async function asking(page: Page, ms: number) {
  await page.goto(lesson('MOB10'));
  const example = curriculum.contents.MOB10!.webCode!.examples.find(e => /setInterval\(/.test(e.files.js ?? ''))!, box = page.locator(`[data-web-example="${example.id}"]`);
  const fast = example.files.js!.replace('setInterval(ask, 10000)', `setInterval(ask, ${ms})`);
  expect(fast).not.toBe(example.files.js);
  await box.getByText('動手改這個範例').click();
  const editor = box.getByRole('textbox', { name: `${example.title}：${WEB_FILE_LABELS.js}` });
  await focusReady(editor);
  await editor.fill(fast);
  await box.getByRole('button', { name: '執行' }).click();
  const list = box.getByRole('region', { name: /請求紀錄/ }), lines = list.getByRole('listitem');
  await lines.nth(9).waitFor({ timeout: 20_000 });
  const view = () => list.evaluate(e => ({ top: Math.round(e.scrollTop), room: e.scrollHeight - e.clientHeight, left: Math.round(e.scrollHeight - e.clientHeight - e.scrollTop) }));
  return { list, lines, view };
}

test('輪詢的請求清單：最新一筆看得到；用鍵盤往上捲之後，新的請求不會把它拉回去', async ({ page }) => {
  const { list, lines, view } = await asking(page, 500);
  expect((await view()).room, '行數超過清單的高度').toBeGreaterThan(20);
  expect((await view()).left, '最新一筆在可以看到的範圍').toBeLessThanOrEqual(1);
  await list.focus();
  await page.keyboard.press('Home');
  await expect.poll(async () => (await view()).top).toBe(0);
  const seen = await lines.count();
  await lines.nth(seen + 2).waitFor();
  expect((await view()).top, '往上捲之後留在原地').toBe(0);
  await page.keyboard.press('End');
  await expect.poll(async () => (await view()).left).toBeLessThanOrEqual(1);
  const then = await lines.count();
  await lines.nth(then + 2).waitFor();
  expect((await view()).left, '回到底部之後繼續跟著最新一筆').toBeLessThanOrEqual(1);
});

// A line may come while the browser is scrolling. The list used to go to its new end then, which moved the place the browser was going
// to as well, and Home stopped a line (25 px) or more from the top. With a line every 50 ms that is no rare moment.
test('輪詢的請求清單：請求接連不斷時，每次按 Home 都到最上面，按 End 都到最新一筆，按 PageUp 就停在上面', async ({ page, browserName }) => {
  const { list, lines, view } = await asking(page, 50);
  await list.focus();
  for (let round = 1; round <= 10; round++) {
    await page.keyboard.press('Home');
    await expect.poll(async () => (await view()).top, `第 ${round} 次按 Home`).toBe(0);
    const seen = await lines.count();
    await lines.nth(seen + 2).waitFor();
    expect((await view()).top, `第 ${round} 次：留在最上面`).toBe(0);
    await page.keyboard.press('End');
    await expect.poll(async () => (await view()).left, `第 ${round} 次按 End`).toBeLessThanOrEqual(1);
    // The next key comes while the browser is still scrolling. In Chromium alone: WebKit stops PageDown's way down from the top for
    // Home neither in a plain box that gets longer, with no script that scrolls it; Firefox takes no more keys after three at once.
    if (browserName === 'chromium') {
      await page.keyboard.press('Home');
      await page.keyboard.press('PageDown');
      await page.keyboard.press('Home');
      await expect.poll(async () => (await view()).top, `第 ${round} 次：PageDown 之後馬上按 Home`).toBe(0);
      await page.keyboard.press('PageDown');
      await page.keyboard.press('End');
      await expect.poll(async () => (await view()).left, `第 ${round} 次：PageDown 之後馬上按 End`).toBeLessThanOrEqual(1);
    }
    await page.keyboard.press('PageUp');
    const then = await lines.count();
    await lines.nth(then + 5).waitFor();
    expect((await view()).left, `第 ${round} 次按 PageUp：沒有被拉回最新一筆`).toBeGreaterThan(100);
  }
});
