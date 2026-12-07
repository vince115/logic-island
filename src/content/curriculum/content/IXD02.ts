import type { CaseScenario } from '@/lib/case/types';
import { designExample, designExercise } from '@/lib/webcode/controls';
import type { WebControl, WebExample } from '@/lib/webcode/lesson';
import type { LessonContent } from '../schema';

/*
 * IXD02 心智模型與一致性 (IXD-1a). The second lesson of the interaction-design island: what readers believe happens
 * (mental model) against what the system does (system model), the conventions they bring from other products, and the
 * same action behaving the same way in one product. The running example is 島嶼書店; every page is small and fictional.
 * Pages: the soft delete of 我的書評 and the 最近刪除 page are plain pages (their wording and their script's behaviour are
 * the facts: click, count and text); the book page is a beginner panel page whose only control is the link's underline
 * token (W5 role facts, W16 distinct). Exercises (beginner panel, W18): the account page's three 「刪除」 made one action
 * (a click opens the cart's edit mode first; same, B; distinct from the neighbouring 「編輯」, C; contrast every, A) and
 * the checkout step's 「上一步」／「下一步」 restored to the convention (rank, C; distinct with a difference that is not
 * colour, B; the link's underline; contrast, A). The paired case part (CA1) classifies observed problems as internal,
 * external or mental-model problems, and pairs what readers believe with what the system does, deciding by this lesson's
 * principle whether to change the system or the signal.
 */

// ---- pages ----------------------------------------------------------------------------------------------------------
const REVIEWS_CSS = String.raw`body { margin: 0; padding: 16px; font-family: sans-serif; color: #1d2b42; background-color: #f5f7fa; }
.mine { max-width: 420px; padding: 16px; background-color: #ffffff; }
h1 { margin: 0 0 12px; font-size: 20px; }
.list { margin: 0; padding: 0; list-style: none; }
.list li { display: flex; align-items: center; gap: 8px; padding: 8px 0; border-top: 1px solid #e2e6ec; }
.list .what { flex: 1 1 auto; }
.del { padding: 6px 12px; border: 1px solid #b3261e; background-color: #ffffff; color: #b3261e; font-size: 14px; }
.status { margin: 12px 0 0; color: #0f6b3a; }
.undo { padding: 6px 12px; border: 1px solid #1e5bb8; background-color: #ffffff; color: #1e5bb8; font-size: 14px; }`;

const REVIEWS_HTML = String.raw`<section class="mine">
  <h1>我的書評</h1>
  <ul class="list">
    <li id="r1"><span class="what">《海風的筆記》：讀完想去海邊走走。</span>
      <button class="del" id="del-r1" type="button">刪除</button></li>
    <li id="r2"><span class="what">《燈塔看守人》：結尾有點倉促。</span>
      <button class="del" id="del-r2" type="button">刪除</button></li>
  </ul>
  <p class="status" role="status"></p>
  <button class="undo" type="button" hidden>復原</button>
</section>`;

const REVIEWS_JS = String.raw`const list = document.querySelector('.list');
const status = document.querySelector('.status');
const undo = document.querySelector('.undo');
let last = null;
for (const del of document.querySelectorAll('.del')) {
  del.addEventListener('click', () => {
    const item = del.closest('li');
    last = { item, next: item.nextElementSibling };
    item.remove();
    status.textContent = '已把這則書評移到「最近刪除」，30 天內可以復原。';
    undo.hidden = false;
    undo.focus();
  });
}
undo.addEventListener('click', () => {
  if (!last) return;
  list.insertBefore(last.item, last.next);
  status.textContent = '已復原這則書評。';
  undo.hidden = true;
  last.item.querySelector('.del').focus();
  last = null;
});`;

/** A book page: 「看 128 則書評」 is a link to the reviews below, 「加入購物車」 a button that acts in place; the panel sets the link's underline. */
const BOOK = String.raw`<!DOCTYPE html>
<html lang="zh-Hant">
<head>
  <title>島嶼書店：海風的筆記</title>
  <style>
    body { margin: 0; padding: 16px; font-family: sans-serif; color: #1d2b42; background-color: #f5f7fa; }
    .book { max-width: 420px; padding: 16px; background-color: #ffffff; }
    h1 { margin: 0 0 4px; font-size: 20px; }
    .meta { margin: 0 0 12px; color: #4a5568; }
    .reviews { color: #1e5bb8; text-decoration-line: var(--review-line); }
    .price { margin: 0 0 12px; font-weight: 700; }
    .buy { padding: 8px 16px; border: 1px solid #1e5bb8; background-color: #1e5bb8; color: #ffffff; font-size: 16px; }
    .status { margin: 8px 0 0; color: #0f6b3a; }
    .notes { max-width: 420px; margin-top: 12px; padding: 16px; background-color: #ffffff; }
    .notes h2 { margin: 0 0 8px; font-size: 16px; }
  </style>
  <link rel="stylesheet" href="style.css">
</head>
<body>
  <article class="book">
    <h1>海風的筆記</h1>
    <p class="meta">散文　4.6 分，<a class="reviews" href="#reviews">看 128 則書評</a></p>
    <p class="price">NT$ 320</p>
    <button class="buy" type="button">加入購物車</button>
    <p class="status" role="status"></p>
  </article>
  <section class="notes" id="reviews">
    <h2>讀者書評</h2>
    <p>讀完想去海邊走走。</p>
  </section>
  <script>
    document.querySelector('.buy').addEventListener('click', () => {
      document.querySelector('.status').textContent = '已加入購物車，購物車裡有 1 本書。';
    });
  </script>
</body>
</html>`;

const RECENT_CSS = String.raw`body { margin: 0; padding: 16px; font-family: sans-serif; color: #1d2b42; background-color: #f5f7fa; }
.box { max-width: 420px; margin: 0 0 12px; padding: 16px; background-color: #ffffff; }
h2 { margin: 0 0 8px; font-size: 16px; }
.row { display: flex; align-items: center; gap: 8px; margin: 0; padding: 8px 0; border-top: 1px solid #e2e6ec; }
.row .what { flex: 1 1 auto; }
.note { margin: 0 0 8px; font-size: 14px; color: #4a5568; }
.del { padding: 6px 12px; border: 1px solid #b3261e; background-color: #ffffff; color: #b3261e; font-size: 14px; }
.act { padding: 6px 12px; border: 1px solid #1e5bb8; background-color: #ffffff; color: #1e5bb8; font-size: 14px; }
.purge { margin-top: 12px; padding: 8px 16px; border: 1px solid #b3261e; background-color: #b3261e; color: #ffffff; font-size: 14px; font-weight: 700; }
.confirm { margin: 12px 0 0; padding: 12px; border: 1px solid #b3261e; }`;

const RECENT_HTML = String.raw`<section class="box">
  <h2>我的書評</h2>
  <p class="row"><span class="what">《島上的植物圖鑑》：圖很美。</span>
    <button class="del" type="button">刪除</button></p>
</section>
<section class="box">
  <h2>最近刪除</h2>
  <p class="note">刪除的書評會在這裡保留 30 天，之後自動清除。</p>
  <p class="row"><span class="what">《海風的筆記》：讀完想去海邊走走。</span>
    <button class="act" type="button">復原</button></p>
  <button class="purge" type="button">永久刪除全部（無法復原）</button>
  <div class="confirm" role="alertdialog" aria-labelledby="confirm-text" hidden>
    <p id="confirm-text">永久刪除 1 則書評？刪除後無法復原。</p>
    <button class="act" id="confirm-no" type="button">取消</button>
    <button class="purge" id="confirm-yes" type="button">永久刪除</button>
  </div>
</section>`;

const RECENT_JS = String.raw`const ask = document.querySelector('.confirm');
document.querySelector('.purge').addEventListener('click', () => { ask.hidden = false; document.querySelector('#confirm-no').focus(); });
document.querySelector('#confirm-no').addEventListener('click', () => { ask.hidden = true; });`;

/** The account page: three 「刪除」 (cart, wish list, saved address); the cart's appears only in its edit mode. */
const ACCOUNT = String.raw`<!DOCTYPE html>
<html lang="zh-Hant">
<head>
  <title>島嶼書店：我的帳戶</title>
  <style>
    body { margin: 0; padding: 16px; font-family: sans-serif; color: #1d2b42; background-color: #f5f7fa; }
    .panel { max-width: 440px; margin: 0 0 12px; padding: 12px; background-color: #ffffff; }
    .head { display: flex; justify-content: space-between; align-items: center; }
    h2 { margin: 0 0 8px; font-size: 16px; }
    .row { display: flex; flex-wrap: wrap; align-items: center; gap: 8px; margin: 0; padding: 8px 0; border-top: 1px solid #e2e6ec; }
    .row .what { flex: 1 1 160px; }
    .act, .toggle { padding: 6px 12px; border: 1px solid #1e5bb8; background-color: #ffffff; color: #1e5bb8; font-size: 14px; }
    .del { padding: 6px 12px; border: 1px solid currentColor; background-color: #ffffff; font-size: 14px; text-decoration-line: none; }
    .del-wish { border-style: var(--wish-del-frame); text-decoration-line: var(--wish-del-line); }
  </style>
  <link rel="stylesheet" href="style.css">
</head>
<body>
  <section class="panel" id="cart">
    <div class="head"><h2>購物車</h2><button class="toggle" id="edit-cart" type="button">編輯</button></div>
    <p class="row"><span class="what">海風的筆記　NT$ 320</span>
      <button class="act" type="button">移到願望清單</button>
      <button class="del del-cart" type="button" hidden>刪除</button></p>
  </section>
  <section class="panel" id="wish">
    <h2>願望清單</h2>
    <p class="row"><span class="what">燈塔看守人　NT$ 280</span>
      <button class="act" type="button">加入購物車</button>
      <button class="del del-wish" type="button">刪除</button></p>
  </section>
  <section class="panel" id="addr">
    <h2>常用地址</h2>
    <p class="row"><span class="what">住家：海港路 12 號</span>
      <button class="act act-addr" type="button">編輯</button>
      <button class="del del-addr" type="button">刪除</button></p>
  </section>
  <script>
    const edit = document.querySelector('#edit-cart');
    edit.addEventListener('click', () => {
      const editing = edit.textContent === '編輯';
      edit.textContent = editing ? '完成' : '編輯';
      for (const del of document.querySelectorAll('#cart .del')) del.hidden = !editing;
    });
  </script>
</body>
</html>`;

/** A checkout step: 「上一步」 is a link back to the cart, 「下一步」 the form's submit button; the panel sets both. */
const CHECKOUT = String.raw`<!DOCTYPE html>
<html lang="zh-Hant">
<head>
  <title>島嶼書店：結帳</title>
  <style>
    body { margin: 0; padding: 16px; font-family: sans-serif; color: #1d2b42; background-color: #f5f7fa; }
    .step { max-width: 400px; padding: 16px; background-color: #ffffff; }
    .progress { margin: 0 0 4px; font-size: 14px; color: #4a5568; }
    h1 { margin: 0 0 8px; font-size: 20px; }
    label { display: block; margin: 8px 0 4px; }
    input { display: block; width: 100%; box-sizing: border-box; padding: 8px; font-size: 16px; }
    .actions { display: flex; justify-content: space-between; align-items: center; margin-top: 16px; }
    .back, .next { padding: 8px 16px; border: 0; font-size: 16px; }
    .back { display: inline-block; text-decoration-line: var(--back-line); }
    .next { text-decoration-line: var(--next-line); }
  </style>
  <link rel="stylesheet" href="style.css">
</head>
<body>
  <form class="step" method="post">
    <p class="progress">第 2 步，共 3 步</p>
    <h1>收件資料</h1>
    <label for="name">收件人</label>
    <input id="name" name="name" autocomplete="name">
    <label for="address">地址</label>
    <input id="address" name="address" autocomplete="street-address">
    <div class="actions">
      <a class="back" href="#cart">上一步</a>
      <button class="next" type="submit">下一步</button>
    </div>
  </form>
</body>
</html>`;

// ---- controls -------------------------------------------------------------------------------------------------------
const textColor = (id: string, label: string, selector: string): WebControl => ({ id, label, target: { selector, property: 'color' }, input: 'color' });
const background = (id: string, label: string, selector: string): WebControl => ({ id, label, target: { selector, property: 'background-color' }, input: 'color' });
const line = (id: string, label: string, variable: `--${string}`): WebControl => ({ id, label, target: { variable }, input: 'keyword', values: ['underline', 'none'], names: ['有底線', '沒有底線'] });

const reviewLine = line('review-line', '「看 128 則書評」的底線（--review-line）', '--review-line');
const deleteControls: WebControl[] = [
  textColor('cart-text', '購物車「刪除」的文字顏色', '.del-cart'),
  background('cart-bg', '購物車「刪除」的底色', '.del-cart'),
  textColor('wish-text', '願望清單「刪除」的文字顏色', '.del-wish'),
  { id: 'wish-frame', label: '願望清單「刪除」的外框（--wish-del-frame）', target: { variable: '--wish-del-frame' }, input: 'keyword', values: ['none', 'solid'], names: ['沒有外框', '實線外框'] },
  line('wish-line', '願望清單「刪除」的底線（--wish-del-line）', '--wish-del-line'),
  { id: 'wish-size', label: '願望清單「刪除」的字級', target: { selector: '.del-wish', property: 'font-size' }, input: 'scale', unit: 'px', values: [12, 14, 16] },
  textColor('addr-text', '常用地址「刪除」的文字顏色', '.del-addr'),
];
const stepControls: WebControl[] = [
  textColor('back-text', '「上一步」的文字顏色', '.back'),
  background('back-bg', '「上一步」的底色', '.back'),
  line('back-line', '「上一步」的底線（--back-line）', '--back-line'),
  textColor('next-text', '「下一步」的文字顏色', '.next'),
  background('next-bg', '「下一步」的底色', '.next'),
  line('next-line', '「下一步」的底線（--next-line）', '--next-line'),
];

// ---- examples -------------------------------------------------------------------------------------------------------
const softDelete: WebExample = {
  id: 'ixd02-soft-delete', title: '我的書評：「刪除」之後發生了什麼',
  description: '島嶼書店會員頁的「我的書評」。先想一想：按下「刪除」，你以為這則書評會怎樣？再按按看，讀一讀畫面說了什麼，然後按「復原」。',
  files: { html: REVIEWS_HTML, css: REVIEWS_CSS, js: REVIEWS_JS },
  observe: [
    { check: 'count', selector: '.list li', count: 2, label: '一開始清單上有 2 則書評' },
    { do: 'click', selector: '#del-r1' },
    { check: 'count', selector: '.list li', count: 1, label: '按下第一則的「刪除」，它從清單上消失了' },
    { check: 'text', selector: '.status', text: '30 天內可以復原', match: 'includes', label: '同時，清單下方說出系統真正做的事：移到「最近刪除」，30 天內可以復原' },
    { do: 'click', selector: '.undo' },
    { check: 'count', selector: '.list li', count: 2, label: '按「復原」，書評回到清單上，又是 2 則' },
  ],
};

const linkButton = designExample({
  id: 'ixd02-link-button', title: '書籍頁：連結的樣子，按鈕的樣子',
  description: '《海風的筆記》的書籍頁。「看 128 則書評」會帶你到頁面下方的書評，「加入購物車」則在原地把書放進購物車。這是一個有控制項的頁面：唯一的控制項是書評連結的底線，它產生的 CSS 會一起顯示（唯讀，可以收合）；你只要操作控制項，不需要寫 CSS。',
  files: { html: BOOK },
  design: { mode: 'beginner', controls: [reviewLine], initial: { 'review-line': 'underline' } },
  observe: [
    { check: 'role', selector: '.reviews', role: 'link', label: '依本站簡化的角色規則，「看 128 則書評」是連結（link）：它是有 href 的 a；這不是螢幕閱讀器實際的輸出' },
    { check: 'role', selector: '.buy', role: 'button', label: '依同一套簡化規則，「加入購物車」是按鈕（button）' },
    { check: 'distinct', category: 'B', nonColor: true, selectors: ['.reviews', '.meta'], properties: ['color', 'text-decoration-line'], label: '書評連結和同一行的說明文字，除了顏色，還有底線這個不靠顏色的差別' },
    { check: 'distinct', category: 'B', nonColor: true, selectors: ['.buy', '.reviews'], properties: ['background-color', 'color', 'border-top-style', 'text-decoration-line'], label: '按鈕和連結看起來是兩種東西：按鈕有底色與外框，連結是帶底線的文字' },
    { do: 'click', selector: '.buy' },
    { check: 'text', selector: '.status', text: '已加入購物車', match: 'includes', label: '按下「加入購物車」，頁面留在原地，按鈕下方說出結果' },
  ],
});

const purge: WebExample = {
  id: 'ixd02-purge', title: '最近刪除：不一樣的動作，不一樣的樣子',
  description: '同一個會員頁的另一個區塊。「我的書評」的「刪除」和「最近刪除」裡的「永久刪除全部」都叫刪除，但結果很不一樣。比較兩個按鈕的樣子，再按「永久刪除全部」看看會發生什麼事。',
  files: { html: RECENT_HTML, css: RECENT_CSS, js: RECENT_JS },
  observe: [
    { check: 'distinct', category: 'C', selectors: ['.purge', '.del'], properties: ['background-color', 'color', 'font-weight'], label: '「永久刪除全部」和一般的「刪除」看起來不同：實心紅底、白字、粗體' },
    { check: 'text', selector: '.purge', text: '無法復原', match: 'includes', label: '按鈕上直接寫出「無法復原」' },
    { check: 'contrast', category: 'A', selector: '.purge', label: '「永久刪除全部」的白字在紅底上達到 WCAG 1.4.3 的 AA' },
    { do: 'click', selector: '.purge' },
    { check: 'text', selector: '#confirm-text', text: '刪除後無法復原', match: 'includes', label: '按下之後先問一次，並再說一次刪除後無法復原' },
  ],
};

// ---- exercises ------------------------------------------------------------------------------------------------------
const deleteEverywhere = designExercise({
  id: 'ixd02-x-delete', title: '三個地方的「刪除」',
  statement: '島嶼書店「我的帳戶」頁有三個地方可以刪除：購物車（要先按右上角的「編輯」才會出現）、願望清單、常用地址。三個「刪除」做的是同一件事：把這一項移到「最近刪除」，30 天內可以復原。它們卻長成三種樣子：購物車的是實心紅底，願望清單的是灰色小字加底線，常用地址的和旁邊的「編輯」一模一樣。用控制項把三個「刪除」調成同一個樣子，讓它們和旁邊不是刪除的動作看得出不同，而且文字要清楚可讀（WCAG 1.4.3 的 AA）。檢查會先按購物車的「編輯」，再比較三個「刪除」。只要操作控制項，不需要寫 CSS。',
  hints: [
    '先決定以哪一種樣子為準。實心紅底在這個網站留給「永久刪除」這種無法復原的動作；可以復原的「刪除」用紅字、白底、紅色外框。',
    '願望清單的「刪除」要補上外框、拿掉底線、字級調回 14px；常用地址的「刪除」要換掉和「編輯」一樣的藍色。',
    '購物車的「刪除」平常是藏起來的：先按「編輯」，才看得到它現在的樣子。它的文字與底色都要調：文字 #b3261e、底色 #ffffff。',
  ],
  explanation: '參考解答讓三個「刪除」都是紅字（#b3261e）、白底、紅色實線外框、沒有底線、14px：購物車的文字改成 #b3261e、底色改成 #ffffff；願望清單的文字改成 #b3261e、外框改成實線、拿掉底線、字級改成 14px；常用地址的文字改成 #b3261e。三個地方的「刪除」結果相同（都可以在 30 天內復原），所以給它們同一個樣子：讀者在願望清單學會「紅框紅字是刪除、刪了還能救」，到購物車與常用地址不必再猜一次，這是內部一致性。以紅框為準而不是實心紅底，是因為這個網站把實心紅底留給「永久刪除」：外觀的差別要對應到結果的差別。常用地址的問題是另一種：它和旁邊的「編輯」一模一樣，讀者只能靠讀字分辨，一不小心就按到另一個動作。這一題的檢查有三類：三個「刪除」外觀相同是本課規範（B），這個產品把同一個動作訂成同一個樣子；「刪除」和「編輯」看得出不同是設計指引（C），比較的是顏色、外框與底線，差一項就算通過，這是簡化的量法；文字達到 1.4.3 的 AA 是標準（A）。外觀一致只是一半，三個「刪除」按下去的行為也要一致，例如都不先跳確認、都在畫面上說出「已移到最近刪除」，這要靠頁面的指令稿，不是控制項調得到的。真實的專案會讓三處共用同一個按鈕元件；這一題讓每一處各有控制項，是為了讓你看見不一致是怎麼累積出來的。',
  fixed: { html: ACCOUNT },
  design: {
    mode: 'beginner', controls: deleteControls,
    initial: { 'cart-text': '#ffffff', 'cart-bg': '#b3261e', 'wish-text': '#6b7280', 'wish-frame': 'none', 'wish-line': 'underline', 'wish-size': 12, 'addr-text': '#1e5bb8' },
  },
  solution: { 'cart-text': '#b3261e', 'cart-bg': '#ffffff', 'wish-text': '#b3261e', 'wish-frame': 'solid', 'wish-line': 'none', 'wish-size': 14, 'addr-text': '#b3261e' },
  steps: [
    { do: 'click', selector: '#edit-cart' },
    { check: 'same', category: 'B', selector: '.del', properties: ['color', 'background-color', 'border-top-style', 'text-decoration-line', 'font-size'], label: '三個「刪除」的文字顏色、底色、外框、底線與字級都相同' },
    { check: 'distinct', category: 'C', selectors: ['.del-addr', '.act-addr'], properties: ['color', 'background-color', 'border-top-color', 'border-top-style', 'text-decoration-line'], label: '常用地址的「刪除」和旁邊的「編輯」看得出不同' },
    { check: 'contrast', category: 'A', selector: '.del', every: true, label: '每個「刪除」的文字都達到 WCAG 1.4.3 的 AA' },
  ],
  mistakes: [
    { state: { 'wish-text': '#b3261e', 'wish-frame': 'solid', 'wish-line': 'none', 'wish-size': 14, 'addr-text': '#b3261e' }, fails: '三個「刪除」的文字顏色、底色、外框、底線與字級都相同',
      why: '願望清單與常用地址都改好了，卻忘了購物車的「刪除」：它平常藏著，按下「編輯」才出現，出現時還是實心紅底。互動的不一致常常躲在某個狀態裡，要把每個狀態都打開來看。' },
    { state: { 'cart-text': '#1e5bb8', 'cart-bg': '#ffffff', 'wish-text': '#1e5bb8', 'wish-frame': 'solid', 'wish-line': 'none', 'wish-size': 14 }, fails: '常用地址的「刪除」和旁邊的「編輯」看得出不同',
      why: '以常用地址的藍框為準，把三個「刪除」都調成藍字藍框：三者一致了，卻和「編輯」「加入購物車」這些動作一模一樣。一致是同一個動作同一個樣子，不是所有按鈕都同一個樣子。' },
    { state: { 'cart-text': '#e57373', 'cart-bg': '#ffffff', 'wish-text': '#e57373', 'wish-frame': 'solid', 'wish-line': 'none', 'wish-size': 14, 'addr-text': '#e57373' }, fails: '每個「刪除」的文字都達到 WCAG 1.4.3 的 AA',
      why: '為了讓「刪除」看起來不那麼嚇人，選了淺紅 #e57373：三個一致了，也和「編輯」不同，但淺紅字在白底上只有 2.99:1，變成一致地難讀。' },
  ],
});

const checkoutSteps = designExercise({
  id: 'ixd02-x-checkout', title: '結帳的「上一步」與「下一步」',
  statement: '結帳第 2 步「收件資料」的下方有兩個動作：「上一步」是回到購物車的連結，「下一步」是送出這一步的按鈕。現在兩者的樣子對調了：「上一步」是實心藍底，像主要按鈕；「下一步」是藍色帶底線的字，像一個連結。讀者照著在別的網站學到的慣例，很可能先按到最醒目的「上一步」。用控制項把慣例還回來：「下一步」比「上一步」醒目，帶人去別處的「上一步」看起來像連結（有底線），在原地送出的「下一步」看起來像按鈕，兩者的文字都清楚可讀（WCAG 1.4.3 的 AA）。只要操作控制項，不需要寫 CSS。',
  hints: [
    '先問：這一步填完之後，讀者最常要做的是哪一件事？那一個給實心的深色底。',
    '連結與按鈕的差別不只是顏色：連結通常是帶底線的文字，按鈕通常有底色、沒有底線。',
    '「下一步」：文字 #ffffff、底色 #1e5bb8、沒有底線；「上一步」：文字 #1e5bb8、底色 #ffffff、有底線。',
  ],
  explanation: '參考解答把「下一步」改成深藍底白字、沒有底線（#1e5bb8，白字 6.47:1），把「上一步」改成白底藍字、有底線（#1e5bb8 在白底上 6.47:1）。這是外部一致性：讀者在許多網站的結帳流程裡學到，往前走的主要動作是最醒目的實心按鈕，回頭的動作比較低調；帶人去另一個地方的是連結，通常是帶底線的文字，在原地做一件事的是按鈕。順著這些慣例，讀者不必在這一頁重新學一次，也比較不會把最醒目的「上一步」當成「下一步」，結果回到購物車、還以為表單送出了。這一題的檢查：「下一步」的底色比「上一步」突出，用底色和卡片的對比近似醒目程度，是設計指引（C），醒目還和大小、位置有關；連結和按鈕要有不靠顏色的差別是本課規範（B）；「上一步」有底線是頁面的事實，沒有分類；兩者的文字達到 1.4.3 的 AA 是標準（A）。慣例不是唯一正確的做法：有些流程把「上一步」做成只有外框的次要按鈕，也一樣清楚，只要主次分明、連結與按鈕不混淆。這一頁「上一步」是連結、「下一步」是按鈕，是頁面本來的 HTML；這一題只讓它們的樣子跟上它們的行為。',
  fixed: { html: CHECKOUT },
  design: {
    mode: 'beginner', controls: stepControls,
    initial: { 'back-text': '#ffffff', 'back-bg': '#1e5bb8', 'back-line': 'none', 'next-text': '#1e5bb8', 'next-bg': '#ffffff', 'next-line': 'underline' },
  },
  solution: { 'back-text': '#1e5bb8', 'back-bg': '#ffffff', 'back-line': 'underline', 'next-text': '#ffffff', 'next-bg': '#1e5bb8', 'next-line': 'none' },
  steps: [
    { check: 'rank', category: 'C', selectors: ['.next', '.back'], by: 'contrast', part: 'background', label: '「下一步」的底色比「上一步」更突出（和卡片底色的對比較高）' },
    { check: 'distinct', category: 'B', nonColor: true, selectors: ['.back', '.next'], properties: ['background-color', 'color', 'text-decoration-line'], label: '連結「上一步」和按鈕「下一步」除了顏色，還有不靠顏色的差別' },
    { check: 'style', selector: '.back', property: 'text-decoration-line', value: 'underline', label: '「上一步」有底線：它是連結，看起來也像連結' },
    { check: 'contrast', category: 'A', selector: '.actions > *', every: true, label: '「上一步」與「下一步」的文字都達到 WCAG 1.4.3 的 AA' },
  ],
  mistakes: [
    { state: { 'back-text': '#1e5bb8', 'back-bg': '#ffffff', 'next-text': '#ffffff', 'next-bg': '#1e5bb8' }, fails: '「上一步」有底線：它是連結，看起來也像連結',
      why: '把兩者的顏色對調了，底線卻沒有跟著換：「下一步」成了帶底線的按鈕，「上一步」成了沒有底線的藍字。主次對了，但讀者看不出哪一個是連結、哪一個是按鈕。' },
    { state: { 'back-line': 'underline', 'next-text': '#ffffff', 'next-bg': '#1e5bb8', 'next-line': 'none' }, fails: '「下一步」的底色比「上一步」更突出（和卡片底色的對比較高）',
      why: '把「下一步」改成實心藍底，卻讓「上一步」也保留實心藍底，只多了底線：兩個一樣醒目，讀者還是得把兩個字都讀過才知道往哪裡走。' },
    { state: { 'back-text': '#1e5bb8', 'back-bg': '#ffffff', 'back-line': 'underline', 'next-text': '#ffffff', 'next-bg': '#5c9dff', 'next-line': 'none' }, fails: '「上一步」與「下一步」的文字都達到 WCAG 1.4.3 的 AA',
      why: '慣例都還回來了，但「下一步」選了亮藍 #5c9dff：白字只有 2.72:1，最重要的按鈕反而最難讀。醒目要靠深而飽和的底色，不是靠亮。' },
  ],
});

// ---- case analysis --------------------------------------------------------------------------------------------------
const findings: CaseScenario = {
  id: 'ixd02-findings', title: '讀者回報與走查時記下的問題',
  description: '設計小組整理了島嶼書店的客服紀錄、讀者訪談與自己的走查，記下讀者的預期和網站的行為對不上的地方。頁面與問題都是示意的。',
  cards: [
    { id: 'f-confirm', text: '購物車的「刪除」按下去就刪掉；願望清單的「刪除」會先跳出「確定要刪除嗎？」。' },
    { id: 'f-enter', text: '首頁的搜尋框按 Enter 就開始搜尋；書單頁的搜尋框按 Enter 沒有反應，一定要按放大鏡。' },
    { id: 'f-added', text: '在書單頁按「加入購物車」，按鈕旁出現「已加入」；在書籍頁按同一個按鈕，卻直接跳到購物車頁。' },
    { id: 'f-logo', text: '按左上角的島嶼書店標誌，只會重新整理目前的頁面，不會回到首頁。' },
    { id: 'f-dialog', text: '手機版的確認視窗把「確定」放在左邊、「取消」放在右邊，和同一支手機上系統內建的確認視窗左右相反。' },
    { id: 'f-underline', text: '首頁藍色帶底線的「本週精選」只是標題，按了沒有反應；真正的連結「看全文」卻是灰色、沒有底線。' },
    { id: 'f-autosave', text: '書評編輯器每隔幾秒就自動存檔，畫面上卻沒有任何字樣；讀者以為還沒存，到處找「儲存」按鈕，關掉分頁前還把整段文字複製起來。' },
    { id: 'f-hold', text: '讀者以為按了「暫存訂單」，書店就替他把書留下來；系統其實只存了書單，書賣完了一樣買不到。' },
  ],
};
const KINDS_ANSWER: Record<string, string> = {
  'f-confirm': 'internal', 'f-enter': 'internal', 'f-added': 'internal',
  'f-logo': 'external', 'f-dialog': 'external', 'f-underline': 'external',
  'f-autosave': 'model', 'f-hold': 'model',
};

const beliefs: CaseScenario = {
  id: 'ixd02-beliefs', title: '讀者以為的，和系統做的',
  description: '左表是設計小組從讀者訪談與客服紀錄整理出來的五種想法，右表是島嶼書店的系統實際的行為，順序已經打亂。每一種想法都對應到右表的一項行為。',
  tables: [
    {
      id: 'said', title: '讀者說的話', head: ['代號', '讀者說的話'],
      rows: [
        ['A', '付款頁的分頁關掉，訂單就取消了吧。'],
        ['B', '取消訂單之後，錢應該馬上退回我的卡。'],
        ['C', '填收件資料時按瀏覽器的上一頁，應該會回到購物車那一步。'],
        ['D', '按「送出訂單」之後畫面沒反應，我就再按一次。'],
        ['E', '把折價券代碼打進欄位，總金額就會自動扣掉。'],
      ],
    },
    {
      id: 'does', title: '系統實際的行為', head: ['代號', '系統實際的行為'],
      rows: [
        ['1', '按下「前往付款」時訂單就成立，狀態是「待付款」；保留 30 分鐘，沒有付款才自動取消。'],
        ['2', '折價券代碼要按「套用」才生效；只打在欄位裡，結帳時不會折抵。'],
        ['3', '每按一次「送出訂單」就建立一筆新訂單；連按兩次會成立兩筆訂單，也扣兩次款。'],
        ['4', '取消訂單後，退款要經過發卡銀行，7 到 14 個工作天才會回到信用卡。'],
        ['5', '結帳途中按瀏覽器的上一頁，會離開結帳流程，已經填好的收件資料全部清空。'],
      ],
    },
  ],
};
const GAPS_REFERENCE: Record<string, string> = { 'A|1': 'sig', 'B|4': 'sig', 'C|5': 'sys', 'D|3': 'sys', 'E|2': 'sys' };
const BELIEF_ROWS = ['A', 'B', 'C', 'D', 'E'];
const BEHAVIOUR_COLUMNS = ['1', '2', '3', '4', '5'];

// ---- the lesson -----------------------------------------------------------------------------------------------------
export const IXD02: LessonContent = {
  lessonId: 'IXD02',
  motivation: '讀者按下「刪除」，以為書評從此消失；系統其實把它收進「最近刪除」，30 天內還能救回來。讀者關掉付款頁，以為訂單取消了；系統卻還替他保留著一筆待付款的訂單。介面沒有壞，壞的是讀者心裡的那張圖和系統真正的運作對不上。這一課學會分辨這兩張圖，認識讀者從別的網站帶來的慣例，找出同一個產品裡做法不一致的互動，並且決定一個落差該改系統，還是該改訊號。',
  sections: [
    {
      id: 'ixd02-gap', title: '讀者以為的，和系統真正做的',
      blocks: [
        { type: 'p', text: '每個人操作一個系統時，心裡都有一張「它大概是這樣運作的」圖：按下這個會怎樣、東西存在哪裡、做錯了能不能回頭。這張圖叫心智模型（mental model）。它不必正確，也不必完整，只要夠讀者預測下一步就好。系統真正的運作方式則叫系統模型（system model），工程師依它寫出來的程式，有時也叫實作模型（implementation model）。上一課談的是讀者怎麼知道可以操作；這一課問的是按下去之後，結果和讀者以為的一不一樣。' },
        { type: 'p', text: '下面是島嶼書店會員頁的「我的書評」。按下「刪除」之前先猜一猜：這則書評會怎樣？永遠不見，還是可以救回來？' },
        { type: 'example', id: 'ixd02-soft-delete' },
        { type: 'p', text: '許多讀者心裡的「刪除」是永遠不見；這個系統的「刪除」其實是移到「最近刪除」，保留 30 天。兩張圖之間的距離就是落差（gap）。落差本身不一定是壞事，這裡系統的做法對讀者更有利；危險的是讀者不知道。以為刪了就沒了的讀者，可能因此不敢刪，也可能以為隱私已經處理好。這一頁用兩個地方縮小落差：刪除之後馬上說出系統做了什麼，並在原地提供「復原」。' },
        { type: 'p', text: '縮小落差只有兩個方向。一是改系統，讓它的行為接近讀者的預期；二是改訊號（signifier），也就是畫面上的文字、樣子與回饋，讓讀者的心智模型跟上系統。哪一個方向比較好，要看落差讓讀者付出什麼，本課最後一節會給一個判斷原則。' },
      ],
    },
    {
      id: 'ixd02-conventions', title: '慣例：讀者從別處帶來的預期',
      blocks: [
        { type: 'p', text: '讀者的心智模型大多不是在你的網站上學會的，而是從他用過的其他網站、App 與作業系統帶來的。許多產品共同的做法叫慣例（convention），例如：帶底線的文字是連結，按了會去別的地方；有底色的是按鈕，按了會在原地做一件事；按左上角的標誌回首頁；結帳時往前走的按鈕最醒目；無法復原的動作看起來特別不一樣。產品跟上這些慣例，叫外部一致性（external consistency）。' },
        { type: 'example', id: 'ixd02-link-button' },
        { type: 'p', text: '這一頁的連結與按鈕，樣子和行為對得上：「看 128 則書評」是帶底線的藍字，按了會跳到下方的書評；「加入購物車」是實心藍底的按鈕，按了留在原地，下方說出結果。事實清單裡的「角色」是本站簡化的規則：有 href 的 a 算連結，button 算按鈕；它幫你確認頁面寫的是哪一種元素，不是螢幕閱讀器實際唸出的內容。連結與按鈕的 HTML 怎麼寫，在網頁島（WEB）有完整的說明；這裡只看讀者的預期。' },
        { type: 'callout', tone: 'tip', title: '動手試：拿掉底線', text: '把「看 128 則書評」的底線改成「沒有底線」。它和旁邊的說明文字只剩顏色的差別，第三項檢查就不再成立：分不清顏色的讀者，或在陽光下看手機的讀者，可能根本看不出那是連結。再把底線改回來。' },
        { type: 'p', text: '慣例的力量來自讀者不必想。順著慣例，讀者把在別處學到的直接用上；違反慣例，就要讀者在你的網站重新學一次，學會之前還可能按錯。所以違反慣例要有理由，下一節之後會談什麼時候值得。' },
      ],
    },
    {
      id: 'ixd02-internal', title: '內部一致性：同一個產品，同一個動作',
      blocks: [
        { type: 'p', text: '內部一致性（internal consistency）是同一個產品裡，同一個動作在每個地方都長得一樣、行為也一樣。UI 設計島的 UI01 已經把「一致」列為評估介面的四個判準之一。UI03 談的相似性，說明功能相同的元素應該看起來相似。這一課再往前一步：不只看起來一樣，按下去的結果也要一樣。' },
        { type: 'p', text: '例如購物車的「刪除」按下去就刪掉，願望清單的「刪除」卻先問「確定要刪除嗎？」：讀者在願望清單習慣了會有確認，到了購物車就可能一按就刪掉不想刪的書。又如首頁的搜尋框按 Enter 就搜尋，書單頁的卻要按放大鏡：讀者在首頁學會的，到了書單頁不管用。每一個地方單獨看都說得通，放在一起才看得出問題。' },
        { type: 'p', text: '設計練習的第一題「三個地方的『刪除』」，是一個典型的情況：三個「刪除」做同一件事，卻長成三種樣子，其中一個平常還藏著，要先按「編輯」才會出現。檢查會先按「編輯」再比較，因為互動的不一致常常躲在某個狀態裡。' },
        { type: 'callout', tone: 'note', title: '一致的來源：共用元件', text: '真實的專案很少靠人一個一個對齊：三個地方共用同一個按鈕元件，或同一組設計值（design token），改一次就全部跟著變。練習裡願望清單的外框與底線就是兩個 token。產品愈大，不一致愈容易從「這一頁先這樣做」慢慢累積，共用元件是讓內部一致性留得住的做法。' },
      ],
    },
    {
      id: 'ixd02-checkout', title: '結帳流程裡的主次與慣例',
      blocks: [
        { type: 'p', text: '結帳是讀者最需要「不必想」的地方：他要專心確認收件資料與金額，不該分心找按鈕。在這裡，慣例通常是往前走的主要動作（primary action）最醒目，例如實心的深色按鈕，放在一列動作的最後；回頭的動作比較低調。讀者照著這個預期移動視線與手指。' },
        { type: 'p', text: '設計練習的第二題是一個把慣例弄反的結帳步驟：「上一步」做成實心藍底的主要按鈕，「下一步」反而是帶底線的藍字。從個別的元素看，每一個都讀得清楚；但它違反的是讀者帶來的預期，最醒目的那一個是回頭，像連結的那一個才是送出。照慣例按下去的讀者會回到購物車，還以為表單已經送出了。' },
        { type: 'p', text: '還原慣例時要同時顧到兩件事。主次：「下一步」比「上一步」醒目，練習用按鈕底色和卡片底色的對比來近似醒目，這是簡化的量法。種類：「上一步」是連結，帶人回購物車，就該像連結；「下一步」是在原地送出的按鈕，就該像按鈕。只改顏色而不改底線，主次對了，種類卻還是混在一起。' },
      ],
    },
    {
      id: 'ixd02-break', title: '一致是手段，不是目的',
      blocks: [
        { type: 'p', text: '一致的目的是讓讀者把學過的直接用上，不是讓每個按鈕都長得一樣。當兩個動作真的不同，給它們不同的樣子才是說實話。最典型的是無法復原的動作：一般的「刪除」可以在 30 天內救回來，「永久刪除」不行。把兩者做成同一個樣子，讀者會以為永久刪除也能救回來。' },
        { type: 'example', id: 'ixd02-purge' },
        { type: 'p', text: '這一頁的「永久刪除全部」故意和其他「刪除」不同：實心紅底、白字、粗體，按鈕上直接寫「無法復原」，按下之後還會先問一次。打破一致要有理由，而且要讓讀者看得出差別的意義。可以考慮打破的情況包括：動作的結果真的不同（無法復原、會花錢）；舊的慣例會讓讀者受傷，例如沿用某個容易誤按的位置；或平台本身換了做法，跟著新的慣例走才是外部一致。只是「這樣比較好看」或「這一頁先這樣做」，都不是好理由。' },
        { type: 'callout', tone: 'warning', title: '心智模型要問讀者，不是設計者的猜測', text: '設計者太熟悉自己的系統，很難再用第一次來的讀者的眼光看它。讀者心裡的圖要從研究來：訪談讀者、觀察他們實際操作、讀客服紀錄裡讀者怎麼描述問題。慣例也一樣要查證：不同的平台有不同的慣例，例如確認視窗的按鈕順序在不同的作業系統可能相反；慣例也會隨時間改變。寫進設計規範之前，先確認它在你的平台上、在現在，仍然是讀者的預期。' },
      ],
    },
    {
      id: 'ixd02-diagnose', title: '找出落差，決定改系統還是改訊號',
      blocks: [
        { type: 'p', text: '找問題的第一步是分清楚讀者的預期從哪裡來。拿本產品的兩個地方比較，做法不同，是內部不一致；和讀者在其他產品或平台上習慣的做法不同，是外部不一致；讀者對系統怎麼運作的想像和系統的實際行為不同，是心智模型落差。下面是設計小組從客服紀錄、訪談與走查整理出來的問題，個案分析練習的第一題要你依這三種分類。' },
        { type: 'example', id: 'ixd02-findings' },
        { type: 'p', text: '找到落差之後要決定怎麼修。本課的判斷原則如下。它是這一課的工作規則，不是業界一律的標準，真實的團隊還要考慮成本、法規與技術限制：' },
        { type: 'table', head: ['情況', '本課的建議', '例子'], rows: [
          ['系統的行為讓讀者損失資料、金錢或時間，讀者的預期合理，系統也做得到', '改系統：讓行為接近讀者的預期', '連按兩次「送出訂單」就重複扣款：讓按鈕送出後立刻停用，同一筆訂單只建立一次'],
          ['系統的行為有它的理由，對讀者有利，或系統做不到讀者的預期', '改訊號：把系統的狀態說清楚，讓讀者的想法跟上', '「刪除」其實保留 30 天：刪除後說出「30 天內可以復原」，並提供復原'],
        ] },
        { type: 'p', text: '下表把讀者說過的話和系統實際的行為放在一起。個案分析練習的第二題要你把每一種想法配到它對應的系統行為，再依上面的原則決定改系統還是改訊號。' },
        { type: 'example', id: 'ixd02-beliefs' },
        { type: 'callout', tone: 'note', title: '通過檢查，不等於讀者不會誤會', text: '設計練習的檢查量得到的是幾件確定的事：外觀是否相同、是否看得出不同、文字對比是否達到 1.4.3 的 AA。通過只代表這些事在這一頁成立，不能證明讀者的心智模型和系統對上了，也不能證明頁面在各方面都沒有無障礙的問題。讀者會不會誤會，要拿原型給讀者操作、觀察他們在哪裡卡住才知道。' },
      ],
    },
  ],
  examples: [],
  exercises: [],
  quiz: [
    {
      id: 'ixd02-q1', prompt: '「我的書評」按下「刪除」後，系統其實把書評移到「最近刪除」，保留 30 天。訪談發現許多讀者以為刪了就永遠不見。依本課的判斷原則，最恰當的做法是哪一個？',
      options: [
        '把系統改成真的永久刪除，讓系統符合讀者的想法',
        '保留可以復原的行為，刪除後在畫面上說出「已移到最近刪除，30 天內可以復原」，並在原地提供復原',
        '把按鈕的文字改成「永久刪除」，讓讀者更小心',
        '不用處理，讀者用久了自然會發現可以復原',
      ],
      answer: 1,
      explanation: '可以復原對讀者有利，問題只在讀者不知道，所以改訊號：說出系統做了什麼，並提供復原。改成真的永久刪除會拿走讀者的退路；把按鈕寫成「永久刪除」是在說錯的事，反而製造新的落差；等讀者自己發現，則是把落差的代價留給讀者。',
    },
    {
      id: 'ixd02-q2', prompt: '設計小組想知道讀者對「取消訂單」的心智模型。下面哪一個做法最可靠？',
      options: [
        '請最資深的設計師依經驗推想讀者會怎麼想',
        '看系統的資料庫怎麼記錄取消的訂單',
        '參考其他書店網站的說明頁怎麼寫',
        '訪談讀者、觀察他們實際操作，並讀客服紀錄裡讀者怎麼描述取消',
      ],
      answer: 3,
      explanation: '心智模型在讀者心裡，只能從讀者身上了解：訪談、觀察與客服紀錄都是直接的來源。設計師的經驗有幫助，但他太熟悉系統，猜的常是自己的模型；資料庫描述的是系統模型；其他網站的說明頁能提示慣例，卻說不出你的讀者怎麼想。',
    },
    {
      id: 'ixd02-q3', prompt: '島嶼書店結帳第 1 步的「下一步」在右下角、深藍底；第 2 步的「下一步」卻在左上角、是一行灰字。這最直接是哪一種問題？',
      options: ['內部不一致', '外部不一致', '心智模型落差', '沒有問題，因為兩個按鈕的文字相同'],
      answer: 0,
      explanation: '這句描述拿同一個產品的兩個地方比較：同一個動作在第 1 步和第 2 步的位置與樣子不同，是內部不一致。它也許同時違反了結帳的慣例，但描述裡沒有拿別的產品比較；心智模型落差講的是讀者對系統怎麼運作的想像和實際行為不同。文字相同不代表一致，外觀與位置也是讀者辨認動作的依據。',
    },
    {
      id: 'ixd02-q4', prompt: '關於連結與按鈕的慣例，下面哪一個說法最符合本課？',
      options: [
        '只要顏色不同，連結和按鈕可以長得一樣',
        '所有可以按的東西都做成按鈕的樣子，讀者最不會錯過',
        '帶讀者去另一個地方的做成連結的樣子，例如帶底線的文字；在原地做一件事的做成按鈕的樣子',
        '連結一律拿掉底線，畫面比較乾淨',
      ],
      answer: 2,
      explanation: '讀者從許多網站學到：帶底線的文字會帶他去別處，有底色的按鈕會在原地做一件事，樣子和行為對得上，他才能預測結果。只靠顏色區分，分不清顏色的讀者看不出差別；全部做成按鈕，讀者就猜不出哪些會離開這一頁；拿掉文字中連結的底線，連結就只剩顏色和一般文字不同。',
    },
    {
      id: 'ixd02-q5', prompt: '「最近刪除」裡的「永久刪除全部」做成實心紅底白字，和網站其他地方的「刪除」（紅字紅框）不同。依本課，這個不一致怎麼看？',
      options: [
        '違反內部一致性，應該改成和其他「刪除」一樣的紅字紅框',
        '合理：它是結果不同的動作（無法復原），外觀的差別對應到意義的差別',
        '合理，因為實心紅底比較好看',
        '不合理，網站上所有的刪除都應該改成實心紅底',
      ],
      answer: 1,
      explanation: '一致是手段：同一個動作用同一個樣子，不同的動作用不同的樣子。永久刪除無法復原，和可以在 30 天內救回來的刪除是不同的動作，給它不同的外觀是在說實話。改成一樣會讓讀者以為也能救回來；好不好看不是理由；全部改成實心紅底，又讓可以復原的刪除看起來和永久刪除一樣危險。',
    },
    {
      id: 'ixd02-q6', prompt: '讀者以為按「登出」只是離開帳號；系統卻在登出時清空購物車，讀者再登入時要重新挑書。系統要保留購物車並不困難。依本課的判斷原則，最恰當的做法是哪一個？',
      options: [
        '改系統：把購物車存在帳號裡，登出再登入時仍然保留',
        '改訊號：在「登出」旁邊加一行小字，說明登出會清空購物車',
        '不用改，這是讀者自己沒有注意',
        '把「登出」按鈕移到比較難找的地方，減少讀者登出',
      ],
      answer: 0,
      explanation: '清空購物車讓讀者白白損失挑書的時間，讀者的預期合理，系統也做得到，依本課的原則改系統。加一行說明是另一個合理的選擇，例如系統短期內改不了時先這樣做，但它把代價留給沒讀到小字的讀者；怪讀者不會縮小落差；把登出藏起來則製造新的問題。',
    },
    {
      id: 'ixd02-q7', prompt: '設計練習第一題的 B 檢查「三個『刪除』的文字顏色、底色、外框、底線與字級都相同」通過了。這代表什麼？',
      options: [
        '讀者以後在每個地方都一定認得出「刪除」',
        '這個頁面符合 WCAG',
        '三個「刪除」按下去的行為也一定相同',
        '只代表這一課訂的規則（同一個動作外觀相同）在這一頁成立；讀者認不認得、行為一不一致，還要另外觀察與測試',
      ],
      answer: 3,
      explanation: 'B 是這一課訂的規則，檢查量的是外觀的幾個值。它不能證明讀者一定認得出來，那要觀察讀者操作；它和 WCAG 無關，文字對比是另一項 A 檢查，通過也只是必要條件；外觀相同也不代表行為相同，例如一個先跳確認、一個直接刪除，這要看頁面的指令稿。',
    },
    {
      id: 'ixd02-q8', prompt: '島嶼書店要推出手機 App，確認視窗的「取消」與「確定」要怎麼排？依本課的建議，下面哪一個最恰當？',
      options: [
        '照網站版的順序排，讓網站和 App 完全一樣',
        '由設計師決定一個最好看的順序，所有平台共用',
        '查這個平台目前的設計規範，以及系統內建的確認視窗怎麼排，跟著它做；不同平台可能不同，也可能隨時間改變',
        '每次隨機排列，避免讀者養成習慣後按錯',
      ],
      answer: 2,
      explanation: 'App 的讀者每天在同一支手機上看到系統內建的確認視窗，他們的預期來自那裡，跟著平台的慣例才是外部一致；慣例會因平台與時間而不同，所以要查目前的規範。和網站版完全一樣，是用產品內部的一致去違反平台的慣例；好看不是理由；隨機排列讓讀者每次都要重新讀，反而更容易按錯。',
    },
  ],
  webCode: {
    modes: ['beginner'],
    examples: [softDelete, linkButton, purge],
    exercises: [deleteEverywhere, checkoutSteps],
  },
  cases: {
    scenarios: [findings, beliefs],
    exercises: [
      {
        id: 'ixd02-x-kinds', kind: 'classify', scenario: 'ixd02-findings', title: '內部、外部，還是心智模型',
        statement: '依本課的三種分法，把設計小組記下的每一個問題，歸到它最直接的那一種：內部不一致、外部不一致（違反慣例），或心智模型落差。',
        items: Object.keys(KINDS_ANSWER),
        categories: [{ id: 'internal', label: '內部不一致' }, { id: 'external', label: '外部不一致（違反慣例）' }, { id: 'model', label: '心智模型落差' }],
        answer: KINDS_ANSWER,
        hints: [
          '先問讀者的預期是從哪裡來的：這個產品的另一個地方、別的產品或平台，還是讀者對系統怎麼運作的想像。',
          '卡片拿本站的兩個地方互相比較的，是內部；和讀者在別處習慣的做法不同的，是外部。',
          '讀者以為系統做了某件事（或沒做），系統其實做的是另一件事，就是心智模型落差。',
        ],
        explanation: '內部不一致：刪除有時先問、有時不問；Enter 在首頁能搜尋、在書單頁不能；加入購物車在兩頁的結果不同，三句都拿本站的兩個地方比較。外部不一致：標誌不回首頁、確認視窗的按鈕順序和系統內建的相反、帶底線的標題按不了而真正的連結沒有底線，三句違反的都是讀者在別處學到的慣例。心智模型落差：讀者以為還沒存而系統已經存了、讀者以為書被保留而系統只存了清單，兩句都是讀者對系統的想像和實際行為不同。這是本課的分法，有些卡片也說得通別的分類：「本週精選」同時也和本站自己的連結樣式不一致；自動存檔的落差也和其他編輯器的慣例有關。歸類時選卡片最直接描述的那一種，修的時候就知道先從哪裡下手。',
        mistakes: [
          { answer: { ...KINDS_ANSWER, 'f-logo': 'model' }, rule: 'classify.category', why: '以為是讀者對網站的想像錯了；但「按標誌回首頁」是讀者從許多網站學來的慣例，這個網站沒有跟上，是外部不一致。' },
          { answer: { ...KINDS_ANSWER, 'f-confirm': 'model' }, rule: 'classify.category', why: '讀者被購物車一按就刪嚇到，看起來像預期和行為不同；但這張卡片拿購物車和願望清單兩個地方比較，同一個動作兩種行為，是內部不一致。' },
          { answer: { ...KINDS_ANSWER, 'f-autosave': 'external' }, rule: 'classify.category', why: '以為問題是和其他編輯器的做法不同；但卡片描述的是讀者以為還沒存、系統其實已經存了，這是心智模型落差，修法是把「已儲存」說出來。' },
        ],
      },
      {
        id: 'ixd02-x-gaps', kind: 'matrix', scenario: 'ixd02-beliefs', title: '配對想法與行為，決定改什麼',
        statement: '依本課的判斷原則，把讀者的每一種想法（列）配到它對應的系統行為（欄），在那一格填上修正的方向：改系統，或改訊號。每一列與每一欄都只填一格。',
        rows: BELIEF_ROWS.map(id => ({ id, label: `想法 ${id}` })),
        columns: BEHAVIOUR_COLUMNS.map(id => ({ id, label: `行為 ${id}` })),
        values: [{ id: 'sys', label: '改系統' }, { id: 'sig', label: '改訊號' }],
        rules: [
          { rule: 'count', label: '每一種想法恰好配一項系統行為', per: 'row', value: ['sys', 'sig'], min: 1, max: 1 },
          { rule: 'count', label: '每一項系統行為恰好配一種想法', per: 'column', value: ['sys', 'sig'], min: 1, max: 1 },
          { rule: 'cell', label: '想法 A 的配對與修正方向符合本課的判斷原則', row: 'A', column: '1', value: 'sig', must: true },
          { rule: 'cell', label: '想法 B 的配對與修正方向符合本課的判斷原則', row: 'B', column: '4', value: 'sig', must: true },
          { rule: 'cell', label: '想法 C 的配對與修正方向符合本課的判斷原則', row: 'C', column: '5', value: 'sys', must: true },
          { rule: 'cell', label: '想法 D 的配對與修正方向符合本課的判斷原則', row: 'D', column: '3', value: 'sys', must: true },
          { rule: 'count', label: '想法 E 配到它對應的系統行為（這一項改系統或改訊號都接受）', per: 'row', value: ['sys', 'sig'], min: 1, lines: ['E'], of: ['2'] },
        ],
        reference: GAPS_REFERENCE,
        hints: [
          '先只做配對：每一句讀者說的話，是在描述右表的哪一項行為？',
          '再看這個落差讓讀者付出什麼：會損失資料、金錢或時間，而系統做得到，就改系統；系統的做法有理由或做不到，就改訊號。',
          '退款要經過發卡銀行，書店的系統沒辦法讓它立刻到帳；連按兩次就扣兩次款，則是系統可以防止的。',
        ],
        explanation: '配對是 A–1、B–4、C–5、D–3、E–2。依本課的判斷原則：A 的訂單保留 30 分鐘，讓讀者回來還能付款，對讀者有利，改訊號，例如付款頁寫出「訂單已成立，請在 30 分鐘內付款，逾時自動取消」；B 的退款時間由發卡銀行決定，書店做不到立刻退，改訊號，在取消時說出要 7 到 14 個工作天；C 清空已填的資料讓讀者白做工，而保留資料、讓上一頁回到上一步是系統做得到的，改系統；D 重複扣款是金錢損失，送出後停用按鈕、同一筆訂單只建立一次，改系統。E 兩種都合理：改系統是打完代碼就自動套用，改訊號是欄位旁說出「尚未套用」並讓「套用」更醒目，參考答案選改系統，因為漏按套用的讀者會多付錢。其他團隊也可能做不同的決定，例如 A 同時縮短保留時間，或 C 先加上離開前的提醒作為過渡；重要的是說得出落差讓讀者付出什麼，以及這個決定的理由。',
        mistakes: [
          { answer: { ...GAPS_REFERENCE, 'C|5': 'sig' }, rule: 'matrix.cell', why: '以為在上一頁旁邊加一句「會清空資料」的提醒就夠了；但清空讓讀者白白重填，保留資料又是系統做得到的，依本課的原則要改系統。' },
          { answer: { ...GAPS_REFERENCE, 'B|4': 'sys' }, rule: 'matrix.cell', why: '以為退款應該改成立刻到帳；但退款要經過發卡銀行，書店的系統做不到。能做的是在取消時說清楚要等多久，這是改訊號。' },
          { answer: { 'A|1': 'sig', 'B|4': 'sig', 'C|5': 'sys', 'D|3': 'sys' }, rule: 'matrix.count', why: '覺得 E 改系統或改訊號都可以，就留白；兩種都可以不代表不用決定，選一個並說得出理由。' },
        ],
      },
    ],
  },
};
