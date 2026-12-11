import type { CaseExercise, CaseScenario } from '@/lib/case/types';
import { designExercise } from '@/lib/webcode/controls';
import type { WebExample, WebExercise } from '@/lib/webcode/lesson';
import type { LessonContent } from '../schema';

/*
 * IXD14 互動設計島綜合專題：可存取的互動原型 (IXD-1b, the capstone, challenge-stages as UI15). One task of 島嶼書店 end to
 * end, 「預約取書」 (choose a store and a time slot, fill in the contact details, confirm, see the result), worked through
 * in five stages; each stage's page holds the earlier stages' reference results (stage 3's page has stage 2's ＊ and error
 * look in its fixed CSS; stage 5's summary shows the phone written with dashes, the rule stage 4 changed).
 * 1 互動規格 (CA1 matrix 「部分 × 狀態」 over five fact cards: cell rules from the facts and from the team's decision not to
 *   disable 「下一步」, a column count; free cells stay free). Example: the slot step built from that spec (W2 wait, W3
 *   routes: aria-busy, a role="status" message, an empty state with a next step that loads another store; count, request).
 * 2 表單與錯誤 (intermediate panel, tokens and one selector control): after a submit (W1) the page's script marks the phone
 *   aria-invalid and moves the focus to it (attr, focus: no category); the required mark not by colour (distinct nonColor,
 *   A 1.4.1), the field in error not by colour (distinct nonColor, A 1.4.1), the message at AA (contrast, A 1.4.3) and
 *   close to its field (W9 box from, this lesson's rule as IXD05's; box has no category).
 * 3 鍵盤與焦點 (advanced, W18c, the slot step's markup): spans made native radios in a fieldset with a legend, the next
 *   step's heading given tabindex="-1" so the fixed script can move the focus to it (W5 tab, focus, name: no category);
 *   the radio's forced :focus-visible outline (W17) at least 2px (scale, B) and 3:1 (contrast part outline, A 1.4.11).
 * 4 測試與迭代 (CA1 classify with this lesson's CA2 decision table in the scenario: impact × reach → this round, next
 *   round, note; the reference says 依本課的決策表 and the explanation names other reasonable choices). The findings to fix
 *   now become stage 5's requirements.
 * 5 依互動需求完成確認步驟 (challenge: the learner writes an HTML fragment and the button's CSS against six written
 *   requirements; the page's script is fixed and finds the learner's elements by id). Checks: role button and status (W5),
 *   the button at least 44px high (scale :height, B, IXD10's rule), the forced focus outline 3:1 (contrast part outline,
 *   A 1.4.11), then two clicks (W1) send one request (W3 request) and after the server answers (W2 wait) the focus is on
 *   the result's heading. Example: 我的預約's reschedule, whose server answers 409: aria-disabled while sending, one
 *   request after two clicks, the message says what happened and that the old slot is kept.
 * Categories: A names only the criterion measured (1.4.1, 1.4.3, 1.4.11); B is this lesson's rule (2px outline, 44px
 * target, the message within 48px); C is guidance (the decision table, the spec's decisions). W5 checks carry no category
 * and their labels say they are this site's simplified rule. Nothing claims the prototype 符合 WCAG or that readers will
 * notice anything; the last section names the keyboard, screen reader, zoom and user tests still to be done.
 * Engine gaps, worked around: arrow keys are not emulated, so moving between radios is taught in text only; a live
 * region's announcement cannot be observed, so the checks stop at role="status" and the text says so; a forced
 * :focus-visible does not draw the browser's own ring, so every page has its own focus rule; Tab is never pressed after
 * the focus reaches a tabindex="-1" heading (the harness would restart at the first stop). "Only one request" is the
 * fixed script's work: the challenge checks it as behaviour, while the learner's part is the markup the script needs.
 */

/** A bookshop page for the panel: its own styles first, then style.css (the panel's CSS applies last), then its own script. */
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

const BASE_CSS = String.raw`body { margin: 0; font-family: sans-serif; color: #1d2b42; background-color: #ffffff; }
.flow { max-width: 420px; padding: 16px; }
.progress { margin: 0 0 4px; font-size: 14px; color: #4a5568; }
h1 { margin: 0 0 12px; font-size: 20px; }`;
const FOCUS_CSS = 'a:focus-visible, button:focus-visible, input:focus-visible, select:focus-visible { outline: 3px solid #174a96; outline-offset: 2px; }';

// ---- stage 1's example: the slot step, built from the spec (W2, W3) -------------------------------------------------
const HARBOR_SLOTS = [
  { id: 'sat-14', label: '週六 14:00–15:00' },
  { id: 'sat-15', label: '週六 15:00–16:00' },
  { id: 'sun-11', label: '週日 11:00–12:00' },
];
const SLOTS_HTML = String.raw`<main class="flow">
  <p class="progress">步驟 1／3</p>
  <h1>門市與時段</h1>
  <label class="field-label" for="store">取書門市</label>
  <select id="store">
    <option value="">請選擇門市</option>
    <option value="harbor">港口店</option>
    <option value="north">北岸店</option>
  </select>
  <p class="status" id="slot-status" role="status"></p>
  <fieldset class="slots" id="slots" aria-busy="false">
    <legend>選擇取書時段</legend>
    <div id="slot-list"></div>
    <div class="empty" id="slot-empty" hidden>
      <p>可以改選別的門市，或下週再來看看。</p>
      <button class="alt" id="try-harbor" type="button">看港口店的時段</button>
    </div>
  </fieldset>
</main>`;
const SLOTS_CSS = String.raw`${BASE_CSS}
.field-label { display: block; margin: 0 0 4px; }
select { box-sizing: border-box; width: 100%; height: 40px; padding: 0 8px; border: 1px solid #6b7280; border-radius: 6px; background-color: #ffffff; color: #1d2b42; font: inherit; }
.status { min-height: 24px; margin: 12px 0; font-size: 14px; line-height: 24px; color: #4a5568; }
.slots { margin: 0; padding: 8px 12px 12px; border: 1px solid #d5dbe3; border-radius: 8px; }
.slots legend { padding: 0 4px; }
.slot { display: block; padding: 8px 0; }
.empty p { margin: 4px 0 8px; font-size: 14px; }
.alt { min-height: 44px; padding: 8px 16px; border: 1px solid #1e5bb8; border-radius: 6px; background-color: #ffffff; color: #1e5bb8; font: inherit; cursor: pointer; }
${FOCUS_CSS}`;
const SLOTS_JS = String.raw`// 時段：選了門市才向伺服器查。查的時候標成更新中、說出正在查詢；查回來是空的，說出為什麼空並給一個下一步
const NAMES = { harbor: '港口店', north: '北岸店' };
const store = document.querySelector('#store');
const slots = document.querySelector('#slots');
const status = document.querySelector('#slot-status');
const list = document.querySelector('#slot-list');
const empty = document.querySelector('#slot-empty');
async function load(id) {
  slots.setAttribute('aria-busy', 'true');
  list.replaceChildren();
  empty.hidden = true;
  status.textContent = '正在查詢' + NAMES[id] + '的時段…';
  try {
    const response = await fetch('/api/stores/' + id + '/slots');
    if (!response.ok) throw new Error('HTTP ' + response.status);
    const found = await response.json();
    list.replaceChildren(...found.map((slot, i) => {
      const label = document.createElement('label');
      label.className = 'slot';
      const input = document.createElement('input');
      input.type = 'radio';
      input.name = 'slot';
      input.id = 'slot-' + (i + 1);
      input.value = slot.id;
      label.append(input, ' ' + slot.label);
      return label;
    }));
    if (found.length === 0) {
      status.textContent = NAMES[id] + '這週沒有可預約的時段。';
      empty.hidden = false;
    } else status.textContent = NAMES[id] + '有 ' + found.length + ' 個可預約的時段。';
  } catch (error) {
    status.textContent = '時段查詢不到，可能是網路斷了。請稍後再選一次門市。';
  } finally {
    slots.setAttribute('aria-busy', 'false');
  }
}
store.addEventListener('change', () => { if (store.value) load(store.value); });
document.querySelector('#try-harbor').addEventListener('click', () => {
  store.value = 'harbor';
  load('harbor');
});`;

const slotsExample: WebExample = {
  id: 'ixd14-slots', title: '時段：照規格做出載入中與空狀態',
  description: '「預約取書」的第一步。在預覽裡選「北岸店」：頁面向示意的伺服器查這家門市的時段，大約要等 1.2 秒；查的時候時段區標成更新中，狀態訊息說出正在查詢。北岸店這週沒有時段，所以查回來是空的：訊息說出為什麼空，下面有一個下一步「看港口店的時段」。按下去，港口店的三個時段出現。預覽下方列出頁面送出的每個請求。',
  files: { html: SLOTS_HTML, css: SLOTS_CSS, js: SLOTS_JS },
  setup: { api: [
    { path: '/api/stores/north/slots', body: [], delay: 1200 },
    { path: '/api/stores/harbor/slots', body: HARBOR_SLOTS, delay: 1200 },
  ] },
  observe: [
    { do: 'select', selector: '#store', value: 'north' },
    { check: 'attr', selector: '#slots', name: 'aria-busy', value: 'true', label: '選了北岸店：頁面向伺服器查時段，時段區標成更新中（`aria-busy="true"`）' },
    { check: 'text', selector: '#slot-status', text: '正在查詢北岸店的時段', match: 'includes', label: '狀態訊息說出正在做什麼：正在查詢北岸店的時段' },
    { do: 'wait', ms: 1200 },
    { check: 'text', selector: '#slot-status', text: '這週沒有可預約的時段', match: 'includes', label: '1.2 秒後查回來是空的：狀態訊息說出為什麼空（北岸店這週沒有可預約的時段）' },
    { do: 'click', selector: '#try-harbor' },
    { do: 'wait', ms: 1200 },
    { check: 'count', selector: 'input[name="slot"]', count: 3, label: '按「看港口店的時段」，再等一下，港口店的三個時段出現：空狀態的下一步真的有作用' },
  ],
};

// ---- stage 2: the contact details, the errors' look (intermediate panel) --------------------------------------------
const CONTACT = page('預約取書：聯絡資料', `    body { margin: 0; font-family: sans-serif; color: #1d2b42; background-color: #ffffff; }
    .flow { max-width: 420px; padding: 16px; }
    .progress { margin: 0 0 4px; font-size: 14px; color: #4a5568; }
    h1 { margin: 0 0 8px; font-size: 20px; }
    .lead { margin: 0 0 16px; font-size: 14px; color: #4a5568; }
    .field { margin: 0 0 20px; }
    label { display: block; margin: 0 0 4px; }
    label.req { color: #b3261e; }
    label.req::after { content: var(--req-mark); margin-left: 2px; }
    input { display: block; box-sizing: border-box; width: 100%; height: 40px; padding: 0 8px; border: 1px solid #6b7280; border-radius: 6px; background-color: #ffffff; color: #1d2b42; font: inherit; }
    input[aria-invalid="true"] { border: var(--error-width) solid var(--error-color); }
    .msg { margin: 0; font-size: 14px; line-height: 20px; color: var(--error-color); }
    .next { min-height: 44px; padding: 8px 20px; border: 0; border-radius: 6px; background-color: #1e5bb8; color: #ffffff; font: inherit; cursor: pointer; }
    .status { margin: 12px 0 0; font-size: 14px; }
    a:focus-visible, button:focus-visible, input:focus-visible { outline: 3px solid #174a96; outline-offset: 2px; }`, `  <main class="flow">
    <p class="progress">步驟 2／3</p>
    <h1>聯絡資料</h1>
    <p class="lead">門市會用這些資料通知你取書。標 ＊ 的欄位必須填寫。</p>
    <form id="contact" novalidate>
      <div class="field">
        <label class="req" for="name">姓名</label>
        <input id="name" name="name" autocomplete="name" value="林小島" aria-describedby="name-msg">
        <p class="msg" id="name-msg" hidden></p>
      </div>
      <div class="field">
        <label class="req" for="phone">手機</label>
        <input id="phone" name="phone" type="tel" autocomplete="tel" value="0912-34" aria-describedby="phone-msg">
        <p class="msg" id="phone-msg" hidden></p>
      </div>
      <div class="field">
        <label for="email">Email</label>
        <input id="email" name="email" type="email" autocomplete="email" aria-describedby="email-msg">
        <p class="msg" id="email-msg" hidden></p>
      </div>
      <button class="next" type="submit">下一步</button>
      <p class="status" id="form-status" role="status"></p>
    </form>
  </main>`, String.raw`    // 按「下一步」時檢查：姓名不能空白；手機要是 09 開頭的 10 個數字；Email 選填，有填才檢查格式。
    // 有錯的欄位標成 aria-invalid="true"，訊息說出原因與解法；焦點移到第一個有錯的欄位
    const RULES = [
      ['name', (v) => v === '' ? '還沒填姓名。請填取書人的姓名，取書時會核對。' : ''],
      ['phone', (v) => /^09[0-9]{8}$/.test(v) ? '' : '手機號碼要是 09 開頭的 10 個數字，中間不要加「-」，例如 0912345678。'],
      ['email', (v) => v === '' || /^[^@\s]+@[^@\s]+$/.test(v) ? '' : 'Email 的格式不對，請寫成 reader@example.com 這樣的格式。'],
    ];
    document.querySelector('#contact').addEventListener('submit', (event) => {
      event.preventDefault();
      let first = null;
      for (const [id, rule] of RULES) {
        const input = document.querySelector('#' + id);
        const message = rule(input.value.trim());
        const msg = document.querySelector('#' + id + '-msg');
        input.setAttribute('aria-invalid', String(message !== ''));
        msg.textContent = message;
        msg.hidden = message === '';
        if (message && !first) first = input;
      }
      document.querySelector('#form-status').textContent = first ? '' : '（示意）資料都填好了，下一步是確認預約。';
      if (first) first.focus();
    });`);

/** How a field is drawn (never its outline, which the focus the script moves may add). */
const FIELD_LOOK = ['border-top-width', 'border-top-style', 'border-top-color', 'background-color'];
/** How a label is drawn, its ＊ mark included; never its words. */
const LABEL_LOOK = ['color', 'font-weight', 'font-style', 'text-decoration-line', ':before', ':after', ':icons'];
const PHONE_INVALID = '按「下一步」之後，頁面的指令稿把手機標成有錯（`aria-invalid="true"`）';
const PHONE_FOCUS = '焦點移到第一個有錯的欄位：手機（本站簡化的規則：看哪個元素有焦點）';
const FIELD_DISTINCT = '有錯的手機和沒有錯的姓名，不只差在顏色（WCAG 1.4.1）';
const MSG_CONTRAST = '手機的錯誤訊息，文字達到 AA（WCAG 1.4.3）';
const MSG_NEAR = '錯誤訊息的上緣離手機欄位的上緣不超過 48px：緊貼在欄位下方（本課規範）';
const REQ_DISTINCT = '必填的手機和選填的 Email，標籤不只差在顏色（WCAG 1.4.1）';

const contactForm = designExercise({
  id: 'ixd14-x-form', title: '第二關　聯絡資料：必填與錯誤看得見',
  statement: '流程的第二步「聯絡資料」。頁面的行為已經照規格寫好：按「下一步」時檢查，有錯的欄位標成 `aria-invalid="true"`，訊息說出原因與解法、用 `aria-describedby` 連到欄位，焦點移到第一個有錯的欄位。預覽裡的手機只填了「0912-34」。缺的是看得見的部分：必填的「姓名」「手機」只是紅色的標籤，說明寫著「標 ＊ 的欄位必須填寫」，畫面上卻沒有 ＊；有錯的欄位只把邊框換成淡紅色，和沒有錯的欄位一樣細；錯誤訊息是淡紅色，而且在欄位下方 24px。用四個控制項修正：必填的記號（`--req-mark`）、有錯時邊框的粗細（`--error-width`）、錯誤的顏色（`--error-color`，邊框與訊息共用），以及訊息和欄位的距離。中級模式產生的 CSS 在每一條宣告上方註明它來自哪一個控制項，讀讀看控制項實際改了哪裡。',
  hints: [
    '必填：說明已經寫了 ＊，畫面上就要真的有 ＊。把紅色換成另一種紅，仍然只靠顏色。',
    '有錯的欄位要在顏色之外再差一點，例如邊框加粗到 2px。淡紅色 #f28b82 在白底上只有約 2.4:1，14px 的訊息要 4.5:1；深紅 #b3261e 約 6.5:1。',
    '訊息要緊貼它說的欄位：欄位高 40px，訊息的上緣離欄位的上緣不超過 48px，距離就要在 8px 以內，例如 4px。',
  ],
  explanation: '參考解答：必填加上 ＊，有錯時邊框 2px，錯誤的顏色 #b3261e，訊息和欄位的距離 4px。這一頁的四個問題都是「看得見」的問題，行為本來就對。必填只靠紅色、有錯只換邊框的顏色，看不清楚顏色差別的人，或在強光下看手機的人，就分不出哪幾格必填、哪一格有錯；加上 ＊ 與加粗的邊框，是不靠顏色的差別，這是 WCAG 1.4.1 量的事（A）。淡紅色的訊息讀不清楚，換成深紅之後達到 1.4.3 的 AA（A）。訊息在欄位下方 24px 時，離下一欄的標籤反而比較近，看起來像下一欄的說明；4px 讓它緊貼自己的欄位，這是本課沿用 IXD05 的規則（B）。其他合理的做法：必填標籤的紅色可以改回內文的顏色，只留 ＊，紅色留給錯誤，送出前畫面就不會像已經出錯；也可以改成只標選填的欄位，只要說明與畫面一致（這一頁的說明用 ＊，所以檢查看的是 ＊）。訊息裡「中間不要加 -」這條規則本身是否太嚴，檢查看不出來，第四關的測試會回答。檢查確認的是看得出差別、讀得清楚、位置夠近；讀者會不會注意到訊息、照著改好，要觀察才知道。',
  fixed: { html: CONTACT },
  design: {
    mode: 'intermediate',
    controls: [
      { id: 'req-mark', label: '必填標籤的記號（--req-mark）', target: { variable: '--req-mark' }, input: 'keyword', values: ['none', '"＊"'], names: ['不加記號', '加上 ＊'] },
      { id: 'error-width', label: '有錯時：邊框的粗細（--error-width）', target: { variable: '--error-width' }, input: 'scale', unit: 'px', values: [1, 2, 3] },
      { id: 'error-color', label: '錯誤的顏色：邊框與訊息（--error-color）', target: { variable: '--error-color' }, input: 'color' },
      { id: 'msg-gap', label: '錯誤訊息和欄位的距離', target: { selector: '.msg', property: 'margin-top' }, input: 'scale', unit: 'px', values: [0, 4, 8, 16, 24] },
    ],
    initial: { 'req-mark': 'none', 'error-width': 1, 'error-color': '#f28b82', 'msg-gap': 24 },
  },
  solution: { 'req-mark': '"＊"', 'error-width': 2, 'error-color': '#b3261e', 'msg-gap': 4 },
  steps: [
    { do: 'submit', selector: '#contact' },
    { check: 'attr', selector: '#phone', name: 'aria-invalid', value: 'true', label: PHONE_INVALID },
    { check: 'focus', selector: '#phone', label: PHONE_FOCUS },
    { check: 'distinct', category: 'A', selectors: ['#phone', '#name'], properties: FIELD_LOOK, nonColor: true, label: FIELD_DISTINCT },
    { check: 'contrast', category: 'A', selector: '#phone-msg', label: MSG_CONTRAST },
    { check: 'box', selector: '#phone-msg', measure: 'top', from: '#phone', value: 48, op: 'max', label: MSG_NEAR },
    { check: 'distinct', category: 'A', selectors: ['label[for="phone"]', 'label[for="email"]'], properties: LABEL_LOOK, nonColor: true, label: REQ_DISTINCT },
  ],
  mistakes: [
    { state: { 'req-mark': '"＊"', 'error-color': '#b3261e', 'msg-gap': 4 }, fails: FIELD_DISTINCT,
      why: '顏色換成清楚的深紅，有錯的手機卻和姓名一樣是 1px 的邊框，只差在顏色：看不清楚顏色差別的人，或把畫面調成灰階時，分不出哪一格有錯。把有錯時的邊框加粗。' },
    { state: { 'req-mark': '"＊"', 'error-width': 2, 'msg-gap': 4 }, fails: MSG_CONTRAST,
      why: '邊框加粗了，錯誤的顏色卻還是淡紅色 #f28b82：14px 的訊息在白底上只有約 2.4:1，原因與解法寫了，卻讀不清楚。' },
    { state: { 'error-width': 2, 'error-color': '#b3261e', 'msg-gap': 4 }, fails: REQ_DISTINCT,
      why: '錯誤的樣子都修好了，必填卻還是只靠紅色的標籤：說明寫著「標 ＊ 的欄位必須填寫」，畫面上沒有 ＊，看不清楚顏色差別的人分不出哪幾格必填。' },
    { state: { 'req-mark': '"＊"', 'error-width': 2, 'error-color': '#b3261e', 'msg-gap': 16 }, fails: MSG_NEAR,
      why: '訊息離欄位 16px：上緣離手機欄位的上緣 56px，和下一欄的標籤只隔 4px，看起來像 Email 的說明。讓訊息緊貼它說的那一格。' },
  ],
});

// ---- stage 3: the slot step's markup, keyboard and focus (advanced, W18c) -------------------------------------------
const slotStep = (slots: string, title: string) => `<main class="flow">
  <section id="step-1">
    <p class="progress">步驟 1／3</p>
    <h1>門市與時段</h1>
    <label class="field-label" for="store">取書門市</label>
    <select id="store">
      <option value="harbor" selected>港口店</option>
      <option value="north">北岸店</option>
    </select>
${slots}
    <p class="msg" id="slot-msg" hidden>請先選一個時段。</p>
    <button class="next" id="next" type="button">下一步</button>
  </section>
  <section id="step-2" hidden>
    <p class="progress">步驟 2／3</p>
    ${title}
    <p class="picked" id="picked"></p>
    <label class="req" for="name">姓名</label>
    <input id="name" name="name" autocomplete="name">
  </section>
</main>`;
const SLOT_TEXT = ['週六 14:00–15:00', '週六 15:00–16:00', '週日 11:00–12:00'];
const SLOT_VALUE = ['sat-14', 'sat-15', 'sun-11'];
const slotGroup = (open: string, title: string, close: string, item: (i: number) => string) =>
  [`    ${open}`, `      ${title}`, ...[0, 1, 2].map(i => `      ${item(i)}`), `    ${close}`].join('\n');
const radio = (i: number, extra = ' name="slot"') => `<label class="slot"><input type="radio"${extra} id="slot-${i + 1}" value="${SLOT_VALUE[i]}"> ${SLOT_TEXT[i]}</label>`;
const SPAN_SLOTS = slotGroup('<div class="slots" id="slots">', '<p class="group-title">選擇取書時段</p>', '</div>', i => `<span class="slot" id="slot-${i + 1}">${SLOT_TEXT[i]}</span>`);
const FIELDSET = ['<fieldset class="slots" id="slots">', '<legend class="group-title">選擇取書時段</legend>', '</fieldset>'] as const;
const RADIO_SLOTS = slotGroup(...FIELDSET, i => radio(i));
const TITLE_PLAIN = '<h1 id="contact-title">聯絡資料</h1>';
const TITLE_FOCUSABLE = '<h1 id="contact-title" tabindex="-1">聯絡資料</h1>';
const SLOT_CSS = String.raw`${BASE_CSS}
.field-label { display: block; margin: 0 0 4px; }
select, #name { display: block; box-sizing: border-box; width: 100%; height: 40px; padding: 0 8px; border: 1px solid #6b7280; border-radius: 6px; background-color: #ffffff; color: #1d2b42; font: inherit; }
.slots { margin: 16px 0 0; padding: 8px 12px 12px; border: 1px solid #d5dbe3; border-radius: 8px; }
.group-title { margin: 0 0 4px; padding: 0 4px; font-size: 16px; }
.slot { display: block; padding: 8px 0; cursor: pointer; }
.msg { margin: 4px 0 0; font-size: 14px; line-height: 20px; color: #b3261e; }
.next { display: block; min-height: 44px; margin: 16px 0 0; padding: 8px 20px; border: 0; border-radius: 6px; background-color: #1e5bb8; color: #ffffff; font: inherit; cursor: pointer; }
.picked { margin: 0 0 12px; font-size: 14px; color: #4a5568; }
/* 第二關的結果：必填的標籤帶著 ＊ */
label.req { display: block; margin: 0 0 4px; color: #b3261e; }
label.req::after { content: "＊"; margin-left: 2px; }
${FOCUS_CSS}`;
const SLOT_JS = String.raw`// 下一步：讀出被選的時段（name="slot" 的單選按鈕）。沒選：在下方說出來，焦點移到第一個時段。
// 選了：換到第二步，把焦點移到第二步的標題 #contact-title，讓用鍵盤與螢幕閱讀器的人從新步驟的開頭繼續
const store = document.querySelector('#store');
document.querySelector('#next').addEventListener('click', () => {
  const chosen = document.querySelector('input[name="slot"]:checked');
  const msg = document.querySelector('#slot-msg');
  if (!chosen) {
    msg.hidden = false;
    const first = document.querySelector('input[name="slot"]');
    if (first) first.focus();
    return;
  }
  msg.hidden = true;
  const label = chosen.closest('label');
  document.querySelector('#picked').textContent = '已選：' + store.options[store.selectedIndex].text + '，' + (label ? label.textContent.trim() : chosen.value) + '。';
  document.querySelector('#step-1').hidden = true;
  document.querySelector('#step-2').hidden = false;
  document.querySelector('#contact-title').focus();
});`;

const SLOT_TAB = '從頁面開頭按兩次 Tab：經過門市選單，焦點到第一個時段（本站簡化的規則：一組單選按鈕只停一站）';
const GROUP_NAME = '時段這一組的名稱是「選擇取書時段」（本站簡化的規則：fieldset 的名稱來自 legend）';
const SLOT_WIDTH = '鍵盤焦點在第一個時段上時，外框至少 2px（本課規範）';
const SLOT_CONTRAST = '第一個時段的焦點外框，和旁邊的背景至少 3:1（WCAG 1.4.11）';
const NEXT_FOCUS = '選好時段，在「下一步」按 Enter：換到第二步，焦點移到「聯絡資料」的標題（本站簡化的規則）';

const slotKeyboard: WebExercise = {
  id: 'ixd14-x-keyboard', title: '第三關　門市與時段：鍵盤走得通，焦點跟得上',
  statement: '流程的第一步「門市與時段」，用鍵盤走一遍會遇到三個問題，都出在 HTML。三個時段是 `<span>`：看起來像選項，Tab 卻到不了，頁面的指令稿也讀不到選了哪一個（它讀的是 `name="slot"` 的單選按鈕）。「選擇取書時段」是一段普通的 `<p>`，這一組沒有名稱。按「下一步」之後，指令稿打開第二步，並把焦點移到第二步的標題 `#contact-title`；可是這個標題不能接收焦點，焦點就留在已經藏起來的「下一步」上。請修改 HTML 片段：時段換成原生的單選按鈕並包在 `<fieldset>` 裡，用 `<legend>` 說出這一組是什麼，再讓第二步的標題可以接收指令稿移過去的焦點。頁面的樣式與指令稿是固定的檔案，請保留 `id="slots"`、`id="slot-1"` 到 `id="slot-3"`、`id="next"` 與 `id="contact-title"`。第二步的「姓名」已經帶著第二關的 ＊。',
  hints: [
    '每個時段寫成 `<label class="slot"><input type="radio" name="slot" id="slot-1" value="sat-14"> 週六 14:00–15:00</label>`：三個都用同一個 `name`，瀏覽器才知道它們是一組。',
    '把外層的 `<div class="slots" id="slots">` 換成 `<fieldset class="slots" id="slots">`，標題換成 `<legend class="group-title">選擇取書時段</legend>`。',
    '第二步的標題寫成 `<h1 id="contact-title" tabindex="-1">聯絡資料</h1>`：`tabindex="-1"` 讓指令稿移得過去，又不會多出一個 Tab 的站；不要用 `tabindex="0"`。',
  ],
  explanation: '參考解答：三個時段是同一個 `name="slot"` 的 `<input type="radio">`，各自包在 `<label>` 裡；外層是 `<fieldset id="slots">`，`<legend>` 寫「選擇取書時段」；第二步的標題加上 `tabindex="-1"`。原生的單選按鈕帶來 IXD09 談過的鍵盤行為：Tab 進入這一組只停一站，組內用方向鍵換選項，空白鍵選取；`<label>` 給每個時段名稱，`<legend>` 給這一組名稱，螢幕閱讀器走進這一組時，有機會先聽到「選擇取書時段」。換步驟時移動焦點，是焦點管理（focus management）：畫面的內容整個換掉，焦點如果留在被藏起來的按鈕上，用鍵盤的人下一次按 Tab 不知道會從哪裡開始，用螢幕閱讀器的人也聽不到已經到了新的一步；移到新步驟的標題，兩種讀者都從開頭繼續。其他合理的做法：焦點也可以移到第二步的第一個欄位，省一次 Tab，代價是越過了標題；這一組也可以用 `role="radiogroup"` 加上 `aria-label`，但原生的 `<fieldset>` 已經做到，不必另外用 ARIA。檢查依本站簡化的規則推出名稱與焦點，也沒有模擬方向鍵；實際的念法與方向鍵的行為，要用鍵盤與螢幕閱讀器試。',
  fixed: { css: SLOT_CSS, js: SLOT_JS },
  starter: { html: slotStep(SPAN_SLOTS, TITLE_PLAIN) },
  solution: { html: slotStep(RADIO_SLOTS, TITLE_FOCUSABLE) },
  steps: [
    { do: 'tab' },
    { do: 'tab' },
    { check: 'focus', selector: '#slot-1', label: SLOT_TAB },
    { check: 'name', selector: '#slots', text: '選擇取書時段', label: GROUP_NAME },
    { do: 'state', selector: '#slot-1', state: 'focus-visible' },
    { check: 'scale', category: 'B', selector: '#slot-1', properties: ['outline-width'], min: 2, label: SLOT_WIDTH },
    { check: 'contrast', category: 'A', selector: '#slot-1', part: 'outline', label: SLOT_CONTRAST },
    { do: 'state', selector: '#slot-1', state: 'focus-visible', on: false },
    { do: 'check', selector: '#slot-2', checked: true },
    { do: 'key', selector: '#next', key: 'Enter' },
    { check: 'focus', selector: '#contact-title', label: NEXT_FOCUS },
  ],
  mistakes: [
    { files: { html: slotStep(slotGroup(...FIELDSET, i => `<span class="slot" id="slot-${i + 1}" role="radio" aria-checked="false">${SLOT_TEXT[i]}</span>`), TITLE_FOCUSABLE) }, fails: SLOT_TAB,
      why: '`<span>` 加上 `role="radio"`，角色有了，Tab 卻還是到不了，按空白鍵也選不到；選了哪一個、一組只停一站，都要自己再寫指令稿補。換成原生的 `<input type="radio">`，這些都內建。' },
    { files: { html: slotStep(slotGroup('<div class="slots" id="slots">', '<p class="group-title">選擇取書時段</p>', '</div>', i => radio(i)), TITLE_FOCUSABLE) }, fails: GROUP_NAME,
      why: '時段換成單選按鈕了，外層卻還是 `<div>`，「選擇取書時段」只是一段普通的文字：每個時段有自己的名稱，這一組卻沒有，螢幕閱讀器走進來時，聽不到這三個選項在問什麼。用 `<fieldset>` 與 `<legend>`。' },
    { files: { html: slotStep(RADIO_SLOTS, TITLE_PLAIN) }, fails: NEXT_FOCUS,
      why: '標題沒有 `tabindex="-1"`，指令稿的 `focus()` 對它沒有作用：第二步打開了，焦點卻留在已經藏起來的「下一步」上，下一次按 Tab 不知道會從哪裡開始。' },
    { files: { html: slotStep(slotGroup(...FIELDSET, i => radio(i, '')), TITLE_FOCUSABLE) }, fails: NEXT_FOCUS,
      why: '三個單選按鈕都沒有 `name`：它們不是一組，可以同時選好幾個，Tab 也會一個一個停；頁面的指令稿用 `name="slot"` 找選了哪一個，找不到，就停在「請先選一個時段」。' },
  ],
  design: { mode: 'advanced', edit: 'html' },
  states: [{ selector: '#slot-1', label: '第一個時段' }],
};

// ---- stage 5's example: 我的預約, a reschedule the server refuses (W1, W2, W3) -----------------------------------------
const RESCHEDULE_HTML = String.raw`<main class="flow">
  <h1>我的預約</h1>
  <dl class="summary">
    <div><dt>書</dt><dd>《燈塔看守人》</dd></div>
    <div><dt>目前的時段</dt><dd>港口店，週六 14:00–15:00</dd></div>
    <div><dt>改成</dt><dd>港口店，週日 11:00–12:00</dd></div>
  </dl>
  <button class="confirm" id="change" type="button">確認改期</button>
  <p class="msg" id="change-msg" role="status"></p>
</main>`;
const SUMMARY_CSS = String.raw`.summary { margin: 0 0 16px; padding: 12px 16px; border: 1px solid #d5dbe3; border-radius: 8px; background-color: #f4f6f9; }
.summary div { display: flex; gap: 12px; padding: 4px 0; }
.summary dt { min-width: 6em; color: #4a5568; }
.summary dd { margin: 0; }
.msg { min-height: 24px; margin: 12px 0 0; font-size: 14px; line-height: 24px; color: #4a5568; }`;
const CONFIRM_RULES = String.raw`.confirm { min-height: 44px; padding: 8px 20px; border: 0; border-radius: 6px; background-color: #1e5bb8; color: #ffffff; font: inherit; cursor: pointer; }
.confirm[aria-disabled="true"] { background-color: #4a5568; cursor: progress; }`;
const RESCHEDULE_CSS = `${BASE_CSS}\n${SUMMARY_CSS}\n${CONFIRM_RULES}\n${FOCUS_CSS}`;
const RESCHEDULE_JS = String.raw`// 確認改期：送出中把按鈕標成 aria-disabled、忽略再按；結果寫進狀態訊息。失敗時焦點留在原處，原本的預約保留
const change = document.querySelector('#change');
const msg = document.querySelector('#change-msg');
let sending = false;
change.addEventListener('click', async () => {
  if (sending) return;
  sending = true;
  change.setAttribute('aria-disabled', 'true');
  change.textContent = '確認中…';
  msg.textContent = '正在向港口店確認週日 11:00 的時段，請稍候。';
  try {
    const response = await fetch('/api/reservations/A-0427', { method: 'PATCH', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ slot: 'sun-11' }) });
    if (response.status === 409) msg.textContent = '週日 11:00 剛被預約走了，改期沒有完成。你原本的週六 14:00 仍然保留，可以改選其他時段。';
    else if (!response.ok) throw new Error('HTTP ' + response.status);
    else msg.textContent = '改期完成：港口店，週日 11:00–12:00。';
  } catch (error) {
    msg.textContent = '改期沒有送出，可能是網路斷了。你原本的時段仍然保留，請再試一次。';
  } finally {
    sending = false;
    change.removeAttribute('aria-disabled');
    change.textContent = '確認改期';
  }
});`;

const rescheduleExample: WebExample = {
  id: 'ixd14-reschedule', title: '我的預約：改期時，時段剛被預約走',
  description: '「我的預約」要把週六 14:00 改成週日 11:00。按「確認改期」：送出中，按鈕標成 aria-disabled="true"、文字換成「確認中…」，再按也不會送出第二次；狀態訊息說出正在確認。這個示意的伺服器回答 409（時段已滿）：訊息說出週日 11:00 剛被預約走，也說出原本的時段仍然保留，按鈕恢復可以按，焦點一直留在它上面。',
  files: { html: RESCHEDULE_HTML, css: RESCHEDULE_CSS, js: RESCHEDULE_JS },
  setup: { api: [{ method: 'PATCH', path: '/api/reservations/A-0427', status: 409, body: { error: 'slot-taken' }, delay: 1000 }] },
  observe: [
    { do: 'click', selector: '#change' },
    { check: 'attr', selector: '#change', name: 'aria-disabled', value: 'true', label: '按下「確認改期」：送出中，按鈕標成 `aria-disabled="true"`，仍然留在原處' },
    { do: 'click', selector: '#change' },
    { check: 'request', path: '/api/reservations/A-0427', method: 'PATCH', count: 1, label: '在等待中又按了一次，頁面仍然只送出一次改期' },
    { do: 'wait', ms: 1000 },
    { check: 'text', selector: '#change-msg', text: '剛被預約走', match: 'includes', label: '伺服器回答時段已滿（409）：狀態訊息說出週日 11:00 剛被預約走' },
    { check: 'text', selector: '#change-msg', text: '仍然保留', match: 'includes', label: '訊息也說出原本的時段仍然保留：資料沒有受影響' },
    { check: 'attr', selector: '#change', name: 'aria-disabled', match: 'absent', label: '按鈕恢復可以按（拿掉了 `aria-disabled`），可以改選別的時段再試' },
  ],
};

// ---- stage 5: the confirmation step, built against the requirements (challenge) ------------------------------------
const confirmStep = (actions: string, result: string) => `<main class="flow">
  <section id="step-3">
    <p class="progress">步驟 3／3</p>
    <h1>確認預約</h1>
    <dl class="summary">
      <div><dt>書</dt><dd>《燈塔看守人》</dd></div>
      <div><dt>門市與時段</dt><dd>港口店，週六 14:00–15:00</dd></div>
      <div><dt>取書人</dt><dd>林小島，0912-345-678</dd></div>
    </dl>
    <button class="back" id="back" type="button">回上一步修改</button>
${actions}
  </section>
${result}
</main>`;
const ACTIONS_TODO = '    <!-- 需求 1、3：「確認預約」按鈕與狀態訊息寫在這裡 -->';
const RESULT_TODO = '  <!-- 需求 6：預約結果的區塊寫在這裡 -->';
const actions = (button: string, msg: string) => `    ${button}\n    ${msg}`;
const BUTTON = '<button class="confirm" id="confirm" type="button">確認預約</button>';
const MSG = '<p class="msg" id="msg" role="status"></p>';
const result = (title: string) => `  <section class="result" id="result" aria-labelledby="result-title" hidden>
    ${title}
    <p>到港口店取書時，請出示取書編號；我們也會用簡訊通知你。</p>
  </section>`;
const RESULT_TITLE = '<h2 id="result-title" tabindex="-1">預約結果</h2>';
const CONFIRM_DONE = confirmStep(actions(BUTTON, MSG), result(RESULT_TITLE));
const STEP_CSS = String.raw`${BASE_CSS}
h2 { margin: 0 0 8px; font-size: 18px; }
${SUMMARY_CSS}
.back { min-height: 44px; margin: 0 8px 0 0; padding: 8px 16px; border: 1px solid #1e5bb8; border-radius: 6px; background-color: #ffffff; color: #1e5bb8; font: inherit; cursor: pointer; }
.result { margin: 16px 0 0; padding: 12px 16px; border: 2px solid #2e7d32; border-radius: 8px; }
.result p { margin: 0; }
${FOCUS_CSS}`;
const STEP_CSS_TODO = `${STEP_CSS}\n/* 需求 2：「確認預約」（.confirm）的樣式寫在這裡 */\n`;
const STEP_CSS_DONE = `${STEP_CSS}\n${CONFIRM_RULES}\n`;
const CONFIRM_JS = String.raw`// 確認預約：按下後向伺服器確認時段。送出中把按鈕標成 aria-disabled、文字換成「確認中…」，再按會被忽略，
// 狀態訊息說出正在做什麼。成功：收起兩個按鈕，打開結果區塊，焦點移到結果的標題。時段已滿或沒有送出：說出原因與下一步，資料保留。
// 指令稿只靠 id 找元素（#confirm、#back、#msg、#result、#result-title），找不到的就略過
const confirmButton = document.querySelector('#confirm');
const back = document.querySelector('#back');
const msg = document.querySelector('#msg');
const result = document.querySelector('#result');
const resultTitle = document.querySelector('#result-title');
let sending = false;
function say(text) { if (msg) msg.textContent = text; }
function ready() {
  sending = false;
  confirmButton.removeAttribute('aria-disabled');
  confirmButton.textContent = '確認預約';
}
async function reserve() {
  if (sending) return;
  sending = true;
  confirmButton.setAttribute('aria-disabled', 'true');
  confirmButton.textContent = '確認中…';
  say('正在向港口店確認週六 14:00 的時段，請稍候。');
  try {
    const response = await fetch('/api/reservations', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ book: 'lighthouse-keeper', store: 'harbor', slot: 'sat-14' }) });
    if (response.status === 409) {
      say('這個時段剛被預約走了。你填的資料都還在，請按「回上一步修改」選另一個時段。');
      ready();
      return;
    }
    if (!response.ok) throw new Error('HTTP ' + response.status);
    const booked = await response.json();
    confirmButton.hidden = true;
    if (back) back.hidden = true;
    say('');
    if (result) result.hidden = false;
    if (resultTitle) {
      resultTitle.textContent = '預約完成：取書編號 ' + booked.code;
      resultTitle.focus();
    }
  } catch (error) {
    say('預約沒有送出，可能是網路斷了。你填的資料都還在，請再按一次「確認預約」。');
    ready();
  }
}
if (confirmButton) confirmButton.addEventListener('click', reserve);`;

const CONFIRM_ROLE = '「確認預約」的角色是 button：原生的 `<button>`（本站簡化的規則，不是螢幕閱讀器的輸出）';
const CONFIRM_SIZE = '「確認預約」至少 44px 高（本課規範，沿用 IXD10 的觸控目標）';
const MSG_ROLE = '狀態訊息的角色是 status，一開始就在頁面上（本站簡化的規則；有沒有被念出來，檢查不到）';
const CONFIRM_OUTLINE = '鍵盤焦點在「確認預約」上時，外框和旁邊的背景至少 3:1（WCAG 1.4.11）';
const ONE_REQUEST = '在等待中連按兩次「確認預約」，頁面只送出一次預約';
const RESULT_FOCUS = '伺服器回答之後，結果出現，焦點移到結果的標題（本站簡化的規則）';

const confirmChallenge: WebExercise = {
  id: 'ixd14-x-confirm', title: '第五關　依互動需求完成確認步驟',
  statement: '依互動需求，自己完成「預約取書」的確認步驟。起始的 HTML 片段只有預約的摘要與「回上一步修改」，兩段註解標出了要寫的位置；`style.css` 有頁面其他部分的樣式。頁面的指令稿是固定的，你不寫指令稿：它用 `id` 找到你寫的元素，按下 `#confirm` 之後送出預約，送出中把按鈕標成 `aria-disabled="true"`、忽略再按，並在 `#msg` 寫出正在做什麼；成功時收起兩個按鈕、打開 `#result`，把焦點移到 `#result-title`。需求：1. 「確認預約」是原生的按鈕，`id="confirm"`，放在「回上一步修改」後面。2. 這個按鈕至少 44px 高（本課規範），在 `style.css` 寫出 `.confirm` 的樣式。3. 狀態訊息 `<p id="msg" role="status">` 一開始就在頁面上，內容是空的，放在按鈕後面。4. 鍵盤焦點看得見：外框和背景至少 3:1；頁面已經有一條共用的焦點樣式，不要把它關掉。5. 送出中再按，不會送出第二筆（由指令稿負責，檢查會連按兩次）。6. 結果區塊 `<section id="result">` 放在確認步驟的後面，一開始藏起來（`hidden`）；它的標題 `id="result-title"` 要能接收指令稿移過去的焦點。',
  hints: [
    '按鈕寫成 `<button class="confirm" id="confirm" type="button">確認預約</button>`；在 `style.css` 寫 `.confirm { min-height: 44px; … }`，再加上底色與文字顏色，例如深藍底 #1e5bb8、白字。',
    '狀態訊息用 `role="status"`，不要用 `role="alert"`：「正在確認」是可以等一下再說的消息。結果的標題寫成 `<h2 id="result-title" tabindex="-1">預約結果</h2>`，`tabindex="-1"` 讓指令稿移得過去，又不會多出一個 Tab 的站。',
    '頁面共用的 `button:focus-visible` 已經畫出 3px 的深藍外框，原生按鈕自然就有；只要不在 `.confirm` 的規則裡把 `outline` 關掉。',
  ],
  explanation: '參考解答：在「回上一步修改」後面加上 `<button class="confirm" id="confirm" type="button">確認預約</button>` 與 `<p class="msg" id="msg" role="status"></p>`；在確認步驟後面加上 `<section class="result" id="result" aria-labelledby="result-title" hidden>`，裡面是 `<h2 id="result-title" tabindex="-1">預約結果</h2>` 與取書的說明；`style.css` 寫出 `.confirm`：`min-height: 44px`、深藍底白字，送出中（`[aria-disabled="true"]`）換成灰底。每一條需求都來自前面的關卡：原生按鈕讓鍵盤與輔助科技都認得它，Enter 與空白鍵都按得下去（第三關）；44px 是本課沿用 IXD10 的觸控目標；狀態訊息先放在頁面上，送出中「正在確認」的文字比較有機會被念出來（IXD06）；連按兩次只送一次，修的是第一輪三位測試者的重複預約；成功時焦點移到結果，修的是 P2 與 P4 找不到結果（第四關）。頁面共用的焦點樣式讓原生按鈕不必另外寫外框；自己把 `outline` 關掉，鍵盤焦點就看不見了。其他合理的做法：成功時也可以把整個確認步驟換成結果頁，焦點移到結果頁的標題；狀態訊息可以改用原生的 `<output>`，它的角色也是 status。檢查確認的是角色、高度、外框的對比、請求的次數與焦點的位置，這些是必要條件；螢幕閱讀器實際念了什麼、讀者有沒有注意到結果，仍要用輔助科技實際走一遍，並在第二輪找真的使用者測試。',
  fixed: { js: CONFIRM_JS },
  starter: { html: confirmStep(ACTIONS_TODO, RESULT_TODO), css: STEP_CSS_TODO },
  solution: { html: CONFIRM_DONE, css: STEP_CSS_DONE },
  setup: { api: [{ method: 'POST', path: '/api/reservations', status: 201, body: { code: 'A-0427' }, delay: 1200 }] },
  steps: [
    { check: 'role', selector: '#confirm', role: 'button', label: CONFIRM_ROLE },
    { check: 'scale', category: 'B', selector: '#confirm', properties: [':height'], min: 44, label: CONFIRM_SIZE },
    { check: 'role', selector: '#msg', role: 'status', label: MSG_ROLE },
    { do: 'state', selector: '#confirm', state: 'focus-visible' },
    { check: 'contrast', category: 'A', selector: '#confirm', part: 'outline', label: CONFIRM_OUTLINE },
    { do: 'state', selector: '#confirm', state: 'focus-visible', on: false },
    { do: 'click', selector: '#confirm' },
    { do: 'click', selector: '#confirm' },
    { check: 'request', path: '/api/reservations', method: 'POST', count: 1, label: ONE_REQUEST },
    { do: 'wait', ms: 1200 },
    { check: 'focus', selector: '#result-title', label: RESULT_FOCUS },
  ],
  mistakes: [
    { files: { html: confirmStep(actions('<div class="confirm" id="confirm">確認預約</div>', MSG), result(RESULT_TITLE)), css: STEP_CSS_DONE }, fails: CONFIRM_ROLE,
      why: '用 `<div>` 做「確認預約」：滑鼠按得到，看起來也像按鈕，但它不是按鈕，Tab 到不了，Enter 與空白鍵也按不下去，螢幕閱讀器也不會說它是按鈕。用原生的 `<button>`。' },
    { files: { html: CONFIRM_DONE, css: `${STEP_CSS}\n.confirm { padding: 4px 12px; border: 0; border-radius: 6px; background-color: #1e5bb8; color: #ffffff; font: inherit; cursor: pointer; }\n` }, fails: CONFIRM_SIZE,
      why: '按鈕的上下內距只有 4px，整個按鈕不到 30px 高：這是流程裡最重要的一個按鈕，在手機上卻比旁邊的「回上一步修改」還小，容易按偏。設定 `min-height: 44px`。' },
    { files: { html: confirmStep(actions(BUTTON, '<p class="msg" id="msg" role="alert"></p>'), result(RESULT_TITLE)), css: STEP_CSS_DONE }, fails: MSG_ROLE,
      why: '`role="alert"` 也是即時區域，但它會打斷螢幕閱讀器正在念的內容，適合需要立刻處理的錯誤。「正在確認」是可以等一下再說的消息，用禮貌的 `role="status"`。' },
    { files: { html: confirmStep(actions(BUTTON, MSG), result('<h2 id="result-title">預約結果</h2>')), css: STEP_CSS_DONE }, fails: RESULT_FOCUS,
      why: '結果的標題沒有 `tabindex="-1"`，指令稿的 `focus()` 對它沒有作用：預約完成了，焦點卻留在已經收起來的按鈕上，P2 與 P4 在第一輪遇到的問題又回來了。' },
    { files: { html: CONFIRM_DONE, css: `${STEP_CSS_DONE}.confirm:focus-visible { outline: none; }\n` }, fails: CONFIRM_OUTLINE,
      why: '覺得按下時出現的外框不好看，就把 `.confirm:focus-visible` 的 `outline` 關掉：滑鼠使用者不會注意，用鍵盤的人卻看不出焦點停在哪裡。保留頁面共用的焦點樣式。' },
  ],
  design: { mode: 'challenge' },
  states: [{ selector: '#confirm', label: '確認預約' }],
};

// ---- case analysis --------------------------------------------------------------------------------------------------
/** CA1: the five parts of the flow, one fact card each; the spec matrix is filled from them. */
const specScenario: CaseScenario = {
  id: 'ixd14-spec', title: '「預約取書」的五個部分',
  description: '島嶼書店的設計小組要替「預約取書」寫互動規格。他們先把流程拆成五個部分，每個部分寫一張便條，記下它的資料從哪裡來、要不要等、可能發生什麼，以及小組已經做的決定。便條上的事實是示意的。',
  cards: [
    { id: 'p-store', text: '門市清單：島嶼書店有五家門市，清單和頁面一起送來，不必另外等，也不會是空的。' },
    { id: 'p-slot', text: '時段：選了門市之後，頁面才向伺服器查這家門市七天內的空時段，通常要等 1 到 2 秒；查詢可能因為網路而失敗；有的門市這週已經沒有空時段。' },
    { id: 'p-contact', text: '聯絡資料：姓名與手機必填，Email 選填，按「下一步」時才檢查。小組決定「下一步」一直可以按，不預先停用：按下去之後，再說出哪一欄要改。' },
    { id: 'p-confirm', text: '確認預約按鈕：按下之後，伺服器要再確認一次時段還在，大約要 1 秒；這段時間裡再按一次，會送出第二筆預約。' },
    { id: 'p-result', text: '預約結果：成功時給一個取書編號；時段剛好被別人預約走時，伺服器回答「時段已滿」，讀者填好的資料要留著。' },
  ],
};
const SPEC: Record<string, string> = {
  'slot|loading': 'x', 'slot|empty': 'x', 'slot|error': 'x', 'contact|error': 'x', 'confirm|loading': 'x', 'confirm|disabled': 'x', 'result|error': 'x',
};
const without = (answer: Record<string, string>, ...keys: string[]) => Object.fromEntries(Object.entries(answer).filter(([k]) => !keys.includes(k)));
const SPEC_ROWS = [
  { id: 'store', label: '門市清單' }, { id: 'slot', label: '時段' }, { id: 'contact', label: '聯絡資料' },
  { id: 'confirm', label: '確認預約按鈕' }, { id: 'result', label: '預約結果' },
];
const SPEC_COLUMNS = [{ id: 'loading', label: '載入中' }, { id: 'empty', label: '空狀態' }, { id: 'error', label: '錯誤' }, { id: 'disabled', label: '停用' }];
const EVERY_CELL = Object.fromEntries(SPEC_ROWS.flatMap(r => SPEC_COLUMNS.map(c => [`${r.id}|${c.id}`, 'x'])));
// The rules are listed above the board before the first check, so their labels point at the notes and never name a state.
// Each part's states are one count, so a check names the part only.
const MUST: [string, string[]][] = [['slot', ['loading', 'empty', 'error']], ['contact', ['error']], ['confirm', ['disabled']], ['result', ['error']]];
const MUST_LABEL = '便條寫到會發生的狀況（要等、沒有、失敗、填錯、不能再按），都標出了對應的狀態';
const MUST_NOT: [string, string][] = [['store', 'loading'], ['store', 'empty'], ['contact', 'disabled']];
const MUST_NOT_LABEL = '便條說不會發生的狀況，和小組決定不做的，都沒有標';

const specExercise: CaseExercise = {
  id: 'ixd14-x-spec', kind: 'matrix', scenario: 'ixd14-spec', title: '第一關　互動規格：部分 × 狀態',
  statement: '依「預約取書」的五張便條，填出互動規格的矩陣：這個部分會進入這個狀態，就在那一格打 ✓。四種狀態是：載入中（正在等伺服器回答）、空狀態（等到了，但什麼都沒有）、錯誤（失敗了，或填的內容不合規則）、停用（暫時不能按）。每一格都從便條上的事實或小組的決定推出來，不是越多越好；便條沒有說到的格子可以有不同的合理寫法，檢查只看下面列出的規則。',
  rows: SPEC_ROWS,
  columns: SPEC_COLUMNS,
  values: [{ id: 'x', label: '✓' }],
  rules: [
    { rule: 'count', label: '每一種狀態，至少有一個部分會用到', per: 'column', value: 'x', min: 1 },
    ...MUST.map(([row, states]) => ({ rule: 'count' as const, label: MUST_LABEL, per: 'row' as const, value: 'x', min: states.length, lines: [row], of: states })),
    ...MUST_NOT.map(([row, column]) => ({ rule: 'cell' as const, label: MUST_NOT_LABEL, row, column, value: 'x', must: false })),
  ],
  reference: SPEC,
  hints: [
    '先看每張便條的動詞：要「向伺服器查」的，有載入中；查回來可能「沒有」的，有空狀態；可能「失敗」或「填錯」的，有錯誤。',
    '停用要小心：有一張便條說「再按一次」會出事，另一張寫著小組不停用的決定。',
  ],
  explanation: '參考規格：時段有載入中、空狀態與錯誤；聯絡資料有錯誤；確認預約按鈕有停用，也可以加上載入中（按鈕上寫「確認中…」）；預約結果有錯誤；門市清單只有平常的樣子。每一格都對應一個事實或一個決定：時段要向伺服器查、可能沒有、可能失敗；聯絡資料可能填錯；送出中再按會多一筆預約；時段可能剛被預約走。門市清單和頁面一起送來、固定五家，替它設計載入中與空狀態，只會多出永遠用不到、卻要做也要測的樣子。「下一步」不停用是小組的決定，寫進規格，別人才知道它是刻意的。其他合理的寫法：預約結果在網路斷線時拿不到任何回答，有些小組會另外寫一個「沒有回應」的狀態；聯絡資料如果要向伺服器查手機是否已經註冊，也會多出載入中。規格寫完，每一個打勾的格子都要畫出它的樣子、寫出它的文字，並在測試時走到它。',
  mistakes: [
    { answer: without(SPEC, 'slot|empty'), rule: 'matrix.count', why: '只想到查詢要等，忘了查回來可能是空的：北岸店這週沒有時段時，時段區一片空白，讀者分不出是還在查、真的沒有，還是壞了。' },
    { answer: EVERY_CELL, rule: 'matrix.cell', why: '每一格都打勾，覺得狀態越多越保險：門市清單和頁面一起送來、固定五家，替它設計載入中與空狀態，只會多出永遠用不到、卻要做也要測的樣子；「下一步」也被停用了。' },
    { answer: { ...SPEC, 'contact|disabled': 'x' }, rule: 'matrix.cell', why: '把「下一步」設成填完才能按：小組已經決定不預先停用。停用的按鈕說不出還缺什麼，`disabled` 的按鈕也不在 Tab 的順序裡。' },
    { answer: without(SPEC, 'confirm|disabled'), rule: 'matrix.count', why: '確認按鈕只標了載入中：送出中如果還能再按，等待的那一秒裡多按一次，就多一筆預約。' },
  ],
};

/** CA1 with CA2: the first test round's observations, sorted with this lesson's decision table (a teaching model, C). */
const roundScenario: CaseScenario = {
  id: 'ixd14-round1', title: '第一輪測試：九條觀察與本課的決策表',
  description: '第一輪測試用的是前三關完成後的原型，確認步驟還是草稿：按下「確認預約」之後，畫面一秒多沒有變化，結果才出現在下方。五位測試者（P1～P5）各自做同一個任務：「替自己預約週六下午在港口店取《燈塔看守人》」；P2 平常只用鍵盤，P4 平常用螢幕閱讀器。主持人只念任務、不示範，另一位同事記下看到的行為與原話。下面是紀錄裡的九條觀察（順序打亂），以及小組用來決定這一輪修哪些的決策表。紀錄是示意的。',
  cards: [
    { id: 'o-double', text: 'P1、P3、P5 按「確認預約」之後，畫面一秒多沒有變化，又按了一次；後台收到兩筆一樣的預約。' },
    { id: 'o-silent', text: 'P4 按「確認預約」之後，螢幕閱讀器沒有念出任何結果。P4 問主持人：「成功了嗎？」自己沒有辦法確定。' },
    { id: 'o-focus', text: 'P2 與 P4 送出之後，焦點留在「確認預約」上；兩人都按了很多次 Tab，才找到下方的結果。' },
    { id: 'o-phone', text: 'P1 與 P3 把手機填成 0912-345-678，被說「中間不要加 -」，改成 0912345678 才過。' },
    { id: 'o-empty', text: 'P3 先選了北岸店，看到「北岸店這週沒有可預約的時段」，按「看港口店的時段」改選港口店，繼續往下做。' },
    { id: 'o-wrong-day', text: 'P1 選成了週日的時段，到確認步驟看到摘要才發現，按「回上一步修改」改好。' },
    { id: 'o-store-wait', text: 'P5 選了門市之後，在時段查詢的一秒多裡又點了一次門市選單，以為剛才沒有選到。' },
    { id: 'o-font', text: 'P5 說「下一步」的字可以再大一點，但沒有按錯，也沒有停下來。' },
    { id: 'o-optional', text: 'P2 問：「Email 一定要填嗎？」看到標籤沒有 ＊，就跳過了。' },
  ],
  decisionTables: [{
    id: 'triage', title: '這一輪修哪些（本課的決策表）',
    conditions: [
      { id: 'impact', label: '對任務的影響', values: ['擋住任務或造成錯誤', '拖慢任務', '沒有影響任務'] },
      { id: 'reach', label: '遇到的人', values: ['兩位以上', '一位'] },
    ],
    actions: [{ id: 'now', label: '這一輪就修' }, { id: 'next', label: '列入下一輪' }, { id: 'watch', label: '記下來，下一輪再看' }],
    rules: [
      { id: 'R1', when: { impact: '擋住任務或造成錯誤' }, then: ['now'] },
      { id: 'R2', when: { impact: '拖慢任務', reach: '兩位以上' }, then: ['now'] },
      { id: 'R3', when: { impact: '拖慢任務', reach: '一位' }, then: ['next'] },
      { id: 'R4', when: { impact: '沒有影響任務' }, then: ['watch'] },
    ],
  }],
};
const TRIAGE: Record<string, string> = {
  'o-double': 'now', 'o-silent': 'now', 'o-focus': 'now', 'o-phone': 'now',
  'o-wrong-day': 'next', 'o-store-wait': 'next',
  'o-empty': 'watch', 'o-font': 'watch', 'o-optional': 'watch',
};

const triageExercise: CaseExercise = {
  id: 'ixd14-x-triage', kind: 'classify', scenario: 'ixd14-round1', title: '第四關　第一輪的發現：這一輪修哪些',
  statement: '依本課的決策表，把第一輪的九條觀察歸到三類：這一輪就修、列入下一輪、記下來下一輪再看。每一條先判斷它對任務的影響（擋住任務或造成錯誤、拖慢任務、沒有影響任務）與遇到的人數，再查表。',
  items: ['o-empty', 'o-double', 'o-font', 'o-phone', 'o-wrong-day', 'o-silent', 'o-optional', 'o-store-wait', 'o-focus'],
  categories: [{ id: 'now', label: '這一輪就修' }, { id: 'next', label: '列入下一輪' }, { id: 'watch', label: '記下來，下一輪再看' }],
  answer: TRIAGE,
  accept: { 'o-wrong-day': ['watch'], 'o-optional': ['next'] },
  hints: [
    '每一條先問兩件事：它擋住了任務或造成錯誤、只是拖慢了，還是沒有影響？有幾位遇到？再查決策表。',
    '「擋住任務或造成錯誤」那一列不看人數；只有「拖慢任務」才分兩位以上與一位。測試者說出的意見，和他實際做了什麼，要分開看。',
  ],
  explanation: '依本課的決策表，這一輪就修的四條：重複預約造成錯誤，P4 聽不到結果被擋住，這兩條都不看人數；焦點留在按鈕上、手機格式被拒，各有兩位被拖慢。列入下一輪的兩條：選錯週日、時段查詢時又點了一次門市，各只拖慢了一位。記下來的三條：空狀態讓 P3 順利改選，是規格做對的地方，下一輪照樣測，確認沒有被改壞；字可以再大與 Email 要不要填，是一句意見或疑問，任務沒有受影響。這一輪就修的前三條，正是第五關確認步驟的需求：送出中不能再按、狀態訊息說出正在做什麼、成功時焦點移到結果；手機那一條改的是檢查的規則：先拿掉空白與「-」再檢查。其他合理的歸類：P1 選錯週日，確認步驟的摘要已經讓 P1 自己發現並改好，也可以只記下來；P2 問 Email 要不要填，也可以列入下一輪，在標籤旁加上「選填」。這張表是教學模型（設計指引），不同團隊的分級不一樣；重要的是每一條都寫下理由。',
  mistakes: [
    { answer: { ...TRIAGE, 'o-silent': 'next' }, rule: 'classify.category', why: '只有 P4 遇到，就排到下一輪：依本課的決策表，擋住任務的問題一位遇到也這一輪就修。P4 是五位裡唯一用螢幕閱讀器的人，P4 被擋住，代表同樣使用方式的讀者很可能也會被擋住。' },
    { answer: { ...TRIAGE, 'o-empty': 'now' }, rule: 'classify.category', why: '看到「沒有可預約的時段」就當成問題：這是規格裡的空狀態，P3 照著下一步改選了港口店，任務沒有受影響。記下來，下一輪照樣測。' },
    { answer: { ...TRIAGE, 'o-font': 'now' }, rule: 'classify.category', why: '測試者說字可以再大，就馬上改：P5 沒有按錯，也沒有停下來，這是意見，不是任務上的問題。記下來，看下一輪有沒有人真的因此按錯。' },
  ],
};

// ---- the lesson -------------------------------------------------------------------------------------------------------
export const IXD14: LessonContent = {
  lessonId: 'IXD14',
  motivation: '島嶼書店要開放「預約取書」：在網站上選好門市與時段，到店裡拿書。畫面草稿只畫了一切順利的樣子；真的使用時，時段要等、可能沒有，手機會填錯，網路慢的時候有人會多按一次，有人只用鍵盤，有人用螢幕閱讀器。這一課把前面學過的互動設計用在這一個任務上：先寫互動規格，再處理表單的錯誤與鍵盤的焦點，接著讀第一輪測試的紀錄，決定這一輪修什麼，最後依互動需求，自己完成確認預約這一步。',
  sections: [
    {
      id: 'ixd14-plan', title: '專題說明：島嶼書店的「預約取書」',
      blocks: [
        { type: 'p', text: '這是互動設計島的綜合專題。前面十三課，每一課在一個小頁面上處理一種互動問題；這一課把它們用在同一個任務上：在島嶼書店預約一本書，到門市取書。讀者先選門市與時段，再填聯絡資料，最後確認預約、看到結果。你要交付三樣東西：一個只用鍵盤也走得完的互動原型（interactive prototype），一份寫出每個部分有哪些狀態的互動規格（interaction specification），以及一份說明每個決定與證據的設計說明（design rationale）。' },
        { type: 'table', head: ['關卡', '完成後的樣子', '用到的課'], rows: [
          ['第一關　互動規格', '流程的五個部分各自會進入哪些狀態，寫成「部分 × 狀態」的矩陣；時段的載入中與空狀態照規格做出來', 'IXD01 可供性、訊號與回饋，IXD03 原型：低擬真與高擬真，IXD06 載入、空狀態與進度'],
          ['第二關　表單與錯誤', '必填看得出來；按「下一步」之後，有錯的欄位不只靠顏色，訊息讀得清楚、緊貼欄位，焦點移到第一個有錯的欄位', 'IXD04 錯誤預防與錯誤訊息，IXD05 表單設計'],
          ['第三關　鍵盤與焦點', '時段是一組原生的單選按鈕，有名稱，Tab 只停一站，焦點外框看得見；換到下一步時，焦點移到新步驟的標題', 'IXD08 無障礙原則：POUR 與 WCAG，IXD09 鍵盤與螢幕閱讀器的使用情境'],
          ['第四關　測試與迭代', '依本課的決策表，把第一輪測試的九條觀察分成這一輪就修、列入下一輪與記下來', 'IXD12 原型測試與迭代'],
          ['第五關　依互動需求完成確認步驟', '自己寫出「確認預約」、狀態訊息與結果區塊：連按兩次只送一次，成功時焦點移到結果', 'IXD01、IXD06、IXD09，與 IXD10 目標尺寸、Fitts 定律與手勢設計'],
        ] },
        { type: 'p', text: '五關的順序就是做一個互動原型的順序：先寫規格，再做頁面，再測試，最後依測試的發現修改。每一關的頁面都已經寫進前面各關參考解答的結果：第三關的頁面已經有第二關的必填記號，第五關的摘要已經照第四關的發現改過。所以你可以照順序做，不必帶著自己前一關的答案。' },
        { type: 'p', text: '頁面練習有三種模式。第二關是中級：用控制面板的控制項作答，面板產生頁面的 `style.css`，每一條宣告上方註明它來自哪一個控制項；頁面的 HTML 與指令稿固定，可以展開閱讀。第三關是進階：直接修改頁面的一小段 HTML，樣式與指令稿固定。第五關是挑戰：依一份寫好的互動需求，自己寫出確認步驟的 HTML 片段與它需要的 CSS；頁面的指令稿固定，你不寫指令稿。第一關與第四關是個案分析。' },
        { type: 'callout', tone: 'note', title: '檢查的分類', text: '設計檢查前面的分類標籤和前面幾課相同：A 標準（只寫出實際量到的 WCAG 成功準則，這一課用到 1.4.1、1.4.3 與 1.4.11）、B 本課規範（這一課為了練習而定的規則，例如焦點外框至少 2px、主要按鈕至少 44px 高、錯誤訊息緊貼欄位）、C 設計指引（例如第四關的決策表）。角色（role）、名稱（name）與焦點（focus）的檢查沒有分類標籤：它們是本站依 HTML 推出的簡化規則，不是螢幕閱讀器實際的輸出。屬性、文字與請求次數的檢查也沒有分類，它們確認的是頁面的行為。' },
      ],
    },
    {
      id: 'ixd14-stage-spec', title: '第一關　互動規格：每個部分有哪些狀態',
      blocks: [
        { type: 'p', text: '一個流程的畫面草稿，通常只畫了「一切順利」的樣子。可是讀者會遇到時段還沒查回來、某家門市這週沒有時段、手機填錯，也會在網路慢的時候多按一次。互動規格把這些情況先寫下來：流程的每一個部分，在哪些狀態（state）下要有自己的樣子、文字與可以做的事。每一種狀態要說什麼，IXD06「載入、空狀態與進度」已經談過；這一關決定的是：這個流程，哪裡需要哪一種。' },
        { type: 'p', text: '這一課用四種狀態寫規格：載入中（正在等伺服器回答）、空狀態（等到了，但什麼都沒有）、錯誤（失敗了，或填的內容不合規則）與停用（暫時不能按）。把流程的五個部分當成列、四種狀態當成欄，就是一張「部分 × 狀態」的矩陣；每一格只問一個問題：這個部分，會不會進入這個狀態？' },
        { type: 'example', id: 'ixd14-spec' },
        { type: 'p', text: '規格的每一格都要能從事實推出來，而不是「多做幾種比較保險」。門市清單和頁面一起送來、固定五家，它沒有載入中，也不會是空的；替它設計載入中的樣子，只會多一個永遠用不到、卻要維護與測試的狀態。反過來，時段要另外向伺服器查，查的時候、查到空的、查不到，三種情況都會發生；缺任何一種，讀者就可能看到一片空白，分不出是還在等、真的沒有，還是壞了。個案分析練習的第一題，就是把這張矩陣填完。' },
        { type: 'p', text: '規格寫好，時段這一部分照它做出來的樣子如下：選了門市，時段區標成更新中（`aria-busy="true"`），一開始就在頁面上的 `role="status"` 訊息說出正在查詢；查回來是空的，訊息說出為什麼空，下面給一個下一步。' },
        { type: 'example', id: 'ixd14-slots' },
        { type: 'callout', tone: 'tip', title: '規格寫事實，也寫決定', text: '有些格子不是事實推得出來的，而是小組的決定，例如「下一步」要不要在表單填完之前停用。這一課的規格選擇不停用：停用的按鈕說不出還缺什麼，`disabled` 的按鈕也不在 Tab 的順序裡；讓人按下去，再說出哪一欄要改。這種格子要在規格旁寫下理由，別人才知道它是刻意的。其他合理的做法：只有一兩個欄位的短表單，有些團隊會選擇停用，再在按鈕旁說明還缺什麼。' },
      ],
    },
    {
      id: 'ixd14-form-keyboard', title: '第二、三關　表單的錯誤，鍵盤與焦點',
      blocks: [
        { type: 'p', text: '第二關是流程的第二步「聯絡資料」。這一頁的行為已經照規格寫好：按「下一步」時檢查，有錯的欄位標成 `aria-invalid="true"`，訊息用 `aria-describedby` 連到欄位，焦點移到第一個有錯的欄位。缺的是看得見的部分，四個問題各對應前面一課：' },
        { type: 'list', items: [
          '必填的「姓名」「手機」只是紅色的標籤，說明卻寫著「標 ＊ 的欄位必須填寫」：必填不能只靠顏色（WCAG 1.4.1，IXD05 表單設計）。',
          '有錯的手機只把邊框換成淡紅色，和沒有錯的姓名一樣細：有錯的欄位也不能只靠顏色（WCAG 1.4.1，IXD04 錯誤預防與錯誤訊息）。',
          '錯誤訊息是淡紅色的小字：文字要達到 AA（WCAG 1.4.3）。',
          '訊息在欄位下方 24px，離下一欄的標籤反而比較近：本課沿用 IXD05 的規則，訊息的上緣離欄位的上緣不超過 48px。',
        ] },
        { type: 'p', text: '這一頁的錯誤訊息照 IXD04 的寫法說出原因與解法：手機號碼要是 09 開頭的 10 個數字，中間不要加「-」。訊息寫得清楚，規則本身卻可能太嚴，這一點檢查看不出來，第四關的測試會再碰到。' },
        { type: 'p', text: '第三關回到流程的第一步「門市與時段」，用鍵盤走一遍。設計稿把三個時段畫成三個 `<span>`：滑鼠看起來可以點，Tab 卻到不了，頁面也讀不到選了哪一個。改成原生的單選按鈕（radio button），放進 `<fieldset>`，用 `<legend>` 說出這一組是什麼，瀏覽器就提供了 IXD09 談過的行為：Tab 到得了、一組只停一站、組內用方向鍵換選項，名稱與選取的狀態也讀得到。' },
        { type: 'p', text: '按「下一步」之後，頁面換成第二步。這時焦點要有人負責：指令稿把焦點移到第二步的標題，這是焦點管理（focus management），用鍵盤與螢幕閱讀器的人才會從新步驟的開頭繼續，而不是停在一個已經藏起來的按鈕上。標題本來不能接收焦點，要加上 `tabindex="-1"`：可以由指令稿移過去，但不會多出一個 Tab 的站。檢查會強制第一個時段進入鍵盤焦點的狀態，量它的外框：至少 2px 是本課規範（B），和旁邊的背景至少 3:1 量的是 WCAG 1.4.11（A）。' },
        { type: 'callout', tone: 'warning', title: '用 ARIA 補，不如換成原生元素', text: '把 `<span>` 加上 `role="radio"`，角色有了，其他都還沒有：Tab 到不了，要另外加 `tabindex`；按空白鍵不會選取，要自己寫鍵盤的指令稿；選了哪一個要自己維護 `aria-checked`；一組只停一站、方向鍵換選項，也都要自己做，而且很容易漏掉一兩樣。原生的 `<input type="radio">` 全部內建。先用原生的 HTML，原生元素做不到的才用 ARIA。' },
      ],
    },
    {
      id: 'ixd14-test', title: '第四關　測試與迭代：第一輪測試的發現',
      blocks: [
        { type: 'p', text: '前三關做完，原型可以從第一步走到確認步驟，只是確認步驟還是草稿：一個「確認預約」按鈕，按下去之後一秒多畫面沒有任何變化，結果才突然出現在下方。小組照 IXD12「原型測試與迭代」的做法做了第一輪測試（usability test）。五位測試者之中，P2 平常只用鍵盤，P4 平常用螢幕閱讀器：要知道原型用鍵盤與輔助科技走不走得通，自己檢查之外，最可靠的方法是請平常就這樣使用的人來試。' },
        { type: 'example', id: 'ixd14-round1' },
        { type: 'p', text: '發現很多時，要決定這一輪修哪些。這一課用一張決策表（decision table）排先後：問題對任務的影響，以及有幾位遇到。這張表是本課的教學模型，屬於設計指引（C），不同團隊的分級不一樣。它有一個刻意的選擇：只要擋住任務或造成錯誤，一位遇到也這一輪就修。測試只有五位，用螢幕閱讀器的只有一位；這一位被擋住，代表同樣使用方式的讀者很可能都會被擋住，不能因為「只有一個人」就往後排。' },
        { type: 'p', text: '歸類之後，這一輪要修的幾項變成確認步驟的新需求：送出中不能再按、要說出正在做什麼、成功之後焦點移到結果。手機格式那一項改的是檢查的規則：先拿掉空白與「-」再檢查，所以第五關的摘要寫著 0912-345-678。沒有影響任務的發現也有用：空狀態讓 P3 順利改選別家門市，記下來，下一輪照樣測，確認新的修改沒有把它弄壞。' },
        { type: 'callout', tone: 'warning', title: '「支持」不是「證實」', text: '第二輪如果五位都順利完成，只表示這一輪沒有找到反證，不代表每位讀者都會順利完成，也不代表頁面符合 WCAG。測試找得到問題，證明不了沒有問題；這一點 IXD12 已經談過，交付時也要照實寫進設計說明。' },
      ],
    },
    {
      id: 'ixd14-confirm', title: '第五關　依互動需求完成確認步驟',
      blocks: [
        { type: 'p', text: '最後一關由你自己做出確認步驟。和前面幾關不同，這一關沒有現成的錯誤可以修：起始的 HTML 片段只有預約的摘要與「回上一步修改」，你要依下面的互動需求，加上「確認預約」按鈕、狀態訊息與預約結果，並在 `style.css` 寫出按鈕的樣式。頁面的指令稿是固定的，它用 `id` 找到你寫的元素：按下按鈕之後送出預約、在狀態訊息寫出正在做什麼，成功時打開結果並把焦點移過去。' },
        { type: 'table', head: ['需求', '為什麼', '檢查'], rows: [
          ['1. 「確認預約」是原生的 `<button>`，`id="confirm"`', '鍵盤與輔助科技都認得它，Enter 與空白鍵按得下去', '`role`：button（本站簡化的規則）'],
          ['2. 按鈕至少 44px 高', '流程裡最重要的按鈕，沿用 IXD10 的觸控目標', '`scale`：高度至少 44px（B 本課規範）'],
          ['3. 狀態訊息 `<p id="msg" role="status">`，一開始就在頁面上，內容是空的', '即時區域先存在，之後的文字改變比較有機會被念出來', '`role`：status（本站簡化的規則）'],
          ['4. 鍵盤焦點看得見', '用鍵盤的人要知道焦點停在哪裡', '`contrast`：焦點外框和背景至少 3:1（A，WCAG 1.4.11）'],
          ['5. 送出中再按，不會送出第二筆', '第一輪有三位重複預約', '`request`：連按兩次，只送出一次'],
          ['6. 結果區塊 `id="result"`，一開始 `hidden`；標題 `id="result-title"` 可以接收焦點', '成功時焦點移到結果，用鍵盤與螢幕閱讀器的人不必再找', '`focus`：伺服器回答之後，焦點在結果的標題（本站簡化的規則）'],
        ] },
        { type: 'p', text: '狀態訊息是一個即時區域（live region）：它要先在頁面上，之後內容改變時，輔助科技才比較有機會在適當的時候念出來；送出時才插入一個帶著文字的區域，第一次的內容常常念不到。先看島嶼書店另一個用同一套做法的地方：「我的預約」的改期。這個示意的伺服器回答「時段已滿」：' },
        { type: 'example', id: 'ixd14-reschedule' },
        { type: 'p', text: '改期失敗時，焦點留在「確認改期」上：讀者還在同一個畫面，下一步是改選時段，不需要把焦點移走；狀態訊息說出發生什麼，也說出原本的預約沒有受影響。確認預約成功時不一樣：畫面多了一個新的區塊，讀者接下來要看的是它，所以焦點移到它的標題。焦點要不要移、移到哪裡，取決於畫面變了多少，以及讀者接下來要做什麼。' },
        { type: 'callout', tone: 'note', title: '送出中用 aria-disabled', text: '兩個頁面的指令稿在送出中都把按鈕標成 `aria-disabled="true"` 並忽略再按，而不是設成 `disabled`。`disabled` 會讓按鈕不能取得焦點，焦點正好在它上面時就會離開，用鍵盤的人失去了位置；`aria-disabled` 讓按鈕留在原處，也說得出它暫時不能按，但「不能按」要由指令稿自己做到。' },
      ],
    },
    {
      id: 'ixd14-deliver', title: '交付：規格、設計說明，和檢查量不到的事',
      blocks: [
        { type: 'p', text: '交付的原型附上兩份文件。互動規格是第一關的矩陣，加上每個狀態的文字（例如空狀態說什麼、下一步是什麼）與焦點的去向（例如換步驟時移到新步驟的標題，失敗時留在原處）。設計說明替每一個決定寫下改了什麼、依據哪一個原則、證據是什麼，以及它的分類；第四關的測試紀錄與歸類，就是「為什麼這一輪改這些」的證據。' },
        { type: 'table', head: ['這次的檢查量到了', '分類', '這次的檢查量不到'], rows: [
          ['錯誤訊息的文字對比、焦點外框的對比', '標準（A）：WCAG 1.4.3、1.4.11', '其他元件與其他狀態的對比；強光或低亮度螢幕下的樣子'],
          ['必填與有錯的欄位不只靠顏色', '標準（A）：WCAG 1.4.1', '訊息寫得好不好懂（要找人讀）'],
          ['焦點外框至少 2px、主要按鈕至少 44px 高、訊息緊貼欄位', '本課規範（B）', '這些數字是否適合每一個產品'],
          ['名稱、角色、焦點的位置與 Tab 的順序', '本站簡化的規則，沒有分類', '螢幕閱讀器實際念出什麼、即時區域有沒有在適當的時候被念出來'],
          ['送出中只送一次、結果出現、狀態屬性改變', '頁面的行為，沒有分類', '網路很慢或斷線時的樣子、方向鍵在單選按鈕之間移動、手機上的觸控'],
        ] },
        { type: 'callout', tone: 'warning', title: '檢查通過，是必要條件，不是證明', text: '五關的檢查都通過，不代表這個原型符合 WCAG，也不代表讀者一定會注意到狀態訊息、看懂錯誤、順利完成預約。檢查只量它寫出來的項目：它不知道螢幕閱讀器實際怎麼念這一頁，不知道放大到 200% 時版面會不會壞，也不知道一位第一次來的讀者會在哪裡停下來。' },
        { type: 'p', text: '交付之前還要做的事，寫進設計說明的「還沒做的測試」：' },
        { type: 'list', items: [
          '只用鍵盤，從第一步走到結果：每一步的焦點在哪裡、看不看得見？在時段之間用方向鍵移動。',
          '用電腦與手機上的螢幕閱讀器各走一次：換步驟、送出中、成功與時段已滿時，各聽到了什麼？',
          '把瀏覽器放大到 200%，再用手機的寬度各走一次。',
          '找真的使用者做第二輪測試，包括平常只用鍵盤、平常用螢幕閱讀器的人；任務與成立的標準和第一輪相同，兩輪才比得起來。',
        ] },
        { type: 'p', text: '按鈕與訊息的文字怎麼寫，讀者才不必猜下一步，是 IXD13「介面文案與微文案」的主題；這份規格裡的每一段文字，也值得用那一課的方法再讀一遍。' },
      ],
    },
  ],
  examples: [],
  exercises: [],
  quiz: [
    {
      id: 'ixd14-q1', prompt: '第一關的規格矩陣裡，「門市清單」整列都沒有打勾。這代表什麼？',
      options: [
        '規格漏填了：每一個部分至少要有一種狀態',
        '門市清單和頁面一起送來、固定五家，不會在等待中，也不會是空的：只需要平常的樣子',
        '門市清單不重要，可以從流程裡拿掉',
        '規格矩陣只記錄會出錯的部分，其他部分另外寫',
      ],
      answer: 1,
      explanation: '規格的每一格都從事實推出來。門市清單和頁面一起送來、固定五家，沒有載入中，也沒有空狀態；替它設計這些狀態，只會多出永遠用不到、卻要維護與測試的樣子。沒有打勾不代表不重要：它仍然是流程的一步，只是只有平常的樣子。',
    },
    {
      id: 'ixd14-q2', prompt: '聯絡資料的「下一步」，要不要在必填欄位填完之前停用？這一課的規格怎麼決定？',
      options: [
        '停用：這樣讀者就不可能送出錯的資料',
        '停用，並把按鈕改成淺灰色，讓人知道還不能按',
        '不停用，也不檢查：讓讀者到確認步驟再自己發現',
        '不停用：按下去之後說出哪一欄要改，焦點移到第一個有錯的欄位',
      ],
      answer: 3,
      explanation: '停用的按鈕說不出還缺什麼，`disabled` 的按鈕也不在 Tab 的順序裡。這一課的規格讓「下一步」一直可以按，按下去再檢查，說出原因與解法，並把焦點移到第一個有錯的欄位。這是小組的設計決定（設計指引），要在規格旁寫下理由；欄位很少的短表單，有些團隊會選擇停用，再在旁邊說明還缺什麼。完全不檢查，則把錯誤留到更後面才發現。',
    },
    {
      id: 'ixd14-q3', prompt: '第一輪測試中，只有 P4（用螢幕閱讀器）送出之後聽不到任何結果，不知道預約成功沒有。依本課的決策表，這一條怎麼處理？',
      options: [
        '這一輪就修：它擋住了任務，一位遇到也算',
        '列入下一輪：只有一位遇到',
        '記下來，下一輪再看：其他四位都順利完成',
        '不必處理：用螢幕閱讀器的讀者很少',
      ],
      answer: 0,
      explanation: '依本課的決策表，擋住任務或造成錯誤的問題，一位遇到也這一輪就修。五位測試者裡只有一位用螢幕閱讀器，P4 被擋住，代表同樣使用方式的讀者很可能也會被擋住，人數在這裡不能當成「不嚴重」的理由。這張表是教學模型（設計指引），其他團隊可能用不同的分級，但通常都把擋住任務的問題排在最前面。',
    },
    {
      id: 'ixd14-q4', prompt: '確認預約送出中，頁面的指令稿把按鈕標成 aria-disabled="true"，而不是設成 disabled。主要的理由是什麼？',
      options: [
        'aria-disabled 會自動擋住第二次點擊，不必寫指令稿',
        'disabled 是舊的寫法，現在的瀏覽器不支援',
        'disabled 的按鈕不能取得焦點，焦點會離開；aria-disabled 讓按鈕留在原處，「不能按」由指令稿做到',
        '兩者完全一樣，只是習慣不同',
      ],
      answer: 2,
      explanation: '`disabled` 的按鈕不能取得焦點；焦點正好在它上面時，焦點會離開，用鍵盤與螢幕閱讀器的人就失去了位置。`aria-disabled="true"` 只說出「暫時不能按」，按鈕仍然留在原處，但它不會自己擋住點擊，所以指令稿要忽略送出中的再按。兩者各有用處：使用途中不會變化、也不需要被找到的控制項，用 `disabled` 也合理。',
    },
    {
      id: 'ixd14-q5', prompt: '第五關要求狀態訊息 <p id="msg" role="status"> 一開始就在頁面上，內容是空的。為什麼不在送出時才把它加進頁面？',
      options: [
        '因為空的段落會撐開版面',
        '因為 role="status" 只能寫在 p 上',
        '即時區域要先存在，之後的文字改變才比較有機會被念出來；送出時才插入的區域，第一次的內容常常念不到',
        '因為頁面的指令稿不能建立新的元素',
      ],
      answer: 2,
      explanation: '即時區域（live region）是輔助科技留意變化的地方：它要先在頁面上，之後內容改變時，才比較有機會在適當的時候被念出來。送出時才插入一個帶著文字的 `role="status"`，在一些螢幕閱讀器上第一次的內容念不到。本站的 role 檢查只確認角色寫對了；實際有沒有被念出來，要用螢幕閱讀器聽才知道。',
    },
    {
      id: 'ixd14-q6', prompt: '五關的檢查都通過了。設計說明裡最恰當的寫法是哪一句？',
      options: [
        '檢查量到的幾項必要條件成立；還要只用鍵盤走一遍、用螢幕閱讀器聽一次，並找真的使用者做第二輪測試',
        '原型符合 WCAG，可以交付',
        '原型已經無障礙，讀者都能順利完成預約',
        '檢查都通過了，第二輪測試可以省略',
      ],
      answer: 0,
      explanation: '每一則檢查只量它寫出來的項目，是必要條件，不是證明。名稱、角色與焦點的檢查是本站簡化的規則，不是螢幕閱讀器的輸出；讀者會不會注意到狀態訊息、看不看得懂錯誤，要觀察真的使用者。所以設計說明寫出量到了什麼，也寫出還沒做的測試。',
    },
    {
      id: 'ixd14-q7', prompt: '北岸店這週沒有空的時段。時段區最合適的空狀態是哪一個？',
      options: [
        '時段區留白，讓讀者自己換門市',
        '顯示紅色的錯誤圖示與「查詢失敗」',
        '只顯示「沒有資料」',
        '說出北岸店這週沒有可預約的時段，並給一個下一步，例如看港口店的時段',
      ],
      answer: 3,
      explanation: '空狀態要說出為什麼空，並指出下一步（IXD06）。留白分不出是還在等、真的沒有，還是壞了；錯誤的樣子會讓讀者以為出了問題，其實查詢成功了，只是沒有時段；「沒有資料」沒有說是什麼沒有，也沒有下一步。下一步也可以是「下週再來看看」或「有空位時通知我」，看書店能提供什麼。',
    },
    {
      id: 'ixd14-q8', prompt: '第三關把三個時段從 span 改成 fieldset 裡的原生單選按鈕。這樣做最主要的好處是什麼？',
      options: [
        '時段的文字會自動變大',
        'Tab 到得了、一組只停一站，選取的狀態與這一組的名稱都由瀏覽器提供，不必自己用 ARIA 與指令稿補',
        '單選按鈕不需要任何焦點外框',
        '每一種螢幕閱讀器都會用同一種說法念出時段',
      ],
      answer: 1,
      explanation: '原生的 `<input type="radio">` 內建了鍵盤操作與狀態：Tab 進出整組、組內用方向鍵換選項、空白鍵選取；`<legend>` 與 `<label>` 給了名稱。用 `<span role="radio">` 也能說出角色，但其他每一樣都要自己補，也容易漏。焦點外框仍然要設計；不同的螢幕閱讀器念法也不一樣，本站的檢查是簡化的規則。',
    },
  ],
  visualization: {
    kind: 'challenge-stages', title: '島嶼書店「預約取書」的互動原型：五個關卡',
    stages: [
      {
        title: '互動規格', concepts: ['IXD01', 'IXD03', 'IXD06'],
        goal: '把「預約取書」拆成五個部分，寫出每個部分會進入的狀態：時段有載入中、空狀態與錯誤，聯絡資料與預約結果有錯誤，確認按鈕送出中停用；門市清單只有平常的樣子。',
        detail: '每一格都從事實或小組的決定推出來，不是越多越好；「下一步」不停用是寫在規格裡的決定。時段照規格做出來：選了門市，時段區標成 aria-busy，狀態訊息說出正在查詢；查回來是空的，說出為什麼空並給一個下一步。',
      },
      {
        title: '表單與錯誤', concepts: ['IXD04', 'IXD05'],
        goal: '必填的標籤加上 ＊；按「下一步」之後，有錯的手機邊框 2px、訊息用 #b3261e 並緊貼欄位，焦點移到第一個有錯的欄位。',
        detail: '必填與有錯都不能只靠顏色（WCAG 1.4.1），錯誤訊息的文字要達到 AA（1.4.3）；訊息的上緣離欄位不超過 48px 是本課規範。訊息說出原因與解法，並用 aria-describedby 連到欄位。',
      },
      {
        title: '鍵盤與焦點', concepts: ['IXD08', 'IXD09'],
        goal: '時段改成 fieldset 裡的原生單選按鈕，legend 給這一組名稱；Tab 只停一站，焦點外框至少 2px、3:1；按「下一步」之後，焦點移到第二步的標題。',
        detail: '用 span 加上 role 只補了角色，Tab、選取與狀態都要自己做。標題加上 tabindex="-1"，指令稿才移得過去，又不會多一個 Tab 的站。外框 2px 是本課規範，3:1 量的是 WCAG 1.4.11。',
      },
      {
        title: '測試與迭代', concepts: ['IXD12'],
        goal: '依本課的決策表，把第一輪的九條觀察分成這一輪就修、列入下一輪與記下來；這一輪就修的發現，變成確認步驟的需求與新的手機規則。',
        detail: '擋住任務或造成錯誤的問題，一位遇到也這一輪就修；拖慢任務的看人數；沒有影響任務的記下來，下一輪照樣測。P4 用螢幕閱讀器聽不到結果，只有一位，仍然排在這一輪。',
      },
      {
        title: '依互動需求完成確認步驟', concepts: ['IXD01', 'IXD06', 'IXD09', 'IXD10'],
        goal: '自己寫出確認步驟：原生的「確認預約」至少 44px 高，一開始就存在的 role="status" 訊息，hidden 的結果區塊與可以接收焦點的標題；連按兩次只送一次，成功時焦點移到結果。',
        detail: '頁面的指令稿固定：送出中把按鈕標成 aria-disabled 並忽略再按，在狀態訊息說出正在確認。失敗時焦點留在原處、資料保留；成功時畫面多了新的區塊，焦點移到它的標題。',
      },
    ],
  },
  webCode: {
    modes: ['intermediate', 'advanced', 'challenge'],
    examples: [slotsExample, rescheduleExample],
    exercises: [contactForm, slotKeyboard, confirmChallenge],
  },
  cases: {
    scenarios: [specScenario, roundScenario],
    exercises: [specExercise, triageExercise],
  },
};
