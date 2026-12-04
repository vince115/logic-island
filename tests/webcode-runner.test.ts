import { readFileSync, readdirSync } from 'node:fs';
import { createRequire } from 'node:module';
import { dirname, join } from 'node:path';
import tsCompiler from 'typescript';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { checkTypeScript, libraryFileNames } from '@/lib/webcode/typescript-check';
import { checkModules } from '@/lib/webcode/typescript-modules-check';
import { checkWebExercise, judge, treeLines, webBehaviourProblems, webContentProblems, webDocument, WEB_SANDBOX, WEB_VIEWPORT, type WebExercise, type WebFiles, type WebRun, type WebSetup, type WebStep } from '@/lib/webcode/lesson';
import { CLASSIC_SCROLL_BARS, openWebBrowser, type WebBrowser } from './support/webcode-browser';
import { badgeExercise, greetExercise, headingExercise, webContent } from './support/webcode-fixture';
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
  it('a run that times out fails every check of the exercise with that reason, and its variants', async () => {
    const verdict = await checkWebExercise(greetExercise(), greetExercise().solution, () => Promise.reject(new Error('timeout')));
    expect(verdict.ok).toBe(false);
    expect(verdict.results.map(c => c.label)).toEqual(['按下之前是空的', '按下之後向輸入框裡的名字打招呼', '改了名字再按，招呼跟著改']);
    expect(verdict.results.every(c => !c.ok && c.message === '頁面沒有在時間內完成載入與檢查（可能有不會結束的迴圈）。')).toBe(true);
    expect(verdict.hidden).toEqual([{ title: '另一個預設名字', ok: false }]);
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
