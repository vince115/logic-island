import { test, expect } from '@playwright/test';
import { curriculum, lessons } from '@/content/curriculum';
import { alertPlanAnswer } from '@/lib/devops/dashboard-check';

/*
 * The exercises in which a rule for a dashboard is written (CICD11, CICD15, KUB12 and later lessons): a rule that never stops
 * firing is refused, and the reason can be read without scrolling sideways; the lesson's own rule then passes (2026-12-16: the
 * first one passed too). What the check counts is tested in tests/alert-always-on.test.ts.
 */
const RULES = lessons.flatMap(l => (curriculum.contents[l.lessonId]?.devops?.exercises ?? []).flatMap(e => e.kind === 'alert-rule' && 'dashboard' in e.plan ? [{ lesson: l, title: e.title, plan: e.plan }] : []));

for (const { lesson, title, plan } of RULES) test(`${lesson.lessonId}「${title}」：一直在觸發的規則不通過，並寫出原因；課程的規則通過`, async ({ page }) => {
  await page.goto(`/curriculum/${lesson.slug}`);
  const card = page.getByRole('article', { name: title, exact: true }), threshold = card.getByLabel('門檻（整數）'), check = card.getByRole('button', { name: '檢查答案' });
  await expect(card).toContainText('沒有事故時也常常在觸發（超過四分之一的時間）的不算');
  await card.getByLabel('指標').selectOption(plan.reference.series); await card.getByLabel('比較').selectOption('>='); await threshold.fill('0'); await card.getByLabel('持續多久才觸發（分鐘）').fill('0'); await check.click();
  const reason = card.getByRole('listitem').filter({ hasText: '平常就在響的告警，收到的人會習慣忽略它' }); await expect(reason).toBeVisible(); await expect(card).toContainText('還沒通過：'); await expect(card).not.toContainText('正確。');
  expect(await reason.evaluate(e => e.scrollWidth - e.clientWidth)).toBeLessThanOrEqual(0); expect(await page.evaluate(() => document.documentElement.scrollWidth - innerWidth)).toBeLessThanOrEqual(0);
  const good = alertPlanAnswer(plan.reference); await card.getByLabel('比較').selectOption(good.op); await threshold.fill(good.threshold); await card.getByLabel('視窗計算').selectOption(good.agg); if (good.window) await card.getByLabel('視窗長度（分鐘）').fill(good.window);
  await card.getByLabel('持續多久才觸發（分鐘）').fill(good.for); await check.click(); await expect(card).toContainText('正確。'); await expect(reason).toHaveCount(0);
});
