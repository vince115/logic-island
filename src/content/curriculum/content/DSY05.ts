import type { CaseExercise, CaseScenario } from '@/lib/case/types';
import { designExample, designExercise } from '@/lib/webcode/controls';
import type { WebControl } from '@/lib/webcode/lesson';
import type { LessonContent } from '../schema';

/*
 * DSY05 元件解剖：結構、變體、狀態 (DSY-2). An intermediate lesson of the design-systems island: the button of 潮汐 (Tide,
 * the design system of 島嶼生活集團) taken apart into its parts (container, label, icon, focus ring), its variants
 * (`.btn--primary`, `.btn--quiet`), its size (`.btn--sm`) and its states, and the count of their combinations. UI12
 * designed each state of one button; this lesson makes the states a system: every state differs from the default by
 * more than colour, and the same state looks the same in every variant and size (the lesson's rules, B).
 * Pages: the island's tokens (base --blue-…, --gray-…; semantic --color-…; spacing --space-1…6) and the button, which
 * reads component tokens (--btn-…) that variants set for colour and the size for spacing. Examples: the anatomy (a
 * beginner panel of two component tokens pointing at spacing tokens, W18d) and variants × sizes (an intermediate panel of
 * the size rule's tokens; heights, `same`, 2.5.8's size, contrast). Exercises (W17 forced states): beginner, each
 * variant's hover colour (a token reference) and the state cue (underline) per variant: distinct nonColor (B), same (B),
 * hover vs pressed distinct (C), text contrast in every state (A); intermediate, the focus ring's tokens and the overrides
 * a variant and a size added: same (B), at least 2px (B) and 3:1 against the surface (B), text contrast (A).
 * Case analysis: the spec's lines sorted into the four parts (CA1 classify), nine button styles found in two products
 * pruned (CA1 classify), the combinations of a proposal counted (a choice over a CA7 derived column, hidden), and the
 * variants × sizes the system supports (CA1 matrix). No CA3.
 */

/** The island's tokens and 潮汐's button: base, semantic and spacing tokens, then the button's own component tokens. */
const TOKENS = `    :root {
      --blue-50: #e8f0fb; --blue-100: #d2e1f7; --blue-300: #9ec5ff; --blue-500: #3b82f6; --blue-700: #1e5bb8; --blue-800: #174a96; --blue-900: #0f3570;
      --gray-0: #ffffff; --gray-300: #d5dbe3; --gray-600: #4a5568; --gray-900: #1d2b42;
      --color-action: var(--blue-700); --color-action-text: var(--gray-0); --color-text: var(--gray-900); --color-surface: var(--gray-0);
      --color-border: var(--gray-300); --color-focus: var(--blue-800);
      --space-1: 4px; --space-2: 8px; --space-3: 12px; --space-4: 16px; --space-5: 20px; --space-6: 24px;
      --btn-pad-y: var(--space-2); --btn-pad-x: var(--space-4); --btn-gap: var(--space-2); --btn-font-size: 16px; --btn-line-height: 24px; --btn-icon-size: 16px;
      --btn-focus-width: 3px; --btn-focus-color: var(--color-focus); --btn-state-line: underline;
    }
    body { margin: 0; padding: var(--space-4); font-family: sans-serif; color: var(--color-text); background-color: var(--color-surface); }`;
/** The component: the container reads its tokens; a variant sets colours, the size sets spacing; states are written once. */
const BUTTON = `    .btn { display: inline-flex; align-items: center; gap: var(--btn-gap); box-sizing: border-box; margin: 0; padding: var(--btn-pad-y) var(--btn-pad-x); border: 2px solid transparent; border-radius: 6px; background-color: var(--btn-bg); color: var(--btn-text); font-family: inherit; font-size: var(--btn-font-size); line-height: var(--btn-line-height); text-decoration-line: none; white-space: nowrap; cursor: pointer; }
    .btn__icon { flex: none; width: var(--btn-icon-size); height: var(--btn-icon-size); }
    .btn:hover { background-color: var(--btn-bg-hover); text-decoration-line: var(--btn-state-line); }
    .btn:active { background-color: var(--btn-bg-press); text-decoration-line: var(--btn-state-line); }
    .btn:focus-visible { outline-style: solid; outline-width: var(--btn-focus-width); outline-color: var(--btn-focus-color); outline-offset: 2px; }
    .btn--primary { --btn-bg: var(--color-action); --btn-text: var(--color-action-text); --btn-bg-hover: var(--blue-800); --btn-bg-press: var(--blue-900); }
    .btn--quiet { --btn-bg: var(--color-surface); --btn-text: var(--color-action); --btn-bg-hover: var(--blue-50); --btn-bg-press: var(--blue-100); }
    .btn--sm { --btn-pad-y: var(--space-1); --btn-pad-x: var(--space-3); --btn-font-size: 14px; --btn-line-height: 20px; --btn-icon-size: 14px; }`;

/** A page of 潮汐's spec: the tokens and the button first (its own styles), then style.css (the panel's CSS applies last). */
const page = (title: string, style: string, body: string) => `<!DOCTYPE html>
<html lang="zh-Hant">
<head>
  <title>${title}｜潮汐設計系統</title>
  <style>
${TOKENS}
${BUTTON}
${style}
  </style>
  <link rel="stylesheet" href="style.css">
</head>
<body>
${body}
</body>
</html>`;

/** The icons are decoration (the label names the action): hidden from assistive technology, drawn in currentColor. */
const ICON_ADD = '<svg class="btn__icon" viewBox="0 0 16 16" aria-hidden="true" focusable="false"><path d="M7 2h2v5h5v2H9v5H7V9H2V7h5z" fill="currentColor"/></svg>';
const ICON_LATER = '<svg class="btn__icon" viewBox="0 0 16 16" aria-hidden="true" focusable="false"><path d="M4 1h8v14l-4-3-4 3z" fill="currentColor"/></svg>';
const btn = (id: string, classes: string, icon: string, label: string) =>
  `<button class="btn ${classes}" id="${id}" type="button">${icon}<span class="btn__label">${label}</span></button>`;
const primary = (id: string, extra = '') => btn(id, `btn--primary${extra}`, ICON_ADD, '加入購物車');
const quiet = (id: string, extra = '') => btn(id, `btn--quiet${extra}`, ICON_LATER, '稍後再看');

const SHEET = `    h1 { margin: 0 0 var(--space-4); font-size: 20px; }
    .sheet { display: grid; grid-template-columns: max-content max-content max-content; gap: var(--space-4) var(--space-6); align-items: center; justify-items: start; }
    .head, .state { margin: 0; font-size: 14px; color: var(--gray-600); }`;
/** Two variants (columns) by two sizes (rows): the standard size has no class, the small one .btn--sm. */
const sizeSheet = (title: string, heading: string, prefix: string) => page(title, SHEET, `  <h1>${heading}</h1>
  <div class="sheet">
    <p class="head">尺寸</p>
    <p class="head">主要 .btn--primary</p>
    <p class="head">安靜 .btn--quiet</p>
    <p class="state">標準</p>
    ${primary(`${prefix}md-p`)}
    ${quiet(`${prefix}md-q`)}
    <p class="state">小 .btn--sm</p>
    ${primary(`${prefix}sm-p`, ' btn--sm')}
    ${quiet(`${prefix}sm-q`, ' btn--sm')}
  </div>`);

const spaceToken = (id: string, label: string, target: WebControl['target'], values: `--space-${number}`[]): WebControl =>
  ({ id, label, target, input: 'token', values, names: values.map(v => `${Number(v.slice(8)) * 4}px`) });

// ---- examples -------------------------------------------------------------------------------------------------------
const anatomy = designExample({
  id: 'dsy05-anatomy', title: '一個按鈕的四個組成部分',
  description: '潮汐 Button 的一個實例「加入購物車」。容器是 button 元素本身，裡面是圖示與標籤；在預覽上方的狀態切換器替它選「鍵盤焦點」，會出現第四個部分：焦點外框。這是初級模式的面板：兩個控制項改的是元件 token `--btn-pad-x`（容器的左右內距）與 `--btn-gap`（圖示與標籤的間距），選的是間距 token，不寫新的數字；產生的 CSS 唯讀。',
  files: { html: page('Button 的結構', '    .note { margin: 0 0 var(--space-4); font-size: 14px; color: var(--gray-600); }',
    `  <p class="note">潮汐 Button：容器、圖示與標籤，以及只在鍵盤焦點出現的焦點外框。</p>
  ${primary('add')}`) },
  design: {
    mode: 'beginner',
    controls: [
      spaceToken('pad-x', '容器的左右內距（--btn-pad-x）', { variable: '--btn-pad-x' }, ['--space-3', '--space-4', '--space-5']),
      spaceToken('gap', '圖示與標籤的間距（--btn-gap）', { variable: '--btn-gap' }, ['--space-1', '--space-2', '--space-3']),
    ],
    initial: { 'pad-x': '--space-4', gap: '--space-2' },
  },
  observe: [
    { check: 'role', selector: '#add', role: 'button', label: '容器就是 button 元素本身：role 是 button（本站簡化的規則）' },
    { check: 'name', selector: '#add', text: '加入購物車', label: '按鈕的名稱來自標籤；圖示加了 aria-hidden，不算在名稱裡（本站簡化的規則，不是螢幕閱讀器的輸出）' },
    { check: 'box', selector: '#add .btn__icon', measure: 'width', value: 16, label: '圖示寬 16px（--btn-icon-size）' },
    { check: 'box', selector: '#add .btn__label', measure: 'left', from: '#add .btn__icon', value: 24, label: '標籤從圖示的左緣算起 24px：圖示 16px 加上間距 8px（--btn-gap）' },
    { check: 'box', selector: '#add', measure: 'height', value: 44, label: '容器高 44px：上下內距各 8px、行高 24px、上下邊框各 2px' },
    { do: 'state', selector: '#add', state: 'focus-visible' },
    { check: 'style', selector: '#add', property: 'outline-style', value: 'solid', label: '有鍵盤焦點時，容器外圍出現實線的焦點外框' },
    { check: 'style', selector: '#add', property: 'outline-width', value: '3px', label: '焦點外框 3px（--btn-focus-width）' },
  ],
  states: [{ selector: '#add', label: '加入購物車' }],
});

const sizes = designExample({
  id: 'dsy05-sizes', title: '兩個變體 × 兩種尺寸',
  description: '主要與安靜兩個變體，各放一個標準尺寸與一個小尺寸。小尺寸是 `.btn--sm`，和變體的 class 疊在同一個按鈕上（`class="btn btn--quiet btn--sm"`）。這是中級模式的面板：三個控制項都寫在 `.btn--sm` 規則裡，產生的 CSS 每一行上方都有註解，可以看到尺寸規則只改間距與字級的 token，不碰顏色。可以在預覽上方的狀態切換器替四個按鈕選狀態，比較兩種尺寸的滑過、按下與鍵盤焦點。',
  files: { html: sizeSheet('變體與尺寸', '潮汐 Button：兩個變體 × 兩種尺寸', '') },
  design: {
    mode: 'intermediate',
    controls: [
      spaceToken('sm-pad-y', '小尺寸：上下內距（--btn-pad-y）', { selector: '.btn--sm', property: '--btn-pad-y' }, ['--space-1', '--space-2']),
      spaceToken('sm-pad-x', '小尺寸：左右內距（--btn-pad-x）', { selector: '.btn--sm', property: '--btn-pad-x' }, ['--space-2', '--space-3', '--space-4']),
      { id: 'sm-font', label: '小尺寸：字級（--btn-font-size）', target: { selector: '.btn--sm', property: '--btn-font-size' }, input: 'scale', unit: 'px', values: [12, 14, 16] },
    ],
    initial: { 'sm-pad-y': '--space-1', 'sm-pad-x': '--space-3', 'sm-font': 14 },
  },
  observe: [
    { check: 'box', selector: '.btn:not(.btn--sm)', measure: 'height', value: 44, every: true, label: '標準尺寸的兩個變體都高 44px' },
    { check: 'box', selector: '.btn--sm', measure: 'height', value: 32, every: true, label: '小尺寸的兩個變體都高 32px：上下內距 4px、行高 20px、邊框 2px' },
    { check: 'same', category: 'B', selector: '.btn--sm', properties: ['padding-top', 'padding-left', 'font-size', 'line-height'], label: '兩個變體的小尺寸用同一組內距與字級：尺寸規則不管顏色，變體規則不管大小（本課規範）' },
    { check: 'scale', category: 'A', selector: '.btn--sm', properties: [':width', ':height'], min: 24, label: '小尺寸的按鈕至少 24×24px（WCAG 2.5.8 目標尺寸（最低）的大小條件）' },
    { check: 'contrast', category: 'A', selector: '.btn', every: true, label: '四個按鈕的文字都達到 WCAG AA（1.4.3）' },
  ],
  states: [
    { selector: '#md-p', label: '主要・標準' }, { selector: '#md-q', label: '安靜・標準' },
    { selector: '#sm-p', label: '主要・小' }, { selector: '#sm-q', label: '安靜・小' },
  ],
});

// ---- exercise 1 (beginner): hover and pressed in two variants ---------------------------------------------------------
const STATES_SHEET = page('滑過與按下', SHEET, `  <h1>潮汐 Button：滑過與按下</h1>
  <div class="sheet">
    <p class="head">狀態</p>
    <p class="head">主要 .btn--primary</p>
    <p class="head">安靜 .btn--quiet</p>
    <p class="state">預設</p>
    ${primary('p-rest')}
    ${quiet('q-rest')}
    <p class="state">滑過</p>
    ${primary('p-hover')}
    ${quiet('q-hover')}
    <p class="state">按下</p>
    ${primary('p-press')}
    ${quiet('q-press')}
  </div>`);
const LINE = ['none', 'underline'] as const, LINE_NAMES = ['沒有底線', '標籤加底線'];
const P_LINE = '主要按鈕：滑過和預設不只差在顏色（本課規範）';
const Q_LINE = '安靜按鈕：滑過和預設不只差在顏色（本課規範）';
const SAME_LINE = '滑過與按下的底線，在兩個變體都一樣（本課規範）';
const P_PRESS = '主要按鈕：滑過和按下看得出差別';
const Q_PRESS = '安靜按鈕：滑過和按下看得出差別';
const STATE_TEXT = '每一種狀態的按鈕文字都達到 WCAG AA';

const exVariants = designExercise({
  id: 'dsy05-x-variants', title: '主要與安靜：同一套滑過與按下',
  statement: '這是潮汐 Button 的狀態規格：三列依序是預設、滑過、按下，左欄是主要變體（`.btn--primary`），右欄是安靜變體（`.btn--quiet`）。按鈕讀元件 token：滑過時底色換成 `--btn-bg-hover`，滑過與按下時標籤的底線是 `--btn-state-line`；按下的底色（`--btn-bg-press`）兩個變體都已經定好。現在主要按鈕滑過時和預設一模一樣；安靜按鈕的團隊替它加了底線，主要按鈕的團隊沒有。用四個控制項，替兩個變體從色階裡選滑過的底色，並決定兩個變體滑過與按下時要不要底線。潮汐的規範：每一種狀態和預設之間，至少有一個不是顏色的差別；同一個狀態在每個變體用同一個線索；每一種狀態的文字都要清楚可讀。想在預覽裡看到每一格，就在預覽上方的狀態切換器替滑過列的兩個按鈕選「滑過」、按下列的兩個按鈕選「按下」。只要操作控制項，不需要寫 CSS。',
  hints: [
    '主要按鈕滑過時，底色可以沿著色階深一級；但只換底色，滑過和預設就只差在顏色。',
    '安靜按鈕已經有底線了。同一個狀態要在每個變體用同一個線索：主要按鈕也一樣。',
    '按下的底色已經是最深的藍與淺藍：滑過的底色要和它們不同，而且每一種底色上的文字都要讀得清楚。',
  ],
  explanation: '參考解答：主要按鈕滑過用 `--blue-800`（#174a96，白字 8.54:1），安靜按鈕滑過用 `--blue-50`（#e8f0fb，藍字 5.63:1），兩個變體滑過與按下都加底線。按下的底色是 `--blue-900`（白字 11.90:1）與 `--blue-100`（藍字 4.88:1）。顏色依變體不同，這是變體的工作：主要按鈕是深色的容器，滑過再深一級；安靜按鈕平常看不到容器，滑過時才帶出淡淡的藍。線索則是潮汐的：標籤加底線，在兩個變體上的意思一樣，看不清楚顏色差別的人也找得到。面板讓你在每個變體各設一次底線，是為了讓你看見兩個團隊各自決定時會發生什麼；在程式裡，這個線索應該只寫一次，寫在 `.btn:hover` 與 `.btn:active`，`--btn-state-line` 放在 `:root`，變體只提供顏色。檢查的分類：不只差在顏色、兩個變體一樣，是本課規範（B）；滑過和按下看得出差別是設計指引（C），檢查只確認它們不同；文字對比是 WCAG 1.4.3 的標準（A）。檢查用強制的狀態量樣式，交付前仍要用滑鼠與手指試一次。',
  fixed: { html: STATES_SHEET },
  design: {
    mode: 'beginner',
    controls: [
      { id: 'p-hover-bg', label: '主要：滑過的底色（--btn-bg-hover）', target: { selector: '.btn--primary', property: '--btn-bg-hover' }, input: 'token',
        values: ['--blue-700', '--blue-800', '--blue-900', '--blue-500'], names: ['品牌藍，和預設一樣', '深一級的藍', '最深的藍，和按下一樣', '亮一級的藍'] },
      { id: 'q-hover-bg', label: '安靜：滑過的底色（--btn-bg-hover）', target: { selector: '.btn--quiet', property: '--btn-bg-hover' }, input: 'token',
        values: ['--color-surface', '--blue-50', '--blue-100', '--blue-700'], names: ['表面色，和預設一樣', '最淺的藍', '淺藍，和按下一樣', '品牌藍'] },
      { id: 'p-line', label: '主要：滑過與按下的底線（--btn-state-line）', target: { selector: '.btn--primary', property: '--btn-state-line' }, input: 'keyword', values: LINE, names: LINE_NAMES },
      { id: 'q-line', label: '安靜：滑過與按下的底線（--btn-state-line）', target: { selector: '.btn--quiet', property: '--btn-state-line' }, input: 'keyword', values: LINE, names: LINE_NAMES },
    ],
    initial: { 'p-hover-bg': '--blue-700', 'q-hover-bg': '--color-surface', 'p-line': 'none', 'q-line': 'underline' },
  },
  solution: { 'p-hover-bg': '--blue-800', 'q-hover-bg': '--blue-50', 'p-line': 'underline' },
  steps: [
    { do: 'state', selector: '#p-hover', state: 'hover' },
    { do: 'state', selector: '#q-hover', state: 'hover' },
    { do: 'state', selector: '#p-press', state: 'active' },
    { do: 'state', selector: '#q-press', state: 'active' },
    { check: 'distinct', category: 'B', selectors: ['#p-rest', '#p-hover'], nonColor: true, label: P_LINE },
    { check: 'distinct', category: 'B', selectors: ['#q-rest', '#q-hover'], nonColor: true, label: Q_LINE },
    { check: 'same', category: 'B', selector: '#p-hover, #q-hover, #p-press, #q-press', properties: ['text-decoration-line'], label: SAME_LINE },
    { check: 'distinct', category: 'C', selectors: ['#p-hover', '#p-press'], label: P_PRESS },
    { check: 'distinct', category: 'C', selectors: ['#q-hover', '#q-press'], label: Q_PRESS },
    { check: 'contrast', category: 'A', selector: '.btn', every: true, label: STATE_TEXT },
  ],
  mistakes: [
    { state: { 'p-hover-bg': '--blue-800', 'q-hover-bg': '--blue-50' }, fails: P_LINE,
      why: '兩個變體的滑過色都選好了，主要按鈕卻沒有底線：它的滑過和預設只差在深一級的藍，看不清楚顏色差別的人、或在強光下看螢幕的人，分不出滑鼠是不是停在上面。' },
    { state: { 'p-hover-bg': '--blue-800', 'q-hover-bg': '--blue-50', 'p-line': 'underline', 'q-line': 'none' }, fails: SAME_LINE,
      why: '替主要按鈕加了底線，又覺得安靜按鈕本來就是藍字、不需要底線，就把它拿掉：同一個「滑過」在兩個變體用了不同的線索，安靜按鈕的滑過也變成只靠顏色。' },
    { state: { 'p-hover-bg': '--blue-900', 'q-hover-bg': '--blue-50', 'p-line': 'underline' }, fails: P_PRESS,
      why: '主要按鈕滑過時直接用最深的藍 `--blue-900`，和按下的底色一樣：滑鼠停著與真的按下去看起來相同，按下的那一刻沒有任何回應。' },
    { state: { 'p-hover-bg': '--blue-800', 'q-hover-bg': '--blue-700', 'p-line': 'underline' }, fails: STATE_TEXT,
      why: '安靜按鈕滑過時換成品牌藍 `--blue-700`，文字卻還是同一個藍：藍字落在藍底上只有 1.00:1，滑鼠一移上去字就消失了。換底色時要一起想文字的顏色。' },
  ],
  states: [
    { selector: '#p-hover', label: '滑過列的主要按鈕' }, { selector: '#q-hover', label: '滑過列的安靜按鈕' },
    { selector: '#p-press', label: '按下列的主要按鈕' }, { selector: '#q-press', label: '按下列的安靜按鈕' },
  ],
});

// ---- exercise 2 (intermediate): one focus ring in every variant and size ----------------------------------------------
const FOCUS_COLORS = ['--color-focus', '--blue-500', '--blue-300'] as const, FOCUS_NAMES = ['焦點色（語意 token）', '中間明度的藍', '淺藍'];
const FOCUS_SAME = '鍵盤焦點的外框，在兩個變體、兩種尺寸都一樣（本課規範）';
const FOCUS_WIDTH = '焦點外框至少 2px（本課規範）';
const FOCUS_CONTRAST = '焦點外框和白色表面至少 3:1（本課規範）';
const SIZE_TEXT = '兩種尺寸的按鈕文字都達到 WCAG AA';

const exFocus = designExercise({
  id: 'dsy05-x-focus', title: '一個焦點外框：每個變體、每個尺寸',
  statement: '潮汐 Button 的焦點外框由兩個元件 token 決定：粗細 `--btn-focus-width`、顏色 `--btn-focus-color`，`:root` 給所有按鈕同一組值。後來有兩個團隊各自加了覆寫：安靜變體覺得深藍的外框太重，在 `.btn--quiet` 把顏色改成淺藍；小尺寸覺得 3px 太粗，在 `.btn--sm` 把粗細改成 1px。這一頁把四個按鈕都強制成鍵盤焦點。用四個控制項，讓焦點外框在兩個變體、兩種尺寸都一樣，至少 2px，而且和白色的表面至少 3:1。這是中級練習：產生的 CSS 每一行上方都有註解，先讀 CSS，找出 `:root` 的兩個值，以及 `.btn--quiet`、`.btn--sm` 的兩條覆寫，再調整。想在預覽裡看，就在預覽上方的狀態切換器替四個按鈕都選「鍵盤焦點」。',
  hints: [
    '覆寫寫在按鈕自己的規則裡（`.btn--quiet`、`.btn--sm`），會勝過從 `:root` 繼承下來的值：只改 `:root`，那兩種按鈕不會跟著變。',
    '控制項不能刪掉一條覆寫，但可以讓它的值和 `:root` 相同。',
    '小按鈕的外框不需要比較細：鍵盤使用者在小按鈕上一樣要找得到焦點。',
  ],
  explanation: '參考解答：`:root` 保持 3px 與 `--color-focus`（#174a96，在白色上 8.54:1），`.btn--quiet` 的覆寫改成 `--color-focus`，`.btn--sm` 的覆寫改成 3px，四個按鈕的外框就完全相同。在程式裡，更好的做法是直接刪掉這兩條覆寫：焦點外框屬於元件的狀態，不屬於變體或尺寸；變體決定容器與標籤的顏色，尺寸決定內距與字級，兩者都不該改變「焦點在這裡」的樣子。鍵盤使用者靠一個固定的樣子找到焦點，同一頁出現兩種外框，就要多想一下「這也是焦點嗎」。中間明度的藍 `--blue-500` 在白色上有 3.67:1，夠清楚，但安靜按鈕用它、其他按鈕用深藍，仍然不一致：「一樣」是獨立的要求，不能用「夠清楚」代替。反過來，四個都用淺藍 `--blue-300` 雖然一樣，在白色上只有 1.76:1，幾乎看不見。至少 2px、和相鄰背景至少 3:1 沿用 UI12 的規則，是本課規範（B），參考了 WCAG 2.4.13（AAA）與 1.4.11（AA），通過它不代表符合 2.4.13；四格一樣也是本課規範（B）；文字對比是 1.4.3 的標準（A）。',
  fixed: { html: sizeSheet('鍵盤焦點', '潮汐 Button：鍵盤焦點', 'f-') },
  design: {
    mode: 'intermediate',
    controls: [
      { id: 'focus-width', label: '所有按鈕：焦點外框的粗細', target: { variable: '--btn-focus-width' }, input: 'scale', unit: 'px', values: [1, 2, 3, 4] },
      { id: 'focus-color', label: '所有按鈕：焦點外框的顏色', target: { variable: '--btn-focus-color' }, input: 'token', values: FOCUS_COLORS, names: FOCUS_NAMES },
      { id: 'quiet-color', label: '安靜變體覆寫：焦點外框的顏色', target: { selector: '.btn--quiet', property: '--btn-focus-color' }, input: 'token', values: FOCUS_COLORS, names: FOCUS_NAMES },
      { id: 'sm-width', label: '小尺寸覆寫：焦點外框的粗細', target: { selector: '.btn--sm', property: '--btn-focus-width' }, input: 'scale', unit: 'px', values: [1, 2, 3, 4] },
    ],
    initial: { 'focus-width': 3, 'focus-color': '--color-focus', 'quiet-color': '--blue-300', 'sm-width': 1 },
  },
  solution: { 'quiet-color': '--color-focus', 'sm-width': 3 },
  steps: [
    { do: 'state', selector: '#f-md-p', state: 'focus-visible' },
    { do: 'state', selector: '#f-md-q', state: 'focus-visible' },
    { do: 'state', selector: '#f-sm-p', state: 'focus-visible' },
    { do: 'state', selector: '#f-sm-q', state: 'focus-visible' },
    { check: 'same', category: 'B', selector: '.btn', properties: ['outline-style', 'outline-width', 'outline-color', 'outline-offset'], label: FOCUS_SAME },
    { check: 'scale', category: 'B', selector: '.btn', properties: ['outline-width'], min: 2, label: FOCUS_WIDTH },
    { check: 'contrast', category: 'B', selector: '.btn', part: 'outline', min: 3, every: true, label: FOCUS_CONTRAST },
    { check: 'contrast', category: 'A', selector: '.btn', every: true, label: SIZE_TEXT },
  ],
  mistakes: [
    { state: { 'quiet-color': '--blue-500', 'sm-width': 3 }, fails: FOCUS_SAME,
      why: '安靜按鈕的覆寫換成中間明度的藍：在白色上 3.67:1，看得見，也夠粗；但同一頁的焦點有兩種顏色，鍵盤使用者每換一種按鈕，就要重新認一次焦點的樣子。' },
    { state: { 'quiet-color': '--color-focus' }, fails: FOCUS_WIDTH,
      why: '修好了安靜按鈕的顏色，卻漏了 `.btn--sm` 的覆寫：小按鈕的外框還是 1px，細得像一條線，正好在最小、最難找的按鈕上最不明顯。' },
    { state: { 'focus-color': '--blue-300', 'quiet-color': '--blue-300', 'sm-width': 3 }, fails: FOCUS_CONTRAST,
      why: '為了一致，把所有按鈕都改成安靜變體的淺藍：四格確實一樣了，但淺藍在白色上只有 1.76:1，一樣地看不清楚。一致之外，還要看得見。' },
    { state: { 'quiet-color': '--color-focus', 'sm-width': 2 }, fails: FOCUS_SAME,
      why: '小按鈕的覆寫改成 2px：達到最低的粗細，卻和其他按鈕的 3px 不同。差 1px 看起來不多，但它代表規格裡還留著一條「小按鈕例外」，下一次有人調整 3px 時，小按鈕又不會跟著變。' },
  ],
  states: [
    { selector: '#f-md-p', label: '主要・標準' }, { selector: '#f-md-q', label: '安靜・標準' },
    { selector: '#f-sm-p', label: '主要・小' }, { selector: '#f-sm-q', label: '安靜・小' },
  ],
});

// ---- case analysis ----------------------------------------------------------------------------------------------------
const spec: CaseScenario = {
  id: 'dsy05-spec', title: '潮汐 Button 規格草稿的十條',
  description: '潮汐的設計小組把 Button 的規格寫成十條，還沒有分到各個組成部分。每一條都在規定元件的某一個部分；數值是潮汐的示意。',
  cards: [
    { id: 's-radius', text: '圓角 6px，四個角一樣。' },
    { id: 's-pad', text: '上下內距 `--space-2`（8px）、左右內距 `--space-4`（16px）；小尺寸換成 `--space-1` 與 `--space-3`。' },
    { id: 's-fill', text: '底色由變體決定：主要是 `--color-action`，安靜和頁面的表面色相同；2px 的邊框是透明的，讓每個變體一樣大。' },
    { id: 's-words', text: '用動詞開頭的短句說出動作，例如「加入購物車」，不超過 8 個字，不換行。' },
    { id: 's-type', text: '字級 16px、行高 24px；小尺寸是 14px 與 20px。' },
    { id: 's-icon-size', text: '16×16px，小尺寸 14×14px；顏色用 `currentColor`，跟著文字的顏色。' },
    { id: 's-icon-hidden', text: '加上 `aria-hidden="true"`：按鈕的名稱已經由文字說出，不要再多念一個圖。' },
    { id: 's-icon-place', text: '可有可無；有的話放在文字前面，和文字相隔 `--btn-gap`（8px）。' },
    { id: 's-ring', text: '只在鍵盤焦點（`:focus-visible`）出現：3px 實線，離容器 2px。' },
    { id: 's-ring-same', text: '每個變體、每個尺寸都一樣，顏色是 `--color-focus`，和背後的表面至少 3:1。' },
  ],
};
const PARTS_ANSWER: Record<string, string> = {
  's-radius': 'container', 's-pad': 'container', 's-fill': 'container', 's-words': 'label', 's-type': 'label',
  's-icon-size': 'icon', 's-icon-hidden': 'icon', 's-icon-place': 'icon', 's-ring': 'focus', 's-ring-same': 'focus',
};

const audit: CaseScenario = {
  id: 'dsy05-audit', title: '盤點：兩個產品裡的九種按鈕寫法',
  description: '潮汐 2.0 動工前，設計小組把島嶼書店與島嶼咖啡程式裡的按鈕寫法全部找出來，共九種，記下外觀、用途與用在幾個畫面。名稱是舊程式裡的 class，數字是示意的。',
  cards: [
    { id: 'a-primary', text: '`primary`：藍底白字。每個畫面最重要的一個動作，例如結帳、加入購物車。用在 38 個畫面。' },
    { id: 'a-quiet', text: '`quiet`：底色和頁面相同、藍字。可以略過的動作，例如稍後再看、取消。用在 24 個畫面。' },
    { id: 'a-danger', text: '`danger`：紅底白字。無法復原的動作，例如刪除地址、取消訂單；按下前會再確認一次。用在 5 個畫面。' },
    { id: 'a-outline', text: '`outline`：白底、藍色細框、藍字。「加入收藏」這類可以略過的動作，常和 `quiet` 出現在同樣的位置；使用者訪談裡沒有人說得出兩者的差別。用在 11 個畫面。' },
    { id: 'a-pay', text: '`pay`：深藍底白字（#174a96）。只有結帳頁的「前往付款」，當初是想讓它「更明顯一點」；其他地方和 `primary` 相同。用在 2 個畫面。' },
    { id: 'a-coffee', text: '`coffee`：綠底白字。島嶼咖啡每個畫面最重要的一個動作；除了顏色，和 `primary` 一模一樣。用在 17 個畫面。' },
    { id: 'a-hero', text: '`hero`：藍底白字，字級 20px、內距較大。首頁橫幅上這一季最重要的動作。用在 3 個畫面。' },
    { id: 'a-mini', text: '`mini-quiet`：顏色和 `quiet` 一樣，字級 14px、內距較小。書卡與工具列上。用在 15 個畫面。' },
    { id: 'a-more', text: '`more-link`：藍字加底線，沒有容器。「查看全部書評」，按下去打開另一頁。用在 9 個畫面。' },
  ],
};
const PRUNE_ANSWER: Record<string, string> = {
  'a-primary': 'keep', 'a-quiet': 'keep', 'a-danger': 'keep', 'a-outline': 'merge', 'a-pay': 'merge',
  'a-coffee': 'brand', 'a-hero': 'size', 'a-mini': 'size', 'a-more': 'other',
};

const growth: CaseScenario = {
  id: 'dsy05-growth', title: '組合數：潮汐 2.0 與島嶼咖啡的提案',
  description: '盤點之後，潮汐 2.0 的按鈕有 3 個變體（主要、安靜、危險）、3 種尺寸（小、標準、大）與 5 種狀態（預設、滑過、按下、鍵盤焦點、停用）。島嶼咖啡提出兩項新增：一個「咖啡綠」變體，以及給門市平板用的「特大」尺寸。每一種變體 × 尺寸 × 狀態的組合，設計時要畫、上線前要測。',
  tables: [{
    id: 'plans', title: '三個方案的維度', head: ['方案', '變體數', '尺寸數', '狀態數'], numeric: ['變體數', '尺寸數', '狀態數'],
    rows: [
      ['潮汐 2.0', '3', '3', '5'],
      ['加咖啡綠', '4', '3', '5'],
      ['加咖啡綠與特大', '4', '4', '5'],
    ],
    derive: [
      { name: '變體×尺寸', op: 'mul', a: { column: '變體數' }, b: { column: '尺寸數' }, decimals: 0 },
      { name: '組合數', op: 'mul', a: { column: '變體×尺寸' }, b: { column: '狀態數' }, decimals: 0 },
    ],
  }],
};

const support: CaseScenario = {
  id: 'dsy05-support', title: '潮汐 2.0：哪些變體出哪些尺寸',
  description: '潮汐 2.0 有 3 個變體與 3 種尺寸，但不是每一格都有畫面需要。設計小組看過兩個產品的畫面，寫下五條規則。',
  cards: [
    { id: 'r-md', text: '標準尺寸是預設值：表單、對話框、結帳頁都用它，每個變體都要有。' },
    { id: 'r-sm', text: '小尺寸用在書卡與工具列這類密集的地方：書卡上的「加入購物車」是主要按鈕，工具列的「稍後再看」是安靜按鈕。' },
    { id: 'r-danger', text: '危險按鈕只用在無法復原的動作，例如刪除地址、取消訂單：不放進密集的書卡與工具列，免得被誤按。' },
    { id: 'r-lg', text: '大尺寸只在首頁橫幅，放這一季最重要的一個動作；橫幅上沒有安靜或危險的動作。' },
    { id: 'r-cost', text: '每多支援一格變體 × 尺寸，就多 5 種狀態要設計、要測試：沒有畫面用到的格子不做。' },
  ],
};
const SUPPORT_REFERENCE: Record<string, string> = {
  'primary|sm': 'yes', 'primary|md': 'yes', 'primary|lg': 'yes', 'quiet|sm': 'yes', 'quiet|md': 'yes', 'danger|md': 'yes',
};

const caseExercises: CaseExercise[] = [
  {
    id: 'dsy05-x-anatomy', kind: 'classify', scenario: 'dsy05-spec', title: '規格的十條，各屬於哪一個部分',
    statement: '把規格草稿的十條，分到潮汐 Button 的四個組成部分：容器、標籤、圖示、焦點外框。判斷的方法是問：這一條規定的是哪一個部分自己的樣子或行為？',
    items: Object.keys(PARTS_ANSWER),
    categories: [
      { id: 'container', label: '容器' },
      { id: 'label', label: '標籤' },
      { id: 'icon', label: '圖示' },
      { id: 'focus', label: '焦點外框' },
    ],
    answer: PARTS_ANSWER,
    accept: { 's-icon-place': ['container'] },
    hints: [
      '容器是可以按的整個區域：底色、邊框、圓角、內距都是它的。',
      '一條規則提到別的部分，不代表它屬於那個部分：先找這一條在規定誰。',
      '焦點外框畫在容器外圍，但它有自己的出現時機、粗細與顏色。',
    ],
    explanation: '容器：圓角、內距、底色與透明的邊框，它們決定可以按的區域有多大、長什麼樣子。標籤：動作的文字怎麼寫，以及字級與行高。圖示：大小、顏色跟著文字、`aria-hidden`，以及它的位置。焦點外框：只在鍵盤焦點出現的 3px 實線，以及它在每個變體一樣、和表面至少 3:1。「放在文字前面、相隔 8px」也可以算是容器的排列規則（間距是容器的 `gap`），所以容器與圖示都接受。容器的高度不在任何一條裡：它是內距、行高與邊框加起來的結果，所以改字級或內距，按鈕的高度就會跟著變。把每一條都歸到一個部分，規格才看得出有沒有漏：例如這份草稿沒有寫停用的樣子，那是狀態的規格，要另外補上。',
    mistakes: [
      { answer: { ...PARTS_ANSWER, 's-icon-hidden': 'label' }, rule: 'classify.category',
        why: '`aria-hidden` 和按鈕的名稱有關，就把它歸到標籤；但這一條規定的是圖示自己：它不被念出來，名稱交給文字。' },
      { answer: { ...PARTS_ANSWER, 's-ring': 'container' }, rule: 'classify.category',
        why: '焦點外框畫在容器的外圍，就當成容器的邊框；但它只在鍵盤焦點時出現，有自己的粗細與顏色，而且要在每個變體一樣，是獨立的一個部分。' },
      { answer: { ...PARTS_ANSWER, 's-type': 'container' }, rule: 'classify.category',
        why: '字級和行高會讓按鈕變高，就歸到容器；但它們規定的是文字的樣子，容器的高度是內距、行高與邊框加起來的結果。' },
    ],
  },
  {
    id: 'dsy05-x-prune', kind: 'classify', scenario: 'dsy05-audit', title: '九種寫法，哪些留下來當變體',
    statement: '依本課「刪掉不必要的變體」一節的四個問題，決定盤點找到的每一種寫法在潮汐 2.0 裡怎麼處理：保留為變體、併入另一個變體、改成尺寸、改用品牌主題，或改用別的元件。畫面數是參考，不是理由。',
    items: Object.keys(PRUNE_ANSWER),
    categories: [
      { id: 'keep', label: '保留為變體' },
      { id: 'merge', label: '併入另一個變體' },
      { id: 'size', label: '改成尺寸' },
      { id: 'brand', label: '改用品牌主題的 token' },
      { id: 'other', label: '不是按鈕：改用別的元件' },
    ],
    answer: PRUNE_ANSWER,
    hints: [
      '一種一種和 `primary`、`quiet` 比：差的是強調程度與用途，還是只有顏色、大小？',
      '只差品牌色的，交給品牌主題覆寫語意 token（DSY04）；只差大小的，是尺寸。',
      '按下去會發生什麼事？打開另一頁的是導覽。',
    ],
    explanation: '保留三個變體：`primary`（一個畫面最重要的動作）、`quiet`（可以略過的動作）、`danger`（無法復原的動作）；它們的強調程度或性質各不相同。`danger` 只用在 5 個畫面，仍然值得保留，因為它的性質不同。`outline` 和 `quiet` 用在同樣的地方、使用者分不出差別，併入 `quiet`；`pay` 和 `primary` 的用途相同，只是深一點的藍，併入 `primary`，「更明顯」交給版面與文字。`coffee` 除了顏色和 `primary` 一模一樣：島嶼咖啡的品牌主題把 `--color-action` 覆寫成綠色，主要變體就會變綠，不需要另一個變體。`hero` 與 `mini-quiet` 差的是大小：前者成為大尺寸，後者成為小尺寸，而且小尺寸從此每個變體都能用。`more-link` 打開另一頁，是導覽，改用連結元件。九種寫法變成 3 個變體與 3 種尺寸。其他合理的看法：如果訪談發現讀者確實分得出 `outline` 與 `quiet`，而且兩者用在不同層級的動作，可以保留 `outline` 當第四個變體，但要寫出各自的使用時機。',
    mistakes: [
      { answer: { ...PRUNE_ANSWER, 'a-coffee': 'keep' }, rule: 'classify.category',
        why: '`coffee` 用在 17 個畫面，就當成重要的變體保留；但它除了顏色和 `primary` 一模一樣，差的是品牌。做成變體，它就要有自己的一整套尺寸與狀態，島嶼咖啡每換一次品牌色都要改元件。' },
      { answer: { ...PRUNE_ANSWER, 'a-pay': 'keep' }, rule: 'classify.category',
        why: '付款很重要，就替它保留一個變體；但它和 `primary` 的用途相同。一個畫面最重要的動作已經有主要變體，再多一個「更重要」的，兩者的界線就說不清楚了。' },
      { answer: { ...PRUNE_ANSWER, 'a-more': 'merge' }, rule: 'classify.category',
        why: '它看起來像安靜按鈕，就併進 `quiet`；但它按下去打開另一頁，是導覽，應該用連結元件：螢幕閱讀器會把它念成連結，使用者也預期它會換頁。' },
      { answer: { ...PRUNE_ANSWER, 'a-mini': 'merge' }, rule: 'classify.category',
        why: '`mini-quiet` 的顏色和 `quiet` 一樣，就併入 `quiet`；但它和 `quiet` 差的是大小。把它做成小尺寸，書卡上的主要按鈕也能用，不必再多寫一個 `mini-primary`。' },
    ],
  },
  {
    id: 'dsy05-x-count', kind: 'choice', scenario: 'dsy05-growth', title: '兩項新增之後，有幾種組合',
    statement: '如果島嶼咖啡的兩項新增都加進潮汐（表上「加咖啡綠與特大」這一列），按鈕的變體 × 尺寸 × 狀態一共有幾種組合？',
    query: { query: 'cell', table: 'plans', column: '組合數', where: [{ column: '方案', op: '==', value: '加咖啡綠與特大' }] },
    options: [
      { value: '13', label: '13 種' },
      { value: '16', label: '16 種' },
      { value: '47', label: '47 種' },
      { value: '80', label: '80 種' },
    ],
    hints: [
      '每一個變體都要有每一種尺寸，每一種尺寸都要有每一種狀態：三個數是相乘，不是相加。',
      '先算現在的潮汐 2.0：3 × 3 × 5。',
    ],
    explanation: '4 個變體 × 4 種尺寸 × 5 種狀態 ＝ 80 種。現在的潮汐 2.0 是 3 × 3 × 5 ＝ 45 種；只加咖啡綠是 4 × 3 × 5 ＝ 60 種，多了 15 種（3 種尺寸 × 5 種狀態）；再加特大，又多了 20 種（4 個變體 × 5 種狀態）。兩項看起來很小的新增，讓要設計與測試的組合增加了將近八成。回到盤點的結論：咖啡綠只差品牌色，應該由島嶼咖啡的品牌主題覆寫語意 token，組合數不變；特大尺寸要先問門市平板的畫面是否真的需要，以及是不是只有主要按鈕需要（下一題的支援表）。這是上限：如果規格只支援有畫面用到的格子，實際要做的組合會更少。',
    mistakes: [
      { answer: { choice: '0' }, rule: 'choice.wrong',
        why: '把三個數加起來（4 ＋ 4 ＋ 5）：但每一個變體都要有每一種尺寸，每一種尺寸都要有每一種狀態，維度之間是相乘。相加大大低估了要畫、要測的量。' },
      { answer: { choice: '1' }, rule: 'choice.wrong',
        why: '只乘了變體與尺寸（4 × 4）：忘了每一格都還有預設、滑過、按下、鍵盤焦點與停用 5 種狀態，每一種都要設計，也都可能有對比的問題。' },
      { answer: { choice: '2' }, rule: 'choice.wrong',
        why: '以為加一個變體、一種尺寸，就只多兩種組合（45 ＋ 2）：新增的變體要乘上每一種尺寸與狀態，新增的尺寸也要乘上每一個變體與狀態。' },
    ],
  },
  {
    id: 'dsy05-x-support', kind: 'matrix', scenario: 'dsy05-support', title: '支援表：哪些變體出哪些尺寸',
    statement: '依設計小組的五條規則，在潮汐 2.0 會支援的「變體 × 尺寸」格子填上「支援」，不支援的格子留白。',
    rows: [{ id: 'primary', label: '主要' }, { id: 'quiet', label: '安靜' }, { id: 'danger', label: '危險' }],
    columns: [{ id: 'sm', label: '小' }, { id: 'md', label: '標準' }, { id: 'lg', label: '大' }],
    values: [{ id: 'yes', label: '支援' }],
    rules: [
      { rule: 'count', label: '每個變體都有標準尺寸', per: 'column', value: 'yes', min: 3, lines: ['md'] },
      { rule: 'count', label: '小尺寸只給書卡與工具列上的變體', per: 'column', value: 'yes', min: 2, max: 2, lines: ['sm'] },
      { rule: 'cell', label: '危險按鈕的小尺寸符合規則', row: 'danger', column: 'sm', value: 'yes', must: false },
      { rule: 'count', label: '大尺寸只給首頁橫幅上的一個變體', per: 'column', value: 'yes', min: 1, max: 1, lines: ['lg'] },
      { rule: 'count', label: '大尺寸給的是首頁橫幅那個動作的變體', per: 'column', value: 'yes', min: 1, lines: ['lg'], of: ['primary'] },
    ],
    reference: SUPPORT_REFERENCE,
    hints: [
      '先填每個變體都要有的那一欄。',
      '再看小尺寸：書卡與工具列上各是哪一個變體？危險按鈕能不能放進去？',
      '大尺寸只在首頁橫幅，放這一季最重要的一個動作：那是哪一個變體？',
    ],
    explanation: '支援六格：主要有小、標準、大；安靜有小與標準；危險只有標準。標準尺寸是預設值，三個變體都要有。小尺寸給書卡上的「加入購物車」（主要）與工具列的「稍後再看」（安靜）；危險按鈕不放進密集的地方，免得被誤按。大尺寸只在首頁橫幅，那裡是一季最重要的動作，用主要按鈕。九格裡只支援六格，組合數從 3 × 3 × 5 ＝ 45 種降到 6 × 5 ＝ 30 種。狀態不能這樣刪：每一個支援的格子都要有完整的 5 種狀態，焦點與停用都不是可有可無的。這張表也要寫進元件規格：使用者想用「小的危險按鈕」時，規格要說明為什麼沒有，以及該怎麼做（例如把刪除放進確認對話框，用標準尺寸）。其他合理的決定：如果之後有畫面真的需要大的安靜按鈕，就把那一格加進來，並重新算組合數。',
    mistakes: [
      { answer: { 'primary|sm': 'yes', 'primary|md': 'yes', 'primary|lg': 'yes', 'quiet|sm': 'yes', 'quiet|md': 'yes', 'quiet|lg': 'yes', 'danger|sm': 'yes', 'danger|md': 'yes', 'danger|lg': 'yes' }, rule: 'matrix.count',
        why: '以為元件越完整越好，九格全部支援：多出來的三格沒有畫面用到，卻各要設計、測試 5 種狀態，等於多做 15 種組合，還讓危險按鈕可以被放進工具列。' },
      { answer: { ...SUPPORT_REFERENCE, 'danger|sm': 'yes' }, rule: 'matrix.cell',
        why: '替危險按鈕也做小尺寸，想說工具列也許用得到；但規則寫明無法復原的動作不放進密集的地方，小尺寸只會讓它更容易被誤按。' },
      { answer: { 'primary|sm': 'yes', 'primary|md': 'yes', 'primary|lg': 'yes', 'quiet|sm': 'yes', 'danger|md': 'yes' }, rule: 'matrix.count',
        why: '以為安靜按鈕都在工具列上，只留小尺寸；但標準尺寸是預設值，對話框裡的「取消」、表單裡的「稍後再填」都是標準尺寸的安靜按鈕。' },
    ],
  },
];

// ---- the lesson -------------------------------------------------------------------------------------------------------
export const DSY05: LessonContent = {
  lessonId: 'DSY05',
  motivation: '島嶼書店的程式裡有 primary、quiet、outline、pay、hero……九種按鈕寫法，島嶼咖啡又想再加一個綠色的。每多一種，設計師就要多畫一套滑過、按下、鍵盤焦點與停用，工程師要多測一輪；更麻煩的是，同一個「鍵盤焦點」在不同的按鈕上長得不一樣。這一課把潮汐的 Button 拆開來看：它由哪些組成部分構成（元件結構：容器、標籤、圖示、焦點外框），變體（variant）、尺寸（size）與狀態（state）各自決定什麼，三者相乘之後又有多少組合。你會用設計控制面板讓兩個變體的狀態分得出來、不只靠顏色，讓同一個狀態在每個變體與尺寸都一樣；再用個案盤點兩個產品的按鈕，算出組合數，刪掉不必要的變體。',
  sections: [
    {
      id: 'dsy05-parts', title: '拆開一個按鈕：四個組成部分',
      blocks: [
        { type: 'p', text: '元件結構（anatomy）是把一個元件拆成有名字的部分，每個部分有自己的規格與 token。設計稿、程式與文件用同一組名字，有人說「圖示和文字太擠」時，大家指的是同一個地方，也知道該改哪一個 token。潮汐的 Button 有四個部分：' },
        { type: 'table', head: ['部分', '是什麼', '在程式裡', '由誰決定'], rows: [
          ['容器（container）', '可以按的整個區域：底色、邊框、圓角、內距', '`<button class="btn">` 本身', '變體決定底色（`--btn-bg`），尺寸決定內距（`--btn-pad-y`、`--btn-pad-x`）'],
          ['標籤（label）', '說出動作的文字', '`.btn__label`', '尺寸決定字級與行高，變體決定文字顏色（`--btn-text`）'],
          ['圖示（icon，可有可無）', '幫忙辨認動作的小圖', '`.btn__icon`，加上 `aria-hidden="true"`', '尺寸決定大小（`--btn-icon-size`），顏色跟著文字（`currentColor`）'],
          ['焦點外框（focus ring）', '鍵盤焦點停在這裡時，容器外圍的一圈外框', '`.btn:focus-visible` 的 outline', '元件自己（`--btn-focus-width`、`--btn-focus-color`），不隨變體與尺寸改變'],
        ] },
        { type: 'p', text: '部分之間的關係也要寫進規格：圖示在文字前面，間距是 `--btn-gap`；按鈕的名稱來自文字，圖示加上 `aria-hidden="true"`，螢幕閱讀器才不會多念一個沒有意義的圖；容器的高度不是直接寫下的數字，而是內距、行高與邊框加起來的結果。下面是潮汐 Button 的一個實例，這是初級模式的面板，兩個控制項改的是元件 token，選的是 DSY02 定義的間距 token。' },
        { type: 'example', id: 'dsy05-anatomy' },
        { type: 'p', text: '容器高 44px：上下內距 8px（`--space-2`）、行高 24px、上下邊框 2px。邊框在兩個變體都是透明的 2px：主要按鈕的底色會畫到邊框底下，安靜按鈕看不到邊框，但兩者一樣大；之後要加一個有框線的變體時，換上框線的顏色就好，大小不會跳動。把左右內距改成 `--space-5`，容器變寬，其他部分不受影響，這就是把部分分開寫的好處。' },
        { type: 'p', text: '個案分析練習的第一題，把潮汐規格草稿的十條分到四個部分。分好之後，也比較看得出規格漏了什麼。' },
        { type: 'example', id: 'dsy05-spec' },
      ],
    },
    {
      id: 'dsy05-axes', title: '變體、尺寸、狀態：三個不同的問題',
      blocks: [
        { type: 'p', text: '一個元件的樣子，通常由三個獨立的維度決定。變體（variant）回答「這個動作有多重要、是什麼性質」：主要（`.btn--primary`）是一個畫面最重要的動作，安靜（`.btn--quiet`）是可以略過的動作，危險是無法復原的動作。尺寸（size）回答「它放在多密的地方」：標準是預設，小（`.btn--sm`）給書卡與工具列。狀態（state）回答「使用者正在對它做什麼」：預設、滑過、按下、鍵盤焦點、停用。每一種狀態本身該長什麼樣子，UI12 已經逐一設計過；這一課處理的是它們在一整個系統裡的關係。' },
        { type: 'table', head: ['維度', '回答的問題', '潮汐 2.0 的值', '在程式裡', '它改的 token'], rows: [
          ['變體', '多重要、什麼性質', '主要、安靜、危險', '`.btn--primary`、`.btn--quiet`、`.btn--danger`', '顏色：`--btn-bg`、`--btn-text`、`--btn-bg-hover`、`--btn-bg-press`'],
          ['尺寸', '放在多密的地方', '小、標準、大', '`.btn--sm`、不加 class、`.btn--lg`', '間距與字：`--btn-pad-y`、`--btn-pad-x`、`--btn-font-size`、`--btn-line-height`、`--btn-icon-size`'],
          ['狀態', '使用者正在做什麼', '預設、滑過、按下、鍵盤焦點、停用', '`:hover`、`:active`、`:focus-visible`、`:disabled`', '線索由元件統一決定；顏色可以由變體提供'],
        ] },
        { type: 'p', text: '三個維度分開，規則才不會互相打架：變體的規則只換顏色 token，尺寸的規則只換間距與字的 token，兩者可以疊在同一個按鈕上（`class="btn btn--quiet btn--sm"`）。如果「小的安靜按鈕」被寫成一個 `mini-quiet` 變體，下一次需要「小的主要按鈕」時，就得再寫一個；尺寸一旦獨立，就自動適用於每個變體。' },
        { type: 'example', id: 'dsy05-sizes' },
        { type: 'p', text: '這個範例的面板是中級模式：產生的 CSS 有註解，可以看到三個控制項都寫在 `.btn--sm` 規則裡，而且只改 token。兩個小按鈕的高度都是 32px：上下內距 4px、行高 20px、上下邊框 2px。範例也量了小按鈕的大小：至少 24×24px，達到 WCAG 2.5.8 目標尺寸（最低）（AA）的大小條件；這一項通過，不代表整頁都符合 2.5.8，按鈕之間的距離與其他元件仍要另外看。' },
        { type: 'callout', tone: 'tip', title: '一個 class，一個維度', text: '讀別人的元件時，先看它的每個修飾 class 各改了哪些屬性。變體的規則裡出現了內距或字級，或尺寸的規則裡出現了顏色，兩個維度就纏在一起了：下一個沒有人試過的組合，很可能會出問題。' },
      ],
    },
    {
      id: 'dsy05-states', title: '狀態：分得出來，而且到處一樣',
      blocks: [
        { type: 'p', text: 'UI12 處理的是一個按鈕的每一種狀態長什麼樣子。到了設計系統，問題多了一層：同一個狀態要出現在每個變體與每個尺寸上。潮汐為 Button 的狀態訂了三條規範，它們是本課的規範（B），不是 WCAG 的條文：' },
        { type: 'list', ordered: true, items: [
          '分得出來：每一種狀態和預設之間，至少有一個不是顏色的差別。滑過與按下，文字加上底線；鍵盤焦點，容器外圍出現焦點外框。',
          '到處一樣：同一個狀態在每個變體、每個尺寸用同一個線索，同樣的粗細與樣式。顏色可以依變體不同：主要按鈕滑過變深藍，安靜按鈕滑過帶出淡藍。',
          '讀得清楚：每一種狀態都是一組新的文字與底色，文字的對比要重新計算，達到 WCAG 1.4.3 的 AA，這是標準（A）。',
        ] },
        { type: 'p', text: '為什麼要求不只靠顏色？變體本身就用顏色區分：主要按鈕是藍底白字，安靜按鈕是白底藍字。如果狀態也只靠顏色，使用者要同時分辨「這是哪一種按鈕」和「它現在是什麼狀態」，而每個變體的滑過色又都不一樣，很難學起來。一個所有變體共用、不是顏色的線索，在每個變體上意思都一樣，看不清楚顏色差別的人也找得到。用哪一種線索是潮汐的選擇，其他系統也可能用邊框、陰影或位移；重要的是每個變體用同一種。' },
        { type: 'table', head: ['狀態', '線索（每個變體一樣）', '顏色（依變體）'], rows: [
          ['滑過', '文字加底線', '主要 `--blue-800`；安靜 `--blue-50`'],
          ['按下', '文字加底線', '主要 `--blue-900`；安靜 `--blue-100`'],
          ['鍵盤焦點', '3px 實線外框，離容器 2px', '每個變體都是 `--color-focus`'],
          ['停用', '依 UI12：文字較淡，滑過與按下不改變', '每個變體相同（本課的頁面沒有停用的按鈕）'],
        ] },
        { type: 'p', text: '在程式裡，「到處一樣」最可靠的寫法是只寫一次：`.btn:hover { text-decoration-line: var(--btn-state-line); }` 寫在元件上，變體只提供顏色 token（`--btn-bg-hover`）。只要某個變體自己寫了一條 `.btn--quiet:hover`，或在 `.btn--sm` 覆寫了焦點的 token，一致就只能靠人記得。設計練習的兩題，就是這種「各自加了一點」的歷史：第一題（初級）兩個變體的團隊各自決定滑過的樣子，第二題（中級）安靜變體與小尺寸各自覆寫了焦點外框。' },
        { type: 'p', text: '練習的檢查不會真的移動滑鼠。和 UI12 一樣，檢查把元素強制（force）成某個狀態，再量它的樣式，所以規格頁把同樣的按鈕排成一列一列，每一格強制成一種狀態。`distinct` 檢查比較兩格看不看得出差別，要求「不只顏色」時，至少一項差別不能是顏色；`same` 檢查確認幾格的某些屬性完全相同，例如四個按鈕的焦點外框。' },
        { type: 'callout', tone: 'note', title: '檢查的三種分類', text: '【標準】（A）是 WCAG 這類可以客觀量測的要求，例如文字對比；【本課規範】（B）是這一課為了一致而定的限制，例如狀態不只靠顏色、同一個狀態到處一樣、焦點外框至少 2px 並和背景至少 3:1；【設計指引】（C）是常見做法的提醒，例如滑過和按下看得出差別，差多少才夠要看情境。' },
      ],
    },
    {
      id: 'dsy05-combinations', title: '組合數：三個維度相乘',
      blocks: [
        { type: 'p', text: '變體、尺寸與狀態是相乘的。潮汐 2.0 有 3 個變體、3 種尺寸、5 種狀態，就有 3 × 3 × 5 ＝ 45 種組合。每一種都可能出問題，例如某個變體的按下色在小尺寸上對比不夠，所以設計時要畫、上線前要測，文件也要說明。把三個數相加（3 ＋ 3 ＋ 5 ＝ 11），會嚴重低估工作量。' },
        { type: 'table', head: ['改變', '組合數', '多了幾種'], rows: [
          ['潮汐 2.0', '3 × 3 × 5 ＝ 45', '—'],
          ['多 1 個變體', '4 × 3 × 5 ＝ 60', '15（3 種尺寸 × 5 種狀態）'],
          ['多 1 種尺寸', '3 × 4 × 5 ＝ 60', '15（3 個變體 × 5 種狀態）'],
          ['多 1 種狀態，例如「載入中」', '3 × 3 × 6 ＝ 54', '9（3 個變體 × 3 種尺寸）'],
        ] },
        { type: 'p', text: '新增一個值的成本不是「多一個」，而是其他維度的乘積。變體是最常被要求新增的維度（「這個按鈕想要更明顯一點」），每多一個，就多一整排尺寸與狀態，所以變體的數量要守住。個案分析練習的第三題，算島嶼咖啡的提案會讓組合變成多少；這張表的組合數由三個數算出，不直接顯示。' },
        { type: 'example', id: 'dsy05-growth' },
        { type: 'p', text: '控制組合數的另一個方法，是不讓每一格都存在。不是每個變體都需要每一種尺寸：危險按鈕不放進密集的工具列，就不需要小尺寸。把「哪些變體出哪些尺寸」寫成一張支援表，沒有畫面用到的格子不做，每少一格，就少 5 種狀態要設計與測試。狀態則不能這樣刪：鍵盤焦點與停用不是裝飾，每一個支援的格子都要有完整的狀態。個案分析練習的第四題，依設計小組的規則填這張支援表。' },
        { type: 'example', id: 'dsy05-support' },
      ],
    },
    {
      id: 'dsy05-prune', title: '刪掉不必要的變體',
      blocks: [
        { type: 'p', text: '變體失控通常不是一次發生的：一個畫面想要「更明顯」，多了一個深藍的；一個品牌換了顏色，多了一個綠色的；一個橫幅要大一點，多了一個 hero。每一個單獨看都有理由，加起來就是九種寫法。盤點時，對每一種寫法依序問四個問題：' },
        { type: 'list', ordered: true, items: [
          '它和既有的變體，差在強調程度或性質嗎？用途相同、只差一點顏色，就併入既有的變體；「想更明顯」應該靠版面、位置與文字，而不是另一個變體。',
          '它差的是大小嗎？是的話，它是一種尺寸，讓每個變體都能用。',
          '它差的只有品牌色嗎？是的話，交給品牌主題：在主題裡覆寫語意 token（例如 `--color-action`），元件與變體都不必改，做法在 DSY04。',
          '它做的是按鈕的事嗎？按下去打開另一頁的是導覽，應該用連結元件；長得像按鈕的連結，會讓用螢幕閱讀器的人以為按下去會在原地做事。',
        ] },
        { type: 'p', text: '四個問題都答「不是」，而且真的有畫面需要，它才值得成為一個變體。畫面數是參考，不是理由：一個用在 17 個畫面的寫法，如果只差品牌色，仍然不是變體；一個只用在 5 個畫面的危險按鈕，因為性質不同（無法復原），值得保留。個案分析練習的第二題，用潮汐 2.0 的盤點紀錄練習這四個問題。' },
        { type: 'example', id: 'dsy05-audit' },
        { type: 'callout', tone: 'warning', title: '刪掉也要有遷移', text: '把 `pay` 併入 `primary`、把 `coffee` 改成品牌主題，舊程式不會自己改好。盤點的結果要寫成遷移清單：哪些畫面要改 class、舊的寫法什麼時候移除，並在版本紀錄裡說明。版本與廢棄的做法在 DSY09。' },
      ],
    },
    {
      id: 'dsy05-spec-sheet', title: '寫成一份元件規格',
      blocks: [
        { type: 'p', text: '把這一課的結果寫下來，就是一份元件規格的骨架。一份按鈕的規格至少要回答下面幾件事，學完這一課，你應該寫得出每一項：' },
        { type: 'list', items: [
          '結構：四個組成部分、它們的排列與間距、名稱從哪裡來。',
          '變體：有哪些、各用在什麼時候、各自的顏色 token；什麼時候不要用，例如導覽用連結。',
          '尺寸：有哪些、各自的間距與字級 token，以及支援表：哪些變體出哪些尺寸。',
          '狀態：每一種狀態的線索與顏色，哪些由元件統一決定，哪些由變體提供。',
          '無障礙：名稱、焦點外框、對比與目標大小的要求，以及怎麼驗收。',
        ] },
        { type: 'p', text: '元件的屬性怎麼命名、預設值怎麼定在 DSY06，把無障礙寫進元件在 DSY07，文件怎麼組織在 DSY08。' },
        { type: 'p', text: '這一課的檢查確認的是幾件可以量的事：在強制的狀態下，各格的樣式看不看得出差別、差別是不是只有顏色、同一個狀態的屬性是否相同，以及文字與焦點外框的對比、小按鈕的大小。它們用強制的狀態量樣式，不是真的滑鼠、觸控與鍵盤；通過檢查不代表按鈕符合 WCAG 的所有要求，也不代表使用者一定注意得到每一種狀態。交付之前，仍要用滑鼠、手指與鍵盤各試一次。' },
        { type: 'callout', tone: 'tip', title: '用一張表檢查一致', text: '把狀態整理成一張表：一列一個狀態，一欄一個變體，每一格寫出線索與 token。同一列裡，線索那一欄應該每一格都一樣；有一格不一樣時，先問它是不是一條沒有人記得的覆寫。' },
      ],
    },
  ],
  examples: [],
  exercises: [],
  quiz: [
    {
      id: 'dsy05-q1', prompt: '潮汐 Button 規格的一條寫著：「只在鍵盤焦點（:focus-visible）出現，3px 實線，離容器 2px」。這一條屬於元件的哪一個組成部分？',
      options: [
        '容器，因為外框圍著容器畫',
        '標籤，因為鍵盤使用者要讀的是文字',
        '焦點外框，它是獨立的一個部分',
        '圖示，因為它和圖示一樣只是裝飾',
      ],
      answer: 2,
      explanation: '焦點外框有自己的出現時機（只在鍵盤焦點）、粗細、顏色與離容器的距離，而且要在每個變體一樣，所以是獨立的一個部分。它畫在容器外圍，但不是容器的邊框；它也不是裝飾，鍵盤使用者靠它知道焦點在哪裡。',
    },
    {
      id: 'dsy05-q2', prompt: '首頁橫幅的按鈕和主要按鈕一樣是藍底白字，只是字級 20px、內距較大。在潮汐裡，它應該怎麼處理？',
      options: [
        '新增一個 hero 變體，專門給首頁橫幅使用',
        '當成主要變體的大尺寸：差的是大小，交給尺寸規則',
        '新增一種狀態，叫做「強調」',
        '在首頁自己的樣式裡直接覆寫字級與內距，不放進設計系統',
      ],
      answer: 1,
      explanation: '它和主要按鈕的強調程度與用途相同，差的只有大小，所以是一種尺寸。做成尺寸，其他變體需要時也能用；做成 hero 變體，就多了一整套要維護的狀態。在首頁自己覆寫，會讓這個按鈕脫離系統，下次改主要按鈕時它不會跟著變。',
    },
    {
      id: 'dsy05-q3', prompt: '島嶼咖啡的主要按鈕和島嶼書店的只差在顏色：一個綠、一個藍。潮汐應該怎麼支援？',
      options: [
        '新增一個 coffee 變體，島嶼咖啡的頁面都改用它',
        '讓島嶼咖啡複製一份按鈕元件，兩邊各自維護',
        '把兩個品牌的顏色都寫進主要變體，再加一個 class，讓島嶼咖啡的頁面切換成綠色',
        '由島嶼咖啡的品牌主題覆寫語意 token，例如 --color-action',
      ],
      answer: 3,
      explanation: '只差品牌色的，交給品牌主題：主題覆寫 `--color-action`，主要變體讀這個語意 token，就會在島嶼咖啡變成綠色，元件與變體都不必改（DSY04）。新增變體會多一整套尺寸與狀態；複製元件會讓兩邊慢慢長得不一樣。',
    },
    {
      id: 'dsy05-q4', prompt: '潮汐的按鈕有 3 個變體、3 種尺寸、5 種狀態。如果再加 1 個變體，要多設計與測試幾種組合？',
      options: ['1 種', '5 種', '15 種', '60 種'],
      answer: 2,
      explanation: '新的變體要有每一種尺寸，每一種尺寸又要有每一種狀態：3 × 5 ＝ 15 種。總數從 45 種變成 60 種；60 是新的總數，不是多出來的數量。新增一個值的成本，是其他維度的乘積。',
    },
    {
      id: 'dsy05-q5', prompt: '主要按鈕的焦點外框是 3px 深藍，安靜按鈕的是 1px 淺藍，理由是「安靜按鈕比較輕」。依潮汐的規範，下面哪一個說法正確？',
      options: [
        '不對：焦點是狀態，同一個狀態在每個變體要一樣',
        '沒有問題：每個變體本來就應該有自己的焦點樣子',
        '只要淺藍的外框和背景有 3:1，兩種樣子就都可以保留',
        '應該把兩種按鈕的外框都拿掉，改成只用底色的深淺表示焦點',
      ],
      answer: 0,
      explanation: '焦點外框屬於元件的狀態，不屬於變體：變體決定容器與文字的顏色，不該改變「焦點在這裡」的樣子。對比夠只是要求之一，一致是另一項；拿掉外框、只用底色，焦點就變成只靠顏色，也違反「不只靠顏色」的規範。',
    },
    {
      id: 'dsy05-q6', prompt: '依潮汐的規範，主要按鈕滑過時，只把底色從 --blue-700 換成 --blue-800，其他都不變。這樣夠嗎？',
      options: [
        '夠：深一級的藍已經看得出差別',
        '不夠：滑過時要換成另一個色相，例如從藍色換成綠色，差別才夠明顯',
        '夠：只要白字在兩種底色上都達到 AA',
        '不夠：只差在顏色，還要一個不是顏色的線索，例如文字的底線',
      ],
      answer: 3,
      explanation: '潮汐的規範要求每一種狀態和預設之間，至少有一個不是顏色的差別；換色相仍然是顏色。文字對比達到 AA 是另一項要求，兩者都要做到。滑過加上底線，安靜按鈕也用同一個線索，兩個變體的滑過就是同一個意思。',
    },
    {
      id: 'dsy05-q7', prompt: '潮汐 2.0 有 3 個變體與 3 種尺寸。是不是每個變體都要支援每一種尺寸？',
      options: [
        '不必：只支援有畫面用到的格子，每少一格就少 5 種狀態要做',
        '是：缺了任何一格，元件就不完整',
        '是：之後也許用得到，先做起來比較省事',
        '不必：而且每個變體最好只有一種尺寸',
      ],
      answer: 0,
      explanation: '支援表只留下有畫面需要的格子，例如危險按鈕不放進工具列，就不做小尺寸。每一個支援的格子都要有完整的狀態，所以少一格就少 5 種組合。「之後也許用得到」會讓組合數一直長；每個變體只有一種尺寸，則讓書卡與工具列沒有可用的大小。',
    },
    {
      id: 'dsy05-q8', prompt: '這一課的設計練習，檢查全部通過了。下面哪一個說法最恰當？',
      options: [
        '這些按鈕已經符合 WCAG 的所有要求，可以直接上線',
        '每一位使用者在每一種裝置上，都一定看得出每一種狀態',
        '確認了量到的幾件事，不代表符合 WCAG；真的滑鼠、手指與鍵盤還要再試',
        '檢查只是參考，沒有通過也沒有關係',
      ],
      answer: 2,
      explanation: '檢查用強制的狀態量樣式：差別是否存在、是否不只顏色、是否一致，以及對比與大小。它們是必要條件，不是證明：不代表整頁符合 WCAG，也不保證使用者注意得到。標準（A）與本課規範（B）的項目在練習裡都要做到，不是「沒有關係」。',
    },
  ],
  webCode: {
    modes: ['beginner', 'intermediate'],
    examples: [anatomy, sizes],
    exercises: [exVariants, exFocus],
  },
  cases: {
    scenarios: [spec, audit, growth, support],
    exercises: caseExercises,
  },
};
