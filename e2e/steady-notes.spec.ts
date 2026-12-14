import { test, expect, type Page } from '@playwright/test';
import { curriculum, lessons } from '@/content/curriculum';
import { EXERCISE_LOADING, LOADING_BAR, QUIZ_LOADING } from '@/components/curriculum/hydration-gate';

/*
 * CLICK-LOST-A (2026-12-15): the notes that say why an exercise and the quiz are still disabled stood in the page and
 * went away once it was ready: 111 px for every exercise, 127 px for the quiz, in all the lessons. A visitor who pressed
 * something at that moment let go of something else, and WebKit, which does not keep the place, dropped the press
 * (ML07, 「參考解答」). Now they take no room: each is there for screen readers, and what one sees is a single bar at the
 * bottom of the window. Without JavaScript nothing goes away, so there the notes stand in the page as they always did.
 *
 * The page's scripts are held at the network until release(). A script that the page preloads is not held by WebKit and
 * Firefox, so the preloads are taken out of the document first; the document's own content is not touched.
 */
const at = (id: string) => `/curriculum/${lessons.find(l => l.lessonId === id)!.slug}`;
/** A lesson for every kind of exercise, the first that has one. Their previews are another matter (CLICK-LOST-B). */
const kinds = new Map<string, string>();
for (const l of lessons) for (const [kind, part] of Object.entries(curriculum.contents[l.lessonId] ?? {}))
  if (!kinds.has(kind) && (part as { exercises?: unknown[] } | undefined)?.exercises?.length) kinds.set(kind, l.lessonId);

async function openHeld(page: Page, url: string) {
  let release!: () => void; const released = new Promise<void>(r => { release = r; });
  await page.route('**/curriculum/*', async route => {
    if (route.request().resourceType() !== 'document') return route.continue();
    const response = await route.fetch(), headers = { ...response.headers() }; delete headers.link;
    await route.fulfill({ response, headers, body: (await response.text()).replace(/<link\b[^>]*\bas="script"[^>]*>/g, '') });
  });
  await page.route('**/_next/static/**/*.js', async route => { await released; await route.continue(); });
  await page.goto(url, { waitUntil: 'domcontentloaded' });
  // The styles are there. (`document.fonts.ready` and `load` would wait for the held scripts in WebKit.)
  await page.waitForFunction(() => [...document.querySelectorAll<HTMLLinkElement>('link[rel="stylesheet"]')].every(l => l.sheet));
  // What a web-code exercise shows of its page grows with that page, notes or not (CLICK-LOST-B): here it keeps one height.
  await page.addStyleTag({ content: 'main [class*="_live"]{height:600px!important;overflow:hidden!important}' });
  await still(page);
  await expect(page.locator('#quiz').getByRole('button', { name: '提交答案' })).toBeDisabled();
  return release;
}
/** Ready: every gate of the page is open. */
const ready = (page: Page) => expect(page.locator('#quiz button[type="submit"]:disabled, main fieldset[data-hydration-gate]:disabled')).toHaveCount(0, { timeout: 60_000 });
/** The heights of the exercises and of the quiz. */
const heights = (page: Page) => page.evaluate(() => ({
  boxes: [...document.querySelectorAll('main fieldset[data-hydration-gate]:not([role="none"])')].map(g => g.parentElement!.getBoundingClientRect().height),
  quiz: document.querySelector('#quiz form')!.getBoundingClientRect().height,
}));
/**
 * Waits until the heights have been the same for half a second. WebKit draws a page 6 px narrower at first and puts that
 * right about 0.14 s after its first paint, with the scripts still held (measured 2026-12-15): not what this is about.
 */
async function still(page: Page) {
  let last = '', since = Date.now();
  await expect.poll(async () => { const now = JSON.stringify(await heights(page)); if (now !== last) { last = now; since = Date.now(); } return Date.now() - since; }, { intervals: [50], timeout: 20_000 }).toBeGreaterThanOrEqual(500);
}
const bar = (page: Page) => page.getByText(LOADING_BAR).filter({ visible: true });
/** One bar for all the parts that are loading: whole in the window, with nothing over it and none of its words cut off. */
async function expectOneBar(page: Page) {
  // Each waits its second from when the browser first drew it, so they come a few frames apart.
  await expect(bar(page)).toHaveCount(await page.locator('[data-loading-bar]').count());
  await expect(bar(page).last()).toBeInViewport({ ratio: 1 });
  const bars = await bar(page).evaluateAll(all => {
    // The bar lets presses through, and so does the question what is on top at a place. For that question alone it does not.
    for (const b of all) (b as HTMLElement).style.pointerEvents = 'auto';
    const seen = all.map(b => {
      const r = b.getBoundingClientRect(), points = [[r.left + 12, r.top + 12], [r.right - 12, r.top + 12], [r.left + 12, r.bottom - 12], [r.right - 12, r.bottom - 12]];
      return { place: [r.left, r.top, r.width, r.height].map(Math.round).join(), height: r.height, cut: b.scrollHeight - b.clientHeight, covered: points.filter(([x, y]) => !document.elementFromPoint(x, y)?.hasAttribute('data-loading-bar')).length };
    });
    for (const b of all) (b as HTMLElement).style.pointerEvents = '';
    return seen;
  });
  expect(new Set(bars.map(b => b.place)).size, '所有停用區塊的說明疊成同一條').toBe(1);
  for (const b of bars) { expect(b.covered, '沒有被別的東西蓋住').toBe(0); expect(b.cut, '文字沒有被切掉').toBeLessThanOrEqual(0); }
  return bars;
}

test.afterEach(({ page }) => page.unrouteAll({ behavior: 'ignoreErrors' }));

for (const [kind, id] of kinds) test(`載入完成前後高度不變：${kind}（${id}）`, async ({ page }) => {
  test.setTimeout(90_000);
  const release = await openHeld(page, at(id)), before = await heights(page);
  expect(before.boxes.length, '有練習').toBeGreaterThan(0);
  expect((await expectOneBar(page)).length, '每個練習與測驗都有').toBeGreaterThanOrEqual(before.boxes.length + 1);
  release();
  await ready(page);
  const after = await heights(page);
  expect(after.boxes.length).toBe(before.boxes.length);
  // One pixel is for rounding.
  after.boxes.forEach((h, i) => expect(Math.abs(h - before.boxes[i]), `第 ${i + 1} 個練習：${before.boxes[i]} → ${h}`).toBeLessThanOrEqual(1));
  expect(Math.abs(after.quiz - before.quiz), `測驗：${before.quiz} → ${after.quiz}`).toBeLessThanOrEqual(1);
});

test('按住「參考解答」的同時載入完成：放開之後照樣展開', async ({ page }) => {
  test.setTimeout(90_000);
  const release = await openHeld(page, at('ML07'));
  const answer = page.locator('main details', { has: page.locator('summary', { hasText: '參考解答' }) }).last(), summary = answer.locator('summary');
  await summary.evaluate(s => s.scrollIntoView({ block: 'center', behavior: 'instant' }));
  const place = (await summary.boundingBox())!;
  await page.mouse.move(place.x + 40, place.y + place.height / 2);
  await page.mouse.down();
  release();
  await ready(page);
  await page.mouse.up();
  await expect(answer).toHaveAttribute('open', '');
});

/** Text at 200 %, as a phone's own text size does it: the words grow, the window does not. */
const LARGE = ':root{--text-xs:24px!important;--text-sm:26px!important;--text-base:28px!important;--text-md:32px!important}';
for (const [width, height] of [[320, 568], [375, 667], [568, 320], [844, 390]]) for (const size of [100, 200]) test(`還沒載入時，畫面底部說明原因：${width}×${height} px、文字 ${size}%`, async ({ page }) => {
  await page.setViewportSize({ width, height });
  const release = await openHeld(page, at('ML07'));
  if (size !== 100) await page.addStyleTag({ content: LARGE });
  // Wherever one is in the lesson.
  for (const part of [0, .5, 1]) {
    await page.evaluate(p => scrollTo({ top: document.documentElement.scrollHeight * p, behavior: 'instant' }), part);
    const [{ height: tall }] = await expectOneBar(page);
    expect(tall, '不超過畫面高度的三分之一').toBeLessThanOrEqual(height / 3);
  }
  // Whoever goes through the page with the keyboard sees where they are: nothing that gets the focus is under the bar.
  const under = await page.evaluate(() => {
    const bar = document.querySelector('[data-loading-bar]')!.getBoundingClientRect(), all = [...document.querySelectorAll<HTMLElement>('main a[href], main summary')].filter(e => e.offsetParent);
    return { of: all.length, under: all.filter(e => {
      e.focus();
      const r = e.getBoundingClientRect();
      return r.left < bar.right && r.right > bar.left && r.top >= bar.top - 1 && r.bottom <= bar.bottom + 1;
    }).map(e => e.textContent!.trim().slice(0, 20)) };
  });
  expect(under.of).toBeGreaterThan(10);
  expect(under.under, '取得焦點的連結沒有整個被蓋住').toEqual([]);
  release();
  await ready(page);
  await expect(bar(page)).toHaveCount(0);
});

test('底部的說明不接收點按：按在它上面，會按到下面的「參考解答」', async ({ page }) => {
  await openHeld(page, at('ML07'));
  await expectOneBar(page);
  const answer = page.locator('main details', { has: page.locator('summary', { hasText: '參考解答' }) }).first(), summary = answer.locator('summary');
  const place = (await bar(page).last().boundingBox())!, middle = place.y + place.height / 2;
  await summary.evaluate((s, y) => { const r = s.getBoundingClientRect(); scrollBy({ top: r.top + r.height / 2 - y, behavior: 'instant' }); }, middle);
  const under = (await summary.boundingBox())!, x = Math.max(under.x, place.x) + 20;
  expect(Math.abs(under.y + under.height / 2 - middle), '「參考解答」在說明下面').toBeLessThan(2);
  expect(x).toBeLessThan(Math.min(under.x + under.width, place.x + place.width));
  await page.mouse.click(x, middle);
  await expect(answer).toHaveAttribute('open', '');
});

test('底部的說明出現與消失：版面、捲動位置與焦點都不變', async ({ page }) => {
  const release = await openHeld(page, at('ML07'));
  const link = page.locator('main a[href]').nth(3);
  await link.focus();
  const look = () => page.evaluate(() => ({ height: document.documentElement.scrollHeight, width: document.documentElement.scrollWidth, at: scrollY, focus: document.activeElement?.textContent }));
  // The bar's second is an animation, so it can be put back to before it and after it: no waiting.
  const second = (end: boolean) => page.evaluate(e => { for (const b of document.querySelectorAll('[data-loading-bar]')) for (const a of b.getAnimations()) if (e) a.finish(); else { a.pause(); a.currentTime = 0; } }, end);
  // An animation that has ended is not among the animations any more.
  if (await bar(page).count()) await page.evaluate(() => { for (const b of document.querySelectorAll<HTMLElement>('[data-loading-bar]')) { b.style.display = 'none'; void b.offsetWidth; b.style.display = ''; } });
  await second(false);
  await expect(bar(page)).toHaveCount(0);
  const before = await look();
  expect(before.focus).toBe(await link.textContent());
  await second(true);
  await expectOneBar(page);
  expect(await look()).toEqual(before);
  release();
  await ready(page);
  await expect(bar(page)).toHaveCount(0);
  await expect(link).toBeFocused();
});

test('朗讀軟體只讀到練習與測驗自己的說明，讀不到底部那一條', async ({ page }) => {
  await openHeld(page, at('ML07'));
  await expectOneBar(page);
  const read = await page.locator('main').ariaSnapshot(), times = (words: string) => read.split(words).length - 1;
  expect(times(LOADING_BAR)).toBe(0);
  expect(times(QUIZ_LOADING)).toBe(1);
  expect(times(EXERCISE_LOADING)).toBe(curriculum.contents.ML07!.ml!.exercises.length);
});

test('底部說明的對比：淺色與深色都達到 4.5:1', async ({ page }) => {
  await openHeld(page, at('ML07'));
  for (const theme of ['light', 'dark']) {
    const ratio = await page.evaluate(t => {
      document.documentElement.dataset.theme = t;
      const s = getComputedStyle(document.querySelector('[data-loading-bar]')!), paint = document.createElement('canvas').getContext('2d', { willReadFrequently: true })!;
      const light = (c: string) => { paint.clearRect(0, 0, 1, 1); paint.fillStyle = c; paint.fillRect(0, 0, 1, 1); const [r, g, b, a] = paint.getImageData(0, 0, 1, 1).data; if (a !== 255) throw new Error(`not opaque: ${c}`); const [x, y, z] = [r, g, b].map(v => v / 255).map(v => v <= .04045 ? v / 12.92 : ((v + .055) / 1.055) ** 2.4); return .2126 * x + .7152 * y + .0722 * z; };
      const [a, b] = [light(s.color), light(s.backgroundColor)].sort((x, y) => y - x);
      return (a + .05) / (b + .05);
    }, theme);
    expect(ratio, theme).toBeGreaterThanOrEqual(4.5);
  }
});

test('手機底部的安全區：說明整條在它上面', async ({ page, browserName }) => {
  test.skip(browserName !== 'chromium', '只有 Chromium 可以模擬安全區');
  await openHeld(page, at('ML07'));
  const gap = () => bar(page).last().evaluate(b => innerHeight - b.getBoundingClientRect().bottom);
  await expectOneBar(page);
  const before = await gap();
  await (await page.context().newCDPSession(page)).send('Emulation.setSafeAreaInsetsOverride', { insets: { bottom: 34 } });
  await expect.poll(gap).toBe(before + 34);
  await expectOneBar(page);
});

/** JavaScript is on, and files of the page do not come (they were replaced by a deployment, or the network dropped). */
for (const [which, every] of [['全部的程式檔都', true], ['一個共用的程式檔', false]] as const) test(`${which}載入失敗：控制項停用，畫面底部一直說明原因`, async ({ page, request }) => {
  const url = at('ML07'), first = /<script\b[^>]*\bsrc="([^"]+)"/.exec(await (await request.get(url)).text())![1], missing: string[] = [];
  await page.route('**/_next/static/**/*.js*', async route => {
    if (!every && !route.request().url().endsWith(first)) return route.continue();
    missing.push(route.request().url());
    await route.fulfill({ status: 404, body: '' });
  });
  await page.goto(url);
  expect(missing.length).toBeGreaterThan(0);
  await expectOneBar(page);
  await expect(page.locator('#quiz').getByRole('button', { name: '提交答案' })).toBeDisabled();
  expect(await page.locator('main fieldset[data-hydration-gate]:disabled').count()).toBe(await page.locator('main fieldset[data-hydration-gate]').count());
  // What there is to read is there, and so are the links.
  await expect(page.getByRole('heading', { level: 1 })).toHaveText(lessons.find(l => l.lessonId === 'ML07')!.title);
});

for (const reducedMotion of ['no-preference', 'reduce'] as const) test(`平常很快就載入完成：底部的說明不會閃一下（減少動態效果：${reducedMotion === 'reduce' ? '開' : '關'}）`, async ({ page }) => {
  await page.emulateMedia({ reducedMotion });
  await page.addInitScript(() => { const w = window as unknown as { seen: number }; w.seen = 0; const look = () => { if ([...document.querySelectorAll('[data-loading-bar]')].some(b => getComputedStyle(b).visibility === 'visible') && performance.now() < 900) w.seen++; requestAnimationFrame(look); }; requestAnimationFrame(look); });
  await page.goto(at('ML07'));
  await ready(page);
  expect(await page.evaluate(() => (window as unknown as { seen: number }).seen)).toBe(0);
});

test.describe('沒有 JavaScript', () => {
  test.use({ javaScriptEnabled: false });
  test('練習與測驗旁邊說明為什麼不能作答，底部沒有說明', async ({ page }) => {
    await page.goto(at('ML07'));
    await expect(bar(page)).toHaveCount(0);
    const notes = page.locator('main p[id$="-loading"]');
    expect(await notes.count()).toBeGreaterThan(curriculum.contents.ML07!.ml!.exercises.length);
    for (const note of await notes.all()) {
      const { width, height } = (await note.boundingBox())!;
      expect(Math.min(width, height), '看得見').toBeGreaterThan(20);
    }
  });
});
