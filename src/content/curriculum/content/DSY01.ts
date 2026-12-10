import type { CaseExercise, CaseScenario } from '@/lib/case/types';
import type { WebExample } from '@/lib/webcode/lesson';
import type { LessonContent } from '../schema';

/*
 * DSY01 什麼是設計系統 (DSY-1). The design-systems island's first lesson, case-analysis first: its DSY_SHAPES row is
 * ['case-analysis', 'web-code'] with stages CA1, CA2 and W16, and no webCode.modes (no page uses the design panel, as
 * IXD03). The island's running example is 島嶼生活集團 (Island Living) with two products, 島嶼書店 and 島嶼咖啡, which this
 * lesson decides should build one design system, 潮汐 (Tide). Pages (fixed, observe only; no click, so no W1): the same
 * 「加入書單」 built three times on three pages of 島嶼書店 that drifted apart (W16 same on what they share, distinct on
 * the padding, radius and colour that differ, plus plain style facts; a failing `same` cannot be stated in `observe`, so
 * the drift is stated as distinct checks that hold), and the same pages on one shared button component (W16 same). Case
 * part: thirteen things the group already has sorted into style guide, component library or the parts only a design
 * system adds, by "the least of the three that would already have it" (CA1 classify, one category each); a year of 潮汐
 * sorted into three benefits and three costs (CA1 classify); whether a team needs a design system by this lesson's
 * decision table (CA2: two choices queried from visible rules, and a decision-table exercise that blanks R3 and R5).
 * The worked team (the group itself, R6) is in the text. No cost arithmetic (CA3 is not in the shape). Accessibility is
 * a benefit built into components once; the text says a component done right does not make a page conform. Colours,
 * teams and numbers are illustrative.
 */

// ---- web-code: two fixed pages (observe only, no panel) -------------------------------------------------------------
const PAGE_BASE = String.raw`body { margin: 0; padding: 12px; font-family: sans-serif; color: #1d2b42; background-color: #f1f3f5; }
.pages { display: flex; flex-wrap: wrap; gap: 12px; }
.page { flex: 1 1 160px; padding: 12px; border: 1px solid #c8ced6; background-color: #ffffff; }
.where { margin: 0 0 4px; font-size: 13px; color: #4a5568; }
.page h2 { margin: 0 0 12px; font-size: 17px; }`;

/** Three pages of 島嶼書店 whose 「加入書單」 was written three times, by three people at three times. */
const DRIFT_HTML = String.raw`<div class="pages">
  <section class="page" id="home">
    <p class="where">首頁・本週新書</p>
    <h2>海風的筆記</h2>
    <button class="hero-cta" type="button">加入書單</button>
  </section>
  <section class="page" id="book">
    <p class="where">書籍頁</p>
    <h2>燈塔看守人</h2>
    <div class="book-actions"><button class="add" type="button">加入書單</button></div>
  </section>
  <section class="page" id="search">
    <p class="where">搜尋結果：島嶼</p>
    <h2>島嶼植物圖鑑</h2>
    <div class="result"><button class="save-btn" type="button">加入書單</button></div>
  </section>
</div>`;

const DRIFT_CSS = String.raw`${PAGE_BASE}

/* 首頁：設計師畫新版首頁時，工程師照著稿子寫的 */
.hero-cta { padding: 12px 24px; border: 0; border-radius: 4px; background-color: #1e5bb8; color: #ffffff; font-size: 16px; }

/* 書籍頁：半年後另一位工程師做的，參考的是舊的設計稿 */
.book-actions .add { padding: 8px 16px; border: 0; border-radius: 999px; background-color: #2563eb; color: #ffffff; font-size: 16px; }

/* 搜尋結果：趕年底活動時，外包團隊加上的 */
.result .save-btn { padding: 6px 12px; border: 0; border-radius: 0; background-color: #1a4f9c; color: #ffffff; font-size: 16px; }`;

const DRIFT_BUTTONS = ['#home button', '#book button', '#search button'];
const driftPage: WebExample = {
  id: 'dsy01-drift', title: '同一個「加入書單」，做了三次',
  description: '島嶼書店的三個頁面各有一個「加入書單」。style.css 裡的三條規則，分別是三個人在三個時間寫的，每一條都重新決定了內距、圓角與顏色。先單看每一個按鈕，再把三個放在一起比較。',
  files: { html: DRIFT_HTML, css: DRIFT_CSS },
  observe: [
    { check: 'same', category: 'B', selector: '.page button', properties: [':text', 'color', 'font-size'], label: '三個按鈕的文字都是「加入書單」，文字顏色與字級也相同：讀者會把它們當成同一個動作' },
    { check: 'distinct', category: 'B', selectors: DRIFT_BUTTONS, properties: ['background-color'], label: '三個按鈕的底色兩兩不同：三種相近、卻不一樣的藍' },
    { check: 'distinct', category: 'B', selectors: DRIFT_BUTTONS, properties: ['border-top-left-radius'], label: '三個按鈕的圓角兩兩不同' },
    { check: 'distinct', category: 'B', selectors: DRIFT_BUTTONS, properties: ['padding-top', 'padding-left'], label: '三個按鈕的內距兩兩不同：大小也不一樣' },
    { check: 'style', selector: '#book button', property: 'border-top-left-radius', value: '999px', label: '書籍頁的按鈕是膠囊形（圓角 999px）' },
    { check: 'style', selector: '#search button', property: 'border-top-left-radius', value: '0px', label: '搜尋結果的按鈕是直角（圓角 0）' },
  ],
};

/** The same three pages on one shared component: the button's look is written once. */
const SHARED_HTML = String.raw`<div class="pages">
  <section class="page" id="home">
    <p class="where">首頁・本週新書</p>
    <h2>海風的筆記</h2>
    <button class="tide-button" type="button">加入書單</button>
  </section>
  <section class="page" id="book">
    <p class="where">書籍頁</p>
    <h2>燈塔看守人</h2>
    <button class="tide-button" type="button">加入書單</button>
  </section>
  <section class="page" id="search">
    <p class="where">搜尋結果：島嶼</p>
    <h2>島嶼植物圖鑑</h2>
    <button class="tide-button" type="button">加入書單</button>
  </section>
</div>`;

const SHARED_CSS = String.raw`${PAGE_BASE}

/* 潮汐的按鈕元件：三個頁面用的都是這一條規則 */
.tide-button { padding: 10px 20px; border: 0; border-radius: 8px; background-color: #1e5bb8; color: #ffffff; font-size: 16px; }`;

const sharedPage: WebExample = {
  id: 'dsy01-shared', title: '改成共用同一個按鈕元件',
  description: '同樣三個頁面，三個「加入書單」都掛上同一個元件的名字 `tide-button`。按鈕的樣子只寫在 style.css 的一條規則裡，頁面不再各自決定。',
  files: { html: SHARED_HTML, css: SHARED_CSS },
  observe: [
    { check: 'count', selector: '.page .tide-button', count: 3, label: '三個頁面的按鈕都用同一個元件 `tide-button`' },
    { check: 'same', category: 'B', selector: '.page button', properties: [':text', 'background-color', 'color', 'border-top-left-radius', 'padding-top', 'padding-left', 'font-size'], label: '三個「加入書單」的文字、底色、文字顏色、圓角、內距與字級都相同' },
    { check: 'style', selector: '.page button', property: 'background-color', value: '#1e5bb8', every: true, label: '三個按鈕的底色都是書店藍 #1e5bb8' },
  ],
};

// ---- case-analysis: scenarios ---------------------------------------------------------------------------------------
/** CA1 classify: what the group already has, by the least of the three that would already have it. */
const artefacts: CaseScenario = {
  id: 'dsy01-artefacts', title: '島嶼生活集團手上的十三樣東西',
  description: '島嶼生活集團有兩個產品：島嶼書店（品牌色是藍）與島嶼咖啡（品牌色是青綠）。兩年來，各團隊陸續做出下面這些東西，散在共用硬碟、設計工具與程式庫裡。集團在決定要不要建立設計系統之前，先清點手上有什麼。',
  cards: [
    { id: 'g-colors', text: '「品牌色票.pdf」：書店藍 #1e5bb8、咖啡青綠 #1e766f 與四種灰的色碼，每個顏色旁邊寫一句用在哪裡' },
    { id: 'g-type', text: '「字體規範」：標題與內文各用哪一套字體，有哪幾種字級，行高多少' },
    { id: 'g-voice', text: '「語氣與用詞」：對讀者說「你」；按鈕文字用動詞說出結果，例如「加入書單」，不要只寫「確定」' },
    { id: 'g-logo', text: '「標誌使用規則」：標誌四周至少留多少空白，不可以拉長、加陰影或換顏色' },
    { id: 'l-file', text: '設計工具裡的共用檔「書店元件」：打開後左邊列出按鈕、輸入欄位與書卡，設計師把它們拖進自己的稿子就能用' },
    { id: 'l-button', text: '程式裡的按鈕元件 `<Button>`：有主要、次要兩種樣式與停用狀態，工程師寫一行就能放進頁面' },
    { id: 'l-card', text: '程式裡的書卡元件 `<BookCard>`：給它書名、作者與封面，就畫出一張排好版的書卡' },
    { id: 'l-field', text: '程式裡的輸入欄位元件 `<TextField>`：預設、聚焦與錯誤三種狀態都做好了，錯誤時在欄位下方顯示說明' },
    { id: 's-tokens', text: 'token 檔 `tide-tokens.json`：把「主要動作的顏色」「控制項的圓角」等決定寫成名稱與值，設計工具和程式都從這一份檔案讀取' },
    { id: 's-usage', text: '「主要按鈕」的使用說明：一個畫面最多一個主要按鈕、刪除不用主要按鈕；每條規則都附上書店與咖啡的正反例，並連到設計工具與程式裡的同一個元件' },
    { id: 's-proposal', text: '「新增元件的提案」：寫明哪個產品需要、為什麼現有的元件不夠用，每兩週由維護小組審查一次' },
    { id: 's-changelog', text: '變更紀錄：「2.1.0：按鈕新增『小』尺寸。2.0.0：移除舊的 `.btn-blue`，請改用 `<Button>`。」' },
    { id: 's-team', text: '維護小組：兩位設計師與兩位工程師，每週撥一半的時間修元件、更新文件、回答各團隊的問題' },
  ],
};

/** CA1 classify: a year of 潮汐, three benefits and three costs. */
const year: CaseScenario = {
  id: 'dsy01-year', title: '潮汐上線一年後',
  description: '島嶼生活集團建立了設計系統「潮汐」，書店與咖啡都改用它的 token 與元件。一年後，設計主管記下了這十一件事，準備在年度檢討時說明潮汐帶來了什麼、花掉了什麼。',
  cards: [
    { id: 'y-checkout', text: '書店與咖啡的結帳頁，「前往付款」終於長得一樣：兩邊都是會員的讀者，不必重新認一次按鈕' },
    { id: 'y-support', text: '客服不再收到「搜尋頁的加入書單是不是壞了」的詢問：三個頁面的按鈕長得一樣了' },
    { id: 'y-campaign', text: '咖啡的夏季活動頁用現成的元件拼起來，從設計到上線花了三天，以前要兩週' },
    { id: 'y-handoff', text: '設計師交稿時寫「主要按鈕」「書卡」，工程師不必再量內距與色碼，來回確認的訊息少了一半' },
    { id: 'y-focus', text: '按鈕元件補上清楚的鍵盤焦點外框，用鍵盤操作的讀者在書店與咖啡的每一頁都看得到焦點在哪裡；只改了元件一次' },
    { id: 'y-error', text: '輸入欄位元件把錯誤說明和欄位關聯起來，螢幕閱讀器會一起念出；所有用到它的表單都有了' },
    { id: 'y-hours', text: '兩位工程師每週一半的時間花在修元件、回答各團隊的問題，這些時間不能拿去做產品的新功能' },
    { id: 'y-proposal', text: '咖啡團隊想要「小」尺寸的按鈕，要先寫提案，等維護小組兩週一次的審查，才能用在新頁面' },
    { id: 'y-radius', text: '書店與咖啡對按鈕的圓角該是 8px 還是 12px 各有意見，最後依規則交給維護小組決定' },
    { id: 'y-legacy', text: '書店的舊頁面還有 140 處寫死的藍色與自己做的按鈕，要一頁一頁換成潮汐的元件' },
    { id: 'y-deprecate', text: '舊的 `.btn-blue` 宣布廢棄後，兩個團隊排不出時間改，只好在舊頁面上再留半年' },
  ],
};

/** CA2: this lesson's decision table (a teaching model, not an industry rule); R3 and R5 are blanked by an exercise. */
const need: CaseScenario = {
  id: 'dsy01-need', title: '需不需要設計系統',
  description: '島嶼生活集團的設計主管把「需不需要設計系統」整理成三個條件：要保持一致的產品有幾個；做介面的人（設計師加前端工程師）有幾位；相同的元件是否經常被重做（每做一個新頁面，又把按鈕、卡片做一次）。她的原則是：先做最便宜、又足以解決問題的那一層。兩個以上的產品、6 人以上時，不論重做頻率，建立設計系統：要對齊的人與產品多到值得有人專門維護。其他情況撐不起、也還不需要專人維護，所以不建立設計系統：相同的元件經常重做，就建立元件庫（有兩個以上的產品時，由它們共用）；很少重做，但產品或人數有一項多了（一個產品 6 人以上，或兩個以上的產品），就先寫風格指南；只有一個產品、5 人以下、很少重做，大家當面對齊就好，暫時不需要。這張表是本課整理的教學模型，不是業界規定；表中的「？」要在練習中補完。',
  tables: [{
    id: 'teams', title: '三個團隊', head: ['團隊', '產品', '設計師', '前端工程師', '介面怎麼做'], numeric: ['設計師', '前端工程師'],
    rows: [
      ['島嶼生活集團', '島嶼書店、島嶼咖啡', '4', '10', '兩個產品各自做按鈕、表單與卡片，新頁面常常把它們重做一次'],
      ['島嶼民宿', '一個訂房網站', '1', '2', '網站一年改版一次，平常只換房間照片與價格'],
      ['島嶼市集', '一個市集網站', '2', '4', '每週上線一個新的活動頁，每次都重做商品卡片與按鈕'],
    ],
  }],
  decisionTables: [{
    id: 'need', title: '需不需要設計系統（本課的決策表）',
    conditions: [
      { id: 'products', label: '要保持一致的產品', values: ['一個', '兩個以上'] },
      { id: 'people', label: '做介面的人（設計師加前端工程師）', values: ['5 人以下', '6 人以上'] },
      { id: 'rebuild', label: '相同的元件被重做', values: ['很少', '經常'] },
    ],
    actions: [
      { id: 'none', label: '暫時不需要' }, { id: 'guide', label: '先寫風格指南' },
      { id: 'library', label: '建立元件庫' }, { id: 'system', label: '建立設計系統' },
    ],
    rules: [
      { id: 'R1', when: { products: '一個', people: '5 人以下', rebuild: '很少' }, then: ['none'] },
      { id: 'R2', when: { products: '一個', people: '6 人以上', rebuild: '很少' }, then: ['guide'] },
      { id: 'R3', when: { products: '兩個以上', people: '5 人以下', rebuild: '很少' }, then: ['guide'] },
      { id: 'R4', when: { products: '一個', rebuild: '經常' }, then: ['library'] },
      { id: 'R5', when: { products: '兩個以上', people: '5 人以下', rebuild: '經常' }, then: ['library'] },
      { id: 'R6', when: { products: '兩個以上', people: '6 人以上' }, then: ['system'] },
    ],
  }],
};

// ---- case-analysis: exercises ---------------------------------------------------------------------------------------
const ARTEFACTS: Record<string, string> = {
  'g-colors': 'guide', 'g-type': 'guide', 'g-voice': 'guide', 'g-logo': 'guide',
  'l-file': 'library', 'l-button': 'library', 'l-card': 'library', 'l-field': 'library',
  's-tokens': 'system', 's-usage': 'system', 's-proposal': 'system', 's-changelog': 'system', 's-team': 'system',
};
const artefactsExercise: CaseExercise = {
  id: 'dsy01-x-artefacts', kind: 'classify', scenario: 'dsy01-artefacts', title: '風格指南、元件庫，還是設計系統',
  statement: '把島嶼生活集團手上的十三樣東西，歸到「風格指南」「元件庫」或「設計系統才有的部分」。設計系統包含另外兩層，所以每一樣都問：最少要有哪一層，才會有它？寫給人讀、照著做的規則，是風格指南；做好、可以直接拿來用的零件，是元件庫；把規則與零件連起來，或讓它們跟著產品更新的，才是設計系統另外加上的部分。',
  items: ['s-tokens', 'g-colors', 'l-file', 's-usage', 'g-voice', 'l-button', 's-proposal', 'g-type', 'l-card', 's-changelog', 'g-logo', 'l-field', 's-team'],
  categories: [{ id: 'guide', label: '風格指南' }, { id: 'library', label: '元件庫' }, { id: 'system', label: '設計系統才有的部分' }],
  answer: ARTEFACTS,
  hints: [
    '先找出寫給人讀、照著做的規則：顏色、字體、語氣、標誌。它們不含任何做好的零件。',
    '再找出可以直接拖進稿子、或寫一行就放進頁面的零件。',
    '剩下的都在回答「怎麼讓大家用同一份、何時用、怎麼改、誰來改」：共用的來源、使用說明、流程、版本與人。',
  ],
  explanation: '風格指南：色票、字體規範、語氣與用詞、標誌規則，都是寫給人讀的規則，照著做仍要自己動手。元件庫：設計工具的共用檔、`<Button>`、`<BookCard>`、`<TextField>`，都是做好的零件，拿來就能用。設計系統才有的部分：token 檔讓設計工具與程式讀同一份值，是共享語言的來源；「主要按鈕」的使用說明把風格指南的規則接到元件上，而且跨了兩個產品；提案流程、變更紀錄與維護小組，讓規則與元件跟著產品更新，也是設計系統的成本所在。容易猶豫的兩樣：色票與 token 檔都有顏色，差別在誰讀它，色票給人看、照著手抄，token 檔給工具讀，改一次兩邊一起變；設計工具的共用檔聽起來很像「系統」，但它裡面是零件，沒有說明何時用，也沒有流程決定怎麼改。這是本課的分法：判斷的依據是內容，不是名稱，有些公司把一份色票也叫做設計系統。',
  mistakes: [
    { answer: { ...ARTEFACTS, 's-tokens': 'guide' }, rule: 'classify.category', why: '看到顏色就歸到風格指南：色票也有顏色，但它是給人看、照著手抄的；token 檔是設計工具與程式共讀的同一份來源，改一次兩邊一起變，這是設計系統才有的共享語言。' },
    { answer: { ...ARTEFACTS, 'l-file': 'system' }, rule: 'classify.category', why: '「共用檔」聽起來像系統：但它裡面是做好的零件，屬於元件庫；何時用、誰可以改、改了怎麼通知大家，它都沒有回答。' },
    { answer: { ...ARTEFACTS, 's-usage': 'guide' }, rule: 'classify.category', why: '把使用說明當成風格指南：風格指南只寫顏色、字體與語氣，不含元件；這份說明把規則接到設計工具與程式裡的同一個元件，還跨了兩個產品，是設計系統把前兩層連起來的部分。' },
  ],
};

const YEAR: Record<string, string> = {
  'y-checkout': 'consistency', 'y-support': 'consistency', 'y-campaign': 'speed', 'y-handoff': 'speed', 'y-focus': 'a11y', 'y-error': 'a11y',
  'y-hours': 'people', 'y-proposal': 'governance', 'y-radius': 'governance', 'y-legacy': 'migration', 'y-deprecate': 'migration',
};
const yearExercise: CaseExercise = {
  id: 'dsy01-x-year', kind: 'classify', scenario: 'dsy01-year', title: '是哪一種效益，哪一種成本',
  statement: '把潮汐上線一年後的十一件事，歸到它是哪一種效益，或哪一種成本。成本的三類容易混淆，問自己它花掉的是什麼：照顧系統的時間（維護的人力）、決定怎麼改的規則與等待（治理），還是把既有的頁面換過去、跟上新版的工夫（遷移）。',
  items: ['y-radius', 'y-campaign', 'y-legacy', 'y-focus', 'y-hours', 'y-checkout', 'y-deprecate', 'y-handoff', 'y-proposal', 'y-error', 'y-support'],
  categories: [
    { id: 'consistency', label: '效益：一致' }, { id: 'speed', label: '效益：速度' }, { id: 'a11y', label: '效益：無障礙一次做好' },
    { id: 'people', label: '成本：維護的人力' }, { id: 'governance', label: '成本：治理' }, { id: 'migration', label: '成本：遷移' },
  ],
  answer: YEAR,
  hints: [
    '先分成好事與代價兩堆，再在每一堆裡細分。',
    '效益問這件事好在哪裡：看起來一樣、做得更快，還是讓用鍵盤或螢幕閱讀器的讀者也能用？',
    '成本裡，等審查、由誰決定，是治理；花在修元件、回答問題的時間，是人力；舊頁面要換、舊元件要改，是遷移。',
  ],
  explanation: '一致：結帳頁的「前往付款」與搜尋頁的「加入書單」，好處在讀者不必重新認按鈕。速度：活動頁三天上線、交稿時寫名字不寫數字，省下的是做與溝通的時間。無障礙一次做好：焦點外框與錯誤說明的關聯都只在元件裡做一次，每個用到它的頁面都得到；頁面的其他部分仍要各自檢查。維護的人力：兩位工程師一半的時間。治理：提案與審查讓「小」尺寸晚兩週才能用，圓角的爭論依規則交給維護小組決定；這些規則讓系統不會亂，代價是改變變慢。遷移：舊頁面上 140 處寫死的藍色要換，廢棄的 `.btn-blue` 要在舊頁面上多留半年。這些成本不會在建好之後消失：只要系統還在用，就要有人維護、有規則決定怎麼改、有頁面要跟上新版。',
  mistakes: [
    { answer: { ...YEAR, 'y-radius': 'people' }, rule: 'classify.category', why: '爭論的是「由誰決定、依什麼規則決定」，這是治理；維護的人力指的是照顧系統花掉的時間，例如修元件、回答問題。' },
    { answer: { ...YEAR, 'y-focus': 'consistency' }, rule: 'classify.category', why: '每一頁的焦點外框都一樣，看起來也是一致；但這件事的價值在用鍵盤的讀者看得到自己在哪裡，而且只改一次元件就讓每一頁都有，是無障礙一次做好。' },
    { answer: { ...YEAR, 'y-deprecate': 'governance' }, rule: 'classify.category', why: '宣布廢棄是治理的決定，但這一件記下的代價是舊頁面要改、兩個團隊排不出時間，這是遷移：讓既有的頁面跟上新版。' },
  ],
};

const innExercise: CaseExercise = {
  id: 'dsy01-x-inn', kind: 'choice', scenario: 'dsy01-need', title: '島嶼民宿要不要建立設計系統',
  statement: '依本課的決策表判斷。島嶼民宿只有一個訂房網站，1 位設計師、2 位前端工程師；網站一年改版一次，平常只換房間照片與價格。老闆看到別家公司介紹自己的設計系統，也想請團隊花兩個月做一套。先判斷民宿在三個條件上的值，再查表。',
  query: { query: 'rule', table: 'need', when: { products: '一個', people: '5 人以下', rebuild: '很少' } },
  options: [
    { value: 'system', label: '建立設計系統' },
    { value: 'none', label: '暫時不需要' },
    { value: 'guide', label: '先寫風格指南' },
    { value: 'library', label: '建立元件庫' },
  ],
  hints: [
    '把三個條件一個一個對：幾個產品？設計師加前端工程師一共幾位？一年改版一次算經常，還是很少？',
    '別家公司需要，不代表民宿需要：決策表看的是民宿自己的條件。',
  ],
  explanation: '民宿是「一個產品、5 人以下（共 3 位）、很少重做」，落在 R1：暫時不需要。三個人坐在一起，看一眼就能對齊按鈕與顏色；一年改版一次，也很少有機會把同一個元件做第二次。花兩個月建立設計系統，之後還要有人維護、有規則決定怎麼改，這些成本在三個人的團隊裡換不到對應的回報。其他合理的做法：把網站用到的顏色與字體記在一頁共用的筆記裡，花不到一個下午，下次改版時就不必重新猜。暫時不需要不是永遠不需要：民宿如果開了第二個品牌，或開始每週做活動頁，就再查一次表。',
  mistakes: [
    { answer: { choice: '0' }, rule: 'choice.wrong', why: '看到別家公司有，就想要一套：設計系統的成本是持續的維護人力與規則，三個人、一年改版一次的團隊，付出的時間拿不回來。' },
    { answer: { choice: '3' }, rule: 'choice.wrong', why: '以為有元件庫總是比較好：元件庫在相同的元件經常重做時才划算；民宿一年改版一次，平常只換照片與價格。' },
    { answer: { choice: '2' }, rule: 'choice.wrong', why: '先寫風格指南，是給產品或人數多一些的團隊（一個產品 6 人以上，或兩個以上的產品）；三個人當面就能對齊。' },
  ],
};

const marketExercise: CaseExercise = {
  id: 'dsy01-x-market', kind: 'choice', scenario: 'dsy01-need', title: '島嶼市集該先做哪一層',
  statement: '依本課的決策表判斷。島嶼市集經營一個市集網站，有 2 位設計師、4 位前端工程師；每週都要上線一個新的活動頁，每一次都把商品卡片與「加入購物車」按鈕重新做一次，上個月三個活動頁的商品卡片就長成三個樣子。先判斷市集在三個條件上的值，再查表。',
  query: { query: 'rule', table: 'need', when: { products: '一個', people: '6 人以上', rebuild: '經常' } },
  options: [
    { value: 'guide', label: '先寫風格指南' },
    { value: 'library', label: '建立元件庫' },
    { value: 'system', label: '建立設計系統' },
    { value: 'none', label: '暫時不需要' },
  ],
  hints: [
    '設計師加前端工程師一共幾位？剛好落在哪一段？',
    '找到涵蓋這個組合的規則之後，看看它有沒有用到人數這個條件。',
  ],
  explanation: '市集是「一個產品、6 人以上（2 加 4）、經常重做」，落在 R4：建立元件庫。這條規則不看人數：只有一個產品時，痛處是每週把同一張商品卡片再做一次，把它做成大家都用的元件，就直接解決了；六個人都在同一個產品裡，元件的用法還能當面講清楚。建立設計系統也做得到，但提案流程、版本與專人維護的成本，是為了讓多個產品對齊而付的，市集只有一個網站。只寫風格指南不夠：規則寫得再清楚，每週還是有人要照著規則把卡片再做一次。其他合理的選擇：在元件庫旁邊順手寫一頁顏色與字體的規則，花費很小；市集如果開了第二個網站，或團隊大到分成好幾組，就是重新查表的時候。',
  mistakes: [
    { answer: { choice: '2' }, rule: 'choice.wrong', why: '看到 6 人以上就選設計系統：R6 還要有兩個以上的產品，市集只有一個網站。' },
    { answer: { choice: '0' }, rule: 'choice.wrong', why: '只寫規則，商品卡片每週還是要重做一次：經常重做時，痛處要用共用的元件解決。' },
  ],
};

const NEED_ACTIONS = ['none', 'guide', 'library', 'system'];
/** One rule of the decision-table exercise as a learner fills it: its three conditions and the one action it picks. */
const fill = (rule: string, products: string, people: string, rebuild: string, action: string): Record<string, string> => ({
  [`${rule}.products`]: products, [`${rule}.people`]: people, [`${rule}.rebuild`]: rebuild,
  ...Object.fromEntries(NEED_ACTIONS.map(a => [`${rule}.${a}`, a === action ? 'yes' : 'no'])),
});

const policyExercise: CaseExercise = {
  id: 'dsy01-x-policy', kind: 'decision-table', scenario: 'dsy01-need', table: 'need', title: '補完「需不需要設計系統」的決策表',
  statement: '「需不需要設計系統」是本課的決策表，只寫好了 R1、R2、R4、R6。依情境說明裡設計主管的原則，補完 R3 與 R5 的條件與動作（條件選「－」表示不論這個條件是什麼），讓表涵蓋每一種條件組合、沒有矛盾，而且每種組合選出的做法都符合原則。',
  blanks: [{ rule: 'R3' }, { rule: 'R5' }],
  hints: [
    '先列出還沒有規則的組合：產品兩種、人數兩種、重做兩種，一共八種。R1、R2、R4、R6 已經涵蓋哪幾種？',
    '剩下的兩種都是「兩個以上的產品、5 人以下」：原則說這時撐不起專人維護。',
    '兩個產品經常重做時，痛處和市集一樣是重做；很少重做時，要的是一份共同的規則。',
  ],
  explanation: 'R3 是「兩個以上的產品、5 人以下、很少重做」→ 先寫風格指南；R5 是「兩個以上的產品、5 人以下、經常重做」→ 建立元件庫。展開之後，R1、R2、R3、R5 各涵蓋一種組合，R4 與 R6 各涵蓋兩種，合起來剛好八種，沒有重疊。這兩條規則處理的是「產品多、人少」：兩個產品需要對齊，但五個人撥不出專人維護一套系統，所以先做便宜的那一層，讓兩個產品共用：很少重做時共用一份風格指南，經常重做時共用一套元件庫。等人數多到能撥出維護的人力，就落到 R6。這是本課的教學模型；有些小團隊直接採用現成的開源設計系統，只換顏色與字體，也是合理的做法，那時一部分維護的成本由別人承擔。',
  mistakes: [
    { answer: { ...fill('R3', '兩個以上', '5 人以下', '很少', 'guide'), ...fill('R5', '兩個以上', '5 人以下', '經常', 'system') }, rule: 'decision.differs', why: '以為有兩個產品就該建立設計系統：原則把設計系統留給兩個以上的產品，而且 6 人以上；五個人撥不出專人維護，經常重做時先共用元件庫。' },
    { answer: { ...fill('R3', '兩個以上', '-', '很少', 'guide'), ...fill('R5', '兩個以上', '5 人以下', '經常', 'library') }, rule: 'decision.contradiction', why: 'R3 不看人數：「兩個以上的產品、6 人以上、很少重做」同時落在 R3（先寫風格指南）與 R6（建立設計系統），同一個團隊會查到兩種做法。' },
    { answer: { ...fill('R3', '兩個以上', '5 人以下', '很少', 'guide'), ...fill('R5', '一個', '5 人以下', '經常', 'library') }, rule: 'decision.incomplete', why: 'R5 寫成一個產品：這個組合 R4 已經涵蓋了，「兩個以上的產品、5 人以下、經常重做」卻沒有任何規則，查不到該做什麼。' },
    { answer: { 'R3.products': '兩個以上', 'R3.people': '5 人以下', 'R3.rebuild': '很少' }, rule: 'decision.missing', why: '只填了 R3 的條件，R3 的動作與整條 R5 都還沒有選。' },
  ],
};

export const DSY01: LessonContent = {
  lessonId: 'DSY01',
  motivation: '島嶼書店的「加入書單」在首頁、書籍頁與搜尋結果各做了一次：三個按鈕寫的字一樣，圓角、內距與藍色卻各不相同。單看每一頁都沒有錯，放在一起，讀者就會懷疑它們是不是同一個動作。島嶼生活集團接著還要經營第二個產品島嶼咖啡，如果每個團隊、每一頁都再做一次，不一致只會越來越多。這一課分清楚風格指南、元件庫與設計系統各自解決什麼，看設計與工程怎麼用同一套名字溝通，列出設計系統的效益與要付出的成本，再用一張決策表判斷一個團隊需不需要它，以及什麼時候還不需要。',
  sections: [
    {
      id: 'dsy01-problem', title: '同一個按鈕，做了三次',
      blocks: [
        { type: 'p', text: '島嶼書店的網站是幾年間陸續做出來的。首頁的「本週新書」是設計師畫新版首頁時做的；書籍頁晚了半年，另一位工程師參考的是舊的設計稿；搜尋結果頁則是趕年底活動時由外包團隊加上的。三個頁面都有「加入書單」，每一次都有人重新決定它的內距、圓角與顏色。下面把三個頁面的按鈕放在一起，style.css 裡的三條規則分別來自三個時間、三個人：' },
        { type: 'example', id: 'dsy01-drift' },
        { type: 'p', text: '事實清單說明了兩件事：三個按鈕的文字、文字顏色與字級相同，讀者會把它們當成同一個動作；底色、圓角與內距卻兩兩不同，一個是小圓角的深藍，一個是膠囊形的亮藍，一個是直角的小按鈕。UI01 與 IXD02 談過「同一個動作，同一個樣子」：讀者學會一次，就不必每頁重新判斷。這裡的問題不是哪一個按鈕做錯了，三個單獨看都清楚；問題是它們在同一個產品裡，卻說著三種不同的話。' },
        { type: 'p', text: '一頁一頁把它們修好並不難，UI01 的設計練習就是這麼做的。難的是下一頁：第四個頁面的工程師找不到「正確的按鈕」在哪裡，只能再參考某一頁、再寫一條自己的規則。不一致會一直長回來，原因不是有人粗心，而是團隊缺少三樣東西：寫下來的共同規則、一個大家都拿來用的元件，以及一套讓前兩者跟著產品更新的做法。這三樣東西，就是這一課要分清楚的風格指南、元件庫與設計系統。' },
      ],
    },
    {
      id: 'dsy01-three', title: '風格指南、元件庫與設計系統',
      blocks: [
        { type: 'p', text: '這三個名稱常被混用：有的公司把一份色票叫做設計系統，也有人以為裝了一套元件就有了設計系統。本課用下面的分法，判斷的依據是內容，不是名稱：' },
        { type: 'table', head: ['名稱', '是什麼', '裡面有什麼', '解決的問題'], rows: [
          ['風格指南（style guide）', '寫下「長什麼樣子、怎麼說話」的規則，給人讀', '色票、字體與字級、標誌的用法、圖片風格、語氣與用詞', '大家照同一份規則做，但每個人仍要自己動手做一次'],
          ['元件庫（component library）', '做好、可以直接拿來用的介面零件', '設計工具裡的元件、程式裡的元件，以及它們的樣式與狀態', '不必每一頁重做按鈕、表單與卡片'],
          ['設計系統（design system）', '風格指南加元件庫，再加上把它們連起來、讓它們跟著產品更新的部分', '設計與程式共用的 token、元件的使用說明、提案與審查流程、版本與變更紀錄、負責維護的人', '多個團隊、多個產品長期保持一致，改一處就能更新每一處'],
        ] },
        { type: 'p', text: '三者是一層包一層的關係：設計系統包含風格指南與元件庫。所以判斷一樣東西屬於哪一層，要問「最少要有哪一層，才會有它」：一份色票，只有風格指南的團隊也會有；一個做好的按鈕元件，有元件庫就會有；設計工具與程式共讀的 token 檔、新增元件的提案流程，只有把前兩者當成一個系統來經營時才會出現。島嶼生活集團手上已經有不少東西，散在共用硬碟、設計工具與程式庫裡：' },
        { type: 'example', id: 'dsy01-artefacts' },
        { type: 'callout', tone: 'note', title: '有元件庫，不等於有設計系統', text: '常見的誤會是：「我們已經有一套按鈕與表單元件，所以有設計系統了。」元件庫回答的是「怎麼做」，沒有回答「何時用、為什麼這樣用、誰可以改、改了怎麼通知大家」。少了這些，元件庫自己也會分裂：書店的團隊在自己的程式裡改了按鈕的圓角，咖啡的團隊不知道，兩個產品又開始不一樣。' },
      ],
    },
    {
      id: 'dsy01-language', title: '共享語言：設計與工程說同一套話',
      blocks: [
        { type: 'p', text: '回頭看第一個範例的 style.css：同一個「加入書單」，在程式裡叫 `.hero-cta`、`.add` 與 `.save-btn`；在設計稿上可能叫「藍色大按鈕」，在會議裡叫「那個加入的按鈕」。名字不同，大家就很難確定說的是不是同一個東西，也很難問「這一頁用的是不是正確的按鈕」。' },
        { type: 'p', text: '設計系統的一個核心價值是共享語言（shared language）：設計與工程對同一個東西用同一個名字。設計工具裡的元件叫「Button／Primary」，程式裡就是 `<Button variant="primary">`；設計稿上標的是「主要動作的顏色」，token 檔裡就是 `color.action`；狀態都叫預設、懸停、焦點、按下與停用。設計師交出的稿子寫的是名字，不是一組要工程師自己量的數字；工程師回報問題時說「這一頁的主要按鈕少了停用狀態」，對方一聽就知道是哪一個。' },
        { type: 'p', text: '下面是同樣三個頁面，改成共用同一個按鈕元件 `tide-button`。潮汐（Tide）是島嶼生活集團後來建立的設計系統，本課最後一節會看到集團為什麼決定建立它，這座島接下來的課也都以它為例。按鈕的樣子只寫在一個地方：' },
        { type: 'example', id: 'dsy01-shared' },
        { type: 'p', text: '三個按鈕現在由同一條規則決定，事實清單裡它們的文字、底色、圓角與內距都相同。打開「動手改這個範例」，把 `.tide-button` 的圓角改成 `12px` 再執行，三個頁面一起改變：改一處，每一處都更新。這個範例只做到元件庫這一層。把 `#1e5bb8`、`8px` 這些值寫成具名的 token 是 DSY02 的主題；讓元件跟著語意 token、讓主題與品牌換掉整組值，是 DSY03、DSY04 的主題。顏色怎麼排成色階、深色主題怎麼設計，請回到 UI09 與 UI13。' },
      ],
    },
    {
      id: 'dsy01-tradeoffs', title: '效益與成本',
      blocks: [
        { type: 'p', text: '設計系統的效益，常歸成三類：' },
        { type: 'list', items: [
          '一致：同一個元件在每一頁、每個產品都長得一樣、行為也一樣。讀者學一次就會，從書店到咖啡不必重新認一次按鈕。',
          '速度：新頁面用現成的元件拼起來，不必每次從零決定內距與顏色；設計與工程的溝通也因為共享語言而變短。',
          '無障礙一次做好：焦點外框、文字對比、錯誤說明與欄位的關聯，在元件裡做對一次，每個用到它的頁面都得到。',
        ] },
        { type: 'p', text: '成本也常歸成三類，而且它們不會在建好之後消失：' },
        { type: 'list', items: [
          '維護的人力：要有人修元件、更新文件、回答各團隊的問題。這些人的時間，不能拿去做產品的新功能。',
          '治理（governance）：誰可以改、新元件怎麼提案、由誰決定、多久發布一次。規則讓系統不會變回另一堆不一致的東西，也讓每一次改變變慢。',
          '遷移：既有的頁面要一頁一頁換成系統的元件；元件改版或廢棄時，每個產品都要跟上。',
        ] },
        { type: 'callout', tone: 'warning', title: '元件做對，不等於整頁都無障礙', text: '用了有焦點外框、對比足夠的按鈕元件，只保證這個按鈕的那幾項做對了。頁面的標題結構、圖片的替代文字、內容的順序，仍是每一頁自己的事，要各自檢查。自動檢查能找出一部分問題，通過它們不代表符合 WCAG 的每一條準則；怎麼把無障礙的要求寫進元件，是 DSY07 的主題。' },
        { type: 'p', text: '潮汐上線一年後，島嶼生活集團記下了這些事。每一件是哪一種效益，或哪一種成本？' },
        { type: 'example', id: 'dsy01-year' },
      ],
    },
    {
      id: 'dsy01-decide', title: '需不需要設計系統',
      blocks: [
        { type: 'p', text: '效益隨著「要對齊的東西」變多而變大：產品越多、做介面的人越多、相同的元件重做得越頻繁，不一致的代價越高，共用的回報也越高。成本卻有一部分是固定的：再小的設計系統，也要有人維護、有規則決定怎麼改。所以問題不是「設計系統好不好」，而是「對這個團隊，現在划不划得來」。下面的決策表把這個取捨整理成本課的教學模型，並列出三個虛構的團隊：' },
        { type: 'example', id: 'dsy01-need' },
        { type: 'p', text: '先看島嶼生活集團：兩個產品（書店與咖啡），4 位設計師與 10 位前端工程師，兩個產品各自做按鈕、表單與卡片，新頁面常常把它們重做一次。它落在 R6：兩個以上的產品、6 人以上，不論重做頻率，建立設計系統。14 個人分在兩個產品裡，不一定每天見面；沒有共同的元件與規則，書店與咖啡會各自長成兩套。人數也夠多，撥出幾個人的部分時間維護系統，比 14 個人各自重做划算。集團因此建立了潮汐。' },
        { type: 'p', text: '反過來，一個只有一個產品、三五個人、介面很少重做的團隊，多半還不需要設計系統：大家坐在一起，看一眼就能對齊，一頁共用的筆記就夠了；花時間建立提案流程與版本紀錄，反而拖慢產品。這不是永遠不需要，而是「還沒」。出現第二個產品、團隊開始分組，或同一個元件一再被重做，都是重新查一次表的時機。版本與廢棄是 DSY09 的主題，治理與貢獻流程是 DSY11（規劃中）的主題。' },
        { type: 'callout', tone: 'note', title: '這張決策表是教學模型', text: '表把三個條件各分成兩段，是為了讓取捨看得清楚，不是業界的門檻。實務上還有其他合理的選擇：一個產品但有四十個人的團隊，常常直接建立設計系統；產品之間差異很大時（例如一個是網站、一個是收銀機的畫面），共用的可能只有 token，不是元件。也可以從小開始：先把風格指南與一兩個最常重做的元件放在一起，需要時再補上流程與版本。練習的答案以這張表為準。' },
      ],
    },
  ],
  examples: [],
  exercises: [],
  quiz: [
    {
      id: 'dsy01-q1', prompt: '島嶼咖啡的「品牌手冊」寫了咖啡青綠的色碼、標題與內文的字體，以及對顧客說話的語氣；裡面沒有任何做好的元件，也沒有寫誰可以修改它。依本課的分法，它是哪一種？',
      options: ['元件庫', '設計系統', '風格指南', '都不是：沒有元件就什麼都不算'],
      answer: 2,
      explanation: '色碼、字體與語氣都是寫給人讀、照著做的規則，這是風格指南。它沒有做好的零件，所以不是元件庫；也沒有把規則接到元件、沒有流程與維護的人，所以還不是設計系統。風格指南本身就有用：沒有元件，大家至少照同一份規則做。',
    },
    {
      id: 'dsy01-q2', prompt: '「同一個『加入書單』，做了三次」範例的事實清單，說明了哪一件事？',
      options: [
        '三個按鈕的文字相同，底色、圓角與內距卻兩兩不同',
        '三個按鈕的外觀完全一樣，只是放在三個不同的頁面上',
        '有一個按鈕的文字和另外兩個不同，讀者因此分不出它們',
        '三個按鈕只差在顏色，形狀與大小都一樣',
      ],
      answer: 0,
      explanation: '範例的檢查確認：三個按鈕的文字、文字顏色與字級相同，讀者會把它們當成同一個動作；底色、圓角與內距卻兩兩不同，有小圓角的、膠囊形的、直角的。不只顏色，形狀與大小也不一樣。問題不在任何一個按鈕做錯，而在同一個動作長成三個樣子。',
    },
    {
      id: 'dsy01-q3', prompt: '設計師在稿子上標「主要按鈕」，工程師在程式裡寫 `<Button variant="primary">`，token 檔裡主要動作的顏色叫 `color.action`。這種共享語言最直接的好處是什麼？',
      options: [
        '雙方說的是同一個東西，不必再量數字、猜是哪一個',
        '只要名字統一，頁面就會自動符合 WCAG 的每一條準則',
        '工程師從此不必再寫任何一行 CSS 或程式',
        '書店與咖啡從此必須使用同一個品牌色',
      ],
      answer: 0,
      explanation: '共享語言讓設計與工程對同一個東西用同一個名字：交稿寫的是名字，回報問題時說「主要按鈕少了停用狀態」，對方立刻知道是哪一個。名字不會讓頁面自動符合 WCAG，工程師仍然要寫程式；兩個產品也可以用同一個名字 `color.action` 指向不同的品牌色，那是 DSY04 的主題。',
    },
    {
      id: 'dsy01-q4', prompt: '下面哪一件事，是導入設計系統的「遷移」成本？',
      options: [
        '兩位工程師每週撥一半的時間回答元件的問題',
        '新元件要先寫提案，等兩週一次的審查才能用',
        '設計師交稿時改寫元件的名字，不再寫內距與色碼',
        '把舊頁面一頁一頁換成系統的元件',
      ],
      answer: 3,
      explanation: '遷移是把既有的頁面換成系統的元件，以及元件改版或廢棄時讓產品跟上。花在回答問題的時間是維護的人力；提案與審查是治理；交稿改寫名字是共享語言帶來的速度，屬於效益，不是成本。',
    },
    {
      id: 'dsy01-q5', prompt: '島嶼旅行社只有一個官網，3 位設計師與 5 位前端工程師；版面一年改一次，平常只上架新行程。依本課的決策表，它應該先做什麼？',
      options: ['暫時不需要', '先寫風格指南', '建立元件庫', '建立設計系統'],
      answer: 1,
      explanation: '旅行社是「一個產品、6 人以上（3 加 5）、很少重做」，落在 R2：先寫風格指南。八個人不一定每天坐在一起，需要一份共同的顏色、字體與語氣規則；版面很少重做，元件庫的回報還不大；只有一個產品，也不必付設計系統的流程與維護成本。如果它之後每週都要做活動頁，就會落到 R4，改建元件庫。',
    },
    {
      id: 'dsy01-q6', prompt: '潮汐的按鈕元件有清楚的焦點外框，文字對比也達到 WCAG 的 AA。下面哪一個說法最恰當？',
      options: [
        '用到這個按鈕的每一頁，都已經完整符合 WCAG 的每一條準則',
        '這個按鈕在每一頁都做對了，頁面的其他部分仍要各自檢查',
        '只要元件庫夠完整，以後就不需要再做任何無障礙檢查',
        '焦點外框只對用滑鼠的讀者有幫助，用鍵盤的讀者用不到',
      ],
      answer: 1,
      explanation: '把無障礙做進元件，是「做對一次，每一頁都得到」：每個用到它的按鈕都有同樣的焦點外框與對比。但頁面的標題結構、圖片的替代文字與內容順序，元件管不到，要各自檢查；通過幾項檢查，也不代表符合 WCAG 的每一條準則。焦點外框正是給用鍵盤的讀者看的，讓他們知道自己在哪裡。',
    },
    {
      id: 'dsy01-q7', prompt: '島嶼市集的工程師說：「我們已經有一套按鈕與商品卡片的元件，所以我們有設計系統了。」依本課的分法，這句話少了什麼？',
      options: [
        '少了程式：只有寫成程式的元件才算，設計工具裡的都不算',
        '什麼都不少：元件庫和設計系統是同一件事的兩個名字',
        '少了何時用、誰可以改、改了怎麼通知：使用說明、流程與維護的人',
        '少了第二個產品：只有一個產品的團隊不可能有設計系統',
      ],
      answer: 2,
      explanation: '元件庫是做好的零件，回答「怎麼做」。設計系統在風格指南與元件庫之外，還要把它們連起來、讓它們跟著產品更新：共用的 token、使用說明、提案與審查流程、版本與變更紀錄、負責維護的人。設計工具與程式裡的元件都算元件庫的一部分；一個產品的團隊也可以有設計系統，只是依本課的決策表，市集現在先建元件庫比較划算。',
    },
    {
      id: 'dsy01-q8', prompt: '本課說，只有一個產品、三五個人、介面很少重做的團隊「暫時不需要」設計系統。主要的理由是什麼？',
      options: [
        '設計系統只適合大公司，小團隊不管長到多大都用不到',
        '持續的維護與規則，在當面就能對齊的團隊裡換不到回報',
        '小團隊做的介面不需要一致，讀者不會注意到',
        '小團隊沒有前端工程師，做不出可以共用的元件',
      ],
      answer: 1,
      explanation: '設計系統的成本有一部分是固定的：要有人維護、有規則決定怎麼改。三五個人坐在一起，看一眼就能對齊，這些成本換不到對應的回報。小團隊的介面一樣需要一致，只是用當面溝通與一頁筆記就做得到；「暫時」的意思是團隊長大、出現第二個產品或元件一再重做時，要重新判斷。',
    },
  ],
  webCode: {
    examples: [driftPage, sharedPage],
    exercises: [],
  },
  cases: {
    scenarios: [artefacts, year, need],
    exercises: [artefactsExercise, yearExercise, innExercise, marketExercise, policyExercise],
  },
};
