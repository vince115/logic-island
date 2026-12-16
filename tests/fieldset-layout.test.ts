import { readdirSync, readFileSync } from 'node:fs';
import { dirname, join, relative, resolve } from 'node:path';
import { describe, expect, test } from 'vitest';

/*
 * LEGEND-NARROW (2026-12-16): a <fieldset> with a <legend> is never a grid. When the page gets narrower after it was
 * drawn (a phone that is turned, a window that is resized), WebKit keeps the legend of a grid at its old width, and the
 * page scrolls sideways: 9 px from 390 to 320 px, 187 px from 568 to 320 px (Playwright's WebKit; not measured on an
 * iPhone). A legend in a flex or a block fieldset gets its new width. In a flex one WebKit also stretches it over the
 * whole line, and a box that is wider than its text hides the border beside it: globals.css gives every legend the width
 * of its text, as Chromium and Firefox do by themselves. Those two are right with all three layouts, so their own pages
 * never show the mistakes: this reads the styles instead.
 */
const SRC = resolve(__dirname, '../src');
const files = (dir: string, ext: string): string[] => readdirSync(dir, { withFileTypes: true }).flatMap(d => d.isDirectory() ? files(join(dir, d.name), ext) : d.name.endsWith(ext) ? [join(dir, d.name)] : []);

/** The classes each CSS module gives a <fieldset> that has a <legend>, in the source of one component. */
function fieldsetClasses(text: string): { name: string; cls: string }[] {
  const out: { name: string; cls: string }[] = [];
  for (const m of text.matchAll(/<fieldset\b/g)) {
    const after = text.slice(m.index), end = after.indexOf('</fieldset>'), own = end < 0 ? after : after.slice(0, end);
    if (!own.includes('<legend')) continue;
    const className = own.slice(0, own.indexOf('<legend')).match(/className=(?:\{`([^`]*)`\}|\{([^}]*)\})/);
    for (const [, name, cls] of (className?.[1] ?? className?.[2] ?? '').matchAll(/(\w+)\.(\w+)/g)) out.push({ name, cls });
  }
  return out;
}
/** The rules of a stylesheet that lay out one of the classes as a grid. */
function grids(css: string, classes: ReadonlySet<string>): string[] {
  const out: string[] = [];
  for (const [, selectors, body] of css.replace(/\/\*[\s\S]*?\*\//g, '').matchAll(/([^{}]+)\{([^{}]*)\}/g)) {
    if (!/(?:^|[;\s])display:\s*(?:inline-)?grid\b/.test(body)) continue;
    for (const selector of selectors.split(',').map(s => s.trim()))
      if ([...classes].some(c => new RegExp(`\\.${c}(?![\\w-])[^\\s>+~]*$`).test(selector)) || /(^|[\s>+~])fieldset(?![\w-])[^\s>+~]*$/.test(selector)) out.push(selector);
  }
  return out;
}

const used = new Map<string, Set<string>>();
for (const file of files(SRC, '.tsx')) {
  const text = readFileSync(file, 'utf8');
  const sheets = new Map([...text.matchAll(/import (\w+) from '([^']+\.module\.css)'/g)].map(m => [m[1], resolve(m[2].startsWith('@/') ? join(SRC, m[2].slice(2)) : join(dirname(file), m[2]))]));
  for (const { name, cls } of fieldsetClasses(text)) {
    const sheet = sheets.get(name);
    if (sheet) used.set(sheet, (used.get(sheet) ?? new Set()).add(cls));
  }
}

describe('有標題的 fieldset 不用 grid 排版（WebKit 在頁面變窄之後，標題留著舊的寬度）', () => {
  test('讀得到：一個或多個類別、行內字串、媒體查詢裡的規則都找得出來；別的元素與別的排版不算', () => {
    expect(fieldsetClasses('<fieldset className={a.one}><legend>x</legend></fieldset><fieldset className={`${a.two} ${b.three}`} disabled><legend/></fieldset>')).toEqual([{ name: 'a', cls: 'one' }, { name: 'a', cls: 'two' }, { name: 'b', cls: 'three' }]);
    expect(fieldsetClasses('<fieldset className={a.gate}><div className={a.x}/></fieldset>')).toEqual([]);
    const of = (css: string) => grids(css, new Set(['term']));
    expect(of('.term { gap: 8px; display: grid }')).toEqual(['.term']);
    expect(of('@media (x) { .a, .b .term[data-ok] { display: inline-grid; } }')).toEqual(['.b .term[data-ok]']);
    expect(of('.question fieldset { display: grid }')).toEqual(['.question fieldset']);
    expect(of('.term { display: flex } .terms { display: grid } .term .row { display: grid } .term { grid-area: x }')).toEqual([]);
  });

  test('每一份樣式：給有標題的 fieldset 的類別都不是 grid', () => {
    expect([...used.values()].reduce((n, s) => n + s.size, 0), '找得到各元件的 fieldset').toBeGreaterThanOrEqual(12);
    expect(files(SRC, '.css').flatMap(f => grids(readFileSync(f, 'utf8'), used.get(f) ?? new Set()).map(s => `${relative(SRC, f)} ${s}`))).toEqual([]);
  });

  test('全站的標題和它的文字一樣寬（WebKit 的 flex 會把標題撐滿整行，蓋掉旁邊的框線）', () => {
    const css = readFileSync(join(SRC, 'app/globals.css'), 'utf8').replace(/\/\*[\s\S]*?\*\//g, '');
    expect([...css.matchAll(/(?:^|})\s*legend\s*\{([^}]*)\}/g)].map(m => m[1].trim())).toEqual(['width:fit-content']);
  });
});
