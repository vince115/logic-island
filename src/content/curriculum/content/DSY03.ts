import type { CaseScenario } from '@/lib/case/types';
import { designExample, designExercise } from '@/lib/webcode/controls';
import type { WebControl, WebExample } from '@/lib/webcode/lesson';
import type { LessonContent } from '../schema';

/*
 * DSY03 Token 分層：基礎、語意、元件 (DSY-1). An intermediate lesson of the design-systems island (設計系統島). The
 * running example is 島嶼生活集團's design system 潮汐 (Tide) as 島嶼書店 moves from a flat token list (`--primary`,
 * `--cart-button`… each with #1e5bb8 written in) to three tiers: base tokens (a palette and a spacing scale with no
 * meaning), semantic tokens (a purpose, pointing at a base token) and component tokens (one component's knobs, pointing at
 * a semantic token; 潮汐's spacing has no semantic tier, so a component's spacing points at the scale). The core of the
 * lesson is the alias itself, set with W18d's token control (`input: 'token'`, which writes var(--name)).
 * A reference and a hard-coded copy look the same, so a check never reads the CSS: each page has a demo tool whose own
 * script.js changes one base token (--blue-700, as an inline style on <html>, which wins over every :root rule) and, on
 * the intermediate page, re-points one semantic token (--color-action to var(--blue-900)); a `style` check then reads the
 * component. A component on the old flat token (`--primary`, the same hex) fails after the first click, one pointing
 * straight at the base token fails after the second. Text contrast is a standard (A, WCAG 1.4.3 AA); the same button
 * background and the 4px spacing scale are this lesson's rules (B). Pages: a plain side-by-side page (flat against tiers)
 * and two panel examples (the chain, beginner; a component spacing token, intermediate); exercises: a beginner panel (a
 * semantic alias and a component rule) and an intermediate one (the chain of three tokens, read in the annotated CSS).
 * Case analysis (CA1 classify): 潮汐's token list sorted into tiers (with leftovers to tidy), and eight new requests
 * placed in a tier. Themes and brands are DSY04's (one pointer). Colours and values are illustrative.
 */

// ---- shared values ---------------------------------------------------------------------------------------------------
/** The brand blue 700 before and after the demo tool's palette adjustment, and blue 900 (where the semantic re-point goes). */
const BLUE_700 = '#1e5bb8';
const BLUE_700_NEW = '#174a96';
const BLUE_900 = '#0f2c57';

/** A panel page: its own styles first, then style.css (the panel's CSS applies last), then script.js (the demo tool) if it has one. */
const page = (title: string, style: string, body: string, script = true) => `<!DOCTYPE html>
<html lang="zh-Hant">
<head>
  <title>${title}｜島嶼書店</title>
  <style>
${style}
  </style>
  <link rel="stylesheet" href="style.css">
</head>
<body>
${body}${script ? '\n  <script src="script.js"></script>' : ''}
</body>
</html>`;

/** The demo tool's look: plainly not part of the shop (a dashed box, fixed colours that no token reaches). */
const TOOLS_CSS = `    .tools { max-width: 340px; margin: 16px 0 0; padding: 8px 12px; border: 1px dashed #5b6472; font-size: 14px; color: #23282f; background-color: #ffffff; }
    .tools p { margin: 0 0 8px; }
    .tools button { margin: 0 8px 8px 0; padding: 4px 12px; border: 1px solid #5b6472; border-radius: 6px; background-color: #ffffff; color: #23282f; font-family: inherit; font-size: 14px; }
    .tools .log { margin: 0; min-height: 20px; }`;

/** The demo tool's palette adjustment: one base token, as an inline style on <html>. */
const REBRAND_JS = `// 示範工具：模擬品牌小組調整色階。只改一個基礎 token（--blue-700），
// 寫在 <html> 的行內樣式，所以會蓋過頁面 :root 裡的值
const log = document.querySelector('.log');
document.getElementById('rebrand').addEventListener('click', () => {
  document.documentElement.style.setProperty('--blue-700', '${BLUE_700_NEW}');
  log.textContent = '品牌藍 700 從 ${BLUE_700} 調整為 ${BLUE_700_NEW}。';
});`;

// ---- example 1: a flat list against three tiers (a plain page) --------------------------------------------------------
const FLAT_HTML = `<div class="cols">
  <section class="col flat">
    <h2>扁平清單</h2>
    <p class="note">每個 token 各自寫死 ${BLUE_700}</p>
    <button class="buy" type="button">加入購物車</button>
    <a class="more" href="#author">看同作者的書</a>
  </section>
  <section class="col tiered">
    <h2>三層 token</h2>
    <p class="note">元件 → 語意 → 基礎</p>
    <button class="buy" type="button">加入購物車</button>
    <a class="more" href="#author">看同作者的書</a>
  </section>
</div>
<div class="tools">
  <p>示範工具（不是書店頁面的一部分）</p>
  <button id="rebrand" type="button">調整品牌色階</button>
  <p class="log" role="status"></p>
</div>`;
const FLAT_CSS = `:root {
  /* 扁平清單：每個用途各自寫一次色碼 */
  --cart-button: ${BLUE_700};
  --link-blue: ${BLUE_700};
  /* 三層 token：基礎 → 語意 → 元件 */
  --blue-700: ${BLUE_700};
  --gray-0: #ffffff;
  --color-action: var(--blue-700);
  --color-action-text: var(--gray-0);
  --button-bg: var(--color-action);
  --button-text: var(--color-action-text);
}
body { margin: 0; padding: 16px; font-family: sans-serif; color: #23282f; background-color: #ffffff; }
.cols { display: flex; flex-wrap: wrap; gap: 16px; }
.col { width: 220px; padding: 12px; border: 1px solid #d4d8dd; border-radius: 8px; }
.col h2 { margin: 0 0 4px; font-size: 16px; }
.note { margin: 0 0 12px; font-size: 14px; }
.buy { display: block; margin: 0 0 8px; padding: 8px 16px; border: 0; border-radius: 6px; font-family: inherit; font-size: 16px; }
.more { font-size: 16px; }
.flat .buy { background-color: var(--cart-button); color: #ffffff; }
.flat .more { color: var(--link-blue); }
.tiered .buy { background-color: var(--button-bg); color: var(--button-text); }
.tiered .more { color: var(--color-action); }
${TOOLS_CSS.replace(/^ {4}/gm, '')}`;

const flatVsTiers: WebExample = {
  id: 'dsy03-flat', title: '同一次改版：扁平清單與三層 token',
  description: '左欄用舊的扁平清單：按鈕讀 `--cart-button`、連結讀 `--link-blue`，兩個 token 各自寫死 #1e5bb8。右欄用三層 token：按鈕讀 `--button-bg`，它指向 `--color-action`，再指向基礎 token `--blue-700`。改版前兩欄一模一樣。按下示範工具的「調整品牌色階」：它的指令稿只改 `--blue-700`，看哪一欄跟著變。',
  files: { html: FLAT_HTML, css: FLAT_CSS, js: REBRAND_JS },
  observe: [
    { check: 'style', selector: '.flat .buy', property: 'background-color', value: BLUE_700, label: '改版前：扁平清單的按鈕是 #1e5bb8' },
    { check: 'style', selector: '.tiered .buy', property: 'background-color', value: BLUE_700, label: '改版前：三層 token 的按鈕也是 #1e5bb8，看不出差別' },
    { do: 'click', selector: '#rebrand' },
    { check: 'style', selector: '.tiered .buy', property: 'background-color', value: BLUE_700_NEW, label: '只改了 --blue-700，三層 token 的按鈕跟著變成 #174a96' },
    { check: 'style', selector: '.tiered .more', property: 'color', value: BLUE_700_NEW, label: '三層 token 的連結也一起變：它讀的是同一個 --color-action' },
    { check: 'style', selector: '.flat .buy', property: 'background-color', value: BLUE_700, label: '扁平清單的按鈕還停在 #1e5bb8：要回頭改 --cart-button' },
    { check: 'style', selector: '.flat .more', property: 'color', value: BLUE_700, label: '扁平清單的連結也還是舊的藍：還要再改 --link-blue' },
  ],
};

// ---- example 2: the chain, with a token control (beginner panel) -------------------------------------------------------
const CHAIN_PAGE = page('海風的筆記', `    :root {
      /* 基礎 token：潮汐的色票，只說是什麼顏色 */
      --blue-500: #4580d9; --blue-700: ${BLUE_700}; --blue-900: ${BLUE_900};
      --gray-0: #ffffff; --gray-300: #d4d8dd; --gray-900: #23282f;
      /* 語意 token：說用途 */
      --color-text: var(--gray-900); --color-surface: var(--gray-0); --color-border: var(--gray-300); --color-action-text: var(--gray-0);
      /* 元件 token：按鈕的旋鈕 */
      --button-bg: var(--color-action); --button-text: var(--color-action-text);
    }
    body { margin: 0; padding: 16px; font-family: sans-serif; color: var(--color-text); background-color: var(--color-surface); }
    .card { max-width: 340px; padding: 16px; border: 1px solid var(--color-border); border-radius: 8px; }
    .title { margin: 0 0 4px; font-size: 18px; }
    .meta { margin: 0 0 12px; font-size: 14px; }
    .buy { display: block; margin: 0 0 8px; padding: 8px 16px; border: 0; border-radius: 6px; background-color: var(--button-bg); color: var(--button-text); font-family: inherit; font-size: 16px; }
    .more { font-size: 16px; color: var(--color-action); }
${TOOLS_CSS}`, `  <article class="card">
    <h1 class="title">海風的筆記</h1>
    <p class="meta">林小島 著・NT$ 320</p>
    <button class="buy" type="button">加入購物車</button>
    <a class="more" href="#author">看同作者的書</a>
  </article>
  <div class="tools">
    <p>示範工具（不是書店頁面的一部分）</p>
    <button id="rebrand" type="button">調整品牌色階</button>
    <p class="log" role="status"></p>
  </div>`);

const chainAction: WebControl = { id: 'action', label: '主要動作色（--color-action）', target: { variable: '--color-action' }, input: 'token',
  values: ['--blue-500', '--blue-700', '--blue-900'], names: ['基礎：藍 500', '基礎：藍 700', '基礎：藍 900'] };

const chain = designExample({
  id: 'dsy03-chain', title: '別名的鏈：按鈕 → 主要動作色 → 藍 700',
  description: '書卡的按鈕讀元件 token `--button-bg`，它在頁面的樣式裡指向語意 token `--color-action`；連結直接讀 `--color-action`。面板只有一個 token 選單：主要動作色指向哪一格基礎色階。現在選的是藍 700，產生的 CSS 是 `--color-action: var(--blue-700);`。試著改指向藍 900：按鈕與連結一起變深。再按示範工具的「調整品牌色階」，它只改 `--blue-700`：只有在主要動作色指向藍 700 時，畫面才會跟著變。',
  files: { html: CHAIN_PAGE, js: REBRAND_JS },
  design: { mode: 'beginner', controls: [chainAction], initial: { action: '--blue-700' } },
  observe: [
    { check: 'style', selector: '.buy', property: 'background-color', value: BLUE_700, label: '按鈕的底色：--button-bg → --color-action → --blue-700，算出來是 #1e5bb8' },
    { check: 'style', selector: '.more', property: 'color', value: BLUE_700, label: '連結直接讀 --color-action，也是 #1e5bb8' },
    { do: 'click', selector: '#rebrand' },
    { check: 'style', selector: '.buy', property: 'background-color', value: BLUE_700_NEW, label: '調整品牌色階（只改 --blue-700）之後，按鈕沿著鏈變成 #174a96' },
    { check: 'style', selector: '.more', property: 'color', value: BLUE_700_NEW, label: '連結也一起變：改一個基礎 token，用到它的元件都跟著變' },
    { check: 'contrast', category: 'A', selector: '.buy', label: '調整之後，按鈕的白字仍達到 AA（WCAG 1.4.3，一般文字 4.5:1）' },
  ],
});

// ---- example 3: a component token for spacing (intermediate panel) -----------------------------------------------------
const SPACING_PAGE = page('本週新書', `    :root {
      /* 基礎 token：潮汐的間距尺度（4px 一格）與色票 */
      --space-2: 8px; --space-4: 16px; --space-6: 24px;
      --gray-0: #ffffff; --gray-300: #d4d8dd; --gray-900: #23282f;
      /* 語意 token */
      --color-text: var(--gray-900); --color-surface: var(--gray-0); --color-border: var(--gray-300);
    }
    body { margin: 0; padding: 16px; font-family: sans-serif; color: var(--color-text); background-color: var(--color-surface); }
    h1 { margin: 0 0 12px; font-size: 20px; }
    .list { display: grid; gap: var(--space-4); max-width: 340px; }
    .card { padding: var(--card-padding); border: 1px solid var(--color-border); border-radius: 8px; }
    .card h2 { margin: 0 0 4px; font-size: 16px; }
    .card p { margin: 0; font-size: 14px; }`, `  <h1>本週新書</h1>
  <div class="list">
    <article class="card"><h2>燈塔看守人</h2><p>NT$ 360</p></article>
    <article class="card"><h2>潮間帶觀察手記</h2><p>NT$ 420</p></article>
  </div>`, false);

const cardPadding: WebControl = { id: 'card-padding', label: '卡片的內距（--card-padding）', target: { variable: '--card-padding' }, input: 'token',
  values: ['--space-2', '--space-4', '--space-6'], names: ['間距 2（8px）', '間距 4（16px）', '間距 6（24px）'] };

const spacing = designExample({
  id: 'dsy03-card-padding', title: '元件 token：卡片自己的內距',
  description: '兩張書卡的內距讀元件 token `--card-padding`，它指向間距尺度的 `--space-4`；卡片之間的距離直接用 `--space-4`。兩者現在都是 16px，卻是兩個決定。這個範例是中階模式：右邊產生的 CSS 在宣告上面用註解寫出控制項的名稱。把卡片的內距改指向間距 6，只有卡片變寬鬆，卡片之間的距離不動。',
  files: { html: SPACING_PAGE },
  design: { mode: 'intermediate', controls: [cardPadding], initial: { 'card-padding': '--space-4' } },
  observe: [
    { check: 'style', selector: '.card', property: 'padding-top', value: '16px', label: '卡片的內距：--card-padding → --space-4，算出來是 16px' },
    { check: 'style', selector: '.list', property: 'row-gap', value: '16px', label: '卡片之間的距離直接用 --space-4，現在也是 16px' },
    { check: 'same', category: 'B', selector: '.card', properties: ['padding-top', 'padding-left'], label: '兩張卡片的內距一樣：都讀同一個元件 token（本課規範）' },
    { check: 'scale', category: 'B', selector: '.card', properties: ['padding-top', 'padding-right', 'padding-bottom', 'padding-left'], step: 4, min: 4, max: 24, label: '卡片的內距落在潮汐 4px 一格的間距尺度上（本課規範）' },
  ],
});

// ---- exercise 1: a semantic alias and a component rule (beginner panel) ------------------------------------------------
const BOOK_PAGE = page('海風的筆記', `    :root {
      /* 基礎 token：潮汐的色票，只說是什麼顏色 */
      --blue-300: #9dbff0; --blue-700: ${BLUE_700}; --blue-900: ${BLUE_900};
      --gray-0: #ffffff; --gray-300: #d4d8dd; --gray-900: #23282f;
      /* 舊的扁平清單留下的 token：色碼直接寫死 */
      --primary: ${BLUE_700};
      /* 語意 token：說用途 */
      --color-text: var(--gray-900); --color-surface: var(--gray-0); --color-border: var(--gray-300); --color-action-text: var(--gray-0);
      /* 元件 token：按鈕的旋鈕 */
      --button-bg: var(--color-action); --button-text: var(--color-action-text);
    }
    body { margin: 0; padding: 16px; font-family: sans-serif; color: var(--color-text); background-color: var(--color-surface); }
    .card { max-width: 340px; padding: 16px; border: 1px solid var(--color-border); border-radius: 8px; }
    .title { margin: 0 0 4px; font-size: 18px; }
    .meta { margin: 0 0 12px; font-size: 14px; }
    .actions { display: flex; flex-wrap: wrap; gap: 8px; }
    .btn { padding: 8px 16px; border: 0; border-radius: 6px; color: var(--button-text); font-family: inherit; font-size: 16px; }
    .buy { background-color: var(--button-bg); }
${TOOLS_CSS}`, `  <article class="card">
    <h1 class="title">海風的筆記</h1>
    <p class="meta">林小島 著・NT$ 320</p>
    <div class="actions">
      <button class="btn buy" type="button">加入購物車</button>
      <button class="btn preorder" type="button">預購下一集</button>
    </div>
  </article>
  <div class="tools">
    <p>示範工具（不是書店頁面的一部分）</p>
    <button id="rebrand" type="button">調整品牌色階</button>
    <p class="log" role="status"></p>
  </div>`);

const BUY_AA = '「加入購物車」的白字達到 AA（WCAG 1.4.3，一般文字 4.5:1）';
const BUY_FOLLOWS = '調整品牌色階之後，「加入購物車」跟著變成新的藍 700';
const SAME_BUTTONS = '調整之後，兩個按鈕的底色仍然一樣（本課規範：同一種按鈕讀同一個 token）';

const alias = designExercise({
  id: 'dsy03-x-alias', title: '書籍頁：把按鈕接上三層',
  statement: '島嶼書店的書籍頁正在從舊的扁平清單搬到潮汐。「加入購物車」讀元件 token `--button-bg`，它已經指向語意 token `--color-action`；但 `--color-action` 自己還指向舊清單的 `--primary`，「預購下一集」的底色也直接讀 `--primary`。`--primary` 的值寫死 #1e5bb8，剛好和基礎 token `--blue-700` 同色，所以畫面現在看起來沒有問題。用兩個 token 選單把鏈接好：主要動作色指向基礎色階的一格，預購按鈕的底色跟著按鈕的元件 token。示範工具的「調整品牌色階」只改一個基礎 token（`--blue-700`）；檢查會先按它，再量兩個按鈕。只要操作控制項，不需要寫 CSS。',
  hints: [
    '先在預覽裡按「調整品牌色階」：兩個按鈕都沒有變，因為它們最後都讀到寫死的 --primary。改版的效果會留在預覽裡，接著改控制項，就能直接看出哪個按鈕跟上了；「重設」會讓控制項和頁面都回到一開始。',
    '調整色階只改 --blue-700。主要動作色要指向它，改版才會傳過來。',
    '藍 300 太淺：白字在上面讀不清楚。',
    '「預購下一集」和「加入購物車」是同一種按鈕：讓它讀按鈕的元件 token，而不是舊清單。',
  ],
  explanation: '參考解答：主要動作色指向藍 700（`--color-action: var(--blue-700)`），預購按鈕的底色指向按鈕的元件 token（`.preorder { background-color: var(--button-bg); }`）。接好之後，兩個按鈕都沿著同一條鏈讀到藍 700：按鈕 → `--button-bg` → `--color-action` → `--blue-700`。改版前，接到 `--primary` 的答案和參考解答畫出來完全一樣，因為 `--primary` 的值剛好是同一個色碼；差別在按下「調整品牌色階」之後：`--blue-700` 變成 #174a96，接對的按鈕跟著變，接到舊清單的按鈕停在 #1e5bb8。只接好主要動作色、沒接預購按鈕，兩個按鈕就變成兩種藍，這正是扁平清單改版時最常見的結果。按鈕白字的對比是標準（A，WCAG 1.4.3 AA）：藍 700 上 6.47:1，調整後 8.54:1；藍 300 上只有 1.88:1。兩個按鈕底色一致是本課規範（B）。',
  fixed: { html: BOOK_PAGE, js: REBRAND_JS },
  design: {
    mode: 'beginner',
    controls: [
      { id: 'action', label: '主要動作色（--color-action）', target: { variable: '--color-action' }, input: 'token',
        values: ['--primary', '--blue-300', '--blue-700'], names: ['舊清單：寫死 #1e5bb8', '基礎：藍 300', '基礎：藍 700'] },
      { id: 'preorder-bg', label: '「預購下一集」的底色', target: { selector: '.preorder', property: 'background-color' }, input: 'token',
        values: ['--primary', '--button-bg'], names: ['舊清單：寫死 #1e5bb8', '元件：按鈕底色'] },
    ],
    initial: { action: '--primary', 'preorder-bg': '--primary' },
  },
  solution: { action: '--blue-700', 'preorder-bg': '--button-bg' },
  steps: [
    { check: 'contrast', category: 'A', selector: '.buy', label: BUY_AA },
    { do: 'click', selector: '#rebrand' },
    { check: 'style', selector: '.buy', property: 'background-color', value: BLUE_700_NEW, label: BUY_FOLLOWS },
    { check: 'same', category: 'B', selector: '.btn', properties: ['background-color'], label: SAME_BUTTONS },
  ],
  mistakes: [
    { state: { 'preorder-bg': '--button-bg' }, fails: BUY_FOLLOWS,
      why: '預購按鈕接好了，主要動作色卻還指向 --primary。改版前畫面完全正確；調整色階之後，--primary 寫死的 #1e5bb8 不會變，兩個按鈕一起停在舊的藍。看起來一樣，不代表接對了。' },
    { state: { action: '--blue-700' }, fails: SAME_BUTTONS,
      why: '主要動作色接對了，「加入購物車」跟著改版；「預購下一集」卻還直接讀 --primary，停在 #1e5bb8。同一頁的兩個按鈕變成兩種藍：扁平清單漏改一處，就是這個樣子。' },
    { state: { action: '--blue-300', 'preorder-bg': '--button-bg' }, fails: BUY_AA,
      why: '鏈接上了，卻接到太淺的藍 300：白字在 #9dbff0 上只有 1.88:1，讀不清楚。別名決定「跟著誰變」，指向哪一格仍要看對比。' },
  ],
});

// ---- exercise 2: the chain of three tokens (intermediate panel) ----------------------------------------------------------
const CART_PAGE = page('購物車', `    :root {
      /* 基礎 token：潮汐的色票與間距尺度 */
      --blue-500: #4580d9; --blue-700: ${BLUE_700}; --blue-900: ${BLUE_900};
      --gray-0: #ffffff; --gray-300: #d4d8dd; --gray-900: #23282f;
      --space-2: 8px; --space-4: 16px;
      /* 舊的扁平清單留下的 token：色碼直接寫死 */
      --primary: ${BLUE_700};
      /* 語意 token（已經接好的） */
      --color-text: var(--gray-900); --color-surface: var(--gray-0); --color-border: var(--gray-300); --color-action-text: var(--gray-0);
      /* 元件 token（已經接好的） */
      --card-padding: var(--space-4);
    }
    body { margin: 0; padding: 16px; font-family: sans-serif; color: var(--color-text); background-color: var(--color-surface); }
    .summary { max-width: 340px; padding: var(--card-padding); border: 1px solid var(--color-border); border-radius: 8px; }
    .summary h1 { margin: 0 0 8px; font-size: 18px; }
    .total { margin: 0 0 12px; font-size: 16px; }
    .checkout { display: block; width: 100%; margin: 0 0 var(--space-2); padding: 10px 16px; border: 0; border-radius: 6px; background-color: var(--button-bg); color: var(--button-text); font-family: inherit; font-size: 16px; }
    .more { font-size: 16px; color: var(--color-action); }
${TOOLS_CSS}`, `  <section class="summary">
    <h1>購物車</h1>
    <p class="total">2 本書，小計 NT$ 640</p>
    <button class="checkout" type="button">前往結帳</button>
    <a class="more" href="#books">繼續逛逛</a>
  </section>
  <div class="tools">
    <p>示範工具（不是書店頁面的一部分）</p>
    <button id="rebrand" type="button">調整品牌色階</button>
    <button id="remap" type="button">主要動作改用藍 900</button>
    <p class="log" role="status"></p>
  </div>`);
const CART_JS = `${REBRAND_JS}
// 示範工具：模擬設計系統小組改變一個語意決定。只改語意 token --color-action 的指向
document.getElementById('remap').addEventListener('click', () => {
  document.documentElement.style.setProperty('--color-action', 'var(--blue-900)');
  log.textContent = '主要動作色（--color-action）改指向藍 900。';
});`;

const CHECKOUT_AA = '「前往結帳」的文字達到 AA（WCAG 1.4.3，一般文字 4.5:1）';
const MORE_AA = '「繼續逛逛」連結在白底上達到 AA（WCAG 1.4.3，一般文字 4.5:1）';
const FOLLOWS_BASE = '調整品牌色階（改基礎 token）之後，「前往結帳」跟著變成新的藍 700';
const FOLLOWS_SEMANTIC = '主要動作改用藍 900（改語意 token）之後，「前往結帳」也跟著變';

const chainExercise = designExercise({
  id: 'dsy03-x-chain', title: '購物車：讀 CSS，接好三層的鏈',
  statement: '購物車摘要的「前往結帳」按鈕讀兩個元件 token：底色 `--button-bg`、文字色 `--button-text`；「繼續逛逛」連結直接讀語意 token `--color-action`。這三個 token 都接錯了，有的錯在畫面上看得到，有的要等改版才看得出來。這一題是中階模式：右邊產生的 CSS 在每條宣告上面用註解寫出控制項的名稱，先讀它，找出每個 token 現在指向誰，再用三個 token 選單把鏈接好：語意 token 指向基礎 token，按鈕的元件 token 指向語意 token。示範工具有兩個按鈕：「調整品牌色階」改基礎 token `--blue-700`，「主要動作改用藍 900」改語意 token `--color-action` 的指向。檢查先量兩段文字的對比，再依序按這兩個按鈕，每按一次就量一次「前往結帳」的底色。只要操作控制項，不需要寫 CSS。',
  hints: [
    '讀 CSS 的註解：「按鈕文字色」現在指向 --color-text，那是寫在白底上的深色字。按鈕上的字要用「主要動作上的文字色」。',
    '藍 500 和白色只有 3.93:1：連結和按鈕都讀不清楚。主要動作色要指向更深的一格。',
    '按鈕底色有三個選項，改版前畫出來可能一模一樣。想想看：調整色階時誰會變？改主要動作色的指向時，誰會變？',
    '接好之後，在預覽裡依序按兩個示範按鈕，看「前往結帳」有沒有每次都跟著變。改版的效果會留在預覽裡；「重設」會讓控制項和頁面都回到一開始。',
  ],
  explanation: '參考解答：主要動作色指向藍 700（`--color-action: var(--blue-700)`），按鈕底色指向主要動作色（`--button-bg: var(--color-action)`），按鈕文字色指向主要動作上的文字色（`--button-text: var(--color-action-text)`）。鏈從上往下讀：「前往結帳」的底色是 `--button-bg`，它是主要動作色，主要動作色是藍 700，藍 700 是 #1e5bb8。兩個示範按鈕各測一層：調整色階改的是基礎 token，接到舊清單 `--primary` 的按鈕停在 #1e5bb8；改主要動作色的指向改的是語意 token，直接指向 `--blue-700` 的按鈕停在 #174a96，沒有跟上這個決定。只有元件指向語意、語意指向基礎，兩次都會跟著變（#174a96，然後 #0f2c57）。對比是標準（A，WCAG 1.4.3 AA）：白字在藍 700 上 6.47:1，藍 700 的連結在白底上也是 6.47:1；藍 500 只有 3.93:1，深色字 #23282f 在藍 700 上只有 2.29:1。檢查只量這兩段文字，在改版前量一次。',
  fixed: { html: CART_PAGE, js: CART_JS },
  design: {
    mode: 'intermediate',
    controls: [
      { id: 'action', label: '主要動作色（--color-action）', target: { variable: '--color-action' }, input: 'token',
        values: ['--primary', '--blue-500', '--blue-700'], names: ['舊清單：寫死 #1e5bb8', '基礎：藍 500', '基礎：藍 700'] },
      { id: 'button-bg', label: '按鈕底色（--button-bg）', target: { variable: '--button-bg' }, input: 'token',
        values: ['--primary', '--blue-700', '--color-action'], names: ['舊清單：寫死 #1e5bb8', '基礎：藍 700', '語意：主要動作色'] },
      { id: 'button-text', label: '按鈕文字色（--button-text）', target: { variable: '--button-text' }, input: 'token',
        values: ['--color-text', '--color-action-text'], names: ['語意：一般文字色', '語意：主要動作上的文字色'] },
    ],
    initial: { action: '--blue-500', 'button-bg': '--primary', 'button-text': '--color-text' },
  },
  solution: { action: '--blue-700', 'button-bg': '--color-action', 'button-text': '--color-action-text' },
  steps: [
    { check: 'contrast', category: 'A', selector: '.checkout', label: CHECKOUT_AA },
    { check: 'contrast', category: 'A', selector: '.more', label: MORE_AA },
    { do: 'click', selector: '#rebrand' },
    { check: 'style', selector: '.checkout', property: 'background-color', value: BLUE_700_NEW, label: FOLLOWS_BASE },
    { do: 'click', selector: '#remap' },
    { check: 'style', selector: '.checkout', property: 'background-color', value: BLUE_900, label: FOLLOWS_SEMANTIC },
  ],
  mistakes: [
    { state: { action: '--blue-700', 'button-text': '--color-action-text' }, fails: FOLLOWS_BASE,
      why: '主要動作色與文字色都接好了，按鈕底色卻還讀舊清單的 --primary。改版前它和參考解答一模一樣；調整色階之後，--primary 寫死的 #1e5bb8 不會變，按鈕停在舊的藍，連結卻已經跟上。' },
    { state: { action: '--primary', 'button-bg': '--color-action', 'button-text': '--color-action-text' }, fails: FOLLOWS_BASE,
      why: '按鈕接到主要動作色，主要動作色卻指向舊清單的 --primary：語意 token 本身寫死了。調整色階時，整條鏈都停在 #1e5bb8；語意 token 一定要指向基礎 token，改版才傳得過來。' },
    { state: { action: '--blue-700', 'button-bg': '--blue-700', 'button-text': '--color-action-text' }, fails: FOLLOWS_SEMANTIC,
      why: '按鈕底色直接指向基礎 token --blue-700，跳過了語意層。調整色階時它跟著變，看起來沒問題；但設計系統小組把主要動作改指向藍 900 時，連結變了，按鈕還停在藍 700。元件的顏色要指向語意 token，才跟得上用途的決定。' },
    { state: { action: '--blue-700', 'button-bg': '--color-action' }, fails: CHECKOUT_AA,
      why: '底色的鏈接對了，按鈕文字色卻還指向一般文字色 --color-text：深色字 #23282f 在藍 700 上只有 2.29:1。語意 token 是成對設計的：主要動作的底色配主要動作上的文字色。' },
    { state: { 'button-bg': '--color-action', 'button-text': '--color-action-text' }, fails: MORE_AA,
      why: '按鈕的兩個元件 token 都接好了，主要動作色卻還指向藍 500：#4580d9 和白色只有 3.93:1，連結與按鈕的字都不到 4.5:1。鏈接對了，指向的那一格也要選對。' },
  ],
});

// ---- case analysis ---------------------------------------------------------------------------------------------------
const tokens: CaseScenario = {
  id: 'dsy03-tokens', title: '潮汐的 token 清單（搬遷中）',
  description: '島嶼書店把舊的扁平清單搬進潮汐時，先把十二個 token 排在一起，準備逐一歸到三層。有幾個是舊清單留下來、還沒整理的。名稱與色碼都是示意的。',
  cards: [
    { id: 't-blue', text: '`--blue-700: #1e5bb8`：品牌藍色階的第 700 格。' },
    { id: 't-teal', text: '`--teal-700: #0f766e`：島嶼咖啡的品牌色，也放在潮汐同一份色票裡。' },
    { id: 't-space', text: '`--space-4: 16px`：間距尺度的第 4 格（4px 一格）。' },
    { id: 't-action', text: '`--color-action: var(--blue-700)`：主要動作，例如「加入購物車」與「前往結帳」。' },
    { id: 't-border', text: '`--color-border: var(--gray-300)`：分隔線與卡片的外框。' },
    { id: 't-surface', text: '`--color-surface: var(--gray-0)`：頁面與卡片的表面。' },
    { id: 't-button', text: '`--button-bg: var(--color-action)`：按鈕的底色。' },
    { id: 't-button-text', text: '`--button-text: var(--color-action-text)`：按鈕上的文字色。' },
    { id: 't-card', text: '`--card-padding: var(--space-4)`：卡片的內距。' },
    { id: 't-primary', text: '`--primary: #1e5bb8`：舊清單的「主色」，按鈕、連結與頁首都在用。' },
    { id: 't-link', text: '`--color-link: #1e5bb8`：文中連結的顏色。' },
    { id: 't-up', text: '`--blue-500: var(--color-action)`：有人為了讓色階「跟著主要動作色」而這樣寫。' },
  ],
};
const TIER_ANSWER: Record<string, string> = {
  't-blue': 'base', 't-teal': 'base', 't-space': 'base',
  't-action': 'semantic', 't-border': 'semantic', 't-surface': 'semantic',
  't-button': 'component', 't-button-text': 'component', 't-card': 'component',
  't-primary': 'tidy', 't-link': 'tidy', 't-up': 'tidy',
};

const requests: CaseScenario = {
  id: 'dsy03-requests', title: '潮汐收到的八個需求',
  description: '島嶼書店與島嶼咖啡的團隊在同一週向設計系統小組提出八個需求。小組要決定每個需求是加一個基礎 token、加一個語意 token、加一個元件 token，還是沿用已經有的 token。需求都是示意的。',
  cards: [
    { id: 'r-blue', text: '品牌小組要在品牌藍的色階補上一格更深的藍 #0a2342，目前還沒有任何地方要用它。' },
    { id: 'r-space', text: '頁面的大區塊之間需要 32px 的距離；潮汐的間距尺度最大只到 `--space-6`（24px）。' },
    { id: 'r-danger', text: '表單的錯誤訊息需要一個表示「錯誤」的顏色。色票裡已經有 `--red-700`，但還沒有任何 token 說「這是錯誤」。' },
    { id: 'r-disabled', text: '「已售完」的書卡要用淡灰的表面表示不能購買。色票有 `--gray-100`，語意 token 裡卻沒有「不能使用的表面」。' },
    { id: 'r-tag', text: '「新書」標籤現在直接用 `--color-action` 當底色。元件小組希望之後能只調標籤的底色，不影響按鈕與連結。' },
    { id: 'r-dialog', text: '對話框的內距要比卡片寬鬆，而且之後要能單獨調整；兩者現在都寫 `var(--space-4)`。' },
    { id: 'r-subscribe', text: '新的「訂閱電子報」按鈕和「加入購物車」是同一種主要按鈕，外觀完全一樣。' },
    { id: 'r-price', text: '促銷頁的價格文字要和一般內文用同一個文字色。' },
  ],
};
const PLACE_ANSWER: Record<string, string> = {
  'r-blue': 'base', 'r-space': 'base',
  'r-danger': 'semantic', 'r-disabled': 'semantic',
  'r-tag': 'component', 'r-dialog': 'component',
  'r-subscribe': 'reuse', 'r-price': 'reuse',
};

// ---- the lesson ------------------------------------------------------------------------------------------------------
export const DSY03: LessonContent = {
  lessonId: 'DSY03',
  motivation: '島嶼書店的舊樣式表有四十幾個顏色 token：`--primary`、`--cart-button`、`--link-blue`、`--header-bg` 都寫著同一個 #1e5bb8。品牌小組把品牌藍調深一點，前端就得把四十幾個地方一個個找出來改，漏掉的按鈕停在舊的藍。島嶼生活集團的設計系統「潮汐」把 token 分成三層：基礎 token 是不帶用途的色票與尺度，語意 token 說出用途，元件 token 是一個元件自己的旋鈕；層與層之間用別名接起來。這一課把扁平的清單拆成三層，用設計控制面板讓語意 token 指向基礎 token、讓元件跟著語意 token，再按下頁面上的「調整品牌色階」，確認換一個基礎值時，整個產品一起改變。',
  sections: [
    {
      id: 'dsy03-s-flat', title: '扁平的清單為什麼撐不住',
      blocks: [
        { type: 'p', text: 'DSY02 把設計決策寫成具名的 token：顏色、字體、間距各有名字，元件用 `var()` 讀它們。token 一多，問題就換了一個：清單裡的每個名字代表什麼？島嶼書店最早的清單是扁平的：所有 token 排成一列，有的名字說顏色，有的說用途，有的說元件，值都直接寫色碼。' },
        { type: 'table', head: ['舊清單裡的 token', '值', '名字說的是'], rows: [
          ['`--blue`', '#1e5bb8', '一個顏色'],
          ['`--primary`', '#1e5bb8', '一個用途，但「主要」指的是什麼，沒有人說得清'],
          ['`--cart-button`', '#1e5bb8', '一個元件'],
          ['`--link-blue`', '#1e5bb8', '一個元件加上一個顏色'],
          ['`--header-bg`', '#1e5bb8', '頁面的一個區塊'],
        ] },
        { type: 'p', text: '五個名字、同一個色碼，彼此之間卻沒有任何關係。品牌小組把品牌藍調深一點時，清單裡沒有一個地方說得出「品牌藍是什麼」：要把寫著 #1e5bb8 的 token 全部找出來，再逐一判斷它是不是品牌藍，因為也可能只是剛好同色的插畫。島嶼書店有四十幾個這樣的 token，改一次就要改四十幾處；漏掉一處，畫面上就出現兩種藍。島嶼咖啡加入之後，同一份清單還要再複製一份，問題跟著加倍。' },
        { type: 'example', id: 'dsy03-flat' },
        { type: 'p', text: '範例裡兩欄的按鈕與連結，改版前一模一樣。按下「調整品牌色階」，示範工具的指令稿只改一個基礎 token `--blue-700`：右欄的按鈕與連結都接在這個 token 上，一起變成新的藍；左欄各自寫死色碼，還停在 #1e5bb8，要回頭改 `--cart-button`、`--link-blue` 才跟得上。外觀相同，不代表接法相同；差別要等到改版那一天才看得出來。' },
      ],
    },
    {
      id: 'dsy03-s-tiers', title: '三層：基礎、語意、元件',
      blocks: [
        { type: 'p', text: '潮汐把 token 分成三層，每一層回答一個不同的問題，也由不同的人在不同的時候修改。' },
        { type: 'table', head: ['層', '回答的問題', '潮汐的例子', '誰讀它', '什麼時候改'], rows: [
          ['基礎 token（base）', '有哪些顏色與尺寸可以用', '`--blue-700: #1e5bb8`、`--gray-300`、`--space-4: 16px`', '只給語意 token 與元件 token 引用', '品牌小組調整色階或尺度'],
          ['語意 token（semantic）', '這個值用在哪裡', '`--color-action: var(--blue-700)`、`--color-text`、`--color-border`', '元件', '用途的決定改變：主要動作改用更深的藍、加上深色主題'],
          ['元件 token（component）', '這個元件有哪些地方可以調', '`--button-bg: var(--color-action)`、`--card-padding: var(--space-4)`', '那一個元件自己', '只想調整一個元件的時候'],
        ] },
        { type: 'p', text: '基礎 token 是一份沒有用途的色票與尺度：`--blue-700` 只說「品牌藍的第 700 格」，不說它是按鈕還是連結，所以同一格可以讓很多用途共用。色階怎麼命名、怎麼挑色，UI09 已經談過（100 到 900，數字越大越深），這一課不重談。語意 token 說出用途：`--color-action` 是「主要動作」，`--color-border` 是「分隔線與外框」；名字裡沒有顏色，因為換色時用途不會改變。UI09 的兩層 token（色票與語意色）就是這裡的前兩層。' },
        { type: 'p', text: '元件 token 是第三層：一個元件自己的旋鈕，例如按鈕的底色 `--button-bg`、文字色 `--button-text`，卡片的內距 `--card-padding`。它讓元件小組可以只調一個元件，不必動到同樣用 `--color-action` 的連結與標籤。三層從上往下讀：元件說「我的底色是主要動作色」，語意說「主要動作色是藍 700」，基礎說「藍 700 是 #1e5bb8」。' },
        { type: 'callout', tone: 'note', title: '名字說出層級', text: '潮汐的命名讓人一眼看出 token 在哪一層。基礎 token 是色名加深淺（`--blue-100` 到 `--blue-900`、`--teal-`、`--gray-`），或尺度的格數（`--space-1` 的 4px 到 `--space-6` 的 24px）；語意 token 以 `--color-` 加用途開頭（`--color-action`、`--color-action-text`、`--color-text`、`--color-surface`、`--color-border`）；元件 token 以元件的名稱開頭（`--button-bg`、`--button-text`、`--card-padding`）。' },
      ],
    },
    {
      id: 'dsy03-s-alias', title: '別名：讓一個 token 指向另一個',
      blocks: [
        { type: 'p', text: '把三層接起來的是別名（alias）：一個 token 的值不是色碼，而是另一個 token。在 CSS 裡，別名就是把自訂屬性的值寫成 `var()`：`--color-action: var(--blue-700)`。瀏覽器每次計算樣式時，才把 `var(--blue-700)` 換成 `--blue-700` 當時的值；所以基礎 token 一改，指向它的語意 token、再指向語意 token 的元件 token，都在同一刻得到新的值。' },
        { type: 'p', text: '這座島的設計控制面板有一種控制項是 token 選單：選項是 token 的名字，例如「var(--blue-700)（基礎：藍 700）」，選了之後產生的 CSS 就是 `--color-action: var(--blue-700);`。選單只列出這一題允許的 token，你決定的是「指向誰」，不必打字。在下面的範例裡，把主要動作色改指向藍 500 或藍 900，按鈕與連結一起變；再按示範工具的「調整品牌色階」，看別名怎麼跟著基礎 token 走。' },
        { type: 'example', id: 'dsy03-chain' },
        { type: 'p', text: '別名有三條規則。第一，只往下指：元件指向語意，語意指向基礎；基礎 token 永遠是實際的值，不指向別人。往上指（`--blue-500: var(--color-action)`）會讓色票跟著用途改變，色階就不再可靠。第二，鏈要短：潮汐的顏色最多三段，元件、語意、基礎；在語意 token 之間再接好幾層別名，查一個值要追很多步，改的時候也很難預料會影響哪裡。第三，不能繞回自己：`--color-action: var(--button-bg)` 加上 `--button-bg: var(--color-action)` 形成循環，瀏覽器把循環裡的 token 都當成無效，按鈕的底色就退回預設的透明。這座島的面板在出題時就檢查過：任何一組選擇都不會形成循環。' },
        { type: 'p', text: '潮汐的顏色還有一條規則：元件的顏色只指向語意 token，不直接指向基礎 token。`--button-bg: var(--blue-700)` 今天畫出來一樣，但哪天設計系統小組決定主要動作改用更深的藍，或替深色主題換一組語意 token，這個按鈕就會留在原地。間距不一樣：潮汐的間距沒有語意層，元件的間距直接指向尺度，例如 `--card-padding: var(--space-4)`。哪些值需要語意層，是設計系統的決定，要寫進規格裡。' },
        { type: 'callout', tone: 'warning', title: '外觀一樣，不代表接對了', text: '`--color-action: var(--blue-700)` 和寫死的 `--color-action: #1e5bb8` 今天畫出來完全相同；指向舊清單的 `--primary` 也一樣，因為它的值剛好是同一個色碼。所以這一課的練習不比對 CSS 的文字，而是實際改版一次：先按頁面自己的示範按鈕，它的指令稿只改一個 token；再讀元件畫出來的顏色。接對的元件跟著變，寫死或接到舊清單的元件停在原來的顏色，這一步的檢查就會失敗。' },
        { type: 'p', text: '設計練習的第一題是書籍頁的兩個按鈕。「加入購物車」已經讀元件 token，但主要動作色還指向舊清單的 `--primary`；「預購下一集」的底色則直接讀 `--primary`。用兩個 token 選單把別名接好，再用示範工具確認兩個按鈕都跟著改版。' },
      ],
    },
    {
      id: 'dsy03-s-component', title: '元件 token：一個元件自己的旋鈕',
      blocks: [
        { type: 'p', text: '元件 token 不是每個屬性都需要。它的用處是讓一個元件可以單獨調整：卡片的內距、按鈕的底色、標籤的底色。下面的範例裡，卡片的內距是 `--card-padding: var(--space-4)`，卡片之間的距離直接用 `--space-4`；兩者現在都是 16px，但不是同一個決定。' },
        { type: 'example', id: 'dsy03-card-padding' },
        { type: 'p', text: '在範例的面板把卡片的內距改指向間距 6：只有卡片變寬鬆，卡片之間的距離不動。如果卡片直接寫 `var(--space-4)`，想加大內距時只能改 `--space-4` 本身，所有用到它的地方一起變；不然就在卡片上寫死 24px，又回到扁平清單。元件 token 把「卡片要多寬鬆」變成一個有名字、只屬於卡片的決定。' },
        { type: 'p', text: '反過來，元件 token 太多也是負擔：如果每個元件的每個屬性都有自己的 token，清單會膨脹到幾百個，其中大部分只是把語意 token 換個名字。比較穩的做法是先讓元件直接讀語意 token，等到真的需要單獨調整，或某個主題、品牌要給這個元件不同的值時，再加元件 token。' },
        { type: 'p', text: '設計練習的第二題是中階模式：購物車摘要的三個 token。產生的 CSS 在每條宣告上面用註解寫出控制項的名稱，你要從 CSS 讀出鏈的每一段。示範工具有兩個按鈕：「調整品牌色階」改基礎 token，「主要動作改用藍 900」改語意 token 的指向；「前往結帳」要兩次都跟著變，才算接好三層。' },
      ],
    },
    {
      id: 'dsy03-s-placing', title: '一個新的值該放在哪一層',
      blocks: [
        { type: 'p', text: '新的值要進設計系統時，先問它是什麼，再決定放在哪一層：' },
        { type: 'list', ordered: true, items: [
          '它是一個新的實際值，還沒有固定的用途，例如色階補上一格更深的藍、間距尺度加上 32px：加一個基礎 token。',
          '它是一個新的用途，值可以從色票裡挑，例如表示「錯誤」的紅色：加一個語意 token，指向一個基礎 token。',
          '它是某個元件需要單獨調整的地方，例如標籤的底色要能和按鈕分開調：加一個元件 token，指向語意 token（潮汐的間距則直接指向尺度）。',
          '它和已經有的用途相同，例如另一個同樣的主要按鈕：不用新增，沿用既有的 token。',
        ] },
        { type: 'p', text: '最常見的錯誤是太早發明名字：一個還沒有用途的新顏色，就被取名為 `--color-promo`；或者每做一個新按鈕，就加一組 `--subscribe-bg`。名字越多，改版時要追的鏈就越多。個案分析的第一題，先把潮汐搬遷中的清單歸到三層，並挑出要整理的 token。' },
        { type: 'example', id: 'dsy03-tokens' },
        { type: 'p', text: '第二題把八個新需求放到該放的地方。判斷的線索在需求的文字裡：值是不是已經在色票裡、有沒有一個新的用途、是不是只有一個元件需要單獨調整。' },
        { type: 'example', id: 'dsy03-requests' },
        { type: 'callout', tone: 'tip', title: '同一組語意 token，換一組指向', text: '這一課的鏈都在一個品牌、一個主題裡。島嶼咖啡用的是同一份潮汐：它的主要動作色可以改指向 `--teal-700`，元件一行都不用改。在主題與品牌的範圍裡覆寫語意 token，是 DSY04 的主題。' },
      ],
    },
    {
      id: 'dsy03-s-limits', title: '檢查能確認的事',
      blocks: [
        { type: 'p', text: '這一課的頁面檢查確認幾件確定的事：按下頁面自己的示範按鈕，基礎 token 或語意 token 改變之後，元件畫出來的顏色跟著變；同一種按鈕的底色一致；卡片的內距落在間距尺度上；按鈕與連結的文字，在檢查量的那一刻達到 WCAG 1.4.3 的 AA 對比。' },
        { type: 'p', text: '它們不證明的事也要說清楚：不證明 token 的命名好不好，不證明整份清單沒有遺漏或重複，也不代表頁面符合 WCAG 的全部要求。對比只量了檢查列出的元素，而且只在題目指定的時刻量一次；換一個基礎值之後，其他用到它的文字是否仍然清楚，要在改版前另外檢查。真實的設計系統會用工具列出每個基礎 token 被誰引用、找出沒有人用的 token，再替每一組語意色重算對比；規格、文件與版本的課會再談這些流程。' },
      ],
    },
  ],
  examples: [],
  exercises: [],
  quiz: [
    {
      id: 'dsy03-q1', prompt: '島嶼書店的舊清單有 `--primary`、`--cart-button`、`--link-blue` 等四十幾個 token，值都寫著 #1e5bb8。品牌小組要把品牌藍調深一點，最主要的問題是什麼？',
      options: [
        '自訂屬性的名字太長，瀏覽器讀得比較慢',
        '每個寫著 #1e5bb8 的 token 都要找出來逐一判斷、逐一修改，漏掉的地方就停在舊的藍',
        '新的藍一定達不到對比的要求',
        '扁平清單的 token 只能放在 :root 裡，所以改版時整個樣式表都要重寫，連每個元件的規則也要一起改過',
      ],
      answer: 1,
      explanation: '扁平清單裡，同一個色碼被複製到很多 token，彼此沒有關係，所以沒有一個地方能代表「品牌藍」。改版時要找出每一個 #1e5bb8，判斷它是不是品牌藍，再一個個改；漏掉一處，畫面就出現兩種藍。名字長短不影響速度，新色的對比要另外量；token 放在 :root 也不是問題，改版時要改的是那四十幾個值，不必重寫整個樣式表。',
    },
    {
      id: 'dsy03-q2', prompt: '下面四個 token 都來自潮汐。哪一個是語意 token？',
      options: [
        '`--blue-700: #1e5bb8`',
        '`--space-4: 16px`',
        '`--button-bg: var(--color-action)`',
        '`--color-action: var(--blue-700)`',
      ],
      answer: 3,
      explanation: '語意 token 的名字說用途（主要動作），值指向基礎 token。`--blue-700` 與 `--space-4` 只說是什麼顏色、第幾格間距，值是實際的色碼與長度，是基礎 token；`--button-bg` 的名字以元件開頭，是按鈕自己的旋鈕，屬於元件 token。',
    },
    {
      id: 'dsy03-q3', prompt: '有人把按鈕寫成 `--button-bg: var(--blue-700)`，畫面和 `--button-bg: var(--color-action)` 完全相同。依潮汐的規則，這樣寫的問題在哪裡？',
      options: [
        '設計系統小組改變主要動作色的指向（例如改用藍 900，或替深色主題換值）時，這個按鈕不會跟著變',
        '調整品牌色階、改了 --blue-700 之後，這個按鈕不會跟著變',
        '瀏覽器不允許元件 token 直接指向基礎 token',
        '它會形成循環，按鈕的底色變成透明',
      ],
      answer: 0,
      explanation: '它跳過了語意層。基礎 token 改變時，它仍然跟著變，因為它直接指向 `--blue-700`；但「主要動作用哪一個顏色」這個決定寫在 `--color-action`，改這個決定時按鈕就留在原地。瀏覽器允許任何指向，這是潮汐的規則；它也沒有繞回自己，不是循環。',
    },
    {
      id: 'dsy03-q4', prompt: '`--color-action: var(--blue-700)` 和寫死的 `--color-action: #1e5bb8` 今天畫出來完全一樣。這一課的練習怎麼分辨兩者？',
      options: [
        '比對產生的 CSS：只要宣告的值裡出現 var( 這幾個字，就表示它已經指向了正確的基礎 token',
        '量按鈕的白字對比',
        '先按頁面自己的「調整品牌色階」，讓它的指令稿改 --blue-700，再讀按鈕畫出來的底色',
        '看按鈕的形狀與大小有沒有改變',
      ],
      answer: 2,
      explanation: '兩種寫法的計算結果相同，所以對比、形狀都一樣，只看 CSS 的文字也無法判斷它指向的是不是對的 token。練習做的是一次真正的改版：頁面的指令稿只改基礎 token，接對的元件跟著變，寫死的停在 #1e5bb8，檢查讀的是畫出來的顏色。',
    },
    {
      id: 'dsy03-q5', prompt: '下面的 CSS 寫在同一個頁面裡，按鈕寫 `background-color: var(--button-bg)`。按鈕的底色會是什麼？',
      code: { language: 'CSS', text: ':root {\n  --color-action: var(--button-bg);\n  --button-bg: var(--color-action);\n}' },
      options: [
        '藍 700：瀏覽器會找到最近的一個色碼',
        '兩個 token 形成循環，都變成無效，按鈕的底色退回預設的透明',
        '先寫的 --color-action 勝出：按鈕的底色就是 :root 裡最早宣告的那一個值，也就是主要動作色',
        '頁面會停止載入，並顯示錯誤訊息',
      ],
      answer: 1,
      explanation: '兩個 token 互相指向，形成循環。CSS 把循環裡的自訂屬性都當成無效，用到它們的 background-color 也就變成無效，退回這個屬性的預設值：透明。宣告的先後不會打破循環，瀏覽器不會報錯，也不會自己找一個色碼，這正是循環難找的原因；所以這座島的面板在出題時就排除了會形成循環的選擇。',
    },
    {
      id: 'dsy03-q6', prompt: '表單的錯誤訊息需要一個表示「錯誤」的顏色。潮汐的色票裡已經有 `--red-700`，但還沒有任何 token 說「這是錯誤」。該怎麼做？',
      options: [
        '在色票裡再加一個 `--red-750`',
        '在錯誤訊息的元件裡直接寫 #b3261e',
        '讓錯誤訊息的元件直接讀基礎 token `--red-700`：少一層別名，鏈比較短，查值的時候也比較快',
        '加一個語意 token `--color-danger: var(--red-700)`，錯誤訊息讀它',
      ],
      answer: 3,
      explanation: '值已經在色票裡，缺的是「錯誤」這個用途，所以要加的是語意 token，並指向既有的基礎 token。再加一格紅色只是重複；寫死色碼回到扁平清單；元件直接讀 `--red-700` 雖然鏈比較短，卻跳過了語意層，哪天錯誤改用另一個紅，就得找出每個用到 `--red-700` 的地方。',
    },
    {
      id: 'dsy03-q7', prompt: '下面哪一種情況，最適合加一個元件 token？',
      options: [
        '新的「訂閱電子報」按鈕和「加入購物車」是同一種按鈕，外觀完全一樣',
        '對話框的內距要比卡片寬鬆，而且之後要能單獨調整',
        '品牌小組在色階補上一格新的藍，還沒有人要用',
        '價格文字要和一般內文同色',
      ],
      answer: 1,
      explanation: '元件 token 是一個元件自己的旋鈕，用在需要單獨調整的地方：`--dialog-padding: var(--space-6)` 讓對話框可以和卡片分開調。同一種按鈕應該沿用 `--button-bg`；還沒有用途的新顏色先加進色票（基礎 token）；價格沿用 `--color-text` 就好。',
    },
    {
      id: 'dsy03-q8', prompt: '書籍頁的練習全部通過了：調整色階後兩個按鈕都跟著變，白字也達到 AA。下面哪一個說法最恰當？',
      options: [
        '這一頁已經符合 WCAG 的全部要求',
        '潮汐的 token 命名已經沒有問題',
        '檢查確認的是量到的事：這兩個按鈕跟著基礎 token 改變，量到的白字在那一刻達到 AA；命名與其他文字的對比要另外檢查',
        '之後再改任何基礎 token，整個產品都保證清楚可讀',
      ],
      answer: 2,
      explanation: '頁面檢查確認的是幾件量得到的事：改版之後元件跟著變、同一種按鈕的底色一致、指定元素的文字在檢查的那一刻達到 WCAG 1.4.3 的 AA。它不證明命名的好壞，不代表頁面符合 WCAG 的全部要求，也不保證下一次改色之後每一段文字仍然清楚；那要在改版前重新檢查。',
    },
  ],
  webCode: {
    modes: ['beginner', 'intermediate'],
    examples: [flatVsTiers, chain, spacing],
    exercises: [alias, chainExercise],
  },
  cases: {
    scenarios: [tokens, requests],
    exercises: [
      {
        id: 'dsy03-x-tiers', kind: 'classify', scenario: 'dsy03-tokens', title: '把搬遷中的清單歸到三層',
        statement: '依潮汐的規則，把十二個 token 歸到三層之一，或挑出要整理的。基礎 token：名字是色名加深淺或尺度的格數，值是實際的色碼或長度。語意 token：名字以 `--color-` 加用途開頭，值指向一個基礎 token。元件 token：名字以元件開頭，值指向語意 token（潮汐的間距沒有語意層，元件的間距直接指向間距尺度）。名字與值對不上任何一層的，歸到「要整理」。',
        items: Object.keys(TIER_ANSWER),
        categories: [
          { id: 'base', label: '基礎 token' },
          { id: 'semantic', label: '語意 token' },
          { id: 'component', label: '元件 token' },
          { id: 'tidy', label: '要整理：名字與值對不上任何一層' },
        ],
        answer: TIER_ANSWER,
        hints: [
          '每張卡片都要看兩件事：名字說的是什麼，值是色碼還是另一個 token。兩件事都符合，才屬於那一層。',
          '「島嶼咖啡的品牌色」聽起來像用途，但看看它的名字與值。',
          '名字以 --color- 開頭，值卻是色碼：調整色階時它會跟著變嗎？',
          '基礎 token 可以指向別人嗎？',
        ],
        explanation: '基礎 token：`--blue-700`、`--teal-700`、`--space-4`，名字只說是什麼，值是實際的色碼與長度；島嶼咖啡的青綠色也只是色票的一格，「用在哪裡」要由語意 token 決定。語意 token：`--color-action`、`--color-border`、`--color-surface`，說用途，指向基礎 token。元件 token：`--button-bg`、`--button-text`、`--card-padding`；卡片的內距直接指向間距尺度，符合潮汐「間距沒有語意層」的規則。要整理的三個：`--primary` 的名字說不出用途，值又是寫死的色碼，要換成語意 token 並把用到它的元件改過去；`--color-link` 名字是語意，值卻寫死，要改成指向基礎 token（例如 `var(--blue-700)`），或者在團隊認定連結就是主要動作時拿掉它，讓連結直接讀 `--color-action`；`--blue-500: var(--color-action)` 是往上指的別名，色階的一格會跟著用途改變，應該改回實際的色碼。整理的做法不只一種；這一題只判斷它們現在對不上任何一層。',
        mistakes: [
          { answer: { ...TIER_ANSWER, 't-link': 'semantic' }, rule: 'classify.category', why: '名字以 --color- 開頭，就當成語意 token；但值是寫死的 #1e5bb8，調整色階時它不會跟著變。語意 token 的值要指向基礎 token。' },
          { answer: { ...TIER_ANSWER, 't-teal': 'semantic' }, rule: 'classify.category', why: '「品牌色」聽起來像用途，但 --teal-700 的名字只說是什麼顏色，值是色碼：它是基礎 token。它用在哪裡，要由語意 token 指向它來決定。' },
          { answer: { ...TIER_ANSWER, 't-card': 'tidy' }, rule: 'classify.category', why: '以為元件只能指向語意 token；但潮汐的間距沒有語意層，--card-padding 指向 --space-4 正是規則允許的寫法。' },
          { answer: { ...TIER_ANSWER, 't-up': 'base' }, rule: 'classify.category', why: '名字像色階的一格，就歸到基礎 token；但它的值往上指向語意 token，色階會跟著用途改變。基礎 token 的值永遠是實際的色碼。' },
        ],
      },
      {
        id: 'dsy03-x-place', kind: 'classify', scenario: 'dsy03-requests', title: '八個需求，各放在哪一層',
        statement: '依本課「一個新的值該放在哪一層」的四個問題，替每個需求決定：加一個基礎 token、加一個語意 token、加一個元件 token，或不用新增、沿用已經有的 token。',
        items: Object.keys(PLACE_ANSWER),
        categories: [
          { id: 'base', label: '加一個基礎 token' },
          { id: 'semantic', label: '加一個語意 token' },
          { id: 'component', label: '加一個元件 token' },
          { id: 'reuse', label: '不用新增：沿用既有的 token' },
        ],
        answer: PLACE_ANSWER,
        hints: [
          '先問：需要的值已經在色票或尺度裡了嗎？不在，而且還沒有固定的用途，就是一個新的基礎 token。',
          '值已經有了，缺的是一個說用途的名字嗎？那是語意 token。',
          '只有一個元件需要「之後能單獨調整」，才需要元件 token；和既有元件完全一樣的，就沿用。',
        ],
        explanation: '加基礎 token：更深的藍 #0a2342 還沒有用途，先進色階（例如 `--blue-950`）；32px 不在尺度裡，加 `--space-8`。加語意 token：「錯誤」與「不能使用的表面」都是新的用途，值已經在色票裡，所以加 `--color-danger: var(--red-700)`、`--color-surface-disabled: var(--gray-100)`。加元件 token：標籤與對話框都要能單獨調整，所以加 `--tag-bg: var(--color-action)`、`--dialog-padding: var(--space-6)`；標籤一開始仍指向主要動作色，看起來不變，之後只改它自己。沿用：訂閱按鈕就是同一種按鈕，讀 `--button-bg`；價格讀 `--color-text`。名稱都是示意的；團隊也可能決定不幫一次性的需求加 token，但只要決定了要加，該放的層就由上面這幾個問題決定。',
        mistakes: [
          { answer: { ...PLACE_ANSWER, 'r-subscribe': 'component' }, rule: 'classify.category', why: '新的按鈕不需要新的旋鈕：它和「加入購物車」是同一種按鈕，沿用 --button-bg。多一個 --subscribe-bg，改版時要改的地方就變成兩個，兩個按鈕也可能漸漸變得不一樣。' },
          { answer: { ...PLACE_ANSWER, 'r-danger': 'base' }, rule: 'classify.category', why: '--red-700 已經在色票裡，再加一格紅色只是重複。缺的是「錯誤」這個用途，要加的是指向 --red-700 的語意 token。' },
          { answer: { ...PLACE_ANSWER, 'r-blue': 'semantic' }, rule: 'classify.category', why: '這格藍還沒有任何用途，就先發明一個語意名字（例如 --color-promo），名字很快就會和實際用法對不上。沒有用途的新值，先進色票。' },
          { answer: { ...PLACE_ANSWER, 'r-tag': 'reuse' }, rule: 'classify.category', why: '標籤現在直接讀 --color-action 沒有錯，但需求說的是之後要只調標籤、不影響按鈕與連結：那正是元件 token 的用處。' },
        ],
      },
    ],
  },
};
