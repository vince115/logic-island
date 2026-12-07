import type { CaseExercise, CaseScenario } from '@/lib/case/types';
import { designExercise } from '@/lib/webcode/controls';
import type { WebControl, WebExample, WebExercise } from '@/lib/webcode/lesson';
import type { LessonContent } from '../schema';

/*
 * IXD07 導覽模式 (IXD-1b). Navigation patterns and "where am I": global and local navigation, breadcrumbs, in-page tabs,
 * and the collapsed navigation of small screens. The running example is 島嶼書店; every page is small and fictional.
 * Pages: the 自然科普 category page (global navigation in the header, local navigation in a side bar, a breadcrumb; the
 * current item marked by more than colour) and a book page's tabs are plain pages (W1 click, W5 role and name, attr,
 * text, count, W16 distinct); the header at 1280 and 360 wide is a plain page at two widths (W7 resize, W9 box, a click
 * on the menu button). Exercises: the header's current item (beginner panel: after a click moves aria-current, the new
 * item differs from the old one by more than colour, A 1.4.1, and every item reads, A 1.4.3), the breadcrumb (intermediate
 * panel: the current page unlike the links, B; the separators quieter than the links, C, yet visible, B; contrast, A;
 * a click on a link going up), and the header's markup (W18c: a native button with aria-expanded and aria-controls,
 * checked after a click and an Enter; aria-current on the link; a name for the second navigation). Case part: cues
 * classified by the question they answer (CA1), and this lesson's decision table of navigation patterns by device,
 * number of top-level items and content depth, queried by a choice (CA2).
 */

// ---- pages ----------------------------------------------------------------------------------------------------------
const CATEGORY_CSS = String.raw`body { margin: 0; font-family: sans-serif; color: #1d2b42; background-color: #f5f7fa; }
.top { display: flex; flex-wrap: wrap; align-items: center; gap: 24px; padding: 12px 16px; background-color: #ffffff; border-bottom: 1px solid #e2e6ec; }
.logo { margin: 0; font-size: 18px; font-weight: 700; }
.global ul, .local ul, .crumbs ol { margin: 0; padding: 0; list-style: none; }
.global ul { display: flex; flex-wrap: wrap; gap: 20px; }
.global a { color: #4a5568; text-decoration-line: none; }
.global [aria-current] { color: #1d2b42; font-weight: 700; text-decoration-line: underline; text-decoration-thickness: 3px; text-underline-offset: 6px; }
.crumbs { padding: 8px 16px; font-size: 14px; }
.crumbs ol, .crumbs li { display: flex; flex-wrap: wrap; align-items: center; gap: 6px; }
.crumbs a { color: #1e5bb8; }
.crumbs .sep { color: #7a8699; }
.layout { display: flex; flex-wrap: wrap; gap: 16px; padding: 0 16px 16px; }
.local { flex: 0 0 180px; padding: 12px 0; background-color: #ffffff; }
.local h2 { margin: 0 0 8px; padding: 0 16px; font-size: 14px; color: #4a5568; }
.local a { display: block; padding: 8px 16px 8px 20px; color: #1e5bb8; text-decoration-line: none; }
.local [aria-current] { padding-left: 16px; border-left: 4px solid #1e5bb8; background-color: #eef3fb; color: #1d2b42; font-weight: 700; }
main { flex: 1 1 240px; padding: 16px; background-color: #ffffff; }
h1 { margin: 0 0 8px; font-size: 20px; }
main p { margin: 0; }`;

const CATEGORY_HTML = String.raw`<header class="top">
  <p class="logo">島嶼書店</p>
  <nav class="global" aria-label="主選單">
    <ul>
      <li><a href="#new">新書</a></li>
      <li><a href="#category" aria-current="true">分類</a></li>
      <li><a href="#events">活動</a></li>
      <li><a href="#member">會員</a></li>
    </ul>
  </nav>
</header>
<nav class="crumbs" aria-label="麵包屑">
  <ol>
    <li><a href="#home">首頁</a><span class="sep" aria-hidden="true">›</span></li>
    <li><a href="#category">分類</a><span class="sep" aria-hidden="true">›</span></li>
    <li><span aria-current="page">自然科普</span></li>
  </ol>
</nav>
<div class="layout">
  <nav class="local" aria-label="分類">
    <h2>分類</h2>
    <ul>
      <li><a href="#literature">文學</a></li>
      <li><a href="#science" aria-current="page">自然科普</a></li>
      <li><a href="#history">歷史</a></li>
      <li><a href="#children">童書</a></li>
    </ul>
  </nav>
  <main>
    <h1>自然科普</h1>
    <p>本週有 12 本自然科普的新書與好評書。</p>
  </main>
</div>`;

const TABS_CSS = String.raw`body { margin: 0; padding: 16px; font-family: sans-serif; color: #1d2b42; background-color: #f5f7fa; }
.book { max-width: 480px; padding: 16px; background-color: #ffffff; }
h1 { margin: 0 0 4px; font-size: 20px; }
.meta { margin: 0 0 12px; color: #4a5568; }
.tabs { display: flex; gap: 4px; border-bottom: 1px solid #c8d0db; }
.tabs [role="tab"] { padding: 8px 16px; border: 0; border-bottom: 3px solid transparent; background-color: #ffffff; color: #4a5568; font-size: 16px; }
.tabs [aria-selected="true"] { border-bottom-color: #1e5bb8; color: #1d2b42; font-weight: 700; }
[role="tabpanel"] h2 { margin: 12px 0 4px; font-size: 16px; }
[role="tabpanel"] p, [role="tabpanel"] ol { margin: 0; }`;

const TABS_HTML = String.raw`<article class="book">
  <h1>潮間帶的一天</h1>
  <p class="meta">自然科普　NT$ 360</p>
  <div class="tabs" role="tablist" aria-label="這本書的資訊">
    <button id="tab-intro" role="tab" type="button" aria-selected="true" aria-controls="panel-intro">簡介</button>
    <button id="tab-toc" role="tab" type="button" aria-selected="false" aria-controls="panel-toc" tabindex="-1">目錄</button>
    <button id="tab-reviews" role="tab" type="button" aria-selected="false" aria-controls="panel-reviews" tabindex="-1">書評</button>
  </div>
  <section id="panel-intro" role="tabpanel" aria-labelledby="tab-intro">
    <h2>簡介</h2>
    <p>跟著一位海洋研究員，從退潮走到漲潮，認識岩岸上的螃蟹、海星與藤壺。</p>
  </section>
  <section id="panel-toc" role="tabpanel" aria-labelledby="tab-toc" hidden>
    <h2>目錄</h2>
    <ol><li>退潮的清晨</li><li>潮池裡的鄰居</li><li>漲潮之前</li></ol>
  </section>
  <section id="panel-reviews" role="tabpanel" aria-labelledby="tab-reviews" hidden>
    <h2>讀者書評</h2>
    <p>帶孩子去海邊之前一起讀，回來又翻了一次。</p>
  </section>
</article>`;

const TABS_JS = String.raw`const tabs = [...document.querySelectorAll('[role="tab"]')];
function select(tab) {
  for (const t of tabs) {
    const on = t === tab;
    t.setAttribute('aria-selected', String(on));
    t.tabIndex = on ? 0 : -1;
    document.getElementById(t.getAttribute('aria-controls')).hidden = !on;
  }
}
for (const tab of tabs) {
  tab.addEventListener('click', () => select(tab));
  tab.addEventListener('keydown', event => {
    if (event.key !== 'ArrowRight' && event.key !== 'ArrowLeft') return;
    const i = tabs.indexOf(tab);
    const next = tabs[(i + (event.key === 'ArrowRight' ? 1 : tabs.length - 1)) % tabs.length];
    select(next);
    next.focus();
  });
}`;

const WIDTHS_CSS = String.raw`body { margin: 0; font-family: sans-serif; color: #1d2b42; background-color: #f5f7fa; }
.top { position: relative; display: flex; align-items: center; justify-content: space-between; gap: 16px; padding: 8px 16px; background-color: #ffffff; border-bottom: 1px solid #e2e6ec; }
.logo { margin: 0; font-size: 18px; font-weight: 700; }
#menu-button { padding: 8px 16px; border: 1px solid #1e5bb8; background-color: #ffffff; color: #1e5bb8; font-size: 16px; line-height: 24px; }
#main-menu { position: absolute; top: 100%; left: 0; right: 0; margin: 0; padding: 8px 16px; list-style: none; background-color: #ffffff; border-bottom: 1px solid #c8d0db; }
#main-menu a { display: block; padding: 8px 0; color: #4a5568; text-decoration-line: none; }
#main-menu [aria-current] { color: #1d2b42; font-weight: 700; text-decoration-line: underline; text-decoration-thickness: 3px; text-underline-offset: 6px; }
.content { padding: 16px; }
h1 { margin: 0 0 8px; font-size: 20px; }
.content p { margin: 0; }
@media (min-width: 700px) {
  #menu-button { display: none; }
  #main-menu { position: static; display: flex; gap: 24px; padding: 0; border-bottom: 0; }
}`;

const WIDTHS_HTML = String.raw`<header class="top">
  <p class="logo">島嶼書店</p>
  <nav aria-label="主選單">
    <button id="menu-button" type="button" aria-expanded="false" aria-controls="main-menu">選單</button>
    <ul id="main-menu" hidden>
      <li><a href="#new">新書</a></li>
      <li><a href="#category" aria-current="page">分類</a></li>
      <li><a href="#ranking">排行榜</a></li>
      <li><a href="#events">活動</a></li>
      <li><a href="#member">會員</a></li>
    </ul>
  </nav>
</header>
<main class="content">
  <h1>所有分類</h1>
  <p>文學、自然科普、歷史、童書，共 1,280 本書。</p>
</main>`;

const WIDTHS_JS = String.raw`const button = document.querySelector('#menu-button');
const menu = document.querySelector('#main-menu');
button.addEventListener('click', () => {
  const open = menu.hidden;
  menu.hidden = !open;
  button.setAttribute('aria-expanded', String(open));
});`;

/** The header of a category page: the panel marks the current item; the page's script moves aria-current on a click. */
const HEADER = String.raw`<!DOCTYPE html>
<html lang="zh-Hant">
<head>
  <title>島嶼書店：分類</title>
  <style>
    body { margin: 0; font-family: sans-serif; color: #1d2b42; background-color: #f5f7fa; }
    .top { display: flex; flex-wrap: wrap; align-items: center; gap: 24px; padding: 12px 16px; background-color: #ffffff; }
    .logo { margin: 0; font-size: 18px; font-weight: 700; }
    .nav ul { display: flex; flex-wrap: wrap; gap: 20px; margin: 0; padding: 0; list-style: none; }
    .nav a { color: #4a5568; font-weight: 400; text-decoration-line: none; }
    .nav a[aria-current] { text-decoration-line: var(--here-line); text-decoration-thickness: 3px; text-underline-offset: 6px; }
    main { padding: 16px; }
    h1 { margin: 0; font-size: 20px; }
  </style>
  <link rel="stylesheet" href="style.css">
</head>
<body>
  <header class="top">
    <p class="logo">島嶼書店</p>
    <nav class="nav" aria-label="主選單">
      <ul>
        <li><a id="nav-new" href="#new">新書</a></li>
        <li><a id="nav-cat" href="#category" aria-current="page">分類</a></li>
        <li><a id="nav-events" href="#events">活動</a></li>
        <li><a id="nav-member" href="#member">會員</a></li>
      </ul>
    </nav>
  </header>
  <main><h1 id="title">分類</h1></main>
  <script>
    const links = document.querySelectorAll('.nav a');
    for (const link of links) {
      link.addEventListener('click', event => {
        event.preventDefault();
        for (const other of links) other.removeAttribute('aria-current');
        link.setAttribute('aria-current', 'page');
        document.querySelector('#title').textContent = link.textContent;
      });
    }
  </script>
</body>
</html>`;

/** A book page's breadcrumb: the panel sets the links, the separators and the current page. */
const CRUMBS = String.raw`<!DOCTYPE html>
<html lang="zh-Hant">
<head>
  <title>島嶼書店：潮間帶的一天</title>
  <style>
    body { margin: 0; padding: 16px; font-family: sans-serif; color: #1d2b42; background-color: #f5f7fa; }
    .page { max-width: 480px; padding: 16px; background-color: #ffffff; }
    .crumbs ol { display: flex; flex-wrap: wrap; align-items: center; gap: 6px; margin: 0 0 12px; padding: 0; list-style: none; font-size: 14px; }
    .crumbs li { display: flex; align-items: center; gap: 6px; }
    .crumbs a { color: #1e5bb8; text-decoration-line: underline; }
    .crumbs [aria-current="page"] { text-decoration-line: var(--here-line); }
    h1 { margin: 0 0 4px; font-size: 20px; }
    .meta { margin: 0; color: #4a5568; }
  </style>
  <link rel="stylesheet" href="style.css">
</head>
<body>
  <article class="page">
    <nav class="crumbs" aria-label="麵包屑">
      <ol>
        <li><a href="#home">首頁</a><span class="sep" aria-hidden="true">›</span></li>
        <li><a href="#category">分類</a><span class="sep" aria-hidden="true">›</span></li>
        <li><a href="#science">自然科普</a><span class="sep" aria-hidden="true">›</span></li>
        <li><span aria-current="page">潮間帶的一天</span></li>
      </ol>
    </nav>
    <h1>潮間帶的一天</h1>
    <p class="meta">自然科普　NT$ 360</p>
  </article>
</body>
</html>`;

/** W18c: a small page's header (menu toggle, main menu) and footer navigation; the learner edits this fragment only. */
const menuPage = (toggle: string, newItem: string, footNav: string) => `<header class="top">
  <p class="logo">島嶼書店</p>
  <nav aria-label="主選單">
    ${toggle}
    <ul id="main-menu" hidden>
      ${newItem}
      <li><a href="#category">分類</a></li>
      <li><a href="#events">活動</a></li>
      <li><a href="#member">會員</a></li>
    </ul>
  </nav>
</header>
<main class="content">
  <h1>新書</h1>
  <p>本週到店的 8 本新書。</p>
</main>
<footer class="foot">
  ${footNav}
    <a href="#about">關於島嶼書店</a>
    <a href="#faq">常見問題</a>
    <a href="#contact">聯絡我們</a>
  </nav>
</footer>`;
const DIV_TOGGLE = '<div id="menu-toggle" class="toggle">選單</div>';
const BUTTON_TOGGLE = '<button id="menu-toggle" class="toggle" type="button" aria-expanded="false" aria-controls="main-menu">選單</button>';
const NEW_PLAIN = '<li><a href="#new">新書</a></li>';
const NEW_CURRENT = '<li><a href="#new" aria-current="page">新書</a></li>';
const FOOT_PLAIN = '<nav id="foot-nav">';
const FOOT_NAMED = '<nav id="foot-nav" aria-label="頁尾">';

const MENU_CSS = String.raw`body { margin: 0; font-family: sans-serif; color: #1d2b42; background-color: #f5f7fa; }
.top { position: relative; display: flex; align-items: center; justify-content: space-between; gap: 16px; padding: 8px 16px; background-color: #ffffff; }
.logo { margin: 0; font-size: 18px; font-weight: 700; }
.toggle { padding: 8px 16px; border: 1px solid #1e5bb8; background-color: #ffffff; color: #1e5bb8; font-size: 16px; line-height: 24px; cursor: pointer; }
#main-menu { position: absolute; top: 100%; left: 0; right: 0; margin: 0; padding: 8px 16px; list-style: none; background-color: #ffffff; border-bottom: 1px solid #c8d0db; }
#main-menu a { display: block; padding: 8px 0; color: #4a5568; text-decoration-line: none; }
#main-menu a[aria-current="page"] { color: #1d2b42; font-weight: 700; text-decoration-line: underline; text-decoration-thickness: 3px; text-underline-offset: 6px; }
.content { padding: 16px; }
h1 { margin: 0 0 8px; font-size: 20px; }
.content p { margin: 0; }
.foot { padding: 16px; font-size: 14px; }
.foot nav { display: flex; flex-wrap: wrap; gap: 16px; }
.foot a { color: #1e5bb8; }
@media (min-width: 700px) {
  .toggle { display: none; }
  #main-menu { position: static; display: flex; gap: 24px; padding: 0; border-bottom: 0; }
}`;

const MENU_JS = String.raw`const toggle = document.querySelector('#menu-toggle');
const menu = document.querySelector('#main-menu');
if (toggle && menu) {
  toggle.addEventListener('click', () => {
    const open = menu.hidden;
    menu.hidden = !open;
    toggle.setAttribute('aria-expanded', String(open));
  });
}`;

// ---- controls -------------------------------------------------------------------------------------------------------
const textColor = (id: string, label: string, selector: string): WebControl => ({ id, label, target: { selector, property: 'color' }, input: 'color' });
const weight = (id: string, label: string, selector: string): WebControl => ({ id, label, target: { selector, property: 'font-weight' }, input: 'weight', values: [400, 700] });
const line = (id: string, label: string, variable: `--${string}`): WebControl => ({ id, label, target: { variable }, input: 'keyword', values: ['underline', 'none'], names: ['有底線', '沒有底線'] });

const headerControls: WebControl[] = [
  textColor('here-text', '目前這一項的文字顏色', '.nav a[aria-current]'),
  weight('here-weight', '目前這一項的字重', '.nav a[aria-current]'),
  line('here-line', '目前這一項的底線（--here-line）', '--here-line'),
  textColor('link-text', '其他項目的文字顏色', '.nav a'),
];
const crumbControls: WebControl[] = [
  textColor('crumb-link', '麵包屑連結的文字顏色', '.crumbs a'),
  textColor('sep-color', '分隔符號的顏色', '.crumbs .sep'),
  textColor('here-text', '目前這一頁的文字顏色', '.crumbs [aria-current="page"]'),
  weight('here-weight', '目前這一頁的字重', '.crumbs [aria-current="page"]'),
  line('here-line', '目前這一頁的底線（--here-line）', '--here-line'),
];

// ---- examples -------------------------------------------------------------------------------------------------------
const category: WebExample = {
  id: 'ixd07-category', title: '分類頁：三種導覽一起回答',
  description: '島嶼書店「自然科普」分類頁。頁首是全域導覽，下面一行是麵包屑，左邊的側欄是「分類」區塊的區域導覽。找一找：哪些地方告訴你現在在哪裡？哪些帶你去別處？哪些帶你回上一層？',
  files: { html: CATEGORY_HTML, css: CATEGORY_CSS },
  observe: [
    { check: 'text', selector: '.global [aria-current="true"]', text: '分類', label: '頁首的全域導覽以 aria-current="true" 標出目前所在的區塊「分類」' },
    { check: 'count', selector: '.crumbs a', count: 2, label: '麵包屑只有 2 個連結（首頁、分類）：最後一項是這一頁，不是連結' },
    { check: 'text', selector: '.crumbs [aria-current="page"]', text: '自然科普', label: '麵包屑的最後一項「自然科普」以 aria-current="page" 標成目前這一頁' },
    { check: 'name', selector: '.local', text: '分類', label: '依本站簡化的名稱規則，側欄這個導覽的名稱是「分類」（來自 aria-label），和頁首的「主選單」分得開；這不是螢幕閱讀器實際的輸出' },
    { check: 'distinct', category: 'A', nonColor: true, selectors: ['.local [aria-current]', '.local a:not([aria-current])'], properties: ['color', 'font-weight', 'border-left-style', 'background-color'], label: '側欄裡目前這一項和其他項目，除了顏色，還有粗體與左邊的色條這些不靠顏色的差別（WCAG 1.4.1）' },
  ],
};

const tabs: WebExample = {
  id: 'ixd07-book-tabs', title: '書籍頁的分頁：簡介、目錄、書評',
  description: '《潮間帶的一天》的書籍頁。「簡介、目錄、書評」是同一本書的三個面向，放在同一頁切換。按「書評」看看：哪些地方變了，哪些沒有變？',
  files: { html: TABS_HTML, css: TABS_CSS, js: TABS_JS },
  observe: [
    { check: 'role', selector: '#tab-intro', role: 'tab', label: '依本站簡化的角色規則，「簡介」是分頁（tab）：它寫了 role="tab"；這不是螢幕閱讀器實際的輸出' },
    { check: 'attr', selector: '#tab-intro', name: 'aria-selected', value: 'true', label: '一開始選的是「簡介」：aria-selected="true"' },
    { do: 'click', selector: '#tab-reviews' },
    { check: 'attr', selector: '#tab-reviews', name: 'aria-selected', value: 'true', label: '按「書評」之後，被選的分頁換成「書評」' },
    { check: 'count', selector: '[role="tabpanel"]:not([hidden])', count: 1, label: '三塊內容一次只顯示一塊' },
    { check: 'text', selector: '[role="tabpanel"]:not([hidden]) h2', text: '讀者書評', label: '顯示的那一塊換成「讀者書評」，仍在同一頁上' },
  ],
};

const twoWidths: WebExample = {
  id: 'ixd07-two-widths', title: '同一個頁首，1280px 與 360px 寬',
  description: '島嶼書店的頁首。寬的螢幕上，五個主要區塊攤開成一列；窄的螢幕上，它們收進「選單」按鈕。用預覽上方的寬度切換比較兩種樣子，在 360px 寬時按「選單」看看。',
  files: { html: WIDTHS_HTML, css: WIDTHS_CSS, js: WIDTHS_JS },
  viewport: { width: 1280, height: 480 },
  widths: [1280, 360],
  observe: [
    { check: 'style', selector: '#main-menu', property: 'display', value: 'flex', label: '1280px 寬時，主選單攤開成一列，看得見全部五個區塊' },
    { check: 'text', selector: '#main-menu [aria-current="page"]', text: '分類', label: '目前所在的「分類」以 aria-current="page" 標出，樣式是粗體加底線' },
    { do: 'resize', width: 360 },
    { check: 'box', selector: '.top', measure: 'height', value: 64, op: 'max', label: '360px 寬時，頁首只剩標誌與「選單」按鈕，高度不超過 64px' },
    { do: 'click', selector: '#menu-button' },
    { check: 'attr', selector: '#menu-button', name: 'aria-expanded', value: 'true', label: '按「選單」，按鈕的 aria-expanded 變成 "true"' },
    { check: 'style', selector: '#main-menu', property: 'display', value: 'block', label: '選單展開成一欄，五個區塊與目前的位置才又看得見' },
  ],
};

// ---- exercises ------------------------------------------------------------------------------------------------------
const MARK_DISTINCT = '目前這一項「活動」和剛離開的「分類」，除了顏色還有不靠顏色的差別（WCAG 1.4.1）';
const MARK_CONTRAST = '導覽的每一項文字都達到 WCAG 1.4.3 的 AA';
const currentMark = designExercise({
  id: 'ixd07-x-current', title: '頁首：標出目前在哪裡',
  statement: '島嶼書店的頁首有「新書、分類、活動、會員」四項，目前這一項由 aria-current="page" 標出，按下另一項時，頁面的指令稿會把 aria-current 移過去。現在目前這一項只是換成亮藍色：和其他項目只差在顏色，而且亮藍在白底上不容易讀。用控制項讓目前這一項除了顏色，還有不靠顏色的差別（WCAG 1.4.1），並讓每一項文字都清楚可讀（WCAG 1.4.3 的 AA）。檢查會先按「活動」，再比較新、舊兩項。只要操作控制項，不需要寫 CSS。',
  hints: [
    '不靠顏色的差別，這個面板給你兩種：字重與底線。至少用一種，兩種一起用更清楚。',
    '亮藍 #5c9dff 在白底上只有 2.72:1。目前這一項換成深色，例如 #1d2b42，字重 700，底線選「有底線」。',
  ],
  explanation: '參考解答把目前這一項改成深藍 #1d2b42（14.22:1）、粗體 700、加上底線，其他項目保留灰色 #4a5568（7.53:1）。目前這一項回答的是「我在哪裡」：粗體與底線是不靠顏色的差別，即使不看顏色，兩項的樣子仍然不同。樣式寫在 `.nav a[aria-current]` 上，所以它跟著 aria-current 走：按下「活動」，指令稿把屬性移過去，標記也跟著移過去，不會留在舊的那一項。這一題的檢查：按下之後 aria-current 在「活動」上，是頁面的事實，沒有分類；新、舊兩項有不靠顏色的差別，量的是 WCAG 1.4.1（A）；每一項文字達到 1.4.3 的 AA（A）。通過只代表這兩項在這一頁成立，不代表頁首在各方面都沒有問題。標記不只一種做法：底線、粗體、色條、底色或一個小圓點都可以，只要不是只有顏色，而且整個網站用同一種。',
  fixed: { html: HEADER },
  design: {
    mode: 'beginner', controls: headerControls,
    initial: { 'here-text': '#5c9dff', 'here-weight': 400, 'here-line': 'none', 'link-text': '#4a5568' },
  },
  solution: { 'here-text': '#1d2b42', 'here-weight': 700, 'here-line': 'underline' },
  steps: [
    { do: 'click', selector: '#nav-events' },
    { check: 'attr', selector: '#nav-events', name: 'aria-current', value: 'page', label: '按「活動」之後，頁面的指令稿把 aria-current="page" 移到「活動」' },
    { check: 'attr', selector: '#nav-cat', name: 'aria-current', match: 'absent', label: '「分類」不再帶著 aria-current' },
    { check: 'distinct', category: 'A', nonColor: true, selectors: ['#nav-events', '#nav-cat'], properties: ['color', 'font-weight', 'text-decoration-line'], label: MARK_DISTINCT },
    { check: 'contrast', category: 'A', selector: '.nav a', every: true, label: MARK_CONTRAST },
  ],
  mistakes: [
    { state: { 'here-text': '#1d2b42' }, fails: MARK_DISTINCT,
      why: '只把目前這一項調成深藍：它和其他項目只差在顏色（深藍與灰），分不清這兩種顏色的人看不出自己在哪一項。' },
    { state: { 'here-weight': 700, 'here-line': 'underline' }, fails: MARK_CONTRAST,
      why: '加上粗體與底線，卻保留亮藍 #5c9dff：它在白底上只有 2.72:1，最該讀清楚的那一項反而最難讀。' },
    { state: { 'here-text': '#1d2b42', 'here-weight': 700, 'here-line': 'underline', 'link-text': '#a0aec0' }, fails: MARK_CONTRAST,
      why: '為了讓目前這一項更突出，把其他項目調成淺灰 #a0aec0（2.26:1）：突出了，其他目的地卻難讀，而「我能去哪裡」的答案就在這些項目裡。' },
  ],
});

const CRUMB_DISTINCT = '目前這一頁和麵包屑的連結，除了顏色還有不靠顏色的差別（沒有底線或粗體）';
const CRUMB_RANK = '分隔符號比連結安靜：和白底的對比比連結低';
const CRUMB_VISIBLE = '分隔符號仍然看得見：和白底的對比至少 3:1（本課的規則）';
const CRUMB_CONTRAST = '麵包屑的連結與目前這一頁的文字都達到 WCAG 1.4.3 的 AA';
const breadcrumb = designExercise({
  id: 'ixd07-x-breadcrumb', title: '麵包屑：目前這一頁與分隔符號',
  statement: '《潮間帶的一天》書籍頁上方的麵包屑是「首頁 › 分類 › 自然科普 › 潮間帶的一天」。前三項是連結，最後一項是目前這一頁（aria-current="page"），不是連結。現在四項都是同一個藍、都有底線，分隔符號 › 也是同一個藍：目前這一頁看起來像一個連結，分隔符號和連結一樣搶眼。用控制項讓目前這一頁和連結有不靠顏色的差別，讓分隔符號比連結安靜、但仍然看得見，並讓文字清楚可讀（WCAG 1.4.3 的 AA）。最後檢查會按「自然科普」，確認它帶你回到上一層。面板產生的 CSS 會標出每一行由哪個控制項產生；只要操作控制項，不需要寫 CSS。',
  hints: [
    '目前這一頁不是連結，就不要長得像連結：拿掉它的底線，改成粗體，文字用深色，例如 #1d2b42。',
    '分隔符號只是排版：用比連結淡、但和白底至少 3:1 的灰，例如 #7a8699（3.69:1）。',
  ],
  explanation: '參考解答讓目前這一頁是深藍 #1d2b42、粗體、沒有底線，連結保留藍色 #1e5bb8 加底線（6.47:1），分隔符號改成灰色 #7a8699（3.69:1）。麵包屑的最後一項回答「我在哪裡」，前面的連結回答「我怎麼回去」：兩者的樣子要分得開：最後一項不是連結，按了只會停在同一頁，就不該長得像連結。分隔符號只是排版，它安靜下來，可以按的連結就是這一行裡最突出的部分；但淡到看不見，路徑就斷成一串不相干的字。這一題的檢查：目前這一頁和連結有不靠顏色的差別，是本課規範（B）；分隔符號比連結安靜，用和白底的對比近似「安靜」，是設計指引（C）；分隔符號至少 3:1 是本課為「仍然看得見」訂下的界線（B），不是 WCAG 對文字的要求；連結與目前這一頁的文字達到 1.4.3 的 AA（A）；按「自然科普」前往 #science 是頁面的事實，沒有分類。分隔符號在標記裡加了 aria-hidden="true"，讓輔助科技略過它；這是頁面本來的 HTML，不是控制項調得到的。',
  fixed: { html: CRUMBS },
  design: {
    mode: 'intermediate', controls: crumbControls,
    initial: { 'crumb-link': '#1e5bb8', 'sep-color': '#1e5bb8', 'here-text': '#1e5bb8', 'here-weight': 400, 'here-line': 'underline' },
  },
  solution: { 'sep-color': '#7a8699', 'here-text': '#1d2b42', 'here-weight': 700, 'here-line': 'none' },
  steps: [
    { check: 'distinct', category: 'B', nonColor: true, selectors: ['.crumbs [aria-current="page"]', '.crumbs a'], properties: ['color', 'font-weight', 'text-decoration-line'], label: CRUMB_DISTINCT },
    { check: 'rank', category: 'C', selectors: ['.crumbs a', '.crumbs .sep'], by: 'contrast', label: CRUMB_RANK },
    { check: 'contrast', category: 'B', selector: '.crumbs .sep', min: 3, every: true, label: CRUMB_VISIBLE },
    { check: 'contrast', category: 'A', selector: '.crumbs a, .crumbs [aria-current="page"]', every: true, label: CRUMB_CONTRAST },
    { do: 'click', selector: '.crumbs a[href="#science"]' },
    { check: 'navigated', href: '#science', label: '按「自然科普」，前往的是上一層的分類頁 #science' },
  ],
  mistakes: [
    { state: { 'sep-color': '#7a8699', 'here-text': '#1d2b42' }, fails: CRUMB_DISTINCT,
      why: '只把目前這一頁調成深色：它還帶著底線、字重也和連結一樣，看起來仍像一個可以按的連結，只是顏色不同。' },
    { state: { 'sep-color': '#d5dbe3', 'here-text': '#1d2b42', 'here-weight': 700, 'here-line': 'none' }, fails: CRUMB_VISIBLE,
      why: '分隔符號調成很淡的 #d5dbe3（1.39:1）：安靜過頭，幾乎看不見，四項連在一起，層級的路徑就不清楚了。' },
    { state: { 'crumb-link': '#6b7280', 'sep-color': '#6b7280', 'here-text': '#1d2b42', 'here-weight': 700, 'here-line': 'none' }, fails: CRUMB_RANK,
      why: '連結與分隔符號都調成同一個灰 #6b7280：都讀得清楚，但分隔符號和連結一樣搶眼，路徑讀起來像一排同樣重要的字。' },
    { state: { 'sep-color': '#7a8699', 'here-text': '#9aa3ae', 'here-weight': 700, 'here-line': 'none' }, fails: CRUMB_CONTRAST,
      why: '用淺灰 #9aa3ae 表示「這一項不能按」：差別有了，但只有 2.55:1，讀不清楚的正是回答「我在哪裡」的那幾個字。' },
  ],
});

const TOGGLE_ROLE = '依本站簡化的角色規則，「選單」是按鈕（button）；這不是螢幕閱讀器實際的輸出';
const TOGGLE_START = '一開始，「選單」以 aria-expanded="false" 說出選單是收起來的';
const TOGGLE_OPEN = '按一下「選單」，aria-expanded 變成 "true"';
const TOGGLE_ENTER = '在「選單」上按 Enter，選單收起，aria-expanded 回到 "false"';
const CURRENT_LINK = '選單裡「新書」的連結標著 aria-current="page"：這一頁就是新書';
const FOOT_NAME = '依本站簡化的名稱規則，頁尾的導覽名稱是「頁尾」，和「主選單」分得開';
const menuMarkup: WebExercise = {
  id: 'ixd07-x-menu-markup', title: '手機版頁首的標記',
  statement: '這是島嶼書店「新書」頁在 360px 寬時的頁首與頁尾。頁首的「選單」是一個加了 click 事件的 `<div>`：滑鼠按得動，但它不是按鈕，也沒有說出選單現在是展開還是收起。選單裡的「新書」就是這一頁，卻沒有標出來；頁尾還有第二個導覽，和頁首的「主選單」沒有分別的名稱。修改 HTML 片段：把「選單」換成原生的按鈕，用 aria-expanded 說出展開與否、用 aria-controls 指向選單；在「新書」的連結標上 aria-current="page"；替頁尾的導覽加上名稱「頁尾」。樣式與指令稿是固定的：指令稿用 `id="menu-toggle"` 找到「選單」，按下時切換選單的 hidden 與 aria-expanded。',
  hints: [
    '把 `<div id="menu-toggle" class="toggle">選單</div>` 換成 `<button id="menu-toggle" class="toggle" type="button" aria-expanded="false" aria-controls="main-menu">選單</button>`，保留 `id`。',
    '`aria-current="page"` 寫在「新書」的 `<a>` 上，不是 `<li>` 上。',
    '頁尾的 `<nav id="foot-nav">` 加上 `aria-label="頁尾"`。',
  ],
  explanation: '參考解答把「選單」換成 `<button type="button" aria-expanded="false" aria-controls="main-menu">`，在「新書」的連結加上 `aria-current="page"`，頁尾的導覽加上 `aria-label="頁尾"`。原生的按鈕本來就有按鈕的角色、能取得焦點，按 Enter 或空白鍵也會啟動；用 `<div>` 加上 role="button" 與 tabindex，角色與焦點補上了，按 Enter 卻沒有反應，要另寫鍵盤事件。能用原生元素就不必用 ARIA 一項一項補，這是選 `<button>` 的理由。aria-expanded 說出選單現在的狀態，由指令稿在每次按下時更新；起始值要寫在標記裡，否則收起時什麼都沒說。aria-current 標的是指向這一頁的連結，寫在 `<li>` 上就不在連結上了。同一頁有兩個導覽時，各給一個名稱，讀到它們的人才分得出哪一個是主選單、哪一個是頁尾。這一題的檢查：角色與名稱是本站簡化的規則（W5，沒有分類），不是螢幕閱讀器實際的輸出；aria-expanded 與 aria-current 是屬性的事實，沒有分類。通過只代表這些標記在這一頁成立。',
  fixed: { css: MENU_CSS, js: MENU_JS },
  starter: { html: menuPage(DIV_TOGGLE, NEW_PLAIN, FOOT_PLAIN) },
  solution: { html: menuPage(BUTTON_TOGGLE, NEW_CURRENT, FOOT_NAMED) },
  viewport: { width: 360, height: 640 },
  widths: [360, 1280],
  steps: [
    { check: 'role', selector: '#menu-toggle', role: 'button', label: TOGGLE_ROLE },
    { check: 'attr', selector: '#menu-toggle', name: 'aria-expanded', value: 'false', label: TOGGLE_START },
    { do: 'click', selector: '#menu-toggle' },
    { check: 'attr', selector: '#menu-toggle', name: 'aria-expanded', value: 'true', label: TOGGLE_OPEN },
    { do: 'key', selector: '#menu-toggle', key: 'Enter' },
    { check: 'attr', selector: '#menu-toggle', name: 'aria-expanded', value: 'false', label: TOGGLE_ENTER },
    { check: 'attr', selector: '#main-menu a[href="#new"]', name: 'aria-current', value: 'page', label: CURRENT_LINK },
    { check: 'name', selector: '#foot-nav', text: '頁尾', label: FOOT_NAME },
  ],
  mistakes: [
    { files: { html: menuPage('<div id="menu-toggle" class="toggle" role="button" tabindex="0" aria-expanded="false" aria-controls="main-menu">選單</div>', NEW_CURRENT, FOOT_NAMED) }, fails: TOGGLE_ENTER,
      why: '保留 `<div>`，加上 role="button"、tabindex 與 aria-expanded：角色、焦點與狀態都補上了，滑鼠也按得動，但在它上面按 Enter 沒有反應。原生的 `<button>` 不必另寫鍵盤事件。' },
    { files: { html: menuPage('<button id="menu-toggle" class="toggle" type="button" aria-controls="main-menu">選單</button>', NEW_CURRENT, FOOT_NAMED) }, fails: TOGGLE_START,
      why: '換成了按鈕，卻沒寫起始的 aria-expanded="false"：指令稿要等第一次按下才寫上這個屬性，在那之前，按鈕沒有說出選單是收起來的。' },
    { files: { html: menuPage(BUTTON_TOGGLE, '<li aria-current="page"><a href="#new">新書</a></li>', FOOT_NAMED) }, fails: CURRENT_LINK,
      why: '把 aria-current="page" 寫在 `<li>` 上：它要標的是指向這一頁的連結，寫在列表項目上，連結本身就沒有標出來，固定的樣式也找不到它。' },
    { files: { html: menuPage(BUTTON_TOGGLE, NEW_CURRENT, '<nav id="foot-nav" aria-label="主選單">') }, fails: FOOT_NAME,
      why: '頁尾的導覽也取名「主選單」：有了名稱，卻和頁首的一樣，兩個導覽還是分不開。名稱要說出它是哪一個導覽。' },
  ],
  design: { mode: 'advanced', edit: 'html' },
};

// ---- case analysis --------------------------------------------------------------------------------------------------
/** CA1 classify: cues on the book page (desktop and phone) by the question they answer. */
const cues: CaseScenario = {
  id: 'ixd07-cues', title: '書籍頁上的導覽線索',
  description: '設計小組走查島嶼書店《潮間帶的一天》的書籍頁（桌機版與手機版），記下頁面上幫讀者回答導覽問題的線索。頁面是示意的。',
  cards: [
    { id: 'c-crumb-link', text: '麵包屑裡的「自然科普」連結' },
    { id: 'c-title', text: '頁面上方的大標題「潮間帶的一天」' },
    { id: 'c-related', text: '書籍頁下方的「同一位作者的其他書」' },
    { id: 'c-global', text: '頁首的「分類」加了粗體與底線，其他項目沒有' },
    { id: 'c-logo', text: '左上角的島嶼書店標誌，按了回到首頁' },
    { id: 'c-header', text: '頁首的「新書、活動、會員」三個連結' },
    { id: 'c-crumb-end', text: '麵包屑的最後一項「潮間帶的一天」，不是連結' },
    { id: 'c-mobile-back', text: '手機版頁面左上角的「‹ 自然科普」' },
    { id: 'c-tag', text: '書上的標籤「海洋」「親子共讀」，按了列出同一個標籤的書' },
    { id: 'c-tab', text: '被選的分頁「書評」是粗體，底下有一條線' },
  ],
};
const CUES_ANSWER: Record<string, string> = {
  'c-crumb-link': 'back', 'c-title': 'here', 'c-related': 'go', 'c-global': 'here', 'c-logo': 'back',
  'c-header': 'go', 'c-crumb-end': 'here', 'c-mobile-back': 'back', 'c-tag': 'go', 'c-tab': 'here',
};

/** CA2: this lesson's decision table (a teaching model, not an industry rule). */
const patterns: CaseScenario = {
  id: 'ixd07-patterns', title: '選擇導覽模式（本課的決策表）',
  description: '島嶼書店的設計小組為每一個網站或畫面選導覽模式時，先回答三個問題：給哪一種裝置用、最上層有幾個項目、內容是一層還是底下還有好幾層，再查下面的決策表。這張表是本課整理的教學模型，不是業界規定，5 項也只是為了好查表訂下的界線。小組的原則是：能攤開就攤開，放不下才收起來。桌機的寬度夠，5 項以內放在頁首；底下還有好幾層，就在每個區塊加上側欄；超過 5 項，改用直向排列的側欄。手機上，只有一層、項目不多，用底部分頁列，讓目的地一直看得見；有好幾層或項目太多，收進選單按鈕，展開後列出更多項目與下一層。',
  decisionTables: [{
    id: 'patterns', title: '選擇導覽模式（本課的決策表）',
    conditions: [
      { id: 'device', label: '裝置', values: ['桌機', '手機'] },
      { id: 'items', label: '頂層項目數', values: ['5 項以內', '6 項以上'] },
      { id: 'depth', label: '內容規模（底下有沒有更多層）', values: ['一層', '多層'] },
    ],
    actions: [
      { id: 'top', label: '頂部導覽' }, { id: 'side', label: '側欄' },
      { id: 'bottom', label: '底部分頁列' }, { id: 'menu', label: '選單按鈕' },
    ],
    rules: [
      { id: 'R1', when: { device: '桌機', items: '5 項以內', depth: '一層' }, then: ['top'] },
      { id: 'R2', when: { device: '桌機', items: '5 項以內', depth: '多層' }, then: ['top', 'side'] },
      { id: 'R3', when: { device: '桌機', items: '6 項以上' }, then: ['side'] },
      { id: 'R4', when: { device: '手機', items: '5 項以內', depth: '一層' }, then: ['bottom'] },
      { id: 'R5', when: { device: '手機', items: '5 項以內', depth: '多層' }, then: ['menu'] },
      { id: 'R6', when: { device: '手機', items: '6 項以上' }, then: ['menu'] },
    ],
  }],
};

const cuesExercise: CaseExercise = {
  id: 'ixd07-x-cues', kind: 'classify', scenario: 'ixd07-cues', title: '在哪裡、去哪裡、怎麼回去',
  statement: '依本課的三個導覽問題，把設計小組記下的每一個線索，歸到它最直接回答的那一個：我在哪裡、我能去哪裡，或我怎麼回去。',
  items: cues.cards!.map(c => c.id),
  categories: [{ id: 'here', label: '我在哪裡' }, { id: 'go', label: '我能去哪裡' }, { id: 'back', label: '我怎麼回去' }],
  answer: CUES_ANSWER,
  hints: [
    '先看卡片描述的是一個標記，還是一個可以按的東西：標記說的是現在的位置，連結說的是可以去的地方。',
    '可以按的線索再分一次：帶你往上一層或回首頁的，是「怎麼回去」；帶你去旁邊或別的區塊的，是「能去哪裡」。',
  ],
  explanation: '我在哪裡：大標題、頁首「分類」的粗體與底線、麵包屑不是連結的最後一項、被選分頁的標記，四張卡片描述的都是目前位置的標記。我能去哪裡：同一位作者的其他書、頁首的其他連結、書上的標籤，都帶讀者去旁邊或別的區塊。我怎麼回去：麵包屑的「自然科普」、標誌回首頁、手機版的「‹ 自然科普」，都往上一層或回到起點。這是本課的分法，有些線索同時回答兩個問題：麵包屑的「自然科普」連結也說出這本書在哪一類；頁首的「分類」本身也是一個可以去的連結，但卡片描述的是加在它上面的標記。歸類時選卡片最直接描述的那一個，檢查導覽時，就知道三個問題是不是都有人回答。',
  mistakes: [
    { answer: { ...CUES_ANSWER, 'c-global': 'go' }, rule: 'classify.category', why: '「分類」是頁首的一個連結，看起來像「能去哪裡」；但這張卡片描述的是加在它上面的粗體與底線，那個標記說的是「你現在在分類這個區塊」。' },
    { answer: { ...CUES_ANSWER, 'c-crumb-end': 'back' }, rule: 'classify.category', why: '它在麵包屑裡，但最後一項不是連結，按了也不會去任何地方：它說的是這一頁本身，回答「我在哪裡」。' },
    { answer: { ...CUES_ANSWER, 'c-tab': 'go' }, rule: 'classify.category', why: '分頁可以按，但這張卡片描述的是被選的那一個的標記：粗體與底線說的是「現在顯示的是書評」。' },
  ],
};

const patternExercise: CaseExercise = {
  id: 'ixd07-x-pattern', kind: 'choice', scenario: 'ixd07-patterns', title: '門市小幫手：選一種導覽模式',
  statement: '依本課的決策表選導覽模式。情況：島嶼書店要替門市店員做一個手機網頁「門市小幫手」，只有四個畫面：查庫存、調貨、預約取書、今日訂單。每個畫面都只有一層，沒有再往下的頁面；店員一整天在這四個畫面之間切換。先判斷這個情況在三個條件上的值，再查表。',
  query: { query: 'rule', table: 'patterns', when: { device: '手機', items: '5 項以內', depth: '一層' } },
  options: [
    { value: 'top', label: '頂部導覽' },
    { value: 'side', label: '側欄' },
    { value: 'bottom', label: '底部分頁列' },
    { value: 'menu', label: '選單按鈕' },
  ],
  hints: [
    '三個條件各是什麼：給哪一種裝置用？最上層有幾個畫面？畫面底下還有沒有更多層？',
    '小組的原則是能攤開就攤開：四個目的地在手機上放得下嗎？',
  ],
  explanation: '裝置是手機、頂層 4 項（5 項以內）、每個畫面只有一層，落在 R4：底部分頁列。四個目的地一直看得見，被選的那一項同時標出「現在在哪個畫面」，店員切換只要按一下，不必先打開選單。其他合理的選擇：如果畫面之後會增加到六、七個，或某些畫面底下長出好幾層，選單按鈕比較容易擴充；如果店員多半用橫放的平板，頂部導覽或側欄也說得通。決策表給的是起點，不是唯一的答案。',
  mistakes: [
    { answer: { choice: '3' }, rule: 'choice.wrong', why: '以為手機一律把導覽收進選單按鈕；但只有四個畫面、都只有一層，放得下。收起來之後，店員每次切換都要先打開選單，也看不見自己在哪個畫面。' },
    { answer: { choice: '0' }, rule: 'choice.wrong', why: '照桌機的做法放在頁首：在本課的決策表裡，頂部導覽是桌機的選項，這一題的裝置是手機。先決定三個條件的值，再查表。' },
  ],
};

// ---- the lesson -----------------------------------------------------------------------------------------------------
export const IXD07: LessonContent = {
  lessonId: 'IXD07',
  motivation: '讀者很少從首頁一路點進來。他可能從搜尋結果、朋友傳來的連結或一封電子報，直接落在《潮間帶的一天》的書籍頁上。這時他要回答三個問題：這裡是哪裡？還能去哪裡？怎麼回到上一層？頁首、側欄、麵包屑、分頁與手機上的選單，各回答其中一部分。這一課比較這幾種導覽模式各適合什麼情況，學會把「目前在哪裡」標得看得見、寫得進標記，並依網站的內容規模選擇導覽模式。',
  sections: [
    {
      id: 'ixd07-where', title: '導覽回答的三個問題',
      blocks: [
        { type: 'p', text: '導覽（navigation）是讓讀者在網站裡移動的那些連結與按鈕。不管讀者從哪裡進來，導覽都要隨時回答三個問題：我在哪裡？我還能去哪裡？我怎麼回去？一個頁面通常由幾種導覽合作回答；這些常見的做法叫導覽模式（navigation pattern）。' },
        { type: 'p', text: '全域導覽（global navigation）出現在每一頁的同一個位置，列出網站最上層的幾個區塊，例如島嶼書店頁首的「新書、分類、活動、會員」。區域導覽（local navigation）只列出目前這個區塊裡的項目，例如「分類」區塊側邊的「文學、自然科普、歷史、童書」。麵包屑（breadcrumb）把從首頁到這一頁的層級排成一行。IXD02 心智模型與一致性談過的慣例在這裡也適用：讀者預期主選單在頁首、按標誌回首頁，導覽每一頁都在同一個位置，讀者才不必每一頁重新找。' },
        { type: 'example', id: 'ixd07-category' },
        { type: 'p', text: '這一頁的三種導覽各回答一部分。頁首的「分類」加了粗體與底線，說出目前在哪一個大區塊；側欄的「自然科普」有左邊的色條、粗體與淡藍底，標出這一頁；麵包屑的最後一項「自然科普」不是連結，前面的「首頁」「分類」是回上層的路。沒有一個元素單獨回答全部三個問題，要合起來看。兩個導覽各有自己的名稱（aria-label），「主選單」與「分類」才分得開。事實清單裡的「名稱」是本站簡化的規則：先看 aria-labelledby，再看 aria-label，最後看元素自己的文字；它幫你確認標記寫了什麼，不是螢幕閱讀器實際唸出的內容。' },
      ],
    },
    {
      id: 'ixd07-current', title: '標出目前的位置',
      blocks: [
        { type: 'p', text: '「我在哪裡」最直接的答案，是在導覽裡把目前這一項標出來。標記要做到兩件事。第一，看得見，而且不只靠顏色：只把目前這一項換個顏色，分不清那兩種顏色的人就看不出差別，這正是 WCAG 1.4.1 量的事。粗體、底線、左邊的色條或一個小標記，都是不靠顏色的差別。第二，寫進標記裡：在指向目前這一頁的連結加上 aria-current="page"，輔助科技可以讀到「這是目前這一頁」，樣式也可以跟著這個屬性走。' },
        { type: 'p', text: '樣式跟著 aria-current 走，而不是寫死在某一個連結上，好處在換頁時才看得出來：哪一個連結帶著 aria-current，哪一個就有標記，標記不會留在舊的地方。設計練習的第一題就是這樣的頁首：按下「活動」，頁面的指令稿把 aria-current 移到「活動」，檢查再比較新、舊兩項的樣子。' },
        { type: 'callout', tone: 'tip', title: '動手試：只換顏色', text: '在第一題做完之後，把目前這一項的字重調回 400、底線改成「沒有底線」，只留深色。新、舊兩項只差在顏色，比較兩項的那一項檢查就不再成立。再把粗體與底線加回來。' },
        { type: 'p', text: '分類頁的頁首，「分類」用的是 aria-current="true"，不是 "page"：這一頁是「分類」底下的「自然科普」，不是「分類」總覽頁本身。本課的做法是，"page" 留給真正指向目前這一頁的連結，"true" 標出「目前在這一組裡的這一項」，例如所在的大區塊。哪一種情況用哪一個值，團隊訂好一次，整個網站照著做。' },
      ],
    },
    {
      id: 'ixd07-breadcrumb', title: '麵包屑：層級，不是歷程',
      blocks: [
        { type: 'p', text: '麵包屑把網站的層級排成一行：首頁 › 分類 › 自然科普 › 潮間帶的一天。它回答「我在哪裡」，也回答「我怎麼回去」：從搜尋結果直接落在書籍頁的讀者，按「自然科普」就回到上一層，看同一類的其他書。要注意，麵包屑排的是這一頁在網站裡的位置（location），不是讀者走過的路徑（path）：同一本書，不管讀者是從首頁一路點進來，還是從搜尋結果跳進來，麵包屑都一樣。回到剛才那一頁，是瀏覽器「上一頁」的工作。' },
        { type: 'p', text: '麵包屑有三個慣例。最後一項是目前這一頁，不是連結，看起來也不該像連結：按了只會停在同一頁。前面各項是連結。分隔符號（例如 ›）只是排版，要看得見，但要比連結安靜，可以按的連結才是這一行裡最突出的部分；標記裡用 aria-hidden="true" 讓輔助科技略過它。設計練習的第二題是一個三個慣例都沒做到的麵包屑：目前這一頁帶著底線、和連結同一個藍，分隔符號也是同一個藍。' },
        { type: 'p', text: '麵包屑適合有好幾層的網站，例如書店的「分類 › 子分類 › 書」；只有一層的網站，麵包屑永遠只有「首頁 › 這一頁」，用處不大。它也不取代全域導覽：麵包屑只往上，不往旁邊，要去另一個大區塊還是靠頁首。下面是設計小組在書籍頁上記下的線索，個案分析練習的第一題要你依它回答的問題分類。' },
        { type: 'example', id: 'ixd07-cues' },
      ],
    },
    {
      id: 'ixd07-tabs', title: '分頁：同一個東西的不同面向',
      blocks: [
        { type: 'p', text: '分頁（tabs）把同一個東西的幾個面向放在同一個位置，一次只顯示一個。《潮間帶的一天》的書籍頁有「簡介、目錄、書評」三個分頁：三者都在說同一本書，讀者常在它們之間來回，放在同一頁切換，就不必換頁。' },
        { type: 'example', id: 'ixd07-book-tabs' },
        { type: 'p', text: '按「書評」，內容區換成讀者書評，被選的分頁變成粗體、底下有一條線，aria-selected 也跟著變成 "true"。事實清單裡的「角色」同樣是本站簡化的規則：寫了 role="tab" 的元素算分頁，它不是螢幕閱讀器實際的輸出。分頁和導覽看起來很像，用途卻不同：導覽帶讀者去別的頁面，分頁在同一頁換內容。頁首如果長得像分頁、按了卻換頁，它其實是導覽，目前這一項用 aria-current 標出，而不是 aria-selected。' },
        { type: 'p', text: '分頁適合的條件是：幾個面向屬於同一個東西、數量少、名稱短，而且讀者不需要同時比較兩個面向。要同時比較的內容，例如兩本書的規格，上下排在同一頁比較好；項目多到換行的分頁，很難看出哪一個被選了，通常改成側欄或清單。分頁用鍵盤怎麼操作（方向鍵在分頁之間移動），之後談鍵盤操作的課程會詳細說明。' },
      ],
    },
    {
      id: 'ixd07-small', title: '小螢幕：收起來的導覽',
      blocks: [
        { type: 'p', text: '桌機上攤得開的頁首，到了 360px 寬的手機放不下。常見的做法是把全域導覽收進一個選單按鈕（menu button），按了才展開。收起來省下空間，代價是目的地與「目前在哪裡」的標記都看不見了：讀者要先想到去按選單，才看得到網站有哪些區塊。下面是同一個頁首在 1280px 與 360px 寬時的樣子。' },
        { type: 'example', id: 'ixd07-two-widths' },
        { type: 'p', text: '選單按鈕本身要說出兩件事：它是一個按鈕，以及選單現在是展開還是收起。原生的 `<button>` 本來就是按鈕，能取得焦點，按 Enter 或空白鍵也會啟動；aria-expanded 說出展開與否，aria-controls 指向它控制的選單。用 `<div>` 加上 click 事件做出來的「按鈕」，滑鼠按得動，其他的事都要自己補。設計練習的第三題要你修好這樣的頁首標記；同一頁有兩個導覽時，也要用 aria-label 替它們取不同的名稱。' },
        { type: 'p', text: '另一個做法是底部分頁列（bottom tab bar）：把四、五個最常用的目的地固定在畫面下方，一直看得見，也標得出目前在哪一個。名字裡有「分頁」，它其實是全域導覽，每一項帶讀者去不同的畫面。它占住畫面下方一條空間，放得下的項目也有限，適合讀者經常在幾個主要畫面之間切換的情況。點擊目標的大小與手勢，之後的課程會談；版面在不同寬度怎麼切換的實作，在響應式設計島與行動應用島。' },
      ],
    },
    {
      id: 'ixd07-choose', title: '依內容規模選擇導覽模式',
      blocks: [
        { type: 'p', text: '導覽模式比較到最後，要回答的是：這個網站該用哪一種？本課把選擇整理成一張決策表（decision table），看三個條件：裝置（桌機或手機）、頂層項目數（5 項以內或 6 項以上），以及內容規模（只有一層，或底下還有好幾層）。原則是能攤開就攤開，放不下才收起來：攤開的導覽讓目的地與目前的位置一直看得見。' },
        { type: 'example', id: 'ixd07-patterns' },
        { type: 'p', text: '讀表的方式：桌機的寬度夠，5 項以內的頂層放在頁首；底下還有好幾層，就在每個區塊加上側欄當區域導覽，就是第一節的分類頁；頂層超過 5 項，頁首會擠到換行，改用直向排列的側欄。手機上，只有一層、項目不多，用底部分頁列；內容有好幾層或項目太多，收進選單按鈕，就是上一節 360px 寬的頁首。這是本課的教學模型，不是業界規定：很多 App 的內容有好幾層，仍然用底部分頁列放頂層，再在每個分頁裡一層一層往下走。個案分析練習的第二題要你依這張表替一個情況選擇。' },
        { type: 'callout', tone: 'warning', title: '決策表選出的是起點，不是答案', text: '表只看三個條件，看不到讀者實際怎麼找東西。分類的名稱讀者看不看得懂、東西是不是放在讀者會去找的地方，都要測試才知道。例如樹狀測試（tree testing）只給讀者文字的分類結構，請他指出某一本書會在哪裡；可用性測試（usability testing）再請讀者在原型或真實的頁面上完成任務。選對了導覽模式，分類本身仍可能讓人找不到。' },
        { type: 'callout', tone: 'note', title: '通過檢查，代表什麼', text: '設計練習的檢查量得到的是幾件確定的事：目前這一項有不靠顏色的差別（WCAG 1.4.1）、文字對比達到 1.4.3 的 AA、麵包屑合乎本課的規則，以及標記裡的角色、名稱與屬性（本站簡化的規則）。通過只代表這些事在這一頁成立，不能證明導覽在各方面都沒有無障礙的問題，也不能證明讀者找得到要去的地方。' },
      ],
    },
  ],
  examples: [],
  exercises: [],
  quiz: [
    {
      id: 'ixd07-q1', prompt: '島嶼書店「分類」區塊的頁面上有下面幾種連結。哪一個是區域導覽？',
      options: [
        '頁首每一頁都有的「新書、分類、活動、會員」',
        '頁尾每一頁都有的「關於島嶼書店、常見問題、聯絡我們」',
        '分類頁側邊的「文學、自然科普、歷史、童書」',
        '瀏覽器的「上一頁」按鈕',
      ],
      answer: 2,
      explanation: '區域導覽只列出目前這個區塊裡的項目：側欄的四個子分類只屬於「分類」區塊。頁首的四項每一頁都有，是全域導覽；頁尾的連結也每一頁都有，是輔助的全域連結；瀏覽器的上一頁跟著讀者走過的歷程，不是網站的導覽。',
    },
    {
      id: 'ixd07-q2', prompt: '讀者從搜尋結果直接點進《潮間帶的一天》。這本書在網站上的位置是首頁、分類、自然科普，再到這本書。依本課，麵包屑應該顯示什麼？',
      options: [
        '首頁 › 分類 › 自然科普 › 潮間帶的一天',
        '搜尋結果 › 潮間帶的一天',
        '只顯示「潮間帶的一天」，因為讀者沒有經過前面幾層',
        '讀者這次造訪走過的每一頁，依時間排列',
      ],
      answer: 0,
      explanation: '麵包屑排的是層級，不是歷程：不論讀者從哪裡進來，這本書在網站上的位置都一樣，麵包屑也一樣，按「自然科普」就能回到上一層。依讀者走過的路排列的是歷程，那是瀏覽器上一頁的工作；只顯示書名，就失去了回上層的路。',
    },
    {
      id: 'ixd07-q3', prompt: '設計練習第一題的 A 檢查「目前這一項和剛離開的那一項，除了顏色還有不靠顏色的差別（WCAG 1.4.1）」通過了。這代表什麼？',
      options: [
        '這個頁首符合 WCAG',
        '讀者一定看得出自己在哪一頁',
        '輔助科技一定會唸出目前這一頁',
        '只代表被比較的兩項之間，有一項不是顏色的差別；頁面的其他部分、讀者實際看不看得出來，都要另外檢查與測試',
      ],
      answer: 3,
      explanation: '這項檢查量的是被比較的兩個元素之間有沒有不靠顏色的差別，是 1.4.1 的必要條件，不是證明。它不能說整個頁面符合 WCAG，也不能證明讀者看得出來，那要觀察讀者操作；輔助科技怎麼讀 aria-current，也不是這一項檢查量的事。',
    },
    {
      id: 'ixd07-q4', prompt: '把手機版的全域導覽收進選單按鈕，最主要的代價是什麼？',
      options: [
        '頁面的檔案會變大，載入變慢',
        '目的地與「目前在哪裡」的標記都藏起來了，要先按選單才看得見',
        '選單裡的連結就不能再用 aria-current 標出',
        '沒有代價，收起來永遠比攤開好',
      ],
      answer: 1,
      explanation: '收起來省下空間，換來的是看不見：讀者看不到網站有哪些區塊，也看不到目前這一頁屬於哪一個區塊，所以本課的原則是能攤開就攤開、放不下才收起來。檔案大小不是這個選擇的主要差別；選單裡的連結一樣可以標 aria-current；說收起來永遠比較好，忽略了它的代價。',
    },
    {
      id: 'ixd07-q5', prompt: '書籍頁要讓讀者在「簡介、目錄、書評」之間切換，三者都在說同一本書。依本課，下面哪一種做法最合適？',
      options: [
        '放進頁首的全域導覽',
        '做成三個獨立的頁面，用麵包屑串起來',
        '在書籍頁裡用分頁，一次顯示一個',
        '收進選單按鈕',
      ],
      answer: 2,
      explanation: '三者是同一個東西的不同面向、數量少、名稱短，讀者常在它們之間來回，正適合分頁：留在同一頁換內容。放進全域導覽，每一頁的頁首都會多出只屬於這本書的項目；收進選單則把只有三項的內容藏起來。三者內容很長、需要各自被分享時，拆成三個頁面也是合理的選擇。',
    },
    {
      id: 'ixd07-q6', prompt: '依本課的決策表：桌機版、頂層 4 項、每一項底下還有好幾層。應該選哪一種導覽模式？',
      options: [
        '頁首的頂部導覽，加上每個區塊裡的側欄',
        '只用側欄',
        '底部分頁列',
        '選單按鈕',
      ],
      answer: 0,
      explanation: '桌機、5 項以內、多層，落在 R2：頂層放在頁首當全域導覽，每個區塊裡用側欄列出下一層當區域導覽，就是島嶼書店分類頁的做法。只用側欄是頂層超過 5 項時的選擇；底部分頁列與選單按鈕是手機的選項。其他合理的選擇：頁首的下拉選單也放得下第二層，只是第二層平常看不見。',
    },
    {
      id: 'ixd07-q7', prompt: '設計練習第三題把可以按的 `<div>` 換成 `<button>`。依本課，主要的理由是什麼？',
      options: [
        '`<button>` 的預設樣子比較好看',
        '`<div>` 不能加上 click 事件',
        '`<button>` 讓頁面載入得比較快',
        '`<button>` 本來就是按鈕：能取得焦點、按 Enter 或空白鍵會啟動，不必再用 ARIA 一項一項補',
      ],
      answer: 3,
      explanation: '原生元素自帶行為：用 `<div>` 做的按鈕，即使加上 role="button" 與 tabindex，在練習裡按 Enter 仍然沒有反應，要另寫鍵盤事件。外觀可以用 CSS 調，和選哪一個元素無關；`<div>` 當然能加 click 事件，問題是其他操作方式要自己補；載入速度和這個選擇無關。',
    },
    {
      id: 'ixd07-q8', prompt: '島嶼書店改版，把書的分類從 4 個大類重新整理成 7 個。團隊想知道讀者找不找得到某一本書在哪一類。下一步最合適的是哪一個？',
      options: [
        '依本課的決策表換一種導覽模式，就知道讀者找不找得到',
        '做樹狀測試：只給讀者文字的分類結構，請他們指出某一本書會在哪裡，之後再做可用性測試',
        '讓設計練習的所有檢查都通過',
        '請團隊裡最熟悉書的同事決定分類名稱',
      ],
      answer: 1,
      explanation: '找不找得到要問讀者：樹狀測試只看分類結構與名稱，不受外觀影響；可用性測試再看讀者在頁面上實際怎麼走。決策表只幫你選導覽的形式，回答不了分類名稱讀者看不看得懂；檢查通過只代表標記與樣子的幾件事成立；最熟悉書的同事太熟悉內部的分法，猜的常是自己的想法。',
    },
  ],
  webCode: {
    modes: ['beginner', 'intermediate', 'advanced'],
    examples: [category, tabs, twoWidths],
    exercises: [currentMark, breadcrumb, menuMarkup],
  },
  cases: {
    scenarios: [cues, patterns],
    exercises: [cuesExercise, patternExercise],
  },
};
