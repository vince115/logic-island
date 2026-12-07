import { designExample, designExercise } from '@/lib/webcode/controls';
import type { WebControl } from '@/lib/webcode/lesson';
import type { LessonContent } from '../schema';

/*
 * UI05 layout grids and alignment (UI-2). A design lesson of the UI 設計島 taught with the design control panel (W18) in
 * two modes: beginner (controls only, the generated CSS shown and collapsible) and intermediate (controls only, and the
 * CSS carries the name of each control above its declaration: reading which token a width uses is part of the task).
 * The pages are small screens of the made-up 島嶼書店. This lesson's grid (category B: a common choice, not a standard)
 * is 12 columns, gutter 24, margin 40 at 1280px (1024px up); 8 columns, gutter 16, margin 24 at 768px (600px up); and
 * 4 columns, gutter 16, margin 16 at 360px; the columns are 78, 76 and 70px wide. Every page draws the grid itself behind
 * a fixed 「顯示格線」 checkbox (its own CSS: a repeating gradient on an overlay, no script); the checks never see it. W16
 * `align` (B) measures whether edges land on the column lines, computed from the container's measured content box (so a
 * classic scroll bar only narrows the columns), at three widths after `resize` (W7), and whether elements share one line.
 * Column counts and spans are tokens set by number controls on :root and used by the page's own media queries.
 */

/** The lesson's grid at the three widths, drawn by the overlay (the pages that draw another grid pass their own). */
const LESSON_GRID = `    :root { --grid-n: 4; --grid-g: 16px; --grid-m: 16px; }
    @media (min-width: 600px) { :root { --grid-n: 8; --grid-g: 16px; --grid-m: 24px; } }
    @media (min-width: 1024px) { :root { --grid-n: 12; --grid-g: 24px; --grid-m: 40px; } }`;

/**
 * A page of the bookshop: its own styles, then style.css (the panel's CSS applies last). A checkbox before the page
 * shows the grid as pink columns over it (pointer events pass through; hidden, it is display: none).
 */
const page = (title: string, css: string, body: string, grid = LESSON_GRID) => `<!DOCTYPE html>
<html lang="zh-Hant">
<head>
  <title>${title}｜島嶼書店</title>
  <style>
    body { margin: 0; font-family: sans-serif; color: #1d2b42; background: #f4f6f9; }
    .show { margin: 12px 6px 12px 16px; vertical-align: middle; }
    .show-label { font-size: 14px; line-height: 20px; vertical-align: middle; }
    .page { position: relative; }
    .overlay { display: none; position: absolute; top: 0; bottom: 0; left: var(--grid-m); right: var(--grid-m); z-index: 1; pointer-events: none;
      background-image: repeating-linear-gradient(to right, rgba(214, 51, 108, 0.18) 0 var(--grid-col), transparent 0 calc(var(--grid-col) + var(--grid-g))); }
    .show:checked ~ .page .overlay { display: block; }
${grid}
    :root { --grid-col: calc((100% - (var(--grid-n) - 1) * var(--grid-g)) / var(--grid-n)); }
${css}
  </style>
  <link rel="stylesheet" href="style.css">
</head>
<body>
  <input class="show" type="checkbox" id="show-grid"><label class="show-label" for="show-grid">顯示格線</label>
  <div class="page">
    <div class="overlay" aria-hidden="true"></div>
${body}
  </div>
</body>
</html>`;

const number = (id: string, label: string, variable: `--${string}`, min: number, max: number): WebControl =>
  ({ id, label, target: { variable }, input: 'number', min, max, step: 1 });
const book = (title: string, author: string, cover: string) =>
  `        <article class="book"><div class="cover" role="img" aria-label="書封：${cover}"></div><h2 class="title">${title}</h2><p class="author">${author} 著</p></article>`;
const BOOKS = [
  book('海風與燈塔', '林小島', '夜裡的燈塔'),
  book('島嶼植物圖鑑', '陳青苔', '一片蕨類的葉子'),
  book('潮間帶散步', '王小潮', '退潮後的礁岩'),
  book('燈塔守護人', '李海風', '燈塔的透鏡'),
  book('港口的老倉庫', '張小舟', '紅磚倉庫與漁船'),
  book('珊瑚礁的夜晚', '吳月光', '月光下的珊瑚'),
];
const BOOK_CSS = `    .book { margin: 0; padding: 12px; background: #ffffff; border: 1px solid #c8d0dc; }
    .cover { height: 96px; margin: 0 0 8px; background: #cfe3f5; }
    .title { margin: 0; font-size: 16px; line-height: 24px; }
    .author { margin: 0; font-size: 14px; line-height: 20px; color: #4a5568; }`;

// ---- examples -----------------------------------------------------------------------------------------------------
/** The three parts of a grid at 1280px: 12 columns whose gutter and margin are tokens (the overlay follows them). */
const ANATOMY = page('本週新書', `    .page { padding: 24px var(--margin) 32px; }
    .heading { margin: 0 0 16px; font-size: 24px; line-height: 32px; }
    .shelf { display: grid; grid-template-columns: repeat(12, minmax(0, 1fr)); column-gap: var(--gutter); }
${BOOK_CSS}
    .shelf .book { grid-column: span 3; padding: 16px; }
    .shelf .cover { height: 120px; margin-bottom: 12px; }`, `    <h1 class="heading">本週新書</h1>
    <section class="shelf">
${BOOKS.slice(0, 4).join('\n')}
    </section>`, '    :root { --grid-n: 12; --grid-g: var(--gutter); --grid-m: var(--margin); }');
const anatomy = designExample({
  id: 'ui05-anatomy', title: '格線的三個部分：欄、欄距、邊界',
  description: '島嶼書店「本週新書」的寬版頁面（1280px）。勾選頁面上方的「顯示格線」，粉紅色的直條就是 12 個欄。兩個控制項是格線的欄距與左右邊界，都只能選幾個固定的值；改一個值，格線與四張書卡一起變。不需要寫 CSS。',
  files: { html: ANATOMY },
  design: {
    mode: 'beginner',
    controls: [
      { id: 'gutter', label: '欄距（--gutter）', target: { variable: '--gutter' }, input: 'scale', unit: 'px', values: [8, 16, 24, 32] },
      { id: 'margin', label: '左右邊界（--margin）', target: { variable: '--margin' }, input: 'scale', unit: 'px', values: [16, 24, 40, 64] },
    ],
    initial: { gutter: 24, margin: 40 },
  },
  viewport: { width: 1280, height: 720 },
  widths: [1280],
  observe: [
    { check: 'style', selector: '.shelf', property: 'column-gap', value: '24px', label: '欄距（gutter）：欄與欄之間是 24px' },
    { check: 'style', selector: '.page', property: 'padding-left', value: '40px', label: '邊界（margin）：內容的左右兩側各留 40px' },
    { check: 'align', category: 'B', selector: '.book', edge: 'both', grid: { container: '.page', columns: 12, gutter: 24 }, label: '四張書卡各佔 3 欄：兩緣都落在 12 欄的欄線上（欄寬 78px）' },
    { check: 'align', category: 'B', selector: '.heading, .book:first-child', edge: 'left', label: '標題與第一張書卡從同一條線開始：第 1 欄的起點' },
  ],
});

/** The same book list at the three widths: the page's column count per width is a token, read by its media queries. */
const WIDTHS = page('本週新書', `    .page { padding: 24px 16px 32px; }
    .heading { margin: 0 0 16px; font-size: 20px; line-height: 28px; }
    .shelf { display: grid; grid-template-columns: repeat(var(--cols-narrow), minmax(0, 1fr)); column-gap: 16px; row-gap: 16px; }
${BOOK_CSS}
    .book { grid-column: span 4; }
    @media (min-width: 600px) {
      .page { padding: 24px 24px 32px; }
      .shelf { grid-template-columns: repeat(var(--cols-mid), minmax(0, 1fr)); }
    }
    @media (min-width: 1024px) {
      .page { padding: 24px 40px 32px; }
      .shelf { grid-template-columns: repeat(var(--cols-wide), minmax(0, 1fr)); column-gap: 24px; }
      .book { grid-column: span 3; }
    }`, `    <h1 class="heading">本週新書</h1>
    <section class="shelf">
${BOOKS.slice(0, 4).join('\n')}
    </section>`);
const widths = designExample({
  id: 'ui05-three-widths', title: '同一份書單，三種寬度',
  description: '同一份「本週新書」在三種寬度各用一組格線。按預覽上方的 360px、768px、1280px 切換寬度，勾選「顯示格線」對照。這是中階模式：三個控制項是寬版、中版、窄版的欄數，請讀讀它們產生的 CSS，再展開頁面的 HTML，找出每一種寬度用的是哪一個 token。',
  files: { html: WIDTHS },
  design: {
    mode: 'intermediate',
    controls: [
      number('cols-wide', '寬版的欄數（--cols-wide）', '--cols-wide', 1, 12),
      number('cols-mid', '中版的欄數（--cols-mid）', '--cols-mid', 1, 12),
      number('cols-narrow', '窄版的欄數（--cols-narrow）', '--cols-narrow', 1, 12),
    ],
    initial: { 'cols-wide': 12, 'cols-mid': 8, 'cols-narrow': 4 },
  },
  widths: [360, 768, 1280],
  observe: [
    { do: 'resize', width: 1280 },
    { check: 'align', category: 'B', selector: '.book', edge: 'both', grid: { container: '.page', columns: 12, gutter: 24 }, label: '1280 寬：12 欄，每張書卡佔 3 欄，一列 4 張' },
    { do: 'resize', width: 768 },
    { check: 'align', category: 'B', selector: '.book', edge: 'both', grid: { container: '.page', columns: 8, gutter: 16 }, label: '768 寬：8 欄，每張書卡佔 4 欄，一列 2 張' },
    { do: 'resize', width: 360 },
    { check: 'align', category: 'B', selector: '.book', edge: 'both', grid: { container: '.page', columns: 4, gutter: 16 }, label: '360 寬：4 欄，每張書卡佔滿 4 欄，一列 1 張' },
  ],
});

/** Common spans on one 12-column grid, with a nested grid (three features) whose gap is a token. */
const SPANS = page('週末書展', `    .page { padding: 24px 40px 32px; }
    .layout { display: grid; grid-template-columns: repeat(12, minmax(0, 1fr)); column-gap: 24px; row-gap: 16px; }
    .block { margin: 0; padding: 16px; background: #ffffff; border: 1px solid #c8d0dc; }
    .block h2 { margin: 0 0 4px; font-size: 18px; line-height: 24px; }
    .block p { margin: 0; font-size: 14px; line-height: 20px; color: #4a5568; }
    .hero { grid-column: span 12; background: #1e3a5f; border-color: #1e3a5f; }
    .hero h2, .hero p { color: #ffffff; }
    .promo { grid-column: span 6; }
    .features { grid-column: span 12; display: grid; grid-template-columns: repeat(3, minmax(0, 1fr)); column-gap: var(--feature-gap); }
    .article { grid-column: span 8; }
    .aside { grid-column: span 4; }`, `    <div class="layout">
      <section class="block hero end"><h2>週末書展</h2><p>全館 85 折，只到週日晚上十點。</p></section>
      <section class="block promo"><h2>新書到貨</h2><p>本週有十二本新書上架。</p></section>
      <section class="block promo end"><h2>二手書收購</h2><p>週六下午在櫃台估價。</p></section>
      <div class="features">
        <section class="block feature"><h2>作家講座</h2><p>每個月第一個週六下午。</p></section>
        <section class="block feature"><h2>讀書會</h2><p>每週三晚上七點。</p></section>
        <section class="block feature end" id="third"><h2>選書服務</h2><p>告訴店員你的喜好。</p></section>
      </div>
      <article class="block article"><h2>店長的話</h2><p>書店開在港口旁的老倉庫裡。我們每週挑三本書放在門口的長桌上，有新書，也有放了很多年、值得再讀一次的舊書。</p></article>
      <aside class="block aside end"><h2>營業時間</h2><p>週二到週日，上午十點到晚上九點。</p></aside>
    </div>`);
const spans = designExample({
  id: 'ui05-spans', title: '同一組格線上的四種跨欄',
  description: '週末書展的寬版頁面由上到下有四列：12 欄的橫幅、6＋6 的兩個推薦、4＋4＋4 的三個介紹、8＋4 的文章與營業時間。三個介紹放在自己的格子裡；控制項是它們之間的間距。勾選「顯示格線」，再把間距改成 16px 看看。',
  files: { html: SPANS },
  design: {
    mode: 'beginner',
    controls: [{ id: 'feature-gap', label: '三個介紹之間的間距（--feature-gap）', target: { variable: '--feature-gap' }, input: 'scale', unit: 'px', values: [8, 16, 24, 32] }],
    initial: { 'feature-gap': 24 },
  },
  viewport: { width: 1280, height: 720 },
  widths: [1280],
  observe: [
    { check: 'align', category: 'B', selector: '.block', edge: 'both', grid: { container: '.layout', columns: 12, gutter: 24 }, label: '每一塊的兩緣都落在同一組 12 欄的欄線上：12、6＋6、4＋4＋4、8＋4' },
    { check: 'align', category: 'B', selector: '.end', edge: 'right', label: '每一列最後一塊的右緣都在同一條線上' },
    { check: 'align', category: 'B', selector: '#third, .aside', edge: 'left', label: '第三個介紹與營業時間從同一條欄線開始：第 9 欄的起點' },
  ],
});

/** A book page at 1280px: two vertical alignment lines (columns 1 and 5) and one horizontal (the cover's top). */
const DETAIL = page('潮間帶觀察手記', `    .page { padding: 24px 40px 32px; }
    .crumb { margin: 0 0 16px; font-size: 14px; line-height: 20px; color: #4a5568; }
    .detail { display: grid; grid-template-columns: repeat(12, minmax(0, 1fr)); column-gap: 24px; align-items: start; }
    .cover { grid-column: span 4; height: 360px; background: #cfe3f5; }
    .info { grid-column: span 8; }
    .info > * { margin: 0; }
    .title { margin-bottom: 4px; font-size: 28px; line-height: 36px; }
    .author { margin-bottom: 16px; font-size: 16px; line-height: 24px; color: #4a5568; }
    .price { margin-bottom: 16px; font-size: 20px; line-height: 28px; font-weight: 700; }
    .note { font-size: 14px; font-weight: 400; color: #4a5568; }
    .buy { display: block; padding: 12px 24px; border: 0; background: #1e5bb8; color: #ffffff; font: inherit; font-size: 16px; line-height: 24px; }
    .desc { margin-top: 24px; max-width: 36em; font-size: 16px; line-height: 28px; }`, `    <p class="crumb">首頁 › 自然科普 › 潮間帶觀察手記</p>
    <div class="detail">
      <div class="cover" role="img" aria-label="書封：退潮後的礁岩與一隻寄居蟹"></div>
      <div class="info">
        <h1 class="title">潮間帶觀察手記</h1>
        <p class="author">島嶼自然寫作社 著</p>
        <p class="price">NT$ 380 <span class="note">含運</span></p>
        <button class="buy" type="button">加入購物車</button>
        <p class="desc">跟著退潮走進礁岩，認識四十種常見的海岸生物。書末附手繪圖鑑與三條觀察路線，也提醒觀察時的安全與禮節：不翻動石頭、不帶走生物、記得注意漲潮的時間。</p>
      </div>
    </div>`);
const detail = designExample({
  id: 'ui05-lines', title: '書籍頁的對齊線',
  description: '島嶼書店的書籍頁（1280px）：封面佔 4 欄，書的資訊佔 8 欄。兩個控制項可以把書名或按鈕往右推幾 px；一開始都是 0。試著推 4px，看看那條看不見的線怎麼斷掉。',
  files: { html: DETAIL },
  design: {
    mode: 'beginner',
    controls: [
      { id: 'title-indent', label: '書名往右推（左側的外距）', target: { selector: '.title', property: 'margin-left' }, input: 'length', unit: 'px', min: 0, max: 24, step: 1 },
      { id: 'buy-indent', label: '按鈕往右推（左側的外距）', target: { selector: '.buy', property: 'margin-left' }, input: 'length', unit: 'px', min: 0, max: 24, step: 1 },
    ],
    initial: { 'title-indent': 0, 'buy-indent': 0 },
  },
  viewport: { width: 1280, height: 720 },
  widths: [1280],
  observe: [
    { check: 'align', category: 'B', selector: '.cover, .info', edge: 'both', grid: { container: '.detail', columns: 12, gutter: 24 }, label: '封面佔 4 欄、書的資訊佔 8 欄：兩塊的兩緣都落在欄線上' },
    { check: 'align', category: 'B', selector: '.title, .author, .price, .buy, .desc', edge: 'left', label: '書名、作者、價格、按鈕與簡介共用一條左線：第 5 欄的起點' },
    { check: 'align', category: 'B', selector: '.crumb, .cover', edge: 'left', label: '麵包屑與封面共用頁面的左線：第 1 欄的起點' },
    { check: 'align', category: 'B', selector: '.cover, .title', edge: 'top', label: '封面的上緣與書名的上緣在同一條水平線上' },
  ],
});

// ---- exercises ----------------------------------------------------------------------------------------------------
/** Six category tiles in their own grid: per width, how many to a row and the gap (tokens read by media queries). */
const TILES = page('依分類找書', `    .page { padding: 24px 16px 32px; }
    .heading { margin: 0 0 16px; font-size: 20px; line-height: 28px; }
    .tiles { display: grid; grid-template-columns: repeat(var(--per-row-narrow), minmax(0, 1fr)); column-gap: var(--gap-narrow); row-gap: 16px; }
    .tile { display: block; margin: 0; padding: 12px; min-height: 48px; background: #ffffff; border: 1px solid #c8d0dc; border-top: 6px solid #1e5bb8; color: #1d2b42; font-size: 16px; line-height: 24px; text-decoration: none; }
    @media (min-width: 600px) {
      .page { padding: 24px 24px 32px; }
      .tiles { grid-template-columns: repeat(var(--per-row-mid), minmax(0, 1fr)); column-gap: var(--gap-mid); }
    }
    @media (min-width: 1024px) {
      .page { padding: 24px 40px 32px; }
      .tiles { grid-template-columns: repeat(var(--per-row-wide), minmax(0, 1fr)); column-gap: var(--gap-wide); }
    }`, `    <h1 class="heading">依分類找書</h1>
    <nav class="tiles" aria-label="分類">
      <a class="tile" href="#novel">小說</a>
      <a class="tile" href="#picture">繪本</a>
      <a class="tile" href="#nature">自然科普</a>
      <a class="tile" href="#travel">旅行</a>
      <a class="tile" href="#cooking">料理</a>
      <a class="tile" href="#poetry">詩集</a>
    </nav>`);
const GAPS = [8, 12, 16, 24, 32];
const gap = (id: string, label: string, variable: `--${string}`): WebControl => ({ id, label, target: { variable }, input: 'scale', unit: 'px', values: GAPS });
const exTiles = designExercise({
  id: 'ui05-x-tiles', title: '分類方格在三種寬度落在欄線上',
  statement: '島嶼書店的「依分類找書」有六個分類方格。設計師只畫了寬版：一列 5 格、間距 16px，中版與窄版沿用了同一組設定。用控制項為三種寬度分別決定一列幾格、格與格的間距，讓每一格的兩緣都落在本課的格線上（1280：12 欄、欄距 24px；768：8 欄、欄距 16px；360：4 欄、欄距 16px），而且在 1280 寬時六個分類排成一列。這一題是中階模式：你仍然只用控制項作答，但請讀懂面板產生的 CSS，每一條宣告上面的註解寫著它來自哪個控制項；再展開頁面的 HTML，找出 768 寬時生效的是哪一組 token。按預覽上方的寬度按鈕切換，勾選「顯示格線」對照。',
  hints: [
    '先讀 HTML 裡的媒體查詢：沒有條件的規則用 `--per-row-narrow`，`@media (min-width: 600px)` 改用 `--per-row-mid`，`@media (min-width: 1024px)` 改用 `--per-row-wide`。768 落在哪一段？',
    '一列幾格要能整除那個寬度的欄數：12 欄可以一列 1、2、3、4、6 格，8 欄可以 1、2、4、8 格，4 欄可以 1、2、4 格。1280 寬要六格一列，每一格佔 12 ÷ 6 = 2 欄。',
    '格與格的間距要等於那個寬度的欄距（24、16、16px），否則每一格都會寬一點或窄一點，邊緣一格一格偏離欄線。',
  ],
  explanation: '參考解答：寬版一列 6 格、間距 24px；中版一列 4 格、間距 16px；窄版一列 2 格、間距 16px。三種寬度裡每一格都佔 2 欄，所以方格的大小差不多（約 180、168、156px）：換寬度時改的是一列放幾格，而不是把方格擠扁或撐大，分類名稱在手機上也不必縮小。原本的一列 5 格在 12 欄裡每格約 2.4 欄，邊緣落在欄線之間；在 360 寬時一列 5 格，每格只剩約 53px，連「自然科普」四個字都放不下。間距也是格線的一部分：沿用寬版的 24px 時，768 寬一列 4 格的每一格比 2 欄窄 6px，看起來只差一點，卻讓這一區和頁面上其他對齊欄線的區塊錯開。中版一列 2 格、窄版一列 1 格也會通過，方格比較大、頁面比較長，要看分類的數量與畫面的空間取捨。讀 CSS 的重點：三組 token 都寫在 `:root`，同時存在；真正決定哪一組生效的是 HTML 裡的媒體查詢，768 寬用的是中版那一組。這些檢查都標成【本課規範】（B）：它們檢查的是本課選的格線，不是業界一律的標準。',
  fixed: { html: TILES },
  design: {
    mode: 'intermediate',
    controls: [
      number('per-row-wide', '寬版：一列幾格（--per-row-wide）', '--per-row-wide', 1, 8),
      gap('gap-wide', '寬版：格與格的間距（--gap-wide）', '--gap-wide'),
      number('per-row-mid', '中版：一列幾格（--per-row-mid）', '--per-row-mid', 1, 8),
      gap('gap-mid', '中版：格與格的間距（--gap-mid）', '--gap-mid'),
      number('per-row-narrow', '窄版：一列幾格（--per-row-narrow）', '--per-row-narrow', 1, 8),
      gap('gap-narrow', '窄版：格與格的間距（--gap-narrow）', '--gap-narrow'),
    ],
    initial: { 'per-row-wide': 5, 'gap-wide': 16, 'per-row-mid': 5, 'gap-mid': 16, 'per-row-narrow': 5, 'gap-narrow': 16 },
  },
  solution: { 'per-row-wide': 6, 'gap-wide': 24, 'per-row-mid': 4, 'gap-mid': 16, 'per-row-narrow': 2, 'gap-narrow': 16 },
  widths: [360, 768, 1280],
  steps: [
    { do: 'resize', width: 1280 },
    { check: 'align', category: 'B', selector: '.tile', edge: 'both', grid: { container: '.page', columns: 12, gutter: 24 }, label: '1280 寬：每一格的兩緣都落在 12 欄的欄線上' },
    { check: 'align', category: 'B', selector: '.tile', edge: 'top', label: '1280 寬：六個分類排成一列（上緣都在同一條線上）' },
    { do: 'resize', width: 768 },
    { check: 'align', category: 'B', selector: '.tile', edge: 'both', grid: { container: '.page', columns: 8, gutter: 16 }, label: '768 寬：每一格的兩緣都落在 8 欄的欄線上' },
    { do: 'resize', width: 360 },
    { check: 'align', category: 'B', selector: '.tile', edge: 'both', grid: { container: '.page', columns: 4, gutter: 16 }, label: '360 寬：每一格的兩緣都落在 4 欄的欄線上' },
  ],
  mistakes: [
    { state: { 'per-row-wide': 6, 'gap-wide': 24, 'per-row-mid': 4, 'gap-mid': 24, 'per-row-narrow': 2, 'gap-narrow': 24 }, why: '一列幾格都對了，間距卻三種寬度都沿用寬版的 24px：768 寬一列 4 格時，每一格比 2 欄窄 6px，邊緣一格一格偏離欄線。', fails: '768 寬：每一格的兩緣都落在 8 欄的欄線上' },
    { state: { 'gap-wide': 24, 'per-row-mid': 4, 'per-row-narrow': 2 }, why: '寬版保留一列 5 格：12 欄分不成 5 等分，每一格約 2.4 欄，邊緣落在欄線之間，第六個分類也掉到下一列。', fails: '1280 寬：每一格的兩緣都落在 12 欄的欄線上' },
    { state: { 'per-row-wide': 4, 'gap-wide': 24, 'per-row-mid': 4, 'per-row-narrow': 2 }, why: '寬版改成一列 4 格：每一格佔 3 欄，都在欄線上，但六個分類排成兩列，第二列只有兩格，右邊空了一半。', fails: '1280 寬：六個分類排成一列（上緣都在同一條線上）' },
    { state: { 'per-row-wide': 6, 'gap-wide': 24, 'per-row-mid': 4, 'per-row-narrow': 3 }, why: '窄版一列 3 格：4 欄分不成 3 等分，每一格約 1.3 欄，在手機上又窄、邊緣又落在欄線之間。', fails: '360 寬：每一格的兩緣都落在 4 欄的欄線上' },
  ],
});

/** A phone book page whose three blocks were made with three different side paddings. */
const PHONE = page('潮間帶觀察手記', `    .crumb { margin: 0; padding: 12px 16px; font-size: 14px; line-height: 20px; color: #4a5568; }
    .hero { padding-block: 8px 16px; background: #e8eef5; }
    .cover { width: var(--cover-w); height: 200px; background: #9fc3e6; }
    .info { padding-block: 16px 8px; }
    .info > * { margin: 0; }
    .title { margin-bottom: 4px; font-size: 22px; line-height: 30px; }
    .author { margin-bottom: 8px; font-size: 14px; line-height: 20px; color: #4a5568; }
    .price { font-size: 18px; line-height: 26px; font-weight: 700; }
    .actions { padding-block: 8px 16px; }
    .buy { display: block; margin: 0; padding: 12px 24px; border: 0; background: #1e5bb8; color: #ffffff; font: inherit; font-size: 16px; line-height: 24px; }
    .desc { margin: 0; padding: 0 16px 24px; font-size: 15px; line-height: 24px; }`, `    <p class="crumb">首頁 › 自然科普</p>
    <div class="hero"><div class="cover" role="img" aria-label="書封：退潮後的礁岩與一隻寄居蟹"></div></div>
    <div class="info">
      <h1 class="title">潮間帶觀察手記</h1>
      <p class="author">島嶼自然寫作社 著</p>
      <p class="price">NT$ 380</p>
    </div>
    <div class="actions"><button class="buy" type="button">加入購物車</button></div>
    <p class="desc">跟著退潮走進礁岩，認識四十種常見的海岸生物，書末附手繪圖鑑與三條觀察路線。</p>`);
const pad = (id: string, label: string, selector: string): WebControl =>
  ({ id, label, target: { selector, property: 'padding-inline' }, input: 'length', unit: 'px', min: 0, max: 48, step: 2 });
const exLine = designExercise({
  id: 'ui05-x-line', title: '手機書籍頁：封面、書名與按鈕共用一條左線',
  statement: '島嶼書店手機版的書籍頁（360px）由三塊組成：封面區、書籍資訊、按鈕列。三塊是不同時間做的，左右內距各不相同（24、12、20px），封面的寬度 150px 也是目測的。麵包屑與簡介已經從 16px 的邊界開始。用控制項讓封面、書名與按鈕共用一條左線，讓這條線落在 360 寬的 4 欄格線上，並讓封面的寬度剛好跨過整數欄（右緣也在欄線上）。勾選「顯示格線」對照。不需要寫 CSS。',
  hints: [
    '先找頁面已經有的線：麵包屑與簡介都從 16px 開始，這正是 360 寬格線的邊界。讓另外三塊也從這條線開始。',
    '本課 360 寬的格線：4 欄、欄距 16px、邊界 16px，欄寬是 (360 − 2 × 16 − 3 × 16) ÷ 4 = 70px。',
    '封面跨 2 欄是 2 × 70 + 16 = 156px；跨 3 欄或 4 欄也都落在欄線上，算算看是多少。',
  ],
  explanation: '參考解答：三塊的左右內距都是 16px，封面寬 156px（跨 2 欄）。原本的頁面有四條左線（12、16、20、24px），彼此只差 4px：差得太少，看不出是刻意的分組，只會讓人覺得沒對好；從封面讀到書名再讀到按鈕，視線每一次都要重新找開頭。改成一條線之後，封面、書名、價格與按鈕看起來屬於同一欄，按鈕也和它要購買的書連在一起。這條線選 16px 而不是 24px，是因為麵包屑與簡介已經在 16px：三塊都改成 24px 也彼此對齊，卻和上下兩段錯開 8px，頁面上仍有兩條左線。封面寬 156px 讓它的右緣停在第 2 欄的終點；150 或 160 這種「整數」看起來差不多，右緣卻落在兩條欄線之間。封面跨 3 欄（242px）或佔滿 4 欄（328px）也通過，看書封在這一頁有多重要。這三項檢查都標成【本課規範】（B）：一條左線與落在欄線上是本課的版面規則；「對齊線越少，畫面越安靜」則是設計指引，課文解釋它的理由。',
  fixed: { html: PHONE },
  design: {
    mode: 'beginner',
    controls: [
      pad('hero-pad', '封面區的左右內距', '.hero'),
      pad('info-pad', '書籍資訊的左右內距', '.info'),
      pad('actions-pad', '按鈕列的左右內距', '.actions'),
      { id: 'cover-w', label: '封面的寬度（--cover-w）', target: { variable: '--cover-w' }, input: 'length', unit: 'px', min: 100, max: 328, step: 2 },
    ],
    initial: { 'hero-pad': 24, 'info-pad': 12, 'actions-pad': 20, 'cover-w': 150 },
  },
  solution: { 'hero-pad': 16, 'info-pad': 16, 'actions-pad': 16, 'cover-w': 156 },
  viewport: { width: 360, height: 720 },
  widths: [360],
  steps: [
    { check: 'align', category: 'B', selector: '.cover, .title, .buy', edge: 'left', label: '封面、書名與按鈕共用一條左線' },
    { check: 'align', category: 'B', selector: '.cover, .title, .buy', edge: 'left', grid: { container: '.page', columns: 4, gutter: 16, margin: 16 }, label: '這條左線落在 4 欄格線的欄線上：和麵包屑、簡介一樣從 16px 的邊界開始' },
    { check: 'align', category: 'B', selector: '.cover', edge: 'both', grid: { container: '.page', columns: 4, gutter: 16, margin: 16 }, label: '封面的寬度跨過整數欄：左右兩緣都落在欄線上' },
  ],
  mistakes: [
    { state: { 'hero-pad': 16, 'info-pad': 16, 'cover-w': 156 }, why: '封面區與書籍資訊改成 16px，按鈕列還是 20px：按鈕比書名往右縮了 4px，看起來像是另一欄的東西。', fails: '封面、書名與按鈕共用一條左線' },
    { state: { 'info-pad': 24, 'actions-pad': 24, 'cover-w': 156 }, why: '三塊都改成 24px：彼此對齊了，卻和麵包屑、簡介的 16px 錯開 8px，頁面上仍有兩條左線。', fails: '這條左線落在 4 欄格線的欄線上：和麵包屑、簡介一樣從 16px 的邊界開始' },
    { state: { 'hero-pad': 16, 'info-pad': 16, 'actions-pad': 16, 'cover-w': 160 }, why: '左線對了，封面取了整數的 160px：右緣在 176px，落在第 2 欄的終點（172px）與第 3 欄的起點（188px）之間。', fails: '封面的寬度跨過整數欄：左右兩緣都落在欄線上' },
  ],
});

/** A list page at 1280px: a filter sidebar and the content, whose spans are tokens; the books inside use three columns. */
const LIST = page('自然科普', `    .page { padding: 24px 16px 32px; }
    .top { display: flex; justify-content: space-between; margin: 0 0 24px; padding: 12px 16px; background: #1e3a5f; color: #ffffff; font-size: 16px; line-height: 24px; }
    .top p { margin: 0; }
    .layout { display: grid; grid-template-columns: repeat(4, minmax(0, 1fr)); column-gap: 16px; row-gap: 24px; align-items: start; }
    .side, .main { grid-column: 1 / -1; }
    .side { padding: 16px; background: #ffffff; border: 1px solid #c8d0dc; }
    .side h2, .main h2 { margin: 0 0 12px; font-size: 18px; line-height: 24px; }
    .side ul { margin: 0; padding: 0; list-style: none; font-size: 15px; line-height: 32px; }
    .books { display: grid; grid-template-columns: repeat(2, minmax(0, 1fr)); column-gap: 16px; row-gap: 16px; }
${BOOK_CSS}
    @media (min-width: 600px) {
      .page { padding: 24px 24px 32px; }
      .layout { grid-template-columns: repeat(8, minmax(0, 1fr)); }
    }
    @media (min-width: 1024px) {
      .page { padding: 24px 40px 32px; }
      .layout { grid-template-columns: repeat(12, minmax(0, 1fr)); column-gap: 24px; }
      .side { grid-column: span var(--side-span); }
      .main { grid-column: span var(--main-span); }
      .books { grid-template-columns: repeat(3, minmax(0, 1fr)); column-gap: 24px; row-gap: 24px; }
    }`, `    <header class="top"><p>島嶼書店</p><p>購物車（0）</p></header>
    <div class="layout">
      <nav class="side" aria-label="分類">
        <h2>分類</h2>
        <ul><li>小說</li><li>繪本</li><li>自然科普</li><li>旅行</li><li>料理</li></ul>
      </nav>
      <section class="main">
        <h2>自然科普（6 本）</h2>
        <div class="books">
${BOOKS.join('\n')}
        </div>
      </section>
    </div>`);
const exSidebar = designExercise({
  id: 'ui05-x-sidebar', title: '書單頁：側欄 3 欄、內容 9 欄',
  statement: '島嶼書店的書單頁在寬版（1280px）分成左邊的分類側欄與右邊的書單，書單裡的書卡一列 3 張，間距和頁面的欄距一樣是 24px。現在側欄佔 4 欄、內容佔 8 欄：側欄太寬，書卡也離開了欄線。用兩個控制項決定側欄與內容各佔幾欄：兩者並排、合起來佔滿 12 欄，側欄不超過 3 欄寬，內容裡的書卡也落在頁面的欄線上。中版與窄版的側欄移到書單上方，由頁面處理，可以切換寬度看看。不需要寫 CSS。',
  hints: [
    '同一列各塊佔的欄數加起來要等於 12：多了，後面那塊會被擠到下一列；少了，右邊會空出欄。',
    '書卡一列 3 張，間距等於欄距：內容佔的欄數要能被 3 整除，每張書卡才會剛好跨整數欄。',
    '側欄最多 3 欄；3 加多少等於 12，又能被 3 整除？',
  ],
  explanation: '參考解答：側欄佔 3 欄、內容佔 9 欄。9 欄分給一列 3 張書卡，每張剛好跨 3 欄（282px），和頁面上方、頁尾等其他對齊 12 欄的區塊在同樣的線上；3 欄的側欄放得下分類名稱，又把大部分的寬度留給使用者真正要看的書。起始的 4＋8 讓側欄佔了三分之一的寬度，而且 8 欄分不成 3 等分，書卡的邊緣落在欄線之間。2＋10 的側欄比較窄，但 10 欄同樣分不成 3 等分；6＋6 每一項都落在欄線上，卻讓篩選用的側欄和書單一樣寬，主次顛倒。如果書卡改成一列 4 張，內容要能被 4 整除，就會是 4＋8：佔幾欄要看裡面放什麼，沒有一個固定的答案。前三項檢查標成【本課規範】（B）：並排、佔滿 12 欄、落在欄線上是本課的格線規則；「側欄不超過 3 欄寬」是這一題自己的目標，沒有標分類。',
  fixed: { html: LIST },
  design: {
    mode: 'beginner',
    controls: [
      number('side-span', '側欄佔幾欄（--side-span）', '--side-span', 1, 12),
      number('main-span', '內容佔幾欄（--main-span）', '--main-span', 1, 12),
    ],
    initial: { 'side-span': 4, 'main-span': 8 },
  },
  solution: { 'side-span': 3, 'main-span': 9 },
  viewport: { width: 1280, height: 800 },
  widths: [1280, 768, 360],
  steps: [
    { check: 'align', category: 'B', selector: '.side, .main', edge: 'top', label: '側欄與內容並排：兩者的上緣在同一條線上' },
    { check: 'align', category: 'B', selector: '.top, .main', edge: 'right', label: '側欄與內容合起來佔滿 12 欄：內容的右緣對齊頁首的右緣' },
    { check: 'align', category: 'B', selector: '.book', edge: 'both', grid: { container: '.layout', columns: 12, gutter: 24 }, label: '內容裡的書卡也落在頁面 12 欄的欄線上' },
    { check: 'box', selector: '.side', measure: 'width', value: 300, op: 'max', label: '側欄最多 3 欄寬（不超過 300px，本題的目標）' },
  ],
  mistakes: [
    { state: { 'side-span': 3 }, why: '只把側欄改成 3 欄，內容仍是 8 欄：合起來只有 11 欄，內容右邊空出一欄，和頁首的右緣對不齊。', fails: '側欄與內容合起來佔滿 12 欄：內容的右緣對齊頁首的右緣' },
    { state: { 'main-span': 9 }, why: '只把內容改成 9 欄，側欄仍是 4 欄：加起來 13 欄，超過 12 欄，內容放不下，被擠到側欄下面。', fails: '側欄與內容並排：兩者的上緣在同一條線上' },
    { state: { 'side-span': 2, 'main-span': 10 }, why: '側欄 2 欄、內容 10 欄：加起來是 12，但 10 欄分不成一列 3 張，書卡的邊緣落在欄線之間。', fails: '內容裡的書卡也落在頁面 12 欄的欄線上' },
    { state: { 'side-span': 6, 'main-span': 6 }, why: '側欄 6 欄、內容 6 欄：每一項都落在欄線上，但篩選用的側欄佔了半個頁面，書單反而被擠窄。', fails: '側欄最多 3 欄寬（不超過 300px，本題的目標）' },
  ],
});

export const UI05: LessonContent = {
  lessonId: 'UI05',
  motivation: '島嶼書店的首頁上，書卡一列 5 張、分類方格一列 6 格、橫幅的文字比書卡多縮進 8px、側欄佔了三分之一的寬度：每一塊單看都說得過去，放在一起卻像好幾個人各畫各的。這一課用版面格線（layout grid）把頁面分成固定的欄，讓每一塊的邊緣都落在同一組線上：先認識欄、欄距與邊界，再用本課的 12、8、4 欄格線決定內容佔幾欄，讓元素對齊格線也對齊彼此，最後在 1280、768、360 三種寬度下調整欄數。學完之後，你能為一個頁面規劃格線，並說明每個元素對齊到哪條線。這一課用控制項作答，不需要寫 CSS；有兩處用中階模式，請你讀懂控制項產生的 CSS。',
  sections: [
    {
      id: 'ui05-why', title: '為什麼需要版面格線',
      blocks: [
        { type: 'p', text: '一個看起來「排得很整齊」的頁面，多半不是因為每一塊都仔細量過，而是因為它們共用同一組看不見的直線。這組直線就是版面格線（layout grid）：把頁面的寬度分成數量固定、寬度相等的欄（column），欄與欄之間留一段固定的欄距（gutter），頁面左右兩側再留一段邊界（margin）。元素放在格線上時，左緣從某一欄的起點開始，右緣停在某一欄的終點，中間跨過整數欄。這些欄的邊緣，就是頁面上的對齊線（alignment line）。' },
        { type: 'p', text: '格線的好處和 UI04 的間距尺度很像，只是它管的是水平方向的位置與寬度：' },
        { type: 'list', items: [
          '一致：不同的區塊從同樣的幾條線開始、停在同樣的幾條線，畫面讀起來像同一個人做的。',
          '少做決定：一張卡片要多寬，不再是從任何數字裡挑，而是「佔 3 欄還是 4 欄」。',
          '換寬度時有規則：螢幕變窄時，改的是欄數與每一塊佔幾欄，而不是每個元素各自重新估一次。',
          '好溝通、好檢查：「書卡佔 3 欄」比「書卡大約 280px」清楚，也看得出哪一塊離開了格線。',
        ] },
        { type: 'example', id: 'ui05-anatomy' },
        { type: 'p', text: '勾選「顯示格線」：粉紅色的直條是 12 個欄，直條之間的空隙是欄距，最左與最右的空白是邊界。四張書卡各佔 3 欄，標題和第一張書卡都從第 1 欄的起點開始。注意欄寬不是直接設定的，而是算出來的：頁寬扣掉兩側的邊界與 11 段欄距，再平分成 12 份，(1280 − 2 × 40 − 11 × 24) ÷ 12 = 78px。把欄距改成 32px，每一欄變窄，書卡跟著變窄，但仍然在欄線上；把邊界改成 64px，整組格線往內收。欄距與邊界是格線的一部分：決定一次，頁面上的每一塊都跟著用。' },
        { type: 'callout', tone: 'note', title: '格線的邊界不是 CSS 的 margin', text: '格線的邊界（margin）和 CSS 的 `margin` 屬性同名，意思卻不同：前者是整個頁面左右兩側不放內容的留白，後者是一個元素和鄰居之間的外距（UI04）。本課的頁面用頁面容器的內距做出格線的邊界。瀏覽器的捲軸佔掉寬度時，欄會窄一點；檢查依頁面實際的寬度計算欄線。' },
      ],
    },
    {
      id: 'ui05-grid', title: '本課的格線：12、8、4 欄',
      blocks: [
        { type: 'p', text: '本課在三種寬度各用一組格線：1024px 以上是寬版，600–1023px 是中版，600px 以下是窄版；練習用 1280、768、360 三個寬度代表它們。版面換一組規則的寬度叫做斷點（breakpoint）。' },
        { type: 'table', head: ['', '寬版（1280px）', '中版（768px）', '窄版（360px）'], rows: [
          ['欄數', '12', '8', '4'],
          ['欄距', '24px', '16px', '16px'],
          ['邊界', '40px', '24px', '16px'],
          ['欄寬（算出來的）', '78px', '76px', '70px'],
          ['佔 3／4／4 欄的書卡', '282px，一列 4 張', '352px，一列 2 張', '328px，一列 1 張'],
        ] },
        { type: 'p', text: '看「欄寬」那一列：三種寬度的欄都在 70–78px 之間。窄的螢幕不是把 12 欄等比例縮小，而是減少欄數，讓每一欄維持差不多的寬度；一張書卡在手機上佔滿 4 欄，大小和桌機上佔 3 欄的書卡差不多，裡面的字也不必縮小。欄距與邊界在窄版也跟著縮小，因為手機的寬度寶貴，但不會縮到 0：內容貼著螢幕邊緣很難讀，也容易被手指或手機殼擋住。' },
        { type: 'p', text: '為什麼寬版常用 12 欄？因為 12 可以被 1、2、3、4、6、12 整除：兩等分（6＋6）、三等分（4＋4＋4）、四等分（3＋3＋3＋3）、三分之一加三分之二（4＋8）都剛好落在欄線上。8 欄可以分成兩份或四份，4 欄可以分成兩份；而 8 是 4 的兩倍，窄版佔滿 4 欄的元素，到了中版可以佔 8 欄的一半，換寬度時好推算。' },
        { type: 'example', id: 'ui05-three-widths' },
        { type: 'p', text: '這個範例是中階模式。產生的 CSS 把三個欄數都寫在 `:root` 上：`--cols-wide`、`--cols-mid`、`--cols-narrow`，每一條上面的註解是它來自的控制項。三個值同時存在，真正決定哪一個生效的是頁面 HTML 裡的媒體查詢（media query）：沒有條件的規則用 `--cols-narrow`，`@media (min-width: 600px)` 裡改用 `--cols-mid`，`@media (min-width: 1024px)` 裡改用 `--cols-wide`。所以 768 寬時讀的是 `--cols-mid`。試著把中版的欄數改成 12，再切到 768px：書卡仍然佔 4 欄，但每一欄只剩約 45px，一列變成 3 張，邊緣也離開了粉紅色的 8 欄格線。' },
        { type: 'callout', tone: 'warning', title: '12／8／4 欄不是標準', text: '本課的格線是一種常見的選擇，不是規定。很多產品用別的組合：寬版 16 欄或 24 欄、中版 6 欄或 12 欄、窄版 2 欄；也有團隊讓邊界隨寬度放大，或在寬螢幕上限制內容的最大寬度、兩側留更多空白。所以本課的格線檢查都標成【本課規範】（B），意思是「這一課選了這組格線」，不是「其他欄數都是錯的」。同一個產品裡大家用同一組格線，比選哪一組更重要。' },
      ],
    },
    {
      id: 'ui05-span', title: '跨欄：內容佔幾欄',
      blocks: [
        { type: 'p', text: '有了格線，排版的問題就變成「每一塊佔幾欄」，也就是跨欄（span）。同一列裡各塊佔的欄數加起來等於欄數，這一列就從左邊界排到右邊界；加起來不夠，右邊會空出幾欄，有時這是刻意的留白；超過了，最後一塊就會被擠到下一列。寬版 12 欄常見的組合：' },
        { type: 'table', head: ['組合', '常見的用法（例子，不是規定）'], rows: [
          ['12', '橫幅、頁首、整列的標題'],
          ['6＋6', '兩個並列的推薦區塊，或圖片與說明各佔一半'],
          ['4＋4＋4', '三個並列的服務介紹'],
          ['3＋3＋3＋3', '一列 4 張的書卡'],
          ['8＋4', '文章與旁邊的補充資訊'],
          ['3＋9', '左邊的篩選側欄與右邊的書單'],
          ['2＋8＋2', '置中的閱讀欄，兩側各空 2 欄'],
        ] },
        { type: 'example', id: 'ui05-spans' },
        { type: 'p', text: '四列各用不同的組合，但每一塊都落在同一組 12 欄的欄線上，所以不同的列之間也會對齊：第三列的「選書服務」和第四列的「營業時間」都從第 9 欄開始。第三列的三個介紹放在自己的格子裡（一列 3 格），這叫巢狀格線（nested grid）。巢狀格線要對齊外層的格線，有兩個條件：格數要能整除它佔的欄數（12 ÷ 3 = 4），格與格的間距要等於外層的欄距（24px）。把間距改成 16px 試試：三個介紹各寬了約 5px，邊緣一格一格偏離欄線，「選書服務」也不再和「營業時間」對齊。差距很小，但整頁就多出兩條只差幾 px 的線。' },
        { type: 'callout', tone: 'tip', title: '內容決定跨幾欄', text: '跨幾欄要看內容，而不是看哪個數字好算。一段長文佔滿 12 欄，在寬螢幕上每一行太長，讀到行尾很難找回下一行的開頭；佔 8 欄，或置中佔 6 到 8 欄，比較好讀。也不是每個元素都要跨整數欄：一個只有幾個字的按鈕不必撐滿任何欄，讓它的左緣對齊格線，和上面的文字共用一條線就夠了。' },
      ],
    },
    {
      id: 'ui05-align', title: '對齊線：對齊格線，也對齊彼此',
      blocks: [
        { type: 'p', text: '格線給的是可以用的線，真正讓畫面整齊的，是元素實際共用了哪幾條線。對齊有兩種：對齊格線，也就是元素的邊緣落在欄線上；以及元素彼此對齊，幾個元素的左緣、右緣或上緣在同一條線上。在一張卡片或一個區塊裡，文字、圖片與按鈕不一定各自跨整數欄，但它們應該共用盡量少的幾條線。' },
        { type: 'example', id: 'ui05-lines' },
        { type: 'p', text: '這一頁只用了兩條直的對齊線與一條橫的：第 1 欄的起點有麵包屑與封面；第 5 欄的起點有書名、作者、價格、按鈕與簡介；封面的上緣和書名的上緣在同一條水平線上。眼睛掃過這一頁，只需要記住兩個起點。把「書名往右推」調到 4px 試試：差距很小，書名卻像是從別的地方貼過來的。眼睛最擅長發現的正是「幾乎對齊」：差 40px 會被讀成刻意的縮排，差 4px 只會被讀成沒對好。對齊線越少，畫面越安靜；每多一條只差幾 px 的線，讀的人就要多判斷一次「這是不是另一組」。這是設計指引（C）層次的經驗，不是每個畫面唯一的答案。' },
        { type: 'p', text: '常見的錯誤是在同一個區塊裡混用兩種對齊：封面置中、文字靠左，畫面上就同時有一條中線和一條左線，兩者互相拉扯。整個區塊都置中也是一種一致的做法，適合只有幾行字的橫幅；文字一多，置中的每一行開頭位置都不同，就不好讀了，所以書籍頁、表單與清單多半選擇靠左的一條線。' },
        { type: 'p', text: '文字還有另一種對齊：基線（baseline），也就是一行文字「坐著」的那條線。書籍頁的價格「NT$ 380」是 20px，旁邊的「含運」是 14px：兩段文字以基線對齊時，看起來像同一行裡大小不同的字；如果改成盒子的上緣對齊或置中對齊，小字會浮起來或沉下去，看起來像沒對好。瀏覽器排同一行的文字時預設就以基線對齊，範例裡的「含運」就是這樣。基線的位置依字型而定，本課的檢查只量盒子的邊緣，不量基線。' },
        { type: 'callout', tone: 'note', title: '光學對齊：看起來齊才算齊', text: '有時幾何上對齊了，看起來卻不齊：圓形或三角形的圖示、以引號開頭的句子、有底色的按鈕與純文字的連結。有底色的按鈕，眼睛看到的是色塊的邊緣，所以讓色塊的左緣對齊上面的文字；沒有底色、只有文字的連結，眼睛看到的是文字，就讓文字對齊。為了看起來對齊而微調 1、2px，叫做光學對齊（optical alignment）。本課的檢查量的是盒子的邊緣；光學上的微調由你判斷，並且讓同樣的元件每次都做同樣的微調。' },
      ],
    },
    {
      id: 'ui05-responsive', title: '在不同寬度下調整欄數',
      blocks: [
        { type: 'p', text: '換到另一種寬度時，格線本身先變：欄數、欄距、邊界都換成那個寬度的一組。接著每一塊重新決定佔幾欄，而不是維持同樣的比例硬擠下去。島嶼書店的幾個區塊可以這樣安排：' },
        { type: 'table', head: ['區塊', '寬版（12 欄）', '中版（8 欄）', '窄版（4 欄）'], rows: [
          ['書卡', '佔 3 欄，一列 4 張', '佔 4 欄，一列 2 張', '佔 4 欄，一列 1 張'],
          ['篩選側欄與書單', '3 欄＋9 欄並排', '側欄移到書單上方，各佔 8 欄', '側欄收成一個「篩選」按鈕，書單佔 4 欄'],
          ['文章與補充資訊', '8 欄＋4 欄', '各佔 8 欄，上下排列', '各佔 4 欄，上下排列'],
          ['頁尾的三組連結', '4＋4＋4', '4＋4，第三組換到下一列', '各佔 4 欄，上下排列'],
        ] },
        { type: 'p', text: '從表格可以看出一個規則：同一個元件在不同寬度大致維持差不多的實際寬度，改變的是一列放幾個。所以一列放幾個，要能整除那個寬度的欄數：12 欄可以一列放 1、2、3、4、6 個，8 欄可以放 1、2、4 個，4 欄可以放 1、2 個（再多就太小了）。一列 3 個在 8 欄分不平，每個佔 2.67 欄，邊緣落在欄線之間，所以頁尾的三組連結在中版改成兩組一列。' },
        { type: 'p', text: '窄版最需要取捨。側欄在 360px 寬時沒有地方並排，常見的做法是移到內容上方、收成一個按鈕，或改成可以展開的區塊；不要只是把它縮成 1 欄寬，裡面的字會擠成一兩個字一行。順序也要想清楚：寬版裡左右並排的兩塊，到了窄版變成上下排列，排在前面的就是使用者先看到的。這些版面在網頁上要用 CSS 的媒體查詢與 CSS Grid 寫出來，寫法在網頁群島的響應式設計島（RWD）教；這一課專心做版面的決定。' },
        { type: 'callout', tone: 'tip', title: '斷點跟著內容走', text: '本課在 600px 與 1024px 換格線，是為了讓三個練習寬度各落在一種版面裡。實際的產品裡，斷點最好放在內容開始變得不好用的地方，例如書卡被擠得太窄、一行文字變得太長的時候，而不是照某一款手機或平板的寬度。裝置的尺寸一直在變，內容的需求比較穩定。' },
      ],
    },
    {
      id: 'ui05-plan', title: '規劃格線的步驟與檢查',
      blocks: [
        { type: 'p', text: '為一個頁面規劃格線，可以照這個順序：' },
        { type: 'list', ordered: true, items: [
          '列出頁面上的區塊與元件，以及要支援的寬度。',
          '為每一種寬度選一組格線：欄數、欄距、邊界，讓欄寬維持在差不多的範圍。',
          '決定每一塊在每一種寬度佔幾欄：同一列加起來等於欄數；巢狀格線的格數要能整除外層的欄數，間距等於欄距。',
          '在每一塊裡，讓文字、圖片與按鈕共用盡量少的對齊線，並讓這些線落在格線上。',
          '打開「顯示格線」，在每一種寬度看一次，說得出每個元素對齊到哪一條線；再用檢查確認邊緣真的落在線上。',
        ] },
        { type: 'p', text: '這一課的設計檢查都標成【本課規範】（B）：12、8、4 欄與它們的欄距、邊界，是本課為練習選的格線；元素彼此對齊、落在欄線上，是本課要求的版面規則。沒有任何標準規定頁面要用幾欄，所以這一課沒有【標準】（A）的檢查。「對齊線越少，畫面越安靜」這類經驗屬於設計指引（C），留在課文與解說，不評分。第三個練習的「側欄最多 3 欄寬」是那一題自己的目標，沒有標分類。' },
        { type: 'p', text: '想多試幾種格線，可以到互動實驗島的 CSS Grid Playground（`/learn/css-grid-playground`），調整欄數、間距與每一格的位置；那裡不檢查你的頁面，只是讓你看見格線怎麼排。' },
        { type: 'callout', tone: 'tip', title: '通過檢查是必要條件，不是證明', text: '每一塊都落在欄線上，畫面仍可能不好：書單一列只放 1 張書卡也在欄線上，卻讓寬螢幕上的頁面變得很長；每一塊都只佔 1 欄的頁面，也全部「對齊」。格線讓位置可以被檢查，佔幾欄、對齊哪一條線，仍是設計的判斷：依內容決定寬度，讓相關的東西共用同一條線，換寬度時讓元件維持好用的大小。' },
      ],
    },
  ],
  examples: [],
  exercises: [],
  quiz: [
    {
      id: 'ui05-q1', prompt: '1280px 寬的頁面用本課的寬版格線：12 欄、欄距 24px、左右邊界各 40px。一欄有多寬？',
      options: [
        '約 106.67px（1280 ÷ 12）',
        '100px（扣掉邊界之後的 1200 ÷ 12）',
        '約 84.67px（扣掉欄距之後的 1016 ÷ 12）',
        '78px',
      ],
      answer: 3,
      explanation: '欄寬要扣掉兩側的邊界，也要扣掉欄與欄之間的 11 段欄距，再平分：(1280 − 2 × 40 − 11 × 24) ÷ 12 = 936 ÷ 12 = 78px。只除以 12 忽略了邊界與欄距；100px 忘了欄距；84.67px 忘了邊界。欄寬是由頁寬、欄數、欄距與邊界算出來的，不是另外設定的值。',
    },
    {
      id: 'ui05-q2', prompt: '很多團隊在寬螢幕上選 12 欄。最主要的理由是什麼？',
      options: [
        '12 可以被 2、3、4、6 整除，兩等分、三等分、四等分與 4＋8 這些常見的版面都能落在欄線上',
        '無障礙標準要求寬螢幕至少使用 12 欄',
        '欄數越多，頁面一定越整齊',
        '12 欄的欄寬一定是 8 的倍數，符合間距尺度',
      ],
      answer: 0,
      explanation: '12 的因數多，所以半版、三分之一、四分之一的組合都能剛好跨整數欄，彈性大又不至於太碎。沒有任何無障礙標準規定欄數；欄數多不代表整齊，每一塊各佔 1 欄的頁面一樣零亂；欄寬由頁寬、欄距與邊界算出來，和是不是 8 的倍數無關。',
    },
    {
      id: 'ui05-q3', prompt: '關於本課在 1280、768、360px 使用 12、8、4 欄的格線，哪一句說法正確？',
      options: [
        '它是業界標準，每個產品都必須在這三個寬度使用這三種欄數',
        '只要欄數對了，欄距與邊界可以每個頁面各自決定',
        '它是本課選的一種常見做法，檢查標成【本課規範】；其他產品用 16 欄、6 欄或別的斷點，一樣可以做到一致',
        '窄版應該維持 12 欄，只是每一欄變窄，元素才會和寬版對齊',
      ],
      answer: 2,
      explanation: '沒有標準規定欄數與斷點，12／8／4 是常見的選擇；本課選了它，它就是本課的規範（B）。欄距與邊界也是格線的一部分，每個頁面各自決定就失去了一致。窄版維持 12 欄時，每一欄只剩二十幾 px，元件被擠得太窄；所以窄版減少欄數、讓每一欄維持差不多的寬度。',
    },
    {
      id: 'ui05-q4', prompt: '寬版的內容區佔 9 欄（頁面的欄距是 24px），裡面的書卡一列 3 張。設計師把書卡之間的間距設成 16px，結果會怎樣？',
      options: [
        '每張書卡比 3 欄寬一點，邊緣一張一張偏離頁面的欄線，和頁面上其他對齊欄線的區塊對不起來',
        '沒有影響：只要一列 3 張，書卡一定落在欄線上',
        '第三張書卡會被擠到下一列',
        '頁面會出現水平捲軸',
      ],
      answer: 0,
      explanation: '巢狀格線要對齊外層的格線，格數要能整除佔的欄數（9 ÷ 3 = 3），間距也要等於外層的欄距。間距 16px 比欄距少 8px，省下來的寬度平分給三張書卡，每張寬了約 5px，邊緣就落在欄線之間。書卡仍然一列 3 張，也不會超出內容區，所以不會換列，也不會出現水平捲軸。',
    },
    {
      id: 'ui05-q5', prompt: '手機版的書籍頁上，封面置中，書名、價格與按鈕靠左，左緣分別在 16、24、20px。哪一個改法最能讓畫面整齊？',
      options: [
        '把封面放大到佔滿寬度，其他元素不動',
        '封面不動，只把按鈕改到和書名一樣的 24px',
        '在每個元素之間加一條分隔線',
        '讓封面、書名、價格與按鈕共用同一條左線，並讓這條線落在格線的邊界（16px）上',
      ],
      answer: 3,
      explanation: '畫面不整齊的原因是對齊線太多：一條中線加上三條只差幾 px 的左線。共用一條落在格線上的左線，元素看起來就屬於同一欄，也和頁面上其他從邊界開始的內容對齊。只放大封面或只移動按鈕，都還留著好幾條線；分隔線增加了更多線條，沒有解決對齊的問題。',
    },
    {
      id: 'ui05-q6', prompt: '書卡上，20px 的價格「NT$ 380」右邊接著 14px 的「含運」。兩段文字怎麼對齊，看起來最像同一行？',
      options: [
        '上緣對齊：兩個盒子的頂端在同一條線上',
        '基線（baseline）對齊：兩段文字「坐著」的那條線在同一條線上',
        '置中對齊：兩個盒子的中心在同一條線上',
        '不必對齊，只要兩段文字之間的間距夠大',
      ],
      answer: 1,
      explanation: '同一行裡大小不同的字，以基線對齊時看起來最自然，像一句話裡的大字與小字；以上緣或中心對齊時，小字會浮起來或沉下去。瀏覽器排同一行的文字時預設就是基線對齊。基線的位置依字型而定，所以本課的檢查只量盒子的邊緣，基線留給你的眼睛判斷。',
    },
    {
      id: 'ui05-q7', prompt: '中版的格線是 8 欄、欄距 16px。一排分類方格放在自己的格子裡，格與格的間距是 16px。一列放幾格，每一格的兩緣才會都落在 8 欄的欄線上？',
      options: [
        '3 格',
        '5 格',
        '4 格',
        '6 格',
      ],
      answer: 2,
      explanation: '間距等於欄距時，一列幾格要能整除欄數，每一格才會剛好跨整數欄：8 欄可以一列 1、2、4、8 格，一列 4 格時每格佔 2 欄。一列 3 格每格佔 2.67 欄，5 格佔 1.6 欄，6 格佔 1.33 欄，邊緣都會落在欄線之間。這也是 12 欄常見的原因：它能整除的數比 8 多。',
    },
    {
      id: 'ui05-q8', prompt: '寬版的書單頁是側欄 3 欄＋內容 9 欄。到了 360px 寬（4 欄），側欄最合理的處理方式是什麼？',
      options: [
        '維持 3 欄寬，內容只剩 1 欄',
        '移到書單上方佔滿 4 欄，或收成一個「篩選」按鈕',
        '縮成 1 欄寬，繼續和內容左右並排',
        '直接刪掉：手機上的使用者不需要篩選',
      ],
      answer: 1,
      explanation: '窄版的欄數少，左右並排的兩塊通常改成上下排列，或把次要的區塊收起來，讓使用者需要時再打開。維持 3 欄或縮成 1 欄寬，不是內容被擠到只剩 70px，就是側欄的字一兩個字一行。直接刪掉功能會讓手機上的使用者沒辦法篩選；窄版要做的是重新安排，而不是拿掉需要的東西。',
    },
  ],
  webCode: {
    modes: ['beginner', 'intermediate'],
    examples: [anatomy, widths, spans, detail],
    exercises: [exTiles, exLine, exSidebar],
  },
};
