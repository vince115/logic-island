import { readdirSync, readFileSync } from 'node:fs';
import { join, relative, resolve } from 'node:path';
import { expect, test } from 'vitest';

/*
 * UI layers over a 3D map (docs/handoff/UI_LAYERS.md, 2026-12-16). A map is one layer: the element a scene puts its
 * canvas in is a stacking context of its own, so the labels a scene hangs over the canvas (drei gives each a z-index
 * from its depth, up to 16) are ordered among themselves only, and every panel laid over the map covers all of them.
 * The home map's was not, and the tip 碼頭 was drawn on top of the subjects sheet (z-index 3).
 *
 * e2e/scene-layers.spec.ts checks what the browser paints and what a click reaches. That suite runs on main, after a
 * merge; these two checks run on every pull request: the rule is in the stylesheets, and every scene uses it.
 */
const SRC = resolve(__dirname, '../src');
const files = (dir: string, end: string): string[] => readdirSync(dir, { withFileTypes: true }).flatMap(d => d.isDirectory() ? files(join(dir, d.name), end) : d.name.endsWith(end) ? [join(dir, d.name)] : []);
/** The declarations of the rule whose whole selector is `selector`, comments left out. */
const rule = (css: string, selector: string) => [...css.replace(/\/\*[\s\S]*?\*\//g, '').matchAll(/([^{}]+)\{([^{}]*)\}/g)].filter(([, s]) => s.trim() === selector).map(([, , body]) => body).join(';');

test('the element a scene draws in is a stacking context of its own, wherever it is styled', () => {
  const sheets = files(SRC, '.css').filter(file => /\.canvasWrap\s*\{/.test(readFileSync(file, 'utf8')));
  expect(sheets.map(file => relative(SRC, file)).sort()).toEqual(['components/islands/islands.module.css', 'components/world/world.module.css']);
  for (const file of sheets) expect(rule(readFileSync(file, 'utf8'), '.canvasWrap'), relative(SRC, file)).toMatch(/isolation:\s*isolate/);
});

test('every component that mounts a canvas puts it in that element', () => {
  // The shared stage (P9.8c) draws no element of its own: it moves its canvas into the stage of the scene on show.
  const SHARED = 'components/p9/shared-stage.tsx';
  const scenes = files(SRC, '.tsx').filter(file => /<Canvas[\s>]/.test(readFileSync(file, 'utf8'))).map(file => relative(SRC, file));
  expect(scenes).toContain(SHARED);
  for (const file of scenes.filter(file => file !== SHARED)) expect(readFileSync(join(SRC, file), 'utf8'), file).toMatch(/className=\{styles\.canvasWrap\}/);
});

test('no label in a scene is asked to win over the page with a large z-index', () => {
  // drei's zIndexRange is the labels' order inside the map, nearest first. The largest in use is 16; a larger one would
  // be an attempt to climb over a panel, which the map's own stacking context makes pointless.
  const ranges = files(SRC, '.tsx').flatMap(file => [...readFileSync(file, 'utf8').matchAll(/zIndexRange=\{\[(\d+),\s*(\d+)\]\}/g)].map(([, top, bottom]) => ({ file: relative(SRC, file), top: Number(top), bottom: Number(bottom) })));
  expect(ranges.length).toBeGreaterThan(0);
  expect(ranges.filter(r => r.top > 16 || r.bottom !== 0)).toEqual([]);
});
