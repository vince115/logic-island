import { test, expect, type Page } from '@playwright/test';
import { curriculum, lessons } from '@/content/curriculum';
import { focusReady, pickByTyping } from './browser-input';

/*
 * OPS12 (batch 148): what starts a training, over the days of two terms (D7), and the first lesson with both programs and a
 * devops explorer, in a real browser at desktop and phone size. What is computed is tested in tests/devops-retrain-check.test.ts
 * and tests/ops12-numbers.test.ts; here, that the controls reach it, by pointer and by keyboard alone.
 */
const lesson = lessons.find(l => l.lessonId === 'OPS12')!, devops = curriculum.contents.OPS12!.devops!;
const timeline = (page: Page, id: string) => page.locator('main [data-devops-explorer="retraining"]').filter({ has: page.getByRole('heading', { name: devops.retrainings!.find(x => x.id === id)!.title, exact: true }) });
const EVERY = '每幾天訓練一次', ROWS = '累積幾筆新資料就訓練', BELOW = '準確率低於幾 % 就訓練';

test.beforeEach(async ({ page }) => { await page.goto(`/curriculum/${lesson.slug}`); });

test('忙碌的學期：換觸發條件、換誰決定，結果跟著變；填到一半時留著上一次的結果；恢復', async ({ page }) => {
  const busy = timeline(page, 'ops12-busy'), results = busy.getByRole('definition');
  await expect(busy).toContainText('示意資料'); await expect(results).toContainText([/^5 次/, /^16 天/, /^w7/]);
  await busy.getByLabel(BELOW).fill('88'); await busy.getByLabel(EVERY).fill(''); await expect(results).toContainText([/^2 次/, /^9 天/, /^w5/]); await expect(busy).toContainText('準確率低於 88%就再訓練');
  await busy.getByLabel('通過之後').selectOption('auto'); await expect(results).toContainText([/^2 次/, /^6 天/, /^w5/]);
  await busy.getByLabel(BELOW).fill(''); await expect(busy.getByRole('alert')).toContainText('至少要填一種觸發條件。下面還是上一次的結果。'); await expect(results).toContainText([/^2 次/, /^6 天/, /^w5/]);
  await busy.getByRole('button', { name: '恢復課程的設定' }).click(); await expect(busy.getByRole('alert')).toHaveCount(0); await expect(busy.getByLabel(EVERY)).toHaveValue('7'); await expect(results).toContainText([/^5 次/, /^16 天/, /^w7/]);
});

test('安靜的學期只用鍵盤：1,000 筆一次都沒有訓練，改成看分數就有', async ({ page }) => {
  const quiet = timeline(page, 'ops12-quiet'), results = quiet.getByRole('definition');
  await expect(results).toContainText([/^0 次/, /^59 天/, /^q0/]);
  const put = async (label: string, value: string) => { const field = quiet.getByLabel(label); await focusReady(field); await page.keyboard.press('ControlOrMeta+a'); await page.keyboard.press('Backspace'); if (value) await page.keyboard.type(value); await expect(field).toHaveValue(value); };
  await put(BELOW, '88'); await put(ROWS, ''); await expect(results).toContainText([/^2 次/, /^6 天/, /^q4/]);
  await expect(quiet.getByRole('table')).toContainText('86.0%（低於 88%）'); await expect(quiet.getByRole('listitem').filter({ hasText: '第 28 天' })).toContainText('q4 的模型上線');
});

test('設計題只用鍵盤：先說是哪個學期、差多少，補一種條件就通過', async ({ page }) => {
  const card = page.getByRole('article', { name: devops.exercises.at(-1)!.title, exact: true });
  const put = async (label: string | RegExp, value: string) => { const field = card.getByLabel(label); await focusReady(field); await page.keyboard.press('ControlOrMeta+a'); await page.keyboard.type(value); await expect(field).toHaveValue(value); };
  const check = async () => { await focusReady(card.getByRole('button', { name: '檢查答案' })); await page.keyboard.press('Enter'); };
  await expect(card).toContainText('一定要先由人核准：');
  await put(ROWS, '1000'); await pickByTyping(page, card.getByLabel('主要指標'), '準', 'accuracy'); await put(/^至少多幾個/, '1'); await put(/^另一個指標的下限/, '94'); await pickByTyping(page, card.getByLabel('通過之後'), '由', 'approval'); await check();
  await expect(card).toContainText('安靜的學期：準確率低於 88% 有 59 天，最多 10 天。'); await expect(card.getByRole('row', { name: /^忙碌的學期/ })).toContainText('符合');
  await put(BELOW, '88'); await check(); await expect(card).toContainText('正確。'); await expect(card).not.toContainText('剛好對上'); await expect(card).not.toContainText('你的下限擋不住');
});

test('計數的表格只用鍵盤作答；程式練習與探索練習各有自己的標題，目錄都連得到', async ({ page }) => {
  const exercise = devops.exercises[0]; if (exercise.kind !== 'table') throw new Error('not a table');
  const card = page.getByRole('article', { name: exercise.title, exact: true }), boxes = card.getByRole('textbox');
  await expect(boxes).toHaveCount(exercise.blanks.length);
  for (const [i, answer] of ['5', '16', 'w7', '2', '9', 'w7', '2', '9', 'w5'].entries()) { await focusReady(boxes.nth(i)); await page.keyboard.insertText(answer); await expect(boxes.nth(i)).toHaveValue(answer); }
  await focusReady(card.getByRole('button', { name: '檢查答案' })); await page.keyboard.press('Enter'); await expect(card).toContainText('正確。');
  const contents = page.getByRole('navigation', { name: '本課內容' });
  for (const [name, hash] of [['程式練習', '#exercises'], ['探索練習', '#explorer-exercises']] as const) { await expect(contents.getByRole('link', { name, exact: true })).toHaveAttribute('href', hash); await expect(page.locator(hash).getByRole('heading', { name, exact: true })).toHaveCount(1); }
});

test('要填的格子不必先捲動表格就看得到', async ({ page }) => {
  const cells = page.locator('main article table input');
  await expect(cells).toHaveCount(devops.exercises.flatMap(e => e.kind === 'table' ? e.blanks : []).length);
  const hidden = await cells.evaluateAll(all => all.map(x => {
    let around = x.parentElement!; while (!/auto|scroll/.test(getComputedStyle(around).overflowX)) around = around.parentElement!;
    return Math.round(x.getBoundingClientRect().right - around.getBoundingClientRect().right);
  }).filter(by => by > 1));
  expect(hidden).toEqual([]);
});
