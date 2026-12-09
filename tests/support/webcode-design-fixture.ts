import { designExample, designExercise } from '@/lib/webcode/controls';
import type { WebControl, WebDesignMode, WebExample, WebExercise, WebLessonContent } from '@/lib/webcode/lesson';

/*
 * UI-0 (W18): fixture lessons for the design control panel's tests, one per mode (not registered; no course uses them).
 * Each page is a product card whose own styles come first and link style.css after them, so the panel's CSS applies
 * last. The beginner lesson fixes a hierarchy and two contrasts, the intermediate one a spacing scale, a line height and
 * a grouping, the advanced one a design token (a custom property) and a small text size, and the challenge is written in
 * the editors. Every check is a W15 or W16 design check with its category; each mistake names the check it fails.
 */
const card = (extra = '', token = false) => `<!DOCTYPE html>
<html lang="zh-Hant">
<head>
  <title>島嶼帆布袋</title>
  <style>
    ${token ? ':root { --accent: #9ec5ff; }\n    ' : ''}body { margin: 0; font-family: sans-serif; color: #1d2b42; }
    .card { width: 320px; margin: 16px; padding: 16px; background: #ffffff; border: 1px solid #c8d0dc; }
    .title { margin: 0 0 8px; font-size: 16px; font-weight: 400; line-height: 24px; }
    .price { margin: 0 0 8px; font-size: 16px; line-height: 24px; }
    .desc { margin: 0; font-size: 14px; line-height: 20px; color: #9e9e9e; }
    .buy { display: block; margin: 16px 0 0; padding: 8px 16px; border: 0; background: ${token ? 'var(--accent)' : '#9ec5ff'}; color: #ffffff; font-size: 16px; }${extra}
  </style>
  <link rel="stylesheet" href="style.css">
</head>
<body>
  <article class="card">
    <h2 class="title">島嶼帆布袋</h2>
    <p class="price">NT$ 480</p>
    <p class="desc">厚帆布，可以裝下一台筆電。</p>
    <button class="buy" type="button">加入購物車</button>${token ? '\n    <p class="note">七天內可以退貨。</p>' : ''}
  </article>
</body>
</html>`;
const noteRule = '\n    .note { margin: 8px 0 0; font-size: 12px; line-height: 20px; }';

const titleSize: WebControl = { id: 'title-size', label: '標題的字級', target: { selector: '.title', property: 'font-size' }, input: 'length', unit: 'px', min: 14, max: 40, step: 2 };
const titleWeight: WebControl = { id: 'title-weight', label: '標題的字重', target: { selector: '.title', property: 'font-weight' }, input: 'weight', values: [400, 700] };
const descColor: WebControl = { id: 'desc-color', label: '說明文字的顏色', target: { selector: '.desc', property: 'color' }, input: 'color' };
const buyBackground: WebControl = { id: 'buy-bg', label: '按鈕的背景', target: { selector: '.buy', property: 'background-color' }, input: 'color' };
const titleGap: WebControl = { id: 'title-gap', label: '標題下方的間距', target: { selector: '.title', property: 'margin-bottom' }, input: 'length', unit: 'px', min: 0, max: 32, step: 2 };
const priceGap: WebControl = { id: 'price-gap', label: '價格下方的間距', target: { selector: '.price', property: 'margin-bottom' }, input: 'scale', unit: 'px', values: [0, 4, 8, 12, 16, 24, 32] };
const descLine: WebControl = { id: 'desc-line', label: '說明的行高（字級的倍數）', target: { selector: '.desc', property: 'line-height' }, input: 'number', min: 1, max: 2.4, step: 0.1 };
const cardPadding: WebControl = { id: 'card-padding', label: '卡片的內距', target: { selector: '.card', property: 'padding' }, input: 'scale', unit: 'px', values: [8, 12, 16, 24, 32] };
const accent: WebControl = { id: 'accent', label: '主色（--accent）', target: { variable: '--accent' }, input: 'color' };
const noteSize: WebControl = { id: 'note-size', label: '附註的字級', target: { selector: '.note', property: 'font-size' }, input: 'scale', unit: 'px', values: [12, 13, 14, 16] };

/** Beginner: a hierarchy (C) and two contrasts (A), with the controls only. */
export const hierarchyExercise = (): WebExercise => designExercise({
  id: 'card-hierarchy', title: '商品卡的主次與可讀性', statement: '調整控制項：讓標題成為最先被看到的資訊，說明文字與按鈕文字都清楚可讀。',
  hints: ['標題的字級要比價格大，字重也要比價格重。', '淺灰色的字在白色上不容易讀：說明文字要深一點。', '白色文字需要夠深的按鈕背景。'],
  explanation: '標題用較大的字級與較重的字重建立主次；說明與按鈕文字的對比達到 WCAG AA（一般文字 4.5:1）。',
  fixed: { html: card() },
  design: { mode: 'beginner', controls: [titleSize, titleWeight, descColor, buyBackground], initial: { 'title-size': 16, 'title-weight': 400, 'desc-color': '#9e9e9e', 'buy-bg': '#9ec5ff' } },
  solution: { 'title-size': 28, 'title-weight': 700, 'desc-color': '#4a5568', 'buy-bg': '#1e5bb8' },
  steps: [
    { check: 'rank', category: 'C', selectors: ['.title', '.price', '.desc'], by: 'font-size', label: '標題、價格、說明依字級分出主次' },
    { check: 'rank', category: 'C', selectors: ['.title', '.price'], by: 'font-weight', label: '標題的字重比價格重' },
    { check: 'contrast', category: 'A', selector: '.desc', label: '說明文字達到 AA' },
    { check: 'contrast', category: 'A', selector: '.buy', label: '按鈕文字達到 AA' },
  ],
  mistakes: [
    { state: { 'title-size': 28, 'title-weight': 700, 'buy-bg': '#1e5bb8' }, why: '說明文字仍是淺灰色 #9e9e9e，在白色上只有 2.67:1。', fails: '說明文字達到 AA' },
    { state: { 'title-weight': 700, 'desc-color': '#4a5568', 'buy-bg': '#1e5bb8' }, why: '只加粗了標題：字級和價格一樣大，主次還不夠明顯。', fails: '標題、價格、說明依字級分出主次' },
    { state: { 'title-size': 28, 'title-weight': 700, 'desc-color': '#4a5568', 'buy-bg': '#5c9dff' }, why: '按鈕的藍色還太淺，白色文字只有 2.72:1。', fails: '按鈕文字達到 AA' },
  ],
});
export const hierarchyExample = (): WebExample => designExample({
  id: 'card-sizes', title: '字級與顏色的控制項', description: '拉動控制項，看標題的字級與說明的顏色怎麼改變卡片的主次。',
  files: { html: card() },
  design: { mode: 'beginner', controls: [titleSize, descColor], initial: { 'title-size': 16, 'desc-color': '#9e9e9e' } },
  observe: [
    { check: 'style', selector: '.title', property: 'font-size', value: '16px', label: '標題一開始是 16px' },
    { check: 'contrast', category: 'A', selector: '.title', label: '標題文字達到 AA' },
  ],
});

/** Intermediate: a spacing scale (B), a line height (B) and a grouping (C); the CSS is annotated. */
export const spacingExercise = (): WebExercise => designExercise({
  id: 'card-spacing', title: '商品卡的間距與行高', statement: '調整間距與行高：間距只用尺度上的值，說明好讀，按鈕和上面的文字分成兩組。',
  hints: ['本課的間距尺度：0、4、8、12、16、24、32。', '說明的行高是字級的 1.5–1.8 倍。', '文字之間的間距要明顯小於文字與按鈕之間（16px）。'],
  explanation: '文字之間用 4 與 8，按鈕上方 16，組間是組內的 2 倍；說明的行高 1.6 倍。',
  fixed: { html: card() },
  design: { mode: 'intermediate', controls: [titleGap, priceGap, descLine, cardPadding], initial: { 'title-gap': 16, 'price-gap': 16, 'desc-line': 1.2, 'card-padding': 16 } },
  solution: { 'title-gap': 4, 'price-gap': 8, 'desc-line': 1.6 },
  steps: [
    { check: 'scale', category: 'B', selector: '.card > *', properties: ['margin-bottom'], values: [0, 4, 8, 12, 16, 24, 32], label: '間距只用尺度上的值' },
    { check: 'scale', category: 'B', selector: '.desc', properties: ['line-height'], per: 'em', min: 1.5, max: 1.8, label: '說明的行高是字級的 1.5–1.8 倍' },
    { check: 'grouping', category: 'C', selector: '.card > *', groups: [3, 1], factor: 2, label: '文字與按鈕分成兩組' },
  ],
  mistakes: [
    { state: { 'title-gap': 4, 'price-gap': 8 }, why: '行高 1.2 倍對說明文字太擠。', fails: '說明的行高是字級的 1.5–1.8 倍' },
    { state: { 'title-gap': 10, 'price-gap': 8, 'desc-line': 1.6 }, why: '10px 不在本課的間距尺度上。', fails: '間距只用尺度上的值' },
    { state: { 'desc-line': 1.6 }, why: '文字之間和按鈕上方都是 16px，看不出分組。', fails: '文字與按鈕分成兩組' },
  ],
});
export const spacingExample = (): WebExample => designExample({
  id: 'card-rhythm', title: '行高與間距的控制項', description: '調整說明的行高與標題下方的間距，讀讀右邊的 CSS：每一條宣告上面寫著它來自哪個控制項。',
  files: { html: card() },
  design: { mode: 'intermediate', controls: [descLine, titleGap], initial: { 'desc-line': 1.2, 'title-gap': 8 } },
  observe: [{ check: 'scale', category: 'B', selector: '.desc', properties: ['line-height'], per: 'em', min: 1.15, max: 1.25, label: '說明的行高一開始是字級的 1.2 倍' }],
});

/** Advanced: a design token (a custom property) and a small text's size; the CSS may be edited by hand. */
export const tokenExercise = (): WebExercise => designExercise({
  id: 'card-token', title: '主色 token 與附註的字級', statement: '調整主色 token `--accent`，讓按鈕上的白字清楚可讀，並把附註放大到本課的最小字級。也可以直接修改 CSS。',
  hints: ['按鈕的背景用的是 `var(--accent)`：改 token，用到它的地方都會跟著變。', '本課的附註至少 14px。'],
  explanation: '`--accent: #1e5bb8` 讓白字達到 6.47:1；附註 14px。',
  fixed: { html: card(noteRule, true) },
  design: { mode: 'advanced', controls: [accent, noteSize], initial: { accent: '#9ec5ff', 'note-size': 12 } },
  solution: { accent: '#1e5bb8', 'note-size': 14 },
  steps: [
    { check: 'contrast', category: 'A', selector: '.buy', label: '按鈕文字達到 AA' },
    { check: 'scale', category: 'B', selector: '.note', properties: ['font-size'], min: 14, label: '附註至少 14px' },
  ],
  mistakes: [
    { state: { accent: '#5c9dff', 'note-size': 14 }, why: '#5c9dff 還太淺，白字只有 2.72:1。', fails: '按鈕文字達到 AA' },
    { state: { accent: '#1e5bb8', 'note-size': 13 }, why: '13px 小於本課的最小字級。', fails: '附註至少 14px' },
  ],
});
export const tokenExample = (): WebExample => designExample({
  id: 'card-accent', title: '主色 token', description: '改 `--accent`，按鈕跟著變；也可以直接改 CSS。',
  files: { html: card(noteRule, true) },
  design: { mode: 'advanced', controls: [accent], initial: { accent: '#9ec5ff' } },
  observe: [{ check: 'style', selector: '.buy', property: 'background-color', value: '#9ec5ff', label: '按鈕的背景是 --accent 的值' }],
});

/** Challenge: the editors, against design checks. */
export const challengeExercise = (): WebExercise => ({
  id: 'hint-contrast', title: '提示文字的對比', statement: '寫出 `.hint` 的文字顏色：達到 AA，而且明度在 40% 以下（本課的規範）。',
  hints: ['在白色上，一般文字需要 4.5:1。'], explanation: '`#595959` 是 7.0:1，明度 35%。',
  fixed: { html: '<p class="hint">請輸入電子郵件</p>' },
  starter: { css: '.hint {\n  color: #9e9e9e;\n}' }, solution: { css: '.hint {\n  color: #595959;\n}' },
  steps: [
    { check: 'contrast', category: 'A', selector: '.hint', label: '提示文字達到 AA' },
    { check: 'color', category: 'B', selector: '.hint', lightness: [0, 40], label: '提示文字的明度在 40% 以下' },
  ],
  mistakes: [
    { files: { css: '.hint {\n  color: #767676;\n}' }, why: '#767676 是 4.54:1，但明度 46%，超出本課的範圍。', fails: '提示文字的明度在 40% 以下' },
    { files: { css: '.hint {\n  color: #8a8a8a;\n}' }, why: '#8a8a8a 只有 3.45:1。', fails: '提示文字達到 AA' },
  ],
  design: { mode: 'challenge' },
});

/*
 * W18b: keyword controls (for UI07): a font stack and how text breaks into lines. The page's boxes fail and pass by
 * construction, whatever the font: the price box is 3em wide and its text (NT$ 12,800, 10 characters, one space) cannot
 * fit in it, so it wraps into two 20px lines unless white-space keeps it on one; the URL's last part (?ref= and 48
 * letters and digits) has no break opportunity and is far wider than its 200px column unless overflow-wrap may break
 * it anywhere. The font stack is checked on its computed value (style, includes), not on what a font looks like.
 */
const TOKEN = 'k7Q2mX9pL4vR8tB3nC6wZ1yH5gF0dS2aE7uJ4iO9qW3xV8bN';
export const keywordPage = `<!DOCTYPE html>
<html lang="zh-Hant">
<head>
  <title>島嶼帆布袋</title>
  <style>
    body { margin: 0; font-family: sans-serif; color: #1d2b42; }
    .card { width: 320px; margin: 16px; padding: 16px; background: #ffffff; }
    .desc { margin: 0 0 8px; font-size: 16px; line-height: 24px; }
    .price { width: 3em; margin: 0 0 8px; font-size: 16px; line-height: 20px; }
    .col { width: 200px; }
    .url { margin: 0; font-size: 16px; line-height: 24px; }
  </style>
  <link rel="stylesheet" href="style.css">
</head>
<body>
  <article class="card">
    <p class="desc">厚帆布，可以裝下一台筆電。</p>
    <p class="price">NT$ 12,800</p>
    <div class="col"><p class="url">商品頁：<a href="#">https://example.com/?ref=${TOKEN}</a></p></div>
  </article>
</body>
</html>`;
const CJK_STACK = '"Noto Sans TC", "PingFang TC", "Microsoft JhengHei"';
export const fontControl: WebControl = { id: 'desc-font', label: '說明文字的字體', target: { selector: '.desc', property: 'font-family' }, input: 'keyword',
  values: [CJK_STACK, `${CJK_STACK}, sans-serif`, `${CJK_STACK}, serif`, 'sans-serif'],
  names: ['只有中文字體，沒有通用字族', '中文黑體，最後是無襯線字族', '中文黑體，最後是襯線字族', '只有通用字族'] };
export const priceSpace: WebControl = { id: 'price-space', label: '價格的換行', target: { selector: '.price', property: 'white-space' }, input: 'keyword',
  values: ['normal', 'nowrap'], names: ['在空白處換行', '不換行'] };
export const urlWrap: WebControl = { id: 'url-wrap', label: '長網址的斷行', target: { selector: '.url', property: 'overflow-wrap' }, input: 'keyword',
  values: ['normal', 'break-word', 'anywhere'], names: ['只在允許斷行的地方', '放不下時才在任何位置', '任何位置都可以斷行'] };

/** Beginner: a font stack that names the Chinese fonts first and ends in the generic family. */
export const fontExercise = (): WebExercise => designExercise({
  id: 'desc-font-stack', title: '說明文字的字體堆疊', statement: '選一個字體堆疊：先列出中文字體，最後以通用字族 sans-serif 收尾。',
  hints: ['裝置上可能一個指定的中文字體都沒有：堆疊最後要有通用字族。', '黑體配無襯線（sans-serif）。'],
  explanation: '先列出常見的中文黑體，最後的 sans-serif 讓瀏覽器在都沒有時仍選一個無襯線字體。',
  fixed: { html: keywordPage },
  design: { mode: 'beginner', controls: [fontControl], initial: { 'desc-font': CJK_STACK } },
  solution: { 'desc-font': `${CJK_STACK}, sans-serif` },
  steps: [
    { check: 'style', selector: '.desc', property: 'font-family', value: 'sans-serif', match: 'includes', label: '字體堆疊最後有通用字族 sans-serif' },
    { check: 'style', selector: '.desc', property: 'font-family', value: 'Noto Sans TC', match: 'includes', label: '字體堆疊先列出中文字體' },
  ],
  mistakes: [
    { state: { 'desc-font': `${CJK_STACK}, serif` }, why: '黑體的後備是襯線字族，字形風格不一致。', fails: '字體堆疊最後有通用字族 sans-serif' },
    { state: { 'desc-font': 'sans-serif' }, why: '只有通用字族：瀏覽器自己挑字體，沒有優先使用指定的中文字體。', fails: '字體堆疊先列出中文字體' },
  ],
});
/** Intermediate: a price kept on one line, and a long URL kept inside its column; the CSS names each control. */
export const breakExercise = (): WebExercise => designExercise({
  id: 'price-and-url', title: '價格與長網址的斷行', statement: '讓價格不要斷成兩行，長網址不要超出欄寬。',
  hints: ['white-space: nowrap 讓一段文字不換行。', '網址沒有空白可以斷行：overflow-wrap 可以讓它在任何位置斷開。'],
  explanation: '價格用 nowrap 保持在一行；網址用 overflow-wrap: anywhere 在欄寬內斷行。',
  fixed: { html: keywordPage },
  design: { mode: 'intermediate', controls: [priceSpace, urlWrap], initial: { 'price-space': 'normal', 'url-wrap': 'normal' } },
  solution: { 'price-space': 'nowrap', 'url-wrap': 'anywhere' },
  steps: [
    { check: 'box', selector: '.price', measure: 'height', value: 30, op: 'max', label: '價格保持在一行' },
    { check: 'box', selector: '.url a', measure: 'right', from: '.col', value: 200, op: 'max', label: '網址不超出欄寬' },
  ],
  mistakes: [
    { state: { 'price-space': 'nowrap' }, why: '網址沒有可以斷行的地方，整段超出欄寬。', fails: '網址不超出欄寬' },
    { state: { 'url-wrap': 'anywhere' }, why: '價格在空白處斷成兩行，NT$ 和金額分開了。', fails: '價格保持在一行' },
  ],
});
/** A panel example with a keyword control: its claim holds for the initial stack. */
export const fontExample = (): WebExample => designExample({
  id: 'desc-fonts', title: '字體堆疊的控制項', description: '換一個字體堆疊，看說明文字的字體怎麼改變。',
  files: { html: keywordPage },
  design: { mode: 'beginner', controls: [fontControl], initial: { 'desc-font': `${CJK_STACK}, sans-serif` } },
  observe: [{ check: 'style', selector: '.desc', property: 'font-family', value: 'sans-serif', match: 'includes', label: '一開始的堆疊以 sans-serif 收尾' }],
});
/** W18b's fixture lesson: a beginner font stack and an intermediate line-breaking exercise. */
export const keywordLesson = (): WebLessonContent => ({ modes: ['beginner', 'intermediate'], examples: [fontExample()], exercises: [fontExercise(), breakExercise()] });

/*
 * W17: forced element states (for UI12). Four buttons of one style, so that a check can compare the states side by
 * side: #rest stays as it is, #hover and #press are forced into :hover and :active, #focus into :focus-visible (the
 * keyboard focus's outline). The three inputs are disabled, read-only and invalid (aria-invalid): attributes, which need
 * no forcing. The page's own styles come first and link style.css after them, so the learner's (or the panel's) rules
 * for the states apply last.
 */
export const statePage = `<!DOCTYPE html>
<html lang="zh-Hant">
<head>
  <title>報名表</title>
  <style>
    body { margin: 0; padding: 16px; font-family: sans-serif; background: #ffffff; color: #1d2b42; }
    .row { display: flex; gap: 12px; margin-bottom: 16px; }
    .btn { padding: 8px 16px; border: 1px solid #1e5bb8; border-radius: 6px; background: #1e5bb8; color: #ffffff; font-size: 16px; }
    .btn:focus-visible { outline: 1px solid #9ec5ff; outline-offset: 2px; }
    .field { display: block; width: 240px; margin: 0 0 12px; padding: 8px; border: 1px solid #6b7280; border-radius: 6px; background: #ffffff; color: #1d2b42; font-size: 16px; }
    .field:focus-visible { outline: 2px solid #1e5bb8; outline-offset: 1px; }
    .field:disabled { border-style: dashed; background: #f1f3f5; color: #6b7280; }
    .field[readonly] { border-color: #c8d0dc; background: #f8fafc; }
    .field[aria-invalid="true"] { border-width: 2px; border-color: #b3261e; }
    .msg { margin: -4px 0 12px; color: #b3261e; font-size: 14px; }
  </style>
  <link rel="stylesheet" href="style.css">
</head>
<body>
  <div class="row">
    <button class="btn" id="rest" type="button">送出</button>
    <button class="btn" id="hover" type="button">送出</button>
    <button class="btn" id="press" type="button">送出</button>
    <button class="btn" id="focus" type="button">送出</button>
  </div>
  <input class="field" id="off" disabled value="停用的欄位">
  <input class="field" id="ro" readonly value="唯讀的欄位">
  <input class="field" id="bad" aria-invalid="true" aria-describedby="bad-msg" value="island@">
  <p class="msg" id="bad-msg">⚠ 電子郵件的格式不正確</p>
</body>
</html>`;
const STATE_CSS = '.btn:hover {\n  background: #174a96;\n}\n.btn:active {\n  background: #0f3570;\n  transform: translateY(1px);\n}\n.btn:focus-visible {\n  outline: 3px solid #174a96;\n}';
/** The states compared side by side, then the keyboard focus's outline (state, then distinct, scale and contrast). */
const stateSteps: WebExercise['steps'] = [
  { do: 'state', selector: '#hover', state: 'hover' },
  { do: 'state', selector: '#press', state: 'active' },
  { check: 'distinct', category: 'B', selectors: ['#rest', '#hover', '#press'], label: '預設、滑過、按下三種狀態看得出差別' },
  { do: 'state', selector: '#focus', state: 'focus-visible' },
  { check: 'scale', category: 'B', selector: '#focus', properties: ['outline-width'], min: 2, label: '鍵盤焦點的外框至少 2px' },
  { check: 'contrast', category: 'A', selector: '#focus', part: 'outline', label: '焦點外框與相鄰的背景至少 3:1' },
  { check: 'distinct', category: 'A', selectors: ['#off', '#ro', '#bad'], nonColor: true, label: '停用、唯讀、錯誤三種欄位不只靠顏色區分' },
];
/** In the editors (a challenge): the button's states, written in style.css. */
export const buttonStatesExercise = (): WebExercise => ({
  id: 'button-states', title: '按鈕的狀態', statement: '在 style.css 寫出按鈕的滑過、按下與鍵盤焦點的樣式：三種狀態看得出差別，焦點外框夠粗、夠清楚。',
  hints: ['滑過與按下可以一個比一個深。', '焦點外框至少 2px，和白色背景至少 3:1。'],
  explanation: '滑過時背景變深，按下時更深並下移 1px；鍵盤焦點用 3px 的深藍外框，和白色背景是 8.54:1。',
  fixed: { html: statePage },
  starter: { css: '.btn:hover {\n  background: #1e5bb8;\n}\n.btn:active {\n  background: #1e5bb8;\n}' },
  solution: { css: STATE_CSS },
  steps: stateSteps,
  mistakes: [
    { files: { css: '.btn:hover {\n  background: #174a96;\n}\n.btn:focus-visible {\n  outline: 3px solid #174a96;\n}' }, why: '按下時和預設一樣：按鈕沒有回應。', fails: '預設、滑過、按下三種狀態看得出差別' },
    { files: { css: '.btn:hover {\n  background: #174a96;\n}\n.btn:active {\n  background: #0f3570;\n}' }, why: '焦點外框還是頁面原本的 1px：鍵盤使用者不容易看到。', fails: '鍵盤焦點的外框至少 2px' },
    { files: { css: '.btn:hover {\n  background: #174a96;\n}\n.btn:active {\n  background: #0f3570;\n}\n.btn:focus-visible {\n  outline: 3px solid #c9dcf7;\n}' }, why: '淺藍色的外框在白色上不到 3:1。', fails: '焦點外框與相鄰的背景至少 3:1' },
  ],
  states: [{ selector: '#rest', label: '送出按鈕' }],
  design: { mode: 'challenge' },
});
/** An example whose preview switches the states of a button and a field; its claims hold with the state forced, and after. */
export const stateExample = (): WebExample => ({
  id: 'state-switcher', title: '強制元素狀態', description: '在預覽上方選「滑過」「鍵盤焦點」「按下」，看按鈕與欄位在每種狀態下的樣子。',
  files: { html: statePage, css: STATE_CSS },
  observe: [
    { do: 'state', selector: '#rest', state: 'hover' },
    { check: 'style', selector: '#rest', property: 'background-color', value: '#174a96', label: '滑過時，按鈕的背景變深' },
    { do: 'state', selector: '#rest', state: 'hover', on: false },
    { check: 'style', selector: '#rest', property: 'background-color', value: '#1e5bb8', label: '離開之後，回到預設的背景' },
    { do: 'state', selector: '#ro', state: 'focus-visible' },
    { check: 'style', selector: '#ro', property: 'outline-width', value: '2px', label: '唯讀欄位有鍵盤焦點時，外框是 2px' },
  ],
  states: [{ selector: '#rest', label: '送出按鈕' }, { selector: '#ro', label: '唯讀欄位' }],
});
const focusWidth: WebControl = { id: 'focus-width', label: '焦點外框的粗細', target: { selector: '.btn:focus-visible', property: 'outline-width' }, input: 'scale', unit: 'px', values: [1, 2, 3, 4] };
const focusColor: WebControl = { id: 'focus-color', label: '焦點外框的顏色', target: { selector: '.btn:focus-visible', property: 'outline-color' }, input: 'color' };
/** W17 with W18: a panel sets the focus outline's width and color, and the check forces the keyboard focus to read them. */
export const focusPanelExercise = (): WebExercise => designExercise({
  id: 'focus-outline', title: '焦點外框的粗細與顏色', statement: '調整控制項：鍵盤焦點的外框至少 2px，而且和白色背景至少 3:1。在預覽上方選「鍵盤焦點」，可以一邊調整一邊看。',
  hints: ['外框至少 2px。', '淺藍色在白色上不夠清楚：選深一點的藍。'],
  explanation: '3px、#174a96 的外框和白色背景是 8.54:1。',
  fixed: { html: statePage },
  design: { mode: 'beginner', controls: [focusWidth, focusColor], initial: { 'focus-width': 1, 'focus-color': '#9ec5ff' } },
  solution: { 'focus-width': 3, 'focus-color': '#174a96' },
  steps: [
    { do: 'state', selector: '#focus', state: 'focus-visible' },
    { check: 'scale', category: 'B', selector: '#focus', properties: ['outline-width'], min: 2, label: '鍵盤焦點的外框至少 2px' },
    { check: 'contrast', category: 'A', selector: '#focus', part: 'outline', label: '焦點外框與相鄰的背景至少 3:1' },
  ],
  mistakes: [
    { state: { 'focus-width': 3 }, why: '外框夠粗了，但淺藍色 #9ec5ff 在白色上只有 1.76:1。', fails: '焦點外框與相鄰的背景至少 3:1' },
    { state: { 'focus-color': '#174a96' }, why: '顏色夠深，但 1px 的外框太細。', fails: '鍵盤焦點的外框至少 2px' },
  ],
  states: [{ selector: '#focus', label: '第四個按鈕' }],
});
/** W17's fixture lesson: the states example, the editors' exercise (a challenge) and the panel's (beginner) exercise. */
export const stateLesson = (): WebLessonContent => ({ modes: ['beginner', 'challenge'], examples: [stateExample()], exercises: [buttonStatesExercise(), focusPanelExercise()] });

/*
 * W18c (IXD-1b; the owner's decision D1): an advanced exercise on the page's markup. The learner edits the sign-up form's
 * HTML fragment: the field gets its visible label (for=) and the error message is tied to it (aria-describedby). The
 * page's styles and its script (which marks an empty field aria-invalid and shows the message) are fixed files.
 */
const SIGNUP_JS = `const form = document.querySelector('#signup');
form.addEventListener('submit', event => {
  event.preventDefault();
  const email = document.querySelector('#email');
  const empty = email.value.trim() === '';
  email.setAttribute('aria-invalid', String(empty));
  document.querySelector('#email-error').hidden = !empty;
});`;
const signup = (label: string, input: string) => `<form id="signup" novalidate>
  ${label}
  ${input}
  <p id="email-error" class="error" hidden>請輸入電子郵件，例如 reader@example.com。</p>
  <button type="submit">建立帳號</button>
</form>`;
export const htmlFragmentExercise = (): WebExercise => ({
  id: 'signup-markup', title: '註冊表單的標記', statement: '替電子郵件欄位加上看得見的標籤，並讓錯誤訊息和欄位關聯起來。',
  hints: ['`<label for="…">` 的 `for` 寫欄位的 `id`。', '`aria-describedby` 寫錯誤訊息那一段的 `id`。'], explanation: '標籤給欄位名稱，`aria-describedby` 讓輔助科技在欄位上讀到錯誤訊息。',
  fixed: { css: '.error {\n  color: #b3261e;\n}', js: SIGNUP_JS },
  starter: { html: signup('<p>電子郵件</p>', '<input id="email" type="email">') },
  solution: { html: signup('<label for="email">電子郵件</label>', '<input id="email" type="email" aria-describedby="email-error">') },
  steps: [
    { check: 'label', selector: '#email', text: '電子郵件', label: '欄位的標籤是「電子郵件」（本站簡化的規則）' },
    { check: 'attr', selector: '#email', name: 'aria-describedby', value: 'email-error', label: '欄位以 aria-describedby 指向錯誤訊息' },
    { do: 'submit', selector: '#signup' },
    { check: 'attr', selector: '#email', name: 'aria-invalid', value: 'true', label: '送出空白之後，欄位標成 aria-invalid="true"' },
  ],
  mistakes: [
    { files: { html: signup('<label>電子郵件</label>', '<input id="email" type="email" aria-describedby="email-error">') }, why: '`<label>` 沒有 `for`，也沒有包住欄位：它和欄位沒有關聯。', fails: '欄位的標籤是「電子郵件」（本站簡化的規則）' },
    { files: { html: signup('<label for="email">電子郵件</label>', '<input id="email" type="email" aria-describedby="error">') }, why: '`aria-describedby` 要寫錯誤訊息的 `id`（`email-error`）。', fails: '欄位以 aria-describedby 指向錯誤訊息' },
  ],
  design: { mode: 'advanced', edit: 'html' },
});
/** W18c's fixture lesson: a beginner panel exercise and an advanced exercise on the page's markup. */
export const htmlFragmentLesson = (): WebLessonContent => ({ modes: ['beginner', 'advanced'], examples: [hierarchyExample()], exercises: [hierarchyExercise(), htmlFragmentExercise()] });

/** The four fixture lessons' web-code content, by mode. */
export const designLessons = (): Record<WebDesignMode, WebLessonContent> => ({
  beginner: { modes: ['beginner'], examples: [hierarchyExample()], exercises: [hierarchyExercise()] },
  intermediate: { modes: ['intermediate'], examples: [spacingExample()], exercises: [spacingExercise()] },
  advanced: { modes: ['advanced'], examples: [tokenExample()], exercises: [tokenExercise()] },
  challenge: { modes: ['challenge'], examples: [], exercises: [challengeExercise()] },
});

/*
 * W18d (DSY-0, 2026-12-09): token references and tokens scoped to a selector. A shop card whose own styles declare a
 * base palette and the light theme's semantic tokens; its components use the semantic tokens. One page button changes
 * a base token (the brand's blue, as an inline style on <html>, which wins over every :root rule), another switches
 * <html data-theme> to dark. The panel points the action token at a base token, the buy button at a token, and the dark
 * theme's surface and text at base tokens. A reference follows a change of the token it names; a hard-coded value does not.
 */
const aliasPage = `<!DOCTYPE html>
<html lang="zh-Hant" data-theme="light">
<head>
  <title>島嶼帆布袋</title>
  <style>
    :root { --blue-300: #9dbff0; --blue-700: #1e5bb8; --red-700: #b3261e; --gray-50: #ffffff; --gray-800: #2b3442; --gray-900: #1d2b42;
      --color-surface: var(--gray-50); --color-text: var(--gray-900); }
    body { margin: 0; font-family: sans-serif; }
    .card { width: 320px; margin: 16px; padding: 16px; background-color: var(--color-surface); color: var(--color-text); }
    .title { margin: 0; font-size: 16px; line-height: 24px; }
    .buy { display: block; margin: 16px 0 0; padding: 8px 16px; border: 0; background-color: var(--blue-300); color: #ffffff; font-size: 16px; }
  </style>
  <link rel="stylesheet" href="style.css">
</head>
<body>
  <article class="card">
    <h2 class="title">島嶼帆布袋</h2>
    <button class="buy" type="button">加入購物車</button>
  </article>
  <button id="rebrand" type="button">換品牌藍</button>
  <button id="theme" type="button">深色主題</button>
  <script>
    document.getElementById('rebrand').addEventListener('click', () => document.documentElement.style.setProperty('--blue-700', '#0b3d7a'));
    document.getElementById('theme').addEventListener('click', () => { document.documentElement.dataset.theme = 'dark'; });
  </script>
</body>
</html>`;
export const actionToken: WebControl = { id: 'action', label: '主要動作色（--color-action）', target: { variable: '--color-action' }, input: 'token',
  values: ['--blue-300', '--blue-700', '--red-700'], names: ['品牌淺藍', '品牌藍', '危險紅'] };
export const buyToken: WebControl = { id: 'buy-bg', label: '購物車按鈕的背景', target: { selector: '.buy', property: 'background-color' }, input: 'token',
  values: ['--blue-300', '--color-action'], names: ['直接用品牌淺藍', '主要動作色'] };
export const darkSurface: WebControl = { id: 'dark-surface', label: '深色主題的表面（--color-surface）', target: { selector: '[data-theme="dark"]', property: '--color-surface' },
  input: 'token', values: ['--gray-50', '--gray-800'] };
export const darkText: WebControl = { id: 'dark-text', label: '深色主題的文字（--color-text）', target: { selector: '[data-theme="dark"]', property: '--color-text' },
  input: 'token', values: ['--gray-900', '--gray-50'] };
const aliasControls = [actionToken, buyToken, darkSurface, darkText];
const aliasInitial = { action: '--blue-300', 'buy-bg': '--blue-300', 'dark-surface': '--gray-50', 'dark-text': '--gray-900' };
export const ALIAS_FOLLOWS = '換品牌藍之後，按鈕跟著變';
/** Intermediate: an alias, a component that follows it, and the dark theme's overrides. */
export const aliasExercise = (): WebExercise => designExercise({
  id: 'buy-alias', title: '主要動作色與深色主題', statement: '讓主要動作色指向品牌藍、購物車按鈕跟著主要動作色，並在深色主題把表面與文字對調。',
  hints: ['按鈕直接用基礎 token 時，換品牌色不會影響「主要動作色」。', '深色主題只覆寫語意 token，元件不用改。'],
  explanation: '`--color-action: var(--blue-700)`，按鈕的背景是 `var(--color-action)`；深色主題的表面指向 `--gray-800`、文字指向 `--gray-50`。',
  fixed: { html: aliasPage },
  design: { mode: 'intermediate', controls: aliasControls, initial: aliasInitial },
  solution: { action: '--blue-700', 'buy-bg': '--color-action', 'dark-surface': '--gray-800', 'dark-text': '--gray-50' },
  steps: [
    { check: 'contrast', category: 'A', selector: '.buy', label: '按鈕文字達到 AA' },
    { do: 'click', selector: '#rebrand' },
    { check: 'style', selector: '.buy', property: 'background-color', value: '#0b3d7a', label: ALIAS_FOLLOWS },
    { do: 'click', selector: '#theme' },
    { check: 'style', selector: '.card', property: 'background-color', value: '#2b3442', label: '深色主題的表面是 --gray-800' },
    { check: 'contrast', category: 'A', selector: '.title', label: '深色主題的書名達到 AA' },
  ],
  mistakes: [
    { state: { action: '--blue-700', 'dark-surface': '--gray-800', 'dark-text': '--gray-50' }, why: '按鈕直接用品牌淺藍，白字不夠清楚，也不跟著主要動作色。', fails: '按鈕文字達到 AA' },
    { state: { action: '--red-700', 'buy-bg': '--color-action', 'dark-surface': '--gray-800', 'dark-text': '--gray-50' }, why: '主要動作色指向危險紅：換品牌藍時按鈕不會跟著變。', fails: ALIAS_FOLLOWS },
    { state: { action: '--blue-700', 'buy-bg': '--color-action', 'dark-text': '--gray-50' }, why: '深色主題的表面還是白色。', fails: '深色主題的表面是 --gray-800' },
  ],
});
/** A panel example with a token reference: the button follows the token it names. */
export const aliasExample = (): WebExample => designExample({
  id: 'buy-follows', title: '主要動作色', description: '選主要動作色指向哪一個基礎 token，按鈕跟著變。',
  files: { html: aliasPage },
  design: { mode: 'intermediate', controls: [actionToken, buyToken], initial: { action: '--blue-700', 'buy-bg': '--color-action' } },
  observe: [{ check: 'style', selector: '.buy', property: 'background-color', value: '#1e5bb8', label: '按鈕的背景是品牌藍' }],
});
/** W18d's fixture lesson. */
export const aliasLesson = (): WebLessonContent => ({ modes: ['intermediate'], examples: [aliasExample()], exercises: [aliasExercise()] });
