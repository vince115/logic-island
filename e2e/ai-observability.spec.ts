import { test, expect } from '@playwright/test';
import { curriculum, lessons } from '@/content/curriculum';
import { focusReady, pickByTyping } from './browser-input';

/*
 * OPS13 (batch 149): one hour of requests as dashboards (D3), sampled call records (D4) and traces (D5) on one page, in a real
 * browser at desktop and phone size. The numbers are tested in tests/ops13-numbers.test.ts and the two additions to the screens
 * in tests/ops13-screens.test.tsx; here, that one trace id can be followed through them, and that the alert is written by keyboard.
 */
const lesson = lessons.find(l => l.lessonId === 'OPS13')!, devops = curriculum.contents.OPS13!.devops!;

test.beforeEach(async ({ page }) => { await page.goto(`/curriculum/${lesson.slug}`); });

test('呼叫紀錄依模型版本分組，加總輸出 token；同一個 trace_id 在追蹤裡的 span 屬性是同一組數字', async ({ page }) => {
  const calls = page.locator('main [data-devops-explorer="logs"]').first(), groups = calls.getByRole('table', { name: /分組/ });
  await expect(calls).toContainText('抽樣'); await focusReady(calls.getByLabel('分組依據')); await calls.getByLabel('分組依據').selectOption('gen_ai.response.model');
  await expect(groups.getByRole('columnheader')).toHaveText(['值', '筆數', '比例', '輸出 token 加總']);
  await expect(groups.getByRole('row', { name: /^helper-2026-11/ })).toContainText('3,332'); await expect(groups.getByRole('row', { name: /^helper-2026-09/ })).toContainText('2,724');
  const traces = page.locator('main [data-devops-explorer="traces"]'), picker = traces.getByLabel(/^追蹤（trace id/), span = traces.getByRole('list', { name: /^瀑布圖/ }).getByRole('button', { name: /chat helper-latest/ });
  await focusReady(picker); await picker.selectOption({ index: 1 }); await expect(traces).toContainText('trace id：b7e41906'); const top = () => traces.getByRole('list', { name: /^瀑布圖/ }).evaluate(e => Math.round(e.getBoundingClientRect().top - e.closest('[data-devops-explorer]')!.getBoundingClientRect().top));
  await span.click(); const before = await top();
  const attributes = traces.locator('[data-span-attributes]'); await expect(attributes).toContainText('helper-2026-11'); await expect(attributes).toContainText('612');
  await page.keyboard.press('Home'); await expect(attributes).toContainText('「web：POST /ask」的屬性'); await expect(attributes).not.toContainText('612'); expect(await top()).toBe(before);
});

test('告警練習只用鍵盤：太敏感會誤報，太遲鈍就太晚，兩邊都顧到才通過', async ({ page }) => {
  const card = page.getByRole('article', { name: devops.exercises.find(e => e.id === 'ops13-x-latency')!.title, exact: true });
  const put = async (label: string | RegExp, value: string) => { const field = card.getByLabel(label); await focusReady(field); await page.keyboard.press('ControlOrMeta+a'); await page.keyboard.type(value); await expect(field).toHaveValue(value); };
  const check = async () => { await focusReady(card.getByRole('button', { name: '檢查答案' })); await page.keyboard.press('Enter'); };
  await pickByTyping(page, card.getByLabel('指標'), '回答時間', 'p95'); await pickByTyping(page, card.getByLabel('比較'), '>', '>');
  await put(/^門檻/, '3500'); await put(/^持續/, '0'); await check(); await expect(card).toContainText('誤報有 1 次，超過上限 0。');
  await put(/^持續/, '10'); await check(); await expect(card).toContainText('延遲 10 分鐘，超過 5 分鐘。');
  await put(/^持續/, '2'); await check(); await expect(card).toContainText('正確。');
});

test('失敗的那一張：持續時間改成 2 分鐘，誤報就不見；第 43 分鐘全部請求的中位數變短，只算成功的沒有', async ({ page }) => {
  const board = page.locator('main [data-devops-explorer="dashboard"]').nth(1), result = board.locator('dl[aria-label="告警規則的結果"]'), lasts = board.getByLabel(/^持續/), row = (label: string) => result.locator('div').filter({ hasText: label });
  await focusReady(lasts); await expect(row('誤報')).toContainText('1 次'); await page.keyboard.press('ControlOrMeta+a'); await page.keyboard.type('2'); await expect(row('誤報')).toContainText('0 次');
  const table = (name: string) => board.getByRole('region', { name, exact: true }), at = async (name: string, minute: number) => Number((await table(name).locator('tbody tr').nth(Math.floor(minute / 10)).locator('td').nth(minute % 10).textContent())!.replace(/[^0-9]/g, ''));
  const [all, ok] = ['回答時間中位數（全部請求）', '回答時間中位數（只算成功的請求）'];
  expect(await at(all, 20)).toBeGreaterThan(2000); expect(await at(all, 43)).toBeLessThan(700); expect(await at(ok, 43)).toBeGreaterThan(2000);
});
