import { expect, test, type Locator, type Page } from '@playwright/test';
import { lessons } from '../src/content/curriculum';
import { WEB_FILE_LABELS } from '../src/lib/webcode/lesson';
import { settled } from './web-previews';

/*
 * WEBKIT-PREVIEW: what a learner reads when a page of theirs fails, in every browser. WebKit (this is Playwright's, not
 * an iPhone) told none of it: it hides the errors of a frame filled through `srcdoc` (P1-41), and in a frame out of view
 * it makes every nested timer after the tenth wait for a second, so FE12's tests ran out of time (P1-42).
 * The wording is each browser's own; its kind and its line are the same everywhere.
 */
const at = (id: string) => `/curriculum/${lessons.find(l => l.lessonId === id)!.slug}`;
const box = (page: Page, id: string) => page.locator(`[data-web-example="${id}"], [data-web-exercise="${id}"]`);
const errors = (of: Locator) => of.locator('[data-web-preview] [data-kind="error"]');
/** "Uncaught TypeError: some words of the browser's（script.js 第 3 行）" */
const uncaught = (kind: string, words: RegExp, line: number) => new RegExp(`^✕ Uncaught ${kind}: .*(${words.source}).*（script\\.js 第 ${line} 行）$`);

for (const [lesson, id, words, line] of [
  ['WEB08', 'web08-too-early', /null/, 3],
  ['WEB08', 'web08-x-debug', /null/, 3],
  ['FE02', 'fe02-x-find', /undefined/, 11],
] as const) test(`${id}：主控台顯示錯誤的種類、訊息與行號`, async ({ page }) => {
  await page.goto(at(lesson));
  await settled(page);
  await expect(errors(box(page, id))).toHaveText([uncaught('TypeError', words, line)]);
});

test('學習者自己寫錯時：載入時、計時器裡、點擊時與語法錯誤都看得到種類、訊息與行號', async ({ page }) => {
  await page.goto(at('WEB08'));
  const x = box(page, 'web08-x-debug'), js = x.getByRole('textbox', { name: `：${WEB_FILE_LABELS.js}` }), run = x.getByRole('button', { name: '執行' });
  await settled(page);
  for (const [code, expected] of [
    ['const a = 1;\nnotThere();', uncaught('ReferenceError', /notThere/, 2)],
    ["const a = 1;\nsetTimeout(() => {\n  notThere();\n}, 0);", uncaught('ReferenceError', /notThere/, 3)],
    ["addEventListener('load', () => {\n  const b = document.createElement('button');\n  b.onclick = () => {\n    notThere();\n  };\n  b.click();\n});", uncaught('ReferenceError', /notThere/, 4)],
    ["const a = 1;\nthrow new RangeError('自己丟的');", uncaught('RangeError', /自己丟的/, 2)],
    ['const a = 1;\nconst b = ;', uncaught('SyntaxError', /\S/, 2)],
  ] as const) {
    await js.fill(code);
    await run.click();
    await expect(errors(x), code).toHaveText([expected]);
  }
});

test('檢查答案時，也說得出頁面的錯誤是什麼', async ({ page }) => {
  await page.goto(at('WEB08'));
  const x = box(page, 'web08-x-debug');
  await settled(page);
  await x.getByRole('button', { name: '檢查' }).click();
  await expect(x.getByText('檢查用的頁面在主控台有錯誤：').locator('code')).toHaveText(/^Uncaught TypeError: .*null.*（script\.js 第 3 行）$/);
});

for (const id of ['fe12-ex-coupon', 'fe12-ex-reviews']) test(`${id}：三個測試都跑完並通過`, async ({ page }) => {
  await page.goto(at('FE12'));
  await settled(page);
  await expect(box(page, id).getByText(/^3 個測試：/)).toHaveText('3 個測試：3 個通過、0 個失敗');
  if (id === 'fe12-ex-reviews') await expect(box(page, id).getByText('GET /api/books/8/reviews').locator('..')).toContainText(/reviews → 500/);
});

test('每按一次「執行」是新的一頁，瀏覽器的「上一頁」仍然回到課程之前的那一頁', async ({ page }) => {
  await page.goto('/curriculum');
  await page.goto(at('WEB08'));
  await settled(page);
  const x = box(page, 'web08-x-debug'), js = x.getByRole('textbox', { name: `：${WEB_FILE_LABELS.js}` }), entries = await page.evaluate(() => history.length);
  for (const line of ['第一次', '第二次', '第三次']) {
    await js.fill(`console.log('${line}');`);
    await x.getByRole('button', { name: '執行' }).click();
    await expect(x.locator('[data-web-preview] [data-kind="log"]')).toContainText([line]);
  }
  expect(await page.evaluate(() => history.length)).toBe(entries);
  await page.goBack();
  await expect(page).toHaveURL(/\/curriculum\/?$/);
});
