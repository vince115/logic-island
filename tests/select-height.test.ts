import { readdirSync, readFileSync } from 'node:fs';
import { dirname, join, relative, resolve } from 'node:path';
import { describe, expect, test } from 'vitest';

/*
 * FIX-SELECT (2026-12-12): a menu's height is never left to min-height. Once a <select> has a border or a background of
 * its own, WebKit replaces its min-height with the height of its text (18 px in Playwright's WebKit) and goes by
 * `height` alone, so a menu meant to be 44 px was 35 px (globals.css sets every select to 35 px) or 23–27 px (where a
 * component had set `height: auto`). Chromium and Firefox apply min-height, so their own pages never show the mistake:
 * this reads the styles instead. Every rule or inline style that gives a <select> a min-height also gives it that height.
 */
const SRC = resolve(__dirname, '../src');
const files = (dir: string, ext: string): string[] => readdirSync(dir, { withFileTypes: true }).flatMap(d => d.isDirectory() ? files(join(dir, d.name), ext) : d.name.endsWith(ext) ? [join(dir, d.name)] : []);

/** The classes each CSS module gives a <select>, from the components that write one, and the inline styles of those that have one. */
const selectClasses = new Map<string, Set<string>>();
const inline: { where: string; min?: string; height?: string }[] = [];
for (const file of files(SRC, '.tsx')) {
  const text = readFileSync(file, 'utf8');
  const sheets = new Map([...text.matchAll(/import (\w+) from '([^']+\.module\.css)'/g)].map(m => [m[1], resolve(m[2].startsWith('@/') ? join(SRC, m[2].slice(2)) : join(dirname(file), m[2]))]));
  for (const [, attributes] of text.matchAll(/<select\b((?:(?!<option|<\/select)[\s\S])*)/g)) {
    const style = attributes.match(/style=\{\{([^}]*)\}/)?.[1];
    if (style) inline.push({ where: relative(SRC, file), min: style.match(/\bminHeight:\s*([^,]+)/)?.[1].trim(), height: style.match(/\bheight:\s*([^,]+)/)?.[1].trim() });
    for (const [, name, cls] of (attributes.match(/className=\{([^}]*)\}/)?.[1] ?? '').matchAll(/(\w+)\.(\w+)/g)) {
      const sheet = sheets.get(name);
      if (sheet) selectClasses.set(sheet, (selectClasses.get(sheet) ?? new Set()).add(cls));
    }
  }
}

/** Splits at the characters of `at` that are outside parentheses. */
function split(text: string, at: RegExp): string[] {
  const out = ['']; let depth = 0;
  for (const c of text) {
    if (c === '(') depth++; else if (c === ')') depth--;
    if (!depth && at.test(c)) out.push(''); else out[out.length - 1] += c;
  }
  return out.map(x => x.trim()).filter(Boolean);
}
/** Whether a selector's subject (its last compound) is a <select>. */
function isSelect(selector: string, classes: ReadonlySet<string>): boolean {
  const subject = split(selector, /[\s>+~]/).at(-1) ?? '';
  return /(^|[(,\s])select(?![\w-])/.test(subject) || [...classes].some(c => new RegExp(`\\.${c}(?![\\w-])`).test(subject));
}

interface Sizes { where: string; min?: string; height?: string }
/** Each selector whose subject is a <select>, in one stylesheet, with the min-height and the height it is given (the last one written). */
function selectSizes(css: string, classes: ReadonlySet<string>, where: string): Sizes[] {
  const found = new Map<string, Sizes>();
  for (const [, selectors, body] of css.replace(/\/\*[\s\S]*?\*\//g, '').matchAll(/([^{}]+)\{([^{}]*)\}/g))
    for (const selector of split(selectors, /,/).filter(s => isSelect(s, classes))) {
      const own = found.get(selector) ?? { where: `${where} ${selector}` };
      own.min = body.match(/(?:^|[;\s])min-height:\s*([^;]+)/)?.[1].trim() ?? own.min;
      own.height = body.match(/(?:^|[;\s])height:\s*([^;]+)/)?.[1].trim() ?? own.height;
      found.set(selector, own);
    }
  return [...found.values()];
}

const all = files(SRC, '.css').flatMap(f => selectSizes(readFileSync(f, 'utf8'), selectClasses.get(f) ?? new Set(), relative(SRC, f)));

describe('選單的高度不只靠 min-height（WebKit 會忽略有框線的選單的 min-height）', () => {
  test('讀得到：沒有寫 height、寫 height: auto 的都找得出來；同一個選擇器後面寫的算數', () => {
    const sizes = (css: string) => selectSizes(css, new Set(['menu']), 'x.css').map(s => [s.min, s.height]);
    expect(sizes('.menu { min-height: 44px; border: 1px solid }')).toEqual([['44px', undefined]]);
    expect(sizes('.a select, .b { min-height: 44px } .a select { height: auto }')).toEqual([['44px', 'auto']]);
    expect(sizes('.a select { min-height: 44px; height: auto } .a select { height: 44px }')).toEqual([['44px', '44px']]);
    expect(sizes('@media (x) { .menu:hover { height: 44px; min-height: 44px } } .menubar { min-height: 9px }')).toEqual([['44px', '44px']]);
    expect(sizes('.f :is(input, select) { line-height: 2; max-height: 9px }')).toEqual([[undefined, undefined]]);
  });

  test('每一條給選單 min-height 的樣式，都寫了同樣的 height', () => {
    const rules = all.filter(s => s.min);
    expect(rules.length, '找得到各元件的選單樣式').toBeGreaterThanOrEqual(8);
    expect(rules.filter(s => s.height !== s.min).map(s => `${s.where}：min-height ${s.min}，height ${s.height ?? '沒有寫'}`)).toEqual([]);
  });

  test('選單的行內樣式有 minHeight 的，也寫了同樣的 height', () => {
    const styles = inline.filter(s => s.min);
    expect(styles.length, '找得到有行內樣式的選單').toBeGreaterThanOrEqual(1);
    expect(styles.filter(s => s.height !== s.min).map(s => `${s.where}：minHeight ${s.min}，height ${s.height ?? '沒有寫'}`)).toEqual([]);
  });
});
