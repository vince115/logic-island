import { readFileSync, realpathSync } from 'node:fs';
import { createRequire } from 'node:module';
import { dirname, join } from 'node:path';
import { describe, expect, it } from 'vitest';
import { HARNESS_SOURCE } from '@/lib/webcode/harness';
import { checkWebExercise, editableFiles, fileKinds, isWebCheck, judge, mergeFiles, moduleNames, treeLines, webContentProblems, withTypeScript,
  TS_UNAVAILABLE, TS_UNAVAILABLE_MESSAGE, WEB_LIMITS, WEB_SANDBOX, type TsCompiler, type TsModuleCompiler, type WebBuild, type WebExercise, type WebFiles, type WebStep } from '@/lib/webcode/lesson';
import { LOOP_GUARD } from '@/lib/webcode/loop-guard';
import { moduleEntries } from '@/lib/webcode/module-entries';
import { HARNESS_ANCHOR, HARNESS_MODULES, moduleFrame, moduleSupport, moduleTypesResult, usesReact } from '@/lib/webcode/modules-frame';
import { HARNESS_TESTS, testsResult, testsSummary } from '@/lib/webcode/tests-frame';
import type { WebExample, WebRun, WebTestReport, WebTestSupport } from '@/lib/webcode/lesson';
import { REACT_FILES, reactRuntime } from '@/lib/webcode/react-runtime';
import { webContent } from './support/webcode-fixture';
import { plainDocument as webDocument } from './support/webcode-plain';

/*
 * WEB-0: what the web-code module does without a browser: the document it builds for the frame, the files of an
 * exercise, the words of a failed check, and the shape checks on lesson content. What a browser does with the document
 * is tests/webcode-runner.test.ts.
 */
describe('webDocument', () => {
  it('wraps a fragment in a standards-mode document: harness first in the head, style sheet after it, script last in the body', () => {
    const doc = webDocument({ html: '<p>x</p>', css: 'p { color: red }', js: 'go()' }, 'abc');
    expect(doc.startsWith('<!DOCTYPE html>\n<html lang="zh-Hant">\n<head><meta data-li-harness http-equiv="Content-Security-Policy"')).toBe(true);
    expect(doc.indexOf('<script data-li-harness>')).toBeLessThan(doc.indexOf('<style data-file="style.css">'));
    expect(doc.indexOf('<style data-file="style.css">')).toBeLessThan(doc.indexOf('</head>'));
    expect(doc).toMatch(/<p>x<\/p>\n<script data-file="script\.js">\ngo\(\)\n<\/script><\/body>\n<\/html>$/);
    expect(doc).toContain("var NONCE = 'abc', LIVE = false;");
    expect(webDocument({ html: '<p>x</p>' }, 'abc', true)).toContain("var NONCE = 'abc', LIVE = true;");
    // No file, no element: a page without CSS or JavaScript gets neither.
    expect(webDocument({ html: '<p>x</p>' }, 'abc')).not.toMatch(/data-file/);
  });
  it('allows no network: inline styles, its own scripts and data: images only; the frame may run scripts and submit forms, nothing more', () => {
    const doc = webDocument({ html: '<p>x</p>' }, 'n');
    expect(doc).toContain(`content="default-src 'none'; style-src 'unsafe-inline'; script-src [its scripts]; img-src data:; media-src data:; font-src data:; form-action 'none'; base-uri 'none'"`);
    expect(WEB_SANDBOX).toBe('allow-scripts allow-forms');
  });
  it('keeps a whole document as written and puts the harness at the start of its head', () => {
    const html = '<!DOCTYPE html>\n<html lang="en">\n<head>\n<title>T</title>\n</head>\n<body>\n<p>x</p>\n</body>\n</html>';
    const doc = webDocument({ html, css: 'p{}', js: 'go()' }, 'n');
    expect(doc.startsWith('<!DOCTYPE html>\n<html lang="en">\n<head><meta data-li-harness')).toBe(true);
    expect(doc).toMatch(/<\/style>\n<title>T<\/title>/);
    expect(doc).toMatch(/<p>x<\/p>\n<script data-file="script\.js">\ngo\(\)\n<\/script>\n<\/body>\n<\/html>$/);
    // No doctype is added to a document that has none (the lesson may be about exactly that).
    expect(webDocument({ html: '<html><body><p>x</p></body></html>' }, 'n').startsWith('<html><head><meta data-li-harness')).toBe(true);
    expect(webDocument({ html: '<body><p>x</p></body>' }, 'n').startsWith('<head><meta data-li-harness')).toBe(true);
    expect(webDocument({ html: '<!doctype html><p>x</p>' }, 'n').startsWith('<!doctype html><head><meta data-li-harness')).toBe(true);
  });
  it('lets nothing but plain markup stand before the policy (P1-44): it holds for what comes after it only', () => {
    const before = (html: string) => { const doc = webDocument({ html: `${html}<script>go()</script></body></html>` }, 'n'); return doc.slice(0, doc.indexOf('<meta data-li-harness')); };
    // A page as one writes it: right behind its <head>, whatever plain markup comes first.
    for (const html of ['<!DOCTYPE html><html><head>', '<!-- a -->\n<!doctype html>\r\n<!-- <p> -->\n<html lang="zh-Hant" class=a>\n\t<head data-a=\'b\'>', '<html>\n<head>'])
      expect(before(html), html).toBe(html);
    // Without a <head> there it opens one.
    for (const html of ['<!DOCTYPE html>\n<html>\n', '<!DOCTYPE html PUBLIC "-//W3C//DTD XHTML 1.0 Strict//EN" "http://www.w3.org/TR/xhtml1/DTD/xhtml1-strict.dtd">'])
      expect(before(`${html}<body>`), html).toBe(`${html}<head>`);
    // Anything else stays behind it: what runs or loads, what ends the head, and what only looks like a comment or a tag.
    const rest: [plain: string, then: string][] = [['<!DOCTYPE html><html>', '<script>early()</script><head>'], ['', '<img src="a"><!DOCTYPE html><html><head>'], ['<!DOCTYPE html>', '</p><html><head>'],
      ['<!DOCTYPE html><html><!-- <head> -->', '<script>early()</script><head>'], ['<!DOCTYPE html>', '<!--><script>early()</script>--><html><head>'], ['<!DOCTYPE html>', '<!-- a --!><script>early()</script>--><html><head>'],
      ['<!DOCTYPE html>', '<?a ><html><head>'], ['<!DOCTYPE html>', ' <html><head>'], ['<!DOCTYPE html><html>', '﻿<head>'], ['<!DOCTYPE html>', '\u000b<html><head>'], ['<!DOCTYPE html>', '<html a><head>'],
      ['<!DOCTYPE html><html>', '<head a="b>c">'], ['<!DOCTYPE html>', '<html a="<head>"><head>'], ['<!DOCTYPE html "a>', 'b"><html><head>'], ['<!DOCTYPE html><html>', '<html><head>']];
    for (const [plain, then] of rest) expect(before(plain + then), plain + then).toBe(`${plain}<head>`);
  });
  it('puts the style sheet and the script where the page links style.css and script.js', () => {
    const page = (script: string) => `<!DOCTYPE html><html><head><link rel="stylesheet" href="style.css"><title>T</title></head><body>${script}<p>x</p></body></html>`;
    const doc = webDocument({ html: page('<script src="./script.js"></script>'), css: 'p{}', js: 'go()' }, 'n');
    expect(doc).toContain('<head><meta data-li-harness');
    expect(doc).toMatch(/<\/script><style data-file="style\.css">\np\{\}\n<\/style><title>T<\/title>/);
    expect(doc).toMatch(/<body><script data-file="script\.js">\ngo\(\)\n<\/script><p>x<\/p><\/body>/);
    expect(doc.match(/data-file="style\.css"/g)).toHaveLength(1);
    expect(doc.match(/data-file="script\.js"/g)).toHaveLength(1);
  });
  it('runs a deferred script after the document (W1): defer moves it to the end of the body, a module stays a module in place', () => {
    const page = (script: string) => `<!DOCTYPE html><html><head><title>T</title>${script}</head><body><p>x</p></body></html>`;
    const deferred = webDocument({ html: page('<script src="script.js" defer></script>'), js: 'go()' }, 'n');
    expect(deferred).toMatch(/<title>T<\/title><\/head><body><p>x<\/p><script data-file="script\.js">\ngo\(\)\n<\/script>\n<\/body>/);
    const asModule = webDocument({ html: page('<script type="module" src="script.js"></script>'), js: 'go()' }, 'n');
    expect(asModule).toMatch(/<title>T<\/title><script type="module" data-file="script\.js">\ngo\(\)\n<\/script><\/head>/);
    const plain = webDocument({ html: page('<script src="script.js"></script>'), js: 'go()' }, 'n');
    expect(plain).toMatch(/<title>T<\/title><script data-file="script\.js">\ngo\(\)\n<\/script><\/head>/);
  });
  it('adds no line of its own before the page, and tells the harness where script.js starts', () => {
    // The harness is one line: a whole document keeps its line numbers, a fragment starts on line 5 of the wrapper.
    const fragment = webDocument({ html: '<p>a</p>\n<p>b</p>', css: 'p{}\na{}', js: 'one();\ntwo();' }, 'n');
    const lines = fragment.split('\n');
    expect(lines[0]).toBe('<!DOCTYPE html>');
    expect(lines.indexOf('<p>a</p>')).toBe(7);
    const at = lines.indexOf('one();') + 1;
    expect(fragment).toContain(`var SCRIPT_AT = ${at}, SCRIPT_LINES = 2;`);
    expect(webDocument({ html: '<p>a</p>' }, 'n')).toContain('var SCRIPT_AT = 0, SCRIPT_LINES = 1;');
    const whole = webDocument({ html: '<!DOCTYPE html>\n<html>\n<head>\n<title>T</title>\n</head>\n<body>\n<p>x</p>\n</body>\n</html>' }, 'n');
    expect(whole.split('\n').indexOf('<p>x</p>')).toBe(6);
  });
  it('keeps the learner\'s text out of the markup around it: closing tags are escaped, `$` patterns are not expanded, the nonce is plain', () => {
    const doc = webDocument({ html: '<link rel="stylesheet" href="style.css"><script src="script.js"></script>', css: "a::after { content: '$&</style>' }", js: "const s = '$1 </script> $&';" }, 'a"b<c>');
    expect(doc).toContain("content: '$&<\\/style>'");
    expect(doc).toContain("const s = '$1 <\\/script> $&';");
    expect(doc).toContain("var NONCE = 'abc', LIVE = false;");
  });
  it('guards the loops of the script file and of inline scripts', () => {
    const doc = webDocument({ html: '<script>while (a) {}</script>', js: 'for (;;) {}' }, 'n');
    expect(doc).toContain(`<script>while (${LOOP_GUARD}()&&(a)) {}</script>`);
    expect(doc).toContain(`for (;${LOOP_GUARD}();) {}`);
  });
});

describe('files, outline and messages', () => {
  it('merges an exercise\'s fixed files with the edited ones and lists the files a page has', () => {
    expect(mergeFiles({ html: '<p>x</p>', css: 'a{}' }, { css: 'b{}' })).toEqual({ html: '<p>x</p>', css: 'b{}' });
    expect(mergeFiles(undefined, { js: 'x' })).toEqual({ html: '', js: 'x' });
    expect(fileKinds({ js: '', html: '' })).toEqual(['html', 'js']);
  });
  it('writes the outline as indented text with ids, classes, attributes and text', () => {
    expect(treeLines([{ d: 0, t: 'html', i: '', c: [], a: [['lang', 'zh-Hant']], x: '' }, { d: 1, t: 'body', i: '', c: [], a: [], x: '' },
      { d: 2, t: 'input', i: 'q', c: ['big', 'wide'], a: [['required', ''], ['name', 'q']], x: '' }, { d: 2, t: 'p', i: '', c: [], a: [], x: '你好' }]))
      .toEqual(['html [lang="zh-Hant"]', '  body', '    input#q.big.wide [required name="q"]', '    p  "你好"']);
  });
  it('gives one result per check, in order, and explains the checks after an action that could not be done', () => {
    const steps: WebStep[] = [{ check: 'count', selector: 'li', count: 2, label: 'two items' }, { do: 'submit', selector: 'form' }, { check: 'submitted', count: 1, label: 'sent' }, { check: 'count', selector: 'li', count: 3, label: 'three' }];
    expect(steps.filter(isWebCheck)).toHaveLength(3);
    expect(judge(steps, [{ ok: true, actual: '2' }, { ok: false, missing: true }, { ok: false, actual: '0' }, { ok: true, actual: '3' }])).toEqual([
      { label: 'two items', ok: true, message: '' }, { label: 'sent', ok: false, message: '無法送出 `form`：頁面上找不到這個元素。' }, { label: 'three', ok: true, message: '' }]);
    expect(judge(steps, [{ ok: true }, { ok: true }, { ok: false, actual: '0' }])).toEqual([
      { label: 'two items', ok: true, message: '' }, { label: 'sent', ok: false, message: '表單目前送出了 0 次。' }, { label: 'three', ok: false, message: '這個檢查無法執行。' }]);
    const say = (step: WebStep, raw: object) => judge([step], [{ ok: false, ...raw }])[0].message;
    expect(say({ check: 'attr', selector: 'img', name: 'alt', match: 'absent', label: 'x' }, { actual: 'a' })).toBe('`img` 仍然有 alt 屬性。');
    expect(say({ check: 'style', selector: 'a', property: 'content', value: '"x"', pseudo: '::after', label: 'x' }, { actual: 'none' })).toBe('`a`::after 的 content 計算後是 none。');
    expect(say({ check: 'value', selector: '#n', value: 'a', label: 'x' }, { actual: '' })).toBe('`#n` 目前的值是「」。');
    expect(say({ check: 'focus', selector: '#n', label: 'x' }, { actual: '' })).toBe('目前沒有元素取得焦點。');
    expect(say({ check: 'console', lines: ['a'], label: 'x' }, { actual: 'b\nc' })).toBe('主控台目前的輸出：「b」、「c」。');
    expect(say({ check: 'console', lines: ['a'], label: 'x' }, { actual: '' })).toBe('主控台目前沒有任何輸出。');
    expect(say({ check: 'submitted', data: { a: '1' }, label: 'x' }, { actual: '{"a":"2"}' })).toBe('最後一次送出的資料是 {"a":"2"}。');
    expect(say({ check: 'navigated', href: '/a', label: 'x' }, { actual: '' })).toBe('還沒有點擊任何連結。');
    expect(say({ check: 'doctype', label: 'x' }, { actual: '' })).toBe('頁面沒有 <!DOCTYPE html>。');
  });
});

describe('webContentProblems', () => {
  it('accepts the fixture', () => { expect(webContentProblems(webContent())).toEqual([]); });
  it('requires every example to be a page with a description and at least one stated check', () => {
    const c = webContent();
    c.examples[0].files.html = ' '; c.examples[1].description = ''; c.examples[2].observe = [{ do: 'click', selector: '#add' }]; c.examples[1].height = 20;
    c.examples[0].viewport = { width: 100, height: 400 };
    expect(webContentProblems(c)).toEqual(['example structure needs HTML', 'example structure has a viewport outside 240–1600 × 200–1200', 'example styled needs a description',
      `example styled has a height outside ${WEB_LIMITS.minHeight}–${WEB_LIMITS.maxHeight}`, 'example counter needs at least one check']);
  });
  it('requires an exercise to have files to edit, a solution and mistakes for exactly those files, and no overlap with the fixed ones', () => {
    const c = webContent();
    const [heading, badge, greet] = c.exercises;
    heading.solution = { html: heading.solution.html!, css: 'p{}' };
    heading.mistakes[0].files = { css: 'x' };
    heading.mistakes[1].why = '';
    badge.fixed = { ...badge.fixed, css: 'x' };
    badge.mistakes = [];
    greet.starter = {}; greet.explanation = '';
    greet.variants![0].fixed = { js: 'x' };
    const problems = webContentProblems(c);
    expect(problems).toContain('exercise heading: the solution has the files the learner edits (html), no others');
    expect(problems).toContain('exercise heading: mistake 1 has the files the learner edits (html), no others');
    expect(problems).toContain('exercise heading: mistake 2 needs its explanation');
    expect(problems).toContain('exercise badge: a file is either fixed or edited, not both');
    expect(problems).toContain('exercise badge needs at least one typical mistake');
    expect(problems).toContain('exercise greet needs a file to edit');
    expect(problems).toContain('exercise greet needs an explanation');
  });
  it('requires well-formed steps: known checks and actions, labels, selectors, bounded waits and sizes', () => {
    const c = webContent();
    c.exercises[0].steps = [
      { check: 'count', selector: 'h1', count: 1, label: '' }, { check: 'count', selector: ' ', count: -1, label: 'x' }, { check: 'box', selector: 'h1', measure: 'width', value: NaN, label: 'x' },
      { check: 'style', selector: 'h1', property: 'color', value: ['red', ' '], label: 'x' }, { check: 'attr', selector: 'h1', name: ' ', label: 'x' },
      { do: 'wait', ms: 50_000 }, { do: 'click', selector: '' }, { check: 'nope', label: 'x' } as unknown as WebStep, { do: 'hover', selector: 'a' } as unknown as WebStep,
    ];
    c.exercises[1].steps = Array.from({ length: 7 }, () => ({ do: 'wait' as const, ms: 10_000 })).concat([{ check: 'count', selector: 'p', count: 1, label: 'x' }] as never);
    c.exercises[2].fixed = { html: 'x'.repeat(WEB_LIMITS.file + 1) };
    expect(webContentProblems(c)).toEqual([
      'exercise heading: step 1 needs a label', 'exercise heading: step 2 needs a selector', 'exercise heading: step 2 needs a count of 0 or more', 'exercise heading: step 3 needs a number',
      'exercise heading: step 4 needs a property and a value', 'exercise heading: step 5 needs an attribute name', `exercise heading: step 6 waits 1–${WEB_LIMITS.waitStep} ms`, 'exercise heading: step 7 needs a selector',
      'exercise heading: step 8 is an unknown check nope', 'exercise heading: step 9 is an unknown action hover',
      `exercise badge waits more than ${WEB_LIMITS.waitTotal} ms in all`, `exercise greet: html is longer than ${WEB_LIMITS.file} characters`,
    ]);
  });
  it('accepts a script.ts with questions to the compiler, and names the malformed ones (FE-0: W11)', () => {
    const c = webContent();
    const ts = 'const n: number = 1;\nconsole.log(n);';
    c.examples[0] = { ...c.examples[0], files: { html: '<p>x</p>', ts }, observe: [{ check: 'types', clean: true, label: 'clean' }, { check: 'types', error: 2322, line: 1, label: 'an error on a line' },
      { check: 'types', accepts: 'const m: number = n;', label: 'accepts' }, { check: 'types', rejects: "const m: string = n;", code: 2322, label: 'rejects' }, { check: 'console', lines: ['1'], label: 'it runs' }] };
    expect(webContentProblems(c)).toEqual([]);
    expect(fileKinds(c.examples[0].files)).toEqual(['html', 'ts']);
    expect(mergeFiles({ html: '<p>x</p>' }, { ts })).toEqual({ html: '<p>x</p>', ts });
    // One question per check; a code is a TS number; a line goes with an error, a code with rejects.
    c.examples[0].observe = [{ check: 'types', label: 'nothing asked' }, { check: 'types', clean: true, accepts: 'n;', label: 'two things' }, { check: 'types', accepts: ' ', label: 'no code' },
      { check: 'types', error: 12, label: 'not a code' }, { check: 'types', clean: true, line: 3, label: 'a line without an error' }, { check: 'types', accepts: 'n;', code: 2322, label: 'a code without rejects' }];
    expect(webContentProblems(c)).toEqual([
      'example structure: step 1 asks one thing of the compiler: clean, error, accepts or rejects', 'example structure: step 2 asks one thing of the compiler: clean, error, accepts or rejects',
      'example structure: step 3 needs the code to try', 'example structure: step 4 names a TS code (a number like 2322)', 'example structure: step 5 gives a line only with an error, from 1',
      'example structure: step 6 gives a code only with rejects',
    ]);
    // A page's script is script.js or script.ts; the compiler is only asked about a page that has a script.ts.
    const both = webContent();
    both.examples[0] = { ...both.examples[0], files: { html: '<p>x</p>', js: 'x', ts } };
    expect(webContentProblems(both)).toEqual(['example structure has both script.js and script.ts']);
    const none = webContent();
    none.examples[0] = { ...none.examples[0], observe: [{ check: 'types', clean: true, label: 'clean' }] };
    none.exercises[0] = { ...none.exercises[0], steps: [...none.exercises[0].steps, { check: 'types', clean: true, label: 'clean' }] };
    expect(webContentProblems(none)).toEqual(['example structure asks the compiler about a page without script.ts', 'exercise heading asks the compiler about a page without script.ts']);
    const mixed = webContent();
    mixed.exercises[0] = { ...mixed.exercises[0], fixed: { ...mixed.exercises[0].fixed, js: 'x' }, starter: { ts }, solution: { ts: ts + '\n' }, mistakes: [{ files: { ts: 'x' }, why: 'x' }] };
    expect(webContentProblems(mixed)).toContain('exercise heading has both script.js and script.ts');
  });
  it('accepts resize steps and preview widths within bounds, and names the ones outside them (RWD-0)', () => {
    const c = webContent();
    const check: WebStep = { check: 'count', selector: 'h1', count: 1, label: 'x' };
    c.examples[0].widths = [360, 768, 1024];
    c.exercises[0].widths = [360];
    c.exercises[0].steps = [check, { do: 'resize', width: 240 }, check, { do: 'resize', width: 1600, height: 1200 }, check];
    expect(webContentProblems(c)).toEqual([]);
    c.examples[0].widths = [];
    c.examples[1].widths = [200, 360];
    c.exercises[0].widths = [320, 360, 480, 768, 1024, 1280];
    c.exercises[1].widths = [360.5];
    c.exercises[0].steps = [{ do: 'resize', width: 239 }, { do: 'resize', width: 1601 }, { do: 'resize', width: 800.5 }, { do: 'resize', width: 800, height: 199 }, { do: 'resize', width: 800, height: 1201 }, check];
    const [first, second] = c.examples.map(e => e.id);
    expect(webContentProblems(c)).toEqual([
      `example ${first} offers 1–5 preview widths of 240–1600`, `example ${second} offers 1–5 preview widths of 240–1600`,
      ...[1, 2, 3, 4, 5].map(n => `exercise heading: step ${n} resizes to a width of 240–1600 (and a height of 200–1200)`),
      'exercise heading offers 1–5 preview widths of 240–1600', 'exercise badge offers 1–5 preview widths of 240–1600',
    ]);
  });
  it('does not believe a check made after a resize that did not happen, until a later resize succeeds (RWD-0)', () => {
    const steps: WebStep[] = [{ do: 'resize', width: 1024, height: 700 }, { check: 'count', selector: 'h1', count: 1, label: 'wide' }, { do: 'resize', width: 360 }, { check: 'count', selector: 'h1', count: 1, label: 'narrow' }];
    expect(judge(steps, [{ ok: true }, { ok: true, actual: '1' }, { ok: true }, { ok: true, actual: '1' }]).map(r => r.ok)).toEqual([true, true]);
    // The first resize failed: the check after it would have measured the page at the old width.
    expect(judge(steps, [{ ok: false }, { ok: true, actual: '1' }, { ok: true }, { ok: false, actual: '2' }])).toEqual([
      { label: 'wide', ok: false, message: '無法把頁面的寬度改成 1024px、高度 700px：這個操作無法執行。' }, { label: 'narrow', ok: false, message: '目前有 2 個 `h1`。' }]);
    expect(judge(steps, [{ ok: true }, { ok: true, actual: '1' }, { ok: false }, { ok: true, actual: '1' }]).map(r => [r.ok, r.message])).toEqual([
      [true, ''], [false, '無法把頁面的寬度改成 360px：這個操作無法執行。']]);
  });
});

describe('pages with modules (FE-2: W12)', () => {
  const modules = { 'cart.ts': 'export const n = 1;', 'main.ts': "import { n } from './cart';\nwhile (n) { break; }\nconsole.log('</script>', n);" };
  const outputs = {
    'cart.ts': { js: '"use strict";\nexports.n = 1;\n', lines: [0, 1, 0] },
    'main.ts': { js: '"use strict";\nconst cart_1 = require("./cart");\nwhile (cart_1.n) { break; }\nconsole.log(\'</script>\', cart_1.n);\n', lines: [0, 1, 2, 3, 0] },
  };
  const build: WebBuild = { modules: outputs, frame: moduleFrame(modules, outputs) };
  it('a page without modules is the same document as before: no module part in the harness, no registry; the part has its one place in the harness', () => {
    for (const doc of [webDocument({ html: '<p>x</p>', js: 'go()' }, 'n'), webDocument({ html: '<script type="module" src="main.ts"></script>' }, 'n', true)]) {
      expect(doc).not.toMatch(/__liModule|__liBoot/);
      expect(doc).toContain('}); window.addEventListener(\'error\'');
    }
    expect(HARNESS_SOURCE.split(HARNESS_ANCHOR)).toHaveLength(2);
    expect(HARNESS_MODULES).not.toMatch(/\n|`|\$\{|<\/script/);
    // The module part goes just before the harness's own error listener, whose place it takes on a module page.
    expect(webDocument({ html: '<p>x</p>', modules }, 'n', false, {}, build)).toContain(`${HARNESS_MODULES} ${HARNESS_ANCHOR}`);
  });
  it('boots the entry where the page loads it and registers each module, compiled and guarded, at the end of the body; the page keeps its lines', () => {
    const html = '<p id="a">a</p>\n<script type="module" src="./main.ts"></script>\n<p id="b">b</p>';
    const doc = webDocument({ html, modules }, 'n', false, {}, build);
    expect(doc).toContain('<p id="a">a</p>\n<script type="module" data-file="main.ts">__liBoot("main.ts");</script>\n<p id="b">b</p>');
    expect(doc).toContain('__liModule("cart.ts", function (require, module, exports) {\n"use strict";\nexports.n = 1;\n\n});');
    // The compiled code runs, with its loops guarded and its closing tags escaped; nothing of React without a runtime.
    expect(doc).toContain(`while (${LOOP_GUARD}()&&(cart_1.n)) { break; }\nconsole.log('<\\/script>', cart_1.n);`);
    expect(doc).not.toMatch(/data-module="react/);
    expect(doc.indexOf('data-module="cart.ts"')).toBeGreaterThan(doc.indexOf('<p id="b">'));
    expect(doc.split('\n').indexOf('<p id="a">a</p>')).toBe(4);
    // Each module first says where it is: its name, its line map and an Error made on the line its code starts after.
    const lines = doc.split('\n'), at = (name: string) => lines.findIndex(l => l.includes(`__liModuleAt(${JSON.stringify(name)}, `));
    expect(lines[at('main.ts')]).toMatch(/<script data-li-harness>__liModuleAt\("main\.ts", \[0,1,2,3,0\], new Error\(\)\);<\/script><script data-li-harness data-module="main\.ts">__liModule\("main\.ts", function \(require, module, exports\) \{$/);
    expect(lines[at('main.ts') + 1]).toBe('"use strict";');
    expect(lines[at('cart.ts') + 2]).toBe('exports.n = 1;');
    // A whole document: the registry goes before </body>.
    const whole = webDocument({ html: `<!DOCTYPE html><html><head><title>t</title><script type=module src="/main.ts"></script></head><body><p>x</p></body></html>`, modules }, 'n', false, {}, build);
    expect(whole).toMatch(/<title>t<\/title><script type="module" data-file="main.ts">__liBoot\("main.ts"\);<\/script><\/head><body><p>x<\/p><script data-li-harness>__liModuleAt\("cart.ts", [\s\S]*<\/script>\n<\/body><\/html>$/);
  });
  it('carries React\'s files, each with its license header as published, only when the build has them, before the page\'s modules', () => {
    const runtime = reactRuntime();
    const doc = webDocument({ html: '<div id="root"></div><script type="module" src="main.ts"></script>', modules }, 'n', false, {}, { modules: outputs, runtime, frame: moduleFrame(modules, outputs, runtime) });
    const order = ['scheduler', 'react', 'react/jsx-runtime', 'react-dom', 'react-dom/client', 'cart.ts', 'main.ts'].map(name => doc.indexOf(`data-module="${name}"`));
    expect(order.every((at, i) => at > 0 && (i === 0 || at > order[i - 1]))).toBe(true);
    for (const [name, file] of [['scheduler', 'scheduler.production.js'], ['react', 'react.production.js'], ['react/jsx-runtime', 'react-jsx-runtime.production.js'], ['react-dom', 'react-dom.production.js'], ['react-dom/client', 'react-dom-client.production.js']]) {
      expect(runtime[name].startsWith(`/**\n * @license React\n * ${file}\n *\n * Copyright (c) Meta Platforms, Inc. and affiliates.\n *\n * This source code is licensed under the MIT license`), name).toBe(true);
      expect(doc).toContain(`__liModule(${JSON.stringify(name)}, function (require, module, exports, process) {\n${runtime[name].slice(0, 300)}`);
    }
    // React's own loops are React's: not guarded.
    expect(doc.slice(doc.indexOf('data-module="scheduler"'), doc.indexOf('data-module="cart.ts"'))).not.toContain(LOOP_GUARD);
  });
  it('React\'s files are the installed packages\' production builds, and scheduler is the copy react-dom itself requires', () => {
    const require = createRequire(import.meta.url);
    const read = (pkg: string, file: string) => readFileSync(join(dirname(require.resolve(`${pkg}/package.json`)), 'cjs', file), 'utf8');
    const domRequire = createRequire(require.resolve('react-dom/package.json'));
    expect(REACT_FILES).toEqual({
      scheduler: readFileSync(realpathSync(domRequire.resolve('scheduler/cjs/scheduler.production.js')), 'utf8'),
      react: read('react', 'react.production.js'), 'react/jsx-runtime': read('react', 'react-jsx-runtime.production.js'),
      'react-dom': read('react-dom', 'react-dom.production.js'), 'react-dom/client': read('react-dom', 'react-dom-client.production.js'),
    });
    // They require each other and nothing else.
    const required = Object.values(REACT_FILES).flatMap(t => [...t.matchAll(/require\("([^"]+)"\)/g)].map(m => m[1]));
    expect([...new Set(required)].sort()).toEqual(['react', 'react-dom', 'scheduler']);
  });
  it('merges modules one by one: an exercise\'s fixed modules with the edited ones, and a variant\'s with the exercise\'s', () => {
    expect(mergeFiles({ html: 'h', modules: { 'main.ts': 'm' } }, { modules: { 'App.tsx': 'a' } })).toEqual({ html: 'h', modules: { 'main.ts': 'm', 'App.tsx': 'a' } });
    // A variant's page: the exercise's fixed files with the variant's on top (its modules one by one), then the edited ones.
    expect(mergeFiles(mergeFiles({ html: 'h', modules: { 'main.ts': 'm', 'data.ts': '1' } }, { modules: { 'data.ts': '2' } }), { modules: { 'App.tsx': 'a' } })).toEqual({ html: 'h', modules: { 'main.ts': 'm', 'data.ts': '2', 'App.tsx': 'a' } });
    expect(mergeFiles(mergeFiles({ html: 'h', css: 'c' }, { css: 'd' }), { js: 'j' })).toEqual({ html: 'h', css: 'd', js: 'j' });
    expect(mergeFiles({ html: 'h' }, { css: 'c' })).toEqual({ html: 'h', css: 'c' });
    expect(moduleNames({ modules: { 'b.ts': '', 'a.tsx': '' } })).toEqual(['b.ts', 'a.tsx']);
    expect(editableFiles({ css: '', html: '', modules: { 'App.tsx': '' } })).toEqual(['html', 'css', 'App.tsx']);
    expect(fileKinds({ html: '', modules: { 'App.tsx': '' } })).toEqual(['html']);
    expect(moduleEntries('<script src="x.js"></script><script type="module" src="./main.tsx"></script><script type=module src=/b.ts></script><script type="module">x</script>').map(e => e.name)).toEqual(['main.tsx', 'b.ts']);
  });
  it('prepares a module page once: checked together, React loaded only when a module uses it, and never answers when it cannot build', async () => {
    const asked: string[] = [];
    const compileModules: TsModuleCompiler = async (mods, probes) => ({ diagnostics: [{ file: 'main.ts', line: 2, column: 1, code: 2322, message: 'm' }], probes: probes.map(() => []),
      modules: Object.fromEntries(Object.entries(mods).map(([n, t]) => [n, { js: t.includes('React') ? 'require("react/jsx-runtime");' : t, lines: [1] }])) });
    const support = moduleSupport({ compile: compileModules, runtime: async () => { asked.push('runtime'); return { react: 'r' }; } });
    const plain = await support.prepare(modules, []);
    expect([plain.build.runtime, asked]).toEqual([undefined, []]);
    expect(plain.diagnostics[0].file).toBe('main.ts');
    const withReact = await support.prepare({ 'App.tsx': 'React' }, ['p']);
    expect([withReact.build.runtime, asked, withReact.probes]).toEqual([{ react: 'r' }, ['runtime'], [[]]]);
    expect(usesReact({ a: { js: 'const r = require("react-dom/client");', lines: [] } })).toBe(true);
    expect(usesReact({ a: { js: 'const r = require("./reactive");', lines: [] } })).toBe(false);
    await expect(moduleSupport({ compile: compileModules, runtime: () => Promise.reject(new Error(TS_UNAVAILABLE)) }).prepare({ 'App.tsx': 'React' }, [])).rejects.toThrow(TS_UNAVAILABLE);
    // A runner never checks a page it could not build: without the module support, or when it cannot be loaded, every check fails with the reason.
    const compile: TsCompiler = async () => { throw new Error('not a script.ts page'); };
    const exercise: WebExercise = { id: 'x', title: 'x', statement: 's', hints: ['h'], explanation: 'e', fixed: { html: '<script type="module" src="main.ts"></script>' }, starter: { modules }, solution: { modules: { ...modules, 'cart.ts': 'export const n = 2;' } },
      steps: [{ check: 'types', clean: true, label: 'clean' }, { check: 'count', selector: 'p', count: 0, label: 'p' }], mistakes: [{ files: { modules: { ...modules, 'cart.ts': 'x' } }, why: 'w' }] };
    for (const run of [withTypeScript(async () => { throw new Error('frame'); }, compile), withTypeScript(async () => { throw new Error('frame'); }, compile, () => Promise.reject(new Error(TS_UNAVAILABLE)))])
      expect((await checkWebExercise(exercise, exercise.solution, run)).results.map(r => [r.ok, r.message])).toEqual([[false, TS_UNAVAILABLE_MESSAGE], [false, TS_UNAVAILABLE_MESSAGE]]);
  });
  it('words a failed types check on a module page by its modules, or by the file an error check names', () => {
    const d = (file: string, code: number) => ({ file, line: 1, column: 1, code, message: 'm' });
    const steps: WebStep[] = [{ check: 'types', clean: true, label: 'a' }, { check: 'types', error: 2741, file: 'App.tsx', label: 'b' }, { check: 'types', error: 2741, label: 'c' }, { check: 'types', error: 2741, file: 'App.tsx', label: 'd' },
      { check: 'types', accepts: 'x', label: 'e' }, { check: 'types', rejects: 'x', code: 2322, label: 'f' }, { check: 'types', error: 2322, file: 'App.tsx', line: 1, label: 'g' }];
    const raw = [moduleTypesResult(steps[0] as never, [d('App.tsx', 2322)], undefined), moduleTypesResult(steps[1] as never, [d('main.tsx', 2741)], undefined), moduleTypesResult(steps[2] as never, [], undefined),
      moduleTypesResult(steps[3] as never, [d('App.tsx', 2322)], undefined), moduleTypesResult(steps[4] as never, [], [{ line: 2, column: 3, code: 2322, message: 'm' }]), moduleTypesResult(steps[5] as never, [], []),
      moduleTypesResult(steps[6] as never, [d('App.tsx', 2322)], undefined)];
    expect(judge(steps, raw).map(r => r.message)).toEqual([
      '編譯器在頁面的模組裡找到型別錯誤：App.tsx 第 1 行第 1 個字：TS2322 m', 'App.tsx 目前沒有任何型別錯誤。', '頁面的模組目前沒有任何型別錯誤。', 'App.tsx 目前的診斷：App.tsx 第 1 行第 1 個字：TS2322 m',
      '編譯器不接受這個用法：第 2 行第 3 個字：TS2322 m', '編譯器接受了這個用法：沒有回報任何型別錯誤。', '']);
    // A script.ts page's words are as before.
    expect(judge(steps.slice(0, 1), [{ ok: false, actual: 'x' }])[0].message).toBe('編譯器在 script.ts 找到型別錯誤：x');
  });
  it('validates module pages: names, sizes, an entry that is one of the modules, no script beside them, a module fixed or edited, error checks that name a module', () => {
    const html = '<div id="root"></div><script type="module" src="main.tsx"></script>';
    const page = { html, modules: { 'main.tsx': 'x', 'App.tsx': 'y' } };
    const c = webContent();
    c.examples[0] = { ...c.examples[0], files: page, observe: [{ check: 'types', error: 2322, file: 'App.tsx', line: 2, label: 'e' }, { check: 'types', clean: true, label: 'c' }] };
    expect(webContentProblems(c)).toEqual([]);
    const at = (files: WebFiles, observe = c.examples[0].observe) => { const d = webContent(); d.examples[0] = { ...d.examples[0], files, observe }; return webContentProblems(d); };
    expect(at({ ...page, modules: { ...page.modules, 'my file.ts': '', '1st.ts': '', 'x.mjs': '', 'y.ts': 1 as unknown as string, 'z.ts': 'z'.repeat(WEB_LIMITS.file + 1) } })).toEqual([
      'example structure has a module named my file.ts (a name like App.tsx: a letter, then letters, digits, _ or -, and .ts, .tsx, .js or .jsx)',
      'example structure has a module named 1st.ts (a name like App.tsx: a letter, then letters, digits, _ or -, and .ts, .tsx, .js or .jsx)',
      'example structure has a module named x.mjs (a name like App.tsx: a letter, then letters, digits, _ or -, and .ts, .tsx, .js or .jsx)',
      'example structure: module y.ts is not text', `example structure: module z.ts is longer than ${WEB_LIMITS.file} characters`]);
    expect(at({ ...page, modules: Object.fromEntries(Array.from({ length: 9 }, (_, i) => [`m${i}.ts`, ''])) }, [{ check: 'count', selector: 'p', count: 0, label: 'p' }])).toEqual([
      `example structure has more than ${WEB_LIMITS.modules} modules`, 'example structure: the HTML loads main.tsx, which is not one of its modules (m0.ts, m1.ts, m2.ts, m3.ts, m4.ts, m5.ts, m6.ts, m7.ts, m8.ts)']);
    expect(at({ ...page, modules: [] as unknown as Record<string, string> })).toContain('example structure: modules are a map from a module\'s name to its text');
    expect(at({ ...page, js: 'x' })).toEqual(['example structure has modules and a script (script.js or script.ts): a page has one or the other']);
    expect(at({ ...page, html: '<div></div>' })).toEqual(['example structure: the HTML loads none of its modules (it needs <script type="module" src="main.tsx"></script> naming one)']);
    expect(at({ ...page, html: html + html })).toEqual(['example structure: the HTML loads 2 module entries; a page has one']);
    expect(at({ ...page, html: '<script type="module" src="index.tsx"></script>' })).toEqual(['example structure: the HTML loads index.tsx, which is not one of its modules (main.tsx, App.tsx)']);
    expect(at(page, [{ check: 'types', error: 2322, file: 'Nope.tsx', label: 'x' }, { check: 'types', clean: true, file: 'App.tsx', label: 'y' } as WebStep, { check: 'types', error: 2322, file: 'app', label: 'z' }])).toEqual([
      'example structure: step 2 names a module (like App.tsx) only with an error', 'example structure: step 3 names a module (like App.tsx) only with an error',
      'example structure: step 1 names Nope.tsx, which is not a TypeScript module of the page']);
    expect(at({ ...page, modules: { ...page.modules, 'util.js': '' } }, [{ check: 'types', error: 2322, file: 'util.js', label: 'x' }])).toEqual(['example structure: step 1 names util.js, which is not a TypeScript module of the page']);
    // Exercises: a module is fixed or edited; the solution and the mistakes have the edited modules; the solved page and each variant's load their entry.
    const x = (patch: Partial<WebExercise>): string[] => { const d = webContent(); d.exercises[0] = { ...d.exercises[0], fixed: { html, modules: { 'main.tsx': 'm' } }, starter: { modules: { 'App.tsx': 'a' } }, solution: { modules: { 'App.tsx': 'b' } }, mistakes: [{ files: { modules: { 'App.tsx': 'c' } }, why: 'w' }], ...patch }; return webContentProblems(d); };
    expect(x({})).toEqual([]);
    expect(x({ variants: [{ title: 'v', fixed: { modules: { 'main.tsx': 'n' } }, steps: [{ check: 'count', selector: 'p', count: 0, label: 'p' }] }] })).toEqual([]);
    expect(x({ starter: { modules: { 'App.tsx': 'a', 'main.tsx': 'm' } }, solution: { modules: { 'App.tsx': 'b', 'main.tsx': 'm' } }, mistakes: [{ files: { modules: { 'App.tsx': 'c', 'main.tsx': 'm' } }, why: 'w' }] })).toContain('exercise heading: a module is either fixed or edited, not both (main.tsx)');
    expect(x({ solution: { modules: { 'App.tsx': 'b', 'Other.tsx': '' } }, mistakes: [{ files: { modules: {} }, why: 'w' }] })).toEqual([
      'exercise heading: the solution has the files the learner edits (App.tsx), no others', 'exercise heading: mistake 1 has the files the learner edits (App.tsx), no others']);
    expect(x({ solution: { modules: { 'App.tsx': 'a' } } })).toEqual(['exercise heading: the solution is the starter']);
    expect(x({ fixed: { html: '<div></div>', modules: { 'main.tsx': 'm' } } })).toEqual(['exercise heading: the solved page: the HTML loads none of its modules (it needs <script type="module" src="main.tsx"></script> naming one)']);
    expect(x({ fixed: { html, js: 'x', modules: { 'main.tsx': 'm' } } })).toEqual(['exercise heading has modules and a script (script.js or script.ts): a page has one or the other', 'exercise heading: the solved page has modules and a script (script.js or script.ts): a page has one or the other']);
    expect(x({ variants: [{ title: 'v', fixed: { modules: { 'App.tsx': 'n', 'data.ts': '' } }, steps: [{ check: 'count', selector: 'p', count: 0, label: 'p' }] }] })).toEqual([
      'exercise heading: variant v replaces fixed files (or the setup) only', 'exercise heading: variant v replaces only modules the exercise fixes (data.ts is not one)']);
    expect(x({ variants: [{ title: 'v', fixed: { html: '<p></p>' }, steps: [{ check: 'types', error: 1, file: 'Gone.tsx', label: 'p' } as WebStep] }] })).toEqual([
      'exercise heading: variant v: the HTML loads none of its modules (it needs <script type="module" src="main.tsx"></script> naming one)',
      'exercise heading: variant v: step 1 names Gone.tsx, which is not a TypeScript module of the page', 'exercise heading: variant v: step 1 names a TS code (a number like 2322)']);
    expect(x({ fixed: { html, modules: Object.fromEntries(Array.from({ length: 6 }, (_, i) => [`f${i}.ts`, ''])) }, starter: { modules: { 'App.tsx': 'a', 'main.tsx': 'm', 'b.ts': '' } }, solution: { modules: { 'App.tsx': 'b', 'main.tsx': 'm', 'b.ts': '' } },
      mistakes: [{ files: { modules: { 'App.tsx': 'c', 'main.tsx': 'm', 'b.ts': '' } }, why: 'w' }] })).toEqual([`exercise heading: the solved page has more than ${WEB_LIMITS.modules} modules`]);
    // A starter may lack the entry on purpose (the exercise is to load it), and the compiler may be asked about a module page.
    expect(x({ fixed: { modules: { 'main.tsx': 'm' } }, starter: { html: '<div></div>', modules: { 'App.tsx': 'a' } }, solution: { html, modules: { 'App.tsx': 'a' } }, mistakes: [{ files: { html: '<div></div>', modules: { 'App.tsx': 'a' } }, why: 'w' }],
      steps: [{ check: 'types', clean: true, label: 'clean' }] })).toEqual([]);
  });
});

describe('test files (FE-3: W13)', () => {
  const sum = 'export const sum = (a: number, b: number) => a + b;', sumTest = "import { expect, it } from 'vitest';\nimport { sum } from './sum';\nit('adds', () => { expect(sum(1, 2)).toBe(3); });";
  const outputs = (mods: Record<string, string>) => Object.fromEntries(Object.entries(mods).map(([n, t]) => [n, { js: t, lines: [1] }]));
  const report = (...tests: [string, 'pass' | 'fail' | 'skip', string?][]): WebTestReport => ({ files: [{ file: 'sum.test.ts', tests: tests.map(([name, state, message]) => ({ name, state, ...(message ? { message } : {}) })) }] });
  it('puts the test part in the frame of a page with test files only, right after the module part; it is one line of plain script', () => {
    const tested = { 'sum.ts': sum, 'sum.test.ts': sumTest };
    const doc = webDocument({ html: '', modules: tested }, 'n', false, {}, { modules: outputs(tested), frame: moduleFrame(tested, outputs(tested), undefined, HARNESS_TESTS) });
    expect(doc).toContain(`${HARNESS_MODULES} ${HARNESS_TESTS} ${HARNESS_ANCHOR}`);
    expect(HARNESS_TESTS).not.toMatch(/\n|`|\$\{|<\/script/);
    // A module page without test files: the same document as W12 built (no test part).
    const plain = { 'sum.ts': sum, 'main.ts': "import { sum } from './sum';" };
    const w12 = webDocument({ html: '<script type="module" src="main.ts"></script>', modules: plain }, 'n', false, {}, { modules: outputs(plain), frame: moduleFrame(plain, outputs(plain)) });
    expect(w12).toContain(`${HARNESS_MODULES} ${HARNESS_ANCHOR}`);
    expect(w12).not.toContain('TEST_FILE');
    // The test part needs React only when Testing Library is imported (its render needs react-dom).
    expect(usesReact({ a: { js: 'const react_1 = require("@testing-library/react");', lines: [] } })).toBe(true);
    expect(usesReact({ a: { js: 'const vitest_1 = require("vitest");', lines: [] } })).toBe(false);
  });
  it('a module page with test files loads the test support, runs with a last step for the report, and answers each tests check from it', async () => {
    const loaded: string[] = [], seen: WebStep[][] = [];
    const support: WebTestSupport = { part: '/* tests */', result: testsResult, Panel: () => null };
    const modules = moduleSupport({ compile: async mods => ({ diagnostics: [], probes: [], modules: outputs(mods) }), runtime: async () => ({}), tests: async () => { loaded.push('tests'); return support; } });
    expect((await modules.prepare({ 'sum.ts': sum, 'main.ts': '' }, [])).tests).toBeUndefined();
    expect(loaded).toEqual([]);
    const prepared = await modules.prepare({ 'sum.ts': sum, 'sum.test.ts': sumTest }, []);
    expect([prepared.tests, loaded]).toEqual([support, ['tests']]);
    expect(prepared.build.frame('', 'A ' + HARNESS_ANCHOR)[2]).toBe(`A ${HARNESS_MODULES} /* tests */ ${HARNESS_ANCHOR}`);
    const steps: WebStep[] = [{ check: 'count', selector: 'p', count: 0, label: 'p' }, { check: 'tests', pass: true, label: 'pass' }, { check: 'tests', pass: false, label: 'fail' }];
    const frameRun = (answer: unknown) => async (page: { steps: WebStep[] }): Promise<WebRun> => {
      seen.push(page.steps);
      return { results: [...page.steps.map(() => ({ ok: true })).slice(0, -1), answer] as WebRun['results'], console: [], tree: [], height: 0, navigations: [], submissions: [], title: '', standards: true, requests: [], storage: { local: {}, session: {}, cookies: {} }, worker: { active: '', waiting: false, installing: false, next: '', controlling: false, offline: false, version: '' }, caches: {} };
    };
    const page = { files: { html: '', modules: { 'sum.ts': sum, 'sum.test.ts': sumTest } }, steps, viewport: { width: 600, height: 400 } };
    const r = await modules.run(page, frameRun({ ok: false, error: 'outside', report: report(['adds', 'pass']) }));
    expect(seen[0]).toEqual([...steps, { check: 'tests', pass: true, label: '' }]);
    expect([r.results.length, r.tests]).toEqual([3, report(['adds', 'pass'])]);
    expect(judge(steps, r.results).map(x => [x.ok, x.message])).toEqual([[true, ''], [true, ''], [false, '1 個測試：1 個通過、0 個失敗：沒有任何測試失敗，這些測試沒有抓到這個錯誤。']]);
    // A frame that ran no tests (no report): every tests check fails, whichever way it asks.
    const none = await modules.run(page, frameRun({ ok: false, error: 'outside', report: null }));
    expect(judge(steps, none.results).map(x => x.ok)).toEqual([true, false, false]);
  });
  it('judges a tests check from the report: pass, fail, by name, with a minimum; skipped tests, files that cannot run and a crashed runner', () => {
    const at = (step: Partial<Extract<WebStep, { check: 'tests' }>>, r: WebTestReport | null | undefined) => { const x = testsResult({ check: 'tests', pass: true, label: 'l', ...step }, r); return [x.ok, x.detail ?? '']; };
    const mixed = report(['a > adds', 'pass'], ['a > later', 'skip'], ['b > subtracts', 'fail', 'AssertionError: expected 1 to be 2\nmore']);
    expect(testsSummary(mixed)).toBe('3 個測試：1 個通過、1 個失敗、1 個略過');
    expect(at({}, mixed)).toEqual([false, '3 個測試：1 個通過、1 個失敗、1 個略過。「b > subtracts」失敗：AssertionError: expected 1 to be 2']);
    expect(at({ pass: false }, mixed)).toEqual([true, '']);
    expect(at({ name: 'adds' }, mixed)).toEqual([true, '']);
    expect(at({ name: 'later' }, mixed)).toEqual([false, '3 個測試：1 個通過、1 個失敗、1 個略過：「a > later」被略過（.skip 或 .only），檢查要每個測試都執行並通過。']);
    expect(at({ name: 'a >', min: 2 }, mixed)).toEqual([false, '3 個測試：1 個通過、1 個失敗、1 個略過：「a > later」被略過（.skip 或 .only），檢查要每個測試都執行並通過。']);
    expect(at({ name: 'adds', min: 2 }, mixed)).toEqual([false, '只有 1 個測試，至少要 2 個。']);
    expect(at({ name: 'adds', pass: false }, mixed)).toEqual([false, '「a > adds」沒有失敗：它沒有抓到這個錯誤。']);
    expect(at({ name: 'x' }, mixed)).toEqual([false, '找不到名稱包含「x」的測試（目前的測試：「a > adds」、「a > later」、「b > subtracts」）。']);
    expect(at({}, report())).toEqual([false, '沒有任何測試。']);
    expect(at({ pass: false }, report())).toEqual([false, '沒有任何測試：沒有任何測試失敗，這些測試沒有抓到這個錯誤。']);
    // A file that cannot run fails the run (pass: false holds), and a check by name cannot find its tests.
    const broken: WebTestReport = { files: [...report(['adds', 'pass']).files, { file: 'x.test.ts', error: 'SyntaxError: x\ny', tests: [] }] };
    expect(testsSummary(broken)).toBe('1 個測試：1 個通過、0 個失敗；1 個測試檔無法執行');
    expect(at({}, broken)).toEqual([false, '1 個測試：1 個通過、0 個失敗；1 個測試檔無法執行。x.test.ts 無法執行：SyntaxError: x']);
    expect(at({ pass: false }, broken)).toEqual([true, '']);
    expect(at({ name: 'adds' }, broken)).toEqual([true, '']);
    // No report, or a runner that crashed: never passed, either way.
    for (const pass of [true, false]) {
      expect(at({ pass }, undefined)).toEqual([false, '測試沒有執行（頁面沒有測試檔，或測試沒有在時間內執行完）。']);
      expect(at({ pass }, { files: [], crashed: 'TypeError: x' })).toEqual([false, '測試執行器出錯，這次沒有結果：TypeError: x']);
    }
  });
  it('a test that ran out of real time is neither a failure nor a catch: the check is unfinished, unless another test settles it (FIX-CHECK-TURNS)', async () => {
    const timedOut = 'Error: Test timed out: still running after 2000 ms of real time';
    const withLate = (...tests: [string, 'pass' | 'fail' | 'skip' | 'late'][]): WebTestReport => ({ files: [{ file: 'x.test.ts', tests: tests.map(([name, state]) => state === 'late' ? { name, state: 'fail' as const, late: true as const, message: timedOut } : { name, state }) }] });
    const tested = (step: Partial<Extract<WebStep, { check: 'tests' }>>, r: WebTestReport) => { const full = { check: 'tests' as const, pass: true, label: 'l', ...step }, [x] = judge([full], [testsResult(full, r)]); return x.unfinished ? 'unfinished' : x.ok; };
    const some = withLate(['a > adds', 'pass'], ['b > slow', 'late']);
    expect(testsSummary(some)).toBe('2 個測試：1 個通過、0 個失敗、1 個沒有跑完');
    expect([tested({}, some), tested({ pass: false }, some), tested({ name: 'b >' }, some), tested({ name: 'b >', pass: false }, some)]).toEqual(Array(4).fill('unfinished'));
    expect(judge([{ check: 'tests', pass: true, label: 'l' }], [testsResult({ check: 'tests', pass: true, label: 'l' }, some)])).toEqual([{ label: 'l', ok: false, unfinished: true, message: '「b > slow」沒有在時間內跑完，所以這項沒有檢查完：可能是程式停不下來（例如不會結束的迴圈），也可能是這台裝置當時太忙；確認程式會結束之後，再按一次「檢查」。' }]);
    // What does not depend on the slow test is settled as before.
    expect([tested({ name: 'a >' }, some), tested({ name: 'a >', pass: false }, some), tested({ min: 3 }, some), tested({ name: 'c' }, some)]).toEqual([true, false, false, false]);
    const both = withLate(['b > slow', 'late'], ['c > wrong', 'fail']);
    expect([tested({}, both), tested({ pass: false }, both)]).toEqual([false, true]);
    expect(tested({}, withLate(['b > slow', 'late'], ['c > later', 'skip']))).toBe(false);

    // An exercise: the variants too, whichever way they ask. Nothing that ran out of time passes.
    const tests = (pass: boolean): WebStep[] => [{ check: 'tests', pass, label: 'l' }];
    const exercise = { ...webContent().exercises[0], steps: tests(true), variants: [{ title: 'caught', steps: tests(false) }, { title: 'kept', steps: tests(true) }, { title: 'two', steps: [...tests(false), { check: 'count' as const, selector: 'p', count: 1, label: 'p' }] }] };
    const check = (...reports: WebTestReport[]) => { let n = 0; return checkWebExercise(exercise, {}, async page => { const r = reports[n++]; return { results: page.steps.map(s => isWebCheck(s) && s.check === 'tests' ? testsResult(s, r) : { ok: false, actual: '0' }), console: [] } as unknown as WebRun; }); };
    const good = withLate(['a', 'pass']), caught = withLate(['a', 'fail']), slow = withLate(['a', 'late']);
    const said = async (...reports: WebTestReport[]) => { const v = await check(...reports); return [v.ok, ...[...v.results, ...v.hidden].map(x => x.unfinished ? 'unfinished' : x.ok)]; };
    expect(await said(good, caught, good, caught)).toEqual([false, true, true, true, false]);
    expect(await said(slow, slow, slow, slow)).toEqual([false, 'unfinished', 'unfinished', 'unfinished', false]);
    expect((await check(good, slow, slow, slow)).hidden[0].message).toMatch(/^換了頁面資料之後，有測試沒有在時間內跑完，所以這項沒有檢查完：/);
  });
  it('validates test files and tests checks', () => {
    const tested = { 'sum.ts': sum, 'sum.test.ts': sumTest };
    const example = (patch: Partial<WebExample>): string[] => { const d = webContent(); d.examples = [{ ...d.examples[0], files: { html: '', modules: tested }, observe: [{ check: 'tests', pass: true, label: 't' }], ...patch }]; d.exercises = []; return webContentProblems(d); };
    // A page with test files needs no HTML and no entry; the modules are the code and its tests.
    expect(example({})).toEqual([]);
    expect(example({ files: { html: '<div id="root"></div>', modules: { ...tested, 'Counter.test.tsx': '' } } })).toEqual([]);
    expect(example({ observe: [{ check: 'tests', pass: false, name: 'adds', label: 't' }, { check: 'tests', pass: true, min: 3, label: 'u' }] })).toEqual([]);
    expect(example({ observe: [{ check: 'tests', pass: 'yes' as unknown as boolean, label: 't' }, { check: 'tests', pass: false, min: 2, label: 'u' }, { check: 'tests', pass: true, min: 0, label: 'v' }, { check: 'tests', pass: true, min: 1.5, label: 'w' }, { check: 'tests', pass: true, name: ' ', label: 'x' }] })).toEqual([
      'example structure: step 1 says whether the tests pass (pass: true) or fail (pass: false)', 'example structure: step 2 asks for at least min tests (a positive integer) only with pass: true',
      'example structure: step 3 asks for at least min tests (a positive integer) only with pass: true', 'example structure: step 4 asks for at least min tests (a positive integer) only with pass: true', 'example structure: step 5 names a test by a part of its name']);
    // Test files are named like modules before .test.ts or .test.tsx; at most 4 of them, beside at most 8 modules.
    expect(example({ files: { html: '', modules: { ...tested, 'sum.spec.ts': '', 'a.test.js': '', '.test.ts': '' } } })).toEqual(['sum.spec.ts', 'a.test.js', '.test.ts'].map(n => `example structure has a module named ${n} (a name like App.tsx: a letter, then letters, digits, _ or -, and .ts, .tsx, .js or .jsx)`));
    const many = (n: number, test: boolean) => Object.fromEntries(Array.from({ length: n }, (_, i) => [`m${i}${test ? '.test' : ''}.ts`, '']));
    expect(example({ files: { html: '', modules: { ...many(8, false), ...many(4, true) } } })).toEqual([]);
    expect(example({ files: { html: '', modules: { ...many(9, false), ...many(5, true) } } })).toEqual([`example structure has more than ${WEB_LIMITS.modules} modules`, 'example structure has more than 4 test files']);
    // A tests check needs test files; a page without them still needs HTML and an entry; an entry is never a test file.
    expect(example({ files: { html: '<script type="module" src="sum.ts"></script>', modules: { 'sum.ts': sum } } })).toEqual(['example structure checks tests on a page without test files (modules named like sum.test.ts)']);
    expect(example({ files: { html: '', modules: { 'sum.ts': sum } }, observe: [{ check: 'count', selector: 'p', count: 0, label: 'p' }] })).toEqual(['example structure needs HTML', 'example structure: the HTML loads none of its modules (it needs <script type="module" src="main.tsx"></script> naming one)']);
    expect(example({ files: { html: '<script type="module" src="sum.test.ts"></script>', modules: tested } })).toEqual(['example structure: the HTML loads the test file sum.test.ts as its entry (the test runner loads test files; the entry is the page\'s own code)']);
    // Exercises: the learner writes the tests (or fixes the code under test); variants replace the code under test.
    const exercise = (patch: Partial<WebExercise>): string[] => { const d = webContent(); d.examples = []; d.exercises = [{ ...d.exercises[0], fixed: { html: '', modules: { 'sum.ts': sum } }, starter: { modules: { 'sum.test.ts': 'x' } }, solution: { modules: { 'sum.test.ts': sumTest } },
      steps: [{ check: 'tests', pass: true, min: 1, label: 't' }], mistakes: [{ files: { modules: { 'sum.test.ts': 'y' } }, why: 'w' }], variants: [{ title: 'bug', fixed: { modules: { 'sum.ts': 'z' } }, steps: [{ check: 'tests', pass: false, label: 'caught' }] }], ...patch }]; return webContentProblems(d); };
    expect(exercise({})).toEqual([]);
    expect(exercise({ fixed: { html: '', modules: { 'sum.ts': sum } }, starter: { modules: { 'other.ts': 'x' } }, solution: { modules: { 'other.ts': 'y' } }, mistakes: [{ files: { modules: { 'other.ts': 'z' } }, why: 'w' }] })).toEqual([
      'exercise heading needs HTML', 'exercise heading: the solved page has no HTML', 'exercise heading checks tests on a page without test files (modules named like sum.test.ts)',
      'exercise heading: the solved page: the HTML loads none of its modules (it needs <script type="module" src="main.tsx"></script> naming one)', 'exercise heading: variant bug: the HTML loads none of its modules (it needs <script type="module" src="main.tsx"></script> naming one)']);
    expect(exercise({ fixed: { html: '', modules: { 'sum.ts': sum, ...many(4, true) } } })).toEqual(['exercise heading: the solved page has more than 4 test files']);
  });
});

describe('steps that select by :focus (FE13)', () => {
  it('are rejected: a selector with :focus matches nothing in a check frame; the focus check is the way', () => {
    const d = webContent();
    d.exercises = [];
    d.examples = [{ ...d.examples[0], observe: [
      { check: 'count', selector: 'input:focus', count: 1, label: 'a' }, { check: 'style', selector: 'button:focus-visible', property: 'outline-style', value: 'solid', label: 'b' },
      { do: 'click', selector: 'form:focus-within button' }, { check: 'focus', selector: 'input', label: 'c' }, { check: 'count', selector: '.focused', count: 0, label: 'd' }] }];
    const why = "selects with :focus, which never matches in a check (its frame does not have the window's focus): use { check: 'focus', selector } for where the focus is";
    expect(webContentProblems(d)).toEqual([`example structure: step 1 ${why}`, `example structure: step 2 ${why}`, `example structure: step 3 ${why}`]);
  });
});

describe('design checks (UI-0: W15, W16)', () => {
  const at = (observe: WebStep[]) => { const c = webContent(); c.exercises = []; c.examples = [{ ...c.examples[0], observe }]; return webContentProblems(c); };
  it('accepts well-formed design checks, each with a category its check allows', () => {
    expect(at([
      { check: 'box', selector: 'svg', measure: 'width', value: 24, every: true, label: 'a' }, { check: 'style', selector: 'body', property: 'font-family', value: 'sans-serif', match: 'includes', label: 'b' },
      { check: 'contrast', category: 'A', selector: 'p', level: 'AAA', every: true, label: 'c' }, { check: 'contrast', category: 'B', selector: 'p', min: 3.5, label: 'd' },
      { check: 'contrast', category: 'A', selector: '.knob', part: 'border', against: '.track', label: 'e' }, { check: 'contrast', category: 'A', selector: 'input', pseudo: '::placeholder', label: 'f' },
      { check: 'color', category: 'B', selector: '.btn', property: 'background-color', hue: [350, 10], saturation: [40, 90], lightness: [30, 50], every: true, label: 'g' },
      { check: 'scale', category: 'B', selector: 'p', properties: ['margin-top', 'line-height'], values: [4, 8, 12], step: 4, label: 'h' },
      { check: 'scale', category: 'B', selector: 'p', properties: ['line-height', ':width'], per: 'em', min: 1.5, max: 40, label: 'i' },
      { check: 'scale', category: 'A', selector: 'button', properties: [':width', ':height'], min: 24, label: 'j' },
      { check: 'rank', category: 'C', selectors: ['h1', 'h2', 'p'], by: 'font-size', ties: true, label: 'k' }, { check: 'rank', category: 'B', selectors: ['.a', '.b'], by: 'luminance', part: 'background', label: 'l' },
      { check: 'grouping', category: 'C', selector: '.form > *', groups: [2, 2, 1], factor: 2, axis: 'y', label: 'm' },
      { check: 'align', category: 'B', selector: '.card', edge: 'both', grid: { container: '.grid', columns: 12, gutter: 24, margin: 0 }, tolerance: 2, label: 'n' },
      { check: 'align', category: 'B', selector: 'label', edge: 'center', label: 'o' }, { check: 'same', category: 'B', selector: '.btn', properties: ['color', ':width'], label: 'p' },
      { check: 'distinct', category: 'A', selectors: ['.ok', '.error'], nonColor: true, label: 'q' }, { check: 'distinct', category: 'C', selectors: ['.primary', '.secondary'], properties: ['font-weight', ':text'], label: 'r' },
    ])).toEqual([]);
  });
  it('names each malformed design check, with the lesson\'s place, as the other rules do', () => {
    const bad = [
      { check: 'count', selector: 'p', count: 1, every: true, label: 'a' }, { check: 'text', selector: 'p', text: 'x', every: false, label: 'b' }, { check: 'style', selector: 'p', property: 'color', value: 'red', match: 'starts', label: 'c' },
      { check: 'contrast', selector: 'p', label: 'd' }, { check: 'contrast', category: 'A', selector: 'p', min: 3, label: 'e' }, { check: 'contrast', category: 'B', selector: 'p', min: 22, level: 'AA', label: 'f' },
      { check: 'contrast', category: 'A', selector: 'p', part: 'shadow', pseudo: '::marker', level: 'A', label: 'g' }, { check: 'contrast', category: 'A', selector: 'p', part: 'border', level: 'AAA', label: 'h' },
      { check: 'contrast', category: 'A', selector: 'p', against: '.x', label: 'i' }, { check: 'contrast', category: 'A', selector: 'p', part: 'outline', against: 'a:focus', label: 'j' },
      { check: 'color', category: 'A', selector: 'p', label: 'k' }, { check: 'color', category: 'B', selector: 'p', hue: [0, 400], saturation: [60, 40], lightness: [0], property: 'Color', pseudo: '::placeholder', label: 'l' },
      { check: 'scale', category: 'B', selector: 'p', properties: [], label: 'm' }, { check: 'scale', category: 'B', selector: 'p', properties: ['gap', 'margin'], values: [], step: 0, min: 5, max: 4, per: 'rem', label: 'n' },
      { check: 'scale', category: 'A', selector: 'p', properties: ['margin-top'], min: 4, label: 'o' },
      { check: 'rank', category: 'A', selectors: ['h1'], by: 'size', part: 'border', ties: false, label: 'p' }, { check: 'rank', category: 'C', selectors: ['h1', 'h1'], by: 'font-size', part: 'text', label: 'q' },
      { check: 'grouping', category: 'B', selector: 'li', groups: [1, 1], factor: 0.5, axis: 'z', label: 'r' }, { check: 'grouping', category: 'C', selector: 'li', groups: [3], factor: 2, label: 's' },
      { check: 'align', category: 'B', selector: 'li', edge: 'both', tolerance: 20, label: 't' }, { check: 'align', category: 'B', selector: 'li', edge: 'top', grid: { container: ' ', columns: 30, gutter: -1 }, label: 'u' },
      { check: 'same', category: 'C', selector: 'a', properties: [':area'], label: 'v' }, { check: 'distinct', category: 'A', selectors: ['a', 'b', 'c', 'd', 'e', 'f', 'g'], nonColor: false, properties: [], label: 'w' },
      { check: 'distinct', category: 'B', selectors: ['button:focus-visible', 'button'], label: 'x' },
    ] as unknown as WebStep[];
    const problems = at(bad).map(p => p.replace('example structure: ', ''));
    expect(problems).toEqual([
      'step 1: every is true, on a text, attr, style, box, name, role, contrast or color check',
      'step 2: every is true, on a text, attr, style, box, name, role, contrast or color check',
      'step 3: match is equals or includes',
      'step 4 states its category: A (A: an objective standard; B: this lesson\'s design constraint; C: design guidance)',
      'step 5 states its category: B (A: an objective standard; B: this lesson\'s design constraint; C: design guidance)',
      'step 6 gives a minimum ratio of 1–21', 'step 6 gives a level or a min, not both',
      'step 7 measures the text, background, border or outline', 'step 7 reads ::before, ::after or ::placeholder', 'step 7 asks for AA or AAA', 'step 7 asks for a level of text only (a part that is not text needs 3:1, or a min)',
      'step 8 asks for a level of text only (a part that is not text needs 3:1, or a min)',
      'step 9 compares with another element\'s background (against) only for a part that is not text',
      'step 10 selects with :focus, which never matches in a check (its frame does not have the window\'s focus): use { check: \'focus\', selector } for where the focus is',
      'step 11 states its category: B (A: an objective standard; B: this lesson\'s design constraint; C: design guidance)', 'step 11 asks for a range of hue, saturation or lightness',
      'step 12 gives the hue as [from, to] in degrees, 0–360 (from above to crosses 0)', 'step 12 gives the saturation as [from, to] in percent, 0–100, from ≤ to', 'step 12 gives the lightness as [from, to] in percent, 0–100, from ≤ to',
      'step 12 names a color property (like background-color)', 'step 12 reads ::before or ::after',
      'step 13 needs properties: longhand CSS properties, :width or :height', 'step 13 asks for values, a step, a min or a max',
      'step 14: gap is a shorthand (its computed value may be several lengths); name its longhands', 'step 14: margin is a shorthand (its computed value may be several lengths); name its longhands',
      'step 14 gives the scale\'s values as numbers of 0 or more', 'step 14 gives a step above 0', 'step 14 gives a min and a max as numbers, min ≤ max', 'step 14 measures per px or em',
      'step 15 states its category: B (A: an objective standard; B: this lesson\'s design constraint; C: design guidance)',
      'step 16 states its category: C or B (A: an objective standard; B: this lesson\'s design constraint; C: design guidance)', 'step 16 needs 2–6 selectors',
      'step 16 ranks by font-size, font-weight, area, contrast, luminance, top or left', 'step 16 measures the text or the background, when it ranks by contrast or luminance', 'step 16: ties is true or not given',
      'step 17 names each selector once', 'step 17 measures the text or the background, when it ranks by contrast or luminance',
      'step 18 states its category: C (A: an objective standard; B: this lesson\'s design constraint; C: design guidance)',
      'step 18 needs two groups or more, of 1 element or more, one of them with two or more', 'step 18 needs a factor of 1 or more (the course\'s rule: the gap between groups is at least factor × the gap within one)', 'step 18 measures along y or x',
      'step 19 needs two groups or more, of 1 element or more, one of them with two or more',
      'step 20 aligns both edges only on a grid\'s column lines', 'step 20 gives a tolerance of 0–16 px',
      'step 21 lays a grid in a container: 1–24 columns, a gutter and a margin of 0 or more', 'step 21 puts the left, the right or both edges on a grid\'s column lines',
      'step 22 states its category: B (A: an objective standard; B: this lesson\'s design constraint; C: design guidance)', 'step 22 needs properties to compare: CSS properties, or :width, :height, :text, :before, :after, :icons',
      'step 23 states its category: B or C (A: an objective standard; B: this lesson\'s design constraint; C: design guidance)', 'step 23 needs 2–6 selectors',
      'step 23: properties, when given, are CSS properties, or :width, :height, :text, :before, :after, :icons', 'step 23: nonColor is true or not given',
      'step 24 selects with :focus, which never matches in a check (its frame does not have the window\'s focus): use { check: \'focus\', selector } for where the focus is',
    ]);
  });
});
