import type { CaseExercise, CaseScenario } from '@/lib/case/types';
import type { WebExample, WebExercise } from '@/lib/webcode/lesson';
import type { LessonContent } from '../schema';

/*
 * IXD13 介面文案與微文案 (IXD-3). The interaction-design island's microcopy lesson, case-analysis first: its row in
 * IXD_SHAPES is ['case-analysis', 'web-code'] with stages CA1, CA2, W5 and W18 and modes ['advanced'] (D1: one exercise on
 * the page's markup, W18c; no panel). The running example is 島嶼書店. It does not re-teach UI01's "the button says the
 * result" (one sentence) and extends it to a whole product: button labels classified by this lesson's rule (CA1 classify:
 * the action is clear, only 確定／取消, or the label and the result differ; one card accepts two categories), a
 * terminology list kept consistent across the checkout's eight places (CA1 matrix: one word per place, and per concept the
 * word the lesson's three principles pick; the contested 「付款」 goes to the step readers use it for most), and tone by
 * situation × whether the consequence can be undone (CA2: a choice queried from this lesson's decision table, and the
 * table with two rules blanked). Error messages themselves (cause and fix) are IXD04's, named in one sentence. Pages:
 * a fixed confirm dialog for deleting a reading list, observed with W5 name (the buttons' names are their visible text,
 * the icon-only close button's comes from aria-label) and the page's own answer after a click; and a W18c exercise on
 * the cancel-order flow's markup: the buttons' wording, the dialog's title (its name), a native <button> for a clickable
 * <div>, and an aria-label that contradicted the visible text removed (W5 name and role, no category; a key Enter on the
 * confirm button, then the text the fixed script writes). WCAG 2.5.3 is named in the text as the reason; no check claims
 * it. Readers' counts, prices and order numbers are illustrative.
 */

// ---- web-code: the delete-a-reading-list dialog (a fixed example) --------------------------------------------------
const DIALOG_HTML = String.raw`<!DOCTYPE html>
<html lang="zh-Hant">
<head>
  <title>刪除書單的對話框｜島嶼書店</title>
</head>
<body>
  <section class="list">
    <h1>我的書單</h1>
    <div class="card">
      <p class="name">旅行書單</p>
      <p class="meta">12 本書</p>
      <button id="open" type="button">刪除書單</button>
    </div>
    <p id="status" role="status"></p>
  </section>
  <dialog id="confirm" aria-labelledby="confirm-title">
    <button id="close" class="close" type="button" aria-label="關閉">✕</button>
    <h2 id="confirm-title">刪除「旅行書單」？</h2>
    <p>書單和裡面記下的 12 本書會一起刪除，刪除後無法復原。書本身仍在書店裡，隨時可以再找到。</p>
    <div class="actions">
      <button id="keep" type="button">保留書單</button>
      <button id="delete" class="danger" type="button">刪除書單</button>
    </div>
  </dialog>
</body>
</html>`;

const DIALOG_CSS = String.raw`body { margin: 0; padding: 16px; font-family: sans-serif; color: #1d2b42; background-color: #f5f7fa; }
.list { max-width: 380px; padding: 16px; background-color: #ffffff; }
h1 { margin: 0 0 12px; font-size: 20px; }
.card { display: flex; flex-wrap: wrap; align-items: center; gap: 12px; padding: 12px; border: 1px solid #d5dbe3; }
.card .name { flex: 1 1 auto; margin: 0; font-weight: 700; }
.card .meta { margin: 0; color: #4a5568; font-size: 14px; }
button { padding: 8px 14px; border: 1px solid #1e5bb8; background-color: #ffffff; color: #1e5bb8; font-size: 15px; }
.danger { border-color: #b3261e; background-color: #b3261e; color: #ffffff; }
dialog { max-width: 340px; padding: 16px; border: 1px solid #9aa3ae; }
dialog h2 { margin: 0 40px 8px 0; font-size: 18px; }
.close { float: right; padding: 4px 8px; border: 0; color: #1d2b42; font-size: 16px; }
.actions { display: flex; flex-wrap: wrap; justify-content: flex-end; gap: 8px; margin-top: 12px; }
#status { margin: 12px 0 0; color: #0f6b3a; }`;

const DIALOG_JS = String.raw`// 刪除書單：先打開確認對話框，三個按鈕各自回答一句話。
const dialog = document.getElementById('confirm');
const statusLine = document.getElementById('status');

document.getElementById('open').addEventListener('click', function () {
  statusLine.textContent = '';
  dialog.showModal();
});
function keep() {
  dialog.close();
  statusLine.textContent = '書單沒有變動。';
}
document.getElementById('keep').addEventListener('click', keep);
document.getElementById('close').addEventListener('click', keep);
document.getElementById('delete').addEventListener('click', function () {
  dialog.close();
  document.querySelector('.card').remove();
  statusLine.textContent = '已刪除「旅行書單」。';
});`;

const deleteDialog: WebExample = {
  id: 'ixd13-delete-dialog', title: '刪除書單的對話框：按鈕的名稱',
  description: '「我的書單」裡的「旅行書單」有一個「刪除書單」按鈕，按下去打開確認對話框：標題問動作與對象，內文說出會失去什麼，兩個按鈕各自說出動作。右上角的「✕」只有符號，它的名稱寫在 `aria-label`。按「刪除書單」打開對話框，再試試其他按鈕。',
  files: { html: DIALOG_HTML, css: DIALOG_CSS, js: DIALOG_JS },
  observe: [
    { do: 'click', selector: '#open' },
    { check: 'name', selector: '#delete', text: '刪除書單', label: '確認鍵的名稱是「刪除書單」，就是它看得到的字（本站簡化的名稱規則，不是螢幕閱讀器的輸出）' },
    { check: 'name', selector: '#keep', text: '保留書單', label: '另一個鍵的名稱是「保留書單」：說出保留什麼，而不是「取消」（同一套簡化規則）' },
    { check: 'name', selector: '#close', text: '關閉', label: '只有符號「✕」的關閉鍵，名稱「關閉」來自 `aria-label`：它沒有看得到的字可以當名稱（同一套簡化規則）' },
    { do: 'click', selector: '#keep' },
    { check: 'text', selector: '#status', text: '書單沒有變動。', label: '按「保留書單」，對話框關上，頁面說「書單沒有變動。」' },
  ],
};

// ---- web-code: the cancel-order flow's markup (W18c, advanced) ------------------------------------------------------
const ORDER_CSS = String.raw`body { margin: 0; padding: 16px; font-family: sans-serif; color: #1d2b42; background-color: #f5f7fa; }
.order { max-width: 380px; padding: 16px; border: 1px solid #d5dbe3; background-color: #ffffff; }
.order h2 { margin: 0 0 8px; font-size: 18px; }
button, .btn { display: inline-block; padding: 8px 14px; border: 1px solid #1e5bb8; background-color: #ffffff; color: #1e5bb8; font-size: 15px; cursor: pointer; }
#ok { border-color: #b3261e; background-color: #b3261e; color: #ffffff; }
dialog { max-width: 340px; padding: 16px; border: 1px solid #9aa3ae; }
dialog h2 { margin: 0 0 8px; font-size: 18px; }
.actions { display: flex; flex-wrap: wrap; justify-content: flex-end; gap: 8px; margin-top: 12px; }
#result { margin: 12px 0 0; color: #0f6b3a; }`;

const ORDER_JS = String.raw`// 頁面固定的指令稿：用 id 找元素，所以改寫文字與標記時要保留每個 id。
const dialog = document.getElementById('confirm');
const result = document.getElementById('result');

document.getElementById('open').addEventListener('click', function () {
  result.textContent = '';
  dialog.showModal();
});
// 確認：取消這筆訂單。
document.getElementById('ok').addEventListener('click', function () {
  dialog.close();
  result.textContent = '訂單 1024 已取消，書款會退回原付款方式。';
});
// 另一個選擇：訂單不變。
document.getElementById('back').addEventListener('click', function () {
  dialog.close();
  result.textContent = '訂單 1024 沒有變動。';
});`;

/** The order page and its confirm dialog; the four parts the learner rewrites are the arguments. */
const orderPage = (open: string, title: string, back: string, ok: string) => `<section class="order">
  <h2>訂單 1024</h2>
  <p>《島嶼植物圖鑑》等 2 本書，還沒出貨。</p>
  ${open}
  <p id="result" role="status"></p>
</section>
<dialog id="confirm" aria-labelledby="confirm-title">
  <h2 id="confirm-title">${title}</h2>
  <p>取消後無法復原，書款會退回原付款方式。</p>
  <div class="actions">
    ${back}
    ${ok}
  </div>
</dialog>`;
const OPEN_GOOD = '<button id="open" type="button">取消訂單</button>';
const TITLE_GOOD = '取消訂單 1024？';
const BACK_GOOD = '<button id="back" type="button">保留訂單</button>';
const OK_GOOD = '<button id="ok" type="button">取消訂單</button>';

const C_OPEN = '訂單頁上那個按鈕的名稱是「取消訂單」：說出動作與對象（本站簡化的名稱規則，不是螢幕閱讀器的輸出）';
const C_TITLE = '按下之後打開的對話框，名稱（來自它的標題）包含「取消訂單」（同一套簡化規則）';
const C_ROLE = '確認鍵是原生按鈕：role 是 button（同一套簡化規則）';
const C_OK = '確認鍵的名稱是「取消訂單」（同一套簡化規則）';
const C_BACK = '另一個鍵的名稱是「保留訂單」，和它看得到的字相同（同一套簡化規則）';
const C_RESULT = '在確認鍵上按 Enter，頁面回答「訂單 1024 已取消，書款會退回原付款方式。」';

const cancelOrder: WebExercise = {
  id: 'ixd13-x-cancel-order', title: '改寫「取消訂單」的按鈕與對話框',
  statement: '訂單頁的「取消訂單」流程只寫了「取消」「確定嗎？」「確定」：確認鍵還是用 `<div>` 做的，另一個鍵的 `aria-label` 和看得到的字不同。島嶼書店的用語表規定：這個動作叫「取消訂單」，不取消叫「保留訂單」。依本課的規則改寫 `index.html`：訂單頁的按鈕寫出動作與對象；對話框的標題（它也是對話框的名稱）說出要確認的是什麼；確認鍵改成原生的 `<button>`，寫「取消訂單」；另一個鍵寫「保留訂單」，名稱就是看得到的字。保留每個元素的 `id`，頁面固定的指令稿靠它們找元素。改好之後在預覽裡按按看，也試著用 Tab 走到按鈕、按 Enter。',
  hints: [
    '把 `<div id="ok" class="btn">確定</div>` 換成 `<button id="ok" type="button">取消訂單</button>`：保留 `id`。原生的 `<button>` 本來就能用 Tab 走到、用 Enter 按下，不需要另外加 `role` 或 `tabindex`。',
    '按鈕上有看得到的字時，名稱就是那些字：刪掉 `aria-label="關閉對話框"`，不要讓它蓋過看得到的「保留訂單」。',
    '對話框的 `aria-labelledby` 指向標題 `confirm-title`，所以標題就是它的名稱：把「確定嗎？」改成說出動作與對象的問句，例如「取消訂單 1024？」。',
  ],
  explanation: '改好的流程從頭到尾用同一個詞：訂單頁的按鈕「取消訂單」、對話框的標題「取消訂單 1024？」、確認鍵「取消訂單」，按下之後頁面說「訂單 1024 已取消」，每一步都用同一個詞說同一件事。另一個鍵寫「保留訂單」而不是「取消」：在取消訂單的對話框裡，「取消」可以讀成取消這個視窗，也可以讀成取消訂單。確認鍵從 `<div>` 改成原生的 `<button>`，角色是按鈕，能用 Tab 走到、用 Enter 或空白鍵按下；用 `<div>` 加上 `role="button"` 與 `tabindex` 也做得出來，但還要自己處理按鍵，原生元素一次就有，所以優先用它，不用 ARIA 補。刪掉和看得到的字不同的 `aria-label`，名稱就是「保留訂單」；用語音說出按鈕上的字來操作的人，比對的正是這個名稱。訂單頁按鈕和確認鍵用同一個詞不是重複：前者打開問題，後者回答問題。其他說得通的寫法：標題寫「要取消訂單 1024 嗎？」也可以；檢查只看名稱與角色是否符合規則，不判斷哪一種問句比較好，那要找讀者試。',
  fixed: { css: ORDER_CSS, js: ORDER_JS },
  starter: { html: orderPage('<button id="open" type="button">取消</button>', '確定嗎？', '<button id="back" type="button" aria-label="關閉對話框">取消</button>', '<div id="ok" class="btn">確定</div>') },
  solution: { html: orderPage(OPEN_GOOD, TITLE_GOOD, BACK_GOOD, OK_GOOD) },
  steps: [
    { check: 'name', selector: '#open', text: '取消訂單', label: C_OPEN },
    { do: 'click', selector: '#open' },
    { check: 'name', selector: '#confirm', text: '取消訂單', match: 'includes', label: C_TITLE },
    { check: 'role', selector: '#ok', role: 'button', label: C_ROLE },
    { check: 'name', selector: '#ok', text: '取消訂單', label: C_OK },
    { check: 'name', selector: '#back', text: '保留訂單', label: C_BACK },
    { do: 'key', selector: '#ok', key: 'Enter' },
    { check: 'text', selector: '#result', text: '訂單 1024 已取消，書款會退回原付款方式。', label: C_RESULT },
  ],
  mistakes: [
    { files: { html: orderPage(OPEN_GOOD, TITLE_GOOD, '<button id="back" type="button" aria-label="關閉對話框">保留訂單</button>', OK_GOOD) }, fails: C_BACK,
      why: '看得到的字改成「保留訂單」，卻留著 `aria-label="關閉對話框"`：`aria-label` 會蓋過看得到的字，名稱仍是「關閉對話框」。畫面和名稱說不同的話，用語音說「保留訂單」的人可能按不到它。' },
    { files: { html: orderPage(OPEN_GOOD, TITLE_GOOD, BACK_GOOD, '<div id="ok" class="btn">取消訂單</div>') }, fails: C_ROLE,
      why: '只改了 `<div>` 裡的字：它看起來像按鈕、滑鼠也點得到，但角色不是按鈕，Tab 走不到，Enter 也按不下去。要換成原生的 `<button>`。' },
    { files: { html: orderPage(OPEN_GOOD, TITLE_GOOD, '<button id="back" type="button">取消</button>', OK_GOOD) }, fails: C_BACK,
      why: '刪掉了 `aria-label`，另一個鍵卻還寫「取消」：在取消訂單的對話框裡，「取消」有兩種讀法，讀者要停下來想按了是取消視窗還是取消訂單。' },
    { files: { html: orderPage(OPEN_GOOD, '確定嗎？', BACK_GOOD, OK_GOOD) }, fails: C_TITLE,
      why: '按鈕都改好了，標題還是「確定嗎？」：對話框的名稱來自標題，打開時沒有說出要確認的是什麼，讀者要讀到按鈕才知道。' },
  ],
  design: { mode: 'advanced', edit: 'html' },
};

// ---- case-analysis: scenarios ---------------------------------------------------------------------------------------
/** CA1 classify: nine buttons, each with where it is, its words and what pressing it really does. */
const buttons: CaseScenario = {
  id: 'ixd13-buttons', title: '島嶼書店的九個按鈕',
  description: '設計小組把島嶼書店幾個畫面上的按鈕抄下來。每一張卡片寫著按鈕在哪裡、上面的字，以及按下去實際發生什麼。',
  cards: [
    { id: 'b1', text: '書籍頁：「加入購物車」，按下後這本書放進購物車。' },
    { id: 'b2', text: '刪除書單的對話框：「確定」與「取消」，按「確定」刪除書單。' },
    { id: 'b3', text: '購物車頁：「下一步」，按下後直接送出訂單並從信用卡扣款。' },
    { id: 'b4', text: '書評編輯頁：「發布書評」，按下後書評公開在書籍頁上。' },
    { id: 'b5', text: '會員資料頁：「儲存」，按下後儲存資料，同時把其他裝置上的登入全部登出。' },
    { id: 'b6', text: '新優惠券的通知：只有一個「好」，按下後通知關閉。' },
    { id: 'b7', text: '訂單頁的對話框「要取消訂單嗎？」：「確定」與「取消」，按「取消」關閉視窗、訂單保留。' },
    { id: 'b8', text: '結帳頁：「返回」，按下後回到首頁，填好的收件資料全部清空。' },
    { id: 'b9', text: '購物車頁：「繼續逛書」，按下後回到書單，購物車裡的書都還在。' },
  ],
};

/** CA1 matrix: the four things the checkout talks about, readers' words for them, and the draft's eight places. */
const terms: CaseScenario = {
  id: 'ixd13-terms', title: '結帳流程草稿裡的詞',
  description: '島嶼書店的結帳流程由三個人分頭寫成，同一件事出現了好幾種說法。小組要先訂一份用語表，再照它改寫流程裡的每一處。第一張表是流程會提到的四件事（以甲、乙、丙、丁代稱），以及客服紀錄裡讀者自己怎麼說；第二張表是草稿裡要改寫的八處文字。小組訂用語表的三條原則：一件事只用一個詞；一個詞只指一件事；優先用讀者最常說的詞，兩件事都想用同一個詞時，留給讀者用得比較多的那一件，另一件改用讀者次常說的詞。',
  tables: [
    {
      id: 'things', title: '四件事與讀者的說法', head: ['代號', '指的是', '客服紀錄裡讀者的說法（次數）'],
      rows: [
        ['甲', '還沒送出、還能改數量的書', '購物車 46、購物籃 3'],
        ['乙', '從甲按下去之後，填收件資料、選付款方式到送出的整個流程', '付款 21、結帳 17、買單 2'],
        ['丙', '乙裡面選付款方式、付錢的那一步', '付款 29'],
        ['丁', '送出之後、有編號、可以追蹤的紀錄', '訂單 51、購買紀錄 9'],
      ],
    },
    {
      id: 'places', title: '草稿裡要改寫的八處', head: ['位置', '草稿的文字', '說的是'],
      rows: [
        ['書籍頁的按鈕', '加入購物車', '甲'],
        ['頁首的圖示名稱', '購物車', '甲'],
        ['甲那一頁的主要按鈕', '前往結帳', '乙'],
        ['乙那一頁的標題', '付款', '乙'],
        ['乙的第二步', '付款方式', '丙'],
        ['乙那一頁的返回連結', '返回購物籃', '甲'],
        ['完成頁的連結', '查看訂單', '丁'],
        ['會員中心的選單', '我的購買紀錄', '丁'],
      ],
    },
  ],
};

/** CA2: this lesson's decision table for tone and button wording (a teaching model); R3 and R5 are blanked by an exercise. */
const tone: CaseScenario = {
  id: 'ixd13-tone', title: '依情境與後果決定語氣',
  description: '島嶼書店的聲音只有一種：清楚、直接、像店員一樣有禮貌；語氣則依情境調整。小組依下面的決策表寫各種訊息，這張表是本課整理的教學模型，不是業界規定。要不要先確認、要不要提供復原不在這張表裡，它只決定那句話與按鈕怎麼寫。「能復原」是讀者自己在畫面上一步就能回到原狀（例如按「復原」，或把書再加回來）；要另外走一段流程、找客服才能補救的，算「不能復原」。小組的原則是語氣跟著後果走：能復原的成功，一句話告知就好，不打斷；不能復原的成功，肯定地說出結果與接下來會發生什麼；提醒不論後果能不能復原，都具體說出會發生什麼、什麼時候，並給一個能做的動作；能復原的破壞性操作，做完之後簡短告知並附上「復原」；不能復原的破壞性操作才嚴肅地確認：說出會失去什麼，按鈕寫出動作與對象；錯誤不論後果，都平靜、不責怪地說出原因與解法。表中的「？」要在練習中補完。',
  decisionTables: [{
    id: 'tone', title: '語氣與按鈕文字（本課的決策表）',
    conditions: [
      { id: 'situation', label: '訊息的情境', values: ['成功', '提醒', '破壞性操作', '錯誤'] },
      { id: 'undo', label: '後果能否復原（讀者能自己一步回到原狀嗎）', values: ['能復原', '不能復原'] },
    ],
    actions: [
      { id: 'quiet', label: '簡短告知，不打斷' },
      { id: 'restore', label: '簡短告知，附上復原' },
      { id: 'next', label: '說出結果與下一步' },
      { id: 'heads', label: '具體提醒，給一個動作' },
      { id: 'grave', label: '嚴肅確認，說出會失去什麼' },
      { id: 'calm', label: '平靜說出原因與解法' },
    ],
    rules: [
      { id: 'R1', when: { situation: '成功', undo: '能復原' }, then: ['quiet'] },
      { id: 'R2', when: { situation: '成功', undo: '不能復原' }, then: ['next'] },
      { id: 'R3', when: { situation: '提醒' }, then: ['heads'] },
      { id: 'R4', when: { situation: '破壞性操作', undo: '能復原' }, then: ['restore'] },
      { id: 'R5', when: { situation: '破壞性操作', undo: '不能復原' }, then: ['grave'] },
      { id: 'R6', when: { situation: '錯誤' }, then: ['calm'] },
    ],
  }],
};

// ---- case-analysis: exercises ---------------------------------------------------------------------------------------
const BUTTONS: Record<string, string> = { b1: 'clear', b2: 'generic', b3: 'mismatch', b4: 'clear', b5: 'mismatch', b6: 'generic', b7: 'generic', b8: 'mismatch', b9: 'clear' };
const buttonsExercise: CaseExercise = {
  id: 'ixd13-x-buttons', kind: 'classify', scenario: 'ixd13-buttons', title: '按鈕文字說清楚了嗎',
  statement: '依本課的分類規則，把九個按鈕分成三類。「動作清楚」：按鈕寫出動作與對象，而且結果就是那句話說的事。「只說確定或取消」：按鈕只有確定、好、OK、取消這類通用的字，要讀標題或上下文才知道按下去做什麼。「動作和結果不符」：按鈕說了一件事，結果卻是另一件事，或多了沒說的後果。有一張卡片放在兩類都說得通。',
  items: ['b5', 'b1', 'b7', 'b3', 'b9', 'b2', 'b8', 'b6', 'b4'],
  categories: [{ id: 'clear', label: '動作清楚' }, { id: 'generic', label: '只說確定或取消' }, { id: 'mismatch', label: '動作和結果不符' }],
  answer: BUTTONS,
  accept: { b7: ['mismatch'] },
  hints: [
    '先讀卡片的後半句「按下後…」，再回頭只讀按鈕上的字：只看那幾個字，猜得到這個結果嗎？',
    '「確定」「好」「取消」本身沒有說出動作，要靠標題或上下文；結果多了按鈕沒說的事，也算不符。',
  ],
  explanation: '動作清楚的是「加入購物車」「發布書評」「繼續逛書」：只讀按鈕就猜得到結果，結果也就是那樣。只說確定或取消的是刪除書單的「確定」與「取消」、優惠券通知的「好」，以及訂單對話框的「取消」。其中「好」只是關掉一個沒有選擇的通知，通用字在這裡沒有害處；要讀者在兩個後果之間選擇時，才一定要寫出動作。訂單對話框的「取消」放在「動作和結果不符」也說得通：在「要取消訂單嗎？」底下，它讀起來像取消訂單，結果卻是保留訂單。動作和結果不符的是「下一步」（其實送出訂單並扣款）、「儲存」（多了登出其他裝置）與「返回」（回到首頁並清空收件資料）。它們比通用字更危險：讀者可能以為自己知道會發生什麼。文字和結果不符時有兩種修法，改文字或改行為：「下一步」改成「確認付款」；「儲存」只做儲存，登出另外放一個「登出其他裝置」；「返回」改成「回到購物車」，並保留填好的資料。刪除書單的兩個鍵改成「刪除書單」與「保留書單」。',
  mistakes: [
    { answer: { ...BUTTONS, b3: 'clear' }, rule: 'classify.category', why: '「下一步」讀起來只是往前走一頁，結果卻是送出訂單並扣款：文字說的動作和實際的結果不符，而且這個結果不能復原。' },
    { answer: { ...BUTTONS, b5: 'clear' }, rule: 'classify.category', why: '「儲存」只說了一半：資料確實儲存了，但「登出其他裝置」這個沒說的後果，讀者按之前不知道。多出來的結果也算不符。' },
    { answer: { ...BUTTONS, b7: 'clear' }, rule: 'classify.category', why: '以為「取消」就是關掉視窗、很清楚：在「要取消訂單嗎？」底下，它也可以讀成「取消訂單」。字本身沒有說出動作與對象。' },
  ],
};

const PLACES = [
  { id: 'p1', label: '書籍頁的按鈕：加入＿＿' },
  { id: 'p2', label: '頁首的圖示名稱：＿＿' },
  { id: 'p3', label: '甲那一頁的主要按鈕：前往＿＿' },
  { id: 'p4', label: '乙那一頁的標題：＿＿' },
  { id: 'p5', label: '乙的第二步：＿＿方式' },
  { id: 'p6', label: '乙那一頁的返回連結：返回＿＿' },
  { id: 'p7', label: '完成頁的連結：查看＿＿' },
  { id: 'p8', label: '會員中心的選單：我的＿＿' },
];
/** The rewritten draft: each place's one word, from the terminology list 甲 購物車, 乙 結帳, 丙 付款, 丁 訂單. */
const TERMS: Record<string, string> = {
  'p1|cart': 'use', 'p2|cart': 'use', 'p3|checkout': 'use', 'p4|checkout': 'use', 'p5|pay': 'use', 'p6|cart': 'use', 'p7|order': 'use', 'p8|order': 'use',
};
const without = (m: Record<string, string>, ...keys: string[]) => Object.fromEntries(Object.entries(m).filter(([k]) => !keys.includes(k)));

const termsExercise: CaseExercise = {
  id: 'ixd13-x-terms', kind: 'matrix', scenario: 'ixd13-terms', title: '照用語表改寫結帳流程的八處',
  statement: '依情境說明的三條原則，先替甲、乙、丙、丁各訂一個詞，再改寫草稿的八處：在每一處要用的那個詞打「用」。檢查只看下面列出的規則，它們把三條原則寫成每一處要用的詞；每一處其他的字（例如「加入」「前往」）不用改。',
  rows: PLACES,
  columns: [
    { id: 'cart', label: '購物車' }, { id: 'basket', label: '購物籃' }, { id: 'checkout', label: '結帳' }, { id: 'pay', label: '付款' },
    { id: 'bill', label: '買單' }, { id: 'order', label: '訂單' }, { id: 'history', label: '購買紀錄' },
  ],
  values: [{ id: 'use', label: '用' }],
  rules: [
    { rule: 'count', label: '每一處恰好用一個詞', per: 'row', value: 'use', min: 1, max: 1 },
    { rule: 'count', label: '說到甲的三處用同一個詞：讀者最常說的', per: 'column', value: 'use', min: 3, lines: ['cart'], of: ['p1', 'p2', 'p6'] },
    { rule: 'count', label: '說到乙的兩處用同一個詞：依原則，不和丙搶同一個詞', per: 'column', value: 'use', min: 2, lines: ['checkout'], of: ['p3', 'p4'] },
    { rule: 'count', label: '說到丙的那一處：讀者最常說的詞', per: 'column', value: 'use', min: 1, lines: ['pay'], of: ['p5'] },
    { rule: 'count', label: '說到丁的兩處用同一個詞：讀者最常說的', per: 'column', value: 'use', min: 2, lines: ['order'], of: ['p7', 'p8'] },
  ],
  reference: TERMS,
  hints: [
    '先做用語表：甲、乙、丙、丁各選一個詞，再一處一處照表填。',
    '「付款」讀者用在兩件事上：說乙 21 次、說丙 29 次。一個詞只能指一件事，它留給哪一件？另一件改用讀者次常說的哪個詞？',
    '甲那一頁的按鈕寫「前往＿＿」，按下去到的是乙，所以它和乙那一頁的標題要是同一個詞。',
  ],
  explanation: '用語表是：甲「購物車」、乙「結帳」、丙「付款」、丁「訂單」。甲與丁直接用讀者最常說的詞，「購物籃」「購買紀錄」不進用語表。「付款」讀者兩件事都用，留給用得比較多的丙（29 次），也正好配上「付款方式」；乙改用讀者次常說的「結帳」（17 次），於是甲那一頁的「前往結帳」和乙那一頁的標題「結帳」接得起來：按鈕說要去哪裡，到了就看到同一個詞。草稿的三個問題都是同一種：一件事兩個詞（購物車與購物籃、訂單與購買紀錄），或一個詞兩件事（付款既是整個流程，也是其中一步）。其他合理的選擇：如果研究發現讀者根本分不清結帳和付款，有的團隊不單獨稱呼那一步，只寫「付款方式」；如果「訂單」在產品裡已經另有意思（例如給學校的大量採購單），丁就要另外命名，並在用語表寫明區別。表裡的次數是示意資料；真實的用語表要從客服紀錄、訪談與搜尋字詞來，再在測試裡確認讀者看得懂。',
  mistakes: [
    { answer: { ...without(TERMS, 'p6|cart'), 'p6|basket': 'use' }, rule: 'matrix.count', why: '只改了最顯眼的地方，漏掉乙那一頁的「返回購物籃」：讀者從購物車來，回去的連結卻寫著另一個名字，可能以為那是另一個地方。' },
    { answer: { ...without(TERMS, 'p3|checkout', 'p4|checkout'), 'p3|pay': 'use', 'p4|pay': 'use' }, rule: 'matrix.count', why: '照讀者說乙最常用的「付款」，卻忘了丙也叫「付款」：乙那一頁的標題是「付款」，裡面第二步又是「付款方式」，一個詞指兩件事；甲那一頁的按鈕變成「前往付款」，讀者還可能以為按下去就會扣款。' },
    { answer: { ...without(TERMS, 'p8|order'), 'p8|history': 'use' }, rule: 'matrix.count', why: '會員中心保留「我的購買紀錄」：完成頁說「查看訂單」，會員中心卻找不到「訂單」，讀者可能以為訂單和購買紀錄是兩個地方。' },
    { answer: { ...TERMS, 'p8|history': 'use' }, rule: 'matrix.count', why: '寫成「我的訂單（購買紀錄）」，兩個詞都放上去：看似照顧所有人，其實等於告訴讀者這是兩件事，選單也變長了。用語表的意思就是只留一個。' },
  ],
};

const pointsExercise: CaseExercise = {
  id: 'ixd13-x-points', kind: 'choice', scenario: 'ixd13-tone', title: '點數兌換成功：訊息怎麼寫',
  statement: '依本課的決策表決定寫法。情況：讀者用 500 點兌換一張 NT$ 50 的優惠券，兌換成功；點數兌換之後不能退回。行銷同事提議顯示滿版的「恭喜！！」動畫，兩秒後自動回到首頁。先判斷這個訊息在決策表兩個條件上的值，再查表。',
  query: { query: 'rule', table: 'tone', when: { situation: '成功', undo: '不能復原' } },
  options: [
    { value: 'quiet', label: '簡短告知，不打斷' },
    { value: 'restore', label: '簡短告知，附上復原' },
    { value: 'next', label: '說出結果與下一步' },
    { value: 'grave', label: '嚴肅確認，說出會失去什麼' },
  ],
  hints: [
    '這個訊息出現在兌換之前還是之後？兌換成功了沒有？',
    '點數能不能退回？讀者能自己一步回到原狀，才算「能復原」。',
  ],
  explanation: '兌換成功是「成功」，點數不能退回是「不能復原」，決策表落在 R2：說出結果與下一步。例如「已用 500 點兌換 NT$ 50 優惠券，點數不能退回。優惠券在「我的優惠券」，結帳時可以使用。」再加一個「查看優惠券」。讀者剛用掉回不來的點數，需要確定事情真的完成、知道東西在哪裡、接下來怎麼用，所以語氣肯定、資訊完整。滿版的「恭喜！！」說了心情，沒說優惠券在哪裡，兩秒後自動跳走，讀者可能還沒讀完。其他合理的選擇：第一次兌換的讀者，可以多一句溫暖的話；按下「兌換」之前的那一步，才是決定要不要提醒「點數不能退回」的地方，那是另一個訊息。',
  mistakes: [
    { answer: { choice: '0' }, rule: 'choice.wrong', why: '以為成功就輕輕帶過：「兌換成功」一閃而過，讀者不知道點數已經扣掉、不能退回，也不知道優惠券在哪裡。一句話告知適合能復原的例行操作。' },
    { answer: { choice: '1' }, rule: 'choice.wrong', why: '替不能退回的兌換加上「復原」：按鈕承諾了系統做不到的事，讀者按下去只會得到另一個錯誤訊息。' },
    { answer: { choice: '3' }, rule: 'choice.wrong', why: '嚴肅確認是按下之前的事；兌換已經完成，這時再問「確定嗎？」沒有意義，還可能讓讀者以為兌換還沒發生。' },
  ],
};

const TONE_ACTIONS = ['quiet', 'restore', 'next', 'heads', 'grave', 'calm'];
/** One rule of the decision-table exercise as a learner fills it: its two conditions and the one wording it picks. */
const fill = (rule: string, situation: string, undo: string, action: string): Record<string, string> => ({
  [`${rule}.situation`]: situation, [`${rule}.undo`]: undo,
  ...Object.fromEntries(TONE_ACTIONS.map(a => [`${rule}.${a}`, a === action ? 'yes' : 'no'])),
});

const toneExercise: CaseExercise = {
  id: 'ixd13-x-tone', kind: 'decision-table', scenario: 'ixd13-tone', table: 'tone', title: '補完語氣的決策表',
  statement: '「語氣與按鈕文字」是本課的決策表，只寫好了 R1、R2、R4、R6。依情境說明裡小組的原則，補完 R3 與 R5 的條件與寫法（條件選「－」表示不論這個條件是什麼），讓表涵蓋每一種條件組合、沒有矛盾，而且每種組合的寫法都符合原則。',
  blanks: [{ rule: 'R3' }, { rule: 'R5' }],
  hints: [
    '把原則逐句對到規則：R1、R2、R4、R6 已經用掉哪幾句？剩下的兩句就是 R3 與 R5。',
    '原則說提醒「不論後果能不能復原」：只寫一個值，另一個組合就查不到寫法。',
    '不能復原的破壞性操作，原則用了哪一個詞形容語氣？它只涵蓋破壞性操作，不涵蓋其他情境。',
  ],
  explanation: 'R3 是「提醒、不論後果」→ 具體提醒，給一個動作；R5 是「破壞性操作、不能復原」→ 嚴肅確認，說出會失去什麼。展開之後，R1、R2、R4、R5 各涵蓋一種組合，R3、R6 各涵蓋兩種，合起來剛好八種，沒有重疊。表背後的取捨是語氣跟著後果走：提醒的重點是讀者還來得及做點什麼，所以不論後果都要具體（什麼事、什麼時候）並給一個動作，例如「優惠券今晚 12 點到期」加上「使用優惠券」；不能復原的破壞性操作是讀者回不了頭的地方，語氣要平靜而直接，不用玩笑或驚嘆號，標題問動作與對象，按鈕寫「刪除書單」「保留書單」。這是本課的教學模型，其他做法也說得通：有些團隊把「不理會就會失去資料」的提醒（例如離開頁面會清掉還沒送出的書評）也做成嚴肅的確認；給兒童的產品，提醒可以更溫和；同一句話在不同地區的語感也不同，要找讀者試。',
  mistakes: [
    { answer: { ...fill('R3', '提醒', '能復原', 'heads'), ...fill('R5', '破壞性操作', '不能復原', 'grave') }, rule: 'decision.incomplete', why: 'R3 只寫了「能復原」：「提醒、不能復原」這個組合沒有任何規則，偏偏它是最需要說清楚的提醒，例如優惠券到期之後就不能再用。' },
    { answer: { ...fill('R3', '提醒', '-', 'heads'), ...fill('R5', '破壞性操作', '不能復原', 'restore') }, rule: 'decision.differs', why: '把不能復原的刪除寫成「簡短告知，附上復原」：系統做不到的復原，按鈕卻承諾了；讀者回不了頭的地方，應該在按下之前嚴肅地確認。' },
    { answer: { ...fill('R3', '提醒', '-', 'heads'), ...fill('R5', '-', '不能復原', 'grave') }, rule: 'decision.contradiction', why: 'R5 不看情境：「成功、不能復原」同時落在 R2（說出結果與下一步）與 R5（嚴肅確認），同一個情況查到兩種寫法；已經完成的事也不需要再確認。' },
  ],
};

export const IXD13: LessonContent = {
  lessonId: 'IXD13',
  motivation: '島嶼書店的會員在「我的書單」按下刪除，跳出的視窗只問「確定嗎？」，兩個按鈕寫著「確定」和「取消」；結帳時，購物車頁說「前往結帳」，下一頁的標題卻是「付款」，返回連結又寫「返回購物籃」。每一句都不長，讀者卻得停下來猜：按下去會怎樣？這裡和剛才是同一個地方嗎？這一課學會把按鈕與提示寫成明確的行動文字，在 HTML 裡讓看得到的字就是按鈕的名稱，為整個產品訂一份用語表，並依情境與後果調整語氣，讓一個流程從頭到尾不必猜下一步。',
  sections: [
    {
      id: 'ixd13-s-microcopy', title: '微文案是互動的一部分',
      blocks: [
        { type: 'p', text: '微文案（microcopy）是介面上的短文字：按鈕上的字、欄位下方的提示（hint）、對話框的標題、操作之後的一句告知、空白頁上的說明。它們很短，卻在回答互動設計的幾個問題：按下之前，這裡能做什麼；按下之後，剛剛發生了什麼；下一步在哪裡；出錯了怎麼辦。把按鈕的「確定」改成「刪除書單」，畫面上一個像素都沒動，按鈕卻在讀者按下之前就說出了結果。' },
        { type: 'p', text: '這一課把文字當成互動的一部分來設計，字體、字級與排版是 UI 設計島的主題，這裡不談。介面文案（UX writing）的工作可以分成三層：' },
        { type: 'list', items: [
          '一個元件：每個按鈕、提示與訊息各自說清楚，按鈕文字（button label）說出動作與對象。',
          '整個產品：同一件事在每個畫面用同一個詞，這是一致用語。',
          '每個情境：成功、提醒、破壞性操作（destructive action）與錯誤，用不同的語氣。',
        ] },
        { type: 'p', text: '錯誤訊息怎麼說出原因與解法、什麼時候先確認或改為提供復原，是 IXD04 錯誤預防與錯誤訊息的主題；這一課把錯誤當成眾多情境之一，只決定它的語氣與按鈕文字。' },
        { type: 'callout', tone: 'tip', title: '用真的字做原型', text: '原型裡的按鈕寫「按鈕」、內文放一段亂碼，測試時就測不到文案：讀者在「確定」前面猶豫，還是在「刪除書單」前面猶豫，是兩種不同的發現。從第一版原型起就寫上真的字，文案和流程一起被測試。' },
      ],
    },
    {
      id: 'ixd13-s-buttons', title: '按鈕文字：說出動作與對象',
      blocks: [
        { type: 'p', text: 'UI 設計島的 UI01 已經示範過，把送出鈕的「確定」改成「建立帳號」。這一課把它整理成一條可以逐一檢查的規則（本課的規則）：按鈕文字寫出動作（動詞）與對象，而且按下去的結果就是那句話說的事，不多也不少。用這條規則看按鈕，會分出三種：' },
        { type: 'list', items: [
          '動作清楚：「加入購物車」「發布書評」「取消訂單」，只讀按鈕就猜得到結果。',
          '只說確定或取消：「確定」「好」「OK」「取消」本身沒有動作，讀者要回頭讀標題或上下文才知道按下去做什麼。',
          '動作和結果不符：文字說了一件事，結果卻是另一件事，或多了沒說的後果，例如「儲存」同時登出其他裝置。它比通用字更危險，因為讀者可能以為自己知道會發生什麼。',
        ] },
        { type: 'example', id: 'ixd13-buttons' },
        { type: 'p', text: '「取消」特別容易出事。對話框問「要取消訂單嗎？」，底下的「取消」可以讀成取消這個視窗，也可以讀成取消訂單；兩個按鈕都寫出動作與對象，「取消訂單」與「保留訂單」，就沒有第二種讀法。通用字也不是永遠不行：只有一件事可做的通知（只能關掉的提示），「好」或「知道了」就夠了；要讀者在兩個後果之間選擇時，才一定要寫出動作。' },
        { type: 'p', text: '寫出動作與對象會讓按鈕變長，手機上可能放不下。這時先刪掉讀者從上下文就知道的部分（書單的每一列上，「移除」就說得清楚是移除這一本），不要刪掉動詞。提示也一樣要說出讀者需要的事：欄位下方的說明文字說明要填什麼、為什麼需要，例如電話欄位下方寫「只在送貨找不到地址時聯絡你」，比「請輸入電話」更能回答「為什麼要給你」。標籤與輸入框裡的預留文字（placeholder）怎麼分工，在 IXD05 表單設計。' },
      ],
    },
    {
      id: 'ixd13-s-names', title: '看得到的字，就是按鈕的名稱',
      blocks: [
        { type: 'p', text: '按鈕的文字不只給眼睛看。瀏覽器替每個按鈕算出一個無障礙名稱（accessible name），螢幕閱讀器念出的、語音控制軟體比對的，主要就是這個名稱。原生的 `<button>` 拿它裡面看得到的文字當名稱，所以把文字寫好，名稱也跟著好。下面是改好的「刪除書單」對話框，按按看：' },
        { type: 'example', id: 'ixd13-delete-dialog' },
        { type: 'p', text: '`aria-label` 會蓋過看得到的文字，成為按鈕的名稱。只有符號、沒有字的按鈕（例如右上角的「✕」）需要它，因為沒有別的文字可以當名稱。按鈕上已經有字時，再加一個不同的 `aria-label`，兩者就說不同的話：畫面寫「保留書單」，名稱卻是「關閉」，用語音說「按保留書單」的人可能按不到它。WCAG 2.5.3（名稱包含看得到的文字，Label in Name）處理的就是這種落差。' },
        { type: 'p', text: '「確定」如果是用 `<div>` 加上點擊做出來的，問題又多一層：它的角色不是按鈕，鍵盤也按不下去。原生的 `<button>` 本來就有按鈕的角色，可以用 Tab 走到、用 Enter 或空白鍵按下，不需要另外加 `role` 或 `tabindex`。所以先用原生元素，而不是用 ARIA 把 `<div>` 補成按鈕。網頁群島的課會教這些元素怎麼實作，這裡只看它們對互動的影響。' },
        { type: 'callout', tone: 'warning', title: '不要把好文案藏在 aria-label 裡', text: '常見的「修法」是保留畫面上的「確定」，另外寫一個 `aria-label="刪除書單"`。這樣只有用螢幕閱讀器的人聽到清楚的版本，看畫面的人仍然只看到「確定」，而且名稱和看得到的字不一致。該改的是看得到的文字本身。另外，本課頁面上的名稱與角色檢查是本站簡化的規則，不是螢幕閱讀器的實際輸出；檢查通過是必要條件，不代表每一種輔助科技都會這樣念。' },
      ],
    },
    {
      id: 'ixd13-s-terms', title: '一致用語：一件事一個詞，一個詞一件事',
      blocks: [
        { type: 'p', text: 'IXD02 心智模型與一致性談過，同一個動作在產品裡要長得一樣、行為也一樣。文字也一樣：同一件事在每個畫面用同一個詞，這是一致用語（consistent terminology）。讀者看到「購物車」又看到「購物籃」，可能以為是兩個地方，回頭去找書放到哪裡；看到「付款」既是整個流程，又是其中一步，可能以為按下「前往付款」就會扣款。' },
        { type: 'p', text: '團隊用一份用語表（terminology list，也常叫 glossary）把詞固定下來：每一列是一件事、畫面上用的詞、不用的說法與理由。訂用語表的三條原則（本課的規則）：' },
        { type: 'list', items: [
          '一件事只用一個詞：同義詞看起來體貼，其實讓讀者懷疑是不是兩件事。',
          '一個詞只指一件事：同一個詞指兩件事，讀者就得靠上下文猜是哪一件。',
          '優先用讀者的說法：從客服紀錄、訪談與搜尋字詞找讀者自己怎麼說，不用內部術語，例如後台的「交易」「履約」。',
        ] },
        { type: 'p', text: '一致也包括前後畫面之間：按鈕寫「前往結帳」，按下去到的頁面標題就是「結帳」；確認鍵寫「取消訂單」，按下之後的告知就說「訂單已取消」。下面是島嶼書店結帳流程的草稿，三個人分頭寫成，同一件事有好幾種說法：' },
        { type: 'example', id: 'ixd13-terms' },
        { type: 'p', text: '「付款」是這份草稿最難的詞：讀者用它說整個流程，也用它說選付款方式那一步。兩件事都想用同一個詞時，只能留給其中一件，另一件改用讀者次常說的詞，否則就違反「一個詞只指一件事」。用語表訂好之後要寫下來、放在大家找得到的地方，新畫面照它寫；否則半年後又會冒出第三種說法。' },
      ],
    },
    {
      id: 'ixd13-s-tone', title: '語氣：跟著情境與後果調整',
      blocks: [
        { type: 'p', text: '一個產品有一種聲音（voice）：島嶼書店的聲音是清楚、直接、像店員一樣有禮貌，不會今天文青、明天搞笑。語氣（tone）則依情境調整：放進購物車可以輕快，刪除不能復原的書單就要平靜而直接。本課用兩個條件決定語氣：這是什麼情境（成功、提醒、破壞性操作、錯誤），以及後果能不能復原。下面的決策表把它們整理成本課的教學模型：' },
        { type: 'example', id: 'ixd13-tone' },
        { type: 'p', text: '表裡寫好的幾條，放到島嶼書店的畫面上是這樣：' },
        { type: 'list', items: [
          '能復原的成功：「已加入購物車」。一句話，不慶祝、不打斷，讀者接著還要逛書。',
          '不能復原的成功：「訂單 1024 已成立，出貨時會寄信通知你。」加上「查看訂單」。讀者要確定事情真的完成，也要知道接下來會怎樣。',
          '能復原的破壞性操作：「已從書單移除《島嶼植物圖鑑》」，旁邊一個「復原」。按錯的人一鍵就能回來，不必用嚇人的語氣。',
          '錯誤：「付款沒有完成：這張卡已過期。請換一張卡，或改用超商付款。」不說「你輸入錯誤」，也不用「糟糕！」開玩笑。',
        ] },
        { type: 'p', text: '語氣的取捨：輕快的語氣讓例行操作不那麼生硬，放進錯誤與破壞性操作裡，卻會讓人覺得產品不把他的損失當一回事；太正式的語氣（「您的請求已成功處理」）每個字都對，卻說不出處理了什麼。不確定時，寫清楚發生了什麼、接下來怎麼做，比追求有個性重要。' },
        { type: 'callout', tone: 'note', title: '這張決策表是教學模型', text: '表把常見的經驗法則整理成本課的模型（設計指引），不是規定，也沒有唯一正確的語氣。不同的產品、讀者與文化會有不同的選擇：給兒童的頁面可以比較活潑，同一句話在不同地區的語感也不同。練習的答案以這張表為準，解說會列出其他說得通的做法；語氣合不合適，最後要找讀者測試。' },
      ],
    },
    {
      id: 'ixd13-s-rewrite', title: '改寫一個流程：讓人不必猜下一步',
      blocks: [
        { type: 'p', text: '改寫文案時，不要一個畫面一個畫面各自修，而是把整個流程攤開，從讀者的角度走一遍：' },
        { type: 'list', ordered: true, items: [
          '列出流程裡每一句微文案：按鈕、標題、提示、告知與錯誤，連同它在哪個畫面、按下去到哪裡。',
          '照順序念一遍：每個按鈕的文字，和下一個畫面的標題接得起來嗎？「前往結帳」之後是「結帳」，「取消訂單」之後是「訂單 1024 已取消」。',
          '對照用語表：同一件事是不是同一個詞，有沒有混進內部術語。',
          '對照語氣的決策表：這個訊息是什麼情境、後果能不能復原。',
          '檢查標記：按鈕是原生的 `<button>`，看得到的字就是它的名稱，沒有互相矛盾的 `aria-label`。',
          '找讀者試：請他們走一遍流程，記下他們停下來、猶豫或讀錯意思的地方。',
        ] },
        { type: 'p', text: '頁面練習在一個小流程上做第二、三與第五步：訂單頁的「取消訂單」流程裡，按鈕只寫「取消」「確定」，對話框的標題只問「確定嗎？」，「確定」還是一個用 `<div>` 做的按鈕。你要改的是 HTML 裡的文字與標記，頁面的樣式與指令稿是固定的。' },
        { type: 'callout', tone: 'warning', title: '檢查通過，不代表讀者看得懂', text: '頁面練習的檢查確認的是幾件確定的事：按鈕的角色、名稱與看得到的字一致、按下之後頁面回答的文字。它們是本站簡化的規則，通過只代表這些事在這一頁成立，不能證明讀者會注意到、看得懂或不再猶豫。個案練習也一樣：用語表與語氣的決策表給的是有理由的起點。文案好不好，要把流程交給讀者試過才知道。' },
      ],
    },
  ],
  examples: [],
  exercises: [],
  quiz: [
    {
      id: 'ixd13-q1', prompt: '「我的書單」要刪除一份不能復原的書單。確認對話框的兩個按鈕，哪一組最符合本課的規則？',
      options: ['「確定」／「取消」', '「是」／「否」', '「刪除書單」／「保留書單」', '「繼續」／「返回」'],
      answer: 2,
      explanation: '「刪除書單」寫出動作與對象，按鈕本身就說出了按下去的結果；「保留書單」說出另一個選擇保留了什麼，不會像「取消」一樣有兩種讀法。「確定／取消」與「是／否」要回頭讀標題才知道在確定什麼；「繼續／返回」甚至沒有說出刪除，讀者可能以為只是換頁。',
    },
    {
      id: 'ixd13-q2', prompt: '一個按鈕畫面上寫「保留書單」，HTML 卻是 `<button aria-label="關閉">保留書單</button>`。依本課，問題在哪裡？',
      options: [
        '沒有問題：aria-label 讓名稱更短、更好念',
        '名稱變成「關閉」，和看得到的字不同；用語音說出按鈕上的字來操作的人，可能按不到它',
        '加了 aria-label，按鈕的角色會變成連結',
        '加了 aria-label，按鈕就不能用鍵盤按',
      ],
      answer: 1,
      explanation: 'aria-label 會蓋過看得到的文字成為名稱，所以名稱是「關閉」。看得到的字和名稱說不同的話，靠名稱比對的輔助科技（例如語音控制）以「保留書單」找不到它；WCAG 2.5.3 處理的就是這種落差。aria-label 不改變角色，也不影響鍵盤操作；它適合只有符號、沒有字的按鈕。',
    },
    {
      id: 'ixd13-q3', prompt: '購物車頁寫「購物車」，結帳頁的返回連結寫「返回購物籃」。最可能造成什麼問題？',
      options: [
        '讀者可能以為購物籃是另一個地方，懷疑書放到哪裡去了',
        '沒有問題：兩個詞意思一樣，讀者自己會懂',
        '應該在每個畫面都寫「購物車（購物籃）」，照顧兩種說法',
        '「購物籃」比較少見，換成它看起來比較有質感',
      ],
      answer: 0,
      explanation: '一件事用兩個詞，讀者要自己判斷它們是不是同一件事，有人會回頭找另一個「籃子」。兩個詞並列看似周到，其實等於提醒讀者有兩種東西，也讓每個畫面更長。依用語表選讀者最常說的一個詞，全產品照用；「讀者自己會懂」是要用測試確認的假設，不是設計的依據。',
    },
    {
      id: 'ixd13-q4', prompt: '團隊在訂用語表。工程與客服後台把送出後的紀錄叫「交易」，讀者在客服紀錄裡多半說「訂單」。依本課的原則，畫面上應該用哪一個？',
      options: [
        '「交易」：和系統的資料欄位一致，工程師比較不會搞錯',
        '兩個都用：按鈕寫「交易」，標題寫「訂單」',
        '依畫面輪流：會員中心用「交易」，確認信用「訂單」',
        '「訂單」：優先用讀者的說法，「交易」留在內部',
      ],
      answer: 3,
      explanation: '用語表優先用讀者的說法：讀者說「訂單」，畫面就寫「訂單」。內部用語可以留在後台與程式裡，只要團隊的用語表註明「畫面上的訂單就是後台的交易」，工程師一樣不會搞錯。兩個詞輪流或混用，都違反「一件事只用一個詞」，讀者會懷疑交易與訂單是不是兩件事。',
    },
    {
      id: 'ixd13-q5', prompt: '讀者在書單裡按「移除」，把一本書移出書單；按錯了，一鍵「復原」就能放回來。依本課的決策表，這時的訊息怎麼寫？',
      options: [
        '跳出對話框：「確定要移除嗎？此動作無法復原。」',
        '滿版動畫：「整理書單真是太棒了！」',
        '不顯示任何訊息，書直接從畫面上消失',
        '「已從書單移除《島嶼植物圖鑑》」，旁邊一個「復原」',
      ],
      answer: 3,
      explanation: '移除一本書是能復原的破壞性操作，決策表落在「簡短告知，附上復原」：一句話說出移除了哪一本，按錯的人一鍵就能回來。對話框寫「無法復原」不但不實，還讓每次移除都多一步；慶祝的語氣和一件小小的整理不相稱；什麼都不顯示，讀者不確定書是移除了還是畫面出錯，也找不到復原。',
    },
    {
      id: 'ixd13-q6', prompt: '讀者把一本書加入購物車。下面哪一句告知最符合本課講的語氣？',
      options: ['「太棒了！！你做了一個超棒的決定！」', '「已加入購物車」', '「操作成功」', '「您的商品已由系統成功加入至購物車清單之中」'],
      answer: 1,
      explanation: '例行、能復原的成功，一句話說出結果就好，不打斷、不慶祝，讀者接著還要逛書。「操作成功」沒說成功了什麼；太正式的長句每個字都對，讀起來卻像系統在說話；過度熱情的語氣用在每天重複的動作上，很快就變成噪音。產品的聲音一致，語氣依情境調整：放進購物車可以輕快，但不必誇張。',
    },
    {
      id: 'ixd13-q7', prompt: '結帳頁的「電話」欄位下方要放一行說明文字（提示）。哪一句最能幫讀者決定怎麼填？',
      options: ['「請輸入電話」', '「電話格式錯誤」', '「只在送貨找不到地址時聯絡你，手機或市話都可以」', '「必填欄位，請務必正確填寫」'],
      answer: 2,
      explanation: '好的提示回答讀者心裡的問題：為什麼要給你、可以填什麼。「只在送貨找不到地址時聯絡你」說出用途，「手機或市話都可以」說出能填的範圍。「請輸入電話」只是重複標籤；「格式錯誤」是錯誤訊息，在讀者還沒填之前出現只會嚇人；「請務必正確填寫」加重了語氣，卻沒有多給任何資訊。',
    },
    {
      id: 'ixd13-q8', prompt: '「取消訂單」頁面練習的六項檢查都通過了。下面哪一個結論最恰當？',
      options: [
        '按鈕的角色、名稱與頁面的回答符合這幾項規則；讀者看不看得懂、會不會猶豫，要找人測試才知道',
        '這個流程通過了無障礙稽核，可以直接上線',
        '每位讀者都會注意到「取消後無法復原」這句話',
        '檢查通過，代表這已經是最好的文案，不需要再改',
      ],
      answer: 0,
      explanation: '檢查量的是確定的事：按鈕是原生的、名稱和看得到的字一致、按下 Enter 之後頁面回答了什麼；名稱與角色還是本站簡化的規則，不是螢幕閱讀器的輸出。它們是必要條件，不是稽核結果，更不能證明讀者會注意到哪一句或看得懂；同一份文案也可能有更好的寫法。要知道讀者會不會猶豫，就把流程交給讀者走一遍。',
    },
  ],
  webCode: {
    modes: ['advanced'],
    examples: [deleteDialog],
    exercises: [cancelOrder],
  },
  cases: {
    scenarios: [buttons, terms, tone],
    exercises: [buttonsExercise, termsExercise, pointsExercise, toneExercise],
  },
};
