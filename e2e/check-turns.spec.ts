import { test, expect, type Page } from '@playwright/test';
import { focusReady, isSiteConsoleError, isSitePageError, trackNavigation } from './browser-input';
import { curriculum, lessons } from '@/content/curriculum';
import { isWebCheck, moduleNames, WEB_LIMITS, type WebExercise } from '@/lib/webcode/lesson';

/*
 * FIX-CHECK-TURNS (2026-12-12): a check has the lesson page's one thread to itself (lib/webcode/turns.ts; its rules are
 * in tests/webcode-turns.test.ts): the previews that loaded beside it took up to half of its 6 s on a slow one. This looks
 * at the frames themselves, so it fails without the turns on a fast computer too, where the check passes either way. The
 * slow one is FE15's test in preview-focus.spec.ts.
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
/** Every preview of the lesson is there, has reported, and what it reported is on the page: nothing moves by itself any more. */
async function allLoaded(page: Page, web: { examples: unknown[]; exercises: unknown[] }) {
  await expect.poll(async () => (await frames(page)).filter(x => x.what === 'reported').length, { timeout: 30_000 }).toBe(web.examples.length + web.exercises.length);
  let height = -1;
  await expect.poll(async () => { const was = height; height = await page.evaluate(() => document.documentElement.scrollHeight); return height === was; }, { intervals: [200] }).toBe(true);
}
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
  await box.getByText('全部通過。').waitFor({ timeout: 60_000 });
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

// A lesson with an exercise that is checked once and whose script the learner writes, so the check can be made to pass, to
// fail and to run out of time.
const once = (x: WebExercise) => x.starter.js !== undefined && !x.variants?.length && !x.design;
const plain = lessons.find(l => curriculum.contents[l.lessonId]?.webCode?.exercises.some(once))!, plainWeb = curriculum.contents[plain.lessonId]!.webCode!;
/** The same scroll position and the same place on the screen, but for rounding. */
const same = (a: number[], b: number[]) => a.every((x, i) => Math.abs(x - b[i]) <= 2);
const LEFT = "location.replace('about:blank');";
for (const { how, js, verdict } of [
  { how: '通過', js: undefined, verdict: /^全部通過。$/ },
  { how: '未通過', js: '', verdict: /^還沒通過：/ },
  { how: '逾時', js: LEFT, verdict: /^沒有檢查完：/ },
]) test(`按下「檢查」（連按兩次）時還在載入的預覽先停下來並說明，檢查${how}之後重新載入到完成；焦點與捲動位置不變`, async ({ page }) => {
  test.setTimeout(90_000);
  const exercise = plainWeb.exercises.find(once)!, example = plainWeb.examples[0];
  const errors = await watchFrames(page);
  await page.goto(`/curriculum/${plain.slug}`);
  const box = page.locator(`[data-web-exercise="${exercise.id}"]`), check = box.getByRole('button', { name: /^檢查/ }), view = page.locator(`[data-web-example="${example.id}"]`);
  for (const [kind, label] of [['html', 'HTML'], ['css', 'CSS'], ['js', 'JavaScript']] as const)
    if (exercise.starter[kind] !== undefined) await box.getByRole('textbox', { name: `${exercise.title}：${label}`, exact: true }).fill(kind === 'js' && js !== undefined ? js : exercise.solution[kind]!);
  await focusReady(check);
  await allLoaded(page, plainWeb);
  // 「檢查」 is pressed, twice, in the very moment the example's new frame is there, before it can have loaded. What stands
  // in its place, where the page is scrolled to and where the button is are written down as long as the check runs.
  const before = await page.evaluate(([exampleId, exerciseId]) => {
    const button = (box: string, name: string) => [...document.querySelectorAll(`${box} button`)].find(b => b.textContent === name) as HTMLElement;
    const seen = (window as unknown as { __frames: unknown[] }).__frames, from = seen.length, check = button(`[data-web-exercise="${exerciseId}"]`, '檢查');
    const where = () => [window.scrollY, check.getBoundingClientRect().top], start = where(), places: number[][] = [], said = new Set<string>();
    const note = () => places.push(where());
    Object.assign(window, { __places: places, __said: said });
    const look = () => { if (check.textContent !== '檢查中…') return; note(); said.add(document.querySelector(`[data-web-example="${exampleId}"]`)!.textContent!); requestAnimationFrame(look); };
    new MutationObserver((list, me) => { if (list.some(m => [...m.addedNodes].some(x => x instanceof HTMLIFrameElement))) { me.disconnect(); note(); check.click(); setTimeout(() => check.click()); requestAnimationFrame(look); } }).observe(document.querySelector(`[data-web-example="${exampleId}"]`)!, { childList: true, subtree: true });
    button(`[data-web-example="${exampleId}"]`, '執行').click();
    return { from, start };
  }, [example.id, exercise.id]);
  await expect(box.getByText(verdict).first()).toBeVisible({ timeout: 30_000 });
  await expect(check).toBeFocused();
  const during = await page.evaluate(() => { const w = window as unknown as { __places: number[][]; __said: Set<string> }; return { places: w.__places, said: [...w.__said] }; });
  // From the press on (running the example again had already emptied its output, which is as it was before).
  expect(during.places.length).toBeGreaterThan(1);
  expect(during.places.filter(at => !same(at, during.places[0])), `檢查期間的捲動位置與按鈕位置（按下時 ${during.places[0]}）`).toEqual([]);
  expect(during.said.every(x => x.includes('正在檢查答案，這個預覽先暫停，檢查完會自動載入。')), '檢查期間預覽的說明').toBe(true);
  expect(during.said.length).toBeGreaterThan(0);
  await expect(view.locator('iframe[title$="：頁面預覽"]')).toHaveCount(1);
  await expect(page.getByText(/這個預覽先暫停/)).toHaveCount(0);
  await expect.poll(async () => loadingIn(await frames(page)), { timeout: 20_000 }).toBe(js === LEFT ? 1 : 0);
  const what = (await frames(page)).slice(before.from).map(x => x.what), last = what.lastIndexOf('checked');
  // One check for two presses. The preview is made, taken away by the check, and made and loaded after it (as is the
  // exercise's own preview, with the learner's answer; the page that went away never reports).
  expect(what.filter(x => x === 'check')).toHaveLength(1);
  expect(what.slice(0, last).filter(x => x === 'preview' || x === 'stopped' || x === 'reported')).toEqual(['preview', 'stopped']);
  expect(what.slice(last).filter(x => x === 'preview')).toHaveLength(2);
  expect(what.slice(last).filter(x => x === 'reported')).toHaveLength(js === LEFT ? 1 : 2);
  // The example's page is there, not an empty frame.
  expect(await view.locator('iframe').contentFrame().locator('body *').count()).toBeGreaterThan(0);
  await expect(check).toBeFocused();
  await expect.poll(async () => same(await page.evaluate(id => [window.scrollY, [...document.querySelectorAll(`[data-web-exercise="${id}"] button`)].find(b => b.textContent === '檢查')!.getBoundingClientRect().top], exercise.id), before.start), { message: '全部載入完之後回到原來的位置' }).toBe(true);
  expect(errors, 'Console 與未捕捉錯誤').toEqual([]);
});

test('已經載入完的預覽不受檢查影響：學習者在裡面打的字與做過的事都還在', async ({ page }) => {
  test.setTimeout(60_000);
  const typed = /<input(?![^>]*type="(?:checkbox|radio|submit|button|hidden|range|file|color|date)")[^>]*>/;
  const lesson = lessons.find(l => { const web = curriculum.contents[l.lessonId]?.webCode; return web?.exercises.some(x => !x.design) && web.examples.some(x => typed.test(x.files.html ?? '')); })!, web = curriculum.contents[lesson.lessonId]!.webCode!;
  const example = web.examples.find(x => typed.test(x.files.html ?? ''))!, exercise = web.exercises.find(x => !x.design)!;
  await watchFrames(page);
  await page.goto(`/curriculum/${lesson.slug}`);
  const check = page.locator(`[data-web-exercise="${exercise.id}"]`).getByRole('button', { name: /^檢查/ }), frame = page.locator(`[data-web-example="${example.id}"] iframe[title$="：頁面預覽"]`);
  await focusReady(check);
  await allLoaded(page, web);
  const field = frame.contentFrame().locator('input:not([type]), input[type="text"], input[type="email"], input[type="search"], input[type="number"], input[type="tel"], input[type="password"]').first();
  const value = await field.getAttribute('type') === 'number' ? '12' : 'kept';
  await field.fill(value);
  await frame.evaluate(f => { (window as unknown as { __same: Element }).__same = f; });
  await focusReady(check);
  await page.keyboard.press('Enter');
  await expect(check).toHaveText('檢查', { timeout: 30_000 });
  await expect(page.locator(`[data-web-exercise="${exercise.id}"]`).getByText(/^(全部通過。|還沒通過：)/)).toBeVisible();
  await expect(field).toHaveValue(value);
  expect(await frame.evaluate(f => (window as unknown as { __same: Element }).__same === f), '同一個框架').toBe(true);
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

// A check the learner overtakes. The answer it checks sends its page away, so it would run for its whole 6 s: however
// fast the computer is, it is still running when the learner goes on.
const KIND = { html: 'HTML', css: 'CSS', js: 'JavaScript' } as const;
async function checkThatHangs(page: Page) {
  const exercise = plainWeb.exercises.find(once)!, errors = await watchFrames(page);
  await page.goto(`/curriculum/${plain.slug}`);
  const box = page.locator(`[data-web-exercise="${exercise.id}"]`), check = box.getByRole('button', { name: /^檢查/ });
  const field = (kind: keyof typeof KIND) => box.getByRole('textbox', { name: `${exercise.title}：${KIND[kind]}`, exact: true });
  for (const kind of ['html', 'css'] as const) if (exercise.starter[kind] !== undefined) await field(kind).fill(exercise.solution[kind]!);
  await field('js').fill(LEFT);
  await focusReady(check);
  await allLoaded(page, plainWeb);
  const from = (await frames(page)).length;
  // The example is run again at the press, so one preview is still loading: the check stops it, and it has to come back.
  await page.evaluate(([id, own]) => {
    const button = (box: string, name: string) => [...document.querySelectorAll(`${box} button`)].find(b => b.textContent === name) as HTMLElement;
    new MutationObserver((list, me) => { if (list.some(m => [...m.addedNodes].some(x => x instanceof HTMLIFrameElement))) { me.disconnect(); button(`[data-web-exercise="${own}"]`, '檢查').click(); } }).observe(document.querySelector(`[data-web-example="${id}"]`)!, { childList: true, subtree: true });
    button(`[data-web-example="${id}"]`, '執行').click();
  }, [plainWeb.examples[0].id, exercise.id]);
  await expect(page.locator('iframe[title="check"]')).toHaveCount(1);
  await expect(check).toHaveText('檢查中…');
  const since = async () => (await frames(page)).slice(from);
  /** The check was stopped there and then, not at the end of its 6 s, and the preview it had stopped has loaded. */
  const stoppedAtOnce = async () => {
    await expect(page.locator('iframe[title="check"]')).toHaveCount(0);
    const seen = await since(), began = seen.find(x => x.what === 'check')!.at, ended = seen.find(x => x.what === 'checked')!.at;
    expect(ended - began, '檢查的框架留了多久').toBeLessThan(WEB_LIMITS.timeoutMs - 500);
    await expect(page.getByText(/這個預覽先暫停/)).toHaveCount(0);
  };
  return { exercise, errors, box, check, field, since, stoppedAtOnce, verdict: box.getByText(/^(全部通過。|還沒通過：.*|沒有檢查完：.*)$/) };
}

test('檢查途中改了答案再按一次：前一次立刻停下，只看新的答案，晚到的結果不會蓋過它；焦點與輸入都在', async ({ page }) => {
  test.setTimeout(90_000);
  const { exercise, errors, check, field, since, stoppedAtOnce, verdict } = await checkThatHangs(page), answer = exercise.solution.js!;
  await field('js').fill(answer);
  await expect(check).toHaveText('檢查');
  await stoppedAtOnce();
  await expect(field('js')).toBeFocused();
  await expect(field('js')).toHaveValue(answer);
  await expect(verdict).toHaveCount(0);
  await check.focus();
  await page.keyboard.press('Enter');
  await expect(verdict).toHaveText('全部通過。', { timeout: 30_000 });
  // The first check's time runs out only now: nothing comes of it.
  const first = (await since()).find(x => x.what === 'check')!.at;
  await page.waitForFunction(until => performance.now() > until, first + WEB_LIMITS.timeoutMs + 1000);
  await expect(verdict).toHaveText('全部通過。');
  await expect(check).toBeFocused();
  await expect(field('js')).toHaveValue(answer);
  expect((await since()).filter(x => x.what === 'check'), '兩次按下，兩次檢查').toHaveLength(2);
  await expect.poll(async () => loadingIn(await frames(page)), { timeout: 20_000 }).toBe(0);
  expect(errors, 'Console 與未捕捉錯誤').toEqual([]);
});

test('檢查途中按「重設」：檢查立刻停下，不留下結果，被暫停的預覽載入到完成', async ({ page }) => {
  test.setTimeout(90_000);
  const { exercise, errors, box, check, field, since, stoppedAtOnce, verdict } = await checkThatHangs(page);
  await box.getByRole('button', { name: '重設' }).click();
  await expect(check).toHaveText('檢查');
  await stoppedAtOnce();
  await expect(field('js')).toHaveValue(exercise.starter.js!);
  await expect.poll(async () => loadingIn(await frames(page)), { timeout: 20_000 }).toBe(0);
  const first = (await since()).find(x => x.what === 'check')!.at;
  await page.waitForFunction(until => performance.now() > until, first + WEB_LIMITS.timeoutMs + 1000);
  await expect(verdict).toHaveCount(0);
  expect((await since()).filter(x => x.what === 'check')).toHaveLength(1);
  expect(errors, 'Console 與未捕捉錯誤').toEqual([]);
});

test('檢查途中離開這一課：檢查跟著結束，下一課的預覽照常載入，回來之後也能再檢查', async ({ page }) => {
  test.setTimeout(90_000);
  const { exercise, errors, box, check, field, stoppedAtOnce, verdict } = await checkThatHangs(page);
  const others = new Map(lessons.filter(l => l.lessonId !== plain.lessonId && curriculum.contents[l.lessonId]?.webCode).map(l => [`/curriculum/${l.slug}`, l]));
  const href = (await page.locator('a[href^="/curriculum/"]:visible').evaluateAll(all => all.map(a => a.getAttribute('href')!))).find(h => others.has(h))!, next = curriculum.contents[others.get(href)!.lessonId]!.webCode!;
  const from = (await frames(page)).length;
  await page.locator(`a[href="${href}"]:visible`).first().click();
  await expect(page).toHaveURL(new RegExp(`${href}$`));
  await stoppedAtOnce();
  const count = next.examples.length + next.exercises.length;
  await expect.poll(async () => (await frames(page)).slice(from).filter(x => x.what === 'reported').length, { message: '下一課的預覽都載入了', timeout: 30_000 }).toBe(count);
  await page.goBack();
  for (const kind of Object.keys(KIND) as (keyof typeof KIND)[]) if (exercise.starter[kind] !== undefined) await field(kind).fill(exercise.solution[kind]!);
  await focusReady(check);
  await page.keyboard.press('Enter');
  await expect(verdict).toHaveText('全部通過。', { timeout: 30_000 });
  await expect(box.getByRole('button', { name: '檢查', exact: true })).toBeFocused();
  expect(errors, 'Console 與未捕捉錯誤').toEqual([]);
});
