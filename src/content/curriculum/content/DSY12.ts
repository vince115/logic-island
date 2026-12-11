import type { CaseExercise, CaseScenario } from '@/lib/case/types';
import { designExercise } from '@/lib/webcode/controls';
import type { WebControl, WebExample, WebExercise } from '@/lib/webcode/lesson';
import type { LessonContent } from '../schema';

/*
 * DSY12 設計系統島綜合專題：一個迷你設計系統 (DSY-4). The island's capstone, in the form of UI15 and IXD14: one small
 * product through five stages, every stage using what an earlier lesson taught and starting from the reference result of
 * the stage before. The story: 島嶼生活集團 lets its ferry business become an independent company, 島嶼渡輪, which may no
 * longer use 潮汐; its team of two builds 「小潮」 for one booking site (fictional, as are its colours). By DSY01's decision
 * table such a team needs a component library rather than a design system, and the lesson says so: 小潮 adds only tokens,
 * specs, documentation and versions, no governance (DSY11 is referred to by its name only).
 * Stages: 1 token architecture and two themes (an intermediate panel of token references, W18d: what the action colour
 * points at in each theme, one border grey that needs no override, and which tier a component token points at; checks in
 * the light theme, then the page's own theme switch is clicked and they run again); 2 the spec of three components (CA1
 * matrix, answerable from the cards); 3 the markup contract (an advanced HTML fragment, W18c: chips in a form, a text
 * field with its label and error); 4 a fourth component, the notice, written from requirements (a challenge: an HTML
 * fragment and CSS, checked in both themes with a forced focus ring); 5 documentation and the version plan (a CA2
 * decision table and a CA1 classification). Examples are finished slices of other 島嶼渡輪 pages (today's sailings, a
 * booking look-up), so no exercise's answer is shown as one.
 * Check categories: contrast is a standard (A, WCAG 1.4.3 and 1.4.11); following a token, the 44px target and the 2px
 * ring are this lesson's rules (B); role, name, label and focus are the site's simplified rules and have none.
 * Ratios: WCAG 2.x formula, two decimals, truncated (as DSY04). Standards cited: WCAG 2.2, the ARIA 1.2 defaults of
 * aria-pressed and aria-invalid, Accessible Name and Description Computation (a hidden element referenced directly
 * counts), SemVer 2.0.0 and its FAQ on deprecation, Keep a Changelog 1.1.0.
 */

/** W5 checks are this site's simplified rules; every label of one says so. */
const SIMPLE = '（本站簡化的規則，不是螢幕閱讀器的輸出）';

// ---- 小潮: the values ---------------------------------------------------------------------------------------------------
const GRAY_0 = '#ffffff';
const GRAY_100 = '#f4f1f7';
const GRAY_900 = '#221d29';
const DUSK_100 = '#ece2f8';
const DUSK_300 = '#c9a7eb';
const DUSK_500 = '#9a6fd0';
const DUSK_700 = '#6b3fa0';
const DUSK_900 = '#3d2060';
const RED_300 = '#f2a5a0';
const RED_700 = '#b3261e';

// ---- example 1: one semantic token in two themes (today's sailings) ------------------------------------------------------
const SAILINGS_HTML = `<!DOCTYPE html>
<html lang="zh-Hant" data-theme="light">
<head>
  <title>今天的船班｜島嶼渡輪</title>
  <link rel="stylesheet" href="style.css">
</head>
<body>
  <button class="toggle" id="theme" type="button" aria-pressed="false">深色模式</button>
  <h1>今天的船班</h1>
  <ul class="sailings">
    <li>08:00 往燈塔島 <span class="tag" id="on-time">準時</span></li>
    <li>10:30 往燈塔島 <span class="tag tag--off" id="off">停航</span></li>
  </ul>
  <script src="script.js"></script>
</body>
</html>`;
const SAILINGS_CSS = `:root {
  /* 基礎 token：色票（只列出這一頁用到的） */
  --gray-0: ${GRAY_0}; --gray-100: ${GRAY_100}; --gray-900: ${GRAY_900};
  --red-300: ${RED_300}; --red-700: ${RED_700};
  /* 語意 token：淺色主題（預設） */
  --color-surface: var(--gray-0); --color-text: var(--gray-900); --color-danger: var(--red-700);
  /* 元件 token：停航標籤的文字與邊框 */
  --tag-off-text: var(--color-danger);
}
/* 深色主題：只覆寫語意 token */
[data-theme="dark"] {
  color-scheme: dark;
  --color-surface: var(--gray-900); --color-text: var(--gray-100); --color-danger: var(--red-300);
}
/* 元件：不知道現在是哪一個主題 */
body { margin: 0; padding: 16px; font-family: sans-serif; color: var(--color-text); background-color: var(--color-surface); }
h1 { margin: 12px 0 8px; font-size: 20px; }
.sailings { margin: 0; padding: 0; list-style: none; }
.sailings li { padding: 8px 0; }
.tag { display: inline-block; padding: 0 8px; border: 2px solid currentColor; border-radius: 4px; font-size: 14px; font-weight: 700; }
.tag--off { color: var(--tag-off-text); }
.toggle { min-height: 44px; padding: 0 16px; border: 2px solid currentColor; border-radius: 8px; background-color: var(--color-surface); color: var(--color-text); font-family: inherit; font-size: 16px; }`;
const THEME_JS = `// 頁面自己的主題切換：把 <html> 的 data-theme 在 light 與 dark 之間切換
const theme = document.getElementById('theme');
theme.addEventListener('click', () => {
  const dark = document.documentElement.dataset.theme !== 'dark';
  document.documentElement.dataset.theme = dark ? 'dark' : 'light';
  theme.setAttribute('aria-pressed', String(dark));
});`;
const THEME = { do: 'click', selector: '#theme' } as const;

const sailings: WebExample = {
  id: 'dsy12-sailings', title: '停航標籤：一個語意 token，兩個主題',
  description: '島嶼渡輪的「今天的船班」。停航標籤讀元件 token `--tag-off-text`，它指向語意 token `--color-danger`；淺色主題裡 `--color-danger` 指向紅 700，深色主題改指向紅 300。按預覽裡的「深色模式」，再打開 style.css 對照：`.tag--off` 那一條規則沒有寫到任何主題。',
  files: { html: SAILINGS_HTML, css: SAILINGS_CSS, js: THEME_JS },
  observe: [
    { check: 'style', selector: '#off', property: 'color', value: RED_700, label: '淺色：停航標籤沿著 --tag-off-text → --color-danger → --red-700，是 #b3261e' },
    { check: 'contrast', category: 'A', selector: '.tag', every: true, label: '淺色：兩個標籤的文字都達到 AA（WCAG 1.4.3）' },
    THEME,
    { check: 'style', selector: '#off', property: 'color', value: RED_300, label: '深色：標籤的規則沒有改，顏色跟著 --color-danger 變成紅 300（#f2a5a0）' },
    { check: 'contrast', category: 'A', selector: '.tag', every: true, label: '深色：兩個標籤的文字仍然達到 AA（WCAG 1.4.3）' },
  ],
};

// ---- stage 1: token architecture and two themes (intermediate panel) ------------------------------------------------------
const TOKENS_PAGE = `<!DOCTYPE html>
<html lang="zh-Hant" data-theme="light">
<head>
  <title>小潮的樣本頁｜島嶼渡輪</title>
  <style>
    :root {
      /* 基礎 token：小潮的色票 */
      --gray-0: ${GRAY_0}; --gray-100: ${GRAY_100}; --gray-300: #d6d0dd; --gray-500: #7d7588; --gray-700: #4b4454; --gray-900: ${GRAY_900};
      --dusk-300: ${DUSK_300}; --dusk-500: ${DUSK_500}; --dusk-700: ${DUSK_700};
      /* 語意 token：淺色主題（預設）。--color-action 與 --color-control-border 由面板決定 */
      --color-surface: var(--gray-0); --color-text: var(--gray-900); --color-action-text: var(--gray-0);
      /* 元件 token：按鈕的底色。籌碼的 --chip-on-bg 由面板決定 */
      --button-bg: var(--color-action);
    }
    /* 深色主題：只覆寫語意 token。--color-action 在深色主題的值由面板決定 */
    [data-theme="dark"] {
      color-scheme: dark;
      --color-surface: var(--gray-900); --color-text: var(--gray-100); --color-action-text: var(--gray-900);
    }
    body { margin: 0; padding: 16px; font-family: sans-serif; font-size: 16px; color: var(--color-text); background-color: var(--color-surface); }
    main { max-width: 340px; }
    h1 { margin: 12px 0 8px; font-size: 20px; }
    .lead { margin: 0 0 12px; }
    .label { display: block; margin: 0 0 4px; font-size: 14px; font-weight: 700; }
    .chips { display: flex; flex-wrap: wrap; gap: 8px; margin: 0 0 16px; }
    .chip { min-height: 44px; padding: 0 16px; border: 2px solid currentColor; border-radius: 22px; background-color: var(--color-surface); color: var(--color-text); font-family: inherit; font-size: 16px; }
    .chip[aria-pressed="true"] { border-color: var(--chip-on-bg); background-color: var(--chip-on-bg); color: var(--color-action-text); }
    .field { box-sizing: border-box; display: block; width: 100%; min-height: 44px; margin: 0 0 16px; padding: 0 12px; border: 2px solid var(--color-control-border); border-radius: 8px; background-color: var(--color-surface); color: var(--color-text); font-family: inherit; font-size: 16px; }
    .btn { min-height: 44px; margin: 0 12px 0 0; padding: 0 16px; border: 0; border-radius: 8px; background-color: var(--button-bg); color: var(--color-action-text); font-family: inherit; font-size: 16px; }
    .link { color: var(--color-action); }
    /* 示範工具：不是產品頁面的一部分，顏色固定，不讀任何 token */
    .tools { max-width: 314px; margin: 16px 0 0; padding: 8px 12px; border: 1px dashed #5b6472; font-size: 14px; color: #23282f; background-color: #ffffff; }
    .tools p { margin: 0 0 8px; }
    .tools button { margin: 0 0 8px; padding: 4px 12px; border: 1px solid #5b6472; border-radius: 6px; background-color: #ffffff; color: #23282f; font-family: inherit; font-size: 14px; }
    .tools .log { margin: 0; min-height: 20px; }
  </style>
  <link rel="stylesheet" href="style.css">
</head>
<body>
  <main>
    <button class="chip" id="theme" type="button" aria-pressed="false">深色模式</button>
    <h1>訂船票</h1>
    <p class="lead">港口到燈塔島，10:30 開船。</p>
    <p class="label" id="extras">加購</p>
    <div class="chips" role="group" aria-labelledby="extras">
      <button class="chip" id="bike" type="button" aria-pressed="true">帶腳踏車</button>
      <button class="chip" id="pet" type="button" aria-pressed="false">帶寵物</button>
    </div>
    <label class="label" for="guest">訂票人姓名</label>
    <input class="field" id="guest" name="guest">
    <button class="btn" id="book" type="button">訂這班船</button>
    <a class="link" href="#rules">退票規定</a>
  </main>
  <div class="tools">
    <p>示範工具（不是產品頁面的一部分）</p>
    <button id="try-button" type="button">只改按鈕的底色</button>
    <p class="log" role="status"></p>
  </div>
  <script src="script.js"></script>
</body>
</html>`;
const CHIP_JS = `// 籌碼：按一下，aria-pressed 在 false 與 true 之間切換。「深色模式」也是一個籌碼，它另外換掉 <html> 的 data-theme
document.addEventListener('click', (event) => {
  const chip = event.target.closest('.chip[aria-pressed]');
  if (!chip) return;
  const on = chip.getAttribute('aria-pressed') !== 'true';
  chip.setAttribute('aria-pressed', String(on));
  if (chip.id === 'theme') document.documentElement.dataset.theme = on ? 'dark' : 'light';
});`;
const TOKENS_JS = `${CHIP_JS}

// 示範工具：模擬「只想改按鈕」的改版，把按鈕的元件 token 改指向文字色；再按一次就還原
const root = document.documentElement;
const log = document.querySelector('.log');
document.getElementById('try-button').addEventListener('click', () => {
  if (root.style.getPropertyValue('--button-bg')) {
    root.style.removeProperty('--button-bg');
    log.textContent = '還原了：--button-bg 又指向 --color-action。';
  } else {
    root.style.setProperty('--button-bg', 'var(--color-text)');
    log.textContent = '--button-bg 改指向 --color-text 了。籌碼有沒有跟著變？';
  }
});`;

const DUSKS = ['--dusk-300', '--dusk-500', '--dusk-700'] as const, DUSK_NAMES = ['暮紫 300，淺', '暮紫 500，標誌的顏色', '暮紫 700，深'];
const TOKEN_CONTROLS: WebControl[] = [
  { id: 'light-action', label: '淺色主題的主要動作色（--color-action）', target: { variable: '--color-action' }, input: 'token', values: [...DUSKS], names: DUSK_NAMES },
  { id: 'dark-action', label: '深色主題的主要動作色（--color-action）', target: { selector: '[data-theme="dark"]', property: '--color-action' }, input: 'token', values: [...DUSKS], names: DUSK_NAMES },
  { id: 'border', label: '欄位的邊框，兩個主題共用（--color-control-border）', target: { variable: '--color-control-border' }, input: 'token', values: ['--gray-300', '--gray-500', '--gray-700'], names: ['灰 300，淺', '灰 500，中間', '灰 700，深'] },
  { id: 'chip-bg', label: '選取的籌碼的底色（--chip-on-bg）', target: { variable: '--chip-on-bg' }, input: 'token', values: ['--dusk-700', '--button-bg', '--color-action'], names: ['暮紫 700（基礎 token）', '按鈕的底色（元件 token）', '主要動作色（語意 token）'] },
];
const LIGHT_TEXT = '淺色主題：每一段文字都達到 AA（WCAG 1.4.3）';
const LIGHT_BORDER = '淺色主題：欄位的邊框和背景至少 3:1（WCAG 1.4.11）';
const DARK_TEXT = '深色主題：文字、按鈕與連結都達到 AA（WCAG 1.4.3）';
const DARK_CHIP = '深色主題：選取的籌碼，文字達到 AA（WCAG 1.4.3）';
const DARK_BORDER = '深色主題：欄位的邊框和背景至少 3:1（WCAG 1.4.11）';
const CHIP_ALONE = '只改按鈕的底色時，籌碼不會跟著變（本課規範）';
const PLAIN_TEXT = 'h1, .lead, .label, .chip[aria-pressed="false"], .btn, .link';

const exTokens = designExercise({
  id: 'dsy12-x-tokens', title: '第一關　token 架構：四個別名，兩個主題',
  statement: '這是小潮的樣本頁，按上方的「深色模式」可以換主題。面板有四個 token 選單：主要動作色在淺色主題與深色主題各指向暮紫的哪一格；欄位邊框的顏色，兩個主題共用一格灰，不另外覆寫；選取的籌碼的底色 `--chip-on-bg` 指向誰。設計師希望兩個主題都用標誌的暮紫 500，現在就是這樣設的。要求：兩個主題的文字都達到 AA，欄位邊框和背景至少 3:1；而且只改按鈕的底色時，籌碼不會跟著變（按頁面下方示範工具的「只改按鈕的底色」就看得到）。按鈕的文字在淺色主題是白色，在深色主題是灰 900。',
  hints: [
    '先試淺色主題：按鈕是白字，底色要夠深；連結直接用主要動作色寫在白色上，也一樣要夠深。再按「深色模式」，同一個問題反過來想。',
    '欄位的邊框要同時和白色、和灰 900 分得開。太淺，在白色上看不到；太深，在灰 900 上看不到。',
    '籌碼的三個選擇在淺色主題可以長得一模一樣。分別問：換到深色主題，它會跟著變嗎？按鈕單獨改色，它該跟著變嗎？',
  ],
  explanation: `參考解答：\`--color-action\` 在淺色主題指向暮紫 700，在深色主題指向暮紫 300；\`--color-control-border\` 指向灰 500；\`--chip-on-bg\` 指向 \`--color-action\`。標誌的暮紫 500 是中間的明度，這正是問題：白字在它上面 3.77:1，灰 900 的字在它上面 4.35:1，兩個主題都差一點。暮紫 700 在白色上 7.38:1，暮紫 300 在灰 900 上 8.00:1。暮紫 500 不必丟掉，它仍然是基礎 token，留給標誌與裝飾；品牌色不一定就是按鈕的顏色。灰 500 和白色 4.40:1，和灰 900 3.74:1，兩個主題都超過 3:1，所以這個語意 token 不必覆寫，少一行要維護的規則。籌碼指向語意 token，換主題時跟著換，按鈕單獨改色時又不受影響。檢查的分類：文字與邊框的對比是標準（A）；籌碼不跟著按鈕變是本課規範，檢查的做法是按下示範工具，再看籌碼的底色是不是還在暮紫的色階裡。這些檢查只量這一頁在兩個主題的幾組顏色，不代表整個網站符合 WCAG。`,
  fixed: { html: TOKENS_PAGE, js: TOKENS_JS },
  design: {
    mode: 'intermediate',
    controls: TOKEN_CONTROLS,
    initial: { 'light-action': '--dusk-500', 'dark-action': '--dusk-500', border: '--gray-300', 'chip-bg': '--dusk-700' },
  },
  solution: { 'light-action': '--dusk-700', 'dark-action': '--dusk-300', border: '--gray-500', 'chip-bg': '--color-action' },
  steps: [
    { check: 'contrast', category: 'A', selector: `${PLAIN_TEXT}, .chip[aria-pressed="true"]`, every: true, label: LIGHT_TEXT },
    { check: 'contrast', category: 'A', selector: '.field', part: 'border', label: LIGHT_BORDER },
    THEME,
    { check: 'contrast', category: 'A', selector: PLAIN_TEXT, every: true, label: DARK_TEXT },
    { check: 'contrast', category: 'A', selector: '.chip[aria-pressed="true"]', every: true, label: DARK_CHIP },
    { check: 'contrast', category: 'A', selector: '.field', part: 'border', label: DARK_BORDER },
    { do: 'click', selector: '#try-button' },
    { check: 'style', selector: '#bike', property: 'background-color', value: [DUSK_300, DUSK_500, DUSK_700], label: CHIP_ALONE },
  ],
  mistakes: [
    { state: { 'light-action': '--dusk-500', 'dark-action': '--dusk-300', border: '--gray-500', 'chip-bg': '--color-action' }, fails: LIGHT_TEXT,
      why: '淺色主題留著標誌的暮紫 500：白字在它上面只有 3.77:1，連結寫在白色上也是 3.77:1，都不到一般文字的 4.5:1。標誌的顏色好不好看，和它適不適合放文字，是兩件事。' },
    { state: { 'light-action': '--dusk-700', 'dark-action': '--dusk-700', border: '--gray-500', 'chip-bg': '--color-action' }, fails: DARK_TEXT,
      why: '淺色主題用暮紫 700 沒問題，就以為深色主題也可以：連結與灰 900 的背景只有 2.22:1，按鈕上灰 900 的字也一樣。背景從白換成深灰，同一個顏色的對比就完全不同。' },
    { state: { 'light-action': '--dusk-700', 'dark-action': '--dusk-300', border: '--gray-300', 'chip-bg': '--color-action' }, fails: LIGHT_BORDER,
      why: '覺得淡淡的邊框比較清爽，選了灰 300：它和白色只有 1.50:1，看得見的人也可能找不到欄位在哪裡。它在深色主題有 10.91:1，所以只看深色主題不會發現。' },
    { state: { 'light-action': '--dusk-700', 'dark-action': '--dusk-300', border: '--gray-700', 'chip-bg': '--color-action' }, fails: DARK_BORDER,
      why: '為了在白色上更清楚，選了灰 700：換到深色主題，它和灰 900 只有 1.76:1，欄位的邊框幾乎消失。兩個主題要共用一格，就得找兩邊都過得去的那一格。' },
    { state: { 'light-action': '--dusk-700', 'dark-action': '--dusk-300', border: '--gray-500', 'chip-bg': '--dusk-700' }, fails: DARK_CHIP,
      why: '籌碼直接指向暮紫 700：淺色主題看起來和按鈕一樣，換到深色主題，按鈕變成淺紫，籌碼卻停在深紫，灰 900 的字在上面只有 2.22:1。元件 token 跳過語意那一層，主題就換不動它。' },
    { state: { 'light-action': '--dusk-700', 'dark-action': '--dusk-300', border: '--gray-500', 'chip-bg': '--button-bg' }, fails: CHIP_ALONE,
      why: '籌碼指向按鈕的底色：兩個主題都對，因為兩個元件現在同色。等到有人只想改按鈕，籌碼就莫名其妙跟著變了。同色不代表是同一個決定；元件要共用一個顏色，應該都去讀語意 token。' },
  ],
});

// ---- 小潮 1.0: the style sheet stages 3 and 4 start from (stage 1's reference, plus the three components) -------------------
const TIDE_TOKENS = `/* 小潮的 token */
:root {
  /* 基礎 token */
  --gray-0: ${GRAY_0}; --gray-100: ${GRAY_100}; --gray-500: #7d7588; --gray-900: ${GRAY_900};
  --dusk-100: ${DUSK_100}; --dusk-300: ${DUSK_300}; --dusk-700: ${DUSK_700}; --dusk-900: ${DUSK_900};
  --red-300: ${RED_300}; --red-700: ${RED_700};
  --space-2: 8px; --space-3: 12px; --space-4: 16px;
  /* 語意 token：淺色主題（預設） */
  --color-surface: var(--gray-0); --color-text: var(--gray-900); --color-control-border: var(--gray-500);
  --color-action: var(--dusk-700); --color-action-text: var(--gray-0); --color-focus: var(--dusk-700);
  --color-danger: var(--red-700); --color-notice: var(--dusk-100);
  /* 元件 token */
  --button-bg: var(--color-action); --chip-on-bg: var(--color-action);
}
/* 深色主題：只覆寫語意 token */
[data-theme="dark"] {
  color-scheme: dark;
  --color-surface: var(--gray-900); --color-text: var(--gray-100);
  --color-action: var(--dusk-300); --color-action-text: var(--gray-900); --color-focus: var(--dusk-300);
  --color-danger: var(--red-300); --color-notice: var(--dusk-900);
}`;
const TIDE_CSS = `${TIDE_TOKENS}

/* 頁面 */
body { margin: 0; padding: 16px; font-family: sans-serif; font-size: 16px; color: var(--color-text); background-color: var(--color-surface); }
main { max-width: 340px; }
h1 { margin: 0 0 12px; font-size: 20px; }
.label { display: block; margin: 0 0 4px; font-size: 14px; font-weight: 700; }

/* 按鈕 */
.btn { box-sizing: border-box; display: inline-flex; align-items: center; min-height: 44px; margin: 16px 0 0; padding: 0 16px; border: 0; border-radius: 8px; background-color: var(--button-bg); color: var(--color-action-text); font-family: inherit; font-size: 16px; cursor: pointer; }
/* 切換籌碼：選取的樣子跟著 aria-pressed 走 */
.chips { display: flex; flex-wrap: wrap; gap: 8px; margin: 0 0 16px; }
.chip { box-sizing: border-box; display: inline-flex; align-items: center; min-height: 44px; padding: 0 16px; border: 2px solid currentColor; border-radius: 22px; background-color: var(--color-surface); color: var(--color-text); font-family: inherit; font-size: 16px; cursor: pointer; }
.chip[aria-pressed="true"] { border-color: var(--chip-on-bg); background-color: var(--chip-on-bg); color: var(--color-action-text); }
/* 文字欄位：出錯的樣子跟著 aria-invalid 走 */
.field { box-sizing: border-box; display: block; width: 100%; min-height: 44px; padding: 0 12px; border: 2px solid var(--color-control-border); border-radius: 8px; background-color: var(--color-surface); color: var(--color-text); font-family: inherit; font-size: 16px; }
.field[aria-invalid="true"] { border-color: var(--color-danger); }
.error { margin: 4px 0 0; color: var(--color-danger); font-size: 14px; }
/* 三個元件共用的焦點外框 */
.btn:focus-visible, .chip:focus-visible, .field:focus-visible { outline: 3px solid var(--color-focus); outline-offset: 2px; }`;

// ---- example 2: the text field and its error (a booking look-up) -----------------------------------------------------------
const LOOKUP_HTML = `<!DOCTYPE html>
<html lang="zh-Hant">
<head>
  <title>查訂位｜島嶼渡輪</title>
  <link rel="stylesheet" href="style.css">
</head>
<body>
  <main>
    <h1>查訂位</h1>
    <form id="lookup" novalidate>
      <label class="label" for="code">訂位代號</label>
      <input class="field" id="code" name="code" aria-describedby="code-error">
      <p class="error" id="code-error" hidden></p>
      <button class="btn" id="find" type="submit">查詢</button>
    </form>
  </main>
  <script src="script.js"></script>
</body>
</html>`;
const LOOKUP_JS = `// 送出時檢查：代號不是 6 個字，就寫出錯誤訊息、標記欄位，並把焦點移回欄位；改對了就全部清掉
const form = document.getElementById('lookup');
const code = document.getElementById('code');
const error = document.getElementById('code-error');
form.addEventListener('submit', (event) => {
  event.preventDefault();
  const wrong = code.value.trim().length !== 6;
  error.textContent = wrong ? '訂位代號是 6 個字，請看訂票簡訊的第一行。' : '';
  error.hidden = !wrong;
  if (wrong) {
    code.setAttribute('aria-invalid', 'true');
    code.focus();
  } else {
    code.removeAttribute('aria-invalid');
  }
});`;

const lookup: WebExample = {
  id: 'dsy12-lookup', title: '文字欄位：名稱、說明與錯誤狀態',
  description: '島嶼渡輪的「查訂位」，只有一個文字欄位。它已經照規格寫好：名稱來自 `<label>`，`aria-describedby` 從一開始就指向下面那個空的 `<p>`。不填代號就按「查詢」，看看訊息、邊框與焦點發生什麼事；再填滿 6 個字按一次。',
  files: { html: LOOKUP_HTML, css: TIDE_CSS, js: LOOKUP_JS },
  observe: [
    { check: 'label', selector: '#code', text: '訂位代號', label: `欄位的名稱是「訂位代號」，來自 <label for="code">${SIMPLE}` },
    { check: 'attr', selector: '#code', name: 'aria-describedby', value: 'code-error', label: '還沒出錯，`aria-describedby` 就已經指向放錯誤訊息的元素' },
    { check: 'attr', selector: '#code', name: 'aria-invalid', match: 'absent', label: '還沒送出，欄位沒有 `aria-invalid`：它現在沒有錯' },
    { do: 'click', selector: '#find' },
    { check: 'attr', selector: '#code', name: 'aria-invalid', value: 'true', label: '空著送出：指令稿把欄位標成 `aria-invalid="true"`' },
    { check: 'text', selector: '#code-error', text: '訂位代號是 6 個字，請看訂票簡訊的第一行。', label: '錯誤訊息出現，說出規則與去哪裡找' },
    { check: 'focus', selector: '#code', label: `焦點回到欄位，可以直接改${SIMPLE}` },
    { do: 'input', selector: '#code', value: 'TIDE42' },
    { do: 'click', selector: '#find' },
    { check: 'attr', selector: '#code', name: 'aria-invalid', match: 'absent', label: '填對再送出：`aria-invalid` 拿掉了，欄位不再是錯誤狀態' },
  ],
};

// ---- stage 3: the markup contract (advanced, the page's HTML) --------------------------------------------------------------
const SUBMIT_JS = `// 送出表單：姓名是空的，就寫出錯誤訊息、標記欄位，並把焦點移回去；填好了就清掉
document.addEventListener('submit', (event) => {
  event.preventDefault();
  const guest = document.getElementById('guest');
  const error = document.getElementById('guest-error');
  if (!guest || !error) return;
  const empty = guest.value.trim() === '';
  error.textContent = empty ? '請填寫訂票人姓名，要和登船時出示的證件相同。' : '';
  error.hidden = !empty;
  if (empty) {
    guest.setAttribute('aria-invalid', 'true');
    guest.focus();
  } else {
    guest.removeAttribute('aria-invalid');
  }
});`;
const MARKUP_JS = `// 籌碼：按一下，aria-pressed 在 false 與 true 之間切換。標記裡沒有寫 aria-pressed 的籌碼，指令稿不會替它補上
document.addEventListener('click', (event) => {
  const chip = event.target.closest('.chip[aria-pressed]');
  if (chip) chip.setAttribute('aria-pressed', String(chip.getAttribute('aria-pressed') !== 'true'));
});
${SUBMIT_JS}`;

interface Parts { bike: string; pet: string; label: string; field: string; book: string }
const bookingForm = (p: Parts) => `<form id="booking" novalidate>
    <p class="label" id="extras">加購</p>
    <div class="chips" role="group" aria-labelledby="extras">
      ${p.bike}
      ${p.pet}
    </div>
    ${p.label}
    ${p.field}
    <p class="error" id="guest-error" hidden></p>
    ${p.book}
  </form>`;
const booking = (p: Parts) => `<main>
  <h1>訂船票：港口到燈塔島</h1>
  ${bookingForm(p)}
</main>`;
const RIGHT: Parts = {
  bike: '<button class="chip" id="bike" type="button" aria-pressed="false">帶腳踏車</button>',
  pet: '<button class="chip" id="pet" type="button" aria-pressed="false">帶寵物</button>',
  label: '<label class="label" for="guest">訂票人姓名</label>',
  field: '<input class="field" id="guest" name="guest" aria-describedby="guest-error">',
  book: '<button class="btn" id="book" type="submit">訂這班船</button>',
};
const START: Parts = {
  bike: '<div class="chip" id="bike">帶腳踏車</div>',
  pet: '<button class="chip" id="pet">帶寵物</button>',
  label: '<p class="label">訂票人姓名</p>',
  field: '<input class="field" id="guest" name="guest">',
  book: '<div class="btn" id="book">訂這班船</div>',
};

const CHIP_ROLE = `兩個籌碼的角色都是 button${SIMPLE}`;
const CHIP_OFF = '一打開頁面，兩個籌碼都是沒有選取（aria-pressed="false"）';
const BOOK_ROLE = `「訂這班船」的角色是 button${SIMPLE}`;
const FIELD_LABEL = `姓名欄的名稱是「訂票人姓名」${SIMPLE}`;
const FIELD_CLICK = `按一下「訂票人姓名」這幾個字，焦點進到姓名欄${SIMPLE}`;
const FIELD_TIED = '姓名欄用 aria-describedby 指向錯誤訊息（guest-error）';
const FIELD_FINE = '還沒送出，姓名欄沒有標成錯誤（沒有 aria-invalid）';
const CHIP_KEY = '在「帶腳踏車」上按 Enter，它變成選取（aria-pressed="true"）';
const CHIP_STAYS = '按籌碼不會送出表單：錯誤訊息還沒有出現';
const BOOK_SENDS = '按「訂這班船」會送出表單：空的姓名欄標成 aria-invalid="true"';

const exMarkup: WebExercise = {
  id: 'dsy12-x-markup', title: '第三關　標記契約：把訂票表單改成照規格',
  statement: '訂票表單是暑假來幫忙的工讀生，照著第一關的樣本頁「看起來的樣子」做的：畫面幾乎一樣，標記卻沒有照規格寫。請依第二關的規格，改好 HTML 片段裡的兩個籌碼、姓名欄與它的標題，以及「訂這班船」。樣式與指令稿是小潮的檔案，不能改；保留每個元素的 `id` 與 `class`，錯誤訊息的 `<p>` 已經寫對了，不用動。完成之後：籌碼可以用鍵盤選取，按了不會送出表單；姓名欄有看得見、按得到的標題，也連著它的錯誤訊息；「訂這班船」按下去會送出。',
  hints: [
    '先把 `<div>` 換成原生的 `<button>`：籌碼一個、「訂這班船」一個。放在表單裡的 `<button>` 沒有寫 `type`，按下去就會送出，所以三個按鈕的 `type` 要分清楚。',
    '籌碼的狀態兩個值都要寫出來，一開始都是 `aria-pressed="false"`。',
    '標題改成 `<label for="guest">`；`<input>` 加上 `aria-describedby="guest-error"`。`aria-invalid` 不用寫，出錯時指令稿會寫上去。',
  ],
  explanation: '參考解答：兩個籌碼寫成 `<button class="chip" … type="button" aria-pressed="false">`；標題寫成 `<label class="label" for="guest">`；姓名欄加上 `aria-describedby="guest-error"`；「訂這班船」寫成 `<button class="btn" id="book" type="submit">`。三個按鈕長得像，`type` 卻不同：籌碼只切換選項，一定要寫 `type="button"`；送出表單的那一個寫 `submit`（不寫也是 `submit`，寫出來是讓下一個人不必猜）。樣式一行都沒有改，因為小潮的樣式跟著標記走：有 `aria-pressed="true"` 才有選取的底色，有 `aria-invalid="true"` 邊框才變紅。標記寫對，樣子、鍵盤與狀態就一起對了，這就是 DSY07 說的標記契約。這些檢查讀的是標記與按下去的結果，不會知道螢幕閱讀器實際怎麼念。其他合理的寫法：把 `<input>` 包在 `<label>` 裡面，名稱一樣接得起來。',
  fixed: { css: TIDE_CSS, js: MARKUP_JS },
  starter: { html: booking(START) },
  solution: { html: booking(RIGHT) },
  steps: [
    { check: 'role', selector: '.chip', role: 'button', every: true, label: CHIP_ROLE },
    { check: 'attr', selector: '.chip', name: 'aria-pressed', value: 'false', every: true, label: CHIP_OFF },
    { check: 'role', selector: '#book', role: 'button', label: BOOK_ROLE },
    { check: 'label', selector: '#guest', text: '訂票人姓名', label: FIELD_LABEL },
    { check: 'attr', selector: '#guest', name: 'aria-describedby', value: 'guest-error', match: 'includes', label: FIELD_TIED },
    { check: 'attr', selector: '#guest', name: 'aria-invalid', match: 'absent', label: FIELD_FINE },
    { do: 'click', selector: '.label:not(#extras)' },
    { check: 'focus', selector: '#guest', label: FIELD_CLICK },
    { do: 'key', selector: '#bike', key: 'Enter' },
    { check: 'attr', selector: '#bike', name: 'aria-pressed', value: 'true', label: CHIP_KEY },
    { check: 'attr', selector: '#guest-error', name: 'hidden', label: CHIP_STAYS },
    { do: 'click', selector: '#book' },
    { check: 'attr', selector: '#guest', name: 'aria-invalid', value: 'true', label: BOOK_SENDS },
  ],
  mistakes: [
    { files: { html: booking({ ...RIGHT, bike: RIGHT.bike.replace(' type="button"', ''), pet: RIGHT.pet.replace(' type="button"', '') }) }, fails: CHIP_STAYS,
      why: '籌碼是原生按鈕，狀態也寫了，只是漏了 `type="button"`。放在表單裡，它就成了送出鈕：只想選「帶腳踏車」，姓名欄卻跳出錯誤訊息。單獨看這個元件不會發現，放進表單才出事。' },
    { files: { html: booking({ ...RIGHT, book: RIGHT.book.replace('type="submit"', 'type="button"') }) }, fails: BOOK_SENDS,
      why: '聽說表單裡的按鈕都要寫 `type="button"`，就連「訂這班船」也寫了：現在沒有任何按鈕會送出表單，按下去什麼事都沒有。`type` 要看它做的事，不是看它在哪裡。' },
    { files: { html: booking({ ...RIGHT, bike: '<div class="chip" id="bike" role="button" tabindex="0" aria-pressed="false">帶腳踏車</div>' }) }, fails: CHIP_KEY,
      why: '留著 `<div>`，再補上 `role="button"` 與 `tabindex="0"`：角色對了，Tab 也到得了，按 Enter 卻沒有反應，因為鍵盤的行為要自己寫。原生的 `<button>` 全部內建。' },
    { files: { html: booking({ ...RIGHT, label: START.label, field: RIGHT.field.replace('name="guest"', 'name="guest" placeholder="訂票人姓名"') }) }, fails: FIELD_LABEL,
      why: '標題留著 `<p>`，另外用 `placeholder` 當名稱：開始打字，那行提示就不見了；標題的字也沒有接到欄位上，按它不會有反應。名稱要用看得見、一直都在的 `<label>`。' },
    { files: { html: booking({ ...RIGHT, field: START.field }) }, fails: FIELD_TIED,
      why: '看得到錯誤訊息就在欄位下面，以為這樣就夠了：沒有 `aria-describedby`，標記裡看不出這行字屬於哪一個欄位，用聽的人回到欄位時，不會知道錯在哪裡。' },
    { files: { html: booking({ ...RIGHT, field: RIGHT.field.replace('aria-describedby', 'aria-invalid="true" aria-describedby') }) }, fails: FIELD_FINE,
      why: '規格裡看到 `aria-invalid`，就直接寫在 HTML 裡：頁面一打開，還沒有填任何東西，姓名欄就說自己錯了，邊框也是紅的。它是出錯時才成立的狀態，由指令稿寫上、再拿掉。' },
  ],
  design: { mode: 'advanced', edit: 'html' },
};

// ---- stage 4: the notice, written from requirements (challenge) --------------------------------------------------------------
const NOTICE_JS = `${CHIP_JS}
${SUBMIT_JS}
// 公告：按下 #notice-close，拿掉 #notice，並把焦點移到頁面的標題（不然焦點會跟著按鈕一起消失）
document.addEventListener('click', (event) => {
  if (!event.target.closest('#notice-close')) return;
  const notice = document.getElementById('notice');
  if (notice) notice.remove();
  const title = document.getElementById('page-title');
  if (title) title.focus();
});`;
const noticePage = (notice: string) => `<main>
  <p class="bar"><button class="chip" id="theme" type="button" aria-pressed="false">深色模式</button></p>
  ${notice}
  <h1 id="page-title" tabindex="-1">訂船票：港口到燈塔島</h1>
  ${bookingForm(RIGHT)}
</main>`;
const NOTICE_TODO = '<!-- 公告寫在這裡 -->';
const noticeMarkup = (close: string) => `<div class="notice" id="notice">
    <p class="notice-text" id="notice-text">颱風接近，明天所有船班停航。</p>
    ${close}
  </div>`;
const CLOSE = '<button class="notice-close" id="notice-close" type="button" aria-label="關閉公告"><span aria-hidden="true">×</span></button>';
const NOTICE_BASE = `${TIDE_CSS}
.bar { margin: 0 0 var(--space-4); }
`;
const NOTICE_CSS_TODO = `${NOTICE_BASE}
/* 提示訊息：公告的樣式寫在這裡 */
`;
const NOTICE_BOX = `.notice { display: flex; align-items: center; gap: var(--space-3); margin: 0 0 var(--space-4); padding: var(--space-3) var(--space-4); border-radius: 8px; background-color: var(--color-notice); color: var(--color-text); }`;
const NOTICE_REST = `.notice-text { flex: 1; margin: 0; }
.notice-close { flex: none; width: 44px; height: 44px; padding: 0; border: 0; border-radius: 8px; background-color: transparent; color: inherit; font-family: inherit; font-size: 24px; cursor: pointer; }`;
const NOTICE_RING = `.notice-close:focus-visible { outline: 3px solid var(--color-focus); outline-offset: 2px; }`;
const noticeCss = (box = NOTICE_BOX, rest = NOTICE_REST, ring = NOTICE_RING) => `${NOTICE_BASE}
/* 提示訊息 */
${box}
${rest}
${ring}
`;

const NOTICE_TEXT = '公告的文字是「颱風接近，明天所有船班停航。」';
const CLOSE_ROLE = `關閉鈕的角色是 button${SIMPLE}`;
const CLOSE_NAME = `關閉鈕的名稱是「關閉公告」${SIMPLE}`;
const CLOSE_SIZE = '關閉鈕的寬與高至少 44px（本課規範）';
const NOTICE_LIGHT = '淺色主題：公告的文字與 × 達到 AA（WCAG 1.4.3）';
const RING_LIGHT = '淺色主題：關閉鈕的焦點外框和旁邊的顏色至少 3:1（WCAG 1.4.11）';
const RING_WIDTH = '焦點外框至少 2px 寬（本課規範）';
const NOTICE_FOLLOWS = '換到深色主題，公告的底色跟著 --color-notice 換（本課規範）';
const NOTICE_DARK = '深色主題：公告的文字與 × 達到 AA（WCAG 1.4.3）';
const RING_DARK = '深色主題：關閉鈕的焦點外框和旁邊的顏色至少 3:1（WCAG 1.4.11）';
const NOTICE_GONE = '按下關閉鈕，公告不見了';
const FOCUS_KEPT = `公告關掉之後，焦點移到頁面的標題${SIMPLE}`;

const noticeChallenge: WebExercise = {
  id: 'dsy12-x-notice', title: '第四關　自己做一個元件：提示訊息',
  statement: '依第四關的需求，替小潮做第四個元件「提示訊息」：一條放在頁面上方的公告，可以關掉。HTML 片段是第三關改好的訂票頁，上面多了「深色模式」，註解標出公告要寫的位置；`style.css` 已經有小潮的 token 與三個元件，公告的樣式寫在最後面。公告的容器 `id="notice"`，文字 `id="notice-text"` 寫「颱風接近，明天所有船班停航。」，關閉鈕 `id="notice-close"` 畫面上只有一個 ×，名稱是「關閉公告」。底色用 `--color-notice`，文字與 × 用 `--color-text`，顏色都讀 token，不寫色碼。關閉鈕的寬與高至少 44px，鍵盤焦點時要有自己的外框：至少 2px，顏色讀 `--color-focus`。按下關閉鈕之後的動作，指令稿已經寫好。檢查會在淺色主題量一遍，按「深色模式」，再量一遍。',
  hints: [
    'HTML 的骨架：`<div class="notice" id="notice">` 裡面一個 `<p id="notice-text">`、一個 `<button id="notice-close" type="button" aria-label="關閉公告">`。× 放進 `<span aria-hidden="true">`，它只是圖案。',
    '`.notice` 用 `display: flex` 排成一列：`background-color: var(--color-notice); color: var(--color-text);`。按鈕有瀏覽器自己的顏色，要寫 `background-color: transparent; color: inherit;` 才會跟著公告。',
    '小潮共用的焦點外框只寫給 `.btn`、`.chip` 與 `.field`，你的關閉鈕要自己寫一條 `:focus-visible`；瀏覽器預設的外框不算，它不讀 `--color-focus`，檢查也量不到。寫完按一次「深色模式」，再用預覽上方的狀態切換器選「鍵盤焦點」，看外框還在不在。',
  ],
  explanation: '參考解答：公告是一個 `<div class="notice" id="notice">`，裡面是 `<p id="notice-text">` 與 `<button id="notice-close" type="button" aria-label="關閉公告"><span aria-hidden="true">×</span></button>`；`.notice` 的底色讀 `--color-notice`、文字讀 `--color-text`，關閉鈕 44px 見方、透明的底、`color: inherit`，再加上 `.notice-close:focus-visible { outline: 3px solid var(--color-focus); outline-offset: 2px; }`。所有顏色都來自語意 token，所以你沒有替深色主題寫任何一行：淺色主題是灰 900 的字在暮紫 100 上，13.16:1；深色主題自動換成灰 100 的字在暮紫 900 上，11.92:1。焦點外框在兩個主題分別是 5.90:1 與 6.48:1。檢查的分類：文字與外框的對比是標準（A）；44px、2px 與底色跟著 token 換是本課規範（B）；角色、名稱與焦點是本站簡化的規則，沒有分類。檢查量不到的：公告的文字好不好懂、× 看起來像不像可以按、放大到 200% 時版面會不會擠壞，還要自己看一遍。其他合理的做法：關閉鈕寫出「關閉」兩個字，就不需要 `aria-label`；但這一關的名稱要求是「關閉公告」。',
  fixed: { js: NOTICE_JS },
  starter: { html: noticePage(NOTICE_TODO), css: NOTICE_CSS_TODO },
  solution: { html: noticePage(noticeMarkup(CLOSE)), css: noticeCss() },
  steps: [
    { check: 'text', selector: '#notice-text', text: '颱風接近，明天所有船班停航。', label: NOTICE_TEXT },
    { check: 'role', selector: '#notice-close', role: 'button', label: CLOSE_ROLE },
    { check: 'name', selector: '#notice-close', text: '關閉公告', label: CLOSE_NAME },
    { check: 'scale', category: 'B', selector: '#notice-close', properties: [':width', ':height'], min: 44, label: CLOSE_SIZE },
    { check: 'contrast', category: 'A', selector: '#notice-text, #notice-close', every: true, label: NOTICE_LIGHT },
    { do: 'state', selector: '#notice-close', state: 'focus-visible' },
    { check: 'contrast', category: 'A', selector: '#notice-close', part: 'outline', label: RING_LIGHT },
    { check: 'scale', category: 'B', selector: '#notice-close', properties: ['outline-width'], min: 2, label: RING_WIDTH },
    { do: 'state', selector: '#notice-close', state: 'focus-visible', on: false },
    THEME,
    { check: 'style', selector: '#notice', property: 'background-color', value: DUSK_900, label: NOTICE_FOLLOWS },
    { check: 'contrast', category: 'A', selector: '#notice-text, #notice-close', every: true, label: NOTICE_DARK },
    { do: 'state', selector: '#notice-close', state: 'focus-visible' },
    { check: 'contrast', category: 'A', selector: '#notice-close', part: 'outline', label: RING_DARK },
    { do: 'state', selector: '#notice-close', state: 'focus-visible', on: false },
    { do: 'click', selector: '#notice-close' },
    { check: 'count', selector: '#notice', count: 0, label: NOTICE_GONE },
    { check: 'focus', selector: '#page-title', label: FOCUS_KEPT },
  ],
  mistakes: [
    { files: { html: noticePage(noticeMarkup(CLOSE)), css: noticeCss(NOTICE_BOX.replace('var(--color-notice)', DUSK_100)) }, fails: NOTICE_DARK,
      why: '照設計稿把底色寫成 #ece2f8。淺色主題一點問題都沒有，換到深色主題，文字跟著 `--color-text` 變成灰 100，底色卻還是淺紫：1.11:1，公告變成一片空白。' },
    { files: { html: noticePage(noticeMarkup(CLOSE)), css: noticeCss(NOTICE_BOX.replace('var(--color-notice)', DUSK_100).replace('color: var(--color-text)', `color: ${GRAY_900}`)) }, fails: NOTICE_FOLLOWS,
      why: '底色與文字一起寫死：兩個主題都讀得清楚，所以文字的對比檢查會通過。但深色的頁面上亮著一塊淺紫，跟著 `--color-focus` 變淺的焦點外框在上面也看不見了。寫死的顏色不會知道主題換了。' },
    { files: { html: noticePage(noticeMarkup('<button class="notice-close" id="notice-close" type="button">×</button>')), css: noticeCss() }, fails: CLOSE_NAME,
      why: '畫面上看得懂的 ×，名稱就是「×」這個乘號：用聽的人不知道它關掉的是什麼。只有圖示的按鈕，要用 `aria-label` 說出它做的事。' },
    { files: { html: noticePage(noticeMarkup(CLOSE)), css: noticeCss(undefined, undefined, NOTICE_RING.replace('var(--color-focus)', 'var(--dusk-700)')) }, fails: RING_DARK,
      why: '外框直接讀基礎 token `--dusk-700`：淺色主題 5.90:1，很清楚；深色主題的公告是暮紫 900，深紫的外框畫在深紫上只有 1.80:1，用鍵盤的人找不到自己在哪裡。' },
    { files: { html: noticePage(noticeMarkup(CLOSE)), css: noticeCss(undefined, NOTICE_REST.replace('width: 44px; height: 44px;', 'width: 24px; height: 24px;')) }, fails: CLOSE_SIZE,
      why: '照圖示的大小做成 24px 見方：這剛好是 WCAG 2.5.8（AA）的下限，小潮的規格卻是 44px。公告在頁面最上方，拿著手機、站在搖晃的船上，24px 很難一次按中。' },
  ],
  design: { mode: 'challenge' },
  states: [{ selector: '#notice-close', label: '關閉鈕' }],
};

// ---- case analysis: stage 2, the spec matrix -----------------------------------------------------------------------------
const specs: CaseScenario = {
  id: 'dsy12-specs', title: '小潮的三個元件，與三條規則',
  description: '小潮 1.0 只做訂票網站真正用到的三個元件。兩個人先寫下每個元件在做什麼，再訂三條規則，決定哪些屬性要寫。三個元件都要做到的事（鍵盤焦點的外框讀 `--color-focus`、至少 44px 高、文字達到 AA）只寫一次，不放進矩陣。',
  cards: [
    { id: 'k-btn', text: '按鈕：做一件事，做完就結束，例如「訂這班船」。大多數的按鈕上有文字；船班列表上有幾個只畫圖示，例如印表機。有的按鈕負責送出表單，有的不是，例如「加一位乘客」。' },
    { id: 'k-chip', text: '切換籌碼：選或不選一項加購，例如「帶腳踏車」。選了會留著，再按一次就取消。每一個籌碼上都有文字。籌碼常放在表單裡，但從來不負責送出。' },
    { id: 'k-field', text: '文字欄位：填一項資料，例如「訂票人姓名」。欄位上方一定有看得見的標題。送出之後發現填錯，欄位下面才出現錯誤訊息；放訊息的元素一直都在頁面上，平常是空的，欄位從一開始就指向它。' },
    { id: 'k-name', text: '規則一，名稱：畫面上已經有文字，就用那段文字當名稱（按鈕與籌碼用上面的字，欄位用 `<label>`）。畫面上只有圖示、沒有文字，才寫 `aria-label`。' },
    { id: 'k-state', text: '規則二，狀態：不寫會變成另一種東西的，一開始就寫。例如 `aria-pressed`：不寫，它就只是普通的按鈕。不寫就等於「沒有」的，成立時才寫。例如 `aria-invalid`：不寫，就是沒有錯。' },
    { id: 'k-type', text: '規則三，`type`：表單裡的 `<button>` 沒有寫 `type`，按下去就會送出表單。所以不負責送出的按鈕，一律寫 `type="button"`。' },
  ],
};
const SPEC_ROWS = [
  { id: 'label', label: '<label> 元素' }, { id: 'aria-label', label: 'aria-label' }, { id: 'pressed', label: 'aria-pressed' },
  { id: 'invalid', label: 'aria-invalid="true"' }, { id: 'described', label: 'aria-describedby（指向錯誤訊息）' }, { id: 'type', label: 'type="button"' },
];
const SPEC_COLUMNS = [{ id: 'btn', label: '按鈕' }, { id: 'chip', label: '切換籌碼' }, { id: 'field', label: '文字欄位' }];
const SPEC: Record<string, string> = {
  'label|btn': 'no', 'label|chip': 'no', 'label|field': 'must',
  'aria-label|btn': 'when', 'aria-label|chip': 'no', 'aria-label|field': 'no',
  'pressed|btn': 'no', 'pressed|chip': 'must', 'pressed|field': 'no',
  'invalid|btn': 'no', 'invalid|chip': 'no', 'invalid|field': 'when',
  'described|btn': 'no', 'described|chip': 'no', 'described|field': 'must',
  'type|btn': 'when', 'type|chip': 'must', 'type|field': 'no',
};
const specExercise: CaseExercise = {
  id: 'dsy12-x-spec', kind: 'matrix', scenario: 'dsy12-specs', title: '第二關　元件規格：哪個元件要寫哪些屬性',
  statement: '依「小潮的三個元件，與三條規則」的六張卡片，填出元件規格的矩陣：六種寫法，三個元件，每一格選一個。選項是必寫（每一個這種元件，從一開始就要寫）、看情況（有些要寫、有些不寫，或只在某個時候寫）、不寫（這種元件用不到）。十八格都要填，每一格的答案都能從卡片上的事實推出來。',
  rows: SPEC_ROWS,
  columns: SPEC_COLUMNS,
  values: [{ id: 'must', label: '必寫' }, { id: 'when', label: '看情況' }, { id: 'no', label: '不寫' }],
  // Shown before the learner checks: each says which card decides it, never what to choose. Together they fix every cell.
  rules: [
    { rule: 'cell', label: '按鈕：名稱的寫法符合規則一', row: 'aria-label', column: 'btn', value: 'when', must: true },
    { rule: 'cell', label: '按鈕：type 的寫法符合規則三', row: 'type', column: 'btn', value: 'when', must: true },
    { rule: 'count', label: '按鈕：用不到的都填了不寫，用得到的都沒有漏掉', per: 'column', value: 'no', min: 4, max: 4, lines: ['btn'] },
    { rule: 'cell', label: '切換籌碼：狀態的寫法符合規則二', row: 'pressed', column: 'chip', value: 'must', must: true },
    { rule: 'cell', label: '切換籌碼：type 的寫法符合規則三', row: 'type', column: 'chip', value: 'must', must: true },
    { rule: 'count', label: '切換籌碼：用不到的都填了不寫，用得到的都沒有漏掉', per: 'column', value: 'no', min: 4, max: 4, lines: ['chip'] },
    { rule: 'cell', label: '文字欄位：名稱的寫法符合規則一', row: 'label', column: 'field', value: 'must', must: true },
    { rule: 'cell', label: '文字欄位：錯誤狀態的寫法符合規則二', row: 'invalid', column: 'field', value: 'when', must: true },
    { rule: 'cell', label: '文字欄位：錯誤訊息的寫法符合文字欄位的卡片', row: 'described', column: 'field', value: 'must', must: true },
    { rule: 'count', label: '文字欄位：用不到的都填了不寫，用得到的都沒有漏掉', per: 'column', value: 'no', min: 3, max: 3, lines: ['field'] },
  ],
  reference: SPEC,
  hints: [
    '一種寫法一種寫法來，先問：三個元件裡，誰會用到它？用不到的先填「不寫」。',
    '「必寫」和「看情況」的差別，要看卡片上的字：「每一個」「一定」「從一開始」是必寫；「有的」「才出現」「成立時」是看情況。',
    '`type="button"` 這一種，按鈕和籌碼的答案不一樣：按鈕有的負責送出，籌碼從來不負責。',
  ],
  explanation: '按鈕只有兩格看情況：只畫圖示的按鈕才寫 `aria-label`（規則一），不負責送出的才寫 `type="button"`（規則三），其餘都不寫；它做完就結束，沒有狀態可以說。切換籌碼有兩格必寫：`aria-pressed` 從一開始就寫，不寫它就只是普通的按鈕（規則二）；`type="button"` 也是每一個都寫，因為籌碼從來不負責送出。文字欄位有兩格必寫：`<label>` 給它名稱，`aria-describedby` 從一開始就指向放錯誤訊息的元素；`aria-invalid="true"` 看情況，出錯時由指令稿寫上，改好了再拿掉。十八格裡有十一格是「不寫」，這也是規格的一部分：把用不到的屬性寫明，下一個人才不會「多寫幾個比較保險」。規格不是業界標準的抄本：「每一個籌碼都寫 `type="button"`」是小潮的決定，依據是它常放在表單裡；另一個團隊可能選擇讓元件自己補上。',
  mistakes: [
    { answer: { ...SPEC, 'aria-label|btn': 'must', 'aria-label|chip': 'must', 'aria-label|field': 'must' }, rule: 'matrix.cell',
      why: '以為每個元件都寫上 `aria-label` 比較保險：它會蓋過畫面上的文字，改了按鈕的字卻忘了改它，看的人和聽的人就得到兩個名稱。畫面上已經有文字，就用那段文字。' },
    { answer: { ...SPEC, 'invalid|field': 'must' }, rule: 'matrix.cell',
      why: '把 `aria-invalid="true"` 當成欄位的固定配備：頁面一打開，每一個還沒填的欄位都說自己錯了。它是出錯時才成立的狀態，所以是看情況。' },
    { answer: { ...SPEC, 'described|field': 'when' }, rule: 'matrix.cell',
      why: '以為錯誤出現時才把欄位指向它：卡片說放訊息的元素一直都在，欄位從一開始就指向它。平常那個元素是空的，指過去也不會多念什麼；出錯時只要填上文字，關聯早就接好了。' },
    { answer: { ...SPEC, 'type|chip': 'when' }, rule: 'matrix.cell',
      why: '看到籌碼「常放在表單裡」，就寫成放進表單時才加：做元件的人不會知道它以後放在哪裡。籌碼從來不負責送出，每一個都寫，就不必記得哪一個在表單裡。' },
  ],
};

// ---- case analysis: stage 5, documentation and the version plan -------------------------------------------------------------
const docs: CaseScenario = {
  id: 'dsy12-docs', title: '小潮的三份文件，與更新的規則',
  description: '小潮的文件只有三份。每一項變更發布之前，兩個人照同樣的規則決定要動哪幾份：每一項都寫進變更紀錄；元件文件頁上的說明、範例或規格，如果因為這一項變得不對或不完整，就更新文件頁；使用者要改自己的寫法時，不論是現在就要改，還是以後才要改，都附上遷移指南，同時把文件頁換成新的寫法。下面的決策表照這個規則寫成；表中的「？」要在練習中補完。這是小潮自己的規則，不是業界規定。',
  tables: [{
    id: 'three', title: '三份文件各回答一個問題', head: ['文件', '讀的人在問', '寫什麼'],
    rows: [
      ['元件文件頁（每個元件一頁）', '這個元件現在怎麼用？', '何時用、可以照抄的範例、規格表、無障礙的要求'],
      ['變更紀錄（整個小潮一份）', '這一版變了什麼，跟我有關嗎？', '每一版的日期，照 DSY09 的六種分類列出改了什麼'],
      ['遷移指南（需要改寫時才有）', '我要怎麼從舊寫法換過去？', '舊寫法與新寫法的對照、最早哪一版移除'],
    ],
  }],
  decisionTables: [{
    id: 'update', title: '這一項變更，要更新哪些文件',
    conditions: [
      { id: 'page', label: '文件頁會變得不對或不完整嗎', values: ['會', '不會'] },
      { id: 'rewrite', label: '使用者要改自己的寫法嗎', values: ['不用', '以後要', '現在就要'] },
    ],
    actions: [
      { id: 'log', label: '寫進變更紀錄' }, { id: 'doc', label: '更新元件文件頁' }, { id: 'guide', label: '附上遷移指南' },
    ],
    rules: [
      { id: 'R1', when: { page: '不會', rewrite: '不用' }, then: ['log'] },
      { id: 'R2', when: { page: '會', rewrite: '不用' }, then: ['log', 'doc'] },
      { id: 'R3', when: { rewrite: '以後要' }, then: ['log', 'doc', 'guide'] },
      { id: 'R4', when: { rewrite: '現在就要' }, then: ['log', 'doc', 'guide'] },
    ],
  }],
};
/** One rule as a learner fills it: its two conditions and the documents it picks (an action's id never repeats a condition's). */
const fill = (rule: string, page: string, rewrite: string, actions: string[]): Record<string, string> => ({
  [`${rule}.page`]: page, [`${rule}.rewrite`]: rewrite,
  ...Object.fromEntries(['log', 'doc', 'guide'].map(a => [`${rule}.${a}`, actions.includes(a) ? 'yes' : 'no'])),
});
const docsExercise: CaseExercise = {
  id: 'dsy12-x-docs', kind: 'decision-table', scenario: 'dsy12-docs', table: 'update', title: '第五關之一　文件：每一項變更要更新哪幾份',
  statement: '依情境說明的規則，補完決策表的 R2 與 R3：先選條件（選「－」表示不論這個條件是什麼），再選三份文件各要不要動。補完之後，表要涵蓋每一種情況、沒有矛盾，而且每種情況選出的文件都符合規則。判斷 R3 時可以想一個例子：1.1.0 把一個舊的 token 名字標成廢棄，它到 2.0.0 才會拿掉。',
  blanks: [{ rule: 'R2' }, { rule: 'R3' }],
  hints: [
    '兩個條件一共有六種組合。R1 涵蓋一種，R4 不論文件頁變不變，涵蓋兩種。還有哪三種沒有規則？',
    '剩下的三種裡，兩種是「以後要改寫法」，可以寫成同一條規則。',
    '標成廢棄的那一天，舊寫法還能用。讀的人那一天需要知道怎麼換嗎？再讀一次規則裡「不論」那一句。',
  ],
  explanation: 'R2 是「文件頁會變、使用者不用改」：例如新增一個元件，寫進變更紀錄，也要有它的文件頁，但沒有人需要搬家。R3 是「不論文件頁、使用者以後要改」：三份都動。展開之後，R1、R2 各涵蓋一種組合，R3、R4 各涵蓋兩種，合起來剛好六種。R3 和 R4 的動作一樣，這正是重點：遷移指南在標示廢棄的那一版就要準備好，不是等到移除的那一版。從廢棄到移除之間的幾個月，就是留給使用者改寫法的時間；如果那時候還不知道換成什麼，這段時間就白費了。SemVer 2.0.0 的常見問題也建議：廢棄時先更新文件，並發一個次版號。',
  mistakes: [
    { answer: { ...fill('R2', '會', '不用', ['log', 'doc']), ...fill('R3', '-', '以後要', ['log', 'doc']) }, rule: 'decision.differs',
      why: 'R3 沒有附遷移指南：覺得舊寫法還能用，等真的要移除再寫。可是公告廢棄就是請大家現在開始換，沒有說換成什麼，大家只能等。' },
    { answer: { ...fill('R2', '會', '不用', ['log', 'doc']), ...fill('R3', '會', '以後要', ['log', 'doc', 'guide']) }, rule: 'decision.incomplete',
      why: 'R3 只寫了文件頁會變的情況：「文件頁不變、以後要改」沒有任何規則。規則說的是「不論」，這個條件要選「－」。' },
    { answer: { ...fill('R2', '-', '不用', ['log', 'doc']), ...fill('R3', '-', '以後要', ['log', 'doc', 'guide']) }, rule: 'decision.contradiction',
      why: 'R2 不看文件頁：「文件頁不變、使用者不用改」同時落在 R1（只寫變更紀錄）與 R2（連文件頁也要改），同一件事查到兩種做法。' },
    { answer: { 'R2.page': '會', 'R2.rewrite': '不用' }, rule: 'decision.missing', why: '只填了 R2 的條件，R2 的動作與整條 R3 都還沒有選。' },
  ],
};

const plan: CaseScenario = {
  id: 'dsy12-plan', title: '1.0.0 之後的十張工作單',
  description: '小潮 1.0.0 已經發布：三個元件、兩個主題、三份文件裡的前兩份。它的承諾和 DSY09 一樣：token 與元件的名稱、標記契約（頁面要寫哪些 HTML）、規格上的尺寸，都算承諾。文件和樣式放在同一個套件一起發布，所以只改文件也要發一版。接下來排了三次發布：1.0.1 這週發，只放修正；1.1.0 下個月發，可以新增，也可以把舊的寫法標成廢棄；2.0.0 半年後發，可以移除與更動承諾。另外有兩條規矩：要移除的東西，先在 1.1.0 標示廢棄、說明換成什麼，到 2.0.0 才移除；已經發布的版本，內容不再改動。',
  cards: [
    { id: 'w-ring', text: '深色主題裡，籌碼的焦點外框讀錯了 token，和規格寫的 `--color-focus` 不一樣。改成讀對的。' },
    { id: 'w-swap', text: '把已經發布的 1.0.0 檔案，換成修好焦點外框的那一份。版本號不變，渡輪的網站就不必升級。' },
    { id: 'w-notice', text: '加入第四關做好的「提示訊息」元件，連同它的文件頁。' },
    { id: 'w-remove', text: '拿掉 token 的舊名字 `--chip-on-bg`。' },
    { id: 'w-sample', text: '文件頁的文字欄位範例漏了 `aria-describedby`，照抄的頁面都少了它。元件沒有問題，只改文件。' },
    { id: 'w-alias', text: '加上新名字 `--chip-pressed-bg`，讓舊名字 `--chip-on-bg` 指向它。兩個名字都能用。' },
    { id: 'w-now', text: '`--color-danger` 直接改名成 `--color-error`，不留舊名字：反正現在只有一個網站在用。放進 1.1.0。' },
    { id: 'w-above', text: '錯誤訊息改放在欄位的上面。樣式跟著改，舊頁面的 HTML 如果不搬，版面就會亂掉。' },
    { id: 'w-mark', text: '在變更紀錄的「廢棄」寫上 `--chip-on-bg`，並附上遷移指南。' },
    { id: 'w-contrast', text: '加上第三個主題「高對比」，頁面寫了 `data-theme="contrast"` 才會用到。' },
  ],
};
const PLAN: Record<string, string> = {
  'w-ring': 'patch', 'w-sample': 'patch',
  'w-notice': 'minor', 'w-alias': 'minor', 'w-mark': 'minor', 'w-contrast': 'minor',
  'w-remove': 'major', 'w-above': 'major',
  'w-swap': 'back', 'w-now': 'back',
};
const planExercise: CaseExercise = {
  id: 'dsy12-x-plan', kind: 'classify', scenario: 'dsy12-plan', title: '第五關之二　版本計畫：十張工作單排進哪一版',
  statement: '替 1.0.0 之後的十張工作單排出版本計畫：每一張排進 1.0.1、1.1.0 或 2.0.0；違反兩條規矩、不能照寫的做法去做的，退回。一件事可能拆成好幾張工作單，前後要排得起來。',
  items: ['w-ring', 'w-swap', 'w-notice', 'w-remove', 'w-sample', 'w-alias', 'w-now', 'w-above', 'w-mark', 'w-contrast'],
  categories: [{ id: 'patch', label: '1.0.1' }, { id: 'minor', label: '1.1.0' }, { id: 'major', label: '2.0.0' }, { id: 'back', label: '退回，換個做法' }],
  answer: PLAN,
  hints: [
    '先找出和 `--chip-on-bg` 有關的三張，它們是同一次改名的三個步驟。哪些可以一起發，哪一張必須等？',
    '「加上」不會讓任何舊頁面壞掉；「拿掉」和「不搬就會亂」會。',
    '退回的兩張，各違反一條規矩。一張動了已經發布的版本，一張沒有先標示廢棄。',
  ],
  explanation: '1.0.1 有兩張：焦點外框改回規格、文件範例補上漏掉的屬性，都是修正；只改文件也要發一版，因為文件和套件一起發布，讀的人才知道哪一版的範例是對的。1.1.0 有四張：新元件、新主題、新名字，舊頁面完全不受影響；標示廢棄也在這一版，和新名字同時出現，讀的人一看到「別再用」，就有東西可以換。2.0.0 有兩張：拿掉舊名字，以及改變標記契約。錯誤訊息換位置聽起來只是樣式，但舊頁面的 HTML 不搬就會亂，所以是更動承諾。退回兩張：換掉 1.0.0 的檔案，裝過 1.0.0 的人就有兩種不同的 1.0.0，正確的做法是發 1.0.1；直接改名的 `--color-danger`，不管有幾個網站在用都會讓舊寫法失效，正確的做法是和 `--chip-on-bg` 一樣分三步。版本計畫的價值在排在一起看：改名的三個步驟橫跨兩個版本，少了中間那一版，使用者就沒有時間搬家。',
  mistakes: [
    { answer: { ...PLAN, 'w-mark': 'major' }, rule: 'classify.category',
      why: '把公告和移除排在同一版：使用者看到「廢棄」的時候，舊名字已經不見了。廢棄要比移除早至少一個次版號，中間的時間才夠改寫法。' },
    { answer: { ...PLAN, 'w-remove': 'minor' }, rule: 'classify.category',
      why: '新名字在 1.1.0 已經有了，就順手把舊名字拿掉：寫著 `--chip-on-bg` 的頁面，升級到一個「只新增」的版本，顏色卻不見了。移除要等 2.0.0。' },
    { answer: { ...PLAN, 'w-swap': 'patch' }, rule: 'classify.category',
      why: '內容確實是修正，所以排進 1.0.1？卡片寫的做法是換掉 1.0.0、版本號不變。同一個版本號有兩份不同的內容，出了問題沒有人說得清楚自己裝的是哪一份。修正本身就是另一張工作單。' },
    { answer: { ...PLAN, 'w-now': 'minor' }, rule: 'classify.category',
      why: '只有一個網站在用，就覺得直接改名沒關係：那一個網站升級之後，所有讀 `--color-danger` 的錯誤訊息都拿不到顏色。用的人少，代表搬家容易，不代表可以跳過廢棄。' },
    { answer: { ...PLAN, 'w-above': 'minor' }, rule: 'classify.category',
      why: '把換位置當成樣式的小調整：小潮承諾的是標記契約，舊頁面照文件寫的 HTML 不改就會亂，這是更動承諾，不管看起來多小。' },
  ],
};

// ---- the lesson ----------------------------------------------------------------------------------------------------------
export const DSY12: LessonContent = {
  lessonId: 'DSY12',
  motivation: '島嶼生活集團讓渡輪業務獨立，成立一家新公司：島嶼渡輪。新公司不能再用集團的設計系統「潮汐」，訂票網站的按鈕、籌碼與表單，一夕之間沒有了來源。團隊只有一位設計師和一位工程師，開航季就在眼前。這一課你要替他們做一套小小的「小潮」：自己的品牌色、白天與夜航各一個主題、三個寫好規格的元件，再自己完成第四個，最後寫出文件的結構與 1.0.0 之後的版本計畫。前面學過的做法，會在同一個產品上合起來用。',
  sections: [
    {
      id: 'dsy12-s-brief', title: '專題說明：替島嶼渡輪做一套「小潮」',
      blocks: [
        { type: 'p', text: '島嶼渡輪、小潮和它的顏色都是虛構的。這家新公司只有一個產品：訂船票的網站。離開集團之後，潮汐的元件與品牌色都不能再用，網站要有自己的樣子；夜航的乘客會在昏暗的船艙裡看手機，所以從第一天起就要有淺色與深色兩個主題。' },
        { type: 'p', text: '先回答一個問題：兩個人、一個網站，需要設計系統嗎？依 DSY01 的決策表，一個產品、5 人以下、相同的元件經常重做（渡輪每一季換航線，訂票頁就跟著重做），該做的是元件庫，還不到設計系統。所以小潮很小：沒有專人維護，也沒有提案流程。兩個人只多做了三件便宜的事：把值寫成 token，主題才換得動；把元件的規格寫下來，下次才不會重新決定；替它寫文件、編版本，接手的人才知道什麼變了。大家順口叫它迷你設計系統。等到人多了、要決定誰可以改什麼，才需要「治理與貢獻流程」那一課的做法。' },
        { type: 'table', head: ['關卡', '做出什麼', '用到的課'], rows: [
          ['第一關　token 架構', '三層 token，淺色與深色都讀得清楚', 'DSY02、DSY03、DSY04'],
          ['第二關　元件規格', '三個元件各要寫哪些屬性', 'DSY05、DSY06、DSY07'],
          ['第三關　標記契約', '照規格改好的訂票表單', 'DSY07'],
          ['第四關　自己做元件', '一個可以關掉的公告，兩個主題都能用', 'DSY04、DSY05、DSY07'],
          ['第五關　文件與版本計畫', '每一項變更動哪些文件、排進哪一版', 'DSY08、DSY09'],
        ] },
        { type: 'p', text: '每一關的頁面都從前一關的參考解答開始：第三關的樣式表，就是第一關選好的 token 加上第二關規格裡的三個元件；第四關的頁面，是第三關改好的表單。所以你可以照順序做，不必帶著自己前一關的答案。第一關用控制面板作答，第三關直接改 HTML，第四關自己寫 HTML 與 CSS，第二關與第五關是個案分析。' },
        { type: 'callout', tone: 'note', title: '檢查的分類', text: '設計檢查前面的標籤和前面幾課相同：A 標準，只寫出實際量到的 WCAG 成功準則，這一課是 1.4.3（文字對比）與 1.4.11（非文字對比）；B 本課規範，小潮自己訂的規則，例如關閉鈕至少 44px。這一課沒有用到 C 設計指引。角色、名稱、標籤與焦點的檢查沒有分類：它們是本站依 HTML 推出的簡化規則，不是螢幕閱讀器的輸出。' },
      ],
    },
    {
      id: 'dsy12-s-tokens', title: '第一關　token 架構：三層，兩個主題',
      blocks: [
        { type: 'p', text: 'token 架構說的是：一個顏色從色票走到畫面，中間經過哪幾個名字，每一個名字由誰決定。小潮沿用 DSY03 的三層，再加上 DSY04 的主題。兩件事合在一起，就多了一個問題：換主題時，哪一層要動？' },
        { type: 'table', head: ['層', '小潮的例子', '深色主題要覆寫嗎'], rows: [
          ['基礎 token', '`--red-700: #b3261e`', '不要：色票不知道有主題'],
          ['語意 token', '`--color-danger: var(--red-700)`', '兩個主題需要不同的值，才要'],
          ['元件 token', '`--tag-off-text: var(--color-danger)`', '不要：跟著語意 token 走'],
        ] },
        { type: 'example', id: 'dsy12-sailings' },
        { type: 'p', text: '紅 700 和白色的對比是 6.53:1，和深色主題的灰 900 只有 2.51:1，所以深色主題讓 `--color-danger` 改指向紅 300（8.35:1）。只覆寫了這一個語意 token，停航標籤就跟著換，以後所有用到 `--color-danger` 的元件也會一起換。這一課寫出的對比值，都依 WCAG 的公式計算，無條件捨去到小數兩位。' },
        { type: 'p', text: '小潮的品牌色叫「暮紫」，和書店的藍、咖啡的青綠都不同；標誌用的是暮紫 500。色階怎麼排在 UI09，深色主題怎麼設計在 UI13，這裡直接用排好的色票。設計師的第一個想法很自然：標誌是什麼顏色，按鈕就是什麼顏色，兩個主題都一樣。第一關的樣本頁就照這個想法設好了，你要用面板做出三種決定：' },
        { type: 'list', items: [
          '同一個顏色，放在白色上和放在灰 900 上，對比完全不同。主要動作色在兩個主題，各該指向暮紫的哪一格？',
          '覆寫越少，以後要記得的事越少。有沒有一格灰，在兩個主題都夠清楚，欄位的邊框就不必覆寫？',
          '籌碼的底色該指向誰：基礎的色票、按鈕的元件 token，還是語意 token？三種寫法在淺色主題裡可以長得一模一樣，要換主題、或只改其中一個元件時，才看得出差別。',
        ] },
        { type: 'callout', tone: 'tip', title: '單一來源還在嗎', text: '小潮只有一個網站，token 直接寫在一份 CSS 裡，那一份就是單一來源，不需要 DSY10 的管線。哪一天島嶼渡輪要做 App，再把 token 搬到一份共用的檔案、由管線產生 CSS。先用最便宜、又只有一個地方能改的做法。' },
      ],
    },
    {
      id: 'dsy12-s-components', title: '第二、三關　元件規格與標記契約',
      blocks: [
        { type: 'p', text: '元件規格要讓兩個人照著做，會做出同一個東西。樣子已經由 token 決定，剩下的是標記：名稱從哪裡來、有哪些狀態、在表單裡按下去會發生什麼。小潮 1.0 有三個元件，前兩個你在 DSY05 與 DSY07 見過，文字欄位是新的。' },
        { type: 'example', id: 'dsy12-specs' },
        { type: 'p', text: '規則二值得多看一次。`aria-pressed` 和 `aria-invalid` 都是狀態，一個要從頭寫到尾，一個平常不寫，差別在「不寫」的意思。依 ARIA 1.2，沒有 `aria-pressed` 的按鈕就不是切換鈕，所以沒選取也要寫 `false`；`aria-invalid` 的預設值就是 `false`，不寫等於沒有錯，所以出錯時才寫。寫規格時，替每一個屬性問這一句，就知道該填「必寫」還是「看情況」。' },
        { type: 'p', text: '文字欄位比按鈕多了一件事：它會出錯。錯誤訊息畫在欄位下面，看得到的人自然知道它在說哪一欄；標記裡卻要有人把兩者接起來。下面是島嶼渡輪「查訂位」的欄位，已經照規格寫好：' },
        { type: 'example', id: 'dsy12-lookup' },
        { type: 'p', text: '欄位有兩條線接到文字。`<label>` 給它名稱，回答「這一欄是什麼」；`aria-describedby` 給它說明，回答「還有什麼要知道」。說明的線從一開始就接好，指向一個空的 `<p>`；出錯時，指令稿只要填上文字、標上 `aria-invalid="true"`，再把焦點移回欄位。為什麼那個 `<p>` 平常要是空的，而不是先寫好訊息再藏起來？因為依名稱計算的規格（Accessible Name and Description Computation），被 `aria-describedby` 直接指到的元素，就算是 `hidden`，裡面的文字也算數：先寫好，欄位就一直帶著一段還沒發生的錯誤。' },
        { type: 'callout', tone: 'warning', title: '看起來一樣，標記可能完全不同', text: '第三關的訂票表單，是工讀生照著第一關的樣子做出來的。畫面幾乎看不出問題，用滑鼠也能選、能填。差別要等到用鍵盤、用聽的，或把籌碼放進表單之後才會出現。樣式表只保證樣子；規格寫下來，別人才有辦法照著檢查標記。' },
      ],
    },
    {
      id: 'dsy12-s-notice', title: '第四關　自己做一個元件：提示訊息',
      blocks: [
        { type: 'p', text: '颱風要來了，島嶼渡輪需要在訂票頁上方放一條公告，看過可以關掉。小潮沒有這個元件，這一關由你從需求做出來：HTML 片段與 CSS 都自己寫，按下關閉鈕之後的動作已經寫在指令稿裡。token 都準備好了，公告的底色是 `--color-notice`：淺色主題指向暮紫 100，深色主題指向暮紫 900。' },
        { type: 'table', head: ['需求', '檢查怎麼量'], rows: [
          ['1. 容器 `id="notice"`，文字 `id="notice-text"`：「颱風接近，明天所有船班停航。」', '文字完全相同'],
          ['2. 底色讀 `--color-notice`，文字與 × 讀 `--color-text`', '兩個主題的文字對比（A，WCAG 1.4.3）；換主題後底色跟著換（B）'],
          ['3. 關閉鈕 `id="notice-close"` 是原生按鈕，畫面上只有 ×，名稱是「關閉公告」', '角色與名稱（本站簡化的規則）'],
          ['4. 關閉鈕的寬與高至少 44px', '量出來的寬與高（B）'],
          ['5. 關閉鈕有自己的焦點外框，至少 2px，顏色讀 `--color-focus`', '強制成鍵盤焦點，在兩個主題各量一次：3:1（A，WCAG 1.4.11）；寬度（B）'],
          ['6. 按下關閉鈕，公告消失，焦點移到頁面的標題', '真的按一次，再看公告與焦點'],
        ] },
        { type: 'p', text: '第 4 項為什麼是本課規範，不是標準？WCAG 2.2 的 2.5.8（AA）要求的是 24px 見方，還有一些例外；44px 是 2.5.5（AAA）的數字，小潮自己選了比較嚴的那一個。寫規格時把「標準要求的」和「我們自己決定的」分開，以後有人想改 44px，才知道那是可以討論的。' },
        { type: 'p', text: '第 2 項與第 5 項都要在兩個主題各量一次。只在淺色主題看過的元件，等於只測了一半；會出錯的，通常是那些在淺色主題裡看起來完全正常的寫法。做完之後自己按一次「深色模式」，再用預覽上方的狀態切換器替關閉鈕選「鍵盤焦點」，看看外框還在不在。' },
        { type: 'callout', tone: 'note', title: '這條公告需要 role="status" 嗎', text: '不需要。`role="status"` 是即時區域，用在頁面打開之後才出現或改變的訊息（IXD06）。這條公告和頁面一起載入，用聽的人照順序讀就會讀到；加上 `role="status"`，通常也不會讓它一打開就被念出來。元件的規格要寫清楚這一點：同樣是提示訊息，「送出成功」那一種就需要。' },
      ],
    },
    {
      id: 'dsy12-s-release', title: '第五關　文件與版本計畫，和檢查量不到的事',
      blocks: [
        { type: 'p', text: '三個元件、兩個主題，加上文件，就是小潮 1.0.0。只有兩個人，為什麼還要寫文件？因為三個月後的自己，也是一個沒參加討論的人。DSY08 談過一頁文件裡有什麼，這裡往外看一層：哪一種問題該去哪一份文件找答案，又是誰讓它過期。' },
        { type: 'example', id: 'dsy12-docs' },
        { type: 'p', text: '三份文件過期的方式不同。變更紀錄只會往上加，已經寫好的不再改；元件文件頁永遠描述現在這一版，一不更新就開始說謊；遷移指南最容易被拖延，因為寫它的那一天，舊的寫法明明還能用。所以小潮把「什麼時候要動哪一份」寫成決策表，發布前照著查，不靠記性。' },
        { type: 'p', text: '版本計畫則往後看：接下來的變更，分幾次、照什麼順序交到使用者手上。DSY09 教過一項變更該加哪一個數字；這裡多了時間。要拿掉的東西，先在次版號標示廢棄，留一段時間，才在主版號移除。SemVer 2.0.0 的常見問題也這樣建議：移除之前，至少要有一個次版號帶著廢棄的標示。所以一次改名不是一件工作，而是橫跨兩個版本的三件工作：' },
        { type: 'example', id: 'dsy12-plan' },
        { type: 'p', text: '五關做完，島嶼渡輪就有了自己的小潮。交付之前，照實寫下檢查過什麼、沒檢查什麼：' },
        { type: 'table', head: ['這一課的檢查量到了', '分類', '量不到'], rows: [
          ['兩個主題裡，幾組文字、邊框與外框的對比', '標準（A）', '其他頁面與狀態；夜裡調暗的螢幕上看起來如何'],
          ['44px、2px、顏色跟著 token 換', '本課規範（B）', '這些數字適不適合別的產品'],
          ['名稱、角色、標籤、焦點的位置', '本站簡化的規則', '螢幕閱讀器實際念出什麼'],
          ['按下去、送出去之後的結果', '頁面的行為', '真的使用者看不看得懂公告與錯誤訊息'],
        ] },
        { type: 'callout', tone: 'warning', title: '檢查通過，不等於符合 WCAG', text: '每一關都通過，表示量到的那幾項在這幾個畫面上沒有問題，不表示小潮或訂票網站符合 WCAG。發布 1.0.0 之前，還要只用鍵盤走一次訂票、用電腦與手機的螢幕閱讀器各聽一次、放大到 200% 看一次，也請真的乘客試一次。還沒做的，寫進文件裡，不要省略。' },
      ],
    },
  ],
  examples: [],
  exercises: [],
  quiz: [
    {
      id: 'dsy12-q1', prompt: '小潮的標誌是暮紫 500：和白色 3.77:1，和深色主題的灰 900 是 4.35:1。設計師希望按鈕也用它。哪一種做法符合 token 架構，文字又讀得清楚？',
      options: [
        '把 `--dusk-500` 的色碼直接調深，標誌和按鈕一起換成新的顏色',
        '兩個主題都用暮紫 500，再把按鈕的字加粗',
        '500 留給標誌，`--color-action` 在兩個主題各指向別格',
        '按鈕直接讀 `--dusk-700`，不經過語意 token',
      ],
      answer: 2,
      explanation: '暮紫 500 的明度在中間，兩個主題都不到一般文字的 4.5:1。它可以留在色票裡給標誌用，主要動作色由語意 token 在每個主題各指向一格看得清楚的。調深色碼會連標誌一起改，而且一個值很難同時適合兩個主題；加粗沒有改變對比，16px 的粗體也不算大型文字；直接讀 `--dusk-700`，換了主題就換不動。',
    },
    {
      id: 'dsy12-q2', prompt: '籌碼的 `--chip-on-bg` 指向 `--button-bg`。今天籌碼和按鈕同色，兩個主題都沒有問題。這樣接，什麼時候會出事？',
      options: [
        '只想改按鈕的底色時，籌碼跟著一起變',
        '切換到深色主題時，籌碼會停在淺色主題的值',
        '頁面一載入就會出錯：元件 token 不能指向元件 token',
        '暮紫的色階改版時，籌碼不會跟著更新',
      ],
      answer: 0,
      explanation: '`--button-bg` 是按鈕自己的旋鈕，哪一天按鈕單獨改色，指向它的籌碼就會一起變，而改的人不會想到。換主題與改色階都會沿著這條鏈傳下去，所以看不出問題；CSS 也不會阻止你這樣寫。同色不代表是同一個決定：兩個元件都去讀語意 token，才各自獨立。',
    },
    {
      id: 'dsy12-q3', prompt: '小潮的規格說：籌碼沒選取時，也要寫 `aria-pressed="false"`；欄位沒出錯時，`aria-invalid` 就不寫。兩個都是狀態，為什麼規定不同？',
      options: [
        '`aria-invalid` 只能由指令稿寫，寫在 HTML 裡的不算數',
        '`aria-pressed` 會改變籌碼的底色，`aria-invalid` 不會改變任何樣子',
        '兩個都可以省略，這只是小潮團隊自己的習慣，沒有特別的理由',
        '不寫 `aria-pressed` 就不是切換鈕，不寫 `aria-invalid` 就是沒有錯',
      ],
      answer: 3,
      explanation: '差別在「不寫」代表什麼。沒有 `aria-pressed` 的按鈕只是普通的按鈕，聽的人不會知道它可以選取，所以沒選取也要寫 `false`。`aria-invalid` 的預設值就是 `false`，不寫等於沒有錯，出錯時再由指令稿寫上。小潮的樣式會跟著這兩個屬性變，但那是它們的用途之一，不是規定不同的理由。',
    },
    {
      id: 'dsy12-q4', prompt: '訂票表單裡，乘客只是按了一下「帶腳踏車」，姓名欄就跳出「請填寫訂票人姓名」。籌碼的標記是 `<button class="chip" aria-pressed="false">`。最可能的原因是什麼？',
      options: [
        '指令稿把籌碼誤認成姓名欄，拿它的內容去檢查',
        '籌碼沒有寫 `type`，在表單裡就成了送出鈕',
        '`aria-pressed` 變成 `true` 的時候，瀏覽器會自動送出表單',
        '姓名欄少了 `aria-describedby`，所以訊息提早出現',
      ],
      answer: 1,
      explanation: '`<button>` 的 `type` 預設是 `submit`，放在表單裡，按下去就送出；送出時姓名還是空的，於是出現錯誤。寫上 `type="button"` 就好。`aria-pressed` 只說明狀態，不會讓瀏覽器做任何事；`aria-describedby` 把說明接到欄位上，也不決定訊息什麼時候出現。單獨測試籌碼時看不到這個問題，放進表單才會發生。',
    },
    {
      id: 'dsy12-q5', prompt: '有人交來一個公告元件：底色寫死 #ece2f8，文字讀 `--color-text`。他說：「我量過了，對比有 13.16:1。」你接著要做的第一件事是什麼？',
      options: [
        '請他把數字再量一次，確認沒有算錯',
        '把文字也寫死成深灰色，這樣兩個值就不會互相影響',
        '切換到深色主題，再量一次',
        '13.16:1 已經超過 AAA，可以直接發布',
      ],
      answer: 2,
      explanation: '13.16:1 是淺色主題的數字。深色主題裡 `--color-text` 會變成淺色，底色卻還是淺紫，對比掉到 1.11:1。在一個主題量到的數字，不能代表另一個主題。把文字也寫死，數字會好看，但公告從此不跟著主題走，也不再是用 token 做的元件。',
    },
    {
      id: 'dsy12-q6', prompt: '第四關的檢查全部通過。下面哪一句可以寫進「提示訊息」的文件頁？',
      options: [
        '兩個主題的文字與焦點外框都量過對比；還沒有用螢幕閱讀器試過',
        '這個元件完全符合 WCAG 2.2 的每一條準則',
        '放上這個元件的頁面，就不必再檢查無障礙',
        '已經通過自動檢查，使用者一定看得懂公告的內容',
      ],
      answer: 0,
      explanation: '文件要寫量過什麼、還沒試過什麼。檢查只量了兩個主題裡的幾組對比、大小、名稱與按下去的結果，不代表符合 WCAG 的每一條準則；元件做對，頁面的其他部分仍要各自檢查；公告好不好懂，要找人讀過才知道。把沒做的寫出來，下一個人才知道從哪裡接手。',
    },
    {
      id: 'dsy12-q7', prompt: '小潮要把 token `--chip-on-bg` 改名成 `--chip-pressed-bg`。1.1.0 讓兩個名字都能用，2.0.0 才拿掉舊的。1.1.0 的文件應該怎麼寫？',
      options: [
        '變更紀錄寫「移除：`--chip-on-bg`」，提早讓大家有心理準備',
        '變更紀錄寫「修正：統一籌碼的命名」，其他都不必改',
        '先不寫：舊名字還能用，等 2.0.0 再一起說明，免得使用者擔心',
        '變更紀錄寫「廢棄」，附上遷移指南，文件頁換成新名字',
      ],
      answer: 3,
      explanation: '使用者以後要改寫法，所以三份文件都動：變更紀錄的「廢棄」說舊名字將來會拿掉，「新增」說有了新名字；遷移指南說換成什麼；文件頁的範例換成新名字，免得還有人照抄舊的。寫「移除」是錯的，它在 1.1.0 還能用；寫「修正」或不寫，使用者要等到 2.0.0 顏色不見了才知道。',
    },
    {
      id: 'dsy12-q8', prompt: '島嶼渡輪只有兩個人，小潮沒有提案流程，也沒有定期的審查會議，但有規格、文件與版本。這樣的安排合理嗎？',
      options: [
        '不合理：沒有提案流程，就不能發布 1.0.0',
        '合理：兩個人當面就能決定，人多了再補上流程',
        '合理：發布 1.0.0 之後就不會再改，所以不需要流程',
        '不合理：應該把流程和會議都訂好，再開始做第一個元件',
      ],
      answer: 1,
      explanation: '設計系統的成本要和團隊的大小相稱。兩個人坐在一起，用講的就能決定誰改什麼，提案與審查只會拖慢；規格、文件與版本卻不同，它們是寫給沒參加討論的人看的，包括三個月後的自己。等到人多了、意見不同了，再參考「治理與貢獻流程」補上。發布 1.0.0 不代表不再改，所以才需要版本計畫。',
    },
  ],
  visualization: {
    kind: 'challenge-stages', title: '島嶼渡輪的「小潮」：五個關卡',
    stages: [
      {
        title: 'token 架構', concepts: ['DSY02', 'DSY03', 'DSY04'],
        goal: '三層 token，兩個主題：主要動作色在淺色與深色各指向一格看得清楚的暮紫，欄位邊框找一格不必覆寫的灰，籌碼讀語意 token。',
        detail: '標誌的暮紫 500 在兩個主題都差一點才到 4.5:1：品牌色不一定就是按鈕的顏色。元件 token 指向色票，換不動主題；指向別的元件，會跟著不相干的改動一起變。',
      },
      {
        title: '元件規格', concepts: ['DSY05', 'DSY06', 'DSY07'],
        goal: '按鈕、切換籌碼與文字欄位，各要寫哪些屬性：必寫、看情況，還是不寫。',
        detail: '每一格都從卡片上的事實推出來。不寫會變成另一種東西的狀態（aria-pressed）一開始就寫；不寫就等於沒有的（aria-invalid）成立時才寫。用不到的屬性，也寫明「不寫」。',
      },
      {
        title: '標記契約', concepts: ['DSY07'],
        goal: '把照樣子做出來的訂票表單，改成照規格：原生按鈕、看得見的標題、從一開始就接好的錯誤訊息。',
        detail: '樣式與指令稿一行都不改，標記寫對，樣子、鍵盤與狀態就一起對了。放進表單的籌碼要寫 type="button"，不然按一下就送出。',
      },
      {
        title: '自己做元件', concepts: ['DSY04', 'DSY05', 'DSY07'],
        goal: '從六項需求做出可以關掉的公告：只用語意 token，兩個主題都讀得清楚，關閉鈕有名稱、夠大，焦點外框看得見。',
        detail: '每一項都在淺色主題量一次，換到深色主題再量一次。寫死的顏色在淺色主題通常沒有問題，換了主題才出事。',
      },
      {
        title: '文件與版本計畫', concepts: ['DSY08', 'DSY09'],
        goal: '決定每一項變更要動哪幾份文件，再把 1.0.0 之後的十張工作單排進 1.0.1、1.1.0 與 2.0.0。',
        detail: '遷移指南在標示廢棄的那一版就要準備好。要移除的東西，先在次版號標示廢棄，才在主版號拿掉；已經發布的版本不再改動。',
      },
    ],
  },
  webCode: {
    modes: ['intermediate', 'advanced', 'challenge'],
    examples: [sailings, lookup],
    exercises: [exTokens, exMarkup, noticeChallenge],
  },
  cases: {
    scenarios: [specs, docs, plan],
    exercises: [specExercise, docsExercise, planExercise],
  },
};
