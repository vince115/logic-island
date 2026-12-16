// @vitest-environment jsdom
import { createHash } from 'node:crypto';
import { describe, expect, it } from 'vitest';
import { curriculum } from '@/content/curriculum';
import { webDocument } from '@/lib/webcode/lesson';
import { FIRST, FIRST_IN_MODULE, guardScripts, handlerTexts, sha256 } from '@/lib/webcode/script-policy';

/*
 * P1-44, WebRTC: only the scripts that webDocument knows may run in a preview, and each of them takes WebRTC away before
 * anything else, so that running one again in a frame of the page's own brings nothing back. What a browser makes of it is
 * in tests/support/webcode-isolation.ts; here is the text.
 */
const hash = (text: string) => `'sha256-${createHash('sha256').update(text, 'utf8').digest('base64')}'`;
const parsed = (doc: string) => new DOMParser().parseFromString(doc, 'text/html');
const policy = (doc: string) => /<meta data-li-harness http-equiv="Content-Security-Policy" content="([^"]*)">/.exec(doc)![1];
const JS = (s: Element) => !s.hasAttribute('src') && /^$|^module$|javascript/i.test(s.getAttribute('type') ?? '');
const PAGES = 2;
const all = (doc: string) => [...parsed(doc).querySelectorAll('script')].filter(JS);

describe('SHA-256', () => {
  it('is the one everybody else computes, for every length around a block and every kind of text', () => {
    for (const text of ['', 'abc', '島嶼 😀 é', ...Array.from({ length: 140 }, (_, n) => 'x'.repeat(n)), 'ab\n'.repeat(40_000)]) expect(`'sha256-${sha256(text)}'`, `${text.length} characters`).toBe(hash(text));
  });
  it('is of the text as the parser leaves it: one kind of line end', () => expect(sha256('a\r\nb\rc')).toBe(sha256('a\nb\nc')));
});

describe('the scripts of a page', () => {
  const page = (body: string) => guardScripts(`<!DOCTYPE html><html><head></head><body>${body}</body></html>`);
  const texts = (body: string) => [...parsed(page(body).html).querySelectorAll('script')].map(s => s.textContent);
  it('each begins with the words that take WebRTC away, on its first line, and is on the list', () => {
    const { html, hashes } = page('<script>one();\ntwo();</script><script type="module">three();</script><script type="text/javascript">four();</script>');
    const found = [...parsed(html).querySelectorAll('script')].map(s => s.textContent!);
    expect(found).toEqual([`${FIRST}one();\ntwo();`, `${FIRST_IN_MODULE}three();`, `${FIRST}four();`]);
    expect(hashes).toEqual(found.map(hash));
  });
  it('a script that begins with "use strict" stays strict', () => {
    for (const text of ["'use strict';\ngo();", '"use strict"; go();', "\n// a note\n/* and\nanother */ 'use strict'\ngo();"]) expect(texts(`<script>${text}</script>`)).toEqual([`"use strict";${FIRST}${text}`]);
    expect(texts("<script>go('use strict');</script>")).toEqual([`${FIRST}go('use strict');`]);
  });
  it('what is no script is left as it is, and is on no list', () => {
    for (const body of ['<script type="application/json">{"a":1}</script>', '<script type="importmap">{}</script>', '<script src="a.js">x</script>', '<!-- <script>a()</script> -->', '<!--><p>', '<textarea><script>a()</script></textarea>',
      '<style>/* <script>a()</script> */</style>', '<p title="<script>a()</script>">x</p>', "<p title='<script>'>x</p>", '<p data-a=<script>x</p>', '<iframe><script>a()</script></iframe>', '<noscript><script>a()</script></noscript>', '<script>never closed']) {
      expect(page(body), body).toEqual({ html: `<!DOCTYPE html><html><head></head><body>${body}</body></html>`, hashes: [] });
    }
  });
  it('a script after one of those is found', () => {
    for (const before of ['<!-->', '<!--->', '<!-- a --!>', '<!-- > -->', '<p title=">">', '<p title=\'"\'>', '<textarea>"</textarea>', '<br/>', '</p x=">">', '<?a ?>', '<a b = "c>" d>']) {
      expect(page(`${before}<SCRIPT\nid="a>b">go()</Script >`).hashes, before).toEqual([hash(`${FIRST}go()`)]);
    }
  });
});

describe('the words themselves', () => {
  const names = ['RTCPeerConnection', 'webkitRTCPeerConnection', 'mozRTCPeerConnection'];
  it('name every constructor, and no name that a script or a page could have given to something else', () => {
    for (const name of names) { expect(FIRST).toContain(`delete this.${name};`); expect(FIRST_IN_MODULE).toContain(`delete window.${name};`); }
    expect(FIRST).not.toMatch(/window|globalThis|self|\(/);
    expect(FIRST_IN_MODULE).toMatch(/^if\(window\.window!==window\)throw 0;/);
    expect(FIRST + FIRST_IN_MODULE).not.toMatch(/[\n<&"]/);
  });
});

/** A script that a page adds to itself: it does not run in a preview, so no lesson may teach it. */
const ADDS = /createElement(?:NS)?\s*\([^)]*['"`](?:svg:)?script['"`]|document\s*\.\s*write(?:ln)?\b|createContextualFragment/i;
describe('what the lessons teach', () => {
  it('finds each way to add a script', () => {
    for (const text of ["document.createElement('script')", 'document.createElement( "SCRIPT" )', "document.createElementNS('http://www.w3.org/2000/svg', 'script')", "document.write('x')", 'document.writeln(x)', 'range.createContextualFragment(html)']) expect(ADDS.test(text), text).toBe(true);
    for (const text of ["document.createElement('p')", 'document.querySelector("script")', '<script src="script.js" defer></script>', 'writeFile()']) expect(ADDS.test(text), text).toBe(false);
  });
  it('is never one of them, in the code or in the text of a lesson with web pages', () => {
    const found: string[] = [];
    let lessons = 0;
    const look = (id: string, v: unknown): void => {
      if (typeof v === 'string') { const m = ADDS.exec(v); if (m) found.push(`${id}: ${m[0]}`); }
      else if (v && typeof v === 'object') Object.values(v).forEach(one => look(id, one));
    };
    for (const { lessonId } of curriculum.lessons) if (curriculum.contents[lessonId]?.webCode) { lessons++; look(lessonId, curriculum.contents[lessonId]); }
    expect(found).toEqual([]);
    expect(lessons).toBeGreaterThanOrEqual(95);
  });
});

describe('handlers written as attributes', () => {
  it('are found in the HTML as the parser reads them, and in the markup of a string', () => {
    expect(handlerTexts({ html: '<button onclick="add(&quot;a&quot;, 1)" ONFOCUS=go()>x</button><p title=" onclick=no ">onclick="no"</p>' })).toEqual([['onclick', 'add("a", 1)'], ['onfocus', 'go()']]);
    expect(handlerTexts({ html: '', js: `el.innerHTML = '<img src="x" onerror="console.log(\\'被注入了\\')">';` })).toEqual([['onerror', "console.log('被注入了')"]]);
    expect(handlerTexts({ html: '', modules: { 'a.tsx': "const t = `<img src=\"x\" onerror=\"console.log('hi')\">`;" } })).toEqual([['onerror', "console.log('hi')"]]);
    expect(handlerTexts({ html: '<script>el.innerHTML = "<a onclick=\\"go()\\">";</script>' })).toEqual([['onclick', 'go()']]);
  });
  it('and nothing else is', () => {
    for (const js of ["el.onclick = 'a b';", "const onend = 'x y';", "button.onclick = () => go();", "<button onClick={go}>x</button>", "if (a < b && onload == 'x') {}", "addEventListener('click', on)"]) expect(handlerTexts({ html: '', js }), js).toEqual([]);
  });
});

describe('a whole preview', () => {
  it('has one list, of hashes only', () => {
    const doc = webDocument({ html: '<button onclick="go()">x</button>', css: 'p{}', js: "'use strict';\ngo();" }, 'n');
    expect(policy(doc)).toMatch(/; script-src(?: 'sha256-[A-Za-z0-9+/]{43}=')+; /);
    expect(policy(doc)).not.toMatch(/script-src[^;]*unsafe|nonce-|strict-dynamic|script-src-/);
    expect(all(doc).length).toBeGreaterThan(2);
    expect(all(doc).map(s => hash(s.textContent!)).filter(h => !policy(doc).includes(h))).toEqual([]);
  });
  // The first pages with a script of their own, of every lesson that has one: some 10 ms each.
  const pages = curriculum.lessons.flatMap(l => {
    const own: [string, { html: string }][] = [];
    const look = (v: unknown): void => {
      if (!v || typeof v !== 'object' || own.length === PAGES) return;
      if (Array.isArray(v)) return v.forEach(look);
      const o = v as Record<string, unknown>;
      if (typeof o.html === 'string' && !o.modules && (typeof o.js === 'string' || /<script/i.test(o.html))) own.push([l.lessonId, o as { html: string }]);
      Object.values(o).forEach(look);
    };
    look(curriculum.contents[l.lessonId]?.webCode);
    return own;
  });
  it('every script of the lessons\' pages, as a parser reads them, begins with the words and is listed', () => {
    const wrong: string[] = [];
    let own = 0;
    for (const [id, files] of pages) {
      const doc = webDocument(files, 'n', true), list = policy(doc);
      for (const s of all(doc)) {
        const text = s.textContent!;
        if (!s.hasAttribute('data-li-harness')) own++;
        if (!/^(?:"use strict";)?(?:delete this\.|if\(window\.window!==window\)throw 0;delete window\.)RTCPeerConnection;/.test(text) || !list.includes(hash(text))) wrong.push(`${id}: ${text.slice(0, 60)}`);
      }
    }
    expect(wrong).toEqual([]);
    expect([new Set(pages.map(([id]) => id)).size >= 40, own >= pages.length]).toEqual([true, true]);
  });
});
