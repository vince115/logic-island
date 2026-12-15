import { test, expect, type Page } from '@playwright/test';
import { chromiumOnly, isSiteConsoleError, isSitePageError, trackNavigation } from './browser-input';
import { curriculum, lessons } from '@/content/curriculum';
import { EXERCISE_LOADING, QUIZ_LOADING } from '@/components/curriculum/hydration-gate';
import { TERMINAL_LAB_LOADING } from '@/components/labs/terminal-lab';
import { moduleNames, WEB_LIMITS, type WebExercise } from '@/lib/webcode/lesson';

/*
 * FIX-HYDRATION (2026-12-12): exercises and the quiz are rendered on the server; until React has attached to them a
 * press or an answer was lost, a quiz was submitted by the browser, and text typed into an editor was put back to the
 * starter (so FE15's reference answer, typed right after `load`, was checked as the starter). Now every control is
 * disabled until then, described by a note (hydration-gate.tsx). The code a box needs is held at the network:
 * - FE15 (web-code, in the lesson's own bundle) and its quiz: everything disabled with the notes; once loaded, the
 *   editors take the reference answer (fill waits for them), 「檢查」 passes it, and 「提交答案」 is the quiz's own;
 * - an SQL exercise (its own chunk, next/dynamic): disabled with the note, then it checks a query.
 * - the terminal lab (/learn/linux-terminal, its own chunk): the field is off, so Enter cannot make the browser submit the
 *   form, which loaded the page again and lost the command; then it runs one.
 * page.route stops a chunk the page has already preloaded only in Chromium (CROSS_BROWSER_ACCEPTANCE §4.2).
 */
const fe15 = lessons.find(l => l.lessonId === 'FE15')!, web = curriculum.contents.FE15!.webCode!.exercises;
const tests = web.find(x => x.id === 'fe15-x-tests')!;
const sqlLesson = lessons.find(l => curriculum.contents[l.lessonId]!.sql?.exercises.length)!;
const sqlExercise = curriculum.contents[sqlLesson.lessonId]!.sql!.exercises[0];
/** Strings only these boxes' code has: a web-code exercise's hidden-check line, the SQL checker's verdict. */
const WEB_MARK = '隱藏的檢查：換一份頁面資料', SQL_MARK = '全部通過：你的查詢在每組資料上都得到正確結果';
/** TERMINAL-LAZY: and a string only the terminal lab's code has. */
const LAB_MARK = '輸入 help 查看指令，或從下方的練習任務開始';
const checkTime = (exercise: WebExercise) => WEB_LIMITS.timeoutMs * (1 + (exercise.variants?.length ?? 0));

function watch(page: Page) {
  const errors: string[] = [];
  trackNavigation(page);
  page.on('console', m => { if (isSiteConsoleError(page, m)) errors.push(`console: ${m.text()}`); });
  page.on('pageerror', e => { if (isSitePageError(page, e)) errors.push(`pageerror: ${e.message}`); });
  return errors;
}
/** Holds every script that has `mark` until release() (and at least until the checks have run). */
async function hold(page: Page, mark: string) {
  let release!: () => void, held = 0;
  const released = new Promise<void>(r => { release = r; });
  await page.route('**/*.js', async route => {
    const response = await route.fetch();
    if ((await response.text()).includes(mark)) { held++; await released; }
    await route.fulfill({ response });
  });
  return { release, held: () => held };
}

test('FE15 載入很慢：載入前編輯器、按鈕與觀念測驗都停用並說明原因；載入後參考解答通過，測驗由網站自己處理', async ({ page }) => {
  chromiumOnly(page, 'page.route 攔下已預先載入的 chunk');
  test.setTimeout(120_000);
  const errors = watch(page);
  const gate = await hold(page, WEB_MARK);
  const box = page.locator(`[data-web-exercise="${tests.id}"]`);
  const editors = moduleNames(tests.starter).map(name => box.getByRole('textbox', { name: `${tests.title}：${name}`, exact: true }));
  const check = box.getByRole('button', { name: '檢查' }), quiz = page.locator('#quiz');
  try {
    // Waiting for `load` would wait for the held chunk.
    await page.goto(`/curriculum/${fe15.slug}`, { waitUntil: 'domcontentloaded' });
    await expect(check).toBeVisible();
    await expect.poll(gate.held, { message: 'the web-code chunk is being held' }).toBeGreaterThan(0);
    for (const editor of editors) { await expect(editor).toBeDisabled(); await expect(editor).not.toBeEditable(); }
    await expect(check).toBeDisabled();
    await expect(page.getByText(EXERCISE_LOADING)).toHaveCount(web.length);
    // The note is for screen readers; what one sees is the bar at the bottom of the window (CLICK-LOST-A).
    await expect(box.getByText(EXERCISE_LOADING)).toHaveCount(1);
    await expect(box.locator('[data-loading-bar]')).toBeInViewport();
    await expect(box.locator('fieldset[data-hydration-gate]')).toHaveAccessibleDescription(EXERCISE_LOADING);
    // The quiz: every question and 「提交答案」 disabled, described by the quiz's note.
    await expect(quiz.getByText(QUIZ_LOADING)).toHaveCount(1);
    await expect(quiz.locator('[data-loading-bar]')).toBeInViewport();
    await expect(quiz.getByRole('radio').and(page.locator(':enabled'))).toHaveCount(0);
    await expect(quiz.getByRole('button', { name: '提交答案' })).toBeDisabled();
    await expect(quiz.locator('fieldset').first()).toHaveAccessibleDescription(QUIZ_LOADING);
  } finally {
    gate.release();
  }
  // Loaded: the notes are gone; the reference answer is typed (fill waits until the editors are enabled) and passes.
  await expect(check).toBeEnabled({ timeout: 60_000 });
  await expect(page.getByText(EXERCISE_LOADING)).toHaveCount(0);
  await expect(page.getByText(QUIZ_LOADING)).toHaveCount(0);
  for (const name of moduleNames(tests.starter))
    await box.getByRole('textbox', { name: `${tests.title}：${name}`, exact: true }).fill(tests.solution.modules![name]);
  await check.click();
  await expect(box.getByText('全部通過。')).toBeVisible({ timeout: checkTime(tests) });
  // The quiz is the site's: submitting with no answers says so, and the page is not submitted (no query, same page).
  const url = page.url();
  await quiz.getByRole('button', { name: '提交答案' }).click();
  await expect(quiz.getByRole('status')).toHaveText('還有題目沒有作答。');
  expect(page.url()).toBe(url);
  await page.unrouteAll({ behavior: 'wait' });
  expect(errors, 'Console 與未捕捉錯誤').toEqual([]);
});

test('SQL 練習的程式載入很慢：載入前輸入框與按鈕停用並說明原因；載入後可以檢查', async ({ page }) => {
  chromiumOnly(page, 'page.route 攔下已預先載入的 chunk');
  test.setTimeout(90_000);
  const errors = watch(page);
  const gate = await hold(page, SQL_MARK);
  const article = page.locator('main').getByRole('article', { name: sqlExercise.title, exact: true });
  const input = article.getByRole('textbox', { name: '你的 SQL' }), check = article.getByRole('button', { name: '檢查答案' });
  try {
    await page.goto(`/curriculum/${sqlLesson.slug}`, { waitUntil: 'domcontentloaded' });
    await expect(check).toBeVisible();
    await expect.poll(gate.held, { message: 'the SQL chunk is being held' }).toBeGreaterThan(0);
    await expect(input).toBeDisabled();
    await expect(check).toBeDisabled();
    await expect(article.getByText(EXERCISE_LOADING)).toHaveCount(1);
    await expect(article.locator('[data-loading-bar]')).toBeInViewport();
  } finally {
    gate.release();
  }
  await expect(check).toBeEnabled({ timeout: 60_000 });
  await expect(article.getByText(EXERCISE_LOADING)).toHaveCount(0);
  await input.fill('SELECT 1;');
  await check.click();
  await expect(article.locator('[aria-live="polite"]').first()).not.toBeEmpty({ timeout: 30_000 });
  await page.unrouteAll({ behavior: 'wait' });
  expect(errors, 'Console 與未捕捉錯誤').toEqual([]);
});

test('終端機實驗的程式載入很慢：載入前輸入框與按鈕停用並說明原因，按 Enter 不會重新載入頁面；載入後可以執行指令', async ({ page }) => {
  chromiumOnly(page, 'page.route 攔下已預先載入的 chunk');
  test.setTimeout(90_000);
  const errors = watch(page);
  const gate = await hold(page, LAB_MARK);
  const input = page.getByRole('textbox', { name: /^輸入指令/ }), run = page.getByRole('button', { name: '執行', exact: true });
  const loads: string[] = [];
  page.on('request', r => { if (r.isNavigationRequest() && r.frame() === page.mainFrame()) loads.push(r.url()); });
  try {
    await page.goto('/learn/linux-terminal', { waitUntil: 'domcontentloaded' });
    await expect(run).toBeVisible();
    await expect.poll(gate.held, { message: 'the lab chunk is being held' }).toBeGreaterThan(0);
    await run.click({ force: true });
    await input.focus();
    await page.keyboard.type('pwd');
    await page.keyboard.press('Enter');
    await expect(input).toBeDisabled();
    await expect(run).toBeDisabled();
    await expect(page.getByRole('button', { name: '重設環境' })).toBeDisabled();
    await expect(page.locator('main fieldset[data-hydration-gate]')).toHaveAccessibleDescription(TERMINAL_LAB_LOADING);
    await expect(page.getByRole('log', { name: '終端機輸出' })).toHaveText(TERMINAL_LAB_LOADING);
  } finally {
    gate.release();
  }
  await expect(input).toBeEnabled({ timeout: 60_000 });
  await expect(page.getByText(TERMINAL_LAB_LOADING)).toHaveCount(0);
  await input.fill('mkdir projects');
  await input.press('Enter');
  await input.fill('cd projects');
  await input.press('Enter');
  await expect(input).toHaveAccessibleName('輸入指令（目前位置 ~/projects）');
  expect(loads, '頁面只載入一次').toHaveLength(1);
  await page.unrouteAll({ behavior: 'wait' });
  expect(errors, 'Console 與未捕捉錯誤').toEqual([]);
});
