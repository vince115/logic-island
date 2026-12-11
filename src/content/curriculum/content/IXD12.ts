import type { CaseExercise, CaseScenario } from '@/lib/case/types';
import type { WebExample } from '@/lib/webcode/lesson';
import type { LessonContent } from '../schema';

/*
 * IXD12 原型測試與迭代 (IXD-3). The interaction-design island's second case-analysis-first lesson: its row in IXD_SHAPES
 * is ['case-analysis', 'web-code'] with stages CA1, CA7, CA8 and W1, and no webCode.modes (no page uses the design
 * panel, no page exercise). The running example is 島嶼書店's checkout prototype from IXD03, tested in two rounds with
 * five fictional testers each: a hypothesis written so it can be refuted, a task and a success criterion fixed before
 * the test, observations, a verdict, one change, and the record of why.
 * Pages (W1 click, then text; no category: none is a W15/W16 design check): the round-1 prototype, whose cart lists only
 * the subtotal (shipping appears on the confirm screen) and whose 「確認付款」 has no target (a prototype defect), and the
 * round-2 prototype with one design change (the cart lists shipping and the total) and the defect fixed.
 * Case part: the round-1 log's observations classified against the plan as 支持假設／推翻假設／新發現／無法判斷 (CA1; this
 * lesson's definitions; "支持", not "證實": five testers meeting a criterion is no proof); hypothesis 2's iteration record
 * put in order, the task and the criterion being free between themselves (CA1 order); task 2's success rate, the
 * difference in percentage points, the mean time of those who succeeded and its change from round 1 (CA7 hidden derived
 * columns, this lesson's fixed arithmetic); the largest difference by task and a weekly report's truncated axis, how many
 * times round 2's bar looks and is round 1's (CA7 and CA8, chart queries); and seven claims of the report classified as
 * supported by the data or not (CA1 on the CA8 charts). The five-user rule of thumb is a heuristic (C) with its limits;
 * severity is guidance. All testers, numbers and screens are illustrative.
 */

// ---- web-code: two fixed pages (observe only, no panel) -------------------------------------------------------------
/** A checkout prototype: three screens, buttons that switch to their target screen (none when the target is empty). */
const prototype = (round: string, cart: string, confirm: string) => `<!DOCTYPE html>
<html lang="zh-Hant">
<head>
  <title>結帳原型・${round}｜島嶼書店</title>
  <style>
    body { margin: 0; padding: 12px; font-family: sans-serif; color: #1d2b42; background-color: #f1f3f5; }
    .where { margin: 0 0 8px; font-size: 14px; color: #4a5568; }
    .screen { max-width: 360px; padding: 12px; border: 1px solid #9aa3ae; background-color: #ffffff; }
    .screen[hidden] { display: none; }
    .screen h2 { margin: 0 0 8px; font-size: 18px; }
    .line { margin: 4px 0; }
    .total { font-weight: bold; }
    .go { margin: 8px 8px 0 0; padding: 8px 12px; font-size: 16px; }
  </style>
</head>
<body>
  <p class="where">${round}原型｜目前畫面：<span id="current">購物車</span></p>
  <section class="screen" id="cart" data-title="購物車">
    <h2>購物車</h2>
    <p class="line">島嶼植物圖鑑 × 1　NT$ 480</p>
${cart}
    <button class="go" type="button" data-target="confirm">前往結帳</button>
  </section>
  <section class="screen" id="confirm" data-title="確認訂單" hidden>
    <h2>確認訂單</h2>
    <p class="line">島嶼植物圖鑑 × 1　NT$ 480</p>
${confirm}
  </section>
  <section class="screen" id="done" data-title="完成" hidden>
    <h2>訂購完成</h2>
    <p class="line">訂單編號 A-0001</p>
  </section>
</body>
</html>`;

const PROTOTYPE_JS = String.raw`const current = document.querySelector('#current');

function show(id) {
  document.querySelectorAll('.screen').forEach(function (screen) {
    screen.hidden = screen.id !== id;
  });
  current.textContent = document.getElementById(id).dataset.title;
}

// 原型的按鈕：有目標畫面就換過去；目標空著（第一輪漏設的「確認付款」）就什麼都不做。
document.querySelectorAll('[data-target]').forEach(function (button) {
  button.addEventListener('click', function () {
    if (button.dataset.target) show(button.dataset.target);
  });
});`;

const ROUND1_HTML = prototype('第一輪',
  String.raw`    <p class="line total" id="cart-sum">小計 NT$ 480</p>`,
  String.raw`    <p class="line" id="confirm-ship">運費 NT$ 60</p>
    <p class="line total" id="confirm-total">總計 NT$ 540</p>
    <button class="go" type="button" data-target="cart">返回購物車</button>
    <button class="go" type="button" id="pay" data-target="">確認付款</button>`);

const ROUND2_HTML = prototype('第二輪',
  String.raw`    <p class="line">小計 NT$ 480</p>
    <p class="line" id="cart-ship">運費 NT$ 60</p>
    <p class="line total" id="cart-total">總計 NT$ 540</p>`,
  String.raw`    <p class="line">運費 NT$ 60</p>
    <p class="line total" id="confirm-total">總計 NT$ 540</p>
    <button class="go" type="button" data-target="cart">返回購物車</button>
    <button class="go" type="button" id="pay" data-target="done">確認付款</button>`);

const round1Page: WebExample = {
  id: 'ixd12-proto-r1', title: '第一輪的結帳原型：按按看',
  description: '第一輪原型中和假設二有關的三個畫面：購物車、確認訂單與完成，一次只顯示一個，最上面寫著目前在哪個畫面。從購物車開始，按「前往結帳」，再按「確認付款」，留意總額在哪一個畫面才第一次出現。',
  files: { html: ROUND1_HTML, js: PROTOTYPE_JS },
  observe: [
    { check: 'text', selector: '#cart-sum', text: '小計 NT$ 480', label: '第一輪的購物車只列出小計 NT$ 480，沒有運費，也沒有總計' },
    { do: 'click', selector: '#cart .go' },
    { check: 'text', selector: '#confirm-ship', text: '運費 NT$ 60', label: '按「前往結帳」到了確認訂單，運費 NT$ 60 才第一次出現' },
    { check: 'text', selector: '#confirm-total', text: '總計 NT$ 540', label: '總計 NT$ 540，比購物車上唯一的數字多了 60 元' },
    { do: 'click', selector: '#pay' },
    { check: 'text', selector: '#current', text: '確認訂單', label: '按「確認付款」，畫面還是確認訂單：原型漏設了這個按鈕的目標畫面' },
  ],
};

const round2Page: WebExample = {
  id: 'ixd12-proto-r2', title: '第二輪的結帳原型：只改了一處',
  description: '第二輪的原型依第一輪的發現只做了一處設計的修改：購物車列出運費與總計。另外修好了「確認付款」的目標畫面，這是原型的修正。照第一輪的順序按一次，比較兩個版本哪裡不同。',
  files: { html: ROUND2_HTML, js: PROTOTYPE_JS },
  observe: [
    { check: 'text', selector: '#cart-ship', text: '運費 NT$ 60', label: '第二輪的購物車就列出運費 NT$ 60' },
    { check: 'text', selector: '#cart-total', text: '總計 NT$ 540', label: '購物車也列出總計 NT$ 540：付款前要說出的數字，在這裡就看得到' },
    { do: 'click', selector: '#cart .go' },
    { check: 'text', selector: '#confirm-total', text: '總計 NT$ 540', label: '確認訂單的總計和購物車相同，不必回頭比對' },
    { do: 'click', selector: '#pay' },
    { check: 'text', selector: '#current', text: '完成', label: '修好的「確認付款」通往完成畫面（原型的修正，不是設計的修改）' },
  ],
};

// ---- case-analysis: scenarios ---------------------------------------------------------------------------------------
/** CA1 classify: the round-1 plan (three hypotheses, each with a task and a criterion) and eight observations from the log. */
const round1: CaseScenario = {
  id: 'ixd12-round1', title: '第一輪：測試計畫與觀察紀錄',
  description: '島嶼書店的設計小組用可點擊的結帳原型做第一輪測試：5 位測試者（P1～P5）各自做三個任務，主持人只念任務、不示範，另一位同事逐條記下看到的行為與原話。下面先列出紀錄裡的八條觀察（順序打亂），再列出測試前寫好的計畫。',
  cards: [
    { id: 'c1', text: 'P1、P3、P4、P5 沒有任何提示，在購物車按到「前往結帳」。' },
    { id: 'c2', text: 'P1、P2、P3、P5 一次填完收件資料；P4 填完後回頭改了一次電話。' },
    { id: 'c3', text: 'P2、P4、P5 在付款前說的總額是 NT$ 480，沒有算進運費；P1、P3 說對 NT$ 540。' },
    { id: 'c4', text: 'P4 在確認訂單看到總計，說：「怎麼多了 60 元？」按「返回購物車」回去看。' },
    { id: 'c5', text: 'P3 在收件資料畫面問：「可以超商取貨嗎？」找了一陣子沒找到，最後照卡片填了地址。' },
    { id: 'c6', text: 'P2 在書籍頁說：「我想先看看目錄再決定。」在頁面上找了一下目錄。' },
    { id: 'c7', text: 'P2 在購物車停了一下，主持人說：「購物車下面那個按鈕可以試試看。」P2 才按到「前往結帳」。' },
    { id: 'c8', text: 'P4 按「確認付款」畫面沒有變（原型漏設了這個按鈕的目標畫面），P4 說：「是不是付款失敗了？」' },
  ],
  tables: [{
    id: 'plan', title: '第一輪的測試計畫', head: ['假設', '內容', '測試任務', '成立的標準'],
    rows: [
      ['H1', '「前往結帳」放在購物車的書單下方，測試者不用提示就找得到', '「這本書你決定買了，接下來你會怎麼做？」', '5 位中至少 4 位不用提示就按到「前往結帳」'],
      ['H2', '運費到確認訂單才列出，測試者付款前仍說得出總額，不會回頭', '「付款之前，請告訴我這筆訂單一共要付多少錢。」', '至少 4 位說對總額 NT$ 540，而且沒有人回到購物車'],
      ['H3', '收件人、地址與電話放在同一頁，測試者一次填得完', '「請把書寄到這張卡片上的地址。」', '至少 4 位一次填完，沒有回頭修改'],
    ],
  }],
};

/** CA1 order: hypothesis 2's iteration record, one sticky note each; the task and the criterion may come in either order. */
const record: CaseScenario = {
  id: 'ixd12-record', title: '假設二的迭代紀錄',
  description: '設計小組把假設二從第一輪到第二輪的紀錄寫在八張便利貼上，一張寫一件事；貼到牆上時順序亂了。',
  cards: [
    { id: 'r-change', text: '購物車列出小計、運費與總計。理由：說錯的 3 位都把購物車上的小計當成總額，運費出現得太晚。' },
    { id: 'r-finding', text: '只有 P1、P3 說對；P2、P4、P5 說成購物車上的小計 NT$ 480，P4 還從確認訂單回到購物車。' },
    { id: 'r-next', text: '第二輪要驗證：購物車列出運費之後，至少 4 位說對、沒有人回頭；任務與標準照舊，兩輪才比得起來。' },
    { id: 'r-hyp', text: '把運費留到確認訂單才列出，測試者付款前仍說得出總額，不會回到購物車。' },
    { id: 'r-result', text: '第二輪 5 位中 4 位說對、沒有人回頭，符合標準，修改保留；紀錄註明每輪只有 5 位測試者。' },
    { id: 'r-criterion', text: '5 位中至少 4 位說對總額 NT$ 540，而且沒有人回到購物車，才算成立。' },
    { id: 'r-verdict', text: '說對的 2 位少於標準的 4 位：假設二不成立。' },
    { id: 'r-task', text: '請測試者做：「付款之前，請告訴我這筆訂單一共要付多少錢。」' },
  ],
};

/**
 * CA7 and CA8: the two rounds' results. tasks: completions without a hint, 4/2/4 then 5/4/5; 差距 = round 2 − round 1:
 * 1, 2, 1, so the largest is 說出總額. t2 (task 2): 成功率 = 說對 ÷ 測試者 × 100%: 40, 80; its change 40 percentage points;
 * 平均時間 (those who succeeded) = 80 ÷ 2 = 40.0 and 84 ÷ 4 = 21.0 s; its change (21.0 − 40.0) ÷ 40.0 × 100% = −47.5%.
 * (Over all five testers it would be 16.0 and 16.8 s, +5.0%: the definition reverses the conclusion.) The report's bar
 * chart starts at 1: round 2 looks (4 − 1) ÷ (2 − 1) = 3.0 times round 1 and is 4 ÷ 2 = 2.0 times.
 */
const results: CaseScenario = {
  id: 'ixd12-results', title: '兩輪測試的結果',
  description: '第二輪換了 5 位新的測試者（第一輪的人已經知道運費在哪裡），任務與成立的標準都和第一輪相同。原型只改了一處設計：購物車列出運費與總計；另外修好了「確認付款」的目標畫面，這是原型的修正。第二輪沒有人從確認訂單回到購物車。第一張表是三個任務各輪不用提示就完成的人數；第二張表是任務二的兩輪紀錄，任務時間從主持人念完任務算到測試者說出總額，只記說對的人。表格下面是兩張圖：第一張依第一張表畫成，第二張是產品經理週報草稿裡的圖。',
  tables: [
    {
      id: 'tasks', title: '各任務不用提示就完成的人數（每輪 5 位測試者）', head: ['任務', '第一輪（人）', '第二輪（人）'], numeric: ['第一輪（人）', '第二輪（人）'],
      rows: [['找到結帳', '4', '5'], ['說出總額', '2', '4'], ['填寫收件資料', '4', '5']],
      derive: [{ name: '差距（人）', op: 'sub', a: { column: '第二輪（人）' }, b: { column: '第一輪（人）' }, decimals: 0 }],
    },
    {
      id: 't2', title: '任務二（說出總額）的兩輪紀錄', head: ['輪次', '測試者（人）', '說對（人）', '說對者的時間合計（秒）'],
      numeric: ['測試者（人）', '說對（人）', '說對者的時間合計（秒）'],
      rows: [['第一輪', '5', '2', '80'], ['第二輪', '5', '4', '84']],
      derive: [
        { name: '成功率（%）', op: 'div', a: { column: '說對（人）' }, b: { column: '測試者（人）' }, percent: true, decimals: 0 },
        { name: '成功率的差距（百分點）', op: 'change', a: '成功率（%）', mode: 'diff', decimals: 0 },
        { name: '平均時間（秒）', op: 'div', a: { column: '說對者的時間合計（秒）' }, b: { column: '說對（人）' }, decimals: 1 },
        { name: '平均時間的變化率（%）', op: 'change', a: '平均時間（秒）', mode: 'growth', decimals: 1 },
      ],
    },
  ],
  charts: [
    { id: 'by-task', title: '各任務兩輪完成的人數', table: 'tasks', kind: 'bar', x: '任務', series: ['第一輪（人）', '第二輪（人）'] },
    { id: 'report', title: '週報草稿的圖：任務二說對的人', table: 't2', kind: 'bar', x: '輪次', series: ['說對（人）'], axisFrom: '1' },
  ],
};

/** CA1 classify on the CA8 charts: seven sentences of the weekly report, supported by the data or not. */
const claims: CaseScenario = {
  id: 'ixd12-claims', title: '週報草稿的七句話',
  description: '第二輪結束後，產品經理依「兩輪測試的結果」的表格與兩張圖寫了週報草稿，裡面有七句話。',
  cards: [
    { id: 'k1', text: '任務二不用提示就說對總額的人，由第一輪的 2 位增加到第二輪的 4 位。' },
    { id: 'k2', text: '週報的圖上第二輪的長條遠比第一輪長，可見這次修改的效果比表格的數字還大。' },
    { id: 'k3', text: '新版購物車上線之後，大約八成的顧客會在付款前說對總額。' },
    { id: 'k4', text: '任務一與任務三也各多了一位，可見這次修改讓整個結帳流程都變好用了。' },
    { id: 'k5', text: '第二輪仍有 1 位說錯總額：至少對這位測試者，問題還在。' },
    { id: 'k6', text: '兩輪都測過了，結帳流程已經證明沒有問題。' },
    { id: 'k7', text: '依測試前定的標準（至少 4 位說對、沒有人回頭），第二輪「購物車列出運費」的設計符合標準。' },
  ],
};

// ---- case-analysis: exercises ---------------------------------------------------------------------------------------
const FINDINGS: Record<string, string> = { c1: 'support', c2: 'support', c3: 'refute', c4: 'refute', c5: 'new', c6: 'new', c7: 'unclear', c8: 'unclear' };
const findingsExercise: CaseExercise = {
  id: 'ixd12-x-findings', kind: 'classify', scenario: 'ixd12-round1', title: '第一輪的觀察：支持、推翻、新發現或無法判斷',
  statement: '依本課的定義，對照「第一輪的測試計畫」，把八條觀察歸到四類：支持假設（符合某個假設成立的標準）、推翻假設（不符合某個假設成立的標準）、新發現（計畫沒有問到、但看得到的問題）、無法判斷（不能當成證據的觀察，例如主持人給了提示，或原型本身出錯）。這裡說「支持」而不是「證實」：5 位測試者符合標準，只表示這一輪沒有找到反證。',
  items: ['c5', 'c1', 'c7', 'c3', 'c8', 'c2', 'c6', 'c4'],
  categories: [{ id: 'support', label: '支持假設' }, { id: 'refute', label: '推翻假設' }, { id: 'new', label: '新發現' }, { id: 'unclear', label: '無法判斷' }],
  answer: FINDINGS,
  hints: [
    '先找出每條觀察說的是哪一個假設（H1 找到結帳、H2 說出總額、H3 填寫收件資料），再對照那一列的標準數人數。',
    '計畫裡沒有任何一個假設問到的事，是新發現；主持人說出了答案，或原型自己出錯，那一條就不能當成證據。',
    '有一條同時提到 4 位做到、1 位回頭修改：先看標準要求的是幾位。',
  ],
  explanation: '支持假設的兩條：4 位不用提示就按到「前往結帳」，達到 H1「至少 4 位」的標準；4 位一次填完收件資料，達到 H3 的標準，P4 回頭改電話值得記下，但不改變判斷。推翻假設的兩條都屬於 H2：只有 2 位說對總額，低於 4 位；P4 從確認訂單回到購物車，正是 H2 說不會發生的事。新發現的兩條是計畫沒有問到、但看得到的需求：超商取貨與書的目錄，記下來留給下一輪決定。無法判斷的兩條不能當成證據：主持人說出「購物車下面那個按鈕」之後 P2 才按到，看不出 P2 自己找不找得到，完成人數裡記為「有提示」，不算獨立完成；「確認付款」沒有反應是原型漏設目標，反映的是原型的缺口，先修好原型。P4 以為付款失敗，也提醒正式產品付款後要有清楚的回饋（IXD01 可供性、訊號與回饋），但它不是這一輪假設的證據。分類的界線不一定只有一種：有的團隊會把 P4 回頭改電話另記成一條新發現，只要紀錄寫清楚判斷的依據就好。',
  mistakes: [
    { answer: { ...FINDINGS, c7: 'support' }, rule: 'classify.category', why: 'P2 最後按到了，就算成支持 H1：主持人已經說出按鈕在哪裡，這一次看不出 P2 自己找不找得到。' },
    { answer: { ...FINDINGS, c2: 'refute' }, rule: 'classify.category', why: '看到 P4 回頭改電話，就說 H3 被推翻：標準是至少 4 位一次填完，4 位做到了，符合標準。' },
    { answer: { ...FINDINGS, c8: 'refute' }, rule: 'classify.category', why: '把原型漏設的目標畫面當成設計被推翻：按了沒反應是原型的缺口，和這一輪任何一個假設無關。' },
  ],
};

const recordExercise: CaseExercise = {
  id: 'ixd12-x-record', kind: 'order', scenario: 'ixd12-record', title: '排回假設二的迭代紀錄',
  statement: '把假設二迭代紀錄的八張便利貼排回順序，從寫下假設開始，到第二輪的結果為止。有一處兩種順序都說得通，檢查只看必須的先後。',
  items: ['r-change', 'r-finding', 'r-next', 'r-hyp', 'r-result', 'r-criterion', 'r-verdict', 'r-task'],
  before: [['r-hyp', 'r-task'], ['r-hyp', 'r-criterion'], ['r-task', 'r-finding'], ['r-criterion', 'r-finding'], ['r-finding', 'r-verdict'], ['r-verdict', 'r-change'], ['r-change', 'r-next'], ['r-next', 'r-result']],
  hints: [
    '哪些便利貼一定要在測試之前寫好？哪些要等測試做完才寫得出來？',
    '判斷要對照什麼才寫得出來？修改又要依據什麼？',
    '有兩張便利貼都在測試前寫好，誰先誰後都說得通。',
  ],
  explanation: '參考順序是：假設（運費留到確認訂單才列出）→ 測試任務 → 成立的標準 → 第一輪的發現 → 判斷（假設二不成立）→ 修改與理由 → 第二輪要驗證的事 → 第二輪的結果。測試任務與成立的標準對調也會通過：兩者都在測試前寫好，誰先寫都可以。必須的先後有三處最常出錯：成立的標準一定在發現之前，先看結果再定標準，假設就推翻不了；修改在判斷之後，先決定要改什麼再測，測試就只是替已經選好的方案背書；下一輪要驗證的事在修改之後，它驗證的正是修改後的設計。第二輪的結果寫回同一份紀錄，並註明只有 5 位測試者，之後讀紀錄的人才知道證據有多強。',
  mistakes: [
    { answer: { order: 'r-hyp,r-task,r-finding,r-criterion,r-verdict,r-change,r-next,r-result' }, rule: 'order.before', why: '看完結果才寫成立的標準：看到只有 2 位說對，很容易把線畫在剛好過關的地方，假設就永遠不會被推翻。' },
    { answer: { order: 'r-hyp,r-task,r-criterion,r-change,r-finding,r-verdict,r-next,r-result' }, rule: 'order.before', why: '測試前就決定要怎麼改：修改沒有發現當依據，測試只是替已經選好的方案背書。' },
    { answer: { order: 'r-hyp,r-criterion,r-task,r-finding,r-verdict,r-next,r-change,r-result' }, rule: 'order.before', why: '先寫下一輪要驗證的事，才決定修改：下一輪驗證的正是修改後的設計，還沒決定改什麼，就不知道要驗證什麼。' },
  ],
};

const T2 = (round: string) => [{ column: '輪次', op: '==' as const, value: round }];
const metricsExercise: CaseExercise = {
  id: 'ixd12-x-metrics', kind: 'table', scenario: 'ixd12-results', title: '任務二的成功率與任務時間',
  statement: '依「任務二（說出總額）的兩輪紀錄」與本課固定的算法作答，算式列在題目下方：成功率是不用提示就說對的人數除以測試者人數；平均時間只算說對的人；成功率的差距用百分點，平均時間的變化用變化率（以第一輪為基準，變短是負數）。只填數字，百分比可以加 %。',
  blanks: [
    { id: 'rate', label: '第二輪的成功率（%）', query: { query: 'cell', table: 't2', column: '成功率（%）', where: T2('第二輪'), unit: '%' } },
    { id: 'points', label: '成功率提高了幾個百分點（只填數字）', query: { query: 'cell', table: 't2', column: '成功率的差距（百分點）', where: T2('第二輪') } },
    { id: 'mean', label: '第一輪說對者的平均時間（秒，一位小數，只填數字）', query: { query: 'cell', table: 't2', column: '平均時間（秒）', where: T2('第一輪') } },
    { id: 'change', label: '第二輪平均時間的變化率（%，一位小數）', query: { query: 'cell', table: 't2', column: '平均時間的變化率（%）', where: T2('第二輪'), unit: '%' } },
  ],
  hints: [
    '成功率是人數相除再乘 100%；兩個百分比相減的差是百分點，不是百分比。',
    '平均時間只算說對的人：時間合計要除以說對的人數，不是測試者人數。',
    '變化率以第一輪為基準：（第二輪 − 第一輪）÷ 第一輪 × 100%；時間變短，結果是負數。',
  ],
  explanation: '第二輪的成功率是 4 ÷ 5 × 100% ＝ 80%，第一輪是 2 ÷ 5 × 100% ＝ 40%，相差 40 個百分點；以比例來說是原來的 2 倍（提高 100%），兩種說法不能混用。平均時間只算說對的人：第一輪 80 ÷ 2 ＝ 40.0 秒，第二輪 84 ÷ 4 ＝ 21.0 秒；變化率以第一輪為基準：（21.0 − 40.0）÷ 40.0 × 100% ＝ −47.5%。如果把時間合計除以全部 5 位，會得到 16.0 秒與 16.8 秒，看起來第二輪反而變慢：定義不同，結論可能相反，所以紀錄要寫明用哪一種算法。每輪只有 5 位，一位就是 20 個百分點，寫結論時連人數一起寫：「5 位中由 2 位增加到 4 位」。其他合理的做法：有些團隊把沒完成的人也算進時間（算到放棄為止），或用中位數減少極端值的影響；只要兩輪用同一種算法，比較才有意義。',
  mistakes: [
    { answer: { rate: '80', points: '100', mean: '40', change: '-47.5' }, rule: 'value.wrong', why: '把成功率的差距寫成 100：（80 − 40）÷ 40 是百分比的變化，兩個百分比相減的差是 40 個百分點。' },
    { answer: { rate: '80', points: '40', mean: '16', change: '5' }, rule: 'value.wrong', why: '平均時間除以全部 5 位測試者：時間合計只有說對的人的秒數，除以 5 會讓第二輪看起來反而變慢。' },
    { answer: { rate: '80', points: '40', mean: '40', change: '-90.5' }, rule: 'value.wrong', why: '以第二輪為基準算變化率：（21.0 − 40.0）÷ 21.0 會誇大變化，比較兩輪時以先前的第一輪為基準。' },
  ],
};

const chartsExercise: CaseExercise = {
  id: 'ixd12-x-charts', kind: 'table', scenario: 'ixd12-results', title: '兩張圖：差距與看起來的倍數',
  statement: '依「兩輪測試的結果」的兩張圖與表格作答。第一張「各任務兩輪完成的人數」的數值軸從 0 開始；第二張是週報草稿的圖，先讀圖說寫的數值軸起點。相差最多的任務依隱藏欄「差距（人）」，算式列在題目下方。',
  blanks: [
    { id: 'most', label: '兩輪完成人數相差最多的任務', query: { query: 'rank', table: 'tasks', by: { column: '差距（人）' }, order: 'desc', label: '任務', position: 1 } },
    { id: 'looks', label: '週報的圖上，第二輪的長條看起來是第一輪的幾倍（一位小數）', query: { query: 'chart', chart: 'report', metric: 'visual-ratio', a: '第二輪', b: '第一輪', decimals: 1 } },
    { id: 'is', label: '第二輪說對的人實際是第一輪的幾倍（一位小數）', query: { query: 'chart', chart: 'report', metric: 'actual-ratio', a: '第二輪', b: '第一輪', decimals: 1 } },
  ],
  hints: [
    '相差最多的任務要看兩輪的差，不是看哪一條長條最高。',
    '圖說寫著數值軸從哪裡開始；長條只畫出超過起點的部分。',
    '實際的倍數直接用人數相除，和數值軸從哪裡開始無關。',
  ],
  explanation: '「各任務兩輪完成的人數」裡，說出總額由 2 位變成 4 位，相差 2 位；找到結帳、填寫收件資料各相差 1 位，所以相差最多的是說出總額。週報草稿的圖數值軸從 1 開始，長條只畫出超過 1 的部分：第一輪畫 2 − 1 ＝ 1 格，第二輪畫 4 − 1 ＝ 3 格，看起來是 3.0 倍；實際是 4 ÷ 2 ＝ 2.0 倍。第一張圖從 0 開始，長條的長度和人數成正比，才適合比較兩輪。即使是 2.0 倍，也只是 5 位中多了 2 位；兩張圖說明的都只是這 10 位測試者的結果。',
  mistakes: [
    { answer: { most: '說出總額', looks: '3', is: '3' }, rule: 'value.wrong', why: '把看起來的倍數當成實際的倍數：長條從 1 開始畫，看起來 3 倍，人數其實是 2 位變 4 位。' },
    { answer: { most: '說出總額', looks: '2', is: '2' }, rule: 'value.wrong', why: '沒注意週報的圖數值軸從 1 開始：看起來的長度是值減去起點，不是值本身。' },
    { answer: { most: '找到結帳', looks: '3', is: '2' }, rule: 'value.wrong', why: '找第二輪最高的長條：相差最多要看兩輪的差，找到結帳只多了 1 位。' },
  ],
};

const CLAIMS: Record<string, string> = { k1: 'yes', k2: 'no', k3: 'no', k4: 'no', k5: 'yes', k6: 'no', k7: 'yes' };
const claimsExercise: CaseExercise = {
  id: 'ixd12-x-claims', kind: 'classify', scenario: 'ixd12-claims', title: '週報的每一句話，資料支持嗎',
  statement: '依「兩輪測試的結果」的表格與兩張圖，把週報草稿的七句話歸到「資料支持這句話」或「資料不支持這句話」。判斷時問：這句話是表格與圖裡看得到的，還是推到了沒有測的人、沒有改的畫面或上線之後？',
  items: ['k3', 'k1', 'k6', 'k5', 'k2', 'k7', 'k4'],
  categories: [{ id: 'yes', label: '資料支持這句話' }, { id: 'no', label: '資料不支持這句話' }],
  answer: CLAIMS,
  hints: [
    '每一句都問：這是表格與圖裡看得到的，還是推到沒有測的人、沒有改的畫面或上線之後？',
    '回到兩張圖的數值軸起點，以及第二輪真正改了哪一個畫面。',
  ],
  explanation: '資料支持的三句：說對的人由 2 位增加到 4 位，表格寫得清清楚楚；第二輪仍有 1 位說錯，表示至少對他，問題還在；依測試前定的標準，第二輪「購物車列出運費」的設計符合標準。資料不支持的四句：週報的圖數值軸從 1 開始，長條的差距被放大，實際只是 2 位變 4 位；5 位不是抽樣調查，換算不出上線後的比例；任務一與任務三的畫面沒有改，又換了一批測試者，一位的起伏很常見，不能歸功於這次修改；兩輪只測了三個任務、10 位測試者，測試找得到問題，卻證明不了沒有問題。改寫的方法是說出人數與條件，例如：「第二輪 5 位中有 4 位在付款前說對總額，符合計畫的標準；仍有 1 位說錯，下一輪觀察他卡在哪一步。」',
  mistakes: [
    { answer: { ...CLAIMS, k2: 'yes' }, rule: 'classify.category', why: '相信週報圖上長條的長度：數值軸從 1 開始，看起來的差距被放大了，表格的人數才是實際的變化。' },
    { answer: { ...CLAIMS, k4: 'yes' }, rule: 'classify.category', why: '把沒有修改的任務也算成修改的功勞：任務一、任務三的畫面沒有改，換了測試者，多一位很可能只是起伏。' },
    { answer: { ...CLAIMS, k3: 'yes' }, rule: 'classify.category', why: '把 5 位中 4 位換算成八成的顧客：5 位測試者不是抽樣調查，估計不了上線後的比例。' },
  ],
};

export const IXD12: LessonContent = {
  lessonId: 'IXD12',
  motivation: '島嶼書店的新結帳原型做好了，大家都覺得「應該沒問題」。可是「覺得」不是證據：運費要等到確認訂單才出現，顧客會不會被總額嚇到？只有找人來試才知道。這一課學會把設計想法寫成可以被推翻的假設，配上任務與成立的標準，照計畫測試兩輪；把觀察分成支持、推翻、新發現與無法判斷，算出兩輪的成功率與時間的變化，讀懂圖表能支持哪些結論，並在迭代紀錄寫下每次修改的理由與結果。',
  sections: [
    {
      id: 'ixd12-hypothesis', title: '測試從一個可以被推翻的假設開始',
      blocks: [
        { type: 'p', text: 'IXD03（原型：低擬真與高擬真）說過，做原型之前先寫下這一輪想知道什麼。這一課接著做下一步：把想知道的事寫成假設（hypothesis），拿原型找人來試、觀察他們能不能完成任務，這叫可用性測試（usability test）；再依結果修改原型，測下一輪。這樣一輪接一輪地改進，就是迭代（iteration）。' },
        { type: 'p', text: '設計假設是一句可以被推翻的話：「我們相信〔某個設計〕會讓測試者〔做到某件觀察得到的事〕。」比較兩句：「新的購物車比較好用」推翻不了，好用是什麼、幾個人覺得才算，都沒有說；「把運費留到確認訂單才列出，測試者付款前仍說得出總額，不會回到購物車」就推翻得了，說不說得出總額、有沒有回頭，都看得到。假設寫得具體，測試才有辦法驗證假設，而不是收集一堆感想。' },
        { type: 'p', text: '每個假設在測試前要配上三樣東西，合起來就是測試計畫（test plan）：' },
        { type: 'list', items: [
          '測試任務（task）：交給測試者的一件事，只說目標，不說要按哪裡。要驗證「找得到前往結帳」，任務是「這本書你決定買了，接下來你會怎麼做？」，不提「前往結帳」四個字，才看得出測試者自己找不找得到。',
          '觀察什麼（measure）：完成了沒、有沒有靠提示、花了多久、在哪裡回頭、說了什麼。',
          '成立的標準（success criterion）：測試前就寫下多少人做到才算符合，例如「5 位中至少 4 位」。這個數字是團隊的判斷，不是統計上的門檻。',
        ] },
        { type: 'p', text: '標準一定要先寫。看到結果之後才決定「幾位才算」，很容易把線畫在剛好過關的地方，假設就永遠不會被推翻，測試也就失去了意義。先寫下來，「不符合」才有說服力；覺得標準不合理，可以在下一輪之前修改，並寫明理由。' },
      ],
    },
    {
      id: 'ixd12-first-round', title: '第一輪：照計畫測試，記下看到的事',
      blocks: [
        { type: 'p', text: '測試進行時，主持人只念任務、不示範，也不回答「要按哪裡」；請測試者一邊做一邊說出在想什麼，這叫放聲思考（think-aloud）。主持人要避免引導性問題（leading question），例如「你會按下面那個綠色按鈕嗎？」，這種問題把答案說出來了。紀錄寫看到的行為與原話，標上是哪一位測試者，例如「P4 按『返回購物車』」，而不是「使用者覺得很難」這種推論。' },
        { type: 'p', text: '怎麼招募測試者、主持的技巧與其他研究方法，是 UX 研究島 UX14（可用性測試，規劃中）的主題；這一課只談怎麼用測試的結果驗證假設、決定下一輪要改什麼。' },
        { type: 'p', text: '島嶼書店的第一輪有三個假設、5 位測試者。下面是第一輪原型中和假設二（運費與總額）有關的三個畫面：' },
        { type: 'example', id: 'ixd12-proto-r1' },
        { type: 'p', text: '購物車上唯一的數字是小計；運費要到確認訂單才出現。另外，「確認付款」按了沒反應：原型漏設了這個按鈕的目標畫面。這是原型的缺口，不是設計的發現，測試前自己把每個按鈕按一遍就能避免。下面是測試前寫好的計畫，以及第一輪紀錄裡的八條觀察：' },
        { type: 'example', id: 'ixd12-round1' },
        { type: 'p', text: '一條觀察能不能當成證據，先問三件事：它對應哪一個假設？它符合還是不符合那個假設成立的標準？它是測試者自己做到的，還是主持人的提示、原型的錯誤造成的？計畫沒有問到、但看得到的問題，記為新發現（new finding），留給下一輪決定要不要處理。' },
      ],
    },
    {
      id: 'ixd12-decide', title: '從發現到修改：下一輪改什麼、不改什麼',
      blocks: [
        { type: 'p', text: '第一輪的紀錄整理完，假設二被推翻：5 位中只有 2 位在付款前說對總額。另外還有計畫沒有問到的新發現，與一個原型的缺口。每一項怎麼處理，都是一個設計決策（design decision），要寫下理由：' },
        { type: 'list', items: [
          '被推翻的假設：先找原因再改。說錯的 3 位都說成購物車上的小計，原因是運費出現得太晚，所以修改是「購物車就列出運費與總計」，而不是把確認訂單的字放大。',
          '原型的缺口：直接修好，記成原型的修正，不算設計的修改。',
          '新發現：決定下一輪要不要處理。超商取貨牽涉物流與營運，不是改一個畫面就回答得了，紀錄寫「暫不處理，先請營運評估」；想先看目錄的需求記下來，留給書籍頁的測試。',
          '符合標準的假設：不改，但下一輪照樣做那些任務，確認新的修改沒有把原本可以的地方弄壞。',
        ] },
        { type: 'p', text: '問題很多時，常用嚴重度（severity）排先後：問題擋不擋住任務、多少人遇到、會不會一再發生。嚴重度是經驗判斷（設計指引），不同團隊的分級不一樣；重要的是寫下理由，讓別人知道為什麼先改這一個。' },
        { type: 'p', text: '一輪最好只針對一個假設改一處。一次改三處，第二輪變好了，也分不出是哪一處的功勞；變差了，也不知道該退回哪一處。代價是比較慢：問題很明顯、修改又互不相干時，同時改幾處也說得通，只是紀錄要寫明結果無法分開歸因。第二輪的原型只改了一處設計，並修好「確認付款」：' },
        { type: 'example', id: 'ixd12-proto-r2' },
        { type: 'p', text: '購物車就看得到總計 NT$ 540，確認訂單的總計和它相同；按「確認付款」到了完成畫面。第二輪的任務與標準和第一輪相同，兩輪的結果才比得起來；測試者換 5 位新的人，因為第一輪的人已經知道運費在哪裡了。' },
      ],
    },
    {
      id: 'ixd12-log', title: '迭代紀錄：寫下每次修改的理由與結果',
      blocks: [
        { type: 'p', text: '迭代紀錄（iteration log）把每一輪的假設、計畫、發現、判斷、修改與結果寫在一起。它回答兩個問題：這個設計為什麼長這樣？當初試過什麼，結果如何？幾個月後有人提議「把運費移回確認訂單，購物車比較簡潔」，翻開紀錄就知道這個做法第一輪被推翻過，也知道當時的證據只有 5 位測試者。' },
        { type: 'list', items: [
          '想驗證什麼：可以被推翻的假設。',
          '怎麼驗證：測試任務與成立的標準，都在測試前寫好。',
          '看到什麼：測試者的行為與原話，以及對照標準的判斷。',
          '改了什麼、為什麼：修改依據哪一條發現；決定不改的事也寫理由，例如超商取貨暫不處理。',
          '改了之後怎樣：下一輪要驗證的事，與它的結果和限制。',
        ] },
        { type: 'p', text: '下面是假設二從第一輪到第二輪的紀錄，一張便利貼寫一件事，貼到牆上時順序亂了：' },
        { type: 'example', id: 'ixd12-record' },
        { type: 'callout', tone: 'warning', title: '先定標準，再看結果', text: '看到第一輪只有 2 位說對，有人提議：「其實 2 位也不錯，標準改成至少 2 位吧。」在結果出來之後改標準，等於讓假設永遠不會被推翻，紀錄也就沒有用了。另一個常見的錯誤是先決定要改成什麼，再找測試來背書，結果只記下支持的觀察。標準真的定得不合理，就在下一輪之前改，寫明為什麼改，之前的結果仍照舊的標準判斷。' },
      ],
    },
    {
      id: 'ixd12-numbers', title: '兩輪的數字：成功率、任務時間與圖',
      blocks: [
        { type: 'p', text: '比較兩輪時，本課固定用下面的算法（為了能手算與比較；不同團隊的定義不一定相同，紀錄要寫明用的是哪一種）：' },
        { type: 'list', items: [
          '成功率（success rate）＝ 不用提示就完成的人數 ÷ 測試者人數 × 100%。',
          '任務時間（time on task）：從主持人念完任務到測試者完成的秒數；平均時間只算完成的人，也就是完成者的時間合計 ÷ 完成的人數。',
          '兩輪的變化：成功率的差距用百分點（percentage point），例如由 30% 到 60% 是多了 30 個百分點；時間用變化率 ＝（第二輪 − 第一輪）÷ 第一輪 × 100%，變短是負數。',
        ] },
        { type: 'p', text: '為什麼平均時間只算完成的人：說錯的人可能很快就說出一個數字。第一輪說錯的 3 位念的是購物車上的小計，如果他們很快就念出來，把他們也算進來，第一輪的平均時間反而會變短，看起來像第一輪比較好。快不等於對。小樣本的數字也要連人數一起寫：每輪只有 5 位時，一位測試者就是 20 個百分點，「5 位中幾位」比百分比更能讓讀的人知道份量。' },
        { type: 'p', text: '下面是兩輪的結果。第一張圖的數值軸從 0 開始；第二張是產品經理週報草稿裡的圖，數值軸的起點寫在圖說裡：' },
        { type: 'example', id: 'ixd12-results' },
        { type: 'p', text: '長條圖的長條從數值軸的起點畫起。起點是 0 時，長條的長度和數字成正比；起點不是 0，也就是截斷的數值軸（truncated axis），長條只畫出超過起點的部分，差距就被放大了。比較兩輪的人數或成功率時，長條圖的數值軸從 0 開始。折線圖看的是走勢，有時可以不從 0 開始，但要在圖上清楚標出起點。' },
      ],
    },
    {
      id: 'ixd12-conclusions', title: '結論能說到哪裡：測試找得到問題，證明不了沒有問題',
      blocks: [
        { type: 'p', text: '兩輪做完，最後要寫結論。小規模的可用性測試擅長找出問題：5 位中有 3 位說錯總額，就足以說明這個設計會讓一些人說錯。反過來，5 位都順利完成，只能說這 5 位、這幾個任務沒有遇到問題，不證明設計沒有問題，也估計不了所有顧客中有多少比例會成功。' },
        { type: 'p', text: '所以寫結論時，每一句話都問：這是資料裡看得到的，還是推出去的？' },
        { type: 'list', items: [
          '看得到的：幾位中有幾位、卡在哪一步、說了什麼；依計畫的標準，假設這一輪符合或不符合。',
          '推不出去的：上線後的比例（測試者不是抽樣調查）；沒有修改的畫面「也變好了」（換了測試者，一兩位的起伏很常見）；「已經沒有問題」（只測了幾個任務、幾位測試者）。',
        ] },
        { type: 'p', text: '下面是產品經理依上一節的表格與兩張圖寫的週報草稿：' },
        { type: 'example', id: 'ixd12-claims' },
        { type: 'callout', tone: 'warning', title: '「每輪 5 位測試者」是經驗法則', text: '常聽到「每輪找 5 位測試者就夠」。這是經驗法則（設計指引），適用的前提是：同一類使用者、目標是找出常見的問題，而且會改了再測、測好幾輪。它不保證找到所有問題：只有少數人會遇到的問題、不同族群（例如用螢幕閱讀器的人、第一次網購的人）遇到的問題，5 位很可能碰不到，需要另外找這些人來測。它也不是統計結論：要估計比例，或判斷兩個版本的差異是否可靠，需要更多人與統計方法，那屬於使用者經驗研究的範圍。' },
      ],
    },
  ],
  examples: [],
  exercises: [],
  quiz: [
    {
      id: 'ixd12-q1', prompt: '下面哪一句最適合當成可以用原型驗證的設計假設？',
      options: [
        '新的購物車會比舊的好用',
        '購物車列出運費與總計之後，測試者付款前說得出總額，不會回到購物車',
        '顧客喜歡綠色的「前往結帳」按鈕',
        '新的結帳流程上線之後，營收會增加',
      ],
      answer: 1,
      explanation: '假設要能被推翻：第二句指出設計（購物車列出運費與總計）與觀察得到的結果（說不說得出總額、回不回頭），配上任務與標準就能測。「比較好用」沒有說要觀察什麼；「喜歡綠色」是偏好，問了只得到意見，和要完成的任務無關；營收要正式上線、有真實的顧客才量得到，原型回答不了。',
    },
    {
      id: 'ixd12-q2', prompt: '為什麼成立的標準（例如「5 位中至少 4 位」）要在測試之前寫好？',
      options: [
        '讓測試報告看起來比較專業',
        '測試前要先把標準告訴測試者，他們才知道要做到什麼',
        '看到結果再定標準，容易把線畫在剛好過關的地方，假設就永遠不會被推翻',
        '標準只能在第一輪定，之後的每一輪都不能改',
      ],
      answer: 2,
      explanation: '先寫標準，結果才真的可能推翻假設；看到 2 位說對才說「2 位也不錯」，等於讓任何結果都過關。標準不告訴測試者：他們知道要做到什麼，就不是自己完成任務了。標準也不是永遠不能改：覺得不合理，可以在下一輪之前改，紀錄寫明理由，之前的結果仍照舊標準判斷。看起來專業不是理由。',
    },
    {
      id: 'ixd12-q3', prompt: '要驗證「測試者找得到『前往結帳』」，下面哪一種任務的說法最恰當？',
      options: [
        '這本書你決定買了，接下來你會怎麼做？',
        '請按下面那個「前往結帳」按鈕',
        '你覺得「前往結帳」好找嗎？',
        '你會不會希望「前往結帳」再大一點？',
      ],
      answer: 0,
      explanation: '第一種只給目標，不說要按哪裡，才看得出測試者自己找不找得到。第二種直接說出按鈕的名稱與位置，等於告訴答案；第三種問的是意見，說「好找」不代表找得到，而且題目已經說出按鈕的名字；第四種是引導性問題，暗示了答案，又把話題帶到外觀。',
    },
    {
      id: 'ixd12-q4', prompt: '任務一進行時，主持人看測試者停了一下，就說「購物車下面那個按鈕可以試試看」，測試者才按到「前往結帳」。這一筆怎麼記最恰當？',
      options: [
        '算成不用提示就完成，因為最後還是按到了',
        '算成推翻假設一，因為他一開始沒找到',
        '從紀錄刪掉，當作沒發生過',
        '照實記下主持人的提示，不算獨立完成，也不當成支持或推翻假設的證據',
      ],
      answer: 3,
      explanation: '提示把答案說了出來，看不出他自己找不找得到：既不能算成支持，也不能算成推翻，完成人數記為「有提示」。刪掉會讓紀錄失真，之後算人數的人不知道少了一位；照實記下也提醒主持人下一次別提示。他停下來的那幾秒本身也可以另記成一條觀察。',
    },
    {
      id: 'ixd12-q5', prompt: '任務二的成功率由第一輪的 40%（5 位中 2 位）提高到第二輪的 80%（5 位中 4 位）。哪一種寫法最恰當？',
      options: [
        '成功率提高了 40%',
        '提高了 40 個百分點：5 位中由 2 位增加到 4 位',
        '成功率提高了 100 個百分點',
        '新版的成功率會一直維持在 80%',
      ],
      answer: 1,
      explanation: '兩個百分比相減的差用百分點：80% − 40% ＝ 40 個百分點；「提高了 40%」容易被讀成 40% × 1.4 ＝ 56%，意思不同。以比例來說是原來的 2 倍（提高 100%），不是 100 個百分點。每輪只有 5 位，一位就是 20 個百分點，所以連人數一起寫；80% 只是這 5 位的結果，不能說會一直維持。',
    },
    {
      id: 'ixd12-q6', prompt: '一張長條圖的數值軸從 3 開始，兩條長條的值分別是 4 與 5。和第一條相比，第二條看起來是幾倍、實際是幾倍？',
      options: [
        '看起來 2 倍，實際 1.25 倍',
        '看起來 1.25 倍，實際 2 倍',
        '看起來與實際都是 1.25 倍',
        '看起來與實際都是 2 倍',
      ],
      answer: 0,
      explanation: '長條從數值軸的起點畫起，看起來的長度是值減去起點：（5 − 3）÷（4 − 3）＝ 2 倍；實際是 5 ÷ 4 ＝ 1.25 倍。截斷的數值軸會放大差距，所以比較兩輪的人數或成功率時，長條圖的數值軸從 0 開始。',
    },
    {
      id: 'ixd12-q7', prompt: '關於「每輪找 5 位測試者」，下面哪一句最恰當？',
      options: [
        '5 位都完成任務，就證明設計沒有問題',
        '5 位中 4 位成功，代表八成的顧客會成功',
        '這是經驗法則：用在找出常見的問題、改了再測；它不保證找到所有問題，也不能估計比例',
        '少於 5 位的測試沒有價值，不如不做',
      ],
      answer: 2,
      explanation: '「每輪 5 位」是經驗法則（設計指引），前提是同一類使用者、目標是找出常見問題，而且會迭代好幾輪。5 位都完成只表示這幾位在這幾個任務上沒遇到問題；5 位不是抽樣調查，4 位成功不能換算成顧客的比例。人更少的測試也找得到明顯的問題，只是更容易漏掉；重點是照實記錄，結論不要說過頭。',
    },
    {
      id: 'ixd12-q8', prompt: '第二輪同時改了三處：購物車列出總計、按鈕換成綠色、收件資料拆成兩頁。任務二說對的人由 2 位變成 4 位。最恰當的結論是？',
      options: [
        '三處修改都有效，全部保留',
        '按鈕換色是關鍵，因為它最顯眼',
        '這次測試無效，要重做第一輪',
        '這一版在任務二的表現比較好，但分不出是哪一處修改的功勞；需要的話，下一輪把修改分開測',
      ],
      answer: 3,
      explanation: '三處一起改，結果只能歸給整個版本。三處都保留，可能把沒有幫助、甚至有害的修改一起留下；說換色是關鍵，是用直覺代替證據。測試也沒有無效：它仍說明這一版在任務二比較好，只是不能分開歸因。一輪只針對一個假設改一處，結果最清楚；問題明顯又互不相干時同時改也可以，紀錄要寫明這個限制。',
    },
  ],
  webCode: {
    examples: [round1Page, round2Page],
    exercises: [],
  },
  cases: {
    scenarios: [round1, record, results, claims],
    exercises: [findingsExercise, recordExercise, metricsExercise, chartsExercise, claimsExercise],
  },
};
