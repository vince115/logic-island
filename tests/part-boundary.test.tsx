// @vitest-environment jsdom
import { readdirSync, readFileSync } from 'node:fs';
import { act, lazy, type ComponentType } from 'react';
import { createRoot, hydrateRoot } from 'react-dom/client';
import { renderToString } from 'react-dom/server';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { again } from '@/components/curriculum/part-alone';
import { alone, PART_FAILED, PartFailed } from '@/components/curriculum/part-boundary';

(globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true;
afterEach(() => { vi.restoreAllMocks(); vi.unstubAllGlobals(); document.body.innerHTML = ''; document.head.innerHTML = ''; });

const Missing: ComponentType<{ name: string }> = () => { throw new Error('Failed to load chunk'); };
const There: ComponentType<{ name: string }> = ({ name }) => <p>探索器 {name}</p>;
async function show(node: React.ReactNode) {
  // React keeps the report of a failed hydration for the next root that draws: here that is another test's.
  const c = document.body.appendChild(document.createElement('div')), root = createRoot(c, { onCaughtError: () => {}, onRecoverableError: () => {} });
  await act(async () => root.render(node));
  return c;
}

describe('a part that fails alone', () => {
  it('a part that is there is as it was, without an element around it', async () => {
    const Part = alone(There);
    // In the server's HTML it stands where it always stood (seen without JavaScript too), between two comments.
    expect(renderToString(<Part name="甲"/>)).toBe(`<!--&-->${renderToString(<There name="甲"/>)}<!--/&-->`);
    expect((await show(<Part name="甲"/>)).innerHTML).toBe('<p>探索器 甲</p>');
  });
  it('a part that fails says so in its place, and what is beside it stays', async () => {
    const Bad = alone(Missing), Good = alone(There), c = await show(<><h2>課文</h2><Bad name="甲"/><Good name="乙"/></>);
    expect([...c.children].map(e => e.tagName)).toEqual(['H2', 'DIV', 'P']);
    const alert = c.querySelector('[role="alert"]')!;
    expect(alert.querySelector('p')!.textContent).toBe(PART_FAILED);
    expect(alert.querySelector('button')!.textContent).toBe('重新整理頁面');
    expect(c.textContent).toContain('探索器 乙');
  });
  it('a file that fails late, on a page in use, changes nothing else: the same elements, the open hint, the focus', async () => {
    const page = (Part: ComponentType<{ name: string }>) => { const A = alone(Part); return <main><h2>課文</h2><details><summary>提示</summary>想一想</details><A name="甲"/><button type="button">檢查</button></main>; };
    const c = document.body.appendChild(document.createElement('div')); c.innerHTML = renderToString(page(There));
    let fail = (reason: Error): void => { throw reason; };
    const Late = lazy(() => new Promise<{ default: typeof There }>((_, no) => { fail = no; }));
    await act(async () => { hydrateRoot(c, page(Late), { onCaughtError: () => {}, onRecoverableError: () => {} }); });
    // The part's file is on its way: its HTML is there, and the rest of the page is the reader's.
    expect(c.textContent).toContain('探索器 甲');
    const h2 = c.querySelector('h2')!, hint = c.querySelector('details')!, button = [...c.querySelectorAll('button')].at(-1)!;
    hint.open = true; button.focus();
    await act(async () => { fail(new Error('Failed to load chunk')); await Promise.resolve(); });
    expect(c.querySelector('[role=alert]')?.textContent).toContain(PART_FAILED); expect(c.textContent).not.toContain('探索器 甲');
    expect(c.querySelector('h2')).toBe(h2); expect(c.querySelector('details')).toBe(hint); expect(hint.open).toBe(true); expect(document.activeElement).toBe(button);
  });
});

/*
 * TERMINAL-LAZY: the terminal is the largest part by far. Followed by a link, a page waited for the files of its parts
 * before it showed at all, and the page before it stayed, with no sign of anything.
 */
describe('a part that says it is on its way', () => {
  const words = '終端機正在載入…', late = () => { let arrive = () => {}; const Part = lazy(() => new Promise<{ default: typeof There }>(yes => { arrive = () => yes({ default: There }); })); return { Part, arrive: () => arrive() }; };
  it('after a link: the words stand where it will be, the rest of the page is there, and then the part', async () => {
    const { Part, arrive } = late(), A = alone(Part, { words, height: 300 }), c = await show(<><h2>課文</h2><A name="甲"/></>);
    expect(c.querySelector('h2')?.textContent).toBe('課文');
    const note = c.querySelector<HTMLElement>('[role=status]')!;
    expect(note.textContent).toBe(words); expect(note.style.minHeight).toBe('300px');
    await act(async () => { arrive(); await Promise.resolve(); });
    expect(c.innerHTML).toBe('<h2>課文</h2><p>探索器 甲</p>');
  });
  it('a part that is one of several kinds takes its words from its own props', async () => {
    const { Part, arrive } = late(), A = alone(Part, props => ({ words: `${props.name}正在載入…`, height: 120 })), c = await show(<><A name="甲"/><A name="乙"/></>);
    expect([...c.querySelectorAll<HTMLElement>('[role=status]')].map(n => [n.textContent, n.style.minHeight])).toEqual([['甲正在載入…', '120px'], ['乙正在載入…', '120px']]);
    await act(async () => { arrive(); await Promise.resolve(); });
    expect(c.innerHTML).toBe('<p>探索器 甲</p><p>探索器 乙</p>');
  });
  it('a page opened directly has the part itself in its HTML, as without the words, before and after its file arrives', async () => {
    const Plain = alone(There), html = renderToString(<Plain name="甲"/>), A = alone(There, { words, height: 300 });
    expect(renderToString(<A name="甲"/>)).toBe(html);
    const c = document.body.appendChild(document.createElement('div')); c.innerHTML = html;
    const { Part, arrive } = late(), B = alone(Part, { words, height: 300 }), problems: unknown[] = [], p = c.querySelector('p');
    await act(async () => { hydrateRoot(c, <B name="甲"/>, { onRecoverableError: e => problems.push(e) }); });
    expect(c.textContent).toBe('探索器 甲');
    await act(async () => { arrive(); await Promise.resolve(); });
    expect(c.querySelector('p')).toBe(p); expect(c.textContent).toBe('探索器 甲'); expect(problems).toEqual([]);
  });
  it('a file that does not arrive after a link is said in its place', async () => {
    const A = alone(Missing, { words, height: 300 }), c = await show(<><A name="甲"/><h2>課文</h2></>);
    expect(c.querySelector('[role=alert]')?.textContent).toContain(PART_FAILED); expect(c.querySelector('h2')).not.toBeNull();
  });
});

describe('「重新整理頁面」', () => {
  const FILES = ['/_next/static/chunks/a.js', '/_next/static/chunks/b.js'], asked = () => vi.mocked(fetch).mock.calls.map(c => new URL(String(c[0])).pathname);
  const preloads = () => { document.head.innerHTML = FILES.map(f => `<link rel="preload" as="script" href="${f}">`).join('') + '<link rel="preload" as="font" href="/f.woff2">'; };
  it('asks once for each file the page preloads, then reloads: WebKit keeps a preloaded file that failed and would not ask again', async () => {
    preloads(); const reload = vi.fn(), give: (() => void)[] = [];
    vi.stubGlobal('fetch', vi.fn(() => new Promise<void>(r => { give.push(r); })));
    const done = again(reload);
    expect(asked()).toEqual(FILES);
    give[0](); await new Promise(r => setTimeout(r));
    expect(reload, 'one of the two is still on its way').not.toHaveBeenCalled();
    give[1](); await done;
    expect(reload).toHaveBeenCalledTimes(1); expect(fetch).toHaveBeenCalledTimes(2);
  });
  it('reloads once even if the files cannot be had (no network)', async () => {
    preloads(); const reload = vi.fn(); vi.stubGlobal('fetch', vi.fn(() => Promise.reject(new TypeError('Failed to fetch'))));
    await again(reload); expect(reload).toHaveBeenCalledTimes(1); expect(fetch).toHaveBeenCalledTimes(2);
  });
  it('a notice that only stands there asks for nothing', async () => {
    preloads(); vi.stubGlobal('fetch', vi.fn()); await show(<PartFailed/>); expect(fetch).not.toHaveBeenCalled();
  });
});

describe('every part of a lesson that has a file of its own fails alone', () => {
  const dir = 'src/components/curriculum', files = readdirSync(dir).filter(f => f.endsWith('.tsx')), source = (f: string) => readFileSync(`${dir}/${f}`, 'utf8').replace(/\/\*[\s\S]*?\*\/|\/\/.*$/gm, '');
  it('each dynamic() is inside alone(), or its import() has an answer to a failure', () => {
    const seen: string[] = [];
    for (const f of files) {
      const text = source(f), all = text.match(/\b(dynamic|lazy)(<[^>]*>)?\(/g)?.length ?? 0;
      // What ml-entry, llm-entry and agent-entry load is inside the part that ml-lazy.tsx, llm-lazy.tsx and agent-lazy.tsx load (the last test; tests/agent-lazy.test.ts).
      if (!all || f === 'ml-entry.tsx' || f === 'llm-entry.tsx' || f === 'agent-entry.tsx') continue;
      seen.push(f);
      const inside = text.match(/\balone\(dynamic(<[^>]*>)?\(/g)?.length ?? 0, answered = text.match(/(?<!\balone\()\bdynamic(<[^>]*>)?\(\(\) => import\('[^']+'\)\.then\(m => m\.\w+, \(\) => \w+Failed\)/g)?.length ?? 0;
      expect(inside + answered, `${f}: wrap each dynamic() with alone() (part-boundary.tsx), or a missing file takes the whole lesson with it`).toBe(all);
    }
    expect(seen).toEqual(expect.arrayContaining(['case-lazy.tsx', 'db-lazy.tsx', 'llm-lazy.tsx', 'ml-lazy.tsx', 'model-lazy.tsx', 'sql-lazy.tsx', 'webcode-lesson.tsx']));
  });
  it('there is one notice: whoever answers a failure with words of their own puts them in PartFailed', async () => {
    const reload = files.filter(f => /window\.location\.reload\(\)/.test(source(f)));
    expect(reload).toEqual(['part-alone.tsx']);
    const c = await show(<PartFailed>這個練習沒有載入成功。</PartFailed>);
    expect(c.querySelector('[role=alert]')?.textContent).toBe('這個練習沒有載入成功。重新整理頁面');
  });
  it('the machine learning and the language explorers come by way of ml-lazy.tsx and llm-lazy.tsx only', () => {
    for (const kind of ['ml', 'llm']) for (const f of files) if (f !== `${kind}-lazy.tsx`) expect(source(f).replace(/^import type .*$/gm, ''), f).not.toMatch(new RegExp(`['"]\\./${kind}-entry['"]`));
  });
});
