import { test, expect, type Locator, type Page } from '@playwright/test';
import { chromiumOnly, engineOf, isSiteConsoleError, isSitePageError, trackNavigation } from './browser-input';
import { curriculum, lessons } from '@/content/curriculum';
import { moduleNames, WEB_LIMITS } from '@/lib/webcode/lesson';

/*
 * FIX-FOCUS (2026-12-12): previews that run a page's tests, and checks, work in frames the learner is not in. Their
 * clicks, typing and dialogs took the keyboard focus of the whole window (what the learner typed went into a hidden
 * frame, Enter did not reach 「檢查」) and, in Chromium, scrolled the lesson page to the preview (FE15: some 20,000px, on
 * opening it). The rules of the frame itself are in tests/webcode-focus.test.ts; here: the lesson pages, as a learner
 * has them, while their previews are running.
 */
const hasTests = (modules?: Record<string, string>) => !!modules && Object.keys(modules).some(name => /\.test\.tsx?$/.test(name));
const testLessons = lessons.filter(l => JSON.stringify(curriculum.contents[l.lessonId]?.webCode ?? '').includes('.test.ts'));
const fe15 = lessons.find(l => l.lessonId === 'FE15')!, exercise = curriculum.contents.FE15!.webCode!.exercises.find(x => x.id === 'fe15-x-tests')!;
const quizItems = curriculum.contents.FE15!.quiz;
const checkTime = WEB_LIMITS.timeoutMs * (1 + (exercise.variants?.length ?? 0));

/**
 * Counts, from the first moment, each time the window loses the focus to a frame, and how far the page was scrolled.
 * Playwright's Firefox sends a window no blur event: there, each frame drawn is asked which element has the focus.
 */
async function watch(page: Page) {
  const errors: string[] = [];
  trackNavigation(page);
  page.on('console', m => { if (isSiteConsoleError(page, m)) errors.push(`console: ${m.text()}`); });
  page.on('pageerror', e => { if (isSitePageError(page, e)) errors.push(`pageerror: ${e.message}`); });
  await page.addInitScript(() => {
    if (window.top !== window) return;
    const seen = { taken: [] as string[], scrolled: 0 };
    (window as unknown as { __focus: typeof seen }).__focus = seen;
    let last: string | null = null;
    const inFrame = () => document.activeElement instanceof HTMLIFrameElement ? document.activeElement.title : null;
    window.addEventListener('blur', () => { last = inFrame(); seen.taken.push(last ?? '?'); });
    const look = () => { const now = inFrame(); if (now !== null && now !== last) seen.taken.push(now); last = now; requestAnimationFrame(look); };
    requestAnimationFrame(look);
    document.addEventListener('scroll', () => { seen.scrolled = Math.max(seen.scrolled, window.scrollY); });
  });
  return errors;
}
const seen = (page: Page) => page.evaluate(() => (window as unknown as { __focus: { taken: string[]; scrolled: number } }).__focus);
const results = (page: Page) => page.getByRole('status', { name: /：測試結果$/ });
/** Every preview with tests has run them. */
async function previewsDone(page: Page) {
  const panels = results(page);
  await expect(panels.first()).toBeVisible({ timeout: 30_000 });
  for (let i = 0; i < await panels.count(); i++) await expect(panels.nth(i)).toContainText(/\d+ 個測試/, { timeout: 60_000 });
}

test('有測試檔的課程都在清單裡', () => { expect(testLessons.map(l => l.lessonId)).toEqual(expect.arrayContaining(['FE12', 'FE15'])); expect(hasTests(exercise.starter.modules)).toBe(true); });

for (const lesson of testLessons) test(`${lesson.lessonId}：開啟後預覽在背景跑測試，頁面不會自己捲動，鍵盤焦點也不會被拿走`, async ({ page }) => {
  test.setTimeout(120_000);
  const errors = await watch(page);
  await page.goto(`/curriculum/${lesson.slug}`);
  await previewsDone(page);
  expect(await seen(page)).toEqual({ taken: [], scrolled: 0 });
  expect(errors, 'Console 與未捕捉錯誤').toEqual([]);
});

test('FE15：預覽在背景跑測試時一直打字，每個字都留在編輯器裡', async ({ page }) => {
  test.setTimeout(120_000);
  await watch(page);
  await page.goto(`/curriculum/${fe15.slug}`, { waitUntil: 'domcontentloaded' });
  const name = moduleNames(exercise.starter)[0], editor = page.locator(`[data-web-exercise="${exercise.id}"]`).getByRole('textbox', { name: `${exercise.title}：${name}`, exact: true });
  await editor.fill('');
  await editor.focus();
  let typed = '';
  for (let i = 0; i < 60; i++) { const word = `w${i} `; typed += word; await page.keyboard.type(word, { delay: 15 }); }
  await expect(editor).toHaveValue(typed);
  await expect(editor).toBeFocused();
  await previewsDone(page);
  expect((await seen(page)).taken).toEqual([]);
});

test('FE15，CPU 降速 6 倍：打完答案就用鍵盤按「檢查」，會開始檢查並全部通過，焦點一直在按鈕上', async ({ page }) => {
  chromiumOnly(page, 'CPU 降速用 DevTools 協定');
  test.setTimeout(240_000);
  await watch(page);
  const cdp = await page.context().newCDPSession(page);
  await cdp.send('Emulation.setCPUThrottlingRate', { rate: 6 });
  await page.goto(`/curriculum/${fe15.slug}`, { waitUntil: 'domcontentloaded' });
  const box = page.locator(`[data-web-exercise="${exercise.id}"]`), check = box.getByRole('button', { name: /^檢查/ });
  for (const name of moduleNames(exercise.starter))
    await box.getByRole('textbox', { name: `${exercise.title}：${name}`, exact: true }).fill(exercise.solution.modules![name], { timeout: 60_000 });
  await check.focus();
  const pressed = Date.now();
  await page.keyboard.press('Enter');
  // Whatever the verdict is, it is written down with the time it took (the limits are the product's; nothing is judged by
  // this number). Only 「全部通過」 is a pass: an unfinished check fails here like a wrong one, and says so.
  // waitFor, not expect(…).toBeVisible(): until it holds, Playwright's expect takes an accessibility snapshot of the whole
  // page at every look, on the thread the check needs. On this long page, slowed down 6 times, that alone made the check
  // two to three times as long, and run out of its 6 s on GitHub (docs/handoff/TESTING_STATUS.md, FIX-CHECK-TURNS).
  const verdict = box.getByText(/^(全部通過。|還沒通過：|沒有檢查完：\d+ 項)/);
  await verdict.waitFor({ timeout: 6 * checkTime });
  console.log(`FE15 檢查，CPU 降速 6 倍：按下後 ${Date.now() - pressed} ms ${await verdict.textContent()}`);
  await expect(verdict).toHaveText('全部通過。');
  await expect(check).toBeFocused();
  expect((await seen(page)).taken).toEqual([]);
});

// Safari on macOS goes to buttons and answers with Option+Tab; Tab alone goes from one text field to the next.
const tab = (page: Page) => engineOf(page) === 'webkit' ? 'Alt+Tab' : 'Tab';
/**
 * A learner's click into a field on the other side of a frame's edge. Playwright's Firefox gives the first click to the
 * frame, or to the page, and only the next to the field (so does a page with nothing but a field and a frame, 2026-12-12).
 */
const goInto = async (page: Page, field: Locator) => { await field.click(); if (engineOf(page) === 'firefox') await field.click(); };

test('FE15：預覽在背景跑測試時用鍵盤作答觀念測驗，每一題都選到', async ({ page }) => {
  test.setTimeout(120_000);
  await watch(page);
  await page.goto(`/curriculum/${fe15.slug}`, { waitUntil: 'domcontentloaded' });
  const quiz = page.locator('#quiz'), submit = quiz.getByRole('button', { name: '提交答案' });
  await expect(submit).toBeEnabled({ timeout: 60_000 });
  const questions = await quiz.getByRole('radio').evaluateAll(all => [...new Set(all.map(r => (r as HTMLInputElement).name))]);
  expect(questions).toHaveLength(quizItems.length);
  // As a person does: Space, then Tab to the next question. On a phone a question's wide code block is a stop of its own
  // (Chromium lets the keyboard scroll it), so Tab goes on until it reaches an answer or the button.
  const at = () => page.evaluate(() => { const el = document.activeElement as HTMLInputElement | null; return el?.type === 'radio' ? el.name : el?.tagName ?? ''; });
  await quiz.getByRole('radio').first().focus();
  for (const name of questions) {
    expect(await at()).toBe(name);
    await page.keyboard.press('Space');
    await page.keyboard.press(tab(page));
    if (await at() === 'PRE') await page.keyboard.press(tab(page));
  }
  expect(await quiz.getByRole('radio').evaluateAll(all => all.filter(r => (r as HTMLInputElement).checked).length)).toBe(questions.length);
  await expect(submit).toBeFocused();
  await page.keyboard.press('Enter');
  await expect(quiz.getByRole('status')).toContainText(`／${questions.length} 題`);
  // What a screen reader follows: the focus goes to the result that has just appeared, and stays there.
  await expect(quiz.getByRole('status')).toBeFocused();
  await previewsDone(page);
  await expect(quiz.getByRole('status')).toBeFocused();
  expect((await seen(page)).taken).toEqual([]);
});

test('FE15：Tab 與 Shift+Tab 照順序走；使用者自己點進預覽後照常操作，離開後焦點在課程頁', async ({ page }) => {
  test.setTimeout(120_000);
  const errors = await watch(page);
  await page.goto(`/curriculum/${fe15.slug}`);
  await previewsDone(page);
  const box = page.locator(`[data-web-exercise="${exercise.id}"]`), check = box.getByRole('button', { name: '檢查', exact: true });
  await check.focus();
  await page.keyboard.press(tab(page));
  await expect(check).not.toBeFocused();
  await page.keyboard.press(`Shift+${tab(page)}`);
  await expect(check).toBeFocused();
  expect((await seen(page)).taken).toEqual([]);
  // The learner goes into a preview: from now on the focus there is the browser's own, with its :focus styles.
  const preview = page.locator('iframe[title="第四關的成果：我的帳號：頁面預覽"]').contentFrame(), field = preview.getByRole('textbox').first();
  await goInto(page, field);
  await page.keyboard.press('ControlOrMeta+A');
  await page.keyboard.type('abc');
  await expect(field).toHaveValue('abc');
  expect(await field.evaluate(el => el.matches(':focus') && document.activeElement === el && document.hasFocus())).toBe(true);
  await page.keyboard.press(tab(page));
  await expect(preview.getByRole('button', { name: '儲存' })).toBeFocused();
  await page.keyboard.press(`Shift+${tab(page)}`);
  await expect(field).toBeFocused();
  // Its dialog: the focus goes in, Escape closes it, and the focus is back on the button that opened it.
  const opener = preview.getByRole('button', { name: '清除瀏覽紀錄' });
  await opener.focus();
  await page.keyboard.press('Enter');
  await expect(preview.getByRole('dialog')).toBeVisible();
  expect(await preview.locator('dialog').evaluate(d => d.contains(document.activeElement) && document.activeElement!.matches(':focus'))).toBe(true);
  await page.keyboard.press('Escape');
  await expect(preview.getByRole('dialog')).toHaveCount(0);
  await expect(opener).toBeFocused();
  // Back on the lesson page, and only the learner's own move left it.
  // (Into the editor: a click on a button does not focus it in Safari.)
  const editor = box.getByRole('textbox').first();
  await goInto(page, editor);
  await expect(editor).toBeFocused();
  expect((await seen(page)).taken).toEqual(['第四關的成果：我的帳號：頁面預覽']);
  expect(errors, 'Console 與未捕捉錯誤').toEqual([]);
});
