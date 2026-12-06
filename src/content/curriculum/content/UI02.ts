import type { LessonContent } from '../schema';
import type { CaseExercise, CaseScenario } from '@/lib/case/types';
import { designExample, designExercise } from '@/lib/webcode/controls';
import type { WebControl } from '@/lib/webcode/lesson';

/*
 * UI02 visual hierarchy: size, weight, contrast and position (UI-1). A beginner lesson of the ui-design island taught with
 * the design control panel (W18, mode beginner: the learner moves controls, the generated CSS is shown and collapsible).
 * The running example is 島嶼書店 (the frontend island's fictional bookshop) seen as a design problem: a book card, its
 * primary and secondary buttons, a mobile book page and a checkout page. Hierarchy checks are guidance (C, W16 rank by
 * font size, weight, contrast and position); text contrast is a standard (A, W15 contrast, WCAG AA for normal and large
 * text). The optional case-analysis part (CA1) orders a checkout page's elements by this lesson's attention model, a
 * weighted table that the text labels as a teaching model, and asks which element the model puts first after a redesign
 * (computed by the engine from the table). Pages, prices and scores are illustrative data.
 */

/** A page of the bookshop: its own styles first, then style.css (the panel's CSS applies last). */
const page = (title: string, style: string, body: string) => `<!DOCTYPE html>
<html lang="zh-Hant">
<head>
  <title>${title}｜島嶼書店</title>
  <style>
${style}
  </style>
  <link rel="stylesheet" href="style.css">
</head>
<body>
${body}
</body>
</html>`;

const BASE = '    body { margin: 0; padding: 16px; font-family: sans-serif; color: #1d2b42; background: #f4f6f9; }';
const BOOK = '潮間帶觀察手記';

// ---- examples -----------------------------------------------------------------------------------------------------
const squintPage = page('眯眼測試', `${BASE}
    .cols { display: flex; flex-wrap: wrap; gap: 16px; }
    .col { width: 260px; }
    .tag { margin: 0 0 8px; font-size: 14px; }
    .card { padding: 16px; background: #ffffff; border: 1px solid #d5dbe3; filter: blur(var(--squint)); }
    .info > * { margin: 0 0 8px; line-height: 1.3; }
    .card button { margin: 8px 8px 0 0; padding: 8px 12px; border: 2px solid transparent; border-radius: 6px; font: inherit; font-size: 16px; }
    .flat .title, .flat .price, .flat .desc { font-size: 16px; font-weight: 400; color: #5b6472; }
    .flat button { background: #e8edf3; color: #1d2b42; }
    .layered .title { font-size: 24px; font-weight: 700; }
    .layered .price { font-size: 20px; font-weight: 700; }
    .layered .desc { font-size: 14px; font-weight: 400; color: #5b6472; }
    .layered .buy { background: #1e5bb8; color: #ffffff; }
    .layered .save { background: #ffffff; color: #1e5bb8; border-color: #1e5bb8; }`, `  <div class="cols">
    <div class="col">
      <p class="tag">平的版本</p>
      <article class="card flat">
        <div class="info">
          <h2 class="title">${BOOK}</h2>
          <p class="price">NT$ 380</p>
          <p class="desc">跟著退潮走進礁岩，認識四十種常見的海岸生物。</p>
        </div>
        <button class="buy" type="button">加入購物車</button>
        <button class="save" type="button">加入收藏</button>
      </article>
    </div>
    <div class="col">
      <p class="tag">有層級的版本</p>
      <article class="card layered">
        <div class="info">
          <h2 class="title">${BOOK}</h2>
          <p class="price">NT$ 380</p>
          <p class="desc">跟著退潮走進礁岩，認識四十種常見的海岸生物。</p>
        </div>
        <button class="buy" type="button">加入購物車</button>
        <button class="save" type="button">加入收藏</button>
      </article>
    </div>
  </div>`);
const squintControl: WebControl = { id: 'squint', label: '眯眼的程度（模糊）', target: { variable: '--squint' }, input: 'length', unit: 'px', min: 0, max: 8, step: 1 };
const squint = designExample({
  id: 'ui02-squint', title: '眯眼測試：同一張書卡的兩個版本',
  description: '左邊的書卡每一樣都一樣大、一樣灰，右邊的書卡排出了主次。拉動「眯眼的程度」，兩張卡片會一起變模糊，像眯起眼睛看畫面一樣；拉到 4px 左右，比較兩邊還認得出什麼。',
  files: { html: squintPage },
  design: { mode: 'beginner', controls: [squintControl], initial: { squint: 0 } },
  observe: [
    { check: 'style', selector: '.flat .info > *', property: 'font-size', value: '16px', every: true, label: '平的版本：書名、價格、簡介都是 16px，沒有一樣比較大' },
    { check: 'rank', category: 'C', selectors: ['.layered .title', '.layered .price', '.layered .desc'], by: 'font-size', label: '有層級的版本：書名、價格、簡介的字級由大到小' },
    { check: 'rank', category: 'C', selectors: ['.layered .title, .layered .price', '.layered .desc'], by: 'font-weight', label: '有層級的版本：書名與價格是粗體，簡介是一般字重' },
  ],
});

const levelsPage = page(BOOK, `${BASE}
    .card { max-width: 320px; padding: 16px; background: #ffffff; border: 1px solid #d5dbe3; }
    .title { margin: 0 0 4px; font-size: 16px; font-weight: 400; line-height: 1.3; }
    .author { margin: 0 0 8px; font-size: 14px; color: #5b6472; }
    .price { margin: 0 0 8px; font-size: 16px; font-weight: 400; }
    .desc { margin: 0; font-size: 14px; line-height: 1.6; color: #5b6472; }`, `  <article class="card">
    <h2 class="title">${BOOK}</h2>
    <p class="author">島嶼自然寫作社 著</p>
    <p class="price">NT$ 380</p>
    <p class="desc">跟著退潮走進礁岩，認識四十種常見的海岸生物，書末附手繪圖鑑與三條觀察路線。</p>
  </article>`);
const levelsTitle: WebControl = { id: 'title-size', label: '書名的字級', target: { selector: '.title', property: 'font-size' }, input: 'length', unit: 'px', min: 12, max: 32, step: 1 };
const levelsPriceWeight: WebControl = { id: 'price-weight', label: '價格的字重', target: { selector: '.price', property: 'font-weight' }, input: 'weight', values: [400, 700] };
const levels = designExample({
  id: 'ui02-levels', title: '差 1px 的層級',
  description: '書名 17px、價格 16px 而且是粗體，作者與簡介 14px。先眯眼看看第一眼落在哪裡，再調整「書名的字級」與「價格的字重」，比較主角什麼時候換人。',
  files: { html: levelsPage },
  design: { mode: 'beginner', controls: [levelsTitle, levelsPriceWeight], initial: { 'title-size': 17, 'price-weight': 700 } },
  observe: [
    { check: 'rank', category: 'C', selectors: ['.title', '.price', '.author, .desc'], by: 'font-size', label: '依字級排，書名（17px）、價格（16px）、作者與簡介（14px）確實由大到小' },
    { check: 'rank', category: 'C', selectors: ['.price', '.title'], by: 'font-weight', label: '價格是粗體（700），書名是一般字重（400）：價格的筆畫比書名粗' },
    { check: 'contrast', category: 'A', selector: '.desc', label: '簡介的灰字 #5b6472 在白底上仍達到 WCAG AA 的對比（下一節說明）' },
  ],
});

const buttonsPage = page(BOOK, `${BASE}
    .banner { padding: 12px 16px; background: #4f8ff7; }
    .sale-title { margin: 0 0 4px; font-size: 24px; font-weight: 400; line-height: 1.3; color: #ffffff; }
    .sale-note { margin: 0; font-size: 14px; color: #ffffff; }
    .card { margin-top: 16px; padding: 16px; background: #ffffff; border: 1px solid #d5dbe3; }
    .title { margin: 0 0 4px; font-size: 22px; font-weight: 700; line-height: 1.3; }
    .price { margin: 0 0 12px; font-size: 18px; font-weight: 700; }
    .primary, .secondary { margin: 0 8px 8px 0; padding: 10px 16px; border: 2px solid #1e5bb8; border-radius: 6px; font: inherit; font-size: 16px; }
    .primary { background-color: #1e5bb8; color: #ffffff; }
    .secondary { background-color: #ffffff; color: #1e5bb8; }
    .tertiary { font-size: 16px; color: #1e5bb8; }`, `  <section class="banner">
    <p class="sale-title">週末書展：全館 85 折</p>
    <p class="sale-note">只到週日晚上十點，自然科普類加贈書籤。</p>
  </section>
  <article class="card">
    <h2 class="title">${BOOK}</h2>
    <p class="price">NT$ 380</p>
    <button class="primary" type="button">加入購物車</button>
    <button class="secondary" type="button">加入收藏</button>
    <a class="tertiary" href="#share">分享這本書</a>
  </article>`);
const primaryBackground: WebControl = { id: 'primary-bg', label: '主要按鈕的底色', target: { selector: '.primary', property: 'background-color' }, input: 'color' };
const saleSize: WebControl = { id: 'sale-size', label: '書展標題的字級', target: { selector: '.sale-title', property: 'font-size' }, input: 'length', unit: 'px', min: 16, max: 32, step: 2 };
const buttons = designExample({
  id: 'ui02-buttons', title: '三種份量的行動，與大型文字的門檻',
  description: '書卡上有三個行動：實心的「加入購物車」、白底藍框的「加入收藏」、只有文字的「分享這本書」。上方的書展橫幅用同一個藍底，配了 24px 的標題與 14px 的說明。試著把「主要按鈕的底色」調亮，或把「書展標題的字級」調小。',
  files: { html: buttonsPage },
  design: { mode: 'beginner', controls: [primaryBackground, saleSize], initial: { 'primary-bg': '#1e5bb8', 'sale-size': 24 } },
  observe: [
    { check: 'rank', category: 'C', selectors: ['.primary', '.secondary, .tertiary'], by: 'contrast', part: 'background', label: '主要按鈕的底色和白色卡片的對比最高；次要按鈕與文字連結的底色和卡片相同' },
    { check: 'contrast', category: 'A', selector: '.primary', label: '主要按鈕的白字在深藍底上達到 WCAG AA' },
    { check: 'contrast', category: 'A', selector: '.secondary', label: '次要按鈕的藍字在白底上也達到 WCAG AA' },
    { check: 'contrast', category: 'A', selector: '.sale-title', label: '書展標題 24px 是大型文字：白字在 #4f8ff7 上是 3.17:1，達到大型文字的 AA（3:1）' },
  ],
});

const pathPage = page(BOOK, `    body { margin: 0; padding: 16px; font-family: sans-serif; color: #1d2b42; background: #ffffff; }
    .layout { display: flex; flex-wrap: wrap; gap: 16px; }
    .cover { width: 160px; height: 220px; background: #cfe3f5; }
    .info { flex: 1 1 240px; }
    .title { margin: 0 0 4px; font-size: 24px; font-weight: 700; line-height: 1.3; }
    .author { margin: 0 0 8px; font-size: 14px; color: #5b6472; }
    .price { margin: 0 0 12px; font-size: 20px; font-weight: 700; }
    .buy { padding: 10px 16px; border: 0; border-radius: 6px; background: #1e5bb8; color: #ffffff; font: inherit; font-size: 16px; }
    .desc { margin: 16px 0 0; font-size: 15px; line-height: 1.7; }
    .note { margin: 12px 0 0; padding: 8px 12px; font-size: 14px; background-color: #f4f6f9; }`, `  <div class="layout">
    <div class="cover" role="img" aria-label="書封：退潮後的礁岩與一隻寄居蟹"></div>
    <div class="info">
      <h1 class="title">${BOOK}</h1>
      <p class="author">島嶼自然寫作社 著</p>
      <p class="price">NT$ 380</p>
      <button class="buy" type="button">加入購物車</button>
    </div>
  </div>
  <p class="desc">退潮的兩個小時裡，礁岩上會出現一整個小世界：躲在石縫裡的寄居蟹、貼在岩壁上的笠螺、隨著水流張開觸手的海葵。這本書帶你認識四十種常見的海岸生物，也提醒觀察時的安全與禮節。</p>
  <p class="note">滿 NT$ 500 免運費，七天內可以退貨。</p>`);
const noteBackground: WebControl = { id: 'note-bg', label: '免運說明的底色', target: { selector: '.note', property: 'background-color' }, input: 'color' };
const path = designExample({
  id: 'ui02-path', title: '同一本書，寬與窄的閱讀動線',
  description: '島嶼書店的書頁：600px 寬時封面在左、資訊在右；按預覽上方的 360px，版面排成一欄。比較兩種寬度下，書名、價格與「加入購物車」在動線上的位置。',
  files: { html: pathPage },
  design: { mode: 'beginner', controls: [noteBackground], initial: { 'note-bg': '#f4f6f9' } },
  widths: [600, 360],
  observe: [
    { check: 'rank', category: 'C', selectors: ['.cover', '.info'], by: 'left', label: '600px 寬：封面在左、書的資訊在右' },
    { check: 'rank', category: 'C', selectors: ['.title', '.price', '.buy'], by: 'top', label: '書名、價格、加入購物車由上而下排列' },
    { do: 'resize', width: 360 },
    { check: 'rank', category: 'C', selectors: ['.cover', '.info'], by: 'top', label: '360px 寬：資訊移到封面下面，排成一欄' },
    { check: 'rank', category: 'C', selectors: ['.buy', '.desc'], by: 'top', label: '窄的畫面裡，加入購物車仍在長篇簡介之前' },
  ],
});

// ---- exercises ----------------------------------------------------------------------------------------------------
const cardPage = page(BOOK, `${BASE}
    .card { max-width: 320px; padding: 16px; background: #ffffff; border: 1px solid #d5dbe3; }
    .title { margin: 0 0 8px; font-size: 16px; font-weight: 400; line-height: 1.3; color: #1d2b42; }
    .price { margin: 0 0 8px; font-size: 16px; font-weight: 700; line-height: 1.3; color: #1d2b42; }
    .desc { margin: 0; font-size: 14px; line-height: 1.6; color: #1d2b42; }`, `  <article class="card">
    <h2 class="title">${BOOK}</h2>
    <p class="price">NT$ 380</p>
    <p class="desc">跟著退潮走進礁岩，認識四十種常見的海岸生物，書末附手繪圖鑑與三條觀察路線。</p>
  </article>`);
const cardTitleSize: WebControl = { id: 'title-size', label: '書名的字級', target: { selector: '.title', property: 'font-size' }, input: 'length', unit: 'px', min: 12, max: 32, step: 1 };
const cardTitleWeight: WebControl = { id: 'title-weight', label: '書名的字重', target: { selector: '.title', property: 'font-weight' }, input: 'weight', values: [400, 700] };
const cardPriceSize: WebControl = { id: 'price-size', label: '價格的字級', target: { selector: '.price', property: 'font-size' }, input: 'length', unit: 'px', min: 12, max: 32, step: 1 };
const cardDescColor: WebControl = { id: 'desc-color', label: '簡介文字的顏色', target: { selector: '.desc', property: 'color' }, input: 'color' };
const exCard = designExercise({
  id: 'ui02-x-card', title: '書卡的主次',
  statement: '這張書卡的書名、價格與簡介一樣大、一樣深，價格還是粗體，第一眼反而落在價格上。用控制項排出三個層級：書名是主角，價格第二，簡介是輔助資訊。簡介要退後，但仍要讓每個人讀得到。不需要寫 CSS。',
  hints: [
    '先決定順序：書名、價格、簡介。字級依這個順序由大到小，而且相鄰的層級要差得一眼看得出來（例如 24、20、14，而不是 17、16、14）。',
    '粗細也是權重：主角的字重要比簡介重。',
    '簡介用比書名淡的顏色，但在白底上至少要 4.5:1，例如中灰色 #5b6472。',
  ],
  explanation: '參考解答：書名 24px、粗體，價格 20px（頁面原本就是粗體），簡介改成中灰色 #5b6472。三個層級各用不同的手段拉開：書名靠最大的字級與粗體成為主角；價格比書名小一級，但粗體讓它在眯眼時仍然看得到，因為它是決定買不買的資訊；簡介最小、顏色最淡，退到輔助的位置，5.98:1 仍然高於一般文字的 4.5:1。字級選 24、20、14 而不是 17、16、14，是為了讓相鄰的層級一眼就分得出來：檢查只確認順序，差距夠不夠要靠你眯眼判斷。其他設計也會通過，例如書名 28px、價格 18px，或簡介用 #4a5568。這一題的主次是「先知道是哪本書」；促銷頁若以價格為主角，順序就該不同，所以層級的檢查屬於設計指引（C），對比的檢查才是標準（A）。',
  fixed: { html: cardPage },
  design: { mode: 'beginner', controls: [cardTitleSize, cardTitleWeight, cardPriceSize, cardDescColor], initial: { 'title-size': 16, 'title-weight': 400, 'price-size': 16, 'desc-color': '#1d2b42' } },
  solution: { 'title-size': 24, 'title-weight': 700, 'price-size': 20, 'desc-color': '#5b6472' },
  steps: [
    { check: 'rank', category: 'C', selectors: ['.title', '.price', '.desc'], by: 'font-size', label: '書名、價格、簡介的字級由大到小' },
    { check: 'rank', category: 'C', selectors: ['.title', '.desc'], by: 'font-weight', label: '書名的字重比簡介重' },
    { check: 'rank', category: 'C', selectors: ['.title', '.desc'], by: 'contrast', label: '簡介的文字對比比書名低：次要資訊退後' },
    { check: 'contrast', category: 'A', selector: '.desc', label: '簡介文字達到 WCAG AA' },
  ],
  mistakes: [
    { state: { 'title-size': 24, 'title-weight': 700, 'price-size': 20, 'desc-color': '#a3acb9' }, why: '層級對了，但簡介淡到 #a3acb9，在白底上只有 2.29:1，低於一般文字的 4.5:1：視力較弱或在強光下看手機的人讀不到。讓簡介退後，是比書名淡，而不是淡到看不見。', fails: '簡介文字達到 WCAG AA' },
    { state: { 'title-size': 20, 'title-weight': 700, 'price-size': 24, 'desc-color': '#5b6472' }, why: '價格 24px 比書名 20px 還大。促銷頁常這樣做，但這張書卡要讓人先知道是哪一本書，價格是第二層的資訊。', fails: '書名、價格、簡介的字級由大到小' },
    { state: { 'title-size': 24, 'title-weight': 700, 'price-size': 20 }, why: '字級拉開了，簡介卻和書名一樣是最深的 #1d2b42：一大段深色文字份量很重，眯眼時會和書名搶注意。', fails: '簡介的文字對比比書名低：次要資訊退後' },
  ],
});

const buyPage = page(BOOK, `${BASE}
    .card { max-width: 340px; padding: 16px; background: #ffffff; border: 1px solid #d5dbe3; }
    .title { margin: 0 0 4px; font-size: 22px; font-weight: 700; line-height: 1.3; }
    .price { margin: 0 0 8px; font-size: 18px; font-weight: 700; }
    .desc { margin: 0 0 16px; font-size: 14px; line-height: 1.6; color: #5b6472; }
    .buy, .save { margin: 0 8px 0 0; padding: 10px 16px; border: 2px solid #1e5bb8; border-radius: 6px; font: inherit; font-size: 16px; }
    .buy { background-color: #5c9dff; color: #ffffff; }
    .save { background-color: #5c9dff; color: #ffffff; }`, `  <article class="card">
    <h2 class="title">${BOOK}</h2>
    <p class="price">NT$ 380</p>
    <p class="desc">跟著退潮走進礁岩，認識四十種常見的海岸生物。</p>
    <button class="buy" type="button">加入購物車</button>
    <button class="save" type="button">加入收藏</button>
  </article>`);
const buyBackground: WebControl = { id: 'buy-bg', label: '加入購物車的底色', target: { selector: '.buy', property: 'background-color' }, input: 'color' };
const buyText: WebControl = { id: 'buy-color', label: '加入購物車的文字顏色', target: { selector: '.buy', property: 'color' }, input: 'color' };
const saveBackground: WebControl = { id: 'save-bg', label: '加入收藏的底色', target: { selector: '.save', property: 'background-color' }, input: 'color' };
const saveText: WebControl = { id: 'save-color', label: '加入收藏的文字顏色', target: { selector: '.save', property: 'color' }, input: 'color' };
const exButtons = designExercise({
  id: 'ui02-x-buttons', title: '主要按鈕最明顯',
  statement: '書卡上的「加入購物車」是主要行動，「加入收藏」是次要行動，但兩個按鈕現在用了同一個淺藍色，份量完全一樣，白字也不容易讀。用四個顏色控制項讓「加入購物車」成為最明顯的按鈕，「加入收藏」退後一步；兩個按鈕的文字都要達到 WCAG AA。兩個按鈕的大小與藍色邊框是固定的。不需要寫 CSS。',
  hints: [
    '兩個按鈕一樣大，主次只能靠「表面」：主要按鈕的底色要和白色卡片差得最多，例如深藍 #1e5bb8。',
    '次要按鈕可以是白底配藍字：頁面已經替它畫了藍色邊框，看起來仍是按鈕，但份量輕得多。',
    '16px 的按鈕文字是一般文字：每個按鈕的文字和自己的底色都要至少 4.5:1。',
  ],
  explanation: '參考解答：加入購物車用深藍底 #1e5bb8 配白字（6.47:1），加入收藏改成白底、藍字 #1e5bb8（6.47:1），保留頁面原本的藍色邊框。兩個按鈕大小相同，主次完全靠表面的對比：實心的深色塊和白色卡片差異最大，眯眼時最先浮現；白底加邊框的次要按鈕仍看得出是按鈕，但退了一步。這是常見的「實心、外框、純文字」三種份量的做法，不是唯一的做法：次要按鈕也可以用淺灰底 #e8edf3 配深色字，只要它的底色和卡片的對比低於主要按鈕。兩個按鈕的文字都是 16px 的一般文字，所以都要 4.5:1。想保留較亮的品牌藍 #4f8ff7 時，白字只有 3.17:1：要嘛把底色調深，要嘛改用深色文字；把按鈕文字放大到 24px 雖然可以適用大型文字的 3:1，但按鈕會大得和卡片不協調。',
  fixed: { html: buyPage },
  design: { mode: 'beginner', controls: [buyBackground, buyText, saveBackground, saveText], initial: { 'buy-bg': '#5c9dff', 'buy-color': '#ffffff', 'save-bg': '#5c9dff', 'save-color': '#ffffff' } },
  solution: { 'buy-bg': '#1e5bb8', 'save-bg': '#ffffff', 'save-color': '#1e5bb8' },
  steps: [
    { check: 'rank', category: 'C', selectors: ['.buy', '.save'], by: 'contrast', part: 'background', label: '加入購物車的底色比加入收藏更突出（和卡片的對比較高）' },
    { check: 'contrast', category: 'A', selector: '.buy', label: '加入購物車的文字達到 WCAG AA' },
    { check: 'contrast', category: 'A', selector: '.save', label: '加入收藏的文字也達到 WCAG AA' },
  ],
  mistakes: [
    { state: { 'buy-bg': '#1e5bb8', 'save-bg': '#1e5bb8' }, why: '兩個按鈕都改成深藍實心：文字都清楚了，但兩者一樣重，使用者得讀完文字才知道哪一個是主要行動。', fails: '加入購物車的底色比加入收藏更突出（和卡片的對比較高）' },
    { state: { 'buy-bg': '#4f8ff7', 'save-bg': '#ffffff', 'save-color': '#1e5bb8' }, why: '主次對了，但 #4f8ff7 配白字只有 3.17:1。16px 的按鈕文字是一般文字，要 4.5:1；只有 24px 以上，或 18.66px 以上的粗體，才算大型文字、適用 3:1。', fails: '加入購物車的文字達到 WCAG AA' },
    { state: { 'buy-bg': '#1e5bb8', 'save-bg': '#ffffff', 'save-color': '#a3acb9' }, why: '加入收藏改成白底淺灰字，退得太多：2.29:1 讀不清楚。次要按鈕要安靜，但文字仍要達到 4.5:1。', fails: '加入收藏的文字也達到 WCAG AA' },
  ],
});

const phonePage = page(BOOK, `    body { margin: 0; font-family: sans-serif; color: #1d2b42; background: #ffffff; }
    .page { display: flex; flex-direction: column; padding: 16px; }
    .cover { order: 1; height: var(--cover-height); margin: 0 0 12px; background: #cfe3f5; }
    .title { order: 2; margin: 0 0 4px; font-size: 22px; font-weight: 700; line-height: 30px; }
    .price { order: 3; margin: 0 0 12px; font-size: 18px; font-weight: 700; line-height: 26px; }
    .desc { order: 4; margin: 0 0 12px; font-size: 15px; line-height: 24px; }
    .specs { order: 5; margin: 0 0 12px; padding: 0 0 0 20px; font-size: 14px; line-height: 22px; color: #5b6472; }
    .buy { order: var(--buy-order); margin: 0 0 12px; padding: 12px 16px; border: 0; border-radius: 6px; background: #1e5bb8; color: #ffffff; font: inherit; font-size: 16px; line-height: 24px; }`, `  <main class="page">
    <div class="cover" role="img" aria-label="書封：退潮後的礁岩與一隻寄居蟹"></div>
    <h1 class="title">${BOOK}</h1>
    <p class="price">NT$ 380</p>
    <p class="desc">退潮的兩個小時裡，礁岩上會出現一整個小世界：躲在石縫裡的寄居蟹、貼在岩壁上的笠螺、隨著水流張開觸手的海葵。這本書帶你認識四十種常見的海岸生物，說明牠們怎麼度過漲潮與退潮，也提醒觀察時的安全與禮節：不翻動石頭、不帶走生物、記得注意漲潮的時間。</p>
    <ul class="specs">
      <li>作者：島嶼自然寫作社</li>
      <li>頁數：224 頁，全彩</li>
      <li>出版：島嶼書店出版部</li>
    </ul>
    <button class="buy" type="button">加入購物車</button>
  </main>`);
const buyOrder: WebControl = { id: 'buy-order', label: '加入購物車接在第幾塊之後（0 是最前面）', target: { variable: '--buy-order' }, input: 'number', min: 0, max: 5, step: 1 };
const coverHeight: WebControl = { id: 'cover-height', label: '封面的高度', target: { variable: '--cover-height' }, input: 'length', unit: 'px', min: 160, max: 560, step: 40 };
const exPath = designExercise({
  id: 'ui02-x-path', title: '把主要行動放進閱讀動線',
  statement: '島嶼書店的手機書頁（360 × 640px）由上而下有五塊：1 封面、2 書名、3 價格、4 簡介、5 規格，「加入購物車」排在最後，前面還有一張很高的封面，要捲很久才找得到按鈕。用兩個控制項調整：按鈕接在第幾塊之後（0 是最前面），以及封面的高度。目標是按鈕在做決定需要的資訊之後、在長篇簡介之前，而且不必捲動就看得到。預覽的高度就是手機的第一個畫面。不需要寫 CSS。',
  hints: [
    '買書之前要先知道是哪本書、多少錢，但不必先讀完簡介與規格：按鈕該接在哪一塊之後？',
    '控制項的數字是「接在第幾塊之後」：接在 2 之後，按鈕會跑到價格前面；接在 4 之後，就在簡介後面了。',
    '順序對了還不夠：封面太高會把按鈕推到 640px 以下。把封面縮小到書封仍看得清楚、按鈕又進得了第一個畫面的高度。',
  ],
  explanation: '參考解答：加入購物車接在第 3 塊（價格）之後，封面縮到 280px。按鈕的位置依「做決定需要的資訊」來決定：看完書名與價格就能決定的人，不必捲過整段簡介與規格；想多了解的人，往下讀仍然找得到所有資訊。接在書名之後或最前面都不好：還不知道多少錢，就先看到購買按鈕。封面的高度是取捨：大圖很吸引人，但 520px 高的封面在 640px 高的手機畫面裡幾乎占滿，把主要行動推到要捲動才看得到的地方；280px 仍看得清楚書封，又讓書名、價格與按鈕都在第一個畫面裡。封面 200px 或 360px 也都會通過，選哪一個看書封在這一頁有多重要。這個控制項只改變畫面上的位置：真實的產品要把按鈕在 HTML 原始碼裡也移到價格後面，讓鍵盤與螢幕閱讀器的順序和畫面一致。',
  fixed: { html: phonePage },
  design: { mode: 'beginner', controls: [buyOrder, coverHeight], initial: { 'buy-order': 5, 'cover-height': 520 } },
  solution: { 'buy-order': 3, 'cover-height': 280 },
  viewport: { width: 360, height: 640 },
  widths: [360],
  height: 640,
  steps: [
    { check: 'rank', category: 'C', selectors: ['.price', '.buy'], by: 'top', label: '價格在加入購物車之前：先知道多少錢，再決定' },
    { check: 'rank', category: 'C', selectors: ['.buy', '.desc'], by: 'top', label: '加入購物車在長篇簡介之前' },
    { check: 'box', selector: '.buy', measure: 'bottom', value: 640, op: 'max', label: '加入購物車在手機的第一個畫面裡（下緣不超過 640px，本題的目標）' },
  ],
  mistakes: [
    { state: { 'buy-order': 0, 'cover-height': 280 }, why: '按鈕排到最前面，連封面與書名都在它之後：使用者還不知道是哪本書、多少錢，就先看到「加入購物車」。主要行動要在做決定需要的資訊之後。', fails: '價格在加入購物車之前：先知道多少錢，再決定' },
    { state: { 'buy-order': 4, 'cover-height': 280 }, why: '接在第 4 塊之後，按鈕跟在整段簡介後面：只想買書的人得先捲過一大段文字。', fails: '加入購物車在長篇簡介之前' },
    { state: { 'buy-order': 3 }, why: '順序對了，但 520px 高的封面把按鈕推到 640px 以下：在手機上要捲動才看得到主要行動。', fails: '加入購物車在手機的第一個畫面裡（下緣不超過 640px，本題的目標）' },
  ],
});

// ---- the optional case-analysis part: this lesson's attention model ---------------------------------------------------
/**
 * The checkout page's six elements, scored 1–3 by the model's rules. Before: 橫幅 15, 金額 12, 確認付款 11, 標誌 9,
 * 繼續購物 7, 退貨說明 5 (no ties). After: 確認付款 14, 金額 12, 標誌 9, 免運說明 7, 繼續購物 7, 退貨說明 5.
 */
const attention: CaseScenario = {
  id: 'ui02-attention', title: '結帳頁的第一眼',
  description: '島嶼書店手機版結帳頁上的六個元素，以及改版前與改版後的分數（1–3 分）。本課的教學模型：第一眼分數 = 2 × 大小 + 2 × 對比 + 1 × 位置，分數高的先被看見。這是為了練習推理整理的模型，不是定律；頁面與分數都是虛構的示意資料。改版的做法：「限時免運」從整個寬度的橘色橫幅縮成頁面最上方一行淡色的字，「確認付款」從頁面底部移到訂單金額下方，並加寬成整個畫面寬。',
  cards: [
    { id: 'c-logo', text: '島嶼書店標誌：頁面左上角的小標誌' },
    { id: 'c-banner', text: '「限時免運」橫幅：頁面最上方、整個寬度的橘色色塊' },
    { id: 'c-total', text: '訂單金額：NT$ 760，大字粗體' },
    { id: 'c-pay', text: '「確認付款」按鈕：深藍底白字' },
    { id: 'c-more', text: '「繼續購物」連結：藍色小字' },
    { id: 'c-return', text: '退貨說明：頁面最下方的灰色小字' },
  ],
  tables: [
    {
      id: 'before', title: '改版前的分數', head: ['元素', '大小', '對比', '位置'], numeric: ['大小', '對比', '位置'],
      rows: [
        ['島嶼書店標誌', '1', '2', '3'],
        ['限時免運橫幅', '3', '3', '3'],
        ['訂單金額', '3', '2', '2'],
        ['確認付款按鈕', '2', '3', '1'],
        ['繼續購物連結', '1', '2', '1'],
        ['退貨說明', '1', '1', '1'],
      ],
    },
    {
      id: 'after', title: '改版後的分數', head: ['元素', '大小', '對比', '位置'], numeric: ['大小', '對比', '位置'],
      rows: [
        ['島嶼書店標誌', '1', '2', '3'],
        ['限時免運說明', '1', '1', '3'],
        ['訂單金額', '3', '2', '2'],
        ['確認付款按鈕', '3', '3', '2'],
        ['繼續購物連結', '1', '2', '1'],
        ['退貨說明', '1', '1', '1'],
      ],
    },
  ],
};

const firstLook: CaseExercise = {
  id: 'ui02-x-first-look', kind: 'order', scenario: 'ui02-attention', title: '改版前的第一眼順序',
  statement: '依「改版前的分數」與本課的教學模型（第一眼分數 = 2 × 大小 + 2 × 對比 + 1 × 位置），把結帳頁的六個元素排成模型預測的順序：最先被看見的放在最上面。元素一開始照它們在頁面上由上而下的位置排列。',
  items: ['c-logo', 'c-banner', 'c-total', 'c-pay', 'c-more', 'c-return'],
  before: [['c-banner', 'c-total'], ['c-total', 'c-pay'], ['c-pay', 'c-logo'], ['c-logo', 'c-more'], ['c-more', 'c-return']],
  hints: [
    '先替每個元素算分數：大小和對比各乘 2，位置乘 1，再加起來。',
    '分數高的排在前面；改版前的六個元素沒有同分。',
    '位置只乘 1：排在頁面最上方，不代表一定最先被看見。',
  ],
  explanation: '改版前的分數：限時免運橫幅 2×3 + 2×3 + 3 = 15、訂單金額 2×3 + 2×2 + 2 = 12、確認付款按鈕 2×2 + 2×3 + 1 = 11、島嶼書店標誌 2×1 + 2×2 + 3 = 9、繼續購物連結 2×1 + 2×2 + 1 = 7、退貨說明 2×1 + 2×1 + 1 = 5。模型預測第一眼落在橫幅，真正的主要行動「確認付款」排在第三：促銷搶走了結帳的注意。模型的用處是把「感覺」拆成理由：橫幅是靠大小、對比、位置三項都拿滿分取勝，要讓主角換人，就要調整這幾項，而不是只把按鈕再放大一點。數字只是推理的工具：真實的人還會受任務影響，例如急著付款的人會直接找按鈕。',
  mistakes: [
    { answer: { order: 'c-pay,c-banner,c-total,c-logo,c-more,c-return' }, rule: 'order.before', why: '把「希望」當成「預測」：確認付款應該是主角，但改版前它只有 11 分，排在橫幅（15 分）和金額（12 分）之後。預測要照模型算，問題才看得出來。' },
    { answer: { order: 'c-logo,c-banner,c-total,c-pay,c-more,c-return' }, rule: 'order.before', why: '只照位置由上而下排。模型裡大小與對比各乘 2，位置只乘 1：左上角的小標誌（9 分）不會比確認付款（11 分）更早被看見。' },
    { answer: { order: 'c-banner,c-total,c-logo,c-pay,c-more,c-return' }, rule: 'order.before', why: '把三項直接相加、沒有乘上權重：標誌與確認付款都是 6 分，看起來平手；乘上權重後，確認付款是 11 分、標誌是 9 分。' },
  ],
};

const afterRedesign: CaseExercise = {
  id: 'ui02-x-after', kind: 'choice', scenario: 'ui02-attention', title: '改版後誰是第一眼',
  statement: '依「改版後的分數」與本課的教學模型，結帳頁改版後，第一眼會落在哪一個元素？',
  query: { query: 'rank', table: 'after', by: { weights: { 大小: 2, 對比: 2, 位置: 1 } }, order: 'desc', label: '元素', position: 1 },
  options: [
    { value: '訂單金額', label: '訂單金額' },
    { value: '確認付款按鈕', label: '確認付款按鈕' },
    { value: '島嶼書店標誌', label: '島嶼書店標誌' },
    { value: '限時免運說明', label: '限時免運說明' },
  ],
  hints: [
    '用「改版後的分數」重新算一次，不要沿用改版前的結果。',
    '確認付款按鈕和訂單金額的大小與位置相同，差在哪一項？',
  ],
  explanation: '改版後的分數：確認付款按鈕 2×3 + 2×3 + 2 = 14、訂單金額 2×3 + 2×2 + 2 = 12、島嶼書店標誌 9、限時免運說明 2×1 + 2×1 + 3 = 7、繼續購物連結 7、退貨說明 5。改版同時動了兩邊：讓搶戲的橫幅退後（大小與對比降到 1），再讓主要行動前進（加寬、移到金額下面）。只做其中一邊常常不夠：如果橫幅不改、只把按鈕加寬上移，按鈕的 14 分仍然輸給 15 分的橫幅。訂單金額排第二也合理：付款前要先確認金額，它就在按鈕正上方，視線看完金額就落在按鈕上。',
  mistakes: [
    { answer: { choice: '0' }, rule: 'choice.wrong', why: '只看大小：訂單金額仍是最大的字（大小 3），但對比只有 2，總分 12；確認付款的大小與對比都是 3，總分 14。' },
    { answer: { choice: '3' }, rule: 'choice.wrong', why: '只看位置：免運說明仍在最上方（位置 3），但縮成一行淡色的字以後，大小與對比都只剩 1，總分 7。' },
  ],
};

export const UI02: LessonContent = {
  lessonId: 'UI02',
  motivation: '島嶼書店的書卡上有書名、價格、簡介和兩個按鈕。如果每一樣都一樣大、一樣深，使用者的眼睛不知道先看哪裡，最重要的「加入購物車」也可能被一條促銷橫幅搶走注意。這一課用大小、粗細、對比與位置排出主次，用眯眼測試與一個教學模型預測第一眼會落在哪裡，再調整畫面，讓主要行動最明顯，同時讓每一段文字都讀得到。',
  sections: [
    {
      id: 'ui02-weight', title: '視覺權重：畫面上誰先被看見',
      blocks: [
        { type: 'p', text: '使用者打開一個畫面時，不會從左上角一個字一個字讀下去，而是先被幾個「重」的東西吸引，再決定要不要細看。設計者刻意安排這個先後，讓最重要的資訊與行動先被看見，就是視覺層級（visual hierarchy）。上一課的判準「清楚」與「效率」，很大一部分靠它：層級清楚，使用者不必找；層級混亂，每一樣都在爭取注意，使用者得一項一項讀過。' },
        { type: 'p', text: '一個元素吸引視線的程度，稱為視覺權重（visual weight）。這一課用到五個來源：' },
        { type: 'table', head: ['來源', '權重較高', '權重較低', '島嶼書店的例子'], rows: [
          ['大小（size）', '字級大、面積大', '字級小、面積小', '書名 24px，簡介 14px'],
          ['粗細（font weight）', '粗體（字重 700）', '一般字重（400）', '價格用粗體'],
          ['對比（contrast）', '和背景差異大（白底深字）', '和背景接近（白底淺灰字）', '簡介用比書名淡的灰色'],
          ['顏色（color）', '和周圍不同、明暗突出的顏色', '和周圍相同的顏色', '只有加入購物車是深藍實心'],
          ['位置（position）', '畫面上方、視線先經過的地方', '下方、要捲動才看得到', '價格緊接在書名下面'],
        ] },
        { type: 'p', text: '這些來源會互相疊加，也會互相抵銷：一個小小的橘色標籤，對比夠強時可能比大標題更早被看見。視覺權重沒有公認、可以精確計算的公式。這一課的檢查一次只比較其中一項（例如字級或對比）的先後，綜合的判斷要靠設計者的眼睛，以及下面這個技巧。' },
        { type: 'p', text: '最簡單的技巧是眯眼測試（squint test）：眯起眼睛，或退後幾步看畫面。細節模糊之後，剩下的只有大塊的形狀與明暗，也就是權重最高的那幾樣。下面並排了同一張書卡的兩個版本，拉動「眯眼的程度」，頁面會像眯眼一樣變模糊。' },
        { type: 'example', id: 'ui02-squint' },
        { type: 'p', text: '拉到 4px 左右再比較：平的版本只剩幾條一樣灰的橫線，看不出哪一條是書名，兩個按鈕也一樣重；有層級的版本還認得出書名的位置，深藍色的「加入購物車」是最明顯的一塊。眯眼後仍然最先浮現的，應該就是你想讓使用者最先看見的東西；如果不是，就是層級需要調整的地方。' },
        { type: 'callout', tone: 'note', title: '眯眼測試是技巧，不是量測', text: '模糊只是模擬「還沒細看」的狀態，結果因人、因螢幕而不同，不能當成通過或不通過的標準。它的用處是在調整前後各看一次，快速發現「主角不是我想要的那一個」。這一課的練習另外由瀏覽器量測字級、字重、對比與位置的先後。' },
      ],
    },
    {
      id: 'ui02-size', title: '大小與粗細：先決定有幾個層級',
      blocks: [
        { type: 'p', text: '動手調整之前，先替畫面上的資訊排出優先順序。島嶼書店的書卡可以分成三個層級：主要（書名，讓人知道這是哪本書）、次要（價格，決定買不買）、輔助（簡介，有興趣才讀）。另外還有一個主要行動（primary action），也就是這個畫面最希望使用者做的事：「加入購物車」。層級通常兩到三層就夠，層數越多，每一層之間的差別就越小，越難分辨。' },
        { type: 'p', text: '大小是最直接的權重：字級大的先被看見。重點不只是「大」，而是差距要夠明顯。下面的書卡，書名 17px、價格 16px：量起來書名確實比較大，但差 1px 幾乎看不出來；價格又用了粗體，眼睛反而先落在價格上。' },
        { type: 'example', id: 'ui02-levels' },
        { type: 'p', text: '事實清單裡的排序都成立，畫面的主次卻不清楚：檢查通過是必要條件，不是證明。把「書名的字級」拉到 24px，主角立刻出現；再把「價格的字重」改成 400，價格和簡介之間就只剩字級的差別，份量輕了很多。相鄰的層級要拉開到一眼看得出來，例如 16、20、24 這樣的間隔，而不是 16、17；字級接近時，可以用字重補足差距。這是經驗上的做法，不是規定：字體與畫面尺寸不同，需要的差距也不同，最後仍要眯眼看。' },
        { type: 'p', text: '粗細（字重）是第二個工具。它不改變大小，卻讓文字變「黑」，所以適合在字級不能再放大的地方使用，例如一行一本書的書單：書名用粗體、作者用一般字重，就分得出主次。粗細和大小同時使用時要彼此配合：主要的資訊又大又粗、輔助的資訊又小又細，層級最清楚；如果小字反而比大字粗，兩個訊號互相抵銷，就會出現上面範例的情況。' },
        { type: 'callout', tone: 'warning', title: '全部都強調，就等於沒有強調', text: '想讓每一樣都被看見，於是書名、價格、作者、折扣、按鈕全部放大加粗：結果沒有任何一樣比其他的突出，視線在畫面上來回找，最重要的按鈕反而被淹沒。強調是相對的：一樣東西要突出，周圍的東西就要退後。先決定這個畫面只有一個主角，再讓其他元素依序讓位。' },
      ],
    },
    {
      id: 'ui02-contrast', title: '對比與顏色：強調，也要讀得到',
      blocks: [
        { type: 'p', text: '對比（contrast）是元素和背景的差異。深藍字在白底上對比高、很醒目；淺灰字在白底上對比低，會退到後面。調整對比是建立層級的好方法：書名用接近黑色的深藍，簡介用中灰色，不必改字級，簡介就自然成為次要的資訊。' },
        { type: 'p', text: '顏色也帶來權重，但要分清楚色相與明暗。兩個明暗接近的顏色，例如同樣深淺的紅與綠，眯眼時幾乎一樣重；真正拉開層級的多半是明暗的差異。而且有些人不容易分辨某些色相，所以只靠色相表達主次或狀態並不可靠，色彩的課會再深入。' },
        { type: 'p', text: '用對比把次要資訊調淡有一條底線：文字要讀得到。這條底線不是設計偏好，而是可以量測的標準。網頁內容無障礙指南（Web Content Accessibility Guidelines，WCAG）用對比率（contrast ratio）衡量文字和背景的差異，從 1:1（完全相同）到 21:1（白底黑字），並依文字的大小訂出門檻。這一課的練習以 AA 等級為準：' },
        { type: 'table', head: ['文字', '條件', 'AA', 'AAA'], rows: [
          ['一般文字', '不符合大型文字的條件', '4.5:1', '7:1'],
          ['大型文字（large text）', '24px 以上；或 18.66px 以上而且是粗體（字重 700 以上）', '3:1', '4.5:1'],
        ] },
        { type: 'p', text: '大型文字的門檻比較低，因為大而粗的筆畫本身就比較容易辨認。按鈕上的字也是文字，同樣適用：16px 的按鈕文字是一般文字，要 4.5:1。下面的書卡把三個行動做成三種份量，上方的書展橫幅則示範大型文字的門檻。' },
        { type: 'example', id: 'ui02-buttons' },
        { type: 'p', text: '三個行動的文字都清楚可讀，差別在「表面」：實心深藍的主要按鈕和白色卡片的對比最高，所以最先被看見；白底藍框的次要按鈕看得出是按鈕，但退了一步；只有文字的連結最輕。書展橫幅的白字在 #4f8ff7 上只有 3.17:1：24px 的標題是大型文字，達到 AA；下面那行 14px 的說明用了同樣的顏色，卻是一般文字，需要 4.5:1，所以沒有達到 AA，事實清單刻意沒有列出它。把「書展標題的字級」調到 22px 以下，標題也會變成一般文字，同樣的顏色就不夠了。' },
        { type: 'callout', tone: 'warning', title: '用淡色退後，淡到讀不到', text: '想讓簡介、註記或次要按鈕退後，最順手的做法是把字調成淺灰，例如白底上的 #a3acb9（2.29:1）。看起來很雅致，但視力較弱的人、在戶外強光下看手機的人都讀不到。退後的方向是「比主角淡，但仍在 AA 以上」：例如書名 #1d2b42（14.22:1）、簡介 #5b6472（5.98:1）。主要按鈕也一樣：品牌色太淺時，白字常常不到 4.5:1，要把底色調深，或改用深色文字。' },
      ],
    },
    {
      id: 'ui02-position', title: '位置與閱讀動線',
      blocks: [
        { type: 'p', text: '位置也有權重。以由左而右、由上而下書寫的橫排文字來說，視線通常從畫面的左上方開始，往下、往右移動，這條路線稱為閱讀動線（reading path）。排在動線前面的元素先被看見；要捲動才看得到的，有些人根本不會看到。常被提到的兩種動線：' },
        { type: 'list', items: [
          'F 型（F-pattern）：文字多的頁面，例如搜尋結果或書單，視線常沿著左緣往下掃，只在幾行的開頭往右讀一段。所以每一列最重要的字要放在開頭，例如書名放在作者前面。',
          'Z 型（Z-pattern）：元素少的畫面，例如活動橫幅或登入頁，視線常從左上走到右上，斜向左下，再走到右下。標誌放左上、主要行動放在終點附近，是常見的安排。',
        ] },
        { type: 'p', text: '這兩種模式描述的是常見的傾向，不是使用者一定會遵守的規律。帶著任務來的使用者（「我要找價格」）會直接跳到想找的地方；一個高對比的色塊也能把視線從動線上拉走；直排的中文版面由上而下、由右而左，動線又不一樣。所以位置要和其他權重一起考慮，不是單獨套一個形狀。' },
        { type: 'p', text: '對主要行動來說，位置的原則是：放在使用者「做決定需要的資訊」之後，而且不要離得太遠。買書之前要先知道是哪本書、多少錢，所以「加入購物車」放在書名與價格之後；但不要把它放在一大段簡介與規格的後面，否則在手機上要捲很久才找得到。下面的書頁在 600px 寬時排成兩欄，按預覽上方的 360px 會排成一欄。' },
        { type: 'example', id: 'ui02-path' },
        { type: 'p', text: '寬的時候，封面在左、資訊在右，書名、價格、加入購物車由上而下排在動線上；窄的時候，資訊移到封面下面，順序不變，按鈕仍在長篇簡介之前。最下面的免運說明用了很淡的底色，所以不搶戲。試著把「免運說明的底色」改成鮮豔的橘色 #ff8a00 再眯眼看：它在動線的最後面，卻會把視線拉過去。位置與對比會互相拉扯。' },
        { type: 'callout', tone: 'warning', title: '畫面的順序和原始碼的順序要一致', text: '第三個設計練習用一個控制項把「加入購物車」往前移，只改變它在畫面上的位置，頁面的 HTML 原始碼順序沒有變。用鍵盤操作的人依原始碼的順序移動焦點，螢幕閱讀器也依原始碼的順序朗讀：看到的順序和聽到的順序不一致，會讓人困惑。這個控制項只是代替「在設計稿裡把區塊往上拖」；交給工程實作時，要說明這個區塊在原始碼裡也要移到同一個位置。' },
      ],
    },
    {
      id: 'ui02-predict', title: '預測第一眼：一個教學模型',
      blocks: [
        { type: 'p', text: '設計時常要回答「使用者第一眼會看哪裡」。最可靠的答案來自觀察真實的使用者；在那之前，可以用一個簡單的模型練習推理。下面是本課為了練習整理的教學模型，不是定律，也不是任何量測工具的公式：' },
        { type: 'list', items: [
          '大小：在這個畫面裡字級或面積最大的一級給 3 分，中間給 2 分，小的給 1 分。',
          '對比：和背景的對比最強（例如深藍底白字、鮮豔的色塊）給 3 分，中等（一般內文）給 2 分，弱（淺灰小字）給 1 分。',
          '位置：在第一個畫面的上方給 3 分，中段給 2 分，下方給 1 分。',
          '第一眼分數 = 2 × 大小 + 2 × 對比 + 1 × 位置，分數高的先被看見。大小與對比乘 2，因為眯眼測試裡它們最先留下來；位置只乘 1，因為高對比的元素可以把視線從動線上拉走。',
        ] },
        { type: 'p', text: '這個模型刻意簡化：它不考慮使用者的任務、經驗與文化，也不考慮圖片、人臉、動畫這些很能吸引注意的東西；換一組權重，結果就可能不同。它的用處是把「我覺得」拆成看得見的理由：哪一項讓這個元素變重、要改哪一項才能讓主角換人。下面是島嶼書店手機版結帳頁的六個元素，改版前與改版後各有一張分數表。' },
        { type: 'example', id: 'ui02-attention' },
        { type: 'p', text: '改版前，分數最高的是頁面上方的「限時免運」橫幅：又大、又鮮豔、又在最上面；真正的主要行動「確認付款」排在第三。這是很常見的情況：促銷元素搶走了主要行動的注意。改版的做法不只是把按鈕放大，而是兩邊一起調整：讓橫幅退後，縮成一行淡色的字；再讓按鈕往上移到金額下面、加寬、用最強的對比。個案分析練習裡，你會依模型排出改版前的順序，再判斷改版後誰是第一眼。' },
        { type: 'callout', tone: 'note', title: '模型的預測要用真實的人驗證', text: '模型與眯眼測試都只是推理的工具。真實的使用者可能因為急著結帳而直接找按鈕，也可能被一張書封吸引。重要的畫面上線前，請幾位使用者實際操作、觀察他們先看哪裡，再回來調整層級。' },
      ],
    },
    {
      id: 'ui02-steps', title: '調整層級的步驟與檢查的分類',
      blocks: [
        { type: 'p', text: '把這一課串起來，重新安排一個畫面的層級可以照這個順序：' },
        { type: 'list', ordered: true, items: [
          '列出畫面上的資訊與行動，排出優先順序：誰是主角（通常只有一個主要行動），誰是次要、誰是輔助。',
          '眯眼看目前的畫面：最先浮現的是不是主角？哪一個元素在搶戲？',
          '用大小與粗細拉開層級，相鄰層級的差距要一眼看得出來。',
          '用對比與顏色強調主角、讓次要的退後，但每一段文字都要達到 AA。',
          '把主要行動放在閱讀動線上、做決定需要的資訊之後，而且在手機的第一個畫面裡找得到。',
          '再眯眼看一次，並用檢查確認可以量測的部分。',
        ] },
        { type: 'p', text: '這一課的設計練習用控制項作答，不需要寫 CSS；旁邊產生的 CSS 只是讓你看到設計決定最後變成哪些值，可以收合。每一項設計檢查前面標了分類，說明它是什麼性質的要求：' },
        { type: 'table', head: ['分類', '意思', '這一課的例子'], rows: [
          ['A 標準', '客觀標準或可量測的要求，沒有達到就是有人讀不到或用不了', '文字對比達到 WCAG AA'],
          ['B 本課規範', '課程為練習設定的限制，換一個團隊可能有不同的設定', '這一課沒有；之後的間距尺度、字級尺度屬於這一類'],
          ['C 設計指引', '常見的經驗法則，用來提醒，不代表唯一正確的設計', '書名比價格大、主要按鈕比次要按鈕醒目、按鈕在簡介之前'],
        ] },
        { type: 'p', text: 'C 的檢查通過，表示畫面符合這一題設定的主次，不表示它是唯一好的設計：促銷頁把價格放到最大也很合理，因為那一頁的主角就是價格。反過來，A 的檢查沒有通過，就是有人讀不到，不能用「設計風格」當理由。第三個練習的「第一個畫面」是那一題自己的目標，沒有標分類。' },
        { type: 'callout', tone: 'tip', title: '動手試：替你常用的畫面打分數', text: '打開一個你常用的購物或訂票畫面，眯眼看：第一眼落在哪裡？是你那時最需要的東西嗎？再用本課的模型替畫面上的五、六個元素打分數，看看模型的預測和你自己的感覺哪裡一樣、哪裡不一樣，想一想差別來自哪一項。' },
      ],
    },
  ],
  examples: [],
  exercises: [],
  quiz: [
    {
      id: 'ui02-q-squint', prompt: '設計者對島嶼書店的書卡做眯眼測試（squint test）。這個技巧主要在幫忙回答哪一個問題？',
      options: [
        '細節模糊之後，最先浮現的是不是我想讓使用者最先看見的元素',
        '每一段文字和背景的對比率是否達到 WCAG AA',
        '在小螢幕上，文字會不會小到需要放大才讀得清楚',
        '畫面上每一個元素的字級是否來自同一套字級尺度',
      ],
      answer: 0,
      explanation: '眯眼測試把細節模糊掉，只留下大小、明暗與位置造成的大塊形狀，用來確認視覺權重最高的是不是主角。它不是量測：對比率要用公式計算（瀏覽器的檢查或對比工具），字級是否在尺度上要讀數值，小螢幕的可讀性要在那個寬度實際看。眯眼的結果也因人、因螢幕而不同，所以只當作調整前後的快速比較。',
    },
    {
      id: 'ui02-q-step', prompt: '一張書卡的書名是 17px、一般字重，價格是 16px、粗體（700），兩者顏色相同。下面哪一個判斷最合理？',
      options: [
        '書名比價格大，所以書名一定最先被看見，不需要調整',
        '兩者只差 1px，價格又比較粗，第一眼很可能落在價格；要讓書名當主角，字級的差距要拉開到眯眼也分得出來',
        '只要瀏覽器量到書名比價格大，層級就是正確的',
        '應該把價格也改成 17px，讓兩者一樣重要',
      ],
      answer: 1,
      explanation: '大小與粗細都會增加權重，而且會互相抵銷：1px 的字級差距幾乎看不出來，粗體的價格反而比較「黑」。量測只能確認「書名比較大」這個順序，不能確認差距夠不夠明顯，所以通過檢查不代表層級清楚。把兩者改成一樣大，等於放棄分出主次；正確的方向是拉開差距，例如書名 24px、價格 20px，或在字級接近時讓主角用較重的字重。',
    },
    {
      id: 'ui02-q-everything', prompt: '島嶼書店的活動頁把書名、作者、價格、折扣、「加入購物車」全部放大並加粗，想讓每一項都被看到。最可能的結果是什麼？',
      options: [
        '每一項都更容易被看到，使用者會更快完成購買',
        '只要「加入購物車」的顏色和其他不同，其他項目放大加粗不會有影響',
        '頁面一定會違反 WCAG 的對比要求',
        '沒有任何一項比其他的突出，視線不知道先落在哪裡，主要行動反而被淹沒',
      ],
      answer: 3,
      explanation: '強調是相對的：一樣東西突出，是因為周圍的東西比較輕。全部放大加粗之後，每個元素的權重都很高，彼此抵銷，使用者得逐項讀過才找得到要按的按鈕。顏色不同的按鈕仍要和一堆大而粗的元素競爭，效果被削弱。放大加粗不會降低對比率，所以不一定違反 WCAG；問題出在層級，不在無障礙標準。',
    },
    {
      id: 'ui02-q-large', prompt: '按鈕的底色是 #4f8ff7，白色文字和它的對比是 3.17:1。下列哪一種文字達到 WCAG AA？',
      options: [
        '16px、一般字重的按鈕文字',
        '18px、粗體（字重 700）的按鈕文字',
        '24px、一般字重的橫幅標題',
        '14px、粗體（字重 700）的說明文字',
      ],
      answer: 2,
      explanation: 'AA 對一般文字要求 4.5:1，對大型文字（large text）要求 3:1。大型文字是 24px 以上，或 18.66px 以上而且是粗體。24px 的標題是大型文字，3.17:1 高於 3:1，所以達到 AA。18px 的粗體還差一點，不到 18.66px，仍算一般文字；16px 與 14px 的文字不論粗細都是一般文字。這三種都需要 4.5:1，3.17:1 不夠。',
    },
    {
      id: 'ui02-q-faint', prompt: '為了讓簡介退到次要的位置，設計者把白底上的簡介文字從 #1d2b42 改成 #a3acb9（2.29:1）。這個改法最大的問題是什麼？',
      options: [
        '沒有問題：次要資訊本來就應該淡到幾乎看不見',
        '應該把簡介改回和書名一樣的顏色，層級只能靠字級來建立',
        '只要把簡介的字級從 14px 放大到 16px，2.29:1 就達到 AA',
        '退後的方向對了，但 2.29:1 低於一般文字的 4.5:1，有人會讀不到；應該在 AA 以上選一個比書名淡的灰色',
      ],
      answer: 3,
      explanation: '用較淡的顏色讓次要資訊退後是常見而有效的做法，但對比率有底線：一般文字至少 4.5:1，這是 WCAG AA 的標準，不是風格偏好。#5b6472（5.98:1）一樣比書名淡，又讀得到。層級不只能靠字級，對比也是工具，所以不必改回同色。16px 仍是一般文字，門檻仍是 4.5:1；即使放大到 24px 適用 3:1，2.29:1 也還不夠。',
    },
    {
      id: 'ui02-q-pattern', prompt: '關於 F 型（F-pattern）與 Z 型（Z-pattern）的閱讀動線，下面哪一句最正確？',
      options: [
        '它們是使用者一定會遵守的規律，元素必須照著這兩個形狀擺放',
        '它們描述常見的傾向：文字多的頁面常沿左緣往下掃讀，元素少的畫面視線常由左上走到右下；任務與高對比的元素都會改變視線',
        '中文網頁沒有閱讀動線，只有英文網頁適用',
        '主要按鈕一律要放在畫面的右下角，因為那是 Z 型的終點',
      ],
      answer: 1,
      explanation: 'F 型與 Z 型是對常見掃讀方式的描述，用來提醒「位置也有權重」，不是定律。帶著任務的使用者會直接跳到要找的東西，一個鮮豔的色塊也能把視線拉走。橫排的中文網頁同樣由左而右、由上而下，也有類似的傾向；直排的版面動線才不一樣。主要行動的位置要看畫面的內容：手機的單欄書頁，按鈕緊接在價格下面，比放在右下角更合適。',
    },
    {
      id: 'ui02-q-order', prompt: '工程師用 CSS 的 `order` 把「加入購物車」移到價格下面，HTML 原始碼裡按鈕仍然在整段簡介與規格之後。這樣做可能造成什麼問題？',
      options: [
        '沒有問題：畫面上的順序就是每個使用者感受到的順序',
        '按鈕在手機上會無法點擊',
        '螢幕閱讀器與鍵盤仍依原始碼的順序前進，聽到的順序和看到的不一致；實作時應該把按鈕在 HTML 裡也移到價格後面',
        '瀏覽器會忽略 `order`，按鈕不會真的移動',
      ],
      answer: 2,
      explanation: '`order` 只改變畫面上的位置。螢幕閱讀器朗讀、鍵盤 Tab 移動焦點都依原始碼的順序，所以看畫面的人和聽畫面的人會遇到不同的順序。設計稿裡把區塊往上拖，交給工程實作時就要說清楚：原始碼也要搬到同一個位置。`order` 確實會移動畫面上的按鈕，按鈕也照樣可以點擊；問題不在能不能用，而在兩種順序不一致。',
    },
    {
      id: 'ui02-q-model', prompt: '依本課的教學模型（第一眼分數 = 2 × 大小 + 2 × 對比 + 1 × 位置），三個元素的分數是：書名（大小 3、對比 2、位置 3）、加入購物車（大小 2、對比 3、位置 2）、促銷貼紙（大小 2、對比 3、位置 1）。模型預測的第一眼順序是？',
      options: [
        '書名、加入購物車、促銷貼紙',
        '加入購物車、書名、促銷貼紙',
        '促銷貼紙、加入購物車、書名',
        '書名、促銷貼紙、加入購物車',
      ],
      answer: 0,
      explanation: '書名 2×3 + 2×2 + 3 = 13，加入購物車 2×2 + 2×3 + 2 = 12，促銷貼紙 2×2 + 2×3 + 1 = 11。加入購物車和促銷貼紙的大小與對比相同，差在位置，所以按鈕排在貼紙之前。這是本課為了練習推理而訂的模型，換一組權重結果可能不同，真實的人也會受任務影響；它的價值在於說出「為什麼」：想讓按鈕排第一，就要提高它的大小或對比。',
    },
  ],
  webCode: {
    modes: ['beginner'],
    examples: [squint, levels, buttons, path],
    exercises: [exCard, exButtons, exPath],
  },
  cases: { scenarios: [attention], exercises: [firstLook, afterRedesign] },
};
