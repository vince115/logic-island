import type { CaseExercise, CaseScenario } from '@/lib/case/types';
import { designExercise } from '@/lib/webcode/controls';
import type { WebExample, WebExercise } from '@/lib/webcode/lesson';
import type { LessonContent } from '../schema';

/*
 * IXD08 無障礙原則：POUR 與 WCAG (IXD-1b). Case-analysis first: its IXD_SHAPES row is ['case-analysis', 'web-code'] with
 * stages CA1, CA2, W1, W5, W15, W16, W18 and modes beginner and advanced (D1). The running example is 島嶼書店's cart and
 * checkout seen through POUR. Case part: ten walkthrough findings classified into WCAG's four principles (CA1 classify;
 * a finding that fails criteria under two principles accepts both, since an item has one category); WCAG's conformance
 * rule, a target level requiring the criteria at or below it, as a decision table over a table of fourteen criteria whose
 * numbers and levels are WCAG's (CA2, two rules blanked); and this lesson's fix-order model (three tiers: blocks the task
 * with no other way, makes it harder, the rest; a teaching model, not WCAG's) as a partial order (CA1 order). Pages: one
 * observed checkout page (W5 name and role, W1 key then click: an image without alt and an icon-only button without a
 * name, a clickable div that ignores Enter); a beginner panel exercise on an order list whose status is a coloured dot
 * only (after a click the page's script changes one order's state; distinct nonColor A, WCAG 1.4.1; contrast A, 1.4.3);
 * an advanced exercise on the cart fragment's markup (W18c: icon buttons get a visible name plus visually-hidden book
 * titles from the fixed CSS, the clickable div becomes a native button; name and role are W5 checks with no category,
 * then Tab and Enter, which the fixed script answers through the click a native button gets). Contrast is UI10's and is
 * only cited; keyboard and screen-reader scenarios, focus order and skip links are left to a later lesson. The text never
 * says a page conforms: checks find problems, passing them is not proof.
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

/** A trash-can icon; aria-hidden, so it gives its button no name. */
const ICON = '<svg class="icon" viewBox="0 0 16 16" aria-hidden="true"><path d="M3 4h10M6 4V2h4v2M4 4l1 10h6l1-10" fill="none" stroke="currentColor" stroke-width="1.5"></path></svg>';

// ---- web-code: the checkout page (example, observe only) ----------------------------------------------------------
const COVER = 'data:image/svg+xml,%3Csvg xmlns=\'http://www.w3.org/2000/svg\' width=\'40\' height=\'56\'%3E%3Crect width=\'40\' height=\'56\' fill=\'%232f6b4f\'/%3E%3C/svg%3E';
const CHECKOUT_HTML = String.raw`<!DOCTYPE html>
<html lang="zh-Hant">
<head>
  <title>結帳｜島嶼書店</title>
  <style>
    body { margin: 0; padding: 16px; font-family: sans-serif; color: #1d2b42; background-color: #ffffff; }
    h1 { margin: 0 0 12px; font-size: 20px; }
    .line { display: flex; align-items: center; gap: 12px; max-width: 420px; padding: 8px 0; border-bottom: 1px solid #d5dbe3; }
    .line .book { flex: 1; }
    .remove { padding: 6px; border: 1px solid #6b7280; border-radius: 6px; background-color: #ffffff; color: #1d2b42; cursor: pointer; }
    .icon { display: block; width: 16px; height: 16px; }
    .field { margin: 12px 0; }
    .field label { display: block; margin-bottom: 4px; }
    .required { color: #b3261e; }
    .field input { padding: 6px; border: 1px solid #6b7280; font-size: 16px; }
    .pay { display: inline-block; padding: 8px 16px; border-radius: 6px; background-color: #1e5bb8; color: #ffffff; cursor: pointer; }
    .status { margin: 12px 0 0; font-size: 14px; color: #4a5568; }
  </style>
</head>
<body>
  <h1>結帳</h1>
  <div class="line">
    <img class="cover" src="${COVER}" width="40" height="56">
    <span class="book">海風的筆記・NT$ 320</span>
    <button class="remove" type="button">${ICON}</button>
  </div>
  <div class="field">
    <label class="required" for="phone">手機號碼</label>
    <input id="phone" type="tel">
  </div>
  <div id="pay" class="pay">前往付款</div>
  <p id="status" class="status" role="status"></p>
</body>
</html>`;

const CHECKOUT_JS = String.raw`// 示意：「前往付款」是一個 div，指令稿只聽滑鼠的點擊（click）
const status = document.getElementById('status');
document.getElementById('pay').addEventListener('click', function () {
  status.textContent = '（示意）前往付款頁。';
});
document.querySelector('.remove').addEventListener('click', function () {
  status.textContent = '已從購物車移除《海風的筆記》。';
});`;

const checkoutPage: WebExample = {
  id: 'ixd08-checkout', title: '結帳頁：換一種方式操作',
  description: '島嶼書店結帳頁的一部分：購物車裡的一本書、一個必填的手機號碼欄位，和「前往付款」。用滑鼠操作，每樣東西都正常：封面顯示出來，垃圾桶圖示就在書旁邊，按「前往付款」也會前進。下面的檢查換成輔助科技與鍵盤的角度：讀出每個元素的無障礙名稱與角色，再分別用鍵盤的 Enter 和滑鼠按「前往付款」。另外注意手機號碼的欄位名稱：它是必填，但畫面上只用紅色表示。',
  files: { html: CHECKOUT_HTML, js: CHECKOUT_JS },
  observe: [
    { check: 'name', selector: '.cover', text: '', label: '封面圖片沒有 alt，它的無障礙名稱是空的（本站簡化的規則，不是螢幕閱讀器的輸出）' },
    { check: 'name', selector: '.remove', text: '', label: '只有垃圾桶圖示的按鈕沒有無障礙名稱：圖示標了 `aria-hidden="true"`，按鈕裡也沒有文字（本站簡化的規則）' },
    { check: 'role', selector: '#pay', role: 'generic', label: '「前往付款」是一個 `div`，角色是 generic，不是 button（本站簡化的規則）' },
    { do: 'key', selector: '#pay', key: 'Enter' },
    { check: 'text', selector: '#status', text: '', label: '在「前往付款」上按 Enter，狀態列仍是空的：它不回應鍵盤' },
    { do: 'click', selector: '#pay' },
    { check: 'text', selector: '#status', text: '前往付款頁', match: 'includes', label: '用滑鼠按「前往付款」，狀態列寫出「（示意）前往付款頁。」：只有點擊有用' },
  ],
};

// ---- web-code: order status by colour alone (beginner panel exercise) --------------------------------------------
const dotted = (n: number, book: string, kind: string, text: string) =>
  `    <li id="order-${n}"><span class="order">訂單 100${n}・${book}</span><span class="status status-${kind}"><span class="dot" aria-hidden="true">●</span><span class="status-text">${text}</span></span></li>`;

const ORDERS = page('我的訂單', `    body { margin: 0; padding: 16px; font-family: sans-serif; color: #1d2b42; background-color: #ffffff; }
    h1 { margin: 0 0 8px; font-size: 20px; }
    .legend { margin: 0 0 12px; font-size: 14px; color: #4a5568; }
    .orders { max-width: 420px; margin: 0 0 12px; padding: 0; list-style: none; }
    .orders li { display: flex; flex-wrap: wrap; justify-content: space-between; gap: 8px; padding: 8px 0; border-bottom: 1px solid #d5dbe3; }
    .status { font-size: 15px; }
    .status-text { display: var(--status-text); margin-left: 4px; }
    .status-shipped { color: var(--shipped-color); }
    .status-processing { color: var(--processing-color); }
    .status-failed { color: var(--failed-color); }
    .refresh { padding: 6px 12px; border: 1px solid #1e5bb8; border-radius: 6px; background-color: #ffffff; color: #1e5bb8; font-family: inherit; font-size: 15px; cursor: pointer; }
    .note { margin: 8px 0 0; font-size: 14px; color: #4a5568; }`, `  <h1>我的訂單</h1>
  <p class="legend">圖例：<span class="status-shipped">●</span> 已出貨　<span class="status-processing">●</span> 處理中　<span class="status-failed">●</span> 付款失敗</p>
  <ul class="orders">
${dotted(1, '海風的筆記', 'shipped', '已出貨')}
${dotted(2, '島上的植物圖鑑', 'processing', '處理中')}
${dotted(3, '燈塔看守人', 'processing', '處理中')}
${dotted(4, '潮間帶散步', 'failed', '付款失敗')}
  </ul>
  <button id="refresh" class="refresh" type="button">重新整理狀態</button>
  <p class="note" role="status"></p>`, `    // 重新整理：第二筆訂單從「處理中」變成「已出貨」；指令稿改的是 class 與狀態文字
    document.getElementById('refresh').addEventListener('click', () => {
      const status = document.querySelector('#order-2 .status');
      status.classList.replace('status-processing', 'status-shipped');
      status.querySelector('.status-text').textContent = '已出貨';
      document.querySelector('.note').textContent = '訂單狀態已更新。';
    });`);

/** How a status is drawn: its colours, weight and border, its text (shown or not) and any icon. */
const STATUS_LOOK = ['color', 'background-color', 'font-weight', 'border-top-style', ':text', ':icons'];
const STATUS_TEXT = '按「重新整理狀態」，頁面的指令稿把第二筆訂單的狀態改成「已出貨」（行為是頁面自己的）';
const STATUS_DISTINCT = '已出貨、處理中、付款失敗三種狀態看得出差別，而且不只差在顏色（WCAG 1.4.1）';
const STATUS_CONTRAST = '每一筆訂單的狀態在白底上達到 WCAG 1.4.3 的 AA';

const statusExercise = designExercise({
  id: 'ixd08-x-status', title: '訂單追蹤：狀態不只靠顏色',
  statement: '島嶼書店「我的訂單」頁用一個色點表示每筆訂單的狀態：綠色是已出貨、橘色是處理中、紅色是付款失敗。設計稿把色點旁的狀態文字藏起來了，只在上方留一個圖例。按「重新整理狀態」，第二筆訂單從處理中變成已出貨，畫面上的改變只有色點的顏色。用四個控制項修好它：讓每筆訂單有顏色以外的線索，並把三個狀態的顏色調到在白底上清楚可讀。這些控制項設的是頁面的設計值（例如 `--status-text`），頁面的樣式用 `var(--status-text)` 讀它們。只要操作控制項，不需要寫 CSS；頁面的 HTML 與指令稿是固定的。',
  hints: [
    '狀態文字已經在頁面裡，只是被隱藏了：先把它顯示出來，每筆訂單就有了顏色以外的線索。',
    '文字顯示之後，它的顏色就是狀態的顏色：淺綠與橘色在白底上太淡。試試同色系但更深的顏色，例如 #1e7a3c、#a15c00、#b3261e。',
    '紅色 #e53935 看起來夠深，但在白底上大約只有 4.2:1，還不到一般文字的 4.5:1。',
  ],
  explanation: '參考解答：顯示狀態文字，已出貨用 #1e7a3c（在白底上約 5.4:1）、處理中用 #a15c00（約 5.2:1）、付款失敗用 #b3261e（約 6.5:1）。原本的頁面有兩個問題。第一，狀態只靠顏色：看不清楚顏色差別的人、在強光下看手機的人，可能分不出綠點和橘點；按下「重新整理狀態」之後，狀態的改變也只有顏色在變。IXD01 說過狀態的改變要看得見，這裡再加一個條件：不能只靠顏色看得見。顯示狀態文字之後，每一筆訂單都有顏色以外的線索，這是 WCAG 1.4.1 量的事（A）。圖例還在，但它只解釋顏色的意思，要分出每一筆是哪個狀態，仍然得分辨顏色，所以不能代替每一筆旁邊的文字。第二，文字的顏色要清楚可讀：狀態文字是一般大小的文字，要達到 1.4.3 的 AA（4.5:1）；怎麼從顏色算出對比，是 UI10「對比與可讀性：WCAG 對比」的內容。顏色本身並沒有被拿掉：它仍然可以幫看得出顏色的人掃過一整排訂單，只是不再是唯一的線索。其他做法也說得通：在色點旁加上不同的圖示（例如 ✓、⏳、✕）或形狀，也會通過不只靠顏色的檢查；文字最直接，因為不用先學圖示的意思。這幾項檢查通過，只代表這三種狀態的顏色與線索沒有找到問題，頁面其他地方仍要另外檢查。',
  fixed: { html: ORDERS },
  design: {
    mode: 'beginner',
    controls: [
      { id: 'status-text', label: '狀態文字（--status-text）', target: { variable: '--status-text' }, input: 'keyword', values: ['none', 'inline'], names: ['不顯示：只有色點', '顯示狀態文字'] },
      { id: 'shipped-color', label: '已出貨的顏色（--shipped-color）', target: { variable: '--shipped-color' }, input: 'color' },
      { id: 'processing-color', label: '處理中的顏色（--processing-color）', target: { variable: '--processing-color' }, input: 'color' },
      { id: 'failed-color', label: '付款失敗的顏色（--failed-color）', target: { variable: '--failed-color' }, input: 'color' },
    ],
    initial: { 'status-text': 'none', 'shipped-color': '#4caf50', 'processing-color': '#f5a623', 'failed-color': '#e53935' },
  },
  solution: { 'status-text': 'inline', 'shipped-color': '#1e7a3c', 'processing-color': '#a15c00', 'failed-color': '#b3261e' },
  steps: [
    { do: 'click', selector: '#refresh' },
    { check: 'text', selector: '#order-2 .status-text', text: '已出貨', label: STATUS_TEXT },
    { check: 'distinct', category: 'A', selectors: ['#order-2 .status', '#order-3 .status', '#order-4 .status'], properties: STATUS_LOOK, nonColor: true, label: STATUS_DISTINCT },
    { check: 'contrast', category: 'A', selector: '.status', every: true, label: STATUS_CONTRAST },
  ],
  mistakes: [
    { state: { 'shipped-color': '#1e7a3c', 'processing-color': '#a15c00', 'failed-color': '#b3261e' }, fails: STATUS_DISTINCT,
      why: '三個顏色都調深了，對比也夠，但狀態文字還是藏著：三種狀態仍然只差在顏色。看不清楚顏色差別的人，可能分不出第二筆訂單是不是已經出貨。' },
    { state: { 'status-text': 'inline' }, fails: STATUS_CONTRAST,
      why: '狀態文字顯示了，顏色卻沒有改：淺綠 #4caf50 與橘色 #f5a623 在白底上只有約 2.8:1 與 2.0:1，有了文字，文字本身卻不容易讀。' },
    { state: { 'status-text': 'inline', 'shipped-color': '#1e7a3c', 'processing-color': '#a15c00' }, fails: STATUS_CONTRAST,
      why: '綠與橘都調深了，紅色 #e53935 卻留著：它看起來夠深，在白底上卻約只有 4.2:1，差一點才到一般文字的 4.5:1。對比要算，不要用看的。' },
  ],
});

// ---- web-code: the cart fragment's markup (advanced, W18c) -------------------------------------------------------
const CART_CSS = `body {
  margin: 0;
  padding: 16px;
  font-family: sans-serif;
  color: #1d2b42;
  background-color: #ffffff;
}
h1 {
  margin: 0 0 12px;
  font-size: 20px;
}
.cart {
  max-width: 420px;
  margin: 0 0 12px;
  padding: 0;
  list-style: none;
}
.cart li {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 8px;
  padding: 8px 0;
  border-bottom: 1px solid #d5dbe3;
}
.remove {
  position: relative;
  display: inline-flex;
  align-items: center;
  gap: 4px;
  padding: 6px 10px;
  border: 1px solid #6b7280;
  border-radius: 6px;
  background-color: #ffffff;
  color: #1d2b42;
  font-family: inherit;
  font-size: 15px;
  cursor: pointer;
}
.icon {
  width: 16px;
  height: 16px;
}
/* 移出畫面，但輔助科技仍讀得到 */
.visually-hidden {
  position: absolute;
  width: 1px;
  height: 1px;
  margin: -1px;
  padding: 0;
  overflow: hidden;
  clip: rect(0 0 0 0);
  white-space: nowrap;
  border: 0;
}
.total {
  margin: 0 0 12px;
}
.pay {
  display: inline-block;
  padding: 8px 16px;
  border: 0;
  border-radius: 6px;
  background-color: #1e5bb8;
  color: #ffffff;
  font-family: inherit;
  font-size: 16px;
  cursor: pointer;
}
.status {
  margin: 12px 0 0;
  font-size: 14px;
  color: #4a5568;
}`;

const CART_JS = `// 移除：按下按鈕，那一本書離開購物車，狀態列說出結果
const status = document.getElementById('status');
[['remove-1', '海風的筆記'], ['remove-2', '島上的植物圖鑑']].forEach(([id, title]) => {
  const button = document.getElementById(id);
  button.addEventListener('click', () => {
    button.closest('li').remove();
    status.textContent = '已從購物車移除《' + title + '》。';
  });
});
// 前往付款：只聽點擊（click）。原生的 button 被按下 Enter 或空白鍵時，瀏覽器也會送出 click
document.getElementById('pay').addEventListener('click', () => {
  status.textContent = '（示意）前往付款頁。';
});`;

const removeButton = (n: number, inner: string, attrs = '') => `<button id="remove-${n}" class="remove" type="button"${attrs}>
      ${ICON}${inner}
    </button>`;
const cart = (remove1: string, remove2: string, pay: string) => `<h1>購物車</h1>
<ul class="cart">
  <li>
    <span>海風的筆記・NT$ 320</span>
    ${remove1}
  </li>
  <li>
    <span>島上的植物圖鑑・NT$ 450</span>
    ${remove2}
  </li>
</ul>
<p class="total">合計 NT$ 770</p>
${pay}
<p id="status" class="status" role="status"></p>
`;
const NAMED_1 = removeButton(1, '移除<span class="visually-hidden">《海風的筆記》</span>');
const NAMED_2 = removeButton(2, '移除<span class="visually-hidden">《島上的植物圖鑑》</span>');
const PAY_DIV = '<div id="pay" class="pay">前往付款</div>';
const PAY_BUTTON = '<button id="pay" class="pay" type="button">前往付款</button>';

const REMOVE_NAME = '每個「移除」按鈕的無障礙名稱都有「移除」（本站簡化的規則，不是螢幕閱讀器的輸出）';
const REMOVE_WHICH = '第二個「移除」按鈕的名稱說出書名「島上的植物圖鑑」（本站簡化的規則）';
const PAY_ROLE = '「前往付款」的角色是 button（本站簡化的規則）';
const PAY_FOCUS = '從頁首按三次 Tab，焦點停在「前往付款」';
const PAY_ENTER = '在「前往付款」上按 Enter，頁面的指令稿寫出「（示意）前往付款頁。」';

const markupExercise: WebExercise = {
  id: 'ixd08-x-markup', title: '購物車：圖示按鈕的名稱與原生按鈕',
  statement: '購物車片段有兩個問題。兩個「移除」按鈕只有垃圾桶圖示（圖示標了 `aria-hidden="true"`），沒有無障礙名稱；「前往付款」是一個 `div`，頁面的指令稿只聽滑鼠的點擊。修改 `index.html` 的標記：讓兩個「移除」按鈕都有名稱，而且聽得出移除的是哪一本書；把「前往付款」換成原生的按鈕，保留 `id="pay"` 與 `class="pay"`，樣式與指令稿才找得到它。頁面的 CSS 已經準備好 `visually-hidden` 這個 class：套上它的文字會移出畫面，輔助科技仍讀得到。CSS 與指令稿是固定的，不能修改。名稱與角色的檢查是本站簡化的規則，不是螢幕閱讀器的輸出。',
  hints: [
    '看得到的文字最直接：在 `</svg>` 後面加上「移除」。要說出是哪一本書、又不想讓按鈕變長，可以再加 `<span class="visually-hidden">《海風的筆記》</span>`。',
    '把 `<div id="pay" class="pay">前往付款</div>` 換成 `<button id="pay" class="pay" type="button">前往付款</button>`：`id` 與 `class` 要留著。',
    '`hidden` 屬性會把文字對每個人都藏起來，輔助科技也讀不到；兩個按鈕都寫 `aria-label="移除"`，聽起來就一模一樣。',
  ],
  explanation: '參考解答：兩個「移除」按鈕在圖示後面加上看得到的「移除」，再用 `visually-hidden` 補上書名；「前往付款」換成 `<button id="pay" class="pay" type="button">`。名稱：螢幕閱讀器讀的是元素的名稱與角色，不是它的外觀。只有圖示的按鈕，名稱是空的，聽到的只是「按鈕」；購物車有兩本書時，兩個都叫「移除」也分不出是哪一本，所以名稱要帶書名。看得到的「移除」不只幫輔助科技：垃圾桶圖示可能被理解成「刪除」或「清空」，文字把意思寫明，不必從圖示猜；用語音操作的人也能直接說出畫面上的字。另一個說得通的做法是 `aria-label="移除《海風的筆記》"`：它會成為名稱，但畫面上看不到，而且會取代按鈕裡原有的文字，所以要確定它包含畫面上看得到的字。原生按鈕：`button` 本來就有 button 的角色、在 Tab 的順序裡，被按下 Enter 或空白鍵時瀏覽器會送出 click，所以只聽 click 的指令稿也回應了鍵盤。`div` 加上 `role="button"` 與 `tabindex="0"` 只補了角色和 Tab，按 Enter 仍然沒有反應，還得自己寫按鍵的處理；這正是 ARIA 的第一條使用規則的理由：能用原生的 HTML 元素，就不要用 ARIA 改造別的元素。這些檢查通過，只代表本站簡化的規則算出的名稱與角色是對的；不同的螢幕閱讀器念法不同，要用輔助科技實際試過。',
  fixed: { css: CART_CSS, js: CART_JS },
  starter: { html: cart(removeButton(1, ''), removeButton(2, ''), PAY_DIV) },
  solution: { html: cart(NAMED_1, NAMED_2, PAY_BUTTON) },
  steps: [
    { check: 'name', selector: '.remove', text: '移除', match: 'includes', every: true, label: REMOVE_NAME },
    { check: 'name', selector: '#remove-2', text: '島上的植物圖鑑', match: 'includes', label: REMOVE_WHICH },
    { check: 'role', selector: '#pay', role: 'button', label: PAY_ROLE },
    { do: 'tab' },
    { do: 'tab' },
    { do: 'tab' },
    { check: 'focus', selector: '#pay', label: PAY_FOCUS },
    { do: 'key', selector: '#pay', key: 'Enter' },
    { check: 'text', selector: '#status', text: '前往付款頁', match: 'includes', label: PAY_ENTER },
  ],
  mistakes: [
    { files: { html: cart(NAMED_1, NAMED_2, '<div id="pay" class="pay" role="button" tabindex="0">前往付款</div>') }, fails: PAY_ENTER,
      why: '保留 `div`，加上 `role="button"` 與 `tabindex="0"`：角色對了，Tab 也停得到，但按 Enter 沒有反應。`div` 不會把按鍵變成 click，只聽 click 的指令稿就收不到；換成原生的 `button`，這件事由瀏覽器處理。' },
    { files: { html: cart(removeButton(1, '', ' aria-label="移除"'), removeButton(2, '', ' aria-label="移除"'), PAY_BUTTON) }, fails: REMOVE_WHICH,
      why: '兩個按鈕都寫 `aria-label="移除"`：每個按鈕都有名稱了，但聽起來一模一樣，用螢幕閱讀器的人不知道哪一個會移除哪一本書。名稱要帶出書名。' },
    { files: { html: cart(removeButton(1, '<span hidden>移除《海風的筆記》</span>'), removeButton(2, '<span hidden>移除《島上的植物圖鑑》</span>'), PAY_BUTTON) }, fails: REMOVE_NAME,
      why: '用 `hidden` 把文字藏起來：`hidden` 對每個人都藏，輔助科技也讀不到，按鈕的名稱仍然是空的。只想從畫面上移開、仍要讓輔助科技讀到，要用 `visually-hidden` 這個 class。' },
    { files: { html: cart(NAMED_1, NAMED_2, '<a id="pay" class="pay">前往付款</a>') }, fails: PAY_ROLE,
      why: '換成沒有 `href` 的 `a`：它看起來像連結，但沒有 `href` 的 `a` 沒有連結的角色，Tab 也停不到。「前往付款」在這裡是執行一個動作，用 `button`。' },
  ],
  design: { mode: 'advanced', edit: 'html' },
};

// ---- case-analysis: scenarios ---------------------------------------------------------------------------------------
/** CA1 classify: ten findings of a walkthrough of the cart and checkout. */
const walkthrough: CaseScenario = {
  id: 'ixd08-walkthrough', title: '結帳走查：十個問題',
  description: '設計小組把島嶼書店的購物車與結帳各走了三遍：用滑鼠、只用鍵盤、開著螢幕閱讀器；也把畫面轉成灰階、關掉聲音各看一次。下面是記下的十個問題。頁面與紀錄都是示意的。',
  cards: [
    { id: 'c-cover', text: '購物車裡每本書的封面圖片都沒有替代文字（`alt`）：螢幕閱讀器唸到圖片時，聽不出是哪一本書的封面。' },
    { id: 'c-required', text: '結帳表單的必填欄位，只把欄位名稱印成紅色，沒有「必填」兩個字或其他記號。' },
    { id: 'c-pay', text: '「前往付款」是一個只回應滑鼠點擊的 `div`：只用鍵盤的人按 Tab 停不到它，按 Enter 也沒有反應。' },
    { id: 'c-remove', text: '購物車的「移除」按鈕只有一個垃圾桶圖示，沒有文字也沒有名稱：螢幕閱讀器只唸出「按鈕」。' },
    { id: 'c-timer', text: '結帳頁有 60 秒倒數，時間到就清空購物車，沒有辦法延長或關掉。' },
    { id: 'c-address', text: '地址填錯時，只有欄位的外框變紅，沒有文字說明哪裡錯、要怎麼改。' },
    { id: 'c-pickup', text: '在「配送方式」選單選了「超商取貨」，頁面沒有先說明，立刻換到另一頁去選門市。' },
    { id: 'c-focus', text: '用 Tab 在結帳頁移動時，看不出現在停在哪裡：頁面的樣式拿掉了焦點的外框。' },
    { id: 'c-agree', text: '「我同意購物條款」的勾選框是用 `div` 和圖片做的：滑鼠和鍵盤都勾得到，但輔助科技讀不出它是勾選框，也讀不出有沒有勾。' },
    { id: 'c-sound', text: '付款成功時只響一聲「叮」，畫面上沒有任何文字或圖示說明結果。' },
  ],
};

/** CA2: fourteen of WCAG's success criteria with their levels, and WCAG's conformance rule as a decision table. */
const levels: CaseScenario = {
  id: 'ixd08-levels', title: 'WCAG 的等級與常見的成功準則',
  description: '下表摘錄 WCAG 的十四條成功準則。編號的第一個數字是它所屬的原則（1 可感知、2 可操作、3 可理解、4 穩健），等級 A、AA、AAA 是 WCAG 訂的。下面的決策表把 WCAG 的符合性規則寫成表：準則的等級與這次檢查的目標等級，決定這條準則是不是目標要求的。這是 WCAG 的規則，不是本課自訂的；表中的「？」要在練習中補完。',
  tables: [{
    id: 'criteria', title: '常見的成功準則（摘錄）', head: ['編號', '準則', '大意', '等級'],
    rows: [
      ['1.1.1', '非文字內容（Non-text Content）', '圖片、圖示按鈕等非文字內容，有作用相同的替代文字', 'A'],
      ['1.2.2', '字幕：預錄（Captions (Prerecorded)）', '預錄的影片有字幕', 'A'],
      ['1.4.1', '色彩的使用（Use of Color）', '顏色不是傳達資訊、提示動作或區分元素的唯一視覺線索', 'A'],
      ['1.4.3', '對比：最低（Contrast (Minimum)）', '文字對比至少 4.5:1，大型文字至少 3:1（有例外）', 'AA'],
      ['1.4.6', '對比：加強（Contrast (Enhanced)）', '文字對比至少 7:1，大型文字至少 4.5:1（有例外）', 'AAA'],
      ['1.4.11', '非文字對比（Non-text Contrast）', '辨認控制項與狀態所需的邊界、記號，以及理解內容所需的圖形，和相鄰的顏色至少 3:1', 'AA'],
      ['2.1.1', '鍵盤（Keyboard）', '所有功能都能用鍵盤操作，不要求每個按鍵的特定時間（有例外）', 'A'],
      ['2.1.3', '鍵盤：無例外（Keyboard (No Exception)）', '所有功能都能用鍵盤操作，沒有例外', 'AAA'],
      ['2.2.1', '可調整時間（Timing Adjustable）', '有時間限制時，使用者能關掉、調整或延長它（有例外）', 'A'],
      ['2.4.7', '焦點可見（Focus Visible）', '用鍵盤操作時，看得到焦點在哪裡', 'AA'],
      ['3.2.2', '輸入時（On Input）', '改變一個欄位或選項，不會自動造成情境改變，除非事先說明', 'A'],
      ['3.3.1', '錯誤識別（Error Identification）', '自動偵測到輸入錯誤時，指出錯在哪一項，並用文字描述錯誤', 'A'],
      ['3.3.3', '錯誤建議（Error Suggestion）', '偵測到錯誤、又知道怎麼改時，提供修正建議（有例外）', 'AA'],
      ['4.1.2', '名稱、角色、值（Name, Role, Value）', '介面元件的名稱與角色可以被程式判斷，狀態與值的改變輔助科技讀得到', 'A'],
    ],
  }],
  decisionTables: [{
    id: 'levels', title: '目標等級要求哪些準則（WCAG 的符合性規則）',
    conditions: [
      { id: 'level', label: '準則的等級', values: ['A', 'AA', 'AAA'] },
      { id: 'target', label: '這次檢查的目標等級', values: ['A', 'AA', 'AAA'] },
    ],
    actions: [{ id: 'required', label: '目標要求它' }, { id: 'beyond', label: '超出這次的目標' }],
    rules: [
      { id: 'R1', when: { level: 'A' }, then: ['required'] },
      { id: 'R2', when: { level: 'AA', target: 'A' }, then: ['beyond'] },
      { id: 'R3', when: { level: 'AA', target: 'AA' }, then: ['required'] },
      { id: 'R4', when: { level: 'AA', target: 'AAA' }, then: ['required'] },
      { id: 'R5', when: { level: 'AAA', target: 'A' }, then: ['beyond'] },
      { id: 'R6', when: { level: 'AAA', target: 'AA' }, then: ['beyond'] },
      { id: 'R7', when: { level: 'AAA', target: 'AAA' }, then: ['required'] },
    ],
  }],
};

/** CA1 order: six findings and this lesson's fix-order model (a teaching model, not WCAG's). */
const priority: CaseScenario = {
  id: 'ixd08-priority', title: '先修哪一個：六個問題',
  description: '走查之後，小組這一週只修得完一部分，要排出六個問題的修正順序。本課的修正順序模型（教學模型，不是 WCAG 的規定）分三級。第一級：擋住任務，而且沒有其他方法完成，有人會因此買不到書。第二級：讓任務變難或容易出錯，但仍有方法完成。第三級：其他問題。先修第一級，再修第二級，最後第三級；同一級之間不分先後。判斷級別時，看的是這個問題在這個畫面上擋住了誰、擋住了什麼，不是準則的等級。',
  cards: [
    { id: 'p-footer', text: '頁尾「關於我們」連結的文字對比約 4.0:1，未達 1.4.3 的 AA（4.5:1）；這個連結和購物、結帳無關。' },
    { id: 'p-remove', text: '購物車的「移除」圖示按鈕沒有名稱：用螢幕閱讀器的人聽到兩個「按鈕」，要一個一個試才知道哪個移除哪本書；把數量改成 0 也能移除。' },
    { id: 'p-cover', text: '書籍頁的封面圖片沒有 `alt`，但圖片旁邊就是書名與作者的文字。' },
    { id: 'p-pay', text: '「前往付款」是只回應滑鼠點擊的 `div`：只用鍵盤的人無法前往付款，頁面上也沒有其他付款的入口。' },
    { id: 'p-address', text: '地址填錯時只有欄位外框變紅：看不出顏色差別的人要逐欄猜哪裡錯，但猜對之後仍能送出。' },
    { id: 'p-timer', text: '結帳頁 60 秒倒數，時間到就清空購物車，不能延長：需要較多時間填表的人，每次都在填完前被清空。' },
  ],
};

// ---- case-analysis: exercises ---------------------------------------------------------------------------------------
const POUR: Record<string, string> = {
  'c-cover': 'perceive', 'c-required': 'perceive', 'c-pay': 'operate', 'c-remove': 'robust', 'c-timer': 'operate',
  'c-address': 'understand', 'c-pickup': 'understand', 'c-focus': 'operate', 'c-agree': 'robust', 'c-sound': 'perceive',
};
const pourExercise: CaseExercise = {
  id: 'ixd08-x-pour', kind: 'classify', scenario: 'ixd08-walkthrough', title: '把走查的問題歸到 POUR',
  statement: '依 WCAG 的四個原則，把十個問題各歸到一個原則。判斷時問：這個問題卡在哪一步？感知不到（看不到、聽不到），操作不了（按不到、來不及），看不懂（不知道錯在哪、畫面突然變了），還是輔助科技讀不出來（名稱、角色、狀態）？有幾個問題同時違反兩個原則下的準則，這時兩個答案都算對，解說會說明。',
  items: ['c-pay', 'c-sound', 'c-agree', 'c-cover', 'c-pickup', 'c-focus', 'c-remove', 'c-timer', 'c-required', 'c-address'],
  categories: [
    { id: 'perceive', label: '可感知（P）' }, { id: 'operate', label: '可操作（O）' },
    { id: 'understand', label: '可理解（U）' }, { id: 'robust', label: '穩健（R）' },
  ],
  answer: POUR,
  accept: { 'c-required': ['understand'], 'c-pay': ['robust'], 'c-remove': ['perceive'], 'c-address': ['perceive'] },
  hints: [
    '焦點外框被拿掉，看起來是「看不到」的問題；但它讓誰沒辦法做什麼？想想只用鍵盤操作的人。',
    '自製的勾選框，滑鼠和鍵盤都勾得到：剩下的問題是誰讀不出它的角色與狀態？',
    '選了選項，頁面就自己換到別處：這是按不到，還是出乎預期、看不懂發生了什麼？',
  ],
  explanation: '可感知：封面沒有替代文字（1.1.1）、必填只用紅色表示（1.4.1）、付款結果只有聲音，這些資訊有人感知不到。可操作：「前往付款」用鍵盤按不到（2.1.1）、60 秒倒數不能延長（2.2.1）、焦點外框被拿掉（2.4.7）。焦點外框是「看得到」的事，但這條準則的目的是讓用鍵盤操作的人知道自己正在操作哪裡，所以 WCAG 把它放在可操作原則下。可理解：地址錯誤沒有文字說明（3.3.1）、選了選項頁面就換到別處（3.2.2）。穩健：自製的勾選框讀不出角色與狀態、圖示按鈕沒有名稱（4.1.2）。四個問題兩個答案都算對：必填只用紅色，也缺少看得懂的說明（3.3.2 標籤或說明，可理解）；「前往付款」的 `div` 也沒有按鈕的角色（4.1.2，穩健）；圖示按鈕沒有名稱，也是缺少非文字內容的替代文字（1.1.1，可感知）；地址錯誤只有紅框，也是只靠顏色（1.4.1，可感知）。歸類是為了不漏掉檢查的角度：一個問題落在兩個原則，修的時候兩邊都要顧到。',
  mistakes: [
    { answer: { ...POUR, 'c-focus': 'perceive' }, rule: 'classify.category', why: '看到「看不出停在哪裡」就歸到可感知：焦點外框的目的是讓用鍵盤操作的人知道自己在操作哪裡，WCAG 把焦點可見（2.4.7）放在可操作原則下。' },
    { answer: { ...POUR, 'c-pickup': 'operate' }, rule: 'classify.category', why: '「選了選項」是一個操作，但選單本身操作得了；問題是選了之後頁面出乎預期地換到別處，這是可理解（3.2.2 輸入時）。' },
    { answer: { ...POUR, 'c-agree': 'operate' }, rule: 'classify.category', why: '自製的勾選框用滑鼠和鍵盤都勾得到，操作沒有問題；問題是輔助科技讀不出它是勾選框、有沒有勾，這是穩健（4.1.2）。' },
  ],
};

const LEVEL_ACTIONS = ['required', 'beyond'];
/** One rule of the decision-table exercise as a learner fills it: its two conditions and the one action it picks. */
const fill = (rule: string, level: string, target: string, action: string): Record<string, string> => ({
  [`${rule}.level`]: level, [`${rule}.target`]: target,
  ...Object.fromEntries(LEVEL_ACTIONS.map(a => [`${rule}.${a}`, a === action ? 'yes' : 'no'])),
});
const levelsExercise: CaseExercise = {
  id: 'ixd08-x-levels', kind: 'decision-table', scenario: 'ixd08-levels', table: 'levels', title: '補完 WCAG 等級的決策表',
  statement: '「目標等級要求哪些準則」把 WCAG 的符合性規則寫成表，只寫好了 R2～R5 與 R7。依 WCAG 的規則（不是本課自訂的）補完 R1 與 R6 的條件與動作（條件選「－」表示不論這個條件是什麼），讓表涵蓋九種組合、沒有矛盾，而且每種組合的結果都對。',
  blanks: [{ rule: 'R1' }, { rule: 'R6' }],
  hints: [
    'A 的準則在哪些目標等級裡會被要求？如果三個目標都要，條件「這次檢查的目標等級」可以選「－」。',
    'AAA 的準則只有在目標是 AAA 時才被要求；目標是 AA 時呢？',
  ],
  explanation: 'R1 是「準則的等級 A、不論目標」→ 目標要求它；R6 是「AAA、目標 AA」→ 超出這次的目標。等級是累加的：目標是 AA，表示 A 與 AA 的每一條準則都要滿足；目標是 AAA，三個等級的準則都要。展開之後，R1 涵蓋三種組合，其餘六條各一種，合起來剛好九種。這張表只說明「要求哪些準則」，WCAG 的符合性還有其他條件：要以整個頁面來看，一個流程（例如結帳）的每一頁都要達到。很多組織把 AA 當作目標；WCAG 也說明，不建議把整個網站都要求到 AAA，因為有些內容無法滿足部分 AAA 的準則。超出目標的準則仍然可以自願採用，例如能做到的地方讓文字對比達到 1.4.6 的 7:1。',
  mistakes: [
    { answer: { ...fill('R1', 'A', 'A', 'required'), ...fill('R6', 'AAA', 'AA', 'beyond') }, rule: 'decision.incomplete', why: '以為 A 的準則只屬於目標 A：「A、目標 AA」與「A、目標 AAA」就查不到任何規則。等級是累加的，A 的準則在每一個目標裡都要。' },
    { answer: { ...fill('R1', 'A', '-', 'required'), ...fill('R6', 'AAA', 'AA', 'required') }, rule: 'decision.differs', why: '把 AAA 的準則算進目標 AA：AA 包含 A 與 AA，不包含 AAA。AAA 的準則可以自願採用，但不是目標 AA 要求的。' },
    { answer: { ...fill('R1', '-', '-', 'required'), ...fill('R6', 'AAA', 'AA', 'beyond') }, rule: 'decision.contradiction', why: 'R1 的兩個條件都不看：每一種組合都落在 R1，例如「AA、目標 A」同時是 R1 的「要求」與 R2 的「超出目標」，同一條準則查到兩種結果。' },
  ],
};

const priorityExercise: CaseExercise = {
  id: 'ixd08-x-priority', kind: 'order', scenario: 'ixd08-priority', title: '排出六個問題的修正順序',
  statement: '依本課的修正順序模型，把六個問題排成修正的順序，最先修的放最前面。先判斷每個問題是第幾級：它是不是擋住了任務？有沒有其他方法完成？同一級之間的先後不檢查。',
  items: ['p-footer', 'p-remove', 'p-cover', 'p-pay', 'p-address', 'p-timer'],
  before: [
    ['p-pay', 'p-address'], ['p-pay', 'p-remove'], ['p-timer', 'p-address'], ['p-timer', 'p-remove'],
    ['p-address', 'p-footer'], ['p-address', 'p-cover'], ['p-remove', 'p-footer'], ['p-remove', 'p-cover'],
  ],
  hints: [
    '先找第一級：哪些問題會讓某些人買不到書，而且沒有其他方法完成？',
    '地址錯誤只有紅框、「移除」沒有名稱：任務變難了，但還有方法完成嗎？',
    '封面沒有 `alt` 是等級 A，頁尾的對比是 AA：等級說的是目標要求什麼，不是這個問題有多嚴重。',
  ],
  explanation: '第一級是「前往付款」與 60 秒倒數：只用鍵盤的人到不了付款，需要較多時間的人每次都被清空購物車，兩者都沒有其他方法完成結帳。第二級是地址錯誤只有紅框與「移除」沒有名稱：要猜、要一個一個試，但仍能完成。第三級是頁尾連結的對比與封面的 `alt`：封面旁邊就有書名，連結和購物無關。注意封面沒有 `alt` 違反的是等級 A 的 1.1.1，卻排在最後；倒數違反的 2.2.1 也是 A，卻排在最前面：WCAG 的等級是準則的分類，不是某個問題在某個畫面上的嚴重程度。第三級仍然要修：目標是 AA 時，頁尾的對比也在範圍內；封面旁已有書名，可以加上空的 `alt=""` 讓輔助科技略過它。這是本課的教學模型，其他排法也說得通：頁尾的對比只要改一行 CSS，有些團隊會順手先修；同一個元件上的問題（例如結帳頁的倒數與地址錯誤）一起修，可以少測一輪；有合約或法規期限的項目，可能要先處理；使用次數多的頁面，同一級裡可以排前面。',
  mistakes: [
    { answer: { order: 'p-footer,p-pay,p-timer,p-address,p-remove,p-cover' }, rule: 'order.before', why: '先修最容易修的頁尾對比：容易修的可以順手做，但不該排在擋住任務的問題前面，也不該排在讓任務變難的問題前面。' },
    { answer: { order: 'p-pay,p-remove,p-timer,p-address,p-footer,p-cover' }, rule: 'order.before', why: '把「移除」沒有名稱排在倒數前面：沒有名稱的按鈕讓任務變難，但還能把數量改成 0；倒數會讓需要較多時間的人每次都買不到書，沒有其他方法。' },
  ],
};

export const IXD08: LessonContent = {
  lessonId: 'IXD08',
  motivation: '島嶼書店收到兩則讀者回饋。一位用螢幕閱讀器購物的讀者說，購物車裡有兩個只唸「按鈕」的東西，不知道按下去會怎樣；另一位只用鍵盤的讀者說，結帳到最後一步就按不下去了。設計小組用滑鼠試了好幾次，一切正常。問題不在功能壞了，而在介面只替一種操作方式設計。這一課用 WCAG 的四個原則 POUR 把一個畫面的問題分類，讀懂 A、AA、AAA 三個等級與幾條常見的準則，找出只靠顏色、只靠滑鼠或只靠聲音才能使用的地方，排出修正的順序，再動手修好其中兩個：訂單狀態與購物車的按鈕。',
  sections: [
    {
      id: 'ixd08-who', title: '無障礙是互動的一部分',
      blocks: [
        { type: 'p', text: '無障礙（accessibility）是讓不同能力、用不同方式操作的人，都能感知、操作與理解一個介面。IXD01 問的是：使用者怎麼知道可以操作，操作之後知不知道發生了什麼。這一課把同一個問題換到不同的人身上：看不到螢幕、用螢幕閱讀器（screen reader）聽介面的人；只用鍵盤，或用其他輔助科技（assistive technology）操作的人；看不清楚顏色差別的人；聽不到聲音的人；需要較多時間的人。' },
        { type: 'p', text: '這些情況不只是永久的：手臂受傷時只能用一隻手、在強光下看手機、在安靜的圖書館裡關掉聲音，任何人都可能暫時或在某個情境下遇到。為這些情況設計的互動，也可能讓其他人用得更順。' },
        { type: 'p', text: '下面是島嶼書店結帳頁的一部分。用滑鼠看，每樣東西都正常；檢查換成輔助科技與鍵盤的角度：' },
        { type: 'example', id: 'ixd08-checkout' },
        { type: 'p', text: '三個問題在畫面上都看不出來。封面沒有替代文字（alternative text），螢幕閱讀器唸不出是哪一本書；垃圾桶圖示對看得到的人是「移除」，按鈕本身卻沒有名稱；「前往付款」用滑鼠按得到，用鍵盤卻沒有反應。手機號碼是必填，畫面上卻只用紅色表示。用滑鼠測一百次也找不到這些問題：要換一種方式操作，或照著一份清單逐項檢查。下一節的 POUR 就是那份清單的骨架。' },
      ],
    },
    {
      id: 'ixd08-pour', title: 'POUR：四個原則',
      blocks: [
        { type: 'p', text: 'WCAG（Web Content Accessibility Guidelines，網頁內容無障礙指引）是 W3C 制定的一套指引。它把所有要求歸在四個原則（principle）下，取英文字首叫做 POUR：' },
        { type: 'table', head: ['原則', '問的問題', '島嶼書店的例子'], rows: [
          ['可感知（Perceivable）', '資訊與介面元件，能不能用使用者感知得到的方式呈現？', '封面有替代文字；訂單狀態不只靠顏色；付款結果不只有聲音'],
          ['可操作（Operable）', '介面元件與導覽，能不能被操作？', '「前往付款」用鍵盤也按得到；倒數可以延長；看得到焦點在哪裡'],
          ['可理解（Understandable）', '資訊與介面的操作，看不看得懂、可不可以預期？', '錯誤說明哪裡錯、怎麼改；選了選項，頁面不會突然換到別處'],
          ['穩健（Robust）', '內容能不能被各種瀏覽器與輔助科技可靠地解讀？', '按鈕有名稱與角色；自製的勾選框讀得出有沒有勾'],
        ] },
        { type: 'p', text: '用 POUR 檢查一個畫面，就是對每個元素、每一步，各問一次這四個問題：資訊有沒有人感知不到？有沒有人操作不了？有沒有人看不懂？輔助科技讀不讀得出來？穩健性（robustness）最不直覺：畫面看起來是一個勾選框，不代表輔助科技知道它是勾選框；輔助科技讀的是程式裡的名稱、角色與狀態，不是外觀。下面是設計小組走查結帳時記下的問題：' },
        { type: 'example', id: 'ixd08-walkthrough' },
        { type: 'callout', tone: 'tip', title: '一個問題可能落在兩個原則', text: '只有圖示、沒有名稱的按鈕，同時缺少非文字內容的替代文字（可感知）和元件的名稱（穩健）；只用紅框標出的錯誤，同時只靠顏色（可感知）又沒有文字說明（可理解）。歸類的目的是不漏掉檢查的角度，不是爭論它屬於哪一格：落在兩個原則的問題，修的時候兩邊都要顧到。' },
      ],
    },
    {
      id: 'ixd08-wcag', title: 'WCAG：準則與 A、AA、AAA',
      blocks: [
        { type: 'p', text: 'WCAG 有三層：原則之下是指引（guideline），指引之下是成功準則（success criterion）。成功準則是可以檢驗的要求，每條都有編號與等級。編號的三個數字依序是原則、指引與準則：1.4.3 是第 1 個原則（可感知）、第 4 條指引（可區分）的第 3 條準則（對比：最低）。' },
        { type: 'list', items: [
          'A：最基本的一級。沒有做到，某些人往往完全無法使用，例如功能只能用滑鼠操作（2.1.1）。',
          'AA：在 A 之上再加一層，例如文字對比（1.4.3）與焦點可見（2.4.7）。很多組織把 AA 當作目標。',
          'AAA：最嚴格的一級，例如加強的文字對比（1.4.6）。WCAG 自己也說明，不建議把整個網站都要求到 AAA，因為有些內容無法滿足部分 AAA 的準則。',
        ] },
        { type: 'p', text: '等級是累加的：目標是 AA，表示 A 與 AA 的每一條準則都要滿足。對比的兩條準則 1.4.3 與 1.4.6 怎麼從顏色算出比值，UI10「對比與可讀性：WCAG 對比」已經教過；這一課只需要知道它們在哪一個原則、哪一個等級。下面摘錄十四條常見的準則：' },
        { type: 'example', id: 'ixd08-levels' },
        { type: 'callout', tone: 'warning', title: '檢查通過，不能證明頁面符合 WCAG', text: 'WCAG 的符合性（conformance）要求整個頁面在目標等級的每一條準則都滿足，一個流程（例如結帳）的每一頁都要達到。一次走查、或本站的幾項檢查全部通過，只代表被檢查的那幾項沒有找到問題：很多準則量不出來，例如替代文字寫得對不對、錯誤說明看不看得懂。所以不要說一個畫面「符合 WCAG」或「無障礙」，要說檢查了什麼、找到了什麼。' },
      ],
    },
    {
      id: 'ixd08-only', title: '只靠顏色、只靠滑鼠、只靠聲音',
      blocks: [
        { type: 'p', text: '走查最常找到的一類問題，是介面只替一種感官或一種操作方式設計。檢查時對每個資訊與每個動作問：如果少了這一種，還有沒有別的方式？' },
        { type: 'table', head: ['只靠', '誰會遇到問題', '常見的修正', '相關準則'], rows: [
          ['顏色', '看不清楚顏色差別的人、在強光下看螢幕的人、把畫面轉成灰階的人', '加上文字、圖示、形狀或底線，讓顏色之外還有一個線索', '1.4.1（A）'],
          ['滑鼠', '只用鍵盤、或用其他輔助科技操作的人', '用原生的按鈕、連結與表單元件，它們本來就能用鍵盤操作', '2.1.1（A）'],
          ['聲音', '聽不到聲音的人、在安靜場所關掉聲音的人', '聲音之外也有文字或畫面上的提示；預錄的影片有字幕', '例如字幕：1.2.2（A）'],
        ] },
        { type: 'p', text: '「只靠」也發生在狀態的改變上。IXD01 說過狀態的改變要看得見；如果唯一看得見的改變是顏色，看不清楚顏色差別的人就可能看不到它。下一個練習是「我的訂單」頁：每筆訂單的狀態只用一個色點表示，按「重新整理狀態」之後，只有色點的顏色在變。你要用控制項讓狀態有顏色以外的線索，並讓狀態的文字在白底上達到 1.4.3 的 AA。' },
        { type: 'p', text: '只修好一種也不夠：把狀態文字的顏色調深，對比夠了，但狀態仍只差在顏色；顯示了文字，文字的顏色卻太淡，也讀不清楚。兩條準則各量一件事，要一起看。' },
      ],
    },
    {
      id: 'ixd08-names', title: '名稱、角色與原生元素',
      blocks: [
        { type: 'p', text: '用滑鼠的人看外觀猜一個元素能做什麼；用螢幕閱讀器的人聽到的是它的無障礙名稱（accessible name）、角色（role）與狀態。WCAG 4.1.2「名稱、角色、值」（A）要求介面元件的名稱與角色可以被程式判斷。只有圖示的按鈕，名稱是空的；用 `div` 做的按鈕，角色是 generic（沒有特別的角色），輔助科技不知道它能按。' },
        { type: 'table', head: ['給名稱的做法', '寫法', '什麼時候用'], rows: [
          ['看得到的文字', '`<button>…移除</button>`', '優先考慮：每個人看到、聽到的是同一個名稱'],
          ['只給輔助科技的文字', '`<span class="visually-hidden">《海風的筆記》</span>`', '畫面上放不下、輔助科技又需要多一點說明時，例如是哪一本書'],
          ['aria-label 屬性', '`<button aria-label="移除《海風的筆記》">`', '只有圖示、不放文字時；它會取代元素裡的文字，而且畫面上看不到'],
        ] },
        { type: 'p', text: '`hidden` 屬性不是給名稱的做法：它把元素對每個人都藏起來，輔助科技也讀不到。' },
        { type: 'p', text: '角色也最好由原生元素（native element）提供。`<button>` 本來就有 button 的角色、在 Tab 的順序裡，被按下 Enter 或空白鍵時，瀏覽器會送出和滑鼠點擊一樣的 click。`div` 加上 `role="button"` 與 `tabindex="0"`，只補上了角色與 Tab，按鍵的行為還得自己寫。這就是 ARIA 的第一條使用規則：能用原生的 HTML 元素提供需要的語意與行為，就用它，不要用 ARIA 改造別的元素。下一個練習修改購物車片段的標記：讓圖示按鈕有名稱，把「前往付款」換成原生的按鈕。' },
        { type: 'callout', tone: 'note', title: '本站的名稱與角色是簡化的規則', text: '本站的名稱與角色檢查，依照簡化過的計算規則讀出名稱與角色，不是螢幕閱讀器的輸出：不同的螢幕閱讀器與瀏覽器念法不同，真正的使用情況要用輔助科技實際試過。這一課只談原則與標記；ARIA 的狀態屬性與焦點管理的實作，在網頁群島的 WEB13「語意 HTML 與 ARIA 的無障礙實作」。' },
      ],
    },
    {
      id: 'ixd08-fix-order', title: '找到問題之後：先修哪一個',
      blocks: [
        { type: 'p', text: '走查的結果是一張問題清單，時間卻總是不夠。WCAG 的等級不是排序的答案：等級是準則的分類，說的是目標要求哪些準則，不是某個問題在某個畫面上有多嚴重。同樣違反 1.1.1，沒有 `alt` 的「付款」圖示按鈕可能讓用螢幕閱讀器的人無法結帳，旁邊已有書名的封面卻幾乎不影響任務。' },
        { type: 'p', text: '本課用一個三級的修正順序模型（教學模型，不是 WCAG 的規定）：' },
        { type: 'list', items: [
          '第一級：擋住任務，而且沒有其他方法完成。例如只能用滑鼠的「前往付款」、不能延長的倒數。',
          '第二級：讓任務變難或容易出錯，但仍有方法完成。例如只用紅框標出的錯誤、要一個一個試的圖示按鈕。',
          '第三級：其他問題。例如和任務無關的頁尾連結對比不足。目標是 AA 時，它們一樣要修，只是排在後面。',
        ] },
        { type: 'example', id: 'ixd08-priority' },
        { type: 'p', text: '模型之外還有其他合理的考量：只要改一行就能修好的問題，可以順手先修；同一個元件上的問題一起修，可以少測一輪；有期限的項目要先處理；使用次數多的頁面，同一級裡可以排前面。重要的是說得出排序的理由。' },
        { type: 'p', text: '找問題本身也分兩種。自動檢查工具量得到的，多半是有明確規則的部分，例如對比、缺少 `alt`、按鈕沒有名稱；替代文字寫得對不對、錯誤說明看不看得懂、倒數對誰太短，要靠人來判斷。最可靠的方式，是請使用輔助科技的人實際試用。' },
        { type: 'callout', tone: 'warning', title: '修完清單，不代表沒有問題了', text: '一份走查清單只記得下這一次、這幾種方式找得到的問題。修完六個問題，只代表這六個問題修好了：換一個任務、換一種輔助科技，可能還有別的問題。每次改版後重新檢查，並請實際使用的人試用。' },
      ],
    },
  ],
  examples: [],
  exercises: [],
  quiz: [
    {
      id: 'ixd08-q1', prompt: '島嶼書店的書籍頁放了一段作者訪談的預錄影片，影片沒有字幕。依 POUR，這個問題最直接屬於哪一個原則？',
      options: ['可感知（Perceivable）', '可操作（Operable）', '可理解（Understandable）', '穩健（Robust）'],
      answer: 0,
      explanation: '聽不到聲音的人感知不到訪談的內容，這是可感知的問題；對應的準則是 1.2.2 字幕：預錄，等級 A。播放器能不能用鍵盤操作，才是可操作的問題；訪談的內容好不好懂是可理解；播放器的按鈕有沒有名稱與角色是穩健。',
    },
    {
      id: 'ixd08-q2', prompt: '團隊把這次檢查的目標定為 WCAG 的 AA。這代表要檢查哪些成功準則？',
      options: ['只有標為 AA 的準則', 'A 與 AA 的所有準則', 'A、AA 與 AAA 的所有準則', '只有和對比有關的準則'],
      answer: 1,
      explanation: '等級是累加的：AA 包含 A 的所有準則，再加上 AA 的準則。只查標為 AA 的，會漏掉最基本的 A，例如 2.1.1 鍵盤與 1.1.1 非文字內容；AAA 超出這次的目標，可以自願採用；對比只是 AA 裡的其中一條（1.4.3）。',
    },
    {
      id: 'ixd08-q3', prompt: '成功準則 2.4.7 焦點可見（Focus Visible）的編號以 2 開頭。它屬於哪一個原則？',
      options: ['可感知', '可理解', '可操作', '穩健'],
      answer: 2,
      explanation: '編號的第一個數字是原則：1 可感知、2 可操作、3 可理解、4 穩健。焦點外框是「看得到」的事，但這條準則的目的是讓用鍵盤操作的人知道自己正在操作哪裡，所以 WCAG 把它放在可操作原則的指引 2.4（可導覽）之下。它的等級是 AA。',
    },
    {
      id: 'ixd08-q4', prompt: '訂單列表用綠、橘、紅三個色點表示「已出貨」「處理中」「付款失敗」，色點旁沒有文字。下面哪一個修改，最直接解決「只靠顏色」的問題？',
      options: ['把三個顏色換成更鮮豔的綠、橘、紅', '在列表上方加一個說明顏色意思的圖例', '把色點放大一倍', '在每個色點旁寫出狀態文字'],
      answer: 3,
      explanation: '1.4.1 要求顏色不是唯一的視覺線索。狀態文字是顏色以外的線索，看不清楚顏色差別的人也讀得到。換更鮮豔的顏色、放大色點，仍然只靠顏色；圖例說明了顏色的意思，但要分出每一筆訂單是哪個狀態，還是得分辨顏色。文字本身的顏色也要達到 1.4.3 的 AA，計算方法見 UI10。',
    },
    {
      id: 'ixd08-q5', prompt: '開發者把「前往付款」的 `div` 加上 `role="button"` 與 `tabindex="0"`，指令稿仍然只聽 click。結果會怎樣？',
      options: [
        '用 Tab 到不了它，因為它仍然是 `div`',
        '用 Tab 到得了，角色是 button，但按 Enter 或空白鍵沒有反應',
        '用 Tab 到得了，按 Enter 也會前往付款，和原生的按鈕完全一樣',
        '角色仍然是 generic，因為 `role` 屬性只是註解',
      ],
      answer: 1,
      explanation: '`tabindex="0"` 讓它進入 Tab 的順序，`role="button"` 讓輔助科技把它當成按鈕；但按鍵的行為不會跟著來：原生的 `button` 被按下 Enter 或空白鍵時，瀏覽器會送出 click，`div` 不會。要補齊，就得自己寫 Enter 與空白鍵的處理；直接換成 `<button>`，這些都是現成的。這是 ARIA 的第一條使用規則的理由。',
    },
    {
      id: 'ixd08-q6', prompt: '一個頁面通過了本站所有的檢查：名稱、角色、對比與不只靠顏色都通過。下面哪一個結論最恰當？',
      options: [
        '被檢查的這幾項沒有找到問題；目標等級的其他準則要另外檢查，包括要靠人判斷的部分',
        '這個頁面已經達到 WCAG 的 AA',
        '這個頁面對所有人都好用',
        '再用一個自動檢查工具掃過，就能確定沒有無障礙問題',
      ],
      answer: 0,
      explanation: '檢查找得到問題，通過只代表被量的那幾項沒有找到問題。WCAG 的符合性要求整頁在目標等級的每一條準則都滿足，很多準則量不出來：替代文字寫得對不對、錯誤說明看不看得懂、影片有沒有字幕。自動工具也只找得到有明確規則的部分；好不好用，要找人實際使用才知道。',
    },
    {
      id: 'ixd08-q7', prompt: '下面哪一種寫法，不會讓只有垃圾桶圖示（圖示標了 `aria-hidden="true"`）的「移除」按鈕得到無障礙名稱？',
      options: [
        '在按鈕裡加上看得到的文字「移除」',
        '在按鈕裡加上 `<span class="visually-hidden">移除</span>`，由頁面的 CSS 把它移出畫面',
        '在按鈕上加 `aria-label="移除"`',
        '在按鈕裡加上 `<span hidden>移除</span>`',
      ],
      answer: 3,
      explanation: '`hidden` 屬性把元素對每個人都藏起來，輔助科技也讀不到，所以按鈕仍然沒有名稱。看得到的文字最直接，每個人看到、聽到的是同一個名稱；visually-hidden 的文字只是移出畫面，輔助科技仍讀得到；`aria-label` 也會成為名稱，但畫面上看不到，而且會取代按鈕裡的文字。',
    },
    {
      id: 'ixd08-q8', prompt: '走查找到兩個問題：頁尾「關於我們」連結的對比約 4.0:1（未達 1.4.3 的 AA），以及結帳頁 60 秒到期就清空購物車、不能延長（2.2.1，等級 A）。依本課的修正順序模型，該怎麼排？',
      options: [
        '先修頁尾的連結，因為它最容易修',
        '兩個都違反 WCAG，順序無所謂',
        '先修倒數：它擋住需要較多時間的人完成結帳；頁尾的對比之後也要修',
        '只修倒數：頁尾的對比是 AA，可以不管',
      ],
      answer: 2,
      explanation: '依本課的模型，倒數讓需要較多時間的人每次都在填完前被清空，又沒有其他方法完成，是第一級；頁尾連結和任務無關，是第三級。但目標是 AA 時，頁尾的對比一樣要修，只是排在後面。其他說得通的做法：頁尾的對比只要改一行 CSS，有些團隊會順手一起修；重點是不讓容易修的問題，擋在擋住任務的問題前面。',
    },
  ],
  webCode: {
    modes: ['beginner', 'advanced'],
    examples: [checkoutPage],
    exercises: [statusExercise, markupExercise],
  },
  cases: {
    scenarios: [walkthrough, levels, priority],
    exercises: [pourExercise, levelsExercise, priorityExercise],
  },
};
