import { test, expect, type Page } from '@playwright/test';
import { curriculum, lessons } from '@/content/curriculum';
import { LOADING_BAR } from '@/components/curriculum/hydration-gate';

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
  const bars = await bar(page).evaluateAll(all => all.map(b => {
    const r = b.getBoundingClientRect(), points = [[r.left + 12, r.top + 12], [r.right - 12, r.top + 12], [r.left + 12, r.bottom - 12], [r.right - 12, r.bottom - 12]];
    return { place: [r.left, r.top, r.width, r.height].map(Math.round).join(), height: r.height, cut: b.scrollHeight - b.clientHeight, covered: points.filter(([x, y]) => !document.elementFromPoint(x, y)?.hasAttribute('data-loading-bar')).length };
  }));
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

for (const width of [320, 375]) for (const size of [100, 200]) test(`還沒載入時，畫面底部說明原因：${width} px、文字 ${size}%`, async ({ page }) => {
  await page.setViewportSize({ width, height: 800 });
  const release = await openHeld(page, at('ML07'));
  if (size !== 100) await page.addStyleTag({ content: `:root{--text-xs:24px!important;--text-sm:26px!important;--text-base:28px!important;--text-md:32px!important}` });
  // Wherever one is in the lesson.
  for (const part of [0, .5, 1]) {
    await page.evaluate(p => scrollTo({ top: document.documentElement.scrollHeight * p, behavior: 'instant' }), part);
    const [{ height }] = await expectOneBar(page);
    expect(height, '不遮住大半個畫面').toBeLessThanOrEqual(800 / 3);
  }
  release();
  await ready(page);
  await expect(bar(page)).toHaveCount(0);
});

test('平常很快就載入完成：底部的說明不會閃一下', async ({ page }) => {
  await page.addInitScript(() => { const w = window as unknown as { seen: number }; w.seen = 0; const look = () => { if ([...document.querySelectorAll('[data-loading-bar]')].some(b => getComputedStyle(b).visibility === 'visible') && performance.now() < 900) w.seen++; requestAnimationFrame(look); }; requestAnimationFrame(look); });
  await page.goto(at('ML07'));
  await ready(page);
  expect(await page.evaluate(() => (window as unknown as { seen: number }).seen)).toBe(0);
});

test.describe('沒有 JavaScript', () => {
  test.use({ javaScriptEnabled: false });
  test('練習與測驗旁邊或畫面底部說明為什麼不能作答', async ({ page }) => {
    await page.goto(at('ML07'));
    const note = page.locator('#quiz-loading'), seen = (await note.boundingBox())!;
    // A browser that knows there are no scripts shows the notes in the page; one that does not shows the bar.
    if (seen.height > 10) await expect(bar(page)).toHaveCount(0); else await expect(bar(page).last()).toBeInViewport();
  });
});
