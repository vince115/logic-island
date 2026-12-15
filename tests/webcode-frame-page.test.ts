import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { curriculum } from '@/content/curriculum';
import { pageAddress } from '@/lib/webcode/frame-page';
import { WEB_SANDBOX, webDocument, type WebExample, type WebFiles, type WebTestReport } from '@/lib/webcode/lesson';
import { moduleSupport } from '@/lib/webcode/modules-frame';
import { reactRuntime } from '@/lib/webcode/react-runtime';
import { openWebBrowser, type WebBrowser } from './support/webcode-browser';
import { checkModulesInNode } from './support/webcode-typescript';

/*
 * WEBKIT-PREVIEW, the part Chromium can show (the only browser here; e2e/preview-errors.spec.ts is for WebKit): a page
 * that is its frame's address is the page `srcdoc` gives, and FE12's tests end where timers are slow.
 */
let browser: WebBrowser | null = null;
beforeAll(async () => { browser = await openWebBrowser(); }, 60_000);
afterAll(async () => { await browser?.close(); });
const inBrowser = (name: string, fn: () => Promise<void>) => it(name, async ctx => { if (!browser) return ctx.skip(); await fn(); }, 30_000);
const job = (page: { srcdoc: string } | { src: string }, nonce: string, steps: unknown[] = []) => browser!.job({ sandbox: WEB_SANDBOX, ...page, nonce, steps, width: 600, height: 400, timeoutMs: 6000 });

describe('a page as the address of its frame', () => {
  const js = "const el = document.querySelector('#no');\nconsole.log(el, document.compatMode);\nel.textContent = 'x';";
  const pages: Record<string, WebFiles> = {
    'a fragment': { html: '<h1>島</h1>\n<p>文字 <b>粗</b></p>', css: 'h1 { color: red; }', js },
    'a whole document': { html: '<!DOCTYPE html>\n<html lang="en">\n<head>\n<title>島</title>\n<script src="script.js"></script>\n</head>\n<body>\n<p>x</p>\n</body>\n</html>', js },
    'a document with a comment first': { html: '<!-- <p> -->\n<!doctype html>\n<html><body><p>x</p><script src="script.js"></script></body></html>', js },
    'a document without a doctype': { html: '<html><body><p>x</p><script src="script.js"></script></body></html>', js },
  };
  for (const [name, files] of Object.entries(pages)) inBrowser(`${name}: the same as through srcdoc, its error with its line too`, async () => {
    const page = webDocument(files, 'p'), given = await job({ srcdoc: page }, 'p');
    expect(given.console).toEqual([{ kind: 'log', text: 'null CSS1Compat' }, { kind: 'error', text: "Uncaught TypeError: Cannot set properties of null (setting 'textContent')（script.js 第 3 行）" }]);
    expect(given.standards).toBe(name !== 'a document without a doctype');
    expect(await job({ src: pageAddress(page) }, 'p')).toEqual(given);
  });
  inBrowser('it is that address, its text is as written, and it may still load nothing', async () => {
    const page = webDocument({ html: '<p>島 100% #1 ?a=b &amp; 😀</p>', js: "console.log(location.protocol, document.querySelector('p').textContent, origin);\nnew Image().src = 'https://example.com/a.png';\naddEventListener('securitypolicyviolation', e => console.log(e.violatedDirective));" }, 'p');
    const { console: lines } = await job({ src: pageAddress(page) }, 'p', [{ do: 'wait', ms: 50 }, { do: 'wait', ms: 50 }]);
    expect(lines.map(l => l.text)).toEqual(['data: 島 100% #1 ?a=b & 😀 null', 'img-src']);
  });
  it('half a surrogate pair does not stop it', () => { expect(decodeURIComponent(pageAddress('<!doctype html>\ud83d!'))).toMatch(/<!doctype html>\ufffd!$/); });
});

/** Every timer after the tenth takes a second, as WebKit has it for nested timers in a frame that is out of view. */
const SLOW_TIMERS = '<script data-li-harness>(function () { var real = window.setTimeout, n = 0; window.setTimeout = function (fn, ms) { return real.call(window, fn, ++n > 10 ? 1000 : ms); }; })();</script>';
describe('tests in a page whose timers are slow', () => {
  const slowly = async ({ files, setup }: Pick<WebExample, 'files' | 'setup'>) => {
    const { build } = await moduleSupport({ compile: checkModulesInNode, runtime: async () => reactRuntime() }).prepare(files.modules!, [], setup);
    const page = webDocument(files, 'slow', true, setup, build), slow = page.replace('<script data-li-harness>', () => `${SLOW_TIMERS}<script data-li-harness>`);
    expect(slow).not.toBe(page);
    const { results } = await job({ srcdoc: slow }, 'slow', [{ check: 'tests', pass: true, label: 'tests' }]);
    return (results[0] as { report?: WebTestReport }).report!.files.flatMap(f => f.tests);
  };
  for (const id of ['fe12-ex-coupon', 'fe12-ex-reviews']) inBrowser(`${id}: all its tests end and pass`, async () => {
    const tests = await slowly(curriculum.contents.FE12!.webCode!.examples.find(e => e.id === id)!);
    expect(tests.map(t => [t.name, t.state, t.message])).toEqual(tests.map(t => [t.name, 'pass', undefined]));
    expect(tests).toHaveLength(3);
  });
  inBrowser('a test that waits for what never happens still fails for that reason, and not for its time', async () => {
    const tests = await slowly({ files: { html: '', modules: { 'a.test.ts': "import { it } from 'vitest';\nit('waits', () => new Promise<void>(() => {}));\nit('runs after it', () => {});" } } });
    expect(tests).toEqual([
      { name: 'waits', state: 'fail', message: 'Error: Test timed out: it waits for something that never happens (nothing is left on the clock: no timer, no waitFor)' },
      { name: 'runs after it', state: 'pass' }]);
  });
});
