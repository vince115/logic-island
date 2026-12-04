import type { WebExample, WebExercise } from '@/lib/webcode/lesson';
import type { LessonContent } from '../schema';

/*
 * FE04 Modules and build tools (FE-2, engine stage W12). The first lesson with module pages: every page is a set of
 * TypeScript modules (cart.ts, format.ts, main.ts …) whose index.html names its entry as a Vite project's does,
 * `<script type="module" src="main.ts"></script>`. All modules are checked together by the real compiler (strict, ES2020
 * with the DOM) and transpiled one by one; no React in this lesson.
 *
 * Scope: why modules (one global scope, implicit dependencies), named and default exports, renamed and namespace
 * imports, what happens to a name that is not exported (TS2459, TS2724, TS2305), the rules that trip beginners (relative
 * paths, a module runs once, circular imports in one sentence, default versus named as a trade-off), package management
 * (package.json, dependencies and devDependencies, semantic versioning, `^` and `~`, the lockfile and a frozen install),
 * bundling (the dependency graph, tree shaking, code splitting, minifying, content hashes) and the build (development
 * versus production, build-time environment variables, what is deployed), ending with a checklist. Every compiler code
 * and message quoted was confirmed by running it; every example that shows a mistake names each diagnostic with an
 * `error` check (file and line). The preview links modules more simply than a browser does (a missing export is found
 * when the line runs, not when the modules load): the text says what a real browser and a bundler do instead.
 * Out of scope: React and JSX, CommonJS beyond one sentence, any bundler's configuration, monorepos, publishing packages.
 */

const lines = (...text: string[]) => text.join('\n');

/** index.html of a module page: the entry is main.ts, as in a Vite project. */
const page = (heading: string, ...body: string[]) => lines(
  `<h1>${heading}</h1>`,
  ...body,
  '<script type="module" src="main.ts"></script>',
);

// ---- examples -------------------------------------------------------------------------------------------------------

const CART_TS = lines(
  'export interface CartItem {',
  '  title: string;',
  '  price: number;',
  '  quantity: number;',
  '}',
  '',
  'function lineTotal(item: CartItem): number {',
  '  return item.price * item.quantity;',
  '}',
  '',
  'export function total(items: CartItem[]): number {',
  '  let sum = 0;',
  '  for (const item of items) {',
  '    sum += lineTotal(item);',
  '  }',
  '  return sum;',
  '}',
  '',
  'export function itemCount(items: CartItem[]): number {',
  '  return items.reduce((count, item) => count + item.quantity, 0);',
  '}',
);

const FORMAT_TS = lines(
  "const CURRENCY = 'NT$';",
  '',
  'export function formatPrice(amount: number): string {',
  "  return CURRENCY + ' ' + amount;",
  '}',
);

const SPLIT_MAIN_TS = lines(
  "import { total, itemCount, type CartItem } from './cart';",
  "import { formatPrice } from './format';",
  '',
  'const items: CartItem[] = [',
  "  { title: '海風食譜', price: 320, quantity: 2 },",
  "  { title: '島嶼地圖集', price: 450, quantity: 1 },",
  '];',
  '',
  "const list = document.querySelector('#list')!;",
  'for (const item of items) {',
  "  const li = document.createElement('li');",
  "  li.textContent = item.title + ' × ' + item.quantity;",
  '  list.append(li);',
  '}',
  '',
  "const summary = '共 ' + itemCount(items) + ' 本，合計 ' + formatPrice(total(items));",
  "document.querySelector('#total')!.textContent = summary;",
);

const MISSING_MAIN_TS = lines(
  "import { total, lineTotal, type CartItem } from './cart';",
  "import { formatPric } from './format';",
  '',
  'const items: CartItem[] = [',
  "  { title: '海風食譜', price: 320, quantity: 2 },",
  "  { title: '島嶼地圖集', price: 450, quantity: 1 },",
  '];',
  '',
  "console.log('第一本小計 ' + lineTotal(items[0]));",
  "const summary = '合計 ' + formatPric(total(items));",
  "document.querySelector('#total')!.textContent = summary;",
);

const CART_PAGE = page('島嶼書店：購物車', '<ul id="list"></ul>', '<p id="total">計算中…</p>');

const FORMS_MODULES: Record<string, string> = {
  'money.ts': lines(
    'export default function formatPrice(amount: number): string {',
    "  return 'NT$ ' + amount;",
    '}',
  ),
  'cart.ts': lines(
    'export function total(prices: number[]): number {',
    '  return prices.reduce((sum, price) => sum + price, 0);',
    '}',
  ),
  'orders.ts': lines(
    'export interface Order {',
    '  id: string;',
    '  amount: number;',
    '}',
    '',
    'export function total(orders: Order[]): number {',
    '  return orders.reduce((sum, order) => sum + order.amount, 0);',
    '}',
  ),
  'shipping.ts': lines(
    'export const FREE_FROM = 1000;',
    '',
    'export function feeFor(subtotal: number): number {',
    '  return subtotal >= FREE_FROM ? 0 : 60;',
    '}',
  ),
  'main.ts': lines(
    "import formatPrice from './money';",
    "import { total as cartTotal } from './cart';",
    "import { total as orderTotal, type Order } from './orders';",
    "import * as shipping from './shipping';",
    '',
    'const prices = [320, 450];',
    'const pastOrders: Order[] = [',
    "  { id: 'A101', amount: 980 },",
    "  { id: 'A102', amount: 560 },",
    '];',
    '',
    'const subtotal = cartTotal(prices);',
    "console.log('購物車 ' + formatPrice(subtotal));",
    "console.log('運費 ' + formatPrice(shipping.feeFor(subtotal)));",
    "console.log('滿 ' + formatPrice(shipping.FREE_FROM) + ' 免運');",
    "console.log('歷史訂單 ' + formatPrice(orderTotal(pastOrders)));",
  ),
};

const ONCE_MODULES: Record<string, string> = {
  'cart.ts': lines(
    "console.log('cart.ts 開始執行');",
    '',
    'const items: string[] = [];',
    '',
    'export function add(title: string): void {',
    '  items.push(title);',
    '}',
    '',
    'export function count(): number {',
    '  return items.length;',
    '}',
  ),
  'catalog.ts': lines(
    "import { add } from './cart';",
    '',
    "console.log('catalog.ts 開始執行');",
    '',
    'export function buy(title: string): void {',
    '  add(title);',
    '}',
  ),
  'badge.ts': lines(
    "import { count } from './cart';",
    '',
    "console.log('badge.ts 開始執行');",
    '',
    'export function badgeText(): string {',
    "  return '購物車（' + count() + '）';",
    '}',
  ),
  'main.ts': lines(
    "import { buy } from './catalog';",
    "import { badgeText } from './badge';",
    '',
    "console.log('main.ts 開始執行');",
    "buy('海風食譜');",
    "buy('島嶼地圖集');",
    "document.querySelector('#badge')!.textContent = badgeText();",
  ),
};

const VERSION_TS = lines(
  'export interface Version {',
  '  major: number;',
  '  minor: number;',
  '  patch: number;',
  '}',
  '',
  'export function parseVersion(text: string): Version {',
  "  const [major, minor, patch] = text.split('.').map(Number);",
  '  return { major, minor, patch };',
  '}',
  '',
  '// 負數：a 比較舊；0：一樣；正數：a 比較新',
  'export function compareVersions(a: string, b: string): number {',
  '  const x = parseVersion(a);',
  '  const y = parseVersion(b);',
  '  if (x.major !== y.major) return x.major - y.major;',
  '  if (x.minor !== y.minor) return x.minor - y.minor;',
  '  return x.patch - y.patch;',
  '}',
);

const VERSIONS_MAIN_TS = lines(
  "import { compareVersions } from './version';",
  '',
  "const published = ['1.4.2', '1.10.0', '1.9.3', '2.0.0', '1.4.10'];",
  '',
  'const asText = [...published].sort();',
  'const asVersions = [...published].sort(compareVersions);',
  '',
  "console.log('當成文字排序：' + asText.join('、'));",
  "console.log('一段一段比：' + asVersions.join('、'));",
);

const HASH_TS = lines(
  '// 簡化的雜湊函式：同樣的內容一定得到同樣的 8 個字',
  'export function contentHash(text: string): string {',
  '  let hash = 0x811c9dc5;',
  '  for (let i = 0; i < text.length; i++) {',
  '    hash ^= text.charCodeAt(i);',
  '    hash = Math.imul(hash, 0x01000193) >>> 0;',
  '  }',
  "  return hash.toString(16).padStart(8, '0');",
  '}',
);

const HASH_MAIN_TS = lines(
  "import { contentHash } from './hash';",
  '',
  'function fileName(name: string, content: string, ext: string): string {',
  "  return name + '.' + contentHash(content) + '.' + ext;",
  '}',
  '',
  '// 壓縮過的輸出檔案內容',
  `const appV1 = 'function price(n){return"NT$ "+n}';`,
  `const appV2 = 'function price(n){return"NT$ "+n+" 元"}';`,
  "const style = 'h1{color:teal}';",
  '',
  "console.log('第一次建置：' + fileName('app', appV1, 'js') + '、' + fileName('style', style, 'css'));",
  "console.log('什麼都沒改再建置：' + fileName('app', appV1, 'js') + '、' + fileName('style', style, 'css'));",
  "console.log('改了 app 之後：' + fileName('app', appV2, 'js') + '、' + fileName('style', style, 'css'));",
);

const examples: WebExample[] = [
  {
    id: 'fe04-split', title: '拆成三個模組的購物車',
    description: 'cart.ts 計算、format.ts 寫成價格、main.ts 把結果放到頁面上。index.html 只載入進入點 main.ts，其他模組由它匯入。cart.ts 的 `lineTotal` 沒有 `export`。',
    files: { html: CART_PAGE, modules: { 'cart.ts': CART_TS, 'format.ts': FORMAT_TS, 'main.ts': SPLIT_MAIN_TS } },
    observe: [
      { check: 'text', selector: '#total', text: '共 3 本，合計 NT$ 1090', label: 'main.ts 用 cart.ts 與 format.ts 匯出的函式算出「共 3 本，合計 NT$ 1090」' },
      { check: 'types', clean: true, label: '三個模組都沒有型別錯誤' },
      { check: 'types', accepts: "import { total } from './cart';\nconst sum: number = total([{ title: '潮間帶圖鑑', price: 280, quantity: 1 }]);", label: '別的模組也可以從 `./cart` 匯入 `total` 來用' },
      { check: 'types', rejects: "import { lineTotal } from './cart';", code: 2459, label: '`lineTotal` 沒有匯出：別的模組匯入它，編譯器擋下（`TS2459`）' },
      { check: 'types', rejects: 'console.log(CURRENCY);', code: 2304, label: '模組最上層的名稱不是全域的：沒有匯入，別的模組看不到 format.ts 的 `CURRENCY`（`TS2304`）' },
    ],
  },
  {
    id: 'fe04-missing', title: '匯入沒有匯出的名稱',
    description: '同樣的 cart.ts 與 format.ts，main.ts 卻匯入了 cart.ts 沒有匯出的 `lineTotal`，還把 `formatPrice` 拼成 `formatPric`。',
    files: { html: CART_PAGE, modules: { 'cart.ts': CART_TS, 'format.ts': FORMAT_TS, 'main.ts': MISSING_MAIN_TS } },
    expectErrors: true,
    observe: [
      { check: 'types', error: 2459, file: 'main.ts', line: 1, label: 'main.ts 第 1 行 `TS2459`：cart.ts 宣告了 `lineTotal`，但沒有匯出' },
      { check: 'types', error: 2724, file: 'main.ts', line: 2, label: 'main.ts 第 2 行 `TS2724`：format.ts 沒有 `formatPric`，編譯器猜你要的是 `formatPrice`' },
      { check: 'text', selector: '#total', text: '計算中…', label: '頁面沒有畫完：`#total` 停在「計算中…」' },
    ],
  },
  {
    id: 'fe04-forms', title: '匯入的四種寫法',
    description: 'money.ts 只有一個預設匯出；cart.ts 與 orders.ts 都匯出名叫 `total` 的函式；shipping.ts 有兩個具名匯出。main.ts 用預設匯入、改名匯入與 `import * as` 把它們接起來。',
    files: { html: page('島嶼書店：結帳摘要', '<p>摘要印在主控台。</p>'), modules: FORMS_MODULES },
    observe: [
      { check: 'console', lines: ['購物車 NT$ 770', '運費 NT$ 60', '滿 NT$ 1000 免運', '歷史訂單 NT$ 1540'], match: 'equals', label: '主控台印出四行：購物車、運費、免運門檻與歷史訂單的合計' },
      { check: 'types', clean: true, label: '五個模組都沒有型別錯誤' },
      { check: 'types', accepts: "import price from './money';\nconst text: string = price(99);", label: '預設匯入的名字由匯入的人取：叫它 `price` 也可以' },
      { check: 'types', rejects: "import { formatPrice } from './money';", code: 2614, label: 'money.ts 只有預設匯出：用大括號匯入 `formatPrice` 被擋下（`TS2614`）' },
      { check: 'types', rejects: "import { total } from './cart';\nimport { total } from './orders';", code: 2300, label: '兩個 `total` 都不改名就匯入，同一個檔案裡名稱重複（`TS2300`）' },
    ],
  },
  {
    id: 'fe04-once', title: '一個模組只執行一次',
    description: 'catalog.ts 與 badge.ts 都匯入 cart.ts；main.ts 匯入這兩個。每個模組最上層都有一行 `console.log`，看主控台就知道誰先執行、執行了幾次。',
    files: { html: page('島嶼書店', '<p id="badge">購物車（0）</p>'), modules: ONCE_MODULES },
    observe: [
      { check: 'console', lines: ['cart.ts 開始執行', 'catalog.ts 開始執行', 'badge.ts 開始執行', 'main.ts 開始執行'], match: 'equals', label: '被匯入的模組先執行；cart.ts 被匯入兩次，只執行一次' },
      { check: 'text', selector: '#badge', text: '購物車（2）', label: 'badge.ts 讀到 catalog.ts 放進去的兩本書：兩個模組用的是同一份 `items`' },
      { check: 'types', clean: true, label: '四個模組都沒有型別錯誤' },
      { check: 'types', rejects: "import { items } from './cart';", code: 2459, label: '`items` 沒有匯出：別的模組只能透過 `add` 與 `count` 使用它（`TS2459`）' },
    ],
  },
  {
    id: 'fe04-versions', title: '版本號要一段一段比',
    description: 'version.ts 把「1.4.2」拆成三個數字，`compareVersions` 依主版本、次版本、修補版本的順序比較。main.ts 把同一份版本清單用兩種方法排序。',
    files: { html: page('island-ui 發布過的版本', '<p>排序的結果印在主控台。</p>'), modules: { 'version.ts': VERSION_TS, 'main.ts': VERSIONS_MAIN_TS } },
    observe: [
      { check: 'console', lines: ['當成文字排序：1.10.0、1.4.10、1.4.2、1.9.3、2.0.0', '一段一段比：1.4.2、1.4.10、1.9.3、1.10.0、2.0.0'], match: 'equals', label: '當成文字排序，1.10.0 排在最前面；一段一段比數字，順序才對' },
      { check: 'types', clean: true, label: '兩個模組都沒有型別錯誤' },
      { check: 'types', accepts: "import { parseVersion, type Version } from './version';\nconst v: Version = parseVersion('1.4.2');\nconst major: number = v.major;", label: '`parseVersion` 回傳三個數字欄位的 `Version`，別的模組可以匯入它' },
    ],
  },
  {
    id: 'fe04-hash', title: '檔名裡的內容雜湊',
    description: 'hash.ts 由檔案內容算出 8 個字的雜湊值，main.ts 用它替兩個輸出檔案取名：先建置一次，什麼都不改再建置一次，最後只改 app 的內容再建置一次。',
    files: { html: page('建置的輸出檔名', '<p>每次建置的檔名印在主控台。</p>'), modules: { 'hash.ts': HASH_TS, 'main.ts': HASH_MAIN_TS } },
    observe: [
      { check: 'console', lines: ['第一次建置：app.bedbdf06.js、style.d29fbcd1.css', '什麼都沒改再建置：app.bedbdf06.js、style.d29fbcd1.css', '改了 app 之後：app.f18b32b6.js、style.d29fbcd1.css'], match: 'equals', label: '內容一樣，檔名就一樣；app 改了，只有 app 的雜湊改變' },
      { check: 'types', clean: true, label: '兩個模組都沒有型別錯誤' },
    ],
  },
];

// ---- exercise 1: split a one-file page into cart.ts and main.ts ---------------------------------------------------

const DATA_TS = (books: [string, number, number][]) => lines(
  'export const items = [',
  ...books.map(([title, price, quantity]) => `  { title: '${title}', price: ${price}, quantity: ${quantity} },`),
  '];',
);
const SPLIT_HTML = page('島嶼書店：購物車', '<p id="summary">計算中…</p>');
const CART_ITEM = ['export interface CartItem {', '  title: string;', '  price: number;', '  quantity: number;', '}'];
const cartFunctions = (prefix: string, type: string) => [
  `${prefix}function total(list: ${type}): number {`,
  '  let sum = 0;',
  '  for (const item of list) {',
  '    sum += item.price * item.quantity;',
  '  }',
  '  return sum;',
  '}',
  '',
  `${prefix}function itemCount(list: ${type}): number {`,
  '  let count = 0;',
  '  for (const item of list) {',
  '    count += item.quantity;',
  '  }',
  '  return count;',
  '}',
];
const SUMMARY_LINE = "document.querySelector('#summary')!.textContent = '共 ' + itemCount(items) + ' 本，合計 NT$ ' + total(items);";

// ---- exercise 2: three module mistakes ------------------------------------------------------------------------------

const BOOKS_TS = (books: [string, number][]) => lines(
  'export const books = [',
  ...books.map(([title, price]) => `  { title: '${title}', price: ${price} },`),
  '];',
);
const PRICE_LIST_HTML = page('島嶼書店：價目表', '<p>價目表印在主控台。</p>');
const FORMAT_NAMED = lines(
  'export function formatPrice(amount: number): string {',
  "  return 'NT$ ' + amount;",
  '}',
);
const fixCart = (prefix: string) => lines(
  'interface Priced {',
  '  price: number;',
  '}',
  '',
  `${prefix}function total(items: Priced[]): number {`,
  '  return items.reduce((sum, item) => sum + item.price, 0);',
  '}',
);
const fixMain = (formatImport: string, cartImport: string, booksPath: string) => lines(
  formatImport,
  cartImport,
  `import { books } from '${booksPath}';`,
  '',
  'for (const book of books) {',
  "  console.log(book.title + '：' + formatPrice(book.price));",
  '}',
  "console.log('合計：' + formatPrice(total(books)));",
);
const NAMED_FORMAT_IMPORT = "import { formatPrice } from './format';";
const DEFAULT_FORMAT_IMPORT = "import formatPrice from './format';";
const CART_IMPORT = "import { total } from './cart';";

// ---- exercise 3: allowedBy(range, version) -------------------------------------------------------------------------

const RANGE_HTML = page('island-ui 的版本範圍', '<p>每個範圍允不允許那個版本，印在主控台。</p>');
const RANGE_MAIN_TS = lines(
  "import { allowedBy } from './range';",
  "import { cases } from './cases';",
  '',
  'for (const [range, version] of cases) {',
  "  console.log(range + (allowedBy(range, version) ? ' 允許 ' : ' 不允許 ') + version);",
  '}',
);
const CASES_TS = (cases: [string, string][]) => lines(
  'export const cases: [string, string][] = [',
  ...cases.map(([range, version]) => `  ['${range}', '${version}'],`),
  '];',
);
const RANGE_CASES: [string, string, boolean][] = [
  ['^1.4.2', '1.4.2', true], ['^1.4.2', '1.9.0', true], ['^1.4.2', '1.4.1', false], ['^1.4.2', '2.0.0', false],
  ['~1.4.2', '1.4.9', true], ['~1.4.2', '1.5.0', false], ['1.4.2', '1.4.3', false], ['^1.4.2', '1.10.0', true],
];
const RANGE_VARIANT_A: [string, string, boolean][] = [
  ['~2.3.0', '2.3.15', true], ['~2.3.0', '2.4.0', false], ['^2.3.0', '2.12.1', true], ['^2.3.0', '2.2.9', false],
  ['^2.3.0', '3.0.0', false], ['3.0.1', '3.0.1', true], ['~3.0.10', '3.0.9', false], ['~3.0.10', '3.0.11', true],
];
const RANGE_VARIANT_B: [string, string, boolean][] = [
  ['^1.0.0', '1.0.0', true], ['^1.0.0', '0.9.9', false], ['^10.2.0', '10.10.0', true], ['^10.2.0', '9.9.9', false],
  ['~1.20.3', '1.20.30', true], ['~1.20.3', '1.3.4', false], ['2.0.0', '2.0.1', false], ['^1.0.5', '1.0.10', true],
];
const casesOf = (cases: [string, string, boolean][]) => CASES_TS(cases.map(([range, version]) => [range, version]));
const linesOf = (cases: [string, string, boolean][]) => cases.map(([range, version, ok]) => `${range} ${ok ? '允許' : '不允許'} ${version}`);
const rangeTs = (...body: string[]) => lines(
  "import { parseVersion, compareVersions } from './version';",
  '',
  'export function allowedBy(range: string, version: string): boolean {',
  ...body,
  '}',
);
const RANGE_STARTER = rangeTs(
  '  // 依 ^、~ 與固定版本的規則，判斷 version 在不在 range 允許的範圍裡',
  '  return range === version;',
);
const RANGE_SOLUTION = rangeTs(
  "  if (range.startsWith('^') || range.startsWith('~')) {",
  '    const base = range.slice(1);',
  '    const want = parseVersion(base);',
  '    const have = parseVersion(version);',
  '    if (have.major !== want.major) return false;',
  "    if (range.startsWith('~') && have.minor !== want.minor) return false;",
  '    return compareVersions(version, base) >= 0;',
  '  }',
  '  return compareVersions(version, range) === 0;',
);

// ---- exercise 4: buildOrder(graph, entry) --------------------------------------------------------------------------

const GRAPH_HTML = page('打包工具的第一步', '<p>打包順序與沒有用到的模組印在主控台。</p>');
const GRAPH_MAIN_TS = lines(
  "import { buildOrder } from './bundle';",
  "import { graph, entry } from './graph';",
  '',
  'const plan = buildOrder(graph, entry);',
  "console.log('打包順序：' + plan.order.join(' → '));",
  "console.log('沒有用到：' + (plan.unused.length > 0 ? plan.unused.join('、') : '（沒有）'));",
);
const GRAPH_TS = (entry: string, graph: [string, string[]][]) => lines(
  `export const entry = '${entry}';`,
  '',
  'export const graph = {',
  ...graph.map(([name, deps]) => `  '${name}': [${deps.map(d => `'${d}'`).join(', ')}],`),
  '};',
);
const SHOP_GRAPH = GRAPH_TS('main.ts', [
  ['main.ts', ['catalog.ts', 'badge.ts']],
  ['catalog.ts', ['cart.ts', 'format.ts']],
  ['badge.ts', ['cart.ts']],
  ['cart.ts', []],
  ['format.ts', []],
  ['old-banner.ts', ['banner-style.ts', 'format.ts']],
  ['banner-style.ts', []],
]);
const bundleTs = (...body: string[]) => lines(
  'export type ModuleGraph = Record<string, string[]>;',
  '',
  'export interface BuildPlan {',
  '  order: string[];',
  '  unused: string[];',
  '}',
  '',
  'export function buildOrder(graph: ModuleGraph, entry: string): BuildPlan {',
  ...body,
  '}',
);
const BUNDLE_STARTER = bundleTs(
  '  const order: string[] = [];',
  '  // 1. 從 entry 出發：先放好它匯入的每個模組（依 graph 裡列出的順序），最後才放它自己',
  '  // 2. 每個模組只放一次',
  '  // 3. graph 裡沒有放進 order 的模組，就是沒有用到的',
  '  return { order, unused: [] };',
);
const bundleWith = (visit: string[], unused: string) => bundleTs(
  '  const order: string[] = [];',
  '  const seen = new Set<string>();',
  '',
  '  function visit(name: string): void {',
  ...visit,
  '  }',
  '',
  '  visit(entry);',
  unused,
  '  return { order, unused };',
);
const BUNDLE_SOLUTION = bundleWith([
  '    if (seen.has(name)) return;',
  '    seen.add(name);',
  '    for (const dep of graph[name]) {',
  '      visit(dep);',
  '    }',
  '    order.push(name);',
], '  const unused = Object.keys(graph).filter(name => !seen.has(name));');

const exercises: WebExercise[] = [
  {
    id: 'fe04-x-split', title: '把購物車拆成兩個模組',
    statement: 'index.html 與 data.ts 不能改。現在 main.ts 什麼都自己做：定義 `CartItem`、`total`、`itemCount`，再把結果放進 `#summary`。請把 `CartItem`、`total`、`itemCount` 搬到 cart.ts，用具名匯出、名稱不變；main.ts 只留下畫面的部分，改成從 `./cart` 匯入它需要的名稱。畫面上的文字不能變。檢查看：所有模組都沒有型別錯誤；`#summary` 顯示「共 3 本，合計 NT$ 1090」；另一個模組能從 `./cart` 匯入 `total`、`itemCount` 與 `CartItem`；匯入的 `total` 仍然只收購物車項目。答案還會換一份 data.ts 再檢查一次。',
    hints: [
      '把三個宣告剪下、貼到 cart.ts，在每個宣告前面加上 `export`。',
      'main.ts 的第二行寫 `import { … } from \'./cart\';`，大括號裡放 main.ts 真正用到的名稱。路徑別忘了 `./`。',
      'main.ts 最後只剩三行：`import { items } from \'./data\';`、`import { total, itemCount } from \'./cart\';` 與設定 `#summary` 的那一行。',
    ],
    explanation: '拆開之後，cart.ts 只負責計算，不碰 DOM；main.ts 只負責把結果放到頁面上，第一眼就看得出它依賴 data.ts 與 cart.ts。`CartItem` 也要匯出：別的模組要描述一筆購物車項目時，用的是同一個型別。main.ts 自己不再寫出 `CartItem`，因為 data.ts 的資料交給 `total` 時，編譯器照樣會比對形狀。在宣告前面寫 `export`，或在檔案最後寫 `export { total, itemCount };` 與 `export type { CartItem };`，效果相同；main.ts 寫 `./cart` 或 `./cart.ts` 也都可以。',
    fixed: {
      html: SPLIT_HTML,
      modules: { 'data.ts': DATA_TS([['海風食譜', 320, 2], ['島嶼地圖集', 450, 1]]) },
    },
    starter: {
      modules: {
        'cart.ts': '// 把購物車的計算搬到這個檔案，並匯出 main.ts 需要的名稱\n',
        'main.ts': lines(
          "import { items } from './data';",
          '',
          'interface CartItem {',
          '  title: string;',
          '  price: number;',
          '  quantity: number;',
          '}',
          '',
          ...cartFunctions('', 'CartItem[]'),
          '',
          SUMMARY_LINE,
        ),
      },
    },
    solution: {
      modules: {
        'cart.ts': lines(...CART_ITEM, '', ...cartFunctions('export ', 'CartItem[]')),
        'main.ts': lines("import { items } from './data';", "import { total, itemCount } from './cart';", '', SUMMARY_LINE),
      },
    },
    steps: [
      { check: 'types', clean: true, label: '所有模組都沒有型別錯誤' },
      { check: 'text', selector: '#summary', text: '共 3 本，合計 NT$ 1090', label: '`#summary` 顯示「共 3 本，合計 NT$ 1090」' },
      { check: 'types', accepts: "import { total, itemCount } from './cart';\nconst sum: number = total([{ title: '潮間帶圖鑑', price: 280, quantity: 2 }]);\nconst count: number = itemCount([]);", label: '另一個模組可以從 `./cart` 匯入 `total` 與 `itemCount`，得到數字' },
      { check: 'types', accepts: "import type { CartItem } from './cart';\nconst item: CartItem = { title: '潮間帶圖鑑', price: 280, quantity: 2 };", label: '另一個模組可以從 `./cart` 匯入 `CartItem`，用它描述一筆購物車項目' },
      { check: 'types', rejects: "import { total } from './cart';\ntotal([{ title: '潮間帶圖鑑', price: '280', quantity: 2 }]);", code: 2322, label: '把價格寫成字串的項目交給匯入的 `total`，編譯器擋下（`TS2322`）' },
    ],
    variants: [
      {
        title: '換一份購物車資料',
        fixed: { modules: { 'data.ts': DATA_TS([['潮間帶圖鑑', 280, 3], ['星空觀察手冊', 360, 1], ['海風食譜', 320, 1]]) } },
        steps: [{ check: 'text', selector: '#summary', text: '共 5 本，合計 NT$ 1520', label: '`#summary` 顯示「共 5 本，合計 NT$ 1520」' }],
      },
    ],
    mistakes: [
      {
        files: {
          modules: {
            'cart.ts': lines(...CART_ITEM.map(l => l.replace('export ', '')), '', ...cartFunctions('', 'CartItem[]')),
            'main.ts': lines("import { items } from './data';", "import { total, itemCount } from './cart';", '', SUMMARY_LINE),
          },
        },
        why: '宣告搬到了 cart.ts，前面卻沒有 `export`：它們只屬於 cart.ts，main.ts 的匯入出現兩個 `TS2459`，頁面也算不出結果。模組最上層的名稱預設是私有的，要給別人用就得匯出。',
      },
      {
        files: {
          modules: {
            'cart.ts': lines(...CART_ITEM, '', ...cartFunctions('export ', 'CartItem[]')),
            'main.ts': lines("import { items } from './data';", "import { total, itemCount } from 'cart';", '', SUMMARY_LINE),
          },
        },
        why: '路徑寫成 `\'cart\'`，少了 `./`：這會被當成名叫 cart 的套件，編譯器回報 `TS2307`，執行時也找不到模組，`#summary` 停在「計算中…」。自己寫的模組要用 `./` 開頭的相對路徑。',
      },
      {
        files: {
          modules: {
            'cart.ts': lines(...cartFunctions('export ', 'any[]')),
            'main.ts': lines("import { items } from './data';", "import { total, itemCount } from './cart';", '', SUMMARY_LINE),
          },
        },
        why: '搬家時嫌型別麻煩，把參數寫成 `any[]`、把 `CartItem` 丟掉：畫面上的數字沒錯，但 `total` 從此什麼都收，價格寫成字串的項目也不會被擋下，別的模組也沒有 `CartItem` 可以匯入。拆檔案時型別跟著搬，約定才不會在檔案之間遺失。',
      },
    ],
  },
  {
    id: 'fe04-x-fix', title: '修好三個模組錯誤',
    statement: 'index.html 與 books.ts 不能改；format.ts、cart.ts、main.ts 都可以改。診斷清單現在有三個錯誤：`TS2613`、`TS2459`、`TS2307`，執行時主控台也什麼價目都沒印出來。請讀懂並修好它們，讓主控台印出四行：三本書各一行（例如「海風食譜：NT$ 320」），最後一行「合計：NT$ 1050」。檢查看：所有模組都沒有型別錯誤；主控台的四行；另一個模組可以從 `./cart` 匯入 `total`，而且它仍然只收有數字 `price` 的資料。答案還會換一份 books.ts 再檢查一次。',
    hints: [
      '一個一個讀：`TS2613` 說 format.ts 沒有預設匯出（訊息裡的 `/src/format` 是編譯器找到的 format.ts 的位置）；`TS2459` 說 cart.ts 宣告了 `total` 卻沒有匯出；`TS2307` 說找不到名叫 `books` 的模組。',
      '`import formatPrice from` 是預設匯入；format.ts 用的是具名匯出。兩邊要一致：改成大括號的具名匯入，或讓 format.ts 改用 `export default`。',
      "把 main.ts 的第 1 行改成 `import { formatPrice } from './format';`、第 3 行的路徑改成 `'./books'`，再在 cart.ts 的 `function total` 前面加上 `export`。",
    ],
    explanation: '三個錯誤是三條規則：不寫大括號的匯入要求對方有預設匯出（`TS2613`），format.ts 只有具名匯出，所以匯入要寫大括號，或反過來把 format.ts 改成 `export default`，兩種都對，選定之後兩邊一致就好；沒有 `export` 的名稱只屬於自己的模組（`TS2459`），要在 cart.ts 補上匯出，而不是在 main.ts 再寫一份；`\'books\'` 少了 `./`，被當成套件名稱（`TS2307`）。修好路徑之前，執行時整頁停在找不到模組的那一行，所以主控台什麼價目都沒有。',
    fixed: { html: PRICE_LIST_HTML, modules: { 'books.ts': BOOKS_TS([['海風食譜', 320], ['島嶼地圖集', 450], ['潮間帶圖鑑', 280]]) } },
    starter: {
      modules: {
        'format.ts': FORMAT_NAMED,
        'cart.ts': fixCart(''),
        'main.ts': fixMain(DEFAULT_FORMAT_IMPORT, CART_IMPORT, 'books'),
      },
    },
    solution: {
      modules: {
        'format.ts': FORMAT_NAMED,
        'cart.ts': fixCart('export '),
        'main.ts': fixMain(NAMED_FORMAT_IMPORT, CART_IMPORT, './books'),
      },
    },
    steps: [
      { check: 'types', clean: true, label: '所有模組都沒有型別錯誤' },
      { check: 'console', lines: ['海風食譜：NT$ 320', '島嶼地圖集：NT$ 450', '潮間帶圖鑑：NT$ 280', '合計：NT$ 1050'], match: 'equals', label: '主控台印出三本書的價格與「合計：NT$ 1050」' },
      { check: 'types', accepts: "import { total } from './cart';\nconst sum: number = total([{ price: 100 }, { price: 250 }]);", label: '另一個模組可以從 `./cart` 匯入 `total`' },
      { check: 'types', rejects: "import { total } from './cart';\ntotal([{ price: '100' }]);", code: 2322, label: '把 `price` 是字串的資料交給 `total`，編譯器擋下（`TS2322`）' },
    ],
    variants: [
      {
        title: '換一份書單',
        fixed: { modules: { 'books.ts': BOOKS_TS([['星空觀察手冊', 360], ['島嶼植物圖鑑', 480]]) } },
        steps: [{ check: 'console', lines: ['星空觀察手冊：NT$ 360', '島嶼植物圖鑑：NT$ 480', '合計：NT$ 840'], match: 'equals', label: '主控台印出兩本書的價格與「合計：NT$ 840」' }],
      },
    ],
    mistakes: [
      {
        files: {
          modules: {
            'format.ts': FORMAT_NAMED,
            'cart.ts': fixCart('export default '),
            'main.ts': fixMain(NAMED_FORMAT_IMPORT, CART_IMPORT, './books'),
          },
        },
        why: '替 `total` 加上的是 `export default`，main.ts 卻用大括號匯入 `{ total }`：這是同一種錯誤反過來，編譯器回報 `TS2614`，執行時 `total` 也拿不到。預設匯出配不寫大括號的匯入，具名匯出配大括號，兩邊要對得上。',
      },
      {
        files: {
          modules: {
            'format.ts': FORMAT_NAMED,
            'cart.ts': fixCart(''),
            'main.ts': lines(
              NAMED_FORMAT_IMPORT,
              "import { books } from './books';",
              '',
              'function total(items: { price: number }[]): number {',
              '  return items.reduce((sum, item) => sum + item.price, 0);',
              '}',
              '',
              'for (const book of books) {',
              "  console.log(book.title + '：' + formatPrice(book.price));",
              '}',
              "console.log('合計：' + formatPrice(total(books)));",
            ),
          },
        },
        why: '為了讓 `TS2459` 消失，把 `total` 複製一份到 main.ts、拿掉匯入：主控台的結果對了，專案裡卻有兩份 `total`，以後只改了其中一份就會不一致，cart.ts 的那份也沒有人能用。缺了匯出，就回到宣告它的模組補上 `export`。',
      },
    ],
  },
  {
    id: 'fe04-x-range', title: '版本範圍允許哪些版本',
    statement: 'index.html、version.ts、cases.ts、main.ts 都不能改，只改 range.ts。請寫出 `allowedBy(range, version)`：`range` 允許 `version` 時回傳 `true`。規則照這一課的寫法：`^1.4.2` 允許主版本相同、而且不低於 1.4.2 的版本；`~1.4.2` 允許主版本與次版本都相同、而且不低於 1.4.2 的版本；沒有符號的 `1.4.2` 只允許 1.4.2 本身。版本都是三段整數；範圍的基準版本（例如 `^1.4.2` 的 1.4.2）主版本都在 1 以上。可以使用 version.ts 匯出的 `parseVersion` 與 `compareVersions`。檢查看：所有模組都沒有型別錯誤；主控台的八行（例如「^1.4.2 允許 1.10.0」）；`allowedBy` 收兩個字串、回傳 `boolean`。答案還會換兩份 cases.ts 再檢查。',
    hints: [
      '先看 `range` 的第一個字：`range.startsWith(\'^\')`、`range.startsWith(\'~\')`；`range.slice(1)` 是拿掉符號之後的基準版本。',
      '用 `parseVersion` 比較主版本（`~` 還要比次版本），用 `compareVersions(version, base) >= 0` 確認不低於基準。不要直接用 `>=` 比較兩個字串：「1.10.0」當成文字比「1.4.2」小。',
      '沒有符號時，`compareVersions(version, range) === 0` 才允許。',
    ],
    explanation: '三種寫法都是「下限加上不能變的部分」：下限都是基準版本，用 `compareVersions` 一段一段比數字；`^` 鎖住主版本，`~` 鎖住主版本與次版本，固定版本則三段都鎖住。版本號要先拆成數字再比，當成文字比較時「1.10.0」會排在「1.4.2」前面。把 `^` 與 `~` 寫成兩個分支、或先算出上限（`^1.4.2` 是低於 2.0.0、`~1.4.2` 是低於 1.5.0）再比較，也一樣正確。這是 package.json 的範圍最常見的三種；真實的規則還有主版本 0 與預先發行版本的特例，這一課沒有用到。',
    fixed: {
      html: RANGE_HTML,
      modules: { 'version.ts': VERSION_TS, 'cases.ts': casesOf(RANGE_CASES), 'main.ts': RANGE_MAIN_TS },
    },
    starter: { modules: { 'range.ts': RANGE_STARTER } },
    solution: { modules: { 'range.ts': RANGE_SOLUTION } },
    steps: [
      { check: 'types', clean: true, label: '所有模組都沒有型別錯誤' },
      { check: 'console', lines: linesOf(RANGE_CASES), match: 'equals', label: '主控台的八行都判斷正確（`^`、`~` 與固定版本，包括 1.10.0）' },
      { check: 'types', accepts: "import { allowedBy } from './range';\nconst ok: boolean = allowedBy('~2.1.0', '2.1.7');", label: '另一個模組可以匯入 `allowedBy`，結果放進 `boolean` 變數' },
      { check: 'types', rejects: "import { allowedBy } from './range';\nallowedBy('^1.0.0', 2);", code: 2345, label: '把數字 `2` 當作版本交給 `allowedBy`，編譯器擋下（`TS2345`）' },
    ],
    variants: [
      { title: '另一組範圍：~2.3.0、^2.3.0 與兩位數的修補版本', fixed: { modules: { 'cases.ts': casesOf(RANGE_VARIANT_A) } }, steps: [{ check: 'console', lines: linesOf(RANGE_VARIANT_A), match: 'equals', label: '八行都判斷正確' }] },
      { title: '另一組範圍：^10.2.0、~1.20.3 與 ^1.0.0', fixed: { modules: { 'cases.ts': casesOf(RANGE_VARIANT_B) } }, steps: [{ check: 'console', lines: linesOf(RANGE_VARIANT_B), match: 'equals', label: '八行都判斷正確' }] },
    ],
    mistakes: [
      {
        files: {
          modules: {
            'range.ts': rangeTs(
              "  if (range.startsWith('^') || range.startsWith('~')) {",
              '    const base = range.slice(1);',
              '    const want = parseVersion(base);',
              '    const have = parseVersion(version);',
              '    if (have.major !== want.major) return false;',
              "    if (range.startsWith('~') && have.minor !== want.minor) return false;",
              '    return version >= base;',
              '  }',
              '  return compareVersions(version, range) === 0;',
            ),
          },
        },
        why: '下限用 `version >= base` 直接比較字串：字串是一個字一個字比的，「1.10.0」的第三個字 `1` 比「1.4.2」的 `4` 小，所以 `^1.4.2` 被判斷成不允許 1.10.0。版本號要拆成數字，一段一段比。',
      },
      {
        files: {
          modules: {
            'range.ts': rangeTs(
              "  if (range.startsWith('^') || range.startsWith('~')) {",
              '    const base = range.slice(1);',
              '    const want = parseVersion(base);',
              '    const have = parseVersion(version);',
              '    if (have.major !== want.major || have.minor !== want.minor) return false;',
              '    return compareVersions(version, base) >= 0;',
              '  }',
              '  return compareVersions(version, range) === 0;',
            ),
          },
        },
        why: '把 `^` 也當成「次版本不能變」：這是 `~` 的規則。`^1.4.2` 允許 1.9.0 這類新增功能的版本，只有主版本不能變；寫錯之後，用 `^` 的套件就收不到次版本的更新。',
      },
      {
        files: {
          modules: {
            'range.ts': rangeTs(
              "  if (range.startsWith('^') || range.startsWith('~')) {",
              '    const want = parseVersion(range.slice(1));',
              '    const have = parseVersion(version);',
              "    if (range.startsWith('~')) return have.major === want.major && have.minor === want.minor;",
              '    return have.major === want.major;',
              '  }',
              '  return version === range;',
            ),
          },
        },
        why: '只比較不能變的部分，忘了下限：`^1.4.2` 也允許了 1.4.1，`~1.4.2` 也允許了 1.4.0。範圍的意思是「至少是這個版本，而且這幾段不變」，兩個條件都要成立。',
      },
    ],
  },
  {
    id: 'fe04-x-graph', title: '從進入點排出打包順序',
    statement: 'index.html、graph.ts、main.ts 都不能改，只改 bundle.ts。graph.ts 用資料描述一個專案的相依圖：每個模組匯入哪些模組，依 `import` 的順序列出。請寫出 `buildOrder(graph, entry)`，回傳 `{ order, unused }`。`order` 是打包工具會放進輸出的模組，依相依順序排列：從 `entry` 出發，一個模組要等它匯入的每個模組（依 `graph` 裡列出的順序）都放好之後才放進去，每個模組只放一次。`unused` 是 `graph` 裡沒有放進 `order` 的模組，依它們在 `graph` 裡出現的順序。圖裡沒有循環匯入。檢查看：所有模組都沒有型別錯誤；主控台的兩行（「打包順序：…」與「沒有用到：…」）；`buildOrder` 結果裡的 `order` 與 `unused` 是字串陣列。答案還會換兩份 graph.ts 再檢查，其中一份的進入點不叫 main.ts。',
    hints: [
      '在 `buildOrder` 裡寫一個遞迴的輔助函式 `visit(name)`：先對 `graph[name]` 裡的每個模組呼叫 `visit`，最後才把 `name` 放進 `order`。',
      '用一個 `Set` 記下已經拜訪過的模組，`visit` 一開始就檢查：拜訪過就直接 `return`。cart.ts 被兩個模組匯入，只能放一次。',
      '「沒有用到」不是「沒有人匯入」：old-banner.ts 匯入了 banner-style.ts，但兩個都走不到。用 `Object.keys(graph).filter(…)` 找出不在 `order` 裡的模組。',
    ],
    explanation: '這就是深度優先走訪的後序：先處理一個模組的所有相依，再處理它自己，所以被依賴的一定排在前面，和「一個模組只執行一次」那一頁主控台的執行順序是同一個規則。`seen` 讓共用的模組（cart.ts）只出現一次，也讓走訪在有循環時不會停不下來。沒有用到的模組是「從進入點走不到的」，不是「沒有人匯入的」：只被沒用到的模組匯入的 banner-style.ts 也一樣沒用到。用陣列的 `includes` 代替 `Set`、或用自己管理的堆疊代替遞迴，結果相同也都正確。',
    fixed: { html: GRAPH_HTML, modules: { 'graph.ts': SHOP_GRAPH, 'main.ts': GRAPH_MAIN_TS } },
    starter: { modules: { 'bundle.ts': BUNDLE_STARTER } },
    solution: { modules: { 'bundle.ts': BUNDLE_SOLUTION } },
    steps: [
      { check: 'types', clean: true, label: '所有模組都沒有型別錯誤' },
      { check: 'console', lines: ['打包順序：cart.ts → format.ts → catalog.ts → badge.ts → main.ts', '沒有用到：old-banner.ts、banner-style.ts'], match: 'equals', label: '主控台印出打包順序與兩個沒有用到的模組' },
      { check: 'types', accepts: "import { buildOrder } from './bundle';\nconst plan = buildOrder({ 'a.ts': ['b.ts'], 'b.ts': [] }, 'a.ts');\nconst first: string = plan.order[0];\nconst rest: string[] = plan.unused;", label: '另一個模組可以匯入 `buildOrder`，`order` 與 `unused` 是字串陣列' },
      { check: 'types', rejects: "import { buildOrder } from './bundle';\nconst order: number[] = buildOrder({ 'a.ts': [] }, 'a.ts').order;", code: 2322, label: '把 `order` 當成數字陣列使用，編譯器擋下（`TS2322`）' },
    ],
    variants: [
      {
        title: '另一張相依圖：有一個模組被兩條路徑匯入',
        fixed: {
          modules: {
            'graph.ts': GRAPH_TS('main.ts', [
              ['main.ts', ['router.ts', 'theme.ts']],
              ['router.ts', ['pages.ts', 'theme.ts']],
              ['pages.ts', ['api.ts']],
              ['theme.ts', ['colors.ts']],
              ['colors.ts', []],
              ['api.ts', []],
              ['debug.ts', ['api.ts']],
            ]),
          },
        },
        steps: [{ check: 'console', lines: ['打包順序：api.ts → pages.ts → colors.ts → theme.ts → router.ts → main.ts', '沒有用到：debug.ts'], match: 'equals', label: '打包順序與沒有用到的模組都正確' }],
      },
      {
        title: '進入點是 app.ts，每個模組都用到',
        fixed: {
          modules: {
            'graph.ts': GRAPH_TS('app.ts', [
              ['app.ts', ['store.ts', 'view.ts']],
              ['view.ts', ['store.ts', 'format.ts']],
              ['store.ts', []],
              ['format.ts', []],
            ]),
          },
        },
        steps: [{ check: 'console', lines: ['打包順序：store.ts → format.ts → view.ts → app.ts', '沒有用到：（沒有）'], match: 'equals', label: '打包順序正確，而且沒有多列任何模組' }],
      },
    ],
    mistakes: [
      {
        files: {
          modules: {
            'bundle.ts': bundleWith([
              '    for (const dep of graph[name]) {',
              '      visit(dep);',
              '    }',
              '    seen.add(name);',
              '    order.push(name);',
            ], '  const unused = Object.keys(graph).filter(name => !seen.has(name));'),
          },
        },
        why: '記下了拜訪過的模組，卻沒有在 `visit` 一開始檢查：cart.ts 被 catalog.ts 與 badge.ts 各匯入一次，就在 `order` 裡出現兩次。打包工具輸出的每個模組只有一份，所以拜訪過的要直接跳過。',
      },
      {
        files: {
          modules: {
            'bundle.ts': bundleWith([
              '    if (seen.has(name)) return;',
              '    seen.add(name);',
              '    order.push(name);',
              '    for (const dep of graph[name]) {',
              '      visit(dep);',
              '    }',
            ], '  const unused = Object.keys(graph).filter(name => !seen.has(name));'),
          },
        },
        why: '先把模組放進 `order` 才走它的相依：main.ts 排在最前面，cart.ts 反而在後面。輸出的程式從上往下執行，被依賴的模組必須先準備好，所以要先走完相依，再放自己。',
      },
      {
        files: {
          modules: {
            'bundle.ts': bundleWith([
              '    if (seen.has(name)) return;',
              '    seen.add(name);',
              '    for (const dep of graph[name]) {',
              '      visit(dep);',
              '    }',
              '    order.push(name);',
            ], '  const imported = Object.values(graph).flat();\n  const unused = Object.keys(graph).filter(name => name !== entry && !imported.includes(name));'),
          },
        },
        why: '把「沒有用到」當成「沒有人匯入」：old-banner.ts 被列出來了，banner-style.ts 卻沒有，因為 old-banner.ts 匯入了它。可是 old-banner.ts 本身走不到，它匯入的模組也一樣用不到。要看的是從進入點走不走得到。',
      },
    ],
  },
];

export const FE04: LessonContent = {
  lessonId: 'FE04',
  motivation: '把越寫越長的指令稿拆成各司其職的模組，用 `import` 與 `export` 寫明誰依賴誰；看懂 package.json 與鎖定檔怎麼讓每台電腦裝到同一批套件，以及建置工具怎麼把原始碼打包、壓縮、加上內容雜湊，變成可以部署的檔案。',
  sections: [
    {
      id: 'fe04-why', title: '為什麼要拆成模組',
      blocks: [
        { type: 'p', text: '網頁基礎島的頁面只有一個 script.js。程式一長，大家就會把它拆成好幾個檔案，再用好幾個 `<script>` 依序載入。但傳統的指令稿共用同一個全域範圍（global scope）：cart.js 和 reviews.js 都宣告了 `function format`，後載入的那個會默默蓋掉前一個；兩個檔案都在最上層寫 `const total`，第二個檔案直接出錯，整份都不執行。誰需要誰也沒有寫在任何地方，只能靠 `<script>` 的先後順序維持；而且每個檔案不管用不用得到，一開始就全部下載、全部執行。' },
        { type: 'p', text: 'ES 模組（ES modules）是 JavaScript 語言本身的解法。每個檔案是一個模組（module），有自己的範圍：最上層宣告的名稱只屬於這個檔案。要給別人用的，用 `export` 匯出；要用別人的，在檔案最上面用 `import` 匯入。打開一個檔案，第一眼就看得到它依賴哪些模組。TypeScript 用的是同一套語法。' },
        { type: 'p', text: '這一課的頁面和 Vite 這類工具建立的專案一樣：index.html 用 `<script type="module" src="main.ts"></script>` 指定一個進入點（entry），其他模組都由 main.ts 一路匯入。瀏覽器從來不執行 .ts 檔：開發伺服器或建置工具先把每個模組轉譯成 JavaScript，瀏覽器拿到的是轉譯後的結果。預覽也一樣，編譯器先把所有模組放在一起檢查型別，再一個一個轉譯。' },
        { type: 'example', id: 'fe04-split' },
        { type: 'p', text: '這一頁拆成三個檔案，各負責一件事：cart.ts 計算購物車，format.ts 把數字寫成價格，main.ts 把它們接到頁面上。讀 main.ts 的前兩行，就知道它用到哪兩個模組、各用了什麼。cart.ts 裡的 `lineTotal` 沒有 `export`，是 cart.ts 自己的輔助函式。「這個頁面在瀏覽器裡的事實」最後兩項是兩個試驗：從別的模組匯入 `lineTotal`、直接使用 format.ts 的 `CURRENCY`，都被編譯器擋下。模組最上層的名稱不會變成全域變數，沒有匯出就只有自己看得到。' },
        { type: 'callout', tone: 'tip', title: '模組頁面看得到 DOM 的型別', text: 'FE02、FE03 的 script.ts 沒有 DOM 的型別，畫面要交給 index.html 裡的一小段指令稿。這一課的模組和真實專案一樣連同 DOM 的型別一起檢查，所以 main.ts 可以直接使用 `document`。`document.querySelector(\'#total\')!` 的 `!` 告訴編譯器這個元素一定存在：FE02 提醒過它只是讓編譯器不再檢查，這裡可以用，是因為 index.html 裡確實寫了 `#total`。' },
      ],
    },
    {
      id: 'fe04-syntax', title: '匯出與匯入的寫法',
      blocks: [
        { type: 'p', text: '匯出有兩種。具名匯出（named export）把 `export` 寫在宣告前面，一個檔案可以有很多個，匯入的人用大括號寫出同一個名字。預設匯出（default export）寫成 `export default`，一個檔案最多一個，匯入的人不寫大括號，名字自己取。' },
        { type: 'table', head: ['寫法', '例子', '說明'], rows: [
          ['具名匯出', '`export function total(…)`、`export const FREE_FROM = 1000;`', '名字由匯出的人決定，一個檔案可以有很多個'],
          ['具名匯入', '`import { total } from \'./cart\';`', '大括號裡的名字要和匯出的一模一樣'],
          ['匯入時改名', '`import { total as cartTotal } from \'./cart\';`', '兩個模組都匯出 `total` 時，在匯入的地方換個名字'],
          ['預設匯出', '`export default function formatPrice(…)`', '一個檔案最多一個'],
          ['預設匯入', '`import formatPrice from \'./money\';`', '沒有大括號，名字由匯入的人取'],
          ['整個模組', '`import * as shipping from \'./shipping\';`', '所有具名匯出成為一個物件的屬性，例如 `shipping.feeFor(…)`'],
          ['只是型別', '`import { total, type CartItem } from \'./cart\';`', '`type` 標明它只是型別，轉譯時整個拿掉'],
        ] },
        { type: 'example', id: 'fe04-forms' },
        { type: 'p', text: '主控台的四行用到了四種匯入。money.ts 的預設匯出在 main.ts 叫 `formatPrice`，試驗裡另一個模組叫它 `price` 也可以；但 money.ts 沒有名叫 `formatPrice` 的具名匯出，用大括號匯入就被擋下（`TS2614`），訊息還會建議你改用預設匯入。cart.ts 與 orders.ts 都匯出 `total`，兩個都不改名就匯入，同一個檔案裡就有兩個 `total`（`TS2300`）。`import * as shipping` 則讓 `shipping.FREE_FROM` 一看就知道來自哪個模組。' },
        { type: 'p', text: '匯入一個模組沒有匯出的名稱，會怎樣？下一頁的 main.ts 犯了兩個常見的錯：匯入 cart.ts 沒有匯出的 `lineTotal`，還把 `formatPrice` 拼成 `formatPric`。' },
        { type: 'example', id: 'fe04-missing' },
        { type: 'p', text: '診斷清單有兩項。第 1 行 `TS2459`：`Module \'"./cart"\' declares \'lineTotal\' locally, but it is not exported.`，cart.ts 確實宣告了 `lineTotal`，只是沒有匯出。第 2 行 `TS2724`：`\'"./format"\' has no exported member named \'formatPric\'. Did you mean \'formatPrice\'?`，編譯器找到了拼法相近的匯出。如果名字在那個模組裡根本不存在，則是 `TS2305`，例如 `Module \'"./cart"\' has no exported member \'discount\'.`。' },
        { type: 'p', text: '這一頁沒有畫完：`#total` 停在「計算中…」，主控台有一個未捕捉的錯誤，指向 main.ts 第 9 行用到 `lineTotal` 的地方（訊息裡的名稱是轉譯後的程式用的，看行號就好）。真實的瀏覽器停得更早：瀏覽器直接載入的模組，匯入不存在的名稱是載入時的錯誤，所有模組都不會執行；打包工具也多半在建置時就回報這個錯誤。' },
        { type: 'callout', tone: 'warning', title: '錯誤出現在匯入的地方，該改的常常是另一個檔案', text: '忘了 `export` 時，cart.ts 自己沒有任何錯誤，紅字出現在匯入它的 main.ts。這時不要在 main.ts 裡把函式再寫一份，也不要把它改成全域變數：回到 cart.ts，在宣告前面加上 `export`。' },
      ],
    },
    {
      id: 'fe04-rules', title: '容易絆倒人的模組規則',
      blocks: [
        { type: 'p', text: '路徑：相對路徑以 `./`（同一個資料夾）或 `../`（上一層）開頭。少了 `./`，`\'cart\'` 會被當成套件的名稱，到安裝的套件裡去找，編譯器回報 `TS2307`：`Cannot find module \'cart\' or its corresponding type declarations.`。副檔名：在用打包工具的專案裡（例如 Vite 建立的專案），`./cart` 與 `./cart.ts` 通常都找得到；不經過建置工具、由瀏覽器直接載入的模組，則要寫出瀏覽器拿得到的完整檔名，例如 `./cart.js`。這一課的頁面沒有資料夾，模組都放在同一層。' },
        { type: 'p', text: '只執行一次：不管被多少個模組匯入，一個模組只執行一次，每個匯入它的模組拿到同一份匯出，模組裡的變數也只有一份。而且被匯入的模組先執行完，匯入它的模組才接著執行。' },
        { type: 'example', id: 'fe04-once' },
        { type: 'p', text: '進入點是 main.ts，主控台卻是 cart.ts 先開始：main.ts 匯入 catalog.ts，catalog.ts 又匯入 cart.ts，所以 cart.ts 先執行，然後才是 catalog.ts。輪到 badge.ts 時，它也匯入 cart.ts，但 cart.ts 已經執行過，不會再來一次。`#badge` 顯示 2：catalog.ts 放進去的兩本書，badge.ts 讀到的是同一個 `items`。試驗也確認 `items` 沒有匯出，別的模組只能透過 `add` 與 `count` 使用它。' },
        { type: 'p', text: '循環匯入：a.ts 匯入 b.ts、b.ts 又匯入 a.ts 時，總有一個會在另一個還沒執行完時就開始執行，用到還沒準備好的值就會出錯；遇到時，把兩邊共用的部分抽成第三個模組。' },
        { type: 'p', text: '預設還是具名：預設匯出讓匯入的人自己取名，一個檔案只有一個主角時寫起來簡短，有些框架也規定某些檔案要用預設匯出。具名匯出的名字由匯出的人決定，整個專案都用同一個名字，搜尋與編輯器的自動匯入比較可靠，拼錯時編譯器還會建議正確的名字（`TS2724`）。所以不少團隊偏好具名匯出，但這是取捨，不是規則：重要的是同一個專案用一致的慣例。' },
        { type: 'callout', tone: 'warning', title: '少了 ./ 就成了套件名稱', text: '`import { total } from \'cart\'` 的意思不是「同一個資料夾的 cart.ts」，而是「名叫 cart 的套件」。編譯器回報 `TS2307`，執行時找不到模組，整頁都不會動。自己寫的模組一律用 `./` 或 `../` 開頭。' },
        { type: 'p', text: '你在舊專案或一些設定檔裡還會看到 `require()` 與 `module.exports`，那是 Node.js 早期的模組系統 CommonJS；新的前端程式都用 ES 模組。' },
      ],
    },
    {
      id: 'fe04-packages', title: '套件管理：package.json 與鎖定檔',
      blocks: [
        { type: 'p', text: '自己寫的程式拆成模組；別人寫好、可以重複使用的程式，則以套件（package）的形式發布在套件登錄處（registry）。套件管理（package management）工具負責下載與安裝套件，常見的有 npm、pnpm 和 yarn，做的事大同小異。專案的 package.json 寫著需要哪些套件，安裝好的檔案放在 `node_modules` 資料夾；這個資料夾不提交到版本控制，需要時再裝一次就好。這一課的頁面不能安裝套件，模組之間只能互相匯入，接下來幾課用的 React 是預先準備好的。' },
        { type: 'table', head: ['package.json 的欄位', '例子', '放什麼'], rows: [
          ['`dependencies`', '`"island-ui": "^1.4.2"`', '程式執行時要用到、會被打包進網站的套件，例如畫面元件'],
          ['`devDependencies`', '`"island-lint": "~2.0.1"`', '只在開發與建置時用到的工具，例如 TypeScript 編譯器、打包工具、測試工具'],
          ['`scripts`', '`"build": "…"`', '專案常用的指令，例如啟動開發伺服器、正式建置'],
        ] },
        { type: 'p', text: '版本號通常遵循語意化版本（semantic versioning）：`主版本.次版本.修補版本`（major.minor.patch）。修好錯誤，修補版本加一（1.4.2 → 1.4.3）；加了新功能、舊的用法不受影響，次版本加一、修補版本歸零（1.4.3 → 1.5.0）；改了舊的用法、可能讓現有的程式壞掉，主版本加一（1.5.0 → 2.0.0）。package.json 裡寫的通常不是一個版本，而是一個範圍：' },
        { type: 'table', head: ['寫法', '意思', '1.4.1', '1.4.9', '1.9.0', '2.0.0'], rows: [
          ['`^1.4.2`', '主版本相同，而且不低於 1.4.2', '不允許', '允許', '允許', '不允許'],
          ['`~1.4.2`', '主版本與次版本都相同，而且不低於 1.4.2', '不允許', '允許', '不允許', '不允許'],
          ['`1.4.2`', '只有 1.4.2 本身', '不允許', '不允許', '不允許', '不允許'],
        ] },
        { type: 'p', text: '判斷範圍時要比較版本的新舊，而版本號必須一段一段比，每一段都是數字：' },
        { type: 'example', id: 'fe04-versions' },
        { type: 'p', text: '當成文字排序時，1.10.0 排在 1.4.2 前面，因為一個字一個字比，第三個字的 `1` 比 `4` 小；拆成數字一段一段比，10 才大於 4。練習三的頁面也有同一個 version.ts，判斷範圍時可以匯入它。' },
        { type: 'callout', tone: 'note', title: '主版本是 0 的時候', text: '`^` 的完整規則是「最左邊不是 0 的那一段不能變」。主版本是 1 以上時，就是主版本不能變；`^0.4.2` 則只允許 0.4.2 以上的 0.4.x，因為主版本 0 表示套件還在初期開發，次版本的改變就可能改掉舊的用法。這一課的練習只用主版本 1 以上的版本。' },
        { type: 'p', text: '範圍讓你自動拿到修補與新功能，卻也表示今天和下個月安裝，可能裝到不同的版本：你的電腦、同事的電腦和部署的伺服器各裝一套。鎖定檔（lockfile）解決這件事：它記下這次實際安裝的每個套件的確切版本，包括套件自己依賴的套件，例如 npm 的 `package-lock.json`、pnpm 的 `pnpm-lock.yaml`、yarn 的 `yarn.lock`。鎖定檔要和 package.json 一起提交，之後每台電腦照著它安裝，得到的是同一棵套件樹。持續整合與部署時通常用凍結的安裝（例如 `npm ci`、`pnpm install --frozen-lockfile`）：package.json 和鎖定檔對不上時直接失敗，而不是悄悄更新鎖定檔。' },
        { type: 'callout', tone: 'warning', title: '鎖定檔不是可以刪掉的暫存檔', text: '常見的錯誤是把鎖定檔加進 `.gitignore`，或安裝出問題時刪掉它重裝。這樣每台電腦又回到「範圍裡當時最新的版本」，問題可能只在部署的伺服器上出現。要升級套件，用套件管理工具的指令更新，讓鎖定檔跟著改，再把兩個檔案一起提交。' },
      ],
    },
    {
      id: 'fe04-bundle', title: '打包：從進入點走出相依圖',
      blocks: [
        { type: 'p', text: '瀏覽器可以一個一個載入模組，但每個 `import` 都是一個請求，而且要先下載並讀完 main.ts，才知道還需要哪些檔案；模組一多、一層一層深，請求就一波接著一波。打包（bundling）把這件事提前到建置時做：打包工具（bundler）從進入點出發，沿著每個 `import` 找出所有用到的模組，畫成一張相依圖（dependency graph），再把它們寫成少數幾個檔案。「一個模組只執行一次」那一頁的相依圖是這樣：' },
        { type: 'table', head: ['模組', '匯入了', '被誰匯入', '輸出的順序'], rows: [
          ['`main.ts`（進入點）', '`catalog.ts`、`badge.ts`', '沒有', '4'],
          ['`catalog.ts`', '`cart.ts`', '`main.ts`', '2'],
          ['`badge.ts`', '`cart.ts`', '`main.ts`', '3'],
          ['`cart.ts`', '沒有', '`catalog.ts`、`badge.ts`', '1'],
        ] },
        { type: 'p', text: '被依賴的模組排在前面，和那一頁主控台的執行順序一樣；從進入點走不到的模組，打包工具根本不會放進去。練習四就是把這個順序寫成函式。正式建置時，打包工具通常還會做這幾件事：' },
        { type: 'list', items: [
          '搖樹（tree shaking）：模組匯出了、卻沒有任何模組匯入的函式，確定拿掉不影響程式時就不放進輸出。`import` 與 `export` 只能寫在檔案最上層，打包工具不必執行程式就看得出誰用了什麼，ES 模組因此搖得動。',
          '拆分程式碼（code splitting）：一開始用不到的部分切成另一個檔案，需要時才下載。這個網站就是這樣做的：TypeScript 編譯器只在你第一次執行有 TypeScript 的範例、或按「檢查」時才下載。',
          '壓縮（minify）：拿掉空白與註解、把區域變數換成短名字。`function formatPrice(amount) { return \'NT$ \' + amount; }` 壓縮後大致像 `function f(n){return"NT$ "+n}`。',
          '內容雜湊（content hash）：把由檔案內容算出的雜湊值放進檔名，例如 `app.bedbdf06.js`。',
        ] },
        { type: 'p', text: '內容雜湊是為了快取。網站希望瀏覽器把 JavaScript 與 CSS 檔案存起來，下次不必再下載；又希望一改版，使用者馬上拿到新的檔案。讓檔名跟著內容走，兩件事就都做得到：' },
        { type: 'example', id: 'fe04-hash' },
        { type: 'p', text: '同樣的內容，兩次建置得到同一個檔名；app 的內容只改了一點點，雜湊就整個不同；style 沒改，檔名不變。所以伺服器可以告訴瀏覽器「這種檔名的檔案內容永遠不會變，放心長期快取」，改版時由 index.html（它本身不做長期快取）指向新的檔名，瀏覽器只下載真的變了的檔案。這一頁用的是簡化的雜湊函式，真實的建置工具用的雜湊函式與檔名的寫法各有不同，道理相同。' },
      ],
    },
    {
      id: 'fe04-build', title: '建置流程：開發時與正式版',
      blocks: [
        { type: 'p', text: '同一份原始碼有兩種用法。開發時，開發伺服器（dev server）把重點放在快：存檔後通常只重新處理改過的部分，頁面自動更新，不必手動重新整理就看到結果（快速更新，fast refresh）；它通常還會提供來源對應（source map），讓開發者工具裡的錯誤與中斷點顯示你寫的 .ts 檔與行號，而不是轉譯後的 JavaScript。要部署時，則跑一次正式建置（production build），整個建置流程大致是：' },
        { type: 'table', head: ['步驟', '做什麼', '為什麼'], rows: [
          ['型別檢查', '找出所有模組的型別錯誤', '多數建置工具只轉譯、不檢查型別，常見的做法是在建置指令裡先跑一次檢查，有錯誤就停下'],
          ['轉譯', '把 TypeScript 與 JSX 轉成 JavaScript', '瀏覽器只執行 JavaScript'],
          ['打包與搖樹', '從進入點走出相依圖，寫成少數幾個檔案，拿掉用不到的匯出', '請求更少、檔案更小'],
          ['壓縮', '拿掉空白與註解，換成短名字', '下載得更快'],
          ['內容雜湊', '把雜湊值放進檔名', '可以長期快取，改版時又一定拿到新檔案'],
          ['寫入環境變數', '把 API 位址、功能開關這類設定的值寫進程式', '同一份原始碼可以建置成測試用或正式用的版本'],
        ] },
        { type: 'p', text: '最後一列常讓人意外：前端程式用的環境變數，是在建置時決定的。建置工具把 `API_BASE` 這類變數直接換成它當時的值，寫進輸出的檔案；部署之後才改伺服器上的設定，已經建好的檔案不會跟著變，要重新建置、重新部署。' },
        { type: 'callout', tone: 'warning', title: '不要把秘密放進前端的環境變數', text: '寫進輸出檔案的值會跟著 JavaScript 一起被使用者下載，任何人打開開發者工具都看得到。密碼、私密的 API 金鑰這類秘密只能留在伺服器上，前端的環境變數只放公開也沒關係的設定。' },
        { type: 'p', text: '建置的結果是一個輸出資料夾（例如 `dist`）：一份 index.html，加上幾個檔名帶雜湊的 JavaScript、CSS 與圖片，全都是靜態檔案，放到任何能提供檔案的伺服器上就能用；使用有伺服器端功能的框架（例如之後幾課的 Next.js）時，還會多出框架在伺服器上執行所需的檔案。Vite、webpack、esbuild、Turbopack 都是做這些事的工具，設定方式各不相同，建置流程的步驟大致就是上面這幾項。' },
        { type: 'p', text: '把一個專案整理成模組時，可以照這份清單檢查：' },
        { type: 'list', ordered: true, items: [
          '一個檔案一個責任：資料、計算、格式、畫面分開，檔名說得出它做什麼（cart.ts、format.ts、main.ts）。',
          '只匯出別人需要的名稱，輔助函式與內部的資料留在模組裡。',
          '依賴寫在檔案最上面的 `import`，不用全域變數在檔案之間傳東西。',
          '計算的模組不碰 DOM，由進入點把結果接到頁面上，計算的部分才能在別處重複使用與測試。',
          '自己的模組用 `./` 開頭的相對路徑；避免循環匯入，共用的部分抽成另一個模組。',
          '預設匯出或具名匯出，團隊選一種慣例並保持一致。',
          '第三方的程式用套件管理工具安裝，package.json 與鎖定檔一起提交。',
        ] },
      ],
    },
  ],
  examples: [],
  exercises: [],
  quiz: [
    {
      id: 'fe04-q1', prompt: 'cart.ts 裡寫了 `function lineTotal(item: CartItem): number { … }`，前面沒有 `export`。main.ts 寫 `import { lineTotal } from \'./cart\';`，會怎樣？',
      options: [
        '可以匯入：同一個專案裡，每個檔案最上層的名稱都是共用的',
        '編譯器回報 `TS2459`：cart.ts 宣告了 `lineTotal`，但沒有匯出，別的模組用不到它',
        '可以匯入，只是 `lineTotal` 的型別會變成 `any`',
        '編譯器自動替 `lineTotal` 加上 `export`，只顯示一個提醒',
      ],
      answer: 1,
      explanation: '每個模組有自己的範圍，最上層的名稱沒有 `export` 就只屬於那個檔案，所以匯入它是 `TS2459`：編譯器指出 cart.ts 在自己裡面宣告了它，卻沒有匯出。「最上層的名稱共用」是傳統指令稿的問題，模組正好解決了它；編譯器不會把它變成 `any` 放行，也不會替你改 cart.ts，要自己在宣告前面加上 `export`。',
    },
    {
      id: 'fe04-q2', prompt: 'format.ts 與 main.ts 如下。main.ts 的 `import` 那一行有什麼問題？',
      code: { language: 'TypeScript', text: "// format.ts\nexport function formatPrice(amount: number): string {\n  return 'NT$ ' + amount;\n}\n\n// main.ts\nimport formatPrice from './format';\nconsole.log(formatPrice(320));" },
      options: [
        '路徑少了副檔名，要寫成 `./format.ts` 才找得到',
        '沒有問題：預設匯入的名字可以自己取',
        '要寫成 `import * as formatPrice from \'./format\';`，才能把函式整個匯入',
        'format.ts 只有具名匯出、沒有預設匯出：要寫成 `import { formatPrice } from \'./format\';`，或讓 format.ts 改用 `export default`',
      ],
      answer: 3,
      explanation: '不寫大括號的 `import formatPrice` 是預設匯入，要求 format.ts 有 `export default`；它只有具名匯出，所以編譯器回報 `TS2613`，並建議改用具名匯入。預設匯入的名字確實可以自取，前提是對方真的有預設匯出。在用打包工具的專案裡，`./format` 不寫副檔名也找得到；`import * as` 得到的是裝著所有匯出的物件，不能直接當函式呼叫。',
    },
    {
      id: 'fe04-q3', prompt: 'cart.ts 被 catalog.ts、badge.ts、main.ts 三個模組匯入。cart.ts 最上層有一行 `console.log(\'cart.ts 開始執行\')`，還有一個沒有匯出的陣列 `items`。頁面載入後會怎樣？',
      options: [
        '「cart.ts 開始執行」只印一次；三個模組用的是同一份 cart.ts，`items` 也只有一個',
        '印三次：每個匯入它的模組各執行一次，各有自己的 `items`',
        '印三次，但三個模組共用同一個 `items`',
        '要看匯入的寫法：具名匯入執行一次，`import * as` 會再執行一次',
      ],
      answer: 0,
      explanation: '一個模組不管被匯入幾次都只執行一次，每個匯入它的模組拿到同一份匯出，模組裡的變數也只有一份，所以 catalog.ts 放進去的書，badge.ts 讀得到。它不會因為每次匯入而重新執行，也就不會印三次、不會有三份 `items`；匯入的寫法只決定名稱怎麼取，不會讓模組多執行一次。',
    },
    {
      id: 'fe04-q4', prompt: 'package.json 的 `dependencies` 寫著 `"island-ui": "^1.4.2"`，專案還沒有鎖定檔。第一次安裝時，下面哪一個版本可以被裝上？',
      options: ['`2.0.0`', '`1.4.1`', '`1.10.0`', '`1.3.9`'],
      answer: 2,
      explanation: '`^1.4.2` 允許主版本相同、而且不低於 1.4.2 的版本，也就是 1.4.2 以上、低於 2.0.0。`1.10.0` 的主版本是 1，次版本 10 大於 4，一段一段比數字時比 1.4.2 新，所以在範圍裡；當成文字比，它看起來反而比較小。`2.0.0` 換了主版本，可能改掉舊的用法，不在範圍裡；`1.4.1` 和 `1.3.9` 都比 1.4.2 舊。',
    },
    {
      id: 'fe04-q5', prompt: '團隊的 package.json 寫著 `"island-ui": "^1.4.2"`，提交的鎖定檔記著 island-ui 1.6.0。之後登錄處發布了 1.7.0。新同事取得專案，用照著鎖定檔安裝的指令（例如 `npm ci`）安裝，會得到哪個版本？',
      options: [
        '1.7.0：`^` 永遠拿範圍裡最新的版本',
        '1.4.2：package.json 寫的就是這個數字',
        '1.6.0：鎖定檔記下的確切版本，每台電腦都一樣',
        '安裝失敗：登錄處已經有比鎖定檔更新的版本',
      ],
      answer: 2,
      explanation: '鎖定檔記下上次實際安裝的確切版本，照著它安裝，每台電腦與部署的伺服器都得到 1.6.0。`^` 只是範圍，沒有鎖定檔時才會從範圍裡挑當時最新的版本；1.4.2 是範圍的下限，不是指定的版本。登錄處有更新的版本不會讓安裝失敗：凍結的安裝失敗，是因為 package.json 與鎖定檔對不上，而不是因為出了新版本。',
    },
    {
      id: 'fe04-q6', prompt: 'format.ts 匯出 `formatPrice`、`formatDate`、`formatWeight` 三個函式，整個專案只有 main.ts 匯入了 `formatPrice`。正式建置時，打包工具通常怎麼處理另外兩個？',
      options: [
        '不放進輸出：這叫搖樹（tree shaking），靜態的 `import` 讓打包工具不必執行程式就知道誰用了什麼',
        '照樣放進去：同一個檔案的程式一定一起打包',
        '切成另一個檔案，使用者用到時才下載',
        '建置失敗：匯出了卻沒有人用是錯誤',
      ],
      answer: 0,
      explanation: '`import` 與 `export` 寫在檔案最上層，打包工具讀原始碼就知道每個匯出有沒有被用到，沒被用到、拿掉也不影響程式的就不放進輸出，這就是搖樹。打包的單位不是整個檔案，所以不會因為同一個檔案就一起放進去；把一部分切成另一個檔案、需要時再下載是拆分程式碼，是另一件事；沒人用的匯出也不是錯誤，只是不會出現在輸出裡。',
    },
    {
      id: 'fe04-q7', prompt: '正式建置的輸出有 `app.bedbdf06.js` 與 `style.d29fbcd1.css`，檔名裡是內容雜湊。這次只改了一行 JavaScript，重新建置之後會怎樣？',
      options: [
        '兩個檔名都換掉，因為每次建置都產生新的雜湊',
        '兩個檔名都不變，使用者要自己清除快取才看得到新版',
        'style 的檔名改變，app 的不變',
        'app 的雜湊改變、style 的不變：使用者的瀏覽器只需要下載新的 app，style 繼續用存起來的那份',
      ],
      answer: 3,
      explanation: '內容雜湊由檔案內容算出：app 的內容改了，雜湊跟著變，檔名不同，瀏覽器就會下載新的檔案；style 的內容沒變，雜湊相同，瀏覽器繼續用快取。雜湊不是每次建置隨機產生的，所以不會兩個都換；檔名會跟著內容改變，使用者也就不必自己清除快取；改的是 JavaScript，變的當然是 app 而不是 style。',
    },
    {
      id: 'fe04-q8', prompt: '一個前端專案在建置時把環境變數 `API_BASE` 的值寫進打包後的 JavaScript。部署之後，才把伺服器上的 `API_BASE` 改成新的位址。使用者打開網站時，頁面用的是哪一個位址？',
      options: [
        '新的位址：瀏覽器每次載入頁面都會讀伺服器的環境變數',
        '舊的位址：值在建置時就寫進檔案了，要重新建置並部署才會換',
        '沒有位址：環境變數只在開發伺服器上有效，正式版讀不到',
        '要看瀏覽器有沒有快取：有快取才用舊的，沒有就用新的',
      ],
      answer: 1,
      explanation: '前端的環境變數在建置時被換成當時的值，寫進輸出的檔案；檔案建好之後就是固定的文字，伺服器上的設定再怎麼改，使用者下載的仍是寫著舊位址的那一份，所以要重新建置。瀏覽器不會去讀伺服器的環境變數；正式版也讀得到這個值，因為它已經在檔案裡；這和快取無關，清除快取之後下載到的也是同一份舊檔案。',
    },
  ],
  webCode: { examples, exercises },
};
