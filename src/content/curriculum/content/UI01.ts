import type { CaseScenario } from '@/lib/case/types';
import { designExample, designExercise } from '@/lib/webcode/controls';
import type { WebControl, WebExample } from '@/lib/webcode/lesson';
import type { LessonContent } from '../schema';

/*
 * UI01 介面設計是什麼：好介面的判準 (UI-1). The first lesson of the UI design island, in the Design archipelago: no CSS
 * is assumed. The running example is 島嶼書店 (the frontend island's online bookshop) seen as a design problem; every
 * page is small and fictional. The lesson's working vocabulary is four criteria (清楚、一致、效率、回饋), stated as this
 * course's list, not the only one.
 * Pages: the old signup form and the shipped one are plain pages (their button text, their one-click submission and
 * the message after it are not CSS values, so no control could set them: they are shown and checked with text, click
 * and submitted); the book list is a beginner panel page. Exercises (beginner panel, W18): the checkout's three 「下一步」
 * made consistent (same, B; contrast every, A) and the cart's primary action made the most prominent (rank by the
 * background's contrast, C; contrast of both buttons' text, A). The paired case-analysis part (CA1) classifies problem
 * statements by criterion and compares two proposals criterion by criterion: the objectives about describing and
 * comparing interfaces, which no page check can grade.
 */

// ---- pages ----------------------------------------------------------------------------------------------------------
const FORM_CSS = String.raw`body { margin: 0; padding: 16px; font-family: sans-serif; color: #1d2b42; background-color: #f5f7fa; }
.signup { max-width: 360px; padding: 16px; background-color: #ffffff; }
h1 { margin: 0 0 8px; font-size: 24px; }
label { display: block; margin: 12px 0 4px; }
input { display: block; width: 100%; box-sizing: border-box; padding: 8px; font-size: 16px; }
.actions { margin-top: 16px; }`;

const SIGNUP_BEFORE_HTML = String.raw`<form class="signup" method="post">
  <h1>加入會員</h1>
  <p>加入島嶼書店會員，每次買書都能累積點數。</p>
  <label for="email">電子郵件</label>
  <input id="email" name="email" type="email">
  <label for="pw">密碼</label>
  <input id="pw" name="password" type="password">
  <div class="actions">
    <button class="reset" type="reset">清除</button>
    <a class="home" href="#home">回首頁</a>
    <button class="submit" type="button">確定</button>
  </div>
  <p class="confirm" hidden>確定要送出嗎？
    <button id="confirm-yes" type="submit">是</button>
    <button id="confirm-no" type="button">否</button>
  </p>
</form>`;

const SIGNUP_BEFORE_CSS = `${FORM_CSS}
.reset { padding: 8px 16px; border: 0; background-color: #1e5bb8; color: #ffffff; font-size: 16px; }
.home { display: inline-block; padding: 8px 16px; background-color: #c2410c; color: #ffffff; text-decoration: none; }
.submit { padding: 4px; border: 0; background-color: transparent; color: #4a5568; font-size: 14px; text-decoration: underline; }`;

const SIGNUP_BEFORE_JS = String.raw`const ask = document.querySelector('.confirm');
document.querySelector('.submit').addEventListener('click', () => { ask.hidden = false; });
document.querySelector('#confirm-no').addEventListener('click', () => { ask.hidden = true; });`;

const SIGNUP_AFTER_HTML = String.raw`<form class="signup" method="post">
  <h1>加入會員</h1>
  <p>加入島嶼書店會員，每次買書都能累積點數。</p>
  <label for="email">電子郵件</label>
  <input id="email" name="email" type="email">
  <label for="pw">密碼</label>
  <input id="pw" name="password" type="password">
  <p class="hint">密碼至少 8 個字元，含一個數字。</p>
  <div class="actions">
    <button class="primary" type="submit">建立帳號</button>
    <a class="secondary" href="#home">先逛逛</a>
  </div>
  <p class="status" role="status"></p>
</form>`;

const SIGNUP_AFTER_CSS = `${FORM_CSS}
.hint { margin: 4px 0 0; font-size: 14px; color: #4a5568; }
.primary { padding: 8px 16px; border: 0; background-color: #1e5bb8; color: #ffffff; font-size: 16px; }
.secondary { margin-left: 16px; color: #1e5bb8; }
.status { margin: 12px 0 0; color: #0f6b3a; }`;

const SIGNUP_AFTER_JS = String.raw`document.querySelector('.signup').addEventListener('submit', (event) => {
  event.preventDefault();
  document.querySelector('.status').textContent = '帳號已建立，確認信已寄到你的電子郵件。';
});`;

/** The book list: each book has 「加入購物車」 and 「試閱」; the panel changes only the second book's 「加入購物車」. */
const BOOKLIST = String.raw`<!DOCTYPE html>
<html lang="zh-Hant">
<head>
  <title>島嶼書店：本週新書</title>
  <style>
    body { margin: 0; padding: 16px; font-family: sans-serif; color: #1d2b42; background-color: #f5f7fa; }
    h1 { margin: 0 0 12px; font-size: 20px; }
    .list { display: flex; flex-wrap: wrap; gap: 12px; }
    .book { flex: 1 1 160px; padding: 12px; background-color: #ffffff; }
    .book h2 { margin: 0 0 4px; font-size: 16px; }
    .price { margin: 0 0 12px; }
    .actions { display: flex; flex-wrap: wrap; gap: 8px; }
    .buy { padding: 8px 16px; border: 0; background-color: #1e5bb8; color: #ffffff; font-size: 16px; }
    .preview { padding: 8px 16px; border: 1px solid #1e5bb8; background-color: #ffffff; color: #1e5bb8; font-size: 16px; }
  </style>
  <link rel="stylesheet" href="style.css">
</head>
<body>
  <h1>本週新書</h1>
  <div class="list">
    <article class="book">
      <h2>海風的筆記</h2>
      <p class="price">NT$ 320</p>
      <div class="actions">
        <button class="buy buy-1" type="button">加入購物車</button>
        <button class="preview" type="button">試閱</button>
      </div>
    </article>
    <article class="book">
      <h2>島上的植物圖鑑</h2>
      <p class="price">NT$ 440</p>
      <div class="actions">
        <button class="buy buy-2" type="button">加入購物車</button>
        <button class="preview" type="button">試閱</button>
      </div>
    </article>
    <article class="book">
      <h2>燈塔看守人</h2>
      <p class="price">NT$ 280</p>
      <div class="actions">
        <button class="buy buy-3" type="button">加入購物車</button>
        <button class="preview" type="button">試閱</button>
      </div>
    </article>
  </div>
</body>
</html>`;

/** The checkout's three screens side by side; each 「下一步」's background and vertical padding come from the panel. */
const CHECKOUT = String.raw`<!DOCTYPE html>
<html lang="zh-Hant">
<head>
  <title>島嶼書店：結帳</title>
  <style>
    body { margin: 0; padding: 16px; font-family: sans-serif; color: #1d2b42; background-color: #f5f7fa; }
    .steps { display: flex; flex-wrap: wrap; gap: 12px; }
    .step { flex: 1 1 160px; padding: 12px; background-color: #ffffff; }
    .step h2 { margin: 0 0 4px; font-size: 16px; }
    .step p { margin: 0 0 12px; font-size: 14px; color: #4a5568; }
    .next { padding-inline: 16px; border: 0; color: #ffffff; font-size: 16px; }
  </style>
  <link rel="stylesheet" href="style.css">
</head>
<body>
  <div class="steps">
    <section class="step">
      <h2>1 購物車</h2>
      <p>2 本書，合計 NT$ 760</p>
      <button class="next next-1" type="button">下一步</button>
    </section>
    <section class="step">
      <h2>2 收件資料</h2>
      <p>收件人、地址與電話</p>
      <button class="next next-2" type="button">下一步</button>
    </section>
    <section class="step">
      <h2>3 付款方式</h2>
      <p>信用卡或超商付款</p>
      <button class="next next-3" type="button">下一步</button>
    </section>
  </div>
</body>
</html>`;

/** The cart: 「前往結帳」 (primary) and 「繼續逛逛」 (secondary); both buttons' colors come from the panel. */
const CART = String.raw`<!DOCTYPE html>
<html lang="zh-Hant">
<head>
  <title>島嶼書店：購物車</title>
  <style>
    body { margin: 0; padding: 16px; font-family: sans-serif; color: #1d2b42; background-color: #f5f7fa; }
    .cart { max-width: 400px; padding: 16px; background-color: #ffffff; }
    .cart h1 { margin: 0 0 12px; font-size: 20px; }
    .items { margin: 0 0 12px; padding: 0; list-style: none; }
    .items li { padding: 4px 0; }
    .total { margin: 0 0 16px; font-weight: 700; }
    .actions { display: flex; flex-wrap: wrap; gap: 12px; }
    .primary, .secondary { padding: 8px 16px; border: 0; font-size: 16px; }
  </style>
  <link rel="stylesheet" href="style.css">
</head>
<body>
  <section class="cart">
    <h1>購物車</h1>
    <ul class="items">
      <li>海風的筆記　NT$ 320</li>
      <li>島上的植物圖鑑　NT$ 440</li>
    </ul>
    <p class="total">合計 NT$ 760</p>
    <div class="actions">
      <button class="primary" type="button">前往結帳</button>
      <button class="secondary" type="button">繼續逛逛</button>
    </div>
  </section>
</body>
</html>`;

// ---- controls -------------------------------------------------------------------------------------------------------
const PADDINGS = [4, 8, 12, 16];
const background = (id: string, label: string, selector: string): WebControl => ({ id, label, target: { selector, property: 'background-color' }, input: 'color' });
const textColor = (id: string, label: string, selector: string): WebControl => ({ id, label, target: { selector, property: 'color' }, input: 'color' });
const padding = (id: string, label: string, selector: string): WebControl => ({ id, label, target: { selector, property: 'padding-block' }, input: 'scale', unit: 'px', values: PADDINGS });

const buy2Background = background('buy2-bg', '第二本書「加入購物車」的底色', '.buy-2');
const buy2Padding = padding('buy2-pad', '第二本書「加入購物車」的上下內距', '.buy-2');
const nextControls: WebControl[] = [1, 2, 3].flatMap(n => [
  background(`next${n}-bg`, `第 ${n} 步「下一步」的底色`, `.next-${n}`),
  padding(`next${n}-pad`, `第 ${n} 步「下一步」的上下內距`, `.next-${n}`),
]);
const cartControls: WebControl[] = [
  background('primary-bg', '「前往結帳」的底色', '.primary'),
  textColor('primary-text', '「前往結帳」的文字顏色', '.primary'),
  background('secondary-bg', '「繼續逛逛」的底色', '.secondary'),
  textColor('secondary-text', '「繼續逛逛」的文字顏色', '.secondary'),
];

// ---- examples -------------------------------------------------------------------------------------------------------
const signupBefore: WebExample = {
  id: 'ui01-signup-before', title: '舊版：島嶼書店的加入會員表單',
  description: '島嶼書店舊版的註冊表單。請像第一次來的讀者那樣看它：你想加入會員，該按哪一個？按下去會發生什麼事？可以直接在預覽裡按按看。',
  files: { html: SIGNUP_BEFORE_HTML, css: SIGNUP_BEFORE_CSS, js: SIGNUP_BEFORE_JS },
  observe: [
    { check: 'text', selector: '.submit', text: '確定', label: '送出表單的按鈕只寫「確定」：沒有說按下去會建立帳號' },
    { check: 'count', selector: '.actions > .submit:last-child', count: 1, label: '「確定」排在三個動作的最後，前面是「清除」與「回首頁」' },
    { check: 'style', selector: '.reset', property: 'background-color', value: '#1e5bb8', label: '最醒目的深藍底按鈕是「清除」：一按就清掉剛填好的資料' },
    { do: 'click', selector: '.submit' },
    { check: 'submitted', count: 0, label: '按下「確定」還沒有送出，而是跳出「確定要送出嗎？」' },
    { do: 'click', selector: '#confirm-yes' },
    { check: 'submitted', count: 1, label: '再按一次「是」才真正送出：完成註冊要按兩次，送出後畫面也沒有任何訊息' },
  ],
};

const bookList = designExample({
  id: 'ui01-booklist', title: '書單：同一個動作，同一個樣子',
  description: '本週新書的書單，每本書有「加入購物車」與「試閱」兩個動作。這是一個有控制項的頁面：控制項只改第二本書的「加入購物車」，它產生的 CSS 會一起顯示（唯讀，可以收合）；你只要操作控制項，不需要寫 CSS。',
  files: { html: BOOKLIST },
  design: { mode: 'beginner', controls: [buy2Background, buy2Padding], initial: { 'buy2-bg': '#1e5bb8', 'buy2-pad': 8 } },
  observe: [
    { check: 'same', category: 'B', selector: '.buy', properties: ['background-color', 'color', 'padding-top', 'padding-bottom', 'font-size'], label: '三個「加入購物車」的底色、文字顏色、上下內距與字級都相同' },
    { check: 'distinct', category: 'B', selectors: ['.buy', '.preview'], properties: ['background-color', 'color', 'border-top-style'], label: '「試閱」是另一個動作：底色、文字顏色與邊框都和「加入購物車」不同' },
    { check: 'contrast', category: 'A', selector: '.buy', every: true, label: '每個「加入購物車」的白字都達到 AA' },
  ],
});

const signupAfter: WebExample = {
  id: 'ui01-signup-after', title: '定案版：改好的加入會員表單',
  description: '比較兩個提案之後定案的版本。和舊版比較：主要動作的位置、文字與樣式，送出要按幾次，送出之後畫面說了什麼。按「建立帳號」試試看。',
  files: { html: SIGNUP_AFTER_HTML, css: SIGNUP_AFTER_CSS, js: SIGNUP_AFTER_JS },
  observe: [
    { check: 'text', selector: '.primary', text: '建立帳號', label: '主要按鈕說出按下去的結果：「建立帳號」，而且排在最前面' },
    { check: 'rank', category: 'C', selectors: ['.primary', '.secondary'], by: 'contrast', part: 'background', label: '「建立帳號」的深藍底，比只是一行字的「先逛逛」突出得多' },
    { check: 'contrast', category: 'A', selector: '.primary', label: '「建立帳號」的白字在深藍底上達到 AA' },
    { do: 'click', selector: '.primary' },
    { check: 'submitted', count: 1, label: '按一次「建立帳號」就送出，不再多問一次' },
    { check: 'text', selector: '.status', text: '帳號已建立', match: 'includes', label: '送出之後，按鈕下方出現「帳號已建立…」：讀者知道發生了什麼' },
  ],
};

// ---- exercises ------------------------------------------------------------------------------------------------------
const checkoutNext = designExercise({
  id: 'ui01-x-checkout-next', title: '結帳三步驟的「下一步」',
  statement: '島嶼書店的結帳有三個畫面：購物車、收件資料、付款方式。三個畫面的「下一步」是同一個動作，卻做成了三種樣子：底色不同，高矮也不同。用控制項把三個按鈕調成同一個樣子：底色相同、上下內距相同，而且白色的字在底色上都要清楚可讀（達到 WCAG AA）。只要操作控制項，不需要寫 CSS。',
  hints: [
    '先決定以哪一個按鈕為準：哪一個的白字已經清楚可讀，又和書單頁的「加入購物車」一樣？',
    '一致不只看顏色：上下內距不同，按鈕就有高有矮，看起來也不像同一種按鈕。',
    '把第 2、3 步的底色調成 #1e5bb8、上下內距選 8px，和第 1 步相同。',
  ],
  explanation: '參考解答以第 1 步的按鈕為準：深藍底（#1e5bb8）、上下內距 8px，再把第 2、3 步調成一樣。選它的理由有兩個：它的白字對比是 6.47:1，已經達到 AA；它也是書單頁「加入購物車」用的樣式，選它，結帳流程就和整個網站一致。三個按鈕一致之後，讀者在第 1 步學會「深藍底的就是往下走」，到了第 2、3 步不必再判斷一次，視線直接落到按鈕上。高矮也要一樣：同一個動作忽大忽小，讀者會以為大的那一個比較重要。這一題的檢查有兩類：底色與內距相同是本課規範（B），這一課把「同一個動作用同一個樣子」訂成規則，它是設計系統常見的做法，不是 WCAG 那樣的標準；每個按鈕的白字達到 AA 是標準（A）。三個都改成綠底（#2e7d32，5.12:1）也會通過這一題的檢查，但網站其他頁面的主要按鈕是深藍色，和整個網站一致也是一致的一部分，所以參考解答選深藍。真實的專案不會靠人一個一個對齊：三個按鈕共用同一個元件或同一組設計值（design token），改一次就全部跟著變；這一題刻意讓每個按鈕各有自己的控制項，讓你看見不一致是怎麼一點一點累積出來的。',
  fixed: { html: CHECKOUT },
  design: {
    mode: 'beginner', controls: nextControls,
    initial: { 'next1-bg': '#1e5bb8', 'next1-pad': 8, 'next2-bg': '#2e7d32', 'next2-pad': 12, 'next3-bg': '#8fa8c8', 'next3-pad': 4 },
  },
  solution: { 'next2-bg': '#1e5bb8', 'next2-pad': 8, 'next3-bg': '#1e5bb8', 'next3-pad': 8 },
  steps: [
    { check: 'same', category: 'B', selector: '.next', properties: ['background-color'], label: '三個「下一步」的底色相同' },
    { check: 'same', category: 'B', selector: '.next', properties: ['padding-top', 'padding-bottom'], label: '三個「下一步」的上下內距相同' },
    { check: 'contrast', category: 'A', selector: '.next', every: true, label: '每個「下一步」的白字在底色上都達到 AA' },
  ],
  mistakes: [
    { state: { 'next2-bg': '#1e5bb8', 'next3-bg': '#1e5bb8' }, fails: '三個「下一步」的上下內距相同',
      why: '底色統一了，但上下內距還是 8、12、4px，三個按鈕一個比一個高矮不同，讀者仍會懷疑它們是不是同一種按鈕。一致包括大小，不只是顏色。' },
    { state: { 'next1-bg': '#8fa8c8', 'next2-bg': '#8fa8c8', 'next2-pad': 8, 'next3-pad': 8 }, fails: '每個「下一步」的白字在底色上都達到 AA',
      why: '三個按鈕一模一樣了，但都用了第 3 步的淺藍灰（#8fa8c8）：白字只有 2.44:1，變成一致地難讀。統一時要從夠好的那一個出發，不是隨便挑一個。' },
    { state: { 'next2-pad': 8, 'next3-bg': '#2e7d32', 'next3-pad': 8 }, fails: '三個「下一步」的底色相同',
      why: '綠底的白字也達到 AA（5.12:1），單看每一個按鈕都沒有問題；但第 1 步是深藍、後兩步是綠，讀者會以為第 2 步之後換成了另一種動作。可讀是每個按鈕自己的事，一致要把三個放在一起看。' },
  ],
});

const cartPrimary = designExercise({
  id: 'ui01-x-cart-primary', title: '購物車：讓「前往結帳」先被找到',
  statement: '購物車頁的下方有兩個按鈕：「前往結帳」是這一頁的主要動作，「繼續逛逛」是次要動作。現在「繼續逛逛」是醒目的橘底白字，「前往結帳」反而是淡灰色，讀者的視線先被錯的那一個拉走。用控制項調整兩個按鈕的底色與文字顏色：讓「前往結帳」比「繼續逛逛」更突出，兩個按鈕的文字都要清楚可讀（達到 WCAG AA）。只要操作控制項，不需要寫 CSS。',
  hints: [
    '先問：讀者來到購物車，最常要做的是哪一件事？那個按鈕給最深、最飽和的底色。',
    '次要按鈕可以用淺色的底，但字要用深色，才讀得清楚。',
    '「前往結帳」：底色 #1e5bb8、文字 #ffffff；「繼續逛逛」：底色 #e9edf2、文字 #1d2b42。',
  ],
  explanation: '參考解答把「前往結帳」改成深藍底白字（#1e5bb8，底色和卡片白底的對比是 6.47:1），「繼續逛逛」改成淺灰底（#e9edf2）配深色字（#1d2b42，文字對比 12.09:1）。讀者來到購物車，最常要做的就是結帳，所以這一頁只讓一個按鈕最醒目：掃一眼就知道下一步，不必把兩個按鈕都讀過再決定（效率），也不會按錯（清楚）。「繼續逛逛」沒有消失，它仍然看得出是一個按鈕、字也讀得清楚，只是退到第二順位。這一題用「按鈕底色和卡片底色的對比」近似按鈕有多醒目，標為設計指引（C）：這是一個簡化的量法，真正的醒目程度還和大小、位置、留白有關（下一課的視覺層級），所以別的做法也可以是好設計，例如把「繼續逛逛」做成只有邊框的按鈕或一行文字連結。兩個按鈕的文字達到 AA 則是標準（A）：次要動作可以不醒目，但不能讀不清楚。',
  fixed: { html: CART },
  design: {
    mode: 'beginner', controls: cartControls,
    initial: { 'primary-bg': '#e9edf2', 'primary-text': '#1d2b42', 'secondary-bg': '#c2410c', 'secondary-text': '#ffffff' },
  },
  solution: { 'primary-bg': '#1e5bb8', 'primary-text': '#ffffff', 'secondary-bg': '#e9edf2', 'secondary-text': '#1d2b42' },
  steps: [
    { check: 'rank', category: 'C', selectors: ['.primary', '.secondary'], by: 'contrast', part: 'background', label: '「前往結帳」的底色比「繼續逛逛」更突出（和卡片底色的對比較高）' },
    { check: 'contrast', category: 'A', selector: '.primary', label: '「前往結帳」的文字達到 AA' },
    { check: 'contrast', category: 'A', selector: '.secondary', label: '「繼續逛逛」的文字也達到 AA' },
  ],
  mistakes: [
    { state: { 'primary-bg': '#1e5bb8', 'primary-text': '#ffffff', 'secondary-bg': '#1e5bb8', 'secondary-text': '#ffffff' }, fails: '「前往結帳」的底色比「繼續逛逛」更突出（和卡片底色的對比較高）',
      why: '兩個按鈕都做成深藍底白字：每一個都讀得清楚，卻一樣搶眼，讀者還是得把兩個都讀完才知道該按哪一個。兩個都強調，等於沒有強調。' },
    { state: { 'primary-bg': '#5c9dff', 'primary-text': '#ffffff', 'secondary-bg': '#e9edf2', 'secondary-text': '#1d2b42' }, fails: '「前往結帳」的文字達到 AA',
      why: '亮藍色確實比淺灰色醒目，主次對了；但白字在 #5c9dff 上只有 2.71:1，最重要的按鈕反而最難讀。醒目要靠深而飽和的底色，不是靠亮。' },
    { state: { 'primary-bg': '#1e5bb8', 'primary-text': '#ffffff', 'secondary-bg': '#ffffff', 'secondary-text': '#b8c0cc' }, fails: '「繼續逛逛」的文字也達到 AA',
      why: '為了讓「繼續逛逛」退到後面，把它的字調成淺灰：主次非常分明，但它的文字只有 1.83:1，想再挑幾本書的讀者幾乎看不到它。次要是比較不醒目，不是看不見。' },
  ],
});

// ---- case analysis (the † part) -------------------------------------------------------------------------------------
const findings: CaseScenario = {
  id: 'ui01-findings', title: '走查島嶼書店時記下的問題',
  description: '設計小組把島嶼書店的首頁、書單、註冊、購物車與結帳各操作一遍，記下讓人困惑或費力的地方。每一句都寫出在哪裡、發生什麼事、對讀者有什麼影響。頁面與問題都是示意的。',
  cards: [
    { id: 'f-confirm', text: '註冊表單：送出鈕只寫「確定」，讀者看不出按下去是建立帳號、儲存草稿，還是訂閱電子報。' },
    { id: 'f-gear', text: '書單頁：右上角只有一個齒輪圖示、沒有文字，讀者猜不出它是排序、篩選還是設定。' },
    { id: 'f-search', text: '首頁：搜尋框的提示只寫「請輸入」，讀者不知道能不能用作者或 ISBN 找書。' },
    { id: 'f-buy', text: '書單頁：「加入購物車」在第一本書是藍底按鈕，第二本是綠底按鈕，第三本是一行底線文字。' },
    { id: 'f-remove', text: '購物車把拿掉一本書的按鈕叫「刪除」，收藏清單裡同樣的動作卻叫「移出」。' },
    { id: 'f-login', text: '首頁的「登入」在右上角，結帳頁的「登入」卻在頁面最下方。' },
    { id: 'f-email', text: '結帳頁：已經登入的會員，還要再輸入一次自己的電子郵件。' },
    { id: 'f-address', text: '結帳頁：想改收件地址，得回到購物車，再重新走一次三個結帳步驟。' },
    { id: 'f-city', text: '結帳頁：每次都要在一長串縣市的下拉選單裡重新找自己的縣市，網站不會記得上次選的。' },
    { id: 'f-added', text: '書單頁：按下「加入購物車」之後畫面沒有任何變化，讀者不知道加進去了沒有，只好再按一次，結果買了兩本。' },
    { id: 'f-wait', text: '結帳頁：送出訂單後，畫面停在原處轉圈超過十秒，沒有任何文字說明正在做什麼。' },
    { id: 'f-password', text: '註冊表單：密碼不符合規則時，欄位只變成紅框，沒有說是哪一條規則沒過。' },
  ],
};
const CRITERIA_ANSWER: Record<string, string> = {
  'f-confirm': 'clarity', 'f-gear': 'clarity', 'f-search': 'clarity',
  'f-buy': 'consistency', 'f-remove': 'consistency', 'f-login': 'consistency',
  'f-email': 'efficiency', 'f-address': 'efficiency', 'f-city': 'efficiency',
  'f-added': 'feedback', 'f-wait': 'feedback', 'f-password': 'feedback',
};

const proposals: CaseScenario = {
  id: 'ui01-proposals', title: '加入會員表單的兩個改版提案',
  description: '改版註冊表單時，兩位設計者各交了一個提案。下表只列出兩案不同、或值得比較的地方；欄位、說明文字與版面兩案相同。比較的方法是一個判準一個判準地看：在這一項上，哪一案比較好，或兩案一樣。',
  tables: [{
    id: 'facts', title: '兩個提案的差別', head: ['項目', 'A 提案', 'B 提案'],
    rows: [
      ['送出鈕的文字', '確定', '建立帳號'],
      ['送出鈕的樣式', '深藍底白字，和書單、購物車的主要按鈕相同', '這一頁專用的綠底白字'],
      ['完成註冊要按幾次', '1 次', '2 次：按「建立帳號」之後，再按確認視窗的「是」'],
      ['送出之後', '按鈕下方顯示「帳號已建立，確認信已寄到你的電子郵件。」', '按鈕下方顯示「帳號已建立，確認信已寄到你的電子郵件。」'],
      ['密碼不符合規則時', '欄位變成紅框', '欄位變成紅框，下方寫出「密碼至少 8 個字元，含一個數字。」'],
    ],
  }],
  cards: [
    { id: 'p-label', text: '清楚：送出鈕在按下之前就說出結果' },
    { id: 'p-style', text: '一致：送出鈕和網站其他頁面的主要按鈕長得一樣' },
    { id: 'p-steps', text: '效率：完成註冊要按的次數' },
    { id: 'p-done', text: '回饋：送出之後告訴讀者發生了什麼' },
    { id: 'p-error', text: '回饋：密碼不符合規則時說出哪裡不對' },
  ],
};
const COMPARE_ANSWER: Record<string, string> = { 'p-label': 'b', 'p-style': 'a', 'p-steps': 'a', 'p-done': 'same', 'p-error': 'b' };

// ---- the lesson -----------------------------------------------------------------------------------------------------
export const UI01: LessonContent = {
  lessonId: 'UI01',
  motivation: '同一個註冊表單，有的讀者一眼就找到「建立帳號」，有的在三個顏色不同的按鈕之間猶豫，最後按到「清除」，剛填好的資料全不見了。差別不在好不好看，而在介面有沒有幫讀者完成他來做的事。這一課建立四個判準：清楚、一致、效率、回饋，用控制項修好島嶼書店不一致的按鈕與主次不明的動作，並練習用同一套詞彙說出、比較一個畫面的問題。',
  sections: [
    {
      id: 'ui01-purpose', title: '介面要解決什麼問題',
      blocks: [
        { type: 'p', text: '介面（user interface，UI）是人和系統之間的那一層：畫面上的文字、欄位、按鈕與圖示，它們的排列，以及按下去之後畫面的回應。讀者到島嶼書店不是為了看按鈕，而是為了找一本書、加入會員、把書買回家。這就是介面的目的：讓使用者順利達成他的目標，看得懂、找得到、做得完，而且知道自己做完了。' },
        { type: 'p', text: '所以介面設計（UI design）是一連串的決定：這個按鈕寫什麼字、放在哪裡、要多醒目，按下去之後畫面要說什麼。每個決定都有取捨，這座島練習的，就是做出決定並把理由說清楚。下面是島嶼書店舊版的「加入會員」表單。先別急著挑毛病，請像一位第一次來的讀者那樣看它：你想加入會員，該按哪一個？' },
        { type: 'example', id: 'ui01-signup-before' },
        { type: 'p', text: '這個表單沒有壞：資料送得出去。問題在讀者要花力氣猜。整頁最醒目的深藍底按鈕是「清除」，第二醒目的是橘色的「回首頁」，讀者真正要做的事卻是排在最後的一行灰色底線字「確定」，看起來像一個說明連結。「確定」也沒有說按下去會怎樣。按了之後又跳出「確定要送出嗎？」，要再按一次；送出之後，畫面什麼也沒說。' },
        { type: 'p', text: '評估介面時常說兩件事。可用性（usability）是使用者能不能有效、有效率而且滿意地完成目標；美感（aesthetics）是畫面看起來是否和諧、舒服、符合品牌的個性。兩者都重要：整齊悅目的頁面讓人信任、願意多停留；但再好看的配色，也救不了藏起來的主要動作，而樸素的頁面也可以很好用。這座島評估一個畫面，先從使用者的目標出發，再談美感。' },
        { type: 'callout', tone: 'warning', title: '「好看」不等於「好用」', text: '改版時常見的誤會，是把介面設計當成美化：換一套配色、加上陰影、放大照片。把舊版表單換成更漂亮的顏色，「確定」仍然含糊，主要動作仍然最不醒目，仍然要按兩次。先問讀者能不能完成工作，再問好不好看；反過來，好用的頁面也值得做得好看，兩者不是二選一。' },
      ],
    },
    {
      id: 'ui01-criteria', title: '四個判準：清楚、一致、效率、回饋',
      blocks: [
        { type: 'p', text: '「這一頁怪怪的」沒辦法討論，也沒辦法修。設計判準（design criteria）是一組事先說好的問題，拿來逐一檢查一個畫面，讓問題說得出來、兩個版本比得出差別。本課程用四個判準當作工作詞彙，下表把每一個判準要問的問題，對到舊版表單上的例子：' },
        { type: 'table', head: ['判準', '要問的問題', '舊版表單裡的例子'], rows: [
          ['清楚（clarity）', '動手之前，讀者看得懂這是什麼、按下去會怎樣嗎？', '送出鈕只寫「確定」，沒有說會建立帳號'],
          ['一致（consistency）', '同樣的東西，在每個地方都用同樣的外觀、文字與位置嗎？不同的東西看得出不同嗎？', '網站其他頁面的主要動作都是深藍底白字，這一頁的深藍底卻給了「清除」，主要動作反而是一行底線字'],
          ['效率（efficiency）', '完成工作需要的步驟、輸入、尋找與等待夠少嗎？', '主要動作排在最後、最不醒目，要找一下；找到了還要再按一次「是」'],
          ['回饋（feedback）', '每個動作之後，讀者知道發生了什麼、成功了沒有、錯在哪裡嗎？', '按下「是」之後畫面沒有任何訊息，讀者不知道帳號建好了沒有'],
        ] },
        { type: 'p', text: '清楚與回饋最容易混淆，分界在動作的前後：清楚看的是動作之前，讀者能不能預期結果；回饋看的是動作之後，讀者能不能知道結果。一致性看的是比較：同一頁裡、同一個網站的各頁之間，以及讀者在其他網站已經習慣的慣例（convention），例如表單的送出鈕在欄位的下方。效率看的是成本：步驟、輸入、尋找與等待。' },
        { type: 'p', text: '一個問題有時牽涉不只一個判準。描述或分類時，選這句話最直接在抱怨的那一個：「送出鈕只寫『確定』」抱怨的是讀者看不出結果，是清楚；「這一頁的主要按鈕和別頁長得不一樣」抱怨的是比較的結果，是一致。判準也不是分數：四項都沒有明顯問題，不代表畫面已經最好，只代表這四個問題問過了。' },
        { type: 'callout', tone: 'note', title: '判準的清單不只一種', text: '不同的書與團隊會列出不同的判準，有的列十條、有的列五條，名稱也不一樣，例如把「預防錯誤」「容易學習」「彈性」各自列成一項。本課程的四個判準是這座島的工作詞彙，不是唯一正確的清單。重要的是同一個團隊用同一套詞彙，討論與比較才有共同的基礎。' },
      ],
    },
    {
      id: 'ui01-consistency', title: '一致：同一個動作，同一個樣子',
      blocks: [
        { type: 'p', text: '讀者看介面，通常先看外觀，再讀文字。同一個動作在每個地方都用同一個樣子，讀者學一次就會：看到深藍底白字，就知道「這是往下走的主要動作」，不必每次重新判斷。反過來，外觀不同就是在暗示意義不同。下面的書單，三本書的「加入購物車」用同一個樣子；「試閱」是另一個動作，所以樣子不同。' },
        { type: 'example', id: 'ui01-booklist' },
        { type: 'p', text: '這個範例的事實清單，每一項前面都有分類標籤，說明它是哪一種要求。A 標準：客觀、可以量測的要求，例如 WCAG（Web Content Accessibility Guidelines，網頁內容無障礙指引）規定的文字對比：一般大小的文字在 AA 等級要達到 4.5:1。B 本課規範：這一課設定的設計限制，例如「同一個動作的按鈕外觀相同」，它是設計系統（design system）常見的做法，不是業界一律的標準。C 設計指引：經驗法則，例如主次與分組，用來提醒常見的做法，不代表唯一正確的設計。' },
        { type: 'callout', tone: 'tip', title: '動手試：打破一致', text: '把第二本書的底色調成綠色 #2e7d32。白字仍然達到 AA（5.12:1），單看這個按鈕沒有問題；但三本放在一起，讀者會開始懷疑第二本書是不是不一樣：特價？預購？要不要先讀一下說明？再把它的上下內距改成 16px：它變得比另外兩個大，看起來好像比較重要。最後按「重設」回到一致的樣子。' },
        { type: 'p', text: '一致不是一模一樣。「試閱」和「加入購物車」是不同的動作，如果做成同樣的深藍底，讀者反而分不出差別；同樣地，一本書還沒出版、按鈕真的是「預購」時，給它不同的外觀是在說實話。一致的意思是：外觀的差別，要對應到意義的差別。設計練習的第一題「結帳三步驟的『下一步』」，要你把同一個動作的三個按鈕調成一致。' },
      ],
    },
    {
      id: 'ui01-emphasis', title: '主次：讓主要動作先被找到',
      blocks: [
        { type: 'p', text: '一個畫面常有好幾個動作，但它們的份量不一樣。主要動作（primary action）是讀者在這個畫面上最常、最該做的那一件事；次要動作（secondary action）是也許需要、但不是主線的選擇。在購物車頁，「前往結帳」是主要動作，「繼續逛逛」是次要動作。' },
        { type: 'p', text: '主次清楚同時幫了兩個判準。讀者掃一眼就知道下一步在哪裡，不必把每個按鈕都讀過再決定，這是效率；最醒目的就是他要的那一個，不會被引去按錯，這是清楚。如果每個按鈕都一樣醒目，讀者得自己比較；如果次要動作反而最醒目，就像舊版表單的「清除」，讀者很容易按錯。' },
        { type: 'p', text: '設計練習的第二題用「按鈕底色和卡片底色的對比」來近似按鈕有多醒目，標為 C 設計指引。這是一個簡化的量法，不是視覺權重的公式：醒目的程度還和大小、位置與留白有關，下一課的視覺層級會一一處理。所以把次要動作做成只有邊框的按鈕、或一行文字連結，也都可以是好的設計。' },
        { type: 'callout', tone: 'warning', title: '次要動作不是看不見的動作', text: '想讓主要動作突出，最直接的反應是把其他按鈕調淡，淡到淺灰色的字配白底。結果主次很分明，次要按鈕的字卻讀不清楚：淺灰 #b8c0cc 在白底上只有 1.83:1，遠低於 AA 的 4.5:1。想再挑幾本書的讀者，一樣是你的讀者。次要動作可以退到後面，但文字仍要達到 AA，這是標準，不是品味。' },
        { type: 'p', text: '一個畫面只有一個主要動作嗎？通常一個區塊放一個最醒目的動作比較容易讀；但兩個選項真的同等重要時，例如請讀者選宅配或超商取貨，讓它們看起來一樣反而比較公平，不會暗中把讀者推向其中一個。主次是為了讀者的目標服務，不是為了讓某一個按鈕被按得比較多。' },
      ],
    },
    {
      id: 'ui01-words', title: '控制項調不到的部分：文字、步驟與回饋',
      blocks: [
        { type: 'p', text: '並不是每個設計決定都是一個顏色或一段間距。按鈕寫什麼字、完成一件事要按幾次、按下去之後畫面說什麼，控制項都調不到，要靠判準來想。按鈕的文字最好說出按下去的結果，常見的寫法是動詞加對象：「建立帳號」「加入購物車」「前往結帳」。「確定」「送出」「OK」不算錯，但讀者得從周圍的內容去猜它會做什麼。' },
        { type: 'p', text: '每多一次確認，就多一次點按。確認步驟值得用在做了就很難挽回的動作上，例如刪除會員帳號或付款；註冊帳號、加入購物車做錯了很容易改，與其事先多問一次，不如讓讀者事後可以復原（undo）。回饋則是每個動作之後的交代：成功時說出結果，失敗時說出哪裡不對、怎麼改，要等比較久時說出正在做什麼。' },
        { type: 'p', text: '改版舊表單時，兩位設計者各交了一個提案。比較兩個提案，不是先選一個喜歡的，而是一個判準一個判準地看資料：' },
        { type: 'example', id: 'ui01-proposals' },
        { type: 'p', text: '沒有一案每一項都比較好：A 提案的樣式和網站一致、按一次就送出；B 提案的按鈕文字說出結果，密碼錯誤時也說出規則。定案的版本取兩案各自較好的部分，並把 B 的密碼規則提前寫在欄位下方，讓讀者在打字之前就知道規則，錯誤因此少發生：' },
        { type: 'example', id: 'ui01-signup-after' },
        { type: 'p', text: '和舊版比較：主要動作排在最前面、說出結果、用網站一致的深藍底；「清除」拿掉了，「回首頁」改成一行文字連結「先逛逛」；按一次就送出，送出之後按鈕下方告訴讀者帳號建好了。這個表單用的檢查，也和設計練習不同：文字、點按與送出的次數，是網頁本身可以確認的事實，不需要控制項。' },
      ],
    },
    {
      id: 'ui01-describe', title: '用同一套詞彙描述問題',
      blocks: [
        { type: 'p', text: '判準要能幫上忙，問題就要寫得具體。一句好的問題描述有三個部分：在哪裡、發生什麼事、對讀者有什麼影響，最後標上它違反的判準。寫成這樣，大家才能確認「是不是真的這樣」、討論「要不要修」，修完也知道怎麼檢查。比較下面兩欄：' },
        { type: 'table', head: ['模糊的說法', '可以討論的說法', '判準'], rows: [
          ['這一頁很亂', '註冊表單：最醒目的深藍底按鈕是「清除」，讀者可能誤按而清掉剛填的資料', '清楚、效率'],
          ['按鈕很醜', '書單頁：三個「加入購物車」用了三種底色，讀者會以為它們是不同的動作', '一致'],
          ['結帳好麻煩', '結帳頁：已經登入的會員還要再輸入一次電子郵件', '效率'],
          ['不知道有沒有成功', '書單頁：按下「加入購物車」後畫面沒有變化，讀者不知道書加進去了沒有', '回饋'],
        ] },
        { type: 'p', text: '下面是設計小組走查（walkthrough）島嶼書店時記下的問題，每一句都照這個寫法。個案分析練習的第一題，要你把每一句歸到它最直接違反的判準；第二題用上一節的兩個提案，練習一個判準一個判準地比較。' },
        { type: 'example', id: 'ui01-findings' },
        { type: 'callout', tone: 'note', title: '通過檢查，不等於好介面', text: '設計練習的檢查量得到的是幾件確定的事：對比有沒有達到 AA、同一個動作的按鈕底色與內距是否相同、主要按鈕的底色是否比次要按鈕突出。通過只代表這幾件事成立，不能證明介面好用；其中標準（A）是一定要做到的，本課規範（B）與設計指引（C）則是這一課選定的做法與量法。按鈕的文字、流程的步驟、畫面整體的觀感，以及真正的使用者操作時卡在哪裡，仍要用判準去想，並觀察實際的使用者，這是使用者研究（user research）的工作。' },
      ],
    },
  ],
  examples: [],
  exercises: [],
  quiz: [
    {
      id: 'ui01-q1', prompt: '設計小組要評估島嶼書店新的書單頁。依本課的說法，評估時第一個要問的是什麼？',
      options: [
        '這一頁能不能幫讀者完成他來做的事，例如找到想要的書並加入購物車',
        '這一頁的配色是不是比舊版好看',
        '這一頁用了多少種新的視覺效果',
        '這一頁和其他書店網站長得像不像',
      ],
      answer: 0,
      explanation: '介面的目的是讓使用者達成目標，所以評估從讀者要做的事出發。好看是加分，但再好看的頁面找不到「加入購物車」也是失敗；新的視覺效果本身不是目標；和其他網站相像，只在讀者因此更容易上手時才有意義（慣例），它是一致性的一部分，不是評估的起點。',
    },
    {
      id: 'ui01-q2', prompt: '改版後的商品頁，配色和照片都更精緻了，但讀者找到「加入購物車」花的時間變長了。下面哪一個說法最恰當？',
      options: [
        '美感變好了，所以這次改版一定是改善',
        '美感不重要，下次改版應該只顧可用性',
        '美感與可用性是兩個不同的面向，要分開評估：這次美感進步了，可用性卻在主要任務上退步，需要修正',
        '找按鈕變慢只是讀者還不習慣，不需要評估',
      ],
      answer: 2,
      explanation: '可用性（usability）看使用者能不能有效率地完成目標，美感（aesthetics）看畫面是否和諧悅目，兩者分開評估，才看得出這次改版進步了一項、退步了一項。「一定是改善」與「美感不重要」都是只看一邊；「還不習慣」也許是原因之一，但要觀察才知道，不能拿來跳過評估。',
    },
    {
      id: 'ui01-q3', prompt: '「收藏清單：按下『移出』之後，那本書還留在清單上，畫面也沒有任何提示，讀者不確定到底移出了沒有。」這句問題描述，最直接違反哪一個判準？',
      options: ['清楚', '回饋', '一致', '效率'],
      answer: 1,
      explanation: '問題發生在動作之後：讀者已經按了，介面卻沒有讓他知道結果，這是回饋。清楚看的是動作之前，「移出」這兩個字本身讀者看得懂；一致要和別處比較，這句話沒有比較；效率看步驟與等待，這裡的問題不是步驟太多，而是做完了卻沒有交代。',
    },
    {
      id: 'ui01-q4', prompt: '註冊表單的送出鈕寫哪一個，最能讓讀者在按下之前就知道結果？',
      options: ['確定', '送出', 'OK', '建立帳號'],
      answer: 3,
      explanation: '「建立帳號」是動詞加對象，直接說出按下去的結果，也和頁面的目標「加入會員」對得上。「確定」「送出」「OK」只表示「我要繼續」，讀者得從周圍的內容去猜會發生什麼；一頁裡有好幾個表單或按鈕時，這種通用的字特別容易讓人猶豫。這是清楚的問題。',
    },
    {
      id: 'ui01-q5', prompt: '下面哪一個動作，最適合在按下之後再跳出一次「確定要這樣做嗎？」的確認？',
      options: [
        '刪除會員帳號，所有訂單紀錄也會一起刪除',
        '把一本書加入購物車',
        '建立新的會員帳號',
        '切換書單的排序方式',
      ],
      answer: 0,
      explanation: '每多一次確認就多一次點按，會降低效率，所以只值得用在做了就很難挽回的動作上，刪除帳號連同訂單紀錄正是這種動作。加入購物車與切換排序隨時可以改回來，建立帳號之後也能修改資料；這些動作與其事先多問，不如讓讀者事後容易復原。',
    },
    {
      id: 'ui01-q6', prompt: '書單頁的三個「加入購物車」，第二個是綠底，另外兩個是深藍底，按鈕上的字完全一樣。讀者最可能怎麼想？',
      options: [
        '綠色比較好看，所以讀者比較想按第二個',
        '沒有影響，反正按鈕上的字一樣',
        '讀者會以為整個網站的按鈕都改成綠色了',
        '讀者會懷疑第二本書的按鈕是不是不同的動作，例如特價或預購，停下來多讀一次',
      ],
      answer: 3,
      explanation: '讀者通常先看外觀再讀文字，外觀不同就是在暗示意義不同：第二個按鈕讓人懷疑它代表別的事，多花一次注意力，這是一致的問題。「沒有影響」忽略了外觀本身就在傳達意義；好不好看是美感的問題，不是這裡的重點；同一頁另外兩個仍是深藍，讀者不會因此認為整個網站都換了顏色。',
    },
    {
      id: 'ui01-q7', prompt: '設計練習的檢查「三個『下一步』的上下內距相同」標著 B（本課規範）。這代表什麼？',
      options: [
        'WCAG 規定同一個動作的按鈕，內距必須相同',
        '這是這一課設定的設計限制：同一個動作的按鈕外觀一致；它是設計系統常見的做法，不是業界一律的標準',
        '這是設計指引，通過或不通過都沒有關係',
        '這是瀏覽器的預設行為，設計者不需要決定',
      ],
      answer: 1,
      explanation: 'B 是這一課設定的限制，在這個練習裡要遵守，但它不是普遍的強制標準。A 才是客觀標準，例如 WCAG 的文字對比；WCAG 並沒有要求同一個動作的按鈕內距相同。C 設計指引也不是「沒有關係」，而是常見做法的提醒，不代表唯一正確的設計。內距是設計者的決定，不是瀏覽器替你做的。',
    },
    {
      id: 'ui01-q8', prompt: '購物車練習的三項檢查全部通過了。下面哪一個說法最正確？',
      options: [
        '這個購物車已經是最好的設計，不需要再看',
        '只要文字對比達到 AA，主次怎麼安排都無所謂',
        '通過檢查只代表量得到的幾項要求成立：按鈕的文字、流程，以及實際的使用者操作時的情形，仍要用判準與觀察來評估',
        '檢查沒有通過的設計，一定比通過的差',
      ],
      answer: 2,
      explanation: '檢查量的是確定的幾件事：主要按鈕的底色比較突出、兩個按鈕的文字達到 AA。通過只代表這幾件事成立，不能證明介面好用，所以「最好的設計」說得太滿。對比是可讀性的標準，主次是另一件事，兩者都要顧。主次的檢查是簡化的設計指引，別的做法也可以是好設計，所以沒有通過的設計不一定比較差。',
    },
  ],
  webCode: {
    modes: ['beginner'],
    examples: [signupBefore, bookList, signupAfter],
    exercises: [checkoutNext, cartPrimary],
  },
  cases: {
    scenarios: [findings, proposals],
    exercises: [
      {
        id: 'ui01-x-criteria', kind: 'classify', scenario: 'ui01-findings', title: '把問題歸到判準',
        statement: '把設計小組走查時記下的每一句問題，歸到它最直接違反的判準：清楚、一致、效率或回饋。',
        items: Object.keys(CRITERIA_ANSWER),
        categories: [{ id: 'clarity', label: '清楚' }, { id: 'consistency', label: '一致' }, { id: 'efficiency', label: '效率' }, { id: 'feedback', label: '回饋' }],
        answer: CRITERIA_ANSWER,
        hints: [
          '先問這句話抱怨的事發生在動作之前還是之後：之前看不懂是清楚，之後不知道結果是回饋。',
          '句子裡拿兩個地方互相比較（這裡叫 A、那裡叫 B；這頁在上、那頁在下）的，多半是一致。',
          '讀者其實看得懂、也知道結果，只是要多按、多填、多找的，是效率。',
        ],
        explanation: '清楚：「確定」看不出結果、齒輪圖示猜不出用途、「請輸入」不知道能輸入什麼，三句都是讀者在動手之前看不懂。一致：「加入購物車」三種樣子、同一個動作兩種叫法、「登入」在兩頁的位置不同，三句都是拿兩處比較。效率：重填電子郵件、改地址要重走三步、每次重找縣市，讀者都看得懂也知道結果，只是多花步驟與力氣。回饋：加入購物車後畫面不變、等十秒沒有說明、密碼錯誤只有紅框，三句都是動作之後介面沒有交代。有些句子也碰到其他判準，例如等十秒也許表示系統太慢，但這句話抱怨的是「沒有任何文字說明」，修好回饋，讀者至少知道該等；歸類時選這句話最直接的那一個，修的時候也就知道該先修什麼。',
        mistakes: [
          { answer: { ...CRITERIA_ANSWER, 'f-confirm': 'consistency' }, rule: 'classify.category', why: '以為「確定」的問題是和別頁的用詞不一樣；但這句話沒有拿它和別處比較，說的是讀者按下去之前看不出結果，這是清楚。' },
          { answer: { ...CRITERIA_ANSWER, 'f-wait': 'efficiency' }, rule: 'classify.category', why: '等十秒確實慢，但這句話抱怨的是「沒有任何文字說明正在做什麼」：即使真的要十秒，畫面寫出「正在建立訂單」，讀者就知道發生了什麼。缺的是回饋。' },
          { answer: { ...CRITERIA_ANSWER, 'f-password': 'clarity' }, rule: 'classify.category', why: '密碼錯誤的提示出現在讀者按下送出之後：介面已經知道是哪一條規則沒過，卻沒有說出來。動作之後缺少交代，是回饋的問題。' },
        ],
      },
      {
        id: 'ui01-x-compare', kind: 'classify', scenario: 'ui01-proposals', title: '一個判準一個判準地比較兩個提案',
        statement: '讀「加入會員表單的兩個改版提案」的表格。對每一個判準，判斷哪一案比較好，或兩案一樣。',
        items: Object.keys(COMPARE_ANSWER),
        categories: [{ id: 'a', label: 'A 提案較好' }, { id: 'b', label: 'B 提案較好' }, { id: 'same', label: '兩案一樣' }],
        answer: COMPARE_ANSWER,
        hints: [
          '每一張卡片只看表格裡對應的那一列，不要被你對整個提案的印象影響。',
          '一致看的是和網站其他頁面比：書單與購物車的主要按鈕是什麼樣子？',
          '兩案的文字一字不差時，這一項就是一樣。',
        ],
        explanation: 'A 提案在一致（和網站其他主要按鈕同樣是深藍底白字）與效率（按一次就送出）上較好；B 提案在清楚（「建立帳號」說出結果）與密碼錯誤時的回饋（說出規則）上較好；送出之後的訊息兩案一字不差，一樣。沒有一案每一項都贏，所以比較的結論不是「選 A」或「選 B」，而是逐項取較好的做法：定案版用 A 的樣式與一次送出，加上 B 的按鈕文字與密碼規則說明。B 多一次確認不是錯在「確認」本身：付款或刪除帳號這種難以挽回的動作，多問一次是值得的；註冊帳號做錯了可以修改，多一次確認只是多一個步驟。',
        mistakes: [
          { answer: { ...COMPARE_ANSWER, 'p-done': 'a' }, rule: 'classify.category', why: '覺得 A 整體比較好，這一項也選了 A；但兩案送出之後的訊息一字不差。比較要逐項看資料，不是先選一個喜歡的提案。' },
          { answer: { ...COMPARE_ANSWER, 'p-style': 'b' }, rule: 'classify.category', why: '覺得綠色比較醒目、比較好看；但這一項比的是「和網站其他頁面一樣」，書單與購物車的主要按鈕都是深藍底白字，A 才一致。' },
          { answer: { ...COMPARE_ANSWER, 'p-steps': 'b' }, rule: 'classify.category', why: '以為多一次確認比較安全所以比較好；但這一項比的是效率，B 要按兩次，A 只要一次。多一次確認值不值得，要看動作能不能挽回，註冊並不需要。' },
        ],
      },
    ],
  },
};
