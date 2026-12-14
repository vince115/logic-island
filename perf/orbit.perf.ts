import { execFileSync } from 'node:child_process';
import { createHash } from 'node:crypto';
import { appendFileSync } from 'node:fs';
import { cpus, loadavg, totalmem } from 'node:os';
import { expect, test } from '@playwright/test';
import { flight, instrument, quantile, round, type Entry } from './instrument.mjs';

/**
 * Issue #36, layer 2: what a visitor with a graphics card gets from Auto Orbit, in real time. CI draws with the
 * processor and cannot measure this, so every PR that touches the 3D drawing, models, camera, animation or its speed
 * brings this record for its own commit (docs/handoff/TESTING_STATUS.md):
 *
 *   PERF_GPU=metal PERF_BASE_URL=http://127.0.0.1:<port> PERF_COMMIT=<full SHA of the build> PERF_OUT=orbit.md \
 *     node node_modules/@playwright/test/cli.js test -c playwright.perf.config.ts --workers 1 orbit
 *
 * Required: 6° a second within 5 %, no shadow pass while it turns, no frame after it stops; on the desktop setup also
 * 50 frames a second or more. The phone setup's frame rate is recorded as a baseline, with no floor. PERF_OUT gets the
 * record as Markdown, whether or not the checks pass. Without a graphics card the test fails: it is never skipped.
 */
const ROUTE = '/islands/hex/scale/37', WARM_UP = 2, SECONDS = 10, ROUNDS = 3;
type Canvas = HTMLCanvasElement & { __hexCamera: () => { azimuth: number } };
type Page = import('@playwright/test').Page;

const run = (command: string, ...args: string[]) => { try { return execFileSync(command, args, { encoding: 'utf8', stdio: ['ignore', 'pipe', 'ignore'] }).trim(); } catch { return ''; } };
/** The commit that was built: PERF_COMMIT for a copy without Git, otherwise this checkout (and whether it is clean). */
function commit() {
  const sha = process.env.PERF_COMMIT ?? run('git', 'rev-parse', 'HEAD');
  if (!/^[0-9a-f]{40}$/.test(sha)) throw new Error('需要 PERF_COMMIT：建置來源的完整 commit SHA（40 個字元）');
  return process.env.PERF_COMMIT || !run('git', 'status', '--porcelain', '--', 'src', 'public') ? sha : `${sha}（另有未提交的修改，不能當作這個 commit 的紀錄）`;
}
const entries = (page: Page) => page.evaluate(() => (window as unknown as { __perfEntries: Entry[] }).__perfEntries.slice());

/** One visit: load, warm up, turn for SECONDS, stop, and watch that nothing is drawn any more. */
async function measure(page: Page) {
  const models: Promise<string>[] = [];
  page.on('response', response => {
    const name = new URL(response.url()).pathname;
    if (name.endsWith('.glb') && response.ok()) models.push(response.body().then(body => `\`${name}\`（${round(body.length / 1024, 0)} KB，SHA-256 \`${createHash('sha256').update(body).digest('hex').slice(0, 12)}\`）`));
  });
  await page.addInitScript(instrument);
  await page.goto(ROUTE);
  await expect(page.getByRole('button', { name: '聚焦基礎程式島', exact: true })).toHaveAttribute('data-model-source', 'glb', { timeout: 30_000 });
  const canvas = page.locator('canvas');
  await canvas.scrollIntoViewIfNeeded();
  const screen = await canvas.evaluate(element => {
    const c = element as HTMLCanvasElement, gl = c.getContext('webgl2')!, ext = gl.getExtension('WEBGL_debug_renderer_info');
    return { renderer: String(ext ? gl.getParameter(ext.UNMASKED_RENDERER_WEBGL) : gl.getParameter(gl.RENDERER)), dpr: devicePixelRatio, buffer: `${c.width}×${c.height}` };
  });
  expect(screen.renderer, '需要 Mac 的顯示卡：加上 PERF_GPU=metal').toMatch(/ANGLE Metal Renderer/);
  // The browser's own frame interval, to count missed frames with: the page's animation frames with nothing turning.
  const refresh = quantile(await page.evaluate(() => new Promise<number[]>(resolve => {
    const at: number[] = [];
    const tick = (t: number) => { at.push(t); if (at.length > 60) resolve(at.slice(1).map((v, i) => v - at[i])); else requestAnimationFrame(tick); };
    requestAnimationFrame(tick);
  })), .5);
  const toggle = page.getByRole('button', { name: '自動旋轉', exact: true });
  await toggle.focus();
  await page.keyboard.press('Enter');
  await expect(toggle).toHaveAttribute('aria-pressed', 'true');
  await page.waitForTimeout(WARM_UP * 1000);
  // Both readings in the page, so the time between them is the page's own.
  const turned = await page.evaluate(ms => new Promise<{ degrees: number; seconds: number; from: number; to: number }>(resolve => {
    const c = document.querySelector('canvas') as Canvas, list = (window as unknown as { __perfEntries: Entry[] }).__perfEntries;
    const start = { azimuth: c.__hexCamera().azimuth, t: performance.now(), n: list.length };
    setTimeout(() => resolve({ degrees: Math.abs(((c.__hexCamera().azimuth - start.azimuth + 540) % 360) - 180), seconds: (performance.now() - start.t) / 1000, from: start.n, to: list.length }), ms);
  }), SECONDS * 1000);
  const drawn = flight(await entries(page), turned.from, turned.to);
  await page.keyboard.press('Enter');
  await expect(toggle).toHaveAttribute('aria-pressed', 'false');
  await page.waitForTimeout(1000);
  const idleFrom = (await entries(page)).length;
  await page.waitForTimeout(2000);
  return {
    ...screen, refresh, models: await Promise.all(models),
    rate: turned.degrees / turned.seconds, fps: drawn.frames / turned.seconds,
    median: quantile(drawn.intervals, .5), p95: quantile(drawn.intervals, .95),
    dropped: drawn.intervals.reduce((sum, ms) => sum + Math.max(0, Math.round(ms / refresh) - 1), 0), frames: drawn.frames,
    draws: quantile(drawn.main, .5), shadows: drawn.offscreen.reduce((sum, n) => sum + n, 0), idle: (await entries(page)).length - idleFrom,
  };
}

test('自動旋轉的速度與流暢度（Mac 顯示卡）', async ({ context, browser }, testInfo) => {
  const desktop = testInfo.project.name.startsWith('desktop'), sha = commit(), load = loadavg()[0];
  const rows: Awaited<ReturnType<typeof measure>>[] = [];
  for (let i = 0; i < ROUNDS; i++) {
    const page = await context.newPage();
    rows.push(await measure(page));
    await page.close();
  }
  const right = (r: typeof rows[number]) => r.rate > 5.7 && r.rate < 6.3 && r.shadows === 0 && r.idle === 0 && (!desktop || r.fps >= 50);
  const { viewport } = testInfo.project.use, [first] = rows;
  const record = [
    `#### 自動旋轉，${desktop ? '桌機' : '手機'}設定：${rows.every(right) ? '通過' : '**未通過**'}`, '',
    '| 項目 | 內容 |', '|---|---|',
    `| Commit | \`${sha}\` |`,
    `| 硬體 | ${cpus()[0].model}（${run('sysctl', '-n', 'hw.model')}），${cpus().length} 核，${round(totalmem() / 2 ** 30, 0)} GB |`,
    `| 作業系統 | macOS ${run('sw_vers', '-productVersion')}（${run('sw_vers', '-buildVersion')}） |`,
    `| 瀏覽器 | Chromium ${browser.version()}（Playwright，headless），${first.renderer} |`,
    `| Viewport、DPR | ${viewport?.width}×${viewport?.height}，DPR ${first.dpr}，畫布 ${first.buffer} |`,
    `| 場景 | \`${ROUTE}\`（37 格地圖，全景） |`,
    `| 模型 | ${first.models.join('、')} |`,
    `| 時間 | 暖機 ${WARM_UP} 秒，量測 ${SECONDS} 秒，${ROUNDS} 輪，每輪重新載入；更新間隔 ${round(first.refresh, 2)} 毫秒；開始時系統負載 ${round(load, 1)} |`,
    `| 要求 | 每秒 5.7–6.3°、旋轉時陰影重畫 0、停止後重畫 0；${desktop ? '每秒至少 50 格' : '每秒格數只記錄，沒有門檻'} |`, '',
    '| 輪 | 每秒轉的角度 | 平均 FPS | 每格時間中位數 | P95 | 掉幀 | 每格 draw call | 陰影重畫 | 停止後重畫 | 結果 |', '|---|---|---|---|---|---|---|---|---|---|',
    ...rows.map((r, i) => `| ${i + 1} | ${r.rate.toFixed(2)}° | ${r.fps.toFixed(1)} | ${r.median.toFixed(1)} 毫秒 | ${r.p95.toFixed(1)} 毫秒 | ${r.dropped}／${r.frames} | ${r.draws} | ${r.shadows} | ${r.idle} | ${right(r) ? '通過' : '未通過'} |`), '', '',
  ].join('\n');
  console.log(`\n${record}`);
  if (process.env.PERF_OUT) appendFileSync(process.env.PERF_OUT, record);
  for (const [i, r] of rows.entries()) {
    expect.soft(r.rate, `第 ${i + 1} 輪：每秒轉的角度`).toBeGreaterThan(5.7);
    expect.soft(r.rate, `第 ${i + 1} 輪：每秒轉的角度`).toBeLessThan(6.3);
    expect.soft(r.shadows, `第 ${i + 1} 輪：旋轉時的陰影重畫`).toBe(0);
    expect.soft(r.idle, `第 ${i + 1} 輪：停止後的重畫`).toBe(0);
    if (desktop) expect.soft(r.fps, `第 ${i + 1} 輪：每秒格數`).toBeGreaterThanOrEqual(50);
  }
});
