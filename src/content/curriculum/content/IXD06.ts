import type { CaseScenario } from '@/lib/case/types';
import { designExercise } from '@/lib/webcode/controls';
import type { WebExample, WebExercise } from '@/lib/webcode/lesson';
import type { LessonContent } from '../schema';

/*
 * IXD06 載入、空狀態與進度 (IXD-2). Waiting, emptiness, failure and long tasks as interaction states of 島嶼書店 (the
 * fictional bookshop of the UI and frontend islands): what the page says in each state and what the reader can do. Pages
 * load from the pretend server (W3 routes with a delay) and the checks move the virtual clock (W2 wait).
 * Examples (plain pages, observe only): 我的書單 draws nothing for the first 0.5 s, then a skeleton, then a first-use empty
 * state with a next step (count, text, role, attr); 為你推薦 fails (500), says so in its status line and offers 重新載入,
 * whose second attempt goes back to loading, sends a second request and says it retried (text, name, request, attr).
 * Exercises: beginner panel (本週新書): the skeleton rows as tall as the book rows (scale :height, B) and the status text
 * at AA (contrast, A, 1.4.3), checked during the wait, then the books arrive (count, attr); intermediate panel (a search
 * with no results): the primary next step stands out from the secondary link (rank by background contrast, C) and the
 * button and tip texts at AA (A), after input, submit and wait, then a click on the next step loads the books (count);
 * advanced, W18c (exporting the order history): the learner edits the markup only: a native <progress> with a <label for>
 * name, a status message (role="status", or <output>) and a native <button> to cancel; checks role, name (W5, no
 * category), attr (value after click and wait) and text (after Enter on the cancel button). Case analysis: CA2 this
 * lesson's decision table (wait × what is awaited × known progress → none, skeleton, spinner, bar, cancel; heuristic, C)
 * with a choice queried from it; CA1 eight empty screens classified as first use, no results, cleared, or an error.
 * Timings are illustrative; the 1 s and 10 s bands are heuristics, taught in text and cases, never checked.
 */

/** A bookshop page for a panel: its own styles first, then style.css (the panel's CSS applies last), then its own script. */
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

const NEW_BOOKS = [
  { id: 1, title: '海風的筆記', author: '林小島' },
  { id: 2, title: '島上的植物圖鑑', author: '陳青' },
  { id: 3, title: '燈塔看守人', author: '吳海' },
  { id: 4, title: '潮間帶觀察手記', author: '許岸' },
];

// ---- the two examples' shared styles ----------------------------------------------------------------------------------
const LIST_CSS = String.raw`body { margin: 0; padding: 16px; font-family: sans-serif; color: #1d2b42; background-color: #ffffff; }
h1 { margin: 0 0 8px; font-size: 20px; line-height: 28px; }
.status { min-height: 20px; margin: 0 0 8px; font-size: 14px; line-height: 20px; color: #4a5568; }
.list { max-width: 420px; margin: 0 0 12px; padding: 0; list-style: none; }
.book, .skel { box-sizing: border-box; display: flex; flex-direction: column; justify-content: center; gap: 6px; height: 64px; padding: 0 12px; border-bottom: 1px solid #d5dbe3; }
.bar { display: block; height: 12px; border-radius: 6px; background-color: #e2e6ea; }
.bar.long { width: 60%; }
.bar.short { width: 35%; }
.title { font-size: 16px; line-height: 22px; }
.author { font-size: 14px; line-height: 20px; color: #4a5568; }
.empty { max-width: 420px; padding: 16px; border: 1px solid #d5dbe3; border-radius: 8px; }
.empty h2 { margin: 0 0 8px; font-size: 18px; line-height: 26px; }
.empty p { margin: 0 0 12px; font-size: 14px; line-height: 22px; color: #4a5568; }
.next { display: inline-block; padding: 8px 16px; border-radius: 6px; background-color: #1e5bb8; color: #ffffff; text-decoration-line: none; }
.actions { display: flex; flex-wrap: wrap; align-items: center; gap: 16px; }
.actions[hidden] { display: none; }
.retry { padding: 8px 16px; border: 0; border-radius: 6px; background-color: #1e5bb8; color: #ffffff; font-family: inherit; font-size: 15px; cursor: pointer; }
.alt { color: #1e5bb8; }`;

// ---- example 1: 我的書單 (a delayed skeleton, then a first-use empty state) ----------------------------------------------
const SAVED_HTML = String.raw`<h1>我的書單</h1>
<p class="status" id="status" role="status"></p>
<ul class="list" id="list" aria-busy="true"></ul>
<section class="empty" id="empty" aria-labelledby="empty-title" hidden>
  <h2 id="empty-title">你的書單還是空的</h2>
  <p>看到想讀的書，按書卡上的「加入書單」，它就會出現在這裡，下次不用再找一次。</p>
  <a class="next" id="browse" href="#new-books">去看本週新書</a>
</section>`;
const SAVED_JS = String.raw`// 我的書單：0.5 秒內就到的話什麼指示都不畫（免得一閃而過）；超過 0.5 秒還沒到，才畫骨架與「正在載入」
const list = document.querySelector('#list');
const status = document.querySelector('#status');
let arrived = false;
const late = setTimeout(() => {
  if (arrived) return;
  status.textContent = '正在載入你的書單…';
  for (let i = 0; i < 3; i += 1) {
    const skel = document.createElement('li');
    skel.className = 'skel';
    skel.setAttribute('aria-hidden', 'true');
    skel.innerHTML = '<span class="bar long"></span><span class="bar short"></span>';
    list.append(skel);
  }
}, 500);
async function load() {
  let books = null;
  try {
    const response = await fetch('/api/saved');
    if (!response.ok) throw new Error('HTTP ' + response.status);
    books = await response.json();
  } catch (error) {
    books = null;
  }
  arrived = true;
  clearTimeout(late);
  list.replaceChildren();
  if (books === null) {
    status.textContent = '書單載入失敗，請重新整理頁面。';
  } else if (books.length === 0) {
    document.querySelector('#empty').hidden = false;
    status.textContent = '你的書單裡還沒有書。';
  } else {
    for (const book of books) {
      const item = document.createElement('li');
      item.className = 'book';
      item.textContent = book.title;
      list.append(item);
    }
    status.textContent = '你的書單有 ' + books.length + ' 本書。';
  }
  list.setAttribute('aria-busy', 'false');
}
load();`;

const saved: WebExample = {
  id: 'ixd06-saved', title: '我的書單：先等一下，再畫骨架，最後是空狀態',
  description: '一位新會員打開「我的書單」。這個示意的伺服器大約 1.2 秒才回答，而且回答的是空的清單。頁面的做法：一開始的 0.5 秒什麼指示都不畫；過了 0.5 秒書單還沒到，才畫出三列骨架，狀態列寫「正在載入你的書單…」；書單到了，發現是空的，就換成第一次使用的空狀態。預覽裡的時間是真的，重新整理預覽可以再看一次；下面的事實清單用的是虛擬的時鐘，一步一步讓時間往前走。',
  files: { html: SAVED_HTML, css: LIST_CSS, js: SAVED_JS },
  setup: { api: [{ path: '/api/saved', body: [], delay: 1200 }] },
  observe: [
    { check: 'count', selector: '#list .skel', count: 0, label: '剛開始的 0.5 秒，頁面不畫任何骨架：很快就到的書單，不會讓骨架一閃而過' },
    { do: 'wait', ms: 600 },
    { check: 'count', selector: '#list .skel', count: 3, label: '過了 0.5 秒書單還沒到，才畫出三列骨架' },
    { do: 'wait', ms: 800 },
    { check: 'text', selector: '#empty-title', text: '你的書單還是空的', label: '伺服器回了空的清單：骨架換成第一次使用的空狀態，說明這裡會放什麼' },
    { check: 'role', selector: '#browse', role: 'link', label: '空狀態的下一步「去看本週新書」是一個連結（本站簡化的規則，不是螢幕閱讀器的輸出）' },
    { check: 'attr', selector: '#list', name: 'aria-busy', value: 'false', label: '載入結束，清單的 aria-busy 從 true 變回 false' },
  ],
};

// ---- example 2: 為你推薦 (an error, a retry that fails again) ------------------------------------------------------------
const PICKS_HTML = String.raw`<h1>為你推薦</h1>
<p class="status" id="status" role="status"></p>
<ul class="list" id="list" aria-busy="true"></ul>
<div class="actions" id="actions" hidden>
  <button class="retry" id="retry" type="button">重新載入</button>
  <a class="alt" href="#new-books">先看本週新書</a>
</div>`;
const PICKS_JS = String.raw`// 為你推薦：失敗時說出發生什麼、提供重試；重試時回到載入中，又失敗時說出已經重試過
const list = document.querySelector('#list');
const status = document.querySelector('#status');
const actions = document.querySelector('#actions');
let tries = 0;
let loading = false;
async function load() {
  if (loading) return;
  loading = true;
  tries += 1;
  list.setAttribute('aria-busy', 'true');
  status.textContent = '正在載入推薦書單…';
  try {
    const response = await fetch('/api/picks');
    if (!response.ok) throw new Error('HTTP ' + response.status);
    const books = await response.json();
    list.replaceChildren(...books.map((book) => {
      const item = document.createElement('li');
      item.className = 'book';
      item.textContent = book.title;
      return item;
    }));
    actions.hidden = true;
    status.textContent = '為你推薦 ' + books.length + ' 本書。';
  } catch (error) {
    status.textContent = tries === 1
      ? '推薦書單暫時載入不了。你的書單和購物車都不受影響。'
      : '還是載入不了（已重試 ' + (tries - 1) + ' 次）。可以稍後再回來，或先看本週新書。';
    actions.hidden = false;
  } finally {
    list.setAttribute('aria-busy', 'false');
    loading = false;
  }
}
document.querySelector('#retry').addEventListener('click', load);
load();`;

const picks: WebExample = {
  id: 'ixd06-picks', title: '為你推薦：載入失敗、重試，又失敗',
  description: '「為你推薦」向伺服器要推薦書單，這個示意的伺服器一直回答 500（伺服器內部錯誤）。頁面不把失敗畫成空的清單：狀態列說出推薦書單載入不了、其他資料不受影響，旁邊是「重新載入」與另一條路「先看本週新書」。按「重新載入」時，清單回到載入中；第二次也失敗時，訊息換成「已重試 1 次」。預覽下方列出每個請求與它得到的狀態碼。',
  files: { html: PICKS_HTML, css: LIST_CSS, js: PICKS_JS },
  setup: { api: [{ path: '/api/picks', status: 500, body: { error: '伺服器暫時無法回應' }, delay: 800 }] },
  observe: [
    { do: 'wait', ms: 800 },
    { check: 'text', selector: '#status', text: '推薦書單暫時載入不了', match: 'includes', label: '伺服器回了 500：狀態列說推薦書單暫時載入不了，也說書單和購物車不受影響' },
    { check: 'name', selector: '#retry', text: '重新載入', label: '旁邊出現一個按鈕，名稱是「重新載入」（本站簡化的規則，不是螢幕閱讀器的輸出）' },
    { do: 'click', selector: '#retry' },
    { check: 'attr', selector: '#list', name: 'aria-busy', value: 'true', label: '按下「重新載入」，清單回到載入中：aria-busy 又是 true' },
    { check: 'request', path: '/api/picks', count: 2, label: '頁面真的再送了一次請求：到目前為止一共 2 次' },
    { do: 'wait', ms: 800 },
    { check: 'text', selector: '#status', text: '已重試 1 次', match: 'includes', label: '第二次也失敗：訊息換成「還是載入不了（已重試 1 次）」，和第一次不一樣' },
  ],
};

// ---- exercise 1 (beginner panel): 本週新書's loading state ---------------------------------------------------------------
const NEW_LIST = page('本週新書', `    body { margin: 0; padding: 16px; font-family: sans-serif; color: #1d2b42; background-color: #ffffff; }
    .head { display: flex; align-items: center; justify-content: space-between; max-width: 420px; margin: 0 0 8px; }
    h1 { margin: 0; font-size: 20px; line-height: 28px; }
    .reload { padding: 4px 12px; border: 1px solid #6b7280; border-radius: 6px; background-color: #ffffff; color: #1d2b42; font-family: inherit; font-size: 14px; cursor: pointer; }
    .status { min-height: 20px; margin: 0 0 8px; font-size: 14px; line-height: 20px; color: #a0aec0; }
    .list { max-width: 420px; margin: 0; padding: 0; list-style: none; border-top: 1px solid #d5dbe3; }
    .book, .skel { box-sizing: border-box; display: flex; flex-direction: column; justify-content: center; gap: 6px; padding: 0 12px; border-bottom: 1px solid #d5dbe3; }
    .book { height: 72px; }
    .skel { height: var(--skel-h); }
    .bar { display: block; height: 12px; border-radius: 6px; background-color: #e2e6ea; }
    .bar.long { width: 60%; }
    .bar.short { width: 35%; }
    .title { font-size: 16px; line-height: 22px; }
    .author { font-size: 14px; line-height: 20px; color: #4a5568; }`, `  <div class="head">
    <h1>本週新書</h1>
    <button class="reload" id="reload" type="button">重新整理</button>
  </div>
  <p class="status" id="status" role="status"></p>
  <ul class="list" id="list" aria-busy="false"></ul>`, `    // 載入本週新書：先畫四列骨架、把清單標成 aria-busy，書到了再把骨架換成真的書
    const list = document.querySelector('#list');
    const status = document.querySelector('#status');
    function row(className, html) {
      const item = document.createElement('li');
      item.className = className;
      item.innerHTML = html;
      return item;
    }
    async function load() {
      list.setAttribute('aria-busy', 'true');
      status.textContent = '正在載入本週新書…';
      list.replaceChildren();
      for (let i = 0; i < 4; i += 1) {
        const skel = row('skel', '<span class="bar long"></span><span class="bar short"></span>');
        skel.setAttribute('aria-hidden', 'true');
        list.append(skel);
      }
      try {
        const response = await fetch('/api/books');
        if (!response.ok) throw new Error('HTTP ' + response.status);
        const books = await response.json();
        list.replaceChildren(...books.map((book) => {
          const item = row('book', '<span class="title"></span><span class="author"></span>');
          item.querySelector('.title').textContent = book.title;
          item.querySelector('.author').textContent = book.author + ' 著';
          return item;
        }));
        status.textContent = '本週新書共 ' + books.length + ' 本。';
      } catch (error) {
        list.replaceChildren();
        status.textContent = '書單載入失敗，請按「重新整理」再試一次。';
      } finally {
        list.setAttribute('aria-busy', 'false');
      }
    }
    document.querySelector('#reload').addEventListener('click', load);
    load();`);

const SKEL_HEIGHT = '載入中，骨架列和書的列一樣是 72px 高（本課規範）：書到了，清單下面的內容不會跳動';
const STATUS_TEXT = '「正在載入本週新書…」的文字達到 WCAG 1.4.3 的 AA';

const loading = designExercise({
  id: 'ixd06-x-loading', title: '本週新書：載入中的骨架與狀態文字',
  statement: '島嶼書店的「本週新書」一打開就向伺服器要書單，大約要等 1.5 秒。等待時，頁面的指令稿先畫四列骨架、把清單標成 `aria-busy="true"`，並在清單上方的狀態列寫「正在載入本週新書…」；書到了，再把骨架換成真的書。行為已經寫好了，問題在樣子：骨架列只有 40px 高，書的列卻是 72px，書一到，整個清單變長，下面的東西都被往下推；狀態文字是很淺的灰色，在白底上不容易讀。用兩個控制項修正：骨架列的高度（設計值 `--skel-h`，頁面的樣式寫成 `height: var(--skel-h)`），和狀態文字的顏色。在預覽裡按「重新整理」，可以再看一次載入中的樣子。只要操作控制項，不需要寫 CSS。',
  hints: [
    '書的列是固定的 72px 高。骨架是「書還沒到時的那一列」，大小要和書一樣。',
    '狀態文字是 14px 的一般文字，和白底至少要 4.5:1；#4a5568 這類深灰色就夠。看起來「已經夠深」的灰色，不一定達到。',
    '檢查不會真的等 1.5 秒：它在虛擬的時鐘上先檢查載入中的樣子，再讓時間往前走，看書到了之後。',
  ],
  explanation: '參考解答：骨架列 72px，和書的列一樣高；狀態文字 #4a5568（在白底上約 7.5:1）。骨架畫面的任務是預告：內容會出現在哪裡、大約是什麼形狀。骨架和真的內容一樣大時，書到的那一刻只是灰色的長條換成文字，清單的高度不變；骨架比較矮時，書一到清單就變長，下面的內容往下跳，正要按的東西可能被推走，剛才看到的位置也跟著移動，這種跳動叫版面位移（layout shift）。骨架列的數目是猜的：這一頁猜四本，真的來了六本時清單還是會變長，但已經畫出來的每一列不會移動；猜不準時，寧可少畫幾列。狀態文字達到 1.4.3 的 AA 是標準（A）；骨架和內容一樣高是本課規範（B），真實的產品也可能讓骨架只畫出內容的大致範圍，只要書到時已經看得到的東西不移動就好。另外兩件事是頁面本來就做對的：狀態列是一開始就在頁面上、內容是空的 role="status" 段落，文字改變時輔助科技有機會讀出來；清單在更新期間標著 aria-busy="true"，書到了改回 false。檢查讀得到這些屬性，讀不到螢幕閱讀器實際念了什麼。',
  fixed: { html: NEW_LIST },
  setup: { api: [{ path: '/api/books', body: NEW_BOOKS, delay: 1500 }] },
  design: {
    mode: 'beginner',
    controls: [
      { id: 'skel-h', label: '骨架列的高度（--skel-h）', target: { variable: '--skel-h' }, input: 'length', unit: 'px', min: 40, max: 96, step: 8 },
      { id: 'status-color', label: '狀態文字的顏色', target: { selector: '.status', property: 'color' }, input: 'color' },
    ],
    initial: { 'skel-h': 40, 'status-color': '#a0aec0' },
  },
  solution: { 'skel-h': 72, 'status-color': '#4a5568' },
  steps: [
    { check: 'attr', selector: '#list', name: 'aria-busy', value: 'true', label: '書還在路上：頁面的指令稿把清單標成 aria-busy="true"' },
    { check: 'scale', category: 'B', selector: '.skel', properties: [':height'], min: 72, max: 72, label: SKEL_HEIGHT },
    { check: 'contrast', category: 'A', selector: '#status', label: STATUS_TEXT },
    { do: 'wait', ms: 1500 },
    { check: 'count', selector: '#list .book', count: 4, label: '1.5 秒後書到了：四本書取代了四列骨架' },
    { check: 'attr', selector: '#list', name: 'aria-busy', value: 'false', label: '書到了，清單的 aria-busy 變回 false' },
  ],
  mistakes: [
    { state: { 'skel-h': 72, 'status-color': '#718096' }, fails: STATUS_TEXT,
      why: '#718096 看起來已經是深灰色，在白底上卻只有約 4.0:1，14px 的一般文字需要 4.5:1。狀態文字是等待時畫面上唯一說出「正在做什麼」的字，要讓人讀得清楚。' },
    { state: { 'skel-h': 64, 'status-color': '#4a5568' }, fails: SKEL_HEIGHT,
      why: '64px 和 72px 看起來差不多，但四列加起來差了 32px：書一到，清單變長，下面的內容一起往下移。骨架要和它代替的內容一樣大。' },
  ],
});

// ---- exercise 2 (intermediate panel): a search with no results ------------------------------------------------------
const SEARCH = page('搜尋書目', `    body { margin: 0; padding: 16px; font-family: sans-serif; color: #1d2b42; background-color: #ffffff; }
    h1 { margin: 0 0 8px; font-size: 20px; line-height: 28px; }
    .search { display: flex; flex-wrap: wrap; align-items: center; gap: 8px; margin: 0 0 8px; }
    .search input { box-sizing: border-box; width: 184px; padding: 6px 8px; border: 1px solid #6b7280; border-radius: 6px; font-family: inherit; font-size: 15px; }
    .search button { padding: 6px 12px; border: 1px solid #1e5bb8; border-radius: 6px; background-color: #1e5bb8; color: #ffffff; font-family: inherit; font-size: 15px; cursor: pointer; }
    .status { min-height: 20px; margin: 0 0 8px; font-size: 14px; line-height: 20px; color: #4a5568; }
    .list { margin: 0; padding: 0 0 0 20px; line-height: 1.8; }
    .empty { max-width: 420px; padding: 16px; border: 1px solid #d5dbe3; border-radius: 8px; background-color: #ffffff; }
    .empty h2 { margin: 0 0 8px; font-size: 18px; line-height: 26px; }
    .tip { margin: 0 0 12px; font-size: 14px; line-height: 22px; color: #9aa3ae; }
    .actions { display: flex; flex-wrap: wrap; align-items: center; gap: 16px; }
    .next { padding: 8px 16px; border: 1px solid #c8d0dc; border-radius: 6px; background-color: #ffffff; color: #8a94a3; font-family: inherit; font-size: 15px; cursor: pointer; }
    .ask { color: #1e5bb8; font-size: 15px; }`, `  <h1>搜尋書目</h1>
  <form class="search" id="search" role="search">
    <label for="q">書名或作者</label>
    <input id="q" type="search" name="q">
    <button type="submit">搜尋</button>
  </form>
  <p class="status" id="status" role="status"></p>
  <ul class="list" id="list" aria-busy="false"></ul>
  <section class="empty" id="empty" aria-labelledby="empty-title" hidden>
    <h2 id="empty-title">找不到符合的書</h2>
    <p class="tip">試試看：檢查有沒有錯字、只輸入書名的一部分，或改用作者的名字。</p>
    <div class="actions">
      <button class="next" id="show-all" type="button">看全部新書</button>
      <a class="ask" id="ask" href="#ask-form">告訴書店你想找的書</a>
    </div>
  </section>`, `    // 搜尋：送出後說「正在搜尋」；沒有結果時打開空狀態，說出搜尋了什麼，並給下一步
    const list = document.querySelector('#list');
    const status = document.querySelector('#status');
    const empty = document.querySelector('#empty');
    async function show(path, query) {
      empty.hidden = true;
      list.replaceChildren();
      list.setAttribute('aria-busy', 'true');
      status.textContent = query ? '正在搜尋「' + query + '」…' : '正在載入本週新書…';
      try {
        const response = await fetch(path);
        if (!response.ok) throw new Error('HTTP ' + response.status);
        const books = await response.json();
        for (const book of books) {
          const item = document.createElement('li');
          item.className = 'book';
          item.textContent = book.title;
          list.append(item);
        }
        if (books.length === 0) {
          document.querySelector('#empty-title').textContent = '找不到「' + query + '」';
          empty.hidden = false;
          status.textContent = '沒有符合「' + query + '」的書。';
        } else {
          status.textContent = (query ? '找到 ' : '本週新書共 ') + books.length + ' 本。';
        }
      } catch (error) {
        status.textContent = '搜尋失敗，請再按一次「搜尋」。';
      } finally {
        list.setAttribute('aria-busy', 'false');
      }
    }
    document.querySelector('#search').addEventListener('submit', (event) => {
      event.preventDefault();
      const query = document.querySelector('#q').value.trim();
      show('/api/search?q=' + encodeURIComponent(query), query);
    });
    document.querySelector('#show-all').addEventListener('click', () => show('/api/books', ''));`);

const NEXT_RANK = '主要的下一步「看全部新書」有實心的底色，比旁邊的文字連結醒目（設計指引）';
const NEXT_TEXT = '「看全部新書」的文字達到 WCAG 1.4.3 的 AA';
const TIP_TEXT = '建議的文字達到 WCAG 1.4.3 的 AA';

const nextStep = designExercise({
  id: 'ixd06-x-next-step', title: '搜尋沒有結果：空狀態的下一步',
  statement: '讀者在書目裡搜尋「海風的日紀」（把「記」打成了「紀」）。這份示意的書目查不到任何書，頁面就打開空狀態：標題說出搜尋了什麼，下面是建議，最後是兩個下一步：「看全部新書」（按鈕，按下去在原地載入本週新書）和「告訴書店你想找的書」（連結）。行為是頁面自己的；樣子還要修：主要的下一步「看全部新書」是白底淺灰字，看起來比旁邊的藍色連結還不重要；建議的文字也太淺。用三個控制項修正：按鈕的底色、按鈕的文字顏色、建議文字的顏色。這一題是中階模式：產生的 CSS 每一條宣告上面有註解，寫著它來自哪一個控制項，讀讀看 `.next` 這條規則的兩行各是哪一個控制項改的。在預覽裡隨便搜尋一個詞，就會看到空狀態。只要操作控制項，不需要寫 CSS。',
  hints: [
    '主要的下一步用實心的底色，例如深藍 #1e5bb8；次要的留給文字連結。',
    '換了深色的底，文字顏色也要跟著換，例如白色。',
    '建議文字是 14px 的一般文字，在白底上至少要 4.5:1。',
  ],
  explanation: '參考解答：「看全部新書」改成深藍底（#1e5bb8）白字，建議文字改成 #4a5568。這個空狀態做了三件事：說出為什麼是空的（標題重複讀者搜尋的詞，打錯的字就在眼前）、說出可以怎麼改（檢查錯字、只輸入一部分、改用作者名），以及給下一步。下一步有兩個，份量不同：此刻多數讀者要的是繼續找書，所以「看全部新書」是主要的，用實心的底色；「告訴書店你想找的書」只有少數人需要，用文字連結。主要的比次要的醒目是設計指引（C）：真實的產品也可能把「清除篩選」當成主要的下一步，或在空狀態直接列出幾本熱門書，重點是同一個空狀態只有一個最醒目的下一步。按鈕與建議文字達到 1.4.3 的 AA 是標準（A）。檢查最後按下「看全部新書」，確認它真的在原地載入了四本書：空狀態的按鈕如果按了沒有結果，就又是另一條死路。讀過產生的 CSS 會發現，控制項只寫了 `.next` 與 `.tip` 兩條規則：標題重複搜尋詞、按鈕載入書單，都是頁面的 HTML 與指令稿決定的。',
  fixed: { html: SEARCH },
  setup: { api: [
    { path: '/api/search', body: [], delay: 800 },
    { path: '/api/books', body: NEW_BOOKS, delay: 800 },
  ] },
  design: {
    mode: 'intermediate',
    controls: [
      { id: 'next-bg', label: '下一步按鈕的底色', target: { selector: '.next', property: 'background-color' }, input: 'color' },
      { id: 'next-text', label: '下一步按鈕的文字顏色', target: { selector: '.next', property: 'color' }, input: 'color' },
      { id: 'tip-color', label: '建議文字的顏色', target: { selector: '.tip', property: 'color' }, input: 'color' },
    ],
    initial: { 'next-bg': '#ffffff', 'next-text': '#8a94a3', 'tip-color': '#9aa3ae' },
  },
  solution: { 'next-bg': '#1e5bb8', 'next-text': '#ffffff', 'tip-color': '#4a5568' },
  steps: [
    { do: 'input', selector: '#q', value: '海風的日紀' },
    { do: 'submit', selector: '#search' },
    { do: 'wait', ms: 800 },
    { check: 'text', selector: '#empty-title', text: '找不到「海風的日紀」', label: '沒有結果：空狀態的標題說出搜尋了什麼（頁面的指令稿）' },
    { check: 'rank', category: 'C', selectors: ['#show-all', '#ask'], by: 'contrast', part: 'background', label: NEXT_RANK },
    { check: 'contrast', category: 'A', selector: '#show-all', label: NEXT_TEXT },
    { check: 'contrast', category: 'A', selector: '.tip', label: TIP_TEXT },
    { do: 'click', selector: '#show-all' },
    { do: 'wait', ms: 800 },
    { check: 'count', selector: '#list .book', count: 4, label: '按下「看全部新書」，原地載入了四本書：空狀態的下一步真的往前走' },
  ],
  mistakes: [
    { state: { 'next-bg': '#1e5bb8', 'tip-color': '#4a5568' }, fails: NEXT_TEXT,
      why: '底色換成深藍，文字卻還是淺灰色 #8a94a3：在深藍上只有約 2.1:1。換底色時，要同時決定文字的顏色。' },
    { state: { 'next-text': '#1e5bb8', 'tip-color': '#4a5568' }, fails: NEXT_RANK,
      why: '把按鈕的字改成藍色，看起來就和旁邊的藍色連結一樣：兩個下一步份量相同，主要的那一個沒有比較醒目。主要的下一步需要實心的底色。' },
    { state: { 'next-bg': '#1e5bb8', 'next-text': '#ffffff' }, fails: TIP_TEXT,
      why: '按鈕修好了，建議的文字還是 #9aa3ae，在白底上只有約 2.6:1。建議是空狀態裡告訴讀者「可以怎麼改」的部分，也要讀得清楚。' },
  ],
});

// ---- exercise 3 (advanced, W18c): exporting the order history ---------------------------------------------------------
const EXPORT_CSS = String.raw`.task {
  max-width: 420px;
  padding: 16px;
  border: 1px solid #d5dbe3;
  border-radius: 8px;
  font-family: sans-serif;
  color: #1d2b42;
}
.task h2 { margin: 0 0 8px; font-size: 18px; }
.task p { margin: 0 0 12px; font-size: 14px; line-height: 22px; }
.label { display: block; margin: 12px 0 4px; font-size: 14px; color: #4a5568; }
.bar { display: block; width: 100%; height: 12px; margin: 0 0 12px; accent-color: #1e5bb8; }
div.bar { border-radius: 6px; background-color: #e2e6ea; overflow: hidden; }
.fill { width: 0; height: 100%; background-color: #1e5bb8; }
#start, .cancel {
  padding: 6px 12px;
  border-radius: 6px;
  font-family: inherit;
  font-size: 14px;
  cursor: pointer;
}
#start { border: 1px solid #1e5bb8; background-color: #1e5bb8; color: #ffffff; }
.cancel { display: inline-block; border: 1px solid #b3261e; background-color: #ffffff; color: #b3261e; }`;
const EXPORT_JS = String.raw`// 匯出：每秒前進 10%，十秒完成；可以取消。指令稿只靠 id 找元素，所以不論標記怎麼改都找得到
const bar = document.querySelector('#bar');
const msg = document.querySelector('#msg');
const fill = bar.querySelector('.fill');
let done = 0;
let timer = null;
function show(n) {
  done = n;
  bar.value = n; // 原生的 <progress> 由 value 畫出目前的進度
  if (fill) fill.style.width = n + '%'; // 起始的 <div> 只能靠樣式畫
}
document.querySelector('#start').addEventListener('click', () => {
  if (timer) return;
  show(0);
  msg.textContent = '開始匯出訂單紀錄，大約需要 10 秒。';
  timer = setInterval(() => {
    show(done + 10);
    if (done >= 100) {
      clearInterval(timer);
      timer = null;
      msg.textContent = '匯出完成：訂單紀錄已經可以下載。';
    }
  }, 1000);
});
document.querySelector('#cancel').addEventListener('click', () => {
  if (!timer) return;
  clearInterval(timer);
  timer = null;
  msg.textContent = '已取消匯出，已完成的 ' + done + '% 不會保留。';
});`;
const exportTask = (label: string, bar: string, msg: string, cancel: string) => `<section class="task" id="export">
  <h2>匯出訂單紀錄</h2>
  <p>把過去一年的訂單整理成一個檔案，大約需要 10 秒。</p>
  <button id="start" type="button">開始匯出</button>
  ${label}
  ${bar}
  ${msg}
  ${cancel}
</section>`;
const LABEL_P = '<p class="label">匯出進度</p>';
const LABEL_FOR = '<label class="label" for="bar">匯出進度</label>';
const BAR_DIV = '<div class="bar" id="bar"><div class="fill"></div></div>';
const BAR_NATIVE = '<progress class="bar" id="bar" max="100" value="0"></progress>';
const MSG_P = '<p id="msg"></p>';
const MSG_STATUS = '<p id="msg" role="status"></p>';
const CANCEL_DIV = '<div class="cancel" id="cancel">取消匯出</div>';
const CANCEL_BUTTON = '<button class="cancel" id="cancel" type="button">取消匯出</button>';

const BAR_ROLE = '進度條的角色是 progressbar（本站簡化的規則，不是螢幕閱讀器的輸出）';
const BAR_NAME = '進度條的名稱是「匯出進度」（本站簡化的規則）';
const MSG_ROLE = '狀態訊息的角色是 status，一個禮貌的即時區域（本站簡化的規則；朗讀本身檢查不到）';
const BAR_VALUE = '開始 3 秒多之後，進度條自己帶著目前的進度：value 是 30';
const CANCELLED = '用鍵盤在「取消匯出」按 Enter，匯出停止：狀態訊息說已取消';

const exportExercise: WebExercise = {
  id: 'ixd06-x-export', title: '匯出訂單紀錄：進度條、狀態訊息與取消',
  statement: '「匯出訂單紀錄」大約要 10 秒，頁面的樣式與指令稿已經寫好：按「開始匯出」之後，指令稿每秒把進度條的 `value` 加 10，在狀態訊息 `#msg` 寫出開始、完成或取消；按「取消匯出」就停止。問題在頁面的標記（HTML）。進度條是一個 `<div>`：看起來像進度條，標記卻沒有說它是進度條，也沒有名稱與目前的值；「匯出進度」是一段和它沒有關聯的 `<p>`；`#msg` 的文字會改變，但它不是即時區域（live region）；「取消匯出」是一個可以點的 `<div>`，滑鼠點得到，鍵盤卻到不了、也按不下去。修改 `index.html`：盡量用原生（native）的 HTML 元素，只有 HTML 沒有對應的元素時才用 ARIA。保留每個元素的 `id`，指令稿靠它們找到元素。',
  hints: [
    '進度條用原生的 `<progress class="bar" id="bar" max="100" value="0"></progress>`；把「匯出進度」改成 `<label class="label" for="bar">`，`for` 寫進度條的 `id`。',
    '狀態訊息加上 `role="status"`：`<p id="msg" role="status"></p>`（或改用原生的 `<output id="msg"></output>`）。`role="alert"` 會打斷正在念的內容，留給需要立刻處理的錯誤。',
    '「取消匯出」改成 `<button class="cancel" id="cancel" type="button">取消匯出</button>`。只在 `<div>` 加上 `role="button"`，按 Enter 仍然沒有作用。',
  ],
  explanation: '參考解答：進度條是 `<progress id="bar" max="100" value="0">`，以 `<label for="bar">` 取得名稱「匯出進度」；狀態訊息 `#msg` 加上 `role="status"`；「取消匯出」是 `<button type="button">`。原生的 `<progress>` 本身就是進度條：指令稿每秒改一次它的 value，瀏覽器就能把目前的進度提供給輔助科技。改用 `<div role="progressbar">` 也能說出角色，但目前的值要另外寫在 aria-valuenow，而且要由指令稿一直更新；這一頁的指令稿只設原生進度條的 value，那樣的 div 在標記上就一直沒有進度。取消用原生的 `<button>`：它本來就在 Tab 的順序裡，按 Enter 或空白鍵會觸發和點擊相同的事件；`<div>` 加上 role="button" 與 tabindex 只補上角色與焦點，按鍵還要自己寫指令稿。狀態訊息是 ARIA 用得上的地方：HTML 沒有一個一般用途的元素能說「這一塊的文字改變時，請找適當的時機讀出來」，最接近的 `<output>` 是給計算或操作的結果用的，它的角色也是 status，所以改成 `<output id="msg">` 同樣通過。role="status" 是禮貌的即時區域，不打斷正在念的內容；role="alert" 會打斷，適合需要立刻處理的錯誤，不適合進度的消息。指令稿只在開始、完成與取消時改寫訊息，連續的百分比交給進度條，免得每秒插話一次。取消的訊息也說出已完成的部分不會保留，讓讀者在按下之前就能預期結果。這一題沒有用 aria-busy：匯出時這一區的內容沒有被替換，要被讀出的正是狀態訊息。檢查讀到的是本站簡化的角色與名稱規則，不是螢幕閱讀器的輸出；訊息實際有沒有被念出來，要用真的輔助科技試。',
  fixed: { css: EXPORT_CSS, js: EXPORT_JS },
  starter: { html: exportTask(LABEL_P, BAR_DIV, MSG_P, CANCEL_DIV) },
  solution: { html: exportTask(LABEL_FOR, BAR_NATIVE, MSG_STATUS, CANCEL_BUTTON) },
  steps: [
    { check: 'role', selector: '#bar', role: 'progressbar', label: BAR_ROLE },
    { check: 'name', selector: '#bar', text: '匯出進度', label: BAR_NAME },
    { check: 'role', selector: '#msg', role: 'status', label: MSG_ROLE },
    { do: 'click', selector: '#start' },
    { do: 'wait', ms: 3500 },
    { check: 'attr', selector: '#bar', name: 'value', value: '30', label: BAR_VALUE },
    { do: 'key', selector: '#cancel', key: 'Enter' },
    { check: 'text', selector: '#msg', text: '已取消匯出', match: 'includes', label: CANCELLED },
  ],
  mistakes: [
    { files: { html: exportTask('<label class="label">匯出進度</label>', BAR_NATIVE, MSG_STATUS, CANCEL_BUTTON) }, fails: BAR_NAME,
      why: '「匯出進度」改成了 `<label>`，但沒有寫 `for="bar"`，也沒有包住進度條：標籤和進度條之間沒有關聯，進度條仍然沒有名稱。' },
    { files: { html: exportTask(LABEL_FOR, BAR_NATIVE, MSG_STATUS, '<div class="cancel" id="cancel" role="button" tabindex="0">取消匯出</div>') }, fails: CANCELLED,
      why: '`role="button"` 與 `tabindex="0"` 讓它有了按鈕的角色、Tab 也到得了，但按 Enter 不會觸發點擊：原生按鈕的鍵盤行為，`<div>` 要自己寫指令稿才有。改用 `<button>` 就都有了。' },
    { files: { html: exportTask(LABEL_FOR, BAR_NATIVE, '<p id="msg" role="alert"></p>', CANCEL_BUTTON) }, fails: MSG_ROLE,
      why: '`role="alert"` 也是即時區域，但它會打斷螢幕閱讀器正在念的內容。「開始匯出」「匯出完成」是可以等一下再說的消息，用禮貌的 `role="status"`。' },
    { files: { html: exportTask(LABEL_FOR, '<div class="bar" id="bar" role="progressbar" aria-label="匯出進度"><div class="fill"></div></div>', MSG_STATUS, CANCEL_BUTTON) }, fails: BAR_VALUE,
      why: '`role="progressbar"` 讓 `<div>` 有了角色與名稱，但目前的進度要另外寫在 `aria-valuenow`，而且要由指令稿一直更新；這一頁的指令稿只設原生進度條的 value，所以這個 div 在標記上永遠沒有進度。原生的 `<progress>` 不需要這些額外的工作。' },
  ],
  design: { mode: 'advanced', edit: 'html' },
};

// ---- case analysis ----------------------------------------------------------------------------------------------------
/** CA2: this lesson's decision table (heuristics, C): how long, what is awaited, whether progress is known. */
const indicators: CaseScenario = {
  id: 'ixd06-indicators', title: '等待時顯示什麼（本課的決策表）',
  description: '島嶼書店的設計小組替每一種等待選指示之前，先回答三個問題：大約要等多久；等的是頁面的內容（一份清單、一張書卡，版面事先知道），還是一個操作的結果（送出、上傳、匯出）；系統算不算得出已經完成了多少。下面是本課整理的決策表，是經驗法則（C 設計指引），不是標準，秒數都是大約值。小組的原則是：不到 1 秒的等待不畫任何指示，免得一閃而過；1 到 10 秒時，等內容就畫骨架，等操作的結果就看算不算得出進度，算得出用進度條，算不出用轉圈；超過 10 秒時一律可以取消，算得出進度就用進度條，算不出就用轉圈，並說出正在做什麼。',
  decisionTables: [{
    id: 'indicators', title: '等待時的指示（本課的決策表）',
    conditions: [
      { id: 'wait', label: '大約要等多久', values: ['不到 1 秒', '1 到 10 秒', '超過 10 秒'] },
      { id: 'what', label: '在等什麼', values: ['頁面的內容', '操作的結果'] },
      { id: 'known', label: '算得出完成了多少嗎', values: ['算得出', '算不出'] },
    ],
    actions: [
      { id: 'none', label: '不顯示指示' },
      { id: 'skeleton', label: '骨架畫面' },
      { id: 'spinner', label: '轉圈（不確定的進度）' },
      { id: 'bar', label: '進度條（確定的進度）' },
      { id: 'cancel', label: '取消按鈕' },
    ],
    rules: [
      { id: 'R1', when: { wait: '不到 1 秒' }, then: ['none'] },
      { id: 'R2', when: { wait: '1 到 10 秒', what: '頁面的內容' }, then: ['skeleton'] },
      { id: 'R3', when: { wait: '1 到 10 秒', what: '操作的結果', known: '算不出' }, then: ['spinner'] },
      { id: 'R4', when: { wait: '1 到 10 秒', what: '操作的結果', known: '算得出' }, then: ['bar'] },
      { id: 'R5', when: { wait: '超過 10 秒', known: '算得出' }, then: ['bar', 'cancel'] },
      { id: 'R6', when: { wait: '超過 10 秒', known: '算不出' }, then: ['spinner', 'cancel'] },
    ],
  }],
};

/** CA1: eight screens that show no items, for four different reasons. */
const empties: CaseScenario = {
  id: 'ixd06-empties', title: '島嶼書店裡八個空空的畫面',
  description: '設計小組把島嶼書店裡「畫面上沒有任何項目」的時候都記了下來。畫面看起來一樣空，原因卻不同；原因不同，該說的話和下一步也不同。紀錄是示意的。',
  cards: [
    { id: 'm-list', text: '新會員第一次打開「我的書單」：還沒有加入過任何書。' },
    { id: 'm-review', text: '讀者第一次打開「我的書評」：還沒有寫過任何一則書評。' },
    { id: 'm-typo', text: '搜尋「海風的日紀」（把「記」打成了「紀」），書目裡沒有符合的書。' },
    { id: 'm-filter', text: '在「本週新書」同時勾選「英文」「繪本」「二手」三個篩選，沒有一本書符合。' },
    { id: 'm-cart', text: '讀者把購物車裡的三本書都結帳了，回到購物車，裡面沒有東西。' },
    { id: 'm-notice', text: '讀者看完十則到貨通知，按了「全部清除」，通知列表空了。' },
    { id: 'm-orders', text: '打開「訂單紀錄」時伺服器出錯（回應 500），頁面沒有拿到任何訂單。' },
    { id: 'm-offline', text: '在捷運上沒有網路時打開「我的書單」，請求失敗，畫面上一本書也沒有。' },
  ],
};
const EMPTY_ANSWER: Record<string, string> = {
  'm-list': 'first', 'm-review': 'first', 'm-typo': 'none', 'm-filter': 'none',
  'm-cart': 'cleared', 'm-notice': 'cleared', 'm-orders': 'error', 'm-offline': 'error',
};

// ---- the lesson -------------------------------------------------------------------------------------------------------
export const IXD06: LessonContent = {
  lessonId: 'IXD06',
  motivation: '島嶼書店的書單有時要等兩三秒才出現；搜尋可能什麼都找不到；推薦書單偶爾載入失敗；匯出一年的訂單要等好一陣子。這些時候畫面上如果只有一片空白，它就沒有說出是還在等、真的沒有，還是壞掉了。這一課把等待、空無一物、失敗與長時間的任務當成互動的狀態來設計：依等待的長短選骨架畫面、轉圈或進度條，讓空狀態說出原因並指出下一步，讓錯誤可以重試，讓長任務看得到進度，也可以取消。',
  sections: [
    {
      id: 'ixd06-states', title: '等待、空與失敗，也是互動的狀態',
      blocks: [
        { type: 'p', text: '一個清單頁不只有「書都在」這一種畫面。打開之後要等；等到了，可能什麼都沒有；也可能根本沒等到。這一課把這些情況當成互動的狀態（state）來設計，每一種狀態都回答兩個問題：畫面現在告訴人什麼？人現在能做什麼？' },
        { type: 'p', text: 'IXD01 的回饋表已經依「結果多久出現」選出回饋的種類，並把要等 1 秒以上的情況交給進度指示；這一課接著細分等待本身怎麼畫，再加上兩種常被忽略的結果：空的，和失敗的。' },
        { type: 'table', head: ['狀態', '畫面要說的', '人能做的'], rows: [
          ['載入中（loading state）', '正在做什麼；能估計時，大約還要多久', '等待，或先做別的事；等很久時可以取消'],
          ['有內容', '內容本身', '操作內容'],
          ['空狀態（empty state）', '為什麼是空的', '下一步：加入第一筆、放寬搜尋、回到別處'],
          ['錯誤', '發生了什麼、資料有沒有受影響', '重試，或先走另一條路'],
          ['長時間的任務', '完成了多少（進度指示，progress indicator）', '取消，或先離開、之後再回來'],
        ] },
        { type: 'p', text: '這些狀態在程式裡怎麼寫（例如用 `fetch` 向伺服器取資料、用 `AbortController` 取消請求），是網頁群島 WEB11 與 FE08 的內容；這一課決定的是每個狀態要讓人看到什麼、能做什麼。' },
        { type: 'p', text: '頁面練習有三種模式。入門：用設計控制面板的控制項作答，面板產生頁面的 `style.css`，頁面的 HTML 固定、可以展開閱讀。中階：一樣只用控制項，產生的 CSS 在每一條宣告上面註明它來自哪一個控制項。進階：直接修改頁面的一小段 HTML，樣式與指令稿固定。設計檢查前面的分類標籤和前面幾課相同：A 標準（只寫出實際量到的 WCAG 成功準則）、B 本課規範、C 設計指引。role（角色）、name（名稱）這類檢查沒有分類標籤，它們是本站簡化的規則，依標籤與屬性推出，不是螢幕閱讀器實際念出的內容。' },
      ],
    },
    {
      id: 'ixd06-loading', title: '載入中：骨架畫面、轉圈與狀態文字',
      blocks: [
        { type: 'p', text: '等待時的指示分兩類。不確定的進度（indeterminate）只說「正在進行」，說不出還要多久，最常見的是轉圈（spinner）。確定的進度（determinate）說出完成了多少，最常見的是進度條；它需要系統算得出進度，例如已經上傳了幾成、已經處理了幾筆。' },
        { type: 'p', text: '骨架畫面（skeleton screen）是第三種做法：在內容的位置先畫出灰色的長條與方塊，形狀和真的內容一樣，例如書名一條長的、作者一條短的。它除了說「正在載入」，還預告內容會出現在哪裡、長什麼樣子。骨架有兩個要點：它要和代替的內容一樣大，內容到了才不會把下面的東西推走（這種跳動叫版面位移，layout shift）；它要一看就是預留的位置，用灰色的色塊，不放假的文字，免得被當成內容。' },
        { type: 'p', text: '畫面上的指示之外，還要一行說出正在做什麼的文字，例如「正在載入本週新書…」。島嶼書店的頁面把它放在一個一開始就存在、內容是空的 `role="status"` 段落裡，這是即時區域（live region）：文字改變時，輔助科技有機會在適當的時候讀出來。正在被替換的清單則標上 `aria-busy="true"`，表示這一塊還在更新，輔助科技可以等更新完再讀，內容到了改回 `false`。狀態文字放在清單外面，清單在更新的時候，它仍然可以隨時被讀到。' },
        { type: 'p', text: '很快就好的等待，最好什麼都不畫：一個只出現 0.2 秒的轉圈，看起來比較像畫面閃了一下。可是頁面事先不知道這一次要等多久，所以常見的做法是先等一小段時間，還沒好才畫指示。下面的「我的書單」就是這樣做的，而且它最後等到的是一份空的清單。' },
        { type: 'example', id: 'ixd06-saved' },
        { type: 'p', text: '設計練習的第一題（入門）是「本週新書」：頁面的指令稿已經會畫骨架、標上 aria-busy、寫狀態文字，但骨架列比書的列矮，狀態文字也太淺。你要用控制項把骨架調成和書一樣高，並讓狀態文字讀得清楚。檢查在虛擬的時鐘上執行：先檢查載入中的樣子，再讓時間往前走 1.5 秒，確認書到了。' },
      ],
    },
    {
      id: 'ixd06-choose', title: '等多久，用哪一種指示',
      blocks: [
        { type: 'p', text: '選指示時，本課用三個問題：大約要等多久？等的是頁面的內容，還是一個操作的結果？算得出完成了多少嗎？把三個問題的答案和要採取的做法排成一張表，就是決策表（decision table）：每一列規則寫出一種條件組合和它對應的做法，「－」表示不論這個條件是什麼。' },
        { type: 'example', id: 'ixd06-indicators' },
        { type: 'callout', tone: 'note', title: '1 秒、10 秒是經驗法則', text: '表中的秒數是設計上常用的經驗法則（C 設計指引），用來決定指示的種類，不是 WCAG 的要求，本課的檢查也不量時間。同樣是 3 秒，感受會隨網路、裝置與讀者當時在做什麼而不同，要在真實的情況下觀察。' },
        { type: 'p', text: '這張表是一個起點，不是唯一的答案。其他合理的做法：常常 1 秒內就好、偶爾才變慢的等待，可以像「我的書單」一樣先不畫，過一小段時間還沒好才畫；內容的版面每次差很多時，骨架猜不準形狀，一行「正在載入…」加上轉圈也合理；超過一分鐘的任務，可以讓讀者先離開，完成時再通知，例如匯出完成後寄信。' },
        { type: 'p', text: '個案分析練習的第一題，用這張決策表替全站搜尋選擇等待時的指示。' },
      ],
    },
    {
      id: 'ixd06-empty', title: '空狀態：說出為什麼空，指出下一步',
      blocks: [
        { type: 'p', text: '一份空的清單看起來都一樣，原因卻可能很不同。本課把空狀態分成四種，每一種要說的話與下一步都不同：' },
        { type: 'table', head: ['種類', '為什麼是空的', '畫面要說的', '下一步'], rows: [
          ['第一次使用', '讀者還沒開始用', '這裡會放什麼、有什麼用', '開始的第一步，例如「去看本週新書」'],
          ['沒有結果', '搜尋或篩選的條件沒有符合', '用了什麼條件、可以怎麼改', '放寬條件：清除篩選、看全部'],
          ['已經清空', '讀者把事情做完了', '確認完成，例如「通知都看完了」', '接下來可以去的地方'],
          ['發生錯誤', '頁面沒拿到資料，不是真的空', '載入失敗，資料沒有不見', '重試，或先走另一條路'],
        ] },
        { type: 'p', text: '語氣也跟著不同。第一次使用是邀請，可以說明這個功能的用處；沒有結果要幫讀者找到問題，例如把搜尋的詞重複一次，打錯的字就在眼前；已經清空是完成，不需要再教人怎麼加入第一筆；只有真的出錯時才用錯誤的樣子，平常的空不要用紅色與警告圖示。個案分析練習的第二題，把下面八個畫面歸到這四種。' },
        { type: 'example', id: 'ixd06-empties' },
        { type: 'p', text: '設計練習的第二題（中階）是「沒有結果」的空狀態：標題說出搜尋了什麼，下面有建議，最後有兩個下一步。問題在主次：主要的「看全部新書」看起來比次要的連結還不重要。這一題產生的 CSS 會在每一條宣告上面註明它來自哪一個控制項，讀讀看控制項實際改了哪些地方。檢查先在搜尋框輸入、送出，讓時間往前走，再檢查空狀態；最後按下「看全部新書」，確認下一步真的有作用。' },
      ],
    },
    {
      id: 'ixd06-error', title: '載入失敗：說出發生什麼，讓人重試',
      blocks: [
        { type: 'p', text: '錯誤狀態要說出四件事：什麼失敗了（用讀者的話，不是錯誤代碼）、資料有沒有受影響、可以重試（retry），以及暫時不能重試時的另一條路。「為你推薦」載入失敗時，狀態列說推薦書單暫時載入不了，也說書單和購物車不受影響，旁邊是「重新載入」與「先看本週新書」。' },
        { type: 'example', id: 'ixd06-picks' },
        { type: 'p', text: '重試也是一個操作，它也需要回饋。按下「重新載入」之後，清單回到載入中，狀態列說正在載入；如果第二次也失敗，訊息要和第一次不同，例如「還是載入不了（已重試 1 次）」。如果第二次失敗後顯示的是一模一樣的訊息，畫面看起來就像按鈕沒有作用，讀者無從分辨是又失敗了，還是根本沒有重試。' },
        { type: 'callout', tone: 'warning', title: '最常見的錯：把失敗畫成空的', text: '程式在請求失敗時常常只留下一份空的清單，畫面於是顯示「你還沒有任何訂單」。這句話是錯的：讀者其實有訂單，頁面只是沒拿到。看到這句話的讀者可能以為訂單不見了，甚至再買一次。設計每一份清單時，把「伺服器回答了沒有」和「沒有拿到回答」分成兩種狀態，各自有自己的文字與下一步。' },
        { type: 'p', text: '錯誤訊息裡的「發生了什麼、怎麼修正」，以及送出前就預防錯誤，是另一個題目；這一節只處理資料沒有載入的情況。' },
      ],
    },
    {
      id: 'ixd06-progress', title: '長時間的任務：進度、狀態訊息與取消',
      blocks: [
        { type: 'p', text: '超過 10 秒的任務，例如匯出一年的訂單紀錄，需要三樣東西。第一是進度：算得出完成多少時用進度條，讓人估計還要多久。第二是狀態訊息：在開始、完成與取消這些重要的時刻說一句話；連續的百分比交給進度條，不要每秒改寫一次訊息，免得螢幕閱讀器的使用者每秒被打斷一次。第三是取消：讓人隨時能停下來，並在按下之前就說清楚已完成的部分會不會保留。' },
        { type: 'p', text: '這些互動有一部分寫在 HTML 的標記裡，所以進階練習直接修改頁面的 HTML。原則是原生（native）的 HTML 優先：`<progress max="100" value="30">` 本身就是進度條，瀏覽器會把目前的值提供給輔助科技；`<label for>` 替它取名稱；`<button>` 本來就能用 Tab 到達、用 Enter 或空白鍵啟動。用 `<div>` 加上 ARIA 的 role 也能說出角色，但角色只是一個說明，值的更新、鍵盤的行為都要自己寫指令稿補上。狀態訊息則是 ARIA 用得上的地方：HTML 沒有一般用途的元素能說「這一塊的文字改變時，請找適當的時機讀出來」，`role="status"` 就是為這件事存在的（原生的 `<output>` 角色也是 status，是給計算或操作的結果用的）。' },
        { type: 'p', text: '`aria-busy` 要放在內容正在被替換的地方，例如載入中的清單；不要把它放在要被讀出的狀態訊息外面。匯出時這一區的內容沒有被替換，要讓人聽到的正是狀態訊息，所以這一題不用 aria-busy。' },
        { type: 'p', text: '設計練習的第三題（進階）是「匯出訂單紀錄」：樣式與指令稿都寫好了，進度條、標籤、狀態訊息與取消按鈕的標記還不對。檢查先讀角色與名稱，再按「開始匯出」、讓時間往前走 3 秒多，確認進度條帶著目前的值，最後在「取消匯出」上按 Enter，確認鍵盤也能取消。' },
        { type: 'callout', tone: 'note', title: '檢查讀的是標記，不是朗讀', text: '練習裡的角色與名稱檢查，是本站依標籤與屬性推出的簡化規則；即時區域實際有沒有被念出來、什麼時候念，各家螢幕閱讀器不同，這裡檢查不到。通過檢查是必要條件，不是證明：它說明標記寫對了，說明不了狀態訊息在真實的情況下有沒有被聽到、被看到。要知道實際的情況，用真的螢幕閱讀器操作一遍，並觀察真的使用者。' },
        { type: 'list', items: [
          '用瀏覽器的開發者工具把網路調慢，看看每個頁面在等待時畫面說了什麼。',
          '把網路切斷再打開頁面：畫面說的是「沒有資料」，還是「載入失敗」？',
          '只用鍵盤把一個長任務從開始做到取消，每一步都到得了、按得下去嗎？',
        ] },
      ],
    },
  ],
  examples: [],
  exercises: [],
  quiz: [
    {
      id: 'ixd06-q1', prompt: '按下書籍頁的「出版資訊」，內容大約 0.3 秒就在原地展開。依本課的決策表，等待時最合適的指示是哪一個？',
      options: [
        '先顯示轉圈，內容出現後再拿掉',
        '先畫出出版資訊的骨架',
        '不顯示指示：很快就好的等待，畫一個一閃而過的指示，反而像畫面出了問題',
        '顯示進度條與取消按鈕',
      ],
      answer: 2,
      explanation: '不到 1 秒的等待落在決策表的 R1：不顯示指示。0.3 秒的轉圈或骨架只會閃一下，看起來像畫面跳動；內容在原地展開，本身就是回饋。進度條與取消是給超過 10 秒、算得出進度的任務。這些秒數是經驗法則（C），不是標準。',
    },
    {
      id: 'ixd06-q2', prompt: '「本週新書」的骨架列為什麼要和真的書一樣高？',
      options: [
        '書到的那一刻只是灰色長條換成文字，清單的高度不變，下面的內容不會被推走',
        'WCAG 要求骨架和內容一樣高',
        '骨架越高，讀者越覺得載入很快',
        '螢幕閱讀器會念出骨架的高度',
      ],
      answer: 0,
      explanation: '骨架和代替的內容一樣大時，內容到了不會造成版面位移：正要按的東西不會被推走，剛才看的位置也不會移動。這是本課規範（B），不是 WCAG 的準則；骨架列的高度和載入的感受快慢無關，而且骨架列標著 aria-hidden，螢幕閱讀器不會讀它。',
    },
    {
      id: 'ixd06-q3', prompt: '轉圈和進度條的差別，下面哪一個說法最準確？',
      options: [
        '轉圈適合超過 10 秒的任務，進度條適合 1 秒內的等待',
        '轉圈只說「正在進行」（不確定的進度）；進度條說出完成了多少（確定的進度），要系統算得出進度才能用',
        '進度條一定要配取消按鈕，轉圈不能有取消按鈕',
        '轉圈只能用在清單，進度條只能用在上傳',
      ],
      answer: 1,
      explanation: '兩者的差別在說得出多少資訊：轉圈表示正在做，但說不出還要多久；進度條說出完成的比例，讓人估計剩下的時間，前提是系統真的算得出進度。取消和指示的種類無關，依本課的決策表看的是等多久：超過 10 秒時，不論轉圈或進度條都配取消。',
    },
    {
      id: 'ixd06-q4', prompt: '讀者搜尋「海風的日紀」，書目裡沒有符合的書。下面哪一個空狀態最好？',
      options: [
        '只寫「沒有資料」',
        '顯示紅色的錯誤圖示與「搜尋失敗」',
        '自動跳回首頁',
        '說出搜尋了「海風的日紀」，建議檢查錯字或改用作者名，並提供「看全部新書」這個下一步',
      ],
      answer: 3,
      explanation: '這是「沒有結果」的空狀態：伺服器正常回答了「沒有」，搜尋並沒有失敗，所以不該用錯誤的樣子。好的空狀態說出為什麼是空的（重複搜尋的詞，打錯的字就在眼前）、說出可以怎麼改，並給一個下一步。「沒有資料」說不出原因；自動跳走則讓讀者不知道剛才發生了什麼。',
    },
    {
      id: 'ixd06-q5', prompt: '打開「訂單紀錄」時伺服器回應 500，頁面卻顯示「你還沒有任何訂單」。問題出在哪裡？',
      options: [
        '這句話的字太小',
        '把失敗畫成了空的：讀者其實有訂單，頁面只是沒拿到；應該說出載入失敗、資料沒有不見，並提供重試',
        '應該改用轉圈，一直轉到伺服器恢復為止',
        '沒有問題，對讀者來說結果都一樣是看不到訂單',
      ],
      answer: 1,
      explanation: '「伺服器回答了沒有」和「沒有拿到回答」是兩種狀態。把失敗畫成空的，畫面說了一句錯的話，讀者可能以為訂單不見了，甚至再買一次。錯誤狀態要說出發生了什麼、資料沒有受影響，並提供重試；一直轉圈則讓人無止境地等，也沒有說出失敗。',
    },
    {
      id: 'ixd06-q6', prompt: '「為你推薦」載入失敗，讀者按了「重新載入」，第二次也失敗，畫面顯示和第一次一模一樣的訊息。最好的改法是哪一個？',
      options: [
        '拿掉「重新載入」，免得讀者一直按',
        '在背景每秒自動重試，直到成功',
        '重試時回到載入中；又失敗時換成「還是載入不了（已重試 1 次）」，並提供另一條路，例如先看本週新書',
        '只把訊息改成紅色',
      ],
      answer: 2,
      explanation: '重試也是一個操作，需要回饋：按下之後回到載入中，結果出來時說出新的狀況。訊息一模一樣時，畫面看起來像按鈕沒有作用。拿掉重試讓人無路可走；每秒自動重試會一直打擾伺服器，也沒有告訴讀者發生什麼；只改顏色則仍說不出這是第二次的結果。',
    },
    {
      id: 'ixd06-q7', prompt: '匯出訂單紀錄要 30 秒，頁面有進度條，也有一個 role="status" 的狀態訊息。狀態訊息多久改寫一次比較好？',
      options: [
        '在開始、完成與取消這些重要的時刻改寫；連續的百分比交給進度條',
        '每完成 1% 就改寫一次，讓讀者隨時知道進度',
        '不需要狀態訊息，有進度條就夠了',
        '改用 role="alert"，每秒改寫一次',
      ],
      answer: 0,
      explanation: '即時區域的文字一改變，輔助科技就可能讀出來；每 1% 改寫一次，螢幕閱讀器的使用者會不斷被打斷。連續的進度交給進度條，狀態訊息只在重要的時刻說一句話。沒有狀態訊息時，開始與完成都沒有被說出來；role="alert" 會打斷正在念的內容，不適合例行的進度消息。',
    },
    {
      id: 'ixd06-q8', prompt: '匯出頁的「取消匯出」原本是 `<div role="button" tabindex="0">`，為什麼改成 `<button type="button">` 比較好？',
      options: [
        '`<div>` 裡不能放文字',
        '`<button>` 的外觀一定比較好看',
        '只有 `<button>` 能接收點擊事件',
        '原生按鈕本來就在 Tab 的順序裡，按 Enter 或空白鍵就會啟動；`<div>` 加上 role 與 tabindex 只補上角色與焦點，按鍵還要自己寫指令稿',
      ],
      answer: 3,
      explanation: 'role="button" 只說明它是按鈕，不會帶來按鈕的行為；tabindex 讓它能取得焦點，但按 Enter 或空白鍵不會觸發點擊，要另外寫鍵盤的指令稿。原生的 `<button>` 這些都有，所以原生元素優先。`<div>` 也能放文字、接收點擊，外觀則由 CSS 決定，和用哪一個元素無關。',
    },
  ],
  webCode: {
    modes: ['beginner', 'intermediate', 'advanced'],
    examples: [saved, picks],
    exercises: [loading, nextStep, exportExercise],
  },
  cases: {
    scenarios: [indicators, empties],
    exercises: [
      {
        id: 'ixd06-x-search-wait', kind: 'choice', scenario: 'ixd06-indicators', title: '全站搜尋的等待：顯示什麼',
        statement: '依本課的決策表選出等待時的指示。情況：讀者在全站搜尋「燈塔」，結果是一份書單，版面和平常的書單一樣；開發小組量到大約要等 3 秒；伺服器一次回傳整份結果，中途算不出完成了多少。先判斷這個情況在三個條件上的值，再查表。',
        query: { query: 'rule', table: 'indicators', when: { wait: '1 到 10 秒', what: '頁面的內容', known: '算不出' } },
        options: [
          { value: 'spinner', label: '轉圈（不確定的進度）' },
          { value: 'none', label: '不顯示指示' },
          { value: 'skeleton', label: '骨架畫面' },
          { value: 'bar,cancel', label: '進度條加上取消按鈕' },
        ],
        hints: [
          '3 秒落在哪一段？等的是一份版面已知的書單，還是一個操作的結果？',
          '找到涵蓋這個組合的規則之後，看看它有沒有用到第三個條件。',
        ],
        explanation: '3 秒落在「1 到 10 秒」；等的是一份版面和平常一樣的書單，是頁面的內容；依本課的決策表落在 R2：骨架畫面，這時算不算得出進度不影響結果。骨架畫面在等待時就畫出書單的形狀，結果到了只是把灰色長條換成文字。轉圈是很多產品的做法，也說得通，但它只說「正在進行」，不預告結果的樣子；不顯示指示是給 1 秒內就好的等待；進度條加取消是給超過 10 秒、算得出進度的任務。其他合理的選擇：搜尋常常 1 秒內就好、偶爾才變慢時，可以像「我的書單」一樣先不畫，過一小段時間還沒好才畫骨架；搜尋結果的版面每次差很多時，一行「正在搜尋…」加上轉圈也合理。這張表是本課整理的經驗法則（C），秒數是大約值。',
        mistakes: [
          { answer: { choice: '0' }, rule: 'choice.wrong', why: '轉圈是常見的選擇，但依本課的決策表，1 到 10 秒、等的是版面已知的內容時用骨架畫面：它除了說正在載入，還預告書單會出現在哪裡。' },
          { answer: { choice: '1' }, rule: 'choice.wrong', why: '3 秒不算短：畫面完全不動的 3 秒裡，看不出是在搜尋，還是沒有按到。「不顯示指示」只給 1 秒內就好的等待。' },
          { answer: { choice: '3' }, rule: 'choice.wrong', why: '進度條需要算得出完成了多少，這個搜尋算不出；取消按鈕是給超過 10 秒的等待。3 秒的搜尋，讀者想換個詞時直接再搜尋一次就好。' },
        ],
      },
      {
        id: 'ixd06-x-empties', kind: 'classify', scenario: 'ixd06-empties', title: '這是哪一種空',
        statement: '依本課的四種空狀態，把八個畫面分類。先問「為什麼沒有東西」：讀者還沒開始用、找的條件沒有符合、剛把事情做完，還是頁面根本沒拿到資料。',
        items: Object.keys(EMPTY_ANSWER),
        categories: [
          { id: 'first', label: '第一次使用：還沒有資料' },
          { id: 'none', label: '沒有結果：條件沒有符合' },
          { id: 'cleared', label: '已經清空：事情做完了' },
          { id: 'error', label: '發生錯誤：其實不是空的' },
        ],
        answer: EMPTY_ANSWER,
        hints: [
          '先找出伺服器或網路出了問題的那幾個：頁面沒拿到資料，不是真的空。',
          '購物車結帳後變空，和從來沒有加過書的購物車，看起來一樣，原因不一樣。',
        ],
        explanation: '第一次使用：新會員的書單與書評還沒有資料，空狀態要說明這裡會放什麼、怎麼開始，例如「去看本週新書」「寫第一則書評」。沒有結果：錯字的搜尋與太窄的篩選，伺服器正常回答了「沒有」，空狀態要說出用了什麼條件，並提供放寬的方法，例如清除篩選、改用作者名。已經清空：結帳後的購物車與清除後的通知，是事情做完了，空狀態可以確認結果（「訂單已送出」「通知都看完了」）並給下一步（查看訂單、繼續逛書），不需要教人怎麼加入第一本書。發生錯誤：伺服器出錯與沒有網路，頁面根本沒拿到資料，這時不能說「沒有」，要說出載入失敗、資料沒有不見，並提供重試。其他合理的看法：沒有網路時，如果頁面存著上次的書單，也可以先顯示舊的資料並標明可能不是最新的，那就不再是空狀態；有些產品在結帳後直接帶到訂單完成頁，讀者不會看到空的購物車。這四種是本課的分法（B），用來決定空狀態要說什麼、給什麼下一步。',
        mistakes: [
          { answer: { ...EMPTY_ANSWER, 'm-orders': 'none' }, rule: 'classify.category', why: '伺服器出錯時，頁面一樣沒有拿到訂單，看起來和「沒有結果」相同；但讀者其實有訂單，說「沒有」會讓人以為訂單不見了。頁面沒拿到資料，是發生錯誤。' },
          { answer: { ...EMPTY_ANSWER, 'm-cart': 'first' }, rule: 'classify.category', why: '空的購物車看起來和新會員的一樣；但這位讀者剛完成結帳，這是事情做完的空。這時要確認訂單已經送出，而不是教人怎麼加入第一本書。' },
          { answer: { ...EMPTY_ANSWER, 'm-filter': 'error' }, rule: 'classify.category', why: '一本都沒有，就以為系統壞了；但伺服器正常回答了「沒有符合的書」，是篩選太窄。這時要說出用了哪些篩選，並提供清除篩選。' },
        ],
      },
    ],
  },
};
