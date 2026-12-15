/*
 * CLICK-LOST-B: how tall a web-code preview (the page, and what the lesson says about it below) is once its page has
 * run. The server gives each preview that height from the start, so nothing below it moves while the lesson loads: a press
 * on a button that moves away before it is let go is lost (docs/planning/CLICK_LOST_B_PLAN.md).
 *
 * The heights are measured in browsers by scripts/preview-heights and kept in content/curriculum/preview-heights.json, which
 * only the server reads. A preview's height depends on how wide it is, not on the window (from 768 px on the files stand
 * beside it), so there is one for each of these widths of the preview's own place, and webcode-lesson.module.css picks the
 * widest that is not wider than the place: a narrower page is usually taller, and room left over moves nothing.
 */
export const PREVIEW_WIDTHS = [224, 264, 279, 328, 343, 398, 504, 650] as const;

/**
 * `heights`: one per width, in px; the last is also the height at the widths after it. `drawn`: a preview with `widths`
 * shows a page of a chosen width, drawn smaller where the place is narrower. Its frame's height and width in full size;
 * the frame is then not in `heights`, since its height follows from the place's width.
 */
export interface PreviewHeight { heights: number[]; drawn?: [height: number, width: number] }

/** The heights as the custom properties the styles read (the same on every element inside). */
export function previewPlace(kept: PreviewHeight | undefined): Record<`--p${string}`, string> | undefined {
  if (!kept) return undefined;
  const place: Record<`--p${string}`, string> = {};
  kept.heights.forEach((h, i) => { if (i === 0 || h !== kept.heights[i - 1]) place[`--ph${i}`] = `${h}px`; });
  if (kept.drawn) { place['--pf'] = `${kept.drawn[0]}px`; place['--pr'] = String(Number((kept.drawn[0] / (kept.drawn[1] + 2)).toFixed(4))); }
  return place;
}
