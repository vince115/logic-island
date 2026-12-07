import type { CaseExercise, CaseQuery, CaseScenario } from '@/lib/case/types';
import { designExample, designExercise } from '@/lib/webcode/controls';
import type { WebControl, WebExample, WebStep } from '@/lib/webcode/lesson';
import type { LessonContent } from '../schema';

/*
 * IXD10 目標尺寸、Fitts 定律與手勢設計 (IXD-2). Interaction behaviour, not visual design: can a finger or a cursor reach a
 * target and hit it, and can an action that is only a gesture be done another, visible way. The running example is
 * 島嶼書店 on a phone (every page 360px wide, W7 widths and a 360 × 640 check viewport); pages are small and fictional.
 * Fitts's law is taught as a model (C): ID = log2(D/W + 1) is computed in the text and the quiz (the engine has no
 * logarithm, the audit's G5); the case part ranks by D/W (a CA7 derived column, hidden, so the learner computes it), which
 * orders the targets as the ID does.
 * Pages: the cart's quantity stepper at 28px on a beginner panel (one token, --step-size): its 24 × 24 is observed as A
 * (WCAG 2.5.8, passing), its width under this lesson's 44 with a W9 box (op max, no category), a click still works (W1);
 * the cart where a book can only be swiped away, a plain page whose swipe is the page's own pointer script (W9 pointer:
 * a short swipe does nothing, a long one removes the book, no 「刪除」 anywhere).
 * Exercises: (beginner) the review's five stars, 14px and touching: a click on the fourth star first (W1, the page's own
 * script records it), then every star at least 24 × 24 (scale, A: on this page no 2.5.8 exception applies, because the
 * panel's only undersized star is 14px and its largest gap 8px, so the 24px circles always overlap; no equivalent control,
 * not inline, not drawn by the browser), at least 44 × 44 (B, this lesson's rule) and 8px apart (scale on column-gap, B);
 * (intermediate) the same swipe-only cart with a visible 「刪除」 (keyword tokens for display, a size token, the gap as a
 * control): the swipe still works (pointer, count), the button is drawn at 44 × 44 (B) and 8px from 「＋」 (B), its name
 * says which book (W5, no category) and a click removes the book (text, no category). The hint 「向左滑可以刪除」 is a
 * control too: a mistake shows only the hint (discoverability is not an alternative). WCAG 2.5.1 and 2.5.7 are cited in
 * the text for what they say; no check claims them.
 * Case analysis: CA7 (D/W of two targets and the six ranked by it, "依本課的模型") and CA1 (eight gestures classified,
 * conflict with a system gesture first, then whether a visible alternative exists: this lesson's rule).
 */

/** A bookshop page on a phone: its own styles, then (for a panel) style.css, then its own script. */
const page = (title: string, style: string, body: string, script: string, panel: boolean) => `<!DOCTYPE html>
<html lang="zh-Hant">
<head>
  <title>${title}｜島嶼書店</title>
  <style>
${style}
  </style>${panel ? '\n  <link rel="stylesheet" href="style.css">' : ''}
</head>
<body>
${body}
  <script>
${script}
  </script>
</body>
</html>`;
const PHONE = { viewport: { width: 360, height: 640 }, widths: [360] };

// ---- the cart's quantity stepper on a phone (example, beginner panel) ------------------------------------------------
const STEPPER = page('購物車', `    body { margin: 0; padding: 16px; font-family: sans-serif; color: #1d2b42; background-color: #ffffff; }
    h1 { margin: 0 0 12px; font-size: 20px; }
    .line { display: flex; flex-wrap: wrap; align-items: center; justify-content: space-between; gap: 12px; padding: 12px 0; border-bottom: 1px solid #d5dbe3; }
    .book { margin: 0; }
    .unit { font-size: 14px; color: #4a5568; }
    .stepper { display: flex; align-items: center; gap: 4px; }
    .stepper button { width: var(--step-size); height: var(--step-size); padding: 0; border: 1px solid #6b7280; border-radius: 6px; background-color: #ffffff; color: #1d2b42; font-size: 16px; }
    .qty { min-width: 2em; text-align: center; }
    .subtotal { margin: 12px 0 0; font-weight: 700; }`, `  <h1>購物車</h1>
  <div class="line">
    <p class="book">島上的植物圖鑑<br><span class="unit">每本 NT$ 320</span></p>
    <div class="stepper" role="group" aria-label="《島上的植物圖鑑》的數量">
      <button class="minus" type="button" aria-label="減少一本">－</button>
      <span class="qty">1</span>
      <button class="plus" type="button" aria-label="增加一本">＋</button>
    </div>
  </div>
  <p class="subtotal">小計 NT$ 320</p>`, `    // 數量：「＋」「－」改變數量與小計；數量是 1 時「－」停用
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
    show();`, true);

const stepSize: WebControl = { id: 'step-size', label: '「－」「＋」的大小（--step-size）', target: { variable: '--step-size' }, input: 'scale', unit: 'px', values: [28, 36, 44, 48] };

const stepper = designExample({
  id: 'ixd10-stepper', title: '手機上的數量按鈕：在 24 與 44 之間',
  description: '島嶼書店的購物車在手機寬度（360px）的樣子，數量的「－」「＋」各是 28×28。這是有設計控制面板的範例：控制項只改按鈕的大小，產生的 CSS 會一起顯示（唯讀，可以收合），你只要操作控制項，不需要寫 CSS。先用滑鼠或手指按幾次「＋」，再把按鈕改成 44px 按按看，比較兩種大小。',
  files: { html: STEPPER },
  design: { mode: 'beginner', controls: [stepSize], initial: { 'step-size': 28 } },
  ...PHONE,
  observe: [
    { check: 'scale', category: 'A', selector: '.stepper button', properties: [':width', ':height'], min: 24, label: '「－」「＋」都至少 24×24：達到 WCAG 2.5.8（AA）的最低尺寸' },
    { check: 'box', selector: '.plus', measure: 'width', value: 30, op: 'max', label: '但「＋」不到 30px 寬，比本課的 44×44 小（本課規範）' },
    { do: 'click', selector: '.plus' },
    { check: 'text', selector: '.qty', text: '2', label: '按一下「＋」，數量變成 2：按得到的時候，它一直都能用' },
  ],
});

// ---- the review's stars (exercise 1, beginner panel) ----------------------------------------------------------------
const STARS = [1, 2, 3, 4, 5].map(n => `    <button class="star" id="star-${n}" type="button" aria-label="${n} 顆星" aria-pressed="false">☆</button>`).join('\n');
const RATING = page('寫評論', `    body { margin: 0; padding: 16px; font-family: sans-serif; color: #1d2b42; background-color: #ffffff; }
    h1 { margin: 0 0 4px; font-size: 20px; }
    .book { margin: 0 0 16px; font-size: 14px; color: #4a5568; }
    .ask { margin: 0 0 8px; font-size: 16px; }
    .stars { display: flex; column-gap: 0px; margin: 0 0 12px; }
    .star { width: var(--star-size); height: var(--star-size); padding: 0; border: 0; background-color: transparent; color: #9a4a00; font-family: inherit; font-size: calc(var(--star-size) * 0.75); line-height: 1; }
    .status { margin: 0; font-size: 14px; color: #4a5568; }`, `  <h1>寫評論</h1>
  <p class="book">《海風的筆記》林小島 著</p>
  <p class="ask" id="ask">你給這本書幾顆星？</p>
  <div class="stars" role="group" aria-labelledby="ask">
${STARS}
  </div>
  <p class="status" role="status">還沒有評分。</p>`, `    // 評分：按第 n 顆星，前 n 顆變成實心（★），其他是空心（☆）；被選的那一顆標成 aria-pressed="true"
    const stars = document.querySelectorAll('.star');
    const status = document.querySelector('.status');
    stars.forEach((star, i) => star.addEventListener('click', () => {
      stars.forEach((other, j) => {
        other.textContent = j <= i ? '★' : '☆';
        other.setAttribute('aria-pressed', String(j === i));
      });
      status.textContent = '你給了 ' + (i + 1) + ' 顆星。';
    }));`, true);

const STAR_MIN = '每顆星至少 24×24（WCAG 2.5.8 的 AA）';
const STAR_SIZE = '每顆星至少 44×44（本課規範）';
const STAR_GAP = '相鄰的星星至少相隔 8px（本課規範）';

const stars = designExercise({
  id: 'ixd10-x-stars', title: '寫評論：太小、太近的五顆星',
  statement: '島嶼書店手機版的「寫評論」：五顆評分的星星每顆只有 14×14，而且緊貼在一起。用兩個控制項調整：每顆星的大小（設計值 `--star-size`，頁面用它設定星星的寬、高與字級），以及星星之間的間距。檢查在手機寬度（360px）的頁面上進行：先按第四顆星，確認頁面的指令稿記下了評分，再量每顆星的大小與星星之間的間距。只要操作控制項，不需要寫 CSS；按下去會發生什麼，是頁面自己的指令稿決定的。',
  hints: [
    '先在預覽裡用滑鼠或手指按第四顆星：14px 的星星緊貼在一起，很容易按到隔壁那一顆。',
    'WCAG 2.5.8 的最低尺寸是 24×24；本課的觸控目標要 44×44。',
    '星星夠大之後，再看它們是不是還緊貼在一起：本課要求相鄰的目標至少相隔 8px。',
  ],
  explanation: '參考解答：每顆星 44×44，星星之間相隔 8px（48px 也可以）。這一題的星星本來就能按：檢查的第一步按第四顆星，狀態列說「你給了 4 顆星」。問題在按不按得準：五顆 14px 的星星緊貼在一起，整排只有 70px 寬，手指的接觸面可能同時壓到兩顆星。依 Fitts 定律，目標的寬度 W 越小，難度越高；放大到 44px，每顆星的 W 變成原來的三倍多。三項檢查的性質不同：至少 24×24 是 WCAG 2.5.8 的 AA（A），這一頁沒有適用的例外，所以 14px 的星星確實不夠；至少 44×44 與相隔 8px 是本課規範（B），和行動平台指引常見的大小相近，但不是 WCAG 對每個網站的要求。其他合理的做法：保留較小的星形圖示，讓每顆星的按鈕範圍比圖示大；或改成五個寫著 1 到 5 的按鈕。五個 44px 的目標加上四個 8px 的間距是 252px，在 360px 寬的手機上仍然放得下一排。',
  fixed: { html: RATING },
  design: {
    mode: 'beginner',
    controls: [
      { id: 'star-size', label: '每顆星的大小（--star-size）', target: { variable: '--star-size' }, input: 'scale', unit: 'px', values: [14, 24, 32, 44, 48] },
      { id: 'star-gap', label: '星星之間的間距', target: { selector: '.stars', property: 'column-gap' }, input: 'scale', unit: 'px', values: [0, 2, 4, 8] },
    ],
    initial: { 'star-size': 14, 'star-gap': 0 },
  },
  solution: { 'star-size': 44, 'star-gap': 8 },
  ...PHONE,
  steps: [
    { do: 'click', selector: '#star-4' },
    { check: 'text', selector: '.status', text: '你給了 4 顆星', match: 'includes', label: '按第四顆星，狀態列說「你給了 4 顆星」：星星本來就能按（頁面自己的指令稿）' },
    { check: 'scale', category: 'A', selector: '.star', properties: [':width', ':height'], min: 24, label: STAR_MIN },
    { check: 'scale', category: 'B', selector: '.star', properties: [':width', ':height'], min: 44, label: STAR_SIZE },
    { check: 'scale', category: 'B', selector: '.stars', properties: ['column-gap'], min: 8, label: STAR_GAP },
  ],
  mistakes: [
    { state: { 'star-size': 24, 'star-gap': 8 }, fails: STAR_SIZE,
      why: '每顆星 24×24，剛好達到 2.5.8 的最低尺寸，但比本課的 44×44 小：手指的接觸面比 24px 大，五顆並排的星星仍然容易按到隔壁。' },
    { state: { 'star-size': 44 }, fails: STAR_GAP,
      why: '星星夠大了，卻還緊貼在一起：手指落在兩顆星的交界時，可能按到隔壁那一顆。相鄰的目標之間要留一點空白。' },
    { state: { 'star-gap': 8 }, fails: STAR_MIN,
      why: '只加了間距，每顆星仍然只有 14×14，連 2.5.8 的 24×24 都不到：間距不能代替目標本身的大小。' },
  ],
});

// ---- the cart where a book can only be swiped away (example: plain; exercise 2: intermediate panel) -----------------
const BOOKS: [string, string, number][] = [['1', '海風的筆記', 320], ['2', '島上的植物圖鑑', 450], ['3', '燈塔看守人', 280]];
const cartLine = ([id, title, price]: [string, string, number], panel: boolean) => `    <li class="line" id="line-${id}" data-title="${title}">
      <div class="row">
        <p class="info">${title}<br><span class="price">NT$ ${price}</span></p>
        <div class="actions">
          <div class="stepper" role="group" aria-label="《${title}》的數量">
            <button class="minus" type="button" aria-label="減少一本">－</button>
            <span class="qty">1</span>
            <button class="plus" type="button" aria-label="增加一本">＋</button>
          </div>${panel ? `
          <button class="delete" id="del-${id}" type="button" aria-label="刪除《${title}》">刪除</button>` : ''}
        </div>
      </div>
    </li>`;
const CART_STYLE = `    body { margin: 0; padding: 16px; font-family: sans-serif; color: #1d2b42; background-color: #ffffff; }
    h1 { margin: 0 0 4px; font-size: 20px; }
    .lines { margin: 0; padding: 0; list-style: none; }
    .line { border-bottom: 1px solid #d5dbe3; touch-action: pan-y; user-select: none; }
    .row { display: flex; flex-wrap: wrap; align-items: center; justify-content: space-between; row-gap: 8px; column-gap: 12px; padding: 12px 0; background-color: #ffffff; }
    .info { margin: 0; }
    .price { font-size: 14px; color: #4a5568; }
    .actions { display: flex; align-items: center; column-gap: 4px; }
    .stepper { display: flex; align-items: center; column-gap: 4px; }
    .stepper button { width: 44px; height: 44px; padding: 0; border: 1px solid #6b7280; border-radius: 6px; background-color: #ffffff; color: #1d2b42; font-size: 18px; }
    .qty { min-width: 1.5em; text-align: center; }
    .status { margin: 12px 0 0; font-size: 14px; color: #4a5568; }`;
const CART_PANEL_STYLE = `
    .delete { display: var(--delete-display); align-items: center; justify-content: center; min-width: var(--delete-size); height: var(--delete-size); padding: 0 8px; border: 1px solid #b3261e; border-radius: 6px; background-color: #ffffff; color: #b3261e; font-family: inherit; font-size: 15px; }
    .hint { display: var(--hint-display); margin: 0; font-size: 14px; color: #4a5568; }`;
const CART_SCRIPT = `    // 購物車：在一本書上向左滑超過 80px，它就從購物車移除（從按鈕開始的不算）；「刪除」按鈕做同一件事
    const status = document.querySelector('.status');
    function remove(line) {
      line.remove();
      status.textContent = '已從購物車移除《' + line.dataset.title + '》。';
    }
    document.querySelectorAll('.line').forEach((line) => {
      const row = line.querySelector('.row');
      let startX = null;
      line.addEventListener('pointerdown', (event) => {
        if (event.target.closest('button')) return;
        startX = event.clientX;
        line.setPointerCapture(event.pointerId);
      });
      line.addEventListener('pointermove', (event) => {
        if (startX === null) return;
        row.style.transform = 'translateX(' + Math.min(0, event.clientX - startX) + 'px)';
      });
      line.addEventListener('pointerup', (event) => {
        if (startX === null) return;
        const moved = event.clientX - startX;
        startX = null;
        row.style.transform = '';
        if (moved <= -80) remove(line);
      });
      line.addEventListener('pointercancel', () => { startX = null; row.style.transform = ''; });
    });
    document.querySelectorAll('.delete').forEach((button) => {
      button.addEventListener('click', () => remove(button.closest('.line')));
    });
    // 數量：「＋」「－」改變這一列的數量，最少 1 本
    document.querySelectorAll('.stepper').forEach((stepper) => {
      const qty = stepper.querySelector('.qty');
      stepper.querySelector('.plus').addEventListener('click', () => { qty.textContent = String(Number(qty.textContent) + 1); });
      stepper.querySelector('.minus').addEventListener('click', () => { qty.textContent = String(Math.max(1, Number(qty.textContent) - 1)); });
    });`;
const cart = (panel: boolean) => page('購物車', CART_STYLE + (panel ? CART_PANEL_STYLE : ''), `  <h1>購物車</h1>${panel ? '\n  <p class="hint">提示：在一本書上向左滑，可以把它移出購物車。</p>' : ''}
  <ul class="lines">
${BOOKS.map(b => cartLine(b, panel)).join('\n')}
  </ul>
  <p class="status" role="status"></p>`, CART_SCRIPT, panel);

/** One finger pressed on a line at 110px from its left edge, moved to `to` (through `via`), and lifted there. */
const swipe = (line: string, to: number, via?: number): WebStep[] => [
  { do: 'pointer', selector: line, type: 'down', x: 110, y: 30, pointerType: 'touch' },
  ...via === undefined ? [] : [{ do: 'pointer' as const, selector: line, type: 'move' as const, x: via, y: 30, pointerType: 'touch' as const }],
  { do: 'pointer', selector: line, type: 'move', x: to, y: 30, pointerType: 'touch' },
  { do: 'pointer', selector: line, type: 'up', x: to, y: 30, pointerType: 'touch' },
];

const swipeOnly: WebExample = {
  id: 'ixd10-swipe', title: '只能向左滑的購物車',
  description: '島嶼書店手機版的購物車。要移除一本書，只能在它上面向左滑：在預覽裡用滑鼠按住一本書的名稱往左拖，或在手機上用手指滑。畫面上沒有「刪除」按鈕，也沒有任何提示。事實清單裡的 pointer 操作，是指令稿模擬的一根手指：按下、移動、放開。',
  files: { html: cart(false) },
  ...PHONE,
  observe: [
    { check: 'count', selector: '.delete', count: 0, label: '畫面上沒有任何「刪除」按鈕：要移除一本書，只能用滑的' },
    ...swipe('#line-2', 70),
    { check: 'count', selector: '.line', count: 3, label: '在第二本書上只往左滑 40px 就放開：什麼也沒發生，這個手勢有距離的門檻' },
    ...swipe('#line-1', 10, 60),
    { check: 'count', selector: '.line', count: 2, label: '在第一本書上往左滑 100px：它從購物車移除' },
    { check: 'text', selector: '.status', text: '已從購物車移除《海風的筆記》', match: 'includes', label: '狀態列說出移除了哪一本書' },
  ],
};

const DELETE_SIZE = '每一列都有畫出來的「刪除」按鈕，至少 44×44（本課規範）';
const DELETE_GAP = '「刪除」和旁邊的「＋」至少相隔 8px（本課規範）';

const alternative = designExercise({
  id: 'ixd10-x-delete', title: '購物車：替向左滑補上看得見的「刪除」',
  statement: '島嶼書店手機版的購物車：要把一本書移出購物車，只能在它上面向左滑，畫面上沒有任何按鈕或提示。用四個控制項替這個手勢補上替代操作：每一列要不要顯示「刪除」按鈕（`--delete-display`）、按鈕的大小（`--delete-size`）、「刪除」和旁邊「＋」之間的間距，以及要不要顯示「向左滑可以刪除」的提示（`--hint-display`）。這是中階的練習：產生的 CSS 每一條宣告上面都寫著它來自哪個控制項，讀讀看；頁面的 HTML 可以展開閱讀，但不需要修改。滑動與刪除是頁面自己的指令稿做的，控制項改不到。',
  hints: [
    '提示文字讓人知道有這個手勢，但做不到滑動的人仍然沒有辦法：替代操作要是一個點一下就能完成的按鈕。',
    '按鈕出現之後，再看它的大小：本課的觸控目標至少 44×44。',
    '「刪除」緊貼著「＋」時，想多買一本卻可能按到刪除：本課要求相鄰的目標至少相隔 8px。',
  ],
  explanation: '參考解答：顯示每一列的「刪除」按鈕，大小 44px，和「＋」相隔 8px；提示可以顯示，也可以不顯示。檢查的第一步在第一本書上模擬向左滑：書從購物車移除，表示手勢仍然能用，熟悉的人照樣可以把它當捷徑。替代操作的檢查分成幾件事：按鈕畫在畫面上而且至少 44×44（本課規範，B）；和常用的「＋」至少相隔 8px（本課規範，B），因為按錯「＋」只是多一本，按錯「刪除」卻要重新找書加回來；按下去真的會刪除：在第二本書上按「刪除」，狀態列說出移除了《島上的植物圖鑑》，不必滑動也能完成。按鈕畫面上只寫「刪除」，名稱是「刪除《島上的植物圖鑑》」，多說出是哪一本，逐一聽按鈕的人才有依據分辨；這一項 name 檢查是本站簡化的規則，不是螢幕閱讀器實際念出的內容。按下去的結果與名稱這兩項本來就沒有分類：它們確認的是這一頁的行為，不是在判定整個產品符合 WCAG 2.5.1。其他合理的做法：在每一列放一個「⋯」選單，裡面有「刪除」；或提供「編輯」模式，每一列出現刪除的選項。刪除之後再給一個「復原」，可以保護誤滑與誤按的人。',
  fixed: { html: cart(true) },
  design: {
    mode: 'intermediate',
    controls: [
      { id: 'delete-display', label: '「刪除」按鈕（--delete-display）', target: { variable: '--delete-display' }, input: 'keyword', values: ['none', 'inline-flex'], names: ['不顯示，只能用滑的', '顯示在每一列'] },
      { id: 'delete-size', label: '「刪除」按鈕的大小（--delete-size）', target: { variable: '--delete-size' }, input: 'scale', unit: 'px', values: [32, 36, 40, 44, 48] },
      { id: 'actions-gap', label: '「＋」和「刪除」之間的間距', target: { selector: '.actions', property: 'column-gap' }, input: 'scale', unit: 'px', values: [0, 4, 8, 12] },
      { id: 'hint-display', label: '「向左滑」的提示（--hint-display）', target: { variable: '--hint-display' }, input: 'keyword', values: ['none', 'block'], names: ['不顯示', '顯示在標題下方'] },
    ],
    initial: { 'delete-display': 'none', 'delete-size': 32, 'actions-gap': 4, 'hint-display': 'none' },
  },
  solution: { 'delete-display': 'inline-flex', 'delete-size': 44, 'actions-gap': 8 },
  ...PHONE,
  steps: [
    ...swipe('#line-1', 10, 60),
    { check: 'count', selector: '.line', count: 2, label: '用手指在第一本書上往左滑 100px：它從購物車移除，手勢仍然能用（頁面自己的指令稿）' },
    { check: 'scale', category: 'B', selector: '.delete', properties: [':width', ':height'], min: 44, label: DELETE_SIZE },
    { check: 'scale', category: 'B', selector: '.actions', properties: ['column-gap'], min: 8, label: DELETE_GAP },
    { check: 'name', selector: '#del-2', text: '刪除《島上的植物圖鑑》', label: '第二本書的「刪除」，名稱說出刪除哪一本（本站簡化的規則，不是螢幕閱讀器的輸出）' },
    { do: 'click', selector: '#del-2' },
    { check: 'text', selector: '.status', text: '已從購物車移除《島上的植物圖鑑》', match: 'includes', label: '按第二本書的「刪除」，狀態列說它已移除：不必滑動也能完成' },
  ],
  mistakes: [
    { state: { 'hint-display': 'block' }, fails: DELETE_SIZE,
      why: '只打開了「向左滑可以刪除」的提示：知道這個手勢的人變多了，但只能點、不能滑的人（例如用觸控筆點選、用滑鼠，或手部不方便的人）仍然沒有辦法刪除。提示幫助發現手勢，不能代替替代操作。' },
    { state: { 'delete-display': 'inline-flex', 'actions-gap': 8 }, fails: DELETE_SIZE,
      why: '「刪除」按鈕出現了，但只有 32px 高：比本課的 44×44 小，按不準的機會比較大。' },
    { state: { 'delete-display': 'inline-flex', 'delete-size': 44 }, fails: DELETE_GAP,
      why: '按鈕夠大了，卻和「＋」只隔 4px：想多買一本，手指稍微偏一點就按到刪除。後果嚴重的目標，更要和常用的目標分開。' },
  ],
});

// ---- case analysis ----------------------------------------------------------------------------------------------------
const targets: CaseScenario = {
  id: 'ixd10-targets', title: '手機結帳頁：拇指要去的六個目標',
  description: '設計小組量了島嶼書店手機版結帳頁上的六個目標。讀者的拇指剛按完數量的「＋」，從那裡出發：D 是到每個目標中心的距離，W 是目標沿移動方向的寬度（往上或往下移動時，就是目標的高度），單位都是 CSS px。數字是示意的。',
  tables: [{
    id: 'checkout', title: '六個目標的距離與寬度', head: ['目標', '在畫面上的樣子', '距離 D（px）', '寬度 W（px）'], numeric: ['距離 D（px）', '寬度 W（px）'],
    rows: [
      ['返回', '左上角的「‹」圖示', '552', '24'],
      ['套用', '優惠碼旁邊的文字連結「套用」', '300', '20'],
      ['條款', '「同意購買條款」的核取方塊', '200', '16'],
      ['付款', '畫面底部橫跨整排的「確認付款」按鈕', '432', '48'],
      ['運送', '整列都能按的「運送方式」', '252', '56'],
      ['減少', '數量的「－」', '70', '28'],
    ],
    derive: [{ name: 'D/W', op: 'div', a: { column: '距離 D（px）' }, b: { column: '寬度 W（px）' }, decimals: 1 }],
  }],
};
const dwOf = (target: string): CaseQuery => ({ query: 'cell', table: 'checkout', column: 'D/W', where: [{ column: '目標', op: '==', value: target }] });

const difficulty: CaseExercise = {
  id: 'ixd10-x-difficulty', kind: 'table', scenario: 'ixd10-targets', title: 'D/W：六個目標由難到易',
  statement: '依本課的模型（Fitts 定律的 D/W：距離 ÷ 寬度，取一位小數；D/W 越大，預測越難點到），算出「條款」與「付款」的 D/W，再排出六個目標由難到易的順序。',
  blanks: [
    { id: 'terms', label: '「條款」的 D/W（一位小數）', query: dwOf('條款') },
    { id: 'pay', label: '「付款」的 D/W（一位小數）', query: dwOf('付款') },
    { id: 'rank', label: '六個目標由難到易（寫目標欄的名稱，以頓號或逗號分開）', query: { query: 'rank', table: 'checkout', by: { column: 'D/W' }, order: 'desc', label: '目標' } },
  ],
  hints: [
    'D/W 是距離除以寬度：「條款」是 200 ÷ 16。',
    '排序只看 D/W，不是只看距離、也不是只看寬度：很遠但很大的目標，可能比很近但很小的目標容易。',
    '先把六個目標的 D/W 都算出來，再由大到小排。',
  ],
  explanation: '依本課的模型：返回 552 ÷ 24 ＝ 23.0、套用 300 ÷ 20 ＝ 15.0、條款 200 ÷ 16 ＝ 12.5、付款 432 ÷ 48 ＝ 9.0、運送 252 ÷ 56 ＝ 4.5、減少 70 ÷ 28 ＝ 2.5，由難到易是 返回、套用、條款、付款、運送、減少。換成難度指數 ID ＝ log2(D/W ＋ 1)，依序約是 4.58、4.00、3.75、3.32、2.46、1.81 位元，順序相同。「付款」離得很遠，卻因為橫跨整排、高 48px 而排在中間；「條款」近得多，卻因為只有 16px 而比「付款」難。這是模型的預測，不是量到的時間：常數要實測，拇指的可及範圍、目標在不在螢幕邊緣、讀者是不是單手拿手機，也都會影響。其他合理的改善：讓「同意購買條款」整行文字都能按（核取方塊的標籤也是目標的一部分），把「套用」做成按鈕；「返回」離得最遠又最小，但結帳時不常用，可以接受它比較難，只要它仍然至少 24×24。',
  mistakes: [
    { answer: { terms: '0.1', pay: '0.1', rank: '減少、運送、付款、條款、套用、返回' }, rule: 'value.wrong',
      why: '把寬度除以距離（16 ÷ 200 ＝ 0.08）：比值上下顛倒，順序也跟著整個反過來。Fitts 定律的難度隨距離變遠、目標變小而增加，所以是 D ÷ W。' },
    { answer: { terms: '12.5', pay: '9.0', rank: '返回、付款、套用、運送、條款、減少' }, rule: 'value.wrong',
      why: '只依距離排：「付款」最遠之一，就排在第二難。但它高 48px，D/W 只有 9.0，比 16px 的「條款」（12.5）容易。' },
    { answer: { terms: '12.5', pay: '9.0', rank: '條款、套用、返回、減少、付款、運送' }, rule: 'value.wrong',
      why: '只依寬度排，最小的最難：忘了距離。「減少」雖然只有 28px，卻就在拇指旁邊（70px），D/W 只有 2.5，是六個裡最容易的。' },
  ],
};

const gestures: CaseScenario = {
  id: 'ixd10-gesture-log', title: '島嶼書店 App 的八個手勢',
  description: '設計小組在島嶼書店的手機 App 裡記下八個手勢：做什麼、從哪裡開始，以及畫面上有沒有其他方法完成同一件事。App 與紀錄都是示意的。',
  cards: [
    { id: 'g-cart', text: '購物車：在一本書上向左滑，移出購物車；每一列的右邊也一直有一個「刪除」按鈕。' },
    { id: 'g-zoom', text: '書封大圖：兩指張開放大看細節；圖片下方也有「放大」「縮小」兩個按鈕。' },
    { id: 'g-carousel', text: '首頁的本週推薦：左右滑看下一本；輪播兩側也有「‹」「›」按鈕。' },
    { id: 'g-wish', text: '書單：長按一本書，加入收藏；畫面上沒有其他加入收藏的方法。' },
    { id: 'g-rating', text: '寫評論：自己做的評分滑桿，只能按住圓鈕拖到 1 到 5 星；點滑軌沒有反應，也沒有可以直接點的星星。' },
    { id: 'g-refresh', text: '訂單追蹤：在清單頂端往下拉，重新整理物流狀態；頁面上沒有「重新整理」按鈕，也不會自己更新。' },
    { id: 'g-back', text: '試讀頁：從螢幕左邊緣往右滑，翻回上一頁。很多手機用同一個邊緣手勢做系統的「返回」。' },
    { id: 'g-bottom', text: '任何一頁：從螢幕底部邊緣往上滑，打開購物車。很多手機用同一個手勢回到主畫面。' },
  ],
};
const GESTURE_ANSWER: Record<string, string> = {
  'g-cart': 'alt', 'g-zoom': 'alt', 'g-carousel': 'alt',
  'g-wish': 'only', 'g-rating': 'only', 'g-refresh': 'only',
  'g-back': 'conflict', 'g-bottom': 'conflict',
};

const gestureKinds: CaseExercise = {
  id: 'ixd10-x-gestures', kind: 'classify', scenario: 'ixd10-gesture-log', title: '八個手勢：衝突、只能用手勢、有替代',
  statement: '依本課的分法替八個手勢分類。先看它會不會和系統手勢用同一個動作：會的話，歸到「和系統手勢衝突」。不會的，再看畫面上有沒有一個看得見、點一下就能完成同一件事的替代操作：有就是「有看得見的替代」，沒有就是「只能用手勢」。',
  items: Object.keys(GESTURE_ANSWER),
  categories: [
    { id: 'conflict', label: '和系統手勢衝突' },
    { id: 'only', label: '只能用手勢' },
    { id: 'alt', label: '有看得見的替代' },
  ],
  answer: GESTURE_ANSWER,
  hints: [
    '從螢幕邊緣開始的滑動，先想想手機本身用這些邊緣做什麼。',
    '替代操作要看得見、點一下就能完成：只能拖曳的滑桿不算，因為它本身也是一種手勢。',
    '長按不是滑動，但畫面上一樣看不出它存在。',
  ],
  explanation: '依本課的分法：從左邊緣往右滑與從底部邊緣往上滑，和很多手機的系統手勢（返回、回到主畫面）用同一個動作，歸到衝突；修正的方向是把手勢移離邊緣，或改成按鈕。長按加入收藏、只能拖曳的評分滑桿、下拉重新整理，畫面上都沒有點一下就能完成的替代，是只能用手勢；可以補上「♡ 收藏」按鈕、能直接點的五顆星、「重新整理」按鈕，手勢留著當捷徑。向左滑刪除、兩指縮放、左右滑輪播都有一直看得見的按鈕，是有看得見的替代。和 WCAG 的關係：兩指縮放、往某個方向滑、下拉屬於 2.5.1 說的多點或路徑手勢；按住拖曳的滑桿屬於 2.5.7 的拖曳動作；長按兩者都不是，但一樣看不見，所以本課的規則同樣要求替代。這個分法是本課的規則，不是 WCAG 的分類；系統手勢也因裝置與設定而不同，實際有沒有衝突要在真的手機上試。',
  mistakes: [
    { answer: { ...GESTURE_ANSWER, 'g-back': 'only' }, rule: 'classify.category',
      why: '只看到它沒有按鈕，就歸到「只能用手勢」；但它從螢幕左邊緣開始，和系統的「返回」用同一個動作。本課的分法先看衝突：讀者想翻頁，可能就離開了試讀頁。' },
    { answer: { ...GESTURE_ANSWER, 'g-rating': 'alt' }, rule: 'classify.category',
      why: '把滑桿當成看得見的替代；但它只能按住拖曳，本身就是一種手勢，不能拖曳的人仍然沒有辦法評分。' },
    { answer: { ...GESTURE_ANSWER, 'g-cart': 'only' }, rule: 'classify.category',
      why: '看到「向左滑」就歸到只能用手勢；但每一列一直有「刪除」按鈕，點一下就能完成同一件事。' },
  ],
};

// ---- the lesson -------------------------------------------------------------------------------------------------------
export const IXD10: LessonContent = {
  lessonId: 'IXD10',
  motivation: '島嶼書店的手機版上，評論的五顆星每顆只有 14px，緊貼在一起；購物車裡的書只能「向左滑」才移得掉，畫面上沒有任何按鈕。前一個讓人容易按錯，後一個讓不知道、或沒辦法滑動的人完成不了。這一課用 Fitts 定律想「目標離多遠、有多大」，用觸控目標的尺寸與間距找出太小、太近的目標，再替只能用手勢完成的操作補上看得見的替代方式。',
  sections: [
    {
      id: 'ixd10-fitts', title: '距離與大小：Fitts 定律',
      blocks: [
        { type: 'p', text: '這座島問的是人和介面之間的一來一往：怎麼知道能操作、操作之後發生什麼、怎麼完成一件事、出錯了怎麼辦。「可供性、訊號與回饋」那一課處理了第一個問題：看不看得出來這裡能按。這一課處理緊接著的一步：看得出來之後，手指或游標到不到得了、按不按得準；以及另一種常見的落差，只能用手勢完成、畫面上看不見的操作。' },
        { type: 'p', text: 'Fitts 定律（Fitts\'s law）是心理學家費茲（Paul Fitts）提出的一個預測模型：移到一個目標需要的時間，取決於目標有多遠、有多大。本課用常見的一種寫法：' },
        { type: 'list', items: [
          'D（distance，距離）：從起點到目標中心的距離。',
          'W（width，寬度）：目標沿移動方向的寬度。往下移到一個橫跨畫面的按鈕時，W 是它的高度。',
          'ID（index of difficulty，難度指數）＝ log2(D ÷ W ＋ 1)，單位是位元（bit）。D 越大、W 越小，ID 越大，預測越難點到。',
          'MT（movement time，移動時間）＝ a ＋ b × ID。a、b 是常數，要依裝置、輸入方式與使用的人實際量測才知道。',
        ] },
        { type: 'p', text: '算一次：結帳頁左上角的「返回」圖示離拇指 552px、寬 24px，D/W ＝ 552 ÷ 24 ＝ 23，ID ＝ log2(23 ＋ 1) ＝ log2(24)，大約 4.58 位元。底部的「確認付款」按鈕離 432px、高 48px，D/W ＝ 9，ID ＝ log2(10)，大約 3.32 位元。「確認付款」也很遠，但它夠大，所以預測比「返回」容易。' },
        { type: 'p', text: '幾個常用的推論：常用的目標放近一點、做大一點；讓整列都能按，比只讓一個小圖示能按容易；在桌機上，貼著螢幕邊緣的目標在移動方向上像是無限寬，因為游標會停在邊緣。這些推論只比較 D 與 W，不管顏色或文字：一個按鈕換了更鮮豔的顏色，Fitts 定律的預測不會改變。顏色影響的是看不看得到，那是訊號的問題。' },
        { type: 'callout', tone: 'note', title: 'Fitts 定律是模型，不是精確的時間', text: '本課把 Fitts 定律當成設計指引（C）：它說明距離與大小的取捨，但 a、b 兩個常數要實際量測，公式也有幾種寫法（例如 log2(2D ÷ W)）。所以這一課不算時間，只比較 ID 或 D/W。ID 隨 D/W 變大而變大，用 D/W 排出的難度順序和用 ID 排的相同；個案練習就用 D/W 排序。觸控時，手指的接觸面比游標大得多，太小的目標連一次按準都難，模型的預測也比較不準，所以觸控另外有最小尺寸的規則。' },
        { type: 'p', text: '下面是設計小組量的手機結帳頁。個案分析練習的第一題用這份資料算出 D/W，再依本課的模型排出六個目標由難到易的順序。' },
        { type: 'example', id: 'ixd10-targets' },
      ],
    },
    {
      id: 'ixd10-size', title: '觸控目標要多大',
      blocks: [
        { type: 'p', text: '觸控目標（touch target）是手指按下去會被當成按到的範圍，不一定等於畫出來的圖示：一個 16px 的圖示可以放在 44px 的按鈕裡。手指的接觸面比游標的尖端大得多，手機上也沒有滑過（hover）與游標可以先確認位置，所以目標太小，就比較容易按到旁邊或按空。' },
        { type: 'p', text: '談目標尺寸（target size）時，常被引用的數字有三種，來源與性質都不同：' },
        { type: 'table', head: ['數字', '出處', '本課怎麼用'], rows: [
          ['24×24 CSS px', 'WCAG 2.5.8 目標尺寸（最低），AA', 'A 標準：只在頁面上沒有適用的例外時，才把 24×24 的檢查標成 A'],
          ['44×44 CSS px', 'WCAG 2.5.5 目標尺寸（加強），AAA', '不當成 WCAG 對每個網站的要求'],
          ['44 或 48 左右', '行動平台的設計指引（各平台的單位不同）', 'B 本課規範：本課的觸控目標至少 44×44'],
        ] },
        { type: 'p', text: 'WCAG 2.5.8 要求指標輸入（滑鼠、手指、觸控筆）的目標至少 24×24 CSS px，但有幾種例外：間距（小於 24 的目標，以每個目標為中心畫一個直徑 24px 的圓，圓不會碰到別的目標，也不會碰到別的小目標的圓）、等效（同一頁有另一個達到要求的控制項能做同一件事）、行內（目標在句子裡，例如文中的連結）、由瀏覽器決定大小而作者沒有改過的控制項，以及特定的呈現方式是必要的情況。所以小於 24px 的目標不一定違反 2.5.8，要看它是不是落在某一個例外裡。' },
        { type: 'p', text: '本課採用 44×44 當觸控目標的規則：它和行動平台指引常見的大小相近，也剛好是 2.5.5（AAA）的數字。這是本課的設計限制（B），不是 WCAG 對每個網站的要求。' },
        { type: 'callout', tone: 'warning', title: '不要把 44 說成「WCAG 的要求」', text: '24 是 2.5.8（AA）的最低尺寸，而且有例外；44 是 2.5.5（AAA）與平台指引常見的大小。設計練習把 24 的檢查標成 A，是因為那一頁刻意沒有任何例外適用；把 44 的檢查標成 B，是因為它是本課的規則。在別的頁面上，一個 20px 的目標可能因為間距夠大而不違反 2.5.8；反過來，達到 24 也不代表好按。' },
        { type: 'p', text: '下面是購物車在手機寬度（360px）的樣子。數量的「－」「＋」各是 28×28：達到 2.5.8 的 24，離本課的 44 還差一截。用控制項把按鈕放大，在預覽裡按按看。' },
        { type: 'example', id: 'ixd10-stepper' },
        { type: 'p', text: '版面在不同寬度怎麼排屬於響應式設計島（RWD），觸控事件與擴大點擊範圍的寫法屬於行動應用島（MOB）；這一課只決定目標要多大、隔多遠，以及什麼時候需要另一種操作方式。' },
      ],
    },
    {
      id: 'ixd10-spacing', title: '太近的目標：間距',
      blocks: [
        { type: 'p', text: '目標夠大還不夠。相鄰的目標靠得太近，手指落在兩個目標的交界時，就可能按到隔壁那一個。間距（spacing）讓每個目標周圍有一塊不屬於任何目標的空白。UI 設計島的間距尺度談的是視覺節奏；這裡的間距談的是手指會不會按到隔壁。本課的規則：相鄰的觸控目標之間至少 8px（B）。' },
        { type: 'p', text: '按錯的代價也不一樣。評分按成隔壁那一顆星，再按一次就好；想多買一本，卻按到緊鄰的「刪除」，就得重新找書加回來。所以常用的目標與後果嚴重的目標更要分開，後果嚴重的操作最好也可以復原。' },
        { type: 'p', text: '設計練習的第一題是島嶼書店的「寫評論」：五顆評分的星星每顆只有 14px，緊貼在一起。用兩個控制項設定星星的大小與間距。檢查會先按第四顆星，確認頁面的指令稿真的記下評分，再量每顆星的大小與星星之間的間距。' },
        { type: 'p', text: '這一題把「至少 24×24」標成 A（WCAG 2.5.8），因為這一頁沒有任何例外適用：五顆星彼此相鄰，面板裡唯一小於 24 的選擇是 14px，最大的間距只有 8px，以每顆星為中心畫的 24px 圓一定會互相重疊，間距的例外不成立；同一頁沒有其他能評分的控制項；星星不在句子裡；它們的大小是頁面自己設定的，不是瀏覽器決定的。「至少 44×44」與「至少相隔 8px」是本課規範（B）。' },
        { type: 'p', text: '和前面幾課一樣，練習裡每一項設計檢查前面都有分類標籤：A 標準只寫出實際量到的 WCAG 成功準則，B 是本課規範，C 是設計指引。沒有分類標籤的檢查，例如按下之後狀態列的文字，確認的是頁面行為的事實。' },
      ],
    },
    {
      id: 'ixd10-gestures', title: '手勢：看不見的操作',
      blocks: [
        { type: 'p', text: '手勢（gesture）是點一下以外的操作方式：長按、滑動（swipe）、拖曳（drag）、兩指縮放（pinch）。手勢讓熟悉的人少按幾下，但它通常沒有畫在畫面上，這正是「可供性、訊號與回饋」那一課說的隱藏的可供性。手勢的可發現性（discoverability），是人能不能從畫面上看出這個操作存在。' },
        { type: 'p', text: '可發現性只是一半。有些人知道有這個手勢，卻做不到：用觸控筆或頭控裝置一次只點一下的人、手部顫抖的人、用滑鼠或切換裝置操作的人，以及一手拿著東西的人。WCAG 有兩條相關的成功準則：2.5.1 指標手勢（A）要求用多點或路徑手勢（例如兩指縮放、往某個方向滑）完成的功能，也能用單一指標、不需要路徑的方式完成，除非那個手勢是必要的；2.5.7 拖曳動作（AA）要求用拖曳完成的功能，也能用單一指標、不需要拖曳的方式完成，除非拖曳是必要的。' },
        { type: 'p', text: '所以本課的規則是：每一個手勢都要有一個看得見、點一下就能完成同一件事的替代操作（alternative），例如向左滑刪除旁邊的「刪除」按鈕、兩指縮放旁邊的「放大」「縮小」。手勢可以保留，當成熟悉的人的捷徑。' },
        { type: 'p', text: '下面是島嶼書店手機版的購物車：要移除一本書，只能在它上面向左滑。' },
        { type: 'example', id: 'ixd10-swipe' },
        { type: 'p', text: '這個手勢本身做得不差：只滑一點點不會誤刪，滑超過 80px 才算數，刪除之後狀態列說出移除了哪一本。缺的是替代操作：不知道能滑的人、或做不到滑動的人，在這一頁上沒有任何方法把書拿掉。' },
        { type: 'p', text: '設計練習的第二題是同一個購物車，加上中階的設計控制面板：產生的 CSS 每一條宣告上面寫著它來自哪個控制項，頁面的 HTML 可以展開閱讀，但不需要修改。四個控制項決定要不要顯示每一列的「刪除」按鈕、按鈕的大小、「刪除」和「＋」之間的間距，以及要不要顯示「向左滑可以刪除」的提示。檢查先模擬一次向左滑，確認手勢仍然能用；再量「刪除」按鈕的大小與間距，最後按一下第二本書的「刪除」，確認不必滑動也能完成。' },
        { type: 'p', text: '提示文字和替代操作是兩件事：提示讓更多人知道有這個手勢，但做不到手勢的人仍然沒有辦法；替代操作讓做不到手勢的人也能完成。刪除之後提供「復原」又是另一層保護：誤滑或誤按時可以救回來。' },
      ],
    },
    {
      id: 'ixd10-conflicts', title: '和系統搶同一個手勢',
      blocks: [
        { type: 'p', text: '手機的作業系統自己也用手勢，而且常放在螢幕的邊緣：從左邊緣往右滑回到上一頁、從底部邊緣往上滑回到主畫面、從上緣往下拉打開通知。這些叫系統手勢（system gesture）。網頁或 App 把自己的功能放在同一個邊緣手勢上，就和系統搶同一個動作：讀者想翻頁，卻可能離開了這一頁；想離開，卻只翻了一頁。各種手機的邊緣手勢不完全相同，所以穩妥的做法是不把自己的手勢放在螢幕邊緣，再提供看得見的按鈕。' },
        { type: 'p', text: '下面是設計小組在島嶼書店的 App 裡記下的八個手勢。個案分析練習的第二題，依本課的分法把它們分成三類：' },
        { type: 'table', head: ['本課的分類', '怎麼判斷', '修正的方向'], rows: [
          ['和系統手勢衝突', '從螢幕邊緣開始，和常見的系統手勢用同一個動作', '把手勢移離邊緣，或改成按鈕；再提供看得見的替代'],
          ['只能用手勢', '不和系統衝突，但畫面上沒有點一下就能完成的替代', '補上看得見的按鈕或選項，手勢留作捷徑'],
          ['有看得見的替代', '畫面上一直有一個點一下就能完成同一件事的控制項', '保留；再確認替代操作本身夠大、不太近'],
        ] },
        { type: 'example', id: 'ixd10-gesture-log' },
        { type: 'p', text: '分類的順序是本課的規則：先看衝突，因為和系統衝突的手勢就算有替代，讀者仍然可能誤觸系統的動作。這個分法是為了讓討論有共同的依據，不是 WCAG 的分類；實際上有沒有衝突，要在真的手機上試。' },
      ],
    },
    {
      id: 'ixd10-limits', title: '檢查能確認的，和要測試的',
      blocks: [
        { type: 'p', text: '這一課的頁面檢查確認的是幾件確定的事：目標的大小、相鄰目標的間距、替代操作存在而且按下去真的會做事、手勢本身仍然能用。它們是好的觸控互動的必要條件，不是證明：通過檢查不代表頁面符合 WCAG，也不能保證讀者不會按錯、會發現手勢。' },
        { type: 'callout', tone: 'warning', title: '模擬的手指不是真的手指', text: '檢查裡的 pointer 操作是指令稿送出的指標事件：它模擬按下、移動、放開，但沒有真的手指的接觸面、手抖或螢幕保護貼，也沒有系統手勢、捲動與瀏覽器自己的觸控行為。所以「滑得動」「按得到」只在模擬裡成立；按錯的機率、手勢會不會被發現、會不會和系統手勢衝突，都要在真的手機上試，並觀察真的使用者。' },
        { type: 'p', text: '自己可以先在手機上走一遍：' },
        { type: 'list', items: [
          '一隻手拿手機，只用拇指操作一遍：常用的目標都按得到嗎？',
          '把每個小目標各按十次，記下按錯或按空的次數：哪幾個特別容易按到隔壁？',
          '假裝不知道任何手勢，只靠畫面上看得到的東西：每一件事都能完成嗎？',
          '從螢幕的四個邊緣往內滑：有沒有哪一頁的手勢和系統搶同一個動作？',
        ] },
        { type: 'callout', tone: 'tip', title: '先排難度，再決定改哪裡', text: '用 D/W 找出一頁上最難點到的目標，再問：它常用嗎？常用又難點的，優先放近、放大；不常用、後果又嚴重的（例如刪除），可以刻意離常用的目標遠一點，但仍然要夠大。' },
      ],
    },
  ],
  examples: [],
  exercises: [],
  quiz: [
    {
      id: 'ixd10-q1', prompt: '手機結帳頁的「確認付款」按鈕原本離拇指 400px、高 40px。依 Fitts 定律，下面哪一個改變讓預測的難度降得最多？',
      options: [
        '把按鈕換成更鮮豔的橘色',
        '距離不變，高度從 40px 改成 44px',
        '移到離拇指 200px 的地方，高度改成 50px',
        '移到離拇指 300px 的地方，高度不變',
      ],
      answer: 2,
      explanation: '原本 D/W ＝ 400 ÷ 40 ＝ 10，ID ＝ log2(11) 約 3.46 位元。改成 200px、50px：D/W ＝ 4，ID ＝ log2(5) 約 2.32，降得最多。只加高到 44px：D/W 約 9.1，ID 約 3.33；移到 300px：D/W ＝ 7.5，ID 約 3.09。顏色不在模型裡：它影響看不看得到，不影響 D 與 W。',
    },
    {
      id: 'ixd10-q2', prompt: '優惠碼旁的「套用」離拇指 210px，沿移動方向的寬度是 30px。依本課用的寫法 ID ＝ log2(D/W ＋ 1)，它的難度指數是多少？',
      options: ['3 位元', '7 位元', '2.8 位元', '8 位元'],
      answer: 0,
      explanation: 'D/W ＝ 210 ÷ 30 ＝ 7，加 1 是 8，log2(8) ＝ 3 位元。7 是只算了 D/W，忘了取對數；8 是加了 1 卻忘了取對數；2.8 是 log2(7)，忘了先加 1。ID 是模型裡的難度，不是秒數：換成時間還要實際量出常數 a、b。',
    },
    {
      id: 'ixd10-q3', prompt: '設計甲把「確認付款」放在 300px 外、高 60px；設計乙放在 150px 外、高 30px。依 Fitts 定律（ID ＝ log2(D/W ＋ 1)），哪一個說法正確？',
      options: [
        '乙比較近，所以一定比較容易',
        '甲比較大，所以一定比較容易',
        '無法比較，因為距離和大小是不同的量',
        '兩者的 D/W 都是 5，模型預測的難度相同：它看的是距離與寬度的比例',
      ],
      answer: 3,
      explanation: '300 ÷ 60 ＝ 5，150 ÷ 30 ＝ 5，兩者的 ID 都是 log2(6)，約 2.58 位元。模型看的是比例，所以只看距離或只看大小都不夠。這仍是模型的預測：在觸控上，30px 的目標還受手指接觸面的限制，而且比本課的 44px 規則小；實際差別要測試。',
    },
    {
      id: 'ixd10-q4', prompt: '關於 WCAG 2.5.8（目標尺寸的最低要求，AA），下面哪一個說法正確？',
      options: [
        '每個目標都必須至少 44×44 CSS px，沒有例外',
        '目標至少 24×24 CSS px，但有例外，例如間距夠大的小目標、句子裡的連結，或同一頁有另一個達到要求的控制項能做同一件事',
        '它只適用於手機，桌機上的目標不需要',
        '只要按鈕上的圖示看起來夠大，就算達到',
      ],
      answer: 1,
      explanation: '2.5.8 的數字是 24×24 CSS px，並有間距、等效、行內、由瀏覽器決定的控制項與必要這幾種例外。44×44 是 2.5.5（AAA）。它適用於各種指標輸入，滑鼠、手指、觸控筆都算，不只是手機。量的是能按的範圍，不是圖示畫得多大。',
    },
    {
      id: 'ixd10-q5', prompt: '設計練習把「每顆星至少 24×24」標成 A，把「每顆星至少 44×44」標成 B（本課規範）。為什麼 44 不標成 A？',
      options: [
        '44×44 是 WCAG 2.5.5 的 AAA 與行動平台指引常見的大小；本課把它當成自己的規則，不能說成 WCAG 對每個網站的要求',
        '因為 44 比 24 大，所以比較不重要',
        '因為 44×44 已經過時，現在只看 24',
        '因為檢查量不到 44px 的按鈕',
      ],
      answer: 0,
      explanation: 'A 只用在客觀、可量測而且頁面上沒有例外的標準：這一頁的星星彼此相鄰，2.5.8 的例外不適用，所以 24×24 是 A。44×44 來自 2.5.5（AAA）與平台指引，本課採用它，所以是 B。它不是不重要，也沒有過時；檢查量得到任何大小。',
    },
    {
      id: 'ixd10-q6', prompt: '購物車的「向左滑刪除」旁邊加上一行「向左滑可以刪除」的提示，畫面上仍然沒有「刪除」按鈕。依本課的說法，這樣改之後如何？',
      options: [
        '已經足夠：提示讓每個人都能完成刪除',
        '應該拿掉滑動的功能，只留下提示',
        '提示讓手勢比較容易被發現，但做不到滑動的人仍然無法刪除；還需要一個看得見、點一下就能完成的替代操作',
        '只要把提示的字放大就夠了',
      ],
      answer: 2,
      explanation: '提示解決的是可發現性：讓人知道有這個手勢。但用觸控筆或滑鼠一次只點一下的人、手部不方便的人，知道了也做不到。WCAG 2.5.1 要求路徑手勢有單一指標、不需要路徑的替代方式，本課的規則也要求一個看得見的按鈕。滑動不必拿掉，可以留給熟悉的人當捷徑。',
    },
    {
      id: 'ixd10-q7', prompt: '試讀頁讓讀者「從螢幕左邊緣往右滑」翻回上一頁。下面哪一個是這個設計最需要注意的問題？',
      options: [
        '往右滑的方向和翻回上一頁的方向不一致',
        '這個手勢需要兩根手指',
        '這個手勢太容易被發現',
        '很多手機用同一個邊緣手勢做系統的「返回」：讀者想翻頁卻可能離開試讀頁；最好避開螢幕邊緣，並提供看得見的「上一頁」按鈕',
      ],
      answer: 3,
      explanation: '從邊緣開始的滑動常是系統手勢，App 用同一個動作就會和系統搶：讀者不一定能預期這一下是翻頁還是離開。往右滑翻回上一頁的方向本身符合翻書的習慣；它也只要一根手指。問題不在太容易被發現，而在和系統衝突、又沒有看得見的替代。',
    },
    {
      id: 'ixd10-q8', prompt: '設計練習的檢查全部通過了：星星至少 44×44、相隔 8px，「刪除」按鈕看得見而且能用。下面哪一個說法最恰當？',
      options: [
        '這一頁已經符合 WCAG',
        '通過代表檢查量到的尺寸、間距與替代操作確實存在；讀者用真的手指會不會按錯、會不會發現手勢，還要在真的手機上測試',
        '以後不需要再考慮觸控目標',
        'Fitts 定律保證每個人都能在一秒內點到',
      ],
      answer: 1,
      explanation: '頁面檢查確認的是這一頁的幾件事實，是必要條件，不是證明：通過不代表頁面符合 WCAG，也不能保證讀者不會按錯。檢查裡的手指是模擬的，沒有真的接觸面、手抖與系統手勢。Fitts 定律是模型，常數要實測，不保證任何時間。',
    },
  ],
  webCode: {
    modes: ['beginner', 'intermediate'],
    examples: [stepper, swipeOnly],
    exercises: [stars, alternative],
  },
  cases: {
    scenarios: [targets, gestures],
    exercises: [difficulty, gestureKinds],
  },
};
