import type { PreviewHeight } from '@/lib/webcode/preview-heights';
import { HALF_A_BUTTON, type HeightsFile } from './marks';
import type { Engine, Measured } from './measure';

/** Further apart than half of a button: look at the preview before taking the taller of the two. */
const APART = HALF_A_BUTTON;
const ENGINE_NAMES: readonly Engine[] = ['chromium', 'webkit', 'linux'];
/**
 * A frame drawn smaller is laid out at its own width, so in one browser it is as tall at every width of its place; WebKit
 * on a computer's window rounds it 1 to 2 px differently. More than that is a fault to find, not a height to keep: a frame
 * in a size container was at times 72 to 136 px taller in WebKit, and the tallest of those would have been kept for every
 * width and browser (2026-12-15).
 */
const FRAME_SAME = 2;

/** One height per width, the tallest of the three: room left over moves nothing, too little does. */
export function combine(rows: readonly Measured[], widths: readonly number[]): Record<string, PreviewHeight> {
  const at = new Map(rows.map(r => [`${r.id} ${r.engine} ${r.width}`, r])), out: Record<string, PreviewHeight> = {};
  for (const id of new Set(rows.map(r => r.id))) {
    const all = widths.map(width => ENGINE_NAMES.map(engine => {
      const r = at.get(`${id} ${engine} ${width}`);
      if (!r) throw new Error(`${id}：${engine} 沒有量到寬 ${width} px。`);
      return r;
    }));
    const heights = all.map(pair => Math.max(...pair.map(r => r.height))), frames = all.flat().flatMap(r => r.drawn ? [r.drawn] : []);
    for (const engine of ENGINE_NAMES) {
      const tall = all.flat().filter(r => r.engine === engine && r.drawn).map(r => r.drawn![0]), low = Math.min(...tall), high = Math.max(...tall);
      if (high - low > FRAME_SAME) throw new Error(`${id}：${engine} 量到縮小顯示的框不是每個寬度都一樣高（${low}～${high} px）。框照自己的寬度排版，高度不該跟著預覽的寬度改變：請先查出原因。`);
    }
    while (heights.length > 1 && heights.at(-1) === heights.at(-2)) heights.pop();
    out[id] = { heights, ...(frames.length ? { drawn: [Math.max(...frames.map(f => f[0])), frames[0][1]] } : {}) };
  }
  return out;
}

/** The previews whose two browsers are far apart, with the widths where they are: the furthest first. */
export function engineDifferences(rows: readonly Measured[]) {
  const webkit = new Map(rows.filter(r => r.engine === 'webkit').map(r => [`${r.id} ${r.width}`, r])), all = (r: Measured) => r.height + (r.drawn?.[0] ?? 0);
  const apart = new Map<string, { width: number; chromium: number; webkit: number }[]>();
  for (const c of rows.filter(r => r.engine === 'chromium')) {
    const w = webkit.get(`${c.id} ${c.width}`);
    if (w && Math.abs(all(c) - all(w)) > APART) apart.set(c.id, [...apart.get(c.id) ?? [], { width: c.width, chromium: all(c), webkit: all(w) }]);
  }
  return [...apart].map(([id, widths]) => ({ id, most: Math.max(...widths.map(w => Math.abs(w.chromium - w.webkit))), widths: widths.toSorted((a, b) => a.width - b.width) }))
    .sort((a, b) => b.most - a.most);
}

/**
 * The previews that the fonts of Linux make taller than this computer's do, by more than half a button: the furthest first.
 * The room is kept, but a Mac's reader sees it as a blank, and a system with other fonts may need more. So the lesson's
 * layout comes first: a text field without a width, or a column that a long word only just fits (docs/planning/CLICK_LOST_B_PLAN.md).
 */
export function fontDifferences(rows: readonly Measured[]) {
  const all = (r?: Measured) => r ? r.height + (r.drawn?.[0] ?? 0) : 0, at = new Map(rows.map(r => [`${r.id} ${r.engine} ${r.width}`, r]));
  const apart = new Map<string, { width: number; here: number; linux: number }[]>();
  for (const l of rows.filter(r => r.engine === 'linux')) {
    const here = Math.max(...(['chromium', 'webkit'] as const).map(e => all(at.get(`${l.id} ${e} ${l.width}`))));
    if (all(l) - here > APART) apart.set(l.id, [...apart.get(l.id) ?? [], { width: l.width, here, linux: all(l) }]);
  }
  return [...apart].map(([id, widths]) => ({ id, most: Math.max(...widths.map(w => w.linux - w.here)), widths: widths.toSorted((a, b) => a.width - b.width) }))
    .sort((a, b) => b.most - a.most);
}

/** The file's text: a line for each preview, so that a review shows which ones changed. */
export const heightsText = (file: HeightsFile) => `{\n  "shared": ${JSON.stringify(file.shared)},\n  "widths": ${JSON.stringify(file.widths)},\n  "previews": {\n${Object.entries(file.previews).map(([id, p]) => `    ${JSON.stringify(id)}: ${JSON.stringify(p)}`).join(',\n')}\n  }\n}`;
