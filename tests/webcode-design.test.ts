import { describe, expect, it } from 'vitest';
import { parseHex } from '@/lib/contrast';
import { backdrop, categoryOf, CATEGORY_NOTE, CATEGORY_TAG, contrastNeed, contrastOf, designResult, designResults, gaps, gridLines, hueIn, lengthOf, mixing, onScale, parseColor, RANK_EPSILON, rgbToHsl, scaleRule,
  type DesignBox, type DesignColors, type DesignLayer } from '@/lib/webcode/design';
import { DESIGN_ANCHOR, HARNESS_DESIGN, withDesign, withDesignPart } from '@/lib/webcode/design-frame';
import { HARNESS_SOURCE } from '@/lib/webcode/harness';
import { isDesignStep, judge, withDesignChecks, type WebCheck, type WebRawResult, type WebRun, type WebRunner, type WebStep } from '@/lib/webcode/lesson';
import { plainDocument as webDocument } from './support/webcode-plain';

/*
 * UI-0 (W15, W16): the design checks' judge (src/lib/webcode/design.ts) on measurements written by hand, the way the
 * frame's design part reports them (design-frame.ts). Every expected number here is worked out by hand or by an
 * independent calculation, not by the module under test. Whether the frame measures right is tests/webcode-runner.test.ts
 * ("design checks (UI-0: W15, W16)").
 */
const layer = (el: string, bg = 'rgba(0, 0, 0, 0)', more: Partial<DesignLayer> = {}): DesignLayer => ({ el, bg, image: false, opacity: '1', filter: '', backdrop: '', blend: 'normal', ...more });
/** p inside body inside html, nothing painted: the check frame's white is behind. */
const page = (...inner: DesignLayer[]) => [...inner, layer('<body>'), layer('<html>')];
const colors = (fg: string, layers: DesignLayer[], more: Partial<DesignColors> = {}): DesignColors => ({ el: '<p.hint>', part: 'text', fg, fill: fg, size: 16, weight: 400, layers, scheme: 'normal', ...more });
const items = <T extends object>(list: T[], total = list.length) => ({ total, drawn: list.length, items: list.map((x, i) => ({ n: i + 1, el: `<i#${i + 1}>`, ...x })) });
/** The judged result without its category (the category has its own cases below). */
const said = (step: WebCheck, measured: unknown) => { const { category: _category, ...rest } = designResult(step, { ok: false, measured }); void _category; return rest; };
const NOTE_C = CATEGORY_NOTE.C;
const box = (left: number, top: number, width: number, height: number): DesignBox => ({ left, top, right: left + width, bottom: top + height, width, height });

describe('colors and compositing', () => {
  it('reads computed colors in sRGB: rgb(), rgba(), color(srgb …); no other space', () => {
    expect(parseColor('rgb(158, 158, 158)')).toEqual([158, 158, 158, 1]);
    expect(parseColor('rgba(0, 0, 0, 0.38)')).toEqual([0, 0, 0, 0.38]);
    expect(parseColor('rgba(0, 0, 0, 0)')).toEqual([0, 0, 0, 0]);
    expect(parseColor(' RGB(1,2,3) ')).toEqual([1, 2, 3, 1]);
    expect(parseColor('color(srgb 0.5 0 1)')).toEqual([127.5, 0, 255, 1]);
    expect(parseColor('color(srgb 0.5 0 1 / 0.25)')).toEqual([127.5, 0, 255, 0.25]);
    for (const v of ['oklch(0.6 0.1 200)', 'lab(50 40 30)', 'color(display-p3 1 0 0)', 'color(srgb 1.2 0 0)', 'currentcolor', 'none', '']) expect(parseColor(v)).toBeUndefined();
  });
  it('composites the layers from the first opaque one inward; with none, the frame\'s white', () => {
    // Nothing painted: white.
    expect(backdrop(page(layer('<p>')), 0, 'normal')).toEqual({ rgb: [255, 255, 255] });
    // A card at 90% white over #1e3a5f (30, 58, 95): 255·0.9 + 30·0.1 = 232.5, 235.3, 239 (#e9ebef).
    const chain = page(layer('<p>'), layer('<div.card>', 'rgba(255, 255, 255, 0.9)'), layer('<section>', 'rgb(30, 58, 95)'));
    const got = backdrop(chain, 0, 'normal') as unknown as { rgb: number[] };
    expect(got.rgb.map(c => Math.round(c * 1000) / 1000)).toEqual([232.5, 235.3, 239]);
    // Two half-transparent layers over white: black at 50% (127.5), then red at 50%: 191.25, 63.75, 63.75 (#bf4040).
    const two = backdrop(page(layer('<i>', 'rgba(255, 0, 0, 0.5)'), layer('<b>', 'rgba(0, 0, 0, 0.5)')), 0, 'normal') as unknown as { rgb: number[] };
    expect(two.rgb).toEqual([191.25, 63.75, 63.75]);
    // Above the first opaque layer nothing matters, not even an image.
    expect(backdrop([layer('<p>', 'rgb(1, 2, 3)'), layer('<body>', 'rgb(9, 9, 9)', { image: true })], 0, 'normal')).toEqual({ rgb: [1, 2, 3] });
  });
  it('cannot compute a background image on the way, a color in another space, or a dark color scheme with nothing opaque', () => {
    expect(backdrop(page(layer('<h1>'), layer('<section.hero>', 'rgb(0, 0, 0)', { image: true })), 0, 'normal')).toEqual({ why: '它後面的 <section.hero> 有背景圖片或漸層。這個檢查只計算純色背景' });
    expect(backdrop(page(layer('<h1>', 'rgba(0, 0, 0, 0)', { image: true })), 0, 'normal')).toEqual({ why: '它自己有背景圖片或漸層。這個檢查只計算純色背景' });
    expect(backdrop(page(layer('<h1>'), layer('<div.tag>', 'oklch(0.9 0.05 200)')), 0, 'normal')).toEqual({ why: '<div.tag> 的 background-color 計算後是 oklch(0.9 0.05 200)：這個檢查只讀 sRGB 的計算值（rgb()、rgba()），請用十六進位、rgb() 或 hsl() 寫顏色' });
    expect(backdrop(page(layer('<p>')), 0, 'dark')).toEqual({ why: '頁面的 color-scheme 是 dark（深色），卻沒有任何一層不透明的背景色，最後面的顏色由瀏覽器決定。請給 html 或 body 一個背景色' });
    expect(backdrop(page(layer('<p>')), 0, 'only dark')).toHaveProperty('why');
    // The frame's preferred scheme is light: "light dark" (in either order) uses light, whose canvas is white.
    expect(backdrop(page(layer('<p>')), 0, 'light dark')).toEqual({ rgb: [255, 255, 255] });
    expect(backdrop(page(layer('<p>')), 0, 'dark light')).toEqual({ rgb: [255, 255, 255] });
    expect(backdrop([layer('<p>'), layer('<body>', 'rgb(18, 18, 18)'), layer('<html>')], 0, 'dark')).toEqual({ rgb: [18, 18, 18] });
  });
  it('names what mixes an element with what is behind it, anywhere up to the root', () => {
    expect(mixing(page(layer('<p>')))).toBe('');
    expect(mixing(page(layer('<p>', 'rgba(0, 0, 0, 0)', { opacity: '0.5' })))).toBe('它自己的 opacity 是 0.5（小於 1），會和後面的東西混合。這個檢查只計算不透明的元素');
    expect(mixing([layer('<p>'), layer('<div.card>', 'rgb(255, 255, 255)'), layer('<body>', 'rgba(0, 0, 0, 0)', { opacity: '0.8' })])).toBe('<body> 的 opacity 是 0.8（小於 1），會和後面的東西混合。這個檢查只計算不透明的元素');
    expect(mixing(page(layer('<p>'), layer('<main>', 'rgba(0, 0, 0, 0)', { filter: 'blur(2px)' })))).toBe('<main> 有 filter（blur(2px)）。這個檢查只計算沒有濾鏡的元素');
    expect(mixing(page(layer('<p>', 'rgba(0, 0, 0, 0)', { backdrop: 'blur(4px)' })))).toBe('它自己有 backdrop-filter（blur(4px)）。這個檢查只計算沒有濾鏡的元素');
    expect(mixing(page(layer('<p>'), layer('<div>', 'rgba(0, 0, 0, 0)', { blend: 'multiply' })))).toBe('<div> 的 mix-blend-mode 是 multiply，會和後面的東西混合。這個檢查只計算 normal 的元素');
    expect(mixing(page(layer('<p>'), layer('<div.fade>', 'rgba(0, 0, 0, 0)', { mask: 'linear-gradient(rgb(0, 0, 0), rgba(0, 0, 0, 0))' })))).toBe('<div.fade> 有遮罩（mask-image: linear-gradient(rgb(0, 0, 0), rgba(0, 0, 0, 0))）。這個檢查只計算沒有遮罩的元素');
  });
});


describe('HSL (UI-0: W15)', () => {
  const hsl = (hex: string) => rgbToHsl(parseHex(hex)!).map(v => Math.round(v * 100) / 100);
  it('gives the reference values: hue in degrees, saturation and lightness in percent', () => {
    expect(hsl('#ff0000')).toEqual([0, 100, 50]);
    expect(hsl('#00ff00')).toEqual([120, 100, 50]);
    expect(hsl('#0000ff')).toEqual([240, 100, 50]);
    expect(hsl('#ffffff')).toEqual([0, 0, 100]);
    expect(hsl('#000000')).toEqual([0, 0, 0]);
    // hsl(210 50% 40%) is rgb(51, 102, 153), exactly.
    expect(hsl('#336699')).toEqual([210, 50, 40]);
    // #1e88e5 (30, 136, 229), by hand: d = 199/255, l = 259/510 = 50.78%, s = d / (1 − |2l − 1|) = 0.780392 / 0.984314 = 79.28%,
    // hue (max B) = ((R − G) / d + 4) × 60 = (−106/199 + 4) × 60 = 208.04°.
    expect(hsl('#1e88e5')).toEqual([208.04, 79.28, 50.78]);
    // A hue just below 360 stays below it (it is never 360): #ff0004 is 359.06°.
    expect(hsl('#ff0004')).toEqual([359.06, 100, 50]);
  });
  it('gives a grey no hue and no saturation, whatever its lightness', () => {
    expect(hsl('#9e9e9e')).toEqual([0, 0, 61.96]);
    expect(rgbToHsl([128, 128, 128])[0]).toBe(0);
  });
});

describe('contrast (W15)', () => {
  const step = (more: Partial<Extract<WebCheck, { check: 'contrast' }>> = {}) => ({ check: 'contrast', category: more.min === undefined ? 'A' : 'B', selector: '.hint', label: 'x', ...more }) as Extract<WebCheck, { check: 'contrast' }>;
  it('text over the solid colors behind it, with the ratio of contrast.ts: #9e9e9e on white is 2.68 (shown 2.67, rounded down)', () => {
    const c = colors('rgb(158, 158, 158)', page(layer('<p.hint>')));
    const got = contrastOf(c, '`.hint`') as { ratio: number };
    expect(got.ratio).toBeCloseTo(2.6791563, 6);
    expect(said(step(), items([c]))).toEqual({ ok: false, detail: '【標準】`.hint` 的文字 #9e9e9e 在背景 #ffffff 上是 2.67:1；它是一般文字（16px、字重 400），WCAG AA 需要至少 4.5:1。' });
  });
  it('the alpha chain: text at 60% black on a 90% white card over #1e3a5f is #5d5e60 on #e9ebef, 5.44:1', () => {
    const c = colors('rgba(0, 0, 0, 0.6)', page(layer('<p>'), layer('<div.card>', 'rgba(255, 255, 255, 0.9)'), layer('<section>', 'rgb(30, 58, 95)')));
    const got = contrastOf(c, 'x') as { ratio: number; translucent: boolean };
    expect(got.ratio).toBeCloseTo(5.4388021, 5);
    expect(got.translucent).toBe(true);
    expect(said(step(), items([c]))).toEqual({ ok: true });
    expect(said(step({ level: 'AAA' }), items([c]))).toEqual({ ok: false, detail: '【標準】`.hint` 的文字 #5d5e60（半透明，與後面合成之後）在背景 #e9ebef 上是 5.43:1；它是一般文字（16px、字重 400），WCAG AAA 需要至少 7:1。' });
    // Black on the two half layers (#bf4040): 4.02.
    const two = colors('rgb(0, 0, 0)', page(layer('<i>', 'rgba(255, 0, 0, 0.5)'), layer('<b>', 'rgba(0, 0, 0, 0.5)')));
    expect((contrastOf(two, 'x') as { ratio: number }).ratio).toBeCloseTo(4.0229583, 5);
  });
  it('compares exactly: rgb(119, 119, 119) on white is 4.478 and fails 4.5 (shown 4.47); rgb(118, 118, 118) is 4.542 and passes', () => {
    expect(said(step(), items([colors('rgb(119, 119, 119)', page(layer('<p>')))]))).toEqual({ ok: false, detail: '【標準】`.hint` 的文字 #777777 在背景 #ffffff 上是 4.47:1；它是一般文字（16px、字重 400），WCAG AA 需要至少 4.5:1。' });
    expect(said(step(), items([colors('rgb(118, 118, 118)', page(layer('<p>')))]))).toEqual({ ok: true });
    // A min just above and just below the exact ratio 4.47808945…
    expect(said(step({ min: 4.4781 }), items([colors('rgb(119, 119, 119)', page(layer('<p>')))])).ok).toBe(false);
    expect(said(step({ min: 4.478 }), items([colors('rgb(119, 119, 119)', page(layer('<p>')))])).ok).toBe(true);
  });
  it('large text needs 3:1 (AA) and 4.5:1 (AAA): 24px, or 18.66px bold (700 or more)', () => {
    const grey = (size: number, weight: number) => colors('rgb(148, 148, 148)', page(layer('<h2>')), { size, weight });
    expect(contrastNeed(step(), grey(24, 400))).toBe(3);
    expect(contrastNeed(step(), grey(23.9, 400))).toBe(4.5);
    expect(contrastNeed(step(), grey(18.66, 700))).toBe(3);
    expect(contrastNeed(step(), grey(18.66, 600))).toBe(4.5);
    expect(contrastNeed(step(), grey(18.5, 700))).toBe(4.5);
    expect(contrastNeed(step({ level: 'AAA' }), grey(24, 400))).toBe(4.5);
    expect(contrastNeed(step({ level: 'AAA' }), grey(16, 400))).toBe(7);
    // #949494 on white is 3.03: large text passes AA, normal text does not.
    expect(said(step(), items([grey(24, 400)]))).toEqual({ ok: true });
    expect(said(step(), items([grey(19, 700)]))).toEqual({ ok: true });
    expect(said(step(), items([grey(18, 700)]))).toEqual({ ok: false, detail: '【標準】`.hint` 的文字 #949494 在背景 #ffffff 上是 3.03:1；它是一般文字（18px、字重 700），WCAG AA 需要至少 4.5:1。' });
    expect(said(step({ level: 'AAA' }), items([grey(24, 400)]))).toEqual({ ok: false, detail: '【標準】`.hint` 的文字 #949494 在背景 #ffffff 上是 3.03:1；它是大型文字（24px、字重 400），WCAG AAA 需要至少 4.5:1。' });
  });
  it('a part that is not text needs 3:1 against what is next to it: a border, an outline, the element\'s own background', () => {
    const field = (more: Partial<DesignColors>) => colors('rgb(204, 204, 204)', page(layer('<input>', 'rgb(255, 255, 255)')), { part: 'border', style: 'solid', width: 1, ...more });
    expect(contrastNeed(step({ part: 'border' }), field({}))).toBe(3);
    expect(said(step({ selector: 'input', part: 'border' }), items([field({})]))).toEqual({ ok: false, detail: '【標準】`input` 的上邊框 #cccccc 在相鄰的顏色 #ffffff 上是 1.60:1；非文字的元件與圖形（邊框、外框、元件的表面）依 WCAG 1.4.11 需要至少 3:1。' });
    expect(said(step({ selector: 'input', part: 'border' }), items([field({ fg: 'rgb(118, 118, 118)' })]))).toEqual({ ok: true });
    // The button's own blue against the white page: 3.68.
    const button = colors('rgb(30, 136, 229)', page(layer('<button>', 'rgb(30, 136, 229)')), { part: 'background' });
    expect((contrastOf(button, 'x') as { ratio: number }).ratio).toBeCloseTo(3.678856, 5);
    expect(said(step({ selector: 'button', part: 'background', min: 4.5 }), items([button]))).toEqual({ ok: false, detail: '【本課規範】`button` 的背景色 #1e88e5 在相鄰的顏色 #ffffff 上是 3.67:1；本課要求至少 4.5:1。這是本課設定的設計限制，不是業界一律的標準。' });
    // An outline drawn inward (negative offset) is over the element's own background.
    const ring = (offset: number) => colors('rgb(255, 255, 255)', page(layer('<button>', 'rgb(21, 101, 192)')), { part: 'outline', style: 'solid', width: 2, offset });
    expect((contrastOf(ring(-4), 'x') as { ratio: number }).ratio).toBeCloseTo(5.7463208, 5);
    expect((contrastOf(ring(2), 'x') as { ratio: number }).ratio).toBe(1);
  });
  it('against another element\'s background, the part drawn over its own', () => {
    const toggle = colors('rgb(204, 204, 204)', page(layer('<span.knob>'), layer('<div.panel>', 'rgb(255, 255, 255)')), { part: 'border', style: 'solid', width: 2, against: { el: '<div.track>', layers: page(layer('<div.track>', 'rgb(30, 136, 229)')) } });
    expect(said(step({ selector: '.knob', part: 'border', against: '.track' }), items([toggle]))).toEqual({ ok: false, detail: '【標準】`.knob` 的上邊框 #cccccc 在 <div.track> 的背景 #1e88e5 上是 2.29:1；非文字的元件與圖形（邊框、外框、元件的表面）依 WCAG 1.4.11 需要至少 3:1。' });
    expect(said(step({ selector: '.knob', part: 'border', against: '.nope' }), items([{ ...toggle, against: null }]))).toEqual({ ok: false, detail: '【標準】無法判定 `.knob` 的對比：頁面上找不到要比較的元素。無法判定時不算通過。' });
    const blurred = { ...toggle, against: { el: '<div.track>', layers: page(layer('<div.track>', 'rgb(30, 136, 229)', { opacity: '0.5' })) } };
    expect(said(step({ selector: '.knob', part: 'border', against: '.track' }), items([blurred]))).toEqual({ ok: false, detail: '【標準】無法判定 `.knob` 的對比：<div.track> 的 opacity 是 0.5（小於 1），會和後面的東西混合。這個檢查只計算不透明的元素。無法判定時不算通過。' });
  });
  it('cannot determine a part that another element overlaps: the DOM chain is not what is drawn there', () => {
    const covered = colors('rgb(0, 0, 0)', page(layer('<p.price>')), { overlap: '<span.badge>' });
    expect(said(step({ selector: '.price' }), items([covered]))).toEqual({ ok: false, detail: '【標準】無法判定 `.price` 的對比：<span.badge> 和它的文字重疊（不是它的祖先），畫在後面或上面的顏色無法只從 DOM 判定。無法判定時不算通過。' });
    const border = colors('rgb(0, 0, 0)', page(layer('<input>')), { part: 'border', style: 'solid', width: 1, overlap: '<div.blob>' });
    expect(said(step({ selector: 'input', part: 'border' }), items([border])).detail).toBe('【標準】無法判定 `input` 的對比：<div.blob> 和它重疊（不是它的祖先），畫在後面或上面的顏色無法只從 DOM 判定。無法判定時不算通過。');
    const masked = colors('rgb(0, 0, 0)', page(layer('<p>'), layer('<div.fade>', 'rgb(255, 255, 255)', { mask: 'linear-gradient(black, transparent)' })));
    expect(said(step(), items([masked])).detail).toBe('【標準】無法判定 `.hint` 的對比：<div.fade> 有遮罩（mask-image: linear-gradient(black, transparent)）。這個檢查只計算沒有遮罩的元素。無法判定時不算通過。');
  });
  it('never passes what it cannot compute, and says why', () => {
    const at = (c: DesignColors, more = {}) => said(step(more), items([c]));
    expect(at(colors('oklch(0.6 0.1 200)', page(layer('<p>'))))).toEqual({ ok: false, detail: '【標準】無法判定 `.hint` 的對比：`.hint` 的 color 計算後是 oklch(0.6 0.1 200)：這個檢查只讀 sRGB 的計算值（rgb()、rgba()），請用十六進位、rgb() 或 hsl() 寫顏色。無法判定時不算通過。' });
    expect(at(colors('rgb(0, 0, 0)', page(layer('<h1>'), layer('<section.hero>', 'rgb(0, 0, 0)', { image: true }))))).toEqual({ ok: false, detail: '【標準】無法判定 `.hint` 的對比：它後面的 <section.hero> 有背景圖片或漸層。這個檢查只計算純色背景。無法判定時不算通過。' });
    expect(at(colors('rgb(0, 0, 0)', page(layer('<p>')), { fill: 'rgb(255, 0, 0)' }))).toEqual({ ok: false, detail: '【標準】無法判定 `.hint` 的對比：文字用了 -webkit-text-fill-color（#ff0000），畫出來的不是 color 的顏色。無法判定時不算通過。' });
    expect(at(colors('rgb(0, 0, 0)', page(layer('<p>')), { part: 'border', style: 'none', width: 0 }), { part: 'border' })).toEqual({ ok: false, detail: '【標準】無法判定 `.hint` 的對比：`.hint` 的上邊框沒有畫出來（border-top-style 是 none、寬度 0px）。無法判定時不算通過。' });
    expect(at(colors('rgb(0, 0, 0)', page(layer('<p>')), { part: 'outline', style: 'none', width: 3 }), { part: 'outline' })).toEqual({ ok: false, detail: '【標準】無法判定 `.hint` 的對比：`.hint` 的外框沒有畫出來（outline-style 是 none、寬度 3px）。無法判定時不算通過。' });
    expect(at(colors('rgb(0, 0, 0)', page(layer('<p>')), { part: 'outline', style: 'auto', width: 2 }), { part: 'outline' })).toEqual({ ok: false, detail: '【標準】無法判定 `.hint` 的對比：`.hint` 的 outline-style 是 auto：外框由瀏覽器自己畫，讀不出顏色。請寫出外框的寬度、樣式與顏色（例如 2px solid）。無法判定時不算通過。' });
    expect(at(colors('rgb(0, 0, 0)', page(layer('<p>')), { scheme: 'dark' }))).toEqual({ ok: false, detail: '【標準】無法判定 `.hint` 的對比：頁面的 color-scheme 是 dark（深色），卻沒有任何一層不透明的背景色，最後面的顏色由瀏覽器決定。請給 html 或 body 一個背景色。無法判定時不算通過。' });
    // Nothing drawn, nothing matched, and a selector that cannot be used.
    expect(said(step(), { total: 2, drawn: 0, items: [] })).toEqual({ ok: false, detail: '【標準】`.hint` 符合的 2 個元素都沒有畫出來（例如 display: none）：沒有可以量測的。' });
    expect(said(step(), { total: 0, drawn: 0, items: [] })).toEqual({ ok: false, detail: '【標準】頁面上找不到 `.hint`。' });
    expect(designResult(step({ against: 'a:::b', part: 'border' }), { ok: false, error: 'selector', measured: { bad: 'a:::b' } })).toEqual({ ok: false, category: 'A', detail: '【標準】選擇器 `a:::b` 無法使用。' });
  });
  it('every: each drawn match, the first failure named by its place and element', () => {
    const cell = (fg: string) => colors(fg, page(layer('<td>'), layer('<table>', 'rgb(250, 250, 250)')));
    const m = { total: 13, drawn: 12, items: [cell('rgb(33, 33, 33)'), cell('rgb(33, 33, 33)'), cell('rgb(158, 158, 158)'), cell('rgb(158, 158, 158)')].map((c, i) => ({ ...c, n: i + 2, el: i === 2 ? '<td.muted>' : '<td>' })) };
    expect(said(step({ selector: 'td', every: true }), m)).toEqual({ ok: false, detail: '【標準】4 個 `td` 裡有 2 個沒有通過，第一個是第 4 個：<td.muted> 的文字 #9e9e9e 在背景 #fafafa 上是 2.56:1；它是一般文字（16px、字重 400），WCAG AA 需要至少 4.5:1。' });
    expect(said(step({ selector: 'td', every: true }), { ...m, items: m.items.slice(0, 2) })).toEqual({ ok: true });
    expect(said(step({ selector: 'td', every: true }), { total: 3, drawn: 0, items: [] })).toEqual({ ok: false, detail: '【標準】`td` 符合的 3 個元素都沒有畫出來（例如 display: none）：沒有可以量測的。' });
  });
});

describe('color in HSL (W15)', () => {
  const step = (more: Partial<Extract<WebCheck, { check: 'color' }>>) => ({ check: 'color', category: 'B', selector: '.btn-primary', label: 'x', ...more }) as Extract<WebCheck, { check: 'color' }>;
  const at = (value: string, more: Partial<Extract<WebCheck, { check: 'color' }>>) => said(step(more), items([{ value }]));
  it('holds a color to ranges of hue, saturation and lightness, within half a degree or percent', () => {
    // #1e88e5 is hsl(208.04°, 79.29%, 50.78%).
    expect(at('rgb(30, 136, 229)', { property: 'background-color', hue: [200, 215], saturation: [70, 90], lightness: [45, 55] })).toEqual({ ok: true });
    expect(at('rgb(30, 136, 229)', { property: 'background-color', lightness: [30, 40] })).toEqual({ ok: false, detail: '【本課規範】`.btn-primary` 的 background-color 是 #1e88e5（色相 208°、彩度 79%、明度 51%）；明度要在 30%–40% 之間。這是本課設定的設計限制，不是業界一律的標準。' });
    // hsl(210 50% 40%) computes to rgb(51, 102, 153): exactly 210°, 50%, 40%.
    expect(at('rgb(51, 102, 153)', { hue: [210, 210], saturation: [50, 50], lightness: [40, 40] })).toEqual({ ok: true });
    // Lightness 50.78: within 0.5 of a max of 50.3 (passes), not of 50.2 (fails).
    expect(at('rgb(30, 136, 229)', { lightness: [0, 50.3] }).ok).toBe(true);
    expect(at('rgb(30, 136, 229)', { lightness: [0, 50.2] }).ok).toBe(false);
    expect(at('rgb(30, 136, 229)', { hue: [0, 100], saturation: [0, 50] })).toEqual({ ok: false, detail: '【本課規範】`.btn-primary` 的 color 是 #1e88e5（色相 208°、彩度 79%、明度 51%）；色相要在 0°–100° 之間，彩度要在 0%–50% 之間。這是本課設定的設計限制，不是業界一律的標準。' });
  });
  it('a hue range may cross 0°; a grey has no hue', () => {
    expect(hueIn(355, [350, 10])).toBe(true);
    expect(hueIn(5, [350, 10])).toBe(true);
    expect(hueIn(180, [350, 10])).toBe(false);
    expect(hueIn(359.8, [0, 10])).toBe(true);
    expect(hueIn(349.6, [350, 10])).toBe(true);
    expect(hueIn(349.4, [350, 10])).toBe(false);
    // rgb(230, 26, 43) is about 355°.
    expect(at('rgb(230, 26, 43)', { hue: [350, 10] })).toEqual({ ok: true });
    expect(at('rgb(30, 136, 229)', { hue: [350, 10] })).toEqual({ ok: false, detail: '【本課規範】`.btn-primary` 的 color 是 #1e88e5（色相 208°、彩度 79%、明度 51%）；色相要在 350°–10° 之間（跨過 0°）。這是本課設定的設計限制，不是業界一律的標準。' });
    expect(at('rgb(158, 158, 158)', { hue: [0, 360] })).toEqual({ ok: false, detail: '【本課規範】`.btn-primary` 的 color 是 #9e9e9e（色相 0°、彩度 0%、明度 62%）；它是灰色（彩度 0%），沒有色相；色相要在 0°–360° 之間。這是本課設定的設計限制，不是業界一律的標準。' });
    expect(at('rgb(158, 158, 158)', { lightness: [60, 65] })).toEqual({ ok: true });
  });
  it('reads sRGB only, shows a color\'s opacity, and checks every match', () => {
    expect(at('oklch(0.6 0.1 200)', { lightness: [0, 100] })).toEqual({ ok: false, detail: '【本課規範】無法判定：`.btn-primary` 的 color 計算後是 oklch(0.6 0.1 200)：這個檢查只讀 sRGB 的計算值（rgb()、rgba()），請用十六進位、rgb() 或 hsl() 寫顏色。' });
    expect(at('rgba(30, 136, 229, 0.5)', { lightness: [0, 10] }).detail).toBe('【本課規範】`.btn-primary` 的 color 是 #1e88e5（色相 208°、彩度 79%、明度 51%、不透明度 50%）；明度要在 0%–10% 之間。這是本課設定的設計限制，不是業界一律的標準。');
    const swatches = { total: 3, drawn: 3, items: [{ value: 'rgb(30, 136, 229)', n: 1, el: '<i.s>' }, { value: 'rgb(51, 102, 153)', n: 2, el: '<i.s>' }, { value: 'rgb(230, 26, 43)', n: 3, el: '<i.s.red>' }] };
    expect(said(step({ selector: '.s', hue: [200, 215], every: true }), swatches)).toEqual({ ok: false, detail: '【本課規範】3 個 `.s` 裡有 1 個沒有通過，第一個是第 3 個：<i.s.red> 的 color 是 #e61a2b（色相 355°、彩度 80%、明度 50%）；色相要在 200°–215° 之間。這是本課設定的設計限制，不是業界一律的標準。' });
  });
});

describe('every on an existing check (W15)', () => {
  it('judges each drawn match as the check does, naming the element instead of the selector', () => {
    const step = { check: 'box', selector: '.toolbar svg', measure: 'width', value: 24, every: true, label: 'x' } as WebCheck;
    const m = items([{ r: { ok: true, actual: '24' } }, { r: { ok: true, actual: '24' } }, { r: { ok: false, actual: '20' } }, { r: { ok: false, actual: '16' } }]);
    m.items[2].el = '<svg.icon>';
    expect(said(step, m)).toEqual({ ok: false, detail: '4 個 `.toolbar svg` 裡有 2 個沒有通過，第一個是第 3 個：<svg.icon> 的寬度目前是 20px。' });
    expect(said(step, items([{ r: { ok: true } }]))).toEqual({ ok: true });
    const name = { check: 'name', selector: 'button', text: '', match: 'includes', every: true, label: 'x' } as WebCheck;
    expect(said(name, items([{ r: { ok: true, actual: '關閉' } }, { r: { ok: false, actual: '' } }]))).toEqual({ ok: false, detail: '2 個 `button` 裡有 1 個沒有通過，第一個是第 2 個：<i#2> 沒有無障礙名稱（螢幕閱讀器唸不出它是什麼）。' });
    const style = { check: 'style', selector: 'body', property: 'font-family', value: 'sans-serif', match: 'includes', every: true, label: 'x' } as WebCheck;
    expect(said(style, items([{ r: { ok: false, actual: '"noto serif tc", serif' } }]))).toEqual({ ok: false, detail: '1 個 `body` 裡有 1 個沒有通過，第一個是第 1 個：<i#1> 的 font-family 計算後是 "noto serif tc", serif。' });
    expect(said(style, { total: 0, drawn: 0, items: [] })).toEqual({ ok: false, detail: '頁面上找不到 `body`。' });
  });
  it('leaves a style check by includes on the first match to judge(), as a style check', () => {
    const style = { check: 'style', selector: 'body', property: 'font-family', value: 'sans-serif', match: 'includes', label: 'x' } as WebCheck;
    expect(designResult(style, { ok: false, actual: 'serif' })).toEqual({ ok: false, actual: 'serif' });
    expect(judge([style], [designResult(style, { ok: false, actual: 'serif' })])[0].message).toBe('`body` 的 font-family 計算後是 serif。');
  });
});

describe('scale (W16)', () => {
  const step = (more: Partial<Extract<WebCheck, { check: 'scale' }>>) => ({ check: 'scale', category: 'B', selector: 'p', properties: ['margin-bottom'], label: 'x', ...more }) as Extract<WebCheck, { check: 'scale' }>;
  it('a value is on the scale within 0.5px (0.02 per em), a multiple of a step likewise, within min–max inclusive; 0 is on every scale', () => {
    expect(lengthOf('24px')).toBe(24);
    expect(lengthOf('-8px')).toBe(-8);
    expect(lengthOf('21.3325px')).toBe(21.3325);
    for (const v of ['normal', 'auto', '50%', '12px 8px', '1.5', '']) expect(lengthOf(v)).toBeUndefined();
    const scale = { values: [4, 8, 12, 16, 24, 32, 48] };
    expect(onScale(scale, 12.4)).toBe(true);
    expect(onScale(scale, 12.6)).toBe(false);
    expect(onScale(scale, 0)).toBe(true);
    expect(onScale({ step: 4 }, 23.6)).toBe(true);
    expect(onScale({ step: 4 }, 22)).toBe(false);
    expect(onScale({ step: 4 }, 0)).toBe(true);
    expect(onScale({ min: 44 }, 44)).toBe(true);
    expect(onScale({ min: 44 }, 43.99)).toBe(true);
    expect(onScale({ min: 44 }, 43.9)).toBe(false);
    expect(onScale({ min: 44 }, 0)).toBe(false);
    // Per em: 20px on 13.3333px is 1.500004 (Chromium's computed line-height for line-height: 1.5); 21.3325 on 13.3328 is 1.59999.
    expect(onScale({ per: 'em', min: 1.5, max: 1.8 }, 20 / 13.3333)).toBe(true);
    expect(onScale({ per: 'em', min: 1.5, max: 1.8 }, 1.4995)).toBe(true);
    expect(onScale({ per: 'em', min: 1.5, max: 1.8 }, 1.498)).toBe(false);
    expect(onScale({ per: 'em', values: [1.6] }, 21.3325 / 13.3328)).toBe(true);
    expect(onScale({ per: 'em', values: [1.6] }, 1.63)).toBe(false);
    expect(scaleRule(scale)).toBe('在尺度上：4、8、12、16、24、32、48');
    expect(scaleRule({ step: 4, max: 48 })).toBe('是 4px 的倍數，而且至多 48px');
    expect(scaleRule({ per: 'em', min: 1.5, max: 1.8 })).toBe('是字級的 1.5–1.8 倍');
    expect(scaleRule({ per: 'em', min: 30 })).toBe('至少是字級的 30 倍');
    expect(scaleRule({ min: 44 })).toBe('至少 44px');
    expect(scaleRule({ min: 4, max: 48 })).toBe('在 4–48px 之間');
  });
  it('lists what is off the scale, element by element', () => {
    const m = items([{ fs: 16, v: { 'margin-bottom': '10px', 'margin-top': '0px' } }, { fs: 16, v: { 'margin-bottom': '16px', 'margin-top': '13px' } }, { fs: 16, v: { 'margin-bottom': '24px', 'margin-top': '20px' } }]);
    m.items[0].el = '<p.note>'; m.items[1].el = '<h3>'; m.items[2].el = '<ul>';
    expect(said(step({ properties: ['margin-bottom', 'margin-top'], values: [4, 8, 12, 16, 24, 32, 48] }), m)).toEqual({ ok: false,
      detail: '【本課規範】有 3 處不符合（要在尺度上：4、8、12、16、24、32、48）：<p.note> 的 margin-bottom 是 10px、<h3> 的 margin-top 是 13px、<ul> 的 margin-top 是 20px。這是本課設定的設計限制，不是業界一律的標準。' });
    const many = items(Array.from({ length: 7 }, () => ({ fs: 16, v: { 'margin-bottom': '10px' } })));
    expect(said(step({ values: [8, 12] }), many).detail).toBe('【本課規範】有 7 處不符合（要在尺度上：8、12）：<i#1> 的 margin-bottom 是 10px、<i#2> 的 margin-bottom 是 10px、<i#3> 的 margin-bottom 是 10px、<i#4> 的 margin-bottom 是 10px、<i#5> 的 margin-bottom 是 10px，還有 2 處。這是本課設定的設計限制，不是業界一律的標準。');
    expect(said(step({ values: [8, 12] }), items([{ fs: 16, v: { 'margin-bottom': '12px' } }]))).toEqual({ ok: true });
  });
  it('per em divides by the element\'s own font size; a value that is not a length fails', () => {
    const lh = (v: string, fs = 16) => items([{ fs, v: { 'line-height': v } }]);
    const s = step({ properties: ['line-height'], per: 'em', min: 1.5, max: 1.8 });
    expect(said(s, lh('20px'))).toEqual({ ok: false, detail: '【本課規範】<i#1> 的 line-height 是字級的 1.25 倍（20px／16px），要是字級的 1.5–1.8 倍。這是本課設定的設計限制，不是業界一律的標準。' });
    expect(said(s, lh('25.6px'))).toEqual({ ok: true });
    expect(said(s, lh('normal'))).toEqual({ ok: false, detail: '【本課規範】<i#1> 的 line-height 計算後是 normal，不是一個長度：請寫出明確的值（例如 24px）。' });
    // The line length in em: a 35em paragraph (560px at 16px) within 30–40.
    expect(said(step({ properties: [':width'], per: 'em', min: 30, max: 40 }), items([{ fs: 16, v: { ':width': 560 } }]))).toEqual({ ok: true });
    expect(said(step({ properties: [':width'], per: 'em', min: 30, max: 40 }), items([{ fs: 16, v: { ':width': 800 } }]))).toEqual({ ok: false, detail: '【本課規範】<i#1> 的寬度是字級的 50 倍（800px／16px），要是字級的 30–40 倍。這是本課設定的設計限制，不是業界一律的標準。' });
    expect(said(step({ properties: [':height'], min: 44 }), items([{ fs: 16, v: { ':height': 40 } }]))).toEqual({ ok: false, detail: '【本課規範】<i#1> 的高度是 40px，要至少 44px。這是本課設定的設計限制，不是業界一律的標準。' });
    expect(said(s, { total: 0, drawn: 0, items: [] })).toEqual({ ok: false, detail: '【本課規範】頁面上找不到 `p`。' });
  });
});

describe('rank (W16)', () => {
  const step = (by: Extract<WebCheck, { check: 'rank' }>['by'], more: Partial<Extract<WebCheck, { check: 'rank' }>> = {}) => ({ check: 'rank', category: 'C', selectors: ['.title', '.price', '.desc'], by, label: 'x', ...more }) as Extract<WebCheck, { check: 'rank' }>;
  const groups = (...values: number[][]) => ({ groups: values.map((list, g) => ({ selector: ['.title', '.price', '.desc'][g], total: list.length, items: list.map((value, i) => ({ el: `<p.g${g}#${i}>`, value })) })) });
  it('each element of a group beats each of the next: strictly, or with ties', () => {
    expect(said(step('font-size'), groups([24], [20, 18], [16, 14]))).toEqual({ ok: true });
    expect(said(step('font-size'), groups([24], [20, 16], [16, 14]))).toEqual({ ok: false, detail: '【設計指引】依字級排，`.price` 裡最小的是 16px（<p.g1#1>），沒有大於 `.desc` 裡最大的 16px（<p.g2#0>）：主次不容易分辨。這是設計指引，用來提醒常見的做法，不代表唯一正確的設計。' });
    expect(said(step('font-size', { ties: true }), groups([24], [20, 16], [16, 14]))).toEqual({ ok: true });
    expect(said(step('font-size', { ties: true }), groups([24], [20, 16], [17]))).toEqual({ ok: false, detail: '【設計指引】依字級排，`.price` 裡最小的是 16px（<p.g1#1>），沒有大於或等於 `.desc` 裡最大的 17px（<p.g2#0>）：主次不容易分辨。這是設計指引，用來提醒常見的做法，不代表唯一正確的設計。' });
    expect(said(step('font-weight'), groups([700], [700], [400]))).toEqual({ ok: false, detail: '【設計指引】依字重排，`.title` 裡最小的是 700（<p.g0#0>），沒有大於 `.price` 裡最大的 700（<p.g1#0>）：主次不容易分辨。這是設計指引，用來提醒常見的做法，不代表唯一正確的設計。' });
    expect(said(step('font-weight', { ties: true }), groups([700], [700], [400]))).toEqual({ ok: true });
    expect(said(step('area'), groups([20000], [9600], [5000.5]))).toEqual({ ok: true });
  });
  it('a position ranks the other way: higher (top) or further left (left) comes first; layout rounding is forgiven', () => {
    expect(RANK_EPSILON.top).toBe(0.5);
    expect(said(step('top'), groups([100], [180, 200], [320]))).toEqual({ ok: true });
    expect(said(step('top'), groups([100], [180, 330], [320]))).toEqual({ ok: false, detail: '【設計指引】依上緣的位置排，`.price` 裡最下面的在 330px（<p.g1#1>），沒有在 `.desc` 裡最上面的 320px（<p.g2#0>）之上：主要的內容通常放在閱讀動線的前面。這是設計指引，用來提醒常見的做法，不代表唯一正確的設計。' });
    expect(said(step('top'), groups([100], [180], [180.3]))).toEqual({ ok: false, detail: '【設計指引】依上緣的位置排，`.price` 裡最下面的在 180px（<p.g1#0>），沒有在 `.desc` 裡最上面的 180.3px（<p.g2#0>）之上：主要的內容通常放在閱讀動線的前面。這是設計指引，用來提醒常見的做法，不代表唯一正確的設計。' });
    expect(said(step('top', { ties: true }), groups([100], [180], [180]))).toEqual({ ok: true });
    expect(said(step('top', { ties: true }), groups([100], [180.4], [180]))).toEqual({ ok: true });
    expect(said(step('left'), groups([0], [200], [100]))).toEqual({ ok: false, detail: '【設計指引】依左緣的位置排，`.price` 裡最右邊的在 200px（<p.g1#0>），沒有在 `.desc` 裡最左邊的 100px（<p.g2#0>）的左邊：主要的內容通常放在閱讀動線的前面。這是設計指引，用來提醒常見的做法，不代表唯一正確的設計。' });
  });
  it('contrast and luminance come from the colors (contrast.ts); a group with nothing drawn, or what cannot be computed, fails', () => {
    const tone = (el: string, fg: string, bg = 'rgb(255, 255, 255)') => ({ el, colors: colors(fg, [layer(el), layer('<body>', bg), layer('<html>')]) });
    const m = { groups: [{ selector: '.title', total: 1, items: [tone('<h2>', 'rgb(33, 33, 33)')] }, { selector: '.price', total: 1, items: [tone('<p.price>', 'rgb(89, 89, 89)')] }, { selector: '.desc', total: 1, items: [tone('<p.desc>', 'rgb(158, 158, 158)')] }] };
    expect(said(step('contrast'), m)).toEqual({ ok: true });
    const swapped = { groups: [m.groups[0], m.groups[2], m.groups[1]] };
    expect(said(step('contrast'), swapped)).toEqual({ ok: false, detail: '【設計指引】依對比排，`.desc` 裡最小的是 2.67:1（<p.desc>），沒有大於 `.price` 裡最大的 7.00:1（<p.price>）：主次不容易分辨。這是設計指引，用來提醒常見的做法，不代表唯一正確的設計。' });
    // Surfaces of a dark theme, the higher the lighter: #383838 (dialog) > #2c2c2c (card) > #1e1e1e (page).
    const surface = (el: string, bg: string) => ({ el, colors: colors(bg, [layer(el, bg), layer('<body>', 'rgb(18, 18, 18)'), layer('<html>')], { part: 'background' }) });
    const s = step('luminance', { part: 'background', selectors: ['.dialog', '.card', '.page'] });
    expect(said(s, { groups: [{ selector: '.dialog', total: 1, items: [surface('<div.dialog>', 'rgb(56, 56, 56)')] }, { selector: '.card', total: 1, items: [surface('<div.card>', 'rgb(44, 44, 44)')] }, { selector: '.page', total: 1, items: [surface('<main.page>', 'rgb(30, 30, 30)')] }] })).toEqual({ ok: true });
    expect(said(s, { groups: [{ selector: '.dialog', total: 1, items: [surface('<div.dialog>', 'rgb(30, 30, 30)')] }, { selector: '.card', total: 1, items: [surface('<div.card>', 'rgb(44, 44, 44)')] }, { selector: '.page', total: 1, items: [surface('<main.page>', 'rgb(30, 30, 30)')] }] }))
      .toEqual({ ok: false, detail: '【設計指引】依亮度排，`.dialog` 裡最小的是 0.013（<div.dialog>），沒有大於 `.card` 裡最大的 0.025（<div.card>）：主次不容易分辨。這是設計指引，用來提醒常見的做法，不代表唯一正確的設計。' });
    expect(said(step('font-size'), { groups: [{ selector: '.title', total: 2, items: [] }] })).toEqual({ ok: false, detail: '【設計指引】`.title` 符合的 2 個元素都沒有畫出來（例如 display: none）：無法排序。' });
    expect(said(step('contrast'), { groups: [{ selector: '.title', total: 1, items: [tone('<h2>', 'lab(50 0 0)')] }] })).toEqual({ ok: false, detail: '【設計指引】無法判定 <h2> 的對比：<h2> 的 color 計算後是 lab(50 0 0)：這個檢查只讀 sRGB 的計算值（rgb()、rgba()），請用十六進位、rgb() 或 hsl() 寫顏色。無法判定時不算通過。' });
  });
});

describe('grouping (W16)', () => {
  const step = (more: Partial<Extract<WebCheck, { check: 'grouping' }>> = {}) => ({ check: 'grouping', category: 'C', selector: '.form > *', groups: [2, 2], factor: 2, label: 'x', ...more }) as Extract<WebCheck, { check: 'grouping' }>;
  const stack = (...tops: [number, number][]) => ({ total: tops.length, drawn: tops.length, items: tops.map(([top, height], i) => ({ ...box(0, top, 100, height), n: i + 1, el: ['<label#l-email>', '<input#email>', '<label#l-phone>', '<input#phone>', '<p>'][i] })) });
  it('measures the gaps between neighbours in document order, within groups and between them', () => {
    // 0–20, 28–60 | 84–104, 112–144: within 8 and 8, between 24.
    const g = gaps([2, 2], stack([0, 20], [28, 32], [84, 20], [112, 32]).items);
    expect(g.within.map(x => x.size)).toEqual([8, 8]);
    expect(g.between.map(x => [x.size, x.from, x.to])).toEqual([[24, '<input#email>', '<label#l-phone>']]);
    const row = gaps([1, 2], [{ ...box(0, 0, 40, 40), el: 'a' }, { ...box(60, 0, 40, 40), el: 'b' }, { ...box(104, 0, 40, 40), el: 'c' }], 'x');
    expect([row.within.map(x => x.size), row.between.map(x => x.size)]).toEqual([[4], [20]]);
  });
  it('passes when the smallest gap between groups is at least factor times the largest within (within half a pixel)', () => {
    expect(said(step(), stack([0, 20], [28, 32], [84, 20], [112, 32]))).toEqual({ ok: true });
    expect(said(step({ factor: 3 }), stack([0, 20], [28, 32], [84, 20], [112, 32]))).toEqual({ ok: true });
    expect(said(step({ factor: 3 }), stack([0, 20], [28, 32], [83.6, 20], [111.6, 32]))).toEqual({ ok: true });
    expect(said(step({ factor: 3 }), stack([0, 20], [28, 32], [83.4, 20], [111.4, 32])).ok).toBe(false);
    // Touching within the groups (0) and 8 between them: grouped. Every gap 0: no groups to see, though 0 = 2 × 0.
    expect(said(step(), stack([0, 20], [20, 32], [60, 20], [80, 32]))).toEqual({ ok: true });
    expect(said(step(), stack([0, 20], [20, 32], [52, 20], [72, 32])).detail).toBe(`【設計指引】組內最大的間距是 0px（<label#l-email> 與 <input#email> 之間），組間最小的是 0px（<input#email> 與 <label#l-phone> 之間）；這個練習以組間至少要是組內的 2 倍，讓分組看得出來。${NOTE_C}`);
    // Overlapping within a group counts as 0: 8 between still groups them.
    expect(said(step(), stack([0, 20], [15, 32], [55, 20], [70, 32]))).toEqual({ ok: true });
    expect(said(step(), stack([0, 20], [44, 32], [100, 20], [144, 32]))).toEqual({ ok: false,
      detail: '【設計指引】組內最大的間距是 24px（<label#l-email> 與 <input#email> 之間），組間最小的是 24px（<input#email> 與 <label#l-phone> 之間）；這個練習以組間至少要是組內的 2 倍，讓分組看得出來。這是設計指引，用來提醒常見的做法，不代表唯一正確的設計。' });
  });
  it('says when the page has another number of elements than the groups', () => {
    expect(said(step(), stack([0, 20], [28, 32], [84, 20], [112, 32], [150, 20]))).toEqual({ ok: false, detail: '【設計指引】`.form > *` 目前有 5 個，題目分成 2、2 個（共 4 個）。' });
    expect(said(step(), { ...stack([0, 20], [28, 32], [84, 20]), total: 4 })).toEqual({ ok: false, detail: '【設計指引】`.form > *` 目前畫出來的有 3 個，題目分成 2、2 個（共 4 個）。' });
  });
});

describe('align (W16)', () => {
  const step = (more: Partial<Extract<WebCheck, { check: 'align' }>>) => ({ check: 'align', category: 'B', selector: '.card', edge: 'left', label: 'x', ...more }) as Extract<WebCheck, { check: 'align' }>;
  const cards = (...boxes: DesignBox[]) => ({ total: boxes.length, drawn: boxes.length, items: boxes.map((b, i) => ({ ...b, n: i + 1, el: `<div.card#c${i + 1}>` })) });
  it('to each other: each edge within the tolerance of the first one\'s', () => {
    expect(said(step({}), cards(box(16, 0, 100, 20), box(16.8, 40, 200, 20)))).toEqual({ ok: true });
    expect(said(step({}), cards(box(16, 0, 100, 20), box(36, 40, 200, 20), box(16, 80, 10, 10)))).toEqual({ ok: false, detail: '【本課規範】`.card` 的左緣沒有對齊：第 1 個 <div.card#c1> 在 16px，第 2 個 <div.card#c2> 在 36px（差 20px）（容許 1px）。這是本課設定的設計限制，不是業界一律的標準。' });
    expect(said(step({ edge: 'center' }), cards(box(0, 0, 100, 20), box(25, 40, 50, 20)))).toEqual({ ok: true });
    expect(said(step({ edge: 'bottom', tolerance: 2 }), cards(box(0, 0, 10, 20), box(20, 2, 10, 20)))).toEqual({ ok: true });
    expect(said(step({}), cards(box(0, 0, 10, 10)))).toEqual({ ok: false, detail: '【本課規範】`.card` 只有 1 個畫出來的元素：對齊至少要比較兩個。' });
  });
  it('to a grid: column lines from the container\'s content box, worked out by hand', () => {
    // 1200 wide, 12 columns, gutter 24: (1200 − 264) / 12 = 78; starts 0, 102, 204, 306 …; ends 78, 180, 282 …
    expect(gridLines(1200, 12, 24)).toEqual({ column: 78, starts: [0, 102, 204, 306, 408, 510, 612, 714, 816, 918, 1020, 1122], ends: [78, 180, 282, 384, 486, 588, 690, 792, 894, 996, 1098, 1200] });
    // 328 wide, 4 columns, gutter 16, margin 8: (328 − 16 − 48) / 4 = 66; starts 8, 90, 172, 254.
    expect(gridLines(328, 4, 16, 8)).toEqual({ column: 66, starts: [8, 90, 172, 254], ends: [74, 156, 238, 320] });
    const grid = { el: '<main.grid>', left: 40, width: 1200 };
    const s = step({ edge: 'both', grid: { container: '.grid', columns: 12, gutter: 24 } });
    // Spanning columns 1–3 (0–282) and 4–6 (306–588), from the content box's left at 40.
    expect(said(s, { ...cards(box(40, 0, 282, 10), box(346, 0, 282, 10)), grid })).toEqual({ ok: true });
    expect(said(step({ edge: 'left', grid: { container: '.grid', columns: 12, gutter: 24 } }), { ...cards(box(40, 0, 282, 10), box(354, 0, 282, 10)), grid }))
      .toEqual({ ok: false, detail: '【本課規範】第 2 個 <div.card#c2> 的左緣在 314px，最近的欄線是 306px（第 4 欄的起點），差 8px（位置從 <main.grid> 的內容框左緣算：12 欄、欄寬 78px、欄間距 24px；容許 1px）。這是本課設定的設計限制，不是業界一律的標準。' });
    expect(said(s, { ...cards(box(40, 0, 300, 10), box(346, 0, 290, 10)), grid }).detail).toBe('【本課規範】有 2 處沒有落在欄線上，第一處是第 1 個 <div.card#c1> 的右緣在 300px，最近的欄線是 282px（第 3 欄的終點），差 18px（位置從 <main.grid> 的內容框左緣算：12 欄、欄寬 78px、欄間距 24px；容許 1px）。這是本課設定的設計限制，不是業界一律的標準。');
    expect(said(s, { ...cards(box(0, 0, 10, 10)), grid: { missing: true } })).toEqual({ ok: false, detail: '【本課規範】頁面上找不到 `.grid`（欄線所在的容器）。' });
    expect(said(s, { ...cards(box(0, 0, 10, 10)), grid: { el: '<main.grid>', left: 0, width: 200 } })).toEqual({ ok: false, detail: '【本課規範】<main.grid> 的內容寬度 200px 放不下 12 欄（欄間距 24px）。' });
  });
});

describe('same and distinct (W16)', () => {
  it('same: every drawn match has the same computed values; colors are shown as hex', () => {
    const step = { check: 'same', category: 'B', selector: '.btn-primary', properties: ['background-color', 'border-radius'], label: 'x' } as WebCheck;
    const m = items([{ v: { 'background-color': 'rgb(30, 136, 229)', 'border-radius': '4px' } }, { v: { 'background-color': 'rgb(30, 136, 229)', 'border-radius': '4px' } }, { v: { 'background-color': 'rgb(25, 118, 210)', 'border-radius': '4px' } }]);
    expect(said(step, { ...m, items: m.items.slice(0, 2) })).toEqual({ ok: true });
    expect(said(step, m)).toEqual({ ok: false, detail: '【本課規範】`.btn-primary` 的 background-color 不一致：第 1 個 <i#1> 是 #1e88e5，第 3 個 <i#3> 是 #1976d2。這是本課設定的設計限制，不是業界一律的標準。' });
    expect(said(step, { ...m, items: m.items.slice(0, 1) })).toEqual({ ok: false, detail: '【本課規範】`.btn-primary` 只有 1 個畫出來的元素：一致至少要比較兩個。' });
    expect(said({ check: 'same', category: 'B', selector: 'svg', properties: [':width'], label: 'x' }, items([{ v: { ':width': 24 } }, { v: { ':width': 20 } }]))).toEqual({ ok: false, detail: '【本課規範】`svg` 的寬度不一致：第 1 個 <i#1> 是 24px，第 2 個 <i#2> 是 20px。這是本課設定的設計限制，不是業界一律的標準。' });
  });
  it('distinct: each pair differs; nonColor asks for a difference that is not a color; a line that is not drawn does not count', () => {
    const base = { color: 'rgb(0, 0, 0)', 'background-color': 'rgb(255, 255, 255)', 'border-left-color': 'rgb(0, 0, 0)', 'border-left-width': '0px', 'border-left-style': 'none', 'font-weight': '400', ':text': '已儲存', ':icons': '0' };
    const m = (a: Record<string, string>, b: Record<string, string>) => ({ items: [{ selector: '.msg-error', total: 1, el: '<p.msg-error>', v: { ...base, ...a } }, { selector: '.msg-success', total: 1, el: '<p.msg-success>', v: { ...base, ...b } }] });
    const step = (more = {}) => ({ check: 'distinct', category: 'B', selectors: ['.msg-error', '.msg-success'], label: 'x', ...more }) as WebCheck;
    expect(said(step(), m({}, {}))).toEqual({ ok: false, detail: '【本課規範】<p.msg-error> 與 <p.msg-success> 在比較的屬性上完全相同：要看得出差別。這是本課設定的設計限制，不是業界一律的標準。' });
    expect(said(step(), m({ color: 'rgb(198, 40, 40)' }, {}))).toEqual({ ok: true });
    expect(said(step({ nonColor: true }), m({ color: 'rgb(198, 40, 40)', 'border-left-color': 'rgb(198, 40, 40)', 'border-left-width': '4px', 'border-left-style': 'solid' }, { 'border-left-color': 'rgb(46, 125, 50)', 'border-left-width': '4px', 'border-left-style': 'solid' })))
      .toEqual({ ok: false, detail: '【本課規範】<p.msg-error> 與 <p.msg-success> 只有顏色不同（color、border-left-color）：要加上圖示、文字或線型這類不靠顏色的差別。這是本課設定的設計限制，不是業界一律的標準。' });
    expect(said(step({ nonColor: true }), m({ color: 'rgb(198, 40, 40)', ':icons': '1' }, {}))).toEqual({ ok: true });
    expect(said(step({ nonColor: true }), m({ 'border-left-style': 'dashed', 'border-left-width': '2px' }, {}))).toEqual({ ok: true });
    // A border color while the border's style is none is not drawn: not a difference at all.
    expect(said(step(), m({ 'border-left-color': 'rgb(198, 40, 40)' }, {}))).toEqual({ ok: false, detail: '【本課規範】<p.msg-error> 與 <p.msg-success> 在比較的屬性上完全相同：要看得出差別。這是本課設定的設計限制，不是業界一律的標準。' });
    expect(said(step({ properties: ['font-weight'] }), m({ color: 'rgb(198, 40, 40)' }, {})).ok).toBe(false);
    expect(said(step(), { items: [{ selector: '.msg-error', total: 0 }, { selector: '.msg-success', total: 1, el: '<p>', v: base }] })).toEqual({ ok: false, detail: '【本課規範】頁面上找不到 `.msg-error`。' });
    expect(designResult(step(), { ok: false, error: 'selector', measured: { bad: '.msg-success:::x' } })).toEqual({ ok: false, category: 'B', detail: '【本課規範】選擇器 `.msg-success:::x` 無法使用。' });
    expect(designResult(step(), { ok: false, error: 'selector' })).toEqual({ ok: false, category: 'B', detail: '【本課規範】選擇器 `.msg-error`、`.msg-success` 無法使用。' });
  });
});

describe('categories: A standards, B this lesson\'s constraints, C guidance (approved 2026-12-06)', () => {
  it('each design check has its category in the lesson data and in its result; the existing checks with every have none', () => {
    const cases: [WebCheck, 'A' | 'B' | 'C' | undefined][] = [
      [{ check: 'contrast', category: 'A', selector: 'p', label: 'x' }, 'A'], [{ check: 'contrast', category: 'B', selector: 'p', min: 3.5, label: 'x' }, 'B'],
      [{ check: 'color', category: 'B', selector: 'p', hue: [0, 10], label: 'x' }, 'B'], [{ check: 'scale', category: 'B', selector: 'p', properties: ['margin-top'], step: 4, label: 'x' }, 'B'],
      [{ check: 'scale', category: 'A', selector: 'button', properties: [':width', ':height'], min: 24, label: 'x' }, 'A'],
      [{ check: 'rank', category: 'C', selectors: ['h1', 'p'], by: 'font-size', label: 'x' }, 'C'], [{ check: 'rank', category: 'B', selectors: ['h1', 'h2'], by: 'font-size', label: 'x' }, 'B'],
      [{ check: 'grouping', category: 'C', selector: 'li', groups: [2, 2], factor: 2, label: 'x' }, 'C'], [{ check: 'align', category: 'B', selector: 'li', edge: 'left', label: 'x' }, 'B'],
      [{ check: 'same', category: 'B', selector: 'a', properties: ['color'], label: 'x' }, 'B'], [{ check: 'distinct', category: 'A', selectors: ['a', 'b'], nonColor: true, label: 'x' }, 'A'],
      [{ check: 'distinct', category: 'C', selectors: ['a', 'b'], label: 'x' }, 'C'],
      [{ check: 'box', selector: 'p', measure: 'width', value: 1, every: true, label: 'x' }, undefined], [{ check: 'style', selector: 'p', property: 'font-family', value: 'serif', match: 'includes', label: 'x' }, undefined],
    ];
    expect(cases.map(([s]) => categoryOf(s))).toEqual(cases.map(([, c]) => c));
    // A step written without one (the validator rejects it) still gets the check's own: never a category it could not have.
    expect(categoryOf({ check: 'contrast', selector: 'p', min: 2, label: 'x' } as unknown as WebCheck)).toBe('B');
    expect(categoryOf({ check: 'grouping', selector: 'p', label: 'x' } as unknown as WebCheck)).toBe('C');
    expect(designResult(cases[0][0], { ok: false, measured: { total: 1, drawn: 1, items: [{ ...colors('rgb(0, 0, 0)', page(layer('<p>'))), n: 1 }] } })).toEqual({ ok: true, category: 'A' });
  });
  it('begins every failure with the category; a broken B rule says it is this lesson\'s constraint, a C rule that it is guidance; A cites WCAG', () => {
    expect(CATEGORY_TAG).toEqual({ A: '【標準】', B: '【本課規範】', C: '【設計指引】' });
    expect(CATEGORY_NOTE).toEqual({ A: '', B: '這是本課設定的設計限制，不是業界一律的標準。', C: '這是設計指引，用來提醒常見的做法，不代表唯一正確的設計。' });
    // The same measurements, the same rule broken, two categories: only the words of the category differ.
    const pair = { items: [{ selector: '.a', total: 1, el: '<i.a>', v: { color: 'rgb(0, 0, 0)' } }, { selector: '.b', total: 1, el: '<i.b>', v: { color: 'rgb(255, 0, 0)' } }] };
    const distinct = (category: 'A' | 'B') => designResult({ check: 'distinct', category, selectors: ['.a', '.b'], properties: ['color'], nonColor: true, label: 'x' }, { ok: false, measured: pair });
    expect(distinct('A')).toEqual({ ok: false, category: 'A', detail: '【標準】<i.a> 與 <i.b> 只有顏色不同（color）：要加上圖示、文字或線型這類不靠顏色的差別（WCAG 1.4.1：資訊不能只靠顏色傳達）。' });
    expect(distinct('B')).toEqual({ ok: false, category: 'B', detail: '【本課規範】<i.a> 與 <i.b> 只有顏色不同（color）：要加上圖示、文字或線型這類不靠顏色的差別。這是本課設定的設計限制，不是業界一律的標準。' });
    const rank = (category: 'B' | 'C') => designResult({ check: 'rank', category, selectors: ['h1', 'h2'], by: 'font-size', label: 'x' }, { ok: false, measured: { groups: [{ selector: 'h1', total: 1, items: [{ el: '<h1>', value: 20 }] }, { selector: 'h2', total: 1, items: [{ el: '<h2>', value: 24 }] }] } });
    expect(rank('C').detail).toBe('【設計指引】依字級排，`h1` 裡最小的是 20px（<h1>），沒有大於 `h2` 裡最大的 24px（<h2>）：主次不容易分辨。這是設計指引，用來提醒常見的做法，不代表唯一正確的設計。');
    expect(rank('B').detail).toBe('【本課規範】依字級排，`h1` 裡最小的是 20px（<h1>），沒有大於 `h2` 裡最大的 24px（<h2>）：主次不容易分辨。這是本課設定的設計限制，不是業界一律的標準。');
    // A minimum target size as a measurable requirement (A): no lesson note.
    expect(designResult({ check: 'scale', category: 'A', selector: 'button', properties: [':width'], min: 24, label: 'x' }, { ok: false, measured: items([{ fs: 16, v: { ':width': 20 } }]) }))
      .toEqual({ ok: false, category: 'A', detail: '【標準】<i#1> 的寬度是 20px，要至少 24px。' });
    // IXD-4: an outline's or a border side's width whose style is none or hidden is not drawn, so it is on no scale, though
    // Chromium computes outline-width as medium (3px) even then; a drawn width is judged as before.
    const width = (v: Record<string, string>, properties = ['outline-width']) => designResult({ check: 'scale', category: 'B', selector: '#f', properties, min: 2, label: 'x' }, { ok: false, measured: items([{ fs: 16, v }]) });
    expect(width({ 'outline-width': '3px', 'outline-style': 'none' })).toEqual({ ok: false, category: 'B', detail: '【本課規範】<i#1> 的 outline-width 沒有畫出來（outline-style 是 none），要至少 2px。這是本課設定的設計限制，不是業界一律的標準。' });
    expect(width({ 'outline-width': '2px', 'outline-style': 'solid' })).toEqual({ ok: true, category: 'B' });
    expect(width({ 'outline-width': '1px', 'outline-style': 'solid' }).ok).toBe(false);
    expect(width({ 'border-top-width': '4px', 'border-top-style': 'hidden' }, ['border-top-width']).detail).toContain('沒有畫出來（border-top-style 是 hidden）');
    // Other lengths are measured without a style, as before.
    expect(width({ 'margin-top': '8px' }, ['margin-top'])).toEqual({ ok: true, category: 'B' });
    // Something missing is not a rule broken: the tag, without the note.
    expect(designResult({ check: 'grouping', category: 'C', selector: 'li', groups: [1, 2], factor: 2, label: 'x' }, { ok: false, measured: { total: 0, drawn: 0, items: [] } }))
      .toEqual({ ok: false, category: 'C', detail: '【設計指引】`li` 目前有 0 個，題目分成 1、2 個（共 3 個）。' });
  });
});

describe('how design steps reach the frame and the judge', () => {
  const contrast: WebStep = { check: 'contrast', category: 'A', selector: 'p', label: 'x' };
  it('knows a design step: the new checks, every on an existing check, a style check by includes; nothing else', () => {
    expect([contrast, { check: 'scale', selector: 'p', properties: ['margin-top'], step: 4, label: 'x' }, { check: 'text', selector: 'p', text: 'a', every: true, label: 'x' },
      { check: 'style', selector: 'p', property: 'font-family', value: 'serif', match: 'includes', label: 'x' }].map(s => isDesignStep(s as WebStep))).toEqual([true, true, true, true]);
    expect([{ check: 'text', selector: 'p', text: 'a', label: 'x' }, { check: 'style', selector: 'p', property: 'color', value: 'red', label: 'x' }, { check: 'style', selector: 'p', property: 'color', value: 'red', match: 'equals', label: 'x' },
      { do: 'resize', width: 360 }, { check: 'count', selector: 'p', count: 1, label: 'x' }].map(s => isDesignStep(s as WebStep))).toEqual([false, false, false, false, false]);
  });
  it('loads the design support only for a run with a design step, and judges only the design steps', async () => {
    const run: WebRunner = async page => ({ results: page.steps.map(() => ({ ok: true, actual: page.design ? 'with the part' : 'plain' })) }) as unknown as WebRun;
    let loaded = 0;
    const runner = withDesignChecks(run, async () => { loaded++; return withDesign; });
    const plain = await runner({ files: { html: '' }, steps: [{ check: 'count', selector: 'p', count: 1, label: 'x' }], viewport: { width: 600, height: 400 } });
    expect([loaded, plain.results]).toEqual([0, [{ ok: true, actual: 'plain' }]]);
    const designed = await runner({ files: { html: '' }, steps: [{ check: 'count', selector: 'p', count: 1, label: 'x' }, contrast], viewport: { width: 600, height: 400 } });
    expect(loaded).toBe(1);
    // The count step's result is the frame's own; the contrast step had nothing measured, so it is not believed.
    expect(designed.results[0]).toEqual({ ok: true, actual: 'with the part' });
    expect(designed.results[1]).toEqual({ ok: false, category: 'A', detail: '【標準】這個檢查無法執行：框架沒有回報量到的結果。' });
    expect(designResults([contrast], [{ ok: true, measured: { total: 0, drawn: 0, items: [] } } as WebRawResult])).toEqual([{ ok: false, category: 'A', detail: '【標準】頁面上找不到 `p`。' }]);
  });
  it('puts the design part in the harness only when asked, once, before the harness\'s error listener; one line, no line added to the document', () => {
    const files = { html: '<p>x</p>', css: 'p { color: red }' };
    const plain = webDocument(files, 'n1'), designed = webDocument(files, 'n1', false, {}, undefined, withDesignPart);
    expect(plain).not.toContain(HARNESS_DESIGN);
    expect(webDocument(files, 'n1', false, {}, undefined, undefined)).toBe(plain);
    expect(designed.split(HARNESS_DESIGN)).toHaveLength(2);
    expect(designed.split('\n')).toHaveLength(plain.split('\n').length);
    expect(designed.replace(`${HARNESS_DESIGN} `, '')).toBe(plain);
    expect(designed.indexOf(HARNESS_DESIGN)).toBeLessThan(designed.indexOf(DESIGN_ANCHOR));
    expect(HARNESS_SOURCE.split(DESIGN_ANCHOR)).toHaveLength(2);
    expect(HARNESS_DESIGN).not.toMatch(/`|\$\{|<\/script|\n/i);
    const script = /<script data-li-harness>(.*?)<\/script>/s.exec(designed)![1];
    expect(() => new Function(script)).not.toThrow();
  });
});
