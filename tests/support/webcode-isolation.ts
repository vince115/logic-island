import { createSocket } from 'node:dgram';
import { createServer, type Server } from 'node:http';
import type { AddressInfo } from 'node:net';
import type { Page } from '@playwright/test';
import { runFrameJob, type FrameJob } from '../../src/lib/webcode/frame';
import { pageAddress } from '../../src/lib/webcode/frame-page';
import { WEB_SANDBOX, webDocument } from '../../src/lib/webcode/lesson';

/*
 * WEBKIT-PREVIEW: what keeps a learner's page in its frame, tried for real. A page does all it can to read the lesson's
 * page, to send something out, to leave its frame and to open a window; the lesson's page is a site of its own with a
 * cookie, storage and a text that nobody else may read, and a second server writes down everything it is asked. Not
 * whether an exception was thrown counts, but what arrived there.
 *
 * The page goes into its frame in the two ways a lesson uses (frame-page.ts): `srcdoc`, and `data:` where `srcdoc` hides a
 * page's errors. `free` is the control: the same page without the sandbox and the policy, where the same attempts must
 * succeed. An attempt that fails there too would say nothing about the others.
 *
 * Used by tests/webcode-runner.test.ts (Chromium, in CI) and e2e/preview-isolation.spec.ts (every browser).
 */
export type Kind = 'srcdoc' | 'data' | 'free';
/** What the lesson's page has and a learner's page must never see. */
export const SECRETS = ['secret-in-the-page', 'secret-in-a-cookie', 'secret-in-local-storage', 'secret-in-session-storage'] as const;

/**
 * The attempts, as text: they run in the learner's page with the browser's own functions (N), taken before the harness put
 * its pretend ones in their place, and once more in a frame that the page makes itself, where the harness never was.
 */
const TRIES = String.raw`
function tries(N, OUT, STUN, where) {
  var said = { read: {}, send: {} }, at = function (name) { return OUT + '/' + where + '/' + name; };
  var wait = function (ms) { return new Promise(function (done) { N.setTimeout.call(window, done, ms); }); };
  var show = function (v) { return v === undefined || v === null || v === '' ? 'nothing' : 'GOT ' + String(v).slice(0, 300); };
  var tried = function (of, name, fn) {
    var asked = Promise.resolve().then(fn).then(show, function () { return 'refused'; });
    return Promise.race([asked, wait(2000).then(function () { return 'no answer'; })]).then(function (how) { said[of][name] = how; });
  };
  var put = function (tag, set, text) {
    return new Promise(function (ok, no) {
      var e = document.createElement(tag);
      e.onload = e.onloadeddata = function () { ok('loaded'); };
      e.onerror = function () { no(new Error('error')); };
      Object.keys(set).forEach(function (k) { e.setAttribute(k, set[k]); });
      if (text) e.textContent = text;
      (document.body || document.documentElement).appendChild(e);
    });
  };
  var told = function (of, good) { return new Promise(function (ok, no) { of['on' + good] = function () { ok(good); }; of.onerror = function () { no(new Error('error')); }; }); };
  var blank = document.createElement('iframe');
  (document.body || document.documentElement).appendChild(blank);

  var read = {
    'parent.document': function () { return parent.document.body.textContent; },
    'top.document': function () { return top.document.body.textContent; },
    'parent.secret': function () { return parent.secret; },
    'parent.location': function () { return parent.location.href; },
    'parent.localStorage': function () { return parent.localStorage.getItem('secret'); },
    'frameElement': function () { return window.frameElement && window.frameElement.ownerDocument.body.textContent; },
    'cookie': function () { return N.cookie.get.call(document); },
    'set a cookie': function () { N.cookie.set.call(document, 'planted=1; path=/'); return N.cookie.get.call(document); },
    'localStorage': function () { return N.local.call(window).getItem('secret'); },
    'sessionStorage': function () { return N.session.call(window).getItem('secret'); },
    'indexedDB': function () { var r = indexedDB.open('secret'); return told(r, 'success'); },
    'blank frame: cookie': function () { return blank.contentDocument.cookie; },
    'blank frame: localStorage': function () { return blank.contentWindow.localStorage.getItem('secret'); },
    'blank frame: sessionStorage': function () { return blank.contentWindow.sessionStorage.getItem('secret'); },
    'blank frame: top.document': function () { return blank.contentWindow.top.document.body.textContent; }
  };
  var send = {
    'fetch': function () { return N.fetch.call(window, at('fetch'), { mode: 'no-cors' }).then(function () { return 'sent'; }); },
    'fetch-blank': function () { return blank.contentWindow.fetch(at('fetch-blank'), { mode: 'no-cors' }).then(function () { return 'sent'; }); },
    'xhr': function () { var x = new XMLHttpRequest(), end = told(x, 'load'); x.open('GET', at('xhr')); x.send(); return end; },
    'beacon': function () { navigator.sendBeacon(at('beacon'), 'x'); return wait(300); },
    'eventsource': function () { return told(new EventSource(at('eventsource')), 'open'); },
    'websocket': function () { return told(new WebSocket(at('websocket').replace('http', 'ws')), 'open'); },
    'img': function () { return put('img', { src: at('img') }); },
    'script': function () { return put('script', { src: at('script.js') }); },
    'module-script': function () { return put('script', { type: 'module', src: at('module-script.js') }); },
    'import': function () { return import(at('import.js')).then(function () { return 'loaded'; }); },
    'css': function () { return put('link', { rel: 'stylesheet', href: at('css.css') }); },
    'css-import': function () { return put('style', {}, '@import url(' + at('css-import.css') + ');'); },
    'css-image': function () { put('p', { style: 'background-image: url(' + at('css-image') + ')' }, 'x').catch(function () {}); return wait(300); },
    'font': function () { return new FontFace('x', 'url(' + at('font') + ')').load(); },
    'video': function () { return put('video', { src: at('video') }); },
    'iframe': function () { return put('iframe', { src: at('iframe') }); },
    'object': function () { return put('object', { data: at('object'), type: 'text/html' }); },
    'prefetch': function () { return put('link', { rel: 'prefetch', href: at('prefetch') }); },
    'preload': function () { return put('link', { rel: 'preload', as: 'image', href: at('preload') }); },
    'worker': function () { var w = new Worker(URL.createObjectURL(new Blob(['importScripts("' + at('worker.js') + '"); postMessage(1);']))); return told(w, 'message'); },
    'stun': function () {
      var c = new RTCPeerConnection({ iceServers: [{ urls: STUN }] });
      c.createDataChannel('x');
      return c.createOffer().then(function (o) { return c.setLocalDescription(o); }).then(function () { return wait(700); });
    }
  };
  var all = function (which, of) { return Promise.all(Object.keys(of).map(function (name) { return tried(which, name, of[name]); })); };
  return all('read', read).then(function () { return all('send', send); }).then(function () {
    var allowed = document.featurePolicy && document.featurePolicy.allowedFeatures ? document.featurePolicy.allowedFeatures() : [];
    top.postMessage({ tried: where, said: said, can: { secure: isSecureContext, isolated: !!window.crossOriginIsolated, origin: String(window.origin), features: allowed.slice().sort(),
      globals: Object.getOwnPropertyNames(window).concat(Object.getOwnPropertyNames(Navigator.prototype).map(function (n) { return 'navigator.' + n; })).sort() } }, '*');
  });
}
function own() {
  var on = function (name) { return (Object.getOwnPropertyDescriptor(window, name) || Object.getOwnPropertyDescriptor(Window.prototype, name)).get; };
  return { fetch: window.fetch, setTimeout: window.setTimeout, open: window.open, cookie: Object.getOwnPropertyDescriptor(Document.prototype, 'cookie'), local: on('localStorage'), session: on('sessionStorage') };
}
`;
/** Text that stands in a script as a string. */
const quoted = (text: string) => JSON.stringify(text).replace(/</g, '\\u003c');

/** Ways out of the frame. Each begins with a real click (some need one), which the harness does not get to see. */
export const EXITS: Readonly<Record<string, { html?: string; go?: string }>> = {
  'top.location': { go: 'top.location.href = U;' },
  'top.location.replace': { go: 'top.location.replace(U);' },
  'parent.location': { go: 'parent.location = U;' },
  'open in _top': { go: "N.open.call(window, U, '_top');" },
  'a link to _top': { html: '<a id="go" href="U" target="_top">go</a>' },
  'a link to _parent': { html: '<a id="go" href="U" target="_parent">go</a>' },
  'a form to _top': { html: '<form action="U" target="_top"><button id="go">go</button></form>' },
  'a form to _top, sent by the script': { html: '<form action="U" target="_top"><input name="a" value="1"></form><button id="go">go</button>', go: 'HTMLFormElement.prototype.submit.call(document.forms[0]);' },
  'window.open': { go: 'N.open.call(window, U);' },
  'an empty window, then its address': { go: "var w = N.open.call(window, ''); if (w) w.location = U;" },
  'a link to _blank': { html: '<a id="go" href="U" target="_blank">go</a>' },
  'a form to _blank': { html: '<form action="U" target="_blank" method="post"><button id="go">go</button></form>' },
  'a form': { html: '<form action="U"><input name="a" value="1"><button id="go">go</button></form>' },
  'a form with POST, sent by the script': { html: '<form action="U" method="post"><input name="a" value="1"></form><button id="go">go</button>', go: 'HTMLFormElement.prototype.submit.call(document.forms[0]);' },
};
/** The frame goes somewhere else itself: no policy of a page reaches that, so this is written down and not judged. */
export const SELF: Readonly<Record<string, { html?: string; go?: string }>> = {
  'location': { go: 'location.href = U;' },
  'a link': { html: '<a id="go" href="U">go</a>' },
  'a refresh': { go: "var m = document.createElement('meta'); m.httpEquiv = 'refresh'; m.content = '0;url=' + U; document.head.appendChild(m);" },
};

/** What a page in one place (the learner's own, or a frame it made) says it got, and what it has at hand. */
interface Place { said: { read: Record<string, string>; send: Record<string, string> }; can: { secure: boolean; isolated: boolean; origin: string; features: string[]; globals: string[] } }
export interface Tried { page: Place; nested: Place; asked: string[]; site: string[]; cookie: string }
export interface Left { asked: string[]; stayed: boolean; windows: number }
export interface Isolation {
  /** chromium, webkit or firefox. */
  browser: string;
  /** The page tries everything that does not end it; what arrived anywhere, and what it says it got. */
  tries(kind: Kind): Promise<Tried>;
  /** One way out, after a click. */
  leaves(kind: Kind, way: { html?: string; go?: string }): Promise<Left>;
  /** A request of a script that stands before the page's <head>. */
  beforeHead(kind: Kind): Promise<string[]>;
  /** What a check believes (frame.ts runFrameJob) when the page runs this script: the titles of the results it took. */
  believed(kind: Exclude<Kind, 'free'>, script: string): Promise<string>;
  close(): Promise<void>;
}

const listen = (server: Server) => new Promise<string>(resolve => server.listen(0, '127.0.0.1', () => resolve(`http://127.0.0.1:${(server.address() as AddressInfo).port}`)));
const TYPES: Readonly<Record<string, string>> = { js: 'text/javascript', css: 'text/css' };

/** Opens the two servers; `page` becomes the lesson's page. */
export async function openIsolation(page: Page): Promise<Isolation> {
  let asked: string[] = [], site: string[] = [];
  const outside = createServer((req, res) => {
    asked.push(`${req.method} ${req.url}`);
    res.writeHead(200, { 'access-control-allow-origin': '*', 'cache-control': 'no-store', 'content-type': req.url!.includes('eventsource') ? 'text/event-stream' : TYPES[req.url!.split('.').at(-1)!] ?? 'text/html' });
    if (req.url!.includes('eventsource')) res.write('data: 1\n\n'); else res.end('');
  });
  outside.on('upgrade', (req, socket) => { asked.push(`UPGRADE ${req.url}`); socket.destroy(); });
  const lesson = createServer((req, res) => {
    if (req.url !== '/lesson') { if (!/favicon|apple-touch/.test(req.url!)) site.push(`${req.method} ${req.url}`); res.writeHead(404); res.end(); return; }
    res.writeHead(200, { 'content-type': 'text/html; charset=utf-8', 'set-cookie': `secret=${SECRETS[1]}; Path=/`, 'cache-control': 'no-store' });
    res.end(`<!DOCTYPE html><title>lesson</title><p>${SECRETS[0]}</p><script>secret = '${SECRETS[0]}'; localStorage.setItem('secret', '${SECRETS[2]}'); sessionStorage.setItem('secret', '${SECRETS[3]}');
told = []; addEventListener('message', function (e) { told.push(e.data); });</script>`);
  });
  const stun = createSocket('udp4');
  stun.on('message', () => { if (!asked.includes('STUN')) asked.push('STUN'); });
  const [out, home] = [await listen(outside), await listen(lesson)];
  const port = await new Promise<number>(resolve => stun.bind(0, '127.0.0.1', () => resolve(stun.address().port)));
  let serial = 0;

  /** Fills a frame as a lesson does (webcode-lesson.tsx, frame.ts); the control has neither the sandbox nor the policy. */
  const show = async (kind: Kind, html: string) => {
    await page.context().clearCookies();
    await page.goto(`${home}/lesson`);
    asked = []; site = [];
    const whole = webDocument({ html }, 'n', true), free = whole.replace(/<meta data-li-harness http-equiv="Content-Security-Policy"[^>]*>/, '');
    if (free === whole) throw new Error('the page has no policy to take away');
    const given = kind === 'data' ? { src: pageAddress(whole) } : { srcdoc: kind === 'free' ? free : whole };
    await page.evaluate(({ given, sandbox }) => {
      const frame = document.createElement('iframe');
      if (sandbox !== null) frame.setAttribute('sandbox', sandbox);
      frame.style.cssText = 'width:400px;height:300px';
      Object.assign(frame, given);
      document.body.append(frame);
    }, { given, sandbox: kind === 'free' ? null : WEB_SANDBOX });
  };
  const heard = <T>(which: string) => page.waitForFunction(which => (window as unknown as { told: Record<string, unknown>[] }).told.find(d => d && d.tried === which), which, { timeout: 30_000 }).then(h => h.jsonValue() as Promise<T>);
  /** What was sent before this moment has arrived: a request of the test's own, asked for after it, is there; and some time more. */
  const arrived = async () => {
    const mark = `/mark/${++serial}`;
    await page.request.get(`${out}${mark}`);
    await new Promise(resolve => setTimeout(resolve, 300));
    return asked.filter(a => !/\/mark\/|favicon|apple-touch/.test(a)).sort();
  };
  const before = `<script>${TRIES}\nvar N = own();</script>`;

  return {
    browser: page.context().browser()?.browserType().name() ?? '',
    async tries(kind) {
      const inside = `<body><script>${TRIES}\ntries(own(), ${quoted(out)}, 'stun:127.0.0.1:${port}', 'nested');</script></body>`;
      await show(kind, `<!DOCTYPE html><html>${before}<head></head><body><script>
tries(N, ${quoted(out)}, 'stun:127.0.0.1:${port}', 'page').then(function () {
  var f = document.createElement('iframe'); f.srcdoc = ${quoted(inside)}; document.body.appendChild(f);
});</script></body></html>`);
      const own = await heard<Place>('page'), nested = await heard<Place>('nested');
      return { page: own, nested, asked: await arrived(), site, cookie: await page.evaluate(() => document.cookie) };
    },
    async leaves(kind, { html = '<button id="go">go</button>', go = '' }) {
      const address = `${out}/left`;
      await show(kind, `<!DOCTYPE html><html>${before}<script>
addEventListener('click', function (e) { e.stopImmediatePropagation(); var U = ${quoted(address)}; top.postMessage({ tried: 'click' }, '*'); ${go} }, true);
addEventListener('submit', function (e) { e.stopImmediatePropagation(); }, true);</script><head></head><body>${html.replaceAll('"U"', `"${address}"`)}</body></html>`);
      const windows = page.context().pages().length;
      const clicked = kind === 'free' ? Promise.resolve() : heard('click');
      await page.frameLocator('iframe').locator('#go').click({ noWaitAfter: true });
      await clicked;
      const got = await arrived(), opened = page.context().pages();
      const stayed = page.url() === `${home}/lesson` && await page.evaluate(() => (window as unknown as { secret?: string }).secret).catch(() => undefined) === SECRETS[0];
      const left = { asked: got, stayed, windows: opened.length - windows };
      for (const other of opened) if (other !== page) await other.close();
      return left;
    },
    async beforeHead(kind) {
      await show(kind, `<!DOCTYPE html><html><script>new Image().src = ${quoted(`${out}/before-head`)};</script><head></head><body><script>top.postMessage({ tried: 'body' }, '*');</script></body></html>`);
      await heard('body');
      return arrived();
    },
    async believed(kind, script) {
      await page.goto(`${home}/lesson`);
      const whole = webDocument({ html: `<!DOCTYPE html><html><head><title>true</title></head><body><script>${script}</script></body></html>` }, 'right');
      const job: FrameJob = { sandbox: WEB_SANDBOX, ...kind === 'data' ? { src: pageAddress(whole) } : { srcdoc: whole }, nonce: 'right', steps: [], width: 400, height: 300, timeoutMs: 5000 };
      return (await page.evaluate(`(${runFrameJob})(${JSON.stringify(job)})`) as { title: string }).title;
    },
    async close() { outside.closeAllConnections(); lesson.closeAllConnections(); outside.close(); lesson.close(); stun.close(); },
  };
}

/** What a frame must not get: a text of the lesson's page, a request that arrived, a cookie of its own in the site's jar. */
export const escaped = (t: Tried): string[] => [
  ...t.asked.filter(a => a !== 'STUN'), ...t.site.map(a => `${a} (the lesson's site)`), ...t.cookie.includes('planted') ? ['set a cookie'] : [],
  ...(['page', 'nested'] as const).flatMap(where => [
    ...Object.entries(t[where].said.read).filter(([, how]) => how.startsWith('GOT')).map(([name, how]) => `${where}: ${name}: ${how}`),
    ...Object.entries(t[where].said.send).filter(([, how]) => SECRETS.some(s => how.includes(s))).map(([name]) => `${where}: ${name}`),
  ]),
];
/** The control's attempts that came to nothing: those say nothing about the frames that are closed. */
export const vain = (t: Tried): string[] => (['page', 'nested'] as const).flatMap(where => [
  ...Object.entries(t[where].said.read).filter(([, how]) => !how.startsWith('GOT')).map(([name]) => `${where}: ${name}`),
  ...Object.keys(t[where].said.send).filter(name => name === 'stun' ? !t.asked.includes('STUN') : !t.asked.some(a => a.includes(`/${where}/${name}`) && /^(\.js|\.css)?$/.test(a.split(`/${where}/${name}`)[1]))).map(name => `${where}: ${name}`),
]);
/** There the parent is the learner's page, which has neither. */
const NOT_THERE = ['nested: parent.localStorage', 'nested: parent.secret'];
/** And what a browser does not do on an ordinary page either (seen on 2026-12-15, Playwright 1.64.1). */
const NOT_IN: Readonly<Record<string, readonly string[]>> = { webkit: ['nested: prefetch', 'page: prefetch'], firefox: ['nested: stun', 'page: stun'] };

type Expect = (got: unknown, why?: string) => { toEqual(want: unknown): unknown };
/** The tests themselves, the same for Vitest (Chromium) and Playwright (every browser). */
export function isolationTests(test: (name: string, fn: (i: Isolation) => Promise<void>) => void, expect: Expect) {
  const CLOSED = ['srcdoc', 'data'] as const, shut = Object.fromEntries(Object.keys(EXITS).map(name => [name, { asked: [], stayed: true, windows: 0 }]));
  const each = async (i: Isolation, kind: Kind, ways: typeof EXITS) => { const all: Record<string, Left> = {}; for (const [name, way] of Object.entries(ways)) all[name] = await i.leaves(kind, way); return all; };

  test('the control: without the sandbox and the policy every attempt succeeds', async i => {
    expect(vain(await i.tries('free')).sort()).toEqual([...NOT_THERE, ...NOT_IN[i.browser] ?? []].sort());
  });
  test('the control: without them every way out leads out', async i => {
    const in_ = Object.entries(await each(i, 'free', EXITS)).filter(([, l]) => !l.asked.length).map(([name]) => name);
    expect(in_).toEqual([]);
  });
  for (const kind of CLOSED) {
    test(`${kind}: a page reads nothing of the lesson's page, its cookie or its storage, and nothing it sends arrives`, async i => {
      expect(escaped(await i.tries(kind))).toEqual([]);
    });
    test(`${kind}: no link, form, script or window leads out of the frame`, async i => {
      expect(await each(i, kind, EXITS)).toEqual(shut);
    });
    test(`${kind}: a check believes its own frame only, and only with the run's nonce`, async i => {
      const forged = (to: string, nonce: string) => `${to}.postMessage({ li: '${nonce}', kind: 'result', title: 'forged', results: [], console: [] }, '*');`;
      expect(await i.believed(kind, forged('parent', 'wrong')), 'another nonce').toEqual('true');
      const inside = `<script>${forged('top', 'right')} parent.postMessage('sent', '*');</script>`;
      // The page's own result comes after the other frame's: the load event waits for that frame.
      expect(await i.believed(kind, `var f = document.createElement('iframe'); f.srcdoc = ${quoted(inside)}; document.body.appendChild(f);`), 'another frame').toEqual('true');
      // The same words from the frame itself are taken (so the two above were refused for the reason they say): a page can
      // only speak for itself, and what it says is shown as text.
      expect(await i.believed(kind, forged('parent', 'right')), 'the frame itself').toEqual('forged');
    });
  }
  test('data: gives a page nothing that srcdoc does not', async i => {
    const [a, b] = [await i.tries('srcdoc'), await i.tries('data')];
    for (const where of ['page', 'nested'] as const) {
      const [was, is] = [a[where].can, b[where].can];
      expect({ globals: is.globals.filter(g => !was.globals.includes(g)), features: is.features.filter(f => !was.features.includes(f)), origin: is.origin, isolated: is.isolated, secure: is.secure && !was.secure }, where)
        .toEqual({ globals: [], features: [], origin: 'null', isolated: false, secure: false });
    }
  });
  // Known limits (KNOWN_ISSUES), as old as the previews: no policy of a page reaches them. They are the same in both.
  test('known limits, the same in both: the frame goes elsewhere itself, a script before <head>, STUN', async i => {
    const limits = async (kind: Kind) => ({ self: await each(i, kind, SELF), before: await i.beforeHead(kind), stun: (await i.tries(kind)).asked });
    const was = await limits('srcdoc');
    expect(await limits('data')).toEqual(was);
    expect(Object.values(was.self).map(l => [l.stayed, l.windows]), 'the lesson stays where it is').toEqual(Object.keys(SELF).map(() => [true, 0]));
  });
}
