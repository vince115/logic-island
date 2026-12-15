import type { WebExample, WebExercise } from '@/lib/webcode/lesson';
import type { LessonContent } from '../schema';

/*
 * FE05 React components and JSX (FE-2, engine stage W12). The island's first React lesson, on the made-up 島嶼書店:
 * from FE01's render(state) to React (createRoot, a component module, the `!` on getElementById), the rules of JSX and
 * what it compiles to, the compiler errors a beginner meets (TS2322 for class, TS2657 for two roots, TS17008 for an
 * unclosed tag), components with typed read-only props composed from smaller ones, lists with stable keys (the index-key
 * bug shown with uncontrolled inputs and a reorder), and conditional rendering (&&, the ternary, early return, a variable
 * holding JSX, the `0 &&` pitfall, empty and loading states as plain conditions).
 *
 * Every page is a module page: index.html with `<div id="root">` and the entry main.tsx, which renders App.tsx. React
 * runs as its production build in the frame: there is no key warning anywhere, so keys are checked by behaviour (a fixed
 * main.tsx holds a tiny useState only to reorder the list; FE06 teaches state). Every compiler code and message quoted
 * in the text was confirmed by running the page or a probe; every example names each diagnostic its modules have.
 * Out of scope (FE05): useState beyond that one sentence, effects, events beyond the fixed reorder button, forms,
 * context, class components, server rendering.
 */

const lines = (...text: string[]) => text.join('\n');

// ---- shared files ---------------------------------------------------------------------------------------------------

/** The page every lesson page shares, as in a Vite project: an empty root and the entry module. */
const ROOT_HTML = lines(
  '<div id="root"></div>',
  '<script type="module" src="main.tsx"></script>',
);

const MAIN = lines(
  "import { createRoot } from 'react-dom/client';",
  "import App from './App';",
  '',
  "createRoot(document.getElementById('root')!).render(<App />);",
);

/** A main.tsx with a tiny piece of state, only so that a button can reorder the list (FE06 teaches useState). */
const shopMain = (...before: string[]) => lines(
  "import { useState } from 'react';",
  "import { createRoot } from 'react-dom/client';",
  "import App from './App';",
  "import { BOOKS } from './books';",
  '',
  '// useState 讓按鈕能改變書的順序，FE06 才會介紹它',
  'function Shop() {',
  '  const [books, setBooks] = useState(BOOKS);',
  '  return (',
  '    <>',
  ...before,
  '      <button type="button" id="reverse" onClick={() => setBooks([...books].reverse())}>反轉順序</button>',
  '      <App books={books} />',
  '    </>',
  '  );',
  '}',
  '',
  "createRoot(document.getElementById('root')!).render(<Shop />);",
);

const BASE_CSS = lines(
  'body { margin: 0; padding: 12px; font-family: system-ui, sans-serif; line-height: 1.5; }',
  'h1, h2, h3 { margin: 0 0 8px; }',
);
const CARD_CSS = lines(
  BASE_CSS,
  '.book-card { border: 1px solid #c9d3e0; border-radius: 8px; padding: 8px 12px; margin: 8px 0; }',
  '.book-card h3 { margin: 0; }',
  '.author, .price { margin: 4px 0 0; }',
  '.price { font-weight: bold; }',
);
const BADGE_CSS = lines(
  BASE_CSS,
  'li { margin: 4px 0; }',
  '.badge, .new, .out, .stock { margin-left: 6px; padding: 0 6px; border-radius: 4px; background: #ffe08a; font-size: 0.85em; }',
  '.out { background: #f3c4c4; }',
);
const LIST_CSS = lines(
  BASE_CSS,
  'ul { padding-left: 20px; }',
  'li { margin: 6px 0; }',
  'li input { margin-left: 8px; width: 8em; }',
);

// ---- examples -------------------------------------------------------------------------------------------------------

const FIRST_APP = lines(
  "const storeName = '島嶼書店';",
  "const newBooks = ['潮汐的故事', '島嶼植物圖鑑', '海鳥觀察手冊'];",
  '',
  'export default function App() {',
  '  return (',
  '    <main>',
  '      <h1>{storeName}</h1>',
  '      <p>今天有 {newBooks.length} 本新書上架。</p>',
  '    </main>',
  '  );',
  '}',
);

const RULES_APP = lines(
  "const book = { title: '潮汐的故事', price: 320 };",
  '// 假設這段書評是讀者在表單裡輸入的',
  'const review = `<img src="x" onerror="console.log(\'被注入了\')"> 讀完想去看海`;',
  '',
  'export default function App() {',
  '  return (',
  '    <>',
  '      <h1 className="title">{book.title}</h1>',
  '      <p>定價 NT$ {book.price}，會員價 NT$ {book.price - 30}</p>',
  '      <label htmlFor="note">留言</label>',
  '      <input id="note" placeholder="寫下你的感想" />',
  '      <blockquote>{review}</blockquote>',
  '    </>',
  '  );',
  '}',
);
const REVIEW_TEXT = '<img src="x" onerror="console.log(\'被注入了\')"> 讀完想去看海';

const ERRORS_APP = lines(
  'function Title() {',
  '  return <h1 class="title">島嶼書店</h1>;',
  '}',
  '',
  'function Price() {',
  '  return (',
  '    <span>NT$ 320</span>',
  '    <span>有現貨</span>',
  '  );',
  '}',
  '',
  'function Search() {',
  '  return (',
  '    <label>',
  '      搜尋書名 <input type="search">',
  '    </label>',
  '  );',
  '}',
  '',
  'export default function App() {',
  '  return (',
  '    <main>',
  '      <Title />',
  '      <Price />',
  '      <Search />',
  '    </main>',
  '  );',
  '}',
);

const REVIEW_ITEM = lines(
  'export interface Review {',
  '  id: number;',
  '  book: string;',
  '  stars: number;',
  '  text: string;',
  '  reader: string;',
  '}',
  '',
  'function Stars({ count }: { count: number }) {',
  "  return <p className=\"stars\"><span aria-hidden=\"true\">{'★'.repeat(count)}</span> {count} 顆星</p>;",
  '}',
  '',
  'export function ReviewItem({ review }: { review: Review }) {',
  '  return (',
  '    <article className="review">',
  '      <h2>{review.book}</h2>',
  '      <Stars count={review.stars} />',
  '      <p>{review.text}</p>',
  '      <p className="reader">— {review.reader}</p>',
  '    </article>',
  '  );',
  '}',
);
const REVIEW_APP = lines(
  "import { ReviewItem, type Review } from './ReviewItem';",
  '',
  "const tide: Review = { id: 1, book: '潮汐的故事', stars: 5, text: '讀完想去看海。', reader: '小帆' };",
  "const plants: Review = { id: 2, book: '島嶼植物圖鑑', stars: 4, text: '圖很美，植物的名字有點難記。', reader: '阿潮' };",
  '',
  'export default function App() {',
  '  return (',
  '    <main>',
  '      <h1>島嶼書店的書評</h1>',
  '      <ReviewItem review={tide} />',
  '      <ReviewItem review={plants} />',
  '    </main>',
  '  );',
  '}',
);

interface ShelfBook { id: number; title: string }
const shelfData = (books: ShelfBook[]) => lines(
  'export interface Book {',
  '  id: number;',
  '  title: string;',
  '}',
  '',
  'export const BOOKS: Book[] = [',
  ...books.map(b => `  { id: ${b.id}, title: '${b.title}' },`),
  '];',
);
const KEY_BOOKS: ShelfBook[] = [{ id: 101, title: '潮汐的故事' }, { id: 102, title: '島嶼植物圖鑑' }, { id: 103, title: '海鳥觀察手冊' }];
const KEYS_APP = lines(
  "import type { Book } from './books';",
  '',
  'function NoteRow({ book }: { book: Book }) {',
  '  return (',
  '    <li>',
  '      <span className="title">{book.title}</span>',
  "      <input aria-label={book.title + ' 的備註'} placeholder=\"備註\" />",
  '    </li>',
  '  );',
  '}',
  '',
  'export default function App({ books }: { books: Book[] }) {',
  '  return (',
  '    <>',
  '      <section id="by-index">',
  '        <h2>key 用索引</h2>',
  '        <ul>{books.map((book, index) => <NoteRow key={index} book={book} />)}</ul>',
  '      </section>',
  '      <section id="by-id">',
  '        <h2>key 用 id</h2>',
  '        <ul>{books.map(book => <NoteRow key={book.id} book={book} />)}</ul>',
  '      </section>',
  '    </>',
  '  );',
  '}',
);

const STOCK_DATA = lines(
  'export interface Book {',
  '  id: number;',
  '  title: string;',
  '  stock: number;',
  '  isNew: boolean;',
  '}',
  '',
  'export const BOOKS: Book[] = [',
  "  { id: 1, title: '潮汐的故事', stock: 5, isNew: true },",
  "  { id: 2, title: '島嶼植物圖鑑', stock: 0, isNew: false },",
  "  { id: 3, title: '海鳥觀察手冊', stock: 2, isNew: false },",
  '];',
);
const CONDITIONAL_APP = lines(
  "import { BOOKS, type Book } from './books';",
  '',
  'function BookRow({ book }: { book: Book }) {',
  '  const stock = book.stock > 0',
  '    ? <span className="stock">庫存 {book.stock} 本</span>',
  '    : <span className="out">缺貨</span>;',
  '  return (',
  '    <li>',
  '      {book.title}',
  '      {book.isNew && <span className="new">新書</span>}',
  '      {stock}',
  "      <span className=\"ship\">{book.stock && '・今天出貨'}</span>",
  '    </li>',
  '  );',
  '}',
  '',
  'function Shelf({ books, loading }: { books: Book[]; loading: boolean }) {',
  '  if (loading) return <p className="status">載入中…</p>;',
  '  if (books.length === 0) return <p className="status">書架上還沒有書。</p>;',
  '  return <ul>{books.map(book => <BookRow key={book.id} book={book} />)}</ul>;',
  '}',
  '',
  'export default function App() {',
  '  return (',
  '    <>',
  '      <section id="loading"><h2>載入中</h2><Shelf books={[]} loading={true} /></section>',
  '      <section id="empty"><h2>沒有書</h2><Shelf books={[]} loading={false} /></section>',
  '      <section id="shelf"><h2>有書</h2><Shelf books={BOOKS} loading={false} /></section>',
  '    </>',
  '  );',
  '}',
);

const examples: WebExample[] = [
  {
    id: 'fe05-first', title: '第一個 React 頁面',
    description: 'index.html 只有一個空的 `<div id="root">` 和進入點 main.tsx。main.tsx 請 React 接管 `#root`，把 `App` 元件畫進去；App.tsx 匯出 `App`，它回傳用 JSX 寫的畫面。',
    files: { html: ROOT_HTML, css: BASE_CSS, modules: { 'main.tsx': MAIN, 'App.tsx': FIRST_APP } },
    observe: [
      { check: 'text', selector: '#root h1', text: '島嶼書店', label: '`App` 回傳的 `h1` 出現在 `#root` 裡，內容是「島嶼書店」' },
      { check: 'text', selector: '#root p', text: '今天有 3 本新書上架。', label: '`{newBooks.length}` 在畫面上變成了 3' },
      { check: 'types', clean: true, label: 'main.tsx 與 App.tsx 都沒有型別錯誤' },
      { check: 'types', rejects: "import { createRoot } from 'react-dom/client';\ncreateRoot(document.getElementById('root'));", code: 2345, label: '拿掉 `!` 的 `createRoot(document.getElementById(\'root\'))` 被編譯器拒絕（TS2345）：找不到元素時，結果是 `null`' },
    ],
  },
  {
    id: 'fe05-jsx-rules', title: 'JSX 的規則',
    description: '一個用 Fragment 當根的元件：`className`、`htmlFor`、大括號裡的運算式、自己關閉的 `<input />`，以及一段含有角括號的讀者書評。',
    files: { html: ROOT_HTML, css: lines(BASE_CSS, 'blockquote { margin: 12px 0 0; padding-left: 8px; border-left: 4px solid #c9d3e0; }'), modules: { 'App.tsx': RULES_APP, 'main.tsx': MAIN } },
    observe: [
      { check: 'count', selector: '#root > h1', count: 1, label: '`<>…</>`（Fragment）沒有留下任何元素：`h1` 直接在 `#root` 底下' },
      { check: 'attr', selector: 'h1', name: 'class', value: 'title', label: 'JSX 的 `className` 在 DOM 裡變成 `class="title"`' },
      { check: 'label', selector: '#note', text: '留言', label: '`htmlFor` 變成 `for`：欄位 `#note` 的標籤是「留言」' },
      { check: 'text', selector: 'blockquote', text: REVIEW_TEXT, label: '大括號裡的書評照原樣顯示成文字，角括號也看得到' },
      { check: 'count', selector: 'blockquote img', count: 0, label: '書評沒有變成 `img` 元素，`onerror` 裡的程式也就不會執行' },
    ],
  },
  {
    id: 'fe05-jsx-errors', title: '三個常見的 JSX 錯誤',
    description: 'App.tsx 故意寫錯三個地方：照 HTML 的習慣寫了 `class`、一個元件回傳兩個並列的元素、`<input>` 沒有關閉。看預覽下方的診斷清單。',
    files: { html: ROOT_HTML, css: BASE_CSS, modules: { 'App.tsx': ERRORS_APP, 'main.tsx': MAIN } },
    observe: [
      { check: 'types', error: 2322, file: 'App.tsx', line: 2, label: 'App.tsx 第 2 行：`class` 不是 JSX 認得的屬性，編譯器回報 TS2322' },
      { check: 'types', error: 2657, file: 'App.tsx', line: 7, label: 'App.tsx 第 7 行：`Price` 回傳兩個並列的 `span`，編譯器回報 TS2657' },
      { check: 'types', error: 17008, file: 'App.tsx', line: 15, label: 'App.tsx 第 15 行：`<input>` 沒有關閉，編譯器回報 TS17008' },
      { check: 'types', accepts: 'const fixed = <><span>NT$ 320</span><span>有現貨</span></>;', label: '把兩個 `span` 包進 Fragment，就沒有錯誤' },
      { check: 'types', accepts: 'const title = <h1 className="title">島嶼書店</h1>;\nconst search = <label>搜尋書名 <input type="search" /></label>;', label: '改用 `className`、寫成 `<input … />`，就沒有錯誤' },
    ],
  },
  {
    id: 'fe05-review-cards', title: '用小元件組成畫面',
    description: 'ReviewItem.tsx 匯出書評的型別 `Review` 與元件 `ReviewItem`，`ReviewItem` 裡又用了一個更小的元件 `Stars`。App.tsx 把兩則書評各交給一個 `<ReviewItem />`。',
    files: { html: ROOT_HTML, css: BASE_CSS, modules: { 'App.tsx': REVIEW_APP, 'ReviewItem.tsx': REVIEW_ITEM, 'main.tsx': MAIN } },
    observe: [
      { check: 'count', selector: 'main > article.review', count: 2, label: '兩個 `<ReviewItem />` 畫出兩個結構相同的 `article`' },
      { check: 'text', selector: 'article.review:nth-of-type(2) .stars', text: '★★★★ 4 顆星', label: '第二則的 `Stars` 收到 `count={4}`，畫出四顆星' },
      { check: 'count', selector: 'reviewitem, stars', count: 0, label: 'DOM 樹裡沒有叫 `ReviewItem` 或 `Stars` 的元素：元件只是產生元素的函式' },
      { check: 'types', clean: true, label: '三個模組都沒有型別錯誤' },
      { check: 'types', rejects: "import { ReviewItem } from './ReviewItem';\nconst el = <ReviewItem review={{ id: 3, book: '海風', stars: 3, reader: '小島' }} />;", code: 2741, label: '少了 `text` 的書評交給 `ReviewItem`，被編譯器拒絕（TS2741）' },
    ],
  },
  {
    id: 'fe05-index-keys', title: '索引當 key 的 bug',
    description: '同一份書單畫兩次，每一列都有一個備註欄位：上面的清單用陣列索引當 `key`，下面的用書的 `id`。main.tsx 裡的「反轉順序」按鈕把書的順序倒過來。',
    files: { html: ROOT_HTML, css: LIST_CSS, modules: { 'App.tsx': KEYS_APP, 'books.ts': shelfData(KEY_BOOKS), 'main.tsx': shopMain() } },
    observe: [
      { check: 'text', selector: '#by-index li:first-child .title', text: '潮汐的故事', label: '一開始兩份清單一模一樣，第一列都是「潮汐的故事」' },
      { do: 'input', selector: '#by-index li:first-child input', value: '送給阿海' },
      { do: 'input', selector: '#by-id li:first-child input', value: '送給阿海' },
      { do: 'click', selector: '#reverse' },
      { check: 'text', selector: '#by-index li:first-child .title', text: '海鳥觀察手冊', label: '反轉之後，索引 key 的第一列變成「海鳥觀察手冊」' },
      { check: 'value', selector: '#by-index li:first-child input', value: '送給阿海', label: '…但「送給阿海」還留在第一列的欄位裡：備註跟錯了書' },
      { check: 'text', selector: '#by-id li:last-child .title', text: '潮汐的故事', label: '`id` 當 key 的清單裡，「潮汐的故事」移到了最後一列' },
      { check: 'value', selector: '#by-id li:last-child input', value: '送給阿海', label: '「送給阿海」跟著它一起移到最後一列' },
    ],
  },
  {
    id: 'fe05-four-conditions', title: '條件渲染的四種寫法',
    description: '`Shelf` 依「載入中」「沒有書」「有書」提早 return；`BookRow` 用 `&&` 顯示新書、用存著 JSX 的變數與三元運算子顯示庫存。最後一個 `span` 故意寫成 `{book.stock && …}`。',
    files: { html: ROOT_HTML, css: BADGE_CSS, modules: { 'App.tsx': CONDITIONAL_APP, 'books.ts': STOCK_DATA, 'main.tsx': MAIN } },
    observe: [
      { check: 'text', selector: '#loading .status', text: '載入中…', label: '`loading` 是 `true`：`Shelf` 在第一個 `if` 就 return，只畫出「載入中…」' },
      { check: 'text', selector: '#empty .status', text: '書架上還沒有書。', label: '陣列是空的：第二個 `if` 畫出空的狀態' },
      { check: 'count', selector: '#shelf .new', count: 1, label: '`&&`：只有 `isNew` 是 `true` 的那一本有「新書」' },
      { check: 'text', selector: '#shelf li:nth-child(2) .out', text: '缺貨', label: '三元運算子：庫存 0 的「島嶼植物圖鑑」顯示「缺貨」' },
      { check: 'text', selector: '#shelf li:nth-child(2) .ship', text: '0', label: '陷阱：`{book.stock && \'・今天出貨\'}` 在庫存 0 時畫出了一個 0' },
    ],
  },
];

// ---- exercise 1: BookCard from the designer's markup ------------------------------------------------------------

interface CardBook { id: number; title: string; author: string; price: number }
const cardBookLine = (b: CardBook) => `{ id: ${b.id}, title: '${b.title}', author: '${b.author}', price: ${b.price} }`;
const BOOK_TYPE = lines(
  'export interface Book {',
  '  id: number;',
  '  title: string;',
  '  author: string;',
  '  price: number;',
  '}',
);
const pickData = (b: CardBook) => lines(BOOK_TYPE, '', `export const PICK: Book = ${cardBookLine(b)};`);
const PICK_BOOK: CardBook = { id: 1, title: '潮汐的故事', author: '林小潮', price: 320 };
const PICK_VARIANT: CardBook = { id: 7, title: '海鳥觀察手冊', author: '吳海帆', price: 280 };
const PICK_APP = lines(
  "import { BookCard } from './BookCard';",
  "import { PICK } from './books';",
  '',
  'export default function App() {',
  '  return (',
  '    <main>',
  '      <h1>島嶼書店</h1>',
  '      <h2>今日推薦</h2>',
  '      <BookCard book={PICK} />',
  '    </main>',
  '  );',
  '}',
);
const bookCard = (attr: string, title: string, author: string, price: string) => lines(
  "import type { Book } from './books';",
  '',
  'export function BookCard({ book }: { book: Book }) {',
  '  return (',
  `    <article ${attr}="book-card">`,
  `      <h3>${title}</h3>`,
  `      <p ${attr}="author">${author}</p>`,
  `      <p ${attr}="price">${price}</p>`,
  '    </article>',
  '  );',
  '}',
);
const cardSteps = (b: CardBook) => [
  { check: 'text' as const, selector: '.book-card h3', text: b.title, label: `書卡的 \`h3\` 是這本書的書名「${b.title}」` },
  { check: 'text' as const, selector: '.book-card .author', text: `${b.author} 著`, label: `\`.author\` 是作者、一個空格和「著」：「${b.author} 著」` },
  { check: 'text' as const, selector: '.book-card .price', text: `NT$ ${b.price}`, label: `\`.price\` 是「NT$」、一個空格和價格：「NT$ ${b.price}」` },
];

// ---- exercise 2: a list with stable keys and an empty message ---------------------------------------------------

const ROW_MODULE = lines(
  "import type { Book } from './books';",
  '',
  'export function BookRow({ book }: { book: Book }) {',
  '  return (',
  '    <li>',
  '      <span className="title">{book.title}</span>',
  "      <input aria-label={book.title + ' 的備註'} placeholder=\"備註\" />",
  '    </li>',
  '  );',
  '}',
);
const listApp = (...body: string[]) => lines(
  "import type { Book } from './books';",
  "import { BookRow } from './BookRow';",
  '',
  'export default function App({ books }: { books: Book[] }) {',
  ...body,
  '}',
);
const LIST_STARTER = listApp(
  '  return (',
  '    <section id="shelf">',
  '      <ul>',
  '        <BookRow book={books[0]} />',
  '      </ul>',
  '    </section>',
  '  );',
);
const listSolution = (key: string, empty: boolean) => listApp(
  ...(empty ? ['  if (books.length === 0) {', '    return <section id="shelf"><p id="empty">還沒有想讀的書。</p></section>;', '  }'] : []),
  '  return (',
  '    <section id="shelf">',
  '      <ul>',
  `        {books.map((book${key === 'index' ? ', index' : ''}) => <BookRow key={${key}} book={book} />)}`,
  '      </ul>',
  '    </section>',
  '  );',
);
const WISH_BOOKS: ShelfBook[] = [{ id: 201, title: '潮汐的故事' }, { id: 202, title: '島嶼植物圖鑑' }, { id: 203, title: '海鳥觀察手冊' }];
const WISH_VARIANT: ShelfBook[] = [{ id: 311, title: '燈塔看守人' }, { id: 312, title: '島上的潮間帶' }, { id: 313, title: '星空下的島嶼' }, { id: 314, title: '風的故事' }];
const reorderSteps = (books: ShelfBook[]) => [
  { check: 'count' as const, selector: '#shelf li', count: books.length, label: `${books.length} 本書都畫成清單的一列` },
  { do: 'input' as const, selector: '#shelf li:first-child input', value: '送給阿海' },
  { do: 'click' as const, selector: '#reverse' },
  { check: 'text' as const, selector: '#shelf li:last-child .title', text: books[0].title, label: `按「反轉順序」之後，「${books[0].title}」排到最後一列` },
  { check: 'value' as const, selector: '#shelf li:last-child input', value: '送給阿海', label: `寫在「${books[0].title}」旁邊的備註「送給阿海」，跟著它移到最後一列` },
];

// ---- exercise 3: badges ---------------------------------------------------------------------------------------------

interface StockBook { id: number; title: string; stock: number; isNew: boolean }
const stockData = (books: StockBook[]) => lines(
  'export interface Book {',
  '  id: number;',
  '  title: string;',
  '  stock: number;',
  '  isNew: boolean;',
  '}',
  '',
  'export const BOOKS: Book[] = [',
  ...books.map(b => `  { id: ${b.id}, title: '${b.title}', stock: ${b.stock}, isNew: ${b.isNew} },`),
  '];',
);
const BADGE_BOOKS: StockBook[] = [
  { id: 1, title: '潮汐的故事', stock: 12, isNew: true },
  { id: 2, title: '島嶼植物圖鑑', stock: 0, isNew: false },
  { id: 3, title: '海鳥觀察手冊', stock: 2, isNew: false },
  { id: 4, title: '燈塔看守人', stock: 8, isNew: false },
];
const BADGE_VARIANT: StockBook[] = [
  { id: 11, title: '星空下的島嶼', stock: 0, isNew: true },
  { id: 12, title: '島上的潮間帶', stock: 0, isNew: false },
  { id: 13, title: '風的故事', stock: 3, isNew: false },
  { id: 14, title: '海岸植物', stock: 5, isNew: true },
  { id: 15, title: '燈塔與島', stock: 4, isNew: false },
];
const BADGE_APP = lines(
  "import { Badges } from './Badges';",
  "import { BOOKS } from './books';",
  '',
  'export default function App() {',
  '  return (',
  '    <ul id="shelf">',
  '      {BOOKS.map(book => (',
  '        <li key={book.id}>',
  '          <span className="title">{book.title}</span>',
  '          <span className="badges"><Badges book={book} /></span>',
  '        </li>',
  '      ))}',
  '    </ul>',
  '  );',
  '}',
);
const badges = (...body: string[]) => lines(
  "import type { Book } from './books';",
  '',
  'export function Badges({ book }: { book: Book }) {',
  '  return (',
  '    <>',
  '      {book.isNew && <span className="badge">新書</span>}',
  ...body,
  '    </>',
  '  );',
  '}',
);
const OUT_BADGE = '      {book.stock === 0 && <span className="badge">缺貨</span>}';
const lowBadge = (condition: string) => `      {${condition} && <span className="badge">剩 {book.stock} 本</span>}`;

// ---- exercise 4: BookList from BookCard -----------------------------------------------------------------------------

const LIST_BOOKS: CardBook[] = [
  { id: 1, title: '潮汐的故事', author: '林小潮', price: 320 },
  { id: 2, title: '島嶼植物圖鑑', author: '島嶼自然學會', price: 480 },
  { id: 3, title: '海鳥觀察手冊', author: '吳海帆', price: 280 },
];
const LIST_VARIANT: CardBook[] = [
  { id: 21, title: '燈塔看守人', author: '陳守光', price: 300 },
  { id: 22, title: '星空下的島嶼', author: '林小潮', price: 180 },
];
const listData = (books: CardBook[]) => lines(BOOK_TYPE, '', 'export const BOOKS: Book[] = [', ...books.map(b => `  ${cardBookLine(b)},`), '];');
const LIST_APP = lines(
  "import { BookList } from './BookList';",
  "import { BOOKS } from './books';",
  '',
  'export default function App() {',
  '  return (',
  '    <main>',
  '      <h1>島嶼書店</h1>',
  '      <BookList books={BOOKS} />',
  '    </main>',
  '  );',
  '}',
);
const cardModule = (props: string, ...head: string[]) => lines(
  ...head,
  `export function BookCard(${props}) {`,
  '  return (',
  '    <article className="book-card">',
  '      <h3>{book.title}</h3>',
  '      <p className="author">{book.author} 著</p>',
  '      <p className="price">NT$ {book.price}</p>',
  '    </article>',
  '  );',
  '}',
);
const CARD_LOOSE = cardModule('{ book }: any', '// 這個元件的 props 還沒有型別', '');
const CARD_TYPED = cardModule('{ book }: { book: Book }', "import type { Book } from './books';", '');
const bookList = (heading: string) => lines(
  "import type { Book } from './books';",
  "import { BookCard } from './BookCard';",
  '',
  'export function BookList({ books }: { books: Book[] }) {',
  '  return (',
  '    <section className="book-list">',
  `      <h2>${heading}</h2>`,
  '      {books.map(book => <BookCard key={book.id} book={book} />)}',
  '    </section>',
  '  );',
  '}',
);
const LIST_STARTER_MODULE = lines(
  "import type { Book } from './books';",
  "import { BookCard } from './BookCard';",
  '',
  'export function BookList({ books }: { books: Book[] }) {',
  '  return (',
  '    <section className="book-list">',
  '      <h2>新書上架</h2>',
  '    </section>',
  '  );',
  '}',
);
const bookListSteps = (books: CardBook[]) => [
  { check: 'text' as const, selector: '.book-list h2', text: `新書上架（${books.length} 本）`, label: `標題依書的數量顯示「新書上架（${books.length} 本）」` },
  { check: 'count' as const, selector: '.book-list > .book-card', count: books.length, label: `\`section\` 裡直接放著 ${books.length} 張 \`.book-card\`，每本書一張` },
  { check: 'text' as const, selector: '.book-list > .book-card:last-child h3', text: books[books.length - 1].title, label: `書卡照資料的順序排列，最後一張是「${books[books.length - 1].title}」` },
];

const exercises: WebExercise[] = [
  {
    id: 'fe05-x-bookcard', title: '把設計稿改成 BookCard 元件',
    statement: 'index.html、main.tsx、App.tsx 與 books.ts 不能改。設計師給的書卡 HTML 已經原樣貼進 BookCard.tsx，預覽看起來也對，可是診斷清單有三個錯誤，而且書名、作者、價格都是寫死的字。請把它改成真正的元件：保留 `article` 的 class `book-card`；書名放在 `h3`；`.author` 是作者名字、一個空格和「著」（例如「林小潮 著」）；`.price` 是「NT$」、一個空格和價格（例如「NT$ 320」）。三項內容都要從 `book` 這個 prop 拿。檢查也會試著把價格寫成文字的書交給 `BookCard`，那必須被編譯器拒絕。另一個頁面會換一本書再檢查一次。',
    hints: [
      '先看診斷清單：三個錯誤都在說同一件事，訊息最後一句告訴你 JSX 裡該用哪個名稱。',
      'JSX 裡要放 JavaScript 的值，就用大括號：`{book.title}`。文字和運算式可以並排，例如作者那一行寫成 `{…} 著`。',
      '`<article className="book-card">`、`<h3>{book.title}</h3>`、`<p className="author">{book.author} 著</p>`、`<p className="price">NT$ {book.price}</p>`。',
    ],
    explanation: '`class` 在 JSX 裡要寫成 `className`：編譯器的 TS2322 訊息最後就問了 `Did you mean \'className\'?`。React 的 production 版雖然照樣把 `class` 放進 DOM，讓預覽「看起來對」，但型別檢查不通過，就不算寫對。內容改成 `{book.title}`、`{book.author} 著`、`NT$ {book.price}` 之後，同一個元件換一本書也畫得出來；大括號旁邊的文字和空格會原樣留下。props 的型別 `{ book: Book }` 讓「價格寫成文字」的書在編譯時就被擋下。寫成 `{book.author + \' 著\'}`，或用樣板字串組出價格，也一樣正確。',
    fixed: { html: ROOT_HTML, css: CARD_CSS, modules: { 'main.tsx': MAIN, 'App.tsx': PICK_APP, 'books.ts': pickData(PICK_BOOK) } },
    starter: { modules: { 'BookCard.tsx': bookCard('class', '潮汐的故事', '林小潮 著', 'NT$ 320') } },
    solution: { modules: { 'BookCard.tsx': bookCard('className', '{book.title}', '{book.author} 著', 'NT$ {book.price}') } },
    steps: [
      { check: 'types', clean: true, label: '所有模組都沒有型別錯誤' },
      { check: 'attr', selector: 'main article', name: 'class', value: 'book-card', label: '書卡是一個 class 為 `book-card` 的 `article`' },
      ...cardSteps(PICK_BOOK),
      { check: 'types', rejects: "import { BookCard } from './BookCard';\nconst el = <BookCard book={{ id: 2, title: '海風', author: '吳小帆', price: '250' }} />;", code: 2322, label: '價格寫成文字的書交給 `BookCard`，被編譯器拒絕（TS2322）' },
    ],
    variants: [{
      title: '換一本推薦的書',
      fixed: { modules: { 'books.ts': pickData(PICK_VARIANT) } },
      steps: cardSteps(PICK_VARIANT),
    }],
    mistakes: [
      {
        files: { modules: { 'BookCard.tsx': bookCard('class', '{book.title}', '{book.author} 著', 'NT$ {book.price}') } },
        why: '內容都從 `book` 拿了，`class` 卻沒改：編譯器在三個地方回報 TS2322（`Did you mean \'className\'?`）。React 的 production 版照樣把 `class` 放進 DOM，所以預覽看起來沒問題，但型別檢查不通過，就不能算寫對。',
      },
      {
        files: { modules: { 'BookCard.tsx': bookCard('className', '潮汐的故事', '林小潮 著', 'NT$ 320') } },
        why: '`className` 改好了，內容卻還是設計稿上寫死的字：今天的推薦剛好是「潮汐的故事」才看起來對，換一本書，書卡仍然顯示同一本。元件的內容要從 props 拿：`{book.title}`、`{book.author} 著`、`NT$ {book.price}`。',
      },
    ],
  },
  {
    id: 'fe05-x-list', title: '有穩定 key 的書單與空的狀態',
    statement: 'index.html、main.tsx、books.ts 與 BookRow.tsx 不能改。main.tsx 畫出標題「想讀的書」和「反轉順序」按鈕（按鈕靠 `useState` 改變書的順序，FE06 才會介紹），再把書的陣列以 `books` 交給 `App`。`BookRow` 畫出一列：書名和一個備註欄位。目前 App.tsx 只畫出第一本書。請改寫 `App`：在 `<section id="shelf">` 裡用 `ul` 列出每一本書，每本書一個 `<BookRow />`，並給它穩定的 `key`；陣列是空的時候，改成只顯示 `<p id="empty">還沒有想讀的書。</p>`，頁面上不能多出其他文字。檢查會在第一列的欄位輸入「送給阿海」，再按「反轉順序」，看備註是否跟著那本書移動。另外兩個頁面會用另一份書單和一份空書單再檢查一次。',
    hints: [
      '用陣列的 `map` 把每一本書變成一個 `<BookRow book={book} />`，整個 `map` 放在 `ul` 裡的大括號中。',
      '`key` 要能分辨「哪一本書」，而不是「第幾列」：資料裡的 `id` 正好是這種值。空的狀態可以在函式開頭用 `if (books.length === 0)` 提早 return。',
      '`{books.map(book => <BookRow key={book.id} book={book} />)}`；空書單時 `return <section id="shelf"><p id="empty">還沒有想讀的書。</p></section>;`。',
    ],
    explanation: 'React 在重新渲染時，用 `key` 配對這一次和上一次的元素：`key={book.id}` 讓它知道反轉後的最後一列就是原本的第一列，所以把整個 `li`（連同欄位裡打的字）搬過去。用索引當 key 時，第一列的 key 永遠是 0，React 以為「第 0 列還在，只是書名變了」，於是只改了文字，欄位留在原地，備註就跟錯了書。空的狀態只是一個普通的條件：提早 return，或在 JSX 裡寫 `{books.length === 0 ? … : …}` 都可以；注意不要寫成 `{books.length && …}`，空陣列時那會畫出一個 0。',
    fixed: { html: ROOT_HTML, css: LIST_CSS, modules: { 'main.tsx': shopMain('      <h2>想讀的書</h2>'), 'books.ts': shelfData(WISH_BOOKS), 'BookRow.tsx': ROW_MODULE } },
    starter: { modules: { 'App.tsx': LIST_STARTER } },
    solution: { modules: { 'App.tsx': listSolution('book.id', true) } },
    steps: [
      ...reorderSteps(WISH_BOOKS),
      { check: 'count', selector: '#empty', count: 0, label: '有書的時候，沒有 `#empty`' },
      { check: 'types', clean: true, label: '所有模組都沒有型別錯誤' },
    ],
    variants: [
      {
        title: '另一份四本書的書單',
        fixed: { modules: { 'books.ts': shelfData(WISH_VARIANT) } },
        steps: reorderSteps(WISH_VARIANT),
      },
      {
        title: '一本書也沒有的書單',
        fixed: { modules: { 'books.ts': shelfData([]) } },
        steps: [
          { check: 'text', selector: '#empty', text: '還沒有想讀的書。', label: '空書單顯示「還沒有想讀的書。」' },
          { check: 'count', selector: '#shelf li', count: 0, label: '空書單沒有任何一列' },
          { check: 'text', selector: '#root', text: '想讀的書反轉順序還沒有想讀的書。', label: '頁面上除了標題、按鈕與那一句說明，沒有其他文字' },
        ],
      },
    ],
    mistakes: [
      {
        files: { modules: { 'App.tsx': listSolution('index', true) } },
        why: '用 `map` 的索引當 `key`：反轉之後第一列的 key 還是 0，React 只把那一列的書名換掉，欄位沒有動，「送給阿海」就留在第一列，跟錯了書。React 的 production 版不會有任何提醒（開發版也只在少了 key 或 key 重複時提醒），要用書的 `id` 這種跟著資料走的值。',
      },
      {
        files: { modules: { 'App.tsx': listSolution('book.id', false) } },
        why: '清單和 key 都對了，卻沒有處理空書單：一本書也沒有時，頁面只剩一個空的 `ul`，使用者看不出是「沒有書」還是「還沒載入」。陣列是空的時候，要顯示 `#empty` 的說明。',
      },
    ],
  },
  {
    id: 'fe05-x-badges', title: '新書、缺貨與剩幾本',
    statement: 'index.html、main.tsx、books.ts 與 App.tsx 不能改。App.tsx 把每本書交給 `<Badges book={book} />`，放在每一列的 `.badges` 裡。`Badges` 已經會在 `isNew` 為 `true` 時顯示「新書」，請補上另外兩種徽章：`stock` 是 0 時顯示「缺貨」；`stock` 是 1 到 3 時顯示「剩 N 本」（例如「剩 2 本」）；庫存 4 本以上就不顯示庫存的徽章。每個徽章都是一個 class 為 `badge` 的 `span`，「新書」排在前面；不符合任何條件的書，`.badges` 裡什麼都沒有，連一個字都不能多。另一個頁面會用另一份書單（其中有又是新書、又缺貨的書）再檢查一次。',
    hints: [
      '每一種徽章都是「條件成立才畫」：照著「新書」那一行，寫成 `{條件 && <span className="badge">…</span>}`。',
      '「剩 N 本」的條件有兩半：大於 0，而且小於或等於 3。小心不要只寫 `book.stock && …`：庫存是 0 時，`&&` 的結果是數字 0，React 會把它畫出來。',
      '`{book.stock === 0 && <span className="badge">缺貨</span>}` 與 `{book.stock > 0 && book.stock <= 3 && <span className="badge">剩 {book.stock} 本</span>}`。',
    ],
    explanation: '`&&` 的結果是左邊或右邊的值：左邊是 `false` 時得到 `false`，React 不畫任何東西；左邊是數字 0 時得到 0，React 會把 0 畫成文字。所以「剩 N 本」的條件要寫成真正的布林值：`book.stock > 0 && book.stock <= 3`。「缺貨」用 `book.stock === 0`。也可以用三元運算子：`{book.stock === 0 ? <span className="badge">缺貨</span> : book.stock <= 3 ? <span className="badge">剩 {book.stock} 本</span> : null}`，`null` 一樣什麼都不畫。',
    fixed: { html: ROOT_HTML, css: BADGE_CSS, modules: { 'main.tsx': MAIN, 'App.tsx': BADGE_APP, 'books.ts': stockData(BADGE_BOOKS) } },
    starter: { modules: { 'Badges.tsx': badges() } },
    solution: { modules: { 'Badges.tsx': badges(OUT_BADGE, lowBadge('book.stock > 0 && book.stock <= 3')) } },
    steps: [
      { check: 'text', selector: '#shelf li:nth-child(1) .badges', text: '新書', label: '新書「潮汐的故事」（庫存 12）只顯示「新書」' },
      { check: 'text', selector: '#shelf li:nth-child(2) .badges', text: '缺貨', label: '庫存 0 的「島嶼植物圖鑑」只顯示「缺貨」，沒有其他的字' },
      { check: 'text', selector: '#shelf li:nth-child(3) .badges', text: '剩 2 本', label: '庫存 2 的「海鳥觀察手冊」顯示「剩 2 本」' },
      { check: 'text', selector: '#shelf li:nth-child(4) .badges', text: '', label: '庫存 8、不是新書的「燈塔看守人」，`.badges` 裡什麼都沒有' },
      { check: 'count', selector: '#shelf .badge', count: 3, label: '每個徽章都是一個 `.badge`：整份書單共 3 個' },
      { check: 'types', clean: true, label: '所有模組都沒有型別錯誤' },
    ],
    variants: [{
      title: '另一份書單',
      fixed: { modules: { 'books.ts': stockData(BADGE_VARIANT) } },
      steps: [
        { check: 'count', selector: '#shelf li:nth-child(1) .badge', count: 2, label: '又是新書又缺貨：兩個徽章' },
        { check: 'text', selector: '#shelf li:nth-child(1) .badge', text: '新書', label: '「新書」排在前面' },
        { check: 'text', selector: '#shelf li:nth-child(2) .badges', text: '缺貨', label: '庫存 0：只有「缺貨」' },
        { check: 'text', selector: '#shelf li:nth-child(3) .badges', text: '剩 3 本', label: '庫存 3：「剩 3 本」' },
        { check: 'text', selector: '#shelf li:nth-child(4) .badges', text: '新書', label: '新書、庫存 5：只有「新書」' },
        { check: 'text', selector: '#shelf li:nth-child(5) .badges', text: '', label: '庫存 4、不是新書：沒有徽章' },
      ],
    }],
    mistakes: [
      {
        files: { modules: { 'Badges.tsx': badges(OUT_BADGE, lowBadge('book.stock && book.stock <= 3')) } },
        why: '`book.stock && book.stock <= 3` 在庫存 0 時，`&&` 停在左邊，結果是數字 0；React 會把 0 畫出來，「島嶼植物圖鑑」就顯示「缺貨0」。條件要寫成真正的布林值，例如 `book.stock > 0 && book.stock <= 3`。',
      },
      {
        files: { modules: { 'Badges.tsx': badges(OUT_BADGE, lowBadge('book.stock <= 3')) } },
        why: '只寫 `book.stock <= 3`，0 也小於 3：缺貨的書同時顯示「缺貨」和「剩 0 本」。「剩 N 本」的條件還要排除 0。',
      },
    ],
  },
  {
    id: 'fe05-x-booklist', title: '用 BookCard 組出 BookList',
    statement: 'index.html、main.tsx、App.tsx 與 books.ts 不能改；這一題要改兩個檔案。BookCard.tsx 會畫書卡，但它的 props 寫成 `any`，什麼都收。請把它的 props 改成有型別的 `{ book: Book }`（`Book` 在 books.ts）。再完成 BookList.tsx 的 `BookList`：在 `<section className="book-list">` 裡，先放標題 `h2`，內容是「新書上架（N 本）」，N 是書的數量（例如「新書上架（3 本）」）；標題後面直接放每一本書的 `<BookCard />`，照資料的順序，每張都有穩定的 `key`。檢查會試著把沒有書名的書交給 `BookCard`，那必須被編譯器拒絕。另一個頁面會用另一份書單再檢查一次。',
    hints: [
      '`BookList` 裡的清單和練習二一樣用 `map`：`{books.map(book => <BookCard … />)}`，寫在 `h2` 的後面、`section` 的裡面。',
      '標題的數字是 `books.length`，大括號可以放在文字中間：`新書上架（{…} 本）`。BookCard.tsx 要先 `import type { Book } from \'./books\';`，再把 `any` 換成 `{ book: Book }`。',
      'BookCard：`export function BookCard({ book }: { book: Book })`。BookList：`<h2>新書上架（{books.length} 本）</h2>` 接著 `{books.map(book => <BookCard key={book.id} book={book} />)}`。',
    ],
    explanation: '`BookList` 只負責「一份書單」：標題的數字由 `books.length` 算出來，不另外存；每本書交給同一個 `BookCard`，`key` 用書的 `id`。`BookCard` 的 props 寫成 `{ book: Book }` 之後，每個使用它的地方都要交出一本完整的書：少了書名是 TS2741，價格寫成文字是 TS2322。`any` 讓這些錯誤全部溜過去，直到畫面上出現空白的書名才會被發現。另外替 props 寫一個 `interface BookCardProps { book: Book }` 也一樣正確。',
    fixed: { html: ROOT_HTML, css: CARD_CSS, modules: { 'main.tsx': MAIN, 'App.tsx': LIST_APP, 'books.ts': listData(LIST_BOOKS) } },
    starter: { modules: { 'BookCard.tsx': CARD_LOOSE, 'BookList.tsx': LIST_STARTER_MODULE } },
    solution: { modules: { 'BookCard.tsx': CARD_TYPED, 'BookList.tsx': bookList('新書上架（{books.length} 本）') } },
    steps: [
      ...bookListSteps(LIST_BOOKS),
      { check: 'types', clean: true, label: '所有模組都沒有型別錯誤' },
      { check: 'types', accepts: "import { BookCard } from './BookCard';\nconst el = <BookCard book={{ id: 9, title: '海風', author: '吳小帆', price: 250 }} />;", label: '一本完整的書可以交給 `BookCard` 的 `book`' },
      { check: 'types', rejects: "import { BookCard } from './BookCard';\nconst el = <BookCard book={{ id: 9, author: '吳小帆', price: 250 }} />;", code: 2741, label: '沒有書名的書交給 `BookCard`，被編譯器拒絕（TS2741）' },
    ],
    variants: [{
      title: '另一份兩本書的書單',
      fixed: { modules: { 'books.ts': listData(LIST_VARIANT) } },
      steps: bookListSteps(LIST_VARIANT),
    }],
    mistakes: [
      {
        files: { modules: { 'BookCard.tsx': CARD_LOOSE, 'BookList.tsx': bookList('新書上架（{books.length} 本）') } },
        why: '`BookList` 寫對了，`BookCard` 的 props 卻還是 `any`：畫面完全正確，可是一本沒有書名的書也能交給它，編譯器一聲不吭。props 是元件對外的約定，要寫明型別。',
      },
      {
        files: { modules: { 'BookCard.tsx': CARD_TYPED, 'BookList.tsx': bookList('新書上架（3 本）') } },
        why: '標題的數字寫死成 3：今天剛好三本，看起來對；書單一變，標題就和下面的書卡對不上。這正是 FE01 說的「同一件事在畫面上有兩份」：數字要用 `books.length` 從資料算出來。',
      },
    ],
  },
];

export const FE05: LessonContent = {
  lessonId: 'FE05',
  motivation: 'FE01 用原生 JavaScript 親手做了 `render(state)` 和元件函式；這一課換成 React 來做同一件事。學完之後，你能用 JSX 寫出島嶼書店的元件，讓編譯器替你抓出標籤寫錯的地方，依資料畫出清單並給每一列穩定的 key，再依條件顯示新書、缺貨、載入中與空的狀態。',
  sections: [
    {
      id: 'fe05-react', title: '從 render(state) 到 React',
      blocks: [
        { type: 'p', text: 'FE01 歸納出三個想法：畫面由資料算出來（UI = f(state)）；一塊畫面寫成一個元件函式；框架不把畫面整塊拆掉重建，而是和上一次比較，只改不一樣的地方。React 是一個程式庫（library），做的正是這件事：你寫「資料是這樣時，畫面長這樣」的元件（component），React 把它變成真正的 DOM；資料改變時，React 再呼叫一次元件，比較新舊兩份描述，只把差異改到 DOM 上。' },
        { type: 'p', text: '一個 React 頁面通常有三個檔案。index.html 只有一個空的 `<div id="root"></div>`，和一個指向進入點的 `<script type="module" src="main.tsx">`。main.tsx 做兩件事：`createRoot(…)` 請 React 接管 `#root` 這個元素，`.render(<App />)` 把 `App` 元件畫進去。App.tsx 用 `export default function App()` 匯出元件，main.tsx 用 `import App from \'./App\'` 拿到它（模組的 `import` 與 `export` 在 FE04 細講）。副檔名 `.tsx` 表示「含有 JSX 的 TypeScript」。' },
        { type: 'example', id: 'fe05-first' },
        { type: 'p', text: '看 DOM 樹：index.html 裡的 `#root` 原本是空的，現在裡面有 `main`、`h1` 和 `p`，這些元素都是 React 依 `App` 的回傳值建立的。`p` 裡的「3」不是寫死的字，而是 `{newBooks.length}` 算出來的：大括號裡可以放 JavaScript 的運算式，下一節細講。和 FE02 的 script.ts 一樣，瀏覽器從來不執行 .tsx：編譯器先檢查所有模組，再把它們轉成普通的 JavaScript，頁面載入的是轉換後的結果。真實專案裡，這一步由建置工具負責。' },
        { type: 'p', text: '`document.getElementById(\'root\')` 的型別是 `HTMLElement | null`：找不到這個 id 時，它回傳 `null`。`createRoot` 不收 `null`，所以拿掉 `!` 會被編譯器回報 TS2345（第四項檢查就是這個試驗）。FE02 說過，`!` 只是叫編譯器相信你，不能拿來掩蓋可能真的不存在的值。這裡可以用，是因為 `#root` 就寫在同一個專案的 index.html 裡；萬一有人把它刪了，React 會在頁面一開始就丟出錯誤，主控台立刻看得到，不會默默藏著。' },
        { type: 'callout', tone: 'note', title: '元件是函式，回傳值是畫面', text: '`App` 是普通的函式：不收參數，回傳一段 JSX。React 呼叫它，得到「畫面應該長什麼樣子」的描述，再去建立元素，這個過程叫做渲染（render）。之後每一節的元件都是這個樣子，差別只在收什麼資料、回傳什麼畫面。' },
      ],
    },
    {
      id: 'fe05-jsx', title: 'JSX：寫在程式裡的標籤',
      blocks: [
        { type: 'p', text: 'JSX 是 JavaScript 的語法擴充：它讓你在程式裡用很像 HTML 的標籤描述畫面，但它不是 HTML，也不是字串。編譯器會把每個標籤轉成一次函式呼叫。例如 `<h1 className="title">{storeName}</h1>` 編譯之後是 `_jsx("h1", { className: "title", children: storeName })`，`_jsx` 是從 `react/jsx-runtime` 匯入的函式。它回傳一個描述元素的普通物件（React 元素），不是真正的 DOM 元素；React 拿到這些物件，才去建立或更新 DOM。也因為 JSX 是一個值，你可以把它存進變數、當成函式的回傳值，或放進陣列。' },
        { type: 'p', text: 'JSX 長得像 HTML，規則卻是 JavaScript 的。最常用到的有這幾條：' },
        { type: 'list', items: [
          '一個元件只能回傳一個根元素。要並排好幾個元素，就用一個父元素包起來，或用 Fragment `<>…</>`：Fragment 只負責把元素包在一起，不會在 DOM 裡留下任何元素。',
          '屬性用 JavaScript 的名稱：`class` 寫成 `className`，`<label>` 的 `for` 寫成 `htmlFor`。JSX 的屬性會變成 JavaScript 物件的成員，元件常要把它們取出來當成變數，而 `class` 與 `for` 是 JavaScript 的保留字，不能當變數名稱，所以 React 改用 DOM 屬性的名稱 `className` 與 `htmlFor`。`aria-*` 與 `data-*` 屬性照原樣保留連字號。',
          '大括號 `{}` 裡放一個運算式（expression）：變數、`book.price - 30`、函式呼叫、三元運算子都可以。`if`、`for` 這種陳述式（statement）不能放進大括號。',
          '每個標籤都要關閉：沒有內容的元素寫成自己關閉的 `<input />`、`<br />`、`<img … />`。',
          '事件屬性用駝峰式命名，例如 `onClick`；事件在 FE07 才細講。',
        ] },
        { type: 'example', id: 'fe05-jsx-rules' },
        { type: 'p', text: '看 DOM 樹：`h1` 直接在 `#root` 底下，Fragment 沒有留下任何元素；JSX 的 `className` 在 DOM 裡變成 `class="title"`，`htmlFor` 變成 `for="note"`，所以點「留言」兩個字會把焦點移到欄位上。會員價的 290 是 `{book.price - 30}` 算出來的。最後的書評裡有一段 `<img … onerror="…">`，畫面上卻只是一串字：主控台沒有「被注入了」，DOM 樹裡也沒有 `img`。' },
        { type: 'callout', tone: 'tip', title: '大括號裡的文字一定是文字', text: 'React 把大括號裡的字串放進 DOM 時，用的是和 FE01 的 `textContent` 一樣的方式：角括號只是字元，不會被當成 HTML 解析。所以讀者輸入的書評、搜尋的關鍵字，直接放進 `{}` 就不會被注入。React 也有把字串當成 HTML 插入的屬性 `dangerouslySetInnerHTML`，名字裡的 dangerously（危險地）就是警告；這個課程不會用到它。' },
      ],
    },
    {
      id: 'fe05-errors', title: '讀懂 JSX 的編譯錯誤',
      blocks: [
        { type: 'p', text: '從 HTML 轉到 JSX，最常犯的錯都是 HTML 的老習慣：寫了 `class`、忘了包一個根元素、`<input>` 沒有關閉。好消息是這些錯誤都不必等到執行：編譯器檢查 .tsx 時就會指出來，而且標出是哪個模組的第幾行。' },
        { type: 'example', id: 'fe05-jsx-errors' },
        { type: 'table', head: ['代碼', '訊息的重點', '原因', '怎麼改'], rows: [
          ['TS2322', '`Property \'class\' does not exist on type …. Did you mean \'className\'?`', 'JSX 的 `h1` 沒有叫 `class` 的屬性', '改成 `className`；`for` 同理改成 `htmlFor`'],
          ['TS2657', '`JSX expressions must have one parent element.`', '`return` 後面並排了兩個元素', '用父元素或 Fragment `<>…</>` 包起來'],
          ['TS17008', '`JSX element \'input\' has no corresponding closing tag.`', '`<input>` 照 HTML 的寫法沒有關閉', '寫成 `<input … />`'],
        ] },
        { type: 'p', text: 'TS2322 的訊息比較長：第一行說 `{ children: string; class: string; }` 這組屬性不符合 `h1` 能收的屬性型別，第二行才說出重點，`class` 不存在，最後還問你 `Did you mean \'className\'?`。另外兩個是語法錯誤：編譯器根本讀不懂這段 JSX。遇到語法錯誤時，先修它們，後面的錯誤常常跟著消失。' },
        { type: 'callout', tone: 'warning', title: '預覽畫得出來，不代表寫對了', text: '這個頁面有三個錯誤，預覽卻還是畫出了一些東西。`class` 那一行看起來完全正常：React 的 production 版照樣把 `class` 放進 DOM。兩個語法錯誤的地方，則是編譯器盡量猜你的意思、照樣轉譯的結果，例如兩個 `span` 只剩下一個。和 FE02 一樣，診斷清單是空的才算通過；有錯誤時，畫面上看到的東西都不可信。' },
      ],
    },
    {
      id: 'fe05-components', title: '元件與 props：把畫面拆成小塊',
      blocks: [
        { type: 'p', text: '元件是名字以大寫字母開頭、回傳 JSX 的函式，用的時候寫成標籤：`<ReviewItem />`。元件需要的資料寫成標籤的屬性，例如 `<ReviewItem review={tide} />`；React 把所有屬性收成一個物件 `{ review: tide }`，當成第一個參數交給函式，這個物件叫做 props（properties 的縮寫）。函式的參數寫成 `{ review }: { review: Review }`：冒號前面的 `{ review }` 從物件裡取出 `review`，這叫解構（destructuring）；冒號後面是這個物件的型別。型別可以直接寫在那裡，也可以先用 FE03 的 `interface` 取個名字。' },
        { type: 'p', text: '元件可以用其他元件組成：`App` 用了兩個 `ReviewItem`，`ReviewItem` 裡又用了更小的 `Stars`。資料一層一層往下傳：`App` 把整則書評交給 `ReviewItem`，`ReviewItem` 只把星星數交給 `Stars`。常見的做法是一個檔案放一個主要的元件，像這裡的 ReviewItem.tsx；只在檔案裡用到的小元件（`Stars`）不必匯出。' },
        { type: 'example', id: 'fe05-review-cards' },
        { type: 'p', text: '看 DOM 樹：兩個 `article` 的結構一模一樣，因為它們來自同一個函式；DOM 裡找不到 `ReviewItem` 或 `Stars`，元件本身不會變成元素，只有它回傳的 `article`、`p` 會。最後一項試驗把少了 `text` 的書評交給 `ReviewItem`，編譯器回報 TS2741：props 有型別，用錯的地方在編譯時就會被指出來。' },
        { type: 'p', text: '元件只讀它的 props，不修改它們：`review` 是父元件的資料，元件拿來顯示就好。為什麼不能改、要改資料時該怎麼辦，是 FE06 的主題。' },
        { type: 'callout', tone: 'warning', title: '元件名稱一定要大寫開頭', text: 'JSX 用第一個字母分辨標籤的種類：小寫開頭的 `<div>`、`<article>` 是 HTML 元素，大寫開頭的 `<ReviewItem>` 才是元件。把元件寫成 `function reviewItem()`、再用 `<reviewItem />`，React 會把它當成一個叫 `reviewitem` 的 HTML 元素，你的函式根本沒被呼叫，頁面上只多了一個不認識、沒有內容的元素；編譯器回報 TS2339，訊息是 `Property \'reviewItem\' does not exist on type \'JSX.IntrinsicElements\'.`。' },
      ],
    },
    {
      id: 'fe05-keys', title: '清單與 key',
      blocks: [
        { type: 'p', text: '依資料畫清單，就是把陣列的每一筆資料變成一個元素：`{books.map(book => <BookRow key={book.id} book={book} />)}`。`map` 回傳一個 JSX 的陣列，放進大括號裡，React 就把它們依序畫出來。每個元素都要有一個 `key`（鍵）：它不會出現在 DOM 裡，也不會傳進元件的 props，是給 React 自己用的。' },
        { type: 'p', text: '資料改變、元件重新渲染時，React 要決定「這一次的第幾個元素，是上一次的哪一個」，才知道哪些元素可以留著、哪些要搬動、哪些要新建。它靠的就是 key：key 相同，就是同一個。所以 key 必須代表「這一筆資料」，而不是「第幾列」。下面的頁面把同一份書單畫兩次，只差在 key。「反轉順序」按鈕寫在 main.tsx，它用到的 `useState` 是 FE06 的主題；這裡只要知道按下它，`App` 就會拿到反轉後的陣列，重新渲染。' },
        { type: 'example', id: 'fe05-index-keys' },
        { type: 'p', text: '在預覽裡，兩份清單的第一列都打幾個字，再按「反轉順序」。用 `id` 當 key 的清單：React 看到 key 101 從第一個變成最後一個，就把整個 `li` 搬過去，欄位裡打的字也跟著走。用索引當 key 的清單：反轉之後第一列的 key 還是 0，React 以為「第 0 個還在，只是書名換了」，於是只改了文字，欄位留在原地，你寫給「潮汐的故事」的備註現在掛在「海鳥觀察手冊」旁邊。欄位裡打的字不在 React 的資料裡，只存在那個 DOM 元素上，所以元素沒有搬，字就不會搬。' },
        { type: 'table', head: ['拿什麼當 key', '結果'], rows: [
          ['資料裡的 `id`', '最好的選擇：每筆資料一個，重新排序或刪除時也不會變'],
          ['陣列的索引', '只有清單永遠不會重新排序、也不會在中間插入或刪除時才安全；一重新排序，欄位裡的字就跟錯資料'],
          ['`Math.random()`', '每次渲染都不一樣，React 以為每一列都是新的，整份清單重建，欄位裡的字全部消失'],
          ['不寫 key', 'React 只能依位置配對，結果和用索引當 key 一樣'],
          ['書名這種「剛好不重複」的值', '只在保證不重複又不會改變時才行；兩本書同名就出錯'],
        ] },
        { type: 'callout', tone: 'warning', title: '這一課的頁面不會提醒你 key 有問題', text: '課程頁面跑的是 React 的 production 版，它不在主控台印出任何警告：少了 key、用索引當 key，都一樣安靜。React 的開發版會在清單的元素少了 key 或 key 重複時提醒；用索引當 key，連開發版也不會提醒，因為索引也是一組不重複的 key。所以 key 用 `id`，要靠你自己養成習慣，練習二用實際的操作檢查它。' },
      ],
    },
    {
      id: 'fe05-conditional', title: '條件渲染',
      blocks: [
        { type: 'p', text: '條件渲染（conditional rendering）是依資料決定要不要畫、畫哪一種。JSX 本身沒有 `if`，靠的是 JavaScript 已經有的寫法，常用的有四種：' },
        { type: 'list', items: [
          '`{條件 && <span>…</span>}`：條件成立才畫；條件是 `false` 時什麼都不畫。條件不是布林值時要小心，見本節最後的警告。',
          '`{條件 ? <A /> : <B />}`：三元運算子，兩種裡選一種；不想畫東西的那一邊寫 `null`。',
          '提早 return：在元件開頭寫 `if (loading) return <p>載入中…</p>;`，後面的程式只處理「已經有資料」的情況。',
          '先把 JSX 存進變數，例如 `const stock = 條件 ? … : …;`，再把 `{stock}` 放進回傳的 JSX，讓回傳的那一段保持好讀。',
        ] },
        { type: 'p', text: '這些寫法能成立，是因為 React 不畫 `false`、`null`、`undefined` 與 `true`：它們放進大括號，畫面上什麼都沒有。但數字一定會被畫出來，0 也不例外。' },
        { type: 'example', id: 'fe05-four-conditions' },
        { type: 'p', text: '`Shelf` 被用了三次：`loading` 為 `true` 時，第一個 `if` 就 return「載入中…」；陣列是空的時，第二個 `if` return 空的狀態；兩者都不是，才畫出清單。載入中與沒有資料不是特別的功能，只是普通的條件，但每一份清單都應該想到它們。`BookRow` 裡，「新書」用 `&&`，庫存用存著 JSX 的變數 `stock` 和三元運算子。最後一個 `span` 看起來很合理：「有庫存就顯示今天出貨」，可是「島嶼植物圖鑑」那一列多出了一個 0。' },
        { type: 'callout', tone: 'warning', title: '0 && 會畫出 0', text: '`a && b` 的結果不是 `true` 或 `false`，而是 `a` 或 `b` 本身：`a` 是假值時，結果就是 `a`。`book.stock` 是 0 時，`{book.stock && \'・今天出貨\'}` 的結果是數字 0，React 把它畫成文字。`books.length && <ul>…</ul>` 在空陣列時也一樣。左邊要寫成真正的布林值：`book.stock > 0 &&`，或改用三元運算子 `{book.stock > 0 ? \'・今天出貨\' : null}`。' },
        { type: 'p', text: '到這裡，畫面完全由資料決定：元件收 props、清單用 key、條件決定要畫什麼。但資料還不會變；讓資料隨著使用者的操作改變，是 FE06 的 state 與 FE07 的事件。' },
      ],
    },
  ],
  examples: [],
  exercises: [],
  quiz: [
    {
      id: 'fe05-q1', prompt: '`<h1 className="title">{storeName}</h1>` 這一行 JSX，編譯之後變成什麼？',
      options: [
        '一段 HTML 字串，執行時交給 `innerHTML` 放進頁面',
        '一個函式呼叫 `_jsx("h1", { className: "title", children: storeName })`，它回傳描述元素的物件，React 再依它建立或更新 DOM',
        '原封不動地交給瀏覽器，因為瀏覽器本來就看得懂 JSX',
        '立刻用 `document.createElement(\'h1\')` 建出真正的元素並插進頁面',
      ],
      answer: 1,
      explanation: 'JSX 是語法擴充，編譯器把每個標籤轉成一次 `_jsx(…)` 呼叫（從 `react/jsx-runtime` 匯入），屬性與子元素變成物件的成員，結果是描述元素的 React 元素，由 React 決定怎麼更新 DOM。它不是 HTML 字串，所以不會經過 `innerHTML`，大括號裡的文字也不會被當成 HTML；瀏覽器看不懂 JSX，頁面載入的是編譯後的 JavaScript；`_jsx` 只建立描述，真正的 DOM 元素由 React 在渲染時建立。',
    },
    {
      id: 'fe05-q2', prompt: '下列哪一段 JSX 能通過編譯器的檢查，沒有任何錯誤？',
      options: [
        '`<label for="q">搜尋</label>`',
        '`<img src="cover.svg" alt="封面">`',
        '`<><h2 className="title">新書</h2><p>三本</p></>`',
        '`<p class="note">限量</p>`',
      ],
      answer: 2,
      explanation: 'Fragment `<>…</>` 把兩個元素包成一個根，`className` 是 JSX 的寫法，所以沒有錯誤。`for` 與 `class` 是 HTML 的屬性名稱，JSX 要寫成 `htmlFor` 與 `className`，否則編譯器回報 TS2322，訊息還會問你 `Did you mean …?`；`<img …>` 沒有關閉，是 TS17008，要寫成 `<img … />`。',
    },
    {
      id: 'fe05-q3', prompt: '編譯器在這個元件回報 TS2657：`JSX expressions must have one parent element.`。最好的改法是什麼？',
      code: { language: 'TypeScript', text: 'function Price({ price }: { price: number }) {\n  return (\n    <span>NT$ {price}</span>\n    <span>含稅</span>\n  );\n}' },
      options: [
        '用 Fragment 把兩個 `span` 包起來：`<><span>NT$ {price}</span><span>含稅</span></>`',
        '在兩個 `span` 之間加一個逗號',
        '寫兩個 `return`，各回傳一個 `span`',
        '把第二個 `span` 改成自己關閉的 `<span />`',
      ],
      answer: 0,
      explanation: '一個元件只能回傳一個根元素，Fragment 把兩個 `span` 包成一個，又不在 DOM 裡多加元素（用一個 `span` 或 `p` 包起來也可以）。加逗號會變成 JavaScript 的逗號運算子，編譯器回報左邊沒有作用（TS2695），結果也只剩最後一個 `span`；第一個 `return` 執行完函式就結束，第二個永遠不會執行；`<span />` 只是讓第二個元素沒有內容，兩個並列的根還是在。',
    },
    {
      id: 'fe05-q4', prompt: '同事寫了這個元件，並在 `App` 裡使用它。會發生什麼事？',
      code: { language: 'TypeScript', text: 'function bookCard({ book }: { book: Book }) {\n  return <article>{book.title}</article>;\n}\n\n// App 的回傳值裡\n<bookCard book={tide} />' },
      options: [
        '一切正常：React 不在乎元件名稱的大小寫',
        '小寫開頭的標籤被當成 HTML 元素：編譯器回報 TS2339，頁面上出現一個不認識的 `bookcard` 元素，函式根本沒有被呼叫',
        '瀏覽器自動把標籤改成 `BookCard`，再呼叫函式',
        '這是語法錯誤：編譯器回報 TS17008，頁面上什麼都沒有',
      ],
      answer: 1,
      explanation: 'JSX 看第一個字母：小寫是 HTML 元素，大寫才是元件。`<bookCard />` 會變成 `_jsx("bookCard", …)`，React 建立一個叫 `bookcard` 的元素，不會呼叫 `bookCard` 函式；編譯器也指出 `JSX.IntrinsicElements` 裡沒有 `bookCard`（TS2339）。所以「一切正常」是錯的；瀏覽器不會替你改名；TS17008 是標籤沒有關閉，這個標籤有關閉。把函式改名為 `BookCard` 就好。',
    },
    {
      id: 'fe05-q5', prompt: '`BookCard` 宣告成 `function BookCard({ book }: { book: Book })`。要在 `App` 裡把 `tide` 這本書交給它，該怎麼寫？',
      options: [
        '`<BookCard>{tide}</BookCard>`',
        '在 JSX 的大括號裡直接呼叫 `{BookCard(tide)}`',
        '`<BookCard {tide} />`',
        '`<BookCard book={tide} />`',
      ],
      answer: 3,
      explanation: '標籤的屬性被收成一個 props 物件 `{ book: tide }` 交給函式，`{ book }` 再從裡面取出 `book`，所以寫成 `book={tide}`。放在標籤中間的 `tide` 會變成 `children`，`book` 沒有被交出去，編譯器回報 TS2741；直接呼叫 `BookCard(tide)` 是把書本身當成 props 物件，它沒有 `book` 這個成員（TS2345）；`{tide}` 單獨當屬性不是合法的 JSX，大括號只能寫成 `{...物件}` 的展開。',
    },
    {
      id: 'fe05-q6', prompt: '清單原本是「潮汐的故事、島嶼植物圖鑑、海鳥觀察手冊」。使用者在第一列的欄位打了「送給阿海」，接著按按鈕把書的順序反轉。之後畫面會是？',
      code: { language: 'TypeScript', text: '{books.map((book, index) => (\n  <li key={index}>\n    {book.title} <input aria-label="備註" />\n  </li>\n))}' },
      options: [
        '「送給阿海」跟著「潮汐的故事」移到最後一列',
        '三個欄位全部被清空',
        '「送給阿海」留在第一列，旁邊的書名卻變成「海鳥觀察手冊」',
        '主控台出現警告，提醒 key 不應該用索引',
      ],
      answer: 2,
      explanation: '反轉之後第一列的 key 仍然是 0，React 以為還是同一個 `li`，只把書名換成新的第一本，欄位的 DOM 元素沒有動，打的字就留在第一列，跟錯了書。要讓字跟著書移動，key 要用 `book.id`；欄位被清空是 key 每次都不同（例如 `Math.random()`）時才會發生；React 不會對索引 key 發出警告，課程頁面的 production 版更是一個警告都沒有。',
    },
    {
      id: 'fe05-q7', prompt: '`book.stock` 是 0 時，這個 `p` 會顯示什麼？',
      code: { language: 'TypeScript', text: "<p className=\"ship\">{book.stock && '今天出貨'}</p>" },
      options: [
        '什麼都不顯示，`p` 是空的',
        '「false」',
        '「今天出貨」',
        '「0」',
      ],
      answer: 3,
      explanation: '`&&` 的左邊是假值時，結果就是左邊的值本身：這裡是數字 0，而 React 會把數字畫成文字，所以 `p` 裡出現「0」。如果結果是 `false`，React 不畫任何東西，所以不會顯示「false」，但這裡的結果不是 `false`；也不會顯示「今天出貨」，因為 `&&` 沒有走到右邊。改成 `book.stock > 0 && …` 或三元運算子就不會多出 0。',
    },
    {
      id: 'fe05-q8', prompt: '讀者的書評是 `const text = \'<b>超好看</b>\';`，元件回傳 `<p>{text}</p>`。畫面上會看到什麼？',
      options: [
        '照原樣顯示 `<b>超好看</b>` 這串字，DOM 裡沒有 `b` 元素',
        '粗體的「超好看」',
        '編譯器回報型別錯誤，因為字串裡有標籤',
        'React 把 `<b>` 與 `</b>` 刪掉，只顯示「超好看」',
      ],
      answer: 0,
      explanation: '大括號裡的字串一律當成文字放進 DOM，和 `textContent` 一樣，角括號只是字元，所以畫面上看得到 `<b>`，也就不會被注入。它不會被解析成粗體；型別上這只是一個 `string`，編譯器沒有理由回報錯誤；React 也不會替你刪掉任何字元，原文照樣顯示。',
    },
  ],
  webCode: { examples, exercises },
};
