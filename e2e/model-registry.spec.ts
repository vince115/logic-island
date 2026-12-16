import { test, expect } from '@playwright/test';
import { curriculum, lessons } from '@/content/curriculum';
import { focusReady, pickByTyping } from './browser-input';

/*
 * OPS09 (batch 145): the runs of a pipeline, where a model comes from and two models on the same questions (D7) in a real
 * browser, at desktop and phone size. What is computed is tested in tests/devops-pipeline*.test.ts and ops09-numbers.test.ts;
 * here, that the controls reach it, by pointer and by keyboard alone.
 */
const lesson = lessons.find(l => l.lessonId === 'OPS09')!, devops = curriculum.contents.OPS09!.devops!;
const title = (id: string) => devops.pipelines!.find(p => p.id === id)!.title;

test.beforeEach(async ({ page }) => { await page.goto(`/curriculum/${lesson.slug}`); });

test('管線：看一次執行、自己再執行一次、恢復；血緣往回與往前', async ({ page }) => {
  const explorer = (id: string) => page.locator('main [data-devops-explorer="pipeline"]').filter({ has: page.getByRole('heading', { name: title(id), exact: true }) });
  const runs = explorer('ops09-runs'), stages = runs.getByRole('list', { name: /階段/ }).getByRole('listitem');
  await expect(runs).toContainText('示意資料'); await expect(runs).toContainText('第 6 次「換新題目」重跑 2 個階段，共 11 分鐘');
  await runs.getByLabel('看哪一次執行').selectOption('1'); await expect(runs).toContainText('第 2 次「改程式」重跑 3 個階段，共 71 分鐘'); await expect(stages.nth(0)).toContainText('用之前的結果'); await expect(stages.nth(2)).toContainText('訓練程式換成 c2');
  await runs.getByLabel('訓練程式').selectOption('c1'); await runs.getByRole('button', { name: '執行', exact: true }).click(); await expect(runs).toContainText('第 7 次「你的執行」');
  await runs.getByRole('button', { name: '恢復課程的紀錄' }).click(); await expect(runs).toContainText('6 次加起來 387 分鐘');

  const lineage = explorer('ops09-lineage'); await lineage.getByLabel('看哪一個模型').selectOption('m4'); await expect(lineage).toContainText('m4 來自第 4 次執行');
  await lineage.getByLabel('哪一版有問題').selectOption({ label: '訓練資料 d2' }); await expect(lineage).toContainText('影響 2 個模型：m3、m4。');
});

test('比較只用鍵盤：沒有共同題目時不能比較，補一次評估之後可以，鍵盤留在結果上', async ({ page }) => {
  const compare = page.locator('main [data-devops-explorer="pipeline"]').filter({ has: page.getByRole('heading', { name: title('ops09-compare'), exact: true }) }), result = compare.getByRole('table');
  await expect(result).toContainText('90.6%');
  await pickByTyping(page, compare.getByLabel('評估題目'), 'e2', 'e2'); await expect(compare).toContainText('不能比較：m1 沒有用 e2 評估過。'); await expect(result).toHaveCount(0);
  const evaluate = compare.getByRole('button', { name: '用 e2 評估 m1（10 分鐘）' }); await focusReady(evaluate); await page.keyboard.press('Enter');
  await expect(result).toContainText('83.8%'); await expect(compare).toContainText('多花 10 分鐘'); await expect(evaluate).toHaveCount(0);
  expect(await page.evaluate(() => document.activeElement?.textContent ?? '')).toContain('83.8%');
});

test('晉升規則只用鍵盤：先說要由人核准，再說是哪個模型、差多少，改好就通過', async ({ page }) => {
  const card = page.getByRole('article', { name: devops.exercises.at(-1)!.title, exact: true });
  const put = async (label: RegExp, value: string) => { const field = card.getByLabel(label); await focusReady(field); await page.keyboard.press('ControlOrMeta+a'); await page.keyboard.type(value); await expect(field).toHaveValue(value); };
  const check = async () => { await focusReady(card.getByRole('button', { name: '檢查答案' })); await page.keyboard.press('Enter'); };
  await expect(card).toContainText('一定要先由人核准：'); await expect(card.getByRole('row', { name: /^m4/ })).toContainText('擋下');
  await pickByTyping(page, card.getByLabel('主要指標'), '準', 'accuracy'); await put(/^至少多幾個/, '1.5'); await put(/^另一個指標的下限/, '80'); await pickByTyping(page, card.getByLabel('通過之後'), '由', 'approval'); await check();
  await expect(card).toContainText('m4 會晉升，但應該擋下：緊急來訊漏掉更多。');
  await put(/^另一個指標的下限/, '93'); await check(); await expect(card).toContainText('正確。');
});

test('要填的格子與規則要做到的結果，不必先捲動表格就看得到', async ({ page }) => {
  const cells = page.locator('main article table input, main article table td:last-child');
  await expect(page.locator('main article table input')).toHaveCount(devops.exercises.flatMap(e => e.kind === 'table' ? e.blanks : []).length);
  const hidden = await cells.evaluateAll(all => all.map(x => {
    let around = x.parentElement!; while (!/auto|scroll/.test(getComputedStyle(around).overflowX)) around = around.parentElement!;
    return Math.round(x.getBoundingClientRect().right - around.getBoundingClientRect().right);
  }).filter(by => by > 1));
  expect(hidden).toEqual([]);
});
