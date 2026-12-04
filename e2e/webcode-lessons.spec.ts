import { test as base, expect, type Page } from '@playwright/test';
import { curriculum, lessons } from '@/content/curriculum';
import { fileKinds, isWebCheck, moduleNames, WEB_FILE_LABELS, WEB_SANDBOX, type WebExercise } from '@/lib/webcode/lesson';

/*
 * WEB-1: the web-code lessons on their pages, desktop and phone. An example's page runs in a sandboxed frame beside the
 * DOM outline and the console, and can be edited and run again; every exercise of every web-code lesson is checked
 * through the page itself (the starter does not pass, the reference solution does), so the path a learner takes is
 * verified end to end. Messages from the lesson frames (about:srcdoc) are the pages' own and do not count against the
 * site's console; an uncaught error in a frame must not surface as a page error at all.
 */
const test = base.extend<{ consoleGuard: void }>({
  consoleGuard: [async ({ page }, use) => {
    const errors: string[] = [];
    page.on('console', message => { if (message.type() === 'error' && message.location().url !== 'about:srcdoc') errors.push(message.text()); });
    page.on('pageerror', error => errors.push(error.message));
    await use();
    expect(errors, 'Console 與未捕捉錯誤').toEqual([]);
  }, { auto: true }],
});
const webLessons = lessons.filter(l => curriculum.contents[l.lessonId]?.webCode);
const noOverflow = (page: Page) => page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth);
const exerciseBox = (page: Page, exercise: WebExercise) => page.locator(`[data-web-exercise="${exercise.id}"]`);

test('網頁課的範例（WEB01）：頁面在沙盒框架裡執行，點擊後 DOM 樹與主控台跟著更新；修改後重新執行、再還原', async ({ page }) => {
  const lesson = webLessons.find(l => l.lessonId === 'WEB01')!, web = curriculum.contents.WEB01!.webCode!;
  await page.goto(`/curriculum/${lesson.slug}`);
  // The example whose stated facts include a click followed by a text check: do the same click by hand.
  const example = web.examples.find(e => e.files.js && e.observe.some(s => !isWebCheck(s) && s.do === 'click'))!;
  const click = example.observe.find(s => !isWebCheck(s) && s.do === 'click') as { selector: string };
  const after = example.observe.slice(example.observe.findIndex(s => s === click)).find(s => isWebCheck(s) && s.check === 'text') as { selector: string; text: string };
  const view = page.locator(`[data-web-example="${example.id}"]`);
  const frame = view.locator('iframe');
  await expect(frame).toHaveAttribute('sandbox', WEB_SANDBOX);
  await expect(frame).toHaveAttribute('title', `${example.title}：頁面預覽`);
  await view.locator('summary', { hasText: '瀏覽器建立的 DOM 樹' }).click();
  await expect(view.locator('details pre').first()).toContainText('html');
  await view.frameLocator('iframe').locator(click.selector).click();
  await expect(view.frameLocator('iframe').locator(after.selector)).toHaveText(after.text);
  // The files are shown as highlighted code, and the verified facts are listed.
  await expect(view.locator('figure pre .tk-keyword').first()).toBeVisible();
  await view.locator('summary', { hasText: '這個頁面在瀏覽器裡的事實' }).click();
  await expect(view.locator('details ul li')).toHaveCount(example.observe.filter(isWebCheck).length);
  // Edit and run: the preview and the DOM outline show the edited page; 還原 brings the original back.
  await view.locator('summary', { hasText: '動手改這個範例' }).click();
  const html = view.getByRole('textbox', { name: `${example.title}：HTML` });
  await html.fill('<p id="e2e-edit">改過的頁面</p>');
  await view.getByRole('button', { name: '執行' }).click();
  await expect(view.frameLocator('iframe').locator('#e2e-edit')).toHaveText('改過的頁面');
  await expect(view.locator('details pre').first()).toContainText('p#e2e-edit  "改過的頁面"');
  await view.getByRole('button', { name: '還原' }).click();
  await expect(view.frameLocator('iframe').locator(click.selector)).toBeVisible();
  await expect(html).toHaveValue(example.files.html);
  expect(await noOverflow(page)).toBeLessThanOrEqual(0);
});

test('網頁課的練習（WEB02）：只用鍵盤也能操作；Tab 不會困在編輯區，檢查後焦點留在「檢查」，結果以文字宣告', async ({ page }) => {
  const lesson = webLessons.find(l => l.lessonId === 'WEB02')!, exercise = curriculum.contents.WEB02!.webCode!.exercises[0];
  await page.goto(`/curriculum/${lesson.slug}`);
  const box = exerciseBox(page, exercise);
  const editor = box.getByRole('textbox').first();
  await editor.focus();
  await page.keyboard.press('Tab');
  await expect(box.getByRole('button', { name: '執行' })).toBeFocused();
  await page.keyboard.press('Tab');
  const check = box.getByRole('button', { name: '檢查' });
  await expect(check).toBeFocused();
  await page.keyboard.press('Enter');
  await expect(box.locator('[aria-live="polite"]').last()).toContainText('還沒通過');
  await expect(check).toBeFocused();
  // Every check of the exercise was listed before it ran, and now carries its result in words.
  const checks = exercise.steps.filter(isWebCheck);
  await expect(box.locator('li[data-step="check"]')).toHaveCount(checks.length);
  await expect(box.locator('li[data-step="check"][data-ok]')).toHaveCount(checks.length);
  await expect(box.locator('li[data-step="check"][data-ok="false"]').first()).toContainText('未通過：');
  expect(await noOverflow(page)).toBeLessThanOrEqual(0);
});

test('響應式課的預覽寬度（RWD01）：按下寬度，框架裡的頁面就依那個寬度排版，媒體查詢跟著生效；頁面本身不橫向捲動', async ({ page }) => {
  const lesson = webLessons.find(l => l.lessonId === 'RWD01')!;
  await page.goto(`/curriculum/${lesson.slug}`);
  // The example with one min-width: 400px query: three links stacked below it, in one row from it.
  const view = page.locator('[data-web-example="rwd01-first-query"]');
  const group = view.getByRole('group', { name: /預覽寬度/ });
  await group.scrollIntoViewIfNeeded();
  const inside = () => view.frameLocator('iframe').locator('#to-books').evaluate(el => ({ width: window.innerWidth, top: Math.round(el.getBoundingClientRect().top) }));
  // The first width is shown at the start.
  await expect(group.getByRole('button', { name: '360px' })).toHaveAttribute('aria-pressed', 'true');
  await expect.poll(inside).toEqual({ width: 360, top: 52 });
  await group.getByRole('button', { name: '768px' }).click();
  await expect(group.getByRole('button', { name: '768px' })).toHaveAttribute('aria-pressed', 'true');
  await expect(group.getByRole('button', { name: '360px' })).toHaveAttribute('aria-pressed', 'false');
  await expect.poll(inside).toEqual({ width: 768, top: 0 });
  // A frame wider than its column is drawn smaller, and says so; it never makes the lesson page scroll sideways.
  const drawn = await view.locator('iframe').boundingBox(), room = await view.locator('iframe').locator('..').boundingBox();
  expect(drawn!.width).toBeLessThanOrEqual(room!.width + 1);
  if (room!.width < 768) await expect(group).toContainText(/頁面寬 768px，縮小成 \d+% 顯示/);
  expect(await noOverflow(page)).toBeLessThanOrEqual(0);
  // Keyboard: the buttons are ordinary buttons in the tab order.
  await group.getByRole('button', { name: '400px' }).focus();
  await page.keyboard.press('Enter');
  await expect.poll(inside).toEqual({ width: 400, top: 0 });
  await group.getByRole('button', { name: '填滿欄位' }).click();
  await expect(group.getByRole('button', { name: '填滿欄位' })).toHaveAttribute('aria-pressed', 'true');
  await expect.poll(async () => (await inside()).width).toBeGreaterThan(200);
  expect(await noOverflow(page)).toBeLessThanOrEqual(0);
});

for (const lesson of webLessons) {
  test(`${lesson.lessonId} ${lesson.title}：每個練習的起始內容未通過，填入參考解答後全部通過`, async ({ page }) => {
    test.setTimeout(120_000);
    await page.goto(`/curriculum/${lesson.slug}`);
    for (const exercise of curriculum.contents[lesson.lessonId]!.webCode!.exercises) {
      const box = exerciseBox(page, exercise);
      await box.getByRole('button', { name: '檢查' }).click();
      await expect(box.getByText(/還沒通過：\d+ 項未通過。/), `${exercise.id} starter`).toBeVisible();
      for (const kind of fileKinds(exercise.starter))
        await box.getByRole('textbox', { name: `${exercise.title}：${WEB_FILE_LABELS[kind]}` }).fill(exercise.solution[kind]!);
      // W12: a module page's editable modules are editors of their own, named by file.
      for (const name of moduleNames(exercise.starter))
        await box.getByRole('textbox', { name: `${exercise.title}：${name}`, exact: true }).fill(exercise.solution.modules![name]);
      await box.getByRole('button', { name: '檢查' }).click();
      await expect(box.getByText('全部通過。'), `${exercise.id} solution`).toBeVisible();
      await expect(box.locator('li[data-ok="false"]'), `${exercise.id} solution`).toHaveCount(0);
      // 重設 brings the starter back.
      await box.getByRole('button', { name: '重設' }).click();
      for (const kind of fileKinds(exercise.starter))
        await expect(box.getByRole('textbox', { name: `${exercise.title}：${WEB_FILE_LABELS[kind]}` })).toHaveValue(exercise.starter[kind]!);
      for (const name of moduleNames(exercise.starter))
        await expect(box.getByRole('textbox', { name: `${exercise.title}：${name}`, exact: true })).toHaveValue(exercise.starter.modules![name]);
    }
    expect(await noOverflow(page), '沒有水平溢出').toBeLessThanOrEqual(0);
  });
}

test('網頁基礎島開放：課綱目錄列出 15 堂、已撰寫的可點；群島總覽標示已開放；測驗的 HTML 片段有語法上色', async ({ page }) => {
  await page.goto('/curriculum');
  const island = page.getByRole('region', { name: /網頁基礎島/ });
  await expect(island.getByRole('listitem')).toHaveCount(15);
  await expect(island.getByRole('link', { name: /網頁如何運作/ })).toHaveAttribute('href', '/curriculum/how-the-web-works');
  await expect(island.getByRole('link')).toHaveCount(webLessons.filter(l => l.islandId === 'web-foundations').length);
  await page.goto('/regions/web');
  await expect(page.locator('#open-web-foundations')).toContainText('網頁基礎島');
  await page.goto('/curriculum/how-the-web-works');
  await expect(page.locator('#quiz pre .tk-keyword').first()).toBeVisible();
  await expect(page.getByRole('note').filter({ hasText: '沙盒框架' })).toBeVisible();
});

test('行動課的指標步驟（MOB04）：課程頁列出「用手指按下、移動、放開」的步驟，檢查在頁面上實際執行', async ({ page }) => {
  const lesson = webLessons.find(l => l.lessonId === 'MOB04')!;
  await page.goto(`/curriculum/${lesson.slug}`);
  const exercise = curriculum.contents.MOB04!.webCode!.exercises.find(x => x.steps.some(s => 'do' in s && s.do === 'pointer'))!;
  const box = exerciseBox(page, exercise);
  await expect(box.locator('li', { hasText: /用(手指|滑鼠)在/ }).first()).toBeVisible();
  for (const kind of fileKinds(exercise.starter)) await box.getByRole('textbox', { name: `${exercise.title}：${WEB_FILE_LABELS[kind]}` }).fill(exercise.solution[kind]!);
  await box.getByRole('button', { name: '檢查' }).click();
  await expect(box.getByText('全部通過。')).toBeVisible();
  expect(await noOverflow(page)).toBeLessThanOrEqual(0);
});

test('行動課的 Service Worker（MOB09）：預覽顯示模擬的 worker 與快取；重新執行等於再造訪一次，切斷網路後由快取回答，移除後回到第一次造訪', async ({ page }) => {
  const lesson = webLessons.find(l => l.lessonId === 'MOB09')!;
  await page.goto(`/curriculum/${lesson.slug}`);
  // The first example: a first visit (no staged worker), sw.js precaches on install and answers from the cache first.
  const example = curriculum.contents.MOB09!.webCode!.examples.find(e => e.files.sw !== undefined && !e.setup?.worker && !e.setup?.caches)!;
  const view = page.locator(`[data-web-example="${example.id}"]`);
  const panel = view.getByRole('list', { name: `${example.title}：Service Worker 與快取` });
  const inside = view.frameLocator('iframe');
  // A first visit: the worker installs and activates, and this page is not its yet.
  await expect(panel).toContainText('Service Worker：已啟用；這個頁面還沒有被它控制');
  await expect(panel).toContainText('網路：連線中');
  await expect(panel.locator('li', { hasText: '快取 shell-v1' })).toContainText('/offline.json');
  await expect(inside.locator('#control')).toHaveText('沒有被控制');
  // Running the page again is the next visit: the same sw.js is in control from the start, with the cache it left.
  await view.locator('summary', { hasText: '動手改這個範例' }).click();
  await expect(view.getByRole('textbox', { name: `${example.title}：Service Worker` })).toHaveValue(example.files.sw!);
  await view.getByRole('button', { name: '執行' }).click();
  await expect(panel).toContainText('Service Worker：已啟用；這個頁面由它控制');
  await expect(inside.locator('#control')).toHaveText('由 Service Worker 控制');
  // With the network away the controlled page is still answered, from the cache.
  await view.getByRole('button', { name: '切斷網路連線' }).click();
  await expect(panel).toContainText('網路：離線');
  await inside.locator('#shop').click();
  await expect(inside.locator('#out')).toContainText('滿 300 元免運費');
  await expect(view.getByRole('button', { name: '恢復網路連線' })).toHaveAttribute('aria-pressed', 'true');
  // Starting over: no worker and no caches, a first visit again.
  await view.getByRole('button', { name: '移除 Service Worker 與快取並重新載入' }).click();
  await expect(panel).toContainText('Service Worker：已啟用；這個頁面還沒有被它控制');
  await expect(inside.locator('#control')).toHaveText('沒有被控制');
  expect(await noOverflow(page)).toBeLessThanOrEqual(0);
});

// FE-5: a test page's tests click and type in their frame. The check no longer runs while the preview runs the same tests
// (the two frames took the keyboard focus from each other, and FE15's reference answer failed), and after either run
// the focus is back on the button the learner pressed.
test('測試頁面（FE15 第五關）：用鍵盤檢查參考解答全部通過，檢查與執行之後焦點留在按鈕上', async ({ page }) => {
  test.setTimeout(120_000);
  const lesson = webLessons.find(l => l.lessonId === 'FE15')!, exercise = curriculum.contents.FE15!.webCode!.exercises.find(x => x.id === 'fe15-x-tests')!;
  await page.goto(`/curriculum/${lesson.slug}`);
  const box = exerciseBox(page, exercise);
  for (const name of moduleNames(exercise.starter))
    await box.getByRole('textbox', { name: `${exercise.title}：${name}`, exact: true }).fill(exercise.solution.modules![name]);
  const check = box.getByRole('button', { name: '檢查' }), run = box.getByRole('button', { name: '執行' });
  await check.focus();
  await page.keyboard.press('Enter');
  await expect(box.getByText('全部通過。')).toBeVisible({ timeout: 20_000 });
  await expect(box.locator('li[data-ok="false"]')).toHaveCount(0);
  const results = box.getByRole('status', { name: `${exercise.title}：測試結果` });
  await expect(results).toContainText('5 個測試：5 個通過、0 個失敗', { timeout: 20_000 });
  await expect(check).toBeFocused();
  await run.focus();
  await page.keyboard.press('Enter');
  // The summary reads the same before and after this run: give the run the time to take the focus and give it back.
  await page.waitForTimeout(2_000);
  await expect(results).toContainText('5 個測試：5 個通過、0 個失敗', { timeout: 20_000 });
  await expect(run).toBeFocused();
});

test('前端開發島開放：課綱目錄列出 15 堂、已撰寫的可點；群島總覽標示已開放', async ({ page }) => {
  await page.goto('/curriculum');
  const island = page.getByRole('region', { name: /前端開發島/ });
  await expect(island.getByRole('listitem')).toHaveCount(15);
  await expect(island.getByRole('link', { name: /為什麼需要框架與元件/ })).toHaveAttribute('href', '/curriculum/why-frameworks-and-components');
  await expect(island.getByRole('link')).toHaveCount(webLessons.filter(l => l.islandId === 'frontend').length);
  await page.goto('/regions/web');
  await expect(page.locator('#open-frontend')).toContainText('前端開發島');
});

/*
 * FE-0 (W11): the TypeScript compiler is this site's own lazily loaded worker chunk. `watchCompiler` records what a page
 * did about it: the workers it started, the responses that carried the compiler (its file defines versionMajorMinor),
 * and any request to another origin.
 */
function watchCompiler(page: Page, baseURL: string) {
  const seen = { workers: [] as string[], compiler: [] as string[], foreign: [] as string[] };
  const origin = new URL(baseURL).origin;
  page.on('worker', w => seen.workers.push(w.url()));
  page.on('request', r => { const u = new URL(r.url()); if (/^https?:$/.test(u.protocol) && u.origin !== origin) seen.foreign.push(r.url()); });
  page.on('response', async r => { if (!/\.js(\?|#|$)/.test(r.url())) return; try { if ((await r.body()).includes('versionMajorMinor')) seen.compiler.push(r.url()); } catch { /* a body already gone */ } });
  return seen;
}
const fe02 = () => ({ lesson: webLessons.find(l => l.lessonId === 'FE02')!, web: curriculum.contents.FE02!.webCode! });
const typeStatus = (page: Page, title: string) => page.locator('[data-web-example]').getByRole('status', { name: `${title}：型別檢查` });

test('TypeScript 編譯器只在 TypeScript 的課程頁載入：首頁、課綱與其他網頁課沒有 Worker、不下載編譯器；所有請求都是本站', async ({ page, baseURL }) => {
  const seen = watchCompiler(page, baseURL!);
  for (const path of ['/', '/curriculum', `/curriculum/${webLessons.find(l => l.lessonId === 'WEB01')!.slug}`]) {
    await page.goto(path);
    await page.waitForLoadState('networkidle');
  }
  await expect(page.locator('[data-web-example]').first().locator('iframe')).toBeVisible();
  expect(seen.workers, '沒有 TypeScript 的頁面不啟動 Worker').toEqual([]);
  expect(seen.compiler, '沒有 TypeScript 的頁面不下載編譯器').toEqual([]);
  const { lesson, web } = fe02();
  await page.goto(`/curriculum/${lesson.slug}`);
  await expect(typeStatus(page, web.examples[0].title)).toContainText('TS', { timeout: 30_000 });
  expect(seen.workers).toHaveLength(1);
  expect(new URL(seen.workers[0]).origin).toBe(new URL(baseURL!).origin);
  expect(seen.compiler.length).toBeGreaterThan(0);
  for (const url of seen.compiler) expect(new URL(url).pathname).toMatch(/^\/_next\/static\//);
  expect(seen.foreign, '不向其他網站請求編譯器或任何檔案').toEqual([]);
  // The compiler's license and third-party notices travel with it.
  const worker = page.workers()[0];
  expect(await worker.evaluate(() => (self as unknown as { TYPESCRIPT_LICENSE?: string }).TYPESCRIPT_LICENSE ?? '')).toMatch(/Apache License[\s\S]*TypeScript ThirdPartyNotices/);
});

test('TypeScript 頁面（FE02）：診斷列出行與代碼，頁面照樣執行；改正後沒有型別錯誤；語法錯誤也列出', async ({ page }) => {
  const { lesson, web } = fe02(), example = web.examples[0];
  await page.goto(`/curriculum/${lesson.slug}`);
  const view = page.locator(`[data-web-example="${example.id}"]`);
  const checks = typeStatus(page, example.title);
  const errors = example.observe.filter(s => isWebCheck(s) && s.check === 'types' && 'error' in s) as { error: number; line?: number }[];
  expect(errors.length).toBeGreaterThan(0);
  for (const e of errors) await expect(checks).toContainText(e.line ? `第 ${e.line} 行` : `TS${e.error}`, { timeout: 30_000 });
  for (const e of errors) await expect(checks).toContainText(`TS${e.error}`);
  // The page still runs with the type error: its frame is there.
  await expect(view.locator('iframe')).toHaveAttribute('sandbox', WEB_SANDBOX);
  await view.locator('summary', { hasText: '動手改這個範例' }).click();
  const ts = view.getByRole('textbox', { name: `${example.title}：${WEB_FILE_LABELS.ts}` });
  await ts.fill('const total: number = 320 + 130;\nconsole.log(total);\n');
  await view.getByRole('button', { name: '執行' }).click();
  await expect(checks).toContainText('沒有型別錯誤。');
  await ts.fill('const total: number = ;\n');
  await view.getByRole('button', { name: '執行' }).click();
  await expect(checks).toContainText('第 1 行');
  await expect(checks).toContainText('TS1109');
  expect(await noOverflow(page)).toBeLessThanOrEqual(0);
});

// Failing to load the compiler logs the failed downloads to the console (that is the point here), so this test uses the
// plain fixture and asserts no uncaught page error instead.
base('編譯器載入失敗：範例說無法載入、練習的檢查一項也不算通過；連線恢復後再執行就好了', async ({ page, context }) => {
  base.setTimeout(90_000);
  const uncaught: string[] = [];
  page.on('pageerror', error => uncaught.push(error.message));
  let blocked = true;
  await context.route('**/_next/static/**/*.js', async route => {
    const response = await route.fetch();
    const body = await response.body();
    if (blocked && body.includes('versionMajorMinor')) return route.abort('internetdisconnected');
    return route.fulfill({ response, body });
  });
  const { lesson, web } = fe02(), example = web.examples[0], exercise = web.exercises[0];
  await page.goto(`/curriculum/${lesson.slug}`);
  const checks = typeStatus(page, example.title);
  await expect(checks).toContainText('無法載入 TypeScript 編譯器', { timeout: 60_000 });
  // An exercise checked without a compiler passes nothing, even with the reference solution.
  const box = exerciseBox(page, exercise);
  for (const kind of fileKinds(exercise.starter)) await box.getByRole('textbox', { name: `${exercise.title}：${WEB_FILE_LABELS[kind]}` }).fill(exercise.solution[kind]!);
  await box.getByRole('button', { name: '檢查' }).click();
  await expect(box.getByText(/還沒通過：\d+ 項未通過。/)).toBeVisible({ timeout: 60_000 });
  await expect(box.getByText('全部通過。')).toHaveCount(0);
  // The connection is back: the next run starts a new worker and the compiler answers.
  blocked = false;
  const view = page.locator(`[data-web-example="${example.id}"]`);
  await view.locator('summary', { hasText: '動手改這個範例' }).click();
  await view.getByRole('button', { name: '執行' }).click();
  await expect(checks).toContainText('TS', { timeout: 30_000 });
  await expect(checks).not.toContainText('無法載入');
  await box.getByRole('button', { name: '檢查' }).click();
  await expect(box.getByText('全部通過。')).toBeVisible({ timeout: 30_000 });
  expect(uncaught).toEqual([]);
});

test('編譯器的 Worker 被終止：這次的檢查回報已重新啟動，下一次執行由新的 Worker 回答', async ({ page }) => {
  test.setTimeout(90_000);
  const { lesson, web } = fe02(), example = web.examples[0];
  await page.goto(`/curriculum/${lesson.slug}`);
  const checks = typeStatus(page, example.title);
  await expect(checks).toContainText('TS', { timeout: 30_000 });
  // The worker ends itself without a word (as a crashed one would): the next question gets no answer.
  await page.workers()[0].evaluate(() => (self as unknown as { close(): void }).close());
  const view = page.locator(`[data-web-example="${example.id}"]`);
  await view.locator('summary', { hasText: '動手改這個範例' }).click();
  await view.getByRole('button', { name: '執行' }).click();
  await expect(checks).toContainText('已經重新啟動', { timeout: 40_000 });
  await view.getByRole('button', { name: '執行' }).click();
  await expect(checks).toContainText('TS', { timeout: 30_000 });
  await expect(checks).not.toContainText('已經重新啟動');
});

test('在嚴格的內容安全政策下（只准本站的 Worker 與指令稿、不准 eval）編譯器照樣運作，沒有違規', async ({ page, context }) => {
  const { lesson, web } = fe02();
  await context.route(`**/curriculum/${lesson.slug}`, async route => {
    const response = await route.fetch();
    await route.fulfill({ response, headers: { ...response.headers(), 'content-security-policy': "worker-src 'self'; script-src 'self' 'unsafe-inline'" } });
  });
  const violations: string[] = [];
  await page.exposeFunction('reportCspViolation', (v: string) => violations.push(v));
  await page.addInitScript(() => document.addEventListener('securitypolicyviolation', e => (window as unknown as { reportCspViolation(v: string): void }).reportCspViolation(`${e.violatedDirective} ${e.blockedURI}`)));
  await page.goto(`/curriculum/${lesson.slug}`);
  await expect(typeStatus(page, web.examples[0].title)).toContainText('TS', { timeout: 30_000 });
  expect(violations).toEqual([]);
});

test('行動應用島開放：課綱目錄列出 13 堂、已撰寫的可點；群島總覽標示已開放', async ({ page }) => {
  await page.goto('/curriculum');
  const island = page.getByRole('region', { name: /行動應用島/ });
  await expect(island.getByRole('listitem')).toHaveCount(13);
  await expect(island.getByRole('link', { name: /行動情境與限制/ })).toHaveAttribute('href', '/curriculum/mobile-context-and-constraints');
  await expect(island.getByRole('link')).toHaveCount(webLessons.filter(l => l.islandId === 'mobile-apps').length);
  await page.goto('/regions/web');
  await expect(page.locator('#open-mobile-apps')).toContainText('行動應用島');
});

test('響應式設計島開放：課綱目錄列出 12 堂、已撰寫的可點；群島總覽標示已開放', async ({ page }) => {
  await page.goto('/curriculum');
  const island = page.getByRole('region', { name: /響應式設計島/ });
  await expect(island.getByRole('listitem')).toHaveCount(12);
  await expect(island.getByRole('link', { name: /響應式原則與行動優先/ })).toHaveAttribute('href', '/curriculum/responsive-principles-mobile-first');
  await expect(island.getByRole('link')).toHaveCount(webLessons.filter(l => l.islandId === 'responsive-design').length);
  await page.goto('/regions/web');
  await expect(page.locator('#open-responsive-design')).toContainText('響應式設計島');
});
