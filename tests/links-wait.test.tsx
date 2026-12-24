// @vitest-environment jsdom
import { act, type ReactNode } from 'react';
import { createRoot, hydrateRoot, type Root } from 'react-dom/client';
import { renderToString } from 'react-dom/server';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import type { TerminalExercise } from '@/lib/terminal/lesson';

/*
 * TERMINAL-PREFETCH: the lessons in the sidebar are fetched ahead once the page's terminal is there (src/components/nav/links-wait.ts).
 * The sidebar and the terminal's place are the real ones; the test says when the terminal's file arrives. `asked` has every value the
 * links were drawn with: Next fetches a link ahead as soon as it is in view with anything but `false`. e2e/links-wait.spec.ts looks at
 * the requests of a real page.
 */
(globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true;
let asked: [string, unknown][] = [], path = '/curriculum/a', arrive: () => void, fail: () => void, root: Root | undefined, box: HTMLElement;
vi.mock('next/navigation', () => ({ usePathname: () => path }));
vi.mock('next/link', () => ({ default: ({ prefetch, ...rest }: { prefetch?: unknown; href: string }) => { asked.push([rest.href, prefetch]); return <a {...rest} data-ahead={String(prefetch)}/>; } }));
vi.mock('next/image', () => ({ default: () => null }));
vi.mock('next/dynamic', async () => { const { lazy } = await import('react'); return { default: (load: () => Promise<never>) => lazy(() => load().then(C => ({ default: C }))) }; });

const LESSONS = ['/curriculum/a', '/curriculum/b', '/curriculum/c'], island = { id: 'linux', name: 'Linux 島', nameEn: 'Linux', image: '/x.webp', accent: '#000', level: 'island' as const, mapHref: '/?island=linux', onMap: true };
const tree = [{ id: 'i:linux', label: 'Linux 島', kind: 'island' as const, children: LESSONS.map(href => ({ id: href, label: href, href })) }];
const exercise = (id: string) => ({ id }) as TerminalExercise;

async function site() {
  const { SiteSidebar } = await import('@/components/nav/site-sidebar'), { TerminalExerciseBox } = await import('@/components/curriculum/terminal-lazy');
  const page = (children: ReactNode) => <SiteSidebar area="curriculum" tree={tree} previews={{ linux: island }} overview={island} regions={{}} trials={false}>{children}</SiteSidebar>;
  return { plain: () => page(<main><p>課文</p></main>), terminal: (...ids: string[]) => page(<main key={ids.join()}>{ids.map(id => <TerminalExerciseBox key={id} exercise={exercise(id)} machines={[]}/>)}</main>) };
}
const show = async (node: ReactNode) => { root ??= createRoot(box, { onCaughtError: () => {}, onRecoverableError: () => {} }); await act(async () => root!.render(node)); };
const settle = async (how: () => void) => { await act(async () => { how(); await new Promise(r => setTimeout(r, 20)); }); };
const links = () => [...box.querySelectorAll<HTMLAnchorElement>('a')].filter(a => LESSONS.includes(a.getAttribute('href')!)), ahead = () => links().map(a => a.dataset.ahead);
const WAIT = ['false', 'false', 'false'], GO = ['undefined', 'undefined', 'undefined'];

/** A browser without the terminal's file, which comes when the test says so. */
function deliverable() {
  vi.resetModules();
  const file = new Promise<{ TerminalExerciseBox: typeof Console }>((yes, no) => { arrive = () => yes({ TerminalExerciseBox: Console }); fail = () => no(new Error('Failed to load chunk')); }); file.catch(() => {});
  function Console({ exercise: e }: { exercise: TerminalExercise }) { return <p>終端機 {e.id}</p>; }
  vi.doMock('@/components/curriculum/terminal-lesson', () => file);
}
beforeEach(() => { deliverable(); asked = []; path = '/curriculum/a'; root = undefined; box = document.body.appendChild(document.createElement('div')); });
afterEach(async () => { await act(async () => root?.unmount()); box.remove(); vi.useRealTimers(); });

describe('側欄的課等終端機好了才先取', () => {
  it('沒有終端機的頁面：從第一次畫出來就和以前一樣，沒有等過', async () => {
    const { plain } = await site(); await show(plain());
    expect(ahead()).toEqual(GO); expect(asked.filter(([, p]) => p !== undefined)).toEqual([]);
  });

  it('有終端機的頁面：檔案還沒到之前等著，到了就照常；只有側欄的課會等', async () => {
    const { terminal } = await site(); await show(terminal('x'));
    expect(box.textContent).toContain('終端機正在載入…'); expect(ahead()).toEqual(WAIT);
    expect([...new Set(asked.filter(([, p]) => p === false).map(([href]) => href))].sort()).toEqual(LESSONS);
    await settle(arrive); expect(box.textContent).toContain('終端機 x'); expect(ahead()).toEqual(GO);
  });

  it('直接開啟的頁面：終端機已經在伺服器的 HTML 裡，它的檔案到之前一樣等著', async () => {
    // The server has the file. Drawn once to load it, then as the HTML.
    const server = await site(); arrive(); await show(server.terminal('x')); await settle(() => {}); const html = renderToString(server.terminal('x')); await act(async () => root!.unmount());
    expect(html).toContain('終端機 '); box.innerHTML = html; deliverable();
    const { terminal } = await site(), problems: unknown[] = []; await act(async () => { root = hydrateRoot(box, terminal('x'), { onRecoverableError: e => problems.push(e) }); });
    expect(box.textContent).toContain('終端機 x'); expect(ahead()).toEqual(WAIT); const before = links();
    await settle(arrive); expect(ahead()).toEqual(GO); links().forEach((a, i) => expect(a).toBe(before[i])); expect(problems).toEqual([]);
  });

  it('等待前後是同一個連結，鍵盤焦點留在原來的地方', async () => {
    const { terminal } = await site(); await show(terminal('x')); const before = links(); before[1].focus(); expect(ahead()).toEqual(WAIT);
    await settle(arrive); expect(links()).toEqual(before); links().forEach((a, i) => expect(a).toBe(before[i])); expect(document.activeElement).toBe(before[1]);
  });

  it('有好幾個終端機：它們是同一個檔案，第一個好了就不再等', async () => {
    const { terminal } = await site(); await show(terminal('x', 'y', 'z')); expect(ahead()).toEqual(WAIT);
    await settle(arrive); expect(ahead()).toEqual(GO);
  });
});

describe('終端機沒有來，側欄也不會一直等', () => {
  it('下載失敗：照常先取；下一個終端機頁面也不等，那個檔案這一次不會再要', async () => {
    const { terminal } = await site(); await show(terminal('x')); expect(ahead()).toEqual(WAIT);
    await settle(fail); expect(box.querySelector('[role=alert]')?.textContent).toContain('沒有載入成功'); expect(ahead()).toEqual(GO);
    asked = []; path = '/curriculum/b'; await show(terminal('y')); expect(ahead()).toEqual(GO); expect(asked.filter(([, p]) => p === false)).toEqual([]);
  });

  it('等了 15 秒還沒到：照常先取，終端機之後到了也沒有變', async () => {
    const { terminal } = await site(), { WAIT_LIMIT } = await import('@/components/nav/links-wait'); expect(WAIT_LIMIT).toBe(15_000);
    vi.useFakeTimers(); await show(terminal('x')); expect(ahead()).toEqual(WAIT);
    await act(async () => vi.advanceTimersByTime(WAIT_LIMIT - 1)); expect(ahead()).toEqual(WAIT);
    await act(async () => vi.advanceTimersByTime(1)); expect(ahead()).toEqual(GO);
    vi.useRealTimers(); await settle(arrive); expect(box.textContent).toContain('終端機 x'); expect(ahead()).toEqual(GO);
  });

  it('離開頁面：下一頁沒有終端機就照常先取，留下的計時不影響後來的頁面', async () => {
    const { terminal, plain } = await site(); vi.useFakeTimers(); await show(terminal('x')); expect(ahead()).toEqual(WAIT);
    await act(async () => vi.advanceTimersByTime(10_000)); path = '/curriculum/b'; await show(plain()); expect(ahead()).toEqual(GO);
    path = '/curriculum/c'; await show(terminal('y')); expect(ahead(), '檔案還在路上，這一頁也要等').toEqual(WAIT);
    await act(async () => vi.advanceTimersByTime(10_000)); expect(ahead(), '從這一頁開始算 15 秒').toEqual(WAIT);
  });

  it('終端機的檔案已經有了：再進終端機頁面，從頭到尾沒有等', async () => {
    const { terminal } = await site(); await show(terminal('x')); await settle(arrive);
    asked = []; path = '/curriculum/b'; await show(terminal('y')); expect(box.textContent).toContain('終端機 y'); expect(asked.filter(([, p]) => p === false)).toEqual([]);
  });
});
