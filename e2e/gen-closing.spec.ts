import { test, expect, type Page } from '@playwright/test';
import { curriculum, lessons } from '@/content/curriculum';
import { referenceAnswer as devopsAnswer } from '@/lib/devops/check';
import { pipelineChecks } from '@/lib/devops/pipeline-check';
import { answerKeys, llmExplorers, referenceAnswer as llmAnswer } from '@/lib/llm/lesson';

/*
 * GEN-8 and GEN-9 (batches 167 and 168): the last lessons of the generative-ai island in a real browser, at desktop and phone size.
 * GEN17 is on the llm-explorer, GEN18 and GEN20 on the pipelines of the devops-explorer (GEN19's cases: e2e/case-analysis.spec.ts). Each
 * exercise refuses its typical mistakes and takes the reference answer; the capstone's stages lead on; a finished lesson stays finished.
 */
const lesson = (id: 'GEN17' | 'GEN18' | 'GEN19' | 'GEN20') => ({ id, slug: lessons.find(l => l.lessonId === id)!.slug, content: curriculum.contents[id]! });
const overflow = (page: Page) => page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth);
/** Opens a lesson and collects what the console calls an error. */
async function open(page: Page, slug: string) {
  const errors: string[] = [];
  page.on('console', m => { if (m.type() === 'error') errors.push(m.text()); }); page.on('pageerror', e => errors.push(String(e)));
  await page.goto(`/curriculum/${slug}`);
  return errors;
}

test('GEN17：探索器的每個設定都能用、能恢復，練習拒絕常見錯誤、接受正確答案', async ({ page }) => {
  test.setTimeout(60_000);
  const { slug, content } = lesson('GEN17'), errors = await open(page, slug), explorers = page.locator('[data-llm-explorer]');
  await expect(explorers).toHaveCount(llmExplorers(content.llm!).length);
  for (let i = 0; i < await explorers.count(); i++) {
    const x = explorers.nth(i), restore = x.getByRole('button', { name: '恢復預設設定' }), groups = x.getByRole('group');
    await expect(restore).toBeEnabled();
    const first = await x.innerText();
    expect(await groups.count()).toBeGreaterThan(0);
    for (let g = 0; g < await groups.count(); g++) for (let b = 0; b < await groups.nth(g).getByRole('button').count(); b++) {
      const button = groups.nth(g).getByRole('button').nth(b);
      await button.click(); await expect(button).toHaveAttribute('aria-pressed', 'true'); expect(await overflow(page)).toBeLessThanOrEqual(0);
    }
    await restore.click(); await expect.poll(() => x.innerText()).toBe(first);
  }
  for (const e of content.llm!.exercises) {
    const card = page.getByRole('article', { name: e.title, exact: true });
    const answered = async (answer: Record<string, string>) => {
      await card.getByRole('button', { name: '清除' }).click();
      if (e.kind === 'choice') await card.getByRole('radio').nth(Number(answer.choice)).check();
      else for (const key of answerKeys(e)) await card.locator(`[id$="-${key}"]`).fill(answer[key] ?? '');
      await card.getByRole('button', { name: '檢查答案' }).click();
    };
    for (const wrong of e.mistakes) { await answered(wrong.answer); await expect(card.getByText('還沒通過：'), `${e.id}：${wrong.why}`).toBeVisible(); }
    await answered(llmAnswer(e)); await expect(card.getByText('正確。', { exact: true }), e.id).toBeVisible();
  }
  expect(errors).toEqual([]);
});

for (const id of ['GEN18', 'GEN20'] as const) test(`${id}：管線探索器都在，練習拒絕常見錯誤、接受正確答案`, async ({ page }) => {
  test.setTimeout(60_000);
  const { slug, content } = lesson(id), errors = await open(page, slug), devops = content.devops!, explorers = page.locator('main [data-devops-explorer="pipeline"]');
  await expect(explorers).toHaveCount(devops.pipelines!.length);
  for (const p of devops.pipelines!) await expect(explorers.getByRole('heading', { name: p.title, exact: true }), p.id).toBeVisible();
  for (const e of devops.exercises) {
    const card = page.getByRole('article', { name: e.title, exact: true });
    const answered = async (answer: Record<string, string>) => {
      await card.getByRole('button', { name: '清除' }).click();
      if (e.kind === 'choice') await card.getByRole('radio').nth(Number(answer.choice)).check();
      else for (const [key, value] of Object.entries(answer)) {
        const field = card.locator(`[id$="-${key}"]`);
        if (await field.evaluate(x => x.tagName === 'SELECT')) await field.selectOption(value); else await field.fill(value);
      }
      await card.getByRole('button', { name: '檢查答案' }).click();
    };
    for (const wrong of e.mistakes) { await answered(wrong.answer); await expect(card.getByText('還沒通過：'), `${e.id}：${wrong.why}`).toBeVisible(); }
    await answered(devopsAnswer(e, devops, pipelineChecks)); await expect(card.getByText('正確。', { exact: true }), e.id).toBeVisible();
  }
  expect(await overflow(page)).toBeLessThanOrEqual(0); expect(errors).toEqual([]);
});

for (const id of ['GEN20', 'AG25'] as const) test(`${id}：專題的每一關依序前進，最後一堂之後沒有下一堂`, async ({ page }) => {
  const { visualization } = curriculum.contents[id]!, slug = lessons.find(l => l.lessonId === id)!.slug;
  if (!visualization || !('stages' in visualization)) throw new Error(`${id} has stages`);
  await page.goto(`/curriculum/${slug}`);
  const viz = page.locator('#visualization'), next = viz.getByRole('button', { name: '下一步' });
  for (const [i, stage] of visualization.stages.entries()) {
    await expect(viz.getByRole('heading', { name: `階段 ${i + 1}：${stage.title}` })).toBeVisible();
    await expect(next).toBeEnabled({ enabled: i < visualization.stages.length - 1 });
    if (i < visualization.stages.length - 1) await next.click();
  }
  expect(await overflow(page)).toBeLessThanOrEqual(0);
  await expect(page.locator('a[rel="next"]')).toHaveCount(0); await expect(page.getByText('規劃中，尚未開放')).toHaveCount(0);
  await expect(page.getByRole('region', { name: '本島課程已到最後一堂' })).toBeVisible();
});

for (const id of ['GEN17', 'GEN18', 'GEN19', 'GEN20'] as const) test(`${id}：測驗全對又讀完才完成，重新整理後還在`, async ({ page }) => {
  const { slug, content } = lesson(id);
  await page.goto(`/curriculum/${slug}`);
  const quiz = page.locator('#quiz'), progress = page.getByRole('region', { name: '學習進度' }), questions = quiz.locator('fieldset'), done = progress.getByText('已完成', { exact: true });
  const answer = async (shift: number) => {
    for (const [i, q] of content.quiz.entries()) await questions.nth(i).getByRole('radio').nth((q.answer + shift) % q.options.length).check();
    await quiz.getByRole('button', { name: '提交答案' }).click();
  };
  await answer(1); await expect(quiz.getByRole('status')).toContainText(`答對 0／${content.quiz.length} 題`);
  await progress.getByRole('button', { name: '我已讀完本課內容' }).click(); await expect(done).toHaveCount(0);
  await quiz.getByRole('button', { name: '重新作答' }).click(); await answer(0);
  await expect(done).toBeVisible(); await page.reload(); await expect(done).toBeVisible();
});
