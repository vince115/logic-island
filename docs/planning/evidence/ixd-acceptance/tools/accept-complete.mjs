// Evidence tool (not part of the product or CI): complete IXD lessons in Production in one browser profile (progress accumulates in localStorage).
// Per lesson: answer every quiz question with its first option, submit, record the wrong-answer verdicts (do any show a
// literal backtick?), read the right options from the feedback, retry all right, press 我已讀完本課內容, reload and
// confirm 已完成 persists. At the end, /curriculum must mark each completed lesson.
// Usage: node accept-complete.mjs <desktop|mobile> <slug>...
import { chromium, devices } from '@playwright/test';

const BASE = 'https://logic-island-psi.vercel.app';
const [proj, ...slugs] = process.argv.slice(2);
const opts = proj === 'mobile' ? devices['iPhone 13'] : { viewport: { width: 1440, height: 1000 } };
const browser = await chromium.launch();
const ctx = await browser.newContext(opts);
const page = await ctx.newPage();
const errors = [], frameErrors = []; // frameErrors: messages from a lesson's sandboxed preview frame (about:srcdoc)
page.on('pageerror', e => errors.push(String(e)));
page.on('console', m => { if (m.type() === 'error') (m.location().url === 'about:srcdoc' ? frameErrors : errors).push(m.text()); });
const titles = [];
for (const slug of slugs) {
  await page.goto(`${BASE}/curriculum/${slug}`, { waitUntil: 'networkidle' });
  titles.push((await page.locator('main h1').first().innerText()).trim());
  const quiz = page.locator('#quiz'), qs = quiz.locator('fieldset');
  const n = await qs.count();
  for (let i = 0; i < n; i++) await qs.nth(i).getByRole('radio').first().check();
  await quiz.getByRole('button', { name: '提交答案' }).click();
  await quiz.getByRole('status').filter({ hasText: '答對' }).waitFor();
  const verdicts = await qs.evaluateAll(sets => sets.map(s => s.querySelector(':scope > div[data-result] > p:first-child')?.textContent ?? ''));
  const wrongVerdicts = verdicts.filter(v => v.startsWith('答錯了'));
  const ticks = wrongVerdicts.filter(v => v.includes('`')).length;
  const codeInVerdict = await qs.evaluateAll(sets => sets.filter(s => s.querySelector(':scope > div[data-result] > p:first-child code')).length);
  const right = await qs.evaluateAll(sets => sets.map(s => [...s.querySelectorAll('label')].findIndex(l => l.getAttribute('data-correct') === 'true')));
  await quiz.getByRole('button', { name: '重新作答' }).click();
  for (let i = 0; i < n; i++) await qs.nth(i).getByRole('radio').nth(right[i]).check();
  await quiz.getByRole('button', { name: '提交答案' }).click();
  const status = await quiz.getByRole('status').innerText();
  const progress = page.getByRole('region', { name: '學習進度' });
  await progress.getByRole('button', { name: '我已讀完本課內容' }).click();
  await progress.getByText('已完成', { exact: true }).waitFor();
  await page.reload({ waitUntil: 'networkidle' });
  const kept = await page.getByRole('region', { name: '學習進度' }).getByText('已完成', { exact: true }).isVisible();
  const islandLine = (await page.getByRole('region', { name: '學習進度' }).innerText()).match(/互動設計島：[^\n。]*/)?.[0];
  console.log([slug, `quiz=${n}`, `wrong=${wrongVerdicts.length}`, `verdictBackticks=${ticks}`, `verdictCode=${codeInVerdict}`, status.trim(), kept ? '已完成 kept after reload' : 'NOT KEPT', islandLine].join('\t'));
}
await page.goto(`${BASE}/curriculum`, { waitUntil: 'networkidle' });
const ui = page.getByRole('region', { name: /互動設計島/ });
const done = [];
for (const t of titles) done.push(await ui.getByRole('listitem').filter({ hasText: t }).getByText('已完成', { exact: true }).isVisible());
const allDone = await page.getByText('互動設計島全部完成！').count();
console.log(`curriculum marks ${done.filter(Boolean).length}/${titles.length} as 已完成; 全部完成 banner=${allDone}; errors=${errors.length}${errors.length ? " " + errors.join(" | ").slice(0, 300) : ""}; preview-frame messages=${frameErrors.length}${frameErrors.length ? " " + [...new Set(frameErrors)].join(" | ").slice(0, 200) : ""}`);
await browser.close();
