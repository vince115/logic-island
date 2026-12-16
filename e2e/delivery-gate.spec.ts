import { test, expect } from '@playwright/test';
import { curriculum, lessons } from '@/content/curriculum';
import { focusReady } from './browser-input';

/*
 * OPS11 (batch 147): the first lesson with a simulated terminal and the pipeline explorer (D7) on one page, in a real
 * browser, at desktop and phone size. What they compute is tested in tests/ops11-numbers.test.ts; here, that the same
 * delivery can be followed in both: a change stopped in the explorer, and the same change stopped by the workflow that the
 * learner repairs by typing.
 */
const lesson = lessons.find(l => l.lessonId === 'OPS11')!, content = curriculum.contents.OPS11!;

test.beforeEach(async ({ page }) => { await page.goto(`/curriculum/${lesson.slug}`); });

test('管線圖說的是映像：評估沒有達標就沒有新的映像，換一版模型也停在評估', async ({ page }) => {
  const explorer = page.locator('main [data-devops-explorer="pipeline"]'), stages = explorer.getByRole('list', { name: /階段/ }).getByRole('listitem');
  await expect(explorer).toHaveCount(1); await expect(explorer).toContainText('示意資料'); await expect(explorer.getByRole('columnheader', { name: '映像' })).toBeVisible();
  await explorer.getByLabel('看哪一次執行').selectOption('1'); await expect(stages.nth(2)).toContainText('85.5%'); await expect(stages.nth(4)).toContainText('略過');
  await explorer.getByLabel('提示').selectOption('p1'); await explorer.getByLabel('模型版本').selectOption('2026-11-10'); await explorer.getByRole('button', { name: '執行', exact: true }).click();
  await expect(explorer).toContainText('第 4 次「你的執行」'); await expect(stages.nth(2)).toContainText('88.0%'); await expect(explorer).not.toContainText(/模型 [0-9]+(?![0-9-])/);
});

test('四個變更的表格只用鍵盤作答', async ({ page }) => {
  const exercise = content.devops!.exercises[0]; if (exercise.kind !== 'table') throw new Error('not a table');
  const card = page.getByRole('article', { name: exercise.title, exact: true }), boxes = card.getByRole('textbox');
  await expect(boxes).toHaveCount(exercise.blanks.length);
  const answers = ['單元測試', '提示回歸測試', '評估', '部署完成', '6', '8'];
  for (const [i, answer] of answers.entries()) { await focusReady(boxes.nth(i)); await page.keyboard.insertText(answer); await expect(boxes.nth(i)).toHaveValue(answer); }
  await focusReady(card.getByRole('button', { name: '檢查答案' })); await page.keyboard.press('Enter'); await expect(card).toContainText('正確。');
});

test('終端機：修好 workflow 之前，檢查說評估失敗卻通過；照解答輸入之後全部通過', async ({ page }) => {
  const exercise = content.terminal!.exercises.find(e => e.id === 'ops11-x-tee')!, box = page.locator(`[data-terminal-exercise="${exercise.id}"]`), field = box.getByRole('textbox');
  const type = async (line: string) => { await focusReady(field); await field.fill(line); await page.keyboard.press('Enter'); await expect(field).toHaveValue(''); };
  await focusReady(field); await box.getByRole('button', { name: '檢查', exact: true }).click(); await expect(box).toContainText('還沒通過：');
  for (const command of exercise.solution) for (const line of command.split('\n')) await type(line);
  await expect(box.getByRole('log')).toContainText('X evaluate in'); await box.getByRole('button', { name: '檢查', exact: true }).click(); await expect(box).toContainText('全部通過。');
});
