import { contrastRatio, formatRatio, isLargeText, luminance, THRESHOLDS, toHex, type Rgb } from '../contrast';
import { isDesignStep, judge, type DesignCategory, type WebCheck, type WebRawResult, type WebStep } from './lesson';

/*
 * UI-0 (W15, W16): the design checks' judge (docs/curriculum/UI0_DESIGN_LAB_CAPABILITY.md §3). The frame only measures
 * (design-frame.ts: computed colors and the solid colors behind them, lengths, boxes, computed values, each element
 * described); this module, in the parent page, decides and words the result. Pure functions: the rules are tested in
 * Node on measurements written by hand (tests/webcode-design.test.ts), and contrast has one formula, src/lib/contrast.ts,
 * the same as the color lab's.
 *
 * Every design step's raw result becomes { ok, category } or { ok: false, category, detail } (the words judge() shows).
 * Nothing that cannot be measured passes: a selector with no drawn match, a value that is not a length, a color in a
 * space other than sRGB, a background image, an opacity below 1, a filter, a mask or another element overlapping on
 * the way to a solid background all fail with 「無法判定」 and say why: a check never reports compliance it could not see.
 *
 * Categories (approved by the product owner, 2026-12-06; UI0_DESIGN_LAB_CAPABILITY.md「W15／W16 實作紀錄」): every new
 * check states one in the lesson data (`category`), its result carries it, and its words begin with it.
 *   A 【標準】 an objective standard or measurable requirement (WCAG contrast; not only color, WCAG 1.4.1; a minimum target size).
 *   B 【本課規範】 this lesson's design constraint (a spacing or type scale, grid lines, a palette range, consistency,
 *     required states): its failures say it is the lesson's constraint, not an industry-wide standard.
 *   C 【設計指引】 heuristic design guidance (hierarchy, grouping): its failures say it is guidance, not the one correct design.
 * `every` and a style check by `includes` modify the existing checks, which keep their words and have no category.
 */

type Check<K extends WebCheck['check']> = Extract<WebCheck, { check: K }>;
export type Rgba = readonly [number, number, number, number];
export type { DesignCategory };
type Categorized = Extract<WebCheck, { category: DesignCategory }>;
/** How a failure of each category begins, and (for a rule broken, not for something missing) how it ends. */
export const CATEGORY_TAG: Record<DesignCategory, string> = { A: '【標準】', B: '【本課規範】', C: '【設計指引】' };
export const CATEGORY_NOTE: Record<DesignCategory, string> = { A: '', B: '這是本課設定的設計限制，不是業界一律的標準。', C: '這是設計指引，用來提醒常見的做法，不代表唯一正確的設計。' };
/** A design check's category: as the lesson states it (the validator holds it to the check), else the check's own. */
export function categoryOf(step: WebCheck): DesignCategory | undefined {
  if (!['contrast', 'color', 'scale', 'rank', 'grouping', 'align', 'same', 'distinct'].includes(step.check)) return undefined;
  const stated = (step as Categorized).category;
  if (stated === 'A' || stated === 'B' || stated === 'C') return stated;
  if (step.check === 'contrast') return step.min === undefined ? 'A' : 'B';
  return step.check === 'rank' || step.check === 'grouping' ? 'C' : 'B';
}

// ---- what the frame measures (design-frame.ts) ------------------------------------------------------------------
/** One element on the way from a color to the root: its computed background color, whether it has a background image, and what would mix it with what is behind it. */
export interface DesignLayer { el: string; bg: string; image: boolean; opacity: string; filter: string; backdrop: string; blend: string; mask?: string }
/**
 * The colors of one element and behind it: `layers[0]` is the element read (its pseudo-element, when one is), then the
 * element and each ancestor up to the root. `fg` is the part's color: the text's (`fill`: -webkit-text-fill-color), the
 * element's own background, its top border or its outline (with their style and width; the outline's offset).
 */
export interface DesignColors {
  el: string; part: 'text' | 'background' | 'border' | 'outline';
  fg: string; fill?: string; style?: string; width?: number; offset?: number;
  size: number; weight: number; layers: DesignLayer[]; scheme: string;
  /**
   * An element that paints a box (a background, border, shadow, outline, image or control) overlapping the part, and is
   * not the element or one of its ancestors: what is drawn behind or over the part is then not the DOM's chain ('' when none).
   */
  overlap?: string;
  /** contrast's `against`: that element and its ancestors, or null when the page has no such element. */
  against?: { el: string; layers: DesignLayer[] } | null;
}
export interface DesignBox { left: number; top: number; right: number; bottom: number; width: number; height: number }
/** A selector's matches: how many in all, how many are drawn, and what was measured of the drawn ones (`n`: the place among all matches, from 1). */
export interface DesignItems<T> { total: number; drawn: number; items: (T & { n: number; el: string })[] }
export type DesignAlignMeasure = DesignItems<DesignBox> & { grid?: { el: string; left: number; width: number } | { missing: boolean } };
export interface DesignRankMeasure { groups: { selector: string; total: number; items: { el: string; value?: number; colors?: DesignColors }[] }[] }
export interface DesignDistinctMeasure { items: { selector: string; total: number; el?: string; v?: Record<string, string | number> }[] }

// ---- small words ------------------------------------------------------------------------------------------------
const code = (s: string) => `\`${s}\``;
/** Two decimals at most, no trailing zeros. */
const num = (n: number) => String(Math.round(n * 100) / 100);
const px = (n: number) => `${num(n)}px`;
const nothingDrawn = (selector: string, total: number) => total
  ? `${code(selector)} 符合的 ${total} 個元素都沒有畫出來（例如 display: none）：沒有可以量測的。`
  : `頁面上找不到 ${code(selector)}。`;
/** What a rule says before design.ts tags it: ok, or why not; `rule`: a rule was broken (not something missing or undeterminable). */
type Said = { ok: boolean; said: string; rule?: boolean };
const PASS: Said = { ok: true, said: '' };
const fail = (said: string): Said => ({ ok: false, said });
const broken = (said: string): Said => ({ ok: false, said, rule: true });

// ---- colors -----------------------------------------------------------------------------------------------------
const WHITE: Rgb = [255, 255, 255];
/**
 * A computed color in sRGB: rgb()/rgba() (Chromium's form for hex, names, rgb(), hsl(), hwb(), light-dark() and
 * currentColor), or color(srgb …) (what color-mix(in srgb, …) computes to). Anything else (oklch(), lab(),
 * color-mix in another space, display-p3, a keyword) is undefined: the checks cannot compute it.
 */
export function parseColor(value: string): Rgba | undefined {
  const v = value.trim().toLowerCase(), n = String.raw`(-?\d*\.?\d+(?:e[-+]?\d+)?)`;
  const alpha = (a: string | undefined, percent: string | undefined) => a === undefined ? 1 : Number(a) / (percent ? 100 : 1);
  let m = new RegExp(String.raw`^rgba?\(\s*${n}\s*,\s*${n}\s*,\s*${n}\s*(?:,\s*${n}(%)?\s*)?\)$`).exec(v);
  if (m) return [Number(m[1]), Number(m[2]), Number(m[3]), alpha(m[4], m[5])];
  m = new RegExp(String.raw`^color\(srgb\s+${n}\s+${n}\s+${n}\s*(?:\/\s*${n}(%)?\s*)?\)$`).exec(v);
  if (!m) return undefined;
  const channels = [m[1], m[2], m[3]].map(Number);
  // Out of the sRGB gamut (a channel below 0 or above 1) is not a color this check can show or compute.
  if (channels.some(c => c < 0 || c > 1)) return undefined;
  return [channels[0] * 255, channels[1] * 255, channels[2] * 255, alpha(m[4], m[5])];
}
const over = (top: Rgba, bottom: Rgb): Rgb => [0, 1, 2].map(i => top[i] * top[3] + bottom[i] * (1 - top[3])) as unknown as Rgb;
/** 「…的」 after a name: a space after code, an element or a Latin name, none after Chinese (它自己的). */
const of = (who: string) => /[\x21-\x7e]$/.test(who) ? `${who} 的` : `${who}的`;
const unsupported = (who: string, property: string, value: string) =>
  `${of(who)} ${property} 計算後是 ${value}：這個檢查只讀 sRGB 的計算值（rgb()、rgba()），請用十六進位、rgb() 或 hsl() 寫顏色`;
/** A contrast (or a luminance) that cannot be determined fails, and says so. */
const UNDETERMINED = '無法判定時不算通過';
/** A color for the learner: #rrggbb, and its opacity when it has one. */
export function showColor(value: string): string {
  const c = parseColor(value);
  if (!c) return value;
  return `${toHex([c[0], c[1], c[2]])}${c[3] < 1 ? `（不透明度 ${Math.round(c[3] * 100)}%）` : ''}`;
}

/**
 * What mixes the element, or an element around it, with what is behind it (opacity below 1, a filter, a backdrop
 * filter, a blend mode, a mask), said for the learner; '' when nothing does. `named`: the first layer is named too (another
 * element's, for against), instead of 「它自己」.
 */
export function mixing(layers: DesignLayer[], named = false): string {
  for (const [i, l] of layers.entries()) {
    const who = i === 0 && !named ? '它自己' : l.el, has = who === '它自己' ? '它自己有' : `${who} 有`;
    if (Number(l.opacity) < 1) return `${of(who)} opacity 是 ${l.opacity}（小於 1），會和後面的東西混合。這個檢查只計算不透明的元素`;
    if (l.filter) return `${has} filter（${l.filter}）。這個檢查只計算沒有濾鏡的元素`;
    if (l.backdrop) return `${has} backdrop-filter（${l.backdrop}）。這個檢查只計算沒有濾鏡的元素`;
    if (l.blend && l.blend !== 'normal') return `${of(who)} mix-blend-mode 是 ${l.blend}，會和後面的東西混合。這個檢查只計算 normal 的元素`;
    if (l.mask) return `${has}遮罩（mask-image: ${l.mask}）。這個檢查只計算沒有遮罩的元素`;
  }
  return '';
}
/**
 * The solid color behind a point, from the layers at and above `from`: each layer's background color, up to the first
 * opaque one, composited in sRGB from the outside in; with none opaque, the check frame's white (frame.ts), unless the
 * root asks for a dark color scheme (the browser then paints its own dark canvas). A background image on the way, or
 * a color that is not sRGB, cannot be computed.
 */
export function backdrop(layers: DesignLayer[], from: number, scheme: string, named = false): { rgb: Rgb } | { why: string } {
  const stack: Rgba[] = [];
  for (let i = from; i < layers.length; i++) {
    const l = layers[i], self = i === 0 && !named;
    if (l.image) return { why: `${self ? '它自己' : `它後面的 ${l.el} `}有背景圖片或漸層。這個檢查只計算純色背景` };
    const c = parseColor(l.bg);
    if (!c) return { why: unsupported(self ? '它自己' : l.el, 'background-color', l.bg) };
    if (c[3] > 0) stack.push(c);
    if (c[3] >= 1) break;
  }
  let rgb: Rgb;
  const last = stack[stack.length - 1];
  if (last && last[3] >= 1) { rgb = [last[0], last[1], last[2]]; stack.pop(); }
  else if (/\bdark\b/.test(scheme) && !/\blight\b/.test(scheme)) return { why: `頁面的 color-scheme 是 ${scheme}（深色），卻沒有任何一層不透明的背景色，最後面的顏色由瀏覽器決定。請給 html 或 body 一個背景色` };
  else rgb = WHITE;
  for (let i = stack.length - 1; i >= 0; i--) rgb = over(stack[i], rgb);
  return { rgb };
}
const PART_TEXT = { text: '文字', background: '背景色', border: '上邊框', outline: '外框' } as const;
/** Another element overlaps the part: the colors drawn there are not the DOM chain's, so nothing is determined. */
const overlapping = (c: DesignColors) => `${c.overlap} 和它${c.part === 'text' ? '的文字' : ''}重疊（不是它的祖先），畫在後面或上面的顏色無法只從 DOM 判定`;
const PART_PROPERTY = { text: 'color', background: 'background-color', border: 'border-top-color', outline: 'outline-color' } as const;
/** The part's color as drawn (composited over what is behind it), what it is compared with, and their WCAG ratio; or why it cannot be computed. */
export function contrastOf(c: DesignColors, who: string): { ratio: number; fg: Rgb; bg: Rgb; translucent: boolean } | { why: string } {
  const mixed = mixing(c.layers) || (c.against ? mixing(c.against.layers, true) : '');
  if (mixed) return { why: mixed };
  if (c.overlap) return { why: overlapping(c) };
  if (c.against === null) return { why: '頁面上找不到要比較的元素' };
  if (c.part === 'text' && c.fill !== undefined && c.fill !== c.fg) return { why: `文字用了 -webkit-text-fill-color（${showColor(c.fill)}），畫出來的不是 color 的顏色` };
  if (c.part === 'outline' && c.style === 'auto') return { why: `${of(who)} outline-style 是 auto：外框由瀏覽器自己畫，讀不出顏色。請寫出外框的寬度、樣式與顏色（例如 2px solid）` };
  if ((c.part === 'border' || c.part === 'outline') && (c.style === 'none' || c.style === 'hidden' || !((c.width ?? 0) > 0)))
    return { why: `${of(who)}${PART_TEXT[c.part]}沒有畫出來（${c.part === 'border' ? 'border-top-style' : 'outline-style'} 是 ${c.style}、寬度 ${px(c.width ?? 0)}）` };
  if (c.part === 'background' && c.layers[0]?.image) return { why: '它自己有背景圖片或漸層。這個檢查只計算純色背景' };
  const fg = parseColor(c.fg);
  if (!fg) return { why: unsupported(who, PART_PROPERTY[c.part], c.fg) };
  // Text is drawn over the element's own background; a border, an outline or the element's own background is next to
  // what is behind the element (an outline drawn inward, with a negative offset, is over the element itself).
  const own = backdrop(c.layers, c.part === 'text' || (c.part === 'outline' && (c.offset ?? 0) < 0) ? 0 : 1, c.scheme);
  if ('why' in own) return own;
  const drawn = over(fg, own.rgb);
  let bg = own.rgb;
  if (c.against) {
    const other = backdrop(c.against.layers, 0, c.scheme, true);
    if ('why' in other) return other;
    bg = other.rgb;
  }
  return { ratio: contrastRatio(drawn, bg), fg: drawn, bg, translucent: fg[3] < 1 };
}
/** The threshold a contrast step asks of this element: `min`, or the level for the text's size, or 3:1 for a part that is not text. */
export function contrastNeed(step: Check<'contrast'>, c: DesignColors): number {
  if (step.min !== undefined) return step.min;
  if ((step.part ?? 'text') !== 'text') return THRESHOLDS.nonText;
  return THRESHOLDS[isLargeText(c.size, c.weight >= 700) ? 'large' : 'normal'][step.level ?? 'AA'];
}
function contrastSaid(step: Check<'contrast'>, c: DesignColors, who: string): Said {
  const got = contrastOf(c, who);
  if ('why' in got) return fail(`無法判定 ${who} 的對比：${got.why}。${UNDETERMINED}。`);
  const need = contrastNeed(step, c), part = step.part ?? 'text';
  // Compared exactly: 4.499 is not 4.5; shown rounded down (formatRatio), so a failing ratio never shows as passing.
  if (got.ratio >= need) return PASS;
  // WCAG's own words for its own thresholds; a lesson's min is the lesson's (category B).
  const why = step.min !== undefined ? `本課要求至少 ${step.min}:1`
    : part === 'text' ? `它是${isLargeText(c.size, c.weight >= 700) ? '大型' : '一般'}文字（${px(c.size)}、字重 ${c.weight}），WCAG ${step.level ?? 'AA'} 需要至少 ${need}:1`
    : `非文字的元件與圖形（邊框、外框、元件的表面）依 WCAG 1.4.11 需要至少 ${need}:1`;
  const behind = c.against ? ` ${c.against.el} 的背景` : part === 'text' ? '背景' : '相鄰的顏色';
  return broken(`${of(who)}${PART_TEXT[part]} ${toHex(got.fg)}${got.translucent ? '（半透明，與後面合成之後）' : ' '}在${behind} ${toHex(got.bg)} 上是 ${formatRatio(got.ratio)}:1；${why}。`);
}

// ---- HSL ranges -------------------------------------------------------------------------------------------------
/**
 * An sRGB color as HSL, the way CSS's hsl() reads it: hue in degrees (0 up to 360; 0 for a grey, which has none),
 * saturation and lightness in percent. Exact (no rounding): hsl() written in a style sheet comes back through 8-bit
 * rgb(), so a range holds within a small tolerance. Here, not in src/lib/contrast.ts (which holds the contrast formula):
 * the color lab shares that module, and it must load nothing new for W15.
 */
export function rgbToHsl([r, g, b]: Rgb): [hue: number, saturation: number, lightness: number] {
  const [R, G, B] = [r / 255, g / 255, b / 255], max = Math.max(R, G, B), min = Math.min(R, G, B), l = (max + min) / 2, d = max - min;
  if (d === 0) return [0, 0, l * 100];
  const h = max === R ? ((G - B) / d + 6) % 6 : max === G ? (B - R) / d + 2 : (R - G) / d + 4;
  return [h * 60, d / (1 - Math.abs(2 * l - 1)) * 100, l * 100];
}
/** hsl() written in a style sheet comes back through 8-bit rgb(): a range holds within half a degree or half a percent. */
const HSL_TOLERANCE = 0.5;
const around = (a: number, b: number) => { const d = Math.abs(a - b) % 360; return Math.min(d, 360 - d); };
/** A hue in a range of degrees; a range whose start is above its end crosses 0° ([350, 10]). */
export const hueIn = (h: number, [from, to]: readonly [number, number]) =>
  (from <= to ? h >= from && h <= to : h >= from || h <= to) || around(h, from) <= HSL_TOLERANCE || around(h, to) <= HSL_TOLERANCE;
const within = (v: number, [from, to]: readonly [number, number]) => v >= from - HSL_TOLERANCE && v <= to + HSL_TOLERANCE;
function colorSaid(step: Check<'color'>, value: string, who: string): Said {
  const property = step.property ?? 'color', c = parseColor(value);
  if (!c) return fail(`無法判定：${unsupported(who, property, value)}。`);
  const [h, s, l] = rgbToHsl([c[0], c[1], c[2]]), wrong: string[] = [];
  if (step.hue) {
    const range = `${step.hue[0]}°–${step.hue[1]}° 之間${step.hue[0] > step.hue[1] ? '（跨過 0°）' : ''}`;
    // A grey has no hue (any hue with saturation 0 is the same grey): a hue range is never met by one.
    if (s < HSL_TOLERANCE) wrong.push(`它是灰色（彩度 0%），沒有色相；色相要在 ${range}`);
    else if (!hueIn(h, step.hue)) wrong.push(`色相要在 ${range}`);
  }
  if (step.saturation && !within(s, step.saturation)) wrong.push(`彩度要在 ${step.saturation[0]}%–${step.saturation[1]}% 之間`);
  if (step.lightness && !within(l, step.lightness)) wrong.push(`明度要在 ${step.lightness[0]}%–${step.lightness[1]}% 之間`);
  if (!wrong.length) return PASS;
  const alpha = c[3] < 1 ? `、不透明度 ${Math.round(c[3] * 100)}%` : '';
  return broken(`${of(who)} ${property} 是 ${toHex([c[0], c[1], c[2]])}（色相 ${Math.round(h)}°、彩度 ${Math.round(s)}%、明度 ${Math.round(l)}%${alpha}）；${wrong.join('，')}。`);
}

// ---- every --------------------------------------------------------------------------------------------------------
/** A selector no page can have: an element's words are those of the check on it, with the element named instead. */
const ONE = '\u0000';
function everyResult<T>(step: WebCheck & { selector: string }, m: DesignItems<T>, each: (item: DesignItems<T>['items'][number]) => Said): Said {
  if (!m.items.length) return fail(nothingDrawn(step.selector, m.total));
  const judged = m.items.map(item => ({ item, ...each(item) })), bad = judged.filter(j => !j.ok);
  if (!bad.length) return PASS;
  const first = bad[0], said = `${m.items.length} 個 ${code(step.selector)} 裡有 ${bad.length} 個沒有通過，第一個是第 ${first.item.n} 個：${first.said}`;
  return bad.some(j => j.rule) ? broken(said) : fail(said);
}
/** An existing check on one element (`every`): judge() words it, naming the element instead of the selector. */
function oneElement(step: WebCheck, raw: WebRawResult, el: string): Said {
  if (raw.ok) return PASS;
  return fail(judge([{ ...step, selector: ONE, every: undefined } as WebCheck], [raw])[0].message.split(code(ONE)).join(el));
}

// ---- scale ----------------------------------------------------------------------------------------------------------
/** A computed length in CSS pixels, or undefined (normal, auto, a percentage, two values of a shorthand…). */
export function lengthOf(value: string | number): number | undefined {
  if (typeof value === 'number') return Number.isFinite(value) ? value : undefined;
  const m = /^(-?\d*\.?\d+(?:e[-+]?\d+)?)px$/.exec(value.trim());
  return m ? Number(m[1]) : undefined;
}
/** A value on the scale is within 0.5px of it (0.02 of the font size per em): computed values come back rounded. */
const SCALE_TOLERANCE = { px: 0.5, em: 0.02 } as const;
/** A min or max is inclusive; only the computation's own rounding is forgiven. */
const SCALE_EPSILON = { px: 0.01, em: 0.001 } as const;
const PROPERTY_TEXT: Record<string, string> = { ':width': '寬度', ':height': '高度', ':text': '文字', ':before': '::before 的內容', ':after': '::after 的內容', ':icons': '圖示數' };
/** A property between 「的」 and 「是」: a CSS name with spaces around it, a measure in words without (的寬度是). */
const named = (p: string) => PROPERTY_TEXT[p] ?? ` ${p} `;
/** Whether one value (px, or a multiple of the font size per em) is on a scale step's rule. 0 is on every scale and step. */
export function onScale(step: Pick<Check<'scale'>, 'values' | 'step' | 'min' | 'max' | 'per'>, v: number): boolean {
  const per = step.per ?? 'px', tol = SCALE_TOLERANCE[per], eps = SCALE_EPSILON[per];
  if (step.values && v !== 0 && !step.values.some(x => Math.abs(v - x) <= tol)) return false;
  if (step.step !== undefined && v !== 0 && Math.abs(v - Math.round(v / step.step) * step.step) > tol) return false;
  if (step.min !== undefined && v < step.min - eps) return false;
  if (step.max !== undefined && v > step.max + eps) return false;
  return true;
}
/** The rule of a scale step in words: 在尺度上：4、8、12，而且至多 48px. */
export function scaleRule(step: Pick<Check<'scale'>, 'values' | 'step' | 'min' | 'max' | 'per'>): string {
  const em = step.per === 'em', parts: string[] = [];
  if (step.values) parts.push(em ? `是字級的 ${step.values.join('、')} 倍之一` : `在尺度上：${step.values.join('、')}`);
  if (step.step !== undefined) parts.push(em ? `是字級 ${step.step} 倍的整數倍` : `是 ${step.step}px 的倍數`);
  const unit = em ? ' 倍' : 'px', of = em ? '字級的 ' : '';
  if (step.min !== undefined && step.max !== undefined) parts.push(`${em ? '是' : '在 '}${of}${step.min}–${step.max}${unit}${em ? '' : ' 之間'}`);
  else if (step.min !== undefined) parts.push(`至少${em ? '是' : ' '}${of}${step.min}${unit}`);
  else if (step.max !== undefined) parts.push(`至多${em ? '是' : ' '}${of}${step.max}${unit}`);
  return parts.join('，而且');
}
function scaleResult(step: Check<'scale'>, m: DesignItems<{ fs: number; v: Record<string, string | number> }>): Said {
  if (!m.items.length) return fail(nothingDrawn(step.selector, m.total));
  const em = step.per === 'em', off: string[] = [];
  for (const item of m.items) for (const p of step.properties) {
    const value = item.v[p], name = named(p), len = lengthOf(value ?? '');
    // An outline's or a border side's width while its style is none or hidden is not drawn (the frame measures the style
    // with it; Chromium computes outline-width as medium, 3px, even then): it is not on any scale, as drawnValue says for distinct.
    const style = /^(outline|border-(top|right|bottom|left))-width$/.exec(p)?.[1], drawn = style ? String(item.v[`${style}-style`] ?? '') : '';
    if (style && /^(none|hidden)$/.test(drawn)) { off.push(`${item.el} 的${name}沒有畫出來（${style}-style 是 ${drawn}）`); continue; }
    // Not a length (line-height: normal, a percentage, a shorthand's two values): nothing to put on a scale.
    if (len === undefined) return fail(`${item.el} 的${name}計算後是 ${value === undefined || value === '' ? '（空白）' : value}，不是一個長度：請寫出明確的值（例如 24px）。`);
    if (em && !(item.fs > 0)) return fail(`${item.el} 的字級是 0，無法換算成字級的倍數。`);
    const v = em ? len / item.fs : len;
    if (!onScale(step, v)) off.push(em ? `${item.el} 的${name}是字級的 ${num(v)} 倍（${px(len)}／${px(item.fs)}）` : `${item.el} 的${name}是 ${px(len)}`);
  }
  if (!off.length) return PASS;
  const rule = scaleRule(step);
  if (off.length === 1) return broken(`${off[0]}，要${rule}。`);
  return broken(`有 ${off.length} 處不符合（要${rule}）：${off.slice(0, 5).join('、')}${off.length > 5 ? `，還有 ${off.length - 5} 處` : ''}。`);
}

// ---- rank -------------------------------------------------------------------------------------------------------------
type By = Check<'rank'>['by'];
/** What counts as "the same" when ranking: only a measurement's own rounding (a layout position is in 1/64 px). */
export const RANK_EPSILON: Record<By, number> = { 'font-size': 0.01, 'font-weight': 0, area: 1, contrast: 0.001, luminance: 0.0001, top: 0.5, left: 0.5 };
const BY_TEXT: Record<By, string> = { 'font-size': '字級', 'font-weight': '字重', area: '面積（寬 × 高）', contrast: '對比', luminance: '亮度', top: '上緣的位置', left: '左緣的位置' };
const showBy = (by: By, v: number) => by === 'font-weight' ? num(v) : by === 'area' ? `${Math.round(v)}px²` : by === 'contrast' ? `${formatRatio(v)}:1` : by === 'luminance' ? v.toFixed(3) : px(v);
/** One element's value for a rank: the measured number, or contrast and luminance from its colors (the text's or its surface's). */
export function rankValue(by: By, item: DesignRankMeasure['groups'][number]['items'][number]): { value: number } | { why: string } {
  if (by !== 'contrast' && by !== 'luminance') return Number.isFinite(item.value) ? { value: item.value! } : { why: '量不到這個值' };
  const c = item.colors!;
  if (by === 'contrast') { const got = contrastOf(c, item.el); return 'why' in got ? got : { value: got.ratio }; }
  // Luminance of what is drawn: the text over its background, or the element's surface over what is behind it.
  const mixed = mixing(c.layers);
  if (mixed) return { why: mixed };
  if (c.overlap) return { why: overlapping(c) };
  const fg = parseColor(c.fg);
  if (!fg) return { why: unsupported(item.el, PART_PROPERTY[c.part], c.fg) };
  const behind = backdrop(c.layers, c.part === 'text' ? 0 : 1, c.scheme);
  return 'why' in behind ? behind : { value: luminance(over(fg, behind.rgb)) };
}
function rankResult(step: Check<'rank'>, m: DesignRankMeasure): Said {
  const groups: { selector: string; values: { el: string; value: number }[] }[] = [];
  for (const g of m.groups) {
    if (!g.items.length) return fail(nothingDrawn(g.selector, g.total).replace('沒有可以量測的', '無法排序'));
    const values: { el: string; value: number }[] = [];
    for (const item of g.items) {
      const v = rankValue(step.by, item);
      if ('why' in v) return fail(`無法判定 ${item.el} 的${BY_TEXT[step.by]}：${v.why}。${UNDETERMINED}。`);
      values.push({ el: item.el, value: v.value });
    }
    groups.push({ selector: g.selector, values });
  }
  // Bigger is more prominent, except a position: the higher (top) or further left, the earlier it is read.
  const earlier = step.by === 'top' || step.by === 'left', eps = RANK_EPSILON[step.by], what = BY_TEXT[step.by];
  for (let i = 0; i + 1 < groups.length; i++) {
    const a = groups[i], b = groups[i + 1];
    const pick = (list: typeof a.values, most: boolean) => list.reduce((x, y) => (most ? y.value > x.value : y.value < x.value) ? y : x);
    // The weakest of the main group against the strongest of the next.
    const weak = pick(a.values, earlier), strong = pick(b.values, !earlier);
    const gap = earlier ? strong.value - weak.value : weak.value - strong.value;
    if (step.ties ? gap >= -eps : gap > eps) continue;
    if (step.by === 'top') return broken(`依${what}排，${code(a.selector)} 裡最下面的在 ${px(weak.value)}（${weak.el}），沒有在 ${code(b.selector)} 裡最上面的 ${px(strong.value)}（${strong.el}）之上${step.ties ? '或同高' : ''}：主要的內容通常放在閱讀動線的前面。`);
    if (step.by === 'left') return broken(`依${what}排，${code(a.selector)} 裡最右邊的在 ${px(weak.value)}（${weak.el}），沒有在 ${code(b.selector)} 裡最左邊的 ${px(strong.value)}（${strong.el}）的左邊${step.ties ? '或對齊' : ''}：主要的內容通常放在閱讀動線的前面。`);
    return broken(`依${what}排，${code(a.selector)} 裡最小的是 ${showBy(step.by, weak.value)}（${weak.el}），沒有${step.ties ? '大於或等於' : '大於'} ${code(b.selector)} 裡最大的 ${showBy(step.by, strong.value)}（${strong.el}）：主次不容易分辨。`);
  }
  return PASS;
}

// ---- grouping ---------------------------------------------------------------------------------------------------------
/** Layout positions are in 1/64 px: a gap within half a pixel of the rule meets it. */
const GROUPING_TOLERANCE = 0.5;
export interface Gap { size: number; from: string; to: string }
/** The gaps between neighbours, within groups and between them, in document order (x: left edge − right edge; may be negative). */
export function gaps(groups: number[], boxes: (DesignBox & { el: string })[], axis: 'x' | 'y' = 'y'): { within: Gap[]; between: Gap[] } {
  const within: Gap[] = [], between: Gap[] = [];
  let start = 0;
  const ends = groups.map(n => (start += n) - 1);
  for (let i = 0; i + 1 < boxes.length; i++) {
    const a = boxes[i], b = boxes[i + 1], size = axis === 'x' ? b.left - a.right : b.top - a.bottom;
    (ends.includes(i) ? between : within).push({ size, from: a.el, to: b.el });
  }
  return { within, between };
}
function groupingResult(step: Check<'grouping'>, m: DesignItems<DesignBox>): Said {
  const want = step.groups.reduce((a, b) => a + b, 0);
  if (m.items.length !== want) return fail(`${code(step.selector)} 目前${m.items.length === m.total ? '' : '畫出來的'}有 ${m.items.length} 個，題目分成 ${step.groups.join('、')} 個（共 ${want} 個）。`);
  const { within, between } = gaps(step.groups, m.items, step.axis);
  const wide = within.reduce((x, y) => y.size > x.size ? y : x), narrow = between.reduce((x, y) => y.size < x.size ? y : x);
  // At least factor times the gap within (an overlap within a group counts as 0), and visibly more than it: with every
  // gap 0 there are no groups to see, though 0 is 2 × 0.
  if (narrow.size >= step.factor * Math.max(0, wide.size) - GROUPING_TOLERANCE && narrow.size > wide.size + GROUPING_TOLERANCE) return PASS;
  const dir = step.axis === 'x' ? '水平' : '';
  return broken(`組內最大的${dir}間距是 ${px(wide.size)}（${wide.from} 與 ${wide.to} 之間），組間最小的是 ${px(narrow.size)}（${narrow.from} 與 ${narrow.to} 之間）；這個練習以組間至少要是組內的 ${step.factor} 倍，讓分組看得出來。`);
}

// ---- align ----------------------------------------------------------------------------------------------------------------
const EDGE_TEXT = { left: '左緣', right: '右緣', center: '水平中心', top: '上緣', bottom: '下緣', both: '兩緣' } as const;
const edgeOf = (b: DesignBox, edge: 'left' | 'right' | 'center' | 'top' | 'bottom') => edge === 'center' ? (b.left + b.right) / 2 : b[edge];
/** A grid's column lines in the container's content box: each column's start and end, from its left edge. */
export function gridLines(width: number, columns: number, gutter: number, margin = 0): { column: number; starts: number[]; ends: number[] } {
  const column = (width - 2 * margin - (columns - 1) * gutter) / columns;
  const starts = Array.from({ length: columns }, (_, k) => margin + k * (column + gutter));
  return { column, starts, ends: starts.map(s => s + column) };
}
const nearest = (v: number, lines: number[]) => lines.reduce((best, x, k) => Math.abs(v - x) < Math.abs(v - lines[best]) ? k : best, 0);
function alignResult(step: Check<'align'>, m: DesignAlignMeasure): Said {
  if (!m.items.length) return fail(nothingDrawn(step.selector, m.total));
  const tol = step.tolerance ?? 1;
  if (!step.grid) {
    if (m.items.length < 2) return fail(`${code(step.selector)} 只有 1 個畫出來的元素：對齊至少要比較兩個。`);
    const edge = step.edge as Exclude<typeof step.edge, 'both'>, first = m.items[0], at = edgeOf(first, edge);
    const off = m.items.slice(1).filter(b => Math.abs(edgeOf(b, edge) - at) > tol);
    if (!off.length) return PASS;
    const shown = off.slice(0, 3).map(b => `第 ${b.n} 個 ${b.el} 在 ${px(edgeOf(b, edge))}（差 ${px(Math.abs(edgeOf(b, edge) - at))}）`);
    return broken(`${code(step.selector)} 的${EDGE_TEXT[edge]}沒有對齊：第 ${first.n} 個 ${first.el} 在 ${px(at)}，${shown.join('、')}${off.length > 3 ? `，還有 ${off.length - 3} 個` : ''}（容許 ${px(tol)}）。`);
  }
  const grid = m.grid;
  if (!grid || !('el' in grid)) return fail(grid && !grid.missing ? `${code(step.grid.container)}（欄線所在的容器）沒有畫出來。` : `頁面上找不到 ${code(step.grid.container)}（欄線所在的容器）。`);
  const { columns, gutter, margin = 0 } = step.grid, lines = gridLines(grid.width, columns, gutter, margin);
  if (!(lines.column > 0)) return fail(`${grid.el} 的內容寬度 ${px(grid.width)} 放不下 ${columns} 欄（欄間距 ${px(gutter)}${margin ? `、兩側邊距 ${px(margin)}` : ''}）。`);
  const sides = step.edge === 'both' ? ['left', 'right'] as const : step.edge === 'left' || step.edge === 'right' ? [step.edge] : [];
  if (!sides.length) return fail(`欄線只檢查左緣、右緣或兩緣，不檢查${EDGE_TEXT[step.edge]}。`);
  const off: string[] = [];
  for (const b of m.items) for (const side of sides) {
    const v = b[side] - grid.left, list = side === 'left' ? lines.starts : lines.ends, k = nearest(v, list);
    if (Math.abs(v - list[k]) > tol) off.push(`第 ${b.n} 個 ${b.el} 的${EDGE_TEXT[side]}在 ${px(v)}，最近的欄線是 ${px(list[k])}（第 ${k + 1} 欄的${side === 'left' ? '起點' : '終點'}），差 ${px(Math.abs(v - list[k]))}`);
  }
  if (!off.length) return PASS;
  const how = `位置從 ${grid.el} 的內容框左緣算：${columns} 欄、欄寬 ${px(lines.column)}、欄間距 ${px(gutter)}${margin ? `、兩側邊距 ${px(margin)}` : ''}；容許 ${px(tol)}`;
  return broken(`${off.length > 1 ? `有 ${off.length} 處沒有落在欄線上，第一處是` : ''}${off[0]}（${how}）。`);
}

// ---- same and distinct ----------------------------------------------------------------------------------------------------
const shownValue = (v: string | number | undefined) => typeof v === 'number' ? px(v) : showColor(v ?? '');
function sameResult(step: Check<'same'>, m: DesignItems<{ v: Record<string, string | number> }>): Said {
  if (!m.items.length) return fail(nothingDrawn(step.selector, m.total));
  if (m.items.length < 2) return fail(`${code(step.selector)} 只有 1 個畫出來的元素：一致至少要比較兩個。`);
  const [first, ...rest] = m.items, said: string[] = [];
  for (const p of step.properties) {
    const other = rest.find(x => x.v[p] !== first.v[p]);
    if (other) said.push(`${code(step.selector)} 的${named(p)}不一致：第 ${first.n} 個 ${first.el} 是 ${shownValue(first.v[p])}，第 ${other.n} 個 ${other.el} 是 ${shownValue(other.v[p])}`);
  }
  return said.length ? broken(`${said.join('；')}。`) : PASS;
}
/** What distinct compares by default (§3.3): the visible colors, the lines and weights, and three measures. */
export const DISTINCT_PROPERTIES = ['color', 'background-color', ...['top', 'right', 'bottom', 'left'].flatMap(side => [`border-${side}-color`, `border-${side}-width`, `border-${side}-style`]),
  'outline-color', 'outline-width', 'outline-style', 'box-shadow', 'text-decoration-line', 'font-weight', 'font-style', 'opacity', ':text', ':before', ':after', ':icons'];
/** What the frame also reads for distinct, so a color or width that is not drawn (its line's style is none) does not count. */
export const DISTINCT_STYLES = ['border-top-style', 'border-right-style', 'border-bottom-style', 'border-left-style', 'outline-style', 'text-decoration-line'];
/** A difference only in a color: any property named …color, box-shadow, opacity, fill or stroke (opacity and shadows are color, §3.3). */
export const isColorProperty = (p: string) => /(^|-)color$/.test(p) || ['box-shadow', 'opacity', 'fill', 'stroke'].includes(p);
/** A property as drawn: a border side's color and width, an outline's, a decoration's color, do not show while its style (line) is none. */
function drawnValue(v: Record<string, string | number>, p: string): string {
  const side = /^border-(top|right|bottom|left)-(color|width)$/.exec(p)?.[1];
  if (side && /^(none|hidden)$/.test(String(v[`border-${side}-style`] ?? ''))) return '（沒有畫出來）';
  if ((p === 'outline-color' || p === 'outline-width') && v['outline-style'] === 'none') return '（沒有畫出來）';
  if (p === 'text-decoration-color' && v['text-decoration-line'] === 'none') return '（沒有畫出來）';
  return String(v[p] ?? '');
}
function distinctResult(step: Check<'distinct'>, m: DesignDistinctMeasure, category: DesignCategory): Said {
  for (const item of m.items) if (!item.el || !item.v) return fail(nothingDrawn(item.selector, item.total));
  const props = step.properties ?? DISTINCT_PROPERTIES;
  for (let i = 0; i < m.items.length; i++) for (let j = i + 1; j < m.items.length; j++) {
    const a = m.items[i], b = m.items[j], differ = props.filter(p => drawnValue(a.v!, p) !== drawnValue(b.v!, p));
    if (!differ.length) return broken(`${a.el} 與 ${b.el} 在比較的屬性上完全相同：要看得出差別。`);
    if (step.nonColor && differ.every(isColorProperty))
      return broken(`${a.el} 與 ${b.el} 只有顏色不同（${differ.join('、')}）：要加上圖示、文字或線型這類不靠顏色的差別${category === 'A' ? '（WCAG 1.4.1：資訊不能只靠顏色傳達）' : ''}。`);
  }
  return PASS;
}

// ---- one step ---------------------------------------------------------------------------------------------------------------
const selectorsOf = (step: WebCheck) => 'selectors' in step ? step.selectors : 'selector' in step ? [step.selector] : [];
/** What a rule said, as the step's raw result: its category, and (failed) its words, tagged and (a rule broken) noted. */
function tagged(said: Said, category: DesignCategory | undefined): WebRawResult {
  const base: WebRawResult = category ? { ok: said.ok, category } : { ok: said.ok };
  if (said.ok) return base;
  return { ...base, detail: category ? `${CATEGORY_TAG[category]}${said.said}${said.rule ? CATEGORY_NOTE[category] : ''}` : said.said };
}
function measuredSaid(step: WebCheck, m: never, category: DesignCategory | undefined): Said | undefined {
  switch (step.check) {
    case 'contrast': {
      const d = m as DesignItems<DesignColors>;
      if (step.every) return everyResult(step, d, item => contrastSaid(step, item, item.el));
      return d.items.length ? contrastSaid(step, d.items[0], `${code(step.selector)}${step.pseudo ?? ''}`) : fail(nothingDrawn(step.selector, d.total));
    }
    case 'color': {
      const d = m as DesignItems<{ value: string }>;
      if (step.every) return everyResult(step, d, item => colorSaid(step, item.value, item.el));
      return d.items.length ? colorSaid(step, d.items[0].value, `${code(step.selector)}${step.pseudo ?? ''}`) : fail(nothingDrawn(step.selector, d.total));
    }
    case 'scale': return scaleResult(step, m);
    case 'rank': return rankResult(step, m);
    case 'grouping': return groupingResult(step, m);
    case 'align': return alignResult(step, m);
    case 'same': return sameResult(step, m);
    case 'distinct': return distinctResult(step, m, category ?? 'B');
    case 'text': case 'attr': case 'style': case 'box': case 'name': case 'role':
      return everyResult(step, m as DesignItems<{ r: WebRawResult }>, item => oneElement(step, item.r, item.el));
    default: return undefined;
  }
}
/**
 * A design step's result from what the frame measured: { ok, category } or { ok: false, category, detail }. A step the
 * frame could not run (a selector that cannot be used) fails with that; a style check by includes on the first match,
 * which the frame answers as a style check, is left to judge().
 */
export function designResult(step: WebCheck, raw: WebRawResult | undefined): WebRawResult {
  const category = categoryOf(step);
  if (!raw) return { ok: false, error: 'missing' };
  if (raw.error === 'selector') {
    const bad = (raw.measured as { bad?: string } | undefined)?.bad;
    return tagged(fail(`選擇器 ${bad !== undefined ? code(bad) : selectorsOf(step).map(code).join('、')} 無法使用。`), category);
  }
  if (raw.error) return raw;
  if (raw.measured === undefined) {
    // Only a style check by includes on the first match is answered without measurements (as a style check is).
    if (step.check === 'style' && step.match === 'includes' && !step.every) return raw;
    return tagged(fail('這個檢查無法執行：框架沒有回報量到的結果。'), category);
  }
  const said = measuredSaid(step, raw.measured as never, category);
  return said ? tagged(said, category) : raw;
}
/** The results of a run with design steps: each design step judged here, every other step's result as the frame (or the compiler) gave it. */
export const designResults = (steps: WebStep[], results: WebRawResult[]): WebRawResult[] =>
  results.map((raw, i) => i < steps.length && isDesignStep(steps[i]) ? designResult(steps[i] as WebCheck, raw) : raw);
