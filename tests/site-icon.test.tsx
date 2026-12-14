import { readdirSync, readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { Braces } from 'lucide-react';
import { renderToStaticMarkup } from 'react-dom/server';
import { describe, expect, it } from 'vitest';

/*
 * The site's icon (2026-12-14, KNOWN_ISSUES: every full browser asked for /favicon.ico and got a 404). The two files are
 * the header's own mark, drawn here, with nothing loaded from elsewhere. They are plain files in public/, linked by the
 * root layout's metadata: Next.js builds a route handler for an icon in src/app, and the release preflight allows none.
 * That the pages link them and the site serves them is e2e/navigation.spec.ts's.
 */
const file = (path: string) => readFileSync(fileURLToPath(new URL(`../${path}`, import.meta.url)));
const svg = file('public/icon.svg').toString('utf8');
const paths = (markup: string) => [...markup.matchAll(/ d="([^"]+)"/g)].map(m => m[1]);

describe('the site icon', () => {
  it("is the header's mark: the same glyph, white on the accent colour", () => {
    expect(file('src/components/header.tsx').toString('utf8')).toContain('<Braces');
    expect(paths(svg)).toEqual(paths(renderToStaticMarkup(<Braces/>)));
    expect(paths(svg).length).toBeGreaterThan(0);
    const accent = /--accent:(#[0-9a-f]{6})/i.exec(file('src/app/globals.css').toString('utf8'))![1];
    expect(svg).toContain(`fill="${accent}"`);
    expect(svg).toContain('stroke="#fff"');
  });
  it('is no route of its own: no file of the app directory is one Next.js makes an icon route of', () => {
    const files = readdirSync(fileURLToPath(new URL('../src/app', import.meta.url)), { recursive: true }).map(String);
    expect(files.filter(f => /(^|\/)(favicon|icon\d*|apple-icon\d*|opengraph-image\d*|twitter-image\d*)\.\w+$/.test(f))).toEqual([]);
  });
  it('loads nothing: no script, no style sheet, no address but the SVG namespace', () => {
    expect(svg).not.toMatch(/<script|<style|<image|<use|href=|url\(/);
    expect(svg.match(/https?:[^"\s]+/g)).toEqual(['http://www.w3.org/2000/svg']);
  });
  it('has the sizes a browser tab, a bookmark and a desktop ask for in favicon.ico: 16, 32 and 48 px', () => {
    const ico = file('public/favicon.ico');
    expect([ico.readUInt16LE(0), ico.readUInt16LE(2)]).toEqual([0, 1]);
    const entries = Array.from({ length: ico.readUInt16LE(4) }, (_, i) => 6 + 16 * i)
      .map(at => ({ width: ico[at], height: ico[at + 1], size: ico.readUInt32LE(at + 8), from: ico.readUInt32LE(at + 12) }));
    expect(entries.map(e => [e.width, e.height])).toEqual([[16, 16], [32, 32], [48, 48]]);
    for (const e of entries) {
      const image = ico.subarray(e.from, e.from + e.size);
      expect(image.subarray(1, 4).toString('latin1')).toBe('PNG');
      expect([image.readUInt32BE(16), image.readUInt32BE(20)]).toEqual([e.width, e.height]);
    }
  });
});
