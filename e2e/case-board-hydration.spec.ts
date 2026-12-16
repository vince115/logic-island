import { test, expect, type Page } from '@playwright/test';
import { chromiumOnly, isEngineNoise, isSitePageError, trackNavigation } from './browser-input';
import { openLists } from './support/catalog';
import { curriculum, lessons } from '@/content/curriculum';

/*
 * The case-analysis board's loading (case-board.tsx, case-lazy.tsx) on SA01's page, desktop and phone. The board is
 * rendered on the server; until React hydrates it every control is in one disabled fieldset with a note that says why,
 * so nothing can be chosen, typed or checked that React would not see. Slow loading (CPU ×4, the board's chunk held
 * about 2 s): everything is disabled and the note is shown, a forced or dispatched click on 「檢查」 does nothing; once
 * loaded, 「檢查」 from the keyboard grades the starting state and keeps focus. A chunk that does not load leaves an
 * alert with a reload button in each board's place: each board has its own Suspense boundary (case-lazy.tsx), so React
 * reports a hydration mismatch per board and renders only that board again on the client. Failing late, after the
 * learner opened a hint and focused it, keeps the heading and the sidebar as the same nodes, the hint open, the focus
 * where it was and the hint where it was on screen; reloading without the failure brings the board back. A reload, a
 * client-side navigation (the boundary's fallback shows until the chunk is there) and back/forward all give a working
 * board. CA11's portfolio (MIS17) is held the same way: no project can be chosen before the board is loaded.
 */
const sa01 = lessons.find(l => l.lessonId === 'SA01')!, path = `/curriculum/${sa01.slug}`;
const cases = curriculum.contents.SA01!.cases!;
const LOADING = '練習正在載入：載入完成前不能作答，「檢查」與「重設」也還不能使用。如果一直停在這裡，請重新整理頁面。';
const FAILED = '這個練習沒有載入成功（可能是網路中斷）。';
/** The Suspense fallback of each board (case-lazy.tsx). */
const FALLBACK = '練習正在載入…';
const START = /^還有 \d+ 個地方不符合規則，第一個是「.+」。$/;
/** A string only the board's chunk has (its verdict), as e2e/case-analysis.spec.ts finds the chunk. */
const MARK = '每一條規則都符合';

/** Console errors and uncaught errors on the page. */
function watch(page: Page) {
  const errors: string[] = [];
  // Outside Chromium, the engine's own messages listed in e2e/browser-input.ts are recorded on the test, not counted.
  trackNavigation(page);
  page.on('console', m => { if (m.type() === 'error' && !isEngineNoise(page, 'console', m.text(), m.location().url)) errors.push(`console: ${m.text()}`); });
  page.on('pageerror', e => { if (isSitePageError(page, e)) errors.push(`pageerror: ${e.message}`); });
  return errors;
}
/** The first exercise's board on SA01's page (an order exercise) and its parts. */
function board(page: Page) {
  const box = page.locator('main').getByRole('article', { name: cases.exercises[0].title, exact: true });
  return { box, fieldset: box.locator('fieldset').first(), check: box.getByRole('button', { name: '檢查' }), status: box.getByRole('status') };
}
/** The board works: enabled, no note; 「檢查」 from the keyboard announces the starting state and keeps focus. */
async function works(page: Page) {
  const b = board(page);
  await expect(b.check).toBeEnabled();
  await expect(b.fieldset).not.toHaveAttribute('disabled');
  await expect(page.getByText(LOADING)).toHaveCount(0);
  await expect(b.status).toHaveText('');
  await b.check.focus();
  await page.keyboard.press('Enter');
  await expect(b.status).toHaveText(START);
  await expect(b.check).toBeFocused();
}

test('載入很慢（CPU ×4、練習的程式晚約 2 秒）：載入前每個控制項都停用並說明原因，按「檢查」沒有作用；載入後鍵盤操作正常', async ({ page }) => {
  chromiumOnly(page, 'CPU 節流（DevTools protocol 的 Emulation.setCPUThrottlingRate）');
  test.setTimeout(120_000);
  const errors = watch(page);
  const cdp = await page.context().newCDPSession(page);
  await cdp.send('Emulation.setCPUThrottlingRate', { rate: 4 });
  // The board's chunk is held at least 2 s, and until the checks below have run (so they always run while it is held).
  let release!: () => void, held = 0, delivered = false;
  const checked = new Promise<void>(r => { release = r; });
  await page.route('**/*.js', async route => {
    const response = await route.fetch();
    if ((await response.text()).includes(MARK)) {
      held++;
      await Promise.all([new Promise(r => setTimeout(r, 2_000)), checked]);
      delivered = true;
    }
    await route.fulfill({ response });
  });
  try {
    // Waiting for `load` would wait for the held chunk (it is preloaded).
    await page.goto(path, { waitUntil: 'domcontentloaded' });
    const b = board(page);
    await expect(b.check).toBeVisible();
    await expect.poll(() => held, { message: 'the board chunk is being held' }).toBeGreaterThan(0);
    await expect(b.fieldset).toHaveAttribute('disabled', '');
    await expect(b.check).toBeDisabled();
    // The note is for screen readers; what one sees is the bar at the bottom of the window (CLICK-LOST-A).
    await expect(b.box.getByText(LOADING)).toHaveCount(1);
    await expect(b.box.locator('[data-loading-bar]')).toBeInViewport();
    await expect(b.fieldset).toHaveAccessibleDescription(LOADING);
    await expect(page.getByText(LOADING)).toHaveCount(cases.exercises.length);
    // Neither a click forced past Playwright's checks nor a click event dispatched in the page does anything.
    await b.check.click({ force: true });
    await b.check.dispatchEvent('click');
    await expect(b.status).toHaveText('');
    // No answer can be given: the first answer control on the page (a select of SA01's first classify exercise) is
    // disabled, and so is every control of every board.
    const first = page.locator('main article fieldset').getByRole('combobox').first();
    await expect(first).toBeDisabled();
    for (const e of cases.exercises) {
      const controls = page.locator('main').getByRole('article', { name: e.title, exact: true }).locator('fieldset').first().locator('select, input, button');
      expect(await controls.count(), e.id).toBeGreaterThan(0);
      await expect(controls.and(page.locator(':enabled')), e.id).toHaveCount(0);
    }
    expect(delivered, 'still held after the checks').toBe(false);
    release();
    // Loaded and hydrated: enabled, the note gone, the early clicks not replayed; 「檢查」 works from the keyboard.
    await expect(b.check).toBeEnabled({ timeout: 60_000 });
    expect(delivered).toBe(true);
    await expect(first).toBeEnabled();
    await works(page);
    await cdp.send('Emulation.setCPUThrottlingRate', { rate: 1 });
  } finally {
    // Chunks the page loads after hydration still pass through the handler above: let those calls finish while the page
    // is open (2026-12-09, a run on Production: teardown closed the context during one handler's route.fetch, and the
    // disposed response failed the test after all of its checks had passed). 'wait' does not swallow a handler's error,
    // and the console output they cause is still checked below. On a failed check, release() first, so the held chunk's
    // handler can finish instead of waiting for the checks forever.
    release();
    await page.unrouteAll({ behavior: 'wait' });
  }
  expect(errors, 'Console 與未捕捉錯誤').toEqual([]);
});

test('投資組合（CA11，MIS17）：載入前每個專案的選單都停用，點擊與鍵盤都改不了選擇與合計；載入後選擇才算進合計並能檢查', async ({ page }) => {
  chromiumOnly(page, '以 page.route 延後練習的程式，只在 Chromium 驗證過');
  test.setTimeout(90_000);
  const errors = watch(page);
  const lesson = lessons.find(l => l.lessonId === 'MIS17')!, e = curriculum.contents.MIS17!.cases!.exercises.find(x => x.kind === 'portfolio')!;
  if (e.kind !== 'portfolio') throw new Error('MIS17 has no portfolio exercise');
  // The board's chunk is held until the checks below have run.
  let release!: () => void, held = 0;
  const checked = new Promise<void>(r => { release = r; });
  await page.route('**/*.js', async route => {
    const response = await route.fetch();
    if ((await response.text()).includes(MARK)) { held++; await checked; }
    await route.fulfill({ response });
  });
  try {
    await page.goto(`/curriculum/${lesson.slug}`, { waitUntil: 'domcontentloaded' });
    const box = page.locator('main').getByRole('article', { name: e.title, exact: true });
    const choices = box.getByRole('combobox'), totals = box.getByRole('table', { name: /^你目前選的組合/ }).getByRole('cell');
    await expect.poll(() => held, { message: 'the board chunk is being held' }).toBeGreaterThan(0);
    await expect(choices).toHaveCount(e.items.length);
    await expect(box.getByText(LOADING)).toHaveCount(1);
    await expect(box.locator('[data-loading-bar]')).toBeInViewport();
    await expect(box.locator('select, input, textarea, button').and(page.locator(':enabled'))).toHaveCount(0);
    // A learner's click and keys on a project's select change nothing.
    const first = choices.first();
    await first.scrollIntoViewIfNeeded();
    const at = (await first.boundingBox())!;
    await page.mouse.click(at.x + at.width / 2, at.y + at.height / 2);
    await page.keyboard.press('ArrowDown');
    await page.keyboard.press('Enter');
    await expect(first).not.toBeFocused();
    await expect(first).toHaveValue('');
    await expect(totals).toHaveText(['0', '5,000,000', '0']);
    await expect(box.getByRole('status')).toHaveText('');
    release();
    // Loaded: the same select works, the totals follow, and 「檢查」 grades the choice.
    await expect(first).toBeEnabled({ timeout: 30_000 });
    await expect(box.getByText(LOADING)).toHaveCount(0);
    await expect(first).toHaveValue('');
    await first.selectOption('yes');
    await expect(totals.first()).toHaveText('3,000,000');
    await box.getByRole('button', { name: '檢查' }).click();
    await expect(box.getByRole('status')).toHaveText(START);
  } finally {
    release();
    await page.unrouteAll({ behavior: 'wait' });
  }
  expect(errors, 'Console 與未捕捉錯誤').toEqual([]);
});

test('練習的程式載入失敗：每個練習的位置顯示提醒與「重新整理頁面」，只重畫練習板（標題、側欄、打開的提示與焦點不變），頁面其他部分正常；恢復後重新整理，練習可以用', async ({ page }) => {
  // In Playwright's WebKit, page.route does not stop a chunk the page has already preloaded, so the failure cannot be made
  // to happen there (CROSS_BROWSER_ACCEPTANCE §4.2): what WebKit shows when the chunk fails is not verified.
  chromiumOnly(page, 'page.route 攔下已預先載入的 chunk');
  test.setTimeout(90_000);
  const errors = watch(page);
  // A normal load first, to learn the board chunk's address.
  const chunks = new Set<string>();
  page.on('response', async r => { if (!/\.js(\?|$)/.test(r.url())) return; try { if ((await r.text()).includes(MARK)) chunks.add(r.url()); } catch { /* gone */ } });
  await page.goto(path);
  await works(page);
  await expect.poll(() => chunks.size).toBe(1);
  const chunk = new URL([...chunks][0]).pathname, isChunk = (u: URL) => u.pathname === chunk;
  expect(errors, 'a normal load is clean').toEqual([]);
  // It fails late: the request is held until the learner has opened the third exercise's hint (which focuses its
  // summary) and scrolled, then aborted.
  let fail!: () => void;
  const failing = new Promise<void>(r => { fail = r; });
  await page.route(isChunk, async route => { await failing; await route.abort(); });
  // Waiting for `load` would wait for the held chunk (it is preloaded).
  await page.reload({ waitUntil: 'domcontentloaded' });
  await expect(board(page).fieldset).toHaveAttribute('disabled', '');
  // Each board has its own Suspense boundary, so the rest of the page hydrates without waiting for the chunk: wait for
  // it (React has claimed the sidebar), so that what changes after the failure is the boards' doing.
  await page.waitForFunction(() => Object.keys(document.querySelector('#site-sidebar')!).some(k => k.startsWith('__reactFiber$')));
  const third = page.locator('main').getByRole('article', { name: cases.exercises[2].title, exact: true });
  const hint = third.locator('details').first(), summary = hint.locator('summary');
  await summary.click();
  await expect(hint).toHaveAttribute('open', '');
  await expect(summary).toBeFocused();
  /** The page's state that a redraw of the whole page would lose or move. */
  const state = () => page.evaluate(() => {
    const w = window as unknown as { __h1?: Element; __aside?: Element };
    const s = document.querySelectorAll('main article')[2].querySelector('summary')!;
    w.__h1 ??= document.querySelector('h1')!;
    w.__aside ??= document.querySelector('#site-sidebar')!;
    return { y: scrollY, top: s.getBoundingClientRect().top, articles: [...document.querySelectorAll('main article')].map(a => a.getBoundingClientRect().height),
      sameH1: w.__h1 === document.querySelector('h1'), sameAside: w.__aside === document.querySelector('#site-sidebar') };
  });
  // The layout has settled (the hint stays put over 300 ms) before the failure.
  await expect.poll(async () => { const a = (await state()).top; await page.waitForTimeout(300); return Math.abs((await state()).top - a); }).toBe(0);
  const before = await state();
  fail();
  // Each board's place: the alert and its button, inside the exercise (its title, statement and hints stay).
  const alerts = page.locator('main').getByRole('alert');
  await expect(alerts).toHaveCount(cases.exercises.length);
  for (const e of cases.exercises) {
    const box = page.locator('main').getByRole('article', { name: e.title, exact: true });
    await expect(box.getByRole('alert'), e.id).toContainText(FAILED);
    await expect(box.getByRole('alert').getByRole('button', { name: '重新整理頁面' }), e.id).toBeVisible();
    await expect(box.getByText(/^提示（\d+）$/), e.id).toBeVisible();
  }
  await expect(page.locator('main fieldset[disabled]')).toHaveCount(0);
  await expect(page.getByText(LOADING)).toHaveCount(0);
  // Only the boards became the alert: every alert is in an exercise.
  await expect(page.locator('main article [role="alert"]')).toHaveCount(cases.exercises.length);
  // Only the boards were drawn again: the same heading and sidebar nodes, the hint still open and focused. Neither the
  // scroll position nor the hint on screen moves by more than the boards above it shrank (whether Chrome's scroll
  // anchoring keeps the hint in place depends on the node it anchors to, which may be in a board that was replaced).
  const after = await state();
  expect(after.sameH1, 'the same h1 node').toBe(true);
  expect(after.sameAside, 'the same sidebar node').toBe(true);
  await expect(hint).toHaveAttribute('open', '');
  await expect(summary).toBeFocused();
  const shrunk = before.articles.slice(0, 3).reduce((n, h, i) => n + h - after.articles[i], 0);
  expect(Math.abs(after.y - before.y), `scrolled ${after.y - before.y}, boards above shrank ${shrunk}`).toBeLessThanOrEqual(Math.abs(shrunk) + 2);
  expect(Math.abs(after.top - before.top), `the hint moved ${after.top - before.top} on screen`).toBeLessThanOrEqual(Math.abs(shrunk) + 2);
  test.info().annotations.push({ type: 'scroll', description: `scrollY ${after.y - before.y}, hint on screen ${after.top - before.top}, boards above shrank ${shrunk}` });
  // Nothing else broke: the heading, every scenario and the link to the next lesson are there.
  await expect(page.getByRole('heading', { level: 1 })).toHaveText(sa01.title);
  for (const s of cases.scenarios) await expect(page.locator('h3', { hasText: s.title }).first(), s.id).toBeVisible();
  await expect(page.locator('a[rel="next"]')).toBeVisible();
  // What the browser reports: the failed requests, and React's hydration mismatch (#418: the board's HTML is not the
  // alert's) once per board, through Next.js's onRecoverableError, which reports it as an uncaught error. Nothing else.
  const expected = [/^console: Failed to load resource: net::ERR_FAILED$/, /^pageerror: Minified React error #418\b/];
  expect(errors.filter(e => !expected.some(x => x.test(e))), 'only the expected errors').toEqual([]);
  expect(errors.filter(e => expected[1].test(e)), 'one hydration mismatch per board').toHaveLength(cases.exercises.length);
  test.info().annotations.push({ type: 'errors', description: errors.join(' | ') });
  // The network is back: the alert's button reloads the page and the board works.
  await page.unroute(isChunk);
  await alerts.first().getByRole('button', { name: '重新整理頁面' }).click();
  await works(page);
  await expect(page.locator('main').getByRole('alert')).toHaveCount(0);
});

test('重新整理頁面後練習可以用', async ({ page }) => {
  const errors = watch(page);
  await page.goto(path);
  await works(page);
  await page.reload();
  await works(page);
  expect(errors, 'Console 與未捕捉錯誤').toEqual([]);
});

test('站內連結（用戶端導覽）進入課程：練習一開始就能用', async ({ page }) => {
  const errors = watch(page);
  // FIX-HYDRATION: whether the boards' Suspense fallback is seen depended on how fast their chunk came (a flaky
  // failure on GitHub). The chunk is held from before the first page until the fallback has been seen, then released.
  let release!: () => void, held = 0;
  const seen = new Promise<void>(r => { release = r; });
  await page.route('**/*.js', async route => {
    const response = await route.fetch();
    if ((await response.text()).includes(MARK)) { held++; await seen; }
    await route.fulfill({ response });
  });
  await page.goto('/curriculum');
  await openLists(page, 'systems-analysis');
  const link = page.getByRole('region', { name: /系統分析與設計島/ }).locator(`ol a[href="${path}"]`);
  await expect(link).toBeVisible();
  // Set before the click: still set after it means there was no full page load. The note never appears.
  await page.evaluate(({ text, fallback }) => {
    const w = window as unknown as { __nav: number; __sawNote: boolean; __sawFallback: boolean };
    w.__nav = 1;
    w.__sawNote = false;
    w.__sawFallback = false;
    new MutationObserver(records => {
      const added = records.flatMap(r => [...r.addedNodes]);
      if (added.some(n => n.textContent?.includes(text))) w.__sawNote = true;
      if (added.some(n => n.textContent?.includes(fallback))) w.__sawFallback = true;
    }).observe(document.body, { subtree: true, childList: true, characterData: true });
  }, { text: LOADING, fallback: FALLBACK });
  try {
    await link.click();
    await expect(page).toHaveURL(new RegExp(`${path}$`));
    await expect(page.getByRole('heading', { level: 1 })).toHaveText(sa01.title);
    // The page is there and the chunk is held: each board shows its fallback.
    await expect.poll(() => held, { message: 'the board chunk is being held' }).toBeGreaterThan(0);
    await expect(page.getByText(FALLBACK)).toHaveCount(cases.exercises.length);
    await expect(page.getByText(FALLBACK).first()).toBeVisible();
  } finally {
    release();
  }
  const b = board(page);
  await expect(b.check).toBeVisible();
  // Enabled at once: the first time the board is there, its fieldset is not disabled.
  expect(await b.fieldset.evaluate(f => (f as HTMLFieldSetElement).disabled)).toBe(false);
  expect(await page.evaluate(() => (window as unknown as { __nav?: number }).__nav)).toBe(1);
  await works(page);
  expect(await page.evaluate(() => (window as unknown as { __sawNote: boolean }).__sawNote), 'the loading note never appeared').toBe(false);
  // The chunk was not loaded yet (/curriculum never loads it): the board's Suspense fallback showed until it was.
  expect(await page.evaluate(() => (window as unknown as { __sawFallback: boolean }).__sawFallback), 'the fallback showed while the chunk loaded').toBe(true);
  await expect(page.getByText(FALLBACK)).toHaveCount(0);
  // Chunks loaded after the release still pass through the handler: let those calls finish while the page is open.
  await page.unrouteAll({ behavior: 'wait' });
  expect(errors, 'Console 與未捕捉錯誤').toEqual([]);
});

test('用連結離開課程再按上一頁：Next.js 還原頁面，練習可以用', async ({ page }) => {
  const errors = watch(page);
  await page.goto(path);
  await works(page);
  await page.evaluate(() => { (window as unknown as { __nav: number }).__nav = 1; });
  const next = lessons.find(l => l.lessonId === 'SA02')!;
  await page.locator('a[rel="next"]').click();
  await expect(page.getByRole('heading', { level: 1 })).toHaveText(next.title);
  await page.goBack();
  await expect(page).toHaveURL(new RegExp(`${path}$`));
  await expect(page.getByRole('heading', { level: 1 })).toHaveText(sa01.title);
  // Restored in the same document (no full load), as a fresh board.
  expect(await page.evaluate(() => (window as unknown as { __nav?: number }).__nav)).toBe(1);
  await works(page);
  // And forward again, then back once more.
  await page.goForward();
  await expect(page.getByRole('heading', { level: 1 })).toHaveText(next.title);
  await page.goBack();
  await expect(page.getByRole('heading', { level: 1 })).toHaveText(sa01.title);
  await works(page);
  expect(errors, 'Console 與未捕捉錯誤').toEqual([]);
});
