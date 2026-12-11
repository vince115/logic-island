import type { CaseExercise, CaseScenario } from '@/lib/case/types';
import type { WebExample } from '@/lib/webcode/lesson';
import type { LessonContent } from '../schema';

/*
 * DSY06 元件 API 規格：屬性與組合 (DSY-2). The design-systems island's case-analysis-first lesson on a component's API:
 * its row in DSY_SHAPES is ['case-analysis', 'web-code'] with stages CA1, CA2 and W5, and no webCode.modes (fixed
 * example pages only, no panel, no page exercise; as IXD03). The running example is 潮汐 (Tide), the design system of
 * 島嶼生活集團, whose dialog is used by 島嶼書店 and 島嶼咖啡. Case part: the old dialog's seven boolean props sorted by this
 * lesson's four questions into a slot, an enum variant, a boolean kept, or removed (CA1 classify; the brand flag goes to
 * the theme, DSY04); the new dialog's six items as a spec matrix, item × (slot, enum, boolean, required, has a default)
 * (CA1 matrix: one type and one of required/default per row, the slots, the enums, the boolean, the title required, the
 * actions optional, at most two required; body required or not both pass, and the explanation says so); and defaults
 * from this lesson's decision table (CA2: a choice queried from a visible rule, closeOnBackdrop, where the most common
 * value is not the default, and a decision-table exercise that blanks R3 and R4). The spec is written as tables, not tied
 * to a language or framework; no quiz shows code. Pages (no click, no W1): the old boolean dialog, observed with a role,
 * its class (two exclusive flags on at once), the colour the style sheet's order picks, an empty name for the dialog and
 * for the cancel button whose text was never given (W5 role and name, the site's simplified rules); and the new dialog
 * built from slots in both products, where the title slot names the dialog through aria-labelledby, the coffee dialog
 * without an actions slot has no button row, and the close button is named by the component (W5 role and name, count).
 * The text says what the checks verify and never claims WCAG conformance. Counts, colours and copy are illustrative.
 */

// ---- web-code: two fixed pages (observe only, no panel) -------------------------------------------------------------
/**
 * A page of the system with its own styles only. 2026-12-11: no `<link href="style.css">`: these pages have no panel and
 * no style.css, and a link left in the frame made the browser fetch /curriculum/style.css, which the frame's policy
 * blocked (two console errors on every visit). A page links style.css only when it has one (as IXD10 and IXD11 do).
 */
const page = (title: string, style: string, body: string) => `<!DOCTYPE html>
<html lang="zh-Hant">
<head>
  <title>${title}｜潮汐設計系統</title>
  <style>
${style}
  </style>
</head>
<body>
${body}
</body>
</html>`;

/** The old dialog, as its seven booleans and text props render it: danger and warning both on, no cancelText. */
const OLD_STYLE = String.raw`    body { margin: 0; padding: 12px; font-family: sans-serif; color: #1d2b42; background-color: #eef1f4; }
    .props { margin: 0 0 8px; font-size: 14px; color: #4a5568; }
    .dialog { position: static; box-sizing: border-box; width: 100%; max-width: 360px; margin: 0; padding: 12px; border: 1px solid #9aa3ae; border-radius: 8px; background-color: #ffffff; color: #1d2b42; }
    .dialog-title { margin: 0 0 8px; font-size: 17px; font-weight: 700; }
    .dialog-icon { display: inline-block; width: 20px; margin-right: 6px; border-radius: 50%; text-align: center; font-size: 14px; color: #ffffff; background-color: #4a5568; }
    .dialog-text { margin: 0 0 12px; font-size: 15px; line-height: 1.5; }
    .dialog-footer { display: flex; flex-wrap: wrap; justify-content: flex-end; gap: 8px; }
    .dialog-footer button { min-width: 64px; min-height: 32px; padding: 6px 12px; border: 1px solid #1e5bb8; border-radius: 4px; background-color: #ffffff; color: #1e5bb8; font-size: 15px; }
    .is-wide { max-width: 520px; }
    .is-danger .dialog-title { color: #b3261e; }
    .is-danger .dialog-icon { background-color: #b3261e; }
    .is-danger .confirm { border-color: #b3261e; background-color: #b3261e; color: #ffffff; }
    .is-warning .dialog-title { color: #9a4a00; }
    .is-warning .dialog-icon { background-color: #9a4a00; }`;

const OLD_BODY = String.raw`  <p class="props">這次的設定：<code>hasIcon</code>、<code>isDanger</code>、<code>isWarning</code>、<code>hasFooter</code> 都是 true；<code>confirmText</code> 是「清空購物車」，沒有給 <code>cancelText</code>。</p>
  <dialog open class="dialog is-danger is-warning has-footer" id="old-dialog">
    <div class="dialog-title"><span class="dialog-icon">!</span>清空購物車？</div>
    <p class="dialog-text">購物車裡的 3 本書會全部移除，這個動作無法復原。</p>
    <div class="dialog-footer">
      <button class="cancel" type="button"></button>
      <button class="confirm" type="button">清空購物車</button>
    </div>
  </dialog>`;

const booleanPage: WebExample = {
  id: 'dsy06-boolean-dialog', title: '舊版：用布林拼出來的對話框',
  description: '舊版潮汐對話框產生的頁面。島嶼書店的「清空購物車」照著另一個對話框複製設定，結果 `isDanger` 與 `isWarning` 同時打開，`cancelText` 也忘了給。看看標題的顏色、確認鍵左邊的那個按鈕，以及檢查讀到的名稱。範例為了直接看到對話框，用 `open` 屬性把它顯示在頁面上。',
  files: { html: page('舊版的對話框', OLD_STYLE, OLD_BODY) },
  observe: [
    { check: 'role', selector: '#old-dialog', role: 'dialog', label: '它是一個對話框：role 是 dialog（本站簡化的規則，不是螢幕閱讀器的輸出）' },
    { check: 'attr', selector: '#old-dialog', name: 'class', value: 'is-danger is-warning', match: 'includes', label: '`isDanger` 與 `isWarning` 都是 true：對話框同時帶著兩個互斥的 class' },
    { check: 'style', selector: '#old-dialog .dialog-title', property: 'color', value: '#9a4a00', label: '兩個都打開時，標題是警示的橘色 #9a4a00：樣式表裡警示的規則寫在後面，所以它贏了，沒有人做過這個決定' },
    { check: 'name', selector: '#old-dialog', text: '', label: '對話框沒有名稱：舊版把標題文字放進一個普通的 `div`，元件沒有把它接到對話框上（同一套簡化規則）' },
    { check: 'name', selector: '#old-dialog .cancel', text: '', label: '`hasFooter` 打開了卻沒有給 `cancelText`：確認鍵左邊的按鈕是空的，也沒有名稱（同一套簡化規則）' },
  ],
};

/** The new dialog built from three slots, in both products; colours come from each product's brand theme. */
const SLOT_STYLE = String.raw`    body { margin: 0; padding: 12px; font-family: sans-serif; color: #1d2b42; background-color: #eef1f4; }
    .note { margin: 0 0 8px; font-size: 14px; color: #4a5568; }
    .products { display: flex; flex-wrap: wrap; gap: 16px; }
    .product { flex: 1 1 240px; }
    .product-name { margin: 0 0 6px; font-size: 14px; font-weight: 700; color: #4a5568; }
    [data-brand="bookstore"] { --tide-color-brand: #1e5bb8; }
    [data-brand="coffee"] { --tide-color-brand: #1e766f; }
    .tide-dialog { position: static; box-sizing: border-box; width: 100%; max-width: 320px; margin: 0; padding: 0; border: 1px solid #9aa3ae; border-radius: 8px; background-color: #ffffff; color: #1d2b42; }
    .tide-dialog__head { display: flex; align-items: flex-start; gap: 8px; padding: 12px 12px 0; }
    .tide-dialog__title { flex: 1 1 auto; margin: 0; font-size: 17px; }
    .tide-dialog__icon { display: inline-block; width: 20px; margin-right: 6px; border-radius: 50%; text-align: center; font-size: 14px; color: #ffffff; background-color: var(--tide-color-brand); }
    .tide-dialog__close { padding: 2px 8px; border: 0; background-color: transparent; color: #1d2b42; font-size: 16px; }
    .tide-dialog__body { padding: 8px 12px 12px; font-size: 15px; line-height: 1.5; }
    .tide-dialog__body p { margin: 0; }
    .tide-dialog__actions { display: flex; flex-wrap: wrap; justify-content: flex-end; gap: 8px; padding: 0 12px 12px; }
    .tide-button { min-height: 32px; padding: 6px 12px; border: 1px solid var(--tide-color-brand); border-radius: 4px; background-color: #ffffff; color: var(--tide-color-brand); font-size: 15px; }
    .tide-button--primary { background-color: var(--tide-color-brand); color: #ffffff; }
    [data-tone="danger"] .tide-dialog__title { color: #b3261e; }
    [data-tone="danger"] .tide-dialog__icon { background-color: #b3261e; }
    [data-tone="danger"] .tide-button--primary { border-color: #b3261e; background-color: #b3261e; }
    /* 規格標註：虛線框出三個插槽 */
    [data-slot] { outline: 1px dashed #7a8594; outline-offset: 2px; }`;

const SLOT_BODY = String.raw`  <p class="note">虛線框是插槽：標題、內文、動作。兩個產品用同一個潮汐對話框，只是插槽裡放的內容不同。</p>
  <div class="products">
    <section class="product" data-brand="bookstore">
      <p class="product-name">島嶼書店</p>
      <dialog open class="tide-dialog" id="book-dialog" data-tone="danger" aria-labelledby="book-dialog-title">
        <div class="tide-dialog__head">
          <h2 class="tide-dialog__title" id="book-dialog-title" data-slot="title"><span class="tide-dialog__icon" aria-hidden="true">!</span>清空購物車？</h2>
          <button class="tide-dialog__close" type="button" aria-label="關閉">✕</button>
        </div>
        <div class="tide-dialog__body" data-slot="body"><p>購物車裡的 3 本書會全部移除，這個動作無法復原。</p></div>
        <div class="tide-dialog__actions" data-slot="actions">
          <button class="tide-button" type="button">保留購物車</button>
          <button class="tide-button tide-button--primary" type="button">清空購物車</button>
        </div>
      </dialog>
    </section>
    <section class="product" data-brand="coffee">
      <p class="product-name">島嶼咖啡</p>
      <dialog open class="tide-dialog" id="coffee-dialog" data-tone="neutral" aria-labelledby="coffee-dialog-title">
        <div class="tide-dialog__head">
          <h2 class="tide-dialog__title" id="coffee-dialog-title" data-slot="title"><span class="tide-dialog__icon" aria-hidden="true">✓</span>你的拿鐵做好了</h2>
          <button class="tide-dialog__close" type="button" aria-label="關閉">✕</button>
        </div>
        <div class="tide-dialog__body" data-slot="body"><p>請到 2 號櫃台取餐，取餐號碼 A27。</p></div>
      </dialog>
    </section>
  </div>`;

const slotPage: WebExample = {
  id: 'dsy06-slot-dialog', title: '新版：以插槽組成的對話框',
  description: '新版的潮汐對話框由三個插槽組成：標題、內文、動作（虛線框）。島嶼書店與島嶼咖啡用同一個元件，插槽裡放自己的內容；按鈕與圖示的顏色來自各自的品牌主題，不是元件的屬性。範例為了同時看到兩個對話框，用 `open` 屬性直接把它們顯示在頁面上；實際的產品會用 `showModal()` 打開。',
  files: { html: page('以插槽組成的對話框', SLOT_STYLE, SLOT_BODY) },
  observe: [
    { check: 'role', selector: '#book-dialog', role: 'dialog', label: '書店的「清空購物車？」是一個對話框：role 是 dialog（本站簡化的規則，不是螢幕閱讀器的輸出）' },
    { check: 'name', selector: '#book-dialog', text: '清空購物車？', label: '它的名稱「清空購物車？」來自標題插槽：元件用 `aria-labelledby` 指向標題，標題裡標了 `aria-hidden` 的圖示不算進名稱（同一套簡化規則）' },
    { check: 'name', selector: '#coffee-dialog', text: '你的拿鐵做好了', label: '咖啡的對話框用同一個元件，名稱「你的拿鐵做好了」也來自它自己的標題插槽（同一套簡化規則）' },
    { check: 'count', selector: '#coffee-dialog [data-slot="actions"]', count: 0, label: '咖啡的對話框沒有放動作插槽，頁面上就沒有按鈕列：不需要 `hasFooter`' },
    { check: 'name', selector: '#coffee-dialog .tide-dialog__close', text: '關閉', label: '只有符號「✕」的關閉鍵由元件提供，名稱「關閉」來自 `aria-label`，每個產品都不必自己補（同一套簡化規則）' },
    { check: 'role', selector: '#book-dialog [data-slot="actions"] button', role: 'button', every: true, label: '書店對話框的動作插槽裡，每一個都是原生的按鈕（同一套簡化規則）' },
    { check: 'name', selector: '#book-dialog .tide-button--primary', text: '清空購物車', label: '主要按鈕的名稱是它看得到的字「清空購物車」（同一套簡化規則）' },
  ],
};

// ---- case-analysis: scenarios ---------------------------------------------------------------------------------------
/** CA1 classify: the old dialog's seven boolean props, each with what it does and why it was added. */
const booleans: CaseScenario = {
  id: 'dsy06-booleans', title: '舊版對話框的七個布林屬性',
  description: '潮汐的對話框一開始只有標題文字、內文和「確定」「取消」兩個按鈕。兩年來島嶼書店與島嶼咖啡每提一個需求，就多一個布林屬性，現在共有七個。每張卡片寫著屬性的名稱、它做什麼，以及當初為什麼加上它。',
  cards: [
    { id: 'b-icon', text: '`hasIcon`：標題前面加一個圖示。書店放書本、咖啡放杯子，是哪一個圖示要另外用 `iconName` 指定。' },
    { id: 'b-footer', text: '`hasFooter`：顯示底部的按鈕列。按鈕上的字要另外用 `confirmText`、`cancelText` 指定；有的對話框要一個按鈕，有的要三個。' },
    { id: 'b-danger', text: '`isDanger`：標題與確認鍵改成紅色，用在清空購物車這類無法復原的動作。' },
    { id: 'b-warning', text: '`isWarning`：標題改成橘色，用在「這個品項快賣完了」這類提醒。和 `isDanger` 同時打開時，顏色由樣式表的順序決定。' },
    { id: 'b-wide', text: '`isWide`：寬度從 480px 改成 640px，給訂單明細用。島嶼咖啡已經在問能不能再加一種手機全螢幕的寬度。' },
    { id: 'b-backdrop', text: '`closeOnBackdrop`：點對話框外面的背景就關閉。有的對話框要，有的（例如填到一半的表單）不要，和其他屬性無關。' },
    { id: 'b-brand', text: '`isCoffeeBrand`：改用島嶼咖啡的綠色。島嶼書店的頁面也設得了它，曾經有一個書店頁面誤設成 true。' },
  ],
};

/** CA1 matrix: the new dialog's six items, with what each is for and which old props it replaces. */
const spec: CaseScenario = {
  id: 'dsy06-spec', title: '新版對話框的六個項目',
  description: '依七個布林屬性的分類，潮汐小組用組合重寫對話框，留下六個項目。小組定了兩條原則。一、會變的內容（文字、圖示、按鈕）放進插槽；一組互斥的外觀選項合成一個列舉屬性；只有獨立的開關才用布林屬性。二、只有找不到任何值適合當預設的項目才設為必填，其他項目都要寫出預設值。下表是每個項目的用途，以及它取代了舊版的哪些屬性。',
  tables: [{
    id: 'items', title: '新版對話框的項目', head: ['項目', '用途', '取代舊版的'],
    rows: [
      ['`title`（標題）', '對話框的標題，前面可以放一個裝飾用的圖示。每個對話框的標題都不同，對話框的名稱也來自它', '標題文字、`hasIcon`、`iconName`'],
      ['`body`（內文）', '說明為什麼打斷使用者、接下來會發生什麼；可以放段落、清單或欄位', '內文文字'],
      ['`actions`（動作）', '底部的一到三個潮汐按鈕。只有說明、不需要選擇的對話框（例如「你的拿鐵做好了」）可以不放', '`hasFooter`、`confirmText`、`cancelText`'],
      ['`tone`（語氣）', '一般、警示或危險，決定標題、圖示與主要按鈕的顏色', '`isDanger`、`isWarning`'],
      ['`size`（尺寸）', '小、中、大三種寬度，和其他潮汐元件的尺寸用同一組名字', '`isWide`'],
      ['`closeOnBackdrop`（點背景關閉）', '點對話框外面的背景時要不要關閉；有的對話框要，有的不要', '`closeOnBackdrop`'],
    ],
  }],
};

/** CA2: this lesson's decision table for defaults (a teaching model); R3 and R4 are blanked by an exercise. */
const defaults: CaseScenario = {
  id: 'dsy06-defaults', title: '選預設值',
  description: '規格表裡每個不是必填的屬性都要寫出預設值。大多數使用元件的人不會去改預設值，所以預設值就是大多數對話框實際的樣子。潮汐小組依下面的決策表選預設值；這張表是本課整理的教學模型，不是業界規定。小組的原則是：每個對話框都要自己提供的內容（例如標題），找不到通用的值，設為必填。其他屬性先看預設值用錯的後果：會讓使用者損失資料或誤會情況的，預設最安全的值，不管多數怎麼設；用錯只是不太合適的，現有用法裡有一個值占多數就預設它，讓大多數人什麼都不用寫，沒有明顯多數時預設最中性、最不顯眼的值。表中的「？」要在練習中補完。',
  decisionTables: [{
    id: 'defaults', title: '選預設值（本課的決策表）',
    conditions: [
      { id: 'content', label: '每個對話框都要自己提供的內容嗎', values: ['是', '否'] },
      { id: 'risk', label: '預設值用錯時', values: ['只是不太合適', '會造成損失或誤會'] },
      { id: 'majority', label: '現有用法裡有一個值占多數嗎', values: ['有', '沒有'] },
    ],
    actions: [
      { id: 'required', label: '設為必填，不給預設值' },
      { id: 'common', label: '預設占多數的值' },
      { id: 'safe', label: '預設最安全、最中性的值' },
    ],
    rules: [
      { id: 'R1', when: { content: '是' }, then: ['required'] },
      { id: 'R2', when: { content: '否', risk: '會造成損失或誤會' }, then: ['safe'] },
      { id: 'R3', when: { content: '否', risk: '只是不太合適', majority: '有' }, then: ['common'] },
      { id: 'R4', when: { content: '否', risk: '只是不太合適', majority: '沒有' }, then: ['safe'] },
    ],
  }],
};

// ---- case-analysis: exercises ---------------------------------------------------------------------------------------
const BOOLEANS: Record<string, string> = {
  'b-icon': 'slot', 'b-footer': 'slot', 'b-danger': 'enum', 'b-warning': 'enum', 'b-wide': 'enum', 'b-backdrop': 'bool', 'b-brand': 'remove',
};
const booleansExercise: CaseExercise = {
  id: 'dsy06-x-booleans', kind: 'classify', scenario: 'dsy06-booleans', title: '七個布林屬性各自變成什麼',
  statement: '依本課的四個問題，把舊版對話框的七個布林屬性歸到「改成插槽」「併入列舉屬性」「移除」「維持布林」。依序問：它控制的是放什麼內容嗎？它和其他屬性互斥，或是一組選項裡選一個嗎？它讓個別頁面改掉系統統一決定的事嗎？三個都不是，才維持布林。',
  items: ['b-brand', 'b-footer', 'b-wide', 'b-backdrop', 'b-icon', 'b-warning', 'b-danger'],
  categories: [{ id: 'slot', label: '改成插槽' }, { id: 'enum', label: '併入列舉屬性' }, { id: 'remove', label: '移除' }, { id: 'bool', label: '維持布林' }],
  answer: BOOLEANS,
  hints: [
    '卡片裡說「要另外用某個屬性指定」的，通常是內容：圖示是哪一個、按鈕寫什麼字。放進插槽，就不需要一個開關再加幾個文字屬性。',
    '找出可以同時打開、卻不該同時打開的兩個屬性；再想想寬度如果有第三種，會不會又多一個布林。',
    '品牌的顏色是誰決定的？回想 DSY04 的主題。',
  ],
  explanation: '改成插槽的是 `hasIcon` 與 `hasFooter`：它們只說「要不要」，真正的內容還要另外的屬性（`iconName`、`confirmText`、`cancelText`）。改成插槽之後，圖示直接放進標題插槽，按鈕放進動作插槽，沒放就沒有，要幾個就放幾個。併入列舉的是 `isDanger`、`isWarning` 與 `isWide`：前兩個合成 `tone`（`neutral`、`warning`、`danger`），一次只會有一個值，不可能再同時打開；`isWide` 變成 `size`（`small`、`medium`、`large`），之後要加手機全螢幕，只是多一個值，而不是第八個布林。`isCoffeeBrand` 移除：品牌由主題決定，元件只用語意 token；留著它，書店的頁面就能把一個對話框變成咖啡的綠色。`closeOnBackdrop` 是獨立的行為，只有開與關、和其他屬性無關，維持布林。其他說得通的做法：有的系統讓 `tone` 自動決定標題的圖示，不開放自訂圖示，`hasIcon` 就是移除而不是插槽；這樣少了自由，換來更一致的畫面，選哪一種要看產品是否真的需要自訂圖示。',
  mistakes: [
    { answer: { ...BOOLEANS, 'b-footer': 'bool' }, rule: 'classify.category', why: '「顯示或不顯示」看起來像開關，但按鈕的字與數量都會變，`hasFooter` 還得搭配 `confirmText`、`cancelText`。改成動作插槽，沒放按鈕就沒有按鈕列，也不會出現忘了給文字的空按鈕。' },
    { answer: { ...BOOLEANS, 'b-warning': 'bool' }, rule: 'classify.category', why: '只看 `isWarning` 自己，它像一個獨立的開關；但它和 `isDanger` 互斥，兩個同時打開時沒有人知道該是什麼顏色。互斥的選項要合成一個列舉。' },
    { answer: { ...BOOLEANS, 'b-brand': 'enum' }, rule: 'classify.category', why: '把品牌改成列舉 `brand`（書店、咖啡），問題還在：每個頁面仍然能替一個對話框選品牌。品牌由主題決定（DSY04），元件只用語意 token，不需要這個屬性。' },
    { answer: { ...BOOLEANS, 'b-backdrop': 'remove' }, rule: 'classify.category', why: '以為布林一律要拿掉：組合優於設定不是禁止布林。`closeOnBackdrop` 只有開與關、和其他屬性無關，有的對話框要、有的不要，留下布林最清楚。' },
  ],
};

/** The new dialog's spec as a matrix: each item's one type, and required or has a default. */
const SPEC: Record<string, string> = {
  'title|slot': 'yes', 'title|required': 'yes', 'body|slot': 'yes', 'body|required': 'yes', 'actions|slot': 'yes', 'actions|default': 'yes',
  'tone|enum': 'yes', 'tone|default': 'yes', 'size|enum': 'yes', 'size|default': 'yes', 'backdrop|bool': 'yes', 'backdrop|default': 'yes',
};
const without = (m: Record<string, string>, key: string) => Object.fromEntries(Object.entries(m).filter(([k]) => k !== key));
const specExercise: CaseExercise = {
  id: 'dsy06-x-spec', kind: 'matrix', scenario: 'dsy06-spec', title: '填出新版對話框的規格表',
  statement: '依潮汐小組的兩條原則，為新版對話框的六個項目各填兩個「是」：一個在型別（插槽、列舉屬性或布林屬性），一個在「必填」或「有預設值」。檢查只看下面列出的規則，它們是本課訂的最低要求；預設值是哪一個值，由下一節的決策表決定。',
  rows: [
    { id: 'title', label: 'title（標題）' }, { id: 'body', label: 'body（內文）' }, { id: 'actions', label: 'actions（動作）' },
    { id: 'tone', label: 'tone（語氣）' }, { id: 'size', label: 'size（尺寸）' }, { id: 'backdrop', label: 'closeOnBackdrop（點背景關閉）' },
  ],
  columns: [
    { id: 'slot', label: '插槽' }, { id: 'enum', label: '列舉屬性' }, { id: 'bool', label: '布林屬性' },
    { id: 'required', label: '必填' }, { id: 'default', label: '有預設值' },
  ],
  values: [{ id: 'yes', label: '是' }],
  rules: [
    { rule: 'count', label: '每個項目恰好一種型別：插槽、列舉或布林', per: 'row', value: 'yes', min: 1, max: 1, of: ['slot', 'enum', 'bool'] },
    { rule: 'count', label: '每個項目不是必填，就是有預設值（恰好一個）', per: 'row', value: 'yes', min: 1, max: 1, of: ['required', 'default'] },
    { rule: 'count', label: '原則一：會變的內容（文字、圖示、按鈕）都用插槽', per: 'column', value: 'yes', min: 3, lines: ['slot'], of: ['title', 'body', 'actions'] },
    { rule: 'count', label: '原則一：一組互斥的外觀選項，都合成一個列舉屬性', per: 'column', value: 'yes', min: 2, lines: ['enum'], of: ['tone', 'size'] },
    { rule: 'count', label: '原則一：獨立的開關用布林屬性', per: 'column', value: 'yes', min: 1, lines: ['bool'], of: ['backdrop'] },
    { rule: 'count', label: '原則二：找不到任何值能當所有對話框的預設，就設為必填', per: 'column', value: 'yes', min: 1, lines: ['required'], of: ['title'] },
    { rule: 'cell', label: '原則二：有的對話框可以不放的項目，不設為必填', row: 'actions', column: 'required', value: 'yes', must: false },
    { rule: 'count', label: '原則二：必填只留給找不到預設值的項目，最多兩個', per: 'column', value: 'yes', max: 2, lines: ['required'] },
  ],
  reference: SPEC,
  hints: [
    '先看「用途」欄：會變的文字、圖示與按鈕是內容；一組裡選一個的是列舉；只有開與關的是布林。',
    '每個對話框的標題都不同，對話框的名稱也來自它：有哪一個標題能當所有對話框的預設嗎？',
    '「你的拿鐵做好了」這種只有說明的對話框不需要按鈕：動作插槽不放東西，就沒有按鈕列。',
  ],
  explanation: '參考答案：`title`、`body`、`actions` 是插槽，`tone`、`size` 是列舉屬性，`closeOnBackdrop` 是布林屬性；`title` 與 `body` 必填，`actions`、`tone`、`size`、`closeOnBackdrop` 都有預設值（`actions` 的預設是不放，也就沒有按鈕列）。`title` 必填，因為找不到能當所有對話框預設的標題：如果預設是「提示」，忘了寫標題的對話框名稱就是「提示」，有名稱卻什麼也沒說。`body` 必填是潮汐的決定：對話框會打斷使用者，每一個都要說明為什麼。把 `body` 設成有預設值（預設不放）也會通過檢查：只有標題與按鈕的確認對話框，有些系統也允許。兩種都說得通，重點是寫進規格，讓設計與工程做同一個決定。必填最多兩個不是隨意的上限：`tone`、`size`、`closeOnBackdrop` 都找得到合理的預設值，設成必填只會讓每個用到對話框的地方多寫三個設定，也更容易漏。',
  mistakes: [
    { answer: { ...without(SPEC, 'tone|enum'), 'tone|bool': 'yes' }, rule: 'matrix.count', why: '把語氣當成布林：一般、警示、危險是三個互斥的值，一個布林只裝得下兩個；回到舊版，就是兩個可能同時打開的布林。' },
    { answer: { ...without(SPEC, 'actions|default'), 'actions|required': 'yes' }, rule: 'matrix.cell', why: '以為每個對話框都要有按鈕：「你的拿鐵做好了」只需要說明與關閉鍵。動作必填，就會逼使用者放一個沒有意義的「確定」。' },
    { answer: { ...without(SPEC, 'title|required'), 'title|default': 'yes' }, rule: 'matrix.count', why: '給標題一個預設值：忘了寫標題的對話框都會叫同一個名字，例如「提示」，名稱存在卻什麼也沒說。標題找不到通用的值，要必填。' },
    { answer: { ...without(SPEC, 'backdrop|bool'), 'backdrop|enum': 'yes' }, rule: 'matrix.count', why: '把點背景關閉做成列舉：它只有開與關兩種，和其他項目無關，是布林最適合的情況；硬做成列舉，只是把 true 與 false 換了名字。' },
    { answer: { ...without(SPEC, 'tone|default'), 'tone|required': 'yes' }, rule: 'matrix.count', why: '把語氣設成必填：大多數對話框都是一般的語氣，必填會讓每個用到對話框的地方多寫一次「一般」。找得到合理預設值的，就不要必填。' },
  ],
};

const backdropExercise: CaseExercise = {
  id: 'dsy06-x-backdrop', kind: 'choice', scenario: 'dsy06-defaults', title: '點背景關閉的預設值',
  statement: '依本課的決策表選 `closeOnBackdrop` 的預設值。情況：書店與咖啡現有 40 個對話框，其中 28 個把它設成 true，多半是只有說明的對話框。但書店的「修改收件地址」對話框裡有表單：使用者填到一半，不小心點到對話框外面，對話框就關了，填的資料也不見了。先判斷這個屬性在決策表三個條件上的值，再查表。',
  query: { query: 'rule', table: 'defaults', when: { content: '否', risk: '會造成損失或誤會', majority: '有' } },
  options: [
    { value: 'required', label: '設為必填：每個對話框都自己決定' },
    { value: 'common', label: '預設 `true`：七成的對話框這樣設' },
    { value: 'safe', label: '預設 `false`：點背景不會關閉' },
  ],
  hints: [
    '它是每個對話框都要自己提供的內容，還是一個開或關的設定？',
    '如果預設是 true，有表單的對話框忘了改，使用者會失去什麼？這決定「預設值用錯時」的值。',
  ],
  explanation: '`closeOnBackdrop` 不是內容；預設值用錯會讓使用者失去填到一半的資料，落在 R2：預設最安全的值，也就是 `false`。七成的對話框設成 true 不改變答案：在這張表裡，先看用錯的後果，再看多數；那 28 個對話框照樣可以自己打開它，多寫一個設定的代價，比一個使用者填到一半的地址不見小得多。設為必填也能避免這個意外，但它把一個有安全答案的問題丟給每個使用者，40 個對話框都要多寫一次。其他合理的做法：有些系統讓對話框依內容自動決定（裡面有表單就不關），那是另一種 API，代價是行為比較難從規格表預測。',
  mistakes: [
    { answer: { choice: '1' }, rule: 'choice.wrong', why: '照多數選 true：只有用錯不會出事的時候，多數才是好的預設。這裡用錯，使用者會失去填到一半的資料。' },
    { answer: { choice: '0' }, rule: 'choice.wrong', why: '設為必填：這個屬性有一個安全的值，不必讓每個對話框都寫一次；必填留給像標題這樣，找不到通用值的內容。' },
  ],
};

const DEFAULT_ACTIONS = ['required', 'common', 'safe'];
/** One rule of the decision-table exercise as a learner fills it: its three conditions and the one action it takes. */
const fill = (rule: string, content: string, risk: string, majority: string, action: string): Record<string, string> => ({
  [`${rule}.content`]: content, [`${rule}.risk`]: risk, [`${rule}.majority`]: majority,
  ...Object.fromEntries(DEFAULT_ACTIONS.map(a => [`${rule}.${a}`, a === action ? 'yes' : 'no'])),
});
const R3_GOOD = fill('R3', '否', '只是不太合適', '有', 'common');
const R4_GOOD = fill('R4', '否', '只是不太合適', '沒有', 'safe');

const defaultsExercise: CaseExercise = {
  id: 'dsy06-x-defaults', kind: 'decision-table', scenario: 'dsy06-defaults', table: 'defaults', title: '補完選預設值的決策表',
  statement: '「選預設值」是本課的決策表，只寫好了 R1 與 R2。依情境說明裡潮汐小組的原則，補完 R3 與 R4 的條件與動作（條件選「－」表示不論這個條件是什麼），讓表涵蓋每一種條件組合、沒有矛盾，而且每種組合選出的動作都符合原則。',
  blanks: [{ rule: 'R3' }, { rule: 'R4' }],
  hints: [
    'R1 管每個對話框都要自己提供的內容，R2 管用錯會造成損失或誤會的屬性：還剩下哪些組合沒有規則？',
    '剩下的組合只差在「有沒有一個值占多數」：兩種情況各寫一條規則。',
    '沒有明顯多數時，原則說要預設哪一種值？',
  ],
  explanation: 'R3 是「不是內容、用錯只是不太合適、有一個值占多數」→ 預設占多數的值；R4 是「不是內容、用錯只是不太合適、沒有明顯多數」→ 預設最安全、最中性的值。展開之後，R1 涵蓋四種組合，R2 兩種，R3、R4 各一種，合起來剛好是全部八種，沒有重疊。例如 `size`：預設值用錯只是寬度不太合適，如果現有對話框大多用中等寬度，就落在 R3，預設 `medium`；如果三種寬度用得差不多，就落在 R4，選最中性的那一個。表背後的取捨：占多數的值讓大多數人什麼都不用寫；沒有多數時，中性的值就算不合適也不會太突兀。其他做法也說得通：有些團隊在沒有明顯多數時乾脆設為必填，讓每個使用者想一次，代價是每個用到元件的地方都多寫一個設定。',
  mistakes: [
    { answer: { ...fill('R3', '否', '只是不太合適', '-', 'common'), ...R4_GOOD }, rule: 'decision.contradiction', why: 'R3 不看有沒有多數：「不是內容、只是不太合適、沒有明顯多數」同時落在 R3（占多數的值）與 R4（最中性的值），同一種情況查到兩個答案；而且沒有多數時，根本沒有「占多數的值」可選。' },
    { answer: { ...R3_GOOD, ...fill('R4', '否', '只是不太合適', '沒有', 'common') }, rule: 'decision.differs', why: '沒有明顯多數時仍然預設「占多數的值」：沒有一個值占多數，這個動作就沒有答案；原則是預設最中性、最不顯眼的值。' },
    { answer: { ...fill('R3', '否', '只是不太合適', '有', 'safe'), ...R4_GOOD }, rule: 'decision.differs', why: '以為預設值一律選最安全的：用錯只是不太合適時，占多數的值讓大多數人不必寫任何設定；一律選最保守的值，多數對話框都得自己改。' },
    { answer: { ...R3_GOOD, ...fill('R4', '否', '會造成損失或誤會', '沒有', 'safe') }, rule: 'decision.incomplete', why: '把 R4 寫成會造成損失的情況：那是 R2 已經管的組合，「只是不太合適、沒有明顯多數」反而沒有任何規則，這種屬性查不到預設值。' },
  ],
};

export const DSY06: LessonContent = {
  lessonId: 'DSY06',
  motivation: '潮汐是島嶼生活集團的設計系統，島嶼書店與島嶼咖啡都用它的對話框。兩年來，每多一個需求就多一個布林屬性：`isDanger`、`isWarning`、`isWide`、`hasFooter`……現在設計師在設計工具裡要面對七個開關，工程師要記得哪些組合能用、哪些會出錯，書店的一個對話框甚至同時打開了「危險」與「警示」。這一課重新設計對話框的 API：為每個元件屬性寫清楚型別與預設值，依「組合優於設定」把一長串布林改成插槽與列舉，用決策表選預設值，最後寫成設計與工程共用的一份規格表。',
  sections: [
    {
      id: 'dsy06-api', title: '元件的 API：使用元件的人能設定什麼',
      blocks: [
        { type: 'p', text: '元件的 API（application programming interface）是使用元件的人能設定的一切。在設計系統裡，使用元件的人有兩種：在設計工具裡拉出元件、在屬性面板上改設定的設計師，以及在程式裡使用元件的工程師。兩邊看到的應該是同一組名字、同一組選項。DSY05 拆出了元件的組成部分、變體、尺寸與狀態；這一課把它們寫成別人能設定的介面。' },
        { type: 'p', text: '一個元件的 API 通常有三種東西：' },
        { type: 'list', items: [
          '元件屬性（property，程式裡常叫 prop）：一個有名字、有型別的設定，例如 `size` 是「小、中、大」其中一個（這種型別叫列舉，enum），`closeOnBackdrop` 是「是或否」（布林，boolean）。在設計工具裡，它是元件屬性面板上的一個選項。',
          '插槽（slot）：元件裡留給使用者放內容的位置，例如對話框的標題、內文與按鈕列。元件決定位置、間距與樣式，使用者決定裡面放什麼。',
          '事件（event）：元件告訴使用者發生了什麼，例如「對話框被關閉了，因為使用者按了關閉鍵」。',
        ] },
        { type: 'p', text: '這一課的規格只用表格描述，不綁定任何程式語言或框架：島嶼書店的網站與島嶼咖啡的點餐 App 用不同的技術，但都照同一份規格實作與使用。規格表的每一列是一個屬性、插槽或事件，欄位是名稱、種類、型別、預設值、是否必填與說明。' },
      ],
    },
    {
      id: 'dsy06-many-booleans', title: '一個需求一個布林：七個開關的對話框',
      blocks: [
        { type: 'p', text: '潮汐的對話框一開始很簡單：一段標題文字、一段內文、「確定」與「取消」兩個按鈕。之後每個需求都加了一個布林屬性：書店要清空購物車時用紅色，加了 `isDanger`；咖啡要提醒品項快賣完，加了 `isWarning`；訂單明細太擠，加了 `isWide`……兩年後，它有七個布林屬性：' },
        { type: 'example', id: 'dsy06-booleans' },
        { type: 'p', text: '一長串布林看起來很有彈性，問題卻一個接一個出現：' },
        { type: 'list', items: [
          '組合爆炸：七個布林有 2⁷ = 128 種組合，大部分沒有人設計過，也沒有人測試過。設計工具裡的元件同樣有七個開關，設計師也不知道哪些組合能用。',
          '不可能的狀態：`isDanger` 與 `isWarning` 可以同時是 true。這時標題是紅色還是橘色，取決於樣式表裡誰寫在後面，不是任何人的決定。',
          '互相依賴的屬性：`hasIcon` 打開了還要 `iconName`，`hasFooter` 打開了還要 `confirmText`、`cancelText`。忘了給，畫面就出現空的按鈕。',
          '不一致的名字：同一件事，對話框叫 `isWide`，按鈕叫 `size`，卡片叫 `large`，使用者得記住每個元件各自的說法。',
        ] },
        { type: 'p', text: '下面是舊版元件產生的對話框：書店的「清空購物車」照著另一個對話框複製設定，結果 `isDanger` 與 `isWarning` 同時打開，`cancelText` 也忘了給。' },
        { type: 'example', id: 'dsy06-boolean-dialog' },
        { type: 'p', text: '檢查還找到一個畫面上看不見的問題：對話框沒有名稱。舊版的標題只是傳進去的一段文字，元件把它放在一個普通的 `div`，沒有接到對話框上。這不是哪一個產品的錯，而是元件的 API 沒有讓「對話框的標題」成為一個有意義的部分，每個產品都得自己想到、自己補。' },
      ],
    },
    {
      id: 'dsy06-composition', title: '組合優於設定：插槽、列舉與剩下的布林',
      blocks: [
        { type: 'p', text: '設定（configuration）的做法，是讓元件知道每一種可能：要不要圖示、哪一個圖示、要不要按鈕列、按鈕寫什麼字，全部用屬性告訴它。組合（composition）的做法，是元件只提供位置，使用者把其他元件放進去：標題插槽裡放文字和一個圖示，動作插槽裡放一到三個潮汐的按鈕。「組合優於設定」（composition over configuration）指的是：能用組合解決的，就不要再加一個設定。' },
        { type: 'p', text: '一個布林屬性要變成什麼，本課整理了四個問題（教學模型），依序問，第一個答「是」的就是結果：' },
        { type: 'table', head: ['依序問', '是的話', '其他元件的例子'], rows: [
          ['它控制的是「放什麼內容」嗎（文字、圖示、按鈕）？', '改成插槽：內容直接放進去，不需要一個開關再加文字屬性', '卡片的 `hasCover` 加上 `coverUrl`，改成封面插槽'],
          ['它和其他屬性互斥，或是一組選項裡選一個嗎？', '併入列舉屬性：一個屬性、幾個有名字的值，一次只有一個', '按鈕的 `isPrimary` 與 `isDanger`，合成 `variant`'],
          ['它讓個別頁面改掉系統統一決定的事嗎（品牌色、圓角、陰影）？', '移除：交給主題與 token', '卡片的 `isRounded`，圓角由 token 決定'],
          ['以上都不是：只有開與關、和其他屬性無關的獨立開關', '維持布林，名字用正面的說法，寫清楚預設值', '輸入框的 `showCounter`（顯示字數）'],
        ] },
        { type: 'p', text: '第三個問題常被忽略。品牌不是元件的屬性：島嶼咖啡的頁面在 DSY04 的主題裡切換品牌，元件只用語意 token，自然跟著換顏色；給元件一個品牌開關，等於讓每個頁面都能打破主題。第四個問題則提醒：組合優於設定不是禁止布林，真正獨立的開關留下布林反而最清楚。布林的名字描述「打開時」的狀態，用 `closeOnBackdrop`，不用 `noBackdropClose` 這類要讀兩次的否定。下面是依這四個問題重寫的新版對話框：' },
        { type: 'example', id: 'dsy06-slot-dialog' },
        { type: 'p', text: '新版的對話框只有三個插槽：標題、內文、動作。咖啡的對話框沒有放動作插槽，就沒有按鈕列，`hasFooter` 自然消失；標題插槽裡的文字由元件用 `aria-labelledby` 接到對話框上，所以每個用到它的產品，都自動得到一個有名稱的對話框，只有符號的關閉鍵也由元件提供名稱。範例的檢查用的是本站簡化的名稱與角色規則，只說明這幾項成立，不代表整個對話框符合 WCAG：打開時焦點移到哪裡、按 Esc 能不能關，都要另外寫進規格並檢查（DSY07）。' },
        { type: 'callout', tone: 'warning', title: '組合也要有邊界', text: '插槽太自由，一致性就不見了：如果動作插槽什麼都能放，就會有人放進一張圖片或自己畫的按鈕。規格要寫出每個插槽可以放什麼，例如「一到三個潮汐按鈕，主要動作放最後」；也不要為了彈性把每一塊都變成插槽：間距、圓角與關閉鍵的位置是系統的決定，不開放。按鈕上的字怎麼寫，是 IXD13 的主題。' },
      ],
    },
    {
      id: 'dsy06-spec-table', title: '規格表：名稱、型別、預設值與必填',
      blocks: [
        { type: 'p', text: '規格表是設計與工程共用的那一份文件。以潮汐的按鈕為例（DSY05 定過它的變體與尺寸），它的規格表長這樣：' },
        { type: 'table', head: ['名稱', '種類', '型別', '預設值', '必填', '說明'], rows: [
          ['`label`', '插槽', '文字，前面可以放一個圖示', '－', '是', '按鈕上的字，說出按下去的結果'],
          ['`variant`', '屬性', '列舉：`primary`｜`quiet`｜`danger`', '`quiet`', '否', '一個畫面最多一個 `primary`'],
          ['`size`', '屬性', '列舉：`small`｜`medium`｜`large`', '`medium`', '否', '和其他潮汐元件的 `size` 用同一組值'],
          ['`disabled`', '屬性', '布林', '`false`', '否', '暫時不能按；要說明原因時，在旁邊加說明文字'],
          ['`press`', '事件', '－', '－', '－', '按下時通知，不論用滑鼠、鍵盤或觸控'],
        ] },
        { type: 'p', text: '每一欄都有它的規則：' },
        { type: 'list', items: [
          '名稱：同一件事在每個元件都用同一個名字與同一組值（按鈕、對話框、卡片都叫 `size`，都是 `small`、`medium`、`large`）。布林描述打開時的狀態，避免 `hideX`、`noX` 這類否定。',
          '型別：列舉要列出每一個值；插槽要寫可以放什麼。',
          '預設值：每個不是必填的屬性都寫出預設值，布林也要寫（`false` 也是一個決定）。規格沒寫的預設值，設計工具與程式常會各自猜一個。',
          '必填：只有找不到任何值適合當預設時才必填。必填越多，每個用到元件的地方要寫的就越多，也越容易漏。',
          '說明：寫使用時機與限制，設計師與工程師讀到同一句話。',
        ] },
        { type: 'p', text: '下面是新版對話框要留下的六個項目。依潮汐小組的兩條原則，判斷每一項是插槽、列舉還是布林，以及它必填還是有預設值：' },
        { type: 'example', id: 'dsy06-spec' },
      ],
    },
    {
      id: 'dsy06-choosing-defaults', title: '預設值：大多數人實際得到的樣子',
      blocks: [
        { type: 'p', text: '大多數使用元件的人不會去改預設值，所以預設值就是大多數對話框實際的樣子。選預設值時常見的直覺是「大家最常設什麼，就預設什麼」，但這只在用錯也不會出事的時候成立。用錯會讓人損失資料或誤會情況的屬性，要預設最安全的值，讓需要的人自己打開。潮汐小組把這些考量寫成一張決策表：' },
        { type: 'example', id: 'dsy06-defaults' },
        { type: 'p', text: '用 `tone`（語氣）走一次：它不是每個對話框都要自己提供的內容；如果預設是 `danger`，忘了設定的對話框都會變成紅色的警告，使用者會誤以為情況很嚴重，所以落在「會造成損失或誤會」，預設最安全、最中性的 `neutral`。在這個例子裡，最常見的值剛好也是 `neutral`；下面練習裡的 `closeOnBackdrop` 就不是這樣。' },
        { type: 'callout', tone: 'note', title: '這張決策表是教學模型', text: '它把常見的經驗法則整理成本課的模型，不是規定。實務上還有其他考量：既有產品已經依賴某個預設值時，改預設值會讓沒寫設定的地方一起改變，是破壞性的變更（DSY09 談版本）；也有團隊把有風險的屬性改成必填，讓每個使用者想一次。練習的答案以這張表為準，解說會列出其他說得通的做法。' },
      ],
    },
    {
      id: 'dsy06-shared', title: '一份規格，設計與工程一起用',
      blocks: [
        { type: 'p', text: '規格表寫好之後，它就是設計與工程的約定。設計工具裡的元件屬性用同樣的名字與選項：`tone` 是一個有三個值的選項，不是兩個開關；插槽是可以替換內容的區塊。程式的元件也照這份表實作。兩邊名字一致，設計稿交給工程時就不需要翻譯：「這個對話框的 `tone` 是 `danger`」，雙方指的是同一件事。' },
        { type: 'p', text: '一份可以拿去實作的元件規格，至少包含：' },
        { type: 'list', items: [
          '屬性表：每個屬性、插槽與事件的名稱、種類、型別、預設值、是否必填與說明。',
          '插槽的內容約定：每個插槽可以放什麼、最多幾個、什麼順序。',
          '元件負責的無障礙行為：例如對話框的名稱來自標題插槽、關閉鍵的名稱是「關閉」。範例頁用本站簡化的規則檢查了角色與名稱；焦點的移動與鍵盤操作要另外寫進規格並檢查。',
          '不開放的部分：間距、圓角、品牌色由 token 與主題決定，不是屬性。',
        ] },
        { type: 'p', text: '規格改了也要管理：拿掉 `isCoffeeBrand`、把 `isDanger` 換成 `tone`，都會讓舊的用法失效，這是破壞性的變更，要標示版本、提供遷移的方式（DSY09）；規格怎麼寫成好找、好複製的文件，是 DSY08 的主題。' },
      ],
    },
  ],
  examples: [],
  exercises: [],
  quiz: [
    {
      id: 'dsy06-q1', prompt: '潮汐小組把 `isDanger` 與 `isWarning` 合成一個列舉屬性 `tone`。下面哪一個是最主要的理由？',
      options: [
        '設計工具只支援列舉、不支援布林屬性，合成之後兩邊才能用同一個名字',
        '布林屬性沒辦法寫預設值，規格表的預設值欄會空著',
        '兩個布林可以同時是 true；列舉一次只有一個值',
        '列舉的名字比較短，工程師打字比較快',
      ],
      answer: 2,
      explanation: '`isDanger` 與 `isWarning` 互斥，兩個布林卻可以同時打開，這時顏色取決於樣式表的順序（舊版範例的標題變成了橘色）。合成 `tone` 之後，一次只有 `neutral`、`warning`、`danger` 其中一個，不可能的狀態從 API 上就不存在。布林可以寫預設值（`false` 也是一個決定）；設計工具多半也有布林屬性；名字長短不是理由。',
    },
    {
      id: 'dsy06-q2', prompt: '舊版對話框用 `hasFooter`、`confirmText`、`cancelText` 三個屬性做按鈕列。依「組合優於設定」，新版應該怎麼做？',
      options: [
        '提供動作插槽，放進一到三個潮汐按鈕；沒放就沒有按鈕列',
        '保留 `hasFooter`，再加一個 `thirdText`，讓按鈕列支援第三個按鈕',
        '把 `hasFooter` 改名為 `showFooter`，其他不變，因為 show 比 has 更容易懂',
        '移除按鈕列，所有對話框都只用右上角的關閉鍵',
      ],
      answer: 0,
      explanation: '動作插槽把「要不要」與「放什麼」合成一件事：放了按鈕就有按鈕列，沒放就沒有，要幾個放幾個，也不會出現忘了給文字的空按鈕（舊版範例的取消鍵就因此沒有名稱）。加 `thirdText` 是繼續設定，屬性只會越來越多；改名不解決屬性互相依賴的問題；移除按鈕列，需要使用者確認的對話框就無法使用。',
    },
    {
      id: 'dsy06-q3', prompt: '新版對話框的項目裡，哪一個最應該設為必填？',
      options: [
        '`tone`：語氣很重要，每個用到對話框的頁面都應該自己想一次',
        '`size`：寬度會影響整個畫面的版面',
        '`closeOnBackdrop`：預設值用錯會讓使用者損失填到一半的資料',
        '`title`：沒有能套用到每個對話框的預設標題',
      ],
      answer: 3,
      explanation: '必填只留給找不到任何值適合當預設的項目。每個對話框的標題都不同，對話框的名稱也來自標題插槽；給一個「提示」這樣的預設標題，忘了寫的對話框名稱就是「提示」，什麼也沒說。`tone` 預設 `neutral`、`size` 有合理的預設寬度；`closeOnBackdrop` 用錯有風險，所以預設最安全的 `false`，而不是逼每個對話框都寫一次。',
    },
    {
      id: 'dsy06-q4', prompt: '`size` 有 `small`、`medium`、`large` 三個值。現有對話框八成用 `medium`，預設值用錯時只是寬度不太合適。依本課的決策表，`size` 的預設值應該是？',
      options: [
        '不給預設值，設為必填',
        '`medium`',
        '`small`：最小的最不佔空間，也最保守',
        '`large`：放得下最多內容，比較不會出問題',
      ],
      answer: 1,
      explanation: '`size` 不是每個對話框都要自己提供的內容，用錯只是不太合適，而且有一個值占多數，落在 R3：預設占多數的值 `medium`。八成的對話框因此不用寫任何設定。`small` 與 `large` 各有理由，但都讓多數對話框得自己改；寬度用錯不會造成損失，不需要選最保守的值，也不需要必填。',
    },
    {
      id: 'dsy06-q5', prompt: '為什麼 `isCoffeeBrand` 應該移除，而不是改成列舉屬性 `brand`？',
      options: [
        '島嶼咖啡的對話框比島嶼書店少，為少數情況保留一個屬性不划算',
        '列舉屬性最多只能有兩個值，之後再加品牌就放不下了',
        '品牌由主題決定，元件只用語意 token',
        '布林改成列舉會讓舊的用法失效，所以只能移除',
      ],
      answer: 2,
      explanation: '品牌是整個頁面的主題（DSY04）：切換主題時，語意 token 換成另一個品牌的值，元件自然跟著變。把品牌做成元件的屬性，不管是布林還是列舉，都讓一個書店頁面能把某個對話框變成咖啡的綠色，破壞一致性。列舉可以有很多值；移除和改成列舉一樣會讓舊用法失效，兩者都要走版本與遷移（DSY09）。',
    },
    {
      id: 'dsy06-q6', prompt: '在「以插槽組成的對話框」範例裡，書店對話框的名稱「清空購物車？」是從哪裡來的？',
      options: [
        '標題插槽：元件以 `aria-labelledby` 指向它',
        '`<dialog>` 元素會自動把裡面所有看得到的文字串起來當名稱',
        '主要按鈕「清空購物車」，因為它是對話框裡最重要的按鈕',
        '內文的第一句話，因為它說明了為什麼打斷使用者',
      ],
      answer: 0,
      explanation: '對話框不會從裡面的文字取得名稱：舊版範例的標題只是一個 `div`，對話框就沒有名稱。新版元件替標題插槽的標題設上 `id`，再讓對話框的 `aria-labelledby` 指向它，所以每個產品放進標題插槽的文字，自動成為對話框的名稱；標題裡標了 `aria-hidden` 的圖示不算進去。這是本站簡化規則的檢查結果，不是螢幕閱讀器的輸出。',
    },
    {
      id: 'dsy06-q7', prompt: '範例頁的檢查確認了新版對話框的角色是 dialog、名稱來自標題插槽。下面哪一個說法最恰當？',
      options: [
        '對話框已經符合 WCAG 的所有要求，之後改版也不必再檢查',
        '檢查通過，就代表每一種螢幕閱讀器都會唸出一樣的名稱',
        '只要角色正確，名稱與鍵盤操作也一定正確',
        '這幾項在本站簡化的規則下成立，其他行為要另外檢查',
      ],
      answer: 3,
      explanation: '自動檢查只回答它問的那幾件事，用的也是本站簡化的名稱與角色規則，不是螢幕閱讀器的輸出。通過檢查不等於符合 WCAG：打開時焦點移到哪裡、按 Esc 能不能關、關閉後焦點回到哪裡，都要寫進元件規格並另外檢查（DSY07 談把無障礙內建到元件）。角色正確也不保證名稱正確：舊版範例的角色是 dialog，名稱卻是空的。',
    },
    {
      id: 'dsy06-q8', prompt: '潮汐的按鈕用 `size`，值是 `small`、`medium`、`large`。新版對話框的寬度屬性該怎麼命名？',
      options: [
        '`isWide`：沿用舊版的名字，大家已經習慣了',
        '`size`，值同樣是 `small`、`medium`、`large`',
        '`width`，值是 `narrow`、`normal`、`wide`，因為對話框比較的是寬度',
        '`dialogSize`，值是 `s`、`m`、`l`，名字裡帶著元件名比較清楚',
      ],
      answer: 1,
      explanation: '同一件事在每個元件用同一個名字與同一組值，設計師與工程師學一次就能用在每個元件上，設計工具的屬性面板也一致。`width` 與 `dialogSize` 單看都合理，但和按鈕的 `size` 不同，使用者得記住每個元件各自的說法；`isWide` 只能表示兩種寬度，正是要改掉的布林。',
    },
  ],
  webCode: {
    examples: [booleanPage, slotPage],
    exercises: [],
  },
  cases: {
    scenarios: [booleans, spec, defaults],
    exercises: [booleansExercise, specExercise, backdropExercise, defaultsExercise],
  },
};
