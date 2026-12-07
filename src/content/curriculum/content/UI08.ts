import type { LessonContent } from '../schema';
import { designExample, designExercise } from '@/lib/webcode/controls';
import type { WebControl } from '@/lib/webcode/lesson';

/*
 * UI08 colour fundamentals: hue, saturation and lightness (UI-3). A beginner lesson of the ui-design island taught with the
 * design control panel (W18, mode beginner: the learner moves controls, the generated CSS is shown and collapsible). The
 * running example is 島嶼書店 (the frontend island's fictional bookshop) seen as a design problem: a book card, the
 * checkout's pay button and free-shipping hint, a stock list, a recommendation band and a reading list.
 * Colours are set in HSL through tokens: a hue is a `number` control (0–360) and saturation and lightness are `length`
 * controls in `%` (0–100), so the token is a percentage and the page composes `hsl(var(--h) var(--s) var(--l))`.
 * (A unit cannot be appended to var(): `hsl(var(--h) var(--s)% var(--l)%)` is invalid at computed-value time and its
 * background is transparent in Chromium, so the percent sign travels with the token.) The brand's HSL ranges, the
 * hint's kept hues and the surface's saturation cap are this lesson's constraints (B, W15 `color`); text contrast is a
 * standard (A, W15 `contrast`, WCAG 1.4.3 AA for normal text); 1.4.1 is shown with `distinct` and `nonColor` (A); the
 * light-theme order of surface, secondary and primary by luminance is guidance (C, W16 `rank`). The optional
 * case-analysis part (relative luminance and contrast ratios, CA4) is not written: UI10 teaches that formula. Pages,
 * prices and books are illustrative data.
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

const BASE = '    body { margin: 0; padding: 16px; font-family: sans-serif; color: #1d2b42; background: #ffffff; }';
const BOOK = '潮間帶觀察手記';

/** A hue token in degrees (a bare number is read as degrees by hsl()). */
const hue = (id: string, label: string, variable: `--${string}`): WebControl => ({ id, label, target: { variable }, input: 'number', min: 0, max: 360, step: 1 });
/** A saturation or lightness token in percent, so hsl(var(--h) var(--s) var(--l)) reads it as it is. */
const percent = (id: string, label: string, variable: `--${string}`): WebControl => ({ id, label, target: { variable }, input: 'length', unit: '%', min: 0, max: 100, step: 1 });

// ---- examples -----------------------------------------------------------------------------------------------------
const axesPage = page(BOOK, `${BASE}
    .card { max-width: 320px; padding: 16px; background: #ffffff; border: 1px solid #d5dbe3; }
    .title { margin: 0 0 4px; font-size: 22px; font-weight: 700; line-height: 1.3; }
    .price { margin: 0 0 12px; font-size: 18px; font-weight: 700; }
    .buy { display: block; margin: 0 0 12px; padding: 10px 16px; border: 0; border-radius: 6px; background-color: hsl(var(--brand-h) var(--brand-s) var(--brand-l)); color: #ffffff; font: inherit; font-size: 16px; }
    .more { font-size: 16px; color: hsl(var(--brand-h) var(--brand-s) var(--brand-l)); }`, `  <article class="card">
    <h2 class="title">${BOOK}</h2>
    <p class="price">NT$ 380</p>
    <button class="buy" type="button">加入購物車</button>
    <a class="more" href="#series">看同系列的自然書</a>
  </article>`);
const axes = designExample({
  id: 'ui08-axes', title: '三個數字決定一個顏色',
  description: '島嶼書店的書卡：「加入購物車」的底色和「看同系列的自然書」的連結文字，都由同一組 HSL 數字決定。分別拉動色相、彩度、明度，看每一個數字改變了顏色的哪一面；旁邊產生的 CSS 只有這三個數字。',
  files: { html: axesPage },
  design: {
    mode: 'beginner',
    controls: [hue('brand-h', '品牌色的色相（度）', '--brand-h'), percent('brand-s', '品牌色的彩度', '--brand-s'), percent('brand-l', '品牌色的明度', '--brand-l')],
    initial: { 'brand-h': 216, 'brand-s': 72, 'brand-l': 42 },
  },
  observe: [
    { check: 'color', category: 'B', selector: '.buy', property: 'background-color', hue: [200, 225], saturation: [55, 85], lightness: [30, 48], label: '加入購物車的底色 hsl(216 72% 42%) 在島嶼書店品牌藍的範圍裡（本課的品牌規範：色相 200°–225°、彩度 55%–85%、明度 30%–48%）' },
    { check: 'contrast', category: 'A', selector: '.buy', label: '白字在這個藍色上達到 WCAG 1.4.3 的 AA（16px 是一般文字，需要 4.5:1）' },
    { check: 'contrast', category: 'A', selector: '.more', label: '同一個藍色當連結文字，在白底上也達到 WCAG 1.4.3 的 AA' },
  ],
});

const notationsPage = page('品牌藍的三種寫法', `${BASE}
    .swatches { display: flex; flex-wrap: wrap; gap: 16px; }
    .swatch { width: 150px; margin: 0; }
    .chip { height: 64px; border-radius: 6px; }
    .hex { background-color: #1e5bb8; }
    .rgb { background-color: rgb(30 91 184); }
    .hsl { background-color: hsl(var(--sw-h) var(--sw-s) var(--sw-l)); }
    .code { margin: 8px 0 0; font-size: 14px; line-height: 1.5; }`, `  <div class="swatches">
    <figure class="swatch">
      <div class="chip hex"></div>
      <figcaption class="code">十六進位（HEX）：由顏色控制項決定，一開始是 #1e5bb8</figcaption>
    </figure>
    <figure class="swatch">
      <div class="chip rgb"></div>
      <figcaption class="code">RGB：rgb(30 91 184)</figcaption>
    </figure>
    <figure class="swatch">
      <div class="chip hsl"></div>
      <figcaption class="code">HSL：由三個數字決定，一開始是 hsl(216 72% 42%)</figcaption>
    </figure>
  </div>`);
const notations = designExample({
  id: 'ui08-notations', title: '同一個藍，三種寫法',
  description: '三個色塊都是島嶼書店的品牌藍：第一個用十六進位寫，第二個用 rgb() 寫，第三個用 HSL 的三個數字寫。在十六進位欄輸入別的顏色，或拉動 HSL 的三個控制項，比較兩種描述方式調整起來有什麼不同。',
  files: { html: notationsPage },
  design: {
    mode: 'beginner',
    controls: [
      { id: 'hex', label: '第一個色塊的顏色', target: { selector: '.hex', property: 'background-color' }, input: 'color' },
      hue('sw-h', '第三個色塊的色相（度）', '--sw-h'), percent('sw-s', '第三個色塊的彩度', '--sw-s'), percent('sw-l', '第三個色塊的明度', '--sw-l'),
    ],
    initial: { hex: '#1e5bb8', 'sw-h': 216, 'sw-s': 72, 'sw-l': 42 },
  },
  observe: [
    { check: 'style', selector: '.hex', property: 'background-color', value: '#1e5bb8', label: '十六進位 #1e5bb8：紅 1e（30）、綠 5b（91）、藍 b8（184）' },
    { check: 'style', selector: '.rgb', property: 'background-color', value: '#1e5bb8', label: 'rgb(30 91 184) 用十進位寫出同樣三個數字，瀏覽器算出的是同一個顏色' },
    { check: 'style', selector: '.hsl', property: 'background-color', value: '#1e5cb8', label: 'hsl(216 72% 42%) 換算成 RGB 是 #1e5cb8：整數的 HSL 經過四捨五入，綠色多了 1，眼睛分不出來' },
  ],
});

const sameLightnessPage = page('夏日書展', `${BASE}
    .tags { display: flex; flex-wrap: wrap; gap: 16px; }
    .tag { margin: 0; padding: 16px 20px; border-radius: 8px; font-size: 16px; font-weight: 700; }
    .sun { background-color: hsl(var(--sun-h) 100% var(--tag-l)); color: #1d2b42; }
    .sea { background-color: hsl(240 100% var(--tag-l)); color: #ffffff; }`, `  <div class="tags">
    <p class="tag sun">夏日書展</p>
    <p class="tag sea">會員專屬</p>
  </div>`);
const sameLightness = designExample({
  id: 'ui08-same-lightness', title: '明度相同，亮度不同',
  description: '兩個活動標籤的 HSL 彩度都是 100%、明度都是 50%，只差在色相：左邊 60°（黃），右邊 240°（藍）。先眯眼看哪一個比較亮，再把「左邊標籤的文字顏色」改成白色 #ffffff，或把「左邊標籤的色相」從 60 拉到 240。',
  files: { html: sameLightnessPage },
  design: {
    mode: 'beginner',
    controls: [
      percent('tag-l', '兩個標籤共同的明度', '--tag-l'),
      hue('sun-h', '左邊標籤的色相（度）', '--sun-h'),
      { id: 'sun-color', label: '左邊標籤的文字顏色', target: { selector: '.sun', property: 'color' }, input: 'color' },
    ],
    initial: { 'tag-l': 50, 'sun-h': 60, 'sun-color': '#1d2b42' },
  },
  observe: [
    { check: 'rank', category: 'C', selectors: ['.sun', '.sea'], by: 'luminance', part: 'background', label: 'HSL 明度同樣是 50%，黃色標籤的相對亮度（約 0.93）卻遠高於藍色標籤（約 0.07）' },
    { check: 'contrast', category: 'A', selector: '.sun', label: '黃色標籤配深色字 #1d2b42 達到 WCAG 1.4.3 的 AA（16px 粗體仍是一般文字，需要 4.5:1）' },
    { check: 'contrast', category: 'A', selector: '.sea', label: '藍色標籤配白字也達到 WCAG 1.4.3 的 AA' },
  ],
});

const stockList = `        <p class="book"><span>${BOOK}</span><span class="status in">有現貨</span></p>
        <p class="book"><span>海風與燈塔</span><span class="status out">缺貨</span></p>
        <p class="book"><span>島嶼植物圖鑑</span><span class="status in">有現貨</span></p>`;
const grayscalePage = page('我的書單', `${BASE}
    .panes { display: flex; flex-wrap: wrap; gap: 16px; }
    .pane { width: 260px; margin: 0; padding: 12px 16px; border: 1px solid #d5dbe3; }
    .gray { filter: grayscale(100%); }
    .pane-title { margin: 0 0 8px; font-size: 14px; color: #4a5568; }
    .book { display: flex; justify-content: space-between; gap: 8px; margin: 0 0 8px; font-size: 16px; line-height: 24px; }
    .status { font-size: 14px; white-space: nowrap; }
    .status::before { content: ''; display: inline-block; width: 12px; height: 12px; margin-right: 6px; border-radius: 50%; vertical-align: -1px; }
    .in::before { background-color: hsl(130 55% 30%); }
    .out::before { background-color: hsl(0 70% var(--out-l)); }`, `  <div class="panes">
    <figure class="pane orig">
      <figcaption class="pane-title">原來的書單</figcaption>
${stockList}
    </figure>
    <figure class="pane gray" aria-hidden="true">
      <figcaption class="pane-title">灰階預覽：拿掉色相，只留下明暗</figcaption>
${stockList}
    </figure>
  </div>`);
const grayscale = designExample({
  id: 'ui08-grayscale', title: '灰階預覽：拿掉色相之後還剩什麼',
  description: '島嶼書店的書單用圓點的顏色表示庫存：綠色是有現貨，紅色是缺貨，圓點旁邊也寫了文字。右邊是同一份書單的灰階預覽。比較兩邊的圓點，再把「缺貨圓點的明度」拉到 80% 或 20%，看灰階預覽裡的圓點什麼時候分得出來。',
  files: { html: grayscalePage },
  design: { mode: 'beginner', controls: [percent('out-l', '缺貨圓點的明度', '--out-l')], initial: { 'out-l': 45 } },
  observe: [
    { check: 'distinct', category: 'A', selectors: ['.orig .in', '.orig .out'], nonColor: true, label: '有現貨與缺貨除了圓點的顏色，還寫了不同的文字（WCAG 1.4.1：顏色不是唯一的線索）' },
    { check: 'contrast', category: 'A', selector: '.orig .out', label: '「缺貨」兩個字在白底上達到 WCAG 1.4.3 的 AA' },
    { check: 'style', selector: '.gray', property: 'filter', value: 'grayscale(100%)', label: '右邊的預覽套上灰階濾鏡（filter: grayscale），色相都拿掉了' },
  ],
});

const saturationPage = page('本週推薦', `${BASE}
    .band { padding: 16px; background-color: hsl(216 var(--band-s) 90%); }
    .band-title { margin: 0 0 12px; font-size: 18px; font-weight: 700; }
    .card { max-width: 320px; padding: 12px 16px; background: #ffffff; border: 1px solid #d5dbe3; }
    .row { display: flex; align-items: center; gap: 8px; margin: 0 0 8px; }
    .name { margin: 0; font-size: 16px; font-weight: 700; }
    .sale { padding: 2px 8px; border-radius: 4px; font-size: 14px; font-weight: 700; color: #1d2b42; background-color: hsl(25 var(--sale-s) 55%); }
    .price { margin: 0 0 12px; font-size: 16px; }
    .buy { padding: 10px 16px; border: 0; border-radius: 6px; background-color: #1e5bb8; color: #ffffff; font: inherit; font-size: 16px; }`, `  <section class="band">
    <h2 class="band-title">本週推薦</h2>
    <article class="card">
      <div class="row">
        <h3 class="name">${BOOK}</h3>
        <span class="sale">特價 85 折</span>
      </div>
      <p class="price">NT$ 323</p>
      <button class="buy" type="button">加入購物車</button>
    </article>
  </section>`);
const saturation = designExample({
  id: 'ui08-saturation', title: '鮮豔的顏色留給少數元素',
  description: '「本週推薦」區塊的底色是淡淡的灰藍，畫面上只有特價標籤與加入購物車有鮮明的顏色。把「推薦區底色的彩度」拉到 100%，或把「特價標籤的彩度」降到 20%，眯眼比較第一眼落在哪裡。',
  files: { html: saturationPage },
  design: {
    mode: 'beginner',
    controls: [percent('band-s', '推薦區底色的彩度', '--band-s'), percent('sale-s', '特價標籤的彩度', '--sale-s')],
    initial: { 'band-s': 20, 'sale-s': 90 },
  },
  observe: [
    { check: 'color', category: 'B', selector: '.band', property: 'background-color', saturation: [0, 30], label: '推薦區的大面積底色是低彩度（本課配色規範：表面的彩度在 30% 以下）' },
    { check: 'color', category: 'B', selector: '.sale', property: 'background-color', saturation: [70, 100], label: '特價標籤是高彩度的橘色（本課配色規範：少數要強調的元素才用 70% 以上的彩度）' },
    { check: 'contrast', category: 'A', selector: '.sale', label: '特價標籤的深色字達到 WCAG 1.4.3 的 AA（14px 粗體仍是一般文字，需要 4.5:1）' },
    { check: 'contrast', category: 'A', selector: '.buy', label: '加入購物車的白字達到 WCAG 1.4.3 的 AA' },
  ],
});

// ---- exercises ----------------------------------------------------------------------------------------------------
const checkoutPage = page('確認訂單', `${BASE}
    .checkout { max-width: 340px; padding: 16px; background: #ffffff; border: 1px solid #d5dbe3; }
    .heading { margin: 0 0 8px; font-size: 20px; font-weight: 700; }
    .line { margin: 0 0 4px; font-size: 16px; }
    .total { margin: 8px 0 16px; font-size: 18px; font-weight: 700; }
    .pay { display: block; width: 100%; margin: 0 0 12px; padding: 12px 16px; border: 0; border-radius: 6px; background-color: hsl(var(--brand-h) var(--brand-s) var(--brand-l)); color: #ffffff; font: inherit; font-size: 16px; }
    .edit { font-size: 16px; color: hsl(var(--brand-h) var(--brand-s) var(--brand-l)); }`, `  <section class="checkout">
    <h2 class="heading">確認訂單</h2>
    <p class="line">${BOOK} × 1　NT$ 380</p>
    <p class="line">海風與燈塔 × 1　NT$ 360</p>
    <p class="total">合計 NT$ 740</p>
    <button class="pay" type="button">確認付款</button>
    <a class="edit" href="#cart">回到購物車修改</a>
  </section>`);
const exBrand = designExercise({
  id: 'ui08-x-brand', title: '把付款按鈕調回品牌藍',
  statement: '結帳頁的「確認付款」按鈕與「回到購物車修改」連結共用一組品牌色。新來的設計師從色票挑了 hsl(265 70% 62%)：一個好看的淺紫色，卻不是島嶼書店的藍，白字也不容易讀。島嶼書店的品牌規範寫著：色相 200°–225°、彩度 55%–85%、明度 30%–48%。用色相、彩度、明度三個控制項把品牌色調回規範裡，並讓按鈕的白字與白底上的連結文字都達到 WCAG 1.4.3 的 AA。不需要寫 CSS。',
  hints: [
    '先看色相：品牌藍在 200°–225° 之間，265° 已經是紫色。',
    '白字需要夠深的底色：明度先試 40% 左右，彩度留在 55%–85% 之間。',
    '三項規範都通過了，對比還不夠？HSL 的明度不是眼睛感受到的亮度：把明度再調低一點，或把色相往 216° 移。',
  ],
  explanation: '參考解答：色相 216、彩度 72%、明度 42%，也就是島嶼書店的品牌藍 hsl(216 72% 42%)（#1e5cb8）。白字在按鈕上是 6.40:1，同一個藍當連結文字在白底上也是 6.40:1。品牌規範用 HSL 的範圍描述「我們的藍」：色相的範圍讓每個人調出來的藍屬於同一個家族，彩度的範圍讓它鮮明又不刺眼，明度的範圍讓它夠深。寫成範圍而不是單一色號，是為了讓按鈕、連結、圖示可以有些微的差異，又不會看起來像兩個品牌。但範圍只是品牌的約定：hsl(205 80% 46%) 三項都在範圍裡，白字卻只有 3.93:1，因為偏青的藍在同樣的 HSL 明度看起來更亮。所以三項色彩規範是本課規範（B），白字的對比是另外量測的標準（A）。色相 210、明度 40% 這類組合也會通過；實務上，品牌手冊常把範圍收窄，或直接列出量過對比的色號。',
  fixed: { html: checkoutPage },
  design: {
    mode: 'beginner',
    controls: [hue('brand-h', '品牌色的色相（度）', '--brand-h'), percent('brand-s', '品牌色的彩度', '--brand-s'), percent('brand-l', '品牌色的明度', '--brand-l')],
    initial: { 'brand-h': 265, 'brand-s': 70, 'brand-l': 62 },
  },
  solution: { 'brand-h': 216, 'brand-s': 72, 'brand-l': 42 },
  steps: [
    { check: 'color', category: 'B', selector: '.pay', property: 'background-color', hue: [200, 225], label: '確認付款的色相在品牌藍的範圍（本課的品牌規範：200°–225°）' },
    { check: 'color', category: 'B', selector: '.pay', property: 'background-color', saturation: [55, 85], label: '確認付款的彩度在品牌規範的 55%–85%' },
    { check: 'color', category: 'B', selector: '.pay', property: 'background-color', lightness: [30, 48], label: '確認付款的明度在品牌規範的 30%–48%' },
    { check: 'contrast', category: 'A', selector: '.pay', label: '確認付款的白字達到 WCAG 1.4.3 的 AA（16px 一般文字，需要 4.5:1）' },
    { check: 'contrast', category: 'A', selector: '.edit', label: '品牌色的連結文字在白底上達到 WCAG 1.4.3 的 AA' },
  ],
  mistakes: [
    { state: { 'brand-h': 245, 'brand-l': 42 }, why: '色相 245° 看起來仍是藍色，但已經偏向靛紫（#2d20b6）。白字很清楚，可是和島嶼書店其他頁面的藍放在一起，會像兩個品牌。色相的範圍就是為了讓每個人調出來的藍屬於同一個家族。', fails: '確認付款的色相在品牌藍的範圍（本課的品牌規範：200°–225°）' },
    { state: { 'brand-h': 216, 'brand-s': 20, 'brand-l': 42 }, why: '彩度 20% 的藍接近灰色（#566781）。白字讀得到，但按鈕看起來像停用的狀態，也失去了品牌色的辨識度。', fails: '確認付款的彩度在品牌規範的 55%–85%' },
    { state: { 'brand-h': 216 }, why: '色相對了，明度 62% 卻太亮：白字只有 3.18:1，連結文字在白底上也一樣不夠深。', fails: '確認付款的明度在品牌規範的 30%–48%' },
    { state: { 'brand-h': 205, 'brand-s': 80, 'brand-l': 46 }, why: '色相 205°、彩度 80%、明度 46%，三項都在品牌規範裡，白字卻只有 3.93:1。偏青的藍在同樣的 HSL 明度看起來比較亮：範圍只是品牌的約定，對比要另外量。', fails: '確認付款的白字達到 WCAG 1.4.3 的 AA（16px 一般文字，需要 4.5:1）' },
  ],
});

const hintText = '再買 NT$ 120 就免運費，看看本週推薦的書？';
const hintPage = page('結帳提示', `${BASE}
    .hints { display: flex; flex-wrap: wrap; gap: 16px; }
    .item { width: 280px; margin: 0; }
    .caption { margin: 0 0 8px; font-size: 14px; color: #4a5568; }
    .box { padding: 12px 16px; border-radius: 6px; background-color: hsl(195 70% var(--box-l)); }
    .tip { margin: 0; font-size: 16px; line-height: 1.5; color: hsl(25 var(--tip-s) var(--tip-l)); }
    .gray { filter: grayscale(100%); }`, `  <div class="hints">
    <figure class="item">
      <figcaption class="caption">結帳頁上的提示</figcaption>
      <div class="box" id="tip-box"><p class="tip" id="tip">${hintText}</p></div>
    </figure>
    <figure class="item gray" aria-hidden="true">
      <figcaption class="caption">灰階預覽：拿掉色相，只留下明暗</figcaption>
      <div class="box"><p class="tip">${hintText}</p></div>
    </figure>
  </div>`);
const exHint = designExercise({
  id: 'ui08-x-hint', title: '用明度分出提示的文字與底色',
  statement: '結帳頁的免運提示用了橘色字配藍綠色底：設計師選了色相環上相對的兩個顏色，想讓提示很醒目，但兩個顏色的 HSL 明度都是 50%，字幾乎讀不到。右邊是同一個提示的灰階預覽。保留兩個色相（橘色字、藍綠色底），用三個控制項讓提示文字達到 WCAG 1.4.3 的 AA（16px 一般文字，需要 4.5:1）。不需要寫 CSS。',
  hints: [
    '色相與彩度改變的是「哪一種顏色、多鮮豔」，不是「多亮」：這一題要動的是明度。',
    '一個深、一個淺：例如文字的明度 30% 左右、底色的明度 90% 以上，或反過來。',
    '看右邊的灰階預覽：拿掉色相之後，字還清楚嗎？',
  ],
  explanation: '參考解答：提示文字的明度 30%（深橘褐色 hsl(25 85% 30%)），底色的明度 92%（很淺的藍綠 hsl(195 70% 92%)），對比 6.17:1，色相與彩度都沒有改。原本兩個顏色的明度都是 50%：色相差了 170°，看起來很「跳」，但明暗幾乎一樣，對比只有 1.18:1，灰階預覽裡字幾乎消失。可讀性靠的是明暗的差：一個深、一個淺。反過來也可以，例如文字明度 85%、底色明度 25%（淺橘字在深藍綠底上，5.83:1），適合需要醒目的橫幅；提示通常用淺底深字，比較安靜，不會和「確認付款」搶注意。保留兩個色相是本題的限制（B）：橘色仍帶著「優惠」的語氣，藍綠色仍標出提示的區塊；達到 AA 是標準（A）。',
  fixed: { html: hintPage },
  design: {
    mode: 'beginner',
    controls: [percent('tip-l', '提示文字的明度', '--tip-l'), percent('tip-s', '提示文字的彩度', '--tip-s'), percent('box-l', '提示底色的明度', '--box-l')],
    initial: { 'tip-l': 50, 'tip-s': 85, 'box-l': 50 },
  },
  solution: { 'tip-l': 30, 'box-l': 92 },
  steps: [
    { check: 'contrast', category: 'A', selector: '#tip', label: '提示文字達到 WCAG 1.4.3 的 AA（16px 一般文字，需要 4.5:1）' },
    { check: 'color', category: 'B', selector: '#tip', hue: [15, 35], saturation: [40, 100], label: '提示文字仍是橘色（本題的限制：色相 15°–35°、彩度 40% 以上）' },
    { check: 'color', category: 'B', selector: '#tip-box', property: 'background-color', hue: [185, 205], saturation: [30, 100], label: '提示底色仍是藍綠色（本題的限制：色相 185°–205°、彩度 30% 以上）' },
  ],
  mistakes: [
    { state: { 'tip-s': 100 }, why: '把橘色調得更鮮豔：顏色更純了，對比卻從 1.18:1 降到 1.09:1。彩度改變的是鮮豔的程度，不是明暗；文字和底色的明度仍然一樣。', fails: '提示文字達到 WCAG 1.4.3 的 AA（16px 一般文字，需要 4.5:1）' },
    { state: { 'tip-l': 40, 'box-l': 70 }, why: '方向對了：文字變深、底色變淺。但明度只差 30 個百分點，對比 2.57:1，還不到 4.5:1；灰階預覽裡，字仍然糊在底色上。', fails: '提示文字達到 WCAG 1.4.3 的 AA（16px 一般文字，需要 4.5:1）' },
    { state: { 'tip-l': 0 }, why: '明度 0% 一律是黑色：黑字在藍綠底上讀得到（7.98:1），但提示失去了橘色，和頁面上其他的字一樣。本題要保留兩個色相，只用明度分開前景與背景。', fails: '提示文字仍是橘色（本題的限制：色相 15°–35°、彩度 40% 以上）' },
  ],
});

const shelfPage = page('本週書單', `${BASE}
    .shelf { padding: 16px; border-radius: 8px; background-color: hsl(216 var(--surface-s) var(--surface-l)); }
    .shelf-title { margin: 0 0 12px; font-size: 18px; font-weight: 700; }
    .book { margin: 0 0 4px; font-size: 16px; font-weight: 700; }
    .chips { margin: 0 0 16px; padding: 0; list-style: none; }
    .chip { display: inline-block; margin: 4px 8px 0 0; padding: 4px 10px; border-radius: 12px; font-size: 14px; color: #1d2b42; background-color: hsl(216 60% var(--secondary-l)); }
    .buy { padding: 10px 16px; border: 0; border-radius: 6px; background-color: hsl(216 72% var(--primary-l)); color: #ffffff; font: inherit; font-size: 16px; }`, `  <section class="shelf">
    <h2 class="shelf-title">本週書單：海邊的自然課</h2>
    <p class="book">${BOOK}</p>
    <ul class="chips">
      <li class="chip">自然科普</li>
      <li class="chip">海洋生物</li>
      <li class="chip">親子共讀</li>
    </ul>
    <button class="buy" type="button">加入購物車</button>
  </section>`);
const exTints = designExercise({
  id: 'ui08-x-tints', title: '同一個色相的三個層次',
  statement: '「本週書單」的底色、分類標籤與「加入購物車」都用了同一個品牌藍（明度 42%）：整塊一樣重，看不出主次，深色字也讀不到。色相固定是 216°，用四個控制項調出三個層次：表面（書單的底色）、次要（分類標籤）、主要（加入購物車）。三個層次的亮度要一層一層分開，每個層次上的文字都要讀得到，大面積的表面要安靜。不需要寫 CSS。',
  hints: [
    '先排順序：在淺色的頁面上，表面最亮，分類標籤其次，主要按鈕最深。',
    '每個層次配合自己的文字：按鈕是白字，要夠深；標籤是深色字，要夠淺。',
    '大面積的表面接近白色，彩度也要低：本課的規範是明度 92%–98%、彩度 30% 以下。',
  ],
  explanation: '參考解答：主要（加入購物車）維持明度 42%，次要（分類標籤）調到 88%，表面（書單底色）明度 96%、彩度 25%。三個層次用同一個色相，靠明度拉開：最深的按鈕在淺色頁面上最重，白字 6.40:1；淺藍的標籤看得出是一組分類，深色字 10.33:1；接近白色、低彩度的表面安靜地托住內容。原本三者都是品牌藍，整塊一樣重，主次消失，深色字也只有 2.22:1。亮度的順序（表面、次要、主要）是設計指引（C）：它讓淺色介面的層次清楚，深色介面的做法就不同。檢查只確認順序與門檻，相鄰的層次差得夠不夠要靠眯眼判斷：標籤 94%、表面 96% 也會通過，但標籤淡得幾乎看不出底色。表面的彩度上限是本課規範（B），把「鮮豔留給少數元素」的指引寫成可以檢查的數字；標籤 80%、表面 97% 等其他組合也合理。',
  fixed: { html: shelfPage },
  design: {
    mode: 'beginner',
    controls: [
      percent('primary-l', '主要（加入購物車）的明度', '--primary-l'),
      percent('secondary-l', '次要（分類標籤）的明度', '--secondary-l'),
      percent('surface-l', '表面（書單底色）的明度', '--surface-l'),
      percent('surface-s', '表面（書單底色）的彩度', '--surface-s'),
    ],
    initial: { 'primary-l': 42, 'secondary-l': 42, 'surface-l': 42, 'surface-s': 72 },
  },
  solution: { 'secondary-l': 88, 'surface-l': 96, 'surface-s': 25 },
  steps: [
    { check: 'rank', category: 'C', selectors: ['.shelf', '.chip', '.buy'], by: 'luminance', part: 'background', label: '表面最亮、分類標籤其次、加入購物車最深：三個層次的亮度依序分開' },
    { check: 'contrast', category: 'A', selector: '.buy', label: '加入購物車的白字達到 WCAG 1.4.3 的 AA（16px 一般文字，需要 4.5:1）' },
    { check: 'contrast', category: 'A', selector: '.chip', label: '分類標籤的深色字達到 WCAG 1.4.3 的 AA（14px 一般文字，需要 4.5:1）' },
    { check: 'color', category: 'B', selector: '.shelf', property: 'background-color', saturation: [0, 30], lightness: [92, 98], label: '書單的底色是接近白色的淡藍（本課配色規範：明度 92%–98%、彩度 30% 以下）' },
  ],
  mistakes: [
    { state: { 'secondary-l': 88, 'surface-l': 96, 'surface-s': 100 }, why: '層次都對了，但大面積的表面用了 100% 的彩度：整片書單帶著明顯的藍，分類標籤和按鈕不再是畫面上少數有顏色的地方。面積越大，彩度越要低。', fails: '書單的底色是接近白色的淡藍（本課配色規範：明度 92%–98%、彩度 30% 以下）' },
    { state: { 'secondary-l': 98, 'surface-l': 96, 'surface-s': 25 }, why: '分類標籤（明度 98%）比書單的底色（96%）還淺：標籤看起來像在表面上挖了洞，次要的元素反而退到表面後面。', fails: '表面最亮、分類標籤其次、加入購物車最深：三個層次的亮度依序分開' },
    { state: { 'secondary-l': 60, 'surface-l': 96, 'surface-s': 25 }, why: '分類標籤調到 60%：亮度的順序對了，但深色字在這個藍上只有 4.22:1。次要的元素要嘛夠淺、配深色字，要嘛夠深、配白字；夠深又配白字，標籤就會和主要按鈕一樣重。', fails: '分類標籤的深色字達到 WCAG 1.4.3 的 AA（14px 一般文字，需要 4.5:1）' },
    { state: { 'primary-l': 55, 'secondary-l': 88, 'surface-l': 96, 'surface-s': 25 }, why: '主要按鈕調亮到 55%，看起來比較活潑，白字卻只剩 4.09:1。主要按鈕最深，白字才讀得到。', fails: '加入購物車的白字達到 WCAG 1.4.3 的 AA（16px 一般文字，需要 4.5:1）' },
  ],
});

export const UI08: LessonContent = {
  lessonId: 'UI08',
  motivation: '島嶼書店的新設計師從色票挑了一個好看的淺紫色當付款按鈕，又把結帳提示做成橘字配藍綠底，想讓它很醒目：結果按鈕和品牌對不上，提示幾乎讀不到。這一課用 HSL 的三個數字（色相、彩度、明度）描述與調整顏色，看懂為什麼明度相同的黃與藍亮度差很多，學會用明度差而不是色相分出文字與背景，最後用一個品牌色相調出有主次的介面配色。這一課只用控制項作答，不需要寫 CSS。',
  sections: [
    {
      id: 'ui08-hsl', title: '色相、彩度、明度：描述顏色的三個軸',
      blocks: [
        { type: 'p', text: '介面上的每一個顏色都在回答三個問題：它是哪一種顏色、有多鮮豔、有多亮。HSL 用三個數字分別回答這三個問題，稱為色相（hue）、彩度（saturation）與明度（lightness）。CSS 寫成 `hsl(216 72% 42%)`，就是島嶼書店的品牌藍。' },
        { type: 'table', head: ['軸', '數值', '數字變大時', '島嶼書店的例子'], rows: [
          ['色相（hue）', '0°–360°，繞色相環（color wheel）一圈：0° 紅、60° 黃、120° 綠、180° 青、240° 藍、300° 洋紅，360° 又回到紅', '換成另一種顏色', '品牌藍約 216°'],
          ['彩度（saturation）', '0%–100%：0% 是沒有顏色的灰，100% 最鮮豔', '越鮮明、越搶眼', '品牌藍 72%；淡灰藍的底色 20% 左右'],
          ['明度（lightness）', '0%–100%：0% 一律是黑，100% 一律是白，50% 是最純的顏色', '越接近白色', '品牌藍 42%；分類標籤的淺藍 88%'],
        ] },
        { type: 'p', text: '用 HSL 調色的好處是每個數字只管一件事：想要同一個藍的淺色版本，只動明度；想要安靜一點的藍，只降彩度；想換成綠色，只轉色相。下面的書卡把三個數字接到控制項上，按鈕的底色與連結的文字顏色都由它們決定。' },
        { type: 'example', id: 'ui08-axes' },
        { type: 'p', text: '試著一次只動一個控制項。色相拉到 120，按鈕變成綠色，HSL 的明度仍是 42%，看起來卻亮了不少，白字也變得難讀（下一節會說明原因）；彩度拉到 0%，按鈕變成灰色，看起來像停用；明度拉到 75%，按鈕變成淺藍，白字立刻讀不清楚，連結文字也變得太淡。這三個軸在介面裡各有分工：色相帶來身分與意義（品牌、狀態），彩度帶來強調，明度決定文字讀不讀得到，也決定層次的輕重。事實清單裡的品牌範圍是本課為島嶼書店訂的規範（B），對比是 WCAG 的標準（A）。' },
        { type: 'callout', tone: 'note', title: 'HSL 的明度不是 HSB 的亮度', text: '設計工具常見另一種寫法 HSB（也叫 HSV，B 是 brightness）。兩者的色相相同，但 HSB 的 100% 是最純、最亮的顏色，HSL 的 100% 一律是白色；同一個顏色在兩種寫法裡的彩度與明度數字也不一樣。中文資料裡「彩度」也常寫成「飽和度」，「明度」有時也寫成「亮度」。交接設計規格時，寫清楚用的是哪一種模型，或直接附上十六進位的色號。' },
      ],
    },
    {
      id: 'ui08-models', title: '色彩模型：同一個顏色的不同描述',
      blocks: [
        { type: 'p', text: '螢幕用紅、綠、藍三種光混出所有顏色。RGB 寫出三種光各有多少（0–255）；十六進位（HEX）把同樣三個數字寫成十六進位，`#1e5bb8` 就是紅 1e（30）、綠 5b（91）、藍 b8（184）。HSL 並沒有多出或少掉任何顏色，它把同一組 sRGB 顏色改用色相、彩度、明度來描述：是同一個空間的另一種座標，就像同一個地點可以用地址或經緯度來寫。這種描述顏色的方式稱為色彩模型（color model）。' },
        { type: 'example', id: 'ui08-notations' },
        { type: 'p', text: '前兩個色塊完全相同。第三個用整數寫的 HSL 換算回 RGB 時要四捨五入，算出來是 `#1e5cb8`，綠色多了 1，眼睛分不出來。所以三種寫法的用途不同，而不是誰比較正確：十六進位短、好複製，適合交付規格；RGB 方便計算與加上透明度；HSL 方便調整，也方便描述範圍，例如「品牌藍的色相在 200°–225° 之間」，用十六進位就很難說清楚。' },
        { type: 'p', text: '但 HSL 有一個要小心的地方：它的明度只是把三個通道裡最大與最小的值平均，不是眼睛感受到的亮度。眼睛對綠光最敏感、紅光其次、藍光最不敏感，依這個敏感度加權算出的亮度稱為相對亮度（relative luminance），從 0（黑）到 1（白）。下面兩個標籤的 HSL 明度都是 50%。' },
        { type: 'example', id: 'ui08-same-lightness' },
        { type: 'p', text: '黃色標籤的相對亮度約 0.93，藍色只有約 0.07：數字一樣的「明度」，看起來一個接近白、一個接近黑。所以黃色要配深色字（13.24:1），配白字只有 1.07:1；藍色正好相反，白字 8.59:1、深色字只有 1.65:1。把左邊的色相從 60 慢慢拉到 240，標籤經過綠與青，最後變成和右邊一樣的深藍，HSL 的明度卻始終是 50%。' },
        { type: 'p', text: '為了讓數字更接近眼睛的感受，也有感知均勻（perceptually uniform）的色彩模型，例如 OKLCH：它同樣用明度、彩度（chroma）與色相三個數字，但相同的明度在不同色相之間看起來比較接近一樣亮，調色階時比較好預測。這一課用 HSL，因為它是理解三個軸最直接的入口；不論用哪一種模型，文字讀不讀得到，最後都要量對比。' },
        { type: 'callout', tone: 'warning', title: 'HSL 明度相同，不代表一樣亮', text: '常見的做法是先選好一個明度，再換色相做出一整組顏色，例如成功的綠、警告的黃、錯誤的紅、資訊的藍都用明度 45%。結果黃與綠明顯比紅和藍亮，同一種文字顏色在有些底色上讀得到、在有些上讀不到。每一個顏色都要分別確認文字的對比，不能用「明度一樣」推論「可讀性一樣」。' },
      ],
    },
    {
      id: 'ui08-contrast', title: '用明度差分出前景與背景',
      blocks: [
        { type: 'p', text: '文字、圖示這些前景（foreground）要從背景（background）裡跳出來，靠的是明暗的差，不是色相的差。橘色與藍綠色在色相環上幾乎相對，稱為互補色（complementary colors），放在一起很「跳」；但如果兩者一樣亮，字的邊緣會糊在底色裡，讀起來很吃力。一個快速的檢查方法是灰階（grayscale）：把畫面去掉色相、只留明暗，字仍然清楚，可讀性就不是靠色相撐起來的。' },
        { type: 'p', text: '這對色覺差異（color vision deficiency）的人特別重要：不容易分辨某些色相的人相當常見，最常見的是不容易分辨紅與綠。灰階不是任何一種色覺差異的模擬，但能很快看出「拿掉色相之後，資訊還在不在」。' },
        { type: 'example', id: 'ui08-grayscale' },
        { type: 'p', text: '紅色圓點與綠色圓點的 HSL 數字差很多，相對亮度卻幾乎一樣，所以灰階預覽裡兩個圓點一樣灰：只靠圓點的顏色，看不出哪一本缺貨。這份書單沒有出問題，是因為圓點旁邊寫了「有現貨」「缺貨」。WCAG 1.4.1 色彩的使用（Use of Color，A 級）要求顏色不能是傳達資訊、表示動作、提示回應或區分元素的唯一視覺方式。把缺貨圓點的明度拉到 80%，灰階預覽裡就分得出兩種圓點；明暗的差能幫忙，但文字或形狀才是可靠的第二條線索。' },
        { type: 'p', text: '文字本身能不能讀，由對比率（contrast ratio）衡量：它由前景與背景的相對亮度算出，從 1:1 到 21:1。WCAG 有三條和對比有關的準則：' },
        { type: 'table', head: ['準則', '等級', '適用', '門檻'], rows: [
          ['1.4.3 對比（最低）', 'AA', '文字與文字的圖片', '一般文字 4.5:1；大型文字 3:1'],
          ['1.4.6 對比（加強）', 'AAA', '文字與文字的圖片', '一般文字 7:1；大型文字 4.5:1'],
          ['1.4.11 非文字對比', 'AA', '元件的邊界與狀態、理解內容需要的圖形', '3:1'],
        ] },
        { type: 'p', text: '大型文字（large text）是 18pt（約 24px）以上，或 14pt（約 18.66px）以上的粗體。這一課的練習以 1.4.3 的 AA 為準：16px 的按鈕文字、14px 的標籤都是一般文字，要 4.5:1。對比率的計算不需要現在學會，只要記得方向：拉開前景與背景的明暗差，對比率就上升；只換色相的效果很難預測，因為 HSL 明度相同的顏色，亮度並不相同。' },
        { type: 'callout', tone: 'warning', title: '互補色不等於高對比', text: '結帳提示用橘色字 hsl(25 85% 50%) 配藍綠色底 hsl(195 70% 50%)：色相相差 170°，對比只有 1.18:1。把橘色調得更鮮豔也沒用，彩度 100% 時反而降到 1.09:1。修正的方向是一個深、一個淺：文字調到明度 30%、底色調到 92%，對比是 6.17:1，兩個色相都還在。第二個設計練習就是這個提示。' },
        { type: 'callout', tone: 'note', title: '檢查量得到的與量不到的', text: '這一課的對比檢查只計算純色的前景與背景。文字放在照片或漸層上時，每個位置的背景都不同，檢查無法判定，也不會算成通過；這種設計要另外處理，例如在文字後面加一塊純色的底，再量那塊底。' },
      ],
    },
    {
      id: 'ui08-emphasis', title: '彩度與強調：鮮豔留給少數元素',
      blocks: [
        { type: 'p', text: '彩度高的顏色會吸引視線，是視覺權重（visual weight）的一個來源：UI02 用大小、粗細、對比與位置排出主次，彩度是同一套工具裡的另一項。也因為它這麼搶眼，彩度要省著用：大面積的表面（surface），例如頁面的底色、卡片、區塊，常用低彩度的顏色；高彩度留給少數需要注意的元素，例如主要按鈕、特價標籤、錯誤訊息。' },
        { type: 'example', id: 'ui08-saturation' },
        { type: 'p', text: '把推薦區的彩度拉到 100%，整塊底色變成鮮明的淺藍，特價標籤與加入購物車都要和它搶注意；把特價標籤的彩度降到 20%，它變成灰褐色，看起來像一般的說明文字，促銷就不再醒目了。另一件事也值得留意：高彩度、中等明度的顏色（例如這個橘色）常常要配深色字，白字在 #f47b25 上只有 2.72:1。鮮豔與可讀是兩個問題，要分開確認。' },
        { type: 'callout', tone: 'note', title: '這是設計指引，練習裡寫成本課的規範', text: '「鮮豔留給少數元素」是常見的設計指引（C），不是唯一正確的做法：節慶活動頁、兒童書的專區常刻意用大片的鮮豔色彩營造氣氛。為了讓練習可以檢查，本課把它寫成具體的數字，例如「表面的彩度 30% 以下」，這是本課的配色規範（B），不是業界一律的標準。' },
      ],
    },
    {
      id: 'ui08-palette', title: '用一個色相調出有主次的配色',
      blocks: [
        { type: 'p', text: '有了三個軸，就能從一個品牌色相推出一整組介面用色。最簡單的做法是固定色相，用明度與彩度分出層次：' },
        { type: 'table', head: ['層次', '明度', '彩度', '上面的文字', '島嶼書店'], rows: [
          ['主要（primary）', '深：30%–48%', '鮮明：55%–85%', '白字', '加入購物車、確認付款'],
          ['次要（secondary）', '淺：約 80%–92%', '中等', '深色字', '分類標籤、選取中的項目'],
          ['表面（surface）', '接近白：92%–98%', '低：30% 以下', '深色字', '書單與卡片的底色'],
        ] },
        { type: 'p', text: '在淺色的頁面上，越深的顏色越重，所以主要元素最深、表面最淺，次要的元素夾在中間。相鄰的層次要差得一眼看得出來：明度 40%、41%、42% 雖然順序正確，看起來仍是同一個顏色。每個層次也要配合上面的文字：深的配白字，淺的配深色字，兩種都要達到 4.5:1。深色主題的層次怎麼安排是另一個問題，不在這一課。' },
        { type: 'p', text: '品牌規範也常用 HSL 的範圍來寫。島嶼書店的品牌藍是：色相 200°–225°、彩度 55%–85%、明度 30%–48%。範圍讓不同的人、不同的元素調出來的藍屬於同一個家族，比只給一個色號有彈性。第一個設計練習要把一個偏離品牌的付款按鈕調回範圍裡；第三個設計練習用同一個色相調出主要、次要與表面三個層次。' },
        { type: 'callout', tone: 'warning', title: '品牌範圍裡的顏色，不一定讀得到', text: 'HSL 的範圍描述的是「像不像我們的藍」，不是「白字讀不讀得到」。hsl(205 80% 46%) 三個數字都在品牌範圍裡，白字卻只有 3.93:1：偏青色的藍在同樣的明度看起來更亮。範圍內的每一個用法仍要量對比；實務上，品牌手冊常直接列出量過對比的色號，供文字與按鈕使用。' },
      ],
    },
    {
      id: 'ui08-workflow', title: '調色的步驟與檢查的分類',
      blocks: [
        { type: 'p', text: '把這一課串起來，替介面調一組顏色可以照這個順序：' },
        { type: 'list', ordered: true, items: [
          '先決定色相：品牌的顏色、狀態的意義（例如錯誤用紅色系）。',
          '依角色決定明度：主要的深、表面的淺，文字放在哪一層，就要和那一層拉開明度差。',
          '依強調的程度決定彩度：大面積的表面低彩度，少數要強調的元素高彩度。',
          '轉成灰階看一次：拿掉色相之後，層次與文字還清楚嗎？',
          '量每一段文字的對比，至少達到 WCAG 1.4.3 的 AA。',
          '確認資訊不只靠顏色傳達（WCAG 1.4.1）：狀態另外有文字、圖示或形狀。',
        ] },
        { type: 'p', text: '這一課的設計練習用控制項作答，不需要寫 CSS；旁邊產生的 CSS 只是讓你看到三個數字最後變成哪些值，可以收合。每一項設計檢查前面標了分類：' },
        { type: 'table', head: ['分類', '意思', '這一課的例子'], rows: [
          ['A 標準', 'WCAG 的可量測要求，沒有達到就是有人讀不到或分不出', '文字對比達到 1.4.3 的 AA；1.4.1 不只靠顏色'],
          ['B 本課規範', '本課或本題為練習設定的限制，換一個團隊可能有不同的設定', '品牌藍的 HSL 範圍、表面的彩度上限、提示要保留原本的色相'],
          ['C 設計指引', '常見的經驗法則，用來提醒，不代表唯一正確的設計', '表面、次要、主要依亮度分出層次'],
        ] },
        { type: 'p', text: 'B 的檢查沒有通過，表示和這一課的約定不同；A 的檢查沒有通過，就是有人讀不到，不能用「品牌規範」或「設計風格」當理由。這一課只用到對比率的門檻；對比率怎麼由兩個顏色的相對亮度一步一步算出來，是 UI10 的內容。' },
        { type: 'callout', tone: 'tip', title: '動手試：把你的畫面轉成灰階', text: '截一張你常用的網站或 App 的畫面，用看圖軟體轉成灰階：主要按鈕還是最先被看見的嗎？哪些文字和底色糊在一起？有沒有只靠紅綠區分的狀態？想自由挑兩個顏色看對比率，可以到互動實驗島的「色彩與無障礙實驗室」試試。' },
      ],
    },
  ],
  examples: [],
  exercises: [],
  quiz: [
    {
      id: 'ui08-q-axes', prompt: '島嶼書店的品牌藍是 hsl(216 72% 42%)。設計師想要同一個色系、但淺很多的顏色，給分類標籤當底色。最直接的調整是哪一個？',
      options: [
        '把色相從 216 改成 60，換成比較亮的黃色',
        '色相與彩度不動，把明度從 42% 提高到 88% 左右',
        '把彩度從 72% 降到 0%',
        '把十六進位色號的每一位數字都加 1',
      ],
      answer: 1,
      explanation: '明度決定顏色離黑或白有多近，只提高明度，就得到同一個藍的淺色版本，色相不變，仍屬於品牌的色系。改色相會變成另一種顏色；彩度降到 0% 是灰色，不會變淺；十六進位的每一位同時屬於紅、綠、藍的某個通道，每位加 1 的變化很小，也不是有意義的「變淺」。這正是用 HSL 調色的好處：每個數字只管一件事。',
    },
    {
      id: 'ui08-q-models', prompt: '關於 #1e5bb8、rgb(30 91 184) 與 hsl(216 72% 42%) 三種寫法，哪一個說法正確？',
      options: [
        '它們描述同一組螢幕顏色，只是寫法不同；整數的 HSL 換算回 RGB 時會四捨五入，可能差 1，眼睛分不出來',
        'HSL 能表示的顏色比十六進位多，所以設計規格只能用 HSL 寫',
        '十六進位比 rgb() 精確，因為它用的是十六進位',
        '三種寫法在不同的瀏覽器會顯示出差很多的顏色，所以一份規格只能用一種寫法',
      ],
      answer: 0,
      explanation: '十六進位與 rgb() 是同樣三個 0–255 的數字，一個用十六進位、一個用十進位寫；HSL 把同一組 sRGB 顏色改用色相、彩度、明度描述，瀏覽器最後都換算成紅、綠、藍。hsl(216 72% 42%) 換算後是 #1e5cb8，和 #1e5bb8 只差綠色的 1。選哪一種寫法看用途：十六進位方便複製與交付，HSL 方便調整與描述範圍。',
    },
    {
      id: 'ui08-q-luminance', prompt: '兩個標籤的底色都是 HSL 彩度 100%、明度 50%：左邊是黃色 hsl(60 100% 50%)，右邊是藍色 hsl(240 100% 50%)。文字顏色要怎麼選？',
      options: [
        '明度相同，所以兩個標籤用同一種文字顏色就好',
        '兩個都用白字，因為明度 50% 剛好在中間',
        '黃色配深色字、藍色配白字：明度的數字相同，眼睛感受到的亮度卻差很多',
        '兩個都用黑字，因為黑字在任何底色上都達到 AA',
      ],
      answer: 2,
      explanation: 'HSL 的明度是三個通道最大值與最小值的平均，不是眼睛感受到的亮度。眼睛對綠與紅比對藍敏感，所以黃色的相對亮度約 0.93，藍色只有約 0.07。白字在黃色上只有 1.07:1，深色字 #1d2b42 是 13.24:1；藍色則相反，白字 8.59:1，深色字只有 1.65:1，換成純黑也只有約 2.4:1。所以不能只看明度的數字選文字顏色，最後要量對比。',
    },
    {
      id: 'ui08-q-perceptual', prompt: '有些團隊改用感知均勻的色彩模型（例如 OKLCH）建立配色。這類模型主要想改善 HSL 的哪一個問題？',
      options: [
        'HSL 不能描述藍色',
        'HSL 寫的顏色在螢幕上無法顯示',
        'HSL 沒有彩度這個軸',
        'HSL 明度相同的顏色看起來不一樣亮；感知均勻的模型讓相同的明度更接近一樣亮，調出的色階比較好預測',
      ],
      answer: 3,
      explanation: 'HSL 是 RGB 的另一種座標，換算簡單，但明度和眼睛的感受不一致：同樣 50% 的黃與藍亮度差很多。感知均勻（perceptually uniform）的模型依眼睛的感受設計明度，換色相時亮度的變化比較小。HSL 可以描述任何 sRGB 顏色，也有彩度這個軸。不論用哪一種模型，文字讀不讀得到仍要量對比。',
    },
    {
      id: 'ui08-q-color-only', prompt: '島嶼書店的書單只用圓點的顏色表示庫存：綠色是有現貨，紅色是缺貨，旁邊沒有任何文字。這個設計最直接的問題是什麼？',
      options: [
        '庫存的資訊只靠顏色傳達，不容易分辨紅與綠的人看不出差別，不符合 WCAG 1.4.1（A 級）；應該加上「有現貨」「缺貨」的文字或不同形狀的圖示',
        '紅與綠是互補色，所以對比率一定不夠，不符合 WCAG 1.4.3',
        '只要把圓點放大到 24px，就算大型文字，可以不管顏色',
        '沒有問題：紅綠燈也是用紅與綠表示，大家都看得懂',
      ],
      answer: 0,
      explanation: 'WCAG 1.4.1 色彩的使用（A 級）要求顏色不能是傳達資訊的唯一視覺方式。最常見的色覺差異正是不容易分辨紅與綠；本課範例的兩個圓點相對亮度又很接近，灰階預覽裡幾乎一樣灰。加上文字或形狀之後，看不出顏色的人也拿得到資訊。1.4.3 管的是文字和背景的對比，不是兩個圓點彼此之間；大型文字的門檻只適用於文字。紅綠燈另有位置的線索，單獨一個圓點沒有。',
    },
    {
      id: 'ui08-q-complement', prompt: '結帳提示用橘色字 hsl(25 85% 50%) 放在藍綠色底 hsl(195 70% 50%) 上，設計師覺得互補色很醒目，但對比只有 1.18:1。最有效的修正是？',
      options: [
        '把橘色的彩度提高到 100%，讓字更鮮豔',
        '把文字的色相改成和底色一樣的藍綠色',
        '把文字放大到 18px，就算大型文字',
        '保留兩個色相，把文字調深（例如明度 30%）、底色調淺（例如明度 92%），拉開明度差',
      ],
      answer: 3,
      explanation: '兩個顏色明暗相近時，不論色相差多遠，灰階預覽裡都會糊在一起。彩度只改變鮮豔的程度，提高到 100% 對比反而降到 1.09:1；改成同一個色相、明度仍相同，更讀不到。大型文字要 24px，或 18.66px 以上的粗體，18px 的一般字重不算。拉開明度差之後，hsl(25 85% 30%) 在 hsl(195 70% 92%) 上是 6.17:1，兩個色相也保留下來。',
    },
    {
      id: 'ui08-q-saturation', prompt: '活動頁的背景、卡片、標籤、按鈕全部用了彩度 90% 以上的顏色，想讓頁面看起來熱鬧。最可能的結果與合理的調整是？',
      options: [
        '每個元素都更醒目，使用者會更快找到「加入購物車」',
        '鮮豔的顏色彼此搶注意，主要行動反而不突出；常見的做法是讓大面積的表面降低彩度，只把高彩度留給少數要強調的元素',
        '頁面一定違反 WCAG 1.4.3，因為彩度太高',
        '應該把所有顏色的彩度都降到 0%，只用灰色的介面最清楚',
      ],
      answer: 1,
      explanation: '彩度帶來視覺權重：每一塊都鮮豔，就沒有一塊特別突出，和「全部都強調就等於沒有強調」是同一個道理。讓表面安靜、只讓少數元素鮮豔，是常見的設計指引，不是唯一的做法；節慶活動頁有時刻意用大片的鮮豔底色。彩度高不等於對比不夠，對比要另外量；全部去色則失去了品牌與狀態的線索。',
    },
    {
      id: 'ui08-q-categories', prompt: '練習裡，「確認付款」的色相、彩度、明度三項【本課規範】都通過了，但【標準】的檢查說白字只有 3.93:1。應該怎麼理解？',
      options: [
        '品牌規範比 WCAG 重要，三項規範都通過就可以了',
        '這是設計指引，可以依設計風格決定要不要修',
        'HSL 的範圍不保證對比：要在品牌範圍裡把明度再調低（或把色相移向偏藍的一側），直到白字達到 4.5:1',
        '把按鈕文字放大到 20px，就適用大型文字的 3:1',
      ],
      answer: 2,
      explanation: '【本課規範】說的是這一課的品牌約定，【標準】說的是 WCAG 1.4.3 的可量測要求：沒有達到，就是有人讀不到。HSL 的明度不是亮度，偏青的藍在同樣的明度看起來更亮，所以範圍內的顏色也可能不夠深。修正的方向是在範圍裡調深，例如 hsl(216 72% 42%) 是 6.40:1。20px 的一般字重仍是一般文字；大型文字要 24px，或 18.66px 以上的粗體。',
    },
  ],
  webCode: {
    modes: ['beginner'],
    examples: [axes, notations, sameLightness, grayscale, saturation],
    exercises: [exBrand, exHint, exTints],
  },
};
