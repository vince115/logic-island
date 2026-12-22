// @vitest-environment jsdom
import { act, cleanup, fireEvent, render, screen, waitFor, within } from '@testing-library/react';
import { runFrameJob } from '@/lib/webcode/frame';
import { afterEach, describe, expect, it, onTestFinished, vi } from 'vitest';
import { WebExampleView, WebExerciseBox, WebSolution } from '@/components/curriculum/webcode-lesson';
import { HIDDEN_TIMEOUT_MESSAGE, TS_UNAVAILABLE, WEB_SANDBOX, type TsCompiler, type WebExercise, type WebModulesLoader, type WebReport, type WebRun, type WebRunner, type WebTestReport } from '@/lib/webcode/lesson';
import { moduleSupport } from '@/lib/webcode/modules-frame';
import { FIRST_IN_MODULE } from '@/lib/webcode/script-policy';
import { HARNESS_TESTS } from '@/lib/webcode/tests-frame';
import { TEST_SUPPORT } from '@/components/curriculum/webcode-tests';
import { NEXT_SUPPORT } from '@/components/curriculum/webcode-next';
import type { NextReport } from '@/lib/webcode/next-model';
import type { TsDiagnostic } from '@/lib/webcode/typescript';
import { framesOf, recordFrames } from './support/frame-record';
import { counterExample, greetExercise, headingExercise, styledExample } from './support/webcode-fixture';

/*
 * WEB-0: the web-code lesson components (jsdom does not run the frame; a real browser does in tests/webcode-runner.test.ts
 * and the lesson E2E). An example shows its files as code and the page in a sandboxed frame, and believes only reports
 * that come from its own frame with its own nonce; the learner can edit the files and run them again. An exercise has
 * labelled editors, lists what Check does before it is pressed, announces each check's result in a polite region, and
 * keeps the focus on Check while it runs.
 */
afterEach(cleanup);

const frameOf = (root: HTMLElement) => root.querySelector('iframe') as HTMLIFrameElement;
const nonceOf = (frame: HTMLIFrameElement) => /var NONCE = '([^']+)'/.exec(frame.getAttribute('srcdoc') ?? '')![1];
const report = (patch: Partial<WebReport> = {}): WebReport => ({ console: [], tree: [{ d: 0, t: 'html', i: '', c: [], a: [], x: '' }, { d: 1, t: 'body', i: '', c: [], a: [], x: '' }, { d: 2, t: 'p', i: '', c: ['note'], a: [], x: '注意' }],
  height: 90, navigations: [], submissions: [], title: '', standards: true, requests: [], storage: { local: {}, session: {}, cookies: {} }, worker: { active: '', waiting: false, installing: false, next: '', controlling: false, offline: false, version: '' }, caches: {}, ...patch });
function post(frame: HTMLIFrameElement, data: object, source: unknown = frame.contentWindow) {
  act(() => { window.dispatchEvent(new MessageEvent('message', { data, source: source as MessageEventSource })); });
}

/** The previews on the page have loaded (jsdom runs no frame): a check waits for those that have not (turns.ts). */
function previewsLoaded() {
  for (const f of document.querySelectorAll('iframe')) post(f, { li: nonceOf(f), kind: 'ready', ...report() });
}

// PREVIEW-START: jsdom knows neither sandbox nor size, so here the order alone; the rest is in e2e/preview-isolation.spec.ts.
it('a preview\'s frame comes into the page closed and empty, and is given its page then: at first, when it runs again, and at a check', async () => {
  const own = [Node.prototype, Element.prototype, HTMLIFrameElement.prototype].map(of => [of, Object.getOwnPropertyDescriptors(of)] as const);
  try {
    recordFrames();
    render(<WebExerciseBox exercise={{ ...greetExercise(), variants: undefined }} run={runFrameJob as unknown as WebRunner}/>);
    fireEvent.click(screen.getByRole('button', { name: '執行' }));
    previewsLoaded();
    const cancel = new AbortController(), ran = expect(runFrameJob({ sandbox: WEB_SANDBOX, srcdoc: '<p>x</p>', nonce: 'n', steps: [], width: 300, height: 200, timeoutMs: 6000, signal: cancel.signal })).rejects.toThrow('cancelled');
    cancel.abort();
    await ran;
    // The frame without a title is the site's own trial (frame-page.ts); it never holds a learner's page.
    const [trial, ...frames] = framesOf().map(f => [f.title, f.sandbox, f.filled, f.given]);
    expect(trial).toEqual(['', null, false, []]);
    expect(frames.map(([title]) => title)).toEqual(['打招呼：頁面預覽', '打招呼：頁面預覽', 'check']);
    expect(frames).toEqual(frames.map(([title]) => [title, WEB_SANDBOX, false, [WEB_SANDBOX]]));
  } finally { for (const [of, was] of own) Object.defineProperties(of, was); }
});

describe('WebExampleView', () => {
  it('shows the files as code and the page in a sandboxed frame that loads the page with no network access', async () => {
    const { container } = render(<WebExampleView example={styledExample()}/>);
    expect(screen.getByRole('heading', { level: 3, name: '加上樣式' })).toBeTruthy();
    expect([...container.querySelectorAll('figcaption')].map(f => f.textContent)).toEqual(['index.html', 'style.css', '瀏覽器裡的結果']);
    expect(container.querySelector('pre')!.textContent).toBe('<p class="note">注意</p>\n<div class="box"></div>');
    const frame = await waitFor(() => { const f = frameOf(container); expect(f).toBeTruthy(); return f; });
    expect(frame.getAttribute('sandbox')).toBe(WEB_SANDBOX);
    expect(frame.title).toBe('加上樣式：頁面預覽');
    const srcdoc = frame.getAttribute('srcdoc')!;
    expect(srcdoc).toContain('<p class="note">注意</p>');
    expect(srcdoc).toContain(".box { width: 120px;");
    expect(srcdoc).toContain("default-src 'none'");
    expect(srcdoc).toContain('LIVE = true');
    // The example's verified statements are listed.
    expect(within(container.querySelector('details ul')!.parentElement as HTMLElement).getAllByRole('listitem').map(li => li.textContent))
      .toEqual(['文字是紅色', '文字是粗體', '盒子連同留白與邊框寬 150px', '盒子連同留白與邊框高 70px']);
  });
  it('shows what its own frame reports (outline, console, title, link and form notes) and ignores every other message', async () => {
    const { container } = render(<WebExampleView example={counterExample()}/>);
    const frame = await waitFor(() => { const f = frameOf(container); expect(f).toBeTruthy(); return f; });
    const nonce = nonceOf(frame);
    expect(screen.getByText('頁面載入後會顯示。')).toBeTruthy();
    // Another window with the right nonce, and the right frame with a wrong nonce, are not believed.
    post(frame, { li: nonce, kind: 'ready', ...report({ title: '假的' }) }, window);
    post(frame, { li: 'wrong', kind: 'ready', ...report({ title: '假的' }) });
    expect(screen.queryByText(/假的/)).toBeNull();
    post(frame, { li: nonce, kind: 'ready', ...report({ title: '計數器', height: 200 }) });
    expect(screen.getByText('分頁標題：計數器')).toBeTruthy();
    expect(container.querySelector('details pre')!.textContent).toBe('html\n  body\n    p.note  "注意"');
    expect(frame.style.height).toBe('202px');
    expect(screen.queryByRole('log')).toBeNull();
    post(frame, { li: nonce, kind: 'update', ...report({ console: [{ kind: 'log', text: 'count 1' }, { kind: 'error', text: 'Uncaught Error: x' }],
      navigations: [{ href: 'https://example.com/a', target: '_blank', text: '外部' }], submissions: [{ form: '<form>', handled: false, method: 'post', action: '/go', data: [['q', '海龜']] }], standards: false }) });
    const log = screen.getByRole('log', { name: '按鈕與事件：主控台輸出' });
    expect([...log.children].map(c => [c.getAttribute('data-kind'), c.textContent])).toEqual([['log', 'count 1'], ['error', '✕ Uncaught Error: x']]);
    expect(screen.getByText(/連結「外部」會前往/).textContent).toBe('連結「外部」會前往 https://example.com/a（target="_blank"）；預覽不會離開這一頁。');
    expect(screen.getByText(/表單送出了/).textContent).toBe('表單送出了（POST /go）：q=海龜；預覽不會真的送出。');
    expect(screen.getByText(/相容模式/)).toBeTruthy();
  });
  it('lists the requests the page made and what it stored, and keeps the stored data for the next run until the learner clears it (W3, W4)', async () => {
    const example = { ...counterExample(), setup: { api: [{ path: '/api/books', body: [] }], storage: { visits: '1' } } };
    const { container } = render(<WebExampleView example={example}/>);
    const first = await waitFor(() => { const f = frameOf(container); expect(f).toBeTruthy(); return f; });
    // The lesson's setup travels in the frame's document.
    expect(first.getAttribute('srcdoc')).toContain('var SETUP = {"api":[{"path":"/api/books","body":[]}],"storage":{"visits":"1"}}');
    expect(screen.queryByRole('list', { name: '按鈕與事件：網路請求' })).toBeNull();
    post(first, { li: nonceOf(first), kind: 'update', ...report({ requests: [{ method: 'GET', path: '/api/books', body: '', status: 200 }, { method: 'POST', path: '/api/wishes', body: '{}', status: 0 },
      { method: 'GET', path: '/api/down', body: '', status: -1 }, { method: 'GET', path: '/nowhere', body: '', status: 404 }], storage: { local: { visits: '2' }, session: { tab: 'a' }, cookies: { lang: 'zh-Hant' } } }) });
    expect(within(screen.getByRole('list', { name: '按鈕與事件：網路請求' })).getAllByRole('listitem').map(li => li.textContent))
      .toEqual(['GET /api/books → 200', 'POST /api/wishes → 等待回應…', 'GET /api/down → 連線失敗', 'GET /nowhere → 404']);
    expect(within(screen.getByRole('list', { name: '按鈕與事件：儲存的資料' })).getAllByRole('listitem').map(li => li.textContent))
      .toEqual(['localStorage visits = 2', 'sessionStorage tab = a', 'Cookie lang = zh-Hant']);
    // Running again is a reload: the next document starts with what the page had stored.
    fireEvent.click(screen.getByText('動手改這個範例'));
    fireEvent.click(screen.getByRole('button', { name: '執行' }));
    const second = await waitFor(() => { const f = frameOf(container); expect(f).not.toBe(first); return f; });
    expect(second.getAttribute('srcdoc')).toContain('"storage":{"visits":"2"},"cookies":{"lang":"zh-Hant"}');
    post(second, { li: nonceOf(second), kind: 'ready', ...report({ storage: { local: { visits: '3' }, session: {}, cookies: { lang: 'zh-Hant' } } }) });
    fireEvent.click(screen.getByRole('button', { name: '清除儲存的資料並重新載入' }));
    const third = await waitFor(() => { const f = frameOf(container); expect(f).not.toBe(second); return f; });
    expect(third.getAttribute('srcdoc')).toContain('"storage":{},"cookies":{}');
  });
  it.each([['tells when it is done scrolling', true], ['does not tell (Safari before 26.2)', false]])('gives the requests of a page that asks again and again a box that scrolls: the newest in view, and never against the learner, also when a line comes while the browser is still scrolling; a browser that %s (STEADY-REQUESTS)', async (_, tells) => {
    const known = Object.getOwnPropertyDescriptor(window, 'onscrollend');
    if (!tells) delete (window as { onscrollend?: unknown }).onscrollend;
    onTestFinished(() => { if (known) Object.defineProperty(window, 'onscrollend', known); });
    expect('onscrollend' in window).toBe(tells);
    const base = counterExample(), asking = { ...base, files: { ...base.files, js: "setInterval(() => fetch('/api/books'), 10000);" } };
    const setup = { api: [{ path: '/api/books', body: [] }] }, name = '按鈕與事件：請求紀錄，可以捲動';
    const view = render(<WebExampleView example={{ ...asking, setup }}/>);
    const frame = await waitFor(() => { const f = frameOf(view.container); expect(f).toBeTruthy(); return f; });
    const LINE = 20, ROOM = 100, ask = (n: number) => post(frame, { li: nonceOf(frame), kind: 'update', ...report({ requests: Array.from({ length: n }, () => ({ method: 'GET', path: '/api/books', body: '', status: 200 })) }) });
    ask(1);
    const box = screen.getByRole('region', { name });
    expect([box.tabIndex, within(box).getAllByRole('listitem').length]).toEqual([0, 1]);
    // jsdom lays nothing out: a line is 20 px, the box shows five, and a place that is set stays within the list, as in a browser.
    let place = 0;
    Object.defineProperties(box, { clientHeight: { value: ROOM }, scrollHeight: { get: () => Math.max(ROOM, box.querySelectorAll('li').length * LINE) },
      scrollTop: { get: () => place, set: (top: number) => { place = Math.max(0, Math.min(top, box.scrollHeight - ROOM)); } } });
    const scrollTo = (top: number) => { place = top; fireEvent.scroll(box); }, left = () => box.scrollHeight - ROOM - box.scrollTop;
    /** The browser has come to `top` and is done. */
    const stop = (top: number) => { scrollTo(top); if (tells) fireEvent(box, new Event('scrollend')); }, end = () => box.scrollHeight - ROOM;
    ask(10); fireEvent.scroll(box);
    expect(left()).toBe(0);
    // Home: an answer and a line come before the browser has begun to scroll, then one on the way.
    fireEvent.keyDown(box, { key: 'Home' });
    ask(11); expect(box.scrollTop).toBe(100);
    scrollTo(40); ask(12); expect(box.scrollTop).toBe(40);
    stop(0); ask(13); expect(box.scrollTop).toBe(0);
    // End: a line comes on the way down, so the place the browser goes to is no longer the end. To set the place now would move the place
    // the browser goes to: the list waits, if the browser tells when it is done.
    fireEvent.keyDown(box, { key: 'End' });
    if (tells) { ask(14); expect(box.scrollTop, 'End is pressed').toBe(0); }
    scrollTo(60); ask(15); expect(box.scrollTop, 'on the way').toBe(tells ? 60 : 200);
    stop(tells ? 160 : 200); expect(left(), 'there').toBe(0);
    fireEvent.scroll(box); ask(16); expect(left(), 'its own move is not the browser scrolling').toBe(0);
    // A browser that does not scroll at all after End will not tell of an end either: the list does not wait for ever.
    fireEvent.scroll(box); fireEvent.keyDown(box, { key: 'Home' }); stop(0); fireEvent.keyDown(box, { key: 'End' }); ask(17);
    await waitFor(() => expect(left(), 'End, and the browser stays').toBe(0));
    ask(16);
    // Scrolling up by wheel or finger stops it too, and reaching the end starts it again.
    fireEvent.scroll(box); stop(120); ask(17); expect(box.scrollTop).toBe(120);
    stop(end()); ask(18); expect(left()).toBe(0);
    // The browser's first step up may be 1 px or less: still at the end by its place, and yet on the way up. By key and by wheel.
    fireEvent.scroll(box); fireEvent.keyDown(box, { key: 'Home' });
    scrollTo(end() - 1); ask(19); expect(box.scrollTop, 'the first step after Home').toBe(259);
    stop(0); ask(20); expect(box.scrollTop).toBe(0);
    stop(end()); ask(21); fireEvent.scroll(box);
    stop(end() - .5); ask(22); expect(box.scrollTop, 'the first step of the wheel').toBe(319.5);
    // The browser tells of the list's own move only after the key.
    stop(end()); ask(23); fireEvent.keyDown(box, { key: 'PageUp' }); fireEvent.scroll(box); ask(24); expect(box.scrollTop, 'its own move is told late').toBe(360);
    // At the end the list may also move up by itself: it got shorter, or Safari let it past its end and it comes back. That is no way up.
    stop(end()); ask(12); scrollTo(end()); ask(13); expect(left(), 'a shorter list').toBe(0);
    fireEvent.scroll(box); scrollTo(175); scrollTo(163); stop(160); ask(14); expect(left(), 'back from past the end').toBe(0);
    view.unmount();
    // A page that asks once, and one with a timer but no server, keep the plain list.
    for (const example of [{ ...base, setup }, asking]) {
      const other = render(<WebExampleView example={example}/>), f = await waitFor(() => { const x = frameOf(other.container); expect(x).toBeTruthy(); return x; });
      post(f, { li: nonceOf(f), kind: 'update', ...report({ requests: [{ method: 'GET', path: '/api/books', body: '', status: 200 }] }) });
      expect(screen.getByRole('list', { name: '按鈕與事件：網路請求' })).toBeTruthy();
      expect(screen.queryByRole('region', { name })).toBeNull();
      other.unmount();
    }
  });
  it('shows the pretend service worker and its caches, carries both into the next run as the next visit, and lets the learner cut the network or start over (W10)', async () => {
    const sw = "self.addEventListener('install', e => e.waitUntil(caches.open('shell-v1').then(c => c.addAll(['/api/menu']))));";
    const base = counterExample();
    const example = { ...base, files: { ...base.files, sw }, setup: { api: [{ path: '/api/menu', body: ['茶'] }] } };
    const { container } = render(<WebExampleView example={example}/>);
    const first = await waitFor(() => { const f = frameOf(container); expect(f).toBeTruthy(); return f; });
    // sw.js is shown as a file of its own and travels in the document as a function (the page's policy allows no eval).
    expect([...container.querySelectorAll('figcaption')].map(f => f.textContent)).toContain('sw.js');
    expect(first.getAttribute('srcdoc')).toContain("__liWorker('current', function (self, caches, fetch, clients, skipWaiting, addEventListener, Response, location, globalThis, window, document, localStorage, sessionStorage, parent, top, alert) {");
    expect(first.getAttribute('srcdoc')).not.toContain('"worker":');
    const panel = () => within(screen.getByRole('list', { name: '按鈕與事件：Service Worker 與快取' })).getAllByRole('listitem').map(li => li.textContent);
    post(first, { li: nonceOf(first), kind: 'ready', ...report() });
    expect(panel()).toEqual(['Service Worker：尚未註冊', '網路：連線中', '快取：還沒有任何快取']);
    // A first visit: the worker is active, the page is not its yet.
    post(first, { li: nonceOf(first), kind: 'update', ...report({ worker: { active: 'activated', waiting: false, installing: false, next: '', controlling: false, offline: false, version: 'current' },
      caches: { 'shell-v1': ['/api/menu'], empty: [] }, kept: { 'shell-v1': { '/api/menu': '["茶"]' }, empty: {} } }) });
    expect(panel()).toEqual(['Service Worker：已啟用；尚未控制這個頁面', '網路：連線中', '快取 shell-v1：/api/menu', '快取 empty：空的']);
    // Cutting the network is a message to the frame; the frame's next report says so.
    const sent: unknown[] = [];
    first.contentWindow!.postMessage = ((data: unknown) => { sent.push(data); }) as typeof window.postMessage;
    const cut = screen.getByRole('button', { name: '切斷網路連線' });
    expect(cut.getAttribute('aria-pressed')).toBe('false');
    fireEvent.click(cut);
    expect(sent).toEqual([{ li: nonceOf(first), kind: 'network', online: false }]);
    post(first, { li: nonceOf(first), kind: 'update', ...report({ worker: { active: 'activated', waiting: false, installing: false, next: '', controlling: false, offline: true, version: 'current' },
      caches: { 'shell-v1': ['/api/menu'] }, kept: { 'shell-v1': { '/api/menu': '["茶"]' } } }) });
    expect(panel()[1]).toBe('網路：離線（每個請求都會失敗）');
    expect(screen.getByRole('button', { name: '恢復網路連線' }).getAttribute('aria-pressed')).toBe('true');
    // Running again is the next visit: the same sw.js is in control from the start, with the caches it left.
    fireEvent.click(screen.getByText('動手改這個範例'));
    fireEvent.click(screen.getByRole('button', { name: '執行' }));
    const second = await waitFor(() => { const f = frameOf(container); expect(f).not.toBe(first); return f; });
    expect(second.getAttribute('srcdoc')).toContain('"caches":{"shell-v1":{"/api/menu":"[\\"茶\\"]"}},"worker":true');
    post(second, { li: nonceOf(second), kind: 'ready', ...report({ worker: { active: 'activated', waiting: false, installing: false, next: '', controlling: true, offline: false, version: 'current' },
      caches: { 'shell-v1': ['/api/menu'] }, kept: { 'shell-v1': { '/api/menu': '["茶"]' } } }) });
    expect(panel()[0]).toBe('Service Worker：已啟用；已控制這個頁面');
    // An edited sw.js is a new version: the worker of the last visit is the older one, and the new one waits beside it.
    fireEvent.change(screen.getByRole('textbox', { name: '按鈕與事件：Service Worker' }), { target: { value: sw + '\n// v2' } });
    fireEvent.click(screen.getByRole('button', { name: '執行' }));
    const third = await waitFor(() => { const f = frameOf(container); expect(f).not.toBe(second); return f; });
    expect(third.getAttribute('srcdoc')).toContain("__liWorker('previous', function (");
    expect(third.getAttribute('srcdoc')).toContain('"worker":"previous"');
    post(third, { li: nonceOf(third), kind: 'update', ...report({ worker: { active: 'activated', waiting: true, installing: false, next: 'installed', controlling: true, offline: false, version: 'previous' },
      caches: { 'shell-v1': ['/api/menu'] }, kept: { 'shell-v1': { '/api/menu': '["茶"]' } } }) });
    expect(panel()[0]).toBe('Service Worker：已啟用；有新版本已安裝、等待中；已控制這個頁面');
    // Run again while the new version still waits: the older worker is still the active one, and the new one waits again.
    fireEvent.click(screen.getByRole('button', { name: '執行' }));
    const fourth = await waitFor(() => { const f = frameOf(container); expect(f).not.toBe(third); return f; });
    expect(fourth.getAttribute('srcdoc')).toContain("__liWorker('previous', function (");
    expect(fourth.getAttribute('srcdoc')).toContain('"worker":"previous"');
    expect(/__liWorker\('previous', function \([^)]*\) \{ "use strict"; ([^\n]*)/.exec(fourth.getAttribute('srcdoc')!)![1]).toBe(sw);
    // The new version took over in this run: from the next run on it is the worker of the earlier visit.
    post(fourth, { li: nonceOf(fourth), kind: 'update', ...report({ worker: { active: 'activated', waiting: false, installing: false, next: '', controlling: true, offline: false, version: 'current' },
      caches: { 'shell-v1': ['/api/menu'] }, kept: { 'shell-v1': { '/api/menu': '["茶"]' } } }) });
    fireEvent.click(screen.getByRole('button', { name: '執行' }));
    const fifth = await waitFor(() => { const f = frameOf(container); expect(f).not.toBe(fourth); return f; });
    expect(fifth.getAttribute('srcdoc')).toContain('"worker":true');
    expect(fifth.getAttribute('srcdoc')).not.toContain("__liWorker('previous'");
    // Starting over: no worker and no caches, as on a first visit (this example's setup stages none).
    post(fifth, { li: nonceOf(fifth), kind: 'ready', ...report({ worker: { active: 'activated', waiting: false, installing: false, next: '', controlling: true, offline: false, version: 'current' }, caches: { 'shell-v1': ['/api/menu'] }, kept: { 'shell-v1': { '/api/menu': '["茶"]' } } }) });
    fireEvent.click(screen.getByRole('button', { name: '移除 Service Worker 與快取並重新載入' }));
    const sixth = await waitFor(() => { const f = frameOf(container); expect(f).not.toBe(fifth); return f; });
    expect(sixth.getAttribute('srcdoc')).not.toContain('"caches":');
    expect(sixth.getAttribute('srcdoc')).not.toContain('"worker":');
    expect(sixth.getAttribute('srcdoc')).not.toContain("__liWorker('previous'");
  });
  it('goes back to the visit the lesson staged when the example has one (W10)', async () => {
    const sw = "self.addEventListener('fetch', () => {});";
    const base = counterExample();
    const example = { ...base, files: { ...base.files, sw }, setup: { worker: { previous: '// v1' }, caches: { 'shell-v1': { '/api/menu': ['舊'] } } } };
    const { container } = render(<WebExampleView example={example}/>);
    const first = await waitFor(() => { const f = frameOf(container); expect(f).toBeTruthy(); return f; });
    expect(first.getAttribute('srcdoc')).toContain('"worker":"previous"');
    // The new version took over and emptied the old cache; the next run would be a plain returning visit.
    post(first, { li: nonceOf(first), kind: 'update', ...report({ worker: { active: 'activated', waiting: false, installing: false, next: '', controlling: true, offline: false, version: 'current' }, caches: { 'shell-v2': [] }, kept: { 'shell-v2': {} } }) });
    fireEvent.click(screen.getByRole('button', { name: '回到一開始的狀態並重新載入' }));
    const second = await waitFor(() => { const f = frameOf(container); expect(f).not.toBe(first); return f; });
    expect(second.getAttribute('srcdoc')).toContain('"caches":{"shell-v1":{"/api/menu":["舊"]}}');
    expect(second.getAttribute('srcdoc')).toContain('"worker":"previous"');
    expect(second.getAttribute('srcdoc')).toContain("__liWorker('previous', function (");
    // Run again while the new version waits: the staged older worker is still the one in control.
    post(second, { li: nonceOf(second), kind: 'update', ...report({ worker: { active: 'activated', waiting: true, installing: false, next: 'installed', controlling: true, offline: false, version: 'previous' }, caches: { 'shell-v1': ['/api/menu'] }, kept: { 'shell-v1': { '/api/menu': '["舊"]' } } }) });
    fireEvent.click(screen.getByText('動手改這個範例'));
    fireEvent.click(screen.getByRole('button', { name: '執行' }));
    const third = await waitFor(() => { const f = frameOf(container); expect(f).not.toBe(second); return f; });
    expect(third.getAttribute('srcdoc')).toContain('"worker":"previous"');
    expect(/__liWorker\('previous', function \([^)]*\) \{ "use strict"; ([^\n]*)/.exec(third.getAttribute('srcdoc')!)![1]).toBe('// v1');
  });
  it('checks and transpiles a script.ts before the page is built, lists what the compiler said, and runs the page all the same (W11)', async () => {
    const asked: string[] = [];
    let fail = false;
    const compile: TsCompiler = async source => {
      asked.push(source);
      if (fail) throw new Error(TS_UNAVAILABLE);
      return { diagnostics: source.includes("'x'") ? [{ line: 1, column: 7, code: 2322, message: "Type 'string' is not assignable to type 'number'." }] : [], probes: [], js: `/* compiled */ ${source.replace(': number', '')}` };
    };
    const base = counterExample();
    const example = { ...base, files: { html: '<p id="out"></p>', ts: 'const n: number = 1;\nconsole.log(n);' } };
    const { container } = render(<WebExampleView example={example} compile={compile}/>);
    // The file is shown under its own name; until the compiler has answered there is no page, and a status says why.
    expect([...container.querySelectorAll('figcaption')].map(f => f.textContent)).toContain('script.ts');
    const status = () => screen.getByRole('status', { name: '按鈕與事件：型別檢查' }).textContent;
    expect(frameOf(container)).toBeNull();
    // As long as the answer 「沒有型別錯誤。」, so that it takes as many lines and the page below stays where it is.
    expect(status()).toBe('正在檢查型別…');
    const first = await waitFor(() => { const f = frameOf(container); expect(f).toBeTruthy(); return f; });
    expect(asked).toEqual([example.files.ts]);
    // The frame gets the JavaScript the compiler made, never the TypeScript.
    expect(first.getAttribute('srcdoc')).toContain('/* compiled */ const n = 1;');
    expect(first.getAttribute('srcdoc')).not.toContain('n: number');
    expect(status()).toBe('沒有型別錯誤。');
    // An edited file is checked as edited; a mistake is listed in the compiler's own words, and the page still runs.
    fireEvent.click(screen.getByText('動手改這個範例'));
    fireEvent.change(screen.getByRole('textbox', { name: '按鈕與事件：TypeScript' }), { target: { value: "const n: number = 'x';" } });
    fireEvent.click(screen.getByRole('button', { name: '執行' }));
    const second = await waitFor(() => { const f = frameOf(container); expect(f).toBeTruthy(); expect(f).not.toBe(first); return f; });
    expect(asked[1]).toBe("const n: number = 'x';");
    expect(second.getAttribute('srcdoc')).toContain("/* compiled */ const n = 'x';");
    expect(within(screen.getByRole('status', { name: '按鈕與事件：型別檢查' })).getAllByRole('listitem').map(li => li.textContent)).toEqual(["第 1 行第 7 個字：TS2322 Type 'string' is not assignable to type 'number'."]);
    // The compiler cannot be had (no connection the first time): no page, and the reason in words.
    fail = true;
    fireEvent.click(screen.getByRole('button', { name: '執行' }));
    await waitFor(() => expect(status()).toBe('無法載入 TypeScript 編譯器（第一次使用需要網路連線）：頁面沒有執行。請確認連線後再按「執行」。'));
    expect(frameOf(container)).toBeNull();
  });
  it('offers the preview at the example\'s widths: the frame is that wide, drawn smaller when its column is narrower (RWD-0)', async () => {
    // Without widths there is nothing to choose.
    const plain = render(<WebExampleView example={styledExample()}/>);
    await waitFor(() => expect(frameOf(plain.container)).toBeTruthy());
    expect(plain.container.querySelector('[role="group"]')).toBeNull();
    expect(frameOf(plain.container).style.width).toBe('');
    plain.unmount();
    // A column 513px wide: jsdom lays nothing out, so the observer is told.
    const original = globalThis.ResizeObserver;
    globalThis.ResizeObserver = class { constructor(private readonly told: ResizeObserverCallback) {} observe() { this.told([{ contentRect: { width: 513 } } as ResizeObserverEntry], this as unknown as ResizeObserver); } unobserve() {} disconnect() {} } as unknown as typeof ResizeObserver;
    try {
      const { container } = render(<WebExampleView example={{ ...styledExample(), widths: [360, 1024] }}/>);
      const frame = await waitFor(() => { const f = frameOf(container); expect(f).toBeTruthy(); return f; });
      post(frame, { li: nonceOf(frame), kind: 'ready', ...report({ height: 198 }) });
      const group = screen.getByRole('group', { name: '加上樣式：預覽寬度' });
      const pressed = () => within(group).getAllByRole('button').map(b => `${b.textContent}:${b.getAttribute('aria-pressed')}`);
      expect(pressed()).toEqual(['360px:true', '1024px:false', '填滿欄位:false']);
      // The page's viewport is 360px wide: the frame's border lies outside it.
      expect([frame.style.width, frame.style.boxSizing, frame.style.transform, frame.style.height]).toEqual(['360px', 'content-box', 'scale(1)', '198px']);
      expect(group.textContent).toContain('頁面寬 360px');
      expect(group.textContent).not.toContain('縮小');
      // 1024px (1026 with its border) in a 513px column: the page is laid out at 1024 and shown at half size; the room is as tall as what is drawn.
      fireEvent.click(within(group).getByRole('button', { name: '1024px' }));
      expect(pressed()).toEqual(['360px:false', '1024px:true', '填滿欄位:false']);
      expect([frame.style.width, frame.style.transform]).toEqual(['1024px', 'scale(0.5)']);
      // The room's height comes from its width by the page's own shape, never more than the page at full size: 513px wide, 100px tall.
      const room = (frame.parentElement as HTMLElement).style, [w, h] = room.aspectRatio.split('/').map(Number);
      expect([513 * h / w, room.maxHeight]).toEqual([100, '200px']);
      expect(group.textContent).toContain('頁面寬 1024px，縮小成 50% 顯示');
      // The same frame: switching the width does not load the page again.
      expect(frameOf(container)).toBe(frame);
      fireEvent.click(within(group).getByRole('button', { name: '填滿欄位' }));
      expect(pressed()).toEqual(['360px:false', '1024px:false', '填滿欄位:true']);
      expect([frame.style.width, frame.style.transform, room.aspectRatio, room.maxHeight]).toEqual(['', '', '', '']);
    } finally { globalThis.ResizeObserver = original; }
  });
  it('lets the learner edit the files and run the page again, then restore the original', async () => {
    const { container } = render(<WebExampleView example={styledExample()}/>);
    const first = await waitFor(() => { const f = frameOf(container); expect(f).toBeTruthy(); return f; });
    const html = screen.getByRole('textbox', { name: '加上樣式：HTML' }) as HTMLTextAreaElement, css = screen.getByRole('textbox', { name: '加上樣式：CSS' }) as HTMLTextAreaElement;
    expect(html.value).toBe(styledExample().files.html);
    expect(html.getAttribute('spellcheck')).toBe('false');
    expect(html.getAttribute('autocapitalize')).toBe('off');
    fireEvent.change(css, { target: { value: '.note { color: blue; }' } });
    // Typing alone does not reload the page.
    expect(frameOf(container)).toBe(first);
    expect(first.getAttribute('srcdoc')).not.toContain('color: blue');
    fireEvent.click(screen.getByRole('button', { name: '執行' }));
    const second = await waitFor(() => { const f = frameOf(container); expect(f.getAttribute('srcdoc')).toContain('.note { color: blue; }'); return f; });
    expect(nonceOf(second)).not.toBe(nonceOf(first));
    fireEvent.click(screen.getByRole('button', { name: '還原' }));
    await waitFor(() => expect(frameOf(container).getAttribute('srcdoc')).toContain('.note { color: red;'));
    expect(css.value).toBe(styledExample().files.css);
  });
});

describe('WebExerciseBox', () => {
  const result = (oks: boolean[], extra: Partial<WebRun> = {}): WebRun => ({ ...report(), results: oks.map(ok => ok ? { ok } : { ok, actual: '0' }), ...extra });
  it('shows the fixed files, a labelled editor for each file to complete, and every step of the check before it runs', () => {
    const { container } = render(<WebExerciseBox exercise={greetExercise()} run={() => Promise.resolve(result([]))}/>);
    expect(container.querySelector('figcaption')!.textContent).toBe('index.html（固定，不能修改）');
    const editor = screen.getByRole('textbox', { name: '打招呼：JavaScript' }) as HTMLTextAreaElement;
    expect(editor.value).toBe(greetExercise().starter.js);
    expect(screen.getByLabelText(/script\.js/)).toBe(editor);
    expect(screen.queryByRole('textbox', { name: '打招呼：HTML' })).toBeNull();
    const steps = within(screen.getByRole('list', { name: '檢查的步驟' })).getAllByRole('listitem').map(li => li.textContent);
    expect(steps).toEqual(['檢查：按下之前是空的', '操作：點擊 #go', '檢查：按下之後向輸入框裡的名字打招呼', '操作：在 #name 輸入「阿明」', '操作：點擊 #go', '檢查：改了名字再按，招呼跟著改']);
    expect(screen.getByText('「檢查」會把你目前的檔案載入一份全新的頁面（寬 600px、高 400px），依序做下面的事，只看結果，不看寫法。')).toBeTruthy();
    expect(screen.getByText('隱藏的檢查：換一份頁面資料（另一個預設名字）再做一次，只顯示通過與否。')).toBeTruthy();
  });
  it('a hidden check that timed out is not finished, says why, and the exercise has not passed', async () => {
    let n = 0;
    const run: WebRunner = () => n++ === 0 ? Promise.resolve(result([true, true, true, true, true, true])) : Promise.reject(new Error('timeout'));
    render(<WebExerciseBox exercise={greetExercise()} run={run}/>);
    previewsLoaded();
    fireEvent.click(screen.getByRole('button', { name: '檢查' }));
    const verdict = await screen.findByText('沒有檢查完：1 項還沒有結果，不算通過。');
    expect(verdict.getAttribute('data-ok')).toBeNull();
    expect(screen.queryByText(/全部通過|未通過/)).toBeNull();
    const hidden = screen.getByText(/^沒有檢查完：隱藏的檢查：換一份頁面資料（另一個預設名字）/).closest('li')!;
    expect(hidden.getAttribute('data-ok')).toBeNull();
    expect(hidden.textContent).toBe(`沒有檢查完：隱藏的檢查：換一份頁面資料（另一個預設名字）再做一次，只顯示通過與否。　${HIDDEN_TIMEOUT_MESSAGE}`);
  });
  it('a check that fails and one that is not finished are told apart', async () => {
    let n = 0;
    const run: WebRunner = () => n++ === 0 ? Promise.resolve(result([true, true, false, true, true, true])) : Promise.reject(new Error('timeout'));
    render(<WebExerciseBox exercise={greetExercise()} run={run}/>);
    previewsLoaded();
    fireEvent.click(screen.getByRole('button', { name: '檢查' }));
    expect((await screen.findByText(/^還沒通過/)).getAttribute('data-ok')).toBe('false');
    expect(screen.getByText('還沒通過：1 項未通過，1 項沒有檢查完。')).toBeTruthy();
  });
  it('a page that did not finish in time shows every check as not finished, none as passed or failed', async () => {
    render(<WebExerciseBox exercise={greetExercise()} run={() => Promise.reject(new Error('timeout'))}/>);
    previewsLoaded();
    fireEvent.click(screen.getByRole('button', { name: '檢查' }));
    await screen.findByText('沒有檢查完：4 項還沒有結果，不算通過。');
    const items = within(screen.getByRole('list', { name: '檢查的步驟' })).getAllByRole('listitem').filter(li => li.getAttribute('data-step') === 'check');
    expect(items).toHaveLength(3);
    for (const li of items) { expect(li.getAttribute('data-ok')).toBeNull(); expect(li.textContent).toMatch(/^沒有檢查完：.*頁面沒有在 6 秒內完成載入與檢查/); }
    expect(screen.queryByText(/全部通過|還沒通過|^通過|^未通過/)).toBeNull();
  });
  it('a check stops the previews that are loading, says it is under way, keeps the focus, and the previews start over after it', async () => {
    const started: string[] = [];
    let answer!: (r: WebRun) => void;
    const run: WebRunner = () => { started.push('run'); return started.length === 1 ? new Promise<WebRun>(r => { answer = r; }) : Promise.resolve(result([true, true])); };
    const { container } = render(<><WebExampleView example={styledExample()}/><WebExerciseBox exercise={greetExercise()} run={run}/></>);
    const frames = () => [...container.querySelectorAll('iframe')] as HTMLIFrameElement[];
    expect(frames()).toHaveLength(2);
    const check = screen.getByRole('button', { name: '檢查' }), heights = frames().map(f => f.style.height);
    check.focus(); fireEvent.click(check);
    await act(async () => {});
    // Both previews were still loading: their frames are gone, and the check runs. Their room is kept, so nothing moves.
    expect([started, check.textContent, check.getAttribute('aria-disabled'), frames().length]).toEqual([['run'], '檢查中…', 'true', 0]);
    // Each says why it is empty, to a screen reader too.
    const paused = () => screen.queryAllByText('正在檢查答案，這個預覽先暫停，檢查完會自動載入。');
    expect(paused().map(x => [x.parentElement!.style.height, x.closest('[aria-hidden="true"]')])).toEqual(heights.map(h => [h, null]));
    expect(document.activeElement).toBe(check);
    // The example is run again while the check runs: its new frame waits.
    fireEvent.click(within(container.querySelector('article, section, div')!.parentElement!).getAllByRole('button', { name: '執行' })[0]);
    const during = frames().length;
    await act(async () => { answer(result([true, true, true, true, true, true])); });
    await screen.findByText('全部通過。');
    expect(during).toBe(0);
    expect([frames().length, paused().length]).toEqual([2, 0]);
    expect(document.activeElement).toBe(check);
  });
  it.each([
    ['passes', () => Promise.resolve(result([true, true, true, true, true, true])), /^全部通過。$/],
    ['does not pass', () => Promise.resolve(result([false, true, true, true, true, true])), /^還沒通過：/],
    ['runs out of time', () => Promise.reject(new Error('timeout')), /^沒有檢查完：/],
    ['throws', () => { throw new TypeError('broken'); }, /^沒有檢查完：/],
  ] as [string, WebRunner, RegExp][])('a preview that a check stopped loads to the end after a check that %s, pressed once or twice', async (_, run, verdict) => {
    const complained = vi.spyOn(console, 'error').mockImplementation(() => {});
    const { container } = render(<><WebExampleView example={styledExample()}/><WebExerciseBox exercise={greetExercise()} run={run}/></>);
    const frames = () => [...container.querySelectorAll('iframe')] as HTMLIFrameElement[], check = screen.getByRole('button', { name: '檢查' });
    const outlines = () => [...container.querySelectorAll('details pre')].filter(x => x.textContent!.includes('注意')).length;
    expect([frames().length, outlines()]).toEqual([2, 0]);
    check.focus(); fireEvent.click(check); fireEvent.click(check);
    expect((await screen.findAllByText(verdict)).length).toBeGreaterThan(0);
    await waitFor(() => expect(frames()).toHaveLength(2));
    expect(screen.queryByText(/這個預覽先暫停/)).toBeNull();
    previewsLoaded();
    expect(outlines()).toBe(2);
    // And nothing is left in the queue: the next check runs, and they come back again.
    for (const b of screen.getAllByRole('button', { name: '執行' })) fireEvent.click(b);
    fireEvent.click(check);
    await waitFor(() => expect([check.textContent, frames().length]).toEqual(['檢查', 2]));
    expect(document.activeElement).toBe(check);
    expect(complained).not.toHaveBeenCalled();
    complained.mockRestore();
  });
  it('what the compiler says of another page while a check runs is taken in when the check is done, not beside it', async () => {
    let checked!: (r: WebRun) => void, compiled!: () => void;
    const run: WebRunner = () => new Promise<WebRun>(r => { checked = r; });
    const compile: TsCompiler = () => new Promise(r => { compiled = () => r({ diagnostics: [], probes: [], js: 'const total = 450;\n' }); });
    const example = { ...styledExample(), files: { ...styledExample().files, ts: 'const total: number = 450;\n' } };
    const { container } = render(<><WebExampleView example={example} compile={compile}/><WebExerciseBox exercise={{ ...greetExercise(), variants: [] }} run={run}/></>);
    previewsLoaded();
    fireEvent.click(screen.getByRole('button', { name: '檢查' }));
    const types = screen.getByRole('status', { name: '加上樣式：型別檢查' }), pages = () => container.querySelectorAll('iframe').length;
    await act(async () => { compiled(); });
    expect(types.textContent).toContain('正在檢查型別…');
    expect(pages()).toBe(1);
    await act(async () => { checked(result([true, true, true, true, true, true])); });
    expect(await screen.findByText('全部通過。')).toBeTruthy();
    expect(types.textContent).toBe('沒有型別錯誤。');
    expect(pages()).toBe(2);
  });
  it('a learner who leaves the lesson while it is checked, or while a check waits for another, does not leave the next lesson\'s previews waiting', async () => {
    const started: string[] = [], never: WebRunner = () => { started.push('run'); return new Promise(() => {}); };
    const first = render(<><WebExerciseBox exercise={greetExercise()} run={never}/><WebExerciseBox exercise={{ ...greetExercise(), id: 'second' }} run={never}/></>);
    for (const check of screen.getAllByRole('button', { name: '檢查' })) fireEvent.click(check);
    await act(async () => {});
    expect(started).toHaveLength(1);
    first.unmount();
    const second = render(<WebExampleView example={styledExample()}/>);
    expect(frameOf(second.container)).toBeTruthy();
  });
  it('the preview shows the checked answer once the check is done, unless the learner has run or reset the page since', async () => {
    let answer!: (r: WebRun) => void, n = 0;
    const run: WebRunner = () => n++ % 2 === 0 ? new Promise<WebRun>(r => { answer = r; }) : Promise.resolve(result([true, true]));
    const { container } = render(<WebExerciseBox exercise={greetExercise()} run={run}/>);
    const ready = () => { const f = frameOf(container); post(f, { li: nonceOf(f), kind: 'ready', ...report() }); };
    const doc = () => frameOf(container).getAttribute('srcdoc')!, write = (value: string) => fireEvent.change(screen.getByRole('textbox', { name: '打招呼：JavaScript' }), { target: { value } });
    ready(); write('attempt();');
    fireEvent.click(screen.getByRole('button', { name: '檢查' }));
    await waitFor(() => expect(n).toBe(1));
    expect(doc()).not.toContain('attempt();');
    await act(async () => { answer(result([true, true, true, true, true, true])); });
    await screen.findByText('全部通過。');
    expect(doc()).toContain('attempt();');
    ready();
    fireEvent.click(screen.getByRole('button', { name: '檢查' }));
    await waitFor(() => expect(n).toBe(3));
    fireEvent.click(screen.getByRole('button', { name: '重設' }));
    await act(async () => { answer(result([true, true, true, true, true, true])); });
    await waitFor(() => expect(screen.getByRole('button', { name: '檢查' }).getAttribute('aria-disabled')).toBeNull());
    expect(doc()).not.toContain('attempt();');
  });
  it('checks the edited files with the runner and announces each result, what was found, and the hidden check', async () => {
    const pages: Parameters<WebRunner>[0][] = [];
    const run: WebRunner = page => { pages.push(page); return Promise.resolve(pages.length === 1 ? result([true, true, false, true, true, true], { console: [{ kind: 'error', text: 'Uncaught TypeError: x' }] }) : result([true, false])); };
    const { container } = render(<WebExerciseBox exercise={greetExercise()} run={run}/>);
    previewsLoaded();
    fireEvent.change(screen.getByRole('textbox', { name: '打招呼：JavaScript' }), { target: { value: 'attempt();' } });
    fireEvent.click(screen.getByRole('button', { name: '檢查' }));
    const verdict = await screen.findByText(/還沒通過：2 項未通過。/);
    expect(verdict.closest('[aria-live="polite"]')).toBeTruthy();
    expect(pages.map(p => [p.files.js, p.files.html.includes('小安'), p.files.html.includes('海龜'), p.viewport])).toEqual([['attempt();', true, false, { width: 600, height: 400 }], ['attempt();', false, true, { width: 600, height: 400 }]]);
    const items = within(screen.getByRole('list', { name: '檢查的步驟' })).getAllByRole('listitem');
    expect(items.map(li => [li.getAttribute('data-ok'), li.textContent])).toEqual([
      ['true', '通過：按下之前是空的'], [null, '操作：點擊 #go'], ['false', '未通過：按下之後向輸入框裡的名字打招呼　#hello 目前的文字是「0」。'],
      [null, '操作：在 #name 輸入「阿明」'], [null, '操作：點擊 #go'], ['true', '通過：改了名字再按，招呼跟著改']]);
    expect(screen.getByText('未通過：隱藏的檢查：換一份頁面資料（另一個預設名字）再做一次，只顯示通過與否。').closest('li')!.getAttribute('data-ok')).toBe('false');
    expect(screen.getByText(/檢查用的頁面在主控台有錯誤/).textContent).toBe('檢查用的頁面在主控台有錯誤：Uncaught TypeError: x');
    // The preview shows the checked files too.
    expect(frameOf(container).getAttribute('srcdoc')).toContain('attempt();');
    // Editing after a check clears its result.
    fireEvent.change(screen.getByRole('textbox', { name: '打招呼：JavaScript' }), { target: { value: 'again();' } });
    expect(screen.queryByText(/還沒通過/)).toBeNull();
  });
  it('announces a pass, keeps Check focusable while it runs, and drops a result that an edit made stale', async () => {
    let finish: (r: WebRun) => void = () => {};
    const run: WebRunner = () => new Promise(resolve => { finish = resolve; });
    render(<WebExerciseBox exercise={headingExercise()} run={run}/>);
    previewsLoaded();
    const check = screen.getByRole('button', { name: '檢查' });
    check.focus();
    fireEvent.click(check);
    const busy = await screen.findByRole('button', { name: '檢查中…' });
    expect(busy).toBe(check);
    expect(busy.getAttribute('aria-disabled')).toBe('true');
    expect((busy as HTMLButtonElement).disabled).toBe(false);
    expect(document.activeElement).toBe(check);
    await act(async () => { finish(result([true, true, true])); });
    expect(await screen.findByText('全部通過。')).toBeTruthy();
    // A second check, edited while it runs: it is stopped, and its result is not shown.
    previewsLoaded();
    fireEvent.click(screen.getByRole('button', { name: '檢查' }));
    await screen.findByRole('button', { name: '檢查中…' });
    fireEvent.change(screen.getByRole('textbox', { name: '加上主標題：HTML' }), { target: { value: '<h2>x</h2>' } });
    await act(async () => { finish(result([true, true, true])); });
    await screen.findByRole('button', { name: '檢查' });
    expect(screen.queryByText('全部通過。')).toBeNull();
  });
  describe('a check that the learner overtakes', () => {
    /** An exercise beside an example whose preview is still loading, and a runner that answers when told. */
    const setting = (exercise = greetExercise()) => {
      const asked: { page: Parameters<WebRunner>[0]; answer: (oks: boolean[]) => Promise<void> }[] = [];
      const run: WebRunner = page => new Promise(resolve => { asked.push({ page, answer: async oks => { await act(async () => resolve(result(oks))); } }); });
      const view = render(<><WebExampleView example={styledExample()}/><WebExerciseBox exercise={exercise} run={run}/></>);
      const check = screen.getByRole('button', { name: '檢查' }) as HTMLButtonElement, editor = screen.getByRole('textbox', { name: '打招呼：JavaScript' }) as HTMLTextAreaElement;
      return { asked, ...view, check, editor, previews: () => view.container.querySelectorAll('iframe').length, verdict: () => screen.queryByText(/^(全部通過。|還沒通過：.*|沒有檢查完：.*)$/)?.textContent };
    };
    const single = () => ({ ...greetExercise(), variants: [] });
    const all = (ok: boolean) => greetExercise().steps.map(() => ok);
    it('runs once for two presses that come together', async () => {
      const { asked, check } = setting(single());
      act(() => { check.click(); check.click(); });
      await act(async () => {});
      expect(asked).toHaveLength(1);
      await asked[0].answer(all(true));
      expect([asked.length, check.textContent]).toEqual([1, '檢查']);
    });
    it.each([['before', [0, 1]], ['after', [1, 0]]] as const)('is stopped by an edit; the answer is checked anew on the next press, and the old result, %s the new one, is dropped', async (_, order) => {
      const { asked, check, editor, previews, verdict } = setting(single());
      fireEvent.change(editor, { target: { value: 'first();' } });
      editor.focus(); fireEvent.click(check);
      expect([asked.length, previews(), check.textContent]).toEqual([1, 0, '檢查中…']);
      fireEvent.change(editor, { target: { value: 'second();' } });
      // At once: the frame is told to go, the button is ready, the previews are back, and the learner is where they were.
      expect([asked[0].page.signal?.aborted, check.textContent, check.getAttribute('aria-disabled'), previews(), verdict()]).toEqual([true, '檢查', null, 2, undefined]);
      expect([document.activeElement, editor.value]).toEqual([editor, 'second();']);
      fireEvent.click(check);
      expect([asked.length, asked[1].page.files.js, asked[1].page.signal?.aborted]).toEqual([2, 'second();', false]);
      for (const i of order) {
        await asked[i].answer(all(i === 0));
        // The first answer passes, the second does not: what is shown is never the first's.
        expect(verdict() ?? '').not.toContain('全部通過');
      }
      expect(verdict()).toMatch(/^還沒通過：/);
      expect([asked.length, check.textContent, previews(), editor.value]).toEqual([2, '檢查', 2, 'second();']);
    });
    it('is stopped by 「重設」, also when nothing was edited: no verdict follows, and the previews are back', async () => {
      const { asked, check, editor, previews, verdict } = setting(single());
      fireEvent.click(check);
      fireEvent.click(screen.getByRole('button', { name: '重設' }));
      expect([asked[0].page.signal?.aborted, check.textContent, previews()]).toEqual([true, '檢查', 2]);
      await asked[0].answer(all(true));
      expect([verdict(), editor.value]).toEqual([undefined, greetExercise().starter.js]);
      previewsLoaded();
      expect(screen.queryByText(/這個預覽先暫停/)).toBeNull();
    });
    it('is stopped when the learner leaves the lesson: none of its other runs starts, and the next lesson\'s previews load', async () => {
      const { asked, check, unmount } = setting();
      expect(greetExercise().variants!.length).toBeGreaterThan(0);
      fireEvent.click(check);
      unmount();
      expect(asked[0].page.signal?.aborted).toBe(true);
      const next = render(<WebExampleView example={styledExample()}/>);
      expect(next.container.querySelectorAll('iframe')).toHaveLength(1);
      await asked[0].answer(all(true));
      expect(asked).toHaveLength(1);
    });
    it('takes its frame off the page at once, and rejects', async () => {
      const cancel = new AbortController(), job = { sandbox: 'allow-scripts', srcdoc: '<p>x</p>', nonce: 'n', steps: [], width: 300, height: 200, timeoutMs: 6000 };
      const ran = runFrameJob({ ...job, signal: cancel.signal });
      const said = expect(ran).rejects.toThrow('cancelled');
      expect(document.querySelectorAll('iframe[title="check"]')).toHaveLength(1);
      cancel.abort();
      expect(document.querySelectorAll('iframe')).toHaveLength(0);
      await said;
      // One asked for afterwards is never made.
      await expect(runFrameJob({ ...job, signal: cancel.signal })).rejects.toThrow('cancelled');
      expect(document.querySelectorAll('iframe')).toHaveLength(0);
    });
    it('that runs out of time after it was overtaken says nothing either', async () => {
      const failed: ((x: Error) => void)[] = [], run: WebRunner = () => new Promise((_, reject) => { failed.push(reject); });
      render(<WebExerciseBox exercise={single()} run={run}/>);
      const check = screen.getByRole('button', { name: '檢查' });
      fireEvent.click(check);
      fireEvent.change(screen.getByRole('textbox', { name: '打招呼：JavaScript' }), { target: { value: 'second();' } });
      fireEvent.click(check);
      await act(async () => failed[0](new Error('timeout')));
      expect([screen.queryByText(/沒有檢查完/), check.textContent]).toEqual([null, '檢查中…']);
      await act(async () => failed[1](new Error('timeout')));
      expect(screen.getAllByText(/沒有檢查完/).length).toBeGreaterThan(0);
      expect(screen.queryByText(/全部通過|還沒通過/)).toBeNull();
    });
  });
  it('lists a resize as a step and offers its preview at the exercise\'s widths (RWD-0)', () => {
    const exercise = headingExercise();
    render(<WebExerciseBox exercise={{ ...exercise, widths: [360, 768], steps: [...exercise.steps, { do: 'resize', width: 1024, height: 700 }, { do: 'resize', width: 360 }] }}/>);
    const group = screen.getByRole('group', { name: `${exercise.title}：預覽寬度` });
    expect(within(group).getAllByRole('button').map(b => b.textContent)).toEqual(['360px', '768px', '填滿欄位']);
    const steps = screen.getAllByRole('listitem').map(li => li.textContent);
    expect(steps.filter(t => t?.includes('把頁面的寬度改成'))).toEqual(['操作：把頁面的寬度改成 1024px、高度 700px', '操作：把頁面的寬度改成 360px']);
  });
  it('resets the files to the starter and says so', async () => {
    const { container } = render(<WebExerciseBox exercise={headingExercise()} run={() => Promise.resolve(result([false, false, true]))}/>);
    const editor = screen.getByRole('textbox', { name: '加上主標題：HTML' }) as HTMLTextAreaElement;
    fireEvent.change(editor, { target: { value: '<h1>x</h1>' } });
    fireEvent.click(screen.getByRole('button', { name: '執行' }));
    await waitFor(() => expect(frameOf(container).getAttribute('srcdoc')).toContain('<h1>x</h1>'));
    fireEvent.click(screen.getByRole('button', { name: '重設' }));
    expect(editor.value).toBe(headingExercise().starter.html);
    expect(screen.getByText('已重設：檔案回到練習開始時的內容。')).toBeTruthy();
    await waitFor(() => expect(frameOf(container).getAttribute('srcdoc')).toContain('<p>我的網站</p>'));
  });
});

describe('WebSolution', () => {
  it('shows the reference solution\'s files as code', () => {
    const { container } = render(<WebSolution exercise={greetExercise()}/>);
    expect(container.querySelector('figcaption')!.textContent).toBe('script.js');
    expect(container.querySelector('pre')!.textContent).toBe(greetExercise().solution.js);
  });
});

describe('pages with modules (FE-2: W12)', () => {
  const html = '<div id="root"></div>\n<script type="module" src="main.tsx"></script>';
  const modules = { 'App.tsx': 'export default function App() {\n  return <p>hi</p>;\n}', 'main.tsx': "import { createRoot } from 'react-dom/client';\nimport App from './App';\ncreateRoot(document.getElementById('root')!).render(<App />);" };
  const example = { ...counterExample(), title: '元件', files: { html, modules } };
  /** A module compiler that says what it was asked and answers with each module "compiled". */
  const fakeTools = (diagnostics: TsDiagnostic[] = [], runtime = async (): Promise<Record<string, string>> => ({ react: '/* react */' })) => {
    const asked: Record<string, string>[] = [], loads: number[] = [];
    // The module support the lesson page loads lazily, with a compiler and React's files that say what they were asked.
    const support = moduleSupport({
      compile: async mods => { asked.push(mods); return { diagnostics, probes: [], modules: Object.fromEntries(Object.entries(mods).map(([n, t]) => [n, { js: `/* ${n} compiled */ ${t.includes('<') ? 'require("react/jsx-runtime");' : ''}`, lines: [1] }])) }; },
      runtime: async () => { loads.push(1); return runtime(); },
    });
    const tools: WebModulesLoader = async () => support;
    return { tools, asked, loads };
  };
  const neverTs: TsCompiler = async () => { throw new Error('a module page asks no script.ts question'); };
  it('shows each module under its name and gives each its own editor, labelled by the file, in the order the lesson gives them', async () => {
    const { tools } = fakeTools();
    const { container } = render(<WebExampleView example={example} compile={neverTs} modules={tools}/>);
    expect([...container.querySelectorAll('figcaption')].map(f => f.textContent).slice(0, 3)).toEqual(['index.html', 'App.tsx', 'main.tsx']);
    fireEvent.click(screen.getByText('動手改這個範例'));
    expect(screen.getAllByRole('textbox').map(t => t.getAttribute('aria-label'))).toEqual(['元件：HTML', '元件：App.tsx', '元件：main.tsx']);
    const app = screen.getByRole('textbox', { name: '元件：App.tsx' }) as HTMLTextAreaElement;
    expect(app.value).toBe(modules['App.tsx']);
    expect(screen.getByLabelText(/^App\.tsx/)).toBe(app);
    expect(app.closest('div')!.querySelector('label')!.textContent).toBe('App.tsxTSX');
    await waitFor(() => expect(frameOf(container)).toBeTruthy());
  });
  it('checks the modules, loads React only for modules that use it, and runs the page with the compiled modules; an edit is checked as edited', async () => {
    const { tools, asked, loads } = fakeTools();
    const { container } = render(<WebExampleView example={example} compile={neverTs} modules={tools}/>);
    const status = () => screen.getByRole('status', { name: '元件：型別檢查' }).textContent;
    const first = await waitFor(() => { const f = frameOf(container); expect(f).toBeTruthy(); return f; });
    expect(asked).toEqual([modules]);
    expect(loads).toEqual([1]);
    const srcdoc = first.getAttribute('srcdoc')!;
    expect(srcdoc).toContain('__liModule("App.tsx", function (require, module, exports) {\n/* App.tsx compiled */');
    expect(srcdoc).toContain('__liModule("react", function (require, module, exports, process) {\n/* react */');
    expect(srcdoc).toContain(`<script type="module" data-file="main.tsx">${FIRST_IN_MODULE}__liBoot("main.tsx");</script>`);
    expect(srcdoc).not.toContain('<p>hi</p>');
    expect(status()).toBe('沒有型別錯誤。');
    expect(screen.getByText(/TypeScript 編譯器的檢查/).textContent).toBe('TypeScript 編譯器的檢查（頁面的模組；頁面執行的是轉譯出來的 JavaScript）');
    fireEvent.click(screen.getByText('動手改這個範例'));
    fireEvent.change(screen.getByRole('textbox', { name: '元件：App.tsx' }), { target: { value: 'export const x = 1;' } });
    fireEvent.click(screen.getByRole('button', { name: '執行' }));
    await waitFor(() => expect(asked).toHaveLength(2));
    expect(asked[1]).toEqual({ ...modules, 'App.tsx': 'export const x = 1;' });
    await waitFor(() => expect(frameOf(container).getAttribute('srcdoc')).toContain('/* App.tsx compiled */ \n'));
  });
  it('lists what the compiler found with the file, line, column, code and message; says so when what a module page needs cannot be loaded', async () => {
    const { tools } = fakeTools([{ file: 'App.tsx', line: 6, column: 5, code: 2741, message: "Property 'name' is missing in type '{}' but required in type 'Props'." }, { line: 0, column: 0, code: 6053, message: 'lib.d.ts: x' }]);
    render(<WebExampleView example={example} compile={neverTs} modules={tools}/>);
    const panel = await screen.findByRole('status', { name: '元件：型別檢查' });
    await waitFor(() => expect(within(panel).getAllByRole('listitem').map(li => li.textContent)).toEqual([
      "App.tsx 第 6 行第 5 個字：TS2741 Property 'name' is missing in type '{}' but required in type 'Props'.", 'TS6053 lib.d.ts: x']));
    cleanup();
    const failing = fakeTools([], () => Promise.reject(new Error(TS_UNAVAILABLE)));
    render(<WebExampleView example={example} compile={neverTs} modules={failing.tools}/>);
    await waitFor(() => expect(screen.getByRole('status', { name: '元件：型別檢查' }).textContent).toBe('無法載入 TypeScript 編譯器（第一次使用需要網路連線）：頁面沒有執行。請確認連線後再按「執行」。'));
    expect(document.querySelector('iframe')).toBeNull();
  });
  it('an exercise shows its fixed modules as code and an editor for each module to complete, and checks the edited modules', async () => {
    const pages: Parameters<WebRunner>[0][] = [];
    const run: WebRunner = page => { pages.push(page); return Promise.resolve({ ...report(), results: [{ ok: true }] }); };
    const exercise: WebExercise = { ...greetExercise(), title: '計數器', fixed: { html, modules: { 'main.tsx': modules['main.tsx'] } }, starter: { modules: { 'App.tsx': 'start' } }, solution: { modules: { 'App.tsx': 'done' } },
      steps: [{ check: 'count', selector: 'p', count: 1, label: 'p' }], mistakes: [{ files: { modules: { 'App.tsx': 'x' } }, why: 'w' }], variants: [] };
    const { tools } = fakeTools();
    const { container } = render(<WebExerciseBox exercise={exercise} run={run} compile={neverTs} modules={tools}/>);
    expect([...container.querySelectorAll('figcaption')].map(f => f.textContent).slice(0, 2)).toEqual(['index.html（固定，不能修改）', 'main.tsx（固定，不能修改）']);
    expect(screen.getAllByRole('textbox').map(t => t.getAttribute('aria-label'))).toEqual(['計數器：App.tsx']);
    fireEvent.change(screen.getByRole('textbox', { name: '計數器：App.tsx' }), { target: { value: 'mine' } });
    fireEvent.click(screen.getByRole('button', { name: '檢查' }));
    await screen.findByText('全部通過。');
    expect(pages.map(p => p.files.modules)).toEqual([{ 'main.tsx': modules['main.tsx'], 'App.tsx': 'mine' }]);
    cleanup();
    const solution = render(<WebSolution exercise={exercise}/>);
    expect([...solution.container.querySelectorAll('figcaption')].map(f => f.textContent)).toEqual(['App.tsx']);
    expect(solution.container.querySelector('pre')!.textContent).toBe('done');
  });
});

describe('a request canceled by an AbortSignal (FE-3)', () => {
  it('is listed as canceled, not as a failed connection', async () => {
    const { container } = render(<WebExampleView example={{ ...counterExample(), setup: { api: [{ path: '/api/items', body: [] }] } }}/>);
    const frame = await waitFor(() => { const f = frameOf(container); expect(f).toBeTruthy(); return f; });
    post(frame, { li: nonceOf(frame), kind: 'update', ...report({ requests: [{ method: 'GET', path: '/api/items?c=fruit', body: '', status: -2 }, { method: 'GET', path: '/api/items?c=veg', body: '', status: 200 }, { method: 'GET', path: '/api/down', body: '', status: -1 }] }) });
    expect(within(screen.getByRole('list', { name: '按鈕與事件：網路請求' })).getAllByRole('listitem').map(li => li.textContent))
      .toEqual(['GET /api/items?c=fruit → 已取消', 'GET /api/items?c=veg → 200', 'GET /api/down → 連線失敗']);
  });
});

describe('pages with test files (FE-3: W13)', () => {
  const modules = { 'sum.ts': 'export const sum = (a: number, b: number) => a + b;', 'sum.test.ts': "import { expect, it } from 'vitest';\nimport { sum } from './sum';\nit('adds', () => { expect(sum(1, 2)).toBe(3); });" };
  const example = { ...counterExample(), title: '加法', files: { html: '', modules } };
  const tests: WebTestReport = { files: [
    { file: 'sum.test.ts', tests: [{ name: 'sum > adds', state: 'pass' }, { name: 'sum > subtracts', state: 'fail', message: 'AssertionError: expected 1 to be 2 // Object.is equality（sum.test.ts 第 6 行）\nmore' }, { name: 'sum > later', state: 'skip' }] },
    { file: 'broken.test.ts', error: "SyntaxError: Unexpected token ';'", tests: [] }] };
  /** The module support with a compiler that answers at once, and the real test support (the panel), counting its loads. */
  const fakeTools = () => {
    const loads: string[] = [];
    const support = moduleSupport({ compile: async mods => ({ diagnostics: [], probes: [], modules: Object.fromEntries(Object.entries(mods).map(([n, t]) => [n, { js: t, lines: [1] }])) }),
      runtime: async () => ({}), tests: async () => { loads.push('tests'); return TEST_SUPPORT; } });
    return { tools: (async () => support) as WebModulesLoader, loads };
  };
  const neverTs: TsCompiler = async () => { throw new Error('a module page asks no script.ts question'); };
  it('shows the test files as modules, and beside the preview a status region with each test passed, failed or skipped, its message and a summary', async () => {
    const { tools, loads } = fakeTools();
    const { container } = render(<WebExampleView example={example} compile={neverTs} modules={tools}/>);
    // Test files are modules, shown under their names after the page's other files (an empty index.html too).
    expect([...container.querySelectorAll('figcaption')].map(f => f.textContent).slice(0, 3)).toEqual(['index.html', 'sum.ts', 'sum.test.ts']);
    const panel = await screen.findByRole('status', { name: '加法：測試結果' });
    expect(loads).toEqual(['tests']);
    expect(panel.textContent).toBe('正在執行測試…');
    expect(panel.closest('figure')!.querySelector('figcaption')!.textContent).toBe('測試結果（Vitest 與 Testing Library 寫法的教學子集，由本站在預覽的框架裡執行）');
    // The frame's test part is in the preview's document.
    const frame = await waitFor(() => { const f = frameOf(container); expect(f).toBeTruthy(); return f; });
    expect(frame.getAttribute('srcdoc')).toContain(HARNESS_TESTS);
    post(frame, { li: nonceOf(frame), kind: 'ready', ...report(), tests });
    expect(within(panel).getByText('3 個測試：1 個通過、1 個失敗、1 個略過；1 個測試檔無法執行')).toBeTruthy();
    const items = within(panel).getAllByRole('listitem').filter(li => li.closest('ol')!.parentElement!.tagName === 'LI');
    expect(items.map(li => [li.getAttribute('data-state'), li.textContent])).toEqual([
      ['pass', '✓ 通過：sum > adds'], ['fail', '✗ 失敗：sum > subtracts' + 'AssertionError: expected 1 to be 2 // Object.is equality（sum.test.ts 第 6 行）\nmore'], ['skip', '○ 略過：sum > later']]);
    // The marks are decoration: the words say it.
    expect(items[1].querySelector('[aria-hidden]')!.textContent).toBe('✗');
    expect(items[1].querySelector('pre')!.textContent).toBe('AssertionError: expected 1 to be 2 // Object.is equality（sum.test.ts 第 6 行）\nmore');
    expect(within(panel).getByText('broken.test.ts').parentElement!.textContent).toBe("broken.test.ts✗ 無法執行SyntaxError: Unexpected token ';'");
    // 執行 runs the page (and its tests) again: the panel waits for the new frame's report.
    fireEvent.click(screen.getByText('動手改這個範例'));
    fireEvent.change(screen.getByRole('textbox', { name: '加法：sum.ts' }), { target: { value: 'export const sum = (a: number, b: number) => a - b;' } });
    fireEvent.click(screen.getByRole('button', { name: '執行' }));
    const next = await waitFor(() => { const f = frameOf(container); expect(f).toBeTruthy(); expect(f).not.toBe(frame); return f; });
    await waitFor(() => expect(screen.getByRole('status', { name: '加法：測試結果' }).textContent).toBe('正在執行測試…'));
    post(next, { li: nonceOf(next), kind: 'ready', ...report(), tests: { files: [{ file: 'sum.test.ts', tests: [{ name: 'adds', state: 'fail', message: 'm' }] }] } });
    expect(screen.getByRole('status', { name: '加法：測試結果' }).textContent).toBe('1 個測試：0 個通過、1 個失敗sum.test.ts✗ 失敗：addsm');
  });
  it('the panel says a test did not finish, not that it failed, when it ran out of real time', () => {
    const { container } = render(<TEST_SUPPORT.Panel title="加法" report={{ tests: { files: [{ file: 'sum.test.ts', tests: [{ name: 'slow', state: 'fail', late: true, message: 'm' }, { name: 'adds', state: 'pass' }] }] } }}/>);
    expect(screen.getByText('2 個測試：1 個通過、0 個失敗、1 個沒有跑完')).toBeTruthy();
    expect([...container.querySelectorAll('li[data-state]')].map(li => [li.getAttribute('data-state'), li.textContent])).toEqual([['late', '○ 沒有跑完：slowm'], ['pass', '✓ 通過：adds']]);
  });
  it('a module page without test files has no test panel and never loads the test support; an exercise\'s Check runs the preview again, so its panel follows', async () => {
    const { tools, loads } = fakeTools();
    render(<WebExampleView example={{ ...example, files: { html: '<script type="module" src="main.ts"></script>', modules: { 'sum.ts': modules['sum.ts'], 'main.ts': '' } } }} compile={neverTs} modules={tools}/>);
    await screen.findByRole('status', { name: '加法：型別檢查' });
    await waitFor(() => expect(document.querySelector('iframe')).toBeTruthy());
    expect(screen.queryByRole('status', { name: '加法：測試結果' })).toBeNull();
    expect(loads).toEqual([]);
    cleanup();
    const exercise: WebExercise = { ...greetExercise(), title: '寫測試', fixed: { html: '', modules: { 'sum.ts': modules['sum.ts'] } }, starter: { modules: { 'sum.test.ts': 'start' } }, solution: { modules: { 'sum.test.ts': modules['sum.test.ts'] } },
      steps: [{ check: 'tests', pass: true, label: '測試通過' }], mistakes: [{ files: { modules: { 'sum.test.ts': 'x' } }, why: 'w' }], variants: [] };
    const run: WebRunner = async () => ({ ...report(), results: [{ ok: false, detail: '1 個測試：0 個通過、1 個失敗。「adds」失敗：m' }] });
    const { container } = render(<WebExerciseBox exercise={exercise} run={run} compile={neverTs} modules={tools}/>);
    expect(screen.getAllByRole('textbox').map(t => t.getAttribute('aria-label'))).toEqual(['寫測試：sum.test.ts']);
    expect(screen.getByLabelText(/^sum\.test\.ts/).closest('div')!.querySelector('label')!.textContent).toBe('sum.test.tsTypeScript');
    const first = await waitFor(() => { const f = frameOf(container); expect(f).toBeTruthy(); return f; });
    post(first, { li: nonceOf(first), kind: 'ready', ...report(), tests: { files: [{ file: 'sum.test.ts', tests: [] , error: 'Error: No test found in sum.test.ts' }] } });
    expect(screen.getByRole('status', { name: '寫測試：測試結果' }).textContent).toContain('沒有任何測試；1 個測試檔無法執行');
    fireEvent.click(screen.getByRole('button', { name: '檢查' }));
    await screen.findByText(/還沒通過/);
    expect(screen.getByText(/「adds」失敗：m/)).toBeTruthy();
    const second = await waitFor(() => { const f = frameOf(container); expect(f).toBeTruthy(); expect(f).not.toBe(first); return f; });
    expect(screen.getByRole('status', { name: '寫測試：測試結果' }).textContent).toBe('正在執行測試…');
    post(second, { li: nonceOf(second), kind: 'ready', ...report(), tests: { files: [{ file: 'sum.test.ts', tests: [{ name: 'adds', state: 'fail', message: 'm' }] }] } });
    expect(screen.getByRole('status', { name: '寫測試：測試結果' }).textContent).toContain('1 個測試：0 個通過、1 個失敗');
  });
});

describe('Next app pages and streamed answers (FE-4: W14)', () => {
  const modules = { 'app/layout.tsx': 'export default function L({ children }: { children: React.ReactNode }) { return <html><body>{children}</body></html>; }', 'app/page.tsx': 'export default function P() { return <h1>首頁</h1>; }', 'components/Like.tsx': "'use client';\nexport default function Like() { return null; }" };
  const example = { ...counterExample(), title: '書店', files: { html: '', modules } };
  const next: NextReport = { url: '/books/1', building: false, visits: [{ url: '/', status: 200 }, { url: '/books/1', status: 404 }], shipped: [{ name: 'components/Like.tsx', bytes: 1536 }],
    errors: [{ rule: 'event-handler', file: 'app/page.tsx', message: 'Event handlers cannot be passed to Client Component props.' }],
    routes: [{ pattern: '/', kind: 'static', reasons: ['在建置時產生'], paths: [{ path: '/', status: 200 }], fetched: [] },
      { pattern: '/books/[id]', kind: 'ssg', reasons: ['generateStaticParams 列出 2 組參數'], paths: [{ path: '/books/1', status: 200 }, { path: '/books/2', status: 404 }], fetched: ['GET /api/books'], dynamicParams: false },
      { pattern: '/account', kind: 'dynamic', reasons: ['讀取了 cookies()'], paths: [], fetched: [], error: 'boom', logs: ['[x]'] }] };
  /** The module support with a compiler that answers at once and the real Next support (the panel), counting the loads and what prepare was given. */
  const fakeTools = () => {
    const loads: string[] = [], setups: unknown[] = [];
    const support = moduleSupport({ compile: async mods => ({ diagnostics: [], probes: [], modules: Object.fromEntries(Object.entries(mods).map(([n, t]) => [n, { js: t, lines: [1] }])) }),
      runtime: async () => ({}), next: async () => { loads.push('next'); return NEXT_SUPPORT; }, stream: async () => { loads.push('stream'); return '/* stream */'; } });
    const tools: WebModulesLoader = async () => ({ ...support, prepare: (m, p, s) => { setups.push(s); return support.prepare(m, p, s); } });
    return { tools, loads, setups };
  };
  const neverTs: TsCompiler = async () => { throw new Error('a module page asks no script.ts question'); };
  it('a Next app page: the model\'s panel beside the preview (address bar, build report, what is sent to the browser, the model\'s errors); the reload posts to its own frame', async () => {
    const { tools, loads } = fakeTools();
    const { container } = render(<WebExampleView example={{ ...example, setup: { url: '/books/1' } }} compile={neverTs} modules={tools}/>);
    const panel = await screen.findByRole('status', { name: '書店：Next.js 模型' });
    expect(loads).toEqual(['next']);
    expect(panel.closest('figure')!.querySelector('figcaption')!.textContent).toBe('Next.js App Router 模型（本站依 Next.js 文件寫的教學模型，不是 Next.js 本身）');
    expect(within(panel).getByText('正在建置…')).toBeTruthy();
    const frame = await waitFor(() => { const f = frameOf(container); expect(f).toBeTruthy(); return f; });
    expect(frame.getAttribute('srcdoc')).toContain('"url":"/books/1"');
    post(frame, { li: nonceOf(frame), kind: 'ready', ...report(), next });
    expect((within(panel).getByRole('textbox', { name: '網址' }) as HTMLInputElement).value).toBe('/books/1');
    expect(within(panel).getByText('回應 404')).toBeTruthy();
    const build = within(panel).getByRole('region', { name: '建置報告' });
    expect([...build.querySelectorAll(':scope > ul > li')].map(li => li.textContent)).toEqual([
      '○/　Static：建置時產生在建置時產生',
      '●/books/[id]　SSG：由 generateStaticParams 在建置時產生generateStaticParams 列出 2 組參數├ /books/1├ /books/2（404）建置時的請求：GET /api/books ',
      'ƒ/account　Dynamic：每次請求時產生讀取了 cookies()建置時伺服器的輸出：[x] 建置失敗：boom']);
    // The symbols are decoration: the words say the kind.
    expect(build.querySelector('li [aria-hidden]')!.textContent).toBe('○');
    expect(within(panel).getByRole('region', { name: '送到瀏覽器的模組' }).querySelector('h5')!.textContent).toBe('送到瀏覽器的模組（1 個，1.5 KB）');
    expect(within(panel).getByRole('region', { name: '模型找到的錯誤' }).textContent).toBe('模型找到的錯誤app/page.tsx：Event handlers cannot be passed to Client Component props.');
    // The address bar reloads the preview's own frame at another URL (as typing it into a browser's address bar).
    const sent: unknown[] = [];
    Object.defineProperty(frame, 'contentWindow', { configurable: true, value: { postMessage: (m: unknown) => sent.push(m) } });
    fireEvent.change(within(panel).getByRole('textbox', { name: '網址' }), { target: { value: '/books/2' } });
    fireEvent.click(within(panel).getByRole('button', { name: '重新載入' }));
    expect(sent).toEqual([{ kind: 'next-load', url: '/books/2', li: nonceOf(frame) }]);
    fireEvent.change(within(panel).getByRole('textbox', { name: '網址' }), { target: { value: 'books' } });
    fireEvent.click(within(panel).getByRole('button', { name: '重新載入' }));
    expect(sent).toHaveLength(1);
  });
  it('a module page that is not a Next app page has no Next panel and never loads the Next support; a page whose server streams gets the stream part, and its requests say how each stream went', async () => {
    const { tools, loads, setups } = fakeTools();
    const setup = { api: [{ path: '/api/chat', stream: [{ text: '你' }] }] };
    const { container } = render(<WebExampleView example={{ ...example, files: { html: '<script type="module" src="main.ts"></script>', modules: { 'main.ts': '' } }, setup }} compile={neverTs} modules={tools}/>);
    await screen.findByRole('status', { name: '書店：型別檢查' });
    const frame = await waitFor(() => { const f = frameOf(container); expect(f).toBeTruthy(); return f; });
    expect(screen.queryByRole('status', { name: '書店：Next.js 模型' })).toBeNull();
    expect([loads, setups]).toEqual([['stream'], [setup]]);
    expect(frame.getAttribute('srcdoc')).toContain('/* stream */');
    post(frame, { li: nonceOf(frame), kind: 'update', ...report({ requests: [{ method: 'POST', path: '/api/chat', body: '{}', status: 200, stream: { chunks: 2, state: 'open' } }, { method: 'GET', path: '/api/chat', body: '', status: 200, stream: { chunks: 3, state: 'done' } },
      { method: 'GET', path: '/api/a', body: '', status: 200, stream: { chunks: 1, state: 'error' } }, { method: 'GET', path: '/api/b', body: '', status: -2, stream: { chunks: 0, state: 'cancelled' } }, { method: 'GET', path: '/api/books', body: '', status: 200, side: 'server' }] }) });
    expect(within(screen.getByRole('list', { name: '書店：網路請求' })).getAllByRole('listitem').map(li => li.textContent)).toEqual([
      'POST /api/chat → 200（串流 2 段，傳送中）', 'GET /api/chat → 200（串流 3 段，已完成）', 'GET /api/a → 200（串流 1 段，中斷）', 'GET /api/b → 已取消（串流 0 段，已取消）', '伺服器 GET /api/books → 200']);
  });
  it('an exercise lists the navigate action in words', () => {
    const { container } = render(<WebExerciseBox exercise={{ ...headingExercise(), steps: [{ do: 'navigate', path: '/books/2' }, { check: 'route', path: '/books/2', status: 200, label: '找得到' }] }}/>);
    expect(container.querySelector('li[data-step="action"]')!.textContent).toBe('操作：前往 /books/2（用戶端導覽，像 Link）');
    expect(container.querySelector('li[data-step="action"] code')!.textContent).toBe('/books/2');
  });
});
