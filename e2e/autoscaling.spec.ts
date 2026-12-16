import { test, expect } from '@playwright/test';
import { curriculum, lessons } from '@/content/curriculum';
import { focusReady, pickByTyping } from './browser-input';

/*
 * OPS08 (batch 140): load, the queue and automatic scaling (D8) in a real browser, at desktop and phone size. What is
 * computed is tested in tests/devops-scaling*.test.ts and ops08-numbers.test.ts; here, that the controls reach it, by
 * pointer and by keyboard alone, and that a phone shows every box of the tables to fill in.
 */
const lesson = lessons.find(l => l.lessonId === 'OPS08')!, devops = curriculum.contents.OPS08!.devops!;
const title = (id: string) => devops.scalings!.find(s => s.id === id)!.title;

test.beforeEach(async ({ page }) => { await page.goto(`/curriculum/${lesson.slug}`); });

test('擴展模擬：換規則、拿掉佇列上限、填錯與恢復', async ({ page }) => {
  const explorer = (id: string) => page.locator('main [data-devops-explorer="scaling"]').filter({ has: page.getByRole('heading', { name: title(id), exact: true }) });
  const exam = explorer('ops08-exam'), totals = exam.getByLabel('整段時間的總計'), mine = exam.getByRole('row', { name: /^你的設定/ });
  await expect(exam).toContainText('模擬值'); await expect(totals).toContainText('420 個'); await expect(mine).toContainText('151');

  await exam.getByLabel('看什麼').selectOption('utilization'); await exam.getByLabel(/^目標/).fill('70');
  await expect(totals).toContainText('540 個');
  await exam.getByLabel('啟動要幾秒').fill('3601');
  await expect(exam.getByRole('alert')).toContainText('啟動時間要填 0 到 3,600 的整數（秒）。'); await expect(totals).toHaveCount(0);
  await exam.getByRole('button', { name: '恢復課程的設定' }).click();
  await expect(exam.getByRole('alert')).toHaveCount(0); await expect(totals).toContainText('420 個');

  // Without a limit nobody is refused, and someone waits for a quarter of an hour.
  const queue = explorer('ops08-queue'); await queue.getByRole('checkbox', { name: '沒有上限' }).check();
  await expect(queue.getByLabel('整段時間的總計')).toContainText('15 分鐘'); await expect(queue.getByLabel(/^佇列上限/)).toBeDisabled();
});

test('設計題只用鍵盤：說明是哪一天、差多少，改好就通過', async ({ page }) => {
  const card = page.getByRole('article', { name: devops.exercises.at(-1)!.title, exact: true });
  const put = async (label: RegExp, value: string) => { const field = card.getByLabel(label); await focusReady(field); await page.keyboard.press('ControlOrMeta+a'); await page.keyboard.type(value); await expect(field).toHaveValue(value); };
  const check = async () => { await focusReady(card.getByRole('button', { name: '檢查答案' })); await page.keyboard.press('Enter'); };
  // The conditions are there before anything is filled in.
  for (const text of ['拒絕最多 180 個', '執行個體分鐘最多 170', '執行個體分鐘最多 120', '最久等 3 分鐘']) await expect(card).toContainText(text);
  await pickByTyping(page, card.getByLabel('看什麼'), '待', 'backlog');
  await put(/^目標/, '60'); await put(/^最少幾台/, '3'); await put(/^最多幾台/, '8'); await put(/^連續幾分鐘/, '3'); await put(/^佇列上限/, '3000'); await check();
  await expect(card).toContainText('超量日：有人等了 5 分鐘才被處理，比上限 3 分鐘多 2 分鐘。');
  await put(/^佇列上限/, '360'); await check();
  await expect(card).toContainText('正確。'); await expect(card.getByRole('row', { name: /^考試週/ })).toContainText('168');
});

test('要填的格子不必先捲動表格就看得到', async ({ page }) => {
  const boxes = page.locator('main article table input'); await expect(boxes).toHaveCount(devops.exercises.flatMap(e => e.kind === 'table' ? e.blanks : []).length);
  const hidden = await boxes.evaluateAll(all => all.map(x => {
    let around = x.parentElement!; while (!/auto|scroll/.test(getComputedStyle(around).overflowX)) around = around.parentElement!;
    return Math.round(x.getBoundingClientRect().right - around.getBoundingClientRect().right);
  }).filter(by => by > 1));
  expect(hidden).toEqual([]);
});
