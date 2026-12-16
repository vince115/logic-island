import { test, expect, type Page } from '@playwright/test';
import { chromiumOnly, isSiteConsoleError, isSitePageError, trackNavigation } from './browser-input';
import { curriculum, lessons } from '@/content/curriculum';

/*
 * The machine-learning explorers while their code is loading (docs/curriculum/ML7C_PCA_EXPLORER.md §3). Their chunk is
 * held at the network, as in exercise-hydration.spec.ts (Chromium only):
 * - ML01 (the data explorer's own frame) and ML18 (the frame the others share): the charts and tables are there, the
 *   controls are off and a note says why; once loaded they work, the note is gone and the keyboard focus did not move;
 * - ML01–ML25, DL01–DL09, DL11–DL25, GEN03–GEN07, GEN09–GEN15, LLM04 and LLM06: every explorer ends up usable, with no note left, nothing focused and nothing on the console.
 * The note's text is repeated here: ml-parts.tsx brings styles, which the test process does not load.
 */
const LOADING = '圖與表格現在就能看；按鈕、滑桿與選單還在載入，載入完成才能操作。';
const ML = lessons.filter(l => /^(ML(0[1-9]|1[0-9]|2[0-5])|DL0[1-9]|DL1[1-9]|DL2[0-5]|GEN0[3-7]|GEN09|GEN1[0-5]|LLM0[46])$/.test(l.lessonId));
/** The explorers that have something to operate: ML01's first one is a short table alone. */
const operable = (l: typeof ML[number]) => curriculum.contents[l.lessonId]!.ml!.explorers.filter(x => x.id !== 'ml01-needs').length;

function watch(page: Page) {
  const errors: string[] = [];
  trackNavigation(page);
  page.on('console', m => { if (isSiteConsoleError(page, m)) errors.push(`console: ${m.text()}`); });
  page.on('pageerror', e => { if (isSitePageError(page, e)) errors.push(`pageerror: ${e.message}`); });
  return errors;
}
async function hold(page: Page, mark: string) {
  let release!: () => void, held = 0, open = 0;
  const released = new Promise<void>(r => { release = r; });
  await page.route('**/*.js', async route => {
    open++;
    const response = await route.fetch();
    if ((await response.text()).includes(mark)) { held++; await released; }
    await route.fulfill({ response });
    open--;
  });
  return { release, held: () => held, open: () => open };
}

for (const lesson of ML.filter(l => l.lessonId === 'ML01' || l.lessonId === 'ML18')) test(`${lesson.lessonId} 探索器的程式載入很慢：圖與表格看得到，控制項停用並說明原因；載入後可以操作，鍵盤焦點不變`, async ({ page }) => {
  chromiumOnly(page, 'page.route 攔下已預先載入的 chunk');
  test.setTimeout(90_000);
  const errors = watch(page), gate = await hold(page, LOADING), all = page.locator('[data-ml-explorer]:has(fieldset[data-hydration-gate])'), box = all.first(), views = box.getByRole('group', { name: '檢視方式' }).getByRole('button');
  const focused = () => page.evaluate(() => document.activeElement!.getAttribute('data-test-focus'));
  try {
    await page.goto(`/curriculum/${lesson.slug}`, { waitUntil: 'domcontentloaded' });
    await expect(all).toHaveCount(operable(lesson));
    await expect.poll(gate.held, { message: 'the explorers\' chunk is being held' }).toBeGreaterThan(0);
    await expect(page.getByText(LOADING)).toHaveCount(operable(lesson));
    await expect(box.locator('fieldset[data-hydration-gate]')).toHaveAccessibleDescription(LOADING);
    expect(await views.count()).toBeGreaterThan(1);
    await expect(all.locator('button:enabled, input:enabled, select:enabled')).toHaveCount(0);
    await expect(all.locator('svg[role="img"], table').first()).toBeVisible();
    await expect(box.getByRole('heading', { level: 3 })).toBeVisible();
    await page.locator('main a[href]').first().evaluate((a: HTMLElement) => { a.setAttribute('data-test-focus', 'mine'); a.focus(); });
    expect(await focused()).toBe('mine');
  } finally {
    gate.release();
  }
  await expect(page.getByText(LOADING)).toHaveCount(0, { timeout: 60_000 });
  expect(await focused()).toBe('mine');
  await expect(views.nth(1)).toBeEnabled();
  await views.nth(1).click();
  await expect(views.nth(1)).toHaveAttribute('aria-pressed', 'true');
  // Every script answered before the route goes: a request being answered then would be handled twice.
  await page.waitForLoadState('networkidle');
  await expect.poll(gate.open).toBe(0);
  await page.unrouteAll({ behavior: 'wait' });
  expect(errors, 'Console 與未捕捉錯誤').toEqual([]);
});

test('ML01–ML25、DL01–DL09、DL11–DL25、GEN03–GEN07、GEN09–GEN15、LLM04、LLM06：載入之後每個探索器都可以操作，沒有留下載入說明，也沒有搶走焦點', async ({ page }) => {
  test.setTimeout(240_000);
  const errors = watch(page);
  for (const l of ML) await test.step(l.lessonId, async () => {
    await page.goto(`/curriculum/${l.slug}`);
    const gates = page.locator('[data-ml-explorer] fieldset[data-hydration-gate]');
    await expect(gates).toHaveCount(operable(l));
    await expect(page.getByText(LOADING)).toHaveCount(0, { timeout: 30_000 });
    await expect(page.locator('[data-ml-explorer] fieldset[data-hydration-gate]:disabled')).toHaveCount(0);
    expect(await page.evaluate(() => document.activeElement === document.body)).toBe(true);
  });
  expect(errors, 'Console 與未捕捉錯誤').toEqual([]);
});
