import { test, expect, type Page } from '@playwright/test';
import { curriculum, lessons } from '@/content/curriculum';
import { referenceAnswer } from '@/lib/devops/check';
import { focusReady } from './browser-input';

/*
 * Batch 159: OPS18 and OPS20 in a real browser at desktop and phone size. OPS20 is the one lesson with program code, a terminal and
 * the DevOps explorers on a page (OPS_CAPSTONE in schema.ts), so each kind of exercise is worked through here: the terminal by keyboard,
 * the plan, the alert and the table with each typical mistake first. What they compute is in tests/ops18-numbers and tests/ops20-numbers.
 */
const [incident, capstone] = (['OPS18', 'OPS20'] as const).map(id => ({ slug: lessons.find(l => l.lessonId === id)!.slug, content: curriculum.contents[id]! }));

/** Fills one of the DevOps exercises from nothing and presses 檢查答案. */
async function answered(page: Page, title: string, answer: Record<string, string>) {
  const card = page.getByRole('article', { name: title, exact: true });
  await card.getByRole('button', { name: '清除' }).click();
  for (const [key, value] of Object.entries(answer)) {
    const field = card.locator(`[id$="-${key}"]`);
    if (await field.isDisabled()) { expect(value, `${key} 沒有用到`).toBe(''); continue; }
    if (await field.evaluate(e => e.tagName === 'SELECT')) await field.selectOption(value); else await field.fill(value);
  }
  await card.getByRole('button', { name: '檢查答案' }).click();
  return card;
}

for (const { slug, content } of [incident, capstone]) test(`${slug}：表格、發布計畫與告警擋下每個常見錯誤，參考解答通過`, async ({ page }) => {
  test.setTimeout(60_000);
  await page.goto(`/curriculum/${slug}`);
  for (const e of content.devops!.exercises) {
    for (const wrong of e.mistakes) await expect((await answered(page, e.title, wrong.answer)).getByText('還沒通過：'), `${e.id}：${wrong.why}`).toBeVisible();
    await expect((await answered(page, e.title, referenceAnswer(e, content.devops!))).getByText('正確。', { exact: true }), e.id).toBeVisible();
  }
});

test('OPS20 第二關：只用鍵盤在終端機改好映像、啟動容器，檢查全部通過；少做一件事就說出少了哪一件', async ({ page }) => {
  test.setTimeout(60_000);
  await page.goto(`/curriculum/${capstone.slug}`);
  const exercise = capstone.content.terminal!.exercises[0], box = page.locator(`[data-terminal-exercise="${exercise.id}"]`), input = box.locator('form input'), lines = box.locator('[data-kind=cmd]');
  const work = async (commands: string[]) => {
    await focusReady(box.getByRole('button', { name: '重設' })); await page.keyboard.press('Enter');
    await expect(input).toBeFocused();
    for (const [i, command] of commands.entries()) { await page.keyboard.type(command); await page.keyboard.press('Enter'); await expect(lines).toHaveCount(i + 1); await expect(input).toHaveValue(''); }
    await focusReady(box.getByRole('button', { name: '檢查', exact: true })); await page.keyboard.press('Enter');
  };
  const root = exercise.mistakes[2];
  await work(root.commands);
  await expect(box.getByText('還沒通過：'), root.why).toBeVisible();
  await expect(box.locator('li[data-ok="false"]').first()).toContainText('photocheck:2.0');
  await work(exercise.solution);
  await expect(box.getByText('全部通過。', { exact: true })).toBeVisible();
  await expect(box.locator('li[data-ok="false"]')).toHaveCount(0);
});

test('OPS20：六個關卡依序前進；測驗全對又讀完才完成，重新整理後還在，全島顯示完成', async ({ page }) => {
  const { visualization, quiz } = capstone.content;
  if (!visualization || !('stages' in visualization)) throw new Error('OPS20 has stages');
  // The other nineteen are finished: this lesson is the island's last one.
  await page.addInitScript(() => {
    if (localStorage.getItem('logic-island.progress')) return;
    const at = '2026-12-20T10:00:00.000Z', done: Record<string, unknown> = {};
    for (let i = 1; i < 20; i++) done[`OPS${String(i).padStart(2, '0')}`] = { startedAt: at, readAt: at, quiz: { correct: 8, total: 8, at }, completedAt: at };
    localStorage.setItem('logic-island.progress', JSON.stringify({ version: 1, lessons: done }));
  });
  await page.goto(`/curriculum/${capstone.slug}`);
  const viz = page.locator('#visualization'), next = viz.getByRole('button', { name: '下一步' });
  for (const [i, stage] of visualization.stages.entries()) {
    await expect(viz.getByRole('heading', { name: `階段 ${i + 1}：${stage.title}` })).toBeVisible();
    await expect(next).toBeEnabled({ enabled: i < visualization.stages.length - 1 });
    if (i < visualization.stages.length - 1) await next.click();
  }
  const progress = page.getByRole('region', { name: '學習進度' }), done = progress.getByText('已完成', { exact: true }), questions = page.locator('#quiz fieldset');
  await progress.getByRole('button', { name: '我已讀完本課內容' }).click();
  await expect(done).toHaveCount(0);
  for (const [i, q] of quiz.entries()) await questions.nth(i).getByRole('radio').nth(q.answer).check();
  await page.locator('#quiz').getByRole('button', { name: '提交答案' }).click();
  await expect(done).toBeVisible();
  await page.reload();
  await expect(done).toBeVisible();
  await expect(page.getByText('規劃中，尚未開放')).toHaveCount(0);
  await page.goto('/curriculum');
  const island = page.getByRole('region', { name: /AI 工程與 MLOps 島/ });
  await expect(island).toContainText('AI 工程與 MLOps 島：已完成 20／20 堂');
  await expect(island.getByText('AI 工程與 MLOps 島全部完成！')).toBeVisible();
});
