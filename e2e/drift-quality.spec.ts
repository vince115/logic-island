import { test, expect, type Page } from '@playwright/test';
import { curriculum, lessons } from '@/content/curriculum';
import { focusReady, pickByTyping } from './browser-input';

/*
 * OPS14 (batch 150): sixteen weeks of questions and graded answers (D9), and three services as plain tables, in a real browser at
 * desktop and phone size. What is computed is tested in tests/devops-drift-check.test.ts and tests/ops14-numbers.test.ts; here,
 * that a reader reaches it: a week without a score is written as such, and both rules can be written by keyboard.
 */
const lesson = lessons.find(l => l.lessonId === 'OPS14')!, devops = curriculum.contents.OPS14!.devops!, title = (id: string) => devops.exercises.find(e => e.id === id)!.title;
const weeks = (page: Page) => page.locator('main [data-devops-explorer="drift"]');
const card = (page: Page, id: string) => page.getByRole('article', { name: title(id), exact: true });

test.beforeEach(async ({ page }) => { await page.goto(`/curriculum/${lesson.slug}`); });

test('一週一週看：第 8 週結束時還沒有第 8 週的分數，第 9 週結束才有；換到第 13 週的回答種類，才看得出變了', async ({ page }) => {
  const view = weeks(page), table = view.getByRole('table', { name: /^每週的數字/ }), row = (week: number) => table.locator('tbody tr').nth(week - 1);
  await expect(view).toContainText('示意資料'); await expect(view).toContainText('新的提示常常轉給真人：第 13–14 週'); await expect(row(16)).toContainText('尚未評分'); await expect(row(15)).toContainText('92.5%');
  const back = view.getByRole('button', { name: /上一/ }), on = view.getByRole('button', { name: /下一/ }); await focusReady(back);
  for (let week = 15; week >= 8; week--) { await page.keyboard.press('Enter'); await expect(table.locator('tbody tr')).toHaveCount(week); }
  await expect(row(8)).toContainText('尚未評分'); await expect(row(7)).toContainText('92.0%'); await expect(view).toContainText('問題的主題的 PSI 是 0.002'); await expect(view).not.toContainText('新的提示');
  await on.click(); await expect(row(8)).toContainText('78.5%'); await expect(row(9)).toContainText('尚未評分');
  for (let week = 10; week <= 13; week++) { await on.click(); await expect(table.locator('tbody tr')).toHaveCount(week); }
  await view.getByLabel('看哪一種分布').selectOption('answer'); await expect(view).toContainText('回答的種類的 PSI 是 0.559'); await expect(view).toContainText('貢獻最大的是「轉給真人」：從 7.7% 變成 36.3%');
});

test('兩種規則只用鍵盤寫：看分布的抓到年節，看正確率的抓到兩次變差；一直在觸發的不通過；圖上的規則填到一半時留著上一條', async ({ page }) => {
  const put = async (id: string, label: string | RegExp, value: string) => { const field = card(page, id).getByLabel(label); await focusReady(field); await page.keyboard.press('ControlOrMeta+a'); await page.keyboard.type(value); await expect(field).toHaveValue(value); };
  const check = async (id: string) => { await focusReady(card(page, id).getByRole('button', { name: '檢查答案' })); await page.keyboard.press('Enter'); };
  const a = 'ops14-x-drift-rule', b = 'ops14-x-quality-rule', far = card(page, a), score = card(page, b);
  await pickByTyping(page, far.getByLabel('看哪一個數字'), '問題的主', 'topic'); await pickByTyping(page, far.getByLabel('比較'), '>', '>');
  await put(a, /^門檻/, '0.1'); await put(a, /^再持續/, '0'); await check(a); await expect(far).toContainText('還沒通過：'); await expect(far).toContainText('誤報 1 次');
  await put(a, /^再持續/, '1'); await check(a); await expect(far).toContainText('正確。');
  await far.getByLabel('比較').selectOption('>='); await put(a, /^門檻/, '0'); await put(a, /^再持續/, '0'); await check(a); await expect(far).toContainText('平常就在響的告警，收到的人會習慣忽略它');
  await pickByTyping(page, score.getByLabel('看哪一個數字'), '正', 'quality'); await pickByTyping(page, score.getByLabel('比較'), '<', '<');
  await put(b, /^門檻/, '85'); await put(b, /^再持續/, '2'); await check(b); await expect(score).toContainText('從頭到尾都沒有通知（漏掉了）'); await put(b, /^再持續/, '0'); await check(b); await expect(score).toContainText('正確。');
  const view = weeks(page), limit = view.getByLabel(/^門檻/); await expect(view).toContainText('16 週裡通知 2 次，其中 1 次不在紅底的週次裡'); await limit.fill(''); await expect(view.getByRole('alert')).toContainText('下面還是上一條規則的結果。'); await expect(view).toContainText('16 週裡通知 2 次');
  await view.getByRole('button', { name: '恢復課程的規則' }).click(); await expect(view.getByRole('alert')).toHaveCount(0); await expect(limit).toHaveValue('0.1');
});

test('三個服務各是一張表；六格只用鍵盤填完，不必先捲動表格就看得到要填的格子', async ({ page }) => {
  await expect(page.locator('main [data-devops-explorer="drift-case"]').getByRole('table')).toHaveCount(3);
  const cases = card(page, 'ops14-x-cases'), boxes = cases.getByRole('textbox'); await expect(boxes).toHaveCount(6);
  for (const [i, answer] of ['資料漂移', '調查後不處理', '預測分布改變', '回滾', '資料漂移', '再訓練'].entries()) {
    const box = boxes.nth(i); await focusReady(box); await page.keyboard.insertText(answer); await expect(box).toHaveValue(answer);
    expect(await box.evaluate(e => { const r = e.getBoundingClientRect(); return r.left >= 0 && r.right <= document.documentElement.clientWidth; }), answer).toBe(true);
  }
  await focusReady(cases.getByRole('button', { name: '檢查答案' })); await page.keyboard.press('Enter'); await expect(cases).toContainText('正確。');
});
