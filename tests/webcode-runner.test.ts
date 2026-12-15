import { readFileSync, readdirSync } from 'node:fs';
import { createRequire } from 'node:module';
import { dirname, join } from 'node:path';
import tsCompiler from 'typescript';
import { chromium } from '@playwright/test';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { checkTypeScript, libraryFileNames } from '@/lib/webcode/typescript-check';
import { checkModules } from '@/lib/webcode/typescript-modules-check';
import { checkWebExercise, HIDDEN_TIMEOUT_MESSAGE, judge, TIMEOUT_MESSAGE, TS_UNAVAILABLE, TS_UNAVAILABLE_MESSAGE, treeLines, webBehaviourProblems, webContentProblems, webDocument, WEB_LIMITS, WEB_SANDBOX, WEB_VIEWPORT, type WebCheck, type WebExercise, type WebFiles, type WebRun, type WebSetup, type WebStep } from '@/lib/webcode/lesson';
import { HARNESS_ANCHOR, HARNESS_MODULES, moduleSupport } from '@/lib/webcode/modules-frame';
import { HARNESS_STREAM } from '@/lib/webcode/stream-frame';
import { reactRuntime } from '@/lib/webcode/react-runtime';
import { CLASSIC_SCROLL_BARS, openWebBrowser, type WebBrowser } from './support/webcode-browser';
import { badgeExercise, greetExercise, headingExercise, webContent } from './support/webcode-fixture';
import { aliasExercise, aliasLesson, breakExercise, buttonStatesExercise, designLessons, focusPanelExercise, fontExercise, hierarchyExercise, htmlFragmentExercise, htmlFragmentLesson, keywordLesson, spacingExercise, stateLesson, tokenExercise } from './support/webcode-design-fixture';
import { designCss, KEYWORD_VALUES } from '@/lib/webcode/controls';
import { withLiveCss } from '@/lib/webcode/live-css';
import { withStatesPart } from '@/lib/webcode/states-frame';
import { framePageTests } from './support/webcode-frame-page';
import { isolationTests, openIsolation } from './support/webcode-isolation';
import { checkModulesInNode, tsModuleEnvironment } from './support/webcode-typescript';

/*
 * WEB-0: the web-code harness in a real browser (headless Chromium; skipped and reported as Not Executed where it is
 * not installed, required in CI). Pages load in the same sandboxed frame the lesson page uses, with the same document
 * and the same parent-side function. Covered: every check and action, what the frame records (console, links, form
 * submissions), the outline of the DOM the browser built, isolation (no network, no access to the parent), and a page
 * that never finishes.
 */
let browser: WebBrowser | null = null;
beforeAll(async () => { browser = await openWebBrowser(); }, 60_000);
afterAll(async () => { await browser?.close(); });
const page = (files: WebFiles, steps: WebStep[] = [], setup?: WebSetup): Promise<WebRun> => browser!.run({ files, steps, viewport: WEB_VIEWPORT, setup });
const inBrowser = (name: string, fn: () => Promise<void>, timeout = 30_000) => it(name, async ctx => { if (!browser) return ctx.skip(); await fn(); }, timeout);

describe('the document in the frame', () => {
  inBrowser('wraps a fragment in a standards-mode document and leaves no trace of the harness in the tree', async () => {
    const r = await page({ html: '<h1 id="t" class="big title">島</h1>\n<p>文字 <a href="https://example.com/a">連結</a></p>', css: 'h1 { color: red; }', js: 'console.log(document.querySelectorAll("script").length)' });
    expect(r.standards).toBe(true);
    expect(treeLines(r.tree)).toEqual([
      'html [lang="zh-Hant"]',
      '  head',
      '    style [data-file="style.css"]',
      '  body',
      '    h1#t.big.title  "島"',
      '    p  "文字"',
      '      a [href="https://example.com/a"]  "連結"',
      '    script [data-file="script.js"]',
    ]);
    // The page's own script sees one script element: its own.
    expect(r.console).toEqual([{ kind: 'log', text: '1' }]);
  });
  inBrowser('keeps a whole document as written: its head, its title, and a missing doctype stays missing (a srcdoc frame is in standards mode either way)', async () => {
    const full = await page({ html: '<!DOCTYPE html>\n<html lang="en">\n<head><title>Hi</title></head>\n<body><main><p>x</p></main></body>\n</html>', css: 'p { margin: 0 }' },
      [{ check: 'doctype', label: 'doctype' }, { check: 'count', selector: 'head > title', count: 1, label: 'title in head' }]);
    expect(full.results.map(r => r.ok)).toEqual([true, true]);
    expect(full.title).toBe('Hi');
    expect(treeLines(full.tree).slice(0, 4)).toEqual(['html [lang="en"]', '  head', '    style [data-file="style.css"]', '    title  "Hi"']);
    const quirks = await page({ html: '<html><head><title>Old</title></head><body><p id="m">x</p><script>document.querySelector("#m").textContent = document.compatMode</script></body></html>' },
      [{ check: 'doctype', label: 'doctype' }, { check: 'text', selector: '#m', text: 'CSS1Compat', label: 'standards mode all the same' }]);
    expect(quirks.results.map(r => r.ok)).toEqual([false, true]);
    expect(quirks.standards).toBe(false);
  });
  inBrowser('puts the style sheet and the script where the page links them', async () => {
    const r = await page({ html: '<!DOCTYPE html><html><head><title>t</title><link rel="stylesheet" href="style.css"><style>p { color: blue }</style></head><body><p>x</p><script src="script.js"></script><footer>f</footer></body></html>',
      css: 'p { color: red }', js: 'console.log(!!document.querySelector("footer"))' }, [{ check: 'style', selector: 'p', property: 'color', value: 'blue', label: 'the later rule wins' }]);
    expect(r.results[0].ok).toBe(true);
    // The script ran where the page put it: before the footer existed.
    expect(r.console).toEqual([{ kind: 'log', text: 'false' }]);
    expect(treeLines(r.tree).filter(l => /style|script|link/.test(l))).toEqual(['    style [data-file="style.css"]', '    style', '    script [data-file="script.js"]']);
  });
  inBrowser('shows what the browser built, not what was typed: implied tbody, and a paragraph closed by a block', async () => {
    const r = await page({ html: '<table><tr><td>1</td></tr></table>\n<p>一<div>二</div>' });
    expect(treeLines(r.tree).slice(3)).toEqual(['    table', '      tbody', '        tr', '          td  "1"', '    p  "一"', '    div  "二"']);
  });
  inBrowser('does not let closing tags in the style sheet or the script end their elements', async () => {
    const r = await page({ html: '<p id="a">x</p>', css: '/* </style><p id="leak">leak</p> */ #a { color: red }', js: 'console.log("</script><p id=leak2>".length)' },
      [{ check: 'count', selector: '#leak, #leak2', count: 0, label: 'nothing leaked' }, { check: 'style', selector: '#a', property: 'color', value: 'red', label: 'style applied' }]);
    expect(r.results.map(x => x.ok)).toEqual([true, true]);
    expect(r.console).toEqual([{ kind: 'log', text: '21' }]);
  });
});

describe('checks', () => {
  const html = '<ul id="list"><li class="done">買 牛奶</li><li>寫   作業</li><li>運動</li></ul>\n<img id="logo" alt="標誌" src="data:image/gif;base64,R0lGODlhAQABAAAAACw=">\n<input id="name" value="小安" required>\n<input id="agree" type="checkbox" checked>';
  const css = 'body { margin: 0; font-size: 16px; }\n#list { margin: 0; padding: 0; list-style: none; width: 200px; }\nli { height: 20px; color: rgb(0, 128, 0); }\n.done { text-decoration-line: line-through; }\n.done::before { content: "v"; color: gray; }';
  inBrowser('count, text, attr, value: pass and fail with what was found', async () => {
    const steps: WebStep[] = [
      { check: 'count', selector: 'li', count: 3, label: 'c1' }, { check: 'count', selector: 'li', count: 4, label: 'c2' },
      { check: 'count', selector: 'li', count: 2, op: 'min', label: 'c3' }, { check: 'count', selector: 'li', count: 2, op: 'max', label: 'c4' },
      { check: 'text', selector: 'li:nth-child(2)', text: '寫 作業', label: 't1' }, { check: 'text', selector: 'li', text: '牛奶', match: 'includes', label: 't2' }, { check: 'text', selector: 'li', text: '牛奶', label: 't3' },
      { check: 'attr', selector: '#logo', name: 'alt', label: 'a1' }, { check: 'attr', selector: '#logo', name: 'alt', value: '標誌', label: 'a2' }, { check: 'attr', selector: '#logo', name: 'alt', value: '圖', label: 'a3' },
      { check: 'attr', selector: '#logo', name: 'title', label: 'a4' }, { check: 'attr', selector: '#logo', name: 'title', match: 'absent', label: 'a5' }, { check: 'attr', selector: '#logo', name: 'src', value: 'data:image', match: 'includes', label: 'a6' },
      { check: 'value', selector: '#name', value: '小安', label: 'v1' }, { check: 'value', selector: '#agree', value: true, label: 'v2' }, { check: 'value', selector: '#agree', value: false, label: 'v3' },
      { check: 'text', selector: '#nope', text: 'x', label: 'm1' }, { check: 'count', selector: 'li:::bad', count: 1, label: 'bad selector' },
    ];
    const r = await page({ html, css }, steps);
    expect(r.results.map(x => x.ok)).toEqual([true, false, true, false, true, true, false, true, true, false, false, true, true, true, true, false, false, false]);
    const shown = judge(steps, r.results);
    expect(shown.find(s => s.label === 'c2')!.message).toBe('目前有 3 個 `li`。');
    expect(shown.find(s => s.label === 't3')!.message).toBe('`li` 目前的文字是「買 牛奶」。');
    expect(shown.find(s => s.label === 'a3')!.message).toBe('`#logo` 的 alt 目前是「標誌」。');
    expect(shown.find(s => s.label === 'a4')!.message).toBe('`#logo` 沒有 title 屬性。');
    expect(shown.find(s => s.label === 'v3')!.message).toBe('`#agree` 目前已勾選。');
    expect(shown.find(s => s.label === 'm1')!.message).toBe('頁面上找不到 `#nope`。');
    expect(shown.find(s => s.label === 'bad selector')!.message).toBe('選擇器 `li:::bad` 無法使用。');
  });
  inBrowser('style compares what the browser computed, however the expected value is written; box measures at the check viewport', async () => {
    const steps: WebStep[] = [
      { check: 'style', selector: 'li', property: 'color', value: 'green', label: 's1' }, { check: 'style', selector: 'li', property: 'color', value: '#008000', label: 's2' },
      { check: 'style', selector: 'li', property: 'color', value: 'rgb(0,128,0)', label: 's3' }, { check: 'style', selector: 'li', property: 'color', value: 'red', label: 's4' },
      { check: 'style', selector: 'li', property: 'color', value: ['red', 'green'], label: 's5' },
      { check: 'style', selector: '.done', property: 'text-decoration-line', value: 'line-through', label: 's6' },
      { check: 'style', selector: '.done', property: 'content', value: '"v"', pseudo: '::before', label: 's7' }, { check: 'style', selector: '.done', property: 'color', value: 'gray', pseudo: '::before', label: 's8' },
      { check: 'box', selector: '#list', measure: 'width', value: 200, label: 'b1' }, { check: 'box', selector: '#list', measure: 'height', value: 60, label: 'b2' },
      { check: 'box', selector: 'li:nth-child(3)', measure: 'top', value: 40, label: 'b3' }, { check: 'box', selector: 'li:nth-child(3)', measure: 'top', value: 20, from: 'li:nth-child(2)', label: 'b4' },
      { check: 'box', selector: '#list', measure: 'width', value: 180, label: 'b5' }, { check: 'box', selector: '#list', measure: 'width', value: 180, tolerance: 20, label: 'b6' },
      { check: 'box', selector: 'li', measure: 'right', value: 200, label: 'b7' }, { check: 'box', selector: 'li', measure: 'left', value: 0, from: '#gone', label: 'b8' },
    ];
    const r = await page({ html, css }, steps);
    expect(r.results.map(x => x.ok)).toEqual([true, true, true, false, true, true, true, true, true, true, true, true, false, true, true, false]);
    const shown = judge(steps, r.results);
    expect(shown.find(s => s.label === 's4')!.message).toBe('`li` 的 color 計算後是 rgb(0, 128, 0)。');
    expect(shown.find(s => s.label === 'b5')!.message).toBe('`#list` 的寬度目前是 200px。');
    expect(shown.find(s => s.label === 'b8')!.message).toBe('頁面上找不到 `#gone`。');
  });
  inBrowser('a percentage width is measured at the exercise viewport, whatever the size of the outer page', async () => {
    const steps: WebStep[] = [{ check: 'box', selector: 'div', measure: 'width', value: 300, label: 'half of 600' }];
    expect((await page({ html: '<div style="width:50%;height:10px"></div>', css: 'body{margin:0}' }, steps)).results[0].ok).toBe(true);
    const narrow = await browser!.run({ files: { html: '<div style="width:50%;height:10px"></div>', css: 'body{margin:0}' }, steps, viewport: { width: 320, height: 400 } });
    expect(narrow.results[0]).toMatchObject({ ok: false, actual: '160' });
  });
});

describe('structure checks', () => {
  inBrowser('label reads a control\'s label the way assistive technology does; headings checks the outline', async () => {
    const html = '<h1>報名</h1><h2>聯絡方式</h2><label for="email">電子郵件</label><input id="email"><label>姓名 <input id="name"></label><input id="bare" placeholder="電話">'
      + '<span id="hint">搜尋 站內</span><input id="q" aria-labelledby="hint"><input id="x" aria-label="關閉" title="t"><h3>備註</h3><h2>送出</h2>';
    const steps: WebStep[] = [
      { check: 'label', selector: '#email', text: '電子郵件', label: 'l1' }, { check: 'label', selector: '#name', text: '姓名', label: 'l2' }, { check: 'label', selector: '#bare', text: '電話', label: 'l3' },
      { check: 'label', selector: '#q', text: '搜尋 站內', label: 'l4' }, { check: 'label', selector: '#x', text: '關', match: 'includes', label: 'l5' }, { check: 'label', selector: '#email', text: '姓名', label: 'l6' },
      { check: 'headings', label: 'outline' },
    ];
    const r = await page({ html }, steps);
    expect(r.results.map(x => x.ok)).toEqual([true, true, false, true, true, false, true]);
    const shown = judge(steps, r.results);
    expect(shown.find(s => s.label === 'l3')!.message).toBe('`#bare` 沒有標籤（沒有對應的 label，也沒有 aria-label）。');
    expect(shown.find(s => s.label === 'l6')!.message).toBe('`#email` 目前的標籤文字是「電子郵件」。');
    const outline: WebStep[] = [{ check: 'headings', label: 'outline' }];
    for (const [page_, ok, said] of [['<h1>a</h1><h3>b</h3>', false, '頁面的標題依序是 h1、h3。'], ['<h2>a</h2><h1>b</h1>', false, '頁面的標題依序是 h2、h1。'], ['<h1>a</h1><h2>b</h2><h1>c</h1>', false, '頁面的標題依序是 h1、h2、h1。'],
      ['<p>x</p>', false, '頁面沒有任何標題。'], ['<h1>a</h1><h2>b</h2><h3>c</h3><h2>d</h2><h3>e</h3><h4>f</h4><h2>g</h2>', true, '']] as const) {
      const shownOutline = judge(outline, (await page({ html: page_ }, outline)).results)[0];
      expect([shownOutline.ok, shownOutline.message], page_).toEqual([ok, said]);
    }
  });
});

describe('actions and what the frame records', () => {
  inBrowser('click, input, select, check, key and wait drive the page; focus follows', async () => {
    const html = '<input id="q"><select id="s"><option value="a">A</option><option value="b">B</option></select><input id="c" type="checkbox"><button id="b" type="button">go</button><p id="out"></p>';
    const js = "const out = document.querySelector('#out');\nconst say = t => { out.textContent += t + ';'; };\n"
      + "document.querySelector('#q').addEventListener('input', e => say('input ' + e.target.value));\n"
      + "document.querySelector('#s').addEventListener('change', e => say('change ' + e.target.value));\n"
      + "document.querySelector('#c').addEventListener('change', e => say('checked ' + e.target.checked));\n"
      + "document.querySelector('#b').addEventListener('click', () => { say('click'); setTimeout(() => say('later'), 50); });\n"
      + "document.addEventListener('keydown', e => say('key ' + e.key));";
    const steps: WebStep[] = [
      { do: 'input', selector: '#q', value: '海' }, { do: 'select', selector: '#s', value: 'b' }, { do: 'check', selector: '#c', checked: true }, { do: 'check', selector: '#c', checked: true },
      { do: 'key', selector: '#q', key: 'Escape' }, { check: 'focus', selector: '#q', label: 'focus on the field' },
      { do: 'key', selector: '#b', key: 'Enter' }, { check: 'text', selector: '#out', text: 'input 海;change b;checked true;key Escape;key Enter;click;', label: 'before the timer' },
      { do: 'wait', ms: 120 }, { check: 'text', selector: '#out', text: 'later;', match: 'includes', label: 'after the timer' },
      { check: 'value', selector: '#s', value: 'b', label: 'selected' }, { check: 'focus', selector: '#q', label: 'focus moved' }, { do: 'click', selector: '#missing' }, { check: 'count', selector: 'p', count: 1, label: 'after a failed action' },
    ];
    const r = await page({ html, js }, steps);
    const shown = judge(steps, r.results);
    expect(shown.map(s => s.ok)).toEqual([true, true, true, true, false, true]);
    expect(shown[4].message).toBe('目前的焦點在 <button#b>。');
    // The check after an action that found nothing still runs; an earlier failed action explains a later failed check.
    expect(r.results.at(-2)).toEqual({ ok: false, missing: true });
    expect(judge([{ do: 'click', selector: '#missing' }, { check: 'count', selector: 'p', count: 9, label: 'x' }], [{ ok: false, missing: true }, { ok: false, actual: '1' }])[0].message)
      .toBe('無法點擊 `#missing`：頁面上找不到這個元素。');
  });
  inBrowser('records console output in order, with values shown the way a console shows them, and uncaught errors', async () => {
    const js = "console.log('a', 1, true, null, undefined);\nconsole.log([1, 'x'], { k: [2] });\nconsole.warn('careful');\nconsole.error('bad');\nconsole.log(document.querySelector('p'));\n"
      + "const o = {}; o.self = o; console.log(o);\nPromise.resolve().then(() => console.log('micro'));\nsetTimeout(() => console.log('macro'), 0);\nconsole.log('sync');\nundefinedFunction();";
    const steps: WebStep[] = [{ do: 'wait', ms: 30 }, { check: 'console', lines: ['sync', 'micro', 'macro'], match: 'includes', label: 'order' }, { check: 'console', lines: ['a 1 true null undefined'], label: 'not all' }];
    const r = await page({ html: '<p id="x" class="y">p</p>', js }, steps);
    expect(r.console.slice(0, 7)).toEqual([
      { kind: 'log', text: 'a 1 true null undefined' }, { kind: 'log', text: '[1,"x"] {"k":[2]}' }, { kind: 'warn', text: 'careful' }, { kind: 'error', text: 'bad' },
      { kind: 'log', text: '<p#x.y>' }, { kind: 'log', text: '{"self":"[Circular]"}' }, { kind: 'log', text: 'sync' }]);
    expect(r.console[7]).toMatchObject({ kind: 'error' });
    expect(r.console[7].text).toMatch(/^Uncaught ReferenceError: undefinedFunction/);
    expect(r.console.slice(8).map(l => l.text)).toEqual(['micro', 'macro']);
    expect(r.results.slice(1).map(x => x.ok)).toEqual([true, false]);
  });
  inBrowser('an uncaught error or rejection is the page\'s own: shown in its console, never reported against the page that hosts the frame', async () => {
    const before = browser!.hostErrors().length;
    const r = await page({ html: '<p>x</p>', js: "Promise.reject(new Error('later'));\nsetTimeout(() => { throw new TypeError('in a timer'); }, 0);\nmissing();" }, [{ do: 'wait', ms: 50 }, { check: 'count', selector: 'p', count: 1, label: 'p' }]);
    expect(r.console.map(l => l.kind)).toEqual(['error', 'error', 'error']);
    // W1: an error in script.js carries its line in that file.
    expect(r.console.map(l => l.text).sort()).toEqual(['Uncaught (in promise) Error: later', 'Uncaught ReferenceError: missing is not defined（script.js 第 3 行）', 'Uncaught TypeError: in a timer（script.js 第 2 行）']);
    expect(browser!.hostErrors().slice(before)).toEqual([]);
  });
  inBrowser('a link is recorded, never followed; a fragment link scrolls on the same page', async () => {
    const html = '<a id="out" href="https://example.com/next" target="_blank">外部</a> <a id="in" href="#bottom">往下</a><div style="height:2000px"></div><p id="bottom">底</p>';
    const steps: WebStep[] = [{ do: 'click', selector: '#out' }, { check: 'navigated', href: 'https://example.com/next', label: 'n1' }, { check: 'count', selector: '#bottom', count: 1, label: 'still here' },
      { do: 'click', selector: '#in' }, { check: 'navigated', href: '#bottom', label: 'n2' }, { check: 'navigated', href: '#top', label: 'n3' }, { check: 'box', selector: '#bottom', measure: 'top', value: 2000, tolerance: 60, label: 'document position' }];
    const r = await page({ html, css: 'body{margin:0}' }, steps);
    expect(judge(steps, r.results).map(s => s.ok)).toEqual([true, true, true, false, true]);
    expect(r.navigations).toEqual([{ href: 'https://example.com/next', target: '_blank', text: '外部' }, { href: '#bottom', target: '', text: '往下' }]);
  });
  inBrowser('a form submission is recorded with its data after native validation, and never leaves the page', async () => {
    const html = '<form id="f" action="/signup" method="post"><input name="email" type="email" required><input name="plan" type="radio" value="free" checked><input name="plan" type="radio" value="pro"><button id="send" name="via" value="button">送出</button></form>';
    const steps: WebStep[] = [
      { do: 'click', selector: '#send' }, { check: 'submitted', count: 0, label: 'empty required field: not submitted' }, { check: 'count', selector: 'input:invalid', count: 1, label: 'the field is invalid' },
      { do: 'input', selector: '[name=email]', value: 'not-an-email' }, { do: 'submit', selector: '#f' }, { check: 'submitted', count: 0, label: 'wrong format: not submitted' },
      { do: 'input', selector: '[name=email]', value: 'a@example.com' }, { do: 'click', selector: '#send' }, { check: 'submitted', count: 1, label: 'submitted once' },
      { check: 'submitted', data: { email: 'a@example.com', plan: 'free', via: 'button' }, label: 'with the data' }, { check: 'submitted', data: { email: 'a@example.com' }, label: 'not only the email' },
      { do: 'key', selector: '[name=email]', key: 'Enter' }, { check: 'submitted', count: 2, label: 'Enter submits too' }, { check: 'count', selector: '#f', count: 1, label: 'still on the page' },
    ];
    const r = await page({ html }, steps);
    expect(judge(steps, r.results).map(s => s.ok)).toEqual([true, true, true, true, true, false, true, true]);
    expect(r.submissions[0]).toEqual({ form: '<form#f>', handled: false, method: 'post', action: '/signup', data: [['email', 'a@example.com'], ['plan', 'free'], ['via', 'button']] });
  });
});

describe('layout checks for positioning (WEB-2)', () => {
  inBrowser('hit says what is drawn on top; scroll moves the page or a box; box can measure from the viewport', async () => {
    const html = '<header id="bar">bar</header><div id="a"></div><div id="b"><span id="inner">x</span></div><div id="tall"></div><div id="pane"><div id="long"></div></div>';
    const css = 'body { margin: 0; } #bar { position: sticky; top: 0; height: 40px; background: #eee; z-index: 3; }'
      + '#a, #b { position: absolute; width: 100px; height: 100px; } #a { left: 0; top: 60px; background: red; z-index: 2; } #b { left: 50px; top: 110px; background: blue; z-index: 1; }'
      + '#inner { display: block; width: 100px; height: 100px; } #tall { height: 1500px; } #pane { position: absolute; left: 300px; top: 60px; width: 100px; height: 100px; overflow: auto; } #long { height: 500px; }';
    const steps: WebStep[] = [
      { check: 'hit', selector: '#a', top: '#a', label: 'a is on top at its own centre' },
      { check: 'hit', selector: '#b', top: '#b', label: 'b at its centre (through its child)' },
      { check: 'hit', selector: '#b', top: '#a', label: 'not a' },
      { check: 'box', selector: '#bar', measure: 'top', value: 0, label: 'bar at the top of the page' },
      { do: 'scroll', selector: ':page', top: 300 },
      { check: 'box', selector: '#bar', measure: 'top', value: 300, label: 'sticky: 300 down the page' },
      { check: 'box', selector: '#bar', measure: 'top', value: 0, from: ':viewport', label: 'sticky: still at the top of the viewport' },
      { check: 'box', selector: '#a', measure: 'top', value: -240, from: ':viewport', label: 'a scrolled up out of view' },
      { check: 'hit', selector: '#a', top: '#a', label: 'a is off screen now' },
      { do: 'scroll', selector: '#pane', top: 120 },
      { check: 'box', selector: '#long', measure: 'top', value: -120, from: '#pane', label: 'the pane scrolled its content' },
      { do: 'scroll', selector: '#nope', top: 1 }, { check: 'hit', selector: '#b', top: '#nope', label: 'missing top' },
    ];
    const r = await page({ html, css }, steps);
    const shown = judge(steps, r.results);
    expect(shown.map(s => s.ok)).toEqual([true, true, false, true, true, true, true, false, true, false]);
    expect(shown[2].message).toBe('`#b` 的中心點上，畫在最上面的是 <span#inner>。');
    expect(shown[7].message).toBe('`#a` 的中心點不在畫面內。');
    expect(shown[9].message).toBe('無法把 `#nope` 往下捲到 1px：頁面上找不到這個元素。');
  });
});

describe('scripts, timers and events (WEB-3: W1 and W2)', () => {
  inBrowser('a script runs where the page loads it: in the head it finds no body, deferred or as a module it finds the whole document', async () => {
    const page_ = (script: string) => `<!DOCTYPE html><html><head><title>T</title>${script}</head><body><p id="p">x</p></body></html>`;
    const js = "console.log(document.body ? 'body: ' + document.querySelectorAll('p').length : 'no body yet');";
    expect((await page({ html: page_('<script src="script.js"></script>'), js })).console).toEqual([{ kind: 'log', text: 'no body yet' }]);
    expect((await page({ html: page_('<script src="script.js" defer></script>'), js })).console).toEqual([{ kind: 'log', text: 'body: 1' }]);
    expect((await page({ html: page_('<script type="module" src="script.js"></script>'), js })).console).toEqual([{ kind: 'log', text: 'body: 1' }]);
    // The classic mistake and its error, with the line in script.js.
    const broken = await page({ html: page_('<script src="script.js"></script>'), js: "const p = document.querySelector('#p');\np.textContent = 'y';" });
    expect(broken.console).toHaveLength(1);
    expect(broken.console[0].text).toMatch(/^Uncaught TypeError: .*（script\.js 第 2 行）$/);
  });
  inBrowser('a check runs on a virtual clock: timers fire in time order without real waiting, intervals repeat, cleared timers never fire', async () => {
    const js = "console.log('start');\nsetTimeout(() => console.log('t500'), 500);\nsetTimeout(() => console.log('t100'), 100);\nsetTimeout(() => console.log('t0'), 0);\n"
      + "Promise.resolve().then(() => console.log('micro'));\nconst gone = setTimeout(() => console.log('never'), 50);\nclearTimeout(gone);\n"
      + "let n = 0;\nconst every = setInterval(() => { console.log('tick ' + (++n)); if (n === 3) clearInterval(every); }, 1000);\n"
      + "setTimeout(() => { console.log('t100 again'); setTimeout(() => console.log('nested'), 10); }, 100);\nconsole.log('end');";
    const steps: WebStep[] = [
      { check: 'console', lines: ['start', 'end', 'micro', 't0'], label: 'zero-delay timers have fired when the page is first looked at' },
      { do: 'wait', ms: 100 }, { check: 'console', lines: ['start', 'end', 'micro', 't0', 't100', 't100 again'], label: 'same time: in the order they were set' },
      { do: 'wait', ms: 400 }, { check: 'console', lines: ['nested', 't500'], match: 'includes', label: 'a timer set by a timer' },
      { do: 'wait', ms: 9500 }, { check: 'console', lines: ['start', 'end', 'micro', 't0', 't100', 't100 again', 'nested', 't500', 'tick 1', 'tick 2', 'tick 3'], label: 'the interval ran three times and stopped' },
    ];
    const before = Date.now();
    const r = await page({ html: '<p>x</p>', js }, steps);
    expect(r.results.filter((_, i) => i % 2 === 0).map(x => x.ok)).toEqual([true, true, true, true]);
    // Ten virtual seconds in well under two real ones.
    expect(Date.now() - before).toBeLessThan(2000);
  });
  inBrowser('async functions and timers interleave as in a browser; an awaited timer resumes when the clock reaches it', async () => {
    const js = "const sleep = ms => new Promise(resolve => setTimeout(resolve, ms));\nasync function load() {\n  console.log('loading');\n  await sleep(300);\n  console.log('loaded');\n  return 42;\n}\n"
      + "load().then(v => { document.querySelector('#out').textContent = String(v); });\nconsole.log('after call');";
    const steps: WebStep[] = [{ check: 'console', lines: ['loading', 'after call'], label: 'before' }, { check: 'text', selector: '#out', text: '', label: 'empty' },
      { do: 'wait', ms: 299 }, { check: 'text', selector: '#out', text: '', label: 'not yet' }, { do: 'wait', ms: 1 }, { check: 'text', selector: '#out', text: '42', label: 'resolved' },
      { check: 'console', lines: ['loading', 'after call', 'loaded'], label: 'order' }];
    const r = await page({ html: '<p id="out"></p>', js }, steps);
    expect(judge(steps, r.results).map(s => s.ok)).toEqual([true, true, true, true, true]);
  });
  inBrowser('dispatch fires any event on an element: it bubbles to a delegating listener, and mouseenter does not', async () => {
    const js = "const log = [];\ndocument.querySelector('#list').addEventListener('mouseover', e => log.push('over ' + e.target.id));\n"
      + "document.querySelector('#list').addEventListener('mouseenter', e => log.push('enter ' + e.target.id));\ndocument.querySelector('#list').addEventListener('dblclick', e => log.push('dbl ' + e.target.id));\n"
      + "document.addEventListener('saved', e => { log.push('saved'); document.querySelector('#out').textContent = log.join(', '); });";
    const steps: WebStep[] = [{ do: 'dispatch', selector: '#a', event: 'mouseover' }, { do: 'dispatch', selector: '#a', event: 'mouseenter' }, { do: 'dispatch', selector: '#b', event: 'dblclick' },
      { do: 'dispatch', selector: '#b', event: 'saved' }, { check: 'text', selector: '#out', text: 'over a, dbl b, saved', label: 'delegated' }];
    expect((await page({ html: '<ul id="list"><li id="a">a</li><li id="b">b</li></ul><p id="out"></p>', js }, steps)).results[4].ok).toBe(true);
  });
});

describe('the pretend server and storage (WEB-4: W3 and W4)', () => {
  const api = [
    { path: '/api/books', body: [{ id: 1, title: '海龜的一年' }, { id: 2, title: '潮汐表' }], delay: 300 },
    { path: '/api/books', method: 'POST' as const, status: 201, body: { id: 3 } },
    { path: '/api/members/9', status: 404, body: { error: '找不到會員' } },
    { path: '/api/down', fail: true },
    { path: '/hello.txt', body: '你好' },
    { path: '/api/empty', status: 204 },
  ];
  inBrowser('fetch is answered from the routes after their delay on the page\'s clock; statuses, JSON, text, 404 and a network error behave as in a browser', async () => {
    const js = "const out = document.querySelector('#out');\nconst say = t => { out.textContent += t + ';'; };\n"
      + "async function go() {\n  const res = await fetch('/api/books?sort=title');\n  say(res.status + ' ' + res.ok + ' ' + res.headers.get('content-type'));\n  const books = await res.json();\n  say(books.map(b => b.title).join('+'));\n"
      + "  const missing = await fetch('/api/members/9');\n  say(missing.status + ' ' + missing.ok + ' ' + (await missing.json()).error);\n  say((await (await fetch('/nowhere')).json()).error);\n"
      + "  say(await (await fetch('/hello.txt')).text());\n  say(String((await fetch('/api/empty')).status));\n"
      + "  const made = await fetch('/api/books', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ title: '新書' }) });\n  say(made.status + ' ' + (await made.json()).id);\n"
      + "  try { await fetch('/api/down'); } catch (e) { say(e.name); }\n}\ngo();";
    const steps: WebStep[] = [
      { check: 'text', selector: '#out', text: '', label: 'nothing before the first answer' }, { do: 'wait', ms: 299 }, { check: 'text', selector: '#out', text: '', label: 'not at 299 ms' },
      { do: 'wait', ms: 1 }, { check: 'text', selector: '#out', text: '200 true application/json;海龜的一年+潮汐表;', label: 'the first answer at 300 ms' },
      { do: 'wait', ms: 2000 }, { check: 'text', selector: '#out', text: '200 true application/json;海龜的一年+潮汐表;404 false 找不到會員;Not Found;你好;204;201 3;TypeError;', label: 'everything' },
      { check: 'request', path: '/api/books', label: 'asked for the books' }, { check: 'request', path: '/api/books?sort=title', count: 1, label: 'once, with the query' },
      { check: 'request', path: '/api/books', method: 'POST', body: { title: '新書' }, label: 'posted the new book' }, { check: 'request', path: '/api/books', method: 'POST', body: { title: '別的' }, label: 'not another body' },
      { check: 'request', path: '/api/loans', label: 'never asked for loans' }, { check: 'request', path: '/api/books', method: 'DELETE', count: 0, label: 'deleted nothing' },
    ];
    const r = await page({ html: '<p id="out"></p>', js }, steps, { api });
    const shown = judge(steps, r.results);
    expect(shown.map(s => s.ok)).toEqual([true, true, true, true, true, true, true, false, false, true]);
    expect(shown[7].message).toBe('最後一次 POST /api/books 送出的內容是 {"title":"新書"}。');
    expect(shown[8].message).toMatch(/^頁面目前送出的請求：GET \/api\/books\?sort=title, GET \/api\/members\/9, /);
    // A GET cannot carry a body: as in a browser, fetch rejects and nothing is sent.
    const getBody = await page({ html: '<p id="out"></p>', js: "fetch('/api/books', { body: 'x' }).then(() => 'sent', e => e.name).then(t => { document.querySelector('#out').textContent = t; });" },
      [{ do: 'wait', ms: 500 }, { check: 'text', selector: '#out', text: 'TypeError', label: 'rejected' }, { check: 'request', path: '/api/books', count: 0, label: 'nothing sent' }], { api });
    expect(getBody.results.slice(1).map(x => x.ok)).toEqual([true, true]);
    expect(r.requests.map(q => `${q.method} ${q.path} ${q.status}`)).toEqual(['GET /api/books?sort=title 200', 'GET /api/members/9 404', 'GET /nowhere 404', 'GET /hello.txt 200', 'GET /api/empty 204', 'POST /api/books 201', 'GET /api/down -1']);
    expect(r.console).toEqual([]);
  });
  inBrowser('localStorage, sessionStorage and cookies are the page\'s own, start from what an earlier visit left, and can be checked', async () => {
    const js = "const visits = Number(localStorage.getItem('visits') || '0') + 1;\nlocalStorage.setItem('visits', String(visits));\nlocalStorage.setItem('prefs', JSON.stringify({ theme: 'dark' }));\nlocalStorage.removeItem('old');\n"
      + "sessionStorage.setItem('tab', 'a');\ndocument.cookie = 'lang=zh-Hant; max-age=3600; path=/';\ndocument.cookie = 'gone=1; max-age=0';\ndocument.cookie = 'secret=x; HttpOnly';\n"
      + "document.querySelector('#out').textContent = [visits, localStorage.length, localStorage.key(0), document.cookie].join(' | ');";
    const steps: WebStep[] = [
      { check: 'text', selector: '#out', text: '4 | 2 | visits | sid=abc; lang=zh-Hant', label: 'what the page read and wrote' },
      { check: 'storage', key: 'visits', value: '4', label: 's1' }, { check: 'storage', key: 'prefs', label: 's2' }, { check: 'storage', key: 'old', match: 'absent', label: 's3' },
      { check: 'storage', key: 'tab', value: 'a', area: 'session', label: 's4' }, { check: 'storage', key: 'visits', value: '1', label: 's5' }, { check: 'storage', key: 'nope', label: 's6' },
      { check: 'cookie', name: 'lang', value: 'zh-Hant', label: 'c1' }, { check: 'cookie', name: 'gone', match: 'absent', label: 'c2' }, { check: 'cookie', name: 'secret', match: 'absent', label: 'c3' }, { check: 'cookie', name: 'sid', value: 'x', label: 'c4' },
    ];
    const r = await page({ html: '<p id="out"></p>', js }, steps, { storage: { visits: '3', old: 'x' }, cookies: { sid: 'abc', gone: '1' } });
    const shown = judge(steps, r.results);
    expect(shown.map(s => s.ok)).toEqual([true, true, true, true, true, false, false, true, true, true, false]);
    expect(shown[5].message).toBe('localStorage 的 visits 目前是「4」。');
    expect(shown[6].message).toBe('localStorage 裡沒有 nope。');
    expect(shown[10].message).toBe('Cookie sid 目前是「abc」。');
    expect(r.storage).toEqual({ local: { visits: '4', prefs: '{"theme":"dark"}' }, session: { tab: 'a' }, cookies: { sid: 'abc', lang: 'zh-Hant' } });
    // A first visit starts empty.
    expect((await page({ html: '<p id="out"></p>', js }, [{ check: 'storage', key: 'visits', value: '1', label: 'first visit' }])).results[0].ok).toBe(true);
  });
});

describe('an AbortSignal on the pretend server (FE-3)', () => {
  // As in a browser: a signal already aborted rejects at once (nothing is sent); an abort while the answer is pending
  // rejects with the signal's reason and the answer never comes, while the request, sent, still counts.
  const run = (files: WebFiles, steps: WebStep[], setup?: WebSetup) => browser!.run({ files, steps, viewport: WEB_VIEWPORT, setup });
  const shown = (steps: WebStep[], r: WebRun) => judge(steps, r.results).map(x => [x.label, x.ok, x.message]);
  const allPass = (steps: WebStep[], r: WebRun) => expect(shown(steps, r)).toEqual(steps.filter(s => 'check' in s).map(x => [(x as { label: string }).label, true, '']));
  const log = "const log = (what) => (x) => console.log(what + ': ' + (x && x.name ? x.name + ' ' + (x instanceof DOMException) : typeof x === 'string' ? x : x.status));\n";
  inBrowser('a signal that is already aborted rejects at once with an AbortError (or the reason given), and nothing is sent', async () => {
    const js = log + "const a = new AbortController();\na.abort();\nfetch('/api/x', { signal: a.signal }).then(log('a answered'), log('a'));\nconst b = new AbortController();\nb.abort('stop');\nfetch('/api/x', { signal: b.signal }).then(log('b answered'), log('b'));\nfetch('/api/x', { signal: new AbortController().signal }).then(log('c answered'), log('c'));\nfetch('/api/x').then(log('d answered'), log('d'));";
    const steps: WebStep[] = [
      { check: 'console', lines: ['a: AbortError true', 'b: stop'], label: 'both rejected before any wait' },
      { do: 'wait', ms: 500 },
      { check: 'console', lines: ['a: AbortError true', 'b: stop', 'c answered: 200', 'd answered: 200'], label: 'a signal not aborted, or none, changes nothing' },
      { check: 'request', path: '/api/x', count: 2, label: 'only the two that were not aborted were sent' },
    ];
    allPass(steps, await run({ html: '<p>x</p>', js }, steps, { api: [{ path: '/api/x', body: { ok: true } }] }));
  });
  inBrowser('an abort while the answer is pending rejects at once; the answer never comes; the request, sent, still counts and shows as canceled', async () => {
    const js = log + "const c = new AbortController();\nfetch('/api/slow', { signal: c.signal }).then(log('answered'), log('slow'));\nsetTimeout(() => c.abort(), 100);\nsetTimeout(() => c.abort(), 900);";
    const steps: WebStep[] = [
      { do: 'wait', ms: 100 },
      { check: 'console', lines: ['slow: AbortError true'], label: 'rejected when aborted' },
      { do: 'wait', ms: 2000 },
      { check: 'console', lines: ['slow: AbortError true'], label: 'and never answered' },
      { check: 'request', path: '/api/slow', count: 1, label: 'the request was sent' },
    ];
    const r = await run({ html: '<p>x</p>', js }, steps, { api: [{ path: '/api/slow', body: { ok: true }, delay: 500 }] });
    allPass(steps, r);
    expect(r.requests).toEqual([{ method: 'GET', path: '/api/slow', body: '', status: -2 }]);
    // An abort after the answer came changes nothing (reading the body is not affected either).
    const late = await run({ html: '<p>x</p>', js: log + "const c = new AbortController();\nfetch('/api/x', { signal: c.signal }).then(r => { c.abort(); return r.json(); }).then(log('body'), log('late'));" },
      [{ do: 'wait', ms: 300 }, { check: 'console', lines: ['body: ok'], label: 'the body is read' }], { api: [{ path: '/api/x', body: { status: 'ok' } }] });
    expect(late.results[1].ok).toBe(true);
    expect(late.requests.map(q => q.status)).toEqual([200]);
  });
  inBrowser('sw.js passes the page\'s signal on: an abort reaches the request the worker sent', async () => {
    const js = log + "const c = new AbortController();\nfetch('/api/slow', { signal: c.signal }).then(log('answered'), log('page'));\nsetTimeout(() => c.abort(), 100);";
    const sw = "self.addEventListener('fetch', (event) => {\n  event.respondWith(fetch(event.request));\n});";
    const steps: WebStep[] = [{ do: 'wait', ms: 2000 }, { check: 'console', lines: ['page: AbortError true'], label: 'the page sees the abort' }, { check: 'request', path: '/api/slow', count: 1, label: 'sent once, by the worker' }, { check: 'worker', state: 'active', controlling: true, label: 'through the worker' }];
    const r = await run({ html: '<p>x</p>', js, sw }, steps, { worker: true, api: [{ path: '/api/slow', body: { ok: true }, delay: 500 }] });
    allPass(steps, r);
    expect(r.requests.map(q => q.status)).toEqual([-2]);
  });
  inBrowser('a race in a React effect, fixed with AbortController in the cleanup: the slow first answer is aborted, the fast second one is shown (and without the fix, the slow one wins)', async () => {
    const app = (cleanup: boolean) => [
      "import { useEffect, useState } from 'react';",
      '',
      'export default function App() {',
      "  const [category, setCategory] = useState('fruit');",
      '  const [items, setItems] = useState<string[] | null>(null);',
      '  useEffect(() => {',
      '    const controller = new AbortController();',
      '    setItems(null);',
      "    fetch('/api/items?c=' + category, { signal: controller.signal })",
      '      .then(r => r.json())',
      '      .then((data: string[]) => setItems(data))',
      "      .catch((e: Error) => { if (e.name !== 'AbortError') throw e; });",
      cleanup ? '    return () => controller.abort();' : '    return () => {};',
      '  }, [category]);',
      '  return <>',
      "    <button onClick={() => setCategory('veg')}>蔬菜</button>",
      '    <ul>{items ? items.map(i => <li key={i}>{i}</li>) : <li>載入中…</li>}</ul>',
      '  </>;',
      '}'].join('\n');
    const files = (cleanup: boolean): WebFiles => ({ html: '<div id="root"></div><script type="module" src="main.tsx"></script>', modules: { 'App.tsx': app(cleanup),
      'main.tsx': "import { createRoot } from 'react-dom/client';\nimport App from './App';\n\ncreateRoot(document.getElementById('root')!).render(<App />);" } });
    const setup: WebSetup = { api: [{ path: '/api/items?c=fruit', body: ['蘋果', '香蕉'], delay: 1000 }, { path: '/api/items?c=veg', body: ['菠菜'], delay: 100 }] };
    const steps: WebStep[] = [
      { check: 'text', selector: 'ul', text: '載入中…', label: 'loading the fruit' },
      { do: 'click', selector: 'button' }, { do: 'wait', ms: 200 },
      { check: 'text', selector: 'ul', text: '菠菜', label: 'the vegetables came first' },
      { do: 'wait', ms: 2000 },
      { check: 'text', selector: 'ul', text: '菠菜', label: 'and the slow fruit answer never replaces them' },
      { check: 'request', path: '/api/items', count: 2, label: 'both requests were sent' },
    ];
    for (let i = 0; i < 3; i++) {
      const r = await run(files(true), steps, setup);
      allPass(steps, r);
      expect(r.requests.map(q => [q.path, q.status])).toEqual([['/api/items?c=fruit', -2], ['/api/items?c=veg', 200]]);
      expect(r.console.filter(l => l.kind === 'error')).toEqual([]);
      // Without the cleanup the race is lost: the slow answer arrives last and wins.
      const raced = await run(files(false), steps, setup);
      expect(shown(steps, raced).map(x => x[1])).toEqual([true, true, false, true]);
      expect(raced.requests.map(q => q.status)).toEqual([200, 200]);
    }
  }, 60_000);
});

describe('accessibility checks (WEB-4: W5)', () => {
  inBrowser('name reads an element\'s accessible name and role its role, explicit or implied by the tag', async () => {
    const html = '<header id="top"><nav id="n1" aria-label="主選單"><a id="home" href="/">首頁</a></nav></header>'
      + '<main><h1 id="h">借書<span aria-hidden="true">★</span></h1><button id="b1"><img src="data:," alt="搜尋"></button><button id="b2"><span aria-hidden="true">✕</span></button><button id="b3" aria-label="關閉視窗">✕</button>'
      + '<div id="fake" onclick="go()">假按鈕</div><div id="made" role="button" tabindex="0">自製按鈕</div><a id="noref">不是連結</a>'
      + '<label for="q">書名</label><input id="q" type="search"><input id="agree" type="checkbox" aria-labelledby="t1 t2"><span id="t1">我同意</span><span id="t2">借閱規則</span>'
      + '<img id="deco" src="data:," alt=""><img id="pic" src="data:," alt="燈塔" title="不會用到"><fieldset id="fs"><legend>取書地點</legend></fieldset><section id="s1"><h2>無名</h2></section><section id="s2" aria-label="最新消息"></section>'
      + '<article><header id="inner">文章頁首</header></article><input id="t" title="電話"></main><footer id="foot">頁尾</footer>';
    const steps: WebStep[] = [
      { check: 'name', selector: '#home', text: '首頁', label: 'n' }, { check: 'name', selector: '#n1', text: '主選單', label: 'n' }, { check: 'name', selector: '#h', text: '借書', label: 'n' },
      { check: 'name', selector: '#b1', text: '搜尋', label: 'n' }, { check: 'name', selector: '#b2', text: '關閉', label: 'empty' }, { check: 'name', selector: '#b3', text: '關閉視窗', label: 'n' },
      { check: 'name', selector: '#q', text: '書名', label: 'n' }, { check: 'name', selector: '#agree', text: '我同意 借閱規則', label: 'n' }, { check: 'name', selector: '#pic', text: '燈塔', label: 'n' },
      { check: 'name', selector: '#fs', text: '取書地點', label: 'n' }, { check: 'name', selector: '#t', text: '電話', label: 'title as a last resort' }, { check: 'name', selector: '#made', text: '自製', match: 'includes', label: 'n' },
      { check: 'role', selector: '#home', role: 'link', label: 'r' }, { check: 'role', selector: '#noref', role: 'link', label: 'no href' }, { check: 'role', selector: '#b1', role: 'button', label: 'r' },
      { check: 'role', selector: '#fake', role: 'button', label: 'a div is not a button' }, { check: 'role', selector: '#made', role: 'button', label: 'r' }, { check: 'role', selector: '#q', role: 'searchbox', label: 'r' },
      { check: 'role', selector: '#agree', role: 'checkbox', label: 'r' }, { check: 'role', selector: '#deco', role: 'presentation', label: 'r' }, { check: 'role', selector: '#top', role: 'banner', label: 'r' },
      { check: 'role', selector: '#inner', role: 'banner', label: 'a header inside an article is not the banner' }, { check: 'role', selector: '#foot', role: 'contentinfo', label: 'r' },
      { check: 'role', selector: '#s1', role: 'region', label: 'an unnamed section is no landmark' }, { check: 'role', selector: '#s2', role: 'region', label: 'r' }, { check: 'role', selector: '#h', role: 'heading', label: 'r' },
    ];
    const r = await page({ html }, steps);
    const shown = judge(steps, r.results);
    expect(shown.filter(s => !s.ok).map(s => s.label)).toEqual(['empty', 'no href', 'a div is not a button', 'a header inside an article is not the banner', 'an unnamed section is no landmark']);
    expect(shown.find(s => s.label === 'empty')!.message).toBe('`#b2` 沒有無障礙名稱（螢幕閱讀器唸不出它是什麼）。');
    expect(shown.find(s => s.label === 'a div is not a button')!.message).toBe('`#fake` 目前的角色是 generic。');
    expect(shown.find(s => s.label === 'no href')!.message).toBe('`#noref` 目前的角色是 generic。');
  });
  inBrowser('tab moves focus in tab order: positive tabindex first, then the document; skipped elements are skipped; a page can trap it', async () => {
    const html = '<a id="a" href="#x">a</a><button id="b">b</button><button id="off" disabled>off</button><div id="div">div</div><div id="t0" tabindex="0">t0</div><span id="tm" tabindex="-1">tm</span>'
      + '<input id="hid" type="hidden"><input id="gone" style="display:none"><input id="r1" type="radio" name="g"><input id="r2" type="radio" name="g" checked><input id="first" tabindex="2"><input id="second" tabindex="5"><select id="sel"><option>1</option></select>';
    const order: string[] = [];
    const steps: WebStep[] = [];
    for (const id of ['first', 'second', 'a', 'b', 't0', 'r2', 'sel']) { steps.push({ do: 'tab' }, { check: 'focus', selector: `#${id}`, label: id }); order.push(id); }
    steps.push({ do: 'tab', shift: true }, { check: 'focus', selector: '#r2', label: 'back' }, { do: 'tab', shift: true }, { check: 'focus', selector: '#t0', label: 'back again' });
    const r = await page({ html }, steps);
    expect(judge(steps, r.results).map(s => [s.label, s.ok])).toEqual([...order.map(id => [id, true]), ['back', true], ['back again', true]]);
    // A dialog that keeps focus inside: the page handles Tab itself.
    const trap = '<button id="open">開啟</button><div id="dlg" role="dialog" aria-label="確認"><button id="yes">確定</button><button id="no">取消</button></div><button id="after">之後</button>';
    const js = "const dlg = document.querySelector('#dlg');\ndlg.addEventListener('keydown', e => {\n  if (e.key !== 'Tab') return;\n  const items = dlg.querySelectorAll('button');\n  const last = items[items.length - 1];\n"
      + "  if (!e.shiftKey && document.activeElement === last) { e.preventDefault(); items[0].focus(); }\n  else if (e.shiftKey && document.activeElement === items[0]) { e.preventDefault(); last.focus(); }\n});";
    const trapped: WebStep[] = [{ do: 'click', selector: '#yes' }, { do: 'tab' }, { check: 'focus', selector: '#no', label: 'next in the dialog' }, { do: 'tab' }, { check: 'focus', selector: '#yes', label: 'wrapped to the first' },
      { do: 'tab', shift: true }, { check: 'focus', selector: '#no', label: 'and back to the last' }];
    expect(judge(trapped, (await page({ html: trap, js }, trapped)).results).map(s => s.ok)).toEqual([true, true, true]);
    const free: WebStep[] = [{ do: 'click', selector: '#no' }, { do: 'tab' }, { check: 'focus', selector: '#after', label: 'without the trap focus leaves' }];
    expect(judge(free, (await page({ html: trap }, free)).results)[0].ok).toBe(true);
  });
});

describe('viewports (RWD-0)', () => {
  inBrowser('resize lays the same page out at another width: media queries, percentages and container queries follow', async () => {
    const html = '<main><nav id="nav">nav</nav><section id="cards"><article class="card">a</article><article class="card">b</article></section></main>';
    const css = 'body { margin: 0; } #nav { height: 40px; } .card { height: 50px; } #cards { container-type: inline-size; }'
      + '@media (min-width: 700px) { main { display: grid; grid-template-columns: 200px 1fr; } }'
      + '@container (min-width: 500px) { .card { height: 80px; } }';
    const steps: WebStep[] = [
      { check: 'box', selector: '#nav', measure: 'width', value: 600, label: '600: one column' }, { check: 'box', selector: '.card', measure: 'height', value: 80, label: '600: the container is wide' },
      { do: 'resize', width: 360 }, { check: 'box', selector: '#nav', measure: 'width', value: 360, label: '360: full width' }, { check: 'box', selector: '.card', measure: 'height', value: 50, label: '360: narrow cards' },
      { check: 'style', selector: 'main', property: 'display', value: 'block', label: '360: no grid' },
      { do: 'resize', width: 1000, height: 700 }, { check: 'box', selector: '#nav', measure: 'width', value: 200, label: '1000: the sidebar column' },
      { check: 'box', selector: '#cards', measure: 'left', value: 200, label: '1000: content beside it' }, { check: 'box', selector: '#cards', measure: 'width', value: 800, label: '1000: the rest' },
      { do: 'resize', width: 720 }, { check: 'box', selector: '.card', measure: 'height', value: 80, label: '720: container 520' },
    ];
    const r = await page({ html, css }, steps);
    expect(judge(steps, r.results).map(s => [s.label, s.ok])).toEqual(steps.filter(s => 'check' in s).map(s => [(s as { label: string }).label, true]));
    // The page's own script sees the new width too.
    const seen = await page({ html: '<p id="w"></p>', js: "const show = () => { document.querySelector('#w').textContent = innerWidth + ' ' + matchMedia('(max-width: 400px)').matches; }; show(); document.querySelector('#w').addEventListener('click', show);" },
      [{ check: 'text', selector: '#w', text: '600 false', label: 'before' }, { do: 'resize', width: 320 }, { do: 'click', selector: '#w' }, { check: 'text', selector: '#w', text: '320 true', label: 'after' }]);
    expect(seen.results.filter((_, i) => i !== 1 && i !== 2).map(x => x.ok)).toEqual([true, true]);
  });
});

describe('pointers and touch targets (MOB-0: W9)', () => {
  const html = '<div id="track"><button id="knob" type="button">拖曳</button></div><p id="log"></p>';
  const css = 'body { margin: 0; } #track { position: relative; width: 300px; height: 60px; touch-action: none; } #knob { position: absolute; left: 0; top: 8px; width: 44px; height: 44px; padding: 0; border: 0; }';
  const js = `const knob = document.querySelector('#knob'), log = document.querySelector('#log');
let from = null;
knob.addEventListener('pointerdown', e => { from = { x: e.clientX, left: knob.offsetLeft }; knob.setPointerCapture(e.pointerId); log.textContent = e.pointerType + ' ' + e.isPrimary + ' ' + e.buttons; });
knob.addEventListener('pointermove', e => { if (from) knob.style.left = Math.max(0, Math.min(256, from.left + e.clientX - from.x)) + 'px'; });
knob.addEventListener('pointerup', () => { from = null; console.log('dropped at ' + knob.offsetLeft); });
knob.addEventListener('pointercancel', () => { if (from) knob.style.left = from.left + 'px'; from = null; console.log('cancelled'); });
knob.addEventListener('gotpointercapture', () => console.log('captured ' + knob.hasPointerCapture(1)));
knob.addEventListener('lostpointercapture', () => console.log('released ' + knob.hasPointerCapture(1)));`;
  inBrowser('a pointer is pressed, moved and lifted like a finger; a captured pointer keeps going to its element; a cancelled drag goes back', async () => {
    const steps: WebStep[] = [
      { do: 'pointer', selector: '#knob', type: 'down', pointerType: 'touch' }, { check: 'text', selector: '#log', text: 'touch true 1', label: 'a primary touch pointer, pressed' },
      // Aimed at the track, 150px from its left: the knob has the pointer, so the knob gets the move (22 → 150: 128px).
      { do: 'pointer', selector: '#track', type: 'move', x: 150, y: 30, pointerType: 'touch' }, { check: 'box', selector: '#knob', measure: 'left', value: 128, label: 'follows the finger' },
      { do: 'pointer', selector: '#track', type: 'move', x: 2000, y: 30, pointerType: 'touch' }, { check: 'box', selector: '#knob', measure: 'left', value: 256, label: 'stays on the track' },
      { do: 'pointer', selector: '#track', type: 'up', x: 2000, y: 30, pointerType: 'touch' },
      { check: 'console', lines: ['captured true', 'dropped at 256', 'released false'], label: 'captured, dropped, released' },
      // After the pointer is lifted a move does nothing.
      { do: 'pointer', selector: '#track', type: 'move', x: 10, y: 30 }, { check: 'box', selector: '#knob', measure: 'left', value: 256, label: 'no drag without a press' },
      // A second drag, cancelled by the system (a scroll took over): back to where it started.
      { do: 'pointer', selector: '#knob', type: 'down' }, { do: 'pointer', selector: '#track', type: 'move', x: 100, y: 30 }, { check: 'box', selector: '#knob', measure: 'left', value: 78, label: 'dragged with a mouse' },
      { do: 'pointer', selector: '#track', type: 'cancel' }, { check: 'box', selector: '#knob', measure: 'left', value: 256, label: 'the cancelled drag is undone' },
      { check: 'text', selector: '#log', text: 'mouse true 1', label: 'a mouse pointer' },
    ];
    const r = await page({ html, css, js }, steps);
    expect(judge(steps, r.results).map(x => [x.label, x.ok, x.message])).toEqual(steps.filter(x => 'check' in x).map(x => [(x as { label: string }).label, true, '']));
    expect(r.console.map(l => l.text)).toEqual(['captured true', 'dropped at 256', 'released false', 'captured true', 'cancelled', 'released false']);
  });
  inBrowser('capture needs a pressed pointer, as in a browser; a touch target is checked with at least and at most', async () => {
    // A mouse whose button is not down: no error and no capture. A finger that is no longer on the screen: an error.
    const hover = "const knob = document.querySelector('#knob'); const attempt = () => { try { knob.setPointerCapture(1); console.log('no error, captured ' + knob.hasPointerCapture(1)); } catch (e) { console.log(e.name); } }; attempt(); knob.addEventListener('lostpointercapture', () => setTimeout(attempt, 0));"
      + " knob.addEventListener('pointerdown', e => knob.setPointerCapture(e.pointerId));";
    const early = await page({ html, css, js: hover }, [{ do: 'pointer', selector: '#knob', type: 'down', pointerType: 'touch' }, { do: 'pointer', selector: '#knob', type: 'up', pointerType: 'touch' }, { do: 'wait', ms: 10 }]);
    expect(early.console.map(l => l.text)).toEqual(['no error, captured false', 'NotFoundError']);
    const steps: WebStep[] = [
      { check: 'box', selector: '#knob', measure: 'width', value: 44, op: 'min', label: 'at least 44 wide' }, { check: 'box', selector: '#knob', measure: 'height', value: 48, op: 'min', label: 'at least 48 high' },
      { check: 'box', selector: '#track', measure: 'width', value: 320, op: 'max', label: 'at most 320 wide' }, { check: 'box', selector: '#track', measure: 'width', value: 200, op: 'max', label: 'at most 200 wide' }];
    const r = await page({ html, css }, steps);
    expect(judge(steps, r.results).map(x => [x.ok, x.message])).toEqual([[true, ''], [false, '`#knob` 的高度目前是 44px，至少要 48px。'], [true, ''], [false, '`#track` 的寬度目前是 300px，最多只能 200px。']]);
  });
});

describe('animation frames (MOB-2)', () => {
  inBrowser('what a page leaves to requestAnimationFrame has run after a wait step', async () => {
    const r = await page({ html: '<button id="go" type="button">go</button><p id="out">before</p>', js: "document.querySelector('#go').addEventListener('click', () => { setTimeout(() => requestAnimationFrame(() => { document.querySelector('#out').textContent = 'after'; }), 200); });" },
      [{ do: 'click', selector: '#go' }, { do: 'wait', ms: 100 }, { check: 'text', selector: '#out', text: 'before', label: 'not yet' }, { do: 'wait', ms: 100 }, { check: 'text', selector: '#out', text: 'after', label: 'the frame ran' }]);
    expect(r.results.filter((_, i) => i === 2 || i === 4).map(x => x.ok)).toEqual([true, true]);
  });
});

describe('keys (MOB-0)', () => {
  inBrowser('a key press carries the key and its code', async () => {
    const r = await page({ html: '<input id="q"><p id="out"></p>', js: "document.querySelector('#q').addEventListener('keydown', e => { document.querySelector('#out').textContent += e.key + '/' + e.code + ' '; });" },
      [...['ArrowRight', 'Enter', ' ', 'Escape', 'a', '7', 'Home'].map(key => ({ do: 'key' as const, selector: '#q', key })), { check: 'text', selector: '#out', text: 'ArrowRight/ArrowRight Enter/Enter  /Space Escape/Escape a/KeyA 7/Digit7 Home/Home', label: 'codes' }]);
    expect(r.results.at(-1)).toMatchObject({ ok: true });
  });
});

describe('dialogs (MOB-0)', () => {
  inBrowser('what a close listener writes is there for the next check; a form with method dialog closes its dialog and is not a submission', async () => {
    const html = '<button id="open" type="button">開啟</button><p id="status">未選擇</p><dialog id="sheet" aria-label="動作"><form method="dialog"><button id="share" value="share">分享</button></form><button id="cancel" type="button">取消</button></dialog>';
    const js = "const sheet = document.querySelector('#sheet'); document.querySelector('#open').addEventListener('click', () => sheet.showModal()); document.querySelector('#cancel').addEventListener('click', () => sheet.close('cancel')); sheet.addEventListener('close', () => { document.querySelector('#status').textContent = '選了 ' + sheet.returnValue; });";
    const steps: WebStep[] = [
      { do: 'click', selector: '#open' }, { check: 'count', selector: 'dialog[open]', count: 1, label: 'open' }, { check: 'count', selector: 'dialog:modal', count: 1, label: 'modal' },
      { do: 'click', selector: '#cancel' }, { check: 'count', selector: 'dialog[open]', count: 0, label: 'closed by script' }, { check: 'text', selector: '#status', text: '選了 cancel', label: 'the close listener ran' },
      { do: 'click', selector: '#open' }, { do: 'click', selector: '#share' }, { check: 'count', selector: 'dialog[open]', count: 0, label: 'closed by its form' },
      { check: 'text', selector: '#status', text: '選了 share', label: 'the button value is the return value' }, { check: 'submitted', count: 0, label: 'nothing was sent' }, { check: 'focus', selector: '#open', label: 'focus is back on the opener' },
    ];
    for (let again = 0; again < 3; again++) {
      const r = await page({ html, js }, steps);
      expect(judge(steps, r.results).map(x => [x.label, x.ok, x.message])).toEqual(steps.filter(x => 'check' in x).map(x => [(x as { label: string }).label, true, '']));
    }
  });
});

describe('a pretend service worker (MOB-3: W10)', () => {
  const html = '<button id="load" type="button">載入菜單</button><p id="out">尚未載入</p><button id="update" type="button" hidden>更新</button>';
  const js = `navigator.serviceWorker.register('sw.js').then(reg => {
  console.log('registered');
  reg.addEventListener('updatefound', () => console.log('update found'));
  const offer = () => { if (reg.waiting) { document.querySelector('#update').hidden = false; } };
  offer();
  reg.addEventListener('updatefound', () => reg.installing.addEventListener('statechange', offer));
  document.querySelector('#update').addEventListener('click', () => reg.waiting.postMessage('SKIP_WAITING'));
});
navigator.serviceWorker.addEventListener('controllerchange', () => console.log('controller changed'));
document.querySelector('#load').addEventListener('click', async () => {
  const out = document.querySelector('#out');
  try { const response = await fetch('/api/menu'); out.textContent = (await response.json()).join('、'); } catch (error) { out.textContent = '載入失敗'; }
});`;
  const worker = (version: string) => `const CACHE = 'shell-${version}';
self.addEventListener('install', event => { event.waitUntil(caches.open(CACHE).then(cache => cache.addAll(['/api/menu']))); });
self.addEventListener('activate', event => {
  event.waitUntil(caches.keys().then(names => Promise.all(names.filter(name => name !== CACHE).map(name => caches.delete(name)))).then(() => self.clients.claim()));
});
self.addEventListener('fetch', event => { event.respondWith(caches.match(event.request).then(hit => hit || fetch(event.request))); });
self.addEventListener('message', event => { if (event.data === 'SKIP_WAITING') self.skipWaiting(); });`;
  const api = [{ path: '/api/menu', body: ['滷肉飯', '青菜'] }];
  const run = (files: WebFiles, steps: WebStep[], setup: WebSetup) => browser!.run({ files, steps, viewport: WEB_VIEWPORT, setup });
  const all = (steps: WebStep[], r: WebRun) => expect(judge(steps, r.results).map(x => [x.label, x.ok, x.message])).toEqual(steps.filter(x => 'check' in x).map(x => [(x as { label: string }).label, true, '']));
  inBrowser('a first visit installs and activates the worker; its cache then answers the page with the network away', async () => {
    const steps: WebStep[] = [
      { check: 'worker', state: 'installing', controlling: false, label: 'installing when the page has just loaded: its precache waits for the server' },
      { do: 'wait', ms: 500 }, { check: 'worker', state: 'active', controlling: true, label: 'installed, activated, and it claimed the page' },
      { check: 'cache', path: '/api/menu', name: 'shell-v1', label: 'the menu is in the cache' }, { check: 'request', path: '/api/menu', count: 1, label: 'fetched once, by the worker' },
      { do: 'network', online: false }, { do: 'click', selector: '#load' }, { do: 'wait', ms: 300 },
      { check: 'text', selector: '#out', text: '滷肉飯、青菜', label: 'answered from the cache while offline' }, { check: 'request', path: '/api/menu', count: 1, label: 'no second request reached the network' },
    ];
    const r = await run({ html, js, sw: worker('v1') }, steps, { api });
    all(steps, r);
    expect(r.console.map(l => l.text)).toEqual(['registered', 'update found', 'controller changed']);
    expect(r.worker).toEqual({ active: 'activated', waiting: false, installing: false, next: '', controlling: true, offline: true, version: 'current' });
    expect(r.caches).toEqual({ 'shell-v1': ['/api/menu'] });
  });
  inBrowser('a returning visit is controlled from the start; a new version waits until it is told to take over, then cleans the old cache', async () => {
    const steps: WebStep[] = [
      { check: 'worker', state: 'active', controlling: true, label: 'the old worker has the page' }, { do: 'wait', ms: 500 },
      { check: 'worker', state: 'waiting', controlling: true, label: 'the new version installed and waits' }, { check: 'cache', path: '/api/menu', name: 'shell-v2', label: 'it filled its own cache' },
      { check: 'cache', path: '/api/menu', name: 'shell-v1', label: 'the old cache is still there' }, { check: 'count', selector: '#update:not([hidden])', count: 1, label: 'the page offers the update' },
      { do: 'click', selector: '#update' }, { do: 'wait', ms: 100 },
      { check: 'worker', state: 'active', controlling: true, label: 'the new worker took over' }, { check: 'cache', path: '/api/menu', name: 'shell-v1', match: 'absent', label: 'and deleted the old cache' },
    ];
    const r = await run({ html, js, sw: worker('v2') }, steps, { api, worker: { previous: worker('v1') }, caches: { 'shell-v1': { '/api/menu': ['舊菜單'] } } });
    all(steps, r);
    expect(r.console.map(l => l.text)).toEqual(['registered', 'update found', 'controller changed']);
    expect(r.worker).toMatchObject({ active: 'activated', waiting: false, controlling: true });
    // The same file as the active worker's is not a new version: nothing installs.
    const same = await run({ html, js, sw: worker('v1') }, [{ do: 'wait', ms: 500 }, { check: 'worker', state: 'waiting', label: 'x' }, { do: 'click', selector: '#load' }, { do: 'wait', ms: 200 }, { check: 'text', selector: '#out', text: '舊菜單', label: 'the cached answer' }],
      { api, worker: true, caches: { 'shell-v1': { '/api/menu': ['舊菜單'] } } });
    expect(same.results.filter((_, i) => i === 1 || i === 4).map(x => x.ok)).toEqual([false, true]);
    expect(same.console.map(l => l.text)).toEqual(['registered']);
  });
  inBrowser('what a browser enforces holds here too: a body is read once, a cache keeps GET answers only, a request keeps its body, sw.js has no page', async () => {
    const page = '<button id="load" type="button">載入菜單</button><p id="out">尚未載入</p><button id="order" type="button">下單</button>';
    const script = `navigator.serviceWorker.register('sw.js').then(reg => console.log('installing at once: ' + (reg.installing ? reg.installing.state : 'none')));
document.querySelector('#load').addEventListener('click', async () => {
  const out = document.querySelector('#out');
  let response;
  try { response = await fetch('/api/menu'); } catch (error) { out.textContent = 'fetch ' + error.name; return; }
  try { out.textContent = (await response.json()).join('、'); } catch (error) { out.textContent = 'read ' + error.name; }
});
document.querySelector('#order').addEventListener('click', async () => {
  const response = await fetch('/api/orders', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ dish: '滷肉飯' }) });
  console.log('order ' + response.status + ' ' + (await response.json()).id);
});`;
    const routes: WebSetup['api'] = [...api, { method: 'POST', path: '/api/orders', status: 201, body: { id: 7 } }];
    const claim = "self.addEventListener('activate', event => event.waitUntil(self.clients.claim()));\n";
    const keep = (put: string) => `${claim}self.addEventListener('fetch', event => {
  if (event.request.method !== 'GET') return;
  event.respondWith(fetch(event.request).then(response => caches.open('data').then(cache => { cache.put(event.request, ${put}); return response; })));
});`;
    const load: WebStep[] = [{ do: 'wait', ms: 100 }, { check: 'worker', state: 'active', controlling: true, label: 'in control' }, { do: 'click', selector: '#load' }, { do: 'wait', ms: 300 }];
    // Stored without clone(): the cache took the body, and a response whose body is used fails the page's fetch.
    const usedSteps: WebStep[] = [...load, { check: 'text', selector: '#out', text: 'fetch TypeError', label: 'the body was already used' }, { check: 'cache', path: '/api/menu', name: 'data', label: 'the cache has it' }];
    const used = await run({ html: page, js: script, sw: keep('response') }, usedSteps, { api: routes });
    all(usedSteps, used);
    expect(used.console.map(l => l.text)).toEqual(['installing at once: installing']);
    const clonedSteps: WebStep[] = [...load, { check: 'text', selector: '#out', text: '滷肉飯、青菜', label: 'the page reads the original' }, { check: 'cache', path: '/api/menu', name: 'data', label: 'the cache has the copy' }];
    all(clonedSteps, await run({ html: page, js: script, sw: keep('response.clone()') }, clonedSteps, { api: routes }));
    // A POST handed on with fetch(event.request) keeps its body; a cache refuses to store its answer and never matches it.
    const posts = `${claim}self.addEventListener('fetch', event => {
  event.respondWith(fetch(event.request).then(async response => {
    if (event.request.method !== 'POST') return response;
    const cache = await caches.open('data'), hit = await cache.match(event.request);
    try { await cache.put(event.request, response.clone()); console.log('stored'); } catch (error) { console.log('put ' + error.name + ', match ' + hit); }
    return response;
  }));
});`;
    const steps: WebStep[] = [{ do: 'wait', ms: 100 }, { do: 'click', selector: '#order' }, { do: 'wait', ms: 300 },
      { check: 'request', method: 'POST', path: '/api/orders', body: { dish: '滷肉飯' }, label: 'the body went on to the server' }, { check: 'cache', path: '/api/orders', match: 'absent', label: 'nothing was stored' }];
    const posted = await run({ html: page, js: script, sw: posts }, steps, { api: routes });
    all(steps, posted);
    expect(posted.console.map(l => l.text)).toEqual(['installing at once: installing', 'put TypeError, match undefined', 'order 201 7']);
    // sw.js sees no page; only the active worker may claim; a made-up Response answers the page when the network is away.
    const apart = `self.addEventListener('install', event => {
  console.log('document ' + typeof document + ', window ' + typeof window + ', localStorage ' + typeof localStorage + ', alert ' + typeof alert + ', ' + (globalThis === self) + ' ' + location.href + ' ' + typeof globalThis.document);
  event.waitUntil(self.clients.claim().catch(error => console.log('claim ' + error.name)));
});
${claim}self.addEventListener('fetch', event => {
  event.respondWith(fetch(event.request).catch(() => new Response(JSON.stringify(['離線菜單']), { status: 200, headers: { 'Content-Type': 'application/json' } })));
});`;
    const offlineSteps: WebStep[] = [{ do: 'wait', ms: 100 }, { check: 'worker', state: 'active', controlling: true, label: 'in control' }, { do: 'network', online: false }, { do: 'click', selector: '#load' }, { do: 'wait', ms: 300 },
      { check: 'text', selector: '#out', text: '離線菜單', label: 'the fallback made in sw.js' }];
    const offline = await run({ html: page, js: script, sw: apart }, offlineSteps, { api: routes });
    all(offlineSteps, offline);
    expect(offline.console.map(l => l.text)).toEqual(['installing at once: installing', 'document undefined, window undefined, localStorage undefined, alert undefined, true https://library.example/sw.js undefined', 'claim InvalidStateError']);
    // respondWith belongs to the listener's own turn, once: after an await it throws and the request goes to the network.
    const late = `${claim}self.addEventListener('fetch', async event => { const hit = await caches.match(event.request); event.respondWith(hit || fetch(event.request)); });
self.addEventListener('fetch', event => { if (event.request.url.endsWith('/twice')) { event.respondWith(new Response('"a"')); event.respondWith(new Response('"b"')); } });`;
    const lateSteps: WebStep[] = [...load, { check: 'text', selector: '#out', text: '滷肉飯、青菜', label: 'answered by the network, not by the late respondWith' }];
    const lateRun = await run({ html: page, js: script, sw: late }, lateSteps, { api: routes, caches: { old: { '/api/menu': ['舊菜單'] } } });
    all(lateSteps, lateRun);
    expect(lateRun.console.filter(l => l.kind === 'error').map(l => l.text.includes('InvalidStateError'))).toEqual([true]);
    // Without a network sw.js cannot be fetched: a first registration fails; a visit that has a worker keeps it, and a
    // changed file is not found.
    const reg = "navigator.serviceWorker.register('sw.js').then(() => console.log('registered'), error => console.log('failed ' + error.name));";
    const first = await run({ html: page, js: reg, sw: keep('response.clone()') }, [{ do: 'wait', ms: 300 }, { check: 'worker', state: 'none', controlling: false, label: 'nothing registered' }], { api: routes, offline: true });
    expect([first.results[1].ok, first.console.map(l => l.text)]).toEqual([true, ['failed TypeError']]);
    const back = await run({ html: page, js: reg, sw: keep('response.clone()') + '\n// v2' }, [{ do: 'wait', ms: 300 }, { check: 'worker', state: 'active', controlling: true, label: 'the old worker, no new version' }],
      { api: routes, offline: true, worker: { previous: keep('response.clone()') } });
    expect([back.results[1].ok, back.console.map(l => l.text), back.worker.version, back.worker.waiting]).toEqual([true, ['registered'], 'previous', false]);
    // A staged older version whose text is this page's sw.js is the same file: no new version installs.
    const same = await run({ html: page, js: reg, sw: keep('response.clone()') }, [{ do: 'wait', ms: 300 }, { check: 'worker', state: 'waiting', label: 'x' }], { api: routes, worker: { previous: keep('response.clone()') } });
    expect([same.results[1].ok, same.worker.version, same.worker.waiting]).toEqual([false, 'current', false]);
    // A body that was read cannot be cloned or read again.
    const twice = await run({ html: page, js: "fetch('/api/menu').then(async r => { await r.json(); try { r.clone(); } catch (error) { console.log('clone ' + error.name); } try { await r.text(); } catch (error) { console.log('read ' + error.name + ' ' + r.bodyUsed); } });" },
      [{ do: 'wait', ms: 200 }], { api: routes });
    expect(twice.console.map(l => l.text)).toEqual(['clone TypeError', 'read TypeError true']);
  });
  inBrowser('without a worker the page is on its own: offline requests fail, a worker that fails to install never controls, a missing file cannot be registered', async () => {
    const alone = await run({ html, js: js.replace("navigator.serviceWorker.register('sw.js')", "navigator.serviceWorker.register('missing.js')").replace('.then(reg => {', '.catch(error => { console.log(error.name); return new Promise(() => {}); }).then(reg => {') },
      [{ do: 'click', selector: '#load' }, { do: 'wait', ms: 300 }, { check: 'text', selector: '#out', text: '載入失敗', label: 'offline' }, { check: 'worker', state: 'none', controlling: false, label: 'no worker' }], { api, offline: true });
    expect(alone.results.filter((_, i) => i >= 2).map(x => x.ok)).toEqual([true, true]);
    expect(alone.console.map(l => l.text)).toEqual(['TypeError']);
    // addAll of an address the server does not have rejects: the install fails and the worker is discarded.
    const broken = await run({ html, js, sw: worker('v1').replace("['/api/menu']", "['/api/menu', '/api/none']") }, [{ do: 'wait', ms: 500 }, { check: 'worker', state: 'none', controlling: false, label: 'discarded' }, { check: 'cache', path: '/api/menu', match: 'absent', label: 'nothing was cached' }], { api });
    expect(broken.results.slice(1).map(x => x.ok)).toEqual([true, true]);
    expect(broken.console.some(l => l.kind === 'error')).toBe(true);
  });
});

describe('pages written in TypeScript (FE-0: W11)', () => {
  // The page loads script.js, as a real project's page does: the browser never runs the .ts file, only what it compiles to.
  const html = '<p id="out"></p><script src="script.js"></script>';
  const ts = `interface Dish { name: string; price: number }
function total(dishes: Dish[]): number {
  return dishes.reduce((sum, dish) => sum + dish.price, 0);
}
const menu: Dish[] = [{ name: '滷肉飯', price: 45 }, { name: '青菜', price: 30 }];
console.log('合計 ' + total(menu));`;
  const run = (files: WebFiles, steps: WebStep[]) => browser!.run({ files, steps, viewport: WEB_VIEWPORT });
  const shown = (steps: WebStep[], r: WebRun) => judge(steps, r.results).map(x => [x.label, x.ok, x.message]);
  inBrowser('script.ts is checked by the compiler, then runs in the frame as JavaScript; types checks are answered from what the compiler said', async () => {
    const steps: WebStep[] = [
      { check: 'types', clean: true, label: 'no type errors' },
      { check: 'console', lines: ['合計 75'], label: 'it ran' },
      { check: 'types', accepts: "const n: number = total([{ name: '湯', price: 20 }]);", label: 'a right use is accepted' },
      { check: 'types', rejects: "total([{ name: '湯', price: '20' }]);", label: 'a wrong use is rejected' },
      { check: 'types', rejects: 'total();', code: 2554, label: 'a call without its argument is rejected for that reason' },
    ];
    const r = await run({ html, ts }, steps);
    expect(shown(steps, r)).toEqual(steps.map(x => [(x as { label: string }).label, true, '']));
    expect(r.diagnostics).toEqual([]);
    // The frame never saw TypeScript: the document carries the transpiled script.
    expect(r.tree.some(row => row.t === 'p' && row.i === 'out')).toBe(true);
  });
  inBrowser('each way a types check fails says what the compiler said, in its own words', async () => {
    const loose = ts.replace('dishes: Dish[]', 'dishes: any').replace('dishes.reduce((sum, dish) => sum + dish.price, 0)', 'dishes.length').replace('price: 30 }', "price: '30' }");
    const steps: WebStep[] = [
      { check: 'types', clean: true, label: 'clean' },
      { check: 'types', error: 2322, line: 5, label: 'the mistake on line 5' },
      { check: 'types', error: 2322, line: 6, label: 'no such mistake on line 6' },
      { check: 'types', accepts: 'const n: string = total(menu);', label: 'accepts' },
      { check: 'types', rejects: "total('x');", label: 'rejects' },
      { check: 'types', rejects: 'total();', code: 2345, label: 'rejects with another code' },
      { check: 'console', lines: ['合計 2'], label: 'it still ran: transpiling does not wait for the types' },
    ];
    const r = await run({ html, ts: loose }, steps);
    const said = "第 5 行第 65 個字：TS2322 Type 'string' is not assignable to type 'number'.";
    expect(shown(steps, r)).toEqual([
      ['clean', false, `編譯器在 script.ts 找到型別錯誤：${said}`],
      ['the mistake on line 5', true, ''],
      ['no such mistake on line 6', false, `script.ts 目前的診斷：${said}`],
      ['accepts', false, "編譯器不接受這個用法：第 1 行第 7 個字：TS2322 Type 'number' is not assignable to type 'string'."],
      ['rejects', false, '編譯器接受了這個用法：沒有回報任何型別錯誤。'],
      ['rejects with another code', false, '編譯器回報的是另一種錯誤：第 1 行第 1 個字：TS2554 Expected 1 arguments, but got 0.'],
      ['it still ran: transpiling does not wait for the types', true, ''],
    ]);
    expect(r.diagnostics).toEqual([{ line: 5, column: 65, code: 2322, message: "Type 'string' is not assignable to type 'number'." }]);
  });
  inBrowser('the compiler in a browser\'s worker gives the same answers as the installed compiler does here', async () => {
    // The lesson pages' worker is a chunk of the site's build (e2e/webcode-lessons.spec.ts runs it on a lesson page); here
    // the same compiler file and the same checker run in a plain worker, to show the browser changes nothing.
    const lib = join(dirname(createRequire(import.meta.url).resolve('typescript/package.json')), 'lib');
    const libs = Object.fromEntries(libraryFileNames(readdirSync(lib)).map(name => [name, readFileSync(join(lib, name), 'utf8')]));
    const worker = `${readFileSync(join(lib, 'typescript.js'), 'utf8')}
;var env = { libs: ${JSON.stringify(libs)} }, check = ${checkTypeScript.toString()};
self.onmessage = function (event) { var d = event.data; self.postMessage({ id: d.id, outcome: check(ts, env, d.source, d.probes) }); };`;
    const cases: [string, string[]][] = [[ts, ['total(1);', 'const n: number = total(menu);']], [ts.replace('price: 30 }', "price: '30' }"), []], ['const x: number = ;', []], ['function double(n) { return n * 2; }\nconsole.log(double(2));', ['double("x");']]];
    const answers = await browser!.evaluate<{ id: number; outcome: unknown }[]>(`(async () => {
      const worker = new Worker(URL.createObjectURL(new Blob([${JSON.stringify(worker)}], { type: 'text/javascript' })));
      const cases = ${JSON.stringify(cases)}, answers = [];
      for (let i = 0; i < cases.length; i++) answers.push(await new Promise((resolve, reject) => { worker.onmessage = e => resolve(e.data); worker.onerror = e => reject(new Error(e.message)); worker.postMessage({ id: i, source: cases[i][0], probes: cases[i][1] }); }));
      worker.terminate();
      return answers;
    })()`);
    expect(answers).toEqual(cases.map(([source, probes], id) => ({ id, outcome: checkTypeScript(tsCompiler, { libs }, source, probes) })));
    expect(answers.map(a => (a.outcome as { diagnostics: unknown[] }).diagnostics.length)).toEqual([0, 1, 1, 1]);
  }, 60_000);
  inBrowser('a page without script.ts is untouched, and a types check on it cannot be answered', async () => {
    const steps: WebStep[] = [{ check: 'console', lines: ['js'], label: 'the script ran' }, { check: 'types', clean: true, label: 'nothing to ask the compiler about' }];
    const r = await run({ html: '<script src="script.js"></script>', js: "console.log('js');" }, steps);
    expect(shown(steps, r)).toEqual([['the script ran', true, ''], ['nothing to ask the compiler about', false, '這個檢查無法執行。']]);
    expect(r.diagnostics).toBeUndefined();
  });
});

describe('modules, TSX and React (FE-2: W12)', () => {
  // A page is laid out as a Vite project's: index.html names its entry module, and the modules import each other and React.
  const entry = (name: string, before = '') => `${before}<script type="module" src="./${name}"></script>`;
  const run = (files: WebFiles, steps: WebStep[], setup?: WebSetup) => browser!.run({ files, steps, viewport: WEB_VIEWPORT, setup });
  const shown = (steps: WebStep[], r: WebRun) => judge(steps, r.results).map(x => [x.label, x.ok, x.message]);
  const allPass = (steps: WebStep[], r: WebRun) => expect(shown(steps, r)).toEqual(steps.filter(s => 'check' in s).map(x => [(x as { label: string }).label, true, '']));
  /** A React case runs three times: the checks may not depend on how fast the machine is. */
  const thrice = async (files: WebFiles, steps: WebStep[], setup?: WebSetup) => {
    for (let i = 0; i < 3; i++) {
      const r = await run(files, steps, setup);
      allPass(steps, r);
      expect(r.console.filter(l => l.kind === 'error')).toEqual([]);
    }
  };
  const react = (app: string, html = '<div id="root"></div>') => ({ html: entry('main.tsx', html),
    modules: { 'App.tsx': app, 'main.tsx': "import { createRoot } from 'react-dom/client';\nimport App from './App';\n\ncreateRoot(document.getElementById('root')!).render(<App />);" } });

  inBrowser('modules import each other: named and default exports, export *, re-exports and import * as; each runs once; no React is loaded', async () => {
    const files: WebFiles = { html: entry('main.ts', '<p id="out"></p>\n'), modules: {
      'cart.ts': "export interface Item { name: string; price: number }\nexport function total(items: Item[]): number {\n  return items.reduce((sum, item) => sum + item.price, 0);\n}\nexport const CURRENCY = 'NT$';\nconsole.log('cart.ts runs');",
      'format.ts': "import { CURRENCY } from './cart';\nexport default function format(n: number): string {\n  return `${CURRENCY} ${n}`;\n}",
      'shop.ts': "export * from './cart';\nexport { default as format } from './format.ts';",
      'main.ts': "import format from './format';\nimport { total, type Item } from './shop';\nimport * as cart from './cart.ts';\n\nconst items: Item[] = [{ name: '筆', price: 30 }, { name: '本子', price: 45 }];\ndocument.querySelector('#out')!.textContent = format(total(items));\nconsole.log(Object.keys(cart).sort().join(','));",
    } };
    const steps: WebStep[] = [
      { check: 'text', selector: '#out', text: 'NT$ 75', label: 'the entry used both modules' },
      { check: 'console', lines: ['cart.ts runs', 'CURRENCY,total'], label: 'cart.ts ran once, whoever imported it' },
      { check: 'types', clean: true, label: 'no type errors in any module' },
      { check: 'types', accepts: "import { total } from './cart';\nconst n: number = total([]);", label: 'a probe imports from a module' },
      { check: 'types', rejects: "import { total } from './cart';\ntotal([{ name: 'x' }]);", code: 2741, label: 'a wrong use of an import is rejected' },
      { check: 'types', rejects: "import format from './format';\nconst s: number = format(1);", code: 2322, label: 'a default export is typed too' },
    ];
    const r = await run(files, steps);
    allPass(steps, r);
    expect(r.diagnostics).toEqual([]);
    // The entry tag is now the boot (a module script, where the page put it); the registry left nothing in the tree.
    expect(treeLines(r.tree).filter(l => /script/.test(l))).toEqual(['    script [type="module" data-file="main.ts"]']);
  });
  inBrowser('a module that is not there: TS2307 from the compiler, and in the frame an uncaught error naming it at its line', async () => {
    const files: WebFiles = { html: entry('main.ts', '<p id="out">before</p>\n'), modules: {
      'main.ts': "import { total } from './carts';\nimport chunk from 'lodash/chunk';\ndocument.querySelector('#out')!.textContent = String(total([]));",
      'cart.ts': 'export const total = (xs: number[]) => xs.length;',
    } };
    const steps: WebStep[] = [
      { check: 'types', error: 2307, file: 'main.ts', line: 1, label: 'the missing module' },
      { check: 'types', error: 2307, file: 'main.ts', line: 2, label: 'a package the page cannot import' },
      { check: 'types', error: 2307, file: 'cart.ts', label: 'not in cart.ts' },
      { check: 'types', clean: true, label: 'clean' },
      { check: 'text', selector: '#out', text: 'before', label: 'nothing ran after the error' },
    ];
    const r = await run(files, steps);
    expect(r.diagnostics?.map(d => [d.file, d.line, d.code])).toEqual([['main.ts', 1, 2307], ['main.ts', 2, 2307]]);
    expect(r.diagnostics?.[0].message).toBe("Cannot find module './carts' or its corresponding type declarations.");
    const said = "main.ts 第 1 行第 23 個字：TS2307 Cannot find module './carts' or its corresponding type declarations.；main.ts 第 2 行第 19 個字：TS2307 Cannot find module 'lodash/chunk' or its corresponding type declarations.";
    expect(shown(steps, r)).toEqual([
      ['the missing module', true, ''], ['a package the page cannot import', true, ''],
      ['not in cart.ts', false, 'cart.ts 目前沒有任何型別錯誤。'],
      ['clean', false, `編譯器在頁面的模組裡找到型別錯誤：${said}`],
      ['nothing ran after the error', true, ''],
    ]);
    expect(r.console).toEqual([{ kind: 'error', text: "Uncaught Error: Cannot find module './carts' from 'main.ts'（main.ts 第 1 行）" }]);
    // A package: named the same way.
    const pkg = await run({ ...files, modules: { ...files.modules, 'main.ts': "import chunk from 'lodash/chunk';\nconsole.log(chunk);" } }, [{ check: 'count', selector: 'p', count: 1, label: 'p' }]);
    expect(pkg.console).toEqual([{ kind: 'error', text: "Uncaught Error: Cannot find module 'lodash/chunk' from 'main.ts'（main.ts 第 1 行）" }]);
    // An entry the page does not have.
    const lost = await run({ ...files, html: entry('index.ts') }, [{ check: 'count', selector: 'p', count: 0, label: 'no p' }]);
    expect(lost.console).toEqual([{ kind: 'error', text: "Uncaught Error: Cannot find module 'index.ts' from 'index.html'" }]);
  });
  inBrowser('an import of ./cart.js finds cart.ts (and ./App.jsx App.tsx) when there is no such JavaScript file, as TypeScript and Vite resolve it', async () => {
    const files: WebFiles = { html: entry('main.ts', '<div id="root"></div>'), modules: {
      'cart.ts': 'export const total = (xs: number[]): number => xs.reduce((a, b) => a + b, 0);',
      'App.tsx': 'export default function App({ n }: { n: number }) {\n  return <p id="out">{n}</p>;\n}',
      'main.ts': "import { createElement } from 'react';\nimport { createRoot } from 'react-dom/client';\nimport { total } from './cart.js';\nimport App from './App.jsx';\n\ncreateRoot(document.getElementById('root')!).render(createElement(App, { n: total([1, 2, 3]) }));",
    } };
    const steps: WebStep[] = [{ check: 'text', selector: '#out', text: '6', label: 'both found' }, { check: 'types', clean: true, label: 'the compiler resolves them the same way' }];
    const r = await run(files, steps);
    allPass(steps, r);
    expect(r.console).toEqual([]);
    // A real cart.js is taken first, as Vite does; a name with no file at all is still not found.
    const both = await run({ ...files, modules: { ...files.modules, 'cart.js': 'export const total = () => -1;' } }, [{ check: 'text', selector: '#out', text: '-1', label: 'cart.js itself' }]);
    expect(both.results[0].ok).toBe(true);
    const none = await run({ ...files, modules: { ...files.modules, 'main.ts': "import { total } from './carts.js';\nconsole.log(total);" } }, [{ check: 'count', selector: 'p', count: 0, label: 'nothing ran' }]);
    expect(none.console).toEqual([{ kind: 'error', text: "Uncaught Error: Cannot find module './carts.js' from 'main.ts'（main.ts 第 1 行）" }]);
  });
  inBrowser('an error in a module is reported at its own line, not the compiled JavaScript\'s; a module that does not parse stops the whole page', async () => {
    const files: WebFiles = { html: entry('main.ts'), modules: {
      'main.ts': "import { risky } from './risky';\n\ninterface Box { value: number }\nconst box: Box = { value: 1 };\nconsole.log(risky(box.value));",
      'risky.ts': "type N = number;\n\nexport function risky(n: N): N {\n  if (n > 0) throw new RangeError('too big: ' + n);\n  return n;\n}",
    } };
    const r = await run(files, []);
    expect(r.console).toEqual([{ kind: 'error', text: 'Uncaught RangeError: too big: 1（risky.ts 第 4 行）' }]);
    const broken = await run({ ...files, modules: { ...files.modules, 'risky.ts': files.modules!['risky.ts'] + '\nconst x = ;' }, html: entry('main.ts', '<script>console.log("inline");</script>') }, []);
    expect(broken.diagnostics?.map(d => [d.file, d.line, d.code])).toEqual([['risky.ts', 7, 1109]]);
    // Like a browser with a module graph: the SyntaxError is reported and no module runs (the page's other scripts do).
    expect(broken.console.map(l => l.text)).toEqual(['inline', "Uncaught SyntaxError: Unexpected token ';'（risky.ts 第 7 行）"]);
  });
  inBrowser('a React counter: the first check sees the first render, a click updates the state; React\'s files leave nothing in the tree', async () => {
    const app = "import { useState } from 'react';\n\nexport default function App() {\n  const [count, setCount] = useState(0);\n  return <button type=\"button\" onClick={() => setCount(count + 1)}>按了 {count} 次</button>;\n}";
    await thrice(react(app), [
      { check: 'text', selector: 'button', text: '按了 0 次', label: 'the first render' },
      { do: 'click', selector: 'button' }, { check: 'text', selector: 'button', text: '按了 1 次', label: 'one click' },
      { do: 'click', selector: 'button' }, { do: 'key', selector: 'button', key: 'Enter' }, { check: 'text', selector: 'button', text: '按了 3 次', label: 'a click and Enter' },
      { check: 'role', selector: 'button', role: 'button', label: 'a button' },
    ]);
    // React's own files are modules of the registry (tests/webcode-lesson.test.ts: with their license headers), removed from the tree.
    const r = await run(react(app), []);
    expect(treeLines(r.tree)).toEqual(['html [lang="zh-Hant"]', '  head', '  body', '    div#root', '      button [type="button"]  "按了 0 次"', '    script [type="module" data-file="main.tsx"]']);
  });
  inBrowser('a controlled input: typing goes through React\'s onChange (the native value setter), and the state shows in the field and the output', async () => {
    const app = "import { useState } from 'react';\n\nexport default function App() {\n  const [name, setName] = useState('');\n  return <>\n    <label htmlFor=\"n\">名字</label>\n    <input id=\"n\" value={name} onChange={e => setName(e.target.value.toUpperCase())} />\n    <p id=\"out\">{name ? `你好，${name}` : '請輸入名字'}</p>\n  </>;\n}";
    await thrice(react(app), [
      { check: 'text', selector: '#out', text: '請輸入名字', label: 'empty at first' },
      { do: 'input', selector: '#n', value: 'ada' },
      { check: 'value', selector: '#n', value: 'ADA', label: 'the field shows the state, not what was typed' },
      { check: 'text', selector: '#out', text: '你好，ADA', label: 'the output follows' },
      { do: 'input', selector: '#n', value: '' }, { check: 'text', selector: '#out', text: '請輸入名字', label: 'cleared' },
      { check: 'label', selector: '#n', text: '名字', label: 'labelled' },
    ]);
  });
  inBrowser('a list with keys: items are added, removed and kept in order', async () => {
    const app = "import { useState } from 'react';\n\ntype Todo = { id: number; text: string };\nexport default function App() {\n  const [todos, setTodos] = useState<Todo[]>([{ id: 1, text: '買牛奶' }]);\n  const [text, setText] = useState('');\n  const [next, setNext] = useState(2);\n  return <>\n    <input id=\"t\" value={text} onChange={e => setText(e.target.value)} />\n    <button id=\"add\" onClick={() => { setTodos([...todos, { id: next, text }]); setNext(next + 1); setText(''); }}>新增</button>\n    <ul>{todos.map(t => <li key={t.id}>{t.text} <button onClick={() => setTodos(todos.filter(x => x.id !== t.id))}>刪除</button></li>)}</ul>\n  </>;\n}";
    await thrice(react(app), [
      { check: 'count', selector: 'li', count: 1, label: 'one item' },
      { do: 'input', selector: '#t', value: '寫作業' }, { do: 'click', selector: '#add' },
      { do: 'input', selector: '#t', value: '散步' }, { do: 'click', selector: '#add' },
      { check: 'count', selector: 'li', count: 3, label: 'three items' },
      { check: 'text', selector: 'li:nth-child(3)', text: '散步 刪除', label: 'in order' },
      { check: 'value', selector: '#t', value: '', label: 'the field is cleared' },
      { do: 'click', selector: 'li:first-child button' },
      { check: 'count', selector: 'li', count: 2, label: 'one removed' },
      { check: 'text', selector: 'li:first-child', text: '寫作業 刪除', label: 'the right one' },
    ]);
  });
  inBrowser('conditional rendering: a panel shown and hidden by state, with aria-expanded following it', async () => {
    const app = "import { useState } from 'react';\n\nexport default function App() {\n  const [open, setOpen] = useState(false);\n  return <section>\n    <button aria-expanded={open} aria-controls=\"more\" onClick={() => setOpen(!open)}>{open ? '收起' : '更多'}</button>\n    {open && <div id=\"more\">詳細說明</div>}\n  </section>;\n}";
    await thrice(react(app), [
      { check: 'count', selector: '#more', count: 0, label: 'hidden' }, { check: 'attr', selector: 'button', name: 'aria-expanded', value: 'false', label: 'collapsed' },
      { do: 'click', selector: 'button' },
      { check: 'text', selector: '#more', text: '詳細說明', label: 'shown' }, { check: 'attr', selector: 'button', name: 'aria-expanded', value: 'true', label: 'expanded' },
      { check: 'text', selector: 'button', text: '收起', label: 'the label changed' },
      { do: 'click', selector: 'button' }, { check: 'count', selector: '#more', count: 0, label: 'hidden again' },
    ]);
  });
  inBrowser('a form with validation: submit, Enter and the button all go through onSubmit; an empty field shows an error, a filled one the result', async () => {
    const app = "import { useState, type FormEvent } from 'react';\n\nexport default function App() {\n  const [email, setEmail] = useState('');\n  const [error, setError] = useState('');\n  const [sent, setSent] = useState('');\n  function submit(e: FormEvent<HTMLFormElement>) {\n    e.preventDefault();\n    if (!email.includes('@')) { setError('請輸入 email'); return; }\n    setError(''); setSent(email);\n  }\n  return <form onSubmit={submit} noValidate>\n    <input id=\"email\" name=\"email\" value={email} onChange={e => setEmail(e.target.value)} aria-invalid={!!error} />\n    <button>訂閱</button>\n    {error && <p role=\"alert\">{error}</p>}\n    {sent && <p id=\"ok\">已訂閱：{sent}</p>}\n  </form>;\n}";
    await thrice(react(app), [
      { do: 'submit', selector: 'form' },
      { check: 'text', selector: '[role="alert"]', text: '請輸入 email', label: 'an error for an empty field' }, { check: 'attr', selector: '#email', name: 'aria-invalid', value: 'true', label: 'marked invalid' },
      { do: 'input', selector: '#email', value: 'a@b.tw' }, { do: 'key', selector: '#email', key: 'Enter' },
      { check: 'text', selector: '#ok', text: '已訂閱：a@b.tw', label: 'Enter submitted it' }, { check: 'count', selector: '[role="alert"]', count: 0, label: 'the error is gone' },
      { do: 'input', selector: '#email', value: 'x' }, { do: 'click', selector: 'button' },
      { check: 'count', selector: '[role="alert"]', count: 1, label: 'the button submits too' },
      // React cancelled each submission itself: the page never left.
      { check: 'submitted', count: 3, label: 'three submissions, all handled' },
    ]);
  });
  inBrowser('useEffect with fetch through the pretend server: loading, then the data after a wait; an error state when the server fails', async () => {
    const app = "import { useEffect, useState } from 'react';\n\ntype Book = { title: string };\nexport default function App() {\n  const [books, setBooks] = useState<Book[] | null>(null);\n  const [error, setError] = useState('');\n  useEffect(() => {\n    fetch('/api/books')\n      .then(r => { if (!r.ok) throw new Error('HTTP ' + r.status); return r.json(); })\n      .then((data: Book[]) => setBooks(data), (e: Error) => setError(e.message));\n  }, []);\n  if (error) return <p role=\"alert\">載入失敗：{error}</p>;\n  if (!books) return <p aria-busy=\"true\">載入中…</p>;\n  return <ul>{books.map(b => <li key={b.title}>{b.title}</li>)}</ul>;\n}";
    const steps: WebStep[] = [
      { check: 'text', selector: 'p', text: '載入中…', label: 'loading at first' },
      { check: 'request', path: '/api/books', count: 1, label: 'the effect asked once' },
      { do: 'wait', ms: 300 },
      { check: 'count', selector: 'li', count: 2, label: 'the books after the answer' },
      { check: 'request', path: '/api/books', count: 1, label: 'still once' },
    ];
    await thrice(react(app), steps, { api: [{ path: '/api/books', body: [{ title: '小王子' }, { title: '海底兩萬里' }], delay: 300 }] });
    const failing: WebStep[] = [{ check: 'text', selector: 'p', text: '載入中…', label: 'loading' }, { do: 'wait', ms: 100 }, { check: 'text', selector: '[role="alert"]', text: '載入失敗：HTTP 500', label: 'the error state' }];
    await thrice(react(app), failing, { api: [{ path: '/api/books', status: 500, body: { error: 'x' } }] });
    await thrice(react(app), [{ do: 'wait', ms: 100 }, { check: 'text', selector: '[role="alert"]', text: '載入失敗：Failed to fetch', label: 'a network error' }], { api: [{ path: '/api/books', fail: true }] });
  }, 60_000);
  inBrowser('setInterval in an effect runs on the virtual clock; an effect a timer\'s update causes runs at that timer\'s time', async () => {
    const clock = "import { useEffect, useState } from 'react';\n\nexport default function App() {\n  const [seconds, setSeconds] = useState(0);\n  useEffect(() => {\n    const id = setInterval(() => setSeconds(s => s + 1), 1000);\n    return () => clearInterval(id);\n  }, []);\n  return <p id=\"s\">{seconds}</p>;\n}";
    await thrice(react(clock), [
      { check: 'text', selector: '#s', text: '0', label: 'zero' }, { do: 'wait', ms: 999 }, { check: 'text', selector: '#s', text: '0', label: 'not yet' },
      { do: 'wait', ms: 1 }, { check: 'text', selector: '#s', text: '1', label: 'one second' }, { do: 'wait', ms: 3000 }, { check: 'text', selector: '#s', text: '4', label: 'four seconds' },
    ]);
    // Each update renders, and its effect schedules the next timeout, before the clock moves on.
    const chain = "import { useEffect, useState } from 'react';\n\nexport default function App() {\n  const [n, setN] = useState(0);\n  useEffect(() => {\n    if (n >= 5) return;\n    const id = setTimeout(() => setN(n + 1), 1000);\n    return () => clearTimeout(id);\n  }, [n]);\n  return <p id=\"n\">{n}</p>;\n}";
    await thrice(react(chain), [{ do: 'wait', ms: 3000 }, { check: 'text', selector: '#n', text: '3', label: 'three' }, { do: 'wait', ms: 10_000 }, { check: 'text', selector: '#n', text: '5', label: 'stops at five' }]);
  }, 60_000);
  inBrowser('TSX type errors: a missing prop, a wrong prop type and a wrongly typed handler, each named with its file and line; probes import the component', async () => {
    const files: WebFiles = { html: entry('main.tsx', '<div id="root"></div>'), modules: {
      'Greeting.tsx': "type Props = { name: string; times?: number };\n\nexport function Greeting({ name, times = 1 }: Props) {\n  return <p>{`你好，${name}`.repeat(times)}</p>;\n}",
      'App.tsx': "import { Greeting } from './Greeting';\n\nexport default function App() {\n  const onKey = (e: KeyboardEvent) => console.log(e.key);\n  return <main>\n    <Greeting />\n    <Greeting name=\"小安\" times=\"2\" />\n    <button onClick={onKey}>x</button>\n  </main>;\n}",
      'main.tsx': "import { createRoot } from 'react-dom/client';\nimport App from './App';\n\ncreateRoot(document.getElementById('root')!).render(<App />);",
    } };
    const steps: WebStep[] = [
      { check: 'types', error: 2741, file: 'App.tsx', line: 6, label: 'a missing prop' },
      { check: 'types', error: 2322, file: 'App.tsx', line: 7, label: 'a wrong prop type' },
      { check: 'types', error: 2322, file: 'App.tsx', line: 8, label: 'a handler typed for the wrong event' },
      { check: 'types', accepts: "import { Greeting } from './Greeting';\nconst ok = <Greeting name=\"x\" times={2} />;", label: 'a right use' },
      { check: 'types', rejects: "import { Greeting } from './Greeting';\nconst bad = <Greeting name={1} />;", code: 2322, label: 'a wrong use' },
      { check: 'types', rejects: "import App from './App';\nconst bad = <App title=\"x\" />;", code: 2322, label: 'App takes no props' },
      // Transpiling does not wait for the types: the page runs, and React renders what it was given.
      { check: 'count', selector: 'p', count: 2, label: 'it still ran' },
    ];
    const r = await run(files, steps);
    allPass(steps, r);
    expect(r.diagnostics?.map(d => [d.file, d.line, d.code])).toEqual([['App.tsx', 6, 2741], ['App.tsx', 7, 2322], ['App.tsx', 8, 2322]]);
    expect(r.diagnostics?.[0].message).toBe("Property 'name' is missing in type '{}' but required in type 'Props'.");
  });
  inBrowser('a render error in a component is reported at the component\'s line', async () => {
    const app = "type User = { name: string };\n\nexport default function App() {\n  const user = null as unknown as User;\n  return <p>{user.name}</p>;\n}";
    const r = await run(react(app), [{ check: 'count', selector: '#root p', count: 0, label: 'nothing rendered' }]);
    expect(r.results[0].ok).toBe(true);
    expect(r.console).toEqual([{ kind: 'error', text: "Uncaught TypeError: Cannot read properties of null (reading 'name')（App.tsx 第 5 行）" }]);
  });
  inBrowser('an exercise with modules: the solution passes, its variant replaces a fixed module, the starter and the mistake fail', async () => {
    const exercise: WebExercise = {
      id: 'counter', title: '計數器', statement: 's', hints: ['h'], explanation: 'e',
      fixed: { html: entry('main.tsx', '<div id="root"></div>'), modules: { 'main.tsx': "import { createRoot } from 'react-dom/client';\nimport App from './App';\nimport { START } from './start';\n\ncreateRoot(document.getElementById('root')!).render(<App start={START} />);", 'start.ts': 'export const START = 0;' } },
      starter: { modules: { 'App.tsx': "export default function App({ start }: { start: number }) {\n  return <button>{start}</button>;\n}" } },
      solution: { modules: { 'App.tsx': "import { useState } from 'react';\n\nexport default function App({ start }: { start: number }) {\n  const [n, setN] = useState(start);\n  return <button onClick={() => setN(n + 1)}>{n}</button>;\n}" } },
      steps: [{ check: 'text', selector: 'button', text: '0', label: '0' }, { do: 'click', selector: 'button' }, { check: 'text', selector: 'button', text: '1', label: '1' }, { check: 'types', clean: true, label: 'clean' }],
      mistakes: [{ files: { modules: { 'App.tsx': "import { useState } from 'react';\n\nexport default function App({ start }: { start: number }) {\n  let n = start;\n  return <button onClick={() => { n = n + 1; }}>{n}</button>;\n}" } }, why: 'a variable is not state' }],
      variants: [{ title: '從 5 開始', fixed: { modules: { 'start.ts': 'export const START = 5;' } }, steps: [{ do: 'click', selector: 'button' }, { check: 'text', selector: 'button', text: '6', label: '6' }] }],
    };
    expect(webContentProblems({ examples: [], exercises: [exercise] })).toEqual([]);
    const solved = await checkWebExercise(exercise, exercise.solution, browser!.run);
    expect(solved).toMatchObject({ ok: true, hidden: [{ title: '從 5 開始', ok: true }] });
    expect((await checkWebExercise(exercise, exercise.starter, browser!.run)).ok).toBe(false);
    expect((await checkWebExercise(exercise, exercise.mistakes[0].files, browser!.run)).ok).toBe(false);
    // An answer that ignores the fixed module passes the shown page and fails the variant.
    const typed = await checkWebExercise(exercise, { modules: { 'App.tsx': exercise.solution.modules!['App.tsx'].replace('useState(start)', 'useState(0)') } }, browser!.run);
    expect([typed.results.every(c => c.ok), typed.hidden]).toEqual([true, [{ title: '從 5 開始', ok: false }]]);
  }, 60_000);
  inBrowser('the module checker in a browser\'s worker gives the same answers as the installed compiler does here', async () => {
    const lib = join(dirname(createRequire(import.meta.url).resolve('typescript/package.json')), 'lib');
    const env = await tsModuleEnvironment();
    const worker = `${readFileSync(join(lib, 'typescript.js'), 'utf8')}
;var env = ${JSON.stringify({ libs: env.libs, dom: env.dom, packages: env.packages })}, check = ${checkModules.toString()};
self.onmessage = function (event) { var d = event.data; self.postMessage({ id: d.id, outcome: check(ts, env, d.modules, d.probes) }); };`;
    const cases: [Record<string, string>, string[]][] = [
      [react("import { useState } from 'react';\nexport default function App() { const [n, setN] = useState(0); return <b onClick={() => setN(n + 1)}>{n}</b>; }").modules, ["import App from './App';\nconst x = <App x={1} />;"]],
      [{ 'a.ts': "import { b } from './b';\nexport const a: string = b;", 'b.ts': 'export const b = 1;' }, []],
    ];
    const answers = await browser!.evaluate<{ id: number; outcome: unknown }[]>(`(async () => {
      const worker = new Worker(URL.createObjectURL(new Blob([${JSON.stringify(worker)}], { type: 'text/javascript' })));
      const cases = ${JSON.stringify(cases)}, answers = [];
      for (let i = 0; i < cases.length; i++) answers.push(await new Promise((resolve, reject) => { worker.onmessage = e => resolve(e.data); worker.onerror = e => reject(new Error(e.message)); worker.postMessage({ id: i, modules: cases[i][0], probes: cases[i][1] }); }));
      worker.terminate();
      return answers;
    })()`);
    expect(answers).toEqual(await Promise.all(cases.map(async ([modules, probes], id) => ({ id, outcome: await checkModulesInNode(modules, probes) }))));
    expect(answers.map(a => (a.outcome as { probes: unknown[][] }).probes.flat().length + (a.outcome as { diagnostics: unknown[] }).diagnostics.length)).toEqual([1, 1]);
  }, 90_000);
});

describe('a test runner in the frame (FE-3: W13)', () => {
  // A page's test files (*.test.ts, *.test.tsx) run in the frame after the page has loaded (tests-frame.ts); a tests
  // check is answered from the report, which the run also returns (r.tests).
  const lines = (...text: string[]) => text.join('\n');
  const PASS: WebStep[] = [{ check: 'tests', pass: true, label: 'the tests pass' }];
  const CAUGHT: WebStep[] = [{ check: 'tests', pass: false, label: 'the tests catch it' }];
  const run = (modules: Record<string, string>, steps: WebStep[] = PASS, setup?: WebSetup, html = '') => browser!.run({ files: { html, modules }, steps, viewport: WEB_VIEWPORT, setup });
  const shown = (steps: WebStep[], r: WebRun) => judge(steps, r.results).map(x => [x.label, x.ok, x.message]);
  /** Each file: its name, the error that kept it from running, and each test's name, state and message. */
  const report = (r: WebRun) => r.tests!.files.map(f => [f.file, f.error ?? '', f.tests.map(t => [t.name, t.state, t.message ?? ''])]);
  /** A React case runs three times: what a test sees may not depend on how fast the machine is. */
  const thrice = async (modules: Record<string, string>, expected: unknown, setup?: WebSetup, html = '') => {
    for (let i = 0; i < 3; i++) {
      const r = await run(modules, PASS, setup, html);
      expect(report(r)).toEqual(expected);
      expect(r.console.filter(l => l.kind === 'error')).toEqual([]);
    }
  };
  const SUM = 'export function sum(a: number, b: number): number {\n  return a + b;\n}';
  const SUM_TEST = lines(
    "import { describe, expect, it } from 'vitest';",
    "import { sum } from './sum';",
    '',
    "describe('sum', () => {",
    "  it('adds two numbers', () => {",
    '    expect(sum(1, 2)).toBe(3);',
    '  });',
    "  it('adds negative numbers', () => {",
    '    expect(sum(-1, -2)).toBe(-3);',
    '  });',
    '});');
  const COUNTER = lines(
    "import { useState } from 'react';",
    '',
    'export function Counter({ start = 0 }: { start?: number }) {',
    '  const [n, setN] = useState(start);',
    '  return <section aria-labelledby="t">',
    '    <h2 id="t">計數器</h2>',
    '    <p>目前是 {n}</p>',
    '    <button type="button" onClick={() => setN(n + 1)}>加一</button>',
    '    <button type="button" onClick={() => setN(0)} disabled={n === 0}>歸零</button>',
    '  </section>;',
    '}');
  const COUNTER_TEST = lines(
    "import { describe, expect, it } from 'vitest';",
    "import { render, screen, within } from '@testing-library/react';",
    "import userEvent from '@testing-library/user-event';",
    "import { Counter } from './Counter';",
    '',
    "describe('Counter', () => {",
    "  it('starts at zero, with reset disabled', () => {",
    '    render(<Counter />);',
    "    expect(screen.getByRole('heading', { name: '計數器' })).toBeInTheDocument();",
    "    expect(screen.getByText('目前是 0')).toBeVisible();",
    "    expect(screen.getByRole('button', { name: '歸零' })).toBeDisabled();",
    '  });',
    "  it('counts clicks', async () => {",
    '    const user = userEvent.setup();',
    '    render(<Counter />);',
    "    await user.click(screen.getByRole('button', { name: '加一' }));",
    "    await user.click(screen.getByRole('button', { name: '加一' }));",
    "    expect(screen.getByText('目前是 2')).toBeInTheDocument();",
    "    expect(screen.getByRole('button', { name: '歸零' })).toBeEnabled();",
    "    expect(within(screen.getByRole('region', { name: '計數器' })).getAllByRole('button')).toHaveLength(2);",
    '  });',
    '});');

  inBrowser('a pure function\'s tests pass on the right implementation and fail, at the learner\'s line, on a buggy one', async () => {
    const steps: WebStep[] = [...PASS, ...CAUGHT];
    const right = await run({ 'sum.ts': SUM, 'sum.test.ts': SUM_TEST }, steps);
    expect(report(right)).toEqual([['sum.test.ts', '', [['sum > adds two numbers', 'pass', ''], ['sum > adds negative numbers', 'pass', '']]]]);
    expect(shown(steps, right)).toEqual([['the tests pass', true, ''], ['the tests catch it', false, '2 個測試：2 個通過、0 個失敗：沒有任何測試失敗，這些測試沒有抓到這個錯誤。']]);
    expect(right.diagnostics).toEqual([]);
    const buggy = await run({ 'sum.ts': SUM.replace('a + b', 'a - b'), 'sum.test.ts': SUM_TEST }, steps);
    expect(report(buggy)).toEqual([['sum.test.ts', '', [
      ['sum > adds two numbers', 'fail', 'AssertionError: expected -1 to be 3 // Object.is equality（sum.test.ts 第 6 行）'],
      ['sum > adds negative numbers', 'fail', 'AssertionError: expected 1 to be -3 // Object.is equality（sum.test.ts 第 9 行）']]]]);
    expect(shown(steps, buggy)).toEqual([['the tests pass', false, '2 個測試：0 個通過、2 個失敗。「sum > adds two numbers」失敗：AssertionError: expected -1 to be 3 // Object.is equality（sum.test.ts 第 6 行）'], ['the tests catch it', true, '']]);
    // The page has no entry: nothing but the test runner ran, and the page's tree is its own.
    expect(treeLines(buggy.tree)).toEqual(['html [lang="zh-Hant"]', '  head', '  body']);
  });

  inBrowser('every matcher of the subset passes, with .not, .resolves and .rejects; an async test awaits a timer on the virtual clock', async () => {
    const good = lines(
      "import { expect, it } from 'vitest';",
      "it('toBe', () => { expect(1).toBe(1); expect({ a: 1 }).not.toBe({ a: 1 }); expect(NaN).toBe(NaN); expect(0).not.toBe(-0); });",
      "it('toEqual', () => { expect({ a: 1, b: undefined }).toEqual({ a: 1 }); expect([1, [2, { c: new Date(0) }]]).toEqual([1, [2, { c: new Date(0) }]]); expect(new Set([1, 2])).toEqual(new Set([2, 1])); expect(new Map([['k', [1]]])).toEqual(new Map([['k', [1]]])); expect({ a: 1 }).not.toEqual({ a: 2 }); expect([1]).not.toEqual([1, 2]); });",
      "it('toStrictEqual', () => { expect({ a: [1] }).toStrictEqual({ a: [1] }); expect({ a: 1, b: undefined }).not.toStrictEqual({ a: 1 }); class P { x = 1; } expect(new P()).not.toStrictEqual({ x: 1 }); expect(new P()).toEqual({ x: 1 }); });",
      "it('truthiness', () => { expect(1).toBeTruthy(); expect('').toBeFalsy(); expect(null).toBeNull(); expect(undefined).toBeUndefined(); expect(0).toBeDefined(); expect(0).not.toBeNull(); expect(null).not.toBeUndefined(); });",
      "it('toContain and toHaveLength', () => { expect([1, 2]).toContain(2); expect(['a']).not.toContain('b'); expect('hello').toContain('ell'); expect([1, 2]).toHaveLength(2); expect('').toHaveLength(0); expect([]).not.toHaveLength(1); });",
      "it('numbers', () => { expect(2).toBeGreaterThan(1); expect(1).toBeLessThan(2); expect(1).not.toBeGreaterThan(1); expect(10n).toBeGreaterThan(9n); });",
      "it('toThrow', () => { const bad = () => { throw new RangeError('bad input'); }; expect(bad).toThrow(); expect(bad).toThrow('bad'); expect(bad).toThrow(/^bad/); expect(bad).not.toThrow('good'); expect(() => 1).not.toThrow(); });",
      "it('toMatch', () => { expect('2024-01-02').toMatch(/^\\d{4}-/); expect('hello').toMatch('ell'); expect('hello').not.toMatch(/z/); });",
      "it('resolves and rejects', async () => { await expect(Promise.resolve(2)).resolves.toBe(2); await expect(Promise.resolve([1])).resolves.toEqual([1]); await expect(Promise.reject(new Error('nope'))).rejects.toThrow('nope'); await expect(Promise.resolve(1)).resolves.not.toBe(2); await expect(Promise.reject(new Error('x'))).rejects.not.toThrow('y'); });",
      "it('awaits a timer: the virtual clock moves, no real waiting', async () => { const t0 = Date.now(); await new Promise(r => setTimeout(r, 3000)); expect(Date.now() - t0).toBeLessThan(1000); });",
    );
    const r = await run({ 'matchers.test.ts': good });
    expect(report(r)).toEqual([['matchers.test.ts', '', ['toBe', 'toEqual', 'toStrictEqual', 'truthiness', 'toContain and toHaveLength', 'numbers', 'toThrow', 'toMatch', 'resolves and rejects', 'awaits a timer: the virtual clock moves, no real waiting'].map(n => [n, 'pass', ''])]]);
    expect(r.diagnostics).toEqual([]);
  });

  inBrowser('a failed matcher says what was expected and what was received, in the spirit of Vitest\'s messages, at the line of the expect', async () => {
    const cases: [string, string][] = [
      ['expect(5).toBe(4);', 'AssertionError: expected 5 to be 4 // Object.is equality'],
      ["expect({ a: 1 }).toBe({ a: 1 });", 'AssertionError: expected { a: 1 } to be { a: 1 } // Object.is equality\n\nIf it should pass with deep equality, replace "toBe" with "toEqual"'],
      ["expect({ a: 1, b: 'x' }).toEqual({ a: 2, b: 'x' });", "AssertionError: expected { a: 1, b: 'x' } to deeply equal { a: 2, b: 'x' }"],
      ['expect({ a: undefined }).toStrictEqual({});', 'AssertionError: expected { a: undefined } to strictly equal {}'],
      ['expect(null).toBeTruthy();', 'AssertionError: expected null to be truthy'],
      ["expect('x').toBeFalsy();", "AssertionError: expected 'x' to be falsy"],
      ['expect(0).toBeNull();', 'AssertionError: expected 0 to be null'],
      ['expect(1).toBeUndefined();', 'AssertionError: expected 1 to be undefined'],
      ['expect(undefined).toBeDefined();', 'AssertionError: expected undefined to be defined'],
      ['expect([1, 2]).toContain(3);', 'AssertionError: expected [ 1, 2 ] to include 3'],
      ['expect([1, 2]).toHaveLength(3);', 'AssertionError: expected [ 1, 2 ] to have a length of 3 but got 2'],
      ['expect(1).toBeGreaterThan(2);', 'AssertionError: expected 1 to be greater than 2'],
      ['expect(2).toBeLessThan(1);', 'AssertionError: expected 2 to be less than 1'],
      ['expect(() => 1).toThrow();', 'AssertionError: expected [Function anonymous] to throw an error'],
      ["expect(() => { throw new Error('a'); }).toThrow('b');", "AssertionError: expected [Function anonymous] to throw error including 'b' but got 'a'"],
      ["expect(() => { throw new Error('a'); }).not.toThrow();", 'AssertionError: expected [Function anonymous] to not throw an error but [Error: a] was thrown'],
      ["expect(async () => { throw new Error('a'); }).toThrow();", 'AssertionError: expected [Function anonymous] to throw an error (the function returned a promise: use await expect(promise).rejects.toThrow())'],
      ["expect('abc').toMatch(/x/);", "AssertionError: expected 'abc' to match /x/"],
      ['expect(1).not.toBe(1);', 'AssertionError: expected 1 not to be 1 // Object.is equality'],
      ['await expect(Promise.resolve(1)).rejects.toThrow();', 'AssertionError: promise resolved 1 instead of rejecting'],
      ["await expect(Promise.reject(new Error('x'))).resolves.toBe(1);", 'AssertionError: promise rejected [Error: x] instead of resolving'],
      ["await expect(Promise.reject(new Error('x'))).rejects.toThrow('y');", "AssertionError: expected promise to throw error including 'y' but got 'x'"],
      ['expect(1).resolves.toBe(1);', 'TypeError: expect(…).resolves needs a promise, but got 1'],
      ["throw new Error('thrown by the test');", 'Error: thrown by the test'],
      ["await Promise.reject(new TypeError('rejected'));", 'TypeError: rejected'],
      ["Promise.reject(new Error('lost'));", 'Unhandled error during the test: (in promise) Error: lost'],
    ];
    const file = lines("import { expect, it } from 'vitest';", ...cases.map(([code], i) => `it('case ${i + 1}', async () => { ${code} });`));
    const r = await run({ 'fail.test.ts': file }, [...PASS, ...CAUGHT]);
    // Where it failed: the line of the test (an unhandled rejection has no line of its own), before any further lines.
    const where = (i: number, message: string) => message.startsWith('Unhandled') ? message : message.replace(/\n|$/, m => `（fail.test.ts 第 ${i + 2} 行）${m}`);
    expect(report(r)).toEqual([['fail.test.ts', '', cases.map(([, message], i) => [`case ${i + 1}`, 'fail', where(i, message)])]]);
    expect(shown([...PASS, ...CAUGHT], r)).toEqual([['the tests pass', false, `26 個測試：0 個通過、26 個失敗。「case 1」失敗：AssertionError: expected 5 to be 4 // Object.is equality（fail.test.ts 第 2 行）`], ['the tests catch it', true, '']]);
  });

  inBrowser('DOM matchers: in the document, text, disabled and enabled, attributes, values, checked, focus and visibility', async () => {
    const page = lines(
      "export function Page() {",
      '  return <form>',
      '    <h1 title="主標題">  書店   </h1>',
      '    <input aria-label="數量" type="number" defaultValue={3} />',
      '    <input aria-label="備註" defaultValue="" />',
      '    <select aria-label="顏色" multiple defaultValue={[\'red\', \'blue\']}><option value="red">紅</option><option value="blue">藍</option><option value="green">綠</option></select>',
      '    <input type="checkbox" aria-label="同意" defaultChecked />',
      '    <div role="switch" aria-checked="false" aria-label="通知" tabIndex={0}>關</div>',
      '    <button disabled>送出</button>',
      '    <fieldset disabled><button>裡面</button></fieldset>',
      '    <p hidden>藏起來</p>',
      '    <details><summary>更多</summary><p>細節</p></details>',
      '    <p style={{ opacity: 0 }}>透明</p>',
      '  </form>;',
      '}');
    const test = lines(
      "import { expect, it } from 'vitest';",
      "import { render, screen } from '@testing-library/react';",
      "import { Page } from './Page';",
      "it('passes', () => {",
      '  render(<Page />);',
      "  const h1 = screen.getByRole('heading');",
      "  expect(h1).toBeInTheDocument(); expect(h1).toHaveTextContent('書店'); expect(h1).toHaveTextContent(/^書/); expect(h1).toHaveAttribute('title'); expect(h1).toHaveAttribute('title', '主標題'); expect(h1).not.toHaveAttribute('id');",
      "  expect(screen.getByLabelText('數量')).toHaveValue(3); expect(screen.getByLabelText('備註')).not.toHaveValue(); expect(screen.getByLabelText('顏色')).toHaveValue(['red', 'blue']);",
      "  expect(screen.getByLabelText('同意')).toBeChecked(); expect(screen.getByRole('switch')).not.toBeChecked();",
      "  expect(screen.getByRole('button', { name: '送出' })).toBeDisabled(); expect(screen.getByText('裡面')).toBeDisabled(); expect(screen.getByLabelText('數量')).toBeEnabled();",
      "  screen.getByRole('switch').focus(); expect(screen.getByRole('switch')).toHaveFocus(); expect(h1).not.toHaveFocus();",
      "  expect(h1).toBeVisible(); expect(screen.getByText('藏起來')).not.toBeVisible(); expect(screen.getByText('細節')).not.toBeVisible(); expect(screen.getByText('更多')).toBeVisible(); expect(screen.getByText('透明')).not.toBeVisible();",
      "  expect(screen.queryByText('沒有這個')).not.toBeInTheDocument(); const gone = screen.getByText('細節'); gone.remove(); expect(gone).not.toBeInTheDocument();",
      '});',
      "it('fails: text', () => { render(<Page />); expect(screen.getByRole('heading')).toHaveTextContent('咖啡'); });",
      "it('fails: attribute', () => { render(<Page />); expect(screen.getByRole('heading')).toHaveAttribute('title', '副標題'); });",
      "it('fails: value', () => { render(<Page />); expect(screen.getByLabelText('數量')).toHaveValue(4); });",
      "it('fails: focus', () => { render(<Page />); expect(screen.getByRole('switch')).toHaveFocus(); });",
      "it('fails: in the document', () => { render(<Page />); expect(screen.queryByText('沒有這個')).toBeInTheDocument(); });",
      "it('fails: checked on a heading', () => { render(<Page />); expect(screen.getByRole('heading')).toBeChecked(); });");
    const H1 = '<h1 title="主標題">  書店   </h1>';
    await thrice({ 'Page.tsx': page, 'Page.test.tsx': test }, [['Page.test.tsx', '', [
      ['passes', 'pass', ''],
      ['fails: text', 'fail', `AssertionError: expected ${H1} to have text content '咖啡'（Page.test.tsx 第 15 行）\nReceived: '書店'`],
      ['fails: attribute', 'fail', `AssertionError: expected ${H1} to have attribute title="副標題"（Page.test.tsx 第 16 行）\nReceived: title="主標題"`],
      ['fails: value', 'fail', 'AssertionError: expected <input aria-label="數量" type="number" value="3"> to have value 4（Page.test.tsx 第 17 行）\nReceived: 3'],
      ['fails: focus', 'fail', 'AssertionError: expected <div role="switch" aria-checked="false" aria-label="通知" tabindex="0">關</div> to have focus（Page.test.tsx 第 18 行）\nReceived focus on: <body>…</body>'],
      ['fails: in the document', 'fail', 'AssertionError: expected an element to be in the document, but got null（Page.test.tsx 第 19 行）'],
      ['fails: checked on a heading', 'fail', `TypeError: toBeChecked() works on inputs with type="checkbox" or type="radio" and on elements with role checkbox, radio or switch, not ${H1}（Page.test.tsx 第 20 行）`]]]]);
  }, 60_000);

  inBrowser('render, screen and within: queries by role and name, text, label, placeholder and test id; a missing or ambiguous element is a helpful error', async () => {
    const test = lines(
      "import { describe, expect, it } from 'vitest';",
      "import { render, screen, within } from '@testing-library/react';",
      "import { Counter } from './Counter';",
      '',
      "describe('queries', () => {",
      "  it('find what the user sees', () => {",
      "    const { container } = render(<><Counter /><input placeholder=\"搜尋\" data-testid=\"q\" /><label>名字 <input /></label><span aria-hidden=\"true\"><button>藏</button></span></>);",
      "    expect(container.parentElement).toBe(document.body);",
      "    expect(screen.getByRole('button', { name: /加/ })).toHaveTextContent('加一');",
      "    expect(screen.getAllByRole('button')).toHaveLength(2);",
      "    expect(screen.queryByRole('button', { name: '藏' })).toBeNull();",
      "    expect(screen.getByPlaceholderText('搜尋')).toBe(screen.getByTestId('q'));",
      "    expect(screen.getByLabelText('名字').tagName).toBe('INPUT');",
      "    expect(within(screen.getByRole('region')).getByText('目前是 0')).toBeInTheDocument();",
      "    expect(screen.queryAllByText('沒有')).toEqual([]);",
      '  });',
      "  it('nothing found by role', () => { render(<Counter />); screen.getByRole('button', { name: '減一' }); });",
      "  it('more than one', () => { render(<Counter />); screen.getByRole('button'); });",
      "  it('nothing found by text', () => { render(<Counter />); screen.getByText('目前是'); });",
      "  it('a label without its control', () => { render(<label>孤單</label>); screen.getByLabelText('孤單'); });",
      '});');
    await thrice({ 'Counter.tsx': COUNTER, 'queries.test.tsx': test }, [['queries.test.tsx', '', [
      ['queries > find what the user sees', 'pass', ''],
      ['queries > nothing found by role', 'fail', 'TestingLibraryElementError: Unable to find an accessible element with the role "button" and name "減一"（queries.test.tsx 第 17 行）\n\nHere are the accessible roles:\n\n  region: "計數器"\n  heading: "計數器"\n  paragraph: ""\n  button: "加一", "歸零"'],
      ['queries > more than one', 'fail', 'TestingLibraryElementError: Found multiple elements with the role "button"（queries.test.tsx 第 18 行）\n\n(If this is intentional, use getAllByRole or queryAllByRole.)'],
      ['queries > nothing found by text', 'fail', 'TestingLibraryElementError: Unable to find an element with the text: 目前是. The text may be split across several elements (a query reads each element\'s own text).（queries.test.tsx 第 19 行）\n\n<body>\n  <div>\n    <section aria-labelledby="t">\n      <h2 id="t">\n        計數器\n      </h2>\n      <p>\n        目前是\n        0\n      </p>\n      <button type="button">\n        加一\n      </button>\n      <button type="button" disabled="">\n        歸零\n      </button>\n    </section>\n  </div>\n</body>'],
      ['queries > a label without its control', 'fail', 'TestingLibraryElementError: Found a label with the text of: 孤單, however no form control was found associated to that label. Make sure you are using the "for" attribute or "aria-labelledby" attribute correctly.（queries.test.tsx 第 20 行）']]]]);
  }, 60_000);

  inBrowser('user-event actions are asynchronous, as in the library (FE12): without await, an assertion right after a click or a type sees the page as it was, and the test fails; awaited, they pass', async () => {
    const forgot = lines(
      "import { expect, it } from 'vitest';",
      "import { render, screen } from '@testing-library/react';",
      "import userEvent from '@testing-library/user-event';",
      "import { Counter } from './Counter';",
      "import { Name } from './Name';",
      '',
      "it('click without await', () => {",
      '  const user = userEvent.setup();',
      '  render(<Counter />);',
      "  user.click(screen.getByRole('button', { name: '加一' }));",
      "  expect(screen.getByText('目前是 1')).toBeInTheDocument();",
      '});',
      "it('click with await', async () => {",
      '  const user = userEvent.setup();',
      '  render(<Counter />);',
      "  await user.click(screen.getByRole('button', { name: '加一' }));",
      "  expect(screen.getByText('目前是 1')).toBeInTheDocument();",
      '});',
      "it('type without await', () => {",
      '  const user = userEvent.setup();',
      '  render(<Name />);',
      "  user.type(screen.getByRole('textbox', { name: '名字' }), '小安');",
      "  expect(screen.getByRole('textbox', { name: '名字' })).toHaveValue('小安');",
      '});');
    const name = "import { useState } from 'react';\n\nexport function Name() {\n  const [v, setV] = useState('');\n  return <label>名字 <input value={v} onChange={e => setV(e.target.value)} /></label>;\n}";
    const steps: WebStep[] = [{ check: 'tests', pass: true, name: 'with await', label: 'awaited: passes' }, { check: 'tests', pass: false, name: 'click without await', label: 'a click without await: fails' }, { check: 'tests', pass: false, name: 'type without await', label: 'a type without await: fails' }];
    for (let i = 0; i < 3; i++) {
      const r = await run({ 'Counter.tsx': COUNTER, 'Name.tsx': name, 'forgot.test.tsx': forgot }, steps);
      expect(shown(steps, r).map(x => [x[0], x[1]])).toEqual([['awaited: passes', true], ['a click without await: fails', true], ['a type without await: fails', true]]);
      expect(report(r)).toEqual([['forgot.test.tsx', '', [
        ['click without await', 'fail', expect.stringMatching(/^TestingLibraryElementError: Unable to find an element with the text: 目前是 1\..*（forgot\.test\.tsx 第 11 行）/s)],
        ['click with await', 'pass', ''],
        ['type without await', 'fail', "AssertionError: expected <input value=\"\"> to have value '小安'（forgot.test.tsx 第 23 行）\nReceived: ''"],
      ]]]);
    }
  }, 60_000);
  inBrowser('a controlled form: user.type goes key by key through React\'s onChange, then click, keyboard, selectOptions, clear and tab', async () => {
    const form = lines(
      "import { useState, type FormEvent } from 'react';",
      '',
      'export function Signup({ onSave }: { onSave: (data: { name: string; plan: string; news: boolean }) => void }) {',
      "  const [name, setName] = useState('');",
      "  const [plan, setPlan] = useState('free');",
      '  const [news, setNews] = useState(false);',
      "  const [error, setError] = useState('');",
      '  function submit(e: FormEvent<HTMLFormElement>) {',
      '    e.preventDefault();',
      "    if (!name.trim()) { setError('請輸入名字'); return; }",
      "    setError('');",
      '    onSave({ name, plan, news });',
      '  }',
      '  return <form onSubmit={submit} aria-label="註冊">',
      '    <label htmlFor="name">名字</label>',
      '    <input id="name" value={name} onChange={e => setName(e.target.value.toUpperCase())} placeholder="你的名字" maxLength={8} />',
      '    <label><input type="checkbox" checked={news} onChange={e => setNews(e.target.checked)} />訂閱電子報</label>',
      '    <label htmlFor="plan">方案</label>',
      '    <select id="plan" value={plan} onChange={e => setPlan(e.target.value)}><option value="free">免費</option><option value="pro">專業</option></select>',
      '    <textarea aria-label="留言" />',
      '    <button type="submit">送出</button>',
      '    {error && <p role="alert">{error}</p>}',
      '  </form>;',
      '}');
    const test = lines(
      "import { expect, it, vi } from 'vitest';",
      "import { render, screen } from '@testing-library/react';",
      "import userEvent from '@testing-library/user-event';",
      "import { Signup } from './Signup';",
      '',
      "it('types, checks, selects and submits with Enter', async () => {",
      '  const user = userEvent.setup();',
      '  const onSave = vi.fn();',
      '  render(<Signup onSave={onSave} />);',
      "  await user.click(screen.getByRole('button', { name: '送出' }));",
      "  expect(screen.getByRole('alert')).toHaveTextContent('請輸入名字');",
      '  expect(onSave).not.toHaveBeenCalled();',
      "  const name = screen.getByLabelText('名字');",
      "  await user.type(name, 'ada lovelace');",
      "  expect(name).toHaveValue('ADA LOVE');",
      "  expect(screen.getByPlaceholderText('你的名字')).toBe(name);",
      "  await user.type(name, '{Backspace}{Backspace}');",
      "  expect(name).toHaveValue('ADA LO');",
      "  await user.click(screen.getByLabelText('訂閱電子報'));",
      "  expect(screen.getByRole('checkbox', { name: '訂閱電子報' })).toBeChecked();",
      "  await user.selectOptions(screen.getByLabelText('方案'), '專業');",
      "  expect(screen.getByLabelText('方案')).toHaveValue('pro');",
      "  await user.type(screen.getByLabelText('留言'), 'a{Enter}b');",
      "  expect(screen.getByLabelText('留言')).toHaveValue('a\\nb');",
      '  await user.click(name);',
      "  await user.keyboard('{Enter}');",
      '  expect(onSave).toHaveBeenCalledTimes(1);',
      "  expect(onSave).toHaveBeenCalledWith({ name: 'ADA LO', plan: 'pro', news: true });",
      "  expect(screen.queryByRole('alert')).not.toBeInTheDocument();",
      '});',
      "it('clears, tabs, and presses Space on the checkbox', async () => {",
      '  const user = userEvent.setup();',
      '  render(<Signup onSave={vi.fn()} />);',
      "  const name = screen.getByLabelText('名字');",
      "  await user.type(name, 'x');",
      '  await user.clear(name);',
      "  expect(name).toHaveValue('');",
      '  await user.tab();',
      "  expect(screen.getByRole('checkbox')).toHaveFocus();",
      "  await user.keyboard(' ');",
      "  expect(screen.getByRole('checkbox')).toBeChecked();",
      '  await user.tab({ shift: true });',
      '  expect(name).toHaveFocus();',
      "  await user.keyboard('hi{Tab}');",
      "  expect(name).toHaveValue('HI');",
      "  expect(screen.getByRole('checkbox')).toHaveFocus();",
      '});',
      "it('an unsupported key descriptor is an error', async () => {",
      '  const user = userEvent.setup();',
      '  render(<Signup onSave={vi.fn()} />);',
      "  await user.keyboard('{Shift>}A{/Shift}');",
      '});');
    await thrice({ 'Signup.tsx': form, 'Signup.test.tsx': test }, [['Signup.test.tsx', '', [
      ['types, checks, selects and submits with Enter', 'pass', ''],
      ['clears, tabs, and presses Space on the checkbox', 'pass', ''],
      ['an unsupported key descriptor is an error', 'fail', "Error: user.keyboard(): '{Shift>}' is not part of this teaching subset (a key name such as {Enter}, {Backspace} or {ArrowDown})（Signup.test.tsx 第 51 行）"]]]]);
  }, 60_000);

  inBrowser('typing into a number field keeps -5, 1.5 and 1e3 as a browser does, with the same value at each key; a controlled React field too', async () => {
    const field = lines(
      "import { useState } from 'react';",
      'export function Amount({ onValues }: { onValues: (v: string) => void }) {',
      "  const [n, setN] = useState(0);",
      '  return <input aria-label="數量" type="number" value={Number.isNaN(n) ? \'\' : n} onChange={e => { onValues(e.target.value); setN(e.target.valueAsNumber); }} />;',
      '}');
    const test = lines(
      "import { expect, it, vi } from 'vitest';",
      "import { render, screen } from '@testing-library/react';",
      "import userEvent from '@testing-library/user-event';",
      "import { Amount } from './Amount';",
      "it('types into a plain number field', async () => {",
      "  const seen: string[] = [];",
      "  render(<input aria-label=\"n\" type=\"number\" onInput={e => seen.push((e.target as HTMLInputElement).value)} />);",
      "  const n = screen.getByLabelText('n'), user = userEvent.setup();",
      "  await user.type(n, '-5'); expect(n).toHaveValue(-5);",
      "  await user.clear(n); seen.length = 0;",
      "  await user.type(n, '1.5'); expect(n).toHaveValue(1.5); expect(seen).toEqual(['1', '1', '1.5']);",
      "  await user.clear(n); seen.length = 0;",
      "  await user.type(n, '1e3'); expect(n).toHaveValue(1000); expect(seen).toEqual(['1', '', '1e3']);",
      "  await user.type(n, '{Backspace}'); expect(n).not.toHaveValue();",
      "  await user.type(n, '{Backspace}'); expect(n).toHaveValue(1);",
      '});',
      "it('a controlled React number field', async () => {",
      '  const onValues = vi.fn();',
      '  render(<Amount onValues={onValues} />);',
      "  const n = screen.getByLabelText('數量');",
      '  await userEvent.setup().clear(n);',
      "  await userEvent.setup().type(n, '-2.5');",
      '  expect(n).toHaveValue(-2.5);',
      // React calls onChange only when the value read changes, as in a browser: not for - (still empty) or -2. (still -2).
      "  expect(onValues.mock.calls.map(c => c[0])).toEqual(['', '-2', '-2.5']);",
      '});');
    await thrice({ 'Amount.tsx': field, 'Amount.test.tsx': test }, [['Amount.test.tsx', '', [['types into a plain number field', 'pass', ''], ['a controlled React number field', 'pass', '']]]]);
  }, 60_000);
  inBrowser('findBy and waitFor after a fetch through the pretend server, on the virtual clock; a server too slow for findBy fails it', async () => {
    const books = lines(
      "import { useEffect, useState } from 'react';",
      '',
      'type Book = { id: number; title: string };',
      'export function Books() {',
      '  const [books, setBooks] = useState<Book[] | null>(null);',
      "  const [error, setError] = useState('');",
      '  useEffect(() => {',
      "    fetch('/api/books').then(r => { if (!r.ok) throw new Error('HTTP ' + r.status); return r.json(); }).then(setBooks, (e: Error) => setError(e.message));",
      '  }, []);',
      '  if (error) return <p role="alert">載入失敗：{error}</p>;',
      '  if (!books) return <p>載入中…</p>;',
      '  return <ul aria-label="書單">{books.map(b => <li key={b.id}>{b.title}</li>)}</ul>;',
      '}');
    const test = lines(
      "import { expect, it } from 'vitest';",
      "import { render, screen, waitFor } from '@testing-library/react';",
      "import { Books } from './Books';",
      '',
      "it('shows loading, then the books from the server', async () => {",
      '  render(<Books />);',
      "  expect(screen.getByText('載入中…')).toBeInTheDocument();",
      "  const list = await screen.findByRole('list', { name: '書單' });",
      "  expect(list).toHaveTextContent('小王子');",
      "  expect(screen.getAllByRole('listitem')).toHaveLength(2);",
      "  expect(await screen.findAllByRole('listitem')).toHaveLength(2);",
      "  expect(screen.queryByText('載入中…')).toBeNull();",
      '});',
      "it('waits with waitFor too', async () => {",
      '  render(<Books />);',
      "  await waitFor(() => expect(screen.getByText('海底兩萬里')).toBeInTheDocument());",
      '});');
    const api = (delay: number, status = 200) => ({ api: [{ path: '/api/books', status, delay, body: [{ id: 1, title: '小王子' }, { id: 2, title: '海底兩萬里' }] }] });
    const ok = [['Books.test.tsx', '', [['shows loading, then the books from the server', 'pass', ''], ['waits with waitFor too', 'pass', '']]]];
    const started = Date.now();
    await thrice({ 'Books.tsx': books, 'Books.test.tsx': test }, ok, api(800));
    // 2 × 800 ms on the server, three times over: on the virtual clock, not in real time.
    expect(Date.now() - started).toBeLessThan(20_000);
    const slow = await run({ 'Books.tsx': books, 'Books.test.tsx': test }, PASS, api(1500));
    expect(report(slow)[0][2]).toEqual([
      ['shows loading, then the books from the server', 'fail', 'TestingLibraryElementError: Unable to find an accessible element with the role "list" and name "書單"（Books.test.tsx 第 8 行）\n\nHere are the accessible roles:\n\n  paragraph: ""'],
      ['waits with waitFor too', 'fail', "TestingLibraryElementError: Unable to find an element with the text: 海底兩萬里. The text may be split across several elements (a query reads each element's own text).（Books.test.tsx 第 16 行）\n\n<body>\n  <div>\n    <p>\n      載入中…\n    </p>\n  </div>\n</body>"]]);
    const failing = await run({ 'Books.tsx': books, 'Books.test.tsx': "import { expect, it } from 'vitest';\nimport { render, screen } from '@testing-library/react';\nimport { Books } from './Books';\nit('shows the error', async () => {\n  render(<Books />);\n  expect(await screen.findByRole('alert')).toHaveTextContent('HTTP 500');\n});" }, PASS, api(100, 500));
    expect(report(failing)).toEqual([['Books.test.tsx', '', [['shows the error', 'pass', '']]]]);
    expect(failing.requests.map(q => [q.path, q.status])).toEqual([['/api/books', 500]]);
  }, 90_000);

  inBrowser('vi.fn records its calls and answers as told; vi.spyOn calls through and is restored after its file; render does React\'s work at once and throws what a component throws', async () => {
    const greeting = lines(
      "import { useEffect, useState } from 'react';",
      'export function Greeting({ load, onHello }: { load: (id: number) => Promise<string>; onHello?: (name: string) => void }) {',
      "  const [name, setName] = useState('');",
      '  useEffect(() => { load(7).then(setName); }, [load]);',
      '  return <p onClick={() => onHello?.(name)}>{name ? `你好，${name}` : \'…\'}</p>;',
      '}',
      'export function Chain() {',
      '  const [n, setN] = useState(0);',
      '  useEffect(() => { if (n < 3) setN(n + 1); }, [n]);',
      '  return <p>effect ran {n} times</p>;',
      '}',
      "export function Boom(): JSX.Element { throw new Error('boom'); }");
    const first = lines(
      "import { expect, it, vi } from 'vitest';",
      "import { render, screen } from '@testing-library/react';",
      "import userEvent from '@testing-library/user-event';",
      "import { Boom, Chain, Greeting } from './Greeting';",
      "it('a mock with a resolved value, and its calls', async () => {",
      "  const load = vi.fn().mockResolvedValue('小安');",
      '  const onHello = vi.fn();',
      '  render(<Greeting load={load} onHello={onHello} />);',
      "  expect(await screen.findByText('你好，小安')).toBeInTheDocument();",
      '  expect(load).toHaveBeenCalledWith(7);',
      '  expect(load.mock.calls).toEqual([[7]]);',
      "  await userEvent.setup().click(screen.getByText('你好，小安'));",
      "  expect(onHello).toHaveBeenCalledWith('小安');",
      "  const twice = vi.fn((n: number) => n * 2).mockReturnValue(5);",
      '  expect(twice(1)).toBe(5);',
      '  twice.mockImplementation(n => n * 3);',
      '  expect(twice(2)).toBe(6);',
      '  expect(twice).toHaveBeenCalledTimes(2);',
      '  twice.mockRestore();',
      '  expect(twice(2)).toBe(4);',
      '});',
      "it('a spy', () => {",
      "  const spy = vi.spyOn(Math, 'random').mockReturnValue(0.25);",
      '  expect(Math.random()).toBe(0.25);',
      '  expect(spy).toHaveBeenCalledTimes(1);',
      "  const json = vi.spyOn(JSON, 'stringify');",
      "  expect(JSON.stringify({ a: 1 })).toBe('{\"a\":1}');",
      '  expect(json).toHaveBeenCalledWith({ a: 1 });',
      '});',
      "it('render does the effects and the updates they cause at once', () => {",
      '  render(<Chain />);',
      "  expect(screen.getByText('effect ran 3 times')).toBeInTheDocument();",
      '});',
      "it('render throws what the component throws', () => {",
      "  expect(() => render(<Boom />)).toThrow('boom');",
      '});',
      "it('fails: called with other arguments', () => { const f = vi.fn(); f('a', 1); f('b'); expect(f).toHaveBeenCalledWith('a', 2); });",
      "it('fails: not a mock', () => { expect(Math.max).toHaveBeenCalled(); });",
      "it('fails: called', () => { const f = vi.fn(); expect(f).toHaveBeenCalledTimes(1); });");
    const second = lines(
      "import { expect, it } from 'vitest';",
      "it('the spies of the other file are gone', () => {",
      "  expect(Math.random()).not.toBe(0.25);",
      "  expect(() => expect(JSON.stringify).toHaveBeenCalled()).toThrow('is not a spy');",
      '});');
    const expected = [['a.test.tsx', '', [
      ['a mock with a resolved value, and its calls', 'pass', ''], ['a spy', 'pass', ''], ['render does the effects and the updates they cause at once', 'pass', ''], ['render throws what the component throws', 'pass', ''],
      ['fails: called with other arguments', 'fail', "AssertionError: expected \"spy\" to be called with arguments: [ 'a', 2 ]（a.test.tsx 第 37 行）\n\nReceived calls:\n  1: [ 'a', 1 ]\n  2: [ 'b' ]"],
      ['fails: not a mock', 'fail', 'TypeError: [Function max] is not a spy or a call to a spy (make one with vi.fn() or vi.spyOn())（a.test.tsx 第 38 行）'],
      ['fails: called', 'fail', 'AssertionError: expected "spy" to be called 1 times, but got 0 times（a.test.tsx 第 39 行）']]],
      ['b.test.ts', '', [['the spies of the other file are gone', 'pass', '']]]];
    // The component's error was thrown by render, not left in the console.
    await thrice({ 'Greeting.tsx': greeting, 'a.test.tsx': first, 'b.test.ts': second }, expected);
  }, 60_000);

  inBrowser('isolation: each test renders into a clean body, each file gets fresh modules, and the page\'s own content is set aside and back', async () => {
    const modules = {
      'Counter.tsx': COUNTER,
      'store.ts': 'let count = 0;\nexport const next = (): number => ++count;',
      'main.tsx': "import { createRoot } from 'react-dom/client';\nimport { Counter } from './Counter';\nimport { next } from './store';\n\nnext();\ncreateRoot(document.getElementById('root')!).render(<Counter start={5} />);",
      'a.test.tsx': lines(
        "import { expect, it } from 'vitest';",
        "import { render, screen } from '@testing-library/react';",
        "import userEvent from '@testing-library/user-event';",
        "import { Counter } from './Counter';",
        "import { next } from './store';",
        "it('the page\\'s own counter is not there', async () => {",
        "  expect(document.body.children).toHaveLength(0);",
        "  expect(screen.queryByText('目前是 5')).toBeNull();",
        '  render(<Counter />);',
        "  await userEvent.setup().click(screen.getByRole('button', { name: '加一' }));",
        "  expect(screen.getByText('目前是 1')).toBeInTheDocument();",
        "  document.body.appendChild(document.createElement('aside'));",
        '});',
        "it('the last test\\'s component is gone', () => {",
        "  expect(screen.queryByRole('region')).toBeNull();",
        '  render(<Counter />);',
        "  expect(screen.getByText('目前是 0')).toBeInTheDocument();",
        '});',
        "it('a module keeps its state within a file', () => { expect(next()).toBe(1); expect(next()).toBe(2); });"),
      'b.test.ts': "import { expect, it } from 'vitest';\nimport { next } from './store';\nit('another file gets a fresh module', () => {\n  expect(document.querySelectorAll('aside')).toHaveLength(0);\n  expect(next()).toBe(1);\n});",
    };
    const steps: WebStep[] = [...PASS, { check: 'text', selector: '#root p', text: '目前是 5', label: 'the page is back' }, { do: 'click', selector: '#root button' },
      { check: 'text', selector: '#root p', text: '目前是 6', label: 'and still works' }, { check: 'count', selector: 'aside', count: 0, label: 'nothing of the tests is left' }];
    for (let i = 0; i < 3; i++) {
      const r = await run(modules, steps, undefined, '<div id="root"></div>\n<script type="module" src="main.tsx"></script>');
      expect(shown(steps, r)).toEqual(steps.filter(s => 'check' in s).map(s => [(s as { label: string }).label, true, '']));
      expect(report(r)).toEqual([['a.test.tsx', '', [['the page\'s own counter is not there', 'pass', ''], ['the last test\'s component is gone', 'pass', ''], ['a module keeps its state within a file', 'pass', '']]], ['b.test.ts', '', [['another file gets a fresh module', 'pass', '']]]]);
      expect(treeLines(r.tree).filter(l => /script|div#root/.test(l))).toEqual(['    div#root', '    script [type="module" data-file="main.tsx"]']);
    }
  }, 60_000);

  inBrowser('a test file that cannot be loaded fails as a whole with its error (a missing module, a syntax error, an error in describe, no tests); the other files still run', async () => {
    const r = await run({
      'ok.test.ts': "import { expect, it } from 'vitest';\nit('runs', () => { expect(1).toBe(1); });",
      'missing.test.ts': "import { expect, it } from 'vitest';\nimport { nope } from './nope';\nit('never runs', () => { expect(nope).toBe(1); });",
      'broken.test.ts': "import { it } from 'vitest';\nit('x', () => {\n  const x = ;\n});",
      'empty.test.ts': "import { describe, it } from 'vitest';\ndescribe('nothing yet', () => {\n  if (Math.random() > 2) it('never', () => {});\n});",
    }, [...PASS, ...CAUGHT]);
    expect(report(r)).toEqual([
      ['ok.test.ts', '', [['runs', 'pass', '']]],
      ['missing.test.ts', "Error: Cannot find module './nope' from 'missing.test.ts'（missing.test.ts 第 2 行）", []],
      ['broken.test.ts', "SyntaxError: Unexpected token ';'（broken.test.ts 第 3 行）", []],
      ['empty.test.ts', 'Error: No test found in empty.test.ts', []]]);
    expect(shown([...PASS, ...CAUGHT], r)).toEqual([['the tests pass', false, "1 個測試：1 個通過、0 個失敗；3 個測試檔無法執行。missing.test.ts 無法執行：Error: Cannot find module './nope' from 'missing.test.ts'（missing.test.ts 第 2 行）"], ['the tests catch it', true, '']]);
    expect(r.diagnostics?.map(d => [d.file, d.code]).sort()).toEqual([['broken.test.ts', 1109], ['missing.test.ts', 2307]]);
    const thrown = await run({ 'sum.ts': SUM, 'sum.test.ts': "import { describe, it } from 'vitest';\nimport { sum } from './sum';\ndescribe('sum', () => {\n  throw new Error('set-up failed: ' + sum(1, 1));\n});", 'async.test.ts': "import { describe, it } from 'vitest';\ndescribe('later', async () => {\n  it('x', () => {});\n});" });
    expect(report(thrown)).toEqual([['sum.test.ts', 'Error: set-up failed: 2（sum.test.ts 第 4 行）', []],
      ['async.test.ts', 'Error: describe() runs its callback at once while the file loads: it cannot be async (await inside the tests instead)（async.test.ts 第 2 行）', []]]);
  });

  inBrowser('a test that never settles, or waits too long on the clock, times out; the next test still runs; it all takes little real time', async () => {
    const test = lines(
      "import { expect, it } from 'vitest';",
      "it('never settles', () => new Promise<void>(() => {}));",
      "it('waits too long on the clock', async () => { await new Promise(r => setTimeout(r, 6000)); });",
      "it('an interval keeps the clock going, but not forever', async () => { setInterval(() => {}, 100); await new Promise(() => {}); });",
      "it('runs after them', () => { expect(1).toBe(1); });");
    const started = Date.now();
    const r = await run({ 'slow.test.ts': test }, [...PASS, ...CAUGHT]);
    expect(Date.now() - started).toBeLessThan(5000);
    expect(report(r)).toEqual([['slow.test.ts', '', [
      ['never settles', 'fail', 'Error: Test timed out: it waits for something that never happens (nothing is left on the clock: no timer, no waitFor)'],
      ['waits too long on the clock', 'fail', 'Error: Test timed out in 5000ms (on the virtual clock)'],
      ['an interval keeps the clock going, but not forever', 'fail', 'Error: Test timed out in 5000ms (on the virtual clock)'],
      ['runs after them', 'pass', '']]]]);
    // A test that loops forever is stopped by the loop guard, as the page's own code is.
    const loop = await run({ 'loop.test.ts': "import { it } from 'vitest';\nit('loops', () => {\n  while (true) {}\n});\nit('next', () => {});" });
    expect(report(loop)[0][2]).toEqual([['loops', 'fail', 'Error: 迴圈執行太久，已被停止（可能是不會結束的迴圈）（loop.test.ts 第 3 行）'], ['next', 'pass', '']]);
  }, 60_000);

  inBrowser('a page that is slow to answer is not one that never does; a test that uses up its real time is marked as such, not as a failure (FIX-CHECK-TURNS)', async () => {
    // Each hop is a task of its own that keeps the thread busy for 30 ms, as a slow device or a busy page does.
    const hops = lines(
      "import { expect, it } from 'vitest';",
      'const hop = () => new Promise<void>(next => {',
      '  const { port1, port2 } = new MessageChannel();',
      '  port1.onmessage = () => { const end = performance.now() + 30; while (performance.now() < end) {} next(); };',
      '  port2.postMessage(0);',
      '});',
      'const work = async (n: number) => { for (let i = 0; i < n; i++) await hop(); };');
    const slow = await run({ 'slow.test.ts': `${hops}\nit('answers after 0.9 s', async () => { await work(30); expect(1).toBe(1); });` }, [...PASS, ...CAUGHT]);
    expect(report(slow)).toEqual([['slow.test.ts', '', [['answers after 0.9 s', 'pass', '']]]]);
    const late = await run({ 'late.test.ts': `${hops}\nit('a', async () => { await work(90); });\nit('b', async () => { await work(90); });\nit('c', () => { expect(1).toBe(2); });` }, [...PASS, ...CAUGHT]);
    expect(late.tests!.files[0].tests).toEqual([
      { name: 'a', state: 'fail', late: true, message: 'Error: Test timed out: still running after 2000 ms of real time' },
      { name: 'b', state: 'fail', late: true, message: 'Error: Test timed out: still running after 2000 ms of real time' },
      { name: 'c', state: 'fail', late: true, message: 'Not run: the tests used up their 4000 ms of real time' }]);
    expect(judge([...PASS, ...CAUGHT], late.results).map(x => [x.ok, x.unfinished])).toEqual([[false, true], [false, true]]);
  }, 60_000);

  inBrowser('a test that waits is told apart from one that works: work in small slices is never taken for silence, and neither goes on for ever (FIX-CHECK-TURNS)', async () => {
    // Work cut into tasks of 1 ms, as code that keeps a page responsive does: none of it is on the test's clock.
    const slices = lines(
      "import { expect, it } from 'vitest';",
      'const slice = () => new Promise<void>(next => {',
      '  const { port1, port2 } = new MessageChannel();',
      '  port1.onmessage = () => { const end = performance.now() + 1; while (performance.now() < end) {} next(); };',
      '  port2.postMessage(0);',
      '});');
    const one = async (name: string, body: string) => {
      const started = Date.now(), r = await run({ 'a.test.ts': `${slices}\nit('${name}', ${body});\nit('runs after it', () => { expect(1).toBe(1); });` }, [...PASS, ...CAUGHT]);
      expect(Date.now() - started).toBeLessThan(WEB_LIMITS.timeoutMs);
      expect(r.tests!.files[0].tests[1]).toEqual({ name: 'runs after it', state: 'pass' });
      return { test: r.tests!.files[0].tests[0], judged: judge([...PASS, ...CAUGHT], r.results).map(x => [x.ok, x.unfinished]) };
    };
    // Still at work after 1.5 s: it is waited for, and passes.
    expect((await one('works', 'async () => { const end = performance.now() + 1500; while (performance.now() < end) await slice(); expect(1).toBe(1); }')).test).toEqual({ name: 'works', state: 'pass' });
    // Reads that the browser does out of sight, for 0.3 s: the looks leave them time.
    expect((await one('reads', "async () => { const end = performance.now() + 300; while (performance.now() < end) await new Blob(['x']).text(); expect(1).toBe(1); }")).test).toEqual({ name: 'reads', state: 'pass' });
    // Nothing happens and nothing will: it is stopped, as a failure of the test, not as a slow device.
    const silent = await one('waits', '() => new Promise<void>(() => {})');
    expect(silent.test).toEqual({ name: 'waits', state: 'fail', message: 'Error: Test timed out: it waits for something that never happens (nothing is left on the clock: no timer, no waitFor)' });
    expect(silent.judged).toEqual([[false, undefined], [true, undefined]]);
    // At work without an end: it is stopped when its real time is used up. Whether it would have passed is not known.
    const endless = await one('never ends', 'async () => { for (;;) await slice(); }');
    expect(endless.test).toEqual({ name: 'never ends', state: 'fail', late: true, message: 'Error: Test timed out: still running after 2000 ms of real time' });
    expect(endless.judged).toEqual([[false, true], [false, true]]);
  }, 60_000);

  inBrowser('.skip and .only; a tests check by name and with a minimum', async () => {
    const test = lines(
      "import { describe, expect, it, test } from 'vitest';",
      "describe('sum', () => {",
      "  it('adds', () => { expect(1 + 1).toBe(2); });",
      "  it.skip('later', () => { expect(1).toBe(2); });",
      "  test('fails on purpose', () => { expect(1).toBe(2); });",
      '});');
    const steps: WebStep[] = [
      { check: 'tests', pass: true, name: 'adds', label: 'by name' },
      { check: 'tests', pass: false, name: 'on purpose', label: 'one that fails' },
      { check: 'tests', pass: true, label: 'all' },
      { check: 'tests', pass: true, name: 'later', label: 'a skipped one' },
      { check: 'tests', pass: true, name: 'nothing', label: 'no such test' },
      { check: 'tests', pass: true, name: 'adds', min: 2, label: 'too few' },
      { check: 'tests', pass: false, name: 'adds', label: 'one that passes' },
    ];
    const r = await run({ 'sum.test.ts': test }, steps);
    expect(report(r)).toEqual([['sum.test.ts', '', [['sum > adds', 'pass', ''], ['sum > later', 'skip', ''], ['sum > fails on purpose', 'fail', 'AssertionError: expected 1 to be 2 // Object.is equality（sum.test.ts 第 5 行）']]]]);
    expect(shown(steps, r)).toEqual([
      ['by name', true, ''], ['one that fails', true, ''],
      ['all', false, '3 個測試：1 個通過、1 個失敗、1 個略過。「sum > fails on purpose」失敗：AssertionError: expected 1 to be 2 // Object.is equality（sum.test.ts 第 5 行）'],
      ['a skipped one', false, '3 個測試：1 個通過、1 個失敗、1 個略過：「sum > later」被略過（.skip 或 .only），檢查要每個測試都執行並通過。'],
      ['no such test', false, '找不到名稱包含「nothing」的測試（目前的測試：「sum > adds」、「sum > later」、「sum > fails on purpose」）。'],
      ['too few', false, '只有 1 個測試，至少要 2 個。'],
      ['one that passes', false, '「sum > adds」沒有失敗：它沒有抓到這個錯誤。']]);
    const only = await run({ 'only.test.ts': "import { describe, expect, it } from 'vitest';\nit('a', () => {});\ndescribe.only('b', () => {\n  it('c', () => { expect(1).toBe(1); });\n});\nit.only('d', () => {});" });
    expect(report(only)).toEqual([['only.test.ts', '', [['a', 'skip', ''], ['b > c', 'pass', ''], ['d', 'pass', '']]]]);
  });

  inBrowser('a live preview runs the tests too, on a virtual clock of their own, and gives the page its real timers back', async () => {
    const support = moduleSupport({ compile: checkModulesInNode, runtime: async () => reactRuntime() });
    const modules = {
      'main.ts': "document.querySelector('button')!.addEventListener('click', () => { setTimeout(() => { document.querySelector('output')!.textContent = 'later'; }, 20); });",
      'wait.test.ts': "import { expect, it } from 'vitest';\nit('waits 3 s on the clock', async () => {\n  const t0 = Date.now();\n  await new Promise(r => setTimeout(r, 3000));\n  const res = await fetch('/api/x');\n  expect(await res.json()).toEqual({ ok: true });\n  expect(Date.now() - t0).toBeLessThan(1000);\n});",
    };
    const prepared = await support.prepare(modules, []);
    const steps: WebStep[] = [{ check: 'tests', pass: true, label: 'report' }, { do: 'click', selector: 'button' }, { do: 'wait', ms: 300 }, { check: 'text', selector: 'output', text: 'later', label: 'a real timer fired' }];
    const r = await browser!.job({ sandbox: WEB_SANDBOX, srcdoc: webDocument({ html: '<button>go</button><output></output><script type="module" src="main.ts"></script>', modules }, 'live1', true, { api: [{ path: '/api/x', body: { ok: true }, delay: 500 }] }, prepared.build), nonce: 'live1', steps, width: 600, height: 400, timeoutMs: 10_000 });
    expect((r.results[0] as { report?: unknown }).report).toEqual({ files: [{ file: 'wait.test.ts', tests: [{ name: 'waits 3 s on the clock', state: 'pass' }] }] });
    expect(r.results[3].ok).toBe(true);
  });

  inBrowser('an exercise: tests for a function pass on it and catch each buggy variant; tests that miss a bug fail that variant', async () => {
    const tested = (body: string) => ({ modules: { 'sum.test.ts': `import { expect, it } from 'vitest';\nimport { sum } from './sum';\n${body}` } });
    const exercise: WebExercise = {
      id: 'sum-tests', title: '替 sum 寫測試', statement: 's', hints: ['h'], explanation: 'e',
      fixed: { html: '', modules: { 'sum.ts': SUM } },
      starter: tested("it('adds', () => {\n  // 寫下你的 expect\n});"),
      solution: tested("it('adds', () => {\n  expect(sum(2, 3)).toBe(5);\n});\nit('adds negatives', () => {\n  expect(sum(-2, -3)).toBe(-5);\n});"),
      steps: [{ check: 'tests', pass: true, min: 2, label: '至少兩個測試，而且都通過' }],
      mistakes: [{ files: tested("it('zero', () => {\n  expect(sum(0, 0)).toBe(0);\n});\nit('with zero', () => {\n  expect(sum(2, 0)).toBe(2);\n});"), why: '只用 0 測試，減法也會通過' }],
      variants: [
        { title: 'sum 用了減法', fixed: { modules: { 'sum.ts': SUM.replace('a + b', 'a - b') } }, steps: [{ check: 'tests', pass: false, label: '你的測試抓得到「用了減法」這個錯誤' }] },
        { title: 'sum 忘了第二個數', fixed: { modules: { 'sum.ts': SUM.replace('a + b', 'a') } }, steps: [{ check: 'tests', pass: false, label: '你的測試抓得到「忘了第二個數」這個錯誤' }] },
      ],
    };
    expect(webContentProblems({ examples: [], exercises: [exercise] })).toEqual([]);
    const solved = await checkWebExercise(exercise, exercise.solution, browser!.run);
    expect(solved).toMatchObject({ ok: true, results: [{ ok: true }], hidden: [{ title: 'sum 用了減法', ok: true }, { title: 'sum 忘了第二個數', ok: true }] });
    // The starter has a test that asserts nothing: it "passes", but it is one test; and it catches no bug.
    const starter = await checkWebExercise(exercise, exercise.starter, browser!.run);
    expect(starter.results).toEqual([{ label: '至少兩個測試，而且都通過', ok: false, message: '只有 1 個測試，至少要 2 個。' }]);
    expect(starter.hidden.map(h => h.ok)).toEqual([false, false]);
    const missed = await checkWebExercise(exercise, exercise.mistakes[0].files, browser!.run);
    expect([missed.ok, missed.results[0].ok, missed.hidden.map(h => h.ok)]).toEqual([false, true, [false, false]]);
    expect(await webBehaviourProblems({ examples: [], exercises: [exercise] }, browser!.run)).toEqual([]);
  }, 90_000);

  inBrowser('an exercise: a component test by role and name passes, and fails on a button without a name and on a broken click handler', async () => {
    const exercise: WebExercise = {
      id: 'counter-test', title: '替計數器寫元件測試', statement: 's', hints: ['h'], explanation: 'e',
      fixed: { html: '', modules: { 'Counter.tsx': COUNTER } },
      starter: { modules: { 'Counter.test.tsx': "import { it } from 'vitest';\nimport { render } from '@testing-library/react';\nimport { Counter } from './Counter';\n\nit('counts clicks', () => {\n  render(<Counter />);\n});" } },
      solution: { modules: { 'Counter.test.tsx': COUNTER_TEST } },
      steps: [{ check: 'tests', pass: true, min: 2, label: '測試都通過' }],
      // A test that queries by class: the variant whose class changed is the brittle case, but here the button has no class at all.
      mistakes: [{ files: { modules: { 'Counter.test.tsx': COUNTER_TEST.replace("getByRole('button', { name: '加一' })", "getAllByRole('button')[0]").replaceAll("getByRole('button', { name: '加一' })", "getAllByRole('button')[0]") } }, why: '不看名稱，按到的按鈕換位置就錯了' }],
      variants: [
        { title: '按鈕沒有名稱', fixed: { modules: { 'Counter.tsx': COUNTER.replace('>加一</button>', '><span aria-hidden="true">＋</span></button>') } }, steps: [{ check: 'tests', pass: false, label: '抓得到沒有名稱的按鈕' }] },
        { title: '點擊沒有作用', fixed: { modules: { 'Counter.tsx': COUNTER.replace('setN(n + 1)', 'setN(n)') } }, steps: [{ check: 'tests', pass: false, label: '抓得到壞掉的點擊' }] },
        { title: '按鈕換了順序', fixed: { modules: { 'Counter.tsx': COUNTER.replace(/(\s*<button[^\n]*加一<\/button>)(\s*<button[^\n]*歸零<\/button>)/, '$2$1') } }, steps: [{ check: 'tests', pass: true, label: '換了順序、行為不變，測試仍然通過' }] },
      ],
    };
    expect(webContentProblems({ examples: [], exercises: [exercise] })).toEqual([]);
    for (let i = 0; i < 3; i++) {
      const solved = await checkWebExercise(exercise, exercise.solution, browser!.run);
      expect(solved).toMatchObject({ ok: true, hidden: [{ ok: true }, { ok: true }, { ok: true }] });
    }
    const brittle = await checkWebExercise(exercise, exercise.mistakes[0].files, browser!.run);
    expect([brittle.ok, brittle.hidden.map(h => h.ok)]).toEqual([false, [false, true, false]]);
    expect((await checkWebExercise(exercise, exercise.starter, browser!.run)).ok).toBe(false);
  }, 120_000);
});

describe('dialogs, names and focus as a browser has them (FE-3, for FE13)', () => {
  const run = (files: WebFiles, steps: WebStep[], setup?: WebSetup) => browser!.run({ files, steps, viewport: WEB_VIEWPORT, setup });
  const shown = (steps: WebStep[], r: WebRun) => judge(steps, r.results).map(x => [x.label, x.ok, x.message]);
  const allPass = (steps: WebStep[], r: WebRun) => expect(shown(steps, r)).toEqual(steps.filter(s => 'check' in s).map(x => [(x as { label: string }).label, true, '']));
  inBrowser('Escape on a modal dialog fires a cancelable cancel, then closes it; a cancelled cancel keeps it open; a dialog opened with the attribute, and a cancelled keydown, do nothing', async () => {
    const html = '<button id="open">開</button> <label><input type="checkbox" id="keep">攔下</label>\n<dialog id="d"><p>內容</p><input id="trap"><button id="in">裡面</button></dialog>\n<dialog id="plain" open><button id="pin">p</button></dialog>\n<p id="log"></p>';
    const js = "const d = document.getElementById('d'), log = [];\nconst note = (s) => { log.push(s); document.getElementById('log').textContent = log.join(','); };\nd.addEventListener('cancel', (e) => { note('cancel'); if (document.getElementById('keep').checked) e.preventDefault(); });\nd.addEventListener('close', () => note('close'));\ndocument.getElementById('plain').addEventListener('cancel', () => note('plain cancel'));\ndocument.getElementById('trap').addEventListener('keydown', (e) => { if (e.key === 'Escape') e.preventDefault(); });\ndocument.getElementById('open').addEventListener('click', () => d.showModal());";
    const steps: WebStep[] = [
      { do: 'key', selector: '#pin', key: 'Escape' },
      { check: 'text', selector: '#log', text: '', label: 'no modal dialog: nothing happens' },
      { check: 'attr', selector: '#plain', name: 'open', label: 'the dialog opened with the attribute stays open' },
      { do: 'click', selector: '#open' }, { check: 'focus', selector: '#trap', label: 'showModal focused the first control in it' },
      { do: 'key', selector: '#trap', key: 'Escape' },
      { check: 'text', selector: '#log', text: '', label: 'a cancelled keydown asks nothing' },
      { do: 'key', selector: '#in', key: 'Escape' },
      { check: 'text', selector: '#log', text: 'cancel,close', label: 'cancel, then close' },
      { check: 'attr', selector: '#d', name: 'open', match: 'absent', label: 'closed' },
      { check: 'focus', selector: '#open', label: 'the focus goes back to the button that opened it' },
      { do: 'check', selector: '#keep', checked: true }, { do: 'click', selector: '#open' },
      { do: 'key', selector: '#in', key: 'Escape' },
      { check: 'text', selector: '#log', text: 'cancel,close,cancel', label: 'a cancelled cancel event' },
      { check: 'attr', selector: '#d', name: 'open', label: 'keeps it open' },
    ];
    allPass(steps, await run({ html, js }, steps));
  });
  inBrowser('a React dialog: onCancel and onClose follow Escape, with and without preventDefault (three times)', async () => {
    const app = ["import { useEffect, useRef, useState } from 'react';", '',
      'export default function App() {',
      '  const ref = useRef<HTMLDialogElement>(null);',
      '  const [open, setOpen] = useState(false);',
      '  const [locked, setLocked] = useState(false);',
      '  const [log, setLog] = useState<string[]>([]);',
      '  useEffect(() => { const d = ref.current!; if (open && !d.open) d.showModal(); if (!open && d.open) d.close(); }, [open]);',
      '  return <>',
      '    <button id="open" onClick={() => setOpen(true)}>開啟設定</button>',
      '    <label><input id="lock" type="checkbox" checked={locked} onChange={e => setLocked(e.target.checked)} />鎖住</label>',
      "    <dialog ref={ref} aria-labelledby=\"t\" onCancel={e => { setLog(l => [...l, 'cancel']); if (locked) e.preventDefault(); }} onClose={() => { setLog(l => [...l, 'close']); setOpen(false); }}>",
      '      <h2 id="t">設定</h2>',
      '      <button id="done" onClick={() => setOpen(false)}>完成</button>',
      '    </dialog>',
      "    <p id=\"log\">{log.join(',')}</p>",
      '  </>;',
      '}'].join('\n');
    const files: WebFiles = { html: '<div id="root"></div><script type="module" src="main.tsx"></script>', modules: { 'App.tsx': app, 'main.tsx': "import { createRoot } from 'react-dom/client';\nimport App from './App';\n\ncreateRoot(document.getElementById('root')!).render(<App />);" } };
    const steps: WebStep[] = [
      { do: 'click', selector: '#open' }, { check: 'focus', selector: '#done', label: 'open, focus inside' },
      { do: 'key', selector: '#done', key: 'Escape' },
      { check: 'text', selector: '#log', text: 'cancel,close', label: 'onCancel, then onClose' },
      { check: 'attr', selector: 'dialog', name: 'open', match: 'absent', label: 'closed' }, { check: 'focus', selector: '#open', label: 'focus back on the opener' },
      { do: 'check', selector: '#lock', checked: true }, { do: 'click', selector: '#open' },
      { do: 'key', selector: '#done', key: 'Escape' },
      { check: 'text', selector: '#log', text: 'cancel,close,cancel', label: 'onCancel with preventDefault' },
      { check: 'attr', selector: 'dialog', name: 'open', label: 'stays open' },
      { check: 'name', selector: 'dialog', text: '設定', label: 'the dialog is named by its heading' },
    ];
    for (let i = 0; i < 3; i++) {
      const r = await run(files, steps);
      allPass(steps, r);
      expect(r.console.filter(l => l.kind === 'error')).toEqual([]);
    }
  }, 60_000);
  inBrowser('Tab and Shift+Tab stay inside an open modal dialog, wrapping around; after it closes Tab goes on in the page', async () => {
    const html = '<a id="a" href="#x">前</a> <button id="open">開</button>\n<dialog id="d"><button id="first">一</button><input id="mid"><button id="off" tabindex="-1">略</button><button id="last" disabled>停用</button><a id="end" href="#y">三</a></dialog>\n<button id="after">後</button>';
    const js = "document.getElementById('open').addEventListener('click', () => document.getElementById('d').showModal());";
    const steps: WebStep[] = [
      { do: 'click', selector: '#open' }, { check: 'focus', selector: '#first', label: 'showModal: the first control' },
      { do: 'tab' }, { check: 'focus', selector: '#mid', label: 'Tab' },
      { do: 'tab' }, { check: 'focus', selector: '#end', label: 'skips tabindex="-1" and the disabled button' },
      { do: 'tab' }, { check: 'focus', selector: '#first', label: 'wraps to the first, never to the page behind' },
      { do: 'tab', shift: true }, { check: 'focus', selector: '#end', label: 'Shift+Tab wraps to the last' },
      { do: 'key', selector: '#end', key: 'Escape' }, { check: 'focus', selector: '#open', label: 'closed: focus back on the opener' },
      { do: 'tab' }, { check: 'focus', selector: '#after', label: 'Tab goes on in the page again' },
    ];
    for (let i = 0; i < 2; i++) allPass(steps, await run({ html, js }, steps));
  });
  inBrowser('a name from content joins its parts as Chromium does: compared with Chromium\'s own accessibility tree', async () => {
    const CASES: [string, string][] = [
  ['react-text', '<button id="c">x</button><script>var b=document.getElementById("c");b.textContent="";["減少《","潮汐的故事","》"].forEach(function(t){b.appendChild(document.createTextNode(t));});</script>'],
  ['inline-span', '<button id="c">Save<span>d</span></button>'],
  ['div-child', '<button id="c">A<div>B</div>C</button>'],
  ['span-block', '<button id="c">A<span style="display:block">B</span>C</button>'],
  ['inline-block', '<button id="c">A<span style="display:inline-block">B</span>C</button>'],
  ['inline-flex', '<button id="c">A<span style="display:inline-flex">B</span>C</button>'],
  ['br', '<button id="c">A<br>B</button>'],
  ['spaced-b', '<button id="c">A <b>B</b></button>'],
  ['link-em', '<a id="c" href="#x">Read <em>more</em>now</a>'],
  ['h2-small', '<h2 id="c">Title<small>sub</small></h2>'],
  ['display-none', '<button id="c">X<span style="display:none">hidden</span></button>'],
  ['visibility-hidden', '<button id="c">X<span style="visibility:hidden">hidden</span></button>'],
  ['img-alt', '<button id="c"><img alt="cart" src="data:image/gif;base64,R0lGODlhAQABAAAAACw=">3</button>'],
  ['label-star', '<label for="c">Name<span>*</span></label><input id="c">'],
  ['label-block', '<label for="c"><span style="display:block">Name</span>required</label><input id="c">'],
  ['p-child', '<button id="c">A<p>B</p></button>'],
  ['whitespace', '<button id="c">  spaced \n  text </button>'],
  ['flex-parent', '<button id="c" style="display:flex"><span>A</span><span>B</span></button>'],
  ['grid-parent', '<div id="c" role="button" style="display:grid"><span>A</span><span>B</span></div>'],
  ['flex-child', '<button id="c">A<span style="display:flex">B</span>C</button>'],
  ['aria-label-inside', '<button id="c">Go<span aria-label="to page">→</span></button>'],
  ['labelledby-two', '<span id="a">Hello</span><span id="b">world</span><button id="c" aria-labelledby="a b">x</button>'],
  ['labelledby-inline-parts', '<p id="a">Hi<b>there</b></p><button id="c" aria-labelledby="a">x</button>'],
  ['li-nested-text', '<ul><li id="c">One<strong>Two</strong></li></ul>'],
  ['list-item-span', '<button id="c">A<span style="display:list-item">B</span>C</button>'],
  ['table-cell-span', '<button id="c">A<span style="display:table-cell">B</span>C</button>'],
  ['contents-span', '<button id="c">A<span style="display:contents">B</span>C</button>'],
  ['hidden-attr', '<button id="c">X<span hidden>gone</span>Y</button>'],
  ['summary', '<details><summary id="c">More<span>info</span></summary><p>x</p></details>'],
  ['input-value-inside', '<label for="c">Pay<input type="button" value="now">later</label><input id="c">'],
  ['empty-alt', '<button id="c">Hi<img alt="" src="data:image/gif;base64,R0lGODlhAQABAAAAACw=">there</button>'],
  ['svg-inline', '<button id="c">A<svg width="4" height="4"></svg>B</button>'],
  ['aria-hidden-inline', '<button id="c">A<span aria-hidden="true">X</span>B</button>'],
  ['nested-inline-deep', '<a id="c" href="#x">一<span>二<b>三</b></span>四</a>'],
  ['hidden-visible-child', '<button id="c">A<span style="visibility:hidden">B<span style="visibility:visible">C</span></span>D</button>'],
  ['empty-div', '<button id="c">A<div></div>B</button>'],
  ['empty-inline-block', '<button id="c">A<span style="display:inline-block"></span>B</button>'],
  ['heading-block-kids', '<h2 id="c"><span style="display:block">Line one</span><span style="display:block">Line two</span></h2>'],
    ];
    const raw = await chromium.launch();
    try {
      const host = await raw.newPage(), cdp = await host.context().newCDPSession(host);
      await cdp.send('Accessibility.enable');
      const differ: string[] = [];
      for (const [name, html] of CASES) {
        await host.setContent(`<!DOCTYPE html><html><body>${html}</body></html>`);
        const { root } = await cdp.send('DOM.getDocument', { depth: -1 });
        const { nodeId } = await cdp.send('DOM.querySelector', { nodeId: root.nodeId, selector: '#c' });
        const { node } = await cdp.send('DOM.describeNode', { nodeId });
        const ax = await cdp.send('Accessibility.getPartialAXTree', { backendNodeId: node.backendNodeId, fetchRelatives: false }) as { nodes: { name?: { value?: string } }[] };
        const chromium = String(ax.nodes[0]?.name?.value ?? '');
        const r = await run({ html }, [{ check: 'name', selector: '#c', text: '\u0001', label: 'n' }]);
        if (r.results[0].actual !== chromium) differ.push(`${name}: Chromium ${JSON.stringify(chromium)}, check ${JSON.stringify(r.results[0].actual)}`);
      }
      // The one difference is W5's role rule, not the joining: the check names a list item from its content; Chromium does not.
      expect(differ).toEqual(['li-nested-text: Chromium "", check "OneTwo"']);
    } finally { await raw.close(); }
  }, 120_000);
  inBrowser(':focus and :focus-visible agree with the focus check while the window has focus (a headless test browser always has it)', async () => {
    const steps: WebStep[] = [
      { do: 'click', selector: '#i' }, { check: 'focus', selector: '#i', label: 'activeElement' },
      { check: 'style', selector: '#i', property: 'background-color', value: 'yellow', label: 'the :focus rule applies' },
      { check: 'text', selector: '#o', text: 'true', label: 'the frame has the focus' },
      { do: 'tab' }, { check: 'focus', selector: '#b', label: 'Tab' },
      { check: 'style', selector: '#b', property: 'outline-style', value: 'solid', label: 'the :focus-visible rule applies' },
    ];
    const r = await run({ html: '<input id="i"><button id="b">b</button><p id="o"></p>', css: '#i:focus { background-color: yellow; } #b:focus-visible { outline: 3px solid red; }',
      js: "document.addEventListener('focusin', () => { document.getElementById('o').textContent = String(document.hasFocus()); });" }, steps);
    allPass(steps, r);
  });
});

describe('images that depend on the viewport (RWD-3: W8)', () => {
  // A data: address inside srcset has no spaces (a space ends a candidate).
  const svg = (w: number, h: number) => `data:image/svg+xml,%3Csvg%20xmlns='http://www.w3.org/2000/svg'%20width='${w}'%20height='${h}'%3E%3Crect%20width='${w}'%20height='${h}'%20fill='%2390caf9'/%3E%3C/svg%3E`;
  const html = `<picture><source media="(min-width: 700px)" srcset="${svg(600, 200)}"><img id="art" alt="art" src="${svg(300, 300)}"></picture>
<img id="fluid" alt="fluid" srcset="${svg(400, 200)} 400w, ${svg(800, 400)} 800w" sizes="(min-width: 700px) 50vw, 100vw">`;
  const at = (width: number, name: string): WebStep[] => [
    { check: 'box', selector: '#art', measure: 'width', value: width >= 700 ? 600 : 300, label: `${name}: the picture's source for ${width}` },
    { check: 'box', selector: '#fluid', measure: 'width', value: width >= 700 ? width / 2 : width, label: `${name}: the sizes slot at ${width}` }];
  inBrowser('a picture source and an image with sizes follow the viewport, on load and after every resize', async () => {
    for (const first of [400, 1000]) {
      const steps: WebStep[] = [...at(first, 'on load'), { do: 'resize', width: 1000 }, ...at(1000, 'wider'), { do: 'resize', width: 699 }, ...at(699, 'just below'), { do: 'resize', width: 700 }, ...at(700, 'at the condition')];
      for (let again = 0; again < 3; again++) {
        const r = await browser!.run({ files: { html, css: 'body { margin: 0; } img { display: block; }' }, steps, viewport: { width: first, height: 600 } });
        expect(judge(steps, r.results).map(x => [x.label, x.ok, x.message])).toEqual(steps.filter(x => 'check' in x).map(x => [(x as { label: string }).label, true, '']));
      }
    }
  }, 60_000);
});

describe('scroll bars that take room (RWD-1)', () => {
  // Headless Chromium hides scroll bars; a learner on a system with classic ones has them. This browser shows them.
  let classic: WebBrowser | null = null;
  beforeAll(async () => { if (browser) classic = await openWebBrowser(CLASSIC_SCROLL_BARS); }, 60_000);
  afterAll(async () => { await classic?.close(); });
  inBrowser('a page taller than the check viewport is still measured at the full width, at every size, and still scrolls', async () => {
    // The premise: in this browser a scroll bar does take room (an element that scrolls is narrower inside than outside).
    const premise = await classic!.run({ files: { html: '<div id="s" style="width: 200px; height: 50px; overflow-y: scroll;"><p id="in" style="margin: 0; height: 300px;">x</p></div>', css: 'body { margin: 0; }' },
      steps: [{ check: 'box', selector: '#in', measure: 'width', value: 200, label: 'no room taken' }], viewport: { width: 360, height: 400 } });
    expect(premise.results[0].ok, 'this browser must draw classic scroll bars').toBe(false);
    const files: WebFiles = { html: '<header id="top">top</header><main id="tall"></main><footer id="end">end</footer>',
      css: 'body { margin: 0; } #top { height: 50px; } #tall { height: 1500px; } #end { position: fixed; left: 0; right: 0; bottom: 0; height: 40px; } @media (min-width: 700px) { #tall { margin-left: 200px; } }',
      js: "document.title = innerWidth + '/' + document.documentElement.clientWidth;" };
    const steps: WebStep[] = [
      { check: 'box', selector: '#top', measure: 'width', value: 360, label: '360: the page is as wide as its viewport' },
      { check: 'box', selector: '#end', measure: 'right', value: 360, from: ':viewport', label: '360: fixed to both edges' },
      { do: 'scroll', selector: ':page', top: 300 }, { check: 'box', selector: '#top', measure: 'top', value: -300, from: ':viewport', label: 'the page still scrolls' },
      { do: 'resize', width: 1000, height: 600 }, { check: 'box', selector: '#top', measure: 'width', value: 1000, label: '1000: full width again' },
      { check: 'box', selector: '#tall', measure: 'width', value: 800, label: '1000: the media query and the layout agree' },
    ];
    const r = await classic!.run({ files, steps, viewport: { width: 360, height: 400 } });
    expect(judge(steps, r.results).map(x => [x.label, x.ok, x.message])).toEqual(steps.filter(x => 'check' in x).map(x => [(x as { label: string }).label, true, '']));
    expect(r.title).toBe('360/360');
    // Nothing was added to the page for it: no element, no attribute.
    expect(treeLines(r.tree).slice(0, 2)).toEqual(['html [lang="zh-Hant"]', '  head']);
    expect(treeLines(r.tree).some(line => /scrollbar|style=/.test(line))).toBe(false);
  }, 60_000);
});

describe('implicit submission', () => {
  inBrowser('Enter in a field submits through the first submit button; without one, only a form with a single one-line field submits', async () => {
    const enter = async (form: string) => {
      const steps: WebStep[] = [{ do: 'key', selector: '#a', key: 'Enter' }, { check: 'submitted', count: 1, label: 'submitted' }];
      const r = await page({ html: `<form>${form}</form>` }, steps);
      return [r.results[1].ok, r.submissions[0]?.data.map(d => d.join('=')).join('&') ?? ''];
    };
    expect(await enter('<input id="a" name="a" value="1"><input name="b" value="2"><button name="go" value="yes">送出</button>')).toEqual([true, 'a=1&b=2&go=yes']);
    expect(await enter('<input id="a" name="a" value="1">')).toEqual([true, 'a=1']);
    expect(await enter('<input id="a" name="a" value="1"><input type="checkbox" name="c" checked><textarea name="t">x</textarea>')).toEqual([true, 'a=1&c=on&t=x']);
    expect(await enter('<input id="a" name="a" value="1"><input name="b" value="2">')).toEqual([false, '']);
    expect(await enter('<input id="a" name="a" value="1"><button disabled>送出</button>')).toEqual([false, '']);
    expect(await enter('<input id="a" name="a" value="1"><input name="b"><button type="button">不是送出</button>')).toEqual([false, '']);
    expect(await enter('<input id="a" name="a" required value=""><button>送出</button>')).toEqual([false, '']);
  });
});

describe('isolation', () => {
  inBrowser('the page cannot reach the network, the parent page or the site\'s storage: its storage is its own, and fetch never leaves the frame', async () => {
    const js = "const report = [];\n"
      + "try { parent.document.title; report.push('parent readable'); } catch (e) { report.push('parent blocked'); }\n"
      + "localStorage.setItem('a', '1'); document.cookie = 'b=2';\n"
      + "const xhr = new XMLHttpRequest(); xhr.onerror = () => report.push('xhr blocked'); xhr.onload = () => report.push('xhr ok');\n"
      + "try { xhr.open('GET', 'https://example.com/'); xhr.send(); } catch (e) { report.push('xhr blocked'); }\n"
      + "fetch('https://example.com/data').then(r => report.push('fetch answered ' + r.status)).then(() => { document.querySelector('#r').textContent = report.join(', '); });";
    const r = await page({ html: '<p id="r"></p><img id="i" src="https://example.com/x.png" alt="x">', js }, [{ do: 'wait', ms: 200 }, { check: 'text', selector: '#r', text: 'parent blocked, xhr blocked, fetch answered 404', label: 'isolated' }]);
    expect(r.results[1]).toMatchObject({ ok: true });
    // What it stored lives in the frame only (the opaque origin has no real storage), and the request went to the pretend server.
    expect(r.storage).toEqual({ local: { a: '1' }, session: {}, cookies: { b: '2' } });
    expect(r.requests).toEqual([{ method: 'GET', path: '/data', body: '', status: 404 }]);
    expect(await browser!.hostStorage()).toEqual({ local: 0, cookie: '' });
  });
  inBrowser('an endless loop is stopped with an error instead of freezing the page, in the script file, an inline script and a handler', async () => {
    for (const js of ['while (true) {}', 'for (;;) {}', 'let i = 0;\ndo { i++; } while (i > 0);', 'for (let i = 0; i >= 0; i++) { /* never ends */ }']) {
      const r = await page({ html: '<p>x</p>', js }, [{ check: 'count', selector: 'p', count: 1, label: 'p' }]);
      expect(r.console, js).toEqual([{ kind: 'error', text: 'Uncaught Error: 迴圈執行太久，已被停止（可能是不會結束的迴圈）' }]);
      expect(r.results[0].ok, js).toBe(true);
    }
    const inline = await page({ html: '<p id="a">x</p><script>while (true) {}</script><p id="b">y</p>' }, [{ check: 'count', selector: 'p', count: 2, label: 'both paragraphs' }]);
    expect(inline.console[0].text).toMatch(/迴圈執行太久/);
    expect(inline.results[0].ok).toBe(true);
    // A loop that ends is not disturbed, and the budget is per task: a later click starts afresh.
    const fine = await page({ html: '<button id="b" type="button">go</button><p id="n"></p>',
      js: "let total = 0;\nfor (let i = 0; i < 200000; i++) total += i;\nconsole.log(total);\ndocument.querySelector('#b').addEventListener('click', () => { let k = 0; while (k < 50000) k++; document.querySelector('#n').textContent = String(k); });" },
      [{ do: 'click', selector: '#b' }, { check: 'text', selector: '#n', text: '50000', label: 'the handler ran' }]);
    expect(fine.console).toEqual([{ kind: 'log', text: '19999900000' }]);
    expect(fine.results[1].ok).toBe(true);
    const verdict = await checkWebExercise(greetExercise(), { js: "document.querySelector('#go').addEventListener('click', () => { while (true) {} });" }, browser!.run);
    expect(verdict.ok).toBe(false);
    expect(verdict.console.some(l => /迴圈執行太久/.test(l.text))).toBe(true);
  }, 90_000);
  inBrowser('a frame that never answers is a timeout: the frame is removed, focus stays where it was, and the next page still runs', async () => {
    // The harness only answers with its own nonce; a job that expects another one hears nothing.
    const job = { sandbox: WEB_SANDBOX, srcdoc: webDocument({ html: '<p>x</p>' }, 'one'), nonce: 'another', steps: [], width: 600, height: 400, timeoutMs: 400 };
    await expect(browser!.job(job)).rejects.toThrow(/timeout/);
    expect((await page({ html: '<p>x</p>' }, [{ check: 'count', selector: 'p', count: 1, label: 'p' }])).results[0].ok).toBe(true);
  });
  // FIX-HYDRATION: a timeout never passes, and the 6 s limit is unchanged; the message names both causes (a program
  // that does not stop, or a device too busy at the time), and a hidden variant that timed out says so too.
  it('the timeout messages name the limit and both causes', () => {
    expect(TIMEOUT_MESSAGE).toBe('頁面沒有在 6 秒內完成載入與檢查。可能是程式停不下來（例如不會結束的迴圈），也可能是這台裝置當時太忙；確認程式會結束之後，再按一次「檢查」。');
    expect(HIDDEN_TIMEOUT_MESSAGE).toBe('換了頁面資料之後，頁面沒有在 6 秒內完成載入與檢查，所以這項沒有檢查完：可能是程式在這份資料下停不下來，也可能是這台裝置當時太忙。');
  });
  it('a run that times out passes no check of the exercise: each one is unfinished, with that reason, and so are its variants', async () => {
    const verdict = await checkWebExercise(greetExercise(), greetExercise().solution, () => Promise.reject(new Error('timeout')));
    expect(verdict.ok).toBe(false);
    expect(verdict.results.map(c => c.label)).toEqual(['按下之前是空的', '按下之後向輸入框裡的名字打招呼', '改了名字再按，招呼跟著改']);
    expect(verdict.results.every(c => !c.ok && c.unfinished && c.message === TIMEOUT_MESSAGE)).toBe(true);
    expect(verdict.hidden).toEqual([{ title: '另一個預設名字', ok: false, unfinished: true, message: HIDDEN_TIMEOUT_MESSAGE }]);
  });
  it('a variant that times out says so; one that fails a check or cannot be compiled does not', async () => {
    const exercise = greetExercise(), shown = exercise.solution;
    /** A run whose every step reports `ok` (the checks are judged from these, as from a frame's report). */
    const answered = (steps: WebStep[], ok: boolean) => Promise.resolve({ results: steps.map(() => ({ ok })), console: [] } as unknown as WebRun);
    let n = 0;
    const timesOut = await checkWebExercise(exercise, shown, page => n++ === 0 ? answered(page.steps, true) : Promise.reject(new Error('timeout')));
    expect(timesOut).toMatchObject({ ok: false, hidden: [{ ok: false, unfinished: true, message: HIDDEN_TIMEOUT_MESSAGE }] });
    expect(timesOut.results.every(c => c.ok && !c.unfinished)).toBe(true);
    n = 0;
    const fails = await checkWebExercise(exercise, shown, page => answered(page.steps, n++ === 0));
    expect(fails.results.every(c => c.ok)).toBe(true);
    expect(fails.hidden).toEqual([{ title: '另一個預設名字', ok: false }]);
    const noCompiler = await checkWebExercise(exercise, shown, () => Promise.reject(new Error(TS_UNAVAILABLE)));
    expect(noCompiler.hidden).toEqual([{ title: '另一個預設名字', ok: false, unfinished: true, message: TS_UNAVAILABLE_MESSAGE }]);
  });
});

describe('exercises', () => {
  inBrowser('a solution passes every check and variant; the starter and each typical mistake fail; the fixture behaves as it states', async () => {
    for (const exercise of [headingExercise(), badgeExercise(), greetExercise()]) {
      const solved = await checkWebExercise(exercise, exercise.solution, browser!.run);
      expect(solved.ok, exercise.id).toBe(true);
      expect(solved.results.every(r => r.message === ''), exercise.id).toBe(true);
      expect((await checkWebExercise(exercise, exercise.starter, browser!.run)).ok, exercise.id).toBe(false);
      for (const m of exercise.mistakes) expect((await checkWebExercise(exercise, m.files, browser!.run)).ok, m.why).toBe(false);
    }
    expect(await webBehaviourProblems(webContent(), browser!.run)).toEqual([]);
  }, 60_000);
  inBrowser('an answer typed in by hand passes the shown page and fails the variant, which shows only that it failed', async () => {
    const typed = await checkWebExercise(greetExercise(), { js: "let n = 0;\ndocument.querySelector('#go').addEventListener('click', () => { document.querySelector('#hello').textContent = n++ ? '你好，阿明！' : '你好，小安！'; });" }, browser!.run);
    expect(typed.results.every(r => r.ok)).toBe(true);
    expect(typed.hidden).toEqual([{ title: '另一個預設名字', ok: false }]);
    expect(typed.ok).toBe(false);
  });
  inBrowser('behaviour problems name the example or exercise and what went wrong', async () => {
    const content = webContent();
    content.examples[0].observe.push({ check: 'count', selector: 'h2', count: 1, label: '有一個 h2' });
    content.examples[2].files.js += '\nnope();';
    content.exercises[0].solution = { html: '<h1>別的標題</h1><p>x</p>' };
    content.exercises[1].mistakes[0].files = content.exercises[1].solution;
    content.exercises[2].starter = content.exercises[2].solution;
    const problems = (await webBehaviourProblems(content, browser!.run)).join('\n');
    expect(problems).toMatch(/example structure: "有一個 h2" does not hold: 目前有 0 個 `h2`。/);
    expect(problems).toMatch(/example counter logs an error: Uncaught ReferenceError: nope/);
    expect(problems).toMatch(/exercise heading: the solution fails "h1 的文字是「我的網站」": `h1` 目前的文字是「別的標題」。/);
    expect(problems).toMatch(/exercise badge: the typical mistake "少了 `display: inline-block`，行內元素的 `width` 與 `height` 不會生效。" passes the check/);
    expect(problems).toMatch(/exercise greet: the starter already passes/);
  }, 60_000);
});

describe('streamed answers from the pretend server (FE-4: W14)', () => {
  // A route may stream its answer piece by piece (FE14): the response comes with the first piece, response.body is the
  // frame's own ReadableStream, and each piece arrives at its time on the check's virtual clock.
  const run = (files: WebFiles, steps: WebStep[], setup?: WebSetup) => browser!.run({ files, steps, viewport: WEB_VIEWPORT, setup });
  const shown = (steps: WebStep[], r: WebRun) => judge(steps, r.results).map(x => [x.label, x.ok, x.message]);
  const allPass = (steps: WebStep[], r: WebRun) => expect(shown(steps, r)).toEqual(steps.filter(s => 'check' in s).map(x => [(x as { label: string }).label, true, '']));
  const page = (app: string): WebFiles => ({ html: '<div id="root"></div><script type="module" src="main.tsx"></script>', modules: { 'App.tsx': app,
    'main.tsx': "import { createRoot } from 'react-dom/client';\nimport App from './App';\n\ncreateRoot(document.getElementById('root')!).render(<App />);" } });
  /** Each case runs three times: what a check sees may not depend on how fast the machine is. */
  const thrice = async (files: WebFiles, steps: WebStep[], setup: WebSetup, also?: (r: WebRun) => void) => {
    for (let i = 0; i < 3; i++) {
      const r = await run(files, steps, setup);
      allPass(steps, r);
      expect(r.console.filter(l => l.kind === 'error')).toEqual([]);
      also?.(r);
    }
  };
  const chat = [
    "import { useState } from 'react';",
    '',
    'export default function App() {',
    "  const [text, setText] = useState('');",
    "  const [state, setState] = useState('idle');",
    '  async function ask() {',
    "    setState('streaming');",
    "    const response = await fetch('/api/chat', { method: 'POST', body: JSON.stringify({ q: '島上有什麼？' }) });",
    '    const reader = response.body!.getReader();',
    '    const decoder = new TextDecoder();',
    '    for (;;) {',
    '      const { done, value } = await reader.read();',
    '      if (done) break;',
    '      setText(t => t + decoder.decode(value, { stream: true }));',
    '    }',
    "    setState('done');",
    '  }',
    '  return <>',
    '    <button onClick={ask}>問</button>',
    '    <p id="answer">{text}</p>',
    '    <p id="state">{state}</p>',
    '  </>;',
    '}'].join('\n');
  inBrowser('pieces over time, rendered by a React component: a check after each wait sees exactly the pieces delivered so far', async () => {
    const setup: WebSetup = { api: [{ method: 'POST', path: '/api/chat', stream: [{ text: '島上有' }, { text: '一座燈塔', delay: 200 }, { text: '和一間書店。', delay: 300 }] }] };
    const steps: WebStep[] = [
      { do: 'click', selector: 'button' },
      { check: 'text', selector: '#answer', text: '', label: 'nothing before the first piece' },
      { do: 'wait', ms: 100 },
      { check: 'text', selector: '#answer', text: '島上有', label: 'the response came with the first piece' },
      { check: 'text', selector: '#state', text: 'streaming', label: 'the stream is still open' },
      { do: 'wait', ms: 199 },
      { check: 'text', selector: '#answer', text: '島上有', label: 'one millisecond before the second piece' },
      { do: 'wait', ms: 1 },
      { check: 'text', selector: '#answer', text: '島上有一座燈塔', label: 'the second piece' },
      { do: 'wait', ms: 300 },
      { check: 'text', selector: '#answer', text: '島上有一座燈塔和一間書店。', label: 'the last piece' },
      { check: 'text', selector: '#state', text: 'done', label: 'and then done' },
      { check: 'request', method: 'POST', path: '/api/chat', count: 1, body: { q: '島上有什麼？' }, label: 'one request, with its body' },
    ];
    await thrice(page(chat), steps, setup, r => expect(r.requests).toEqual([{ method: 'POST', path: '/api/chat', body: '{"q":"島上有什麼？"}', status: 200, stream: { chunks: 3, state: 'done' } }]));
    // The report while it streams: the pieces delivered so far, and the stream still open.
    const open = await run(page(chat), [{ do: 'click', selector: 'button' }, { do: 'wait', ms: 100 }, { check: 'count', selector: 'p', count: 2, label: 'p' }], setup);
    expect(open.requests).toEqual([{ method: 'POST', path: '/api/chat', body: '{"q":"島上有什麼？"}', status: 200, stream: { chunks: 1, state: 'open' } }]);
  }, 60_000);
  inBrowser('text decoding: a Chinese character split across pieces needs { stream: true }; text(), for await and TextDecoderStream read the same stream', async () => {
    // 你 is E4 BD A0 and 好 is E5 A5 BD in UTF-8: the first piece ends in the middle of 你.
    const setup: WebSetup = { api: [{ path: '/api/hello', stream: [{ bytes: [0xe4, 0xbd] }, { bytes: [0xa0, 0xe5] }, { bytes: [0xa5, 0xbd] }, { text: '，世界' }] }] };
    const app = [
      "import { useEffect, useState } from 'react';",
      '',
      'export default function App() {',
      "  const [good, setGood] = useState('');",
      "  const [bad, setBad] = useState('');",
      "  const [all, setAll] = useState('');",
      "  const [piped, setPiped] = useState('');",
      '  const [pieces, setPieces] = useState(0);',
      '  useEffect(() => {',
      '    (async () => {',
      "      const response = await fetch('/api/hello');",
      '      const good = new TextDecoder(), bad = new TextDecoder();',
      '      for await (const chunk of response.body!) {',
      '        setPieces(n => n + 1);',
      '        setGood(t => t + good.decode(chunk, { stream: true }));',
      '        setBad(t => t + bad.decode(chunk));',
      '      }',
      '    })();',
      "    fetch('/api/hello').then(r => r.text()).then(setAll);",
      '    (async () => {',
      "      const response = await fetch('/api/hello');",
      '      const reader = response.body!.pipeThrough(new TextDecoderStream()).getReader();',
      '      for (;;) {',
      '        const { done, value } = await reader.read();',
      '        if (done) break;',
      '        setPiped(t => t + value);',
      '      }',
      '    })();',
      '  }, []);',
      '  return <><p id="good">{good}</p><p id="bad">{bad}</p><p id="all">{all}</p><p id="piped">{piped}</p><p id="n">{pieces}</p></>;',
      '}'].join('\n');
    const steps: WebStep[] = [
      { do: 'wait', ms: 100 },
      { check: 'text', selector: '#n', text: '1', label: 'one piece' },
      { check: 'text', selector: '#good', text: '', label: 'half a character decodes to nothing yet' },
      { check: 'text', selector: '#bad', text: '�', label: 'without stream: true it becomes a replacement character' },
      { do: 'wait', ms: 100 },
      { check: 'text', selector: '#good', text: '你', label: 'the character, whole' },
      { do: 'wait', ms: 200 },
      { check: 'text', selector: '#good', text: '你好，世界', label: 'every piece decoded' },
      { check: 'text', selector: '#bad', text: '\uFFFD'.repeat(5) + '，世界', label: 'the wrong way loses both split characters (five replacement characters)' },
      { check: 'text', selector: '#all', text: '你好，世界', label: 'text() waits for the end of the stream' },
      { check: 'text', selector: '#piped', text: '你好，世界', label: 'TextDecoderStream decodes as the stream goes' },
      { check: 'text', selector: '#n', text: '4', label: 'four pieces' },
    ];
    await thrice(page(app), steps, setup, r => {
      expect(r.requests.map(q => q.stream)).toEqual([{ chunks: 4, state: 'done' }, { chunks: 4, state: 'done' }, { chunks: 4, state: 'done' }]);
      expect(judge(steps, r.results)[4].ok).toBe(true);
    });
    // text() before the end of the stream: still nothing, while the reader already has the first character.
    const early: WebStep[] = [{ do: 'wait', ms: 200 }, { check: 'text', selector: '#all', text: '', label: 'text() still waiting' }, { check: 'text', selector: '#good', text: '你', label: 'the reader has 你' }];
    allPass(early, await run(page(app), early, setup));
  }, 60_000);
  const stoppable = [
    "import { useRef, useState } from 'react';",
    '',
    'export default function App() {',
    "  const [text, setText] = useState('');",
    "  const [state, setState] = useState('idle');",
    '  const controller = useRef<AbortController | null>(null);',
    '  async function ask() {',
    '    const c = new AbortController();',
    '    controller.current = c;',
    "    setText(''); setState('streaming');",
    '    try {',
    "      const response = await fetch('/api/story', { signal: c.signal });",
    '      const reader = response.body!.getReader();',
    '      const decoder = new TextDecoder();',
    '      for (;;) {',
    '        const { done, value } = await reader.read();',
    '        if (done) break;',
    '        setText(t => t + decoder.decode(value, { stream: true }));',
    '      }',
    "      setState('done');",
    '    } catch (e) {',
    "      setState((e as Error).name === 'AbortError' ? 'stopped' : 'failed: ' + (e as Error).message);",
    '    }',
    '  }',
    '  return <>',
    '    <button id="ask" onClick={ask}>開始</button>',
    '    <button id="stop" onClick={() => controller.current?.abort()}>停止</button>',
    '    <p id="text">{text}</p>',
    '    <p id="state">{state}</p>',
    '  </>;',
    '}'].join('\n');
  inBrowser('stop with an AbortController mid-stream: the pending read rejects with an AbortError, no further piece comes, and the request shows as cancelled', async () => {
    const setup: WebSetup = { api: [{ path: '/api/story', stream: [{ text: '從前' }, { text: '有一座島，' }, { text: '島上住著' }, { text: '一隻貓。' }] }] };
    const steps: WebStep[] = [
      { do: 'click', selector: '#ask' },
      { do: 'wait', ms: 200 },
      { check: 'text', selector: '#text', text: '從前有一座島，', label: 'two pieces' },
      { do: 'click', selector: '#stop' },
      { check: 'text', selector: '#state', text: 'stopped', label: 'the read rejected with an AbortError' },
      { do: 'wait', ms: 1000 },
      { check: 'text', selector: '#text', text: '從前有一座島，', label: 'nothing more arrived' },
      { check: 'request', path: '/api/story', count: 1, label: 'one request' },
    ];
    await thrice(page(stoppable), steps, setup, r => expect(r.requests).toEqual([{ method: 'GET', path: '/api/story', body: '', status: 200, stream: { chunks: 2, state: 'cancelled' } }]));
    // Stopped before the response: fetch itself rejects, as W13 made it, and the request shows as cancelled (-2).
    const early = await run(page(stoppable), [{ do: 'click', selector: '#ask' }, { do: 'wait', ms: 50 }, { do: 'click', selector: '#stop' }, { do: 'wait', ms: 1000 },
      { check: 'text', selector: '#state', text: 'stopped', label: 'stopped' }, { check: 'text', selector: '#text', text: '', label: 'nothing' }], setup);
    expect(early.results.slice(4).map(x => x.ok)).toEqual([true, true]);
    expect(early.requests).toEqual([{ method: 'GET', path: '/api/story', body: '', status: -2, stream: { chunks: 0, state: 'cancelled' } }]);
    // reader.cancel() stops it too, and a second reader on a locked body is a TypeError, as in a browser.
    const cancelled = await run(page("import { useEffect, useState } from 'react';\nexport default function App() {\n  const [log, setLog] = useState<string[]>([]);\n  useEffect(() => {\n    fetch('/api/story').then(async r => {\n      const reader = r.body!.getReader();\n      await reader.read();\n      try { r.body!.getReader(); } catch (e) { setLog(l => [...l, (e as Error).name]); }\n      try { await r.text(); } catch (e) { setLog(l => [...l, 'text: ' + (e as Error).name]); }\n      await reader.cancel();\n      setLog(l => [...l, 'cancelled']);\n    });\n  }, []);\n  return <p id=\"log\">{log.join(', ')}</p>;\n}"),
      [{ do: 'wait', ms: 1000 }, { check: 'text', selector: '#log', text: 'TypeError, text: TypeError, cancelled', label: 'locked, then cancelled' }], setup);
    expect(cancelled.results[1].ok).toBe(true);
    expect(cancelled.requests[0].stream).toEqual({ chunks: 1, state: 'cancelled' });
  }, 60_000);
  inBrowser('a stream that breaks off: the read rejects as a dropped connection does; a retry gets a whole answer; an error as the first piece fails the fetch itself', async () => {
    const app = [
      "import { useState } from 'react';",
      '',
      'export default function App() {',
      "  const [text, setText] = useState('');",
      "  const [error, setError] = useState('');",
      '  const [attempt, setAttempt] = useState(0);',
      '  async function ask(n: number) {',
      "    setAttempt(n); setText(''); setError('');",
      '    try {',
      "      const response = await fetch('/api/answer?attempt=' + n);",
      '      const decoder = new TextDecoder();',
      '      for await (const chunk of response.body!) setText(t => t + decoder.decode(chunk, { stream: true }));',
      '    } catch (e) {',
      "      setError((e as Error).name + ': ' + (e as Error).message);",
      '    }',
      '  }',
      '  return <>',
      '    <button id="ask" onClick={() => ask(1)}>問</button>',
      '    {error && <button id="retry" onClick={() => ask(attempt + 1)}>重試</button>}',
      '    <p id="text">{text}</p>',
      '    <p id="error">{error}</p>',
      '  </>;',
      '}'].join('\n');
    const setup: WebSetup = { api: [
      { path: '/api/answer?attempt=1', stream: [{ text: '答案是' }, { error: true }] },
      { path: '/api/answer?attempt=2', stream: [{ text: '答案是' }, { text: '四十二。' }] },
    ] };
    const steps: WebStep[] = [
      { do: 'click', selector: '#ask' },
      { do: 'wait', ms: 100 },
      { check: 'text', selector: '#text', text: '答案是', label: 'the first piece came' },
      { check: 'count', selector: '#retry', count: 0, label: 'no error yet' },
      { do: 'wait', ms: 100 },
      { check: 'text', selector: '#error', text: 'TypeError: network error', label: 'then the connection dropped' },
      { check: 'text', selector: '#text', text: '答案是', label: 'what came before is kept' },
      { do: 'click', selector: '#retry' },
      { do: 'wait', ms: 200 },
      { check: 'text', selector: '#text', text: '答案是四十二。', label: 'the retry got the whole answer' },
      { check: 'text', selector: '#error', text: '', label: 'and no error' },
      { check: 'request', path: '/api/answer', count: 2, label: 'two requests' },
    ];
    await thrice(page(app), steps, setup, r => expect(r.requests.map(q => [q.path, q.status, q.stream])).toEqual([
      ['/api/answer?attempt=1', 200, { chunks: 1, state: 'error' }], ['/api/answer?attempt=2', 200, { chunks: 2, state: 'done' }]]));
    const dropped = await run(page(app), [{ do: 'click', selector: '#ask' }, { do: 'wait', ms: 100 }, { check: 'text', selector: '#error', text: 'TypeError: Failed to fetch', label: 'before any piece' }],
      { api: [{ path: '/api/answer?attempt=1', stream: [{ error: true }] }] });
    expect(dropped.results[2].ok).toBe(true);
    expect(dropped.requests).toEqual([{ method: 'GET', path: '/api/answer?attempt=1', body: '', status: -1, stream: { chunks: 0, state: 'error' } }]);
  }, 60_000);
  // W14b: the same retry page as above, at one address whose answers change per call.
  const retry = [
    "import { useState } from 'react';",
    '',
    'export default function App() {',
    "  const [text, setText] = useState('');",
    "  const [error, setError] = useState('');",
    '  async function ask() {',
    "    setText(''); setError('');",
    '    try {',
    "      const response = await fetch('/api/answer');",
    "      if (!response.ok) throw new Error('HTTP ' + response.status);",
    '      const decoder = new TextDecoder();',
    '      for await (const chunk of response.body ?? []) setText(t => t + decoder.decode(chunk, { stream: true }));',
    "      if (!response.body) setText(await response.text());",
    '    } catch (e) {',
    "      setError((e as Error).name + ': ' + (e as Error).message);",
    '    }',
    '  }',
    '  return <>',
    '    <button id="ask" onClick={ask}>問</button>',
    '    <p id="text">{text}</p>',
    '    <p id="error">{error}</p>',
    '  </>;',
    '}'].join('\n');
  inBrowser('a route\'s responses answer each call in turn (W14b): a stream that breaks off, then a whole one at the same address; the last one repeats; bodies, statuses, delays and failures too', async () => {
    const setup: WebSetup = { api: [{ path: '/api/answer', responses: [
      { stream: [{ text: '答案是' }, { error: true }] },
      { stream: [{ text: '答案是' }, { text: '四十二。', delay: 50 }] },
    ] }] };
    const steps: WebStep[] = [
      { do: 'click', selector: '#ask' }, { do: 'wait', ms: 200 },
      { check: 'text', selector: '#error', text: 'TypeError: network error', label: 'the first call breaks off' },
      { check: 'request', path: '/api/answer', count: 1, state: 'error', label: 'and its stream is the one that failed' },
      { do: 'click', selector: '#ask' }, { do: 'wait', ms: 100 },
      { check: 'text', selector: '#text', text: '答案是', label: 'the second call: the first piece' },
      { check: 'request', path: '/api/answer', state: 'open', label: 'its stream is still open' },
      { do: 'wait', ms: 50 },
      { check: 'text', selector: '#text', text: '答案是四十二。', label: 'the second call gets the whole answer' },
      { check: 'request', path: '/api/answer', count: 2, state: 'done', label: 'the last request\'s stream is done' },
      { do: 'click', selector: '#ask' }, { do: 'wait', ms: 200 },
      { check: 'text', selector: '#text', text: '答案是四十二。', label: 'a third call gets the last answer again' },
      { check: 'request', path: '/api/answer', count: 3, state: 'done', label: 'three requests' },
      { check: 'types', clean: true, label: 'for await over response.body type-checks (the DOM\'s async iterables)' },
    ];
    await thrice(page(retry), steps, setup, r => expect(r.requests.map(q => [q.status, q.stream])).toEqual([[200, { chunks: 1, state: 'error' }], [200, { chunks: 2, state: 'done' }], [200, { chunks: 2, state: 'done' }]]));
    // Bodies: a server error, a network failure, then a slow answer; each with its own status and delay.
    const bodies: WebSetup = { api: [{ path: '/api/answer', headers: { 'X-Try': 'yes' }, responses: [{ status: 503, body: 'busy' }, { fail: true }, { body: '好了', delay: 300 }] }] };
    const steps2: WebStep[] = [
      { do: 'click', selector: '#ask' }, { do: 'wait', ms: 100 },
      { check: 'text', selector: '#error', text: 'Error: HTTP 503', label: 'the first: 503' },
      { do: 'click', selector: '#ask' }, { do: 'wait', ms: 100 },
      { check: 'text', selector: '#error', text: 'TypeError: Failed to fetch', label: 'the second: a network error' },
      { do: 'click', selector: '#ask' }, { do: 'wait', ms: 299 },
      { check: 'text', selector: '#text', text: '', label: 'the third is slow' },
      { do: 'wait', ms: 1 },
      { check: 'text', selector: '#text', text: '好了', label: 'and comes at 300 ms' },
      { check: 'request', path: '/api/answer', count: 3, label: 'three requests' },
    ];
    await thrice(page(retry), steps2, bodies, r => expect(r.requests.map(q => q.status)).toEqual([503, -1, 200]));
  }, 60_000);
  inBrowser('the request check asks how a stream went (W14b): done, error, cancelled or open, for the last matching request; a request that did not stream fails with that said', async () => {
    const setup: WebSetup = { api: [{ path: '/api/story', stream: [{ text: '從前' }, { text: '有一座島，' }, { text: '島上住著' }, { text: '一隻貓。' }] }, { path: '/api/plain', body: 'x' }] };
    const steps: WebStep[] = [
      { do: 'click', selector: '#ask' }, { do: 'wait', ms: 200 },
      { check: 'request', path: '/api/story', state: 'open', label: 'open' },
      { do: 'click', selector: '#stop' },
      { check: 'request', path: '/api/story', state: 'cancelled', label: 'really cancelled' },
      { check: 'request', path: '/api/story', state: 'done', label: 'not done' },
      { check: 'request', path: '/api/story', count: 2, state: 'cancelled', label: 'a wrong count fails first' },
    ];
    const r = await run(page(stoppable), steps, setup);
    expect(shown(steps, r)).toEqual([
      ['open', true, ''], ['really cancelled', true, ''],
      ['not done', false, '最後一次 GET /api/story 的串流已取消（已送出 2 段）。'],
      ['a wrong count fails first', false, '頁面目前送出的請求：GET /api/story。'],
    ]);
    const plain = await run(page("import { useEffect } from 'react';\nexport default function App() {\n  useEffect(() => { fetch('/api/plain'); }, []);\n  return <p>x</p>;\n}"),
      [{ do: 'wait', ms: 200 }, { check: 'request', path: '/api/plain', state: 'done', label: 'x' }], setup);
    expect(judge([{ do: 'wait', ms: 200 }, { check: 'request', path: '/api/plain', state: 'done', label: 'x' }], plain.results)[0].message).toBe('最後一次 GET /api/plain 的回應不是串流。');
  }, 60_000);
  inBrowser('a page whose server does not stream is the same document as before; a streamed route is the only thing that brings the stream part', async () => {
    const plain = page(chat), steps: WebStep[] = [{ check: 'count', selector: 'button', count: 1, label: 'b' }];
    const r = await run(plain, steps, { api: [{ method: 'POST', path: '/api/chat', body: 'x' }] });
    expect(r.results[0].ok).toBe(true);
    const modules = moduleSupport({ compile: checkModulesInNode, runtime: async () => reactRuntime() });
    const without = (await modules.prepare(plain.modules!, [], { api: [{ path: '/x', body: 'y' }] })).build.frame('', 'A ' + HARNESS_ANCHOR)[2];
    const withStream = (await modules.prepare(plain.modules!, [], { api: [{ path: '/x', stream: [{ text: 'y' }] }] })).build.frame('', 'A ' + HARNESS_ANCHOR)[2];
    expect(without).toBe(`A ${HARNESS_MODULES} ${HARNESS_ANCHOR}`);
    expect(withStream).toBe(`A ${HARNESS_MODULES} ${HARNESS_STREAM} ${HARNESS_ANCHOR}`);
  });
});

describe('a Next.js App Router model (FE-4: W14)', () => {
  // A Next app page: modules under app/, components/ and lib/, no entry; the frame's model (next-frame.ts) builds the
  // routes, renders the Server Components itself and lets the page's React render the client part.
  const run = (modules: Record<string, string>, steps: WebStep[], setup?: WebSetup) => browser!.run({ files: { html: '', modules }, steps, viewport: WEB_VIEWPORT, setup });
  const shown = (steps: WebStep[], r: WebRun) => judge(steps, r.results).map(x => [x.label, x.ok, x.message]);
  const allPass = (steps: WebStep[], r: WebRun) => expect(shown(steps, r)).toEqual(steps.filter(s => 'check' in s).map(x => [(x as { label: string }).label, true, '']));
  /** Each case runs three times: what a check sees may not depend on how fast the machine is. */
  const thrice = async (modules: Record<string, string>, steps: WebStep[], setup?: WebSetup, also?: (r: WebRun) => void) => {
    for (let i = 0; i < 3; i++) {
      const r = await run(modules, steps, setup);
      allPass(steps, r);
      expect(r.console.filter(l => l.kind === 'error')).toEqual([]);
      also?.(r);
    }
  };
  const root = (nav = '') => [
    "import Link from 'next/link';",
    "import type { Metadata } from 'next';",
    '',
    "export const metadata: Metadata = { title: '島嶼書店' };",
    '',
    'export default function RootLayout({ children }: { children: React.ReactNode }) {',
    '  return (',
    '    <html lang="zh-Hant">',
    '      <body className="shop">',
    `        <nav><Link href="/" id="home">首頁</Link> <Link href="/books" id="books">書目</Link> <Link href="/about" id="about">關於</Link>${nav}</nav>`,
    '        {children}',
    '      </body>',
    '    </html>',
    '  );',
    '}'].join('\n');
  const books = { 'lib/books.ts': [
    'export interface Book { id: string; title: string }',
    'export async function getBooks(): Promise<Book[]> {',
    "  const res = await fetch('https://library.example/api/books');",
    '  return res.json();',
    '}',
    'export async function getBook(id: string): Promise<Book | undefined> {',
    "  const res = await fetch('https://library.example/api/books/' + id);",
    '  return res.ok ? res.json() : undefined;',
    '}'].join('\n') };
  const api: WebSetup = { api: [
    { path: '/api/books', body: [{ id: '1', title: '小王子' }, { id: '2', title: '牧羊少年' }] },
    { path: '/api/books/1', body: { id: '1', title: '小王子' } },
    { path: '/api/books/2', body: { id: '2', title: '牧羊少年' }, delay: 300 },
  ] };

  inBrowser('routes come from the file tree: pages, nested folders, a dynamic segment, a catch-all, a route group and a private folder; an unknown URL is the root not-found (404)', async () => {
    const modules = {
      'app/layout.tsx': root(),
      'app/page.tsx': 'export default function Home() {\n  return <h1>首頁</h1>;\n}',
      'app/about/page.tsx': 'export default function About() {\n  return <h1>關於我們</h1>;\n}',
      'app/books/page.tsx': 'export default function Books() {\n  return <h1>全部的書</h1>;\n}',
      'app/books/[id]/page.tsx': 'export default async function Book({ params }: { params: Promise<{ id: string }> }) {\n  const { id } = await params;\n  return <h1>第 {id} 本書</h1>;\n}',
      'app/shop/[...slug]/page.tsx': "export default async function Shop({ params }: PageProps<'/shop/[...slug]'>) {\n  const { slug } = await params;\n  return <h1>{slug.join(' > ')}</h1>;\n}",
      'app/(account)/cart/page.tsx': 'export default function Cart() {\n  return <h1>購物車</h1>;\n}',
      'app/_parts/page.tsx': 'export default function NotARoute() {\n  return <h1>不是路由</h1>;\n}',
      'app/not-found.tsx': "import Link from 'next/link';\nexport default function NotFound() {\n  return <><h1>找不到這一頁</h1><Link href=\"/\" id=\"back\">回首頁</Link></>;\n}",
    };
    const steps: WebStep[] = [
      { check: 'text', selector: 'h1', text: '首頁', label: '/' },
      { check: 'attr', selector: 'html', name: 'lang', value: 'zh-Hant', label: 'the root layout\'s <html> attributes are the document\'s' },
      { check: 'attr', selector: 'body', name: 'class', value: 'shop', label: 'and <body>\'s too' },
      { check: 'count', selector: 'body > nav', count: 1, label: '<body>\'s children are the body\'s' },
      { do: 'click', selector: '#about' },
      { check: 'text', selector: 'h1', text: '關於我們', label: '/about' },
      { do: 'navigate', path: '/books/7' },
      { check: 'text', selector: 'h1', text: '第 7 本書', label: '/books/[id] with { id: \'7\' }' },
      { do: 'navigate', path: '/books' },
      { check: 'text', selector: 'h1', text: '全部的書', label: '/books (a static segment before the dynamic one)' },
      { do: 'navigate', path: '/shop/童書/繪本' },
      { check: 'text', selector: 'h1', text: '童書 > 繪本', label: 'a catch-all gets every segment, decoded' },
      { do: 'navigate', path: '/cart' },
      { check: 'text', selector: 'h1', text: '購物車', label: 'a route group leaves no segment in the URL' },
      { do: 'navigate', path: '/_parts' },
      { check: 'text', selector: 'h1', text: '找不到這一頁', label: 'a private folder is not routed: the root not-found' },
      { check: 'route', path: '/_parts', status: 404, label: 'and the status is 404' },
      { check: 'route', path: '/nowhere', status: 404, label: 'a URL no route matches is a 404' },
      { check: 'route', path: '/books/[id]', kind: 'dynamic', label: 'a dynamic segment without generateStaticParams is dynamic' },
      { check: 'route', path: '/about', kind: 'static', status: 200, label: '/about is static, 200' },
      { do: 'click', selector: '#back' },
      { check: 'text', selector: 'h1', text: '首頁', label: 'a Link in the not-found page' },
      { check: 'count', selector: 'nav', count: 1, label: 'the root layout is there all along' },
      { check: 'model-error', match: 'absent', label: 'nothing broken' },
    ];
    await thrice(modules, steps, undefined, r => {
      expect(r.next?.routes.map(x => [x.pattern, x.kind])).toEqual([['/', 'static'], ['/about', 'static'], ['/books', 'static'], ['/books/[id]', 'dynamic'], ['/cart', 'static'], ['/shop/[...slug]', 'dynamic']]);
      expect(r.next?.visits.map(v => [v.url, v.status])).toEqual([['/', 200], ['/about', 200], ['/books/7', 200], ['/books', 200], ['/shop/童書/繪本', 200], ['/cart', 200], ['/_parts', 404], ['/', 200]]);
      expect(r.title).toBe('島嶼書店');
      expect(r.navigations.map(n => n.href)).toEqual(['/about', '/']);
    });
  }, 90_000);

  inBrowser('nested layouts keep their state across Link navigation: only the segments below the shared layouts change, and a new id is a new page', async () => {
    const modules = {
      'app/layout.tsx': root('<input id="note" aria-label="筆記" /><Search />').replace("import type { Metadata } from 'next';", "import type { Metadata } from 'next';\nimport Search from '@/components/Search';"),
      'app/page.tsx': 'export default function Home() {\n  return <h1>首頁</h1>;\n}',
      'app/about/page.tsx': 'export default function About() {\n  return <h1>關於我們</h1>;\n}',
      'app/books/layout.tsx': "import Link from 'next/link';\nimport Counter from '@/components/Counter';\n\nexport default function BooksLayout({ children }: { children: React.ReactNode }) {\n  return <section>\n    <Counter id=\"shelf\" />\n    <Link href=\"/books/1\" id=\"one\">小王子</Link> <Link href=\"/books/2\" id=\"two\">牧羊少年</Link>\n    {children}\n  </section>;\n}",
      'app/books/page.tsx': 'export default function Books() {\n  return <h1>書目</h1>;\n}',
      'app/books/[id]/page.tsx': "import Counter from '@/components/Counter';\n\nexport function generateStaticParams() {\n  return [{ id: '1' }, { id: '2' }];\n}\n\nexport default async function Book({ params }: { params: Promise<{ id: string }> }) {\n  const { id } = await params;\n  return <article><h1>第 {id} 本</h1><Counter id=\"page\" /></article>;\n}",
      'components/Search.tsx': "'use client';\nimport { useState } from 'react';\n\nexport default function Search() {\n  const [q, setQ] = useState('');\n  return <input id=\"search\" aria-label=\"搜尋\" value={q} onChange={e => setQ(e.target.value)} />;\n}",
      'components/Counter.tsx': "'use client';\nimport { useState } from 'react';\n\nexport default function Counter({ id }: { id: string }) {\n  const [n, setN] = useState(0);\n  return <button id={id} onClick={() => setN(n + 1)}>{n}</button>;\n}",
    };
    const steps: WebStep[] = [
      { do: 'input', selector: '#search', value: '王子' },
      { do: 'input', selector: '#note', value: '要買' },
      { do: 'click', selector: '#books' },
      { check: 'text', selector: 'h1', text: '書目', label: '/books' },
      { do: 'click', selector: '#shelf' }, { do: 'click', selector: '#shelf' },
      { do: 'click', selector: '#one' },
      { check: 'text', selector: 'h1', text: '第 1 本', label: '/books/1' },
      { do: 'click', selector: '#page' },
      { check: 'text', selector: '#page', text: '1', label: 'the page\'s counter' },
      { do: 'click', selector: '#two' },
      { check: 'text', selector: 'h1', text: '第 2 本', label: '/books/2' },
      { check: 'value', selector: '#search', value: '王子', label: 'the root layout\'s client component kept its state' },
      { check: 'value', selector: '#note', value: '要買', label: 'the root layout\'s own input kept its text (the layout did not render again)' },
      { check: 'text', selector: '#shelf', text: '2', label: 'the books layout\'s counter kept its state' },
      { check: 'text', selector: '#page', text: '0', label: 'another id is another page: its state starts over' },
      { do: 'click', selector: '#about' },
      { check: 'count', selector: '#shelf', count: 0, label: '/about has no books layout' },
      { check: 'value', selector: '#search', value: '王子', label: 'the root layout is still the same' },
      { do: 'click', selector: '#books' },
      { check: 'text', selector: '#shelf', text: '0', label: 'the books layout, mounted again, starts over' },
    ];
    await thrice(modules, steps);
  }, 90_000);

  inBrowser('a dynamic route\'s params is a Promise (await it, or use() it in a Client Component page); reading params.id without awaiting is a type error', async () => {
    const modules = {
      'app/layout.tsx': root(),
      'app/page.tsx': 'export default function Home() {\n  return <h1>首頁</h1>;\n}',
      'app/books/[id]/page.tsx': "export default async function Book({ params }: PageProps<'/books/[id]'>) {\n  const p = params;\n  const { id } = await p;\n  return <h1>{p instanceof Promise ? 'Promise' : 'value'}：{id}</h1>;\n}",
      'app/authors/[name]/page.tsx': "'use client';\nimport { use } from 'react';\n\nexport default function Author({ params }: { params: Promise<{ name: string }> }) {\n  const { name } = use(params);\n  return <h1>作者：{name}</h1>;\n}",
    };
    const steps: WebStep[] = [
      { do: 'navigate', path: '/books/42' },
      { check: 'text', selector: 'h1', text: 'Promise：42', label: 'params is a Promise; awaited it gives { id: \'42\' }' },
      { do: 'navigate', path: '/authors/安徒生' },
      { check: 'text', selector: 'h1', text: '作者：安徒生', label: 'a Client Component page reads it with use()' },
      { check: 'types', clean: true, label: 'no type errors' },
      { check: 'types', rejects: "export default async function Page({ params }: PageProps<'/books/[id]'>) {\n  return <h1>{params.id}</h1>;\n}", code: 2339, label: 'params.id without await: TS2339' },
      { check: 'types', rejects: "export default function Page(props: PageProps<'/nowhere'>) { return null; }", code: 2344, label: 'PageProps knows the routes' },
      { check: 'client', module: 'app/authors/[name]/page.tsx', shipped: true, label: 'a \'use client\' page is sent to the browser' },
    ];
    await thrice(modules, steps);
  }, 90_000);

  inBrowser('notFound() renders the nearest not-found.tsx (inside the layouts above it), else the root one; before anything streamed it is a 404, after a loading fallback it stays 200', async () => {
    const page = "import { notFound } from 'next/navigation';\nimport { getBook } from '@/lib/books';\n\nexport default async function Book({ params }: { params: Promise<{ id: string }> }) {\n  const { id } = await params;\n  const book = await getBook(id);\n  if (!book) notFound();\n  return <h1>{book.title}</h1>;\n}";
    const modules = {
      'app/layout.tsx': root(), ...books,
      'app/page.tsx': 'export default function Home() {\n  return <h1>首頁</h1>;\n}',
      'app/not-found.tsx': 'export default function NotFound() {\n  return <h2>這個網址沒有頁面</h2>;\n}',
      'app/books/layout.tsx': 'export default function BooksLayout({ children }: { children: React.ReactNode }) {\n  return <section><p id="shelf">書架</p>{children}</section>;\n}',
      'app/books/[id]/page.tsx': page,
      'app/books/[id]/not-found.tsx': "import Link from 'next/link';\nexport default function BookNotFound() {\n  return <><h2>找不到這本書</h2><Link href=\"/books/1\">看看小王子</Link></>;\n}",
    };
    const steps: WebStep[] = [
      { do: 'navigate', path: '/books/9' },
      { do: 'wait', ms: 100 },
      { check: 'text', selector: 'h2', text: '找不到這本書', label: 'the nearest not-found' },
      { check: 'count', selector: '#shelf', count: 1, label: 'inside the books layout, which is above it' },
      { check: 'route', path: '/books/9', status: 404, label: 'a 404' },
      { check: 'request', path: '/api/books/9', label: 'the server asked for the book' },
      { do: 'navigate', path: '/books/1' },
      { do: 'wait', ms: 100 },
      { check: 'text', selector: 'h1', text: '小王子', label: 'a book that is there' },
      { check: 'route', path: '/books/1', status: 200, label: '200' },
    ];
    await thrice(modules, steps, api, r => expect(r.requests.map(q => [q.path, q.status, q.side])).toEqual([['/api/books/9', 404, 'server'], ['/api/books/1', 200, 'server']]));
    // Without the segment's not-found.tsx, the root one: it replaces the books layout too.
    const rootOnly = { ...modules } as Record<string, string>;
    delete rootOnly['app/books/[id]/not-found.tsx'];
    const steps2: WebStep[] = [{ do: 'navigate', path: '/books/9' }, { do: 'wait', ms: 100 },
      { check: 'text', selector: 'h2', text: '這個網址沒有頁面', label: 'the root not-found' }, { check: 'count', selector: '#shelf', count: 0, label: 'above the books layout' }, { check: 'route', path: '/books/9', status: 404, label: '404' }];
    allPass(steps2, await run(rootOnly, steps2, api));
    // Without any not-found.tsx: Next.js's default 404 UI, inside the root layout.
    const none = { ...rootOnly };
    delete none['app/not-found.tsx'];
    const steps3: WebStep[] = [{ do: 'navigate', path: '/books/9' }, { do: 'wait', ms: 100 },
      { check: 'text', selector: 'h1', text: '404', label: 'the default 404' }, { check: 'text', selector: 'h2', text: 'This page could not be found.', label: 'with its message' }, { check: 'count', selector: 'nav', count: 1, label: 'in the root layout' }];
    const r3 = await run(none, steps3, api);
    allPass(steps3, r3);
    expect(r3.title).toBe('404: This page could not be found.');
    // With a loading.tsx the response streams first (its fallback): notFound() after that keeps the status 200.
    const streamed = { ...modules, 'app/books/[id]/loading.tsx': 'export default function Loading() {\n  return <p id="loading">載入中</p>;\n}' };
    const steps4: WebStep[] = [{ do: 'navigate', path: '/books/9' }, { check: 'text', selector: '#loading', text: '載入中', label: 'the fallback first' }, { do: 'wait', ms: 100 },
      { check: 'text', selector: 'h2', text: '找不到這本書', label: 'then the not-found UI' }, { check: 'route', path: '/books/9', status: 200, label: 'the status stays 200' }];
    allPass(steps4, await run(streamed, steps4, api));
  }, 90_000);

  inBrowser('generateStaticParams prerenders the listed params at build time (● SSG); with dynamicParams = false any other is a 404, with true it is rendered at request time', async () => {
    const page = (dynamicParams: boolean) => [
      "import { getBook, getBooks } from '@/lib/books';",
      '',
      `export const dynamicParams = ${dynamicParams};`,
      '',
      'export async function generateStaticParams() {',
      '  const books = await getBooks();',
      '  return books.map(b => ({ id: b.id }));',
      '}',
      '',
      'export default async function Book({ params }: { params: Promise<{ id: string }> }) {',
      '  const { id } = await params;',
      '  const book = await getBook(id);',
      "  return <h1>{book ? book.title : '（沒有這本書）'}</h1>;",
      '}'].join('\n');
    const modules = (dynamicParams: boolean) => ({ 'app/layout.tsx': root(), ...books, 'app/page.tsx': 'export default function Home() {\n  return <h1>首頁</h1>;\n}', 'app/books/[id]/page.tsx': page(dynamicParams) });
    const steps: WebStep[] = [
      { check: 'route', path: '/books/[id]', kind: 'ssg', params: ['/books/1', '/books/2'], label: '● SSG with the two listed books' },
      { check: 'route', path: '/books/2', status: 200, label: 'a prerendered path: 200, known from the build' },
      { check: 'route', path: '/books/3', status: 404, label: 'a param not listed: 404 (dynamicParams = false)' },
      { do: 'navigate', path: '/books/2' },
      { check: 'text', selector: 'h1', text: '牧羊少年', label: 'a prerendered page is there at once (its 300 ms answer came at build time)' },
      { do: 'navigate', path: '/books/3' },
      { check: 'text', selector: 'h1', text: '404', label: 'the default 404 at once' },
      { check: 'route', path: '/books/3', status: 404, label: 'and the response was a 404' },
    ];
    await thrice(modules(false), steps, api, r => {
      expect(r.requests).toEqual([]);
      const route = r.next!.routes.find(x => x.pattern === '/books/[id]')!;
      expect(route.fetched).toEqual(['GET /api/books', 'GET /api/books/1', 'GET /api/books/2']);
      expect(route.reasons.join()).toMatch(/generateStaticParams 列出 2 組參數.*dynamicParams = false：其他參數是 404/);
    });
    const open: WebStep[] = [
      { check: 'route', path: '/books/[id]', kind: 'ssg', params: ['/books/1', '/books/2'], label: 'still ● SSG' },
      { do: 'navigate', path: '/books/3' },
      { do: 'wait', ms: 100 },
      { check: 'text', selector: 'h1', text: '（沒有這本書）', label: 'dynamicParams = true: rendered at request time' },
      { check: 'request', path: '/api/books/3', count: 1, label: 'by the server, at request time' },
      { check: 'route', path: '/books/3', status: 200, label: '200' },
    ];
    allPass(open, await run(modules(true), open, { api: [...api.api!, { path: '/api/books/3', status: 404, body: { error: 'none' } }] }));
  }, 90_000);

  inBrowser('an async Server Component fetches from the pretend server: at build time for a static route, at request time for a dynamic one; one fetch per render (memoized); a relative URL fails as in Node', async () => {
    const list = "import { getBooks } from '@/lib/books';\n\nexport default async function BookList() {\n  const books = await getBooks();\n  return <ul>{books.map(b => <li key={b.id}>{b.title}</li>)}</ul>;\n}";
    const count = "import { getBooks } from '@/lib/books';\n\nexport default async function Count() {\n  const books = await getBooks();\n  console.log('Count', books.length);\n  return <p id=\"count\">共 {books.length} 本</p>;\n}";
    const modules = (extra: string) => ({ 'app/layout.tsx': root(), ...books, 'components/BookList.tsx': list, 'components/Count.tsx': count,
      'app/page.tsx': `import BookList from '@/components/BookList';\nimport Count from '@/components/Count';\n${extra}\nexport default function Home() {\n  return <main><h1>書目</h1><Count /><BookList /></main>;\n}` });
    const built: WebStep[] = [
      { check: 'count', selector: 'li', count: 2, label: 'a static page: its data came at build time, it is there at once' },
      { check: 'text', selector: '#count', text: '共 2 本', label: 'both components have the books' },
      { check: 'route', path: '/', kind: 'static', label: '○ static' },
    ];
    await thrice(modules(''), built, api, r => {
      expect(r.requests).toEqual([]);
      expect(r.next!.routes[0].fetched).toEqual(['GET /api/books', 'GET /api/books']);
      // A Server Component's console at build time is the build's output, not the page's console.
      expect(r.next!.routes[0].logs).toEqual(['Count 2']);
      expect(r.console).toEqual([]);
    });
    const dynamic: WebStep[] = [
      { check: 'count', selector: 'h1', count: 0, label: 'a dynamic page: nothing until its data has come (no loading.tsx, no Suspense)' },
      { do: 'wait', ms: 99 },
      { check: 'count', selector: 'h1', count: 0, label: 'still nothing at 99 ms' },
      { do: 'wait', ms: 1 },
      { check: 'count', selector: 'li', count: 2, label: 'the whole page at 100 ms' },
      { check: 'request', path: '/api/books', count: 1, label: 'two components, one request: identical GET fetches are memoized during a render' },
      { check: 'route', path: '/', kind: 'dynamic', label: 'ƒ dynamic' },
    ];
    await thrice(modules("\nexport const dynamic = 'force-dynamic';\n"), dynamic, api, r => {
      expect(r.requests).toEqual([{ method: 'GET', path: '/api/books', body: '', status: 200, side: 'server' }]);
      // At request time it is marked as the server's.
      expect(r.console).toEqual([{ kind: 'log', text: '[伺服器] Count 2' }]);
    });
    const relative = await run({ ...modules("\nexport const dynamic = 'force-dynamic';\n"), 'lib/books.ts': books['lib/books.ts'].replace('https://library.example/api/books', '/api/books') }, [{ do: 'wait', ms: 500 }, { check: 'model-error', rule: 'render-error', label: 'an error' }], api);
    expect(relative.results[1].ok).toBe(true);
    expect(relative.console).toEqual([{ kind: 'error', text: 'Uncaught TypeError: Failed to parse URL from /api/books（lib/books.ts 第 3 行）' }]);
  }, 90_000);

  inBrowser('a Client Component with state under Server Components: the server\'s data crosses as props (a Date stays a Date); its events, state and effects are React\'s in the browser', async () => {
    const modules = {
      'app/layout.tsx': root(), ...books,
      'app/page.tsx': "import { getBook } from '@/lib/books';\nimport AddToCart from '@/components/AddToCart';\n\nexport default async function Home() {\n  const book = await getBook('1');\n  return <main><h1>{book!.title}</h1><AddToCart book={book!} since={new Date(Date.UTC(2026, 0, 2))} /></main>;\n}",
      'components/AddToCart.tsx': "'use client';\nimport { useEffect, useState } from 'react';\nimport type { Book } from '@/lib/books';\n\nexport default function AddToCart({ book, since }: { book: Book; since: Date }) {\n  const [n, setN] = useState(0);\n  const [seen, setSeen] = useState(false);\n  useEffect(() => { setSeen(true); }, []);\n  return <div>\n    <button onClick={() => setN(n + 1)}>把《{book.title}》放進購物車</button>\n    <p id=\"n\">{n}</p><p id=\"since\">{since instanceof Date ? since.getUTCFullYear() : 'not a date'}</p><p id=\"seen\">{String(seen)}</p>\n  </div>;\n}",
    };
    const steps: WebStep[] = [
      { check: 'text', selector: 'h1', text: '小王子', label: 'the server rendered the title' },
      { check: 'text', selector: '#since', text: '2026', label: 'a Date crosses as a Date' },
      { check: 'text', selector: '#seen', text: 'true', label: 'the effect ran in the browser' },
      { do: 'click', selector: 'button' }, { do: 'click', selector: 'button' },
      { check: 'text', selector: '#n', text: '2', label: 'state in the browser' },
      { check: 'name', selector: 'button', text: '把《小王子》放進購物車', label: 'props from the server' },
      { check: 'client', module: 'components/AddToCart.tsx', shipped: true, label: 'the client component is shipped' },
      { check: 'client', module: 'app/page.tsx', shipped: false, label: 'the page is not' },
      { check: 'client', module: 'lib/books.ts', shipped: false, label: 'nor the data module (only its type is imported by the client)' },
    ];
    await thrice(modules, steps, api);
  }, 90_000);

  inBrowser('hooks, or a client-only API, in a Server Component: the model\'s build error (as Next.js\'s), telling to add \'use client\'; nothing renders', async () => {
    const modules = {
      'app/layout.tsx': root(),
      'app/page.tsx': "import { useState } from 'react';\n\nexport default function Home() {\n  const [n, setN] = useState(0);\n  return <button onClick={() => setN(n + 1)}>{n}</button>;\n}",
      'components/Nav.tsx': "import { usePathname } from 'next/navigation';\nexport function Where() { return <p>{usePathname()}</p>; }",
      'app/about/page.tsx': "import { Where } from '@/components/Nav';\nexport default function About() { return <Where />; }",
      'components/Theme.tsx': "'use client';\nimport { cookies } from 'next/headers';\nexport default function Theme() { void cookies; return null; }",
      'app/theme/page.tsx': "import Theme from '@/components/Theme';\nexport default function T() { return <Theme />; }",
    };
    const steps: WebStep[] = [
      { check: 'model-error', rule: 'hook-in-server', file: 'app/page.tsx', label: 'useState in a Server Component' },
      { check: 'model-error', rule: 'hook-in-server', file: 'components/Nav.tsx', label: 'usePathname in a module the server graph imports' },
      { check: 'model-error', rule: 'server-only-in-client', file: 'components/Theme.tsx', label: 'next/headers in a client module' },
      { check: 'count', selector: 'body *', count: 0, label: 'a build that fails renders nothing' },
      { check: 'types', clean: true, label: 'the compiler cannot know: no type error' },
    ];
    const r = await run(modules, steps);
    allPass(steps, r);
    expect(r.console.map(l => l.text)).toEqual([
      "Uncaught Error: You're importing a module that depends on `useState` into a React Server Component module. This API is only available in Client Components. To fix, mark the file (or its parent) with the `\"use client\"` directive.（app/page.tsx）",
      "Uncaught Error: You're importing a module that depends on `usePathname` into a React Server Component module. This API is only available in Client Components. To fix, mark the file (or its parent) with the `\"use client\"` directive.（components/Nav.tsx）",
      'Uncaught Error: You\'re importing a module that depends on "next/headers" into a React Client Component module. This API is only available in Server Components but one of its parents is marked with "use client", so this module is also a Client Component.（components/Theme.tsx）',
    ]);
    // With 'use client' the same component works.
    const fixed = { 'app/layout.tsx': root(), 'app/page.tsx': "'use client';\n" + modules['app/page.tsx'] };
    const steps2: WebStep[] = [{ do: 'click', selector: 'button' }, { check: 'text', selector: 'button', text: '1', label: 'a client page' }, { check: 'model-error', match: 'absent', label: 'no error' }];
    allPass(steps2, await run(fixed, steps2));
  }, 90_000);

  inBrowser('what crosses from a Server Component to a Client Component must be serializable: a function (an event handler or not) and a class instance are React\'s errors; a client function called on the server too', async () => {
    const client = "'use client';\nexport default function Button({ label, onAdd, format, when }: { label: string; onAdd?: () => void; format?: (n: number) => string; when?: unknown }) {\n  return <button onClick={onAdd}>{label}{format ? format(1) : ''}{String(when)}</button>;\n}\nexport function helper() { return 1; }";
    const pageWith = (jsx: string, before = '') => `import Button, { helper } from '@/components/Button';\n${before}\nexport default function Home() {\n  void helper;\n  return <main>${jsx}</main>;\n}`;
    const cases: [string, string, string, string][] = [
      ['an event handler', '<Button label="加入" onAdd={() => console.log(1)} />', 'event-handler', 'Event handlers cannot be passed to Client Component props.'],
      ['a function', '<Button label="加入" format={n => String(n)} />', 'function-prop', 'Functions cannot be passed directly to Client Components unless you explicitly expose it by marking it with "use server". Or maybe you meant to call this function rather than return it.'],
      ['a class instance', '<Button label="加入" when={new URL(\'https://library.example/\')} />', 'not-serializable', 'Only plain objects, and a few built-ins, can be passed to Client Components from Server Components. Classes or null prototypes are not supported.'],
      ['onClick on an element of a Server Component', '<button onClick={() => console.log(1)}>按</button>', 'event-handler', 'Event handlers cannot be passed to Client Component props.'],
      ['JSX with a function in it, as a prop', '<Button label="加入" when={<i onClick={() => 1}>新</i>} />', 'event-handler', 'Event handlers cannot be passed to Client Component props.'],
      ['a client function called on the server', '<p>{String(helper())}</p>', 'client-call-on-server', "Attempted to call helper() from the server but helper is on the client. It's not possible to invoke a client function from the server, it can only be rendered as a Component or passed to props of a Client Component."],
    ];
    for (const [what, jsx, rule, message] of cases) {
      const steps: WebStep[] = [{ check: 'model-error', rule: rule as 'event-handler', file: 'app/page.tsx', label: what }, { check: 'count', selector: 'main', count: 0, label: 'the route does not render' }, { check: 'route', path: '/', status: 500, label: '500' }];
      const r = await run({ 'app/layout.tsx': root(), 'app/page.tsx': pageWith(jsx), 'components/Button.tsx': client }, steps);
      expect(shown(steps, r), what).toEqual(steps.filter(s => 'check' in s).map(x => [(x as { label: string }).label, true, '']));
      expect(r.next!.errors, what).toEqual([{ rule, file: 'app/page.tsx', message }]);
      expect(r.console.map(l => l.text), what).toEqual([`Uncaught Error: ${message}（app/page.tsx）`]);
    }
    // What does cross: text, numbers, plain objects, arrays, a Date, a Map, and elements (rendered on the server).
    const fine = { 'app/layout.tsx': root(), 'components/Button.tsx': client,
      'app/page.tsx': pageWith('<Button label="加入" when={JSON.stringify([1, { a: true }])} /><Button label={String(new Map([[1, 2]]).size)} /><Button label="新" when={<i>書</i>} />') };
    const ok: WebStep[] = [{ check: 'count', selector: 'button', count: 3, label: 'rendered' }, { check: 'text', selector: 'button:nth-of-type(3)', text: '新[object Object]', label: 'an element crosses (rendered on the server)' }, { check: 'model-error', match: 'absent', label: 'no error' }];
    allPass(ok, await run(fine, ok));
  }, 90_000);

  inBrowser('streaming: loading.tsx shows first, then the page; a <Suspense> in the page streams its part later; content that only waits for microtasks never shows a fallback', async () => {
    const modules = {
      'app/layout.tsx': root(), ...books,
      'app/page.tsx': 'export default function Home() {\n  return <h1>首頁</h1>;\n}',
      'app/books/[id]/loading.tsx': 'export default function Loading() {\n  return <p id="loading">正在載入書…</p>;\n}',
      'app/books/[id]/page.tsx': [
        "import { Suspense } from 'react';",
        "import { getBook } from '@/lib/books';",
        '',
        'async function Reviews({ id }: { id: string }) {',
        "  const res = await fetch('https://library.example/api/reviews/' + id);",
        '  const reviews: string[] = await res.json();',
        '  return <ul id="reviews">{reviews.map(r => <li key={r}>{r}</li>)}</ul>;',
        '}',
        'async function Quick({ id }: { id: string }) {',
        '  await Promise.resolve();',
        '  return <p id="quick">#{id}</p>;',
        '}',
        '',
        'export default async function Book({ params }: { params: Promise<{ id: string }> }) {',
        '  const { id } = await params;',
        '  const book = await getBook(id);',
        '  return <article>',
        '    <h1>{book?.title}</h1>',
        '    <Suspense fallback={<p id="quick-fallback">…</p>}><Quick id={id} /></Suspense>',
        '    <Suspense fallback={<p id="reviews-fallback">正在載入書評…</p>}><Reviews id={id} /></Suspense>',
        '  </article>;',
        '}'].join('\n'),
    };
    const setup: WebSetup = { api: [...api.api!, { path: '/api/reviews/1', body: ['好看', '感人'], delay: 300 }] };
    const steps: WebStep[] = [
      { do: 'navigate', path: '/books/1' },
      { check: 'text', selector: '#loading', text: '正在載入書…', label: '1. loading.tsx at once' },
      { check: 'count', selector: 'h1', count: 0, label: 'no page yet' },
      { do: 'wait', ms: 100 },
      { check: 'text', selector: 'h1', text: '小王子', label: '2. the page, when the book came' },
      { check: 'count', selector: '#loading', count: 0, label: 'the loading UI is gone' },
      { check: 'text', selector: '#reviews-fallback', text: '正在載入書評…', label: 'the reviews\' fallback' },
      { check: 'text', selector: '#quick', text: '#1', label: 'content that only waited for microtasks is there' },
      { check: 'count', selector: '#quick-fallback', count: 0, label: 'without its fallback' },
      { do: 'wait', ms: 299 },
      { check: 'count', selector: '#reviews', count: 0, label: 'still not at 399 ms' },
      { do: 'wait', ms: 1 },
      { check: 'count', selector: '#reviews li', count: 2, label: '3. the reviews at 400 ms' },
      { check: 'count', selector: '#reviews-fallback', count: 0, label: 'their fallback gone' },
    ];
    await thrice(modules, steps, setup);
  }, 90_000);

  inBrowser('the build report: ○ static, ● SSG and ƒ dynamic, each with the reason the model decided it (segment configs, cookies(), searchParams, fetch no-store, generateStaticParams)', async () => {
    const plain = (title: string, extra = '') => `${extra}\nexport default function P() {\n  return <h1>${title}</h1>;\n}`;
    const modules = {
      'app/layout.tsx': root(), ...books,
      'app/page.tsx': plain('首頁'),
      'app/books/[id]/page.tsx': "export function generateStaticParams() {\n  return [{ id: '1' }, { id: '2' }];\n}\nexport default async function B({ params }: { params: Promise<{ id: string }> }) {\n  return <h1>{(await params).id}</h1>;\n}",
      'app/account/page.tsx': "import { cookies } from 'next/headers';\n\nexport default async function Account() {\n  const theme = (await cookies()).get('theme')?.value ?? 'light';\n  return <h1>主題：{theme}</h1>;\n}",
      'app/search/page.tsx': "export default async function Search({ searchParams }: PageProps<'/search'>) {\n  const { q } = await searchParams;\n  return <h1>搜尋：{q}</h1>;\n}",
      'app/live/page.tsx': "export default async function Live() {\n  const res = await fetch('https://library.example/api/books', { cache: 'no-store' });\n  return <h1>{(await res.json()).length} 本</h1>;\n}",
      'app/admin/layout.tsx': "export const dynamic = 'force-dynamic';\nexport default function L({ children }: { children: React.ReactNode }) {\n  return <div>{children}</div>;\n}",
      'app/admin/page.tsx': plain('管理'),
      'app/reviews/[id]/page.tsx': plain('書評'),
      'app/cached/page.tsx': "export const revalidate = 0;\n" + plain('不快取'),
      'app/theme/page.tsx': "import { cookies } from 'next/headers';\n\nexport const dynamic = 'force-static';\n\nexport default async function Theme() {\n  const theme = (await cookies()).get('theme')?.value ?? 'light';\n  return <h1>主題：{theme}</h1>;\n}",
    };
    const steps: WebStep[] = [
      { check: 'route', path: '/', kind: 'static', label: '○ /' },
      { check: 'route', path: '/books/[id]', kind: 'ssg', params: ['/books/1', '/books/2'], label: '● /books/[id]' },
      { check: 'route', path: '/account', kind: 'dynamic', label: 'ƒ /account (cookies)' },
      { check: 'route', path: '/search', kind: 'dynamic', label: 'ƒ /search (searchParams)' },
      { check: 'route', path: '/live', kind: 'dynamic', label: 'ƒ /live (no-store)' },
      { check: 'route', path: '/admin', kind: 'dynamic', label: 'ƒ /admin (force-dynamic in its layout)' },
      { check: 'route', path: '/reviews/[id]', kind: 'dynamic', label: 'ƒ /reviews/[id] (no generateStaticParams)' },
      { check: 'route', path: '/cached', kind: 'dynamic', label: 'ƒ /cached (revalidate = 0)' },
      { do: 'navigate', path: '/account' },
      { check: 'text', selector: 'h1', text: '主題：dark', label: 'at request time cookies() reads the cookies the browser sends' },
      { do: 'navigate', path: '/search?q=貓' },
      { check: 'text', selector: 'h1', text: '搜尋：貓', label: 'and searchParams the query' },
      { check: 'route', path: '/theme', kind: 'static', label: "○ /theme: dynamic = 'force-static'" },
      { do: 'navigate', path: '/theme' },
      { check: 'text', selector: 'h1', text: '主題：light', label: 'force-static: cookies() gave empty values at build time' },
      { check: 'route', path: '/', kind: 'dynamic', label: 'a wrong kind fails' },
    ];
    const r = await run(modules, steps, { ...api, cookies: { theme: 'dark' } });
    expect(shown(steps, r).map(x => x[1])).toEqual([true, true, true, true, true, true, true, true, true, true, true, true, false]);
    expect(shown(steps, r).at(-1)![2]).toBe("模型把 / 判斷為 ○ Static（沒有讀取 cookies()、headers()、searchParams，fetch 也沒有 { cache: 'no-store' }：在建置時產生）。");
    expect(Object.fromEntries(r.next!.routes.map(x => [x.pattern, x.reasons.join('；')]))).toEqual({
      '/': "沒有讀取 cookies()、headers()、searchParams，fetch 也沒有 { cache: 'no-store' }：在建置時產生",
      '/account': '讀取了 cookies()',
      '/admin': "app/admin/layout.tsx 匯出 dynamic = 'force-dynamic'",
      '/books/[id]': 'generateStaticParams 列出 2 組參數，在建置時產生；其他參數在請求時產生（dynamicParams = true）',
      '/cached': 'app/cached/page.tsx 匯出 revalidate = 0',
      '/live': "fetch(\"https://library.example/api/books\", { cache: 'no-store' })",
      '/reviews/[id]': '動態區段 [id] 沒有 generateStaticParams：每次請求時才產生',
      '/search': '讀取了 searchParams',
      '/theme': "匯出 dynamic = 'force-static'：在建置時產生",
    });
    expect(r.console).toEqual([]);
  }, 90_000);

  inBrowser('what is sent to the browser: moving \'use client\' from the page down to the one interactive leaf shrinks the client module list', async () => {
    const like = "import { useState } from 'react';\n\nexport default function LikeButton() {\n  const [liked, setLiked] = useState(false);\n  return <button onClick={() => setLiked(!liked)}>{liked ? '已收藏' : '收藏'}</button>;\n}";
    const list = "import { format } from '@/lib/format';\nimport LikeButton from './LikeButton';\n\nexport default function BookList({ titles }: { titles: string[] }) {\n  return <ul>{titles.map(t => <li key={t}>{format(t)} <LikeButton /></li>)}</ul>;\n}";
    const format = "export function format(title: string): string {\n  return '《' + title + '》';\n}";
    const page = (client: boolean) => `${client ? "'use client';\n" : ''}import BookList from '@/components/BookList';\n\nexport default function Home() {\n  return <main><h1>書目</h1><BookList titles={['小王子', '牧羊少年']} /></main>;\n}`;
    const app = (atPage: boolean) => ({ 'app/layout.tsx': root(), 'app/page.tsx': page(atPage), 'components/BookList.tsx': list, 'lib/format.ts': format,
      'components/LikeButton.tsx': atPage ? like : "'use client';\n" + like });
    const behaves: WebStep[] = [{ check: 'count', selector: 'li', count: 2, label: 'the list' }, { check: 'text', selector: 'li', text: '《小王子》 收藏', label: 'formatted' },
      { do: 'click', selector: 'li button' }, { check: 'text', selector: 'li button', text: '已收藏', label: 'interactive' }];
    const before: WebStep[] = [...behaves, { check: 'client', module: 'app/page.tsx', shipped: true, label: 'the page is shipped' }, { check: 'client', module: 'components/BookList.tsx', shipped: true, label: 'and everything it imports' }, { check: 'client', module: 'lib/format.ts', shipped: true, label: 'even the formatting' }];
    const after: WebStep[] = [...behaves, { check: 'client', module: 'components/LikeButton.tsx', shipped: true, label: 'only the leaf' }, { check: 'client', module: 'components/BookList.tsx', shipped: false, label: 'the list stays on the server' }, { check: 'client', module: 'app/page.tsx', shipped: false, label: 'the page too' }];
    let big = 0, small = 0;
    await thrice(app(true), before, undefined, r => { expect(r.next!.shipped.map(s => s.name)).toEqual(['app/page.tsx', 'components/BookList.tsx', 'lib/format.ts', 'components/LikeButton.tsx']); big = r.next!.shipped.reduce((a, s) => a + s.bytes, 0); });
    await thrice(app(false), after, undefined, r => { expect(r.next!.shipped.map(s => s.name)).toEqual(['components/LikeButton.tsx']); small = r.next!.shipped.reduce((a, s) => a + s.bytes, 0); });
    expect(small).toBeLessThan(big / 2);
    // The failure says what is shipped.
    const wrong = await run(app(true), [{ check: 'client', module: 'components/BookList.tsx', shipped: false, label: 'x' }]);
    expect(judge([{ check: 'client', module: 'components/BookList.tsx', shipped: false, label: 'x' }], wrong.results)[0].message).toBe("components/BookList.tsx 會送到瀏覽器（它在 'use client' 的模組圖裡）；送到瀏覽器的模組：app/page.tsx、components/BookList.tsx、lib/format.ts、components/LikeButton.tsx。");
  }, 90_000);

  inBrowser('router.push, router.back, usePathname and useParams in Client Components; a Next exercise is checked like any other', async () => {
    const modules = {
      'app/layout.tsx': root('<Where />').replace("import type { Metadata } from 'next';", "import type { Metadata } from 'next';\nimport Where from '@/components/Where';"),
      'app/page.tsx': "import Go from '@/components/Go';\nexport default function Home() {\n  return <><h1>首頁</h1><Go /></>;\n}",
      'app/books/[id]/page.tsx': "import Go from '@/components/Go';\nexport default async function B({ params }: { params: Promise<{ id: string }> }) {\n  return <><h1>書 {(await params).id}</h1><Go /></>;\n}",
      'components/Where.tsx': "'use client';\nimport { usePathname, useParams } from 'next/navigation';\nexport default function Where() {\n  const params = useParams<{ id?: string }>();\n  return <p id=\"where\">{usePathname()}{params.id ? '（' + params.id + '）' : ''}</p>;\n}",
      'components/Go.tsx': "'use client';\nimport { useRouter } from 'next/navigation';\nexport default function Go() {\n  const router = useRouter();\n  return <><button id=\"go\" onClick={() => router.push('/books/5')}>去 5</button><button id=\"back\" onClick={() => router.back()}>上一頁</button></>;\n}",
    };
    const steps: WebStep[] = [
      { check: 'text', selector: '#where', text: '/', label: 'usePathname on /' },
      { do: 'click', selector: '#go' },
      { check: 'text', selector: 'h1', text: '書 5', label: 'router.push' },
      { check: 'text', selector: '#where', text: '/books/5（5）', label: 'usePathname and useParams follow the route' },
      { do: 'click', selector: '#back' },
      { check: 'text', selector: 'h1', text: '首頁', label: 'router.back' },
    ];
    await thrice(modules, steps);
    const exercise: WebExercise = {
      id: 'leaf', title: '把 use client 移到葉子', statement: 's', hints: ['h'], explanation: 'e',
      fixed: { html: '', modules: { 'app/layout.tsx': root(), 'components/LikeButton.tsx': "'use client';\nimport { useState } from 'react';\nexport default function LikeButton() {\n  const [n, setN] = useState(0);\n  return <button onClick={() => setN(n + 1)}>{n}</button>;\n}" } },
      starter: { modules: { 'app/page.tsx': "'use client';\nimport LikeButton from '@/components/LikeButton';\nexport default function Home() {\n  return <main><h1>首頁</h1><LikeButton /></main>;\n}" } },
      solution: { modules: { 'app/page.tsx': "import LikeButton from '@/components/LikeButton';\nexport default function Home() {\n  return <main><h1>首頁</h1><LikeButton /></main>;\n}" } },
      steps: [{ check: 'text', selector: 'h1', text: '首頁', label: '首頁' }, { do: 'click', selector: 'button' }, { check: 'text', selector: 'button', text: '1', label: '按鈕會動' },
        { check: 'client', module: 'app/page.tsx', shipped: false, label: '頁面留在伺服器' }, { check: 'client', module: 'components/LikeButton.tsx', shipped: true, label: '只有按鈕送到瀏覽器' }, { check: 'model-error', match: 'absent', label: '模型沒有回報錯誤' }],
      mistakes: [{ files: { modules: { 'app/page.tsx': "import { useState } from 'react';\nexport default function Home() {\n  const [n, setN] = useState(0);\n  return <main><h1>首頁</h1><button onClick={() => setN(n + 1)}>{n}</button></main>;\n}" } }, why: '在 Server Component 用 useState' }],
    };
    expect(webContentProblems({ examples: [], exercises: [exercise] })).toEqual([]);
    const solved = await checkWebExercise(exercise, exercise.solution, browser!.run);
    expect(solved.results.map(x => [x.label, x.ok, x.message])).toEqual(exercise.steps.filter(s => 'check' in s).map(x => [(x as { label: string }).label, true, '']));
    expect((await checkWebExercise(exercise, exercise.starter, browser!.run)).results.filter(x => !x.ok).map(x => x.label)).toEqual(['頁面留在伺服器']);
    // The mistake does not build (useState in a Server Component): nothing renders, and the button is not even used.
    expect((await checkWebExercise(exercise, exercise.mistakes[0].files, browser!.run)).results.filter(x => !x.ok).map(x => x.label)).toEqual(['首頁', '按鈕會動', '只有按鈕送到瀏覽器', '模型沒有回報錯誤']);
  }, 90_000);

  inBrowser('an async Client Component is React\'s error (W14b): the model\'s rule async-client, with React\'s words, whether it crosses from a Server Component or a client module renders it', async () => {
    const asyncClient = "'use client';\nexport default async function Price() {\n  const res = await fetch('https://library.example/api/books');\n  return <p id=\"price\">{(await res.json()).length}</p>;\n}";
    const message = (name: string) => `${name} is an async Client Component. Only Server Components can be async at the moment. This error is often caused by accidentally adding \`'use client'\` to a module that was originally written for the server.`;
    const crossing = { 'app/layout.tsx': root(), ...books, 'components/Price.tsx': asyncClient, 'app/page.tsx': "import Price from '@/components/Price';\nexport default function Home() {\n  return <main><h1>書</h1><Price /></main>;\n}" };
    const steps: WebStep[] = [{ check: 'model-error', rule: 'async-client', file: 'components/Price.tsx', label: 'async-client' }, { check: 'count', selector: 'main', count: 0, label: 'the route does not render' }, { check: 'route', path: '/', status: 500, label: '500' }];
    for (let i = 0; i < 3; i++) {
      const r = await run(crossing, steps, api);
      allPass(steps, r);
      expect(r.next!.errors).toEqual([{ rule: 'async-client', file: 'components/Price.tsx', message: message('Price') }]);
      expect(r.console.map(l => l.text)).toEqual([`Uncaught Error: ${message('Price')}（components/Price.tsx）`]);
    }
    // Made by a client module's JSX: the error is the model's, the async part renders nothing, the rest renders.
    const inClient = { 'app/layout.tsx': root(), ...books,
      'components/Shelf.tsx': "'use client';\nimport { useState } from 'react';\n\nasync function Count() {\n  return <b>3</b>;\n}\n\nexport default function Shelf() {\n  const [n, setN] = useState(0);\n  return <section><button onClick={() => setN(n + 1)}>{n}</button><Count /></section>;\n}",
      'app/page.tsx': "import Shelf from '@/components/Shelf';\nexport default function Home() {\n  return <main><h1>書</h1><Shelf /></main>;\n}" };
    const steps2: WebStep[] = [{ check: 'model-error', rule: 'async-client', file: 'components/Shelf.tsx', label: 'async-client in the client module' }, { check: 'count', selector: 'b', count: 0, label: 'the async component renders nothing' },
      { do: 'click', selector: 'button' }, { check: 'text', selector: 'button', text: '1', label: 'the rest works' }, { check: 'types', clean: true, label: 'the compiler cannot know (no type error)' }];
    for (let i = 0; i < 3; i++) {
      const r = await run(inClient, steps2, api);
      allPass(steps2, r);
      expect(r.next!.errors).toEqual([{ rule: 'async-client', file: 'components/Shelf.tsx', message: message('Count') }]);
    }
  }, 90_000);

  inBrowser('a plain <a> to a path of the app is a full page load (W14b): every layout starts over, the scroll goes to the top, the address bar follows; Link keeps the layouts; other links stay recorded only', async () => {
    const modules = {
      'app/layout.tsx': root('<input id="note" aria-label="筆記" /><Search /><a href="/about" id="plain-about">關於（a）</a><a href="/books" id="blank" target="_blank">新分頁</a><a href="https://example.org/x" id="away">外站</a><Guarded />')
        .replace("import type { Metadata } from 'next';", "import type { Metadata } from 'next';\nimport Search from '@/components/Search';\nimport Guarded from '@/components/Guarded';"),
      'app/page.tsx': 'export default function Home() {\n  return <><h1 id="top">首頁</h1><div style={{ height: 2000 }} /><a href="/books" id="bottom">書目（a）</a></>;\n}',
      'app/about/page.tsx': 'export default function About() {\n  return <h1>關於我們</h1>;\n}',
      'app/books/page.tsx': 'export default function Books() {\n  return <h1 id="top">全部的書</h1>;\n}',
      'components/Search.tsx': "'use client';\nimport { useState } from 'react';\n\nexport default function Search() {\n  const [q, setQ] = useState('');\n  return <input id=\"search\" aria-label=\"搜尋\" value={q} onChange={e => setQ(e.target.value)} />;\n}",
      'components/Guarded.tsx': "'use client';\nexport default function Guarded() {\n  return <a href=\"/books\" id=\"guarded\" onClick={e => e.preventDefault()}>不前往</a>;\n}",
    };
    const steps: WebStep[] = [
      { do: 'input', selector: '#note', value: '要買' }, { do: 'input', selector: '#search', value: '王子' },
      { do: 'click', selector: '#about' },
      { check: 'text', selector: 'h1', text: '關於我們', label: 'Link: /about' },
      { check: 'value', selector: '#note', value: '要買', label: 'Link keeps the root layout\'s input' },
      { check: 'value', selector: '#search', value: '王子', label: 'and its client component\'s state' },
      { do: 'click', selector: '#plain-about' },
      { check: 'value', selector: '#note', value: '', label: '<a>: the same URL loaded again, the input is empty' },
      { check: 'value', selector: '#search', value: '', label: 'and the client component starts over' },
      { do: 'click', selector: '#home' },
      { do: 'scroll', selector: ':page', top: 1500 },
      { check: 'box', selector: '#top', measure: 'top', value: -1000, op: 'max', from: ':viewport', label: 'scrolled down (the heading is far above the viewport)' },
      { do: 'click', selector: '#bottom' },
      { check: 'text', selector: 'h1', text: '全部的書', label: '<a> to /books: a full page load of it' },
      { check: 'box', selector: '#top', measure: 'top', value: 0, op: 'min', from: ':viewport', label: 'at the top of the page again (the heading is in the viewport)' },
      { check: 'navigated', href: '/books', label: 'the link is recorded as before' },
      { do: 'input', selector: '#note', value: '再一次' },
      { do: 'click', selector: '#blank' }, { do: 'click', selector: '#away' }, { do: 'click', selector: '#guarded' },
      { check: 'value', selector: '#note', value: '再一次', label: 'target, another site, and a link the page prevents: recorded only' },
      { check: 'navigated', href: '/books', label: 'the last one recorded' },
      { check: 'route', path: '/books', status: 200, label: '200' },
    ];
    await thrice(modules, steps, undefined, r => {
      expect(r.next!.visits.map(v => v.url)).toEqual(['/', '/about', '/about', '/', '/books']);
      expect(r.next!.url).toBe('/books');
      expect(r.navigations.map(n => n.href)).toEqual(['/about', '/about', '/', '/books', '/books', 'https://example.org/x', '/books']);
    });
  }, 90_000);

  inBrowser('a route with responses answers the build\'s call too (W14b): a static page has the first answer, a request at run time the next', async () => {
    const modules = { 'app/layout.tsx': root(), 'app/page.tsx': "export default async function Home() {\n  const res = await fetch('https://library.example/api/news');\n  return <h1>{await res.text()}</h1>;\n}",
      'app/live/page.tsx': "export const dynamic = 'force-dynamic';\nexport default async function Live() {\n  const res = await fetch('https://library.example/api/news');\n  return <h1>{await res.text()}</h1>;\n}" };
    const steps: WebStep[] = [{ check: 'text', selector: 'h1', text: '建置時', label: 'built with the first answer' }, { do: 'navigate', path: '/live' }, { do: 'wait', ms: 100 }, { check: 'text', selector: 'h1', text: '請求時', label: 'the request got the second' },
      { do: 'navigate', path: '/' }, { check: 'text', selector: 'h1', text: '建置時', label: 'the static page is as it was built' }];
    await thrice(modules, steps, { api: [{ path: '/api/news', responses: [{ body: '建置時' }, { body: '請求時' }] }] }, r => expect(r.requests.map(q => [q.path, q.side])).toEqual([['/api/news', 'server']]));
  }, 90_000);

  inBrowser('in a live preview (real timers): the page streams in real time, the report goes with each update, and the address bar\'s reload starts the app over at another URL', async () => {
    const modules = {
      'app/layout.tsx': root('<input id="note" aria-label="筆記" />'), ...books,
      'app/page.tsx': 'export default function Home() {\n  return <h1>首頁</h1>;\n}',
      'app/books/[id]/page.tsx': "import { getBook } from '@/lib/books';\nexport default async function B({ params }: { params: Promise<{ id: string }> }) {\n  const book = await getBook((await params).id);\n  return <h1>{book?.title}</h1>;\n}",
    };
    const prepared = await moduleSupport({ compile: checkModulesInNode, runtime: async () => reactRuntime() }).prepare(modules, [], api);
    const nonce = 'live' + Date.now();
    const srcdoc = webDocument({ html: '', modules }, nonce, true, api, prepared.build);
    const result = await browser!.evaluate<{ first: string; after: string; url: string; visits: [string, number][] }>(`new Promise((resolve, reject) => {
      const frame = document.createElement('iframe');
      frame.setAttribute('sandbox', ${JSON.stringify(WEB_SANDBOX)});
      frame.style.cssText = 'width:600px;height:400px';
      let step = 0, first = '';
      const h1 = d => (d.tree.find(r => r.t === 'h1') || {}).x || '';
      window.addEventListener('message', e => {
        const d = e.data;
        if (e.source !== frame.contentWindow || !d || d.li !== ${JSON.stringify(nonce)}) return;
        if (step === 0 && d.kind === 'ready') { first = h1(d); step = 1; frame.contentWindow.postMessage({ li: ${JSON.stringify(nonce)}, kind: 'next-load', url: '/books/1' }, '*'); return; }
        if (step === 1 && d.next && d.next.url === '/books/1' && h1(d) === '小王子') { step = 2; resolve({ first, after: h1(d), url: d.next.url, visits: d.next.visits.map(v => [v.url, v.status]) }); }
      });
      setTimeout(() => reject(new Error('no update')), 5000);
      frame.srcdoc = ${JSON.stringify(srcdoc)};
      document.body.appendChild(frame);
    })`);
    expect(result).toEqual({ first: '首頁', after: '小王子', url: '/books/1', visits: [['/', 200], ['/books/1', 200]] });
  }, 30_000);
});


describe('design checks (UI-0: W15, W16)', () => {
  // The frame measures (design-frame.ts) and the parent judges (design.ts): each check passes on a page that meets it and
  // fails with its words on one that does not. Expected numbers are worked out by hand (tests/webcode-design.test.ts has
  // the arithmetic); the browser computes the styles and lays the page out. Every new check states its category (A a
  // standard, B this lesson's constraint, C guidance) and its words begin with it.
  const shown = async (files: WebFiles, steps: WebStep[], viewport = WEB_VIEWPORT) =>
    judge(steps, (await browser!.run({ files, steps, viewport })).results).map(c => [c.label, c.ok, c.message] as const);
  const passes = (steps: WebStep[]) => steps.filter(s => 'check' in s).map(s => [(s as { label: string }).label, true, ''] as const);
  /** A layout case runs three times (its measures may not depend on the machine's timing); each run gives the same results. */
  const thrice = async (files: WebFiles, steps: WebStep[]) => {
    const first = await shown(files, steps);
    for (let i = 0; i < 2; i++) expect(await shown(files, steps)).toEqual(first);
    return first;
  };
  const NOTE_B = '這是本課設定的設計限制，不是業界一律的標準。', NOTE_C = '這是設計指引，用來提醒常見的做法，不代表唯一正確的設計。', UNDETERMINED = '無法判定時不算通過。';
  const GIF = 'data:image/gif;base64,R0lGODlhAQABAAAAACw=';

  inBrowser('W15 every: each drawn match passes (hidden ones do not count), the first that does not is named; style includes reads a font stack', async () => {
    const html = '<nav class="toolbar"><button class="tool" aria-label="粗體"><svg class="icon" width="24" height="24"></svg></button><button class="tool" aria-label="斜體"><svg class="icon" width="24" height="24"></svg></button>'
      + '<button class="tool"><svg class="icon small" width="20" height="20"></svg></button></nav>\n<table><tr><td class="num">12</td><td class="num">3</td></tr></table>\n'
      + `<img alt="標誌" src="${GIF}"><img alt="" src="${GIF}"><p class="hidden"><img src="${GIF}"></p>`;
    const css = 'body { font-family: "Noto Sans TC", sans-serif; } .tool { width: 44px; height: 44px; padding: 0; border: 0; } td.num { text-align: right; } .hidden { display: none; }';
    const steps: WebStep[] = [
      { check: 'box', selector: '.toolbar svg', measure: 'width', value: 24, every: true, label: 'icons 24 wide' },
      { check: 'box', selector: '.toolbar svg', measure: 'width', value: 24, label: 'the first icon only (as before)' },
      { check: 'box', selector: '.tool', measure: 'height', value: 44, op: 'min', every: true, label: 'touch targets' },
      { check: 'attr', selector: '.tool', name: 'aria-label', every: true, label: 'every tool named' },
      { check: 'role', selector: '.tool', role: 'button', every: true, label: 'buttons' },
      { check: 'attr', selector: 'img', name: 'alt', every: true, label: 'drawn images have alt' },
      { check: 'style', selector: 'td.num', property: 'text-align', value: 'right', every: true, label: 'numbers right' },
      { check: 'text', selector: 'td', text: '1', match: 'includes', every: true, label: 'every cell has a 1' },
      { check: 'name', selector: 'img', text: '標誌', every: true, label: 'every image named 標誌' },
      { check: 'style', selector: 'body', property: 'font-family', value: 'sans-serif', match: 'includes', label: 'a generic family last' },
      { check: 'style', selector: 'body', property: 'font-family', value: ['monospace', 'cursive'], match: 'includes', label: 'monospace' },
      { check: 'style', selector: '.tool', property: 'font-family', value: 'sans-serif', match: 'includes', every: true, label: 'buttons do not inherit fonts' },
      { check: 'attr', selector: '.hidden img', name: 'alt', every: true, label: 'nothing drawn' },
      { check: 'text', selector: '.nope', text: 'x', every: true, label: 'no match' },
      { check: 'count', selector: 'img', count: 3, label: 'a plain check in the same run' },
    ];
    expect(await shown({ html, css }, steps)).toEqual([
      // The harness describes an element by its tag, id and class attribute string; an svg's className is not a string, so it is <svg>.
      ['icons 24 wide', false, '3 個 `.toolbar svg` 裡有 1 個沒有通過，第一個是第 3 個：<svg> 的寬度目前是 20px。'],
      ['the first icon only (as before)', true, ''],
      ['touch targets', true, ''],
      ['every tool named', false, '3 個 `.tool` 裡有 1 個沒有通過，第一個是第 3 個：<button.tool> 沒有 aria-label 屬性。'],
      ['buttons', true, ''],
      ['drawn images have alt', true, ''],
      ['numbers right', true, ''],
      ['every cell has a 1', false, '2 個 `td` 裡有 1 個沒有通過，第一個是第 2 個：<td.num> 目前的文字是「3」。'],
      ['every image named 標誌', false, '2 個 `img` 裡有 1 個沒有通過，第一個是第 2 個：<img> 沒有無障礙名稱（螢幕閱讀器唸不出它是什麼）。'],
      ['a generic family last', true, ''],
      ['monospace', false, '`body` 的 font-family 計算後是 "noto sans tc", sans-serif。'],
      // A button does not inherit the page's font: Chromium gives it the system's.
      ['buttons do not inherit fonts', false, expect.stringMatching(/^3 個 `\.tool` 裡有 3 個沒有通過，第一個是第 1 個：<button\.tool> 的 font-family 計算後是 /)],
      ['nothing drawn', false, '`.hidden img` 符合的 1 個元素都沒有畫出來（例如 display: none）：沒有可以量測的。'],
      ['no match', false, '頁面上找不到 `.nope`。'],
      ['a plain check in the same run', true, ''],
    ]);
  });

  inBrowser('W15 contrast (A): AA and AAA, normal and large text, the alpha chain, color(srgb), non-text parts, pseudo-elements, every; what cannot be determined fails', async () => {
    const html = '<main><p class="hint">提示</p><p class="ok">內文</p><h2 class="big">大標</h2><p class="bold">粗體</p>'
      + '<section class="dark"><div class="card"><p class="on-card">卡片文字</p></div></section><p class="mix">混色</p>'
      + '<section class="hero"><h1>標題</h1></section><div class="faded"><p class="in-faded">淡</p></div><p class="ok-l">oklch</p>'
      + '<div class="pad"><input class="field" placeholder="電子郵件"></div><div class="pad"><button class="btn">送出</button></div><p class="star">星號</p></main>';
    const css = 'body { margin: 0; font-size: 16px; } .hint { color: #9e9e9e; } .ok { color: #595959; }'
      + ' .big { font-size: 24px; font-weight: 400; color: #949494; } .bold { font-size: 19px; font-weight: 700; color: #949494; }'
      + ' .dark { background: #1e3a5f; padding: 8px; } .card { background: rgba(255, 255, 255, 0.9); } .on-card { color: rgba(0, 0, 0, 0.6); }'
      + ' .mix { color: color-mix(in srgb, #1e88e5 80%, white); } .hero { background: linear-gradient(#000, #333); } .hero h1 { color: #fff; }'
      + ' .faded { opacity: 0.8; } .in-faded { color: #000; } .ok-l { color: oklch(0.4 0.1 250); } .pad { padding: 8px; }'
      + ' .field { border: 1px solid #cccccc; background: #fff; } .field::placeholder { color: #757575; }'
      + ' .btn { background: #1e88e5; color: #fff; border: 0; font-size: 16px; outline: 2px solid #1565c0; outline-offset: 2px; } .star::before { content: "★"; color: #9e9e9e; }';
    const a = (selector: string, label: string, more: object = {}) => ({ check: 'contrast', category: 'A', selector, label, ...more }) as WebStep;
    const steps: WebStep[] = [
      a('.hint', 'hint'), { check: 'contrast', category: 'B', selector: '.hint', min: 2.6, label: 'hint, the lesson\'s 2.6' }, { check: 'contrast', category: 'B', selector: '.hint', min: 3, label: 'hint, the lesson\'s 3' },
      a('.ok', 'ok AAA', { level: 'AAA' }), a('.big', 'large AA'), a('.big', 'large AAA', { level: 'AAA' }), a('.bold', 'bold 19px is large'),
      a('.on-card', 'alpha chain AA'), a('.on-card', 'alpha chain AAA', { level: 'AAA' }), a('.mix', 'color-mix'),
      a('.hero h1', 'gradient'), a('.in-faded', 'opacity'), a('.ok-l', 'oklch'),
      a('.field', 'border', { part: 'border' }), a('.field', 'placeholder', { pseudo: '::placeholder' }),
      a('.btn', 'button text'), a('.btn', 'button surface', { part: 'background' }), a('.btn', 'focus ring', { part: 'outline' }), a('.btn', 'no border', { part: 'border' }),
      a('.star', 'star', { pseudo: '::before' }), a('main p', 'every paragraph', { every: true }), a('p:::x', 'bad selector'),
    ];
    expect(await shown({ html, css }, steps)).toEqual([
      ['hint', false, '【標準】`.hint` 的文字 #9e9e9e 在背景 #ffffff 上是 2.67:1；它是一般文字（16px、字重 400），WCAG AA 需要至少 4.5:1。'],
      ['hint, the lesson\'s 2.6', true, ''],
      ['hint, the lesson\'s 3', false, `【本課規範】\`.hint\` 的文字 #9e9e9e 在背景 #ffffff 上是 2.67:1；本課要求至少 3:1。${NOTE_B}`],
      ['ok AAA', true, ''],
      ['large AA', true, ''],
      ['large AAA', false, '【標準】`.big` 的文字 #949494 在背景 #ffffff 上是 3.03:1；它是大型文字（24px、字重 400），WCAG AAA 需要至少 4.5:1。'],
      ['bold 19px is large', true, ''],
      ['alpha chain AA', true, ''],
      ['alpha chain AAA', false, '【標準】`.on-card` 的文字 #5d5e60（半透明，與後面合成之後）在背景 #e9ebef 上是 5.43:1；它是一般文字（16px、字重 400），WCAG AAA 需要至少 7:1。'],
      ['color-mix', false, '【標準】`.mix` 的文字 #4ba0ea 在背景 #ffffff 上是 2.79:1；它是一般文字（16px、字重 400），WCAG AA 需要至少 4.5:1。'],
      ['gradient', false, `【標準】無法判定 \`.hero h1\` 的對比：它後面的 <section.hero> 有背景圖片或漸層。這個檢查只計算純色背景。${UNDETERMINED}`],
      ['opacity', false, `【標準】無法判定 \`.in-faded\` 的對比：<div.faded> 的 opacity 是 0.8（小於 1），會和後面的東西混合。這個檢查只計算不透明的元素。${UNDETERMINED}`],
      ['oklch', false, `【標準】無法判定 \`.ok-l\` 的對比：\`.ok-l\` 的 color 計算後是 oklch(0.4 0.1 250)：這個檢查只讀 sRGB 的計算值（rgb()、rgba()），請用十六進位、rgb() 或 hsl() 寫顏色。${UNDETERMINED}`],
      ['border', false, '【標準】`.field` 的上邊框 #cccccc 在相鄰的顏色 #ffffff 上是 1.60:1；非文字的元件與圖形（邊框、外框、元件的表面）依 WCAG 1.4.11 需要至少 3:1。'],
      ['placeholder', true, ''],
      ['button text', false, '【標準】`.btn` 的文字 #ffffff 在背景 #1e88e5 上是 3.67:1；它是一般文字（16px、字重 400），WCAG AA 需要至少 4.5:1。'],
      ['button surface', true, ''],
      ['focus ring', true, ''],
      ['no border', false, `【標準】無法判定 \`.btn\` 的對比：\`.btn\` 的上邊框沒有畫出來（border-top-style 是 none、寬度 0px）。${UNDETERMINED}`],
      ['star', false, '【標準】`.star`::before 的文字 #9e9e9e 在背景 #ffffff 上是 2.67:1；它是一般文字（16px、字重 400），WCAG AA 需要至少 4.5:1。'],
      ['every paragraph', false, '【標準】8 個 `main p` 裡有 4 個沒有通過，第一個是第 1 個：<p.hint> 的文字 #9e9e9e 在背景 #ffffff 上是 2.67:1；它是一般文字（16px、字重 400），WCAG AA 需要至少 4.5:1。'],
      ['bad selector', false, '【標準】選擇器 `p:::x` 無法使用。'],
    ]);
  });

  inBrowser('W15 contrast (A): another element overlapping the part cannot be determined; text beside a float or under a touching band can', async () => {
    const html = '<div class="card"><p class="price">NT$ 590</p><span class="badge">特價</span></div><header class="band">標頭</header><p class="tight">緊接著標頭的文字</p>'
      + `<div class="row"><img class="pic" alt="" src="${GIF}"><p class="beside">浮動圖片旁的文字</p></div><div class="wrap"><div class="decor"></div><p class="under">裝飾下的文字</p></div>`;
    const css = 'body { margin: 0; font-size: 16px; } .card { position: relative; background: #fff; } .price { margin: 0; } .badge { position: absolute; left: 0; top: 0; background: #c62828; color: #fff; }'
      + ' .band { background: #eeeeee; height: 40px; } .tight { margin: 0; line-height: 1; } .pic { float: left; width: 40px; height: 40px; background: #1e88e5; } .beside { margin: 0; }'
      + ' .wrap { position: relative; } .decor { position: absolute; inset: 0; background: #ffeb3b; pointer-events: none; } .under { position: relative; margin: 0; }';
    const steps: WebStep[] = [
      { check: 'contrast', category: 'A', selector: '.price', label: 'under a badge' },
      { check: 'contrast', category: 'A', selector: '.price', part: 'background', label: 'its surface under a badge' },
      { check: 'contrast', category: 'A', selector: '.tight', label: 'right under a band' },
      { check: 'contrast', category: 'A', selector: '.beside', label: 'beside a float' },
      { check: 'contrast', category: 'A', selector: '.under', label: 'over a decoration that takes no pointer' },
    ];
    const why = (who: string, text = '的文字') => `【標準】無法判定 \`${who === '.under' ? '.under' : '.price'}\` 的對比：${who === '.under' ? '<div.decor>' : '<span.badge>'} 和它${text}重疊（不是它的祖先），畫在後面或上面的顏色無法只從 DOM 判定。${UNDETERMINED}`;
    for (let i = 0; i < 3; i++) expect(await shown({ html, css }, steps)).toEqual([
      ['under a badge', false, why('.price')], ['its surface under a badge', false, why('.price', '')],
      ['right under a band', true, ''], ['beside a float', true, ''], ['over a decoration that takes no pointer', false, why('.under')]]);
  });

  inBrowser('W15 contrast (A): a dark color scheme needs a background of its own; against compares with another element; a module page measures too', async () => {
    const steps: WebStep[] = [{ check: 'contrast', category: 'A', selector: 'p', label: 'p' }];
    expect(await shown({ html: '<!DOCTYPE html><html style="color-scheme: dark"><body><p style="color: #eeeeee">x</p></body></html>' }, steps)).toEqual([
      ['p', false, `【標準】無法判定 \`p\` 的對比：頁面的 color-scheme 是 dark（深色），卻沒有任何一層不透明的背景色，最後面的顏色由瀏覽器決定。請給 html 或 body 一個背景色。${UNDETERMINED}`]]);
    expect(await shown({ html: '<!DOCTYPE html><html style="color-scheme: dark"><body style="background: #121212"><p style="color: #eeeeee">x</p></body></html>' }, steps)).toEqual(passes(steps));
    // light-dark() resolves for the page's own scheme; the frame prefers light.
    expect(await shown({ html: '<p>x</p>', css: 'p { color: light-dark(#9e9e9e, #ffffff); }' }, steps)).toEqual([
      ['p', false, '【標準】`p` 的文字 #9e9e9e 在背景 #ffffff 上是 2.67:1；它是一般文字（16px、字重 400），WCAG AA 需要至少 4.5:1。']]);
    const toggle = '<div class="panel"><span class="track"><span class="knob"></span></span></div>';
    const knob = (border: string) => `.panel { background: #fff; padding: 8px; } .track { display: inline-block; width: 40px; height: 20px; background: #1e88e5; } .knob { display: block; width: 16px; height: 16px; border: 2px solid ${border}; }`;
    const against: WebStep[] = [{ check: 'contrast', category: 'A', selector: '.knob', part: 'border', against: '.track', label: 'knob' }, { check: 'contrast', category: 'A', selector: '.knob', part: 'border', against: '.gone', label: 'gone' }];
    expect(await shown({ html: toggle, css: knob('#cccccc') }, against)).toEqual([
      ['knob', false, '【標準】`.knob` 的上邊框 #cccccc 在 <span.track> 的背景 #1e88e5 上是 2.29:1；非文字的元件與圖形（邊框、外框、元件的表面）依 WCAG 1.4.11 需要至少 3:1。'],
      ['gone', false, `【標準】無法判定 \`.knob\` 的對比：頁面上找不到要比較的元素。${UNDETERMINED}`]]);
    expect((await shown({ html: toggle, css: knob('#ffffff') }, against))[0]).toEqual(['knob', true, '']);
    // The design part and the module part in one harness.
    const modules: WebFiles = { html: '<p id="x">x</p><script type="module" src="main.ts"></script>', modules: { 'main.ts': "document.querySelector('#x')!.setAttribute('style', 'color: #9e9e9e');" } };
    expect(await shown(modules, [{ check: 'contrast', category: 'A', selector: '#x', label: 'p' }, { check: 'types', clean: true, label: 'types' }])).toEqual([
      ['p', false, '【標準】`#x` 的文字 #9e9e9e 在背景 #ffffff 上是 2.67:1；它是一般文字（16px、字重 400），WCAG AA 需要至少 4.5:1。'], ['types', true, '']]);
  });

  inBrowser('W15 color (B): HSL ranges on computed colors (hex, hsl(), a range across 0°, every match, a pseudo-element); a grey has no hue; other spaces cannot be read', async () => {
    const html = '<button class="btn-primary">送出</button><span class="red">!</span><span class="grey">g</span><span class="t">t</span><span class="hs">h</span>'
      + '<i class="swatch s1"></i><i class="swatch s2"></i><i class="swatch s3"></i><p class="mark">註</p>';
    const css = '.btn-primary { background-color: #1e88e5; } .red { color: hsl(355 80% 50%); } .grey { color: #9e9e9e; } .t { color: oklch(0.6 0.1 200); } .hs { color: hsl(210 50% 40%); }'
      + ' .swatch { display: inline-block; width: 20px; height: 20px; } .s1 { background: hsl(210 80% 90%); } .s2 { background: hsl(210 80% 60%); } .s3 { background: hsl(30 80% 30%); } .mark::before { content: "*"; color: #c62828; }';
    const b = (selector: string, label: string, more: object) => ({ check: 'color', category: 'B', selector, label, ...more }) as WebStep;
    const steps: WebStep[] = [
      b('.btn-primary', 'brand blue', { property: 'background-color', hue: [200, 215], saturation: [70, 90], lightness: [45, 55] }),
      b('.btn-primary', 'darker', { property: 'background-color', lightness: [30, 40] }),
      b('.red', 'across 0°', { hue: [350, 10] }), b('.grey', 'grey', { hue: [0, 360] }), b('.t', 'oklch', { lightness: [0, 100] }),
      b('.hs', 'hsl() through 8 bits', { hue: [210, 210], saturation: [50, 50], lightness: [40, 40] }),
      b('.swatch', 'one hue', { property: 'background-color', hue: [205, 215], every: true }), b('.mark', 'a red mark', { pseudo: '::before', hue: [350, 10], saturation: [60, 80] }),
    ];
    expect(await shown({ html, css }, steps)).toEqual([
      ['brand blue', true, ''],
      ['darker', false, `【本課規範】\`.btn-primary\` 的 background-color 是 #1e88e5（色相 208°、彩度 79%、明度 51%）；明度要在 30%–40% 之間。${NOTE_B}`],
      ['across 0°', true, ''],
      ['grey', false, `【本課規範】\`.grey\` 的 color 是 #9e9e9e（色相 0°、彩度 0%、明度 62%）；它是灰色（彩度 0%），沒有色相；色相要在 0°–360° 之間。${NOTE_B}`],
      ['oklch', false, '【本課規範】無法判定：`.t` 的 color 計算後是 oklch(0.6 0.1 200)：這個檢查只讀 sRGB 的計算值（rgb()、rgba()），請用十六進位、rgb() 或 hsl() 寫顏色。'],
      ['hsl() through 8 bits', true, ''],
      // hsl(30 80% 30%): C = 0.48, X = 0.24, m = 0.06, so (0.54, 0.30, 0.06) × 255 = rgb(138, 77, 15), #8a4d0f; back to HSL 30.2°, 80.4%, 30%.
      ['one hue', false, `【本課規範】3 個 \`.swatch\` 裡有 1 個沒有通過，第一個是第 3 個：<i.swatch.s3> 的 background-color 是 #8a4d0f（色相 30°、彩度 80%、明度 30%）；色相要在 205°–215° 之間。${NOTE_B}`],
      ['a red mark', true, ''],
    ]);
  });

  inBrowser('W16 scale (B) at two widths, three times: lengths on the scale, line height per em, line length per em; what is not a length fails', async () => {
    const html = '<article><h2>標題</h2><p>第一段文字。</p><p class="note">註記。</p><ul><li>一</li></ul></article>';
    const good = 'body { margin: 0; font-size: 16px; } article > * { margin: 0 0 16px; } h2 { font-size: 24px; line-height: 1.25; } p { line-height: 1.6; max-width: 28em; } .note { margin-bottom: 24px; } ul { padding-left: 24px; }'
      + ' @media (max-width: 500px) { article > * { margin-bottom: 12px; } p { line-height: 1.5; } }';
    const bad = 'body { margin: 0; font-size: 16px; } article > * { margin: 0 0 10px; } h2 { font-size: 24px; line-height: 1.25; margin-top: 13px; } p { line-height: normal; } .note { margin-bottom: 24px; } ul { padding-left: 20px; }';
    const checks = (at: number): WebStep[] => [
      { check: 'scale', category: 'B', selector: 'article > *', properties: ['margin-top', 'margin-bottom', 'padding-left'], values: [4, 8, 12, 16, 24, 32, 48], label: `${at}: spacing on the scale` },
      { check: 'scale', category: 'B', selector: 'article > *', properties: ['margin-bottom'], step: 4, label: `${at}: multiples of 4` },
      { check: 'scale', category: 'B', selector: 'p', properties: ['line-height'], per: 'em', min: 1.5, max: 1.8, label: `${at}: line height` },
      { check: 'scale', category: 'B', selector: 'p', properties: [':width'], per: 'em', max: 30, label: `${at}: line length` },
    ];
    const steps: WebStep[] = [...checks(600), { do: 'resize', width: 360 }, ...checks(360)];
    expect(await thrice({ html, css: good }, steps)).toEqual(passes(steps));
    const spacing = `【本課規範】有 5 處不符合（要在尺度上：4、8、12、16、24、32、48）：<h2> 的 margin-top 是 13px、<h2> 的 margin-bottom 是 10px、<p> 的 margin-bottom 是 10px、<ul> 的 margin-bottom 是 10px、<ul> 的 padding-left 是 20px。${NOTE_B}`;
    const fours = `【本課規範】有 3 處不符合（要是 4px 的倍數）：<h2> 的 margin-bottom 是 10px、<p> 的 margin-bottom 是 10px、<ul> 的 margin-bottom 是 10px。${NOTE_B}`;
    const normal = '【本課規範】<p> 的 line-height 計算後是 normal，不是一個長度：請寫出明確的值（例如 24px）。';
    expect(await thrice({ html, css: bad }, steps)).toEqual([
      ['600: spacing on the scale', false, spacing], ['600: multiples of 4', false, fours], ['600: line height', false, normal],
      ['600: line length', false, `【本課規範】有 2 處不符合（要至多是字級的 30 倍）：<p> 的寬度是字級的 37.5 倍（600px／16px）、<p.note> 的寬度是字級的 37.5 倍（600px／16px）。${NOTE_B}`],
      ['360: spacing on the scale', false, spacing], ['360: multiples of 4', false, fours], ['360: line height', false, normal], ['360: line length', true, ''],
    ]);
  });

  inBrowser('W16 scale (B) on an outline width (IXD-4): an outline that is not drawn is on no scale, though Chromium computes its width as medium', async () => {
    const html = '<button id="a">一</button><button id="b">二</button><button id="c">三</button>';
    const css = '#a { outline: none; } #b { outline: 2px solid #1565c0; } #c { outline: 1px solid #1565c0; }';
    const step = (selector: string, label: string): WebStep => ({ check: 'scale', category: 'B', selector, properties: ['outline-width'], min: 2, label });
    const steps: WebStep[] = [step('#a', 'none'), step('#b', 'drawn'), step('#c', 'too thin'),
      { check: 'style', selector: '#a', property: 'outline-width', value: '3px', label: 'the computed width of an outline that is not drawn' }];
    expect(await thrice({ html, css }, steps)).toEqual([
      ['none', false, `【本課規範】<button#a> 的 outline-width 沒有畫出來（outline-style 是 none），要至少 2px。${NOTE_B}`],
      ['drawn', true, ''],
      ['too thin', false, `【本課規範】<button#c> 的 outline-width 是 1px，要至少 2px。${NOTE_B}`],
      ['the computed width of an outline that is not drawn', true, ''],
    ]);
  });

  inBrowser('W16 rank (C) at two widths, three times: size, weight, area, contrast, then left in a row and top in a column', async () => {
    const html = '<article class="card"><h3 class="title">保溫杯</h3><p class="price">NT$ 590</p><p class="desc">雙層真空，保溫十二小時。</p><div class="actions"><a class="cta" href="#">加入購物車</a><a class="more" href="#">看詳情</a></div></article>';
    const base = 'body { margin: 0; font-size: 16px; color: #212121; } .card { padding: 16px; } .title { font-size: 24px; font-weight: 700; margin: 0; } .price { font-size: 20px; font-weight: 700; margin: 8px 0; } .desc { font-size: 14px; color: #616161; margin: 0 0 16px; }'
      + ' .title, .price, .desc { line-height: 1.25; } .actions { display: flex; gap: 12px; } .cta { display: block; width: 200px; height: 48px; background: #1565c0; color: #fff; } .more { display: block; width: 120px; height: 36px; color: #1565c0; }'
      + ' @media (max-width: 500px) { .actions { flex-direction: column; } }';
    const bad = `${base} .price { font-size: 14px; } .desc { color: #212121; } .cta { order: 2; }`;
    const c = (selectors: string[], by: Extract<WebCheck, { check: 'rank' }>['by'], label: string): WebStep => ({ check: 'rank', category: 'C', selectors, by, label });
    const steps: WebStep[] = [
      c(['.title', '.price', '.desc'], 'font-size', 'sizes'), c(['.title', '.desc'], 'font-weight', 'weights'), c(['.cta', '.more'], 'area', 'areas'), c(['.price', '.desc'], 'contrast', 'contrast'),
      c(['.cta', '.more'], 'left', '600: the main action first in the row'), { do: 'resize', width: 360 }, c(['.cta', '.more'], 'top', '360: the main action first in the column'), c(['.title', '.price', '.desc'], 'font-size', '360: sizes'),
    ];
    expect(await thrice({ html, css: base }, steps)).toEqual(passes(steps));
    const sizes = `【設計指引】依字級排，\`.price\` 裡最小的是 14px（<p.price>），沒有大於 \`.desc\` 裡最大的 14px（<p.desc>）：主次不容易分辨。${NOTE_C}`;
    expect(await thrice({ html, css: bad }, steps)).toEqual([
      ['sizes', false, sizes], ['weights', true, ''], ['areas', true, ''],
      ['contrast', false, `【設計指引】依對比排，\`.price\` 裡最小的是 16.10:1（<p.price>），沒有大於 \`.desc\` 裡最大的 16.10:1（<p.desc>）：主次不容易分辨。${NOTE_C}`],
      ['600: the main action first in the row', false, `【設計指引】依左緣的位置排，\`.cta\` 裡最右邊的在 148px（<a.cta>），沒有在 \`.more\` 裡最左邊的 16px（<a.more>）的左邊：主要的內容通常放在閱讀動線的前面。${NOTE_C}`],
      // 360: title 16–46, price 54–71.5, desc 79.5–97, then the column at 113: .more (36 high), a 12px gap, .cta at 161.
      ['360: the main action first in the column', false, `【設計指引】依上緣的位置排，\`.cta\` 裡最下面的在 161px（<a.cta>），沒有在 \`.more\` 裡最上面的 113px（<a.more>）之上：主要的內容通常放在閱讀動線的前面。${NOTE_C}`],
      ['360: sizes', false, sizes],
    ]);
  });

  inBrowser('W16 grouping (C) at two widths, three times: fields grouped by space alone, and a toolbar along x', async () => {
    const html = '<form class="form"><label for="n">姓名</label><input id="n"><label for="e">電子郵件</label><input id="e"><label for="t">電話</label><input id="t"></form>'
      + '<div class="bar"><button>B</button><button>I</button><button>U</button><button>左</button><button>中</button></div>';
    const base = 'body { margin: 0; } .form { padding: 16px; } .form > * { display: block; margin: 0; box-sizing: border-box; } label { line-height: 20px; } input { height: 32px; width: 100%; }'
      + ' .bar { display: flex; padding: 0 16px; } .bar button { width: 32px; height: 32px; padding: 0; border: 0; margin-right: 4px; }';
    // .form > label (0,1,1) outranks .form > * (0,1,0); .form > label:first-child (0,2,1) outranks the media rule.
    const good = `${base} .form > label { margin-top: 24px; } .form > label:first-child { margin-top: 0; } .form > input { margin-top: 4px; } .bar button:nth-child(3) { margin-right: 16px; }`
      + ' @media (max-width: 500px) { .form > label { margin-top: 16px; } }';
    const bad = `${base} .form > label { margin-top: 12px; } .form > label:first-child { margin-top: 0; } .form > input { margin-top: 12px; }`;
    const steps = (at: number): WebStep[] => [
      { check: 'grouping', category: 'C', selector: '.form > *', groups: [2, 2, 2], factor: 2, label: `${at}: three fields` },
      { check: 'grouping', category: 'C', selector: '.bar > button', groups: [3, 2], factor: 2, axis: 'x', label: `${at}: two groups of tools` },
    ];
    const all: WebStep[] = [...steps(600), { do: 'resize', width: 360 }, ...steps(360), { check: 'grouping', category: 'C', selector: '.form > *', groups: [2, 2], factor: 2, label: 'groups that do not add up' }];
    const add = ['groups that do not add up', false, '【設計指引】`.form > *` 目前有 6 個，題目分成 2、2 個（共 4 個）。'] as const;
    expect(await thrice({ html, css: good }, all)).toEqual([...passes(all.slice(0, -1)), add]);
    const fields = `【設計指引】組內最大的間距是 12px（<label> 與 <input#n> 之間），組間最小的是 12px（<input#n> 與 <label> 之間）；這個練習以組間至少要是組內的 2 倍，讓分組看得出來。${NOTE_C}`;
    const tools = `【設計指引】組內最大的水平間距是 4px（<button> 與 <button> 之間），組間最小的是 4px（<button> 與 <button> 之間）；這個練習以組間至少要是組內的 2 倍，讓分組看得出來。${NOTE_C}`;
    expect(await thrice({ html, css: bad }, all)).toEqual([['600: three fields', false, fields], ['600: two groups of tools', false, tools], ['360: three fields', false, fields], ['360: two groups of tools', false, tools], add]);
  });

  inBrowser('W16 align (B) at two widths, three times: to each other, and to the column lines of a 12-column grid at 600 and a 4-column grid at 360', async () => {
    const html = '<main class="grid"><div class="card a">A</div><div class="card b">B</div><div class="card c">C</div></main>';
    const good = 'body { margin: 0; } .grid { display: grid; grid-template-columns: repeat(12, 1fr); column-gap: 24px; padding: 0 16px; } .card { grid-column: span 4; height: 40px; }'
      + ' @media (max-width: 500px) { .grid { grid-template-columns: repeat(4, 1fr); column-gap: 16px; } }';
    const bad = 'body { margin: 0; } .grid { display: flex; gap: 24px; padding: 0 16px; } .card { flex: 0 0 180px; height: 40px; }';
    const b = (label: string, more: object): WebStep => ({ check: 'align', category: 'B', selector: '.card', label, ...more }) as WebStep;
    const steps: WebStep[] = [
      b('600: tops line up', { edge: 'top' }), b('600: on the 12 columns', { edge: 'both', grid: { container: '.grid', columns: 12, gutter: 24 } }),
      { do: 'resize', width: 360 }, b('360: left edges line up', { edge: 'left' }), b('360: on the 4 columns', { edge: 'both', grid: { container: '.grid', columns: 4, gutter: 16 } }),
    ];
    expect(await thrice({ html, css: good }, steps)).toEqual(passes(steps));
    expect(await thrice({ html, css: bad }, steps)).toEqual([
      ['600: tops line up', true, ''],
      // 568px of content: 12 columns of 25.33px with 24px gutters; the first card's right edge at 180 is nearest the end of column 4 (173.33).
      ['600: on the 12 columns', false, `【本課規範】有 5 處沒有落在欄線上，第一處是第 1 個 <div.card.a> 的右緣在 180px，最近的欄線是 173.33px（第 4 欄的終點），差 6.67px（位置從 <main.grid> 的內容框左緣算：12 欄、欄寬 25.33px、欄間距 24px；容許 1px）。${NOTE_B}`],
      ['360: left edges line up', false, `【本課規範】\`.card\` 的左緣沒有對齊：第 1 個 <div.card.a> 在 16px，第 2 個 <div.card.b> 在 220px（差 204px）、第 3 個 <div.card.c> 在 424px（差 408px）（容許 1px）。${NOTE_B}`],
      // 328px of content: 4 columns of 70px with 16px gutters; ends at 70, 156, 242, 328.
      ['360: on the 4 columns', false, `【本課規範】有 5 處沒有落在欄線上，第一處是第 1 個 <div.card.a> 的右緣在 180px，最近的欄線是 156px（第 2 欄的終點），差 24px（位置從 <main.grid> 的內容框左緣算：4 欄、欄寬 70px、欄間距 16px；容許 1px）。${NOTE_B}`],
    ]);
  });

  inBrowser('W16 same (B) and distinct (A, B): one action looks the same; states differ, and not only by color', async () => {
    const html = '<a class="btn-primary" href="#">報名</a><button class="btn-primary">送出</button><button class="btn-primary alt">確定</button>'
      + '<input class="f-default"><input class="f-error"><input class="f-disabled" disabled><p class="a1">一</p><p class="a2">一</p>';
    const good = '.btn-primary { display: inline-block; background-color: #1e88e5; border-radius: 4px; color: #fff; border: 0; padding: 8px 16px; font: 16px sans-serif; }'
      + ' .f-default { border: 1px solid #757575; } .f-error { border: 2px solid #c62828; } .f-disabled { border: 1px dashed #9e9e9e; }';
    const bad = `${good} .alt { background-color: #1976d2; } .f-error { border: 1px solid #c62828; }`;
    const steps: WebStep[] = [
      { check: 'same', category: 'B', selector: '.btn-primary', properties: ['background-color', 'border-radius', 'color'], label: 'one look for one action' },
      { check: 'distinct', category: 'A', selectors: ['.f-default', '.f-error', '.f-disabled'], nonColor: true, label: 'states not only by color' },
      { check: 'distinct', category: 'B', selectors: ['.a1', '.a2'], label: 'two that look alike' },
    ];
    const alike = ['two that look alike', false, `【本課規範】<p.a1> 與 <p.a2> 在比較的屬性上完全相同：要看得出差別。${NOTE_B}`] as const;
    expect(await shown({ html, css: good }, steps)).toEqual([...passes(steps.slice(0, 2)), alike]);
    expect(await shown({ html, css: bad }, steps)).toEqual([
      ['one look for one action', false, `【本課規範】\`.btn-primary\` 的 background-color 不一致：第 1 個 <a.btn-primary> 是 #1e88e5，第 3 個 <button.btn-primary.alt> 是 #1976d2。${NOTE_B}`],
      ['states not only by color', false, '【標準】<input.f-default> 與 <input.f-error> 只有顏色不同（border-top-color、border-right-color、border-bottom-color、border-left-color）：要加上圖示、文字或線型這類不靠顏色的差別（WCAG 1.4.1：資訊不能只靠顏色傳達）。'],
      alike,
    ]);
  });
});

describe('a design control panel (UI-0: W18)', () => {
  // The panel's CSS is made from its state (controls.ts) and checked like any web-code exercise: the W15 and W16 checks
  // measure the page the generated style.css lays out, and each typical mistake fails the check it names.
  inBrowser('the fixture lessons, one per mode: examples hold, solutions pass, starters fail, each mistake fails the check it names, every control target matches', async () => {
    for (const [mode, content] of Object.entries(designLessons())) expect(await webBehaviourProblems(content, browser!.run), mode).toEqual([]);
  }, 60_000);
  inBrowser('W18c (D1): an advanced exercise on the page\'s markup: the solution\'s fragment passes with the fixed styles and script, the starter and each mistake fail the check it names', async () => {
    expect(await webBehaviourProblems(htmlFragmentLesson(), browser!.run)).toEqual([]);
    const x = htmlFragmentExercise();
    const start = await checkWebExercise(x, x.starter, browser!.run);
    expect(start.results.map(r => r.ok)).toEqual([false, false, true]);
    const solved = await checkWebExercise(x, x.solution, browser!.run);
    expect(solved.results.map(r => r.ok)).toEqual([true, true, true]);
  }, 60_000);
  inBrowser('the W15 and W16 checks see the generated CSS: contrast of the colors, ranks of the sizes and weights, the scale, line height and grouping of the spacing, a token', async () => {
    const hierarchy = hierarchyExercise();
    const start = await checkWebExercise(hierarchy, hierarchy.starter, browser!.run);
    expect(start.results.map(r => r.ok)).toEqual([false, false, false, false]);
    expect(start.results[0].message).toMatch(/^【設計指引】.*16px/);
    expect(start.results[2].message).toMatch(/^【標準】.*#9e9e9e.*#ffffff.*2\.67:1/);
    expect(start.results[3].message).toMatch(/^【標準】.*#ffffff.*#9ec5ff/);
    expect((await checkWebExercise(hierarchy, hierarchy.solution, browser!.run)).ok).toBe(true);
    expect((await checkWebExercise(hierarchy, hierarchy.mistakes[2].files, browser!.run)).results.map(r => [r.label, r.ok, /#5c9dff/.test(r.message)])).toEqual([
      ['標題、價格、說明依字級分出主次', true, false], ['標題的字重比價格重', true, false], ['說明文字達到 AA', true, false], ['按鈕文字達到 AA', false, true]]);
    const spacing = spacingExercise();
    const crowded = await checkWebExercise(spacing, spacing.mistakes[0].files, browser!.run);
    expect(crowded.results.map(r => r.ok)).toEqual([true, false, true]);
    expect(crowded.results[1].message).toMatch(/1\.2 倍/);
    expect((await checkWebExercise(spacing, spacing.mistakes[2].files, browser!.run)).results.map(r => r.ok)).toEqual([true, true, false]);
    const token = tokenExercise();
    expect((await checkWebExercise(token, token.solution, browser!.run)).ok).toBe(true);
    // A hand-written CSS (the advanced mode) is checked the same way.
    expect((await checkWebExercise(token, { css: ':root { --accent: #1e5bb8; }\n.note { font-size: 16px; }' }, browser!.run)).ok).toBe(true);
    expect((await checkWebExercise(token, { css: '.buy { background: #1e5bb8; }' }, browser!.run)).results.map(r => r.ok)).toEqual([true, false]);
  }, 60_000);
  inBrowser('reports a control whose selector matches nothing on the page, and a mistake that does not fail the check it names', async () => {
    const x = hierarchyExercise();
    const d = x.design as Extract<WebExercise['design'], { controls: unknown }>;
    const nowhere: WebExercise = { ...x, design: { ...d, controls: [...d.controls, { id: 'ghost', label: '不存在', target: { selector: 'aside .ghost', property: 'color' }, input: 'color' }] },
      mistakes: [{ ...x.mistakes[0], fails: '按鈕文字達到 AA' }] };
    expect(await webBehaviourProblems({ examples: [], exercises: [nowhere] }, browser!.run)).toEqual([
      'exercise card-hierarchy: the typical mistake "說明文字仍是淺灰色 #9e9e9e，在白色上只有 2.67:1。" does not fail "按鈕文字達到 AA" (it fails "說明文字達到 AA")',
      'exercise card-hierarchy: the controls write a rule for aside .ghost, which matches nothing on the page',
    ]);
  }, 60_000);
  inBrowser('W18b keyword controls: the fixture lesson holds; a font stack is checked on its computed value; nowrap keeps the price on one line and anywhere keeps the URL in its column, in any font', async () => {
    expect(await webBehaviourProblems(keywordLesson(), browser!.run)).toEqual([]);
    // Every keyword the panel may write is one Chromium takes for its property.
    const supported = await browser!.evaluate<Record<string, boolean>>(`(() => { const out = {}; for (const [p, vs] of Object.entries(${JSON.stringify(KEYWORD_VALUES)})) for (const v of vs) out[p + ': ' + v] = CSS.supports(p, v); return out; })()`);
    expect(Object.entries(supported).filter(([, ok]) => !ok)).toEqual([]);
    expect(Object.keys(supported)).toHaveLength(17);
    // The font stack: style includes reads the computed value (whitespace collapsed, case aside), whatever fonts the machine has.
    const font = fontExercise(), fd = font.design as Extract<WebExercise['design'], { controls: unknown }>;
    const fontRun = async (v: string) => (await checkWebExercise(font, { css: designCss(fd, { 'desc-font': v }) }, browser!.run)).results.map(r => [r.ok, r.message]);
    const CJK = '"Noto Sans TC", "PingFang TC", "Microsoft JhengHei"';
    expect(await fontRun(`${CJK}, sans-serif`)).toEqual([[true, ''], [true, '']]);
    expect(await fontRun(CJK)).toEqual([[false, '`.desc` 的 font-family 計算後是 "noto sans tc", "pingfang tc", "microsoft jhenghei"。'], [true, '']]);
    expect(await fontRun(`${CJK}, serif`)).toEqual([[false, '`.desc` 的 font-family 計算後是 "noto sans tc", "pingfang tc", "microsoft jhenghei", serif。'], [true, '']]);
    expect(await fontRun('sans-serif')).toEqual([[true, ''], [false, '`.desc` 的 font-family 計算後是 sans-serif。']]);
    // As Chromium serializes it (the check compares it lower-cased): the names keep their quotes, the generic family has none.
    expect(await browser!.evaluate<string>(`(() => { const p = document.createElement('p'); p.style.fontFamily = ${JSON.stringify(`${CJK}, sans-serif`)}; document.body.append(p); const v = getComputedStyle(p).fontFamily; p.remove(); return v; })()`))
      .toBe('"Noto Sans TC", "PingFang TC", "Microsoft JhengHei", sans-serif');
    // Line breaking, by construction: the same results in a sans-serif, a serif and a monospace font.
    const lines = breakExercise(), ld = lines.design as Extract<WebExercise['design'], { controls: unknown }>;
    for (const family of ['sans-serif', 'serif', 'monospace']) {
      const run = async (space: string, wrap: string) => (await checkWebExercise(lines, { css: `${designCss(ld, { 'price-space': space, 'url-wrap': wrap })}\n\n.card {\n  font-family: ${family};\n}` }, browser!.run)).results;
      const solved = await run('nowrap', 'anywhere'), start = await run('normal', 'normal');
      expect([solved.map(r => r.ok), start.map(r => r.ok)], family).toEqual([[true, true], [false, false]]);
      // Two lines of 20px for the price; the URL's right edge well past its 200px column.
      expect(start[0].message, family).toBe('`.price` 的高度目前是 40px，最多只能 30px。');
      expect(Number(/右邊位置目前是 ([\d.]+)px/.exec(start[1].message)![1]), family).toBeGreaterThan(260);
      expect((await run('nowrap', 'normal')).map(r => r.ok), family).toEqual([true, false]);
      expect((await run('normal', 'anywhere')).map(r => r.ok), family).toEqual([false, true]);
      // break-word also keeps the URL in its column here (a block of a set width); it differs from anywhere in min-content sizes.
      expect((await run('nowrap', 'break-word')).map(r => r.ok), family).toEqual([true, true]);
    }
  }, 60_000);
  inBrowser('W18d token references: the fixture lesson holds (a theme rule counts as matching the element with the attribute); a reference follows a change of the token it names, a hard-coded value does not; the dark theme\'s overrides apply after the switch', async () => {
    expect(await webBehaviourProblems(aliasLesson(), browser!.run)).toEqual([]);
    const x = aliasExercise(), solved = x.solution.css!;
    const oks = async (css: string) => (await checkWebExercise(x, { css }, browser!.run)).results.map(r => r.ok);
    expect(await oks(solved)).toEqual([true, true, true, true]);
    // The same colour, hard-coded: the button looks the same until the brand's blue changes, then it does not follow.
    const hardCoded = solved.replace('--color-action: var(--blue-700);', '--color-action: #1e5bb8;');
    expect(hardCoded).not.toBe(solved);
    expect(await oks(hardCoded)).toEqual([true, false, true, true]);
    // Without the theme's overrides, the dark theme keeps the light surface.
    expect(await oks(solved.replace(/\n\n\[data-theme="dark"\] \{[\s\S]*$/, ''))).toEqual([true, true, false, true]);
    // var() inside a custom property resolves on the element that uses it: Chromium computes the reference, not its text.
    expect(await browser!.evaluate<string>(`(() => { const r = document.documentElement; r.style.setProperty('--b', '#0b3d7a'); r.style.setProperty('--a', 'var(--b)'); const v = getComputedStyle(r).getPropertyValue('--a').trim(); r.style.removeProperty('--a'); r.style.removeProperty('--b'); return v; })()`)).toBe('#0b3d7a');
  }, 60_000);
  inBrowser('the live style sheet part puts the posted CSS in place of style.css without reloading the preview; the same CSS again, or another nonce, changes nothing', async () => {
    const files: WebFiles = { html: '<style>body { margin: 0; } .box { height: 500px; background: #eee; }</style>\n<link rel="stylesheet" href="style.css">\n<div class="box"></div>', css: '.box {\n  height: 600px;\n}' };
    const nonce = 'live1', srcdoc = webDocument(files, nonce, true, {}, undefined, withLiveCss);
    const code = `(async () => {
      const frame = document.createElement('iframe'), reports = [];
      let wake = () => {};
      window.addEventListener('message', e => { if (e.source === frame.contentWindow && e.data && e.data.li === ${JSON.stringify(nonce)}) { reports.push({ kind: e.data.kind, height: e.data.height }); wake(); } });
      const reach = (n, ms) => new Promise(r => { const t = setTimeout(() => r(false), ms); wake = () => { if (reports.length >= n) { clearTimeout(t); r(true); } }; wake(); });
      frame.setAttribute('sandbox', ${JSON.stringify(WEB_SANDBOX)});
      frame.style.cssText = 'width:600px;height:400px;border:0';
      frame.srcdoc = ${JSON.stringify(srcdoc)};
      document.body.appendChild(frame);
      await reach(1, 5000);
      frame.contentWindow.postMessage({ li: ${JSON.stringify(nonce)}, kind: 'css', css: '.box {\\n  height: 900px;\\n}' }, '*');
      await reach(2, 5000);
      frame.contentWindow.postMessage({ li: ${JSON.stringify(nonce)}, kind: 'css', css: '.box {\\n  height: 900px;\\n}' }, '*');
      const again = await reach(3, 600);
      frame.contentWindow.postMessage({ li: 'other', kind: 'css', css: '.box { height: 100px; }' }, '*');
      const other = await reach(3, 600);
      frame.remove();
      return { reports, again, other };
    })()`;
    const r = await browser!.evaluate<{ reports: { kind: string; height: number }[]; again: boolean; other: boolean }>(code);
    expect(r.reports).toEqual([{ kind: 'ready', height: 600 }, { kind: 'update', height: 900 }]);
    expect([r.again, r.other]).toEqual([false, false]);
  });
});

describe('forced element states (UI-0: W17)', () => {
  const run = (files: WebFiles, steps: WebStep[]) => browser!.run({ files, steps, viewport: WEB_VIEWPORT });
  const shown = (steps: WebStep[], r: WebRun) => judge(steps, r.results).map(x => [x.label, x.ok, x.message]);
  inBrowser('the fixture lesson: the example holds (with on: false), the solutions pass, the starters fail, each mistake fails the check it names, the controls\' and the switcher\'s elements match', async () => {
    expect(await webBehaviourProblems(stateLesson(), browser!.run)).toEqual([]);
    const x = buttonStatesExercise();
    const start = await checkWebExercise(x, x.starter, browser!.run);
    expect(start.results.map(r => [r.label, r.ok])).toEqual([
      ['預設、滑過、按下三種狀態看得出差別', false], ['鍵盤焦點的外框至少 2px', false], ['焦點外框與相鄰的背景至少 3:1', false], ['停用、唯讀、錯誤三種欄位不只靠顏色區分', true]]);
    expect((await checkWebExercise(x, x.solution, browser!.run)).ok).toBe(true);
    // The panel's CSS (.btn:focus-visible { outline-width; outline-color }) is rewritten like the page's own.
    const panel = focusPanelExercise();
    expect((await checkWebExercise(panel, panel.starter, browser!.run)).results.map(r => r.ok)).toEqual([false, false]);
    expect((await checkWebExercise(panel, panel.solution, browser!.run)).ok).toBe(true);
  }, 90_000);
  inBrowser('a forced hover is seen by style and distinct; on: false takes it away; hover and active go on the ancestors, focus-visible with focus on the element only; the outline leaves data-li-state out', async () => {
    const html = '<div class="wrap" id="w"><button class="b" id="b" data-x="1">b</button><button class="b" id="c">c</button></div>';
    const css = '.b { background-color: rgb(200, 200, 200); }\n.b:hover { background-color: rgb(0, 0, 255); }\n.b:active { background-color: rgb(255, 0, 0); }';
    const steps: WebStep[] = [
      { do: 'state', selector: '#b', state: 'hover' },
      { check: 'style', selector: '#b', property: 'background-color', value: 'rgb(0, 0, 255)', label: 'forced hover' },
      { check: 'style', selector: '#c', property: 'background-color', value: 'rgb(200, 200, 200)', label: 'the other button is not hovered' },
      { check: 'distinct', category: 'B', selectors: ['#b', '#c'], label: 'distinct sees it' },
      { check: 'attr', selector: '#w', name: 'data-li-state', value: 'hover', label: 'its parent is hovered too' },
      { check: 'attr', selector: 'html', name: 'data-li-state', value: 'hover', label: 'and the root' },
      { do: 'state', selector: '#c', state: 'focus-visible' },
      { check: 'attr', selector: '#c', name: 'data-li-state', value: 'focus-visible focus', label: 'focus-visible comes with focus' },
      { check: 'attr', selector: '#w', name: 'data-li-state', value: 'hover', label: 'not on the ancestors' },
      { do: 'state', selector: '#b', state: 'active' },
      { check: 'attr', selector: '#b', name: 'data-li-state', value: 'hover active', label: 'two states on one element, in a fixed order' },
      { check: 'style', selector: '#b', property: 'background-color', value: 'rgb(255, 0, 0)', label: 'the later rule wins, as for the real states' },
      { do: 'state', selector: '#b', state: 'hover', on: false },
      { do: 'state', selector: '#b', state: 'active', on: false },
      { check: 'style', selector: '#b', property: 'background-color', value: 'rgb(200, 200, 200)', label: 'on: false takes them away' },
      { check: 'attr', selector: '#w', name: 'data-li-state', match: 'absent', label: 'from the ancestors too' },
      { check: 'attr', selector: '#b', name: 'data-li-state', match: 'absent', label: 'no attribute is left' },
      { do: 'state', selector: '#b', state: 'hover' },
    ];
    const r = await run({ html, css }, steps);
    expect(shown(steps, r).filter(x => !x[1])).toEqual([]);
    // The outline: #b has data-li-state (hover, forced last) but lists only its own attributes.
    expect(treeLines(r.tree).filter(l => /button|div/.test(l))).toEqual(['    div#w.wrap', '      button#b.b [data-x="1"]  "b"', '      button#c.b  "c"']);
  });
  inBrowser('a state step on an element that is not there: a check after it that fails says so, with the action in words', async () => {
    const steps: WebStep[] = [{ do: 'state', selector: '#nope', state: 'hover' }, { check: 'style', selector: 'p', property: 'color', value: 'red', label: 'p' }];
    expect(shown(steps, await run({ html: '<p>x</p>', css: 'p:hover { color: red; }' }, steps))).toEqual([['p', false, '無法強制 `#nope` 進入滑過（:hover）狀態：頁面上找不到這個元素。']]);
  });
  inBrowser('a transition the forced state starts ends at once in a check (it reads the state, not the way to it)', async () => {
    const steps: WebStep[] = [
      { do: 'state', selector: '#b', state: 'hover' },
      { check: 'style', selector: '#b', property: 'background-color', value: 'rgb(0, 0, 255)', label: 'the end of a 2s transition' },
      { do: 'state', selector: '#b', state: 'hover', on: false },
      { check: 'style', selector: '#b', property: 'background-color', value: 'rgb(255, 255, 255)', label: 'and back' },
    ];
    const r = await run({ html: '<button id="b">b</button>', css: '#b { background-color: #fff; transition: background-color 2s linear; }\n#b:hover { background-color: rgb(0, 0, 255); }' }, steps);
    expect(shown(steps, r).filter(x => !x[1])).toEqual([]);
  });
  inBrowser('the focus check is unaffected: the focus stays where it was, and the forced :focus-visible rule applies to another element', async () => {
    const steps: WebStep[] = [
      { do: 'click', selector: '#i' },
      { do: 'state', selector: '#b', state: 'focus-visible' },
      { check: 'focus', selector: '#i', label: 'the focus is still in the field' },
      { check: 'style', selector: '#b', property: 'outline-style', value: 'solid', label: 'the button shows the focus style' },
      { check: 'style', selector: '#i', property: 'background-color', value: 'yellow', label: 'the field keeps its real :focus' },
    ];
    const r = await run({ html: '<input id="i"><button id="b">b</button>', css: '#i:focus { background-color: yellow; }\n#b:focus-visible { outline: 3px solid red; }' }, steps);
    expect(shown(steps, r).filter(x => !x[1])).toEqual([]);
    const wrong: WebStep[] = [{ do: 'state', selector: '#b', state: 'focus-visible' }, { check: 'focus', selector: '#b', label: 'the button has no focus' }];
    expect(shown(wrong, await run({ html: '<input id="i"><button id="b">b</button>' }, wrong))[0][1]).toBe(false);
  });
  inBrowser('a page without a state step is untouched: its rules as written (same count, same selectors) and no data-li-state; with one, the same rules widened in place', async () => {
    const html = '<style>.a:hover { color: red; } @media (min-width: 1px) { .m:active { color: blue; } }</style>\n<p class="a" id="p">x</p><button id="probe">probe</button>';
    const css = '.p { color: black; & .c:focus-visible { color: green; } }\n.n:not(:hover) { color: gray; }';
    const js = "document.getElementById('probe').addEventListener('click', () => { const out = []; const walk = (rules) => { for (const r of rules) { if (r.selectorText) out.push(r.selectorText); if (r.cssRules) walk(r.cssRules); } };\nfor (const s of document.styleSheets) walk(s.cssRules); console.log(out.length + ': ' + out.join(' | ')); });";
    const look: WebStep[] = [{ do: 'click', selector: '#probe' }, { check: 'count', selector: '[data-li-state]', count: 0, label: 'no attribute' }];
    const plain = await run({ html, css, js }, look);
    expect(plain.results[1].ok).toBe(true);
    // style.css comes first (in the head), the fragment's own <style> after it (in the body).
    // The click gave the button the focus, so the :focus-visible rule is widened to the focus kept in the frame (FIX-FOCUS).
    expect(plain.console).toEqual([{ kind: 'log', text: '5: .p | & .c:is(:focus-visible, [data-li-focus]) | .n:not(:hover) | .a:hover | .m:active' }]);
    const forced = await run({ html, css, js }, [{ do: 'state', selector: '#p', state: 'hover' }, ...look]);
    expect(forced.results[2].ok).toBe(false);
    expect(forced.console).toEqual([{ kind: 'log', text: '5: .p | & .c:is(:is(:focus-visible, [data-li-focus]), [data-li-state~="focus-visible"]) | .n:not(:is(:hover, [data-li-state~="hover"])) | .a:is(:hover, [data-li-state~="hover"]) | .m:is(:active, [data-li-state~="active"])' }]);
  });
  inBrowser('the forced states cascade as the real ones: hover by the mouse, active by a press, focus-visible by Tab (computed styles compared, property by property)', async () => {
    // Rules of each kind: specificity against a later rule, a selector list, :not(), :is(), an ancestor's state, nesting,
    // @media inside @supports, cascade layers (the later layer wins over specificity; the base rule sets none of their
    // properties, as an unlayered rule would win over both), a pseudo-element, both style sheets.
    const html = `<style>
      .b { color: rgb(9, 9, 9); background-color: rgb(9, 9, 9); border: 2px solid rgb(9, 9, 9); outline-style: solid; outline-width: 0; letter-spacing: 1px; }
      .b:hover { color: rgb(1, 0, 0); }
      .wrap .b { color: rgb(2, 0, 0); }
      button.b:hover { background-color: rgb(3, 0, 0); }
      .wrap .b { background-color: rgb(4, 0, 0); }
      .b:not(:hover) { text-decoration-line: underline; }
      .wrap:hover .b { border-left-color: rgb(5, 0, 0); }
      .x, .b:hover { border-top-color: rgb(6, 0, 0); }
    </style>
    <link rel="stylesheet" href="style.css">
    <div class="wrap"><div class="p"><button class="b" id="b" type="button">按鈕</button></div></div>`;
    const css = `@layer one, two;
@layer two { .b:hover { word-spacing: 3px; } .b:focus-visible { outline-color: rgb(0, 0, 7); } }
@layer one { .b.b.b:hover { word-spacing: 9px; } .b.b.b:focus-visible { outline-color: rgb(0, 0, 9); } }
@supports (display: grid) { @media (min-width: 1px) { .b:hover { border-right-color: rgb(7, 0, 0); } } }
.p { & .b:hover { font-weight: 700; } }
.b:hover::before { content: "h"; }
.b:is(:hover, :focus-visible) { border-bottom-color: rgb(8, 0, 0); }
.b:active { letter-spacing: 2px; }
.b:active:hover { background-color: rgb(0, 9, 0); }
.b:focus-visible { outline-width: 3px; outline-offset: 4px; }
.b:focus { outline-style: dashed; }
.b:not(:focus-visible) { box-shadow: 0 0 0 1px rgb(1, 1, 1); }`;
    const props = ['color', 'background-color', 'text-decoration-line', 'border-left-color', 'border-top-color', 'border-right-color', 'border-bottom-color', 'word-spacing', 'font-weight', 'letter-spacing', 'outline-color', 'outline-width', 'outline-style', 'outline-offset', 'box-shadow'];
    const raw = await chromium.launch();
    try {
      const host = await raw.newPage();
      const real = async (how: (page: typeof host) => Promise<unknown>) => {
        await host.setContent(`<!DOCTYPE html><html><head></head><body>${html.replace('<link rel="stylesheet" href="style.css">', `<style>${css}</style>`)}</body></html>`);
        await host.mouse.move(0, 400);
        await how(host);
        return host.evaluate((names: string[]) => { const el = document.getElementById('b')!, cs = getComputedStyle(el); return [...names.map(n => cs.getPropertyValue(n)), getComputedStyle(el, '::before').content].map(v => v.replace(/\s+/g, ' ').trim().toLowerCase()); }, props);
      };
      const forced = async (states: ('hover' | 'focus-visible' | 'active')[]) => {
        const steps: WebStep[] = [...states.map((state): WebStep => ({ do: 'state', selector: '#b', state })),
          ...props.map((property): WebStep => ({ check: 'style', selector: '#b', property, value: '?', label: property })), { check: 'style', selector: '#b', property: 'content', pseudo: '::before', value: '?', label: 'content' }];
        const r = await run({ html, css }, steps);
        return r.results.slice(states.length).map(x => x.actual);
      };
      const hovered = await real(page => page.hover('#b'));
      expect(hovered.slice(0, 3)).toEqual(['rgb(2, 0, 0)', 'rgb(3, 0, 0)', 'none']);
      expect(await forced(['hover'])).toEqual(hovered);
      // Tab: the keyboard's focus (:focus-visible and :focus).
      const tabbed = await real(page => page.keyboard.press('Tab'));
      expect(tabbed.slice(10, 15)).toEqual(['rgb(0, 0, 7)', '3px', 'dashed', '4px', 'none']);
      expect(await forced(['focus-visible'])).toEqual(tabbed);
      // A press: the mouse is over the button and down (Chromium also focuses a button pressed by the mouse, without :focus-visible).
      const pressed = await real(async page => { await page.hover('#b'); await page.mouse.down(); });
      await host.mouse.up();
      expect(pressed[1]).toBe('rgb(0, 9, 0)');
      const outline = props.indexOf('outline-style');
      expect(await forced(['hover', 'active'])).toEqual(pressed.map((v, i) => i === outline ? 'solid' : v));
      expect(pressed[outline]).toBe('dashed');
    } finally { await raw.close(); }
  }, 60_000);
  inBrowser('a preview: the switcher\'s choice forces the state, the live CSS that replaces style.css is rewritten as it arrives (the state stays), default takes it away; the outline leaves data-li-state out', async () => {
    const files: WebFiles = { html: '<style>body { margin: 0; } .box { height: 500px; } .box:hover { height: 700px; }</style>\n<link rel="stylesheet" href="style.css">\n<div class="box" id="b"></div>', css: '' };
    const nonce = 'states1', srcdoc = webDocument(files, nonce, true, {}, undefined, h => withStatesPart(withLiveCss(h)));
    const code = `(async () => {
      const frame = document.createElement('iframe'), reports = [];
      let wake = () => {};
      window.addEventListener('message', e => { if (e.source === frame.contentWindow && e.data && e.data.li === ${JSON.stringify(nonce)}) { const row = e.data.tree.find(r => r.i === 'b'); reports.push({ kind: e.data.kind, height: e.data.height, attrs: row.a.length }); wake(); } });
      const reach = (n, ms) => new Promise(r => { const t = setTimeout(() => r(false), ms); wake = () => { if (reports.length >= n && (n < 2 || reports[n - 1].height !== reports[n - 2].height)) { clearTimeout(t); r(true); } }; wake(); });
      const send = (m) => frame.contentWindow.postMessage({ li: ${JSON.stringify(nonce)}, ...m }, '*');
      frame.setAttribute('sandbox', ${JSON.stringify(WEB_SANDBOX)});
      frame.style.cssText = 'width:600px;height:400px;border:0';
      frame.srcdoc = ${JSON.stringify(srcdoc)};
      document.body.appendChild(frame);
      await reach(1, 5000);
      send({ kind: 'state', states: { '#b': 'hover' } });
      await reach(2, 5000);
      send({ kind: 'css', css: '.box:hover {\\n  height: 900px;\\n}' });
      await reach(3, 5000);
      send({ kind: 'state', states: {} });
      await reach(4, 5000);
      send({ kind: 'state', states: { '#b': 'hover' } });
      await reach(5, 5000);
      frame.remove();
      return reports.map(r => [r.kind, r.height, r.attrs]);
    })()`;
    expect(await browser!.evaluate<[string, number, number][]>(code)).toEqual([['ready', 500, 0], ['update', 700, 0], ['update', 900, 0], ['update', 500, 0], ['update', 900, 0]]);
  });
});

framePageTests(inBrowser, () => browser!);

// The same attempts run in WebKit and Firefox by hand (e2e/preview-isolation.spec.ts); here in Chromium for every change.
describe('a learner\'s page stays in its frame', () => {
  isolationTests((name, fn) => inBrowser(name, async () => {
    const page = await browser!.online(), isolation = await openIsolation(page);
    try { await fn(isolation); } finally { await isolation.close(); await page.context().close(); }
  }, 60_000), expect);
});
