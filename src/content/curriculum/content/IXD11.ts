import type { CaseExercise, CaseScenario } from '@/lib/case/types';
import { designExercise } from '@/lib/webcode/controls';
import type { WebControl, WebExample } from '@/lib/webcode/lesson';
import type { LessonContent } from '../schema';

/*
 * IXD11 動效：時間、緩動與減少動態 (IXD-3). Motion as an interaction problem: what a motion tells (direction, cause,
 * continuity) or whether it is only decoration or a risk of discomfort; its duration and easing as heuristics (C, the
 * lesson's time table); and the reduced-motion preference. Running example: 島嶼書店's new books, its cart drawer and its
 * 「加入購物車」 feedback.
 * D2 (approved): every page that moves follows the system's prefers-reduced-motion by default; its reduced versions are
 * written twice in the page's own <style>, under @media (prefers-reduced-motion: reduce) and under
 * :root[data-motion="reduce"], so the page-level simulation (a labelled native <select id="motion">: 跟隨系統（預設）／
 * 模擬減少動態, and a reset button, #motion-reset) can only add reduction; it says it changes no system setting.
 * Every check is written to hold whatever the system preference is (the checks' Chromium asks for reduced motion, a
 * learner's browser may not): the reduced rules change only the properties measured after the simulation
 * (transition-property, animation-name, transform on hover), never the durations and easings the panels set, and
 * nothing is measured before the simulation that the real preference would change.
 * Pages: a plain example of new books (a hover lift, forced with W17, whose border change stays when motion is reduced,
 * B; a decorative floating badge that stops), the simulation and its reset. Exercises: a beginner panel on the cart
 * drawer (duration 200–300 ms and an ease-out entrance, this lesson's rules, read as style checks without a category,
 * which the engine gives no style check; the reduced version fades or appears at once instead of sliding), and an
 * intermediate panel on 「加入購物車」 (a text message shown, so the feedback does not rely on the pulse; the pulse
 * 100–200 ms; no pulse under reduced motion, and the message still updates). Durations are tokens without a unit,
 * written as calc(var(--move-duration) * 1ms) (the panel has no time unit; G2 was not built). Case analysis: CA1 classify
 * eight motions (risk of discomfort first, then purpose), CA2 this lesson's decision table 「動效的目的 × 減少動態的設定」
 * queried by a choice and completed by a decision-table exercise.
 */

/** A bookshop page: its own styles first, then (with a panel) style.css, then its own script. */
const page = (title: string, style: string, body: string, script: string, linked: boolean) => `<!DOCTYPE html>
<html lang="zh-Hant">
<head>
  <title>${title}｜島嶼書店</title>
  <style>
${style}
  </style>${linked ? '\n  <link rel="stylesheet" href="style.css">' : ''}
</head>
<body>
${body}
  <script>
${script}
  </script>
</body>
</html>`;

// ---- D2: the page-level simulation, the same on every page that moves ------------------------------------------------
const MOTION_BAR = `  <div class="motion-bar">
    <label for="motion">動態</label>
    <select id="motion">
      <option value="system">跟隨系統（預設）</option>
      <option value="reduce">模擬減少動態</option>
    </select>
    <button type="button" id="motion-reset">重設為跟隨系統</button>
    <p class="motion-note">模擬只影響這個預覽，不會改變作業系統的設定。</p>
  </div>`;
const MOTION_CSS = `    .motion-bar { display: flex; flex-wrap: wrap; align-items: center; gap: 8px; margin: 0 0 12px; padding: 8px 12px; border: 1px dashed #6b7280; border-radius: 6px; background-color: #f4f6f9; font-size: 14px; }
    .motion-bar select, .motion-bar button { min-height: 32px; font-family: inherit; font-size: 14px; }
    .motion-note { flex-basis: 100%; margin: 0; color: #4a5568; }`;
const MOTION_JS = `    // 動態的模擬（只改這個預覽）：選「模擬減少動態」時在 <html> 標上 data-motion="reduce"；
    // 選回「跟隨系統（預設）」或按「重設為跟隨系統」就移除它，頁面又只跟隨系統的 prefers-reduced-motion。
    const motion = document.getElementById('motion');
    motion.addEventListener('change', () => {
      if (motion.value === 'reduce') document.documentElement.dataset.motion = 'reduce';
      else delete document.documentElement.dataset.motion;
    });
    document.getElementById('motion-reset').addEventListener('click', () => {
      motion.value = 'system';
      delete document.documentElement.dataset.motion;
    });`;
/**
 * The reduced versions, written twice: under the real preference (which the page follows by default) and under the
 * simulation, which can only add reduction (there is no state that forces motion on a system that asks for less).
 */
const reducedRules = (rules: readonly (readonly [string, string])[]) => [
  '    /* 減少動態的版本：系統要求減少時（真正的偏好），或這個預覽選了「模擬減少動態」時 */',
  '    @media (prefers-reduced-motion: reduce) {',
  ...rules.map(([selector, declarations]) => `      ${selector} { ${declarations} }`),
  '    }',
  ...rules.map(([selector, declarations]) => `    :root[data-motion="reduce"] ${selector} { ${declarations} }`),
].join('\n');

// ---- new books: a hover lift and a floating badge (example) -----------------------------------------------------------
const SHELF = page('新書到貨', `    body { margin: 0; padding: 16px; font-family: sans-serif; color: #1d2b42; background-color: #ffffff; }
${MOTION_CSS}
    h1 { margin: 0 0 12px; font-size: 20px; }
    .new-badge { display: inline-block; margin-left: 8px; padding: 2px 8px; border-radius: 10px; background-color: #fde68a; color: #1d2b42; font-size: 13px; vertical-align: middle;
      animation-name: float; animation-duration: 1.6s; animation-timing-function: ease-in-out; animation-iteration-count: infinite; }
    @keyframes float { 0%, 100% { transform: translateY(0); } 50% { transform: translateY(-4px); } }
    .books { display: flex; flex-wrap: wrap; gap: 12px; margin: 0; padding: 0; list-style: none; }
    .book { display: block; width: 150px; padding: 12px; border-style: solid; border-width: 1px; border-color: #c8d0dc; border-radius: 8px; color: #1d2b42; text-decoration: none;
      transition-property: transform; transition-duration: 150ms; transition-timing-function: ease-out; }
    .book:hover { transform: translateY(-4px); padding: 11px; border-width: 2px; border-color: #1e5bb8; }
    .price { display: block; margin-top: 4px; font-size: 14px; color: #4a5568; }
${reducedRules([
  ['.new-badge', 'animation-name: none;'],
  ['.book', 'transition-property: none;'],
  ['.book:hover', 'transform: none;'],
])}`, `${MOTION_BAR}
  <h1>新書到貨<span class="new-badge">新書</span></h1>
  <ul class="books">
    <li><a class="book" id="book-1" href="#sea-notes">海風的筆記<span class="price">NT$ 320</span></a></li>
    <li><a class="book" id="book-2" href="#island-plants">島上的植物圖鑑<span class="price">NT$ 450</span></a></li>
    <li><a class="book" id="book-3" href="#lighthouse">燈塔看守人<span class="price">NT$ 380</span></a></li>
  </ul>`, MOTION_JS, false);

const shelf: WebExample = {
  id: 'ixd11-shelf', title: '新書到貨：兩種動效與減少動態的模擬',
  description: '島嶼書店的「新書到貨」有兩種動效：滑鼠移到書卡上，書卡往上浮起 4px，外框同時變成 2px 的藍框；標題旁的「新書」徽章一直上下漂浮，不會停。預覽最上方是這一課的減少動態模擬：「動態」選單預設「跟隨系統」，頁面依你的作業系統設定決定播不播放；選「模擬減少動態」，頁面在 `<html>` 標上 `data-motion="reduce"`，套用和系統要求減少時同一組規則。如果你的系統已經設定減少動態，預覽一開始就是減少的版本，選單只能再加上減少，不會讓動效回來。用上方的狀態切換器強制第一張書卡進入「滑過」，再切換「動態」比較兩個版本。',
  files: { html: SHELF },
  observe: [
    { check: 'label', selector: '#motion', text: '動態', label: '模擬的開關是有標籤的原生選單，標籤是「動態」（本站簡化的規則，不是螢幕閱讀器的輸出）' },
    { do: 'state', selector: '#book-2', state: 'hover' },
    { do: 'select', selector: '#motion', value: 'reduce' },
    { check: 'distinct', category: 'B', selectors: ['#book-2', '#book-3'], properties: ['border-top-width', 'border-top-color'], nonColor: true, label: '模擬減少動態時，滑過的書卡仍然和其他書卡不同：外框變成 2px 的藍框，滑過的回饋不只靠上浮（本課規範）' },
    { check: 'style', selector: '#book-2', property: 'transform', value: 'none', label: '模擬減少動態時，滑過的書卡不再上浮（transform 是 none）' },
    { check: 'style', selector: '.new-badge', property: 'animation-name', value: 'none', label: '模擬減少動態時，「新書」徽章停止漂浮（animation-name 是 none）' },
    { do: 'click', selector: '#motion-reset' },
    { check: 'attr', selector: 'html', name: 'data-motion', match: 'absent', label: '按「重設為跟隨系統」，頁面移除 `data-motion`，回到只跟隨系統的設定' },
  ],
  states: [{ selector: '#book-1', label: '第一張書卡' }],
};

// ---- the cart drawer (exercise 1, beginner) ---------------------------------------------------------------------------
const DRAWER = page('購物車', `    body { margin: 0; padding: 16px; font-family: sans-serif; color: #1d2b42; background-color: #ffffff; }
${MOTION_CSS}
    .shop { max-width: 520px; border: 1px solid #d5dbe3; border-radius: 8px; }
    .top { display: flex; align-items: center; justify-content: space-between; gap: 8px; padding: 10px 16px; border-bottom: 1px solid #d5dbe3; }
    .brand { margin: 0; font-weight: 700; }
    .cart-toggle { padding: 6px 12px; border: 1px solid #1e5bb8; border-radius: 6px; background-color: #ffffff; color: #1e5bb8; font-family: inherit; font-size: 15px; cursor: pointer; }
    .cart-toggle[aria-expanded="true"] { background-color: #1e5bb8; color: #ffffff; }
    .stage { position: relative; overflow: hidden; min-height: 190px; }
    .intro { max-width: 240px; margin: 12px 16px; font-size: 15px; line-height: 1.6; }
    /* 抽屜：打開時用 --move-easing 進場；關上時用固定的 ease-in 離場；兩者用同一個時間 */
    .drawer { position: absolute; top: 0; right: 0; bottom: 0; width: 220px; padding: 12px 16px; border-left: 1px solid #6b7280; background-color: #ffffff;
      transform: translateX(105%); visibility: hidden;
      transition-property: transform, visibility;
      transition-duration: calc(var(--move-duration) * 1ms);
      transition-timing-function: ease-in; }
    .drawer.open { transform: none; visibility: visible; transition-timing-function: var(--move-easing); }
    .drawer h2 { margin: 0 0 8px; font-size: 18px; }
    .lines { margin: 0 0 8px; padding-left: 18px; font-size: 14px; line-height: 1.8; }
    .total { margin: 0 0 12px; font-weight: 700; }
    .close { padding: 6px 12px; border: 1px solid #6b7280; border-radius: 6px; background-color: #ffffff; color: #1d2b42; font-family: inherit; font-size: 14px; cursor: pointer; }
${reducedRules([
  ['.drawer', 'transition-property: var(--reduced-enter); opacity: 0;'],
  ['.drawer.open', 'opacity: 1;'],
])}`, `${MOTION_BAR}
  <div class="shop">
    <header class="top">
      <p class="brand">島嶼書店</p>
      <button type="button" id="cart-toggle" class="cart-toggle" aria-expanded="false" aria-controls="cart-drawer">購物車（2）</button>
    </header>
    <div class="stage">
      <p class="intro">《海風的筆記》與《島上的植物圖鑑》已經在購物車裡。按右上角的「購物車」打開抽屜。</p>
      <aside id="cart-drawer" class="drawer" aria-labelledby="drawer-title">
        <h2 id="drawer-title">購物車</h2>
        <ul class="lines">
          <li>海風的筆記　NT$ 320</li>
          <li>島上的植物圖鑑　NT$ 450</li>
        </ul>
        <p class="total">小計 NT$ 770</p>
        <button type="button" id="cart-close" class="close">關閉購物車</button>
      </aside>
    </div>
  </div>`, `    // 購物車抽屜：按「購物車」打開或關上；狀態寫在按鈕的 aria-expanded，按鈕的樣子也跟著改變，不只靠滑動
    const toggle = document.getElementById('cart-toggle');
    const drawer = document.getElementById('cart-drawer');
    function setOpen(open) {
      drawer.classList.toggle('open', open);
      toggle.setAttribute('aria-expanded', String(open));
    }
    toggle.addEventListener('click', () => setOpen(toggle.getAttribute('aria-expanded') !== 'true'));
    document.getElementById('cart-close').addEventListener('click', () => { setOpen(false); toggle.focus(); });
${MOTION_JS}`, true);

const moveDuration: WebControl = { id: 'move-duration', label: '抽屜滑動的時間（--move-duration，毫秒）', target: { variable: '--move-duration' }, input: 'scale', unit: '',
  values: [0, 100, 200, 250, 300, 500, 1000] };
const moveEasing: WebControl = { id: 'move-easing', label: '抽屜進場的緩動（--move-easing）', target: { variable: '--move-easing' }, input: 'keyword',
  values: ['linear', 'ease-in', 'ease-out', 'ease-in-out'], names: ['等速', '先慢後快（加速）', '先快後慢（減速）', '慢、快、慢'] };
const reducedEnter: WebControl = { id: 'reduced-enter', label: '減少動態時抽屜怎麼出現（--reduced-enter）', target: { variable: '--reduced-enter' }, input: 'keyword',
  values: ['transform', 'opacity', 'none'], names: ['照樣滑入', '淡入淡出', '立即出現'] };

const DRAWER_OPEN = '按下「購物車」，頁面的指令稿把按鈕標成展開（`aria-expanded="true"`），按鈕也換成深藍底：抽屜的狀態不只靠滑動表達';
const DRAWER_TIME = '抽屜滑動的時間在 200–300 毫秒之間（本課的規則）';
const DRAWER_EASING = '抽屜進場用先快後慢的 ease-out（本課的規則）';
const DRAWER_REDUCED = '模擬減少動態時，抽屜不再滑動，改成淡入淡出或立即出現（本課的減少規則）';

const drawerExercise = designExercise({
  id: 'ixd11-x-drawer', title: '購物車抽屜：時間、緩動與減少動態的版本',
  statement: '島嶼書店的購物車是一個從右側滑入的抽屜：按頁首的「購物車」打開，按抽屜裡的「關閉購物車」關上。現在它要滑整整 1 秒，一開始慢慢挪動、最後才衝到定位；頁面雖然寫了減少動態的規則，那個版本卻照樣滑入。用三個控制項修正：滑動的時間、進場的緩動，以及減少動態時抽屜怎麼出現（關上時的緩動是頁面固定的 ease-in，不用改）。控制項設的是頁面的設計值，例如 `--move-duration`，頁面的樣式寫成 `transition-duration: calc(var(--move-duration) * 1ms)`。只要操作控制項，不需要寫 CSS。想看減少動態的版本，就在預覽上方的「動態」選「模擬減少動態」；如果你的系統已經設定減少動態，預覽一開始就是那個版本。',
  hints: [
    '先在預覽裡按「購物車」看它滑進來。抽屜是元件的進出場，本課的時間表建議大約 200–300 毫秒。',
    '進場的元素要很快到位、輕輕停下：哪一種曲線一開始快、接近終點時變慢？',
    '減少動態時，抽屜仍然要看得出打開了，只是不要移動位置：「淡入淡出」與「立即出現」都可以。',
  ],
  explanation: '參考解答：滑動 250 毫秒、進場用 ease-out（先快後慢）、減少動態時改成淡入淡出。這個抽屜的滑動有目的：它從右側進來、關上時回到右側，告訴使用者購物車「放在」畫面右邊，這是方向的動效。1 秒的滑動把這個線索拉成等待，常用的操作每次都要等；200–300 毫秒看得出方向，又幾乎不用等。這個範圍是本課依時間表定的規則：真實的產品用 180 或 350 毫秒也說得通，要看抽屜多寬、在手機還是桌機上，最後還是要實際操作看看。ease-in 讓抽屜一開始慢慢挪動、最後全速撞上停止點，看起來猶豫又突兀；ease-out 一開始就快、接近終點時減速，像一個東西滑進來後輕輕停下。關上時頁面用 ease-in：離開的東西慢慢起步、加速離開，注意力就不會停在它身上。只能選關鍵字是這個面板的限制，產品常用自訂的 cubic-bezier 曲線，原則相同。減少動態的版本有兩個合理的選擇：淡入淡出保留「這裡出現了一個面板」的線索但不移動位置；立即出現最乾脆，少了出現的過程，但按鈕的深藍底與 aria-expanded 一樣說出抽屜開著。把所有人的滑動都改成 0 毫秒也能讓減少動態的人滿意，卻替沒有這個設定的人拿掉了方向的線索：減少動態是給要求的人另一個版本，不是替每個人拿掉動效。檢查先按「購物車」，再讀抽屜的 transition-duration 與 transition-timing-function；接著選「模擬減少動態」，讀 transition-property。減少動態的規則只改 transition-property，所以不論你的系統有沒有設定減少動態，前兩項的結果都一樣。',
  fixed: { html: DRAWER },
  design: {
    mode: 'beginner',
    controls: [moveDuration, moveEasing, reducedEnter],
    initial: { 'move-duration': 1000, 'move-easing': 'ease-in', 'reduced-enter': 'transform' },
  },
  solution: { 'move-duration': 250, 'move-easing': 'ease-out', 'reduced-enter': 'opacity' },
  steps: [
    { do: 'click', selector: '#cart-toggle' },
    { check: 'attr', selector: '#cart-toggle', name: 'aria-expanded', value: 'true', label: DRAWER_OPEN },
    { check: 'style', selector: '.drawer', property: 'transition-duration', value: ['200ms', '250ms', '300ms'], label: DRAWER_TIME },
    { check: 'style', selector: '.drawer', property: 'transition-timing-function', value: 'ease-out', label: DRAWER_EASING },
    { do: 'select', selector: '#motion', value: 'reduce' },
    { check: 'style', selector: '.drawer', property: 'transition-property', value: ['opacity', 'none'], label: DRAWER_REDUCED },
  ],
  mistakes: [
    { state: { 'move-easing': 'ease-out', 'reduced-enter': 'opacity' }, fails: DRAWER_TIME,
      why: '緩動與減少動態的版本都改好了，抽屜卻還要滑 1 秒：方向看得很清楚，但每次打開購物車都要等它滑完，常用的操作越來越像在等待。' },
    { state: { 'move-duration': 250, 'reduced-enter': 'opacity' }, fails: DRAWER_EASING,
      why: '時間改成 250 毫秒，進場卻仍是 ease-in：抽屜一開始慢慢挪動、最後全速撞上停止點，看起來猶豫又突兀。進場的元素用減速的 ease-out。' },
    { state: { 'move-duration': 250, 'move-easing': 'ease-out' }, fails: DRAWER_REDUCED,
      why: '預設的版本調好了，減少動態的版本卻還是「照樣滑入」：頁面雖然有減少動態的規則，要求減少的人看到的仍是同樣的位移。' },
    { state: { 'move-duration': 0, 'move-easing': 'ease-out', 'reduced-enter': 'none' }, fails: DRAWER_TIME,
      why: '為了減少動態，把每個人的滑動都改成 0 毫秒：減少動態的版本沒有問題，但沒有這個設定的人也失去了「購物車從右邊來」的線索。減少動態是給要求的人另一個版本，不是替每個人拿掉動效。' },
  ],
});

// ---- 「加入購物車」 feedback (exercise 2, intermediate) ---------------------------------------------------------------
const ADDED = page('新書到貨', `    body { margin: 0; padding: 16px; font-family: sans-serif; color: #1d2b42; background-color: #ffffff; }
${MOTION_CSS}
    .top { display: flex; align-items: center; justify-content: space-between; gap: 8px; max-width: 420px; margin: 0 0 8px; }
    h1 { margin: 0; font-size: 20px; }
    .cart { margin: 0; font-size: 15px; }
    .count { display: inline-block; min-width: 1.6em; padding: 0 6px; border-radius: 10px; background-color: #1e5bb8; color: #ffffff; text-align: center; }
    /* 加入之後，數字跳一下：播放一次 pulse */
    .count.bump { animation-name: pulse; animation-duration: calc(var(--pulse-duration) * 1ms); animation-timing-function: ease-out; animation-iteration-count: 1; }
    @keyframes pulse { 0% { transform: scale(1); } 40% { transform: scale(1.3); } 100% { transform: scale(1); } }
    @keyframes fade { from { opacity: 0.3; } to { opacity: 1; } }
    .books { max-width: 420px; margin: 0; padding: 0; list-style: none; }
    .books li { display: flex; flex-wrap: wrap; align-items: center; justify-content: space-between; gap: 8px; padding: 8px 0; border-bottom: 1px solid #d5dbe3; }
    .add { padding: 6px 12px; border: 1px solid #1e5bb8; border-radius: 6px; background-color: #ffffff; color: #1e5bb8; font-family: inherit; font-size: 15px; cursor: pointer; }
    /* 文字訊息：是否顯示由 --message-display 決定 */
    .message { display: var(--message-display); max-width: 396px; margin: 12px 0 0; padding: 8px 12px; border-left: 4px solid #1e7a46; background-color: #edf7f0; color: #1d2b42; }
${reducedRules([
  ['.count.bump', 'animation-name: var(--reduced-pulse);'],
])}`, `${MOTION_BAR}
  <header class="top">
    <h1>新書到貨</h1>
    <p class="cart">購物車 <span id="cart-count" class="count">0</span> 本</p>
  </header>
  <ul class="books">
    <li><span class="book">海風的筆記</span><button type="button" class="add" id="add-1" data-title="海風的筆記">加入購物車</button></li>
    <li><span class="book">島上的植物圖鑑</span><button type="button" class="add" id="add-2" data-title="島上的植物圖鑑">加入購物車</button></li>
  </ul>
  <p id="cart-message" class="message" role="status"></p>`, `    // 加入購物車：數字加一並跳一下（加上 bump 再播放一次動畫），結果寫進訊息
    let count = 0;
    const badge = document.getElementById('cart-count');
    const message = document.getElementById('cart-message');
    document.querySelectorAll('.add').forEach((button) => button.addEventListener('click', () => {
      count += 1;
      badge.textContent = String(count);
      message.textContent = '《' + button.dataset.title + '》已加入購物車，購物車裡有 ' + count + ' 本書。';
      badge.classList.remove('bump');
      void badge.offsetWidth;
      badge.classList.add('bump');
    }));
${MOTION_JS}`, true);

const messageDisplay: WebControl = { id: 'message-display', label: '加入後的文字訊息（--message-display）', target: { variable: '--message-display' }, input: 'keyword',
  values: ['none', 'block'], names: ['不顯示（只靠數字跳動）', '顯示'] };
const pulseDuration: WebControl = { id: 'pulse-duration', label: '數字跳動的時間（--pulse-duration，毫秒）', target: { variable: '--pulse-duration' }, input: 'scale', unit: '',
  values: [100, 150, 200, 400, 800] };
const reducedPulse: WebControl = { id: 'reduced-pulse', label: '減少動態時數字的動畫（--reduced-pulse）', target: { variable: '--reduced-pulse' }, input: 'keyword',
  values: ['pulse', 'fade', 'none'], names: ['照樣跳動', '改成淡入', '不播放動畫'] };

const ADDED_COUNT = '按下第一本書的「加入購物車」，頁首的數字立刻從 0 變成 1（頁面的指令稿）';
const ADDED_MESSAGE = '加入之後，清單下方顯示文字訊息：必要的回饋不只靠動畫（本課的規則）';
const ADDED_TIME = '數字跳一下的時間在 100–200 毫秒之間（本課的規則）';
const ADDED_REDUCED = '模擬減少動態時，數字不再放大縮小，改成淡入或不播放（本課的減少規則）';
const ADDED_TEXT = '模擬減少動態時按第二本書，訊息照樣說出《島上的植物圖鑑》已加入購物車（頁面的指令稿）';

const addedExercise = designExercise({
  id: 'ixd11-x-added', title: '加入購物車：不只靠跳動的回饋',
  statement: '「新書到貨」的每本書旁邊有「加入購物車」。按下之後，頁面的指令稿把頁首購物車的數字加一、讓數字跳一下，並把結果寫進清單下方的訊息；但訊息目前被設成不顯示，看得到的回饋只有那個數字，而且它要跳 800 毫秒，減少動態時也照樣跳。用三個控制項修正：要不要顯示文字訊息、數字跳動的時間，以及減少動態時數字的動畫。這一題是中階模式：產生的 CSS 在每條宣告上面寫出它來自哪個控制項；展開「頁面的 HTML」，找出 `--message-display`、`--pulse-duration`、`--reduced-pulse` 各用在哪一條規則。只要操作控制項，不需要寫 CSS。',
  hints: [
    '先按一下「加入購物車」，眼睛停在書名上：頁首的數字變了，你看得到嗎？必要的回饋要有一個不動的訊號，例如一句文字。',
    '數字跳一下是小元件的回饋，本課的時間表建議大約 100–200 毫秒。',
    '減少動態時，數字本身的改變就是結果：可以不播放動畫，或只用淡入。',
  ],
  explanation: '參考解答：顯示文字訊息、數字跳動 200 毫秒（150 也通過）、減少動態時不播放動畫。原本的頁面把「加入了」這件事交給頁首一個小數字的跳動：眼睛停在書名或按鈕上的人、把畫面放大只看得到一部分的人，可能根本看不到它；減少動態時跳動不見了，剩下一個不起眼的數字改變。必要的回饋要有不動的訊號：清單下方的一句話說出加入了哪一本、購物車裡現在有幾本，而且它是 role="status" 的區域，輔助科技也能取得。跳動仍然有用，它把視線帶到購物車，但它是加強，不是唯一的訊號。跳 800 毫秒對一個小徽章太長，連續加入幾本書時數字還在跳上一次；100–200 毫秒是本課時間表給小元件回饋的範圍，屬於設計指引，這一題把它當成本課的規則。減少動態時，依本課的決策表，說明因果的回饋改成立即變化：數字直接變、訊息照樣出現；只用淡入也說得通（它不移動，也不放大）。這一題是中階模式：讀產生的 CSS，可以看到三個設計值都寫在 :root，頁面的樣式再用 var() 讀它們；減少動態的規則只改 animation-name，所以跳動的時間不論系統設定如何都量得到。',
  fixed: { html: ADDED },
  design: {
    mode: 'intermediate',
    controls: [messageDisplay, pulseDuration, reducedPulse],
    initial: { 'message-display': 'none', 'pulse-duration': 800, 'reduced-pulse': 'pulse' },
  },
  solution: { 'message-display': 'block', 'pulse-duration': 200, 'reduced-pulse': 'none' },
  steps: [
    { do: 'click', selector: '#add-1' },
    { check: 'text', selector: '#cart-count', text: '1', label: ADDED_COUNT },
    { check: 'style', selector: '#cart-message', property: 'display', value: 'block', label: ADDED_MESSAGE },
    { check: 'style', selector: '#cart-count', property: 'animation-duration', value: ['100ms', '150ms', '200ms'], label: ADDED_TIME },
    { do: 'select', selector: '#motion', value: 'reduce' },
    { do: 'click', selector: '#add-2' },
    { check: 'style', selector: '#cart-count', property: 'animation-name', value: ['none', 'fade'], label: ADDED_REDUCED },
    { check: 'text', selector: '#cart-message', text: '《島上的植物圖鑑》已加入購物車', match: 'includes', label: ADDED_TEXT },
  ],
  mistakes: [
    { state: { 'pulse-duration': 200, 'reduced-pulse': 'none' }, fails: ADDED_MESSAGE,
      why: '跳動與減少動態的版本都調好了，文字訊息卻仍然不顯示：看得到的回饋只有頁首一個小數字。眼睛停在書名上的人、減少動態時看不到跳動的人，都可能不知道書已經加入。' },
    { state: { 'message-display': 'block', 'reduced-pulse': 'none' }, fails: ADDED_TIME,
      why: '訊息有了，數字卻要跳 800 毫秒：一個小徽章的回饋拖得太長，連續加入幾本書時，數字還在跳上一次。' },
    { state: { 'message-display': 'block', 'pulse-duration': 200 }, fails: ADDED_REDUCED,
      why: '預設的版本調好了，減少動態時數字仍然放大縮小：要求減少的人照樣看到跳動。這裡的結果已經由數字與文字說出來，動畫可以不播放。' },
  ],
});

// ---- case analysis: scenarios -----------------------------------------------------------------------------------------
const motions: CaseScenario = {
  id: 'ixd11-motions', title: '島嶼書店的八個動效',
  description: '設計小組把島嶼書店網站與手機版上的八個動效各記成一句：它怎麼動、什麼時候動。頁面與紀錄都是示意的。',
  cards: [
    { id: 'm-drawer', text: '按頁首的「購物車」，購物車抽屜從畫面右側滑入；關上時滑回右側。' },
    { id: 'm-float', text: '書卡角落的「新書」徽章一直緩緩上下漂浮，不會停。' },
    { id: 'm-parallax', text: '捲動首頁時，背景的海浪、中間的島與前景的書架以不同的速度移動（視差）。' },
    { id: 'm-expand', text: '按書籍頁的「出版資訊」，內容在原地往下展開，下方的段落跟著被推開。' },
    { id: 'm-zoom', text: '點一本書，它的書封從小縮圖一路放大到填滿整個畫面，再變成書籍頁。' },
    { id: 'm-fly', text: '按「加入購物車」，書封的小縮圖沿著弧線飛進頁首的購物車圖示，購物車的數字接著加一。' },
    { id: 'm-shine', text: '首頁的標題「島嶼書店」上，每隔幾秒有一道光澤從左掃到右。' },
    { id: 'm-flip', text: '首頁的活動橫幅每 4 秒自動以 3D 翻轉的方式換到下一張，整個橫幅轉過半圈。' },
  ],
};
const MOTION_ANSWER: Record<string, string> = {
  'm-drawer': 'help', 'm-expand': 'help', 'm-fly': 'help',
  'm-float': 'deco', 'm-shine': 'deco',
  'm-parallax': 'risk', 'm-zoom': 'risk', 'm-flip': 'risk',
};

/** CA2: this lesson's decision table (a teaching model); R2 and R4 are blanked by an exercise, R3 is queried by another. */
const reduceTable: CaseScenario = {
  id: 'ixd11-reduce-table', title: '減少動態時怎麼處理一個動效',
  description: '島嶼書店的設計小組先依上一題的分法，拿掉或縮小可能造成不適的大範圍動效；剩下的每一個動效，再依它的目的與讀者的減少動態設定，用下面的決策表決定怎麼處理。小組的原則是：讀者沒有要求減少時，保留設計好的動效。讀者要求減少時，指出方向與連續的動效改成淡入淡出：不移動位置，仍看得出東西在這裡出現或消失；說明因果與回饋的動效改成立即變化：不播放過程，直接顯示結果，再用文字、數字或外框這類不動的訊號標出改變；只是裝飾的動效拿掉：它沒有傳達資訊，不需要替代。這張表是本課整理的教學模型，不是業界規定。表中的「？」要在練習中補完。',
  decisionTables: [{
    id: 'reduce', title: '減少動態時怎麼處理一個動效（本課的決策表）',
    conditions: [
      { id: 'purpose', label: '動效的目的', values: ['方向與連續', '因果與回饋', '只是裝飾'] },
      { id: 'pref', label: '讀者的減少動態設定', values: ['沒有要求', '要求減少'] },
    ],
    actions: [
      { id: 'keep', label: '保留' }, { id: 'fade', label: '改成淡入淡出' },
      { id: 'instant', label: '改成立即變化' }, { id: 'remove', label: '拿掉' },
    ],
    rules: [
      { id: 'R1', when: { pref: '沒有要求' }, then: ['keep'] },
      { id: 'R2', when: { purpose: '方向與連續', pref: '要求減少' }, then: ['fade'] },
      { id: 'R3', when: { purpose: '因果與回饋', pref: '要求減少' }, then: ['instant'] },
      { id: 'R4', when: { purpose: '只是裝飾', pref: '要求減少' }, then: ['remove'] },
    ],
  }],
};

// ---- case analysis: exercises -----------------------------------------------------------------------------------------
const purposeExercise: CaseExercise = {
  id: 'ixd11-x-purpose', kind: 'classify', scenario: 'ixd11-motions', title: '八個動效：幫助理解、裝飾，還是可能不適',
  statement: '依本課的分法，把八個動效歸到三類之一。先問它會不會造成不適：大範圍的位移、放大到填滿畫面、大幅的旋轉或翻轉、跟著捲動以不同速度移動的視差，歸到「可能造成不適」，即使它也有目的。其餘的再問：拿掉它，使用者會不會少知道「東西從哪裡來、去了哪裡、是哪個操作造成的、前後是不是同一個東西」？會的話是幫助理解；不會的話是只是裝飾。',
  items: Object.keys(MOTION_ANSWER),
  categories: [
    { id: 'help', label: '幫助理解（方向、因果、連續）' },
    { id: 'deco', label: '只是裝飾' },
    { id: 'risk', label: '可能造成不適' },
  ],
  answer: MOTION_ANSWER,
  hints: [
    '先看動作的範圍：只在一個元件裡，還是跨過整個畫面、放大到全螢幕、整塊翻轉，或跟著捲動移動？',
    '剩下的，想像把它拿掉：使用者會少知道什麼？什麼都不少，就是裝飾。',
    '書封飛進購物車很花俏，但它說出了書去了哪裡。',
  ],
  explanation: '幫助理解：抽屜從右側進出（方向：購物車放在右邊）、「出版資訊」往下展開並推開下方的段落（連續：內容是從這裡長出來的，不是突然跳位）、書封飛進購物車（因果：按鈕造成了購物車的改變）。只是裝飾：漂浮的「新書」徽章與掃過標題的光澤，拿掉之後沒有人少知道任何事；而且它們不會停，持續吸引視線。可能造成不適：視差、放大到填滿畫面的書封、整塊翻轉的橫幅，都是大範圍的位移或縮放，對前庭敏感的人可能帶來頭暈或噁心。放大的書封其實也有目的（連續：書封變成了書籍頁），所以本課的順序先問不適：保留目的的方法是縮小幅度，例如只放大一點再淡入書籍頁，或直接淡入淡出。這個分法是為了有共同的依據，不是預測每個人的感受；同一個動效在小螢幕與大螢幕上的範圍也不同，實際的感受要觀察。其他合理的看法：飛進購物車的距離很長時，有些團隊也會把它當成需要減少的大範圍位移；漂浮的徽章如果只在第一次出現時動一下，可以說是吸引注意的提示，而不只是裝飾。',
  mistakes: [
    { answer: { ...MOTION_ANSWER, 'm-fly': 'deco' }, rule: 'classify.category', why: '看起來花俏就當成裝飾：但書封從按鈕飛進購物車，說出了書去了哪裡、是哪個按鈕造成的。拿掉它，就少了這個因果的線索。' },
    { answer: { ...MOTION_ANSWER, 'm-parallax': 'deco' }, rule: 'classify.category', why: '視差常被當成單純的裝飾；但前景與背景以不同的速度跟著捲動移動，是前庭敏感的人常見的不適來源。依本課的順序，先判斷它可能造成不適。' },
    { answer: { ...MOTION_ANSWER, 'm-zoom': 'help' }, rule: 'classify.category', why: '書封變成書籍頁確實有連續的目的，但它放大到填滿整個畫面：依本課的順序，大範圍的縮放先歸到可能造成不適，再想怎麼用較小的動作保留目的。' },
  ],
};

const flyExercise: CaseExercise = {
  id: 'ixd11-x-fly', kind: 'choice', scenario: 'ixd11-reduce-table', title: '書封飛進購物車：減少動態時怎麼辦',
  statement: '依本課的決策表選處理方式。情況：在書單頁按「加入購物車」，書封的小縮圖沿著弧線飛進頁首的購物車圖示，購物車的數字接著加一。這位讀者的作業系統設定了減少動態。先判斷這個動效在決策表兩個條件上的值，再查表。',
  query: { query: 'rule', table: 'reduce', when: { purpose: '因果與回饋', pref: '要求減少' } },
  options: [
    { value: 'keep', label: '保留' },
    { value: 'fade', label: '改成淡入淡出' },
    { value: 'instant', label: '改成立即變化' },
    { value: 'remove', label: '拿掉' },
  ],
  hints: [
    '這個動效回答的是哪一個問題：東西從哪裡來、是哪個操作造成的改變，還是什麼都沒說？',
    '讀者要求減少；兩個條件都決定之後，找涵蓋這個組合的規則。',
  ],
  explanation: '目的是因果與回饋（按鈕造成了購物車的改變），讀者要求減少，決策表落在 R3：改成立即變化。書封不再飛過頁首，購物車的數字直接加一，再用不動的訊號標出改變，例如數字的外框變粗一下、按鈕旁出現「已加入購物車」。保留不符合這位讀者的設定：飛行橫跨頁首，正是要減少的位移。拿掉而不補任何訊號，就少了「書到了購物車」這個結果。淡入淡出適合在某個位置出現或消失的東西，例如抽屜；這裡的重點是數字改變了，直接顯示結果比較清楚。其他合理的選擇：讓數字淡入新的值也說得通，它不移動、也不放大；有些團隊會保留一個很短、距離很小的位移，只要它不再橫跨畫面。決策表給的是起點，不是唯一的答案。',
  mistakes: [
    { answer: { choice: '0' }, rule: 'choice.wrong', why: '動畫很短就照樣保留：但這位讀者要求減少動態，表裡「要求減少」的列沒有保留；書封飛過整個頁首，正是要減少的位移。' },
    { answer: { choice: '3' }, rule: 'choice.wrong', why: '把飛行拿掉，卻沒有補上任何訊號：這個動效說的是「書到了購物車」，它傳達了資訊，不是裝飾。要直接顯示結果，並用文字或外框標出改變。' },
    { answer: { choice: '1' }, rule: 'choice.wrong', why: '把所有減少都當成淡入淡出：淡入淡出適合在某個位置出現或消失的東西，例如抽屜；這裡沒有東西要出現在新的位置，重點是數字變了。' },
  ],
};

const REDUCE_ACTIONS = ['keep', 'fade', 'instant', 'remove'];
/** One rule of the decision-table exercise as a learner fills it: its two conditions and the one action it picks. */
const fill = (rule: string, purpose: string, pref: string, action: string): Record<string, string> => ({
  [`${rule}.purpose`]: purpose, [`${rule}.pref`]: pref,
  ...Object.fromEntries(REDUCE_ACTIONS.map(a => [`${rule}.${a}`, a === action ? 'yes' : 'no'])),
});

const policyExercise: CaseExercise = {
  id: 'ixd11-x-policy', kind: 'decision-table', scenario: 'ixd11-reduce-table', table: 'reduce', title: '補完減少動態的決策表',
  statement: '「減少動態時怎麼處理一個動效」是本課的決策表，只寫好了 R1 與 R3。依情境說明裡設計小組的原則，補完 R2 與 R4 的條件與動作（條件選「－」表示不論這個條件是什麼），讓表涵蓋每一種組合、沒有矛盾，而且每種組合的處理都符合原則。',
  blanks: [{ rule: 'R2' }, { rule: 'R4' }],
  hints: [
    '先數組合：三種目的乘上兩種設定是六種。R1 用掉了哪幾種？R3 用掉了哪一種？剩下的就是 R2 與 R4 要涵蓋的。',
    'R1 已經處理了「沒有要求」：R2、R4 的設定如果寫成「－」，會和 R1 重疊。',
    '指出方向與連續的動效，減少時要保留「出現了」的線索，又不移動位置。',
  ],
  explanation: 'R2 是「方向與連續、要求減少」→ 改成淡入淡出；R4 是「只是裝飾、要求減少」→ 拿掉。R1 涵蓋三種「沒有要求」的組合，R2、R3、R4 各涵蓋一種「要求減少」的組合，合起來剛好六種，沒有重疊。表背後的取捨：方向與連續的動效（抽屜、展開）告訴人東西在哪裡出現，淡入淡出不移動位置，卻保留了「這裡多了一個面板」的線索；因果與回饋的重點是結果，所以直接顯示並標出來；裝飾沒有傳達資訊，拿掉不需要替代。這是本課的教學模型，其他做法也說得通：抽屜改成立即出現也合理，只要按鈕的狀態說出它開著；很小、只在元件內的位移（例如按下時按鈕下沉 1px），有些團隊在減少動態時也會保留；裝飾如果是品牌的重要部分，可以改成不動的版本，而不是整個拿掉。',
  mistakes: [
    { answer: { ...fill('R2', '方向與連續', '要求減少', 'keep'), ...fill('R4', '只是裝飾', '要求減少', 'remove') }, rule: 'decision.differs', why: '以為有目的的動效在減少時也可以保留：抽屜這類滑動正是會移動位置的動效，要求減少的人要的是另一個版本。原則是改成淡入淡出。' },
    { answer: { ...fill('R2', '方向與連續', '要求減少', 'fade'), ...fill('R4', '只是裝飾', '沒有要求', 'keep') }, rule: 'decision.incomplete', why: 'R4 寫成「只是裝飾、沒有要求」：這個組合 R1 已經涵蓋，「只是裝飾、要求減少」反而沒有任何規則，查不到該怎麼處理。' },
    { answer: { ...fill('R2', '方向與連續', '-', 'fade'), ...fill('R4', '只是裝飾', '要求減少', 'remove') }, rule: 'decision.contradiction', why: 'R2 不看設定：「方向與連續、沒有要求」同時落在 R1（保留）與 R2（淡入淡出），同一個動效會查到兩種處理。' },
  ],
};

// ---- the lesson -------------------------------------------------------------------------------------------------------
export const IXD11: LessonContent = {
  lessonId: 'IXD11',
  motivation: '島嶼書店的購物車抽屜要滑整整 1 秒才到定位；標題旁的「新書」徽章一直上下漂浮；按下「加入購物車」，唯一的回饋是頁首的數字跳一下。有些讀者在作業系統裡設定了減少動態，打開網站卻照樣看到捲動時層層移動的視差。動效（motion）可以說出東西從哪裡來、是哪個操作造成的改變，也可以只是讓畫面熱鬧，甚至讓前庭敏感的人頭暈。這一課先判斷一個動效有沒有目的，再替有目的的動效設定時間與緩動，最後依讀者的減少動態設定提供另一個版本，並確認必要的回饋不只靠動畫。',
  sections: [
    {
      id: 'ixd11-purpose', title: '動效在說什麼：方向、因果與連續',
      blocks: [
        { type: 'p', text: '動效（motion）是介面元素隨著時間改變位置、大小、透明度或形狀的過程，例如抽屜滑入、內容展開、數字跳一下。IXD01《可供性、訊號與回饋》說過每個操作之後都要有回饋；上一課《載入、空狀態與進度》處理等待的時候畫面該說什麼。這一課問的是狀態改變的那一刻：畫面要不要「動」過去？怎麼動？對要求減少動態的人又怎麼辦？' },
        { type: 'p', text: '有目的的動效回答一個問題，拿掉它，使用者就少知道一件事。本課把目的分成三種：' },
        { type: 'table', head: ['目的', '回答的問題', '島嶼書店的例子'], rows: [
          ['方向（orientation）', '東西從哪裡來、去了哪裡？', '購物車抽屜從右側滑入，關上時回到右側'],
          ['因果（causality）', '這個改變是哪一個操作造成的？', '按「加入購物車」，書封飛進頁首的購物車'],
          ['連續（continuity）', '前後兩個畫面是不是同一個東西？', '「出版資訊」往下展開，下方的段落被推開，而不是突然跳位'],
        ] },
        { type: 'p', text: '裝飾（decoration）的動效不回答問題：一直漂浮的徽章、定時掃過標題的光澤，拿掉之後沒有人少知道任何事。裝飾不一定是錯的，品牌也需要個性；但它會一直搶走視線，而且不會停的動態，讀者沒辦法專心讀旁邊的內容。' },
        { type: 'p', text: '還有一類要先挑出來：大範圍的動態，例如跟著捲動以不同速度移動的視差（parallax）、放大到填滿整個畫面、整塊翻轉或旋轉。對前庭（vestibular，內耳負責平衡的系統）敏感的人，這類動態可能帶來頭暈、噁心或頭痛，即使它也有目的。所以本課的分法先問「可能造成不適嗎」，再問目的。這是為了有共同的依據，不是預測每個人的感受。個案分析練習的第一題用下面這份紀錄練習分類。' },
        { type: 'example', id: 'ixd11-motions' },
      ],
    },
    {
      id: 'ixd11-timing', title: '時間與緩動',
      blocks: [
        { type: 'p', text: '一個轉場（transition）有兩個主要的設計值。時長（duration）是它從開始到結束要多久：太快，看不出東西從哪裡來；太慢，每次操作都像在等。緩動（easing）是速度怎麼變化：真實的物體不會瞬間全速出發、瞬間停止，介面的動作也一樣。下面是本課的時間表，數字都是大約的經驗法則：' },
        { type: 'table', head: ['動效的範圍', '本課建議的時長', '例子'], rows: [
          ['小元件的回饋', '約 100–200 毫秒', '按鈕按下、勾選、徽章跳一下'],
          ['元件的進出場', '約 200–300 毫秒', '展開說明、購物車抽屜、對話框出現'],
          ['跨越較大範圍的轉場', '約 300–500 毫秒', '整個面板換頁；同時先確認它不會造成不適'],
        ] },
        { type: 'p', text: '動得越遠、元素越大，通常需要越長一點的時間，眼睛才跟得上；離場常比進場短一點，因為使用者已經不需要看它。超過大約 500 毫秒的介面轉場，常讓人覺得在等。' },
        { type: 'table', head: ['緩動', '速度怎麼變', '適合'], rows: [
          ['ease-out（減速）', '一開始快，接近終點時變慢', '進場：東西很快到位、輕輕停下'],
          ['ease-in（加速）', '一開始慢，越來越快', '離場：慢慢起步、加速離開'],
          ['ease-in-out', '慢、快、慢', '在畫面上從一個位置移到另一個位置'],
          ['linear（等速）', '從頭到尾一樣快', '進度條、持續旋轉的載入圖示；用在位移上顯得機械'],
        ] },
        { type: 'callout', tone: 'note', title: '時間表與緩動表是設計指引', text: '這些範圍是設計上常用的經驗法則（C 設計指引），不是 WCAG 的要求。設計練習會把其中幾個範圍當成本課的規則來檢查，例如抽屜 200–300 毫秒，但真實的產品要看元素的大小、移動的距離與裝置，最後要實際操作看看。順暢不順暢、跟不跟得上，檢查都量不到。' },
        { type: 'p', text: '設計練習的第一題是島嶼書店的購物車抽屜：它要滑整整 1 秒，而且一開始慢、最後才衝到定位。控制項設的是頁面的設計值，例如 `--move-duration`；面板沒有時間的單位，所以頁面寫成 `transition-duration: calc(var(--move-duration) * 1ms)`，控制項選的數字就是毫秒。CSS 的 transition 與 @keyframes 怎麼寫，是前端與響應式設計群島的內容，這裡只用控制項調整它們的值。' },
      ],
    },
    {
      id: 'ixd11-reduce', title: '減少動態的偏好',
      blocks: [
        { type: 'p', text: '多數作業系統的輔助使用（無障礙）設定裡，有一個「減少動態」之類的選項。打開它的人可能對動態敏感，也可能只是覺得動畫讓人分心。瀏覽器把這個設定交給網頁：CSS 用媒體特徵 `prefers-reduced-motion` 讀它，寫在 `@media (prefers-reduced-motion: reduce) { … }` 裡的規則，只在使用者要求減少時生效。媒體查詢的寫法在 RWD07《Media Query 與斷點策略》；這一課處理的是設計上的決定：要求減少的人該看到哪一個版本。' },
        { type: 'p', text: '這一課每個會動的頁面都照同一個模型。真正的支援在前：頁面自己的樣式把減少的版本寫在 `@media (prefers-reduced-motion: reduce)` 裡，預設跟隨系統。同一組規則再寫一次在 `:root[data-motion="reduce"]` 底下，那是預覽裡的模擬：最上方的「動態」選單有「跟隨系統（預設）」與「模擬減少動態」兩個選項，選後者時頁面在 `<html>` 標上 `data-motion="reduce"`；選回預設或按「重設為跟隨系統」就移除它。模擬只能「加上」減少：系統已經要求減少時，不論選單怎麼選，頁面都是減少的版本，沒有一個選項會強迫播放動畫。' },
        { type: 'example', id: 'ixd11-shelf' },
        { type: 'p', text: '在沒有設定減少動態的電腦上，滑鼠移到書卡上會看到它浮起，「新書」徽章一直漂浮；選「模擬減少動態」之後，書卡不再浮起，但外框照樣變成 2px 的藍框，徽章停下來。滑過的回饋本來就有兩個訊號：浮起是動態，外框是不動的樣式；減少動態時拿掉前者，後者仍然說出「你指著這一本」。徽章是裝飾，所以直接停下，不需要替代。' },
        { type: 'callout', tone: 'warning', title: '模擬證明的是頁面的規則，不是系統的設定', text: '「模擬減少動態」只改這個預覽的 `data-motion`，不會改變作業系統的設定；檢查通過，證明的是頁面上 `data-motion="reduce"` 底下那組規則有效。要確認真正的偏好，請打開作業系統的減少動態設定，或在瀏覽器的開發者工具裡模擬 `prefers-reduced-motion`，再看一次頁面：兩組規則應該得到同一個版本。也要記得，設定減少動態的人不一定知道這個選項存在，很多對動態敏感的人從來沒打開它，所以大範圍、沒有目的的動態，最好在設計時就拿掉或縮小，不要只靠這個設定。' },
      ],
    },
    {
      id: 'ixd11-alternatives', title: '減少，不等於全部拿掉',
      blocks: [
        { type: 'p', text: '減少動態（reduced motion）要減少的是位移、縮放、旋轉這類可能造成不適的動作，不是頁面上所有的改變。狀態仍然要改變，而且要看得出來；常見的替代有三種，各有取捨：' },
        { type: 'table', head: ['替代', '做法', '取捨'], rows: [
          ['淡入淡出', '不移動位置，只改變透明度', '保留「這裡出現了」的線索；仍是一段短暫的變化，多數人可以接受，但不是完全靜止'],
          ['立即變化', '不播放過程，直接顯示結果，再用文字、數字或外框標出改變', '最乾脆；少了過程，所以結果本身要夠明顯'],
          ['拿掉', '不播放，也不需要替代', '只適合沒有傳達資訊的裝飾；有資訊的動效拿掉就少了那個資訊'],
        ] },
        { type: 'p', text: '設計練習的第一題，抽屜在減少動態時可以淡入淡出，也可以立即出現：兩種都不再移動位置，按鈕的深藍底與 aria-expanded 一樣說出抽屜開著。把所有人的動效都改成 0 毫秒不是答案：沒有這個設定的人，仍然值得看到抽屜從哪裡來。' },
        { type: 'p', text: '要替哪一個動效選哪一種替代，本課用一張決策表：依動效的目的與讀者的設定查表。表裡沒有「可能造成不適」這一類，因為這類動效在查表之前就要先拿掉或縮小。個案分析練習的第二、三題都用這張表。' },
        { type: 'example', id: 'ixd11-reduce-table' },
      ],
    },
    {
      id: 'ixd11-feedback', title: '必要的回饋不只靠動畫',
      blocks: [
        { type: 'p', text: '動效很適合把視線帶到改變發生的地方，但它不能是唯一的訊號。按下「加入購物車」，如果只有頁首的數字跳一下：眼睛停在書名上的人可能沒看到，把畫面放大只看得到一部分的人看不到，減少動態時跳動不見了，剩下一個不起眼的數字改變。必要的回饋要有一個不動的訊號，例如一句說出結果的文字、改變後的數字、按鈕的狀態與樣式；動畫是加強，不是全部。' },
        { type: 'p', text: '設計練習的第二題就是這個頁面，用中階模式作答：控制項和第一題一樣，但產生的 CSS 在每條宣告上面寫出它來自哪個控制項。展開頁面的 HTML 對照著讀，就看得出 `--message-display` 決定訊息顯不顯示、`--pulse-duration` 是跳動的時間、`--reduced-pulse` 是減少動態時用的動畫名稱。檢查先按一次「加入購物車」，再打開模擬、按第二本書：減少動態時，訊息仍然要說出結果。' },
        { type: 'p', text: '不會停的動態還有另一個問題。WCAG（Web Content Accessibility Guidelines，網頁內容無障礙指引）的 2.2.2（A 級）要求：自動開始、持續超過 5 秒、和其他內容同時出現的動態，要有暫停、停止或隱藏的方法，除非它是必要的。範例裡一直漂浮的「新書」徽章就屬於這一類；減少動態的模擬讓它停下，但沒有設定的人仍然沒有辦法停止它。比較好的做法是讓裝飾只動幾次就停，或乾脆不動。' },
      ],
    },
    {
      id: 'ixd11-limits', title: '檢查能確認的，和要觀察的',
      blocks: [
        { type: 'p', text: '這一課的頁面檢查確認幾件確定的事：轉場的時長與緩動是本課範圍內的值、模擬減少動態時轉場不再包含位移、動畫的名稱換成 none 或淡入、按下之後頁面的狀態與文字真的改變。檢查讀的是瀏覽器算出的樣式，不看動作的過程。每一項都寫成不論系統有沒有設定減少動態都成立：減少的規則只改模擬之後才量的那幾個屬性。' },
        { type: 'p', text: '檢查量不到的，要自己看：動作順不順暢、會不會卡頓、時間的感受對不對、有沒有人因此不舒服。可以這樣走一遍：' },
        { type: 'list', items: [
          '打開作業系統的減少動態設定，或用開發者工具模擬 prefers-reduced-motion，確認真正的偏好得到減少的版本。',
          '用開發者工具的動畫面板把動作放慢來看：方向對嗎？緩動是先快後慢嗎？',
          '在手機上也操作一遍：同樣的位移，在小螢幕上佔的比例不同。',
          '每個動效都問一次：拿掉它，使用者會少知道什麼？減少動態時，這件事還看得出來嗎？',
        ] },
        { type: 'callout', tone: 'tip', title: '說得出準則的等級，也說得出限制', text: 'WCAG 2.3.3「互動觸發的動態可以關閉」是 AAA 級；沒有提供減少動態的版本，不要說成違反 AA。自動播放超過 5 秒的動態要能暫停（2.2.2）是 A 級。本課的檢查只量這幾頁的特定項目：全部通過是好的動效設計的必要條件，不代表頁面符合 WCAG，也不能保證每一位讀者都覺得舒服。' },
      ],
    },
  ],
  examples: [],
  exercises: [],
  quiz: [
    {
      id: 'ixd11-q1', prompt: '島嶼書店的購物車抽屜從畫面右側滑入，關上時滑回右側。依本課的分法，這個動效主要的目的是什麼？',
      options: [
        '只是裝飾，讓畫面比較活潑',
        '方向：告訴使用者抽屜從哪裡來、關上後回到哪裡',
        '因果：說明是哪一個按鈕造成購物車的改變',
        '可能造成不適，應該一律拿掉',
      ],
      answer: 1,
      explanation: '抽屜每次都從右側進出，告訴使用者購物車「放在」畫面右邊，這是方向的動效。因果說的是哪個操作造成了另一個地方的改變，例如書封飛進購物車；抽屜只在一個區塊內移動，範圍不大，不屬於本課說的大範圍動態。',
    },
    {
      id: 'ixd11-q2', prompt: '抽屜的滑入現在要 1 秒。依本課的時間表（設計指引），比較合適的調整是哪一個？',
      options: [
        '改成 3 秒，讓動作更明顯',
        '維持 1 秒，越慢越容易看懂',
        '改成 0 秒，介面不需要任何動效',
        '改成大約 200–300 毫秒：看得出方向，又不讓人等',
      ],
      answer: 3,
      explanation: '元件的進出場在本課的時間表是大約 200–300 毫秒：看得出抽屜從右邊來，又幾乎不用等。1 秒以上讓常用的操作變成等待；0 秒替沒有減少動態設定的人拿掉了方向的線索。這些範圍是經驗法則，真實的產品要實際操作看看。',
    },
    {
      id: 'ixd11-q3', prompt: '抽屜「進場」時，依本課的緩動表，比較合適的是哪一種緩動？',
      options: [
        'ease-out：一開始快，接近終點時變慢',
        'ease-in：一開始慢，越來越快',
        'linear：從頭到尾同樣的速度',
        '不用緩動，緩動只是裝飾',
      ],
      answer: 0,
      explanation: '進場的元素要很快到位、輕輕停下，所以用減速的 ease-out。ease-in 讓它一開始慢慢挪動、最後全速撞上停止點，比較適合離場；linear 用在位移上顯得機械，適合進度條。緩動不是裝飾，它決定動作看起來自不自然。',
    },
    {
      id: 'ixd11-q4', prompt: '一位讀者的作業系統設定了減少動態。依本課的說法，下面哪一個做法最恰當？',
      options: [
        '拿掉頁面上所有的變化，連狀態的改變也不顯示',
        '照常播放所有動效，因為這個設定只影響作業系統',
        '會位移、縮放的動效改成淡入淡出或立即變化，裝飾拿掉，狀態的改變照樣看得出來',
        '把每個動效的時間加倍，讓它慢一點、溫和一點',
      ],
      answer: 2,
      explanation: '減少動態要減少的是位移、縮放這類動作，不是所有的改變：有方向的出現與消失可以淡入淡出，回饋可以直接顯示結果，裝飾拿掉。狀態仍然要看得出來。瀏覽器會把這個設定交給網頁（prefers-reduced-motion），網頁應該回應它；把動作放慢，位移仍然存在。',
    },
    {
      id: 'ixd11-q5', prompt: '在這一課的預覽裡選「模擬減少動態」，檢查都通過了。下面哪一個說法最恰當？',
      options: [
        '作業系統的減少動態設定已經被打開了',
        '頁面上 data-motion="reduce" 底下那組規則有效；真正的系統偏好，要打開設定或用開發者工具模擬再看一次',
        '頁面已經符合 WCAG 所有和動態有關的要求',
        '每一位對動態敏感的讀者都不會感到不適',
      ],
      answer: 1,
      explanation: '模擬只改這個預覽的 data-motion，不會改變作業系統的設定。檢查通過證明的是那組規則有效；同一組規則也寫在 prefers-reduced-motion 的媒體查詢裡，但要確認真正的偏好，仍然要打開設定或在開發者工具模擬。通過檢查也不代表符合 WCAG，更不能保證每個人都覺得舒服。',
    },
    {
      id: 'ixd11-q6', prompt: '按下「加入購物車」之後，唯一的回饋是頁首的購物車數字跳一下。下面哪一個說法最恰當？',
      options: [
        '必要的回饋只靠動畫：沒看著數字的人、減少動態時，都可能不知道加入了；要有文字這類不動的訊號',
        '跳一下已經足夠，動畫本身就是最清楚的回饋',
        '應該讓數字一直跳，直到讀者打開購物車',
        '應該把跳動改成更大的放大效果，讓它更明顯',
      ],
      answer: 0,
      explanation: '動畫適合把視線帶到改變的地方，但不能是唯一的訊號：眼睛停在書名上、把畫面放大、或減少動態時，跳動都可能被錯過。一句說出結果的文字是不動的訊號。讓數字一直跳或放得更大，只是把同一個問題變成更大的干擾。',
    },
    {
      id: 'ixd11-q7', prompt: '捲動首頁時，背景的海浪、中間的島與前景的書架以不同的速度移動（視差）。依本課，下面哪一個描述最恰當？',
      options: [
        '它說明了因果，是幫助理解的動效',
        '它指出方向，減少動態時應該保留',
        '它只改變外觀，對任何人都沒有影響',
        '跟著捲動的大範圍位移可能讓前庭敏感的人不適；它多半只是裝飾，減少動態時拿掉，也值得重新考慮要不要做',
      ],
      answer: 3,
      explanation: '視差讓前景與背景以不同的速度跟著捲動移動，是前庭敏感的人常見的不適來源，所以本課的分法先把它歸到可能造成不適。它也沒有說出方向或因果。很多對動態敏感的人沒有打開減少動態的設定，所以這類動態最好在設計時就重新考慮，而不是只靠設定。',
    },
    {
      id: 'ixd11-q8', prompt: '關於 WCAG 與動態，下面哪一個說法正確？',
      options: [
        '只要頁面有任何動畫，就違反 WCAG 的 AA',
        '這一課的檢查全部通過，代表頁面符合 WCAG',
        '「互動觸發的動態可以關閉」是 2.3.3，屬於 AAA；自動開始、持續超過 5 秒的動態要能暫停，是 2.2.2（A）',
        'WCAG 規定每個轉場都要在 300 毫秒內完成',
      ],
      answer: 2,
      explanation: '2.3.3 要求互動觸發的動態可以關閉（除非必要），它是 AAA 級，不能把沒有減少動態的版本說成違反 AA。2.2.2 是 A 級：自動開始、持續超過 5 秒並和其他內容同時出現的動態，要能暫停、停止或隱藏。WCAG 沒有規定轉場的時長；本課的檢查也只量特定項目，不是符合 WCAG 的證明。',
    },
  ],
  webCode: {
    modes: ['beginner', 'intermediate'],
    examples: [shelf],
    exercises: [drawerExercise, addedExercise],
  },
  cases: {
    scenarios: [motions, reduceTable],
    exercises: [purposeExercise, flyExercise, policyExercise],
  },
};
