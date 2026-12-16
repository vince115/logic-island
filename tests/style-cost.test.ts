import { readdirSync, readFileSync } from 'node:fs';
import { join, relative, resolve } from 'node:path';
import { expect, test } from 'vitest';

/*
 * REDUCED-MOTION (2026-12-16): no selector looks for something with :has() and then styles every element below it. The
 * browser works out the styles of all of them again whenever anything in the page changes. With `html:has(.reading-page) *`
 * the first check of FE15 took ten times as long over its styles (0.28 s instead of 0.02 s; Chromium), and Playwright's
 * copy of the page, made at every look of an `expect`, kept the page so busy that the answer came after 12 to 20 s.
 * To style everything on some pages, put a class on their own element: `.reading-page *`.
 */
const SRC = resolve(__dirname, '../src');
const styles = (dir: string): string[] => readdirSync(dir, { withFileTypes: true }).flatMap(d => d.isDirectory() ? styles(join(dir, d.name)) : d.name.endsWith('.css') ? [join(dir, d.name)] : []);
/** The selectors that have a :has() and, after it, a part that is every element (`*`, `*::before`). */
const everythingBelow = (css: string): string[] => [...css.replace(/\/\*[\s\S]*?\*\//g, '').matchAll(/([^{};]+)\{/g)]
  .map(([, selector]) => selector.trim()).filter(s => /:has\([^{}]*\)[^,{}]*[\s>+~]\*(?![\w-])/.test(s));

test('finds the selector that kept FE15 busy, and not the ones that style an element by what it holds', () => {
  expect(everythingBelow('@media(x){html:has(.a),html:has(.a) *::before{top:0}}')).toEqual(['html:has(.a),html:has(.a) *::before']);
  expect(everythingBelow('body:has(.a)>*{top:0}')).toHaveLength(1);
  expect(everythingBelow('.a *{top:0}.row:has(> input) label{top:0}.a:has(:checked){top:0}html:has(.a),.b *{top:0}/* x:has(a) * {} */')).toEqual([]);
});
test('no stylesheet styles everything below an element with :has()', () => {
  expect(styles(SRC).flatMap(file => everythingBelow(readFileSync(file, 'utf8')).map(s => `${relative(SRC, file)}: ${s}`))).toEqual([]);
});
