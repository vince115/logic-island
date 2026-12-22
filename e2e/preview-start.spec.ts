import { expect, test, type Locator, type Page } from '@playwright/test';
import { curriculum, lessons } from '../src/content/curriculum';
import { WEB_FILE_LABELS } from '../src/lib/webcode/lesson';
import { PAGE_POLICY, rewritten } from './preview-outside';
import { settled } from './web-previews';

/*
 * PREVIEW-START (KNOWN_ISSUES P1-58): a learner's page finds its frame at its size from its first script on. Chrome runs a
 * sandboxed frame in a process of its own; a frame that came into the lesson with its page already began at 0 × 0 there.
 * MOB04's slider measures its track once, when the page starts: with 0 px it could not be moved, by pointer or by keys, in
 * 9 of 10 visits. And a preview that told its height at that moment kept a height that was never right.
 * The headless shell of the other specs has no such process, so playwright.isolation.config.ts runs this in the whole Chromium.
 */
const lesson = lessons.find(l => l.lessonId === 'MOB04')!, MOB04 = `/curriculum/${lesson.slug}`, VISITS = 5;
test.describe.configure({ timeout: 120_000 });

test('MOB04：預覽與檢查的頁面，第一段程式執行時就量得到自己的寬度', async ({ page }) => {
  await page.addInitScript(() => {
    if (top !== window) return;
    const w = window as unknown as { __sizes: string[] }; w.__sizes = [];
    addEventListener('message', e => { const size = (e.data as { size?: string } | null)?.size; if (size) w.__sizes.push(size); });
  });
  // The first thing in the page, before its policy.
  await rewritten(page, PAGE_POLICY, "<script>parent.postMessage({ size: innerWidth + ' x ' + innerHeight }, '*');</script>$&");
  const sizes = () => page.evaluate(() => (window as unknown as { __sizes: string[] }).__sizes);
  for (let visit = 1; visit <= VISITS; visit++) {
    await page.goto(MOB04);
    await settled(page);
    const before = (await sizes()).length, x = page.locator('[data-web-exercise="mob04-x-keys"]');
    expect(before).toBeGreaterThanOrEqual(await page.locator('[data-web-preview]').count());
    await x.getByRole('button', { name: '檢查' }).click();
    await expect(x.getByText(/^還沒通過：/)).toBeVisible({ timeout: 30_000 });
    expect((await sizes()).length, 'the checks have told theirs too').toBeGreaterThan(before);
    expect((await sizes()).filter(size => /^0 x|x 0$/.test(size)), `visit ${visit}`).toEqual([]);
  }
});

/** The knob's place, and what the page shows of it. */
const placed = (preview: Locator) => preview.contentFrame().locator('#knob').evaluate(knob => ({ left: (knob as HTMLElement).offsetLeft, value: Number(document.querySelector('#value')!.textContent) }));
async function dragged(page: Page, preview: Locator, by: number) {
  const knob = preview.contentFrame().locator('#knob'), box = (await knob.boundingBox())!, [x, y] = [box.x + box.width / 2, box.y + box.height / 2];
  // The pointer is on the knob, as the frame sees it: right after the page has scrolled, Chrome may still send a press to the page around
  // a frame of another process (1 of 200 drags, with six browsers at a time; the slider itself was well).
  await expect.poll(async () => { await page.mouse.move(x + 1, y); await page.mouse.move(x, y); return knob.evaluate(e => e.matches(':hover')); }, 'the pointer is on the knob').toBe(true);
  await page.mouse.down();
  await page.mouse.move(x + by / 2, y, { steps: 4 });
  await page.mouse.move(x + by, y, { steps: 4 });
  await page.mouse.up();
}
test('MOB04 範例的滑桿：每次打開都拖得動，方向鍵也能用', async ({ page }) => {
  for (let visit = 1; visit <= VISITS; visit++) {
    await page.goto(MOB04);
    await settled(page);
    const preview = page.locator('[data-web-example="mob04-ex-slider"] iframe');
    await preview.scrollIntoViewIfNeeded();
    await dragged(page, preview, 60);
    await expect.poll(() => placed(preview), `visit ${visit}: dragged by 60 px`).toEqual({ left: 60, value: 60 });
    await preview.contentFrame().locator('#knob').focus();
    for (let i = 0; i < 3; i++) await page.keyboard.press('ArrowRight');
    await expect.poll(() => placed(preview), `visit ${visit}: three steps to the right`).toEqual({ left: 90, value: 90 });
    await page.keyboard.press('ArrowLeft');
    await expect.poll(() => placed(preview), `visit ${visit}: and one back`).toEqual({ left: 80, value: 80 });
  }
});

test('MOB04：四個練習的正確答案都通過', async ({ page }) => {
  await page.goto(MOB04);
  await settled(page);
  for (const x of curriculum.contents.MOB04!.webCode!.exercises) {
    const box = page.locator(`[data-web-exercise="${x.id}"]`);
    for (const kind of ['html', 'css', 'js'] as const) if (x.starter[kind] !== undefined && x.solution[kind] !== undefined) await box.getByRole('textbox', { name: `${x.title}：${WEB_FILE_LABELS[kind]}` }).fill(x.solution[kind]!);
    await box.getByRole('button', { name: '檢查' }).click();
    await expect(box.getByText(/^(?:全部通過。|還沒通過：|沒有檢查完：)/), x.id).toHaveText('全部通過。', { timeout: 30_000 });
  }
});
