import type { CaseExercise, CaseScenario } from '@/lib/case/types';
import { designExample, designExercise } from '@/lib/webcode/controls';
import type { WebControl } from '@/lib/webcode/lesson';
import type { LessonContent } from '../schema';

/*
 * UI14 資料密集介面：表格與儀表板 (UI-4). An advanced lesson of the UI design island, answered with the design control
 * panel in the intermediate mode (the generated CSS names each control, and reading it is part of the task) and the
 * advanced mode (the learner may also edit that CSS by hand; the checks measure the drawn page, so either way passes).
 * The running example is 島嶼書店's back office seen as a design problem: a sales report, a stock list, the orders to
 * ship, a phone and a desktop dashboard, a branch comparison at 320px. text-align, font-variant-numeric, order and
 * overflow-x are not panel properties: the controls set design tokens (custom properties; keyword or number controls)
 * that the page's own styles read with var(). Number columns right-aligned with tabular digits and text columns left
 * (style checks with every: this lesson's table rule, B in words), dense and comfortable row heights (scale on :height,
 * B), a header heavier than the body (rank, C), the main KPI largest and first (rank, C), related metrics grouped
 * (grouping, C), small grey text at WCAG AA on every row it appears on (contrast with every, A). Every page fixes its
 * line heights and box sizes, so heights and gaps measured do not depend on the fonts. The optional case-analysis part
 * (CA1) sorts questions into a table, a chart or a single number, which no page check can judge.
 */

/** A page of 島嶼書店: its own styles first, then the panel's style.css (the validator asks for this order). */
const page = (title: string, css: string, body: string) => `<!DOCTYPE html>
<html lang="zh-Hant">
<head>
  <title>${title}｜島嶼書店</title>
  <style>
${css}
  </style>
  <link rel="stylesheet" href="style.css">
</head>
<body>
${body}
</body>
</html>`;

/** The tables' common styles: 14px text on a 20px line, a 1px rule under each cell (a row is 20 + 2 × padding + 1 px). */
const TABLE = `    body { margin: 0; font-family: sans-serif; color: #1d2b42; background: #ffffff; }
    table { margin: 16px; border-collapse: separate; border-spacing: 0; }
    caption { margin: 0 0 8px; text-align: left; font-size: 16px; font-weight: 700; line-height: 24px; }
    th, td { padding: 6px 12px; font-size: 14px; line-height: 20px; border-bottom: 1px solid #d5dbe3; }`;
/** Gaps a dashboard's controls offer. */
const GAPS = [4, 8, 12, 16, 24, 32];

// The tokens of a table's alignment: text-align and font-variant-numeric are not panel properties, so the controls set
// custom properties (single keywords) that the page's .num and .text rules read.
const numAlign: WebControl = { id: 'num-align', label: '數字欄的對齊（--num-align）', target: { variable: '--num-align' }, input: 'keyword',
  values: ['left', 'center', 'right'], names: ['靠左', '置中', '靠右'] };
const numFigures: WebControl = { id: 'num-figures', label: '數字的字形（--num-figures）', target: { variable: '--num-figures' }, input: 'keyword',
  values: ['normal', 'tabular-nums'], names: ['字型預設的數字', '等寬數字'] };
const textAlign: WebControl = { id: 'text-align', label: '文字欄的對齊（--text-align）', target: { variable: '--text-align' }, input: 'keyword',
  values: ['left', 'center', 'right'], names: ['靠左', '置中', '靠右'] };

// ---- examples -----------------------------------------------------------------------------------------------------
/** A sales report: numbers in <data>, so the 銷量 column's right edges can be measured (align). */
const SALES = page('本月暢銷書', `${TABLE}
    th { font-weight: 700; border-bottom: 2px solid #8a94a6; }
    .text { text-align: left; }
    .num { text-align: var(--num-align); font-variant-numeric: var(--num-figures); }`, `  <table>
    <caption>本月暢銷書</caption>
    <thead>
      <tr><th class="text" scope="col">書名</th><th class="num" scope="col">銷量</th><th class="num" scope="col">營收（NT$）</th><th class="num" scope="col">退貨率</th></tr>
    </thead>
    <tbody>
      <tr><td class="text">海風與燈塔</td><td class="num qty"><data value="1284">1,284</data></td><td class="num"><data value="462240">462,240</data></td><td class="num"><data value="0.025">2.5%</data></td></tr>
      <tr><td class="text">島嶼植物圖鑑</td><td class="num qty"><data value="96">96</data></td><td class="num"><data value="49920">49,920</data></td><td class="num"><data value="0">0.0%</data></td></tr>
      <tr><td class="text">潮間帶散步</td><td class="num qty"><data value="412">412</data></td><td class="num"><data value="173040">173,040</data></td><td class="num"><data value="0.12">12.0%</data></td></tr>
      <tr><td class="text">燈塔守護人</td><td class="num qty"><data value="1105">1,105</data></td><td class="num"><data value="419900">419,900</data></td><td class="num"><data value="0.011">1.1%</data></td></tr>
    </tbody>
  </table>`);
const sales = designExample({
  id: 'ui14-sales', title: '數字欄靠右，用等寬數字',
  description: '島嶼書店「本月暢銷書」的報表。兩個控制項設的是 token：`--num-align` 決定三個數字欄（含欄位標題）的對齊，`--num-figures` 決定數字的字形。一開始是靠右與等寬數字；試著改成置中、靠左或字型預設的數字，看銷量那一欄的位數怎麼散開。產生的 CSS 每一條宣告上面有註解，寫著它來自哪個控制項。',
  files: { html: SALES },
  design: { mode: 'intermediate', controls: [numAlign, numFigures], initial: { 'num-align': 'right', 'num-figures': 'tabular-nums' } },
  observe: [
    { check: 'style', selector: '.num', property: 'text-align', value: 'right', every: true, label: '三個數字欄的標題與儲存格都靠右' },
    { check: 'style', selector: '.num', property: 'font-variant-numeric', value: 'tabular-nums', every: true, label: '數字欄都用等寬數字（tabular-nums）' },
    { check: 'align', category: 'B', selector: '.qty data', edge: 'right', label: '銷量欄四個數字的右緣在同一條直線上：個位數對齊' },
    { check: 'style', selector: '.text', property: 'text-align', value: 'left', every: true, label: '書名欄的標題與儲存格都靠左' },
  ],
});

/** Two tables of one shop: the staff's dense list and a member's comfortable one, alike except for the cells' padding. */
const DENSITY = page('兩種密度', `${TABLE}
    th { font-weight: 700; background-color: #e9eef4; border-bottom: 2px solid #8a94a6; }
    .text { text-align: left; }
    .num { text-align: right; font-variant-numeric: tabular-nums; }
    .dense td { padding-block: 6px; }
    .comfy td { padding-block: 14px; }`, `  <table class="dense">
    <caption>後台：今日待出貨（店員用）</caption>
    <thead>
      <tr><th class="text" scope="col">訂單</th><th class="text" scope="col">收件人</th><th class="num" scope="col">冊數</th><th class="num" scope="col">金額（NT$）</th></tr>
    </thead>
    <tbody>
      <tr><td class="text">1047</td><td class="text">陳青苔</td><td class="num">2</td><td class="num">760</td></tr>
      <tr><td class="text">1051</td><td class="text">林小島</td><td class="num">1</td><td class="num">360</td></tr>
      <tr><td class="text">1052</td><td class="text">王小潮</td><td class="num">5</td><td class="num">2,140</td></tr>
      <tr><td class="text">1058</td><td class="text">張海風</td><td class="num">3</td><td class="num">1,180</td></tr>
    </tbody>
  </table>
  <table class="comfy">
    <caption>會員：我的訂單（讀者用）</caption>
    <thead>
      <tr><th class="text" scope="col">訂單</th><th class="text" scope="col">內容</th><th class="num" scope="col">金額（NT$）</th></tr>
    </thead>
    <tbody>
      <tr><td class="text">1024</td><td class="text">海風與燈塔、島嶼植物圖鑑</td><td class="num">880</td></tr>
      <tr><td class="text">1031</td><td class="text">潮間帶散步</td><td class="num">420</td></tr>
      <tr><td class="text">1047</td><td class="text">燈塔守護人、海風與燈塔</td><td class="num">760</td></tr>
    </tbody>
  </table>`);
const densityPair = designExample({
  id: 'ui14-density-pair', title: '同一家店，兩種密度',
  description: '上面是店員在後台看的「今日待出貨」，下面是會員看的「我的訂單」。兩張表的字級、行高與表頭都相同，只差儲存格的上下內距。這個範例是進階模式：可以用控制項，也可以直接修改產生的 CSS（修改之後控制項會停用）。',
  files: { html: DENSITY },
  design: {
    mode: 'advanced',
    controls: [
      { id: 'dense-pad', label: '後台表格：儲存格的上下內距', target: { selector: '.dense td', property: 'padding-block' }, input: 'length', unit: 'px', min: 0, max: 20, step: 1 },
      { id: 'comfy-pad', label: '會員表格：儲存格的上下內距', target: { selector: '.comfy td', property: 'padding-block' }, input: 'length', unit: 'px', min: 0, max: 20, step: 1 },
    ],
    initial: { 'dense-pad': 6, 'comfy-pad': 14 },
  },
  observe: [
    { check: 'scale', category: 'B', selector: '.dense tbody tr', properties: [':height'], min: 32, max: 40, label: '後台的表格每列 33px：在本課密集列高的 32–40px 之內' },
    { check: 'scale', category: 'B', selector: '.comfy tbody tr', properties: [':height'], min: 44, max: 56, label: '會員的表格每列 49px：在本課舒適列高的 44–56px 之內' },
    { check: 'distinct', category: 'B', selectors: ['.dense th', '.dense td'], properties: ['font-weight', 'background-color', 'border-bottom-width'], label: '表頭和內容看得出差別（這裡同時用了粗體、淺色底與較粗的線）' },
    { check: 'contrast', category: 'A', selector: '.dense th', every: true, label: '表頭的文字在淺色底上達到 AA' },
  ],
});

/** A phone dashboard: the main KPI on top and largest, then two groups of two cards each. */
const TODAY = page('今日營運', `    body { margin: 0; font-family: sans-serif; color: #1d2b42; background: #f4f6f9; }
    .board { box-sizing: border-box; width: 320px; margin: 16px; }
    .hero, .minor { box-sizing: border-box; padding: 12px 16px; background: #ffffff; border: 1px solid #d5dbe3; }
    .hero { margin: 0 0 24px; }
    .groups { display: flex; flex-direction: column; row-gap: 24px; }
    .group { display: flex; flex-direction: column; row-gap: 8px; }
    .label, .value, .delta { margin: 0; }
    .label { font-size: 12px; line-height: 16px; color: #5b6576; }
    .value { font-size: 20px; line-height: 28px; font-weight: 700; }
    .hero .value { font-size: 32px; line-height: 48px; }
    .delta { font-size: 14px; line-height: 20px; }`, `  <main class="board">
    <article class="hero">
      <p class="label">今日營收</p>
      <p class="value">NT$ 48,620</p>
      <p class="delta">目標 NT$ 45,000，已達 108%</p>
    </article>
    <div class="groups">
      <section class="group" aria-label="銷售">
        <article class="minor"><p class="label">訂單數</p><p class="value">87</p></article>
        <article class="minor"><p class="label">平均客單價</p><p class="value">NT$ 559</p></article>
      </section>
      <section class="group" aria-label="庫存">
        <article class="minor"><p class="label">缺貨書目</p><p class="value">18</p></article>
        <article class="minor"><p class="label">需補貨冊數</p><p class="value">42</p></article>
      </section>
    </div>
  </main>`);
const today = designExample({
  id: 'ui14-today', title: '手機上的今日營運',
  description: '店長在手機上看的「今日營運」：今日營收在最上面、字最大，並附上目標與達成率；下面是銷售與庫存兩組指標。三個控制項是今日營收的字級、同一組卡片之間的距離與兩組之間的距離；讀讀產生的 CSS，每一條宣告上面寫著它來自哪個控制項。',
  files: { html: TODAY },
  design: {
    mode: 'intermediate',
    controls: [
      { id: 'hero-size', label: '今日營收的數字字級', target: { selector: '.hero .value', property: 'font-size' }, input: 'scale', unit: 'px', values: [20, 24, 32, 40] },
      { id: 'in-gap', label: '同一組卡片之間', target: { selector: '.group', property: 'row-gap' }, input: 'scale', unit: 'px', values: GAPS },
      { id: 'out-gap', label: '兩組之間', target: { selector: '.groups', property: 'row-gap' }, input: 'scale', unit: 'px', values: GAPS },
    ],
    initial: { 'hero-size': 32, 'in-gap': 8, 'out-gap': 24 },
  },
  observe: [
    { check: 'rank', category: 'C', selectors: ['.hero .value', '.minor .value'], by: 'font-size', label: '今日營收的數字（32px）比其他指標的數字（20px）大' },
    { check: 'rank', category: 'C', selectors: ['.hero', '.minor'], by: 'top', label: '今日營收排在所有指標的上面' },
    { check: 'grouping', category: 'C', selector: '.minor', groups: [2, 2], factor: 2, label: '銷售與庫存各兩張卡片成組：組內 8px，組間 24px（至少 2 倍）' },
    { check: 'contrast', category: 'A', selector: '.label', every: true, label: '每張卡片的指標名稱（12px、#5b6576）在白底上都達到 AA' },
  ],
});

/** A five-column branch comparison at 320px: the table keeps its 520px inside a named, focusable region that scrolls. */
const BRANCHES = page('分店比較', `    body { margin: 0; font-family: sans-serif; color: #1d2b42; background: #ffffff; }
    h1 { margin: 16px; font-size: 20px; line-height: 28px; }
    .note { margin: 16px; font-size: 14px; line-height: 20px; }
    .table-wrap { overflow-x: var(--wrap-overflow); }
    .table-wrap:focus-visible { outline: 3px solid #1e5bb8; outline-offset: -3px; }
    table { width: 100%; min-width: 520px; table-layout: fixed; border-collapse: separate; border-spacing: 0; }
    caption { padding: 0 16px 8px; text-align: left; font-size: 16px; font-weight: 700; line-height: 24px; }
    th, td { padding: 8px 12px; font-size: 14px; line-height: 20px; border-bottom: 1px solid #d5dbe3; }
    th { font-weight: 700; background-color: #e9eef4; border-bottom: 2px solid #8a94a6; }
    .text { text-align: left; }
    .num { text-align: right; font-variant-numeric: tabular-nums; }`, `  <h1>本月分店報表</h1>
  <div class="table-wrap" role="region" aria-labelledby="branch-title" tabindex="0">
    <table id="branch">
      <caption id="branch-title">各分店本月銷售</caption>
      <thead>
        <tr><th class="text" scope="col">分店</th><th class="num" scope="col">營收（NT$）</th><th class="num" scope="col">訂單數</th><th class="num" scope="col">客單價</th><th class="num" scope="col">退貨率</th></tr>
      </thead>
      <tbody>
        <tr><th class="text" scope="row">港口本店</th><td class="num">684,200</td><td class="num">1,215</td><td class="num">563</td><td class="num">1.8%</td></tr>
        <tr><th class="text" scope="row">山城分店</th><td class="num">352,960</td><td class="num">688</td><td class="num">513</td><td class="num">2.4%</td></tr>
        <tr><th class="text" scope="row">機場分店</th><td class="num">247,440</td><td class="num">412</td><td class="num">601</td><td class="num">0.9%</td></tr>
      </tbody>
    </table>
  </div>
  <p class="note">表格比螢幕寬時，在表格的區域裡左右捲動；標題與這段說明不會跟著橫移。</p>`);
const branches = designExample({
  id: 'ui14-branches', title: '320px 寬的分店比較表',
  description: '「各分店本月銷售」有五欄，至少要 520px 寬才放得下。表格包在一個有名稱、可以用 Tab 聚焦的外框裡；控制項 `--wrap-overflow` 決定表格放不下時怎麼辦。預覽可以切換 320px 與 600px 兩種寬度。這個範例是進階模式，也可以直接修改產生的 CSS。',
  viewport: { width: 320, height: 640 },
  widths: [320, 600],
  files: { html: BRANCHES },
  design: {
    mode: 'advanced',
    controls: [{ id: 'wrap-overflow', label: '表格外框的溢出（--wrap-overflow）', target: { variable: '--wrap-overflow' }, input: 'keyword',
      values: ['visible', 'auto'], names: ['不處理：表格撐寬整個頁面', '在外框裡左右捲動'] }],
    initial: { 'wrap-overflow': 'auto' },
  },
  observe: [
    { check: 'style', selector: '.table-wrap', property: 'overflow-x', value: 'auto', label: '外框的 overflow-x 是 auto：表格放不下時，在外框裡捲動' },
    { check: 'box', selector: '.table-wrap', measure: 'width', value: 320, label: '視窗寬 320px：外框和視窗一樣寬' },
    { check: 'box', selector: '#branch', measure: 'width', value: 520, label: '表格維持 520px 寬，五欄的對齊不變；多出來的 200px 在外框裡捲動' },
    { check: 'name', selector: '.table-wrap', text: '各分店本月銷售', label: '外框的無障礙名稱是表格標題「各分店本月銷售」' },
    { do: 'tab' },
    { check: 'focus', selector: '.table-wrap', label: '按一次 Tab，焦點停在外框上：用鍵盤的人也捲得動它' },
  ],
});

// ---- exercises --------------------------------------------------------------------------------------------------
/** A stock list exported from a spreadsheet: every column centred, the font's default figures, a header as light as the body. */
const STOCK = page('庫存盤點', `${TABLE}
    th { font-weight: 400; }
    .text { text-align: var(--text-align); }
    .num { text-align: var(--num-align); font-variant-numeric: var(--num-figures); }`, `  <table>
    <caption>庫存盤點</caption>
    <thead>
      <tr><th class="text" scope="col">書名</th><th class="text" scope="col">出版社</th><th class="num" scope="col">庫存</th><th class="num" scope="col">定價（NT$）</th><th class="num" scope="col">本月銷量</th></tr>
    </thead>
    <tbody>
      <tr><td class="text">海風與燈塔</td><td class="text">港灣出版</td><td class="num">18</td><td class="num">360</td><td class="num">1,284</td></tr>
      <tr><td class="text">島嶼植物圖鑑</td><td class="text">青苔書房</td><td class="num">3</td><td class="num">520</td><td class="num">96</td></tr>
      <tr><td class="text">潮間帶散步</td><td class="text">港灣出版</td><td class="num">120</td><td class="num">420</td><td class="num">412</td></tr>
      <tr><td class="text">燈塔守護人</td><td class="text">北岬文化</td><td class="num">7</td><td class="num">380</td><td class="num">1,105</td></tr>
      <tr><td class="text">星空下的渡輪</td><td class="text">青苔書房</td><td class="num">46</td><td class="num">299</td><td class="num">38</td></tr>
    </tbody>
  </table>`);
const STOCK_NUM = '數字欄的標題與儲存格都靠右（本課的表格規範）';
const STOCK_FIG = '數字欄都用等寬數字（tabular-nums）';
const STOCK_TEXT = '文字欄的標題與儲存格都靠左（本課的表格規範）';
const STOCK_HEAD = '表頭的字重比內容重';
const exStock = designExercise({
  id: 'ui14-x-stock', title: '庫存表的對齊與表頭',
  statement: '島嶼書店的「庫存盤點」是從試算表匯出的：每一欄都置中，數字用字型預設的字形，表頭和內容一樣細。用四個控制項重新整理：文字欄靠左，數字欄靠右並改用等寬數字，表頭和內容分得出來。這一題是中階模式：產生的 CSS 每一條宣告上面都有註解，寫著它來自哪個控制項。讀讀看：前三個控制項設的是 `:root` 上的 token（`--num-align`、`--num-figures`、`--text-align`），表格自己的樣式以 `var(--num-align)` 這樣的寫法讀它們，所以一個值同時管住整欄的標題與儲存格。',
  hints: [
    '先分清楚哪幾欄是要比大小的量：庫存、定價、本月銷量；書名與出版社是文字。',
    '在產生的 CSS 裡找 `--num-figures`：它就是數字欄的 `font-variant-numeric`，等寬數字的值是 `tabular-nums`。',
    '內容的字重是 400（一般）：表頭要比它重。',
  ],
  explanation: '參考解答：文字欄靠左，數字欄靠右並使用等寬數字，表頭用粗體（700）。靠右讓同一欄的個位、十位、百位落在同一條直線上，往下一掃就比得出大小：120 和 3 差了兩位數，1,284 和 96 差了一個數量級；置中時每個數字往兩邊散開，要逐一讀完才比得出來。等寬數字讓每個數字字元一樣寬，靠右之後連十位、百位也對齊；字型預設的若是比例數字，1 比 0 窄，同樣是四位數的 1,105 和 1,284 長度不同。文字從左邊開始讀，書名長短不一，靠左讓每一列的開頭在同一條線上；欄位標題跟著自己那一欄對齊，讀的人才知道標題管的是哪一欄。表頭用粗體只是其中一種做法，加一條較粗的線或一塊淺色底也能讓表頭和內容分開（範例的兩張訂單表三種都用了）；這一題的檢查量字重，屬於設計指引（C）。數字靠右、等寬數字與文字靠左是本課的表格規範（B），也是許多團隊的做法，但不是任何標準的強制要求：只有一個數字的卡片、或只有幾個字的狀態欄，置中也說得過去，那裡沒有要上下比較的位數。',
  fixed: { html: STOCK },
  design: {
    mode: 'intermediate',
    controls: [numAlign, numFigures, textAlign, { id: 'head-weight', label: '表頭的字重', target: { selector: 'th', property: 'font-weight' }, input: 'weight', values: [400, 700] }],
    initial: { 'num-align': 'center', 'num-figures': 'normal', 'text-align': 'center', 'head-weight': 400 },
  },
  solution: { 'num-align': 'right', 'num-figures': 'tabular-nums', 'text-align': 'left', 'head-weight': 700 },
  steps: [
    { check: 'style', selector: '.num', property: 'text-align', value: 'right', every: true, label: STOCK_NUM },
    { check: 'style', selector: '.num', property: 'font-variant-numeric', value: 'tabular-nums', every: true, label: STOCK_FIG },
    { check: 'style', selector: '.text', property: 'text-align', value: 'left', every: true, label: STOCK_TEXT },
    { check: 'rank', category: 'C', selectors: ['th', 'td'], by: 'font-weight', label: STOCK_HEAD },
  ],
  mistakes: [
    { state: { 'num-align': 'right', 'num-figures': 'tabular-nums', 'text-align': 'right', 'head-weight': 700 }, fails: STOCK_TEXT,
      why: '為了「整張表一致」把每一欄都靠右：書名與出版社長短不一，每一列的開頭落在不同的位置，眼睛要一列一列重新找起點。' },
    { state: { 'num-align': 'left', 'num-figures': 'tabular-nums', 'text-align': 'left', 'head-weight': 700 }, fails: STOCK_NUM,
      why: '整張表都靠左，看起來很整齊；但 3、18、120 的個位數各在不同的位置，位數不同的數字靠左時比不出大小。' },
    { state: { 'num-align': 'right', 'text-align': 'left', 'head-weight': 700 }, fails: STOCK_FIG,
      why: '對齊都對了，數字仍是字型預設的字形：如果那是比例數字，1 比 0 窄，同樣是四位數的 1,105 和 1,284 長度不同，百位與千位沒有對齊。' },
    { state: { 'num-align': 'right', 'num-figures': 'tabular-nums', 'text-align': 'left' }, fails: STOCK_HEAD,
      why: '欄位都對齊了，表頭仍和內容一樣細：第一列看起來像另一筆資料，讀的人分不出哪一列是欄位名稱。' },
  ],
});

/** The orders to ship: rows too loose for the staff, the order time in small light grey, zebra stripes on the even rows. */
const ORDERS = page('待出貨訂單', `${TABLE}
    th { font-weight: 700; background-color: #e9eef4; border-bottom: 2px solid #8a94a6; }
    td { padding-block: 14px; }
    .text { text-align: left; }
    .num { text-align: right; font-variant-numeric: tabular-nums; }
    .meta { font-size: 11px; color: #8a94a6; }
    .alt { background-color: #dfe5ec; }`, `  <table>
    <caption>待出貨訂單（後台）</caption>
    <thead>
      <tr><th class="text" scope="col">訂單編號</th><th class="text" scope="col">下單時間</th><th class="text" scope="col">收件人</th><th class="num" scope="col">冊數</th><th class="num" scope="col">金額（NT$）</th></tr>
    </thead>
    <tbody>
      <tr><td class="text">1047</td><td class="text meta">09:12</td><td class="text">陳青苔</td><td class="num">2</td><td class="num">760</td></tr>
      <tr class="alt"><td class="text">1051</td><td class="text meta">10:40</td><td class="text">林小島</td><td class="num">1</td><td class="num">360</td></tr>
      <tr><td class="text">1052</td><td class="text meta">11:03</td><td class="text">王小潮</td><td class="num">5</td><td class="num">2,140</td></tr>
      <tr class="alt"><td class="text">1058</td><td class="text meta">13:27</td><td class="text">張海風</td><td class="num">3</td><td class="num">1,180</td></tr>
      <tr><td class="text">1060</td><td class="text meta">15:55</td><td class="text">李燈塔</td><td class="num">1</td><td class="num">520</td></tr>
      <tr class="alt"><td class="text">1063</td><td class="text meta">16:08</td><td class="text">吳星空</td><td class="num">12</td><td class="num">4,920</td></tr>
    </tbody>
  </table>`);
const ORDERS_ROW = '每一列高 32–40px（本課為密集表格設定的範圍）';
const ORDERS_SIZE = '下單時間至少 12px（本課為次要文字設定的下限）';
const ORDERS_AA = '每一列的下單時間都達到 AA，包括有斑馬紋的列';
const exOrders = designExercise({
  id: 'ui14-x-orders', title: '待出貨訂單：密集的列與讀得到的灰字',
  statement: '「待出貨訂單」是店員每天在後台比對的表格。現在每列 49px，一個畫面只放得下幾筆；下單時間是 11px 的淺灰色小字，雙數列還有一層斑馬紋。把它調成密集的表格：每列 32–40px，下單時間至少 12px，而且每一列（包括有斑馬紋的列）的下單時間都達到 WCAG AA。這一題是進階模式：可以用控制項，也可以直接修改產生的 CSS（修改之後控制項會停用）；兩種做法都接受，檢查只看頁面畫出來的結果。',
  hints: [
    '列高＝行高 20px＋上下內距×2＋1px 的分隔線：上下內距 6–9px 時，列高落在 32–40px。',
    'AA 那一項會逐列量：灰字在白色的列達標，不代表在斑馬紋上也達標。可以把灰色調深、把斑馬紋調淺，或兩者都做。',
    '12px 的下單時間是一般大小的文字，需要 4.5:1。',
  ],
  explanation: '參考解答：儲存格的上下內距 8px（每列 37px），下單時間 12px、#5b6576，斑馬紋改成更淺的 #f1f4f8；下單時間在白色的列是 5.88:1，在斑馬紋上是 5.33:1。店員要在一個畫面裡比對很多筆訂單，密集的列高讓同一個畫面多放幾列；但列高低於 32px 時，列與列擠在一起，眼睛從左邊的訂單編號讀到右邊的金額，容易滑到隔壁一列。灰色讓下單時間退到次要的位置，但次要不等於可以看不清楚：WCAG 1.4.3 對一般文字要求 4.5:1，不看它是不是次要資訊。同一種灰色要在它出現的每一種底色上都達標：#6b7585 在白色的列是 4.65:1，在 #dfe5ec 的斑馬紋上只剩 3.67:1。斑馬紋越淺，灰字的餘裕越大；保留原本的斑馬紋、只把灰色調深到 #5b6576（4.64:1）也通過，或改用細分隔線、不用斑馬紋。對比是標準（A）；32–40px 是本課為密集表格設的範圍、12px 是本課為次要文字設的下限，兩者都是本課規範（B）：沒有任何標準規定列高，WCAG 也沒有最小字級。給會員看的訂單紀錄，用 44–56px 的舒適列高更合適。',
  fixed: { html: ORDERS },
  design: {
    mode: 'advanced',
    controls: [
      { id: 'cell-pad', label: '儲存格的上下內距', target: { selector: 'td', property: 'padding-block' }, input: 'length', unit: 'px', min: 0, max: 20, step: 1 },
      { id: 'meta-size', label: '下單時間的字級', target: { selector: '.meta', property: 'font-size' }, input: 'scale', unit: 'px', values: [10, 11, 12, 13, 14] },
      { id: 'meta-color', label: '下單時間的文字顏色', target: { selector: '.meta', property: 'color' }, input: 'color' },
      { id: 'stripe', label: '斑馬紋（雙數列）的底色', target: { selector: '.alt', property: 'background-color' }, input: 'color' },
    ],
    initial: { 'cell-pad': 14, 'meta-size': 11, 'meta-color': '#8a94a6', stripe: '#dfe5ec' },
  },
  solution: { 'cell-pad': 8, 'meta-size': 12, 'meta-color': '#5b6576', stripe: '#f1f4f8' },
  steps: [
    { check: 'scale', category: 'B', selector: 'tbody tr', properties: [':height'], min: 32, max: 40, label: ORDERS_ROW },
    { check: 'scale', category: 'B', selector: '.meta', properties: ['font-size'], min: 12, label: ORDERS_SIZE },
    { check: 'contrast', category: 'A', selector: '.meta', every: true, label: ORDERS_AA },
  ],
  mistakes: [
    { state: { 'cell-pad': 2, 'meta-size': 12, 'meta-color': '#5b6576', stripe: '#f1f4f8' }, fails: ORDERS_ROW,
      why: '為了一個畫面多放幾列，上下內距降到 2px，每列只剩 25px：列與列擠在一起，眼睛從訂單編號橫向讀到金額時，很容易滑到隔壁一列。' },
    { state: { 'cell-pad': 8, 'meta-size': 12, 'meta-color': '#6b7585' }, fails: ORDERS_AA,
      why: '#6b7585 在白色的列是 4.65:1，達標了；但斑馬紋仍是 #dfe5ec，灰字在雙數列只剩 3.67:1。只在白色的列上看過一次，就以為每一列都達標。' },
    { state: { 'cell-pad': 8, 'meta-color': '#5b6576', stripe: '#f1f4f8' }, fails: ORDERS_SIZE,
      why: '列高與顏色都對了，下單時間仍是 11px。WCAG 沒有最小字級的規定，但本課替次要文字設了 12px 的下限：密集的表格裡，更小的數字很難讀。' },
  ],
});

/** A month's dashboard laid out in the data table's order: four small cards first, the month's revenue last. */
const MONTH = page('本月概況', `    body { margin: 0; font-family: sans-serif; color: #1d2b42; background: #f4f6f9; }
    .board { display: flex; flex-direction: column; row-gap: 16px; padding: 16px; }
    .row { order: 1; display: flex; column-gap: 16px; }
    .group { display: flex; column-gap: 16px; }
    .hero { order: var(--hero-order); }
    .hero, .minor { box-sizing: border-box; padding: 12px 16px; background: #ffffff; border: 1px solid #d5dbe3; }
    .minor { width: 124px; }
    .label, .value, .delta { margin: 0; }
    .label { font-size: 12px; line-height: 16px; color: #9aa3b0; }
    .value { font-size: 20px; line-height: 28px; font-weight: 700; }
    .hero .value { line-height: 56px; }
    .delta { font-size: 14px; line-height: 20px; }`, `  <main class="board">
    <section class="row" aria-label="其他指標">
      <section class="group" aria-label="銷售">
        <article class="minor"><p class="label">訂單數</p><p class="value">2,315</p><p class="delta">比上月 +8%</p></article>
        <article class="minor"><p class="label">平均客單價</p><p class="value">NT$ 555</p><p class="delta">比上月 +4%</p></article>
      </section>
      <section class="group" aria-label="庫存">
        <article class="minor"><p class="label">缺貨書目</p><p class="value">18</p><p class="delta">比上月 −3</p></article>
        <article class="minor"><p class="label">需補貨冊數</p><p class="value">42</p><p class="delta">比上月 +11</p></article>
      </section>
    </section>
    <article class="hero">
      <p class="label">本月營收</p>
      <p class="value">NT$ 1,284,600</p>
      <p class="delta">目標 NT$ 1,200,000，已達 107%</p>
    </article>
  </main>`);
const MONTH_SIZE = '本月營收的數字比其他指標的數字大';
const MONTH_FIRST = '本月營收排在最前面（在其他指標的上方）';
const MONTH_GROUP = '銷售與庫存兩組各自靠在一起（本練習的門檻：組間至少是組內的 2 倍）';
const MONTH_AA = '每張卡片的指標名稱都達到 AA';
const exMonth = designExercise({
  id: 'ui14-x-month', title: '本月概況：主要指標與相關指標',
  statement: '「本月概況」儀表板照資料表的順序排：四張小卡片在上，本月營收排在最後，所有數字一樣大，兩組指標之間的距離和組內一樣，指標名稱是很淺的灰色。店長打開它，第一個問題是「這個月的營收有沒有達標」。把它調成一打開就看到答案的儀表板：本月營收的數字最大、排在最前面，銷售（訂單數、平均客單價）與庫存（缺貨書目、需補貨冊數）各自成組，每個指標名稱都達到 AA。這一題是進階模式：可以用控制項，也可以直接修改產生的 CSS；兩種做法都接受，檢查只看頁面畫出來的結果。',
  hints: [
    '其他指標那一列的 order 是 1：本月營收的順序要比 1 小，才會排到它們前面。',
    '分組看的是距離的比例：本練習的門檻是兩組之間至少是組內的 2 倍。',
    '指標名稱是 12px 的一般文字，在白色卡片上需要 4.5:1。',
  ],
  explanation: '參考解答：本月營收的順序 0、數字 40px，同一組指標之間 8px、兩組之間 32px，指標名稱 #5b6576（白底上 5.88:1）。店長要回答的是「這個月有沒有達標」，所以本月營收放在閱讀的起點，字級是其他數字的 2 倍，下面的「已達 107%」直接回答問題；其他四個指標是補充，維持較小的字級。組內 8px、兩組之間 32px，眼睛先把四張卡片讀成「銷售」與「庫存」兩塊，不必逐張讀名稱才知道哪些相關（UI03 的接近性）。#9aa3b0 只有 2.54:1，#707a8a 也只有 4.33:1：灰色讓名稱退到數字後面，但仍要讀得到。本月營收 32px、兩組之間 24px 也都通過，是比較緊湊的另一種安排。主次與分組屬於設計指引（C），2 倍是本練習為了讓分組看得出來而選的門檻；指標名稱的對比是標準（A）。最後提醒一次：控制項只移動畫面上的位置，實作時頁面原始碼也要把本月營收搬到最前面，螢幕閱讀器與鍵盤的順序才會一致。',
  fixed: { html: MONTH },
  design: {
    mode: 'advanced',
    controls: [
      { id: 'hero-order', label: '本月營收的順序（--hero-order，其他指標是 1）', target: { variable: '--hero-order' }, input: 'number', min: 0, max: 2, step: 1 },
      { id: 'hero-size', label: '本月營收的數字字級', target: { selector: '.hero .value', property: 'font-size' }, input: 'length', unit: 'px', min: 16, max: 48, step: 2 },
      { id: 'in-gap', label: '同一組指標之間', target: { selector: '.group', property: 'column-gap' }, input: 'scale', unit: 'px', values: GAPS },
      { id: 'out-gap', label: '銷售與庫存兩組之間', target: { selector: '.row', property: 'column-gap' }, input: 'scale', unit: 'px', values: GAPS },
      { id: 'label-color', label: '指標名稱的文字顏色', target: { selector: '.label', property: 'color' }, input: 'color' },
    ],
    initial: { 'hero-order': 2, 'hero-size': 20, 'in-gap': 16, 'out-gap': 16, 'label-color': '#9aa3b0' },
  },
  solution: { 'hero-order': 0, 'hero-size': 40, 'in-gap': 8, 'out-gap': 32, 'label-color': '#5b6576' },
  steps: [
    { check: 'rank', category: 'C', selectors: ['.hero .value', '.minor .value'], by: 'font-size', label: MONTH_SIZE },
    { check: 'rank', category: 'C', selectors: ['.hero', '.minor'], by: 'top', label: MONTH_FIRST },
    { check: 'grouping', category: 'C', selector: '.minor', groups: [2, 2], factor: 2, axis: 'x', label: MONTH_GROUP },
    { check: 'contrast', category: 'A', selector: '.label', every: true, label: MONTH_AA },
  ],
  mistakes: [
    { state: { 'hero-size': 40, 'in-gap': 8, 'out-gap': 32, 'label-color': '#5b6576' }, fails: MONTH_FIRST,
      why: '本月營收放大了，卻仍排在四張小卡片下面：店長打開儀表板，先讀到的是訂單數與缺貨書目，要往下找才看到最想知道的數字。' },
    { state: { 'hero-order': 0, 'in-gap': 8, 'out-gap': 32, 'label-color': '#5b6576' }, fails: MONTH_SIZE,
      why: '本月營收移到最前面了，數字卻和其他指標一樣是 20px：位置給了它第一個被讀到的機會，大小卻沒有告訴讀的人它最重要。' },
    { state: { 'hero-order': 0, 'hero-size': 40, 'in-gap': 16, 'out-gap': 24, 'label-color': '#5b6576' }, fails: MONTH_GROUP,
      why: '兩組之間 24px、組內 16px，只差 8px：四張卡片看起來仍是等距的一排，讀不出哪兩個指標是一組。' },
    { state: { 'hero-order': 0, 'hero-size': 40, 'in-gap': 8, 'out-gap': 32, 'label-color': '#707a8a' }, fails: MONTH_AA,
      why: '#707a8a 看起來已經夠深，在白色卡片上卻只有 4.33:1，還不到一般文字的 4.5:1。' },
  ],
});

// ---- the optional case-analysis part (CA1): which form answers which question ---------------------------------------
const questions: CaseScenario = {
  id: 'ui14-questions', title: '後台每天被問的八個問題',
  description: '店長、店員、客服、採購、行銷與會計對島嶼書店的後台提出的問題。每個問題要的答案不一樣：一個或很多個確切的值、一個隨時間的走向、幾個類別的高低、兩個量的關係，或是「現在怎麼樣」的一個數字。',
  cards: [
    { id: 'q-order', text: '客服接到電話：「訂單 1047 寄出了嗎？收件人寫的是誰？」' },
    { id: 'q-audit', text: '會計月底對帳：三家分店本月的營收、訂單數與退貨金額，每一個數字都要和收據逐筆核對。' },
    { id: 'q-restock', text: '採購要補貨：列出庫存低於 10 本的書，連同出版社、定價與本月銷量，一本一本決定要訂幾本。' },
    { id: 'q-trend', text: '店長問：過去 12 個月的營收是在成長、持平還是下滑？從哪個月開始轉向？' },
    { id: 'q-category', text: '店長問：八個分類裡，哪幾類明顯賣得比其他類好？' },
    { id: 'q-relation', text: '行銷想知道：店裡 300 本書的定價和銷量之間，有沒有關係？' },
    { id: 'q-target', text: '早上開店前，店長只想知道一件事：昨天的營收有沒有達到目標？' },
    { id: 'q-stockout', text: '倉庫主管每天看一眼：現在有幾本書缺貨？比昨天多還是少？' },
  ],
};
const FORMS_ANSWER: Record<string, string> = {
  'q-order': 'table', 'q-audit': 'table', 'q-restock': 'table',
  'q-trend': 'chart', 'q-category': 'chart', 'q-relation': 'chart',
  'q-target': 'kpi', 'q-stockout': 'kpi',
};
const formsExercise: CaseExercise = {
  id: 'ui14-x-forms', kind: 'classify', scenario: 'ui14-questions', title: '表格、圖還是單一 KPI',
  statement: '把八個問題，各自分到最適合回答它的呈現方式：表格、圖，或單一 KPI（一個數字加上比較的基準）。',
  items: ['q-order', 'q-audit', 'q-restock', 'q-trend', 'q-category', 'q-relation', 'q-target', 'q-stockout'],
  categories: [
    { id: 'table', label: '表格（table）' }, { id: 'chart', label: '圖（chart）' }, { id: 'kpi', label: '單一 KPI（single number）' },
  ],
  answer: FORMS_ANSWER,
  hints: [
    '先問：答案是一個或很多個要讀到的確切值、一個形狀（走向、高低、關係），還是一個「現在怎麼樣」的數字？',
    '要查或核對確切的值，用表格；要看走向、比較大小或找關係，用圖；只問一個現況，用單一數字並附上基準。',
  ],
  explanation: '表格：客服查訂單 1047、會計逐筆對帳、採購一本一本決定補貨，答案都是確切的值，要讀到每一格，或依條件篩選、排序。圖：12 個月的走向用折線圖，八個分類的高低用依大小排序的長條圖，定價與銷量的關係用散布圖（300 本書，每本一點）；這些問題要的是形狀，不是某一個值，圖上讀不出精確的數字，卻一眼看得出轉折與高低。單一 KPI：昨天的營收有沒有達標、現在缺貨幾本，只有一個答案，附上目標或前一天的數字當基準才知道好壞。同一份資料常常三種都會用到：儀表板上放單一數字與圖，點進去是表格。',
  mistakes: [
    { answer: { ...FORMS_ANSWER, 'q-trend': 'table' }, rule: 'classify.category', why: '12 個月的營收都在表格裡，但要讀完 12 個數字、在腦中比較才看得出走向；折線圖把走向畫成形狀，轉折一眼可見。表格適合查確切的值，不適合看形狀。' },
    { answer: { ...FORMS_ANSWER, 'q-target': 'chart' }, rule: 'classify.category', why: '問題只有一個數字和一個目標。畫一張圖多了不需要的歷史，店長還要自己找昨天那一點；一個大數字加上目標與達成率，最快回答。' },
    { answer: { ...FORMS_ANSWER, 'q-audit': 'chart' }, rule: 'classify.category', why: '對帳要的是確切的數字：長條圖只讀得出大約的高低，沒辦法和收據逐筆核對。' },
  ],
};

export const UI14: LessonContent = {
  lessonId: 'UI14',
  motivation: '島嶼書店的後台有一張從試算表匯出的庫存表：每一欄都置中，數字有三位、有四位，上下對不齊；下單時間是一行淺灰色的小字；每天打開的儀表板上，五個指標一樣大，最重要的本月營收排在最後。資料都在，卻要花很多力氣才比得出來。這一課把資料密集的畫面當成設計問題：用對齊與等寬數字讓欄位可以比較，依使用的人選擇列高，讓次要文字仍然讀得到，排出儀表板的主次，並判斷一個問題該用表格、圖還是一個數字回答。學完後你能把一份雜亂的報表重新設計成可以快速比較的表格與儀表板。練習以控制項作答；進階的題目也可以直接修改產生的 CSS。',
  sections: [
    {
      id: 'ui14-align', title: '表格是拿來比較的：文字靠左、數字靠右',
      blocks: [
        { type: 'p', text: '資料密集介面（data-dense interface）是在一個畫面裡放很多資料，讓人比較、找出例外的介面：島嶼書店後台的庫存表、訂單表，以及每天打開的儀表板（dashboard）。使用者很少從頭讀到尾，而是掃讀（scanning）：沿著一欄往下找最大的數字，沿著一列往右讀完一筆訂單。所以設計的目標不是把資料塞進畫面，而是讓眼睛走的路短、比較的時候不出錯。這一課接著 UI05 的格線與對齊：表格的每一欄，就是一條讓眼睛往下走的對齊線。' },
        { type: 'p', text: '第一個決定是每一欄怎麼對齊。文字從左邊開始讀，所以文字欄靠左：每一列的開頭在同一條線上，往下掃時眼睛不必左右跳。數字欄裝的是拿來比大小的量，靠右時個位、十位、百位落在同一條直線上：位數多的數字往左伸得比較長，1,284 和 96 差了一個數量級，往下一掃就看得出來。' },
        { type: 'example', id: 'ui14-sales' },
        { type: 'p', text: '範例的三個數字欄都靠右，並且用了等寬數字（tabular figures）：每一個數字字元一樣寬。很多介面字型預設的是比例數字（proportional figures），1 比 0 窄，在一段文字裡比較自然；放進表格，兩個同樣是四位數的數字長度不同，靠右之後個位數對齊了，十位以上卻沒有。`font-variant-numeric: tabular-nums` 要求字型改用等寬的數字字形。也有字型預設就是等寬數字；明確寫出來，換字型時對齊也不會跑掉（前提是字型有等寬數字的字形）。在範例裡把數字切回「字型預設」，再把對齊改成置中或靠左，看看哪幾種組合還比得出大小。' },
        { type: 'list', items: [
          '欄位標題跟著自己那一欄對齊：數字欄的標題也靠右，讀的人才知道標題管的是哪一欄。',
          '同一欄的小數位數一致：2.5% 和 12.0% 都寫到小數第一位，靠右時小數點才會對齊。',
          '單位寫在欄位標題，例如「營收（NT$）」，不在每一格重複，數字欄裡只剩數字。',
          '千分位的逗號把長數字分段，一眼讀得出是幾萬還是幾十萬。',
          '代碼不是量：訂單編號、電話、郵遞區號由數字組成，卻沒有人拿來比大小，可以和文字一樣靠左。',
        ] },
        { type: 'p', text: '這一課的面板有兩種模式。中階（intermediate）只用控制項，產生的 CSS 每一條宣告上面都有註解，寫著它來自哪個控制項，讀懂這份 CSS 是題目的一部分；對齊與數字字形不是面板能直接設定的屬性，所以控制項設的是 `:root` 上的 token（例如 `--num-align`），表格自己的樣式以 `var(--num-align)` 讀它。進階（advanced）可以用控制項，也可以直接修改產生的 CSS；修改之後控制項會停用，不會從你寫的 CSS 反推回控制項。兩種作答方式都接受，檢查只看頁面畫出來的結果。' },
        { type: 'callout', tone: 'note', title: '本課的表格規範（B）', text: '「數字欄靠右並使用等寬數字，文字欄靠左」是本課的表格規範，屬於【本課規範】（B）的設計限制，不是任何標準的強制要求；許多團隊採用同樣的做法，是因為它直接支援比較。只有一個數字的卡片、或只有幾個字的狀態欄，置中也說得過去，那裡沒有要上下比較的位數。練習裡這三項用的是一般的樣式檢查，訊息沒有分類的開頭，它們同樣是本課規範。' },
      ],
    },
    {
      id: 'ui14-density', title: '資訊密度：列高、表頭與灰色小字',
      blocks: [
        { type: 'p', text: '資訊密度（information density）是一個畫面裡放了多少資料。密度高，一個畫面比得多，每一筆卻比較難分辨；密度低，每一筆都清楚，卻要一直捲動。沒有哪一種一定對，要看使用的人與任務。島嶼書店的店員每天在後台比對幾十筆待出貨訂單，一個畫面多看幾列就少捲幾次；會員一個月看一次自己的訂單，寬鬆的列比較好讀，在手機上也比較好點。所以本課為列高設了兩個範圍：' },
        { type: 'table', head: ['密度', '本課的列高範圍', '適合的情境（例子）'], rows: [
          ['密集（dense）', '32–40px', '每天大量比對的後台與報表、需要一次看到很多列的監看畫面'],
          ['舒適（comfortable）', '44–56px', '偶爾查看的清單、要用手指點選的列、第一次使用的人'],
        ] },
        { type: 'p', text: '這兩個範圍是本課的設計限制（【本課規範】，B），沒有任何標準規定表格的列高。列高也和字級、行高綁在一起：14px 的字、20px 的行高，上下內距各 6–9px，再加上 1px 的分隔線，就落在 32–40px。也有產品讓使用者自己切換兩種密度，這同樣是常見的做法。' },
        { type: 'example', id: 'ui14-density-pair' },
        { type: 'p', text: '表頭（table header）要和內容分得出來，讀的人才知道哪一列是欄位名稱、哪一列是資料。常見的線索有三種：字重（表頭用粗體）、線（表頭下方一條比分隔線粗的線）與底色（表頭一塊淺色的底）。範例的兩張表三種都用了；通常一兩種就夠，重點是表頭不能和第一列資料長得一樣。列與列之間用細線或斑馬紋（zebra striping，雙數列加一層淺色底）幫助眼睛橫向讀完一列；兩者擇一即可，同時使用會讓畫面多出很多線條。' },
        { type: 'p', text: '密集的表格常把次要資訊（下單時間、作者、更新時間）做成小一號的灰字，讓主要資訊突出。次要不等於可以看不清楚：WCAG 1.4.3 對比（最低）（Contrast (Minimum)，AA 級）要求一般文字與背景至少 4.5:1、大型文字（至少 24px，或約 18.66px 以上的粗體）至少 3:1，它不看文字是不是次要資訊。灰字還要在它出現的每一種底色上都達標：#6b7585 在白色上是 4.65:1，在 #dfe5ec 的斑馬紋上只剩 3.67:1，所以練習的檢查會逐列量。對比率怎麼算，UI10 會完整地教；這一課直接使用檢查量到的結果。' },
        { type: 'callout', tone: 'warning', title: '淺灰色的小字：看起來精緻，卻讀不到', text: 'WCAG 沒有規定最小字級，所以「次要文字至少 12px」不是標準，而是本課設的下限（B）；對比才是標準（A）。字越小、筆畫越細，越需要足夠的對比，而淺灰色正好把對比拿掉。檢查回報灰字不達標時，先把灰色調深，或把它所在的底色調淺；不要想用放大字級來換取 3:1 的門檻：大型文字要到 24px（粗體約 18.66px）以上，在密集的表格裡並不實際。' },
      ],
    },
    {
      id: 'ui14-dashboard', title: '儀表板的層級：主要指標最大、最前',
      blocks: [
        { type: 'p', text: '儀表板把好幾個指標放在同一個畫面，讓人一眼掌握現況。其中最常被問的那一個，就是畫面的主要指標，常稱為關鍵績效指標（KPI, key performance indicator）。島嶼書店的店長每天打開「今日營運」，第一個問題是：今天的營收有沒有達標？' },
        { type: 'p', text: '主要指標要最大、最前：用 UI02 的層級線索，字級最大，位置在閱讀動線的起點（橫排的中文介面是左上角，手機上是最上面）。只放一個數字還不夠，數字要有比較的基準才有意義：目標、上個月或去年同期。「NT$ 48,620」說不出好壞，「目標 NT$ 45,000，已達 108%」才回答了問題。' },
        { type: 'p', text: '其他指標依關係分組。UI03 的接近性（proximity）在這裡同樣適用：銷售的指標（訂單數、平均客單價）靠在一起，庫存的指標（缺貨書目、需補貨冊數）靠在一起，兩組之間的距離明顯大於組內；UI04 的「內小外大」就是這個原則的間距版本。' },
        { type: 'example', id: 'ui14-today' },
        { type: 'p', text: '範例是手機寬度的版面：卡片由上往下排，主要指標在最上面，兩組各兩張。寬螢幕的儀表板常把主要指標放在最上面或左上角、佔比較大的面積，其他指標排成一列；第三個練習就是這樣的版面。' },
        { type: 'list', items: [
          '一個畫面一個主角：每個指標都放大，等於沒有主角。',
          '每個數字附上基準：目標、前期或趨勢，讓人不必記得上個月是多少。',
          '少放：這個畫面的問題用不到的指標，移到下一層的頁面。',
          '指標的名稱可以退到次要的位置，但和表格的灰字一樣，要達到 AA。',
        ] },
        { type: 'callout', tone: 'note', title: '層級與分組是設計指引（C）', text: '主要指標最大最前、相關指標靠近，在檢查上都是【設計指引】（C）：它們提醒常見而有效的做法，不是唯一正確的設計。例如倉庫的監看畫面可能沒有固定的主角，而是讓出了狀況的那一項自動變得最醒目；層級隨資料改變，原則仍是同一個：最需要注意的最先被看到。' },
        { type: 'callout', tone: 'warning', title: '畫面的順序和原始碼的順序要一致', text: '第三個練習用一個控制項把本月營收移到最前面，只改變它在畫面上的位置，頁面原始碼裡它仍在最後。螢幕閱讀器朗讀、鍵盤移動焦點都依原始碼的順序，看到的和聽到的會不一致（UI02 談過同一件事）。這個控制項代替的是「在設計稿裡把區塊往上拖」；交給工程實作時，要說明原始碼也要移到同一個位置。' },
      ],
    },
    {
      id: 'ui14-forms', title: '表格、圖，還是一個數字',
      blocks: [
        { type: 'p', text: '同一份資料可以做成表格、圖或單一數字，選哪一種要看問題。表格（table）適合查詢與核對確切的值：找到某一列、讀出某一格，或逐筆比對很多個屬性。圖（chart）適合看形狀：隨時間的走向、幾個類別的高低、兩個量的關係；圖上讀不出精確的值，卻一眼看得出誰高誰低、從哪裡開始轉彎。單一數字適合回答「現在怎麼樣」：今天的營收、現在缺貨幾本，配上目標或前期當基準。' },
        { type: 'table', head: ['問題的樣子', '適合的呈現', '為什麼'], rows: [
          ['查某一筆、核對確切的值', '表格', '讀得到精確的數字與文字，可以搜尋、篩選、排序'],
          ['隨時間的走向、什麼時候轉向', '折線圖（line chart）', '形狀比一串數字更快被看出'],
          ['幾個類別誰高誰低', '長條圖（bar chart），依大小排序', '比較長度比讀數字快，排序讓名次一目了然'],
          ['兩個量有沒有關係', '散布圖（scatter plot）', '每一筆資料是一點，關係表現成點的分布'],
          ['現在的狀態', '單一數字加上基準', '只有一個答案，附上目標或前期才知道好壞'],
        ] },
        { type: 'example', id: 'ui14-questions' },
        { type: 'p', text: '這八個問題在練習區有一個分類練習。分類時注意問題要的是「確切的值」還是「形狀」：同樣是營收，「三家分店本月的營收各多少，要對帳」要表格，「過去 12 個月的營收在成長嗎」要圖。這種判斷沒有頁面上的檢查量得出來，所以用分類練習與測驗處理。' },
        { type: 'callout', tone: 'tip', title: '圖與表格常常一起出現', text: '儀表板上常見的做法是圖在上、表格在下：先用圖看出異常的地方，再到表格查那幾筆的確切值。圖也要讓看不到它的人拿得到資訊：標題直接說出結論（「營收連續三個月成長」），或提供同一份資料的表格。' },
      ],
    },
    {
      id: 'ui14-narrow', title: '窄螢幕上的表格',
      blocks: [
        { type: 'p', text: '五欄的表格放不進手機的寬度時，有兩種常見的做法。第一種是表格維持原本的欄與列，在自己的區域裡左右捲動：欄與列的對齊保住了，仍然可以上下、左右比較。第二種是重排成一疊卡片（stacked layout）：每一列變成一張卡片，欄位名稱寫在每一個值旁邊，不必左右捲動；代價是不同列之間很難比較，因為同一欄的數字不再排在一條線上。' },
        { type: 'p', text: '選哪一種，看資料怎麼被使用：要橫向、直向比較的報表（分店比較、庫存表），選在區域裡捲動；每一筆自成一件事、很少互相比較的清單（我的訂單、通知），重排成卡片比較自然。' },
        { type: 'p', text: '無論哪一種，頁面本身都不應該左右捲動。WCAG 1.4.10 重排（Reflow，AA 級）要求直向捲動的內容在寬度相當於 320 CSS px 時，不必再左右捲動也能使用，不失去資訊或功能；例外是使用或意義上需要二維版面的內容，資料表格正是這一類。所以表格可以在自己的區域裡左右捲動，標題、說明與按鈕仍要跟著寬度重排。' },
        { type: 'example', id: 'ui14-branches' },
        { type: 'p', text: '範例在 320px 寬時，外框和視窗一樣寬，裡面的表格維持 520px，多出來的 200px 在外框裡捲動。外框有名稱（指向表格標題），也可以用 Tab 聚焦，用鍵盤的人才捲得動。把控制項切到「不處理」，整個頁面就可以左右捲動：捲去看右邊的欄位時，標題與說明也跟著被捲走。這種外框的寫法屬於網頁與應用開發群島；設計上要決定的是哪些表格需要保住欄與列、哪些可以重排，以及區域的名稱怎麼說。' },
        { type: 'callout', tone: 'note', title: '窄螢幕還能做的取捨', text: '也可以把次要欄位收起來，在詳細頁提供完整資料；或讓第一欄（分店名稱、書名）固定不動，其他欄位捲動，比較時不會忘記這一列是誰。每一種做法都要確認：收起來的資料仍然拿得到，鍵盤也能操作。' },
      ],
    },
    {
      id: 'ui14-review', title: '把一份雜亂的報表重新設計',
      blocks: [
        { type: 'p', text: '接手一份雜亂的報表（每一欄都置中、數字有的有逗號有的沒有、灰字淺得看不清楚、所有指標一樣大），照下面的順序看一遍：' },
        { type: 'list', ordered: true, items: [
          '先問問題：這個畫面要回答誰的哪幾個問題？每個問題適合表格、圖，還是一個數字？',
          '對齊：文字欄靠左；數字欄靠右、使用等寬數字，標題跟著欄對齊，小數位數一致。',
          '密度：看使用的人與頻率，選密集或舒適的列高；表頭要和內容分得出來。',
          '可讀：每一段文字，包括灰色的次要文字，在它出現的每一種底色上都達到 AA。',
          '層級：儀表板的主要指標最大、最前，附上基準；相關的指標靠在一起。',
          '窄螢幕：要比較的表格在自己的區域裡捲動，頁面不左右捲動；不需要比較的清單可以重排。',
        ] },
        { type: 'p', text: '練習的檢查會替你量其中量得到的部分，失敗訊息的開頭說明它屬於哪一種要求：【標準】（A）是 WCAG 的對比；【本課規範】（B）是本課的列高範圍與次要文字的字級下限；【設計指引】（C）是主次與分組，包括表頭比內容重、主要指標最大最前，提醒常見的做法，不代表唯一正確的設計。表格對齊與數字字形用的是一般的樣式檢查，沒有分類的開頭，它們是本課規範。' },
        { type: 'callout', tone: 'tip', title: '通過檢查是必要條件，不是證明', text: '所有檢查都通過，報表仍可能回答錯的問題：一張對齊完美的表格，如果店長要的是走向，他還是得自己在腦中畫圖。檢查量得到對齊、列高、對比與主次；問題該用哪一種呈現、哪個指標是主角、哪些欄位可以收起來，仍是設計的判斷，要回到使用的人與他們的問題。' },
      ],
    },
  ],
  examples: [],
  exercises: [],
  quiz: [
    {
      id: 'ui14-q1', prompt: '島嶼書店庫存表的「本月銷量」一欄是 1,284、96、412、1,105。本課要求數字欄靠右，主要的理由是什麼？',
      options: [
        '依 WCAG 的規定，表格裡的數字必須靠右',
        '靠右讓個位、十位、百位落在同一條直線上，往下一掃就比得出位數與大小',
        '靠右可以讓欄寬變窄，一個畫面放進更多欄',
        '數字靠右只是習慣，和比較的速度無關',
      ],
      answer: 1,
      explanation: '靠右時位數多的數字往左伸得比較長，1,284 和 96 差了一個數量級，一眼就看得出來；置中或靠左時，個位數散在不同的位置，要逐一讀完才比得出來。WCAG 沒有規定數字的對齊，這是本課的表格規範（B）；對齊方式也不會改變欄寬。',
    },
    {
      id: 'ui14-q2', prompt: '設計師已經把數字欄設成靠右，卻發現同樣是四位數的 1,111 和 8,888 長度不同，百位與千位上下對不齊。最可能的原因與修法是？',
      options: [
        '欄寬太窄，把欄位加寬就會對齊',
        '兩個數字的顏色不同，改成同一個顏色',
        '靠右不適合數字，要改成置中',
        '字型用的是比例數字，1 比 8 窄；改用等寬數字（tabular-nums），讓每個數字字元一樣寬',
      ],
      answer: 3,
      explanation: '比例數字（proportional figures）讓每個數字有自己的寬度，在一段文字裡比較自然，在表格裡卻讓同樣位數的數字長短不一。等寬數字（tabular figures）每個字元一樣寬，靠右之後每一位都對齊。加寬欄位、改顏色都不會改變字元的寬度；置中只會讓位數更散。',
    },
    {
      id: 'ui14-q3', prompt: '一張訂單表有「收件人」「訂單編號」「金額」三欄。哪一種對齊最符合本課的做法與理由？',
      options: [
        '收件人與訂單編號靠左、金額靠右：訂單編號雖然由數字組成，卻是代碼，不拿來比大小',
        '三欄都靠右，整張表看起來一致',
        '三欄都置中，左右最平衡',
        '收件人靠左，訂單編號與金額都靠右，因為兩欄都是數字',
      ],
      answer: 0,
      explanation: '靠右是為了比較量的大小；訂單編號、電話、郵遞區號是代碼，沒有人會比 1047 和 1051 哪一個大，靠左讓它和其他文字一樣從同一條線開始讀。全部靠右或全部置中看似一致，卻讓長短不一的文字每一列的起點都不同，掃讀時眼睛要不斷重新找開頭。',
    },
    {
      id: 'ui14-q4', prompt: '關於表格的列高，哪一個說法最符合本課？',
      options: [
        '列高有國際標準，所有表格都要用 48px',
        '列高越小越好：同一個畫面放得越多，效率越高',
        '列高沒有標準：每天大量比對的後台用密集的列高，偶爾查看的清單用舒適的列高；本課的 32–40px 與 44–56px 是本課設定的範圍',
        '列高只影響美觀，和讀錯列無關',
      ],
      answer: 2,
      explanation: '列高是密度的取捨：密集讓一個畫面比得更多，舒適讓每一列更好讀、更好點。沒有任何標準規定列高，本課的兩個範圍是本課規範（B）。列高太小時，眼睛從一列的左邊讀到右邊容易滑到隔壁一列，所以「越小越好」也不對。',
    },
    {
      id: 'ui14-q5', prompt: '儀表板卡片上的指標名稱是 12px、一般字重的 #707a8a，放在白色的卡片上，對比是 4.33:1。下列哪一句正確？',
      options: [
        'WCAG 規定文字至少 14px，所以 12px 本身就不通過',
        '指標名稱只是次要資訊，不需要符合對比的要求',
        '4.33 已經很接近 4.5，可以算通過',
        '它是一般大小的文字，WCAG 1.4.3 的 AA 需要至少 4.5:1，所以不通過；WCAG 本身沒有規定最小字級',
      ],
      answer: 3,
      explanation: 'WCAG 1.4.3 對一般文字要求至少 4.5:1，不看文字是不是次要資訊，門檻也沒有「接近就算」：4.33 就是不到 4.5。大型文字（至少 24px，或約 18.66px 以上的粗體）才適用 3:1。WCAG 沒有最小字級的規定，本課的 12px 下限是本課規範（B）。把顏色調深到例如 #5b6576（5.88:1）就通過了。',
    },
    {
      id: 'ui14-q6', prompt: '店長每天打開「本月概況」儀表板，第一個問題是「這個月的營收有沒有達標？」。哪一種安排最符合本課的設計指引？',
      options: [
        '所有指標一樣大，依資料表的順序排，才不會偏重哪一個',
        '本月營收的數字最大、放在最前面，旁邊附上目標與達成率；其他指標小一些，相關的靠在一起',
        '把本月營收放在最後，讓店長看完所有細節再看到結論',
        '每一個指標都放大加粗，讓每個數字都一樣醒目',
      ],
      answer: 1,
      explanation: '主要指標最大、最前，回答的是畫面最常被問的問題；附上目標，數字才說得出好壞。所有指標一樣大或全部放大，等於沒有主角；放在最後則要先讀完次要的資訊。這是設計指引（C）：監看異常的畫面可能讓出狀況的那一項變得最醒目，原則仍是最需要注意的最先被看到。',
    },
    {
      id: 'ui14-q7', prompt: '客服接到電話：「我的訂單 1047 寄出了嗎？」他在後台用哪一種呈現最快找到答案？',
      options: [
        '可以搜尋、排序的訂單表格，找到 1047 那一列讀出狀態',
        '過去一年每月訂單數的折線圖',
        '各種訂單狀態所占比例的圓餅圖',
        '今天的訂單總數（單一 KPI）',
      ],
      answer: 0,
      explanation: '這個問題要的是一筆資料的確切值，表格可以搜尋、排序，直接讀出那一格。折線圖與圓餅圖回答的是走向與比例，看不到某一筆訂單；單一 KPI 只有今天的總數。圖適合看形狀，單一數字適合回答現況，查詢確切的值要用表格。',
    },
    {
      id: 'ui14-q8', prompt: '在 320px 寬的手機上，一張五欄的分店比較表放不下。依 WCAG 1.4.10 重排（Reflow）與本課的建議，哪一種做法最合適？',
      options: [
        '把整個頁面固定成 600px 寬，讓使用者左右捲動整頁',
        '把字級縮小到 9px，讓五欄擠進 320px',
        '表格維持原本的欄與列，在自己有名稱、可以聚焦的區域裡左右捲動；頁面其他部分照常重排',
        '把表格做成一張圖片，縮小到螢幕的寬度',
      ],
      answer: 2,
      explanation: 'WCAG 1.4.10 要求直向捲動的內容在 320 CSS px 寬時不必再左右捲動也能使用，但需要二維版面的內容例外，資料表格就是一例；所以表格可以在自己的區域裡捲動，頁面其他部分仍要重排。整頁固定 600px 讓每一行說明都要左右捲動；9px 的字難以閱讀；圖片裡的文字不能放大重排，螢幕閱讀器也讀不到。',
    },
  ],
  webCode: {
    modes: ['intermediate', 'advanced'],
    examples: [sales, densityPair, today, branches],
    exercises: [exStock, exOrders, exMonth],
  },
  cases: { scenarios: [questions], exercises: [formsExercise] },
};
