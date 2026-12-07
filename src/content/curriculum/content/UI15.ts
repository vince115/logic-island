import type { LessonContent } from '../schema';
import { designExample, designExercise } from '@/lib/webcode/controls';
import type { WebControl } from '@/lib/webcode/lesson';

/*
 * UI15 the ui-design island's capstone (UI-3): one screen of the made-up 島嶼書店, the book page of 《海風與燈塔》
 * (header, cover, the book's introduction with a 新書通知 form, and a purchase box with three editions), evaluated and
 * then redesigned in five stages, each a panel exercise (W18) whose page holds the earlier stages' reference results as
 * fixed CSS or tokens: 1 evaluate and fix five problems (hierarchy, grouping, spacing, contrast, the missing focus
 * outline; intermediate), 2 the grid and the spacing scale at 1280 and 360 px (UI05, UI04; intermediate, `resize`),
 * 3 the type scale, line height, measure and a Chinese font stack ending in a generic family (UI06, UI07; intermediate,
 * W18b keyword control), 4 semantic tokens and a dark theme switched by `data-theme` with a `click` (UI09, UI10, UI13;
 * advanced), 5 hover, pressed and keyboard focus forced with W17 `state`, the focus outline's 3:1 in both themes and an
 * error field that differs by more than colour (UI12; advanced). Each example is a finished slice of another page of the
 * same shop. The optional case-analysis part (CA1) is the checkable design statement: a classify of the evaluation's
 * findings into the three categories and a matrix 「改動 × 原則」 over the changes of the five stages.
 * Categories: A = WCAG 1.4.3, 1.4.11, 2.4.7 (AA) and 1.4.1 (A), cited with criterion and level; B = this lesson's rules
 * (the spacing and type scales, the grid, line height and measure ranges, the font stack, the semantic success hue, the
 * 2px and 3:1 focus outline); C = guidance (hierarchy, grouping, distinguishable states, a raised surface in dark mode).
 * The page's dark tokens are written on `:root[data-theme="dark"]`, more specific than the panel's `:root`, so a token
 * control sets the light value (or a raw `--dark-*` value) and the dark mapping still applies.
 */

/** A page of the bookshop: its own styles first, then style.css (the panel's CSS applies last), then any script. */
const page = (title: string, style: string, body: string, script = '') => `<!DOCTYPE html>
<html lang="zh-Hant">
<head>
  <title>${title}｜島嶼書店</title>
  <style>
${style}
  </style>
  <link rel="stylesheet" href="style.css">
</head>
<body>
${body}${script}
</body>
</html>`;

const SANS = '"PingFang TC", "Microsoft JhengHei", "Noto Sans TC"';
const STACK = `${SANS}, sans-serif`;
/** The theme switch: sets data-theme on <html> and says whether dark mode is on (aria-pressed). */
const THEME_SCRIPT = `
  <script>
    const theme = document.querySelector('#theme');
    theme.addEventListener('click', () => {
      const dark = document.documentElement.dataset.theme !== 'dark';
      document.documentElement.dataset.theme = dark ? 'dark' : 'light';
      theme.setAttribute('aria-pressed', String(dark));
    });
  </script>`;
const THEME_BUTTON = '<button class="theme" id="theme" type="button" aria-pressed="false">深色模式</button>';

const color = (id: string, label: string, selector: string, property: string): WebControl => ({ id, label, target: { selector, property }, input: 'color' });
const token = (id: string, label: string, variable: `--${string}`): WebControl => ({ id, label, target: { variable }, input: 'color' });

// ---- the book page, as it stands at the start of each stage ---------------------------------------------------------
type Stage = 1 | 2 | 3 | 4 | 5;
/** The colors the page wrote by hand before stage 4 turned them into tokens (the stock green is still the old one). */
const HEX = {
  bg: '#ffffff', surface: '#f4f6f9', text: '#1d2b42', muted: '#4a5568', border: '#4a5568', line: '#d5dbe3', primary: '#1e5bb8',
  'on-primary': '#ffffff', success: '#43a047', cover: '#cfe3f5', 'focus-color': '#174a96',
} as const;

/** The page's own CSS at the start of a stage: the earlier stages' reference results are written in. */
function bookStyle(s: Stage): string {
  const v = (name: keyof typeof HEX) => (s >= 4 ? `var(--${name})` : HEX[name]);
  const root = [`--focus-width: ${s === 1 ? 0 : 3}px;`];
  if (s >= 2) root.push(`--margin: ${s === 2 ? 32 : 40}px;`, `--gutter: ${s === 2 ? 20 : 24}px;`, `--margin-narrow: ${s === 2 ? 8 : 16}px;`, `--stack: ${s === 2 ? 20 : 24}px;`);
  if (s >= 3) root.push(`--measure: ${s === 3 ? 48 : 32}em;`);
  if (s >= 4) root.push('--bg: #ffffff;', '--surface: #f4f6f9;', '--text: #1d2b42;', '--muted: #4a5568;', '--border: #4a5568;', '--line: #d5dbe3;',
    '--primary: #1e5bb8;', '--on-primary: #ffffff;', `--success: ${s === 4 ? '#43a047' : '#2e7d32'};`, '--danger: #b3261e;', '--cover: #cfe3f5;', '--focus-color: #174a96;',
    '--dark-bg: #121820;', `--dark-surface: ${s === 4 ? '#121820' : '#1e2733'};`, `--dark-text: ${s === 4 ? '#1d2b42' : '#e8edf3'};`,
    `--dark-muted: ${s === 4 ? '#4a5568' : '#a8b3c2'};`, `--dark-border: ${s === 4 ? '#4a5568' : '#7d8999'};`, '--dark-focus-color: #174a96;');
  if (s === 5) root.push('--primary-hover: #1e5bb8;', '--primary-press: #1e5bb8;', '--bad-width: 1px;');
  const dark = s < 4 ? '' : `
    :root[data-theme="dark"] {
      --bg: var(--dark-bg); --surface: var(--dark-surface); --text: var(--dark-text); --muted: var(--dark-muted); --border: var(--dark-border);
      --line: #2f3a48; --primary: #8ab4f8; --on-primary: #0f1b2d; --success: #81c995; --danger: #f2b8b5; --cover: #2b3d55;
      --focus-color: var(--dark-focus-color);${s === 5 ? ' --primary-hover: #aecbfa; --primary-press: #c6dafc;' : ''}
    }`;
  const layout = s === 1 ? `
    .page { display: flex; align-items: flex-start; gap: 20px; padding: 32px; }
    .cover { flex: none; width: 180px; height: 270px; border-radius: 4px; background: ${v('cover')}; }
    .info { flex: 1 1 0; min-width: 0; }
    .box { flex: none; box-sizing: border-box; width: 340px; padding: 18px; border-radius: 8px; background: ${v('surface')}; }` : `
    .page { display: grid; grid-template-columns: repeat(4, minmax(0, 1fr)); column-gap: 16px; row-gap: var(--stack); align-items: start; padding: 24px var(--margin-narrow) 48px; }
    .cover { grid-column: span 2; aspect-ratio: 2 / 3; border-radius: 4px; background: ${v('cover')}; }
    .info, .box { grid-column: span 4; min-width: 0; }
    .box { box-sizing: border-box; padding: 24px; border-radius: 8px; background: ${v('surface')}; }
    @media (min-width: 600px) {
      .top { padding: 16px var(--margin); }
      .page { grid-template-columns: repeat(12, minmax(0, 1fr)); column-gap: var(--gutter); padding: 32px var(--margin) 48px; }
      .info { grid-column: span 6; }
    }`;
  return `    :root { ${root.join(' ')} }${dark}
    body { margin: 0; font-family: ${s <= 3 ? SANS : STACK}; color: ${v('text')}; background: ${v('bg')}; }
    .top { display: flex; align-items: center; justify-content: space-between; padding: 16px ${s === 1 ? '32px' : 'var(--margin-narrow)'}; border-bottom: 1px solid ${v('line')}; }
    .brand { margin: 0; font-size: 20px; font-weight: 700; line-height: 28px; }
    .theme { padding: 6px 12px; border: 1px solid ${v('border')}; border-radius: 6px; background: transparent; color: ${v('text')}; font: inherit; font-size: 14px; line-height: 20px; cursor: pointer; }${layout}
    .title { margin: 0 0 8px; font-size: ${s === 1 ? 16 : 32}px; font-weight: 700; line-height: 1.25; }
    .author { margin: 0 0 ${s === 1 ? 8 : 24}px; font-size: ${s <= 3 ? 15 : 14}px; line-height: 1.5; color: ${s === 1 ? '#9aa3ae' : v('muted')}; }
    .desc { margin: 0 0 24px; font-size: 16px; line-height: ${s <= 3 ? 1.3 : 1.7};${s >= 3 ? ' max-width: var(--measure);' : ''} }
    .notify { padding: 16px 0 0; border-top: 1px solid ${v('line')}; }
    .notify-title, .box-title { margin: 0 0 12px; font-size: ${s <= 3 ? 18 : 20}px; line-height: 1.4; }
    .label { display: block; margin: 0 0 4px; font-size: 14px; line-height: 20px; }
    .field { display: block; box-sizing: border-box; width: 280px; max-width: 100%; margin: 0 0 16px; padding: 8px; border: 1px solid ${v('border')}; border-radius: 6px; background: ${v('bg')}; color: ${v('text')}; font: inherit; font-size: 16px; line-height: 24px; }${s === 5 ? `
    .field[aria-invalid="true"] { border-color: var(--danger); border-width: var(--bad-width); padding: calc(9px - var(--bad-width)); }
    .alert { margin: 0 0 12px; font-size: 14px; line-height: 20px; color: var(--danger); }` : ''}
    .send, .buy { padding: 8px 16px; border: 0; border-radius: 6px; background-color: ${v('primary')}; color: ${v('on-primary')}; font: inherit; font-size: 16px; line-height: 24px; cursor: pointer; }${s === 5 ? `
    .buy:hover, .send:hover { background-color: var(--primary-hover); }
    .buy:active, .send:active { background-color: var(--primary-press); }` : ''}
    .ed { display: grid; grid-template-columns: 1fr auto; align-items: baseline; column-gap: 12px; row-gap: 8px; padding: 12px 0 16px; border-top: 1px solid ${v('line')}; }
    .fmt { margin: 0; font-size: 16px; font-weight: 700; line-height: 24px; }
    .price { margin: 0; font-size: 16px; line-height: 24px; }
    .buy { grid-column: 1 / -1; justify-self: start; }
    .stock { margin: 4px 0 16px; font-size: 14px; line-height: 20px; color: ${v('success')}; }
    .save { padding: 6px 14px; border: 2px solid ${v('primary')}; border-radius: 6px; background: ${v('bg')}; color: ${v('primary')}; font: inherit; font-size: 16px; line-height: 24px; cursor: pointer; }
    .theme:focus-visible, .field:focus-visible, .send:focus-visible, .buy:focus-visible, .save:focus-visible { outline: var(--focus-width) solid ${v('focus-color')}; outline-offset: 2px; }`;
}

const EDITIONS = [['paper', '紙本書', 'NT$ 360'], ['ebook', '電子書', 'NT$ 280'], ['audio', '有聲書', 'NT$ 320']]
  .map(([id, name, price]) => `      <div class="ed">
        <p class="fmt" id="fmt-${id}">${name}</p>
        <p class="price">${price}</p>
        <button class="buy" id="buy-${id}" type="button" aria-labelledby="buy-${id} fmt-${id}">加入購物車</button>
      </div>`).join('\n');
const DESC = '燈塔看守人的女兒在小島上長大，每天記下海風的方向、潮水的高低與經過的船。父親退休那年，燈塔改成自動運轉，她帶著三十年的筆記離開小島，才在那些數字裡讀出一家人的故事。';

/** The book page at the start of a stage: from stage 4 it has the theme switch; in stage 5 the 新書通知 form has just failed. */
function bookPage(s: Stage): string {
  const failed = s === 5;
  return page('海風與燈塔', bookStyle(s), `  <header class="top">
    <p class="brand">島嶼書店</p>${s >= 4 ? `\n    ${THEME_BUTTON}` : ''}
  </header>
  <main class="page">
    <div class="cover" aria-hidden="true"></div>
    <section class="info">
      <h1 class="title">海風與燈塔</h1>
      <p class="author">林小島　著</p>
      <p class="desc">${DESC}</p>
      <form class="notify" id="notify" novalidate>
        <h2 class="notify-title">新書通知</h2>${failed ? '\n        <p class="alert" role="alert">訂閱沒有完成：請修正標示的欄位。</p>' : ''}
        <label class="label" for="nick">稱呼</label>
        <input class="field" id="nick" name="nick" value="小島">
        <label class="label" for="email">電子郵件</label>
        <input class="field" id="email" name="email" type="email" value="${failed ? 'island@' : 'island@example.com'}"${failed ? ' aria-invalid="true"' : ''}>
        <button class="send" type="submit">訂閱</button>
      </form>
    </section>
    <section class="box" aria-labelledby="box-title">
      <h2 class="box-title" id="box-title">選擇版本</h2>
${EDITIONS}
      <p class="stock">現貨，24 小時內出貨</p>
      <button class="save" id="save" type="button">加入收藏</button>
    </section>
  </main>`, s >= 4 ? THEME_SCRIPT : '');
}

const WIDE = { width: 1280, height: 900 };
/** Every text on the book page (the contrast checks of stage 4 measure each one). */
const TEXTS = '.brand, .theme, .title, .author, .desc, .notify-title, .label, .field, .send, .box-title, .fmt, .price, .stock, .buy, .save';
const SPACING = [4, 8, 12, 16, 24, 32, 48];
const TYPE_SCALE = [14, 16, 20, 24, 32];

// ---- examples: finished slices of other pages of the shop -----------------------------------------------------------
const auditPage = page('書卡的改版前後', `    body { margin: 0; padding: 24px; font-family: ${STACK}; color: #1d2b42; background: #f4f6f9; }
    .pair { display: flex; flex-wrap: wrap; gap: 24px; }
    .card { box-sizing: border-box; width: 260px; padding: 16px; border: 1px solid #d5dbe3; border-radius: 8px; background: #ffffff; }
    .tag { margin: 0 0 12px; font-size: 14px; line-height: 20px; color: #4a5568; }
    .title { margin: 0 0 8px; font-size: 16px; line-height: 1.4; }
    .author { margin: 0 0 8px; font-size: 14px; line-height: 20px; color: #9aa3ae; }
    .desc { margin: 0; font-size: 16px; line-height: 1.6; }
    .after .title { margin-bottom: 4px; font-size: 24px; line-height: 1.3; }`, `  <div class="pair">
    <article class="card before">
      <p class="tag">改版前</p>
      <h2 class="title">潮間帶觀察手記</h2>
      <p class="author">海岸線　著</p>
      <p class="desc">退潮後的兩個小時，岩岸上的每一個水窪都是一座小小的海洋。</p>
    </article>
    <article class="card after">
      <p class="tag">改版後</p>
      <h2 class="title">潮間帶觀察手記</h2>
      <p class="author">海岸線　著</p>
      <p class="desc">退潮後的兩個小時，岩岸上的每一個水窪都是一座小小的海洋。</p>
    </article>
  </div>`);
const cardAudit = designExample({
  id: 'ui15-card-audit', title: '一張書卡的改版前後',
  description: '島嶼書店「本週新書」的書卡，左邊是改版前，右邊是改版後。改版前的書名和簡介一樣大，作者的灰字很淡，三行之間的距離都一樣；改版後的書名放大到 24px，作者改成深一點的灰，書名與作者靠在一起、簡介離得比較遠。兩個控制項只改右邊那一張：移動它們，看看層級與分組什麼時候開始消失。',
  files: { html: auditPage },
  design: {
    mode: 'intermediate',
    controls: [
      color('after-author', '改版後：作者的文字顏色', '.after .author', 'color'),
      { id: 'after-gap', label: '改版後：作者與簡介的距離', target: { selector: '.after .author', property: 'margin-bottom' }, input: 'length', unit: 'px', min: 0, max: 32, step: 2 },
    ],
    initial: { 'after-author': '#4a5568', 'after-gap': 16 },
  },
  observe: [
    { check: 'rank', category: 'C', selectors: ['.after .title', '.after .author, .after .desc'], by: 'font-size', label: '改版後：書名比作者與簡介大，一眼看得出主角（設計指引）' },
    { check: 'grouping', category: 'C', selector: '.after .title, .after .author, .after .desc', groups: [2, 1], factor: 2, label: '改版後：書名與作者是一組，簡介離得比較遠（設計指引）' },
    { check: 'contrast', category: 'A', selector: '.after .author', label: '改版後：作者的灰字在白底上達到 WCAG 1.4.3 的 AA（7.52:1）' },
  ],
});

const eventsPage = page('本月講座', `    body { margin: 0; font-family: ${STACK}; color: #1d2b42; background: #ffffff; }
    .list { display: grid; grid-template-columns: repeat(4, minmax(0, 1fr)); column-gap: 16px; row-gap: 16px; align-items: start; padding: 24px 16px 32px; }
    .heading { grid-column: 1 / -1; margin: 0; font-size: 24px; line-height: 1.3; }
    .event { grid-column: span 4; box-sizing: border-box; padding: 16px; border: 1px solid #d5dbe3; border-radius: 8px; }
    .when { margin: 0 0 4px; font-size: 14px; line-height: 20px; color: #4a5568; }
    .name { margin: 0 0 8px; font-size: 20px; line-height: 1.4; }
    .place { margin: 0; font-size: 16px; line-height: 1.5; }
    @media (min-width: 600px) {
      .list { grid-template-columns: repeat(12, minmax(0, 1fr)); column-gap: var(--gutter); padding: 32px 40px 48px; }
    }`, `  <main class="list">
    <h1 class="heading">本月講座</h1>
${[['週六下午', '燈塔的一百年', '二樓閱覽室'], ['週日上午', '潮間帶的小生物', '港邊的岩岸'], ['週三晚上', '替小島畫一張地圖', '一樓活動區']]
    .map(([when, name, place]) => `    <article class="event">
      <p class="when">${when}</p>
      <h2 class="name">${name}</h2>
      <p class="place">${place}</p>
    </article>`).join('\n')}
  </main>`);
const eventsGrid = designExample({
  id: 'ui15-events-grid', title: '講座頁：兩種寬度，各一組格線',
  description: '島嶼書店的「本月講座」。按預覽上方的 1280 與 360 切換寬度：寬版是 12 欄、邊界 40px、欄間距 24px，三場講座各佔 4 欄，排成一列；窄版是 4 欄、邊界 16px、欄間距 16px，每場講座佔滿 4 欄，由上往下排。控制項是寬版的欄間距 token：改成 20px 或 32px，再看 1280 寬的檢查怎麼說。',
  files: { html: eventsPage },
  design: {
    mode: 'intermediate',
    controls: [{ id: 'gutter', label: '寬版的欄間距（--gutter）', target: { variable: '--gutter' }, input: 'scale', unit: 'px', values: [16, 20, 24, 32] }],
    initial: { gutter: 24 },
  },
  viewport: { width: 1280, height: 720 },
  widths: [1280, 360],
  observe: [
    { do: 'resize', width: 1280 },
    { check: 'align', category: 'B', selector: '.event', edge: 'both', grid: { container: 'body', columns: 12, gutter: 24, margin: 40 }, label: '1280 寬：三場講座各佔 4 欄，兩緣都落在 12 欄的欄線上（本課規範）' },
    { do: 'resize', width: 360 },
    { check: 'align', category: 'B', selector: '.event', edge: 'both', grid: { container: 'body', columns: 4, gutter: 16, margin: 16 }, label: '360 寬：每場講座佔滿 4 欄，兩緣落在 4 欄的欄線上（本課規範）' },
    { check: 'scale', category: 'B', selector: '.list', properties: ['row-gap'], values: SPACING, label: '講座之間的距離 16px 在間距尺度上（本課規範）' },
  ],
});

const reviewPage = page('書評', `    body { margin: 0; font-family: ${STACK}; color: #1d2b42; background: #ffffff; }
    .review { padding: 24px 40px; }
    .headline { margin: 0 0 8px; font-size: 24px; line-height: 1.3; }
    .meta { margin: 0 0 16px; font-size: 14px; line-height: 20px; color: #4a5568; }
    .text { margin: 0; font-size: 16px; line-height: 1.7; max-width: var(--measure); }`, `  <article class="review">
    <h1 class="headline">一座燈塔，三十年的筆記</h1>
    <p class="meta">書評｜島嶼書店編輯部</p>
    <p class="text">這本書的每一章都從一頁筆記開始：日期、風向、潮位，還有一行沒頭沒尾的句子。讀到後來才明白，那些句子是看守人寫給女兒的話。作者沒有替讀者解釋任何事，只是把筆記一頁一頁攤開，讓海風、燈光與一家人的沉默自己說話。適合在睡前慢慢讀，一次一章。</p>
  </article>`);
const reviewType = designExample({
  id: 'ui15-review-type', title: '書評頁：字級、行高與行長',
  description: '島嶼書店的一篇書評。標題 24px、資訊列 14px、內文 16px，都在 14、16、20、24、32 的字級尺度上；內文的行高是字級的 1.7 倍，一行最多 30em，大約 30 個中文字。字體堆疊是三個中文黑體，最後是通用字族 sans-serif。移動兩個控制項，看看行高太鬆或一行太長時，段落讀起來有什麼不同。',
  files: { html: reviewPage },
  design: {
    mode: 'intermediate',
    controls: [
      { id: 'review-leading', label: '內文的行高（字級的倍數）', target: { selector: '.text', property: 'line-height' }, input: 'number', min: 1, max: 2.4, step: 0.1 },
      { id: 'review-measure', label: '內文一行的最大寬度（--measure）', target: { variable: '--measure' }, input: 'length', unit: 'em', min: 20, max: 60, step: 1 },
    ],
    initial: { 'review-leading': 1.7, 'review-measure': 30 },
  },
  observe: [
    { check: 'style', selector: '.text', property: 'font-family', value: 'sans-serif', match: 'includes', label: '字體堆疊以通用字族 sans-serif 收尾（本課規範）' },
    { check: 'scale', category: 'B', selector: '.headline, .meta, .text', properties: ['font-size'], values: TYPE_SCALE, label: '三種字級都在 14、16、20、24、32 的字級尺度上（本課規範）' },
    { check: 'scale', category: 'B', selector: '.text', properties: ['line-height'], per: 'em', min: 1.5, max: 1.8, label: '內文的行高是字級的 1.5 到 1.8 倍（本課規範）' },
    { check: 'scale', category: 'B', selector: '.text', properties: [':width'], per: 'em', min: 20, max: 35, label: '內文一行在 20 到 35em 之間，約 20 到 35 個中文字（本課規範）' },
  ],
});

const memberPage = page('會員卡', `    :root { --bg: #ffffff; --surface: #f4f6f9; --text: #1d2b42; --muted: #4a5568; --border: #4a5568; --dark-surface: #1e2733; }
    :root[data-theme="dark"] { --bg: #121820; --surface: var(--dark-surface); --text: #e8edf3; --muted: #a8b3c2; --border: #7d8999; }
    body { margin: 0; font-family: ${STACK}; color: var(--text); background: var(--bg); }
    .bar { display: flex; align-items: center; justify-content: space-between; padding: 12px 24px; }
    .site { margin: 0; font-size: 20px; font-weight: 700; line-height: 28px; }
    .theme { padding: 6px 12px; border: 1px solid var(--border); border-radius: 6px; background: transparent; color: var(--text); font: inherit; font-size: 14px; line-height: 20px; cursor: pointer; }
    .main { padding: 8px 24px 24px; }
    .card { padding: 24px; border-radius: 8px; background: var(--surface); }
    .name { margin: 0 0 8px; font-size: 20px; line-height: 1.4; }
    .points { margin: 0 0 4px; font-size: 32px; font-weight: 700; line-height: 1.25; }
    .note { margin: 0; font-size: 14px; line-height: 20px; color: var(--muted); }`, `  <header class="bar">
    <p class="site">島嶼書店</p>
    ${THEME_BUTTON}
  </header>
  <main class="main">
    <section class="card">
      <h1 class="name">林小島的會員卡</h1>
      <p class="points">1,280 點</p>
      <p class="note">點數可以折抵運費與講座的報名費。</p>
    </section>
  </main>`, THEME_SCRIPT);
const memberTheme = designExample({
  id: 'ui15-member-theme', title: '會員頁：一組語意 token，兩種主題',
  description: '島嶼書店的會員頁。元件只寫語意 token：文字用 `--text`，次要文字用 `--muted`，卡片用 `--surface`。`:root` 寫淺色的值；按下「深色模式」之後，`<html>` 多了 `data-theme="dark"`，`:root[data-theme="dark"]` 把同一組 token 換成深色的值，元件的 CSS 一行都不用改。控制項是深色主題的卡片底色：把它調得比背景 #121820 還暗，看看卡片的邊界還看不看得出來。',
  files: { html: memberPage },
  design: {
    mode: 'intermediate',
    controls: [token('dark-surface', '深色主題的卡片底色（--dark-surface）', '--dark-surface')],
    initial: { 'dark-surface': '#1e2733' },
  },
  observe: [
    { check: 'contrast', category: 'A', selector: '.site, .theme, .name, .points, .note', every: true, label: '淺色：每一段文字都達到 WCAG 1.4.3 的 AA' },
    { do: 'click', selector: '#theme' },
    { check: 'attr', selector: 'html', name: 'data-theme', value: 'dark', label: '按下「深色模式」之後，`<html>` 的 data-theme 是 dark' },
    { check: 'contrast', category: 'A', selector: '.site, .theme, .name, .points, .note', every: true, label: '深色：每一段文字也都達到 WCAG 1.4.3 的 AA' },
    { check: 'rank', category: 'C', selectors: ['.card', 'body'], by: 'luminance', part: 'background', label: '深色：卡片比頁面背景亮一階，浮在背景上（設計指引）' },
  ],
});

const cartPage = page('結帳', `    :root { --bad-width: 2px; }
    body { margin: 0; padding: 24px; font-family: ${STACK}; color: #1d2b42; background: #ffffff; }
    .heading { margin: 0 0 12px; font-size: 24px; line-height: 1.3; }
    .alert { margin: 0 0 12px; font-size: 14px; line-height: 20px; color: #b3261e; }
    .label { display: block; margin: 0 0 4px; font-size: 14px; line-height: 20px; }
    .field { display: block; box-sizing: border-box; width: 240px; margin: 0 0 16px; padding: 8px; border: 1px solid #4a5568; border-radius: 6px; background: #ffffff; color: #1d2b42; font: inherit; font-size: 16px; line-height: 24px; }
    .field[aria-invalid="true"] { border-color: #b3261e; border-width: var(--bad-width); padding: calc(9px - var(--bad-width)); }
    .pay { padding: 8px 16px; border: 0; border-radius: 6px; background-color: #1e5bb8; color: #ffffff; font: inherit; font-size: 16px; line-height: 24px; cursor: pointer; }
    .pay:focus-visible { outline: 3px solid #174a96; outline-offset: 2px; }`, `  <form class="cart" id="cart" novalidate>
    <h1 class="heading">結帳</h1>
    <p class="alert" id="coupon-msg" role="alert">還不能付款：優惠碼 ISLAND 已經過期，請換一組，或把優惠碼留空。</p>
    <label class="label" for="phone">手機</label>
    <input class="field" id="phone" name="phone" type="tel" value="0912-345-678">
    <label class="label" for="coupon">優惠碼</label>
    <input class="field" id="coupon" name="coupon" value="ISLAND" aria-invalid="true" aria-describedby="coupon-msg">
    <button class="pay" id="pay" type="button">前往付款</button>
  </form>`);
const cartStates = designExample({
  id: 'ui15-cart-states', title: '結帳頁：滑過、焦點與錯誤的欄位',
  description: '島嶼書店的結帳頁，優惠碼過期了。在預覽上方的狀態切換器替「前往付款」選「滑過」與「鍵盤焦點」：滑過時底色加深；有鍵盤焦點時，按鈕外圍有一圈離它 2px 的深藍外框。優惠碼欄位標成 `aria-invalid="true"`，邊框是 2px 的紅色，上方的訊息說出是哪一欄、錯在哪裡、怎麼改。兩個控制項是滑過的底色與錯誤邊框的粗細。',
  files: { html: cartPage },
  design: {
    mode: 'intermediate',
    controls: [
      color('pay-hover', '前往付款：滑過的底色', '.pay:hover', 'background-color'),
      { id: 'cart-bad', label: '錯誤欄位的邊框粗細（--bad-width）', target: { variable: '--bad-width' }, input: 'scale', unit: 'px', values: [1, 2, 3] },
    ],
    initial: { 'pay-hover': '#174a96', 'cart-bad': 2 },
  },
  observe: [
    { do: 'state', selector: '#pay', state: 'focus-visible' },
    { check: 'contrast', category: 'B', selector: '#pay', part: 'outline', min: 3, label: '鍵盤焦點的外框和白色背景至少 3:1（本課規範，這裡是 8.54:1）' },
    { do: 'state', selector: '#pay', state: 'focus-visible', on: false },
    { do: 'state', selector: '#pay', state: 'hover' },
    { check: 'style', selector: '#pay', property: 'background-color', value: '#174a96', label: '滑過時，「前往付款」的底色加深為 #174a96' },
    { check: 'contrast', category: 'A', selector: '#pay', label: '滑過時，白字仍達到 WCAG 1.4.3 的 AA（8.54:1）' },
    { check: 'distinct', category: 'A', selectors: ['#phone', '#coupon'], nonColor: true, label: '優惠碼欄位和手機欄位的差別不只是顏色（WCAG 1.4.1，A 級）' },
  ],
  states: [{ selector: '#pay', label: '前往付款' }],
});

// ---- stage 1: evaluate and fix five problems -----------------------------------------------------------------------
const S1_RANK = '書名比兩個區塊標題大，標題又比內文大（設計指引）';
const S1_GROUP = '書名與作者是一組，簡介和它們拉開距離（設計指引）';
const S1_SCALE = '價格區塊的內距在 4、8、12、16、24、32、48 的間距尺度上（本課規範）';
const S1_CONTRAST = '書名、作者與簡介的文字都達到 WCAG 1.4.3 的 AA';
const S1_FOCUS = '有鍵盤焦點時，按鈕的外框至少 2px（本課規範）';
const S1_SOLUTION = { 'title-size': 32, 'author-gap': 24, 'box-pad': 24, 'author-color': '#4a5568', 'focus-width': 3 };
const exAudit = designExercise({
  id: 'ui15-x-audit', title: '第一關：評估《海風與燈塔》的書籍頁，修正五個問題',
  statement: '這是島嶼書店《海風與燈塔》改版前的書籍頁（寬 1280px）。先別急著動控制項，從上到下讀一遍，替每個控制項找出它要修的問題：書名和簡介一樣是 16px，看不出主角；書名到作者、作者到簡介都是 8px，看不出哪幾行是一組；價格區塊的內距 18px 不在本課的間距尺度上；作者名稱的灰字 #9aa3ae 太淡；有人嫌焦點外框不好看，把粗細 token `--focus-width` 設成 0，用 Tab 鍵移動時看不出焦點在哪裡。用五個控制項修正這五個問題。產生的 CSS 每一行上方都有註解，寫出它控制的是哪一個元素的哪一個屬性；想看焦點外框，就在預覽上方的狀態切換器替「紙本書的加入購物車」選「鍵盤焦點」。',
  hints: [
    '層級：書名要比「選擇版本」「新書通知」這兩個 18px 的區塊標題還大；試試字級尺度上的 24 或 32px。',
    '分組：書名與作者之間是 8px，作者到簡介的距離要明顯比它大，至少兩倍；價格區塊的內距也從尺度上挑一個值。',
    '對比的檢查訊息會說出量到的比值；焦點外框的粗細至少 2px，3px 在按鈕上更明顯。',
  ],
  explanation: '參考解答：書名 32px，作者到簡介 24px，價格區塊的內距 24px，作者的顏色 #4a5568，焦點外框 3px。書名 32px 比區塊標題的 18px 大，標題又比 16px 的內文大，頁面有了主角與次序；書名到作者 8px、作者到簡介 24px，三倍的差距讓書名與作者自成一組，這兩項是設計指引（C），檢查只確認次序與距離的比例。內距 24px 回到本課的間距尺度，屬於本課規範（B）。作者的灰字 #9aa3ae 在白底上只有 2.55:1，換成 #4a5568 之後是 7.52:1，達到 WCAG 1.4.3 的 AA，這是標準（A）。焦點外框粗細是 0 時，鍵盤使用者看不到焦點，違反的是 2.4.7 焦點可見（AA）；改成 3px 之後，再用本課「至少 2px」的規範（B）檢查。評估時看到的其他問題，例如區塊沒有對齊格線、字級不在尺度上、深色主題沒有整理，留給後面四關處理。',
  fixed: { html: bookPage(1) },
  design: {
    mode: 'intermediate',
    controls: [
      { id: 'title-size', label: '書名的字級', target: { selector: '.title', property: 'font-size' }, input: 'length', unit: 'px', min: 14, max: 40, step: 2 },
      { id: 'author-gap', label: '作者與簡介之間的距離', target: { selector: '.author', property: 'margin-bottom' }, input: 'length', unit: 'px', min: 0, max: 40, step: 2 },
      { id: 'box-pad', label: '價格區塊的內距', target: { selector: '.box', property: 'padding' }, input: 'length', unit: 'px', min: 0, max: 40, step: 2 },
      color('author-color', '作者名稱的文字顏色', '.author', 'color'),
      { id: 'focus-width', label: '焦點外框的粗細（--focus-width）', target: { variable: '--focus-width' }, input: 'scale', unit: 'px', values: [0, 1, 2, 3, 4] },
    ],
    initial: { 'title-size': 16, 'author-gap': 8, 'box-pad': 18, 'author-color': '#9aa3ae', 'focus-width': 0 },
  },
  solution: S1_SOLUTION,
  steps: [
    { check: 'rank', category: 'C', selectors: ['.title', '.box-title, .notify-title', '.author, .desc, .label, .fmt, .price'], by: 'font-size', label: S1_RANK },
    { check: 'grouping', category: 'C', selector: '.title, .author, .desc', groups: [2, 1], factor: 2, label: S1_GROUP },
    { check: 'scale', category: 'B', selector: '.box', properties: ['padding-top', 'padding-right', 'padding-bottom', 'padding-left'], values: SPACING, label: S1_SCALE },
    { check: 'contrast', category: 'A', selector: '.title, .author, .desc', every: true, label: S1_CONTRAST },
    { do: 'state', selector: '#buy-paper', state: 'focus-visible' },
    { check: 'scale', category: 'B', selector: '#buy-paper', properties: ['outline-width'], min: 2, label: S1_FOCUS },
  ],
  mistakes: [
    { state: { ...S1_SOLUTION, 'title-size': 18 }, why: '書名只放大到 18px，和兩個區塊標題一樣大：頁面上有三個一樣大的標題，還是看不出主角。', fails: S1_RANK },
    { state: { ...S1_SOLUTION, 'author-gap': 12 }, why: '作者到簡介 12px，只比書名到作者的 8px 多一點：距離的差別不到兩倍，看起來仍是平均排開的三行。', fails: S1_GROUP },
    { state: { ...S1_SOLUTION, 'box-pad': 20 }, why: '內距 20px 看起來和 24px 差不多，但不在間距尺度上；頁面上的數字越多，越難維持一致的節奏。', fails: S1_SCALE },
    { state: { ...S1_SOLUTION, 'author-color': '#8a94a6' }, why: '作者換成 #8a94a6，比原來深一點，但在白底上只有 3.05:1，仍然不到一般文字的 4.5:1。', fails: S1_CONTRAST },
    { state: { ...S1_SOLUTION, 'focus-width': 1 }, why: '焦點外框只有 1px：看得到，但細得像一條線，在小按鈕上很容易漏看。', fails: S1_FOCUS },
  ],
  viewport: WIDE,
  widths: [1280],
  states: [{ selector: '#buy-paper', label: '紙本書的加入購物車' }],
});

// ---- stage 2: the grid and the spacing scale ------------------------------------------------------------------------
const S2_WIDE = '1280 寬：封面、介紹與價格區塊的兩緣都落在 12 欄的欄線上（本課規範）';
const S2_NARROW = '360 寬：三個區塊的兩緣都落在 4 欄的欄線上（本課規範）';
const S2_STACK = '窄版區塊之間的距離在間距尺度上（本課規範）';
const S2_SOLUTION = { margin: 40, gutter: 24, 'margin-narrow': 16, stack: 24 };
const exGrid = designExercise({
  id: 'ui15-x-grid', title: '第二關：讓三個區塊落在格線上',
  statement: '第一關的結果已經寫進頁面。這一關的頁面改用 CSS Grid 排版：寬度 600px 以上是 12 欄，封面佔 2 欄、介紹佔 6 欄、價格區塊佔 4 欄；更窄時是 4 欄，封面佔 2 欄，介紹與價格區塊各佔滿 4 欄，由上往下排。但四個 token 還留著改版前的數字：寬版的邊界 `--margin` 32px、欄間距 `--gutter` 20px，窄版的邊界 `--margin-narrow` 8px，窄版區塊之間的距離 `--stack` 20px。讓頁面在 1280px 符合本課的 12 欄格線（邊界 40px、欄間距 24px），在 360px 符合 4 欄格線（邊界 16px、欄間距 16px），窄版區塊之間的距離也落在間距尺度上。按預覽上方的 1280 與 360 切換寬度；產生的 CSS 只有 `:root` 裡的四個 token，展開頁面的 HTML，看看哪幾條規則讀了它們。',
  hints: [
    '格線檢查從頁面的左緣量起：先把寬版的邊界與欄間距調成格線的 40 與 24px，再看 1280 寬的訊息還差多少。',
    '窄版的格線是 4 欄、邊界 16px；`--margin-narrow` 同時是頁首與內容的左右邊界。',
    '區塊之間的距離只要在 4、8、12、16、24、32、48 上就通過；和寬版的欄間距一樣用 24px，頁面的節奏比較一致。',
  ],
  explanation: '參考解答：`--margin` 40px、`--gutter` 24px、`--margin-narrow` 16px、`--stack` 24px。1280px 時，內容寬 1280 − 2 × 40 = 1200px，減去 11 個 24px 的欄間距，每欄 78px；封面跨 2 欄（180px），介紹跨 6 欄（588px），價格區塊跨 4 欄（384px），三個區塊的兩緣都落在欄線上。360px 時，每欄是（360 − 2 × 16 − 3 × 16）÷ 4 = 70px。邊界留著 32px 的話，格線整個往左移 8px，第一個區塊的左緣就離欄線 8px；欄間距 20px 則讓每一欄變寬一點，越往右偏得越多。格線、欄數、欄間距與邊界都是本課的規範（B），它們是常見的選擇，不是標準；重點是整個網站用同一組數字，而且寫成 token，改一個值，用到它的地方一起變。',
  fixed: { html: bookPage(2) },
  design: {
    mode: 'intermediate',
    controls: [
      { id: 'margin', label: '寬版的邊界（--margin）', target: { variable: '--margin' }, input: 'scale', unit: 'px', values: [16, 24, 32, 40, 48] },
      { id: 'gutter', label: '寬版的欄間距（--gutter）', target: { variable: '--gutter' }, input: 'scale', unit: 'px', values: [8, 12, 16, 20, 24, 32] },
      { id: 'margin-narrow', label: '窄版的邊界（--margin-narrow）', target: { variable: '--margin-narrow' }, input: 'scale', unit: 'px', values: [8, 12, 16, 24] },
      { id: 'stack', label: '窄版區塊之間的距離（--stack）', target: { variable: '--stack' }, input: 'length', unit: 'px', min: 0, max: 48, step: 2 },
    ],
    initial: { margin: 32, gutter: 20, 'margin-narrow': 8, stack: 20 },
  },
  solution: S2_SOLUTION,
  steps: [
    { do: 'resize', width: 1280 },
    { check: 'align', category: 'B', selector: '.cover, .info, .box', edge: 'both', grid: { container: 'body', columns: 12, gutter: 24, margin: 40 }, label: S2_WIDE },
    { do: 'resize', width: 360 },
    { check: 'align', category: 'B', selector: '.cover, .info, .box', edge: 'both', grid: { container: 'body', columns: 4, gutter: 16, margin: 16 }, label: S2_NARROW },
    { check: 'scale', category: 'B', selector: '.page', properties: ['row-gap'], values: SPACING, label: S2_STACK },
  ],
  mistakes: [
    { state: { ...S2_SOLUTION, margin: 32 }, why: '寬版的邊界留著 32px：整個格線往左移了 8px，三個區塊的邊緣都不在欄線上。', fails: S2_WIDE },
    { state: { ...S2_SOLUTION, gutter: 20 }, why: '欄間距 20px：每一欄變成約 81.67px，比格線的 78px 寬；封面的左緣還對得上，右緣就差了 3.33px，越往右偏得越多。', fails: S2_WIDE },
    { state: { ...S2_SOLUTION, 'margin-narrow': 12 }, why: '窄版的邊界 12px：手機上的內容比格線多出兩側各 4px，邊緣都不在 4 欄的欄線上。', fails: S2_NARROW },
    { state: { ...S2_SOLUTION, stack: 20 }, why: '區塊之間留著 20px：看起來和 24px 差不多，但不在間距尺度上。', fails: S2_STACK },
  ],
  viewport: WIDE,
  widths: [1280, 360],
});

// ---- stage 3: type ------------------------------------------------------------------------------------------------
const S3_GENERIC = '內文的字體堆疊以通用字族 sans-serif 收尾（本課規範）';
const S3_CJK = '內文的字體堆疊先列出中文黑體（本課規範）';
const S3_SCALE = '每一段文字的字級都在 14、16、20、24、32 的字級尺度上（本課規範）';
const S3_LEADING = '簡介的行高是字級的 1.5 到 1.8 倍（本課規範）';
const S3_MEASURE = '簡介一行在 20 到 35em 之間，約 20 到 35 個中文字（本課規範）';
const S3_SOLUTION = { 'body-font': STACK, 'heading-size': 20, 'author-size': 14, 'desc-leading': 1.7, measure: 32 };
const exType = designExercise({
  id: 'ui15-x-type', title: '第三關：字級尺度、行高、行長與字體堆疊',
  statement: '前兩關的結果已經寫進頁面。這一關整理文字：本課的字級尺度是 14、16、20、24、32px，但兩個區塊標題是 18px、作者是 15px；簡介的行高只有字級的 1.3 倍，一行長達 36 個字左右；字體堆疊列了三個中文黑體，最後卻沒有通用字族。用五個控制項調整：字級都回到尺度上，簡介的行高在 1.5 到 1.8 倍之間，一行在 20 到 35 個字之間，字體堆疊先列中文黑體、最後以 sans-serif 收尾。字體堆疊的控制項是一個選單，每個選項都有說明；行長是 token `--measure`，單位 em 跟著簡介的字級。',
  hints: [
    '字級：區塊標題從尺度上挑一個比 16px 大、比書名的 32px 小的值；作者往下挑一階。',
    '行高 1.3 對中文太擠，試試 1.6 或 1.7；行長 32em 大約是一行 32 個字。',
    '字體堆疊的檢查讀的是瀏覽器算出的 font-family，和你的電腦上有沒有這些字體無關。',
  ],
  explanation: '參考解答：字體堆疊選「黑體，最後是 sans-serif」，區塊標題 20px，作者 14px，簡介的行高 1.7，行長 32em。字級回到 14、16、20、24、32 的尺度之後，整頁只用到其中四種，每一種都有自己的角色：書名 32px，區塊標題與站名 20px，內文與元件 16px，說明文字 14px。中文字的筆畫密，行高比英文需要更鬆一點；一行 32 個字左右，眼睛換行時不容易找錯行。1280px 時介紹欄有 588px，也就是 16px 的字 36.75 個，所以要用 `--measure` 限制段落的寬度，而不是讓它填滿整欄。堆疊最後的 sans-serif 保證找不到列出的字體時，仍然用一種黑體，而不是可能是明體的預設字體。這五項都是本課的規範（B）：常見的做法，不是 WCAG 的要求。',
  fixed: { html: bookPage(3) },
  design: {
    mode: 'intermediate',
    controls: [
      { id: 'body-font', label: '內文的字體堆疊', target: { selector: 'body', property: 'font-family' }, input: 'keyword', values: [SANS, STACK, `${SANS}, serif`, 'sans-serif'],
        names: ['黑體，沒有通用字族', '黑體，最後是 sans-serif', '黑體，最後是 serif', '只寫通用字族 sans-serif'] },
      { id: 'heading-size', label: '區塊標題的字級', target: { selector: '.box-title, .notify-title', property: 'font-size' }, input: 'length', unit: 'px', min: 14, max: 28, step: 1 },
      { id: 'author-size', label: '作者的字級', target: { selector: '.author', property: 'font-size' }, input: 'length', unit: 'px', min: 12, max: 20, step: 1 },
      { id: 'desc-leading', label: '簡介的行高（字級的倍數）', target: { selector: '.desc', property: 'line-height' }, input: 'number', min: 1, max: 2.4, step: 0.1 },
      { id: 'measure', label: '簡介一行的最大寬度（--measure）', target: { variable: '--measure' }, input: 'length', unit: 'em', min: 20, max: 60, step: 1 },
    ],
    initial: { 'body-font': SANS, 'heading-size': 18, 'author-size': 15, 'desc-leading': 1.3, measure: 48 },
  },
  solution: S3_SOLUTION,
  steps: [
    { check: 'style', selector: 'body', property: 'font-family', value: 'sans-serif', match: 'includes', label: S3_GENERIC },
    { check: 'style', selector: 'body', property: 'font-family', value: ['pingfang tc', 'microsoft jhenghei', 'noto sans tc'], match: 'includes', label: S3_CJK },
    { check: 'scale', category: 'B', selector: `.brand, ${TEXTS.replace('.brand, .theme, ', '')}`, properties: ['font-size'], values: TYPE_SCALE, label: S3_SCALE },
    { check: 'scale', category: 'B', selector: '.desc', properties: ['line-height'], per: 'em', min: 1.5, max: 1.8, label: S3_LEADING },
    { check: 'scale', category: 'B', selector: '.desc', properties: [':width'], per: 'em', min: 20, max: 35, label: S3_MEASURE },
  ],
  mistakes: [
    { state: { ...S3_SOLUTION, 'body-font': `${SANS}, serif` }, why: '黑體接到 serif：找不到列出的黑體時，內文會變成明體，和原本的設計不一樣。', fails: S3_GENERIC },
    { state: { ...S3_SOLUTION, 'body-font': 'sans-serif' }, why: '只寫通用字族：每個系統用自己預設的黑體，沒有優先使用指定的中文字體。', fails: S3_CJK },
    { state: { ...S3_SOLUTION, 'heading-size': 18 }, why: '區塊標題留在 18px：比內文大，但不在字級尺度上，頁面多出一種只出現兩次的字級。', fails: S3_SCALE },
    { state: { ...S3_SOLUTION, 'desc-leading': 2 }, why: '行高 2 倍太鬆：行與行之間的空白比字還搶眼，段落散成一條一條的線。', fails: S3_LEADING },
    { state: { ...S3_SOLUTION, measure: 40 }, why: '40em 比介紹欄的 588px 還寬，等於沒有限制：一行仍有 36 個字以上。', fails: S3_MEASURE },
  ],
  viewport: WIDE,
  widths: [1280, 360],
});

// ---- stage 4: semantic tokens, contrast and the dark theme -----------------------------------------------------------
const S4_LIGHT = '淺色：每一段文字都達到 WCAG 1.4.3 的 AA';
const S4_HUE = '淺色：「現貨」用成功的綠色，色相在 90 到 150 度之間（本課規範）';
const S4_DARK = '深色：每一段文字都達到 WCAG 1.4.3 的 AA';
const S4_BORDER = '深色：輸入框的邊框和背景至少 3:1（WCAG 1.4.11，AA）';
const S4_SURFACE = '深色：價格區塊比頁面背景亮一階（設計指引）';
const S4_SOLUTION = { success: '#2e7d32', 'dark-surface': '#1e2733', 'dark-text': '#e8edf3', 'dark-muted': '#a8b3c2', 'dark-border': '#7d8999' };
const exColor = designExercise({
  id: 'ui15-x-color', title: '第四關：語意 token、對比與深色主題',
  statement: '前三關的結果已經寫進頁面，所有顏色也整理成了語意 token：元件只寫 `--text`、`--muted`、`--surface`、`--border`、`--success` 這類名字。`:root` 是淺色的值；頁首新增的「深色模式」按鈕會在 `<html>` 加上 `data-theme="dark"`，`:root[data-theme="dark"]` 再把語意 token 對應到 `--dark-text`、`--dark-muted`、`--dark-surface`、`--dark-border` 這幾個深色的值。問題有兩個：淺色的「現貨」用的 `--success` #43a047 太淺；深色主題是先做的半成品，只換了背景，文字、次要文字、邊框還是淺色主題的值，價格區塊也和背景同色。讓兩種主題的文字都達到 WCAG AA，「現貨」仍是綠色，深色的輸入框邊框看得清楚，價格區塊在深色時比背景亮一階。兩種做法都接受：移動五個控制項，或直接修改 CSS（例如自己寫 `:root[data-theme="dark"]` 的規則）；手動改過 CSS 之後，控制項會鎖定。檢查會先量淺色，再按「深色模式」量深色。',
  hints: [
    '先處理淺色：「現貨」的綠色要在價格區塊的淺灰底 #f4f6f9 上達到 4.5:1，往暗的方向調，但不要離開綠色。',
    '深色的文字要亮，次要文字比主要文字暗一點但仍要 4.5:1；輸入框的邊框是元件的邊界，至少 3:1。',
    '深色主題裡，浮起來的表面要比背景亮：價格區塊的底色比 #121820 亮一階就好，太亮反而搶眼。',
  ],
  explanation: '參考解答：`--success` #2e7d32，深色的 `--dark-surface` #1e2733、`--dark-text` #e8edf3、`--dark-muted` #a8b3c2、`--dark-border` #7d8999。「現貨」的綠字在 #f4f6f9 上從 3.05:1 變成 4.73:1。深色時，主要文字在價格區塊 #1e2733 上是 12.80:1，次要文字 7.10:1，輸入框的邊框在 #121820 上 5.02:1；半成品的文字 #1d2b42 在 #121820 上只有 1.25:1。文字的對比是 WCAG 1.4.3（AA），輸入框的邊框是 1.4.11 非文字對比（AA），兩者都是標準（A）。「現貨」要用綠色，是本課語意色的規範（B）：成功、警告、錯誤各有固定的色相，換成紅色雖然對比夠，意思卻錯了。深色主題裡較高的表面比較亮，是設計指引（C）：深色時陰影看不出來，表面的明度就是高度。深色不是把顏色反過來，每一組文字與背景都要重新選、重新量。',
  fixed: { html: bookPage(4) },
  design: {
    mode: 'advanced',
    controls: [
      token('success', '成功的綠色（--success）', '--success'),
      token('dark-surface', '深色：價格區塊的底色（--dark-surface）', '--dark-surface'),
      token('dark-text', '深色：主要文字（--dark-text）', '--dark-text'),
      token('dark-muted', '深色：次要文字（--dark-muted）', '--dark-muted'),
      token('dark-border', '深色：輸入框的邊框（--dark-border）', '--dark-border'),
    ],
    initial: { success: '#43a047', 'dark-surface': '#121820', 'dark-text': '#1d2b42', 'dark-muted': '#4a5568', 'dark-border': '#4a5568' },
  },
  solution: S4_SOLUTION,
  steps: [
    { check: 'contrast', category: 'A', selector: TEXTS, every: true, label: S4_LIGHT },
    { check: 'color', category: 'B', selector: '.stock', hue: [90, 150], label: S4_HUE },
    { do: 'click', selector: '#theme' },
    { check: 'contrast', category: 'A', selector: TEXTS, every: true, label: S4_DARK },
    { check: 'contrast', category: 'A', selector: '.field', part: 'border', every: true, label: S4_BORDER },
    { check: 'rank', category: 'C', selectors: ['.box', 'body'], by: 'luminance', part: 'background', label: S4_SURFACE },
  ],
  mistakes: [
    { state: { ...S4_SOLUTION, success: '#43a047' }, why: '深色都處理好了，淺色的「現貨」卻留著 #43a047：在 #f4f6f9 上只有 3.05:1。', fails: S4_LIGHT },
    { state: { ...S4_SOLUTION, success: '#b3261e' }, why: '把「現貨」換成深紅色 #b3261e：對比夠了（6.03:1），但紅色在這個網站代表錯誤，讀者會以為缺貨。', fails: S4_HUE },
    { state: { ...S4_SOLUTION, 'dark-muted': '#4a5568' }, why: '深色的次要文字留著淺色主題的 #4a5568：在 #121820 上只有 2.37:1，作者名稱幾乎看不見。', fails: S4_DARK },
    { state: { ...S4_SOLUTION, 'dark-border': '#4a5568' }, why: '輸入框的邊框留著 #4a5568：文字都看得清楚，欄位的範圍卻和背景混在一起。', fails: S4_BORDER },
    { state: { ...S4_SOLUTION, 'dark-surface': '#0b0f14' }, why: '價格區塊比背景還暗：像是挖進頁面的洞，而不是浮在上面的區塊。', fails: S4_SURFACE },
  ],
  viewport: WIDE,
  widths: [1280, 360],
});

// ---- stage 5: states ----------------------------------------------------------------------------------------------
const S5_DISTINCT = '三個加入購物車：預設、滑過、按下看得出差別（設計指引）';
const S5_CONTRAST = '每一種狀態的按鈕文字都達到 WCAG 1.4.3 的 AA';
const S5_FOCUS_LIGHT = '淺色：加入收藏的焦點外框和背景至少 3:1（本課規範）';
const S5_FOCUS_DARK = '深色：加入收藏的焦點外框和背景至少 3:1（本課規範）';
const S5_ERROR = '錯誤的欄位和一般欄位的差別不只是顏色（WCAG 1.4.1，A 級）';
const S5_SOLUTION = { 'primary-hover': '#174a96', 'primary-press': '#0f3570', 'focus-color': '#174a96', 'dark-focus': '#8ab4f8', 'bad-width': 2 };
const exStates = designExercise({
  id: 'ui15-x-states', title: '第五關：滑過、按下、焦點與錯誤',
  statement: '前四關的結果已經寫進頁面。這一關的畫面是讀者按下「訂閱」之後：電子郵件少了 @ 後面的部分，欄位標成 `aria-invalid="true"`，表單上方出現「訂閱沒有完成：請修正標示的欄位」。還有三個問題：按鈕的滑過 `--primary-hover` 與按下 `--primary-press` 都和預設的藍色一樣；焦點外框在淺色主題清楚，到了深色主題，`--dark-focus-color` 還是淺色用的深藍；錯誤的欄位只把邊框換成紅色，粗細 `--bad-width` 和其他欄位一樣是 1px。讓三個「加入購物車」的預設、滑過、按下看得出差別，每一種狀態的文字都達到 WCAG AA；「加入收藏」的焦點外框在兩種主題都和背景至少 3:1（外框的 3px 粗細在第一關已經定好）；錯誤欄位和一般欄位的差別不只是顏色。兩種做法都接受：移動控制項，或直接修改 CSS；手動改過 CSS 之後，控制項會鎖定。在預覽上方的狀態切換器，替「電子書的加入購物車」選「滑過」、「有聲書的加入購物車」選「按下」、「加入收藏」選「鍵盤焦點」，再按「深色模式」。',
  hints: [
    '主要按鈕沿著同一個藍色加深：滑過深一級，按下再深一級，白字的對比只會更高。',
    '深色主題的焦點外框畫在深色的價格區塊上，需要一個亮的藍；淺色的 `--focus-color` 不必改，改了反而會讓淺色主題的外框看不清楚。',
    '錯誤欄位：把 `--bad-width` 加粗到 2px，頁面會把內距少減 1px，欄位的大小不變。',
  ],
  explanation: '參考解答：`--primary-hover` #174a96、`--primary-press` #0f3570，白字分別是 8.54:1 與 11.90:1；淺色的 `--focus-color` 維持 #174a96（在價格區塊的 #f4f6f9 上 7.89:1），深色的 `--dark-focus-color` 改成 #8ab4f8（在 #1e2733 上 7.15:1，原本的 #174a96 只有 1.76:1）；`--bad-width` 2px。三種狀態看得出差別是設計指引（C），每一種狀態的文字要重算對比是 WCAG 1.4.3（A）；焦點外框「至少 2px、和背景至少 3:1」是本課的規範（B），參考了 2.4.13（AAA）與 1.4.11（AA），通過它不代表頁面符合 2.4.13。這個頁面上方的訊息沒有說是哪一欄，欄位的樣子是唯一的線索，所以只靠紅色是 1.4.1 使用顏色（A）的問題；加粗邊框之後，分不出紅色的人也找得到出錯的欄位。但訊息仍沒有用文字指出欄位與錯誤，3.3.1 錯誤識別（A）還要求這一點：那要改 HTML 裡的訊息，不是控制項做得到的，設計說明要把它列為交付前還要做的事。',
  fixed: { html: bookPage(5) },
  design: {
    mode: 'advanced',
    controls: [
      token('primary-hover', '主要按鈕：滑過的底色（--primary-hover）', '--primary-hover'),
      token('primary-press', '主要按鈕：按下的底色（--primary-press）', '--primary-press'),
      token('focus-color', '淺色：焦點外框的顏色（--focus-color）', '--focus-color'),
      token('dark-focus', '深色：焦點外框的顏色（--dark-focus-color）', '--dark-focus-color'),
      { id: 'bad-width', label: '錯誤欄位的邊框粗細（--bad-width）', target: { variable: '--bad-width' }, input: 'scale', unit: 'px', values: [1, 2, 3] },
    ],
    initial: { 'primary-hover': '#1e5bb8', 'primary-press': '#1e5bb8', 'focus-color': '#174a96', 'dark-focus': '#174a96', 'bad-width': 1 },
  },
  solution: S5_SOLUTION,
  steps: [
    { do: 'state', selector: '#buy-ebook', state: 'hover' },
    { do: 'state', selector: '#buy-audio', state: 'active' },
    { check: 'distinct', category: 'C', selectors: ['#buy-paper', '#buy-ebook', '#buy-audio'], label: S5_DISTINCT },
    { check: 'contrast', category: 'A', selector: '.buy', every: true, label: S5_CONTRAST },
    { check: 'distinct', category: 'A', selectors: ['#nick', '#email'], nonColor: true, label: S5_ERROR },
    { do: 'state', selector: '#save', state: 'focus-visible' },
    { check: 'contrast', category: 'B', selector: '#save', part: 'outline', min: 3, label: S5_FOCUS_LIGHT },
    { do: 'click', selector: '#theme' },
    { check: 'contrast', category: 'B', selector: '#save', part: 'outline', min: 3, label: S5_FOCUS_DARK },
  ],
  mistakes: [
    { state: { ...S5_SOLUTION, 'primary-press': '#1e5bb8' }, why: '只做了滑過：按下時和預設一樣，觸控螢幕沒有滑過，手指按下去看不到任何回應。', fails: S5_DISTINCT },
    { state: { ...S5_SOLUTION, 'primary-hover': '#4f8ff7' }, why: '滑過時改成較亮的 #4f8ff7，想讓按鈕「亮起來」：白字只剩 3.17:1，低於一般文字的 4.5:1。', fails: S5_CONTRAST },
    { state: { ...S5_SOLUTION, 'bad-width': 1 }, why: '錯誤欄位只有顏色不同：上方的訊息沒有說是哪一欄，分不出紅色與灰色的人找不到要改的欄位。', fails: S5_ERROR },
    { state: { ...S5_SOLUTION, 'focus-color': '#8ab4f8' }, why: '把淺色的焦點顏色也換成亮藍 #8ab4f8：深色主題好了，淺色主題的外框在 #f4f6f9 上卻只剩 1.94:1。', fails: S5_FOCUS_LIGHT },
    { state: { ...S5_SOLUTION, 'dark-focus': '#174a96' }, why: '深色主題沿用淺色的深藍 #174a96：在 #1e2733 的價格區塊上只有 1.76:1，鍵盤使用者在深色模式下找不到焦點。', fails: S5_FOCUS_DARK },
  ],
  viewport: WIDE,
  widths: [1280, 360],
  states: [
    { selector: '#buy-paper', label: '紙本書的加入購物車' }, { selector: '#buy-ebook', label: '電子書的加入購物車' },
    { selector: '#buy-audio', label: '有聲書的加入購物車' }, { selector: '#save', label: '加入收藏' },
  ],
});

// ---- the † part: the design statement, checkable -------------------------------------------------------------------
const KINDS: Record<string, string> = {
  f1: 'a', f2: 'a', f3: 'a', f4: 'a', f5: 'a', f6: 'b', f7: 'b', f8: 'b', f9: 'b', f10: 'c', f11: 'c', f12: 'c', f13: 'c',
};
const PRINCIPLES: Record<string, string> = {
  'c1|hier': 'x', 'c2|group': 'x', 'c3|group': 'x', 'c4|read': 'x', 'c5|state': 'x', 'c6|grid': 'x', 'c6|group': 'x', 'c7|type': 'x', 'c7|hier': 'x',
  'c8|type': 'x', 'c9|type': 'x', 'c9|read': 'x', 'c10|token': 'x', 'c10|read': 'x', 'c11|state': 'x', 'c12|state': 'x',
};
const without = (cells: Record<string, string>, ...keys: string[]) => Object.fromEntries(Object.entries(cells).filter(([k]) => !keys.includes(k)));
const MUST: [string, string, string][] = [
  ['c1', 'hier', '書名放大是為了層級'], ['c2', 'group', '拉開作者與簡介是為了分組'], ['c3', 'group', '價格區塊的內距屬於分組與間距'],
  ['c4', 'read', '加深作者的顏色是為了對比'], ['c5', 'state', '焦點外框是鍵盤焦點的狀態'], ['c6', 'grid', '格線的改動對應格線與對齊'],
  ['c7', 'type', '字級尺度屬於字體排印'], ['c8', 'type', '字體堆疊屬於字體排印'], ['c10', 'token', '語意色與深色主題對應語意 token 與主題'],
  ['c11', 'state', '滑過、按下與焦點是狀態'], ['c12', 'state', '錯誤欄位的邊框是錯誤狀態'],
];

export const UI15: LessonContent = {
  lessonId: 'UI15',
  motivation: '前面十四堂課，每一課處理一種設計問題：層級、分組、間距、格線、字體、色彩、對比、元件狀態與深色主題。這一課只有一個畫面：島嶼書店《海風與燈塔》的書籍頁。你會先做設計評估（design review），把看到的問題連同證據記下來，分成標準、本課規範與設計指引三類；再分五關改版：修正最明顯的五個問題、放上格線與間距尺度、整理字體、用語意 token 做出淺色與深色主題、補齊按鈕與欄位的狀態；最後寫一份設計說明（design rationale），讓每一項改動都說得出它依據的原則與證據。中級的關卡用控制項作答，並閱讀產生的 CSS；進階的關卡可以移動控制項，也可以直接修改 CSS。',
  sections: [
    {
      id: 'ui15-plan', title: '專題說明：《海風與燈塔》的書籍頁',
      blocks: [
        { type: 'p', text: '這是 UI 設計島的綜合專題。前面每一課都在一個小頁面上練一件事；這一課把它們用在同一個真實的畫面上：島嶼書店《海風與燈塔》的書籍頁。頁面由上到下是頁首（站名，之後還有「深色模式」按鈕）、書的封面、書的介紹（書名、作者、簡介與「新書通知」的訂閱表單），以及價格區塊（紙本書、電子書、有聲書三個版本各一個「加入購物車」，下面是庫存訊息與「加入收藏」）。寬 1280px 時三塊並排，360px 時由上往下排。' },
        { type: 'p', text: '改版的順序是：設計評估、改版、設計說明。設計評估是先看清楚再動手：把畫面從上到下讀一遍，每看到一個問題，就記下在哪裡、量到什麼數字、屬於哪一類。改版分五關，每一關處理一組相關的問題，也就是「版面與層級」「色彩與字體」與狀態；最後的設計說明把每一項改動對應到它依據的原則，讓別人可以檢查，而不是只能相信。' },
        { type: 'table', head: ['關卡', '完成後的樣子', '用到的課'], rows: [
          ['第一關　評估與修正', '書名是主角，書名與作者是一組，價格區塊的內距在尺度上，作者讀得清楚，按 Tab 看得到焦點', 'UI01 好介面的判準、UI02 視覺層級、UI03 分組、UI04 間距、UI10 對比、UI12 元件狀態'],
          ['第二關　格線與間距', '1280px 是 12 欄、360px 是 4 欄，三個區塊的邊緣都落在欄線上，區塊間距在尺度上', 'UI04 間距與節奏、UI05 版面格線與對齊'],
          ['第三關　字體', '字級只用 14、16、20、24、32；簡介的行高 1.7、一行約 32 個字；中文黑體以 sans-serif 收尾', 'UI06 字體排印、UI07 中文與多語排版'],
          ['第四關　色彩、對比與深色', '顏色都是語意 token；淺色與深色的文字都達到 AA；深色的價格區塊浮在背景上', 'UI08 色彩基礎、UI09 語意色、UI10 對比、UI13 深色模式'],
          ['第五關　狀態', '按鈕有滑過與按下，焦點外框在兩種主題都清楚，錯誤的欄位不只靠紅色', 'UI09 狀態色、UI12 元件狀態'],
        ] },
        { type: 'p', text: '每一關的安排相同：先看島嶼書店另一個頁面怎麼做（範例），再替書籍頁做同一件事（練習）。練習的頁面是累積的：每一關的頁面都已經寫進前面各關參考解答的結果，所以第三關的頁面已經有第二關的格線，第五關的頁面已經有第四關的深色主題。前三關是中級：用控制項作答，產生的 CSS 每一行上方都有註解，說明它控制的是什麼。後兩關是進階：可以移動控制項，也可以直接修改 CSS，兩種做法都接受。不熟 CSS 也能用控制項完成每一關。' },
        { type: 'callout', tone: 'note', title: '三種檢查分類', text: '每一則檢查的訊息開頭會標出分類。【標準】（A）是 WCAG 這類可以客觀量測的要求，這一課用到 1.4.3 對比（最低）、1.4.11 非文字對比、2.4.7 焦點可見（三者都是 AA）與 1.4.1 使用顏色（A）。【本課規範】（B）是這一課為了練習而定的限制，例如間距尺度、字級尺度、12 欄格線與至少 2px 的焦點外框，不是業界一律的規定。【設計指引】（C）是常見做法的提醒，例如層級、分組與狀態要看得出差別，差多少才夠要看情境。' },
        { type: 'p', text: '書籍頁的練習在 1280px 量；第二關以後也在 360px 量，預覽上方有兩個寬度按鈕可以切換。每一關的檢查只量它寫出來的項目：通過一關，代表那幾項符合，不代表整個頁面都沒有問題，這一點在最後一節會再談。' },
      ],
    },
    {
      id: 'ui15-audit', title: '第一關　評估與修正：先列問題，再動手',
      blocks: [
        { type: 'p', text: '設計評估最常見的錯誤是一邊看一邊改：改了顏色，又發現字太小，再改字級，結果每一次改動都沒有理由，也不知道哪些問題還沒處理。比較好的做法是先完整讀一遍，用幾個固定的問題當清單：哪裡是主角（層級）？哪些內容是一組（分組）？距離有沒有規則（間距）？文字讀得清楚嗎（對比）？元件在每一種狀態下都有回應嗎（狀態）？' },
        { type: 'p', text: '每找到一個問題，記下三件事：在哪裡、證據是什麼、屬於哪一類。證據最好是量得到的數字，例如「作者的灰字 #9aa3ae 在白底上 2.55:1」，而不是「作者有點淡」。分類決定它有多硬：標準（A）是不能妥協的底線；本課規範（B）是團隊約定的一致性；設計指引（C）要依情境判斷。處理順序通常是先修標準，再修影響範圍大的，最後才是細節。' },
        { type: 'table', head: ['問題', '證據', '分類', '第一關怎麼檢查'], rows: [
          ['書名和簡介一樣大', '書名 16px，區塊標題 18px，簡介 16px', '設計指引（C）', '`rank`：書名 > 區塊標題 > 內文'],
          ['看不出哪幾行是一組', '書名到作者、作者到簡介都是 8px', '設計指引（C）', '`grouping`：組與組之間至少是組內距離的 2 倍'],
          ['價格區塊的內距沒有規則', '18px，不在 4、8、12、16、24、32、48 上', '本課規範（B）', '`scale`：內距在間距尺度上'],
          ['作者名稱太淡', '#9aa3ae 在白底上 2.55:1，一般文字要 4.5:1', '標準（A）：WCAG 1.4.3（AA）', '`contrast`：書名、作者與簡介都達到 AA'],
          ['看不到鍵盤焦點', '焦點外框的粗細 token 是 0', '標準（A）：WCAG 2.4.7（AA）；粗細至少 2px 是本課規範（B）', '`scale`：強制鍵盤焦點後，外框至少 2px'],
        ] },
        { type: 'example', id: 'ui15-card-audit' },
        { type: 'p', text: '書卡的改版只處理三件事，各對應一個原則：書名從 16px 放大到 24px，是層級；作者的灰字從 #9aa3ae（2.55:1）加深到 #4a5568（7.52:1），是對比；書名到作者縮成 4px、作者到簡介拉開到 16px，是分組。範例的三則檢查分別是設計指引、標準與設計指引；它們確認的是次序與比例，不是「好不好看」。' },
        { type: 'callout', tone: 'warning', title: '先找原因，不要只把數字調到通過', text: '檢查不通過時，很容易只把數字調到剛好過關，例如把作者的灰字調到 4.51:1。這樣能通過，但沒有回答「這行字在畫面上的角色是什麼」。作者是次要資訊，可以比書名淡，但仍是要讀的文字；選一個明顯可讀、又和主要文字有層次的灰，比卡在門檻上可靠，之後換背景或換螢幕時也不會立刻掉到門檻以下。' },
        { type: 'p', text: '第一關的練習就是上表的五個問題，一個控制項對應一個問題。評估時看到的其他問題，例如區塊沒有對齊格線、字級不在尺度上、深色主題沒有整理、按鈕沒有滑過的回應，分別留給後面四關；把它們也記在評估紀錄裡，最後的設計說明才找得到每一項改動的來由。' },
      ],
    },
    {
      id: 'ui15-grid', title: '第二關　格線與間距：讓區塊落在欄線上',
      blocks: [
        { type: 'p', text: '改版前的版面是用彈性盒（Flexbox）排的：封面 180px、價格區塊 340px，介紹填滿剩下的空間，四周的邊界 32px、區塊之間 20px。這些數字各自合理，但彼此沒有關係，換一個寬度就對不齊。這一關把版面放到格線（grid）上：一組欄、欄間距（gutter）與邊界（margin），所有區塊的邊緣都落在欄線上。' },
        { type: 'table', head: ['寬度', '欄數', '欄間距', '邊界', '每欄寬', '三個區塊'], rows: [
          ['1280px', '12', '24px', '40px', '78px', '封面 2 欄、介紹 6 欄、價格區塊 4 欄，排成一列'],
          ['360px', '4', '16px', '16px', '70px', '封面 2 欄；介紹與價格區塊各佔滿 4 欄，由上往下排'],
        ] },
        { type: 'p', text: '每欄的寬度是算出來的：1280px 減去兩側各 40px 的邊界是 1200px，再減去 11 個 24px 的欄間距是 936px，除以 12 欄得 78px。格線的數字是本課的規範（B），延續「版面格線與對齊」那一課；頁面把它們寫成 token：`--margin`、`--gutter`、`--margin-narrow`，以及窄版區塊之間的距離 `--stack`。頁首也用同一個邊界 token，所以站名的左緣和封面對齊。' },
        { type: 'example', id: 'ui15-events-grid' },
        { type: 'p', text: '講座頁和書籍頁用的是同一組格線，只是三場講座各佔 4 欄。格線檢查（`align` 加上 `grid`）從頁面的左緣算出每一條欄線，再看每個區塊的左右兩緣離最近的欄線多遠，容許 1px。間距尺度沿用「間距與節奏」那一課的 4／8 系統：4、8、12、16、24、32、48，同樣是本課的規範（B）。區塊之間、元件內距與文字之間的距離都從這幾個數字挑，頁面的節奏才一致。' },
        { type: 'callout', tone: 'tip', title: '格線是對齊的工具，不是牢籠', text: '不是每個元素都要對齊欄線。標題與段落落在欄的範圍裡就好；按鈕、標籤這類小元件依內容決定寬度。格線管的是大區塊的邊緣，讓一頁之中、頁與頁之間的版面有同一個骨架。' },
      ],
    },
    {
      id: 'ui15-type', title: '第三關　字體：字級尺度、行高、行長與字體堆疊',
      blocks: [
        { type: 'p', text: '版面穩定之後，接著整理文字。字級尺度（type scale）是一組事先挑好的字級，整個網站只用它們：這一課是 14、16、20、24、32px，大約每一階放大 1.25 倍。改版前的頁面有 15px 與 18px 兩個不在尺度上的字級，各自只出現一兩次；字級的種類越多，讀者越難從大小判斷一段文字的角色。' },
        { type: 'table', head: ['字級', '角色', '書籍頁上的元素'], rows: [
          ['32px', '頁面的主角', '書名'],
          ['20px', '區塊標題、站名', '「選擇版本」「新書通知」、島嶼書店'],
          ['16px', '內文與元件', '簡介、版本與價格、輸入框、按鈕'],
          ['14px', '說明文字', '作者、欄位名稱、庫存訊息、「深色模式」'],
        ] },
        { type: 'p', text: '行高（line height）與行長（measure）決定一段文字好不好讀。中文字的筆畫密、每個字一樣寬，內文的行高常用字級的 1.5 到 1.8 倍；一行的長度常用 20 到 35 個字，太短要一直換行，太長眼睛回到下一行的開頭時容易找錯行。中文字大約 1em 寬，所以行長可以用 em 設定：32em 大約是一行 32 個字。這些範圍是本課的規範（B），延續「字體排印：字級、行高、行長」那一課。' },
        { type: 'example', id: 'ui15-review-type' },
        { type: 'p', text: '字體堆疊（font stack）是一份由前往後的候選名單：裝置上有蘋方就用蘋方，沒有就找微軟正黑體，再沒有就找 Noto Sans TC。名單的最後要寫一個通用字族（generic font family），例如 `sans-serif`：它保證找不到列出的字體時，仍然用一種黑體，而不是瀏覽器預設、可能是明體的字體。先列中文字體、最後以同一類的通用字族收尾，是本課延續「中文與多語排版」那一課的規範（B）。這裡的字體名稱只是例子，換成產品有授權的字體，一樣要以通用字族收尾。' },
        { type: 'callout', tone: 'note', title: '用 em 寫行長', text: '行長的 token `--measure` 用 em 寫，它跟著段落自己的字級：簡介是 16px 時，32em 是 512px；之後如果把簡介放大到 18px，一行仍是 32 個字左右，不必另外改寬度。' },
      ],
    },
    {
      id: 'ui15-color', title: '第四關　色彩、對比與深色：用語意 token 換主題',
      blocks: [
        { type: 'p', text: '前三關的顏色都直接寫在規則裡，例如 `.author { color: #4a5568; }`。要做深色主題時，這種寫法得把每一條規則都找出來改一遍。第四關的頁面先把顏色整理成語意 token（semantic token），延續「色彩系統與語意色」那一課：token 的名字說用途，不說顏色，例如 `--text`（主要文字）、`--muted`（次要文字）、`--surface`（浮起來的區塊）、`--border`（元件的邊框）、`--success`（成功）。元件只寫 token；換主題時，只換 token 的值。' },
        { type: 'p', text: '主題用 `<html>` 上的 `data-theme` 屬性切換。`:root` 寫淺色的值；`:root[data-theme="dark"]` 把同一組語意 token 換成深色的值。這個頁面的深色值另外放在 `--dark-text`、`--dark-surface` 這幾個 token 裡，控制項改的就是它們。`:root[data-theme="dark"]` 比 `:root` 更具體，所以深色的對應一定蓋過淺色的值，不論樣式表的先後。' },
        { type: 'table', head: ['語意 token', '淺色', '深色（參考解答）', '量什麼'], rows: [
          ['`--text` 主要文字', '#1d2b42（白底上 14.22:1）', '#e8edf3（#121820 上 15.15:1）', '文字，至少 4.5:1'],
          ['`--muted` 次要文字', '#4a5568（白底上 7.52:1）', '#a8b3c2（#1e2733 上 7.10:1）', '文字，至少 4.5:1'],
          ['`--surface` 價格區塊', '#f4f6f9', '#1e2733，比背景 #121820 亮', '深色時比背景亮'],
          ['`--border` 輸入框的邊框', '#4a5568（白底上 7.52:1）', '#7d8999（#121820 上 5.02:1）', '非文字，至少 3:1'],
          ['`--success` 成功', '#2e7d32（#f4f6f9 上 4.73:1）', '#81c995（#1e2733 上 7.69:1）', '文字，至少 4.5:1；色相是綠色'],
        ] },
        { type: 'example', id: 'ui15-member-theme' },
        { type: 'p', text: '深色主題有一個和淺色不同的習慣：浮起來的表面比較亮。淺色主題用陰影表示高度，深色背景上陰影幾乎看不見，所以卡片、價格區塊這類較高的表面用比背景亮一階的底色，延續「深色模式與主題」那一課。這是設計指引（C）：亮多少沒有標準，太亮反而搶過內容。' },
        { type: 'callout', tone: 'warning', title: '深色不是把顏色反過來', text: '只把背景換成深色、其他 token 照舊，是深色主題最常見的半成品：主要文字 #1d2b42 落在 #121820 上只剩 1.25:1。把每個顏色的明度直接反過來也不行，品牌色與語意色會變得刺眼或混濁。每一組文字與背景、每一條元件的邊框，都要在深色主題裡重新選、重新量，淺色通過不代表深色也通過。' },
        { type: 'p', text: '這一關的檢查分三類：兩種主題的文字對比是 WCAG 1.4.3（AA），深色的輸入框邊框是 1.4.11 非文字對比（AA），都是標準（A）；「現貨」要用綠色是本課語意色的規範（B）；深色的價格區塊比背景亮是設計指引（C）。檢查會先量淺色，再按一下「深色模式」量深色，就像使用者自己切換一樣。' },
      ],
    },
    {
      id: 'ui15-states', title: '第五關　狀態：滑過、按下、焦點與錯誤',
      blocks: [
        { type: 'p', text: '最後一關回到互動，延續「元件狀態」那一課。按鈕至少要有預設、滑過（hover）、按下（pressed，CSS 寫作 `:active`）與鍵盤焦點（keyboard focus）四種樣子；欄位出錯時，要讓人一眼找到是哪一欄。這一課的檢查不會真的移動滑鼠：它先把元素強制成某個狀態，就像在開發者工具裡勾選 `:hover`，再量這個元素本身。' },
        { type: 'list', items: [
          '滑過與按下：沿著同一個色相加深，三種狀態看得出差別是設計指引（C）；每一種狀態都是新的文字與底色配對，要重算對比，這是 WCAG 1.4.3（A）。',
          '鍵盤焦點：外框寫在 `:focus-visible`，粗細至少 2px、和外框旁邊的背景至少 3:1，是本課的規範（B），參考了 2.4.13（AAA）與 1.4.11（AA）；完全看不到焦點則是 2.4.7（AA）的問題。',
          '兩種主題各量一次：同一個焦點顏色在淺色的 #f4f6f9 上清楚，到了深色的 #1e2733 可能看不見，所以焦點顏色也是一個要依主題對應的 token。',
          '錯誤：除了紅色，再加一個不靠顏色的線索，例如加粗邊框、圖示或文字；只靠顏色區分，是 1.4.1 使用顏色（A）的問題。',
        ] },
        { type: 'example', id: 'ui15-cart-states' },
        { type: 'p', text: '結帳頁的錯誤處理是完整的：優惠碼欄位標成 `aria-invalid="true"`，邊框加粗到 2px，上方的訊息用文字說出是哪一欄、錯在哪裡、怎麼改，並用 `aria-describedby` 和欄位連在一起。用文字指出欄位並描述錯誤，是 3.3.1 錯誤識別（A）的要求。第五關的書籍頁則還差一步：上方的訊息只說「請修正標示的欄位」，沒有說是哪一欄，欄位的樣子成了唯一的線索。所以這一關的錯誤檢查標成標準（A）：加粗邊框之後，1.4.1 量到的部分通過；但訊息的文字要改 HTML，控制項做不到，要寫進設計說明。' },
        { type: 'callout', tone: 'warning', title: '只改一個主題的焦點顏色', text: '發現深色主題的焦點外框看不見，最直覺的修法是把 `--focus-color` 換成亮藍。這樣深色主題好了，淺色主題的外框卻只剩 1.94:1。焦點顏色要像文字顏色一樣，依主題各自對應，兩種主題都要量。' },
        { type: 'p', text: '強制的狀態不是真的指標事件：真的按下滑鼠時，按鈕同時會取得焦點，強制的按下不會。檢查確認了每一種狀態的樣子與對比；交付之前，仍要用滑鼠、手指與鍵盤各試一次，也要在兩種主題下各按一遍 Tab。' },
      ],
    },
    {
      id: 'ui15-rationale', title: '設計說明與驗收',
      blocks: [
        { type: 'p', text: '改版做完，最後一件事是寫設計說明。設計說明不是把畫面再描述一次，而是替每一項改動回答三個問題：改了什麼（改前與改後的值）、為什麼（依據哪一個原則）、怎麼知道它成立（量到的數字或通過的檢查，以及它屬於哪一類）。寫得好的設計說明可以被檢查：同事拿著它逐項對照畫面，就知道每個決定的理由，也知道哪些地方還可以討論。' },
        { type: 'example', id: 'ui15-notes' },
        { type: 'p', text: '上面是這次改版的評估紀錄與改動清單。最後兩個練習用它們做出可以檢查的設計說明：第一個把評估時記下的十三個問題分成標準、本課規範與設計指引；第二個把十二項改動對應到七個原則，填成「改動 × 原則」的矩陣。每一項改動至少要對應一個原則，最多標兩個最主要的，每個原則也至少要有一項改動支持；說不出原則的改動，可能只是個人偏好，值得再想一想。' },
        { type: 'table', head: ['這次的檢查量到了', '分類', '這次的檢查量不到'], rows: [
          ['文字的對比（兩種主題、每一種按鈕狀態）', '標準（A）：WCAG 1.4.3', '對比以外的可讀性，例如字體在低解析度螢幕上的樣子'],
          ['深色主題輸入框邊框的對比', '標準（A）：WCAG 1.4.11', '淺色主題與其他元件的每一條邊框'],
          ['錯誤欄位有不靠顏色的差別', '標準（A）：WCAG 1.4.1', '訊息是否用文字指出欄位與錯誤（3.3.1）'],
          ['格線、間距尺度、字級尺度、行高、行長、字體堆疊、焦點外框', '本課規範（B）', '這些數字是否適合每一個產品'],
          ['層級的次序、分組的距離比例、狀態看得出差別、深色表面比背景亮', '設計指引（C）', '差別是否大到使用者真的注意得到'],
        ] },
        { type: 'p', text: '五關的檢查都通過，不代表這個頁面符合 WCAG。檢查只量它寫出來的項目：它不知道螢幕閱讀器怎麼讀這一頁，不知道放大到 200% 時版面會不會壞，也不知道訊息寫得好不好。交付之前，還要只用鍵盤走一遍、在真的手機上看一次、把瀏覽器放大到 200%、用螢幕閱讀器聽一次表單，並把第五關留下的錯誤訊息改好。設計說明裡也要誠實寫出這些：哪些已經量過、哪些還要人工確認。' },
        { type: 'callout', tone: 'tip', title: '用表格寫設計說明', text: '一列一項改動，欄位是「改動」「改前 → 改後」「依據的原則」「證據」「分類」。證據寫數字或檢查的名稱，例如「#4a5568 在白底上 7.52:1，WCAG 1.4.3（AA）」。最後另起一段「交付前還要做」，列出檢查量不到、需要人工確認的事。' },
      ],
    },
  ],
  examples: [],
  exercises: [],
  quiz: [
    {
      id: 'ui15-q1', prompt: '設計評估時發現「作者名稱的灰字 #9aa3ae 在白底上只有 2.55:1」。這一項最適合怎麼記錄？',
      options: [
        '設計指引（C）：灰字淡一點比較有層次，看情況決定要不要改',
        '本課規範（B）：本課規定作者一定要用 #4a5568',
        '標準（A）：WCAG 1.4.3（AA）要求一般文字至少 4.5:1；記下位置、量到的 2.55:1 與準則編號',
        '不必記錄：作者名稱不是頁面最重要的內容',
      ],
      answer: 2,
      explanation: '文字對比有 WCAG 1.4.3（AA）的數值門檻，一般文字至少 4.5:1，所以是標準（A）。評估紀錄要寫證據：位置、量到的數字與準則，之後的改動與設計說明才有依據。次要資訊可以比較淡，但仍要達到門檻；本課也沒有規定只能用哪一個灰。',
    },
    {
      id: 'ui15-q2', prompt: '第二關的檢查說：「第 1 個 .cover 的左緣在 32px，最近的欄線是 40px」。最可能的原因是什麼？',
      options: [
        '寬版的邊界 token `--margin` 還是 32px：整組格線從 40px 開始，頁面的內容卻從 32px 開始',
        '封面的寬度太窄，應該改成 3 欄',
        '1280px 應該改用 8 欄的格線',
        '格線的檢查只能在 360px 使用',
      ],
      answer: 0,
      explanation: '本課 1280px 的格線是 12 欄、欄間距 24px、邊界 40px，第一條欄線在 40px。內容從 32px 開始，表示邊界 token 還是改版前的 32px；把 `--margin` 改成 40px，三個區塊就會一起回到欄線上。封面的欄數與欄數的選擇都和左緣差 8px 無關。',
    },
    {
      id: 'ui15-q3', prompt: '書籍頁的字體寫成 `font-family: "PingFang TC", "Microsoft JhengHei", "Noto Sans TC";`。最需要補上的是什麼？',
      options: [
        '在最前面加上一個英文字體',
        '把三個字體換成一個網路字型',
        '刪掉後面兩個字體，只留第一個',
        '在最後加上通用字族 `sans-serif`，讓找不到這三個字體的裝置仍然用一種黑體',
      ],
      answer: 3,
      explanation: '字體堆疊由前往後找，三個都找不到時，沒有通用字族的堆疊會退回瀏覽器的預設字體，可能是明體，和設計不一致。最後加上同一類的 `sans-serif` 就能避免；只留一個字體反而讓更多裝置找不到。',
    },
    {
      id: 'ui15-q4', prompt: '工程師做深色主題時，只把背景的 token 換成 #121820，其他 token 都沒改。會發生什麼？',
      options: [
        '沒有問題，瀏覽器會自動把文字換成淺色',
        '主要文字 #1d2b42 在 #121820 上只剩 1.25:1；深色主題要逐一重新對應每一個語意 token，並重新量對比',
        '只有連結的顏色需要調整',
        '只要把整頁的顏色反過來就好',
      ],
      answer: 1,
      explanation: '瀏覽器不會替作者的 CSS 換顏色。只換背景，淺色主題的深色文字就落在深色背景上，1.25:1 幾乎看不見。把顏色直接反過來也會讓品牌色與語意色失真；每一組文字、背景與邊框都要在深色主題重新選、重新量。',
    },
    {
      id: 'ui15-q5', prompt: '焦點外框的顏色 #174a96 在淺色主題的價格區塊上是 7.89:1。深色主題沿用同一個顏色，會怎麼樣？',
      options: [
        '一樣清楚，外框的對比和背景無關',
        '在深色的價格區塊 #1e2733 上只有 1.76:1，看不清楚；焦點顏色要依主題各自對應，例如深色用 #8ab4f8（7.15:1）',
        '要把兩種主題的焦點顏色都換成 #8ab4f8',
        '深色主題不需要焦點外框',
      ],
      answer: 1,
      explanation: '對比永遠是兩個顏色的比值，背景換了就要重算。#174a96 在深色表面上只剩 1.76:1；兩種主題都換成 #8ab4f8 的話，淺色主題又只剩 1.94:1。焦點顏色和文字顏色一樣是要依主題對應的 token，深色主題也一定要有看得見的焦點。',
    },
    {
      id: 'ui15-q6', prompt: '表單送出失敗時，上方只寫「請修正標示的欄位」，出錯的欄位只把邊框從灰色換成紅色。下面哪一個說法最正確？',
      options: [
        '沒有問題，紅色是大家都看得懂的錯誤顏色',
        '只是本課的規範，WCAG 沒有相關的要求',
        '這是 2.4.7 焦點可見的問題',
        '顏色是找到欄位的唯一線索，違反 1.4.1 使用顏色（A）；要加上不靠顏色的差別（例如加粗邊框），也要用文字指出欄位與錯誤（3.3.1，A）',
      ],
      answer: 3,
      explanation: '訊息沒有說是哪一欄時，分不出紅色與灰色的人就找不到要改的欄位，這是 1.4.1 的問題，屬於標準（A）。加粗邊框補上了不靠顏色的線索；3.3.1 錯誤識別還要求用文字指出欄位並描述錯誤，這和焦點是否可見無關。',
    },
    {
      id: 'ui15-q7', prompt: '下面哪一段最像一則可以被檢查的設計說明？',
      options: [
        '作者名稱：#9aa3ae → #4a5568。依據：可讀性。證據：在白底上從 2.55:1 變成 7.52:1，WCAG 1.4.3（AA），標準（A）',
        '作者名稱的顏色改得比較好看了',
        '作者名稱改成深灰色，因為設計師比較喜歡',
        '作者名稱改成 #4a5568',
      ],
      answer: 0,
      explanation: '可以檢查的設計說明寫出改了什麼（改前與改後）、依據的原則，以及量得到的證據與分類，別人可以拿著它對照畫面。「比較好看」「設計師喜歡」沒有可以檢查的理由；只寫新的值，看不出為什麼要改。',
    },
    {
      id: 'ui15-q8', prompt: '五關的檢查全部通過了。下面哪一個說法正確？',
      options: [
        '頁面已經符合 WCAG，可以直接上線',
        '只要再請一位設計師看過，就可以宣稱符合 WCAG AA',
        '通過代表檢查量到的項目符合；檢查量不到的部分，例如螢幕閱讀器、放大 200% 與錯誤訊息的文字，還要人工確認',
        '檢查沒有量到的部分都不重要',
      ],
      answer: 2,
      explanation: '每一則檢查只量它寫出來的項目，所以不能說整頁符合 WCAG。螢幕閱讀器怎麼讀、放大之後版面會不會壞、錯誤訊息有沒有用文字指出欄位，都要用人工的方法確認，並寫進設計說明的「交付前還要做」。',
    },
  ],
  visualization: {
    kind: 'challenge-stages', title: '《海風與燈塔》書籍頁的改版：五個關卡',
    stages: [
      {
        title: '評估與修正', concepts: ['UI01', 'UI02', 'UI03', 'UI04', 'UI10', 'UI12'],
        goal: '列出畫面的問題並分類，修正其中五個：書名 32px 成為主角，書名與作者自成一組，價格區塊的內距 24px，作者的灰字 7.52:1，按 Tab 看得到 3px 的焦點外框。',
        detail: '先完整讀一遍再動手，每個問題記下位置、證據與分類。層級與分組是設計指引，內距的尺度與 2px 的外框是本課規範，作者的對比是 WCAG 1.4.3，看不到焦點則違反 2.4.7。',
      },
      {
        title: '格線與間距', concepts: ['UI04', 'UI05'],
        goal: '1280px 用 12 欄、欄間距 24px、邊界 40px 的格線，360px 用 4 欄、欄間距與邊界 16px，封面、介紹與價格區塊的兩緣都落在欄線上。',
        detail: '每欄的寬度由內容寬度、欄間距與邊界算出：1280px 時是 78px，360px 時是 70px。格線與間距寫成 token，頁首與內容共用同一個邊界，區塊之間的距離也從 4、8、12、16、24、32、48 的尺度上挑。',
      },
      {
        title: '字體', concepts: ['UI06', 'UI07'],
        goal: '字級只用 14、16、20、24、32px；簡介的行高是字級的 1.7 倍，一行最多 32em；內文的字體堆疊先列中文黑體，最後是 sans-serif。',
        detail: '字級的種類越少，每一種越有自己的角色。中文內文的行高常用 1.5 到 1.8 倍，一行 20 到 35 個字；行長用 em 寫，跟著段落的字級。堆疊最後的通用字族保證找不到列出的字體時仍是黑體。',
      },
      {
        title: '色彩、對比與深色', concepts: ['UI08', 'UI09', 'UI10', 'UI13'],
        goal: '元件只寫語意 token，data-theme 切換淺色與深色；兩種主題的文字都達到 WCAG AA，「現貨」仍是綠色，深色的輸入框邊框至少 3:1，價格區塊比背景亮一階。',
        detail: '淺色的「現貨」從 #43a047（3.05:1）換成 #2e7d32（4.73:1）。深色主題只換背景的半成品，文字只剩 1.25:1；每個語意 token 都要對應到深色的值並重新量。深色時浮起來的表面比較亮，因為陰影看不出來。',
      },
      {
        title: '狀態', concepts: ['UI09', 'UI12'],
        goal: '三個加入購物車的預設、滑過、按下看得出差別且都達到 AA；加入收藏的焦點外框在兩種主題都至少 3:1；錯誤的欄位用 2px 的邊框，不只靠紅色。',
        detail: '滑過 #174a96、按下 #0f3570，白字 8.54:1 與 11.90:1。焦點顏色依主題對應：淺色 #174a96，深色 #8ab4f8。訊息沒有說是哪一欄時，紅色是唯一的線索，違反 1.4.1；訊息的文字還要依 3.3.1 改寫，寫進設計說明。',
      },
    ],
  },
  webCode: {
    modes: ['intermediate', 'advanced'],
    examples: [cardAudit, eventsGrid, reviewType, memberTheme, cartStates],
    exercises: [exAudit, exGrid, exType, exColor, exStates],
  },
  cases: {
    scenarios: [
      {
        id: 'ui15-notes', title: '《海風與燈塔》書籍頁的評估紀錄與改動清單',
        description: '改版前，設計師把書籍頁從上到下讀了一遍，每看到一個問題就寫一張便條，附上量到的數字（卡片）。五關改版之後，她把所有改動整理成一張清單（表格），準備寫設計說明。',
        cards: [
          { id: 'f1', text: '作者名稱的灰字 #9aa3ae 在白底上只有 2.55:1。' },
          { id: 'f2', text: '焦點外框的粗細被設成 0：用 Tab 鍵移動時，看不出焦點停在哪個按鈕上。' },
          { id: 'f3', text: '表單送出失敗時，上方只寫「請修正標示的欄位」，出錯的欄位只把邊框換成紅色。' },
          { id: 'f4', text: '深色主題的輸入框邊框 #4a5568 在深色背景 #121820 上只有 2.37:1。' },
          { id: 'f5', text: '「現貨」的綠字 #43a047 在價格區塊的淺灰底上只有 3.05:1。' },
          { id: 'f6', text: '價格區塊的內距是 18px，不在本課 4、8、12、16、24、32、48 的間距尺度上。' },
          { id: 'f7', text: '封面、介紹與價格區塊的邊緣沒有落在 12 欄格線的欄線上。' },
          { id: 'f8', text: '區塊標題 18px、作者 15px，不在本課 14、16、20、24、32 的字級尺度上。' },
          { id: 'f9', text: '簡介一行約 36 個字，超過本課 20 到 35 個字的行長。' },
          { id: 'f10', text: '書名和簡介一樣是 16px，看不出哪裡是這一頁的主角。' },
          { id: 'f11', text: '書名到作者、作者到簡介的距離都是 8px，看不出哪幾行是一組。' },
          { id: 'f12', text: '三個「加入購物車」滑過與按下時都沒有任何變化。' },
          { id: 'f13', text: '深色主題裡，價格區塊和頁面背景是同一個顏色，看不出區塊的範圍。' },
        ],
        tables: [
          { id: 'changes', title: '五關的改動清單', head: ['編號', '關卡', '改動', '改版前', '改版後'], rows: [
            ['c1', '第一關', '書名的字級', '16px，和簡介一樣大', '32px'],
            ['c2', '第一關', '作者與簡介之間的距離', '8px，和書名到作者一樣', '24px'],
            ['c3', '第一關', '價格區塊的內距', '18px', '24px'],
            ['c4', '第一關', '作者名稱的顏色', '#9aa3ae（2.55:1）', '#4a5568（7.52:1）'],
            ['c5', '第一關', '鍵盤焦點外框的粗細', '0', '3px'],
            ['c6', '第二關', '格線與區塊間距', '邊界 32px、欄間距 20px；窄版邊界 8px、區塊間距 20px', '12 欄、邊界 40px、欄間距 24px；窄版 4 欄、邊界 16px、區塊間距 24px'],
            ['c7', '第三關', '字級尺度', '區塊標題 18px、作者 15px', '區塊標題 20px、作者 14px，全部落在 14、16、20、24、32'],
            ['c8', '第三關', '字體堆疊', '三個中文黑體，沒有通用字族', '三個中文黑體，最後是 sans-serif'],
            ['c9', '第三關', '簡介的行高與行長', '行高 1.3，一行約 36 個字', '行高 1.7，一行最多 32em'],
            ['c10', '第四關', '語意色與深色主題', '「現貨」#43a047（3.05:1）；深色只換了背景', '「現貨」#2e7d32（4.73:1）；深色的文字、次要文字、邊框與價格區塊各有自己的值'],
            ['c11', '第五關', '按鈕的滑過、按下與深色的焦點外框', '和預設相同；深色焦點 #174a96（1.76:1）', '滑過 #174a96、按下 #0f3570；深色焦點 #8ab4f8（7.15:1）'],
            ['c12', '第五關', '錯誤欄位的邊框', '1px，只換成紅色', '2px'],
          ] },
        ],
      },
    ],
    exercises: [
      {
        id: 'ui15-x-kinds', kind: 'classify', scenario: 'ui15-notes', title: '評估紀錄：標準、本課規範還是設計指引',
        statement: '把評估紀錄的十三張便條分類：它違反的是 WCAG 的標準、這一課的規範，還是設計指引？判斷時問自己：這個問題有沒有 WCAG 的準則與門檻？如果沒有，它是這一課為了一致而定的數字，還是要依情境判斷的常見做法？',
        items: ['f1', 'f2', 'f3', 'f4', 'f5', 'f6', 'f7', 'f8', 'f9', 'f10', 'f11', 'f12', 'f13'],
        categories: [{ id: 'a', label: '標準（A）：WCAG' }, { id: 'b', label: '本課規範（B）' }, { id: 'c', label: '設計指引（C）' }],
        answer: KINDS,
        hints: [
          '標準只有這一課用到的四條：文字對比 1.4.3、非文字對比 1.4.11、焦點可見 2.4.7、使用顏色 1.4.1。便條裡有對比數字、看不到焦點或只靠顏色的，先想想是哪一條。',
          '便條裡寫著「本課」的尺度或範圍，是這一課自己的規範；層級、分組、狀態的差別與深色表面的亮度，沒有固定的門檻，是設計指引。',
          '焦點外框要小心：完全看不到焦點和外框不夠粗是兩回事，前者有 WCAG 的準則。',
        ],
        mistakes: [
          { answer: { ...KINDS, f6: 'a' }, rule: 'classify.category', why: '把間距尺度當成 WCAG 的要求：WCAG 沒有規定內距要用哪些數字，4、8、12、16 這組尺度是這一課（也是許多設計系統）自己的規範。' },
          { answer: { ...KINDS, f10: 'a' }, rule: 'classify.category', why: '書名和簡介一樣大確實不好讀，但 WCAG 沒有規定標題要比內文大多少；層級是設計指引，要依畫面判斷。' },
          { answer: { ...KINDS, f2: 'b' }, rule: 'classify.category', why: '以為焦點外框只是本課的規範：至少 2px 才是本課規範，但粗細是 0 時根本看不到焦點，違反的是 2.4.7 焦點可見（AA）。' },
          { answer: { ...KINDS, f3: 'c' }, rule: 'classify.category', why: '把只用紅色標出錯誤當成風格選擇：訊息沒有說是哪一欄，顏色成了唯一的線索，這是 1.4.1 使用顏色（A）的問題。' },
        ],
        explanation: '標準（A）五張：作者的 2.55:1 與「現貨」的 3.05:1 違反 1.4.3（AA），看不到焦點違反 2.4.7（AA），深色輸入框邊框的 2.37:1 違反 1.4.11（AA），只靠紅色找出錯誤欄位違反 1.4.1（A）。本課規範（B）四張：間距尺度、12 欄格線、字級尺度與行長，都是這一課為了一致而定的數字，換一個產品可以有另一組。設計指引（C）四張：主角不明顯、看不出分組、按鈕沒有狀態的回應、深色的價格區塊和背景同色，都是要依情境判斷差別夠不夠的常見做法。分類決定處理的順序與語氣：標準是底線，規範是團隊約定，指引要說明判斷的理由。',
      },
      {
        id: 'ui15-x-principles', kind: 'matrix', scenario: 'ui15-notes', title: '設計說明：改動 × 原則',
        statement: '依改動清單填出「改動 × 原則」的矩陣：改動依據的原則打 ✓。每一項改動至少說得出一個原則，最多標兩個最主要的；每個原則至少要有一項改動支持。有些改動只有一個答案，有些可以有兩種合理的寫法，檢查只看下面列出的規則。',
        rows: [
          { id: 'c1', label: 'c1 書名的字級' }, { id: 'c2', label: 'c2 作者與簡介之間的距離' }, { id: 'c3', label: 'c3 價格區塊的內距' },
          { id: 'c4', label: 'c4 作者名稱的顏色' }, { id: 'c5', label: 'c5 焦點外框的粗細' }, { id: 'c6', label: 'c6 格線與區塊間距' },
          { id: 'c7', label: 'c7 字級尺度' }, { id: 'c8', label: 'c8 字體堆疊' }, { id: 'c9', label: 'c9 簡介的行高與行長' },
          { id: 'c10', label: 'c10 語意色與深色主題' }, { id: 'c11', label: 'c11 滑過、按下與深色焦點' }, { id: 'c12', label: 'c12 錯誤欄位的邊框' },
        ],
        columns: [
          { id: 'hier', label: '層級與強調' }, { id: 'group', label: '分組與間距' }, { id: 'grid', label: '格線與對齊' }, { id: 'type', label: '字體排印' },
          { id: 'read', label: '對比與可讀性' }, { id: 'token', label: '語意 token 與主題' }, { id: 'state', label: '狀態與回饋' },
        ],
        values: [{ id: 'x', label: '✓' }],
        rules: [
          { rule: 'count', label: '每一項改動至少對應一個原則', per: 'row', value: 'x', min: 1 },
          { rule: 'count', label: '每一項改動最多標兩個最主要的原則', per: 'row', value: 'x', max: 2 },
          { rule: 'count', label: '每個原則至少有一項改動支持', per: 'column', value: 'x', min: 1 },
          ...MUST.map(([row, column, label]) => ({ rule: 'cell' as const, label, row, column, value: 'x', must: true })),
        ],
        reference: PRINCIPLES,
        hints: [
          '先替每一項改動找出最主要的那一個原則：它是為了讓什麼更清楚？再想想有沒有第二個同樣重要的理由。',
          '字級尺度同時影響字體與層級；行高與行長屬於字體排印，也和可讀性有關；「現貨」換色同時是語意色與對比。',
          '焦點外框、滑過與按下、錯誤欄位，都是元件在對使用者的動作或狀況做出回應。',
        ],
        mistakes: [
          { answer: without(PRINCIPLES, 'c3|group'), rule: 'matrix.count', why: '覺得價格區塊的內距只是數字的微調，沒有標任何原則：內距決定區塊裡的內容和邊緣的距離，屬於分組與間距，而且它回到了間距尺度上。' },
          { answer: { ...PRINCIPLES, 'c1|type': 'x', 'c1|read': 'x' }, rule: 'matrix.count', why: '書名放大後，覺得字體、可讀性、層級都改善了，三格都打勾：每一項只標最主要的理由，書名放大是為了讓它成為主角。' },
          { answer: { ...without(PRINCIPLES, 'c5|state'), 'c5|read': 'x' }, rule: 'matrix.cell', why: '把焦點外框當成可讀性的問題：外框不是文字，它回應的是「現在操作的是哪一個元件」，屬於狀態與回饋。' },
        ],
        explanation: '參考矩陣：c1 層級；c2、c3 分組與間距；c4 對比與可讀性；c5、c11、c12 狀態與回饋；c6 格線，也可以加上分組與間距（窄版的區塊間距）；c7 字體排印與層級；c8 字體排印；c9 字體排印與可讀性；c10 語意 token 與對比。每一列都有理由，七個原則也都有改動支持，這就是一份可以被檢查的設計說明的骨架：別人看得出每一項改動為什麼要做，也看得出改版涵蓋了哪些原則。如果某一列怎麼樣都填不出原則，它可能只是個人偏好，值得回頭再討論；如果某個原則整欄空白，可能是評估時漏看了那一類問題。',
      },
    ],
  },
};
