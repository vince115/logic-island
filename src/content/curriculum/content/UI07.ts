import { designExample, designExercise } from '@/lib/webcode/controls';
import type { WebControl, WebExample } from '@/lib/webcode/lesson';
import type { LessonContent } from '../schema';

/*
 * UI07 中文與多語排版 (UI-2). An intermediate lesson of the UI design island, answered with the design control panel only
 * (W18 in the beginner and intermediate modes; W18b keyword controls for font-family and the line-breaking properties):
 * the learner picks values from labelled menus and never writes CSS; in the intermediate mode the generated CSS names each
 * control in a comment and reading it is part of the task. The running example is 島嶼書店 seen as a design problem: a
 * book card, a book page with an English title, a course notice, a fair notice, a checkout summary and a review column.
 *
 * What is checked, and how it holds whatever the fonts are:
 * - Font stacks (B, this lesson's rule after the CSS specification's advice) by `style` with `match: 'includes'` on the
 *   computed font-family. Every menu option that contains the generic family ends with it, so "contains" is "ends with"
 *   here; ', serif' is used for the serif ending because 'serif' is also a substring of 'sans-serif'.
 * - `lang` (WCAG 3.1.1, A) is an HTML attribute and has no control: two plain example pages show it with `attr`, and a
 *   `:lang(en)` rule of the page that only applies when the language is marked (`style` font-style).
 * - A price kept on one line (B) by `box` height: each summary row is a flex row whose long book title makes the free
 *   space negative, so the amount shrinks below its max-content and must wrap at its space unless it is nowrap (any font).
 * - Content kept inside its column (A, a measurable requirement; one cause of a WCAG 1.4.10 failure, never the criterion
 *   itself) by `box` right edges: the URL's last part (?ref= and 48 letters and digits) has no break opportunity.
 * - word-break and line-break by construction (no check measures their effect directly): the English title "Lighthouse
 *   Chronicles" sits in a 14ch column, so the first word and the next letter fit on line 1 but the whole title does not:
 *   break-all (and line-break: anywhere) splits "Chronicles", normal keeps each word whole (each word in its own span,
 *   checked by height). A long Chinese clause after "我們建議，" starts on the first line unless keep-all makes it one
 *   unbreakable unit that moves to the next line (its top, from its paragraph). line-break: anywhere is also checked by
 *   its computed value (`style`, any value but anywhere). These held in Chromium with the page in sans-serif, serif and
 *   monospace, with the letters spaced wider and narrower, and in a narrow serif (the writer's probe; ch follows the font).
 * - Mixed CJK/Latin spacing and baselines, punctuation compression and kinsoku are taught in the text and examples only
 *   (they depend on the font).
 */

/** Font names are examples of what different systems ship, not recommendations (the text says so). */
const SANS = '"PingFang TC", "Microsoft JhengHei", "Noto Sans TC"';
const SERIF = '"Songti TC", "PMingLiU", "Noto Serif TC"';
/** A URL whose last part has no break opportunity: far wider than any column of the lesson in any font. */
const TOKEN = 'k7Q2mX9pL4vR8tB3nC6wZ1yH5gF0dS2aE7uJ4iO9qW3xV8bN';

/** A page of 島嶼書店 with a design panel: its own styles first, then the panel's style.css (the validator asks for this order). */
const page = (title: string, css: string, body: string) => `<!DOCTYPE html>
<html lang="zh-Hant">
<head>
  <title>${title}｜島嶼書店</title>
  <style>
    body { margin: 0; font-family: sans-serif; color: #1d2b42; background: #f4f6f9; }
${css}
  </style>
  <link rel="stylesheet" href="style.css">
</head>
<body>
${body}
</body>
</html>`;

const keyword = (id: string, label: string, selector: string, property: string, values: string[], names: string[]): WebControl =>
  ({ id, label, target: { selector, property }, input: 'keyword', values, names });

// ---- examples -------------------------------------------------------------------------------------------------------
const CARD_TEXT = '一座只有兩百人的小島，一位守了三十年燈塔的老人，和一個暑假來島上打工的高中生。兩個人每天傍晚爬上燈塔，一起擦亮那面巨大的透鏡。';
const STACK = page('燈塔守護人的日記', `    .card { width: 320px; margin: 16px; padding: 16px; background: #ffffff; border: 1px solid #c8d0dc; }
    .title { margin: 0 0 8px; font-family: ${SERIF}, serif; font-size: 24px; line-height: 32px; }
    .body { margin: 0; font-size: 16px; line-height: 28px; }`, `  <article class="card">
    <h2 class="title">燈塔守護人的日記</h2>
    <p class="body">${CARD_TEXT}</p>
  </article>`);
const stackControl = keyword('body-font', '內文的字體堆疊', '.body', 'font-family',
  [`${SANS}, sans-serif`, `${SERIF}, serif`, 'sans-serif'],
  ['黑體，最後是 sans-serif', '明體，最後是 serif', '只寫通用字族 sans-serif']);
const stack = designExample({
  id: 'ui07-stack', title: '黑體、明體與字體堆疊',
  description: '島嶼書店的書籍介紹卡。書名用明體的堆疊，寫在頁面裡；內文的堆疊由控制項選擇。切換三種堆疊，比較黑體、明體與「只寫通用字族」的差別。你看到的字形取決於你的裝置上有哪些字體。不需要寫 CSS。',
  files: { html: STACK },
  design: { mode: 'beginner', controls: [stackControl], initial: { 'body-font': `${SANS}, sans-serif` } },
  observe: [
    { check: 'style', selector: '.body', property: 'font-family', value: 'sans-serif', match: 'includes', label: '一開始內文的堆疊以通用字族 sans-serif 收尾' },
    { check: 'style', selector: '.body', property: 'font-family', value: 'pingfang tc', match: 'includes', label: '一開始內文先列出三個常見的中文黑體' },
    { check: 'style', selector: '.title', property: 'font-family', value: ', serif', match: 'includes', label: '書名用明體的堆疊，以通用字族 serif 收尾' },
  ],
});

/** The same book page with and without its language marked; the page's own :lang(en) rule italicises English titles. */
const bookPage = (marked: boolean) => `<!DOCTYPE html>
<html${marked ? ' lang="zh-Hant"' : ''}>
<head>
  <title>燈塔守護人的日記｜島嶼書店</title>
  <style>
    body { margin: 0; padding: 16px; font-family: sans-serif; color: #1d2b42; background: #ffffff; }
    .title { margin: 0 0 4px; font-size: 22px; line-height: 30px; }
    .original { margin: 0 0 12px; font-size: 16px; line-height: 24px; color: #4a5568; }
    .quote { margin: 0; font-size: 16px; line-height: 26px; }
    :lang(en) { font-style: italic; }
  </style>
</head>
<body>
  <h1 class="title">燈塔守護人的日記</h1>
  <p class="original">原文書名：<span class="en"${marked ? ' lang="en"' : ''}>Lighthouse Chronicles</span></p>
  <p class="quote">店長推薦：<q>每一頁都有海風的味道。</q></p>
</body>
</html>`;
const langNone: WebExample = {
  id: 'ui07-lang-none', title: '沒有標示語言的書籍頁',
  description: '島嶼書店的書籍頁，原文書名是英文。頁面的樣式裡有一條規則 `:lang(en) { font-style: italic; }`：英文的部分用斜體。這一版的 HTML 沒有寫 `lang`。',
  files: { html: bookPage(false) },
  observe: [
    { check: 'attr', selector: 'html', name: 'lang', match: 'absent', label: '`<html>` 沒有 `lang`：瀏覽器與螢幕閱讀器無從得知這一頁是什麼語言' },
    { check: 'attr', selector: '.en', name: 'lang', match: 'absent', label: '英文書名也沒有標示語言' },
    { check: 'style', selector: '.en', property: 'font-style', value: 'normal', label: '`:lang(en)` 對不上任何元素：英文書名沒有變成斜體' },
  ],
};
const langSet: WebExample = {
  id: 'ui07-lang-set', title: '標示了語言的書籍頁',
  description: '同一個書籍頁，CSS 一個字都沒有改，只在 HTML 加上兩個 `lang`：`<html lang="zh-Hant">` 與英文書名的 `<span lang="en">`。和上一版比較書名與推薦語的引號。',
  files: { html: bookPage(true) },
  observe: [
    { check: 'attr', selector: 'html', name: 'lang', value: 'zh-Hant', label: '`<html lang="zh-Hant">`：整頁預設是繁體中文' },
    { check: 'attr', selector: '.en', name: 'lang', value: 'en', label: '英文書名標示為英文（`lang="en"`）' },
    { check: 'style', selector: '.en', property: 'font-style', value: 'italic', label: '同一條 `:lang(en)` 規則現在有作用：英文書名變成斜體' },
  ],
};

const MIXED = page('Python 入門課', `    .card { width: 360px; margin: 16px; padding: 16px; background: #ffffff; border: 1px solid #c8d0dc; }
    .label { margin: 0 0 4px; font-size: 14px; line-height: 20px; color: #4a5568; }
    .mixed { margin: 0 0 16px; font-size: 18px; line-height: 30px; }
    .auto { text-autospace: var(--autospace); }`, `  <article class="card">
    <p class="label">手動打了空格</p>
    <p class="mixed spaced">島嶼書店本週推出 Python 入門課，共 12 堂，每堂 45 分鐘，學費 NT$ 1,200。</p>
    <p class="label">沒有打空格（由自動間距決定）</p>
    <p class="mixed auto">島嶼書店本週推出Python入門課，共12堂，每堂45分鐘，學費NT$ 1,200。</p>
  </article>`);
const autospace: WebControl = { id: 'autospace', label: '自動間距（text-autospace）', target: { variable: '--autospace' }, input: 'keyword',
  values: ['no-autospace', 'normal'], names: ['不自動加間距', '在中文與英文、數字之間自動加一點間距'] };
const mixedFont = keyword('mixed-font', '混排段落的字體堆疊', '.mixed', 'font-family',
  [`${SANS}, sans-serif`, `Arial, ${SANS}, sans-serif`],
  ['中文字體在前：英數也用中文字體的字形', '英文字體在前：英數用英文字體的字形']);
const mixed = designExample({
  id: 'ui07-mixed', title: '中英混排的兩種間距',
  description: '島嶼書店的課程公告，上下兩段文字相同：上面一段由撰稿人在中文與英文、數字之間手動打了空格，下面一段沒有打。兩個控制項分別是下面一段的自動間距，以及兩段共用的字體堆疊（中文字體在前，或英文字體在前）。不需要寫 CSS。',
  files: { html: MIXED },
  design: { mode: 'beginner', controls: [autospace, mixedFont], initial: { autospace: 'no-autospace', 'mixed-font': `${SANS}, sans-serif` } },
  observe: [
    { check: 'text', selector: '.spaced', text: 'Python 入門', match: 'includes', label: '上面一段在中文與英文、數字之間手動打了空格' },
    // Not the computed text-autospace: browsers without the property report nothing, and the fact would fail there.
    { check: 'text', selector: '.auto', text: 'Python入門', match: 'includes', label: '下面一段沒有手動空格：中文與英文、數字之間的空隙只能交給自動間距' },
    { check: 'style', selector: '.mixed', property: 'font-family', value: `${SANS}, sans-serif`, label: '一開始中文字體排在堆疊的最前面' },
  ],
});

const FAIR = page('冬季書展', `    .notice { width: 280px; margin: 16px; background: #ffffff; }
    .notice > * { margin: 0 0 12px; font-size: 16px; line-height: 24px; }
    .notice > .title { font-size: 20px; line-height: 28px; }
    .label { color: #4a5568; font-size: 14px; }
    .en { width: 8em; }`, `  <article class="notice">
    <h2 class="title">島嶼書店冬季書展</h2>
    <p class="lead">我們建議，<span class="clause">第一次來書展的讀者先到二樓的舊倉庫看手繪地圖展再回到一樓挑選新書</span>。</p>
    <p class="label">書展的英文名稱</p>
    <p class="en"><span class="word">Island</span> <span class="word">Winter</span> <span class="word">Bookfair</span></p>
    <p class="label">地址</p>
    <p class="address">島嶼市港口路 1 號
    舊倉庫二樓
    島嶼書店</p>
    <p class="link">報名連結：<a class="url" href="#">https://example.com/fair?ref=${TOKEN}</a></p>
  </article>`);
const fairControls: WebControl[] = [
  keyword('address-space', '地址的 white-space', '.address', 'white-space', ['pre-line', 'normal', 'nowrap'],
    ['保留原始碼裡的換行', '把換行當成空白（預設）', '不換行']),
  keyword('notice-wrap', '公告的 overflow-wrap', '.notice', 'overflow-wrap', ['normal', 'break-word', 'anywhere'],
    ['只在允許斷行的地方換行（預設）', '放不下時，才在字串中間斷開', '放不下時才斷開，也縮小最小寬度']),
  keyword('notice-word', '公告的 word-break', '.notice', 'word-break', ['normal', 'break-all', 'keep-all'],
    ['依各語言的規則（預設）', '任何字母之間都可以斷開', '中日韓文字之間也不斷開']),
  keyword('notice-line', '公告的 line-break', '.notice', 'line-break', ['auto', 'loose', 'normal', 'strict', 'anywhere'],
    ['瀏覽器預設的避頭尾', '比較寬鬆的避頭尾', '一般的避頭尾', '最嚴格的避頭尾', '任何位置都可以斷行，標點也是']),
];
const breaks = designExample({
  id: 'ui07-breaks', title: '換行的四個屬性',
  description: '島嶼書店冬季書展的公告，放在 280px 寬的欄裡。這是中階模式的範例：四個控制項分別設定地址的 `white-space`，以及整則公告的 `overflow-wrap`、`word-break`、`line-break`；產生的 CSS 每條宣告上面都有註解，寫著它來自哪個控制項。一開始除了地址以外都是預設值。一次只改一個，讀 CSS，再對照預覽。',
  files: { html: FAIR },
  design: { mode: 'intermediate', controls: fairControls, initial: { 'address-space': 'pre-line', 'notice-wrap': 'normal', 'notice-word': 'normal', 'notice-line': 'auto' } },
  observe: [
    { check: 'box', selector: '.address', measure: 'height', value: 70, op: 'min', label: '地址照原始碼分成三行（`white-space: pre-line`）' },
    { check: 'box', selector: '.url', measure: 'right', from: '.notice', value: 300, op: 'min', label: '預設的 `overflow-wrap: normal` 不會斷開網址：沒有斷行機會的長網址超出了 280px 的欄寬' },
    { check: 'box', selector: '.word', measure: 'height', value: 32, op: 'max', every: true, label: '預設的 `word-break: normal`：英文名稱的每個單字都是完整的' },
    { check: 'style', selector: '.notice', property: 'line-break', value: 'auto', label: '避頭尾是瀏覽器預設的 `line-break: auto`' },
  ],
});

// ---- exercises ------------------------------------------------------------------------------------------------------
const INTRO = page('燈塔守護人的日記', `    .card { width: 320px; margin: 16px; padding: 16px; background: #ffffff; border: 1px solid #c8d0dc; }
    .title { margin: 0 0 8px; font-size: 24px; line-height: 32px; }
    .body { margin: 0; font-size: 16px; line-height: 28px; }`, `  <article class="card">
    <h2 class="title">燈塔守護人的日記</h2>
    <p class="body">${CARD_TEXT}書裡沒有驚險的情節，只有潮汐、天氣與一次次的交班。</p>
  </article>`);
const exStack = designExercise({
  id: 'ui07-x-stack', title: '書籍介紹的字體堆疊',
  statement: '島嶼書店的書籍介紹頁，書名用明體、內文用黑體。兩個字體堆疊都只列了字體名稱，沒有通用字族：在列出的字體一個都沒有的裝置上，瀏覽器會改用它自己的預設字體。用兩個控制項替書名與內文各選一個堆疊：都要以對應的通用字族收尾（明體配 serif、黑體配 sans-serif），內文也要先列出中文黑體。這三項是本課規範（B）：CSS 規格建議字體堆疊以通用字族收尾，本課把它定為規則，它不是 WCAG 的要求。不需要寫 CSS。',
  hints: [
    '想像一台裝置上一個列出的字體都沒有：堆疊最後的那個名字，決定它用哪一類字體。',
    '明體那一類是襯線（serif），黑體那一類是無襯線（sans-serif）。黑體接到 serif，等於說「找不到黑體就換成明體」。',
    '只寫 `sans-serif` 也能顯示，但每個系統會用自己預設的黑體；這一題要先列出指定的中文字體。',
  ],
  explanation: '參考解答：書名用「明體，最後是 serif」，內文用「黑體，最後是 sans-serif」。字體堆疊是一份由前往後的候選名單：裝置上有蘋方就用蘋方，沒有就找微軟正黑體，再沒有就找 Noto Sans TC，最後的 sans-serif 保證剩下的裝置仍然用一種無襯線的黑體，而不是瀏覽器預設、可能是明體的字體。收尾的通用字族要和前面的字體同一類：黑體接 serif 的話，找不到黑體的裝置會突然把內文顯示成明體，書名與內文原本靠字體區分的主次也跟著消失。只寫 sans-serif 也是一種合理的設計（交給系統，各平台的使用者看到自己熟悉的字體），代價是不同系統之間的字形差異比較大；這一題的規範要求先列出指定的字體。這裡的字體名稱只是例子，換成產品有授權的字體，一樣要以通用字族收尾。檢查讀的是瀏覽器算出的 `font-family`，所以結果和你的電腦上有沒有這些字體無關。',
  fixed: { html: INTRO },
  design: {
    mode: 'beginner',
    controls: [
      keyword('title-font', '書名的字體堆疊', '.title', 'font-family', [SERIF, `${SERIF}, serif`, `${SERIF}, sans-serif`],
        ['明體，沒有通用字族', '明體，最後是 serif', '明體，最後是 sans-serif']),
      keyword('body-font', '內文的字體堆疊', '.body', 'font-family', [SANS, `${SANS}, sans-serif`, `${SANS}, serif`, 'sans-serif'],
        ['黑體，沒有通用字族', '黑體，最後是 sans-serif', '黑體，最後是 serif', '只寫通用字族 sans-serif']),
    ],
    initial: { 'title-font': SERIF, 'body-font': SANS },
  },
  solution: { 'title-font': `${SERIF}, serif`, 'body-font': `${SANS}, sans-serif` },
  steps: [
    { check: 'style', selector: '.body', property: 'font-family', value: 'sans-serif', match: 'includes', label: '內文的字體堆疊以無襯線的通用字族 sans-serif 收尾' },
    { check: 'style', selector: '.title', property: 'font-family', value: ', serif', match: 'includes', label: '書名的字體堆疊以襯線的通用字族 serif 收尾' },
    { check: 'style', selector: '.body', property: 'font-family', value: ['pingfang tc', 'microsoft jhenghei', 'noto sans tc'], match: 'includes', label: '內文的字體堆疊先列出中文黑體' },
  ],
  mistakes: [
    { state: { 'title-font': `${SERIF}, serif`, 'body-font': `${SANS}, serif` }, why: '內文的黑體接到 serif：找不到列出的黑體時，內文會變成明體，和書名分不出主次。', fails: '內文的字體堆疊以無襯線的通用字族 sans-serif 收尾' },
    { state: { 'title-font': `${SERIF}, sans-serif`, 'body-font': `${SANS}, sans-serif` }, why: '書名的明體接到 sans-serif：找不到明體的裝置會把書名顯示成黑體，失去原本想要的書卷氣。', fails: '書名的字體堆疊以襯線的通用字族 serif 收尾' },
    { state: { 'title-font': `${SERIF}, serif`, 'body-font': 'sans-serif' }, why: '內文只寫通用字族：每個系統用自己預設的黑體，沒有優先使用指定的中文字體。', fails: '內文的字體堆疊先列出中文黑體' },
  ],
});

const SUMMARY_PAGE = page('結帳', `    .card { width: 280px; margin: 16px; padding: 16px; background: #ffffff; border: 1px solid #c8d0dc; }
    .heading { margin: 0 0 12px; font-size: 18px; line-height: 26px; }
    .summary { width: 280px; margin: 0; padding: 0; list-style: none; }
    .row { display: flex; justify-content: space-between; align-items: baseline; column-gap: 12px; margin: 0 0 8px; font-size: 16px; line-height: 24px; }
    .total { font-weight: 700; }`, `  <section class="card">
    <h2 class="heading">結帳摘要</h2>
    <ul class="summary">
      <li class="row"><span class="item">島嶼植物圖鑑典藏套書（全十冊，附手繪地圖與採集筆記本）</span><span class="amount">NT$ 12,800</span></li>
      <li class="row"><span class="item">運費</span><span class="amount">NT$ 60</span></li>
      <li class="row"><span class="item">會員點數折抵</span><span class="amount">−NT$ 120</span></li>
      <li class="row total"><span class="item">合計</span><span class="amount">NT$ 12,740</span></li>
    </ul>
  </section>`);
const AMOUNT_ONE_LINE = '每個金額都在同一行：NT$ 和數字沒有被拆開';
const ITEMS_INSIDE = '書名與項目都留在結帳摘要裡，放不下時換行';
const AMOUNTS_INSIDE = '金額都留在結帳摘要裡';
const exPrice = designExercise({
  id: 'ui07-x-price', title: '結帳摘要的金額不拆行',
  statement: '島嶼書店手機版的結帳摘要只有 280px 寬。第一本書的名稱很長，把同一行的金額擠成兩行：行尾一個「NT$」，下一行才是「12,800」。用兩個控制項，讓每個金額都留在同一行，而且所有書名與金額都留在摘要裡、不超出右邊。金額不拆行是本課規範（B，中文排版的慣例）；內容不超出容器是可以量測的要求（A）。不需要寫 CSS。',
  hints: [
    '「NT$ 12,800」中間的空格是允許換行的地方：讓這個短的單位不換行。',
    '書名很長：如果連書名也不換行，整行會比摘要還寬。',
    '`pre-line` 只保留原始碼裡的換行，空白處仍然可以換行。',
  ],
  explanation: '參考解答：金額 `nowrap`，書名維持預設的 `normal`。金額是一個意思完整的短單位，幣別與數字分在兩行時，讀的人得自己把它們拼回來，還可能把行尾的「NT$」看成上一行書名的一部分；讓金額不換行，空間不夠時改由書名多換一行，書名多一行仍然讀得懂。把書名也設成 `nowrap` 是常見的過度修正：整行比摘要寬，金額被推到摘要外面，在手機上不是被裁掉，就是讓整頁可以左右捲動。另一種做法是在內容裡用不換行空格（`&nbsp;`）把「NT$」和數字連起來，效果相同，差別在由誰負責：CSS 的做法一次套用到所有金額，內容的做法要靠每一位撰稿人記得。把金額縮小、或拿掉「NT$」也放得下，但那改變的是資訊本身，不是排版。',
  fixed: { html: SUMMARY_PAGE },
  design: {
    mode: 'beginner',
    controls: [
      keyword('amount-space', '金額的換行', '.amount', 'white-space', ['normal', 'nowrap', 'pre-line'],
        ['在空白處可以換行（預設）', '不換行', '保留原始碼的換行，空白處仍可換行']),
      keyword('item-space', '書名與項目的換行', '.item', 'white-space', ['normal', 'nowrap'], ['放不下時換行（預設）', '不換行']),
    ],
    initial: { 'amount-space': 'normal', 'item-space': 'normal' },
  },
  solution: { 'amount-space': 'nowrap' },
  steps: [
    { check: 'box', selector: '.amount', measure: 'height', value: 36, op: 'max', every: true, label: AMOUNT_ONE_LINE },
    { check: 'box', selector: '.item', measure: 'right', from: '.summary', value: 280, op: 'max', every: true, label: ITEMS_INSIDE },
    { check: 'box', selector: '.amount', measure: 'right', from: '.summary', value: 280, op: 'max', every: true, label: AMOUNTS_INSIDE },
  ],
  mistakes: [
    { state: { 'amount-space': 'nowrap', 'item-space': 'nowrap' }, why: '金額與書名都不換行：整行比摘要還寬，金額被推到摘要的右邊外面。', fails: AMOUNTS_INSIDE },
    { state: { 'amount-space': 'pre-line' }, why: '`pre-line` 只保留原始碼裡的換行，「NT$」後面的空格仍然可以換行，金額照樣被拆開。', fails: AMOUNT_ONE_LINE },
    { state: { 'item-space': 'nowrap' }, why: '只讓書名不換行：書名把整行撐寬，擠到金額只好在空格處斷成兩行。', fails: AMOUNT_ONE_LINE },
  ],
});

const REVIEW = page('本週書評', `    .card { width: 280px; margin: 16px; padding: 16px; background: #ffffff; border: 1px solid #c8d0dc; }
    .article { width: 280px; }
    .article > * { margin: 0 0 12px; font-size: 16px; line-height: 24px; }
    .article > .title { font-size: 20px; line-height: 28px; }
    .specs { display: grid; grid-template-columns: 5em 14ch; column-gap: 8px; }
    .specs dt { color: #4a5568; }
    .specs dd { margin: 0; }`, `  <div class="card">
    <article class="article">
      <h2 class="title">本週書評：燈塔守護人的日記</h2>
      <p class="lead">我們建議，<span class="clause">第一次讀這本書的人先從第三章的燈塔日記讀起再回頭看前兩章的背景</span>。</p>
      <dl class="specs">
        <dt>原文書名</dt>
        <dd lang="en"><span class="word">Lighthouse</span> <span class="word">Chronicles</span></dd>
      </dl>
      <p class="link">作者訪談：<a class="url" href="#">https://example.com/interview?ref=${TOKEN}</a></p>
    </article>
  </div>`);
const URL_INSIDE = '長網址留在文章欄裡，不超出欄寬';
const WORDS_WHOLE = '原文書名的每個英文單字都完整，沒有從中間切開';
const CLAUSE_FIRST = '中文段落照常換行：長句從第一行就開始，沒有被整句推到下一行';
const KINSOKU_KEPT = '保留避頭尾：line-break 不是 anywhere';
const exColumn = designExercise({
  id: 'ui07-x-column', title: '書評欄的換行設定',
  statement: '島嶼書店的書評欄只有 280px 寬。之前有人為了讓長網址不撐破欄，在整篇文章加上了 `word-break: break-all` 與 `line-break: anywhere`：網址是進了欄，但原文書名「Lighthouse Chronicles」的單字被從中間切開，標點也失去了避頭尾的保護。用三個控制項重新設定：網址不超出文章欄、英文單字不從中間切開、中文段落照常在字與字之間換行、不關掉避頭尾。這一題是中階模式：你仍然只操作控制項，但要讀懂下面產生的 CSS，每條宣告上面的註解寫著它來自哪個控制項。網址不超出欄是可以量測的要求（A）；其他三項是本課規範（B）。',
  hints: [
    '先讀產生的 CSS：哪一條宣告讓英文單字被切開？哪一條讓標點可以出現在行首？',
    '`word-break` 與 `line-break` 回到預設值（`normal`、`auto`），中文與英文就照各自的規則換行；長網址交給 `overflow-wrap`。',
    '`keep-all` 讓中文字與字之間也不能換行：適合字詞之間有空格的韓文，不適合中文。',
  ],
  explanation: '參考解答：`word-break: normal`、`line-break: auto`、`overflow-wrap: anywhere`。原本的兩個設定都是「全面放寬」：任何地方都可以斷開，網址當然進得了欄，代價卻由其他所有文字承擔：英文單字在行尾被切成「Chro」與「nicles」，讀的人要跨兩行拼字；避頭尾被關掉，句號與逗號可能出現在行首。`overflow-wrap` 是針對問題的設定：只有一串字放不下一行時才斷開它，所以網址斷開了，其他文字完全不受影響。`break-word` 也會通過，兩者在寬度固定的欄裡結果相同；差別在 `anywhere` 也會讓彈性盒與格線計算最小寬度時把這串字當成可以斷開，欄可以縮得更窄。把 `word-break` 改成 `keep-all` 看起來也很保守，但它讓「第一次讀這本書的人…」那一整句不能在字與字之間換行，被整句推到下一行，第一行只剩「我們建議，」與一大片空白。`break-all` 只適合雜湊值、代碼這種本來就沒有「單字」的欄。',
  fixed: { html: REVIEW },
  design: {
    mode: 'intermediate',
    controls: [
      keyword('article-word', '文章的 word-break', '.article', 'word-break', ['normal', 'break-all', 'keep-all'],
        ['依各語言的規則（預設）', '任何字母之間都可以斷開', '中日韓文字之間也不斷開']),
      keyword('article-line', '文章的 line-break', '.article', 'line-break', ['auto', 'strict', 'anywhere'],
        ['瀏覽器預設的避頭尾', '最嚴格的避頭尾', '任何位置都可以斷行，標點也是']),
      keyword('article-wrap', '文章的 overflow-wrap', '.article', 'overflow-wrap', ['normal', 'break-word', 'anywhere'],
        ['只在允許斷行的地方換行（預設）', '放不下時，才在字串中間斷開', '放不下時才斷開，也縮小最小寬度']),
    ],
    initial: { 'article-word': 'break-all', 'article-line': 'anywhere', 'article-wrap': 'normal' },
  },
  solution: { 'article-word': 'normal', 'article-line': 'auto', 'article-wrap': 'anywhere' },
  steps: [
    { check: 'box', selector: '.url', measure: 'right', from: '.article', value: 280, op: 'max', label: URL_INSIDE },
    { check: 'box', selector: '.word', measure: 'height', value: 32, op: 'max', every: true, label: WORDS_WHOLE },
    { check: 'box', selector: '.clause', measure: 'top', from: '.lead', value: 12, op: 'max', label: CLAUSE_FIRST },
    { check: 'style', selector: '.article', property: 'line-break', value: ['auto', 'loose', 'normal', 'strict'], label: KINSOKU_KEPT },
  ],
  mistakes: [
    { state: { 'article-word': 'normal', 'article-line': 'auto' }, why: '只把兩個過頭的設定拿掉：英文與標點恢復正常，網址卻又變回一個不能斷開的長字串，撐破了文章欄。', fails: URL_INSIDE },
    { state: { 'article-word': 'keep-all', 'article-line': 'auto', 'article-wrap': 'anywhere' }, why: '`keep-all` 讓中文字與字之間不能換行：「我們建議，」後面的整句被推到下一行，第一行留下一大片空白。', fails: CLAUSE_FIRST },
    { state: { 'article-word': 'normal', 'article-wrap': 'anywhere' }, why: '還留著 `line-break: anywhere`：避頭尾被關掉，標點可能出現在行首，英文單字也會被切開。', fails: KINSOKU_KEPT },
    { state: { 'article-line': 'auto', 'article-wrap': 'anywhere' }, why: '還留著 `word-break: break-all`：網址沒問題了，但「Chronicles」在行尾被切成兩段。', fails: WORDS_WHOLE },
  ],
});

export const UI07: LessonContent = {
  lessonId: 'UI07',
  motivation: '島嶼書店的頁面在設計師的電腦上很整齊，換到另一台手機卻變了樣：內文變成明體、價格「NT$ 12,800」斷成兩行、一個長網址把文章欄撐破，螢幕閱讀器還用錯的語言念出書名。這些問題都來自中文排版的特性：中文字體因系統而異，中文與英文的換行規則不同，標點也有自己的規矩。這一課練習替中文介面寫出可靠的字體堆疊、標示頁面的語言、處理中英混排，並讓短的單位不被拆開、長的字串不撐破版面。中階的題目要讀懂產生的 CSS，但你仍然只操作控制項，不需要寫 CSS。',
  sections: [
    {
      id: 'ui07-fonts', title: '中文字體：黑體、明體與字體堆疊',
      blocks: [
        { type: 'p', text: '中文字體和英文字體最大的不同是「大」：一套英文字體只要幾百個字形（glyph），一套繁體中文字體要涵蓋上萬個字，檔案大上許多。所以介面通常不另外下載中文字體，而是使用裝置上已經有的系統字體（system font）。問題是：每個作業系統內建的中文字體都不一樣。' },
        { type: 'table', head: ['系統', '常見的黑體', '常見的明體'], rows: [
          ['macOS', '蘋方（PingFang TC）', '宋體（Songti TC）'],
          ['Windows', '微軟正黑體（Microsoft JhengHei）', '新細明體（PMingLiU）'],
          ['Android 與許多 Linux 發行版', 'Noto Sans CJK（思源黑體）', 'Noto Serif CJK（思源宋體），不一定有安裝'],
        ] },
        { type: 'p', text: '表裡的字體名稱只是例子，用來說明「每個系統不同」，不是推薦，也不是要求；系統內建的字體也會隨著系統更新而改變。介面設計要面對的是：你在自己的電腦上看到的字體，不一定是使用者看到的字體。' },
        { type: 'p', text: '中文字體最基本的兩類是黑體與明體。黑體（類似英文的無襯線字體，sans-serif）筆畫粗細一致，小字在螢幕上也清楚，是介面文字最常見的選擇。明體（類似英文的襯線字體，serif）橫畫細、直畫粗，筆畫末端有裝飾，適合標題與長篇閱讀，但在小字級、解析度較低的螢幕上，細的橫畫容易變淡。這是常見的取捨，不是規定：書店的書名用明體可以帶出書卷氣，按鈕與表單用黑體比較清楚。' },
        { type: 'p', text: '既然不能確定使用者有哪個字體，CSS 的 `font-family` 寫的是一串字體，稱為字體堆疊（font stack）：瀏覽器從前面開始找，裝置上有的就用。而且尋找是逐字進行的：前面的字體裡沒有某個字時，那個字改用後面的字體顯示，後面這些字體就是後備字體（fallback font）。堆疊的最後要寫一個通用字族（generic font family），例如 `sans-serif`（無襯線，對應黑體）或 `serif`（襯線，對應明體）。通用字族不是某一個字體，而是「這台裝置預設的那一類字體」，一定找得到。' },
        { type: 'example', id: 'ui07-stack' },
        { type: 'p', text: '切到「明體，最後是 serif」，內文立刻換了一種氣質，也和明體的書名搶在一起；切到「只寫通用字族」，瀏覽器在每個系統挑它預設的黑體。三個都是語法正確的堆疊，差別在你想讓不同系統的使用者看到多一致的字形，以及內文和書名要不要靠字體區分。如果一定要用網頁字體（web font），通常只取頁面用到的字做成子集（subsetting），以免頁面要下載很大的檔案。' },
        { type: 'callout', tone: 'warning', title: '沒有通用字族的堆疊', text: '只寫 `"PingFang TC", "Microsoft JhengHei"` 的堆疊在 macOS 與 Windows 上都正常，所以很難在自己的電腦上發現問題。換到一台兩個字體都沒有的 Android 手機或 Linux 電腦，瀏覽器就改用它自己的預設字體，可能是明體，介面突然換了一種氣質。黑體的堆疊以 `sans-serif` 收尾，明體以 `serif` 收尾。注意 `"sans-serif"`（加了引號）是一個叫這個名字的字體，不是通用字族。' },
      ],
    },
    {
      id: 'ui07-lang', title: '標示語言：lang="zh-Hant"',
      blocks: [
        { type: 'p', text: '瀏覽器與輔助科技（assistive technology）需要知道一段文字是什麼語言。HTML 用 `lang` 屬性標示：`<html lang="zh-Hant">` 表示整頁預設是繁體中文，`zh` 是中文，`Hant` 是繁體字；也可以加上地區寫成 `zh-Hant-TW`，常見的 `zh-TW`（台灣使用的中文）同樣有效。語言會影響很多事：' },
        { type: 'list', items: [
          '朗讀：螢幕閱讀器（screen reader）依 `lang` 選擇語音與發音規則；沒有標示時，可能用錯的語言規則把中文念成一串難以理解的聲音。',
          '字形：中文、日文共用許多編碼相同的漢字，但各地區的寫法有細微的差別。瀏覽器依 `lang` 替這些字挑選字體與字形；沒有標示或標錯時，繁體中文的頁面可能出現日文字形。',
          '排版：換行規則（後面的避頭尾）、瀏覽器替 `<q>` 加的引號、英文的自動連字號（`hyphens: auto`）都可能依語言而不同。',
          '工具：瀏覽器的翻譯提示、輸入框的拼字檢查也讀 `lang`；CSS 可以用 `:lang()` 選擇器替某一種語言設定樣式。',
        ] },
        { type: 'p', text: '下面是同一個書籍頁的兩個版本。頁面的樣式裡有一條規則 `:lang(en) { font-style: italic; }`：英文的部分用斜體。英文排版常用斜體標示書名；中文沒有真正的斜體，把中文硬斜過去很難讀，所以這條規則只給英文。' },
        { type: 'example', id: 'ui07-lang-none' },
        { type: 'example', id: 'ui07-lang-set' },
        { type: 'p', text: '兩頁的 CSS 一模一樣，差別只在 HTML。第一頁沒有標示語言，`:lang(en)` 對不上任何元素，英文書名維持正體；第二頁的 `<html lang="zh-Hant">` 宣告整頁是繁體中文，英文書名的 `<span lang="en">` 宣告這幾個字是英文，規則就生效了。店長推薦語外面的引號也不一樣，因為瀏覽器替 `<q>` 加上的引號依語言而定。對看得到畫面的人，差別只是斜體與引號；對靠螢幕閱讀器的人，差別是聽不聽得懂。' },
        { type: 'p', text: '所以標示語言不只是排版的細節，也是無障礙的標準。網頁內容無障礙指南（WCAG）的成功準則 3.1.1 頁面的語言（Language of Page）是 A 等級：每一個網頁預設的人類語言，要能由程式判定；在 HTML 裡就是 `<html>` 的 `lang`。另一條 3.1.2 段落的語言（Language of Parts）是 AA 等級：頁面裡換成另一種語言的段落或詞句，也要能由程式判定，例如上面的英文書名；專有名詞、技術名詞與已經融入中文的外來詞可以不標。' },
        { type: 'callout', tone: 'note', title: 'lang 是 HTML，不是控制項', text: '`lang` 寫在 HTML 裡，不是 CSS 的值，所以這一課的設計控制項改不了它。設計師的工作是在交付的規格裡寫清楚：整頁是什麼語言、哪些區塊是另一種語言（英文書名、日文原文的引文），由工程在實作時加上。' },
      ],
    },
    {
      id: 'ui07-mixing', title: '中英混排：間距與基線',
      blocks: [
        { type: 'p', text: '中英混排（mixed CJK and Latin text）在介面裡到處都是：「Python 入門」「共 12 堂」「NT$ 380」。中文字是方塊字，每個字佔一個方形的字身框（em box），寬度固定；英文字母與數字是比例字，寬窄不一，而且坐在一條基線（baseline）上。兩種字放在一起，最常遇到的是間距與基線兩個問題。' },
        { type: 'p', text: '先說間距：中文與英文、數字之間要不要空一點？常見的做法有三種：' },
        { type: 'list', items: [
          '手動打半形空格：台灣的網頁與文件很常見，空隙由空格的寬度決定，依字體而不同。',
          '不打空格，交給自動間距：CSS 的 `text-autospace` 讓瀏覽器在中文與英文、數字的交界自動加一點空隙，比空格窄；不支援它的瀏覽器會照原樣顯示。',
          '完全不加：字貼在一起，比較擁擠，在字數多的介面裡也常見。',
        ] },
        { type: 'p', text: '三種都說得過去，重點是同一個產品只用一種。混用時，有的地方打了空格、有的地方沒有，就算每一處單獨看都合理，整體仍然顯得零亂。手動空格的缺點是要靠每一位撰稿人記得打；自動間距不必改內容，但它的效果取決於瀏覽器。' },
        { type: 'example', id: 'ui07-mixed' },
        { type: 'p', text: '把「自動間距」改成 `normal`：下面一段的中英交界多了一點空隙，但比上面手打的空格窄。如果兩個選項看起來一樣，表示你的瀏覽器不支援這個屬性，這正是只靠自動間距的風險。再把字體堆疊改成「英文字體在前」：英文字母與數字改用英文字體的字形，和中文字的大小、粗細關係跟著改變。' },
        { type: 'p', text: '再說基線。英文字母坐在基線上，小寫字母的高度叫做 x 字高（x-height）；中文字則畫在方形的字身框裡，視覺上置中。同一行用了兩種字體時，英文常常看起來比中文小一號，或偏高、偏低，這是兩套字體設計上的差異。常見的調整是把英文字體排在堆疊前面，讓英文與數字用專門設計的英文字形，必要時再把英文稍微放大。調整的結果依字體而定，所以這一課只在課文與範例裡談，不做檢查。' },
        { type: 'p', text: '「英文字體在前」也有代價：中英共用的符號（例如引號、破折號、刪節號）會先在英文字體裡找到，於是中文句子裡出現比例寬度的西文符號，和全形的中文標點不一致。所以有的團隊選擇中文字體在前，讓所有標點都用中文字體；有的團隊英文字體在前，再另外處理這些符號。兩種都是常見的選擇，要看產品裡英文的比例與使用的字體。' },
        { type: 'callout', tone: 'tip', title: '英數用半形，中文標點用全形', text: '混排時，英文字母與數字用半形（NT$ 380，不寫成ＮＴ＄３８０）；中文句子裡的標點用全形（，。：「」）。全形的英數字和中文字一樣寬，看起來稀疏，也會讓搜尋、複製與螢幕閱讀器的朗讀出問題。' },
      ],
    },
    {
      id: 'ui07-wrap', title: '換行：四個屬性與它們適合的地方',
      blocks: [
        { type: 'p', text: '中文幾乎在任何兩個字之間都可以換行，英文只在空格與連字號處換行。瀏覽器依每一種文字的換行規則（line breaking rules）自動處理，多數時候不需要設計者介入。需要介入的通常是三種情況：短的單位被拆開（價格、日期、數量）、很長又沒有斷行機會的字串（網址、訂單編號）撐破了欄，以及為了解決後者而用了過頭的設定。CSS 有四個相關的屬性：' },
        { type: 'table', head: ['屬性', '做什麼', '適合', '不適合'], rows: [
          ['`white-space`', '`nowrap` 不換行；`pre-line` 保留原始碼裡的換行；`normal` 是預設', '`nowrap`：價格、日期、按鈕上的短字；`pre-line`：地址、詩句', '整段內文或很長的書名用 `nowrap`：放不下就超出'],
          ['`overflow-wrap`', '`break-word`、`anywhere`：一串字放不下一行時，才在字串中間斷開', '網址、訂單編號、很長的英文單字', '幾乎沒有副作用；`anywhere` 也會讓彈性盒與格線的欄縮得更窄'],
          ['`word-break`', '`break-all`：任何字母之間都可以斷開；`keep-all`：中日韓文字之間也不斷開', '`break-all`：雜湊值、代碼這種沒有單字的欄；`keep-all`：字詞之間有空格的韓文', '`break-all` 會切開英文內文的單字；`keep-all` 讓中文整句不能換行'],
          ['`line-break`', '標點的換行規則多嚴格：`auto`（預設）、`loose`、`normal`、`strict`；`anywhere` 完全不管', '一般介面用預設的 `auto`；很窄的欄可以考慮 `loose`', '`anywhere`：標點可以出現在行首，英文單字也會被切開'],
        ] },
        { type: 'p', text: '下面是島嶼書店冬季書展的公告，四個屬性各有一個控制項。這是中階模式的範例：讀產生的 CSS，就知道每個屬性現在的值。' },
        { type: 'example', id: 'ui07-breaks' },
        { type: 'p', text: '一次改一個：把公告的 `overflow-wrap` 改成 `anywhere`，網址在欄內斷開，其他文字不受影響，因為只有放不下的字串才會被斷開。把 `word-break` 改成 `break-all`，網址同樣進了欄，但英文名稱的單字也可能在行尾被切開；改成 `keep-all`，「我們建議，」後面那一長句不能在字與字之間換行，被整句推到下一行。把地址的 `white-space` 改成 `normal`，原始碼裡的換行變成空白，三行地址擠成一段；改成 `nowrap`，地址變成一行，放不下就超出。' },
        { type: 'p', text: '價格的數字與單位：「NT$ 12,800」中間有一個空格，空格是允許換行的地方，所以在窄的欄裡可能變成行尾一個「NT$」、下一行「12,800」。讀的人得把兩行拼起來，還可能把「NT$」看成上一行的一部分。這類短的單位（金額、日期「12 月 24 日」、數量「3 本」、型號）應該整個留在同一行：在 CSS 用 `white-space: nowrap`，或在內容裡用不換行空格（non-breaking space）。`nowrap` 只給短的單位；整行或整段都不換行，放不下時就會超出版面。' },
        { type: 'p', text: '長網址：網址沒有空格，對瀏覽器來說是一個很長的「字」，預設不會斷開，於是撐破了欄，在手機上被容器裁掉一截，或讓整頁可以左右捲動。`overflow-wrap: anywhere`（或 `break-word`）只在一串字放不下時才斷開它，其他文字照常換行，是最針對問題的設定。' },
        { type: 'p', text: '這和 WCAG 的成功準則 1.4.10 重排（Reflow，AA 等級）有關，但要說得精確：1.4.10 要求內容在寬度相當於 320 CSS 像素的視窗裡呈現時，不會失去資訊或功能，也不需要同時往兩個方向捲動（地圖、資料表這類需要二維版面的內容例外）。一個撐破欄的長網址，是頁面在窄畫面出現水平捲動的常見原因之一；但 1.4.10 評估的是整個頁面在那個寬度下的表現，不是單一個欄位。練習裡「網址不超出欄」這一項，量的是一個會造成重排失敗的原因，所以是可以量測的要求（A）；它通過，不代表整頁符合 1.4.10。' },
        { type: 'callout', tone: 'warning', title: 'word-break: break-all 不是長網址的解法', text: '遇到網址撐破欄，很多人在整篇文章加上 `word-break: break-all`：網址確實進了欄，但所有英文單字都可能在行尾被切開（「Chronicles」變成「Chro」與「nicles」），中文本來就能在字與字之間換行，也得不到任何好處。`line-break: anywhere` 更過頭，連標點都可以跑到行首。先用 `overflow-wrap`；只有在真的需要逐字斷開的欄（例如雜湊值）才用 `break-all`。' },
      ],
    },
    {
      id: 'ui07-kinsoku', title: '標點：避頭尾與標點擠壓',
      blocks: [
        { type: 'p', text: '中文的標點有自己的換行規則，叫做避頭尾（日文稱為禁則，kinsoku）：有些標點不能出現在一行的開頭（避頭），有些不能出現在一行的結尾（避尾）。一行如果剛好在「書」與「。」之間排滿，瀏覽器會把「書」一起帶到下一行，讓句號跟著它前面的字，而不是讓句號孤零零地出現在下一行的開頭。' },
        { type: 'table', head: ['規則', '標點', '理由'], rows: [
          ['避頭：不放在行首', '，。、：；？！）」』', '這些標點屬於前面的字，放在行首像是一句話從標點開始'],
          ['避尾：不放在行尾', '（「『', '開頭的括號與引號屬於後面的字，留在行尾會和內容分開'],
        ] },
        { type: 'p', text: '瀏覽器預設的 `line-break: auto` 就會做避頭尾；`strict` 更嚴格，`loose` 比較寬鬆，讓很窄的欄比較好排；`anywhere` 則完全關掉這些規則。設計上要注意的不是調得多細，而是不要讓其他設定把它關掉，例如為了長網址而加上的 `line-break: anywhere`。' },
        { type: 'p', text: '標點擠壓（punctuation compression）是另一個概念。全形標點的字形通常只佔字身框的一半，另一半是空白。兩個標點相鄰時，例如「」，「」或「。）」，空白疊在一起，看起來像多空了一格；標點擠壓就是把多出來的空白收掉，行首的開引號、行尾的句號也可以擠壓，讓版面的邊緣更整齊。CSS 以 `text-spacing-trim` 控制，但效果需要字體提供對應的字形功能，各瀏覽器的支援也不同，所以這一課不做檢查，只在課文說明。' },
        { type: 'p', text: '台灣與中國大陸的全形標點位置也不同：台灣常見的規範把句號、逗號、頓號放在字身框的中央，中國大陸則放在左下角。支援多個地區的中文字體，會依 `lang`（例如 `zh-Hant` 或 `zh-Hans`）選擇對應的標點字形，這又是一個要標示語言的理由。' },
        { type: 'callout', tone: 'note', title: '依字體而定的，留給眼睛', text: '中英間距的寬窄、英文與中文的基線、標點擠壓的程度，都取決於使用的字體與瀏覽器，沒有一個確定的量法，所以這一課不把它們寫成檢查。調整它們的方法，是在幾種目標裝置上實際看：同一段文字在 macOS、Windows 與手機上各截一張圖並排比較。' },
      ],
    },
    {
      id: 'ui07-review', title: '交付前的多語排版檢查',
      blocks: [
        { type: 'p', text: '把這一課整理成一份交付前的清單，每一項都對應一個可以說出理由的決定：' },
        { type: 'list', ordered: true, items: [
          '字體：每個字體堆疊都以通用字族收尾，黑體配 `sans-serif`、明體配 `serif`；列出的字體依產品的授權與目標裝置決定。',
          '語言：`<html>` 標示 `lang`（繁體中文頁面是 `zh-Hant` 或 `zh-TW`）；另一種語言的書名或段落另外標示。',
          '混排：全產品用同一種中英間距的做法；英數用半形，中文標點用全形。',
          '短單位：價格、日期、數量不被拆開，只對這些短的單位用 `nowrap`。',
          '長字串：網址與編號在窄欄裡不撐破版面，用 `overflow-wrap`，不要全面用 `break-all`。',
          '標點：不關掉避頭尾（`line-break` 不是 `anywhere`）。',
        ] },
        { type: 'p', text: '練習裡的檢查依性質分成兩類。這些檢查用的是既有的量測（樣式、位置與大小），練習畫面上不會顯示分類標籤，所以分類寫在每一題的題目與下面的表裡：' },
        { type: 'table', head: ['檢查', '分類', '理由'], rows: [
          ['網址、書名、金額不超出欄或摘要', 'A 標準（可以量測的要求）', '超出容器的內容會被裁掉或造成水平捲動；這是 WCAG 1.4.10 失敗的常見原因之一，但一個欄位通過不代表整頁符合 1.4.10'],
          ['字體堆疊以通用字族收尾、先列出中文字體', 'B 本課規範', 'CSS 規格建議以通用字族收尾；不是 WCAG 的要求，本課把它定為規則'],
          ['金額不拆行、英文單字不從中間切開、中文照常換行、不關掉避頭尾', 'B 本課規範', '中文排版的慣例，本課把它定為規則'],
          ['中英間距、基線、標點擠壓', '不檢查', '依字體與瀏覽器而定，只在課文與範例裡討論'],
        ] },
        { type: 'p', text: '`lang` 對應的 WCAG 3.1.1 是 A 等級的標準，但它是 HTML 屬性，不是控制項能設定的值，所以這一課以範例與測驗教，不做練習。' },
      ],
    },
  ],
  examples: [],
  exercises: [],
  quiz: [
    {
      id: 'ui07-q1', prompt: '島嶼書店的內文字體寫成 `font-family: "PingFang TC", "Microsoft JhengHei";`，在 macOS 與 Windows 上都正常。最需要補上的是什麼？',
      options: [
        '再多列幾個 macOS 的中文字體名稱',
        '在最後加上通用字族 `sans-serif`，讓兩個字體都沒有的裝置仍然使用黑體類的字體',
        '改成只寫 `"sans-serif"`（加上引號）',
        '把兩個字體名稱的引號拿掉',
      ],
      answer: 1,
      explanation: '列出的字體一個都沒有時，瀏覽器會用自己的預設字體，在一些系統上是明體。以 `sans-serif` 收尾，保證剩下的裝置仍然用無襯線的黑體類字體。多列 macOS 的字體幫不了沒有那些字體的 Android 或 Linux；加了引號的 `"sans-serif"` 是一個叫這個名字的字體，不是通用字族；引號只是寫法，和後備無關。',
    },
    {
      id: 'ui07-q2', prompt: '關於介面使用的黑體與明體，哪一句說法最恰當？',
      options: [
        '明體比較正式，所以按鈕與表單都應該用明體',
        '黑體是 WCAG 規定的介面字體',
        '兩種字體在小字級上一樣清楚，可以隨意替換',
        '黑體筆畫粗細一致，小字在螢幕上較清楚，常用於介面；明體適合標題或長篇閱讀，這是常見的取捨而不是規定',
      ],
      answer: 3,
      explanation: '明體橫畫細、直畫粗，在小字級與解析度較低的螢幕上，細的橫畫容易變淡，所以介面文字多用黑體；書名、大標題用明體可以帶出氣質。這是設計上的取捨，不是標準：WCAG 沒有規定字體，兩種字體在小字級的清晰度也不一樣。',
    },
    {
      id: 'ui07-q3', prompt: 'WCAG 的成功準則 3.1.1 頁面的語言（Language of Page）要求什麼？',
      options: [
        '每個網頁預設的人類語言要能由程式判定，例如在 `<html>` 寫 `lang="zh-Hant"`；它是 A 等級',
        '頁面上每一個英文單字都要用 `lang="en"` 標示',
        '每個頁面都要提供至少兩種語言的版本',
        '它是 AAA 等級的建議，一般網站可以不理會',
      ],
      answer: 0,
      explanation: '3.1.1 是 A 等級：整頁預設的語言要能由程式判定，HTML 的做法就是 `<html>` 的 `lang`。頁面裡換成另一種語言的段落或詞句是 3.1.2（AA），而且專有名詞、技術名詞與融入中文的外來詞可以不標，不是每個英文單字都要標。WCAG 沒有要求提供多語版本。',
    },
    {
      id: 'ui07-q4', prompt: '島嶼書店的頁面忘了寫 `lang`。下面哪一種情況最可能因此發生？',
      options: [
        '頁面文字和背景的對比變得不足',
        '價格「NT$ 12,800」被拆成兩行',
        '螢幕閱讀器用錯誤的語言規則朗讀內容，瀏覽器也可能替中日共用的漢字選到不合適的字形',
        '長網址撐破文章欄',
      ],
      answer: 2,
      explanation: '`lang` 告訴瀏覽器與輔助科技內容的語言：螢幕閱讀器依它選擇語音與發音規則，瀏覽器依它替中日共用的漢字挑選字形，`:lang()` 樣式與 `<q>` 的引號也依它而定。對比、價格被拆開、網址撐破欄，分別由顏色、`white-space` 與 `overflow-wrap` 決定，和 `lang` 無關。',
    },
    {
      id: 'ui07-q5', prompt: '島嶼書店的文案裡，有的在中英之間打了空格（Python 入門），有的沒有（Python入門）。最好的處理方式是什麼？',
      options: [
        '依每位撰稿人的習慣保留，讀者不會注意到',
        '選一種做法（例如全部手動打空格，或全部交給自動間距），整個產品一致',
        '把英文改成全形字母，間距就會一致',
        '中英之間一律打兩個空格，越寬越清楚',
      ],
      answer: 1,
      explanation: '手動空格、自動間距或不加，都是說得過去的做法；問題出在混用，每一處都合理，整體仍然零亂。所以要選一種並寫進規範。全形英文字母和中文字一樣寬，看起來稀疏，也會影響搜尋與朗讀；兩個空格只會讓間隙忽大忽小。',
    },
    {
      id: 'ui07-q6', prompt: '結帳摘要的金額「NT$ 12,800」在窄的手機畫面裡，變成行尾的「NT$」與下一行的「12,800」。哪一個做法最恰當？',
      options: [
        '把整個結帳摘要設成 `white-space: nowrap`',
        '把金額的字級縮小到一行放得下',
        '在整頁加上 `word-break: break-all`',
        '只讓金額這個短單位 `white-space: nowrap`，長的書名仍照常換行',
      ],
      answer: 3,
      explanation: '金額是一個意思完整的短單位，讓它不換行，空間不夠時由書名換行即可。整個摘要都不換行，長書名會把整行撐寬、金額被推出畫面；縮小字級只是暫時放得下，換一個金額或一台更窄的手機又會斷開；`break-all` 反而讓數字也可以從中間切開。',
    },
    {
      id: 'ui07-q7', prompt: '文章欄裡的長網址撐破了欄寬。關於解法與 WCAG 的成功準則 1.4.10 重排（Reflow），哪一句正確？',
      options: [
        '用 `overflow-wrap: anywhere` 讓網址放不下時才斷開；撐破欄的網址是 1.4.10 失敗的常見原因之一，但修好一個欄位不等於整頁符合 1.4.10',
        '用 `word-break: break-all` 最好，因為它對中文和英文都沒有副作用',
        '網址進了欄，頁面就符合 1.4.10，不必再看其他內容',
        '1.4.10 只要求桌面寬度下沒有水平捲動，手機寬度不在範圍內',
      ],
      answer: 0,
      explanation: '`overflow-wrap` 只斷開放不下的那一串字，其他文字照常換行。1.4.10 評估的是整個頁面在相當於 320 CSS 像素寬的視窗裡，是否不必同時往兩個方向捲動、也不失去內容，所以一個欄位通過不代表整頁符合。`break-all` 會切開所有英文單字；1.4.10 談的正是窄的寬度。',
    },
    {
      id: 'ui07-q8', prompt: '工程師在中文書評頁的文章上加了 `word-break: keep-all` 與 `line-break: anywhere`。哪一句描述最正確？',
      options: [
        '兩個設定都只影響英文，中文不受影響',
        '`keep-all` 讓中文更容易換行，`anywhere` 讓標點不會出現在行首',
        '`keep-all` 讓中文字與字之間不能換行，長句會被整句推到下一行；`anywhere` 關掉避頭尾，標點可能出現在行首，兩者都不適合中文內文',
        '兩個設定都是中文頁面建議的預設值',
      ],
      answer: 2,
      explanation: '`keep-all` 把沒有空格的中文整句當成一個不能斷開的單位，適合字詞之間有空格的韓文；`line-break: anywhere` 讓任何位置都可以斷行，連標點與英文單字也不例外。中文頁面用預設的 `word-break: normal` 與 `line-break: auto` 就有正確的換行與避頭尾。',
    },
  ],
  webCode: {
    modes: ['beginner', 'intermediate'],
    examples: [stack, langNone, langSet, mixed, breaks],
    exercises: [exStack, exPrice, exColumn],
  },
};
