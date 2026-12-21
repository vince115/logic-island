import { expect, test, type Page } from '@playwright/test';
import { curriculum, lessons } from '@/content/curriculum';
import { isWebCheck, WEB_FILE_LABELS, WEB_LIMITS } from '@/lib/webcode/lesson';

/*
 * RWD10-SAFARI (KNOWN_ISSUES P1-51): how wide an image is by its `sizes`, after the page's width has changed. A browser may
 * choose an image again when its window changes, and need not (HTML, "react to environment changes"): Chromium and Firefox
 * do, WebKit only when a media condition in `sizes` turns, not when `100vw` alone is another number. So a right answer to
 * RWD10's exercise was refused in Safari. One width after another, here in the exercise's check and in its preview; the
 * wrong answers fail at the same checks in every browser, and at no others.
 * playwright.isolation.config.ts runs this in WebKit and Firefox too: in Chromium it passed before the fix.
 */
const lesson = lessons.find(l => l.lessonId === 'RWD10')!, exercise = curriculum.contents.RWD10!.webCode!.exercises.find(x => x.id === 'rwd10-ex-sizes')!;
const answer = exercise.solution.html!, SIZES = 'sizes="(min-width: 700px) 50vw, 100vw"', WIDTHS = [[400, 400], [699, 699], [700, 350], [1000, 500]] as const;
const boxOf = (page: Page) => page.locator(`[data-web-exercise="${exercise.id}"]`);
/** The checks (0: the descriptors; 1–4: the photo's width at 400, 699, 700 and 1000 px) that this page does not pass. */
async function failed(page: Page, html: string) {
  const box = boxOf(page), checks = box.locator('li[data-step="check"]');
  await box.getByRole('textbox', { name: `${exercise.title}：${WEB_FILE_LABELS.html}` }).fill(html);
  await expect(box.locator('li[data-ok]')).toHaveCount(0);
  await box.getByRole('button', { name: '檢查' }).click();
  await expect(box.locator('li[data-step="check"][data-ok]')).toHaveCount(5, { timeout: WEB_LIMITS.timeoutMs });
  return (await checks.evaluateAll(all => all.map(li => li.getAttribute('data-ok')))).flatMap((ok, i) => ok === 'true' ? [] : [i]);
}

test.beforeEach(async ({ page }) => { await page.goto(`/curriculum/${lesson.slug}`); });

test('RWD10 的 sizes 練習：正確答案的每一種寫法都通過', async ({ page }) => {
  expect(exercise.steps.filter(isWebCheck).map(s => s.check)).toEqual(['count', 'box', 'box', 'box', 'box']); expect(answer.split(SIZES)).toHaveLength(2);
  for (const sizes of [SIZES, 'sizes="(width >= 700px) 50vw, 100vw"', 'sizes="(width < 700px) 100vw, 50vw"', 'sizes="(min-width: 700px) calc(100vw / 2), 100vw"'])
    expect(await failed(page, answer.replace(SIZES, sizes)), sizes).toEqual([]);
  await expect(boxOf(page).getByText('全部通過。')).toBeVisible();
});

test('RWD10 的 sizes 練習：每一種錯誤都不通過，而且只錯在該錯的寬度', async ({ page }) => {
  // No `sizes`, a percentage in it, or `100vw` first: the whole window at every width. The x descriptors: always 400 px.
  const wrong = [[3, 4], [0, 2, 3, 4], [3, 4], [3, 4]]; expect(exercise.mistakes).toHaveLength(wrong.length);
  for (const [i, m] of exercise.mistakes.entries()) expect(await failed(page, m.files.html!), m.why.slice(0, 20)).toEqual(wrong[i]);
});

test('sizes 寫在 picture 的 source 上：照片的寬度也跟著視窗變', async ({ page }) => {
  const [, src, srcset] = /src="([^"]+)"\s+srcset="([^"]+)"/.exec(answer)!;
  // Only the first check fails, which looks for the descriptors on #photo itself.
  expect(await failed(page, `<picture>\n  <source srcset="${srcset}" ${SIZES}>\n  <img id="photo" alt="餅乾" src="${src}">\n</picture>`)).toEqual([0]);
});

test('預覽：由窄到寬、再由寬到窄，照片的寬度都和課文說的一樣', async ({ page }) => {
  const box = boxOf(page);
  await box.getByRole('textbox', { name: `${exercise.title}：${WEB_FILE_LABELS.html}` }).fill(answer);
  await box.getByRole('button', { name: '執行' }).click();
  const seen = () => box.frameLocator('iframe').locator('#photo').evaluate(el => [window.innerWidth, Math.round(el.getBoundingClientRect().width)]);
  await expect(box.frameLocator('iframe').locator(`#photo[sizes]`)).toBeVisible();
  for (const [width, photo] of [...WIDTHS, ...[...WIDTHS].reverse()]) {
    await box.getByRole('button', { name: `${width}px`, exact: true }).click();
    // Chromium draws no frame that is out of the window, and chooses its images when it draws: on a phone the page is below.
    await box.locator('iframe').evaluate(el => el.scrollIntoView({ block: 'center' }));
    await expect.poll(seen, { message: `${width}px` }).toEqual([width, photo]);
  }
  // Its own attribute is as it was written.
  expect(await box.frameLocator('iframe').locator('#photo').getAttribute('sizes')).toBe('(min-width: 700px) 50vw, 100vw');
});
