import type { CaseScenario } from '@/lib/case/types';
import { designExample, designExercise } from '@/lib/webcode/controls';
import type { WebControl } from '@/lib/webcode/lesson';
import type { LessonContent } from '../schema';

/*
 * DSY02 Design Tokens：色彩、字體、間距 (DSY-1). The second lesson of the design-systems island: design decisions written
 * as named tokens. The running example is 島嶼生活集團's design system 潮汐 (Tide) and its first, flat token list for
 * 島嶼書店 (colour --color-brand/-text/-surface/-border; spacing --space-1/2/3/4/6 on 4px; type --font-family-sans and
 * --font-size-sm/md/lg). Tiers and aliases are DSY03's (one forward pointer); scales, semantic colours and contrast are
 * UI09's and UI10's, spacing UI04's, type UI06's and UI07's, only cited. Colours are illustrative.
 * Pages (beginner panel, W18): a book card written twice, hard-coded and with tokens, that look the same (W16 same) until
 * a token changes; a token board (W16 scale on the spacing bars, rank of the type scale, the font stack). Exercises: the
 * colour tokens' values, each token measured on every component that uses it (W15 contrast A, WCAG 1.4.3 and 1.4.11;
 * the brand's hue range, B); the spacing and type tokens' values (W16 scale: on 4px, and --space-N is N × 4px, B; the
 * type scale's order, B; the font stack ends in sans-serif, a style check); and W18d token references (`input: 'token'`)
 * on a banner's padding, text colour and size, checked by what a check can prove without a click: the banner looks like
 * the card that already uses the tokens (W16 same, B) and its text reaches AA (A). No check reads the CSS text, so the
 * text says a reference cannot be told from an equal hard-coded value here; following a changed token is DSY03's check.
 * Case analysis (CA1): ten proposed names classified as good, value-in-name or place-in-name (this lesson's naming rule,
 * B), and eleven declarations of an outsourced banner classified as hard-coded, already a token, or not a design
 * decision (this lesson's line: colour, type and spacing values are decisions; 0, 100% and display are not).
 */

/** A bookshop page: its own styles first, then style.css (the panel's CSS applies last). */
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

/** 潮汐's tokens for 島嶼書店: a flat list in this lesson (illustrative values). */
const SANS = '"PingFang TC", "Noto Sans TC", "Microsoft JhengHei", sans-serif';
const COLORS = '--color-brand: #1e5bb8; --color-text: #1d2b42; --color-surface: #ffffff; --color-border: #7d8796;';
const SPACES = '--space-1: 4px; --space-2: 8px; --space-3: 12px; --space-4: 16px; --space-6: 24px;';
const TYPE = `--font-family-sans: ${SANS}; --font-size-sm: 14px; --font-size-md: 16px; --font-size-lg: 20px;`;

// ---- examples -------------------------------------------------------------------------------------------------------
/** One book card written twice: every value hard-coded, and every value a token. They look the same. */
const DECISION = page('同一張書卡，兩種寫法', `    :root { --color-text: #1d2b42; --color-surface: #ffffff; --color-border: #7d8796; ${SPACES} --font-family-sans: ${SANS}; --font-size-sm: 14px; --font-size-md: 16px; }
    body { margin: 0; padding: var(--space-4); background-color: var(--color-surface); }
    .pair { display: flex; flex-wrap: wrap; gap: var(--space-4); }
    .col { width: 260px; }
    .caption { margin: 0 0 var(--space-2); font-family: var(--font-family-sans); font-size: var(--font-size-sm); line-height: 20px; color: var(--color-text); }
    .book { box-sizing: border-box; }
    .book .buy { border: 0; font-family: inherit; }
    .hard { padding: 16px; border: 1px solid #7d8796; background-color: #ffffff; font-family: "PingFang TC", "Noto Sans TC", "Microsoft JhengHei", sans-serif; }
    .hard .title { margin: 0 0 8px; font-size: 20px; line-height: 28px; color: #1d2b42; }
    .hard .author { margin: 0 0 12px; font-size: 14px; line-height: 20px; color: #1d2b42; }
    .hard .buy { padding: 8px 16px; font-size: 16px; color: #ffffff; background-color: #1e5bb8; }
    .tokens { padding: var(--space-4); border: 1px solid var(--color-border); background-color: var(--color-surface); font-family: var(--font-family-sans); }
    .tokens .title { margin: 0 0 var(--space-2); font-size: var(--font-size-lg); line-height: 28px; color: var(--color-text); }
    .tokens .author { margin: 0 0 var(--space-3); font-size: var(--font-size-sm); line-height: 20px; color: var(--color-text); }
    .tokens .buy { padding: var(--space-2) var(--space-4); font-size: var(--font-size-md); color: var(--color-surface); background-color: var(--color-brand); }`, `  <div class="pair">
    <div class="col">
      <p class="caption">左：每個值直接寫在元件裡</p>
      <article class="book hard">
        <h2 class="title">潮間帶觀察手記</h2>
        <p class="author">島嶼自然寫作社 著・NT$ 360</p>
        <button class="buy" type="button">加入購物車</button>
      </article>
    </div>
    <div class="col">
      <p class="caption">右：每個值都引用潮汐的 token</p>
      <article class="book tokens">
        <h2 class="title">潮間帶觀察手記</h2>
        <p class="author">島嶼自然寫作社 著・NT$ 360</p>
        <button class="buy" type="button">加入購物車</button>
      </article>
    </div>
  </div>`);
const decision = designExample({
  id: 'dsy02-decision', title: '同一張書卡，兩種寫法',
  description: '島嶼書店的同一張書卡寫了兩次：左邊每個顏色、字級與間距都直接寫成數值，右邊每個值都寫成 var(--…)，引用潮汐的 token。這是一個有設計控制面板的頁面：控制項設定 token 的值，它們產生的 CSS 會一起顯示（唯讀，可以收合），你只要操作控制項，不需要寫 CSS。先比較兩張書卡，再拉動「品牌色」、把「大字級」改成 24px，看哪一張跟著變。',
  files: { html: DECISION },
  design: {
    mode: 'beginner',
    controls: [
      { id: 'brand', label: '品牌色（--color-brand）', target: { variable: '--color-brand' }, input: 'color' },
      { id: 'size-lg', label: '大字級（--font-size-lg）', target: { variable: '--font-size-lg' }, input: 'scale', unit: 'px', values: [18, 20, 24] },
    ],
    initial: { brand: '#1e5bb8', 'size-lg': 20 },
  },
  observe: [
    { check: 'same', category: 'B', selector: '.book .buy', properties: ['background-color', 'color', 'padding-top', 'padding-left', 'font-size'], label: '現在兩個按鈕一模一樣：底色、文字色、內距與字級都相同' },
    { check: 'same', category: 'B', selector: '.book .title', properties: ['font-family', 'font-size', 'color'], label: '兩個書名也一樣：同一組字體、同樣 20px、同一個文字色' },
    { check: 'style', selector: '.tokens .buy', property: 'background-color', value: '#1e5bb8', label: '右邊的按鈕寫的是 var(--color-brand)，瀏覽器算出來的是 token 現在的值 #1e5bb8' },
    { check: 'contrast', category: 'A', selector: '.book .buy', every: true, label: '兩個按鈕的白字在品牌藍上都達到 AA（WCAG 1.4.3，一般文字 4.5:1）' },
  ],
});

/** 潮汐's token board for 島嶼書店: colour swatches, spacing bars at their real size and the type scale. */
const BOARD = page('潮汐的 token 清單', `    :root { ${COLORS} ${SPACES} --font-size-sm: 14px; --font-size-md: 16px; --font-size-lg: 20px; }
    body { margin: 0; padding: var(--space-4); font-family: var(--font-family-sans); font-size: var(--font-size-md); line-height: 1.5; color: var(--color-text); background-color: var(--color-surface); }
    h2 { margin: 0 0 var(--space-2); font-size: var(--font-size-md); }
    .group { margin: 0 0 var(--space-4); }
    .rows { margin: 0; padding: 0; list-style: none; }
    .rows li { display: flex; align-items: center; gap: var(--space-3); margin: 0 0 var(--space-2); font-size: var(--font-size-sm); }
    .rows code { min-width: 150px; }
    .sw { flex: none; box-sizing: border-box; width: var(--space-6); height: var(--space-6); border: 1px solid var(--color-border); }
    .c-brand { background-color: var(--color-brand); }
    .c-text { background-color: var(--color-text); }
    .c-surface { background-color: var(--color-surface); }
    .c-border { background-color: var(--color-border); }
    .bar { flex: none; height: var(--space-4); background-color: var(--color-brand); }
    .s1 { width: var(--space-1); }
    .s2 { width: var(--space-2); }
    .s3 { width: var(--space-3); }
    .s4 { width: var(--space-4); }
    .s6 { width: var(--space-6); }
    .type { margin: 0 0 var(--space-2); font-family: var(--font-family-sans); line-height: 1.4; }
    .type-lg { font-size: var(--font-size-lg); }
    .type-md { font-size: var(--font-size-md); }
    .type-sm { font-size: var(--font-size-sm); }`, `  <section class="group">
    <h2>色彩</h2>
    <ul class="rows">
      <li><span class="sw c-brand"></span><code>--color-brand</code>#1e5bb8</li>
      <li><span class="sw c-text"></span><code>--color-text</code>#1d2b42</li>
      <li><span class="sw c-surface"></span><code>--color-surface</code>#ffffff</li>
      <li><span class="sw c-border"></span><code>--color-border</code>#7d8796</li>
    </ul>
  </section>
  <section class="group">
    <h2>間距（實際大小）</h2>
    <ul class="rows">
      <li><code>--space-1</code><span class="bar s1"></span>4px</li>
      <li><code>--space-2</code><span class="bar s2"></span>8px</li>
      <li><code>--space-3</code><span class="bar s3"></span>12px</li>
      <li><code>--space-4</code><span class="bar s4"></span>16px</li>
      <li><code>--space-6</code><span class="bar s6"></span>24px</li>
    </ul>
  </section>
  <section class="group">
    <h2>字體</h2>
    <p class="type type-lg">--font-size-lg 20px：潮間帶觀察手記</p>
    <p class="type type-md">--font-size-md 16px：跟著觀察員在退潮時認識礁岩上的生物。</p>
    <p class="type type-sm">--font-size-sm 14px：島嶼自然寫作社 著</p>
  </section>`);
const board = designExample({
  id: 'dsy02-board', title: '潮汐給島嶼書店的 token 清單',
  description: '潮汐為島嶼書店整理的第一份 token：四個色彩、五格間距與三個字級，間距條依實際大小畫出。控制項設定字體 token（--font-family-sans）：三組字體堆疊各不相同，最後都是通用字族 sans-serif。換一組看看三行字的樣子。',
  files: { html: BOARD },
  design: {
    mode: 'beginner',
    controls: [
      { id: 'font-sans', label: '無襯線字體（--font-family-sans）', target: { variable: '--font-family-sans' }, input: 'keyword',
        values: [SANS, '"Noto Sans TC", "PingFang TC", "Microsoft JhengHei", sans-serif', 'system-ui, sans-serif'],
        names: ['蘋方優先，最後 sans-serif', '思源黑體優先，最後 sans-serif', '系統介面字體，最後 sans-serif'] },
    ],
    initial: { 'font-sans': SANS },
  },
  observe: [
    { check: 'scale', category: 'B', selector: '.bar', properties: [':width'], step: 4, label: '五格間距都是 4px 的倍數：4、8、12、16、24（潮汐的間距尺度）' },
    { check: 'rank', category: 'B', selectors: ['.type-lg', '.type-md', '.type-sm'], by: 'font-size', label: '字級由大到小：lg、md、sm（潮汐的字級尺度）' },
    { check: 'style', selector: '.type', property: 'font-family', value: 'sans-serif', match: 'includes', every: true, label: '三行字都用 --font-family-sans：一串中文字體，最後是通用字族 sans-serif' },
    { check: 'contrast', category: 'A', selector: '.type', every: true, label: '三行字在白色表面上都達到 AA（WCAG 1.4.3）' },
  ],
});

// ---- exercise 1: the colour tokens ---------------------------------------------------------------------------------
const SHELF = page('新書到貨', `    :root { --color-surface: #ffffff; ${SPACES} ${TYPE} }
    body { margin: 0; padding: var(--space-4); font-family: var(--font-family-sans); font-size: var(--font-size-md); line-height: 1.5; color: var(--color-text); background-color: var(--color-surface); }
    .top { display: flex; flex-wrap: wrap; align-items: center; justify-content: space-between; gap: var(--space-3); max-width: 480px; margin: 0 0 var(--space-3); }
    h1 { margin: 0; font-size: var(--font-size-lg); line-height: 1.4; }
    .search { box-sizing: border-box; width: 200px; padding: var(--space-2) var(--space-3); border: 1px solid var(--color-border); background-color: var(--color-surface); font: inherit; color: var(--color-text); }
    .books { max-width: 480px; margin: 0 0 var(--space-3); padding: 0; list-style: none; }
    .books li { display: flex; flex-wrap: wrap; align-items: center; justify-content: space-between; gap: var(--space-2); padding: var(--space-3) 0; border-bottom: 1px solid var(--color-border); }
    .title { margin: 0; font-weight: 700; }
    .author, .price { margin: 0; font-size: var(--font-size-sm); }
    .buy { padding: var(--space-2) var(--space-4); border: 0; font: inherit; color: var(--color-surface); background-color: var(--color-brand); }
    .more { color: var(--color-brand); }`, `  <div class="top">
    <h1>新書到貨</h1>
    <input class="search" type="search" aria-label="搜尋書名或作者">
  </div>
  <ul class="books">
    <li><div><p class="title">潮間帶觀察手記</p><p class="author">島嶼自然寫作社 著</p><p class="price">NT$ 360</p></div><button class="buy" type="button">加入購物車</button></li>
    <li><div><p class="title">燈塔看守人</p><p class="author">林小島 著</p><p class="price">NT$ 320</p></div><button class="buy" type="button">加入購物車</button></li>
    <li><div><p class="title">島上的植物圖鑑</p><p class="author">陳海岸 著</p><p class="price">NT$ 450</p></div><button class="buy" type="button">加入購物車</button></li>
  </ul>
  <a class="more" href="#all">看全部新書</a>`);
const TEXT_AA = '用 --color-text 的每一段文字都在白色表面上達到 AA（WCAG 1.4.3）';
const BRAND_AA = '品牌色的兩種用法都達到 AA：按鈕上的白字、白底上的連結（WCAG 1.4.3）';
const BORDER_3 = '搜尋框的邊框和白色表面至少 3:1（WCAG 1.4.11 非文字對比，AA）';
const BRAND_HUE = '--color-brand 是島嶼書店的藍：色相在 205°–230° 之間（潮汐給書店的品牌規範）';
const colorControls: WebControl[] = [
  { id: 'brand', label: '品牌色（--color-brand）', target: { variable: '--color-brand' }, input: 'color' },
  { id: 'text', label: '文字色（--color-text）', target: { variable: '--color-text' }, input: 'color' },
  { id: 'border', label: '邊框色（--color-border）', target: { variable: '--color-border' }, input: 'color' },
];
const exColors = designExercise({
  id: 'dsy02-x-colors', title: '新書到貨：設定三個色彩 token',
  statement: '島嶼書店的「新書到貨」頁已經全部改用潮汐的 token：每個元件都寫 `var(--color-…)`，自己不存任何色碼。`--color-surface` 已經定好是白色（寫在頁面裡），另外三個色彩 token 的值由你用控制項設定：品牌色、文字色與邊框色。現在三個值都太淡：書名與作者讀不清楚，按鈕上的白字不夠清楚，搜尋框幾乎看不到邊。每個 token 都用在好幾個地方，檢查會量每一個用到它的元件；品牌色也要留在島嶼書店的藍。不需要寫 CSS。',
  hints: [
    '先找出每個 token 用在哪裡：--color-brand 是三個按鈕的底色，也是「看全部新書」連結的字色；--color-border 是搜尋框的邊框，也是清單的分隔線。',
    '按鈕上的白字與白底上的藍色連結，量的是同一組顏色（白與品牌藍）：一個夠深的藍，兩種用法都會達到 4.5:1，例如 #1e5bb8。',
    '搜尋框的邊框是辨認輸入框需要的圖形，和白色至少 3:1，例如 #7d8796；分隔線共用同一個 token。',
  ],
  explanation: '參考解答：--color-brand #1e5bb8（和白色 6.47:1）、--color-text #1d2b42（14.22:1）、--color-border #7d8796（3.63:1）。這一題的重點不是挑顏色，而是一個 token 的值一次決定很多元件：--color-text 同時是標題、書名、作者與價格的字色，所以檢查用 every 量每一段文字；--color-brand 同時是按鈕的底色與連結的字色，深到放得了白字，也就深到能在白底上當連結。三項對比是標準（A）：文字 4.5:1 是 WCAG 1.4.3，搜尋框邊框的 3:1 是 1.4.11 的非文字對比。品牌藍的色相範圍是潮汐給書店的規範（B）：它記錄的是品牌的決策，不只是一個夠深的顏色。其他顏色也會通過，例如品牌色 #2b6cc4（5.19:1）。這些檢查只量這一頁的這幾個元件，通過不代表整個網站符合 WCAG。',
  fixed: { html: SHELF },
  design: { mode: 'beginner', controls: colorControls, initial: { brand: '#5b9be6', text: '#8a94a3', border: '#d5dbe3' } },
  solution: { brand: '#1e5bb8', text: '#1d2b42', border: '#7d8796' },
  steps: [
    { check: 'contrast', category: 'A', selector: 'h1, .title, .author, .price', every: true, label: TEXT_AA },
    { check: 'contrast', category: 'A', selector: '.buy, .more', every: true, label: BRAND_AA },
    { check: 'contrast', category: 'A', selector: '.search', part: 'border', label: BORDER_3 },
    { check: 'color', category: 'B', selector: '.buy', property: 'background-color', hue: [205, 230], label: BRAND_HUE },
  ],
  mistakes: [
    { state: { brand: '#3d7ad6', text: '#1d2b42', border: '#7d8796' }, fails: BRAND_AA,
      why: '品牌色換成 #3d7ad6，看起來已經夠深，白字卻只有 4.24:1，差一點點也不到 4.5:1；同一個值也用在連結上，所以連結一起不合格。token 用在幾個地方，就要在幾個地方都成立。' },
    { state: { brand: '#1e5bb8', border: '#7d8796' }, fails: TEXT_AA,
      why: '品牌色與邊框都好了，文字色還是 #8a94a3：在白色上只有 3.07:1，標題、書名、作者與價格一起讀不清楚。一個 token 錯了，用到它的每一段文字都跟著錯。' },
    { state: { brand: '#1e5bb8', text: '#1d2b42' }, fails: BORDER_3,
      why: '邊框色還是 #d5dbe3，和白色只有 1.39:1：搜尋框的邊幾乎看不見，視力較弱的人找不到可以輸入的地方。' },
    { state: { brand: '#1b6e3a', text: '#1d2b42', border: '#7d8796' }, fails: BRAND_HUE,
      why: '#1b6e3a 和白色 6.29:1，對比沒有問題，但它是綠色，比較像島嶼咖啡的顏色。--color-brand 的值是品牌的決策，不只是一個夠深的顏色。' },
  ],
});

// ---- exercise 2: the spacing and type tokens -----------------------------------------------------------------------
const NO_GENERIC = '"PingFang TC", "Noto Sans TC", "Microsoft JhengHei"';
const SERIF = '"Songti TC", "Noto Serif TC", serif';
const PICKS = page('本週選書', `    :root { ${COLORS} --space-1: 4px; --space-3: 12px; --space-6: 24px; --font-size-sm: 14px; --font-size-md: 16px; }
    body { margin: 0; padding: var(--space-6) var(--space-4); font-family: var(--font-family-sans); font-size: var(--font-size-md); line-height: 1.5; color: var(--color-text); background-color: var(--color-surface); }
    h1 { margin: 0 0 var(--space-4); font-size: var(--font-size-lg); line-height: 1.4; }
    .list { display: grid; gap: var(--space-4); max-width: 440px; margin: 0; padding: 0; list-style: none; }
    .card { padding: var(--space-4); border: 1px solid var(--color-border); }
    .title { margin: 0 0 var(--space-2); font-size: var(--font-size-md); font-weight: 700; }
    .desc { margin: 0 0 var(--space-3); font-size: var(--font-size-md); }
    .meta { display: flex; flex-wrap: wrap; gap: var(--space-2); margin: 0; font-size: var(--font-size-sm); }
    .tag { padding: var(--space-1) var(--space-2); border: 1px solid var(--color-border); }`, `  <h1>本週選書</h1>
  <ul class="list">
    <li class="card">
      <p class="title">潮間帶觀察手記</p>
      <p class="desc">跟著島上的自然觀察員，在退潮的兩個小時裡認識礁岩上的生物。</p>
      <p class="meta"><span class="tag">自然</span><span class="tag">新書</span></p>
    </li>
    <li class="card">
      <p class="title">燈塔看守人</p>
      <p class="desc">一座小島、一盞燈，和一位守了三十年燈塔的人。</p>
      <p class="meta"><span class="tag">小說</span></p>
    </li>
    <li class="card">
      <p class="title">海風的筆記</p>
      <p class="desc">十二個港口的十二種風，寫給喜歡慢慢旅行的人。</p>
      <p class="meta"><span class="tag">旅行</span><span class="tag">散文</span></p>
    </li>
  </ul>`);
const SPACE_SCALE = '書卡、書名與標籤的間距都是 4px 的倍數（潮汐的間距尺度）';
const SPACE_4 = '書卡的內距是 --space-4 的 16px（潮汐的命名：--space-N 是 N × 4px）';
const SPACE_2 = '書名下方的間距是 --space-2 的 8px（同一條命名規則）';
const TYPE_ORDER = '字級由大到小：標題的 lg 比內文的 md 大，md 比說明的 sm 大（潮汐的字級規範）';
const FONT_STACK = '--font-family-sans 是以 sans-serif 收尾的無襯線字體堆疊（潮汐的字體規範）';
const scaleControls: WebControl[] = [
  { id: 'space-2', label: '間距 2（--space-2）', target: { variable: '--space-2' }, input: 'length', unit: 'px', min: 2, max: 24, step: 1 },
  { id: 'space-4', label: '間距 4（--space-4）', target: { variable: '--space-4' }, input: 'length', unit: 'px', min: 4, max: 32, step: 1 },
  { id: 'size-lg', label: '大字級（--font-size-lg）', target: { variable: '--font-size-lg' }, input: 'length', unit: 'px', min: 12, max: 32, step: 1 },
  { id: 'font-sans', label: '無襯線字體（--font-family-sans）', target: { variable: '--font-family-sans' }, input: 'keyword',
    values: [SANS, NO_GENERIC, SERIF], names: ['蘋方、思源黑體、微軟正黑體，最後 sans-serif', '同樣三種字體，沒有通用字族', '宋體與思源宋體，最後 serif'] },
];
const exScale = designExercise({
  id: 'dsy02-x-scale', title: '本週選書：設定間距與字體 token',
  statement: '「本週選書」頁用到潮汐的間距與字體 token：書卡的內距與書卡之間的距離是 `--space-4`，書名下方與標籤左右的內距是 `--space-2`，標題用 `--font-size-lg`，整頁的字體是 `--font-family-sans`。這四個 token 的值由你設定；其他 token（例如 `--space-1`、`--space-3`、`--font-size-sm`、`--font-size-md`）已經寫在頁面裡。潮汐的規則：間距都在 4px 的尺度上，而且 `--space-N` 是 N × 4px；字級由大到小是 lg、md、sm；字體堆疊以通用字族 sans-serif 收尾。不需要寫 CSS。',
  hints: [
    '--space-2 是 2 × 4 = 8px，--space-4 是 4 × 4 = 16px。現在的 10px 與 14px 都不是 4 的倍數。',
    '12px 在 4px 的尺度上，但它是 --space-3 的值：名字和值對不上，大家就不敢相信名字了。',
    '--font-size-md 是 16px，lg 要比它大，例如 20px；字體選一組最後是 sans-serif 的堆疊。',
  ],
  explanation: '參考解答：--space-2 8px、--space-4 16px、--font-size-lg 20px、--font-family-sans 選以 sans-serif 收尾的那一組。間距的三項檢查各管一件事：第一項看每個間距是不是 4px 的倍數（尺度），第二、三項看值和名字對不對得上（--space-N 是 N × 4px）。12px 能通過第一項，卻讓 --space-4 或 --space-2 和 --space-3 一樣大，名字就失去意義。字級的檢查只看大小順序：lg 和 md 一樣大，就不需要兩個 token；lg 也可以是 18px 或 24px，只要比 md 大。字體選宋體那一組時，名字叫 sans 卻是襯線字，值和名字一樣對不上；沒有通用字族的那一組，在三種字體都沒有的電腦上會改用瀏覽器的預設字體。這些規則都是潮汐的規範（B）：4px、這幾格與 20px 是這個系統的選擇，不是業界標準，別的系統可能以 8px 為單位，或把 lg 訂成 18px。字體堆疊的檢查讀的是瀏覽器算出的 font-family，沒有分類標籤。',
  fixed: { html: PICKS },
  design: { mode: 'beginner', controls: scaleControls, initial: { 'space-2': 10, 'space-4': 14, 'size-lg': 15, 'font-sans': NO_GENERIC } },
  solution: { 'space-2': 8, 'space-4': 16, 'size-lg': 20, 'font-sans': SANS },
  steps: [
    { check: 'scale', category: 'B', selector: '.card, .title, .tag', properties: ['padding-left', 'margin-bottom'], step: 4, label: SPACE_SCALE },
    { check: 'scale', category: 'B', selector: '.card', properties: ['padding-top', 'padding-left'], values: [16], label: SPACE_4 },
    { check: 'scale', category: 'B', selector: '.title', properties: ['margin-bottom'], values: [8], label: SPACE_2 },
    { check: 'rank', category: 'B', selectors: ['h1', '.desc', '.meta'], by: 'font-size', label: TYPE_ORDER },
    { check: 'style', selector: 'body', property: 'font-family', value: 'sans-serif', match: 'includes', label: FONT_STACK },
  ],
  mistakes: [
    { state: { 'space-4': 16, 'size-lg': 20, 'font-sans': SANS }, fails: SPACE_SCALE,
      why: '--space-2 還是 10px：不在 4px 的尺度上，書名下方和標籤的內距都多了 2px，和其他用 8px 的元件對不齊。' },
    { state: { 'space-2': 8, 'space-4': 12, 'size-lg': 20, 'font-sans': SANS }, fails: SPACE_4,
      why: '--space-4 設成 12px，在尺度上，但那是 --space-3 的值：設計稿說「space-4」時，畫面卻是 12px，名字不再可信。' },
    { state: { 'space-2': 12, 'space-4': 16, 'size-lg': 20, 'font-sans': SANS }, fails: SPACE_2,
      why: '--space-2 設成 12px，也在尺度上，但 --space-2 應該是 8px：書名下方的間距變得和 --space-3 一樣。' },
    { state: { 'space-2': 8, 'space-4': 16, 'size-lg': 16, 'font-sans': SANS }, fails: TYPE_ORDER,
      why: '--font-size-lg 是 16px，和內文的 md 一樣大：標題和內文分不出層級，兩個 token 也成了同一個決定。' },
    { state: { 'space-2': 8, 'space-4': 16, 'size-lg': 20, 'font-sans': SERIF }, fails: FONT_STACK,
      why: '這組是宋體與思源宋體，最後是 serif：名字叫 --font-family-sans，值卻是襯線字。用到它的人看名字，會以為拿到的是無襯線字。' },
  ],
});

// ---- exercise 3: token references (W18d) ---------------------------------------------------------------------------
const HOME = page('首頁', `    :root { ${COLORS} ${SPACES} ${TYPE} }
    body { margin: 0; padding: var(--space-4); font-family: var(--font-family-sans); font-size: var(--font-size-md); line-height: 1.5; color: var(--color-text); background-color: var(--color-surface); }
    .home { display: grid; gap: var(--space-4); max-width: 440px; }
    .card, .banner { border: 1px solid var(--color-border); background-color: var(--color-surface); }
    .card { padding: var(--space-4); }
    .banner { border-color: var(--color-brand); }
    .card h2, .banner h2 { margin: 0 0 var(--space-2); font-size: var(--font-size-lg); line-height: 1.4; }
    .banner h2 { color: var(--color-brand); }
    .card .desc { margin: 0; font-size: var(--font-size-md); color: var(--color-text); }
    .banner p { margin: 0; }`, `  <main class="home">
    <article class="card">
      <h2>本週推薦：潮間帶觀察手記</h2>
      <p class="desc">跟著島上的自然觀察員，在退潮的兩個小時裡認識礁岩上的生物。</p>
    </article>
    <aside class="banner" aria-label="活動">
      <h2>週末書展</h2>
      <p>週六、週日兩天，全館自然類新書九折，現場還有作者簽書會。</p>
    </aside>
  </main>`);
const SAME_PADDING = '活動橫幅和書卡的內距相同：同一種內容卡片，同一個間距決策（潮汐的元件規範）';
const SAME_SIZE = '橫幅的說明和書卡的介紹字級相同：兩者都是內文';
const SAME_COLOR = '橫幅的說明和書卡的介紹是同一個文字色';
const BANNER_AA = '橫幅說明的文字在白色表面上達到 AA（WCAG 1.4.3，一般文字 4.5:1）';
const refControls: WebControl[] = [
  { id: 'banner-padding', label: '橫幅的內距（padding）', target: { selector: '.banner', property: 'padding' }, input: 'token',
    values: ['--space-2', '--space-4', '--space-6'], names: ['8px', '16px', '24px'] },
  { id: 'banner-color', label: '橫幅說明的文字色（color）', target: { selector: '.banner p', property: 'color' }, input: 'token',
    values: ['--color-text', '--color-brand', '--color-border'], names: ['文字色 #1d2b42', '品牌色 #1e5bb8', '邊框色 #7d8796'] },
  { id: 'banner-size', label: '橫幅說明的字級（font-size）', target: { selector: '.banner p', property: 'font-size' }, input: 'token',
    values: ['--font-size-sm', '--font-size-md', '--font-size-lg'], names: ['14px', '16px', '20px'] },
];
const exRefs = designExercise({
  id: 'dsy02-x-refs', title: '週末書展：把寫死的值換成 token',
  statement: '首頁要加一個「週末書展」活動橫幅。外包的設計稿把它的值寫死了：`padding: 22px`、說明文字 `color: #8a94a3`、`font-size: 13px`（個案分析練習的第二題會逐行檢查這段 CSS）。工程師改用潮汐的 token 時，先挑了數值最接近的：22px 換成 `--space-6`（24px），灰字換成顏色最接近的 `--color-border`，13px 換成 `--font-size-sm`（14px）。用三個控制項重新替橫幅選 token：橫幅和上面的書卡都是內容卡片，要用同一個內距；橫幅的說明和書卡的介紹都是內文，字級與顏色要一樣，而且讀得清楚。每個控制項只列出潮汐的 token，選了之後產生的 CSS 是 `var(--名稱)`。不需要寫 CSS。',
  hints: [
    '書卡的內距是 --space-4。兩個容器的內距一樣，上下排在一起時，裡面的文字左緣才對得齊。',
    '--color-border 是給邊框用的：#7d8796 和白色只有 3.63:1，當文字不到 4.5:1。',
    '書卡的介紹用的是 --font-size-md 與 --color-text。',
  ],
  explanation: '參考解答：內距 --space-4、說明的文字色 --color-text、字級 --font-size-md。數值最接近的 token 不一定是對的決策：22px 最接近 24px，但橫幅和書卡是同一種容器；#8a94a3 最接近邊框色，但它是文字。換 token 時先問「這是哪一個決策」，再找那個決策的名字。換完之後，橫幅的內距比設計稿小了一點、字大了一點：元件回到系統的決策上，改之前要和設計師說好。檢查量的是畫面：橫幅與書卡的內距相同、兩段內文的字級與顏色相同（B，潮汐的元件規範），以及說明達到 WCAG 1.4.3 的 AA（A）。這些檢查看不出 CSS 寫的是 var(--space-4) 還是 16px，因為兩者算出來一樣；這一題的控制項只能選 token，所以答案一定是引用。改 token 時元件會不會跟著變，要真的改一次 token 才看得到，下一課 DSY03 會這樣檢查。',
  fixed: { html: HOME },
  design: { mode: 'beginner', controls: refControls, initial: { 'banner-padding': '--space-6', 'banner-color': '--color-border', 'banner-size': '--font-size-sm' } },
  solution: { 'banner-padding': '--space-4', 'banner-color': '--color-text', 'banner-size': '--font-size-md' },
  steps: [
    { check: 'same', category: 'B', selector: '.card, .banner', properties: ['padding-top', 'padding-right', 'padding-bottom', 'padding-left'], label: SAME_PADDING },
    { check: 'same', category: 'B', selector: '.card .desc, .banner p', properties: ['font-size'], label: SAME_SIZE },
    { check: 'same', category: 'B', selector: '.card .desc, .banner p', properties: ['color'], label: SAME_COLOR },
    { check: 'contrast', category: 'A', selector: '.banner p', label: BANNER_AA },
  ],
  mistakes: [
    { state: { 'banner-color': '--color-text', 'banner-size': '--font-size-md' }, fails: SAME_PADDING,
      why: '內距還是 --space-6（24px）：橫幅比書卡多了 8px 的內距，上下排在一起時，兩塊的文字左緣對不齊，看起來像兩套系統。' },
    { state: { 'banner-padding': '--space-4', 'banner-size': '--font-size-md' }, fails: BANNER_AA,
      why: '說明文字用 --color-border：#7d8796 和白色只有 3.63:1，一般文字要 4.5:1。邊框色的值是為邊框訂的，夠當邊框，不夠當文字。' },
    { state: { 'banner-padding': '--space-4', 'banner-color': '--color-brand', 'banner-size': '--font-size-md' }, fails: SAME_COLOR,
      why: '說明文字用 --color-brand：對比夠了（6.47:1），但一整段藍字看起來像連結，也和書卡的介紹不一樣。品牌色留給要被按下的地方。' },
    { state: { 'banner-padding': '--space-4', 'banner-color': '--color-text' }, fails: SAME_SIZE,
      why: '字級還是 --font-size-sm（14px）：橫幅的說明比書卡的介紹小一號，同樣是內文卻有兩種大小。' },
  ],
});

// ---- case analysis --------------------------------------------------------------------------------------------------
const names: CaseScenario = {
  id: 'dsy02-names', title: '潮汐的命名會議：十個提案',
  description: '島嶼書店與島嶼咖啡的設計師、工程師第一次一起整理潮汐的 token，每個人帶來幾個名字。每張卡寫出提案的名字、它存的值與用在哪裡。名字與數值都是示意的。',
  cards: [
    { id: 'n-brand', text: '`--color-brand`：#1e5bb8，島嶼書店的品牌藍，用在主要按鈕、連結與目前分頁的底線。' },
    { id: 'n-text', text: '`--color-text`：#1d2b42，標題與內文的文字色。' },
    { id: 'n-space', text: '`--space-4`：16px，間距尺度的第 4 格（4 × 4px），用在書卡與對話框的內距。' },
    { id: 'n-size', text: '`--font-size-lg`：20px，字級尺度裡最大的一格，用在區塊的標題。' },
    { id: 'n-hex', text: '`--blue-2f6fd6`：#2f6fd6，促銷標籤用的藍色。' },
    { id: 'n-px', text: '`--space-16px`：16px 的間距，用在書卡的內距。' },
    { id: 'n-13', text: '`--font-13px`：13px 的字級，用在頁尾的版權說明。' },
    { id: 'n-home', text: '`--homepage-header-blue`：首頁頁首的藍色底。' },
    { id: 'n-checkout', text: '`--checkout-sidebar-gap`：24px，結帳頁右側欄裡區塊之間的距離。' },
    { id: 'n-fair', text: '`--book-fair-title-size`：28px，書展活動頁的大標題字級。' },
  ],
};
const NAME_ANSWER: Record<string, string> = {
  'n-brand': 'good', 'n-text': 'good', 'n-space': 'good', 'n-size': 'good',
  'n-hex': 'value', 'n-px': 'value', 'n-13': 'value',
  'n-home': 'place', 'n-checkout': 'place', 'n-fair': 'place',
};

const snippet: CaseScenario = {
  id: 'dsy02-snippet', title: '「週末書展」橫幅的樣式：十一行宣告',
  description: '島嶼書店的首頁要加一個「週末書展」活動橫幅。設計稿是外包的設計師畫的，交來的 CSS 沒有用潮汐的 token。工程師把它拆成十一行宣告，每張卡寫出一行和它的用途。潮汐這時有的 token：--color-brand #1e5bb8、--color-text #1d2b42、--color-surface #ffffff、--color-border #7d8796；--space-1、--space-2、--space-3、--space-4、--space-6（4、8、12、16、24px）；--font-family-sans；--font-size-sm、--font-size-md、--font-size-lg（14、16、20px）。',
  cards: [
    { id: 'd-padding', text: '`.banner { padding: 22px; }`：橫幅四周的內距。' },
    { id: 'd-bg', text: '`.banner { background-color: #ffffff; }`：橫幅的底色，和頁面的表面一樣是白色。' },
    { id: 'd-line', text: '`.banner { border-color: #1e5bb8; }`：橫幅外框的顏色，和品牌藍是同一個色碼。' },
    { id: 'd-text', text: '`.banner p { color: #8a94a3; }`：說明文字的顏色，設計師想要「淡一點的字」。' },
    { id: 'd-size', text: '`.banner p { font-size: 13px; }`：說明文字的字級。' },
    { id: 'd-gap', text: '`.banner { gap: 8px; }`：標題與說明之間的距離，剛好等於 --space-2 的值。' },
    { id: 'd-font', text: '`.banner { font-family: var(--font-family-sans); }`：橫幅的字體。' },
    { id: 'd-title', text: '`.banner h2 { font-size: var(--font-size-lg); }`：橫幅標題的字級。' },
    { id: 'd-display', text: '`.banner { display: grid; }`：讓標題與說明上下排列，之間的距離由 gap 決定。' },
    { id: 'd-margin', text: '`.banner p { margin: 0; }`：拿掉段落預設的上下外距。' },
    { id: 'd-width', text: '`.banner img { width: 100%; }`：活動圖片跟著橫幅的寬度縮放。' },
  ],
};
const HARD_ANSWER: Record<string, string> = {
  'd-padding': 'hard', 'd-bg': 'hard', 'd-line': 'hard', 'd-text': 'hard', 'd-size': 'hard', 'd-gap': 'hard',
  'd-font': 'token', 'd-title': 'token',
  'd-display': 'none', 'd-margin': 'none', 'd-width': 'none',
};

// ---- the lesson -----------------------------------------------------------------------------------------------------
export const DSY02: LessonContent = {
  lessonId: 'DSY02',
  motivation: '島嶼生活集團的兩個產品，島嶼書店與島嶼咖啡，要改用同一套設計系統「潮汐」。第一步是盤點：島嶼書店的 CSS 裡，「品牌藍」寫成三種不同的色碼，書卡的內距有 15、16、18px 三種，字級從 13px 到 28px 有九種。每一個值都是某人某天做的決定，卻沒有名字，也沒有人說得出哪一個才算數。這一課把色彩、字體與間距的決策寫成有名字的 design token，用設計控制面板設定 token 的值、檢查用到它們的元件，再從一段外包的 CSS 找出寫死而應改用 token 的地方。',
  sections: [
    {
      id: 'dsy02-decisions', title: '設計決策要有名字',
      blocks: [
        { type: 'p', text: '上一課說，設計系統讓不同的人用同一套語言做介面。這套語言最小的單位是 design token：一個有名字的設計決策。「島嶼書店的品牌藍是 #1e5bb8」是一個決策；替它取名 `--color-brand` 之後，設計稿說「按鈕用 color-brand」，程式寫 `var(--color-brand)`，兩邊講的是同一件事。' },
        { type: 'p', text: '沒有 token 時，同一個決策會被抄進每一個元件。島嶼書店的 CSS 裡找得到 41 處 #1e5bb8、9 處 #1f5cb9 和 6 處 #2f6fd6：有人用滴管吸色、有人從舊稿複製，三個藍色都自稱「品牌藍」。間距也一樣，書卡的內距有 15px、16px 和 18px。這些數字是示意的，但情況很常見：值抄得越多次，就越難說清楚哪一個才是決定。' },
        { type: 'p', text: '一個 token 有三個部分：' },
        { type: 'table', head: ['名字', '值', '誰使用'], rows: [
          ['`--color-brand`', '#1e5bb8', '主要按鈕的底色、連結的字色'],
          ['`--space-4`', '16px', '書卡與對話框的內距'],
          ['`--font-size-lg`', '20px', '區塊的標題'],
        ] },
        { type: 'p', text: '在網頁上，token 最常寫成 CSS 的自訂屬性（custom property）：在 `:root` 宣告 `--color-brand: #1e5bb8;`，元件寫 `background-color: var(--color-brand);`。同一組 token 也可以輸出成 iOS、Android 或設計工具用的格式，那是 DSY10 的主題；這一課只看 CSS。下面的書卡寫了兩次，左邊把值直接寫在元件裡，右邊引用 token。' },
        { type: 'example', id: 'dsy02-decision' },
        { type: 'p', text: '兩張書卡現在一模一樣，事實清單的 same 檢查也確認了：只看畫面，分不出哪一張用了 token。差別出現在決策改變的那一天。拉動「品牌色」，只有右邊的按鈕跟著變；把「大字級」改成 24px，也只有右邊的書名變大。左邊的每一個值，都要有人記得去找、去改，而且不能改錯成另一個藍。' },
        { type: 'callout', tone: 'note', title: 'token 記錄的是決策', text: '替每個色碼取一個名字，不等於做好了 token。token 的名字記錄的是一個決定，例如「主要動作用什麼藍」「卡片的內距多大」，所以命名之前，先問它代表哪一個決定；同一個決定只該有一個 token。第四節會整理命名的規則。' },
      ],
    },
    {
      id: 'dsy02-color', title: '色彩 token：一個值，很多元件',
      blocks: [
        { type: 'p', text: '潮汐給島嶼書店的第一份色彩 token 只有四個，是一份扁平的清單：' },
        { type: 'table', head: ['色彩 token', '代表的決策', '用在哪裡'], rows: [
          ['`--color-brand`', '書店的品牌藍', '主要按鈕的底色、連結的字色'],
          ['`--color-text`', '文字的顏色', '標題、書名、內文、價格'],
          ['`--color-surface`', '畫面的底色（表面）', '頁面、書卡，以及按鈕上的白字'],
          ['`--color-border`', '邊框與分隔線', '搜尋框的邊框、清單的分隔線'],
        ] },
        { type: 'p', text: '四個名字都先說類別（color），再說用途（brand、text、surface、border），沒有一個說「藍」或「#1e5bb8」。用途比值穩定：品牌藍哪天為了對比調深一點，`--color-brand` 仍然叫 `--color-brand`，用到它的元件一個字都不用改。島嶼咖啡也有自己的 `--color-brand`，值是它的綠松色；同一個名字在兩個品牌各有各的值，是 DSY04 的主題。' },
        { type: 'p', text: '一個 token 被很多元件使用，所以它的值要在每一個用到它的地方都成立。`--color-brand` 既是按鈕的底色（上面放白字），也是白底上連結的字色；`--color-border` 既畫搜尋框的邊框，也畫清單的分隔線，其中搜尋框的邊框是辨認輸入框需要的圖形，要和表面至少 3:1（WCAG 1.4.11）。設計練習的第一題就是設定這三個顏色，檢查用 every 量每一個用到它的元件。' },
        { type: 'p', text: '色階（100 到 900）、語意色與對比怎麼算，UI09 與 UI10 已經教過，這一課不重教，只把它們當成 token 的值。這一課的清單也是扁平的：每個 token 直接存一個色碼。完整的系統會把 token 分成基礎、語意與元件三層，讓 `--color-brand` 指向色階裡的某一格，那是下一課 DSY03 的主題。' },
      ],
    },
    {
      id: 'dsy02-space-type', title: '間距 token 與字體 token',
      blocks: [
        { type: 'p', text: '間距 token 通常不是一個一個決定，而是一把尺。潮汐以 4px 為單位，取 4、8、12、16、24 五格，名字是 `--space-1`、`--space-2`、`--space-3`、`--space-4`、`--space-6`：數字乘以 4 就是像素。少了 `--space-5`（20px）是刻意的：格子越少，越少「16 還是 20」的猶豫，相鄰的元件也越容易對齊。間距為什麼取 4 的倍數、怎麼依關係遠近選擇，UI04 已經教過；這裡的 4px 尺度是潮汐的規範，別的設計系統可能以 8px 為單位，或取不同的格數。' },
        { type: 'p', text: '用尺上的位置命名（`--space-4`），而不是用像素命名（`--space-16px`），有兩個好處：設計師與工程師說「這裡用 space-4」就夠了，不必量；尺度要整體微調時，名字也不必跟著改。代價是要記得換算，所以潮汐把規則訂得很簡單：數字乘以 4。' },
        { type: 'p', text: '字體 token 分兩種。字族（font family）只有一個，`--font-family-sans`，值是一串中文字體，最後以通用字族 sans-serif 收尾：使用者的電腦上一個指定的字體都沒有時，瀏覽器仍然會用無襯線字（UI07）。字級（font size）是另一把小尺：`--font-size-sm` 14px、`--font-size-md` 16px、`--font-size-lg` 20px，名字依大小排列，不寫用途；哪一種文字用哪一格，由元件決定（UI06 的字級尺度）。' },
        { type: 'example', id: 'dsy02-board' },
        { type: 'p', text: '這份清單把三種 token 畫在一起：色票、實際大小的間距條，以及三個字級。設計練習的第二題給你一頁用到這些 token 的書單，`--space-2`、`--space-4`、`--font-size-lg` 與 `--font-family-sans` 的值由你設定：間距要在 4px 的尺度上，而且符合名字；大字級要比內文大；字體堆疊要以 sans-serif 收尾。' },
        { type: 'callout', tone: 'note', title: '這一課只做三類', text: '完整的設計系統還有圓角、邊框粗細、陰影、行高、動畫時間等 token。這一課只處理色彩、字體與間距，所以練習頁面裡的行高與邊框粗細，暫時直接寫在頁面自己的樣式裡。' },
      ],
    },
    {
      id: 'dsy02-naming', title: 'token 的命名',
      blocks: [
        { type: 'p', text: 'token 的名字會在設計稿、程式與文件裡用上好幾年，活得比值還久。潮汐的命名規則（本課規範）有五條：' },
        { type: 'list', items: [
          '先寫類別：color、space、font-family、font-size，看到名字就知道它能用在哪一種屬性。',
          '再寫用途或尺上的位置：色彩說用途（brand、text、surface、border），間距與字級說尺上的哪一格（4、lg）。',
          '不寫值：`--blue-2f6fd6`、`--space-16px` 把值寫進名字，值一改，名字就說錯了。',
          '不寫位置：`--homepage-header-blue` 只屬於首頁的頁首，別的頁面需要同一個藍時，沒有人敢用它，於是又多一個 token。',
          '一律小寫，字與字之間用連字號（kebab-case），和 CSS 的屬性名稱一樣。',
        ] },
        { type: 'table', head: ['提案', '問題', '改成'], rows: [
          ['`--blue-2f6fd6`', '名字寫的是值', '它如果就是品牌藍，用 `--color-brand`'],
          ['`--space-16px`', '名字寫的是值', '`--space-4`'],
          ['`--homepage-header-blue`', '名字寫的是位置', '`--color-brand`'],
          ['`--c1`', '看不出類別，也看不出用途', '先問它是哪一個決策，再依用途命名'],
        ] },
        { type: 'p', text: '好名字不只一種。有的系統寫 `--color-primary` 而不是 `--color-brand`，寫 `--size-spacing-4` 而不是 `--space-4`；重要的是同一個系統裡只用一種寫法，而且寫進文件。個案分析練習的第一題，用下面這份會議紀錄練習分類：每個提案是好名字、寫了值，還是寫了位置。' },
        { type: 'example', id: 'dsy02-names' },
      ],
    },
    {
      id: 'dsy02-hardcoded', title: '找出寫死的值',
      blocks: [
        { type: 'p', text: '寫死（hard-coded）是指一個設計決策的值直接寫在元件的樣式裡，例如 `.banner p { color: #8a94a3; }`。判斷一行宣告要不要改用 token，本課問兩個問題：' },
        { type: 'list', ordered: true, items: [
          '這個值是色彩、字體或間距的設計決策嗎？0、100%、`display: grid` 這類值是讓版面運作的機制，不是設計決策，不需要 token。',
          '如果是，它引用了 token 嗎？值和 token 一模一樣也不算：`.banner { border-color: #1e5bb8; }` 的色碼等於 `--color-brand`，卻是抄來的值，品牌藍改版時它不會跟著變。',
        ] },
        { type: 'example', id: 'dsy02-snippet' },
        { type: 'p', text: '找到寫死的值之後，要換成哪一個 token？不要找數值最接近的，要問它是哪一個決策。橫幅的 `padding: 22px` 最接近 `--space-6`（24px），但橫幅和書卡一樣是內容卡片，書卡用 `--space-4`，橫幅也該用 `--space-4`，兩者才對得齊、看起來是同一套東西；說明文字的 #8a94a3 顏色最接近 `--color-border`，但邊框色不是給文字用的，內文用 `--color-text`。如果真的需要一個清單裡沒有的值，就把它帶回設計系統討論要不要加一格，不在元件裡寫一個新的數字。' },
        { type: 'p', text: '設計練習的第三題就是這個橫幅：三個控制項各列出一份 token，你替橫幅的內距、說明的文字色與字級各選一個。這種控制項寫出的 CSS 是 `var(--名稱)`，例如 `padding: var(--space-4);`，面板裡沒有可以填數值的地方。個案分析練習的第二題，則是把上面這十一行宣告逐行分類。' },
        { type: 'callout', tone: 'tip', title: '換成 token，畫面可能會變', text: '把寫死的值換成 token，畫面通常會小小地改變：22px 變成 16px，13px 變成 16px。這是元件回到系統的決策上，不是錯誤；但改之前要讓設計師知道，一起確認新的樣子，或一起決定系統要不要多一格。' },
      ],
    },
    {
      id: 'dsy02-limits', title: '檢查量得到的，和量不到的',
      blocks: [
        { type: 'p', text: '這一課的設計練習檢查的是畫面：文字與底色的對比、間距是否在 4px 的尺度上、字級的大小順序、兩個元件是否看起來一樣。每一項檢查前面都標出性質：A 標準是可以量測的 WCAG 要求，例如文字 4.5:1（1.4.3）、輸入框邊框 3:1（1.4.11）；B 本課規範是潮汐這個虛構系統的規則，例如 4px 的尺度、`--space-N` 是 N × 4px、品牌藍的色相範圍；沒有分類標籤的檢查（例如字體堆疊以 sans-serif 收尾）是頁面的事實。' },
        { type: 'p', text: '檢查讀的是瀏覽器算出來的值，不讀 CSS 的寫法，所以它分不出 `var(--color-brand)` 和寫死的 #1e5bb8：兩者算出來一樣。第三題的控制項只能選 token，答案一定是引用；但「改 token 時元件跟著變」這件事，要在頁面上真的改一次 token 才看得到。下一課 DSY03 的練習會用頁面上的按鈕改一個 token，再檢查元件有沒有跟著變。' },
        { type: 'p', text: '對比檢查只量練習頁面上指定的元件：通過代表那幾組顏色達到門檻，不代表整個頁面符合 WCAG；鍵盤操作、無障礙名稱與焦點這一課都沒有檢查。' },
        { type: 'callout', tone: 'tip', title: '先整理決策，再取名字', text: '接手一個沒有 token 的網站時，先把 CSS 裡所有的色碼、字級與間距列出來，數一數各有幾種。十幾種藍色多半只代表兩三個決策：先決定有哪些決策，替它們取名字、訂好值，最後一個一個把寫死的值換掉。' },
      ],
    },
  ],
  examples: [],
  exercises: [],
  quiz: [
    {
      id: 'dsy02-q-token', prompt: '下面哪一個最接近 design token 的意思？',
      options: [
        '一種把 CSS 壓縮得更小、讓網頁載入更快的檔案格式',
        '使用者登入之後，網站用來證明身分的存取權杖',
        '一個有名字的設計決策：名字加上值，元件引用名字',
        '設計稿裡一個可以重複使用、已經畫好的按鈕元件',
      ],
      answer: 2,
      explanation: 'design token 是有名字的設計決策，例如 --color-brand: #1e5bb8。元件引用名字（var(--color-brand)），決策改變時只改一個地方。登入用的存取權杖英文也叫 token，但兩者無關；可以重複使用的按鈕是元件，元件會用到 token，但它本身不是 token。',
    },
    {
      id: 'dsy02-q-name', prompt: '島嶼書店的品牌藍用在主要按鈕、連結與目前分頁的底線。依潮汐的命名規則，這個 token 最適合叫什麼？',
      options: [
        '--color-brand',
        '--blue-1e5bb8',
        '--homepage-button-blue',
        '--c1',
      ],
      answer: 0,
      explanation: '--color-brand 先說類別（color），再說用途（brand），色碼改了名字也不會錯。--blue-1e5bb8 把值寫進名字，品牌藍一調整就說錯；--homepage-button-blue 綁在首頁的按鈕，別的頁面不敢用；--c1 看不出類別，也看不出用途。',
    },
    {
      id: 'dsy02-q-hard', prompt: '潮汐有 --color-brand: #1e5bb8 與 --space-4: 16px。下面哪一行宣告是寫死的設計值，應該改用 token？',
      options: [
        '.tabs { display: flex; }',
        '.card { padding: var(--space-4); }',
        '.cover img { width: 100%; }',
        '.tag { color: #1e5bb8; }',
      ],
      answer: 3,
      explanation: '#1e5bb8 和 --color-brand 的值一樣，但它是抄來的色碼，不是引用；品牌藍改版時這一行不會跟著變，所以要改成 var(--color-brand)。display: flex 與 width: 100% 是版面的機制，不是色彩、字體或間距的決策；padding: var(--space-4) 已經用了 token。',
    },
    {
      id: 'dsy02-q-space', prompt: '潮汐的間距 token 以 4px 為單位，名字是 --space-1、--space-2、--space-3、--space-4、--space-6。--space-3 是多少？',
      options: [
        '3px',
        '12px',
        '30px',
        '要看用在哪個元件，每個元件可以不同',
      ],
      answer: 1,
      explanation: '潮汐的命名規則是 --space-N 等於 N × 4px，所以 --space-3 是 12px，--space-6 是 24px。token 的值不隨元件改變：同一個名字在每個地方都是同一個值，這正是它能讓畫面一致的原因。',
    },
    {
      id: 'dsy02-q-nearest', prompt: '外包的設計稿裡，活動橫幅的內距寫死成 22px。島嶼書店的書卡用 --space-4（16px），橫幅和書卡都是內容卡片。下面哪一個做法最好？',
      options: [
        '改成 --space-6，因為 24px 和 22px 最接近',
        '新增一個 --space-22px，只給這個橫幅使用',
        '改成 --space-4，和書卡用同一個決策；真的需要 22px，就帶回設計系統討論',
        '保留 22px，因為那是設計師畫的',
      ],
      answer: 2,
      explanation: '換 token 時要問這個值是哪一個決策，而不是哪個數字最接近。橫幅和書卡是同一種容器，用同一個間距 token 才對得齊、看起來是同一套東西。--space-22px 把值寫進名字，也讓尺度為了一個元件多一格；保留 22px 就是繼續寫死。',
    },
    {
      id: 'dsy02-q-check', prompt: '設計練習的檢查說：按鈕的 background-color 是 #1e5bb8，而 --color-brand 的值也是 #1e5bb8。這項檢查能告訴你什麼？',
      options: [
        '按鈕的樣式一定寫了 var(--color-brand)，所以品牌色改版時它一定會跟著變',
        '按鈕畫出來的顏色是 #1e5bb8；寫的是 var() 還是色碼，這項檢查分不出來',
        '整個頁面都符合 WCAG',
        '按鈕的白字在每一種主題下都達到 AA',
      ],
      answer: 1,
      explanation: 'style 檢查讀的是瀏覽器算出來的值。var(--color-brand) 和寫死的 #1e5bb8 算出來一樣，所以它分不出兩者，也不能保證改版時按鈕會跟著變；要證明這件事，得真的改一次 token 再看按鈕（DSY03 的做法）。一項顏色檢查更不代表整個頁面符合 WCAG，也不涉及其他主題。',
    },
    {
      id: 'dsy02-q-stack', prompt: '有人把 --font-family-sans 設成 "PingFang TC", "Noto Sans TC", "Microsoft JhengHei"。這個值少了什麼？',
      options: [
        '什麼都不少：這三個字體已經涵蓋 macOS、Windows 與 Android 的電腦和手機',
        '少了英文字體：中文介面的字體堆疊一定要把英文字體排在最前面',
        '少了字級：字體 token 要把字族與字級寫在同一個值裡',
        '少了最後的通用字族 sans-serif：三個字體都沒有時，仍會用無襯線字',
      ],
      answer: 3,
      explanation: '字體堆疊依序找使用者電腦上有的字體，全部沒有時就用瀏覽器的預設字體，有些環境的預設是襯線字（明體）。以通用字族 sans-serif 收尾，至少保證是無襯線字，名字 --font-family-sans 也才不會說錯（UI07）。英文字體排不排在前面是設計的選擇；字級是另一組 token。',
    },
  ],
  webCode: {
    modes: ['beginner'],
    examples: [decision, board],
    exercises: [exColors, exScale, exRefs],
  },
  cases: {
    scenarios: [names, snippet],
    exercises: [
      {
        id: 'dsy02-x-names', kind: 'classify', scenario: 'dsy02-names', title: '潮汐的命名會議：好名字、寫了值、寫了位置',
        statement: '依本課的命名規則，把會議上的十個提案歸到三類之一：好名字（先說類別，再說用途或尺上的哪一格）、名字寫的是值、名字寫的是位置。只看名字本身，不判斷它的值好不好。',
        items: Object.keys(NAME_ANSWER),
        categories: [
          { id: 'good', label: '好名字：說出類別，再說用途或尺上的哪一格' },
          { id: 'value', label: '名字寫的是值：值一改，名字就說錯' },
          { id: 'place', label: '名字寫的是位置：別的地方不敢用' },
        ],
        answer: NAME_ANSWER,
        hints: [
          '先找名字裡有沒有色碼或像素：有的話，值一改名字就說錯。',
          '再找有沒有頁面或區塊的名字（homepage、checkout、book-fair）：有的話，這個 token 只屬於那個地方。',
          '尺上的第幾格（--space-4）和像素（--space-16px）不一樣：前者說的是位置，不是值。',
        ],
        explanation: '好名字：--color-brand、--color-text 說類別與用途；--space-4、--font-size-lg 說類別與尺上的哪一格。寫了值：--blue-2f6fd6、--space-16px、--font-13px，品牌藍調深或尺度調整時，名字就和值對不上，最後會出現 --blue-2f6fd6: #1e5bb8 這種名字說謊的 token。寫了位置：--homepage-header-blue、--checkout-sidebar-gap、--book-fair-title-size 只屬於一個頁面或區塊，別的地方需要同一個決策時沒有人敢用，於是又多一個 token。修正的方向是先問它是哪一個決策：首頁頁首的藍如果就是品牌藍，就用 --color-brand；結帳頁的 24px 如果是尺上的一格，就用 --space-6；書展的 28px 如果是新的層級，就帶回潮汐討論要不要在字級尺度上加一格。這些規則是潮汐的選擇，別的系統可能寫 --color-primary 或 --size-spacing-4，重要的是同一個系統裡一致。',
        mistakes: [
          { answer: { ...NAME_ANSWER, 'n-home': 'good' }, rule: 'classify.category', why: '「首頁頁首」聽起來像用途，但它說的是位置：結帳頁的頁首也要同一個藍時，沒有人敢用一個叫 homepage 的 token，於是又多一個 --checkout-header-blue。用途要說角色（品牌、文字、邊框），不說頁面。' },
          { answer: { ...NAME_ANSWER, 'n-hex': 'good' }, rule: 'classify.category', why: '名字裡有 blue，看起來有類別，但後半是色碼本身。品牌藍為了對比調深成 #1e5bb8 時，--blue-2f6fd6 不是要改名，就是名字和值對不上。' },
          { answer: { ...NAME_ANSWER, 'n-space': 'value' }, rule: 'classify.category', why: '4 是尺上的第 4 格，不是 4px：--space-4 是 16px。它說的是位置，設計師說「這裡用 space-4」，工程師就知道是哪一格；尺度微調時，名字也不用改。' },
        ],
      },
      {
        id: 'dsy02-x-hardcoded', kind: 'classify', scenario: 'dsy02-snippet', title: '週末書展的 CSS：哪幾行寫死了',
        statement: '依本課的判斷，把橫幅的十一行宣告歸到三類之一：寫死的設計值（色彩、字體或間距的值直接寫在元件裡，應改用 token）、已經用 token、不是設計決策（不需要 token）。值剛好等於某個 token 的，也要看它是不是引用了 token 的名字。',
        items: Object.keys(HARD_ANSWER),
        categories: [
          { id: 'hard', label: '寫死的設計值：應改用 token' },
          { id: 'token', label: '已經用 token' },
          { id: 'none', label: '不是設計決策：不需要 token' },
        ],
        answer: HARD_ANSWER,
        hints: [
          '先問：這個值是色彩、字體或間距的決策嗎？display、0、100% 是讓版面運作的機制，不是。',
          '再問：它寫的是 var(--…) 還是一個數值？和 token 一樣的數值，仍然是抄來的。',
          '白色的底也是一個決策：它是表面色。',
        ],
        explanation: '寫死的六行：padding: 22px、background-color: #ffffff、border-color: #1e5bb8、color: #8a94a3、font-size: 13px、gap: 8px。其中三行的值剛好等於 token（#ffffff 是 --color-surface、#1e5bb8 是 --color-brand、8px 是 --space-2），畫面上看不出問題，但它們抄的是值，不是名字：決策改變時，它們不會跟著變。另外三行的值不在潮汐的清單上（22px、#8a94a3、13px），要先決定它們是哪一個決策，設計練習的第三題就是這一步。已經用 token 的兩行：橫幅的 font-family 與標題的 font-size。不需要 token 的三行：display: grid、margin: 0、width: 100%，它們是版面的機制，不是色彩、字體或間距的決策。這條界線是本課的判斷：有的團隊也把版面寬度做成 token，但 0 與 100% 這類值通常不會。',
        mistakes: [
          { answer: { ...HARD_ANSWER, 'd-line': 'token' }, rule: 'classify.category', why: '#1e5bb8 和 --color-brand 一模一樣，看起來就像用了 token；但這一行寫的是色碼，不是名字。品牌藍改版時，這個外框會留在舊的藍。' },
          { answer: { ...HARD_ANSWER, 'd-margin': 'hard' }, rule: 'classify.category', why: 'margin: 0 是拿掉段落預設的外距，不是在間距尺度上選一格；本課把 0、100% 與 display 這類版面的機制留在元件裡。' },
          { answer: { ...HARD_ANSWER, 'd-bg': 'none' }, rule: 'classify.category', why: '白色看起來像「沒有設定」，但橫幅的底色是表面色的決策：哪天表面改成米白，或加了深色主題，這一塊會留在 #ffffff。' },
        ],
      },
    ],
  },
};
