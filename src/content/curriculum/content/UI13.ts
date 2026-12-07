import type { LessonContent } from '../schema';
import { designExample, designExercise } from '@/lib/webcode/controls';
import type { WebControl, WebExample } from '@/lib/webcode/lesson';

/*
 * UI13 dark mode and theming (UI-4). An advanced lesson of the ui-design island taught with the design control panel
 * (W18) in the intermediate mode (the generated CSS names each control, and reading it is part of the task) and the
 * advanced mode (the learner may move the controls or edit the generated CSS; the controls lock after a hand edit). The
 * running example is 島嶼書店 (the frontend island's fictional bookshop): a book card, a list of new books, an add-to-cart
 * dialog. Every page writes semantic tokens (--surface-card, --text-secondary, --brand …) that point at a light palette
 * (--light-*) or a dark one (--dark-*) by <html data-theme>; a fixed button on the page switches data-theme, and the
 * checks click it before measuring the dark theme, because a check cannot switch the OS preference (WEB0 §8); the panel's
 * controls set palette values (custom properties on :root). Text contrast is a standard (A, WCAG 1.4.3 AA); lighter
 * higher surfaces, the dark brand colour's hue, saturation and lightness ranges and the same text hierarchy in both themes
 * are this lesson's rules (B); avoiding pure black and white is guidance (C, in the text only). One plain example shows a
 * three-way theme choice (system, light, dark) remembered in localStorage (W4). Pages and values are illustrative.
 */

const TOKENS = ['surface-page', 'surface-card', 'surface-dialog', 'text-primary', 'text-secondary', 'text-tertiary', 'brand', 'on-brand', 'border'] as const;
type Palette = Record<typeof TOKENS[number], string>;
const LIGHT: Palette = {
  'surface-page': '#f4f6f9', 'surface-card': '#ffffff', 'surface-dialog': '#ffffff',
  'text-primary': '#1d2b42', 'text-secondary': '#5b6472', 'text-tertiary': '#687180',
  brand: '#1e5bb8', 'on-brand': '#ffffff', border: '#d5dbe3',
};
const DARK: Palette = {
  'surface-page': '#12161c', 'surface-card': '#1c222b', 'surface-dialog': '#262e3a',
  'text-primary': '#e6eaf0', 'text-secondary': '#a7b0bd', 'text-tertiary': '#8d96a3',
  brand: '#90add5', 'on-brand': '#12161c', border: '#3a4452',
};

/**
 * A page's theme styles: both palettes on :root (without the values the panel sets: style.css writes those), then the
 * semantic tokens each theme points at its palette, chosen by <html data-theme>.
 */
function themeCss(panel: readonly string[] = []): string {
  const palette = (theme: 'light' | 'dark', values: Palette) =>
    TOKENS.filter(t => !panel.includes(`--${theme}-${t}`)).map(t => `      --${theme}-${t}: ${values[t]};`);
  const map = (theme: 'light' | 'dark', card: string, dialog: string) => [
    `    html[data-theme="${theme}"] {`,
    `      color-scheme: ${theme};`,
    ...TOKENS.map(t => `      --${t}: var(--${theme}-${t});`),
    `      --shadow-card: ${card};`,
    `      --shadow-dialog: ${dialog};`,
    '    }',
  ];
  return [
    `    /* 兩個主題的色票${panel.length ? `（${panel.join('、')} 由控制項寫在 style.css）` : ''} */`,
    '    :root {',
    ...palette('light', LIGHT),
    ...palette('dark', DARK),
    '    }',
    '    /* 語意 token：元件只用這些名字，data-theme 決定它們指向哪一組色票 */',
    ...map('light', '0 1px 3px rgba(29, 43, 66, 0.16)', '0 8px 24px rgba(29, 43, 66, 0.24)'),
    ...map('dark', '0 1px 3px rgba(0, 0, 0, 0.6)', '0 8px 24px rgba(0, 0, 0, 0.6)'),
    '    html, body { background-color: var(--surface-page); }',
    '    body { margin: 0; padding: 16px; font-family: sans-serif; color: var(--text-primary); }',
  ].join('\n');
}

const TOGGLE_CSS = '    .toggle { display: block; margin: 0 0 16px; padding: 8px 12px; border: 1px solid var(--border); border-radius: 6px; background-color: var(--surface-card); color: var(--text-primary); font: inherit; font-size: 14px; }';
const TOGGLE_SCRIPT = `  <script>
    // 主題切換：把 <html> 的 data-theme 在 light 與 dark 之間切換
    const toggle = document.getElementById('theme');
    toggle.addEventListener('click', () => {
      const dark = document.documentElement.dataset.theme !== 'dark';
      document.documentElement.dataset.theme = dark ? 'dark' : 'light';
      toggle.setAttribute('aria-pressed', String(dark));
    });
  </script>`;
const CARD_CSS = '    .card { max-width: 360px; padding: 16px; border: 1px solid var(--border); border-radius: 8px; background-color: var(--surface-card); box-shadow: var(--shadow-card); }';

/** A page of the bookshop with the theme switch: its own styles first, then style.css (the panel's CSS applies last). */
const page = (title: string, o: { panel: readonly string[]; css: string; body: string; dark?: boolean }) => `<!DOCTYPE html>
<html lang="zh-Hant" data-theme="${o.dark ? 'dark' : 'light'}">
<head>
  <title>${title}｜島嶼書店</title>
  <style>
${themeCss(o.panel)}
${TOGGLE_CSS}
${CARD_CSS}
${o.css}
  </style>
  <link rel="stylesheet" href="style.css">
</head>
<body>
  <button id="theme" class="toggle" type="button" aria-pressed="${o.dark ? 'true' : 'false'}">深色模式</button>
${o.body}
${TOGGLE_SCRIPT}
</body>
</html>`;

const BOOK = '潮間帶觀察手記';
const SWITCH = { do: 'click', selector: '#theme' } as const;
const token = (id: string, label: string, variable: `--${string}`): WebControl => ({ id, label, target: { variable }, input: 'color' });

const darkPage = token('dark-page', '深色：頁面表面（--dark-surface-page）', '--dark-surface-page');
const darkCard = token('dark-card', '深色：卡片表面（--dark-surface-card）', '--dark-surface-card');
const darkDialog = token('dark-dialog', '深色：對話框表面（--dark-surface-dialog）', '--dark-surface-dialog');
const darkPrimary = token('dark-primary', '深色：主要文字（--dark-text-primary）', '--dark-text-primary');
const darkSecondary = token('dark-secondary', '深色：次要文字（--dark-text-secondary）', '--dark-text-secondary');
const darkTertiary = token('dark-tertiary', '深色：輔助文字（--dark-text-tertiary）', '--dark-text-tertiary');
const lightSecondary = token('light-secondary', '淺色：次要文字（--light-text-secondary）', '--light-text-secondary');
const lightTertiary = token('light-tertiary', '淺色：輔助文字（--light-text-tertiary）', '--light-text-tertiary');
const darkBrand = token('dark-brand', '深色：品牌色（--dark-brand）', '--dark-brand');
const darkOnBrand = token('dark-on-brand', '深色：品牌色上的文字（--dark-on-brand）', '--dark-on-brand');
const vars = (...controls: WebControl[]) => controls.map(c => ('variable' in c.target ? c.target.variable : ''));

/** This lesson's rule for the dark theme's brand blue (B): the brand's hue, less saturated and lighter than the light theme's. */
const DARK_BRAND = { hue: [205, 225] as [number, number], saturation: [25, 55] as [number, number], lightness: [60, 80] as [number, number] };

// ---- examples -----------------------------------------------------------------------------------------------------
const tokensPage = page(BOOK, {
  panel: vars(darkCard, darkPrimary),
  css: `    .title { margin: 0 0 4px; font-size: 20px; line-height: 1.3; color: var(--text-primary); }
    .meta { margin: 0 0 8px; font-size: 14px; line-height: 1.5; color: var(--text-secondary); }
    .price { margin: 0; font-size: 18px; font-weight: 700; color: var(--text-primary); }`,
  body: `  <article class="card">
    <h2 class="title">${BOOK}</h2>
    <p class="meta">島嶼自然寫作社 著・全彩 224 頁</p>
    <p class="price">NT$ 380</p>
  </article>`,
});
const tokens = designExample({
  id: 'ui13-one-switch', title: '一個按鈕，同一組 token 換一組值',
  description: '島嶼書店的書卡只寫語意 token：表面是 `var(--surface-card)`，書名是 `var(--text-primary)`。按預覽裡的「深色模式」，`<html>` 的 `data-theme` 變成 `dark`，token 改指向深色的色票。讀右邊產生的 CSS：兩個控制項寫的是 `--dark-surface-card` 與 `--dark-text-primary`，淺色的值寫在頁面自己的樣式裡。試著把「深色：主要文字」改成淺色主題的 #1d2b42，再切到深色看看。',
  files: { html: tokensPage },
  design: { mode: 'intermediate', controls: [darkCard, darkPrimary], initial: { 'dark-card': DARK['surface-card'], 'dark-primary': DARK['text-primary'] } },
  observe: [
    { check: 'attr', selector: 'html', name: 'data-theme', value: 'light', label: '一開始是淺色主題：`<html data-theme="light">`' },
    { check: 'style', selector: '.card', property: 'background-color', value: '#ffffff', label: '淺色主題：`--surface-card` 指向白色 #ffffff' },
    SWITCH,
    { check: 'attr', selector: 'html', name: 'data-theme', value: 'dark', label: '按下「深色模式」：`data-theme` 變成 `dark`' },
    { check: 'style', selector: '.card', property: 'background-color', value: '#1c222b', label: '深色主題：同一個 `--surface-card` 改指向 #1c222b，卡片的規則一個字都沒有改' },
    { check: 'contrast', category: 'A', selector: '.title', label: '深色主題：書名 #e6eaf0 在卡片上達到 WCAG AA（13.24:1）' },
  ],
});

const preferencePage = `<!DOCTYPE html>
<html lang="zh-Hant" data-theme="light">
<head>
  <title>主題設定｜島嶼書店</title>
  <script>
    // 在畫面出現之前決定主題：有紀錄就用紀錄，沒有就跟著系統偏好
    (function () {
      var choice = localStorage.getItem('theme');
      var system = window.matchMedia('(prefers-color-scheme: dark)').matches ? 'dark' : 'light';
      document.documentElement.dataset.theme = choice === 'light' || choice === 'dark' ? choice : system;
    })();
  </script>
  <style>
${themeCss()}
${CARD_CSS}
    .choices { display: flex; flex-wrap: wrap; gap: 8px; margin: 0 0 16px; }
    .choices button { padding: 8px 12px; border: 1px solid var(--border); border-radius: 6px; background-color: var(--surface-card); color: var(--text-primary); font: inherit; font-size: 14px; }
    .choices button[aria-pressed="true"] { border-color: var(--brand); font-weight: 700; }
    .title { margin: 0 0 4px; font-size: 20px; line-height: 1.3; }
    .meta { margin: 0; font-size: 14px; color: var(--text-secondary); }
  </style>
</head>
<body>
  <div class="choices" role="group" aria-label="主題">
    <button id="choice-system" type="button" data-choice="system">跟隨系統</button>
    <button id="choice-light" type="button" data-choice="light">淺色</button>
    <button id="choice-dark" type="button" data-choice="dark">深色</button>
  </div>
  <article class="card">
    <h2 class="title">${BOOK}</h2>
    <p class="meta">島嶼自然寫作社 著・全彩 224 頁</p>
  </article>
  <script>
    // 讀者的選擇蓋過系統偏好，並記在 localStorage；選「跟隨系統」就刪掉紀錄
    const media = window.matchMedia('(prefers-color-scheme: dark)');
    const buttons = document.querySelectorAll('[data-choice]');
    function apply() {
      const choice = localStorage.getItem('theme') || 'system';
      document.documentElement.dataset.theme = choice === 'system' ? (media.matches ? 'dark' : 'light') : choice;
      buttons.forEach(b => b.setAttribute('aria-pressed', String(b.dataset.choice === choice)));
    }
    buttons.forEach(b => b.addEventListener('click', () => {
      if (b.dataset.choice === 'system') localStorage.removeItem('theme');
      else localStorage.setItem('theme', b.dataset.choice);
      apply();
    }));
    media.addEventListener('change', apply);
    apply();
  </script>
</body>
</html>`;
const preference: WebExample = {
  id: 'ui13-preference', title: '跟隨系統、淺色、深色：記得讀者的選擇',
  description: '這個頁面模擬一位上次選了「深色」的讀者再次造訪：localStorage 裡記著 `theme` 是 `dark`。`<head>` 裡的指令稿在畫面出現之前決定主題：有紀錄就用紀錄，沒有就跟著系統偏好。按「淺色」會記下新的選擇；按「跟隨系統」會刪掉紀錄，之後由你的系統偏好決定。打開「頁面的 HTML」可以讀到兩段指令稿。',
  files: { html: preferencePage },
  setup: { storage: { theme: 'dark' } },
  observe: [
    { check: 'attr', selector: 'html', name: 'data-theme', value: 'dark', label: '上次選了深色：一打開就是深色主題，系統偏好不影響' },
    { check: 'attr', selector: '#choice-dark', name: 'aria-pressed', value: 'true', label: '「深色」以 `aria-pressed="true"` 標示為目前的選擇' },
    { do: 'click', selector: '#choice-light' },
    { check: 'attr', selector: 'html', name: 'data-theme', value: 'light', label: '按「淺色」：`data-theme` 變成 `light`' },
    { check: 'storage', key: 'theme', value: 'light', label: '新的選擇記在 localStorage 的 `theme`：下次打開仍是淺色' },
    { do: 'click', selector: '#choice-system' },
    { check: 'storage', key: 'theme', match: 'absent', label: '按「跟隨系統」：刪掉紀錄，之後由系統偏好決定' },
  ],
};

const SURFACES_CSS = `    .title { margin: 0 0 4px; font-size: 20px; line-height: 1.3; color: var(--text-primary); }
    .meta { margin: 0; font-size: 14px; line-height: 1.5; color: var(--text-secondary); }
    .dialog { max-width: 320px; margin: 24px 0 0; padding: 16px; border: 1px solid var(--border); border-radius: 12px; background-color: var(--surface-dialog); box-shadow: var(--shadow-dialog); }
    .dialog-title { margin: 0 0 4px; font-size: 18px; line-height: 1.3; color: var(--text-primary); }
    .dialog-text { margin: 0 0 12px; font-size: 14px; line-height: 1.5; color: var(--text-secondary); }
    .buy { padding: 8px 16px; border: 0; border-radius: 6px; background-color: var(--brand); color: var(--on-brand); font: inherit; font-size: 16px; }`;
const SURFACES_BODY = `  <article class="card">
    <h2 class="title">${BOOK}</h2>
    <p class="meta">島嶼自然寫作社 著・NT$ 380</p>
  </article>
  <section class="dialog" role="dialog" aria-labelledby="added">
    <h2 id="added" class="dialog-title">已加入購物車</h2>
    <p class="dialog-text">購物車裡有 2 本書，合計 NT$ 760。</p>
    <button class="buy" type="button">前往結帳</button>
  </section>`;
const SURFACE_TEXT = '.card h2, .card p, .dialog h2, .dialog p';
const elevationPage = page(BOOK, { panel: vars(darkDialog), css: SURFACES_CSS, body: SURFACES_BODY });
const elevation = designExample({
  id: 'ui13-elevation', title: '淺色靠陰影，深色靠亮度',
  description: '同一個頁面有三層表面：頁面、書卡，以及加入購物車之後的確認對話框（為了量測畫在書卡下方，真實的對話框會浮在頁面上）。淺色主題裡卡片與對話框都是白色，只靠陰影的大小分出高低；按「深色模式」，深色的陰影落在深色的頁面上幾乎看不見，改由表面的亮度分出高低。試著把「深色：對話框表面」調成和卡片一樣的 #1c222b，或亮到 #5b6472。',
  files: { html: elevationPage },
  design: { mode: 'intermediate', controls: [darkDialog], initial: { 'dark-dialog': DARK['surface-dialog'] } },
  observe: [
    { check: 'style', selector: '.card, .dialog', property: 'background-color', value: '#ffffff', every: true, label: '淺色主題：卡片與對話框都是白色 #ffffff，高低只靠陰影' },
    SWITCH,
    { check: 'rank', category: 'B', selectors: ['.dialog', '.card', 'body'], by: 'luminance', part: 'background', label: '深色主題：對話框最亮、卡片其次、頁面最暗（本課規範）' },
    { check: 'contrast', category: 'A', selector: SURFACE_TEXT, every: true, label: '深色主題：卡片與對話框上的標題與內文都達到 WCAG AA' },
  ],
});

const blackPage = `<!DOCTYPE html>
<html lang="zh-Hant">
<head>
  <title>純黑與柔和的深色｜島嶼書店</title>
  <style>
    /* --soft-bg、--soft-text 由控制項寫在 style.css */
    body { margin: 0; padding: 16px; font-family: sans-serif; color: #1d2b42; background-color: #f4f6f9; }
    .pair { display: flex; flex-wrap: wrap; gap: 16px; }
    .screen { width: 250px; padding: 16px; border-radius: 8px; }
    .pure { background-color: #000000; color: #ffffff; }
    .soft { background-color: var(--soft-bg); color: var(--soft-text); }
    .screen h2 { margin: 0 0 8px; font-size: 18px; line-height: 1.4; }
    .screen p { margin: 0; font-size: 15px; line-height: 1.7; }
  </style>
  <link rel="stylesheet" href="style.css">
</head>
<body>
  <div class="pair">
    <section class="screen pure" aria-labelledby="pure-title">
      <h2 id="pure-title">純黑底、純白字</h2>
      <p>退潮的兩個小時裡，礁岩上會出現一整個小世界：躲在石縫裡的寄居蟹、貼在岩壁上的笠螺、隨著水流張開觸手的海葵。</p>
    </section>
    <section class="screen soft" aria-labelledby="soft-title">
      <h2 id="soft-title">柔和的深色</h2>
      <p>退潮的兩個小時裡，礁岩上會出現一整個小世界：躲在石縫裡的寄居蟹、貼在岩壁上的笠螺、隨著水流張開觸手的海葵。</p>
    </section>
  </div>
</body>
</html>`;
const softBackground: WebControl = { id: 'soft-bg', label: '柔和版本的底色（--soft-bg）', target: { variable: '--soft-bg' }, input: 'color' };
const softText: WebControl = { id: 'soft-text', label: '柔和版本的文字（--soft-text）', target: { variable: '--soft-text' }, input: 'color' };
const pureBlack = designExample({
  id: 'ui13-pure-black', title: '純黑配純白，和柔和的深色',
  description: '左邊是純黑底配純白字，右邊是略帶藍的深灰 #12161c 配淺灰 #e6eaf0。兩邊都比 AAA 的 7:1 高得多。各讀幾行比較：哪一邊的筆畫邊緣比較刺眼、哪一邊看久了比較舒服？這是因人而異的設計判斷，檢查只確認兩邊的對比都足夠。可以用控制項調整右邊的兩個顏色。',
  files: { html: blackPage },
  design: { mode: 'intermediate', controls: [softBackground, softText], initial: { 'soft-bg': '#12161c', 'soft-text': '#e6eaf0' } },
  observe: [
    { check: 'contrast', category: 'A', selector: '.pure h2, .pure p', level: 'AAA', every: true, label: '純黑配純白：21:1，達到 AAA（7:1）' },
    { check: 'contrast', category: 'A', selector: '.soft h2, .soft p', level: 'AAA', every: true, label: '柔和的深色（#12161c 配 #e6eaf0）：15.02:1，同樣達到 AAA' },
  ],
});

const brandPage = page(BOOK, {
  panel: vars(darkBrand),
  dark: true,
  css: `    .title { margin: 0 0 4px; font-size: 20px; line-height: 1.3; color: var(--text-primary); }
    .label { margin: 12px 0 4px; font-size: 14px; color: var(--text-secondary); }
    .before, .after { display: inline-block; font-size: 16px; }
    .before { color: var(--light-brand); }
    .after { color: var(--brand); }
    .buy { display: block; margin: 16px 0 0; padding: 10px 16px; border: 0; border-radius: 6px; background-color: var(--brand); color: var(--on-brand); font: inherit; font-size: 16px; }`,
  body: `  <article class="card">
    <h2 class="title">${BOOK}</h2>
    <p class="label">照搬淺色主題的品牌藍（--light-brand）</p>
    <a class="before" href="#intro">看完整介紹</a>
    <p class="label">深色主題的品牌藍（--brand）</p>
    <a class="after" href="#intro">看完整介紹</a>
    <button class="buy" type="button">加入購物車</button>
  </article>`,
});
const brand = designExample({
  id: 'ui13-brand', title: '品牌藍搬到深色表面',
  description: '頁面一開始就是深色主題。上面的連結照搬淺色主題的品牌藍 #1e5bb8，在 #1c222b 的卡片上只有 2.47:1，沒有達到 AA（所以事實清單沒有列它）；下面用深色主題的品牌藍 #90add5：同一個色相，調亮並降低彩度。這是進階模式：可以拉「深色：品牌色」，也可以直接修改右邊的 CSS，例如改成彩度 100% 的 #66a6ff 比較看看。',
  files: { html: brandPage },
  design: { mode: 'advanced', controls: [darkBrand], initial: { 'dark-brand': DARK.brand } },
  observe: [
    { check: 'contrast', category: 'A', selector: '.after', label: '深色主題的品牌藍 #90add5 在卡片上達到 WCAG AA（6.94:1）' },
    { check: 'contrast', category: 'A', selector: '.buy', label: '按鈕的深色文字 #12161c 在 #90add5 上達到 AA（7.88:1）' },
    { check: 'color', category: 'B', selector: '.after', ...DARK_BRAND, label: '深色主題的品牌藍：色相 205°–225°、彩度 25%–55%、明度 60%–80%（本課規範）' },
    { check: 'color', category: 'B', selector: '.before', saturation: [70, 74], lightness: [40, 44], label: '照搬的淺色品牌藍 #1e5bb8：彩度約 72%、明度約 42%' },
  ],
});

// ---- exercises ----------------------------------------------------------------------------------------------------
const listPage = page('本週新書', {
  panel: vars(darkCard, darkPrimary, darkSecondary),
  css: `    .heading { margin: 0 0 4px; font-size: 20px; line-height: 1.3; color: var(--text-primary); }
    .book { padding: 12px 0; }
    .book + .book { border-top: 1px solid var(--border); }
    .book-title { margin: 0 0 4px; font-size: 17px; line-height: 1.4; color: var(--text-primary); }
    .meta { margin: 0 0 4px; font-size: 14px; line-height: 1.5; color: var(--text-secondary); }
    .price { margin: 0; font-size: 16px; font-weight: 700; color: var(--text-primary); }`,
  body: `  <section class="card" aria-labelledby="new-books">
    <h2 id="new-books" class="heading">本週新書</h2>
    <article class="book">
      <h3 class="book-title">${BOOK}</h3>
      <p class="meta">島嶼自然寫作社 著・全彩 224 頁</p>
      <p class="price">NT$ 380</p>
    </article>
    <article class="book">
      <h3 class="book-title">夜行動物的地圖</h3>
      <p class="meta">林間觀察隊 著・平裝 196 頁</p>
      <p class="price">NT$ 420</p>
    </article>
  </section>`,
});
const LIST_PRIMARY = '深色主題：標題、書名與價格達到 WCAG AA';
const LIST_SECONDARY = '深色主題：作者與頁數的說明達到 WCAG AA';
const exDarkText = designExercise({
  id: 'ui13-x-dark-text', title: '本週新書的深色文字',
  statement: '島嶼書店的「本週新書」已經有深色主題的表面，文字卻還留著淺色主題的顏色：按預覽裡的「深色模式」，書名與價格幾乎看不見。用三個控制項調整深色主題的卡片表面、主要文字與次要文字，讓深色主題的每一段文字都達到 WCAG AA（成功準則 1.4.3）。這一題是中階模式：先讀右邊產生的 CSS，每條宣告上面的註解寫著它來自哪個控制項，找出是哪兩個 token 讓文字看不見；也注意控制項寫的都是 `--dark-` 開頭的色票，所以淺色主題不會被改到。檢查會先按下「深色模式」再量。不需要寫 CSS。',
  hints: [
    '先按預覽裡的「深色模式」看哪些字讀不到，再讀右邊的 CSS：`--dark-text-primary` 與 `--dark-text-secondary` 現在是什麼顏色？是不是淺色主題的那兩個深色？',
    '深色主題要整組反過來挑：淺色的字配深色的表面。主要文字接近白色，但可以不用純白，例如 #e6eaf0。',
    '次要文字比主要文字暗一階，在卡片上仍要 4.5:1，例如 #a7b0bd；卡片留在暗的那一端，兩種文字才分得出層級。',
  ],
  explanation: '參考解答：主要文字 #e6eaf0、次要文字 #a7b0bd，卡片維持 #1c222b。在 #1c222b 上，標題、書名與價格是 13.24:1，作者與頁數是 7.30:1，切換按鈕也是 13.24:1。這一頁原本的問題是只換了表面，文字還留著淺色主題的 #1d2b42（1.12:1）與 #5b6472（2.67:1）：淺色主題是「深字配淺底」，深色主題要整組換成「淺字配深底」，不能只換背景。主要文字選略帶藍灰的 #e6eaf0 而不是純白，是這一課的設計指引（避開純黑與純白）；次要文字比主要文字暗一階，主次仍在。卡片要留在暗的那一端，淺色文字才有空間分出兩個層級：把卡片調成 #5b6472 這種中灰，主要文字還有 4.95:1，次要的 #a7b0bd 卻只剩 2.73:1。其他值也會通過，例如次要文字 #9aa3b0（6.27:1）。三項檢查都是標準（A），量的是畫出來的兩個顏色的對比率。',
  fixed: { html: listPage },
  design: { mode: 'intermediate', controls: [darkCard, darkPrimary, darkSecondary], initial: { 'dark-card': DARK['surface-card'], 'dark-primary': LIGHT['text-primary'], 'dark-secondary': LIGHT['text-secondary'] } },
  solution: { 'dark-primary': DARK['text-primary'], 'dark-secondary': DARK['text-secondary'] },
  steps: [
    SWITCH,
    { check: 'contrast', category: 'A', selector: '.heading, .book-title, .price', every: true, label: LIST_PRIMARY },
    { check: 'contrast', category: 'A', selector: '.meta', every: true, label: LIST_SECONDARY },
    { check: 'contrast', category: 'A', selector: '#theme', label: '深色主題：切換按鈕的文字也達到 WCAG AA' },
  ],
  mistakes: [
    { state: { 'dark-primary': '#e6eaf0' }, why: '主要文字換成淺色了，作者與頁數的說明卻還是淺色主題的 #5b6472：在 #1c222b 的卡片上只有 2.67:1。淺色主題裡「退後一步的灰」，到了深色表面上就變成讀不到的灰。', fails: LIST_SECONDARY },
    { state: { 'dark-secondary': '#a7b0bd' }, why: '說明改好了，主要文字還是淺色主題的深藍 #1d2b42：和 #1c222b 的卡片幾乎同色，只有 1.12:1，標題、書名與價格都看不見。', fails: LIST_PRIMARY },
    { state: { 'dark-card': '#5b6472', 'dark-primary': '#e6eaf0', 'dark-secondary': '#a7b0bd' }, why: '把卡片調成中灰 #5b6472，想讓它不那麼暗：主要文字還有 4.95:1，次要的 #a7b0bd 卻只剩 2.73:1。深色主題的表面要留在暗的那一端，文字才有空間分出層級。', fails: LIST_SECONDARY },
  ],
});

const surfacesPage = page(BOOK, { panel: vars(darkPage, darkCard, darkDialog), css: SURFACES_CSS, body: SURFACES_BODY });
const DIALOG_ABOVE = '深色主題：對話框的表面比卡片亮（本課規範）';
const CARD_ABOVE = '深色主題：卡片的表面比頁面亮（本課規範）';
const SURFACE_AA = '深色主題：卡片與對話框上的標題與內文都達到 WCAG AA';
const exSurfaces = designExercise({
  id: 'ui13-x-surfaces', title: '越高的表面越亮',
  statement: '加入購物車之後會出現一個確認的對話框；為了量測，預覽把它畫在書卡下方，真實的對話框會浮在頁面上。這版深色主題是把淺色的表面直接反轉得到的：頁面 #0b0906，卡片與對話框都是純黑 #000000。用三個控制項重新安排深色主題的表面：頁面最暗、卡片亮一階、對話框再亮一階（本課規範），而且卡片與對話框上的文字仍達到 WCAG AA。這一題是中階模式：讀產生的 CSS，三個控制項只寫 `--dark-surface-*` 三個色票，卡片與對話框的規則一行都沒有改。不需要寫 CSS。',
  hints: [
    '先按「深色模式」比較三個表面：哪一個最暗？在淺色主題裡，它是最高還是最低的一層？',
    '由下往上排：頁面、卡片、對話框，每一階只亮一點點，例如 #12161c、#1c222b、#262e3a。',
    '對話框不能亮成中灰：上面的說明文字是 #a7b0bd，在對話框上仍要 4.5:1。',
  ],
  explanation: '參考解答：頁面 #12161c、卡片 #1c222b、對話框 #262e3a，相對亮度約 0.008、0.016、0.027，一階比一階亮。淺色主題用陰影表示高度；深色主題的陰影落在深色頁面上幾乎看不見，所以改用亮度：越靠近使用者的表面越亮。直接反轉剛好顛倒過來：原本最高的白色對話框與卡片變成最暗的純黑，像是在頁面上挖了洞；頁面 #0b0906 也接近純黑，沒有空間再往下。每一階只亮一點點，表面仍然是深色，所以 #a7b0bd 的說明在對話框上仍有 6.24:1；亮得太多（例如對話框 #5b6472），說明只剩 2.73:1。其他值也會通過，只要順序對、文字讀得到。高度的兩項是本課規範（B）：也有設計系統在深色主題用邊框、外框或更深的陰影表示高度；文字的一項是標準（A）。',
  fixed: { html: surfacesPage },
  design: { mode: 'intermediate', controls: [darkPage, darkCard, darkDialog], initial: { 'dark-page': '#0b0906', 'dark-card': '#000000', 'dark-dialog': '#000000' } },
  solution: { 'dark-page': DARK['surface-page'], 'dark-card': DARK['surface-card'], 'dark-dialog': DARK['surface-dialog'] },
  steps: [
    SWITCH,
    { check: 'rank', category: 'B', selectors: ['.dialog', '.card'], by: 'luminance', part: 'background', label: DIALOG_ABOVE },
    { check: 'rank', category: 'B', selectors: ['.card', 'body'], by: 'luminance', part: 'background', label: CARD_ABOVE },
    { check: 'contrast', category: 'A', selector: SURFACE_TEXT, every: true, label: SURFACE_AA },
  ],
  mistakes: [
    { state: { 'dark-page': '#12161c', 'dark-card': '#1c222b' }, why: '頁面與卡片排好了，對話框還是反轉得到的純黑：它是最高的一層，在深色主題裡卻是最暗的，看起來像沉在卡片下面。', fails: DIALOG_ABOVE },
    { state: { 'dark-page': '#1c222b', 'dark-card': '#1c222b', 'dark-dialog': '#262e3a' }, why: '卡片和頁面用了同一個 #1c222b：淺色主題靠陰影分開它們，深色主題的陰影幾乎看不見，卡片的邊界只剩一條細框。', fails: CARD_ABOVE },
    { state: { 'dark-page': '#12161c', 'dark-card': '#1c222b', 'dark-dialog': '#5b6472' }, why: '「越高越亮」做得太多：對話框亮成中灰 #5b6472，上面 #a7b0bd 的說明只剩 2.73:1。每一階只要亮一點點，表面仍要是深色。', fails: SURFACE_AA },
  ],
});

const brandCardPage = page(BOOK, {
  panel: vars(darkBrand, darkOnBrand),
  css: `    .title { margin: 0 0 4px; font-size: 20px; line-height: 1.3; color: var(--text-primary); }
    .meta { margin: 0 0 8px; font-size: 14px; line-height: 1.5; color: var(--text-secondary); }
    .more { display: inline-block; font-size: 16px; color: var(--brand); }
    .buy { display: block; margin: 16px 0 0; padding: 10px 16px; border: 0; border-radius: 6px; background-color: var(--brand); color: var(--on-brand); font: inherit; font-size: 16px; }`,
  body: `  <article class="card">
    <h2 class="title">${BOOK}</h2>
    <p class="meta">島嶼自然寫作社 著・NT$ 380</p>
    <a class="more" href="#intro">看完整介紹</a>
    <button class="buy" type="button">加入購物車</button>
  </article>`,
});
const LINK_AA = '深色主題：「看完整介紹」連結達到 WCAG AA';
const BUY_AA = '深色主題：「加入購物車」的文字達到 WCAG AA';
const LINK_BRAND = '深色主題的品牌藍（連結）：色相 205°–225°、彩度 25%–55%、明度 60%–80%（本課規範）';
const exBrand = designExercise({
  id: 'ui13-x-brand', title: '深色主題的品牌藍',
  statement: '深色主題的品牌藍還是淺色主題的 #1e5bb8：「看完整介紹」在深色卡片上幾乎看不見。調整深色主題的品牌色與品牌色上的文字，讓深色主題的連結與按鈕文字都達到 WCAG AA，而且品牌藍符合本課的深色規範：色相仍在 205°–225°，彩度 25%–55%，明度 60%–80%。這一題是進階模式：可以移動控制項，也可以直接修改產生的 CSS（手動修改後控制項會停用），兩種方式都接受，檢查量的是畫出來的頁面。第一項檢查在切換之前確認淺色主題沒有被弄壞。',
  hints: [
    '深色卡片上的連結要亮一點才讀得到：明度提高到 60%–80%。',
    '提高明度的同時降低彩度：彩度 100% 的亮藍在深色上很刺眼，本課要 25%–55%，例如 #90add5。',
    '品牌色變亮以後，按鈕上的白字就不夠了：把「品牌色上的文字」換成深色。直接改 CSS 時，新的規則要只作用在深色主題（寫在 `--dark-` 色票上，或加上 `[data-theme="dark"]`）。',
  ],
  explanation: '參考解答：深色主題的品牌藍 #90add5（色相約 215°、彩度約 45%、明度 70%），品牌色上的文字 #12161c。連結在 #1c222b 的卡片上是 6.94:1，按鈕的深色字在 #90add5 上是 7.88:1；淺色主題仍是 #1e5bb8 配白字（6.47:1），沒有被動到。深色表面上的品牌色要調亮才讀得到；調亮的同時降低彩度，同樣 70% 的明度，彩度 100% 的 #66a6ff 對比也夠，卻在深色上刺眼、和中性的灰格格不入。品牌色變亮以後，白字放不上去了（2.30:1），所以 `--on-brand` 跟著換成深色：一組 token 裡互相依賴的值要一起調整。另一種做法是替按鈕另設一個較深的品牌色並保留白字；這一題的連結與按鈕共用 `--brand`，所以兩者都要符合範圍。直接寫 CSS 時，沒有限定深色主題的規則（例如 `.more { color: #90add5; }`）也會套到淺色主題，白底上只剩 2.30:1，第一項檢查會抓到。彩度與明度的兩項是本課規範（B），三項對比是標準（A）。',
  fixed: { html: brandCardPage },
  design: { mode: 'advanced', controls: [darkBrand, darkOnBrand], initial: { 'dark-brand': LIGHT.brand, 'dark-on-brand': LIGHT['on-brand'] } },
  solution: { 'dark-brand': DARK.brand, 'dark-on-brand': DARK['on-brand'] },
  steps: [
    { check: 'contrast', category: 'A', selector: '.more, .buy', every: true, label: '淺色主題：連結與按鈕的文字達到 WCAG AA（改深色時不能弄壞淺色）' },
    SWITCH,
    { check: 'contrast', category: 'A', selector: '.more', label: LINK_AA },
    { check: 'contrast', category: 'A', selector: '.buy', label: BUY_AA },
    { check: 'color', category: 'B', selector: '.more', ...DARK_BRAND, label: LINK_BRAND },
    { check: 'color', category: 'B', selector: '.buy', property: 'background-color', ...DARK_BRAND, label: '深色主題的品牌藍（按鈕表面）：同樣的範圍（本課規範）' },
  ],
  mistakes: [
    { state: { 'dark-brand': '#66a6ff', 'dark-on-brand': '#12161c' }, why: '#66a6ff 夠亮，連結 6.44:1、按鈕 7.31:1 都達到 AA，但彩度 100%：飽和的亮藍在深色表面上刺眼，邊緣像在發光。本課的深色主題把品牌色的彩度降到 55% 以下。', fails: LINK_BRAND },
    { state: { 'dark-brand': '#90add5' }, why: '品牌藍調亮了，按鈕上的字還是白色：白字在 #90add5 上只有 2.30:1。表面變亮，上面的文字就要換成深色，`--on-brand` 要跟著 `--brand` 一起換。', fails: BUY_AA },
    { state: { 'dark-on-brand': '#12161c' }, why: '只把按鈕文字換成深色，品牌藍還是淺色主題的 #1e5bb8：連結在 #1c222b 的卡片上只有 2.47:1，按鈕的深色字在 #1e5bb8 上也只有 2.80:1。', fails: LINK_AA },
  ],
});

const hierarchyPage = page(BOOK, {
  panel: vars(lightSecondary, lightTertiary, darkSecondary, darkTertiary),
  css: `    .title { margin: 0 0 4px; font-size: 20px; font-weight: 700; line-height: 1.3; color: var(--text-primary); }
    .meta { margin: 0 0 8px; font-size: 14px; line-height: 1.5; color: var(--text-secondary); }
    .note { margin: 0; font-size: 13px; line-height: 1.5; color: var(--text-tertiary); }`,
  body: `  <article class="card">
    <h2 class="title">${BOOK}</h2>
    <p class="meta">島嶼自然寫作社 著・全彩 224 頁・NT$ 380</p>
    <p class="note">訂購後三個工作天內出貨，滿 NT$ 500 免運費。</p>
  </article>`,
});
const LEVELS = ['.title', '.meta', '.note'];
const LIGHT_ORDER = '淺色主題：書名、出版資訊、出貨說明的對比由高到低（本課規範）';
const LIGHT_AA = '淺色主題：每一段文字達到 WCAG AA';
const DARK_ORDER = '深色主題：同樣是書名、出版資訊、出貨說明由高到低（本課規範）';
const DARK_AA = '深色主題：每一段文字達到 WCAG AA';
const exHierarchy = designExercise({
  id: 'ui13-x-hierarchy', title: '兩個主題，同一個層級',
  statement: '書卡上有三層文字：書名、出版資訊、出貨說明。淺色主題的出貨說明太淡；深色主題的兩個灰又挑反了。調整兩個主題的次要文字（出版資訊）與輔助文字（出貨說明），讓兩個主題都是書名的對比最高、出版資訊其次、出貨說明最低，而且每一段文字都達到 WCAG AA。檢查先量淺色主題，按下「深色模式」再量一次。這一題是進階模式：可以移動四個控制項，也可以直接修改產生的 CSS（手動修改後控制項會停用），兩種方式都接受，檢查量的是畫出來的頁面。',
  hints: [
    '先在淺色主題比較三行字，再切到深色主題看一次：哪一個主題的順序不對？哪一行不到 4.5:1？',
    '深色主題裡，越不重要的文字越接近卡片的暗色，方向和淺色主題相反：出版資訊要比出貨說明亮，例如 #a7b0bd 與 #8d96a3。',
    '最弱的一層也要達到 AA：淺色主題的出貨說明不能淡到 #a3acb9，深色主題的不能暗到 #5b6472。',
  ],
  explanation: '參考解答：淺色主題的出貨說明改成 #687180（4.92:1）；深色主題的出版資訊 #a7b0bd（7.30:1）、出貨說明 #8d96a3（5.34:1）。兩個主題都是書名最高（14.22:1、13.24:1）、出版資訊其次、出貨說明最低，最低的一層也達到 4.5:1。起始的頁面在兩個主題各有一個問題：淺色主題的出貨說明 #a3acb9 只有 2.29:1；深色主題的兩個灰隨手挑成 #8d96a3 與 #c3cad4，出貨說明（9.68:1）反而比出版資訊（5.34:1）醒目，層級倒過來了，但兩個都達到 AA，只有層級的檢查抓得到。深色主題裡越不重要的文字要越接近卡片的暗色，和淺色主題的方向相反，所以灰色要依新的表面重新挑，不能照搬。三層之間的對比差距不大時，可以再用字級與字重拉開（UI02），這一頁的出貨說明也小了一號。層級的兩項是本課規範（B）：換主題不換主次；順序本身來自淺色設計的視覺層級，是設計指引（C）。對比的兩項是標準（A）。',
  fixed: { html: hierarchyPage },
  design: { mode: 'advanced', controls: [lightSecondary, lightTertiary, darkSecondary, darkTertiary],
    initial: { 'light-secondary': LIGHT['text-secondary'], 'light-tertiary': '#a3acb9', 'dark-secondary': '#8d96a3', 'dark-tertiary': '#c3cad4' } },
  solution: { 'light-tertiary': LIGHT['text-tertiary'], 'dark-secondary': DARK['text-secondary'], 'dark-tertiary': DARK['text-tertiary'] },
  steps: [
    { check: 'rank', category: 'B', selectors: LEVELS, by: 'contrast', label: LIGHT_ORDER },
    { check: 'contrast', category: 'A', selector: LEVELS.join(', '), every: true, label: LIGHT_AA },
    SWITCH,
    { check: 'rank', category: 'B', selectors: LEVELS, by: 'contrast', label: DARK_ORDER },
    { check: 'contrast', category: 'A', selector: LEVELS.join(', '), every: true, label: DARK_AA },
  ],
  mistakes: [
    { state: { 'light-tertiary': '#687180' }, why: '淺色主題修好了，深色主題的兩個灰卻排反了：出版資訊 #8d96a3（5.34:1）比出貨說明 #c3cad4（9.68:1）還暗，切到深色時，最不重要的一行反而最醒目。兩個都達到 AA，只有層級的檢查抓得到。', fails: DARK_ORDER },
    { state: { 'light-tertiary': '#687180', 'dark-secondary': '#a7b0bd', 'dark-tertiary': '#5b6472' }, why: '深色主題的順序對了，但出貨說明直接用了淺色主題的次要灰 #5b6472：在 #1c222b 上只有 2.67:1。最弱的一層也要達到 4.5:1。', fails: DARK_AA },
    { state: { 'dark-secondary': '#a7b0bd', 'dark-tertiary': '#8d96a3' }, why: '深色主題做好了，淺色主題的出貨說明仍是 #a3acb9，在白色卡片上只有 2.29:1。兩個主題要各檢查一次。', fails: LIGHT_AA },
  ],
});

export const UI13: LessonContent = {
  lessonId: 'UI13',
  motivation: '島嶼書店收到讀者的回饋：晚上關燈滑手機挑書時，白色的頁面太刺眼，希望有深色模式。最快的做法是把每個顏色反過來，結果白色卡片變成比頁面還暗的純黑，深藍的品牌色變成橘色，原本分得出主次的灰字也亂了。這一課把深色模式當成一個設計問題：用語意 token 讓同一個畫面有兩組值，讓越高的表面越亮、品牌色調亮並降低彩度，兩個主題都維持 WCAG AA 的對比與同一個文字層級，最後規劃一個尊重系統偏好、也記得讀者選擇的主題切換。',
  sections: [
    {
      id: 'ui13-why', title: '深色模式不是把顏色反過來',
      blocks: [
        { type: 'p', text: '深色模式（dark mode）是同一個介面的另一組配色：深色的表面配淺色的文字。讀者選它的理由各不相同：在昏暗的地方比較不刺眼、整天用深色的工具已經習慣、或只是喜歡。所以多數產品把它做成一個選項，和淺色並存，而不是取代淺色。一個產品可以切換的每一組配色，稱為主題（theme）。' },
        { type: 'p', text: '最快的做法是把每個顏色反轉（invert）：白變黑、黑變白。反轉之後，文字和背景的明暗差距大致還在，很多對比率仍過得去；壞掉的是設計裡的關係。下表比較島嶼書店的幾個顏色：' },
        { type: 'table', head: ['項目', '淺色主題', '直接反轉', '設計過的深色主題'], rows: [
          ['頁面與卡片', '頁面 #f4f6f9、卡片 #ffffff：卡片比頁面亮', '頁面 #0b0906、卡片 #000000：卡片變得比頁面暗', '頁面 #12161c、卡片 #1c222b：卡片仍比頁面亮一階'],
          ['品牌藍', '#1e5bb8', '#e1a447：變成橘色，不再是品牌', '#90add5：同一個色相，調亮並降低彩度'],
          ['次要文字', '#5b6472，在白卡片上 5.98:1', '#a49b8d：灰色從偏藍變成偏暖', '#a7b0bd，在深色卡片上 7.30:1'],
          ['陰影', '陰影讓卡片浮在頁面上', '深色陰影變成淺色的光暈', '陰影幾乎看不見，改用表面的亮度表示高度'],
        ] },
        { type: 'p', text: '深色主題要保留的是這些關係：哪一層在上面、哪個顏色代表品牌、哪段文字是主角；換掉的是實現它們的值。這一課依序處理四件事：' },
        { type: 'list', items: [
          '主題 token：元件只用同一組語意名稱，兩個主題各給一組值，再加上一個切換的方法。',
          '表面與高度：越高的表面越亮。',
          '品牌色與對比：品牌色調亮並降低彩度，兩個主題的每一段文字都達到 WCAG AA。',
          '層級：兩個主題維持同一個文字層級。',
        ] },
        { type: 'p', text: '這一課接在色彩的課之後：UI09 教語意色與色階，UI10 教對比率的算法。設計練習用兩種模式作答：中階模式只用控制項，讀懂產生的 CSS 是題目的一部分；進階模式也可以直接修改那份 CSS。最後一節有說明。' },
        { type: 'callout', tone: 'warning', title: '不要用濾鏡一次反轉整頁', text: '在整頁加上 `filter: invert(1)` 只要一行，深色模式好像就完成了，但它把書封與照片也一起反轉成負片，品牌色變成另一個顏色，高度的關係整個顛倒。加了濾鏡的頁面，畫出來的顏色也不再是 CSS 寫的顏色，本課的對比檢查會說無法判定。深色主題要逐一設計值，不是套一個濾鏡。' },
      ],
    },
    {
      id: 'ui13-tokens', title: '主題 token：同一組名字，兩組值',
      blocks: [
        { type: 'p', text: 'UI09 依用途替顏色命名，例如「成功」「錯誤」這些語意色（semantic color）。主題沿用同一個想法：介面上每一種用途都取一個語意 token（semantic token）的名字，例如 `--surface-card`（卡片的表面）、`--text-secondary`（次要文字）、`--brand`（品牌色）。元件只寫名字，不寫顏色；每個主題各準備一組值，切換主題就是換掉這些名字指向的值。島嶼書店的 token：' },
        { type: 'table', head: ['語意 token', '用途', '淺色主題', '深色主題'], rows: [
          ['`--surface-page`', '頁面的表面', '#f4f6f9', '#12161c'],
          ['`--surface-card`', '卡片的表面', '#ffffff', '#1c222b'],
          ['`--surface-dialog`', '對話框的表面', '#ffffff（另有較大的陰影）', '#262e3a'],
          ['`--text-primary`', '主要文字', '#1d2b42', '#e6eaf0'],
          ['`--text-secondary`', '次要文字', '#5b6472', '#a7b0bd'],
          ['`--text-tertiary`', '輔助文字', '#687180', '#8d96a3'],
          ['`--brand`', '品牌色：連結、主要按鈕', '#1e5bb8', '#90add5'],
          ['`--on-brand`', '品牌色上的文字', '#ffffff', '#12161c'],
        ] },
        { type: 'p', text: '頁面的樣式這樣組織：兩組色票 `--light-*` 與 `--dark-*` 寫在 `:root`；`<html>` 的 `data-theme` 是 `light` 時，`--surface-card` 指向 `--light-surface-card`，是 `dark` 時指向 `--dark-surface-card`。頁面上固定有一個「深色模式」按鈕，按下就把 `data-theme` 在 `light` 與 `dark` 之間切換，並用 `aria-pressed` 告訴輔助科技目前是不是深色。' },
        { type: 'example', id: 'ui13-one-switch' },
        { type: 'p', text: '切換前後，卡片的規則一個字都沒有改，`.card` 一直寫著 `background-color: var(--surface-card)`；改變的只有 `--surface-card` 指向的值。這就是用 token 做主題的好處：新增一個元件，只要用對名字，兩個主題自動都有；要調整深色主題，只改一處的值。中階模式產生的 CSS 會在每條宣告上面寫出控制項的名稱，讀一讀會發現控制項寫的都是 `--dark-` 開頭的色票：淺色主題的值在頁面自己的樣式裡，不會被動到。' },
        { type: 'callout', tone: 'warning', title: '在元件裡寫深色的例外，很快就會漏掉', text: '另一種寫法是每個元件各寫一條 `[data-theme="dark"] .card { … }`。元件少的時候很快；元件一多，總有一個按鈕或一則提示忘了寫，深色主題裡突然冒出一塊白底。把顏色集中在語意 token、元件只用名字，比較不容易漏。這也不是絕對：只有深色主題才需要的調整，例如讓照片稍微暗一點，仍可以寫成例外，只是要少，而且說得出理由。' },
      ],
    },
    {
      id: 'ui13-switch', title: '主題切換：系統偏好與讀者的選擇',
      blocks: [
        { type: 'p', text: '作業系統與瀏覽器讓使用者設定偏好的配色。CSS 用媒體特徵 `prefers-color-scheme` 讀它：寫在 `@media (prefers-color-scheme: dark) { … }` 裡的規則，只在偏好深色時生效；JavaScript 用 `window.matchMedia(\'(prefers-color-scheme: dark)\').matches` 得到 `true` 或 `false`。只靠媒體查詢的網站會自動跟著系統，但讀者沒辦法只在這個網站另外選擇。' },
        { type: 'p', text: '常見的主題切換（theme switching）有三個選項：跟隨系統、淺色、深色。預設跟隨系統的偏好；讀者在網站上選了淺色或深色，就以他的選擇為準並記下來，下次打開仍是同一個主題；選回「跟隨系統」就刪掉紀錄。島嶼書店把最後的結果寫成 `<html>` 的 `data-theme`，所有的 token 都從它出發。下面的頁面模擬一位上次選了深色的讀者再次造訪。' },
        { type: 'example', id: 'ui13-preference' },
        { type: 'p', text: '一打開就是深色：頁面先讀 localStorage 的紀錄，有紀錄就不看系統偏好。這段決定主題的指令稿放在 `<head>` 裡、樣式之前，畫面第一次畫出來之前就設好 `data-theme`；如果放在頁面最後，選了深色的人每次打開都會先閃一下白色的頁面才變暗，在暗處特別刺眼。頁面也在 `<html>` 宣告了 CSS 的 `color-scheme`（淺色主題是 `light`、深色是 `dark`），瀏覽器自己畫的部分，例如捲軸與沒有自訂樣式的表單欄位，也會跟著換成深色。' },
        { type: 'callout', tone: 'note', title: '為什麼檢查用 data-theme，不用系統偏好', text: '這一課的檢查在一個新開的頁面裡按下「深色模式」，再量 `data-theme="dark"` 時的畫面。檢查沒有辦法改變瀏覽器的系統偏好，所以不量 `prefers-color-scheme`；用 `data-theme` 做主題的頁面，兩個主題都量得到。只用媒體查詢做深色模式的網站，要在瀏覽器的開發者工具裡模擬偏好，或實際切換系統設定，兩個主題各看一次。' },
      ],
    },
    {
      id: 'ui13-surfaces', title: '表面與高度：越高越亮',
      blocks: [
        { type: 'p', text: '介面裡的表面（surface）有高低：頁面在最底下，卡片放在頁面上，對話框（dialog）與選單浮在最上面。這種高低稱為高度（elevation）。淺色主題常用陰影表示高度：卡片與對話框都是白色，對話框的陰影比較大、比較深，看起來離頁面比較遠。' },
        { type: 'p', text: '到了深色主題，深色的陰影落在深色的頁面上，幾乎看不見。常見的做法改用表面的亮度：越高的表面越亮。頁面最暗，卡片亮一階，對話框再亮一階，就像越靠近光源的東西越亮。這是本課的規範（B），檢查上標成【本課規範】，不是業界一律的標準：也有設計系統在深色主題用邊框、外框或更深的陰影表示高度，同樣可以清楚，重點是同一個產品用同一種做法。' },
        { type: 'example', id: 'ui13-elevation' },
        { type: 'p', text: '每一階只要亮一點：頁面、卡片、對話框分別是 #12161c、#1c222b、#262e3a，相對亮度約 0.008、0.016、0.027。亮得太多，表面就不再是深色，淺色的文字放上去也失去對比：對話框亮到 #5b6472 時，#a7b0bd 的說明只剩 2.73:1。直接反轉則剛好顛倒：白色的卡片與對話框變成最暗的純黑，比頁面還低，像是在頁面上挖了洞。' },
        { type: 'p', text: '深色主題也常避開純黑（#000000）的表面與純白（#ffffff）的文字。理由有三個：純白字在純黑底上是最大的 21:1，有些讀者（例如有散光的人）會覺得筆畫的邊緣像暈開一樣，長篇文字讀久了比較累；純黑已經是最暗的顏色，頁面用了它，表面的階層就少了往下的空間；略帶色調的深灰也比較容易和品牌色搭配。這是設計指引（C），不是標準：也有產品為了在 OLED 螢幕上省電，或為了最強的對比，刻意提供純黑的選項。' },
        { type: 'example', id: 'ui13-pure-black' },
        { type: 'p', text: '兩種配色都遠高於 AAA 的 7:1（WCAG 成功準則 1.4.6「對比（加強）」，Contrast (Enhanced)）：避開純黑純白並不會讓文字變得不清楚，柔和的版本仍有 15.02:1。差別在長時間閱讀的舒適，以及表面還有沒有空間分出高度，這要靠設計判斷，不由檢查決定。' },
        { type: 'callout', tone: 'note', title: '高度的檢查量的是什麼', text: '高度的檢查依每個表面的背景色算出相對亮度，比較對話框、卡片、頁面的順序。它只量純色的背景：表面用了漸層、半透明或背景圖片時，檢查會說無法判定。真實的對話框浮在頁面上、會和下面的元素重疊，重疊處畫出來的顏色無法只從頁面的結構判定，所以這一課的頁面把對話框畫在書卡下方，只是為了量測。' },
      ],
    },
    {
      id: 'ui13-color', title: '品牌色與對比：兩個主題都要讀得到',
      blocks: [
        { type: 'p', text: '對比的標準在兩個主題都一樣。WCAG（網頁內容無障礙指南）的成功準則 1.4.3「對比（最低）」（Contrast (Minimum)）屬於 AA 等級：一般文字和背景至少 4.5:1；大型文字（large text）至少 3:1，大型文字是 24px 以上，或約 18.66px 以上的粗體。這是標準（A），檢查上標成【標準】。UI10 教對比率怎麼算；這一課的檢查由瀏覽器量出畫好的顏色，再用同一個公式計算。' },
        { type: 'p', text: '深色主題最常在兩個地方掉到門檻以下。第一是照搬淺色主題的灰：#5b6472 在白卡片上有 5.98:1，在 #1c222b 的深色卡片上只剩 2.67:1。第二是品牌色：島嶼書店的品牌藍 #1e5bb8 在白色上有 6.47:1，放到深色卡片上只有 2.47:1。深色表面上的品牌色要調亮才讀得到。' },
        { type: 'p', text: '調亮的同時，還要降低彩度（saturation）。高彩度的亮色在深色表面上顯得刺眼，邊緣像在發光；彩度降一些，顏色柔和，也比較容易和中性的灰搭配。本課把深色主題的品牌藍放在這個範圍，檢查上標成【本課規範】（B）：色相仍在品牌藍的 205°–225°，彩度 25%–55%，明度 60%–80%（淺色主題的 #1e5bb8 是彩度約 72%、明度約 42%）。範圍是這一課的選擇，不是業界的標準；別的品牌可能訂出不同的範圍，重要的是有一條說得出理由、可以檢查的規則。' },
        { type: 'example', id: 'ui13-brand' },
        { type: 'p', text: '品牌色變亮之後，用它當底色的元件也要跟著調整：白字在 #90add5 上只有 2.30:1，所以深色主題的按鈕文字改用深色 #12161c（7.88:1）。這就是 `--on-brand`（品牌色上的文字）這個 token 存在的理由：表面換了，上面的文字一起換。UI09 的成功、警告、錯誤等語意色也是同樣的道理，深色主題要各自準備調亮的版本，並各自確認上面的文字。' },
        { type: 'callout', tone: 'warning', title: '照片與漸層上的文字，檢查量不到', text: '本課的對比檢查只計算純色：文字放在照片、插圖、漸層或半透明的色塊上時，背後每一點的顏色都不同，檢查會說無法判定，不會算成通過。書展橫幅這類設計在兩個主題都要另外確認，例如在文字後面墊一塊純色的底，或用開發者工具與色彩實驗室（`/learn/color-contrast`）取樣最淺與最深的地方。通過檢查只代表量得到的文字達到 AA，不代表整個畫面都讀得到。' },
      ],
    },
    {
      id: 'ui13-hierarchy', title: '兩個主題，同一個層級',
      blocks: [
        { type: 'p', text: '主題只換顏色的值，不換資訊的主次。淺色主題裡書名最醒目、出版資訊其次、出貨說明最安靜（UI02 的視覺層級）；切到深色主題，順序要一樣。對比是建立層級的工具之一，所以兩個主題的文字對比都要由高到低排好，最低的一層也要達到 AA：' },
        { type: 'table', head: ['文字', '淺色主題（白色卡片）', '深色主題（#1c222b 卡片）'], rows: [
          ['書名（主要）', '#1d2b42，14.22:1', '#e6eaf0，13.24:1'],
          ['出版資訊（次要）', '#5b6472，5.98:1', '#a7b0bd，7.30:1'],
          ['出貨說明（輔助）', '#687180，4.92:1', '#8d96a3，5.34:1'],
        ] },
        { type: 'p', text: '深色主題的灰要重新挑，不能照搬：淺色主題裡越不重要的文字越淡、越接近白色的卡片；深色主題裡越不重要的文字越暗、越接近深色的卡片，方向剛好相反。常見的錯誤是隨手挑幾個淺灰，結果最不重要的一行比次要的還亮。層級的順序本身是設計指引（C）；要求兩個主題維持同一個順序，是本課的規範（B）：主題是同一個設計的另一組值，換主題不該讓讀者重新找主角。也有產品刻意在深色主題降低某些元素的份量，那是另一個設計決定，要寫下理由。' },
        { type: 'p', text: '把這一課串起來，替一個畫面做深色主題的步驟：' },
        { type: 'list', ordered: true, items: [
          '把畫面上用到的顏色整理成語意 token，元件只用名字。',
          '決定表面的階層：頁面最暗，越高的表面越亮，每一階只亮一點。',
          '替每一種文字挑深色主題的值，維持和淺色主題相同的層級，最弱的一層也達到 AA。',
          '把品牌色與語意色調亮、降低彩度，並換掉它們上面的文字顏色。',
          '規劃切換：預設跟隨系統偏好，讀者的選擇優先並記下來，在畫面出現之前決定主題。',
          '兩個主題各看一次、各檢查一次；照片與漸層上的文字另外確認。',
        ] },
        { type: 'table', head: ['分類', '意思', '這一課的例子'], rows: [
          ['A 標準', 'WCAG 的對比要求，沒有達到就是有人讀不到', '兩個主題的每一段文字都達到 1.4.3 的 AA'],
          ['B 本課規範', '這一課為深色主題訂的規則，換一個團隊可能有不同的做法', '越高的表面越亮；深色的品牌藍在指定的彩度與明度範圍；兩個主題同一個層級'],
          ['C 設計指引', '常見的經驗法則，不代表唯一正確的設計', '避開純黑與純白；層級的順序本身（書名在前、出貨說明最後）'],
        ] },
        { type: 'p', text: '前兩個設計練習是中階模式：只用控制項，產生的 CSS 在每條宣告上面寫出控制項的名稱，讀懂它是題目的一部分。後兩個是進階模式：可以移動控制項，也可以直接修改產生的 CSS；一旦手動修改，控制項就停用，不會從你寫的 CSS 反推回控制項，按「回到控制項」才恢復。兩種方式都接受，檢查量的是畫出來的頁面。手寫時注意範圍：沒有限定 `[data-theme="dark"]` 的規則，兩個主題都會套用。' },
        { type: 'callout', tone: 'tip', title: '動手試：在暗處看你的深色主題', text: '把手機的亮度調低、在關燈的房間打開你常用的 App 的深色模式：哪一塊最刺眼？對話框和頁面分得出來嗎？灰色的小字讀得到嗎？再切回淺色，比較兩個主題的主角是不是同一個。' },
      ],
    },
  ],
  examples: [],
  exercises: [],
  quiz: [
    {
      id: 'ui13-q-invert', prompt: '島嶼書店想用最快的方法做深色模式：把每個顏色反轉。下面哪一個是反轉最可能造成的問題？',
      options: [
        '所有文字的對比率都會掉到 WCAG AA 以下',
        '白色的卡片與對話框變成比頁面還暗的純黑，品牌藍變成橘色：高度與品牌這些設計關係被破壞',
        '瀏覽器不允許反轉顏色，頁面會無法顯示',
        '反轉之後就不需要再檢查對比',
      ],
      answer: 1,
      explanation: '反轉大致保留明暗的差距，所以很多文字的對比率仍然過得去；壞掉的是設計的關係：原本最亮、最高的白色表面變成最暗的純黑，品牌藍 #1e5bb8 反轉成 #e1a447 的橘色。深色主題要保留層級、高度與品牌這些關係，用一組重新設計的值實現它們。反轉後的頁面仍然要逐一檢查對比，不會因此自動通過。',
    },
    {
      id: 'ui13-q-token', prompt: '島嶼書店的按鈕寫著 `background-color: var(--brand)`，卡片寫著 `background-color: var(--surface-card)`。用語意 token 做主題，最主要的好處是什麼？',
      options: [
        '頁面載入得比較快',
        '深色主題的值會自動算出來，不必設計',
        '每個元件都各寫一條深色主題的例外，比較容易控制',
        '元件只用名字，切換主題只換名字指向的值：新的元件兩個主題都有，調整深色主題只改一處',
      ],
      answer: 3,
      explanation: '語意 token 把「用途」和「值」分開：元件寫的是用途（卡片表面、品牌色），主題決定值。新增元件時只要用對名字，兩個主題自動都有；要調整深色主題，只改那一組值。token 不會替你設計深色的值，那仍要依高度、對比與層級挑選；每個元件各寫例外，正是 token 想避免的、容易漏掉的做法。',
    },
    {
      id: 'ui13-q-choice', prompt: '一位讀者的系統偏好是深色，他在島嶼書店的主題選單選了「淺色」。依這一課的做法，他下次打開網站時應該是什麼主題？',
      options: [
        '淺色：讀者在網站上的選擇優先，而且被記了下來',
        '深色：系統偏好永遠優先',
        '每次隨機決定',
        '先顯示深色，等頁面最後的指令稿執行完再換成淺色',
      ],
      answer: 0,
      explanation: '預設跟隨系統偏好；讀者在網站上明確選擇時，以他的選擇為準並記下來（例如記在 localStorage），下次打開仍是淺色；選回「跟隨系統」才刪掉紀錄。決定主題的指令稿要放在 `<head>` 裡、在畫面出現之前執行，才不會先閃一下另一個主題再換過來。',
    },
    {
      id: 'ui13-q-check', prompt: '這一課的檢查為什麼是按下頁面上的「深色模式」、量 `data-theme="dark"` 的畫面，而不是量 `prefers-color-scheme: dark` 的畫面？',
      options: [
        '瀏覽器已經不支援 `prefers-color-scheme`',
        '深色模式只能用 `data-theme` 寫',
        '檢查沒有辦法改變瀏覽器的系統偏好；用 `data-theme` 做的主題，可以在檢查裡切換並量到兩個主題',
        '系統偏好只影響圖片，不影響文字',
      ],
      answer: 2,
      explanation: '`prefers-color-scheme` 是瀏覽器普遍支援的媒體特徵，也是預設主題的來源；但它讀的是使用者的系統設定，檢查無法在頁面裡改變它。島嶼書店把最後的結果寫成 `data-theme`，頁面上的按鈕可以切換它，檢查就能在同一個頁面量到淺色與深色。只用媒體查詢的網站，要在開發者工具裡模擬偏好再看一次。',
    },
    {
      id: 'ui13-q-surface', prompt: '島嶼書店深色主題的頁面、卡片與對話框，哪一組值符合本課「越高的表面越亮」的規範？',
      options: [
        '頁面 #262e3a、卡片 #1c222b、對話框 #12161c',
        '頁面、卡片、對話框都是 #000000，只靠陰影區分',
        '頁面 #12161c、卡片 #1c222b、對話框 #262e3a',
        '頁面 #12161c、卡片 #ffffff、對話框 #ffffff',
      ],
      answer: 2,
      explanation: '本課的規範是頁面最暗、卡片亮一階、對話框再亮一階：#12161c、#1c222b、#262e3a 的相對亮度約 0.008、0.016、0.027。第一組剛好相反，像反轉的結果；全部純黑時，深色的陰影在深色頁面上幾乎看不見；白色的卡片已經不是深色主題，淺色文字放上去也讀不到。這是本課的規範（B），也有設計系統用邊框或外框表示深色主題的高度。',
    },
    {
      id: 'ui13-q-black', prompt: '關於深色主題避開純黑（#000000）的底與純白（#ffffff）的字，下面哪一句最正確？',
      options: [
        '這是設計指引：純白字在純黑底上對比最大，有些讀者會覺得筆畫像暈開、讀久了較累，純黑也沒有往下的空間表示高度；也有產品刻意提供純黑的選項',
        '這是 WCAG 的標準：21:1 超過上限，不能通過 AA',
        '純黑與純白的對比太低，文字讀不清楚',
        '只要不用純黑，任何深灰配淺灰都一定達到 AA',
      ],
      answer: 0,
      explanation: 'WCAG 只規定對比的下限，21:1 當然通過 AA 與 AAA，所以這不是標準的問題。避開純黑純白是設計指引（C）：理由是長時間閱讀的舒適與表示高度的空間，因人、因產品而異，也有產品為了 OLED 螢幕或最強的對比提供純黑主題。反過來，不用純黑也不保證達標，每一種文字仍要各自確認至少 4.5:1。',
    },
    {
      id: 'ui13-q-aa', prompt: '深色主題的卡片是 #1c222b。下面哪一種文字達到 WCAG 1.4.3 的 AA？',
      options: [
        '14px 的出版資訊，顏色 #5b6472（2.67:1）',
        '16px 的連結，品牌藍 #1e5bb8（2.47:1）',
        '24px 的標題，顏色 #5b6472（2.67:1）',
        '14px 的出版資訊，顏色 #a7b0bd（7.30:1）',
      ],
      answer: 3,
      explanation: '1.4.3 的 AA 要求一般文字至少 4.5:1，大型文字（24px 以上，或約 18.66px 以上的粗體）至少 3:1。#a7b0bd 有 7.30:1，達到。#5b6472 是淺色主題的次要灰，在深色卡片上只剩 2.67:1：14px 的一般文字不夠，24px 的標題適用 3:1 也還差一點。品牌藍 #1e5bb8 在白色上有 6.47:1，放到深色卡片上只有 2.47:1，要換成深色主題的品牌藍。',
    },
    {
      id: 'ui13-q-brand', prompt: '品牌藍 #1e5bb8 在深色卡片上只有 2.47:1。依本課的規範，哪一個做法最合適？',
      options: [
        '改用 #66a6ff（彩度 100%、明度 70%）：越鮮豔越能代表品牌',
        '改用 #90add5（彩度約 45%、明度 70%），按鈕上的字改成深色 #12161c',
        '維持 #1e5bb8，把連結與按鈕的字放大到 24px',
        '改用和品牌無關的綠色 #4caf50，因為綠色在深色上比較亮',
      ],
      answer: 1,
      explanation: '本課的深色規範是色相留在品牌藍的 205°–225°，彩度 25%–55%、明度 60%–80%：#90add5 在卡片上有 6.94:1，又不刺眼；它變亮之後白字只剩 2.30:1，所以按鈕上的字改用 #12161c（7.88:1）。#66a6ff 對比夠，但彩度 100% 在深色上刺眼；維持 #1e5bb8 時，24px 的字也只有 2.47:1，不到大型文字的 3:1；換成綠色就不再是品牌色，還會和成功的語意色混淆。',
    },
  ],
  webCode: {
    modes: ['intermediate', 'advanced'],
    examples: [tokens, preference, elevation, pureBlack, brand],
    exercises: [exDarkText, exSurfaces, exBrand, exHierarchy],
  },
};
