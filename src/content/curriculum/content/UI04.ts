import { designExample, designExercise } from '@/lib/webcode/controls';
import type { WebControl } from '@/lib/webcode/lesson';
import type { LessonContent } from '../schema';

/*
 * UI04 spacing and rhythm: a 4/8 pt system (UI-1). A design lesson of the UI 設計島 taught with the design control panel
 * in the beginner mode (W18): the learner moves labelled controls, the generated CSS is shown and collapsible, and no CSS
 * is written by hand. The pages are small screens of the made-up 島嶼書店 (a signup box, a product card, a checkout
 * summary, a book list, an order list, a book's description). The spacing scale 4, 8, 12, 16, 24, 32, 48 is this lesson's
 * constraint (category B, W16 `scale`), never an industry standard; grouping by distance is guidance (C, W16 `grouping`,
 * a factor of 2 chosen by the exercise); the vertical rhythm puts line heights and gaps on multiples of 4 (`scale` with
 * `step`, B) and keeps body text at 1.5–1.8 times its size (B). Every page's own styles come first and link style.css
 * after them, so the controls' rules apply last; each control's selector is as specific as the page's rule it overrides.
 */

/** This lesson's spacing scale (a team's choice, not a standard). */
const SCALE = [4, 8, 12, 16, 24, 32, 48];
/** The panel's menu of a scale's steps (0 is always allowed: no space at all). */
const STEPS = [0, ...SCALE];
/** A thin light-blue line every 4px behind the text, to see whether each line starts on the grid. */
const GRID = 'background-color: #ffffff; background-image: repeating-linear-gradient(to bottom, transparent 0, transparent 3px, #e3ecf8 3px, #e3ecf8 4px);';

const page = (title: string, css: string, body: string) => `<!DOCTYPE html>
<html lang="zh-Hant">
<head>
  <title>${title}</title>
  <style>
${css}
  </style>
  <link rel="stylesheet" href="style.css">
</head>
<body>
${body}
</body>
</html>`;

const length = (id: string, label: string, selector: string, property: string, min: number, max: number): WebControl =>
  ({ id, label, target: { selector, property }, input: 'length', unit: 'px', min, max, step: 1 });
const step = (id: string, label: string, selector: string, property: string, values = STEPS): WebControl =>
  ({ id, label, target: { selector, property }, input: 'scale', unit: 'px', values });

// ---- examples ---------------------------------------------------------------------------------------------------
/** Two signup boxes: one with eyeballed spacing (the page's own CSS), one whose four spacings are steps of the scale. */
const FORMS = page('新書通知', `    body { margin: 0; font-family: sans-serif; color: #1d2b42; background: #f4f6f9; }
    .shelf { display: flex; align-items: flex-start; column-gap: 24px; padding: 16px; }
    .caption { margin: 0 0 8px; font-size: 14px; line-height: 20px; color: #4a5568; }
    .signup { box-sizing: border-box; width: 240px; padding: 16px; background: #ffffff; border: 1px solid #c8d0dc; }
    .signup > * { display: block; margin: 0; }
    .title { font-size: 18px; line-height: 24px; }
    .label { font-size: 14px; line-height: 20px; }
    .field { box-sizing: border-box; width: 100%; padding: 8px; border: 1px solid #8a94a6; font-size: 16px; line-height: 24px; }
    .send { padding: 8px 16px; border: 0; background: #1e5bb8; color: #ffffff; font-size: 16px; line-height: 24px; }
    #messy { padding: 15px; }
    #messy .title { margin-bottom: 13px; }
    #messy .label { margin-bottom: 6px; }
    #messy .field { margin-bottom: 18px; }`, `  <main class="shelf">
    <section>
      <p class="caption">目測決定的間距</p>
      <form class="signup" id="messy">
        <h2 class="title">新書通知</h2>
        <label class="label" for="m-email">電子郵件</label>
        <input class="field" id="m-email" type="email">
        <button class="send" type="button">訂閱</button>
      </form>
    </section>
    <section>
      <p class="caption">只用本課尺度上的值</p>
      <form class="signup" id="tidy">
        <h2 class="title">新書通知</h2>
        <label class="label" for="t-email">電子郵件</label>
        <input class="field" id="t-email" type="email">
        <button class="send" type="button">訂閱</button>
      </form>
    </section>
  </main>`);
const twoForms = designExample({
  id: 'ui04-two-forms', title: '同一個表單，兩種間距',
  description: '島嶼書店「新書通知」的兩個版本。左邊的間距是目測決定的，寫在頁面裡，不能調整；右邊的四個間距由控制項設定，每個控制項只能選本課尺度上的一格。試著改右邊的值，和左邊比一比。',
  files: { html: FORMS },
  design: {
    mode: 'beginner',
    controls: [
      step('tidy-padding', '右邊表單的內距', '#tidy', 'padding'),
      step('tidy-title', '右邊：標題下方的間距', '#tidy .title', 'margin-bottom'),
      step('tidy-label', '右邊：標籤與欄位之間', '#tidy .label', 'margin-bottom'),
      step('tidy-field', '右邊：欄位與按鈕之間', '#tidy .field', 'margin-bottom'),
    ],
    initial: { 'tidy-padding': 16, 'tidy-title': 16, 'tidy-label': 4, 'tidy-field': 24 },
  },
  observe: [
    { check: 'style', selector: '#messy .title', property: 'margin-bottom', value: '13px', label: '左邊：標題下方是 13px' },
    { check: 'style', selector: '#messy .label', property: 'margin-bottom', value: '6px', label: '左邊：標籤與欄位之間是 6px' },
    { check: 'style', selector: '#messy .field', property: 'margin-bottom', value: '18px', label: '左邊：欄位與按鈕之間是 18px' },
    { check: 'scale', category: 'B', selector: '#tidy > *', properties: ['margin-bottom'], values: SCALE, label: '右邊：每個間距都取自本課的尺度' },
  ],
});

/** A product card and a checkout summary that share three named spacing values (tokens set on :root by the panel). */
const TOKENS = page('間距 token', `    body { margin: 0; font-family: sans-serif; color: #1d2b42; background: #f4f6f9; }
    .screen { display: flex; align-items: flex-start; column-gap: var(--space-l); padding: var(--space-l); }
    .card, .summary { box-sizing: border-box; width: 240px; display: grid; row-gap: var(--space-s); padding: var(--space-m); background: #ffffff; border: 1px solid #c8d0dc; }
    .title { margin: 0; font-size: 18px; line-height: 24px; }
    .price, .line { margin: 0; font-size: 16px; line-height: 24px; }
    .buy { margin: 0; padding: var(--space-s) var(--space-m); border: 0; background: #1e5bb8; color: #ffffff; font-size: 16px; line-height: 24px; }`, `  <main class="screen">
    <article class="card">
      <h2 class="title">海風與燈塔</h2>
      <p class="price">NT$ 360</p>
      <button class="buy" type="button">加入購物車</button>
    </article>
    <section class="summary">
      <h2 class="title">結帳摘要</h2>
      <p class="line">商品合計 NT$ 880</p>
      <p class="line">運費 NT$ 60</p>
      <button class="buy" type="button">前往付款</button>
    </section>
  </main>`);
const tokens = designExample({
  id: 'ui04-tokens', title: '替尺度的格子取名字',
  description: '書卡與結帳摘要共用三個有名字的間距：`--space-s`（元素之間）、`--space-m`（元件的內距）、`--space-l`（元件之間與頁面的留白）。每個控制項只能選尺度上的幾格。改一個名字的值，所有用到它的地方一起變。',
  files: { html: TOKENS },
  design: {
    mode: 'beginner',
    controls: [
      { id: 'space-s', label: '小間距（--space-s）', target: { variable: '--space-s' }, input: 'scale', unit: 'px', values: [4, 8, 12] },
      { id: 'space-m', label: '中間距（--space-m）', target: { variable: '--space-m' }, input: 'scale', unit: 'px', values: [12, 16, 24] },
      { id: 'space-l', label: '大間距（--space-l）', target: { variable: '--space-l' }, input: 'scale', unit: 'px', values: [24, 32, 48] },
    ],
    initial: { 'space-s': 8, 'space-m': 16, 'space-l': 24 },
  },
  observe: [
    { check: 'same', category: 'B', selector: '.card, .summary', properties: ['padding-top', 'row-gap'], label: '書卡與結帳摘要的內距、元素之間的間距都相同：來自同一組名字' },
    { check: 'scale', category: 'B', selector: '.card, .summary, .buy', properties: ['padding-top', 'padding-left'], values: SCALE, label: '兩個元件與按鈕的內距都在本課的尺度上' },
    { check: 'style', selector: '.screen', property: 'column-gap', value: '24px', label: '兩個元件之間是 `--space-l` 的 24px' },
  ],
});

/** A book list without frames: three books grouped by spacing alone, with three levels of relation. */
const BOOKS = page('本週選書', `    body { margin: 0; font-family: sans-serif; color: #1d2b42; background: #ffffff; }
    .heading { margin: 16px 16px 0; font-size: 20px; line-height: 28px; }
    .list { display: grid; width: 320px; padding: 16px; }
    .book > * { margin: 0; }
    .title { font-size: 18px; line-height: 24px; }
    .author { font-size: 14px; line-height: 20px; color: #4a5568; }
    .price { font-size: 16px; line-height: 24px; font-weight: 700; }`, `  <h1 class="heading">本週選書</h1>
  <section class="list">
    <article class="book">
      <h2 class="title">海風與燈塔</h2>
      <p class="author">林小島 著</p>
      <p class="price">NT$ 360</p>
    </article>
    <article class="book">
      <h2 class="title">島嶼植物圖鑑</h2>
      <p class="author">陳青苔 著</p>
      <p class="price">NT$ 520</p>
    </article>
    <article class="book">
      <h2 class="title">潮間帶散步</h2>
      <p class="author">王小潮 著</p>
      <p class="price">NT$ 420</p>
    </article>
  </section>`);
const bookList = designExample({
  id: 'ui04-book-list', title: '三種關係，三格間距',
  description: '本週選書的三本書沒有外框，只靠間距分組。三個控制項分別是書名與作者之間、作者與價格之間、書與書之間的間距，都只能選本課尺度上的一格。',
  files: { html: BOOKS },
  design: {
    mode: 'beginner',
    controls: [
      step('title-gap', '書名與作者之間', '.title', 'margin-bottom'),
      step('author-gap', '作者與價格之間', '.author', 'margin-bottom'),
      step('book-gap', '書與書之間', '.list', 'row-gap'),
    ],
    initial: { 'title-gap': 4, 'author-gap': 8, 'book-gap': 24 },
  },
  observe: [
    { check: 'grouping', category: 'C', selector: '.book > *', groups: [3, 3, 3], factor: 2, label: '書與書之間（24px）至少是一本書裡最大間距（8px）的 2 倍：三本書分成三組' },
    { check: 'grouping', category: 'C', selector: '.book > *', groups: [2, 1, 2, 1, 2, 1], factor: 2, label: '作者與價格之間（8px）是書名與作者之間（4px）的 2 倍：書名和作者先成一組' },
    { check: 'scale', category: 'B', selector: '.book > *', properties: ['margin-bottom'], values: SCALE, label: '書裡的間距都取自本課的尺度' },
  ],
});

/** A short note on a 4px grid: line heights and gaps on multiples of 4. */
const NOTE = page('店長的話', `    body { margin: 0; font-family: sans-serif; color: #1d2b42; background: #ffffff; }
    .note { width: 360px; padding: 16px; ${GRID} }
    .heading { margin: 0 0 8px; font-size: 24px; line-height: 32px; }
    .body { margin: 0; font-size: 16px; }`, `  <article class="note">
    <h2 class="heading">店長的話</h2>
    <p class="body">島嶼書店開在港口旁的老倉庫裡。我們每週挑三本書放在門口的長桌上，有新書，也有放了很多年、值得再讀一次的舊書。</p>
    <p class="body">如果你不知道從哪一本開始，可以問問櫃台的店員。我們不一定讀過每一本書，但很樂意陪你一起翻翻看。</p>
  </article>`);
const noteRhythm = designExample({
  id: 'ui04-note-rhythm', title: '落在 4 的網格上的文字',
  description: '「店長的話」的標題與兩段內文。背景的淺藍色細線每 4px 一條，用來對照每一行是否從網格線開始。兩個控制項是內文的行高與段落之間的間距。',
  files: { html: NOTE },
  design: {
    mode: 'beginner',
    controls: [
      length('body-line', '內文的行高', '.body', 'line-height', 16, 40),
      length('body-gap', '段落之間的間距', '.body', 'margin-bottom', 0, 48),
    ],
    initial: { 'body-line': 24, 'body-gap': 16 },
  },
  observe: [
    { check: 'scale', category: 'B', selector: '.note > *', properties: ['line-height'], step: 4, label: '標題（32px）與內文（24px）的行高都是 4 的倍數' },
    { check: 'scale', category: 'B', selector: '.note > *', properties: ['margin-bottom'], step: 4, label: '標題下方（8px）與段落之間（16px）都是 4 的倍數' },
    { check: 'scale', category: 'B', selector: '.body', properties: ['line-height'], per: 'em', min: 1.5, max: 1.8, label: '內文的行高是字級的 1.5 倍，在本課的可讀範圍 1.5–1.8 倍之內' },
  ],
});

// ---- exercises --------------------------------------------------------------------------------------------------
const CARD = page('海風與燈塔', `    body { margin: 0; font-family: sans-serif; color: #1d2b42; background: #f4f6f9; }
    .card { box-sizing: border-box; width: 240px; margin: 16px; padding: 16px; background: #ffffff; border: 1px solid #c8d0dc; }
    .title { margin: 0; font-size: 20px; line-height: 28px; }
    .author { margin: 0; font-size: 14px; line-height: 20px; color: #4a5568; }
    .price { margin: 0; font-size: 16px; line-height: 24px; font-weight: 700; }
    .buy { display: block; margin: 0; padding: 8px 16px; border: 0; background: #1e5bb8; color: #ffffff; font-size: 16px; line-height: 24px; }`, `  <article class="card">
    <h2 class="title">海風與燈塔</h2>
    <p class="author">林小島 著</p>
    <p class="price">NT$ 360</p>
    <button class="buy" type="button">加入購物車</button>
  </article>`);
const exCard = designExercise({
  id: 'ui04-x-card', title: '把零亂的商品卡間距放回尺度上',
  statement: '這張商品卡的五個間距都是目測決定的。用控制項把它們改成本課尺度（4、8、12、16、24、32、48）上的值，並讓書的資訊（書名、作者、價格）和按鈕分成兩組。動手之前先按一次「檢查」，讀讀哪些值不在尺度上。',
  hints: [
    '先按「檢查」：間距尺度那幾項的訊息會列出每一個不在尺度上的元素與它的值，照著清單一個一個改。',
    '不要只找最接近的一格。書名與作者最親近，用最小的格子；作者與價格是同一組；價格和按鈕之間是兩組的界線，要明顯大一些。',
    '本練習的分組門檻：價格下方的間距至少是書名、作者下方間距的 2 倍。',
  ],
  explanation: '參考解答：卡片的內距 16px、書名下方 4px、作者下方 8px、價格下方 16px、按鈕的上下內距 8px。原本的 14、5、11、18、7 和尺度上的格子只差 1 到 3px，眼睛幾乎看不出差別，所以那些差異沒有傳達任何意思，只是多出來的決定，換一個畫面又會是另一組數字。改到尺度上時，保留原本想表達的關係：書名與作者最近（4），同一本書的其他資訊是下一級（8），按鈕是另一組（16，是 8 的 2 倍）。價格下方改成 24 也通過，卡片會鬆一點；內距改成 12 會緊湊一點，兩種都合理，要看這張卡片放在多擠的畫面裡。三項尺度檢查是本課的設計限制，不是業界一律的標準；分組的 2 倍是本練習為了讓分組看得出來而選的指引門檻。',
  fixed: { html: CARD },
  design: {
    mode: 'beginner',
    controls: [
      length('card-padding', '卡片的內距', '.card', 'padding', 0, 48),
      length('title-gap', '書名下方的間距', '.title', 'margin-bottom', 0, 48),
      length('author-gap', '作者下方的間距', '.author', 'margin-bottom', 0, 48),
      length('price-gap', '價格下方的間距', '.price', 'margin-bottom', 0, 48),
      length('buy-padding', '按鈕的上下內距', '.buy', 'padding-block', 0, 24),
    ],
    initial: { 'card-padding': 14, 'title-gap': 5, 'author-gap': 11, 'price-gap': 18, 'buy-padding': 7 },
  },
  solution: { 'card-padding': 16, 'title-gap': 4, 'author-gap': 8, 'price-gap': 16, 'buy-padding': 8 },
  steps: [
    { check: 'scale', category: 'B', selector: '.card', properties: ['padding-top', 'padding-right', 'padding-bottom', 'padding-left'], values: SCALE, label: '卡片的內距在本課的間距尺度上' },
    { check: 'scale', category: 'B', selector: '.card > *', properties: ['margin-top', 'margin-bottom'], values: SCALE, label: '卡片裡元素之間的間距在本課的間距尺度上' },
    { check: 'scale', category: 'B', selector: '.buy', properties: ['padding-top', 'padding-right', 'padding-bottom', 'padding-left'], values: SCALE, label: '按鈕的內距在本課的間距尺度上' },
    { check: 'grouping', category: 'C', selector: '.card > *', groups: [3, 1], factor: 2, label: '書的資訊與按鈕分成兩組（本練習的門檻：組間至少是組內的 2 倍）' },
  ],
  mistakes: [
    { state: { 'card-padding': 16, 'title-gap': 4, 'author-gap': 12, 'price-gap': 16, 'buy-padding': 8 }, why: '每個值都四捨五入到最接近的一格：數字都在尺度上了，但作者下方 12px、價格下方 16px 只差 4px，按鈕看起來和書的資訊仍是同一組。', fails: '書的資訊與按鈕分成兩組（本練習的門檻：組間至少是組內的 2 倍）' },
    { state: { 'card-padding': 16, 'title-gap': 4, 'author-gap': 8, 'price-gap': 20, 'buy-padding': 8 }, why: '價格下方用了 20px：20 是 4 的倍數，卻不在本課的尺度上（16 的下一格是 24）。', fails: '卡片裡元素之間的間距在本課的間距尺度上' },
    { state: { 'title-gap': 4, 'author-gap': 8, 'price-gap': 16 }, why: '只整理了卡片裡文字之間的間距，卡片的內距 14px 與按鈕的上下內距 7px 都沒有改。', fails: '卡片的內距在本課的間距尺度上' },
  ],
});

const ORDERS = page('我的訂單', `    body { margin: 0; font-family: sans-serif; color: #1d2b42; background: #ffffff; }
    .heading { margin: 16px 16px 0; font-size: 20px; line-height: 28px; }
    .orders { display: grid; width: 320px; padding: 16px; }
    .order { display: grid; }
    .order > p { margin: 0; font-size: 16px; line-height: 24px; }
    .meta { color: #4a5568; }
    .total { font-weight: 700; }`, `  <h1 class="heading">我的訂單</h1>
  <section class="orders">
    <article class="order">
      <p class="meta">訂單編號 1024</p>
      <p class="items">海風與燈塔、島嶼植物圖鑑</p>
      <p class="total">合計 NT$ 880</p>
    </article>
    <article class="order">
      <p class="meta">訂單編號 1031</p>
      <p class="items">潮間帶散步</p>
      <p class="total">合計 NT$ 420</p>
    </article>
    <article class="order">
      <p class="meta">訂單編號 1047</p>
      <p class="items">燈塔守護人、海風與燈塔</p>
      <p class="total">合計 NT$ 760</p>
    </article>
  </section>`);
const exOrders = designExercise({
  id: 'ui04-x-orders', title: '我的訂單：同一筆訂單靠在一起',
  statement: '「我的訂單」清單沒有外框，每一筆訂單有三行：訂單編號、書名、合計。現在每一行之間都是 12px：數值很一致，卻看不出哪三行屬於同一筆訂單。用兩個控制項調整：訂單裡各行之間要近，訂單與訂單之間要明顯遠，兩個值都取自本課的尺度。',
  hints: [
    '先問關係：同一筆訂單的三行關係近，不同訂單之間關係遠。關係近的用小的格子，關係遠的用大的格子。',
    '本練習的門檻是訂單之間至少是訂單裡各行間距的 2 倍；兩個值都要在 4、8、12、16、24、32、48 裡。',
  ],
  explanation: '參考解答：訂單裡各行之間 4px，訂單與訂單之間 24px。兩者差了 6 倍，三筆訂單一眼就分成三組，合計也清楚地屬於上面那筆訂單。全部 12px 時九行等距，讀起來像一張九行的清單；兩個值顛倒時，合計反而比較靠近下一筆訂單的編號，讀的人可能把金額對錯訂單。8 與 24、4 與 16 也都通過：差距越大，分組越明顯，但清單也越長，要依畫面的空間取捨。2 倍是本練習為了讓分組看得出來而選的門檻，屬於設計指引，不是唯一正確的比例；加上分隔線或外框也能分組，代價是畫面多了線條。',
  fixed: { html: ORDERS },
  design: {
    mode: 'beginner',
    controls: [
      length('line-gap', '訂單裡各行之間的間距', '.order', 'row-gap', 0, 48),
      length('order-gap', '訂單與訂單之間的間距', '.orders', 'row-gap', 0, 48),
    ],
    initial: { 'line-gap': 12, 'order-gap': 12 },
  },
  solution: { 'line-gap': 4, 'order-gap': 24 },
  steps: [
    { check: 'grouping', category: 'C', selector: '.order > *', groups: [3, 3, 3], factor: 2, label: '同一筆訂單的三行靠在一起（本練習的門檻：訂單之間至少是各行間距的 2 倍）' },
    { check: 'scale', category: 'B', selector: '.order', properties: ['row-gap'], values: SCALE, label: '訂單裡各行的間距在本課的間距尺度上' },
    { check: 'scale', category: 'B', selector: '.orders', properties: ['row-gap'], values: SCALE, label: '訂單之間的間距在本課的間距尺度上' },
  ],
  mistakes: [
    { state: { 'line-gap': 24, 'order-gap': 12 }, why: '兩個值弄反了：各行之間 24px、訂單之間 12px，合計看起來比較靠近下一筆訂單的編號。', fails: '同一筆訂單的三行靠在一起（本練習的門檻：訂單之間至少是各行間距的 2 倍）' },
    { state: { 'order-gap': 16 }, why: '訂單之間只比各行多 4px，眼睛分不出兩種距離，清單仍像一整串。', fails: '同一筆訂單的三行靠在一起（本練習的門檻：訂單之間至少是各行間距的 2 倍）' },
    { state: { 'line-gap': 4, 'order-gap': 20 }, why: '分組清楚了，但 20px 不在本課的尺度上：16 的下一格是 24。', fails: '訂單之間的間距在本課的間距尺度上' },
  ],
});

const INTRO = page('海風與燈塔：書籍介紹', `    body { margin: 0; font-family: sans-serif; color: #1d2b42; background: #ffffff; }
    .intro { width: 360px; padding: 16px; ${GRID} }
    .heading { margin: 0; font-size: 24px; }
    .body { margin: 0; font-size: 16px; }`, `  <article class="intro">
    <h2 class="heading">海風與燈塔</h2>
    <p class="body">一座只有兩百人的小島，一位守了三十年燈塔的老人，和一個暑假來島上打工的高中生。兩個人每天傍晚爬上燈塔，一起擦亮那面巨大的透鏡。</p>
    <p class="body">書裡沒有驚險的情節，只有潮汐、天氣與一次次的交班。作者用很慢的節奏，寫出一個地方怎麼被一盞燈照亮。</p>
    <p class="body">適合在睡前讀幾頁，也適合帶到海邊。書末附有小島的手繪地圖，以及燈塔內部的構造圖。</p>
  </article>`);
const exIntro = designExercise({
  id: 'ui04-x-intro', title: '書籍介紹的垂直節奏',
  statement: '這段書籍介紹的行高與間距是隨手調的：標題行高 30px、內文行高 26px、標題下方與段落之間都是 10px。用控制項讓標題與內文的行高、標題與段落下方的間距都落在 4 的倍數上，並讓內文的行高維持在字級的 1.5–1.8 倍。背景的淺藍色細線每 4px 一條，可以對照著看。',
  hints: [
    '內文是 16px：在 1.5–1.8 倍之間、又是 4 的倍數的行高只有 24px 和 28px。',
    '標題是 24px：行高 32px 是 4 的倍數，約是字級的 1.33 倍。段落之間可以取一整行（和內文的行高一樣），或 16px。',
    '檢查的訊息會列出每一個不是 4 的倍數的值，照著清單改。',
  ],
  explanation: '參考解答：標題行高 32px、標題下方 8px、內文行高 24px（字級的 1.5 倍）、段落之間 24px（剛好空一行）。所有數字都是 4 的倍數，每一段的開頭與每一行都從 4px 的網格線開始，畫面由上往下有固定的拍子。26px 的行高看起來和 24、28 差不多，卻會讓一段裡每隔一行就落在網格線之間；32px 雖然是 4 的倍數，卻是字級的 2 倍，行與行太散，段落讀起來像一行行分開的句子。標題下方只用 8px，讓標題貼近它介紹的內文。內文 28px、段落之間 16px 也通過，是比較寬鬆的另一種節奏。4 的倍數與 1.5–1.8 倍都是本課的設計限制：前者是本課選的節奏單位，後者是本課選的可讀範圍，不是業界一律的標準。',
  fixed: { html: INTRO },
  design: {
    mode: 'beginner',
    controls: [
      length('heading-line', '標題的行高', '.heading', 'line-height', 20, 48),
      length('heading-gap', '標題下方的間距', '.heading', 'margin-bottom', 0, 48),
      length('body-line', '內文的行高', '.body', 'line-height', 16, 40),
      length('body-gap', '段落之間的間距', '.body', 'margin-bottom', 0, 48),
    ],
    initial: { 'heading-line': 30, 'heading-gap': 10, 'body-line': 26, 'body-gap': 10 },
  },
  solution: { 'heading-line': 32, 'heading-gap': 8, 'body-line': 24, 'body-gap': 24 },
  steps: [
    { check: 'scale', category: 'B', selector: '.intro > *', properties: ['line-height'], step: 4, label: '標題與內文的行高都是 4 的倍數（本課的節奏單位）' },
    { check: 'scale', category: 'B', selector: '.intro > *', properties: ['margin-bottom'], step: 4, label: '標題與段落下方的間距都是 4 的倍數' },
    { check: 'scale', category: 'B', selector: '.body', properties: ['line-height'], per: 'em', min: 1.5, max: 1.8, label: '內文的行高是字級的 1.5–1.8 倍（本課的可讀範圍）' },
  ],
  mistakes: [
    { state: { 'heading-line': 32, 'heading-gap': 8, 'body-gap': 24 }, why: '內文的行高還是 26px：在 1.5–1.8 倍之間，卻不是 4 的倍數，一段裡每隔一行就落在網格線之間。', fails: '標題與內文的行高都是 4 的倍數（本課的節奏單位）' },
    { state: { 'heading-line': 32, 'heading-gap': 8, 'body-line': 32, 'body-gap': 24 }, why: '內文的行高改成 32px：是 4 的倍數，但字級的 2 倍超出本課的可讀範圍，行與行太散。', fails: '內文的行高是字級的 1.5–1.8 倍（本課的可讀範圍）' },
    { state: { 'heading-line': 32, 'body-line': 24 }, why: '只改了行高：標題下方與段落之間仍是 10px，不是 4 的倍數，第一段與第三段整段落在網格線之間。', fails: '標題與段落下方的間距都是 4 的倍數' },
  ],
});

export const UI04: LessonContent = {
  lessonId: 'UI04',
  motivation: '島嶼書店的商品卡裡，書名下方 5px、作者下方 11px、價格與按鈕之間 18px，每個數字都是當時「看起來差不多」決定的；換一個頁面、換一個人，又是另一組數字。這一課用一組間距尺度（spacing scale）取代目測：先約定少數幾格可以用的值，再依元素之間關係的遠近選格子，最後讓文字的行高（line height）與段落之間的距離也落在同一個節奏上。學完之後，你能把一個間距零亂的畫面整理成一致的節奏，也說得出每一個間距為什麼是這個值。這一課只用控制項作答，不需要寫 CSS。',
  sections: [
    {
      id: 'ui04-why', title: '為什麼需要間距尺度',
      blocks: [
        { type: 'p', text: '間距（spacing）是元素之間與元素內部的空白：卡片邊框以內圍著內容的內距（padding）、元素和鄰居之間的外距（margin）、段落之間的距離。它不畫任何東西，卻決定了哪些東西看起來屬於同一組（UI03 的接近性，proximity），也決定一個畫面讀起來是整齊還是零亂。' },
        { type: 'p', text: '沒有共同的規則時，每一個間距都是當下的判斷：這裡 6px「剛好」，那裡 13px「比較舒服」。單看一個值都說得過去，問題出在累積：同一種關係在不同畫面用了不同的值，差 2、3px 的地方眼睛分不出來，卻每次都要有人決定、記住，再在下一個畫面重做一次。下面是島嶼書店「新書通知」的兩個版本。' },
        { type: 'example', id: 'ui04-two-forms' },
        { type: 'p', text: '左邊的四個值 15、13、6、18 彼此沒有關係；右邊只用了 4、16、24 三格，關係一眼就看得出來：標籤和它的欄位最近（4px），標題和下面的內容隔一級（16px），按鈕離欄位最遠（24px），因為送出是另一件事。兩張表單看起來差不多，差別在右邊的每個值都說得出理由，換到別的畫面也會用同樣的值。這就是間距尺度（spacing scale）：一組事先約定、數量不多的間距值，畫面上的間距只從裡面選。' },
        { type: 'list', items: [
          '一致：同一種關係在每個畫面用同一個值，使用者看久了會「讀懂」間距：靠得近的是一組。',
          '少做決定：從 7 格裡選，而不是從 0 到 48 的任何數字裡選；省下來的注意力留給真正需要判斷的地方。',
          '好溝通：設計稿與程式說同一組數字，「這裡用 16」比「大概 15 左右」清楚，交接時也不會走樣。',
          '好檢查：不在尺度上的值，就是要問一句「為什麼」的地方。',
        ] },
        { type: 'callout', tone: 'note', title: '尺度是團隊的選擇', text: '本課的尺度是 4、8、12、16、24、32、48（px）。它是這一課的設計限制，檢查上標成【本課規範】（B），不是業界一律的標準。其他團隊可能用 5 的倍數、6 的倍數、以字級為單位的尺度，或格數不同的尺度；同一個產品裡大家用同一組，比選哪一組更重要。' },
      ],
    },
    {
      id: 'ui04-system', title: '4／8 pt 系統：一種常見的約定',
      blocks: [
        { type: 'p', text: '4／8 pt 系統（4/8 pt system）是一種常見的約定：間距與元件的尺寸用 8 的倍數，需要更細的地方用 4。名稱裡的 pt（point，點）來自一些平台與設計工具使用、和裝置像素無關的單位；在網頁上對應的是 CSS 的 `px`，它同樣是和裝置像素無關的參考單位，所以本課的值都寫成 px。' },
        { type: 'p', text: '為什麼是 4 和 8？理由是算術，不是規定。高密度的螢幕會把 1 個 CSS px 畫成 1.5、2 或 3 個裝置像素：4 的倍數乘上 1.5 仍是整數（4 → 6、12 → 18），5 或 7 乘上 1.5 就會出現半個像素（5 → 7.5），邊緣可能變得模糊。8 可以一路對半分成 4、2，排列元件時好算；4 留給圖示與文字之間這類很小的距離。' },
        { type: 'p', text: '尺度也不是「所有 4 的倍數」。4 到 48 之間 4 的倍數有 12 個，選項太多就又回到每次都要猶豫的情況；而且 20 和 24 這樣相鄰的兩格只差 4px，放在同一個畫面上看不出是兩種關係。所以本課的尺度在小的地方每 4 一格，大的地方跳得比較遠：值越大，眼睛需要越大的差距才分得出來。' },
        { type: 'table', head: ['格', '值', '常見的用法（例子，不是規定）'], rows: [
          ['1', '4px', '圖示與文字之間、書名與作者這種最緊密的關係'],
          ['2', '8px', '同一組裡的元素之間、按鈕的上下內距'],
          ['3', '12px', '小元件的內距、比較緊湊的清單'],
          ['4', '16px', '卡片的內距、同一張卡片裡的兩組之間'],
          ['5', '24px', '卡片與卡片之間、段落之間'],
          ['6', '32px', '頁面裡的區塊之間'],
          ['7', '48px', '大區塊之間、頁面上下的留白'],
        ] },
        { type: 'p', text: '團隊定義尺度時，通常會替每一格取名字，元件只寫名字、不寫數字。下面的書卡與結帳摘要用同一組三個名字：`--space-s`、`--space-m`、`--space-l`。' },
        { type: 'example', id: 'ui04-tokens' },
        { type: 'p', text: '兩個元件的內距都是 `--space-m`，元素之間都是 `--space-s`。把「中間距」從 16px 改成 24px，書卡、結帳摘要與兩個按鈕的左右內距一起變：決定只做一次，所有用到它的地方都跟著一致。名字說的是角色（小、中、大），不是數值；如果叫 `--space-16`，值改成 24 之後名字就說錯了。這種有名字的設計值叫做設計 token（design token），設計系統（design system）會把它們整理成整個產品共用的一套。每個控制項只能選尺度上的幾格，這也正是尺度的意思：可以調整，但只在約定好的格子之間調。' },
        { type: 'callout', tone: 'warning', title: '4／8 pt 不是標準，4 的倍數也不是尺度', text: '4／8 pt 系統常被說成「業界標準」，其實沒有任何標準規定間距要是 8 的倍數，它是一種常見的約定。所以本課的間距檢查都標成【本課規範】：意思是「這一課選了這組值」。換到一個用 5 的倍數的團隊，你的 8px 反而是不一致的那一個。另一個常見的誤會是把「4 的倍數」當成尺度：20、28、36 都是 4 的倍數，卻不在本課的尺度上。' },
      ],
    },
    {
      id: 'ui04-relation', title: '依關係遠近選間距：內小外大',
      blocks: [
        { type: 'p', text: '有了尺度，下一個問題是每個地方用哪一格。原則來自 UI03 的接近性：關係越近，間距越小。先分清楚三種空白：內距是元素邊框以內、圍著內容的空白；外距是元素邊框以外、和鄰居之間的空白；容器裡項目之間的間隔（gap）也是一種外側的距離。「內小外大」說的是：一個群組裡面的間距，要比這個群組和其他群組之間的間距小。' },
        { type: 'p', text: '島嶼書店的「本週選書」沒有替每本書加外框，三本書能不能分得開，全靠間距。每一本書有三行：書名、作者、價格。' },
        { type: 'example', id: 'ui04-book-list' },
        { type: 'p', text: '這個清單用了三格：書名與作者之間 4px（它們一起說出「這是哪一本書」），作者與價格之間 8px（同一本書，但價格是另一種資訊），書與書之間 24px。三種關係、三格尺度，而且相鄰兩級至少差 2 倍：4 到 8 是 2 倍，8 到 24 是 3 倍。眼睛判斷分組看的是相對的距離，只差 4px 的兩種間距，很難被讀成兩種關係。把價格和書名排成一組也可以，那是另一種合理的設計；重點是你說得出每一格代表的關係。' },
        { type: 'table', head: ['關係', '例子', '一種合理的選擇'], rows: [
          ['同一個元素的部分', '圖示和它旁邊的文字', '4px'],
          ['同一組裡的元素', '書名與作者、標籤與欄位', '4–8px'],
          ['同一張卡片裡的不同組', '書的資訊與「加入購物車」按鈕', '16px'],
          ['卡片與卡片、清單的項目之間', '本週選書的三本書', '24px'],
          ['頁面的大區塊之間', '選書區與頁尾', '32–48px'],
        ] },
        { type: 'p', text: '本課的分組檢查量的是相鄰兩個元素之間的距離，練習用「組間至少是組內的 2 倍」當門檻。這個 2 倍是本課為了讓分組看得出來而選的數字，檢查上標成【設計指引】（C）：它提醒常見的做法，不代表只有這個比例才是對的。' },
        { type: 'p', text: '有外框或底色的卡片，外框本身就畫出了組（UI03 的共同區域）。這時常見的指引是卡片的內距不要大於卡片之間的距離：內距 24px、卡片之間只有 8px 時，一疊卡片看起來像一條條色帶，邊界在哪裡反而不清楚；改成內距 16px、卡片之間 24px，每一張就各自成為一塊。分組檢查量的是元素之間的距離，不直接比較內距與卡片之間的距離，所以這一條留在課文與測驗。' },
        { type: 'callout', tone: 'tip', title: '動手試：把兩種關係弄反', text: '在範例裡把「書與書之間」改成 8px：第一本的價格和第二本的書名，變得和作者與價格一樣近，清單讀起來像一整串。再把「書名與作者之間」改成 24px：作者看起來比較靠近下一行的價格，而不是上面的書名。改回 4、8、24，三本書又各自成組。' },
      ],
    },
    {
      id: 'ui04-rhythm-section', title: '垂直節奏：行高與段距',
      blocks: [
        { type: 'p', text: '間距不只在元件之間，也在文字裡。行高是一行文字佔的高度，段距（paragraph spacing）是段落之間的空白。垂直節奏（vertical rhythm）指的是畫面由上往下的這些距離都來自同一個單位，讀起來像固定的拍子。本課把行高與段距都放在 4 的倍數上，也就是放在 4px 的網格（grid）上：這是本課選的節奏單位（【本課規範】），不是規則；也有團隊用 8，或不要求文字的節奏。' },
        { type: 'example', id: 'ui04-note-rhythm' },
        { type: 'p', text: '背景的淺藍色細線每 4px 一條。標題 24px、行高 32px，下方 8px；內文 16px、行高 24px（字級的 1.5 倍），段落之間 16px。每一個數字都是 4 的倍數，所以每一行的行框（line box）都從某一條網格線開始。把內文的行高拉到 26px 試試：第二行從段落開頭往下 26px 開始，落在兩條線之間，之後每隔一行就和網格錯開；如果旁邊另一欄的文字用 24px，兩欄的行會越走越不齊。' },
        { type: 'p', text: '節奏之外，內文還要好讀。本課對內文行高另有一個範圍：字級的 1.5–1.8 倍（同樣是【本課規範】）。兩個條件一起看，16px 的內文可以用 24px（1.5 倍）或 28px（1.75 倍）；32px 雖然是 4 的倍數，卻是 2 倍，行與行太散，一段文字讀起來像一行行分開的句子。以倍數寫行高時要算一下：1.6 倍看起來很合理，16 × 1.6 = 25.6px 卻不在 4 的網格上。' },
        { type: 'p', text: '段距也是一種關係：同一段的行與行最近，段落之間遠一點，標題貼近它介紹的內文。段距取一整行（和行高一樣）讀起來像空一行；取 16px 比較緊湊。如果內文行高是 28px，「空一行」就是 28px：它是 4 的倍數，卻不在本課的間距尺度上。這時團隊要選一條：把 28 加進尺度，或讓段距用尺度上的 24 或 32。兩種都合理，重要的是寫下來，讓每個畫面做同樣的選擇。' },
        { type: 'callout', tone: 'note', title: '基線網格是一種選擇', text: '有些團隊要求所有文字的基線（baseline，文字底部對齊的那條線）都壓在同一組網格線上，這需要依字型逐一微調，換了字型就要重算。也有團隊只要求行高與間距是 4 的倍數，不追究基線的位置。本課量的是行框的高度與元素之間的距離，不量字形的基線，因為基線的位置依字型與作業系統而不同。' },
      ],
    },
    {
      id: 'ui04-audit', title: '檢查不一致的間距',
      blocks: [
        { type: 'p', text: '接手一個間距零亂的畫面，不要從「看起來哪裡怪」開始，而是照一個固定的流程，把每一個間距都過一次：' },
        { type: 'list', ordered: true, items: [
          '列出每一個間距：內距、外距、項目之間的間隔，記下是哪個元素、多少 px。',
          '對照尺度：在尺度上的留著，不在的標出來。',
          '問它表達的關係：這兩個元素是同一組嗎？是哪一級的關係？再選符合那一級的格子。',
          '看整體：同一種關係是不是在每個地方都用同一格？相鄰兩級是不是差得夠多？',
        ] },
        { type: 'p', text: '練習裡的檢查會替你做前兩步。在商品卡的練習按下「檢查」，「卡片裡元素之間的間距」那一項的訊息會寫出：有 3 處不符合（要在尺度上：4、8、12、16、24、32、48），接著逐一列出 `<h2.title>` 的 margin-bottom 是 5px、`<p.author>` 的 margin-bottom 是 11px、`<p.price>` 的 margin-bottom 是 18px。`<h2.title>` 指的是 class 為 title 的標題（書名），`margin-bottom` 是它下方的外距。「找出不一致的間距」就是讀這份清單：每一項都是一個要問「為什麼」的地方。' },
        { type: 'p', text: '訊息的開頭說明這一項是哪一種要求。【本課規範】（B）表示這是本課設定的設計限制，例如間距尺度與 4 的倍數；分組那一項的開頭是【設計指引】（C），表示它是常見做法的提醒，不代表唯一正確的設計。這一課沒有【標準】（A）的檢查：沒有任何標準規定間距要取自哪一組尺度，選哪一組是團隊的決定。' },
        { type: 'callout', tone: 'warning', title: '四捨五入不一定對', text: '把每個值改成最接近的一格，數字是整齊了，關係卻可能被破壞。商品卡裡作者下方原本 11px、價格下方 18px：四捨五入成 12 和 16 之後，兩者只差 4px，按鈕和上面的文字幾乎分不出是兩組。先問關係，再選格子：作者下方是同一組裡的距離，用小的一格；價格下方是兩組的界線，要明顯大一些。' },
      ],
    },
    {
      id: 'ui04-exceptions', title: '尺度的界線與例外',
      blocks: [
        { type: 'p', text: '尺度管的是間距，不是畫面上的每一個數字。邊框的粗細（1px）、圖示的筆畫、文字的字級都不在間距尺度裡；字級有自己的尺度，之後的字體排印會再談。' },
        { type: 'p', text: '有些例外有清楚的理由。一個輸入欄位要剛好 48px 高，上下各有 1px 的邊框、行高 24px，上下內距就是 (48 − 24 − 2) ÷ 2 = 11px：內距不在尺度上，欄位的外框尺寸卻在，這叫邊框補償。另一種是光學調整（optical adjustment）：三角形的播放圖示在幾何上置中，看起來卻偏左，設計師會把它往右挪 1、2px。這些數字不是隨手決定的，而是算出來或看出來的，並且每個同樣的元件都用同樣的例外。' },
        { type: 'p', text: '也有畫面需要不同的格子：資料很密的表格可能只用 4 和 8，大型的首頁區塊可能需要 64 或 96。這時是擴充尺度、把新的格子寫進團隊的規範，而不是在個別畫面裡塞一個新數字。判斷一個例外可不可以留下，問三件事：有沒有理由、是不是很少、同樣的情況是不是每次都用同樣的例外。' },
        { type: 'callout', tone: 'tip', title: '通過檢查是必要條件，不是證明', text: '所有值都在尺度上，畫面仍可能不好：全部用 8px 也完全「一致」，卻沒有表達任何關係。間距尺度讓數字可以被檢查，選哪一格仍是設計的判斷：關係近的小、遠的大，相鄰兩級差得夠多，例外有理由而且寫下來。' },
      ],
    },
  ],
  examples: [],
  exercises: [],
  quiz: [
    {
      id: 'ui04-q1', prompt: '島嶼書店的設計師說：「每個間距我都仔細看過，6px 和 13px 都剛好。」團隊仍然決定改用間距尺度，最主要的理由是什麼？',
      options: [
        '6px 和 13px 違反了無障礙標準對間距的規定',
        '尺度讓同一種關係在每個畫面用同一個值，決定變少、說法一致，問題不在單一的值錯了',
        '瀏覽器只能清楚顯示 8 的倍數',
        '間距越大越好看，尺度能讓大家都用大的值',
      ],
      answer: 1,
      explanation: '尺度的好處在累積：一致、少做決定、好溝通、好檢查；單看 6px 或 13px 並沒有錯。沒有任何標準規定間距要取自哪一組數字，6px 或 13px 本身不違反任何標準；瀏覽器可以畫任何 px 值；尺度裡也有 4px 這樣小的格子，目的不是讓大家都用大的值。',
    },
    {
      id: 'ui04-q2', prompt: '關於「4／8 pt 系統」，哪一句說法正確？',
      options: [
        '它是無障礙標準規定的間距單位',
        '所有介面都必須只用 8 的倍數，否則就是錯的設計',
        '它是一種常見的約定，由團隊選擇採用；用別的尺度的團隊一樣可以做到一致',
        '只要每個值都是 4 的倍數，就等於遵守了某一組間距尺度',
      ],
      answer: 2,
      explanation: '4／8 pt 是常見的約定，不是標準，也不是唯一正確的設計；團隊選了它，它就是那個產品的規範（本課標成【本課規範】）。4 的倍數也不等於尺度：本課的尺度沒有 20、28、36，因為相鄰兩格差得太少時，看不出是兩種關係。',
    },
    {
      id: 'ui04-q3', prompt: '本課的尺度是 4、8、12、16、24、32、48。一張商品卡的間距是：卡片的內距 16px、書名下方 4px、作者下方 12px、價格下方 20px。哪一個不在尺度上？',
      options: [
        '價格下方的 20px',
        '作者下方的 12px',
        '卡片內距的 16px',
        '都在尺度上，因為每個值都是 4 的倍數',
      ],
      answer: 0,
      explanation: '20 是 4 的倍數，但本課的尺度在 16 之後跳到 24，所以 20 不在上面；要改成 16 還是 24，看它表達的關係：價格與按鈕是兩組，用 24 分組更清楚，用 16 卡片比較緊湊。12 與 16 都在尺度上。「4 的倍數」是另一條比較寬的規則，不是本課的尺度。',
    },
    {
      id: 'ui04-q4', prompt: '一疊白底的書卡放在淺灰色的頁面上：每張卡片的內距是 24px，卡片之間只有 8px。最可能的問題是什麼？',
      options: [
        '24px 與 8px 不在本課的尺度上',
        '卡片之間的 8px 違反了對比的標準',
        '沒有問題：內距越大，卡片越好讀',
        '內大外小：卡片之間比卡片裡的留白還窄，一疊卡片看起來像一條條色帶，邊界不容易分辨',
      ],
      answer: 3,
      explanation: '24 與 8 都在尺度上；對比的標準管的是顏色，不是間距，所以前兩個都不是原因。常見的設計指引是卡片的內距不大於卡片之間的距離：改成內距 16px、卡片之間 24px，每張卡片就各自成塊。這是指引，不是唯一的答案：加深卡片的外框也能畫出邊界，代價是畫面多了線條。',
    },
    {
      id: 'ui04-q5', prompt: '「我的訂單」清單沒有外框，只靠間距分組；每一筆訂單有編號、書名、合計三行。哪一組間距最能表達「同一筆訂單的三行是一組」？',
      options: [
        '訂單裡各行之間 4px，訂單與訂單之間 24px',
        '訂單裡各行之間 12px，訂單與訂單之間 12px',
        '訂單裡各行之間 24px，訂單與訂單之間 8px',
        '訂單裡各行之間 16px，訂單與訂單之間 20px',
      ],
      answer: 0,
      explanation: '關係近的距離小、關係遠的距離大，而且兩者要差得夠多：4 與 24 差 6 倍，一眼就分得出三組。12 與 12 一樣大，九行看起來是一整串；24 與 8 顛倒了，合計看起來屬於下一筆訂單；16 與 20 只差 4px，分不出兩種距離，而且 20 不在本課的尺度上。',
    },
    {
      id: 'ui04-q6', prompt: '內文是 16px，設計師把行高寫成字級的 1.6 倍。依本課的節奏（行高是 4 的倍數）與可讀範圍（內文行高是字級的 1.5–1.8 倍），應該怎麼調整？',
      options: [
        '不用調整：1.6 在 1.5–1.8 之間',
        '改成 32px：32 是 4 的倍數',
        '改成 24px（1.5 倍）或 28px（1.75 倍）：兩個條件都符合',
        '改成 1.2 倍：行距越緊，節奏越整齊',
      ],
      answer: 2,
      explanation: '16 × 1.6 = 25.6px，在可讀範圍內，卻不是 4 的倍數，行會偏離 4px 的網格。32px 在網格上，但是字級的 2 倍，超出本課的範圍，行與行太散；1.2 倍是 19.2px，兩個條件都不符合。24px 與 28px 同時符合節奏與可讀範圍。',
    },
    {
      id: 'ui04-q7', prompt: '練習的檢查回報一項開頭是【設計指引】的失敗：組間最小的間距不到組內最大間距的 2 倍。這個訊息應該怎麼理解？',
      options: [
        '頁面違反了無障礙標準，必須修正才能上線',
        '依本練習的門檻，分組還不夠明顯；2 倍是為了讓分組看得出來而選的比例，不是唯一正確的設計',
        '有間距不在本課的尺度上',
        '瀏覽器量不到間距，所以判為不通過',
      ],
      answer: 1,
      explanation: '【設計指引】（C）是常見做法的提醒：這裡量到組間不到組內的 2 倍，依本練習的門檻，分組不夠明顯。它不是無障礙標準（那會標成【標準】），也不是尺度的問題（那是開頭為【本課規範】的尺度檢查）；量不到時訊息會說無法判定，不是這一種。',
    },
    {
      id: 'ui04-q8', prompt: '下面四個「不在尺度上的值」，哪一個最有理由保留？',
      options: [
        '按鈕上方 18px：設計師覺得比 16px 好看一點',
        '卡片內距 14px：上一個頁面就是這樣寫的',
        '段落之間 10px：這樣內容剛好塞得進一個畫面',
        '欄位的上下內距 11px：加上 1px 的上下邊框與 24px 的行高，欄位的總高度剛好是 48px',
      ],
      answer: 3,
      explanation: '邊框補償有清楚的理由：讓元件的外框尺寸落在網格上，11px 是算出來的，而且每個同樣的欄位都會用同一個值。其他三個都是沒有理由的例外：「好看一點」差 2px 幾乎看不出來，「以前就這樣」只是把不一致複製下去，「塞得進」應該調整內容或版面，而不是讓間距離開尺度。',
    },
  ],
  webCode: {
    modes: ['beginner'],
    examples: [twoForms, tokens, bookList, noteRhythm],
    exercises: [exCard, exOrders, exIntro],
  },
};
