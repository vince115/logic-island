import type { CaseExercise, CaseScenario } from '@/lib/case/types';
import { designExercise } from '@/lib/webcode/controls';
import type { WebExample, WebExercise } from '@/lib/webcode/lesson';
import type { LessonContent } from '../schema';

/*
 * IXD05 表單設計 (IXD-1b, after the owner's decision D1). The form's structure as interaction: the path a reader's eyes
 * and the Tab key take (one column, labels above their fields), visible labels instead of placeholders, required and
 * optional marked by more than colour, which fields to keep, when to validate and where the message goes. What a message
 * says and error prevention are IXD04's (one sentence); the form's visual grouping is UI03's (one sentence).
 * Running example: 島嶼書店's 夏日讀書會 sign-up form. Pages: a plain example where one field has a <label for> (clicking
 * the label focuses the field, W1 click then W5 focus) and one only a placeholder that disappears on input (W5 label, a
 * count of :placeholder-shown); a plain example that validates at submit first and re-checks while the reader corrects
 * (W1 input and click, attr, W9 box from the field). Exercises: beginner panel (tokens for the wide layout's columns and
 * the label's position): one column by rank on top at 1280 (B), labels above and aligned at 360 by align (B), each field
 * at least 280px wide at 360 (box, this lesson's rule), then a click on a label (W5 focus), with W7 resize steps and preview
 * widths; intermediate panel: after a click on submit (the page's script sets aria-invalid), the message within 48px of its
 * field's top (box from, this lesson's rule), required not by colour alone (distinct nonColor, A, WCAG 1.4.1; the
 * properties name the label's look and its ::after mark, never its words, which differ anyway), the placeholder at AA
 * (contrast on ::placeholder, A, 1.4.3); advanced W18c on the markup (<label for>, type="email" and autocomplete,
 * <fieldset> with <legend>, 「選填」 in the label's text; W5 label, name and role carry no category and say they are this
 * site's simplified rules), after typing and Enter (the fixed script validates by the field's type). Case analysis: CA1
 * classify the draft's eleven fields into 必要／選填／可以拿掉 (two items accept a second category), and CA2 this lesson's
 * decision table for the first check's timing by the field's rule × the cost of finding out late, queried by a choice.
 * Whether a redesign really cuts the time and errors (the blueprint's outcome) needs testing; the text says so.
 */

/** A bookshop page: its own styles first, then style.css (the panel's CSS applies last), then its own script. */
const page = (title: string, style: string, body: string, script: string) => `<!DOCTYPE html>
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
  <script>
${script}
  </script>
</body>
</html>`;

// ---- example: a label and a placeholder (a plain page) ---------------------------------------------------------------
const NOTIFY_HTML = String.raw`<h1>新書到貨通知</h1>
<form id="notify" novalidate>
  <label for="name">姓名</label>
  <input id="name" name="name" autocomplete="name">
  <input id="email" name="email" type="email" placeholder="電子郵件">
  <input id="phone" name="phone" type="tel" placeholder="手機（選填）">
  <button type="submit">通知我</button>
</form>
<p class="status" role="status"></p>`;
const NOTIFY_CSS = String.raw`body { margin: 0; padding: 16px; font-family: sans-serif; color: #1d2b42; background-color: #ffffff; }
h1 { margin: 0 0 12px; font-size: 20px; }
form { display: grid; gap: 8px; max-width: 320px; }
input { box-sizing: border-box; height: 40px; padding: 0 8px; border: 1px solid #6b7280; border-radius: 6px; background-color: #ffffff; color: #1d2b42; font: inherit; }
input::placeholder { color: #a0a8b4; }
button { justify-self: start; padding: 8px 16px; border: 0; border-radius: 6px; background-color: #1e5bb8; color: #ffffff; font: inherit; cursor: pointer; }
.status { margin: 12px 0 0; font-size: 14px; color: #4a5568; }`;
const NOTIFY_JS = String.raw`// 示意：送出時不真的寄出，只在下方說明
document.querySelector('#notify').addEventListener('submit', function (event) {
  event.preventDefault();
  document.querySelector('.status').textContent = '（示意）新書到貨時會通知你。';
});`;

const placeholder: WebExample = {
  id: 'ixd05-placeholder', title: '標籤與提示文字：打字之後還看得到什麼',
  description: '島嶼書店的「新書到貨通知」。「姓名」有看得見的標籤；「電子郵件」與「手機」的名稱只寫在欄位裡淡色的提示文字中。在預覽裡按一下「姓名」這兩個字，再在電子郵件欄位打幾個字，比較兩種欄位：打字之後，畫面上還看得出這一格問的是什麼嗎？',
  files: { html: NOTIFY_HTML, css: NOTIFY_CSS, js: NOTIFY_JS },
  observe: [
    { check: 'label', selector: '#name', text: '姓名', label: '「姓名」欄位有 `<label for="name">` 連到它的標籤（本站簡化的規則，不是螢幕閱讀器的輸出）' },
    { do: 'click', selector: 'label[for="name"]' },
    { check: 'focus', selector: '#name', label: '按標籤「姓名」，焦點移到姓名欄位：標籤也是可以點的範圍' },
    { check: 'label', selector: '#email', text: '', label: '電子郵件欄位沒有標籤，名稱只在提示文字裡（本站簡化的規則：只讀 `<label>`、`aria-label` 與 `aria-labelledby`）' },
    { check: 'count', selector: '#email:placeholder-shown', count: 1, label: '欄位還是空的，提示文字「電子郵件」顯示著' },
    { do: 'input', selector: '#email', value: 'reader@exa' },
    { check: 'count', selector: '#email:placeholder-shown', count: 0, label: '打了幾個字之後，提示文字消失了：這一格問的是什麼，畫面上已經看不到' },
  ],
};

// ---- example: check at submit first, then again while correcting (a plain page) -------------------------------------
const TRIAL_HTML = String.raw`<h1>索取試讀本</h1>
<form id="trial" novalidate>
  <label for="email">電子郵件</label>
  <input id="email" name="email" type="email" autocomplete="email" aria-describedby="email-msg">
  <p class="msg" id="email-msg" hidden>請填寫完整的電子郵件，例如 reader@example.com。</p>
  <button class="submit" type="submit">寄給我試讀本</button>
</form>
<p class="status" role="status"></p>`;
const TRIAL_CSS = String.raw`body { margin: 0; padding: 16px; font-family: sans-serif; color: #1d2b42; background-color: #ffffff; }
h1 { margin: 0 0 12px; font-size: 20px; }
form { max-width: 320px; }
label { display: block; margin: 0 0 4px; }
input { display: block; box-sizing: border-box; width: 100%; height: 40px; padding: 0 8px; border: 1px solid #6b7280; border-radius: 6px; background-color: #ffffff; color: #1d2b42; font: inherit; }
input[aria-invalid="true"] { border: 2px solid #b3261e; }
.msg { margin: 4px 0 0; color: #b3261e; font-size: 14px; line-height: 20px; }
.submit { margin: 16px 0 0; padding: 8px 16px; border: 0; border-radius: 6px; background-color: #1e5bb8; color: #ffffff; font: inherit; cursor: pointer; }
.status { margin: 12px 0 0; font-size: 14px; color: #4a5568; }`;
const TRIAL_JS = String.raw`// 第一次在送出時檢查；欄位顯示過錯誤之後，讀者修改時邊打邊重新檢查
const email = document.querySelector('#email');
const msg = document.querySelector('#email-msg');
const status = document.querySelector('.status');
function check() {
  const bad = email.value.trim() === '' || email.validity.typeMismatch;
  email.setAttribute('aria-invalid', String(bad));
  msg.hidden = !bad;
  return !bad;
}
email.addEventListener('input', function () {
  if (email.hasAttribute('aria-invalid')) check();
});
document.querySelector('#trial').addEventListener('submit', function (event) {
  event.preventDefault();
  status.textContent = check() ? '（示意）試讀本會寄到 ' + email.value + '。' : '';
});`;

const validate: WebExample = {
  id: 'ixd05-validate', title: '送出時第一次檢查，修改時邊打邊重新檢查',
  description: '「索取試讀本」只有一個電子郵件欄位。在預覽裡先打「island@」，還沒送出時頁面不說什麼；按下「寄給我試讀本」，欄位變成紅框，訊息出現在欄位正下方；接著把地址補完整，不必再送出一次，訊息就消失了。',
  files: { html: TRIAL_HTML, css: TRIAL_CSS, js: TRIAL_JS },
  observe: [
    { do: 'input', selector: '#email', value: 'island@' },
    { check: 'attr', selector: '#email', name: 'aria-invalid', match: 'absent', label: '打到一半的「island@」還沒被標成錯誤：第一次檢查等到送出時' },
    { do: 'click', selector: '.submit' },
    { check: 'attr', selector: '#email', name: 'aria-invalid', value: 'true', label: '按下送出，頁面才檢查：欄位標成 `aria-invalid="true"`，訊息出現' },
    { check: 'box', selector: '#email-msg', measure: 'top', from: '#email', value: 48, op: 'max', label: '錯誤訊息的上緣離欄位的上緣不超過 48px：緊貼在欄位下方（本課的規則）' },
    { do: 'input', selector: '#email', value: 'island@example.com' },
    { check: 'attr', selector: '#email', name: 'aria-invalid', value: 'false', label: '補成完整的地址，不必再送出一次，錯誤就消失了（`aria-invalid="false"`）' },
  ],
};

// ---- exercise 1 (beginner panel): one column, labels above -----------------------------------------------------------
const LAYOUT = page('夏日讀書會報名', `    body { margin: 0; padding: 16px; font-family: sans-serif; color: #1d2b42; background-color: #ffffff; }
    h1 { margin: 0 0 16px; font-size: 20px; }
    .form { display: grid; grid-template-columns: repeat(var(--cols), minmax(0, 1fr)); gap: 16px 24px; max-width: 720px; }
    .field { display: flex; flex-direction: var(--label-dir); gap: 4px 12px; }
    .field label { flex: none; }
    .field input, .field select { flex: 1 1 auto; min-width: 0; box-sizing: border-box; height: 40px; padding: 0 8px; border: 1px solid #6b7280; border-radius: 6px; background-color: #ffffff; color: #1d2b42; font: inherit; }
    .submit { grid-column: 1 / -1; justify-self: start; padding: 8px 16px; border: 0; border-radius: 6px; background-color: #1e5bb8; color: #ffffff; font: inherit; cursor: pointer; }
    .status { margin: 12px 0 0; font-size: 14px; color: #4a5568; }
    @media (max-width: 600px) { .form { grid-template-columns: minmax(0, 1fr); } }`, `  <h1>夏日讀書會報名</h1>
  <form class="form" id="club" novalidate>
    <div class="field">
      <label for="name">姓名</label>
      <input id="name" name="name" autocomplete="name">
    </div>
    <div class="field">
      <label for="email">電子郵件</label>
      <input id="email" name="email" type="email" autocomplete="email">
    </div>
    <div class="field">
      <label for="phone">手機（選填）</label>
      <input id="phone" name="phone" type="tel" autocomplete="tel">
    </div>
    <div class="field">
      <label for="session">想參加的場次</label>
      <select id="session" name="session">
        <option>週六上午 10:00</option>
        <option>週六下午 2:00</option>
      </select>
    </div>
    <button class="submit" type="submit">送出報名</button>
  </form>
  <p class="status" role="status"></p>`, `    // 示意：送出時不真的寄出，只在下方說明
    document.querySelector('#club').addEventListener('submit', function (event) {
      event.preventDefault();
      document.querySelector('.status').textContent = '（示意）已收到報名。';
    });`);

const ONE_COLUMN = '寬畫面上，四個欄位由上而下排成一欄：每一列只有一個欄位（本課規範）';
const LABELS_ABOVE = '窄畫面上，每個標籤和欄位共用同一條左緣：標籤在欄位上方（本課規範）';
const FIELD_WIDTH = '360px 寬時，每個欄位至少 280px 寬（本課的規則）';

const layout = designExercise({
  id: 'ixd05-x-layout', title: '報名表的路：一欄，標籤在上方',
  statement: '島嶼書店夏日讀書會的報名表，在寬畫面上排成兩欄，標籤放在欄位左邊。讀完「姓名」之後，下一格是右邊的「電子郵件」，還是下面的「手機」？用兩個控制項把它改成一條由上而下的路：寬畫面的欄數（`--cols`）與標籤的位置（`--label-dir`）。預覽上方可以切換 1280px 與 360px 兩種寬度，檢查也會在這兩種寬度下看同一個答案。只要操作控制項，不需要寫 CSS。',
  hints: [
    '先把寬畫面的欄數改成 1：每一列只有一個欄位，視線和 Tab 鍵都只往下走。',
    '標籤放在左邊時，長短不同的標籤讓欄位從不同的位置開始；放到上方，標籤和欄位就共用同一條左緣。',
    '把預覽切到 360px：這一頁在窄畫面上本來就會變成一欄，但標籤還在左邊時，欄位只剩很窄的一條。',
  ],
  explanation: '參考解答：寬畫面的欄數改成 1，標籤放在欄位上方。一欄由上而下時，讀者的視線只往一個方向走，不必判斷下一格在右邊還是下面，按 Tab 鍵的順序也和看到的順序一樣；標籤在上方，長短不同的標籤不會把欄位推到不同的位置，所有標籤和欄位共用同一條左緣，在 360px 寬的手機畫面上，欄位也能用滿整個寬度。這兩項是本課規範（B），欄位至少 280px 寬是本課的規則。其他合理的選擇：「名」與「姓」、「郵遞區號」與「城市」這種短、而且一起回答的欄位，在寬畫面上並排也說得通；標籤放在左邊在很寬、欄位很多的後台表單裡也有人用，但要把標籤欄設成一樣寬，窄畫面仍要改回上方。檢查的最後一步按標籤「手機（選填）」，焦點移到手機欄位：用 `<label for>` 連起來的標籤，本身也是可以點的範圍。讀者是不是真的因此填得比較快，要觀察才知道。',
  fixed: { html: LAYOUT },
  design: {
    mode: 'beginner',
    controls: [
      { id: 'cols', label: '寬畫面的欄數（--cols）', target: { variable: '--cols' }, input: 'number', min: 1, max: 2, step: 1 },
      { id: 'label-dir', label: '標籤的位置（--label-dir）', target: { variable: '--label-dir' }, input: 'keyword', values: ['row', 'column'], names: ['在欄位左邊', '在欄位上方'] },
    ],
    initial: { cols: 2, 'label-dir': 'row' },
  },
  solution: { cols: 1, 'label-dir': 'column' },
  widths: [1280, 360],
  steps: [
    { do: 'resize', width: 1280 },
    { check: 'rank', category: 'B', selectors: ['#name', '#email', '#phone', '#session'], by: 'top', label: ONE_COLUMN },
    { do: 'resize', width: 360 },
    { check: 'align', category: 'B', selector: '.field > *', edge: 'left', label: LABELS_ABOVE },
    { check: 'box', selector: '.field input, .field select', measure: 'width', value: 280, op: 'min', every: true, label: FIELD_WIDTH },
    { do: 'click', selector: 'label[for="phone"]' },
    { check: 'focus', selector: '#phone', label: '按標籤「手機（選填）」，焦點移到手機欄位：標籤也是可以點的範圍' },
  ],
  mistakes: [
    { state: { cols: 1 }, fails: LABELS_ABOVE,
      why: '寬畫面排成一欄了，標籤卻還在左邊：「手機（選填）」比「姓名」長，兩個欄位從不同的位置開始；到了 360px 寬，標籤又占掉一段，欄位只剩很窄的一條。把標籤放到上方。' },
    { state: { 'label-dir': 'column' }, fails: ONE_COLUMN,
      why: '標籤放到上方了，寬畫面卻還是兩欄：「姓名」和「電子郵件」並排，讀完第一格，視線要先往右、再折回左下。把欄數改成 1，讓路只往下走。' },
  ],
});

// ---- exercise 2 (intermediate panel): where the message goes, how required is marked, the placeholder ---------------
const FEEDBACK = page('夏日讀書會報名', `    body { margin: 0; padding: 16px; font-family: sans-serif; color: #1d2b42; background-color: #ffffff; }
    h1 { margin: 0 0 8px; font-size: 20px; }
    .lead { margin: 0 0 16px; font-size: 14px; color: #4a5568; }
    form { max-width: 360px; }
    .field { margin: 0 0 20px; }
    label { display: block; margin: 0 0 4px; }
    label.req { color: var(--req-color); }
    label.req::after { content: var(--req-mark); margin-left: 2px; }
    input { display: block; box-sizing: border-box; width: 100%; height: 40px; padding: 0 8px; border: 1px solid #6b7280; border-radius: 6px; background-color: #ffffff; color: #1d2b42; font: inherit; }
    input::placeholder { color: var(--hint-color); }
    input[aria-invalid="true"] { border: 2px solid #b3261e; }
    .msg { margin: 0; color: #b3261e; font-size: 14px; line-height: 20px; }
    .submit { padding: 8px 16px; border: 0; border-radius: 6px; background-color: #1e5bb8; color: #ffffff; font: inherit; cursor: pointer; }`, `  <h1>夏日讀書會報名</h1>
  <p class="lead">標 ＊ 的欄位必須填寫。</p>
  <form id="club" novalidate>
    <div class="field">
      <label class="req" for="name">姓名</label>
      <input id="name" name="name" autocomplete="name" required aria-describedby="name-msg">
      <p class="msg" id="name-msg" hidden>請填寫姓名。</p>
    </div>
    <div class="field">
      <label class="req" for="email">電子郵件</label>
      <input id="email" name="email" type="email" autocomplete="email" required placeholder="例如 reader@example.com" aria-describedby="email-msg">
      <p class="msg" id="email-msg" hidden>請填寫電子郵件，例如 reader@example.com。</p>
    </div>
    <div class="field">
      <label for="book">想先讀的書</label>
      <input id="book" name="book" placeholder="例如《海風的筆記》">
    </div>
    <button class="submit" type="submit">送出報名</button>
  </form>`, `    // 送出時檢查兩個必填欄位：空白或格式不對的標成 aria-invalid="true"，並顯示欄位下方的訊息
    document.querySelector('#club').addEventListener('submit', function (event) {
      event.preventDefault();
      ['name', 'email'].forEach(function (id) {
        const input = document.querySelector('#' + id);
        const bad = input.value.trim() === '' || input.validity.typeMismatch;
        input.setAttribute('aria-invalid', String(bad));
        document.querySelector('#' + id + '-msg').hidden = !bad;
      });
    });`);

/** How a label is drawn, its ＊ mark included; never its words (「姓名」 and 「想先讀的書」 always differ). */
const LABEL_LOOK = ['color', 'font-weight', 'font-style', 'text-decoration-line', ':before', ':after', ':icons'];
const MSG_NEAR = '錯誤訊息的上緣，離電子郵件欄位的上緣不超過 48px：訊息緊貼在欄位下方（本課的規則）';
const REQ_DISTINCT = '必填與選填的標籤不只差在顏色（WCAG 1.4.1）';
const HINT_CONTRAST = '提示文字和欄位背景的對比達到 WCAG AA（1.4.3）';

const feedback = designExercise({
  id: 'ixd05-x-feedback', title: '送出之後：訊息的位置、必填的標示與提示文字',
  statement: '夏日讀書會報名表的第二版改成了一欄，按下送出之後卻還有三個問題。必填的「姓名」「電子郵件」只用紅色的標籤表示，說明寫著「標 ＊ 的欄位必須填寫」，畫面上卻沒有 ＊；錯誤訊息出現在欄位下方 24px，離自己的欄位比離下一個欄位的標籤還遠；提示文字「例如 reader@example.com」是很淡的灰色。用四個控制項修正：錯誤訊息和欄位的距離、必填標籤的顏色與記號（`--req-color`、`--req-mark`），以及提示文字的顏色（`--hint-color`）。中級模式產生的 CSS 會附上每一行的說明。先在預覽裡什麼都不填，按一次「送出報名」，看看訊息出現在哪裡。',
  hints: [
    '訊息要靠近它說的那個欄位：讓訊息和欄位的距離，比這個欄位和下一個欄位的距離小很多，例如 4px。',
    '把紅色換成另一種顏色，仍然只靠顏色；說明已經寫了 ＊，畫面上就要真的有 ＊。',
    '提示文字和白色背景至少要 4.5:1：#8a94a3 只有約 3.1:1，#5f6b7a 約 5.4:1。',
  ],
  explanation: '參考解答：錯誤訊息和欄位的距離改成 4px；必填標籤加上 ＊，顏色改成和內文一樣的 #1d2b42；提示文字改成 #5f6b7a（在白底上約 5.4:1）。訊息貼近欄位，讀者看到它時，要改的那一格就在正上方；離得太遠，訊息會被看成下一格的說明。「上緣不超過 48px」是本課的規則：40px 高的欄位加上 8px 以內的距離。必填只靠紅色，看不清楚顏色差別的人就分不出哪幾格必填，這是 WCAG 1.4.1 量的事（A）；加上 ＊ 之後，畫面和說明一致，紅色也留給真正的錯誤，讀者不會在還沒填的時候就看到一片紅字。另一種做法是在選填欄位的標籤寫「（選填）」，進階練習就是這樣做；一份表單大部分是必填時，只標出少數的選填，畫面比較安靜，同一個產品選一種就好。提示文字達到 1.4.3 的 AA 是標準（A）：既然要放例子，就要看得清楚；但即使看得清楚，提示文字仍不能代替標籤，所以這一頁的每個欄位都另外有標籤。錯誤狀態的外框與顏色是 UI12 的主題，這裡只決定訊息出現的位置。',
  fixed: { html: FEEDBACK },
  design: {
    mode: 'intermediate',
    controls: [
      { id: 'msg-gap', label: '錯誤訊息和欄位的距離', target: { selector: '.msg', property: 'margin-top' }, input: 'scale', unit: 'px', values: [0, 4, 8, 16, 24] },
      { id: 'req-color', label: '必填標籤的顏色（--req-color）', target: { variable: '--req-color' }, input: 'color' },
      { id: 'req-mark', label: '必填標籤的記號（--req-mark）', target: { variable: '--req-mark' }, input: 'keyword', values: ['none', '"＊"'], names: ['不加記號', '加上 ＊'] },
      { id: 'hint-color', label: '提示文字的顏色（--hint-color）', target: { variable: '--hint-color' }, input: 'color' },
    ],
    initial: { 'msg-gap': 24, 'req-color': '#b3261e', 'req-mark': 'none', 'hint-color': '#b8bec8' },
  },
  solution: { 'msg-gap': 4, 'req-color': '#1d2b42', 'req-mark': '"＊"', 'hint-color': '#5f6b7a' },
  steps: [
    { do: 'click', selector: '.submit' },
    { check: 'attr', selector: '#email', name: 'aria-invalid', value: 'true', label: '按下送出，空白的電子郵件被標成 `aria-invalid="true"`，訊息出現（行為是頁面自己的）' },
    { check: 'box', selector: '#email-msg', measure: 'top', from: '#email', value: 48, op: 'max', label: MSG_NEAR },
    { check: 'distinct', category: 'A', selectors: ['label[for="name"]', 'label[for="book"]'], properties: LABEL_LOOK, nonColor: true, label: REQ_DISTINCT },
    { check: 'contrast', category: 'A', selector: 'input[placeholder]', pseudo: '::placeholder', every: true, label: HINT_CONTRAST },
  ],
  mistakes: [
    { state: { 'req-color': '#1d2b42', 'req-mark': '"＊"', 'hint-color': '#5f6b7a' }, fails: MSG_NEAR,
      why: '必填與提示文字都改好了，訊息卻還在欄位下方 24px：它離下一個欄位的標籤只有 20px，看起來像是「想先讀的書」的說明。讓訊息緊貼它說的那一格。' },
    { state: { 'msg-gap': 4, 'req-color': '#8c1d18', 'hint-color': '#5f6b7a' }, fails: REQ_DISTINCT,
      why: '把紅色換成更深的紅，必填仍然只靠顏色：看不清楚顏色差別的人，「姓名」和「想先讀的書」的標籤一樣。說明寫了 ＊，畫面上就要有 ＊。' },
    { state: { 'msg-gap': 4, 'req-color': '#1d2b42', 'req-mark': '"＊"', 'hint-color': '#8a94a3' }, fails: HINT_CONTRAST,
      why: '提示文字加深了一些，#8a94a3 在白底上仍只有約 3.1:1，未達 AA 的 4.5:1。例子要看得清楚才有用。' },
  ],
});

// ---- exercise 3 (advanced, W18c): the sign-up form's markup ----------------------------------------------------------
const CLUB_CSS = String.raw`body { margin: 0; padding: 16px; font-family: sans-serif; color: #1d2b42; background-color: #ffffff; }
h1 { margin: 0 0 8px; font-size: 20px; }
.lead { margin: 0 0 16px; font-size: 14px; color: #4a5568; }
form { max-width: 360px; }
.field { margin: 0 0 16px; }
.field label { display: block; margin: 0 0 4px; }
.field input { display: block; box-sizing: border-box; width: 100%; height: 40px; padding: 0 8px; border: 1px solid #6b7280; border-radius: 6px; background-color: #ffffff; color: #1d2b42; font: inherit; }
.field input::placeholder { color: #5f6b7a; }
.field input[aria-invalid="true"] { border: 2px solid #b3261e; }
.group { margin: 0 0 16px; padding: 8px 12px 12px; border: 1px solid #d5dbe3; border-radius: 6px; }
.group-title { margin: 0 0 4px; padding: 0; font-size: 16px; }
.group label { display: block; padding: 4px 0; }
button { padding: 8px 16px; border: 0; border-radius: 6px; background-color: #1e5bb8; color: #ffffff; font: inherit; cursor: pointer; }
#status { margin: 12px 0 0; font-size: 14px; }`;
const CLUB_JS = String.raw`// 送出時依欄位的種類檢查電子郵件的格式（type="email" 才有格式可查），結果寫在 aria-invalid 與狀態列
document.querySelector('#club').addEventListener('submit', function (event) {
  event.preventDefault();
  const email = document.querySelector('#email');
  const status = document.querySelector('#status');
  if (!email || !status) return;
  const bad = email.value.trim() === '' || email.validity.typeMismatch;
  email.setAttribute('aria-invalid', String(bad));
  const picked = document.querySelector('input[name="session"]:checked');
  status.textContent = bad ? '電子郵件的格式不完整，請檢查後再送出。' : picked ? '（示意）已收到報名：' + picked.value + '。' : '請選一個場次。';
});`;

const EMAIL_START = '    <input id="email" name="email" placeholder="電子郵件">';
const EMAIL_DONE = '    <label for="email">電子郵件</label>\n    <input id="email" name="email" type="email" autocomplete="email">';
const BOOK_START = '    <label for="book">想先讀的書</label>\n    <input id="book" name="book" placeholder="選填">';
const BOOK_DONE = '    <label for="book">想先讀的書（選填）</label>\n    <input id="book" name="book">';
/** The two sessions, wrapped in a box (div or fieldset) with a title (p or legend). */
const sessions = (box: 'div' | 'fieldset', title: 'p' | 'legend') => `  <${box} class="group" id="sessions">
    <${title} class="group-title">想參加的場次</${title}>
    <label><input type="radio" name="session" value="週六上午 10:00"> 週六上午 10:00</label>
    <label><input type="radio" name="session" value="週六下午 2:00"> 週六下午 2:00</label>
  </${box}>`;
const club = (email: string, group: string, book: string) => `<h1>夏日讀書會報名</h1>
<p class="lead">每週六在島嶼書店二樓，每場 12 人。除了標出「選填」的欄位，都要填寫。</p>
<form id="club" novalidate>
  <div class="field">
    <label for="name">姓名</label>
    <input id="name" name="name" autocomplete="name">
  </div>
  <div class="field">
${email}
  </div>
${group}
  <div class="field">
${book}
  </div>
  <button type="submit">送出報名</button>
  <p id="status" role="status"></p>
</form>`;

const EMAIL_LABEL = '電子郵件欄位的標籤是「電子郵件」（本站簡化的規則）';
const EMAIL_AUTO = '電子郵件欄位有 `autocomplete="email"`：瀏覽器可以提供自動填入';
const GROUP_ROLE = '兩個場次包在一個群組裡：role 是 group（本站簡化的規則）';
const GROUP_NAME = '群組的名稱是「想參加的場次」，來自 `<legend>`（本站簡化的規則）';
const BOOK_OPTIONAL = '「想先讀的書」的標籤文字寫著「選填」（本站簡化的規則）';
const EMAIL_INVALID = '輸入「island@」再按 Enter 送出，指令稿依欄位的種類把它標成 `aria-invalid="true"`';

const markup: WebExercise = {
  id: 'ixd05-x-markup', title: '讀書會報名表的標記：標籤、群組與欄位種類',
  statement: '這是夏日讀書會報名表的 HTML 片段；頁面的樣式與指令稿是固定的。按下送出時，指令稿依欄位的種類檢查電子郵件的格式，把結果寫在欄位的 `aria-invalid`，並在下方的狀態列說明。片段有四個問題：電子郵件沒有標籤，名稱只寫在提示文字裡；它也沒有說明自己是電子郵件，所以指令稿查不了格式，瀏覽器也不知道可以自動填入；兩個場次只用 `<div>` 和 `<p>` 排在一起，沒有成為一個有名稱的群組；「選填」寫在「想先讀的書」的提示文字裡，一打字就消失。修改 HTML：替電子郵件加上 `<label for>`、`type="email"` 與 `autocomplete="email"`；把場次改成 `<fieldset>` 與 `<legend>`；把「（選填）」寫進標籤的文字。只改 HTML，不需要寫 CSS 或指令稿。',
  hints: [
    '電子郵件：`<label for="email">電子郵件</label>` 的 `for` 寫欄位的 `id`；欄位本身加上 `type="email" autocomplete="email"`，提示文字可以拿掉。',
    '場次：把 `<div class="group" id="sessions">` 改成 `<fieldset class="group" id="sessions">`，結尾的 `</div>` 跟著改成 `</fieldset>`；裡面的 `<p class="group-title">` 改成 `<legend class="group-title">`，它要是 `<fieldset>` 的第一個子元素。',
    '「選填」寫在 `<label for="book">` 的文字裡，例如「想先讀的書（選填）」，再拿掉欄位的提示文字。',
  ],
  explanation: '參考解答：電子郵件有 `<label for="email">電子郵件</label>`，欄位加上 `type="email"` 與 `autocomplete="email"`；場次改成 `<fieldset>`，第一個子元素是 `<legend>想參加的場次</legend>`；標籤寫成「想先讀的書（選填）」。這幾個改動都在 HTML 裡，沒有一行指令稿，卻改變了互動。看得見的標籤在輸入時不會消失，按標籤也會把焦點移到欄位上。`type="email"` 說出欄位的種類：手機可以顯示有 @ 的鍵盤，固定的指令稿也能依它檢查格式，所以按 Enter 送出「island@」時，欄位被標成 `aria-invalid="true"`；沒有它，欄位只是一般的文字欄，不完整的地址也會被送出。`autocomplete="email"` 讓瀏覽器可以提供自動填入（autofill），讀者少打一次字，也少一次打錯的機會。`<fieldset>` 與 `<legend>` 讓兩個選項成為一個群組，群組的名稱就是畫面上的標題，不必另外維護；用 `<div role="group" aria-labelledby="…">` 也做得到，但能用原生元素時先用原生元素，它們本來就帶著這些行為。「選填」寫在標籤裡，一直看得到；這份表單大部分是必填，所以只標出少數的選填。檢查裡的 label、name 與 role 是本站簡化的規則，不是螢幕閱讀器實際念出的內容；讀者是不是因此填得比較順，要實際觀察。',
  fixed: { css: CLUB_CSS, js: CLUB_JS },
  starter: { html: club(EMAIL_START, sessions('div', 'p'), BOOK_START) },
  solution: { html: club(EMAIL_DONE, sessions('fieldset', 'legend'), BOOK_DONE) },
  steps: [
    { check: 'label', selector: '#email', text: '電子郵件', label: EMAIL_LABEL },
    { check: 'attr', selector: '#email', name: 'autocomplete', value: 'email', label: EMAIL_AUTO },
    { check: 'role', selector: '#sessions', role: 'group', label: GROUP_ROLE },
    { check: 'name', selector: '#sessions', text: '想參加的場次', label: GROUP_NAME },
    { check: 'label', selector: '#book', text: '選填', match: 'includes', label: BOOK_OPTIONAL },
    { do: 'input', selector: '#email', value: 'island@' },
    { do: 'key', selector: '#email', key: 'Enter' },
    { check: 'attr', selector: '#email', name: 'aria-invalid', value: 'true', label: EMAIL_INVALID },
  ],
  mistakes: [
    { files: { html: club('    <label>電子郵件</label>\n    <input id="email" name="email" type="email" autocomplete="email">', sessions('fieldset', 'legend'), BOOK_DONE) }, fails: EMAIL_LABEL,
      why: '`<label>` 沒有 `for`，也沒有包住欄位：畫面上有「電子郵件」這幾個字，但它和欄位沒有關聯，按它不會把焦點移到欄位上，輔助科技也不知道這個欄位叫什麼。' },
    { files: { html: club(EMAIL_DONE, sessions('fieldset', 'p'), BOOK_DONE) }, fails: GROUP_NAME,
      why: '外層改成 `<fieldset>` 了，標題卻還是 `<p>`：群組有了，卻沒有名稱，念到「週六上午 10:00」時不會說出它屬於「想參加的場次」。`<legend>` 才是 `<fieldset>` 的名稱。' },
    { files: { html: club(EMAIL_DONE, sessions('fieldset', 'legend'), BOOK_START) }, fails: BOOK_OPTIONAL,
      why: '「選填」還留在提示文字裡：讀者一開始打字它就消失，標籤也沒說這一格可以不填。把它寫進標籤的文字，一直看得到。' },
    { files: { html: club('    <label for="email">電子郵件</label>\n    <input id="email" name="email" autocomplete="email">', sessions('fieldset', 'legend'), BOOK_DONE) }, fails: EMAIL_INVALID,
      why: '加了標籤與 `autocomplete`，卻沒有 `type="email"`：欄位仍是一般的文字欄，指令稿無從檢查格式，「island@」就被當成完整的地址送出；手機也不會顯示有 @ 的鍵盤。' },
  ],
  design: { mode: 'advanced', edit: 'html' },
};

// ---- case analysis ----------------------------------------------------------------------------------------------------
/** CA1 classify: the draft's eleven fields; f-phone may also be dropped, f-source may also stay optional. */
const fields: CaseScenario = {
  id: 'ixd05-fields', title: '夏日讀書會報名表的草稿：十一個欄位',
  description: '島嶼書店的夏日讀書會每週六在書店二樓舉行，每場 12 人，讀者報名時選一個場次。報名之後，書店用電子郵件寄確認信，場次有變動也用電子郵件通知；當天在門口用姓名點名，現場備有茶點。書店不會寄任何東西到府，讀書會的安排也不分年齡與性別。下面是第一版報名表草稿的十一個欄位，括號裡是提出它的同事寫下的理由。',
  cards: [
    { id: 'f-name', text: '姓名（當天在門口點名）' },
    { id: 'f-email', text: '電子郵件（寄確認信，場次有變動時通知）' },
    { id: 'f-session', text: '想參加的場次（週六上午或下午，每場 12 人）' },
    { id: 'f-phone', text: '手機（臨時有事時可以打電話；確認與異動都已經用電子郵件通知）' },
    { id: 'f-book', text: '想先讀的書（主持人可以參考大家的興趣挑書）' },
    { id: 'f-diet', text: '飲食限制（準備茶點時可以避開；大部分讀者沒有限制）' },
    { id: 'f-birthday', text: '生日（以後也許可以寄生日優惠）' },
    { id: 'f-address', text: '通訊地址（資料完整一點比較好）' },
    { id: 'f-email2', text: '再輸入一次電子郵件（防止打錯）' },
    { id: 'f-gender', text: '性別（統計用）' },
    { id: 'f-source', text: '從哪裡知道讀書會（行銷同事想知道哪個管道有效）' },
  ],
};
const FIELD_ANSWER: Record<string, string> = {
  'f-name': 'req', 'f-email': 'req', 'f-session': 'req',
  'f-phone': 'opt', 'f-book': 'opt', 'f-diet': 'opt',
  'f-birthday': 'drop', 'f-address': 'drop', 'f-email2': 'drop', 'f-gender': 'drop', 'f-source': 'drop',
};

/** CA2: this lesson's decision table for the first check's timing (a teaching model, not an industry rule). */
const timing: CaseScenario = {
  id: 'ixd05-timing', title: '第一次檢查的時機',
  description: '島嶼書店的設計小組依下面的決策表，替每個欄位決定第一次檢查的時機。這張表是本課整理的教學模型，不是業界規定。小組的原則是：預設在送出時檢查，不在讀者還沒打完時就說他錯了。例外有兩種。規則是邊打邊滿足的條件時（例如新密碼要有 8 個字元、要有一個數字），在輸入時顯示每個條件滿足了沒有，這是在幫忙，不是指責。欄位有固定的格式或要向系統查詢時（例如電子郵件的格式、帳號是否已經註冊），如果晚發現的代價高（表單很長或分成好幾步，送出時讀者早已離開那一格），就提早到離開欄位時檢查。不論哪一種，欄位顯示過錯誤之後，讀者修改時都邊打邊重新檢查。',
  decisionTables: [{
    id: 'timing', title: '第一次檢查的時機（本課的決策表）',
    conditions: [
      { id: 'kind', label: '欄位的規則', values: ['邊打邊滿足的條件', '固定格式或要查詢', '只要不空白'] },
      { id: 'cost', label: '晚發現的代價（低：短表單；高：長表單或分成好幾步）', values: ['低', '高'] },
    ],
    actions: [
      { id: 'typing', label: '輸入時' }, { id: 'leave', label: '離開欄位時' }, { id: 'submit', label: '送出時' },
    ],
    rules: [
      { id: 'R1', when: { kind: '邊打邊滿足的條件' }, then: ['typing'] },
      { id: 'R2', when: { kind: '固定格式或要查詢', cost: '低' }, then: ['submit'] },
      { id: 'R3', when: { kind: '固定格式或要查詢', cost: '高' }, then: ['leave'] },
      { id: 'R4', when: { kind: '只要不空白' }, then: ['submit'] },
    ],
  }],
};

const fieldsExercise: CaseExercise = {
  id: 'ixd05-x-fields', kind: 'classify', scenario: 'ixd05-fields', title: '必填、選填，還是拿掉',
  statement: '依這一課的原則，替草稿的十一個欄位決定去處：沒有它，報名就完成不了，是必要；有它比較好，但不填也能報名，是選填；這次報名用不到，就拿掉。判斷的依據是情境說明裡讀書會實際的流程，不是同事寫的理由聽起來合不合理。',
  items: Object.keys(FIELD_ANSWER),
  categories: [
    { id: 'req', label: '必要：沒有它就報名不了' },
    { id: 'opt', label: '選填：不填也能報名' },
    { id: 'drop', label: '可以拿掉：這次用不到' },
  ],
  answer: FIELD_ANSWER,
  accept: { 'f-phone': ['drop'], 'f-source': ['opt'] },
  hints: [
    '對每個欄位問同一個問題：讀書會的流程裡，有哪一步會用到它？用不到就拿掉；用得到但不擋住報名，就是選填。',
    '確認與異動都用電子郵件通知，書店也不寄東西到府：哪些欄位在流程裡從來沒有出現？',
    '「防止打錯」是真的問題，但再輸入一次不是唯一的解法。',
  ],
  explanation: '必要的是姓名（點名）、電子郵件（確認信與異動通知）與場次（每場只有 12 個座位）。選填的是想先讀的書與飲食限制：有它，主持人與準備茶點的人可以做得更好，但不填也能參加；手機也放在選填，因為通知已經走電子郵件，拿掉它同樣說得通。可以拿掉的是生日、通訊地址、性別與再輸入一次電子郵件：前三個在這次的流程裡用不到，多問一個問題，就多一個要回答、可能填錯的地方，書店也多收一份不需要的個人資料；打錯電子郵件的問題，可以改成在送出前把讀者填的地址顯示出來，或在確認信裡附上修改報名的連結。「從哪裡知道讀書會」對報名沒有用處，可以拿掉；如果行銷同事真的需要，也可以留成選填，放在表單的最後。其他合理的選擇：讀書會如果改成收費，或要把書寄給讀者，通訊地址就會變成必要；表單一次只做一件事，以後才需要的資料，等以後再問。',
  mistakes: [
    { answer: { ...FIELD_ANSWER, 'f-birthday': 'opt' }, rule: 'classify.category', why: '「以後也許用得到」聽起來無害，就留成選填；但這次報名的流程用不到生日，留著它，表單就多一個問題，書店也多收一份不需要的個人資料。' },
    { answer: { ...FIELD_ANSWER, 'f-phone': 'req' }, rule: 'classify.category', why: '電話感覺是聯絡的基本資料，就設成必要；但確認與異動都用電子郵件通知，沒有手機也能完成報名。設成必要，不想留電話的人就報不了名。' },
    { answer: { ...FIELD_ANSWER, 'f-email2': 'req' }, rule: 'classify.category', why: '「防止打錯」是真的問題，但再輸入一次是把同一件事做兩遍，讀者也常常直接複製貼上，打錯的地址一起被複製過去。送出前顯示讀者填的地址，或在確認信附上修改的連結，是比較輕的做法。' },
    { answer: { ...FIELD_ANSWER, 'f-book': 'drop' }, rule: 'classify.category', why: '不填也能報名，就以為可以拿掉；但主持人挑書時用得到它，它又不擋住報名，是典型的選填。拿掉與選填的差別在於「這次用不用得到」，不是「非填不可嗎」。' },
  ],
};

const timingExercise: CaseExercise = {
  id: 'ixd05-x-timing', kind: 'choice', scenario: 'ixd05-timing', title: '會員申請的電子郵件：什麼時候檢查',
  statement: '依本課的決策表選出第一次檢查的時機。情況：島嶼書店的「年度會員申請」是一頁有 14 個欄位的長表單。第 2 個欄位是電子郵件，它會變成會員的登入帳號，系統要查詢這個地址是不是已經註冊過；已經註冊的話，讀者要換一個地址，或改去登入。先判斷這個欄位在決策表兩個條件上的值，再查表。',
  query: { query: 'rule', table: 'timing', when: { kind: '固定格式或要查詢', cost: '高' } },
  options: [
    { value: 'typing', label: '輸入時' },
    { value: 'leave', label: '離開欄位時' },
    { value: 'submit', label: '送出時' },
  ],
  hints: [
    '這個欄位的規則是讀者一邊打一邊慢慢滿足的，還是有固定的格式、要向系統查詢？',
    '一頁 14 個欄位：如果送出時才知道第 2 格的地址已經註冊，讀者這時在哪裡？',
  ],
  explanation: '這個欄位有固定的格式，還要向系統查詢是否已經註冊；表單有 14 個欄位，晚發現的代價高，決策表落在 R3：離開欄位時。讀者填完電子郵件、往下一格走的時候就知道要不要換地址，不必填完後面 12 格、送出之後再捲回第 2 格。輸入時檢查太早：打到「island@」時地址還沒寫完，這時說「格式不對」或去查詢，是在讀者還沒打完時打斷他。其他合理的選擇：有些產品在讀者停止輸入一小段時間後就查詢，等於把「離開欄位時」再提早一點；也有團隊為了一致，所有欄位都只在送出時檢查，再把焦點移到第一個有錯的欄位，這在短表單裡很合理。決策表給的是起點，不是唯一的答案。',
  mistakes: [
    { answer: { choice: '0' }, rule: 'choice.wrong', why: '以為越早越好：讀者打到一半時，地址本來就還不完整，這時顯示錯誤或去查詢，說的是一件還沒發生的錯。' },
    { answer: { choice: '2' }, rule: 'choice.wrong', why: '照預設在送出時檢查：短表單可以，但這裡有 14 個欄位，讀者送出時早已離開第 2 格，要捲回去改。' },
  ],
};

export const IXD05: LessonContent = {
  lessonId: 'IXD05',
  motivation: '島嶼書店要辦夏日讀書會，第一版的報名表有十一個欄位，排成左右兩欄；欄位的名稱寫在淡灰色的提示文字裡，一開始打字就消失；必填的欄位只用紅色的標籤表示；按下送出之後，所有錯誤才一起出現在表單的最下方。表單是讀者和書店之間的一段問答：每個欄位都是一個問題，問題的多寡、順序、問法，以及什麼時候說「這裡不對」，都決定了讀者要走多少路、在哪裡卡住。這一課用欄位標籤（label）、欄位分組（field grouping）、必填與選填（required／optional）和即時驗證（inline validation）這幾個概念，把這份報名表重新設計一次。',
  sections: [
    {
      id: 'ixd05-path', title: '一條由上而下的路：順序與一欄',
      blocks: [
        { type: 'p', text: '表單設計（form design）處理的是一件事怎麼一步一步完成：讀者要回答哪些問題、照什麼順序回答、答錯了怎麼知道。UI 設計島的 UI03「格式塔原則與分組」已經用接近與對齊教過欄位的分組；這一課在那個基礎上問互動的問題：讀者的視線和按鍵要走哪一條路。' },
        { type: 'p', text: '一份表單最簡單的路是一欄：每一列只有一個欄位，由上而下，標籤在欄位上方。視線只要往下走，不必判斷「下一格在右邊還是下面」；按 Tab 鍵移動的順序，也和看到的順序一樣。標籤放在欄位上方時，標籤和欄位共用同一條左緣，長短不同的標籤不會把欄位推到不同的位置；在窄的手機畫面上，欄位也能用滿整個寬度。' },
        { type: 'p', text: '順序本身也要合理：先問和這件事最直接相關、最容易回答的問題（姓名、聯絡方式），再問比較需要想的（想參加哪一場）；彼此相關的欄位放在一起。並排不是永遠錯：「名」與「姓」、「郵遞區號」與「城市」這種短、而且一起回答的欄位，放在同一列也說得通，但它們是例外，要說得出理由。' },
        { type: 'p', text: '設計練習的第一題是夏日讀書會報名表的版面：寬畫面上排成兩欄，標籤放在欄位左邊。用兩個控制項把它改成一欄、標籤在上方。檢查先在 1280px 寬的畫面看四個欄位是否由上而下排成一欄，再在 360px 寬看標籤和欄位是否共用左緣、欄位夠不夠寬；這些是本課的規範與規則（B），不是 WCAG 的要求。' },
      ],
    },
    {
      id: 'ixd05-labels', title: '看得見的標籤，不是提示文字',
      blocks: [
        { type: 'p', text: '欄位標籤（label）說的是「這一格要填什麼」。提示文字（placeholder）是欄位裡淡色的字，一開始打字就消失。把欄位的名稱只寫在提示文字裡，畫面看起來比較簡潔，代價卻落在填寫的時候：打了幾個字之後，名稱不見了；回頭檢查時，每一格只剩讀者自己打的內容，要刪掉才看得到原本問的是什麼。' },
        { type: 'example', id: 'ixd05-placeholder' },
        { type: 'p', text: '範例裡的「姓名」用 `<label for="name">` 連到欄位：按標籤，焦點會移到欄位上，標籤也成了可以點的範圍，在手機上特別有用。「電子郵件」只有提示文字：本站簡化的 label 檢查只讀 `<label>`、`aria-label` 與 `aria-labelledby`，所以它沒有標籤。實際的瀏覽器在沒有標籤時，可能拿提示文字當作欄位的名稱，但那只解決了輔助科技的一部分，畫面上的名稱仍然一打字就消失。' },
        { type: 'callout', tone: 'warning', title: '提示文字不能代替標籤', text: '提示文字適合放「例子」或「格式」，例如「例如 reader@example.com」，而且要放在看得見的標籤之外，不是代替標籤。只把欄位名稱放在提示文字裡，會有三個問題：開始輸入後名稱消失；淡色的字可能對比不足；淡色的提示也可能被看成已經填好的內容。格式的說明也可以寫在標籤下方，一直看得到。' },
        { type: 'p', text: '設計練習的第二題裡，電子郵件欄位的提示文字是「例如 reader@example.com」，顏色很淡。檢查會量提示文字和欄位背景的對比是否達到 WCAG 1.4.3 的 AA（A 標準）：既然要放例子，就要看得清楚。文字對比的量法是 UI10 的主題，這裡只把它用在提示文字上。' },
      ],
    },
    {
      id: 'ixd05-which-fields', title: '每個欄位都要有理由：必填、選填，或拿掉',
      blocks: [
        { type: 'p', text: '每多一個欄位，讀者就多回答一個問題，也多一個填錯的地方。設計一份表單，先列出每個欄位，替每一個找到理由：沒有它，這件事就完成不了，是必填（required）；有它比較好，但不填也能完成，是選填（optional）；這一次根本用不到，就拿掉。常見可以拿掉的欄位有：「以後也許用得到」的資料，例如生日與地址；系統自己就知道的資料；為了防止打錯而要求再輸入一次的欄位，在送出前讓讀者看得到自己填的內容，常常是比較輕的做法。' },
        { type: 'p', text: '必填與選填要讓人在填之前就知道。常見的做法有兩種：在必填欄位的標籤旁加上 ＊，並在表單開頭說明 ＊ 的意思；或在選填欄位的標籤寫上「（選填）」。一份表單大部分是必填時，只標出少數的選填，畫面比較安靜；兩種做法都可以，同一個產品選一種就好。不論用哪一種，都不能只靠顏色：紅色的標籤，對看不清楚顏色差別的人和一般的標籤一樣；紅色也常被理解成「這裡有錯」，讀者還沒開始填，就看到一片紅字。' },
        { type: 'p', text: '個案分析練習的第一題，用下面這份夏日讀書會報名表的草稿，依讀書會實際的流程替每個欄位決定必填、選填或拿掉。' },
        { type: 'example', id: 'ixd05-fields' },
      ],
    },
    {
      id: 'ixd05-when', title: '什麼時候檢查，訊息放在哪裡',
      blocks: [
        { type: 'p', text: '驗證（validation）是檢查讀者填的內容合不合規則。即時驗證（inline validation）指的是不等送出，在填寫的過程中就檢查、在欄位旁說出結果。第一次檢查的時機有三種：輸入時（每打一個字就檢查）、離開欄位時（焦點離開這一格時檢查）、送出時（按下送出才檢查）。三種各有代價：太早，讀者還沒打完就看到「格式不對」，像是被打斷；太晚，錯誤在讀者離開那一格、甚至填完一整頁之後才出現，要回頭找。' },
        { type: 'p', text: '本課用兩個條件決定時機：這個欄位的規則屬於哪一種，以及晚發現的代價高不高。下面的決策表是本課的教學模型，不是業界的規定；個案分析練習的第二題，用它替一個長表單裡的欄位選時機。' },
        { type: 'example', id: 'ixd05-timing' },
        { type: 'p', text: '不論第一次在什麼時候檢查，有一條規則都適用：一個欄位顯示過錯誤之後，讀者開始修改時，就要邊打邊重新檢查，讓錯誤在改對的那一刻消失。否則讀者改對了，紅字還留著，要再送出一次才知道。下面的範例就是這樣：第一次在送出時檢查，之後在輸入時重新檢查。' },
        { type: 'example', id: 'ixd05-validate' },
        { type: 'p', text: '訊息放在哪裡，和時機一樣重要。錯誤訊息要緊貼在它說的那個欄位下方，並用 `aria-describedby` 和欄位關聯，而不是全部集中在表單的最上方或最下方：讀者看到訊息時，眼睛和手已經在要改的地方。訊息要怎麼寫才說得清楚原因與解法，是 IXD04「錯誤預防與錯誤訊息」的主題；這一課只決定它出現的時間與位置。設計練習的第二題用 box 檢查量訊息和欄位的距離：訊息的上緣離欄位的上緣不超過 48px，也就是在 40px 高的欄位下方 8px 以內，這是本課的規則。' },
        { type: 'callout', tone: 'note', title: '決策表是起點', text: '決策表把常見的情況整理成規則，讓判斷有共同的依據。真實的產品還會考慮別的事：檢查要不要查詢伺服器、網路快不快、這個欄位是不是在很長的一頁中間。所以表上的答案是起點；讀者實際在哪裡停下來、改了幾次，要觀察才知道。' },
      ],
    },
    {
      id: 'ixd05-markup', title: '表單的標記：標籤、群組與欄位種類',
      blocks: [
        { type: 'p', text: '表單的許多行為寫在 HTML 裡，不需要指令稿：瀏覽器本來就知道怎麼處理這些原生的元素與屬性。下表是進階練習會用到的幾個，右欄是它們讓互動變成什麼樣子：' },
        { type: 'table', head: ['標記', '做什麼', '互動上的好處'], rows: [
          ['`<label for="email">`', '把標籤和 id 是 email 的欄位連在一起', '按標籤會把焦點移到欄位；輔助科技念到欄位時會念出標籤'],
          ['`<fieldset>` 與 `<legend>`', '把一組選項包成一個群組，`<legend>` 是群組的名稱', '念到每個選項時，可以一併說出它屬於哪一組'],
          ['`type="email"`', '說明這一格是電子郵件', '手機可以顯示有 @ 的鍵盤；頁面能依欄位的種類檢查格式'],
          ['`autocomplete="email"`', '說明這一格要填讀者自己的電子郵件', '瀏覽器可以提供自動填入（autofill），少打一次字，也少一次打錯'],
          ['標籤寫上「（選填）」', '把選填寫在標籤的文字裡', '一直看得到，不會像提示文字一樣一打字就消失'],
        ] },
        { type: 'p', text: '同樣的效果也能用 ARIA 屬性做出來，例如在 `<div>` 加上 `role="group"` 與 `aria-labelledby`；但原生的 `<fieldset>` 與 `<legend>` 不必另外維護名稱，畫面上的群組標題就是它的名稱。能用原生元素時就先用原生元素。這些標記的完整寫法屬於網頁群島，這裡只看它們讓互動變成什麼樣子。' },
        { type: 'p', text: '進階練習是夏日讀書會報名表的 HTML 片段：你只改 HTML，頁面的樣式與指令稿是固定的。檢查裡的 label、name 與 role 是本站簡化的規則：依元素的標籤與屬性推出它的名稱與角色，不是螢幕閱讀器實際念出的內容。最後一步會在電子郵件欄位輸入「island@」並按 Enter 送出，看頁面的指令稿怎麼反應。' },
      ],
    },
    {
      id: 'ixd05-limits', title: '檢查能確認的，和要測試的',
      blocks: [
        { type: 'p', text: '這一課的頁面檢查確認的是幾件確定的事：欄位排成一欄、標籤在上方並且共用左緣、錯誤訊息緊貼欄位、必填不只靠顏色、提示文字看得清楚、每個欄位有標籤、選項有群組與名稱。它們是好表單的必要條件，不是證明：通過檢查不代表表單符合 WCAG，也不代表讀者一定填得比較快、錯得比較少。' },
        { type: 'p', text: '重新設計的目標是讓填寫時間與錯誤都減少，這要量才知道：請幾位讀者填新舊兩版，記下各花多久、改了幾次、在哪一格停下來。怎麼規劃這樣的研究，在 UX 研究島的 UX03。請人試填之前，可以先自己走一遍：' },
        { type: 'list', items: [
          '只用鍵盤，從第一格按 Tab 走到送出，順序是否和看到的一樣。',
          '在 360px 寬的畫面填一次，每一格的標籤是否一直看得到。',
          '故意填錯再改對，錯誤是否在改對的那一刻消失。',
          '逐一問每個欄位：沒有它，這次的事還能完成嗎？',
        ] },
        { type: 'callout', tone: 'tip', title: '先刪欄位，再排版面', text: '重新設計一份表單時，先處理欄位清單：拿掉用不到的，把選填標出來；再決定順序與分組；最後才調整外觀。少一個欄位，就少一個要回答的問題，也少一個可能填錯的地方。' },
      ],
    },
  ],
  examples: [],
  exercises: [],
  quiz: [
    {
      id: 'ixd05-q1', prompt: '夏日讀書會的報名表有姓名、電子郵件、手機與場次四個欄位。依本課的說法，一般情況下哪一種排法最好？',
      options: [
        '排成兩欄，讓整份表單看起來比較短',
        '排成一欄，由上而下，標籤在欄位上方',
        '標籤放在欄位左邊，讓每一列都占滿寬度',
        '四個欄位放在同一列，一眼就能看完',
      ],
      answer: 1,
      explanation: '一欄由上而下時，視線與 Tab 鍵的順序都只往下走，不必判斷下一格在右邊還是下面；標籤在上方，長短不同的標籤不會把欄位推到不同的位置，窄畫面上欄位也能用滿寬度。兩欄看起來短，路卻比較曲折；標籤放在左邊，欄位的起點會隨標籤長短改變，窄畫面也放不下。短、而且一起回答的欄位（例如名與姓）並排是例外。',
    },
    {
      id: 'ixd05-q2', prompt: '「電子郵件」欄位沒有標籤，只在欄位裡放了淡灰色的提示文字「電子郵件」。下面哪一個說法最恰當？',
      options: [
        '這樣比較簡潔，提示文字就是標籤',
        '只要把提示文字的顏色加深，就可以代替標籤',
        '這只對用螢幕閱讀器的人有影響',
        '一開始輸入，提示文字就消失，回頭檢查時看不到這一格問的是什麼；要有看得見的標籤',
      ],
      answer: 3,
      explanation: '提示文字在開始輸入後就消失，讀者打到一半或回頭檢查時，只看得到自己打的內容。加深顏色解決了對比，卻沒有解決消失；這也不只是螢幕閱讀器的問題，每個看著畫面填寫的人都會遇到。提示文字可以留著放例子或格式，但要放在看得見的標籤之外。',
    },
    {
      id: 'ixd05-q3', prompt: '報名表的必填欄位只用紅色的標籤表示。下面哪一個修正最符合本課的規範？',
      options: [
        '在必填標籤旁加上 ＊ 並在表單開頭說明，或在選填欄位的標籤寫「（選填）」',
        '把紅色換成更鮮豔的紅色',
        '把必填欄位都排在最上方，不另外標示',
        '送出之後再告訴讀者哪些欄位必填',
      ],
      answer: 0,
      explanation: '只靠紅色，對看不清楚顏色差別的人，必填和選填的標籤一樣，這是 WCAG 1.4.1 量的事；紅色也常被理解成「這裡有錯」。加上 ＊ 並說明它的意思，或寫出「（選填）」，用文字就分得出兩種欄位。換一種紅色仍然只靠顏色；只靠排列的位置，讀者看不出分界在哪裡；送出之後才說，讀者已經錯過一次了。',
    },
    {
      id: 'ixd05-q4', prompt: '讀書會只需要點名、用電子郵件通知讀者並安排場次，書店不會寄任何東西到府。下面哪一個欄位最適合拿掉？',
      options: [
        '電子郵件',
        '想參加的場次',
        '通訊地址',
        '姓名',
      ],
      answer: 2,
      explanation: '確認信與場次異動都用電子郵件通知，場次決定了座位，姓名用來在現場點名，這三個沒有就完成不了報名。通訊地址在這次報名裡用不到：多一個欄位，就多一個要回答、可能填錯的問題，書店也多收一份不需要的個人資料。哪些欄位用得到，要回到這件事實際的流程來判斷。',
    },
    {
      id: 'ixd05-q5', prompt: '設定新密碼的欄位要求「至少 8 個字元，並包含一個數字」。依本課的決策表，第一次檢查在什麼時候最合適？',
      options: [
        '只在送出時檢查',
        '離開欄位時才第一次檢查',
        '輸入時：一邊打，一邊顯示哪幾個條件已經滿足',
        '不必在畫面上檢查，交給伺服器決定',
      ],
      answer: 2,
      explanation: '依本課的決策表，「邊打邊滿足的條件」在輸入時檢查：讀者每打一個字都更接近規則，即時標出每個條件滿足了沒有，是在幫忙而不是打斷。送出或離開時才說「不符合」，讀者要回頭重打。其他合理的做法：有些產品在讀者開始輸入前就把條件列出來，離開欄位時再提醒還沒滿足的那幾個。伺服器仍然要檢查，但那不能代替畫面上的回饋。',
    },
    {
      id: 'ixd05-q6', prompt: '讀者按下送出之後，電子郵件欄位有錯。下面哪一種做法最符合本課說的訊息位置與重新檢查？',
      options: [
        '訊息緊貼在欄位下方，用 `aria-describedby` 和欄位關聯；讀者修改時邊打邊重新檢查，改對就消失',
        '所有錯誤集中在表單最上方，修改後要再送出一次才更新',
        '跳出一個對話框列出錯誤，關掉之後就不再顯示',
        '只把欄位外框改成紅色，不顯示任何文字',
      ],
      answer: 0,
      explanation: '訊息在欄位旁，讀者看到它時，眼睛和手已經在要改的地方；`aria-describedby` 讓輔助科技在欄位上也讀得到它。顯示過錯誤的欄位，修改時要重新檢查，否則改對了紅字還留著。集中在最上方要來回對照；對話框關掉之後訊息就不見了；只有紅色外框，沒有說出哪裡不對。有些產品在送出時另外在頁首列出錯誤摘要並連到各欄位，那是欄位旁訊息的補充，不是代替。',
    },
    {
      id: 'ixd05-q7', prompt: '「想參加的場次」有兩個單選按鈕。下面哪一種標記讓兩個選項成為一個有名稱的群組，而且不必另外維護名稱？',
      options: [
        '用 `<div>` 包住，前面放一段 `<p>想參加的場次</p>`',
        '在每個單選按鈕加上 `placeholder`',
        '把兩個選項改成沒有標籤的 `<select>`',
        '用 `<fieldset>` 包住，第一個子元素是 `<legend>想參加的場次</legend>`',
      ],
      answer: 3,
      explanation: '`<fieldset>` 的角色是群組，`<legend>` 的文字就是群組的名稱，念到每個選項時可以一併說出它屬於「想參加的場次」；畫面上的標題和名稱是同一段文字，不必另外維護。`<div>` 加 `<p>` 在畫面上看起來一樣，但兩者沒有關聯；單選按鈕沒有提示文字可用；沒有標籤的 `<select>` 連欄位本身都沒有名稱。用 `role="group"` 與 `aria-labelledby` 也做得到，但能用原生元素時先用原生元素。',
    },
    {
      id: 'ixd05-q8', prompt: '重新設計的報名表通過了這一課所有的頁面檢查。下面哪一個說法最恰當？',
      options: [
        '讀者的填寫時間一定縮短了',
        '通過代表檢查量到的條件存在；填寫時間與錯誤有沒有減少，要請讀者實際填寫新舊兩版來比較',
        '這份表單已經符合 WCAG',
        '檢查只是參考，沒有通過也可以上線',
      ],
      answer: 1,
      explanation: '頁面檢查確認的是幾件確定的事：一欄、標籤在上方、訊息緊貼欄位、必填不只靠顏色、每個欄位有標籤。這些是必要條件，不是證明：它們不保證讀者填得比較快，也不代表整份表單符合 WCAG。時間與錯誤要量才知道，例如記下讀者填新舊兩版各花多久、改了幾次。反過來，標準（A）與本課規範（B）的項目在練習裡都要做到。',
    },
  ],
  webCode: {
    modes: ['beginner', 'intermediate', 'advanced'],
    examples: [placeholder, validate],
    exercises: [layout, feedback, markup],
  },
  cases: {
    scenarios: [fields, timing],
    exercises: [fieldsExercise, timingExercise],
  },
};
