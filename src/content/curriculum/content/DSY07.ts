import type { CaseExercise, CaseScenario } from '@/lib/case/types';
import { designExercise } from '@/lib/webcode/controls';
import type { WebExample, WebExercise } from '@/lib/webcode/lesson';
import type { LessonContent } from '../schema';

/*
 * DSY07 把無障礙內建到元件 (DSY-3). Where an accessibility requirement is written: once, into the component and its spec,
 * instead of page by page; and which requirements a component cannot meet alone (the words of a name, the heading level,
 * the order on the page, where focus goes when the opener is gone, which surface it stands on). How each requirement
 * works is IXD08's, IXD09's, UI10's and UI12's (cited in a sentence); themes are DSY04's, the one focus ring of every
 * variant DSY05's, the dialog's slots DSY06's.
 * The running component is 潮汐's Chip (篩選籌碼), a toggle button in three pages of two products.
 * Pages: the Chip in three pages with its name, role, state and key (W5, W1); a dialog whose focus the component moves in
 * and back (native showModal), and which the page finishes when the opener is gone. Exercises: beginner panel: the
 * Chip's text, border and height tokens, checked on every surface at once (a colour that passes on white fails on a
 * tint); intermediate panel (W18d): the Chip's ring reads --color-focus, which [data-surface="dark"] overrides, checked
 * with forced :focus-visible (W17) on four surfaces, one of them brand blue, where no light-page colour passes (UI12's
 * mid-blue trick fails there); advanced (W18c): the markup contract: group name, aria-pressed, aria-expanded and
 * aria-controls, which the component's fixed script only toggles.
 * Cases: spec sentences that can be accepted or not (classify), 元件／頁面／兩邊 (classify), an acceptance record
 * (matrix: 通過／要修／不適用). The Chip's resting border against 3:1 is category B (潮汐's own spec: 1.4.11 asks no border of a
 * button with text), the focus ring's 3:1 category A (1.4.11). W5 labels say
 * they are this site's simplified rule. WCAG levels and the ARIA details follow WCAG 2.2 and the W3C's ARIA Authoring
 * Practices (button, disclosure and modal dialog patterns).
 */

// ---- the Chip -------------------------------------------------------------------------------------------------------
const PALETTE = `      /* 基礎 token */
      --blue-300: #9ec5ff;
      --blue-500: #3b82f6;
      --blue-700: #1e5bb8;
      --blue-800: #174a96;
      --gray-0: #ffffff;
      --gray-300: #d5dbe3;
      --gray-400: #8c95a3;
      --gray-500: #6b7280;
      --gray-600: #4a5568;
      --gray-900: #1d2b42;`;

/** The three pages that use the Chip: a page each, shown one below the other, on three surfaces. */
const LAYOUT = `body { margin: 0; padding: 16px; font-family: sans-serif; color: #1d2b42; background-color: #ffffff; }
h1 { margin: 0 0 16px; font-size: 20px; }
h2 { margin: 0 0 12px; font-size: 16px; }
.screen { margin: 0 0 16px; padding: 16px; border-radius: 8px; border: 1px solid #d5dbe3; }
.screen--sand { background-color: #f5ecdf; }
.screen--mint { background-color: #e3f4f1; }
.filters { display: flex; flex-wrap: wrap; gap: 12px; }`;
const indent = (text: string, by: string) => text.split('\n').map(line => line ? by + line : line).join('\n');

const CHIP_RULES = `.chip { box-sizing: border-box; min-height: var(--chip-min-height); padding: 0 16px; border: 2px solid var(--chip-border); border-radius: 24px; background-color: transparent; color: var(--chip-text); font-family: inherit; font-size: 16px; line-height: 24px; cursor: pointer; }
.chip[aria-pressed="true"] { border-color: var(--blue-700); background-color: var(--blue-700); color: var(--gray-0); }
.chip:focus-visible { outline: 3px solid var(--blue-800); outline-offset: 2px; }`;

const CHIP_JS = `// 潮汐的籌碼：按下去，切換標記裡已經寫好的狀態
document.querySelectorAll('.chip').forEach((chip) => {
  chip.addEventListener('click', () => {
    const pressed = chip.getAttribute('aria-pressed');
    if (pressed === null) return; // 頁面沒有寫初始狀態，元件不知道要切換什麼
    chip.setAttribute('aria-pressed', pressed === 'true' ? 'false' : 'true');
  });
});`;

const THREE_PAGES = `<h1>同一個篩選籌碼，三個頁面</h1>
<section class="screen">
  <h2>島嶼書店：書單（白色底）</h2>
  <div class="filters" role="group" aria-label="依類別篩選書單">
    <button class="chip" id="chip-novel" type="button" aria-pressed="true">小說</button>
    <button class="chip" type="button" aria-pressed="false">自然</button>
    <button class="chip" type="button" aria-pressed="false">旅行</button>
  </div>
</section>
<section class="screen screen--sand">
  <h2>島嶼書店：本週選書（沙色底）</h2>
  <div class="filters" role="group" aria-label="篩選本週選書">
    <button class="chip" type="button" aria-pressed="false">新書</button>
    <button class="chip" type="button" aria-pressed="false">有試讀</button>
  </div>
</section>
<section class="screen screen--mint">
  <h2>島嶼咖啡：菜單（淺青底）</h2>
  <div class="filters" role="group" aria-label="依口味篩選菜單">
    <button class="chip" id="chip-fruit" type="button" aria-pressed="false">果香</button>
    <button class="chip" type="button" aria-pressed="false">堅果</button>
  </div>
</section>`;

/** A 潮汐 page: its own styles first, then style.css (the panel's CSS applies last), then the component's script. */
const page = (title: string, style: string, body: string) => `<!DOCTYPE html>
<html lang="zh-Hant">
<head>
  <title>${title}｜潮汐設計系統</title>
  <style>
${indent(style, '    ')}
  </style>
  <link rel="stylesheet" href="style.css">
</head>
<body>
${indent(body, '  ')}
  <script>
${indent(CHIP_JS, '    ')}
  </script>
</body>
</html>`;

const SIMPLE = '（本站簡化的規則，不是螢幕閱讀器的輸出）';

const contract: WebExample = {
  id: 'dsy07-contract', title: '同一個籌碼，用在三個頁面',
  description: '潮汐的篩選籌碼用在島嶼書店的書單、本週選書，以及島嶼咖啡的菜單，這裡把三個頁面上下排在一起。用滑鼠按幾個籌碼，再改用鍵盤：Tab 走到籌碼，按 Enter 或空白鍵切換。三個頁面都沒有為無障礙寫任何樣式或指令稿，全部來自籌碼自己的 style.css 與 script.js；頁面寫在 HTML 裡的，是籌碼的字、初始的狀態與群組的名稱。',
  files: {
    html: THREE_PAGES,
    css: `:root {
${PALETTE.replace(/^ {6}/gm, '  ')}
  /* 籌碼的元件 token */
  --chip-text: var(--gray-900);
  --chip-border: var(--gray-500);
  --chip-min-height: 44px;
}
${LAYOUT}
/* 籌碼：選取的樣子跟著 aria-pressed 走 */
${CHIP_RULES}`,
    js: CHIP_JS,
  },
  observe: [
    { check: 'role', selector: '.chip', role: 'button', every: true, label: `七個籌碼的角色都是 button${SIMPLE}` },
    { check: 'attr', selector: '.chip', name: 'aria-pressed', every: true, label: '七個籌碼都寫了 aria-pressed：它們是切換按鈕' },
    { check: 'box', selector: '.chip', measure: 'height', value: 44, op: 'min', every: true, label: '七個籌碼都至少 44px 高（--chip-min-height）' },
    { check: 'contrast', category: 'A', selector: '.chip', every: true, label: '七個籌碼的文字都達到 WCAG AA（1.4.3），三種底色上都是' },
    { do: 'key', selector: '#chip-fruit', key: ' ' },
    { check: 'attr', selector: '#chip-fruit', name: 'aria-pressed', value: 'true', label: '在「果香」上按空白鍵，aria-pressed 變成 true' },
    { check: 'style', selector: '#chip-fruit', property: 'background-color', value: '#1e5bb8', label: '選取的藍底是跟著 aria-pressed 出現的，不必另外加 class' },
    { check: 'name', selector: '#chip-fruit', text: '果香', label: `選取之後，名稱仍然是「果香」${SIMPLE}` },
    { check: 'focus', selector: '#chip-fruit', label: '切換之後，焦點留在原來的籌碼上' },
    { do: 'state', selector: '#chip-novel', state: 'focus-visible' },
    { check: 'style', selector: '#chip-novel', property: 'outline-style', value: 'solid', label: '鍵盤焦點停在籌碼上時，出現實線的焦點外框' },
  ],
};

// ---- the dialog's focus (example) --------------------------------------------------------------------------------------
const DIALOG_HTML = `<h1 id="list-title" tabindex="-1">我的收藏</h1>
<p class="status" role="status"></p>
<ul class="list">
  <li><span class="book">《海風的筆記》</span><button class="btn remove" id="remove-sea" type="button" aria-label="移除《海風的筆記》">移除</button></li>
  <li><span class="book">《燈塔看守人》</span><button class="btn remove" id="remove-light" type="button" aria-label="移除《燈塔看守人》">移除</button></li>
</ul>

<!-- 潮汐的對話框：標題、內文、動作三個插槽 -->
<dialog class="tide-dialog" id="ask" aria-labelledby="ask-title">
  <h2 id="ask-title">移除這本書？</h2>
  <p>移除之後，要再收藏一次才會回到清單。</p>
  <div class="actions">
    <button class="btn" id="keep" type="button">保留</button>
    <button class="btn btn--main" id="confirm" type="button">移除收藏</button>
  </div>
</dialog>`;
const DIALOG_CSS = `body { margin: 0; padding: 16px; font-family: sans-serif; color: #1d2b42; background-color: #ffffff; }
h1 { margin: 0 0 12px; font-size: 20px; }
h2 { margin: 0 0 8px; font-size: 18px; }
.status { min-height: 24px; margin: 0 0 8px; line-height: 24px; }
.list { margin: 0; padding: 0; list-style-type: none; }
.list li { display: flex; align-items: center; justify-content: space-between; gap: 12px; padding: 8px 0; border-bottom: 1px solid #d5dbe3; }
.btn { min-height: 44px; padding: 0 16px; border: 2px solid #6b7280; border-radius: 6px; background-color: #ffffff; color: #1d2b42; font-family: inherit; font-size: 16px; cursor: pointer; }
.btn--main { border-color: #1e5bb8; background-color: #1e5bb8; color: #ffffff; }
.btn:focus-visible, h1:focus-visible { outline: 3px solid #174a96; outline-offset: 2px; }
.tide-dialog { max-width: 300px; padding: 16px; border: 1px solid #6b7280; border-radius: 8px; color: #1d2b42; }
.tide-dialog p { margin: 0 0 16px; line-height: 1.6; }
.tide-dialog::backdrop { background-color: rgba(29, 43, 66, 0.5); }
.actions { display: flex; flex-wrap: wrap; justify-content: flex-end; gap: 12px; }`;
const DIALOG_JS = `const dialog = document.getElementById('ask');

// ---- 元件：潮汐的對話框 ----
// showModal() 打開時把焦點移到對話框裡；關閉時，瀏覽器把焦點放回打開它的元素；Esc 也能關閉。
function openDialog() {
  dialog.returnValue = '';
  dialog.showModal();
}
document.getElementById('keep').addEventListener('click', () => dialog.close('keep'));
document.getElementById('confirm').addEventListener('click', () => dialog.close('remove'));

// ---- 頁面：我的收藏 ----
let row = null;
document.querySelectorAll('.remove').forEach((button) => {
  button.addEventListener('click', () => {
    row = button.closest('li');
    document.getElementById('ask-title').textContent = '移除' + row.querySelector('.book').textContent + '？';
    openDialog();
  });
});
dialog.addEventListener('close', () => {
  if (dialog.returnValue !== 'remove') return; // 沒有移除：元件已經把焦點放回去
  row.remove(); // 打開對話框的按鈕跟著這一列消失
  document.querySelector('.status').textContent = '已移除，還有 ' + document.querySelectorAll('.list li').length + ' 本收藏。';
  document.getElementById('list-title').focus(); // 只有頁面知道該去哪裡
});`;

const focusMoves: WebExample = {
  id: 'dsy07-focus', title: '對話框的焦點：元件做一半，頁面做一半',
  description: '島嶼書店的收藏清單。按「移除」會打開潮汐的對話框。第一次按 Esc 關掉它，看看焦點回到哪裡；第二次按「移除收藏」，整列連同剛才的按鈕都消失了，再看焦點去了哪裡。script.js 分成兩段：上半段是元件，下半段是頁面。',
  files: { html: DIALOG_HTML, css: DIALOG_CSS, js: DIALOG_JS },
  observe: [
    { do: 'click', selector: '#remove-sea' },
    { check: 'focus', selector: '#keep', label: '【元件】對話框打開，焦點移到裡面的第一個按鈕「保留」' },
    { check: 'name', selector: '#ask', text: '移除《海風的筆記》？', label: `【頁面】對話框的名稱來自標題，字由頁面填入${SIMPLE}` },
    { do: 'key', selector: '#keep', key: 'Escape' },
    { check: 'focus', selector: '#remove-sea', label: '【元件】按 Esc 關閉，焦點回到打開它的「移除」按鈕' },
    { do: 'click', selector: '#remove-sea' },
    { do: 'click', selector: '#confirm' },
    { check: 'count', selector: '.list li', count: 1, label: '按「移除收藏」：這一列消失，打開對話框的按鈕也不在了' },
    { check: 'focus', selector: '#list-title', label: '【頁面】頁面的指令稿把焦點移到標題「我的收藏」' },
  ],
};

// ---- exercise 1 (beginner): the Chip's contrast and size, on every surface ------------------------------------------
const CHIP_SHEET = page('篩選籌碼', `:root {
${PALETTE.replace(/^ {6}/gm, '  ')}
}
${LAYOUT}
/* 籌碼：三個頁面共用，讀元件 token */
${CHIP_RULES}`, THREE_PAGES);
const TEXT_OK = '七個籌碼的文字，在三種底色上都達到 WCAG AA（1.4.3）';
const BORDER_OK = '沒有選取的籌碼，外框和三種底色都至少 3:1（本課規範）';
const HEIGHT_OK = '七個籌碼都至少 44px 高（本課規範）';

const exChip = designExercise({
  id: 'dsy07-x-chip', title: '籌碼的對比與大小：改元件，三頁一起好',
  statement: '三個頁面用同一個籌碼，驗收時發現同樣的三個問題：字太淡、外框幾乎看不見、太矮不好按。問題在元件，所以只要改籌碼的三個元件 token，不必動任何一個頁面。籌碼的底色是透明的，會露出頁面的底色，所以檢查一次量七個籌碼，白色、沙色、淺青色的底上都要過關。潮汐的規格：文字達到 WCAG AA；沒有選取的籌碼，外框和底色至少 3:1；每個籌碼至少 44px 高。只要操作控制項，不需要寫 CSS。',
  hints: [
    '對比是兩個顏色之間的事：同一個灰，在白底上過關，在沙色底上不一定。',
    '先用最不利的底色來選：沙色與淺青色都比白色暗一點，深色的字與外框在上面的對比會比較低。',
    '文字要 4.5:1，外框只要 3:1，所以外框可以比文字淺一級。高度照規格選 44px 以上。',
  ],
  explanation: '參考解答：文字用 `--gray-600`（白底 7.52:1、沙色底 6.43:1、淺青底 6.62:1），外框用 `--gray-500`（白底 4.83:1、沙色底 4.13:1、淺青底 4.25:1），最小高度 44px。文字用 `--gray-900`、外框用 `--gray-600` 也都通過。這一題的陷阱是只在白底上檢查：`--gray-500` 當文字，白底有 4.83:1，到了沙色底只剩 4.13:1；`--gray-400` 當外框，白底 3.02:1 剛好過關，沙色底是 2.58:1。元件不知道自己會站在哪一種底色上，所以規格要寫明它支援哪些底色，並用最不利的那一個來驗收。三項要求的來源不同。文字 4.5:1 是 WCAG 1.4.3 的標準（A）。外框 3:1 是潮汐自己的規範（B）：WCAG 1.4.11 只要求辨認元件所必需的視覺資訊，籌碼有看得見的字，外框不一定要有；潮汐要求它看得清楚，是為了讓人看出哪裡可以按。44px 也是潮汐的規範（B）：WCAG 2.5.8（AA）的下限是 24×24px，44×44px 是 2.5.5（AAA）。三個 token 各改一次，三個頁面的七個籌碼都好了；以後的新頁面，只要底色在規格支援的範圍裡，放上籌碼就符合這三項。',
  fixed: { html: CHIP_SHEET },
  design: {
    mode: 'beginner',
    controls: [
      { id: 'text', label: '籌碼的文字（--chip-text）', target: { variable: '--chip-text' }, input: 'token',
        values: ['--gray-400', '--gray-500', '--gray-600', '--gray-900'], names: ['淺灰', '中灰', '深灰', '墨色'] },
      { id: 'border', label: '籌碼的外框（--chip-border）', target: { variable: '--chip-border' }, input: 'token',
        values: ['--gray-300', '--gray-400', '--gray-500', '--gray-600'], names: ['很淺的灰', '淺灰', '中灰', '深灰'] },
      { id: 'height', label: '籌碼的最小高度（--chip-min-height）', target: { variable: '--chip-min-height' }, input: 'scale', unit: 'px', values: [32, 36, 44, 48] },
    ],
    initial: { text: '--gray-500', border: '--gray-300', height: 32 },
  },
  solution: { text: '--gray-600', border: '--gray-500', height: 44 },
  steps: [
    { check: 'contrast', category: 'A', selector: '.chip', every: true, label: TEXT_OK },
    { check: 'contrast', category: 'B', selector: '.chip[aria-pressed="false"]', part: 'border', min: 3, every: true, label: BORDER_OK },
    { check: 'box', selector: '.chip', measure: 'height', value: 44, op: 'min', every: true, label: HEIGHT_OK },
  ],
  mistakes: [
    { state: { border: '--gray-500', height: 44 }, fails: TEXT_OK,
      why: '文字留在 `--gray-500`，因為書單的白底上有 4.83:1，看起來過關了；但同一個籌碼在沙色底上只有 4.13:1，淺青底上 4.25:1。要用最不利的底色來選。' },
    { state: { text: '--gray-600', border: '--gray-400', height: 44 }, fails: BORDER_OK,
      why: '外框選了 `--gray-400`：白底上 3.02:1 剛好過關，沙色底與淺青底分別只有 2.58:1 與 2.66:1。元件會放到每一種底色上，剛好及格的值很容易在別的頁面失守。' },
    { state: { text: '--gray-600', border: '--gray-500', height: 36 }, fails: HEIGHT_OK,
      why: '顏色都對了，高度只加到 36px：它已經超過 WCAG 2.5.8（AA）的 24px，卻沒有達到潮汐規格寫的 44px。規格訂得比標準高時，以規格為準。' },
  ],
});

// ---- exercise 2 (intermediate): a focus ring on every surface -------------------------------------------------------
const SURFACE_SHEET = page('焦點外框與表面', `:root {
${PALETTE.replace(/^ {6}/gm, '  ')}
  /* 籌碼的元件 token（--color-focus 由面板設定） */
  --chip-text: var(--gray-900);
  --chip-border: var(--gray-500);
  --chip-min-height: 44px;
}
/* 深色表面：籌碼的文字與外框換成白色 */
[data-surface="dark"] { --chip-text: var(--gray-0); --chip-border: var(--gray-0); color: var(--gray-0); }
${LAYOUT}
.screen--brand { background-color: #1e5bb8; }
.screen--foot { background-color: #1d2b42; }
.screen--season { background-color: #0f766e; }
/* 籌碼：焦點外框讀 --chip-ring */
.chip { box-sizing: border-box; min-height: var(--chip-min-height); padding: 0 16px; border: 2px solid var(--chip-border); border-radius: 24px; background-color: transparent; color: var(--chip-text); font-family: inherit; font-size: 16px; line-height: 24px; cursor: pointer; }
.chip[aria-pressed="true"] { background-color: var(--chip-border); color: var(--gray-0); }
[data-surface="dark"] .chip[aria-pressed="true"] { color: var(--gray-900); }
.chip:focus-visible { outline: var(--chip-ring-width) solid var(--chip-ring); outline-offset: 2px; }`, `<h1>籌碼的焦點外框，四種表面</h1>
<section class="screen">
  <h2>書單：白色底</h2>
  <div class="filters" role="group" aria-label="依類別篩選書單">
    <button class="chip" id="c-list" type="button" aria-pressed="false">小說</button>
    <button class="chip" type="button" aria-pressed="false">自然</button>
  </div>
</section>
<section class="screen screen--brand" data-surface="dark">
  <h2>首頁橫幅：品牌藍底</h2>
  <div class="filters" role="group" aria-label="篩選橫幅的活動">
    <button class="chip" id="c-brand" type="button" aria-pressed="false">本週</button>
    <button class="chip" type="button" aria-pressed="false">本月</button>
  </div>
</section>
<section class="screen screen--foot" data-surface="dark">
  <h2>頁尾：深藍底</h2>
  <div class="filters" role="group" aria-label="篩選門市">
    <button class="chip" id="c-foot" type="button" aria-pressed="false">北部門市</button>
    <button class="chip" type="button" aria-pressed="false">南部門市</button>
  </div>
</section>
<section class="screen screen--season" data-surface="dark">
  <h2>島嶼咖啡：新的青綠橫幅</h2>
  <div class="filters" role="group" aria-label="篩選季節飲品">
    <button class="chip" id="c-season" type="button" aria-pressed="false">冰飲</button>
    <button class="chip" type="button" aria-pressed="false">熱飲</button>
  </div>
</section>`);
const ON_LIST = '白色底：焦點外框和底色至少 3:1（WCAG 1.4.11）';
const ON_BRAND = '品牌藍橫幅：焦點外框和底色至少 3:1（WCAG 1.4.11）';
const ON_FOOT = '深藍頁尾：焦點外框和底色至少 3:1（WCAG 1.4.11）';
const ON_SEASON = '青綠橫幅：焦點外框和底色至少 3:1（WCAG 1.4.11）';
const RING_WIDTH = '四個籌碼的焦點外框都至少 2px 粗（本課規範）';

const exSurface = designExercise({
  id: 'dsy07-x-surface', title: '焦點外框：每一種表面都看得見',
  statement: '籌碼的焦點外框寫死了深藍色。在白色的書單上很清楚；放到品牌藍的首頁橫幅、深藍的頁尾，鍵盤使用者就看不到焦點停在哪裡。島嶼咖啡這個月又多了一條青綠色的橫幅，那一頁的團隊只在區塊標上 `data-surface="dark"`，沒有替焦點寫任何樣式。用四個控制項，讓籌碼在四種表面都看得到焦點外框：外框讀哪一個顏色、一般表面的焦點色、深色表面（`[data-surface="dark"]`）的焦點色，以及外框的粗細。潮汐的規格：焦點外框至少 2px，和背後的底色至少 3:1。在預覽上方的狀態切換器選「鍵盤焦點」，就能看到外框。只要操作控制項，不需要寫 CSS。',
  hints: [
    '只要籌碼的外框還寫死一個基礎色，改另外兩個焦點色都不會有作用：先讓它讀語意 token。',
    '三個深色表面的顏色不同，卻共用同一條 `[data-surface="dark"]` 規則：選一個在三種深色底上都過關的顏色。品牌藍與青綠比深藍頁尾亮，比較難過關。',
    '四項顏色都過關之後，還有一項檢查：1px 的外框太細。',
  ],
  explanation: '參考解答：籌碼的外框讀 `--color-focus`，一般表面的焦點色是 `--blue-800`（白底 8.54:1），深色表面換成 `--blue-300`（品牌藍 3.66:1、深藍頁尾 8.04:1、青綠 3.09:1），粗細 3px。深色表面用白色也會通過。UI12 用過一個折衷的中藍，讓外框在白底與深藍底上都看得見；這裡行不通，因為品牌藍橫幅本身就是中等明度的藍，`--blue-500` 和它只有 1.76:1，而面板裡沒有一個顏色能同時在白底與品牌藍上過關。所以要把「焦點是什麼顏色」交給表面決定。三方各做一件事：元件的外框讀語意 token `--color-focus`，不寫死顏色；設計系統為深色表面覆寫這個 token；頁面替深色的區塊標上 `data-surface="dark"`。青綠橫幅就是證據：那一頁的團隊沒有寫任何焦點樣式，標上屬性就自動符合。反過來說，如果頁面忘了標，元件無從知道自己站在深色上，這一項要由頁面負責。產生的 CSS 裡，`--chip-ring` 宣告在 `.chip` 上而不是 `:root`，外框才會跟著所在的區塊改變（DSY04 的陷阱）。檢查用強制的鍵盤焦點來量。3:1 是 WCAG 1.4.11 的標準（A），焦點外框是看出焦點在哪裡所必需的視覺資訊；2px 是潮汐自己的規範（B）。DSY05 把 3:1 和 2px 一起列為本課規範，量的是同一件事。',
  fixed: { html: SURFACE_SHEET },
  design: {
    mode: 'intermediate',
    controls: [
      { id: 'ring', label: '籌碼的焦點外框讀哪個顏色（--chip-ring）', target: { selector: '.chip', property: '--chip-ring' }, input: 'token',
        values: ['--blue-800', '--blue-500', '--blue-300', '--color-focus'], names: ['寫死：深藍', '寫死：中藍', '寫死：淺藍', '語意 token：焦點色'] },
      { id: 'focus-base', label: '一般表面的焦點色（--color-focus）', target: { variable: '--color-focus' }, input: 'token',
        values: ['--blue-800', '--blue-500', '--blue-300'], names: ['深藍', '中藍', '淺藍'] },
      { id: 'focus-dark', label: '深色表面的焦點色（--color-focus）', target: { selector: '[data-surface="dark"]', property: '--color-focus' }, input: 'token',
        values: ['--blue-800', '--blue-500', '--blue-300', '--gray-0'], names: ['深藍', '中藍', '淺藍', '白色'] },
      { id: 'ring-width', label: '焦點外框的粗細（--chip-ring-width）', target: { selector: '.chip', property: '--chip-ring-width' }, input: 'scale', unit: 'px', values: [1, 2, 3] },
    ],
    initial: { ring: '--blue-800', 'focus-base': '--blue-800', 'focus-dark': '--blue-800', 'ring-width': 1 },
  },
  solution: { ring: '--color-focus', 'focus-dark': '--blue-300', 'ring-width': 3 },
  steps: [
    { do: 'state', selector: '#c-list', state: 'focus-visible' },
    { do: 'state', selector: '#c-brand', state: 'focus-visible' },
    { do: 'state', selector: '#c-foot', state: 'focus-visible' },
    { do: 'state', selector: '#c-season', state: 'focus-visible' },
    { check: 'contrast', category: 'A', selector: '#c-list', part: 'outline', label: ON_LIST },
    { check: 'contrast', category: 'A', selector: '#c-brand', part: 'outline', label: ON_BRAND },
    { check: 'contrast', category: 'A', selector: '#c-foot', part: 'outline', label: ON_FOOT },
    { check: 'contrast', category: 'A', selector: '#c-season', part: 'outline', label: ON_SEASON },
    { check: 'style', selector: '#c-list, #c-brand, #c-foot, #c-season', property: 'outline-width', value: ['2px', '3px'], every: true, label: RING_WIDTH },
  ],
  states: [
    { selector: '#c-list', label: '白色底' }, { selector: '#c-brand', label: '品牌藍橫幅' },
    { selector: '#c-foot', label: '深藍頁尾' }, { selector: '#c-season', label: '青綠橫幅' },
  ],
  mistakes: [
    { state: { 'focus-dark': '--blue-300', 'ring-width': 3 }, fails: ON_BRAND,
      why: '替深色表面準備了淺藍的焦點色，籌碼卻還寫死 `--blue-800`，沒有人讀 `--color-focus`。token 準備好了，元件也要去讀，覆寫才會到達籌碼。' },
    { state: { ring: '--blue-300', 'focus-dark': '--blue-300', 'ring-width': 3 }, fails: ON_LIST,
      why: '把籌碼的外框直接改成淺藍：三個深色表面都看得見了，白色的書單上卻只剩 1.76:1。換一個寫死的顏色，只是把看不見的地方換到另一頁。' },
    { state: { ring: '--color-focus', 'focus-base': '--blue-500', 'focus-dark': '--blue-500', 'ring-width': 3 }, fails: ON_BRAND,
      why: '沿用 UI12 的折衷：中藍在白底（3.67:1）與深藍頁尾（3.86:1）都過關。但品牌藍橫幅的底色和它太接近，只有 1.76:1。深色表面不只一種，要用最不利的那一種檢查。' },
    { state: { ring: '--color-focus', 'focus-dark': '--blue-300' }, fails: RING_WIDTH,
      why: '四種表面的顏色都對了，外框卻只有 1px：和籌碼 2px 的外框擺在一起，很難注意到多了一圈細線。潮汐的規格是至少 2px。' },
  ],
});

// ---- exercise 3 (advanced): the markup contract ---------------------------------------------------------------------
const MENU_CSS = `body { margin: 0; padding: 16px; font-family: sans-serif; color: #1d2b42; background-color: #ffffff; }
h1 { margin: 0 0 12px; font-size: 20px; }
.lead { margin: 0 0 8px; }
.filters { display: flex; flex-wrap: wrap; gap: 12px; margin: 0 0 16px; }

/* 潮汐的籌碼：選取的樣子跟著 aria-pressed 走 */
.chip { box-sizing: border-box; display: inline-flex; align-items: center; min-height: 44px; padding: 0 16px; border: 2px solid #6b7280; border-radius: 24px; background-color: #ffffff; color: #4a5568; font-family: inherit; font-size: 16px; text-decoration-line: none; cursor: pointer; }
.chip[aria-pressed="true"] { border-color: #1e5bb8; background-color: #1e5bb8; color: #ffffff; }

/* 潮汐的展開鈕：展開的樣子跟著 aria-expanded 走 */
.disclosure { min-height: 44px; padding: 0 16px; border: 2px solid #6b7280; border-radius: 6px; background-color: #ffffff; color: #1d2b42; font-family: inherit; font-size: 16px; cursor: pointer; }
.disclosure[aria-expanded="true"] { border-bottom-color: #1e5bb8; background-color: #e8f0fb; }
.chip:focus-visible, .disclosure:focus-visible { outline: 3px solid #174a96; outline-offset: 2px; }
.more { margin: 12px 0 0; padding: 4px 16px; border-radius: 6px; background-color: #f2f4f7; }`;
const MENU_JS = `${CHIP_JS}
// 潮汐的展開鈕：切換 aria-expanded，並顯示或收起 aria-controls 指的那一塊內容
document.querySelectorAll('.disclosure').forEach((button) => {
  const content = document.getElementById(button.getAttribute('aria-controls'));
  button.addEventListener('click', () => {
    if (!content || !button.hasAttribute('aria-expanded')) return; // 標記沒有寫齊，元件不知道要展開什麼
    const open = button.getAttribute('aria-expanded') !== 'true';
    button.setAttribute('aria-expanded', String(open));
    content.hidden = !open;
  });
});`;

/** The menu's fragment: the group's attribute, the two chips, and the disclosure's attributes. */
const menu = (group: string, fruit: string, nut: string, more: string) => `<h1>島嶼咖啡：菜單</h1>
<p class="lead" id="flavor-title">依口味篩選</p>
<div class="filters" id="flavors" role="group"${group}>
  ${fruit}
  ${nut}
</div>
<button class="disclosure" id="more" type="button"${more}>更多篩選</button>
<div class="more" id="more-panel" hidden>
  <p>烘焙程度：淺焙、中焙、深焙</p>
</div>`;
const chip = (id: string, text: string, attrs: string) => `<button class="chip" id="${id}" type="button"${attrs}>${text}</button>`;
const GROUPED = ' aria-labelledby="flavor-title"';
const FRUIT = chip('chip-fruit', '果香', ' aria-pressed="true"'), NUT = chip('chip-nut', '堅果', ' aria-pressed="false"');
const MORE = ' aria-expanded="false" aria-controls="more-panel"';

const GROUP_NAME = `這一組籌碼有群組名稱「依口味篩選」${SIMPLE}`;
const FRUIT_ON = '一打開頁面，「果香」是已選取（aria-pressed="true"）';
const NUT_OFF = '一打開頁面，「堅果」是沒有選取（aria-pressed="false"）';
const MORE_SHUT = '內容還收著時，「更多篩選」的 aria-expanded 是 "false"';
const MORE_PLAIN = '「更多篩選」沒有 aria-pressed：它展開內容，不是切換選項';
const NUT_KEY = '在「堅果」上按空白鍵，aria-pressed 變成 "true"';
const NUT_NAME = `選取之後，「堅果」的名稱仍然是「堅果」${SIMPLE}`;
const MORE_OPEN = '在「更多篩選」上按 Enter，aria-expanded 變成 "true"';
const MORE_SHOWN = '展開之後，「烘焙程度」那一塊內容看得到了';

const exMarkup: WebExercise = {
  id: 'dsy07-x-markup', title: '標記契約：頁面寫對屬性，元件才幫得上忙',
  statement: '島嶼咖啡的菜單換上新版的潮汐元件，HTML 卻還是舊的寫法：籌碼靠一個新版已經沒有的 class（`is-on`）表示選取，「更多篩選」寫成了切換按鈕。樣式與指令稿是元件的檔案，不能改；指令稿只會切換標記裡已經寫好的狀態，不會替頁面補上。請依潮汐的規格修改 HTML：一、一組籌碼要有群組名稱，這一組用畫面上的「依口味篩選」。二、籌碼是原生按鈕，名稱就是看得見的字，用 `aria-pressed` 寫出初始狀態；打開菜單時「果香」已選取，「堅果」沒有。三、展開鈕是原生按鈕，用 `aria-expanded` 寫出內容現在是展開還是收起，用 `aria-controls` 寫它控制的那一塊內容的 `id`，不寫 `aria-pressed`。',
  hints: [
    '群組名稱可以寫 `aria-label="依口味篩選"`，也可以用 `aria-labelledby` 指向畫面上已經有的那一行字（它的 `id` 是 `flavor-title`）。',
    '`aria-pressed` 的兩個值都要寫出來：沒選取是 `aria-pressed="false"`，不是省略。省略時，它就只是一個普通的按鈕。',
    '「更多篩選」控制的內容是 `id="more-panel"`，現在帶著 `hidden`，也就是收起來的；`aria-expanded` 要和這個事實一致。',
  ],
  explanation: '參考解答：群組加上 `aria-labelledby="flavor-title"`；「果香」寫 `aria-pressed="true"`、「堅果」寫 `aria-pressed="false"`，拿掉 `is-on`；「更多篩選」拿掉 `aria-pressed`，改寫 `aria-expanded="false"` 與 `aria-controls="more-panel"`。元件的樣式跟著屬性走，所以「果香」一寫上 `aria-pressed="true"`，藍底就出現了：看得見的狀態和念得出的狀態是同一個來源，不會一個對、一個錯。舊的寫法靠 class 換顏色，畫面看起來選取了，螢幕閱讀器卻不知道，這種錯只看畫面不會有人發現。兩個屬性的意思不同：`aria-pressed` 說這個按鈕本身是按下還是沒按下，`aria-expanded` 說它控制的內容展開了沒有。W3C 的 ARIA 實作指引（ARIA Authoring Practices）裡，展開鈕的 `aria-controls` 是可選的；潮汐把它列為必填，因為元件的指令稿靠它找到內容。群組名稱、初始狀態、內容的 `id` 都和這一頁有關，元件猜不到，所以寫在規格裡，由頁面負責。名稱與角色的檢查是本站簡化的規則；真正上線前，還要用鍵盤與螢幕閱讀器走一遍。',
  fixed: { css: MENU_CSS, js: MENU_JS },
  starter: { html: menu('', chip('chip-fruit', '果香', '').replace('class="chip"', 'class="chip is-on"'), chip('chip-nut', '堅果', ''), ' aria-pressed="false"') },
  solution: { html: menu(GROUPED, FRUIT, NUT, MORE) },
  steps: [
    { check: 'name', selector: '#flavors', text: '依口味篩選', label: GROUP_NAME },
    { check: 'role', selector: '.chip', role: 'button', every: true, label: '每個籌碼的角色都是 button（本站簡化的規則）' },
    { check: 'attr', selector: '#chip-fruit', name: 'aria-pressed', value: 'true', label: FRUIT_ON },
    { check: 'attr', selector: '#chip-nut', name: 'aria-pressed', value: 'false', label: NUT_OFF },
    { check: 'attr', selector: '#more', name: 'aria-expanded', value: 'false', label: MORE_SHUT },
    { check: 'attr', selector: '#more', name: 'aria-pressed', match: 'absent', label: MORE_PLAIN },
    { do: 'key', selector: '#chip-nut', key: ' ' },
    { check: 'attr', selector: '#chip-nut', name: 'aria-pressed', value: 'true', label: NUT_KEY },
    { check: 'name', selector: '#chip-nut', text: '堅果', label: NUT_NAME },
    { do: 'key', selector: '#more', key: 'Enter' },
    { check: 'attr', selector: '#more', name: 'aria-expanded', value: 'true', label: MORE_OPEN },
    { check: 'attr', selector: '#more-panel', name: 'hidden', match: 'absent', label: MORE_SHOWN },
  ],
  mistakes: [
    { files: { html: menu(GROUPED, chip('chip-fruit', '果香', ' aria-expanded="true"'), chip('chip-nut', '堅果', ' aria-expanded="false"'), MORE) }, fails: FRUIT_ON,
      why: '籌碼也用了 `aria-expanded`：螢幕閱讀器的使用者會以為按下去會展開一塊內容。籌碼切換的是自己選取或沒選取，用的是 `aria-pressed`；寫錯屬性，元件也不會替它換上選取的樣子。' },
    { files: { html: menu(GROUPED, FRUIT, chip('chip-nut', '堅果', ' aria-pressed="false" aria-label="堅果，未選取"'), MORE) }, fails: NUT_NAME,
      why: '把狀態寫進名稱：一開始是對的，選取之後名稱仍然說「未選取」，和 `aria-pressed="true"` 互相矛盾。名稱只說它是什麼，狀態交給 `aria-pressed`，元件才能替你更新。' },
    { files: { html: menu(GROUPED, FRUIT, '<a class="chip" id="chip-nut" href="#flavors" role="button" aria-pressed="false">堅果</a>', MORE) }, fails: NUT_KEY,
      why: '用連結假裝成按鈕：看起來一樣，角色也說自己是 button，但連結只回應 Enter。使用者聽到「按鈕」就會按空白鍵，結果沒有反應。原生的 `<button>` 兩個鍵都有。' },
    { files: { html: menu(GROUPED, FRUIT, NUT, ' aria-expanded="true" aria-controls="more-panel"') }, fails: MORE_SHUT,
      why: '以為 `aria-expanded="true"` 是「可以展開」的意思。它說的是「現在已經展開」，內容卻還收著；按下去之後，元件把它切換成 `false`，從此每一次都說反話。' },
    { files: { html: menu(GROUPED, FRUIT, NUT, ' aria-expanded="false"') }, fails: MORE_OPEN,
      why: '少了 `aria-controls`。在 ARIA 裡它是可選的，但潮汐的元件靠它找到要展開的內容；規格列為必填的屬性沒有寫，按下去就什麼也不會發生。' },
  ],
  design: { mode: 'advanced', edit: 'html' },
};

// ---- case analysis ----------------------------------------------------------------------------------------------------
const draft: CaseScenario = {
  id: 'dsy07-draft', title: '規格草稿的十句話',
  description: '潮汐的設計小組替籌碼、展開鈕、圖示按鈕與對話框寫無障礙規格，草稿有十句話。審稿時要問兩件事：照著做，對使用者有沒有幫助？兩個人照著檢查，會不會得到一樣的結果？',
  cards: [
    { id: 'd-toggle', text: '在籌碼上按 Enter 或空白鍵，`aria-pressed` 在 `false` 與 `true` 之間切換。' },
    { id: 'd-friendly', text: '籌碼要讓每一位使用者都用得舒服，包括使用螢幕閱讀器的人。' },
    { id: 'd-rename', text: '籌碼選取之後，名稱從「小說」改成「取消小說」，`aria-pressed` 同時變成 `true`。' },
    { id: 'd-ring', text: '鍵盤焦點停在籌碼上時，出現至少 2px 的實線外框，和背後的底色至少 3:1。' },
    { id: 'd-visible', text: '鍵盤焦點要夠明顯，但不要太突兀。' },
    { id: 'd-label', text: '圖示按鈕的 `label` 是必填屬性，元件把它寫進 `aria-label`；沒有填時，開發用的主控台會出現錯誤訊息。' },
    { id: 'd-tag', text: '「新品」標籤雖然只是文字、不能按，也要加上 `tabindex="0"`，讓鍵盤使用者停得到。' },
    { id: 'd-standard', text: '所有元件的對比都要符合無障礙標準。' },
    { id: 'd-expanded', text: '展開鈕的 `aria-expanded` 一律寫 `true`，表示它可以展開。' },
    { id: 'd-return', text: '對話框關閉時，焦點回到打開它的元素；那個元素已經不在頁面上時，移到頁面指定的元素。' },
  ],
};
const DRAFT_ANSWER: Record<string, string> = {
  'd-toggle': 'ready', 'd-friendly': 'vague', 'd-rename': 'wrong', 'd-ring': 'ready', 'd-visible': 'vague',
  'd-label': 'ready', 'd-tag': 'wrong', 'd-standard': 'vague', 'd-expanded': 'wrong', 'd-return': 'ready',
};

const owner: CaseScenario = {
  id: 'dsy07-owner', title: '評審會議記下的十條要求',
  description: '潮汐的元件團隊和書店、咖啡的頁面團隊開會，把無障礙的要求一條一條寫下來，準備決定誰來做、誰來驗收。',
  cards: [
    { id: 'w-native', text: '籌碼用原生的 `<button>` 做：Tab 走得到，Enter 與空白鍵都能切換。' },
    { id: 'w-toggle', text: '籌碼被按下之後，`aria-pressed` 改成相反的值，選取的樣子跟著換。' },
    { id: 'w-height', text: '每個籌碼至少 44px 高。' },
    { id: 'w-dialog', text: '對話框打開時焦點移到裡面，按 Esc 會關閉，關閉後焦點回到打開它的按鈕。' },
    { id: 'w-heading', text: '篩選區塊上方的標題用 h2 還是 h3，看它放在這一頁的哪一節底下。' },
    { id: 'w-order', text: '書籍頁的 Tab 順序是書名、加入購物車、書評，和閱讀的順序一致。' },
    { id: 'w-gone', text: '在收藏頁移除一本書之後，整列連同打開對話框的按鈕都消失了：焦點移到清單的標題「我的收藏」。' },
    { id: 'w-label', text: '圖示按鈕念得出名稱：沒有填 `label` 就不能用；收藏頁的這一顆填的是「移除《海風的筆記》」。' },
    { id: 'w-surface', text: '焦點外框在深色橫幅上看得清楚：深色表面有自己的焦點色；放在橫幅裡時，橫幅那一塊要標上 `data-surface="dark"`。' },
    { id: 'w-initial', text: '打開書單時「小說」已經是選取的：`aria-pressed="true"` 寫在書單的 HTML 裡，藍底由籌碼的樣式依這個屬性畫出來。' },
  ],
};
const OWNER_ANSWER: Record<string, string> = {
  'w-native': 'component', 'w-toggle': 'component', 'w-height': 'component', 'w-dialog': 'component',
  'w-heading': 'page', 'w-order': 'page', 'w-gone': 'page',
  'w-label': 'both', 'w-surface': 'both', 'w-initial': 'both',
};

const record: CaseScenario = {
  id: 'dsy07-record', title: '潮汐 2.1 的驗收紀錄',
  description: '四個元件上線前的驗收。第一張表是潮汐的驗收標準，第二張表是測試時記下來的事實，沒有寫判斷。數字是示意的，對比是和最不利的底色量的。',
  tables: [
    {
      id: 'criteria', title: '驗收標準', head: ['項目', '通過的條件', '什麼時候不適用'],
      rows: [
        ['名稱與角色', '角色是 button，名稱說得出它是什麼', '元件不能操作，只是文字'],
        ['狀態', '狀態屬性和畫面一致，按下去會跟著改變', '元件沒有兩種狀態可以切換'],
        ['鍵盤', 'Tab 走得到，Enter 與空白鍵都有反應', '元件不能操作，只是文字'],
        ['對比', '文字至少 4.5:1，圖示至少 3:1；能操作的元件，焦點外框也至少 3:1', '每個元件都適用'],
      ],
    },
    {
      id: 'facts', title: '測試紀錄', head: ['元件', '名稱與角色', '狀態', '鍵盤', '對比'],
      rows: [
        ['籌碼「小說」', 'button，名稱「小說」', '按下去 aria-pressed 從 false 變 true，藍底出現', 'Tab 停得到，Enter 與空白鍵都能切換', '文字 6.43:1，焦點外框 1.56:1'],
        ['展開鈕「更多篩選」', 'button，名稱「更多篩選」', '按下去內容出現了，aria-expanded 還是 false', 'Tab 停得到，Enter 與空白鍵都能展開', '文字 12.15:1，焦點外框 8.04:1'],
        ['圖示按鈕（垃圾桶）', 'button，名稱是空的', '按一次就移除，沒有切換', 'Tab 停得到，Enter 與空白鍵都能移除', '圖示 4.83:1，焦點外框 8.54:1'],
        ['標籤「新品」', '一段文字，不能按', '永遠是「新品」，不會變', 'Tab 不會停在上面', '文字 3.67:1，沒有焦點'],
      ],
    },
  ],
};
const RECORD_REFERENCE: Record<string, string> = {
  'chip|name': 'pass', 'chip|state': 'pass', 'chip|keyboard': 'pass', 'chip|contrast': 'fix',
  'more|name': 'pass', 'more|state': 'fix', 'more|keyboard': 'pass', 'more|contrast': 'pass',
  'icon|name': 'fix', 'icon|state': 'na', 'icon|keyboard': 'pass', 'icon|contrast': 'pass',
  'tag|name': 'na', 'tag|state': 'na', 'tag|keyboard': 'na', 'tag|contrast': 'fix',
};

const caseExercises: CaseExercise[] = [
  {
    id: 'dsy07-x-spec', kind: 'classify', scenario: 'dsy07-draft', title: '十句規格，哪些可以拿來驗收',
    statement: '把草稿的十句話分成三類。可以驗收：照著做對使用者有幫助，而且兩個人照著檢查會得到一樣的結果。太模糊：方向沒有錯，但沒說要檢查什麼，兩個人會有不同的答案。做法有誤：說得很清楚，照著做卻會讓使用鍵盤或螢幕閱讀器的人得到錯的訊息，或多走冤枉路。',
    items: ['d-toggle', 'd-friendly', 'd-rename', 'd-ring', 'd-visible', 'd-label', 'd-tag', 'd-standard', 'd-expanded', 'd-return'],
    categories: [{ id: 'ready', label: '可以驗收' }, { id: 'vague', label: '太模糊' }, { id: 'wrong', label: '做法有誤' }],
    answer: DRAFT_ANSWER,
    hints: [
      '先找說不出「怎麼檢查」的句子：你會按哪一個鍵、看哪一個屬性、量哪兩個顏色？說不出來的就是太模糊。',
      '其餘的句子，想像螢幕閱讀器念出來的樣子：「取消小說，已按下」是什麼意思？',
      '焦點應該停在可以操作的東西上。停在一段不能按的文字上，使用者能做什麼？',
    ],
    explanation: '可以驗收的四句都說出要做什麼、看什麼：按哪個鍵、哪個屬性怎麼變；外框多粗、對比多少；哪個屬性必填、沒填會怎樣；焦點回到哪裡，以及回不去時怎麼辦。太模糊的三句方向都對，卻沒辦法檢查：「用得舒服」「夠明顯」每個人的答案不同，「符合無障礙標準」沒說是哪一條、量哪兩個顏色、幾比一。把它們改寫成可以驗收的句子，就是寫規格的工作，例如「鍵盤焦點要夠明顯」改成草稿裡那句 2px 與 3:1。做法有誤的三句特別危險，因為它們寫得很清楚，大家會照做。名稱改成「取消小說」又同時 `aria-pressed="true"`，聽起來像「取消」這件事已經按下；ARIA 實作指引建議，用了 `aria-pressed`，名稱就不要跟著狀態改。`aria-expanded="true"` 的意思是「現在已經展開」，不是「可以展開」。不能操作的文字放進 Tab 順序，鍵盤使用者要多停一站卻無事可做；螢幕閱讀器讀頁面時本來就會讀到它。',
    mistakes: [
      { answer: { ...DRAFT_ANSWER, 'd-standard': 'ready' }, rule: 'classify.category',
        why: '看到「標準」兩個字就以為可以驗收。WCAG 有好幾條和對比有關，文字、外框、圖示的要求都不同；沒說哪一條、量哪兩個顏色，兩個人檢查的就不是同一件事。' },
      { answer: { ...DRAFT_ANSWER, 'd-rename': 'ready', 'd-expanded': 'ready' }, rule: 'classify.category',
        why: '這兩句寫得很明確，也檢查得出來，但照著做會說錯話：「取消小說，已按下」自相矛盾；內容還收著，`aria-expanded` 卻說已經展開。可以檢查之外，還要先確定做法是對的。' },
      { answer: { ...DRAFT_ANSWER, 'd-tag': 'ready' }, rule: 'classify.category',
        why: '以為無障礙就是讓鍵盤停得到每一樣東西。Tab 是用來走到可以操作的元素，純文字不必停；停在上面卻什麼都不能做，反而讓人以為漏了什麼。' },
    ],
  },
  {
    id: 'dsy07-x-owner', kind: 'classify', scenario: 'dsy07-owner', title: '這一條由誰負責',
    statement: '把十條要求分給負責的人。元件負責：不管放在哪一頁，元件自己就做得到，頁面什麼都不用寫。頁面負責：答案要看這一頁的內容與安排，元件無從知道。兩邊都要：元件準備好做法，但頁面沒有提供某樣東西，這一條就不成立。',
    items: ['w-native', 'w-toggle', 'w-height', 'w-dialog', 'w-heading', 'w-order', 'w-gone', 'w-label', 'w-surface', 'w-initial'],
    categories: [{ id: 'component', label: '元件負責' }, { id: 'page', label: '頁面負責' }, { id: 'both', label: '兩邊都要' }],
    answer: OWNER_ANSWER,
    hints: [
      '問自己：換一個頁面，這一條的答案會不會變？不會變的，是元件自己的事。',
      '「h2 還是 h3」「先書名、再購物車」：元件有沒有辦法知道這些？',
      '同一張卡片裡，如果一半寫的是元件做的事、一半寫的是某一頁填的東西，就是兩邊都要。',
    ],
    explanation: '元件負責四條：原生按鈕與按鍵、切換 `aria-pressed`、44px 的高度、對話框的焦點進出。它們放到哪一頁都一樣，寫一次就到處成立，驗收也只要驗元件。頁面負責三條：標題是第幾級、整頁的 Tab 順序、按鈕消失之後焦點去哪裡。它們的答案都在頁面的內容裡，元件不管寫得多好都猜不到，所以每一頁都要自己檢查。兩邊都要的三條，是最容易漏掉的：圖示按鈕規定一定要填名稱，字卻要頁面想；元件準備了深色表面的焦點色，頁面沒標 `data-surface="dark"` 就用不到；選取的樣子由元件畫，一開始選了哪一個由頁面寫。這三條如果只寫在元件的規格裡，頁面團隊會以為「用了元件就沒事了」；所以規格要多寫一段「頁面要提供什麼」。',
    mistakes: [
      { answer: { ...OWNER_ANSWER, 'w-label': 'component', 'w-surface': 'component', 'w-initial': 'component' }, rule: 'classify.category',
        why: '以為用了元件，無障礙就全部處理好了。元件能規定 `label` 必填、能準備深色表面的焦點色、能依屬性畫出選取的樣子，卻不知道這一頁要填什麼字、是不是深色、一開始選了哪一個。' },
      { answer: { ...OWNER_ANSWER, 'w-heading': 'component' }, rule: 'classify.category',
        why: '把標題級別寫死在元件裡，例如一律 h3：放在 h1 正下方的頁面就會跳過 h2。級別要看它在這一頁的哪一節，元件只能讓頁面指定。' },
      { answer: { ...OWNER_ANSWER, 'w-dialog': 'page' }, rule: 'classify.category',
        why: '讓每一頁各自處理對話框的焦點，等於每一頁都要記得同樣的三件事。打開時移進去、Esc 關閉、關閉後放回去，在哪一頁都一樣，正是該寫進元件的；頁面只處理放不回去的情況。' },
    ],
  },
  {
    id: 'dsy07-x-checklist', kind: 'matrix', scenario: 'dsy07-record', title: '填一張驗收清單',
    statement: '對照驗收標準與測試紀錄，替四個元件的四個項目填上「通過」「要修」或「不適用」，十六格都要填。',
    rows: [{ id: 'chip', label: '籌碼' }, { id: 'more', label: '展開鈕' }, { id: 'icon', label: '圖示按鈕' }, { id: 'tag', label: '標籤「新品」' }],
    columns: [{ id: 'name', label: '名稱與角色' }, { id: 'state', label: '狀態' }, { id: 'keyboard', label: '鍵盤' }, { id: 'contrast', label: '對比' }],
    values: [{ id: 'pass', label: '通過' }, { id: 'fix', label: '要修' }, { id: 'na', label: '不適用' }],
    rules: [
      { rule: 'count', label: '籌碼：通過的格數和紀錄一致', per: 'row', value: 'pass', min: 3, max: 3, lines: ['chip'] },
      { rule: 'cell', label: '籌碼：要修的項目和紀錄一致', row: 'chip', column: 'contrast', value: 'fix', must: true },
      { rule: 'count', label: '展開鈕：通過的格數和紀錄一致', per: 'row', value: 'pass', min: 3, max: 3, lines: ['more'] },
      { rule: 'cell', label: '展開鈕：要修的項目和紀錄一致', row: 'more', column: 'state', value: 'fix', must: true },
      { rule: 'count', label: '圖示按鈕：通過的格數和紀錄一致', per: 'row', value: 'pass', min: 2, max: 2, lines: ['icon'] },
      { rule: 'cell', label: '圖示按鈕：要修的項目和紀錄一致', row: 'icon', column: 'name', value: 'fix', must: true },
      { rule: 'cell', label: '圖示按鈕：不適用的項目符合標準', row: 'icon', column: 'state', value: 'na', must: true },
      { rule: 'count', label: '標籤：不適用的格數符合標準', per: 'row', value: 'na', min: 3, max: 3, lines: ['tag'] },
      { rule: 'cell', label: '標籤：要修的項目和紀錄一致', row: 'tag', column: 'contrast', value: 'fix', must: true },
    ],
    reference: RECORD_REFERENCE,
    hints: [
      '一列一列來。先看這個元件能不能操作：不能操作的，名稱與角色、狀態、鍵盤都不適用。',
      '狀態要看畫面和屬性是不是說同一件事：內容已經出現，屬性卻說還收著，算不算通過？',
      '對比一格裡有兩個數字，兩個都要達到各自的下限；文字是 4.5:1，焦點外框與圖示是 3:1。',
    ],
    explanation: '要修的有四格。籌碼的對比：文字 6.43:1 沒問題，焦點外框 1.56:1 沒達到 3:1；這正是第二個設計練習的情況，深色表面上沒有換焦點色。展開鈕的狀態：內容出現了，`aria-expanded` 還說 `false`，看得見的人和聽的人得到不同的答案。圖示按鈕的名稱：空的，螢幕閱讀器只會說「按鈕」。標籤的對比：3.67:1 達到 3:1，卻沒達到文字的 4.5:1。不適用的也有四格，它們不是漏做，而是有理由：圖示按鈕按一次就移除，沒有兩種狀態可以切換，硬加上 `aria-pressed` 反而說錯話；「新品」只是文字，不必有 button 的角色，也不該讓 Tab 停上去。把「不適用」寫進清單並附上理由，下一個人才不會以為這一格忘了檢查，或好心替它加上 `tabindex`。四格要修的，籌碼、展開鈕與標籤的三格回到元件修一次就好；圖示按鈕的名稱要兩邊一起：元件把 `label` 設成必填，用到它的頁面補上字。最後提醒：紀錄裡的「名稱」「狀態」可以用工具讀屬性得到，但念起來清不清楚，仍然要打開螢幕閱讀器聽。',
    mistakes: [
      { answer: { ...RECORD_REFERENCE, 'tag|name': 'fix', 'tag|state': 'pass', 'tag|keyboard': 'fix' }, rule: 'matrix.count',
        why: '把「Tab 停不到」「角色不是 button」當成標籤的缺點。它只是一段文字，不能操作：讓 Tab 停上去，鍵盤使用者要多按一次卻無事可做。這三項是不適用，不是要修。' },
      { answer: { ...RECORD_REFERENCE, 'chip|contrast': 'pass', 'tag|contrast': 'pass' }, rule: 'matrix.cell',
        why: '籌碼只看了文字的 6.43:1，漏了焦點外框的 1.56:1；標籤的 3.67:1 用了圖示與外框的 3:1 來比，但它是文字，下限是 4.5:1。一格有好幾個數字時，每一個都要對上自己的標準。' },
      { answer: { ...RECORD_REFERENCE, 'more|state': 'pass' }, rule: 'matrix.cell',
        why: '看到內容真的展開了，就判定狀態通過。畫面對了還不夠：`aria-expanded` 仍是 `false`，用聽的人會以為按下去沒有反應。' },
    ],
  },
];

// ---- the lesson -------------------------------------------------------------------------------------------------------
export const DSY07: LessonContent = {
  lessonId: 'DSY07',
  motivation: '島嶼書店的書單、本週選書，和島嶼咖啡的菜單，都用同一個篩選籌碼。上線前的無障礙檢查列出九個問題，其實只有三種，在三個頁面各出現一次：字和外框太淡、看不到鍵盤焦點停在哪裡、聽不出哪一個已經選取。三個團隊各修各的，下個月多了一個頁面，同樣的三個問題又回來了。這一課把這些要求搬進元件：替元件寫一份無障礙規格，說清楚它的角色與狀態、鍵盤行為、焦點管理與對比要求；用設計控制面板把對比與焦點外框做成 token；修好一段不合規格的 HTML；再分清楚哪些事元件自己做不到，要由頁面負責；最後用一張驗收清單逐項檢查。',
  sections: [
    {
      id: 'dsy07-once', title: '寫進元件一次，每一頁都有',
      blocks: [
        { type: 'p', text: '鍵盤與螢幕閱讀器的使用者怎麼操作一個畫面，IXD08 與 IXD09 已經帶你走過；對比怎麼算、焦點外框怎麼畫，是 UI10 與 UI12 的內容。這一課不重講做法，問的是另一個問題：這些要求應該寫在哪裡？' },
        { type: 'table', head: ['', '每一頁各自修', '寫進元件'], rows: [
          ['改一次要動幾個地方', '用到它的每一頁', '元件一個地方'],
          ['下個月多了一個頁面', '同樣的問題再出現一次', '放上元件，這幾項就符合'],
          ['誰要記得', '每一個團隊的每一個人', '維護元件的人'],
          ['怎麼驗收', '一頁一頁檢查', '先驗收元件，再檢查頁面負責的部分'],
        ] },
        { type: 'p', text: '這正是設計系統最划算的地方：把要求做進元件，用到它的人就算不懂無障礙，也會得到其中的大部分。島嶼書店的篩選籌碼（chip）是一種切換按鈕，IXD01 叫它「篩選標籤」。下面三個頁面用的是同一個籌碼，按按看，再改用鍵盤試一次。' },
        { type: 'example', id: 'dsy07-contract' },
        { type: 'p', text: '三個頁面都沒有寫焦點外框、按鍵或對比，檢查卻全部成立，因為它們都來自籌碼。反過來也一樣：籌碼錯一個值，三個頁面會一起錯。第一個設計練習就是這個情況，問題出在元件，修一次三頁都好。所以元件的要求要寫成規格，並在上線前認真驗收一次。' },
      ],
    },
    {
      id: 'dsy07-spec', title: '元件無障礙規格：七個項目',
      blocks: [
        { type: 'p', text: '元件無障礙規格是元件規格（DSY06）裡的一段，把「要無障礙」這句話，拆成可以一項一項檢查的要求。下面是籌碼的規格。分成七項是本課的整理，不是標準條文；最右欄寫出每一項對應 WCAG 2.2 的哪一條。' },
        { type: 'table', head: ['項目', '要回答的問題', '籌碼的規格', '對應的 WCAG'], rows: [
          ['名稱', '螢幕閱讀器用什麼稱呼它', '按鈕上看得見的字，例如「小說」；選取前後不變', '4.1.2（A）、2.5.3（A）'],
          ['角色', '它是哪一種東西', '按鈕：原生的 `<button type="button">`', '4.1.2（A）'],
          ['狀態', '它現在怎麼樣', '選取是 `aria-pressed="true"`，沒選取是 `aria-pressed="false"`', '4.1.2（A）'],
          ['鍵盤', '不用滑鼠怎麼操作', 'Tab 走到它；Enter 與空白鍵都能切換', '2.1.1（A）'],
          ['焦點', '焦點看得到嗎，操作之後去哪裡', '3px 的外框；切換之後焦點留在籌碼上', '2.4.7（AA）、2.4.3（A）'],
          ['對比', '看得清楚嗎', '文字 4.5:1；外框與焦點外框 3:1', '1.4.3（AA）、1.4.11（AA）'],
          ['大小', '按得到嗎', '至少 44px 高', '2.5.8（AA）只要求 24×24px，44px 是潮汐訂的'],
        ] },
        { type: 'p', text: '名稱、角色與狀態合起來，就是這個元件的「朗讀行為」：螢幕閱讀器走到選取的籌碼，大致會念出「小說、切換按鈕、已按下」。實際的順序與用字，會因軟體、語言與設定而不同，所以規格寫的是這三個零件各是什麼，不是整句台詞；驗收時再用真的螢幕閱讀器聽一次。' },
        { type: 'p', text: '一句好的規格，要讓兩個人照著檢查，得到一樣的結果。「籌碼要對鍵盤友善」做不到，「按 Enter 或空白鍵，`aria-pressed` 會切換」做得到：它說出了按哪一個鍵、看哪一個屬性。個案練習的第一題，是潮汐規格草稿的十句話，裡面有寫得太模糊的，也有寫得很清楚、做法卻不對的。' },
        { type: 'example', id: 'dsy07-draft' },
      ],
    },
    {
      id: 'dsy07-state', title: '角色與狀態：讓樣子跟著屬性走',
      blocks: [
        { type: 'p', text: '角色盡量交給原生元素：`<button>` 自帶 button 的角色、Tab 的停留點，以及 Enter 與空白鍵。元件要多做的是狀態。潮汐有兩種按鈕帶著狀態，用的屬性不同，很容易混用：' },
        { type: 'table', head: ['元件', '狀態在說什麼', '屬性', '沒有寫的時候'], rows: [
          ['籌碼（切換按鈕）', '這個選項，現在是按下還是沒按下', '`aria-pressed`', '只是一個普通的按鈕，聽不出它可以切換'],
          ['展開鈕（disclosure）', '它控制的那一塊內容，現在展開了沒有', '`aria-expanded`', '聽不出按下去會展開一塊內容'],
        ] },
        { type: 'list', items: [
          '兩個值都要寫出來。沒選取是 `aria-pressed="false"`，不是省略；省略的意思是「這個按鈕沒有按下不按下的分別」。',
          '名稱不跟著狀態改。W3C 的 ARIA 實作指引（ARIA Authoring Practices）提醒，用了 `aria-pressed`，按鈕的名稱就不要變。想讓文字在「播放」與「暫停」之間換，也可以，但就不要再寫 `aria-pressed`：兩種做法選一種。',
          '屬性說的是現在，不是能力。`aria-expanded="true"` 是「現在展開著」，不是「可以展開」。',
        ] },
        { type: 'p', text: '怎麼讓頁面的人不會忘記寫？潮汐的做法是讓樣子跟著屬性走：籌碼的藍底寫在 `.chip[aria-pressed="true"]` 這條規則裡。頁面沒寫屬性，藍底就不會出現，用眼睛看的人馬上會發現。如果藍底是靠 class（例如舊版的 `is-on`），畫面看起來完全正確，螢幕閱讀器卻什麼也不知道，這種錯可以藏很久。' },
        { type: 'p', text: '這就是元件和頁面之間的標記契約：頁面把初始的屬性寫對，元件負責之後的切換與樣子。第三個練習（進階）要修的，是一段沒有守約的 HTML。元件的指令稿碰到沒有寫齊的標記，不會替你補，按下去就沒有反應。' },
        { type: 'callout', tone: 'note', title: 'aria-controls 是必要的嗎', text: '在 ARIA 實作指引裡，展開鈕的 `aria-controls` 是可選的。潮汐把它列為必填，是因為元件的指令稿要靠它找到內容。規格可以訂得比標準嚴格，但要說明哪一條是標準、哪一條是自己訂的。' },
      ],
    },
    {
      id: 'dsy07-contrast', title: '對比要求：元件會站在每一種底色上',
      blocks: [
        { type: 'p', text: '設計一個頁面時，底色是已知的；設計一個元件時，底色是未知的。籌碼的底色是透明的，今天站在白色的書單上，明天站在沙色的選書區塊上。同一個中灰（`#6b7280`）當文字，在白底上有 4.83:1，在沙色底（`#f5ecdf`）上只剩 4.13:1，低於 4.5:1。元件的對比要求因此要多寫兩件事：支援哪些底色，以及用最不利的那一個來驗收。' },
        { type: 'p', text: '三個對比的來源也要分清楚。一般大小的文字 4.5:1 是 WCAG 1.4.3。焦點外框 3:1 來自 WCAG 1.4.11：它是看出焦點在哪裡所必需的視覺資訊。籌碼平常的外框 3:1 則是潮汐自己訂的：1.4.11 沒有要求每個按鈕都要有框線，籌碼有看得見的字，就算沒有外框也認得出來。' },
        { type: 'p', text: '底色差得太遠時，一個顏色就不夠用了。深藍的焦點外框在白底上有 8.54:1，到了品牌藍的橫幅上只有 1.32:1；換成淺藍，橫幅上看得見了，白底上卻只剩 1.76:1。潮汐的解法是一份「表面」的約定，三方各做一件事：' },
        { type: 'table', head: ['誰', '做什麼', '寫在哪裡'], rows: [
          ['元件', '外框讀語意 token，不寫死顏色', '`.chip` 的 `--chip-ring: var(--color-focus)`'],
          ['設計系統', '替深色表面準備另一個焦點色', '`[data-surface="dark"]` 覆寫 `--color-focus`'],
          ['頁面', '說出哪一塊是深色的', '在那個區塊標上 `data-surface="dark"`'],
        ] },
        { type: 'p', text: '這和 DSY04 的主題是同一個手法，範圍從整頁縮小到一個區塊。約定好之後，島嶼咖啡再多幾條深色橫幅，都不必碰籌碼，也不必懂焦點外框怎麼畫。第二個設計練習（中級）就是完成這份約定，並在四種表面上檢查。' },
      ],
    },
    {
      id: 'dsy07-managing', title: '焦點管理，以及元件做不到的事',
      blocks: [
        { type: 'p', text: '焦點管理有兩件事：焦點看得到（焦點外框），以及操作之後焦點在對的地方。籌碼按下去，焦點留在原地就好；對話框比較複雜。ARIA 實作指引對強制回應的對話框要求：打開時，焦點移到裡面；Tab 不會跑到後面的頁面；按 Esc 關閉；關閉之後，焦點回到打開它的元素。潮汐的對話框用原生的 `<dialog>`，以 `showModal()` 打開，這幾件事瀏覽器都會處理。' },
        { type: 'example', id: 'dsy07-focus' },
        { type: 'p', text: '第二次的結果不一樣：書被移除，打開對話框的「移除」按鈕也跟著消失，焦點沒有地方可以回去。如果不處理，焦點就不在任何元素上：接下來按 Tab 會從哪裡開始，各瀏覽器不一定相同，用聽的人也不知道自己在哪裡。該去哪裡？清單的標題、下一本書、還是「復原」按鈕？只有這一頁知道。這是元件做不到的事，規格能做的，是把它寫成「頁面要提供」的項目：' },
        { type: 'table', head: ['要求', '元件負責', '頁面負責'], rows: [
          ['名稱', '規定一定要填，放進對的屬性', '填上說得清楚的字'],
          ['狀態', '切換屬性，依屬性換樣子', '寫對初始的狀態'],
          ['焦點', '外框；打開時移進去，關閉時放回去', '原來的元素不在時，指定焦點去哪裡'],
          ['深色底', '準備深色表面的 token', '標上 `data-surface="dark"`'],
          ['標題', '標題的樣子', '標題是第幾級'],
          ['順序', '元件裡面的 Tab 順序', '元件在頁面上的先後'],
        ] },
        { type: 'p', text: '按鍵、高度這類元件自己就能做完的要求，沒有列進來；列出來的每一項，頁面都有事要做。這就是「用了無障礙的元件，頁面就無障礙」不成立的原因：元件做完到處都一樣的部分，頁面仍然要做只有它知道的部分。個案練習的第二題，把評審會議的十條要求分給負責的人。' },
        { type: 'example', id: 'dsy07-owner' },
      ],
    },
    {
      id: 'dsy07-accept', title: '用驗收清單逐項檢查',
      blocks: [
        { type: 'p', text: '規格寫好之後，驗收就是拿規格的每一項去問元件。清單一列是一個元件、一欄是一個項目，每一格填通過、要修或不適用。「不適用」要有理由，例如純文字的「新品」標籤不能操作，所以沒有鍵盤這一項；理由寫下來，下一個人才不會以為漏了，或好心替它加上 `tabindex="0"`。' },
        { type: 'example', id: 'dsy07-record' },
        { type: 'p', text: '清單上的項目，有些可以交給程式每天自動檢查，有些只能由人來試。兩種都要排進上線前的流程：' },
        { type: 'table', head: ['項目', '程式可以檢查', '要由人來試'], rows: [
          ['名稱', '名稱不是空的', '名稱說得清不清楚，念起來懂不懂'],
          ['角色與狀態', '屬性存在，按下去會改變', '螢幕閱讀器實際念出什麼'],
          ['鍵盤與焦點', '按鍵有反應，焦點移到指定的元素', '用鍵盤走完一件事，順不順'],
          ['對比與大小', '對比的數字、元素的大小', '在強光下、放大文字時看不看得清楚'],
        ] },
        { type: 'p', text: '元件只要改版就重新驗收一次；新的底色、新的主題加進來時，也要把它們放進清單。頁面負責的項目，則由各頁的團隊在自己的上線檢查裡做。DSY08 會把這份規格寫進元件的文件，讓頁面團隊查得到。' },
        { type: 'callout', tone: 'warning', title: '檢查通過，不等於符合 WCAG', text: '這一課的練習檢查了屬性、按鍵、焦點、對比與大小，名稱與角色用的是本站簡化的規則。全部通過，代表這幾項檢查通過，不代表整個頁面符合 WCAG：WCAG 的許多條文要看整頁的內容，也有程式判斷不了的部分。上線前仍然要用真的鍵盤與螢幕閱讀器走一遍，最好請平常就這樣使用的人來試。' },
      ],
    },
  ],
  examples: [],
  exercises: [],
  quiz: [
    {
      id: 'dsy07-q1', prompt: '十二個頁面用了潮汐的籌碼，驗收發現籌碼的文字對比不足。哪一種處理方式最好？',
      options: [
        '請十二個團隊在自己的頁面各加一條樣式，把文字改深',
        '先改瀏覽人數最多的三頁，其他的等有人反應再改',
        '改籌碼的文字 token，再到它支援的每一種底色上檢查',
        '在文件加一句「使用籌碼時請留意對比」',
      ],
      answer: 2,
      explanation: '問題出在元件，改元件一次，十二個頁面都會好，以後的新頁面也是。改完要在每一種支援的底色上檢查，因為對比取決於兩個顏色。各頁自己加樣式，要改十二次，下一個頁面又會忘記；文件只能提醒，不能保證。',
    },
    {
      id: 'dsy07-q2', prompt: '下面哪一句寫進元件無障礙規格之後，兩個人照著驗收會得到一樣的結果？',
      options: [
        '按 Enter 或空白鍵，`aria-pressed` 會切換',
        '籌碼的操作方式要對鍵盤使用者很友善',
        '籌碼的設計要符合國際通用的無障礙標準',
        '焦點停在籌碼上的時候，要讓人容易注意到',
      ],
      answer: 0,
      explanation: '它說出了按哪個鍵、看哪個屬性怎麼變，誰來檢查結果都一樣。「友善」「容易注意到」每個人的標準不同；「符合標準」沒說是哪一條、檢查什麼。這三句方向都對，要再改寫成看得到、量得到的句子。',
    },
    {
      id: 'dsy07-q3', prompt: '「更多篩選」按下去，下方會出現一塊內容，再按一次就收起來。這個按鈕要用哪一個屬性表示狀態？',
      options: ['`aria-pressed`', '`aria-hidden`', '`aria-selected`', '`aria-expanded`'],
      answer: 3,
      explanation: '`aria-expanded` 說的是按鈕控制的內容現在展開了沒有，正是展開鈕的狀態。`aria-pressed` 說的是按鈕自己按下還是沒按下，用在籌碼這類切換按鈕；`aria-hidden="true"` 會讓螢幕閱讀器略過這個元素；`aria-selected` 用在分頁標籤、清單選項這類選擇一項的元件。',
    },
    {
      id: 'dsy07-q4', prompt: '籌碼選取之後，有人把按鈕的字從「小說」改成「取消小說」，同時 `aria-pressed` 變成 `true`。這樣做有什麼問題？',
      options: [
        '文字變長了，籌碼的寬度會跟著改變',
        '名稱和狀態說的事互相矛盾，聽起來像是「取消」已經按下',
        '`aria-pressed` 只能用在連結上，用在按鈕上沒有作用',
        '沒有問題，提供的資訊越多越好',
      ],
      answer: 1,
      explanation: '螢幕閱讀器會把名稱和狀態一起念：「取消小說，已按下」，聽不出現在到底選了沒有。ARIA 實作指引建議用了 `aria-pressed` 就不要改名稱；想用換字的方式，就不要寫 `aria-pressed`。寬度改變是小事，不是主要的問題。',
    },
    {
      id: 'dsy07-q5', prompt: '籌碼的焦點外框寫死成深藍色，在深色橫幅上看不見。以後還會有更多深色橫幅，哪一種做法不必再改籌碼？',
      options: [
        '把焦點外框的粗細加倍，讓它比較容易被看到',
        '每次推出橫幅，就在那一頁替籌碼寫一條新的焦點樣式',
        '外框改讀語意 token，深色表面覆寫它，頁面標明哪一塊是深色',
        '規定深色橫幅上一律不放可以操作的元件',
      ],
      answer: 2,
      explanation: '元件讀 token、設計系統為深色表面覆寫、頁面標上 `data-surface="dark"`，以後的橫幅只要標上屬性就符合。外框再粗，顏色和底色太接近還是看不見；每一頁自己寫樣式，就回到各修各的；禁止放元件是讓設計遷就元件的缺點。',
    },
    {
      id: 'dsy07-q6', prompt: '下面哪一項，就算元件做得再好，也要由頁面負責？',
      options: [
        '篩選區塊的標題要用 h2 還是 h3',
        '籌碼在鍵盤焦點時出現 3px 的外框',
        '在籌碼上按空白鍵，選取的狀態會切換',
        '對話框打開的時候，焦點移到對話框裡面',
      ],
      answer: 0,
      explanation: '標題的級別取決於這一節在整頁結構裡的位置，元件不知道自己被放在哪裡，只能讓頁面指定。外框、按鍵、對話框打開時的焦點，不管放在哪一頁都一樣，所以寫進元件一次就好。',
    },
    {
      id: 'dsy07-q7', prompt: '使用者在對話框確認移除一本收藏，對話框關閉後，當初打開它的按鈕已經不在頁面上了。焦點應該怎麼處理？',
      options: [
        '不用處理，瀏覽器會自動選出最接近的按鈕',
        '移到頁面左上角的商標，讓每一頁的做法一致',
        '讓對話框一直開著，直到使用者自己離開這一頁',
        '由頁面指定一個合理的位置，例如清單的標題',
      ],
      answer: 3,
      explanation: '正常情況下，焦點會回到打開對話框的元素；那個元素不在時，瀏覽器不會替你決定該去哪裡，使用者會失去自己的位置。頁面要指定一個接得上工作的位置，例如清單的標題或下一本書。移到商標，使用者又得從頭走一次。',
    },
    {
      id: 'dsy07-q8', prompt: '驗收「新品」這個純文字的標籤時，有人發現 Tab 不會停在上面。應該怎麼記錄？',
      options: [
        '要修：替它加上 `tabindex="0"`，每個元素都要能用 Tab 走到',
        '不適用：它不能操作，Tab 本來就不需要停在上面',
        '要修：把它改成 `<button>`，讓它有角色也有名稱',
        '通過：它的文字對比足夠，鍵盤這一項就跟著通過',
      ],
      answer: 1,
      explanation: 'Tab 用來走到可以操作的元素，純文字不必停；螢幕閱讀器讀頁面時本來就會讀到它的字。記成不適用並寫下理由，別人才不會以為漏了。加上 `tabindex` 或改成按鈕，會讓使用者停在一個什麼都不能做的地方。',
    },
  ],
  webCode: {
    modes: ['beginner', 'intermediate', 'advanced'],
    examples: [contract, focusMoves],
    exercises: [exChip, exSurface, exMarkup],
  },
  cases: {
    scenarios: [draft, owner, record],
    exercises: caseExercises,
  },
};
