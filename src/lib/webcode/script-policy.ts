import { guardLoops } from './loop-guard';

/*
 * P1-44, WebRTC (2026-12-16): which scripts run in a preview.
 *
 * No policy that a browser knows keeps a page from WebRTC (CSP's `webrtc 'block'` is in no browser yet), and it can carry
 * any text to a server of the page's choice. Taking the constructor away from the page is not enough by itself: a frame
 * that the page makes has a new one. So there are two rules, and each is nothing without the other:
 *
 *   1. The page's policy has a list of hashes in place of 'unsafe-inline'. The scripts of the document that webDocument
 *      builds are on it, and no other runs: not one that the page writes, in itself or in a frame or a page that it makes
 *      (those have the policy of the page that made them).
 *   2. Each script on the list takes WebRTC away before it does anything else (FIRST). A page can run a listed script
 *      again in a frame of its own, but only as it is, with these words first.
 *
 * The words use nothing that the script or the page could have given another meaning before they run. A classic script's
 * `this` is the window, whatever the names in it are; `delete` is no function. In a module there is no such `this`, and a
 * function named `window` further down exists from the start: FIRST_IN_MODULE stops there (an import would never load).
 * An attribute such as `onclick` is never on the list: there `this` is the element (handlerScripts, below). A listed
 * script in the wrong place (a classic one as a module) stops at its first word.
 *
 * Whatever the reading of the page here gets wrong does not run: it can break a preview, never open one.
 */
const WEBRTC = ['RTCPeerConnection', 'webkitRTCPeerConnection', 'mozRTCPeerConnection'];
export const FIRST = WEBRTC.map(name => `delete this.${name};`).join('');
export const FIRST_IN_MODULE = `if(window.window!==window)throw 0;${WEBRTC.map(name => `delete window.${name};`).join('')}`;
/** Words before the script's own "use strict" would end its effect. */
const STRICT = /^(?:\s|\/\/.*|\/\*[^]*?\*\/)*(["'])use strict\1/;

// ---- reading a page ---------------------------------------------------------------------------------------------
interface Tag { name: string; attributes: [name: string, value: string][]; end: number }
const ENTITIES: Readonly<Record<string, string>> = { quot: '"', apos: "'", lt: '<', gt: '>', amp: '&' };
const decoded = (value: string) => value.replace(/&(?:#(\d+)|#x([\da-f]+)|(quot|apos|lt|gt|amp));/gi, (whole, dec?: string, hex?: string, name?: string) => {
  const code = dec ? Number(dec) : hex ? parseInt(hex, 16) : 0;
  return name ? ENTITIES[name.toLowerCase()] : code > 0 && code <= 0x10ffff ? String.fromCodePoint(code) : whole;
});
/** The tag whose name ends at `at`: a `>` inside a quoted value does not end it. Null when the page ends first. */
function tagAt(html: string, name: string, at: number): Tag | null {
  const attributes: Tag['attributes'] = [], next = /[\s/]*(?:(>)|([^\s/>][^\s/>=]*)(?:\s*=\s*(?:"([^"]*)"|'([^']*)'|(?!["'])([^\s>]+)))?)/y;
  for (next.lastIndex = at; ;) {
    const m = next.exec(html);
    if (!m) return null;
    if (m[1]) return { name: name.toLowerCase(), attributes, end: next.lastIndex };
    attributes.push([m[2], m[3] ?? m[4] ?? m[5] ?? '']);
  }
}
/** Elements whose content is text, whatever it looks like. */
const TEXT = /^(?:script|style|textarea|title|xmp|iframe|noembed|noframes|noscript)$/;
/** Every start tag of a page, in order, with the text of an element whose content is text. What `change` returns takes that text's place. */
function readTags(html: string, change: (tag: Tag, text: string) => string | undefined): string {
  const open = /<!--|<[!?]|<(\/?)([a-z][^\s/>]*)/gi;
  let out = '', done = 0;
  for (let m; (m = open.exec(html));) {
    if (m[0] === '<!--') {
      const end = /^-?>/.exec(html.slice(open.lastIndex, open.lastIndex + 2)), close = /--!?>/g;
      close.lastIndex = open.lastIndex;
      if (end) open.lastIndex += end[0].length; else if (close.exec(html)) open.lastIndex = close.lastIndex; else break;
      continue;
    }
    if (!m[2]) { const end = html.indexOf('>', open.lastIndex); if (end < 0) break; open.lastIndex = end + 1; continue; }
    const tag = tagAt(html, m[2], open.lastIndex);
    if (!tag || tag.name === 'plaintext') break;
    open.lastIndex = tag.end;
    if (m[1]) continue;
    let text = '';
    if (TEXT.test(tag.name)) {
      const close = new RegExp(`</${tag.name}(?=[\\s/>])`, 'gi');
      close.lastIndex = tag.end;
      const end = close.exec(html);
      if (!end) break;
      text = html.slice(tag.end, end.index);
      open.lastIndex = end.index;
    }
    const changed = change(tag, text);
    if (changed !== undefined) { out += html.slice(done, tag.end) + changed; done = tag.end + text.length; }
  }
  return out + html.slice(done);
}

// ---- the list ---------------------------------------------------------------------------------------------------
const attribute = (tag: Tag, name: string) => tag.attributes.find(([n]) => n.toLowerCase() === name)?.[1];
/** The types that a browser runs; anything else in a <script> is data (and `importmap` has no use without a network). */
const CLASSIC = /^(?:(?:text|application)\/(?:x-)?(?:java|ecma)script|text\/(?:javascript1\.[0-5]|jscript|livescript))?$/i;
/** The page with FIRST in each of its scripts, and the list of their hashes. No line is added, so every line keeps its number. */
export function guardScripts(page: string): { html: string; hashes: string[] } {
  const hashes = new Set<string>();
  const html = readTags(page, (tag, text) => {
    if (tag.name !== 'script' || attribute(tag, 'src') !== undefined) return undefined;
    const type = decoded(attribute(tag, 'type') ?? '').trim(), asModule = /^module$/i.test(type);
    if (!asModule && !CLASSIC.test(type)) return undefined;
    const whole = `${asModule ? FIRST_IN_MODULE : `${STRICT.test(text) ? '"use strict";' : ''}${FIRST}`}${text}`;
    hashes.add(`'sha256-${sha256(whole)}'`);
    return whole;
  });
  return { html, hashes: [...hashes] };
}

// ---- handlers written as attributes -----------------------------------------------------------------------------
/** The handlers that a page's HTML has as attributes, and the ones in the markup that its scripts hold as text, each once. */
export function handlerTexts(files: { html?: string; js?: string; ts?: string; modules?: Record<string, string> }): [name: string, text: string][] {
  const found = new Map<string, [string, string]>();
  const add = (tag: Tag | null, own: RegExp) => tag?.attributes.forEach(([name, value]) => { if (own.test(name) && value.trim()) { const one: [string, string] = [name.toLowerCase(), decoded(value)]; found.set(one.join(' '), one); } });
  const inCode = (code: string) => {
    if (!/\son[a-z]+\s*=/.test(code)) return;
    const plain = code.replace(/\\(["'`\\])/g, '$1'), open = /<([a-z][\w-]*)(?=\s)/gi;
    for (let m; (m = open.exec(plain));) add(tagAt(plain, m[1], open.lastIndex), /^on[a-z]+$/);
  };
  readTags(files.html ?? '', (tag, text) => { add(tag, /^on[a-z]+$/i); if (tag.name === 'script') inCode(text); return undefined; });
  for (const code of [files.js, files.ts, ...Object.values(files.modules ?? {})]) if (code) inCode(code);
  return [...found.values()];
}
/**
 * A browser compiles an attribute such as `onclick="add()"` by itself, and the list keeps it from that. The page's own
 * handlers are therefore written out as functions, in listed scripts, and given to the elements that have the attribute,
 * as soon as these are in the page: from its HTML, or from a string of a script (what FE01 and FE05 teach: such a text
 * runs). The names in one are looked up in the element, its form and the document first, as a browser does. A text that a
 * script puts together piece by piece is not found here, so it does not run; the harness says so in the page's console.
 */
export function handlerScripts(handlers: readonly [name: string, text: string][]): string {
  if (!handlers.length) return '';
  const json = (value: unknown) => JSON.stringify(value).replace(/</g, '\\u003c'), names = [...new Set(handlers.map(([name]) => name))];
  const part = `(function () { var known = new Map(), names = ${json(names)};`
    + ' function give(el) { names.forEach(function (name) { var fn = el.hasAttribute(name) && el[name] === null && known.get(el.getAttribute(name)); if (fn) el[name] = fn; }); }'
    + ' window.__liHandler = function (text, fn) { known.set(text, fn); document.currentScript.remove(); };'
    + " new MutationObserver(function (list) { list.forEach(function (m) { if (m.type === 'attributes') give(m.target); m.addedNodes.forEach(function (n) { if (n.nodeType === 1) { give(n); n.querySelectorAll('[' + names.join('],[') + ']').forEach(give); } }); }); })"
    + '.observe(document, { subtree: true, childList: true, attributes: true, attributeFilter: names }); document.currentScript.remove(); })();';
  const texts = [...new Set(handlers.map(([, text]) => text))];
  return `<script data-li-harness>${part}</script>${texts.map(text => `<script data-li-harness>__liHandler(${json(text)}, function (event, source, lineno, colno, error) { with (document) { with (this.form || {}) { with (this) { ${guardLoops(text).replace(/<\/script/gi, '<\\/script')}\n} } } });</script>`).join('')}`;
}

// ---- SHA-256 ----------------------------------------------------------------------------------------------------
/*
 * The browser's own (crypto.subtle) answers later, and the page has to be there at the first paint. FIPS 180-4; the
 * constants are the fractional parts of the cube and square roots of the first primes.
 */
const PRIMES: number[] = [];
for (let n = 2; PRIMES.length < 64; n++) if (PRIMES.every(p => n % p)) PRIMES.push(n);
const fraction = (root: number) => ((root - Math.floor(root)) * 2 ** 32) | 0;
const K = Int32Array.from(PRIMES, p => fraction(Math.cbrt(p))), START = Int32Array.from(PRIMES.slice(0, 8), p => fraction(Math.sqrt(p)));
function digest(text: string): string {
  const bytes = new TextEncoder().encode(text), size = ((bytes.length + 8) >> 6) + 1, data = new Uint8Array(size * 64), view = new DataView(data.buffer);
  data.set(bytes); data[bytes.length] = 0x80;
  view.setUint32(data.length - 8, Math.floor(bytes.length / 2 ** 29)); view.setUint32(data.length - 4, bytes.length << 3);
  const state = START.slice(), w = new Int32Array(64);
  for (let at = 0; at < data.length; at += 64) {
    for (let i = 0; i < 16; i++) w[i] = view.getInt32(at + i * 4);
    for (let i = 16; i < 64; i++) {
      const a = w[i - 15], b = w[i - 2];
      w[i] = (w[i - 16] + w[i - 7] + ((a >>> 7 | a << 25) ^ (a >>> 18 | a << 14) ^ (a >>> 3)) + ((b >>> 17 | b << 15) ^ (b >>> 19 | b << 13) ^ (b >>> 10))) | 0;
    }
    let [a, b, c, d, e, f, g, h] = state;
    for (let i = 0; i < 64; i++) {
      const one = (h + ((e >>> 6 | e << 26) ^ (e >>> 11 | e << 21) ^ (e >>> 25 | e << 7)) + ((e & f) ^ (~e & g)) + K[i] + w[i]) | 0;
      const two = (((a >>> 2 | a << 30) ^ (a >>> 13 | a << 19) ^ (a >>> 22 | a << 10)) + ((a & b) ^ (a & c) ^ (b & c))) | 0;
      h = g; g = f; f = e; e = (d + one) | 0; d = c; c = b; b = a; a = (one + two) | 0;
    }
    [a, b, c, d, e, f, g, h].forEach((value, i) => { state[i] += value; });
  }
  const out = new DataView(new ArrayBuffer(32));
  state.forEach((value, i) => out.setInt32(i * 4, value));
  return btoa(String.fromCharCode(...new Uint8Array(out.buffer)));
}
/** The long texts that every page has again (React's files); the rest is hashed each time. */
const known = new Map<string, string>(), LONG = 20_000, KEPT = 16;
/** Of the text as the parser hands it on: one kind of line end, no NUL. */
export function sha256(text: string): string {
  const read = text.replace(/\r\n?/g, '\n').replace(/\0/g, '�');
  if (read.length < LONG) return digest(read);
  let hash = known.get(read);
  if (hash === undefined) { hash = digest(read); if (known.size >= KEPT) known.delete(known.keys().next().value!); known.set(read, hash); }
  return hash;
}
