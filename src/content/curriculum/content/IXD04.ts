import type { CaseScenario } from '@/lib/case/types';
import { designExercise } from '@/lib/webcode/controls';
import type { WebControl, WebExample, WebExercise } from '@/lib/webcode/lesson';
import type { LessonContent } from '../schema';

/*
 * IXD04 錯誤預防與錯誤訊息 (IXD-1b). The interaction-design island's first Intermediate lesson, page first, in the three
 * modes D1 approved for its row: beginner and intermediate are the W18 design panel (style.css only; the page's HTML is
 * fixed), advanced is W18c (the learner edits a small HTML fragment; the page's CSS and script are fixed). It teaches
 * behaviour around errors, not their visual design: prevention (constraints and defaults), the moment an error is shown
 * (which field, what it says, where the focus goes), what a message says (cause and fix, this lesson's two rules), and
 * the choice between confirmation and undo. The running example is 島嶼書店 (the UI and frontend islands' fictional
 * bookshop): its checkout (quantity, shipping, postal code), its cart (remove with undo) and its orders (cancel with a
 * confirmation, because a paid order's cancellation cannot be undone).
 * Pages: a checkout with a hard constraint (the stepper's 「＋」 disabled at the stock limit, W1 click), a soft one
 * (inputmode) and a default (W5 value); an order whose cancellation opens a confirmation dialog that states the
 * consequence, focuses the safe choice and names the destructive action (W1, W5 focus and name). Exercises: a postal
 * code's error state after a submit (beginner panel, tokens: distinct nonColor A 1.4.1, the border's 3:1 B, the
 * message's AA A 1.4.3; the page's script sets aria-invalid and moves the focus); the cart's 「復原」 after a remove
 * (intermediate panel: forced :focus-visible, W17; outline at least 2px B, outline 3:1 A 1.4.11, text AA A 1.4.3; then a
 * click on 「復原」 brings the book back); and the cart's quantity message as markup (W18c: aria-describedby, the text's
 * cause and fix as substring checks, aria-invalid absent before and true after a submit). The distinct check names its
 * properties so that the focus the script moves never counts. W5 checks carry no category; their labels say they are
 * this site's simplified rules. Case analysis: CA2, this lesson's decision table (做錯了能不能挽回 × 做錯的代價 →
 * 預設值, 限制, 復原, 確認, 不另外處理) queried by a choice; CA1, eight messages classified by this lesson's two rules.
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

// ---- the checkout: constraints and a default (example) -----------------------------------------------------------
const CHECKOUT_HTML = String.raw`<section class="checkout">
  <h1>結帳</h1>
  <p class="book">燈塔看守人・每本 NT$ 320</p>
  <div class="stepper" role="group" aria-label="《燈塔看守人》的數量">
    <button id="minus" type="button" aria-label="減少一本">－</button>
    <span id="qty">1</span>
    <button id="plus" type="button" aria-label="增加一本">＋</button>
  </div>
  <p id="stock-note" class="note" role="status">這本書目前有 2 本庫存。</p>
  <fieldset>
    <legend>寄送方式</legend>
    <label><input type="radio" name="ship" id="ship-home" value="home" checked> 宅配到府</label>
    <label><input type="radio" name="ship" id="ship-store" value="store"> 超商取貨</label>
  </fieldset>
  <label class="zip-label" for="zip">郵遞區號（3 碼）</label>
  <input id="zip" name="zip" inputmode="numeric" autocomplete="postal-code" maxlength="3">
</section>`;
const CHECKOUT_CSS = String.raw`body { margin: 0; padding: 16px; font-family: sans-serif; color: #1d2b42; background-color: #ffffff; }
h1 { margin: 0 0 12px; font-size: 20px; }
.book { margin: 0 0 8px; }
.stepper { display: flex; align-items: center; gap: 8px; }
.stepper button { width: 36px; height: 36px; border: 1px solid #6b7280; border-radius: 6px; background-color: #ffffff; color: #1d2b42; font-size: 18px; cursor: pointer; }
.stepper button:disabled { border-color: #c8d0dc; color: #8a94a3; cursor: not-allowed; }
#qty { min-width: 2em; text-align: center; }
.note { margin: 8px 0 16px; font-size: 14px; color: #4a5568; }
fieldset { max-width: 320px; margin: 0 0 16px; padding: 8px 12px; border: 1px solid #d5dbe3; border-radius: 6px; }
fieldset label { display: block; margin: 4px 0; }
.zip-label { display: block; margin: 0 0 4px; }
#zip { width: 6em; padding: 8px; border: 1px solid #6b7280; border-radius: 6px; font-size: 16px; }`;
const CHECKOUT_JS = String.raw`// 數量：不能少於 1 本，也不能超過庫存的 2 本；到了上限，「＋」停用，旁邊說出原因
const STOCK = 2;
let count = 1;
const minus = document.querySelector('#minus');
const plus = document.querySelector('#plus');
const note = document.querySelector('#stock-note');
function show() {
  document.querySelector('#qty').textContent = String(count);
  minus.disabled = count === 1;
  plus.disabled = count === STOCK;
  note.textContent = count === STOCK ? '已經是庫存的上限：這本書目前只有 2 本。' : '這本書目前有 2 本庫存。';
}
plus.addEventListener('click', () => { if (count < STOCK) { count += 1; show(); } });
minus.addEventListener('click', () => { if (count > 1) { count -= 1; show(); } });
show();`;

const checkout: WebExample = {
  id: 'ixd04-checkout', title: '結帳頁：限制與預設值',
  description: '島嶼書店結帳頁的一小部分。按「＋」試試：這本書只剩 2 本，數量到 2 時「＋」就停用，旁邊同時說出原因。寄送方式預設是「宅配到府」；郵遞區號的欄位最多只能打 3 個字，在手機上會叫出數字鍵盤（`inputmode="numeric"`）。',
  files: { html: CHECKOUT_HTML, css: CHECKOUT_CSS, js: CHECKOUT_JS },
  observe: [
    { check: 'value', selector: '#ship-home', value: true, label: '寄送方式預設選好「宅配到府」：大多數人要的，選錯了也看得到、改得了' },
    { check: 'attr', selector: '#zip', name: 'inputmode', value: 'numeric', label: '郵遞區號欄位設了 `inputmode="numeric"`：手機上叫出數字鍵盤（軟的限制，仍然打得出其他字）' },
    { do: 'click', selector: '#plus' },
    { check: 'attr', selector: '#plus', name: 'disabled', label: '按一下「＋」到了 2 本，「＋」變成停用（disabled）：超過庫存的數量做不出來（硬的限制）' },
    { check: 'text', selector: '#stock-note', text: '庫存的上限', match: 'includes', label: '「＋」停用的同時，旁邊說出原因：已經是庫存的上限' },
  ],
};

// ---- cancelling a paid order: a confirmation (example) ------------------------------------------------------------
const CANCEL_HTML = String.raw`<section class="order">
  <h1>我的訂單</h1>
  <p class="meta">訂單 A1024・已付款・NT$ 640</p>
  <p class="items">海風的筆記、燈塔看守人</p>
  <button id="cancel-order" type="button">取消訂單</button>
  <p id="result" class="result" role="status"></p>
</section>
<dialog id="confirm" aria-labelledby="confirm-title" aria-describedby="confirm-desc">
  <h2 id="confirm-title">要取消訂單 A1024 嗎？</h2>
  <p id="confirm-desc">已付款的 NT$ 640 會在 7 個工作天內退回原付款方式。取消之後不能恢復；還想要這兩本書，要重新下單。</p>
  <div class="actions">
    <button id="keep" type="button" autofocus>保留訂單</button>
    <button id="do-cancel" type="button">取消這筆訂單</button>
  </div>
</dialog>`;
const CANCEL_CSS = String.raw`body { margin: 0; padding: 16px; font-family: sans-serif; color: #1d2b42; background-color: #ffffff; }
h1 { margin: 0 0 12px; font-size: 20px; }
.meta, .items { margin: 0 0 8px; }
button { padding: 8px 16px; border-radius: 6px; font-family: inherit; font-size: 15px; cursor: pointer; }
#cancel-order, #keep { border: 1px solid #6b7280; background-color: #ffffff; color: #1d2b42; }
#do-cancel { border: 0; background-color: #b3261e; color: #ffffff; }
dialog { max-width: 340px; padding: 16px; border: 1px solid #d5dbe3; border-radius: 8px; color: #1d2b42; }
dialog h2 { margin: 0 0 8px; font-size: 18px; }
dialog p { margin: 0 0 16px; line-height: 1.6; }
.actions { display: flex; flex-wrap: wrap; gap: 8px; justify-content: flex-end; }
.result { margin: 12px 0 0; font-size: 14px; }`;
const CANCEL_JS = String.raw`// 取消訂單：先打開確認的對話框；「保留訂單」只關掉對話框，「取消這筆訂單」才真的取消
const dialog = document.querySelector('#confirm');
const cancelOrder = document.querySelector('#cancel-order');
cancelOrder.addEventListener('click', () => dialog.showModal());
document.querySelector('#keep').addEventListener('click', () => dialog.close());
document.querySelector('#do-cancel').addEventListener('click', () => {
  dialog.close();
  cancelOrder.disabled = true;
  document.querySelector('#result').textContent = '訂單 A1024 已取消，NT$ 640 會在 7 個工作天內退回。';
});`;

const cancel: WebExample = {
  id: 'ixd04-cancel', title: '取消訂單：收不回來，所以先確認',
  description: '島嶼書店「我的訂單」裡一筆已付款的訂單。按「取消訂單」試試：對話框先說出後果，再讓你選；按「保留訂單」或按 Esc，什麼都不會改變。',
  files: { html: CANCEL_HTML, css: CANCEL_CSS, js: CANCEL_JS },
  observe: [
    { do: 'click', selector: '#cancel-order' },
    { check: 'attr', selector: '#confirm', name: 'open', label: '按「取消訂單」，先打開確認的對話框（`open`）：訂單還沒有被取消' },
    { check: 'text', selector: '#confirm-desc', text: '不能恢復', match: 'includes', label: '對話框說出後果：退款要多久，而且取消之後不能恢復' },
    { check: 'focus', selector: '#keep', label: '對話框打開時，焦點在「保留訂單」：比較安全的選擇最容易按到（本站簡化的規則：看哪個元素有焦點）' },
    { check: 'name', selector: '#do-cancel', text: '取消這筆訂單', label: '真的取消的按鈕，名稱說出動作本身：「取消這筆訂單」，不是「確定」（本站簡化的規則，不是螢幕閱讀器的輸出）' },
  ],
};

// ---- the postal code's error state (exercise 1, beginner panel) ---------------------------------------------------
const ADDRESS = page('收件資料', `    body { margin: 0; padding: 16px; font-family: sans-serif; color: #1d2b42; background-color: #ffffff; }
    h1 { margin: 0 0 12px; font-size: 20px; }
    form { max-width: 320px; }
    label { display: block; margin: 12px 0 4px; font-size: 15px; }
    .field { box-sizing: border-box; width: 100%; padding: 8px; border-style: solid; border-width: 1px; border-color: #6b7280; border-radius: 6px; background-color: #ffffff; color: #1d2b42; font-family: inherit; font-size: 16px; }
    .field[aria-invalid="true"] { border-width: var(--error-width); border-color: var(--error-border); }
    .error { margin: 6px 0 0; font-size: 14px; line-height: 1.5; color: var(--error-text); }
    .pay { margin-top: 16px; padding: 8px 16px; border: 0; border-radius: 6px; background-color: #1e5bb8; color: #ffffff; font-family: inherit; font-size: 16px; cursor: pointer; }
    .status { margin: 12px 0 0; font-size: 14px; color: #4a5568; }`, `  <h1>收件資料</h1>
  <form id="checkout" novalidate>
    <label for="name">收件人</label>
    <input class="field" id="name" name="name" value="林小島" autocomplete="name">
    <label for="zip">郵遞區號（3 碼）</label>
    <input class="field" id="zip" name="zip" value="95" inputmode="numeric" autocomplete="postal-code" aria-describedby="zip-error">
    <p class="error" id="zip-error" hidden></p>
    <button class="pay" type="submit">送出訂單</button>
  </form>
  <p class="status" role="status"></p>`, `    // 送出：檢查郵遞區號是不是 3 個數字；有錯就標成 aria-invalid、寫出原因與解法，並把焦點移回欄位
    const form = document.querySelector('#checkout');
    const zip = document.querySelector('#zip');
    const error = document.querySelector('#zip-error');
    const status = document.querySelector('.status');
    form.addEventListener('submit', (event) => {
      event.preventDefault();
      const value = zip.value.trim();
      const ok = /^[0-9]{3}$/.test(value);
      zip.setAttribute('aria-invalid', String(!ok));
      document.querySelector('#name').setAttribute('aria-invalid', 'false');
      error.hidden = ok;
      status.textContent = ok ? '（示意）訂單已送出。' : '';
      if (ok) return;
      if (value === '') error.textContent = '郵遞區號還沒填。請填 3 個數字，例如 950。';
      else if (!/^[0-9]+$/.test(value)) error.textContent = '郵遞區號只能有數字，你填的內容有其他字元。請改成 3 個數字，例如 950。';
      else error.textContent = '郵遞區號要是 3 碼，你填了 ' + value.length + ' 碼。請改成 3 個數字，例如 950。';
      zip.focus();
    });`);

/** How a field is drawn (never its outline, which the focus the script moves may add). */
const FIELD_LOOK = ['border-top-width', 'border-top-style', 'border-top-color', 'background-color'];
const ERROR_DISTINCT = '有錯的郵遞區號和沒有錯的收件人，不只差在顏色（WCAG 1.4.1）';
const ERROR_BORDER = '有錯的欄位，邊框和白色背景至少 3:1（本課規範）';
const ERROR_TEXT = '錯誤訊息的文字達到 AA（WCAG 1.4.3）';

const errorState = designExercise({
  id: 'ixd04-x-error-state', title: '收件資料：送出之後，錯誤看得見',
  statement: '島嶼書店的收件資料頁：讀者把郵遞區號只填了兩碼「95」，按下「送出訂單」。頁面的指令稿已經會檢查：把郵遞區號標成有錯（`aria-invalid="true"`）、在欄位下方寫出原因與解法，並把焦點移回欄位。缺的是外觀：有錯的欄位只是邊框換成淡紅色，和旁邊的「收件人」一樣細；錯誤訊息也是淡紅色的小字。用三個控制項設計錯誤的樣子：有錯時邊框的粗細與顏色，以及錯誤訊息的文字顏色。在預覽裡按一下「送出訂單」，就看得到錯誤的樣子。這些控制項設的是頁面的設計值（例如 `--error-width`），頁面的樣式用 `var(--error-width)` 讀它們；只要操作控制項，不需要寫 CSS。',
  hints: [
    '只換邊框的顏色是「只靠顏色」。有錯的欄位還能在哪一點和「收件人」不一樣，又不是顏色？',
    '淡紅色 #f28b82 在白底上只有約 2.4:1。邊框要至少 3:1，14px 的錯誤訊息要達到 AA 的 4.5:1；深一點的紅，例如 #b3261e，兩者都夠。',
    '錯誤的邊框與錯誤訊息用同一個深紅色，讀者比較容易把兩者連在一起。',
  ],
  explanation: '參考解答：有錯時邊框加粗到 2px，邊框與錯誤訊息都用 #b3261e（在白底上約 6.5:1）。這一頁的行為本來就是對的：送出時，指令稿把欄位標成有錯、寫出原因與解法，焦點也回到欄位，讀者不必在頁面上找哪裡錯了。缺的是看得見的錯誤：只把邊框換成淡紅色，看不清楚顏色差別的人、或在強光下看手機的人，分不出哪一格有錯；加粗的邊框是不靠顏色的差別（WCAG 1.4.1，A）。錯誤訊息的文字要達到 AA（1.4.3，A），不然原因與解法寫得再好也讀不清楚。邊框至少 3:1 是本課規範（B）。其他做法也可以：在欄位旁加一個 ⚠ 圖示，或在訊息前加上「錯誤：」，同樣是不靠顏色的線索，實務上常把幾種線索一起用。焦點的檢查是本站簡化的規則：它確認焦點落在欄位上，不代表螢幕閱讀器一定會念出錯誤訊息。',
  fixed: { html: ADDRESS },
  design: {
    mode: 'beginner',
    controls: [
      { id: 'error-width', label: '有錯時：邊框的粗細（--error-width）', target: { variable: '--error-width' }, input: 'scale', unit: 'px', values: [1, 2, 3] },
      { id: 'error-border', label: '有錯時：邊框的顏色（--error-border）', target: { variable: '--error-border' }, input: 'color' },
      { id: 'error-text', label: '錯誤訊息的文字顏色（--error-text）', target: { variable: '--error-text' }, input: 'color' },
    ],
    initial: { 'error-width': 1, 'error-border': '#f28b82', 'error-text': '#f28b82' },
  },
  solution: { 'error-width': 2, 'error-border': '#b3261e', 'error-text': '#b3261e' },
  steps: [
    { do: 'submit', selector: '#checkout' },
    { check: 'attr', selector: '#zip', name: 'aria-invalid', value: 'true', label: '按「送出訂單」之後，頁面的指令稿把郵遞區號標成有錯（`aria-invalid="true"`）' },
    { check: 'focus', selector: '#zip', label: '送出之後，焦點回到有錯的郵遞區號（本站簡化的規則：看哪個元素有焦點）' },
    { check: 'distinct', category: 'A', selectors: ['#zip', '#name'], properties: FIELD_LOOK, nonColor: true, label: ERROR_DISTINCT },
    { check: 'contrast', category: 'B', selector: '#zip', part: 'border', min: 3, label: ERROR_BORDER },
    { check: 'contrast', category: 'A', selector: '#zip-error', label: ERROR_TEXT },
  ],
  mistakes: [
    { state: { 'error-border': '#b3261e', 'error-text': '#b3261e' }, fails: ERROR_DISTINCT,
      why: '邊框與訊息都換成清楚的深紅色，但有錯的欄位和「收件人」一樣是 1px，只差在顏色：看不清楚顏色差別的人，或把畫面調成灰階時，分不出哪一格有錯。把有錯時的邊框加粗。' },
    { state: { 'error-width': 2, 'error-text': '#b3261e' }, fails: ERROR_BORDER,
      why: '邊框加粗了，顏色卻還是淡紅色 #f28b82，在白底上只有約 2.4:1：加粗的邊框畫出來了，卻淡得看不清楚。' },
    { state: { 'error-width': 2, 'error-border': '#e8453c', 'error-text': '#e8453c' }, fails: ERROR_TEXT,
      why: '紅色 #e8453c 當邊框夠了（約 3.9:1），當 14px 的文字卻不到 AA 的 4.5:1：錯誤訊息寫出了原因與解法，卻讀不清楚。文字要用更深的紅。' },
  ],
});

// ---- the cart's 「復原」 (exercise 2, intermediate panel) -----------------------------------------------------------
const CART = page('購物車', `    body { margin: 0; padding: 16px; font-family: sans-serif; color: #1d2b42; background-color: #ffffff; }
    h1 { margin: 0 0 12px; font-size: 20px; }
    .lines { max-width: 360px; margin: 0; padding: 0; list-style: none; }
    .line { display: flex; align-items: center; justify-content: space-between; gap: 12px; padding: 8px 0; border-bottom: 1px solid #d5dbe3; }
    .remove { padding: 4px 12px; border: 1px solid #6b7280; border-radius: 6px; background-color: #ffffff; color: #1d2b42; font-family: inherit; font-size: 15px; cursor: pointer; }
    .undo-bar { display: flex; flex-wrap: wrap; align-items: center; gap: 16px; max-width: 360px; margin-top: 16px; padding: 12px 16px; border-radius: 8px; background-color: #1d2b42; color: #ffffff; }
    .undo-bar[hidden] { display: none; }
    .undo-msg { margin: 0; font-size: 15px; }
    .undo { padding: 4px 8px; border: 0; border-radius: 4px; background-color: transparent; color: #3f6fc4; font-family: inherit; font-size: 15px; font-weight: 700; text-decoration-line: underline; cursor: pointer; }
    .undo:focus-visible { outline-style: solid; outline-width: 1px; outline-color: #1e5bb8; outline-offset: 2px; }`, `  <h1>購物車</h1>
  <ul class="lines" id="lines">
    <li class="line"><span class="book">海風的筆記</span><button class="remove" id="remove-1" type="button" aria-label="從購物車移除《海風的筆記》">移除</button></li>
    <li class="line"><span class="book">燈塔看守人</span><button class="remove" id="remove-2" type="button" aria-label="從購物車移除《燈塔看守人》">移除</button></li>
    <li class="line"><span class="book">島上的植物圖鑑</span><button class="remove" id="remove-3" type="button" aria-label="從購物車移除《島上的植物圖鑑》">移除</button></li>
  </ul>
  <div class="undo-bar" id="undo-bar" hidden>
    <p class="undo-msg" id="undo-msg"></p>
    <button class="undo" id="undo" type="button" aria-describedby="undo-msg">復原</button>
  </div>`, `    // 移除：書立刻從購物車拿掉，下方的提示列說出移除了哪一本，焦點移到「復原」；按「復原」，書回到原來的位置
    const lines = document.querySelector('#lines');
    const bar = document.querySelector('#undo-bar');
    const message = document.querySelector('#undo-msg');
    const undo = document.querySelector('#undo');
    let last = null;
    lines.addEventListener('click', (event) => {
      const button = event.target.closest('.remove');
      if (!button) return;
      const line = button.closest('.line');
      last = { line: line, next: line.nextElementSibling, button: button };
      line.remove();
      message.textContent = '已從購物車移除《' + line.querySelector('.book').textContent + '》。';
      bar.hidden = false;
      undo.focus();
    });
    undo.addEventListener('click', () => {
      if (!last) return;
      lines.insertBefore(last.line, last.next);
      bar.hidden = true;
      last.button.focus();
      last = null;
    });`);

const UNDO_WIDTH = '「復原」的鍵盤焦點外框至少 2px（本課規範）';
const UNDO_OUTLINE = '「復原」的焦點外框和提示列的底色至少 3:1（WCAG 1.4.11）';
const UNDO_TEXT = '「復原」的文字達到 AA（WCAG 1.4.3）';
const undoText: WebControl = { id: 'undo-text', label: '「復原」的文字顏色', target: { selector: '.undo', property: 'color' }, input: 'color' };
const focusWidth: WebControl = { id: 'focus-width', label: '「復原」焦點外框的粗細', target: { selector: '.undo:focus-visible', property: 'outline-width' }, input: 'scale', unit: 'px', values: [1, 2, 3, 4] };
const focusColor: WebControl = { id: 'focus-color', label: '「復原」焦點外框的顏色', target: { selector: '.undo:focus-visible', property: 'outline-color' }, input: 'color' };

const undoBar = designExercise({
  id: 'ixd04-x-undo', title: '購物車：移除之後，「復原」看得見、按得到',
  statement: '島嶼書店的購物車：按「移除」，書立刻從購物車拿掉，下方出現深色的提示列，說出移除了哪一本，旁邊是「復原」；按「復原」，書回到原來的位置。這些行為都是頁面的指令稿做的，而且移除之後，指令稿會把焦點移到「復原」，讓用鍵盤的人不會迷路。問題在外觀：「復原」的中藍色文字在深色的提示列上不夠清楚，它的焦點外框只有 1px，又是深藍色，幾乎看不見。用三個控制項修好：「復原」的文字顏色，以及鍵盤焦點外框的粗細與顏色。先在預覽裡按一本書的「移除」讓提示列出現，再在預覽上方的狀態切換器替「復原」選「鍵盤焦點」，就能一邊調整一邊看。產生的 CSS 會標出每一行來自哪一個控制項。',
  hints: [
    '提示列的底色是深藍 #1d2b42：在深色背景上，文字與外框都要用淺色，例如淺藍 #9ec5ff 或白色。',
    '焦點外框至少 2px；1px 的細線在深色背景上很容易看不見。',
    '外框和提示列的底色要至少 3:1，文字要達到 AA 的 4.5:1：兩個都會量。',
  ],
  explanation: '參考解答：「復原」的文字用 #9ec5ff（在 #1d2b42 上約 8.0:1），焦點外框 3px、白色（約 14.2:1）。復原能不能用，有三個環節：讀者看得到它、按得到它、按了真的收得回來。檢查依序確認：按「移除」之後書真的少了一本、焦點到了「復原」；「復原」的焦點外框夠粗，和提示列的底色有 3:1 的對比，用鍵盤的人看得出自己在哪裡（WCAG 1.4.11，A；至少 2px 是本課規範，B）；文字達到 AA（1.4.3，A）；最後按下「復原」，書回到購物車。焦點移到「復原」是這一頁的設計選擇：移除之後原來的按鈕消失了，焦點如果留在原地，鍵盤使用者會被丟回頁面的開頭。其他做法也說得通：焦點移到下一本書的「移除」，再用一段狀態訊息告訴讀者可以復原；不過這樣「復原」要多按幾次 Tab 才到得了。焦點的檢查是本站簡化的規則，只確認焦點落在哪一個元素上。',
  fixed: { html: CART },
  design: {
    mode: 'intermediate',
    controls: [undoText, focusWidth, focusColor],
    initial: { 'undo-text': '#3f6fc4', 'focus-width': 1, 'focus-color': '#1e5bb8' },
  },
  solution: { 'undo-text': '#9ec5ff', 'focus-width': 3, 'focus-color': '#ffffff' },
  steps: [
    { do: 'click', selector: '#remove-2' },
    { check: 'count', selector: '.line', count: 2, label: '按第二本書的「移除」，書立刻從購物車拿掉：剩下 2 本' },
    { check: 'focus', selector: '#undo', label: '移除之後，焦點移到「復原」（本站簡化的規則：看哪個元素有焦點）' },
    { do: 'state', selector: '#undo', state: 'focus-visible' },
    { check: 'scale', category: 'B', selector: '#undo', properties: ['outline-width'], min: 2, label: UNDO_WIDTH },
    { check: 'contrast', category: 'A', selector: '#undo', part: 'outline', label: UNDO_OUTLINE },
    { check: 'contrast', category: 'A', selector: '#undo', label: UNDO_TEXT },
    { do: 'click', selector: '#undo' },
    { check: 'count', selector: '.line', count: 3, label: '按「復原」，書回到購物車：又是 3 本' },
  ],
  mistakes: [
    { state: { 'undo-text': '#9ec5ff', 'focus-color': '#ffffff' }, fails: UNDO_WIDTH,
      why: '顏色都換成淺色了，焦點外框卻還是 1px：在深色的提示列上，一條細線很容易被忽略，用鍵盤的人看不出焦點已經到了「復原」。' },
    { state: { 'undo-text': '#9ec5ff', 'focus-width': 3 }, fails: UNDO_OUTLINE,
      why: '外框加粗到 3px，顏色卻還是深藍 #1e5bb8，和提示列的底色只有約 2.2:1：再粗的外框，和背景差不多顏色也看不見。' },
    { state: { 'focus-width': 3, 'focus-color': '#ffffff' }, fails: UNDO_TEXT,
      why: '焦點外框清楚了，「復原」的文字卻還是中藍 #3f6fc4，在深色的提示列上只有約 2.9:1：讀者要先讀得到「復原」兩個字，才會想到要按它。' },
  ],
  states: [{ selector: '#undo', label: '「復原」按鈕' }],
});

// ---- the cart's quantity message as markup (exercise 3, advanced: W18c) -------------------------------------------
const cartFragment = (input: string, message: string) => `<h1>購物車</h1>
<form id="cart-form" novalidate>
  <p class="book">燈塔看守人・每本 NT$ 320</p>
  <label for="qty">數量</label>
  ${input}
  <p id="qty-error" class="error" hidden>${message}</p>
  <button type="submit">前往結帳</button>
</form>
<p id="status" class="status" role="status"></p>`;
const QTY_INPUT = '<input id="qty" name="qty" type="number" min="1" value="3">';
const QTY_DESCRIBED = '<input id="qty" name="qty" type="number" min="1" value="3" aria-describedby="qty-error">';
const QTY_MESSAGE = '這本書剛剛被買走幾本，目前只剩 2 本。請把數量改成 2 本以下。';
const CART_CSS = String.raw`body { margin: 0; padding: 16px; font-family: sans-serif; color: #1d2b42; background-color: #ffffff; }
h1 { margin: 0 0 12px; font-size: 20px; }
form { max-width: 320px; }
.book { margin: 0 0 12px; }
label { display: block; margin: 0 0 4px; }
input { box-sizing: border-box; width: 120px; padding: 8px; border: 1px solid #6b7280; border-radius: 6px; font-family: inherit; font-size: 16px; }
input[aria-invalid="true"] { border: 2px solid #b3261e; }
.error { margin: 6px 0 0; font-size: 14px; line-height: 1.5; color: #b3261e; }
button { display: block; margin-top: 16px; padding: 8px 16px; border: 0; border-radius: 6px; background-color: #1e5bb8; color: #ffffff; font-family: inherit; font-size: 16px; cursor: pointer; }
.status { margin: 12px 0 0; font-size: 14px; }`;
const CART_JS = String.raw`// 前往結帳：庫存剛剛變成 2 本。數量不在 1 到 2 本之間，就把欄位標成有錯、顯示錯誤訊息，並把焦點移回欄位
const STOCK = 2;
const form = document.querySelector('#cart-form');
const qty = document.querySelector('#qty');
const error = document.querySelector('#qty-error');
const status = document.querySelector('#status');
form.addEventListener('submit', (event) => {
  event.preventDefault();
  const count = Number(qty.value);
  const bad = !(Number.isInteger(count) && count >= 1 && count <= STOCK);
  qty.setAttribute('aria-invalid', String(bad));
  error.hidden = !bad;
  status.textContent = bad ? '' : '可以結帳了。';
  if (bad) qty.focus();
});`;
const QTY_NOT_YET = '頁面剛打開、還沒送出時，欄位沒有 `aria-invalid`：有沒有錯，要等檢查之後才知道';
const QTY_DESCRIBEDBY = '數量欄位用 `aria-describedby` 指向錯誤訊息（`qty-error`）';
const QTY_CAUSE = '錯誤訊息說出原因：庫存只剩 2 本';
const QTY_FIX = '錯誤訊息說出解法：把數量改成 2 本以下';

const messageMarkup: WebExercise = {
  id: 'ixd04-x-message-markup', title: '購物車的數量：改寫錯誤訊息，連到欄位',
  statement: '這是購物車頁的 HTML 片段：讀者把《燈塔看守人》的數量填成 3 本，但書剛剛被別人買走，現在只剩 2 本。按下「前往結帳」，頁面固定的指令稿會檢查數量：超過庫存，就把欄位標成有錯（`aria-invalid="true"`）、顯示 `<p id="qty-error">` 這段錯誤訊息，並把焦點移回欄位。現在的訊息只寫著「數量錯誤。」，而且和數量欄位沒有任何關聯。改這個片段：把訊息改寫成說出原因（庫存只剩 2 本）和解法（改成 2 本以下）的句子，再讓數量欄位用 `aria-describedby` 指向這段訊息。頁面的 CSS 與指令稿是固定的，你只改 HTML；`aria-invalid` 交給指令稿。',
  hints: [
    '在 `<input>` 上加 `aria-describedby="qty-error"`：值寫錯誤訊息那一段的 `id`。',
    '檢查會找訊息裡的兩段字：原因要寫出「只剩 2 本」，解法要寫出「2 本以下」，例如「這本書剛剛被買走幾本，目前只剩 2 本。請把數量改成 2 本以下。」',
    '不要自己在 HTML 裡寫 `aria-invalid`：欄位有沒有錯，要等指令稿在送出時檢查。',
  ],
  explanation: '參考解答：數量欄位加上 `aria-describedby="qty-error"`，訊息改成「這本書剛剛被買走幾本，目前只剩 2 本。請把數量改成 2 本以下。」原本的「數量錯誤。」沒有原因也沒有解法：讀者不知道 3 本哪裡錯，可能以為是系統壞了。改寫後，原因說出發生了什麼（庫存變了，不是讀者填錯），解法說出接下來怎麼做。`aria-describedby` 把訊息和欄位連起來：欄位的名稱仍然是 `<label for="qty">` 給的「數量」，訊息是名稱之外的說明。這裡先用原生的 HTML：名稱由 `<label>` 提供，不另外加 `aria-label`；HTML 沒有把一段說明連到欄位的原生屬性，才用 ARIA。`aria-invalid` 是狀態，由指令稿在檢查之後設定；改用 `aria-labelledby` 會把訊息變成欄位的名稱，「數量」就不見了。其他合理的做法：在訊息旁加一個「改成 2 本」的按鈕，讓讀者一按就修好；或在數量欄位旁直接標出「最多 2 本」，先預防這個錯誤。檢查只確認訊息裡有那幾個字、屬性寫對了，不保證每位讀者都看得懂，也不代表螢幕閱讀器實際的念法，那要實際試。',
  fixed: { css: CART_CSS, js: CART_JS },
  starter: { html: cartFragment(QTY_INPUT, '數量錯誤。') },
  solution: { html: cartFragment(QTY_DESCRIBED, QTY_MESSAGE) },
  steps: [
    { check: 'attr', selector: '#qty', name: 'aria-invalid', match: 'absent', label: QTY_NOT_YET },
    { check: 'attr', selector: '#qty', name: 'aria-describedby', value: 'qty-error', label: QTY_DESCRIBEDBY },
    { do: 'submit', selector: '#cart-form' },
    { check: 'attr', selector: '#qty', name: 'aria-invalid', value: 'true', label: '按「前往結帳」之後，頁面的指令稿把數量欄位標成有錯（`aria-invalid="true"`）' },
    { check: 'text', selector: '#qty-error', text: '只剩 2 本', match: 'includes', label: QTY_CAUSE },
    { check: 'text', selector: '#qty-error', text: '2 本以下', match: 'includes', label: QTY_FIX },
  ],
  mistakes: [
    { files: { html: cartFragment('<input id="qty" name="qty" type="number" min="1" value="3" aria-describedby="qty-error" aria-invalid="true">', QTY_MESSAGE) }, fails: QTY_NOT_YET,
      why: '自己在欄位上寫了 `aria-invalid="true"`：頁面一打開，讀者還沒送出，欄位就被說成有錯。這個狀態要交給指令稿在送出、檢查之後設定。' },
    { files: { html: cartFragment('<input id="qty" name="qty" type="number" min="1" value="3" aria-labelledby="qty-error">', QTY_MESSAGE) }, fails: QTY_DESCRIBEDBY,
      why: '用了 `aria-labelledby`：它把錯誤訊息變成欄位的名稱，「數量」這個名稱就被取代了。名稱之外的說明要用 `aria-describedby`。' },
    { files: { html: cartFragment(QTY_DESCRIBED, '請把數量改成 2 本以下。') }, fails: QTY_CAUSE,
      why: '只有解法：讀者知道要改成 2 本以下，卻不知道為什麼，可能以為是每人限購，或是系統壞了。加上原因：庫存只剩 2 本。' },
    { files: { html: cartFragment(QTY_DESCRIBED, '這本書目前只剩 2 本。') }, fails: QTY_FIX,
      why: '只有原因：讀者知道庫存不夠，但接下來要改數量、等到貨，還是整本移除？說出一個可以照著做的動作。' },
  ],
  design: { mode: 'advanced', edit: 'html' },
};

// ---- case analysis ----------------------------------------------------------------------------------------------------
/** CA2: this lesson's decision table (a teaching model, not an industry rule), queried by the first case exercise. */
const safeguards: CaseScenario = {
  id: 'ixd04-safeguards', title: '預防與補救：選擇保護方式',
  description: '島嶼書店的設計小組替每一個「做錯了會有損失」的地方選擇保護方式，依據是下面的決策表。這張表是本課整理的教學模型，不是業界規定。小組的原則是：讀者還在填寫、送出前都能改的地方，用預防：選錯了代價低的，替讀者先選好常見的預設值；代價高的不要替讀者猜，改用限制讓無效的值進不來。已經做了、但能完整復原的操作，不論代價高低，都直接做並提供復原，不每次都問。不能復原的操作，代價高的先確認一次，說出後果；代價低的直接做就好，問得太頻繁，讀者會養成不看就按「確定」的習慣。',
  decisionTables: [{
    id: 'safeguards', title: '預防與補救（本課的決策表）',
    conditions: [
      { id: 'rev', label: '做錯了能不能挽回', values: ['送出前都能改', '能完整復原', '不能復原'] },
      { id: 'cost', label: '做錯的代價', values: ['低', '高'] },
    ],
    actions: [
      { id: 'default', label: '預設值' }, { id: 'limit', label: '限制' }, { id: 'undo', label: '復原' },
      { id: 'confirm', label: '確認' }, { id: 'plain', label: '不另外處理' },
    ],
    rules: [
      { id: 'R1', when: { rev: '送出前都能改', cost: '低' }, then: ['default'] },
      { id: 'R2', when: { rev: '送出前都能改', cost: '高' }, then: ['limit'] },
      { id: 'R3', when: { rev: '能完整復原' }, then: ['undo'] },
      { id: 'R4', when: { rev: '不能復原', cost: '高' }, then: ['confirm'] },
      { id: 'R5', when: { rev: '不能復原', cost: '低' }, then: ['plain'] },
    ],
  }],
};

/** CA1 classify: eight messages by this lesson's two rules (a cause the reader understands; a fix they can follow). */
const messages: CaseScenario = {
  id: 'ixd04-messages', title: '讀者回報的八則錯誤訊息',
  description: '島嶼書店的客服整理了讀者截圖回報的八則錯誤訊息，每一則都寫出它出現在哪一頁。訊息都是示意的。',
  cards: [
    { id: 'm-signup', text: '註冊頁，按「建立帳號」之後：「輸入錯誤。」' },
    { id: 'm-qty', text: '購物車的數量欄：「請把數量改成 2 本以下。」' },
    { id: 'm-zip', text: '收件資料頁：「郵遞區號和地址的縣市對不起來。」' },
    { id: 'm-stock', text: '購物車的數量欄：「這本書目前只剩 2 本。請把數量改成 2 本以下，或按『到貨通知我』。」' },
    { id: 'm-code', text: '付款頁，按「確認付款」之後：「錯誤代碼 E-17：請求無效。」' },
    { id: 'm-pay', text: '付款頁：「請改用信用卡或超商付款。」' },
    { id: 'm-transfer', text: '付款頁：「轉帳付款正在維護，預計下午 2 點恢復。請改用信用卡付款，或稍後再回來結帳。」' },
    { id: 'm-coupon', text: '購物車的優惠碼欄：「這組優惠碼已在 11 月 30 日到期。」' },
  ],
};
const MESSAGE_ANSWER: Record<string, string> = {
  'm-signup': 'none', 'm-qty': 'fix', 'm-zip': 'cause', 'm-stock': 'both',
  'm-code': 'none', 'm-pay': 'fix', 'm-transfer': 'both', 'm-coupon': 'cause',
};

// ---- the lesson -------------------------------------------------------------------------------------------------------
export const IXD04: LessonContent = {
  lessonId: 'IXD04',
  motivation: '島嶼書店的結帳頁上，讀者把郵遞區號少打一碼，按下「送出訂單」，只看到一行淡紅色的「輸入錯誤」；購物車裡的「移除」一按，書就不見了，想要回來只能重新搜尋；已付款的訂單，「取消訂單」一按就取消，沒有任何提醒。人一定會出錯，好的互動讓錯誤少發生、發生時看得出來、看得懂怎麼修，做錯的事也收得回來。這一課從錯誤預防（error prevention）出發：用限制與預設值讓錯的值進不來，依操作能不能挽回、做錯的代價有多高，決定要先確認還是提供復原，再把讓人困惑的錯誤訊息改寫成說出原因與解法的指引。',
  sections: [
    {
      id: 'ixd04-prevent', title: '先預防：限制與預設值',
      blocks: [
        { type: 'p', text: '錯誤常常不是因為人不小心，而是介面讓錯誤容易發生。錯誤大致有兩種，這個分法常被歸給設計研究者諾曼（Don Norman）：操作失誤（slip）是知道要做什麼，手卻做錯了，例如想按「－」卻按到「＋」、郵遞區號少打一碼；理解錯誤（mistake）是對情況的理解本身就錯了，例如以為「移除」只是把書移到「下次再買」。失誤靠限制與看得見的結果減少；理解錯誤要靠讓系統的行為和讀者的理解一致。' },
        { type: 'p', text: 'IXD01「可供性、訊號與回饋」說過，每個操作之後介面都要說出結果，出錯也是一種結果。IXD02「心智模型與一致性」說過，讀者以為會發生的事和系統真正做的事一致時，理解錯誤才會少。這一課把兩件事接到出錯的時刻：錯誤預防（error prevention）讓錯誤少發生，錯誤訊息（error message）讓發生的錯誤看得懂，復原（undo）讓做錯的事收得回來。' },
        { type: 'p', text: '限制與預設值是最便宜的預防。限制（constraint）讓無效的值進不來：數量用「＋」「－」調整，到了庫存上限「＋」就停用；郵遞區號的欄位最多只能打 3 個字，在手機上叫出數字鍵盤。預設值（default）替讀者先選好最常見、而且選錯也不吃虧的答案，例如寄送方式預設「宅配到府」。下面的結帳頁同時用了這兩種。' },
        { type: 'example', id: 'ixd04-checkout' },
        { type: 'p', text: '限制有硬有軟。硬的限制讓錯誤做不出來：停用的「＋」按不下去，也在旁邊說出原因，讀者不會以為按鈕壞了。軟的限制只是讓正確的做法比較容易：數字鍵盤上仍然能切換到其他字，所以送出時還是要檢查。預設值也有代價：讀者常常不看就接受預設，所以會讓人多花錢、多分享資料或多訂閱的選項，不應該替讀者先選好，例如加購會員並自動續訂。好的預設值是大多數人想要、選錯了也容易發現和修改的那一個。' },
      ],
    },
    {
      id: 'ixd04-visible', title: '讓錯誤看得見：送出之後的狀態',
      blocks: [
        { type: 'p', text: '限制擋不住所有錯誤：郵遞區號少打一碼，數字鍵盤也擋不住。送出之後，有錯的欄位要做到三件事：看得出是哪一個欄位、說出錯在哪裡和怎麼修、讓讀者直接回到那個欄位。UI12「元件狀態：懸停、焦點、停用、錯誤」處理錯誤狀態長什麼樣子；這一課問的是錯誤發生的那一刻，讀者怎麼找到它、怎麼回去修。' },
        { type: 'p', text: '設計練習的第一題是島嶼書店的收件資料頁。頁面的指令稿已經會在送出時檢查郵遞區號：少了一碼，就把欄位標成有錯（`aria-invalid="true"`）、顯示說出原因與解法的訊息，並把焦點移回欄位，讀者不必在頁面上找哪裡錯了。缺的是外觀：有錯的欄位只是邊框換成淡紅色，錯誤訊息也是淡紅色的小字。只靠顏色，看不清楚顏色差別的人找不到哪一格有錯；淡紅色的字在白底上也讀不清楚。' },
        { type: 'p', text: '練習裡的每一項設計檢查前面有分類標籤。A 標準：可以量測的要求，只寫出實際量到的 WCAG（Web Content Accessibility Guidelines，網頁內容無障礙指引）成功準則，例如「不只差在顏色」量的是 1.4.1，文字對比量的是 1.4.3 的 AA。B 本課規範：這一課設定的設計限制，例如有錯的欄位邊框和背景至少 3:1。C 設計指引：經驗法則。按下之後的屬性、焦點在哪裡這類檢查沒有分類標籤：它們是頁面的事實，或本站簡化的規則，說明會寫清楚是哪一種。' },
        { type: 'callout', tone: 'note', title: '紅色是額外的線索', text: '紅色在許多介面裡代表錯誤，是有用的線索，但它不能是唯一的線索。加粗的邊框、⚠ 圖示與一句說明，在灰階畫面上、在強光下、對看不清楚顏色差別的人，都還看得出來。' },
      ],
    },
    {
      id: 'ixd04-wording', title: '錯誤訊息：說出原因，也說出解法',
      blocks: [
        { type: 'p', text: '錯誤訊息（error message）是錯誤發生之後，介面和讀者之間的對話。本課判斷錯誤訊息的規則有兩條：說出原因，也就是哪一個值、哪一件事出了問題，讀者看得懂；說出解法，也就是讀者接下來可以照著做的具體動作。「輸入錯誤」兩者都沒有；錯誤代碼只對工程師有意義；「請重新輸入」聽起來像解法，卻沒有說要改成什麼。' },
        { type: 'table', head: ['讓人困惑的訊息', '缺什麼', '改寫成可以照著做的指引'], rows: [
          ['輸入錯誤。', '原因與解法都沒有', '電子郵件少了「@」。請寫成 reader@example.com 這樣的格式。'],
          ['系統發生錯誤（代碼 502）。', '原因與解法都沒有：代碼只對工程師有意義', '書店的伺服器暫時沒有回應，購物車裡的書都還在。請過幾分鐘再按一次「送出訂單」。'],
          ['請重新輸入。', '只有模糊的解法，沒有原因', '這組優惠碼只能用在 NT$ 500 以上的訂單。再加 NT$ 80 就能使用，或先移除優惠碼結帳。'],
          ['你輸入的格式不正確！', '原因含糊，還帶著責怪的語氣', '生日請照「年／月／日」填寫，例如 1998/05/20。'],
        ] },
        { type: 'p', text: '好的錯誤訊息還有幾個習慣：用讀者的話，不用系統的代碼；說事情，不責怪人；不要把讀者已經填好的資料清掉；可以的話，旁邊直接提供修好的方法，例如「到貨通知我」的按鈕。個案分析練習的第二題，用下面八則島嶼書店的錯誤訊息，練習分出它們說出了原因、解法，還是兩者都有。' },
        { type: 'example', id: 'ixd04-messages' },
        { type: 'p', text: '訊息寫好了，還要和欄位連在一起。用眼睛看的人，看到訊息就在欄位下方；用螢幕閱讀器的人移到欄位上時，取得的是欄位的名稱與狀態，不一定會讀到旁邊那一段文字。設計練習的第三題就是這件事：你要改購物車頁的 HTML 片段，把「數量錯誤。」改寫成說出原因與解法的訊息，並用 `aria-describedby` 把訊息和數量欄位連起來。' },
        { type: 'p', text: '改 HTML 時先用原生的做法：欄位的名稱已經由 `<label for="qty">` 提供，不需要再加 `aria-label`；HTML 沒有原生的屬性能把一段說明連到欄位，這裡才用 ARIA 的 `aria-describedby`。欄位現在是否有錯（`aria-invalid`）是檢查之後才知道的狀態，要由頁面的指令稿在送出時設定，不能寫死在 HTML 裡。表單本身的結構，例如欄位的順序、什麼時候檢查、訊息放在哪裡，是本島下一課的主題；這一課只看訊息說了什麼、和欄位有沒有連起來。' },
      ],
    },
    {
      id: 'ixd04-confirm-undo', title: '確認還是復原：本課的決策表',
      blocks: [
        { type: 'p', text: '有些錯誤擋不掉：讀者真的按了「移除」，而且大多數時候是真的想移除，只是偶爾按錯。這時有兩種保護：確認（confirmation）是做之前先問一次；復原是直接做，之後讓讀者收回。兩者都有代價。確認多了一個步驟，問得太頻繁，讀者會養成不看就按「確定」的習慣，真正重要的那一次也一起按掉；復原需要系統把做過的事保留一段時間，而且有些事根本收不回來，例如已經退回的款項。' },
        { type: 'p', text: '選哪一種，本課用兩個問題來決定：做錯了能不能挽回，以及做錯的代價有多高。下面的決策表把常見的經驗法則整理成本課的教學模型；個案分析練習的第一題，用這張表替一個新的操作選擇保護方式。' },
        { type: 'example', id: 'ixd04-safeguards' },
        { type: 'p', text: '依這張表，購物車的「移除」能完整復原，就直接移除、提供「復原」，不必每次都問；取消已付款的訂單不能復原、代價又高，才值得停下來確認。確認的對話框要說出後果，按鈕要寫出動作本身，而不是「確定」與「取消」：在取消訂單的對話框裡，「取消」兩個字到底是取消訂單，還是取消這次操作？' },
        { type: 'example', id: 'ixd04-cancel' },
        { type: 'p', text: '這個對話框把三件事說清楚：要做的是什麼（取消訂單 A1024）、後果是什麼（退款要 7 個工作天、不能恢復），以及兩個選擇各會怎樣（「保留訂單」與「取消這筆訂單」）。打開時焦點放在「保留訂單」：比較安全的選擇在最容易按到的地方，急著按 Enter 的人不會誤取消。範例的 name 與 focus 檢查是本站簡化的規則，不是螢幕閱讀器實際念出的內容。' },
        { type: 'callout', tone: 'note', title: '這張決策表是教學模型', text: '決策表是本課整理的經驗法則（設計指引），不是規定。實務上常有其他合理的選擇：能復原的操作如果一次影響很多東西，例如清空整個購物車，有些團隊會同時提供確認與復原；不能復原而且代價非常高的操作，例如刪除整個帳號，可以要求輸入帳號名稱才能繼續，比一般的確認更強。練習的答案以這張表為準，解說會列出其他說得通的做法。' },
      ],
    },
    {
      id: 'ixd04-undo', title: '復原：讓操作收得回來',
      blocks: [
        { type: 'p', text: '復原的設計有三個重點。第一，操作立刻生效，讀者馬上看到結果：書從購物車消失。第二，「復原」出現在操作的地方附近，說出剛剛做了什麼（「已從購物車移除《燈塔看守人》」），而且看得到、按得到。第三，按下「復原」，一切回到原來的樣子：書回到原來的位置，數量也不變。' },
        { type: 'p', text: '用鍵盤的人還有一件事：按下「移除」之後，那個按鈕和它所在的那一行都消失了，焦點如果留在原地，等於掉回頁面的開頭。島嶼書店的購物車把焦點移到「復原」，按下「復原」之後，再把焦點還給原來那一行的「移除」。焦點移到哪裡，也要看得見。' },
        { type: 'p', text: '設計練習的第二題：「復原」在深色的提示列上，文字是中藍色，焦點外框只有 1px，而且是深藍色，在深色的提示列上幾乎看不見。檢查先按第二本書的「移除」，確認書真的移除、焦點到了「復原」；接著強制「復原」進入鍵盤焦點的狀態（:focus-visible），量外框的粗細與對比、文字的對比；最後按「復原」，確認書回來了。' },
        { type: 'p', text: '真實的產品常讓提示列在幾秒後自動消失。這有代價：讀得慢、或正在用螢幕閱讀器的人，可能來不及按「復原」。比較穩妥的做法是讓提示列留到讀者做下一件事，或在別的地方也能找回剛移除的書，例如「最近移除」的清單。本課的練習頁讓提示列一直留著。' },
      ],
    },
    {
      id: 'ixd04-limits', title: '檢查能確認的，和要觀察的',
      blocks: [
        { type: 'p', text: '這一課的頁面檢查確認的是幾件確定的事：送出之後欄位真的被標成有錯、焦點回到欄位、錯誤的樣子不只靠顏色、訊息的文字讀得清楚、訊息和欄位用 `aria-describedby` 連起來、按下「復原」書真的回來。它們是好的錯誤處理的必要條件，不是證明。' },
        { type: 'callout', tone: 'warning', title: '檢查看得到字，看不出意思', text: '錯誤訊息的檢查只確認訊息裡有沒有某幾個字，例如「只剩 2 本」與「2 本以下」：寫出這幾個字，句子仍然可能讓人看不懂；換一種同樣清楚的說法，反而可能不通過。檢查通過不代表頁面符合 WCAG，更不代表讀者一定會注意到訊息、照著修好。訊息看不看得懂、讀者在對話框裡會不會按對按鈕，要找真的使用者試，看他們出錯之後做了什麼。' },
        { type: 'p', text: '在找人試之前，自己可以先這樣走一遍：' },
        { type: 'list', items: [
          '故意犯錯：每個欄位都填一次錯的值、空白與太長的值，看每一則訊息是否說出原因與解法。',
          '只用鍵盤送出表單：出錯之後，焦點到了哪裡？按 Tab 能回到有錯的欄位嗎？',
          '把畫面調成灰階：有錯的欄位還找得到嗎？',
          '每一個刪除、移除與取消，問一次：按錯了，收得回來嗎？收不回來的，有先說出後果嗎？',
        ] },
      ],
    },
  ],
  examples: [],
  exercises: [],
  quiz: [
    {
      id: 'ixd04-q1', prompt: '讀者想把數量從 2 本改成 1 本，手指卻按到旁邊的「＋」，數量變成 3 本。依本課的分法，這是哪一種錯誤？比較直接的預防是什麼？',
      options: [
        '理解錯誤（mistake）：讀者誤解了按鈕的意思，要重寫按鈕的說明文字',
        '操作失誤（slip）：讀者知道要做什麼，只是按錯了；用限制減少它，並讓結果看得見、改得回去',
        '不算錯誤：是讀者不夠小心，介面不需要處理',
        '理解錯誤（mistake）：在購物車上方加一段完整的操作說明，請讀者先讀過',
      ],
      answer: 1,
      explanation: '讀者知道要減少一本，手卻按到「＋」：目標是對的，執行出了差錯，這是操作失誤（slip）。失誤靠限制與看得見的結果減少：按鈕夠大、間隔夠寬、到了庫存上限就停用，數量一改就顯示出來，按錯了按一下「－」就改回來。理解錯誤是對情況的理解錯了，說明文字對失誤幫助不大；把錯推給讀者不小心，也不會讓錯誤變少。',
    },
    {
      id: 'ixd04-q2', prompt: '島嶼書店的結帳頁要設定幾個預設值。依本課，下面哪一個「不應該」替讀者先選好？',
      options: [
        '寄送方式預設「宅配到府」',
        '數量預設 1 本',
        '發票預設「電子發票」，可以改成紙本',
        '加購「書店會員年費、到期自動續訂」預設勾選',
      ],
      answer: 3,
      explanation: '讀者常常不看就接受預設值，所以預設值應該是大多數人想要、選錯了也容易發現和修改的那一個。宅配、1 本與電子發票都符合：選錯了會在結帳頁上看到，也改得了。預設勾選加購會員並自動續訂，會讓不注意的人多花錢，而且要到扣款時才發現；這種選項要讓讀者自己選。',
    },
    {
      id: 'ixd04-q3', prompt: '購物車的「移除」要怎麼保護？依本課的決策表，下面哪一個最合適？',
      options: [
        '直接移除，提示列說出移除了哪一本並提供「復原」，按下就回到原位',
        '每次移除前都跳出「確定要移除嗎？」',
        '移除之後不提供任何收回的方法，讀者要重新搜尋',
        '把「移除」藏到第二層選單，讓人不容易按到',
      ],
      answer: 0,
      explanation: '移除購物車裡的一本書能完整復原：書和數量都還在系統裡，放回原位就好。依本課的決策表，能復原的操作直接做、提供復原。每次都問一次，讀者很快就會不看就按「確定」；不提供收回的方法，按錯的人要重新找書；把按鈕藏起來，連有意移除的人也找不到。其他合理的選擇：一次移除很多本時，也可以同時確認。',
    },
    {
      id: 'ixd04-q4', prompt: '取消已付款的訂單不能復原，所以要先確認。確認對話框的兩個按鈕，下面哪一組最好？',
      options: [
        '「確定」與「取消」',
        '「是」與「否」',
        '「取消這筆訂單」與「保留訂單」',
        '只有一個「我知道了」',
      ],
      answer: 2,
      explanation: '在「要取消訂單嗎？」的對話框裡，「取消」可能是取消訂單，也可能是取消這次操作；「是」「否」要回頭讀問題才知道各會怎樣。按鈕直接寫出動作，「取消這筆訂單」與「保留訂單」，不讀問題也知道按下去會發生什麼。只有「我知道了」等於沒有選擇，那不是確認，而是通知。',
    },
    {
      id: 'ixd04-q5', prompt: '讀者在郵遞區號填了「9501」，結帳頁顯示「格式錯誤」。下面哪一個改寫最符合本課說的錯誤訊息？',
      options: [
        '格式錯誤，請重新輸入。',
        '錯誤代碼 ZIP-02：郵遞區號驗證失敗。',
        '郵遞區號要是 3 碼數字，你填了 4 碼。請刪掉多的一碼，例如 950。',
        '你輸入的郵遞區號不正確！',
      ],
      answer: 2,
      explanation: '本課的錯誤訊息要說出原因與解法。「要是 3 碼數字，你填了 4 碼」說出原因，「請刪掉多的一碼，例如 950」是可以照著做的解法。「請重新輸入」沒說要改成什麼；錯誤代碼只對工程師有意義；「不正確！」沒有原因也沒有解法，還帶著責怪的語氣。',
    },
    {
      id: 'ixd04-q6', prompt: '購物車的數量欄下方有一段錯誤訊息 `<p id="qty-error">`。為什麼要在欄位加上 `aria-describedby="qty-error"`？',
      options: [
        '讓錯誤訊息變成紅色',
        '讓欄位和這段訊息關聯起來：輔助科技在欄位上，除了名稱，也能取得這段說明',
        '讓欄位在送出時自動檢查數量',
        '讓錯誤訊息取代 `<label>`，成為欄位的名稱',
      ],
      answer: 1,
      explanation: '`aria-describedby` 指向一段說明的 id，讓輔助科技在欄位上取得名稱之外的說明，例如錯誤訊息；它不改外觀，也不做檢查。欄位的名稱仍然由 `<label for>` 提供；會取代名稱的是 `aria-labelledby`，把錯誤訊息當成名稱，欄位就叫不出「數量」了。',
    },
    {
      id: 'ixd04-q7', prompt: '設計練習的第三題裡，為什麼不直接在 HTML 的數量欄位上寫 `aria-invalid="true"`？',
      options: [
        '`aria-invalid` 只能寫在 `<form>` 上，不能寫在欄位上',
        '瀏覽器會忽略直接寫在 HTML 裡的 ARIA 屬性',
        '寫了之後，欄位就不能再輸入任何文字',
        '有沒有錯要等送出檢查後才知道；寫死的話，還沒填錯就被說成有錯',
      ],
      answer: 3,
      explanation: '`aria-invalid` 說的是欄位現在的狀態：有錯或沒錯。狀態要跟著事實改變，所以由頁面的指令稿在送出、檢查之後設定，讀者改正之後再改回 false。寫死在 HTML 裡，讀者一打開頁面，欄位就被說成有錯。`aria-invalid` 本來就寫在欄位上，瀏覽器也不會忽略它，它也不會讓欄位不能輸入。',
    },
    {
      id: 'ixd04-q8', prompt: '設計練習第一題的檢查「有錯的郵遞區號和沒有錯的收件人，不只差在顏色（WCAG 1.4.1）」通過了。它代表什麼？',
      options: [
        '有錯的欄位和沒有錯的欄位之間，除了顏色，至少還有一項不靠顏色的差別，例如邊框的粗細',
        '整個結帳頁已經符合 WCAG',
        '每一位讀者都會注意到有錯的欄位，並且修好它',
        '錯誤訊息的文字和背景的對比達到 AA',
      ],
      answer: 0,
      explanation: 'distinct 檢查加上「不只靠顏色」時，比較兩個欄位畫出來的樣子，要求至少一項差別不是顏色，例如邊框的粗細，這對應 WCAG 1.4.1。文字對比是另一項檢查（1.4.3）。通過一項檢查不代表整頁符合 WCAG，也不能保證讀者會注意到、修好它，那要找人試。',
    },
  ],
  webCode: {
    modes: ['beginner', 'intermediate', 'advanced'],
    examples: [checkout, cancel],
    exercises: [errorState, undoBar, messageMarkup],
  },
  cases: {
    scenarios: [safeguards, messages],
    exercises: [
      {
        id: 'ixd04-x-safeguard', kind: 'choice', scenario: 'ixd04-safeguards', title: '清空購物車：選哪一種保護',
        statement: '依本課的決策表，替一個新的操作選擇保護方式。情況：島嶼書店要在購物車加上「清空購物車」按鈕。有些讀者的購物車放了十幾本慢慢挑出來的書，清空之後要一本一本重新找；系統會把清掉的書保留 30 分鐘，按一下就能全部放回原位。先判斷這個情況在決策表兩個條件上的值，再查表。',
        query: { query: 'rule', table: 'safeguards', when: { rev: '能完整復原', cost: '高' } },
        options: [
          { value: 'default', label: '預設值：先替讀者選好' },
          { value: 'limit', label: '限制：只讓有效的值進來' },
          { value: 'undo', label: '復原：直接做，之後能收回' },
          { value: 'confirm', label: '確認：先問一次再做' },
          { value: 'plain', label: '不另外處理：直接做' },
        ],
        hints: [
          '先問第一個條件：清空之後收得回來嗎？能全部放回原位，就是「能完整復原」。',
          '代價高會改變結果嗎？看看「能完整復原」那一條規則，有沒有寫代價。',
        ],
        explanation: '清空之後 30 分鐘內能全部放回原位，是「能完整復原」；十幾本慢慢挑出來的書，做錯的代價高。決策表的 R3 不論代價都是「復原」：直接清空，提示列說出清空了幾本書，並提供「復原」。代價高時的直覺是先問一次，但問得太頻繁，讀者會習慣不看就按「確定」；能完整復原時，讓不小心的人收得回來，比讓每一個有意清空的人多按一次更好。其他合理的選擇：清空一次影響十幾本書，有些團隊會同時提供確認與復原；如果保留的時間很短，或讀者常在另一台裝置上繼續購物、看不到復原的提示，先確認也說得通。限制與預設值處理的是送出前的填寫，不適用於這個操作。',
        mistakes: [
          { answer: { choice: '3' }, rule: 'choice.wrong', why: '看到代價高就想先問一次：但這個操作能完整復原。依本課的決策表，能復原的操作直接做、提供復原，確認留給收不回來的事；問得太頻繁，讀者會養成不看就按的習慣。' },
          { answer: { choice: '4' }, rule: 'choice.wrong', why: '只看到「能放回原位」，就以為什麼都不用做：放得回去，前提是讀者看得到「復原」。直接清空卻不說出結果、不提供復原，系統保留的 30 分鐘就沒有人用得到。' },
          { answer: { choice: '1' }, rule: 'choice.wrong', why: '限制是讓無效的值進不來，用在讀者還在填寫的時候；「清空購物車」是讀者有意按下的有效操作，沒有可以擋下的無效值。' },
        ],
      },
      {
        id: 'ixd04-x-messages', kind: 'classify', scenario: 'ixd04-messages', title: '八則錯誤訊息：說出了原因，還是解法',
        statement: '依本課判斷錯誤訊息的兩條規則，把八則訊息分到四類。原因：說出哪一個值、哪一件事出了問題，讀者看得懂；解法：說出讀者接下來可以照著做的具體動作。「請重新輸入」「請洽客服」這類沒有說要怎麼改的句子，不算解法；錯誤代碼與系統內部的說法，不算原因。',
        items: Object.keys(MESSAGE_ANSWER),
        categories: [
          { id: 'cause', label: '只說出原因' },
          { id: 'fix', label: '只說出解法' },
          { id: 'both', label: '原因與解法都有' },
          { id: 'none', label: '原因與解法都沒有' },
        ],
        answer: MESSAGE_ANSWER,
        hints: [
          '每一則訊息分兩半看：有沒有一句說出「什麼出了問題」？有沒有一句說出「接下來做什麼」？',
          '「請求無效」「輸入錯誤」說的是系統的狀態，不是讀者看得懂的原因。',
          '只有解法的訊息讀起來也很清楚，但讀者不知道為什麼要這樣做。',
        ],
        explanation: '原因與解法都沒有：「輸入錯誤」沒說哪一格錯、錯在哪；「錯誤代碼 E-17：請求無效」用的是系統的話。只說出原因：郵遞區號和縣市對不起來、優惠碼已到期，讀者知道出了什麼問題，卻要自己想下一步。只說出解法：「請把數量改成 2 本以下」「請改用信用卡或超商付款」可以照著做，但讀者不知道為什麼，可能以為是系統壞了，下一次也不知道怎麼避免。兩者都有：只剩 2 本加上改數量或到貨通知；轉帳維護到下午 2 點加上改用信用卡或稍後再來。這個分法依本課的兩條規則，是為了有共同的依據；一則訊息讀者看不看得懂，還要找人試。也有其他說得通的看法：只有原因的訊息，如果旁邊的按鈕已經提供解法（例如優惠碼旁就有「移除」），整體仍然可以照著做。',
        mistakes: [
          { answer: { ...MESSAGE_ANSWER, 'm-qty': 'both' }, rule: 'classify.category', why: '「請把數量改成 2 本以下」是很清楚的解法，就以為原因也說了；但為什麼要改？讀者不知道是庫存不夠，還是每人限購，可能以為是系統壞了。' },
          { answer: { ...MESSAGE_ANSWER, 'm-code': 'cause' }, rule: 'classify.category', why: '「請求無效」看起來像原因，但它說的是系統內部的事，讀者不知道自己哪裡做錯、哪一個值有問題；錯誤代碼只對工程師有意義。' },
          { answer: { ...MESSAGE_ANSWER, 'm-coupon': 'both' }, rule: 'classify.category', why: '「已到期」說出了原因，讀者也猜得到這組不能用了；但接下來能做什麼，例如移除優惠碼結帳、或去看還能用的優惠，訊息沒有說。' },
        ],
      },
    ],
  },
};
