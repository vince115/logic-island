import { test, expect, type Page } from '@playwright/test';
import { curriculum, lessons } from '@/content/curriculum';
import { hasCapability } from '@/content/curriculum/schema';
import { expectedNetworkAnswer } from '@/lib/network/model';
import { agentExplorers, answerKeys, designFields, referenceAnswer, type AgentExercise } from '@/lib/agent/lesson';

/*
 * AG-1: every published lesson of the AI agents island in the browser, taken from the catalog like ml-lessons.spec.ts, so a lesson of a later
 * batch is checked as soon as it is published: every setting of its explorers and the way back to the first ones, its exercises
 * (each typical mistake refused, the reference answer accepted), and that a finished lesson is still finished after a reload.
 */
const agentLessons = lessons.filter(l => l.lessonStatus === 'complete' && l.islandId === 'ai-agents');
const overflow = (page: Page) => page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth);
const RESTORE = '恢復預設設定';

async function fill(page: Page, e: AgentExercise, answer: Record<string, string>) {
  const box = page.getByRole('article', { name: e.title, exact: true });
  // Nothing of the answer before is left: a typical mistake leaves out what is not wrong in it.
  await box.getByRole('button', { name: '清除' }).click();
  if (e.kind === 'choice') await box.getByRole('radio').nth(Number(answer.choice)).check();
  else for (const [i, key] of answerKeys(e).entries()) {
    if (answer[key] === undefined) continue;
    const design = e.kind === 'design' ? designFields(e.task)[i] : undefined;
    // Which wording a tool gets is chosen from whole sentences: radio buttons, one group a tool.
    if (design && e.kind === 'design' && e.task.of === 'choice') { await box.getByRole('group', { name: design.label, exact: true }).getByRole('radio').nth(design.options.findIndex(o => o.value === answer[key])).check(); continue; }
    const field = box.locator('select, input').nth(i);
    if (e.kind === 'table' && !e.blanks[i].options) await field.fill(answer[key]); else await field.selectOption(answer[key]);
  }
  await box.getByRole('button', { name: '檢查答案' }).click();
  return box;
}

test('AI 代理島有已發布的課', () => { expect(agentLessons.map(l => l.lessonId).slice(0, 2)).toEqual(['AG01', 'AG02']); });

for (const lesson of agentLessons) {
  const content = curriculum.contents[lesson.lessonId]!, agents = content.agents;
  if (hasCapability(lesson, 'agent-explorer') && agents)
  test(`${lesson.lessonId}：探索器的每個設定都能用、能恢復，練習拒絕常見錯誤、接受正確答案，主控台沒有錯誤`, async ({ page }) => {
    test.setTimeout(120_000);
    const errors: string[] = [];
    page.on('console', m => { if (m.type() === 'error') errors.push(m.text()); });
    page.on('pageerror', e => errors.push(String(e)));
    await page.goto(`/curriculum/${lesson.slug}`);
    const explorers = page.locator('[data-agent-explorer]');
    await expect(explorers).toHaveCount(agentExplorers(agents).length);
    for (let i = 0; i < await explorers.count(); i++) {
      const x = explorers.nth(i), title = await x.locator('h3').innerText(), restore = x.getByRole('button', { name: RESTORE });
      await expect(restore, title).toBeEnabled();
      const first = await x.innerText(), groups = x.getByRole('group');
      expect(await groups.count(), `${title}：有可以選的設定`).toBeGreaterThan(0);
      for (let g = 0; g < await groups.count(); g++) for (let b = 0; b < await groups.nth(g).getByRole('button').count(); b++) {
        const button = groups.nth(g).getByRole('button').nth(b), name = `${title}：${await button.innerText()}`;
        await button.click();
        await expect(button, name).toHaveAttribute('aria-pressed', 'true');
        expect(await overflow(page), name).toBeLessThanOrEqual(0);
      }
      await restore.click();
      await expect.poll(() => x.innerText(), `${title}：恢復`).toBe(first);
      // The buttons that are no setting: steps, checks. Each once where it can be pressed.
      const others = x.getByRole('button').filter({ hasNotText: RESTORE }).and(x.locator(':not([role="group"]) > button'));
      for (let b = 0; b < await others.count(); b++) if (await others.nth(b).isEnabled()) {
        await others.nth(b).click();
        expect(await overflow(page), `${title}：第 ${b + 1} 個按鈕`).toBeLessThanOrEqual(0);
      }
      await restore.click();
      await expect.poll(() => x.innerText(), `${title}：再恢復一次`).toBe(first);
    }
    for (const e of agents.exercises) {
      for (const wrong of e.mistakes) await expect((await fill(page, e, wrong.answer)).getByText('還沒通過：'), `${e.id}: ${wrong.why}`).toBeVisible();
      await expect((await fill(page, e, referenceAnswer(e))).getByText('正確。', { exact: true }), e.id).toBeVisible();
    }
    expect(errors).toEqual([]);
  });

  // AG12 is on the network capability: message diagrams and exercises about them, on its own page (e2e/network-protocol.spec.ts has the preview page's).
  const network = content.network;
  if (network) test(`${lesson.lessonId}：每張時序圖用鍵盤走到底再回來，練習拒絕常見錯誤、接受正確答案，主控台沒有錯誤`, async ({ page }) => {
    const errors: string[] = [];
    page.on('console', m => { if (m.type() === 'error') errors.push(m.text()); });
    page.on('pageerror', e => errors.push(String(e)));
    await page.goto(`/curriculum/${lesson.slug}`);
    expect(network.scenes.length).toBeGreaterThan(0); expect(network.exercises.length).toBeGreaterThan(0);
    for (const scene of network.scenes) {
      const figure = page.locator(`[data-network-scene="${scene.id}"]`), live = figure.locator('[aria-live="polite"]'), n = scene.messages.length;
      await expect(live, scene.id).toContainText(`步驟 1／${n}`);
      await figure.getByRole('button', { name: '下一步' }).focus();
      for (let i = 2; i <= n; i++) {
        await page.keyboard.press('Enter');
        await expect(live, scene.id).toContainText(`步驟 ${i}／${n}`);
        expect(await overflow(page), `${scene.id} ${i}`).toBeLessThanOrEqual(0);
      }
      // 下一步 is off on the last step; the keys go on working from the button that is not.
      await page.keyboard.press('Home');
      await expect(live, scene.id).toContainText(`步驟 1／${n}`);
    }
    for (const e of network.exercises) {
      const box = page.getByRole('article', { name: e.title, exact: true });
      const say = async (answer: Record<string, string>) => {
        const values = Object.values(answer);
        await expect(box.getByRole('textbox'), e.id).toHaveCount(values.length);
        for (const [i, v] of values.entries()) await box.getByRole('textbox').nth(i).fill(v);
        await box.getByRole('button', { name: '檢查答案' }).click();
      };
      for (const wrong of e.mistakes) { await say(wrong.answer); await expect(box.getByText('還沒通過'), `${e.id}: ${wrong.why}`).toBeVisible(); }
      await say(expectedNetworkAnswer(e, network.scenes));
      await expect(box.getByText('正確。'), e.id).toBeVisible();
    }
    expect(errors).toEqual([]);
  });

  test(`${lesson.lessonId}：測驗全對又讀完才完成，重新整理後還在`, async ({ page }) => {
    await page.goto(`/curriculum/${lesson.slug}`);
    const quiz = page.locator('#quiz'), progress = page.getByRole('region', { name: '學習進度' }), questions = quiz.locator('fieldset'), done = progress.getByText('已完成', { exact: true });
    await expect(questions).toHaveCount(content.quiz.length);
    const answer = async (shift: number) => {
      for (const [i, q] of content.quiz.entries()) await questions.nth(i).getByRole('radio').nth((q.answer + shift) % q.options.length).check();
      await quiz.getByRole('button', { name: '提交答案' }).click();
    };
    await answer(1);
    await expect(quiz.getByRole('status')).toContainText(`答對 0／${content.quiz.length} 題`);
    await progress.getByRole('button', { name: '我已讀完本課內容' }).click();
    await expect(done).toHaveCount(0);
    await quiz.getByRole('button', { name: '重新作答' }).click();
    await answer(0);
    await expect(done).toBeVisible();
    await page.reload();
    await expect(done).toBeVisible();
  });
}
