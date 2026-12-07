import type { CaseExercise, CaseScenario } from '@/lib/case/types';
import type { WebExample } from '@/lib/webcode/lesson';
import type { LessonContent } from '../schema';

/*
 * IXD03 原型：低擬真與高擬真 (IXD-1a). The interaction-design island's case-analysis-first lesson: its row in IXD_SHAPES
 * is ['case-analysis', 'web-code'] with stages CA1, CA2 and W1, and no webCode.modes (no page uses the design panel).
 * The running example is 島嶼書店 (the UI and frontend islands' fictional bookshop) and its checkout as an interaction
 * problem. Case part: fidelity chosen from the question to answer and the design stage by this lesson's decision table
 * (CA2: a choice queried from a visible rule and a decision-table exercise that blanks two rules); the task flow's
 * screens in order with one pair whose order is free (CA1 order); the clickable prototype as a structured hotspot ×
 * target-screen matrix (CA1 matrix) — the site draws no screens, by the approved "structured editors, no canvas" rule;
 * and what a prototype can and cannot verify (CA1 classify). "Every screen is reachable" is not a matrix rule kind: it is
 * written as one column count per screen whose `of` is the hotspots of the flow's previous screen, a sufficient
 * condition (by induction from the first screen), and the text says so. Pages (W1 click, then text and count; no
 * category: none is a W15/W16 design check): the draft prototype, whose wrong hotspot skips the checkout and whose dead
 * hotspot leaves the screen unchanged, and one book page at two fidelities (visual and content differ, interaction is
 * the same). Books, prices and screens are illustrative.
 */

// ---- web-code: two fixed pages (observe only, no panel) -------------------------------------------------------------
/** The draft of the clickable prototype: five plain screens, hotspots that switch to their target screen. */
const PROTOTYPE_HTML = String.raw`<!DOCTYPE html>
<html lang="zh-Hant">
<head>
  <title>結帳原型草稿｜島嶼書店</title>
  <style>
    body { margin: 0; padding: 12px; font-family: sans-serif; color: #1d2b42; background-color: #f1f3f5; }
    .where { margin: 0 0 8px; font-size: 14px; color: #4a5568; }
    .screen { max-width: 360px; padding: 12px; border: 1px solid #9aa3ae; background-color: #ffffff; }
    .screen[hidden] { display: none; }
    .screen h2 { margin: 0 0 8px; font-size: 18px; }
    .cover { height: 48px; margin: 8px 0; background-color: #e2e6ea; }
    .hotspot { margin: 8px 0; padding: 8px; border: 2px dashed #1e5bb8; cursor: pointer; }
  </style>
</head>
<body>
  <p class="where">目前畫面：<span id="current">書單</span></p>
  <section class="screen" id="list" data-title="書單">
    <h2>本週新書</h2>
    <div class="hotspot" data-target="book">島嶼植物圖鑑</div>
    <div class="hotspot" data-target="cart">購物車圖示</div>
  </section>
  <section class="screen" id="book" data-title="書籍頁" hidden>
    <h2>島嶼植物圖鑑</h2>
    <div class="cover"></div>
    <div class="hotspot" data-target="cart">加入購物車</div>
    <div class="hotspot" data-target="list">返回書單</div>
  </section>
  <section class="screen" id="cart" data-title="購物車" hidden>
    <h2>購物車</h2>
    <div class="hotspot" data-target="done">前往結帳</div>
    <div class="hotspot" data-target="list">繼續逛書</div>
  </section>
  <section class="screen" id="checkout" data-title="結帳" hidden>
    <h2>結帳</h2>
    <div class="hotspot" data-target="">確認付款</div>
    <div class="hotspot" data-target="list">返回購物車</div>
  </section>
  <section class="screen" id="done" data-title="完成" hidden>
    <h2>訂購完成</h2>
    <div class="hotspot" data-target="">回到書單</div>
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

// 原型的熱點：有目標畫面就換過去，沒有目標就什麼都不做。
document.querySelectorAll('.hotspot').forEach(function (hotspot) {
  hotspot.addEventListener('click', function () {
    if (hotspot.dataset.target) show(hotspot.dataset.target);
  });
});`;

const prototypePage: WebExample = {
  id: 'ixd03-prototype', title: '結帳原型的草稿：按按看',
  description: '把上面的草稿做成頁面：五個畫面一次只顯示一個，虛線框是熱點，按下去就換到它的目標畫面，最上面寫著目前在哪個畫面。這個頁面模仿設計工具做出來的原型，熱點只是一塊可以點的區域（`div`），不是真正的按鈕。從書單開始，試著走到訂購完成。',
  files: { html: PROTOTYPE_HTML, js: PROTOTYPE_JS },
  observe: [
    { check: 'text', selector: '#current', text: '書單', label: '原型從第一個畫面「書單」開始' },
    { do: 'click', selector: '#list [data-target="book"]' },
    { check: 'text', selector: '#current', text: '書籍頁', label: '按書名「島嶼植物圖鑑」，換到它的目標畫面「書籍頁」' },
    { do: 'click', selector: '#book .hotspot' },
    { do: 'click', selector: '#cart .hotspot' },
    { check: 'text', selector: '#current', text: '完成', label: '按「加入購物車」再按「前往結帳」，卻直接到了「完成」：草稿把「前往結帳」的目標設錯了' },
    { do: 'click', selector: '#done .hotspot' },
    { check: 'text', selector: '#current', text: '完成', label: '按「回到書單」，畫面還是「完成」：這個熱點沒有目標畫面，是一條死路' },
    { check: 'count', selector: '[data-target="checkout"]', count: 0, label: '沒有任何熱點的目標是「結帳」：結帳畫面畫好了，卻沒有路進得去' },
  ],
};

/** One book page at two fidelities: the visual and content dimensions differ, the interaction is the same. */
const FIDELITY_HTML = String.raw`<!DOCTYPE html>
<html lang="zh-Hant">
<head>
  <title>書籍頁的兩種擬真度｜島嶼書店</title>
  <style>
    body { margin: 0; padding: 12px; font-family: sans-serif; color: #1d2b42; background-color: #ffffff; }
    .pair { display: flex; flex-wrap: wrap; gap: 12px; }
    .version { flex: 1 1 220px; padding: 12px; border: 1px solid #9aa3ae; }
    .version h2 { margin: 0 0 8px; font-size: 14px; color: #4a5568; }
    .cover { height: 72px; margin-bottom: 8px; }
    .title { margin: 0 0 4px; font-size: 18px; }
    .price { margin: 0 0 8px; }
    .buy { padding: 8px 12px; font-size: 16px; }
    .next { margin: 8px 0 0; font-size: 14px; }
    #lo .cover { border: 1px dashed #4a5568; }
    #lo .buy { border: 1px solid #4a5568; background-color: #ffffff; color: #1d2b42; }
    #hi .cover { background-color: #2f6b4f; }
    #hi .title { font-family: serif; }
    #hi .buy { border: 0; border-radius: 4px; background-color: #1e766f; color: #ffffff; }
  </style>
</head>
<body>
  <div class="pair">
    <section class="version" id="lo">
      <h2>線框版</h2>
      <div class="cover"></div>
      <p class="title">［書名］</p>
      <p class="price">NT$ ［價格］</p>
      <button class="buy" type="button">加入購物車</button>
      <p class="next"></p>
    </section>
    <section class="version" id="hi">
      <h2>高擬真版</h2>
      <div class="cover"></div>
      <p class="title">島嶼植物圖鑑</p>
      <p class="price">NT$ 520</p>
      <button class="buy" type="button">加入購物車</button>
      <p class="next"></p>
    </section>
  </div>
</body>
</html>`;

const FIDELITY_JS = String.raw`// 兩個版本的互動一樣：按「加入購物車」，都說出下一個畫面。
document.querySelectorAll('.version').forEach(function (version) {
  version.querySelector('.buy').addEventListener('click', function () {
    version.querySelector('.next').textContent = '下一個畫面：購物車';
  });
});`;

const fidelityPage: WebExample = {
  id: 'ixd03-two-fidelities', title: '書籍頁的兩種擬真度',
  description: '同一個書籍頁的兩個版本：左邊是線框，只有框線與示意的位置；右邊是高擬真，有配色、字體與真的書名。兩個版本都可以按「加入購物車」，比較它們哪些維度不同、哪些相同。',
  files: { html: FIDELITY_HTML, js: FIDELITY_JS },
  observe: [
    { check: 'text', selector: '#lo .title', text: '［書名］', label: '線框版的書名只是一個標出位置的「［書名］」：內容的擬真度低' },
    { check: 'text', selector: '#hi .title', text: '島嶼植物圖鑑', label: '高擬真版放了真的書名「島嶼植物圖鑑」：內容的擬真度高' },
    { check: 'style', selector: '#hi .buy', property: 'background-color', value: '#1e766f', label: '高擬真版的「加入購物車」是深青綠色 #1e766f 的實心按鈕：視覺的擬真度高' },
    { do: 'click', selector: '#lo .buy' },
    { do: 'click', selector: '#hi .buy' },
    { check: 'text', selector: '#lo .next', text: '下一個畫面：購物車', label: '按線框版的「加入購物車」，說出下一個畫面是購物車' },
    { check: 'text', selector: '#hi .next', text: '下一個畫面：購物車', label: '按高擬真版的「加入購物車」，也是購物車：兩個版本的互動擬真度相同' },
  ],
};

// ---- case-analysis: scenarios ---------------------------------------------------------------------------------------
/** CA2: this lesson's decision table (a teaching model, not an industry rule); R2 and R5 are blanked by an exercise. */
const fidelity: CaseScenario = {
  id: 'ixd03-fidelity', title: '選擇原型的擬真度',
  description: '島嶼書店的設計小組做原型之前，先寫下這一輪要驗證的問題，再依下面的決策表選擬真度。這張表是本課整理的教學模型，不是業界規定。小組的原則是：選能回答問題的最低擬真度。問題是流程與結構（找不找得到、順序對不對）時，互動要像真的，外觀不必：早期還在比較幾個方向，用紙上原型，由主持人換紙；後期方向已定，做成可點擊原型。問題是文字與內容時，字要是真的：早期寫在紙上，後期放進線框。問題是視覺吸引力，或是微互動與時間時，只有高擬真原型回答得了，不論階段，但可以只做要測的那一兩個畫面。表中的「？」要在練習中補完。',
  decisionTables: [{
    id: 'fidelity', title: '選擇原型的擬真度（本課的決策表）',
    conditions: [
      { id: 'q', label: '要驗證的問題', values: ['流程與結構', '文字與內容', '視覺吸引力', '微互動與時間'] },
      { id: 'stage', label: '設計階段（早期：還在比較方向；後期：方向已定）', values: ['早期', '後期'] },
    ],
    actions: [
      { id: 'paper', label: '紙上原型' }, { id: 'wire', label: '線框' },
      { id: 'click', label: '可點擊原型' }, { id: 'hifi', label: '高擬真原型' },
    ],
    rules: [
      { id: 'R1', when: { q: '流程與結構', stage: '早期' }, then: ['paper'] },
      { id: 'R2', when: { q: '流程與結構', stage: '後期' }, then: ['click'] },
      { id: 'R3', when: { q: '文字與內容', stage: '早期' }, then: ['paper'] },
      { id: 'R4', when: { q: '文字與內容', stage: '後期' }, then: ['wire'] },
      { id: 'R5', when: { q: '視覺吸引力' }, then: ['hifi'] },
      { id: 'R6', when: { q: '微互動與時間' }, then: ['hifi'] },
    ],
  }],
};

/** CA1 order: the product's seven screens of 「買一本書」; 收件資料 and 付款方式 may come in either order. */
const flow: CaseScenario = {
  id: 'ixd03-flow', title: '「買一本書」的七個畫面',
  description: '在正式產品裡，「買一本書」要經過七個畫面。設計小組把每個畫面寫在一張便利貼上，貼到牆上時順序被打亂了。',
  cards: [
    { id: 's-done', text: '訂購完成：訂單編號與預計到貨日' },
    { id: 's-pay', text: '付款方式：信用卡、轉帳或超商付款' },
    { id: 's-book', text: '書籍頁：一本書的封面、簡介、價格與「加入購物車」' },
    { id: 's-confirm', text: '確認訂單：書、運費、總計、收件資料與付款方式一覽，按「確認付款」' },
    { id: 's-cart', text: '購物車：已選的書、數量與小計，按「前往結帳」' },
    { id: 's-list', text: '書單：本週新書與搜尋結果' },
    { id: 's-address', text: '收件資料：收件人、地址與電話' },
  ],
};

/** CA1 matrix: the draft prototype's hotspots and targets, with four problems (the page example is this draft). */
const draft: CaseScenario = {
  id: 'ixd03-draft', title: '結帳原型的草稿：熱點與目標畫面',
  description: '這一輪的問題是「測試者能不能從書單走到訂購完成」，所以原型只做五個畫面：書單、書籍頁、購物車、結帳（收件資料、付款方式與確認合成一個畫面）、完成。下表是草稿裡每個熱點和它的目標畫面；「（未設定）」表示這個熱點還沒有目標。結帳畫面是最後才畫的。',
  tables: [{
    id: 'hotspots', title: '草稿的熱點表', head: ['畫面', '熱點', '草稿的目標畫面'],
    rows: [
      ['書單', '「島嶼植物圖鑑」書名', '書籍頁'],
      ['書單', '購物車圖示', '購物車'],
      ['書籍頁', '「加入購物車」', '購物車'],
      ['書籍頁', '「返回書單」', '書單'],
      ['購物車', '「前往結帳」', '完成'],
      ['購物車', '「繼續逛書」', '書單'],
      ['結帳', '「確認付款」', '（未設定）'],
      ['結帳', '「返回購物車」', '書單'],
      ['完成', '「回到書單」', '（未設定）'],
    ],
  }],
};

/** CA1 classify: what a prototype can verify and what needs the real product. */
const limits: CaseScenario = {
  id: 'ixd03-limits', title: '結帳改版想知道的八件事',
  description: '設計小組列出結帳改版想知道的八件事。本課說的原型是用紙、設計工具或固定頁面做的：資料是示意的，也沒有接上真正的系統。',
  cards: [
    { id: 'v1', text: '測試者在購物車畫面找不找得到「前往結帳」' },
    { id: 'v2', text: '測試者看不看得懂「運費另計」與「滿 NT$ 500 免運」的差別' },
    { id: 'v3', text: '測試者預期的下一步，和原型的下一個畫面是不是同一個' },
    { id: 'v4', text: '地址填錯時，測試者看不看得懂錯誤畫面上的說明' },
    { id: 'v5', text: '書單在手機網路上實際要載入幾秒' },
    { id: 'v6', text: '用螢幕閱讀器的人，能不能知道「加入購物車」是一個按鈕' },
    { id: 'v7', text: '地址填錯時，系統會不會真的擋下來，不讓訂單送出' },
    { id: 'v8', text: '書目有三萬筆時，搜尋結果找不找得到要的書' },
  ],
};

// ---- case-analysis: exercises ---------------------------------------------------------------------------------------
const FIDELITY_ACTIONS = ['paper', 'wire', 'click', 'hifi'];
/** One rule of the decision-table exercise as a learner fills it: its two conditions and the one prototype it picks. */
const fill = (rule: string, q: string, stage: string, action: string): Record<string, string> => ({
  [`${rule}.q`]: q, [`${rule}.stage`]: stage,
  ...Object.fromEntries(FIDELITY_ACTIONS.map(a => [`${rule}.${a}`, a === action ? 'yes' : 'no'])),
});

const shippingExercise: CaseExercise = {
  id: 'ixd03-x-shipping', kind: 'choice', scenario: 'ixd03-fidelity', title: '運費說明看不看得懂：做哪一種原型',
  statement: '依本課的決策表選擬真度。情況：結帳頁的版面在上一輪測試後已經定案；這一輪團隊想知道測試者看不看得懂「運費另計」與「滿 NT$ 500 免運」兩句說明，會不會以為運費已經算在總計裡。行銷同事提議把結帳頁做得和正式網站一模一樣再測。先判斷這個情況在決策表兩個條件上的值，再查表。',
  query: { query: 'rule', table: 'fidelity', when: { q: '文字與內容', stage: '後期' } },
  options: [
    { value: 'paper', label: '紙上原型' },
    { value: 'wire', label: '線框（放真實的文字）' },
    { value: 'click', label: '可點擊原型' },
    { value: 'hifi', label: '高擬真原型' },
  ],
  hints: [
    '這一輪要驗證的是哪一個維度：流程、文字、外觀，還是時間？',
    '版面已經定案，算早期還是後期？兩個值都決定之後，再找涵蓋這個組合的規則。',
  ],
  explanation: '問題是文字與內容（兩句說明看不看得懂），階段是後期（版面已定），決策表落在 R4：線框。線框放進真實的文字與已定的版面，就能回答「看不看得懂」；外觀不必像真的，測試者也比較不容易把話題轉到配色上。和正式網站一模一樣的高擬真原型也回答得了，但多花的工夫是為了另一個問題（視覺吸引力）；可點擊原型的重點是換畫面，這一題只看一個畫面上的兩句話。其他合理的選擇：高擬真稿如果已經現成、改字只要幾分鐘，直接拿它來測也說得通，只是要請測試者專心看文字；如果還想看測試者會不會回到購物車改數量，就需要可點擊的版本。決策表給的是起點，不是唯一的答案。',
  mistakes: [
    { answer: { choice: '3' }, rule: 'choice.wrong', why: '照行銷同事的提議選高擬真：它回答得了，但多花的工夫都在外觀上，而這一輪的問題只有文字；精緻的畫面也容易讓測試者開始談配色。' },
    { answer: { choice: '2' }, rule: 'choice.wrong', why: '看到「結帳」就想到流程：這一題只問一個畫面上的兩句話看不看得懂，不需要換畫面。' },
    { answer: { choice: '0' }, rule: 'choice.wrong', why: '以為最低的擬真度永遠最好：最低是「能回答問題」的最低。版面已經定案，這一輪要在真實的版面裡讀這兩句話，紙上原型是早期的做法。' },
  ],
};

const policyExercise: CaseExercise = {
  id: 'ixd03-x-policy', kind: 'decision-table', scenario: 'ixd03-fidelity', table: 'fidelity', title: '補完擬真度的決策表',
  statement: '「選擇原型的擬真度」是本課的決策表，只寫好了 R1、R3、R4、R6。依情境說明裡設計小組的原則，補完 R2 與 R5 的條件與動作（條件選「－」表示不論這個條件是什麼），讓表涵蓋每一種條件組合、沒有矛盾，而且每種組合選出的原型都符合原則。',
  blanks: [{ rule: 'R2' }, { rule: 'R5' }],
  hints: [
    '把原則逐句對到規則：R1、R3、R4、R6 已經用掉哪幾句？剩下的就是 R2 與 R5。',
    '原則說視覺吸引力「不論階段」：只寫早期或只寫後期，另一個階段的組合就查不到原型。',
    '流程與結構到了後期要什麼：要能按、能換畫面，外觀還不必像真的。',
  ],
  explanation: 'R2 是「流程與結構、後期」→ 可點擊原型；R5 是「視覺吸引力、不論階段」→ 高擬真原型。展開之後，R1～R4 各涵蓋一種組合，R5、R6 各涵蓋兩種，合起來剛好是全部八種，沒有重疊。表背後的取捨：流程的問題在早期用紙最快、最便宜，方向定了才值得花時間設定熱點；視覺吸引力只有接近成品的畫面回答得了，所以不論階段都是高擬真，但可以只做要測的一兩個畫面。這是本課的教學模型，其他做法也說得通：團隊有現成的元件庫時，後期的流程問題直接用可點擊的高擬真原型也合理；早期想比較幾種風格時，有些團隊先用拼貼的情緒板（mood board）討論，之後才做高擬真。',
  mistakes: [
    { answer: { ...fill('R2', '流程與結構', '後期', 'hifi'), ...fill('R5', '視覺吸引力', '-', 'hifi') }, rule: 'decision.differs', why: '以為到了後期就要高擬真：後期的流程問題要的是能按、能換畫面，外觀不影響答案；原則是能回答問題的最低擬真度，也就是可點擊原型。' },
    { answer: { ...fill('R2', '流程與結構', '後期', 'click'), ...fill('R5', '視覺吸引力', '後期', 'hifi') }, rule: 'decision.incomplete', why: 'R5 只寫了後期：「視覺吸引力、早期」這個組合就沒有任何規則，查不到該做哪一種原型。' },
    { answer: { ...fill('R2', '流程與結構', '-', 'click'), ...fill('R5', '視覺吸引力', '-', 'hifi') }, rule: 'decision.contradiction', why: 'R2 不看階段：「流程與結構、早期」同時落在 R1（紙上原型）與 R2（可點擊原型），同一個問題會查到兩種原型。' },
  ],
};

const FLOW_ORDER = ['s-list', 's-book', 's-cart', 's-address', 's-pay', 's-confirm', 's-done'];
const flowExercise: CaseExercise = {
  id: 'ixd03-x-flow', kind: 'order', scenario: 'ixd03-flow', title: '排出「買一本書」的畫面順序',
  statement: '把牆上的七張便利貼排成「買一本書」的任務流程，從使用者開始找書，到看到訂購完成為止。流程裡有一處兩種順序都說得通，檢查只看必須的先後。',
  items: ['s-done', 's-pay', 's-book', 's-confirm', 's-cart', 's-list', 's-address'],
  before: [['s-list', 's-book'], ['s-book', 's-cart'], ['s-cart', 's-address'], ['s-cart', 's-pay'], ['s-address', 's-confirm'], ['s-pay', 's-confirm'], ['s-confirm', 's-done']],
  hints: [
    '先找起點和終點：使用者從哪裡開始找書，最後看到什麼？',
    '確認訂單要把收件資料與付款方式一起列出來讓人確認，它前面一定要有哪些畫面？',
    '收件資料和付款方式誰先？兩種都有產品這樣做，想一想為什麼都說得通。',
  ],
  explanation: `參考順序是 ${FLOW_ORDER.map(id => flow.cards!.find(c => c.id === id)!.text.split('：')[0]).join(' → ')}。收件資料與付款方式對調也會通過：先填地址，運費可以先算好，付款時就看得到總額；先選付款方式，選超商付款的人可能想改成超商取貨，收件資料的欄位就不同。兩種都合理，這正是原型能回答的問題：兩種順序各做一個原型讓人試，比較哪一種卡住的地方少。確認訂單一定在兩者之後，因為它要列出收件資料與付款方式讓人確認；訂購完成在確認之後。下一節的原型只做五個畫面：這一輪的問題是「從書單走得到完成嗎」，所以把收件資料、付款方式與確認訂單合成一個「結帳」畫面，剛好足以測試這個問題。`,
  mistakes: [
    { answer: { order: 's-list,s-book,s-cart,s-address,s-confirm,s-pay,s-done' }, rule: 'order.before', why: '先確認訂單再選付款方式：確認訂單要把付款方式一起列出來讓人確認，它必須在收件資料與付款方式都填完之後。' },
    { answer: { order: 's-list,s-cart,s-book,s-address,s-pay,s-confirm,s-done' }, rule: 'order.before', why: '把購物車放在書籍頁前面：這個任務要先看到書、按「加入購物車」，購物車裡才有東西。從書單的購物車圖示進去是另一條路，不是「買一本書」的流程。' },
  ],
};

const HOTSPOTS = [
  { id: 'h-title', label: '書單：「島嶼植物圖鑑」書名' },
  { id: 'h-cart-icon', label: '書單：購物車圖示' },
  { id: 'h-add', label: '書籍頁：「加入購物車」' },
  { id: 'h-back-list', label: '書籍頁：「返回書單」' },
  { id: 'h-checkout', label: '購物車：「前往結帳」' },
  { id: 'h-continue', label: '購物車：「繼續逛書」' },
  { id: 'h-pay', label: '結帳：「確認付款」' },
  { id: 'h-back-cart', label: '結帳：「返回購物車」' },
  { id: 'h-home', label: '完成：「回到書單」' },
];
/** The repaired prototype: every hotspot's one target screen. */
const TARGETS: Record<string, string> = {
  'h-title|book': 'go', 'h-cart-icon|cart': 'go', 'h-add|cart': 'go', 'h-back-list|list': 'go', 'h-checkout|checkout': 'go',
  'h-continue|list': 'go', 'h-pay|done': 'go', 'h-back-cart|cart': 'go', 'h-home|list': 'go',
};
const without = (m: Record<string, string>, key: string) => Object.fromEntries(Object.entries(m).filter(([k]) => k !== key));

const hotspotExercise: CaseExercise = {
  id: 'ixd03-x-hotspots', kind: 'matrix', scenario: 'ixd03-draft', title: '修好原型的熱點表',
  statement: '依草稿填出修正後的「熱點 × 目標畫面」：在每個熱點要去的畫面打「前往」。熱點的文字說明它要去哪裡；草稿裡有幾個熱點的目標錯了或還沒設定，要一起修好。檢查只看下面列出的規則，它們是本課訂的「可以拿去測試」的最低條件：沒有死路、每個畫面都到得了（寫成「流程的前一個畫面有熱點通往它」）、「返回」回到上一個畫面。熱點文字和目標相不相符，要你自己對照。',
  rows: HOTSPOTS,
  columns: [
    { id: 'list', label: '書單' }, { id: 'book', label: '書籍頁' }, { id: 'cart', label: '購物車' },
    { id: 'checkout', label: '結帳' }, { id: 'done', label: '完成' },
  ],
  values: [{ id: 'go', label: '前往' }],
  rules: [
    { rule: 'count', label: '沒有死路：每個熱點都有一個目標畫面', per: 'row', value: 'go', min: 1 },
    { rule: 'count', label: '一個熱點只通往一個畫面', per: 'row', value: 'go', max: 1 },
    { rule: 'count', label: '到得了書籍頁：書單上有熱點通往它', per: 'column', value: 'go', min: 1, lines: ['book'], of: ['h-title', 'h-cart-icon'] },
    { rule: 'count', label: '到得了購物車：書籍頁上有熱點通往它', per: 'column', value: 'go', min: 1, lines: ['cart'], of: ['h-add', 'h-back-list'] },
    { rule: 'count', label: '到得了結帳：購物車上有熱點通往它', per: 'column', value: 'go', min: 1, lines: ['checkout'], of: ['h-checkout', 'h-continue'] },
    { rule: 'count', label: '到得了完成：結帳上有熱點通往它', per: 'column', value: 'go', min: 1, lines: ['done'], of: ['h-pay', 'h-back-cart'] },
    { rule: 'cell', label: '「返回書單」回到書單', row: 'h-back-list', column: 'list', value: 'go', must: true },
    { rule: 'cell', label: '「返回購物車」回到購物車', row: 'h-back-cart', column: 'cart', value: 'go', must: true },
  ],
  reference: TARGETS,
  hints: [
    '先把草稿裡沒有問題的連結照抄，再一列一列找出目標空著、或目標不合理的熱點。',
    '結帳畫面要從哪個畫面進去？草稿裡哪一個熱點本來應該通往它？',
    '「返回」要回到測試者剛剛來的畫面；完成畫面也要有出口，測試者才能接著做下一個任務。',
  ],
  explanation: '草稿有四個問題：「前往結帳」直接跳到完成，結帳畫面沒有任何熱點通往它；「確認付款」與「回到書單」沒有目標，是死路；「返回購物車」跳回書單，不是回到上一個畫面。修好之後，每個熱點恰好有一個目標，四條「到得了」的規則一個接一個成立：書籍頁從書單進得去，購物車從書籍頁，結帳從購物車，完成從結帳，所以從第一個畫面出發，每個畫面都到得了。為什麼不只寫「每個畫面都有熱點通往它」：如果結帳只能從完成進去、完成只能從結帳進去，兩個畫面都有熱點通往它們，從書單出發卻一個也到不了。規則沒有規定每個熱點的目標，例如書單上的購物車圖示指向購物車最合理，但指到別處也不違反規則；熱點的文字和目標是否相符，要靠你在測試前自己把原型走一遍。',
  mistakes: [
    { answer: { ...without(TARGETS, 'h-checkout|checkout'), 'h-checkout|done': 'go' }, rule: 'matrix.count', why: '照草稿保留「前往結帳」通往完成：原型直接跳過結帳，結帳畫面也沒有任何熱點從購物車通往它，畫好了卻到不了。' },
    { answer: without(TARGETS, 'h-pay|done'), rule: 'matrix.count', why: '漏修「確認付款」：它沒有目標，按了畫面不變，測試者可能以為自己按錯或原型壞了，測試就停在原型的缺口上，而不是設計的問題。' },
    { answer: { ...without(TARGETS, 'h-back-cart|cart'), 'h-back-cart|list': 'go' }, rule: 'matrix.cell', why: '照草稿讓「返回購物車」跳回書單：想回去改數量的測試者回到了第一頁，原型在這裡測到的是草稿的錯，不是設計的問題。' },
    { answer: without(TARGETS, 'h-home|list'), rule: 'matrix.count', why: '以為完成是終點，「回到書單」不用設定：完成畫面成了死路，測試者沒辦法接著做下一個任務，主持人只好重新開啟原型。' },
  ],
};

const LIMITS: Record<string, string> = { v1: 'proto', v2: 'proto', v3: 'proto', v4: 'proto', v5: 'product', v6: 'product', v7: 'product', v8: 'product' };
const limitsExercise: CaseExercise = {
  id: 'ixd03-x-limits', kind: 'classify', scenario: 'ixd03-limits', title: '原型能驗證，還是要等正式產品',
  statement: '把八件事歸到「原型能驗證」或「要正式產品才能驗證」。判斷時問自己：答案取決於人怎麼理解與操作畫面上的設計，還是取決於系統真正的程式、資料與網路？',
  items: ['v5', 'v1', 'v6', 'v2', 'v7', 'v3', 'v8', 'v4'],
  categories: [{ id: 'proto', label: '原型能驗證' }, { id: 'product', label: '要正式產品才能驗證' }],
  answer: LIMITS,
  hints: [
    '找不找得到、看不看得懂、預期的下一步：這些取決於畫面上的設計，原型就能讓人試。',
    '實際要載入多久、系統會不會擋下錯誤、輔助科技讀到什麼、大量資料時的結果：這些取決於正式的程式與資料。',
    '兩件事都是「地址填錯」：一件問人看不看得懂，一件問系統會不會擋下來。',
  ],
  explanation: '原型能驗證的四件事都取決於畫面上的設計：找不找得到「前往結帳」、看不看得懂運費的兩句說明、預期的下一步和原型是否一致，以及錯誤畫面上的說明看不看得懂（錯誤畫面可以畫進原型）。要正式產品的四件事取決於真正的程式、資料與網路：實際載入幾秒（原型可以放一段假的等待，觀察測試者在你設定的秒數下的反應，但實際要幾秒只有產品量得到）；用螢幕閱讀器的人知不知道那是按鈕（取決於正式產品的 HTML，設計工具的熱點常常只是一塊可以點的區域）；系統會不會真的擋下錯誤的地址；三萬筆書目時的搜尋結果。反過來也要小心：原型裡看得懂的說明，換成真實資料與真實的錯誤之後，仍要在正式產品裡再確認一次。',
  mistakes: [
    { answer: { ...LIMITS, v6: 'proto' }, rule: 'classify.category', why: '高擬真原型的「加入購物車」看起來和真的按鈕一樣，就以為輔助科技也會把它當成按鈕：看起來像，不等於它是。名稱與角色取決於正式產品的 HTML。' },
    { answer: { ...LIMITS, v4: 'product' }, rule: 'classify.category', why: '以為錯誤要正式產品才看得到：錯誤畫面可以畫進原型，這一件問的是說明看不看得懂，原型就能讓人試。' },
    { answer: { ...LIMITS, v5: 'proto' }, rule: 'classify.category', why: '原型裡可以放一段三秒的等待動畫，但那三秒是你設定的；書單實際要載入幾秒，取決於正式的程式、資料與網路。' },
  ],
};

export const IXD03: LessonContent = {
  lessonId: 'IXD03',
  motivation: '島嶼書店想改結帳流程，有人提議：「直接把新流程寫出來上線，再看大家用得怎樣。」寫出來要好幾週，發現走不通時，要改的也是好幾週的程式。原型讓團隊用一張紙、幾個灰框或一組可以點的畫面，先回答「測試者找不找得到結帳」「這兩句說明看不看得懂」這類問題。這一課學會依要驗證的問題選擬真度，把流程寫成畫面、熱點與目標畫面的對應表，檢查原型沒有死路，並分清楚原型能證明什麼、哪些要等正式產品才知道。',
  sections: [
    {
      id: 'ixd03-purpose', title: '原型是為了回答一個問題',
      blocks: [
        { type: 'p', text: '原型（prototype）是在正式做出產品之前，先做出來讓人試用、討論的替代品。它不是產品的縮小版，而是一個問題的答案：每做一個原型，都先寫下這一輪想知道什麼，這就是原型目的（prototype purpose）。島嶼書店想改結帳時，可能想知道：「測試者在購物車找不找得到『前往結帳』？」「『運費另計』這幾個字看不看得懂？」「新的封面配色讓人覺得可信嗎？」「按下『加入購物車』之後，提示要停留多久才不容易被錯過？」這四個問題需要的原型完全不同。' },
        { type: 'p', text: 'IXD01 談的訊號與回饋，常常就是原型要問的問題：使用者看不看得出這裡可以按，按了之後知不知道發生了什麼。原型讓這些問題在寫程式之前就有機會被觀察到。' },
        { type: 'p', text: '一個好的原型目的有三個特徵：' },
        { type: 'list', items: [
          '它是一個問題，不是「做出來看看大家覺得怎樣」：沒有問題的原型，收到的意見常常是對顏色的喜好。',
          '它問得出答案：答案是觀察得到的事，例如走到了沒、在哪裡停下來、說了什麼。',
          '它指出要驗證的是哪一部分：流程、文字、外觀，還是時間。這決定原型要像真的到什麼程度。',
        ] },
        { type: 'p', text: '沒有先寫下問題就開始做原型，常見的結果是越做越細：每個畫面都想做得和正式網站一樣，花了兩週，卻說不出這一輪到底驗證了什麼。' },
      ],
    },
    {
      id: 'ixd03-dimensions', title: '擬真度：四個維度、四種原型',
      blocks: [
        { type: 'p', text: '擬真度（fidelity）是原型和正式產品有多像。它不是一個分數，而是幾個維度（dimension）各自高低：視覺（顏色、字體、圖片像不像）、內容（文字與圖片是不是真的）、互動（按下去會不會走到下一步、動態像不像）、資料（是不是真的書目、價格與庫存）。常說的低擬真（low fidelity）與高擬真（high fidelity），是這幾個維度大致的高低。' },
        { type: 'table', head: ['原型', '怎麼做', '視覺', '內容', '互動', '適合回答'], rows: [
          ['紙上原型（paper prototype）', '畫在紙或便利貼上，主持人依測試者「按」的地方換下一張', '低', '可以寫真的字', '由人模擬', '早期的流程、結構與用詞'],
          ['線框（wireframe）', '灰階的方框加上文字，標出版面與內容的位置', '低', '中到高', '沒有或很少', '版面與內容的位置、文字'],
          ['可點擊原型（clickable prototype）', '一組畫面加上熱點（hotspot），按下熱點換到目標畫面', '低到中', '中', '換畫面', '一個流程走不走得通'],
          ['高擬真原型（high-fidelity prototype）', '外觀、文字與動態都接近正式產品', '高', '高', '高，含動態與時間', '視覺吸引力、微互動（micro-interaction）與時間'],
        ] },
        { type: 'p', text: '四種原型的資料通常都是示意的：就算是高擬真原型，書目也只有幾本、價格是假的。維度可以各自調整，例如線框放進真實的文字（內容高、視覺低），可點擊原型的畫面可以只是灰框（互動中、視覺低）。線框怎麼畫、怎麼標註，是 UX13（規劃中）的主題；這一課只看「要做到多像」。下面是同一個書籍頁的兩個版本：' },
        { type: 'example', id: 'ixd03-two-fidelities' },
        { type: 'p', text: '兩個版本的視覺與內容不同，互動相同：按「加入購物車」都說出下一個畫面是購物車。擬真度越高，做起來越久，改起來也越捨不得；測試者看到精緻的畫面，也比較容易談顏色與字體，而不是流程。擬真度越低，越快、越便宜，測試者也比較敢批評，但它回答不了外觀與時間的問題。' },
      ],
    },
    {
      id: 'ixd03-choose', title: '依問題選擬真度：能回答問題的最低擬真度',
      blocks: [
        { type: 'p', text: '選擬真度的原則是：能回答問題的最低擬真度。先看問題落在哪個維度：流程與結構要的是互動，文字與內容要的是真的字，視覺吸引力要的是接近成品的外觀，微互動（例如按下之後的小動畫與提示）與時間要的是會動、時間對的畫面。再看設計階段：早期還在比較幾個方向，便宜、改得快的原型最划算；後期方向已定，才值得花時間把它做得可以點。下面的決策表把這兩個條件整理成本課的教學模型。' },
        { type: 'example', id: 'ixd03-fidelity' },
        { type: 'p', text: '「最低」不是「越粗越好」：如果問題是新配色讓人覺不覺得可信，紙上原型再快也回答不了。反過來，問題只是「結帳要先填地址還是先選付款」，高擬真原型回答得了，卻把兩週花在問題不需要的外觀上，還可能讓測試者把注意力放在配色。' },
        { type: 'callout', tone: 'note', title: '這張決策表是教學模型', text: '決策表是把常見的經驗法則整理成本課的模型（設計指引），不是規定。實務上常有其他合理的選擇：團隊有現成的元件庫時，直接做可點擊的高擬真原型可能比畫線框還快；同一個原型也可以混合擬真度，例如結帳流程都是灰框，只有要測的「運費說明」用真實的文字與版面。練習的答案以這張表為準，解說會列出其他說得通的做法。' },
      ],
    },
    {
      id: 'ixd03-screens', title: '先列出流程的畫面，再決定原型做哪些',
      blocks: [
        { type: 'p', text: '任務流程（task flow）是使用者完成一件事要經過的畫面與步驟。做可點擊原型之前，先把流程的畫面排出來：從哪裡開始、到哪裡結束、中間經過哪些畫面。在正式產品裡，「買一本書」要經過七個畫面：' },
        { type: 'example', id: 'ixd03-flow' },
        { type: 'p', text: '有些步驟的順序沒有唯一的答案。收件資料與付款方式誰先都說得通，不同的產品有不同的做法；這種「兩種都合理」的地方，正好是原型可以回答的問題：兩種順序各做一個，讓人試試看。' },
        { type: 'p', text: '列出畫面之後，再依原型目的決定這一輪要做哪些。如果問題是「測試者能不能從書單走到訂購完成」，收件資料、付款方式與確認訂單可以先合成一個「結帳」畫面，登入、優惠碼與發票設定先不做：問題用得到的畫面與熱點都在，用不到的先不做，這就是「剛好足以測試」。' },
      ],
    },
    {
      id: 'ixd03-hotspots', title: '可點擊原型：畫面、熱點與目標畫面',
      blocks: [
        { type: 'p', text: '本站不提供畫畫面的工具。可點擊原型在這裡寫成一張結構化的表：流程有哪些畫面、每個畫面上有哪些熱點（按下去會換畫面的區域）、每個熱點按下去到哪一個畫面（目標畫面）。設計工具裡的可點擊原型，背後也是這樣一張表，只是多了畫好的畫面。' },
        { type: 'p', text: '一份可以拿去測試的原型，這張表至少要符合三條規則（本課的規則）：' },
        { type: 'list', items: [
          '沒有死路（dead end）：每個熱點都有目標畫面。按了沒反應，測試者可能以為自己按錯或原型壞了，測試就卡在原型的缺口，而不是設計的問題。',
          '每個畫面都到得了：除了第一個畫面，每個畫面都有熱點從流程的前一個畫面通往它。書籍頁從書單進得去、購物車從書籍頁進得去……一個接一個推回第一個畫面，就保證每個畫面都到得了。畫好卻到不了的畫面，等於沒有做。',
          '「返回」回到上一個畫面：寫著「返回」的熱點，要回到測試者剛剛來的畫面，而不是跳回第一頁。',
        ] },
        { type: 'p', text: '下面是設計小組的草稿，它有幾個地方不符合這三條規則：' },
        { type: 'example', id: 'ixd03-draft' },
        { type: 'p', text: '把草稿做成頁面，就能自己按按看：' },
        { type: 'example', id: 'ixd03-prototype' },
        { type: 'p', text: '按過一遍就會發現：「前往結帳」直接跳到完成，結帳畫面明明在頁面裡，卻沒有任何熱點通往它；完成畫面上的「回到書單」沒有目標，按了畫面不變。這些問題不需要找測試者就找得到：拿給別人之前，先自己把每個熱點按一次。' },
      ],
    },
    {
      id: 'ixd03-not-product', title: '原型不是產品',
      blocks: [
        { type: 'p', text: '原型為了快，省略了很多東西。它回答得了畫面上的設計問題，卻回答不了取決於真正的程式、資料與網路的問題：' },
        { type: 'list', items: [
          '沒有真實資料：書目只有幾本、價格是示意的；三萬筆書目時搜尋找不找得到要的書，原型回答不了。',
          '沒有錯誤情況：原型多半只做順利的那條路。錯誤畫面可以畫進原型，測試說明看不看得懂；但系統會不會真的擋下錯誤，要正式產品才知道。',
          '沒有效能：原型的畫面是瞬間切換的；就算放一段假的等待，那個秒數也是設計者設定的，實際要等多久只有正式產品量得到。',
          '沒有無障礙的保證：設計工具的熱點常常只是一塊可以點的區域，像上面頁面裡的 `div`，不是真正的按鈕。鍵盤與螢幕閱讀器能不能用，要在正式產品裡檢查；語意與 ARIA 的實作在網頁群島（例如 WEB13）。',
        ] },
        { type: 'p', text: '所以做原型要有用完即丟（throwaway）的心態：原型的任務是回答問題，答完就可以丟，真正要留下的是答案。把原型的檔案直接改成產品，常會把為了快而省略的東西一起帶進產品：沒有錯誤處理、沒有真實資料、熱點不是按鈕。下面八件事，哪些原型能驗證、哪些要等正式產品？' },
        { type: 'example', id: 'ixd03-limits' },
        { type: 'callout', tone: 'warning', title: '原型走得通，不代表使用者走得通', text: '自己把每個熱點都按過、沒有死路，只證明流程可以被走完，不證明使用者會走完：他們可能找不到熱點、看不懂文字，或走到一半選了另一條路。要知道答案，得找人來試，做法在 UX14（可用性測試，規劃中）與 IXD12（原型測試與迭代）。另外，測試者知道眼前是原型，可能會原諒缺少的細節（「這裡之後應該會有吧」），問題因此被藏起來：記下他們說「應該會有」的地方，那可能正是還沒設計的部分。' },
      ],
    },
  ],
  examples: [],
  exercises: [],
  quiz: [
    {
      id: 'ixd03-q1', prompt: '島嶼書店要為新的結帳流程做原型。下面哪一句最適合當這一輪的原型目的？',
      options: [
        '讓大家看看新的結帳長什麼樣子，收集意見',
        '測試者能不能在不求助的情況下，從購物車走到訂購完成',
        '把結帳的每個畫面都做到和正式網站一樣精緻',
        '確認新的結帳流程沒有任何問題',
      ],
      answer: 1,
      explanation: '原型目的是一個問得出答案的問題：「能不能在不求助的情況下走到完成」觀察得到（走到了沒、在哪裡停下來），也指出要驗證的是流程。「看看長什麼樣子、收集意見」沒有說要知道什麼，收到的常是對配色的喜好；「做到一樣精緻」是做法不是問題，還會讓擬真度超過需要；「沒有任何問題」不是一個原型回答得了的問題，原型只回答你問的那一個。',
    },
    {
      id: 'ixd03-q2', prompt: '設計小組還在比較兩種結帳：三個步驟各一頁，或全部放在同一頁。他們想知道測試者覺得哪一種順序比較好走。依本課的決策表，這一輪該做哪一種原型？',
      options: ['紙上原型', '線框', '可點擊原型', '高擬真原型'],
      answer: 0,
      explanation: '問題是流程與結構，階段是早期（還在比較兩個方向），決策表落在 R1：紙上原型。主持人依測試者「按」的地方換紙，一個下午就做得出兩個版本，改起來也快。可點擊原型也回答得了，但要多花時間設定熱點，方向定了再做比較划算；線框主要回答版面與文字；高擬真原型在這時候太貴，測試者也容易把注意力放在配色上。',
    },
    {
      id: 'ixd03-q3', prompt: '「書籍頁的兩種擬真度」範例裡，線框版與高擬真版的差別，用擬真度的維度來說，哪一個最準確？',
      options: [
        '四個維度都不同：高擬真版每一方面都比較像產品',
        '只有視覺不同，內容與互動都一樣',
        '互動不同：只有高擬真版按得下去',
        '視覺與內容不同，互動相同：兩個版本的「加入購物車」都走到購物車',
      ],
      answer: 3,
      explanation: '線框版只有細框與「［書名］」這樣的位置，高擬真版有實心的深青綠色按鈕與真的書名，所以視覺與內容都不同；兩個版本按下「加入購物車」都說出「下一個畫面：購物車」，互動的擬真度相同。資料在兩個版本裡都是示意的（520 元是虛構的價格），所以不是四個維度都不同。擬真度是幾個維度各自高低，不是一個分數。',
    },
    {
      id: 'ixd03-q4', prompt: '可點擊原型裡，完成畫面上的「回到書單」沒有設定目標畫面。拿去測試時，可能發生什麼事？',
      options: [
        '沒有影響：測試者知道這是原型，會自己跳過',
        '原型會自動回到第一個畫面',
        '按了畫面不變，測試者可能以為自己按錯或原型壞了，測試卡在原型的缺口，而不是設計的問題',
        '測試者會改按瀏覽器的上一頁，結果和回到書單一樣',
      ],
      answer: 2,
      explanation: '沒有目標的熱點是死路：範例頁面裡按「回到書單」，畫面停在完成。測試者可能以為自己按錯，或要主持人重新開啟原型，記下來的問題是原型的缺口，不是設計的問題。原型不會自動替沒有目標的熱點找去處；瀏覽器的上一頁也不是原型的一部分（範例的五個畫面都在同一頁裡）。測試者也許會原諒缺少的細節，但那正是會藏住問題的地方。',
    },
    {
      id: 'ixd03-q5', prompt: '一份原型只檢查「每個畫面都至少有一個熱點通往它」。結帳畫面只有完成畫面上的熱點通往它，完成畫面只有結帳畫面上的熱點通往它。這份原型可能有什麼問題？',
      options: [
        '從書單出發，結帳與完成可能都到不了，雖然兩個畫面都有熱點通往它們',
        '沒有問題：每個畫面都有熱點通往它',
        '結帳畫面一定有死路',
        '「返回」沒有回到上一個畫面',
      ],
      answer: 0,
      explanation: '「有熱點通往它」不等於「從第一個畫面到得了」：結帳和完成互相指向，可能形成一個從外面進不去的圈。本課因此把「到得了」寫成更強的規則：每個畫面都有熱點從流程的前一個畫面通往它，一個接一個推回第一個畫面，才保證每個畫面都到得了。題目沒有說哪個熱點沒有目標，不能斷定有死路；題目也沒有提到「返回」。',
    },
    {
      id: 'ixd03-q6', prompt: '下面哪一件事，只用原型驗證不了，要等正式產品？',
      options: [
        '測試者找不找得到「前往結帳」',
        '「滿 NT$ 500 免運」這句話看不看得懂',
        '測試者預期按下「確認付款」之後會看到什麼',
        '在手機網路上，書單實際要載入幾秒',
      ],
      answer: 3,
      explanation: '實際載入幾秒取決於正式的程式、資料與網路；原型的畫面是瞬間切換的，就算放一段假的等待，那個秒數也是設計者設定的。其他三件事都取決於畫面上的設計：找不找得到按鈕、看不看得懂文字、預期的下一步是什麼，原型就能讓人試。',
    },
    {
      id: 'ixd03-q7', prompt: '設計師自己把原型的每個熱點都按過一次，沒有死路，每個畫面也都到得了。下面哪一個結論最恰當？',
      options: [
        '流程已經證明好用，可以開始寫程式',
        '原型可以拿去測試了；流程走得通，不代表使用者走得通，要找人來試才知道',
        '還要把原型做成高擬真，結果才算數',
        '既然自己走得通，找測試者只是多花時間',
      ],
      answer: 1,
      explanation: '自己走一遍證明的是流程可以被走完，這是拿去測試的前提，不是測試的結果：使用者可能找不到熱點、看不懂文字，或走上另一條路，要找人來試才知道。擬真度依問題選，不是越高越算數；省略測試，等於把問題留到程式寫完才發現，那時要改的是程式而不是一張紙。',
    },
    {
      id: 'ixd03-q8', prompt: '團隊花了兩週做出很精緻的高擬真原型，測試之後發現結帳流程要大改。哪一個做法最符合「用完即丟」的心態？',
      options: [
        '盡量保留原型，只改最少的地方，因為已經花了兩週',
        '直接把原型的檔案改成正式產品，省下重做的時間',
        '記下測試學到的事，原型已經完成任務；流程還在大改，下一輪依新的問題重新選擬真度，先回到低擬真',
        '不要再做原型，直接寫程式',
      ],
      answer: 2,
      explanation: '原型的任務是回答問題，答完就可以丟，真正要留下的是答案。捨不得兩週的成果而少改，是太早做高擬真的常見代價；把原型直接改成產品，會帶進為了快而省略的錯誤處理、無障礙與真實資料；不再做原型，等於把下一個問題留到程式寫完才發現。流程還在大改時，回到紙上或灰框最快。',
    },
  ],
  webCode: {
    examples: [fidelityPage, prototypePage],
    exercises: [],
  },
  cases: {
    scenarios: [fidelity, flow, draft, limits],
    exercises: [shippingExercise, policyExercise, flowExercise, hotspotExercise, limitsExercise],
  },
};
