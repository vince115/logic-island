import type { CaseExercise, CaseScenario } from '@/lib/case/types';
import type { WebExample, WebExercise } from '@/lib/webcode/lesson';
import type { LessonContent } from '../schema';

/*
 * DSY10 設計到程式：Token 輸出管線 (DSY-3). An advanced lesson of the design-systems island (設計系統島). 潮汐 (Tide),
 * 島嶼生活集團's design system, now feeds 島嶼書店's website and its Android app: one token file (tide.tokens.json) is
 * turned into tokens.css and TideTokens.kt by a pipeline, and nobody edits the outputs. It builds on DSY03 (tiers and
 * aliases): the alias is now `{blue.700}` in the source file instead of var() in one style sheet.
 * Pages: every page is a small pipeline. The source is JSON in a visible <pre id="source">; the fixed script.js
 * (PIPELINE_JS) reads it, resolves aliases, transforms each value per platform and fills the two output <pre>s, and
 * paints a web and an app preview; what it cannot read it says in a role="status" line (every JSON.parse is caught, so a
 * learner's broken JSON is never an uncaught error). Two fixed example pages: the pipeline working, and a hand-edited
 * output (drift, then overwritten by a rebuild). Two advanced exercises on the HTML fragment (W18c), both answered in the
 * source's JSON: aliases where a colour was hard-coded and a token that lived only in the generated CSS; and one
 * dimension token with number and unit where each platform had its own string. A page button has the designer change the
 * source and rebuild (W1 click), so a hard-coded value or an edited output fails after it.
 * Facts (checked 2026-12-11): the Design Tokens Community Group's Format Module 2025.10 (its first stable version; a
 * community group report, not a W3C Standard): $value, $type (inherited from groups), {group.token} aliases, no circular
 * references, dimension as { value, unit } with px or rem, colour as an object. The lesson's colours are a hex string
 * (said so in the text); its pipeline knows colour and dimension only. Style Dictionary: the predefined transforms
 * name/kebab, name/camel, color/composeColor and size/compose/dp give the shapes the pages' outputs copy; DTCG support
 * since version 4. Case analysis (CA1): output lines sorted by platform or wrong, practices that keep or break the single
 * source (classify), and one change's steps (order). Products, colours and team rules are illustrative.
 */

// ---- shared values ---------------------------------------------------------------------------------------------------
/** The brand blue 700 and the danger red 700, before and after the demo tool's change to the source. */
const BLUE_700 = '#1e5bb8';
const BLUE_700_NEW = '#174a96';
const RED_700 = '#b3261e';
const RED_700_NEW = '#8c1d18';

/** Every page's look: the source and the outputs, the two previews, the status line and the demo tool (a dashed box). */
const BOARD_CSS = `* { box-sizing: border-box; }
body { margin: 0; padding: 12px; font-family: sans-serif; font-size: 16px; color: #23282f; background-color: #f4f6f8; }
h2 { margin: 0 0 4px; font-size: 15px; }
pre { margin: 0 0 8px; padding: 8px 6px; border: 1px solid #c3cad3; border-radius: 6px; background-color: #ffffff; font-family: ui-monospace, Menlo, Consolas, monospace; font-size: 13px; line-height: 1.5; white-space: pre-wrap; overflow-wrap: anywhere; }
.cols { display: flex; flex-wrap: wrap; gap: 0 12px; }
.cols > div { flex: 1 1 250px; min-width: 0; }
.cols > .source { flex-basis: 278px; }
.status { margin: 0 0 12px; padding: 8px 12px; border-left: 4px solid #5b6472; background-color: #ffffff; font-size: 15px; line-height: 1.5; overflow-wrap: anywhere; }
.status[data-state="failed"] { border-left-color: #b3261e; }
.product { margin: 0 0 12px; }
.card { padding: var(--card-padding, 12px); border: 1px solid #c3cad3; border-radius: 4px; background-color: #ffffff; }
.app .card { border-radius: 16px; }
.card p { margin: 0 0 8px; }
.price { font-weight: 700; color: var(--color-sale); }
.buy { padding: 8px 16px; border: 0; border-radius: 6px; background-color: var(--color-action, #5b6472); color: #ffffff; font-family: inherit; font-size: 16px; }
.app .buy { border-radius: 20px; }
.cover { width: var(--card-cover, 40px); height: 56px; margin-bottom: 4px; padding: 4px; border: 1px solid #9aa3ae; background-color: #d4e2f7; font-size: 13px; }
.tools { display: flex; flex-wrap: wrap; align-items: center; gap: 6px 12px; padding: 8px 12px; border: 1px dashed #5b6472; background-color: #ffffff; font-size: 14px; }
.tools p { margin: 0; }
.tools button { padding: 6px 12px; border: 1px solid #5b6472; border-radius: 6px; background-color: #ffffff; color: #23282f; font-family: inherit; font-size: 15px; }`;

/** The page's pipeline: read, resolve aliases, transform per platform, write both outputs. No template literals (String.raw). */
const PIPELINE_JS = String.raw`// 這一頁的管線（示意）：真實專案用 Style Dictionary 這類工具，在建置時做同樣的事
const $ = (selector) => document.querySelector(selector);
const show = (selector, text) => { const el = $(selector); if (el) el.textContent = text; };
// 狀態列：成功或失敗，都用一句話說出來
function report(text, failed = false) {
  show('#status', text);
  $('#status')?.setAttribute('data-state', failed ? 'failed' : 'ok');
}

// 一、讀來源：走進每一層群組，收集有 $value 的 token；token 沒寫 $type，就用群組的
function readSource() {
  if (!$('#source')) throw new Error('頁面裡找不到 <pre id="source">');
  const data = JSON.parse($('#source').textContent);
  if (!data || typeof data !== 'object') throw new Error('來源的最外層要是一組大括號');
  return data;
}
function collect(group, type, path = [], found = new Map()) {
  for (const [name, item] of Object.entries(group)) {
    if (name.startsWith('$')) continue;
    const full = [...path, name].join('.');
    if (/[.{}]/.test(name)) throw new Error('名稱「' + name + '」裡不能有句點或大括號');
    if (!item || typeof item !== 'object') throw new Error('「' + full + '」要寫成 { "$value": … }');
    if ('$value' in item) found.set(full, { type: item.$type ?? type, value: item.$value });
    else collect(item, item.$type ?? type, [...path, name], found);
  }
  return found;
}

// 二、解析別名：值是 {群組.名稱} 的，換成那個 token 的值，一路追到實際的值
function resolve(name, tokens, trail = []) {
  if (trail.includes(name)) throw new Error('別名繞回自己：' + [...trail, name].join(' → '));
  const value = tokens.get(name).value;
  const alias = typeof value === 'string' && /^\{(.+)\}$/.exec(value);
  if (!alias) return value;
  if (!tokens.has(alias[1])) throw new Error('「' + name + '」指向 ' + value + '，來源裡沒有這個 token');
  return resolve(alias[1], tokens, [...trail, name]);
}

// 三、轉換：同一個值，換成每個平台的寫法
function transform(name, type, value) {
  const bad = (need) => new Error('「' + name + '」的值 ' + JSON.stringify(value) + ' 不對：' + need);
  if (type === 'color') {
    if (typeof value !== 'string' || !/^#[0-9a-f]{6}$/i.test(value)) throw bad('顏色要寫 "#rrggbb"，或別名 "{群組.名稱}"');
    return { name, web: value.toLowerCase(), app: 'Color(0xFF' + value.slice(1).toUpperCase() + ')' };
  }
  if (type === 'dimension') {
    if (typeof value?.value !== 'number' || !['px', 'rem'].includes(value.unit)) throw bad('長度要寫 { "value": 數字, "unit": "px" }（單位只能是 px 或 rem）');
    return { name, web: value.value + value.unit, app: (value.unit === 'rem' ? value.value * 16 : value.value) + '.dp' };
  }
  throw new Error('「' + name + '」的 $type 不是這條管線認得的 color 或 dimension');
}

// 四、寫出兩個平台的檔案。產品的預覽也在這裡上色；App 的預覽是示意，把 1dp 當成 1px 來畫
const cssName = (name) => '--' + name.replaceAll('.', '-');
const kotlinName = (name) => name.replace(/[.-]+(.)/g, (all, c) => c.toUpperCase());
function build(note = '') {
  const previews = [$('.web'), $('.app')].filter(Boolean);
  for (const el of previews) el.removeAttribute('style');
  try {
    const data = readSource(), tokens = collect(data, data.$type);
    const out = [...tokens].map(([name, token]) => transform(name, token.type, resolve(name, tokens)));
    show('#css-out', ['/* 自動產生，請勿手動修改 */', ':root {', ...out.map((t) => '  ' + cssName(t.name) + ': ' + t.web + ';'), '}'].join('\n'));
    show('#app-out', ['// 自動產生，請勿手動修改', 'object TideTokens {', ...out.map((t) => '  val ' + kotlinName(t.name) + ' = ' + t.app), '}'].join('\n'));
    for (const el of previews) for (const t of out) el.style.setProperty(cssName(t.name), t.web);
    report(note + '建置完成：' + out.length + ' 個 token，輸出到 2 個平台。');
  } catch (error) {
    show('#css-out', '（這次建置沒有輸出）');
    show('#app-out', '（這次建置沒有輸出）');
    report(note + '建置失敗：' + explain(error), true);
  }
}
const explain = (error) => error instanceof SyntaxError ? '來源不是合法的 JSON。瀏覽器說：' + error.message : error.message;

// 示範工具：設計小組改來源裡的 token，再重新建置
function designTeam(changes) {
  try {
    const data = readSource();
    for (const [name, value] of Object.entries(changes)) {
      const token = name.split('.').reduce((at, key) => at?.[key], data);
      if (token?.$value === undefined) throw new Error('來源裡沒有 ' + name + ' 這個 token');
      token.$value = value;
    }
    show('#source', print(data));
  } catch (error) { report('設計小組改不了來源：' + explain(error), true); return; }
  build('設計小組改了來源。');
}
// 把改過的來源寫回頁面：一個 token 一行，$type 排在群組的最前面
function print(x, pad = '') {
  if (!x || typeof x !== 'object') return JSON.stringify(x);
  const parts = Object.entries(x).sort(([a], [b]) => b.startsWith('$') - a.startsWith('$'))
    .map(([key, v]) => JSON.stringify(key) + ': ' + print(v, pad + '  '));
  if ('$value' in x || 'unit' in x) return '{ ' + parts.join(', ') + ' }';
  return '{\n' + parts.map((p) => pad + '  ' + p).join(',\n') + '\n' + pad + '}';
}
`;

/** A pipeline page's HTML fragment: the source, the two outputs, the status line, the two previews and the demo tool. */
const board = (source: string, card: string, tools: string, cssOut = '') => `<div class="cols">
  <div class="source">
    <h2>來源：tide.tokens.json</h2>
    <pre id="source">
${source}
</pre>
  </div>
  <div>
    <h2>輸出：網頁 tokens.css</h2>
    <pre id="css-out">${cssOut && `\n${cssOut}\n`}</pre>
    <h2>輸出：App TideTokens.kt</h2>
    <pre id="app-out"></pre>
  </div>
</div>
<p class="status" id="status" role="status"></p>
<div class="cols">
  <div class="product web">
    <h2>網頁：島嶼書店</h2>
    <div class="card">
${card}
    </div>
  </div>
  <div class="product app">
    <h2>App：島嶼書店（示意）</h2>
    <div class="card">
${card}
    </div>
  </div>
</div>
<div class="tools">
  <p>示範工具（不是產品的一部分）</p>
${tools}
</div>`;
const BUY_CARD = `      <p>海風的筆記</p>
      <button class="buy" type="button">加入購物車</button>`;
const SALE_CARD = `      <p>海風的筆記 <span class="price">促銷價 NT$ 250</span></p>
      <button class="buy" type="button">加入購物車</button>`;
const COVER_CARD = `      <div class="cover">封面縮圖</div>
      <p>海風的筆記</p>`;

// ---- example 1: the pipeline working ---------------------------------------------------------------------------------
const PIPELINE_SOURCE = `{
  "blue": {
    "$type": "color",
    "700": { "$value": "${BLUE_700}" }
  },
  "color": {
    "$type": "color",
    "action": { "$value": "{blue.700}" }
  },
  "card": {
    "$type": "dimension",
    "padding": { "$value": { "value": 16, "unit": "px" } }
  }
}`;

const pipeline: WebExample = {
  id: 'dsy10-pipeline', title: '一份來源，兩個平台的輸出',
  description: '先看來源 `tide.tokens.json`：三個 token。旁邊（窄螢幕在下面）是管線產生的兩份輸出：網頁的 CSS 變數，與 Android App 的 Kotlin 常數。先逐行對照，同一個 token 在兩個平台各長什麼樣子，再按示範工具的按鈕：它替設計小組在來源裡改兩個值（藍 700 調深、卡片內距改成 20），然後重新建置。注意它沒有碰任何一份輸出。',
  files: {
    html: board(PIPELINE_SOURCE, BUY_CARD, '  <button id="adjust" type="button">改來源並重新建置</button>'),
    css: BOARD_CSS,
    js: `${PIPELINE_JS}
$('#adjust')?.addEventListener('click', () => designTeam({ 'blue.700': '${BLUE_700_NEW}', 'card.padding': { value: 20, unit: 'px' } }));
build();`,
  },
  observe: [
    { check: 'text', selector: '#status', text: '建置完成：3 個 token', match: 'includes', label: '管線讀到來源裡的 3 個 token，建置完成' },
    { check: 'text', selector: '#css-out', text: `--color-action: ${BLUE_700};`, match: 'includes', label: '網頁的輸出：color.action 的別名 {blue.700} 已經換成實際的色碼' },
    { check: 'text', selector: '#app-out', text: 'val colorAction = Color(0xFF1E5BB8)', match: 'includes', label: 'App 的輸出：同一個顏色，換成 Kotlin 的名稱與寫法' },
    { check: 'text', selector: '#css-out', text: '--card-padding: 16px;', match: 'includes', label: '卡片內距在網頁是 16px' },
    { check: 'text', selector: '#app-out', text: 'val cardPadding = 16.dp', match: 'includes', label: '同一個 16，在 App 是 16.dp' },
    { do: 'click', selector: '#adjust' },
    { check: 'style', selector: '.web .buy', property: 'background-color', value: BLUE_700_NEW, label: '只改來源、重新建置，網頁的按鈕就變成 #174a96' },
    { check: 'text', selector: '#app-out', text: 'val colorAction = Color(0xFF174A96)', match: 'includes', label: 'App 的常數也一起變了' },
    { check: 'style', selector: '.web .card', property: 'padding-top', value: '20px', label: '網頁的卡片內距變成 20px' },
    { check: 'text', selector: '#app-out', text: 'val cardPadding = 20.dp', match: 'includes', label: 'App 的卡片內距變成 20.dp' },
  ],
};

// ---- example 2: an output edited by hand --------------------------------------------------------------------------------
const DRIFT_SOURCE = `{
  "blue": {
    "$type": "color",
    "700": { "$value": "${BLUE_700}" }
  },
  "color": {
    "$type": "color",
    "action": { "$value": "{blue.700}" }
  }
}`;

const drift: WebExample = {
  id: 'dsy10-drift', title: '直接改輸出：先分岔，再消失',
  description: '上線前一晚，主管要按鈕深一點。前端工程師打開產生的 `tokens.css`，把 `--color-action` 那一行手改成 #174a96。頁面現在就停在這一刻：先比較網頁與 App 的按鈕，再看來源裡的藍 700。接著按「重新建置」，模擬隔天有人改了別的 token、管線照常跑一次，看手改的那一行怎麼了。最後按「改來源再建置」：同一個決定，換成在來源裡改。',
  files: {
    html: board(DRIFT_SOURCE, BUY_CARD, `  <button id="rebuild" type="button">重新建置</button>
  <button id="fix-source" type="button">改來源再建置</button>`),
    css: BOARD_CSS,
    js: `${PIPELINE_JS}
$('#rebuild').addEventListener('click', () => build('管線重新跑了一次。'));
$('#fix-source').addEventListener('click', () => designTeam({ 'blue.700': '${BLUE_700_NEW}' }));
build();
// 模擬前一晚的手改：只動產生出來的 tokens.css 與用到它的網頁，來源沒有改
show('#css-out', $('#css-out').textContent.replace('--color-action: ${BLUE_700};', '--color-action: ${BLUE_700_NEW}; /* 手改 */'));
$('.web').style.setProperty('--color-action', '${BLUE_700_NEW}');
show('#status', '上線前一晚：tokens.css 被手改了一行，來源沒有改。');`,
  },
  observe: [
    { check: 'style', selector: '.web .buy', property: 'background-color', value: BLUE_700_NEW, label: '手改之後：網頁的按鈕是 #174a96' },
    { check: 'style', selector: '.app .buy', property: 'background-color', value: BLUE_700, label: 'App 的按鈕還是 #1e5bb8：它的輸出沒有人改，兩個平台分岔了' },
    { do: 'click', selector: '#rebuild' },
    { check: 'text', selector: '#css-out', text: `--color-action: ${BLUE_700};`, match: 'includes', label: '重新建置之後，整份 tokens.css 照來源重寫，手改的那一行不見了' },
    { check: 'style', selector: '.web .buy', property: 'background-color', value: BLUE_700, label: '網頁的按鈕變回 #1e5bb8：主管要的深藍消失了，沒有人收到通知' },
    { do: 'click', selector: '#fix-source' },
    { check: 'style', selector: '.web .buy', property: 'background-color', value: BLUE_700_NEW, label: '改在來源裡：網頁的按鈕變成 #174a96' },
    { check: 'style', selector: '.app .buy', property: 'background-color', value: BLUE_700_NEW, label: 'App 的按鈕也變成 #174a96，之後再建置也不會消失' },
  ],
};

// ---- exercise 1: everything goes back to the source (advanced, HTML fragment) ------------------------------------------
/** The exercise's source: `color` holds the two lines the learner works on. */
const saleSource = (color: string) => `{
  "blue": {
    "$type": "color",
    "700": { "$value": "${BLUE_700}" }
  },
  "red": {
    "$type": "color",
    "700": { "$value": "${RED_700}" }
  },
  "color": {
    "$type": "color",
${color}
  }
}`;
const saleCss = (action: string) => `/* 自動產生，請勿手動修改 */
:root {
  --blue-700: ${BLUE_700};
  --red-700: ${RED_700};
  --color-action: ${action};
  --color-sale: ${RED_700}; /* 上週手動加的 */
}`;
const salePage = (color: string, cssOut = saleCss(BLUE_700)) => board(saleSource(color), SALE_CARD, '  <button id="adjust" type="button">調整色票並重新建置</button>', cssOut);
const ACTION_HARD = `    "action": { "$value": "${BLUE_700}" }`;
const ACTION_ALIAS = '    "action": { "$value": "{blue.700}" }';
const SALE_ALIAS = '    "sale": { "$value": "{red.700}" }';

const SALE_BUILDS = '管線讀得懂來源，建置完成';
const SALE_WEB = '網頁的促銷價是紅 700（#b3261e）';
const SALE_APP = 'App 的輸出裡也有促銷價的顏色 colorSale';
const ACTION_FOLLOWS = '設計小組調整色票之後，網頁的按鈕跟著變成新的藍 700';
const ACTION_FOLLOWS_APP = 'App 輸出的 colorAction 也變成新的藍 700';
const SALE_FOLLOWS = '網頁的促銷價跟著變成新的紅 700';

const sourceExercise: WebExercise = {
  id: 'dsy10-x-source', title: '促銷價的紅色：從輸出搬回來源',
  statement: '島嶼書店的促銷價要用紅色。上週前端工程師直接在產生的 `tokens.css` 裡加了一行 `--color-sale`；今天管線重新建置，那一行就不見了，網頁的促銷價變回一般的文字色，App 則從來沒有過這個顏色。來源裡還有另一個問題：主要動作色 `color.action` 寫死 #1e5bb8，設計小組調整色票時，按鈕不會跟著變。請修改下面 HTML 片段裡的 JSON，也就是 `<pre id="source">` 裡面的文字：一、讓 `color.action` 指向基礎 token `blue.700`；二、在 `color` 群組裡加一個 token `sale`，指向 `red.700`。其他部分不用改：固定的指令稿就是這一頁的管線，它讀來源、寫出兩份輸出，狀態列會說建置成不成功。改完按「執行」看結果。檢查會先看輸出，再按示範工具的按鈕，它替設計小組在來源裡調整藍 700 與紅 700。',
  hints: [
    'token 是有 `$value` 的物件。別名把 `$value` 寫成另一個 token 的完整名稱，外面加大括號，再放進引號裡：`"{blue.700}"`。',
    '`color` 群組裡有兩個 token 時，兩行之間要有逗號，最後一行後面不能有。建置失敗時，先讀狀態列的說明。',
    '`<pre id="css-out">` 裡還留著上週手動加的那一行，但按「執行」之後看看預覽：管線一跑，整份輸出就被重寫了。',
    '先在預覽裡按「調整色票並重新建置」：還沒接好的地方會停在舊的顏色。',
  ],
  explanation: '參考解答：`color` 群組裡寫 `"action": { "$value": "{blue.700}" },` 與 `"sale": { "$value": "{red.700}" }`。兩個修改都在來源裡，一次建置，網頁多了 `--color-sale`，App 多了 `colorSale`。上週的做法有兩個問題：App 的團隊不會知道網頁的輸出多了一行；輸出又是產生的檔案，管線每次都整份重寫，手加的那一行撐不過下一次建置。檢查按下示範工具之後，藍 700 變成 #174a96、紅 700 變成 #8c1d18：用別名的兩個 token 跟著變，寫死色碼的停在原來的顏色。所以單一來源有兩層意思：輸出不手改，來源裡同一個值也只寫一次（DSY03 的別名，在這裡寫成 `{blue.700}`）。`color.action` 寫死時，兩個平台會很一致地一起錯，這種錯比分岔更難發現。',
  fixed: {
    css: BOARD_CSS,
    js: `${PIPELINE_JS}
$('#adjust')?.addEventListener('click', () => designTeam({ 'blue.700': '${BLUE_700_NEW}', 'red.700': '${RED_700_NEW}' }));
build();`,
  },
  starter: { html: salePage(ACTION_HARD) },
  solution: { html: salePage(`${ACTION_ALIAS},\n${SALE_ALIAS}`) },
  steps: [
    { check: 'text', selector: '#status', text: '建置完成', match: 'includes', label: SALE_BUILDS },
    { check: 'style', selector: '.web .price', property: 'color', value: RED_700, label: SALE_WEB },
    { check: 'text', selector: '#app-out', text: 'val colorSale = Color(0xFFB3261E)', match: 'includes', label: SALE_APP },
    { do: 'click', selector: '#adjust' },
    { check: 'style', selector: '.web .buy', property: 'background-color', value: BLUE_700_NEW, label: ACTION_FOLLOWS },
    { check: 'text', selector: '#app-out', text: 'val colorAction = Color(0xFF174A96)', match: 'includes', label: ACTION_FOLLOWS_APP },
    { check: 'style', selector: '.web .price', property: 'color', value: RED_700_NEW, label: SALE_FOLLOWS },
  ],
  mistakes: [
    { files: { html: salePage(ACTION_ALIAS, saleCss(BLUE_700).replace(' /* 上週手動加的 */', '')) }, fails: SALE_WEB,
      why: '主要動作色接好了，促銷價的紅色卻又寫在輸出 `<pre id="css-out">` 裡。管線一跑，整份 tokens.css 照來源重寫，來源裡沒有 `color.sale`，這一行就消失；App 也拿不到它。要新增一個值，改的是來源。' },
    { files: { html: salePage(`${ACTION_HARD},\n${SALE_ALIAS}`) }, fails: ACTION_FOLLOWS,
      why: '促銷價加好了，`color.action` 卻還寫死 #1e5bb8。現在看起來完全正確，因為它剛好和藍 700 同色；設計小組調整色票之後，網頁與 App 的按鈕一起停在舊的藍。改成別名 `{blue.700}`。' },
    { files: { html: salePage(`${ACTION_ALIAS},\n    "sale": { "$value": "${RED_700}" }`) }, fails: SALE_FOLLOWS,
      why: '`color.sale` 搬回來源了，值卻是抄來的色碼：色票裡已經有一份紅 700，這是第二份。設計小組調整紅 700 時，促銷價不會跟著變。' },
    { files: { html: salePage(`${ACTION_ALIAS},\n${SALE_ALIAS},`) }, fails: SALE_BUILDS,
      why: '內容都對，最後一行後面多了一個逗號。JSON 不允許多餘的逗號，整份來源讀不懂，管線就停下來：兩個平台都沒有新的輸出，不會只少一個 token。' },
    { files: { html: salePage(`    "action": { "$value": "blue.700" },\n${SALE_ALIAS}`) }, fails: SALE_BUILDS,
      why: '別名少了大括號：`"blue.700"` 只是一段普通的文字，管線把它當成顏色，發現不是色碼就停下來。別名要寫成 `"{blue.700}"`。' },
  ],
  design: { mode: 'advanced', edit: 'html' },
};

// ---- exercise 2: one dimension, each platform's unit (advanced, HTML fragment) -------------------------------------------
const coverSource = (covers: string[]) => `{
  "card": {
    "$type": "dimension",
${['    "padding": { "$value": { "value": 16, "unit": "px" } }', ...covers].join(',\n')}
  }
}`;
const coverPage = (covers: string[], cssOut = '') => board(coverSource(covers), COVER_CARD, '  <button id="adjust" type="button">封面寬度改成 120</button>', cssOut);
const COVER_TOKEN = '    "cover": { "$value": { "value": 96, "unit": "px" } }';

const COVER_BUILDS = '管線讀得懂來源，建置完成';
const COVER_ONCE = '來源裡一共 2 個 token：卡片內距，與唯一的一個封面寬度';
const COVER_WEB = '網頁的封面寬 96px';
const COVER_APP = 'App 的輸出裡 cardCover 是 96.dp';
const COVER_FOLLOWS = '設計小組把封面寬度改成 120 之後，網頁的封面寬 120px';
const COVER_FOLLOWS_APP = 'App 輸出的 cardCover 變成 120.dp';

const unitExercise: WebExercise = {
  id: 'dsy10-x-unit', title: '封面的寬度：一個數字，兩種單位',
  statement: '書卡的封面縮圖，在網頁與 App 都應該寬 96。設計小組在來源裡替兩個平台各寫了一個 token：`card.cover-web` 是 "96px"，`card.cover-app` 是 "96dp"。管線看不懂這兩個值，建置失敗，兩個平台都沒有新的輸出。請修改 HTML 片段裡 `<pre id="source">` 的 JSON，把它們合成一個 token `card.cover`，照著上一行 `card.padding` 的寫法，把數字與單位分開。各平台的單位交給轉換：網頁的元件讀 `--card-cover`，應該得到 96px；App 的元件讀 `cardCover`，應該得到 96.dp。改完按「執行」看輸出。檢查最後會按示範工具的按鈕，它替設計小組在來源裡把 `card.cover` 改成 120。',
  hints: [
    '先讀狀態列：它說哪一個 token 的值不對，以及該寫成什麼樣子。',
    '`card.padding` 的 `$value` 是一個物件，裡面有 `value`（數字，不加引號）與 `unit`（有引號）。`card.cover` 也這樣寫。',
    '兩個平台要的是同一個決定，所以來源裡只留一個 `cover`，原來的 `cover-web` 與 `cover-app` 都要拿掉。',
    '單位不用想 App：規格只允許 px 與 rem，dp 是轉換到 Android 時才加上的。',
  ],
  explanation: '參考解答：刪掉 `cover-web` 與 `cover-app`，寫一個 `"cover": { "$value": { "value": 96, "unit": "px" } }`。設計的決定是「96」，px 與 dp 是平台的寫法；數字與單位分開，轉換才能各自處理：網頁接成 `96px`，App 接成 `96.dp`。如果來源寫的是 "96px" 這段文字，管線要先從文字裡拆出數字，遇到 "96 px"、"96.0px" 又要再猜一次；DTCG 的 2025.10 版把長度規定成數字加單位的物件，單位只能是 px 或 rem。dp、pt 這些平台自己的單位不進來源，由轉換加上。每個平台一個 token，則是把第二份來源藏進同一個檔案：設計小組改 `card.cover` 時，另外一份不會跟著變。寫 `{ "value": 6, "unit": "rem" }` 也會通過，因為這條管線把 1rem 當成 16px；換算的基準要由團隊先說好。',
  fixed: {
    css: BOARD_CSS,
    js: `${PIPELINE_JS}
$('#adjust')?.addEventListener('click', () => designTeam({ 'card.cover': { value: 120, unit: 'px' } }));
build();`,
  },
  starter: { html: coverPage(['    "cover-web": { "$value": "96px" }', '    "cover-app": { "$value": "96dp" }']) },
  solution: { html: coverPage([COVER_TOKEN]) },
  steps: [
    { check: 'text', selector: '#status', text: '建置完成', match: 'includes', label: COVER_BUILDS },
    { check: 'text', selector: '#status', text: '：2 個 token', match: 'includes', label: COVER_ONCE },
    { check: 'style', selector: '.web .cover', property: 'width', value: '96px', label: COVER_WEB },
    { check: 'text', selector: '#app-out', text: 'val cardCover = 96.dp', match: 'includes', label: COVER_APP },
    { do: 'click', selector: '#adjust' },
    { check: 'style', selector: '.web .cover', property: 'width', value: '120px', label: COVER_FOLLOWS },
    { check: 'text', selector: '#app-out', text: 'val cardCover = 120.dp', match: 'includes', label: COVER_FOLLOWS_APP },
  ],
  mistakes: [
    { files: { html: coverPage(['    "cover": { "$value": "96px" }']) }, fails: COVER_BUILDS,
      why: '合成一個 token 了，值卻還是文字 "96px"。對網頁來說剛好能用，對 App 沒有意義；長度要寫成數字與單位分開的物件，轉換才知道哪一部分是數字。' },
    { files: { html: coverPage(['    "cover": { "$value": { "value": 96, "unit": "dp" } }']) }, fails: COVER_BUILDS,
      why: '想著 App 用 dp，就把單位寫成 dp。dp 是 Android 的寫法，規格的單位只有 px 與 rem；平台自己的單位由轉換加上，不寫進來源。' },
    { files: { html: coverPage([COVER_TOKEN, '    "cover-app": { "$value": { "value": 96, "unit": "px" } }']) }, fails: COVER_ONCE,
      why: '寫法對了，卻替 App 多留一個 `cover-app`。同一個決定在來源裡有兩份：設計小組把 `card.cover` 改成 120 時，`cover-app` 仍然停在 96，哪一份才算數就沒有人知道了。' },
    { files: { html: coverPage([], '/* 自動產生，請勿手動修改 */\n:root {\n  --card-padding: 16px;\n  --card-cover: 96px;\n}') }, fails: COVER_WEB,
      why: '把看不懂的兩行拿掉，建置就成功了，再到輸出 `<pre id="css-out">` 補上 `--card-cover: 96px`。管線一跑就把輸出整份重寫，封面的寬度在兩個平台都不見了。' },
    { files: { html: coverPage(['    "cover-web": { "$value": { "value": 96, "unit": "px" } }']) }, fails: COVER_WEB,
      why: '值的寫法對了，也只剩一個 token，名字卻還叫 `cover-web`：輸出的變數變成 `--card-cover-web`，元件讀的是 `--card-cover`，對不上。名字說的是用途，不是平台。' },
  ],
  design: { mode: 'advanced', edit: 'html' },
};

// ---- case analysis: scenarios ------------------------------------------------------------------------------------------
const lines: CaseScenario = {
  id: 'dsy10-lines', title: '新人寫的轉換：十行輸出',
  description: '潮汐的管線要加上 Android App。一位新人寫好第一版轉換，試跑之後印出十行輸出，有些屬於網頁的 `tokens.css`，有些屬於 App 的 `TideTokens.kt`，有些哪一邊都不能用。下面是來源裡的三個 token，與潮汐訂的輸出規格。內容是示意的。',
  tables: [
    { id: 'source', title: '來源裡的三個 token', head: ['名稱', '$value'], rows: [
      ['`blue.700`', '`"#1e5bb8"`'],
      ['`color.action`', '`"{blue.700}"`'],
      ['`card.padding`', '`{ "value": 16, "unit": "px" }`'],
    ] },
    { id: 'spec', title: '潮汐的輸出規格', head: ['平台的檔案', '名稱', '顏色', '長度'], rows: [
      ['網頁 `tokens.css`', '前面加 `--`，各段用 `-` 連接', '`#` 加六位色碼', '數字加 `px`'],
      ['App `TideTokens.kt`', '前面加 `val`，各段連在一起，第二段起字首大寫', '`Color(0xFF……)`：`FF` 是不透明，後面六位是色碼', '數字加 `.dp`'],
    ] },
  ],
  cards: [
    { id: 'l-web-action', text: '`--color-action: #1e5bb8;`' },
    { id: 'l-kt-padding', text: '`val cardPadding = 16.dp`' },
    { id: 'l-alias', text: '`--color-action: {blue.700};`' },
    { id: 'l-kt-blue', text: '`val blue700 = Color(0xFF1E5BB8)`' },
    { id: 'l-unitless', text: '`--card-padding: 16;`' },
    { id: 'l-web-blue', text: '`--blue-700: #1e5bb8;`' },
    { id: 'l-kt-px', text: '`val cardPadding = 16px`' },
    { id: 'l-kt-alpha', text: '`val colorAction = Color(0x1E5BB8)`' },
    { id: 'l-web-padding', text: '`--card-padding: 16px;`' },
    { id: 'l-dot', text: '`--color.action: #1e5bb8;`' },
  ],
};
const LINES: Record<string, string> = {
  'l-web-action': 'web', 'l-web-blue': 'web', 'l-web-padding': 'web', 'l-kt-padding': 'app', 'l-kt-blue': 'app',
  'l-alias': 'bad', 'l-unitless': 'bad', 'l-kt-px': 'bad', 'l-kt-alpha': 'bad', 'l-dot': 'bad',
};

const practices: CaseScenario = {
  id: 'dsy10-practices', title: '九個團隊做法',
  description: '潮汐的規定是：`tide.tokens.json` 在主分支上的那一份是唯一的來源，`tokens.css`、`TideTokens.kt` 與其他輸出都由管線從它產生。導入半年後，設計系統小組把各團隊實際的做法列出來檢討。做法都是示意的。',
  cards: [
    { id: 'p-pr', text: '品牌藍要調深：設計師在 `tide.tokens.json` 改值、開合併請求，合併之後兩個平台一起重新建置。' },
    { id: 'p-patch', text: '上線前一晚卡片太擠，前端工程師在產生的 `tokens.css` 把 `--card-padding` 改成 20px，隔天照常上線。' },
    { id: 'p-ios', text: '新的 iOS App 還沒接上管線，工程師先把色碼抄進自己的 `Colors.swift`，提醒自己「以後記得一起改」。' },
    { id: 'p-docs', text: '元件文件的色票表由管線從 `tide.tokens.json` 產生，值一改，文件也跟著更新。' },
    { id: 'p-monthly', text: '設計工具裡的變數和 `tide.tokens.json` 各自手動維護，兩邊每個月開會核對一次。' },
    { id: 'p-platform', text: 'App 的按鈕要比網頁高，設計小組在 `tide.tokens.json` 另外加一個只輸出到 App 的 token `button.height-app`。' },
    { id: 'p-kotlin', text: 'App 要一個促銷色，工程師在產生的 `TideTokens.kt` 最後加上一行 `val colorSale`。' },
    { id: 'p-campaign', text: '行銷活動的網站把 `tokens.css` 複製到自己的專案，改了三個色碼，從此不再更新。' },
    { id: 'p-import', text: '設計工具裡的變數不再手動輸入，改由每次發布的 `tide.tokens.json` 匯入；要改值，一律回到 JSON 改。' },
  ],
};
const PRACTICES: Record<string, string> = {
  'p-pr': 'one', 'p-docs': 'one', 'p-platform': 'one', 'p-import': 'one',
  'p-ios': 'copy', 'p-monthly': 'copy', 'p-campaign': 'copy', 'p-patch': 'output', 'p-kotlin': 'output',
};

const flow: CaseScenario = {
  id: 'dsy10-flow', title: '一次改版：主要動作色改用藍 900',
  description: '島嶼書店要把主要動作色從藍 700 換成藍 900。潮汐的規定有三條：自動檢查通過、設計與工程也核可之後，合併請求才能合併；輸出只從主分支建置；產品只使用已經發布的潮汐版本。下面是這次改版的十個步驟，順序被打亂了。',
  cards: [
    { id: 's-build', text: '管線讀主分支上的 `tide.tokens.json`，輸出新的 `tokens.css` 與 `TideTokens.kt`。' },
    { id: 's-web', text: '島嶼書店的網站升級潮汐的版本，測試後上線。' },
    { id: 's-review', text: '設計與工程一起看合併請求列出的前後差異，按下核可。' },
    { id: 's-source', text: '把決定寫進 `tide.tokens.json`：`color.action` 的別名改成 `{blue.900}`，開一個合併請求。' },
    { id: 's-publish', text: '把兩份輸出打包成潮汐的新版本發布，變更紀錄寫上「主要動作色改用藍 900」。' },
    { id: 's-decide', text: '設計小組在設計工具裡試了幾種藍，決定主要動作色改用藍 900。' },
    { id: 's-app', text: '島嶼書店的 App 升級潮汐的版本，送應用程式商店審核。' },
    { id: 's-check', text: '合併請求上的自動檢查通過：JSON 讀得懂、別名都找得到、按鈕文字的對比合格。' },
    { id: 's-tool', text: '設計工具的變數庫匯入新版的 token 檔，之後的設計稿都用新的主要動作色。' },
    { id: 's-merge', text: '把合併請求合併進主分支。' },
  ],
};

// ---- case analysis: exercises ------------------------------------------------------------------------------------------
const practicesExercise: CaseExercise = {
  id: 'dsy10-x-practices', kind: 'classify', scenario: 'dsy10-practices', title: '九個做法，還是單一來源嗎',
  statement: '依潮汐的規定，判斷每個做法是維持單一來源、多出一份來源，還是改了輸出。判斷的方法是問兩個問題：下次要改這個值，只要改一個地方嗎？下一次建置之後，這個改動還在嗎？',
  items: ['p-pr', 'p-patch', 'p-ios', 'p-docs', 'p-monthly', 'p-platform', 'p-kotlin', 'p-campaign', 'p-import'],
  categories: [
    { id: 'one', label: '維持單一來源：值只在來源裡改，其他都由它產生' },
    { id: 'copy', label: '多出一份來源：同一個值有兩個地方要各自維護' },
    { id: 'output', label: '改了輸出：下一次建置就被蓋掉' },
  ],
  answer: PRACTICES,
  hints: [
    '先找哪些做法動到了 `tokens.css` 或 `TideTokens.kt` 本身：這兩個檔案是誰寫的？',
    '「複製」「抄」「各自維護」之後，同一個藍 700 就有兩個人可以改。',
    '兩個平台的值不同，不一定違反單一來源：看看兩個值各寫在哪裡。',
  ],
  explanation: '維持單一來源的有四個：在來源開合併請求、由管線產生文件、設計工具的變數由 token 檔匯入，以及替 App 加一個自己的 token。最後這個最容易誤判：兩個平台的按鈕高度本來就是兩個決定，寫成兩個 token，仍然都在同一份來源裡，要改時知道去哪裡改。多出一份來源的有三個：iOS 抄的色碼、設計工具與 JSON 各自維護、行銷網站複製的 `tokens.css`，它們不會被管線蓋掉，所以會安靜地越差越遠；每個月核對一次只是縮短差異存在的時間。iOS 在接上管線之前可能別無選擇，這時至少要記成待辦、訂下期限。改了輸出的有兩個：它們看起來馬上有效，下一次建置就被蓋掉。分辨後兩類的方法是看檔案由誰寫：管線會重寫的檔案，手改會消失；管線不知道的副本，手改會留下來，然後分岔。',
  mistakes: [
    { answer: { ...PRACTICES, 'p-platform': 'copy' }, rule: 'classify.category', why: '看到兩個平台的值不一樣，就當成兩份來源。單一來源不是「每個平台都一樣」，而是「每個決定只有一個地方能改」；App 的高度也寫在同一份來源裡，由同一條管線輸出。' },
    { answer: { ...PRACTICES, 'p-kotlin': 'copy' }, rule: 'classify.category', why: '`val colorSale` 加在產生出來的檔案裡，不是另外一份副本：下一次建置，管線會整份重寫 `TideTokens.kt`，這一行就不見了。' },
    { answer: { ...PRACTICES, 'p-monthly': 'one' }, rule: 'classify.category', why: '定期核對看起來很負責，但兩邊仍然都能改，開會前的那一個月就是兩份不同的值。要維持單一來源，其中一邊要由另一邊產生。' },
    { answer: { ...PRACTICES, 'p-campaign': 'output' }, rule: 'classify.category', why: '行銷網站改的是自己專案裡的副本，管線不會重寫它，所以不會被蓋掉；問題是潮汐之後的改動都到不了那裡，它成了另一份來源。' },
  ],
};

const linesExercise: CaseExercise = {
  id: 'dsy10-x-lines', kind: 'classify', scenario: 'dsy10-lines', title: '十行輸出，各屬於哪個平台',
  statement: '對照來源的三個 token 與輸出規格，把十行輸出歸到「可以寫進 `tokens.css`」「可以寫進 `TideTokens.kt`」，或「轉換錯了，兩邊都不能用」。每一行都看三件事：名稱的寫法、值是不是實際的值、單位或顏色的寫法。',
  items: ['l-web-action', 'l-kt-padding', 'l-alias', 'l-kt-blue', 'l-unitless', 'l-web-blue', 'l-kt-px', 'l-kt-alpha', 'l-web-padding', 'l-dot'],
  categories: [
    { id: 'web', label: '可以寫進網頁的 tokens.css' },
    { id: 'app', label: '可以寫進 App 的 TideTokens.kt' },
    { id: 'bad', label: '轉換錯了，兩邊都不能用' },
  ],
  answer: LINES,
  hints: [
    '先看開頭：`--` 是網頁，`val` 是 App；再檢查後面的值有沒有照同一個平台的規格。',
    '大括號是來源裡的別名寫法。瀏覽器與 Kotlin 認得它嗎？',
    '`Color(0xFF1E5BB8)` 的 `FF` 是不透明度：少了它會怎麼樣？',
  ],
  explanation: '網頁的三行：`--color-action: #1e5bb8;`、`--blue-700: #1e5bb8;`、`--card-padding: 16px;`。App 的兩行：`val cardPadding = 16.dp`、`val blue700 = Color(0xFF1E5BB8)`。轉換錯的五行，各漏了一個步驟：`{blue.700}` 沒有解析別名，瀏覽器不認得大括號；`--card-padding: 16;` 漏了單位，用到它的內距就成了無效的值；`16px` 把網頁的單位寫進 Kotlin，App 編譯不過；`Color(0x1E5BB8)` 少了前面的 `FF`，前兩位是不透明度，變成 00 就是完全透明，按鈕會消失；`--color.action` 沒有轉換名稱，句點不能直接寫在 CSS 變數的名稱裡。基礎 token（`blue.700`）照樣可以輸出；要不要讓元件直接用它，是 DSY03 的分層規則在管。',
  mistakes: [
    { answer: { ...LINES, 'l-alias': 'web' }, rule: 'classify.category', why: '開頭是 `--`，就歸到網頁。大括號的別名只有來源與管線看得懂，瀏覽器會把這個值當成看不懂的東西；輸出前要先解析成 #1e5bb8。' },
    { answer: { ...LINES, 'l-kt-alpha': 'app' }, rule: 'classify.category', why: '色碼的六位都對，但規格寫的是 `0xFF` 開頭：Compose 的顏色前兩位是不透明度，少了 `FF` 就是完全透明，畫面上什麼都看不到，編譯也不會報錯。' },
    { answer: { ...LINES, 'l-unitless': 'web' }, rule: 'classify.category', why: '數字對了，單位漏了。來源把數字與單位分開放，轉換要負責接回去；CSS 的內距寫 16 沒有單位，瀏覽器不會自己猜是 px，卡片就沒有內距。' },
    { answer: { ...LINES, 'l-kt-blue': 'bad' }, rule: 'classify.category', why: '以為輸出只能有語意 token。`blue.700` 是來源裡的 token，名稱與顏色都照 App 的規格，這一行沒有錯；元件該不該直接用它是另一個問題。' },
  ],
};

const flowExercise: CaseExercise = {
  id: 'dsy10-x-flow', kind: 'order', scenario: 'dsy10-flow', title: '排出這次改版的十個步驟',
  statement: '依潮汐的三條規定，把十個步驟從最早排到最晚。有些步驟可以同時進行，它們之間的先後不檢查：自動檢查與人的審查誰先都可以；發布之後，網站、App 與設計工具誰先更新也都可以。',
  items: ['s-build', 's-web', 's-review', 's-source', 's-publish', 's-tool', 's-decide', 's-app', 's-check', 's-merge'],
  before: [
    ['s-decide', 's-source'], ['s-source', 's-check'], ['s-source', 's-review'], ['s-check', 's-merge'], ['s-review', 's-merge'],
    ['s-merge', 's-build'], ['s-build', 's-publish'], ['s-publish', 's-web'], ['s-publish', 's-app'], ['s-publish', 's-tool'],
  ],
  hints: [
    '第一步是設計的決定，最後三步是拿到新版本的人：兩個產品與設計工具。',
    '合併請求開了之後，才有東西可以檢查、可以審查；兩個都通過才能合併。',
    '「輸出只從主分支建置」：所以建置在合併之前還是之後？',
  ],
  explanation: '順序是：決定、寫進 token 檔並開合併請求、自動檢查與審查（誰先都可以）、合併、建置、發布，最後網站、App 與設計工具各自更新（誰先都可以）。設計工具出現兩次，方向卻只有一個：一開始是在裡面試，結果寫進 token 檔；最後是從發布的 token 檔匯入，不是兩邊各改一次。把檢查與審查放在合併之前，錯的值就進不了主分支；建置放在合併之後，輸出才一定對得上主分支的那一份來源。網站與 App 從同一個潮汐版本拿到同一組值，但上線的時間可以不同：App 要等商店審核，所以會有一段時間網頁已經是藍 900、App 還是藍 700。這不是分岔，因為兩邊都標得出自己用的是哪一個版本；版本號與變更紀錄怎麼寫，是 DSY09 的主題。有些團隊也會在合併之前先試建置一次、看看效果，但那份輸出不發布。',
  mistakes: [
    { answer: { order: 's-decide,s-source,s-build,s-check,s-review,s-merge,s-publish,s-web,s-app,s-tool' }, rule: 'order.before', why: '合併請求一開就建置輸出：這時值還沒有人核可，之後審查要求修改，已經產生的檔案就和主分支對不上。規定是只從主分支建置。' },
    { answer: { order: 's-decide,s-source,s-check,s-review,s-merge,s-build,s-web,s-publish,s-app,s-tool' }, rule: 'order.before', why: '網站沒有等發布，直接拿建置出來的檔案上線：沒有版本號，之後沒有人說得出網站用的是哪一組 token，App 也不知道要升級到哪裡。' },
    { answer: { order: 's-decide,s-source,s-check,s-merge,s-review,s-build,s-publish,s-web,s-app,s-tool' }, rule: 'order.before', why: '自動檢查通過就先合併，再請人審查。自動檢查看得出格式與對比，看不出「主要動作該不該改用藍 900」；核可要在合併之前。' },
  ],
};

// ---- the lesson ------------------------------------------------------------------------------------------------------
export const DSY10: LessonContent = {
  lessonId: 'DSY10',
  motivation: '島嶼書店有網站、Android App、iOS App 和元件文件，設計師手上還有設計工具；同一個品牌藍，在五個地方各抄了一份。品牌小組調整一次顏色，五個人各改一次，漏掉的那一份就停在舊的藍。這一課把設計系統「潮汐」的 token 寫成一份設計與程式都讀得懂的檔案，讓一條管線從它產生網頁的 CSS 變數與 App 的常數。你會看到直接改輸出為什麼撐不過下一次建置，親手把寫死的值搬回來源，再排出一次改版從設計工具走到產品的每一步。',
  sections: [
    {
      id: 'dsy10-s-copies', title: '同一個藍，五份手抄',
      blocks: [
        { type: 'p', text: 'DSY03 用別名把 token 接成三層：改一格基礎色階，整張樣式表跟著變。但樣式表只管得到網頁。島嶼書店還有兩個 App、一份元件文件，設計師也在設計工具裡存了同一組顏色。藍 700 因此有五份：' },
        { type: 'table', head: ['地方', '藍 700 的寫法', '誰在維護'], rows: [
          ['設計工具', '名叫 `blue/700` 的變數，值是 1E5BB8', '設計師'],
          ['網站', '`--blue-700: #1e5bb8;`', '前端工程師'],
          ['Android App', '`val blue700 = Color(0xFF1E5BB8)`', 'Android 工程師'],
          ['iOS App', '`Color(red: 0.118, green: 0.357, blue: 0.722)`', 'iOS 工程師'],
          ['元件文件', '色票表上的一格，旁邊寫 #1E5BB8', '文件小組'],
        ] },
        { type: 'p', text: '五份都對，問題是它們互不相識。品牌小組把藍 700 調成 #174a96 的那一天，五個人要各改一次，而且用五種寫法：有人搜尋 1e5bb8 就找得到，iOS 那一份卻是三個小數，搜尋不到。三個月後，大家說不清哪一份才是對的。' },
        { type: 'p', text: '單一來源（single source of truth）的意思是：一個設計決定只在一個地方能改，其他地方都由它產生。DSY03 的別名讓一張樣式表裡只有一個地方決定藍 700；這一課把同一個想法推到樣式表外面。把 token 寫成一份檔案，再用一條自動的流程，從它產生網頁、App 與文件各自要的檔案，這條流程就叫 token 的輸出管線（pipeline）。' },
      ],
    },
    {
      id: 'dsy10-s-format', title: 'token 格式：設計與程式都讀得懂的一份檔案',
      blocks: [
        { type: 'p', text: '要讓各種工具讀同一份檔案，得先說好 token 格式。W3C 的社群小組 Design Tokens Community Group（DTCG）訂了一份以 JSON 書寫的格式，2025 年 10 月發布第一個穩定版 2025.10。它是社群小組的規格，不是 W3C 標準，但設計工具與轉換工具可以用它交換 token。檔名通常以 `.tokens.json` 結尾，潮汐的來源就叫 `tide.tokens.json`。最常用的幾種寫法：' },
        { type: 'table', head: ['寫法', '意思'], rows: [
          ['`"700": { "$value": "…" }`', '一個 token：有 `$value` 的物件，`"700"` 是它的名字'],
          ['`"blue": { "700": … }`', '群組：名字一層一層接起來，這個 token 的完整名稱是 `blue.700`'],
          ['`"$type": "color"`', '型別。寫在群組上，裡面沒寫型別的 token 都沿用；工具不該從值去猜'],
          ['`"$value": "{blue.700}"`', '別名：大括號裡是另一個 token 的完整名稱。和 DSY03 一樣，不能繞回自己'],
          ['`"$value": { "value": 16, "unit": "px" }`', '長度（`dimension`）：數字與單位分開寫，單位只能是 `px` 或 `rem`'],
        ] },
        { type: 'p', text: '注意這份檔案裡沒有任何平台的寫法：沒有 `--`，沒有 `val`，也沒有 `dp`。它只記錄設計的決定，例如「主要動作色就是藍 700」「卡片內距是 16」。平台的寫法是下一步的事。' },
        { type: 'callout', tone: 'note', title: '這一課簡化了哪裡', text: '2025.10 版的顏色也是物件，例如 `{ "colorSpace": "srgb", "components": [0.118, 0.357, 0.722], "hex": "#1e5bb8" }`，這樣才寫得出色碼表示不了的顏色。為了好讀，本課的顏色直接寫成 `"#1e5bb8"`；這不是 2025.10 版的正式寫法。規格還有字重、時間等其他型別，本課的管線只認得顏色與長度。' },
        { type: 'callout', tone: 'tip', title: 'JSON 的三條規則', text: '名字與文字都放在雙引號裡，數字不用；同一層的兩項之間有逗號，最後一項後面不能有；不能寫註解。少一個引號、多一個逗號，整份檔案就讀不懂，不是只壞一行。' },
      ],
    },
    {
      id: 'dsy10-s-pipeline', title: '轉換工具：讀、解析、轉換、寫出',
      blocks: [
        { type: 'p', text: '有了來源，還需要一個轉換工具把它變成各平台的檔案。常見的開源工具是 Style Dictionary；不管用哪一個，要做的都是這四件事：' },
        { type: 'list', ordered: true, items: [
          '讀來源：把一個或多個 token 檔合併成一份清單。',
          '解析別名：`color.action` 指向 `{blue.700}`，就換成藍 700 的實際值 #1e5bb8。找不到的別名、繞圈的別名，都在這裡被發現。',
          '轉換：把名稱與值換成每個平台的寫法。例如 `color.action` 在網頁叫 `--color-action`，在 App 叫 `colorAction`。',
          '寫出檔案：每個平台一份，例如 `tokens.css` 與 `TideTokens.kt`。',
        ] },
        { type: 'p', text: '在 Style Dictionary 裡，這些寫在一份設定檔：來源放在哪裡、有哪些平台、每個平台用哪些轉換、寫出哪些檔案。要多支援一個平台，就多加一段設定，來源不用動。（工具內部的順序會交錯，例如它先轉換實際的值、再解析別名；要做的事是一樣的。）Style Dictionary 從第 4 版起支援 DTCG 格式；2026 年 12 月查閱時，官方文件寫著對 2025.10 版的完整支援還在進行中，實際動手前要看你用的版本支援到哪裡。' },
        { type: 'example', id: 'dsy10-pipeline' },
        { type: 'p', text: '範例頁就是一條縮小的管線，由頁面自己的指令稿執行。`color.action` 在來源裡是別名，到了輸出已經是實際的色碼：輸出裡看不到大括號。按下按鈕時，指令稿只改來源再重新建置，兩份輸出與兩個產品一起變；沒有人打開過 `tokens.css` 或 `TideTokens.kt`。' },
        { type: 'p', text: '那 DSY03 的 `var()` 還需要嗎？需要，兩者管的地方不同。本課的管線輸出實際的值；真實的工具也可以在 CSS 輸出裡保留 `var(--blue-700)`（Style Dictionary 的 `outputReferences` 選項），好讓瀏覽器在執行時還能換。深色主題與品牌的值也一樣寫進來源，由管線輸出成 DSY04 那種 `[data-theme="dark"]` 的規則。' },
      ],
    },
    {
      id: 'dsy10-s-single', title: '單一來源：輸出不是拿來改的',
      blocks: [
        { type: 'p', text: '管線接好之後，最容易破壞它的是一個很小的動作：打開產生出來的檔案，直接改一行。改完重新整理，畫面馬上對了，所以看起來沒有問題。' },
        { type: 'example', id: 'dsy10-drift' },
        { type: 'p', text: '範例裡發生了兩件事。手改的當下，網頁與 App 分岔：同一個 token 在兩個平台有兩個值。下一次建置，手改消失：管線不是「更新」`tokens.css`，而是照來源整份重寫。比較麻煩的是第二件事沒有任何警告，要等到有人發現按鈕又變淺了。所以產生的檔案開頭常有一行「自動產生，請勿手動修改」，有些團隊還會讓自動檢查重新建置一次、比對有沒有人改過輸出。' },
        { type: 'p', text: '維持單一來源，靠的是四個習慣：' },
        { type: 'list', items: [
          '要改值、加值，改來源，再重新建置。輸出只由管線寫。',
          '來源裡也只寫一次：語意 token 用別名指向基礎 token，不抄色碼。抄了的話，兩個平台會一起錯，而且看起來很一致。',
          '平台真的需要不同的值時，差異也寫在來源裡，例如另外一個只給 App 的 token，而不是到某個平台的檔案裡去改。',
          '還沒接上管線的地方，要知道它是一份副本：記下來，訂出接上的時間。',
        ] },
        { type: 'p', text: '個案分析的第一題，用這些習慣檢查潮汐導入半年後的九個做法：' },
        { type: 'example', id: 'dsy10-practices' },
        { type: 'p', text: '設計練習的第一題換你動手。促銷價的紅色只存在於被手改過的輸出裡，主要動作色在來源裡寫死。你只改來源的 JSON，然後看兩個平台是不是都跟上了。' },
      ],
    },
    {
      id: 'dsy10-s-platforms', title: '多平台輸出：一個值，各自的寫法',
      blocks: [
        { type: 'p', text: '多平台輸出的關鍵是分清楚：哪些是設計的決定，哪些只是平台的寫法。決定只有一份，寫法由轉換產生。下面是潮汐的兩個 token，在三個平台的樣子：' },
        { type: 'table', head: ['來源', '網頁（CSS）', 'Android（Kotlin）', 'iOS（SwiftUI）'], rows: [
          ['`color.action` = #1e5bb8', '`--color-action: #1e5bb8;`', '`val colorAction = Color(0xFF1E5BB8)`', '`let colorAction = Color(red: 0.118, green: 0.357, blue: 0.722)`'],
          ['`card.padding` = 16 px', '`--card-padding: 16px;`', '`val cardPadding = 16.dp`', '`let cardPadding: CGFloat = 16`'],
        ] },
        { type: 'p', text: '名稱換了三種寫法：CSS 變數用 `-` 連接，Kotlin 與 Swift 習慣把字連起來、第二段起字首大寫。顏色也是：Kotlin 的 `0xFF` 前兩位是不透明度，`FF` 是完全不透明，後面六位才是色碼；SwiftUI 用 0 到 1 的小數。長度則換單位：Android 的 dp、iOS 的 pt 和網頁的 px 一樣，都不跟著螢幕的像素密度改變，所以潮汐約定 1px 對應 1dp、1pt。程式看不懂沒關係，只要看得出同一個 #1e5bb8 與 16 還在裡面。' },
        { type: 'p', text: '個案分析的第二題，是一位新人寫的第一版轉換。十行輸出裡，有幾行漏了某一個步驟：' },
        { type: 'example', id: 'dsy10-lines' },
        { type: 'p', text: '單位是最常出錯的地方。設計師在設計工具裡寫 96，前端抄成 "96px"，Android 抄成 "96dp"，於是來源裡有了兩個 token、兩段文字，其實是同一個決定。設計練習的第二題就是這個情況：把兩個合成一個，寫成數字與單位分開的長度，讓轉換替每個平台加上它的單位。' },
        { type: 'callout', tone: 'warning', title: '平台不同，有時是真的不同', text: '並不是所有差異都該消除。App 的按鈕要給手指按，可能本來就該比網頁高，那是兩個決定，應該是兩個 token，但都寫在來源裡。判斷的方法是問：改其中一個的時候，另一個該不該跟著變？該，就合成一個；不該，才是兩個。' },
      ],
    },
    {
      id: 'dsy10-s-flow', title: '一次改版怎麼走：從設計工具到產品',
      blocks: [
        { type: 'p', text: '單一來源放在哪裡，各團隊的選擇不同。有的以版本控制裡的 token 檔為準，設計工具的變數由它匯入；有的讓設計師在設計工具裡改變數，再匯出成 token 檔。兩種都可以，前提是只有一個方向：一邊是來源，另一邊由它產生。兩邊都能改，就又回到兩份手抄。' },
        { type: 'p', text: '潮汐選第一種：設計師在設計工具裡試，決定之後把改動寫進 `tide.tokens.json`，在版本控制開一個合併請求（pull request）；合併進主分支的那一份才算數，設計工具的變數等新版發布之後再匯入。token 的改動走和程式一樣的流程，因為它的影響和程式一樣大：一行 JSON 就會改變兩個產品的每一個按鈕。合併請求留下誰在什麼時候改了什麼，讓自動檢查先擋掉壞掉的 JSON、找不到的別名、不合格的對比，也讓設計與工程在上線之前看到同一份差異。' },
        { type: 'p', text: '合併之後，管線從主分支建置，輸出打包成潮汐的新版本；產品升級版本，才拿到新的值。改一個色碼該算哪一種版本、變更紀錄怎麼寫，是 DSY09 的主題。個案分析的第三題，把一次真正的改版從頭排到尾：' },
        { type: 'example', id: 'dsy10-flow' },
      ],
    },
    {
      id: 'dsy10-s-limits', title: '檢查能確認的事',
      blocks: [
        { type: 'p', text: '這一課的頁面檢查確認幾件確定的事：管線讀得懂你的 JSON；兩份輸出裡有該有的那一行；設計小組在來源裡改值、重新建置之後，網頁的元件與 App 的輸出都跟著變。寫死的色碼、改在輸出裡的值，在改值之前可能看起來一樣，改值之後就會停在原地，所以檢查一定會按示範工具的按鈕。' },
        { type: 'p', text: '它們不證明的事也要說清楚。範例頁的管線是教學用的縮小版，只處理顏色與長度，也不是 Style Dictionary 的實作；App 的預覽是在瀏覽器裡畫的示意，沒有真的編譯 Kotlin。檢查沒有量文字的對比，所以換了顏色之後仍要照 DSY03 的做法重新確認。真實的管線還要決定舊名稱怎麼退場、產品升級到哪一版，這些屬於版本與治理。' },
      ],
    },
  ],
  examples: [],
  exercises: [],
  quiz: [
    {
      id: 'dsy10-q1', prompt: '潮汐的 `tide.tokens.json`、`tokens.css`、`TideTokens.kt` 裡都有藍 700 的值，後兩個檔案由管線產生。品牌小組要把藍 700 調深，應該怎麼做？',
      options: [
        '三個檔案都改成新的色碼，再請設計與工程各自核對一次，確定沒有漏掉',
        '先改 `tokens.css`，因為網頁的使用者最多；App 等下一版再改',
        '只改 `tide.tokens.json`，再讓管線重新建置',
        '改 `TideTokens.kt`，管線會把新的值帶回另外兩個檔案',
      ],
      answer: 2,
      explanation: '單一來源的意思是值只在一個地方改，其他都由它產生。改 `tide.tokens.json` 再建置，兩份輸出就會一起更新。三個檔案都手改，等於又回到手抄，下次一定有人漏掉；先改 `tokens.css` 會讓兩個平台分岔，而且下一次建置就被蓋掉。管線只有一個方向，從來源到輸出，不會把輸出的改動帶回來源。',
    },
    {
      id: 'dsy10-q2', prompt: '在 DTCG 格式的 token 檔裡，要讓 `color.action` 跟著基礎 token `blue.700`，`color` 群組裡應該怎麼寫？',
      options: [
        '`"action": { "$value": "{blue.700}" }`',
        '`"action": { "$value": "var(--blue-700)" }`',
        '`"action": { "$value": "blue.700" }`',
        '`"action": "{blue.700}"`',
      ],
      answer: 0,
      explanation: '別名寫在 `$value` 裡，大括號裡是另一個 token 的完整名稱。`var(--blue-700)` 是 CSS 的寫法，App 看不懂，不該出現在來源；`"blue.700"` 沒有大括號，只是一段普通的文字；最後一個少了 `$value`，這個名字就不是一個 token。',
    },
    {
      id: 'dsy10-q3', prompt: '來源裡 `card.padding` 的值是 `{ "value": 16, "unit": "px" }`，管線卻在網頁輸出 `16px`、在 Android 輸出 `16.dp`。這表示什麼？',
      options: [
        '管線出錯了：同一個 token 在每個平台的輸出應該一字不差',
        '同一個 16 經過轉換，換成各平台的單位與寫法',
        'Android 的內距會比網頁大，因為 dp 的單位比 px 大',
        '來源裡其實有兩個 token，一個給網頁、一個給 Android，只是剛好同名',
      ],
      answer: 1,
      explanation: '設計的決定是 16，px 與 dp 是平台的寫法。來源把數字與單位分開，轉換就能替每個平台接上它要的單位；值仍然只有一份。dp 和網頁的 px 一樣不跟著螢幕的像素密度改變，潮汐約定 1px 對應 1dp，所以看起來一樣大。同一個群組裡不能有兩個同名的 token。',
    },
    {
      id: 'dsy10-q4', prompt: '前端工程師在產生的 `tokens.css` 最後加了一行 `--color-sale`，網頁的促銷價馬上變紅。一週後，這一行不見了，也沒有人動過它。最可能的原因是什麼？',
      options: [
        '瀏覽器的快取過期，讀到了比較舊的樣式表',
        'CSS 變數的名稱和 App 的常數衝突，被系統移除',
        '設計小組在設計工具裡刪掉了促銷色，瀏覽器同步之後就不再顯示',
        '有人改了別的 token，管線重新建置，照來源整份重寫了這個檔案',
      ],
      answer: 3,
      explanation: '管線每次建置都照來源產生整份 `tokens.css`，不會保留裡面手改的內容；來源沒有 `color.sale`，輸出就沒有這一行，而且不會有任何警告。快取過期只會讓人拿到比較新的檔案；App 的常數與 CSS 變數在不同的檔案，不會互相衝突；設計工具與瀏覽器之間沒有這種同步。修正的方法是把 `color.sale` 加進來源。',
    },
    {
      id: 'dsy10-q5', prompt: '設計小組在來源裡把 `blue.700` 改成 #174a96 並重新建置。建置成功，網頁與 App 的按鈕卻都停在 #1e5bb8，兩邊一模一樣。最可能的原因是什麼？',
      options: [
        '來源裡的 `color.action` 寫死 #1e5bb8，不是指向 `{blue.700}` 的別名',
        '兩個平台的輸出都被手改過，而且改成同一個值',
        'JSON 多了一個逗號，管線跳過了 `blue.700` 那一行',
        '別名繞回自己，管線只好用舊的值',
      ],
      answer: 0,
      explanation: '兩個平台一致地停在舊的值，表示問題在它們共同的上游，也就是來源：`color.action` 抄了一份色碼，`blue.700` 改變時它不會跟著變。手改的輸出會被這次建置蓋掉；JSON 多一個逗號或別名繞圈，建置都會失敗，不會「成功但沒變」。所以單一來源還要加上別名：來源裡同一個值也只寫一次。',
    },
    {
      id: 'dsy10-q6', prompt: 'App 的按鈕要給手指按，設計小組決定 App 的按鈕高 48、網頁的按鈕高 40。怎麼做最能維持單一來源？',
      options: [
        '取中間值 44，兩個平台都用，這樣來源裡才只有一個 token',
        'App 工程師在 `TideTokens.kt` 把按鈕的高度改成 48',
        '在來源裡寫成兩個 token，各自輸出到需要的平台',
        'App 的尺寸不再經過管線，改由 App 團隊自己維護一份清單，需要時再和設計小組核對',
      ],
      answer: 2,
      explanation: '單一來源是「每個決定只有一個地方能改」，不是「每個平台都一樣」。兩個高度是兩個決定，就寫成兩個 token，都放在來源裡，由管線輸出。取中間值讓兩個平台都不理想；改 `TideTokens.kt` 會被下一次建置蓋掉；讓 App 另外維護一份，就是第二份來源。',
    },
    {
      id: 'dsy10-q7', prompt: '有人在 `tide.tokens.json` 的最後一項後面多打了一個逗號，推上合併請求。接下來最合理的結果是什麼？',
      options: [
        '管線只略過最後一個 token，其他 token 照常輸出到兩個平台',
        '瀏覽器會自動修好 JSON，所以網頁正常、App 不正常',
        '兩個產品馬上變成沒有顏色，因為它們直接讀 `tide.tokens.json`',
        '自動檢查讀不懂這份 JSON，合併請求被擋下來',
      ],
      answer: 3,
      explanation: 'JSON 不允許最後一項後面有逗號，整份檔案都讀不懂，不會只少一個 token。自動檢查在合併之前就會發現，這正是讓 token 的改動走合併請求的理由。產品用的是已經發布的輸出，不是直接讀來源，所以線上不受影響；瀏覽器也不會替 JSON 修正錯誤。',
    },
    {
      id: 'dsy10-q8', prompt: 'Style Dictionary 這類轉換工具，在管線裡負責什麼？',
      options: [
        '決定品牌藍該用哪一個色碼，並檢查它和其他顏色搭不搭',
        '讀 token 檔，換成各平台的寫法，寫出檔案',
        '比較設計稿與上線的畫面，找出不一樣的地方',
        '把每個產品裡手改過的樣式收集起來，自動合併回 token 檔',
      ],
      answer: 1,
      explanation: '轉換工具做的是讀來源、解析別名、轉換名稱與值、寫出每個平台的檔案。它不做設計決定，用哪一個藍由人決定；比較設計稿與畫面是另外的測試工具；它也不會把輸出的改動收回來源，管線只有一個方向。',
    },
  ],
  webCode: {
    modes: ['advanced'],
    examples: [pipeline, drift],
    exercises: [sourceExercise, unitExercise],
  },
  cases: {
    scenarios: [practices, lines, flow],
    exercises: [practicesExercise, linesExercise, flowExercise],
  },
};
