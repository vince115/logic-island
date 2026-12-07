// Scratch only (not committed): the #125 quiz fix in Production. For sampled lessons across the archipelagos and every
// UI lesson: answer every question wrong (from the data), submit; each verdict names the correct option exactly as the
// option list renders it (same HTML through Rich), with no literal backtick; the score is 0/n. Then 重新作答, answer
// every question right: every verdict is 答對了 and the lesson passes. Equivalent of tests/quiz-dom.test.tsx on the site.
import { test as base, expect } from '@playwright/test';
import { curriculum, lessons } from '@/content/curriculum';
import type { LessonId } from '@/content/curriculum/schema';

const test = base.extend<{ consoleGuard: void }>({
  consoleGuard: [async ({ page }, use) => {
    const errors: string[] = [];
    page.on('console', m => { if (m.type() === 'error' && m.location().url !== 'about:srcdoc') errors.push(m.text()); });
    page.on('pageerror', e => errors.push(e.message));
    await use();
    expect(errors, 'Console 與未捕捉錯誤').toEqual([]);
  }, { auto: true }],
});
const PREFIX = '答錯了，正確答案是：';
const sample = ['A05', 'D04', 'AIF01', 'LLM01', 'WEB03', 'FE03', 'LNX02', 'KUB05',
  ...Array.from({ length: 15 }, (_, i) => `UI${String(i + 1).padStart(2, '0')}`)] as LessonId[];

for (const id of sample) test(`${id}: wrong-answer verdicts render the option as the list does; scoring unchanged`, async ({ page }) => {
  const lesson = lessons.find(l => l.lessonId === id)!, qsData = curriculum.contents[id]!.quiz;
  await page.goto(`/curriculum/${lesson.slug}`);
  const quiz = page.locator('#quiz'), qs = quiz.locator('fieldset');
  await expect(qs).toHaveCount(qsData.length);
  for (const [n, q] of qsData.entries()) await qs.nth(n).getByRole('radio').nth((q.answer + 1) % q.options.length).check();
  await quiz.getByRole('button', { name: '提交答案' }).click();
  await expect(quiz.getByRole('status')).toHaveText(new RegExp(`^答對 0／${qsData.length} 題`));
  const rows = await qs.evaluateAll(sets => sets.map(s => {
    const p = s.querySelector(':scope > div[data-result] > p:first-child')!.cloneNode(true) as HTMLElement;
    p.querySelector('svg')?.remove();
    return { verdict: p.innerHTML, text: p.textContent ?? '', option: s.querySelector('label[data-correct="true"] span')!.innerHTML, code: p.querySelectorAll('code').length };
  }));
  for (const [n, r] of rows.entries()) {
    expect(r.verdict, `${id} q${n + 1}`).toBe(PREFIX + r.option);
    expect(r.text, `${id} q${n + 1}`).not.toContain('`');
  }
  const withCode = rows.filter(r => r.code > 0).length;
  await quiz.getByRole('button', { name: '重新作答' }).click();
  for (const [n, q] of qsData.entries()) await qs.nth(n).getByRole('radio').nth(q.answer).check();
  await quiz.getByRole('button', { name: '提交答案' }).click();
  await expect(quiz.getByRole('status')).toHaveText(`答對 ${qsData.length}／${qsData.length} 題，通過！`);
  const right = await qs.evaluateAll(sets => sets.map(s => s.querySelector(':scope > div[data-result] > p:first-child')?.textContent));
  expect(right.every(t => t === '答對了')).toBe(true);
  console.log(`${id}\t${lesson.slug}\tquestions=${qsData.length}\tverdicts=option-html ${rows.length}/${rows.length}\twith<code>=${withCode}\tbackticks=0\tright=通過`);
});
