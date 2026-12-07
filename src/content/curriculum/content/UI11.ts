import type { CaseExercise, CaseScenario } from '@/lib/case/types';
import { designExample, designExercise } from '@/lib/webcode/controls';
import type { WebControl, WebExample } from '@/lib/webcode/lesson';
import type { LessonContent } from '../schema';

/*
 * UI11 圖示與圖像 (UI-3). An intermediate lesson of the UI design island, answered with the design control panel only
 * (W18: beginner, and intermediate, where the generated CSS names each control in a comment and reading it is part of
 * the task). The running example is 島嶼書店's toolbar and book pages. The panel sets CSS only, so icon size and stroke
 * are custom-property tokens the page's own CSS uses (width, height and stroke-width: var(--…)), checked on their
 * computed values (W16 scale and same, B); visible labels are W18b keyword tokens on display (none / inline), checked
 * with text (every: a label set to display: none is not drawn) and name (W5: the same label, hidden, leaves a button
 * whose only name it was with none). Icon contrast is checked as this lesson's rule (W15 contrast with min 3, B) on the
 * icon's color, which the page's strokes use (currentColor). aria-label and alt are HTML attributes no control can set:
 * they are taught with pages in two versions (name, attr), the optional case-analysis part (CA1, two classify
 * exercises: which icons need text, which kind of alt text an image needs) and the quiz.
 */

/** A page of 島嶼書店: its own styles first, then (for a panel) the panel's style.css. */
const page = (title: string, css: string, body: string, panel = true) => `<!DOCTYPE html>
<html lang="zh-Hant">
<head>
  <title>${title}</title>
  <style>
    body { margin: 0; font-family: sans-serif; color: #1d2b42; background-color: #ffffff; }
${css}
  </style>${panel ? '\n  <link rel="stylesheet" href="style.css">' : ''}
</head>
<body>
${body}
</body>
</html>`;

/** Line icons drawn on one 24 × 24 canvas (the size grid's frame); their strokes follow `color`. */
const PATHS = {
  search: '<circle cx="11" cy="11" r="7"/><path d="M16 16l5 5"/>',
  cart: '<path d="M3 4h2l2.4 11h11.1L21 7H6.3"/><circle cx="9" cy="20" r="1.5"/><circle cx="18" cy="20" r="1.5"/>',
  menu: '<path d="M4 6h16M4 12h16M4 18h16"/>',
  heart: '<path d="M12 20s-7-4.4-7-10a4 4 0 0 1 7-2.6A4 4 0 0 1 19 10c0 5.6-7 10-7 10z"/>',
  share: '<circle cx="6" cy="12" r="2.5"/><circle cx="18" cy="6" r="2.5"/><circle cx="18" cy="18" r="2.5"/><path d="M8.2 10.8l7.6-3.6M8.2 13.2l7.6 3.6"/>',
  book: '<path d="M3 5h6a3 3 0 0 1 3 3v12a2 2 0 0 0-2-2H3zM21 5h-6a3 3 0 0 0-3 3v12a2 2 0 0 1 2-2h7z"/>',
  bell: '<path d="M6 16v-5a6 6 0 0 1 12 0v5l2 2H4z"/><path d="M10 20a2 2 0 0 0 4 0"/>',
} as const;
/** An icon hidden from assistive technology (its button gets the name); an id, because the checks' messages name an svg by it. */
const icon = (id: string, shape: keyof typeof PATHS, cls = 'icon') => `<svg class="${cls}" id="${id}" viewBox="0 0 24 24" aria-hidden="true">${PATHS[shape]}</svg>`;
const ICON_CSS = '    .icon { flex: none; fill: none; stroke: currentColor; stroke-linecap: round; stroke-linejoin: round; }';
const BUTTON_CSS = '    .bar button { position: relative; display: inline-flex; align-items: center; justify-content: center; column-gap: 4px; min-width: 40px; height: 40px; padding: 0 8px; border: 0; border-radius: 6px; background-color: #f4f6f9; color: #1d2b42; font: inherit; font-size: 14px; line-height: 20px; }';
/** This lesson's icon size grid (a constraint of the lesson, not a standard). */
const SIZES = [16, 20, 24];

// ---- examples -----------------------------------------------------------------------------------------------------
const SET_PAGE = page('島嶼書店：書頁工具列', `    .rows { display: flex; flex-direction: column; row-gap: 16px; padding: 16px; }
    .tag { margin: 0 0 8px; font-size: 14px; line-height: 20px; color: #4a5568; }
    .bar { display: flex; align-items: center; column-gap: 8px; width: max-content; padding: 8px; border: 1px solid #c8d0dc; border-radius: 8px; }
${BUTTON_CSS}
${ICON_CSS}
    .tidy .icon { width: var(--icon-size); height: var(--icon-size); stroke-width: var(--icon-stroke); }
    .mixed .icon { width: 24px; height: 24px; stroke-width: 2px; }
    .mixed .other { width: 20px; height: 20px; stroke-width: 1.5px; }
    .mixed .solid { fill: currentColor; }`, `  <main class="rows">
    <section aria-labelledby="tag-tidy">
      <p class="tag" id="tag-tidy">同一組圖示：尺寸與筆畫來自兩個 token</p>
      <div class="bar tidy">
        <button type="button" aria-label="搜尋">${icon('t-search', 'search')}</button>
        <button type="button" aria-label="購物車">${icon('t-cart', 'cart')}</button>
        <button type="button" aria-label="收藏">${icon('t-heart', 'heart')}</button>
        <button type="button" aria-label="分享">${icon('t-share', 'share')}</button>
        <button type="button" aria-label="選單">${icon('t-menu', 'menu')}</button>
      </div>
    </section>
    <section aria-labelledby="tag-mixed">
      <p class="tag" id="tag-mixed">混用兩套圖示：收藏與分享來自另一套</p>
      <div class="bar mixed">
        <button type="button" aria-label="搜尋">${icon('m-search', 'search')}</button>
        <button type="button" aria-label="購物車">${icon('m-cart', 'cart')}</button>
        <button type="button" aria-label="收藏">${icon('m-heart', 'heart', 'icon other solid')}</button>
        <button type="button" aria-label="分享">${icon('m-share', 'share', 'icon other')}</button>
        <button type="button" aria-label="選單">${icon('m-menu', 'menu')}</button>
      </div>
    </section>
  </main>`);
const setSize: WebControl = { id: 'icon-size', label: '圖示的尺寸（--icon-size）', target: { variable: '--icon-size' }, input: 'length', unit: 'px', min: 12, max: 32, step: 2 };
const setStroke: WebControl = { id: 'icon-stroke', label: '圖示的筆畫（--icon-stroke）', target: { variable: '--icon-stroke' }, input: 'length', unit: 'px', min: 1, max: 3, step: 0.5 };

const setExample = designExample({
  id: 'ui11-icon-set', title: '一組圖示：兩個 token 管住尺寸與筆畫',
  description: '島嶼書店書頁上方的兩列工具列。上面一列的五個圖示共用兩個 token：`--icon-size`（尺寸）與 `--icon-stroke`（筆畫），由控制項設定；下面一列混用了兩套圖示，寫在頁面裡，不能調整。這是中階的範例：面板下方產生的 CSS，每一行上面都有註解寫出它來自哪個控制項，讀一讀它，再拉動控制項，看五個圖示怎麼一起改變。',
  files: { html: SET_PAGE },
  design: { mode: 'intermediate', controls: [setSize, setStroke], initial: { 'icon-size': 24, 'icon-stroke': 2 } },
  observe: [
    { check: 'same', category: 'B', selector: '.tidy .icon', properties: [':width', ':height', 'stroke-width'], label: '上面一列：五個圖示的寬、高與筆畫都相同（來自同一組 token）' },
    { check: 'scale', category: 'B', selector: '.tidy .icon', properties: [':width', ':height'], values: SIZES, label: '上面一列：尺寸是本課尺寸格上的一格（16、20、24px 之一）' },
    { check: 'style', selector: '#m-heart', property: 'width', value: '20px', label: '下面一列的「收藏」只有 20px，旁邊的「搜尋」與「購物車」是 24px' },
    { check: 'style', selector: '#m-heart', property: 'stroke-width', value: '1.5px', label: '下面一列的「收藏」筆畫是 1.5px，而且是實心的；其他圖示是 2px 的線條' },
  ],
});

const NAMES_PAGE = page('島嶼書店：只有圖示的按鈕', `    .rows { display: flex; flex-direction: column; row-gap: 12px; padding: 16px; }
    .tag { margin: 0 0 4px; font-size: 14px; line-height: 20px; color: #4a5568; }
    .bar { display: flex; flex-wrap: wrap; align-items: center; column-gap: 8px; row-gap: 8px; width: max-content; padding: 8px; border: 1px solid #c8d0dc; border-radius: 8px; }
${BUTTON_CSS}
${ICON_CSS}
    .icon { width: 24px; height: 24px; stroke-width: 2px; }
    .visually-hidden { position: absolute; width: 1px; height: 1px; margin: -1px; padding: 0; overflow: hidden; clip-path: inset(50%); white-space: nowrap; border: 0; }`, `  <main class="rows">
    <section aria-labelledby="tag-old">
      <p class="tag" id="tag-old">舊版：只有圖示</p>
      <div class="bar">
        <button id="o-search" type="button">${icon('o-search-icon', 'search')}</button>
        <button id="o-cart" type="button">${icon('o-cart-icon', 'cart')}</button>
        <button id="o-notify" type="button">${icon('o-notify-icon', 'bell')}</button>
      </div>
    </section>
    <section aria-labelledby="tag-new">
      <p class="tag" id="tag-new">新版：三種名稱的來源</p>
      <div class="bar">
        <button id="n-search" type="button" aria-label="搜尋">${icon('n-search-icon', 'search')}</button>
        <button id="n-cart" type="button">${icon('n-cart-icon', 'cart')}<span class="visually-hidden">購物車，裡面有 3 本書</span></button>
        <button id="n-notify" type="button">${icon('n-notify-icon', 'bell')}<span class="label">到貨通知</span></button>
      </div>
    </section>
    <section aria-labelledby="tag-mismatch">
      <p class="tag" id="tag-mismatch">名稱和看得見的字不一致</p>
      <div class="bar">
        <button id="x-search" type="button" aria-label="尋找書籍">${icon('x-search-icon', 'search')}<span class="label">搜尋</span></button>
      </div>
    </section>
  </main>`, false);

const namesExample: WebExample = {
  id: 'ui11-names', title: '同一排按鈕，名稱各從哪裡來',
  description: '同一排按鈕的兩個版本，加上一個名稱寫錯的按鈕。畫面上，舊版與新版的搜尋、購物車幾乎一樣；差別在頁面的結構裡，螢幕閱讀器念出來的名稱完全不同。事實清單列出瀏覽器算出的無障礙名稱。',
  files: { html: NAMES_PAGE },
  observe: [
    { check: 'name', selector: '#o-search', text: '', label: '舊版的搜尋按鈕名稱是空的：圖示藏起來了，又沒有其他文字，螢幕閱讀器只念得出「按鈕」' },
    { check: 'name', selector: '#n-search', text: '搜尋', label: '新版的搜尋按鈕名稱是「搜尋」：來自 HTML 的 `aria-label`' },
    { check: 'name', selector: '#n-cart', text: '購物車', match: 'includes', label: '新版的購物車按鈕名稱包含「購物車」：來自畫面上看不見、螢幕閱讀器念得到的文字' },
    { check: 'name', selector: '#n-notify', text: '到貨通知', label: '新版的到貨通知按鈕名稱是「到貨通知」：就是旁邊看得見的那幾個字' },
    { check: 'name', selector: '#x-search', text: '尋找書籍', label: '最下面的按鈕畫面上寫「搜尋」，名稱卻是 `aria-label` 的「尋找書籍」：兩者不一致' },
  ],
};

/** Small pictures as data: URLs (the frame loads nothing from the network). */
const COVER = "data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 96 128'%3E%3Crect width='96' height='128' fill='%23cfe3f5'/%3E%3Cpath d='M0 92q24-16 48 0t48 0v36H0z' fill='%238a94a6'/%3E%3Ccircle cx='52' cy='82' r='9' fill='%23c05621'/%3E%3C/svg%3E";
const WAVE = "data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 200 12'%3E%3Cpath d='M0 6q12.5-6 25 0t25 0 25 0 25 0 25 0 25 0 25 0 25 0' fill='none' stroke='%238a94a6' stroke-width='2'/%3E%3C/svg%3E";
const LOGO = "data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 40 40'%3E%3Ccircle cx='20' cy='20' r='19' fill='%231e5bb8'/%3E%3Cpath d='M8 26q12-14 24 0z' fill='%23ffffff'/%3E%3C/svg%3E";
const IMAGES_PAGE = page('島嶼書店：書頁的圖片', `    .pages { display: flex; flex-wrap: wrap; gap: 16px; padding: 16px; }
    .ver { width: 220px; padding: 12px; border: 1px solid #c8d0dc; border-radius: 8px; }
    .tag { margin: 0 0 8px; font-size: 14px; line-height: 20px; color: #4a5568; }
    .home { display: inline-block; }
    .home img, .cover, .wave { display: block; }
    .cover { margin: 12px 0 8px; }
    .title { margin: 0 0 8px; font-size: 16px; line-height: 24px; font-weight: 700; }`, `  <main class="pages">
    <section class="ver" aria-labelledby="ver-old">
      <p class="tag" id="ver-old">舊版</p>
      <a class="home" id="old-home" href="#home"><img src="${LOGO}" alt="logo" width="40" height="40"></a>
      <img class="cover" id="old-cover" src="${COVER}" alt="圖片" width="96" height="128">
      <p class="title">潮間帶觀察手記</p>
      <img class="wave" id="old-wave" src="${WAVE}" width="196" height="12">
    </section>
    <section class="ver" aria-labelledby="ver-new">
      <p class="tag" id="ver-new">新版</p>
      <a class="home" id="new-home" href="#home"><img src="${LOGO}" alt="島嶼書店首頁" width="40" height="40"></a>
      <img class="cover" id="new-cover" src="${COVER}" alt="書封：退潮後的礁岩上，一隻寄居蟹從貝殼裡探出頭" width="96" height="128">
      <p class="title">潮間帶觀察手記</p>
      <img class="wave" id="new-wave" src="${WAVE}" alt="" width="196" height="12">
    </section>
  </main>`, false);

const imagesExample: WebExample = {
  id: 'ui11-images', title: '同一頁書，兩種替代文字',
  description: '島嶼書店書頁的頂端：可以回首頁的標誌、書封與書名下方的波浪分隔線。兩個版本畫面一模一樣，只差在每張圖片的替代文字（`alt`）。事實清單列出 `alt` 與瀏覽器算出的名稱；按一下標誌也可以，它是一個連結。',
  files: { html: IMAGES_PAGE },
  observe: [
    { check: 'attr', selector: '#old-cover', name: 'alt', value: '圖片', label: '舊版書封的 `alt` 只寫「圖片」：沒有說出書封畫了什麼' },
    { check: 'name', selector: '#new-cover', text: '寄居蟹', match: 'includes', label: '新版書封的名稱說出畫面的內容：退潮的礁岩、一隻寄居蟹' },
    { check: 'name', selector: '#old-home', text: 'logo', label: '舊版標誌連結的名稱是「logo」：說的是圖片是什麼，不是按下去會去哪裡' },
    { check: 'name', selector: '#new-home', text: '島嶼書店首頁', label: '新版標誌連結的名稱是「島嶼書店首頁」：說出它的用途' },
    { check: 'attr', selector: '#new-wave', name: 'alt', value: '', label: '新版的波浪線 `alt` 是空字串：它只是裝飾，螢幕閱讀器直接略過' },
  ],
};

// ---- exercises ----------------------------------------------------------------------------------------------------
const TOOLBAR = page('島嶼書店：書頁', `    .book { margin: 16px; }
    .book-title { margin: 0 0 8px; font-size: 18px; line-height: 24px; }
    .bar { display: flex; align-items: center; column-gap: 8px; width: max-content; padding: 8px; border: 1px solid #c8d0dc; border-radius: 8px; }
${BUTTON_CSS}
${ICON_CSS}
    .icon { width: var(--icon-size); height: var(--icon-size); stroke-width: var(--icon-stroke); }
    .icon.added { width: var(--added-size); height: var(--added-size); stroke-width: var(--added-stroke); }`, `  <article class="book">
    <h1 class="book-title">潮間帶觀察手記</h1>
    <div class="bar">
      <button type="button" aria-label="搜尋">${icon('i-search', 'search')}</button>
      <button type="button" aria-label="購物車">${icon('i-cart', 'cart')}</button>
      <button type="button" aria-label="選單">${icon('i-menu', 'menu')}</button>
      <button type="button" aria-label="收藏">${icon('i-heart', 'heart', 'icon added')}</button>
      <button type="button" aria-label="分享">${icon('i-share', 'share', 'icon added')}</button>
    </div>
  </article>`);
const baseSize: WebControl = { id: 'icon-size', label: '原有圖示的尺寸（--icon-size）', target: { variable: '--icon-size' }, input: 'length', unit: 'px', min: 12, max: 32, step: 2 };
const baseStroke: WebControl = { id: 'icon-stroke', label: '原有圖示的筆畫（--icon-stroke）', target: { variable: '--icon-stroke' }, input: 'length', unit: 'px', min: 1, max: 3, step: 0.5 };
const addedSize: WebControl = { id: 'added-size', label: '新加圖示的尺寸（--added-size）', target: { variable: '--added-size' }, input: 'length', unit: 'px', min: 12, max: 32, step: 2 };
const addedStroke: WebControl = { id: 'added-stroke', label: '新加圖示的筆畫（--added-stroke）', target: { variable: '--added-stroke' }, input: 'length', unit: 'px', min: 1, max: 3, step: 0.5 };

const SET_GRID = '每個圖示的尺寸都是本課尺寸格上的一格（16、20、24px 之一）';
const SET_SIZE = '五個圖示的寬與高都相同';
const SET_STROKE = '五個圖示的筆畫粗細都相同';
const setExercise = designExercise({
  id: 'ui11-x-icon-set', title: '書頁工具列：一個尺寸、一個筆畫',
  statement: '島嶼書店書頁的工具列有五個圖示。原有的搜尋、購物車、選單用 `--icon-size` 與 `--icon-stroke` 兩個 token，有人把尺寸調成了 22px；後來加上的收藏與分享來自另一套圖示，用自己的 `--added-size`（20px）與 `--added-stroke`（1.5px）。用四個控制項讓整組圖示只有一個尺寸、一個筆畫，而且尺寸是本課尺寸格（16、20、24px）上的一格。這是中階的題目：控制項產生的 CSS 會在每一行上面以註解寫出它來自哪個控制項；改完之後讀那段 CSS，確認 `:root` 裡兩組 token 的值是不是已經相同。答案只用控制項，不需要寫 CSS。',
  hints: [
    '先決定整組要跟誰：原有的三個圖示用在整個網站，通常讓新加的去配合它們，而不是反過來。',
    '22px 不在本課的尺寸格上：原有的圖示也要調整，例如回到 24px，新加的跟著設成同一個值。',
    '尺寸相同還不夠：讀產生的 CSS，`--icon-stroke` 與 `--added-stroke` 也要寫成同一個值。',
  ],
  explanation: '參考解答把五個圖示都設成 24px、筆畫 2px：原有的三個從 22px 回到尺寸格上的 24px，新加的兩個從 20px、1.5px 改成同一組值。讀產生的 CSS，`:root` 裡 `--icon-size` 與 `--added-size` 都是 24px，`--icon-stroke` 與 `--added-stroke` 都是 2px：兩組 token 說的是同一件事。選 24 的理由：按鈕是 40 × 40px，24px 的圖示四周各留 8px，看得清楚又不擠，這排工具列也是書頁上主要的操作。全部改成 20px、1.5px 也會通過，適合比較密的介面；重要的是一組圖示只有一種尺寸與一種筆畫，眼睛才會把它們看成一家人（上一課的相似性），也不會以為比較小、比較細的那兩個是不同等級的功能。筆畫要和尺寸一起看：這一課的圖示都畫在 24 × 24 的畫布上，筆畫 2 畫成 24px 時是 2px，畫成 20px 時只有約 1.67px，所以「筆畫的值相同」只有在尺寸也相同時，看起來才一樣粗。真實的專案會讓所有圖示共用同一組 token，新加的圖示也從同一套圖示庫挑選；這一題刻意讓新舊兩組各有自己的 token，讓你看見不一致是怎麼出現的。尺寸格與筆畫的值是本課規範（B），不是業界一律的標準：別的團隊可能用 20px、1.5px，或另一組尺寸。',
  fixed: { html: TOOLBAR },
  design: { mode: 'intermediate', controls: [baseSize, baseStroke, addedSize, addedStroke], initial: { 'icon-size': 22, 'icon-stroke': 2, 'added-size': 20, 'added-stroke': 1.5 } },
  solution: { 'icon-size': 24, 'added-size': 24, 'added-stroke': 2 },
  steps: [
    { check: 'scale', category: 'B', selector: '.bar .icon', properties: [':width', ':height'], values: SIZES, label: SET_GRID },
    { check: 'same', category: 'B', selector: '.bar .icon', properties: [':width', ':height'], label: SET_SIZE },
    { check: 'same', category: 'B', selector: '.bar .icon', properties: ['stroke-width'], label: SET_STROKE },
  ],
  mistakes: [
    { state: { 'added-size': 22, 'added-stroke': 2 }, fails: SET_GRID,
      why: '以原有的 22px 為準，把新加的也調成 22px、2px：五個圖示一致了，但 22px 不在本課的尺寸格上。尺寸格讓同一套圖示在整個網站只出現幾種大小，每多一個「差不多」的尺寸，下一次就更難對齊。' },
    { state: { 'icon-size': 24, 'added-size': 24 }, fails: SET_STROKE,
      why: '尺寸都是 24px 了，但新加的兩個筆畫仍是 1.5px：同樣大小的圖示，收藏與分享明顯比較細，看起來像另一套、另一種份量的東西。讀 CSS 就看得出 `--added-stroke` 還是 1.5px。' },
    { state: { 'icon-size': 24, 'added-stroke': 2 }, fails: SET_SIZE,
      why: '筆畫都是 2px 了，新加的兩個卻還是 20px：五個圖示有大有小。20px 雖然也在尺寸格上，但同一排工具列應該只用其中一格；而且同樣的筆畫值畫在 20px 上只有約 1.67px 粗，大小與粗細都不一致。' },
  ],
});

const LABELS_PAGE = page('島嶼書店：書頁', `    .book { margin: 16px; }
    .book-title { margin: 0 0 8px; font-size: 18px; line-height: 24px; }
    .bar { display: flex; flex-wrap: wrap; align-items: center; column-gap: 8px; row-gap: 8px; width: max-content; max-width: 100%; box-sizing: border-box; padding: 8px; border: 1px solid #c8d0dc; border-radius: 8px; }
${BUTTON_CSS}
${ICON_CSS}
    .icon { width: 24px; height: 24px; stroke-width: 2px; color: var(--icon-color); }
    #preview .label { display: var(--preview-label); }
    #notify .label { display: var(--notify-label); }`, `  <article class="book">
    <h1 class="book-title">潮間帶觀察手記</h1>
    <div class="bar">
      <button id="search" type="button" aria-label="搜尋">${icon('i-search', 'search')}</button>
      <button id="cart" type="button" aria-label="購物車">${icon('i-cart', 'cart')}</button>
      <button id="preview" type="button" aria-label="試閱">${icon('i-book', 'book')}<span class="label">試閱</span></button>
      <button id="notify" type="button">${icon('i-bell', 'bell')}<span class="label">到貨通知</span></button>
      <button id="menu" type="button" aria-label="選單">${icon('i-menu', 'menu')}</button>
    </div>
  </article>`);
const SHOW = ['none', 'inline'] as const;
const SHOW_NAMES = ['不顯示', '顯示在圖示旁'] as const;
const previewLabel: WebControl = { id: 'preview-label', label: '「試閱」的文字（--preview-label）', target: { variable: '--preview-label' }, input: 'keyword', values: SHOW, names: SHOW_NAMES };
const notifyLabel: WebControl = { id: 'notify-label', label: '「到貨通知」的文字（--notify-label）', target: { variable: '--notify-label' }, input: 'keyword', values: SHOW, names: SHOW_NAMES };
const iconColor: WebControl = { id: 'icon-color', label: '圖示的顏色（--icon-color）', target: { variable: '--icon-color' }, input: 'color' };

const LABELS_NAME = '「到貨通知」按鈕有名稱「到貨通知」：螢幕閱讀器念得出它（標準，WCAG 4.1.2）';
const LABELS_PREVIEW = '不常見的「試閱」圖示旁有看得見的文字（設計指引）';
const LABELS_NOTIFY = '不常見的「到貨通知」圖示旁有看得見的文字（設計指引）';
const LABELS_CONTRAST = '每個圖示和按鈕的底色至少 3:1（本課規範，數字取自 WCAG 1.4.11）';
const labelsExercise = designExercise({
  id: 'ui11-x-labels', title: '工具列：名稱、文字與看得清楚的圖示',
  statement: '島嶼書店書頁的工具列為了看起來精簡，把所有文字都藏了起來（display: none），圖示也調成很淡的灰色。搜尋、購物車、選單是常見的圖示，在 HTML 裡有 `aria-label`；「試閱」（一本打開的書）也有 `aria-label`；後來加的「到貨通知」（一個鈴鐺）沒有，它的名稱只來自旁邊那段文字。只用控制項（不需要寫 CSS）：讓兩個不常見的圖示顯示看得見的文字，讓每個按鈕都有名稱，並讓每個圖示和按鈕的底色至少 3:1。',
  hints: [
    '先問：第一次來的讀者看到一本打開的書、一個鈴鐺，說得出按下去會發生什麼嗎？說不出來的，就顯示文字。',
    '「到貨通知」沒有 `aria-label`：它的文字一旦是 display: none，按鈕就連名稱也沒有了。',
    '#8a94a6 看起來不淡，在按鈕的淺灰底 #f4f6f9 上卻只有約 2.82:1；試試更深的 #4a5568。失敗訊息裡「文字」的顏色就是圖示的顏色：頁面讓圖示的線條使用 `color`。',
  ],
  explanation: '參考解答顯示「試閱」與「到貨通知」的文字，圖示改成 #4a5568（在按鈕的淺灰底 #f4f6f9 上約 6.95:1）。搜尋、購物車、選單是讀者早就學會的圖示，又有 `aria-label`，只放圖示仍然清楚，工具列也保持精簡。一本打開的書、一個鈴鐺就不同了：書可能是「試閱」「目錄」或「閱讀模式」，鈴鐺可能是「到貨通知」或「訊息」，讀者得按下去才知道，所以旁邊加上文字；有了文字，圖示退成輔助，幫讀者在工具列裡快速找到位置。名稱與可見的文字是兩件事：「試閱」有 `aria-label`，文字藏起來時螢幕閱讀器仍念得出來，但看畫面的人只看到一本書；「到貨通知」的名稱只來自那段文字，display: none 把文字從無障礙樹拿掉，按鈕就只剩下「按鈕」。圖示的對比：#a0aec0、#8a94a6 這種淡灰看起來很雅致，在淺灰底上卻不到 3:1。WCAG 1.4.11（AA）要求「讀者要靠它才知道按鈕是什麼」的圖示至少 3:1，這一排的搜尋、購物車、選單就是；有文字的試閱與到貨通知，圖示不是唯一的線索，標準並不要求。本課把同一個數字套用到工具列的每一個圖示，是本課規範（B）：一排圖示深淺一致，日後拿掉文字時也不會掉到門檻以下。另一種也會通過的設計是在空間足夠的桌面版把常見圖示的文字也顯示出來；這一題只要求不常見的兩個。',
  fixed: { html: LABELS_PAGE },
  design: { mode: 'beginner', controls: [previewLabel, notifyLabel, iconColor], initial: { 'preview-label': 'none', 'notify-label': 'none', 'icon-color': '#a0aec0' } },
  solution: { 'preview-label': 'inline', 'notify-label': 'inline', 'icon-color': '#4a5568' },
  steps: [
    { check: 'name', selector: '#notify', text: '到貨通知', label: LABELS_NAME },
    { check: 'text', selector: '#preview .label', text: '試閱', every: true, label: LABELS_PREVIEW },
    { check: 'text', selector: '#notify .label', text: '到貨通知', every: true, label: LABELS_NOTIFY },
    { check: 'contrast', category: 'B', selector: '.bar .icon', min: 3, every: true, label: LABELS_CONTRAST },
  ],
  mistakes: [
    { state: { 'preview-label': 'inline', 'icon-color': '#4a5568' }, fails: LABELS_NAME,
      why: '只顯示了「試閱」的文字，「到貨通知」的文字仍是 display: none。它是這個按鈕唯一的名稱來源：藏起來之後，用螢幕閱讀器的讀者只聽到「按鈕」，不知道按下去會發生什麼。' },
    { state: { 'notify-label': 'inline', 'icon-color': '#4a5568' }, fails: LABELS_PREVIEW,
      why: '「試閱」有 `aria-label`，螢幕閱讀器念得出來，所以名稱沒有問題；但看畫面的讀者只看到一本打開的書，猜不出它是試閱、目錄還是閱讀模式。名稱照顧的是聽的人，看得見的文字照顧的是看的人，兩者都需要。' },
    { state: { 'preview-label': 'inline', 'notify-label': 'inline', 'icon-color': '#8a94a6' }, fails: LABELS_CONTRAST,
      why: '文字都顯示了，圖示也調深了一點；但 #8a94a6 在按鈕的淺灰底 #f4f6f9 上只有約 2.82:1，不到 3:1。只有圖示的搜尋、購物車、選單，讀者要靠圖示才知道按鈕是什麼，淡到看不清楚就等於沒有。' },
  ],
});

// ---- the optional case-analysis part (CA1): which icons need text, which kind of alt text an image needs -----------
const icons: CaseScenario = {
  id: 'ui11-icons', title: '島嶼書店的八個圖示',
  description: '島嶼書店頁首、工具列與書頁上的八個圖示。每張卡片寫出圖示的樣子、在哪裡、按下去做什麼。判斷的依據是卡片寫明的情境與本課的設計指引，不是一份公認的「通用圖示清單」；不論放不放文字，每個按鈕都要有名稱。',
  cards: [
    { id: 'ic-search', text: '放大鏡，在頁首的搜尋欄裡：按下去送出搜尋。' },
    { id: 'ic-close', text: '一個 X，在「加入會員」對話框的右上角：按下去關閉對話框。' },
    { id: 'ic-menu', text: '三條橫線，在手機版頁首的左上角：按下去打開書籍分類的選單。' },
    { id: 'ic-cart', text: '購物車，在頁首右上角，旁邊有一個數字「3」：按下去打開購物車。' },
    { id: 'ic-heart', text: '愛心，在每張書卡的右上角：按下去把書加入「想讀清單」。' },
    { id: 'ic-zoom', text: '放大鏡，在書頁的書封右下角：按下去把書封放大來看。' },
    { id: 'ic-book', text: '一本打開的書，在書頁的工具列：按下去開啟前 20 頁的試閱。' },
    { id: 'ic-bell', text: '一個鈴鐺，在缺貨的書旁邊：按下去登記到貨時寄信通知。' },
  ],
};
const ICON_TEXT_ANSWER: Record<string, string> = {
  'ic-search': 'icon-only', 'ic-close': 'icon-only', 'ic-menu': 'icon-only', 'ic-cart': 'icon-only',
  'ic-heart': 'needs-text', 'ic-zoom': 'needs-text', 'ic-book': 'needs-text', 'ic-bell': 'needs-text',
};
const iconTextExercise: CaseExercise = {
  id: 'ui11-x-icon-text', kind: 'classify', scenario: 'ui11-icons', title: '哪些圖示需要文字',
  statement: '依本課的設計指引，把八個圖示分成兩類：在卡片寫的位置與用途上，讀者普遍認得、可以只放圖示（仍要有無障礙名稱）的；以及需要在旁邊加上看得見的文字的。',
  items: Object.keys(ICON_TEXT_ANSWER),
  categories: [{ id: 'icon-only', label: '通用，可只放圖示' }, { id: 'needs-text', label: '需要文字' }],
  answer: ICON_TEXT_ANSWER,
  hints: [
    '對每一張卡片問：第一次來的讀者只看圖示，說得出按下去會發生什麼嗎？',
    '同一個圖形在別處常有別的意思時（愛心、放大鏡），讀者會照最常見的意思去猜。',
    '位置也是線索：頁首的放大鏡、對話框角落的 X，正是讀者預期它們出現的地方。',
  ],
  explanation: '可以只放圖示的四個：搜尋欄裡的放大鏡、對話框角落的 X、手機版頁首左上角的三條橫線、頁首右上角的購物車。它們的樣子、位置與用途，正是讀者在許多網站學會的組合，只放圖示也猜得到；按鈕仍要有 `aria-label` 這類名稱。需要文字的四個：愛心在不同網站代表「喜歡」「收藏」「想讀」，讀者猜不準是哪一個；書封上的放大鏡看起來是搜尋，用途卻是放大，和讀者學會的意思衝突，最容易誤會；打開的書與鈴鐺不是讀者熟悉的符號，沒有一個大家都認得的意思。這是設計指引（C）：「常見」依讀者、地區與網站類型而不同，例如三條橫線對不常上網的讀者就不一定清楚；空間足夠時，常見的圖示加上文字也很好。難以挽回的動作（刪除、付款）不論圖示多常見，都建議寫出文字。',
  mistakes: [
    { answer: { ...ICON_TEXT_ANSWER, 'ic-heart': 'icon-only' }, rule: 'classify.category', why: '愛心到處都看得到，就以為它通用；但它在不同網站代表「喜歡」「收藏」「想讀」，這裡的意思是加入想讀清單，讀者只看愛心猜不準。' },
    { answer: { ...ICON_TEXT_ANSWER, 'ic-zoom': 'icon-only' }, rule: 'classify.category', why: '放大鏡確實常見，但讀者認得的意思是「搜尋」；放在書封上代表放大，和讀者學會的意思衝突，只放圖示反而更容易誤會。' },
    { answer: { ...ICON_TEXT_ANSWER, 'ic-bell': 'icon-only' }, rule: 'classify.category', why: '鈴鐺看得出和「通知」有關，但是哪一種通知？訊息、活動，還是到貨？讀者不知道按下去會寄信給他，需要文字說清楚。' },
  ],
};

const pictures: CaseScenario = {
  id: 'ui11-pictures', title: '島嶼書店頁面上的八張圖片',
  description: '島嶼書店首頁、書頁、門市頁與排行榜上的八張圖片。卡片寫出圖片在哪裡、周圍有沒有文字、按下去會不會做什麼事。替代文字（alt）怎麼寫，要看圖片在頁面上的作用，而不是圖片本身畫了什麼。',
  cards: [
    { id: 'pic-wave', text: '書頁標題下方的一條波浪線圖片，只是把標題和內文隔開。' },
    { id: 'pic-hero', text: '首頁橫幅後方淡淡的海浪照片；橫幅上的「週末書展」標題與說明都是 HTML 文字。' },
    { id: 'pic-cart', text: '「加入購物車」按鈕裡，文字前面的一個購物車小圖。' },
    { id: 'pic-cover', text: '書頁上的書封：退潮後的礁岩與一隻寄居蟹，讀者在實體書店就是靠它認出這本書。' },
    { id: 'pic-map', text: '門市頁上的一張地圖，標出書店在燈塔路與港口街的轉角；頁面上沒有其他文字寫出位置。' },
    { id: 'pic-chart', text: '「本月暢銷」頁的長條圖，比較前三名書籍各賣出幾本；圖的下面沒有表格或文字。' },
    { id: 'pic-logo', text: '頁首左上角的書店標誌圖片，它是一個連結，按下去回到首頁。' },
    { id: 'pic-go', text: '搜尋欄旁的一張放大鏡圖片，它本身就是送出搜尋的按鈕，旁邊沒有文字。' },
  ],
};
const ALT_ANSWER: Record<string, string> = {
  'pic-wave': 'decorative', 'pic-hero': 'decorative', 'pic-cart': 'decorative',
  'pic-cover': 'informative', 'pic-map': 'informative', 'pic-chart': 'informative',
  'pic-logo': 'functional', 'pic-go': 'functional',
};
const altKindExercise: CaseExercise = {
  id: 'ui11-x-alt-kind', kind: 'classify', scenario: 'ui11-pictures', title: '這張圖片的替代文字是哪一種',
  statement: '把八張圖片分到它需要的替代文字：裝飾（alt=""，讓螢幕閱讀器略過）、資訊（說出圖片傳達的內容）或功能（說出按下去做什麼）。',
  items: Object.keys(ALT_ANSWER),
  categories: [
    { id: 'decorative', label: '裝飾：alt=""' },
    { id: 'informative', label: '資訊：說出內容' },
    { id: 'functional', label: '功能：說出用途' },
  ],
  answer: ALT_ANSWER,
  hints: [
    '先問：這張圖片是連結或按鈕嗎？是的話，替代文字要說出按下去做什麼。',
    '不是連結或按鈕時再問：拿掉這張圖片，讀者會少知道什麼嗎？不會少的，就是裝飾。',
    '旁邊的文字已經說了同一件事時，圖片是重複的資訊，也當成裝飾。',
  ],
  explanation: '裝飾：波浪線只是分隔，海浪照片只是氣氛（橫幅要說的都已經是 HTML 文字），購物車小圖和按鈕文字說的是同一件事，三者都寫 alt=""，讓螢幕閱讀器略過，不必多聽一段沒有新資訊的話。資訊：書封讓讀者認出這本書，地圖是頁面上唯一寫出位置的地方，長條圖比較了三本書的銷量，拿掉它們讀者就少知道一件事，所以替代文字要說出它們傳達的內容，例如地圖寫「島嶼書店位在燈塔路與港口街的轉角」，而不是「地圖」。長條圖這類複雜的圖，替代文字說出重點，完整的數字另外用表格或文字提供。功能：標誌連結與放大鏡按鈕的作用是按下去，替代文字要說出用途，「島嶼書店首頁」「搜尋」，而不是「藍色的圓形標誌」「放大鏡」。同一張圖片放在不同的地方，替代文字可能不同：同一個購物車小圖，單獨放在按鈕裡、旁邊沒有文字時，就成了功能圖片。',
  mistakes: [
    { answer: { ...ALT_ANSWER, 'pic-cart': 'functional' }, rule: 'classify.category', why: '它在按鈕裡，就以為要寫用途；但按鈕已經有「加入購物車」四個字，圖片再寫一次，螢幕閱讀器會念成「購物車 加入購物車」。用途由文字說出，圖片是重複的，alt="" 即可。' },
    { answer: { ...ALT_ANSWER, 'pic-logo': 'informative' }, rule: 'classify.category', why: '把標誌當成一般的圖，寫「島嶼書店的標誌」；但它是一個連結，讀者需要知道按下去去哪裡，替代文字要寫「島嶼書店首頁」。' },
    { answer: { ...ALT_ANSWER, 'pic-hero': 'informative' }, rule: 'classify.category', why: '照片很大、很顯眼，就以為要描述；但橫幅要傳達的都已經是 HTML 文字，海浪照片只是氣氛，描述它只會讓螢幕閱讀器的讀者多聽一段和書展無關的話。' },
  ],
};

export const UI11: LessonContent = {
  lessonId: 'UI11',
  motivation: '島嶼書店的工具列上，一排小圖示看起來很精簡：放大鏡、購物車、一本打開的書、一個鈴鐺。可是第一次來的讀者猜不出那本書和那個鈴鐺是做什麼的，用螢幕閱讀器的讀者只聽到「按鈕、按鈕、按鈕」，書封的替代文字又只寫著「圖片」。這一課讓一組圖示長得像一家人，判斷哪些圖示需要加上文字，讓每個只有圖示的按鈕都有名稱，並替圖片寫出合適的替代文字。學完後你能檢查一組圖示的一致性，並找出需要加上文字的圖示。',
  sections: [
    {
      id: 'ui11-signs', title: '圖示是符號，圖像是內容',
      blocks: [
        { type: 'p', text: '圖示（icon）是代表一個動作或一樣東西的小符號：放大鏡代表搜尋，購物車代表購物車。圖像（image）則是內容本身：書封、照片、地圖、圖表。兩者有一個共同點：它們都不是文字。看得見的人從形狀理解它們，用螢幕閱讀器（screen reader）的人只能從頁面寫給它們的文字理解：按鈕的名稱，或圖片的替代文字。這一課的每個主題，都在處理「看的人」與「聽的人」各自需要什麼。' },
        { type: 'p', text: '圖示的好處是小、快、不必翻譯：一排圖示占的空間比一排文字少，讀者看熟了，掃一眼就找得到。代價是意思要靠學習：讀者只認得自己在許多地方看過的圖示，而同一個圖形在不同網站可能代表不同的事。所以圖示設計有兩個問題要分開回答：這組圖示看起來是不是一家人？每個圖示單獨出現時，讀者看得懂嗎？' },
        { type: 'p', text: '第一個問題延續上一課的相似性（similarity）：外觀相同的東西被看成同一種，所以一組圖示要用同樣的尺寸與線條，不同的外觀會被讀成不同的意思。這一課要回答四件事：' },
        { type: 'table', head: ['問題', '看的是什麼', '性質'], rows: [
          ['一組圖示是否一致', '同一個尺寸、同一個筆畫', 'B 本課規範'],
          ['只有圖示的按鈕叫什麼', '無障礙名稱（accessible name）', '標準：WCAG 4.1.2、2.5.3'],
          ['哪些圖示要加上文字', '讀者普遍認得的，與不常見的', 'C 設計指引'],
          ['圖片的替代文字怎麼寫', '裝飾、資訊、功能三種作用', '標準：WCAG 1.1.1；寫法要判斷'],
        ] },
        { type: 'callout', tone: 'note', title: '這一課的檢查怎麼標示', text: '設計檢查前面有分類標籤：圖示的尺寸與筆畫一致是「B 本課規範」，圖示和底色至少 3:1 也是本課規範（下面會說明為什麼不標成標準）。名稱（`name`）與文字（`text`）是一般的頁面檢查，沒有分類標籤，所以檢查的說明直接寫出它的性質：按鈕要有名稱是標準（WCAG 4.1.2），不常見的圖示要顯示文字是設計指引。控制項只能改 CSS，改不了 HTML 的 `aria-label` 與 `alt`；這兩件事用兩個版本的頁面、個案分析練習與測驗來學，不需要你寫任何 HTML。' },
      ],
    },
    {
      id: 'ui11-set', title: '一組圖示：同一個尺寸，同一個筆畫',
      blocks: [
        { type: 'p', text: '一套圖示通常畫在同樣大小的畫布上，例如 24 × 24，四周留一點邊，讓每個圖示看起來一樣大。顯示時只用幾個固定的尺寸，這組尺寸稱為尺寸格（size grid）。本課的尺寸格是 16、20、24px：16px 用在文字旁的小標示，20px 用在密集的清單，24px 用在主要的工具列。線條的粗細稱為筆畫（stroke），同一套圖示用同一個筆畫，看起來才是同一隻手畫的。' },
        { type: 'p', text: '下面的範例把尺寸與筆畫做成兩個設計 token（design token）：有名字的設計值，所有圖示都用同一個名字，改一次就全部跟著變。這是中階的範例，面板下方產生的 CSS 每一行上面都有註解，寫出它來自哪個控制項。' },
        { type: 'example', id: 'ui11-icon-set' },
        { type: 'p', text: '讀產生的 CSS：`:root` 裡只有兩行，`--icon-size` 與 `--icon-stroke`；頁面自己的樣式寫著 `width: var(--icon-size)`、`stroke-width: var(--icon-stroke)`，所以五個圖示讀的是同一個值。把尺寸拉到 16px，五個一起變小；再把筆畫拉到 3px，小圖示的線條擠成一團，這就是為什麼小尺寸常配比較細的筆畫。下面一列混用了兩套圖示：收藏與分享比較小、比較細，收藏還是實心的。單看每個都沒錯，放在一起，眼睛會以為那兩個是不同等級、不同狀態的功能。（範例下方的事實清單只對起始的設定成立。）' },
        { type: 'p', text: '筆畫要和尺寸一起看。圖示畫在 24 × 24 的畫布上，筆畫 2 顯示成 24px 時是 2px，顯示成 20px 時只有約 1.67px。所以兩個圖示的筆畫寫成同一個值，只有在尺寸也相同時，看起來才一樣粗。本課的檢查分別確認尺寸在尺寸格上、整組尺寸相同、整組筆畫相同，三者都是本課規範（B）：16、20、24px 與筆畫 2px 是本課的選擇，不是業界一律的標準，別的團隊可能用 20px 配 1.5px，或另一組尺寸。' },
        { type: 'callout', tone: 'warning', title: '從兩套圖示庫各拿幾個', text: '缺一個圖示時，最快的做法是從另一套圖示庫找一個長得像的：尺寸差一點、筆畫細一點、轉角是方的而不是圓的，或者一套是線條、一套是實心。很多介面用「實心」表示「已選取」（例如已收藏的愛心），混用之後，讀者會以為實心的那個代表某種狀態。缺圖示時，先在原來那一套裡找；真的沒有，就照同一套的畫布、筆畫與轉角重新畫一個。' },
      ],
    },
    {
      id: 'ui11-button-names', title: '只有圖示的按鈕：名稱從哪裡來',
      blocks: [
        { type: 'p', text: '螢幕閱讀器念到一個按鈕時，念的是它的角色（按鈕）與名稱，例如「搜尋，按鈕」。這個名稱稱為無障礙名稱（accessible name）。WCAG 4.1.2 名稱、角色、值（Name, Role, Value，A 級）要求每個介面元件的名稱與角色都能由程式取得。只有圖示的按鈕最容易違反：圖示通常以 `aria-hidden="true"` 藏起來（它只是裝飾，不必念），按鈕裡就沒有任何文字，螢幕閱讀器只念得出「按鈕」。' },
        { type: 'p', text: '名稱常見的來源有三種：' },
        { type: 'list', ordered: true, items: [
          '看得見的文字：按鈕裡的文字就是名稱，看的人與聽的人讀到同一件事，是最簡單也最可靠的做法。',
          '`aria-label`：寫在按鈕上的屬性，只給輔助科技（assistive technology）讀，畫面上看不到；適合常見、只放圖示的按鈕。',
          '視覺上隱藏（visually hidden）的文字：用 CSS 把文字縮到看不見，但仍留在頁面的結構裡，螢幕閱讀器念得到；適合名稱比畫面上的提示更長的時候，例如「購物車，裡面有 3 本書」。',
        ] },
        { type: 'example', id: 'ui11-names' },
        { type: 'p', text: '畫面上，舊版與新版的搜尋與購物車幾乎一模一樣；名稱卻一個是空的，一個是「搜尋」。這就是只看畫面檢查不出來的問題：設計稿要替每個只有圖示的按鈕寫出它的名稱，交給工程實作。要注意 `display: none` 與視覺上隱藏不同：`display: none`（以及 `visibility: hidden`）會把文字從無障礙樹（accessibility tree）拿掉，看的人看不到，聽的人也聽不到；如果那段文字是按鈕唯一的名稱來源，藏起它，按鈕就沒有名稱了。' },
        { type: 'p', text: '最下面那個按鈕有名稱，卻有另一個問題：畫面寫「搜尋」，名稱是「尋找書籍」。WCAG 2.5.3 標籤在名稱裡（Label in Name，A 級）要求，元件上看得見的文字要包含在它的名稱裡，最好放在名稱的開頭。用語音控制（voice control）的人會說出他看到的字，例如「按搜尋」；名稱裡沒有「搜尋」，電腦就找不到這個按鈕。修正的方法是拿掉 `aria-label`，讓看得見的「搜尋」直接成為名稱；需要更多說明時，寫成以「搜尋」開頭的名稱。' },
        { type: 'callout', tone: 'warning', title: '藏起文字，也藏起了名稱', text: '為了讓工具列看起來精簡，把按鈕的文字設成 `display: none`：如果按鈕沒有 `aria-label`，它就從「到貨通知，按鈕」變成「按鈕」。只想在畫面上省空間、名稱要留著時，用 `aria-label` 或視覺上隱藏的文字；而 `title` 屬性的提示只在滑鼠停留時出現，觸控與鍵盤的使用者通常看不到，不要把它當成唯一的名稱。' },
      ],
    },
    {
      id: 'ui11-labels', title: '哪些圖示要加上文字',
      blocks: [
        { type: 'p', text: '有名稱只解決了聽的人的問題，看畫面的人仍要看懂圖示。少數圖示被讀者在許多網站學會了，例如頁首的放大鏡（搜尋）、對話框角落的 X（關閉）、手機版左上角的三條橫線（選單）；這些只是常見的例子，不是一份標準清單。不常見的圖示，或常見的圖形用在不同的意思上，旁邊要加上看得見的文字。判斷時可以問：' },
        { type: 'list', items: [
          '第一次來的讀者只看圖示，說得出按下去會發生什麼嗎？',
          '這個圖形在別處有沒有更常見的另一個意思？（書封上的放大鏡會被當成搜尋。）',
          '按錯的代價大不大？刪除、付款這種難以挽回的動作，不論圖示多常見，都寫出文字。',
          '空間夠不夠？夠的話，常見的圖示加上文字也很好；圖示幫讀者快速找到位置，文字確保讀者看懂。',
        ] },
        { type: 'p', text: '這是設計指引（C），不是標準：「常見」依讀者、地區、年齡與網站類型而不同，三條橫線對不常上網的讀者就不一定清楚。所以它沒有唯一正確的答案，最可靠的方法是請幾位沒看過這個畫面的人說說每個圖示的意思。圖示旁有文字時，名稱就來自那段文字，圖示本身改用 `aria-hidden="true"` 藏起來，免得螢幕閱讀器念兩次。' },
        { type: 'p', text: '圖示也要看得清楚。WCAG 1.4.11 非文字對比（Non-text Contrast，AA 級）要求，讀者需要靠它才能理解或操作的圖形，和相鄰的顏色至少 3:1。只有圖示的按鈕，讀者要靠圖示才知道按鈕是什麼，這條標準就適用；圖示旁已經有看得見的文字時，資訊由文字傳達，圖示不是唯一的線索，標準不要求它達到 3:1；已停用的元件也不在要求內。本課的練習把同一個數字套用到工具列的每一個圖示，有沒有文字都一樣，這比標準的範圍廣，所以標成本課規範（B）。這個檢查讀的是圖示的 `color`：頁面讓圖示的線條使用目前的文字顏色（`currentColor`），所以失敗訊息會把它稱為「文字」的顏色。' },
        { type: 'p', text: '下面是島嶼書店的八個圖示。個案分析練習要依卡片寫明的位置與用途，判斷哪些可以只放圖示、哪些需要文字。' },
        { type: 'example', id: 'ui11-icons' },
        { type: 'callout', tone: 'tip', title: '動手試：遮住文字問一個人', text: '拿一個你常用的購物或訂票畫面，把工具列的文字遮起來，請一位沒用過它的人說出每個圖示的意思。說錯或猶豫的那幾個，就是需要文字的圖示；說對的，也要確認它們在你的網站上是同一個意思。' },
      ],
    },
    {
      id: 'ui11-alt-text', title: '圖像的替代文字',
      blocks: [
        { type: 'p', text: 'WCAG 1.1.1 非文字內容（Non-text Content，A 級）要求，圖片這類非文字的內容要有文字替代，而且替代的是它在頁面上的作用。HTML 的圖片用 `alt` 屬性寫替代文字（alternative text）。同一張圖片放在不同地方，作用不同，替代文字也不同：' },
        { type: 'table', head: ['作用', '島嶼書店的例子', '替代文字'], rows: [
          ['裝飾（decorative）：拿掉它，讀者不會少知道什麼', '標題下的波浪線、按鈕文字旁的小圖', '`alt=""`：空字串，螢幕閱讀器略過它'],
          ['資訊（informative）：傳達內容', '書封、標出位置的地圖、銷量長條圖', '說出它傳達了什麼，不寫「圖片」'],
          ['功能（functional）：連結或按鈕', '可以回首頁的標誌、當成搜尋按鈕的放大鏡', '說出按下去做什麼：「島嶼書店首頁」「搜尋」'],
        ] },
        { type: 'example', id: 'ui11-images' },
        { type: 'p', text: '兩個版本看起來一模一樣。舊版的書封寫「圖片」，螢幕閱讀器已經會說它是一張圖片，這兩個字沒有任何新資訊；標誌連結寫「logo」，說的是圖片是什麼，讀者想知道的卻是按下去會去哪裡；波浪線完全沒有 `alt`，有些螢幕閱讀器會改念圖片的檔名。新版的書封說出畫面的內容，標誌說出用途，波浪線以 `alt=""` 讓螢幕閱讀器略過。注意空字串和沒有 `alt` 不同：`alt=""` 是明確地說「這是裝飾」。' },
        { type: 'p', text: '寫資訊圖片的替代文字時，想像你在電話裡向對方說明這張圖：說重點，不說「這是一張……的照片」；周圍文字已經說過的，不必重複。複雜的圖（長條圖、流程圖）用一兩句說出重點，完整的數字另外放在表格或文字裡。' },
        { type: 'p', text: 'WCAG 1.4.5 文字的圖像（Images of Text，AA 級）要求，能用文字呈現的資訊就用真正的文字，不要做成圖片：圖片裡的字不能放大到清楚、不能換顏色與字體，也不能被搜尋或翻譯。例外有兩種：讀者可以自己調整那張圖片的文字呈現；或那種呈現方式是必要的，例如標誌（logotype）。週末書展的橫幅「全館 85 折」應該是放在背景圖或色塊上的 HTML 文字；就算替代文字寫得很好，滿足了 1.1.1，做成圖片的字仍然不符合 1.4.5。' },
        { type: 'callout', tone: 'warning', title: '替代文字寫「圖片」或檔名', text: '「圖片」「照片」「IMG_0231.jpg」「banner」都沒有說出圖片的作用：讀者只知道這裡有一張圖，不知道它說了什麼、按下去會去哪裡。另一個常見的錯誤剛好相反：替每一張裝飾圖都寫上長長的描述，螢幕閱讀器的讀者得一張一張聽完，才找得到真正的內容。' },
        { type: 'p', text: '下面是島嶼書店頁面上的八張圖片。個案分析練習要依每張圖片在頁面上的作用，分到裝飾、資訊或功能。' },
        { type: 'example', id: 'ui11-pictures' },
      ],
    },
    {
      id: 'ui11-review', title: '檢查一組圖示與圖片',
      blocks: [
        { type: 'p', text: '把這一課串起來，檢查一個畫面的圖示與圖片，可以照這個順序：' },
        { type: 'list', ordered: true, items: [
          '列出同一組的圖示：尺寸是不是同一格、筆畫是不是同一個值、是不是來自同一套？',
          '找出只有圖示的按鈕：每一個都有名稱嗎？名稱包含畫面上看得見的字嗎？',
          '遮住文字看每個圖示：讀者猜不到意思的，加上看得見的文字。',
          '只有圖示的按鈕，圖示和相鄰的顏色至少 3:1 嗎？',
          '逐張看圖片：它是裝飾、資訊還是功能？替代文字照作用寫；能用文字呈現的字，不做成圖片。',
        ] },
        { type: 'p', text: '這一課引用的 WCAG 準則與等級：' },
        { type: 'table', head: ['準則', '等級', '這一課的用法'], rows: [
          ['1.1.1 非文字內容（Non-text Content）', 'A', '圖片的替代文字照作用寫：裝飾、資訊、功能'],
          ['1.4.5 文字的圖像（Images of Text）', 'AA', '能用文字呈現的就用文字；標誌是例外'],
          ['1.4.11 非文字對比（Non-text Contrast）', 'AA', '讀者需要靠它理解或操作的圖示，至少 3:1'],
          ['2.5.3 標籤在名稱裡（Label in Name）', 'A', '名稱包含看得見的文字'],
          ['4.1.2 名稱、角色、值（Name, Role, Value）', 'A', '只有圖示的按鈕也要有名稱'],
        ] },
        { type: 'p', text: '頁面的檢查量得到尺寸、筆畫、名稱、文字是否畫出來與顏色的對比，量不到「這個圖示的意思清不清楚」：那依讀者、文化與情境而定，所以由個案分析練習與測驗處理，參考答案的理由寫在解說裡。' },
        { type: 'callout', tone: 'warning', title: '有名稱，不代表名稱是對的', text: '名稱的檢查只確認按鈕念得出題目寫好的那幾個字。在你自己的畫面上，名稱可能存在卻沒有用，例如每個按鈕都叫「按鈕」「圖示」，或標誌連結叫「logo」。所以檢查是必要條件，不是證明：念一遍每個名稱，問自己聽的人能不能只靠它知道按下去會發生什麼。' },
      ],
    },
  ],
  examples: [],
  exercises: [],
  quiz: [
    {
      id: 'ui11-q-set', prompt: '島嶼書店的工具列有五個圖示：三個是 24px、筆畫 2px 的線條，新加的兩個是 20px、筆畫 1.5px，其中一個還是實心。依本課的看法，下面哪個說法最恰當？',
      options: [
        '沒有關係：每個圖示的意思都清楚，尺寸與筆畫不會影響讀者',
        '同一組圖示應該用同一個尺寸與同一個筆畫；這是本課規範（B），不是 WCAG 的要求，但混用會讓新加的兩個看起來像另一種東西',
        'WCAG 規定所有圖示都必須是 24px、筆畫 2px',
        '只要把新加的兩個圖示的顏色改深一點，就看不出尺寸與筆畫的差別',
      ],
      answer: 1,
      explanation: '依相似性，外觀相同的東西被看成同一種，大小、粗細、線條或實心不同，會被讀成不同等級或不同狀態的功能，所以一組圖示要用同一個尺寸與筆畫。24px 與 2px 是本課的選擇（B），WCAG 沒有規定圖示的尺寸與筆畫。顏色加深改不了形狀與粗細的差別，反而讓那兩個更突出。',
    },
    {
      id: 'ui11-q-name', prompt: '下面四個按鈕裡都有一個圖示，圖示的 svg 都有 aria-hidden="true"。哪一個按鈕沒有無障礙名稱（accessible name）？',
      options: [
        '按鈕有 aria-label="搜尋"，裡面只有圖示',
        '按鈕裡除了圖示，還有一段視覺上隱藏（visually hidden）的文字「購物車」',
        '按鈕裡除了圖示，還有一段看得見的文字「到貨通知」',
        '按鈕裡除了圖示，還有一段文字「試閱」，但那段文字被設成 display: none',
      ],
      answer: 3,
      explanation: 'display: none 會把文字從無障礙樹拿掉，看的人看不到，螢幕閱讀器也念不到，這個按鈕只剩「按鈕」，違反 WCAG 4.1.2（A 級）。aria-label 是只給輔助科技讀的名稱；視覺上隱藏的文字畫面上看不到，但仍在頁面結構裡，念得到；看得見的文字是最直接的名稱來源。',
    },
    {
      id: 'ui11-q-label-in-name', prompt: '搜尋按鈕畫面上寫著「搜尋」，HTML 卻有 aria-label="尋找書籍"。主要的問題是什麼？',
      options: [
        '名稱不包含看得見的文字，不符合 WCAG 2.5.3 Label in Name（A 級）：用語音控制說「按搜尋」的人找不到它；應該拿掉 aria-label，或改成以「搜尋」開頭的名稱',
        '沒有問題：aria-label 比畫面上的字更完整，螢幕閱讀器念得更清楚',
        '問題在對比：按鈕文字必須達到 AAA',
        '這個按鈕沒有名稱，不符合 WCAG 4.1.2',
      ],
      answer: 0,
      explanation: '按鈕有名稱「尋找書籍」，所以 4.1.2 沒有問題；問題在名稱和看得見的字不一致。2.5.3 要求名稱包含畫面上的文字，最好放在開頭，因為語音控制的使用者會說出他看到的字。看的人與聽的人讀到不同的字也會造成困惑。拿掉 aria-label，看得見的「搜尋」就是名稱。',
    },
    {
      id: 'ui11-q-heart', prompt: '島嶼書店的書卡右上角有一個愛心圖示，按下去會把書加入「想讀清單」。依本課的設計指引，最好的做法是哪一個？',
      options: [
        '只放愛心：愛心是通用的圖示，每個讀者都知道它的意思',
        '只放愛心，再加上 title 屬性，讓滑鼠停上去時出現說明',
        '愛心旁加上看得見的文字「想讀」，讓按鈕的名稱也是這兩個字',
        '把愛心放大到 32px，讀者就看得懂了',
      ],
      answer: 2,
      explanation: '愛心在不同網站代表「喜歡」「收藏」「想讀」，讀者只看圖示猜不準，所以加上看得見的文字；名稱來自那段文字，看的人與聽的人讀到同一件事。title 的提示只在滑鼠停留時出現，觸控與鍵盤的使用者看不到。放大只讓圖示更醒目，不會讓意思更清楚。這是設計指引（C），不是標準。',
    },
    {
      id: 'ui11-q-decorative', prompt: '下面哪一張圖片的替代文字最適合寫成 alt=""？',
      options: [
        '書頁上的書封，讀者靠它認出這本書',
        '頁首的書店標誌，它是連結，按下去回到首頁',
        '「加入購物車」按鈕裡、文字前面的購物車小圖',
        '門市頁上標出書店位置的地圖，頁面上沒有其他文字寫出地址',
      ],
      answer: 2,
      explanation: '按鈕的文字已經說出「加入購物車」，小圖是重複的資訊，寫 alt="" 讓螢幕閱讀器略過，免得念兩次。書封與地圖傳達了內容，是資訊圖片，要說出它們傳達了什麼；標誌連結是功能圖片，要說出按下去去哪裡。三者寫成 alt="" 都會讓讀者少知道一件事。',
    },
    {
      id: 'ui11-q-logo', prompt: '頁首左上角的島嶼書店標誌是一個連結，按下去回到首頁。它的 alt 最適合怎麼寫？',
      options: [
        '「島嶼書店首頁」：說出按下去會去哪裡',
        '「圖片」：讓螢幕閱讀器知道這裡有一張圖',
        '「藍色圓形標誌，裡面有一座白色的島」：把畫面描述清楚',
        'alt=""：標誌只是裝飾',
      ],
      answer: 0,
      explanation: '連結裡的圖片是功能圖片，它的替代文字就是連結的名稱，要說出用途。「圖片」沒有任何資訊，螢幕閱讀器本來就會說這是圖片；描述標誌的外觀，讀者仍不知道按下去會發生什麼；寫成 alt="" 時連結沒有名稱，違反 4.1.2。這三種寫法都依 WCAG 1.1.1（A 級）判斷。',
    },
    {
      id: 'ui11-q-images-of-text', prompt: '週末書展的橫幅，設計師把「全館 85 折」整句做成一張圖片。關於 WCAG 1.4.5 文字的圖像（Images of Text，AA 級），下面哪一句正確？',
      options: [
        '只要 alt 寫了「全館 85 折」，就符合 1.4.5，做成圖片沒有任何問題',
        '1.4.5 禁止網頁上出現任何含有文字的圖片，連標誌也不行',
        '1.4.5 是 A 級，每一個網站都必須優先處理',
        '能用文字呈現的就用 HTML 文字，放在背景圖或色塊上；像標誌這種文字的呈現方式是必要的，屬於例外',
      ],
      answer: 3,
      explanation: '1.4.5 是 AA 級：能用文字呈現的資訊要用真正的文字，因為圖片裡的字不能放大到清楚，也不能換顏色、字體或被翻譯。alt 滿足的是 1.1.1 的文字替代，不能取代 1.4.5。例外是讀者能自己調整那張圖片的文字，或呈現方式是必要的，例如標誌（logotype），所以不是所有含字的圖片都被禁止。',
    },
    {
      id: 'ui11-q-contrast', prompt: '依 WCAG 1.4.11 非文字對比（Non-text Contrast，AA 級），下面哪一個圖示需要和相鄰的顏色至少 3:1？',
      options: [
        '「加入購物車」按鈕裡、文字前面的購物車小圖',
        '頁首只有圖示的購物車按鈕：讀者要靠這個圖示才知道按鈕是什麼',
        '書頁標題下方的波浪分隔線',
        '已經停用（disabled）的「到貨通知」按鈕上的鈴鐺',
      ],
      answer: 1,
      explanation: '1.4.11 要求「需要靠它才能理解或操作」的圖形達到 3:1。只有圖示的購物車按鈕，圖示就是它唯一的視覺線索。按鈕文字旁的小圖不是唯一的線索，資訊由文字傳達；波浪線是裝飾；停用的元件是 1.4.11 明訂的例外。本課的練習把 3:1 套用到工具列的每個圖示，那是本課規範（B），比標準的範圍廣。',
    },
  ],
  webCode: {
    modes: ['beginner', 'intermediate'],
    examples: [setExample, namesExample, imagesExample],
    exercises: [setExercise, labelsExercise],
  },
  cases: { scenarios: [icons, pictures], exercises: [iconTextExercise, altKindExercise] },
};
