import type { WebExample, WebExercise, WebStep } from '@/lib/webcode/lesson';
import type { LessonContent } from '../schema';

/*
 * FE01 Why frameworks and components (FE-1). A web-code lesson with plain JavaScript pages only, on the made-up 島嶼書店:
 * the imperative cart whose badge and total disagree after a removal (state and screen out of sync), the same cart as one
 * state object and one render(); the honest costs of re-rendering everything (focus and the text of fields that are not
 * in the state), component functions with data in and events out through callbacks, safe by construction (createElement
 * and textContent), and when a framework is worth its costs.
 *
 * The decision helper is this lesson's own teaching model, presented as "a set of rules for this course", not an industry
 * standard. Its rule table (the text of section 5, the example, the exercise and its reference solution all implement
 * exactly this; first match wins):
 *   1. interactions === 0                                           → 'none'       (a content page)
 *   2. sharedState && (interactions >= 5 || maintainers >= 3)       → 'framework'  (shared state, and large or many people)
 *   3. otherwise                                                    → 'vanilla'    (plain JavaScript, render and components)
 * `ruleOf()` below is the same table in TypeScript: every expected value in the checks is computed from it.
 * Out of scope: any framework's API, virtual DOM internals, TypeScript (FE02), build tools.
 */

const lines = (...text: string[]) => text.join('\n');

// ---- the cart (sections 1 and 2, exercise 1) ----------------------------------------------------------------------
interface ShelfBook { title: string; price: number }
const SHELF: ShelfBook[] = [
  { title: '島嶼植物圖鑑', price: 420 },
  { title: '潮汐的故事', price: 350 },
  { title: '海鳥觀察手冊', price: 280 },
];
const SHELF_VARIANT: ShelfBook[] = [
  { title: '燈塔看守人', price: 300 },
  { title: '島上的潮間帶', price: 260 },
  { title: '星空下的島嶼', price: 180 },
];

const cartHtml = (shelf: ShelfBook[]) => lines(
  '<header>',
  '  <h1>島嶼書店</h1>',
  '  <p>購物車：<span id="badge">0</span> 本</p>',
  '</header>',
  '<ul id="shelf">',
  ...shelf.map(b => `  <li>${b.title} NT$${b.price} <button type="button" class="add" data-title="${b.title}" data-price="${b.price}">加入</button></li>`),
  '</ul>',
  '<h2>購物車</h2>',
  '<ul id="cart"></ul>',
  '<p>合計 NT$<span id="total">0</span></p>',
  '<button id="checkout" type="button" disabled>結帳</button>',
);

/** The imperative cart: the add handler updates every display, the remove handler forgets the total and the button. */
const IMPERATIVE_HEAD = [
  "const badge = document.querySelector('#badge');",
  "const cart = document.querySelector('#cart');",
  "const total = document.querySelector('#total');",
  "const checkout = document.querySelector('#checkout');",
  'let count = 0;',
  'let sum = 0;',
  '',
  "document.querySelector('#shelf').addEventListener('click', (event) => {",
  "  const add = event.target.closest('.add');",
  '  if (add === null) return;',
  '  const price = Number(add.dataset.price);',
  "  const item = document.createElement('li');",
  "  const remove = document.createElement('button');",
  "  remove.type = 'button';",
  "  remove.textContent = '移除';",
  "  remove.addEventListener('click', () => {",
  '    item.remove();',
  '    count -= 1;',
  '    badge.textContent = count;',
];
const IMPERATIVE_TAIL = [
  '  });',
  "  item.append(add.dataset.title + ' ', remove);",
  '  cart.append(item);',
  '  count += 1;',
  '  sum += price;',
  '  badge.textContent = count;',
  '  total.textContent = sum;',
  '  checkout.disabled = false;',
  '});',
];
const imperativeJs = (...removeExtra: string[]) => lines(...IMPERATIVE_HEAD, ...removeExtra, ...IMPERATIVE_TAIL);

const addBook = (n: number): WebStep => ({ do: 'click', selector: `#shelf li:nth-child(${n}) .add` });
const removeRow = (n: number): WebStep => ({ do: 'click', selector: `#cart li:nth-child(${n}) button` });

/** Exercise 1's steps for a shelf: add the first two, remove the first, add the third, remove both. */
const syncSteps = (shelf: ShelfBook[]): WebStep[] => [
  addBook(1), addBook(2), removeRow(1),
  { check: 'text', selector: '#badge', text: '1', label: '加入第一本與第二本、再移除第一本之後，徽章 `#badge` 是 1' },
  { check: 'text', selector: '#total', text: String(shelf[1].price), label: `同一個時候，合計 \`#total\` 只算剩下的那一本：${shelf[1].price}` },
  { check: 'attr', selector: '#checkout', name: 'disabled', match: 'absent', label: '購物車裡還有一本，「結帳」按鈕仍然可以按' },
  addBook(3),
  { check: 'text', selector: '#total', text: String(shelf[1].price + shelf[2].price), label: `再加入第三本，合計是剩下兩本的和：${shelf[1].price + shelf[2].price}` },
  removeRow(1), removeRow(1),
  { check: 'text', selector: '#total', text: '0', label: '把兩本都移除之後，購物車空了，合計是 0' },
  { check: 'attr', selector: '#checkout', name: 'disabled', label: '購物車空了，「結帳」按鈕回到停用（有 `disabled` 屬性）' },
];

// ---- the filter page (exercise 2) ----------------------------------------------------------------------------------
interface ShelfEntry { title: string; category: 'nature' | 'story' }
const FILTER_BOOKS: ShelfEntry[] = [
  { title: '島嶼植物圖鑑', category: 'nature' },
  { title: '潮汐的故事', category: 'story' },
  { title: '海鳥觀察手冊', category: 'nature' },
  { title: '島嶼燈塔看守人', category: 'story' },
  { title: '島上的潮間帶', category: 'nature' },
];
const FILTER_VARIANT: ShelfEntry[] = [
  { title: '潮間帶的小螃蟹', category: 'nature' },
  { title: '島嶼民間故事', category: 'story' },
  { title: '海岸植物', category: 'nature' },
  { title: '島嶼的夜空', category: 'nature' },
  { title: '燈塔與島', category: 'story' },
  { title: '風的故事', category: 'story' },
];
const filterHtml = (books: ShelfEntry[]) => lines(
  '<h1>島嶼書店的書架</h1>',
  '<p>',
  '  <label for="category">分類</label>',
  '  <select id="category">',
  '    <option value="all">全部</option>',
  '    <option value="nature">自然</option>',
  '    <option value="story">故事</option>',
  '  </select>',
  '  <label for="query">書名關鍵字</label>',
  '  <input id="query" type="search">',
  '</p>',
  '<p>顯示 <span id="shown">0</span> 本</p>',
  '<ul id="books"></ul>',
  '<script>',
  '  // 固定的資料：書架上的書',
  '  const BOOKS = [',
  ...books.map(b => `    { title: '${b.title}', category: '${b.category}' },`),
  '  ];',
  '</script>',
  '<script src="script.js"></script>',
);
const pick = (books: ShelfEntry[], category: 'all' | ShelfEntry['category'], query: string) =>
  books.filter(b => (category === 'all' || b.category === category) && b.title.includes(query));

/** Exercise 2's steps: nature, then 「島」, then back to all — the step the imperative version got wrong. */
const filterSteps = (books: ShelfEntry[]): WebStep[] => {
  const narrow = pick(books, 'nature', '島');
  const wide = pick(books, 'all', '島');
  return [
    { check: 'count', selector: '#books li', count: books.length, label: `一載入就列出書架上全部的 ${books.length} 本書` },
    { do: 'select', selector: '#category', value: 'nature' },
    { do: 'input', selector: '#query', value: '島' },
    { check: 'count', selector: '#books li', count: narrow.length, label: `選「自然」、再輸入「島」：清單只剩同時符合兩個條件的 ${narrow.length} 本` },
    { check: 'focus', selector: '#query', label: '輸入之後，游標還留在搜尋欄位 `#query` 裡' },
    { do: 'select', selector: '#category', value: 'all' },
    { check: 'count', selector: '#books li', count: wide.length, label: `把分類改回「全部」：關鍵字「島」仍然有效，清單是 ${wide.length} 本` },
    { check: 'text', selector: '#shown', text: String(wide.length), label: `\`#shown\` 和清單一致，是 ${wide.length}` },
    { check: 'text', selector: '#books li:nth-child(2)', text: wide[1].title, label: `清單照書架上的順序排列，第二本是「${wide[1].title}」` },
  ];
};
const FILTER_HEAD = [
  "const list = document.querySelector('#books');",
  "const shown = document.querySelector('#shown');",
  "const category = document.querySelector('#category');",
  "const query = document.querySelector('#query');",
  '',
];
const RENDER_STATE = [
  "const state = { category: 'all', query: '' };",
  '',
  'function render() {',
];
const RENDER_FILTER = [
  '  const books = BOOKS.filter((book) =>',
  "    (state.category === 'all' || book.category === state.category) && book.title.includes(state.query));",
  '  for (const book of books) {',
  "    const item = document.createElement('li');",
  '    item.textContent = book.title;',
  '    list.append(item);',
  '  }',
  '  shown.textContent = books.length;',
  '}',
  '',
];
const RENDER_QUERY_HANDLER = [
  "query.addEventListener('input', () => {",
  '  state.query = query.value;',
  '  render();',
  '});',
  '',
  'render();',
];

// ---- the two lists (exercise 3) ----------------------------------------------------------------------------------
interface ListBook { id: number; title: string; price: number }
const LIST_CART: ListBook[] = [{ id: 1, title: '潮汐的故事', price: 350 }, { id: 2, title: '島嶼植物圖鑑', price: 420 }];
const LIST_WISH: ListBook[] = [{ id: 3, title: '海鳥觀察手冊', price: 280 }, { id: 4, title: '<i>海風</i>筆記', price: 300 }, { id: 5, title: '燈塔看守人', price: 320 }];
const LIST_CART_VARIANT: ListBook[] = [{ id: 11, title: '島上的潮間帶', price: 260 }, { id: 12, title: '星空下的島嶼', price: 180 }, { id: 13, title: '風的故事', price: 240 }];
const LIST_WISH_VARIANT: ListBook[] = [{ id: 21, title: '海岸植物', price: 310 }, { id: 22, title: '<b>一定要買</b>的貝殼圖鑑', price: 450 }];
const bookJs = (b: ListBook) => `{ id: ${b.id}, title: '${b.title}', price: ${b.price} }`;
const listsHtml = (cart: ListBook[], wish: ListBook[]) => lines(
  '<h1>我的書單</h1>',
  '<h2>購物車（<span id="cart-count">0</span> 本）</h2>',
  '<ul id="cart"></ul>',
  '<h2>想讀的書（<span id="wish-count">0</span> 本）</h2>',
  '<ul id="wishlist"></ul>',
  '<script>',
  '  // 固定的資料：想讀的書是會員自己輸入的書名',
  '  const CART = [',
  ...cart.map(b => `    ${bookJs(b)},`),
  '  ];',
  '  const WISHLIST = [',
  ...wish.map(b => `    ${bookJs(b)},`),
  '  ];',
  '</script>',
  '<script src="script.js"></script>',
);
const listsSteps = (cart: ListBook[], wish: ListBook[]): WebStep[] => [
  { check: 'count', selector: '#wishlist li', count: wish.length, label: `「想讀的書」清單 \`#wishlist\` 畫出了 ${wish.length} 列` },
  { check: 'text', selector: '#wishlist li:nth-child(2) .title', text: wish[1].title, label: `第二列的 \`.title\` 照原樣顯示會員輸入的文字「${wish[1].title}」，角括號沒有變成標籤` },
  { check: 'count', selector: '#wishlist li button', count: wish.length, label: '「想讀的書」的每一列都有一個按鈕' },
  { do: 'click', selector: '#wishlist li:nth-child(1) button' },
  { check: 'text', selector: '#wish-count', text: String(wish.length - 1), label: `按第一列的「移除」：\`#wish-count\` 變成 ${wish.length - 1}` },
  { check: 'text', selector: '#wishlist li:nth-child(1) .title', text: wish[1].title, label: '被移除的是第一本：原本的第二本現在排在第一列' },
  { do: 'click', selector: `#cart li:nth-child(${cart.length}) button` },
  { check: 'text', selector: '#cart-count', text: String(cart.length - 1), label: `購物車原本的 ${cart.length} 本沒有受到影響；移除最後一列之後，\`#cart-count\` 是 ${cart.length - 1}` },
];
const LISTS_STARTER = lines(
  'let cart = CART;',
  'let wishlist = WISHLIST;',
  '',
  'function render() {',
  "  const cartList = document.querySelector('#cart');",
  '  cartList.replaceChildren();',
  '  for (const book of cart) {',
  "    const item = document.createElement('li');",
  "    const title = document.createElement('span');",
  "    title.className = 'title';",
  '    title.textContent = book.title;',
  "    const remove = document.createElement('button');",
  "    remove.type = 'button';",
  "    remove.textContent = '移除';",
  "    remove.addEventListener('click', () => {",
  '      cart = cart.filter((other) => other.id !== book.id);',
  '      render();',
  '    });',
  "    item.append(title, ' NT$' + book.price + ' ', remove);",
  '    cartList.append(item);',
  '  }',
  "  document.querySelector('#cart-count').textContent = cart.length;",
  '  // 想讀的書（#wishlist 與 #wish-count）還沒有畫出來',
  '}',
  '',
  'render();',
);
const listsJs = (bookRow: string[]) => lines(
  'let cart = CART;',
  'let wishlist = WISHLIST;',
  '',
  ...bookRow,
  '',
  'function render() {',
  "  const cartList = document.querySelector('#cart');",
  '  cartList.replaceChildren();',
  '  for (const book of cart) {',
  '    cartList.append(BookRow(book, (id) => {',
  '      cart = cart.filter((other) => other.id !== id);',
  '      render();',
  '    }));',
  '  }',
  "  const wishList = document.querySelector('#wishlist');",
  '  wishList.replaceChildren();',
  '  for (const book of wishlist) {',
  '    wishList.append(BookRow(book, (id) => {',
  '      wishlist = wishlist.filter((other) => other.id !== id);',
  '      render();',
  '    }));',
  '  }',
  "  document.querySelector('#cart-count').textContent = cart.length;",
  "  document.querySelector('#wish-count').textContent = wishlist.length;",
  '}',
  '',
  'render();',
);
const BOOK_ROW = [
  '// 元件：一本書的一列。資料從 book 進來，「移除」經由 onRemove 往上交回去',
  'function BookRow(book, onRemove) {',
  "  const item = document.createElement('li');",
  "  const title = document.createElement('span');",
  "  title.className = 'title';",
  '  title.textContent = book.title;',
  "  const remove = document.createElement('button');",
  "  remove.type = 'button';",
  "  remove.textContent = '移除';",
  "  remove.addEventListener('click', () => onRemove(book.id));",
  "  item.append(title, ' NT$' + book.price + ' ', remove);",
  '  return item;',
  '}',
];

// ---- the decision helper (section 5, exercise 4) ---------------------------------------------------------------------
type Choice = 'none' | 'vanilla' | 'framework';
type Rule = 'content' | 'shared' | 'small';
interface PageNeeds { interactions: number; sharedState: boolean; maintainers: number }
interface SitePage { name: string; needs: PageNeeds }
const CHOICE_LABELS: Record<Choice, string> = { none: '不需要框架', vanilla: '原生 JavaScript', framework: '使用框架' };
const RULE_CHOICE: Record<Rule, Choice> = { content: 'none', shared: 'framework', small: 'vanilla' };
/** The lesson's rule table: the first rule that matches decides. */
function ruleOf(n: PageNeeds): Rule {
  if (n.interactions === 0) return 'content';
  if (n.sharedState && (n.interactions >= 5 || n.maintainers >= 3)) return 'shared';
  return 'small';
}
const choiceOf = (n: PageNeeds): Choice => RULE_CHOICE[ruleOf(n)];

const REASONS: Record<Rule, string> = {
  content: '幾乎沒有互動，HTML 與 CSS 就夠',
  shared: '狀態互相影響，而且互動多或多人維護',
  small: '互動不多或彼此獨立，自己寫 render 與元件就夠',
};
const REASONS_VARIANT: Record<Rule, string> = {
  content: '內容頁',
  shared: '共用的狀態大而複雜',
  small: '規模小，原生就好',
};
const page = (name: string, interactions: number, sharedState: boolean, maintainers: number): SitePage => ({ name, needs: { interactions, sharedState, maintainers } });
const HELPER_PAGES: SitePage[] = [
  page('營業時間與交通', 0, false, 1),
  page('書籍介紹頁', 2, false, 1),
  page('購物車', 3, true, 1),
  page('店員的進貨後台', 4, true, 3),
  page('完整的島嶼書店網站', 12, true, 4),
];
const HELPER_NOTES = [
  '沒有任何互動，第 1 條',
  '兩個互不相干的小互動，落到第 3 條',
  '有共用的狀態，但互動只有 3 種、1 個人維護，落到第 3 條',
  '有共用的狀態，互動只有 4 種，但有 3 個人維護，第 2 條',
  '共用的狀態、12 種互動、4 個人維護，第 2 條',
];
const DECIDE_PAGES: SitePage[] = [
  page('作者專訪', 0, false, 2),
  page('書評區', 5, true, 1),
  page('會員中心', 6, false, 4),
  page('購物車', 3, true, 2),
  page('書展報名後台', 2, true, 3),
];
const DECIDE_NOTES = ['沒有互動', '有共用的狀態，互動剛好 5 種', '互動多、人也多，但沒有共用的狀態', '有共用的狀態，但互動少、2 個人維護', '有共用的狀態，互動少，但剛好 3 個人維護'];
const DECIDE_VARIANT: SitePage[] = [
  page('門市地圖', 0, false, 1),
  page('結帳流程', 4, true, 1),
  page('書展活動頁', 7, true, 5),
  page('讀書會報名', 1, false, 3),
  page('訂單管理', 3, true, 4),
];

const TABLE_CSS = lines(
  'table { border-collapse: collapse; }',
  'th, td { padding: 6px 8px; border: 1px solid #b0bec5; text-align: left; }',
);
const needsJs = (n: PageNeeds) => `{ interactions: ${n.interactions}, sharedState: ${n.sharedState}, maintainers: ${n.maintainers} }`;
/** The helper page: PAGES (and REASONS) are data in index.html; a fixed script after script.js draws one row per page. */
const helperHtml = (pages: SitePage[], reasons?: Record<Rule, string>) => lines(
  '<h1>這一頁需要框架嗎？</h1>',
  '<table>',
  `  <thead><tr><th scope="col">頁面</th><th scope="col">${reasons ? '建議與理由' : '建議'}</th></tr></thead>`,
  '  <tbody id="result"></tbody>',
  '</table>',
  '<script>',
  "  const LABELS = { none: '不需要框架', vanilla: '原生 JavaScript', framework: '使用框架' };",
  ...(reasons ? [
    '  const REASONS = {',
    `    content: '${reasons.content}',`,
    `    shared: '${reasons.shared}',`,
    `    small: '${reasons.small}',`,
    '  };',
  ] : []),
  '  const PAGES = [',
  ...pages.map(p => `    { name: '${p.name}', needs: ${needsJs(p.needs)} },`),
  '  ];',
  '</script>',
  '<script src="script.js"></script>',
  '<script>',
  '  // 固定的部分：把每一頁的需求交給 needsFramework，畫成表格的一列',
  '  for (const page of PAGES) {',
  '    const result = needsFramework(page.needs);',
  "    const row = document.createElement('tr');",
  "    const head = document.createElement('th');",
  "    head.scope = 'row';",
  '    head.textContent = page.name;',
  "    const cell = document.createElement('td');",
  ...(reasons ? [
    "    cell.className = 'verdict';",
    "    cell.textContent = LABELS[result.choice] + '：' + result.reason;",
  ] : [
    "    cell.className = 'choice';",
    '    cell.textContent = LABELS[result];',
  ]),
  '    row.append(head, cell);',
  "    document.querySelector('#result').append(row);",
  '  }',
  '</script>',
);
const verdictText = (p: SitePage, reasons: Record<Rule, string>) => `${CHOICE_LABELS[choiceOf(p.needs)]}：${reasons[ruleOf(p.needs)]}`;
const verdictChecks = (pages: SitePage[], reasons: Record<Rule, string>, notes?: string[]): WebStep[] => pages.map((p, i): WebStep => ({
  check: 'text', selector: `#result tr:nth-child(${i + 1}) .verdict`, text: verdictText(p, reasons),
  label: `「${p.name}」${notes ? `（${notes[i]}）` : ''}顯示「${verdictText(p, reasons)}」`,
}));
const decideJs = (...body: string[]) => lines(
  '// 規則由上往下檢查，第一條符合的就是答案',
  'function needsFramework(needs) {',
  ...body,
  '}',
);

// ---- examples ---------------------------------------------------------------------------------------------------
const examples: WebExample[] = [
  {
    id: 'fe01-ex-imperative', title: '命令式的購物車：移除之後數字對不上',
    description: '「加入」的監聽器更新了四個地方：清單、徽章、合計與結帳按鈕。「移除」的監聽器只記得清單與徽章。',
    files: { html: cartHtml(SHELF), js: imperativeJs() },
    observe: [
      addBook(1), addBook(2),
      { check: 'text', selector: '#badge', text: '2', label: '加入兩本書之後，徽章是 2' },
      { check: 'text', selector: '#total', text: '770', label: '合計是 420 + 350 = 770，到這裡都對' },
      removeRow(1),
      { check: 'count', selector: '#cart li', count: 1, label: '移除第一本：清單剩一列' },
      { check: 'text', selector: '#badge', text: '1', label: '徽章跟著變成 1' },
      { check: 'text', selector: '#total', text: '770', label: '合計卻還是 770：移除的監聽器沒有更新它，畫面上兩個數字互相矛盾' },
    ],
  },
  {
    id: 'fe01-ex-render', title: '宣告式的購物車：一個 state，一個 render',
    description: 'index.html 和上一個範例完全相同。購物車裡的書只記在 `state.items`；`render()` 依 `state` 重新產生清單、徽章、合計與按鈕；兩個監聽器只改 `state`，再呼叫 `render()`。',
    files: {
      html: cartHtml(SHELF),
      js: lines(
        'const state = { items: [], nextId: 1 };',
        '',
        'function render() {',
        "  const cart = document.querySelector('#cart');",
        '  cart.replaceChildren();',
        '  let sum = 0;',
        '  for (const item of state.items) {',
        "    const row = document.createElement('li');",
        "    const remove = document.createElement('button');",
        "    remove.type = 'button';",
        "    remove.textContent = '移除';",
        "    remove.addEventListener('click', () => {",
        '      state.items = state.items.filter((other) => other.id !== item.id);',
        '      render();',
        '    });',
        "    row.append(item.title + ' ', remove);",
        '    cart.append(row);',
        '    sum += item.price;',
        '  }',
        "  document.querySelector('#badge').textContent = state.items.length;",
        "  document.querySelector('#total').textContent = sum;",
        "  document.querySelector('#checkout').disabled = state.items.length === 0;",
        "  console.log('render：' + state.items.length + ' 本，合計 ' + sum);",
        '}',
        '',
        "document.querySelector('#shelf').addEventListener('click', (event) => {",
        "  const add = event.target.closest('.add');",
        '  if (add === null) return;',
        '  state.items.push({ id: state.nextId, title: add.dataset.title, price: Number(add.dataset.price) });',
        '  state.nextId += 1;',
        '  render();',
        '});',
        '',
        'render();',
      ),
    },
    observe: [
      addBook(1), addBook(2), removeRow(1),
      { check: 'text', selector: '#badge', text: '1', label: '同樣加入兩本、移除第一本：徽章是 1' },
      { check: 'text', selector: '#total', text: '350', label: '合計是 350：徽章與合計來自同一份 `state.items`，不可能對不上' },
      { check: 'attr', selector: '#checkout', name: 'disabled', match: 'absent', label: '購物車裡還有書，「結帳」按鈕可以按' },
      removeRow(1),
      { check: 'attr', selector: '#checkout', name: 'disabled', label: '移除最後一本：按鈕回到停用，因為 `render()` 每次都依本數重新決定它' },
      { check: 'console', lines: ['render：0 本，合計 0', 'render：1 本，合計 420', 'render：2 本，合計 770', 'render：1 本，合計 350', 'render：0 本，合計 0'], label: '主控台顯示 `render()` 執行了五次：載入一次，之後每次改了 `state` 各一次' },
    ],
  },
  {
    id: 'fe01-ex-focus', title: '每次都重畫的代價：焦點與沒存起來的文字',
    description: '`render()` 每次都把 `#app` 整塊拆掉重建，連兩個欄位也是新的。備註欄位的值存在 `state.note`，優惠碼沒有存進 `state`。在預覽裡試著在備註欄位打幾個字。',
    files: {
      html: lines(
        '<h1>結帳前確認</h1>',
        '<div id="app"></div>',
      ),
      js: lines(
        "const state = { qty: 1, note: '' };",
        '',
        'function labelled(text, input) {',
        "  const label = document.createElement('label');",
        "  label.append(text + ' ', input);",
        '  return label;',
        '}',
        '',
        'function render() {',
        "  const qty = document.createElement('p');",
        "  qty.textContent = '《潮汐的故事》× ' + state.qty;",
        "  const plus = document.createElement('button');",
        "  plus.type = 'button';",
        "  plus.textContent = '再加一本';",
        "  plus.addEventListener('click', () => {",
        '    state.qty += 1;',
        '    render();',
        '  });',
        "  const note = document.createElement('input');",
        "  note.id = 'note';",
        '  note.value = state.note;',
        "  note.addEventListener('input', () => {",
        '    state.note = note.value;',
        "    console.log('render 前，焦點在', document.activeElement);",
        '    render();',
        "    console.log('render 後，焦點在', document.activeElement);",
        '  });',
        "  const coupon = document.createElement('input');",
        "  coupon.id = 'coupon';",
        "  document.querySelector('#app').replaceChildren(qty, plus, labelled('備註', note), labelled('優惠碼', coupon));",
        '}',
        '',
        'render();',
      ),
    },
    observe: [
      { do: 'input', selector: '#note', value: '請包成禮物' },
      { check: 'console', lines: ['render 前，焦點在 <input#note>', 'render 後，焦點在 <body>'], label: '在備註欄位輸入：`render()` 之前焦點在欄位上，之後回到 `body`，因為原本的欄位已經被拿掉了' },
      { check: 'value', selector: '#note', value: '請包成禮物', label: '新的備註欄位仍然顯示「請包成禮物」：值存在 `state.note`，`render()` 把它放回去' },
      { do: 'input', selector: '#coupon', value: 'SEA10' },
      { do: 'click', selector: '#app button' },
      { check: 'text', selector: '#app p', text: '《潮汐的故事》× 2', label: '按「再加一本」：數量變成 2' },
      { check: 'value', selector: '#coupon', value: '', label: '同時，剛輸入的優惠碼不見了：它沒有存進 `state`，重建的欄位是空的' },
    ],
  },
  {
    id: 'fe01-ex-component', title: '元件：書評一則一則畫出來',
    description: '`ReviewItem(review, onLike)` 把一則書評變成一個 `li`；`ReviewList(reviews, onLike)` 用它組成整份清單。資料寫在 index.html 的 `state` 裡，第二則書評是讀者輸入的一段含有標籤的文字。',
    files: {
      html: lines(
        '<h1>《潮汐的故事》的書評</h1>',
        '<div id="app"></div>',
        '<script>',
        '  // 資料：讀者寫的書評',
        '  const state = {',
        '    reviews: [',
        "      { id: 1, text: '讀完很想去看海。', likes: 0 },",
        "      { id: 2, text: '<img src=\"x\" onerror=\"console.log(\\'被注入了\\')\">插圖很美', likes: 0 },",
        "      { id: 3, text: '適合睡前慢慢讀。', likes: 0 },",
        '    ],',
        '  };',
        '</script>',
        '<script src="script.js"></script>',
      ),
      js: lines(
        '// 元件：一則書評。資料從參數進來，點擊經由 onLike 往上交回去',
        'function ReviewItem(review, onLike) {',
        "  const item = document.createElement('li');",
        "  const text = document.createElement('p');",
        '  text.textContent = review.text;',
        "  const button = document.createElement('button');",
        "  button.type = 'button';",
        "  button.textContent = '有幫助（' + review.likes + '）';",
        "  button.addEventListener('click', () => onLike(review.id));",
        '  item.append(text, button);',
        '  return item;',
        '}',
        '',
        '// 元件：整份清單，由很多個 ReviewItem 組成',
        'function ReviewList(reviews, onLike) {',
        "  const list = document.createElement('ul');",
        '  for (const review of reviews) {',
        '    list.append(ReviewItem(review, onLike));',
        '  }',
        '  return list;',
        '}',
        '',
        'function like(id) {',
        '  for (const review of state.reviews) {',
        '    if (review.id === id) review.likes += 1;',
        '  }',
        '  render();',
        '}',
        '',
        'function render() {',
        "  document.querySelector('#app').replaceChildren(ReviewList(state.reviews, like));",
        '}',
        '',
        'render();',
      ),
    },
    observe: [
      { check: 'count', selector: '#app li', count: 3, label: '同一個 `ReviewItem` 畫出了三則書評' },
      { check: 'text', selector: '#app li:nth-child(2) p', text: '<img src=', match: 'includes', label: '第二則書評的角括號照原樣顯示成文字' },
      { check: 'count', selector: '#app img', count: 0, label: '頁面上沒有任何 `img`：`textContent` 不會把文字解析成標籤' },
      { do: 'click', selector: '#app li:nth-child(3) button' },
      { do: 'click', selector: '#app li:nth-child(3) button' },
      { check: 'text', selector: '#app li:nth-child(3) button', text: '有幫助（2）', label: '按第三則的按鈕兩次：`onLike` 把 `id` 交回去，`like()` 改了 `state`，重畫之後顯示 2' },
      { check: 'console', lines: [], label: '主控台沒有任何訊息：書評裡的 `onerror` 從來沒有執行' },
    ],
  },
  {
    id: 'fe01-ex-decide', title: '規則表：這五個頁面需要框架嗎',
    description: 'index.html 記錄島嶼書店五個頁面的需求；script.js 的 `needsFramework` 就是這一課的規則表，由上往下，第一條符合的就是答案。',
    files: {
      html: helperHtml(HELPER_PAGES),
      css: TABLE_CSS,
      js: decideJs(
        "  if (needs.interactions === 0) return 'none';",
        "  if (needs.sharedState && (needs.interactions >= 5 || needs.maintainers >= 3)) return 'framework';",
        "  return 'vanilla';",
      ),
    },
    observe: HELPER_PAGES.map((p, i): WebStep => ({
      check: 'text', selector: `#result tr:nth-child(${i + 1}) .choice`, text: CHOICE_LABELS[choiceOf(p.needs)],
      label: `「${p.name}」${HELPER_NOTES[i]}：${CHOICE_LABELS[choiceOf(p.needs)]}`,
    })),
  },
];

// ---- exercises --------------------------------------------------------------------------------------------------
const exercises: WebExercise[] = [
  {
    id: 'fe01-x-sync', title: '讓購物車的每個數字都對得上',
    statement: 'index.html 不能改。script.js 是第一節那個命令式的購物車：「加入」會更新清單、徽章 `#badge`、合計 `#total` 與「結帳」按鈕 `#checkout`，但「移除」只更新了清單和徽章。請修好它：加入與移除之後，徽章是購物車裡的本數，合計是剩下的書的價格總和，購物車裡有書時「結帳」按鈕可以按，空了時要停用（`disabled`）。你可以只補上漏掉的更新，也可以改寫成第二節的 `state` 加 `render()`。檢查會依序加入第一本與第二本、移除第一本、加入第三本、再把兩本都移除；還會在另一個書架（書名與價格都不同）上再執行一次，所以價格要從按鈕的 `data-price` 讀，不能自己打。',
    hints: [
      '先列出「移除一本書」之後，畫面上應該跟著改變的每一個地方：清單、徽章、合計、按鈕。監聽器裡現在只處理了前兩個。',
      '合計靠變數 `sum` 記著。移除時要讓 `sum` 減掉這本書的價格（`price` 在監聽器外層已經算好了），再把 `sum` 寫進 `total`。只改畫面、不改 `sum`，下一次加入就會算錯。',
      '按鈕在本數變成 0 時要停用：`checkout.disabled = count === 0;`。或者把四個更新集中成一個函式，讓「加入」與「移除」都呼叫它。',
    ],
    explanation: '參考解答在「移除」的監聽器裡補上三件事：`sum -= price` 更新合計的變數、把 `sum` 寫進 `#total`、依 `count === 0` 決定按鈕是否停用。`price` 是在「加入」時算好的區域變數，「移除」的箭頭函式建立在同一次呼叫裡，所以拿得到這本書自己的價格。這個練習也說明了命令式寫法的負擔：同一個事實（購物車裡有哪些書）出現在四個地方，每個監聽器都要記得全部更新；以後多一個顯示，例如「還差多少免運」，又要回頭改每一個監聽器。改寫成 `state` 加 `render()` 的答案同樣會通過，而且不必記這份清單。',
    fixed: { html: cartHtml(SHELF) },
    starter: { js: imperativeJs() },
    solution: {
      js: imperativeJs(
        '    sum -= price;',
        '    total.textContent = sum;',
        '    checkout.disabled = count === 0;',
      ),
    },
    steps: syncSteps(SHELF),
    mistakes: [
      {
        files: { js: imperativeJs('    total.textContent = sum - price;') },
        why: '只把 `sum - price` 顯示出來，沒有存回 `sum`：移除後的合計看起來對，但變數還是兩本的和。下一次加入書，合計就從錯的數字繼續加，多算了已經移除的那一本。畫面上的數字只是副本，真正要改的是記住資料的變數。',
      },
      {
        files: {
          js: imperativeJs(
            '    sum -= price;',
            '    total.textContent = sum;',
          ),
        },
        why: '合計修好了，但忘了「結帳」按鈕：「加入」把它啟用，「移除」從來不停用它，購物車空了還能按結帳。這正是命令式寫法最常見的漏洞：每多一個依資料而變的地方，就多一個可能忘記更新的監聽器。',
      },
    ],
    variants: [{ title: '另一個書架：書名與價格都不同', fixed: { html: cartHtml(SHELF_VARIANT) }, steps: syncSteps(SHELF_VARIANT) }],
  },
  {
    id: 'fe01-x-render', title: '把篩選頁面改寫成 render(state)',
    statement: 'index.html 不能改：分類選單 `#category`（`all`、`nature`、`story`）、搜尋欄位 `#query`、顯示本數的 `#shown`、清單 `#books`，以及固定的資料 `BOOKS`（每本書有 `title` 與 `category`）。現在的 script.js 有個 bug：兩個監聽器各自只套用自己的條件，所以先輸入關鍵字、再換分類時，關鍵字就被忘了。請改寫成宣告式：用一個 `state` 物件記住目前的分類與關鍵字；寫一個 `render()`，依 `state` 清空並重新產生 `#books` 的每個 `li`（文字是書名，順序和 `BOOKS` 相同），並把清單的本數寫進 `#shown`；兩個監聽器只更新 `state` 再呼叫 `render()`；載入時先呼叫一次。一本書要同時符合分類（`all` 表示不限）與關鍵字（書名包含它）才列出來。搜尋欄位在 `#books` 外面，不要重建它。檢查也會在另一份書單上執行。',
    hints: [
      '先寫 `const state = { category: \'all\', query: \'\' };`。分類選單的 `change` 監聽器只做兩件事：把選單的值存進 `state.category`，呼叫 `render()`；搜尋欄位的 `input` 監聽器也一樣。',
      '`render()` 的第一行是 `list.replaceChildren();`，否則每次都會接在舊的項目後面。接著用 `BOOKS.filter(…)` 留下符合條件的書：分類是 `\'all\'` 或和書的 `category` 相同，而且 `book.title.includes(state.query)`。',
      '兩個條件要同時成立，用 `&&` 連起來：`(state.category === \'all\' || book.category === state.category) && book.title.includes(state.query)`。`filter` 的結果拿來建 `li`，它的 `length` 寫進 `shown`。',
    ],
    explanation: '舊版的每個監聽器自己決定畫面：換分類的那一個只看分類，打字的那一個只看關鍵字，畫面等於「最後一個執行的監聽器」算出來的結果，另一個條件就被蓋掉了。宣告式的寫法把兩個條件都放進 `state`，畫面只由 `render()` 依整個 `state` 算出來，不論使用者用什麼順序操作，清單都同時套用兩個條件，`#shown` 也和清單來自同一個 `books`，不會對不上。`render()` 只重建 `#books`，搜尋欄位不在重建的範圍裡，所以打字時焦點不會跑掉。（讓每個監聽器同時讀兩個控制項的值也能通過檢查，但那等於把狀態放在 DOM 裡；`state` 讓「現在的條件是什麼」只有一個地方。）',
    fixed: { html: filterHtml(FILTER_BOOKS) },
    starter: {
      js: lines(
        ...FILTER_HEAD,
        'function show(books) {',
        '  list.replaceChildren();',
        '  for (const book of books) {',
        "    const item = document.createElement('li');",
        '    item.textContent = book.title;',
        '    list.append(item);',
        '  }',
        '  shown.textContent = books.length;',
        '}',
        '',
        "category.addEventListener('change', () => {",
        "  show(BOOKS.filter((book) => category.value === 'all' || book.category === category.value));",
        '});',
        '',
        "query.addEventListener('input', () => {",
        '  show(BOOKS.filter((book) => book.title.includes(query.value)));',
        '});',
        '',
        'show(BOOKS);',
      ),
    },
    solution: {
      js: lines(
        ...FILTER_HEAD,
        ...RENDER_STATE,
        '  list.replaceChildren();',
        ...RENDER_FILTER,
        "category.addEventListener('change', () => {",
        '  state.category = category.value;',
        '  render();',
        '});',
        '',
        ...RENDER_QUERY_HANDLER,
      ),
    },
    steps: filterSteps(FILTER_BOOKS),
    mistakes: [
      {
        files: {
          js: lines(
            ...FILTER_HEAD,
            ...RENDER_STATE,
            ...RENDER_FILTER,
            "category.addEventListener('change', () => {",
            '  state.category = category.value;',
            '  render();',
            '});',
            '',
            ...RENDER_QUERY_HANDLER,
          ),
        },
        why: '`render()` 沒有先清空清單：每次重畫都把結果接在舊的項目後面，換一次分類清單就變長一次。宣告式的 `render()` 描述的是「整個畫面現在應該長什麼樣子」，所以要從空的開始產生，不能只加上新的部分。',
      },
      {
        files: {
          js: lines(
            ...FILTER_HEAD,
            ...RENDER_STATE,
            '  list.replaceChildren();',
            ...RENDER_FILTER,
            "category.addEventListener('change', () => {",
            '  state.category = category.value;',
            '});',
            '',
            ...RENDER_QUERY_HANDLER,
          ),
        },
        why: '換分類的監聽器更新了 `state`，卻忘了呼叫 `render()`：狀態已經是「全部」，畫面還停在上一次重畫的結果，要等使用者再打一個字才會更新。改了狀態就要重畫，這是宣告式寫法唯一要記得的一件事。',
      },
    ],
    variants: [{ title: '另一份書單', fixed: { html: filterHtml(FILTER_VARIANT) }, steps: filterSteps(FILTER_VARIANT) }],
  },
  {
    id: 'fe01-x-component', title: '抽出 BookRow 元件，用在兩份清單',
    statement: 'index.html 不能改：它有購物車 `#cart`（本數 `#cart-count`）與想讀的書 `#wishlist`（本數 `#wish-count`），以及固定的資料 `CART` 與 `WISHLIST`（每本書有 `id`、`title`、`price`；想讀的書是會員自己輸入的書名，可能含有角括號）。現在的 `render()` 把「一本書的一列」直接寫在購物車的迴圈裡，想讀的書還沒有畫。請抽出元件函式 `BookRow(book, onRemove)`：回傳一個 `li`，裡面依序是 class 為 `title` 的 `span`（文字是書名）、價格文字、一個「移除」按鈕；按下按鈕時呼叫 `onRemove(book.id)`。然後讓 `render()` 用 `BookRow` 畫出兩份清單，並更新兩個本數：購物車的列被移除時，只從 `cart` 拿掉那本書；想讀的書的列被移除時，只從 `wishlist` 拿掉。書名要照原樣顯示成文字。檢查也會用另一份資料執行。',
    hints: [
      '把迴圈裡建立 `li` 的那一段搬進 `function BookRow(book, onRemove) { … return item; }`。按鈕的監聽器改成呼叫 `onRemove(book.id)`：「要從哪一份清單拿掉」由呼叫 `BookRow` 的人決定，元件自己不知道。',
      '`render()` 裡兩份清單各寫一個迴圈：`cartList.append(BookRow(book, (id) => { … }))`。傳進去的箭頭函式負責更新對應的陣列（`filter` 掉這個 `id`），再呼叫 `render()`。',
      '書名一定要交給 `textContent`。如果把書名拼進字串再指定給 `innerHTML`，會員輸入的角括號就會變成真的標籤。',
    ],
    explanation: '`BookRow` 只做一件事：把一本書的資料變成一列畫面。它不知道自己被放在哪一份清單裡，所以按下「移除」時不自己改任何陣列，而是把 `book.id` 經由 `onRemove` 交回去；兩份清單傳進不同的回呼函式，一個改 `cart`、一個改 `wishlist`，改完都呼叫 `render()`，本數和清單就一起更新。資料往下用參數傳，事件往上用回呼函式回報：這是元件之間最基本的分工。之後要改一列的長相（例如加上封面），只要改 `BookRow` 一個地方，兩份清單都跟著變。書名用 `textContent` 放進 `span`，所以 `<i>` 這類文字只是字元，不會被當成標籤。',
    fixed: { html: listsHtml(LIST_CART, LIST_WISH) },
    starter: { js: LISTS_STARTER },
    solution: { js: listsJs(BOOK_ROW) },
    steps: listsSteps(LIST_CART, LIST_WISH),
    mistakes: [
      {
        files: {
          js: listsJs([
            'function BookRow(book, onRemove) {',
            "  const item = document.createElement('li');",
            "  item.innerHTML = '<span class=\"title\">' + book.title + '</span> NT$' + book.price + ' ';",
            "  const remove = document.createElement('button');",
            "  remove.type = 'button';",
            "  remove.textContent = '移除';",
            "  remove.addEventListener('click', () => onRemove(book.id));",
            '  item.append(remove);',
            '  return item;',
            '}',
          ]),
        },
        why: '用字串拼出 HTML 再交給 `innerHTML`：會員輸入的 `<i>海風</i>筆記` 被當成標籤解析，畫面上的書名少了角括號、多了一個斜體元素。換成 `<img src="x" onerror="…">` 這樣的文字，瀏覽器還會執行裡面的程式。使用者的文字要用 `textContent` 放進元素。',
      },
      {
        files: {
          js: listsJs([
            'function BookRow(book, onRemove) {',
            "  const item = document.createElement('li');",
            "  const title = document.createElement('span');",
            "  title.className = 'title';",
            '  title.textContent = book.title;',
            "  const remove = document.createElement('button');",
            "  remove.type = 'button';",
            "  remove.textContent = '移除';",
            "  remove.addEventListener('click', () => item.remove());",
            "  item.append(title, ' NT$' + book.price + ' ', remove);",
            '  return item;',
            '}',
          ]),
        },
        why: '按鈕直接 `item.remove()`，沒有呼叫 `onRemove`：這一列從畫面上消失了，但 `wishlist` 陣列裡那本書還在，`#wish-count` 也還是舊的數字；下一次 `render()` 時，它又會出現。元件只負責回報「使用者要移除這本」，更新狀態的是擁有狀態的那一方。',
      },
    ],
    variants: [{ title: '另一份資料：購物車三本，想讀的書兩本', fixed: { html: listsHtml(LIST_CART_VARIANT, LIST_WISH_VARIANT) }, steps: listsSteps(LIST_CART_VARIANT, LIST_WISH_VARIANT) }],
  },
  {
    id: 'fe01-x-decide', title: '把規則表寫成函式，並說出理由',
    statement: 'index.html 與 style.css 不能改。index.html 定義了 `REASONS`（三條規則各自的理由，鍵是 `content`、`shared`、`small`）與五個頁面，並把每個頁面的 `needs`（`interactions`：會改變畫面的互動有幾種；`sharedState`：是否有好幾個地方顯示或修改同一份資料；`maintainers`：幾個人維護）交給 script.js 的 `needsFramework(needs)`，用回傳的物件畫出「建議：理由」。請完成 `needsFramework`，讓它回傳一個有 `choice` 與 `reason` 兩個成員的物件，依這一課的規則表：（1）`interactions` 是 0：`choice` 是 `\'none\'`，`reason` 是 `REASONS.content`；（2）`sharedState` 是 `true`，而且 `interactions` 至少 5 或 `maintainers` 至少 3：`\'framework\'` 與 `REASONS.shared`；（3）其餘：`\'vanilla\'` 與 `REASONS.small`。由上往下，第一條符合的就是答案。檢查還會在另一個頁面上執行，那裡的頁面與理由的文字都不同，所以理由要從 `REASONS` 取。',
    hints: [
      '三條規則就是三個 `return`：前兩條各用一個 `if`，最後一條不需要條件。每個 `return` 回傳一個物件，例如 `{ choice: \'none\', reason: REASONS.content }`。',
      '第 2 條的條件分兩層：先要有共用的狀態，再看「互動多」或「人多」其中一項成立。括號決定先算哪一部分：`needs.sharedState && (… || …)`。',
      '「至少 5」是 `>= 5`，「至少 3」是 `>= 3`：剛好 5 種互動、剛好 3 個人的頁面也符合第 2 條。',
    ],
    explanation: '參考解答照規則表的順序寫了兩個 `if` 與最後的 `return`。第 1 條在最前面：沒有互動的頁面不需要任何 JavaScript 框架，其他條件不必再看。第 2 條的括號很重要：`sharedState` 是前提，沒有共用狀態的頁面，互動再多也只是許多彼此獨立的小功能，各自用原生 JavaScript 處理就好（例如「會員中心」）；有共用狀態時，互動一多，手動同步的地方就多，維護的人一多，共同的慣例就有價值，兩者有一項成立就值得框架的成本。其餘落到第 3 條：自己寫 `render` 與元件函式就夠了，這一課的購物車就是這種情況。理由從 `REASONS` 取，所以函式回傳的不只是結論，還有「因為哪一條規則」。',
    fixed: { html: helperHtml(DECIDE_PAGES, REASONS), css: TABLE_CSS },
    starter: { js: decideJs("  return { choice: 'vanilla', reason: REASONS.small };") },
    solution: {
      js: decideJs(
        "  if (needs.interactions === 0) return { choice: 'none', reason: REASONS.content };",
        '  if (needs.sharedState && (needs.interactions >= 5 || needs.maintainers >= 3)) {',
        "    return { choice: 'framework', reason: REASONS.shared };",
        '  }',
        "  return { choice: 'vanilla', reason: REASONS.small };",
      ),
    },
    steps: [
      { check: 'count', selector: '#result tr', count: DECIDE_PAGES.length, label: '表格有五列：每個頁面一列（`needsFramework` 每次都回傳了物件）' },
      ...verdictChecks(DECIDE_PAGES, REASONS, DECIDE_NOTES),
    ],
    mistakes: [
      {
        files: {
          js: decideJs(
            "  if (needs.interactions === 0) return { choice: 'none', reason: REASONS.content };",
            "  if (needs.interactions >= 5 || needs.maintainers >= 3) return { choice: 'framework', reason: REASONS.shared };",
            "  return { choice: 'vanilla', reason: REASONS.small };",
          ),
        },
        why: '漏掉了 `sharedState` 這個前提：「會員中心」有 6 種互動、4 個人維護，但每個互動各管各的，沒有共用的狀態，卻被判成要用框架。框架最大的好處是讓共用的狀態與畫面自動同步；沒有共用狀態，這個好處就用不上。',
      },
      {
        files: {
          js: decideJs(
            "  if (needs.interactions === 0) return { choice: 'none', reason: REASONS.content };",
            "  if (needs.sharedState && needs.interactions >= 5 && needs.maintainers >= 3) return { choice: 'framework', reason: REASONS.shared };",
            "  return { choice: 'vanilla', reason: REASONS.small };",
          ),
        },
        why: '把「或」寫成了 `&&`：要互動多、而且人也多，才算需要框架。「書評區」互動很多但只有 1 個人維護，「書展報名後台」互動少但有 3 個人維護，兩個都被判成原生 JavaScript。規則表說的是兩項有一項成立就夠了。',
      },
      {
        files: {
          js: decideJs(
            "  if (needs.interactions === 0) return { choice: 'none', reason: REASONS.content };",
            "  if (needs.sharedState && (needs.interactions > 5 || needs.maintainers > 3)) return { choice: 'framework', reason: REASONS.shared };",
            "  return { choice: 'vanilla', reason: REASONS.small };",
          ),
        },
        why: '「至少 5」寫成了 `> 5`、「至少 3」寫成了 `> 3`：剛好 5 種互動的「書評區」與剛好 3 個人的「書展報名後台」都沒有被判成框架。門檻的邊界最容易寫錯，檢查時要特別找剛好等於門檻的例子。',
      },
    ],
    variants: [{
      title: '另一組頁面，理由的文字也不同',
      fixed: { html: helperHtml(DECIDE_VARIANT, REASONS_VARIANT) },
      steps: verdictChecks(DECIDE_VARIANT, REASONS_VARIANT),
    }],
  },
];

export const FE01: LessonContent = {
  lessonId: 'FE01',
  motivation: '互動一多，同一份資料就會出現在畫面上的好幾個地方，命令式地一個一個去改，遲早會漏掉一處。這一課用島嶼書店的購物車，親手把頁面改寫成「狀態加上 render」、再拆成元件函式，看清楚框架替你解決的是哪些問題、又要你付出什麼，最後學會判斷一個頁面什麼時候值得用框架。',
  sections: [
    {
      id: 'fe01-sync', title: '同一件事，畫面上有好幾份',
      blocks: [
        { type: 'p', text: 'WEB09 寫的互動頁面都是命令式（imperative）的：每個事件的監聽器自己決定「要找到哪些元素、把它們改成什麼」。頁面小的時候這很直接。可是看看購物車：「購物車裡有哪些書」這一件事，畫面上同時有好幾份——清單裡的每一列、標題列的徽章（本數）、合計，還有「結帳」按鈕能不能按。資料只有一份，畫面上的副本卻有四份，每一個會改變資料的監聽器，都要記得把四份全部更新。' },
        { type: 'p', text: '下面的購物車就是這樣寫的。「加入」的監聽器更新了四個地方；「移除」的監聽器是後來補上的，只記得清單與徽章。' },
        { type: 'example', id: 'fe01-ex-imperative' },
        { type: 'p', text: '在預覽裡加入兩本書，再移除第一本：徽章變成 1，合計卻還是 770，畫面自己和自己矛盾。再把最後一本也移除，徽章是 0，「結帳」按鈕卻還能按。主控台從頭到尾一行錯誤都沒有，因為每一行程式都照你寫的執行了，只是少寫了幾行。狀態（state）是程式記住的資料，畫面是它的樣子；讓兩者永遠一致，就是狀態與畫面同步（keeping the UI in sync with the state）的問題。兩者一旦對不上，使用者就會看到錯的東西。' },
        { type: 'table', head: ['畫面上的地方', '「加入」有更新', '「移除」有更新'], rows: [
          ['清單裡的列', '有', '有'],
          ['徽章 `#badge`', '有', '有'],
          ['合計 `#total`', '有', '沒有'],
          ['結帳按鈕的停用狀態', '有', '沒有'],
        ] },
        { type: 'callout', tone: 'warning', title: '畫面對不上資料，瀏覽器不會提醒你', text: '漏掉一處更新不是語法錯誤，也不會丟出例外，只有剛好照某個順序操作時才看得到。更麻煩的是它會隨頁面成長：多一個顯示（例如「還差多少免運」），就要回頭改每一個監聽器；多一個監聽器（例如「數量加一」），就要記得全部的顯示。監聽器的數量乘上顯示的數量，就是你要記住的更新有多少。' },
      ],
    },
    {
      id: 'fe01-declarative', title: '宣告式 UI：畫面由狀態算出來',
      blocks: [
        { type: 'p', text: '換個想法：不要告訴瀏覽器「哪裡要怎麼改」，而是描述「狀態是這樣的時候，整個畫面應該長什麼樣子」。這叫宣告式 UI（declarative UI）。做法有三個規則：狀態只放在一個物件裡；寫一個 `render()` 函式，每次都依整個狀態重新產生畫面；監聽器只改狀態，然後呼叫 `render()`。常有人把它寫成一個式子：畫面 = render(狀態)，也就是 UI = f(state)。' },
        { type: 'example', id: 'fe01-ex-render' },
        { type: 'p', text: '同樣加入兩本、移除一本：徽章是 1，合計是 350。再移除最後一本，按鈕回到停用。看主控台：每次狀態改變，`render()` 都執行一次，而清單、徽章、合計與按鈕都在這一個函式裡，從同一份 `state.items` 算出來。沒有任何監聽器會「忘記更新某個地方」，因為監聽器根本不更新畫面。要多一個顯示，只要在 `render()` 裡多寫一行，兩個監聽器都不用動。' },
        { type: 'p', text: '`state.items.filter(…)` 回傳一個新陣列，只留下讓箭頭函式回傳 `true` 的元素：這裡用它留下「`id` 不是被移除的那一本」的書。`replaceChildren()` 不帶參數，是把元素裡原有的子元素全部移除。' },
        { type: 'callout', tone: 'tip', title: '狀態只記最少的資料', text: '本數與合計都可以從 `state.items` 算出來，所以不另外存成 `state.count` 或 `state.total`。能算出來的值另外存一份，又回到第一節的問題：兩份資料要記得一起更新，忘了一次就對不上。在 `render()` 裡現算，它們永遠一致。' },
      ],
    },
    {
      id: 'fe01-cost', title: '每次都重畫的代價',
      blocks: [
        { type: 'p', text: '「每次都整塊重建」讓程式簡單，但不是免費的。重建出來的元素都是新的：原本有焦點（focus）的元素被移除，焦點就回到頁面本身，游標的位置、選取的文字、區塊裡的捲動位置也一起消失；沒有存進狀態的欄位，重建後是空的。另外，只改一個數字也要重建整塊，元素一多，瀏覽器要做的工作就跟著變多。' },
        { type: 'example', id: 'fe01-ex-focus' },
        { type: 'p', text: '在預覽的備註欄位裡打字：打完第一個字，游標就離開了欄位，要再點一次才能打下一個字。主控台顯示 `render()` 之前焦點在 `<input#note>`，之後在 `<body>`。字沒有消失，是因為監聽器先把值存進 `state.note`，`render()` 再把它放進新的欄位。優惠碼欄位沒有存進狀態：在裡面打幾個字，再按「再加一本」，它就變回空白。' },
        { type: 'callout', tone: 'warning', title: '不要讓 render 重建使用者正在輸入的欄位', text: '用原生 JavaScript 自己寫 `render()` 時，最簡單的做法是把輸入欄位放在重建的範圍之外，只重建清單與數字（練習二就是這樣）。如果欄位一定要在重建的區塊裡，就得把每個欄位的值都存進狀態，重建後再自己把焦點與游標位置還原，程式很快就變得複雜。' },
        { type: 'p', text: '這正是框架（framework）解決的問題之一。你仍然寫「依狀態描述整個畫面」的程式，但框架不直接拆掉重建：它把這次的描述和上一次比較，只把不一樣的地方改到真正的 DOM 上。沒有改變的欄位還是原本那個元素，焦點與輸入的文字都留著。清單則靠每一項的鍵（key）分辨誰是誰，例如書的 `id`：刪掉中間一本時，框架知道其他列只是位置變了，不必全部重建。這一課不示範框架，之後的課會用 React 實際做一次。' },
      ],
    },
    {
      id: 'fe01-component', title: '元件：把一塊畫面寫成函式',
      blocks: [
        { type: 'p', text: '`render()` 寫久了會越來越長。解決的方法和整理任何程式一樣：把一塊畫面抽成函式。元件（component）就是「把資料變成一塊畫面」的函式：`ReviewItem(review, onLike)` 接收一則書評，回傳一個 `li`。它可以重複使用，也可以組成更大的元件：`ReviewList` 用很多個 `ReviewItem` 組成整份清單，`render()` 再用 `ReviewList`。' },
        { type: 'p', text: '元件和外界的分工有兩個方向。資料往下：元件需要顯示什麼，就從參數拿（React 把這些輸入叫做 props）。事件往上：元件不自己改狀態，而是呼叫別人交給它的回呼函式，例如 `onLike(review.id)`，由擁有狀態的程式決定怎麼改、改完重畫。所以同一個元件放進不同的地方，可以接上不同的回呼函式。' },
        { type: 'example', id: 'fe01-ex-component' },
        { type: 'p', text: '看 DOM 樹：三個 `li` 的結構完全相同，因為它們來自同一個函式。按第三則的「有幫助」：`ReviewItem` 只是把 `id` 交回去，`like()` 改了 `state`，再重畫。第二則書評是讀者輸入的一段文字，裡面有 `<img … onerror="…">`；因為元件用 `textContent` 放進文字，它只是一串字元，主控台一行訊息也沒有。按「動手改這個範例」，把 `text.textContent` 改成 `text.innerHTML` 再執行，主控台就會出現「被注入了」：讀者寫的程式在你的頁面上執行了。' },
        { type: 'table', head: ['好處', '在這個範例裡'], rows: [
          ['重複使用', '三則書評、以後的每一則，都由同一個 ReviewItem 畫出來'],
          ['一個地方修改', '想在每則書評加上日期，只改 ReviewItem'],
          ['結構好讀', 'render 讀起來就是「一份書評清單」，細節藏在元件裡'],
          ['可以單獨測試', '給 ReviewItem 一則假的書評，就能檢查它畫出來的 li'],
        ] },
        { type: 'callout', tone: 'warning', title: '用字串拼出 HTML，是注入的入口', text: '`list.innerHTML += \'<li>\' + review.text + \'</li>\'` 看起來比 `createElement` 短，但使用者的文字會被當成 HTML 解析：輕則多出一個粗體，重則像這個範例一樣，`onerror` 屬性裡的程式被執行，可以讀取或改掉頁面上的任何東西。這一課的元件一律用 `createElement` 建立元素、用 `textContent` 放文字，只要照這個寫法，元件就不會被注入。' },
        { type: 'callout', tone: 'note', title: '元件的名字用大寫開頭', text: '這一課把元件函式寫成 `BookRow`、`ReviewItem`，和一般的函式（`render`、`like`）一眼就分得出來。之後的 React 課程也是這樣命名元件。' },
      ],
    },
    {
      id: 'fe01-framework', title: '框架取捨：什麼時候值得用',
      blocks: [
        { type: 'p', text: '前面四節，你親手做出了框架的核心想法：一份狀態、依狀態描述畫面的函式、把畫面拆成元件、資料往下傳、事件往上回報。框架把這些做成穩固的基礎，再加上你自己很難做好的部分：只更新改變之處的有效率更新（保住焦點與輸入）、清單的鍵、一套大家共用的元件寫法，以及圍繞它的生態系與慣例（路由、表單、測試工具，以及團隊成員都知道程式該放在哪裡）。' },
        { type: 'p', text: '框架也有成本。瀏覽器要多下載、多執行框架本身的程式，頁面才能開始互動；使用框架的專案通常還有一個建置（build）步驟，把你寫的程式轉換、打包之後才交給瀏覽器；新加入的人要先學框架的概念；框架會改版，升級時舊的寫法可能要跟著改。這是框架取捨（framework trade-off）：好處要大過這些成本才值得。' },
        { type: 'table', head: ['框架給你的', '你付出的'], rows: [
          ['宣告式的畫面更新，只改變不同的地方', '瀏覽器要下載並執行框架的程式'],
          ['一致的元件寫法與資料流向', '多一個建置步驟'],
          ['共用的生態系與慣例', '團隊要學新的概念'],
          ['多人分工時，程式結構有共同的規則', '跟著框架改版升級'],
        ] },
        { type: 'p', text: '這一課用一張規則表做判斷，這是本課程的教學模型，由上往下檢查，第一條符合的就是答案。（1）頁面沒有任何會改變畫面的互動：不需要框架，HTML 與 CSS 就夠。（2）有共用的狀態（好幾個地方顯示或修改同一份資料），而且互動至少 5 種或維護的人至少 3 個：使用框架。（3）其餘：原生 JavaScript，需要時自己寫 `render()` 與元件函式。' },
        { type: 'example', id: 'fe01-ex-decide' },
        { type: 'p', text: '注意「購物車」：它有共用的狀態，第一節的 bug 就是從這裡來的，但它只有幾種互動、一個人維護，第二節的 `render()` 就把問題解決了，不必為它引入框架。「店員的進貨後台」互動不多，卻有三個人一起維護，共同的寫法與慣例在這裡就有價值。' },
        { type: 'callout', tone: 'note', title: '規則表是練習判斷用的', text: '門檻的數字（5 種互動、3 個人）是本課程為了練習而定的，不是業界標準。真實的決定還要看團隊已經熟悉什麼、既有的程式是什麼、頁面要多快能開始互動。規則表的價值在於逼你說出理由：「因為有共用的狀態，而且有三個人維護」比「大家都在用」好得多。' },
        { type: 'p', text: '接下來，前端開發島先學 TypeScript：替變數與函式加上型別，讓編譯器在頁面執行之前就找出錯誤（FE02、FE03）。之後用 React 寫元件、管理狀態與副作用，你會發現這一課的 `state`、`render()` 與回呼函式都換了寫法，但想法完全一樣。' },
      ],
    },
  ],
  examples: [],
  exercises: [],
  quiz: [
    {
      id: 'fe01-q1', prompt: '這是一個命令式的購物車。使用者先加入 420 元與 350 元的兩本書，再移除 420 元的那一本。畫面上的徽章與合計顯示什麼？',
      code: { language: 'JavaScript', text: "let count = 0;\nlet sum = 0;\n\nfunction addBook(title, price) {\n  // 在 #cart 加一列（省略）\n  count += 1;\n  sum += price;\n  badge.textContent = count;\n  total.textContent = sum;\n}\n\nfunction removeBook(item, price) {\n  item.remove();\n  count -= 1;\n  badge.textContent = count;\n}" },
      options: ['徽章 1，合計 350', '徽章 1，合計 770', '徽章 2，合計 770', '徽章 1，合計 350，主控台還多了一個錯誤'],
      answer: 1,
      explanation: '`removeBook` 只更新了 `count` 與徽章，沒有改 `sum`，也沒有寫 `total`，所以徽章變成 1，合計仍停在兩本的 770。徽章 1、合計 350 是「應該」看到的結果，但這段程式沒有做到；徽章 2 表示連 `count` 都沒更新，而它有更新；漏寫的更新不是錯誤，主控台不會有任何訊息。這就是狀態與畫面不同步。',
    },
    {
      id: 'fe01-q2', prompt: '下列哪一個描述最符合宣告式 UI？',
      options: ['每個監聽器找出受影響的元素，逐一修改它們的文字與屬性', '把整個畫面寫在 HTML 裡，完全不使用 JavaScript', '在元素的 `data-*` 屬性記錄資料，需要時再從 DOM 讀回來', '寫一個依狀態描述整個畫面的函式，監聽器只改狀態，再用它重新產生畫面'],
      answer: 3,
      explanation: '宣告式 UI 描述「狀態是這樣時，畫面應該長什麼樣子」，畫面由狀態算出來（UI = f(state)），監聽器只負責改狀態。逐一修改受影響的元素正是命令式的寫法；不用 JavaScript 的靜態頁面沒有狀態可言，和宣告式無關；把資料存在 DOM 裡再讀回來，等於讓畫面當狀態，正是宣告式想避免的做法。',
    },
    {
      id: 'fe01-q3', prompt: '用宣告式寫法做購物車，`state` 裡應該記錄哪些資料？',
      options: ['只記錄購物車裡的書（每本的 `id`、書名與價格）；本數與合計在 `render()` 裡算出來', '記錄書、本數與合計三項，每次加入或移除時三項都要更新', '什麼都不記錄，`render()` 直接數畫面上有幾個 `li`', '只記錄本數與合計，書名留在畫面上的 `li` 裡就好'],
      answer: 0,
      explanation: '本數與合計都能從書的清單算出來，只記最少的資料，`render()` 每次現算，它們就不可能互相矛盾。另外存本數與合計，等於又有好幾份副本要記得一起更新，回到命令式的老問題；從畫面數 `li` 或把書名留在 DOM 裡，是把畫面當成狀態，`render()` 拆掉重建時資料也跟著不見了。',
    },
    {
      id: 'fe01-q4', prompt: '搜尋欄位放在 `render()` 每次都重建的區塊裡，`input` 監聽器先把欄位的值存進 `state.query`，再呼叫 `render()`；`render()` 建立新的欄位，並把 `state.query` 放回它的 `value`。使用者在欄位裡打字，會發生什麼事？',
      options: ['不會有任何問題：瀏覽器會自動把焦點移到新的欄位上', '打的字會消失，因為欄位被重新建立了', '打完第一個字，欄位就失去焦點；字還在，但要再點一次欄位才能繼續打', '頁面會不停重畫，因為設定新欄位的 `value` 又觸發了 `input` 事件'],
      answer: 2,
      explanation: '原本有焦點的欄位被移除，焦點回到頁面本身，新的欄位沒有焦點，所以每打一個字就要重新點一次；字沒有消失，因為值先存進了 `state.query`，`render()` 再放回去。瀏覽器不會把焦點移到「看起來一樣」的新元素上；用程式設定 `value` 不會觸發 `input` 事件，所以不會無限重畫。框架只更新改變的部分，保留原本的欄位，就沒有這個問題。',
    },
    {
      id: 'fe01-q5', prompt: '`BookRow(book, onRemove)` 同時用在「購物車」與「想讀的書」兩份清單，兩份清單的本數也顯示在畫面上，由 `render()` 依兩個陣列畫出。`BookRow` 裡的「移除」按鈕被點時，應該做什麼？',
      options: ['直接 `item.remove()`，把這一列從 DOM 拿掉', '在 `BookRow` 裡修改 `cart` 陣列，再呼叫 `render()`', '呼叫 `onRemove(book.id)`，由擁有狀態的程式更新對應的陣列，再重畫', '在 `BookRow` 裡另外記一個 `removed` 變數，被點時設成 `true`'],
      answer: 2,
      explanation: '元件只負責回報「使用者要移除這一本」，由傳進回呼函式的那一方決定改哪一個陣列，所以同一個 `BookRow` 在兩份清單裡各自正確。直接 `item.remove()` 只改了畫面，陣列和本數都沒變，下次重畫那本書又回來；在元件裡寫死 `cart`，放進「想讀的書」就改錯陣列；元件裡的 `removed` 變數在下一次 `render()` 建立新的元件時就不見了，也不會影響本數。',
    },
    {
      id: 'fe01-q6', prompt: '`review.text` 是讀者在表單裡輸入的書評。這段程式有什麼問題，該怎麼改？',
      code: { language: 'JavaScript', text: "for (const review of state.reviews) {\n  list.innerHTML += '<li>' + review.text + '</li>';\n}" },
      options: ['讀者的文字會被當成 HTML 解析，可能多出元素，甚至執行讀者寫的程式；改用 `createElement` 建立 `li`，把文字交給 `textContent`', '沒有問題：`innerHTML` 會自動把角括號當成普通的文字', '只影響外觀，最多讓文字變粗體；用 CSS 把 `b` 設成一般粗細就解決了', '把 `+=` 改成 `=` 就安全了'],
      answer: 0,
      explanation: '指定給 `innerHTML` 的字串會被解析成 HTML，讀者寫的 `<img src="x" onerror="…">` 會變成真的元素並執行 `onerror` 裡的程式，這就是注入。用 `createElement` 建立元素、把文字交給 `textContent`，角括號就只是字元。`innerHTML` 不會替你轉換角括號；問題不只是外觀，CSS 擋不住程式執行；`=` 和 `+=` 一樣會解析字串，只是每次蓋掉前面的內容。',
    },
    {
      id: 'fe01-q7', prompt: '依這一課的規則表（由上往下，第一條符合的就是答案），下面的呼叫回傳什麼？',
      code: { language: 'JavaScript', text: 'needsFramework({ interactions: 6, sharedState: false, maintainers: 4 })' },
      options: ["`'none'`", "`'framework'`，因為互動有 6 種，超過 5 種的門檻", "`'framework'`，因為有 4 個人維護，超過 3 人的門檻", "`'vanilla'`"],
      answer: 3,
      explanation: '第 1 條不符合（有 6 種互動）；第 2 條要先有共用的狀態，`sharedState` 是 `false`，所以互動多、人多都不算數；落到第 3 條，結果是 `\'vanilla\'`。只看互動數或人數就選框架，都漏掉了 `sharedState` 這個前提；`\'none\'` 只給完全沒有互動的頁面。各自獨立的互動再多，也沒有需要同步的共用狀態。',
    },
    {
      id: 'fe01-q8', prompt: '關於使用框架的取捨，下列哪一個敘述正確？',
      options: ['用了框架，頁面一定比原生 JavaScript 寫的快', '框架提供宣告式的畫面更新與元件，但瀏覽器要多下載並執行它的程式，通常也多了建置步驟與要學的概念', '用了框架就不必再設計狀態：畫面會自己知道資料是什麼', '只要頁面上有任何一個按鈕，就應該使用框架'],
      answer: 1,
      explanation: '框架的好處（只更新改變之處、元件、共同的慣例）與成本（下載與執行框架的程式、建置步驟、學習、升級）要一起考慮。框架本身的程式也要時間下載與執行，所以不保證比較快；狀態放什麼、誰擁有它仍然是你的設計，框架只負責依狀態更新畫面；只有一兩個獨立按鈕的頁面，用原生 JavaScript 就夠了。',
    },
  ],
  webCode: { examples, exercises },
};
