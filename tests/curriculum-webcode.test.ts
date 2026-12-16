import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { curriculum, lessons } from '@/content/curriculum';
import { webBehaviourProblems } from '@/lib/webcode/lesson';
import { CLASSIC_SCROLL_BARS, openWebBrowser, type WebBrowser } from './support/webcode-browser';

/*
 * WEB-0: every web-code lesson's pages, run in a real browser the way tests/curriculum-code.test.ts runs the programs:
 * each example's stated checks hold (and it logs no uncaught error unless it says so); each exercise's reference
 * solution passes every check and variant; its starter and each typical mistake fail. The browser is Playwright's
 * headless Chromium: required in CI (the workflow installs it); elsewhere, when it is not installed, these cases are
 * skipped and reported as Not Executed (`pnpm exec playwright install chromium`).
 *
 * RWD-1: every lesson runs a second time in a Chromium that draws classic scroll bars (bars that take room, as on many
 * learners' systems; headless hides them by default), so a lesson whose checks hold only without them fails here.
 */
const webLessons = lessons.filter(l => curriculum.contents[l.lessonId]?.webCode);
let browser: WebBrowser | null = null, classic: WebBrowser | null = null;
beforeAll(async () => { browser = await openWebBrowser(); if (browser) classic = await openWebBrowser(CLASSIC_SCROLL_BARS); }, 60_000);
afterAll(async () => { await browser?.close(); await classic?.close(); });
/** What a preview's console says when a page's script was kept from running (harness.ts, P1-44): no lesson's page may need one. */
const KEPT = /沒有執行：預覽只執行檔案裡/;
const problemsOf = async (id: typeof lessons[number]['lessonId'], { run }: WebBrowser) => {
  const kept = new Set<string>();
  const problems = await webBehaviourProblems(curriculum.contents[id]!.webCode!, async job => {
    const result = await run(job);
    for (const { text } of result.console) if (KEPT.test(text)) kept.add(text);
    return result;
  });
  return [...problems, ...kept];
};

describe('web-code lessons in Chromium', () => {
  it('has a browser wherever one is required (CI)', () => {
    if (process.env.CI) expect(browser).not.toBeNull();
    else if (!browser) console.warn('Chromium is not installed: the web-code pages were Not Executed.');
  });
  it.each(webLessons.map(l => [l.lessonId, l.title] as const))('%s %s: examples hold, solutions pass, starters and typical mistakes fail', async (id, _title) => {
    void _title;
    if (!browser) return;
    expect(await problemsOf(id, browser)).toEqual([]);
  }, 120_000);
  it.each(webLessons.map(l => [l.lessonId, l.title] as const))('%s %s: the same with scroll bars that take room', async (id, _title) => {
    void _title;
    if (!classic) return;
    expect(await problemsOf(id, classic)).toEqual([]);
  }, 120_000);
});
