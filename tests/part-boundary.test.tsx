// @vitest-environment jsdom
import { readdirSync, readFileSync } from 'node:fs';
import { act, lazy, type ComponentType } from 'react';
import { createRoot, hydrateRoot } from 'react-dom/client';
import { renderToString } from 'react-dom/server';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { alone, PART_FAILED, PartFailed } from '@/components/curriculum/part-boundary';

(globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true;
afterEach(() => { vi.restoreAllMocks(); document.body.innerHTML = ''; });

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

describe('every part of a lesson that has a file of its own fails alone', () => {
  const dir = 'src/components/curriculum', files = readdirSync(dir).filter(f => f.endsWith('.tsx')), source = (f: string) => readFileSync(`${dir}/${f}`, 'utf8').replace(/\/\*[\s\S]*?\*\/|\/\/.*$/gm, '');
  it('each dynamic() is inside alone(), or its import() has an answer to a failure', () => {
    const seen: string[] = [];
    for (const f of files) {
      const text = source(f), all = text.match(/\b(dynamic|lazy)(<[^>]*>)?\(/g)?.length ?? 0;
      // What ml-entry loads is inside the part that ml-lazy.tsx loads (the next test).
      if (!all || f === 'ml-entry.tsx') continue;
      seen.push(f);
      const inside = text.match(/\balone\(dynamic(<[^>]*>)?\(/g)?.length ?? 0, answered = text.match(/(?<!\balone\()\bdynamic(<[^>]*>)?\(\(\) => import\('[^']+'\)\.then\(m => m\.\w+, \(\) => \w+Failed\)/g)?.length ?? 0;
      expect(inside + answered, `${f}: wrap each dynamic() with alone() (part-boundary.tsx), or a missing file takes the whole lesson with it`).toBe(all);
    }
    expect(seen).toEqual(expect.arrayContaining(['case-lazy.tsx', 'db-lazy.tsx', 'ml-lazy.tsx', 'model-lazy.tsx', 'sql-lazy.tsx', 'webcode-lesson.tsx']));
  });
  it('there is one notice: whoever answers a failure with words of their own puts them in PartFailed', async () => {
    const reload = files.filter(f => /window\.location\.reload\(\)/.test(source(f)));
    expect(reload).toEqual(['part-boundary.tsx']);
    const c = await show(<PartFailed>這個練習沒有載入成功。</PartFailed>);
    expect(c.querySelector('[role=alert]')?.textContent).toBe('這個練習沒有載入成功。重新整理頁面');
  });
  it('the machine learning explorers come by way of ml-lazy.tsx only', () => {
    for (const f of files) if (f !== 'ml-lazy.tsx') expect(source(f), f).not.toMatch(/['"]\.\/ml-entry['"]/);
  });
});
