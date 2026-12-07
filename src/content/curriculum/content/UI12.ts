import type { LessonContent } from '../schema';
import { designExample, designExercise } from '@/lib/webcode/controls';
import type { WebControl } from '@/lib/webcode/lesson';

/*
 * UI12 component states: hover, pressed, keyboard focus, disabled, read-only and error (UI-1). An intermediate lesson of
 * the ui-design island taught with the design control panel (W18, modes intermediate and advanced: the generated CSS
 * carries a comment naming each control; in advanced mode the learner may also edit it by hand) and forced element
 * states (W17: a check forces :hover, :active or :focus-visible on an element, then measures the element itself; the
 * preview's state switcher lists the elements to force). The running example is 島嶼書店 (the fictional bookshop): a
 * book card's buttons, a checkout page with a light content area and a dark footer, and checkout and sign-up forms.
 * Categories: text contrast is WCAG 1.4.3 (A); the focus outline's 2px and 3:1 are this lesson's rule (B, informed by
 * 2.4.13 AAA and 1.4.11 AA, not a claim that a page meets 2.4.13); the four field states being distinct, and the error
 * field differing by more than colour, are the lesson's rule (B: the pages' error messages already meet 1.4.1); hover and
 * pressed being distinguishable, and disabled text being lighter, are guidance (C). Disabled, read-only and error are
 * HTML attributes fixed in the pages (controls set CSS only); examples observe them with attr, name, text, tab, focus and
 * submitted. Border widths are not a control property, so the error border's width is a token (--bad-width).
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
const FIELDS = `    h1 { margin: 0 0 16px; font-size: 20px; }
    .label { display: block; margin: 0 0 4px; font-size: 14px; }
    .field { display: block; box-sizing: border-box; width: 280px; max-width: 100%; margin: 0 0 16px; padding: 8px; border: 1px solid #6b7280; border-radius: 6px; background-color: #ffffff; color: #1d2b42; font-size: 16px; line-height: 24px; }
    .field:focus-visible { outline: 3px solid #174a96; outline-offset: 2px; }
    .hint, .msg { margin: -12px 0 16px; font-size: 14px; }
    .hint { color: #4a5568; }
    .msg { display: flex; align-items: center; gap: 4px; color: #b3261e; }
    .msg svg { flex: none; }
    .send { padding: 8px 16px; border: 0; border-radius: 6px; background-color: #1e5bb8; color: #ffffff; font-size: 16px; line-height: 24px; }`;
/** The error icon: drawn in currentColor, so it follows the message's colour; hidden from assistive technology (the text says it). */
const ICON = '<svg width="16" height="16" viewBox="0 0 16 16" aria-hidden="true" focusable="false"><circle cx="8" cy="8" r="8" fill="currentColor"/><rect x="7" y="3" width="2" height="7" fill="#ffffff"/><rect x="7" y="11.5" width="2" height="2" fill="#ffffff"/></svg>';
const EMAIL_MSG = '電子郵件少了 @ 後面的部分，請寫成像 island@example.com 這樣的格式。';

const color = (id: string, label: string, selector: string, property: string): WebControl => ({ id, label, target: { selector, property }, input: 'color' });

// ---- examples -----------------------------------------------------------------------------------------------------
const buttonPage = page('書卡的按鈕', `    body { margin: 0; padding: 16px; font-family: sans-serif; color: #1d2b42; background: #f4f6f9; }
    .cards { display: flex; flex-wrap: wrap; gap: 16px; }
    .card { width: 220px; padding: 16px; border: 1px solid #d5dbe3; border-radius: 8px; background: #ffffff; }
    .title { margin: 0 0 4px; font-size: 18px; }
    .price { margin: 0 0 12px; font-size: 16px; }
    .buy { padding: 8px 16px; border: 0; border-radius: 6px; background-color: #1e5bb8; color: #ffffff; font-size: 16px; line-height: 24px; cursor: pointer; }
    .buy:focus-visible { outline: 3px solid #174a96; outline-offset: 2px; }
    .buy:disabled { background-color: #e1e5ea; color: #6b7280; cursor: not-allowed; }
    .note { margin: 8px 0 0; font-size: 14px; color: #4a5568; }`, `  <div class="cards">
    <article class="card">
      <h2 class="title">海風與燈塔</h2>
      <p class="price">NT$ 360</p>
      <button class="buy" id="buy" type="button">加入購物車</button>
    </article>
    <article class="card">
      <h2 class="title">潮間帶觀察手記</h2>
      <p class="price">NT$ 380</p>
      <button class="buy" id="sold" type="button" disabled aria-describedby="sold-note">已售完</button>
      <p class="note" id="sold-note">預計下週到貨。</p>
    </article>
  </div>`);
const buttonStates = designExample({
  id: 'ui12-button-states', title: '一個按鈕的五種狀態',
  description: '島嶼書店的兩張書卡：《海風與燈塔》可以加入購物車，《潮間帶觀察手記》已售完。在預覽上方的狀態切換器，替「加入購物車」依序選「滑過」「按下」「鍵盤焦點」，看看每一種狀態的樣子；再替「已售完」選「滑過」，它不會有任何變化。打開 CSS：兩個控制項各寫了一條規則，上方的註解說明它控制哪一個狀態。',
  files: { html: buttonPage },
  design: {
    mode: 'intermediate',
    controls: [
      color('buy-hover', '滑過時的底色', '.buy:enabled:hover', 'background-color'),
      color('buy-press', '按下時的底色', '.buy:enabled:active', 'background-color'),
    ],
    initial: { 'buy-hover': '#174a96', 'buy-press': '#0f3570' },
  },
  observe: [
    { do: 'state', selector: '#buy', state: 'hover' },
    { check: 'style', selector: '#buy', property: 'background-color', value: '#174a96', label: '滑過時，「加入購物車」的底色變深為 #174a96' },
    { check: 'contrast', category: 'A', selector: '#buy', label: '滑過時，按鈕的白字仍達到 WCAG AA（8.54:1）' },
    { do: 'state', selector: '#buy', state: 'hover', on: false },
    { do: 'state', selector: '#buy', state: 'active' },
    { check: 'style', selector: '#buy', property: 'background-color', value: '#0f3570', label: '按下時，底色再深一級（#0f3570）' },
    { do: 'state', selector: '#buy', state: 'active', on: false },
    { do: 'state', selector: '#buy', state: 'focus-visible' },
    { check: 'style', selector: '#buy', property: 'outline-style', value: 'solid', label: '有鍵盤焦點時，按鈕外圍有一圈實線外框' },
    { check: 'attr', selector: '#sold', name: 'disabled', label: '「已售完」的按鈕有 disabled 屬性' },
  ],
  states: [{ selector: '#buy', label: '加入購物車' }, { selector: '#sold', label: '已售完' }],
});

const focusPage = page('前往付款', `    body { margin: 0; padding: 24px; font-family: sans-serif; color: #1d2b42; background: #ffffff; }
    .pair { display: flex; flex-wrap: wrap; gap: 32px; }
    .side { width: 200px; }
    .cap { margin: 0 0 12px; font-size: 14px; color: #4a5568; }
    .pay { padding: 8px 16px; border: 0; border-radius: 6px; background-color: #1e5bb8; color: #ffffff; font-size: 16px; line-height: 24px; }
    .bare:focus { outline: none; }
    .ring:focus-visible { outline: 3px solid #174a96; outline-offset: 2px; }`, `  <div class="pair">
    <div class="side">
      <p class="cap">左邊：拿掉外框，沒有替代</p>
      <button class="pay bare" id="bare" type="button">前往付款</button>
    </div>
    <div class="side">
      <p class="cap">右邊：換成設計過的外框</p>
      <button class="pay ring" id="ring" type="button">前往付款</button>
    </div>
  </div>`);
const focusCompare = designExample({
  id: 'ui12-focus-compare', title: '拿掉外框，還是換一個外框',
  description: '兩個「前往付款」按鈕。左邊的頁面樣式寫了 `.bare:focus { outline: none; }`，右邊把外框寫在 `.ring:focus-visible`。在預覽上方的狀態切換器替兩個按鈕都選「鍵盤焦點」：左邊看不出焦點在哪裡，右邊有一圈離按鈕 2px 的深藍外框。這是進階模式的例子：可以移動右邊外框的兩個控制項，也可以直接改 CSS。',
  files: { html: focusPage },
  design: {
    mode: 'advanced',
    controls: [
      { id: 'ring-width', label: '右邊：焦點外框的粗細', target: { selector: '.ring:focus-visible', property: 'outline-width' }, input: 'scale', unit: 'px', values: [1, 2, 3, 4] },
      color('ring-color', '右邊：焦點外框的顏色', '.ring:focus-visible', 'outline-color'),
    ],
    initial: { 'ring-width': 3, 'ring-color': '#174a96' },
  },
  observe: [
    { do: 'state', selector: '#bare', state: 'focus-visible' },
    { check: 'style', selector: '#bare', property: 'outline-style', value: 'none', label: '左邊：有鍵盤焦點時，外框是 none，焦點看不見' },
    { do: 'state', selector: '#ring', state: 'focus-visible' },
    { check: 'scale', category: 'B', selector: '#ring', properties: ['outline-width'], min: 2, label: '右邊：鍵盤焦點的外框至少 2px（本課規範）' },
    { check: 'contrast', category: 'B', selector: '#ring', part: 'outline', min: 3, label: '右邊：焦點外框和白色背景至少 3:1（本課規範）' },
  ],
  states: [{ selector: '#bare', label: '左邊的按鈕' }, { selector: '#ring', label: '右邊的按鈕' }],
});

const shipPage = page('配送資料', `${BASE}
${FIELDS}
    .field:disabled { border-style: dashed; border-color: #a0a8b4; color: #6b7280; }`, `  <form id="ship" method="post">
    <h1>配送資料</h1>
    <label class="label" for="receiver">收件人</label>
    <input class="field" id="receiver" name="receiver" value="林小島">
    <label class="label" for="member">會員編號</label>
    <input class="field" id="member" name="member" value="IS-20481" readonly>
    <label class="label" for="coupon">優惠碼</label>
    <input class="field" id="coupon" name="coupon" value="ISLAND10" disabled aria-describedby="coupon-hint">
    <p class="hint" id="coupon-hint">這筆訂單已套用會員折扣，不能再使用優惠碼。</p>
    <label class="label" for="phone">手機</label>
    <input class="field" id="phone" name="phone" type="tel" value="0912-345-678">
    <button class="send" type="submit">確認訂單</button>
  </form>`);
const fieldBehaviour = designExample({
  id: 'ui12-field-behaviour', title: '停用與唯讀：看起來都「不能改」，行為不同',
  description: '「配送資料」表單有四個欄位：收件人、會員編號（唯讀）、優惠碼（停用）、手機。在預覽裡按 Tab 走一遍：會員編號可以被選到，裡面的文字也能選取、複製；優惠碼被跳過。按「確認訂單」送出時，唯讀的會員編號跟著送出，停用的優惠碼不會。兩個控制項可以改唯讀與停用欄位的底色。',
  files: { html: shipPage },
  design: {
    mode: 'intermediate',
    controls: [
      color('ro-bg', '唯讀欄位的底色', '.field[readonly]', 'background-color'),
      color('off-bg', '停用欄位的底色', '.field:disabled', 'background-color'),
    ],
    initial: { 'ro-bg': '#f1f3f5', 'off-bg': '#f1f3f5' },
  },
  observe: [
    { check: 'attr', selector: '#member', name: 'readonly', label: '會員編號有 readonly 屬性' },
    { check: 'attr', selector: '#coupon', name: 'disabled', label: '優惠碼有 disabled 屬性' },
    { do: 'tab' },
    { do: 'tab' },
    { check: 'focus', selector: '#member', label: '按兩次 Tab，焦點在唯讀的會員編號上' },
    { do: 'tab' },
    { check: 'focus', selector: '#phone', label: '再按一次 Tab，跳過停用的優惠碼，到了手機欄位' },
    { do: 'submit', selector: '#ship' },
    { check: 'submitted', data: { receiver: '林小島', member: 'IS-20481', phone: '0912-345-678' }, label: '送出的資料有會員編號，沒有優惠碼' },
  ],
});

const signupPage = page('新書通知', `${BASE}
${FIELDS}
    .field[aria-invalid="true"] { padding: 7px; border-width: 2px; border-color: #b3261e; }`, `  <form id="signup" novalidate>
    <h1>新書通知</h1>
    <label class="label" for="email">電子郵件</label>
    <input class="field" id="email" name="email" type="email" value="island@" aria-invalid="true" aria-describedby="email-msg">
    <p class="msg">${ICON}<span id="email-msg">${EMAIL_MSG}</span></p>
    <button class="send" type="submit">訂閱</button>
  </form>`);
const errorMessage = designExample({
  id: 'ui12-error-message', title: '錯誤訊息和欄位連在一起',
  description: '「新書通知」的電子郵件填成了 island@。欄位用 `aria-invalid="true"` 標成錯誤，用 `aria-describedby` 指向下方訊息的 id；邊框從 1px 加粗成 2px（內距少 1px，欄位的大小不變），訊息前面有一個圖示。兩個控制項可以改訊息的顏色與字級，看看哪些組合還讀得清楚。',
  files: { html: signupPage },
  design: {
    mode: 'intermediate',
    controls: [
      color('msg-color', '錯誤訊息的文字顏色', '.msg', 'color'),
      { id: 'msg-size', label: '錯誤訊息的字級', target: { selector: '.msg', property: 'font-size' }, input: 'length', unit: 'px', min: 12, max: 18, step: 1 },
    ],
    initial: { 'msg-color': '#b3261e', 'msg-size': 14 },
  },
  observe: [
    { check: 'attr', selector: '#email', name: 'aria-invalid', value: 'true', label: '欄位標成錯誤：aria-invalid="true"' },
    { check: 'attr', selector: '#email', name: 'aria-describedby', value: 'email-msg', label: '欄位以 aria-describedby 指向錯誤訊息的 id' },
    { check: 'text', selector: '#email-msg', text: 'island@example.com', match: 'includes', label: '訊息說出怎麼改，並附上一個正確的例子' },
    { check: 'name', selector: '#email', text: '電子郵件', label: '欄位的名稱來自標籤「電子郵件」；錯誤訊息是另外讀出的描述' },
    { check: 'contrast', category: 'A', selector: '#email-msg', label: '紅色的錯誤訊息在白底上達到 WCAG AA（6.53:1）' },
  ],
});

// ---- exercises ----------------------------------------------------------------------------------------------------
const PRESS_SHEET = page('按鈕的狀態規格', `${BASE}
    h1 { margin: 0 0 16px; font-size: 20px; }
    .sheet { display: grid; grid-template-columns: max-content max-content max-content; gap: 12px 16px; align-items: center; justify-items: start; }
    .head, .state { margin: 0; font-size: 14px; color: #4a5568; }
    .buy, .save { padding: 8px 16px; border: 2px solid transparent; border-radius: 6px; font-size: 16px; line-height: 24px; }
    .buy { background-color: #1e5bb8; color: #ffffff; }
    .save { border-color: #1e5bb8; background-color: #ffffff; color: #1e5bb8; }`, `  <h1>按鈕的狀態規格</h1>
  <div class="sheet">
    <p class="head">狀態</p>
    <p class="head">主要按鈕</p>
    <p class="head">次要按鈕</p>
    <p class="state">預設</p>
    <button class="buy" id="buy-rest" type="button">加入購物車</button>
    <button class="save" id="save-rest" type="button">加入收藏</button>
    <p class="state">滑過</p>
    <button class="buy" id="buy-hover" type="button">加入購物車</button>
    <button class="save" id="save-hover" type="button">加入收藏</button>
    <p class="state">按下</p>
    <button class="buy" id="buy-press" type="button">加入購物車</button>
    <button class="save" id="save-press" type="button">加入收藏</button>
  </div>`);
const BUY_DISTINCT = '加入購物車：預設、滑過、按下看得出差別';
const SAVE_DISTINCT = '加入收藏：預設、滑過、按下看得出差別';
const PRESS_CONTRAST = '每一種狀態的按鈕文字都達到 WCAG AA';
const exPress = designExercise({
  id: 'ui12-x-press', title: '加入購物車與加入收藏：滑過與按下',
  statement: '這是島嶼書店兩種按鈕的狀態規格：三列依序是預設、滑過、按下，左欄是主要按鈕「加入購物車」，右欄是次要按鈕「加入收藏」。現在滑過與按下的底色都和預設一樣，按鈕沒有任何回應。用四個控制項設定兩種按鈕滑過與按下的底色：每種按鈕的三種狀態看得出差別，而且每一種狀態的文字都達到 WCAG AA。每動一個控制項，CSS 會出現一條帶註解的規則，例如 `.buy:hover` 裡的 `/* 加入購物車：滑過的底色 */`；先讀 CSS，確認每個控制項改的是哪一個選擇器與哪一個狀態，再調整。想在預覽裡看到每一格的狀態，就在預覽上方的狀態切換器，替「滑過列的加入購物車」選「滑過」、「按下列的加入購物車」選「按下」，收藏的兩格也一樣。',
  hints: [
    '沿著同一個色相加深：主要按鈕滑過比預設深一級，按下再深一級。',
    '次要按鈕是白底藍字：滑過與按下可以帶一點淡淡的藍，但底色不能深到讓藍字讀不清楚。',
    '對比的訊息會說出第幾個按鈕不夠：每一種狀態都是一組新的文字與底色配對，要分別計算。',
  ],
  explanation: '參考解答：加入購物車滑過 #174a96、按下 #0f3570，白字分別是 8.54:1 與 11.90:1（預設是 6.47:1）；加入收藏滑過 #e8f0fb、按下 #d2e1f7，藍字分別是 5.63:1 與 4.88:1。兩種按鈕各自沿著一個方向變化：主要按鈕越按越深，次要按鈕從白色慢慢帶出藍色，使用者在兩種按鈕上感受到的是同一套回饋。按下的狀態不能省略：觸控沒有滑過，手指按下時唯一的回饋就是按下的樣子。「三種狀態看得出差別」是設計指引（C）：檢查只確認三格不一樣，差多少才夠，仍要用真的滑鼠和手指試；文字的對比是 WCAG 1.4.3 的標準（A）。',
  fixed: { html: PRESS_SHEET },
  design: {
    mode: 'intermediate',
    controls: [
      color('buy-hover', '加入購物車：滑過的底色', '.buy:hover', 'background-color'),
      color('buy-press', '加入購物車：按下的底色', '.buy:active', 'background-color'),
      color('save-hover', '加入收藏：滑過的底色', '.save:hover', 'background-color'),
      color('save-press', '加入收藏：按下的底色', '.save:active', 'background-color'),
    ],
    initial: { 'buy-hover': '#1e5bb8', 'buy-press': '#1e5bb8', 'save-hover': '#ffffff', 'save-press': '#ffffff' },
  },
  solution: { 'buy-hover': '#174a96', 'buy-press': '#0f3570', 'save-hover': '#e8f0fb', 'save-press': '#d2e1f7' },
  steps: [
    { do: 'state', selector: '#buy-hover', state: 'hover' },
    { do: 'state', selector: '#buy-press', state: 'active' },
    { do: 'state', selector: '#save-hover', state: 'hover' },
    { do: 'state', selector: '#save-press', state: 'active' },
    { check: 'distinct', category: 'C', selectors: ['#buy-rest', '#buy-hover', '#buy-press'], label: BUY_DISTINCT },
    { check: 'distinct', category: 'C', selectors: ['#save-rest', '#save-hover', '#save-press'], label: SAVE_DISTINCT },
    { check: 'contrast', category: 'A', selector: '.buy, .save', every: true, label: PRESS_CONTRAST },
  ],
  mistakes: [
    { state: { 'buy-hover': '#174a96', 'save-hover': '#e8f0fb', 'save-press': '#d2e1f7' }, why: '只做了滑過：加入購物車按下時和預設一樣，手指按下去看不到任何回應。', fails: BUY_DISTINCT },
    { state: { 'buy-hover': '#4f8ff7', 'buy-press': '#0f3570', 'save-hover': '#e8f0fb', 'save-press': '#d2e1f7' }, why: '滑過時改成較亮的 #4f8ff7，白字只剩 3.17:1，低於一般文字的 4.5:1。', fails: PRESS_CONTRAST },
    { state: { 'buy-hover': '#174a96', 'buy-press': '#0f3570', 'save-hover': '#e8f0fb', 'save-press': '#1e5bb8' }, why: '加入收藏按下時換成主色 #1e5bb8，文字卻還是 #1e5bb8：1.00:1，按下的瞬間字就消失了。', fails: PRESS_CONTRAST },
    { state: { 'buy-hover': '#174a96', 'buy-press': '#0f3570', 'save-press': '#d2e1f7' }, why: '加入收藏沒有設定滑過：滑鼠移上去和預設一模一樣，沒有回應。', fails: SAVE_DISTINCT },
  ],
  states: [
    { selector: '#buy-hover', label: '滑過列的加入購物車' }, { selector: '#buy-press', label: '按下列的加入購物車' },
    { selector: '#save-hover', label: '滑過列的加入收藏' }, { selector: '#save-press', label: '按下列的加入收藏' },
  ],
});

const CHECKOUT = page('結帳', `    body { margin: 0; font-family: sans-serif; color: #1d2b42; background: #ffffff; }
    .checkout { padding: 24px 16px; }
    h1 { margin: 0 0 16px; font-size: 24px; }
    .label { display: block; margin: 0 0 8px; font-size: 16px; }
    .field { display: block; box-sizing: border-box; width: 240px; max-width: 100%; margin: 0 0 24px; padding: 8px; border: 1px solid #6b7280; border-radius: 6px; background-color: #ffffff; color: #1d2b42; font-size: 16px; line-height: 24px; }
    .btn { padding: 8px 16px; border: 1px solid #1e5bb8; border-radius: 6px; background-color: #1e5bb8; color: #ffffff; font-size: 16px; line-height: 24px; }
    .footer { padding: 24px 16px; background-color: #1d2b42; color: #ffffff; }
    .footer p { margin: 0 0 16px; font-size: 16px; }
    .btn-light { border-color: #ffffff; background-color: #ffffff; color: #1d2b42; }
    .btn:focus-visible, .field:focus-visible { outline: var(--focus-width) solid var(--focus-color); outline-offset: 2px; }`, `  <main class="checkout">
    <h1>結帳</h1>
    <label class="label" for="coupon">優惠碼</label>
    <input class="field" id="coupon" name="coupon">
    <button class="btn" id="pay" type="button">前往付款</button>
  </main>
  <footer class="footer">
    <p>每月一封信，介紹島嶼書店的新書與講座。</p>
    <button class="btn btn-light" id="subscribe" type="button">訂閱電子報</button>
  </footer>`);
const FOCUS_WIDTH = '三個元件的鍵盤焦點外框都至少 2px（本課規範）';
const FOCUS_LIGHT = '白色內容區：焦點外框和背景至少 3:1（本課規範）';
const FOCUS_DARK = '深藍頁尾：焦點外框和背景至少 3:1（本課規範）';
const exFocus = designExercise({
  id: 'ui12-x-focus', title: '結帳頁的焦點外框：白色與深藍兩種背景',
  statement: '島嶼書店的結帳頁有兩種背景：白色的內容區（優惠碼欄位、「前往付款」）與深藍色的頁尾（#1d2b42，「訂閱電子報」）。頁面的 `.btn:focus-visible, .field:focus-visible` 規則用兩個 token 畫出焦點外框：粗細 `--focus-width`、顏色 `--focus-color`。讓三個元件的焦點外框都至少 2px，而且在白色與深藍色背景上都和背景至少 3:1。兩種做法都接受：移動控制項，或直接修改 CSS（例如自己寫 `:focus-visible` 規則，或替 `.footer` 另外設定 `--focus-color`）；手動改過 CSS 之後，控制項會鎖定。在預覽上方的狀態切換器替三個元件選「鍵盤焦點」，可以一邊調整一邊看。',
  hints: [
    '同一個顏色要在白色和深藍色上都夠清楚：太深在頁尾看不見，太淺在白色上看不見，試試中間明度的藍。',
    '也可以依背景分開：在 CSS 裡替 `.footer` 設定自己的 `--focus-color`，頁尾裡的元件就會用它。',
    '粗細至少 2px；3px 在小按鈕上也很明顯。',
  ],
  explanation: '參考解答：`--focus-width` 3px、`--focus-color` #3b82f6。中間明度的藍在白色上是 3.67:1、在深藍頁尾上是 3.86:1，一個顏色兩邊都通過。深藍 #174a96 在白色上有 8.54:1，到了頁尾只剩 1.66:1；淺藍 #9ec5ff 正好相反，白色上 1.76:1、頁尾 8.04:1。另一種同樣通過的做法是依背景分開：`:root` 用 #174a96，`.footer` 裡把 `--focus-color` 改成 #9ec5ff，兩邊的對比都更高，代價是多一個要維護的值。外框和元件之間留 2px 的 `outline-offset`，外框才不會和按鈕的底色或欄位的邊框混在一起。「至少 2px、和相鄰背景至少 3:1」是本課的規範（B），參考了 WCAG 2.4.13（AAA）與 1.4.11（AA），通過它不代表頁面符合 2.4.13。',
  fixed: { html: CHECKOUT },
  design: {
    mode: 'advanced',
    controls: [
      { id: 'focus-width', label: '焦點外框的粗細（--focus-width）', target: { variable: '--focus-width' }, input: 'scale', unit: 'px', values: [1, 2, 3, 4] },
      { id: 'focus-color', label: '焦點外框的顏色（--focus-color）', target: { variable: '--focus-color' }, input: 'color' },
    ],
    initial: { 'focus-width': 1, 'focus-color': '#9ec5ff' },
  },
  solution: { 'focus-width': 3, 'focus-color': '#3b82f6' },
  steps: [
    { do: 'state', selector: '#coupon', state: 'focus-visible' },
    { do: 'state', selector: '#pay', state: 'focus-visible' },
    { do: 'state', selector: '#subscribe', state: 'focus-visible' },
    { check: 'scale', category: 'B', selector: '#coupon, #pay, #subscribe', properties: ['outline-width'], min: 2, label: FOCUS_WIDTH },
    { check: 'contrast', category: 'B', selector: '#coupon, #pay', part: 'outline', min: 3, every: true, label: FOCUS_LIGHT },
    { check: 'contrast', category: 'B', selector: '#subscribe', part: 'outline', min: 3, label: FOCUS_DARK },
  ],
  mistakes: [
    { state: { 'focus-color': '#3b82f6' }, why: '顏色選對了，但粗細還是 1px：外框細得像一條線，很容易漏看。', fails: FOCUS_WIDTH },
    { state: { 'focus-width': 3, 'focus-color': '#174a96' }, why: '深藍 #174a96 在白色上有 8.54:1，到了深藍頁尾只剩 1.66:1，「訂閱電子報」的外框幾乎看不見。', fails: FOCUS_DARK },
    { state: { 'focus-width': 3 }, why: '加粗了，但淺藍 #9ec5ff 在白色上只有 1.76:1：內容區的外框看不清楚。', fails: FOCUS_LIGHT },
  ],
  states: [
    { selector: '#coupon', label: '優惠碼欄位' }, { selector: '#pay', label: '前往付款' }, { selector: '#subscribe', label: '訂閱電子報' },
  ],
});

const FOUR_FIELDS = page('結帳資料', `${BASE}
${FIELDS}
    .field:disabled { border-style: dashed; border-color: #a0a8b4; background-color: #f1f3f5; }
    .field[aria-invalid="true"] { border-color: #b3261e; border-width: var(--bad-width); padding: calc(9px - var(--bad-width)); }`, `  <form id="order" novalidate>
    <h1>結帳資料</h1>
    <label class="label" for="name">收件人</label>
    <input class="field" id="name" name="receiver" value="林小島">
    <label class="label" for="member">會員編號</label>
    <input class="field" id="member" name="member" value="IS-20481" readonly>
    <label class="label" for="coupon">優惠碼</label>
    <input class="field" id="coupon" name="coupon" value="ISLAND10" disabled aria-describedby="coupon-hint">
    <p class="hint" id="coupon-hint">這筆訂單已套用會員折扣，不能再使用優惠碼。</p>
    <label class="label" for="email">電子郵件</label>
    <input class="field" id="email" name="email" type="email" value="island@" aria-invalid="true" aria-describedby="email-msg">
    <p class="msg">${ICON}<span id="email-msg">${EMAIL_MSG}</span></p>
  </form>`);
const FIELDS_DISTINCT = '一般、唯讀、停用、錯誤四種欄位彼此看得出差別（本課規範）';
const ERROR_NON_COLOR = '錯誤欄位和一般欄位的差別不只是顏色（本課規範）';
const READONLY_CONTRAST = '唯讀欄位的文字達到 WCAG AA';
const DISABLED_LIGHTER = '停用欄位的文字比一般欄位淡';
const exFields = designExercise({
  id: 'ui12-x-fields', title: '四種欄位：一般、唯讀、停用、錯誤',
  statement: '島嶼書店結帳資料的四個欄位：收件人是一般欄位，會員編號是唯讀（readonly），優惠碼是停用（disabled），電子郵件填錯了（aria-invalid="true"，下方有圖示與訊息）。現在唯讀欄位和一般欄位一模一樣，停用欄位的文字和一般欄位一樣深，錯誤欄位和一般欄位只差在邊框的顏色。用控制項調整：四種欄位彼此看得出差別，錯誤欄位不只靠顏色，唯讀欄位的文字仍達到 WCAG AA。產生的 CSS 每一行上方都有註解：讀讀看 `.field[readonly]` 與 `.field:disabled` 各控制哪一個欄位，`:root` 裡的 `--bad-width` 又是什麼（頁面用它設定錯誤欄位的邊框粗細，並把內距減去同樣的量，欄位的大小不變）。',
  hints: [
    '唯讀和一般欄位的差別可以用淺灰的底色；文字保持深色，因為唯讀的值還是要讓人讀、讓人複製。',
    '停用欄位的文字可以淡一些，表示現在不能用；錯誤欄位除了紅色，再把 `--bad-width` 加粗。',
    '檢查的訊息會說出哪兩個欄位看起來一樣：先讓每一對都有差別，再看錯誤欄位的差別是不是只有顏色。',
  ],
  explanation: '參考解答：唯讀欄位的底色 #f1f3f5，文字保持 #1d2b42（12.78:1）；停用欄位的文字 #6b7280（在 #f1f3f5 上 4.34:1）；錯誤欄位的邊框 2px。四種欄位各有自己的樣子：一般是白底、1px 實線；唯讀是淺灰底、實線、深色文字；停用是淺灰底、虛線、灰字；錯誤是 2px 的紅色邊框，下方還有圖示與文字。唯讀和停用都用淺灰底，靠邊框的實線與虛線、文字的深淺分開。停用的灰字不到 4.5:1，但 WCAG 1.4.3 與 1.4.11 對停用的元件有例外，這不是違規；仍選讀得出來的灰，是設計上的取捨（C）。錯誤欄位加粗邊框之後，分不出紅色的人也看得出它和其他欄位不同。四種欄位要不同、錯誤欄位本身不只靠顏色，都是本課的規範（B）：頁面上的錯誤訊息已經用文字說明錯誤。',
  fixed: { html: FOUR_FIELDS },
  design: {
    mode: 'intermediate',
    controls: [
      color('ro-bg', '唯讀欄位的底色', '.field[readonly]', 'background-color'),
      color('ro-text', '唯讀欄位的文字顏色', '.field[readonly]', 'color'),
      color('off-text', '停用欄位的文字顏色', '.field:disabled', 'color'),
      { id: 'bad-width', label: '錯誤欄位的邊框粗細（--bad-width）', target: { variable: '--bad-width' }, input: 'scale', unit: 'px', values: [1, 2, 3] },
    ],
    initial: { 'ro-bg': '#ffffff', 'ro-text': '#1d2b42', 'off-text': '#1d2b42', 'bad-width': 1 },
  },
  solution: { 'ro-bg': '#f1f3f5', 'off-text': '#6b7280', 'bad-width': 2 },
  steps: [
    { check: 'distinct', category: 'B', selectors: ['#name', '#member', '#coupon', '#email'], label: FIELDS_DISTINCT },
    { check: 'distinct', category: 'B', selectors: ['#name', '#email'], nonColor: true, label: ERROR_NON_COLOR },
    { check: 'contrast', category: 'A', selector: '#member', label: READONLY_CONTRAST },
    { check: 'rank', category: 'C', selectors: ['#coupon', '#name'], by: 'luminance', part: 'text', label: DISABLED_LIGHTER },
  ],
  mistakes: [
    { state: { 'ro-bg': '#f1f3f5', 'off-text': '#6b7280' }, why: '錯誤欄位只換了邊框的顏色：分不出紅色與灰色的人，看不出它和收件人欄位有什麼不同。', fails: ERROR_NON_COLOR },
    { state: { 'ro-bg': '#f1f3f5', 'ro-text': '#8a94a6', 'off-text': '#6b7280', 'bad-width': 2 }, why: '把唯讀欄位做得像停用一樣淡：#8a94a6 在 #f1f3f5 上只有 2.74:1，會員編號讀不清楚，也讓人以為它無效。', fails: READONLY_CONTRAST },
    { state: { 'off-text': '#6b7280', 'bad-width': 2 }, why: '唯讀欄位沒有任何改變：和收件人欄位一模一樣，使用者會試著修改它。', fails: FIELDS_DISTINCT },
    { state: { 'ro-bg': '#f1f3f5', 'bad-width': 2 }, why: '停用欄位的文字和一般欄位一樣深：只看文字，看不出優惠碼現在不能用。', fails: DISABLED_LIGHTER },
  ],
});

export const UI12: LessonContent = {
  lessonId: 'UI12',
  motivation: '島嶼書店的「加入購物車」在設計稿上只有一個樣子，但在使用者手上，它會被滑鼠滑過、被手指按下、被鍵盤的 Tab 選到，也可能因為售完而不能按。結帳表單的欄位也一樣：有的可以填，有的只能看，有的填錯了。這一課把一個元件的各種狀態（state）列出來逐一設計：滑過（hover）與按下（pressed）要給出回應，鍵盤焦點（keyboard focus）要有看得見的外框，停用（disabled）、唯讀（read-only）與錯誤（error）要彼此看得出差別，錯誤也不能只靠紅色。學完之後，你能為按鈕與輸入框畫出完整的狀態，並說得出每一種狀態為什麼長這樣。中級練習用控制項作答，並閱讀產生的 CSS 與它的註解；進階練習可以移動控制項，也可以直接修改 CSS。',
  sections: [
    {
      id: 'ui12-states', title: '一個元件，好幾種樣子',
      blocks: [
        { type: 'p', text: '設計稿常只畫按鈕的預設樣子。實際上，同一個按鈕在不同時刻處在不同的狀態（state）：滑鼠移到上面、手指按下去、用 Tab 鍵移到它上面，或因為書售完而不能按。每一種狀態都是元件在對使用者說話：「我可以按」「你按到了」「現在操作的是我」「現在不能按」。少了任何一種，使用者就得猜。' },
        { type: 'table', head: ['狀態', '什麼時候出現', '誰最需要它', 'CSS 怎麼選到它'], rows: [
          ['預設（default）', '沒有任何互動時', '所有人', '`.buy`'],
          ['滑過（hover）', '滑鼠指標停在上面', '用滑鼠的人；觸控沒有這個狀態', '`.buy:hover`'],
          ['按下（pressed）', '滑鼠或手指按住的那一刻', '所有人：確認「按到了」', '`.buy:active`'],
          ['鍵盤焦點（keyboard focus）', '用 Tab 鍵移到它上面', '只用鍵盤、用開關裝置或螢幕閱讀器的人', '`.buy:focus-visible`'],
          ['停用（disabled）', '暫時不能操作，例如售完', '所有人：知道現在不能按，最好也知道為什麼', '`disabled` 屬性，`.buy:disabled`'],
          ['唯讀（read-only）', '欄位的值可以看、可以複製，不能改', '要核對或複製資料的人', '`readonly` 屬性，`.field[readonly]`'],
          ['錯誤（error）', '欄位的值不符合要求', '所有人，包括分不出紅色的人', '`aria-invalid="true"`，`.field[aria-invalid="true"]`'],
        ] },
        { type: 'p', text: '前四種是互動造成的暫時狀態，由 CSS 的偽類別（pseudo-class）選到；後三種是頁面 HTML 屬性（attribute）決定的持續狀態，由屬性選擇器或 `:disabled` 選到。這一課要求按鈕至少設計預設、滑過、按下、鍵盤焦點與停用，欄位至少設計一般、唯讀、停用與錯誤，這是本課的規範（B）。下面的書卡把按鈕的五種狀態放在一起。' },
        { type: 'example', id: 'ui12-button-states' },
        { type: 'p', text: '滑過與按下的規則寫成 `.buy:enabled:hover` 與 `.buy:enabled:active`：多了 `:enabled`，已售完的按鈕就不會在滑過時變色，不會假裝自己可以按。已售完的按鈕旁邊有一行說明，並用 `aria-describedby` 和按鈕連在一起，螢幕閱讀器讀到按鈕時也會讀出「預計下週到貨」。' },
        { type: 'callout', tone: 'note', title: '三種檢查分類', text: '這一課的檢查訊息開頭會標出分類。【標準】（A）是 WCAG 這類可以客觀量測的要求，例如文字對比；【本課規範】（B）是這一課為了練習而定的限制，例如焦點外框至少 2px，不是業界一律的規定；【設計指引】（C）是常見做法的提醒，例如三種狀態要看得出差別，差多少才夠要看情境。' },
      ],
    },
    {
      id: 'ui12-hover-press', title: '滑過與按下：回應正在做的事',
      blocks: [
        { type: 'p', text: '滑過（hover）告訴用滑鼠的人「這個可以按」；按下（pressed，CSS 寫作 `:active`）告訴所有人「按到了」。兩者都是短暫的回饋。常見的做法是沿著同一個色相加深：預設、滑過、按下一個比一個深；按下時也可以加一點位移或陰影，模擬實體按鈕被壓下去。' },
        { type: 'p', text: '觸控螢幕沒有滑鼠指標，也就沒有真正的滑過。手指點一下時，有些瀏覽器會讓 `:hover` 在點擊之後留在按鈕上，直到點了別的地方（黏住的滑過，sticky hover）。所以有兩個原則：「可以按」要從預設的樣子就看得出來，滑過只是額外的提示；按下的狀態要自己成立，不能假設使用者先看過滑過。' },
        { type: 'p', text: '每一種狀態都是一組新的文字與底色配對：預設通過對比，不代表滑過與按下也通過。文字對比是 WCAG 1.4.3 對比（最低）（Contrast (Minimum)，AA）的要求：一般文字至少 4.5:1，大型文字至少 3:1，這是標準（A）。下表是本課參考解答的兩種按鈕。' },
        { type: 'table', head: ['按鈕', '狀態', '底色', '文字', '對比'], rows: [
          ['加入購物車（主要）', '預設', '#1e5bb8', '#ffffff', '6.47:1'],
          ['加入購物車（主要）', '滑過', '#174a96', '#ffffff', '8.54:1'],
          ['加入購物車（主要）', '按下', '#0f3570', '#ffffff', '11.90:1'],
          ['加入收藏（次要）', '預設', '#ffffff', '#1e5bb8', '6.47:1'],
          ['加入收藏（次要）', '滑過', '#e8f0fb', '#1e5bb8', '5.63:1'],
          ['加入收藏（次要）', '按下', '#d2e1f7', '#1e5bb8', '4.88:1'],
        ] },
        { type: 'callout', tone: 'warning', title: '換了底色，就要重算對比', text: '想讓滑過「亮一點」而把主要按鈕改成 #4f8ff7，白字只剩 3.17:1，低於 4.5:1。把次要按鈕按下時的底色換成主色 #1e5bb8，卻沒有一起換文字顏色，藍字落在藍底上只有 1.00:1，按下的瞬間字就看不見了。狀態規則常常只改一個屬性，最容易漏掉配對的另一半。' },
        { type: 'p', text: '這一課的檢查不會真的移動滑鼠或按下按鈕。檢查先把元素強制（force）成某個狀態，就像在瀏覽器的開發者工具裡勾選 `:hover`，再量這個元素本身的樣式。所以練習頁把同樣的按鈕排成一列一列，每一個各強制成一種狀態，再比較它們看不看得出差別。強制的狀態不是真的指標事件：例如真的按下滑鼠時，按鈕同時會取得焦點，強制的按下不會。交付之前，仍要用滑鼠、手指與鍵盤各試一次。' },
        { type: 'p', text: '「三種狀態看得出差別」是設計指引（C）：差多少才夠沒有標準，要看畫面與使用情境，檢查只確認它們不一樣。本課要求按鈕一定要有這些狀態，則是本課的規範（B）。' },
      ],
    },
    {
      id: 'ui12-focus', title: '鍵盤焦點：看得見的外框',
      blocks: [
        { type: 'p', text: '不是每個人都用滑鼠。只用鍵盤的人、用開關裝置（switch device）或螢幕閱讀器（screen reader）的人，靠 Tab 鍵在連結、按鈕與欄位之間移動；現在「停在哪裡」，全靠焦點指示（focus indicator），通常是一圈外框。WCAG 2.4.7 焦點可見（Focus Visible，AA）要求鍵盤操作時看得見焦點的指示。最常見的違規只有一行：`button:focus { outline: none; }`，拿掉了瀏覽器預設的外框，又沒有換上別的樣式。' },
        { type: 'p', text: '`:focus` 與 `:focus-visible` 的差別在於什麼時候成立。`:focus` 只要元素有焦點就成立，包括用滑鼠點按鈕；`:focus-visible` 是瀏覽器判斷「這時需要顯示焦點」才成立：用鍵盤移到元素上時成立，用滑鼠點按鈕時通常不成立；文字欄位因為要讓人知道游標在哪裡，用滑鼠點進去也會成立。把外框寫在 `:focus-visible`，鍵盤使用者一定看得到，滑鼠使用者點按鈕時也不會出現多餘的框，團隊就沒有理由再把外框拿掉。' },
        { type: 'example', id: 'ui12-focus-compare' },
        { type: 'p', text: '外框要多明顯？WCAG 有兩條相關的準則。1.4.11 非文字對比（Non-text Contrast，AA）要求辨識元件與其狀態所需的視覺資訊，和相鄰的顏色至少 3:1。2.4.13 焦點外觀（Focus Appearance）屬於 AAA：焦點指示的面積至少相當於元件周圍 2 CSS px 粗的一圈，而且同一塊像素在有焦點與沒有焦點時至少 3:1。這一課把它們簡化成一條容易量的規則：鍵盤焦點的外框至少 2px，而且和外框旁邊的背景至少 3:1。這是本課的規範（B），參考了 2.4.13 與 1.4.11，不是 WCAG 的原文：通過本課的檢查，不代表頁面符合 2.4.13。' },
        { type: 'list', items: [
          '粗細至少 2px：用 `scale` 檢查 `outline-width`，本課規範（B）。',
          '和相鄰的背景至少 3:1：用 `contrast` 檢查外框，本課的門檻 3:1，本課規範（B）。檢查量的是外框顏色和它後面的背景，不是 WCAG 對焦點外觀的完整判定，所以不標成標準（A）。',
          '兩項要一起用：`outline-style` 是 `none` 時，瀏覽器算出來的 `outline-width` 仍是寫下的寬度，只量粗細會把沒有畫出來的外框當成通過；外框沒有畫出來時，對比檢查不通過。',
        ] },
        { type: 'p', text: '設計焦點外框時的三個考量。第一，外框和元件之間留一點距離（`outline-offset: 2px`），外框才不會和按鈕的底色混在一起。第二，同一個焦點顏色可能出現在白色內容區與深色頁尾：選一個兩邊都夠的中間明度，或依背景設定不同的 token。第三，吸附在畫面頂端的標題列（sticky header）可能蓋住被 Tab 選到的欄位；WCAG 2.2 新增的 2.4.11 焦點不被遮蔽（最低）（Focus Not Obscured (Minimum)，AA）要求有焦點的元件不能被作者放上去的內容完全遮住。' },
        { type: 'callout', tone: 'warning', title: '不要只寫 outline: none', text: '嫌預設的外框不好看，正確的做法是換成設計過的外框，而不是拿掉。寫了 `outline: none` 又沒有替代的樣式，鍵盤使用者就不知道焦點在哪裡，違反 2.4.7（AA）。用 `box-shadow` 畫焦點環也可以，但在某些高對比的系統顯示模式（forced colors）下陰影會被拿掉，外框則會保留，所以本課用 outline。' },
      ],
    },
    {
      id: 'ui12-fields', title: '停用、唯讀與錯誤：三種不同的「不一樣」',
      blocks: [
        { type: 'p', text: '欄位除了一般狀態，還有三種常見的持續狀態，它們來自 HTML 屬性，不是使用者的動作：停用（`disabled`）、唯讀（`readonly`）與錯誤（`aria-invalid="true"`）。三者都「和一般欄位不一樣」，但意思完全不同，行為也不同；外觀如果混在一起，使用者就會誤會。這些屬性寫在 HTML 裡，CSS 只能決定它們的樣子。' },
        { type: 'table', head: ['項目', '停用（disabled）', '唯讀（readonly）', '錯誤（aria-invalid="true"）'], rows: [
          ['意思', '現在不能使用', '值可以看、不能改', '值需要修正'],
          ['能不能用 Tab 選到', '不能，Tab 會跳過', '能', '能'],
          ['能不能選取、複製', '通常不能', '能', '能'],
          ['送出表單時', '不送出', '送出', '送出'],
          ['文字對比的要求', '1.4.3 與 1.4.11 對停用元件有例外', '和一般欄位相同：至少 4.5:1', '和一般欄位相同，錯誤訊息也是'],
          ['本課的外觀', '虛線邊框、淺灰底、灰字', '淺灰底、實線邊框、深色文字', '2px 紅色邊框、圖示與文字訊息'],
        ] },
        { type: 'example', id: 'ui12-field-behaviour' },
        { type: 'p', text: '會員編號是系統帶入的，使用者不能改，但客服可能請他念出來或複製貼上，所以用唯讀：可以聚焦、可以選取，送出時也會帶上。優惠碼這次不能用，所以停用：Tab 跳過它，送出時也不會帶上。停用的欄位旁邊有一行說明「為什麼不能用」，並用 `aria-describedby` 和欄位連在一起；只把欄位灰掉，使用者只知道不能用，不知道原因。' },
        { type: 'p', text: '停用的對比：WCAG 1.4.3 把停用（inactive）的介面元件上的文字列為例外，1.4.11 也把停用的元件排除在外，所以停用欄位的灰字不到 4.5:1 不是違規。但例外不等於沒有代價：書卡上「已售完」的灰字在 #e1e5ea 上是 3.82:1，本課練習的停用欄位用 #6b7280 在 #f1f3f5 上是 4.34:1，都還讀得出內容；如果淡到 #9aa3ae（2.29:1），視力較弱的人連「這裡原本是什麼」都讀不出來。停用要多淡，是要權衡的設計決定（C）。' },
        { type: 'callout', tone: 'tip', title: '唯讀不是淡一點的停用', text: '唯讀的值是給人看、給人複製的。把它做得和停用一樣淡，使用者會以為那個值無效。本課的唯讀欄位用淺灰底表示「不能改」，文字保持和一般欄位一樣深（#1d2b42 在 #f1f3f5 上是 12.78:1），而且可以用 Tab 選到、選取與複製。' },
      ],
    },
    {
      id: 'ui12-errors', title: '錯誤：不只紅色，還要說出怎麼改',
      blocks: [
        { type: 'p', text: '錯誤狀態最常見的設計是把邊框改成紅色。紅色有用，但只靠它不夠：有些人分不出紅色與灰色（色覺差異），在強光下或品質較差的螢幕上，紅色也會變得不明顯。WCAG 1.4.1 使用顏色（Use of Color，A）要求顏色不能是傳達資訊的唯一視覺方式；3.3.1 錯誤識別（Error Identification，A）要求自動偵測到的輸入錯誤，要指出是哪一個欄位，並用文字描述錯誤。' },
        { type: 'list', items: [
          '粗細：邊框從 1px 加粗到 2px，內距少 1px，欄位的大小不變，版面不會跳動。',
          '圖示：訊息前面加一個驚嘆號圖示，用 `currentColor` 跟著訊息的顏色；圖示加上 `aria-hidden="true"`，因為文字已經說了。',
          '文字：說出錯在哪裡、怎麼改，例如「電子郵件少了 @ 後面的部分」，而不是只有「格式錯誤」。',
        ] },
        { type: 'p', text: '看得到的人靠位置知道訊息屬於哪個欄位；螢幕閱讀器的使用者需要程式上的關聯。欄位加上 `aria-invalid="true"`，告訴輔助科技「這個值有問題」；`aria-describedby` 指向訊息元素的 `id`，欄位被選到時，閱讀器會在欄位名稱之後讀出訊息。這兩個屬性都寫在 HTML 裡。' },
        { type: 'example', id: 'ui12-error-message' },
        { type: 'p', text: '什麼時候顯示錯誤也是設計的一部分：使用者還在輸入時就跳出紅字，會讓人緊張；常見的做法是離開欄位或按下送出之後才檢查，修正之後立刻拿掉錯誤狀態。這是設計指引（C），要依表單的長短與錯誤的代價決定。' },
        { type: 'p', text: '練習裡的檢查怎麼分類：練習頁的錯誤欄位下方都有圖示與文字訊息，所以在整個頁面上，錯誤已經不是只靠顏色表示。練習另外要求錯誤欄位本身也有不是顏色的差別（邊框加粗），讓人掃過整張表單就找得到出錯的欄位，這是本課的規範（B）。如果錯誤欄位只有紅色邊框、沒有任何訊息，那就是 1.4.1 與 3.3.1 的問題，屬於標準（A）。' },
        { type: 'callout', tone: 'warning', title: '只把框變紅', text: '只改邊框顏色的錯誤狀態，對分不出紅色的人等於沒有錯誤。把錯誤訊息寫在 placeholder 裡也不行：使用者一輸入，它就消失了。錯誤要有文字、要和欄位關聯，最好再加一個不靠顏色的線索。' },
      ],
    },
    {
      id: 'ui12-matrix', title: '把狀態整理成一張表',
      blocks: [
        { type: 'p', text: '交付設計時，把元件的狀態整理成一張狀態矩陣（state matrix）：一列一個元件，一欄一種狀態，每一格寫出用到的 token 與值。工程師不必猜「按下時要多深」，下一個元件也會沿用同一套規則。UI09 定義了成功、警告、錯誤等語意色 token，並約定狀態不能只用顏色表示；這一課的狀態 token（例如 `--btn-hover-bg`、`--focus-color`、`--bad-width`）延續同樣的命名方式，也遵守同一條原則。頁面的 `:hover`、`:focus-visible` 規則讀這些 token，改一個值，用到它的地方一起變。' },
        { type: 'table', head: ['本課的檢查', '分類', '為什麼是這一類'], rows: [
          ['按鈕文字、唯讀欄位文字、錯誤訊息的對比', '標準（A）', 'WCAG 1.4.3（AA）的數值門檻：一般文字 4.5:1'],
          ['預設、滑過、按下看得出差別', '設計指引（C）', '差多少才夠沒有標準；檢查只確認它們不一樣'],
          ['焦點外框至少 2px', '本課規範（B）', '參考 2.4.13（AAA）的 2px 面積，簡化成量外框的粗細'],
          ['焦點外框和相鄰的背景至少 3:1', '本課規範（B）', '參考 1.4.11（AA）與 2.4.13；只量外框和它後面的背景'],
          ['一般、唯讀、停用、錯誤四種欄位看得出差別', '本課規範（B）', '本課要求每一種持續狀態都有自己的樣子'],
          ['錯誤欄位不只靠顏色', '本課規範（B）', '頁面的錯誤訊息已用文字說明；本課另外要求欄位本身有非顏色的線索'],
          ['停用欄位的文字比一般欄位淡', '設計指引（C）', '常見的慣例；停用的元件不受對比要求'],
        ] },
        { type: 'p', text: '檢查有它的限制：它用強制的狀態量樣式，不是真的滑鼠與觸控；它量得到外框的粗細與對比，量不到使用者是否注意到；它確認錯誤訊息的屬性與文字，不判斷訊息寫得好不好。通過檢查是必要的，但不代表設計已經完成。' },
        { type: 'list', ordered: true, items: [
          '列出元件會遇到的所有狀態，包括不常見的停用、唯讀與錯誤。',
          '每一種狀態決定文字、底色與邊框，並重新計算文字的對比。',
          '鍵盤焦點用外框：至少 2px，和每一種背景至少 3:1，留一點 offset。',
          '錯誤除了顏色，再加上粗細、圖示與文字，並把訊息和欄位關聯起來。',
          '把結果寫成狀態矩陣與 token，再用滑鼠、手指與鍵盤各試一次。',
        ] },
        { type: 'callout', tone: 'tip', title: '只用鍵盤走一遍', text: '交付之前，把滑鼠放到一邊，從頁面的開頭按 Tab 走完整個頁面：每一步都看得到焦點在哪裡嗎？有沒有元件被頂端的標題列蓋住？停用的按鈕旁邊有沒有說明？錯誤訊息會不會被讀出來？' },
      ],
    },
  ],
  examples: [],
  exercises: [],
  quiz: [
    {
      id: 'ui12-q1', prompt: '島嶼書店的「加入購物車」只在滑過時變深色，按下時沒有任何變化。在手機上，這個設計會發生什麼？',
      options: [
        '手機會把點一下當成滑過，所以效果和桌機完全一樣',
        '手機瀏覽器會自動產生按下的樣式，不需要另外設計',
        '觸控沒有真正的滑過：手指按下時看不到回饋，點完之後滑過的樣式還可能留在按鈕上，所以按下的狀態要自己成立',
        '只要按鈕的底色夠深，就不需要任何狀態',
      ],
      answer: 2,
      explanation: '觸控螢幕沒有指標，手指按下的那一刻只有 `:active` 的樣子能回應；有些瀏覽器還會讓 `:hover` 在點擊之後留在按鈕上。所以「可以按」要從預設就看得出來，按下的狀態要自己設計，不能依賴滑過。',
    },
    {
      id: 'ui12-q2', prompt: '團隊希望「用滑鼠點按鈕時不出現外框，用 Tab 移到按鈕時一定出現」。最適合的做法是？',
      options: [
        '寫 `.btn:focus { outline: none; }`',
        '把外框寫在 `.btn:focus-visible`，不要用 `outline: none` 拿掉焦點的樣式',
        '把外框寫在 `.btn:hover`',
        '把外框的顏色設成和背景相同，需要時再改',
      ],
      answer: 1,
      explanation: '`:focus-visible` 由瀏覽器判斷何時需要顯示焦點：鍵盤移入時成立，滑鼠點按鈕時通常不成立。`:focus { outline: none; }` 會讓鍵盤使用者也看不到焦點，違反 2.4.7；滑過不是焦點，和背景同色的外框等於沒有外框。',
    },
    {
      id: 'ui12-q3', prompt: '關於本課「焦點外框至少 2px、和相鄰背景至少 3:1」這條規則，下面哪一個說法正確？',
      options: [
        '它就是 WCAG AA 的要求，通過檢查就代表頁面符合 2.4.13',
        '2.4.13 焦點外觀是 AA，每個網站都必須符合',
        '只要 `:focus` 有任何樣式改變，例如字變粗一點，就符合本課的規則',
        '2.4.7（AA）要求焦點看得見；「至少 2px、至少 3:1」是本課的規範（B），參考了 2.4.13（AAA）與 1.4.11（AA），通過它不代表頁面符合 2.4.13',
      ],
      answer: 3,
      explanation: '2.4.7 焦點可見是 AA，只要求看得見；2.4.13 焦點外觀是 AAA，量的是外框面積與有無焦點之間的對比。本課把它們簡化成容易量的粗細與對比，屬於本課規範（B），不能拿來宣稱符合 2.4.13。',
    },
    {
      id: 'ui12-q4', prompt: '同一個焦點外框的顏色要用在白色內容區與深藍頁尾（#1d2b42）上。下面哪一個顏色在兩種背景上都至少 3:1？',
      options: [
        '#3b82f6（中間明度的藍）',
        '#174a96（深藍）',
        '#9ec5ff（淺藍）',
        '#1d2b42（和頁尾同色）',
      ],
      answer: 0,
      explanation: '#3b82f6 在白色上 3.67:1、在 #1d2b42 上 3.86:1，兩邊都過。#174a96 在白色上 8.54:1，在頁尾只有 1.66:1；#9ec5ff 在白色上只有 1.76:1；#1d2b42 在頁尾上是 1.00:1。也可以依背景分開設定 token。',
    },
    {
      id: 'ui12-q5', prompt: '結帳頁的會員編號由系統帶入，使用者不能修改，但常要複製貼到客服表單。這個欄位最適合怎麼做？',
      options: [
        '停用（disabled）：灰掉就好，反正不能改',
        '唯讀（readonly）：可以聚焦、選取與複製，送出時也會帶上；外觀和一般欄位不同，但文字保持清楚',
        '一般欄位，旁邊加上「請勿修改」的提示',
        '標成錯誤（aria-invalid="true"），提醒使用者不要修改',
      ],
      answer: 1,
      explanation: '唯讀表示「可以看、不能改」：Tab 選得到，文字可以選取複製，也會隨表單送出。停用的欄位 Tab 會跳過、送出時不帶上，而且常被做得很淡；一般欄位仍然可以改；錯誤狀態的意思是值需要修正，完全不符合。',
    },
    {
      id: 'ui12-q6', prompt: '停用的「優惠碼」欄位，灰字 #9aa3ae 在 #f1f3f5 上只有 2.29:1。下面哪一個說法正確？',
      options: [
        '違反 1.4.3：所有文字都必須至少 4.5:1，沒有例外',
        '停用的元件不受對比要求，所以淡到看不見也沒有關係',
        '1.4.3 與 1.4.11 對停用的元件有例外，這不是違規；但太淡會讓人讀不出欄位的內容，是要權衡的設計決定',
        '只要加上 `aria-disabled`，對比就會自動符合要求',
      ],
      answer: 2,
      explanation: 'WCAG 1.4.3 與 1.4.11 都把停用（inactive）的元件列為例外，所以 2.29:1 不違反標準。但例外不代表沒有代價：本課練習選 #6b7280（在 #f1f3f5 上 4.34:1），內容仍讀得出來。aria 屬性不會改變顏色。',
    },
    {
      id: 'ui12-q7', prompt: '電子郵件欄位的格式錯了。下面哪一種寫法，能讓螢幕閱讀器的使用者也知道錯在哪裡？',
      options: [
        '把欄位的邊框改成紅色',
        '在欄位下方顯示錯誤訊息，但不和欄位建立任何關聯',
        '把錯誤訊息寫在欄位的 placeholder 裡',
        '欄位加上 `aria-invalid="true"`，並以 `aria-describedby` 指向錯誤訊息的 id',
      ],
      answer: 3,
      explanation: '`aria-invalid="true"` 告訴輔助科技這個值有問題，`aria-describedby` 讓閱讀器在欄位名稱之後讀出訊息。紅色邊框聽不到；沒有關聯的訊息要使用者自己找；placeholder 一輸入就消失。',
    },
    {
      id: 'ui12-q8', prompt: '一張表單出錯時，只把錯誤欄位的邊框從灰色改成紅色，沒有任何文字或圖示。下面哪一個說法最正確？',
      options: [
        '顏色是唯一的線索，違反 1.4.1 使用顏色（A）；也沒有用文字描述錯誤，違反 3.3.1 錯誤識別（A）',
        '違反 2.4.7 焦點可見（AA）',
        '只違反本課的規範，WCAG 沒有相關的要求',
        '沒有問題，紅色是大家都看得懂的錯誤顏色',
      ],
      answer: 0,
      explanation: '分不出紅色與灰色的人看不出哪裡錯，這是 1.4.1 的問題；3.3.1 還要求用文字指出是哪個欄位、錯在哪裡。兩條都是 A 級的標準，不只是本課的規範；這和焦點是否可見無關。',
    },
  ],
  webCode: {
    modes: ['intermediate', 'advanced'],
    examples: [buttonStates, focusCompare, fieldBehaviour, errorMessage],
    exercises: [exPress, exFocus, exFields],
  },
};
