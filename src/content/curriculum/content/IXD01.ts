import type { CaseScenario } from '@/lib/case/types';
import { designExample, designExercise } from '@/lib/webcode/controls';
import type { WebControl, WebExample } from '@/lib/webcode/lesson';
import type { LessonContent } from '../schema';

/*
 * IXD01 可供性、訊號與回饋 (IXD-1a). The first lesson of the interaction design island, in the Design archipelago: it
 * teaches behaviour, not visual design, and assumes no CSS (the learner answers with the design control panel, W18,
 * beginner mode, and never edits HTML or CSS). The running example is 島嶼書店 (the fictional bookshop of the UI and
 * frontend islands) seen as an interaction problem: a book card, the week's picks with their filter chips, a cart's
 * quantity stepper, a list of new books with 「加入書單」 toggle buttons.
 * Pages: a book card with a hidden affordance (a title link without a signifier) and a false one (a 「本週推薦」 badge that
 * looks like a button and is a span), shown with a beginner panel whose keyword controls set tokens (G8); a plain cart
 * stepper for mapping and immediate feedback (W1 click, W5 name). Exercises (beginner panel): signifiers for links and
 * filter chips through tokens (distinct nonColor A, WCAG 1.4.1; the chips' border the same width, B; its contrast at least
 * 3:1, B, this lesson's threshold; the cursor, a style check, which carries no category), after a click that shows the
 * chips really filter; and a toggle button's two layers of feedback: after a click the page's own script sets
 * aria-pressed, and the added look must differ by more than colour (B) with its text at AA (A, 1.4.3); the pressed
 * instant is forced with W17 (:active) and must look different (C). The distinct checks name their properties so that the
 * focus a scripted click leaves (and a paragraph's own text) never counts as a difference. W5 checks (role, name) carry no
 * category: their labels say they are this site's simplified rules. Case analysis (CA1): eight elements classified as
 * 看起來可以操作 × 實際可以操作 by this lesson's list of signifiers (B), and eight actions given a kind of feedback by this
 * lesson's table, whose 0.1 / 1 / 10 s bands are heuristics (C) taught in text and cases, never checked.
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

// ---- the book card (example) ---------------------------------------------------------------------------------------
const CARD = page('本週推薦', `    body { margin: 0; padding: 16px; font-family: sans-serif; color: #1d2b42; background-color: #f4f6f9; }
    .card { max-width: 320px; padding: 16px; border: 1px solid #d5dbe3; border-radius: 8px; background-color: #ffffff; }
    .badge { display: inline-block; margin: 0 0 8px; padding: 2px 10px; border: 1px solid #1e5bb8; border-radius: 12px; background-color: #e8f0fb; color: #174a96; font-size: 14px; cursor: var(--badge-cursor); }
    .title { margin: 0 0 4px; font-size: 18px; }
    .title a { color: #1d2b42; text-decoration-line: var(--title-line); }
    .author { margin: 0 0 12px; font-size: 14px; color: #4a5568; }
    .buy { padding: 8px 16px; border: 0; border-radius: 6px; background-color: #1e5bb8; color: #ffffff; font-size: 16px; cursor: pointer; }
    .status { margin: 12px 0 0; font-size: 14px; color: #4a5568; }`, `  <article class="card">
    <span class="badge">本週推薦</span>
    <h2 class="title"><a href="#sea-notes">海風的筆記</a></h2>
    <p class="author">林小島 著・NT$ 320</p>
    <button class="buy" type="button">加入購物車</button>
    <p class="status" role="status"></p>
  </article>`, `    // 示意：書名打開介紹頁、按鈕加入購物車；「本週推薦」只是一段文字，沒有任何行為
    const status = document.querySelector('.status');
    document.querySelector('.title a').addEventListener('click', (event) => {
      event.preventDefault();
      status.textContent = '（示意）打開了《海風的筆記》的介紹頁。';
    });
    document.querySelector('.buy').addEventListener('click', () => {
      status.textContent = '《海風的筆記》已加入購物車。';
    });`);

const titleLine: WebControl = { id: 'title-line', label: '書名連結的底線（--title-line）', target: { variable: '--title-line' }, input: 'keyword',
  values: ['none', 'underline'], names: ['沒有底線', '有底線'] };
const badgeCursor: WebControl = { id: 'badge-cursor', label: '「本週推薦」的游標（--badge-cursor）', target: { variable: '--badge-cursor' }, input: 'keyword',
  values: ['pointer', 'default'], names: ['手指：看起來能按', '箭頭：一般內容'] };

const card = designExample({
  id: 'ixd01-card', title: '一張書卡：看起來與實際',
  description: '島嶼書店的一張書卡。先在預覽裡按按看：按書名，卡片下方出現「打開了介紹頁」的示意訊息；按「本週推薦」，什麼也不會發生。這是一個有設計控制面板的頁面：控制項只改外觀，它們產生的 CSS 會一起顯示（唯讀，可以收合），你只要操作控制項，不需要寫 CSS。按下去會發生什麼事，是頁面自己的指令稿決定的，控制項改不到。試著打開書名的底線，再把「本週推薦」的游標改成箭頭，比較前後哪一個比較像能按。',
  files: { html: CARD },
  design: { mode: 'beginner', controls: [titleLine, badgeCursor], initial: { 'title-line': 'none', 'badge-cursor': 'pointer' } },
  observe: [
    { check: 'role', selector: '.title a', role: 'link', label: '書名是連結：role 是 link（本站簡化的規則，不是螢幕閱讀器的輸出）' },
    { check: 'style', selector: '.title a', property: 'text-decoration-line', value: 'none', label: '書名沒有底線，顏色也和一般標題相同：看不出它能按' },
    { do: 'click', selector: '.title a' },
    { check: 'text', selector: '.status', text: '介紹頁', match: 'includes', label: '按下書名，卡片下方說打開了介紹頁：它真的能操作' },
    { check: 'role', selector: '.badge', role: 'generic', label: '「本週推薦」的 role 是 generic：只是一段文字，按下去沒有行為（本站簡化的規則）' },
    { check: 'style', selector: '.badge', property: 'cursor', value: 'pointer', label: '滑鼠移到「本週推薦」上，游標卻是手指，它還有外框和底色：看起來像按鈕' },
  ],
});

// ---- the quantity stepper (example, a plain page) -------------------------------------------------------------------
const STEPPER_HTML = String.raw`<section class="cart">
  <h1>購物車</h1>
  <div class="line">
    <p class="book">島上的植物圖鑑<br><span class="unit">每本 NT$ 320</span></p>
    <div class="stepper" role="group" aria-label="《島上的植物圖鑑》的數量">
      <button class="minus" type="button" aria-label="減少一本">－</button>
      <span class="qty">1</span>
      <button class="plus" type="button" aria-label="增加一本">＋</button>
    </div>
  </div>
  <p class="subtotal">小計 NT$ 320</p>
</section>`;
const STEPPER_CSS = String.raw`body { margin: 0; padding: 16px; font-family: sans-serif; color: #1d2b42; background-color: #ffffff; }
h1 { margin: 0 0 12px; font-size: 20px; }
.line { display: flex; flex-wrap: wrap; align-items: center; justify-content: space-between; gap: 12px; max-width: 360px; padding: 12px 0; border-bottom: 1px solid #d5dbe3; }
.book { margin: 0; }
.unit { font-size: 14px; color: #4a5568; }
.stepper { display: flex; align-items: center; gap: 8px; }
.stepper button { width: 36px; height: 36px; border: 1px solid #6b7280; border-radius: 6px; background-color: #ffffff; color: #1d2b42; font-size: 18px; cursor: pointer; }
.stepper button:disabled { border-color: #c8d0dc; color: #8a94a3; cursor: not-allowed; }
.qty { min-width: 2em; text-align: center; font-size: 16px; }
.subtotal { margin: 12px 0 0; font-weight: 700; }`;
const STEPPER_JS = String.raw`// 數量：「＋」「－」改變數量，數量與小計在同一刻更新；數量是 1 時「－」停用
const price = 320;
let count = 1;
const minus = document.querySelector('.minus');
const plus = document.querySelector('.plus');
function show() {
  document.querySelector('.qty').textContent = String(count);
  document.querySelector('.subtotal').textContent = '小計 NT$ ' + count * price;
  minus.disabled = count === 1;
}
plus.addEventListener('click', () => { count += 1; show(); });
minus.addEventListener('click', () => { count -= 1; show(); });
show();`;

const stepper: WebExample = {
  id: 'ixd01-stepper', title: '購物車的數量：對應與立即的回饋',
  description: '購物車裡一本書的數量控制。按「＋」與「－」試試：數量和小計在同一刻、就在按鈕旁邊改變；數量回到 1 時，「－」變成停用。',
  files: { html: STEPPER_HTML, css: STEPPER_CSS, js: STEPPER_JS },
  observe: [
    { check: 'rank', category: 'C', selectors: ['.minus', '.qty', '.plus'], by: 'left', label: '「－」在左、數量在中間、「＋」在右：和數線由小到大的方向一致（設計指引）' },
    { check: 'name', selector: '.plus', text: '增加一本', label: '只有符號的「＋」，名稱是「增加一本」（本站簡化的規則，不是螢幕閱讀器的輸出）' },
    { check: 'attr', selector: '.minus', name: 'disabled', label: '數量是 1 時，「－」是停用的（disabled）：不能再少，也看得出來' },
    { do: 'click', selector: '.plus' },
    { check: 'text', selector: '.qty', text: '2', label: '按一下「＋」，數量立刻從 1 變成 2' },
    { check: 'text', selector: '.subtotal', text: 'NT$ 640', match: 'includes', label: '小計也在同一刻更新成 NT$ 640：結果就出現在按鈕旁邊' },
  ],
};

// ---- the week's picks: links and filter chips (exercise 1) ----------------------------------------------------------
const PICKS = page('本週選書', `    body { margin: 0; padding: 16px; font-family: sans-serif; color: #1d2b42; background-color: #ffffff; }
    h1 { margin: 0 0 12px; font-size: 20px; }
    .filters { display: flex; flex-wrap: wrap; gap: 8px; margin: 0 0 12px; }
    .chip { padding: 4px 12px; border-style: solid; border-width: var(--chip-width); border-color: var(--chip-border); border-radius: 16px; background-color: #ffffff; color: #1d2b42; font-family: inherit; font-size: 15px; cursor: var(--chip-cursor); }
    .chip[aria-pressed="true"] { border-width: 2px; border-color: #1e5bb8; background-color: #1e5bb8; color: #ffffff; }
    .intro { margin: 0 0 12px; font-size: 16px; line-height: 1.6; }
    .intro a { color: #1e5bb8; text-decoration-line: var(--link-line); }
    .books { margin: 0; padding-left: 20px; line-height: 1.8; }`, `  <h1>本週選書</h1>
  <div class="filters" role="group" aria-label="依類別篩選">
    <button class="chip" id="chip-all" type="button" aria-pressed="true" data-cat="all">全部</button>
    <button class="chip" id="chip-novel" type="button" aria-pressed="false" data-cat="novel">小說</button>
    <button class="chip" id="chip-nature" type="button" aria-pressed="false" data-cat="nature">自然</button>
    <button class="chip" id="chip-travel" type="button" aria-pressed="false" data-cat="travel">旅行</button>
  </div>
  <p class="intro">這週的書由店員<a href="#staff">小島</a>挑選，每一本都附上<a href="#notes">試讀筆記</a>。</p>
  <ul class="books">
    <li data-cat="novel">燈塔看守人</li>
    <li data-cat="nature">島上的植物圖鑑</li>
    <li data-cat="travel">海風的筆記</li>
    <li data-cat="nature">潮間帶觀察手記</li>
  </ul>`, `    // 篩選：按下一個類別，它成為選取的那一個（aria-pressed），書單只留下那一類
    const chips = document.querySelectorAll('.chip');
    chips.forEach((chip) => chip.addEventListener('click', () => {
      chips.forEach((other) => other.setAttribute('aria-pressed', String(other === chip)));
      document.querySelectorAll('.books li').forEach((book) => {
        book.hidden = chip.dataset.cat !== 'all' && book.dataset.cat !== chip.dataset.cat;
      });
    }));`);

/** How a link and its paragraph are drawn (not their text, which always differs). */
const LINK_LOOK = ['color', 'background-color', 'text-decoration-line', 'font-weight', 'font-style', 'border-bottom-style', 'border-bottom-width'];
const LINK_DISTINCT = '文中的連結和內文不只差在顏色（WCAG 1.4.1）';
const CHIP_CURSOR = '滑鼠移到每個篩選標籤上，游標都是手指（本課的規則）';
const CHIP_SAME = '四個篩選標籤的外框一樣粗：同一種操作，同一種訊號';
const CHIP_BORDER = '沒有選取的篩選標籤，外框和白色背景至少 3:1（本課規範）';

const signals = designExercise({
  id: 'ixd01-x-signals', title: '本週選書：替連結與篩選標籤補上訊號',
  statement: '島嶼書店「本週選書」頁有兩種看不出能按的元素。文中的「小島」「試讀筆記」是連結，卻只靠藍色和內文區分；上方四個篩選標籤都能篩選書單，但只有選取的「全部」有外框，「小說」「自然」「旅行」看起來就像內文的黑字。用四個控制項補上訊號：連結的底線、標籤的游標、標籤外框的粗細與顏色。這些控制項設的是頁面的設計值（例如 `--link-line`），頁面的樣式用 `var(--link-line)` 讀它們。只要操作控制項，不需要寫 CSS；標籤按下去做什麼，是頁面的指令稿決定的，控制項改不到。',
  hints: [
    '連結的顏色已經和內文不同，還缺一個不靠顏色的訊號。內文裡的連結最常見的是哪一種？',
    '「全部」已經有 2px 的外框。讓其他三個標籤用一樣粗的外框，再挑一個在白底上看得清楚的外框顏色，例如 #6b7280。',
    '游標只有用滑鼠的人看得到：它是額外的訊號，不能代替外框。',
  ],
  explanation: '參考解答：文中的連結加上底線；四個篩選標籤都用 2px 的外框，沒有選取的用 #6b7280（在白底上 4.83:1），游標是手指。這一頁原本有兩種落差。連結只靠藍色和內文區分：顏色本身是一種訊號，但看不清楚顏色差別的人、或在強光下看螢幕的人，就難以分出哪幾個字能按；加上底線，連結多了一個不靠顏色的訊號，這是 WCAG 1.4.1 量的事（A）。篩選標籤是隱藏的可供性：它們本來就能篩選書單（檢查的第一步按下「小說」，頁面把它標成選取），只是缺少訊號。四個標籤用同樣粗的外框之後，畫面說的是「一排同一種東西，其中一個被選取」：能按的訊號由外框表達，選取的狀態由底色表達，兩件事各有自己的線索。外框一樣粗與 3:1 是本課規範（B）：真實的產品也常用 1px 的外框，或用淺色的底色代替外框，只要同一組標籤一致、在背景上看得清楚都可以。手指游標是本課的規則，但它只對滑鼠有用，所以不能單獨存在：只加游標、不加外框的標籤，在手機上仍然看起來像一般文字。',
  fixed: { html: PICKS },
  design: {
    mode: 'beginner',
    controls: [
      { id: 'link-line', label: '文中連結的底線（--link-line）', target: { variable: '--link-line' }, input: 'keyword', values: ['none', 'underline'], names: ['沒有底線', '底線'] },
      { id: 'chip-cursor', label: '篩選標籤的游標（--chip-cursor）', target: { variable: '--chip-cursor' }, input: 'keyword', values: ['default', 'pointer'], names: ['箭頭', '手指'] },
      { id: 'chip-width', label: '篩選標籤外框的粗細（--chip-width）', target: { variable: '--chip-width' }, input: 'scale', unit: 'px', values: [0, 1, 2] },
      { id: 'chip-border', label: '篩選標籤外框的顏色（--chip-border）', target: { variable: '--chip-border' }, input: 'color' },
    ],
    initial: { 'link-line': 'none', 'chip-cursor': 'default', 'chip-width': 0, 'chip-border': '#d5dbe3' },
  },
  solution: { 'link-line': 'underline', 'chip-cursor': 'pointer', 'chip-width': 2, 'chip-border': '#6b7280' },
  steps: [
    { do: 'click', selector: '#chip-novel' },
    { check: 'attr', selector: '#chip-novel', name: 'aria-pressed', value: 'true', label: '按下「小說」，頁面的指令稿把它標成選取（`aria-pressed="true"`）：篩選標籤本來就能按' },
    { check: 'distinct', category: 'A', selectors: ['.intro a', '.intro'], properties: LINK_LOOK, nonColor: true, label: LINK_DISTINCT },
    { check: 'style', selector: '.chip', property: 'cursor', value: 'pointer', every: true, label: CHIP_CURSOR },
    { check: 'same', category: 'B', selector: '.chip', properties: ['border-top-style', 'border-top-width'], label: CHIP_SAME },
    { check: 'contrast', category: 'B', selector: '.chip[aria-pressed="false"]', part: 'border', min: 3, every: true, label: CHIP_BORDER },
  ],
  mistakes: [
    { state: { 'chip-cursor': 'pointer', 'chip-width': 2, 'chip-border': '#6b7280' }, fails: LINK_DISTINCT,
      why: '篩選標籤都補好了，連結卻還是只靠藍色：對看不清楚顏色差別的人，「小島」「試讀筆記」和內文一樣。連結需要一個不靠顏色的訊號，例如底線。' },
    { state: { 'link-line': 'underline', 'chip-width': 2, 'chip-border': '#6b7280' }, fails: CHIP_CURSOR,
      why: '外框與底線都有了，但滑鼠移到標籤上，游標仍是箭頭，和移到一般文字上一樣。用滑鼠的人少了一個「這裡能按」的確認；它是額外的訊號，有外框時也值得加上。' },
    { state: { 'link-line': 'underline', 'chip-cursor': 'pointer', 'chip-width': 1, 'chip-border': '#6b7280' }, fails: CHIP_SAME,
      why: '沒有選取的標籤是 1px，「全部」是 2px：一排標籤裡，有一個的外框特別粗，看起來像另一種東西。同一種操作用同樣的外框，選取與否交給底色表達。' },
    { state: { 'link-line': 'underline', 'chip-cursor': 'pointer', 'chip-width': 2 }, fails: CHIP_BORDER,
      why: '外框加粗了，顏色卻還是淡灰色 #d5dbe3，在白底上只有約 1.4:1，幾乎看不見：有畫出來的訊號，不等於看得見的訊號。' },
  ],
});

// ---- new books and 「加入書單」 (exercise 2) --------------------------------------------------------------------------
const NEW_BOOKS = page('新書到貨', `    body { margin: 0; padding: 16px; font-family: sans-serif; color: #1d2b42; background-color: #ffffff; }
    h1 { margin: 0 0 12px; font-size: 20px; }
    .books { max-width: 400px; margin: 0 0 12px; padding: 0; list-style: none; }
    .books li { display: flex; flex-wrap: wrap; align-items: center; justify-content: space-between; gap: 8px; padding: 8px 0; border-bottom: 1px solid #d5dbe3; }
    .save { padding: 6px 12px; border: 1px solid #1e5bb8; border-radius: 6px; background-color: #ffffff; color: #1e5bb8; font-family: inherit; font-size: 15px; cursor: pointer; }
    .save .mark { display: none; }
    .save:active { background-color: var(--press-bg); }
    .save[aria-pressed="true"] { background-color: var(--saved-bg); color: var(--saved-text); }
    .save[aria-pressed="true"] .mark { display: var(--saved-mark); }
    .status { margin: 0; font-size: 14px; color: #4a5568; }`, `  <h1>新書到貨</h1>
  <ul class="books">
    <li><span class="book">海風的筆記</span><button class="save" id="save-1" type="button" aria-pressed="false"><span class="mark" aria-hidden="true">✓ </span>加入書單</button></li>
    <li><span class="book">島上的植物圖鑑</span><button class="save" id="save-2" type="button" aria-pressed="false"><span class="mark" aria-hidden="true">✓ </span>加入書單</button></li>
    <li><span class="book">燈塔看守人</span><button class="save" id="save-3" type="button" aria-pressed="false"><span class="mark" aria-hidden="true">✓ </span>加入書單</button></li>
  </ul>
  <p class="status" role="status"></p>`, `    // 加入書單：按一下加入，再按一下取消；按鈕的文字不變，狀態寫在 aria-pressed，結果寫在狀態列
    const status = document.querySelector('.status');
    document.querySelectorAll('.save').forEach((button) => button.addEventListener('click', () => {
      const added = button.getAttribute('aria-pressed') !== 'true';
      button.setAttribute('aria-pressed', String(added));
      const title = button.parentElement.querySelector('.book').textContent;
      status.textContent = added ? '《' + title + '》已加入你的書單。' : '《' + title + '》已從書單移除。';
    }));`);

/** How a button is drawn, its text included (a ✓ shown or not); never its outline, which a scripted click's focus may add. */
const BUTTON_LOOK = ['color', 'background-color', 'border-top-color', 'border-top-width', 'border-top-style', 'font-weight', ':text', ':icons'];
const SAVED_DISTINCT = '已加入的按鈕和還沒加入的看得出差別，而且不只差在顏色（本課規範）';
const SAVED_CONTRAST = '已加入的按鈕，文字達到 WCAG AA（1.4.3）';
const PRESS_DISTINCT = '按下的瞬間，按鈕看起來和平常不同（設計指引）';

const saved = designExercise({
  id: 'ixd01-x-saved', title: '加入書單：按下的瞬間與之後的狀態',
  statement: '「新書到貨」的每本書旁邊有一個「加入書單」：按一下加入，再按一下取消。頁面的指令稿已經會把按鈕的 `aria-pressed` 改成 `true`，並在下方的狀態列寫出結果；但已加入的按鈕看起來和還沒加入的一模一樣，按下的瞬間也沒有任何變化。用四個控制項設計兩層回饋：已加入的樣子（底色、文字顏色、要不要顯示 ✓），以及按下瞬間的底色。已加入的樣子要不只差在顏色，文字也要清楚可讀。想在預覽裡看按下的樣子，就在預覽上方的狀態切換器替第二本書的按鈕選「按下」。只要操作控制項，不需要寫 CSS。',
  hints: [
    '先在預覽裡按一下「加入書單」：狀態列有變，按鈕沒有。檢查也會先按第一本書的按鈕，再拿它和第三本比較。',
    '只換底色是「只靠顏色」；✓ 記號是不靠顏色的差別。',
    '底色換成深藍之後，文字顏色要跟著換成白色，不然字會和底色混在一起。',
  ],
  explanation: '參考解答：已加入的按鈕改成深藍底（#1e5bb8）白字，並顯示 ✓；按下的瞬間底色變成淺藍（#e8f0fb）。這一頁的行為本來就是對的：按下去，指令稿把 aria-pressed 改成 true，狀態列也說出結果；缺的是按鈕本身的回饋。兩層回饋各有任務：按下的瞬間（:active）在手指或滑鼠還沒放開時就回應，確認「這一下有按到」；已加入的樣子一直留在畫面上，讓之後再看書單的人分得出哪幾本加過，狀態列只說最近一次的結果。按鈕的文字保持「加入書單」，狀態由外觀與 aria-pressed 表達，這是切換按鈕常見的寫法；另一種做法是按下後把文字改成「已加入」並且不用 aria-pressed，兩種都可以，但不要混用，否則名稱和狀態會互相矛盾。只顯示 ✓、不改底色也會通過檢查，因為 ✓ 本身就是不靠顏色的差別；加上底色，是讓一整排按鈕裡已加入的那幾個更容易一眼找到。已加入的文字達到 AA 是標準（WCAG 1.4.3，A）；不只差在顏色是本課規範（B），本課要求每一種狀態的改變都有一個不靠顏色的線索；按下時看起來不同是設計指引（C），差多少才夠，要用真的滑鼠和手指試。',
  fixed: { html: NEW_BOOKS },
  design: {
    mode: 'beginner',
    controls: [
      { id: 'saved-bg', label: '已加入：按鈕底色（--saved-bg）', target: { variable: '--saved-bg' }, input: 'color' },
      { id: 'saved-text', label: '已加入：按鈕文字顏色（--saved-text）', target: { variable: '--saved-text' }, input: 'color' },
      { id: 'saved-mark', label: '已加入：✓ 記號（--saved-mark）', target: { variable: '--saved-mark' }, input: 'keyword', values: ['none', 'inline'], names: ['不顯示', '顯示'] },
      { id: 'press-bg', label: '按下的瞬間：按鈕底色（--press-bg）', target: { variable: '--press-bg' }, input: 'color' },
    ],
    initial: { 'saved-bg': '#ffffff', 'saved-text': '#1e5bb8', 'saved-mark': 'none', 'press-bg': '#ffffff' },
  },
  solution: { 'saved-bg': '#1e5bb8', 'saved-text': '#ffffff', 'saved-mark': 'inline', 'press-bg': '#e8f0fb' },
  steps: [
    { do: 'click', selector: '#save-1' },
    { check: 'attr', selector: '#save-1', name: 'aria-pressed', value: 'true', label: '按下第一本書的「加入書單」，頁面的指令稿把它的 aria-pressed 改成 true（行為是頁面自己的）' },
    { check: 'distinct', category: 'B', selectors: ['#save-1', '#save-3'], properties: BUTTON_LOOK, nonColor: true, label: SAVED_DISTINCT },
    { check: 'contrast', category: 'A', selector: '#save-1', label: SAVED_CONTRAST },
    { do: 'state', selector: '#save-2', state: 'active' },
    { check: 'distinct', category: 'C', selectors: ['#save-2', '#save-3'], properties: BUTTON_LOOK, label: PRESS_DISTINCT },
  ],
  mistakes: [
    { state: { 'saved-bg': '#1e5bb8', 'saved-text': '#ffffff', 'press-bg': '#e8f0fb' }, fails: SAVED_DISTINCT,
      why: '已加入的按鈕變成深藍底白字，看得出不同了，但只差在顏色：看不清楚顏色差別的人、或把畫面調成灰階時，差別就小得多。加上 ✓ 這種不靠顏色的線索。' },
    { state: { 'saved-bg': '#1e5bb8', 'saved-mark': 'inline', 'press-bg': '#e8f0fb' }, fails: SAVED_CONTRAST,
      why: '底色換成深藍，文字卻還是同一個藍色 #1e5bb8：字和底色一樣，對比 1:1，按下之後按鈕上的字就消失了。換底色時要同時決定文字的顏色。' },
    { state: { 'saved-bg': '#1e5bb8', 'saved-text': '#ffffff', 'saved-mark': 'inline' }, fails: PRESS_DISTINCT,
      why: '已加入的樣子做好了，按下的瞬間卻和平常一樣：手指按下去、還沒放開的那一刻，畫面沒有任何回應，要等放開後才知道有沒有按到。' },
  ],
  states: [{ selector: '#save-2', label: '第二本書的按鈕' }],
});

// ---- case analysis ----------------------------------------------------------------------------------------------------
const elements: CaseScenario = {
  id: 'ixd01-elements', title: '島嶼書店走查：八個元素',
  description: '設計小組在電腦與手機上把島嶼書店的書單、書卡、購物車與書籍頁各操作一遍，記下八個元素：畫面上看得到什麼訊號，按下去（或在手機上滑動）實際發生什麼事。頁面與紀錄都是示意的。',
  cards: [
    { id: 'e-buy', text: '書卡上的「加入購物車」：深藍底白字的圓角按鈕，滑鼠移上去游標變成手指；按下去，書加進購物車。' },
    { id: 'e-next', text: '搜尋結果最下方的「下一頁 ›」：藍色的字加上底線；按下去打開第 2 頁的結果。' },
    { id: 'e-badge', text: '書卡左上角的「本週推薦」：淺藍底、藍色外框，滑鼠移上去游標變成手指；按下去什麼也沒發生。' },
    { id: 'e-play', text: '書封照片中央印著一個圓形的 ▶ 圖案，像影片的播放鍵；按下去什麼也沒發生，它只是封面設計的一部分。' },
    { id: 'e-title', text: '書名《海風的筆記》：和作者名一樣是深灰色的字，沒有底線，游標也不變；按下去會打開這本書的介紹頁。' },
    { id: 'e-swipe', text: '手機版購物車裡的每一本書：畫面上沒有按鈕、圖示或文字提示；用手指往左滑，會出現「移除」。' },
    { id: 'e-price', text: '書卡上的價格「NT$ 320」：一般的黑字；按下去沒有任何反應，它本來就只是資訊。' },
    { id: 'e-copyright', text: '書籍頁最下方的版權說明：灰色的小字；按下去沒有任何反應。' },
  ],
};
const AFFORDANCE_ANSWER: Record<string, string> = {
  'e-buy': 'shown', 'e-next': 'shown', 'e-badge': 'false', 'e-play': 'false',
  'e-title': 'hidden', 'e-swipe': 'hidden', 'e-price': 'plain', 'e-copyright': 'plain',
};

const actions: CaseScenario = {
  id: 'ixd01-actions', title: '島嶼書店的八個操作',
  description: '開發小組記下島嶼書店八個操作大約要多久完成，以及結果出現在哪裡。時間都是示意的大約值，實際會隨網路與裝置改變。',
  cards: [
    { id: 'a-stock', text: '打開「只顯示有庫存」的開關：書單在大約 0.1 秒內重新排好，就在開關正下方。' },
    { id: 'a-expand', text: '按書籍頁的「出版資訊」：內容在原地展開，不到 0.1 秒。' },
    { id: 'a-cart', text: '在書單頁按「加入購物車」：大約 0.2 秒完成，但購物車在另一頁，書單頁上沒有任何改變。' },
    { id: 'a-reset', text: '在登入頁按「寄出重設密碼信」：大約 0.5 秒完成，信寄到讀者的信箱，頁面本身沒有改變。' },
    { id: 'a-notify', text: '在設定頁按「儲存到貨通知」：大約 0.3 秒完成，設定頁看起來和儲存前一模一樣。' },
    { id: 'a-search', text: '在全站搜尋「燈塔」：大約 3 秒才出現結果。' },
    { id: 'a-report', text: '按「產生年度閱讀報告」：大約 20 秒才完成。' },
    { id: 'a-upload', text: '上傳一個 30 MB 的朗讀試聽檔：大約 1 分鐘才完成。' },
  ],
};
const FEEDBACK_ANSWER: Record<string, string> = {
  'a-stock': 'instant', 'a-expand': 'instant',
  'a-cart': 'confirm', 'a-reset': 'confirm', 'a-notify': 'confirm',
  'a-search': 'progress', 'a-report': 'progress', 'a-upload': 'progress',
};

// ---- the lesson -------------------------------------------------------------------------------------------------------
export const IXD01: LessonContent = {
  lessonId: 'IXD01',
  motivation: '島嶼書店的書卡上，「本週推薦」有外框、有底色，按下去卻什麼也不會發生；書名其實能打開介紹頁，卻和一般標題長得一模一樣；「加入書單」按下之後，按鈕看起來沒有任何改變。介面上的每個元素都在回答兩個問題：這裡能做什麼？做了之後發生了什麼？這一課用可供性（affordance）、訊號（signifier）、對應（mapping）與回饋（feedback）這幾個詞，找出「看起來不能點」與「點了沒反應」的地方，再用設計控制面板替真的操作補上訊號、替操作之後的狀態補上看得見的改變。',
  sections: [
    {
      id: 'ixd01-affordance', title: '能做什麼，與看得出能做什麼',
      blocks: [
        { type: 'p', text: '互動設計（interaction design）處理的是人和介面之間的一來一往。UI 設計島問的是「這個狀態看起來如何」：顏色、字級、對比、元件的外觀；這座島問的是另外四個問題：人怎麼知道這裡能操作？操作之後發生什麼事、多快知道？怎麼完成一件事？做錯了怎麼辦？這一課處理前兩個問題。' },
        { type: 'p', text: '可供性（affordance）是一個東西允許人做的事：按鈕可以按、連結可以打開另一頁、欄位可以輸入文字。訊號（signifier）是告訴人「這裡可以這樣做」的線索：按鈕的外框與底色、連結的底線、滑鼠游標變成手指、一個「＋」的圖示。這個區分常被歸給設計研究者諾曼（Don Norman）：可供性決定能不能做，訊號決定看不看得出來能做。兩者是分開的：能做的事可能沒有訊號，有訊號的地方也可能什麼都不能做。' },
        { type: 'p', text: '在網頁上，兩者通常由不同的東西決定。能不能按，由 HTML 與頁面的指令稿決定：`button`、`a href` 這類元素本來就能操作，按下去做什麼由指令稿決定。看不看得出來，主要由外觀決定，也就是 CSS。下面的書卡同時有兩種落差。' },
        { type: 'example', id: 'ixd01-card' },
        { type: 'p', text: '書名《海風的筆記》是一個連結，按下去會打開介紹頁，但它沒有底線，顏色和一般標題一樣：它有可供性，缺少訊號。「本週推薦」剛好相反：它有外框、底色，滑鼠移上去還變成手指，卻只是一段文字，按下去什麼也不會發生：它有訊號，沒有可供性。「加入購物車」兩者都有。' },
        { type: 'p', text: '這座島的頁面練習都用設計控制面板作答：你只操作有名稱的控制項，面板產生頁面的 `style.css`，產生的 CSS 會一起顯示，但不需要寫。控制項只改外觀，改不到行為：哪些元素能操作、按下去會發生什麼，是頁面的 HTML 與指令稿決定的。所以這一課修的是訊號與狀態的樣子；把一段文字換成真的按鈕，屬於 HTML 的實作，網頁群島的 WEB13 會處理。範例的事實清單裡，role（角色）與 name（名稱）這類檢查是本站簡化的規則：依元素的標籤與屬性推出它是按鈕、連結還是一般內容，不是螢幕閱讀器實際念出的內容。' },
      ],
    },
    {
      id: 'ixd01-gaps', title: '兩種落差：假的與隱藏的可供性',
      blocks: [
        { type: 'p', text: '把「看起來能不能操作」和「實際能不能操作」交叉，會得到四格。兩格是一致的：看起來能按也真的能按，看起來是內容也真的只是內容。另外兩格是落差：' },
        { type: 'table', head: ['', '實際可以操作', '實際不能操作'], rows: [
          ['看起來可以操作', '訊號正確：深藍底白字的「加入購物車」', '假的可供性（false affordance）：有外框、手指游標的「本週推薦」'],
          ['看起來不能操作', '隱藏的可供性（hidden affordance）：沒有底線的書名連結', '一般內容：價格、作者名'],
        ] },
        { type: 'p', text: '兩種落差的代價不同。假的可供性讓人白按一次，還可能讓人開始懷疑其他元素是不是也一樣；隱藏的可供性讓功能像是不存在，例如往左滑才會出現的「移除」，畫面上沒有任何提示時，要先試過才知道它在那裡。修正的方向也相反：假的可供性要拿掉訊號，或真的給它功能（「本週推薦」可以改成打開推薦書單的連結）；隱藏的可供性要補上訊號，或另外提供一個看得見的操作。' },
        { type: 'p', text: '本課判斷「看起來可以操作」的方法，是看畫面上有沒有本課列的訊號：按鈕的外框或底色、連結的底線、手指游標、表示操作的圖示。這是為了讓分類有共同的依據，不是在預測讀者會不會發現；讀者實際上有沒有發現，要觀察真的使用者。個案分析練習的第一題，用下面這份走查紀錄練習分類。' },
        { type: 'example', id: 'ixd01-elements' },
      ],
    },
    {
      id: 'ixd01-signals', title: '替真的操作補上訊號',
      blocks: [
        { type: 'p', text: '常見的訊號各有適合的地方，也各有限制。選訊號時要問兩件事：這一種元素在這個產品裡平常用什麼訊號（同一種操作要用同一種訊號），以及這個訊號在每一種裝置上都看得到嗎？' },
        { type: 'table', head: ['訊號', '常見的用法', '限制'], rows: [
          ['底線', '文中的連結', '連結如果只靠顏色和內文區分，看不清楚顏色差別的人就難以分辨'],
          ['外框或底色', '按鈕、篩選標籤', '同一種操作要用同一種外框；外框太淡，就和沒有一樣'],
          ['手指游標', '滑鼠移到能按的元素上', '只有用滑鼠的人看得到；觸控螢幕沒有游標'],
          ['圖示與文字', '「＋」「✓」「移除」', '只有符號的按鈕，還需要一個說出動作的名稱'],
          ['位置與慣例', '頁首的搜尋框、右上角的購物車', '依賴讀者在其他網站累積的經驗'],
        ] },
        { type: 'p', text: '設計練習的第一題是島嶼書店的「本週選書」：文中的連結只靠藍色和內文區分；四個篩選標籤裡，只有選取的「全部」有外框，其他三個看起來像內文的黑字，按下去卻會篩選書單。你要用控制項補上訊號。這些控制項設的是頁面的設計值（design token），例如 `--link-line`，頁面的樣式寫成 `text-decoration-line: var(--link-line)`：一個值改一次，所有用到它的地方一起改變。' },
        { type: 'p', text: '練習裡的每一項設計檢查前面有分類標籤。A 標準：客觀、可以量測的要求，只寫出實際量到的 WCAG（Web Content Accessibility Guidelines，網頁內容無障礙指引）成功準則，例如「連結和內文不只差在顏色」量的是 1.4.1，文字對比量的是 1.4.3 的 AA。B 本課規範：這一課設定的設計限制，例如同一組標籤用一樣粗的外框、外框和背景至少 3:1。C 設計指引：經驗法則，例如按下時看起來和平常不同。沒有分類標籤的檢查，例如按下之後的屬性、元素的 role、游標的樣子，是頁面的事實或本課的規則，它們的說明會寫清楚是哪一種。' },
        { type: 'callout', tone: 'warning', title: '檢查證明訊號存在，不證明有人看見', text: '設計練習的檢查確認的是這一頁上的事實：連結有底線、標籤有外框、游標是手指、已加入的按鈕樣子不同。通過只代表這些訊號與狀態的改變存在，不代表讀者一定會注意到或看得懂，那要觀察或測試。也要記得觸控螢幕：手機與平板沒有滑過（hover），也沒有游標，手指游標與滑過才出現的提示在那裡都不存在。所以游標只能是額外的訊號，一直畫在畫面上的外框、底色、底線與文字才是主要的訊號。' },
        { type: 'p', text: '補訊號也包括拿掉不該有的訊號。上面書卡的「本週推薦」不能按，就不該有手指游標與按鈕的樣子；如果團隊希望它能按，就要真的給它功能，例如打開本週推薦的書單。在範例裡把它的游標改成箭頭：它少了一個錯誤的訊號，但外框與底色仍讓它像按鈕，完整的修正還要改它的外觀或行為。' },
      ],
    },
    {
      id: 'ixd01-mapping', title: '對應：控制項的排列對上它的效果',
      blocks: [
        { type: 'p', text: '對應（mapping）是控制項的排列方式和它影響的東西之間的關係。常被拿來說明的例子是爐子：四個爐口排成田字，四個旋鈕卻排成一排，每次都要想一下哪個旋鈕管哪個爐口；把旋鈕排成和爐口一樣的田字，就不必想。介面上也一樣：調整數量的「－」在左、「＋」在右，和數線由小到大的方向一致；一個設定的開關放在它影響的內容旁邊，而不是頁面的另一頭。' },
        { type: 'example', id: 'ixd01-stepper' },
        { type: 'p', text: '這個數量控制同時示範了對應與回饋：減少在左、增加在右；按下「＋」，數量與小計就在按鈕旁邊同時改變；數量是 1 時「－」是停用的，看得出不能再減。「＋」和「－」只有符號，所以頁面另外給了它們說出動作的名稱（「增加一本」「減少一本」），讓用螢幕閱讀器的人也能知道它們做什麼；範例用 name 檢查確認這個名稱，它是本站簡化的規則，不是螢幕閱讀器的實際輸出。' },
        { type: 'p', text: '對應依靠的是慣例與空間關係，不是定律。由右至左書寫的語言，方向的慣例可能相反；一個排法好不好，最後還是要看使用的人。所以這類「方向」的檢查在本課標成 C 設計指引。' },
      ],
    },
    {
      id: 'ixd01-feedback', title: '回饋：按下的瞬間，和之後的結果',
      blocks: [
        { type: 'p', text: '回饋（feedback）是每個操作之後，介面告訴人「收到了，結果是這樣」。UI 設計島的 UI01 已經把回饋列為好介面的四個判準之一；這一課再往下分：一個操作通常需要兩層回饋。第一層是按下的瞬間：按鈕看起來被按下了（CSS 的 :active 狀態），讓人知道這一下有按到。第二層是結果：狀態改變了、資料送出了、或者要等一下，介面要說出來。' },
        { type: 'p', text: '「加入書單」是一個切換按鈕（toggle button）：按一下加入，再按一下取消。島嶼書店的頁面讓按鈕的文字保持「加入書單」，把「是否已加入」寫在 `aria-pressed` 屬性，讓輔助科技可以取得這個狀態。問題在畫面：已加入的按鈕看起來和還沒加入的一模一樣，用眼睛看書單的人分不出哪幾本加過。UI12 教的是每一種狀態要長什麼樣子；這裡先問更前面的問題：狀態改變了，畫面上看得出來嗎？' },
        { type: 'p', text: '設計練習的第二題就是這個頁面。檢查先按一下第一本書的「加入書單」，確認頁面的指令稿把 `aria-pressed` 改成 `true`，再比較已加入與還沒加入的按鈕；接著強制第二本書的按鈕進入按下的狀態，比較它和平常的樣子。本課規範要求已加入的狀態不只靠顏色區分：一個 ✓ 記號，在看不清楚顏色差別時也看得出來。' },
        { type: 'p', text: '回饋要用哪一種，常用一組經驗法則來想：先看結果多久出現，再看結果出現在哪裡。下表是本課的回饋表，秒數都是大約的：' },
        { type: 'table', head: ['結果多久出現、出現在哪裡', '本課建議的回饋', '例子'], rows: [
          ['大約 0.1 秒內，就在操作的地方', '立即的視覺變化：元件本身的改變就是回饋', '切換開關、展開說明、輸入文字'],
          ['要等大約 1 秒以上', '進度指示：說出正在做什麼；大約 10 秒以上，再顯示進度並可以取消', '全站搜尋、產生報告、上傳檔案'],
          ['很快完成，但結果在看不到的地方', '結果的確認：在操作的地方說出做了什麼、結果在哪裡', '加入購物車、寄出信件、儲存設定'],
        ] },
        { type: 'callout', tone: 'note', title: '0.1、1、10 秒是經驗法則', text: '這三個數字是設計上常用的經驗法則（C 設計指引），用來決定回饋的種類，不是 WCAG 的要求，本課的檢查也不量時間。等待的感受會受網路、裝置與讀者的期待影響，要在真實的情況下觀察。' },
        { type: 'p', text: '個案分析練習的第二題，用下面這份操作清單，依本課的回饋表替每個操作選出回饋的種類。' },
        { type: 'example', id: 'ixd01-actions' },
      ],
    },
    {
      id: 'ixd01-limits', title: '檢查能確認的，和要觀察的',
      blocks: [
        { type: 'p', text: '這一課的頁面檢查確認的是幾件確定的事：連結不只靠顏色和內文區分、標籤有一致而且清楚的外框、按下之後頁面的狀態真的改了、已加入的樣子和平常不同、按下的瞬間有變化。這些是好的互動的必要條件，不是證明：通過檢查不代表頁面符合 WCAG，也不代表讀者會發現每一個能按的元素。' },
        { type: 'p', text: '讀者實際上有沒有注意到訊號、看不看得懂回饋，要觀察真的使用者操作；UX 研究島教這些研究方法（UX03 教怎麼規劃）。請人來試之前，自己可以先用幾種方式走一遍：' },
        { type: 'list', items: [
          '用滑鼠，也用手指（或瀏覽器的觸控模擬）操作一遍：沒有游標也沒有滑過時，還看得出哪裡能按嗎？',
          '只用鍵盤按 Tab 走一遍：每一個能操作的元素都到得了，焦點也看得見嗎？',
          '把畫面調成灰階看一遍：哪些狀態只靠顏色在區分？',
          '每按一個按鈕，問一次：畫面在哪裡告訴我它收到了、結果是什麼？',
        ] },
        { type: 'callout', tone: 'tip', title: '先找落差，再決定改外觀還是改行為', text: '找到「看起來與實際」不一致的元素時，先決定哪一邊是對的。功能是對的，就補上訊號；訊號是對的（大家都以為它能按，而且它應該能按），就請工程師補上行為；兩邊都不需要，就讓它安靜地當一般內容。' },
      ],
    },
  ],
  examples: [],
  exercises: [],
  quiz: [
    {
      id: 'ixd01-q1', prompt: '島嶼書店書卡上的書名《海風的筆記》是一個連結，按下去會打開介紹頁，但它沒有底線，顏色也和一般標題一樣。依本課的說法，下面哪一個描述最準確？',
      options: [
        '它有可供性，缺少訊號：這是隱藏的可供性',
        '它有訊號，缺少可供性：這是假的可供性',
        '它沒有可供性，也沒有訊號：這是一般內容',
        '它的可供性與訊號都有，不需要修改',
      ],
      answer: 0,
      explanation: '按下去會打開介紹頁，表示它有可供性（能做這件事）；但畫面上沒有底線、顏色也和標題相同，沒有本課列的任何訊號，所以是「實際可以、看起來不行」的隱藏的可供性。假的可供性剛好相反：有訊號卻不能做；一般內容是兩者都沒有。',
    },
    {
      id: 'ixd01-q2', prompt: '書卡上的「本週推薦」有外框和底色，滑鼠移上去游標變成手指，按下去卻什麼也不會發生。下面哪一個是最直接的修正方向？',
      options: [
        '把它的外框改粗一點，讓它更醒目',
        '在它旁邊加一行「請點這裡」',
        '換一個更鮮豔的底色',
        '拿掉讓它像按鈕的訊號（手指游標、按鈕的外框與底色），或真的給它功能，例如打開推薦書單',
      ],
      answer: 3,
      explanation: '這是假的可供性：訊號說「可以按」，實際上不能。修正有兩個方向：讓外觀說實話（拿掉手指游標與按鈕的樣子），或讓行為跟上外觀（真的做成打開推薦書單的連結）。加粗外框、換更鮮豔的底色或加上「請點這裡」，都是在加強一個錯誤的訊號。',
    },
    {
      id: 'ixd01-q3', prompt: '設計練習的檢查「文中的連結和內文不只差在顏色」標著 A（WCAG 1.4.1）。它量的是什麼？',
      options: [
        '連結的藍色和白色背景的對比達到 AA',
        '連結和周圍的內文之間，除了顏色，至少還有一項不靠顏色的差別，例如底線',
        '每一位讀者都會注意到連結',
        '整個頁面符合 WCAG 的所有要求',
      ],
      answer: 1,
      explanation: 'distinct 檢查加上「不只靠顏色」時，比較連結和內文畫出來的樣子，要求至少一項差別不是顏色，例如底線或字重；這對應 WCAG 1.4.1「資訊不能只靠顏色傳達」。它不量連結文字的對比（那是 1.4.3），也不能證明讀者會注意到；通過一項檢查更不代表整個頁面符合 WCAG。',
    },
    {
      id: 'ixd01-q4', prompt: '把篩選標籤的游標改成手指之後，用手機瀏覽同一頁的讀者會看到什麼？',
      options: [
        '手機也會顯示手指游標，所以訊號已經足夠',
        '手機會自動替能按的元素加上底線',
        '觸控螢幕沒有游標，也沒有滑過；手機上看得到的只有一直畫在畫面上的訊號，例如外框、底色與文字',
        '手機上的讀者不需要訊號，因為他們會用手指到處試',
      ],
      answer: 2,
      explanation: '手指游標只在用滑鼠時出現，觸控螢幕沒有游標，也沒有「滑過才出現」的效果。所以游標只能是額外的訊號，一直看得到的外框、底色、底線與文字才是主要的訊號。手機不會自動加上底線；「讀者會到處試」是一個假設，不能拿來代替訊號。',
    },
    {
      id: 'ixd01-q5', prompt: '購物車要放一組調整數量的按鈕。依本課說的對應，下面哪一種排法最好？',
      options: [
        '「＋」在左、「－」在右，數量放在最右邊',
        '「－」在左、數量在中間、「＋」在右',
        '「＋」和「－」放在頁面最下方，數量留在書名旁邊',
        '只放一個「＋」；要減少時，把整本書移除再重新加入',
      ],
      answer: 1,
      explanation: '對應是控制項的排列和效果之間的關係。「－」在左、「＋」在右，和數線由小到大的方向一致，數量夾在中間，按下之後的結果就出現在按鈕旁邊。按鈕離數量很遠，要來回對照；只有「＋」的設計讓減少一本變成好幾個步驟。由右至左書寫的語言可能有不同的慣例，所以這是設計指引，不是定律。',
    },
    {
      id: 'ixd01-q6', prompt: '「加入書單」按下之後，頁面的指令稿把 aria-pressed 改成 true，狀態列也寫出「已加入你的書單」，但按鈕本身看起來和按之前一模一樣。下面哪一個說法最恰當？',
      options: [
        '行為已經正確，外觀不需要改',
        '應該拿掉 aria-pressed，因為畫面上看不出來',
        '只要把已加入的按鈕換成另一個顏色就完成了',
        '狀態改變了，但看著書單的人分不出哪幾本加過；要讓已加入的樣子看得出來，而且本課規範要求不只靠顏色',
      ],
      answer: 3,
      explanation: 'aria-pressed 讓輔助科技可以取得狀態，狀態列也說了最近一次的結果；但之後再看書單，三個按鈕仍然一模一樣，用眼睛看的人分不出哪幾本已經加過，所以畫面上也要有狀態的改變。只換顏色會讓按鈕「看得出差別」，卻不符合本課「不只靠顏色」的規範；拿掉 aria-pressed 則是把已有的資訊丟掉。',
    },
    {
      id: 'ixd01-q7', prompt: '按「產生年度閱讀報告」之後，大約要 20 秒才會完成。依本課的回饋表（經驗法則），最合適的回饋是哪一個？',
      options: [
        '不需要回饋，報告出現時讀者自然知道',
        '只要讓按鈕在按下的瞬間變色',
        '說出正在產生報告、顯示進度，並讓讀者可以取消',
        '一按下就顯示「報告已產生」',
      ],
      answer: 2,
      explanation: '依本課的回饋表，要等大約 1 秒以上就需要進度指示，大約 10 秒以上再加上進度與取消，20 秒屬於後者。按下瞬間的變色只確認「有按到」，說不出還要等多久；結果還沒出來就說「已產生」是錯誤的回饋。這些秒數是經驗法則（C），實際要觀察讀者等待時的情況。',
    },
    {
      id: 'ixd01-q8', prompt: '設計練習的檢查全部通過了。下面哪一個說法最恰當？',
      options: [
        '通過代表檢查量到的訊號與狀態改變確實存在於這一頁；讀者有沒有注意到、看不看得懂，還要觀察或測試',
        '這一頁已經符合 WCAG',
        '每一位讀者都會發現頁面上所有能按的元素',
        '檢查只是參考，沒有通過也沒有關係',
      ],
      answer: 0,
      explanation: '頁面檢查確認的是幾件確定的事，例如連結有底線、標籤有清楚的外框、已加入的按鈕看起來不同。它們是必要條件，不是證明：通過不代表頁面符合 WCAG，也不能保證讀者會發現或看懂，那要觀察真的使用者。反過來，標準（A）與本課規範（B）的項目在練習裡都要做到，不是「沒有關係」。',
    },
  ],
  webCode: {
    modes: ['beginner'],
    examples: [card, stepper],
    exercises: [signals, saved],
  },
  cases: {
    scenarios: [elements, actions],
    exercises: [
      {
        id: 'ixd01-x-affordances', kind: 'classify', scenario: 'ixd01-elements', title: '看起來 × 實際：把八個元素歸到四格',
        statement: '依本課的分法，把走查記下的八個元素歸到四格之一。「看起來可以操作」看的是紀錄裡有沒有本課列的訊號（按鈕的外框或底色、連結的底線、手指游標、表示操作的圖示）；「實際可以操作」看的是按下去（或滑動）有沒有發生事情。',
        items: Object.keys(AFFORDANCE_ANSWER),
        categories: [
          { id: 'shown', label: '看起來可以操作，也真的可以' },
          { id: 'false', label: '看起來可以，卻不能（假的可供性）' },
          { id: 'hidden', label: '看起來不行，卻可以（隱藏的可供性）' },
          { id: 'plain', label: '看起來不行，也真的不能（一般內容）' },
        ],
        answer: AFFORDANCE_ANSWER,
        hints: [
          '每一句紀錄都分成兩半：前半是畫面上看得到的訊號，後半是按下去實際發生的事。兩半分開判斷。',
          '▶ 圖案也是一種訊號：它在說「這裡可以播放」。',
          '在手機上只能靠滑動發現的操作，畫面上有沒有任何訊號？',
        ],
        explanation: '一致的兩格：「加入購物車」與「下一頁 ›」有訊號也真的能操作；價格與版權說明沒有訊號，也只是資訊。假的可供性：「本週推薦」的外框、底色與手指游標，以及書封上的 ▶ 圖案，都在說「可以按」，按下去卻沒有反應。隱藏的可供性：書名連結與往左滑的「移除」能做事，畫面上卻沒有任何訊號。這個分法依本課列的訊號判斷，是為了有共同的依據，不是預測讀者會不會發現；實際上有沒有人發現，要觀察。修正的方向各有不只一種：「本週推薦」可以拿掉按鈕的樣子，也可以真的做成推薦書單的連結；往左滑的「移除」可以保留，再加上一個看得見的「移除」按鈕或圖示，讓不會滑動的人也能完成；書名可以加上底線，也可以把整張書卡做成一個看得出能按的區塊。',
        mistakes: [
          { answer: { ...AFFORDANCE_ANSWER, 'e-badge': 'shown' }, rule: 'classify.category', why: '「本週推薦」看起來像按鈕，就以為它能按；但紀錄寫的是按下去什麼也沒發生。訊號說可以、實際不行，是假的可供性。' },
          { answer: { ...AFFORDANCE_ANSWER, 'e-title': 'plain' }, rule: 'classify.category', why: '書名看起來就是一行標題，於是歸到一般內容；但紀錄寫的是按下去會打開介紹頁。實際能做、看起來不行，是隱藏的可供性。' },
          { answer: { ...AFFORDANCE_ANSWER, 'e-swipe': 'plain' }, rule: 'classify.category', why: '畫面上什麼都沒有，就以為不能操作；但往左滑會出現「移除」。看不見的手勢也是一種操作，缺的是訊號。' },
        ],
      },
      {
        id: 'ixd01-x-feedback', kind: 'classify', scenario: 'ixd01-actions', title: '每個操作需要哪一種回饋',
        statement: '依本課的回饋表（經驗法則，不是標準），替每個操作選出它最需要的回饋：先看結果要等多久，再看結果出現在不在操作的地方。',
        items: Object.keys(FEEDBACK_ANSWER),
        categories: [
          { id: 'instant', label: '立即的視覺變化' },
          { id: 'progress', label: '進度指示' },
          { id: 'confirm', label: '結果的確認' },
        ],
        answer: FEEDBACK_ANSWER,
        hints: [
          '先問：要等大約 1 秒以上嗎？是的話，不論結果出現在哪裡，等待的時候都需要進度指示。',
          '很快就完成的操作，再問：結果就出現在操作的地方嗎？是的話，元件本身的改變就是回饋；不是的話，要在操作的地方說出結果。',
        ],
        explanation: '依本課的回饋表：開關與展開在 0.1 秒內就在原地改變，元件與內容本身的變化就是回饋，不需要再跳一則訊息。加入購物車、寄出重設密碼信、儲存到貨通知都很快完成，但結果在別的頁面、讀者的信箱，或在畫面上看不出差別，要在操作的地方說出「已加入購物車」「信已寄出」「已儲存」這類結果。搜尋、產生報告與上傳都要等 1 秒以上，等待時要說出正在做什麼；報告與上傳超過 10 秒，再顯示進度並讓讀者可以取消。其他合理的選擇：加入購物車也可以讓頁首購物車圖示的數字改變，再加一則簡短的訊息；搜尋如果在 1 秒內就完成，可以不顯示進度；進度指示結束時，報告與上傳通常也需要一個結果的確認。這張表是經驗法則，秒數是大約值，真實的感受要觀察。',
        mistakes: [
          { answer: { ...FEEDBACK_ANSWER, 'a-cart': 'instant' }, rule: 'classify.category', why: '0.2 秒很快，就以為不需要特別的回饋；但購物車在另一頁，書單頁上什麼都沒變，看不到結果。很快完成、結果卻在看不到的地方，要確認結果。' },
          { answer: { ...FEEDBACK_ANSWER, 'a-stock': 'confirm' }, rule: 'classify.category', why: '以為每個操作都要跳出一則「已套用」的訊息；但書單就在開關正下方立刻改變，內容本身的變化已經是回饋，再多一則訊息只是干擾。' },
          { answer: { ...FEEDBACK_ANSWER, 'a-search': 'instant' }, rule: 'classify.category', why: '搜尋結果最後會出現在畫面上，就以為像開關一樣不用處理；但要等大約 3 秒，這段時間畫面沒有任何改變，看不出是在搜尋，還是沒有按到。' },
        ],
      },
    ],
  },
};
