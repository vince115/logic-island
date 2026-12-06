import type { CaseExercise, CaseScenario } from '@/lib/case/types';
import { designExample, designExercise } from '@/lib/webcode/controls';
import type { WebControl } from '@/lib/webcode/lesson';
import type { LessonContent } from '../schema';

/*
 * UI03 格式塔原則與分組 (UI-1). A beginner lesson of the UI design island, answered with the design control panel only
 * (W18, mode beginner): the learner moves labelled controls, the CSS they make is shown and can be collapsed, nothing is
 * written by hand. The running example is 島嶼書店 seen as a design problem. Four panel examples show proximity,
 * similarity, common region and continuity; three panel exercises group the checkout form by spacing and alignment
 * (grouping C, align B), make links of one function look alike and an action look different (same B, distinct B,
 * contrast A), and keep a cart's remove button with its own book (grouping C, contrast A, rank C). The optional
 * case-analysis part (CA1) classifies interface fragments into the principles, which no page check can judge.
 * Every page sets its line heights and box sizes, so the gaps and edges measured do not depend on the fonts.
 */

/** A page of 島嶼書店: its own styles first, then the panel's style.css (the validator asks for this order). */
const page = (title: string, css: string, body: string) => `<!DOCTYPE html>
<html lang="zh-Hant">
<head>
  <title>${title}</title>
  <style>
    body { margin: 0; font-family: sans-serif; color: #1d2b42; }
${css}
  </style>
  <link rel="stylesheet" href="style.css">
</head>
<body>
${body}
</body>
</html>`;

// ---- examples -----------------------------------------------------------------------------------------------------
const CARD = page('島嶼書店：書卡', `    .card { width: 280px; margin: 16px; padding: 16px; border: 1px solid #c8d0dc; }
    .title { margin: 0 0 4px; font-size: 18px; line-height: 24px; }
    .author { margin: 0 0 24px; font-size: 14px; line-height: 20px; color: #4a5568; }
    .price { margin: 0 0 4px; font-size: 16px; line-height: 24px; font-weight: 700; }
    .stock { margin: 0; font-size: 14px; line-height: 20px; color: #4a5568; }`, `  <article class="card">
    <h2 class="title">海風與燈塔</h2>
    <p class="author">林小島 著</p>
    <p class="price">NT$ 380</p>
    <p class="stock">現貨 3 本</p>
  </article>`);
const titleGap: WebControl = { id: 'title-gap', label: '書名下方的距離', target: { selector: '.title', property: 'margin-bottom' }, input: 'length', unit: 'px', min: 0, max: 40, step: 4 };
const authorGap: WebControl = { id: 'author-gap', label: '作者下方的距離', target: { selector: '.author', property: 'margin-bottom' }, input: 'length', unit: 'px', min: 0, max: 40, step: 4 };

const cardExample = designExample({
  id: 'ui03-card', title: '書卡：靠得近的就是一組',
  description: '島嶼書店的一張書卡：書名、作者、價格、庫存四行字。兩個控制項調整書名下方與作者下方的距離；拉動它們，看四行字怎麼分組。面板下方顯示控制項產生的 CSS，可以收合。',
  files: { html: CARD },
  design: { mode: 'beginner', controls: [titleGap, authorGap], initial: { 'title-gap': 4, 'author-gap': 24 } },
  observe: [
    { check: 'grouping', category: 'C', selector: '.card > *', groups: [2, 2], factor: 2, label: '一開始分成兩組：書名與作者、價格與庫存（組間 24px，組內 4px）' },
    { check: 'style', selector: '.title', property: 'margin-bottom', value: '4px', label: '一開始書名下方是 4px' },
    { check: 'style', selector: '.author', property: 'margin-bottom', value: '24px', label: '一開始作者下方是 24px' },
  ],
});

const SHELF = page('島嶼書店：新書架', `    .shelf { display: grid; grid-template-columns: repeat(3, 160px); gap: 12px; margin: 16px; padding: 0; list-style: none; }
    .book { padding: 12px; border: 1px solid #8a94a6; background-color: #ffffff; }
    .book p { margin: 0; font-size: 14px; line-height: 20px; }
    .sold-out { border-style: dashed; }`, `  <ul class="shelf" aria-label="新書架">
    <li class="book"><p>海風與燈塔</p><p>NT$ 380</p></li>
    <li class="book sold-out"><p>潮間帶筆記</p><p>已售完</p></li>
    <li class="book"><p>島嶼的貓</p><p>NT$ 320</p></li>
    <li class="book"><p>港口食堂</p><p>NT$ 350</p></li>
    <li class="book"><p>夜航的船</p><p>NT$ 400</p></li>
    <li class="book sold-out"><p>漂流木圖鑑</p><p>已售完</p></li>
  </ul>`);
const soldBackground: WebControl = { id: 'sold-bg', label: '已售完的底色', target: { selector: '.sold-out', property: 'background-color' }, input: 'color' };
const soldColor: WebControl = { id: 'sold-color', label: '已售完的文字顏色', target: { selector: '.sold-out', property: 'color' }, input: 'color' };

const shelfExample = designExample({
  id: 'ui03-shelf', title: '書架：長得像的就是同一類',
  description: '新書架上有六本書，其中兩本已售完：一本在第一排中間，一本在第二排最右邊。兩個控制項調整已售完那兩本的底色與文字顏色；試著把它們調得和其他書一樣，看還剩下哪些線索。',
  files: { html: SHELF },
  design: { mode: 'beginner', controls: [soldBackground, soldColor], initial: { 'sold-bg': '#e2e8f0', 'sold-color': '#4a5568' } },
  observe: [
    { check: 'same', category: 'B', selector: '.sold-out', properties: ['background-color', 'border-top-style'], label: '兩本已售完的書外觀相同：同樣的底色與虛線邊框' },
    { check: 'distinct', category: 'B', selectors: ['.book:not(.sold-out)', '.sold-out'], properties: ['background-color', 'color', 'border-top-style'], nonColor: true, label: '已售完的書和其他書不只顏色不同：邊框也從實線變成虛線' },
    { check: 'contrast', category: 'A', selector: '.sold-out p', every: true, label: '灰底上的書名與「已售完」仍達到 AA' },
  ],
});

const SUMMARY_PAGE = page('島嶼書店：確認訂單', `    .order { display: flex; flex-direction: column; row-gap: 12px; width: 320px; margin: 24px; }
    .line { margin: 0; font-size: 14px; line-height: 20px; }
    .summary { display: flex; flex-direction: column; row-gap: 12px; margin: -6px -12px; padding: 6px 12px; border-radius: 4px; }
    .total { font-weight: 700; }`, `  <section class="order" aria-label="確認訂單">
    <p class="line" id="who">收件人：王小島</p>
    <p class="line" id="where">地址：海灣市燈塔路 12 號</p>
    <div class="summary" aria-label="訂單摘要">
      <p class="line" id="subtotal">小計：NT$ 760</p>
      <p class="line">運費：NT$ 60</p>
      <p class="line total">合計：NT$ 820</p>
    </div>
    <p class="line" id="note">預計三天內送達</p>
  </section>`);
const summaryBackground: WebControl = { id: 'summary-bg', label: '摘要的底色', target: { selector: '.summary', property: 'background-color' }, input: 'color' };

const summaryExample = designExample({
  id: 'ui03-summary', title: '訂單摘要：框在一起的就是一組',
  description: '結帳前的確認頁：收件資料、訂單摘要與送達時間，每一行之間的距離都一樣。控制項調整摘要的底色；把它調成白色 #ffffff，看摘要還分不分得出來。',
  files: { html: SUMMARY_PAGE },
  design: { mode: 'beginner', controls: [summaryBackground], initial: { 'summary-bg': '#eef2f7' } },
  observe: [
    { check: 'style', selector: '.summary', property: 'background-color', value: '#eef2f7', label: '摘要的三行放在一塊淺色底色（#eef2f7）裡' },
    { check: 'box', selector: '#subtotal', measure: 'top', from: '#where', value: 32, label: '「小計」比上面的「地址」低 32px：一行 20px 加上 12px，和其他行之間一樣' },
    { check: 'box', selector: '#note', measure: 'top', from: '.total', value: 32, label: '「預計三天內送達」也比「合計」低 32px：底色的上下兩側，距離都沒有變大' },
  ],
});

const STEPS = page('島嶼書店：結帳步驟', `    .steps { display: flex; align-items: flex-start; column-gap: 4px; width: 480px; margin: 24px 16px; padding: 0; list-style: none; }
    .step { flex: 1; padding-top: 8px; border-top: 4px solid #c8d0dc; font-size: 14px; line-height: 20px; color: #4a5568; }
    .step-cart, .step-info { border-top-color: #1e5bb8; }
    .step-pay { border-top-color: #1e5bb8; font-weight: 700; color: #1d2b42; }`, `  <ol class="steps" aria-label="結帳步驟">
    <li class="step step-cart">購物車</li>
    <li class="step step-info">填寫資料</li>
    <li class="step step-pay" aria-current="step">付款</li>
    <li class="step step-done">完成</li>
  </ol>`);
const payOffset: WebControl = { id: 'pay-offset', label: '「付款」的上外距', target: { selector: '.step-pay', property: 'margin-top' }, input: 'length', unit: 'px', min: 0, max: 24, step: 4 };
const stepGap: WebControl = { id: 'step-gap', label: '步驟之間的距離', target: { selector: '.steps', property: 'column-gap' }, input: 'length', unit: 'px', min: 0, max: 48, step: 4 };

const stepsExample = designExample({
  id: 'ui03-steps', title: '結帳步驟列：沿著線讀下去',
  description: '結帳頁上方的步驟列：購物車、填寫資料、付款、完成，每一步頂端都有一段色條。兩個控制項調整「付款」的上外距與步驟之間的距離；把「付款」往下移，看那條線怎麼斷掉。',
  files: { html: STEPS },
  design: { mode: 'beginner', controls: [payOffset, stepGap], initial: { 'pay-offset': 0, 'step-gap': 4 } },
  observe: [
    { check: 'align', category: 'B', selector: '.step', edge: 'top', label: '四個步驟的上緣在同一條水平線上' },
    { check: 'rank', category: 'C', selectors: ['.step-cart', '.step-info', '.step-pay', '.step-done'], by: 'left', label: '依閱讀方向由左到右：購物車、填寫資料、付款、完成' },
  ],
});

// ---- exercises ----------------------------------------------------------------------------------------------------
const CHECKOUT = page('島嶼書店：結帳', `    .checkout { display: flex; flex-direction: column; row-gap: 12px; width: 320px; margin: 16px; }
    .group { display: flex; flex-direction: column; row-gap: 12px; }
    .group-title { margin: 0; font-size: 16px; line-height: 24px; font-weight: 700; }
    .field { display: flex; flex-direction: column; row-gap: 12px; }
    label { font-size: 14px; line-height: 20px; }
    input, select { height: 40px; margin: 0; padding: 0 8px; border: 1px solid #8a94a6; border-radius: 4px; box-sizing: border-box; background-color: #ffffff; color: #1d2b42; font: inherit; font-size: 16px; }`, `  <form class="checkout" aria-label="結帳">
    <section class="group" aria-labelledby="g-who">
      <h2 class="group-title" id="g-who">收件人</h2>
      <div class="field"><label for="name">姓名</label><input id="name" name="name" autocomplete="name"></div>
      <div class="field"><label for="phone">手機</label><input id="phone" name="phone" type="tel" autocomplete="tel"></div>
    </section>
    <section class="group" aria-labelledby="g-where">
      <h2 class="group-title" id="g-where">配送地址</h2>
      <div class="field"><label for="city">縣市</label><select id="city" name="city"><option>海灣市</option><option>燈塔縣</option></select></div>
      <div class="field"><label for="street">街道與門牌</label><input id="street" name="street"></div>
    </section>
    <section class="group" aria-labelledby="g-pay">
      <h2 class="group-title" id="g-pay">付款與發票</h2>
      <div class="field"><label for="pay">付款方式</label><select id="pay" name="pay"><option>貨到付款</option><option>超商取貨付款</option></select></div>
      <div class="field"><label for="invoice">發票</label><select id="invoice" name="invoice"><option>電子發票</option><option>紙本發票</option></select></div>
    </section>
  </form>`);
const labelGap: WebControl = { id: 'label-gap', label: '標籤與它的欄位之間的距離', target: { selector: '.field', property: 'row-gap' }, input: 'length', unit: 'px', min: 0, max: 48, step: 4 };
const fieldGap: WebControl = { id: 'field-gap', label: '同一組裡欄位之間的距離', target: { selector: '.group', property: 'row-gap' }, input: 'length', unit: 'px', min: 0, max: 48, step: 4 };
const groupGap: WebControl = { id: 'group-gap', label: '組與組之間的距離', target: { selector: '.checkout', property: 'row-gap' }, input: 'length', unit: 'px', min: 0, max: 64, step: 4 };
const titleIndent: WebControl = { id: 'title-indent', label: '小標題的左外距', target: { selector: '.group-title', property: 'margin-left' }, input: 'length', unit: 'px', min: 0, max: 24, step: 4 };

const CHECKOUT_GROUPS = '三組欄位只靠間距分開：組與組之間至少是組內間距的 2 倍（本課的門檻）';
const CHECKOUT_LABELS = '每個標籤貼近自己的欄位：欄位之間至少是標籤距離的 2 倍（本課的門檻）';
const CHECKOUT_EDGE = '小標題、標籤與欄位的左緣對齊';
const checkoutExercise = designExercise({
  id: 'ui03-x-checkout', title: '結帳表單：只靠間距與對齊分組',
  statement: '島嶼書店的結帳表單有三組欄位：收件人、配送地址、付款與發票。現在所有的間距都是 12px，小標題又往右縮了 12px：看不出哪些欄位是一組，標籤也夾在兩個欄位中間。只用控制項調整距離與小標題的位置（不加框線、不加底色，不需要寫 CSS），讓三組自然分開、每個標籤貼近自己的欄位，並讓小標題、標籤與欄位的左緣對齊。',
  hints: [
    '由內往外排出三層距離：標籤與自己的欄位最近，同一組的欄位次之，組與組之間最遠。',
    '本課的門檻是 2 倍：組與組之間至少是同一組裡欄位間距的 2 倍；同樣地，欄位之間至少是標籤與欄位距離的 2 倍。',
    '小標題並不從屬於任何東西，不需要縮排：把它的左外距設成 0，左邊才只剩一條邊線。',
  ],
  explanation: '參考解答用三層距離：標籤與欄位 4px、同一組裡的欄位 16px、組與組之間 40px。每一層都至少是裡面那一層的 2 倍，所以不用任何框線，眼睛也會先看到三塊，再看到每塊裡的欄位；標籤貼著自己的欄位，不會被誤看成上一個欄位的說明。小標題離它下面的欄位 16px、離上一組 40px，所以清楚地屬於下面那一組。小標題不再縮排，它和標籤、欄位共用同一條左緣，視線沿著這條線往下讀（連續性）。其他數字也可以，例如 8、20、48 一樣會通過；重要的是三層之間的關係，不是某一個數字。只靠間距的代價是表單會變長：組更多、欄位更多或畫面很擠時，替每組加上底色或卡片（共同區域）可能更省空間。',
  fixed: { html: CHECKOUT },
  design: { mode: 'beginner', controls: [labelGap, fieldGap, groupGap, titleIndent], initial: { 'label-gap': 12, 'field-gap': 12, 'group-gap': 12, 'title-indent': 12 } },
  solution: { 'label-gap': 4, 'field-gap': 16, 'group-gap': 40, 'title-indent': 0 },
  steps: [
    { check: 'grouping', category: 'C', selector: '.group > *', groups: [3, 3, 3], factor: 2, label: CHECKOUT_GROUPS },
    { check: 'grouping', category: 'C', selector: '.field > *', groups: [2, 2, 2, 2, 2, 2], factor: 2, label: CHECKOUT_LABELS },
    { check: 'align', category: 'B', selector: '.group-title, .field > *', edge: 'left', label: CHECKOUT_EDGE },
  ],
  mistakes: [
    { state: { 'label-gap': 4, 'field-gap': 16, 'group-gap': 24, 'title-indent': 0 }, fails: CHECKOUT_GROUPS,
      why: '組與組之間 24px，只是組內 16px 的 1.5 倍：看得出一點差別，但不夠明顯，讀者還要比較才確定哪裡分組。本課的門檻是 2 倍，組與組之間至少要 32px。' },
    { state: { 'label-gap': 16, 'field-gap': 16, 'group-gap': 40, 'title-indent': 0 }, fails: CHECKOUT_LABELS,
      why: '三組分開了，但標籤離自己的欄位 16px、離上一個欄位也是 16px：標籤又回到兩個欄位的正中間，讀者要猜它在說哪一個。' },
    { state: { 'label-gap': 4, 'field-gap': 16, 'group-gap': 40, 'title-indent': 12 }, fails: CHECKOUT_EDGE,
      why: '距離都對了，但小標題仍然縮排 12px：左邊有兩條邊線，縮排又暗示著從屬關係，而小標題並不從屬於任何東西。' },
  ],
});

const BOOK_LIST = page('島嶼書店：本週書單', `    .books { width: 360px; margin: 16px; padding: 0; list-style: none; }
    .book { padding: 12px 0; border-bottom: 1px solid #d5dbe3; }
    .book-title { margin: 0 0 8px; font-size: 16px; line-height: 24px; }
    .badge { margin-left: 8px; padding: 0 6px; border-radius: 4px; background-color: #fdecc8; color: #7b341e; font-size: 12px; line-height: 20px; }
    .actions { display: flex; align-items: center; column-gap: 16px; margin: 0; }
    .preview { color: #1e5bb8; font-size: 14px; line-height: 20px; text-decoration: none; }
    .add { margin: 0; border: 0; border-radius: 4px; font: inherit; font-size: 14px; line-height: 20px; cursor: pointer; }`, `  <ul class="books" aria-label="本週書單">
    <li class="book">
      <p class="book-title">海風與燈塔</p>
      <p class="actions"><a class="preview" href="#sample-1" aria-label="試閱海風與燈塔">試閱</a><button class="add" type="button" aria-label="把海風與燈塔加入購物車">加入購物車</button></p>
    </li>
    <li class="book featured">
      <p class="book-title">島嶼的貓<span class="badge">精選</span></p>
      <p class="actions"><a class="preview" href="#sample-2" aria-label="試閱島嶼的貓">試閱</a><button class="add" type="button" aria-label="把島嶼的貓加入購物車">加入購物車</button></p>
    </li>
    <li class="book">
      <p class="book-title">潮間帶筆記</p>
      <p class="actions"><a class="preview" href="#sample-3" aria-label="試閱潮間帶筆記">試閱</a><button class="add" type="button" aria-label="把潮間帶筆記加入購物車">加入購物車</button></p>
    </li>
  </ul>`);
const featuredPreview: WebControl = { id: 'featured-preview', label: '精選那一列「試閱」的顏色', target: { selector: '.featured .preview', property: 'color' }, input: 'color' };
const addBackground: WebControl = { id: 'add-bg', label: '「加入購物車」的底色', target: { selector: '.add', property: 'background-color' }, input: 'color' };
const addColor: WebControl = { id: 'add-color', label: '「加入購物車」的文字顏色', target: { selector: '.add', property: 'color' }, input: 'color' };
const addWeight: WebControl = { id: 'add-weight', label: '「加入購物車」的字重', target: { selector: '.add', property: 'font-weight' }, input: 'weight', values: [400, 700] };
const addPadding: WebControl = { id: 'add-padding', label: '「加入購物車」的內距', target: { selector: '.add', property: 'padding' }, input: 'scale', unit: 'px', values: [0, 4, 8] };

const LINKS_SAME = '三個「試閱」連結的顏色與字重相同';
const LINKS_DISTINCT = '「加入購物車」和「試閱」除了文字，外觀也不只靠顏色就分得出來';
const LINKS_CONTRAST = '「加入購物車」的文字達到 AA';
const linksExercise = designExercise({
  id: 'ui03-x-links', title: '書單的連結：相同功能，相同外觀',
  statement: '島嶼書店的書單每一列有兩個動作：「試閱」是連到試閱頁的連結，「加入購物車」是把書放進購物車的按鈕。現在有兩個問題：精選那一列的「試閱」被改成了橘色，而「加入購物車」做得和「試閱」幾乎一模一樣。只用控制項（不需要寫 CSS）：讓三個「試閱」外觀相同；讓「加入購物車」除了文字之外，外觀也不只靠顏色就看得出是另一種功能；並讓它的文字清楚可讀。',
  hints: [
    '精選書已經有「精選」標記了：「試閱」不需要另一種顏色，改回和其他列相同的藍色 #1e5bb8。',
    '只換顏色不夠：字重與內距不是顏色。加粗、加上內距與底色，「加入購物車」就從文字連結變成按鈕。',
    '有了底色之後，文字和底色的對比要達到 AA（一般文字 4.5:1）：深色底配白字，或淺色底配深色字。',
  ],
  explanation: '參考解答把精選那一列的「試閱」改回 #1e5bb8：同一個功能只有一種外觀，讀者看懂第一個就看懂全部；精選書由「精選」標記強調，強調的是書，而不是某一個動作。「加入購物車」改成深藍底（#1e5bb8）、白字、粗體與 8px 的內距：它看起來是一個按鈕，和「試閱」這種文字連結在形狀與字重上都不同，就算分不出顏色也看得出是兩種東西。白字在 #1e5bb8 上約 6.47:1，達到 AA。用按鈕表示「會改變東西的動作」、用文字連結表示「到另一頁看」，是常見的分工；也可以有其他做法，例如只有外框的按鈕，只要同一功能一致、不同功能看得出差別。',
  fixed: { html: BOOK_LIST },
  design: { mode: 'beginner', controls: [featuredPreview, addBackground, addColor, addWeight, addPadding],
    initial: { 'featured-preview': '#c05621', 'add-bg': '#ffffff', 'add-color': '#1e5bb8', 'add-weight': 400, 'add-padding': 0 } },
  solution: { 'featured-preview': '#1e5bb8', 'add-bg': '#1e5bb8', 'add-color': '#ffffff', 'add-weight': 700, 'add-padding': 8 },
  steps: [
    { check: 'same', category: 'B', selector: '.preview', properties: ['color', 'font-weight'], label: LINKS_SAME },
    { check: 'distinct', category: 'B', selectors: ['.preview', '.add'], properties: ['color', 'background-color', 'font-weight', 'padding-top'], nonColor: true, label: LINKS_DISTINCT },
    { check: 'contrast', category: 'A', selector: '.add', label: LINKS_CONTRAST },
  ],
  mistakes: [
    { state: { 'add-bg': '#1e5bb8', 'add-color': '#ffffff', 'add-weight': 700, 'add-padding': 8 }, fails: LINKS_SAME,
      why: '「加入購物車」改好了，但精選那一列的「試閱」還是橘色：同一個功能有兩種外觀，讀者會以為精選書的試閱是另一種連結。' },
    { state: { 'featured-preview': '#1e5bb8', 'add-color': '#c05621' }, fails: LINKS_DISTINCT,
      why: '只把「加入購物車」換成橘色字：它和「試閱」只差在顏色。分不清某些顏色的讀者，或把畫面轉成灰階時，兩者看起來還是同一種東西。' },
    { state: { 'featured-preview': '#1e5bb8', 'add-bg': '#9ec5ff', 'add-color': '#ffffff', 'add-weight': 700, 'add-padding': 8 }, fails: LINKS_CONTRAST,
      why: '形狀對了，但淺藍底 #9ec5ff 配白字只有約 1.76:1，遠低於 AA 的 4.5:1：按鈕看得出來，上面的字卻讀不清楚。' },
  ],
});

const CART = page('島嶼書店：購物車', `    .cart { display: flex; flex-direction: column; row-gap: 8px; width: 320px; margin: 16px; padding: 0; list-style: none; }
    .item { display: flex; flex-direction: column; align-items: flex-start; row-gap: 4px; }
    .item-title { margin: 0; font-size: 16px; line-height: 24px; color: #1d2b42; }
    .item-meta { margin: 0; font-size: 14px; line-height: 20px; color: #4a5568; }
    .remove { margin: 0; padding: 2px 0; border: 0; background: none; color: #a0aec0; font: inherit; font-size: 14px; line-height: 20px; text-decoration: underline; cursor: pointer; }`, `  <ul class="cart" aria-label="購物車">
    <li class="item">
      <p class="item-title">海風與燈塔</p>
      <p class="item-meta">NT$ 380 × 1 本</p>
      <button class="remove" type="button" aria-label="移除海風與燈塔">移除</button>
    </li>
    <li class="item">
      <p class="item-title">島嶼的貓</p>
      <p class="item-meta">NT$ 320 × 2 本</p>
      <button class="remove" type="button" aria-label="移除島嶼的貓">移除</button>
    </li>
    <li class="item">
      <p class="item-title">潮間帶筆記</p>
      <p class="item-meta">NT$ 450 × 1 本</p>
      <button class="remove" type="button" aria-label="移除潮間帶筆記">移除</button>
    </li>
  </ul>`);
const removeGap: WebControl = { id: 'remove-gap', label: '「移除」上方的距離', target: { selector: '.remove', property: 'margin-top' }, input: 'length', unit: 'px', min: 0, max: 32, step: 4 };
const listGap: WebControl = { id: 'list-gap', label: '書與書之間的距離', target: { selector: '.cart', property: 'row-gap' }, input: 'length', unit: 'px', min: 0, max: 48, step: 4 };
const removeColor: WebControl = { id: 'remove-color', label: '「移除」的文字顏色', target: { selector: '.remove', property: 'color' }, input: 'color' };

const CART_GROUPS = '「移除」和它那本書是一組：書與書之間至少是書內間距的 2 倍（本課的門檻）';
const CART_CONTRAST = '「移除」的文字達到 AA';
const CART_RANK = '書名比「移除」顯眼（依文字的對比排序）';
const cartExercise = designExercise({
  id: 'ui03-x-cart', title: '購物車：「移除」靠近它作用的那一本書',
  statement: '島嶼書店的購物車裡，每本書下面有一個「移除」按鈕。現在「移除」上方隔了 24px，書與書之間卻只有 8px：按鈕看起來屬於下一本書。它的文字也淡得幾乎看不見。只用控制項（不需要寫 CSS）：讓每個「移除」明顯屬於它上面那本書，讓文字達到 AA，同時讓它仍然比書名低調。',
  hints: [
    '先縮小「移除」上方的距離，讓它貼近自己的書；再拉大書與書之間的距離，至少是書內最大間距的 2 倍（本課的門檻）。',
    '#a0aec0 在白底上只有約 2.25:1。低調可以，但一般文字至少要 4.5:1：試試 #4a5568。',
    '也不要調到比書名還深：書名是 #1d2b42（約 14.2:1），「移除」的對比要比它低。',
  ],
  explanation: '參考解答讓「移除」上方只留 4px（加上書內原本的 4px，共 8px），書與書之間 24px：每本書的書名、價格與「移除」緊緊排在一起，和下一本書明顯隔開，按鈕屬於哪一本書一目了然。這是接近性的直接應用：畫面的分組和實際的意義一致，讀者就不會刪錯書。文字改成 #4a5568（約 7.52:1），達到 AA；它仍比書名淺，所以清單讀起來的重點還是書，而不是一排移除按鈕。讓次要的動作低調是合理的設計選擇，但低調靠的是比主要內容淺、字較小、不加粗，不是淡到讀不清楚。',
  fixed: { html: CART },
  design: { mode: 'beginner', controls: [removeGap, listGap, removeColor], initial: { 'remove-gap': 24, 'list-gap': 8, 'remove-color': '#a0aec0' } },
  solution: { 'remove-gap': 4, 'list-gap': 24, 'remove-color': '#4a5568' },
  steps: [
    { check: 'grouping', category: 'C', selector: '.item > *', groups: [3, 3, 3], factor: 2, label: CART_GROUPS },
    { check: 'contrast', category: 'A', selector: '.remove', label: CART_CONTRAST },
    { check: 'rank', category: 'C', selectors: ['.item-title', '.remove'], by: 'contrast', label: CART_RANK },
  ],
  mistakes: [
    { state: { 'remove-gap': 4, 'list-gap': 24 }, fails: CART_CONTRAST,
      why: '距離改好了，但「移除」仍是 #a0aec0，在白底上只有約 2.25:1：位置對了，字卻讀不清楚。' },
    { state: { 'remove-gap': 4, 'list-gap': 8, 'remove-color': '#4a5568' }, fails: CART_GROUPS,
      why: '「移除」往上移了，但書與書之間仍是 8px：按鈕離自己的書 8px、離下一本也是 8px，還是說不清楚它屬於哪一本。' },
    { state: { 'remove-gap': 4, 'list-gap': 24, 'remove-color': '#1a202c' }, fails: CART_RANK,
      why: '為了讓「移除」清楚，把它調得比書名還深（約 16.3:1）：一排移除按鈕成了清單裡最搶眼的東西，視線先落在刪除，而不是書。' },
  ],
});

// ---- the optional case-analysis part (CA1): which principle makes each grouping ---------------------------------
const fragments: CaseScenario = {
  id: 'ui03-fragments', title: '島嶼書店的八個介面片段',
  description: '從島嶼書店幾個畫面摘出來的片段。每個片段都主要靠一個格式塔原則形成分組；片段裡寫明的距離、外觀、範圍與線條，就是判斷的線索。',
  cards: [
    { id: 'f-label', text: '結帳表單裡，「手機」標籤離它下面的輸入框 4px，離上面「姓名」的輸入框 16px；讀者不必猜它在說哪一個欄位。' },
    { id: 'f-card', text: '商品卡上，價格與「加入購物車」按鈕之間只有 8px，和上面的書名、簡介隔了 24px；卡片的下半部看起來是「買這本書」的一塊。' },
    { id: 'f-links', text: '書單每一列都有「試閱」，彼此隔著整本書的資訊，距離很遠；但它們都是同樣的藍色、同樣大小的文字連結，讀者認出第一個，其他列的也就認得了。' },
    { id: 'f-soldout', text: '書架上兩本已售完的書，一本在第一排、一本在第三排，各自都有灰色底色與虛線邊框；讀者還是把它們看成同一類。' },
    { id: 'f-summary', text: '確認頁上，訂單摘要的三行和上面的收件資料一樣，每行之間都是 12px；但摘要那三行放在同一塊淺色底色裡，一眼就被看成一塊。' },
    { id: 'f-settings', text: '會員設定頁把兩個開關和一個下拉選單放進同一張白色卡片，卡片外是淺灰色的頁面；三個控制項外觀各不相同，卻被看成「通知設定」這一組。' },
    { id: 'f-steps', text: '結帳的四個步驟外觀各不相同（已完成的打勾、進行中的加粗、還沒到的是灰色），彼此的間距也很寬，但都排在同一條水平線上，讀者沿著這條線由左往右讀出先後。' },
    { id: 'f-edge', text: '結帳表單的小標題、標籤與輸入框共用同一條左緣；它們彼此的距離各不相同，但視線順著這條直線往下，不必每一行重新找起點。' },
  ],
};
const PRINCIPLES_ANSWER: Record<string, string> = {
  'f-label': 'proximity', 'f-card': 'proximity', 'f-links': 'similarity', 'f-soldout': 'similarity',
  'f-summary': 'region', 'f-settings': 'region', 'f-steps': 'continuity', 'f-edge': 'continuity',
};
const principlesExercise: CaseExercise = {
  id: 'ui03-x-principles', kind: 'classify', scenario: 'ui03-fragments', title: '這是哪一個原則',
  statement: '把八個介面片段，各自分到它主要依靠的格式塔原則：接近性、相似性、共同區域或連續性。',
  items: ['f-label', 'f-card', 'f-links', 'f-soldout', 'f-summary', 'f-settings', 'f-steps', 'f-edge'],
  categories: [
    { id: 'proximity', label: '接近性（proximity）' }, { id: 'similarity', label: '相似性（similarity）' },
    { id: 'region', label: '共同區域（common region）' }, { id: 'continuity', label: '連續性（continuity）' },
  ],
  answer: PRINCIPLES_ANSWER,
  hints: [
    '先問：是什麼讓這幾個東西看起來是一組？是彼此的距離、相同的外觀、外面包著的範圍，還是一條線？',
    '片段裡寫明「距離都一樣」或「距離很遠」時，分組就不是靠接近性；寫明「外觀各不相同」時，就不是靠相似性。',
    '「各自」有灰底和「一起」放在一塊底色裡不一樣：前者是外觀相同，後者才是共同的範圍。',
  ],
  explanation: '接近性：「手機」標籤與商品卡的下半部，都是靠距離的差別分出歸屬（4px 對 16px、8px 對 24px）。相似性：「試閱」連結彼此很遠、已售完的書分在兩排，把它們串起來的是相同的顏色、大小與線型。共同區域：訂單摘要的行距和其他行一樣，設定頁的三個控制項外觀各不相同，把它們綁成一組的是同一塊底色或同一張卡片。連續性：步驟列與表單的左緣，靠的是元素排在同一條線上，視線沿著線移動。實際的畫面通常同時用好幾種線索，例如商品卡上的價格與按鈕也在同一張卡片裡；練習要找的是片段裡「主要」造成那個分組的線索。',
  mistakes: [
    { answer: { ...PRINCIPLES_ANSWER, 'f-summary': 'proximity' }, rule: 'classify.category', why: '摘要的三行彼此靠近，就以為是接近性；但它們和摘要外的行距一樣都是 12px，距離沒有提供分組的線索，把它們綁成一塊的是那塊底色。' },
    { answer: { ...PRINCIPLES_ANSWER, 'f-soldout': 'region' }, rule: 'classify.category', why: '看到「灰色底色」就以為是共同區域；但兩本書是各自有灰底，並沒有被包在同一個範圍裡，一本在第一排、一本在第三排。把它們串起來的是相同的外觀。' },
    { answer: { ...PRINCIPLES_ANSWER, 'f-edge': 'proximity' }, rule: 'classify.category', why: '對齊和距離無關：小標題、標籤與輸入框彼此的距離各不相同，把它們串成一欄的是同一條左緣，也就是連續性。' },
  ],
};

export const UI03: LessonContent = {
  lessonId: 'UI03',
  motivation: '表單的欄位一模一樣，只是距離不同，讀者就會讀出完全不同的結構：哪個標籤屬於哪個欄位、哪一個「移除」會刪掉哪一本書。這一課用格式塔原則（Gestalt principles）中的接近性、相似性、共同區域與連續性，說明眼睛怎麼替畫面分組，並在島嶼書店的結帳表單、書單與購物車上，只調整間距、外觀與對齊，讓看起來的分組和實際的意義一致。學完後你能只靠間距與對齊讓表單欄位自然分組，也能指出畫面在哪裡「分錯組」。',
  sections: [
    {
      id: 'ui03-gestalt', title: '眼睛先分組，再閱讀',
      blocks: [
        { type: 'p', text: '打開一個畫面，讀者還沒讀任何一個字，就已經把它分成幾塊：這幾行是一張卡片，那幾個欄位是一組，旁邊那個按鈕屬於上面那一列。這個「先分組」的過程幾乎是自動的，所以分組本身就在對讀者說話：它說「這些東西有關係」。說對了，讀者省力；說錯了，讀者會照著錯的分組去理解，例如把標籤配錯欄位，或按到別一列的按鈕。' },
        { type: 'p', text: '描述這些分組傾向的一組說法，稱為格式塔原則（Gestalt principles）。格式塔是德語 Gestalt 的音譯，意思是「完整的形態」；這些原則來自研究知覺的心理學：人傾向把看到的東西組織成有結構的整體，而不是一個一個零散的點。這一課用到其中五個：' },
        { type: 'table', head: ['原則', '眼睛的傾向', '島嶼書店裡的例子'], rows: [
          ['接近性（proximity）', '彼此靠近的東西被看成一組', '標籤貼著自己的輸入框'],
          ['相似性（similarity）', '外觀相像（顏色、形狀、大小、字重、線型）的東西被看成同一種', '每一列的「試閱」都是同樣的藍色文字'],
          ['共同區域（common region）', '包在同一個範圍（底色、邊框、卡片）裡的東西被看成一組', '淺色底色裡的訂單摘要'],
          ['連續性（continuity）', '排在同一條直線或平順曲線上的東西被看成相關，視線會沿著線走', '結帳步驟排成一條橫線'],
          ['封閉性（closure）', '不完整的形狀會被補成完整的', '橫向書列最右邊只露出半本書，讀者知道右邊還有'],
        ] },
        { type: 'p', text: '封閉性在這一課只提這一句；前四個原則是重點，因為它們直接決定介面上「哪些東西是一組」。要記得它們描述的是多數人在多數情況下的傾向，不是保證結果的定律：幾個原則會同時作用，也會互相競爭（例如方框常常比距離更強），內容、經驗與文化也會影響讀者怎麼看。所以這一課把它們當成推理的工具：說得出「為什麼這樣排會被看成一組」，也說得出「什麼情況下另一種排法也可以」。' },
        { type: 'callout', tone: 'note', title: '這一課的檢查怎麼標示', text: '分組的檢查標為「C 設計指引」：它量的是組與組之間和組內的距離比例，門檻（2 倍）是本課為了練習訂的，不是普遍的規則。對齊、一致與差異的檢查標為「B 本課規範」：是這一課設定的設計限制，不是業界一律的標準。文字對比的檢查標為「A 標準」：依 WCAG 的門檻。所有練習都用控制項作答，不需要寫 CSS；控制項產生的 CSS 顯示在面板下方，可以收合。' },
      ],
    },
    {
      id: 'ui03-proximity', title: '接近性：距離就是關係',
      blocks: [
        { type: 'p', text: '接近性是介面上最常用、也最省的分組方法：不必加任何線條或底色，只要讓同一組的東西靠近、不同組的東西離遠一點。下面是島嶼書店的一張書卡：書名與作者說的是「這是哪本書」，價格與庫存說的是「能不能買」。' },
        { type: 'example', id: 'ui03-card' },
        { type: 'p', text: '書名與作者之間 4px，作者與價格之間 24px，眼睛把卡片分成上下兩塊。試著把「書名下方的距離」調成 24px、「作者下方的距離」調成 4px：同樣四行字，作者現在貼著價格，「林小島 著」和「NT$ 380」讀起來像同一件事。文字一個字都沒改，改的只有距離，意思就變了。（範例下方的事實清單只對起始的設定成立。）' },
        { type: 'p', text: '這條規則常被說成「內小外大」：一組裡面的距離，要小於組與組之間的距離。表單裡至少有三層距離，由內往外越來越大：' },
        { type: 'list', ordered: true, items: [
          '標籤與它的欄位：最近，讀者不必猜這個標籤在說哪一個欄位。',
          '同一組裡的欄位之間：中間，看得出是不同的欄位，也看得出是同一組。',
          '組與組之間：最遠，讓「收件人」「配送地址」「付款與發票」一眼就分開。',
        ] },
        { type: 'p', text: '差距要多大才夠？沒有一個公認的數字。距離只差一點點時，眼睛很難確定那是刻意的分組還是排版的誤差，所以實務上會讓差距明顯到不必比較就看得出來。本課為了練習訂了一個門檻：組與組之間至少是組內最大間距的 2 倍。這個倍數是本課的教學規則，不是業界的標準；其他團隊可能用不同的倍數，或用一套間距尺度（下一課的主題）表達同樣的層級。' },
        { type: 'callout', tone: 'warning', title: '放在兩組正中間的東西，沒有歸屬', text: '最常見的分組錯誤，是讓一個東西和兩邊的距離一樣：標籤上下都是 12px，讀者要猜它說的是上面還是下面的欄位；小標題離上一組和下一組一樣遠，就看不出它是哪一組的標題；購物車的「移除」離自己那本書比離下一本還遠，就會被看成下一本的按鈕。修正的方向都一樣：讓它明顯靠近它所屬的那一邊，遠離另一邊。' },
      ],
    },
    {
      id: 'ui03-similarity', title: '相似性：長得像，就是同一種',
      blocks: [
        { type: 'p', text: '相似性說的是：顏色、形狀、大小、字重或線型相同的東西，會被看成同一種，即使它們彼此並不靠近。下面的書架有六本書，其中兩本已經售完：它們分在兩排、距離很遠，但相同的灰色底色與虛線邊框，讓眼睛立刻把它們看成同一類。' },
        { type: 'example', id: 'ui03-shelf' },
        { type: 'p', text: '在介面裡，相似性就是一致性：同一種功能用同一種外觀，讀者學會一次，就認得出其他的；不同的功能用看得出差別的外觀，讀者不會把「去看試閱」和「放進購物車」混在一起。反過來，外觀不同會被解讀成功能不同。這一課把「相同功能外觀一致、不同功能看得出差別」當成本課規範（B）來檢查。' },
        { type: 'p', text: '外觀的差別不要只靠顏色。範例裡已售完的書除了底色不同，邊框也改成虛線，文字還寫著「已售完」：分不清某些顏色的讀者、在陽光下看手機的讀者、把畫面印成黑白的讀者，都還分得出來。WCAG 1.4.1 要求資訊不能只靠顏色傳達；如果文字本身已經說清楚（例如「已售完」），顏色只是輔助，就不算違反這條標準。本課另外要求不同功能的控制項除了文字之外，外觀也不只靠顏色區分：這是本課的設計限制（B），目的是讓功能一眼就分得出來，不是 WCAG 的要求。' },
        { type: 'callout', tone: 'warning', title: '為了強調，改掉了一個功能的外觀', text: '想讓精選書醒目，就把那一列的「試閱」改成橘色：讀者會以為那是另一種連結（特價？別的網站？），以後每看到橘色都要猶豫一下。想強調的是那本書，就強調書本身，例如加上「精選」標記；功能的外觀保持一致。' },
        { type: 'callout', tone: 'tip', title: '動手試：拿掉一條線索', text: '在書架範例把「已售完的底色」調成 #ffffff、「已售完的文字顏色」調成 #1d2b42：只剩虛線邊框與「已售完」三個字，兩本書還看得出是同一類嗎？線索越少，分組越弱；但只要還有一條不靠顏色的線索，它就不會完全消失。' },
      ],
    },
    {
      id: 'ui03-region', title: '共同區域：用容器框出一組',
      blocks: [
        { type: 'p', text: '共同區域說的是：包在同一個範圍裡的東西會被看成一組。範圍可以是一塊底色、一圈邊框或一張卡片。它常常比接近性更強：即使距離完全相同，框在一起的東西還是會被看成一塊。' },
        { type: 'example', id: 'ui03-summary' },
        { type: 'p', text: '這一頁每一行之間都是 12px，距離沒有提供任何分組的線索；把「小計、運費、合計」綁成一塊的，只有那塊淺色的底色。把「摘要的底色」調成 #ffffff 試試：底色消失，六行字變成一長串，摘要從哪裡開始、到哪裡結束就看不出來了。' },
        { type: 'p', text: '什麼時候用間距，什麼時候用容器？兩者都對，取捨不同：' },
        { type: 'table', head: ['比較', '只用間距（接近性）', '加上容器（共同區域）'], rows: [
          ['畫面的感覺', '輕、乾淨，線條少', '邊界明確，但每個框都增加視覺上的重量'],
          ['需要的空間', '組間要留出明顯的空白，畫面會變長', '邊界本身就分開了，組間可以比較緊'],
          ['適合的情況', '組不多、一欄由上往下讀，例如短表單', '組很多、並排或交錯，例如結帳頁旁的訂單摘要'],
          ['常見的問題', '差距不夠時分組不明顯', '框裡有框、每樣東西都有框時，層級反而變亂'],
        ] },
        { type: 'p', text: '兩種方法也可以一起用：卡片框出每一本書，卡片裡再用間距分出書名與價格。要避免的是兩者說不同的話，例如方框把兩件不相關的事框在一起，或同一組的東西被一條框線切開。' },
        { type: 'callout', tone: 'note', title: '看得到的分組，螢幕閱讀器聽不到', text: '間距、底色與方框只對看得見畫面的人有效。用螢幕閱讀器的讀者聽到的是 HTML 的結構，所以有意義的分組也要寫在結構裡：表單的一組欄位可以用 `fieldset` 與 `legend`，頁面的一個區塊可以用 `section` 加上標題。這一課的結帳表單每組都有自己的小標題，就是這個用意：視覺的分組與結構的分組應該說同一件事。' },
      ],
    },
    {
      id: 'ui03-continuity', title: '連續性與對齊：沿著線讀下去',
      blocks: [
        { type: 'p', text: '連續性說的是：排在同一條直線或平順曲線上的東西會被看成相關，視線也會沿著那條線移動。介面裡最常見的線不是畫出來的，而是對齊產生的：一排步驟的上緣、一欄表單的左緣，都是看不見卻讀得出來的線。' },
        { type: 'example', id: 'ui03-steps' },
        { type: 'p', text: '四個步驟頂端的色條排成一條橫線，讀者沿著它由左往右讀出先後：購物車、填寫資料、付款、完成。把「付款」的上外距調成 12px，線就斷了：付款掉到下面，看起來像另一層，或是被拿出來的步驟。把「步驟之間的距離」從 4px 拉大到 40px，色條變成四段，連續的感覺也變弱了。' },
        { type: 'p', text: '表單也一樣。小標題、標籤與輸入框共用同一條左緣時，視線可以順著那條線往下，不必每一行重新找起點。如果小標題往右縮了 12px，左邊就出現兩條邊線，眼睛還會懷疑縮排代表什麼：是子項目嗎？縮排是合理的工具，用來表示從屬關係（例如一個分類底下的子分類）；沒有從屬關係時，就讓左緣保持一條。本課的練習用「對齊」檢查（B 本課規範）確認這條線：每個元素的左緣與第一個相差不超過 1px。' },
        { type: 'callout', tone: 'tip', title: '動手試：只動一個步驟', text: '在步驟列範例只把「付款」的上外距調成 4px：差距很小，但那條線已經不直了，色條的接縫處會出現一個小台階。對齊的誤差常常小到說不出哪裡不對，卻讓畫面看起來「有點亂」；這就是為什麼檢查只容許 1px 的差距。' },
      ],
    },
    {
      id: 'ui03-meaning', title: '分組要和意義一致',
      blocks: [
        { type: 'p', text: '前面四個原則都在回答同一個問題：畫面在說「哪些東西是一組」？設計分組時，先寫下實際的意義：哪些資訊在說同一件事、哪個按鈕作用在哪個對象上；再看畫面說的是不是同一件事。找出不一致，可以照這個順序：' },
        { type: 'list', ordered: true, items: [
          '先不讀文字，只看形狀（瞇起眼睛，或把畫面縮小）：你會把畫面分成幾塊？每塊有哪些東西？',
          '寫下實際的意義分組，例如「收件人：姓名、手機」「這個移除按鈕：作用在海風與燈塔」。',
          '逐項比對：有沒有東西離別組比離自己那組近？外觀一樣、功能卻不同？框在一起，意思卻不相關？',
          '修正時先用最輕的工具：先調距離，不夠再調外觀，最後才加容器。',
        ] },
        { type: 'p', text: '原則之間也會互相競爭。距離說是一組、方框說不是一組時，方框通常比較強；外觀相同但距離很遠時，相似性仍然會把它們串起來。所以畫面同時用好幾種線索時，要確認它們說的是同一件事：同一組的東西靠近、外觀一致、在同一個範圍裡、對齊同一條線。' },
        { type: 'callout', tone: 'warning', title: '通過檢查，不代表分組是對的', text: '分組檢查只量距離的比例。它知道哪幾個元素應該一組，是因為題目把正確的意義寫進了檢查；在你自己的畫面上，沒有人替你寫好意義。如果你把標籤和上一個欄位排成一組，比例照樣可以很漂亮。所以檢查是必要條件，不是證明：先確定意義，再用檢查確認畫面做到了。' },
        { type: 'p', text: '下面是島嶼書店裡的八個介面片段。每一個都主要靠一個原則形成分組；個案分析練習要把它們分到四個原則。判斷時看片段寫明的線索：距離是否有差別、外觀是否相同、是否在同一個範圍裡、是否排在同一條線上。' },
        { type: 'example', id: 'ui03-fragments' },
      ],
    },
  ],
  examples: [],
  exercises: [],
  quiz: [
    {
      id: 'ui03-q1', prompt: '下面哪一句最符合本課對格式塔原則（Gestalt principles）的看法？',
      options: [
        '它們是知覺的定律：只要照著做，每一位使用者都一定會照設計者的意思分組',
        '它們描述多數人看畫面時的常見傾向；幾個原則會同時作用、互相競爭，適合拿來推理「為什麼會被看成一組」',
        '它們只適用於海報與平面設計，互動介面的分組要由程式邏輯決定',
        '它們規定介面的間距必須是固定的倍數，例如組與組之間一定是組內的 2 倍',
      ],
      answer: 1,
      explanation: '格式塔原則描述的是知覺的傾向，不是保證結果的定律：距離、外觀、範圍與線條都會影響分組，彼此還會競爭（方框常常比距離更強），內容與經驗也有影響，所以本課把它們當成推理的工具。介面也是畫面，原則一樣適用。2 倍是本課練習用的門檻，不是格式塔原則本身的規定，也不是業界的標準。',
    },
    {
      id: 'ui03-q2', prompt: '結帳表單裡，每個標籤離它上面的輸入框 12px，離它下面的輸入框也是 12px。這會造成什麼問題？怎麼改最直接？',
      options: [
        '不會有問題：標籤的文字已經說明了它屬於哪一個欄位',
        '問題在欄位太多：應該把每個欄位都框起來，用共同區域解決',
        '問題在標籤不夠醒目：把標籤改成粗體，用相似性解決',
        '標籤夾在兩個輸入框正中間，讀者要猜它說的是哪一個；縮小標籤與自己欄位的距離（例如 4px），並拉大欄位之間的距離',
      ],
      answer: 3,
      explanation: '距離相等時，接近性沒有提供任何歸屬的線索：標籤看起來可以屬於上面，也可以屬於下面，讀者得靠讀內容來猜。最直接的修正是讓標籤明顯靠近自己的欄位，並讓欄位之間的距離至少是它的 2 倍（本課的門檻）。替每個欄位加框也能分組，但為了一個距離問題加上許多框，畫面會變重；把標籤加粗只改變層級，不改變歸屬。',
    },
    {
      id: 'ui03-q3', prompt: '依本課的門檻（組與組之間的距離，至少是同一組裡最大間距的 2 倍），下面哪一組數字能讓表單只靠間距分成三組？',
      options: [
        '同一組裡 12px，組與組之間 32px',
        '同一組裡 16px，組與組之間 24px',
        '同一組裡 20px，組與組之間 32px',
        '同一組裡 24px，組與組之間 24px',
      ],
      answer: 0,
      explanation: '逐一計算：12 × 2 = 24，32 大於 24，通過；16 × 2 = 32，24 不到；20 × 2 = 40，32 不到；24 與 24 完全相同，看不出任何分組。第二、三個選項看得出一點差距，但不到本課的門檻。2 倍是本課為了練習訂的規則，用來確保差距一眼就看得出來，不是業界一律的標準。',
    },
    {
      id: 'ui03-q4', prompt: '書單的精選那一列，設計者把「試閱」連結從藍色改成橘色（#c05621，在白底上約 4.57:1），想讓精選書更醒目。這個改法的主要問題是什麼？',
      options: [
        '沒有問題：橘色比藍色醒目，精選書會被更多人點開',
        '問題在對比：這個橘色在白底上達不到 WCAG AA',
        '同一個功能出現兩種外觀，讀者會以為那是另一種連結；想強調的是那本書，應該強調書本身，例如加上「精選」標記',
        '問題在位置：精選書應該移到書單的第一列',
      ],
      answer: 2,
      explanation: '依相似性，外觀相同的東西被看成同一種，外觀不同就被看成不同的東西：橘色的「試閱」會讓讀者懷疑它連到哪裡、會不會發生不同的事。#c05621 在白底上約 4.57:1，一般大小的文字達到 AA，所以問題不在對比。位置可以調整，但解決不了同一功能外觀不一致的問題；要強調的是那本書，不是試閱這個動作。',
    },
    {
      id: 'ui03-q5', prompt: '下面哪一種情況，加上容器（共同區域，例如底色或卡片）比只用間距更合適？',
      options: [
        '只有兩組、每組兩個欄位的登入表單',
        '想讓每一個標籤和它的輸入框成為一組',
        '結帳頁上收件資料、商品清單與訂單摘要並排，只靠空白很難看出每一塊的邊界',
        '想讓書單裡每一列的「試閱」看起來是同一種功能',
      ],
      answer: 2,
      explanation: '組多、並排或交錯時，只靠空白要留很大的距離，邊界還是不清楚；底色或卡片直接畫出邊界，這是共同區域最好用的地方。短表單只有兩組，間距就夠，加框反而讓畫面變重；標籤與欄位的歸屬靠接近性最省；讓同一功能看起來一樣是相似性的工作，不需要容器。',
    },
    {
      id: 'ui03-q6', prompt: '結帳表單的小標題往右縮了 12px，標籤與輸入框沒有縮排，而且小標題並不從屬於任何東西。從連續性（continuity）來看，主要的問題是什麼？',
      options: [
        '左邊出現兩條邊線，視線沒有一條連續的直線可以往下讀；縮排又暗示著從屬關係，但這裡沒有',
        '小標題縮排之後，字級會跟著變小，層級被破壞',
        '小標題縮排之後對比不足，違反 WCAG',
        '縮排會讓小標題和上一組的欄位變成同一組',
      ],
      answer: 0,
      explanation: '對齊產生看不見的線：元素共用同一條左緣時，視線順著它往下讀；縮排讓左邊多了一條線，讀者還會猜縮排代表什麼。縮排是表示從屬關係的合理工具，但這裡沒有從屬關係。縮排不改變字級與顏色，所以不影響層級與對比；它改變的是水平位置，和小標題屬於上下哪一組無關，歸屬由上下的距離決定。',
    },
    {
      id: 'ui03-q7', prompt: '購物車裡，「移除」按鈕離自己那本書 28px，離下一本書的書名只有 8px。讀者最可能怎麼理解？',
      options: [
        '「移除」會清空整個購物車，因為它不屬於任何一本書',
        '讀者會看按鈕的文字來判斷，距離不會影響理解',
        '只要把「移除」改成紅色，讀者就不會誤會',
        '依接近性，「移除」看起來是下一本書的按鈕，讀者可能刪錯書：畫面的分組和實際的意義不一致',
      ],
      answer: 3,
      explanation: '接近性讓「移除」和離它 8px 的下一本書成為一組。按鈕上的文字「移除」並沒有說是哪一本，讀者只能靠位置判斷，結果就是刪錯書。改成紅色只讓它更醒目，不會改變它看起來屬於哪一本。修正方法是讓它緊貼自己的書，並把書與書之間拉開到明顯更大的距離。',
    },
    {
      id: 'ui03-q8', prompt: '本課的分組檢查標示為「C 設計指引」，門檻是組與組之間至少是組內的 2 倍。下面哪一種理解是正確的？',
      options: [
        '2 倍是 WCAG 的標準，沒有達到就是無障礙違規',
        '2 倍是本課為了練習訂的門檻，提醒分組要一眼看得出來；通過不代表分組一定有意義，用其他倍數的設計也不一定錯',
        '只要通過分組檢查，畫面的分組就一定和資訊的意義一致',
        '設計沒有標準答案，所以分組檢查沒有參考價值',
      ],
      answer: 1,
      explanation: '分組是設計指引（C）：檢查量的是距離的比例，門檻是本課的規則，不是 WCAG 或業界的標準。它只知道題目寫好的分組，無法判斷你的分組是否符合意義，所以通過是必要條件而不是證明。沒有唯一的答案，不代表沒有參考價值：門檻讓「看得出來的分組」可以被量測、被討論。',
    },
  ],
  webCode: {
    modes: ['beginner'],
    examples: [cardExample, shelfExample, summaryExample, stepsExample],
    exercises: [checkoutExercise, linksExercise, cartExercise],
  },
  cases: { scenarios: [fragments], exercises: [principlesExercise] },
};
