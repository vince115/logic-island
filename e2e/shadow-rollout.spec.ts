import { test, expect } from '@playwright/test';
import { curriculum, lessons } from '@/content/curriculum';

/*
 * OPS06 (batch 137): the shadow phase on the rollout simulator, in a real browser at desktop and phone size. The numbers
 * are the lesson's own: 900 requests a minute, 50% copied for 3 minutes, 40‰ of them errors. What is computed is tested
 * in tests/devops-shadow*.test.ts; here, that the controls reach it, by pointer and by keyboard alone.
 */
const lesson = lessons.find(l => l.lessonId === 'OPS06')!, devops = curriculum.contents.OPS06!.devops!;
const title = (id: string) => devops.rollouts!.find(r => r.id === id)!.title;

test.beforeEach(async ({ page }) => { await page.goto(`/curriculum/${lesson.slug}`); });

test('影子階段：錯誤不會到達客人；複製太少就不能判定；關掉之後由金絲雀擋下', async ({ page }) => {
  const box = page.locator('main [data-devops-explorer="rollout"]').filter({ has: page.getByRole('heading', { name: title('ops06-shadow'), exact: true }) });
  const report = box.locator('[data-shadow]'), totals = box.getByLabel('整段時間的總計');
  await expect(report).toHaveAttribute('data-shadow', 'fail');
  await expect(report).toContainText('複製了 1,350 個請求給 模型 B，其中 54 個錯誤（40‰）');
  await expect(totals).toContainText('模型 B 0');

  await box.getByLabel('複製多少請求（%）').fill('10');
  await expect(report).toHaveAttribute('data-shadow', 'insufficient');
  await expect(report).toContainText('請求太少，不足以判定');

  await box.getByLabel('複製多少請求（%）').fill('0');
  await expect(box.getByRole('alert')).toBeVisible();
  await expect(report).toHaveCount(0);

  await box.getByRole('checkbox', { name: /先複製一部分請求給/ }).uncheck();
  await expect(box.getByRole('alert')).toHaveCount(0);
  await expect(totals).not.toContainText('模型 B 0');
  await box.getByRole('button', { name: '恢復課程的設定' }).click();
  await expect(report).toHaveAttribute('data-shadow', 'fail');
});

test('練習只用鍵盤：影子太小會說明原因，改好就通過', async ({ page }) => {
  const exercise = devops.exercises.at(-1)!, card = page.getByRole('article', { name: exercise.title, exact: true });
  // The exercise is disabled until the page is ready. fill() and click() wait for that, focus() does not: the keys went nowhere (main bd618b83).
  const put = async (label: RegExp, value: string) => {
    const field = card.getByLabel(label);
    await expect(field).toBeEnabled(); await field.focus(); await page.keyboard.press('ControlOrMeta+a'); await page.keyboard.type(value); await expect(field).toHaveValue(value);
  };
  const check = async () => { const button = card.getByRole('button', { name: '檢查答案' }); await expect(button).toBeEnabled(); await button.focus(); await page.keyboard.press('Enter'); };
  await expect(card).toContainText('如果新版本有影子看不到的問題，同樣的步驟要做到');
  await put(/影子：複製多少請求/, '10'); await put(/影子：觀察幾分鐘/, '2'); await put(/^各步驟/, '20/3, 50/3, 100/3'); await check();
  await expect(card).toContainText('影子階段只複製了 180 個請求，樣本不足');
  await put(/影子：複製多少請求/, '50'); await put(/^各步驟/, '100/1'); await check();
  await expect(card).toContainText('影子看不到的問題：');
  await put(/影子：複製多少請求/, '40'); await put(/^各步驟/, '20/3, 50/3, 100/3'); await check();
  await expect(card).toContainText('正確。');
});
