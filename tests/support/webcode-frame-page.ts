import { describe, expect, it } from 'vitest';
import { curriculum } from '@/content/curriculum';
import { pageAddress } from '@/lib/webcode/frame-page';
import { WEB_SANDBOX, webDocument, type WebExample, type WebFiles, type WebTestReport } from '@/lib/webcode/lesson';
import { moduleSupport } from '@/lib/webcode/modules-frame';
import { reactRuntime } from '@/lib/webcode/react-runtime';
import type { WebBrowser } from './webcode-browser';
import { checkModulesInNode } from './webcode-typescript';

/** Every timer after the tenth takes a second, as WebKit has it for nested timers in a frame that is out of view. */
const SLOW_TIMERS = '<script data-li-harness>(function () { var real = window.setTimeout, n = 0; window.setTimeout = function (fn, ms) { return real.call(window, fn, ++n > 10 ? 1000 : ms); }; })();</script>';

/**
 * WEBKIT-PREVIEW, the part Chromium can show (e2e/preview-errors.spec.ts is for WebKit): a page that is its frame's
 * address is the page `srcdoc` gives, and tests in a page end where timers are slow. Called by webcode-runner.test.ts,
 * which has the browser (and which the CI job with a browser runs).
 */
export function framePageTests(inBrowser: (name: string, fn: () => Promise<void>) => void, browser: () => WebBrowser) {
  const job = (page: { srcdoc: string } | { src: string }, nonce: string, steps: unknown[] = []) => browser().job({ sandbox: WEB_SANDBOX, ...page, nonce, steps, width: 600, height: 400, timeoutMs: 6000 });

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

  describe('tests in a page whose timers are slow', () => {
    const slowly = async ({ files, setup }: Pick<WebExample, 'files' | 'setup'>, timers = SLOW_TIMERS) => {
      const { build } = await moduleSupport({ compile: checkModulesInNode, runtime: async () => reactRuntime() }).prepare(files.modules!, [], setup);
      const page = webDocument(files, 'slow', true, setup, build), slow = page.replace('<script data-li-harness>', () => `${timers}<script data-li-harness>`);
      expect(slow === page).toBe(!timers);
      // As both kinds of page: a `data:` page is where these waits are used (WebKit), and neither may go on for longer.
      const of = async (given: { srcdoc: string } | { src: string }) => (((await job(given, 'slow', [{ check: 'tests', pass: true, label: 'tests' }])).results[0]) as { report?: WebTestReport }).report!.files.flatMap(f => f.tests);
      const tests = await of({ srcdoc: slow });
      expect(await of({ src: pageAddress(slow) })).toEqual(tests);
      return tests;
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
    // The waits between a test's steps are messages now. None of the limits counts them: each reads the real time. (Work
    // that goes on after its test is over leaves the slow timers above no time for the rest of the check: ordinary ones.)
    const one = (body: string, late?: boolean) => slowly({ files: { html: '', modules: { 'a.test.ts': `import { it, vi } from 'vitest';\nconst slice = () => new Promise<void>(next => { const { port1, port2 } = new MessageChannel(); port1.onmessage = () => next(); port2.postMessage(0); });\nit('it', ${body});\nit('runs after it', () => {});` } } }, late ? '' : SLOW_TIMERS);
    const LOOP = 'Error: 迴圈執行太久，已被停止（可能是不會結束的迴圈）（a.test.ts 第 3 行）', LATE = 'Error: Test timed out: still running after 2000 ms of real time', SILENT = 'Error: Test timed out: it waits for something that never happens (nothing is left on the clock: no timer, no waitFor)';
    for (const [name, body, message, late] of [
      ['an endless loop', '() => { while (true) {} }', LOOP],
      ['an endless loop after a wait', 'async () => { await slice(); for (;;) {} }', LOOP],
      ['work without an end, a message at a time', 'async () => { for (;;) await slice(); }', LATE, true],
      ['waiting in vain with a clock that the test has stopped', "() => { vi.spyOn(Date, 'now').mockReturnValue(0); return new Promise<void>(() => {}); }", SILENT],
      ['work without an end with a clock that the test has stopped', "async () => { vi.spyOn(Date, 'now').mockReturnValue(0); for (;;) await slice(); }", LATE, true],
      ['an endless loop with a clock that the test has stopped', "() => { vi.spyOn(Date, 'now').mockReturnValue(0); while (true) {} }", LOOP],
    ] as const) inBrowser(`${name} is stopped, and the next test runs`, async () => {
      expect(await one(body, late)).toEqual([{ name: 'it', state: 'fail', message, ...(late ? { late } : {}) }, { name: 'runs after it', state: 'pass' }]);
    });
  });
}
