/*
 * MD1 (docs/curriculum/SA0_MODEL_DIAGRAM_CAPABILITY.md §5.5): the plane geometry the ER diagrams (src/lib/er/layout.ts)
 * and the model diagrams (src/lib/model/layout.ts) share, moved here from the ER layout without any change: the ER
 * output is byte for byte what it was (tests/model-diagram.test.ts pins it). Pure functions, no state.
 */

export interface Point { x: number; y: number }
export interface BoxLayout { id: string; x: number; y: number; width: number; height: number }

/** Rough text width at the diagram's 13px font: CJK characters are about square, Latin ones about half. */
export const textWidth = (text: string) => [...text].reduce((w, c) => w + (c.charCodeAt(0) > 0x2e80 ? 13 : 7.4), 0);

export const centre = (b: BoxLayout): Point => ({ x: b.x + b.width / 2, y: b.y + b.height / 2 });
export const unit = (v: Point): Point => { const l = Math.hypot(v.x, v.y) || 1; return { x: v.x / l, y: v.y / l }; };

/** Where a ray from `from` (inside the box) in direction `u` leaves the box. */
export function edgePoint(box: BoxLayout, from: Point, u: Point): Point {
  const tx = u.x > 0 ? (box.x + box.width - from.x) / u.x : u.x < 0 ? (box.x - from.x) / u.x : Infinity;
  const ty = u.y > 0 ? (box.y + box.height - from.y) / u.y : u.y < 0 ? (box.y - from.y) / u.y : Infinity;
  const t = Math.max(0, Math.min(tx, ty));
  return { x: from.x + u.x * t, y: from.y + u.y * t };
}
