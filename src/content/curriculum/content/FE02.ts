import type { WebExample, WebExercise } from '@/lib/webcode/lesson';
import type { LessonContent } from '../schema';

/*
 * FE02 TypeScript basic types (FE-1, engine stage W11). The first lesson with TypeScript pages: every page's script is
 * script.ts, checked by the real compiler under `strict` (target ES2020, no DOM types) and transpiled to the script.js
 * the page loads. script.ts holds data and logic and prints with console.log; where something appears on the page, a
 * short plain-JavaScript inline script in the fixed index.html calls what script.ts defines.
 *
 * Every compiler message quoted in the text was confirmed by running the file through the installed compiler (and the
 * pages' `types` checks name every diagnostic of the examples with its code and line). Out of scope (later lessons):
 * interfaces and type aliases (FE03, one mention), unions beyond `T | undefined`, generics, classes, enums, modules,
 * tsconfig files, the DOM types. The running product is the made-up 島嶼書店.
 */

const lines = (...text: string[]) => text.join('\n');

/** The page loads the compiled file, as a real project's page does; an optional inline script puts results on the page. */
const page = (heading: string, body: string[] = [], inline: string[] = []) => lines(
  `<h1>${heading}</h1>`,
  ...body,
  '<script src="script.js"></script>',
  ...(inline.length ? ['<script>', ...inline, '</script>'] : []),
);

// ---- examples ---------------------------------------------------------------------------------------------------

const FIRST_TS = lines(
  'const cart: { title: string; price: number }[] = [',
  "  { title: '海風食譜', price: 320 },",
  "  { title: '島嶼地圖集', price: '450' },",
  '];',
  '',
  'let total = 0;',
  'for (const book of cart) {',
  '  total += book.price;',
  '}',
  "console.log('合計 ' + total);",
);

const ANNOTATE_TS = lines(
  "const storeName: string = '島嶼書店';",
  'const freeShippingFrom: number = 1000;',
  'const prices: number[] = [320, 450, 280];',
  "const featured: { title: string; price: number } = { title: '海風食譜', price: 320 };",
  '',
  'function sum(values: number[]): number {',
  '  let total = 0;',
  '  for (const value of values) {',
  '    total += value;',
  '  }',
  '  return total;',
  '}',
  '',
  'function canShipFree(total: number): boolean {',
  '  return total >= freeShippingFrom;',
  '}',
  '',
  'function announce(message: string): void {',
  "  console.log('【' + storeName + '】' + message);",
  '}',
  '',
  "announce('本週選書：' + featured.title);",
  "announce('三本合計 ' + sum(prices) + ' 元');",
);

const INFER_TS = lines(
  'let stock = 5;',
  "const storeName = '島嶼書店';",
  "const tags = ['新書', '選書'];",
  '',
  'function shippingFee(total: number) {',
  '  return total >= 1000 ? 0 : 60;',
  '}',
  '',
  'stock = stock - 1;',
  "console.log(storeName + '｜庫存 ' + stock + ' 本');",
  "console.log('運費 ' + shippingFee(850) + ' 元｜' + tags.join('、'));",
);

const DIAGNOSTICS_TS = lines(
  'const book: { title: string; price: number; stock: number } = {',
  "  title: '潮間帶圖鑑', price: 280, stock: 2,",
  '};',
  '',
  'function discounted(price: number, percent: number): number {',
  '  return Math.round(price * (100 - percent) / 100);',
  '}',
  '',
  'console.log(book.titel);',
  "console.log(discounted(book.price, '10'));",
  'console.log(discounted(book.price));',
);

const STRICT_TS = lines(
  'const books: { id: number; title: string; stock: number }[] = [',
  "  { id: 101, title: '海風食譜', stock: 4 },",
  "  { id: 102, title: '島嶼地圖集', stock: 0 },",
  '];',
  '',
  'function titleOf(id: number): string {',
  '  const book = books.find(b => b.id === id);',
  '  if (book === undefined) {',
  "    return '查無此書';",
  '  }',
  '  return book.title;',
  '}',
  '',
  'function stockOf(id: number): number {',
  '  return books.find(b => b.id === id)?.stock ?? 0;',
  '}',
  '',
  'function toQuantity(input: unknown): number {',
  "  if (typeof input === 'number') {",
  '    return input;',
  '  }',
  '  return 1;',
  '}',
  '',
  "console.log(titleOf(102) + '／' + titleOf(999));",
  "console.log(stockOf(101) + '／' + stockOf(999));",
  "console.log(toQuantity(3) + '／' + toQuantity('三'));",
);

const ERASED_TS = lines(
  '// 假裝這段文字是伺服器傳來的訂單',
  `const text = '{"title":"島嶼地圖集","price":"四百五十","quantity":2}';`,
  'const order: { title: string; price: number; quantity: number } = JSON.parse(text);',
  '',
  'const total: number = order.price * order.quantity;',
  "console.log(order.title + ' 小計 ' + total);",
  "console.log('price 實際上是 ' + typeof order.price);",
);

const examples: WebExample[] = [
  {
    id: 'fe02-first', title: '同一個錯誤，編譯器先說了',
    description: '購物車的第二本書把價格寫成字串 `\'450\'`。script.ts 寫明了 `price` 是 `number`，編譯器在第 3 行指出錯誤；頁面照樣執行，印出錯誤的合計。',
    files: { html: page('島嶼書店：購物車', ['<p>合計印在主控台。</p>']), ts: FIRST_TS },
    observe: [
      { check: 'types', error: 2322, line: 3, label: '編譯器在第 3 行回報 `TS2322`：`\'450\'` 是字串，不能放進宣告為 `number` 的 `price`' },
      { check: 'console', lines: ['合計 320450'], label: '頁面照樣執行：`320 + \'450\'` 把數字接成字串，主控台印出「合計 320450」' },
    ],
  },
  {
    id: 'fe02-annotate', title: '替變數與函式寫上型別',
    description: '島嶼書店的小計：變數、陣列、物件、函式的參數與回傳值都寫了型別註記。index.html 的第二段指令稿呼叫 `sum` 與 `canShipFree`，把免運的結果放進頁面。',
    files: {
      html: page('島嶼書店', ['<p id="shipping"></p>'], [
        '  // 普通的 JavaScript：呼叫 script.ts 定義的函式，把結果放到頁面上',
        '  const cartTotal = sum(prices);',
        "  document.querySelector('#shipping').textContent = canShipFree(cartTotal)",
        "    ? '這三本合計 ' + cartTotal + ' 元，免運費'",
        "    : '還差 ' + (freeShippingFrom - cartTotal) + ' 元免運費';",
      ]),
      ts: ANNOTATE_TS,
    },
    observe: [
      { check: 'types', clean: true, label: 'script.ts 沒有任何型別錯誤' },
      { check: 'console', lines: ['【島嶼書店】本週選書：海風食譜', '【島嶼書店】三本合計 1050 元'], label: '`announce` 印出兩行：本週選書與三本的合計 1050 元' },
      { check: 'text', selector: '#shipping', text: '這三本合計 1050 元，免運費', label: 'index.html 的指令稿用 `sum` 與 `canShipFree` 算出「這三本合計 1050 元，免運費」' },
      { check: 'types', rejects: "sum(['320']);", code: 2322, label: '把裝著字串 `\'320\'` 的陣列交給 `sum`，編譯器擋下（`TS2322`）：`values` 只收數字陣列' },
      { check: 'types', rejects: 'announce(42);', code: 2345, label: '把數字 `42` 交給 `announce`，編譯器擋下（`TS2345`）：`message` 只收字串' },
    ],
  },
  {
    id: 'fe02-infer', title: '沒寫出來的型別，編譯器推得出來',
    description: '除了 `shippingFee` 的參數，這個檔案沒有任何型別註記。變數的型別從初始值推論，函式的回傳型別從 `return` 的式子推論。',
    files: { html: page('島嶼書店：今日庫存'), ts: INFER_TS },
    observe: [
      { check: 'types', clean: true, label: 'script.ts 沒有任何型別錯誤' },
      { check: 'console', lines: ['島嶼書店｜庫存 4 本', '運費 60 元｜新書、選書'], label: '主控台印出庫存 4 本，以及 850 元的訂單運費 60 元' },
      { check: 'types', rejects: "stock = '四';", code: 2322, label: '`stock` 從初始值 `5` 推論為 `number`：之後把字串 `\'四\'` 放進去會被擋下（`TS2322`）' },
      { check: 'types', rejects: 'const fee: string = shippingFee(500);', code: 2322, label: '`shippingFee` 沒寫回傳型別，編譯器仍推論出 `number`：把結果交給 `string` 變數會被擋下' },
      { check: 'types', accepts: "const name: '島嶼書店' = storeName;", label: '`const` 宣告的 `storeName` 的型別就是 `\'島嶼書店\'` 這一個值（字面型別），可以交給只收這個值的變數' },
    ],
  },
  {
    id: 'fe02-diagnostics', title: '一次三個錯誤',
    description: '同一本書，三行各有一個錯誤：拼錯屬性名稱、傳錯型別的引數、少傳一個引數。三行都照樣執行，印出三個沒有用的結果。',
    files: { html: page('島嶼書店：折扣計算'), ts: DIAGNOSTICS_TS },
    observe: [
      { check: 'types', error: 2551, line: 9, label: '第 9 行 `TS2551`：屬性 `titel` 不存在，編譯器猜你要的是 `title`' },
      { check: 'types', error: 2345, line: 10, label: '第 10 行 `TS2345`：字串 `\'10\'` 不能當作 `percent` 這個 `number` 參數的引數' },
      { check: 'types', error: 2554, line: 11, label: '第 11 行 `TS2554`：`discounted` 要兩個引數，這裡只給了一個' },
      { check: 'console', lines: ['undefined', '252', 'NaN'], label: '頁面照樣執行：三行依序印出 `undefined`、`252`（字串 `\'10\'` 在減法裡剛好被轉成數字）與 `NaN`' },
    ],
  },
  {
    id: 'fe02-strict', title: '找不到的書與還不知道的值',
    description: '`find` 可能找不到書：`titleOf` 用 `if` 先處理 `undefined`，`stockOf` 用 `?.` 與 `??`；`toQuantity` 收一個 `unknown` 的值，用 `typeof` 確認是數字才使用。',
    files: { html: page('島嶼書店：查書'), ts: STRICT_TS },
    observe: [
      { check: 'types', clean: true, label: 'script.ts 沒有任何型別錯誤：每個可能是 `undefined` 或 `unknown` 的值都先處理過' },
      { check: 'console', lines: ['島嶼地圖集／查無此書', '4／0', '3／1'], label: '找得到與找不到的書號都有合理的結果，字串 `\'三\'` 不會被當成數量' },
      { check: 'types', rejects: 'books.find(b => b.id === 101).title;', code: 2532, label: '不檢查就直接讀 `find` 結果的 `.title`，編譯器擋下（`TS2532`）：結果可能是 `undefined`' },
      { check: 'types', rejects: 'function shout(input: unknown): string {\n  return input.toUpperCase();\n}', code: 18046, label: '`unknown` 的值沒有先窄化就呼叫它的方法，編譯器擋下（`TS18046`）' },
      { check: 'types', accepts: "const anything: any = '五本';\nconst count: number = anything;", label: '`any` 關掉檢查：一個 `any` 的字串可以放進 `number` 變數，編譯器什麼都不說' },
    ],
  },
  {
    id: 'fe02-erased', title: '型別乾淨，結果卻是 NaN',
    description: '一份「伺服器傳來」的訂單，價格其實是文字。script.ts 把 `JSON.parse` 的結果註記成 `price: number`，編譯器沒有任何意見，執行結果卻是 `NaN`。',
    files: { html: page('島嶼書店：訂單小計'), ts: ERASED_TS },
    observe: [
      { check: 'types', clean: true, label: 'script.ts 沒有任何型別錯誤' },
      { check: 'console', lines: ['島嶼地圖集 小計 NaN', 'price 實際上是 string'], label: '執行時 `order.price` 其實是字串「四百五十」：小計是 `NaN`' },
      { check: 'types', accepts: 'const price: number = order.price;', label: '編譯器相信註記：`order.price` 在它眼中是 `number`' },
    ],
  },
];

// ---- exercise 1: annotate two functions, then fix the bug the compiler reveals ------------------------------------

const shippingTs = (shipping: string, lineTotal: string, withShipping: string) => lines(
  `const SHIPPING = ${shipping};`,
  '',
  `function ${lineTotal} {`,
  '  return price * quantity;',
  '}',
  '',
  `function ${withShipping} {`,
  '  return total + fee;',
  '}',
  '',
  'const subtotal = lineTotal(320, 2) + lineTotal(450, 1);',
  "console.log('應付 ' + withShipping(subtotal, SHIPPING));",
);

// ---- exercise 2: three diagnostics of different kinds -----------------------------------------------------------

const stockTs = (formatPrice: string, stockNote: string, call: string, shipping: string) => lines(
  'const books: { title: string; price: number; stock: number }[] = [',
  "  { title: '海風食譜', price: 320, stock: 4 },",
  "  { title: '島嶼地圖集', price: 450, stock: 0 },",
  "  { title: '潮間帶圖鑑', price: 280, stock: 2 },",
  '];',
  '',
  `function ${formatPrice} {`,
  "  return 'NT$ ' + amount;",
  '}',
  '',
  `function ${stockNote} {`,
  "  return stock > 0 ? '有庫存' : '補貨中';",
  '}',
  '',
  'for (const book of books) {',
  `  console.log(book.title + '｜' + formatPrice(book.price) + '｜' + ${call});`,
  '}',
  `console.log('運費 ' + formatPrice(${shipping}));`,
);
const STOCK_LINES = ['海風食譜｜NT$ 320｜有庫存', '島嶼地圖集｜NT$ 450｜補貨中', '潮間帶圖鑑｜NT$ 280｜有庫存', '運費 NT$ 60'];

// ---- exercise 3: the undefined from find --------------------------------------------------------------------------

const findTs = (...body: string[]) => lines(
  'const books: { id: number; title: string; price: number }[] = [',
  "  { id: 101, title: '海風食譜', price: 320 },",
  "  { id: 102, title: '島嶼地圖集', price: 450 },",
  "  { id: 103, title: '潮間帶圖鑑', price: 280 },",
  '];',
  '',
  'function findBook(id: number) {',
  '  return books.find(b => b.id === id);',
  '}',
  '',
  'function priceLabel(id: number): string {',
  '  const book = findBook(id);',
  ...body,
  '}',
);
const findHtml = (found: number, missing: number) => page('島嶼書店：查價格', ['<ul>', '  <li id="found"></li>', '  <li id="missing"></li>', '</ul>'], [
  '  // 普通的 JavaScript：用 script.ts 的 priceLabel 查兩個書號',
  `  document.querySelector('#found').textContent = priceLabel(${found});`,
  `  document.querySelector('#missing').textContent = priceLabel(${missing});`,
]);

// ---- exercise 4: replace any in a signature -----------------------------------------------------------------------

const receiptTs = (signature: string) => lines(
  `function receipt(${signature} {`,
  '  let total = shipping;',
  '  for (const item of items) {',
  '    total += item.price * item.quantity;',
  '  }',
  "  return '共 ' + items.length + ' 項，應付 NT$ ' + total;",
  '}',
  '',
  'const cart = [',
  "  { title: '海風食譜', price: 320, quantity: 2 },",
  "  { title: '潮間帶圖鑑', price: 280, quantity: 1 },",
  '];',
  'console.log(receipt(cart, 60));',
);
const ITEM = '{ title: string; price: number; quantity: number }';

const exercises: WebExercise[] = [
  {
    id: 'fe02-x-annotate', title: '加上型別，抓出運費的錯',
    statement: 'index.html 不能改。script.ts 的兩個函式 `lineTotal`、`withShipping` 都沒有型別，現在主控台印出「應付 109060」，正確的金額是 1150（320 × 2 + 450 × 1 + 運費 60）。請替兩個函式的每個參數寫上 `number`，並寫上回傳型別；寫好之後編譯器會指出一個真正的錯誤，把它修好。檢查看四件事：script.ts 沒有型別錯誤；主控台只印出一行「應付 1150」；把字串交給 `lineTotal` 或 `withShipping` 都會被擋下；`withShipping` 的結果是數字，不能交給 `string` 變數。',
    hints: [
      '參數的型別寫在名稱後面，回傳型別寫在右括號後面：`function f(a: number): number`。',
      '寫好型別後，看診斷清單指向哪一行：`SHIPPING` 是用引號寫的，它是字串，不是數字。',
      '把第 1 行改成 `const SHIPPING = 60;`。不要為了讓錯誤消失，把 `fee` 的型別改成 `string`。',
    ],
    explanation: '沒有型別時，`price`、`quantity`、`total`、`fee` 都是隱含的 `any`，strict 模式下這本身就是四個 `TS7006`，而且呼叫時傳什麼都不會被檢查。寫上 `number` 之後，編譯器立刻在最後一行回報 `TS2345`：`SHIPPING` 是字串 `\'60\'`。這正是印出 109060 的原因：`1090 + \'60\'` 把數字接成了字串。修的是資料（`const SHIPPING = 60;`），不是型別；寫成 `Number(SHIPPING)` 再傳也可以。回傳型別 `: number` 寫明了約定，呼叫端拿到的結果也受到檢查。',
    fixed: { html: page('島嶼書店：結帳', ['<p>應付金額印在主控台。</p>']) },
    starter: { ts: shippingTs("'60'", 'lineTotal(price, quantity)', 'withShipping(total, fee)') },
    solution: { ts: shippingTs('60', 'lineTotal(price: number, quantity: number): number', 'withShipping(total: number, fee: number): number') },
    steps: [
      { check: 'types', clean: true, label: 'script.ts 沒有任何型別錯誤' },
      { check: 'console', lines: ['應付 1150'], match: 'equals', label: '主控台只印出一行「應付 1150」' },
      { check: 'types', rejects: "lineTotal('320', 2);", code: 2345, label: '把字串 `\'320\'` 當作價格交給 `lineTotal`，編譯器擋下（`TS2345`）' },
      { check: 'types', rejects: "withShipping(1090, '60');", code: 2345, label: '把字串 `\'60\'` 當作運費交給 `withShipping`，編譯器擋下（`TS2345`）' },
      { check: 'types', rejects: 'const text: string = withShipping(1090, 60);', code: 2322, label: '`withShipping` 的結果是數字：交給 `string` 變數會被擋下（`TS2322`）' },
    ],
    mistakes: [
      {
        files: { ts: shippingTs("'60'", 'lineTotal(price: any, quantity: any): any', 'withShipping(total: any, fee: any): any') },
        why: '每個參數都寫成 `any`：`TS7006` 消失了，但 `any` 的意思是「不要檢查」，運費仍然是字串，主控台仍然印出 109060，把字串傳進去也沒有任何錯誤。寫型別是為了讓編譯器檢查，不是為了讓清單變空。',
      },
      {
        files: { ts: shippingTs("'60'", 'lineTotal(price: number, quantity: number): number', 'withShipping(total: number, fee: string): string') },
        why: '看到 `TS2345` 就把 `fee` 改成 `string`，讓型別遷就錯誤的資料：錯誤消失了，金額仍是 109060，而且以後任何人把字串運費傳進來都不會被擋下。編譯器指出的是資料錯了，該修的是 `SHIPPING`。',
      },
    ],
  },
  {
    id: 'fe02-x-three', title: '修好三種不同的型別錯誤',
    statement: 'index.html 不能改。script.ts 執行起來印出的四行是對的（三本書各一行，最後一行「運費 NT$ 60」），但診斷清單有三個不同代碼的型別錯誤。請一個一個讀懂並修好，修完後印出的內容一個字都不能變。檢查看：script.ts 沒有型別錯誤；主控台印出同樣的四行；`stockNote` 與 `formatPrice` 都只收數字（把字串傳進去會被擋下）；`stockNote` 的結果是字串。',
    hints: [
      '從清單的第一個開始：第 11 行的 `TS7006` 說參數 `stock` 沒有型別。它和什麼比大小？',
      '第 16 行的 `TS2554` 說引數個數不對：`stockNote` 只有一個參數，呼叫時卻多給了一個。第 18 行的 `TS2345` 說 `\'60\'` 是字串。',
      '寫成 `function stockNote(stock: number): string`，刪掉呼叫裡多出來的 `, true`，把 `formatPrice(\'60\')` 改成 `formatPrice(60)`。',
    ],
    explanation: '三個錯誤代表三種問題：`TS7006` 是參數沒有型別（補上 `stock: number`）；`TS2554` 是呼叫的引數個數和函式不合（多出來的 `true` 在執行時被直接忽略，所以印出的內容一樣，但它表示呼叫的人以為函式做了它沒做的事）；`TS2345` 是引數的型別不合（`\'NT$ \' + \'60\'` 剛好印出一樣的文字，換成要計算的函式就會出錯）。三個都改在呼叫或參數本身，`formatPrice` 的型別不動，其他正確的呼叫也就不受影響。',
    fixed: { html: page('島嶼書店：庫存清單', ['<p>清單印在主控台。</p>']) },
    starter: { ts: stockTs('formatPrice(amount: number): string', 'stockNote(stock)', 'stockNote(book.stock, true)', "'60'") },
    solution: { ts: stockTs('formatPrice(amount: number): string', 'stockNote(stock: number): string', 'stockNote(book.stock)', '60') },
    steps: [
      { check: 'types', clean: true, label: 'script.ts 沒有任何型別錯誤' },
      { check: 'console', lines: STOCK_LINES, match: 'equals', label: '主控台印出和原來一模一樣的四行' },
      { check: 'types', rejects: "stockNote('4');", code: 2345, label: '把字串 `\'4\'` 交給 `stockNote`，編譯器擋下（`TS2345`）' },
      { check: 'types', rejects: "formatPrice('60');", code: 2345, label: '把字串 `\'60\'` 交給 `formatPrice`，編譯器擋下（`TS2345`）' },
      { check: 'types', accepts: 'const note: string = stockNote(0);', label: '`stockNote(0)` 的結果可以放進 `string` 變數' },
    ],
    mistakes: [
      {
        files: { ts: stockTs('formatPrice(amount: any): string', 'stockNote(stock: any): string', 'stockNote(book.stock)', "'60'") },
        why: '把 `amount` 和 `stock` 都寫成 `any`，再刪掉多餘的引數：診斷清單空了，印出的內容也一樣，但兩個函式從此什麼都收，把字串傳進去不會被擋下。`any` 沒有修好錯誤，只是把檢查關掉。',
      },
      {
        files: { ts: stockTs('formatPrice(amount: string): string', 'stockNote(stock: number): string', 'stockNote(book.stock)', "'60'") },
        why: '為了讓 `formatPrice(\'60\')` 不再出錯，把 `amount` 改成 `string`：那一行過了，迴圈裡 `formatPrice(book.price)` 這個本來正確的呼叫卻變成新的 `TS2345`。錯的是那一次呼叫傳了字串，不是函式的型別。',
      },
    ],
  },
  {
    id: 'fe02-x-find', title: '找不到書的時候',
    statement: 'index.html 不能改：它用 `priceLabel` 查兩個書號，一個存在、一個不存在，結果放進 `#found` 與 `#missing`。現在的 `priceLabel` 沒有處理 `findBook` 找不到的情況，編譯器回報兩個 `TS18048`，找不到時執行也會出錯。請只改 `priceLabel`：找得到時回傳「書名 NT$ 價格」（例如「島嶼地圖集 NT$ 450」），找不到時回傳「找不到這本書」。不能用 `!`，也不能用 `any`。檢查看：script.ts 沒有型別錯誤；兩個 `li` 的文字；`findBook` 的結果仍然可能是 `undefined`。答案還會用另一組書號再檢查一次。',
    hints: [
      '`findBook` 回傳的型別是「書的物件型別 | undefined」。在讀 `book.title` 之前，先處理 `book` 是 `undefined` 的情況。',
      '`if (book === undefined) { … }` 裡面先 `return` 找不到時的文字；`if` 後面的程式，編譯器就知道 `book` 一定是一本書。',
      "在 `const book = findBook(id);` 後面加上 `if (book === undefined) { return '找不到這本書'; }`。",
    ],
    explanation: '`find` 找不到時回傳 `undefined`，所以 `findBook` 的回傳型別推論為「書 | undefined」。`if (book === undefined)` 先把這個情況處理掉並 `return`，之後編譯器把 `book` 窄化成書的物件型別，讀 `.title` 和 `.price` 都安全。寫成 `if (!book)`、或用條件運算子 `book ? … : \'找不到這本書\'` 也一樣正確。`book!.title` 與 `any` 只讓錯誤從清單上消失，找不到時一樣在執行時出錯；`book?.title` 不會出錯，卻會把 `undefined` 接進文字裡。',
    fixed: { html: findHtml(102, 999) },
    starter: { ts: findTs("  return book.title + ' NT$ ' + book.price;") },
    solution: { ts: findTs('  if (book === undefined) {', "    return '找不到這本書';", '  }', "  return book.title + ' NT$ ' + book.price;") },
    steps: [
      { check: 'types', clean: true, label: 'script.ts 沒有任何型別錯誤' },
      { check: 'text', selector: '#found', text: '島嶼地圖集 NT$ 450', label: '書號 102 找得到：`#found` 是「島嶼地圖集 NT$ 450」' },
      { check: 'text', selector: '#missing', text: '找不到這本書', label: '書號 999 不存在：`#missing` 是「找不到這本書」' },
      { check: 'types', rejects: 'findBook(101).title;', code: 2532, label: '`findBook` 的結果仍可能是 `undefined`：不檢查就讀 `.title` 會被擋下（`TS2532`）' },
      { check: 'types', accepts: 'const label: string = priceLabel(101);', label: '`priceLabel` 的結果是字串' },
    ],
    variants: [
      {
        title: '查另外兩個書號（103 與 0）',
        fixed: { html: findHtml(103, 0) },
        steps: [
          { check: 'text', selector: '#found', text: '潮間帶圖鑑 NT$ 280', label: '書號 103 是「潮間帶圖鑑 NT$ 280」' },
          { check: 'text', selector: '#missing', text: '找不到這本書', label: '書號 0 是「找不到這本書」' },
        ],
      },
    ],
    mistakes: [
      {
        files: { ts: findTs("  return book!.title + ' NT$ ' + book!.price;") },
        why: '`book!` 的 `!` 告訴編譯器「相信我，這裡不是 `undefined`」：診斷消失了，但書號 999 真的找不到，執行時讀 `undefined` 的 `title` 照樣出錯，`#missing` 什麼都沒有。',
      },
      {
        files: { ts: findTs("  return book?.title + ' NT$ ' + book?.price;") },
        why: '只加上 `?.`：編譯器不再抱怨，執行也不會出錯，但找不到時 `book?.title` 是 `undefined`，接成字串後頁面顯示「undefined NT$ undefined」。`?.` 只是讓讀取不出錯，找不到時該顯示什麼，仍然要自己處理。',
      },
      {
        files: { ts: findTs('  const found: any = book;', "  return found.title + ' NT$ ' + found.price;") },
        why: '把結果放進 `any` 變數再讀：`any` 關掉了檢查，所以沒有診斷，但值還是 `undefined`，書號 999 在執行時出錯。',
      },
    ],
  },
  {
    id: 'fe02-x-signature', title: '把 any 換成真正的型別',
    statement: 'index.html 不能改。`receipt` 收一個購物車陣列與運費，回傳一行收據文字；`shipping` 已經有型別，`items` 與回傳型別卻是 `any`。請把兩個 `any` 換成真正的型別：`items` 是物件的陣列，每個物件有 `title`（文字）、`price`（數字）、`quantity`（數字）；回傳的是文字。印出的收據不能變。檢查看：script.ts 沒有型別錯誤；主控台印出「共 2 項，應付 NT$ 980」；兩種正確的用法被接受（把 `cart` 交給它並把結果放進 `string` 變數；空的購物車加上運費 0）；兩種錯誤的用法被擋下（價格寫成字串的商品；把結果當成數字放進 `number` 變數）。',
    hints: [
      '物件型別寫在大括號裡，屬性之間用分號：`{ title: string; … }`；後面加上 `[]` 就是「這種物件的陣列」。',
      '回傳型別寫在參數的右括號後面。`\'共 \' + … + total` 是什麼型別？',
      `把簽名寫成 \`function receipt(items: ${ITEM}[], shipping: number): string\`。`,
    ],
    explanation: '`items: any` 讓陣列裡放什麼都行：價格寫成字串的商品照樣被收下，算出來的就是錯的。寫成 `{ title: string; price: number; quantity: number }[]` 之後，每個元素的每個屬性都受檢查。回傳 `any` 則讓呼叫端失去檢查：`const total: number = receipt(…)` 會被默默接受，之後拿它做數學就出錯；寫成 `: string` 之後，這種用法在編譯時就被擋下。換掉 `any` 不會改變執行的程式，印出的收據完全一樣。',
    fixed: { html: page('島嶼書店：收據', ['<p>收據印在主控台。</p>']) },
    starter: { ts: receiptTs('items: any, shipping: number): any') },
    solution: { ts: receiptTs(`items: ${ITEM}[], shipping: number): string`) },
    steps: [
      { check: 'types', clean: true, label: 'script.ts 沒有任何型別錯誤' },
      { check: 'console', lines: ['共 2 項，應付 NT$ 980'], match: 'equals', label: '主控台印出「共 2 項，應付 NT$ 980」' },
      { check: 'types', accepts: 'const text: string = receipt(cart, 60);', label: '正確的用法：把 `cart` 交給 `receipt`，結果放進 `string` 變數' },
      { check: 'types', accepts: 'receipt([], 0);', label: '正確的用法：空的購物車、運費 0' },
      { check: 'types', rejects: "receipt([{ title: '島嶼地圖集', price: '450', quantity: 1 }], 60);", code: 2322, label: '錯誤的用法被擋下（`TS2322`）：商品的價格寫成字串 `\'450\'`' },
      { check: 'types', rejects: 'const total: number = receipt(cart, 60);', code: 2322, label: '錯誤的用法被擋下（`TS2322`）：把收據文字當成數字放進 `number` 變數' },
    ],
    mistakes: [
      {
        files: { ts: receiptTs('items: any[], shipping: number): string') },
        why: '寫成 `any[]`：編譯器知道它是陣列了，但每個元素仍然是 `any`，價格寫成字串的商品照樣被收下。要檢查的是元素的形狀，得把物件型別寫出來。',
      },
      {
        files: { ts: receiptTs(`items: ${ITEM}[], shipping: number): any`) },
        why: '換掉了 `items` 的 `any`，回傳型別卻還是 `any`：呼叫端把收據文字放進 `number` 變數也不會被擋下。`any` 會擴散，從函式回傳出去，就讓每個使用結果的地方都失去檢查。',
      },
    ],
  },
];

export const FE02: LessonContent = {
  lessonId: 'FE02',
  motivation: '替 JavaScript 加上型別，讓編譯器在頁面執行之前就指出拼錯的屬性、放錯的字串和可能找不到的資料。這一課學會替變數與函式寫型別註記、讀懂編譯器的錯誤訊息，並在 strict 模式下寫出不怕 `undefined` 的程式。',
  sections: [
    {
      id: 'fe02-why', title: '為什麼需要型別',
      blocks: [
        { type: 'p', text: 'JavaScript 很寬容：拼錯屬性名稱，得到 `undefined`；把字串和數字相加，得到接在一起的字串；從陣列裡找不到東西，也只是拿到 `undefined`。這些錯誤都要等程式真的執行、甚至等使用者剛好走到那一步，才會被發現。' },
        { type: 'p', text: 'TypeScript 是「JavaScript 加上型別」：你在程式碼裡寫明每個值是什麼樣子（數字、文字、有哪些屬性的物件），編譯器（compiler）在程式執行之前讀一遍，找出寫明的和實際寫的對不上的地方。這種對不上，就叫型別錯誤（type error）。' },
        { type: 'p', text: '瀏覽器不認得 TypeScript。這一課的每個頁面都和真實專案一樣分兩步：編譯器先檢查 script.ts，再把它轉譯（transpile）成 script.js，也就是拿掉所有型別、剩下普通的 JavaScript；index.html 載入的是 `script.js`。瀏覽器從來不執行 script.ts。' },
        { type: 'example', id: 'fe02-first' },
        { type: 'p', text: '看預覽下方列出的診斷：第 3 行第 21 個字、代碼 `TS2322`，訊息是 `Type \'string\' is not assignable to type \'number\'.`。第 1 行說好每本書的 `price` 是 `number`，第 3 行的 `\'450\'` 卻加了引號，是字串；第 21 個字正好是 `price`。再看主控台：頁面照樣執行，印出「合計 320450」，因為 `320 + \'450\'` 會把數字接成字串。換成你在網頁基礎島寫的純 JavaScript，同樣的程式也會默默印出這個錯誤的合計，沒有任何人提醒；差別在於 TypeScript 在執行之前就把那一行指出來了。' },
        { type: 'callout', tone: 'warning', title: '有型別錯誤，頁面照樣執行', text: '檢查和轉譯是兩件獨立的事。多數建置工具轉譯時不等型別檢查，所以有錯誤的 script.ts 一樣會產生 script.js，頁面一樣會跑。頁面「看起來能動」不代表沒問題：診斷清單是空的，才算通過編譯器的檢查。' },
      ],
    },
    {
      id: 'fe02-annotations', title: '型別註記：寫明每個值是什麼',
      blocks: [
        { type: 'p', text: '型別註記（type annotation）就是在名稱後面加上冒號與型別，例如 `const storeName: string = \'島嶼書店\';`。函式的參數也一樣寫在名稱後面（`values: number[]`），回傳型別寫在參數的右括號後面（`): number`）。日常最常用的型別有這幾種：' },
        { type: 'table', head: ['寫法', '意思', '符合的值'], rows: [
          ['`string`', '文字', '`\'海風食譜\'`'],
          ['`number`', '數字，整數和小數都是', '`320`、`0.9`'],
          ['`boolean`', '是或否', '`true`、`false`'],
          ['`number[]`', '每個元素都是數字的陣列', '`[320, 450, 280]`'],
          ['`{ title: string; price: number }`', '有這些屬性的物件，屬性之間用分號', '`{ title: \'海風食譜\', price: 320 }`'],
          ['`void`', '函式不回傳任何值', '只負責印出或修改東西的函式'],
        ] },
        { type: 'example', id: 'fe02-annotate' },
        { type: 'p', text: '這一頁的診斷清單是空的。預覽裡那一行免運的文字不是 script.ts 寫上去的：這個課程的練習頁沒有載入 DOM 的型別宣告，所以 script.ts 只處理資料與計算，用 `console.log` 印出結果；index.html 裡的第二段 `<script>` 是一小段普通的 JavaScript，它在 script.js 之後執行，呼叫 script.ts 定義的 `sum` 與 `canShipFree`，把結果放進 `#shipping`。' },
        { type: 'p', text: '「這個頁面在瀏覽器裡的事實」最後兩項是兩個試驗：把裝著字串的陣列交給 `sum`、把數字交給 `announce`，編譯器都擋下來了。型別註記不只是給人看的說明，它是一份會被檢查的約定：寫了 `values: number[]`，之後每一次呼叫都得遵守。' },
        { type: 'callout', tone: 'tip', title: '函式也有型別', text: '函式本身的型別寫成 `(price: number) => string` 的樣子，意思是「收一個數字、回傳文字的函式」。你在回呼函式裡會遇到它，例如 `books.find(b => b.id === id)` 的 `b => b.id === id`；這種地方通常不必自己寫，編譯器知道 `find` 會把陣列的元素交給它，下一節就講這件事。' },
      ],
    },
    {
      id: 'fe02-inference', title: '型別推論：不必每個地方都寫',
      blocks: [
        { type: 'p', text: '如果每個變數都得寫型別，程式會又長又囉嗦。實際上編譯器會自己推論型別（type inference）：`let stock = 5;` 的 `stock` 從初始值推論為 `number`；函式沒寫回傳型別時，編譯器從 `return` 後面的式子推論。推論出來的型別和寫出來的一樣嚴格。' },
        { type: 'example', id: 'fe02-infer' },
        { type: 'p', text: '這個檔案除了 `total` 參數之外沒有任何註記，診斷清單卻一樣能把關：試驗裡把字串 `\'四\'` 放進 `stock` 被擋下；`shippingFee` 沒寫回傳型別，結果仍然不能交給 `string` 變數。`tags` 則從兩個字串推論為 `string[]`。' },
        { type: 'p', text: '`const` 和 `let` 推論出的型別不一樣。`let` 之後還能改值，所以 `let name = \'島嶼書店\'` 推論為 `string`；`const` 永遠不會變，所以 `const storeName = \'島嶼書店\'` 的型別就是 `\'島嶼書店\'` 這一個值，稱為字面型別（literal type）。下一課會用到它。' },
        { type: 'table', head: ['位置', '要不要寫型別註記', '原因'], rows: [
          ['函式的參數', '一定要寫', '編譯器無法從函式內部推論參數；在 strict 模式下不寫就是 TS7006 錯誤'],
          ['有初始值的區域變數', '通常不寫', '初始值已經說明了型別，再寫一次只是重複'],
          ['很多地方共用的核心資料，例如商品清單', '寫', '錯誤會指向寫錯的那筆資料，而不是遠處使用它的地方'],
          ['不只一行的函式的回傳型別', '建議寫', '寫明約定：函式裡寫錯時，錯誤出現在函式裡，而不是每個呼叫它的地方'],
        ] },
        { type: 'p', text: '第三列的例子就是第一個頁面：`cart` 寫了註記，錯誤落在寫錯的第 3 行。如果拿掉註記，編譯器會推論出「價格可能是數字或字串」的陣列，錯誤改成出現在第 8 行的 `+=`，你得自己往回找是哪一筆資料錯了。可以在那個頁面的「動手改這個範例」裡試試看。' },
      ],
    },
    {
      id: 'fe02-read', title: '讀懂型別錯誤',
      blocks: [
        { type: 'p', text: '每個診斷都有四個部分：行、欄（第幾個字）、代碼（`TS` 加上數字）與訊息。訊息是編譯器的英文原文，課程不翻譯它，因為你在自己的編輯器裡看到的也是同一句。讀的順序是：先用行和欄找到位置，再用代碼判斷是哪一類問題，最後讀訊息裡用引號括起來的名稱和型別，它們會告訴你「什麼」對不上「什麼」。' },
        { type: 'example', id: 'fe02-diagnostics' },
        { type: 'p', text: '第 9 行：`Property \'titel\' does not exist on type \'{ title: string; price: number; stock: number; }\'. Did you mean \'title\'?`，物件型別裡沒有 `titel`，編譯器還找到一個拼法很接近的 `title`。第 10 行：`Argument of type \'string\' is not assignable to parameter of type \'number\'.`，引數（argument）是呼叫時傳進去的值，參數（parameter）是函式宣告裡的名稱。第 11 行：`Expected 2 arguments, but got 1.`。三行都照樣執行：第 10 行的 `252` 看起來沒錯，只因為字串 `\'10\'` 在減法裡剛好被轉成數字，換成加法就會接成字串。' },
        { type: 'table', head: ['代碼', '訊息的樣子', '通常的意思'], rows: [
          ['TS2322', '`Type \'string\' is not assignable to type \'number\'.`', '放進變數、屬性或回傳的值和宣告的型別不合'],
          ['TS2345', '`Argument of type \'string\' is not assignable to parameter of type \'number\'.`', '呼叫函式時，引數的型別和參數不合'],
          ['TS2551', '`Property \'titel\' does not exist on type …. Did you mean \'title\'?`', '屬性名稱拼錯，編譯器找到了相近的名稱'],
          ['TS2339', '`Property \'author\' does not exist on type …`', '這個型別根本沒有這個屬性'],
          ['TS2554', '`Expected 2 arguments, but got 1.`', '引數的個數和函式的參數個數不合'],
          ['TS7006', '`Parameter \'price\' implicitly has an \'any\' type.`', '參數沒有型別註記，下一節說明'],
        ] },
        { type: 'p', text: '一次出現很多個錯誤時，從第一個開始改，改完重新檢查一次。一個錯誤常常引出後面好幾個：一筆寫錯的資料、一個拼錯的名稱，會讓每個用到它的地方都跟著出錯，第一個修好之後，後面的往往一起消失。' },
        { type: 'callout', tone: 'warning', title: '不要改型別去遷就錯誤', text: '看到 `TS2345` 時，最快讓它消失的方法是把參數的型別改成和錯誤的引數一樣，例如把 `percent: number` 改成 `percent: string`。這樣錯誤會搬到別處：本來正確的呼叫全部出錯，或者錯的資料從此暢行無阻。先問「哪一邊才是對的」：通常錯的是傳進來的值，該修的是它。' },
      ],
    },
    {
      id: 'fe02-strict-mode', title: 'strict 模式：any、undefined 與 unknown',
      blocks: [
        { type: 'p', text: '這一課的頁面都在 strict 模式下檢查，多數新專案也這樣設定。它包含好幾項檢查，最重要的是兩項。第一，不允許隱含的 `any`：參數沒寫型別、編譯器又推論不出來時，不會默默當成 `any`（「什麼都可以」），而是回報 `TS7006`，例如 `Parameter \'price\' implicitly has an \'any\' type.`。第二，`null` 與 `undefined` 也受檢查：一個值可能是 `undefined`，使用之前就必須先確認。' },
        { type: 'p', text: '第二項最常出現在 `find`：陣列的 `find` 找不到時回傳 `undefined`，所以 `books.find(…)` 的型別是「書的物件型別 | undefined」，`|` 讀作「或」。直接讀它的 `.title`，編譯器會回報 `\'book\' is possibly \'undefined\'.`（`TS18048`）；如果讀的不是變數而是一個式子，訊息是 `Object is possibly \'undefined\'.`（`TS2532`）。解法叫窄化（narrowing）：用一個判斷排除 `undefined`，編譯器在判斷之後就知道值的型別變窄了。' },
        { type: 'example', id: 'fe02-strict' },
        { type: 'list', items: [
          '`titleOf` 用 `if (book === undefined)` 先處理找不到的情況並 `return`；`if` 之後，`book` 被窄化成書的物件型別，可以放心讀 `book.title`。',
          '`stockOf` 用可選串連（optional chaining）`?.`：前面是 `undefined` 時，整個式子直接得到 `undefined`，不會出錯；再用 `??` 給它一個替代值 `0`。',
          '`toQuantity` 的參數是 `unknown`：什麼值都能傳進來，但在用之前必須先窄化。`typeof input === \'number\'` 成立的那個分支裡，`input` 才是 `number`。',
        ] },
        { type: 'p', text: '`any` 和 `unknown` 都能裝任何值，意思卻相反。`any` 是「不要檢查」：最後一項試驗裡，一個 `any` 的字串被放進 `number` 變數，編譯器一聲不吭。而且 `any` 會擴散，從它讀出的屬性、算出的結果也全都是 `any`。`unknown` 是「還不知道」：不先窄化就使用，編譯器回報 `\'input\' is of type \'unknown\'.`（`TS18046`）。不知道一個值是什麼時，用 `unknown`，不要用 `any`。' },
        { type: 'callout', tone: 'warning', title: '驚嘆號和 any 只是讓編譯器閉嘴', text: '在值後面加 `!`（例如 `book!.title`）是告訴編譯器「相信我，這裡不是 `undefined`」。錯誤從清單上消失了，但書真的找不到時，執行起來照樣出錯。只加 `?.` 也不夠：`book?.title + \' 元\'` 能通過檢查，找不到時卻顯示「undefined 元」。可能是 `undefined` 的值，要寫出找不到時該怎麼辦。' },
      ],
    },
    {
      id: 'fe02-runtime', title: '型別只存在於編譯時',
      blocks: [
        { type: 'p', text: '轉譯會拿掉所有型別，所以執行時沒有任何型別檢查。編譯器只能根據你寫的程式碼判斷；從外面來的資料，例如 `JSON.parse` 的結果、表單欄位的值、伺服器的回應，實際是什麼形狀，它無從得知。`JSON.parse` 回傳 `any`，你替它寫的註記就被當成事實。' },
        { type: 'example', id: 'fe02-erased' },
        { type: 'p', text: '診斷清單是空的，主控台卻印出「小計 NaN」：訂單裡的價格是文字「四百五十」，`order.price * order.quantity` 算不出數字。第 3 行的 `price: number` 是你對資料的承諾，不是檢查。外來的資料要先當成 `unknown`，在程式裡確認過形狀再使用；下一課會學用 `interface` 與 `type` 替這些資料形狀命名。' },
        { type: 'p', text: '替一份現有的 JavaScript 加上型別時，可以照這個順序：' },
        { type: 'list', ordered: true, items: [
          '把檔名改成 `.ts`，先看診斷清單：在 strict 模式下通常會先看到一排 `TS7006`。',
          '替每個函式的參數寫上型別；核心資料（商品清單、購物車）寫明它的形狀。',
          '不只一行的函式寫上回傳型別；有初始值的區域變數交給型別推論。',
          '從第一個型別錯誤開始改，每改一個就重新檢查。改的是程式或資料，不是把型別改成遷就錯誤。',
          '可能是 `undefined` 的值，用 `if`、`??` 或 `?.` 處理，不用 `!` 與 `any` 讓錯誤消失。',
          '從外面來的資料先當成 `unknown`，確認過再使用。',
        ] },
      ],
    },
  ],
  examples: [],
  exercises: [],
  quiz: [
    {
      id: 'fe02-q1', prompt: '一個頁面的程式寫在 script.ts，index.html 寫的是 `<script src="script.js"></script>`。script.ts 有一個 `TS2322` 的型別錯誤時，會發生什麼事？',
      options: [
        '瀏覽器拒絕載入頁面，直到型別錯誤修好為止',
        '編譯器回報錯誤，但轉譯出的 script.js 照樣產生，頁面照樣執行',
        '瀏覽器直接執行 script.ts，執行到那一行時丟出錯誤',
        '編譯器自動把值轉成正確的型別，再交給瀏覽器執行',
      ],
      answer: 1,
      explanation: '檢查和轉譯是兩件獨立的事：編譯器回報 `TS2322`，同時照樣把 script.ts 轉譯成 script.js，頁面載入的就是它，所以頁面照樣執行，結果可能是錯的。瀏覽器從來不執行 script.ts，也不知道有型別錯誤，談不上拒絕載入或執行到那一行才出錯；編譯器只會指出錯誤，不會替你改值。',
    },
    {
      id: 'fe02-q2', prompt: '編譯器對最後一行回報哪一種錯誤？',
      code: { language: 'TypeScript', text: "function lineTotal(price: number, quantity: number): number {\n  return price * quantity;\n}\nlineTotal('320', 2);" },
      options: [
        '`TS7006`：參數隱含 `any` 型別',
        '`TS2554`：引數的個數不對',
        '`TS2551`：屬性不存在，並建議相近的名稱',
        '`TS2345`：引數的型別不能指定給參數的型別',
      ],
      answer: 3,
      explanation: '`\'320\'` 有引號，是字串，而參數 `price` 宣告為 `number`：呼叫時引數的型別和參數不合，就是 `TS2345`。兩個參數都寫了型別，不會有 `TS7006`；呼叫給了兩個引數，個數正確，不是 `TS2554`；這裡沒有讀任何屬性，也不是 `TS2551`。',
    },
    {
      id: 'fe02-q3', prompt: '這兩行在 strict 模式下會怎樣？',
      code: { language: 'TypeScript', text: "let count = 0;\ncount = '3';" },
      options: [
        '第 2 行是型別錯誤：`count` 從初始值推論為 `number`，之後不能放字串',
        '沒有錯誤：沒寫型別註記的變數什麼值都能放',
        '第 1 行是型別錯誤：strict 模式下每個變數都必須寫型別註記',
        '沒有錯誤：`count` 的型別會跟著變成 `string`',
      ],
      answer: 0,
      explanation: '型別推論讓 `count` 從初始值 `0` 得到 `number`，推論出的型別和寫出來的一樣嚴格，所以第 2 行回報 `TS2322`。沒寫註記不等於什麼都能放，型別也不會跟著新的值改變；strict 模式要求的是參數不能隱含 `any`，有初始值的變數不必寫註記。',
    },
    {
      id: 'fe02-q4', prompt: '`books` 是書的陣列，`const book = books.find(b => b.id === id);`。在 strict 模式下，`book` 的型別是什麼？要讀 `book.title`，怎麼做才對？',
      options: [
        '書的物件型別；直接讀 `book.title` 就好',
        '書的物件型別 | undefined；寫成 `book!.title`，錯誤消失，程式也不會出事',
        '書的物件型別 | undefined；先用 `if (book === undefined)` 處理找不到的情況，之後再讀 `book.title`',
        '`any`；`find` 的結果不受檢查，不必處理',
      ],
      answer: 2,
      explanation: '`find` 找不到時回傳 `undefined`，所以型別是「書 | undefined」，直接讀 `.title` 會得到 `TS18048`。用 `if` 先處理找不到的情況，之後 `book` 被窄化成書，讀取就安全了。`!` 只是讓編譯器不再抱怨，找不到時執行照樣出錯；`find` 的結果也不是 `any`，它有明確的型別。',
    },
    {
      id: 'fe02-q5', prompt: '診斷清單出現 `Parameter \'price\' implicitly has an \'any\' type.`（`TS7006`）。它是什麼意思，該怎麼修？',
      options: [
        '傳給 `price` 的值是 `any`，要改成傳一個數字進去',
        '函式沒有寫回傳型別，補上回傳型別就會消失',
        '參數 `price` 沒有型別註記，編譯器也推論不出來；strict 模式不允許隱含的 `any`，替它寫上型別，例如 `price: number`',
        '這只是提示，不是錯誤，在 strict 模式下可以放著不管',
      ],
      answer: 2,
      explanation: '`TS7006` 說的是參數本身：它沒有型別註記，編譯器無法推論，strict 模式不讓它默默變成 `any`，所以要替參數寫上型別。問題不在傳進來的值，也和回傳型別無關。它是型別錯誤，會出現在診斷清單裡，放著不管就表示那個參數完全不受檢查。',
    },
    {
      id: 'fe02-q6', prompt: '`any` 和 `unknown` 的差別，哪一個說法正確？',
      options: [
        '`unknown` 的值在使用前必須先窄化（例如用 `typeof` 判斷）；`any` 讓編譯器完全不檢查，而且會擴散到從它得到的值',
        '兩者完全一樣，只是名稱不同',
        '`any` 比較安全，因為它會在執行時檢查值的型別',
        '`unknown` 的值在執行時會丟出錯誤，`any` 不會',
      ],
      answer: 0,
      explanation: '兩者都能裝任何值，但 `unknown` 要求先窄化才能使用，否則回報 `TS18046`；`any` 則關掉檢查，從它讀出的屬性、算出的結果也都是 `any`。型別在轉譯時被拿掉，所以兩者在執行時都沒有任何檢查，也不會因此丟出錯誤；它們的差別只在編譯時，因此「兩者一樣」也不對。',
    },
    {
      id: 'fe02-q7', prompt: '這段程式沒有任何型別錯誤，執行後卻印出 `NaN`。為什麼？',
      code: { language: 'TypeScript', text: "const order: { price: number } = JSON.parse('{\"price\":\"三百\"}');\nconsole.log(order.price * 2);" },
      options: [
        '編譯器漏掉了這個錯誤，換一個版本就會抓到',
        'strict 模式沒有開啟，所以沒有檢查',
        '`JSON.parse` 會把文字自動轉成數字，只是這次轉換失敗',
        '型別在執行時已經不存在；`JSON.parse` 回傳 `any`，編譯器只能相信你寫的註記，實際的資料沒有被檢查',
      ],
      answer: 3,
      explanation: '`JSON.parse` 回傳 `any`，放進註記為 `{ price: number }` 的變數時不會被檢查，編譯器就相信 `price` 是數字。轉譯後型別全部消失，執行時 `price` 其實是文字「三百」，乘以 2 得到 `NaN`。這不是編譯器的疏漏，strict 模式下也一樣；`JSON.parse` 也不會把文字轉成數字。',
    },
    {
      id: 'fe02-q8', prompt: '一份 script.ts 被列出六個診斷，第一個在第 3 行，其餘都在後面用到同一個值的地方。比較好的處理順序是什麼？',
      options: [
        '從最後一個開始改，因為最後的錯誤最接近程式的結果',
        '先處理第一個：讀它的行、欄、代碼與訊息，改好後重新檢查，後面的錯誤常常跟著消失',
        '把出錯的值都改成 `any`，先讓清單清空，之後再說',
        '先挑訊息最短的改，比較快看到成果',
      ],
      answer: 1,
      explanation: '後面的錯誤常常是前面錯誤的連鎖結果：一個寫錯的值會讓每個用到它的地方都出錯。先讀懂並修好第一個，重新檢查後再看剩下的，最省力。從最後一個或挑短的改，常常在處理症狀而不是原因；改成 `any` 只是關掉檢查，錯誤還在，只是看不見了。',
    },
  ],
  webCode: { examples, exercises },
};
