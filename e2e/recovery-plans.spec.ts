import { test as base, expect, type Locator, type Page } from '@playwright/test';
import { curriculum, lessons } from '@/content/curriculum';
import { cheapestPlans, type RecoveryTarget } from '@/lib/ops/sim';
import { expectedOpsAnswer, NO_PLAN, opsFields, type OpsAnswer } from '@/lib/ops/check';
import type { OpsExercise } from '@/content/curriculum/schema';
import { focusReady, isSiteConsoleError, isSitePageError, trackNavigation } from './browser-input';
import { enlargeText } from './large-text';

/*
 * CLD-6: the recovery lessons (CLD14, the last stage of CLD15) as a learner uses them, by keyboard: the steps around a restore, the comparison of
 * plans and the choice of one. The answers are the simulator's (src/lib/ops), never written here.
 */
const test = base.extend<{ consoleGuard: void }>({
  consoleGuard: [async ({ page }, use) => {
    const errors: string[] = [];
    trackNavigation(page);
    page.on('console', message => { if (isSiteConsoleError(page, message)) errors.push(message.text()); });
    page.on('pageerror', error => { if (isSitePageError(page, error)) errors.push(error.message); });
    await use();
    expect(errors, 'Console 與未捕捉錯誤').toEqual([]);
  }, { auto: true }],
});
const recovery = lessons.filter(l => curriculum.contents[l.lessonId]?.ops?.plans);
const noOverflow = (page: Page) => page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth);
const press = async (control: Locator, key: string) => { await focusReady(control); await control.page().keyboard.press(key); };
const opsOf = (lessonId: string) => curriculum.contents[lessonId as 'CLD14']!.ops!;

/** Enters an answer by keyboard: a radio button with Space, a number by typing it. */
async function enter(box: Locator, e: OpsExercise, answer: OpsAnswer) {
  if (e.task === 'choose-plan') {
    const radio = box.locator(`input[type=radio][value="${answer.plan}"]`);
    await press(radio, 'Space');
    return expect(radio).toBeChecked();
  }
  for (const [k, v] of Object.entries(answer)) { await focusReady(box.getByLabel(opsFields(e)[k])); await box.page().keyboard.type(String(v)); }
}

test('至少一堂課有復原方案的比較', () => { expect(recovery.map(l => l.lessonId)).toEqual(expect.arrayContaining(['CLD14', 'CLD15'])); });

for (const lesson of recovery) {
  test(`${lesson.lessonId}：只用鍵盤做每一題；每一個常見錯誤都不通過，清除後模擬器的答案通過`, async ({ page }) => {
    await page.goto(`/curriculum/${lesson.slug}`);
    for (const e of opsOf(lesson.lessonId).exercises) {
      const box = page.getByRole('article', { name: e.title, exact: true }), check = box.getByRole('button', { name: '檢查答案' });
      await expect(check).toBeEnabled();
      for (const m of e.mistakes) {
        await enter(box, e, m.answer);
        await press(check, 'Enter');
        await expect(box.getByText('還沒通過：'), `${e.id}：${m.why}`).toBeVisible();
        await press(box.getByRole('button', { name: '清除' }), 'Enter');
        await expect(box.getByText('還沒通過：')).toHaveCount(0);
      }
      // Every plan that is right passes: two that cost the same, or 「沒有方案達標」 when none meets the targets.
      const right: OpsAnswer[] = e.task === 'choose-plan' ? (cheapestPlans(e.options, e.target).map(o => o.id).concat(NO_PLAN).slice(0, cheapestPlans(e.options, e.target).length || 1)).map(plan => ({ plan })) : [expectedOpsAnswer(e)];
      for (const answer of right) {
        await enter(box, e, answer);
        await press(check, 'Enter');
        await expect(box.getByText('正確。'), `${e.id} ${JSON.stringify(answer)}`).toBeVisible();
      }
    }
  });

  test(`${lesson.lessonId}：比較表跟著目標與故障改變，重設回到一開始`, async ({ page }) => {
    await page.goto(`/curriculum/${lesson.slug}`);
    for (const e of opsOf(lesson.lessonId).plans!) {
      const box = page.locator('main div', { has: page.getByRole('heading', { name: e.title, exact: true }) }).last(), status = box.getByRole('status');
      /** What the comparer must say for these targets, by the simulator: the cheapest plan, or that none meets them (CLD15 starts there). */
      const says = (target: RecoveryTarget) => cheapestPlans(e.options, target)[0]?.name ?? '沒有方案達標', first = says(e.target);
      await expect(status).toContainText(first);
      const strict = Math.min(...e.rtos);
      await box.getByLabel('RTO：最慢恢復').selectOption(String(strict));
      await expect(status).toContainText(says({ ...e.target, rto: strict }));
      // Each press of a box turns that failure on or off.
      const toggled = (['delete', 'account'] as const).reduce<RecoveryTarget['against']>((on, f) => on.includes(f) ? on.filter(x => x !== f) : [...on, f], e.target.against);
      for (const f of ['資料被誤刪', '帳號被入侵，備份也被刪除']) await press(box.getByRole('checkbox', { name: f }), 'Space');
      await expect(status).toContainText(says({ ...e.target, rto: strict, against: toggled }));
      // With the loosest targets a plan is found, and its price is on the page.
      await press(box.getByRole('button', { name: '重設' }), 'Enter');
      const loose = { ...e.target, rpo: Math.max(...e.rpos), rto: Math.max(...e.rtos) }, [best] = cheapestPlans(e.options, loose);
      await box.getByLabel('RPO：最多遺失').selectOption(String(loose.rpo)); await box.getByLabel('RTO：最慢恢復').selectOption(String(loose.rto));
      await expect(status).toContainText(best.name); await expect(status).toContainText(best.monthly.toLocaleString('en-US'));
      await press(box.getByRole('button', { name: '重設' }), 'Enter');
      await expect(status).toContainText(first);
    }
  });

  // globals.css makes every input as wide as its row: beside such a radio button a plan had one character to a line on a phone.
  test(`${lesson.lessonId}：方案的文字用滿整行，選項緊跟在框的旁邊，比較表的欄名與數字不折行`, async ({ page }) => {
    await page.goto(`/curriculum/${lesson.slug}`);
    await expect(page.getByRole('button', { name: '檢查答案' }).first()).toBeEnabled();
    for (const plan of await page.locator('article label:has(> input[type=radio])').all()) {
      const [label, radio, words] = await Promise.all([plan.boundingBox(), plan.getByRole('radio').boundingBox(), plan.locator(':scope > span').boundingBox()]);
      expect(radio!.width, 'the radio button').toBeLessThanOrEqual(24);
      expect(words!.x - radio!.x - radio!.width, 'between it and the words').toBeLessThanOrEqual(16);
      expect(label!.x + label!.width - words!.x, 'the room of the words').toBeGreaterThan(label!.width * 0.8);
    }
    for (const box of await page.locator('main label:has(> input[type=checkbox])').all()) {
      const gap = await box.evaluate(l => { const box = l.querySelector('input')!, input = box.getBoundingClientRect(), words = document.createRange(); words.setStartAfter(box); words.setEndAfter(l.lastChild!); return { box: input.width, gap: words.getBoundingClientRect().left - input.right, lines: [...words.getClientRects()].filter((x, i, all) => i === 0 || x.top - all[i - 1].top > 8).length, high: l.getBoundingClientRect().height }; });
      expect(gap.box, await box.innerText()).toBeLessThanOrEqual(24);
      expect(gap.gap, await box.innerText()).toBeLessThanOrEqual(12);
      expect(gap.lines, await box.innerText()).toBe(1);
      expect(gap.high, await box.innerText()).toBeGreaterThanOrEqual(24);
    }
    for (const e of opsOf(lesson.lessonId).plans!) {
      const table = page.getByRole('region', { name: `${e.title}：比較表` }).getByRole('table');
      const lines = await table.evaluate(t => [...t.querySelectorAll('thead th, tbody td:nth-of-type(n + 2):nth-of-type(-n + 4)')].map(c => { const r = document.createRange(); r.selectNodeContents(c); return [c.textContent, new Set([...r.getClientRects()].map(x => Math.round(x.top))).size]; }));
      expect(lines.length).toBeGreaterThan(6);
      expect(lines.filter(([, n]) => n !== 1), 'the cells that break').toEqual([]);
    }
  });

  test(`${lesson.lessonId}：文字放大到 200%，方案與比較表都在畫面寬度內`, async ({ page }) => {
    await page.goto(`/curriculum/${lesson.slug}`);
    await expect(page.getByRole('button', { name: '檢查答案' }).first()).toBeEnabled();
    expect(await noOverflow(page)).toBeLessThanOrEqual(0);
    await enlargeText(page);
    expect(await noOverflow(page)).toBeLessThanOrEqual(0);
    for (const plan of await page.locator('article fieldset label').all()) {
      const [box, outer] = await Promise.all([plan.boundingBox(), page.viewportSize()]);
      expect(box!.x + box!.width).toBeLessThanOrEqual(outer!.width);
    }
  });
}
