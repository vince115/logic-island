import type { CaseScenario } from '@/lib/case/types';
import { designExample, designExercise } from '@/lib/webcode/controls';
import type { WebControl, WebExample } from '@/lib/webcode/lesson';
import type { LessonContent } from '../schema';

/*
 * DSY04 主題與多品牌 (DSY-2). An intermediate lesson of the design-systems island (設計系統島). It continues DSY03's
 * world: 島嶼生活集團's design system 潮汐 (Tide), one palette of base tokens (gray, brand blue for 島嶼書店, teal for
 * 島嶼咖啡), semantic tokens pointing at it, component tokens pointing at the semantic tokens. A theme and a brand are
 * each a rule scoped to an attribute on <html> (`[data-theme="dark"]`, `[data-brand="coffee"]`) that overrides semantic
 * tokens only (W18d's token control with a `{ selector, property: '--name' }` target); components never know which theme
 * or brand they are in. The dark theme is switched by the page's own 深色模式 button (as UI13 does: the check frame is
 * always color-scheme light and cannot emulate prefers-color-scheme); the brand by DSY03's 示範工具 box (a real product
 * writes data-brand on <html>). Checks click those switches first (W1), then measure text contrast in that combination
 * (W15, `every`), read a component's colour (`style`) and compare components that read the same semantic token (W16
 * `same`). Coffee in the dark theme matches both rules; the two have the same specificity, so a rule matching both
 * attributes supplies its value. Text contrast is a standard (A, WCAG 1.4.3 AA); components on one semantic token
 * sharing their colour is this lesson's rule (B). Pages: a plain page (one switch, five overrides), a beginner panel (the
 * brand rule) and an intermediate panel (four combinations side by side, the combined rule); exercises: a beginner panel
 * (the dark theme's four semantic tokens) and an intermediate one (the coffee rules, with a colleague's component-token
 * override to undo). Case analysis (CA1): tokens classified by what varies them, and a theme × brand × token matrix of
 * overrides checked against a contrast table. Colours and values are illustrative; ratios computed with WCAG 2.x.
 */

// ---- shared values ---------------------------------------------------------------------------------------------------
const GRAY_0 = '#ffffff';
const GRAY_100 = '#eef1f4';
const GRAY_300 = '#d4d8dd';
const GRAY_700 = '#3a4452';
const GRAY_900 = '#23282f';
const BLUE_300 = '#9dbff0';
const BLUE_700 = '#1e5bb8';
const TEAL_300 = '#7fd1c7';
const TEAL_700 = '#0f766e';

/** A page: its own styles first, then style.css (the panel's CSS applies last), then script.js if it has one. */
const page = (o: { title: string; attrs: string; style: string; body: string; script?: boolean }) => `<!DOCTYPE html>
<html lang="zh-Hant"${o.attrs ? ` ${o.attrs}` : ''}>
<head>
  <title>${o.title}</title>
  <style>
${o.style}
  </style>
  <link rel="stylesheet" href="style.css">
</head>
<body>
${o.body}${o.script === false ? '' : '\n  <script src="script.js"></script>'}
</body>
</html>`;

/** 潮汐's palette (base tokens) as a page declares it: the grays, and the blue and teal scales of the two brands. */
const PALETTE = `      /* 基礎 token：潮汐的色票，兩個品牌的色階都在這裡 */
      --gray-0: ${GRAY_0}; --gray-100: ${GRAY_100}; --gray-300: ${GRAY_300}; --gray-700: ${GRAY_700}; --gray-900: ${GRAY_900};
      --blue-300: ${BLUE_300}; --blue-700: ${BLUE_700}; --teal-300: ${TEAL_300}; --teal-700: ${TEAL_700};`;
/** The light theme of 島嶼書店 (the default, on :root), and the button's component tokens. */
const LIGHT = `      /* 語意 token：書店的淺色主題（預設） */
      --color-surface: var(--gray-0); --color-text: var(--gray-900); --color-border: var(--gray-300);
      --color-action: var(--blue-700); --color-action-text: var(--gray-0);
      /* 元件 token：按鈕的旋鈕，指向語意 token */
      --button-bg: var(--color-action); --button-text: var(--color-action-text);`;
/** The dark theme, complete: five semantic tokens re-pointed, nothing else. */
const DARK = `    /* 深色主題：只覆寫語意 token。color-scheme 讓瀏覽器自己畫的部分（捲軸、表單）也換成深色 */
    [data-theme="dark"] {
      color-scheme: dark;
      --color-surface: var(--gray-900); --color-text: var(--gray-100); --color-border: var(--gray-700);
      --color-action: var(--blue-300); --color-action-text: var(--gray-900);
    }`;
const BODY_CSS = '    body { margin: 0; padding: 16px; font-family: sans-serif; color: var(--color-text); background-color: var(--color-surface); }';
const TOGGLE_CSS = '    .toggle { display: block; margin: 0 0 12px; padding: 6px 12px; border: 1px solid var(--color-border); border-radius: 6px; background-color: var(--color-surface); color: var(--color-text); font-family: inherit; font-size: 14px; }';
const TOGGLE_HTML = '  <button id="theme" class="toggle" type="button" aria-pressed="false">深色模式</button>';

/** The demo tool's look (DSY03's): plainly not part of the page (a dashed box, fixed colours that no token reaches). */
const TOOLS_CSS = `    .tools { max-width: 340px; margin: 16px 0 0; padding: 8px 12px; border: 1px dashed #5b6472; font-size: 14px; color: #23282f; background-color: #ffffff; }
    .tools p { margin: 0 0 8px; }
    .tools button { margin: 0 8px 8px 0; padding: 4px 12px; border: 1px solid #5b6472; border-radius: 6px; background-color: #ffffff; color: #23282f; font-family: inherit; font-size: 14px; }
    .tools .log { margin: 0; min-height: 20px; }`;
const TOOLS_HTML = `  <div class="tools">
    <p>示範工具（不是產品頁面的一部分）</p>
    <button id="brand" type="button">切換品牌</button>
    <p class="log" role="status"></p>
  </div>`;

/** The page's own theme switch (part of the product, as in UI13). */
const THEME_JS = `// 頁面自己的主題切換：把 <html> 的 data-theme 在 light 與 dark 之間切換
const theme = document.getElementById('theme');
theme.addEventListener('click', () => {
  const dark = document.documentElement.dataset.theme !== 'dark';
  document.documentElement.dataset.theme = dark ? 'dark' : 'light';
  theme.setAttribute('aria-pressed', String(dark));
});`;
/** The demo tool: the same page shown as either brand (a real product writes data-brand on <html> once). */
const BRAND_JS = `// 示範工具：讓同一頁輪流以兩個品牌顯示。真實的產品把 data-brand 直接寫在 <html> 上，不讓使用者切換
const log = document.querySelector('.log');
document.getElementById('brand').addEventListener('click', () => {
  const coffee = document.documentElement.dataset.brand !== 'coffee';
  document.documentElement.dataset.brand = coffee ? 'coffee' : 'books';
  log.textContent = coffee ? '現在是島嶼咖啡（data-brand="coffee"）。' : '現在是島嶼書店（data-brand="books"）。';
});`;

const THEME = { do: 'click', selector: '#theme' } as const;
const BRAND = { do: 'click', selector: '#brand' } as const;

// ---- example 1: one switch, five overrides (a plain page) ----------------------------------------------------------------
const SWITCH_HTML = `<!DOCTYPE html>
<html lang="zh-Hant" data-theme="light">
<head>
  <title>燈塔看守人｜島嶼書店</title>
  <link rel="stylesheet" href="style.css">
</head>
<body>
  <button id="theme" class="toggle" type="button" aria-pressed="false">深色模式</button>
  <article class="card">
    <h1 class="title">燈塔看守人</h1>
    <p class="meta">海島文學社 著・NT$ 360</p>
    <button class="buy" type="button">加入購物車</button>
    <a class="more" href="#author">看同作者的書</a>
  </article>
  <script src="script.js"></script>
</body>
</html>`;
const SWITCH_CSS = `:root {
${PALETTE.replace(/^ {4}/gm, '')}
${LIGHT.replace(/^ {4}/gm, '')}
}
${DARK.replace(/^ {4}/gm, '')}
/* 元件：只讀語意 token 與元件 token，不知道現在是哪個主題 */
${BODY_CSS.replace(/^ {4}/gm, '')}
${TOGGLE_CSS.replace(/^ {4}/gm, '')}
.card { max-width: 340px; padding: 16px; border: 1px solid var(--color-border); border-radius: 8px; background-color: var(--color-surface); }
.title { margin: 0 0 4px; font-size: 18px; }
.meta { margin: 0 0 12px; font-size: 14px; }
.buy { display: block; margin: 0 0 8px; padding: 8px 16px; border: 0; border-radius: 6px; background-color: var(--button-bg); color: var(--button-text); font-family: inherit; font-size: 16px; }
.more { font-size: 16px; color: var(--color-action); }`;

const CARD_TEXT = '.card .title, .card .meta, .card .buy, .card .more';

const oneSwitch: WebExample = {
  id: 'dsy04-switch', title: '一個開關，五個語意 token 換指向',
  description: '島嶼書店的書卡只讀語意 token：卡片的表面是 `var(--color-surface)`，連結是 `var(--color-action)`，按鈕讀元件 token `--button-bg`，它再指向 `--color-action`。打開 style.css：`:root` 是淺色主題，`[data-theme="dark"]` 只把五個語意 token 改指向色票的另一格，下面元件的規則沒有一個寫到主題。按預覽裡的「深色模式」，頁面自己的指令稿把 `<html>` 的 `data-theme` 改成 `dark`。',
  files: { html: SWITCH_HTML, css: SWITCH_CSS, js: THEME_JS },
  observe: [
    { check: 'attr', selector: 'html', name: 'data-theme', value: 'light', label: '一開始是淺色主題：`<html data-theme="light">`' },
    { check: 'style', selector: '.card', property: 'background-color', value: GRAY_0, label: '淺色：卡片的表面 --color-surface 指向灰 0（#ffffff）' },
    { check: 'style', selector: '.buy', property: 'background-color', value: BLUE_700, label: '淺色：按鈕沿著 --button-bg → --color-action → --blue-700，是 #1e5bb8' },
    THEME,
    { check: 'attr', selector: 'html', name: 'data-theme', value: 'dark', label: '按下「深色模式」：`data-theme` 變成 `dark`，[data-theme="dark"] 對上了 <html>' },
    { check: 'style', selector: '.card', property: 'background-color', value: GRAY_900, label: '深色：同一條 .card 規則，表面跟著 --color-surface 變成灰 900（#23282f）' },
    { check: 'style', selector: '.buy', property: 'background-color', value: BLUE_300, label: '深色：按鈕的規則一行沒改，底色跟著 --color-action 變成藍 300（#9dbff0）' },
    { check: 'contrast', category: 'A', selector: CARD_TEXT, every: true, label: '深色：書名、作者、按鈕與連結的文字都達到 AA（WCAG 1.4.3，一般文字 4.5:1）' },
  ],
};

// ---- example 2: the brand rule (beginner panel) ----------------------------------------------------------------------------
const NEWS_PAGE = page({
  title: '訂閱電子報｜島嶼生活', attrs: 'data-brand="books"',
  style: `    :root {
${PALETTE}
${LIGHT}
    }
${BODY_CSS}
    .news { max-width: 340px; padding: 16px; border: 1px solid var(--color-border); border-radius: 8px; background-color: var(--color-surface); }
    .news h1 { margin: 0 0 4px; font-size: 18px; }
    .news p { margin: 0 0 12px; font-size: 14px; }
    .subscribe { display: block; margin: 0 0 8px; padding: 8px 16px; border: 0; border-radius: 6px; background-color: var(--button-bg); color: var(--button-text); font-family: inherit; font-size: 16px; }
    .more { font-size: 16px; color: var(--color-action); }
${TOOLS_CSS}`,
  body: `  <section class="news">
    <h1>訂閱島嶼生活電子報</h1>
    <p>每週一封：新書、新豆子與店裡的活動。</p>
    <button class="subscribe" type="button">訂閱</button>
    <a class="more" href="#archive">看過去的電子報</a>
  </section>
${TOOLS_HTML}`,
});

const brandAction: WebControl = { id: 'coffee-action', label: '咖啡：主要動作色（--color-action）', target: { selector: '[data-brand="coffee"]', property: '--color-action' }, input: 'token',
  values: ['--blue-700', '--teal-300', '--teal-700'], names: ['基礎：藍 700（和書店相同）', '基礎：青綠 300', '基礎：青綠 700'] };

const brand = designExample({
  id: 'dsy04-brand', title: '品牌規則：咖啡只覆寫主要動作色',
  description: '電子報的訂閱卡片是潮汐的共用元件，書店與咖啡都在用。`<html>` 上的 `data-brand` 說現在是哪個品牌；面板寫的是 `[data-brand="coffee"]` 這條規則，裡面只有一個語意 token：主要動作色，現在指向青綠 700。按示範工具的「切換品牌」，`data-brand` 變成 `coffee`：按鈕與連結一起換成青綠。再把面板改指向青綠 300 試試：按鈕上的白字幾乎看不見。',
  files: { html: NEWS_PAGE, js: BRAND_JS },
  design: { mode: 'beginner', controls: [brandAction], initial: { 'coffee-action': '--teal-700' } },
  observe: [
    { check: 'style', selector: '.subscribe', property: 'background-color', value: BLUE_700, label: '書店：按鈕是 :root 的主要動作色，藍 700（#1e5bb8）' },
    BRAND,
    { check: 'attr', selector: 'html', name: 'data-brand', value: 'coffee', label: '示範工具把 <html> 的 data-brand 換成 coffee' },
    { check: 'style', selector: '.subscribe', property: 'background-color', value: TEAL_700, label: '咖啡：品牌規則只覆寫 --color-action，按鈕變成青綠 700（#0f766e）' },
    { check: 'style', selector: '.more', property: 'color', value: TEAL_700, label: '連結也一起換：它讀的是同一個語意 token' },
    { check: 'contrast', category: 'A', selector: '.news .subscribe, .news .more', every: true, label: '咖啡：按鈕的白字與連結都達到 AA（WCAG 1.4.3，5.47:1）' },
  ],
});

// ---- example 3: four combinations side by side (intermediate panel) -------------------------------------------------------
const PREVIEW_PAGE = page({
  title: '主題預覽｜潮汐', attrs: '', script: false,
  style: `    :root {
${PALETTE}
      /* 語意 token：預設是書店的淺色主題 */
      --color-surface: var(--gray-0); --color-text: var(--gray-900); --color-border: var(--gray-300);
      --color-action: var(--blue-700); --color-action-text: var(--gray-0);
    }
${DARK}
    /* 品牌：咖啡只換主要動作色 */
    [data-brand="coffee"] { --color-action: var(--teal-700); }
    body { margin: 0; padding: 16px; font-family: sans-serif; color: #23282f; background-color: #ffffff; }
    h1 { margin: 0 0 12px; font-size: 18px; }
    .grid { display: grid; grid-template-columns: repeat(2, minmax(0, 1fr)); gap: 12px; max-width: 520px; }
    /* 預覽的元件直接讀語意 token（元件 token 宣告在 :root 時，區塊裡的覆寫傳不到它） */
    .preview { padding: 12px; border: 1px solid var(--color-border); border-radius: 8px; background-color: var(--color-surface); color: var(--color-text); }
    .preview h2 { margin: 0 0 4px; font-size: 15px; }
    .preview p { margin: 0 0 8px; font-size: 14px; }
    .preview .btn { display: block; margin: 0 0 8px; padding: 6px 12px; border: 0; border-radius: 6px; background-color: var(--color-action); color: var(--color-action-text); font-family: inherit; font-size: 14px; }
    .preview a { font-size: 14px; color: var(--color-action); }`,
  body: `  <h1>潮汐・主題預覽</h1>
  <div class="grid">
${[['books', 'light', '島嶼書店・淺色'], ['books', 'dark', '島嶼書店・深色'], ['coffee', 'light', '島嶼咖啡・淺色'], ['coffee', 'dark', '島嶼咖啡・深色']].map(([b, t, name]) => `    <section class="preview" data-brand="${b}" data-theme="${t}">
      <h2>${name}</h2>
      <p>本週推薦已經上架。</p>
      <button class="btn" type="button">加入購物車</button>
      <a href="#more">看更多</a>
    </section>`).join('\n')}
  </div>`,
});

const comboAction: WebControl = { id: 'coffee-dark-action', label: '咖啡深色：主要動作色（--color-action）', target: { selector: '[data-brand="coffee"][data-theme="dark"]', property: '--color-action' }, input: 'token',
  values: ['--blue-300', '--teal-300', '--teal-700'], names: ['基礎：藍 300（和書店深色相同）', '基礎：青綠 300', '基礎：青綠 700'] };
const at = (b: string, t: string) => `[data-brand="${b}"][data-theme="${t}"] .btn`;

const matrix = designExample({
  id: 'dsy04-matrix', title: '四種組合並排：兩個屬性都對上的規則',
  description: '潮汐的主題預覽頁：四個區塊各自帶著 `data-brand` 與 `data-theme`。頁面自己的樣式有深色規則與咖啡規則；咖啡深色同時對上兩條，它們的特異度相同。面板寫的是第三條規則 `[data-brand="coffee"][data-theme="dark"]`，兩個屬性選擇器的特異度比一個高，所以它的值勝出。這是中階模式：讀右邊的 CSS，再把咖啡深色改指向青綠 700，看右下角的連結。',
  files: { html: PREVIEW_PAGE },
  design: { mode: 'intermediate', controls: [comboAction], initial: { 'coffee-dark-action': '--teal-300' } },
  observe: [
    { check: 'style', selector: at('books', 'light'), property: 'background-color', value: BLUE_700, label: '書店・淺色：沒有規則覆寫，用 :root 的藍 700' },
    { check: 'style', selector: at('books', 'dark'), property: 'background-color', value: BLUE_300, label: '書店・深色：深色規則把 --color-action 指向藍 300' },
    { check: 'style', selector: at('coffee', 'light'), property: 'background-color', value: TEAL_700, label: '咖啡・淺色：品牌規則把它指向青綠 700' },
    { check: 'style', selector: at('coffee', 'dark'), property: 'background-color', value: TEAL_300, label: '咖啡・深色：兩個屬性都對上的規則勝出，指向青綠 300' },
    { check: 'contrast', category: 'A', selector: '.preview h2, .preview p, .preview .btn, .preview a', every: true, label: '四種組合裡，每一段文字都達到 AA（WCAG 1.4.3，一般文字 4.5:1）' },
  ],
});

// ---- exercise 1: the dark theme's four semantic tokens (beginner panel) -----------------------------------------------------
const BOOK_PAGE = page({
  title: '海風的筆記｜島嶼書店', attrs: 'data-theme="light"',
  style: `    :root {
${PALETTE}
${LIGHT}
    }
    /* 深色主題：color-scheme 與外框已經決定好了；其他語意 token 在面板裡 */
    [data-theme="dark"] { color-scheme: dark; --color-border: var(--gray-700); }
${BODY_CSS}
${TOGGLE_CSS}
    .card { max-width: 340px; padding: 16px; border: 1px solid var(--color-border); border-radius: 8px; background-color: var(--color-surface); }
    .title { margin: 0 0 4px; font-size: 18px; }
    .meta { margin: 0 0 12px; font-size: 14px; }
    .buy { display: block; margin: 0 0 8px; padding: 8px 16px; border: 0; border-radius: 6px; background-color: var(--button-bg); color: var(--button-text); font-family: inherit; font-size: 16px; }
    .more { font-size: 16px; color: var(--color-action); }`,
  body: `${TOGGLE_HTML}
  <article class="card">
    <h1 class="title">海風的筆記</h1>
    <p class="meta">林小島 著・NT$ 320</p>
    <button class="buy" type="button">加入購物車</button>
    <a class="more" href="#author">看同作者的書</a>
  </article>`,
});

const dark = (id: string, label: string, token: `--${string}`, values: `--${string}`[], names: string[]): WebControl =>
  ({ id, label, target: { selector: '[data-theme="dark"]', property: token }, input: 'token', values, names });

const LIGHT_AA = '淺色：書名、作者、按鈕與連結的文字都達到 AA（WCAG 1.4.3，一般文字 4.5:1）';
const DARK_SURFACE = '深色：卡片的表面跟著 --color-surface 換成灰 900（#23282f）';
const DARK_TEXT = '深色：書名與作者在卡片上達到 AA';
const DARK_LINK = '深色：「看同作者的書」連結在卡片上達到 AA';
const DARK_BUTTON = '深色：「加入購物車」按鈕上的文字達到 AA';

const darkExercise = designExercise({
  id: 'dsy04-x-dark', title: '書籍頁：替深色主題挑值',
  statement: '島嶼書店的書籍頁要加上深色模式。頁面的元件只讀語意 token：卡片的表面讀 `--color-surface`，文字讀 `--color-text`，連結讀 `--color-action`；按鈕讀元件 token `--button-bg` 與 `--button-text`，它們指向 `--color-action` 與 `--color-action-text`。面板裡已經有 `[data-theme="dark"]` 這條規則，四個語意 token 卻都還指向淺色主題的那一格，所以按下頁面的「深色模式」什麼都沒變。用四個 token 選單替深色主題挑值，元件一行都不用改。檢查先量淺色主題的文字，再按「深色模式」，量卡片的表面、文字、連結與按鈕上的字。只要操作控制項，不需要寫 CSS。',
  hints: [
    '先在預覽裡按「深色模式」：卡片完全沒變，因為深色規則的四個語意 token 還指向灰 0、灰 900、藍 700、灰 0。之後每改一個選單，預覽都會留在深色，直接看得出效果；「重設」會讓控制項和頁面都回到一開始。',
    '深色主題把表面與文字對調：表面指向灰 900，文字要選一個在灰 900 上讀得清楚的灰。',
    '主要動作色也是連結的文字色。藍 700 在白色上 6.47:1，在灰 900 上只剩 2.29:1。',
    '主要動作色變淺之後，按鈕上的字要跟著變深：語意 token 成對覆寫。',
  ],
  explanation: '參考解答：深色規則裡，表面指向灰 900（`--color-surface: var(--gray-900)`），文字指向灰 100，主要動作色指向藍 300，主要動作上的文字色指向灰 900。四行都寫在 `[data-theme="dark"]` 裡，卡片、按鈕、連結的規則沒有改：它們只讀語意 token，所以不知道、也不需要知道現在是哪個主題。對比是標準（A，WCAG 1.4.3 AA）：灰 100 在灰 900 上 13.08:1；藍 300 的連結在灰 900 上 7.87:1，灰 900 的字在藍 300 的按鈕上也是 7.87:1。常見的錯：主要動作色留在藍 700，連結在灰 900 上只有 2.29:1；換成藍 300 卻留著白字，按鈕上只剩 1.88:1；忘了換文字，灰 900 的字寫在灰 900 的表面上，1:1，完全看不見。淺色主題由 `:root` 決定，面板改不到它，所以第一個檢查一定通過；它在那裡，是因為每個主題都要量一次。',
  fixed: { html: BOOK_PAGE, js: THEME_JS },
  design: {
    mode: 'beginner',
    controls: [
      dark('dark-surface', '深色：表面（--color-surface）', '--color-surface', ['--gray-0', '--gray-900'], ['基礎：灰 0（白）', '基礎：灰 900']),
      dark('dark-text', '深色：文字（--color-text）', '--color-text', ['--gray-900', '--gray-100'], ['基礎：灰 900', '基礎：灰 100']),
      dark('dark-action', '深色：主要動作色（--color-action）', '--color-action', ['--blue-700', '--blue-300'], ['基礎：藍 700', '基礎：藍 300']),
      dark('dark-action-text', '深色：主要動作上的文字色（--color-action-text）', '--color-action-text', ['--gray-0', '--gray-900'], ['基礎：灰 0（白）', '基礎：灰 900']),
    ],
    initial: { 'dark-surface': '--gray-0', 'dark-text': '--gray-900', 'dark-action': '--blue-700', 'dark-action-text': '--gray-0' },
  },
  solution: { 'dark-surface': '--gray-900', 'dark-text': '--gray-100', 'dark-action': '--blue-300', 'dark-action-text': '--gray-900' },
  steps: [
    { check: 'contrast', category: 'A', selector: CARD_TEXT, every: true, label: LIGHT_AA },
    THEME,
    { check: 'style', selector: '.card', property: 'background-color', value: GRAY_900, label: DARK_SURFACE },
    { check: 'contrast', category: 'A', selector: '.card .title, .card .meta', every: true, label: DARK_TEXT },
    { check: 'contrast', category: 'A', selector: '.card .more', label: DARK_LINK },
    { check: 'contrast', category: 'A', selector: '.card .buy', label: DARK_BUTTON },
  ],
  mistakes: [
    { state: { 'dark-text': '--gray-100', 'dark-action': '--blue-300', 'dark-action-text': '--gray-900' }, fails: DARK_SURFACE,
      why: '文字與主要動作都換了，表面還指向灰 0：卡片仍是白色，灰 100 的字寫在白色上只有 1.13:1。深色主題從表面開始，其他的值都要配著它挑。' },
    { state: { 'dark-surface': '--gray-900', 'dark-action': '--blue-300', 'dark-action-text': '--gray-900' }, fails: DARK_TEXT,
      why: '表面換成灰 900，文字卻還指向灰 900：書名和作者與表面同色，1:1，完全看不見。表面與文字是一對，要一起覆寫。' },
    { state: { 'dark-surface': '--gray-900', 'dark-text': '--gray-100', 'dark-action-text': '--gray-900' }, fails: DARK_LINK,
      why: '主要動作色留在藍 700：它在白色上 6.47:1，在灰 900 上只剩 2.29:1，連結讀不清楚，按鈕上的深色字也一樣。在一個主題合格的一格，換了表面就要重新量。' },
    { state: { 'dark-surface': '--gray-900', 'dark-text': '--gray-100', 'dark-action': '--blue-300' }, fails: DARK_BUTTON,
      why: '主要動作色換成藍 300，連結清楚了；按鈕上的字卻還是白色，白字在藍 300 上只有 1.88:1。主要動作色與它上面的文字色是成對的語意 token。' },
  ],
});

// ---- exercise 2: the coffee rules, light and dark (intermediate panel) -------------------------------------------------------
const MEMBER_PAGE = page({
  title: '加入島嶼會員｜島嶼生活', attrs: 'data-theme="light" data-brand="books"',
  style: `    :root {
${PALETTE}
${LIGHT}
    }
${DARK}
${BODY_CSS}
${TOGGLE_CSS}
    .member { max-width: 340px; padding: 16px; border: 1px solid var(--color-border); border-radius: 8px; background-color: var(--color-surface); }
    .tag { display: inline-block; margin: 0 0 8px; padding: 2px 8px; border-radius: 4px; background-color: var(--color-action); color: var(--color-action-text); font-size: 14px; }
    .title { margin: 0 0 4px; font-size: 18px; }
    .text { margin: 0 0 12px; font-size: 14px; }
    .join { display: block; margin: 0 0 8px; padding: 8px 16px; border: 0; border-radius: 6px; background-color: var(--button-bg); color: var(--button-text); font-family: inherit; font-size: 16px; }
    .more { font-size: 16px; color: var(--color-action); }
${TOOLS_CSS}`,
  body: `${TOGGLE_HTML}
  <section class="member">
    <p class="tag">會員限定</p>
    <h1 class="title">加入島嶼會員</h1>
    <p class="text">書店與咖啡共用一張會員卡，第一次消費享九折。</p>
    <button class="join" type="button">免費加入</button>
    <a class="more" href="#terms">會員權益說明</a>
  </section>
${TOOLS_HTML}`,
});

const MEMBER_TEXT = '.member .tag, .member .title, .member .text, .member .join, .member .more';
const SAME_PARTS = '.member .join, .member .tag';

const BOOKS_LIGHT = '書店・淺色：「免費加入」是品牌藍 700';
const COFFEE_BUTTON = '咖啡・淺色：「免費加入」換成青綠 700';
const COFFEE_SAME = '咖啡・淺色：按鈕與「會員限定」標籤的底色相同（本課規範：讀同一個語意 token 的元件一起換）';
const COFFEE_AA = '咖啡・淺色：卡片裡每一段文字都達到 AA（WCAG 1.4.3，一般文字 4.5:1）';
const COFFEE_DARK_BUTTON = '咖啡・深色：「免費加入」跟著主要動作色換成青綠 300';
const COFFEE_DARK_SAME = '咖啡・深色：按鈕與「會員限定」標籤的底色仍然相同（本課規範）';
const COFFEE_DARK_AA = '咖啡・深色：卡片裡每一段文字都達到 AA';
const BOOKS_DARK = '書店・深色：換回書店，「免費加入」回到藍 300（咖啡的規則沒有影響書店）';

const brandExercise = designExercise({
  id: 'dsy04-x-brand', title: '會員卡片：咖啡的淺色與深色',
  statement: '「加入島嶼會員」卡片是潮汐的共用元件，書店與咖啡都在用。卡片裡的「會員限定」標籤與「會員權益說明」連結直接讀語意 token `--color-action`，「免費加入」按鈕讀元件 token `--button-bg`，它在 `:root` 指向 `--color-action`。書店的淺色與深色已經完成；咖啡的兩條規則由一位同事起了頭：`[data-brand="coffee"]` 與 `[data-brand="coffee"][data-theme="dark"]` 的主要動作色都還抄著書店的值，他只在品牌規則裡把按鈕底色另外改成青綠 700。這一題是中階模式：先讀右邊產生的 CSS，找出每條規則現在覆寫了什麼，再用三個 token 選單修好咖啡的規則。示範工具的「切換品牌」切換書店與咖啡，頁面自己的「深色模式」切換主題；檢查依序走過書店淺色、咖啡淺色、咖啡深色、書店深色，每一種組合都量一次。只要操作控制項，不需要寫 CSS。',
  hints: [
    '先在預覽裡按「切換品牌」，再按「深色模式」，四種組合都看一遍：哪一個組合、哪一個元件不對？切換的效果會留在預覽裡；「重設」會讓控制項和頁面都回到一開始。',
    '讀產生的 CSS：同事在 [data-brand="coffee"] 裡覆寫的是 --button-bg，那是元件 token，所以只有按鈕變成青綠，標籤和連結還是書店的藍。品牌要換的是語意 token。',
    '品牌規則不分主題：在它裡面寫死的值，深色時也照用。咖啡深色要的值，寫在同時對上兩個屬性的那條規則裡。',
    '青綠 700 在白色上 5.47:1，在灰 900 上只有 2.70:1；青綠 300 正好相反。',
  ],
  explanation: '參考解答：`[data-brand="coffee"]` 的主要動作色指向青綠 700，按鈕底色指向語意 token 主要動作色（`--button-bg: var(--color-action)`，和 `:root` 的寫法相同，等於不另外覆寫）；`[data-brand="coffee"][data-theme="dark"]` 的主要動作色指向青綠 300。這樣兩條咖啡規則都只覆寫語意 token：按鈕、標籤、連結讀同一個 `--color-action`，在每一種組合裡一起換。同事的寫法錯在層級：在品牌規則裡覆寫元件 token，只有按鈕跟上，標籤與連結還是書店的藍；即使把主要動作色也改對，品牌規則裡的 `--button-bg: var(--teal-700)` 不分主題，咖啡深色的按鈕會停在青綠 700，灰 900 的字在上面只有 2.70:1。咖啡深色需要自己的規則，因為深色規則與品牌規則的特異度相同，兩條都覆寫 `--color-action` 時由後寫的品牌規則勝出，給出在深色上不合格的青綠 700。對比是標準（A，WCAG 1.4.3 AA）：白字在青綠 700 上 5.47:1，灰 900 的字在青綠 300 上 8.36:1，青綠 300 的連結在灰 900 上也是 8.36:1。按鈕與標籤底色相同是本課規範（B）。書店的兩個檢查一定通過，它們在那裡，是因為改了咖啡的規則之後，書店也要再看一次。',
  fixed: { html: MEMBER_PAGE, js: `${THEME_JS}\n${BRAND_JS}` },
  design: {
    mode: 'intermediate',
    controls: [
      { id: 'coffee-action', label: '咖啡：主要動作色（--color-action）', target: { selector: '[data-brand="coffee"]', property: '--color-action' }, input: 'token',
        values: ['--blue-700', '--teal-300', '--teal-700'], names: ['基礎：藍 700（和書店相同）', '基礎：青綠 300', '基礎：青綠 700'] },
      { id: 'coffee-button', label: '咖啡：按鈕底色（--button-bg）', target: { selector: '[data-brand="coffee"]', property: '--button-bg' }, input: 'token',
        values: ['--color-action', '--teal-700'], names: ['語意：主要動作色（和 :root 相同）', '基礎：青綠 700'] },
      { id: 'coffee-dark-action', label: '咖啡深色：主要動作色（--color-action）', target: { selector: '[data-brand="coffee"][data-theme="dark"]', property: '--color-action' }, input: 'token',
        values: ['--blue-300', '--teal-300', '--teal-700'], names: ['基礎：藍 300（和書店深色相同）', '基礎：青綠 300', '基礎：青綠 700'] },
    ],
    initial: { 'coffee-action': '--blue-700', 'coffee-button': '--teal-700', 'coffee-dark-action': '--blue-300' },
  },
  solution: { 'coffee-action': '--teal-700', 'coffee-button': '--color-action', 'coffee-dark-action': '--teal-300' },
  steps: [
    { check: 'style', selector: '.member .join', property: 'background-color', value: BLUE_700, label: BOOKS_LIGHT },
    BRAND,
    { check: 'style', selector: '.member .join', property: 'background-color', value: TEAL_700, label: COFFEE_BUTTON },
    { check: 'same', category: 'B', selector: SAME_PARTS, properties: ['background-color'], label: COFFEE_SAME },
    { check: 'contrast', category: 'A', selector: MEMBER_TEXT, every: true, label: COFFEE_AA },
    THEME,
    { check: 'style', selector: '.member .join', property: 'background-color', value: TEAL_300, label: COFFEE_DARK_BUTTON },
    { check: 'same', category: 'B', selector: SAME_PARTS, properties: ['background-color'], label: COFFEE_DARK_SAME },
    { check: 'contrast', category: 'A', selector: MEMBER_TEXT, every: true, label: COFFEE_DARK_AA },
    BRAND,
    { check: 'style', selector: '.member .join', property: 'background-color', value: BLUE_300, label: BOOKS_DARK },
  ],
  mistakes: [
    { state: { 'coffee-dark-action': '--teal-300' }, fails: COFFEE_SAME,
      why: '只補了咖啡深色，品牌規則照同事的寫法：主要動作色還是書店的藍 700，按鈕底色另外寫死青綠 700。咖啡淺色的按鈕看起來對了，「會員限定」標籤和連結卻還是藍色；切到深色，按鈕也停在青綠 700。在品牌規則裡覆寫元件 token，只有一個元件跟上，而且不分主題。' },
    { state: { 'coffee-action': '--teal-700', 'coffee-dark-action': '--teal-300' }, fails: COFFEE_DARK_SAME,
      why: '主要動作色兩條都改對了，品牌規則裡的 --button-bg: var(--teal-700) 卻留著。咖啡淺色完全正確；切到深色，標籤換成青綠 300，按鈕卻停在青綠 700，灰 900 的字在上面只有 2.70:1。品牌規則不分主題，寫死在裡面的值會蓋過每一個主題。' },
    { state: { 'coffee-button': '--color-action', 'coffee-dark-action': '--teal-300' }, fails: COFFEE_BUTTON,
      why: '按鈕改回跟著語意 token，卻忘了在品牌規則裡覆寫 --color-action：咖啡淺色整張卡片還是書店的藍 700。深色反而是對的，因為咖啡深色有自己的規則。忘了品牌覆寫，咖啡就只是換了名字的書店。' },
    { state: { 'coffee-action': '--teal-700', 'coffee-button': '--color-action' }, fails: COFFEE_DARK_BUTTON,
      why: '咖啡淺色修好了，咖啡深色的規則卻還抄著書店深色的藍 300。對比沒有問題，品牌卻錯了：深色的咖啡用的是書店的藍。兩個屬性都對上的規則，要寫的是這個組合自己的值。' },
    { state: { 'coffee-action': '--teal-700', 'coffee-button': '--color-action', 'coffee-dark-action': '--teal-700' }, fails: COFFEE_DARK_AA,
      why: '以為品牌色就是青綠 700，兩個主題都用它：在灰 900 上只有 2.70:1，連結讀不清楚，按鈕上的深色字也一樣。品牌在每個主題都要有一格合格的顏色，深色用青綠 300。' },
  ],
});

// ---- case analysis ---------------------------------------------------------------------------------------------------
const tokens: CaseScenario = {
  id: 'dsy04-tokens', title: '潮汐的十三個 token：誰隨主題、誰隨品牌',
  description: '潮汐替主題與品牌訂了範圍。主題（淺色、深色）只換顏色：表面、文字、外框、主要動作、焦點外框與錯誤色。品牌（書店、咖啡）換主要動作色、焦點外框色、標題字體與按鈕圓角。色票本身、間距尺度與元件 token，由所有主題與品牌共用。下面十三個 token 來自潮汐的 token 檔，名稱與值都是示意的。',
  cards: [
    { id: 'c-surface', text: '`--color-surface: var(--gray-0)`：頁面與卡片的表面。' },
    { id: 'c-text', text: '`--color-text: var(--gray-900)`：內文與標題的文字色。' },
    { id: 'c-border', text: '`--color-border: var(--gray-300)`：卡片的外框與分隔線。' },
    { id: 'c-danger', text: '`--color-danger: var(--red-700)`：錯誤訊息的顏色；書店與咖啡的錯誤都用同一種紅。' },
    { id: 'c-action', text: '`--color-action: var(--blue-700)`：主要動作，按鈕的底色與連結的文字。' },
    { id: 'c-focus', text: '`--color-focus: var(--blue-500)`：鍵盤焦點外框的顏色，配合品牌色。' },
    { id: 'c-font', text: '`--font-heading: var(--font-serif)`：標題的字體；書店用襯線字，咖啡用圓體。' },
    { id: 'c-radius', text: '`--radius-control: var(--radius-1)`：按鈕與輸入框的圓角；咖啡的按鈕是膠囊形。' },
    { id: 'c-blue', text: '`--blue-700: #1e5bb8`：品牌藍色階的一格。' },
    { id: 'c-teal', text: '`--teal-300: #7fd1c7`：青綠色階的一格，只有咖啡的深色主題用到它。' },
    { id: 'c-space', text: '`--space-4: 16px`：間距尺度的一格。' },
    { id: 'c-button', text: '`--button-bg: var(--color-action)`：按鈕的底色（元件 token）。' },
    { id: 'c-card', text: '`--card-padding: var(--space-4)`：卡片的內距（元件 token）。' },
  ],
};
const VARY_ANSWER: Record<string, string> = {
  'c-surface': 'theme', 'c-text': 'theme', 'c-border': 'theme', 'c-danger': 'theme',
  'c-font': 'brand', 'c-radius': 'brand',
  'c-action': 'both', 'c-focus': 'both',
  'c-blue': 'shared', 'c-teal': 'shared', 'c-space': 'shared', 'c-button': 'shared', 'c-card': 'shared',
};

/** The contrast of each base token as text on the backgrounds the four combinations use (WCAG 2.x, rounded down). */
const RATIO_HEAD = ['基礎 token', '色碼', '在灰 0 上', '在灰 900 上', '在藍 300 上', '在青綠 300 上', '在藍 700 上', '在青綠 700 上'];
const RATIOS: string[][] = [
  ['--gray-0', GRAY_0, '1.00', '14.83', '1.88', '1.77', '6.47', '5.47'],
  ['--gray-100', GRAY_100, '1.13', '13.08', '1.66', '1.56', '5.71', '4.82'],
  ['--gray-300', GRAY_300, '1.43', '10.35', '1.31', '1.23', '4.52', '3.82'],
  ['--gray-700', GRAY_700, '9.86', '1.50', '5.23', '5.56', '1.52', '1.80'],
  ['--gray-900', GRAY_900, '14.83', '1.00', '7.87', '8.36', '2.29', '2.70'],
  ['--blue-300', BLUE_300, '1.88', '7.87', '1.00', '1.06', '3.43', '2.90'],
  ['--blue-700', BLUE_700, '6.47', '2.29', '3.43', '3.65', '1.00', '1.18'],
  ['--teal-300', TEAL_300, '1.77', '8.36', '1.06', '1.00', '3.65', '3.08'],
  ['--teal-700', TEAL_700, '5.47', '2.70', '2.90', '3.08', '1.18', '1.00'],
];
const overrides: CaseScenario = {
  id: 'dsy04-overrides', title: '四種組合要哪些覆寫',
  description: '潮汐的 `:root` 是書店的淺色主題：表面灰 0、文字灰 900、外框灰 300、主要動作藍 700、主要動作上的文字灰 0，按鈕的元件 token `--button-bg` 指向 `--color-action`。另外三種組合各有一條覆寫規則：書店深色是 `[data-theme="dark"]`，咖啡淺色是 `[data-brand="coffee"]`，咖啡深色是 `[data-brand="coffee"][data-theme="dark"]`；一條規則沒寫到的 token，沿用比它弱的規則或 `:root`。連結直接用主要動作色當文字色，所以主要動作色要在表面上讀得清楚，按鈕上的字要在主要動作色上讀得清楚。下表是每一格色票當文字、放在各種底色上的對比（WCAG 2.x，一般文字 AA 需要 4.5:1，無條件捨去到小數兩位）。',
  tables: [{ id: 'dsy04-ratios', title: '潮汐色票的文字對比', head: RATIO_HEAD, rows: RATIOS, numeric: RATIO_HEAD.slice(2), colors: ['色碼'] }],
};

const ROWS = [
  { id: 'surface', label: '--color-surface（表面）' },
  { id: 'text', label: '--color-text（文字）' },
  { id: 'border', label: '--color-border（外框）' },
  { id: 'action', label: '--color-action（主要動作）' },
  { id: 'action-text', label: '--color-action-text（主要動作上的文字）' },
  { id: 'button-bg', label: '--button-bg（元件 token：按鈕底色）' },
  { id: 'blue-700', label: '--blue-700（基礎 token：藍 700）' },
];
const COLORS = ['surface', 'text', 'border', 'action', 'action-text'];
const VALUES = ['gray-0', 'gray-100', 'gray-300', 'gray-700', 'gray-900', 'blue-300', 'blue-700', 'teal-300', 'teal-700'];
/** The base tokens that reach AA (4.5:1) as text on gray 900, on white, and on blue 300 (from the table). */
const ON_DARK = ['gray-0', 'gray-100', 'gray-300', 'blue-300', 'teal-300'];
const ON_LIGHT = ['gray-700', 'gray-900', 'blue-700', 'teal-700'];
const ON_BLUE_300 = ['gray-700', 'gray-900'];
const OVERRIDES: Record<string, string> = {
  'surface|dark': 'gray-900', 'text|dark': 'gray-100', 'border|dark': 'gray-700', 'action|dark': 'blue-300', 'action-text|dark': 'gray-900',
  'action|coffee': 'teal-700',
  'action|coffee-dark': 'teal-300',
};
const without = (answer: Record<string, string>, ...keys: string[]) => Object.fromEntries(Object.entries(answer).filter(([k]) => !keys.includes(k)));

// ---- the lesson ------------------------------------------------------------------------------------------------------
export const DSY04: LessonContent = {
  lessonId: 'DSY04',
  motivation: '島嶼書店要加上深色模式，島嶼咖啡也開始用同一套潮汐的元件。如果每個元件各寫一組深色的顏色、一組咖啡的顏色，兩個主題乘上兩個品牌，每個元件就有四份樣式要維護，再加一個品牌又多兩份，漏掉一份，某個組合裡的按鈕就變成錯的顏色，或白字落在淺色的底上。潮汐的做法是讓元件只讀語意 token，主題與品牌各是一條範圍規則，只覆寫語意 token：元件不必知道現在是哪個主題、哪個品牌。這一課用設計控制面板寫出深色主題與咖啡品牌的 token 覆寫，按下頁面自己的模式切換與品牌切換，再檢查每一種組合的對比是否合格。',
  sections: [
    {
      id: 'dsy04-s-theme', title: '主題：換的是語意 token 的指向',
      blocks: [
        { type: 'p', text: 'DSY03 把潮汐的 token 分成三層：基礎 token 是色票，語意 token 說用途並指向色票的一格，元件 token 是一個元件自己的旋鈕，指向語意 token。這一課要讓同一套元件在更多情況下都正確：島嶼書店加上深色主題，島嶼咖啡也開始用潮汐。兩件事的做法相同：元件的規則一行都不改，只在一條範圍規則裡覆寫語意 token，讓它們改指向色票的另一格。' },
        { type: 'p', text: 'UI13 已經談過深色主題本身的判準：表面不用純黑、品牌色在深色上要變淺，以及怎麼跟著作業系統的偏好並記住使用者的選擇。這一課不重談，只談設計系統怎麼把它組織起來。UI13 的頁面用兩組色票（`--light-*` 與 `--dark-*`）；潮汐只有一份色票，深色主題是語意 token 換一組指向。' },
        { type: 'table', head: ['語意 token', '淺色（:root）', '深色（[data-theme="dark"]）'], rows: [
          ['`--color-surface` 表面', '`var(--gray-0)` #ffffff', '`var(--gray-900)` #23282f'],
          ['`--color-text` 文字', '`var(--gray-900)` #23282f', '`var(--gray-100)` #eef1f4'],
          ['`--color-border` 外框', '`var(--gray-300)` #d4d8dd', '`var(--gray-700)` #3a4452'],
          ['`--color-action` 主要動作', '`var(--blue-700)` #1e5bb8', '`var(--blue-300)` #9dbff0'],
          ['`--color-action-text` 主要動作上的文字', '`var(--gray-0)` #ffffff', '`var(--gray-900)` #23282f'],
        ] },
        { type: 'p', text: '模式切換靠 `<html>` 上的一個屬性。頁面自己的「深色模式」按鈕把 `data-theme` 從 `light` 改成 `dark`，`[data-theme="dark"]` 這條規則就對上了 `<html>`，裡面的語意 token 蓋過 `:root` 的值：兩個選擇器的特異度相同，寫在後面的規則勝出。元件 token 也宣告在 `:root`，它在 `<html>` 上算值時讀到的已經是深色的語意 token，所以按鈕跟著變。' },
        { type: 'example', id: 'dsy04-switch' },
        { type: 'p', text: '範例裡 `.card`、`.buy`、`.more` 的規則只寫 `var(--color-surface)`、`var(--button-bg)`、`var(--color-action)`：它們不知道現在是哪個主題。深色主題的全部內容，就是 `[data-theme="dark"]` 裡的五個語意 token。之後要加第三個主題，例如高對比主題，也是再加一條規則，元件仍然不用改。' },
        { type: 'callout', tone: 'note', title: '為什麼用按鈕切換', text: '真實的產品通常先跟著作業系統的偏好（`prefers-color-scheme`），再讓使用者自己選，UI13 談過這套做法。這座島的檢查框架固定在淺色，不能模擬作業系統的偏好，所以頁面用自己的按鈕改 `data-theme`，檢查也先按這個按鈕再量。不論由誰觸發，最後都是 `<html>` 上的同一個屬性，覆寫的規則也是同一條。' },
      ],
    },
    {
      id: 'dsy04-s-dark', title: '深色主題的每一格，都要重新量對比',
      blocks: [
        { type: 'p', text: '換指向不是把顏色反過來就好。同一個語意 token，要在每個主題裡和它搭配的 token 一起量：文字和表面、連結和表面（連結的文字就是主要動作色）、按鈕上的字和主要動作色。下表是潮汐兩個主題的三對值。' },
        { type: 'table', head: ['要量的一對', '淺色', '深色'], rows: [
          ['文字／表面', '灰 900 在灰 0 上，14.83:1', '灰 100 在灰 900 上，13.08:1'],
          ['連結（主要動作色）／表面', '藍 700 在灰 0 上，6.47:1', '藍 300 在灰 900 上，7.87:1'],
          ['按鈕上的字／主要動作色', '灰 0 在藍 700 上，6.47:1', '灰 900 在藍 300 上，7.87:1'],
        ] },
        { type: 'p', text: '藍 700 在白色上 6.47:1，在灰 900 上只剩 2.29:1：在淺色主題合格的一格，換了表面就不合格。主要動作色改指向藍 300 之後，原本的白字在它上面只有 1.88:1，所以 `--color-action-text` 也要改指向深色。語意 token 成對設計，覆寫時也成對覆寫；漏掉其中一個，畫面上就出現讀不清楚的字。' },
        { type: 'callout', tone: 'warning', title: '別讓元件知道主題', text: '深色時按鈕讀不清楚，最快的修法看起來是在主題規則裡改按鈕：`[data-theme="dark"] .buy { color: #23282f; }`。這樣按鈕好了，用同一個主要動作色的標籤、徽章、連結還是錯的，而且每加一個元件、每加一個主題，就多一條要記得的規則。問題出在哪個語意 token，就覆寫那個語意 token。' },
        { type: 'p', text: '設計練習的第一題是書籍頁的深色主題。`[data-theme="dark"]` 這條規則已經在面板裡，四個語意 token 卻都還指向淺色主題的那一格，所以按下「深色模式」什麼都沒變。用四個 token 選單替深色主題挑值；檢查先量淺色，再按頁面的「深色模式」，量表面、文字、連結與按鈕。' },
      ],
    },
    {
      id: 'dsy04-s-brand', title: '多品牌：品牌規則只覆寫隨品牌變的 token',
      blocks: [
        { type: 'p', text: '島嶼咖啡和島嶼書店用同一套潮汐：同樣的按鈕、卡片與表單。多品牌的做法和主題一樣，是一條範圍規則：`<html>` 上的 `data-brand` 說現在是哪個品牌，`[data-brand="coffee"]` 只覆寫咖啡和書店不同的語意 token。潮汐的色票同時放著兩個品牌的色階（書店的藍、咖啡的青綠），品牌規則決定語意 token 指向哪一個色階；色票本身不分品牌。' },
        { type: 'p', text: '潮汐先替品牌之間的差異訂了範圍：品牌只換主要動作色、焦點外框色、標題字體與按鈕圓角；表面、文字、外框與錯誤色由主題決定，間距與元件 token 所有產品共用。範圍越小，每加一個品牌要設計、要檢查的就越少，各產品看起來也越像同一個集團的。' },
        { type: 'example', id: 'dsy04-brand' },
        { type: 'p', text: '在範例裡按示範工具的「切換品牌」，`<html>` 的 `data-brand` 變成 `coffee`：品牌規則只覆寫了 `--color-action`，按鈕與連結一起換成青綠 700。真實的產品不會讓使用者切換品牌：島嶼咖啡的網站直接把 `data-brand="coffee"` 寫在 `<html>` 上；示範工具只是讓同一頁兩個品牌輪流看。把品牌規則改指向青綠 300 試試：白字在它上面只有 1.77:1。' },
        { type: 'callout', tone: 'warning', title: '不要在品牌規則裡覆寫元件 token', text: '`[data-brand="coffee"] { --button-bg: var(--teal-700); }` 會讓咖啡的按鈕變青綠，看起來完成了。但標籤、連結這些直接讀 `--color-action` 的元件還是書店的藍；而且品牌規則不分主題，這個值在深色時照用，深色的按鈕就停在青綠 700。品牌要換的是語意 token，元件 token 繼續指向語意 token。' },
      ],
    },
    {
      id: 'dsy04-s-matrix', title: '主題 × 品牌：四種組合，一條規則補一格',
      blocks: [
        { type: 'p', text: '兩個主題乘上兩個品牌是四種組合。`:root` 給書店淺色，`[data-theme="dark"]` 給書店深色，`[data-brand="coffee"]` 給咖啡淺色。咖啡深色同時對上主題與品牌兩條規則，兩條都覆寫 `--color-action`，特異度一樣（都是一個屬性選擇器），由寫在後面的勝出。品牌規則寫在後面，咖啡深色就拿到青綠 700，在灰 900 上只有 2.70:1；換個順序，又會拿到書店的藍 300。兩種結果都不對。' },
        { type: 'p', text: '解法是再寫一條同時對上兩個屬性的規則：`[data-brand="coffee"][data-theme="dark"] { --color-action: var(--teal-300); }`。兩個屬性選擇器的特異度比一個高，不論寫在哪裡都勝出。它只覆寫前兩條規則給不出正確值的 token：咖啡深色的表面、文字、外框與按鈕上的字，深色規則都已經給了，不必再抄一份。' },
        { type: 'example', id: 'dsy04-matrix' },
        { type: 'p', text: '這一頁是潮汐的主題預覽：四個區塊各自帶著 `data-brand` 與 `data-theme`，四種組合並排。屬性選擇器不在乎屬性在哪個元素上：放在 `<html>` 就是整頁，放在一個區塊就只影響那個區塊。檢查一次量四個區塊的每一段文字，這正是設計系統該做的事：每多一個主題或品牌，就把每一種組合都量一次。' },
        { type: 'callout', tone: 'note', title: '元件 token 在哪裡算值', text: '預覽頁的元件直接讀語意 token，因為主題屬性放在區塊上。宣告在 `:root` 的元件 token（`--button-bg: var(--color-action)`）在 `<html>` 上就算好了值，子元素繼承的是算好的顏色，區塊裡改 `--color-action` 傳不到它。潮汐因此把 `data-theme` 與 `data-brand` 放在 `<html>`；真的要在一個區塊裡換主題時，元件 token 也要在那個範圍再宣告一次。' },
        { type: 'p', text: '設計練習的第二題是中階模式：會員卡片的兩條咖啡規則。一位同事已經寫好骨架，主要動作色都抄著書店的值，只在品牌規則裡把按鈕底色另外改成青綠。讀產生的 CSS，修好三個 token；檢查依序走過書店淺色、咖啡淺色、咖啡深色、書店深色，每一種組合都量對比，也比較按鈕和標籤是否一起換。' },
      ],
    },
    {
      id: 'dsy04-s-which', title: '哪些 token 該變，哪些不該變',
      blocks: [
        { type: 'p', text: '主題與品牌的規則越小越好。判斷一個 token 要不要放進覆寫的規則，依三層來想：' },
        { type: 'list', ordered: true, items: [
          '基礎 token 不覆寫：`--blue-700` 永遠是同一個藍。深色主題要淺一點的藍，是語意 token 改指向 `--blue-300`，不是把 `--blue-700` 的值改掉；否則色階的名字就不再可信，用到 `--blue-700` 的插畫與圖表也會一起變。',
          '語意 token 是切換點：一個用途在每個主題、每個品牌可以有不同的值，所以 token 覆寫寫在這一層。',
          '元件 token 不覆寫：它指向語意 token，自然跟著主題與品牌變。在主題或品牌的規則裡改它，等於讓元件知道現在是哪個主題。',
          '只覆寫真的不同的：咖啡深色的規則只寫 `--color-action`，其他值從深色規則來。複製一整組值，下次調整深色主題時就得改兩個地方。',
        ] },
        { type: 'p', text: '個案分析的第一題，把潮汐的十三個 token 依它們隨什麼改變分類：只隨主題、只隨品牌、兩者都隨，或所有組合共用。題目先給了潮汐訂的範圍，分類時同時看名字在哪一層、值指向什麼。' },
        { type: 'example', id: 'dsy04-tokens' },
        { type: 'p', text: '第二題把四種組合畫成矩陣：三條覆寫規則各是一欄，每一列是一個 token，格子填它在那條規則裡指向哪一格色票，留白表示不覆寫。對比表列出每一格色票放在各種底色上的比值，挑值時要用它確認對比。' },
        { type: 'example', id: 'dsy04-overrides' },
      ],
    },
    {
      id: 'dsy04-s-limits', title: '檢查能確認的事',
      blocks: [
        { type: 'p', text: '這一課的頁面檢查確認幾件確定的事：按下頁面自己的主題切換與示範工具的品牌切換之後，元件畫出來的顏色跟著覆寫改變；檢查列出的每一段文字，在每一個走過的組合裡達到 WCAG 1.4.3 的 AA 對比；讀同一個語意 token 的按鈕與標籤，底色一致。' },
        { type: 'p', text: '它們不證明的事也要說清楚。對比只是無障礙的一部分：檢查只量了列出的文字，只在題目走過的組合與時刻量一次；焦點外框與元件邊框的對比（1.4.11）、只靠顏色傳達的資訊、放大與作業系統的高對比設定，都要另外檢查，自動檢查全部通過也不代表頁面符合 WCAG 的全部要求。真實的設計系統會替每一種主題與品牌的組合產生一份對比報表，在每次改 token 時重跑；組合一多，三個品牌、三個主題就是九種，這種報表比一頁一頁人工看可靠。' },
      ],
    },
  ],
  examples: [],
  exercises: [],
  quiz: [
    {
      id: 'dsy04-q1', prompt: '潮汐要加上深色主題。`[data-theme="dark"]` 這條規則裡應該覆寫哪一層的 token？',
      options: [
        '基礎 token：把 `--blue-700` 的值改成比較淺的藍',
        '語意 token：讓 `--color-surface`、`--color-action` 等改指向色票的另一格',
        '元件 token：替每個元件各寫一組深色的值，例如 `--button-bg`、`--tag-bg`、`--card-bg`',
        '不覆寫 token：在每條元件規則旁邊各加一個 `[data-theme="dark"]` 的版本',
      ],
      answer: 1,
      explanation: '語意 token 是切換點：深色主題讓它們改指向色票的另一格，元件讀的名字不變，所以一行都不用改。改基礎 token 的值會讓色階的名字不再可信；覆寫元件 token 或替每個元件寫深色版本，等於讓元件知道主題，每加一個元件就多一份要維護的樣式。',
    },
    {
      id: 'dsy04-q2', prompt: '島嶼咖啡的主要動作要用青綠色。下面哪一種寫法最符合潮汐的規則？',
      options: [
        '`[data-brand="coffee"] { --button-bg: var(--teal-700); }`',
        '`[data-brand="coffee"] .buy { background-color: #0f766e; }`',
        '`[data-brand="coffee"] { --color-action: var(--teal-700); }`',
        '`[data-brand="coffee"] { --blue-700: #0f766e; }`',
      ],
      answer: 2,
      explanation: '品牌規則覆寫語意 token `--color-action`，讀它的按鈕、標籤與連結一起換，元件 token 也沿著別名跟上。只覆寫 `--button-bg` 或直接改 `.buy`，其他元件還是藍色；把 `--blue-700` 改成青綠，色階的名字就和它的值對不上了。',
    },
    {
      id: 'dsy04-q3', prompt: '同一份樣式表裡，`[data-theme="dark"] { --color-action: var(--blue-300); }` 寫在前面，`[data-brand="coffee"] { --color-action: var(--teal-700); }` 寫在後面，沒有其他規則覆寫 `--color-action`。`<html data-theme="dark" data-brand="coffee">` 的主要動作色是什麼？',
      options: [
        '青綠 700：兩條規則的特異度相同，寫在後面的勝出',
        '藍 300：主題的規則永遠比品牌的規則優先，不論它寫在樣式表的哪裡',
        '兩條規則互相衝突，`--color-action` 變成無效，按鈕的底色變成透明',
        '瀏覽器把兩個值混合成一個介於藍與青綠之間的顏色',
      ],
      answer: 0,
      explanation: '兩條規則都是一個屬性選擇器，特異度相同，由後寫的品牌規則勝出，結果是青綠 700：它在灰 900 上只有 2.70:1。CSS 不會依「主題」或「品牌」的意思排優先，也不會混色或讓值失效；要給咖啡深色正確的值，就再寫一條同時對上兩個屬性的規則，它的特異度較高。',
    },
    {
      id: 'dsy04-q4', prompt: '一位同事在 `[data-brand="coffee"]` 裡寫了 `--button-bg: var(--teal-700);`，咖啡淺色的按鈕看起來正確。這樣寫會出什麼問題？',
      options: [
        '沒有問題：按鈕是唯一需要品牌色的元件',
        '瀏覽器不允許在屬性選擇器的規則裡設定自訂屬性',
        '按鈕上的文字色會自動變成青綠色',
        '直接讀 `--color-action` 的標籤、連結還是書店的藍；深色時按鈕也停在青綠 700',
      ],
      answer: 3,
      explanation: '元件 token 只管一個元件，讀語意 token 的其他元件不會跟著換。品牌規則又不分主題，這個值在深色時照用，按鈕停在青綠 700，深色字在上面只有 2.70:1。瀏覽器允許在任何規則裡設定自訂屬性，文字色也不會自己改變；品牌該覆寫的是 `--color-action`。',
    },
    {
      id: 'dsy04-q5', prompt: '書店的深色主題，表面是灰 900（#23282f）。藍 700 在灰 900 上 2.29:1，藍 300 在灰 900 上 7.87:1，白字在藍 300 上 1.88:1，灰 900 的字在藍 300 上 7.87:1。主要動作色與它上面的文字色該怎麼覆寫？',
      options: [
        '主要動作色留在藍 700：品牌色在每個主題都要一模一樣，使用者才認得出來',
        '主要動作色指向藍 300，按鈕上的字維持白色',
        '主要動作色指向藍 300，主要動作上的文字色指向灰 900',
        '主要動作色指向灰 100：深色主題不需要品牌色',
      ],
      answer: 2,
      explanation: '連結用主要動作色當文字色，在灰 900 上要達到 4.5:1，藍 700 只有 2.29:1，藍 300 有 7.87:1。主要動作色變淺之後，白字在上面只剩 1.88:1，所以主要動作上的文字色也要改指向灰 900（7.87:1）。品牌在深色裡仍是藍色階，只是換成淺一點的一格。',
    },
    {
      id: 'dsy04-q6', prompt: '一個頁面把 `data-theme="dark"` 放在一個 `<section>` 上，不是 `<html>` 上。按鈕寫 `background-color: var(--button-bg)`，而 `--button-bg: var(--color-action)` 宣告在 `:root`。`[data-theme="dark"]` 把 `--color-action` 指向藍 300。這個區塊裡的按鈕是什麼顏色？',
      options: [
        '藍 300：區塊裡的 `--color-action` 已經被覆寫了',
        '藍 700：`--button-bg` 在 `<html>` 上就算好了值，區塊裡的覆寫傳不到它',
        '透明：兩個 token 形成循環',
        '看使用者的作業系統設定而定',
      ],
      answer: 1,
      explanation: '自訂屬性在宣告它的元素上就把 `var()` 換成當時的值，子元素繼承的是算好的結果。`--button-bg` 在 `<html>` 上讀到的是淺色的藍 700，區塊裡再改 `--color-action` 也傳不到它。所以主題屬性放在 `<html>`，或在區塊的範圍裡把元件 token 再宣告一次。這裡沒有循環，也和作業系統設定無關。',
    },
    {
      id: 'dsy04-q7', prompt: '潮汐有淺色與深色兩個主題，書店與咖啡兩個品牌。要確認主題與品牌的覆寫都正確，至少要檢查哪些組合？',
      options: [
        '只要檢查預設的書店淺色：其他組合只是換幾個值',
        '書店的淺色與深色各一次就夠：咖啡用的是同一套元件，只是換了主要動作色',
        '只要檢查兩個深色組合：淺色是預設，不會出錯',
        '四種都要：書店淺色、書店深色、咖啡淺色、咖啡深色',
      ],
      answer: 3,
      explanation: '每一種組合的語意 token 值都可能不同，而咖啡深色同時對上兩條規則，最容易出錯：少了它自己的規則，就會拿到不合格的青綠 700 或書店的藍。只檢查其中幾種，錯誤會留在沒看的組合裡；組合越多，越需要每次改 token 都自動跑一遍。',
    },
    {
      id: 'dsy04-q8', prompt: '會員卡片的練習全部通過了：四種組合裡，按鈕與標籤一起換色，列出的文字都達到 AA。下面哪一個說法最恰當？',
      options: [
        '檢查只確認走過的組合裡，列出的文字在那一刻達到 AA；其他要求另外查',
        '這張卡片已經符合 WCAG 的全部要求，可以在頁尾標示通過無障礙檢測',
        '以後再加任何品牌，都不必再檢查對比',
        '焦點外框與元件邊框的對比也一起確認過了',
      ],
      answer: 0,
      explanation: '頁面檢查只量了列出的文字，在題目走過的組合與時刻量一次。它不涵蓋焦點外框與邊框的對比（1.4.11）、只靠顏色傳達的資訊等要求，也不代表頁面符合 WCAG 的全部要求；加了新的品牌，就多了新的組合要量。',
    },
  ],
  webCode: {
    modes: ['beginner', 'intermediate'],
    examples: [oneSwitch, brand, matrix],
    exercises: [darkExercise, brandExercise],
  },
  cases: {
    scenarios: [tokens, overrides],
    exercises: [
      {
        id: 'dsy04-x-vary', kind: 'classify', scenario: 'dsy04-tokens', title: '誰隨主題變，誰隨品牌變',
        statement: '依潮汐訂的範圍，把十三個 token 分成四類：只隨主題變（淺色與深色不同）、只隨品牌變（書店與咖啡不同）、隨主題也隨品牌變，或不覆寫、所有主題與品牌共用。分類時同時看兩件事：這個 token 在哪一層（名字與值），以及題目說主題與品牌各換什麼。',
        items: Object.keys(VARY_ANSWER),
        categories: [
          { id: 'theme', label: '只隨主題變' },
          { id: 'brand', label: '只隨品牌變' },
          { id: 'both', label: '隨主題也隨品牌變' },
          { id: 'shared', label: '不覆寫：所有主題與品牌共用' },
        ],
        answer: VARY_ANSWER,
        hints: [
          '先看名字在哪一層：基礎 token 是色名加深淺或尺度的格數，元件 token 以元件的名稱開頭。這兩層都不放進主題或品牌的規則。',
          '剩下的語意 token，對照題目給的範圍：主題只換顏色，品牌換主要動作色、焦點外框色、標題字體與按鈕圓角。',
          '一格色票「只有深色主題用到」，它的值會因此改變嗎？改變的是誰？',
        ],
        explanation: '只隨主題變：表面、文字、外框與錯誤色。它們是顏色，所以深色主題要換；品牌不換它們，錯誤色在兩個產品都是同一種紅。只隨品牌變：標題字體與按鈕圓角，潮汐的主題只換顏色，所以深色主題不動它們。兩者都隨：主要動作色與焦點外框色，它們要配合品牌，在深色上也要換成讀得清楚的一格。不覆寫：`--blue-700`、`--teal-300` 是色票，值永遠不變，主題與品牌改的是指向它們的語意 token；`--space-4` 是尺度；`--button-bg`、`--card-padding` 是元件 token，它們指向語意 token 或尺度，自然跟著變，不必也不該在規則裡覆寫。',
        mistakes: [
          { answer: { ...VARY_ANSWER, 'c-button': 'both' }, rule: 'classify.category', why: '按鈕的顏色在四種組合裡都不同，就把 --button-bg 也放進主題與品牌的規則；但它指向 --color-action，已經會跟著變。元件 token 一覆寫，元件就知道現在是哪個主題了。' },
          { answer: { ...VARY_ANSWER, 'c-teal': 'theme' }, rule: 'classify.category', why: '--teal-300 只有咖啡深色用到，就以為它隨主題變；但它是色票的一格，值永遠是 #7fd1c7。隨主題與品牌變的，是指向它的語意 token。' },
          { answer: { ...VARY_ANSWER, 'c-action': 'theme' }, rule: 'classify.category', why: '只想到深色主題要換淺一點的藍，忘了咖啡的主要動作是青綠：--color-action 同時隨主題與品牌變，兩種規則都會覆寫它。' },
          { answer: { ...VARY_ANSWER, 'c-font': 'both' }, rule: 'classify.category', why: '以為深色主題什麼都換；潮汐的主題只換顏色，標題字體只隨品牌變。範圍訂得越清楚，每個主題要檢查的就越少。' },
        ],
      },
      {
        id: 'dsy04-x-overrides', kind: 'matrix', scenario: 'dsy04-overrides', title: '覆寫矩陣：三條規則 × 七個 token',
        statement: '替三條覆寫規則填出矩陣：每一格是那條規則把這個 token 指向哪一格色票，不覆寫就留白。用對比表確認你挑的值在它的底色上達到 4.5:1。檢查只看下面列出的規則：哪些 token 要覆寫、哪些不該覆寫、品牌用哪個色階，以及每一對文字與底色的對比。',
        rows: ROWS,
        columns: [
          { id: 'dark', label: '書店・深色 [data-theme="dark"]' },
          { id: 'coffee', label: '咖啡・淺色 [data-brand="coffee"]' },
          { id: 'coffee-dark', label: '咖啡・深色 [data-brand="coffee"][data-theme="dark"]' },
        ],
        values: VALUES.map(v => ({ id: v, label: `var(--${v})` })),
        rules: [
          { rule: 'count', label: '深色主題的規則覆寫每一個顏色語意 token', per: 'column', value: VALUES, lines: ['dark'], of: COLORS, min: 5 },
          { rule: 'cell', label: '深色主題的表面是灰 900（潮汐的決定）', row: 'surface', column: 'dark', value: 'gray-900', must: true },
          { rule: 'count', label: '書店・深色：文字在灰 900 的表面上達到 AA', per: 'row', value: ON_DARK, lines: ['text'], of: ['dark'], min: 1 },
          { rule: 'count', label: '兩個深色組合：主要動作色（也是連結的文字色）在灰 900 上達到 AA', per: 'row', value: ON_DARK, lines: ['action'], of: ['dark', 'coffee-dark'], min: 2 },
          { rule: 'count', label: '咖啡・淺色：主要動作色在灰 0 的表面上達到 AA', per: 'row', value: ON_LIGHT, lines: ['action'], of: ['coffee'], min: 1 },
          { rule: 'count', label: '書店・深色：按鈕上的字在藍 300 的主要動作色上達到 AA', per: 'row', value: ON_BLUE_300, lines: ['action-text'], of: ['dark'], min: 1 },
          { rule: 'count', label: '書店的深色主題，主要動作仍是品牌藍色階', per: 'row', value: ['blue-300', 'blue-700'], lines: ['action'], of: ['dark'], min: 1 },
          { rule: 'count', label: '咖啡的兩個主題，主要動作都是青綠色階', per: 'row', value: ['teal-300', 'teal-700'], lines: ['action'], of: ['coffee', 'coffee-dark'], min: 2 },
          { rule: 'count', label: '品牌的規則只覆寫隨品牌變的主要動作色', per: 'column', value: VALUES, lines: ['coffee', 'coffee-dark'], of: ['surface', 'text', 'border', 'action-text'], max: 0 },
          { rule: 'count', label: '元件 token 與基礎 token 不在主題或品牌的規則裡覆寫', per: 'row', value: VALUES, lines: ['button-bg', 'blue-700'], max: 0 },
        ],
        reference: OVERRIDES,
        hints: [
          '先填深色主題那一欄：表面是灰 900，其他四個顏色語意 token 都要找一格在它的底色上讀得清楚的值。外框不是文字，檢查不量它的對比。',
          '咖啡淺色只差主要動作色。對比表裡，青綠色階哪一格在灰 0 上達到 4.5:1？',
          '咖啡深色同時對上深色規則與品牌規則。兩條的特異度相同，後寫的品牌規則會給它青綠 700：這一格在灰 900 上合格嗎？其他 token，深色規則已經給了。',
          '按鈕底色與藍 700 那兩列，想想它們在哪一層。',
        ],
        explanation: '參考矩陣：深色規則覆寫五個顏色語意 token，表面灰 900、文字灰 100（13.08:1）、外框灰 700、主要動作藍 300（在灰 900 上 7.87:1）、主要動作上的文字灰 900（在藍 300 上 7.87:1）。咖啡淺色只覆寫主要動作色，指向青綠 700（在灰 0 上 5.47:1），按鈕上的白字沿用 `:root`，在它上面也是 5.47:1。咖啡深色只覆寫主要動作色，指向青綠 300（在灰 900 上 8.36:1）；表面、文字、外框與按鈕上的字由深色規則給，灰 900 的字在青綠 300 上 8.36:1。元件 token 與基礎 token 兩列全部留白：按鈕底色沿著別名跟上，藍 700 永遠是同一個藍。文字可以選的灰不只一格，例如灰 0 在灰 900 上也合格，選哪一格是設計決定，規則只看對比。',
        mistakes: [
          { answer: { ...OVERRIDES, 'button-bg|coffee': 'teal-700' }, rule: 'matrix.count', why: '在品牌規則裡另外把按鈕底色指向青綠 700：按鈕本來就沿著 --color-action 跟上，多覆寫一次，深色時它就停在青綠 700。元件 token 不在規則裡覆寫。' },
          { answer: without(OVERRIDES, 'action|coffee-dark'), rule: 'matrix.count', why: '以為深色規則加上品牌規則，咖啡深色就自動對了；但兩條都覆寫 --color-action，特異度相同，後寫的品牌規則勝出，給出在灰 900 上只有 2.70:1 的青綠 700。這一格要由兩個屬性都對上的規則補上。' },
          { answer: { ...OVERRIDES, 'surface|coffee-dark': 'gray-900', 'text|coffee-dark': 'gray-100', 'border|coffee-dark': 'gray-700', 'action-text|coffee-dark': 'gray-900' }, rule: 'matrix.count', why: '把深色規則的值整組抄進咖啡深色：畫面一樣，但下次調整深色主題，就得記得改兩個地方。只覆寫真的不同的那一格。' },
          { answer: { ...OVERRIDES, 'action|coffee-dark': 'teal-700' }, rule: 'matrix.count', why: '品牌色就用青綠 700，深色也一樣：它在灰 900 上只有 2.70:1，連結讀不清楚。深色主題要換成青綠 300。' },
          { answer: { ...without(OVERRIDES, 'action|dark'), 'blue-700|dark': 'blue-300' }, rule: 'matrix.count', why: '在深色規則裡把 --blue-700 改指向淺藍，想讓按鈕跟著變淺：色階的名字從此不可信，所有用到藍 700 的地方都一起變了。要改的是 --color-action 的指向。' },
        ],
      },
    ],
  },
};
