import type { LessonContent } from '../schema';
import type { CaseExercise, CaseOption, CaseScenario } from '@/lib/case/types';
import { designExercise } from '@/lib/webcode/controls';
import type { WebControl, WebExample } from '@/lib/webcode/lesson';

/**
 * UX13 Wireframe：從低擬真到中擬真. A case-analysis lesson (CA1 classify, order and matrix) with fixed web pages (W1) and
 * one beginner panel exercise (W16, W18), on the UX island's shared case, 「港灣運動中心」. It turns UX12's sign-up flow into
 * the four screens A–D: content first, low fidelity (several layouts before choosing one), which steps of a flow need a
 * screen or a state, mid fidelity (real words, real spacing, greys only), annotations, and the narrow layout.
 * Worked examples in the text are other screens, so no exercise is shown solved: 「我的預約」 (content list, the same screen
 * at two fidelities, annotated, narrow and wide), choosing a badminton slot (three low-fidelity layouts) and 「重設密碼」
 * (steps against screens, the states of one screen). The exercises are on the sign-up screens, but for the one that
 * matches situations to the three layouts. Prototypes and fidelity are IXD03's, hierarchy UI02's, spacing UI04's, error
 * messages IXD04's. Every time, number and code is illustrative (示意).
 *
 * The pages are wireframes: greys only, every text at least 4.5:1, no outside resource, one column at 280px.
 * The panel exercise's arithmetic (contrast.ts): #e6e6e6 on white 1.24:1, #767676 on #e6e6e6 3.63:1 (the starter);
 * #333333 on white and white on #333333 12.63:1 (the solution).
 */

// ---- the wireframe pages ------------------------------------------------------------------------------------------------
/** A grey page. `js` pages load script.js at the end of the body. */
const wire = (title: string, style: string, body: string, js = false) => `<!DOCTYPE html>
<html lang="zh-Hant">
<head>
  <title>${title}｜港灣運動中心</title>
  <style>
    body { margin: 0; padding: 12px; font-family: sans-serif; color: #222222; background: #ffffff; }
    h1, h2, p, ul, ol { margin: 0; padding: 0; }
    h1 { font-size: 18px; line-height: 28px; }
${style}
  </style>
</head>
<body>
${body}${js ? '\n  <script src="script.js"></script>' : ''}
</body>
</html>`;

const SKETCH = `    .screen { box-sizing: border-box; max-width: 320px; padding: 8px; border: 2px solid #555555; }
    .pick { display: block; margin: 8px 0; padding: 8px; border: 1px solid #555555; background: #e6e6e6; }`;

const listPage: WebExample = {
  id: 'ux13-low-list', title: '草圖甲：依時間排成一欄',
  description: '選時段的第一種排法。最上面選日期，底下一個時段一列，寫著還有幾面場地。草圖上的方框只是畫出位置，按了不會有反應。',
  files: { html: wire('草圖甲', `${SKETCH}
    ul { list-style: none; }
    .slot { box-sizing: border-box; display: flex; align-items: center; justify-content: space-between; min-height: 48px; padding: 4px 8px; border-bottom: 1px solid #555555; }
    .btn { padding: 4px 12px; border: 1px solid #555555; background: #e6e6e6; }`, `  <main class="screen">
    <h1>租羽球場</h1>
    <p class="pick">日期：星期四 ▾</p>
    <ul>
      <li class="slot" id="s18"><span>18:00　還有 3 面</span><span class="btn">訂</span></li>
      <li class="slot" id="s19"><span>19:00　還有 1 面</span><span class="btn">訂</span></li>
      <li class="slot" id="s20"><span>20:00　已滿</span></li>
      <li class="slot" id="s21"><span>21:00　還有 5 面</span><span class="btn">訂</span></li>
    </ul>
  </main>`) },
  observe: [
    { check: 'count', selector: '.slot', count: 4, label: '晚上四個時段，一個時段一列' },
    { check: 'text', selector: '#s19', text: '還有 1 面', match: 'includes', label: '每一列寫出還有幾面，沒有寫是幾號場' },
    { check: 'box', selector: '#s19', measure: 'height', value: 48, op: 'min', label: '每一列至少 48px 高，手指按得準' },
  ],
};

/** The same evening as the list: 3, 1, 0 and 5 courts free. */
const COURTS: [string, string][] = [['18', '○×××○×○×'], ['19', '×××××○××'], ['20', '××××××××'], ['21', '×○○○×○×○']];
const gridPage: WebExample = {
  id: 'ux13-low-grid', title: '草圖乙：時段和場地的對照表',
  description: '選時段的第二種排法，資料和草圖甲是同一天晚上。一列是一個時段，一欄是一面場地，○ 是空的，× 是已經有人訂。',
  files: { html: wire('草圖乙', `${SKETCH}
    table { width: 100%; table-layout: fixed; border-collapse: collapse; }
    th, td { height: 28px; padding: 0; border: 1px solid #555555; font-size: 14px; font-weight: 400; text-align: center; }
    .time { width: 44px; }
    .taken { background: #d9d9d9; }
    .key { margin-top: 8px; font-size: 14px; }`, `  <main class="screen">
    <h1>租羽球場</h1>
    <p class="pick">日期：星期四 ▾</p>
    <table>
      <tr><th class="time" scope="col">時段</th>${[1, 2, 3, 4, 5, 6, 7, 8].map(n => `<th scope="col">${n}</th>`).join('')}</tr>
${COURTS.map(([time, cells]) => `      <tr id="t${time}"><th class="time" scope="row">${time}:00</th>${[...cells].map(c => `<td class="${c === '○' ? 'free' : 'taken'}">${c}</td>`).join('')}</tr>`).join('\n')}
    </table>
    <p class="key">○ 空的　× 已經有人訂　上面的 1–8 是場地編號</p>
  </main>`) },
  observe: [
    { check: 'count', selector: '#t19 .free', count: 1, label: '19:00 那一列只有一個 ○，和草圖甲的「還有 1 面」是同一件事' },
    { check: 'count', selector: '#t21 .free', count: 5, label: '21:00 有五個 ○，而且看得出是哪幾面、有沒有連在一起' },
    { check: 'box', selector: '#t19 .free', measure: 'width', value: 36, op: 'max', label: '在手機寬的畫面上，每一格不到 36px 寬，手指不容易按準' },
  ],
};

const stepsPage: WebExample = {
  id: 'ux13-low-steps', title: '草圖丙：一次只問一題',
  description: '選時段的第三種排法，分成三個小畫面，答完一題才看到下一題。這裡把三個畫面由上往下排在一起，方便比較。',
  files: { html: wire('草圖丙', `${SKETCH}
    .screen { margin-bottom: 12px; }
    .count { font-size: 14px; }
    h2 { font-size: 18px; line-height: 28px; }`, `  <main>
    <h1>租羽球場</h1>
    <section class="screen">
      <p class="count">第 1 題，共 3 題</p>
      <h2>想哪一天打球？</h2>
      <p class="pick">今天</p>
      <p class="pick">明天</p>
      <p class="pick">選別的日期</p>
    </section>
    <section class="screen">
      <p class="count">第 2 題，共 3 題</p>
      <h2>大約什麼時候？</h2>
      <p class="pick">早上</p>
      <p class="pick">下午</p>
      <p class="pick">晚上</p>
    </section>
    <section class="screen" id="last">
      <p class="count">第 3 題，共 3 題</p>
      <h2>晚上有這三個時段</h2>
      <p class="pick">18:00</p>
      <p class="pick">19:00</p>
      <p class="pick">21:00</p>
    </section>
  </main>`) },
  observe: [
    { check: 'count', selector: '.screen', count: 3, label: '同樣的事分成三個畫面，要多按兩次' },
    { check: 'count', selector: '.screen h2', count: 3, label: '每個畫面只有一個問題' },
    { check: 'count', selector: '#last .pick', count: 3, label: '最後只列出還有場地的三個時段，已滿的 20:00 沒有出現' },
  ],
};

/** The buttons above a page that show one of its looks. */
const TABS = `    .tabs { display: flex; flex-wrap: wrap; gap: 8px; margin-bottom: 12px; }
    .tabs button { padding: 8px 12px; border: 1px solid #555555; background: #ffffff; color: #222222; font-size: 14px; font-family: inherit; }
    .tabs button[aria-pressed="true"] { background: #555555; color: #ffffff; }`;
const FORM = `    label { display: block; margin: 0 0 4px; font-size: 16px; line-height: 24px; }
    input { box-sizing: border-box; display: block; width: 100%; height: 44px; margin: 0 0 20px; padding: 8px; border: 1px solid #767676; background: #ffffff; color: #222222; font-size: 16px; }
    .main { display: block; width: 100%; min-height: 48px; padding: 8px; border: 0; background: #333333; color: #ffffff; font-size: 18px; font-weight: 700; font-family: inherit; }`;

const statesPage: WebExample = {
  id: 'ux13-states', title: '一個畫面的三種狀態：「設定新密碼」',
  description: '同一張線框，在三種情況下的樣子。按最上面的三個按鈕切換，看看哪些東西變了，哪些留在原處。',
  files: {
    html: wire('設定新密碼', `${TABS}
    .screen { box-sizing: border-box; max-width: 320px; padding: 16px; border: 2px solid #555555; }
    h1 { margin-bottom: 16px; font-size: 22px; line-height: 32px; }
${FORM}
    .error { margin: -12px 0 20px; padding: 8px; border: 2px solid #222222; }
    .error[hidden] { display: none; }`, `  <div class="tabs" role="group" aria-label="切換狀態">
    <button type="button" data-state="normal" aria-pressed="true">平常</button>
    <button type="button" data-state="differ" aria-pressed="false">兩次不一樣</button>
    <button type="button" data-state="saving" aria-pressed="false">儲存中</button>
  </div>
  <form class="screen">
    <h1>設定新密碼</h1>
    <label for="first">新密碼</label>
    <input id="first" type="password" autocomplete="new-password">
    <label for="again">再填一次新密碼</label>
    <input id="again" type="password" autocomplete="new-password">
    <p class="error" hidden>兩次填的不一樣，請把上面這一格再填一次。</p>
    <button class="main" type="button">儲存新密碼</button>
  </form>`, true),
    js: String.raw`const error = document.querySelector('.error');
const main = document.querySelector('.main');
const tabs = document.querySelectorAll('.tabs button');

tabs.forEach(function (tab) {
  tab.addEventListener('click', function () {
    const state = tab.dataset.state;
    tabs.forEach(function (other) { other.setAttribute('aria-pressed', String(other === tab)); });
    error.hidden = state !== 'differ';
    main.disabled = state === 'saving';
    main.textContent = state === 'saving' ? '儲存中…' : '儲存新密碼';
  });
});`,
  },
  observe: [
    { check: 'attr', selector: '.error', name: 'hidden', label: '平常：沒有錯誤說明' },
    { do: 'click', selector: '[data-state="differ"]' },
    { check: 'attr', selector: '.error', name: 'hidden', match: 'absent', label: '兩次不一樣：同一個畫面多了一行說明' },
    { check: 'text', selector: 'h1', text: '設定新密碼', label: '標題沒有變，使用者知道自己還在同一個地方' },
    { do: 'click', selector: '[data-state="saving"]' },
    { check: 'text', selector: '.main', text: '儲存中…', label: '儲存中：按鈕的字變了，看得出系統在處理' },
    { check: 'attr', selector: '.main', name: 'disabled', label: '儲存中：按鈕暫時不能再按' },
  ],
};

const BOOKING = `    .booking { padding: 16px; border: 2px solid #555555; }
    .state { display: inline-block; padding: 4px 8px; background: #333333; color: #ffffff; font-size: 16px; font-weight: 700; }
    .when { margin-top: 12px; font-size: 22px; line-height: 32px; }
    .where, .code { font-size: 16px; line-height: 24px; }
    .actions { display: flex; flex-wrap: wrap; gap: 8px; margin: 16px 0; }
    .actions button { min-height: 44px; padding: 8px 16px; border: 1px solid #555555; background: #ffffff; color: #222222; font-size: 16px; font-family: inherit; }
    .past h2 { font-size: 18px; line-height: 28px; }
    .past li { padding: 8px 0; border-bottom: 1px solid #8c8c8c; list-style: none; }`;
/** 「我的預約」 at mid fidelity; `n` puts a numbered mark where the annotated page needs one. */
const mine = (n: (i: number) => string = () => '') => `    <article class="booking">
      <p class="state">${n(1)}已訂到</p>
      <h2 class="when">${n(2)}星期四 19:00–20:00</h2>
      <p class="where">羽球場，3 號場</p>
      <div class="actions">
        <button type="button">${n(3)}改時間</button>
        <button type="button">${n(4)}取消預約</button>
      </div>
      <p class="code">確認編號 H-2046（打電話時報這個號碼）</p>
    </article>`;
const PAST = `    <section class="past">
      <h2>之前的預約</h2>
      <ul>
        <li>上週四 19:00，羽球場 5 號場</li>
        <li>上個月 18 日 20:00，羽球場 2 號場</li>
      </ul>
    </section>`;

const fidelityPage: WebExample = {
  id: 'ux13-fidelity', title: '同一個畫面，兩種擬真度：「我的預約」',
  description: '按最上面的兩個按鈕，在低擬真與中擬真之間切換。內容與先後完全相同，變的是文字、間距與字級。',
  files: {
    html: wire('我的預約', `${TABS}
    .view { max-width: 360px; }
    .view[hidden] { display: none; }
    .view h1 { margin-bottom: 12px; font-size: 22px; line-height: 32px; }
    .frame { margin-bottom: 8px; padding: 8px; border: 1px solid #555555; }
    .bar { height: 10px; margin: 8px 0; background: #b0b0b0; }
    .short { width: 60%; }
    .mid .past { margin-top: 24px; }
${BOOKING}`, `  <div class="tabs" role="group" aria-label="切換擬真度">
    <button type="button" data-show="low" aria-pressed="true">低擬真</button>
    <button type="button" data-show="mid" aria-pressed="false">中擬真</button>
  </div>
  <div class="view low" id="low">
    <div class="frame">有沒有訂到</div>
    <div class="frame">哪一天、幾點（大）<div class="bar short"></div></div>
    <div class="frame">改時間／取消</div>
    <div class="frame">確認編號</div>
    <div class="frame">之前的預約<div class="bar"></div><div class="bar"></div></div>
  </div>
  <div class="view mid" id="mid" hidden>
    <h1>我的預約</h1>
${mine()}
${PAST}
  </div>`, true),
    js: String.raw`const tabs = document.querySelectorAll('.tabs button');

tabs.forEach(function (tab) {
  tab.addEventListener('click', function () {
    tabs.forEach(function (other) { other.setAttribute('aria-pressed', String(other === tab)); });
    document.querySelectorAll('.view').forEach(function (view) { view.hidden = view.id !== tab.dataset.show; });
  });
});`,
  },
  observe: [
    { check: 'count', selector: '.low .frame', count: 5, label: '低擬真：五個方框，寫的是「這裡放什麼」' },
    { do: 'click', selector: '[data-show="mid"]' },
    { check: 'text', selector: '.mid .state', text: '已訂到', label: '中擬真：換成使用者真的會讀到的字' },
    { check: 'text', selector: '.mid .when', text: '星期四 19:00–20:00', label: '時間寫成真的長度，才知道放不放得下' },
    { check: 'color', category: 'B', selector: '.mid .state', property: 'background-color', saturation: [0, 0], label: '最顯眼的一塊也只用灰色（線框的規則）' },
  ],
};

const annotatedPage: WebExample = {
  id: 'ux13-annotated', title: '加上標註的「我的預約」',
  description: '畫面上的數字對到底下的四則標註。先只看畫面，猜猜按下「改時間」會怎樣，再讀標註。',
  files: { html: wire('我的預約的標註', `    .view { max-width: 360px; }
    .view h1 { margin-bottom: 12px; font-size: 22px; line-height: 32px; }
    .mark { display: inline-block; min-width: 20px; margin-right: 6px; border: 1px solid #222222; border-radius: 10px; background: #ffffff; color: #222222; font-size: 14px; line-height: 20px; font-weight: 700; text-align: center; }
    .notes { margin-top: 16px; padding: 12px 12px 12px 32px; background: #f2f2f2; }
    .notes li { margin-bottom: 8px; line-height: 24px; }
${BOOKING}`, `  <main class="view">
    <h1>我的預約</h1>
${mine(i => `<span class="mark">${i}</span>`)}
    <ol class="notes">
      <li>內容：狀態的文字由預約系統提供，目前有兩種，「已訂到」與「已取消」。</li>
      <li>限制：一週以後的預約要寫出日期，最長是「12 月 31 日（四）19:00–21:00」。一行放不下就排成兩行，不可以截斷。</li>
      <li>行為：按下後到選時段的畫面。選好新的時段之前，原本的時段先留著。</li>
      <li>行為：按下後先問「確定要取消嗎？」，按「保留」就回到這裡，什麼都沒有變。</li>
    </ol>
  </main>`) },
  observe: [
    { check: 'count', selector: '.booking .mark', count: 4, label: '畫面上有四個數字' },
    { check: 'count', selector: '.notes li', count: 4, label: '底下有四則標註，一個數字對一則' },
    { check: 'text', selector: '.notes li:nth-child(3)', text: '原本的時段先留著', match: 'includes', label: '第 3 則說出畫面上看不到的事：改時間的途中，原本的時段還在' },
  ],
};

const widePage: WebExample = {
  id: 'ux13-wide', title: '窄的與寬的「我的預約」',
  description: '按預覽上面的寬度切換。320px 是小的手機，720px 像平板或電腦的視窗。兩種寬度的內容一樣多，只有位置不同。',
  files: { html: wire('我的預約，窄的與寬的', `    h1 { margin-bottom: 12px; font-size: 22px; line-height: 32px; }
    .cols { display: grid; gap: 24px; }
    @media (min-width: 600px) { .cols { grid-template-columns: 3fr 2fr; } }
${BOOKING}`, `  <h1>我的預約</h1>
  <main class="cols">
${mine()}
${PAST}
  </main>`) },
  widths: [320, 720],
  observe: [
    { do: 'resize', width: 320 },
    { check: 'box', selector: '.past', measure: 'top', value: 100, from: '.booking', op: 'min', label: '320px：排成一欄，「之前的預約」在下一次預約的下面' },
    { do: 'resize', width: 720 },
    { check: 'box', selector: '.past', measure: 'top', value: 0, from: '.booking', tolerance: 1, label: '720px：兩塊並排，上緣對齊' },
    { check: 'count', selector: '.past li', count: 2, label: '兩種寬度的內容一樣多，窄的沒有少' },
  ],
};

// ---- the panel exercise: screen A ---------------------------------------------------------------------------------------
const SIGN_UP = `<!DOCTYPE html>
<html lang="zh-Hant">
<head>
  <title>填寫註冊資料｜港灣運動中心</title>
  <style>
    body { margin: 0; font-family: sans-serif; color: #222222; background: #ffffff; }
    .screen { box-sizing: border-box; max-width: 320px; padding: 16px; }
    .heading { margin: 0 0 8px; font-size: 22px; line-height: 32px; }
    .login { margin: 0 0 16px; }
    .link { color: #222222; font-size: 16px; line-height: 24px; }
    .name { display: block; margin: 0; font-size: 16px; line-height: 24px; }
    .box { box-sizing: border-box; display: block; width: 100%; height: 44px; margin: 0; padding: 8px; border: 1px solid #767676; background: #ffffff; color: #222222; font-size: 16px; }
    .main { display: block; width: 100%; min-height: 48px; margin: 8px 0 0; padding: 8px; border: 0; font-family: inherit; font-weight: 700; }
  </style>
  <link rel="stylesheet" href="style.css">
</head>
<body>
  <form class="screen">
    <h1 class="heading">填寫註冊資料</h1>
    <p class="login"><a class="link" href="#login">已經是會員？登入</a></p>
    <div class="fields">
      <label class="name" for="who">姓名</label>
      <input class="box" id="who" type="text" autocomplete="name">
      <label class="name" for="mail">Email</label>
      <input class="box" id="mail" type="email" autocomplete="email">
      <label class="name" for="secret">密碼</label>
      <input class="box" id="secret" type="password" autocomplete="new-password">
    </div>
    <button class="main" type="button">寄驗證碼給我</button>
  </form>
</body>
</html>`;
const gap = (id: string, label: string, selector: string): WebControl => ({ id, label, target: { selector, property: 'margin-bottom' }, input: 'length', unit: 'px', min: 0, max: 32, step: 2 });
const CHECKS = {
  surface: '按鈕的底色和頁面至少 3:1，看得出一整塊（本課的規則）', text: '按鈕的文字達到 WCAG AA',
  size: '主要按鈕的字比登入連結大', weight: '主要按鈕的字比登入連結粗',
  group: '每個標籤和自己的欄位成一組（組間至少是組內的 2 倍）', grey: '按鈕的底色只用灰色（線框的規則）', greyText: '按鈕的文字只用灰色（線框的規則）',
};
const GOOD = { 'main-bg': '#333333', 'main-text': '#ffffff', 'main-size': 18, 'link-weight': 400, 'name-gap': 4, 'box-gap': 20 };
const mainExercise = designExercise({
  id: 'ux13-x-main', title: '讓畫面 A 的主要按鈕看得出來',
  statement: '這是畫面 A 的中擬真線框。文字都是真的，但第一眼看到的是粗體的「已經是會員？登入」，多數人要按的「寄驗證碼給我」反而最不明顯；三個標籤（姓名、Email、密碼）離上面和下面的欄位一樣遠，看不出是誰的。用控制項調整深淺、字級、字重與間距，讓主要按鈕最明顯，讓每個標籤和自己的欄位成一組。這還是線框，只用灰色。登入連結的字級固定是 16px。',
  hints: [
    '先眯起眼睛看：哪裡是一整塊深色？現在一塊也沒有。從按鈕的底色開始。',
    '底色變深之後，原本的灰字還讀得到嗎？底色和文字要一起想。',
    '讓主角明顯有兩邊可以動手：把主角加重，也把配角放輕。',
    '標籤是下面那個欄位的名字。比較標籤到欄位、欄位到下一個標籤這兩段距離，哪一段該大？',
  ],
  explanation: '參考解答：底色 #333333、白字、18px，登入連結改成一般字重，標籤和欄位相距 4px，欄位和下一個標籤相距 20px。原本的淺灰底 #e6e6e6 在白色頁面上只有 1.24:1，看不出是一塊；灰字 #767676 在上面是 3.63:1，不到一般文字的 4.5:1。改成深底白字之後兩個都是 12.63:1，按鈕成為畫面上唯一的深色塊。登入連結沒有被藏起來，它仍然是 16px 的深色字、有底線，只是不再和按鈕搶。間距從 12 與 12 改成 4 與 20，標籤就跟著自己的欄位走。別的答案也會通過，例如底色 #595959、字級 17px、間距 6 與 16。主次與分組屬於設計指引，沒有唯一的數字；文字的對比才是標準。',
  fixed: { html: SIGN_UP },
  design: {
    mode: 'beginner',
    controls: [
      { id: 'main-bg', label: '按鈕的底色', target: { selector: '.main', property: 'background-color' }, input: 'color' },
      { id: 'main-text', label: '按鈕的文字顏色', target: { selector: '.main', property: 'color' }, input: 'color' },
      { id: 'main-size', label: '按鈕的字級', target: { selector: '.main', property: 'font-size' }, input: 'length', unit: 'px', min: 12, max: 24, step: 1 },
      { id: 'link-weight', label: '登入連結的字重', target: { selector: '.link', property: 'font-weight' }, input: 'weight', values: [400, 700] },
      gap('name-gap', '標籤和自己欄位的間距', '.name'),
      gap('box-gap', '欄位和下一個標籤的間距', '.box'),
    ],
    initial: { 'main-bg': '#e6e6e6', 'main-text': '#767676', 'main-size': 14, 'link-weight': 700, 'name-gap': 12, 'box-gap': 12 },
  },
  solution: GOOD,
  steps: [
    { check: 'contrast', category: 'B', selector: '.main', part: 'background', min: 3, label: CHECKS.surface },
    { check: 'contrast', category: 'A', selector: '.main', label: CHECKS.text },
    { check: 'rank', category: 'C', selectors: ['.main', '.link'], by: 'font-size', label: CHECKS.size },
    { check: 'rank', category: 'C', selectors: ['.main', '.link'], by: 'font-weight', label: CHECKS.weight },
    { check: 'grouping', category: 'C', selector: '.fields > *', groups: [2, 2, 2], factor: 2, label: CHECKS.group },
    { check: 'color', category: 'B', selector: '.main', property: 'background-color', saturation: [0, 0], label: CHECKS.grey },
    { check: 'color', category: 'B', selector: '.main', property: 'color', saturation: [0, 0], label: CHECKS.greyText },
  ],
  mistakes: [
    { state: { ...GOOD, 'main-bg': '#e6e6e6', 'main-text': '#222222' }, why: '只把文字改成深色：字讀得到了（12.74:1），但淺灰的底在白色頁面上只有 1.24:1，按鈕還是融在頁面裡。讀得到，不等於第一眼看得到。', fails: CHECKS.surface },
    { state: { ...GOOD, 'main-bg': '#8c8c8c' }, why: '底色選了中間的灰：一塊看得出來，白字在上面卻只有 3.36:1，不到一般文字的 4.5:1，在太陽底下看手機的人讀不到。', fails: CHECKS.text },
    { state: { ...GOOD, 'main-bg': '#1e5bb8' }, why: '直接用了藍色：對比夠、也很明顯，但這樣看不出主次是排版做到的，還是顏色撐起來的；開會時大家也會開始談這個藍色好不好看。', fails: CHECKS.grey },
    { state: { ...GOOD, 'link-weight': 700 }, why: '只加強按鈕，登入連結仍然是粗體。兩個都重，第一眼就有兩個落點。配角放輕，主角才出得來。', fails: CHECKS.weight },
    { state: { ...GOOD, 'name-gap': 8, 'box-gap': 12 }, why: '兩段間距 8 與 12 有差，但差得不夠多，要仔細量才看得出標籤屬於哪一個欄位。', fails: CHECKS.group },
  ],
  height: 470,
});

// ---- Section 2: the pieces of screen A ----------------------------------------------------------------------------------
/** In no order. The name, Email and password fields may come in any order; so may why the form is here and the log-in link. */
const pieces: CaseScenario = {
  id: 'ux13-pieces', title: '畫面 A 要放的九樣東西',
  description: '來到這個畫面的人，剛在羽球場頁選了星期四 19:00，按下預約，還沒有登入。團隊把畫面 A「填寫註冊資料」要放的東西各寫成一張卡片，順序已經打亂。密碼的規則是示意的。',
  cards: [
    { id: 'c-pass', text: '欄位：密碼' },
    { id: 'c-btn', text: '按鈕「寄驗證碼給我」' },
    { id: 'c-email', text: '欄位：Email' },
    { id: 'c-back', text: '一句話：註冊完，會回到剛才選的星期四 19:00' },
    { id: 'c-rule', text: '密碼的規則：至少八個字' },
    { id: 'c-title', text: '標題「填寫註冊資料」' },
    { id: 'c-next', text: '一句話：按下按鈕後，六個數字的驗證碼會寄到 Email' },
    { id: 'c-name', text: '欄位：姓名' },
    { id: 'c-login', text: '連結「已經是會員？登入」' },
  ],
};

// ---- Section 3: the three layouts and eight situations ------------------------------------------------------------------
const LAYOUTS: CaseOption[] = [{ id: 'list', label: '甲 一欄' }, { id: 'grid', label: '乙 對照表' }, { id: 'steps', label: '丙 一次一題' }];
const layouts: CaseScenario = {
  id: 'ux13-layouts', title: '三張草圖，八種情況',
  description: '表裡用文字再說一次上面三張草圖各有什麼。底下的八種情況是團隊討論時列出來的，順序是亂的。',
  tables: [{
    id: 'three', title: '選時段的三張草圖', head: ['草圖', '畫面上有什麼', '要選幾次'],
    rows: [
      ['甲 一欄', '一天裡的每個時段一列，寫還有幾面；沒有場地編號', '選日期，選時段'],
      ['乙 對照表', '一天裡每個時段、八面場地各是空的還是有人訂；格子小', '選日期，選格子'],
      ['丙 一次一題', '一個畫面只有一個問題與三個大選項；看不到整天的情形', '要答三題'],
    ],
  }],
  cards: [
    { id: 's-team', text: '球隊聯絡人坐在電腦前，要在同一個時段找三面連在一起的場地。' },
    { id: 's-metro', text: '上班族在捷運上單手用手機，想知道星期四晚上哪些時段還有場地，哪一面都可以。' },
    { id: 's-first', text: '第一次自己上網訂場的人說，畫面上東西一多就不知道先按哪裡，多按幾次沒有關係。' },
    { id: 's-lamp', text: '場地管理組要替 3 號場換燈，想找出那一天 3 號場沒有人訂的時段。' },
    { id: 's-friend', text: '球友傳訊息問「週四晚上還有幾面？」，要用手機看一眼，把每個時段剩幾面回給對方。' },
    { id: 's-break', text: '家長一邊顧孩子一邊用手機訂場，常常被打斷，希望一次只決定一件事，回來時看得出停在哪裡。' },
    { id: 's-desk', text: '櫃台人員對著電腦接電話，對方一直改口：「5 號場呢？那 6 號場呢？晚一小時呢？」' },
    { id: 's-today', text: '學生下課後臨時想打球，用手機從早的時段往晚的看，哪個還有就訂哪個。' },
  ],
};
const LAYOUT_ANSWER = { 's-team': 'grid', 's-metro': 'list', 's-first': 'steps', 's-lamp': 'grid', 's-friend': 'list', 's-break': 'steps', 's-desk': 'grid', 's-today': 'list' };

// ---- Section 4: the sign-up flow's steps and the four screens -------------------------------------------------------------
const steps: CaseScenario = {
  id: 'ux13-steps', title: '註冊流程的十個步驟，與四張線框',
  description: '團隊把 UX12 的兩張註冊流程圖合起來，寫成十個步驟。線框只有四張，名稱與按鈕已經定案；每一張平常的樣子寫在第二張表裡，出狀況時的樣子還沒有寫進去。驗證碼十分鐘內有效（示意）。',
  tables: [
    {
      id: 'flow', title: '十個步驟', head: ['代號', '這一步發生什麼'],
      rows: [
        ['S1', '填好姓名、Email 與密碼'],
        ['S2', '查這個 Email 有沒有註冊過'],
        ['S3', '產生六個數字的驗證碼，寄到信箱'],
        ['S4', '收到信，把六個數字填進來'],
        ['S5', '讀到「驗證碼不對」，對照信再填一次'],
        ['S6', '讀到「舊的過期了，新的已經寄出」，去收新的信'],
        ['S7', '讀到這個 Email 有帳號了，決定要登入還是重設密碼'],
        ['S8', '把新會員的資料存起來'],
        ['S9', '知道註冊成功，看到剛才選的時段還在'],
        ['S10', '還沒有開始填，想起自己早就是會員，改去登入'],
      ],
    },
    {
      id: 'screens', title: '四張線框平常的樣子', head: ['畫面', '有什麼', '按鈕與連結'],
      rows: [
        ['A 填寫註冊資料', '姓名、Email、密碼', '「寄驗證碼給我」「已經是會員？登入」'],
        ['B 輸入驗證碼', '寄到哪一個 Email；一個填六個數字的欄位', '「確認」「重寄驗證碼」'],
        ['C 這個 Email 已經註冊過', '說明這個 Email 有帳號', '「登入」「重設密碼」'],
        ['D 註冊完成', '剛才選的日期與時段', '「回到剛才的預約」'],
      ],
    },
  ],
};
const STEP_ROWS: CaseOption[] = [
  { id: 'S1', label: 'S1 填三項資料' }, { id: 'S2', label: 'S2 查 Email' }, { id: 'S3', label: 'S3 寄驗證碼' }, { id: 'S4', label: 'S4 填六個數字' },
  { id: 'S5', label: 'S5 讀到數字不對' }, { id: 'S6', label: 'S6 讀到過期了' }, { id: 'S7', label: 'S7 讀到有帳號了' }, { id: 'S8', label: 'S8 存會員資料' },
  { id: 'S9', label: 'S9 知道成功了' }, { id: 'S10', label: 'S10 改去登入' },
];
const SCREENS: CaseOption[] = [{ id: 'A', label: 'A 填資料' }, { id: 'B', label: 'B 驗證碼' }, { id: 'C', label: 'C 註冊過' }, { id: 'D', label: 'D 完成' }, { id: 'none', label: '不用畫面' }];
/** Each step's one place. */
const PLACE: Record<string, string> = { S1: 'A', S2: 'none', S3: 'none', S4: 'B', S5: 'B', S6: 'B', S7: 'C', S8: 'none', S9: 'D', S10: 'A' };
const placed = (change: Record<string, string> = {}) => Object.fromEntries(Object.entries({ ...PLACE, ...change }).map(([row, column]) => [`${row}|${column}`, 'here']));

// ---- Section 6: twelve annotations ----------------------------------------------------------------------------------------
const KINDS: CaseOption[] = [{ id: 'act', label: '行為' }, { id: 'content', label: '內容' }, { id: 'limit', label: '限制' }, { id: 'vague', label: '說得不夠' }];
const annotations: CaseScenario = {
  id: 'ux13-notes-list', title: '四張註冊線框上的十二則標註',
  description: '設計師、營運組與廠商各自在線框上寫了標註。這裡把它們抄在一起，順序是亂的，也還沒有標出是哪一種。數字都是示意的。',
  cards: [
    { id: 'n-six', text: '畫面 B 的欄位：只收數字，剛好六個，打不進第七個。' },
    { id: 'n-mail', text: '畫面 B 的 Email：取自使用者剛才在畫面 A 填的那一個。' },
    { id: 'n-easy', text: '畫面 A 的按鈕：要好按。' },
    { id: 'n-send', text: '「寄驗證碼給我」：按下後變成「寄送中…」，寄出後換到畫面 B。' },
    { id: 'n-ten', text: '驗證碼：寄出後十分鐘內有效，過了就不能用。' },
    { id: 'n-wrong', text: '畫面 B 出錯時：要好好處理。' },
    { id: 'n-slot', text: '畫面 D 的日期與時段：取自註冊之前選的那一個。' },
    { id: 'n-return', text: '「回到剛才的預約」：按下後回到羽球場頁，原本的時段仍然是選好的。' },
    { id: 'n-tone', text: '畫面 C 的說明：語氣要親切，不要太長。' },
    { id: 'n-name', text: '姓名：最多 30 個字，空白不能送出。' },
    { id: 'n-keep', text: '驗證碼填錯時：留在畫面 B，欄位下面出現一行說明。' },
    { id: 'n-staff', text: '畫面 A 標題下面的那句話：文字由營運組提供，上線前由營運組定稿。' },
  ],
};
const NOTE_ANSWER = { 'n-six': 'limit', 'n-mail': 'content', 'n-easy': 'vague', 'n-send': 'act', 'n-ten': 'limit', 'n-wrong': 'vague', 'n-slot': 'content', 'n-return': 'act',
  'n-tone': 'vague', 'n-name': 'limit', 'n-keep': 'act', 'n-staff': 'content' };

const exercises: CaseExercise[] = [
  {
    id: 'ux13-x-order', kind: 'order', scenario: 'ux13-pieces', title: '排出畫面 A 的先後',
    statement: '把「畫面 A 要放的九樣東西」由上到下排好。只依四條規則決定先後：標題先說這是哪裡；做完會怎樣，在開始填之前說；不必填的人，在開始填之前就能離開；填一欄或按按鈕之前要知道的事，放在那一欄或那個按鈕的前面。規則沒有提到的先後，怎麼排都可以。',
    items: ['c-pass', 'c-btn', 'c-email', 'c-back', 'c-rule', 'c-title', 'c-next', 'c-name', 'c-login'],
    before: [
      ['c-title', 'c-back'], ['c-title', 'c-login'], ['c-title', 'c-rule'], ['c-title', 'c-next'],
      ['c-back', 'c-name'], ['c-back', 'c-email'], ['c-back', 'c-pass'],
      ['c-login', 'c-name'], ['c-login', 'c-email'], ['c-login', 'c-pass'],
      ['c-rule', 'c-pass'], ['c-name', 'c-btn'], ['c-email', 'c-btn'], ['c-pass', 'c-btn'], ['c-next', 'c-btn'],
    ],
    hints: [
      '先找出「開始填」的界線在哪裡，再問：哪幾張卡片要在這條線之前？',
      '已經有帳號的人，讀到哪裡就可以停下來了？',
      '兩張「一句話」說的是不同時候的事：一張說整個註冊做完之後，一張說按下這個按鈕之後。',
    ],
    explanation: '一種排法是：標題、註冊完會回到星期四 19:00、已經是會員？登入、姓名、Email、密碼的規則、密碼、按下後驗證碼會寄到 Email、按鈕。標題之後的兩張可以對調，三個欄位的先後也都可以換，只要規則在密碼前面。把「會回到剛才選的時段」放在前面，是因為 UX01 的上班族曾經在重新登入之後弄丟選好的時段；先說清楚，人才敢往下填。「已經是會員？登入」放在欄位前面，有帳號的人就不會填了三欄才發現不用填。不少網站把這個連結放在按鈕下面，欄位很少時也說得通；本題依「不必填的人先離開」這條規則，所以放在前面。',
    mistakes: [
      { answer: { order: 'c-title,c-back,c-name,c-email,c-rule,c-pass,c-next,c-btn,c-login' }, rule: 'order.before', why: '把登入連結放在最後，是很常見的排法；但有帳號的人會先填完三欄，才看到自己不必填。' },
      { answer: { order: 'c-title,c-back,c-login,c-name,c-email,c-pass,c-rule,c-next,c-btn' }, rule: 'order.before', why: '規則放在密碼欄的後面：由上往下填的人，打完了才知道要八個字，只好回頭重打。' },
      { answer: { order: 'c-title,c-login,c-name,c-email,c-rule,c-pass,c-next,c-btn,c-back' }, rule: 'order.before', why: '把「會回到剛才選的時段」留到最後才說：擔心時段不見的人，在填第一欄之前就想知道，等不到畫面的最底下。' },
      { answer: { order: 'c-title,c-back,c-login,c-name,c-email,c-rule,c-pass,c-btn,c-next' }, rule: 'order.before', why: '先放按鈕，再說按下去會怎樣；要不要按，是在看到按鈕的時候決定的。' },
    ],
  },
  {
    id: 'ux13-x-layouts', kind: 'classify', scenario: 'ux13-layouts', title: '哪一張草圖適合這個情況',
    statement: '替八種情況各選一張最合適的草圖。比較時依序看兩件事：第一，這個人需要的資訊，草圖上看得到嗎；第二，需要的都看得到時，選要看的東西與要按的次數比較少的那一張。如果情況裡明白說了怕東西太多，或希望一次只決定一件事，就以這一點為準。',
    items: Object.keys(LAYOUT_ANSWER), categories: LAYOUTS, answer: LAYOUT_ANSWER,
    hints: [
      '先圈出每個情況裡一定要知道的事：是幾點、剩幾面，還是某一面場地？',
      '只有一張草圖看得到場地編號。哪幾種情況少了它就做不成？',
      '剩下的情況，再看這個人說自己怕什麼、有沒有說希望怎麼做。',
    ],
    explanation: '乙對照表適合三種要看場地編號的情況：找三面連在一起的場地、找 3 號場的空檔、電話裡一直換場地與時間；而且三種都在電腦前或要比對整天，格子小比較不是問題。甲一欄適合只在意幾點、剩幾面的人：捷運上的上班族、替球友看剩幾面的人，以及臨時想打球的學生；乙也查得出來，但要自己數 ○，格子在手機上也難按。丙一次一題適合說了怕東西太多的人，以及常被打斷、希望一次只決定一件事的家長，代價是多按兩次。所以「哪一張最好」沒有答案，要先說是誰、在什麼情況下用。團隊可以拿甲當手機的起點，把乙留給櫃台的電腦；丙的想法也能借用，例如讓甲先只問日期。',
    mistakes: [
      { answer: { ...LAYOUT_ANSWER, 's-friend': 'grid' }, rule: 'classify.category', why: '覺得對照表的資訊最完整就選它；這個人只要每個時段剩幾面，用乙得在小格子裡自己數。' },
      { answer: { ...LAYOUT_ANSWER, 's-desk': 'list' }, rule: 'classify.category', why: '看到要查時段就選一欄；對方問的是 5 號場、6 號場，草圖甲上沒有場地編號，答不出來。' },
      { answer: { ...LAYOUT_ANSWER, 's-first': 'list' }, rule: 'classify.category', why: '以為按的次數越少越好；這個人說了多按幾次沒有關係，怕的是一次看到太多東西。' },
      { answer: { ...LAYOUT_ANSWER, 's-today': 'steps' }, rule: 'classify.category', why: '以為用手機就要一次一題；這個人想從早看到晚，丙看不到整天的情形，還要多答兩題。' },
    ],
  },
  {
    id: 'ux13-x-steps', kind: 'matrix', scenario: 'ux13-steps', title: '流程的每一步，畫在哪一張線框上',
    statement: '依「註冊流程的十個步驟，與四張線框」，替每一步找一個地方，在那一格填「在這裡」。使用者在哪一個畫面上讀、填或選，就放在那一個畫面；只是同一個畫面換了樣子的，也放在那一個畫面；沒有人會停下來看、由系統自己做的，放在「不用畫面」。每一步只放一個地方。',
    rows: STEP_ROWS, columns: SCREENS, values: [{ id: 'here', label: '在這裡' }],
    rules: [
      { rule: 'count', label: '每一步恰好放在一個地方', per: 'row', value: 'here', min: 1, max: 1 },
      // A count on the one right cell, as in UX01: a cell rule's message would name the column.
      ...Object.entries(PLACE).map(([row, column]) => ({ rule: 'count' as const, label: `${row}：放在對的地方`, per: 'row' as const, lines: [row], of: [column], value: 'here', min: 1 })),
    ],
    reference: placed(),
    hints: [
      '先替每一步找主詞：做這件事的是人，還是系統？',
      '有兩步是讀到一句說明之後，再做一次或再等一次。讀的時候，眼睛停在哪一個畫面上？',
      '「讀到有帳號了」和「自己想起來」的人，看到的是同一個畫面嗎？對照第二張表的按鈕與連結。',
    ],
    explanation: '填三項資料在 A；填六個數字在 B。數字不對和過期了也都在 B：那一句說明出現在同一個畫面上，使用者還是要在同一個欄位填，所以它們是 B 的兩個狀態，不是兩張新的畫面。讀到 Email 有帳號了在 C，因為這時要做的事完全不同，要選登入或重設密碼。知道成功了在 D。還沒有填就想起自己是會員的人，按的是 A 上面的「已經是會員？登入」，不會走到 C；C 是填完送出、系統查到之後才出現的。查 Email、寄驗證碼與存會員資料由系統做，不用畫面。不過系統在忙的時候，使用者還在等：寄送中與儲存中的樣子，要當成前一個畫面的狀態畫出來，並寫成標註。',
    mistakes: [
      { answer: placed({ S5: 'none' }), rule: 'matrix.count', why: '覺得只是一行字，不算畫面；這行字就是填錯的人要看的東西，不畫出來，就沒有人決定它寫什麼、放在哪裡。' },
      { answer: placed({ S6: 'A' }), rule: 'matrix.count', why: '以為過期就要從頭來：姓名、Email 與密碼都沒有錯，只需要新的驗證碼，人一直留在 B。' },
      { answer: placed({ S2: 'A' }), rule: 'matrix.count', why: '因為是按下 A 的按鈕才開始查，就放在 A；查的是系統，使用者看不到，也不用做任何事。' },
      { answer: placed({ S10: 'C' }), rule: 'matrix.count', why: '看到「已經是會員」就想到 C；C 要填完送出之後才會出現，這個人一個字都還沒有填。' },
    ],
  },
  {
    id: 'ux13-x-notes', kind: 'classify', scenario: 'ux13-notes-list', title: '這則標註說的是什麼',
    statement: '把十二則標註分成四類。「行為」說按下去或某件事發生時，畫面會怎麼變。「內容」說這裡的字或資料從哪裡來、由誰提供。「限制」說可以填什麼、最多多少、多久有效。如果讀完還不知道要做成什麼樣子，必須再去問寫的人，就放進「說得不夠」，不管它想說的是哪一件事。',
    items: Object.keys(NOTE_ANSWER), categories: KINDS, answer: NOTE_ANSWER,
    hints: [
      '先挑出說得不夠的：兩位工程師各自照著做，會不會做出不一樣的東西？',
      '剩下的，找關鍵的字：有「按下後」「出現」的、有「取自」「提供」的、有數字或範圍的。',
      '同樣說到驗證碼，有的說它多久有效，有的說填錯之後畫面怎麼變。',
    ],
    explanation: '行為三則：寄驗證碼的按鈕按下後的變化、從 D 回到羽球場頁、驗證碼填錯時留在 B。內容三則：B 的 Email 取自 A、D 的時段取自註冊之前選的、標題下面那句話由營運組提供；最後一則沒有寫出定稿的文字，但說清楚了要找誰、什麼時候要有。限制三則：六個數字、十分鐘、姓名最多 30 個字。說得不夠的三則看起來都很有道理，卻沒有人能照著做。「要好按」可以改成「高度至少 48px，和畫面一樣寬」；「要好好處理」可以改成「填錯時留在畫面 B，欄位下面出現一行說明」，正好就是另一則標註；「語氣要親切」可以改成直接寫出那句話，怎麼寫是 IXD13 的主題。',
    mistakes: [
      { answer: { ...NOTE_ANSWER, 'n-wrong': 'act' }, rule: 'classify.category', why: '說的是出錯時，就當成行為；但「好好處理」沒有說畫面會變成什麼樣子，還是得再問一次。' },
      { answer: { ...NOTE_ANSWER, 'n-ten': 'act' }, rule: 'classify.category', why: '看到「寄出後」就當成行為；這一則規定的是驗證碼多久有效，沒有說畫面怎麼變。' },
      { answer: { ...NOTE_ANSWER, 'n-tone': 'content' }, rule: 'classify.category', why: '談的是文字，就當成內容；它沒有說文字從哪裡來、由誰提供，兩個人各寫一句，都可以說自己很親切。' },
      { answer: { ...NOTE_ANSWER, 'n-mail': 'limit' }, rule: 'classify.category', why: '把「剛才在畫面 A 填的那一個」當成限制；它沒有規定能填什麼，說的是這裡的 Email 從哪裡來。' },
    ],
  },
];

export const UX13: LessonContent = {
  lessonId: 'UX13',
  motivation: 'UX12 的流程圖上有一步「輸入驗證碼」。設計師想的是一個欄位加一個按鈕，廠商的工程師以為六個數字要分成六格，營運組的人問：「沒有收到信的話，要按哪裡？」三個人看著同一張圖，想的是三個不同的畫面。用方框和文字把畫面畫出來，大家才能指著同一個東西討論，這就是線框圖。這一課把註冊流程變成四張線框：先想清楚畫面上要有什麼，再快速畫幾種排法，最後畫成可以討論、可以拿去請人試用的樣子，並寫下圖上看不出來的事。',
  sections: [
    {
      id: 'ux13-what', title: '線框圖決定什麼，不決定什麼',
      blocks: [
        { type: 'p', text: '線框圖（wireframe）是用方框、線條與文字畫出來的一個畫面。它回答兩個問題：這個畫面上有什麼？哪一樣在前、哪一樣在後？它不回答好不好看，所以沒有顏色、沒有照片，也不挑字型。SA14 用表格寫過一張線框圖，這一課真的把它畫出來。' },
        { type: 'p', text: '有三樣東西常被混在一起：' },
        { type: 'table', head: ['名稱', '回答什麼', '拿來做什麼'], rows: [
          ['線框圖', '有什麼，先後與主次', '討論內容與排法'],
          ['原型', '走不走得通，找不找得到', '讓人試著操作'],
          ['視覺稿', '顏色、字型與圖片', '決定外觀'],
        ] },
        { type: 'p', text: '線框圖和原型很近。把幾張線框接起來，讓人按一個按鈕就換到下一張，它就成了一個擬真度低的原型；擬真度（fidelity）是它有多像真的產品，IXD03 已經談過。這一課只談怎麼把一張一張的畫面畫好。' },
        { type: 'p', text: '為什麼不一開始就畫漂亮？因為內容和先後最常改，外觀做得越細，改起來越捨不得。營運組看到一張配好顏色的畫面，也容易以為已經定案，只敢說「藍色再深一點」，不會說「這裡少了重寄驗證碼」。' },
        { type: 'callout', tone: 'warning', title: '沒有說這張圖要決定什麼', text: '把灰色的線框圖放上螢幕，沒有先說明，會議很可能變成「什麼時候會上色」。開始之前先說一句：「今天只看內容齊不齊、先後對不對，外觀之後再談。」談到外觀的意見先記下來，等到畫視覺稿時再拿出來。' },
      ],
    },
    {
      id: 'ux13-content', title: '內容優先：先列清單，再畫方框',
      blocks: [
        { type: 'p', text: '打開繪圖工具，最順手的動作是拉方框：上面一張大圖，下面三張卡片。框拉好了才想裡面放什麼，內容就得遷就方框。內容優先（content first）把順序倒過來：先用文字列出使用者在這個畫面要知道什麼、要做什麼，排好先後，然後才畫框。' },
        { type: 'p', text: '以「我的預約」為例。櫃台每週約有三十通電話在問「我到底有沒有訂到」（UX01），打開這一頁的人多半也是來問這件事的。把心裡的問題依序寫下來：' },
        { type: 'table', head: ['先後', '心裡的問題', '畫面上的內容'], rows: [
          ['1', '我有沒有訂到？', '「已訂到」'],
          ['2', '哪一天、幾點？', '星期四 19:00–20:00'],
          ['3', '到了要去哪裡？', '羽球場，3 號場'],
          ['4', '臨時不能去怎麼辦？', '「改時間」「取消預約」'],
          ['5', '打電話時要報什麼？', '確認編號'],
          ['6', '上次是哪一天？', '之前的預約'],
        ] },
        { type: 'p', text: '一個方框都還沒有畫，版面的大問題已經回答了一半：「已訂到」要在最上面，之前的預約在最下面。這張表也說出什麼不用放。球場的照片回答不了任何一個問題，就不必替它留位置。' },
        { type: 'p', text: '要使用者填資料的畫面，多半有很多東西想擠到前面。排先後時，依序用四條規則（本課的規則）：' },
        { type: 'list', ordered: true, items: [
          '標題先說這是哪裡。',
          '做完會怎樣，在開始填之前說。人先知道為什麼要填，才願意填。',
          '不必填的人，在開始填之前就能離開。例如圖書館的續借表單，只想查到期日的人不用填任何東西，去查詢的連結就放在第一個欄位前面。',
          '填一欄或按按鈕之前要知道的事，放在那一欄或那個按鈕的前面。',
        ] },
        { type: 'p', text: '下面是註冊流程的第一個畫面要放的東西。練習會請你依這四條規則排出先後。' },
        { type: 'example', id: 'ux13-pieces' },
        { type: 'callout', tone: 'warning', title: '用假字把方框填滿', text: '沒有內容時，有人會填上「標題標題標題」或一段沒有意思的假字，讓畫面看起來完整。假字永遠剛好放得下，所以問題會一直藏到上線前：真的課程名稱比較長，真的說明有三句。內容還沒定時，寫一句「這裡說明會寄到哪個 Email」，也比假字有用，因為它說出了這裡該放什麼。' },
      ],
    },
    {
      id: 'ux13-low', title: '低擬真線框：畫得快，才丟得掉',
      blocks: [
        { type: 'p', text: '低擬真線框（low-fidelity wireframe）只有方框、線條和幾個關鍵字，一張花幾分鐘，畫在紙上或白板上就好。一長段說明用幾條橫線代替，按鈕是一個寫了字的方框。它的好處不只是快，而是畫錯了不心疼，可以整張丟掉。' },
        { type: 'p', text: '第一個想到的排法，常常只是最熟悉的排法。所以先畫三張真的不一樣的，再選。「不一樣」指的是組織內容的方式不同，例如依時間排、依場地排，或拆成一題一題問；把同一個按鈕從上面搬到下面，不算第二種排法。三張是本課的做法，不是固定的數字。' },
        { type: 'p', text: '下面三張都是「租羽球場」裡選時段的畫面，用的是同一天晚上的資料（示意）。' },
        { type: 'example', id: 'ux13-low-list' },
        { type: 'example', id: 'ux13-low-grid' },
        { type: 'example', id: 'ux13-low-steps' },
        { type: 'p', text: '三張放在一起，不要問「喜歡哪一張」，要問：「誰、在哪裡、想找什麼的時候，哪一張最合適？」先看需要的資訊在不在畫面上，再看要花多少力氣找、要按幾次。同一張草圖，對一種情況很好，對另一種情況可能連答案都沒有。' },
        { type: 'example', id: 'ux13-layouts' },
        { type: 'p', text: '選好之後，在草圖旁邊寫一句為什麼選它、放棄了什麼。過兩個月有人問「為什麼不用對照表」，答案還在。沒有選上的草圖也先留著：另一種使用者、另一種裝置，可能正好用得到。' },
        { type: 'callout', tone: 'warning', title: '一張草圖畫兩天', text: '用尺把線條拉直、替每個方框對齊，草圖就不再是草圖了。花了兩天的圖，別人不好意思批評，自己也捨不得換。覺得越畫越細時就停手，改去畫另一種排法。' },
      ],
    },
    {
      id: 'ux13-flow', title: '從流程到畫面：哪些步驟要畫',
      blocks: [
        { type: 'p', text: '一個流程有很多步驟，不是每一步都要一張線框。拿著 UX12 的流程圖，一步一步問：使用者會停下來讀、填或選嗎？答案有三種：' },
        { type: 'table', head: ['答案', '怎麼畫'], rows: [
          ['會，而且要做的事和前一步不同', '一張新的畫面'],
          ['會，但還在同一個畫面上，只是多了一句說明或換了樣子', '同一個畫面的一個狀態'],
          ['不會，是系統在背後做的', '不用畫面'],
        ] },
        { type: 'p', text: '狀態（state）是同一個畫面在不同情況下的樣子。例如表單有平常的樣子、有一欄填錯的樣子、正在送出的樣子。標題和欄位都還在原處，使用者知道自己沒有離開。' },
        { type: 'p', text: '用「重設密碼」走一遍。忘記密碼的會員要經過七個步驟：' },
        { type: 'table', head: ['步驟', '誰會停下來', '畫在哪裡'], rows: [
          ['填註冊時用的 Email', '使用者', '畫面一「忘記密碼」'],
          ['寄出重設的連結', '沒有人', '不用畫面'],
          ['讀到「信寄出了」', '使用者', '畫面二「請去收信」'],
          ['從信裡進來，填兩次新密碼', '使用者', '畫面三「設定新密碼」'],
          ['讀到「兩次不一樣」，再填', '使用者', '畫面三的一個狀態'],
          ['存好新的密碼', '沒有人', '不用畫面'],
          ['讀到「密碼改好了」', '使用者', '畫面四「改好了」'],
        ] },
        { type: 'p', text: '七個步驟，四個畫面，其中一個畫面多畫一個狀態。畫面三的樣子如下。第三種「儲存中」不在表裡，它是從「存好新的密碼」來的：系統的步驟不用自己的畫面，但是使用者會等，等的時候要看得出系統在忙。' },
        { type: 'example', id: 'ux13-states' },
        { type: 'p', text: 'UX12 說過，例外路徑上的步驟也要畫。現在可以說得更準：它們有的是一張新的畫面，有的是原來那個畫面的一個狀態，但沒有一個可以省略。反過來，畫面也會補上流程圖漏掉的東西。UX12 的圖在系統建立帳號之後，直接回到預約頁；變成畫面時，團隊發現使用者看不到「成功了」，所以多加了一張「註冊完成」。' },
        { type: 'example', id: 'ux13-steps' },
        { type: 'callout', tone: 'warning', title: '只畫順利的那幾張', text: '四張漂亮的線框，每一張都假設使用者填對了。寫程式的人做到填錯的時候，只好自己決定說明寫什麼、放在哪裡、填過的資料留不留。錯誤的樣子不是細節，要和平常的樣子一起畫；訊息怎麼寫，再看 IXD04。' },
      ],
    },
    {
      id: 'ux13-mid', title: '中擬真線框：真的文字、真的間距，還是灰色',
      blocks: [
        { type: 'p', text: '排法選定之後，把那一張畫仔細，就是中擬真線框（mid-fidelity wireframe）。它和低擬真線框差在三件事：' },
        { type: 'table', head: ['比較', '低擬真', '中擬真'], rows: [
          ['文字', '橫線和幾個關鍵字', '真的標題、說明與按鈕文字'],
          ['字級與間距', '大概就好', '接近真的，看得出主次與分組'],
          ['顏色', '沒有', '只有灰色'],
          ['適合', '比較幾種排法', '討論細節，請人試用'],
        ] },
        { type: 'example', id: 'ux13-fidelity' },
        { type: 'p', text: '用真的文字，才看得出放不放得下、讀不讀得懂。低擬真的方框寫著「哪一天、幾點」，看不出問題；換成「星期四 19:00–20:00」，才知道這一行用大字會不會折成兩行。按鈕寫「送出」和寫「寄驗證碼給我」，使用者猜到的下一步也不一樣。' },
        { type: 'p', text: '只用灰色有兩個理由。第一，主次要先靠大小、粗細、深淺與位置排出來（UI02）；在灰色下找不到主要按鈕，表示排法有問題，上了顏色只是蓋住它。第二，品牌的顏色一出現，大家就會開始談顏色。灰色也不能淡到讀不到，文字和底色的對比仍然要達到 WCAG（無障礙的國際標準）的 AA 級：一般大小的文字至少 4.5:1；怎麼算，SA14 示範過。' },
        { type: 'p', text: '一個畫面通常只有一個主要動作，也就是多數人來到這裡要做的那一件事。讓它成為最明顯的一個，其他動作放輕，但要看得到。間距也在說話：靠得近的東西，看起來是一組（UI04）。欄位很多的畫面，標籤（寫在欄位上面的名稱，例如「姓名」）離自己的欄位，要比離別的欄位近。練習會請你修好一張主次與分組都不對的中擬真線框。' },
        { type: 'callout', tone: 'note', title: '「中擬真」沒有統一的界線', text: '低、中、高擬真是習慣的說法，不是標準。有的團隊在低擬真就放真的文字，有的團隊在中擬真還留著一些假字。上面的表是本課的分法；和別人合作時，直接說「這一版的文字是真的，顏色還沒有決定」，比說「這是中擬真」更清楚。' },
        { type: 'callout', tone: 'warning', title: '先上品牌色，讓大家有感覺', text: '顏色讓畫面很快就像成品，也讓人以為已經做完。更大的問題是，顏色會替沒有排好的主次掩護：藍色的按鈕當然很明顯，但是同一頁再多兩個藍色按鈕，主次就不見了。先讓灰色的版本站得住。' },
      ],
    },
    {
      id: 'ux13-notes', title: '標註：寫下圖上看不出來的事',
      blocks: [
        { type: 'p', text: '線框是某一瞬間的樣子。按下去會怎樣、字從哪裡來、太長時怎麼辦，圖上都看不出來。標註（annotation）是寫在線框旁邊的說明：在畫面上放一個數字，在旁邊寫同樣數字的一則話。常用的有三種：' },
        { type: 'table', head: ['種類', '回答什麼'], rows: [
          ['行為', '按下去，或某件事發生時，畫面怎麼變？'],
          ['內容', '這裡的字或資料從哪裡來，由誰提供？'],
          ['限制', '可以填什麼、最多多少、多久有效？超過時怎樣？'],
        ] },
        { type: 'example', id: 'ux13-annotated' },
        { type: 'p', text: '一則標註夠不夠清楚，可以這樣檢查：兩位工程師各自照著做，會做出一樣的東西嗎？「日期太長時要注意」，一個人會截斷，另一個人會縮小字。「一行放不下就排成兩行，不可以截斷」，兩個人就會做成一樣的。' },
        { type: 'p', text: '圖上已經看得出來的事不用寫。「這裡有一個按鈕」「標題在最上面」只會讓真正要緊的幾則被淹沒。也不要把標註當成補救：如果要寫一段話解釋這個按鈕是做什麼的，該改的多半是按鈕上的字，因為使用者看不到標註。' },
        { type: 'example', id: 'ux13-notes-list' },
        { type: 'callout', tone: 'warning', title: '把標註寫成願望', text: '「要快」「要直覺」「要讓人安心」寫的時候沒有人會反對，做的時候每個人的做法都不同。把願望改成看得見的事：「按下後一秒內沒有結果，就顯示『處理中…』」（示意）。寫不出來，表示這件事還沒有決定，就寫「待決定」和負責決定的人，不要用好聽的話蓋過去。' },
      ],
    },
    {
      id: 'ux13-narrow', title: '窄的也要畫，再交給下一步',
      blocks: [
        { type: 'p', text: '設計師在寬的螢幕上畫圖，使用者卻常在捷運上用手機看。同一個畫面至少畫兩種寬度：一張窄的、一張寬的。先畫窄的比較容易，因為窄的畫面只放得下一欄，什麼在上、什麼在下一定要決定，而內容清單已經排好了先後。寬的畫面再想哪幾塊可以並排。' },
        { type: 'example', id: 'ux13-wide' },
        { type: 'p', text: '換寬度時，改的是位置，不是內容。手機上的人同樣要改時間、同樣要找確認編號；把東西從窄的畫面拿掉，等於要這些人回家再開一次電腦。放不下時，先回到內容清單，問它是不是在兩種寬度都不需要。畫面怎麼隨寬度改變，是響應式設計島的主題。' },
        { type: 'p', text: '線框交出去之前，對照這張清單：' },
        { type: 'list', items: [
          '每個畫面都有一張內容清單，畫面上的先後和清單一致。',
          '流程裡使用者會停下來的每一步，都找得到一個畫面或一個狀態，錯誤的也在。',
          '文字是真的，或寫明這裡要放什麼、由誰提供。',
          '在灰色下，一眼看得出主要動作。',
          '圖上看不出來的行為、內容與限制，都有標註；還沒決定的，寫了由誰決定。',
          '窄的和寬的都有，內容一樣多。',
        ] },
        { type: 'p', text: '檢查完，把四張註冊的線框依流程接起來，從頭按一遍，再拿給一個沒有參與的人，請這個人邊看邊說「現在可以做什麼」。線框通過了這張清單，只表示我們想得夠清楚，不表示使用者用得了。下一課 UX14 會請使用者來試用原型，看看哪裡卡住。' },
        { type: 'callout', tone: 'warning', title: '「手機版之後再說」', text: '先把寬的畫面全部定案，再要求「縮成手機版」，常常發現三欄的內容沒有人說過誰先誰後，只好縮小字或藏進選單。窄的畫面不是縮小的版本，它是檢查先後有沒有想清楚的地方。' },
      ],
    },
  ],
  examples: [],
  exercises: [],
  quiz: [
    {
      id: 'ux13-q-colour', prompt: '設計師把「我的預約」的線框圖拿給營運組看。有人說：「灰灰的不好看，按鈕應該用運動中心的藍色。」怎麼回應最好？',
      options: [
        '馬上把按鈕改成藍色，大家看得順眼了，才會願意討論這一頁的內容',
        '先把意見記下來，請大家先看內容齊不齊、先後對不對',
        '請提意見的人挑幾種藍色，這次會議就投票選出一種',
        '說明線框圖不處理外觀，這一類的意見以後都不用提出來',
      ],
      answer: 1, explanation: '線框圖這時要決定的是有什麼、先後如何，所以先把討論拉回內容；顏色的意見沒有錯，只是時候還沒到，記下來，畫視覺稿時就用得上。馬上改成藍色或投票選顏色，會讓整場會議都在談外觀；請對方以後不用提，等於丟掉一個遲早要處理的意見。',
    },
    {
      id: 'ux13-q-content', prompt: '廠商先畫好一張橫幅大圖和三張卡片，再來問營運組：「這三張卡片要放什麼？」依照內容優先，現在該做哪一件事？',
      options: [
        '替三張卡片先填上假字，等版面定案之後再換成真的',
        '多加一張卡片，替以後可能出現的內容先留好位置',
        '寫下使用者在這一頁要知道什麼，排好先後再畫框',
        '找三個類似的網站，看看別人的卡片裡放了些什麼',
      ],
      answer: 2, explanation: '「要放什麼」應該由使用者的問題決定，不是由方框的數目決定；列完清單，可能發現根本不需要三張卡片。填假字會把這個問題藏起來，多留一張卡片是繼續讓內容遷就方框；別人的網站可以參考，但別人的使用者問的不一定是同樣的問題。',
    },
    {
      id: 'ux13-q-layouts', prompt: '選時段的第一張低擬真線框依時間排成一欄，大家都說不錯。同事建議選定之前再畫兩張。這兩張怎麼畫最有幫助？',
      options: [
        '排法不變，把每一列的按鈕改放到最上面，或改放到最下面',
        '換一種組織內容的方式，例如改成依場地來排',
        '排法不變，一張用深灰色的方框，一張用淺灰色的方框',
        '把第一張重畫兩次，線條拉直，再補上真的文字與間距',
      ],
      answer: 1, explanation: '多畫幾張，是為了看見不同排法各自的好處與代價，所以組織內容的方式要不同。搬動按鈕或換深淺，三張其實是同一種排法，比較不出什麼；把第一張越畫越細，只會讓人更捨不得換，那是選定之後才做的事。',
    },
    {
      id: 'ux13-q-waiting', prompt: '按下「確認預約」之後，系統要花大約三秒檢查時段是不是還空著。這一步在線框上怎麼處理？',
      options: [
        '多畫一張「檢查時段」的畫面，列出系統正在比對的資料',
        '完全不用管，因為這是系統自己做的，使用者什麼也看不到',
        '在原來的畫面多畫一個狀態：按鈕變成「確認中…」',
        '在預約完成的畫面上加一行字，說明剛才為什麼等了三秒',
      ],
      answer: 2, explanation: '檢查是系統做的，不需要自己的畫面；但使用者這三秒還在原來的畫面上等，要看得出按下去有反應，所以畫成那個畫面的一個狀態。多一張畫面，使用者沒有事可做；完全不管，人會以為沒按到而再按一次；事後才說明，等的時候已經來不及了。',
    },
    {
      id: 'ux13-q-state', prompt: '報名瑜伽課的表單，人數填了 0。流程圖上這一步寫著「說明人數至少是 1，回去改」。線框該怎麼畫？',
      options: [
        '同一張表單的另一個狀態：人數欄旁邊多一行說明',
        '一張新的錯誤畫面，寫上說明，再放一個回到上一頁的按鈕',
        '一張清空的表單，請使用者把每一欄再填一次',
        '不用畫，工程師看流程圖上的那句話就知道要怎麼做',
      ],
      answer: 0, explanation: '使用者要改的就是表單上的那一欄，留在同一個畫面、在欄位旁邊說明，改起來最快，其他填好的也還在。換到新的畫面，人得記住說明再走回去；清空表單，是要人重做沒有錯的部分；流程圖只說要說明，沒有說寫什麼、放在哪裡，不畫就等於讓每個工程師自己決定。',
    },
    {
      id: 'ux13-q-real', prompt: '一張中擬真線框上，每一門課都寫著「課程名稱」四個字。換成真的課程名稱之後，最可能看出哪一個原本看不到的問題？',
      options: [
        '課程的費用對學生來說會不會太貴，需不需要打折',
        '按下報名之後，系統要過幾秒鐘才會寄出確認信',
        '課程頁要用哪一種顏色，才會和運動中心的招牌相配',
        '比較長的名稱在手機上折成三行，把報名按鈕擠出畫面',
      ],
      answer: 3, explanation: '真的文字有真的長度，放進去才看得出折行和擠壓，這是畫面上看得到的問題。費用合不合適、信要等幾秒，換了名稱也看不出來，要靠研究和真的系統；顏色是視覺稿的事，線框還沒有要決定。',
    },
    {
      id: 'ux13-q-grey', prompt: '中擬真線框上有三個按鈕，都是一樣大的淺灰色。廠商說：「主要的那一個上線時會是藍色，到時候就看得出來了。」怎麼回應最好？',
      options: [
        '現在就先把主要的那一個改成藍色，另外兩個留著灰色',
        '同意廠商的說法，主次本來就要等到有顏色才分得出來',
        '把另外兩個按鈕從線框上拿掉，等到上線的時候再加回來',
        '先用深淺、大小或粗細排出主次，灰色的版本就要看得出來',
      ],
      answer: 3, explanation: '主次可以只靠深淺、大小、粗細與位置排出來；灰色下分得出來，上了顏色會更清楚，不容易分辨顏色的人也看得出來。先上藍色，只是讓顏色蓋住沒有排好的問題；拿掉另外兩個按鈕，線框就少了使用者需要的動作，加回來時問題還在。',
    },
    {
      id: 'ux13-q-note', prompt: '下面是寫在課程列表線框上的四則標註。哪一則讓工程師讀完就能動手，不用再回來問？',
      options: [
        '「課程很多的時候，畫面不要太長，要讓人容易找到想要的」',
        '「沒有課程的時候，記得放一段讓人覺得溫暖的說明文字」',
        '「一次列 10 門，按『看更多』再往下多列 10 門」',
        '「課程的資料之後會再請相關的單位整理好，然後提供」',
      ],
      answer: 2, explanation: '「一次列 10 門，按了再列 10 門」說出數目，也說出按下去會怎樣，兩個人做出來會一樣。「不要太長」「覺得溫暖」是願望，每個人的做法都不同；「相關的單位」沒有說是誰、什麼時候要有，還是得再問一次。',
    },
    {
      id: 'ux13-q-narrow', prompt: '「我的預約」寬的線框把下一次的預約和之前的預約並排。換成 320px 寬的手機，怎麼畫最好？',
      options: [
        '排成一欄，依內容清單的先後，下一次的預約在上面',
        '兩塊仍然並排，把文字與按鈕一起縮小到放得下為止',
        '只留下一次的預約，想看之前的預約，就請人改用電腦',
        '維持寬的版面不變，請使用者用手指左右捲動來看',
      ],
      answer: 0, explanation: '窄的畫面放得下一欄，內容清單已經排好先後，照著由上往下排就好，兩塊內容都還在。縮小文字與按鈕，會變得難讀也難按；拿掉之前的預約，手機上的人就少了一樣東西；左右捲動時看不到全貌，也不會知道旁邊還有一塊。',
    },
  ],
  cases: { scenarios: [pieces, layouts, steps, annotations], exercises },
  webCode: {
    modes: ['beginner'],
    examples: [listPage, gridPage, stepsPage, statesPage, fidelityPage, annotatedPage, widePage],
    exercises: [mainExercise],
  },
};
