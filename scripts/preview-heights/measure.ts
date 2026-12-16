import { chromium, devices, webkit, type Browser, type Page } from '@playwright/test';
import { PREVIEW_WIDTHS } from '@/lib/webcode/preview-heights';
import { checkLinuxFonts, linuxFonts } from './linux-fonts';

/*
 * CLICK-LOST-B: measures the previews of a running site. Every preview's place is given the width in question before the
 * page draws anything, so one lesson page answers for a width whatever the window; the kept heights are taken away, so
 * that a preview is as tall as its page makes it.
 */
/** The two browsers with the fonts of this computer, and Chromium with those of a Linux one (linux-fonts.ts). */
export const ENGINES = { chromium, webkit, linux: chromium } as const;
export type Engine = keyof typeof ENGINES;
/** One preview at one width: its place without the frame where the frame is drawn smaller, else all of it. */
export interface Measured { id: string; engine: Engine; width: number; height: number; drawn?: [height: number, width: number] }

const style = (width: number) => `[data-web-preview]{width:${width}px!important}[data-kept]{display:none!important}`;
/** A phone's window for the widths of phones, a computer's for the others: a preview's page may ask which it is on. */
const windowFor = (width: number) => width < 400 ? { ...devices['iPhone 13'], defaultBrowserType: undefined } : { viewport: { width: 1440, height: 1000 } };

async function measurePage(page: Page, url: string, answers: number): Promise<{ id: string; height: number; room: number; frame: [number, number] }[]> {
  await page.goto(url, { waitUntil: 'load' });
  const end = Date.now() + 60_000;
  let last = '', since = Date.now();
  for (;;) {
    const now = await page.evaluate(() => {
      const all = [...document.querySelectorAll<HTMLElement>('[data-web-preview]')];
      return { done: all.length > 0 && all.every(p => p.querySelector('iframe') && p.querySelector('details pre') && !/正在(載入|檢查型別|執行測試)/.test(p.textContent ?? '')),
        rows: all.map(p => {
          const of = p.closest<HTMLElement>('[data-web-example], [data-web-exercise]')!, frame = p.querySelector('iframe'), tall = (e: Element | null | undefined) => e?.getBoundingClientRect().height ?? 0;
          return { id: (of.dataset.webExample ?? of.dataset.webExercise)!, height: tall(p), room: tall(frame?.parentElement), frame: [frame?.offsetHeight ?? 0, (frame?.offsetWidth ?? 2) - 2] as [number, number] };
        }) };
    });
    const key = JSON.stringify(now.rows);
    if (!now.done || key !== last) { last = key; since = Date.now(); }
    // Its page has run, what it reported is shown, and nothing has changed for over a second after the slowest answer of its
    // pretend server could be there (a page may wait for it before it shows anything) and the last of its own timers has run.
    else if (Date.now() - since > 1200 + answers) return now.rows;
    if (Date.now() > end) throw new Error(`${url}：一分鐘後預覽還沒有載入完成，或高度還在變。`);
    await page.waitForTimeout(100);
  }
}

/** `answers`: how long the slowest answer of the lesson's pretend servers and the pages' own timers take (ms). Measures `lessons` at `widths` in all three, `workers` pages at a time. `drawn` says which previews have chosen widths. */
export async function measure({ base, lessons, widths = PREVIEW_WIDTHS, drawn, workers = 5, log }: { base: string; lessons: { id: string; path: string; answers: number }[]; widths?: readonly number[]; drawn: (id: string) => boolean; workers?: number; log: (line: string) => void }): Promise<Measured[]> {
  const out: Measured[] = [], first = await ENGINES.linux.launch();
  try {
    const page = await first.newPage();
    await page.addInitScript(linuxFonts());
    await page.goto(base);
    await checkLinuxFonts(page);
  } finally { await first.close(); }
  for (const engine of Object.keys(ENGINES) as Engine[]) {
    const browser: Browser = await ENGINES[engine].launch();
    try {
      for (const width of widths) {
        const started = Date.now(), queue = [...lessons];
        await Promise.all(Array.from({ length: Math.min(workers, queue.length) }, async () => {
          const context = await browser.newContext({ ...windowFor(width), reducedMotion: 'reduce' }), page = await context.newPage();
          await page.addInitScript(css => {
            if (window.top !== window) return;
            const put = () => { const s = document.createElement('style'); s.textContent = css; document.documentElement.append(s); };
            if (document.documentElement) put(); else new MutationObserver((_, o) => { if (document.documentElement) { o.disconnect(); put(); } }).observe(document, { childList: true });
          }, style(width));
          if (engine === 'linux') await page.addInitScript(linuxFonts());
          for (let l = queue.shift(); l; l = queue.shift()) for (const r of await measurePage(page, base + l.path, l.answers))
            out.push(drawn(r.id) ? { id: r.id, engine, width, height: Math.ceil(r.height - r.room), drawn: r.frame } : { id: r.id, engine, width, height: Math.ceil(r.height) });
          await context.close();
        }));
        log(`${engine}，預覽寬 ${width} px：${lessons.length} 課，${Math.round((Date.now() - started) / 1000)} 秒`);
      }
    } finally { await browser.close(); }
  }
  return out;
}
