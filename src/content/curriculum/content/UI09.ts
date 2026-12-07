import type { LessonContent } from '../schema';
import { designExample, designExercise } from '@/lib/webcode/controls';
import type { WebControl } from '@/lib/webcode/lesson';

/*
 * UI09 color systems and semantic colors (UI-3). An intermediate lesson of the ui-design island taught with the design
 * control panel (W18): three beginner exercises (the learner moves controls; the generated CSS is shown) and one
 * intermediate exercise (the generated CSS names each control in a comment above its declaration, and reading which
 * scale token each control sets is part of the task). The running example is 島嶼書店: its brand-blue and neutral scales,
 * semantic (state) tokens for messages, a warning in yellow, and an order-progress stepper. Contrast checks are standards
 * (A, W15 contrast: WCAG 1.4.3 AA for text, 1.4.11 AA for non-text parts); "more than colour" is a standard (A, W16
 * distinct with nonColor, WCAG 1.4.1); the scale order, the hue ranges and the neutral saturation cap are this lesson's
 * rules (B); surface order and emphasis are guidance (C). No control writes a token reference (var(--x)), so "components
 * follow the semantic token" is an example that observes two versions, not a variant exercise. Colors are illustrative.
 */

/** A page of the bookshop: its own styles first, then style.css (the panel's CSS applies last). */
const page = (title: string, style: string, body: string) => `<!DOCTYPE html>
<html lang="zh-Hant">
<head>
  <title>${title}｜島嶼書店</title>
  <style>
${style}
  </style>
  <link rel="stylesheet" href="style.css">
</head>
<body>
${body}
</body>
</html>`;

const BASE = '    body { margin: 0; padding: 16px; font-family: sans-serif; color: #23282f; background: #ffffff; }';
const BOOK = '潮間帶觀察手記';

// ---- examples -----------------------------------------------------------------------------------------------------
/** The two scales of the spec (brand blue and neutral grey, five steps each) and a book card built from them. */
const palettePage = page('品牌色票', `${BASE}
    :root { --blue-100: #e3edfc; --blue-300: #9dbff0; --blue-500: #4580d9; --blue-700: #1e5bb8; --blue-900: #0f2c57;
      --gray-100: #f4f5f6; --gray-300: #d4d8dd; --gray-500: #848e9c; --gray-700: #5b6472; --gray-900: #23282f; }
    .caption { margin: 0 0 8px; font-size: 14px; line-height: 20px; color: var(--gray-700); }
    .row { display: flex; gap: 8px; margin: 0 0 16px; padding: 0; list-style: none; }
    .row li { width: 56px; font-size: 14px; line-height: 20px; text-align: center; }
    .swatch { height: 40px; margin: 0 0 4px; border-radius: 4px; }
    .b100 { background-color: var(--blue-100); }
    .b300 { background-color: var(--blue-300); }
    .b500 { background-color: var(--blue-500); }
    .b700 { background-color: var(--blue-700); }
    .b900 { background-color: var(--blue-900); }
    .n100 { background-color: var(--gray-100); }
    .n300 { background-color: var(--gray-300); }
    .n500 { background-color: var(--gray-500); }
    .n700 { background-color: var(--gray-700); }
    .n900 { background-color: var(--gray-900); }
    .card { max-width: 320px; padding: 16px; background: #ffffff; border: 1px solid var(--gray-300); border-radius: 8px; }
    .title { margin: 0 0 4px; font-size: 20px; line-height: 28px; color: var(--gray-900); }
    .author { margin: 0 0 8px; font-size: 14px; line-height: 20px; color: var(--gray-700); }
    .stock { display: inline-block; margin: 0 0 12px; padding: 2px 8px; font-size: 14px; line-height: 20px; color: #1b5e20; background-color: #e8f5e9; }
    .buy { padding: 10px 16px; border: 0; border-radius: 6px; font: inherit; font-size: 16px; color: #ffffff; background-color: var(--blue-700); }
    .more { margin-left: 12px; font-size: 16px; color: var(--blue-700); }`, `  <p class="caption">品牌藍（主色）</p>
  <ul class="row brand">
    <li><div class="swatch b100"></div>100</li>
    <li><div class="swatch b300"></div>300</li>
    <li><div class="swatch b500"></div>500</li>
    <li><div class="swatch b700"></div>700</li>
    <li><div class="swatch b900"></div>900</li>
  </ul>
  <p class="caption">中性灰（中性色）</p>
  <ul class="row neutral">
    <li><div class="swatch n100"></div>100</li>
    <li><div class="swatch n300"></div>300</li>
    <li><div class="swatch n500"></div>500</li>
    <li><div class="swatch n700"></div>700</li>
    <li><div class="swatch n900"></div>900</li>
  </ul>
  <article class="card">
    <h2 class="title">${BOOK}</h2>
    <p class="author">島嶼自然寫作社 著</p>
    <p class="stock">✓ 有現貨</p>
    <div>
      <button class="buy" type="button">加入購物車</button>
      <a class="more" href="#detail">看書的介紹</a>
    </div>
  </article>`);
const palette = designExample({
  id: 'ui09-palette', title: '島嶼書店的品牌藍與中性灰',
  description: '島嶼書店的兩排色階：品牌藍與中性灰，各五格；下面的書卡只用這兩排顏色組成，按鈕與連結用的是 --blue-700。拉動「品牌藍 700」，把它換成比 500 還淺的藍，看看按鈕的白字與色階的順序會怎樣。',
  files: { html: palettePage },
  design: { mode: 'beginner', controls: [{ id: 'blue-700', label: '品牌藍 700（--blue-700）', target: { variable: '--blue-700' }, input: 'color' }], initial: { 'blue-700': '#1e5bb8' } },
  observe: [
    { check: 'rank', category: 'B', selectors: ['.b100', '.b300', '.b500', '.b700', '.b900'], by: 'luminance', part: 'background', label: '品牌藍由 100 到 900 一格比一格深（本課的色階規範）' },
    { check: 'color', category: 'B', selector: '.brand .swatch', property: 'background-color', hue: [208, 224], every: true, label: '品牌藍五格的色相都在 208°–224° 之間（本課的色階規範）' },
    { check: 'color', category: 'B', selector: '.neutral .swatch', property: 'background-color', saturation: [0, 15], every: true, label: '中性灰五格的 HSL 彩度都在 15% 以下（本課的中性色規範）' },
    { check: 'contrast', category: 'A', selector: '.buy', label: '按鈕的白字在 --blue-700 上達到 AA（WCAG 1.4.3，一般文字 4.5:1）' },
  ],
});

/** Before and after a rebrand: a message that uses the semantic token follows it; one with the hex code written in does not. */
const layersPage = page('錯誤訊息的改版', `${BASE}
    :root { --red-600: #d32f2f; --red-800: #9b1c1c; --color-error: var(--red-600); --color-error-bg: #fdecea; }
    .after { --color-error: var(--red-800); }
    .cols { display: flex; flex-wrap: wrap; gap: 16px; }
    .col { width: 260px; }
    .caption { margin: 0 0 8px; font-size: 14px; line-height: 20px; font-weight: 700; }
    .msg { margin: 0 0 4px; padding: 8px 12px; font-size: 16px; line-height: 24px; background-color: var(--color-error-bg); }
    .uses-token { color: var(--color-error); border-left: 4px solid var(--color-error); }
    .hard-coded { color: #d32f2f; border-left: 4px solid #d32f2f; }
    .note { margin: 0 0 12px; font-size: 14px; line-height: 20px; color: #5b6472; }`, `  <div class="cols">
    <section class="col before">
      <p class="caption">改版前：--color-error 指向 --red-600</p>
      <p class="msg uses-token">錯誤：手機號碼少了 1 位數。</p>
      <p class="note">元件寫 var(--color-error)</p>
      <p class="msg hard-coded">錯誤：手機號碼少了 1 位數。</p>
      <p class="note">元件直接寫 #d32f2f</p>
    </section>
    <section class="col after">
      <p class="caption">改版後：--color-error 改指向 --red-800</p>
      <p class="msg uses-token">錯誤：手機號碼少了 1 位數。</p>
      <p class="note">元件寫 var(--color-error)</p>
      <p class="msg hard-coded">錯誤：手機號碼少了 1 位數。</p>
      <p class="note">元件直接寫 #d32f2f</p>
    </section>
  </div>`);
const layers = designExample({
  id: 'ui09-layers', title: '改版前與改版後：跟著語意 token 走的錯誤紅',
  description: '同一則錯誤訊息的兩種寫法，放在改版前與改版後兩欄：上面一則用語意 token var(--color-error)，下面一則把色碼直接寫在元件裡。改版時團隊只改了一行，讓 --color-error 改指向 --red-800。拉動「改版後的錯誤紅」，看哪些訊息跟著變。',
  files: { html: layersPage },
  design: { mode: 'beginner', controls: [{ id: 'red-800', label: '改版後的錯誤紅（--red-800）', target: { variable: '--red-800' }, input: 'color' }], initial: { 'red-800': '#9b1c1c' } },
  observe: [
    { check: 'style', selector: '.before .uses-token', property: 'color', value: '#d32f2f', label: '改版前：用語意 token 的訊息是 --red-600 的 #d32f2f' },
    { check: 'style', selector: '.after .uses-token', property: 'color', value: '#9b1c1c', label: '改版後：用語意 token 的訊息跟著變成 --red-800 的 #9b1c1c' },
    { check: 'style', selector: '.after .hard-coded', property: 'color', value: '#d32f2f', label: '改版後：直接寫色碼的訊息還停在 #d32f2f' },
    { check: 'contrast', category: 'A', selector: '.after .uses-token', label: '改版後，用語意 token 的訊息在淺紅底上達到 AA（WCAG 1.4.3，一般文字 4.5:1）' },
  ],
});

/** Yellow and blue with the same HSL lightness, and a warning line written both ways. */
const yellowPage = page('黃色的警告', `${BASE}
    .tiles { display: flex; gap: 16px; margin: 0 0 16px; }
    .tile { width: 150px; font-size: 14px; line-height: 20px; }
    .sw { height: 64px; margin: 0 0 4px; border: 1px solid #d4d8dd; }
    .sw-yellow { background-color: hsl(50 100% calc(var(--yellow-l) * 1%)); }
    .sw-blue { background-color: hsl(220 100% 50%); }
    .line { max-width: 360px; margin: 0 0 8px; padding: 8px 12px; font-size: 16px; line-height: 24px; }
    .bad { color: hsl(50 100% calc(var(--yellow-l) * 1%)); background-color: #ffffff; border: 1px solid #d4d8dd; }
    .good { color: #6b4e00; background-color: #fff4cc; }`, `  <div class="tiles">
    <div class="tile"><div class="sw sw-yellow"></div>黃：色相 50°、彩度 100%、明度可調</div>
    <div class="tile"><div class="sw sw-blue"></div>藍：色相 220°、彩度 100%、明度 50%</div>
  </div>
  <p class="line bad">注意：這本書只剩 1 本（黃字配白底）</p>
  <p class="line good">注意：這本書只剩 1 本（深褐字配淺黃底）</p>`);
const yellow = designExample({
  id: 'ui09-yellow', title: '明度一樣，亮度不一樣：黃色的難題',
  description: '左邊的黃色與右邊的藍色，HSL 的彩度與明度都一樣是 100% 與 50%，只有色相不同。下面兩行警告，一行是黃字配白底，一行是深褐字配淺黃底。拉動「黃色的明度」，找出黃字在白底上要暗到哪裡才讀得清楚，以及那時它還像不像黃色。',
  files: { html: yellowPage },
  design: { mode: 'beginner', controls: [{ id: 'yellow-l', label: '黃色的明度（HSL 的 L，%）', target: { variable: '--yellow-l' }, input: 'number', min: 20, max: 60, step: 1 }], initial: { 'yellow-l': 50 } },
  observe: [
    { check: 'color', category: 'B', selector: '.sw', property: 'background-color', lightness: [49, 51], every: true, label: '兩塊色票的 HSL 明度都是 50%' },
    { check: 'rank', category: 'C', selectors: ['.sw-yellow', '.sw-blue'], by: 'luminance', part: 'background', label: '明度相同，黃色的相對亮度（約 0.68）卻遠高於藍色（約 0.14）' },
    { check: 'contrast', category: 'A', selector: '.good', label: '深褐字配淺黃底達到 AA（WCAG 1.4.3，一般文字 4.5:1）' },
    { check: 'rank', category: 'C', selectors: ['.good', '.bad'], by: 'contrast', label: '深褐字配淺黃底的對比，比黃字配白底高得多' },
  ],
});

/** Four state messages, each with its own text and tinted background, and an icon and a state word. */
const statesPage = page('四種訊息', `${BASE}
    :root { --color-success: #1b5e20; --color-success-bg: #e8f5e9; --color-warning: #6b4e00; --color-warning-bg: #fff4cc;
      --color-error: #b71c1c; --color-error-bg: #fdecea; --color-info: #1e5bb8; --color-info-bg: #e3edfc; }
    .list { max-width: 440px; }
    .msg { margin: 0 0 12px; padding: 12px 16px; border-left: 4px solid currentColor; font-size: 16px; line-height: 24px; }
    .badge { margin-right: 8px; font-weight: 700; }
    .msg-success { color: var(--color-success); background-color: var(--color-success-bg); }
    .msg-warning { color: var(--color-warning); background-color: var(--color-warning-bg); }
    .msg-error { color: var(--color-error); background-color: var(--color-error-bg); }
    .msg-info { color: var(--color-info); background-color: var(--color-info-bg); }`, `  <div class="list">
    <p class="msg msg-success"><span class="badge">✓ 成功</span>訂單已送出，確認信會寄到你的信箱。</p>
    <p class="msg msg-warning"><span class="badge">! 注意</span>這本書只剩 1 本，結帳前可能被買走。</p>
    <p class="msg msg-error"><span class="badge">✕ 錯誤</span>手機號碼少了 1 位數。</p>
    <p class="msg msg-info"><span class="badge">i 資訊</span>週末的訂單會在週一出貨。</p>
  </div>`);
const states = designExample({
  id: 'ui09-states', title: '四種訊息：顏色、圖示與狀態詞',
  description: '成功、警告、錯誤、資訊四種訊息，各有自己的文字色與淺色底，也各有一個圖示與狀態詞。想像把畫面轉成灰階：哪些線索還在？拉動「警告的底色」換一個黃色，看深褐色的字是否仍然讀得清楚。',
  files: { html: statesPage },
  design: { mode: 'beginner', controls: [{ id: 'warning-bg', label: '警告的底色（--color-warning-bg）', target: { variable: '--color-warning-bg' }, input: 'color' }], initial: { 'warning-bg': '#fff4cc' } },
  observe: [
    { check: 'contrast', category: 'A', selector: '.msg', every: true, label: '四則訊息的文字在自己的淺色底上都達到 AA（WCAG 1.4.3，一般文字 4.5:1）' },
    { check: 'distinct', category: 'A', selectors: ['.msg-success .badge', '.msg-warning .badge', '.msg-error .badge', '.msg-info .badge'], nonColor: true, label: '四種訊息的圖示與狀態詞各不相同：不看顏色也分得出（WCAG 1.4.1）' },
    { check: 'same', category: 'B', selector: '.msg', properties: ['padding-top', 'padding-left', 'border-left-width', 'font-size'], label: '四則訊息的內距、色條與字級相同：同一個元件，只換語意 token' },
  ],
});

// ---- exercises ----------------------------------------------------------------------------------------------------
const neutralsPage = page('結帳', `    body { margin: 0; padding: 24px 16px; font-family: sans-serif; color: #23282f; background: var(--gray-100); }
    .card { box-sizing: border-box; max-width: 360px; padding: 16px; background: #ffffff; border-radius: 8px; }
    .heading { margin: 0 0 16px; font-size: 20px; line-height: 28px; }
    .field { margin: 0 0 16px; }
    .field label { display: block; margin: 0 0 4px; font-size: 16px; line-height: 24px; }
    .field input { box-sizing: border-box; display: block; width: 100%; height: 40px; padding: 0 8px; border: 1px solid var(--gray-500); border-radius: 4px; background: #ffffff; font: inherit; }
    .hint { margin: 4px 0 0; font-size: 14px; line-height: 20px; color: var(--gray-700); }`, `  <form class="card">
    <h1 class="heading">收件資料</h1>
    <div class="field">
      <label for="name">收件人</label>
      <input id="name" type="text">
      <p class="hint">請填寫證件上的姓名，取貨時會核對。</p>
    </div>
    <div class="field">
      <label for="phone">手機號碼</label>
      <input id="phone" type="tel">
      <p class="hint">10 位數字，出貨時會傳簡訊通知。</p>
    </div>
  </form>`);
const neutralControls: WebControl[] = [
  { id: 'page-bg', label: '頁面的底色（--gray-100）', target: { variable: '--gray-100' }, input: 'color' },
  { id: 'input-border', label: '輸入框的邊框（--gray-500）', target: { variable: '--gray-500' }, input: 'color' },
  { id: 'hint-color', label: '欄位說明的文字（--gray-700）', target: { variable: '--gray-700' }, input: 'color' },
];
const exNeutrals = designExercise({
  id: 'ui09-x-neutrals', title: '結帳表單的中性色',
  statement: '島嶼書店的結帳表單只用了白色與很淺的灰：頁面和卡片一樣白，輸入框的邊框淡到幾乎看不見，欄位說明也讀不清楚。用三個控制項替中性色階的三格挑顏色：頁面的底色（--gray-100）要比白色卡片暗一點，讓卡片浮出來；輸入框的邊框（--gray-500）要看得出來；欄位說明（--gray-700）要讀得到。三格都要是中性灰，不能帶明顯的色彩。不需要寫 CSS。',
  hints: [
    '頁面的底色只要比白色暗一點點，例如 #f4f5f6：卡片和頁面分得出前後就夠了，太深反而會搶走表單的注意。',
    '輸入框的邊框是非文字的元素，和白色卡片至少要 3:1（WCAG 1.4.11），例如 #848e9c；說明文字是 14px 的一般文字，要 4.5:1（WCAG 1.4.3），例如 #5b6472。',
    '中性灰可以帶一點品牌藍的色相，但 HSL 彩度要在 15% 以下：#2f5fa8 讀得清楚，卻是藍色，不是灰。',
  ],
  explanation: '參考解答：頁面的底色 #f4f5f6、輸入框的邊框 #848e9c（和白色卡片 3.31:1）、欄位說明 #5b6472（5.98:1）。三格來自同一排中性色階，各有各的工作：最淺的 100 鋪大面積的底色，中間的 500 畫出元件的邊界，較深的 700 放次要的文字。邊框與說明的門檻不同，因為它們是不同的東西：邊框是辨認輸入框需要的非文字資訊，適用 1.4.11（AA）的 3:1；說明是一般文字，適用 1.4.3（AA）的 4.5:1。所以 #848e9c 當邊框夠，當說明文字就不夠。兩個對比門檻是標準（A）；中性色的彩度上限 15% 是本課規範（B），別的團隊可以讓灰色帶更多品牌色；卡片比頁面亮是常見的設計指引（C），也有把灰色卡片放在白色頁面上的設計。其他顏色也會通過，例如邊框 #7a8494、說明 #4a5361。',
  fixed: { html: neutralsPage },
  design: { mode: 'beginner', controls: neutralControls, initial: { 'page-bg': '#ffffff', 'input-border': '#dde3ea', 'hint-color': '#a3acb9' } },
  solution: { 'page-bg': '#f4f5f6', 'input-border': '#848e9c', 'hint-color': '#5b6472' },
  steps: [
    { check: 'rank', category: 'C', selectors: ['.card', 'body'], by: 'luminance', part: 'background', label: '白色卡片比頁面的底色亮：表面分得出前後' },
    { check: 'contrast', category: 'A', selector: '.field input', part: 'border', every: true, label: '輸入框的邊框和白色卡片至少 3:1（WCAG 1.4.11 非文字對比，AA）' },
    { check: 'contrast', category: 'A', selector: '.hint', every: true, label: '欄位說明達到 AA（WCAG 1.4.3，一般文字 4.5:1）' },
    { check: 'color', category: 'B', selector: '.hint', saturation: [0, 15], every: true, label: '欄位說明用中性灰：HSL 彩度在 15% 以下（本課的中性色規範）' },
  ],
  mistakes: [
    { state: { 'input-border': '#848e9c', 'hint-color': '#5b6472' }, why: '邊框和說明都對了，頁面卻還是白色：卡片和頁面一樣白，表單的範圍只能靠邊框猜。底色只要暗一點點，卡片就會浮出來。', fails: '白色卡片比頁面的底色亮：表面分得出前後' },
    { state: { 'page-bg': '#f4f5f6', 'hint-color': '#5b6472' }, why: '邊框還是 #dde3ea，和白色只有 1.29:1：視力較弱的人找不到輸入框在哪裡。邊框是辨認元件需要的圖形，至少要 3:1。', fails: '輸入框的邊框和白色卡片至少 3:1（WCAG 1.4.11 非文字對比，AA）' },
    { state: { 'page-bg': '#f4f5f6', 'input-border': '#848e9c', 'hint-color': '#848e9c' }, why: '說明和邊框用了同一格灰 #848e9c：當邊框的 3.31:1 夠，當 14px 的文字就不夠，一般文字要 4.5:1。說明要用更深一格的灰。', fails: '欄位說明達到 AA（WCAG 1.4.3，一般文字 4.5:1）' },
    { state: { 'page-bg': '#f4f5f6', 'input-border': '#848e9c', 'hint-color': '#2f5fa8' }, why: '#2f5fa8 讀得清楚（6.31:1），但 HSL 彩度 56%，是藍色而不是灰：說明看起來會像連結，和品牌藍搶角色。', fails: '欄位說明用中性灰：HSL 彩度在 15% 以下（本課的中性色規範）' },
  ],
});

const messagesPage = page('註冊結果', `${BASE}
    :root { --color-success-bg: #e8f5e9; --color-error-bg: #fdecea; }
    .list { max-width: 400px; }
    .heading { margin: 0 0 16px; font-size: 20px; line-height: 28px; }
    .msg { margin: 0 0 12px; padding: 12px 16px; border-left: 4px solid currentColor; font-size: 16px; line-height: 24px; }
    .msg-success { color: var(--color-success-text); background-color: var(--color-success-bg); }
    .msg-warning { color: var(--color-warning-text); background-color: var(--color-warning-bg); }
    .msg-error { color: var(--color-error-text); background-color: var(--color-error-bg); }`, `  <main class="list">
    <h1 class="heading">註冊結果</h1>
    <p class="msg msg-success">成功：帳號已建立，歡迎加入島嶼書店。</p>
    <p class="msg msg-warning">注意：密碼只有 8 個字元，建議再加長。</p>
    <p class="msg msg-error">錯誤：這個電子郵件已經註冊過。</p>
  </main>`);
const messageControls: WebControl[] = [
  { id: 'success-text', label: '成功訊息的文字（--color-success-text）', target: { variable: '--color-success-text' }, input: 'color' },
  { id: 'warning-text', label: '警告訊息的文字（--color-warning-text）', target: { variable: '--color-warning-text' }, input: 'color' },
  { id: 'warning-bg', label: '警告訊息的底色（--color-warning-bg）', target: { variable: '--color-warning-bg' }, input: 'color' },
  { id: 'error-text', label: '錯誤訊息的文字（--color-error-text）', target: { variable: '--color-error-text' }, input: 'color' },
];
const exMessages = designExercise({
  id: 'ui09-x-messages', title: '註冊結果的三種訊息',
  statement: '註冊頁會顯示成功、警告、錯誤三種訊息，每一種都用自己的語意 token 上色。現在綠字和紅字在淺色底上都太淡，警告更是白底上的黃字。用四個控制項調整語意 token 的值：三則訊息的文字都要在自己的底色上達到 AA，而且仍然看得出成功是綠色、錯誤是紅色、警告是淺黃色的底。成功與錯誤的淺色底已經在頁面裡定好了。不需要寫 CSS。',
  hints: [
    '在淺色底上，要讓文字達到 4.5:1，就把同一個色相的文字調深，例如成功用深綠 #1b5e20、錯誤用深紅 #b71c1c：色相不變，只降低明度。',
    '警告反過來處理：把黃色移到底色，例如 #fff4cc，文字改用深褐色 #6b4e00。黃色當文字，在白底或淺黃底上都讀不清楚。',
    '每一則訊息前面已經寫了「成功：」「注意：」「錯誤：」，顏色不是唯一的線索；這一題要顧的是顏色本身的對比與語意。',
  ],
  explanation: '參考解答：成功的文字 #1b5e20（在 #e8f5e9 上 6.99:1）、警告的文字 #6b4e00 配底色 #fff4cc（7.02:1）、錯誤的文字 #b71c1c（在 #fdecea 上 5.74:1）。綠與紅只是調深，色相不變，所以一眼仍認得出成功與錯誤；黃色則從文字移到底色，因為黃色的亮度很高，只有深色的字放在它上面才讀得清楚。三則訊息都是 16px 的一般文字，適用 WCAG 1.4.3（AA）的 4.5:1，這是標準（A）；成功是綠、錯誤是紅、警告是淺黃的色相範圍是本課的語意色規範（B），別的品牌可以訂不同的範圍，但同一個產品裡要一致。在完整的規格裡，--color-success-text 會指向一格色票，例如 var(--green-800)；這一題的控制項只能填色碼，所以直接設定語意 token 的值。',
  fixed: { html: messagesPage },
  design: { mode: 'beginner', controls: messageControls, initial: { 'success-text': '#43a047', 'warning-text': '#f2b705', 'warning-bg': '#ffffff', 'error-text': '#e53935' } },
  solution: { 'success-text': '#1b5e20', 'warning-text': '#6b4e00', 'warning-bg': '#fff4cc', 'error-text': '#b71c1c' },
  steps: [
    { check: 'contrast', category: 'A', selector: '.msg', every: true, label: '三則訊息的文字在自己的底色上都達到 AA（WCAG 1.4.3，一般文字 4.5:1）' },
    { check: 'color', category: 'B', selector: '.msg-warning', property: 'background-color', hue: [40, 56], lightness: [85, 97], label: '警告的底色是淺黃色（本課的語意色規範）' },
    { check: 'color', category: 'B', selector: '.msg-error', hue: [350, 10], saturation: [40, 100], label: '錯誤的文字仍是紅色（本課的語意色規範）' },
    { check: 'color', category: 'B', selector: '.msg-success', hue: [100, 150], saturation: [40, 100], label: '成功的文字仍是綠色（本課的語意色規範）' },
  ],
  mistakes: [
    { state: { 'success-text': '#1b5e20', 'warning-text': '#6b4e00', 'error-text': '#b71c1c' }, why: '三則訊息都讀得清楚了，但警告是白底上的深褐字：少了淺黃的底，警告和一般的段落看起來差不多，只剩「注意：」三個字撐著。', fails: '警告的底色是淺黃色（本課的語意色規範）' },
    { state: { 'success-text': '#1b5e20', 'warning-bg': '#fff4cc', 'error-text': '#b71c1c' }, why: '底色換成淺黃，文字卻還是黃色 #f2b705：黃字配淺黃底只有 1.65:1，比白底上的 1.81:1 還低。黃色要當底，文字用深色。', fails: '三則訊息的文字在自己的底色上都達到 AA（WCAG 1.4.3，一般文字 4.5:1）' },
    { state: { 'success-text': '#1b5e20', 'warning-text': '#6b4e00', 'warning-bg': '#fff4cc', 'error-text': '#333333' }, why: '錯誤訊息改成深灰 #333333，對比 11.04:1 很高，但已經沒有色相：錯誤看起來像一般的說明文字，失去了紅色這個熟悉的提醒。調深紅色就好，不必拿掉它。', fails: '錯誤的文字仍是紅色（本課的語意色規範）' },
  ],
});

const progressPage = page('訂單進度', `${BASE}
    .steps { display: flex; gap: 40px; max-width: 420px; margin: 0; padding: 16px; list-style: none; background: #ffffff; border: 1px solid #d4d8dd; border-radius: 8px; }
    .steps li { display: flex; flex-direction: column; align-items: flex-start; gap: 4px; }
    .dot { box-sizing: border-box; display: block; width: 20px; height: 20px; border: 2px solid; border-radius: 50%; background-color: #ffffff; }
    .is-done .dot { border-color: #2e7d32; border-width: var(--done-ring); }
    .is-current .dot { border-color: #1e5bb8; border-width: var(--current-ring); }
    .is-todo .dot { border-color: var(--todo-color); }
    .label { font-size: 16px; line-height: 24px; font-weight: 400; }
    .date { font-size: 14px; line-height: 20px; color: #5b6472; }`, `  <ol class="steps">
    <li class="is-done"><span class="dot"></span><span class="label">已付款</span><span class="date">週一</span></li>
    <li class="is-current" aria-current="step"><span class="dot"></span><span class="label">出貨中</span><span class="date">週三</span></li>
    <li class="is-todo"><span class="dot"></span><span class="label">已送達</span><span class="date">預計週五</span></li>
  </ol>`);
const progressControls: WebControl[] = [
  { id: 'done-ring', label: '已完成圓點的外圈粗細', target: { variable: '--done-ring' }, input: 'length', unit: 'px', min: 2, max: 10, step: 1 },
  { id: 'current-ring', label: '目前圓點的外圈粗細', target: { variable: '--current-ring' }, input: 'length', unit: 'px', min: 2, max: 10, step: 1 },
  { id: 'todo-color', label: '未到圓點的外圈顏色', target: { variable: '--todo-color' }, input: 'color' },
  { id: 'current-weight', label: '目前步驟名稱的字重', target: { selector: '.is-current .label', property: 'font-weight' }, input: 'weight', values: [400, 700] },
];
const exProgress = designExercise({
  id: 'ui09-x-progress', title: '訂單進度：不只靠顏色',
  statement: '訂單頁用三個圓點顯示進度：已付款、出貨中、已送達。現在三個圓點只差在外圈的顏色（綠、藍、淺灰）：分不出綠與藍的人、或把頁面印成黑白時，看不出走到哪一步；淺灰的外圈在白底上也幾乎看不見。用四個控制項讓三種狀態除了顏色還有形狀上的差別，例如已完成是實心、目前是粗外圈、未到是細外圈，並讓目前步驟的名稱更突出。綠與藍兩個外圈的顏色是固定的。不需要寫 CSS。',
  hints: [
    '圓點是 20px，外圈粗到 10px 就成了實心圓：已完成用實心、目前用 4–6px 的粗外圈、未到保留 2px 的細外圈，三種形狀不看顏色也分得出來。',
    '未到的外圈是辨認圓點需要的圖形，和白色背景至少要 3:1（WCAG 1.4.11），例如中灰 #848e9c。',
    '目前的步驟除了圓點，名稱也可以用粗體（700）；螢幕閱讀器則靠頁面原本的 aria-current="step" 知道它是目前的步驟。',
  ],
  explanation: '參考解答：已完成的外圈 10px（實心）、目前的外圈 5px、未到的外圈顏色 #848e9c（3.31:1）、目前步驟的名稱 700。三種狀態現在有三種形狀：實心、粗圈、細圈，即使在黑白列印或分不出綠與藍時，仍然看得出進度；顏色成了加強的線索，不再是唯一的線索，這是 WCAG 1.4.1（A）的要求。每個外圈和白底至少 3:1 是 1.4.11（AA）的非文字對比：綠 #2e7d32 是 5.12:1、藍 #1e5bb8 是 6.47:1。這兩項是標準（A）；目前步驟的名稱用粗體是設計指引（C），也可以改用底線或一個「目前」的標記。檢查只確認三個圓點在顏色以外的屬性上有差別；差別夠不夠明顯，例如 3px 和 2px 幾乎看不出來，仍要你自己看畫面判斷。',
  fixed: { html: progressPage },
  design: { mode: 'beginner', controls: progressControls, initial: { 'done-ring': 2, 'current-ring': 2, 'todo-color': '#c8d0dc', 'current-weight': 400 } },
  solution: { 'done-ring': 10, 'current-ring': 5, 'todo-color': '#848e9c', 'current-weight': 700 },
  steps: [
    { check: 'distinct', category: 'A', selectors: ['.is-done .dot', '.is-current .dot', '.is-todo .dot'], nonColor: true, label: '三種進度的圓點不只靠顏色區分（WCAG 1.4.1）' },
    { check: 'contrast', category: 'A', selector: '.dot', part: 'border', every: true, label: '每個圓點的外圈和白色背景至少 3:1（WCAG 1.4.11 非文字對比，AA）' },
    { check: 'rank', category: 'C', selectors: ['.is-current .label', '.is-done .label, .is-todo .label'], by: 'font-weight', label: '目前步驟的名稱比其他步驟粗' },
  ],
  mistakes: [
    { state: { 'done-ring': 10, 'current-ring': 10, 'todo-color': '#848e9c', 'current-weight': 700 }, why: '已完成和目前都成了實心圓，只差在綠與藍：分不出這兩個顏色的人，看不出哪一步已經完成、哪一步正在進行。兩者的形狀也要不同。', fails: '三種進度的圓點不只靠顏色區分（WCAG 1.4.1）' },
    { state: { 'current-ring': 5, 'todo-color': '#848e9c', 'current-weight': 700 }, why: '目前的圓點加粗了，已完成卻還是 2px 的細圈，和未到的一模一樣，只差在綠與灰：不看顏色，就分不出哪一步已經完成。', fails: '三種進度的圓點不只靠顏色區分（WCAG 1.4.1）' },
    { state: { 'done-ring': 10, 'current-ring': 5, 'current-weight': 700 }, why: '形狀分開了，未到的外圈卻還是 #c8d0dc，和白色只有 1.55:1：視力較弱的人看不到第三個圓點，以為進度只有兩步。', fails: '每個圓點的外圈和白色背景至少 3:1（WCAG 1.4.11 非文字對比，AA）' },
    { state: { 'done-ring': 10, 'current-ring': 5, 'todo-color': '#848e9c' }, why: '圓點都分開了，但三個步驟的名稱一樣重：眼睛要先找到粗外圈的圓點，才知道目前是哪一步。把目前步驟的名稱加粗，主角就更明顯。', fails: '目前步驟的名稱比其他步驟粗' },
  ],
});

const scalePage = page('主色色階', `${BASE}
    .scale { display: flex; gap: 8px; margin: 0 0 16px; padding: 0; list-style: none; }
    .step { width: 56px; font-size: 14px; line-height: 20px; text-align: center; }
    .swatch { height: 40px; margin: 0 0 4px; border-radius: 4px; }
    .s-100 { background-color: var(--blue-100); }
    .s-300 { background-color: var(--blue-300); }
    .s-500 { background-color: var(--blue-500); }
    .s-700 { background-color: var(--blue-700); }
    .s-900 { background-color: var(--blue-900); }
    .banner { max-width: 340px; margin: 0 0 16px; padding: 12px 16px; font-size: 16px; line-height: 24px; color: var(--blue-900); background-color: var(--blue-100); }
    .card { max-width: 340px; padding: 16px; border: 1px solid #d4d8dd; border-radius: 8px; }
    .cover { height: 96px; margin: 0 0 12px; border-radius: 4px; background-color: var(--blue-500); }
    .tag { display: inline-block; margin: 0 0 8px; padding: 2px 8px; font-size: 14px; line-height: 20px; color: var(--blue-900); background-color: var(--blue-300); }
    .title { margin: 0 0 12px; font-size: 20px; line-height: 28px; }
    .buy { padding: 10px 16px; border: 0; border-radius: 6px; font: inherit; font-size: 16px; color: #ffffff; background-color: var(--blue-700); }
    .more { margin-left: 12px; font-size: 16px; color: var(--blue-700); }`, `  <ul class="scale">
    <li class="step"><div class="swatch s-100"></div>100</li>
    <li class="step"><div class="swatch s-300"></div>300</li>
    <li class="step"><div class="swatch s-500"></div>500</li>
    <li class="step"><div class="swatch s-700"></div>700</li>
    <li class="step"><div class="swatch s-900"></div>900</li>
  </ul>
  <p class="banner">滿 NT$ 1000 免運費，週五前下單，下週一出貨。</p>
  <article class="card">
    <div class="cover" role="img" aria-label="書封：礁岩上的海星"></div>
    <p class="tag">新書</p>
    <h2 class="title">${BOOK}</h2>
    <button class="buy" type="button">加入購物車</button>
    <a class="more" href="#detail">看書的介紹</a>
  </article>`);
const scaleControls: WebControl[] = [
  { id: 'c100', label: '提示框的底色', target: { variable: '--blue-100' }, input: 'color' },
  { id: 'c300', label: '新書標籤的底色', target: { variable: '--blue-300' }, input: 'color' },
  { id: 'c500', label: '書封插畫的底色', target: { variable: '--blue-500' }, input: 'color' },
  { id: 'c700', label: '按鈕與連結的藍', target: { variable: '--blue-700' }, input: 'color' },
  { id: 'c900', label: '提示與標籤的深藍字', target: { variable: '--blue-900' }, input: 'color' },
];
const exScale = designExercise({
  id: 'ui09-x-scale', title: '島嶼書店的主色色階',
  statement: '這一題是進階模式（intermediate）：控制項依用途命名，例如「按鈕與連結的藍」；產生的 CSS 會在每一行上方用註解寫出控制項的名稱，下一行才是它設定的色階 token，例如 --blue-700。先讀這段 CSS，找出每個控制項設定的是色階的哪一格，再調整顏色：五格要由 100 到 900 一格比一格深、色相都在品牌藍的範圍，按鈕的白字與新書標籤的深藍字都要讀得清楚。現在有兩格的顏色放反了，還有兩格的顏色不對。你仍然只移動控制項，不需要寫 CSS。',
  hints: [
    '對照 CSS 的註解與 token 名稱：「新書標籤的底色」設定的是 --blue-300，「書封插畫的底色」設定的是 --blue-500。300 要比 500 淺，現在剛好相反。',
    '按鈕的白字是 16px 的一般文字，--blue-700 和白色至少要 4.5:1；#3d79d6 只有 4.28:1，要再深一點，例如 #1e5bb8。',
    '--blue-900 要留在品牌藍的色相 208°–224°：#2a1f5c 夠深，但色相約 251°，已經偏紫，可以改成 #0f2c57。',
  ],
  explanation: '參考解答：--blue-300 #9dbff0、--blue-500 #4580d9、--blue-700 #1e5bb8、--blue-900 #0f2c57（--blue-100 #e3edfc 原本就對）。控制項依用途命名，CSS 依色階命名：同一個值有兩個名字，元件說的是「按鈕與連結的藍」，色階說的是「第 700 格」。讀註解把兩者對起來，才看得出放反的是 300 與 500。由淺到深與色相範圍是本課的色階規範（B）：五格的相對亮度依序約 0.84、0.51、0.22、0.11、0.03，色相都在 215°–217°。兩個對比是標準（A）：按鈕的白字在 700 上 6.47:1、新書標籤的 #0f2c57 在 300 上 7.34:1，兩者都是一般文字，適用 WCAG 1.4.3（AA）的 4.5:1。其他顏色也會通過，只要順序、色相與兩組對比都成立。',
  fixed: { html: scalePage },
  design: { mode: 'intermediate', controls: scaleControls, initial: { c100: '#e3edfc', c300: '#4580d9', c500: '#9dbff0', c700: '#3d79d6', c900: '#2a1f5c' } },
  solution: { c300: '#9dbff0', c500: '#4580d9', c700: '#1e5bb8', c900: '#0f2c57' },
  steps: [
    { check: 'rank', category: 'B', selectors: ['.s-100', '.s-300', '.s-500', '.s-700', '.s-900'], by: 'luminance', part: 'background', label: '色階由 100 到 900 一格比一格深（本課的色階規範）' },
    { check: 'color', category: 'B', selector: '.swatch', property: 'background-color', hue: [208, 224], every: true, label: '五格的色相都在品牌藍的 208°–224° 之間（本課的色階規範）' },
    { check: 'contrast', category: 'A', selector: '.buy', label: '按鈕的白字在 700 上達到 AA（WCAG 1.4.3，一般文字 4.5:1）' },
    { check: 'contrast', category: 'A', selector: '.tag', label: '新書標籤的深藍字在 300 上達到 AA（WCAG 1.4.3，一般文字 4.5:1）' },
  ],
  mistakes: [
    { state: { c300: '#9dbff0', c500: '#4580d9', c900: '#0f2c57' }, why: '順序與色相都對了，但 700 還是 #3d79d6：白字只有 4.28:1，差一點點也不到一般文字的 4.5:1。按鈕用的那一格要夠深，才放得了白字。', fails: '按鈕的白字在 700 上達到 AA（WCAG 1.4.3，一般文字 4.5:1）' },
    { state: { c300: '#9dbff0', c500: '#4580d9', c700: '#1e5bb8' }, why: '900 的 #2a1f5c 夠深，對比也夠，但色相約 251°，已經是紫色：放在一排藍色裡，提示框與標籤的字看起來像另一個品牌。', fails: '五格的色相都在品牌藍的 208°–224° 之間（本課的色階規範）' },
    { state: { c700: '#1e5bb8', c900: '#0f2c57' }, why: '沒有讀 CSS 的註解，300 與 500 還是放反了：「新書標籤的底色」設定的 --blue-300 比 --blue-500 還深，色階在中間倒了過來，標籤上的深藍字也只剩 3.51:1。', fails: '色階由 100 到 900 一格比一格深（本課的色階規範）' },
  ],
});

// ---- lesson -------------------------------------------------------------------------------------------------------
export const UI09: LessonContent = {
  lessonId: 'UI09',
  motivation: '島嶼書店的網站越做越大，顏色也越來越亂：四個頁面用了四種不同的紅色表示錯誤，「這本書只剩 1 本」寫成白底上的黃字幾乎看不見，訂單進度只靠綠、藍、灰三個顏色區分。這一課把顏色整理成一套系統：主色與中性色的色階、以用途命名的語意色，每一組文字與底色都達到 WCAG 對比，每一種狀態除了顏色還有別的線索，最後交付一份大家都能照著用的色彩規格。',
  sections: [
    {
      id: 'ui09-roles', title: '色彩的角色：主色、中性色與語意色',
      blocks: [
        { type: 'p', text: '前一課用色相、明度、彩度描述一個顏色。一個介面卻同時用到十幾個顏色：按鈕、連結、文字、背景、邊框、錯誤訊息……如果每次需要顏色才臨時挑一個，很快就會有五種藍、四種紅，而且沒有人說得出哪一個該用在哪裡。色彩系統（color system）的做法是反過來：先決定每個顏色負責什麼，再決定它是什麼顏色。' },
        { type: 'p', text: '介面上的顏色大致分成三種角色：' },
        { type: 'table', head: ['角色', '負責什麼', '島嶼書店的例子', '用量'], rows: [
          ['主色（primary color）', '品牌識別、主要行動與連結', '品牌藍：加入購物車、連結', '少，集中在要被看見的地方'],
          ['中性色（neutral color）', '文字、背景、邊框、分隔線', '由近白到近黑的一排藍灰', '最多，佔畫面的大部分'],
          ['語意色（semantic color）', '傳達狀態：成功、警告、錯誤、資訊', '綠、黃、紅、藍的訊息', '只在有狀態要說時出現'],
        ] },
        { type: 'p', text: '中性色佔了畫面的大部分，主色才顯得突出。島嶼書店的中性灰帶一點品牌藍的色相（約 215°），讓整個畫面協調，但彩度很低，看起來仍是灰。本課的規範是中性色的 HSL 彩度在 15% 以下。要注意 HSL 的彩度在很淺與很深的顏色上會被放大：#dde3ea 看起來幾乎是灰，彩度卻約有 24%，所以挑中性色時要看數字，也要看畫面。' },
        { type: 'callout', tone: 'note', title: '鮮豔的顏色要省著用', text: '高彩度的顏色會吸引視線。「視覺層級」一課說過，強調是相對的：如果標題、邊框、圖示、背景都用品牌藍，就沒有任何一樣比其他的突出，真正的主要按鈕反而被淹沒。讓中性色撐起畫面，把主色留給「希望使用者先看見、先按下」的地方。' },
      ],
    },
    {
      id: 'ui09-scale', title: '色階：同一個顏色的一排深淺',
      blocks: [
        { type: 'p', text: '一個主色不夠用：按鈕需要深一點的藍才放得了白字，提示框需要很淺的藍當底，新書標籤需要介於兩者之間的藍。把同一個色相由淺到深排成一排，每一格取一個名字，就是色階（tonal scale）。常見的命名是 100、200……900，數字越大越深；也有人用 50–950，或 1–12。這些都是常見的命名慣例，不是標準：團隊選一種、寫進規格、一致使用就好。' },
        { type: 'p', text: '本課的色階規範（B 類，這一課為了練習而訂，團隊可以訂不同的規則）有三個條件：' },
        { type: 'list', items: [
          '由淺到深：數字越大，相對亮度越低，一格比一格深，不能有兩格順序顛倒。',
          '同一個色相：品牌藍的每一格，HSL 色相都在 208°–224° 之間，只改明度與彩度。',
          '有用的落點：至少有一格深到可以放白字（按鈕），至少有一格淺到可以當底色、上面放深色的字（提示框）。',
        ] },
        { type: 'p', text: '這裡的亮度是相對亮度（relative luminance）：把顏色換算成眼睛感受到的明暗，0 是黑、1 是白，對比率就是用它算出來的。HSL 的明度只是 RGB 最大值與最小值的平均，和眼睛看到的明暗不完全一致，第四節會看到兩者可以差得多遠。下面是島嶼書店的兩排色階，以及只用這兩排顏色組成的書卡。' },
        { type: 'example', id: 'ui09-palette' },
        { type: 'p', text: '品牌藍由 100 到 900 的相對亮度約是 0.84、0.51、0.22、0.11、0.03，一路下降；中性灰也一樣，只是彩度低得多。書卡上每個顏色都來自色階：書名用 --gray-900、作者用 --gray-700、邊框用 --gray-300、按鈕與連結用 --blue-700。把「品牌藍 700」拉到比 500 還淺的藍，例如 #9dbff0，事實清單的排序就不再成立，按鈕的白字也讀不清楚：一格的顏色不只屬於它自己，也決定了用到它的每一個元件。' },
        { type: 'callout', tone: 'warning', title: '品牌色不一定放在 500', text: '很多人把品牌色直接放在中間那一格（500），再往兩邊延伸。但 500 只是名字的中間，不保證放得了白字：島嶼書店的品牌藍 #1e5bb8 配白字是 6.47:1，若把較亮的 #4580d9 當品牌色放在 500，按鈕的白字只有 3.93:1，不到一般文字的 4.5:1。先看品牌色的用途，再決定它在色階的哪一格；這裡的品牌藍要放白字，所以放在 700。' },
      ],
    },
    {
      id: 'ui09-semantic', title: '語意色與兩層 token',
      blocks: [
        { type: 'p', text: '語意色裡最常見的一組是狀態色（state color）：成功、警告、錯誤、資訊各用一個顏色。綠代表成功、紅代表錯誤、黃或橘代表警告、藍代表資訊，是許多介面共用的慣例，不是標準；同一個顏色在不同的文化與情境裡可能有不同的意思，所以第五節會再加上顏色以外的線索。' },
        { type: 'p', text: '要讓整個網站用同一套顏色，規格把每個顏色寫成設計 token（design token），也就是有名字的設計值，在 CSS 裡就是一個自訂屬性。色彩的 token 通常分成兩層：' },
        { type: 'table', head: ['層', '名字說的是', '例子', '誰使用'], rows: [
          ['色票 token（palette token）', '這是什麼顏色', '--red-600: #d32f2f、--blue-700', '只給語意 token 引用'],
          ['語意 token（semantic token）', '這個顏色用在哪裡', '--color-error: var(--red-600)、--color-error-bg', '元件'],
        ] },
        { type: 'p', text: '元件只用語意 token：錯誤訊息寫 color: var(--color-error)，而不是 var(--red-600) 或 #d32f2f。換品牌色、修正對比或加上深色模式時，只要改語意 token 指向哪一格色票，用到它的元件就一起跟著變。命名要說用途，不說顏色：取名 --color-error 而不是 --color-red，因為哪天錯誤改用深紅或橘紅，--color-red 就名不符實。每個狀態通常成對定義：文字與色條用的 --color-error、淺色底用的 --color-error-bg，兩者在規格裡一起檢查對比。' },
        { type: 'example', id: 'ui09-layers' },
        { type: 'p', text: '改版前的錯誤紅 #d32f2f 在淺紅底 #fdecea 上只有 4.35:1，沒有達到一般文字的 4.5:1，所以團隊把 --color-error 改指向較深的 --red-800。右欄上面那則用語意 token 的訊息自動變深，達到 7.12:1；下面那則把 #d32f2f 直接寫在元件裡，還停在舊的顏色，也就還是沒有達到 AA。拉動「改版後的錯誤紅」，只有用語意 token 的那一則會跟著變。' },
        { type: 'callout', tone: 'warning', title: '元件直接用色票，等於沒有語意', text: '元件寫 var(--red-600) 看起來也用了 token，但它說的是「紅色」，不是「錯誤」。改版時你得找出每一個 --red-600，逐一判斷它是錯誤訊息、刪除按鈕還是促銷標籤，才能決定要不要換。色票 token 只該出現在語意 token 的定義裡；元件看到的，永遠是用途的名字。' },
      ],
    },
    {
      id: 'ui09-readable', title: '淺色底上的文字，與最難的黃色',
      blocks: [
        { type: 'p', text: '語意色常用在兩種地方：深色的文字或圖示放在白底上，或深色文字放在同一色相的淺色底（tinted background）上，例如淺紅底上的錯誤訊息。不論哪一種，文字和它的底色都要達到 WCAG 的對比門檻；非文字的元素，例如輸入框的邊框、表示狀態的圓點，也有自己的門檻。本課用到三條準則：' },
        { type: 'table', head: ['準則', '等級', '適用', '門檻'], rows: [
          ['1.4.3 對比（最低）', 'AA', '文字', '一般文字 4.5:1；大型文字 3:1'],
          ['1.4.6 對比（加強）', 'AAA', '文字', '一般文字 7:1；大型文字 4.5:1'],
          ['1.4.11 非文字對比', 'AA', '辨認介面元件與狀態需要的圖形，例如輸入框的邊框、進度的圓點', '3:1'],
        ] },
        { type: 'p', text: '大型文字（large text）是 18pt（24px）以上，或 14pt（約 18.66px）以上而且是粗體。這一課的訊息、標籤與說明都是 14–16px 的一般文字，所以要 4.5:1。對比率怎麼從兩個顏色算出來，留到「對比與可讀性」一課（UI10）；這一課的檢查由瀏覽器量測。' },
        { type: 'p', text: '黃色是最難的語意色，原因在亮度。HSL 的明度相同，不代表眼睛看到的一樣亮：眼睛對綠光最敏感、紅光其次、藍光最不敏感，而黃色正是紅與綠的光加在一起。所以明度都是 50% 的黃色與藍色，相對亮度分別約 0.68 與 0.14，黃色亮了將近五倍。' },
        { type: 'example', id: 'ui09-yellow' },
        { type: 'p', text: '黃字配白底幾乎讀不到：明度 50% 的黃色在白底上只有 1.43:1。要讓黃色的文字在白底上達到 4.5:1，明度得降到 27% 左右（#8a7300，4.63:1），那已經是橄欖褐色，不再像警告的黃。可靠的做法反過來：黃色當底，上面放深色的字。本課的警告用淺黃底 #fff4cc 配深褐字 #6b4e00，7.02:1，連 1.4.6（AAA）的 7:1 也達到；需要更醒目的黃色塊時，深褐字放在 #ffd400 上也有 5.40:1。' },
        { type: 'callout', tone: 'warning', title: '黃字配白底', text: '警告的顏色常被直接套在文字上：「這本書只剩 1 本」寫成 #f2b705 的黃字，在白底上只有 1.81:1，在強光下的手機上根本看不見。把黃色留給底色或裝飾性的色條，文字用深色；如果黃色的圖示是理解內容需要的，它和背景也要至少 3:1（1.4.11）。' },
      ],
    },
    {
      id: 'ui09-not-only-color', title: '狀態不只靠顏色',
      blocks: [
        { type: 'p', text: 'WCAG 1.4.1 使用顏色（Use of Color）是 A 等級的準則：顏色不能是傳達資訊、提示動作或區分元素的唯一方式。原因有二：有色覺差異（color vision deficiency）的人不容易分辨某些紅與綠、綠與藍；就算分得出，黑白列印的單據、強光下的手機也會讓顏色失效。狀態色再好看，只靠它表達狀態就不夠。' },
        { type: 'p', text: '每一種狀態除了顏色，至少再給一個不靠顏色的線索：' },
        { type: 'list', items: [
          '圖示：✓ 成功、! 注意、✕ 錯誤、i 資訊，四個形狀各不相同。',
          '文字：在訊息前寫出狀態詞，例如「錯誤：」，螢幕閱讀器也會唸出來。',
          '線條與形狀：實心與空心、粗外框與細外框、實線與虛線、底線。',
          '位置：錯誤訊息緊貼在出錯的欄位下方，而不是只出現在頁面頂端。',
        ] },
        { type: 'example', id: 'ui09-states' },
        { type: 'p', text: '把四則訊息想成灰階：顏色消失之後，✓、!、✕、i 與狀態詞仍然分得出四種狀態，顏色只是讓人更快認出來。事實清單的「不只靠顏色」由瀏覽器比較顏色以外的屬性（文字、圖示、邊框、字重等）；它確認差異存在，至於差異是否夠明顯、使用者能不能理解，仍要靠設計者判斷。四則訊息也共用同一個元件的內距、色條與字級，只換語意 token，這正是上一節兩層 token 的用處。' },
        { type: 'callout', tone: 'warning', title: '只把欄位的框變紅', text: '表單驗證最常見的問題，是只把出錯的輸入框邊框改成紅色。分不出紅與綠的人看到的只是一個顏色略有不同的框。在欄位下方加上「錯誤：請輸入 10 位數的手機號碼」這樣的文字，再加一個圖示或加粗邊框，才不只靠顏色。第三個設計練習的訂單進度，也是同樣的問題。' },
      ],
    },
    {
      id: 'ui09-spec', title: '交付一份色彩規格',
      blocks: [
        { type: 'p', text: '色彩規格（color specification）把前面的決定寫下來，讓設計者與工程師用同一組名字溝通，新加入的人也知道該用哪一個顏色。一份規格至少包括：' },
        { type: 'list', ordered: true, items: [
          '主色與中性色的色階：每一格的名字與色碼，例如 --blue-100 到 --blue-900、--gray-100 到 --gray-900。',
          '語意 token：每一種狀態的文字色與底色，各指向哪一格色票。',
          '使用規則：哪些組合可以用（白字只放在 700 以上的藍），哪些不行（黃色不當文字色）。',
          '對比紀錄：每一組文字與底色的對比率，以及適用的準則與等級（1.4.3、1.4.6 或 1.4.11）。',
          '不靠顏色的線索：每一種狀態的圖示與狀態詞。',
        ] },
        { type: 'p', text: '規格裡的條件分成三類，這一課的檢查也照這三類標示：' },
        { type: 'table', head: ['類別', '意思', '本課的例子'], rows: [
          ['A 標準', 'WCAG 的準則，可以量測', '文字 4.5:1（1.4.3）、非文字 3:1（1.4.11）、不只靠顏色（1.4.1）'],
          ['B 本課規範', '這一課為了練習而訂的規則，團隊可以訂不同的規則', '色階由淺到深、品牌藍的色相範圍、中性色的彩度上限、各狀態色的色相範圍'],
          ['C 設計指引', '常見的經驗做法，有例外', '卡片比頁面的底色亮、目前的步驟用粗體'],
        ] },
        { type: 'p', text: '對比紀錄只對純色的組合有效。文字放在照片或漸層上時，每一個位置的底色都不同，瀏覽器的檢查無法判定，這一課也不聲稱它們通過；遇到這種情況，就在文字後面加一層不透明的底色，或在規格裡註明需要人工檢查。' },
        { type: 'p', text: '四個設計練習依序是：結帳表單的中性色、註冊結果的三種訊息、不只靠顏色的訂單進度，以及主色色階。前三題是基本模式（beginner）：移動控制項，產生的 CSS 顯示在下方，可以收合。第四題是進階模式（intermediate）：控制項依用途命名，產生的 CSS 在每一行上方用註解寫出控制項的名稱，讀懂每個控制項設定的是哪一個 token 是題目的一部分，但你仍然只移動控制項。' },
        { type: 'callout', tone: 'tip', title: '先寫用途，再挑顏色', text: '開始配色之前，先列出畫面上有哪些用途：頁面底色、卡片、主要按鈕、次要文字、成功、警告、錯誤……替每個用途取一個語意 token 的名字，再從色階裡挑一格給它，最後逐一檢查對比。順序反過來，先挑喜歡的顏色再找地方用，最容易出現五種藍、四種紅。' },
      ],
    },
  ],
  examples: [],
  exercises: [],
  quiz: [
    {
      id: 'ui09-q-naming', prompt: '島嶼書店的設計師把品牌藍的色階命名為 100 到 900。關於這種命名，下面哪一個說法正確？',
      options: [
        'WCAG 規定色階必須用 100 到 900 命名，數字越大越深',
        '這是常見的命名慣例，不是標準；團隊也可以用 50–950 或 1–12，只要寫進規格並一致使用',
        '數字代表 HSL 的明度，700 就是明度 70%',
        '品牌色必須放在 500，其他格由它向兩邊等距延伸',
      ],
      answer: 1,
      explanation: '100–900、50–950 都是常見的命名慣例，WCAG 沒有規定色階怎麼命名。數字只表示順序，不是明度：本課的 700（#1e5bb8）HSL 明度是 42%。品牌色也不一定在 500，要看它的用途：島嶼書店的藍要放白字，所以放在 700。本課自己的規範（B）是數字越大亮度越低、色相維持在品牌藍的範圍。',
    },
    {
      id: 'ui09-q-category', prompt: '下面四個檢查，哪一個屬於 A 類（WCAG 標準，可以量測）？',
      options: [
        '色階五格的 HSL 色相都在 208°–224° 之間',
        '色階由 100 到 900 一格比一格深',
        '白色卡片比頁面的底色亮',
        '按鈕上 16px、一般字重的白字和藍色底至少 4.5:1',
      ],
      answer: 3,
      explanation: '16px、一般字重的按鈕文字是一般文字，WCAG 1.4.3（AA）要求至少 4.5:1，這是標準（A）。色相範圍與色階由淺到深是本課為了練習而訂的規範（B），別的團隊可以訂不同的範圍；卡片比頁面的底色亮是常見的設計指引（C），也有把灰色卡片放在白色頁面上的設計。',
    },
    {
      id: 'ui09-q-token', prompt: '島嶼書店的規格有色票 token --red-600: #d32f2f，和語意 token --color-error: var(--red-600)。錯誤訊息元件的文字色應該怎麼寫？',
      options: [
        'color: var(--color-error);',
        'color: var(--red-600);',
        'color: #d32f2f;',
        'color: var(--color-red);',
      ],
      answer: 0,
      explanation: '元件用說明用途的語意 token。改版時只要讓 --color-error 改指向 --red-800，所有錯誤訊息一起變深。寫 var(--red-600) 或色碼，改版時得一個一個找出來判斷是不是錯誤訊息；--color-red 是用顏色命名，錯誤改用別的顏色時就名不符實。',
    },
    {
      id: 'ui09-q-yellow', prompt: '結帳頁要顯示「這本書只剩 1 本」的警告，文字是 16px、一般字重。哪一種配色最合適？',
      options: [
        '白底上的黃字 #f2b705，黃色最能表達警告',
        '淺黃底 #fff4cc 上的黃字 #f2b705，底色和文字同一個色相比較協調',
        '淺黃底 #fff4cc 上的深褐字 #6b4e00，前面再加上「注意」與圖示',
        '白底上的黃字 #f2b705，把字級放大到 18px，就適用大型文字的 3:1',
      ],
      answer: 2,
      explanation: '黃色的亮度很高，當文字色時對比很低：#f2b705 在白底上只有 1.81:1，在淺黃底上只有 1.65:1。黃色適合當底，上面放深色的字：#6b4e00 在 #fff4cc 上 7.02:1，達到 1.4.3 的 AA，也達到 1.4.6 的 AAA（7:1）。18px 的一般字重仍是一般文字（大型文字是 24px 以上，或約 18.66px 以上的粗體），何況 1.81:1 連 3:1 也不到。',
    },
    {
      id: 'ui09-q-color-only', prompt: '運送方式有「宅配」與「超商取貨」兩張卡片，選中的卡片只把邊框從灰色改成藍色。依 WCAG 1.4.1 使用顏色，下面哪一個改法最能解決問題？',
      options: [
        '把藍色換成更鮮豔的藍，讓差異更明顯',
        '選中的卡片加上勾選圖示與「已選取」字樣，或把邊框加粗',
        '把未選取的卡片邊框改成淺紅色，讓紅與藍的差異更大',
        '確認藍色邊框和白色背景至少 3:1 就足夠',
      ],
      answer: 1,
      explanation: '1.4.1 要求顏色不是傳達資訊的唯一方式。換一個更鮮豔的藍、或改用紅與藍，仍然只靠顏色，分不出這些顏色的人還是看不出哪一張被選取。加上圖示、文字，或改變邊框的粗細，才多了一個不靠顏色的線索。3:1 是 1.4.11 非文字對比的要求，和 1.4.1 是兩條不同的準則，兩者都要滿足。',
    },
    {
      id: 'ui09-q-nontext', prompt: '表單的輸入框有一條灰色邊框，下方有 14px、一般字重的灰色說明文字，背景都是白色。依 WCAG 的 AA 等級，兩者各要達到多少對比？',
      options: [
        '邊框至少 3:1（1.4.11）；說明文字至少 4.5:1（1.4.3）',
        '兩者都至少 4.5:1（1.4.3）',
        '兩者都至少 3:1（1.4.11）',
        '邊框不需要對比；說明文字至少 7:1（1.4.6）',
      ],
      answer: 0,
      explanation: '輸入框的邊框是辨認這個元件需要的圖形，屬於 1.4.11 非文字對比，AA 要求 3:1。14px、一般字重的說明是一般文字，1.4.3 的 AA 要求 4.5:1；7:1 是 1.4.6 的 AAA 門檻，做到更好，但不是 AA 的要求。本課練習用的邊框 #848e9c 是 3.31:1、說明 #5b6472 是 5.98:1。',
    },
    {
      id: 'ui09-q-large', prompt: '書展橫幅的標題是 24px、一般字重，文字和底色的對比是 4.6:1。下面哪一個判斷正確？',
      options: [
        '一般文字需要 4.5:1，所以剛好達到 AA，還沒有達到 AAA',
        '沒有達到 AA，因為一般字重的文字要是粗體才算大型文字',
        '大型文字的 AAA 是 7:1，所以只達到 AA',
        '24px 是大型文字：達到 1.4.3 的 AA（3:1），也達到 1.4.6 的 AAA（4.5:1）',
      ],
      answer: 3,
      explanation: '大型文字是 18pt（24px）以上，或 14pt（約 18.66px）以上的粗體；24px 不論字重都算。大型文字的門檻是 1.4.3 的 AA 3:1、1.4.6 的 AAA 4.5:1，4.6:1 兩者都達到。4.5:1 與 7:1 是一般文字的 AA 與 AAA 門檻，套在這裡就弄錯了文字的類別。',
    },
    {
      id: 'ui09-q-luminance', prompt: 'HSL 明度都是 50% 的黃色 #ffd400 與藍色 #0055ff，各自放在白底上當文字色。下面哪一個說法正確？',
      options: [
        '明度相同，所以兩者在白底上的對比率相同',
        '黃色比較鮮豔，所以在白底上的對比率比較高',
        '黃色的相對亮度約 0.68、藍色約 0.14，黃字在白底上的對比率低得多：每一組都要實際量',
        'HSL 明度 50% 的顏色，在白底上一定達到 4.5:1',
      ],
      answer: 2,
      explanation: 'HSL 的明度只是 RGB 最大值與最小值的平均，沒有考慮眼睛對綠光與紅光比較敏感。相對亮度把這點算進去：#ffd400 約 0.68，在白底上只有 1.43:1；#0055ff 約 0.14，在白底上 5.60:1。所以明度不能代替對比率，每一組文字與底色都要量過。',
    },
  ],
  webCode: {
    modes: ['beginner', 'intermediate'],
    examples: [palette, layers, yellow, states],
    exercises: [exNeutrals, exMessages, exProgress, exScale],
  },
};
