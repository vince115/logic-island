import type { WebExample, WebExercise, WebFilesPart } from '@/lib/webcode/lesson';
import type { LessonContent } from '../schema';

/*
 * FE06 Props and state (FE-2, engine stage W12: module pages with React). Props as a component's typed, read-only input
 * (an interface, optional props with destructuring defaults, `children: ReactNode`, TS2741 and TS2322 on a page that still
 * runs); state with `useState` (a plain variable is neither remembered nor re-rendered, state is a snapshot, the rules of
 * hooks); updating state (functional updates for two updates in one handler, replacing objects and arrays instead of
 * mutating them: React compares with Object.is); one-way data flow and lifting shared state to the closest common parent,
 * with derived values computed while rendering and local state kept where only one component needs it. The running
 * product is 島嶼書店 (an online bookshop), as in FE01–FE05.
 *
 * Every page is a module page: index.html loads main.tsx, which renders App with createRoot (as in FE05). React runs its
 * production build in the frame (no development warnings), so every point is checked through what the page renders,
 * what it logs and what the compiler says. Every compiler message quoted in the text was confirmed by running it; every
 * diagnostic an example has is named by an `error` check with its file and line.
 * Out of scope (FE06 scope): useEffect, context, reducers, forms, external state libraries.
 */

const lines = (...text: string[]) => text.join('\n');

const HTML = lines('<div id="root"></div>', '<script type="module" src="main.tsx"></script>');
const CSS = lines('body { font-family: sans-serif; margin: 12px; }', 'button { margin-left: 6px; }');
const MAIN = lines(
  "import { createRoot } from 'react-dom/client';",
  "import App from './App';",
  '',
  "createRoot(document.getElementById('root')!).render(<App />);",
);

// ---- examples -------------------------------------------------------------------------------------------------------

const PROPS_CARD = lines(
  'interface BookCardProps {',
  '  title: string;',
  '  price: number;',
  '  discount?: number;',
  '  note?: string;',
  '}',
  '',
  'export function BookCard({ title, price, discount = 1, note }: BookCardProps) {',
  '  const sale = Math.round(price * discount);',
  '  return (',
  '    <li>',
  '      {title}：<span className="price">NT$ {sale}</span>',
  '      {note && <small>（{note}）</small>}',
  '    </li>',
  '  );',
  '}',
);
const PROPS_SHELF = lines(
  "import type { ReactNode } from 'react';",
  '',
  'interface ShelfProps {',
  '  title: string;',
  '  children: ReactNode;',
  '}',
  '',
  'export function Shelf({ title, children }: ShelfProps) {',
  '  return (',
  '    <section>',
  '      <h2>{title}</h2>',
  '      <ul>{children}</ul>',
  '    </section>',
  '  );',
  '}',
);
const PROPS_APP = lines(
  "import { BookCard } from './BookCard';",
  "import { Shelf } from './Shelf';",
  '',
  'export default function App() {',
  '  return (',
  '    <Shelf title="本週新書">',
  '      <BookCard title="潮汐的故事" price={320} />',
  '      <BookCard title="島嶼植物圖鑑" price={480} discount={0.8} />',
  '      <BookCard title="星空觀察手冊" price={360} note="附星座盤" />',
  '      <BookCard title="海風" />',
  '      <BookCard title="燈塔" price="250" />',
  '    </Shelf>',
  '  );',
  '}',
);

const STATE_APP = lines(
  "import { useState } from 'react';",
  '',
  'export default function App() {',
  '  let plain = 0;',
  '  const [count, setCount] = useState(0);',
  '',
  '  function addPlain() {',
  '    plain = plain + 1;',
  "    console.log('變數 plain 變成 ' + plain);",
  '  }',
  '  function addState() {',
  '    setCount(count + 1);',
  "    console.log('剛設定完，count 還是 ' + count);",
  '  }',
  '',
  '  return (',
  '    <>',
  '      <p>變數：<output id="plain">{plain}</output><button type="button" id="add-plain" onClick={addPlain}>變數加一</button></p>',
  '      <p>state：<output id="count">{count}</output><button type="button" id="add-state" onClick={addState}>state 加一</button></p>',
  '    </>',
  '  );',
  '}',
);

const UPDATER_APP = lines(
  "import { useState } from 'react';",
  '',
  'export default function App() {',
  '  const [count, setCount] = useState(0);',
  '',
  '  function addTwoWithValue() {',
  '    setCount(count + 1);',
  '    setCount(count + 1);',
  '  }',
  '  function addTwoWithUpdater() {',
  '    setCount(c => c + 1);',
  '    setCount(c => c + 1);',
  '  }',
  '',
  '  return (',
  '    <>',
  '      <p>購物車裡有 <output id="count">{count}</output> 本</p>',
  '      <button type="button" id="by-value" onClick={addTwoWithValue}>加兩本（寫成 count + 1）</button>',
  '      <button type="button" id="by-updater" onClick={addTwoWithUpdater}>加兩本（函式更新）</button>',
  '    </>',
  '  );',
  '}',
);

const IMMUTABLE_APP = lines(
  "import { useState } from 'react';",
  '',
  'interface Stock { title: string; left: number }',
  '',
  'function MutateStock() {',
  "  const [book, setBook] = useState<Stock>({ title: '潮汐的故事', left: 5 });",
  '  function sell() {',
  '    book.left = book.left - 1;',
  '    setBook(book);',
  "    console.log('直接改：資料裡剩 ' + book.left + ' 本');",
  '  }',
  '  return <p id="mutate">直接改：{book.title} 剩 <output>{book.left}</output> 本<button type="button" onClick={sell}>賣出一本</button></p>;',
  '}',
  '',
  'function ReplaceStock() {',
  "  const [book, setBook] = useState<Stock>({ title: '潮汐的故事', left: 5 });",
  '  function sell() {',
  '    setBook({ ...book, left: book.left - 1 });',
  '  }',
  '  return <p id="replace">換新物件：{book.title} 剩 <output>{book.left}</output> 本<button type="button" onClick={sell}>賣出一本</button></p>;',
  '}',
  '',
  'export default function App() {',
  '  return <><MutateStock /><ReplaceStock /></>;',
  '}',
);

const REVIEWS = lines(
  'export interface Review {',
  '  id: number;',
  '  author: string;',
  '  stars: number;',
  '  text: string;',
  '}',
  '',
  'export const REVIEWS: Review[] = [',
  "  { id: 1, author: '小安', stars: 5, text: '讀完想去看海。' },",
  "  { id: 2, author: '阿哲', stars: 2, text: '後半有點拖。' },",
  "  { id: 3, author: '美玲', stars: 4, text: '照片很美，文字也溫柔。' },",
  "  { id: 4, author: '小雨', stars: 3, text: '適合睡前慢慢讀。' },",
  '];',
);
const STAR_FILTER = lines(
  'interface StarFilterProps {',
  '  value: number;',
  '  onChange: (stars: number) => void;',
  '}',
  '',
  'const OPTIONS = [1, 3, 4];',
  '',
  'export function StarFilter({ value, onChange }: StarFilterProps) {',
  '  return (',
  '    <p id="filter">',
  '      {OPTIONS.map(stars => (',
  '        <button key={stars} type="button" aria-pressed={value === stars} onClick={() => onChange(stars)}>',
  "          {stars === 1 ? '全部' : stars + ' 星以上'}",
  '        </button>',
  '      ))}',
  '    </p>',
  '  );',
  '}',
);
const REVIEW_ITEM = lines(
  "import { useState } from 'react';",
  "import type { Review } from './reviews';",
  '',
  'export function ReviewItem({ review }: { review: Review }) {',
  '  const [open, setOpen] = useState(false);',
  '  return (',
  '    <li>',
  '      {review.author}：{review.stars} 星',
  '      <button type="button" aria-expanded={open} onClick={() => setOpen(o => !o)}>',
  "        {open ? '收起' : '看全文'}",
  '      </button>',
  '      {open && <p>{review.text}</p>}',
  '    </li>',
  '  );',
  '}',
);
const LIFT_APP = lines(
  "import { useState } from 'react';",
  "import { REVIEWS } from './reviews';",
  "import { StarFilter } from './StarFilter';",
  "import { ReviewItem } from './ReviewItem';",
  '',
  'export default function App() {',
  '  const [minStars, setMinStars] = useState(1);',
  '  const shown = REVIEWS.filter(r => r.stars >= minStars);',
  '  return (',
  '    <main>',
  '      <h1>潮汐的故事：讀者書評</h1>',
  '      <StarFilter value={minStars} onChange={setMinStars} />',
  '      <p id="shown">共 {REVIEWS.length} 則，顯示 {shown.length} 則</p>',
  '      <ul>',
  '        {shown.map(r => <ReviewItem key={r.id} review={r} />)}',
  '      </ul>',
  '    </main>',
  '  );',
  '}',
);

const examples: WebExample[] = [
  {
    id: 'fe06-ex-props', title: '用 props 把資料交給元件',
    description: '`BookCard` 的 props 用 `interface` 描述：`title`、`price` 必要，`discount` 可選且預設 1，`note` 可選。`Shelf` 用 `children` 把卡片包進有標題的區塊。App.tsx 的最後兩張卡片故意寫錯：一張少了 `price`，一張把價格寫成文字。',
    files: { html: HTML, css: CSS, modules: { 'main.tsx': MAIN, 'App.tsx': PROPS_APP, 'BookCard.tsx': PROPS_CARD, 'Shelf.tsx': PROPS_SHELF } },
    observe: [
      { check: 'types', error: 2741, file: 'App.tsx', line: 10, label: 'App.tsx 第 10 行：「海風」少了必要的 `price`，編譯器回報 TS2741' },
      { check: 'types', error: 2322, file: 'App.tsx', line: 11, label: 'App.tsx 第 11 行：「燈塔」的 `price` 是文字，編譯器回報 TS2322' },
      { check: 'text', selector: 'li:nth-child(1) .price', text: 'NT$ 320', label: '沒有傳 `discount` 的「潮汐的故事」用了預設值 1：NT$ 320' },
      { check: 'count', selector: 'li small', count: 1, label: '只有傳了 `note` 的「星空觀察手冊」顯示附註' },
      { check: 'text', selector: 'li:nth-child(4) .price', text: 'NT$ NaN', label: '有型別錯誤，頁面照樣執行：少了 `price` 的「海風」顯示 NT$ NaN' },
    ],
  },
  {
    id: 'fe06-ex-state', title: '變數記不住，state 記得住',
    description: '同一個元件裡有一個普通變數 `plain` 和一個 state `count`，各有一個加一的按鈕；兩個處理函式都在主控台印出它們看到的值。',
    files: { html: HTML, css: CSS, modules: { 'main.tsx': MAIN, 'App.tsx': STATE_APP } },
    observe: [
      { do: 'click', selector: '#add-plain' }, { do: 'click', selector: '#add-plain' },
      { check: 'text', selector: '#plain', text: '0', label: '變數加了兩次，畫面上仍是 0：改變數不會重新渲染' },
      { do: 'click', selector: '#add-state' },
      { check: 'text', selector: '#count', text: '1', label: '設定 state 之後重新渲染，畫面的 count 是 1' },
      { check: 'console', lines: ['變數 plain 變成 1', '變數 plain 變成 2', '剛設定完，count 還是 0'], label: '設定完立刻讀 `count`，讀到的仍是這次渲染的 0' },
      { do: 'click', selector: '#add-plain' },
      { check: 'console', lines: ['變數 plain 變成 1', '變數 plain 變成 2', '剛設定完，count 還是 0', '變數 plain 變成 1'], label: '重新渲染之後 `plain` 又從 0 開始：元件函式每次都從頭執行' },
    ],
  },
  {
    id: 'fe06-ex-updater', title: '一個事件裡更新兩次',
    description: '兩個按鈕都想讓數字加二：一個寫兩次 `setCount(count + 1)`，另一個寫兩次函式更新 `setCount(c => c + 1)`。',
    files: { html: HTML, css: CSS, modules: { 'main.tsx': MAIN, 'App.tsx': UPDATER_APP } },
    observe: [
      { check: 'text', selector: '#count', text: '0', label: '一開始是 0' },
      { do: 'click', selector: '#by-value' },
      { check: 'text', selector: '#count', text: '1', label: '寫兩次 `count + 1`：只多 1，兩次讀到的都是 0' },
      { do: 'click', selector: '#by-updater' },
      { check: 'text', selector: '#count', text: '3', label: '函式更新：從 1 變成 3，第二個函式拿到第一個算出的值' },
    ],
  },
  {
    id: 'fe06-ex-immutable', title: '直接改物件，還是換一個新的',
    description: '兩個元件各有一份同樣的庫存 state `{ title, left }`。「直接改」修改原本的物件再交給 `setBook`；「換新物件」用展開語法建立一個新物件。',
    files: { html: HTML, css: CSS, modules: { 'main.tsx': MAIN, 'App.tsx': IMMUTABLE_APP } },
    observe: [
      { do: 'click', selector: '#mutate button' },
      { check: 'text', selector: '#mutate output', text: '5', label: '「直接改」按了賣出，畫面仍是 5' },
      { check: 'console', lines: ['直接改：資料裡剩 4 本'], label: '可是資料裡的 `left` 已經被改成 4：資料和畫面對不上' },
      { do: 'click', selector: '#replace button' },
      { check: 'text', selector: '#replace output', text: '4', label: '「換新物件」按了賣出，畫面變成 4' },
    ],
  },
  {
    id: 'fe06-ex-lift', title: '篩選的 state 提升到 App',
    description: '書評頁：`StarFilter` 只顯示目前的選擇並回報點擊，「目前選幾星」的 state 在它們的共同父元件 `App`，`App` 依它篩選書評。每則書評的「看全文」是 `ReviewItem` 自己的 state。',
    files: { html: HTML, css: CSS, modules: { 'main.tsx': MAIN, 'App.tsx': LIFT_APP, 'StarFilter.tsx': STAR_FILTER, 'ReviewItem.tsx': REVIEW_ITEM, 'reviews.ts': REVIEWS } },
    observe: [
      { check: 'text', selector: '#shown', text: '共 4 則，顯示 4 則', label: '一開始選「全部」，四則都顯示' },
      { do: 'click', selector: '#filter button:nth-child(3)' },
      { check: 'attr', selector: '#filter button:nth-child(3)', name: 'aria-pressed', value: 'true', label: '按「4 星以上」：`App` 的 state 變成 4，`StarFilter` 收到新的 `value`，這個按鈕標成按下' },
      { check: 'count', selector: 'ul > li', count: 2, label: '同一個 state 也決定了清單：只剩 2 則' },
      { check: 'text', selector: '#shown', text: '共 4 則，顯示 2 則', label: '顯示的則數是從篩選結果算出來的' },
      { do: 'click', selector: 'ul > li:first-child button' },
      { check: 'count', selector: 'ul > li p', count: 1, label: '「看全文」只展開那一則：`open` 是 `ReviewItem` 自己的 state' },
    ],
  },
];

// ---- exercises ------------------------------------------------------------------------------------------------------

// Exercise 1: Rating.
const RATING_APP = (tide: string, plants: string) => lines(
  "import { Rating } from './Rating';",
  '',
  'export default function App() {',
  '  return (',
  '    <ul>',
  `      <li id="tide">潮汐的故事 ${tide}</li>`,
  `      <li id="plants">島嶼植物圖鑑 ${plants}</li>`,
  '    </ul>',
  '  );',
  '}',
);
const RATING_FIXED_APP = RATING_APP('<Rating value={3} />', '<Rating value={4} max={6} />');
const RATING_VARIANT_APP = RATING_APP('<Rating value={0} />', '<Rating value={2} max={3} />');
const ratingFile = (signature: string, ...head: string[]) => lines(
  ...head,
  signature,
  "  return <span>{'★'.repeat(value) + '☆'.repeat(max - value)}</span>;",
  '}',
);
const RATING_PROPS = ['interface RatingProps {', '  value: number;', '  max?: number;', '}', ''];

// Exercise 2: CopyCounter.
const COPY_APP = lines(
  "import { CopyCounter } from './CopyCounter';",
  "import { STOCK } from './stock';",
  '',
  'export default function App() {',
  '  return (',
  '    <section>',
  '      <h2>潮汐的故事</h2>',
  '      <p>庫存 {STOCK} 本</p>',
  '      <CopyCounter stock={STOCK} />',
  '    </section>',
  '  );',
  '}',
);
const copyCounter = (add: string[], remove: string[]) => lines(
  "import { useState } from 'react';",
  '',
  'export function CopyCounter({ stock }: { stock: number }) {',
  '  const [copies, setCopies] = useState(1);',
  '',
  '  function add() {',
  ...add.map(s => '    ' + s),
  '  }',
  '  function remove() {',
  ...remove.map(s => '    ' + s),
  '  }',
  '',
  '  return (',
  '    <p>',
  '      <button type="button" id="minus" aria-label="少一本" onClick={remove}>−</button>',
  '      <output id="copies">{copies}</output>',
  '      <button type="button" id="plus" aria-label="多一本" onClick={add}>＋</button>',
  '      <button type="button" id="plus2" aria-label="多兩本" onClick={() => { add(); add(); }}>＋2</button>',
  '    </p>',
  '  );',
  '}',
);

// Exercise 3: the cart that pushes.
const booksModule = (books: [number, string][]) => lines(
  'export interface Book {',
  '  id: number;',
  '  title: string;',
  '}',
  '',
  'export const BOOKS: Book[] = [',
  ...books.map(([id, title]) => `  { id: ${id}, title: '${title}' },`),
  '];',
);
const cartApp = (add: string[], remove: string[]) => lines(
  "import { useState } from 'react';",
  "import { BOOKS, type Book } from './books';",
  '',
  'export default function App() {',
  '  const [cart, setCart] = useState<Book[]>([]);',
  '',
  '  function add(book: Book) {',
  ...add.map(s => '    ' + s),
  '  }',
  '  function remove(id: number) {',
  ...remove.map(s => '    ' + s),
  '  }',
  '',
  '  return (',
  '    <main>',
  '      <ul id="books">',
  '        {BOOKS.map(book => {',
  '          const added = cart.some(b => b.id === book.id);',
  '          return (',
  '            <li key={book.id}>',
  '              {book.title}',
  "              <button type=\"button\" disabled={added} onClick={() => add(book)}>{added ? '已加入' : '加入購物車'}</button>",
  '            </li>',
  '          );',
  '        })}',
  '      </ul>',
  '      <h2 id="count">購物車：{cart.length} 本</h2>',
  '      <ul id="cart">',
  '        {cart.map(book => (',
  '          <li key={book.id}>',
  '            {book.title}',
  '            <button type="button" onClick={() => remove(book.id)}>移除</button>',
  '          </li>',
  '        ))}',
  '      </ul>',
  '    </main>',
  '  );',
  '}',
);
const PUSH_ADD = ['cart.push(book);', 'setCart(cart);'];
const SPLICE_REMOVE = ['const index = cart.findIndex(b => b.id === id);', 'cart.splice(index, 1);', 'setCart(cart);'];

// Exercise 4: lifting the cart.
const dataModule = (books: [number, string, number][]) => lines(
  'export interface Book {',
  '  id: number;',
  '  title: string;',
  '  price: number;',
  '}',
  '',
  'export const BOOKS: Book[] = [',
  ...books.map(([id, title, price]) => `  { id: ${id}, title: '${title}', price: ${price} },`),
  '];',
);
const bookList = (head: string[], signature: string, onClick: string, count: string) => lines(
  ...head,
  signature,
  ...(head.some(h => h.includes('useState')) ? ['  const [cart, setCart] = useState<Book[]>([]);'] : []),
  '  return (',
  '    <ul id="books">',
  '      {books.map(book => (',
  "        <li key={book.id} id={'book-' + book.id}>",
  '          {book.title}（NT$ {book.price}）',
  `          <button type="button" onClick={${onClick}}>加入購物車</button>`,
  `          <span className="count">已加入 {${count}.filter(b => b.id === book.id).length} 本</span>`,
  '        </li>',
  '      ))}',
  '    </ul>',
  '  );',
  '}',
);
const STATE_IMPORTS = ["import { useState } from 'react';", "import type { Book } from './data';", ''];
const LIST_PROPS = ["import type { Book } from './data';", '', 'interface BookListProps {', '  books: Book[];', '  cart: Book[];', '  onAdd: (book: Book) => void;', '}', ''];
const cartSummary = (head: string[], signature: string, body: string[], items: string, onClick: string) => lines(
  ...head,
  signature,
  ...body,
  `  const total = ${items}.reduce((sum, book) => sum + book.price, 0);`,
  '  return (',
  '    <section>',
  `      <p id="summary">購物車：{${items}.length} 本，共 NT$ {total}</p>`,
  `      <button type="button" id="clear" onClick={${onClick}}>清空購物車</button>`,
  '    </section>',
  '  );',
  '}',
);
const SUMMARY_PROPS = ["import type { Book } from './data';", '', 'interface CartSummaryProps {', '  items: Book[];', '  onClear: () => void;', '}', ''];
const liftApp = (head: string[], body: string[], list: string, summary: string) => lines(
  ...head,
  "import { BookList } from './BookList';",
  "import { CartSummary } from './CartSummary';",
  '',
  'export default function App() {',
  ...body,
  '  return (',
  '    <main>',
  '      <h1>島嶼書店</h1>',
  `      ${list}`,
  `      ${summary}`,
  '    </main>',
  '  );',
  '}',
);
const LIFTED_APP = liftApp(
  ["import { useState } from 'react';", "import { BOOKS, type Book } from './data';"],
  ['  const [cart, setCart] = useState<Book[]>([]);', '', '  function add(book: Book) {', '    setCart(c => [...c, book]);', '  }', ''],
  '<BookList books={BOOKS} cart={cart} onAdd={add} />',
  '<CartSummary items={cart} onClear={() => setCart([])} />',
);
const LIFTED_LIST = bookList(LIST_PROPS, 'export function BookList({ books, cart, onAdd }: BookListProps) {', '() => onAdd(book)', 'cart');
const LIFTED_SUMMARY = cartSummary(SUMMARY_PROPS, 'export function CartSummary({ items, onClear }: CartSummaryProps) {', [], 'items', 'onClear');
const lifted = (files: Partial<Record<'App.tsx' | 'BookList.tsx' | 'CartSummary.tsx', string>>): WebFilesPart => ({
  modules: { 'App.tsx': LIFTED_APP, 'BookList.tsx': LIFTED_LIST, 'CartSummary.tsx': LIFTED_SUMMARY, ...files },
});

const exercises: WebExercise[] = [
  {
    id: 'fe06-x-rating', title: '替評分元件寫上 props 的型別',
    statement: 'main.tsx 與 App.tsx 不能改：App.tsx 用 `<Rating value={3} />` 與 `<Rating value={4} max={6} />` 顯示兩本書的評分。請完成 Rating.tsx 匯出的 `Rating` 元件。它的 props 有 `value`（數字，必要）與 `max`（數字，可以不給，不給時是 5）；畫面是 `value` 個實心星「★」接著 `max - value` 個空心星「☆」，例如 `value` 是 3、`max` 是 5 時顯示「★★★☆☆」，不加其他文字。目前的 `Rating` 沒有替 props 寫型別：編譯器在 Rating.tsx 回報 TS7031（解構出來的成員隱含 `any`），也從解構推論出 `value` 與 `max` 都是必要的 prop，所以 App.tsx 沒傳 `max` 的那一行得到 TS2741。檢查會確認：所有模組都沒有型別錯誤、`value` 傳文字 `"3"` 會被拒絕，以及兩本書顯示的星星。另一個頁面會用其他的評分再檢查一次。',
    hints: [
      '先替 props 寫一個型別，例如 `interface RatingProps { … }`：`value` 是 `number`；`max` 可以不給，名稱後面要加 `?`。',
      '不給 `max` 時要用 5：在參數的解構裡寫預設值，`max` 在函式裡就一定是數字。',
      '`export function Rating({ value, max = 5 }: RatingProps) { … }`，星星的組法可以沿用原本那一行。',
    ],
    explanation: '`RatingProps` 說明了這個元件的輸入：`value` 必要、`max?` 可選。解構裡的 `max = 5` 在沒有傳 `max`（值是 `undefined`）時生效，所以函式裡的 `max` 型別是 `number`，`max - value` 不會出錯；App.tsx 的兩種寫法因此都被接受。因為 `value` 宣告成 `number`，`<Rating value="3" />` 被回報 TS2322。把型別寫成 `type RatingProps = { … }`、直接寫在參數後面，或寫 `props: RatingProps` 再用 `props.max ?? 5`，都一樣正確。',
    fixed: { html: HTML, css: CSS, modules: { 'main.tsx': MAIN, 'App.tsx': RATING_FIXED_APP } },
    starter: { modules: { 'Rating.tsx': ratingFile('export function Rating({ value, max }) {', '// 替 props 寫上型別：value 是數字；max 是數字，可以不給，不給時是 5') } },
    solution: { modules: { 'Rating.tsx': ratingFile('export function Rating({ value, max = 5 }: RatingProps) {', ...RATING_PROPS) } },
    steps: [
      { check: 'types', clean: true, label: '所有模組都沒有型別錯誤：App.tsx 有傳與沒傳 `max` 的兩種寫法都被接受' },
      { check: 'types', rejects: "import { Rating } from './Rating';\nconst bad = <Rating value=\"3\" />;", code: 2322, label: '把文字 "3" 傳給 `value` 會被拒絕（TS2322）' },
      { check: 'text', selector: '#tide', text: '潮汐的故事 ★★★☆☆', label: '沒有傳 `max` 的「潮汐的故事」顯示三實兩空的五顆星' },
      { check: 'text', selector: '#plants', text: '島嶼植物圖鑑 ★★★★☆☆', label: '`max` 是 6 的「島嶼植物圖鑑」顯示四實兩空的六顆星' },
    ],
    variants: [{
      title: '其他的評分',
      fixed: { modules: { 'App.tsx': RATING_VARIANT_APP } },
      steps: [
        { check: 'text', selector: '#tide', text: '潮汐的故事 ☆☆☆☆☆', label: '0 顆星，滿分 5' },
        { check: 'text', selector: '#plants', text: '島嶼植物圖鑑 ★★☆', label: '2 顆星，滿分 3' },
      ],
    }],
    mistakes: [
      {
        files: { modules: { 'Rating.tsx': ratingFile('export function Rating({ value, max = 5 }: any) {') } },
        why: '把 props 寫成 `any`，TS7031 與 TS2741 都消失了，星星也正確，但 `any` 關掉了所有檢查：`<Rating value="3" />` 被接受，`value` 傳錯型別要到畫面出錯時才會發現。props 的型別就是元件的使用說明，要寫出每個成員。',
      },
      {
        files: { modules: { 'Rating.tsx': ratingFile('export function Rating({ value, max }: RatingProps) {', ...RATING_PROPS) } },
        why: '`max?` 寫了，卻沒有在解構裡給預設值：沒傳 `max` 時它是 `undefined`，編譯器在 `max - value` 回報 TS18048（`\'max\' is possibly \'undefined\'.`），畫面上的「潮汐的故事」也少了空心星，因為 `undefined - 3` 是 `NaN`，`\'☆\'.repeat(NaN)` 是空字串。',
      },
    ],
  },
  {
    id: 'fe06-x-copies', title: '買幾本：不少於 0，不多於庫存',
    statement: 'main.tsx、App.tsx 與 stock.ts 不能改：App.tsx 把庫存 `stock`（這一頁是 3）傳給 CopyCounter.tsx 的 `CopyCounter`。`#copies` 顯示要買幾本，一開始是 1。請改寫 `add` 與 `remove` 兩個函式：按 `#minus` 少一本，但不會少於 0；按 `#plus` 多一本，但不會多於 `stock`。`#plus2` 的處理函式連續呼叫兩次 `add()`：從 0 按一次要變成 2；從 2 按一次，因為庫存是 3，要停在 3。目前的寫法讓 `#plus2` 只多一本，數字也會變成負的。請用函式更新（把一個函式交給 `setCopies`）完成，`#plus2` 的處理函式保持原樣。檢查依序按兩次 `#minus`、兩次 `#plus2`、一次 `#plus`，每一步之後看 `#copies`。另一個頁面會把庫存改成 5 再檢查一次。',
    hints: [
      '同一個事件裡呼叫兩次 `setCopies(copies + 1)`，兩次讀到的 `copies` 都是這次渲染的值。改成 `setCopies(c => …)`，第二個函式拿到的是第一個算出的結果。',
      '上下限也要寫在函式裡面，用拿到的 `c` 判斷：`Math.min(…, stock)` 不超過庫存，`Math.max(…, 0)` 不低於 0。',
      '`add` 寫成 `setCopies(c => Math.min(c + 1, stock));`，`remove` 寫成 `setCopies(c => Math.max(c - 1, 0));`。',
    ],
    explanation: '`#plus2` 在同一個事件裡呼叫兩次 `add()`。函式更新會排隊：React 依序執行，每個函式拿到前一個算出的值，所以從 0 開始是 0 → 1 → 2；從 2 開始是 2 → 3 → 3，`Math.min` 讓第二次停在庫存。上下限寫在更新函式裡面，判斷用的是最新的值，而不是這次渲染的快照。另外在數量到達上下限時停用按鈕（例如 `disabled={copies >= stock}`）也是好的做法，但函式裡的上下限仍然需要：`copies` 是 2 時「＋2」還能按，按一次就加兩次。',
    fixed: { html: HTML, css: CSS, modules: { 'main.tsx': MAIN, 'App.tsx': COPY_APP, 'stock.ts': 'export const STOCK = 3;' } },
    starter: { modules: { 'CopyCounter.tsx': copyCounter(['setCopies(copies + 1);'], ['setCopies(copies - 1);']) } },
    solution: { modules: { 'CopyCounter.tsx': copyCounter(['setCopies(c => Math.min(c + 1, stock));'], ['setCopies(c => Math.max(c - 1, 0));']) } },
    steps: [
      { check: 'types', clean: true, label: '所有模組都沒有型別錯誤' },
      { check: 'types', rejects: "import { CopyCounter } from './CopyCounter';\nconst bad = <CopyCounter stock=\"3\" />;", code: 2322, label: '把文字傳給 `stock` 會被拒絕（TS2322）' },
      { do: 'click', selector: '#minus' }, { do: 'click', selector: '#minus' },
      { check: 'text', selector: '#copies', text: '0', label: '從 1 少兩次：停在 0，不會變成負數' },
      { do: 'click', selector: '#plus2' },
      { check: 'text', selector: '#copies', text: '2', label: '從 0 按一次「＋2」：變成 2' },
      { do: 'click', selector: '#plus2' },
      { check: 'text', selector: '#copies', text: '3', label: '從 2 再按一次「＋2」：停在庫存 3' },
      { do: 'click', selector: '#plus' },
      { check: 'text', selector: '#copies', text: '3', label: '已經是庫存的數量，再多一本仍是 3' },
    ],
    variants: [{
      title: '庫存 5 本',
      fixed: { modules: { 'stock.ts': 'export const STOCK = 5;' } },
      steps: [
        { do: 'click', selector: '#plus2' },
        { check: 'text', selector: '#copies', text: '3', label: '從 1 按「＋2」是 3' },
        { do: 'click', selector: '#plus2' }, { do: 'click', selector: '#plus2' },
        { check: 'text', selector: '#copies', text: '5', label: '停在庫存 5' },
        { do: 'click', selector: '#minus' },
        { check: 'text', selector: '#copies', text: '4', label: '少一本是 4' },
      ],
    }],
    mistakes: [
      {
        files: { modules: { 'CopyCounter.tsx': copyCounter(['setCopies(Math.min(copies + 1, stock));'], ['setCopies(Math.max(copies - 1, 0));']) } },
        why: '上下限寫對了，但沒有用函式更新：`#plus2` 呼叫兩次 `add()`，兩次讀到的 `copies` 都是這次渲染的 0，於是設定了兩次 1，結果只多一本。新的值要依舊的值算時，交給 `setCopies` 一個函式。',
      },
      {
        files: { modules: { 'CopyCounter.tsx': copyCounter(['if (copies < stock) setCopies(c => c + 1);'], ['if (copies > 0) setCopies(c => c - 1);']) } },
        why: '用了函式更新，上限卻寫在外面的 `if`：`if` 讀的是這次渲染的快照。`copies` 是 2 時，兩次 `add()` 都看到 2 < 3，排了兩個加一，結果變成 4，超過庫存。判斷要用更新函式拿到的最新值，寫在函式裡面。',
      },
    ],
  },
  {
    id: 'fe06-x-cart', title: '加入與移除：換一個新陣列',
    statement: 'main.tsx 與 books.ts 不能改。App.tsx 的購物車是一個 `Book[]` 的 state：按書單 `#books` 裡的「加入購物車」，書應該出現在 `#cart`，那本書的按鈕變成停用的「已加入」，`#count` 顯示「購物車：N 本」；按 `#cart` 裡的「移除」，那本書離開購物車。現在按了都沒有反應，主控台也沒有錯誤：`add` 用 `push`、`remove` 用 `splice` 直接修改了 state 的陣列。請改寫這兩個函式，讓它們交給 `setCart` 一個新的陣列；畫面的元素保持原樣。檢查依序加入第 2 本、第 1 本，再移除購物車裡的第一本。另一個頁面會用其他的書再檢查一次。',
    hints: [
      'React 用 `Object.is` 比較新舊 state：`push` 之後交給 `setCart` 的還是同一個陣列，所以被當成沒有改變。',
      '加入可以用展開語法 `[...cart, book]` 產生新陣列；移除可以用 `filter` 留下 `id` 不是要移除的那幾本。',
      '`setCart([...cart, book]);` 與 `setCart(cart.filter(b => b.id !== id));`',
    ],
    explanation: '`[...cart, book]` 是一個新陣列，裡面是原本的書加上新的一本；`cart.filter(b => b.id !== id)` 也回傳新陣列，留下其他的書。新陣列和舊的不是同一個，React 就會重新渲染，書單的按鈕、`#count` 與 `#cart` 都依新的陣列畫出來。寫成函式更新 `setCart(c => [...c, book])`、用 `cart.concat(book)`，或先複製再修改複製品（`const next = [...cart]; next.splice(i, 1); setCart(next);`）也一樣正確：重點是原本的陣列從頭到尾沒有被改過。',
    fixed: { html: HTML, css: CSS, modules: { 'main.tsx': MAIN, 'books.ts': booksModule([[1, '潮汐的故事'], [2, '島嶼植物圖鑑'], [3, '星空觀察手冊']]) } },
    starter: { modules: { 'App.tsx': cartApp(PUSH_ADD, SPLICE_REMOVE) } },
    solution: { modules: { 'App.tsx': cartApp(['setCart([...cart, book]);'], ['setCart(cart.filter(b => b.id !== id));']) } },
    steps: [
      { check: 'types', clean: true, label: '所有模組都沒有型別錯誤' },
      { do: 'click', selector: '#books li:nth-child(2) button' },
      { check: 'count', selector: '#cart li', count: 1, label: '加入第 2 本之後，購物車清單有 1 本' },
      { do: 'click', selector: '#books li:nth-child(1) button' },
      { check: 'text', selector: '#count', text: '購物車：2 本', label: '再加入第 1 本，`#count` 顯示 2 本' },
      { check: 'attr', selector: '#books li:nth-child(2) button', name: 'disabled', label: '已加入的書，按鈕變成停用' },
      { do: 'click', selector: '#cart li:first-child button' },
      { check: 'count', selector: '#cart li', count: 1, label: '移除購物車裡的第一本之後剩 1 本' },
      { check: 'text', selector: '#cart li', text: '潮汐的故事', match: 'includes', label: '留下的是後來加入的「潮汐的故事」' },
    ],
    variants: [{
      title: '其他的書',
      fixed: { modules: { 'books.ts': booksModule([[4, '海風'], [5, '燈塔'], [6, '海鳥觀察手冊'], [7, '島嶼小吃地圖']]) } },
      steps: [
        { do: 'click', selector: '#books li:nth-child(3) button' }, { do: 'click', selector: '#books li:nth-child(4) button' },
        { check: 'text', selector: '#count', text: '購物車：2 本', label: '加入兩本' },
        { do: 'click', selector: '#cart li:first-child button' },
        { check: 'text', selector: '#cart li', text: '島嶼小吃地圖', match: 'includes', label: '移除先加入的那本' },
      ],
    }],
    mistakes: [
      {
        files: { modules: { 'App.tsx': cartApp(['setCart([...cart, book]);'], SPLICE_REMOVE) } },
        why: '`add` 改好了，`remove` 還在用 `splice`：`splice` 和 `push` 一樣會修改原本的陣列，交給 `setCart` 的仍是同一個，按「移除」畫面不會變。下一次加入書時，被 `splice` 改過的陣列才突然顯示出來。',
      },
      {
        files: { modules: { 'App.tsx': cartApp(['const next = cart;', 'next.push(book);', 'setCart(next);'], ['const next = cart;', 'next.splice(cart.findIndex(b => b.id === id), 1);', 'setCart(next);']) } },
        why: '`const next = cart;` 不是複製，只是讓另一個名字指向同一個陣列：`next.push(book)` 改的就是 state 本身，交給 `setCart` 的也還是同一個陣列。要複製得寫 `[...cart]`，或直接用回傳新陣列的寫法。',
      },
    ],
  },
  {
    id: 'fe06-x-lift', title: '把購物車提升到 App',
    statement: 'main.tsx 與 data.ts 不能改。書單 `BookList` 與購物車摘要 `CartSummary` 是兄弟元件，都在 `App` 裡。購物車的 state 現在在 `BookList`：按「加入購物車」，那本書的「已加入 N 本」會增加，`CartSummary` 卻一直是 0 本，它的「清空購物車」也只清得到自己那一份空的 state。請把購物車的 state 提升到 `App`：`App` 保存購物車裡的書（`Book[]`），用 props 把資料往下傳，把「加入」與「清空」做成回呼函式往下傳。`CartSummary` 的 props 必須是 `items`（購物車裡的書，`Book[]`）與 `onClear`（不帶參數、沒有回傳值的函式），本數與合計由 `items` 算出來；`BookList` 的 props 由你決定。畫面的元素、id 與 class 保持原樣：`#summary` 顯示「購物車：N 本，共 NT$ 合計」，每本書 `#book-編號` 裡的 `.count` 顯示「已加入 N 本」，`#clear` 清空購物車。檢查依序加入第 1 本、第 3 本、再一次第 3 本，然後按 `#clear`。另一個頁面會用其他的書再檢查一次。',
    hints: [
      '先找出誰需要購物車：`BookList` 要算每本書加入了幾本，`CartSummary` 要算本數與合計。它們最近的共同父元件是 `App`，`useState<Book[]>([])` 就寫在那裡，兩個子元件裡的 `useState` 都刪掉。',
      '`App` 把購物車交給兩個子元件，並交給 `BookList` 一個「加入一本書」的函式、交給 `CartSummary` 一個「清空」的函式；子元件在按鈕的 `onClick` 裡呼叫它們。',
      '`<BookList books={BOOKS} cart={cart} onAdd={book => setCart(c => [...c, book])} />` 與 `<CartSummary items={cart} onClear={() => setCart([])} />`，再替兩個子元件的 props 寫上 `interface`。',
    ],
    explanation: '購物車只有一份，放在兩個子元件最近的共同父元件 `App`。資料往下：`BookList` 從 props 拿到購物車，算出每本書加入了幾本；`CartSummary` 從 `items` 算出本數與合計，這些衍生值都不另存成 state。事件往上：按鈕呼叫 `App` 交下來的 `onAdd` 與 `onClear`，由 `App` 換成新的陣列，重新渲染時兩個子元件拿到同一份新資料，所以「已加入」、摘要與清空永遠一致。`BookList` 改成接收每本書的本數、或接收一個 `countOf(id)` 函式也一樣正確，只要購物車的 state 只有 `App` 這一份。',
    fixed: { html: HTML, css: CSS, modules: { 'main.tsx': MAIN, 'data.ts': dataModule([[1, '潮汐的故事', 320], [2, '島嶼植物圖鑑', 480], [3, '星空觀察手冊', 360]]) } },
    starter: { modules: {
      'App.tsx': liftApp(["import { BOOKS } from './data';"], [], '<BookList books={BOOKS} />', '<CartSummary />'),
      'BookList.tsx': bookList(STATE_IMPORTS, 'export function BookList({ books }: { books: Book[] }) {', '() => setCart([...cart, book])', 'cart'),
      'CartSummary.tsx': cartSummary(STATE_IMPORTS, 'export function CartSummary() {', ['  // 這一份購物車和 BookList 的是兩份不同的 state', '  const [items, setItems] = useState<Book[]>([]);'], 'items', '() => setItems([])'),
    } },
    solution: lifted({}),
    steps: [
      { check: 'types', clean: true, label: '所有模組都沒有型別錯誤' },
      { check: 'types', accepts: "import { CartSummary } from './CartSummary';\nconst el = <CartSummary items={[{ id: 9, title: '海風', price: 250 }]} onClear={() => {}} />;", label: '`CartSummary` 從 props 接收 `items`（書的陣列）與 `onClear`' },
      { check: 'types', rejects: "import { CartSummary } from './CartSummary';\nconst bad = <CartSummary onClear={() => {}} />;", code: 2741, label: '少了 `items` 的 `CartSummary` 會被拒絕（TS2741）' },
      { do: 'click', selector: '#book-1 button' }, { do: 'click', selector: '#book-3 button' }, { do: 'click', selector: '#book-3 button' },
      { check: 'text', selector: '#summary', text: '購物車：3 本，共 NT$ 1040', label: '加入三次之後，摘要顯示 3 本與合計' },
      { check: 'text', selector: '#book-3 .count', text: '已加入 2 本', label: '書單上第 3 本顯示已加入 2 本' },
      { do: 'click', selector: '#clear' },
      { check: 'text', selector: '#book-3 .count', text: '已加入 0 本', label: '按「清空購物車」之後，書單上的數字也回到 0' },
    ],
    variants: [{
      title: '其他的書',
      fixed: { modules: { 'data.ts': dataModule([[1, '海風', 250], [2, '燈塔', 300], [3, '海鳥觀察手冊', 420]]) } },
      steps: [
        { do: 'click', selector: '#book-2 button' }, { do: 'click', selector: '#book-2 button' }, { do: 'click', selector: '#book-1 button' },
        { check: 'text', selector: '#summary', text: '購物車：3 本，共 NT$ 850', label: '摘要的合計' },
        { check: 'text', selector: '#book-2 .count', text: '已加入 2 本', label: '書單上的本數' },
        { do: 'click', selector: '#clear' },
        { check: 'text', selector: '#summary', text: '購物車：0 本，共 NT$ 0', label: '清空之後的摘要' },
      ],
    }],
    mistakes: [
      {
        files: lifted({ 'CartSummary.tsx': cartSummary(['import { useState } from \'react\';', ...SUMMARY_PROPS], 'export function CartSummary({ items, onClear }: CartSummaryProps) {', ['  const [list] = useState(items);'], 'list', 'onClear') }),
        why: '`App` 有了購物車，`CartSummary` 卻用 `useState(items)` 把 props 複製成自己的 state：`useState` 的參數只在第一次渲染時使用，之後 `App` 傳來新的 `items`，`list` 仍是第一次的空陣列，摘要停在 0 本。要顯示父元件的資料，直接用 props。',
      },
      {
        files: lifted({ 'App.tsx': LIFTED_APP.replace(' cart={cart}', ''), 'BookList.tsx': bookList(STATE_IMPORTS,'export function BookList({ books, onAdd }: { books: Book[]; onAdd: (book: Book) => void }) {', '() => { setCart([...cart, book]); onAdd(book); }', 'cart') }),
        why: '`App` 有了購物車，`BookList` 卻還留著自己的一份，加入時兩份一起更新，看起來都對；按「清空購物車」只清掉 `App` 的那一份，書單上的「已加入 2 本」留了下來。同一份資料只能有一個 state，其他元件從 props 讀它。',
      },
    ],
  },
];

export const FE06: LessonContent = {
  lessonId: 'FE06',
  motivation: '島嶼書店的頁面不只把資料畫出來：按下「加入購物車」，書單上的「已加入」和頁面上的合計要一起改變。這一課學 React 元件之間的資料怎麼流動：用 props 把資料交給子元件，用 state 記住會變動的資料，再把兩個元件都需要的 state 提升到共同的父元件，讓它們永遠顯示同一份資料。',
  sections: [
    {
      id: 'fe06-props', title: 'Props：父元件交給子元件的資料',
      blocks: [
        { type: 'p', text: 'FE05 用函式元件與 JSX 描述畫面：元件是大寫開頭、回傳 JSX 的函式，`BookCard({ book }: { book: Book })` 從參數拿到要顯示的書，清單用 `map` 搭配穩定的 `key`，條件渲染用 `&&`、三元運算子或提早 `return`。那一課的元件只把拿到的資料畫出來，自己不記住任何會變的東西。這一課補上另外兩件事：元件之間怎麼傳資料，以及會變的資料放在哪裡。' },
        { type: 'p', text: '父元件在 JSX 標籤上寫的屬性，React 會收成一個物件，交給子元件函式當第一個參數，這個物件叫 props（properties 的縮寫）。`<BookCard title="潮汐的故事" price={320} />` 等於讓 `BookCard` 拿到 `{ title: \'潮汐的故事\', price: 320 }`：文字可以直接寫在引號裡，數字、陣列、物件和函式要放在 `{}` 裡。用 FE03 的 `interface` 描述 props 的形狀，編譯器就會檢查每一個使用這個元件的地方：少了必要的 prop、型別不對、多了元件沒有宣告的 prop，都會被指出來。' },
        { type: 'p', text: '名稱後面加 `?` 的是可選的 prop。要給它預設值，就在參數的解構裡寫 `discount = 1`：沒有傳 `discount` 時（它的值是 `undefined`），函式裡拿到的是 1，型別也從 `number | undefined` 變回 `number`。沒有預設值的可選 prop，使用前要先判斷，例如 `{note && <small>…</small>}`。還有一個特別的 prop：寫在元件的開始與結束標籤之間的內容會成為 `children`，型別通常寫成 React 的 `ReactNode`（任何能渲染的東西）。下面的 `Shelf` 就用它把一排 `BookCard` 包進有標題的區塊。' },
        { type: 'example', id: 'fe06-ex-props' },
        { type: 'p', text: '這一頁的 main.tsx 和 FE05 一樣用 `createRoot` 渲染 `App`。瀏覽器不直接執行 .tsx：編譯器先檢查所有模組，再把它們轉成 JavaScript，頁面跑的是轉譯後的程式。App.tsx 故意寫錯了兩張卡片。第 10 行少了 `price`，編譯器回報 TS2741：`Property \'price\' is missing in type \'{ title: string; }\' but required in type \'BookCardProps\'.`，訊息先寫出你實際傳了什麼（只有 `title`），再說 `BookCardProps` 要求 `price`。第 11 行把價格寫成文字 `"250"`，得到 TS2322：`Type \'string\' is not assignable to type \'number\'.`。' },
        { type: 'p', text: '再看預覽：有型別錯誤，頁面照樣執行，因為轉譯不等型別檢查（FE02 說過）。「海風」顯示 NT$ NaN，因為 `undefined` 乘上 1 不是數字。「燈塔」碰巧顯示正確，因為 `"250" * 1` 會被 JavaScript 轉成數字；但只要哪天改成 `price + 30`，就會變成文字相接的 25030。「島嶼植物圖鑑」傳了 `discount={0.8}`，顯示八折後的 384；只有「星空觀察手冊」傳了 `note`，所以只有它有括號裡的附註。' },
        { type: 'callout', tone: 'warning', title: '子元件不要修改 props', text: 'props 是父元件交給你的資料，子元件只讀不寫。想顯示折扣後的價格，就用 props 算出新的值（`const sale = Math.round(price * discount)`），不要寫 `price = price * 0.8` 或 `props.price = 400`。如果在 props 介面的成員前加上 FE03 的 `readonly`，後者會得到 TS2540（`Cannot assign to \'price\' because it is a read-only property.`）；React 的開發版也會把 props 物件凍結（這一課的頁面用的是 production 版，不會凍結）。更根本的原因是：子元件偷偷改了自己拿到的值，父元件和其他用同一份資料的元件都不知道，畫面又會對不上。' },
      ],
    },
    {
      id: 'fe06-state', title: 'State：元件自己記住、會變動的資料',
      blocks: [
        { type: 'p', text: 'props 是別人給的，元件自己不改。可是有些資料就是會在元件裡改變：購物車裡有幾本書、書評展開了沒有、篩選選了哪一項。直覺的寫法是在元件裡放一個變數，按鈕按一下就加一，但這行不通，原因有兩個：改變數不會讓 React 重新渲染（re-render，也就是再呼叫一次元件函式、依結果更新畫面）；就算因為別的原因重新渲染了，元件函式從頭執行，`let plain = 0` 又把它設回 0。' },
        { type: 'p', text: '`useState` 就是為這件事準備的。`const [count, setCount] = useState(0);` 向 React 要一格會被記住的資料，這叫 state（狀態）。它回傳一個陣列：第一個元素是這次渲染的值，第二個是設定函式（setter）；括號裡的 0 是初始值，只在第一次渲染時使用。呼叫 `setCount(1)` 是請 React 記下新的值並重新渲染：React 再呼叫一次 `App`，這次 `useState` 交出的就是 1，畫面跟著更新。' },
        { type: 'example', id: 'fe06-ex-state' },
        { type: 'p', text: '先按兩次「變數加一」：主控台印出 `plain` 變成 1、2，畫面卻一直是 0，因為沒有任何東西請 React 重新渲染。再按「state 加一」：畫面的 `count` 變成 1，主控台卻印出「剛設定完，count 還是 0」。這是 state 最讓人意外的地方：state 像一張快照（snapshot），每一次渲染裡的 `count` 都是固定的值，`setCount` 不會改掉這次渲染裡的變數，只是安排下一次渲染用新的值。最後再按一次「變數加一」：主控台印出的又是 1，因為重新渲染時 `App` 從頭執行，`plain` 被重新設成了 0。' },
        { type: 'table', head: ['比較', 'props', 'state'], rows: [
          ['從哪裡來', '父元件在 JSX 標籤上傳進來', '元件自己用 `useState` 建立'],
          ['誰能改變它', '只有父元件（傳不同的值進來）', '只有這個元件（呼叫設定函式）'],
          ['改變之後', '子元件拿到新的 props，重新渲染', '這個元件和它底下的子元件重新渲染'],
          ['島嶼書店的例子', '書名、價格、篩選目前選的值', '購物車的內容、書評展開了沒有'],
        ] },
        { type: 'p', text: '`useState` 這類以 `use` 開頭的函式叫 Hook。React 不是用名字、而是用呼叫的順序分辨一個元件裡的好幾個 state：第一個呼叫的 `useState` 是第一格，第二個是第二格。所以 Hook 有兩條規則：只在元件函式的最上層呼叫，不放進 `if`、迴圈或內層函式裡；每次渲染都以同樣的順序呼叫同樣多個。把 `useState` 寫在 `if (open) { … }` 裡，條件一變，順序就錯開，元件會拿到錯位的 state，或在渲染時出錯。' },
      ],
    },
    {
      id: 'fe06-updates', title: '更新 state：依舊值計算，換成新的',
      blocks: [
        { type: 'p', text: '因為 state 是快照，同一個處理函式裡寫兩次 `setCount(count + 1)`，兩次讀到的都是這次渲染的 `count`。`count` 是 0 時，就是設定了兩次 1，結果是 1 而不是 2。React 會把同一個事件裡的幾次設定收集起來，事件處理完才重新渲染一次，所以中間不存在「已經是 1 的 count」。新的值要依舊的值計算時，改傳一個函式：`setCount(c => c + 1)`。這叫函式更新（updater function）：React 依序執行排隊的函式，每一個拿到的 `c` 都是前一個算完的結果。' },
        { type: 'example', id: 'fe06-ex-updater' },
        { type: 'p', text: '按「加兩本（寫成 count + 1）」，數字從 0 變成 1；再按「加兩本（函式更新）」，從 1 變成 3。拆開看第二個按鈕：第一個函式拿到 1、回傳 2，第二個拿到 2、回傳 3。新的值是從舊的值算出來的（加一、減一、`true` 與 `false` 互換）就用函式更新；新的值和舊的值無關時（例如清空成 0），直接傳值就好。' },
        { type: 'p', text: 'state 是物件或陣列時還有第二條規則：不要修改它，要換一個新的。React 判斷 state 有沒有改變的方法是用 `Object.is` 比較新舊值；對物件和陣列來說，比的是「是不是同一個」，不看裡面的內容。先修改原本的物件、再把它交給設定函式，新舊值是同一個物件，React 就當成沒有改變，略過這次重新渲染。' },
        { type: 'example', id: 'fe06-ex-immutable' },
        { type: 'p', text: '在「直接改」那一行按「賣出一本」：主控台說資料裡剩 4 本，畫面卻還是 5，資料和畫面又對不上了。「換新物件」那一行用展開語法 `{ ...book, left: book.left - 1 }` 複製出一個新物件，只改 `left`，畫面立刻變成 4。直接修改更麻煩的地方是它不一定一直看不到：只要這個元件之後因為別的 state 重新渲染，被改掉的值就會突然出現，看起來像畫面「慢了一步」。陣列也一樣，下表是常見操作的兩種寫法。' },
        { type: 'table', head: ['要做的事', '直接修改（不要用在 state）', '產生新的值（用這個）'], rows: [
          ['加入一項', '`cart.push(book)`', '`[...cart, book]`'],
          ['移除一項', '`cart.splice(i, 1)`', '`cart.filter(b => b.id !== id)`'],
          ['修改其中一項', '`cart[0].qty = 2`', '`cart.map(b => b.id === id ? { ...b, qty: 2 } : b)`'],
          ['排序', '`cart.sort(byPrice)`', '`[...cart].sort(byPrice)`'],
          ['修改物件的一個屬性', '`book.left = 4`', '`{ ...book, left: 4 }`'],
        ] },
        { type: 'callout', tone: 'warning', title: 'const 擋不住修改，編譯器也不會提醒', text: '`const [cart, setCart]` 的 `const` 只表示 `cart` 這個名字不能指向別的陣列，陣列的內容仍然改得動：`cart.push(book)` 沒有型別錯誤，也沒有執行錯誤，只是畫面不更新。`const next = cart;` 也不是複製，只是多一個名字指向同一個陣列。展開語法只複製一層：物件裡還有物件時，要改的那一層也得複製。把 state 裡的物件與陣列一律當成唯讀的，每次更新都產生新的值。' },
      ],
    },
    {
      id: 'fe06-lifting', title: '單向資料流與狀態提升',
      blocks: [
        { type: 'p', text: 'React 的資料只往一個方向流：從父元件經由 props 流向子元件，這叫單向資料流（one-way data flow）。子元件要改變資料時，不是自己動手，而是呼叫父元件用 props 交給它的回呼函式，例如 `onChange(4)`；擁有 state 的元件決定怎麼改，改完重新渲染，新的值再經由 props 流下來。這和 FE01 的「資料往下、事件往上」是同一條規則，只是現在由 React 負責重新渲染。' },
        { type: 'p', text: '那 state 該放在哪個元件？看哪些元件需要它。下面的書評頁有兩個地方都需要「目前選了幾星」：`StarFilter` 要標出被選的按鈕，`App` 畫的書評清單要依它篩選。如果把這個 state 放在 `StarFilter` 裡，`App` 讀不到它，因為資料只會從父元件往下流，不會往上或往旁邊。所以把它往上移到需要它的地方最近的共同父元件，也就是 `App`，再用 props 交給 `StarFilter`，這叫狀態提升（lifting state up）。' },
        { type: 'example', id: 'fe06-ex-lift' },
        { type: 'p', text: '按「4 星以上」：`StarFilter` 呼叫 `onChange(4)`，執行的是 `App` 的 `setMinStars`；`App` 重新渲染時，被選的按鈕得到 `aria-pressed="true"`（可以在 DOM 樹裡看到），清單只剩 2 則，上方的文字也變成「顯示 2 則」。`onChange={setMinStars}` 直接把設定函式當成回呼函式交下去，因為它正好是「收一個數字」的函式。`StarFilter` 自己沒有 state，只顯示 `value`、回報點擊，所以同一個元件放到別的頁面，也能接上別的 state。' },
        { type: 'table', head: ['元件', '自己的 state', '收到的 props', '怎麼回報'], rows: [
          ['App', '`minStars`（篩選的星數）', '沒有', '不需要回報'],
          ['StarFilter', '沒有', '`value`、`onChange`', '呼叫 `onChange(星數)`'],
          ['ReviewItem', '`open`（這一則展開了沒有）', '`review`', '只改自己的 `open`'],
        ] },
        { type: 'p', text: '`ReviewItem` 的「看全文」用的是它自己的 state `open`：只有這一則書評需要知道自己展開了沒有，沒有別的元件要讀它，所以它留在 `ReviewItem` 裡。按第一則的「看全文」，只有那一則出現內文。不要把每一個 state 都提到最上層：`App` 會塞滿和它無關的細節，而且每點一下，整頁都要重新渲染。state 放在「所有需要它的元件最近的共同父元件」，不要更高。' },
      ],
    },
    {
      id: 'fe06-placement', title: '資料放在哪一層：一份檢查清單',
      blocks: [
        { type: 'p', text: '設計一個畫面的資料流時，先把畫面上會出現的資料列出來，再一項一項問下面的問題。最常被忘記的是第三個：書評頁的「顯示 2 則」是篩選結果的長度，購物車的本數和合計是從購物車的內容算出來的。這些衍生值（derived value）在渲染時現算就好，不要另外存成 state：多存一份，就得記得每次一起更新，忘了一次就對不上，這正是 FE01 第一節的問題。' },
        { type: 'list', ordered: true, items: [
          '它是父元件傳進來、這個元件不會改的嗎？那是 props。',
          '它會因為使用者的操作而改變嗎？不會的話，它不是 state，是常數或 props。',
          '它能從已有的 props 或 state 算出來嗎？能的話，在渲染時計算，不存成 state。',
          '剩下的才是 state。找出所有需要讀它的元件，放在它們最近的共同父元件；只有一個元件需要時，就放在那個元件裡。',
          '需要改變它的子元件，從父元件拿到回呼函式，在事件裡呼叫。',
        ] },
        { type: 'p', text: '用這份清單看島嶼書店的購物車：書單是固定的資料；「購物車裡有哪些書」會因為點擊而改變，是 state；每本書的「已加入 N 本」、摘要的本數與合計都能從購物車算出來，不是 state；書單和摘要都要讀購物車，所以它放在兩者的共同父元件 `App`；書單的「加入」和摘要的「清空」是 `App` 交下去的回呼函式。最後一個練習就照這張清單動手改。當同一份 state 要穿過很多層元件時，React 還有其他工具，之後的課程會介紹；它們都建立在這一課的 props 與回呼函式之上。' },
        { type: 'callout', tone: 'warning', title: '不要把 props 複製成 state', text: '`const [list] = useState(items);` 看起來是「把資料存起來」，其實 `useState` 的參數只在第一次渲染時使用：之後父元件傳來新的 `items`，這個元件的 state 仍是第一次那一份，畫面停在舊資料。子元件要顯示父元件的資料，直接用 props。只有刻意只要「初始值」時（例如表單一開始的內容），才把 prop 當成 `useState` 的初始值，並在名稱上說清楚，例如 `initialItems`。' },
      ],
    },
  ],
  examples: [],
  exercises: [],
  quiz: [
    {
      id: 'fe06-q1', prompt: '`BookCard` 的 props 型別是 `{ title: string; price: number }`。`App` 裡寫了 `<BookCard title="海風" />`，會發生什麼事？',
      options: [
        '編譯器沒有意見，`price` 會自動變成 0',
        '編譯器回報 TS2741（少了必要的 `price`），但頁面照樣執行，元件拿到的 `price` 是 `undefined`',
        '頁面完全不會執行，要等型別錯誤修好才會渲染',
        '`BookCard` 會被略過，不出現在畫面上',
      ],
      answer: 1,
      explanation: '`price` 沒有 `?`，是必要的 prop，少了它，編譯器在使用元件的那一行回報 TS2741。型別檢查不會擋住執行：轉譯不等型別檢查，頁面照樣渲染，元件拿到的 `price` 是 `undefined`。沒有傳的 prop 不會自動變成 0，要在解構裡寫預設值才有；React 也不會因為少了 prop 就略過元件，它照樣呼叫元件函式。',
    },
    {
      id: 'fe06-q2', prompt: '`<Rating value={2} />` 渲染時，函式裡的 `max` 是多少？',
      code: { language: 'TypeScript', text: 'function Rating({ value, max = 5 }: { value: number; max?: number }) {\n  // …\n}' },
      options: [
        '`undefined`，因為沒有傳',
        '`0`',
        '編譯錯誤：可選的 prop 不能有預設值',
        '`5`',
      ],
      answer: 3,
      explanation: '沒有傳 `max` 時，props 物件裡的 `max` 是 `undefined`，解構的預設值就在這時生效，所以 `max` 是 5，型別也是 `number` 而不是 `number | undefined`。只有沒寫預設值時才會拿到 `undefined`；預設值是寫出來的 5，不是 0；`max?:` 搭配解構的預設值正是可選 prop 的常見寫法，不是錯誤。',
    },
    {
      id: 'fe06-q3', prompt: '`count` 目前是 0。按下按鈕之後，主控台印出什麼？畫面顯示什麼？',
      code: { language: 'TypeScript', text: 'function handleClick() {\n  setCount(count + 1);\n  console.log(count);\n}' },
      options: [
        '主控台印出 0，畫面顯示 1',
        '主控台印出 1，畫面顯示 1',
        '主控台印出 0，畫面顯示 0',
        '主控台印出 1，畫面顯示 2',
      ],
      answer: 0,
      explanation: 'state 是這次渲染的快照：`setCount(count + 1)` 不會改掉這次渲染裡的 `count`，只是請 React 用 1 重新渲染，所以 `console.log` 印出 0。重新渲染後 `useState` 交出 1，畫面顯示 1。印出 1 是以為設定函式會立刻改變數；畫面停在 0 是以為設定 state 不會重新渲染；2 則是把一次設定算成了兩次。',
    },
    {
      id: 'fe06-q4', prompt: '`copies` 目前是 0。`handleAddTwo` 執行一次之後，畫面顯示幾本？',
      code: { language: 'TypeScript', text: 'function addOne() {\n  setCopies(copies + 1);\n}\nfunction handleAddTwo() {\n  addOne();\n  addOne();\n}' },
      options: [
        '2，因為 `addOne` 被呼叫了兩次',
        '0，因為同一個事件裡的兩次設定會互相抵銷',
        '1，因為兩次都讀到這次渲染的 `copies`（0），都設定成 1',
        '不一定，要看瀏覽器執行得多快',
      ],
      answer: 2,
      explanation: '兩次 `addOne` 都在同一次渲染裡執行，讀到的 `copies` 都是 0，所以是設定了兩次 1；React 處理完事件再重新渲染一次，結果是 1。改成 `setCopies(c => c + 1)`，第二個函式會拿到第一個算出的 1，結果才是 2。兩次設定不會互相抵銷，只是後面的值蓋過前面；結果也和瀏覽器的速度無關，每次都一樣。',
    },
    {
      id: 'fe06-q5', prompt: '按下「加入」之後，購物車清單沒有出現新的書，主控台也沒有錯誤。原因是什麼？',
      code: { language: 'TypeScript', text: 'const [cart, setCart] = useState<Book[]>([]);\nfunction add(book: Book) {\n  cart.push(book);\n  setCart(cart);\n}' },
      options: [
        '`const` 宣告的陣列不能 `push`，所以這一行沒有作用',
        '`setCart` 只接受函式，必須寫成 `setCart(c => c)`',
        '`cart` 被修改之後仍是同一個陣列，React 用 `Object.is` 比較，認為沒有改變而略過重新渲染',
        '`useState` 的陣列只能在初始值裡設定一次',
      ],
      answer: 2,
      explanation: 'React 判斷 state 有沒有改變，比的是新舊值是不是同一個：`push` 改的是原本的陣列，交給 `setCart` 的還是它，於是 React 略過重新渲染。改成 `setCart([...cart, book])` 產生新陣列就好。`const` 只禁止讓名字指向別的值，不禁止修改內容，`push` 確實執行了；設定函式可以直接收值，也可以收函式；state 的陣列隨時可以換成新的。',
    },
    {
      id: 'fe06-q6', prompt: '兄弟元件 `BookList`（有「加入購物車」按鈕）與 `CartSummary`（顯示合計）都要用到購物車的內容。購物車的 state 應該放在哪裡？',
      options: [
        '放在兩者最近的共同父元件，把購物車用 props 交給兩者，把「加入」做成回呼函式交給 `BookList`',
        '放在 `BookList`，`CartSummary` 用 `import` 讀取 `BookList` 的 state',
        '兩個元件各放一份 state，加入時兩份都更新',
        '放在模組最上層的一個陣列變數，兩個元件都直接讀寫',
      ],
      answer: 0,
      explanation: '兄弟元件之間不能互相讀 state，資料只會從父元件往下流，所以把 state 提升到最近的共同父元件，再以 props 交給兩者，子元件用回呼函式回報「加入」。state 屬於畫面上的某一個元件，不能從另一個模組 `import`；各放一份要靠自己同步，清空時就會對不上；模組裡的普通變數改了，不會讓 React 重新渲染。',
    },
    {
      id: 'fe06-q7', prompt: '父元件每次加入書都會傳新的 `items` 下來，這個元件的本數卻一直停在第一次的數字。問題在哪裡？',
      code: { language: 'TypeScript', text: 'function CartSummary({ items }: { items: Book[] }) {\n  const [list] = useState(items);\n  return <p>購物車：{list.length} 本</p>;\n}' },
      options: [
        '`items` 應該宣告成 `readonly Book[]`',
        '`useState` 少了型別參數 `<Book[]>`',
        'JSX 的 `<p>` 裡不能放運算式',
        '`useState(items)` 的 `items` 只是初始值，只在第一次渲染時使用；應該直接用 `items.length`',
      ],
      answer: 3,
      explanation: '`useState` 的參數只在元件第一次渲染時被讀取，之後 React 交出的是它記住的值，所以父元件傳來新的 `items`，`list` 也不會跟著變。要顯示父元件的資料就直接用 props，本數這種算得出來的值也不需要 state。`readonly` 只管能不能修改，和更新無關；`useState(items)` 會從 `items` 推論出 `Book[]`，不缺型別；JSX 的 `{}` 裡本來就放運算式。',
    },
    {
      id: 'fe06-q8', prompt: '下面哪一種寫法違反了 Hook 的規則？',
      options: [
        '在元件函式的最上層連續呼叫三次 `useState`',
        "在元件裡寫 `if (showNote) { const [note, setNote] = useState(''); }`",
        '在事件處理函式裡呼叫 `setCount`',
        '把 `useState` 的設定函式用 props 交給子元件',
      ],
      answer: 1,
      explanation: 'React 依呼叫順序分辨一個元件裡的每個 state，所以 Hook 只能在元件的最上層、每次渲染以相同的順序呼叫。放在 `if` 裡，`showNote` 一變，`useState` 的個數與順序就跟著變，state 會錯位或在渲染時出錯。最上層連續呼叫幾次都可以；在事件處理函式裡呼叫的是設定函式，不是 Hook；把設定函式當成回呼函式交下去也是常見寫法。',
    },
  ],
  webCode: { examples, exercises },
};
