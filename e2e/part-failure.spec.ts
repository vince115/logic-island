import { test, expect, type Page } from '@playwright/test';
import { curriculum, lessons } from '@/content/curriculum';
import type { LessonMeta } from '@/content/curriculum/schema';
import { PART_FAILED } from '@/components/curriculum/part-boundary';

/*
 * PART-FAILURE (2026-12-15): an explorer, an editor or a checker comes in a file of its own. When one such file did not
 * arrive (the network dropped, or a deployment had replaced it), Next's error page 「This page couldn’t load」 took the
 * place of the whole lesson, its text included: 43 of the 67 files, 110 of the 417 lessons. Now the part alone says so,
 * in its place, and the rest of the lesson goes on. (The case boards have said it themselves since SA-0a.)
 *
 * A lesson for each way a part is loaded: ML07 the explorers behind ml-entry.tsx, and the file of ml-entry itself; DB05
 * the SQL checker, DB11 and DB14 the database explorers, SA06 the diagram editor, UI07 the design panel, IXD01 the
 * switcher of a preview's states, LLM03 the language explorers.
 *
 * A file can also fail late, when someone is already reading: the rest of the page stays as they had it.
 */
const LESSONS = ['ML07', 'DB05', 'DB11', 'DB14', 'SA06', 'UI07', 'LLM03', 'IXD01'].map(id => lessons.find(l => l.lessonId === id)!);

/** The page's scripts that its HTML does not name as its own: the files of its parts, and what comes later. */
async function partFiles(page: Page, lesson: LessonMeta) {
  const all = new Set<string>(), path = (url: string) => new URL(url).pathname;
  const note = (r: { url(): string }) => { if (/\/_next\/static\/.*\.js$/.test(path(r.url()))) all.add(path(r.url())); };
  page.on('request', note);
  await page.goto(`/curriculum/${lesson.slug}`);
  await expect(page.locator('main fieldset[data-hydration-gate]:disabled')).toHaveCount(0, { timeout: 30_000 });
  page.off('request', note);
  const html = await (await page.request.get(`/curriculum/${lesson.slug}`)).text(), own = new Set([...html.matchAll(/<script\b[^>]*\bsrc="([^"]+)"/g)].map(m => m[1]));
  return [...all].filter(f => !own.has(f));
}

test.beforeEach(({ browserName }) => test.skip(browserName !== 'chromium', 'page.route 在 WebKit 攔不住已預先載入的檔案'));

for (const lesson of LESSONS) test(`${lesson.lessonId}：某個部分的程式檔缺少時，只有那個部分說明，課文與其他部分照常`, async ({ page, context }) => {
  test.setTimeout(180_000);
  const headings = async (p: Page) => p.locator('main').getByRole('heading').allInnerTexts();
  const files = await partFiles(page, lesson), titles = await headings(page), words = (await page.locator('main').innerText()).length;
  let parts = 0;
  for (const file of files) {
    const p = await context.newPage();
    await p.route(u => u.pathname === file, r => r.fulfill({ status: 404, body: '' }));
    await p.goto(`/curriculum/${lesson.slug}`);
    // The page is still this lesson, with every heading of its text.
    await expect(p.getByRole('heading', { level: 1 }), file).toHaveText(lesson.title);
    await expect(p.locator('main fieldset[data-hydration-gate]:disabled'), file).toHaveCount(0, { timeout: 30_000 });
    await expect(p.getByRole('heading', { level: 1 }), file).toHaveText(lesson.title);
    const failed = p.locator('main').getByRole('alert').filter({ hasText: PART_FAILED });
    if (await failed.count()) {
      parts++;
      await expect(failed.first().getByRole('button', { name: '重新整理頁面' })).toBeEnabled();
      expect(await headings(p), '課文的標題都在').toEqual(expect.arrayContaining(titles.filter(t => t === lesson.title || curriculum.contents[lesson.lessonId]!.sections.some(s => s.title === t))));
      expect((await p.locator('main').innerText()).length, '大部分的內容都在').toBeGreaterThan(words / 2);
      // Something else on the page works: the quiz takes an answer.
      const choice = p.locator('#quiz').getByRole('radio').first();
      await choice.check();
      await expect(choice).toBeChecked();
    }
    await p.close();
  }
  expect(parts, '至少有一個檔案屬於這一課的某個部分').toBeGreaterThan(0);
});

test('IXD01：「狀態切換」缺少時，預覽照常執行，只是不能切換狀態', async ({ page, context }) => {
  test.setTimeout(90_000);
  const lesson = LESSONS.at(-1)!, files = await partFiles(page, lesson), frames = await page.locator('main iframe').count();
  expect(frames).toBeGreaterThan(0);
  let seen = false;
  for (const file of files) {
    const p = await context.newPage();
    await p.route(u => u.pathname === file, r => r.fulfill({ status: 404, body: '' }));
    await p.goto(`/curriculum/${lesson.slug}`);
    await expect(p.locator('main fieldset[data-hydration-gate]:disabled')).toHaveCount(0, { timeout: 30_000 });
    const preview = p.locator('main figure', { has: p.getByRole('alert').filter({ hasText: PART_FAILED }) }).filter({ hasText: '瀏覽器裡的結果' }).first();
    if (await preview.count()) { seen = true; await expect(preview.locator('iframe')).toBeVisible(); }
    await p.close();
  }
  expect(seen, '有一個檔案是狀態切換').toBe(true);
});

test('ML07：檔案很晚才確定缺少時，讀到一半的人不受影響：打開的提示、焦點與位置都不變', async ({ page }) => {
  const lesson = LESSONS[0], files = await partFiles(page, lesson);
  let give!: () => void;
  const late = new Promise<void>(r => { give = r; });
  await page.route(u => files.includes(u.pathname), async r => { await late; await r.fulfill({ status: 404, body: '' }); });
  await page.goto(`/curriculum/${lesson.slug}`, { waitUntil: 'commit' });
  // A hint of an exercise far down the page, below the explorers that are going to fail.
  const hint = page.locator('main details').last(), summary = hint.locator('summary');
  await summary.click();
  await expect(hint).toHaveAttribute('open', '');
  await summary.evaluate(e => { e.scrollIntoView({ block: 'center', behavior: 'instant' }); e.focus({ preventScroll: true }); });
  const node = await hint.elementHandle(), top = (await summary.boundingBox())!.y;
  give();
  await expect(page.locator('main').getByRole('alert').filter({ hasText: PART_FAILED }).first()).toBeAttached({ timeout: 30_000 });
  expect(await node!.evaluate(e => e.isConnected), '沒有重畫整頁').toBe(true);
  await expect(hint).toHaveAttribute('open', '');
  await expect(summary).toBeFocused();
  await expect.poll(async () => Math.abs((await summary.boundingBox())!.y - top)).toBeLessThanOrEqual(1);
});

test('「重新整理頁面」：檔案回來之後，那個部分就正常了', async ({ page }) => {
  const lesson = LESSONS[1], files = await partFiles(page, lesson);
  let gone = true;
  await page.route(u => files.includes(u.pathname), r => gone ? r.fulfill({ status: 404, body: '' }) : r.continue());
  await page.goto(`/curriculum/${lesson.slug}`);
  const failed = page.locator('main').getByRole('alert').filter({ hasText: PART_FAILED });
  await expect(failed.first()).toBeVisible();
  gone = false;
  await failed.first().getByRole('button', { name: '重新整理頁面' }).click();
  await expect(page.locator('main').getByRole('button', { name: '檢查' }).first()).toBeEnabled({ timeout: 30_000 });
  await expect(failed).toHaveCount(0);
});
