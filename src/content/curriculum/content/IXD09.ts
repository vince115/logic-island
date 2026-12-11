import type { CaseScenario } from '@/lib/case/types';
import { designExercise } from '@/lib/webcode/controls';
import type { WebControl, WebExample, WebExercise } from '@/lib/webcode/lesson';
import type { LessonContent } from '../schema';

/*
 * IXD09 鍵盤與螢幕閱讀器的使用情境 (IXD-1b). Keyboard-only use and screen-reader use taught as usage scenarios of 島嶼書店:
 * the focus order follows the visual and reading order, the focus and the skip link can be seen, components expose a
 * name, a role and a state, and a keyboard walk-through becomes a log of problems to fix. The principles and WCAG's
 * levels are IXD08's (cited by title only); navigation patterns are IXD07's (one sentence).
 * Pages: a search results page observed with W5 (headings, tab and focus, the icon cart link's name, a sort control that
 * is a div and is skipped by Tab); a book page whose buttons answer Enter and Space and update aria-expanded and
 * aria-pressed. Exercises: beginner panel (tokens): the buttons' visual order matches the Tab order (rank by left, B), and
 * the forced :focus-visible outline is at least 2px (scale, B) and 3:1 against the card (contrast part outline, A, WCAG
 * 1.4.11, the only criterion measured); intermediate panel (tokens): the skip link stays out of view at rest (box) and
 * is on screen and on top when focused (W17 forced state, hit), then Enter moves the focus to main; advanced (W18c, the
 * cart's markup): a positive tabindex removed, the skip link's target id matched, a clickable span made a native button
 * with a name that says which book. W5 checks carry no category and their labels say they are this site's simplified
 * rule, not a screen reader's output.
 * Engine gaps, worked around: the harness does not follow a #fragment link with the focus, so each page's own script
 * moves the focus to the link's target (stated in the page and the text); Tab from an element that is not a tab stop
 * (main with tabindex="-1") restarts at the first stop, so no check presses Tab after the focus reaches main; arrow keys
 * are not emulated, so a radio group's arrow keys appear only in the case log (CA1).
 * Cases: an order exercise for the checkout's address step (a partial order: a help link may come right before or right
 * after its field), and a CA1 classification of a keyboard-only test log into 看不到焦點／焦點順序錯／操作不到／名稱不清楚,
 * plus entries that work as expected.
 */

/** A bookshop page: its own styles first, then style.css (the panel's CSS applies last), then its own script. */
const page = (title: string, style: string, body: string, script: string) => `<!DOCTYPE html>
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
  <script>
${script}
  </script>
</body>
</html>`;

// ---- the search results page, walked with the keyboard (example) ----------------------------------------------------
const RESULTS_HTML = String.raw`<header class="top">
  <a class="logo" href="#home">島嶼書店</a>
  <form class="search" role="search">
    <label for="q">搜尋書名或作者</label>
    <input id="q" type="search" value="海">
    <button type="submit">搜尋</button>
  </form>
  <a class="cart-link" href="#cart" aria-label="購物車，2 本"><svg width="24" height="24" viewBox="0 0 24 24" aria-hidden="true"><path d="M3 4h3l2 11h11l2-8H7" fill="none" stroke="currentColor" stroke-width="2"/></svg><span class="count" aria-hidden="true">2</span></a>
</header>
<main>
  <h1>「海」的搜尋結果</h1>
  <div class="tools">
    <span class="found">找到 3 本</span>
    <div class="sort">依價格排序</div>
  </div>
  <ol class="results">
    <li data-price="320"><h2><a id="r1" href="#sea-notes">海風的筆記</a></h2><p>林小島 著・NT$ 320</p></li>
    <li data-price="280"><h2><a id="r2" href="#tide">退潮之後的海岸</a></h2><p>陳海音 著・NT$ 280</p></li>
    <li data-price="450"><h2><a id="r3" href="#sea-map">海圖與燈塔</a></h2><p>王小舟 著・NT$ 450</p></li>
  </ol>
</main>`;
const RESULTS_CSS = String.raw`body { margin: 0; font-family: sans-serif; color: #1d2b42; background-color: #ffffff; }
.top { display: flex; flex-wrap: wrap; align-items: center; gap: 12px; padding: 12px 16px; border-bottom: 1px solid #d5dbe3; }
.logo { color: #1d2b42; font-size: 20px; font-weight: 700; text-decoration-line: none; }
.search { display: flex; flex-wrap: wrap; align-items: center; gap: 8px; }
.search label { font-size: 14px; }
.search input { width: 8em; padding: 6px 8px; border: 1px solid #6b7280; border-radius: 6px; font-size: 16px; }
.search button { padding: 6px 12px; border: 0; border-radius: 6px; background-color: #1e5bb8; color: #ffffff; font-size: 16px; }
.cart-link { display: inline-flex; align-items: center; gap: 4px; color: #1d2b42; }
main { padding: 16px; }
h1 { margin: 0 0 12px; font-size: 20px; }
.tools { display: flex; align-items: center; justify-content: space-between; max-width: 400px; margin: 0 0 8px; font-size: 14px; }
.sort { padding: 4px 10px; border: 1px solid #6b7280; border-radius: 6px; cursor: pointer; }
.results { max-width: 400px; margin: 0; padding-left: 20px; }
.results h2 { margin: 8px 0 2px; font-size: 17px; }
.results p { margin: 0; font-size: 14px; color: #4a5568; }
a:focus-visible, button:focus-visible, input:focus-visible { outline: 3px solid #1e5bb8; outline-offset: 2px; }`;
const RESULTS_JS = String.raw`// 依價格排序：只聽滑鼠的 click。它是一個 div：Tab 到不了，也沒有按鈕的角色
document.querySelector('.sort').addEventListener('click', () => {
  const list = document.querySelector('.results');
  [...list.children]
    .sort((a, b) => Number(a.dataset.price) - Number(b.dataset.price))
    .forEach((item) => list.append(item));
});
// 示意：搜尋留在同一頁
document.querySelector('.search').addEventListener('submit', (event) => event.preventDefault());`;

const walk: WebExample = {
  id: 'ixd09-walk', title: '搜尋結果頁：只用鍵盤走一遍',
  description: '島嶼書店搜尋「海」的結果頁。先在預覽裡點一下頁面最上方，再只按 Tab 往前走、按 Shift+Tab 往回走：焦點依序經過店名、搜尋框、「搜尋」、購物車圖示，接著直接跳到第一筆結果。「依價格排序」用滑鼠按得到，鍵盤卻走不到。事實清單用本站簡化的規則記下標題的大綱、焦點停在哪裡，以及元件的名稱與角色。',
  files: { html: RESULTS_HTML, css: RESULTS_CSS, js: RESULTS_JS },
  observe: [
    { check: 'headings', label: '標題的大綱完整：一個 h1 在最前面，每一筆結果是 h2，沒有跳級（螢幕閱讀器可以依標題跳著讀）' },
    { do: 'tab' },
    { do: 'tab' },
    { check: 'focus', selector: '#q', label: '從頁面開頭按兩次 Tab：經過店名，焦點到搜尋框（本站簡化的規則：依 HTML 的順序與 tabindex 推出 Tab 順序）' },
    { check: 'name', selector: '.cart-link', text: '購物車，2 本', label: '只有圖示的購物車連結，名稱是「購物車，2 本」（本站簡化的規則，不是螢幕閱讀器的輸出）' },
    { do: 'tab' },
    { do: 'tab' },
    { do: 'tab' },
    { check: 'focus', selector: '#r1', label: '再按三次 Tab：經過「搜尋」與購物車，焦點直接到第一筆結果，越過了「依價格排序」（本站簡化的規則）' },
    { check: 'role', selector: '.sort', role: 'generic', label: '「依價格排序」的角色是 generic：它是一個 div，不是按鈕，鍵盤也到不了（本站簡化的規則）' },
  ],
};

// ---- the book page: name, role and state (example) ------------------------------------------------------------------
const BOOK_HTML = String.raw`<main class="book">
  <h1>海風的筆記</h1>
  <p class="by">林小島 著・NT$ 320</p>
  <div class="actions">
    <button id="save" type="button" aria-pressed="false">加入書單</button>
    <button id="share" type="button" aria-label="分享這本書"><svg width="20" height="20" viewBox="0 0 20 20" aria-hidden="true"><circle cx="5" cy="10" r="2.5" fill="currentColor"/><circle cx="15" cy="4" r="2.5" fill="currentColor"/><circle cx="15" cy="16" r="2.5" fill="currentColor"/><path d="M7 9l6-4M7 11l6 4" stroke="currentColor" stroke-width="1.5"/></svg></button>
  </div>
  <button id="more" type="button" aria-expanded="false" aria-controls="info">出版資訊</button>
  <dl id="info" hidden>
    <dt>出版社</dt><dd>島嶼出版</dd>
    <dt>頁數</dt><dd>256 頁</dd>
  </dl>
  <p class="status" role="status"></p>
</main>`;
const BOOK_CSS = String.raw`body { margin: 0; padding: 16px; font-family: sans-serif; color: #1d2b42; background-color: #ffffff; }
h1 { margin: 0 0 4px; font-size: 22px; }
.by { margin: 0 0 12px; color: #4a5568; }
.actions { display: flex; gap: 8px; margin: 0 0 12px; }
button { padding: 6px 12px; border: 1px solid #1e5bb8; border-radius: 6px; background-color: #ffffff; color: #1e5bb8; font-family: inherit; font-size: 15px; cursor: pointer; }
#save[aria-pressed="true"] { background-color: #1e5bb8; color: #ffffff; }
#share { display: inline-flex; align-items: center; }
#info { margin: 12px 0 0; }
#info dt { font-weight: 700; }
#info dd { margin: 0 0 8px; }
.status { margin: 12px 0 0; font-size: 14px; color: #4a5568; }
button:focus-visible { outline: 3px solid #174a96; outline-offset: 2px; }`;
const BOOK_JS = String.raw`// 出版資訊：展開或收合，並把 aria-expanded 改成現在的狀態
const more = document.getElementById('more');
const info = document.getElementById('info');
more.addEventListener('click', () => {
  const open = more.getAttribute('aria-expanded') !== 'true';
  more.setAttribute('aria-expanded', String(open));
  info.hidden = !open;
});
// 加入書單：切換按鈕，按一下加入、再按一下取消，狀態寫在 aria-pressed
const save = document.getElementById('save');
save.addEventListener('click', () => {
  save.setAttribute('aria-pressed', String(save.getAttribute('aria-pressed') !== 'true'));
});
// 分享：示意
document.getElementById('share').addEventListener('click', () => {
  document.querySelector('.status').textContent = '（示意）打開了分享的選項。';
});`;

const announce: WebExample = {
  id: 'ixd09-announce', title: '書籍頁：名稱、角色與狀態',
  description: '《海風的筆記》的書籍頁有三個按鈕：「加入書單」是切換按鈕，分享按鈕只有圖示，「出版資訊」可以展開。用 Tab 走到「出版資訊」，按 Enter 展開、再按一次收合；走到「加入書單」，按空白鍵。事實清單記下每個按鈕的名稱與角色（本站簡化的規則），以及按鍵之後頁面的指令稿改了哪個狀態屬性。',
  files: { html: BOOK_HTML, css: BOOK_CSS, js: BOOK_JS },
  observe: [
    { check: 'name', selector: '#share', text: '分享這本書', label: '只有圖示的分享按鈕，名稱是「分享這本書」，來自 `aria-label`（本站簡化的規則，不是螢幕閱讀器的輸出）' },
    { check: 'role', selector: '#more', role: 'button', label: '「出版資訊」的角色是 button：原生的 `<button>` 自帶這個角色（本站簡化的規則）' },
    { check: 'attr', selector: '#more', name: 'aria-expanded', value: 'false', label: '一開始 `aria-expanded="false"`：狀態是「收合」' },
    { do: 'key', selector: '#more', key: 'Enter' },
    { check: 'attr', selector: '#more', name: 'aria-expanded', value: 'true', label: '在「出版資訊」上按 Enter，頁面的指令稿展開內容，並把 `aria-expanded` 改成 `true`' },
    { do: 'key', selector: '#save', key: ' ' },
    { check: 'attr', selector: '#save', name: 'aria-pressed', value: 'true', label: '在「加入書單」上按空白鍵，`aria-pressed` 變成 `true`：改變的是狀態，不只是外觀' },
  ],
};

// ---- new books: the visual order and a visible focus (exercise 1, beginner panel) --------------------------------------
const NEW_BOOKS = page('新書到貨', `    body { margin: 0; padding: 16px; font-family: sans-serif; color: #1d2b42; background-color: #f4f6f9; }
    h1 { margin: 0 0 12px; font-size: 20px; }
    .card { max-width: 360px; margin: 0 0 12px; padding: 16px; border: 1px solid #d5dbe3; border-radius: 8px; background-color: #ffffff; }
    .card h2 { margin: 0 0 4px; font-size: 18px; }
    .card h2 a { color: #1d2b42; }
    .price { margin: 0 0 12px; font-size: 14px; color: #4a5568; }
    .actions { display: flex; flex-direction: var(--actions-direction); gap: 12px; }
    .actions button { padding: 8px 14px; border-radius: 6px; font-family: inherit; font-size: 15px; cursor: pointer; }
    .cart { border: 0; background-color: #1e5bb8; color: #ffffff; }
    .save { border: 1px solid #1e5bb8; background-color: #ffffff; color: #1e5bb8; }
    a:focus-visible, button:focus-visible { outline: var(--focus-width) solid var(--focus-color); outline-offset: 2px; }
    .status { margin: 0; font-size: 14px; color: #4a5568; }`, `  <h1>新書到貨</h1>
  <article class="card">
    <h2><a href="#sea-notes">海風的筆記</a></h2>
    <p class="price">林小島 著・NT$ 320</p>
    <div class="actions">
      <button class="cart" id="cart-1" type="button">加入購物車</button>
      <button class="save" id="save-1" type="button">加入書單</button>
    </div>
  </article>
  <article class="card">
    <h2><a href="#plants">島上的植物圖鑑</a></h2>
    <p class="price">陳海音 著・NT$ 450</p>
    <div class="actions">
      <button class="cart" id="cart-2" type="button">加入購物車</button>
      <button class="save" id="save-2" type="button">加入書單</button>
    </div>
  </article>
  <p class="status" role="status"></p>`, `    // 示意：兩種按鈕都在狀態列說出結果
    const status = document.querySelector('.status');
    document.querySelectorAll('.card').forEach((card) => {
      const title = card.querySelector('h2').textContent;
      card.querySelector('.cart').addEventListener('click', () => { status.textContent = '《' + title + '》已加入購物車。'; });
      card.querySelector('.save').addEventListener('click', () => { status.textContent = '《' + title + '》已加入你的書單。'; });
    });`);

const FOCUS_ORDER = '畫面上「加入購物車」在「加入書單」的左邊：看到的順序和 Tab 的順序一致（本課規範）';
const FOCUS_WIDTH = '鍵盤焦點的外框至少 2px（本課規範）';
const FOCUS_CONTRAST = '鍵盤焦點的外框和旁邊的白色背景至少 3:1（WCAG 1.4.11）';

const actionsDirection: WebControl = { id: 'actions-direction', label: '兩個按鈕的排列方向（--actions-direction）', target: { variable: '--actions-direction' }, input: 'keyword',
  values: ['row', 'row-reverse'], names: ['照 HTML 的順序（加入購物車在左）', '反過來排（加入購物車在右）'] };

const visibleFocus = designExercise({
  id: 'ixd09-x-focus', title: '新書到貨：焦點的順序與外框',
  statement: '「新書到貨」的每張書卡有兩個按鈕。HTML 裡「加入購物車」在前、「加入書單」在後，所以按 Tab 會先到「加入購物車」；但畫面用 `flex-direction: row-reverse` 把它畫在右邊，焦點從右邊跳回左邊。鍵盤焦點的外框也只有 1px 的淺藍色，在白色的卡片上幾乎看不見。用三個控制項修好：按鈕的排列方向、焦點外框的粗細與顏色。這些控制項設的是頁面的設計值，例如 `--focus-width`，頁面的樣式寫成 `outline: var(--focus-width) solid var(--focus-color)`。想在預覽裡看焦點的樣子，可以在預覽裡按 Tab，或在預覽上方的狀態切換器替第一本書的「加入書單」選「鍵盤焦點」。只要操作控制項，不需要寫 CSS。',
  hints: [
    'Tab 的順序由 HTML 決定，控制項改不到 HTML；能改的是畫面：讓按鈕照 HTML 的順序排，看到的順序就和 Tab 一致。',
    '外框至少 2px；顏色在白底上要至少 3:1，例如深藍色 #174a96（約 8.5:1）。淺藍色 #9ec5ff 在白底上不到 2:1。',
    '檢查會先按三次 Tab 確認焦點的順序，再強制第一本書的「加入書單」進入鍵盤焦點的狀態，量它的外框。',
  ],
  explanation: '參考解答：按鈕照 HTML 的順序排（row），焦點外框 3px、顏色 #174a96。這一頁原本有兩個鍵盤使用者會遇到的問題。第一個是順序：Tab 依 HTML 的順序走，`row-reverse` 只改了畫的位置，焦點因此從右邊的「加入購物車」跳回左邊的「加入書單」，看著畫面的人要重新找焦點在哪裡；聽螢幕閱讀器的人聽到的順序也和畫面相反。修正的方向是讓畫面跟著 HTML，或者改 HTML 讓它跟著畫面，兩者一致就好；這一題只能改畫面，所以選 row。檢查的前兩項（按 Tab 之後焦點在哪裡）是本站簡化的規則，不管面板怎麼調都會通過：它們說的是 HTML 的事實，第三項才比較畫面。第二個問題是外框：1px 的淺藍色在白底上不到 2:1，鍵盤使用者等於沒有「你在這裡」的標記。焦點外框至少 2px 是本課規範（B），也可以用更粗的外框、外加一圈深色的底，或把整個按鈕的底色換掉；外框和旁邊背景的 3:1 量的是 WCAG 1.4.11（A），只量到頁面替焦點寫的那一條規則。通過這些檢查是必要條件，不代表整頁的焦點都看得見，也不代表這一頁符合 WCAG：其他元件的焦點、捲動時會不會被蓋住，還要自己用鍵盤走一遍。',
  fixed: { html: NEW_BOOKS },
  design: {
    mode: 'beginner',
    controls: [
      actionsDirection,
      { id: 'focus-width', label: '鍵盤焦點外框的粗細（--focus-width）', target: { variable: '--focus-width' }, input: 'scale', unit: 'px', values: [1, 2, 3, 4] },
      { id: 'focus-color', label: '鍵盤焦點外框的顏色（--focus-color）', target: { variable: '--focus-color' }, input: 'color' },
    ],
    initial: { 'actions-direction': 'row-reverse', 'focus-width': 1, 'focus-color': '#9ec5ff' },
  },
  solution: { 'actions-direction': 'row', 'focus-width': 3, 'focus-color': '#174a96' },
  steps: [
    { do: 'tab' },
    { do: 'tab' },
    { check: 'focus', selector: '#cart-1', label: '從頁面開頭按兩次 Tab：經過第一本書的書名，焦點到「加入購物車」（本站簡化的規則：依 HTML 的順序推出）' },
    { do: 'tab' },
    { check: 'focus', selector: '#save-1', label: '再按一次 Tab，焦點到「加入書單」（本站簡化的規則）' },
    { check: 'rank', category: 'B', selectors: ['.cart', '.save'], by: 'left', label: FOCUS_ORDER },
    { do: 'state', selector: '#save-1', state: 'focus-visible' },
    { check: 'scale', category: 'B', selector: '#save-1', properties: ['outline-width'], min: 2, label: FOCUS_WIDTH },
    { check: 'contrast', category: 'A', selector: '#save-1', part: 'outline', label: FOCUS_CONTRAST },
  ],
  mistakes: [
    { state: { 'focus-width': 3, 'focus-color': '#174a96' }, fails: FOCUS_ORDER,
      why: '外框又粗又清楚了，按鈕卻還是反過來排：按 Tab 時焦點先到右邊的「加入購物車」，再跳回左邊。焦點看得見，順序仍然和畫面相反。' },
    { state: { 'actions-direction': 'row', 'focus-color': '#174a96' }, fails: FOCUS_WIDTH,
      why: '順序與顏色都對了，外框卻只有 1px：一條細線貼在按鈕外面，很容易和按鈕自己的邊框混在一起。本課要求焦點外框至少 2px。' },
    { state: { 'actions-direction': 'row', 'focus-width': 3 }, fails: FOCUS_CONTRAST,
      why: '外框加粗了，顏色卻還是淺藍色 #9ec5ff，在白色卡片上不到 2:1：畫出來的外框，不等於看得見的外框。' },
  ],
  states: [{ selector: '#save-1', label: '第一本書的加入書單' }],
});

// ---- the novel category page: a skip link (exercise 2, intermediate panel) --------------------------------------------
const CATEGORY = page('小說', `    body { margin: 0; font-family: sans-serif; color: #1d2b42; background-color: #ffffff; }
    .top { position: relative; padding: 12px 16px; border-bottom: 1px solid #d5dbe3; }
    .skip { position: absolute; left: 8px; top: calc(8px - var(--skip-rest)); z-index: 1; box-sizing: border-box; height: 40px; padding: 8px 16px; border-radius: 6px; background-color: #1d2b42; color: #ffffff; font-size: 16px; line-height: 24px; }
    .skip:focus-visible { top: calc(8px - var(--skip-focus)); outline: 3px solid #1e5bb8; outline-offset: 2px; }
    .logo { display: inline-block; margin: 0 0 8px; color: #1d2b42; font-size: 20px; font-weight: 700; text-decoration-line: none; }
    .cats { display: flex; flex-wrap: wrap; gap: 4px 16px; margin: 0; padding: 0; list-style: none; }
    .cats a { color: #1e5bb8; }
    main { padding: 16px; }
    h1 { margin: 0 0 8px; font-size: 20px; }
    .books { margin: 0; padding-left: 20px; line-height: 1.8; }`, `  <header class="top">
    <a class="skip" href="#main">跳至主要內容</a>
    <a class="logo" href="#home">島嶼書店</a>
    <nav aria-label="書籍分類">
      <ul class="cats">
        <li><a href="#novel" aria-current="page">小說</a></li>
        <li><a href="#essay">散文</a></li>
        <li><a href="#nature">自然</a></li>
        <li><a href="#travel">旅行</a></li>
        <li><a href="#history">歷史</a></li>
        <li><a href="#art">藝術</a></li>
        <li><a href="#kids">童書</a></li>
      </ul>
    </nav>
  </header>
  <main id="main" tabindex="-1">
    <h1>小說</h1>
    <ul class="books">
      <li><a href="#lighthouse">燈塔看守人</a></li>
      <li><a href="#tide">退潮之後</a></li>
      <li><a href="#harbor">港邊的書信</a></li>
    </ul>
  </main>`, `    // 示意：本站的檢查不會真的跟著連結跳轉，這段指令稿代替瀏覽器，把焦點移到「跳至主要內容」指向的元素
    document.querySelector('.skip').addEventListener('click', (event) => {
      const target = document.getElementById(event.currentTarget.getAttribute('href').slice(1));
      if (target) target.focus();
    });`);

const SKIP_HIDDEN = '平常（焦點不在它身上時），「跳至主要內容」整個收在畫面上緣之外';
const SKIP_SHOWN = '鍵盤焦點落在「跳至主要內容」時，它的中心點在畫面內，而且畫在最上層';

const skipLink = designExercise({
  id: 'ixd09-x-skip', title: '小說分類頁：跳至主要內容',
  statement: '小說分類頁的頁首有店名與七個分類連結，每一頁都一樣。用鍵盤的人每換一頁，都要先按過這一排才到得了書單，所以頁首的第一個元素是「跳至主要內容」：平常收在畫面外，焦點到了才出現，按 Enter 把焦點移到主要內容。現在它平常收好了，焦點到了卻沒有出來。兩個控制項決定它往上收起的距離：一個是平常（`--skip-rest`），一個是鍵盤焦點在它身上時（`--skip-focus`）；0px 就是停在頁首左上角。面板產生的 CSS 有註解，說明每一條宣告來自哪一個控制項。想看焦點到了的樣子，在預覽裡按 Tab，或在狀態切換器替「跳至主要內容」選「鍵盤焦點」。只要操作控制項，不需要寫 CSS。',
  hints: [
    '平常要收起來：收起的距離要大於連結本身的高度（40px）加上它離頁首上緣的 8px。',
    '焦點到了要完整出現：讓它停在頁首左上角，也就是收起的距離是 0px。只收一半，連結就有一半在畫面外。',
    '不要讓它平常也停在左上角：那裡是店名的位置，連結會一直蓋住店名。',
  ],
  explanation: '參考解答：平常收起 64px，鍵盤焦點在它身上時是 0px。「跳至主要內容」解決的是重複區塊：頁首的店名與分類連結每一頁都有，用滑鼠的人一眼就跳過，用鍵盤的人每一頁都要按過一輪 Tab，有了它，按一次 Tab、一次 Enter 就到書單。把它收在畫面外、焦點到了才出現，是常見的做法，平常不佔版面；但焦點到了一定要完整出現，否則畫面上看不出第一個 Tab 停在哪裡，也看不出有這條捷徑。不能用 `display: none` 或 `visibility: hidden` 來收，那會讓它離開 Tab 順序。一直顯示在頁首的「跳至主要內容」也是合理的選擇，只要替它留出位置，不要蓋住店名。檢查的第一項量平常的位置，第二項（按 Tab 之後焦點在哪裡）是本站簡化的規則，第三項強制鍵盤焦點的狀態後看它是不是在畫面內、在最上層，最後按 Enter 確認焦點移到 main。按下連結後移動焦點的，是這一頁的指令稿代替瀏覽器做的；真的瀏覽器會自己做。之後再按 Tab 會到書單的第一本書，這一步本站的模擬做不到（它會從頁面的開頭重新開始），請在自己的瀏覽器裡試。',
  fixed: { html: CATEGORY },
  design: {
    mode: 'intermediate',
    controls: [
      { id: 'skip-rest', label: '平常：往上收起的距離（--skip-rest）', target: { variable: '--skip-rest' }, input: 'scale', unit: 'px', values: [0, 32, 64] },
      { id: 'skip-focus', label: '鍵盤焦點：往上收起的距離（--skip-focus）', target: { variable: '--skip-focus' }, input: 'scale', unit: 'px', values: [0, 32, 64] },
    ],
    initial: { 'skip-rest': 64, 'skip-focus': 64 },
  },
  solution: { 'skip-focus': 0 },
  steps: [
    { check: 'box', selector: '.skip', measure: 'bottom', value: 0, op: 'max', label: SKIP_HIDDEN },
    { do: 'tab' },
    { check: 'focus', selector: '.skip', label: '從頁面開頭按一次 Tab，焦點先到「跳至主要內容」（本站簡化的規則）' },
    { do: 'state', selector: '.skip', state: 'focus-visible' },
    { check: 'hit', selector: '.skip', top: '.skip', label: SKIP_SHOWN },
    { do: 'key', selector: '.skip', key: 'Enter' },
    { check: 'focus', selector: '#main', label: '在「跳至主要內容」上按 Enter，焦點移到 main，也就是主要內容（本站簡化的規則）' },
  ],
  mistakes: [
    { state: { 'skip-rest': 0, 'skip-focus': 0 }, fails: SKIP_HIDDEN,
      why: '兩個都設成 0px，連結一直停在頁首左上角，焦點到了當然看得見；但平常它也蓋在店名上。想讓它一直顯示也可以，那要替它留出自己的位置，不是疊在店名上面。' },
    { state: { 'skip-focus': 32 }, fails: SKIP_SHOWN,
      why: '焦點到了只往下移一半：連結的上半截還在畫面外，只露出一條深色的邊，「跳至主要內容」這幾個字也被切掉了：焦點停在哪裡、這條捷徑是什麼，畫面上都看不出來。' },
  ],
  states: [{ selector: '.skip', label: '跳至主要內容' }],
});

// ---- the cart's markup (exercise 3, advanced: W18c) --------------------------------------------------------------------
const cart = (skipTarget: string, remove: string, next: string) => `<header class="top">
  <a class="skip" href="#content">跳至主要內容</a>
  <a class="logo" href="#home">島嶼書店</a>
  <a class="account" href="#account">我的帳號</a>
</header>
<main id="${skipTarget}" tabindex="-1">
  <h1>購物車</h1>
  <ul class="lines">
    <li class="line">
      <span class="book">海風的筆記</span>
      ${remove}
    </li>
  </ul>
  <p class="total">小計 NT$ 320</p>
  ${next}
  <p class="status" role="status"></p>
</main>`;
const SPAN_REMOVE = '<span class="remove" id="remove-1">移除</span>';
const BUTTON_REMOVE = '<button class="remove" id="remove-1" type="button" aria-label="移除《海風的筆記》">移除</button>';
const NEXT_TABINDEX = '<a class="next" href="#checkout" tabindex="3">前往結帳</a>';
const NEXT = '<a class="next" href="#checkout">前往結帳</a>';
const CART_CSS = String.raw`body { margin: 0; font-family: sans-serif; color: #1d2b42; background-color: #ffffff; }
.top { position: relative; display: flex; align-items: center; justify-content: space-between; padding: 12px 16px; border-bottom: 1px solid #d5dbe3; }
.skip { position: absolute; left: 8px; top: -56px; z-index: 1; padding: 8px 16px; border-radius: 6px; background-color: #1d2b42; color: #ffffff; }
.skip:focus-visible { top: 8px; outline: 3px solid #1e5bb8; outline-offset: 2px; }
.logo { color: #1d2b42; font-size: 20px; font-weight: 700; text-decoration-line: none; }
.account { color: #1e5bb8; }
main { padding: 16px; }
h1 { margin: 0 0 12px; font-size: 20px; }
.lines { max-width: 360px; margin: 0; padding: 0; list-style: none; }
.line { display: flex; align-items: center; justify-content: space-between; gap: 12px; padding: 8px 0; border-bottom: 1px solid #d5dbe3; }
.remove { padding: 6px 12px; border: 1px solid #b3261e; border-radius: 6px; background-color: #ffffff; color: #b3261e; font-family: inherit; font-size: 15px; cursor: pointer; }
.total { margin: 12px 0; font-weight: 700; }
.next { display: inline-block; padding: 8px 16px; border-radius: 6px; background-color: #1e5bb8; color: #ffffff; text-decoration-line: none; }
.status { margin: 12px 0 0; font-size: 14px; color: #4a5568; }
a:focus-visible, button:focus-visible { outline: 3px solid #174a96; outline-offset: 2px; }`;
const CART_JS = String.raw`// 示意：本站的檢查不會真的跟著連結跳轉，這段指令稿代替瀏覽器，把焦點移到「跳至主要內容」指向的元素
document.querySelector('.skip').addEventListener('click', (event) => {
  const target = document.getElementById(event.currentTarget.getAttribute('href').slice(1));
  if (target) target.focus();
});
// 移除：拿掉這一本、更新小計，在狀態列說出結果，再把焦點放回主要內容（被移除的按鈕已經不在了）
const remove = document.getElementById('remove-1');
remove.addEventListener('click', () => {
  remove.closest('li').hidden = true;
  document.querySelector('.total').textContent = '小計 NT$ 0';
  document.querySelector('.status').textContent = '已移除《海風的筆記》，購物車是空的。';
  document.querySelector('main').focus();
});`;

const CART_FIRST = '從頁面開頭按一次 Tab，焦點先到「跳至主要內容」（本站簡化的規則：正數的 tabindex 先，再依 HTML 的順序）';
const CART_MAIN = '在「跳至主要內容」上按 Enter，焦點移到 main，也就是主要內容（本站簡化的規則）';
const CART_NAME = '「移除」的名稱說出要移除哪一本書（本站簡化的規則，不是螢幕閱讀器的輸出）';
const CART_REMOVED = '在「移除」上按 Enter，頁面的指令稿移除這本書，狀態列說出結果';

const cartMarkup: WebExercise = {
  id: 'ixd09-x-cart', title: '購物車的標記：順序、跳轉與原生按鈕',
  statement: '用鍵盤走一遍島嶼書店的購物車，會遇到三個問題，都出在 HTML。第一個 Tab 直接跳到最下面的「前往結帳」，因為它有 `tabindex="3"`。「跳至主要內容」指向 `#content`，頁面上卻沒有這個 `id`，按下去焦點不會移動。「移除」看起來是按鈕，其實是 `<span>`：Tab 到不了，按 Enter 也沒有反應，而且只說「移除」，沒說移除哪一本。請修改 HTML 片段：拿掉正數的 tabindex、讓跳轉的目標對上、把「移除」換成原生的按鈕並給它說出書名的名稱。這一頁的樣式與指令稿是固定的檔案，指令稿用 `id="remove-1"` 找到「移除」，請保留這個 `id`。',
  hints: [
    '`tabindex` 是正數的元素，會比其他所有元素先拿到焦點：把「前往結帳」的 `tabindex="3"` 整個刪掉。',
    '`href="#content"` 要對上一個 `id="content"` 的元素：把 `main` 的 `id` 改成 `content`（或把連結改成 `href="#main"`），兩邊一致即可；`main` 上的 `tabindex="-1"` 要保留，它才能接收指令稿移過去的焦點。',
    '把 `<span>` 換成 `<button type="button">`，保留 `class="remove"` 與 `id="remove-1"`；名稱寫在 `aria-label`，例如 `aria-label="移除《海風的筆記》"`。',
  ],
  explanation: '參考解答：刪掉「前往結帳」的 `tabindex="3"`；`main` 的 `id` 改成 `content`；「移除」改成 `<button class="remove" id="remove-1" type="button" aria-label="移除《海風的筆記》">移除</button>`。三個修改各自對應一種鍵盤使用者的障礙。正數的 `tabindex` 讓焦點順序和畫面脫節：第一個 Tab 就跳到頁面最下面，「跳至主要內容」與商品都被跳過；不寫 `tabindex`，順序就回到 HTML 的順序，也就是畫面的順序。跳轉的目標對不上時，連結按下去什麼都沒發生，捷徑等於不存在。「移除」用 `<span>` 加上按鈕的樣子，是只做給滑鼠看的按鈕；換成原生的 `<button>`，它就有 button 的角色、在 Tab 順序裡，按 Enter 或空白鍵也會按下它。只在 `<span>` 加上 `role="button"` 與 `tabindex="0"`，角色與焦點有了，按鍵的行為還要自己寫，這就是「原生元素優先」的原因。名稱寫出書名，是因為購物車通常有好幾本書，每一個都叫「移除」時，名稱分不出是哪一本；另一種做法是用 `aria-describedby` 指向書名。移除之後，被按的按鈕跟著那一行消失，指令稿把焦點放回 `main`，避免焦點掉到頁面的開頭。name 與 role 是本站簡化的規則，實際念出的內容依螢幕閱讀器而不同。',
  fixed: { css: CART_CSS, js: CART_JS },
  starter: { html: cart('main', SPAN_REMOVE, NEXT_TABINDEX) },
  solution: { html: cart('content', BUTTON_REMOVE, NEXT) },
  steps: [
    { do: 'tab' },
    { check: 'focus', selector: '.skip', label: CART_FIRST },
    { do: 'key', selector: '.skip', key: 'Enter' },
    { check: 'focus', selector: 'main', label: CART_MAIN },
    { check: 'role', selector: '#remove-1', role: 'button', label: '「移除」的角色是 button（本站簡化的規則）' },
    { check: 'name', selector: '#remove-1', text: '海風的筆記', match: 'includes', label: CART_NAME },
    { do: 'key', selector: '#remove-1', key: 'Enter' },
    { check: 'text', selector: '.status', text: '已移除', match: 'includes', label: CART_REMOVED },
  ],
  mistakes: [
    { files: { html: cart('content', BUTTON_REMOVE, NEXT_TABINDEX) }, fails: CART_FIRST,
      why: '跳轉與按鈕都修好了，「前往結帳」卻還留著 `tabindex="3"`：第一個 Tab 仍然跳到頁面最下面，越過了「跳至主要內容」與購物車裡的書。' },
    { files: { html: cart('main', BUTTON_REMOVE, NEXT) }, fails: CART_MAIN,
      why: '連結指向 `#content`，main 的 `id` 卻還是 `main`：頁面上找不到目標，按下 Enter 之後焦點留在原地，捷徑沒有作用。' },
    { files: { html: cart('content', '<span class="remove" id="remove-1" role="button" tabindex="0" aria-label="移除《海風的筆記》">移除</span>', NEXT) }, fails: CART_REMOVED,
      why: '`<span>` 加上 `role="button"` 與 `tabindex="0"`，角色、名稱與焦點都有了，按 Enter 卻沒有反應：原生按鈕會把 Enter 與空白鍵變成一次按下，`<span>` 不會。換成 `<button>` 就不必自己補這些行為。' },
    { files: { html: cart('content', '<button class="remove" id="remove-1" type="button">移除</button>', NEXT) }, fails: CART_NAME,
      why: '換成原生按鈕了，名稱卻只有「移除」：購物車有好幾本書時，每個按鈕都叫「移除」，名稱分不出是哪一本。' },
  ],
  design: { mode: 'advanced', edit: 'html' },
};

// ---- case analysis ----------------------------------------------------------------------------------------------------
const address: CaseScenario = {
  id: 'ixd09-address', title: '結帳的收件資料：十個可以操作的元素',
  description: '島嶼書店結帳流程的第二步「收件資料」。畫面由上而下排著十個可以用 Tab 到達的元素；下面的清單沒有照畫面的順序列，每一項都寫出它在畫面的哪裡。設計小組要決定它們的焦點順序。頁面是示意的。',
  cards: [
    { id: 'o-next', text: '「下一步：付款方式」按鈕：表單最下方，右邊。' },
    { id: 'o-street', text: '「街道地址」欄位：在縣市與鄉鎮市區的下一列。' },
    { id: 'o-why', text: '「為什麼需要手機？」連結：緊貼在「手機」標籤的右邊，打開一段說明。' },
    { id: 'o-skip', text: '「跳至主要內容」連結：在頁面最上方，平常收起，焦點到了才出現。' },
    { id: 'o-city', text: '「縣市」選單：在手機的下一列，左半邊。' },
    { id: 'o-name', text: '「收件人姓名」欄位：在「同訂購人」的下一列。' },
    { id: 'o-back', text: '「上一步」按鈕：表單最下方，左邊。' },
    { id: 'o-district', text: '「鄉鎮市區」選單：和縣市同一列，右半邊；它的選項依選好的縣市改變。' },
    { id: 'o-same', text: '「同訂購人」核取方塊：在表單最上方，勾選後自動填入訂購人的姓名與手機。' },
    { id: 'o-phone', text: '「手機」欄位：在姓名的下一列。' },
  ],
};

const log: CaseScenario = {
  id: 'ixd09-log', title: '一份鍵盤走查紀錄',
  description: '設計小組只用鍵盤、再開著螢幕閱讀器，在島嶼書店完成「搜尋、加入購物車、結帳」，記下十筆觀察。頁面與紀錄都是示意的；螢幕閱讀器念出的內容會因軟體與設定而不同。',
  cards: [
    { id: 'l-ring', text: '在搜尋結果頁按了五次 Tab：按 Enter 會打開某一本書，所以焦點確實在移動，畫面上卻看不出它停在哪一個元素上。' },
    { id: 'l-footer', text: '在結帳頁，「下一步」按鈕拿到焦點時，外框是一條淺灰色的細線，在白底上幾乎看不見。' },
    { id: 'l-jump', text: '在書籍頁按完「加入購物車」再按 Tab，焦點跳到頁尾的「聯絡我們」，再按一次才回到書名下方的「加入書單」。' },
    { id: 'l-reverse', text: '在購物車，「繼續購物」在左、「前往結帳」在右；按 Tab 卻先到右邊的「前往結帳」，再往左到「繼續購物」。' },
    { id: 'l-store', text: '在首頁，「門市資訊」的選單只在滑鼠移上去時展開；用 Tab 走到它，選單不會打開，裡面的連結也到不了。' },
    { id: 'l-apply', text: '在結帳頁，「套用折扣碼」看起來像按鈕，Tab 卻會跳過它，用鍵盤沒有辦法套用折扣碼。' },
    { id: 'l-remove', text: '開著螢幕閱讀器走到購物車每本書旁邊的 × 按鈕，聽到的只有「按鈕」，不知道它會移除哪一本書。' },
    { id: 'l-search', text: '頁首的搜尋框沒有看得見的標籤，只有灰色的提示字；開著螢幕閱讀器走到它，聽到的是「編輯文字」，沒有說要輸入什麼。' },
    { id: 'l-radio', text: '在「配送方式」的三個單選按鈕上，Tab 只停一次；按方向鍵，選取在「宅配」「超商取貨」「門市自取」之間移動。' },
    { id: 'l-skip', text: '在書單頁按第一次 Tab，左上角出現「跳至主要內容」；按 Enter 之後再按 Tab，焦點到書單的第一本書。' },
  ],
};
const LOG_ANSWER: Record<string, string> = {
  'l-ring': 'focus', 'l-footer': 'focus', 'l-jump': 'order', 'l-reverse': 'order',
  'l-store': 'operate', 'l-apply': 'operate', 'l-remove': 'name', 'l-search': 'name',
  'l-radio': 'ok', 'l-skip': 'ok',
};

// ---- the lesson -------------------------------------------------------------------------------------------------------
export const IXD09: LessonContent = {
  lessonId: 'IXD09',
  motivation: '有些讀者不用滑鼠：他們按 Tab 一格一格往前走，或者看不到畫面，靠螢幕閱讀器把元件一個一個讀出來。島嶼書店的搜尋結果頁上，「依價格排序」用鍵盤到不了；新書到貨頁的焦點外框淡得看不見，按鈕的位置也和 Tab 的順序相反；購物車的「移除」只說「移除」，不說是哪一本。這一課把「只用鍵盤」與「聽螢幕閱讀器」當成兩種使用情境，規劃焦點順序、讓焦點與「跳至主要內容」看得見、替元件補上名稱、角色與狀態，最後把走查的發現整理成一份必須修正的問題清單。',
  sections: [
    {
      id: 'ixd09-scenarios', title: '只用鍵盤、聽螢幕閱讀器：兩種使用情境',
      blocks: [
        { type: 'p', text: 'IXD08「無障礙原則：POUR 與 WCAG」整理了無障礙的原則與 WCAG 的等級；這一課不再重講，而是把其中兩種使用方式當成使用情境（usage scenario），實際走一遍島嶼書店的流程。' },
        { type: 'p', text: '只用鍵盤的人，可能是手不方便操作滑鼠的讀者、習慣用鍵盤的熟手，或是看不到畫面的讀者：螢幕閱讀器（screen reader）把畫面上的文字與元件讀成語音或點字，使用它的人通常也用鍵盤操作。這兩種情境共用同一個問題：不靠滑鼠、不靠眼睛找位置時，每一個操作還到得了、說得清楚嗎？下表是常見的按鍵慣例，實際的行為依元件與瀏覽器而定。' },
        { type: 'table', head: ['按鍵', '常見的作用'], rows: [
          ['Tab／Shift+Tab', '移到下一個／上一個可以操作的元素：連結、按鈕、欄位'],
          ['Enter', '打開連結、按下按鈕、送出表單'],
          ['空白鍵', '按下按鈕、勾選核取方塊；在一般的頁面上是往下捲動'],
          ['方向鍵', '在一組單選按鈕、選單或分頁標籤裡移動；在一般的頁面上是捲動'],
          ['Esc', '關閉對話框或展開的選單'],
        ] },
        { type: 'p', text: '本站的檢查用指令稿模擬按鍵，和真的瀏覽器有差別：Tab 依 HTML 的順序與 `tabindex` 找下一個元素（本站簡化的規則）；Enter 與空白鍵只替按鈕、連結與核取方塊做出瀏覽器的預設動作；方向鍵只有在頁面自己的指令稿處理時才有作用。所以方向鍵的行為留到最後一節的走查紀錄討論。下面的搜尋結果頁可以只用鍵盤走一遍。' },
        { type: 'example', id: 'ixd09-walk' },
        { type: 'p', text: '這一頁大部分走得通：搜尋框有看得見的標籤，只有圖示的購物車連結有說出內容的名稱，標題的大綱也完整。問題在「依價格排序」：它是一個 `div`，指令稿只聽滑鼠的 click，Tab 直接越過它。用滑鼠操作時看不出問題，只用鍵盤時卻沒有辦法排序。這種「看得到、用滑鼠按得到、鍵盤到不了」的元件，是鍵盤走查最常記下的問題之一。' },
      ],
    },
    {
      id: 'ixd09-order', title: '焦點順序：跟著畫面與閱讀的順序',
      blocks: [
        { type: 'p', text: '焦點順序（focus order）是按 Tab 時焦點經過元素的順序。瀏覽器預設依 HTML（DOM）的順序走，所以 CSS 把元素畫到別的位置時，焦點不會跟著搬家。WCAG 2.4.3 焦點順序（Focus Order）要求依序移動焦點時，順序要保留內容的意義與可操作性；它沒有規定唯一正確的順序，所以下表是本課的規範（B）。' },
        { type: 'table', head: ['本課的焦點順序規範', '為什麼'], rows: [
          ['焦點順序和畫面的閱讀順序一致：由上而下，同一列由左而右', '焦點往回跳時，看著畫面的人要重新找焦點；聽螢幕閱讀器的人聽到的順序也和畫面不同'],
          ['畫面的順序用 HTML 的順序決定', '`flex-direction: row-reverse`、`order`、絕對定位只改畫的位置，不改 Tab 的順序'],
          ['不用正數的 `tabindex`', '正數的元素會排到所有元素前面，整頁的順序就要另外維護，很容易和畫面脫節'],
          ['說明連結緊接在它說明的欄位前後', '「為什麼需要手機？」在手機欄位之前或之後都合理；離開它說明的欄位才是問題'],
          ['不能操作的元素不放進 Tab 順序', '替標題或說明文字加上 `tabindex="0"`，只會讓人多按幾次 Tab'],
        ] },
        { type: 'p', text: '規劃焦點順序時，先照畫面由上而下、由左而右列出可以操作的元素，再看哪幾對的先後是一定的（縣市要在鄉鎮市區之前，因為後者的選項依前者改變），哪幾對可以互換（說明連結在欄位之前或之後）。個案分析的第一題用結帳的「收件資料」練習；答案不只一種，只要每一對該有的先後都對了就好。' },
        { type: 'example', id: 'ixd09-address' },
      ],
    },
    {
      id: 'ixd09-visible', title: '看得見焦點：走查時的「你在這裡」',
      blocks: [
        { type: 'p', text: '只用鍵盤的人靠焦點指示（focus indicator）知道自己在哪裡：按下 Enter 之前，要先看得出焦點停在哪一個元件上。WCAG 2.4.7 焦點可見（Focus Visible）要求鍵盤焦點有看得見的指示。UI12「元件狀態：懸停、焦點、停用、錯誤」設計過焦點外框的樣子；這一節把它放回走查：一邊按 Tab，一邊問「我現在在哪裡？下一步會到哪裡？」' },
        { type: 'p', text: '設計練習的第一題是「新書到貨」：每張書卡的兩個按鈕在 HTML 裡是「加入購物車」在前，畫面卻用 `row-reverse` 把它畫在右邊；焦點外框只有 1px 的淺藍色。檢查先按三次 Tab，確認焦點依 HTML 的順序經過書名、「加入購物車」、「加入書單」（本站簡化的規則）；再比較兩個按鈕在畫面上的左右（本課規範）；最後強制第一本書的「加入書單」進入鍵盤焦點的狀態，量外框至少 2px（本課規範），以及外框和旁邊的白色背景至少 3:1，這個量法對應 WCAG 1.4.11（A）。' },
        { type: 'callout', tone: 'warning', title: '強制的焦點狀態，不等於真的用鍵盤走過', text: '練習的檢查用強制狀態，讓頁面替一個元素套上 `:focus-visible` 的規則，像開發者工具的「強制元素狀態」：它不移動焦點，也不會畫出瀏覽器預設的焦點外框，只量頁面自己替焦點寫的那一條規則。所以通過只代表那一條規則畫出的外框夠粗、和旁邊的背景夠清楚；頁面別處有沒有用 `outline: none` 把焦點藏起來、捲動時焦點會不會被固定的頁首蓋住，都要自己用鍵盤走一遍才知道。通過也不代表這一頁符合 WCAG。' },
      ],
    },
    {
      id: 'ixd09-skip', title: '跳至主要內容：略過每一頁都重複的區塊',
      blocks: [
        { type: 'p', text: '頁首的全域導覽是 IXD07「導覽模式」的主題；這裡只問一件事：每一頁都重複的那一排連結，鍵盤使用者要按幾次 Tab 才走得過去？島嶼書店的分類頁有店名與七個分類連結，每換一頁就要再走一輪。' },
        { type: 'p', text: '「跳至主要內容」（skip link）是頁面的第一個可以拿到焦點的連結，按下後焦點移到主要內容。WCAG 2.4.1 略過區塊（Bypass Blocks）要求有一種方法略過多個頁面重複的內容；跳過連結是其中一種做法，正確的標題與 `main`、`nav` 這些區域標記（landmark）也讓螢幕閱讀器的使用者可以直接跳到主要內容，三者常常一起用。' },
        { type: 'list', items: [
          '放在頁面的第一個可以拿到焦點的位置，讓第一個 Tab 就到它。',
          '平常可以收在畫面外，焦點到了一定要完整出現；一直顯示在頁首也可以，只要有自己的位置。',
          '不要用 `display: none` 或 `visibility: hidden` 收起來：那會讓它離開 Tab 順序，鍵盤永遠到不了。',
          '連結的 `href` 要對上主要內容的 `id`；主要內容加上 `tabindex="-1"`，讓它能接收焦點。',
        ] },
        { type: 'p', text: '設計練習的第二題是小說分類頁：用兩個控制項決定連結平常與焦點到了時往上收起多少。面板產生的 CSS 有註解，可以對照每一條宣告來自哪一個控制項。本站的檢查不會真的跟著連結跳轉，所以練習頁用一小段指令稿代替瀏覽器，在按下連結時把焦點移到它指向的元素。另外，焦點移到 `main` 之後再按 Tab，本站的模擬會從頁面的開頭重新開始，和瀏覽器不同，所以檢查停在「焦點到了 main」，之後的 Tab 請在自己的瀏覽器裡試。' },
      ],
    },
    {
      id: 'ixd09-names', title: '螢幕閱讀器怎麼讀出元件：名稱、角色、狀態',
      blocks: [
        { type: 'p', text: '螢幕閱讀器走到一個元件時，通常會說出三件事：名稱（name，例如「出版資訊」）、角色（role，例如按鈕、連結、核取方塊）與狀態（state，例如已展開、已按下、已勾選）。WCAG 4.1.2 名稱、角色、值（Name, Role, Value）要求使用者介面元件的這些資訊能被輔助科技取得。它們都來自 HTML：原生元素自帶角色；名稱來自元素的文字、`<label>`、`alt` 或 `aria-label`；狀態來自 `disabled`、`checked`，或 `aria-expanded`、`aria-pressed` 這類屬性。' },
        { type: 'p', text: '不同的螢幕閱讀器說法不同：同一個按鈕，可能聽到「出版資訊，按鈕，已收合」，也可能是別的順序與用詞，還會受瀏覽器與設定影響。本站的 name 與 role 檢查是簡化的規則：依元素的標籤與屬性推出名稱與角色，不是 NVDA、VoiceOver 或 TalkBack 實際念出的內容。下面的書籍頁可以用 Tab、Enter 與空白鍵操作一遍。' },
        { type: 'example', id: 'ixd09-announce' },
        { type: 'p', text: '注意狀態的改變：按下「出版資訊」，指令稿把 `aria-expanded` 從 `false` 改成 `true`；按下「加入書單」，`aria-pressed` 變成 `true`。看得見的改變（內容展開、按鈕變色）給看畫面的人，屬性的改變給螢幕閱讀器，兩者要一起發生。只改外觀、忘了改屬性，聽的人會一直聽到「已收合」。' },
        { type: 'p', text: '原生元素優先：`<button>` 自帶 button 的角色、在 Tab 順序裡，Enter 與空白鍵也會按下它。`<span role="button">` 只借到了角色：沒有 `tabindex` 就到不了，有了 `tabindex="0"` 也還要自己寫按鍵的處理。這就是常說的第一條 ARIA 規則（first rule of ARIA）：能用原生元素，就用原生元素。設計練習的第三題是購物車的 HTML 片段：拿掉正數的 `tabindex`、讓「跳至主要內容」的目標對上，並把「移除」換成原生的按鈕、給它說出書名的名稱。' },
      ],
    },
    {
      id: 'ixd09-walkthrough', title: '走查與紀錄：列出必須修正的問題',
      blocks: [
        { type: 'p', text: '一次鍵盤走查（keyboard walkthrough）可以照這幾步做：' },
        { type: 'list', items: [
          '先選一個任務，例如「搜尋一本書、加入購物車、走到付款方式」；過程中不碰滑鼠，也不碰觸控板。',
          '從頁面的開頭按 Tab，記下每一下焦點停在哪裡、看不看得見，順序和畫面是否一致。',
          '每個元件都用它該用的鍵操作一次：Enter、空白鍵、方向鍵、Esc。',
          '再開著螢幕閱讀器走一遍，記下每個元件聽到的名稱、角色與狀態。',
          '每一個障礙寫成一筆紀錄：哪一頁、哪一個元件、按了什麼鍵、發生了什麼、原本預期什麼。',
        ] },
        { type: 'p', text: '把紀錄分類，才知道要找誰修、怎麼修：看不到焦點多半是樣式的問題；焦點順序錯多半出在 HTML 的順序或 `tabindex`；操作不到多半是用錯了元素，或只處理了滑鼠；名稱不清楚多半是缺少標籤或 `aria-label`。也要記下照預期運作的地方，例如一組單選按鈕在瀏覽器裡用方向鍵切換、Tab 只停一次，這是正常的行為，不是問題。最後把紀錄整理成必須修正的問題清單：哪幾筆讓任務完成不了，哪幾筆讓任務變慢或容易出錯；先修哪一筆，由團隊依影響決定，本課的分類只幫你說清楚是哪一種問題。' },
        { type: 'example', id: 'ixd09-log' },
        { type: 'callout', tone: 'tip', title: '你自己的走查，本站無法替你檢查', text: '練習的檢查只能確認頁面上的事實，不能確認你真的用鍵盤走過一遍，也聽不到螢幕閱讀器。走查要在自己的瀏覽器裡做，紀錄可以用這一課的分類整理；實作的細節在網頁群島的 WEB13「語意 HTML 與 ARIA 的無障礙實作」，手機上的螢幕閱讀器在 MOB11「行動無障礙：螢幕閱讀器與縮放」。' },
      ],
    },
  ],
  examples: [],
  exercises: [],
  quiz: [
    {
      id: 'ixd09-q1', prompt: '下面哪一組讀者，最可能只用鍵盤操作島嶼書店？',
      options: [
        '只用手機觸控瀏覽的讀者',
        '手不方便操作滑鼠的讀者，以及看不到畫面、用螢幕閱讀器的讀者',
        '只在大螢幕上用滑鼠瀏覽的讀者',
        '只有開發者在測試時才會這樣做',
      ],
      answer: 1,
      explanation: '手不方便操作滑鼠的人用鍵盤（或模擬鍵盤的裝置）移動；看不到畫面的人靠螢幕閱讀器，通常也用鍵盤操作。習慣用鍵盤的熟手也會這樣做。只用觸控或滑鼠的讀者用的是其他操作方式；鍵盤走查也不只是開發者的測試，它模擬的是真實的使用情境。',
    },
    {
      id: 'ixd09-q2', prompt: 'HTML 裡「加入購物車」在「加入書單」前面，CSS 用 `flex-direction: row-reverse` 把「加入購物車」畫到右邊。按 Tab 時會怎樣？',
      options: [
        'Tab 會跟著畫面，先到左邊的「加入書單」',
        '兩個按鈕都會被 Tab 跳過',
        '瀏覽器會自動把 HTML 的順序調成和畫面一樣',
        'Tab 仍依 HTML 的順序先到右邊的「加入購物車」，再跳回左邊，和看到的順序相反',
      ],
      answer: 3,
      explanation: 'Tab 依 HTML（DOM）的順序走，`row-reverse`、`order` 與絕對定位只改畫的位置。所以焦點先到畫在右邊的「加入購物車」，再跳回左邊的「加入書單」，看著畫面的人要重新找焦點。修正的方向是讓畫面與 HTML 的順序一致。',
    },
    {
      id: 'ixd09-q3', prompt: '購物車的「前往結帳」加上了 `tabindex="3"`，其他元素都沒有 tabindex。從頁面開頭按 Tab，會發生什麼事？',
      options: [
        '正數 tabindex 的元素先拿到焦點：第一下就跳到「前往結帳」，越過了「跳至主要內容」與購物車裡的書',
        '「前往結帳」會成為第三個拿到焦點的元素',
        '「前往結帳」會被 Tab 跳過',
        '沒有影響，tabindex 只對螢幕閱讀器有作用',
      ],
      answer: 0,
      explanation: 'tabindex 是正數的元素，會依數字由小到大排在所有其他元素前面，數字不是「第幾個」的意思。所以第一個 Tab 就跳到頁面最下面的「前往結帳」，焦點順序和畫面脫節。拿掉正數的 tabindex，讓順序回到 HTML 的順序，才是本課的做法。',
    },
    {
      id: 'ixd09-q4', prompt: '關於「跳至主要內容」連結，下面哪一個做法最恰當？',
      options: [
        '用 `display: none` 藏起來，需要的人自然會找到',
        '放在頁尾，避免干擾一般讀者',
        '放在頁面的第一個可以拿到焦點的位置；平常可以收在畫面外，焦點到了就完整出現，按下後焦點移到主要內容',
        '只要頁面有標題，就一定不需要它',
      ],
      answer: 2,
      explanation: '它要在第一個 Tab 就到得了，所以放在最前面；平常收在畫面外是常見的做法，但焦點到了一定要看得見。`display: none` 會讓它離開 Tab 順序；放在頁尾就失去了略過頁首的意義。標題與區域標記是另一種略過的方法，常和跳過連結一起用，不是互相取代。',
    },
    {
      id: 'ixd09-q5', prompt: '「出版資訊」按鈕展開了內容。要讓螢幕閱讀器能說出「它是按鈕、叫出版資訊、現在展開了」，靠的是哪三件事？',
      options: [
        '字級、顏色與位置',
        '`title` 屬性、`class` 與 `id`',
        '角色（button）、名稱（出版資訊）與狀態（`aria-expanded="true"`）',
        '游標、外框與底色',
      ],
      answer: 2,
      explanation: '螢幕閱讀器讀的是名稱、角色與狀態（WCAG 4.1.2 要求這些資訊能被輔助科技取得）。原生的 `<button>` 給了角色，按鈕的文字給了名稱，`aria-expanded` 給了展開與否的狀態。字級、顏色、游標與外框是給眼睛看的；`class` 與 `id` 不會被讀出來。',
    },
    {
      id: 'ixd09-q6', prompt: '購物車的「移除」原本是 `<span class="remove">移除</span>`。下面哪一個修改最好？',
      options: [
        '換成 `<button type="button">`：原生按鈕自帶 button 的角色、在 Tab 順序裡，按 Enter 與空白鍵也會按下它',
        '加上 `role="button"` 就夠了',
        '加上 `role="button"` 與 `tabindex="0"`，就和原生按鈕完全一樣',
        '加上 `cursor: pointer`，讓它看起來能按',
      ],
      answer: 0,
      explanation: '原生元素優先：`<button>` 一次給了角色、焦點與按鍵的行為。只加 `role="button"` 時 Tab 到不了；再加 `tabindex="0"`，焦點有了，按 Enter 還是沒有反應，要自己寫按鍵的處理。手指游標只對滑鼠有用，鍵盤與螢幕閱讀器都感受不到。',
    },
    {
      id: 'ixd09-q7', prompt: '本站的 name 檢查說「移除」按鈕的名稱是「移除《海風的筆記》」。這代表什麼？',
      options: [
        '每一種螢幕閱讀器都會一字不差地念出這句話',
        '這個按鈕已經符合 WCAG',
        '用螢幕閱讀器的人一定會理解這個按鈕',
        '依本站簡化的規則，從 `aria-label` 推出的名稱是這句話；實際念出的內容與順序依螢幕閱讀器、瀏覽器與設定而不同',
      ],
      answer: 3,
      explanation: 'name 檢查依元素的標籤與屬性推出名稱，是本站簡化的規則，不是 NVDA、VoiceOver 或 TalkBack 的輸出，不同的螢幕閱讀器說法與順序都可能不同。通過一項檢查不代表符合 WCAG，也不能保證有人聽得懂，那要用真的螢幕閱讀器測試、觀察真的使用者。',
    },
    {
      id: 'ixd09-q8', prompt: '設計練習裡焦點相關的檢查全部通過了。下面哪一件事仍然要自己做？',
      options: [
        '不用再做任何事，檢查已經證明鍵盤使用者能完成結帳',
        '真的只用鍵盤、再開著螢幕閱讀器把整個流程走一遍，把每一個障礙記成紀錄',
        '把所有焦點外框拿掉，改用游標提示',
        '替每一個元素加上正數的 tabindex，把順序固定下來',
      ],
      answer: 1,
      explanation: '檢查只確認頁面上的幾件事實，例如 Tab 之後焦點在哪裡、強制焦點時外框夠不夠清楚；它不能代替真的走一遍，也聽不到螢幕閱讀器。走查的紀錄再依本課的分類整理成必須修正的問題清單。拿掉焦點外框與加上正數 tabindex，都會製造新的障礙。',
    },
  ],
  webCode: {
    modes: ['beginner', 'intermediate', 'advanced'],
    examples: [walk, announce],
    exercises: [visibleFocus, skipLink, cartMarkup],
  },
  cases: {
    scenarios: [address, log],
    exercises: [
      {
        id: 'ixd09-x-order', kind: 'order', scenario: 'ixd09-address', title: '收件資料：排出焦點順序',
        statement: '依本課的焦點順序規範，把「收件資料」的十個元素排成按 Tab 時經過的順序：和畫面的閱讀順序一致（由上而下，同一列由左而右），說明連結緊接在它說明的欄位前後。只要每一對該有的先後都對，就算正確；有些元素的先後可以互換。',
        items: ['o-next', 'o-street', 'o-why', 'o-skip', 'o-city', 'o-name', 'o-back', 'o-district', 'o-same', 'o-phone'],
        before: [
          ['o-skip', 'o-same'], ['o-same', 'o-name'], ['o-name', 'o-phone'], ['o-name', 'o-why'],
          ['o-phone', 'o-city'], ['o-why', 'o-city'], ['o-city', 'o-district'], ['o-district', 'o-street'],
          ['o-street', 'o-back'], ['o-back', 'o-next'],
        ],
        hints: [
          '先照畫面由上而下排：頁面最上方的連結、表單最上方的核取方塊、姓名、手機、縣市與鄉鎮市區、街道，最後是兩個按鈕。',
          '同一列由左而右：縣市在鄉鎮市區之前，「上一步」在「下一步」之前。「為什麼需要手機？」放在手機欄位的前面或後面都可以。',
        ],
        explanation: '一個合理的順序是：跳至主要內容、同訂購人、收件人姓名、手機、為什麼需要手機？、縣市、鄉鎮市區、街道地址、上一步、下一步。「為什麼需要手機？」和手機欄位可以互換：說明連結緊貼在標籤旁邊，先聽到說明再輸入，或輸入完再看說明，都沒有離開它說明的欄位。縣市一定在鄉鎮市區之前，除了畫面的左右，也因為後者的選項依前者改變。「上一步」在「下一步」之前是跟著畫面的左右；另一個合理的設計，是把主要的「下一步」在畫面上也放在前面（例如放在左邊或上方），只要畫面與焦點的順序一致。這些先後是本課的規範，不是 WCAG 規定的唯一順序。',
        mistakes: [
          { answer: { order: 'o-skip,o-same,o-name,o-phone,o-why,o-city,o-district,o-street,o-next,o-back' }, rule: 'order.before',
            why: '把「下一步」排在「上一步」前面，因為它是主要的操作；但畫面上「上一步」在左邊，焦點會先跳到右邊再回到左邊。想讓主要操作先拿到焦點，就讓它在畫面上也排在前面。' },
          { answer: { order: 'o-skip,o-same,o-name,o-phone,o-why,o-district,o-city,o-street,o-back,o-next' }, rule: 'order.before',
            why: '鄉鎮市區排在縣市前面：畫面上縣市在左邊；而且鄉鎮市區的選項依縣市改變，先到鄉鎮市區時，選項還對不上要選的縣市。' },
          { answer: { order: 'o-skip,o-name,o-phone,o-why,o-same,o-city,o-district,o-street,o-back,o-next' }, rule: 'order.before',
            why: '「同訂購人」排到手機之後：它在表單最上方，勾選後會填入姓名與手機；焦點到得太晚，鍵盤使用者可能已經自己打完了姓名與手機。' },
        ],
      },
      {
        id: 'ixd09-x-log', kind: 'classify', scenario: 'ixd09-log', title: '把走查紀錄分類',
        statement: '依本課的分類，把鍵盤走查的十筆紀錄各歸到一類：看不到焦點、焦點順序錯、操作不到、名稱不清楚，或不是障礙（照預期運作）。先問「這筆紀錄裡，鍵盤使用者卡在哪一步」：找不到焦點、焦點走錯地方、到了卻不能操作，還是聽不出這是什麼。',
        items: Object.keys(LOG_ANSWER),
        categories: [
          { id: 'focus', label: '看不到焦點' },
          { id: 'order', label: '焦點順序錯' },
          { id: 'operate', label: '操作不到' },
          { id: 'name', label: '名稱不清楚' },
          { id: 'ok', label: '不是障礙（照預期運作）' },
        ],
        answer: LOG_ANSWER,
        hints: [
          '焦點有畫出來，但淡得幾乎看不見，對靠眼睛找焦點的人和沒有畫出來一樣。',
          'Tab 跳過一個元件，要分兩種情況：它根本不在 Tab 順序裡（操作不到），或是它在順序裡、只是先後錯了（焦點順序錯）。一組單選按鈕 Tab 只停一次、用方向鍵切換，則是照預期運作。',
        ],
        explanation: '看不到焦點：搜尋結果頁的焦點完全看不見，「下一步」的外框淡到幾乎看不見。焦點順序錯：「加入購物車」之後跳到頁尾再跳回來，購物車的兩個按鈕和畫面的左右相反。操作不到：只在滑鼠移上去時才展開的「門市資訊」選單，以及 Tab 會跳過的「套用折扣碼」。名稱不清楚：只聽到「按鈕」的 ×，以及沒有標籤的搜尋框。照預期運作：單選按鈕 Tab 停一次、方向鍵切換，跳過連結出現並把焦點帶到書單。其他合理的看法：「套用折扣碼」的根本原因可能是它不是原生按鈕，所以同時缺少角色，但在走查的當下，使用者卡住的是「操作不到」；搜尋框的問題也可以記成「缺少標籤」，它造成的結果就是名稱不清楚。這個分類是本課的分法，用來決定先找誰修；同一個問題可能同時屬於兩類，紀錄裡可以寫清楚主要卡在哪一步。',
        mistakes: [
          { answer: { ...LOG_ANSWER, 'l-radio': 'operate' }, rule: 'classify.category',
            why: '看到 Tab 只停一次，就以為其他選項到不了；但用方向鍵在一組單選按鈕之間切換，是瀏覽器原生的、照預期運作的方式：Tab 進入這一組，方向鍵選擇。' },
          { answer: { ...LOG_ANSWER, 'l-apply': 'order' }, rule: 'classify.category',
            why: 'Tab 跳過了「套用折扣碼」，看起來像順序的問題；但它根本不在 Tab 順序裡，怎麼排都到不了，用鍵盤沒有辦法套用，是「操作不到」。' },
          { answer: { ...LOG_ANSWER, 'l-footer': 'ok' }, rule: 'classify.category',
            why: '焦點外框其實有畫出來，就以為沒有問題；但淺灰色的細線在白底上幾乎看不見，對靠眼睛找焦點的人，它和沒有外框一樣。' },
        ],
      },
    ],
  },
};
