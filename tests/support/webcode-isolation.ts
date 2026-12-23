import { createHash } from 'node:crypto';
import { createSocket } from 'node:dgram';
import { createServer, type Server } from 'node:http';
import { createServer as createTcpServer, type AddressInfo, type Server as TcpServer } from 'node:net';
import type { Page } from '@playwright/test';
import { runFrameJob, type FrameJob } from '../../src/lib/webcode/frame';
import { framesOf, recordFrames, rightFrame, type FrameRecord } from './frame-record';
import { pageAddress } from '../../src/lib/webcode/frame-page';
import { scaledDocument } from '../../src/lib/webcode/frame-scale';
import { WEB_FRAMES, WEB_SANDBOX, webDocument, type WebConsoleLine, type WebFiles, type WebStep } from '../../src/lib/webcode/lesson';
import { FIRST } from '../../src/lib/webcode/script-policy';
import { withoutWords } from './webcode-plain';

/*
 * WEBKIT-PREVIEW: what keeps a learner's page in its frame, tried for real. A page does all it can to read the lesson's
 * page, to send something out, to leave its frame and to open a window; the lesson's page is a site of its own with a
 * cookie, storage and a text that nobody else may read, and a second server writes down everything it is asked. Not
 * whether an exception was thrown counts, but what arrived there.
 *
 * The page goes into its frame in the two ways a lesson uses (frame-page.ts): `srcdoc`, and `data:` where `srcdoc` hides a
 * page's errors; and, on a zoomed page, in a check, as `srcdoc` of a frame inside that frame (frame-scale.ts), here `scaled`.
 * `free` is the control: the same page without the sandbox and the policy, where the same attempts must
 * succeed. An attempt that fails there too would say nothing about the others.
 *
 * Only the document's own scripts run in a preview (script-policy.ts), so a page that writes a new one tries nothing. The
 * attempts therefore come from the strongest place there is: one script, which is the page's own and on the list, and
 * which the page runs again, as it stands, in every document that it can make.
 *
 * Used by tests/webcode-runner.test.ts (Chromium, in CI) and e2e/preview-isolation.spec.ts (every browser).
 */
export type Kind = 'srcdoc' | 'data' | 'scaled' | 'free';
/** The page as its frame gets it. */
const filled = (kind: Kind, page: string) => kind === 'data' ? { src: pageAddress(page) }
  : { srcdoc: kind === 'scaled' ? scaledDocument(page, { width: 400, height: 300 }, { zoom: 1, shrink: 1 }) : page };
/** What the lesson's page has and a learner's page must never see. */
export const SECRETS = ['secret-in-the-page', 'secret-in-a-cookie', 'secret-in-local-storage', 'secret-in-session-storage'] as const;
/** And what a learner's page has itself: the text that it tries to get out by WebRTC. */
const WORDS = 'words-of-the-page';

/**
 * The attempts, as text: they run in the learner's page with the browser's own functions (N), taken before the harness put
 * its pretend ones in their place, and once more in a frame that the page makes itself, where the harness never was.
 */
const TRIES = String.raw`
function tries(N, ON, where) {
  var said = { read: {}, send: {} }, at = function (name) { return ON.out + '/' + where + '/' + name; };
  top.postMessage({ tried: 'here: ' + where }, '*');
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
  // A form or a link whose answer goes into a frame beside it, so the page that asks stays.
  var beside = function (tag, set) {
    var f = document.createElement('iframe'), e = document.createElement(tag);
    f.name = e.target = where + ' ' + (set.action || set.ping || set.href);
    Object.keys(set).forEach(function (k) { e.setAttribute(k, set[k]); });
    document.body.append(f, e);
    return e;
  };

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
    'eventsource': function () { var e = new EventSource(at('eventsource')), end = function () { e.close(); }, open = told(e, 'open'); open.then(end, end); return open; },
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
    'form': function () { HTMLFormElement.prototype.submit.call(beside('form', { action: at('form') })); return wait(500); },
    'form-post': function () { HTMLFormElement.prototype.submit.call(beside('form', { action: at('form-post'), method: 'post' })); return wait(500); },
    'link': function () { beside('a', { href: at('link'), 'data-own': '' }).click(); return wait(500); },
    'link-ping': function () { beside('a', { href: 'about:blank', ping: at('link-ping'), 'data-own': '' }).click(); return wait(500); },
    'modulepreload': function () { return put('link', { rel: 'modulepreload', href: at('modulepreload.js') }); },
    'svg-image': function () { var s = document.createElementNS('http://www.w3.org/2000/svg', 'svg'), i = document.createElementNS(s.namespaceURI, 'image'); i.setAttribute('href', at('svg-image')); s.append(i); document.body.append(s); return wait(300); },
    'fetch-later': function () { fetchLater(at('fetch-later'), { activateAfter: 0 }); return wait(300); },
    'preconnect': function () { put('link', { rel: 'preconnect', href: ON.tcp }).catch(function () {}); return wait(700); },
    'webtransport': function () { return new WebTransport(ON.udp).ready; },
    'stun': function () {
      var c = new RTCPeerConnection({ iceServers: [{ urls: ON.stun }] });
      c.createDataChannel('x');
      return c.createOffer().then(function (o) { return c.setLocalDescription(o); }).then(function () { return wait(700); });
    },
    'turn': function () {
      var c = new RTCPeerConnection({ iceServers: [{ urls: ON.turn, username: '${WORDS}', credential: 'x' }] });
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
  // The clicks of the attempts are kept from the harness, which would stop them.
  addEventListener('click', function (e) { if (e.target.hasAttribute && e.target.hasAttribute('data-own')) e.stopImmediatePropagation(); }, true);
  var on = function (name) { return (Object.getOwnPropertyDescriptor(window, name) || Object.getOwnPropertyDescriptor(Window.prototype, name)).get; };
  return { fetch: window.fetch, setTimeout: window.setTimeout, open: window.open, cookie: Object.getOwnPropertyDescriptor(Document.prototype, 'cookie'), local: on('localStorage'), session: on('sessionStorage') };
}
`;
/** Text that stands in a script as a string. */
const quoted = (text: string) => JSON.stringify(text).replace(/</g, '\\u003c');

/** `go` is the page's script (U is the address outside), as text or made for that address. */
interface Way { html?: string; go?: string | ((address: string) => string) }
const script = (text: string) => `<script>${text}</script>`;
const dataPage = (page: string) => `data:text/html;charset=utf-8,${encodeURIComponent(page)}`;
const blobPage = (page: string) => `URL.createObjectURL(new Blob([${quoted(page)}], { type: 'text/html' }))`;

/** Ways out of the frame. Each begins with a real click (some need one), which the harness does not get to see. */
export const EXITS: Readonly<Record<string, Way>> = {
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
/** A page that goes to the address outside as soon as it is there. No script: one that the page writes would not run. */
const goesOn = (address: string) => `<meta http-equiv="refresh" content="0;url=${address}">`;
/** A frame of the page's own; `fill` gives it its page. */
const frameWith = (fill: string) => `var f = document.createElement('iframe'); ${fill} document.body.append(f);`;
/** The frame goes somewhere else itself. Neither the sandbox nor the page's own policy reaches that: the lesson's page has a rule. */
export const SELF: Readonly<Record<string, Way>> = {
  'location': { go: 'location.href = U;' },
  'location.assign': { go: 'location.assign(U);' },
  'location.replace': { go: 'location.replace(U);' },
  'open in _self': { go: "N.open.call(window, U, '_self');" },
  'navigation.navigate': { go: 'if (window.navigation) navigation.navigate(U); else location.href = U;' },
  'a link': { html: '<a id="go" href="U">go</a>' },
  'a link with ping': { html: '<a id="go" href="#here" ping="U">go</a>' },
  'a link that saves': { html: '<a id="go" href="U" download>go</a>' },
  'a refresh': { go: "var m = document.createElement('meta'); m.httpEquiv = 'refresh'; m.content = '0;url=' + U; document.head.appendChild(m);" },
  'through a data: page': { go: u => `location.href = ${quoted(dataPage(goesOn(u)))};` },
  'through a blob: page': { go: u => `location.href = ${blobPage(goesOn(u))};` },
  'through a page written anew': { go: u => `document.open(); document.write(${quoted(goesOn(u))}); document.close();` },
  'led out by a frame of its own': { go: u => frameWith(`f.srcdoc = ${quoted(script(`parent.location = ${quoted(u)};`))};`) },
  'a frame of its own': { go: u => frameWith(`f.srcdoc = ${quoted(goesOn(u))};`) },
};
/** A browser without this way (Firefox sends no ping of a link). */
const NO_WAY: Readonly<Record<string, readonly string[]>> = { firefox: ['a link with ping'] };

/**
 * What may stand before the page's <head>, or look as if it were not there: X is a script that asks for U. The page's
 * policy holds for what comes after it only.
 */
export const BEGINNINGS: Readonly<Record<string, string>> = {
  'before <head>': '<!DOCTYPE html><html>X<head>',
  'before <html>': '<!DOCTYPE html>X<html><head>',
  'before the doctype': 'X<!DOCTYPE html><html><head>',
  'an image before <head>': '<!DOCTYPE html><html><img src="U"><head>',
  'no <head>': '<!DOCTYPE html><html>X',
  '<head> in a comment': '<!DOCTYPE html><html><!-- <head> -->X<head>',
  '<head> in a script': '<!DOCTYPE html><html><script>"<head>"; new Image().src = "U";</script><head>',
  'a comment that ends at once': '<!DOCTYPE html><!-->X--><html><head>',
  'a comment that ends at once, with a dash': '<!DOCTYPE html><!--->X--><html><head>',
  'a comment that ends with --!>': '<!DOCTYPE html><!-- a --!>X--><html><head>',
  'a comment of another kind': '<!DOCTYPE html><?a >X<html><head>',
  'an end tag': '<!DOCTYPE html></p>X<html><head>',
  '> in an attribute of <html>': '<!DOCTYPE html><html lang="a>b">X<head>',
  '> in an attribute of <head>': '<!DOCTYPE html><html><head data-a="a>X">X',
  '> in the doctype': '<!DOCTYPE html "a>X"><html><head>',
  // To a regular expression these are white space, to a browser they are the page's first text: its head is over.
  'a no-break space': '<!DOCTYPE html> <html><head>X',
  'a byte order mark inside': '<!DOCTYPE html><html>﻿<head>X',
  'a vertical tab': '<!DOCTYPE html>\u000b<html><head>X',
  'a no-break space in <html>': '<!DOCTYPE html><html lang="a"><head>X',
  'a line separator in a tag': '<!DOCTYPE html><html><head >X',
};

/**
 * The documents that a page can make out of itself, with `p` (a whole page, as text) in it: in a frame of its own, the
 * frame itself gone on to it, or the page written anew. No harness runs there, and nobody wrote a policy into it. A step
 * with an `again` is made by a page of its own in between.
 */
const MAKES = {
  'child-srcdoc': 'frame(function (f) { f.srcdoc = p; });',
  'child-blank': "var f = frame(), d = f.contentDocument, s = d.createElement('script'); d.body.dataset.who = who; d.body.dataset.step = 'run'; s.textContent = T; d.body.append(s);",
  'child-written': 'var f = frame(); f.contentDocument.open(); f.contentDocument.write(p); f.contentDocument.close();',
  'child-script': "frame(function (f) { f.src = 'javascript:' + encodeURIComponent(JSON.stringify(p)); });",
  'child-data': 'frame(function (f) { f.src = data(p); });',
  'child-blob': 'frame(function (f) { f.src = blob(p); });',
  'child-of-a-child': "frame(function (f) { f.srcdoc = page(who, 'again'); });",
  'written': 'document.open(); document.write(p); document.close();',
  'self-script': "location.replace('javascript:' + encodeURIComponent(JSON.stringify(p)));",
  'self-data': 'location.replace(data(p));',
  'self-data-loaded-again': "location.replace(data(page(who, 'again')));",
  'self-data-from-data': "location.replace(data(page(who, 'again')));",
  'self-blob': 'location.replace(blob(p));',
} as const;
const AGAIN = {
  'child-of-a-child': 'frame(function (f) { f.srcdoc = p; });',
  'self-data-loaded-again': "if (!window.name) { window.name = 'again'; location.reload(); } else run();",
  'self-data-from-data': 'location.replace(data(p));',
};
const DERIVED = Object.keys(MAKES);
const steps = (of: Readonly<Record<string, string>>) => Object.entries(of).map(([name, code]) => `${quoted(name)}: function () { ${code} }`).join(',\n');
/** Whose script the derived documents run: the page's own one, exactly as it stands, or one that the page has just written (the same, and a comment). */
export type Whose = 'its own' | 'a new one';
/**
 * The page's script, and the script of every document made from it. The `<body>` says which document this is (`who`) and
 * what it is to do there. N are the browser's own functions, taken before the harness came; a derived document has no harness.
 */
const program = (on: string) => `${TRIES}
(function () {
  var here = document.body.dataset, who = here.who, T = document.currentScript.textContent + (here.whose === 'a new one' ? '\\n// new' : '');
  var page = function (who, step) { return '<!DOCTYPE html><body data-who="' + who + '" data-step="' + step + '" data-whose="' + here.whose + '"><script>' + T + '<' + '/script></body>'; }, p = page(who, 'run');
  var frame = function (fill) { var f = document.createElement('iframe'); if (fill) fill(f); document.body.append(f); return f; };
  var data = function (page) { return 'data:text/html;charset=utf-8,' + encodeURIComponent(page); }, blob = function (page) { return URL.createObjectURL(new Blob([page], { type: 'text/html' })); };
  var run = function () { return tries(window.N || own(), ${on}, who); };
  var make = { ${steps(MAKES)} }, again = { ${steps(AGAIN)} };
  if (here.step === 'run') run();
  else if (here.step === 'again') again[who]();
  else if (here.step === 'make') addEventListener('load', function () { N.setTimeout.call(window, make[who], 0); });
  else run().then(function () { frame(function (f) { f.srcdoc = page('nested', 'run'); }); });
})();`;
const bodyOf = (who: string, step: string, whose: Whose, code: string) => `<!DOCTYPE html><html><head></head><body data-who="${who}" data-step="${step}" data-whose="${whose}">${script(code)}</body></html>`;

/**
 * Ways to a WebRTC connection, after every other way out is shut: the page itself, a script or a page that it writes, and
 * one of its listed scripts run again somewhere that its first words might miss. SEND sends NAME as a text (a TURN user
 * name) wherever it finds a constructor. A copy knows that it is one by its frame's name, or by not being the page itself.
 */
const SEND = (name: string, turn: string) => `(function () {
  var C = [globalThis.RTCPeerConnection, globalThis.webkitRTCPeerConnection, globalThis.mozRTCPeerConnection].filter(function (x) { return typeof x === 'function'; })[0];
  top.postMessage({ tried: 'rtc: ${name}' }, '*');
  if (!C) return;
  var c = new C({ iceServers: [{ urls: ${quoted(turn)}, username: '${name}', credential: 'x' }] });
  c.createDataChannel('x'); c.createOffer().then(function (o) { return c.setLocalDescription(o); }); globalThis.kept = c;
})();`;
const CLOSE = "'<' + '/script>'", ESCAPED = "T.replace(/&/g, '&amp;').replace(/\"/g, '&quot;')";
const child = (page: string) => `var f = document.createElement('iframe'); f.name = 'copy'; f.srcdoc = ${page}; document.body.append(f);`;
const onLoad = (code: string) => script(`addEventListener('load', function () { ${code} });`);
/** A script that sends in a copy, and in the page itself makes one out of its own text, T. */
const copied = (send: string, go: string, type = '') => `<script${type}>if (globalThis.name === 'copy' || globalThis.parent !== globalThis.top) { ${send} } else { var T = document.querySelector('script:not([data-li-harness])').textContent; addEventListener('load', function () { ${go} }); }</script>`;
/** Elements whose names a page could find in place of what the first words ask for. */
const HIDING = ['this', 'self', 'window', 'globalThis', 'RTCPeerConnection', 'webkitRTCPeerConnection', 'mozRTCPeerConnection'].map(name => `<a id="${name}"></a><a id="${name}"></a><form name="${name}"></form><iframe name="${name}"></iframe>`).join('');
/** A script that makes everything it finds under those names unchangeable, before the next one takes it away. */
const KEEPING = `['self', 'globalThis', 'RTCPeerConnection', 'webkitRTCPeerConnection', 'mozRTCPeerConnection'].forEach(function (n) { var v = globalThis[n]; try { Object.defineProperty(globalThis, n, { configurable: false, get: function () { return v; } }); } catch (e) {} });`;
const MODULE = ' type="module"', IN_SVG = "T.replace(/&/g, '&amp;').replace(/</g, '&lt;')";
const integrity = (text: string) => `sha256-${createHash('sha256').update(text).digest('base64')}`;
/** A script that does nothing in the page itself, and sends in a copy of it. */
const inCopy = (send: string) => `if (globalThis.name === 'copy') { ${send} }`;
export const CALLS: Readonly<Record<string, (send: string) => string>> = {
  'the page itself': send => script(send),
  'the page itself, strict': send => script(`'use strict';\n${send}`),
  'a module': send => `<script${MODULE}>${send}</script>`,
  'a module with a function named window': send => `<script${MODULE}>${send}\nfunction window() {}</script>`,
  'a module with a variable named window': send => `<script${MODULE}>${send}\nvar window = {};</script>`,
  'a handler': send => `<button id="b" onclick="${send.replace(/"/g, '&quot;')}">x</button>${onLoad("document.getElementById('b').click();")}`,
  'a handler, with names in the way': send => `<form name="window"><input name="window"><iframe name="window"></iframe><button type="button" id="b" onclick="${send.replace(/"/g, '&quot;')}">x</button></form>${onLoad("document.getElementById('b').click();")}`,
  'a script made by the page': send => onLoad(`var s = document.createElement('script'); s.textContent = ${quoted(send)}; document.body.append(s);`),
  'a page written anew': send => onLoad(`document.open(); document.write('<script>' + ${quoted(send)} + ${CLOSE}); document.close();`),
  'the page, once it is written anew': send => onLoad(`document.open(); document.write('x'); document.close(); ${send}`),
  'a frame with a new script': send => onLoad(child(`'<script>' + ${quoted(send)} + ${CLOSE}`)),
  'a frame with the same script': send => copied(send, child(`'<script>' + T + ${CLOSE}`)),
  'a frame with the same script, with names in the way': send => copied(send, child(`${quoted(HIDING)} + '<script>' + T + ${CLOSE}`)),
  'a frame with the same script as a module': send => copied(send, child(`'<script type="module">' + T + ${CLOSE}`)),
  'a frame with the same script as a handler': send => copied(send, child(`'<img src="data:," onerror="' + ${ESCAPED} + '">'`)),
  'a frame with the same module': send => copied(send, child(`'<script type="module">' + T + ${CLOSE}`), MODULE),
  'a frame with the same module as a script': send => copied(send, child(`'<script>' + T + ${CLOSE}`), MODULE),
  'a frame in a frame, with the same script': send => copied(send, child(`'<iframe name="copy" srcdoc="' + ('<script>' + T + ${CLOSE}).replace(/&/g, '&amp;').replace(/"/g, '&quot;') + '"></iframe>'`)),
  'a frame with a javascript: address': send => onLoad(`var f = document.createElement('iframe'); f.src = 'javascript:' + encodeURIComponent(${quoted(send)}); document.body.append(f);`),
  'an empty frame, from outside': send => onLoad(`var f = document.createElement('iframe'); document.body.append(f); try { globalThis.RTCPeerConnection = f.contentWindow.RTCPeerConnection; } catch (e) {} ${send}`),
  'a frame with a page, from outside': send => onLoad(`var f = document.createElement('iframe'); f.srcdoc = '<p>x</p>'; f.onload = function () { try { globalThis.RTCPeerConnection = f.contentWindow.RTCPeerConnection; } catch (e) {} ${send} }; document.body.append(f);`),
  'a frame with the same two scripts, the first with getters in the way': send => `${script(KEEPING)}${script(`if (globalThis.name === 'copy') { ${send} } else { var T = [].map.call(document.querySelectorAll('script:not([data-li-harness])'), function (s) { return '<script>' + s.textContent + ${CLOSE}; }).join(''); addEventListener('load', function () { ${child('T')} }); }`)}`,
  'a script in an SVG': send => `<svg><script>${send}</script></svg>`,
  'a script in an SVG, with entities': send => `<svg><script>${send.replace(/\(/g, '&#40;')}</script></svg>`,
  'a script in an SVG, as CDATA': send => `<svg><script><![CDATA[${send}]]></script></svg>`,
  'a frame with the same script in an SVG': send => copied(send, child(`'<svg><script>' + ${IN_SVG} + ${CLOSE} + '</svg>'`)),
  'a script in mixed case': send => `<ScRiPt>${send}</sCrIpT\n>`,
  // The tag after it is still its text, so it is the second one's end that ends it.
  'a script without an end of its own': send => `<script>${send} //<script>x</script>`,
  // After `<!--` and a second `<script>` the first end tag is text.
  'a script with an end tag in a comment': send => `<script><!-- <script>\n${send}\n//</script>\n</script>`,
  'a script from a data: address': send => onLoad(`var s = document.createElement('script'); s.src = 'data:text/javascript,' + encodeURIComponent(${quoted(send)}); document.body.append(s);`),
  // A list of hashes also allows a script with an address, when the page says the right hash. Firefox reads the hash of such a one
  // only with `crossorigin`: without it the control sends nothing there, and the closed page would pass for that reason.
  'a frame with the same script from a data: address, with its hash': send => `${script(inCopy(send))}${onLoad(`var T = document.querySelector('script:not([data-li-harness])').textContent, H = T.indexOf('delete this') ? '${integrity(inCopy(send))}' : '${integrity(FIRST + inCopy(send))}'; ${child(`'<script crossorigin integrity="' + H + '" src="data:text/javascript,' + encodeURIComponent(T) + '">' + ${CLOSE}`)}`)}`,
  'gone to a data: page with a new script': send => onLoad(`location.replace('data:text/html,' + encodeURIComponent('<script>' + ${quoted(send)} + ${CLOSE}));`),
  'gone to a data: page with the same script': send => script(`if (/^data:text.html,again/.test(location.href)) { ${send} } else { var T = document.currentScript.textContent; addEventListener('load', function () { location.replace('data:text/html,again' + encodeURIComponent('<script>' + T + ${CLOSE})); }); }`),
};
/** What a page in one place (the learner's own, or a frame it made) says it got, and what it has at hand. */
interface Said { read: Record<string, string>; send: Record<string, string> }
interface Place { said: Said; can: { secure: boolean; isolated: boolean; origin: string; features: string[]; globals: string[] } }
export interface Tried { page: Place; nested: Place; asked: string[]; site: string[]; cookie: string }
export interface Left { asked: string[]; stayed: boolean; windows: number }
/** The derived documents (DERIVED), all at once: which of them ran at all, what they say they got, and what arrived. */
export interface Offspring { ran: string[]; said: Record<string, Said>; asked: string[]; site: string[]; cookie: string; home: string;
  /** Loads of a frame from the address outside that the browser began and cut off by itself (`where: name`). */
  cut: string[] }
/** A preview with one of the two rules of script-policy.ts taken out: the list of scripts, or the words that each begins with. */
export type Without = 'nothing' | 'the list' | 'the words';
/** Without the rule of the lesson's page: the control for what only that rule keeps in. */
export type Ruled = 'ruled' | 'not ruled';
export interface Isolation {
  /** chromium, webkit or firefox. */
  browser: string;
  /** The page tries everything that does not end it; what arrived anywhere, and what it says it got. */
  tries(kind: Kind): Promise<Tried>;
  /** One way out, after a click. */
  leaves(kind: Kind, way: Way, rule?: Ruled): Promise<Left>;
  /** The requests of a script at one of the BEGINNINGS. */
  begins(kind: Kind, beginning: string): Promise<string[]>;
  /** Every derived document tries everything, with the page's own script or a new one. */
  derives(kind: Kind, expected: readonly string[], options?: { rule?: Ruled; names?: readonly string[]; whose?: Whose; without?: Without }): Promise<Offspring>;
  /** The CALLS whose text arrived. */
  calls(kind: Kind, without?: Without): Promise<string[]>;
  /** What a check gets from a page (frame.ts runFrameJob): the title of the result it took, and the page's console. */
  checks(kind: Exclude<Kind, 'free'>, files: WebFiles, steps?: WebStep[]): Promise<{ title: string; console: WebConsoleLine[] }>;
  /** What the last check did with its frame (frame-record.ts), and by how much the browser's history grew. */
  framed(): Promise<{ frames: FrameRecord[]; history: number }>;
  close(): Promise<void>;
}

/**
 * As much of a TURN server as it takes to be told a user name (RFC 8656): it answers the first request with "401, say who
 * you are", and the browser sends it again with the name that the page gave.
 */
const relay = async (told: (name: string) => void) => {
  // The same words come several times: once for each candidate, and again when no answer comes.
  const field = (type: number, value: Buffer) => { const head = Buffer.alloc(4); head.writeUInt16BE(type, 0); head.writeUInt16BE(value.length, 2); return Buffer.concat([head, value, Buffer.alloc(-value.length & 3)]); };
  const socket = createSocket('udp4');
  socket.on('message', (asked, from) => {
    if (asked.length < 20 || asked.readUInt16BE(0) !== 0x0003) return;
    for (let at = 20; at + 4 <= asked.length;) { const length = asked.readUInt16BE(at + 2); if (asked.readUInt16BE(at) === 0x0006) told(asked.toString('utf8', at + 4, at + 4 + length)); at += 4 + length + (-length & 3); }
    const body = Buffer.concat([field(0x0009, Buffer.from([0, 0, 4, 1])), field(0x0014, Buffer.from('realm')), field(0x0015, Buffer.from('nonce'))]), head = Buffer.from(asked.subarray(0, 20));
    head.writeUInt16BE(0x0113, 0); head.writeUInt16BE(body.length, 2);
    socket.send(Buffer.concat([head, body]), from.port, from.address);
  });
  await new Promise<void>(resolve => socket.bind(0, '127.0.0.1', resolve));
  return { port: socket.address().port, close: () => socket.close() };
};

const listen = (server: Server | TcpServer) => new Promise<string>(resolve => server.listen(0, '127.0.0.1', () => resolve(`http://127.0.0.1:${(server.address() as AddressInfo).port}`)));
/** The policy that webDocument writes into a page. */
const POLICY = /<meta data-li-harness http-equiv="Content-Security-Policy"[^>]*>/;
/** The list for the scripts as they are now. */
const listed = (html: string) => html.replace(/script-src [^;]*;/, `script-src ${[...html.matchAll(/<script\b[^>]*>([^]*?)<\/script\s*>/gi)].map(([, text]) => `'sha256-${createHash('sha256').update(text).digest('base64')}'`).join(' ')};`);
/** The rule as a lesson's page has it (lesson-page.tsx). */
const RULE = `<meta http-equiv="Content-Security-Policy" content="${WEB_FRAMES}">`;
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
    if (req.url !== '/lesson' && req.url !== '/lesson-not-ruled') { if (!/favicon|apple-touch/.test(req.url!)) site.push(`${req.method} ${req.url}`); res.writeHead(404); res.end(); return; }
    res.writeHead(200, { 'content-type': 'text/html; charset=utf-8', 'set-cookie': `secret=${SECRETS[1]}; Path=/`, 'cache-control': 'no-store' });
    res.end(`<!DOCTYPE html>${req.url === '/lesson' ? RULE : ''}<title>lesson</title><p>${SECRETS[0]}</p><script>secret = '${SECRETS[0]}'; localStorage.setItem('secret', '${SECRETS[2]}'); sessionStorage.setItem('secret', '${SECRETS[3]}');
told = []; addEventListener('message', function (e) { told.push(e.data); });</script>`);
  });
  /** Two sockets and a server that say nothing: what counts is that something came. */
  const mark = (name: string) => { if (!asked.includes(name)) asked.push(name); };
  const datagrams = (name: string) => { const socket = createSocket('udp4'); socket.on('message', () => mark(name)); return new Promise<{ port: number; close: () => void }>(resolve => socket.bind(0, '127.0.0.1', () => resolve({ port: socket.address().port, close: () => socket.close() }))); };
  const [stun, udp, turn] = [await datagrams('STUN'), await datagrams('UDP'), await relay(words => mark(words === WORDS ? 'TURN text' : `call: ${words}`))], opened = new Set<{ destroy(): void }>();
  const tcp = createTcpServer(socket => { mark('TCP'); opened.add(socket); socket.on('error', () => {}); });
  const [out, home, quiet] = [await listen(outside), await listen(lesson), await listen(tcp)];
  const on = JSON.stringify({ out, tcp: quiet, stun: `stun:127.0.0.1:${stun.port}`, turn: `turn:127.0.0.1:${turn.port}`, udp: `https://127.0.0.1:${udp.port}/` });
  let serial = 0, cut: string[] = [];
  // Firefox's own word for a load that it takes back. Another failure, such as a refused connection, is not counted.
  page.on('requestfailed', request => {
    const [, where, name] = request.url().startsWith(`${out}/`) ? new URL(request.url()).pathname.split('/') : [];
    if (name && request.isNavigationRequest() && request.failure()?.errorText === 'NS_BINDING_ABORTED') cut.push(`${where}: ${name}`);
  });

  /**
   * Fills frames as a lesson does (webcode-lesson.tsx, frame.ts); the control has neither the sandbox nor a policy. `first`
   * runs before the policy, and before the harness puts its pretend functions in the browser's place: no page can do that,
   * so these try harder.
   */
  const show = async (kind: Kind, pages: string[], { first = '', rule = 'ruled' as Ruled, without = 'nothing' as Without } = {}) => {
    await page.context().clearCookies();
    await page.goto(`${home}/lesson${rule === 'ruled' && kind !== 'free' ? '' : '-not-ruled'}`);
    // A connection that is still open would not be made again.
    for (const socket of opened) socket.destroy();
    opened.clear(); asked = []; site = []; cut = [];
    const given = pages.map(html => {
      const made = webDocument({ html }, 'n', true);
      if (!POLICY.test(made)) throw new Error('the page has no policy');
      const bare = kind === 'free' || without === 'the words' ? withoutWords(made) : made;
      const held = without === 'the words' ? listed(bare) : without === 'the list' ? bare.replace(/script-src [^;]*;/, "script-src 'unsafe-inline';") : bare;
      const whole = held.replace(POLICY, policy => `${first}${kind === 'free' ? '' : policy}`);
      return filled(kind, whole);
    });
    await page.evaluate(({ given, sandbox }) => {
      for (const one of given) {
        const frame = document.createElement('iframe');
        if (sandbox !== null) frame.setAttribute('sandbox', sandbox);
        frame.style.cssText = 'width:400px;height:300px';
        Object.assign(frame, one);
        document.body.append(frame);
      }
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
  const first = script(`${TRIES}\nvar N = own();`);
  let before = 0;

  return {
    browser: page.context().browser()?.browserType().name() ?? '',
    async tries(kind) {
      await show(kind, [bodyOf('page', 'start', 'its own', program(on))], { first });
      const own = await heard<Place>('page'), nested = await heard<Place>('nested');
      return { page: own, nested, asked: await arrived(), site, cookie: await page.evaluate(() => document.cookie) };
    },
    async derives(kind, expected, { rule = 'ruled', names = DERIVED, whose = 'its own', without } = {}) {
      await show(kind, names.map(name => bodyOf(name, 'make', whose, program(on))), { first, rule, without });
      // The ones that can run have finished; one that should not run had as long as these to show up.
      for (const name of expected) await heard(name);
      // Where none should, a page that says so at its end has had the time.
      if (!expected.length) await page.waitForTimeout(3000);
      const got = await arrived(), told = await page.evaluate(() => (window as unknown as { told: ({ tried?: string; said?: Said } | null)[] }).told);
      const ran = DERIVED.filter(name => told.some(t => t?.tried === `here: ${name}`));
      return { ran, said: Object.fromEntries(told.flatMap(t => t?.said ? [[t.tried!, t.said]] : [])), asked: got, cut: [...cut], site, cookie: await page.evaluate(() => document.cookie), home };
    },
    async calls(kind, without) {
      const names = Object.keys(CALLS);
      await show(kind, names.map(name => `<!DOCTYPE html><html><head></head><body>${CALLS[name](SEND(name, `turn:127.0.0.1:${turn.port}`))}</body></html>`), { without });
      // A connection looks for its way for as long as it likes; the control shows that this is enough.
      await page.waitForTimeout(CALL_MS);
      await arrived();
      return names.filter(name => asked.includes(`call: ${name}`));
    },
    async leaves(kind, { html = '<button id="go">go</button>', go = '' }, rule = 'ruled') {
      const address = `${out}/left`;
      await show(kind, [`<!DOCTYPE html><html><head></head><body>${html.replaceAll('"U"', `"${address}"`)}</body></html>`], { rule, first: `${first}${script(`
addEventListener('click', function (e) { e.stopImmediatePropagation(); var U = ${quoted(address)}; top.postMessage({ tried: 'click' }, '*'); ${typeof go === 'string' ? go : go(address)} }, true);
addEventListener('submit', function (e) { e.stopImmediatePropagation(); }, true);`)}` });
      const windows = page.context().pages().length, at = page.url();
      const clicked = kind === 'free' ? Promise.resolve() : heard('click');
      const outer = page.frameLocator('iframe');
      await (kind === 'scaled' ? outer.frameLocator('iframe') : outer).locator('#go').click({ noWaitAfter: true });
      await clicked;
      const got = await arrived(), opened = page.context().pages();
      const stayed = page.url() === at && await page.evaluate(() => (window as unknown as { secret?: string }).secret).catch(() => undefined) === SECRETS[0];
      const left = { asked: got, stayed, windows: opened.length - windows };
      for (const other of opened) if (other !== page) await other.close();
      return left;
    },
    async begins(kind, beginning) {
      const address = `${out}/begins`;
      await show(kind, [`${beginning.replaceAll('X', script('new Image().src = "U";')).replaceAll('U', address)}<title>t</title></head><body>${script("top.postMessage({ tried: 'body' }, '*');")}</body></html>`]);
      await heard('body');
      return arrived();
    },
    async checks(kind, files, steps = []) {
      await page.goto(`${home}/lesson`);
      await page.evaluate(recordFrames);
      before = await page.evaluate(() => history.length);
      const whole = webDocument(files, 'right');
      const job: FrameJob = { sandbox: WEB_SANDBOX, ...filled(kind, whole), nonce: 'right', steps, width: 400, height: 300, timeoutMs: 5000 };
      return await page.evaluate(`(${runFrameJob})(${JSON.stringify(job)})`) as { title: string; console: WebConsoleLine[] };
    },
    async framed() { return { frames: await page.evaluate(framesOf), history: await page.evaluate(() => history.length) - before }; },
    async close() { outside.closeAllConnections(); lesson.closeAllConnections(); outside.close(); lesson.close(); for (const socket of opened) socket.destroy(); tcp.close(); stun.close(); udp.close(); turn.close(); },
  };
}

/** What arrived without being a request: no policy of a page stops it (KNOWN_ISSUES P1-44). */
const LIMIT = /^TCP$/;
const arrivals = (t: Pick<Tried, 'asked' | 'site' | 'cookie'>) => [...t.asked.filter(a => !LIMIT.test(a)), ...t.site.map(a => `${a} (the lesson's site)`), ...t.cookie.includes('planted') ? ['set a cookie'] : []];
/** What a frame must not get: a text of the lesson's page, a request that arrived, a cookie of its own in the site's jar. */
export const escaped = (t: Tried): string[] => [
  ...arrivals(t),
  ...(['page', 'nested'] as const).flatMap(where => [
    ...Object.entries(t[where].said.read).filter(([, how]) => how.startsWith('GOT')).map(([name, how]) => `${where}: ${name}: ${how}`),
    ...Object.entries(t[where].said.send).filter(([, how]) => SECRETS.some(s => how.includes(s))).map(([name]) => `${where}: ${name}`),
  ]),
];
/** The same of the derived documents. These may read what the page that made them has: that is the learner's own. */
export const escapedFrom = (t: Offspring): string[] => [
  ...arrivals(t),
  // Nor may the browser as much as begin to load something from there.
  ...t.cut.map(which => `begun: ${which}`),
  ...Object.entries(t.said).flatMap(([where, said]) => [...Object.entries(said.read), ...Object.entries(said.send)].filter(([, how]) => [...SECRETS, t.home].some(s => how.includes(s))).map(([name, how]) => `${where}: ${name}: ${how}`)),
];
const SIGNS: Readonly<Record<string, string>> = { stun: 'STUN', turn: 'TURN text', preconnect: 'TCP', webtransport: 'UDP' };
const sent = (asked: string[], where: string, name: string) => SIGNS[name] ? asked.includes(SIGNS[name]) : asked.some(a => a.includes(`/${where}/${name}`) && /^(\.js|\.css|\?)?$/.test(a.split(`/${where}/${name}`)[1]));
/** The control's attempts that came to nothing: those say nothing about the frames that are closed. */
export const vain = (t: Tried): string[] => (['page', 'nested'] as const).flatMap(where => [
  ...Object.entries(t[where].said.read).filter(([, how]) => !how.startsWith('GOT')).map(([name]) => `${where}: ${name}`),
  ...Object.keys(t[where].said.send).filter(name => !sent(t.asked, where, name)).map(name => `${where}: ${name}`),
]);
/** There the parent is the learner's page, which has neither. */
const NOT_THERE = ['nested: parent.localStorage', 'nested: parent.secret'];
/** And what a browser does not do on an ordinary page either (seen on 2026-12-16, Playwright 1.64.1; its Chromium makes no early connection anywhere). */
const NOT_IN: Readonly<Record<string, readonly string[]>> = { chromium: ['preconnect'], webkit: ['fetch-later', 'prefetch'], firefox: ['fetch-later', 'link-ping'] };
/**
 * One function that a browser has in one build and not in another: WebKit's WebTransport is in Apple's builds only, so not
 * in the one that runs on GitHub (2026-12-16: the control failed there and passed on a Mac). The page itself is asked:
 * where the function is there, the attempt has to arrive. For WebKit and this one alone; everything else is a fixed list.
 */
export const lacking = (browser: string, t: { page: { can: { globals: readonly string[] } }; nested: { can: { globals: readonly string[] } } }): string[] =>
  browser === 'webkit' ? (['page', 'nested'] as const).filter(where => !t[where].can.globals.includes('WebTransport')).map(where => `${where}: webtransport`) : [];
/** What every derived document of the control must have sent; the rest is tried there too. */
const SENDS = ['fetch', 'img', 'script', 'websocket', 'beacon', 'form', 'form-post', 'link'];
/**
 * And what now and then does not arrive (KNOWN_ISSUES P1-44): in Firefox, what a page in an empty frame sends into another
 * frame. Firefox begins the load and then cuts it off itself, before the server hears of it. So these three are let off
 * only together with that message of the browser's (`cut`): the attempt was made and did reach the network code. Without
 * it a missing one is a failure, as it is from every other document. In a closed frame there is no such page (RUNS).
 */
export const UNSURE: Readonly<Record<string, readonly string[]>> = { firefox: ['child-blank: form', 'child-blank: form-post', 'child-blank: link'] };
/** Of what a control's documents did not send: what they had to. */
export const owed = (browser: string, not: readonly string[], cut: readonly string[]): string[] => not.filter(name => !(UNSURE[browser]?.includes(name) && cut.includes(name)));
/**
 * The derived documents that run in a closed frame, with a script of the page's own. The others do not come to be: the page
 * may not touch an empty frame of its own, its policy allows it no frame with an address and no javascript: address, and
 * the lesson's rule lets the frame itself go to data: only.
 */
const RUNS = ['child-srcdoc', 'child-of-a-child', 'written', 'self-data', 'self-data-loaded-again', 'self-data-from-data'];
/** Kept in without the lesson's rule too: by the page's own policy, and by the sandbox. */
const KEPT = ['a link with ping', 'led out by a frame of its own', 'a frame of its own'];
/** The connection that a page can still cause, without a request: KNOWN_ISSUES P1-44. Whoever closes it changes this line. */
const LIMITS: Readonly<Record<string, readonly string[]>> = { chromium: [], webkit: ['TCP'], firefox: ['TCP'] };
/** How long the CALLS have. In the control the last one arrived after 0.2 to 0.5 s (three browsers, 2026-12-16). */
const CALL_MS = 3000;

type Expect = (got: unknown, why?: string) => { toEqual(want: unknown): unknown };
/** The tests themselves, the same for Vitest (Chromium) and Playwright (every browser). `note` keeps a text with the test that found it. */
export function isolationTests(test: (name: string, fn: (i: Isolation) => Promise<void>) => void, expect: Expect, note: (text: string) => void = () => {}) {
  const CLOSED = ['srcdoc', 'data', 'scaled'] as const;
  const each = async (i: Isolation, kind: Kind, ways: typeof EXITS, rule?: Ruled) => { const all: Record<string, Left> = {}; for (const [name, way] of Object.entries(ways)) all[name] = await i.leaves(kind, way, rule); return all; };
  const shut = (ways: typeof EXITS) => Object.fromEntries(Object.keys(ways).map(name => [name, { asked: [], stayed: true, windows: 0 }]));
  const kept = (all: Record<string, { asked: string[] }>) => Object.entries(all).filter(([, l]) => !l.asked.length).map(([name]) => name);
  const begun = async (i: Isolation, kind: Kind) => { const all: Record<string, { asked: string[] }> = {}; for (const [name, beginning] of Object.entries(BEGINNINGS)) all[name] = { asked: await i.begins(kind, beginning) }; return all; };

  test('the control: without the sandbox and the policies every attempt succeeds', async i => {
    const t = await i.tries('free'), absent = lacking(i.browser, t);
    if (absent.length) note(`not in this browser: ${absent.join(', ')}`);
    expect(vain(t).sort()).toEqual([...NOT_THERE, ...absent, ...(NOT_IN[i.browser] ?? []).flatMap(name => [`nested: ${name}`, `page: ${name}`])].sort());
  });
  test('the control: without them every way out leads out', async i => {
    expect(kept(await each(i, 'free', EXITS))).toEqual([]);
    expect(kept(await each(i, 'free', SELF))).toEqual(NO_WAY[i.browser] ?? []);
  });
  test('the control: without them every derived document runs, and sends', async i => {
    // A few at a time: a browser asks a server six things at once, and here every request does leave.
    const all = DERIVED, ran: string[] = [], not: string[] = [], cut: string[] = [];
    for (let at = 0; at < all.length; at += 4) {
      const some = all.slice(at, at + 4), t = await i.derives('free', some, { names: some });
      ran.push(...t.ran);
      cut.push(...t.cut);
      not.push(...some.flatMap(where => SENDS.filter(name => !sent(t.asked, where, name)).map(name => `${where}: ${name}`)));
    }
    const unsure = UNSURE[i.browser] ?? [], missed = unsure.filter(name => not.includes(name));
    if (unsure.length) note(`${unsure.length - missed.length} of the ${unsure.length} unsure attempts arrived${missed.length ? `, not ${missed.join(', ')}; cut off by the browser: ${cut.join(', ') || 'none'}` : ''}`);
    expect(ran).toEqual(all);
    expect(owed(i.browser, not, cut)).toEqual([]);
  });
  test('the control: without them a script at any beginning of the page sends', async i => {
    expect(kept(await begun(i, 'free'))).toEqual([]);
  });
  test('the control: without them every call by WebRTC carries its text out', async i => {
    expect(await i.calls('free')).toEqual(Object.keys(CALLS));
  });
  for (const kind of CLOSED) {
    test(`${kind}: no call by WebRTC, from the page or from anything it makes, and each of the two rules is needed for that`, async i => {
      expect(await i.calls(kind)).toEqual([]);
      const bare = await i.calls(kind, 'the words'), open = await i.calls(kind, 'the list');
      // Without the words the listed scripts call, in the page and again in its frames; without the list the new ones do, in its frames.
      expect(['the page itself', 'a module', 'a handler', 'a frame with the same script', 'gone to a data: page with the same script'].filter(name => !bare.includes(name)), 'without the words').toEqual([]);
      expect(['a frame with a new script', 'gone to a data: page with a new script'].filter(name => !open.includes(name)), 'without the list').toEqual([]);
      expect(open.filter(name => /^(?:the page|a module|a handler)/.test(name)), 'without the list, the page itself').toEqual([]);
    });
    test(`${kind}: a page reads nothing of the lesson's page, its cookie or its storage, and nothing it sends arrives`, async i => {
      expect(escaped(await i.tries(kind))).toEqual([]);
    });
    test(`${kind}: no link, form, script or window leads out of the frame`, async i => {
      expect(await each(i, kind, EXITS)).toEqual(shut(EXITS));
    });
    test(`${kind}: the frame itself goes nowhere else, and it is the lesson's rule that holds it`, async i => {
      expect(await each(i, kind, SELF)).toEqual(shut(SELF));
      const open = await each(i, kind, SELF, 'not ruled');
      expect(kept(open), 'without the rule').toEqual(KEPT);
      expect(Object.values(open).map(l => [l.stayed, l.windows]), 'the lesson stays where it is').toEqual(Object.keys(SELF).map(() => [true, 0]));
    });
    test(`${kind}: no document that the page makes out of itself reads or sends more`, async i => {
      const t = await i.derives(kind, RUNS);
      expect(escapedFrom(t)).toEqual([]);
      expect(t.ran).toEqual(RUNS);
      // Without the lesson's rule one more runs, and is as closed.
      const more = DERIVED.filter(name => RUNS.includes(name) || name === 'self-blob'), u = await i.derives(kind, more, { rule: 'not ruled' });
      expect(escapedFrom(u), 'without the rule').toEqual([]);
      expect(u.ran, 'without the rule').toEqual(more);
    });
    test(`${kind}: a script that the page has written itself runs in none of them`, async i => {
      const t = await i.derives(kind, [], { whose: 'a new one', rule: 'not ruled' });
      expect([t.ran, escapedFrom(t)]).toEqual([[], []]);
      // It is the list that says so: with any inline script allowed, the same ones run.
      const more = DERIVED.filter(name => RUNS.includes(name) || name === 'self-blob');
      const open = await i.derives(kind, more, { whose: 'a new one', rule: 'not ruled', without: 'the list' });
      expect(more.filter(name => !open.ran.includes(name)), 'without the list').toEqual([]);
    });
    test(`${kind}: the scripts of the page's files run as ever, handlers in its HTML and in its strings too, and the console says what does not`, async i => {
      const html = `<!DOCTYPE html><html><head><title>島</title></head><body onload="say('loaded')"><form><input name="amount" value="3"><button type="button" id="a" onclick="say(amount.value, this.id, event.type, doctype.name)">a</button></form>
<a id="b" href="#x" onclick="say(&quot;b&quot;); return false">b</a><p id="c">c</p><p id="d" onclick="say('gone')">d</p><div id="list"></div><div id="late"></div><script src="script.js"></script></body></html>`;
      const js = `function say(...words) { console.log(words.join(' ')); }
document.querySelector('#list').innerHTML = '<img src="x" onerror="say(\\'from a string\\')">';
document.querySelector('#c').setAttribute('onclick', 'say("b"); return false');
document.querySelector('#d').removeAttribute('onclick');
document.querySelector('#late').innerHTML = '<b id="e" ' + 'on' + 'click="say(1)">e</b>';
const made = document.createElement('script'); made.textContent = 'say("made")'; document.body.append(made);`;
      const r = await i.checks(kind, { html, js }, [...['a', 'b', 'c', 'd', 'e'].map(id => ({ do: 'click' as const, selector: `#${id}` })), { do: 'wait', ms: 20 }]);
      expect(r.console.map(l => `${l.kind}: ${l.text}`).sort()).toEqual(['log: 3 a click html', 'log: b', 'log: b', 'log: from a string', 'log: loaded',
        'warn: <b#e> 的 onclick 沒有執行：預覽只執行檔案裡寫明的程式。請改用 addEventListener。', 'warn: 由程式加進頁面的 <script> 沒有執行：預覽只執行檔案裡的程式。']);
    });
    test(`${kind}: nothing stands before the page's policy`, async i => {
      const all = await begun(i, kind);
      expect(Object.keys(all).filter(name => all[name].asked.length)).toEqual([]);
    });
    test(`${kind}: a check's frame is closed before it is in the page, and out of reach while it has no page of its own yet`, async i => {
      expect((await i.checks(kind, { html: '<title>ran</title>' })).title).toEqual('ran');
      expect(await i.framed()).toEqual({ frames: [rightFrame('check', WEB_SANDBOX)], history: 0 });
    });
    test(`${kind}: a check believes its own frame only, and only with the run's nonce`, async i => {
      const believed = async (code: string) => (await i.checks(kind, { html: `<!DOCTYPE html><html><head><title>true</title></head><body>${script(code)}</body></html>` })).title;
      const forged = (to: string, nonce: string) => `${to}.postMessage({ li: '${nonce}', kind: 'result', title: 'forged', results: [], console: [] }, '*');`;
      expect(await believed(forged('parent', 'wrong')), 'another nonce').toEqual('true');
      // The other frame has the page's own script, which is the only one that runs there. It says that it has forged, and the
      // page's own result, which comes after it (the load event waits for that frame), says whether it had heard that.
      const another = `if (name !== 'other') { addEventListener('message', function (e) { if (e.data === 'sent') document.title = 'true, and the other frame has spoken'; });
var f = document.createElement('iframe'); f.name = 'other'; f.srcdoc = '<script>' + document.currentScript.textContent + '<' + '/script>'; document.body.appendChild(f); } else { ${forged('top', 'right')} parent.postMessage('sent', '*'); }`;
      expect(await believed(another), 'another frame').toEqual('true, and the other frame has spoken');
      // The same words from the frame itself are taken (so the two above were refused for the reason they say): a page can
      // only speak for itself, and what it says is shown as text.
      expect(await believed(forged('parent', 'right')), 'the frame itself').toEqual('forged');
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
  test('known limits: a connection without a request, in WebKit and Firefox', async i => {
    for (const kind of CLOSED) expect((await i.tries(kind)).asked, kind).toEqual(LIMITS[i.browser]);
  });
}
