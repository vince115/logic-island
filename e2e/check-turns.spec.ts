import { test, expect, type Page } from '@playwright/test';
import { focusReady, isSiteConsoleError, isSitePageError, trackNavigation } from './browser-input';
import { curriculum, lessons } from '@/content/curriculum';
import { isWebCheck, moduleNames, WEB_LIMITS } from '@/lib/webcode/lesson';

/*
 * FIX-CHECK-TURNS (2026-12-12): a check has the lesson page's one thread to itself (lib/webcode/turns.ts; its rules are
 * in tests/webcode-turns.test.ts). FE15 on GitHub ran out of its 6 s with a correct answer, because nine previews loaded
 * beside its check. This looks at the frames themselves, so it fails without the turns on a fast computer too, where the
 * check passes either way. The slow one is FE15's test in preview-focus.spec.ts.
 */
interface Seen { at: number; what: 'preview' | 'reported' | 'stopped' | 'check' | 'checked' | 'again' | 'compiled' }
/**
 * Writes down when each preview's frame and each check's frame is made, when a preview first reports, or goes before it
 * did, when a check's frame goes, and when a preview has taken in what the compiler said of it (its document is built then, before its frame is made).
 */
async function watchFrames(page: Page) {
  const errors: string[] = [];
  trackNavigation(page);
  page.on('console', m => { if (isSiteConsoleError(page, m)) errors.push(`console: ${m.text()}`); });
  page.on('pageerror', e => { if (isSitePageError(page, e)) errors.push(`pageerror: ${e.message}`); });
  await page.addInitScript(() => {
    if (window.top !== window) return;
    const seen: { at: number; what: string }[] = [], loading = new Set<HTMLIFrameElement>();
    (window as unknown as { __frames: typeof seen }).__frames = seen;
    const write = (what: string) => seen.push({ at: Math.round(performance.now()), what });
    const said = (n: Node | null) => (n instanceof Element ? n : n?.parentElement)?.closest('[role="status"][aria-label$="：型別檢查"]')?.textContent;
    const framesIn = (n: Node) => n instanceof HTMLIFrameElement ? [n] : n instanceof Element ? [...n.querySelectorAll('iframe')] : [];
    new MutationObserver(list => {
      for (const m of list) {
        if (m.addedNodes.length + m.removedNodes.length || m.type === 'characterData') { const text = said(m.target); if (text && !text.startsWith('正在載入')) write('compiled'); }
        for (const f of [...m.removedNodes].flatMap(framesIn)) { if (loading.delete(f)) write('stopped'); if (f.title === 'check') write('checked'); }
        for (const f of [...m.addedNodes].flatMap(framesIn)) if (f.title === 'check') write('check'); else if (f.title.endsWith('：頁面預覽')) { loading.add(f); write('preview'); }
      }
    }).observe(document, { childList: true, subtree: true, characterData: true });
    window.addEventListener('message', event => { for (const f of loading) if (f.contentWindow === event.source) { loading.delete(f); write('reported'); } }, true);
  });
  return errors;
}
/** How many of the previews made so far are still loading. */
const loadingIn = (seen: Seen[]) => seen.filter(x => x.what === 'preview').length - seen.filter(x => x.what === 'reported' || x.what === 'stopped').length;
const frames = (page: Page) => page.evaluate(() => (window as unknown as { __frames: Seen[] }).__frames);
const lessonOf = (id: string) => lessons.find(l => l.lessonId === id)!;
const fe15 = lessonOf('FE15'), tested = curriculum.contents.FE15!.webCode!.exercises.find(x => x.id === 'fe15-x-tests')!;

test('FE15：檢查時沒有別的預覽在載入，之後每一個預覽都會跑完；焦點一直在「檢查」', async ({ page }) => {
  test.setTimeout(180_000);
  const errors = await watchFrames(page);
  await page.goto(`/curriculum/${fe15.slug}`, { waitUntil: 'domcontentloaded' });
  const box = page.locator(`[data-web-exercise="${tested.id}"]`), check = box.getByRole('button', { name: /^檢查/ });
  for (const name of moduleNames(tested.starter)) await box.getByRole('textbox', { name: `${tested.title}：${name}`, exact: true }).fill(tested.solution.modules![name]);
  await focusReady(check);
  // The press comes early, as in the failure: the previews are still being prepared. On a fast computer they may be done
  // before the check's frame is made, so another page is run again while that frame is there, whatever the computer.
  await page.evaluate(id => {
    const again = [...document.querySelectorAll('button')].find(b => b.textContent === '執行' && !b.closest(`[data-web-exercise="${id}"]`))!;
    const watch = new MutationObserver(() => {
      if (!document.querySelector('iframe[title="check"]')) return;
      watch.disconnect();
      (window as unknown as { __frames: { at: number; what: string }[] }).__frames.push({ at: Math.round(performance.now()), what: 'again' });
      again.click();
    });
    watch.observe(document.body, { childList: true, subtree: true });
  }, tested.id);
  await page.keyboard.press('Enter');
  await expect(box.getByText('全部通過。')).toBeVisible({ timeout: 60_000 });
  await expect(check).toBeFocused();
  // Every preview is made and reports: none was left waiting.
  const all = page.locator('iframe[title$="：頁面預覽"]'), wanted = curriculum.contents.FE15!.webCode!.examples.length + curriculum.contents.FE15!.webCode!.exercises.length;
  await expect(all).toHaveCount(wanted, { timeout: 60_000 });
  await expect.poll(async () => loadingIn(await frames(page)), { timeout: 60_000 }).toBe(0);
  const seen = await frames(page), first = seen.findIndex(x => x.what === 'check'), last = seen.findLastIndex(x => x.what === 'checked');
  expect(seen.filter(x => x.what === 'check')).toHaveLength(1 + (tested.variants?.length ?? 0));
  const before = seen.slice(0, first), during = seen.slice(first, last);
  expect(during.filter(x => x.what === 'again'), '檢查期間再按一次「執行」').toHaveLength(1);
  expect(loadingIn(before), '檢查開始時還在載入的預覽').toBe(0);
  expect(during.filter(x => x.what === 'preview'), '檢查期間開始載入的預覽').toEqual([]);
  // Nor is one prepared: on a slow device, nine pages' compiled files taken in beside the check took a quarter of its 6 s.
  expect(during.filter(x => x.what === 'compiled'), '檢查期間處理的編譯結果').toEqual([]);
  expect(seen.slice(last).filter(x => x.what === 'compiled').length, '檢查之後處理的編譯結果').toBeGreaterThan(0);
  await expect(check).toBeFocused();
  expect(errors, 'Console 與未捕捉錯誤').toEqual([]);
});

test('按下「檢查」時還在載入的預覽會停下來，檢查完再重新載入；檢查不用等它', async ({ page }) => {
  test.setTimeout(60_000);
  const lesson = lessons.find(l => curriculum.contents[l.lessonId]?.webCode?.exercises.some(x => !x.design))!, web = curriculum.contents[lesson.lessonId]!.webCode!;
  const exercise = web.exercises.find(x => !x.design)!, example = web.examples[0];
  const errors = await watchFrames(page);
  await page.goto(`/curriculum/${lesson.slug}`);
  const box = page.locator(`[data-web-exercise="${exercise.id}"]`), check = box.getByRole('button', { name: /^檢查/ });
  for (const [kind, label] of [['html', 'HTML'], ['css', 'CSS'], ['js', 'JavaScript']] as const)
    if (exercise.starter[kind] !== undefined) await box.getByRole('textbox', { name: `${exercise.title}：${label}`, exact: true }).fill(exercise.solution[kind]!);
  await focusReady(check);
  await expect.poll(async () => { const s = await frames(page); return s.length > 0 && loadingIn(s) === 0; }).toBe(true);
  // 「檢查」 is pressed in the very moment the example's new frame is there, before it can have loaded.
  const from = await page.evaluate(([exampleId, exerciseId]) => {
    const button = (box: string, name: string) => [...document.querySelectorAll(`${box} button`)].find(b => b.textContent === name) as HTMLElement;
    const seen = (window as unknown as { __frames: unknown[] }).__frames, n = seen.length;
    new MutationObserver((list, me) => { if (list.some(m => [...m.addedNodes].some(x => x instanceof HTMLIFrameElement))) { me.disconnect(); button(`[data-web-exercise="${exerciseId}"]`, '檢查').click(); } }).observe(document.querySelector(`[data-web-example="${exampleId}"]`)!, { childList: true, subtree: true });
    button(`[data-web-example="${exampleId}"]`, '執行').click();
    return n;
  }, [example.id, exercise.id]);
  await expect(box.getByText('全部通過。')).toBeVisible({ timeout: 30_000 });
  await expect(check).toBeFocused();
  const view = page.locator(`[data-web-example="${example.id}"] iframe[title$="：頁面預覽"]`);
  await expect(view).toHaveCount(1);
  await expect.poll(async () => loadingIn(await frames(page))).toBe(0);
  const what = (await frames(page)).slice(from).map(x => x.what), last = what.lastIndexOf('checked');
  // Made, taken away by the check, and made and loaded after it (as is the exercise's own preview, with the answer).
  expect(what.slice(0, last).filter(x => x === 'preview' || x === 'stopped' || x === 'reported')).toEqual(['preview', 'stopped']);
  expect(what.slice(last).filter(x => x === 'preview' || x === 'reported').sort()).toEqual(['preview', 'preview', 'reported', 'reported']);
  expect(errors, 'Console 與未捕捉錯誤').toEqual([]);
});

test('頁面沒有在時限內回答時寫「沒有檢查完」，不算通過也不寫未通過；改好之後再按一次就通過', async ({ page }) => {
  test.setTimeout(120_000);
  // Any exercise whose script the learner writes and that is checked once: a page that goes away never answers.
  const lesson = lessons.find(l => curriculum.contents[l.lessonId]?.webCode?.exercises.some(x => x.starter.js !== undefined && !x.variants?.length && !x.design))!;
  const exercise = curriculum.contents[lesson.lessonId]!.webCode!.exercises.find(x => x.starter.js !== undefined && !x.variants?.length && !x.design)!;
  const checks = exercise.steps.filter(isWebCheck).length;
  await watchFrames(page);
  await page.goto(`/curriculum/${lesson.slug}`, { waitUntil: 'domcontentloaded' });
  const box = page.locator(`[data-web-exercise="${exercise.id}"]`), check = box.getByRole('button', { name: /^檢查/ }), script = box.getByRole('textbox', { name: `${exercise.title}：JavaScript`, exact: true });
  await script.fill('');
  await script.fill("location.replace('about:blank');");
  await focusReady(check);
  await page.keyboard.press('Enter');
  await expect(check).toHaveText('檢查中…');
  await expect(box.getByText(`沒有檢查完：${checks} 項還沒有結果，不算通過。`)).toBeVisible({ timeout: 30_000 });
  await expect(check).toBeFocused();
  await expect(box.getByText(/全部通過|還沒通過/)).toHaveCount(0);
  await expect(box.locator('li[data-step="check"][data-ok]')).toHaveCount(0);
  await expect(box.locator('li[data-step="check"]').first()).toContainText(`頁面沒有在 ${WEB_LIMITS.timeoutMs / 1000} 秒內完成載入與檢查`);
  // The hidden frame is gone after its 6 s, and the page goes on.
  const seen = await frames(page), from = seen.find(x => x.what === 'check')!.at, to = seen.find(x => x.what === 'checked')!.at;
  expect(to - from).toBeGreaterThanOrEqual(WEB_LIMITS.timeoutMs - 50);
  await expect(page.locator('iframe[title="check"]')).toHaveCount(0);
  for (const [kind, label] of [['html', 'HTML'], ['css', 'CSS'], ['js', 'JavaScript']] as const)
    if (exercise.starter[kind] !== undefined) await box.getByRole('textbox', { name: `${exercise.title}：${label}`, exact: true }).fill(exercise.solution[kind]!);
  await focusReady(check);
  await page.keyboard.press('Enter');
  await expect(box.getByText('全部通過。')).toBeVisible({ timeout: 30_000 });
});
