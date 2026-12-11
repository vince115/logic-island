/*
 * MD6: straight lines through a label column (flow-layout.ts, `labelColumns: 'straight'`: architecture diagrams). Each
 * line that crosses the column keeps the height it comes in at, or else the one it goes on at, as long as no label
 * there is touched and no two lines come too close; only then does it step to a height of its own. Those with a label
 * choose first, from top to bottom.
 */

export interface Crossing {
  /** The heights of the line's points; the column's is `ys[at]`, which this sets. */
  ys: number[]; at: number;
  /** Whether its label stands here, on the line. */
  label: boolean;
}

const NEAR = 8, ABOVE = 20, BELOW = 6, STEP = 4;

/** Whether two lines, at these heights, would touch each other or each other's label. */
function touch(a: { y: number; label: boolean }, b: { y: number; label: boolean }): boolean {
  const gap = Math.abs(a.y - b.y), lower = a.y > b.y ? a : b;
  if (a.label && b.label) return gap < ABOVE + BELOW;
  return gap < (lower.label ? ABOVE : a.label || b.label ? BELOW : NEAR);
}

/** `borders`: the heights of the bands' edges, which no label stands on. */
export function straighten(column: readonly Crossing[], borders: readonly number[]): void {
  const placed: { y: number; label: boolean }[] = [];
  const free = (y: number, label: boolean) => !placed.some(x => touch(x, { y, label })) && !(label && borders.some(b => b > y - ABOVE && b < y + BELOW));
  for (const c of [...column].sort((a, b) => Number(b.label) - Number(a.label) || a.ys[a.at] - b.ys[b.at])) {
    const own = c.ys[c.at], tries = [c.ys[c.at - 1], c.ys[c.at + 1], own];
    for (let k = 1; k < 100; k++) tries.push(own + k * STEP, own - k * STEP);
    const y = tries.find(t => free(t, c.label)) ?? own;
    c.ys[c.at] = y;
    placed.push({ y, label: c.label });
  }
}
