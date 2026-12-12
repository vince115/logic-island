import { execFileSync } from 'node:child_process';
import { mkdirSync, writeFileSync } from 'node:fs';
import { test } from '@playwright/test';
import { lessons, curriculum } from '@/content/curriculum';
import { moduleNames } from '@/lib/webcode/lesson';
/* Diagnosis only, not for main: the steps of preview-focus.spec.ts's FE15 test, writing down where each run's time goes. */
const fe15 = lessons.find(l => l.lessonId === 'FE15')!, exercise = curriculum.contents.FE15!.webCode!.exercises.find(x => x.id === 'fe15-x-tests')!;
for (const how of ['light', 'loop', 'loop-trace'] as const) test(`FE15 ${how}`, async ({ page, browser }, info) => {
  test.skip(how === 'loop-trace' && info.repeatEachIndex % 4 !== 0);
  test.setTimeout(400_000);
  await page.addInitScript(() => {
    if (window.top !== window) return;
    const log: [string, number, string?][] = []; Object.assign(window, { __log: log });
    const now = () => Math.round(performance.now()), check = (n: Node) => (n as HTMLElement).tagName === 'IFRAME' && (n as HTMLIFrameElement).title === 'check';
    const add = Node.prototype.appendChild, del = Node.prototype.removeChild; let current: Window | null = null;
    Node.prototype.appendChild = function <T extends Node>(n: T) { if (check(n)) { log.push(['added', now()]); performance.mark('zz-ADDED-check'); } const r = add.call(this, n) as T; if (check(n)) current = (n as unknown as HTMLIFrameElement).contentWindow; return r; };
    Node.prototype.removeChild = function <T extends Node>(n: T) { if (check(n)) { log.push(['removed', now()]); performance.mark('zz-REMOVED-check'); current = null; } return del.call(this, n) as T; };
    window.addEventListener('message', e => { if (e.source && e.source === current) log.push([String((e.data as { kind?: string })?.kind), now()]); }, true);
    new PerformanceObserver(list => { for (const e of list.getEntries()) if (e.duration >= 150) log.push(['task', Math.round(e.startTime), `${Math.round(e.duration)}`]); }).observe({ type: 'longtask', buffered: true });
  });
  // What preview-focus.spec.ts's watch() does besides its blur listener: asks on every frame drawn where the focus is.
  if (how !== 'light') await page.addInitScript(() => { if (window.top !== window) return; const look = () => { void (document.activeElement instanceof HTMLIFrameElement); requestAnimationFrame(look); }; requestAnimationFrame(look); });
  const cdp = await page.context().newCDPSession(page); await cdp.send('Emulation.setCPUThrottlingRate', { rate: 6 });
  await page.goto(`/curriculum/${fe15.slug}`, { waitUntil: 'domcontentloaded' });
  const box = page.locator(`[data-web-exercise="${exercise.id}"]`), check = box.getByRole('button', { name: /^檢查/ });
  for (const name of moduleNames(exercise.starter)) await box.getByRole('textbox', { name: `${exercise.title}：${name}`, exact: true }).fill(exercise.solution.modules![name], { timeout: 180_000 });
  await check.focus();
  if (how === 'loop-trace') await browser.startTracing(page, { categories: ['devtools.timeline', 'disabled-by-default-devtools.timeline', 'v8', 'disabled-by-default-v8.compile', 'toplevel', 'blink.user_timing'] });
  const pressed = await page.evaluate(() => { performance.mark('zz-press'); return Math.round(performance.now()); });
  await page.keyboard.press('Enter');
  const verdict = box.getByText(/^(全部通過。|還沒通過：|沒有檢查完：\d+ 項)/); await verdict.waitFor({ timeout: 300_000 });
  const log = await page.evaluate(() => (window as unknown as { __log: [string, number, string?][] }).__log);
  const line = log.filter(x => x[0] !== 'task' ? x[1] >= pressed : x[1] + Number(x[2]) >= pressed).sort((a, b) => a[1] - b[1]).map(([w, t, d]) => `${w}@${t - pressed}${d ? `+${d}` : ''}`).join(' ');
  console.log(`DIAG ${how} ${info.project.name} #${info.repeatEachIndex}: ${await verdict.textContent()} | ${line}`);
  if (how === 'loop-trace') {
    mkdirSync('test-results/diag', { recursive: true }); const file = `test-results/diag/${info.project.name}-${info.repeatEachIndex}.json`;
    writeFileSync(file, await browser.stopTracing());
    console.log(execFileSync('python3', ['e2e/diag-trace.py', file], { encoding: 'utf8', maxBuffer: 1e8 }).split('\n').map(x => `DIAG-T #${info.repeatEachIndex} ${x}`).join('\n'));
  }
});
