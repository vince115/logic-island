import type { WebExample, WebExercise, WebFilesPart, WebRoute, WebStep } from '@/lib/webcode/lesson';
import type { LessonContent } from '../schema';

/*
 * FE09 State management and data flow (FE-3, engine stage W12: module pages with React). Where each piece of state
 * belongs (local UI state, shared client state, server state, URL state; a rule table that ends in "global" as the last
 * resort, and what making everything global costs: re-renders, coupling, harder tests); useReducer with actions as a
 * discriminated union, a pure reducer, a `never` default that also throws, and the reducer called as a plain function;
 * prop drilling replaced by Context with a `null` default and a custom hook that throws outside its provider, combined
 * with a reducer, and the re-render cost of a context value; server state as a copy (one provider instead of a custom
 * hook per component, refresh after a POST, stale-while-revalidate in words); and a hand-written module-level store with
 * useSyncExternalStore. The running product is 島嶼書店, as in FE01–FE08.
 *
 * Every page is a module page (index.html names main.tsx; React is the production build, so every claim is checked
 * through what the page renders, logs, requests and what the compiler says). Render order is shown with console lines:
 * production React renders each component once per update (no Strict Mode double call). The engine was probed before
 * writing: useReducer, createContext, useSyncExternalStore and a second root with `onUncaughtError` (exercise 2 uses it
 * to show the error a hook throws outside its provider) all run without console errors. Every compiler code and message
 * quoted in the text was confirmed by running it. Only react and react-dom are imported: no state or data libraries.
 * Out of scope (FE09): Redux, Zustand or any library API, Next.js data fetching, Suspense.
 */

/** A module or a page written as it appears in the editor. The pages' own code never uses template literals. */
const code = (text: TemplateStringsArray) => text.raw[0].replace(/^\n/, '').replace(/\n$/, '');
/** A small edit of a reference file, failing loudly when the text to replace is not there. */
const swap = (text: string, from: string, to: string) => {
  if (!text.includes(from)) throw new Error(`FE09: "${from}" is not in the file`);
  return text.replace(from, to);
};

const ENTRY = '<script type="module" src="main.tsx"></script>';
const ROOT_PAGE = ['<div id="root"></div>', ENTRY].join('\n');
const MAIN = code`
import { createRoot } from 'react-dom/client';
import App from './App';

createRoot(document.getElementById('root')!).render(<App />);`;
const CSS = code`
body {
  font-family: sans-serif;
  margin: 12px;
  line-height: 1.5;
}
header {
  display: flex;
  gap: 8px;
  align-items: center;
}
button {
  margin-left: 6px;
}
ul {
  padding-left: 20px;
}
input[type="number"] {
  width: 4em;
  margin-left: 6px;
}
aside,
#top {
  border: 1px solid #c9d3e0;
  border-radius: 8px;
  padding: 4px 12px;
  margin: 8px 0;
}
.loading,
.refreshing,
#outside {
  color: #555;
}
[role="alert"] {
  color: #b03a2e;
}`;

interface ShopBook { id: number; title: string; price: number }
const booksModule = (books: ShopBook[]) => [
  'export interface Book {',
  '  id: number;',
  '  title: string;',
  '  price: number;',
  '}',
  '',
  'export const BOOKS: Book[] = [',
  ...books.map(b => `  { id: ${b.id}, title: '${b.title}', price: ${b.price} },`),
  '];',
].join('\n');
const SHOP_BOOKS: ShopBook[] = [
  { id: 1, title: '潮汐的故事', price: 320 },
  { id: 2, title: '島嶼植物圖鑑', price: 480 },
  { id: 3, title: '星空觀察手冊', price: 360 },
  { id: 4, title: '海風與燈塔', price: 280 },
];
const BOOKS = booksModule(SHOP_BOOKS);

// ---- example 1: where each piece of state lives ----------------------------------------------------------------------

const WHERE_APP = code`
import { useState } from 'react';
import { BookList } from './BookList';
import { Header } from './Header';
import type { Book } from './books';

export default function App() {
  const [cart, setCart] = useState<Book[]>([]);
  console.log('App 渲染');
  return (
    <>
      <Header cart={cart} />
      <BookList onAdd={book => setCart([...cart, book])} />
    </>
  );
}`;
const WHERE_HEADER = code`
import { useState } from 'react';
import type { Book } from './books';

function MenuButton() {
  const [open, setOpen] = useState(false);
  console.log('MenuButton 渲染');
  return (
    <button type="button" id="menu" aria-expanded={open} onClick={() => setOpen(!open)}>
      {open ? '關閉選單' : '選單'}
    </button>
  );
}

function CartBadge({ cart }: { cart: Book[] }) {
  console.log('CartBadge 渲染');
  return <span id="badge">購物車 {cart.length} 本</span>;
}

// Header 自己用不到 cart，只是把它轉交給 CartBadge
export function Header({ cart }: { cart: Book[] }) {
  console.log('Header 渲染');
  return (
    <header>
      <MenuButton />
      <CartBadge cart={cart} />
    </header>
  );
}`;
const WHERE_LIST = code`
import { useState } from 'react';
import { BOOKS, type Book } from './books';

export function BookList({ onAdd }: { onAdd: (book: Book) => void }) {
  const [query, setQuery] = useState('');
  console.log('BookList 渲染');
  const shown = BOOKS.filter(book => book.title.includes(query.trim()));
  return (
    <section>
      <label htmlFor="search">搜尋書名</label>
      <input id="search" value={query} onChange={e => setQuery(e.target.value)} />
      <ul>
        {shown.map(book => (
          <li key={book.id}>
            {book.title} <button type="button" onClick={() => onAdd(book)}>加入購物車</button>
          </li>
        ))}
      </ul>
    </section>
  );
}`;
const FIRST_RENDER = ['App 渲染', 'Header 渲染', 'MenuButton 渲染', 'CartBadge 渲染', 'BookList 渲染'];

// ---- example 2: the cart reducer -------------------------------------------------------------------------------------

const CART = code`
import type { Book } from './books';

export interface CartLine {
  book: Book;
  quantity: number;
}
export interface CartState {
  lines: CartLine[];
}

export type CartAction =
  | { type: 'add'; book: Book }
  | { type: 'remove'; id: number }
  | { type: 'setQuantity'; id: number; quantity: number }
  | { type: 'clear' };

export function cartReducer(state: CartState, action: CartAction): CartState {
  switch (action.type) {
    case 'add': {
      const inCart = state.lines.some(line => line.book.id === action.book.id);
      if (!inCart) return { lines: [...state.lines, { book: action.book, quantity: 1 }] };
      return { lines: state.lines.map(line => (line.book.id === action.book.id ? { ...line, quantity: line.quantity + 1 } : line)) };
    }
    case 'remove':
      return { lines: state.lines.filter(line => line.book.id !== action.id) };
    case 'setQuantity':
      return { lines: state.lines.map(line => (line.book.id === action.id ? { ...line, quantity: Math.max(1, action.quantity) } : line)) };
    case 'clear':
      return { lines: [] };
    default: {
      const unexpected: never = action;
      throw new Error('不認得的動作：' + JSON.stringify(unexpected));
    }
  }
}

export function summary(state: CartState): string {
  const count = state.lines.reduce((sum, line) => sum + line.quantity, 0);
  const total = state.lines.reduce((sum, line) => sum + line.book.price * line.quantity, 0);
  return count + ' 本，共 NT$ ' + total;
}`;
const REDUCER_MAIN = code`
import { createRoot } from 'react-dom/client';
import App from './App';
import { BOOKS } from './books';
import { cartReducer, summary, type CartState } from './cart';

// reducer 是普通的函式：不必有畫面，直接呼叫就能檢查結果
const empty: CartState = { lines: [] };
const once = cartReducer(empty, { type: 'add', book: BOOKS[0] });
const twice = cartReducer(once, { type: 'add', book: BOOKS[0] });
const three = cartReducer(twice, { type: 'setQuantity', id: 1, quantity: 3 });
console.log('加一次：' + summary(once) + '；同一本再加一次：' + summary(twice));
console.log('改成 3 本：' + summary(three));
console.log('傳進去的 empty 仍是：' + summary(empty));

createRoot(document.getElementById('root')!).render(<App />);`;
const REDUCER_APP = code`
import { useReducer } from 'react';
import { BOOKS } from './books';
import { cartReducer, summary } from './cart';

export default function App() {
  const [cart, dispatch] = useReducer(cartReducer, { lines: [] });
  return (
    <main>
      <ul id="books">
        {BOOKS.map(book => (
          <li key={book.id}>
            {book.title} <button type="button" onClick={() => dispatch({ type: 'add', book })}>加入</button>
          </li>
        ))}
      </ul>
      <h2 id="summary">購物車：{summary(cart)}</h2>
      <ul id="cart">
        {cart.lines.map(line => (
          <li key={line.book.id}>
            {line.book.title}
            <input type="number" min={1} aria-label={line.book.title + ' 的數量'} value={line.quantity}
              onChange={e => dispatch({ type: 'setQuantity', id: line.book.id, quantity: Number(e.target.value) })} />
            <button type="button" onClick={() => dispatch({ type: 'remove', id: line.book.id })}>移除</button>
          </li>
        ))}
      </ul>
      <button type="button" id="clear" onClick={() => dispatch({ type: 'clear' })}>清空購物車</button>
    </main>
  );
}`;

// ---- example 3: Context with a reducer ---------------------------------------------------------------------------------

const CART_CONTEXT = code`
import { createContext, useContext, useReducer, type Dispatch, type ReactNode } from 'react';
import { cartReducer, type CartAction, type CartState } from './cart';

interface CartContextValue {
  cart: CartState;
  dispatch: Dispatch<CartAction>;
}

const CartContext = createContext<CartContextValue | null>(null);

export function CartProvider({ children }: { children: ReactNode }) {
  const [cart, dispatch] = useReducer(cartReducer, { lines: [] });
  return <CartContext.Provider value={{ cart, dispatch }}>{children}</CartContext.Provider>;
}

export function useCart(): CartContextValue {
  const value = useContext(CartContext);
  if (value === null) throw new Error('useCart 必須放在 CartProvider 裡面使用');
  return value;
}`;
const CONTEXT_APP = code`
import { BookList } from './BookList';
import { CartProvider } from './CartContext';
import { Header } from './Header';

export default function App() {
  console.log('App 渲染');
  return (
    <CartProvider>
      <Header />
      <BookList />
    </CartProvider>
  );
}`;
const CONTEXT_HEADER = code`
import { useState } from 'react';
import { summary } from './cart';
import { useCart } from './CartContext';

function MenuButton() {
  const [open, setOpen] = useState(false);
  console.log('MenuButton 渲染');
  return (
    <button type="button" id="menu" aria-expanded={open} onClick={() => setOpen(!open)}>
      {open ? '關閉選單' : '選單'}
    </button>
  );
}

function CartBadge() {
  const { cart } = useCart();
  console.log('CartBadge 渲染');
  return <span id="badge">購物車：{summary(cart)}</span>;
}

export function Header() {
  console.log('Header 渲染');
  return (
    <header>
      <MenuButton />
      <CartBadge />
    </header>
  );
}`;
const CONTEXT_LIST = code`
import { BOOKS } from './books';
import { useCart } from './CartContext';

export function BookList() {
  const { dispatch } = useCart();
  console.log('BookList 渲染');
  return (
    <ul id="books">
      {BOOKS.map(book => (
        <li key={book.id}>
          {book.title} <button type="button" onClick={() => dispatch({ type: 'add', book })}>加入購物車</button>
        </li>
      ))}
    </ul>
  );
}`;

// ---- example 4: one copy of the server's book list --------------------------------------------------------------------

const SERVER_BOOKS = code`
export interface Book {
  id: number;
  title: string;
  reviews: number;
}

export type BooksState =
  | { status: 'loading' }
  | { status: 'success'; books: Book[] }
  | { status: 'error'; message: string };

export async function fetchBooks(): Promise<Book[]> {
  const response = await fetch('/api/books');
  if (!response.ok) throw new Error('書單載入失敗（' + response.status + '）');
  return response.json();
}`;
const SERVER_CONTEXT = code`
import { createContext, useContext, useEffect, useState, type ReactNode } from 'react';
import { fetchBooks, type BooksState } from './books';

interface BooksValue {
  state: BooksState;
  refresh: () => void;
}

const BooksContext = createContext<BooksValue | null>(null);

export function BooksProvider({ children }: { children: ReactNode }) {
  const [state, setState] = useState<BooksState>({ status: 'loading' });
  const [version, setVersion] = useState(0);

  useEffect(() => {
    let ignore = false;
    fetchBooks().then(
      books => { if (!ignore) setState({ status: 'success', books }); },
      (error: Error) => { if (!ignore) setState({ status: 'error', message: error.message }); },
    );
    return () => { ignore = true; };
  }, [version]);

  function refresh() {
    setState({ status: 'loading' });
    setVersion(v => v + 1);
  }

  return <BooksContext.Provider value={{ state, refresh }}>{children}</BooksContext.Provider>;
}

export function useBooks(): BooksValue {
  const value = useContext(BooksContext);
  if (value === null) throw new Error('useBooks 必須放在 BooksProvider 裡面使用');
  return value;
}`;
const SERVER_TOP = code`
import { useBooks } from './BooksContext';

export function TopBook() {
  const { state } = useBooks();
  if (state.status === 'loading') return <p id="top" className="loading">載入中…</p>;
  if (state.status === 'error') return <p id="top" role="alert">{state.message}</p>;
  const top = state.books.reduce((best, book) => (book.reviews > best.reviews ? book : best));
  return <p id="top">評價最多：{top.title}（{top.reviews} 則書評）</p>;
}`;
const SERVER_LIST = code`
import { useBooks } from './BooksContext';

export function BookList() {
  const { state, refresh } = useBooks();
  return (
    <section id="list">
      <h2>書單</h2>
      <button type="button" id="refresh" onClick={refresh}>重新整理</button>
      {state.status === 'loading' && <p className="loading">載入中…</p>}
      {state.status === 'error' && <p role="alert">{state.message}</p>}
      {state.status === 'success' && (
        <ul>
          {state.books.map(book => <li key={book.id}>{book.title}：{book.reviews} 則書評</li>)}
        </ul>
      )}
    </section>
  );
}`;
const SERVER_APP = code`
import { BookList } from './BookList';
import { BooksProvider } from './BooksContext';
import { TopBook } from './TopBook';

export default function App() {
  return (
    <BooksProvider>
      <TopBook />
      <BookList />
    </BooksProvider>
  );
}`;
interface ReviewedBook { id: number; title: string; reviews: number }
const SERVER_DATA: ReviewedBook[] = [
  { id: 1, title: '潮汐的故事', reviews: 3 },
  { id: 2, title: '島嶼植物圖鑑', reviews: 5 },
  { id: 3, title: '星空觀察手冊', reviews: 2 },
];
const booksRoute = (body: unknown, status = 200): WebRoute => ({ method: 'GET', path: '/api/books', status, body });

// ---- example 5: a hand-written store -----------------------------------------------------------------------------------

const STORE = code`
import { useSyncExternalStore } from 'react';

type Listener = () => void;

// 資料放在 React 外面：模組裡的一個變數，和一份要通知的清單
let saved: number[] = [];
const listeners = new Set<Listener>();

export const wishlist = {
  subscribe(listener: Listener): () => void {
    listeners.add(listener);
    return () => { listeners.delete(listener); };
  },
  getSnapshot(): number[] {
    return saved;
  },
  toggle(id: number): void {
    saved = saved.includes(id) ? saved.filter(x => x !== id) : [...saved, id];
    listeners.forEach(listener => listener());
  },
};

export function useWishlist(): number[] {
  return useSyncExternalStore(wishlist.subscribe, wishlist.getSnapshot);
}`;
const STORE_APP = code`
import { BOOKS } from './books';
import { useWishlist, wishlist } from './store';

function WishCount() {
  const saved = useWishlist();
  console.log('WishCount 渲染');
  return <p id="count">想讀清單：{saved.length} 本</p>;
}

function WishButton({ id }: { id: number }) {
  const saved = useWishlist().includes(id);
  return (
    <button type="button" aria-pressed={saved} onClick={() => wishlist.toggle(id)}>
      {saved ? '已在想讀清單' : '加入想讀'}
    </button>
  );
}

export default function App() {
  console.log('App 渲染');
  return (
    <main>
      <WishCount />
      <ul>
        {BOOKS.map(book => <li key={book.id}>{book.title} <WishButton id={book.id} /></li>)}
      </ul>
    </main>
  );
}`;

const BOGUS_PROBE = "import { cartReducer } from './cart';\ncartReducer({ lines: [] }, { type: 'bogus' });";

const examples: WebExample[] = [
  {
    id: 'fe09-ex-where', title: '每份狀態放在需要它的地方',
    description: '頁首有選單按鈕 `MenuButton` 與購物車數量 `CartBadge`，下方是可以搜尋的 `BookList`。選單的開關是 `MenuButton` 自己的 state，搜尋文字是 `BookList` 自己的，購物車放在兩者的共同父元件 `App`。每個元件渲染時都在主控台印出一行。',
    files: { html: ROOT_PAGE, css: CSS, modules: { 'App.tsx': WHERE_APP, 'Header.tsx': WHERE_HEADER, 'BookList.tsx': WHERE_LIST, 'books.ts': BOOKS, 'main.tsx': MAIN } },
    observe: [
      { check: 'console', lines: FIRST_RENDER, label: '第一次渲染：五個元件各執行一次' },
      { do: 'click', selector: '#menu' },
      { do: 'input', selector: '#search', value: '海' },
      { check: 'console', lines: [...FIRST_RENDER, 'MenuButton 渲染', 'BookList 渲染'], label: '按「選單」只多了 `MenuButton`，在搜尋欄打字只多了 `BookList`：區域狀態只讓擁有它的元件重新渲染' },
      { do: 'click', selector: '#root li:first-child button' },
      { check: 'text', selector: '#badge', text: '購物車 1 本', label: '加入購物車：`App` 的 state 改變，頁首的數量變成 1' },
      { check: 'console', lines: [...FIRST_RENDER, 'MenuButton 渲染', 'BookList 渲染', ...FIRST_RENDER], label: '`App` 的 state 一變，`App` 和它底下的四個元件全部重新渲染，連用不到購物車的 `MenuButton` 也是' },
    ],
  },
  {
    id: 'fe09-ex-reducer', title: '購物車的 reducer',
    description: 'cart.ts 用判別聯集寫出購物車的四種動作，`cartReducer` 依 `action.type` 回傳新的 state。main.tsx 在渲染之前，先把 reducer 當成普通的函式呼叫幾次，把結果印在主控台；App.tsx 用 `useReducer` 把它接上畫面。',
    files: { html: ROOT_PAGE, css: CSS, modules: { 'cart.ts': CART, 'App.tsx': REDUCER_APP, 'main.tsx': REDUCER_MAIN, 'books.ts': BOOKS } },
    observe: [
      { check: 'console', lines: ['加一次：1 本，共 NT$ 320；同一本再加一次：2 本，共 NT$ 640', '改成 3 本：3 本，共 NT$ 960', '傳進去的 empty 仍是：0 本，共 NT$ 0'], label: '不經過畫面直接呼叫 reducer：同一本加兩次是 2 本，傳進去的 `empty` 沒有被改' },
      { check: 'types', rejects: BOGUS_PROBE, code: 2322, label: '不存在的動作 `{ type: \'bogus\' }` 被編譯器拒絕（TS2322）' },
      { do: 'click', selector: '#books li:nth-child(1) button' }, { do: 'click', selector: '#books li:nth-child(1) button' },
      { do: 'click', selector: '#books li:nth-child(2) button' },
      { check: 'text', selector: '#summary', text: '購物車：3 本，共 NT$ 1120', label: '按「加入」三次：每次都 `dispatch` 一個 `add`，同一本書變成 2 本' },
      { do: 'input', selector: '#cart li:first-child input', value: '4' },
      { do: 'click', selector: '#cart li:nth-child(2) button' },
      { check: 'text', selector: '#summary', text: '購物車：4 本，共 NT$ 1280', label: '把第一本改成 4 本、移除第二本：`setQuantity` 與 `remove` 也由同一個 reducer 處理' },
      { do: 'click', selector: '#clear' },
      { check: 'text', selector: '#summary', text: '購物車：0 本，共 NT$ 0', label: '按「清空購物車」：`clear` 回傳空的購物車' },
    ],
  },
  {
    id: 'fe09-ex-context', title: '用 Context 與 reducer 共用購物車',
    description: '和第一節同一家書店，購物車改由 CartContext.tsx 的 `CartProvider` 保存：它用 `useReducer` 管理購物車，透過 Context 提供 `{ cart, dispatch }`。`CartBadge` 與 `BookList` 用 `useCart()` 讀取，`Header` 不再轉交任何 props。每個元件渲染時都在主控台印出一行。',
    files: { html: ROOT_PAGE, css: CSS, modules: { 'CartContext.tsx': CART_CONTEXT, 'App.tsx': CONTEXT_APP, 'Header.tsx': CONTEXT_HEADER, 'BookList.tsx': CONTEXT_LIST, 'cart.ts': CART, 'books.ts': BOOKS, 'main.tsx': MAIN } },
    observe: [
      { check: 'console', lines: FIRST_RENDER, label: '第一次渲染：五個元件各執行一次' },
      { check: 'types', accepts: "import { Header } from './Header';\nconst el = <Header />;", label: '`Header` 沒有任何 props：探針 `<Header />` 被編譯器接受' },
      { check: 'types', rejects: "import { useCart } from './CartContext';\nfunction Probe() {\n  const { dispatch } = useCart();\n  dispatch({ type: 'bogus' });\n  return null;\n}", code: 2322, label: '經過 Context 拿到的 `dispatch` 仍然有型別：`{ type: \'bogus\' }` 被拒絕（TS2322）' },
      { do: 'click', selector: '#books li:nth-child(1) button' },
      { check: 'text', selector: '#badge', text: '購物車：1 本，共 NT$ 320', label: '在書單按「加入購物車」，頁首的 `CartBadge` 跟著更新' },
      { check: 'console', lines: [...FIRST_RENDER, 'CartBadge 渲染', 'BookList 渲染'], label: '只有呼叫了 `useCart()` 的 `CartBadge` 與 `BookList` 重新渲染；`App`、`Header` 與 `MenuButton` 沒有' },
    ],
  },
  {
    id: 'fe09-ex-server', title: '兩個元件共用一份書單',
    description: '`BooksProvider` 取得一次書單並保存，`TopBook`（書評最多的書）與 `BookList`（每本書的書評數）都用 `useBooks()` 讀同一份；「重新整理」呼叫 `refresh()`。這個模擬伺服器在 100 毫秒後回應。',
    files: { html: ROOT_PAGE, css: CSS, modules: { 'BooksContext.tsx': SERVER_CONTEXT, 'App.tsx': SERVER_APP, 'TopBook.tsx': SERVER_TOP, 'BookList.tsx': SERVER_LIST, 'books.ts': SERVER_BOOKS, 'main.tsx': MAIN } },
    setup: { api: [booksRoute(SERVER_DATA)] },
    observe: [
      { check: 'count', selector: '.loading', count: 2, label: '一開始兩個元件都顯示「載入中…」' },
      { check: 'request', path: '/api/books', count: 1, label: '兩個元件，只送出一次 `GET /api/books`' },
      { do: 'wait', ms: 100 },
      { check: 'text', selector: '#top', text: '評價最多：島嶼植物圖鑑（5 則書評）', label: '回應回來之後，`TopBook` 從同一份書單找出書評最多的書' },
      { do: 'click', selector: '#refresh' },
      { check: 'count', selector: '.loading', count: 2, label: '按「重新整理」：兩個元件一起回到「載入中…」，書單暫時不見了' },
      { do: 'wait', ms: 100 },
      { check: 'request', path: '/api/books', count: 2, label: '重新整理只多送出一次請求' },
    ],
  },
  {
    id: 'fe09-ex-store', title: '自己寫的想讀清單 store',
    description: 'store.ts 把想讀清單放在 React 外面：模組裡的變數 `saved` 與一份訂閱者清單；`toggle` 換上新的陣列並通知訂閱者。`useWishlist()` 用 `useSyncExternalStore` 讀它。頁面沒有任何 Provider，`App` 與 `WishCount` 渲染時都在主控台印出一行。',
    files: { html: ROOT_PAGE, css: CSS, modules: { 'store.ts': STORE, 'App.tsx': STORE_APP, 'books.ts': BOOKS, 'main.tsx': MAIN } },
    observe: [
      { do: 'click', selector: 'li:nth-child(1) button' },
      { do: 'click', selector: 'li:nth-child(3) button' },
      { check: 'text', selector: '#count', text: '想讀清單：2 本', label: '加入兩本書，`WishCount` 顯示 2 本' },
      { check: 'attr', selector: 'li:nth-child(1) button', name: 'aria-pressed', value: 'true', label: '被加入的書，按鈕標上 `aria-pressed="true"`' },
      { check: 'attr', selector: 'li:nth-child(2) button', name: 'aria-pressed', value: 'false', label: '沒加入的書仍是 `aria-pressed="false"`' },
      { check: 'console', lines: ['App 渲染', 'WishCount 渲染', 'WishCount 渲染', 'WishCount 渲染'], label: '`App` 只渲染了一次；訂閱了 store 的 `WishCount` 每次變化都重新渲染' },
    ],
  },
];

// ---- exercise 1: the cart reducer ------------------------------------------------------------------------------------

const X1_MAIN = code`
import { createRoot } from 'react-dom/client';
import App from './App';
import { cartReducer } from './cart';

// 從伺服器或舊程式來的資料沒有經過型別檢查：JSON.parse 的結果是 any
const unknownAction = JSON.parse('{ "type": "restock" }');
try {
  cartReducer({ lines: [] }, unknownAction);
  console.log('不認得的動作被默默略過');
} catch {
  console.log('不認得的動作被拒絕');
}

createRoot(document.getElementById('root')!).render(<App />);`;
const X1_APP = code`
import { useReducer } from 'react';
import { BOOKS } from './books';
import { cartReducer } from './cart';

export default function App() {
  const [cart, dispatch] = useReducer(cartReducer, { lines: [] });
  const count = cart.lines.reduce((sum, line) => sum + line.quantity, 0);
  const total = cart.lines.reduce((sum, line) => sum + line.book.price * line.quantity, 0);
  return (
    <main>
      <ul id="books">
        {BOOKS.map(book => (
          <li key={book.id} id={'book-' + book.id}>
            {book.title}（NT$ {book.price}）
            <button type="button" onClick={() => dispatch({ type: 'add', book })}>加入</button>
          </li>
        ))}
      </ul>
      <h2 id="summary">購物車：{count} 本，共 NT$ {total}</h2>
      <ul id="cart">
        {cart.lines.map(line => (
          <li key={line.book.id} id={'line-' + line.book.id}>
            {line.book.title}
            <input type="number" aria-label={line.book.title + ' 的數量'} value={line.quantity}
              onChange={e => dispatch({ type: 'setQuantity', id: line.book.id, quantity: Number(e.target.value) })} />
            <button type="button" onClick={() => dispatch({ type: 'remove', id: line.book.id })}>移除</button>
          </li>
        ))}
      </ul>
      <button type="button" id="clear" onClick={() => dispatch({ type: 'clear' })}>清空購物車</button>
    </main>
  );
}`;
const X1_TYPES = code`
import type { Book } from './books';

export interface CartLine {
  book: Book;
  quantity: number;
}
export interface CartState {
  lines: CartLine[];
}`;
const X1_UNION = code`
export type CartAction =
  | { type: 'add'; book: Book }
  | { type: 'remove'; id: number }
  | { type: 'setQuantity'; id: number; quantity: number }
  | { type: 'clear' };`;
const X1_STARTER = [
  X1_TYPES,
  '',
  '// 把 any 換成四種動作的判別聯集：add、remove、setQuantity、clear',
  'export type CartAction = any;',
  '',
  'export function cartReducer(state: CartState, action: CartAction): CartState {',
  '  // 依 action.type 回傳新的 state，不要修改傳進來的 state',
  '  return state;',
  '}',
].join('\n');
const X1_SOLUTION = [X1_TYPES, '', X1_UNION, '', code`
export function cartReducer(state: CartState, action: CartAction): CartState {
  switch (action.type) {
    case 'add': {
      const inCart = state.lines.some(line => line.book.id === action.book.id);
      if (!inCart) return { lines: [...state.lines, { book: action.book, quantity: 1 }] };
      return { lines: state.lines.map(line => (line.book.id === action.book.id ? { ...line, quantity: line.quantity + 1 } : line)) };
    }
    case 'remove':
      return { lines: state.lines.filter(line => line.book.id !== action.id) };
    case 'setQuantity':
      if (action.quantity < 1) return { lines: state.lines.filter(line => line.book.id !== action.id) };
      return { lines: state.lines.map(line => (line.book.id === action.id ? { ...line, quantity: action.quantity } : line)) };
    case 'clear':
      return { lines: [] };
    default: {
      const unexpected: never = action;
      throw new Error('不認得的動作：' + JSON.stringify(unexpected));
    }
  }
}`].join('\n');
const X1_MUTATING = [X1_TYPES, '', X1_UNION, '', code`
export function cartReducer(state: CartState, action: CartAction): CartState {
  switch (action.type) {
    case 'add': {
      const line = state.lines.find(l => l.book.id === action.book.id);
      if (line) line.quantity = line.quantity + 1;
      else state.lines.push({ book: action.book, quantity: 1 });
      return state;
    }
    case 'remove':
      state.lines.splice(state.lines.findIndex(l => l.book.id === action.id), 1);
      return state;
    case 'setQuantity': {
      const index = state.lines.findIndex(l => l.book.id === action.id);
      if (action.quantity < 1) state.lines.splice(index, 1);
      else state.lines[index].quantity = action.quantity;
      return state;
    }
    case 'clear':
      state.lines.length = 0;
      return state;
    default: {
      const unexpected: never = action;
      throw new Error('不認得的動作：' + JSON.stringify(unexpected));
    }
  }
}`].join('\n');
const X1_ANY = swap(swap(X1_SOLUTION, X1_UNION, 'export type CartAction = any;'),
  "    default: {\n      const unexpected: never = action;\n      throw new Error('不認得的動作：' + JSON.stringify(unexpected));\n    }",
  "    default:\n      throw new Error('不認得的動作：' + action.type);");

const OTHER_SHOP: ShopBook[] = [
  { id: 11, title: '海龜的旅行', price: 300 },
  { id: 12, title: '山城散步', price: 260 },
  { id: 13, title: '深海的光', price: 420 },
];

// ---- exercise 2: Context instead of prop drilling ----------------------------------------------------------------------

const X2_HTML = ['<div id="root"></div>', '<p id="outside"></p>', ENTRY].join('\n');
const X2_MAIN = code`
import { createRoot } from 'react-dom/client';
import App from './App';
import { useCart } from './CartContext';

createRoot(document.getElementById('root')!).render(<App />);

// 檢查用：一個不在 CartProvider 裡的元件。它丟出的錯誤由 onUncaughtError 接住，訊息寫在 #outside
function Outside() {
  useCart();
  return <>useCart 沒有丟出錯誤</>;
}
const outside = document.getElementById('outside')!;
createRoot(outside, {
  onUncaughtError: error => {
    outside.textContent = '錯誤訊息：' + (error instanceof Error ? error.message : String(error));
  },
}).render(<Outside />);`;
const X2_CONTEXT_STARTER = code`
import type { Dispatch } from 'react';
import type { CartAction, CartState } from './cart';

// 在這個檔案建立 CartContext，匯出 CartProvider 與 useCart：
// CartProvider 用 useReducer 保存購物車；useCart 在 CartProvider 外面使用時丟出錯誤
export function useCart(): { cart: CartState; dispatch: Dispatch<CartAction> } {
  throw new Error('useCart 還沒有寫好');
}`;
const X2_APP_STARTER = code`
import { useReducer } from 'react';
import { cartReducer } from './cart';
import { Layout } from './Layout';

export default function App() {
  const [cart, dispatch] = useReducer(cartReducer, { lines: [] });
  return <Layout cart={cart} dispatch={dispatch} />;
}`;
const X2_APP = code`
import { CartProvider } from './CartContext';
import { Layout } from './Layout';

export default function App() {
  return (
    <CartProvider>
      <Layout />
    </CartProvider>
  );
}`;
const X2_LAYOUT_STARTER = code`
import type { Dispatch } from 'react';
import { BOOKS } from './books';
import { summary, type CartAction, type CartState } from './cart';

function BookList({ dispatch }: { dispatch: Dispatch<CartAction> }) {
  return (
    <ul id="books">
      {BOOKS.map(book => (
        <li key={book.id} id={'book-' + book.id}>
          {book.title} <button type="button" onClick={() => dispatch({ type: 'add', book })}>加入</button>
        </li>
      ))}
    </ul>
  );
}

function CartSummary({ cart, dispatch }: { cart: CartState; dispatch: Dispatch<CartAction> }) {
  return (
    <section id="summary">
      <p>購物車：{summary(cart)}</p>
      <button type="button" id="clear" onClick={() => dispatch({ type: 'clear' })}>清空</button>
    </section>
  );
}

// Sidebar 與 Layout 自己用不到 cart 和 dispatch，只是一層一層往下傳
export function Sidebar({ cart, dispatch }: { cart: CartState; dispatch: Dispatch<CartAction> }) {
  return (
    <aside>
      <h2>你的購物車</h2>
      <CartSummary cart={cart} dispatch={dispatch} />
    </aside>
  );
}

export function Layout({ cart, dispatch }: { cart: CartState; dispatch: Dispatch<CartAction> }) {
  return (
    <div className="layout">
      <main>
        <h1>島嶼書店</h1>
        <BookList dispatch={dispatch} />
      </main>
      <Sidebar cart={cart} dispatch={dispatch} />
    </div>
  );
}`;
const X2_LAYOUT = code`
import { BOOKS } from './books';
import { summary } from './cart';
import { useCart } from './CartContext';

function BookList() {
  const { dispatch } = useCart();
  return (
    <ul id="books">
      {BOOKS.map(book => (
        <li key={book.id} id={'book-' + book.id}>
          {book.title} <button type="button" onClick={() => dispatch({ type: 'add', book })}>加入</button>
        </li>
      ))}
    </ul>
  );
}

function CartSummary() {
  const { cart, dispatch } = useCart();
  return (
    <section id="summary">
      <p>購物車：{summary(cart)}</p>
      <button type="button" id="clear" onClick={() => dispatch({ type: 'clear' })}>清空</button>
    </section>
  );
}

export function Sidebar() {
  return (
    <aside>
      <h2>你的購物車</h2>
      <CartSummary />
    </aside>
  );
}

export function Layout() {
  return (
    <div className="layout">
      <main>
        <h1>島嶼書店</h1>
        <BookList />
      </main>
      <Sidebar />
    </div>
  );
}`;
const X2_DEFAULT_CONTEXT = code`
import { createContext, useContext, useReducer, type Dispatch, type ReactNode } from 'react';
import { cartReducer, type CartAction, type CartState } from './cart';

interface CartContextValue {
  cart: CartState;
  dispatch: Dispatch<CartAction>;
}

// 預設值是一台空的購物車，dispatch 什麼也不做
const CartContext = createContext<CartContextValue>({ cart: { lines: [] }, dispatch: () => {} });

export function CartProvider({ children }: { children: ReactNode }) {
  const [cart, dispatch] = useReducer(cartReducer, { lines: [] });
  return <CartContext.Provider value={{ cart, dispatch }}>{children}</CartContext.Provider>;
}

export function useCart(): CartContextValue {
  return useContext(CartContext);
}`;
const X2_TWO_PROVIDERS = swap(swap(swap(X2_LAYOUT,
  "import { useCart } from './CartContext';", "import { CartProvider, useCart } from './CartContext';"),
  '      <main>\n        <h1>島嶼書店</h1>\n        <BookList />\n      </main>\n      <Sidebar />',
  '      <CartProvider>\n        <main>\n          <h1>島嶼書店</h1>\n          <BookList />\n        </main>\n      </CartProvider>\n      <CartProvider>\n        <Sidebar />\n      </CartProvider>'),
  'export function Layout() {', 'export function Layout() {\n  // 書單與側欄各包一個 CartProvider');
const X2_FIXED: WebFilesPart = { html: X2_HTML, css: CSS, modules: { 'main.tsx': X2_MAIN, 'cart.ts': CART, 'books.ts': BOOKS } };
const x2 = (files: { context?: string; app?: string; layout?: string }): WebFilesPart => ({ modules: {
  'CartContext.tsx': files.context ?? CART_CONTEXT, 'App.tsx': files.app ?? X2_APP, 'Layout.tsx': files.layout ?? X2_LAYOUT,
} });

// ---- exercise 3: placeState ----------------------------------------------------------------------------------------

interface Piece { name: string; derived: boolean; fromServer: boolean; inUrl: boolean; readers: number; farApart: boolean }
const piece = (name: string, derived: boolean, fromServer: boolean, inUrl: boolean, readers: number, farApart: boolean): Piece =>
  ({ name, derived, fromServer, inUrl, readers, farApart });
const piecesModule = (pieces: Piece[]) => [
  'export interface StatePiece {',
  '  name: string;',
  '  derived: boolean; // 能從其他 state 或 props 算出來',
  '  fromServer: boolean; // 正本在伺服器上',
  '  inUrl: boolean; // 要能分享連結、重新整理後還在',
  '  readers: number; // 有幾個元件要讀它',
  '  farApart: boolean; // 讀它的元件相隔很遠（共同父元件在好幾層之上）',
  '}',
  '',
  "export type Placement = 'derived' | 'server' | 'url' | 'local' | 'lifted' | 'global';",
  '',
  'export const PIECES: StatePiece[] = [',
  ...pieces.map(p => `  { name: '${p.name}', derived: ${p.derived}, fromServer: ${p.fromServer}, inUrl: ${p.inUrl}, readers: ${p.readers}, farApart: ${p.farApart} },`),
  '];',
].join('\n');
const PIECES: Piece[] = [
  piece('選單開了沒有', false, false, false, 1, false),
  piece('購物車的內容', false, false, false, 4, true),
  piece('購物車的合計', true, false, false, 2, false),
  piece('本週新書', false, true, false, 2, true),
  piece('搜尋關鍵字', false, false, true, 1, false),
  piece('書評篩選的星數', false, false, false, 2, false),
];
const OTHER_PIECES: Piece[] = [
  piece('深色模式', false, false, false, 6, true),
  piece('結帳表單的欄位', false, false, false, 1, false),
  piece('書的庫存', false, true, false, 3, true),
  piece('目前第幾頁', false, false, true, 2, false),
  piece('篩選後的書', true, false, false, 1, false),
  piece('展開的書評', false, false, false, 2, false),
];
const X3_APP = code`
import { PIECES, type Placement } from './pieces';
import { placeState } from './placement';

const WHERE: Record<Placement, string> = {
  derived: '不存，渲染時計算',
  server: '伺服器狀態',
  url: 'URL 狀態（寫在網址裡）',
  local: '區域狀態（元件自己的 state）',
  lifted: '提升到最近的共同父元件',
  global: '全域狀態（Context 或 store）',
};

export default function App() {
  return (
    <ol id="pieces">
      {PIECES.map(piece => <li key={piece.name}>{piece.name}：{WHERE[placeState(piece)]}</li>)}
    </ol>
  );
}`;
const placement = (...body: string[]) => [
  "import type { Placement, StatePiece } from './pieces';",
  '',
  '// 照規則表由上往下問，第一個成立的就是答案',
  'export function placeState(piece: StatePiece): Placement {',
  ...body.map(b => '  ' + b),
  '}',
].join('\n');
const X3_SOLUTION = placement(
  "if (piece.derived) return 'derived';",
  "if (piece.fromServer) return 'server';",
  "if (piece.inUrl) return 'url';",
  "if (piece.readers <= 1) return 'local';",
  "if (!piece.farApart) return 'lifted';",
  "return 'global';",
);
const WHERE_TEXT: Record<string, string> = {
  derived: '不存，渲染時計算', server: '伺服器狀態', url: 'URL 狀態（寫在網址裡）',
  local: '區域狀態（元件自己的 state）', lifted: '提升到最近的共同父元件', global: '全域狀態（Context 或 store）',
};
const placeOf = (p: Piece) => p.derived ? 'derived' : p.fromServer ? 'server' : p.inUrl ? 'url' : p.readers <= 1 ? 'local' : !p.farApart ? 'lifted' : 'global';
const rowCheck = (pieces: Piece[], n: number, label: string): WebStep => ({
  check: 'text', selector: `#pieces li:nth-child(${n})`, text: `${pieces[n - 1].name}：${WHERE_TEXT[placeOf(pieces[n - 1])]}`, label,
});

// ---- exercise 4: one BooksProvider ---------------------------------------------------------------------------------

const X4_BOOKS = code`
export interface Book {
  id: number;
  title: string;
  reviews: number;
}

export type BooksState =
  | { status: 'loading' }
  | { status: 'success'; books: Book[]; refreshing: boolean }
  | { status: 'error'; message: string };

export interface BooksValue {
  state: BooksState;
  refresh: () => void;
}

export async function fetchBooks(): Promise<Book[]> {
  const response = await fetch('/api/books');
  if (!response.ok) throw new Error('書單載入失敗（' + response.status + '）');
  return response.json();
}

export async function postReview(bookId: number, text: string): Promise<void> {
  const response = await fetch('/api/books/' + bookId + '/reviews', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ text }),
  });
  if (!response.ok) throw new Error('書評送出失敗（' + response.status + '）');
}`;
const X4_TOP = code`
import { useBooks } from './BooksContext';

export function TopBook() {
  const { state } = useBooks();
  if (state.status === 'loading') return <section id="top"><p className="loading">載入中…</p></section>;
  if (state.status === 'error') return <section id="top"><p role="alert">{state.message}</p></section>;
  const top = state.books.reduce((best, book) => (book.reviews > best.reviews ? book : best));
  return (
    <section id="top">
      {state.refreshing && <p className="refreshing">更新中…</p>}
      <p className="pick">評價最多：{top.title}</p>
    </section>
  );
}`;
const X4_LIST = code`
import { useBooks } from './BooksContext';

export function BookList() {
  const { state } = useBooks();
  return (
    <section id="list">
      <h2>書單</h2>
      {state.status === 'loading' && <p className="loading">載入中…</p>}
      {state.status === 'error' && <p role="alert">{state.message}</p>}
      {state.status === 'success' && state.refreshing && <p className="refreshing">更新中…</p>}
      {state.status === 'success' && (
        <ul>
          {state.books.map(book => <li key={book.id}>{book.title}：{book.reviews} 則書評</li>)}
        </ul>
      )}
    </section>
  );
}`;
const X4_FORM = code`
import { useState } from 'react';
import { postReview } from './books';
import { useBooks } from './BooksContext';

export function ReviewForm() {
  const { refresh } = useBooks();
  const [text, setText] = useState('');
  const [message, setMessage] = useState('');

  async function handleSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    try {
      await postReview(2, text);
      setText('');
      setMessage('已送出書評');
      refresh();
    } catch (error) {
      setMessage(error instanceof Error ? error.message : '送出失敗');
    }
  }

  return (
    <form onSubmit={handleSubmit}>
      <label htmlFor="review">島嶼植物圖鑑：你的書評</label>
      <input id="review" size={16} value={text} onChange={e => setText(e.target.value)} />
      <button>送出書評</button>
      <p role="status">{message}</p>
    </form>
  );
}`;
const X4_APP_STARTER = code`
import { BookList } from './BookList';
import { ReviewForm } from './ReviewForm';
import { TopBook } from './TopBook';

export default function App() {
  return (
    <main>
      <h1>島嶼書店</h1>
      <TopBook />
      <BookList />
      <ReviewForm />
    </main>
  );
}`;
const X4_APP = code`
import { BookList } from './BookList';
import { BooksProvider } from './BooksContext';
import { ReviewForm } from './ReviewForm';
import { TopBook } from './TopBook';

export default function App() {
  return (
    <main>
      <h1>島嶼書店</h1>
      <BooksProvider>
        <TopBook />
        <BookList />
        <ReviewForm />
      </BooksProvider>
    </main>
  );
}`;
const X4_LOAD = code`
  const [state, setState] = useState<BooksState>({ status: 'loading' });
  const [version, setVersion] = useState(0);

  useEffect(() => {
    let ignore = false;
    fetchBooks().then(
      books => { if (!ignore) setState({ status: 'success', books, refreshing: false }); },
      (error: Error) => { if (!ignore) setState({ status: 'error', message: error.message }); },
    );
    return () => { ignore = true; };
  }, [version]);`;
const X4_REFRESH_LOADING = code`
  function refresh() {
    setState({ status: 'loading' });
    setVersion(v => v + 1);
  }`;
const X4_REFRESH_SWR = code`
  function refresh() {
    setState(current => (current.status === 'success' ? { ...current, refreshing: true } : { status: 'loading' }));
    setVersion(v => v + 1);
  }`;
const X4_CONTEXT_STARTER = [
  "import { useEffect, useState } from 'react';",
  "import { fetchBooks, type BooksState, type BooksValue } from './books';",
  '',
  '// 目前每個呼叫 useBooks 的元件，都各自保存、各自取得一份書單',
  'export function useBooks(): BooksValue {',
  X4_LOAD,
  '',
  X4_REFRESH_LOADING,
  '',
  '  return { state, refresh };',
  '}',
].join('\n');
const x4Context = (refresh: string) => [
  "import { createContext, useContext, useEffect, useState, type ReactNode } from 'react';",
  "import { fetchBooks, type BooksState, type BooksValue } from './books';",
  '',
  'const BooksContext = createContext<BooksValue | null>(null);',
  '',
  'export function BooksProvider({ children }: { children: ReactNode }) {',
  X4_LOAD,
  '',
  refresh,
  '',
  '  return <BooksContext.Provider value={{ state, refresh }}>{children}</BooksContext.Provider>;',
  '}',
  '',
  'export function useBooks(): BooksValue {',
  '  const value = useContext(BooksContext);',
  "  if (value === null) throw new Error('useBooks 必須放在 BooksProvider 裡面使用');",
  '  return value;',
  '}',
].join('\n');
const X4_CONTEXT = x4Context(X4_REFRESH_SWR);
const X4_TWO_PROVIDERS = swap(X4_APP,
  '      <BooksProvider>\n        <TopBook />\n        <BookList />\n        <ReviewForm />\n      </BooksProvider>',
  '      <BooksProvider>\n        <TopBook />\n      </BooksProvider>\n      <BooksProvider>\n        <BookList />\n        <ReviewForm />\n      </BooksProvider>');
const REVIEW_ROUTE: WebRoute = { method: 'POST', path: '/api/books/2/reviews', status: 201, body: { id: 41 } };
const OTHER_REVIEWED: ReviewedBook[] = [
  { id: 2, title: '島嶼植物圖鑑', reviews: 6 },
  { id: 5, title: '海龜的旅行', reviews: 1 },
  { id: 6, title: '山城散步', reviews: 7 },
];
const sendReview: WebStep[] = [
  { do: 'input', selector: '#review', value: '圖很美，想帶著它去爬山。' },
  { do: 'click', selector: 'form button' },
  { do: 'wait', ms: 100 },
];

const exercises: WebExercise[] = [
  {
    id: 'fe09-x-reducer', title: '寫出購物車的 reducer',
    statement: 'index.html、style.css、main.tsx、App.tsx 與 books.ts 不能改。App.tsx 用 `useReducer(cartReducer, { lines: [] })` 畫出書單、購物車 `#cart` 與摘要 `#summary`，並送出四種動作：`{ type: \'add\', book }`、`{ type: \'remove\', id }`、`{ type: \'setQuantity\', id, quantity }` 與 `{ type: \'clear\' }`。請完成 cart.ts：把 `CartAction` 寫成這四種動作的判別聯集（取代現在的 `any`），再寫 `cartReducer`。規則：`add` 的書如果已經在購物車裡，那一行的數量加 1，否則在最後加一行、數量是 1；`remove` 移除那一行；`setQuantity` 把那一行的數量改成 `quantity`，小於 1 時移除那一行；`clear` 清空購物車。reducer 不能修改傳進來的 state。`default` 先寫 `never` 的窮舉檢查，再丟出錯誤：main.tsx 在渲染前會把一個從 JSON 讀出來的動作 `{ "type": "restock" }` 交給 `cartReducer`，它必須丟出錯誤。檢查會把 `{ type: \'bogus\' }` 交給 `cartReducer`，那必須被編譯器拒絕；畫面上會加入第 1 本兩次、第 2 本一次，把第 2 本改成 3 本，再把第 1 本改成 0 本。另一個頁面會用其他的書，檢查移除與清空。',
    hints: [
      '先寫聯集：`export type CartAction = | { type: \'add\'; book: Book } | …;`，每一種動作只帶著自己需要的資料。',
      '`switch (action.type)`，每個 `case` 都回傳新的 `{ lines: … }`：加入用 `[...state.lines, …]` 或 `map`，移除用 `filter`，改數量用 `map` 搭配 `{ ...line, quantity: action.quantity }`。',
      '`setQuantity` 先判斷 `action.quantity < 1`，成立就和 `remove` 一樣用 `filter`；最後是 `default: { const unexpected: never = action; throw new Error(\'不認得的動作：\' + JSON.stringify(unexpected)); }`。',
    ],
    explanation: '四種變化寫在同一個函式裡，每個 `case` 都從舊的 state 產生新的物件與陣列，原本的 state 從頭到尾沒有被改，React 比較新舊 state 時才看得出變化。`CartAction` 是判別聯集：`switch` 的每個 `case` 裡 `action` 已經窄化成那一種，`action.book` 只在 `add` 裡存在；`{ type: \'bogus\' }` 不屬於任何一種，編譯時就被擋下（TS2322）。型別擋不住執行時才出現的資料：`JSON.parse` 的結果是 `any`，所以 `default` 除了窮舉檢查，還要丟出錯誤，不認得的動作才不會被默默略過。用一串 `if` 判斷 `action.type`、把窮舉檢查寫成 `assertNever(action)` 這樣的函式，或在 `add` 裡先用 `findIndex` 找那一行，也都正確。',
    fixed: { html: ROOT_PAGE, css: CSS, modules: { 'main.tsx': X1_MAIN, 'App.tsx': X1_APP, 'books.ts': BOOKS } },
    starter: { modules: { 'cart.ts': X1_STARTER } },
    solution: { modules: { 'cart.ts': X1_SOLUTION } },
    steps: [
      { check: 'types', clean: true, label: '所有模組都沒有型別錯誤' },
      { check: 'types', rejects: BOGUS_PROBE, code: 2322, label: '不存在的動作 `{ type: \'bogus\' }` 被編譯器拒絕（TS2322）' },
      { check: 'console', lines: ['不認得的動作被拒絕'], label: '執行時收到不認得的動作，`cartReducer` 丟出錯誤，而不是默默略過' },
      { do: 'click', selector: '#book-1 button' }, { do: 'click', selector: '#book-1 button' }, { do: 'click', selector: '#book-2 button' },
      { check: 'count', selector: '#cart li', count: 2, label: '第 1 本加入兩次、第 2 本一次：購物車有 2 行，同一本書不會變成兩行' },
      { do: 'input', selector: '#line-2 input', value: '3' },
      { check: 'text', selector: '#summary', text: '購物車：5 本，共 NT$ 2080', label: '第 2 本改成 3 本：摘要是 5 本、NT$ 2080' },
      { do: 'input', selector: '#line-1 input', value: '0' },
      { check: 'count', selector: '#cart li', count: 1, label: '第 1 本改成 0 本：那一行從購物車移除' },
    ],
    variants: [{
      title: '其他的書，加上移除與清空',
      fixed: { modules: { 'books.ts': booksModule(OTHER_SHOP) } },
      steps: [
        { do: 'click', selector: '#book-11 button' }, { do: 'click', selector: '#book-13 button' }, { do: 'click', selector: '#book-13 button' },
        { check: 'text', selector: '#summary', text: '購物車：3 本，共 NT$ 1140', label: '加入三次' },
        { do: 'click', selector: '#line-11 button' },
        { check: 'text', selector: '#summary', text: '購物車：2 本，共 NT$ 840', label: '移除一行' },
        { do: 'click', selector: '#clear' },
        { check: 'count', selector: '#cart li', count: 0, label: '清空' },
      ],
    }],
    mistakes: [
      {
        files: { modules: { 'cart.ts': X1_MUTATING } },
        why: '每個 `case` 都直接修改了 `state`（`push`、`line.quantity = …`、`splice`），最後回傳同一個 `state`。React 用 `Object.is` 比較新舊 state，是同一個物件就略過重新渲染，所以按「加入」畫面沒有任何變化。reducer 要回傳新的物件，傳進來的那一份保持原樣。',
      },
      {
        files: { modules: { 'cart.ts': X1_ANY } },
        why: '`CartAction` 寫成 `any`：畫面與主控台都正常，但 `any` 關掉了檢查，拼錯的 `{ type: \'bogus\' }` 被接受，`case` 裡讀 `action.book` 也沒有人知道它是不是 `Book`。動作寫成判別聯集，編譯器才擋得住不存在的動作。',
      },
    ],
  },
  {
    id: 'fe09-x-context', title: '用 Context 取代一層層傳遞的 props',
    statement: 'index.html、style.css、main.tsx、cart.ts 與 books.ts 不能改。購物車現在由 `App` 的 `useReducer` 保存，`cart` 與 `dispatch` 從 `App` 經過 `Layout`、`Sidebar` 才傳到 `CartSummary`，`dispatch` 也經過 `Layout` 才到 `BookList`，而 `Layout` 與 `Sidebar` 自己都用不到它們。請改用 Context：CartContext.tsx 建立一個 Context，匯出 `CartProvider`（用 `useReducer(cartReducer, { lines: [] })` 保存購物車，包住 `children`）與 `useCart()`（回傳 `{ cart, dispatch }`，型別不含 `null`；在 `CartProvider` 外面使用時丟出錯誤，訊息裡要寫出「CartProvider」）。`App` 在最上層放一個 `CartProvider`；`BookList` 與 `CartSummary` 改用 `useCart()`；`Layout` 與 `Sidebar` 不再有任何 props。畫面的元素與 id 保持原樣。main.tsx 另外在 `#outside` 放了一個不在 `CartProvider` 裡的元件，它呼叫 `useCart()`，丟出的錯誤訊息會顯示在那裡。檢查會在書單加入三次、看側欄的摘要，再按摘要裡的「清空」。',
    hints: [
      '先定義 `interface CartContextValue { cart: CartState; dispatch: Dispatch<CartAction>; }`，再寫 `const CartContext = createContext<CartContextValue | null>(null);`。',
      '`CartProvider` 呼叫 `useReducer`，回傳 `<CartContext.Provider value={{ cart, dispatch }}>{children}</CartContext.Provider>`；`useCart` 用 `useContext(CartContext)` 讀，是 `null` 就 `throw new Error(…)`。',
      'App.tsx 只剩 `<CartProvider><Layout /></CartProvider>`；Layout.tsx 刪掉所有購物車的 props，`BookList` 寫 `const { dispatch } = useCart();`，`CartSummary` 寫 `const { cart, dispatch } = useCart();`。',
    ],
    explanation: 'Context 讓 `BookList` 與 `CartSummary` 直接讀到 `CartProvider` 提供的值，中間的 `Layout` 與 `Sidebar` 不必再轉交，探針 `<Layout />`、`<Sidebar />` 因此被接受。`CartProvider` 只有一個、放在最上層，書單與側欄讀到的是同一台購物車。預設值用 `null`，`useCart` 讀到 `null` 就丟出錯誤：元件放錯位置時，錯誤訊息直接說出少了 `CartProvider`；`null` 的情況既然已經排除，`useCart()` 的回傳型別就不含 `null`，用的人可以直接解構。用 `if (!value)` 判斷、把 `dispatch` 另外放進第二個 Context 再由 `useCart` 合併，也都正確。',
    fixed: X2_FIXED,
    starter: { modules: { 'CartContext.tsx': X2_CONTEXT_STARTER, 'App.tsx': X2_APP_STARTER, 'Layout.tsx': X2_LAYOUT_STARTER } },
    solution: x2({}),
    steps: [
      { check: 'types', clean: true, label: '所有模組都沒有型別錯誤' },
      { check: 'types', accepts: "import { Layout, Sidebar } from './Layout';\nconst a = <Layout />;\nconst b = <Sidebar />;", label: '`Layout` 與 `Sidebar` 不再需要任何 props' },
      { check: 'types', accepts: "import { useCart } from './CartContext';\nfunction Probe() {\n  const { cart, dispatch } = useCart();\n  dispatch({ type: 'clear' });\n  return <p>{cart.lines.length}</p>;\n}", label: '`useCart()` 一定回傳 `{ cart, dispatch }`（不會是 `null`），可以直接解構' },
      { do: 'click', selector: '#book-1 button' }, { do: 'click', selector: '#book-2 button' }, { do: 'click', selector: '#book-1 button' },
      { check: 'text', selector: '#summary p', text: '購物車：3 本，共 NT$ 1120', label: '在書單加入三次，側欄深處的摘要跟著更新' },
      { do: 'click', selector: '#clear' },
      { check: 'text', selector: '#summary p', text: '購物車：0 本，共 NT$ 0', label: '摘要裡的「清空」改的是同一台購物車' },
      { check: 'text', selector: '#outside', text: 'CartProvider', match: 'includes', label: '在 `CartProvider` 外面使用 `useCart()`，丟出的錯誤訊息提到 CartProvider' },
    ],
    mistakes: [
      {
        files: x2({ context: X2_DEFAULT_CONTEXT }),
        why: '用一台假的購物車當 `createContext` 的預設值，`useCart` 就永遠不會出錯：元件放在 `CartProvider` 外面時，拿到的是空的購物車和什麼也不做的 `dispatch`，按「加入」沒有反應，也沒有任何錯誤說出原因（`#outside` 顯示「useCart 沒有丟出錯誤」）。預設值用 `null`，讀到時丟出錯誤。',
      },
      {
        files: x2({ app: "import { Layout } from './Layout';\n\nexport default function App() {\n  return <Layout />;\n}", layout: X2_TWO_PROVIDERS }),
        why: '書單與側欄各包了一個 `CartProvider`：每個 Provider 都有自己的 `useReducer`，這是兩台購物車。書單加入的書進了第一台，側欄的摘要讀的是第二台，永遠是 0 本。Provider 要放在所有需要它的元件的共同上層，只放一個。',
      },
    ],
  },
  {
    id: 'fe09-x-place', title: '依規則表決定狀態放在哪裡',
    statement: 'index.html、style.css、main.tsx、App.tsx 與 pieces.ts 不能改。pieces.ts 定義了 `StatePiece`：`derived`（能從其他 state 或 props 算出來）、`fromServer`（正本在伺服器上）、`inUrl`（要能分享連結、重新整理後還在）、`readers`（有幾個元件要讀它）、`farApart`（讀它的元件是否相隔很遠），以及六種位置 `Placement`。App.tsx 用 placement.ts 的 `placeState(piece)` 把每一份 state 的位置列在 `#pieces`。請照第一節的規則表寫 `placeState`，由上往下問，第一個成立的就是答案：`derived` 為真是 `\'derived\'`；`fromServer` 為真是 `\'server\'`；`inUrl` 為真是 `\'url\'`；`readers` 不超過 1 是 `\'local\'`；`farApart` 為假是 `\'lifted\'`；其餘都是 `\'global\'`。參數與回傳值的型別保持 `StatePiece` 與 `Placement`。檢查會看清單的第 1、3、4、5 項，並確認少了欄位的描述會被編譯器拒絕；另一個頁面會用另外六份 state 再檢查一次。',
    hints: [
      '順序很重要：一份 state 可能同時符合好幾條，例如購物車的合計有兩個元件要讀，又能算出來。照表由上往下，第一個成立的就 `return`。',
      '每一條寫成一個 `if`：`if (piece.derived) return \'derived\';`，函式的最後一行是 `return \'global\';`。',
      '`derived`、`fromServer`、`inUrl` 三個 `if` 之後，接著 `if (piece.readers <= 1) return \'local\';`、`if (!piece.farApart) return \'lifted\';`，最後 `return \'global\';`。',
    ],
    explanation: '規則表的順序就是判斷的優先順序：先排除不必存的（算得出來）、不屬於瀏覽器的（伺服器的正本）與屬於網址的，剩下的才是要選位置的 client state，而且從最低的位置開始：只有一個元件用就留在那裡，離得近就提升到共同父元件，真的有很多相隔很遠的元件要用，才放進全域。全域因此是最後的選擇。`placeState` 回傳 `Placement` 這個字面值聯集，App.tsx 才能拿它當 `Record<Placement, string>` 的鍵。用 `switch (true)`，或把規則寫成一個陣列、找出第一個成立的，也都正確。',
    fixed: { html: ROOT_PAGE, css: CSS, modules: { 'main.tsx': MAIN, 'App.tsx': X3_APP, 'pieces.ts': piecesModule(PIECES) } },
    starter: { modules: { 'placement.ts': placement("return 'local';") } },
    solution: { modules: { 'placement.ts': X3_SOLUTION } },
    steps: [
      { check: 'types', clean: true, label: '所有模組都沒有型別錯誤' },
      { check: 'types', rejects: "import { placeState } from './placement';\nplaceState({ name: '深色模式', derived: false });", code: 2345, label: '少了欄位的描述被拒絕（TS2345）：參數的型別是完整的 `StatePiece`' },
      rowCheck(PIECES, 1, '第 1 項：只有一個元件讀的「選單開了沒有」是區域狀態'),
      rowCheck(PIECES, 3, '第 3 項：「購物車的合計」能算出來，不存成 state（即使有兩個元件要讀）'),
      rowCheck(PIECES, 4, '第 4 項：「本週新書」的正本在伺服器上，是伺服器狀態'),
      rowCheck(PIECES, 5, '第 5 項：「搜尋關鍵字」要能分享，寫在網址裡（即使只有一個元件讀它）'),
    ],
    variants: [{
      title: '另外六份 state',
      fixed: { modules: { 'pieces.ts': piecesModule(OTHER_PIECES) } },
      steps: OTHER_PIECES.map((p, i) => rowCheck(OTHER_PIECES, i + 1, `第 ${i + 1} 項：${p.name}`)),
    }],
    mistakes: [
      {
        files: { modules: { 'placement.ts': placement("if (piece.derived) return 'derived';", "if (piece.fromServer) return 'server';", "return 'global';") } },
        why: '算得出來的與伺服器的資料處理了，其他的一律放進全域：選單的開關、只有搜尋頁讀的關鍵字，都變成整個應用程式都讀得到的 state，每次改變都牽動所有讀它的元件，也讓不相關的元件可以任意修改。全域是最後的選擇，要先問網址、讀它的元件有幾個、離得遠不遠。',
      },
      {
        files: { modules: { 'placement.ts': placement("if (piece.readers <= 1) return 'local';", "if (piece.derived) return 'derived';", "if (piece.fromServer) return 'server';", "if (piece.inUrl) return 'url';", "if (!piece.farApart) return 'lifted';", "return 'global';") } },
        why: '先問「有幾個元件要讀」，只有一個就當成區域狀態：搜尋關鍵字只有搜尋頁讀，卻要寫在網址裡才能分享、重新整理後還在，結果被放進元件自己的 state，連結一傳出去就不見了。規則的順序不能換：網址的問題要在讀者的數量之前問。',
      },
    ],
  },
  {
    id: 'fe09-x-books', title: '一個 BooksProvider，兩個元件共用書單',
    statement: 'index.html、style.css、main.tsx、books.ts、TopBook.tsx、BookList.tsx 與 ReviewForm.tsx 不能改。`TopBook`、`BookList` 與 `ReviewForm` 三個元件都呼叫 BooksContext.tsx 的 `useBooks()`，它回傳 books.ts 的 `BooksValue`：`state`（`loading`、`success`、`error` 三種狀態，成功時有 `books` 與 `refreshing`）與 `refresh()`。目前的 `useBooks()` 讓每個元件各自取得一份書單，頁面一載入就送出三次 `GET /api/books`；重新整理時又把狀態設回 `loading`，書單整個消失。請在 BooksContext.tsx 寫 `BooksProvider`：它取得一次書單、保存唯一的一份，`refresh()` 再取得一次；重新整理時保留目前的書單，只把 `refreshing` 設成 `true`（`TopBook` 與 `BookList` 會顯示「更新中…」），拿到新的書單後再設回 `false`。`useBooks()` 改成從 Context 讀，回傳型別仍是 `BooksValue`。App.tsx 用一個 `BooksProvider` 包住三個元件。`ReviewForm` 送出書評（POST）成功後會呼叫 `refresh()`。檢查用的模擬伺服器在 100 毫秒後回應，每次都回答同一份書單；檢查會數 `GET /api/books` 的次數、看 `#top` 的文字，送出一則書評後，看兩個元件是否同時顯示「更新中…」。另外兩個頁面會讓伺服器回 500、換一份書單再檢查一次。',
    hints: [
      '照第三節的模式：`createContext<BooksValue | null>(null)`，把目前 `useBooks` 裡的 `useState`、`useEffect` 與 `refresh` 搬進 `BooksProvider`，回傳 `<BooksContext.Provider value={{ state, refresh }}>{children}</BooksContext.Provider>`。',
      '`useBooks()` 只剩 `useContext`，讀到 `null` 就丟出錯誤。App.tsx 用 `<BooksProvider>` 把 `TopBook`、`BookList` 與 `ReviewForm` 一起包住，只包一次。',
      '重新整理時用函式更新保留舊的書單：`setState(current => current.status === \'success\' ? { ...current, refreshing: true } : { status: \'loading\' });`，再 `setVersion(v => v + 1)` 讓 Effect 重新取得。',
    ],
    explanation: '書單只由 `BooksProvider` 取得、保存一份，三個元件從 Context 讀同一份，所以載入時只有一個請求；`refresh()` 也只改這一份，`TopBook` 與 `BookList` 一起進入「更新中…」，再一起拿到新的書單，全程只多一個請求。重新整理時保留舊的書單、加上 `refreshing`，就是 stale-while-revalidate：使用者一直看得到資料，只多一行提示。Effect 用 `version` 當相依值，`ignore` 旗標讓過時的回應不會蓋掉新的（FE08）。把取得資料寫成一個 `load()` 函式，在 Effect 與 `refresh` 裡都呼叫它，或用 `useReducer` 管理這三種狀態，也都正確，只要 Provider 只有一個。',
    fixed: { html: ROOT_PAGE, css: CSS, modules: { 'main.tsx': MAIN, 'books.ts': X4_BOOKS, 'TopBook.tsx': X4_TOP, 'BookList.tsx': X4_LIST, 'ReviewForm.tsx': X4_FORM } },
    setup: { api: [booksRoute(SERVER_DATA), REVIEW_ROUTE] },
    starter: { modules: { 'BooksContext.tsx': X4_CONTEXT_STARTER, 'App.tsx': X4_APP_STARTER } },
    solution: { modules: { 'BooksContext.tsx': X4_CONTEXT, 'App.tsx': X4_APP } },
    steps: [
      { check: 'types', clean: true, label: '所有模組都沒有型別錯誤' },
      { check: 'types', rejects: "import { useBooks } from './BooksContext';\nfunction Probe() {\n  const { state } = useBooks();\n  return <p>{state.books.length}</p>;\n}", code: 2339, label: '`useBooks()` 的 `state` 是判別聯集：沒有先判斷 `status` 就讀 `books` 會被拒絕（TS2339）' },
      { do: 'wait', ms: 100 },
      { check: 'request', path: '/api/books', count: 1, label: '三個元件一起只送出一次 `GET /api/books`' },
      { check: 'text', selector: '#top .pick', text: '評價最多：島嶼植物圖鑑', label: '`TopBook` 從同一份書單找出書評最多的書' },
      ...sendReview,
      { check: 'count', selector: '.refreshing', count: 2, label: '書評送出後重新取得：`TopBook` 與 `BookList` 同時顯示「更新中…」，舊的書單還在' },
      { do: 'wait', ms: 100 },
      { check: 'request', path: '/api/books', count: 2, label: '重新取得只多送出一次 `GET /api/books`' },
    ],
    variants: [
      {
        title: '伺服器回 500',
        setup: { api: [booksRoute({ error: '伺服器忙碌中' }, 500), REVIEW_ROUTE] },
        steps: [
          { do: 'wait', ms: 100 },
          { check: 'text', selector: '#top', text: '書單載入失敗（500）', label: 'TopBook 顯示錯誤' },
          { check: 'text', selector: '#list [role="alert"]', text: '書單載入失敗（500）', label: 'BookList 顯示同一個錯誤' },
          { check: 'request', path: '/api/books', count: 1, label: '只送出一次' },
        ],
      },
      {
        title: '另一份書單',
        setup: { api: [booksRoute(OTHER_REVIEWED), REVIEW_ROUTE] },
        steps: [
          { do: 'wait', ms: 100 },
          { check: 'text', selector: '#top .pick', text: '評價最多：山城散步', label: '另一份書單' },
          ...sendReview,
          { check: 'count', selector: '#list li', count: 3, label: '更新中仍顯示書單' },
          { do: 'wait', ms: 100 },
          { check: 'count', selector: '.refreshing', count: 0, label: '更新完成，提示消失' },
          { check: 'request', path: '/api/books', count: 2, label: '共兩次請求' },
        ],
      },
    ],
    mistakes: [
      {
        files: { modules: { 'BooksContext.tsx': X4_CONTEXT, 'App.tsx': X4_TWO_PROVIDERS } },
        why: '`App` 用兩個 `BooksProvider` 分別包住 `TopBook` 與另外兩個元件：每個 Provider 各取得一次、各存一份，頁面一載入就送出兩次請求；`ReviewForm` 呼叫的 `refresh()` 只更新它所在的那一份，`TopBook` 沒有跟著更新。共用伺服器狀態，Provider 只能有一個。',
      },
      {
        files: { modules: { 'BooksContext.tsx': x4Context(X4_REFRESH_LOADING), 'App.tsx': X4_APP } },
        why: '`refresh()` 把狀態設回 `{ status: \'loading\' }`：請求的次數都對，但等待時兩個元件的書單整個消失，只剩「載入中…」，畫面跳動。手上已經有書單時要保留它，只把 `refreshing` 設成 `true`，這就是 stale-while-revalidate。',
      },
    ],
  },
];

export const FE09: LessonContent = {
  lessonId: 'FE09',
  motivation: '島嶼書店越長越大：頁首要顯示購物車的本數，側欄要列出購物車的內容，書單與書評從伺服器來，每一頁還有自己的選單與欄位。這一課教你依一張規則表判斷每份狀態該放在哪裡，用 reducer 把購物車的每一種變化集中在一個函式裡，用 Context 讓深處的元件直接拿到共用的資料，再讓幾個元件共用同一份伺服器資料，而不是什麼都往全域放。',
  sections: [
    {
      id: 'fe09-kinds', title: '狀態放在哪裡：區域與全域狀態',
      blocks: [
        { type: 'p', text: 'FE06 把兩個元件都需要的 state 提升到最近的共同父元件，FE08 在 Effect 裡向伺服器取得資料，處理載入、錯誤與競態。應用程式變大之後，問題換成：這麼多 state，每一份該放在哪裡？島嶼書店的 state 大致分成四種。區域狀態（local state）只有一個元件在用，例如選單開了沒有、欄位裡打到一半的字。共用的客戶端狀態（shared client state）由好幾個元件一起讀寫，而且只存在瀏覽器裡，例如購物車、目前登入的讀者。伺服器狀態（server state）的正本在伺服器上，例如書單、庫存與書評：頁面手上的只是某個時間取得的複本，它可能已經過期，也可能還在載入或取得失敗。URL 狀態（URL state）寫在網址裡，例如搜尋關鍵字與第幾頁，分享連結或重新整理之後還在，FE10 談路由時會再介紹。' },
        { type: 'p', text: '整個應用程式都讀得到的 state 叫全域狀態（global state），通常用這一課的 Context 或 store 實作。區域與全域狀態不是越全域越好：一份 state 應該放在「所有需要它的元件都拿得到」的最低位置。由上往下問下面的問題，第一個答「是」的就是答案；練習 3 會把這張表寫成函式。' },
        { type: 'table', head: ['依序問', '答「是」的話', '島嶼書店的例子'], rows: [
          ['能從其他 state 或 props 算出來嗎？', '不存成 state，渲染時計算', '購物車的合計、篩選後的書'],
          ['正本在伺服器上嗎？', '伺服器狀態：交給負責取得資料的程式保存一份複本', '本週新書、庫存、書評'],
          ['要能分享連結、重新整理後還在嗎？', 'URL 狀態：寫在網址裡', '搜尋關鍵字、第幾頁'],
          ['只有一個元件要讀嗎？', '區域狀態：那個元件自己的 `useState`', '選單開了沒有、表單的欄位'],
          ['要讀的元件離得近嗎（共同父元件就在一兩層之上）？', '提升到最近的共同父元件，用 props 傳下去', '書評篩選的星數'],
          ['剩下的：很多相隔很遠的元件都要讀', '全域狀態：Context 或 store', '購物車的內容、深色模式'],
        ] },
        { type: 'p', text: '下面的頁面照這張表放 state：選單的開關只有 `MenuButton` 用，是它自己的區域狀態；搜尋欄的文字只用來篩選書單，是 `BookList` 自己的；購物車有兩個元件要讀（頁首的 `CartBadge` 與書單的「加入購物車」），所以提升到它們的共同父元件 `App`。每個元件渲染時都在主控台印一行，看看每一次改變會讓誰重新渲染。' },
        { type: 'example', id: 'fe09-ex-where' },
        { type: 'p', text: '主控台的前五行是第一次渲染。按「選單」，只多了一行 `MenuButton 渲染`；在搜尋欄打「海」，只多了 `BookList 渲染`：區域狀態改變時，只有擁有它的元件（和它底下的元件）重新渲染。按「加入購物車」就不一樣了：`App` 的 state 變了，`App` 和它底下的四個元件全部重新渲染，連跟購物車無關的 `MenuButton` 也是，因為父元件重新渲染時，子元件預設都會跟著重新渲染。放得越高的 state，一改變就牽動越大的範圍。' },
        { type: 'p', text: '所以「全部放進全域」並不省事，它有三個代價。第一是重新渲染：全域的 state 一改，每個讀它的元件都要重新渲染；把搜尋欄打到一半的字放進全域，每打一個字都可能牽動整頁。第二是耦合（coupling）：任何元件都讀得到、也改得動，出了錯很難找出是誰改的，要改它的形狀也得動到四處的程式。第三是測試：只用 props 與自己 state 的元件可以單獨拿出來測，讀全域狀態的元件得先把整個 Provider 或 store 準備好。' },
        { type: 'callout', tone: 'warning', title: '不要因為之後可能用得到就放進全域', text: '常見的錯是一開始就把所有 state 放進一個全域的大物件，理由是「以後別的元件也許會用到」。等真的有第二個元件需要時再提升就好：從區域狀態提升到父元件，或從父元件搬進 Context，都只是一次小修改；反過來，要把已經全域化、到處都在讀寫的 state 收回來，就得一個一個找出用到它的地方。' },
      ],
    },
    {
      id: 'fe09-reducer', title: 'reducer：把狀態的變化寫在同一個地方',
      blocks: [
        { type: 'p', text: '購物車要處理好幾種變化：加入一本書（已經有就多一本）、移除、改數量、清空。用 `useState` 寫，這些規則會散在各個處理函式裡，每個都自己 `setCart(…)`：「同一本書加兩次是多一本，不是多一行」寫在書單的按鈕裡，「數量不能小於 1」寫在購物車的欄位裡。規則一多，就很難一眼看出購物車到底會怎麼變。React 的另一種寫法是 reducer：一個把所有變化集中在一起的函式 `(state, action) => 新的 state`，傳入目前的 state 和「發生了什麼事」，回傳下一個 state。' },
        { type: 'p', text: '`const [cart, dispatch] = useReducer(cartReducer, { lines: [] });` 和 `useState` 一樣回傳目前的 state，但第二個元素不是設定函式，而是 `dispatch`。元件不再自己算新的 state，只描述發生了什麼事：`dispatch({ type: \'add\', book })`。這個物件叫動作（action），習慣上用 `type` 說明是哪一種。React 收到動作，就用目前的 state 與這個動作呼叫 reducer，存下回傳的新 state，再重新渲染。用 TypeScript 時，動作正好寫成 FE03 的判別聯集：`type` 是判別屬性，每一種動作各自帶著自己需要的資料。一個好的 reducer 有三個特點：' },
        { type: 'list', ordered: true, items: [
          '它是純函式：同樣的 state 與動作，永遠回傳同樣的結果；不發請求、不用亂數或目前的時間，也不修改傳進來的 state，而是回傳新的物件與陣列（FE06 的不可變更新）。',
          '用 `switch (action.type)` 處理每一種動作：每個 `case` 裡的 `action` 已經窄化成那一種，`action.book` 只在 `add` 裡存在。',
          '`default` 寫 FE03 的窮舉檢查 `const unexpected: never = action;`，再丟出錯誤：新增了動作卻忘了處理，編譯器會指出來；執行時收到不認得的動作，也會立刻發現，而不是默默略過。',
        ] },
        { type: 'p', text: '下面的頁面裡，cart.ts 有購物車的動作與 reducer；main.tsx 在渲染之前，先把 reducer 當成普通的函式呼叫幾次、印出結果；App.tsx 用 `useReducer` 接上畫面。' },
        { type: 'example', id: 'fe09-ex-reducer' },
        { type: 'p', text: '先看主控台：沒有畫面、也沒有點擊，直接呼叫 `cartReducer` 就確認了「同一本加兩次是 2 本」「改成 3 本」，而且傳進去的 `empty` 在呼叫之後仍然是 0 本，因為 reducer 每次都回傳新的物件。reducer 不依賴 React，這種檢查很容易寫成自動測試，FE12 會用測試工具做這件事。再看型別：不存在的 `{ type: \'bogus\' }` 被回報 TS2322，訊息是 `Type \'"bogus"\' is not assignable to type \'"add" | "remove" | "setQuantity" | "clear"\'.`，也就是 `type` 只能是這四個字面值之一。最後在畫面上加入、改數量、移除、清空：每一種變化都經過同一個函式，每個處理函式都只剩一行 `dispatch`。' },
        { type: 'p', text: '窮舉檢查在這裡和 FE03 一樣有用。打開「動手改這個範例」，在 `CartAction` 的最後加上一種動作 `| { type: \'restock\' }`（記得把上一行結尾的分號移到新的這一行），再執行：編譯器在 `const unexpected: never = action;` 那一行回報 TS2322，`Type \'{ type: "restock"; }\' is not assignable to type \'never\'.`，指出這個 `switch` 還沒有處理新的動作。' },
        { type: 'table', head: ['比較', 'useState', 'useReducer'], rows: [
          ['怎麼改變 state', '呼叫設定函式，交出新的值', '`dispatch` 一個動作，由 reducer 算出新的值'],
          ['變化的規則寫在哪裡', '散在各個處理函式', '集中在 reducer 一個函式'],
          ['適合', '一兩個彼此無關的值，例如開關、欄位', '幾個相關的值一起變，或變化的種類很多，例如購物車'],
          ['怎麼測試規則', '通常要透過元件與點擊', 'reducer 是純函式，直接呼叫就能測'],
        ] },
        { type: 'callout', tone: 'warning', title: '在 reducer 裡修改 state，畫面不會更新', text: '`state.lines.push(…); return state;` 看起來也「加進去了」，但回傳的是同一個物件。React 用 `Object.is` 比較新舊 state（FE06），同一個就略過重新渲染，按了「加入」畫面沒有反應，主控台也沒有任何錯誤。reducer 裡的每一種變化都要產生新的物件與陣列：`[...state.lines, …]`、`state.lines.map(…)`、`state.lines.filter(…)`。' },
      ],
    },
    {
      id: 'fe09-context', title: 'Context：不必一層一層傳下去',
      blocks: [
        { type: 'p', text: '回頭看第一節的頁面：`Header` 自己不用購物車，只是把 `cart` 轉交給 `CartBadge`。真實的應用程式裡，從擁有 state 的元件到用它的元件常常隔著四、五層，例如 `App` → `Layout` → `Sidebar` → `CartSummary`：中間的每一層都得在 props 裡寫上自己用不到的 `cart` 與 `dispatch`，改一個名字就要改遍整條路。這叫逐層傳遞 props（prop drilling）。只隔一兩層時，傳 props 清楚又簡單，不必改；路很長、又有好幾個相隔很遠的元件要用時，才換成 Context。' },
        { type: 'p', text: 'Context 讓元件跳過中間的層級，直接讀到上層提供的值，分三個步驟：用 `createContext` 建立一個 Context；在上層用 `<CartContext.Provider value={…}>` 包住一段元件樹，提供值；底下任何一層的元件用 `useContext(CartContext)` 讀取，中間的元件什麼都不必傳。`createContext` 的參數是預設值，只在元件上方沒有任何 Provider 時才會用到。' },
        { type: 'p', text: '購物車常見的寫法是把 Context 與 reducer 放在一起：`CartProvider` 元件用 `useReducer` 保存購物車，把 `{ cart, dispatch }` 交給 Provider；再寫一個自訂 Hook `useCart()` 讀取它。預設值用 `null`，`useCart` 讀到 `null` 就丟出錯誤：忘了放 Provider 時，錯誤訊息立刻說出原因。而且 `null` 的情況已經丟出錯誤，`useCart()` 的回傳型別就是 `CartContextValue`，用的人可以直接解構，不必每次檢查；如果直接用 `useContext`，型別裡帶著 `null`，寫 `const { cart } = useContext(CartContext);` 會得到 TS2339：`Property \'cart\' does not exist on type \'CartContextValue | null\'.`。' },
        { type: 'example', id: 'fe09-ex-context' },
        { type: 'p', text: '這一頁和第一節是同一家書店，只是購物車改由 `CartProvider` 保存。`Header` 不再有任何 props，探針 `<Header />` 被編譯器接受；`dispatch` 帶著動作的型別穿過 Context，`{ type: \'bogus\' }` 照樣被拒絕。按「加入購物車」，主控台只多了兩行：`CartBadge` 與 `BookList`，也就是呼叫了 `useCart()` 的元件。`App`、`Header` 與 `MenuButton` 都沒有重新渲染：state 在 `CartProvider` 裡，`App` 沒有改變；`CartProvider` 重新渲染時，它的 `children` 還是 `App` 先前建好的那些元素，React 不必重新渲染它們，只通知讀了這個 Context 的元件。' },
        { type: 'p', text: '這也說明了 Context 的成本：Provider 的 `value` 一換，每一個讀它的元件都重新渲染。`BookList` 只用到 `dispatch`，而 `dispatch` 從來不會變，它還是跟著重新渲染，因為 `value` 每次都是一個新的物件 `{ cart, dispatch }`。讀的元件一多、變化又頻繁時，有兩個常見的做法：把 Context 拆開，例如 `dispatch` 單獨放一個 Context，只有按鈕的元件就不會因為購物車改變而重新渲染；讓 `value` 保持穩定，內容真的改變時才換新的物件（React 的 `useMemo` 可以做到）。也不要把變化很快、只有一兩個元件用的 state（例如欄位裡的文字）放進大家都在讀的 Context。' },
        { type: 'callout', tone: 'warning', title: '每個 Provider 都是一份獨立的 state', text: '`CartProvider` 每出現一次，就有一個自己的 `useReducer`。把書單和側欄分別包在兩個 `<CartProvider>` 裡，看起來都能用，其實是兩台購物車：在書單加入的書，側欄永遠看不到。Provider 要放在所有需要它的元件的共同上層，通常放一次就好；元件放到 Provider 外面時，`useCart` 會丟出錯誤，提醒你位置放錯了。' },
      ],
    },
    {
      id: 'fe09-server', title: '伺服器狀態：手上的是一份複本',
      blocks: [
        { type: 'p', text: '書單、庫存與書評的正本在伺服器上。頁面在某個時間點取得一份複本放進 state，從那一刻起它就可能過期：別的讀者寫了書評、庫存賣掉了，頁面都不知道。所以伺服器狀態要操心的事和購物車不同：什麼時候重新取得、等待時顯示什麼、失敗了怎麼辦，以及好幾個元件都要用時，要不要各自發一次請求。' },
        { type: 'p', text: 'FE08 在元件的 Effect 裡取得資料。把那段程式包成自訂 Hook `useBooks()`，讓 `TopBook` 與 `BookList` 都呼叫它，看起來很整齊，但這裡有一個常見的誤解：自訂 Hook 共用的是程式，不是 state。每個呼叫 `useBooks()` 的元件都有自己的 `useState` 與 Effect，頁面就送出兩次一模一樣的請求，手上也有兩份可能不一樣的複本。要共用同一份，就用上一節的模式：`BooksProvider` 取得一次、保存一份，`useBooks()` 改成從 Context 讀。' },
        { type: 'example', id: 'fe09-ex-server' },
        { type: 'p', text: '兩個元件、一個請求：「網路請求」裡只有一個 `GET /api/books`。按「重新整理」，`refresh()` 把狀態設回載入中，並把 `version` 加一；`version` 是 Effect 的相依值，一變 Effect 就重新執行，再取得一次，FE08 的 `ignore` 旗標也照樣保護著它。兩個元件一起變成「載入中…」，回應回來後一起顯示，全程只多一個請求。打開「動手改這個範例」，把 App.tsx 改成兩個 `<BooksProvider>` 各包一個元件再執行，「網路請求」就變成兩個。' },
        { type: 'p', text: '送出書評（POST）之後，手上的書單就舊了，有兩種做法：重新取得（呼叫 `refresh()`），或用伺服器回應的新資料直接更新複本裡的那一本書。這一頁的重新整理還有一個缺點：等待時書單整個消失，畫面會跳動。「先用舊的，同時重新驗證」（stale-while-revalidate）的想法是：手上有複本就先顯示它，即使它可能過期，同時在背景重新取得，拿到之後再換上。寫成 state，就是在成功的狀態多一個 `refreshing`：重新整理時保留 `books`，只把 `refreshing` 設成 `true`，畫面多一行「更新中…」。練習 4 就這樣做。' },
        { type: 'p', text: '把多份資料各自快取、同一份資料只發一次請求、回到分頁時自動重新取得、失敗時重試……伺服器狀態的工作很多，所以有專門處理它的資料取得函式庫，框架也有自己載入資料的方式（FE10、FE11）。它們做的事，就是把這一節手寫的 Provider 做得更完整；這一課不用任何函式庫，先把原理弄清楚。' },
        { type: 'callout', tone: 'warning', title: '不要把伺服器資料再複製一份到別的全域狀態', text: '把取得的書單另外存進一個全域的 state（例如存進購物車的 reducer，好讓「大家都拿得到」），等於多了一份複本：重新取得之後，只有其中一份被更新，畫面上兩處就對不上。伺服器狀態只保存在負責取得它的地方（這一課的 `BooksProvider`），其他元件都從那裡讀。' },
      ],
    },
    {
      id: 'fe09-store', title: '自己寫一個小 store',
      blocks: [
        { type: 'p', text: 'Context 不是唯一的全域狀態。另一種做法是把資料放在 React 外面：一個模組裡的變數，加上一份「資料變了要通知誰」的清單，這叫 store。元件訂閱（subscribe）它，資料改變時 store 通知每一個訂閱者，React 再重新渲染那些元件。React 提供 `useSyncExternalStore(subscribe, getSnapshot)` 接上這種外部的 store：`subscribe` 登記一個回呼函式並回傳取消登記的函式，`getSnapshot` 回傳目前的資料。' },
        { type: 'p', text: '下面的「想讀清單」就是這樣：store.ts 用模組層級的變數 `saved` 保存想讀的書，`toggle` 換上一個新的陣列並通知訂閱者；`useWishlist()` 用 `useSyncExternalStore` 讀它。不需要 Provider，任何元件 `import` 就能用。' },
        { type: 'example', id: 'fe09-ex-store' },
        { type: 'p', text: '按兩本書的「加入想讀」：頁首變成 2 本，被選的按鈕標上 `aria-pressed="true"`（可以在 DOM 樹裡看到）。再看主控台：`App` 只渲染了一次，因為資料不在任何元件的 state 裡；`WishCount` 每次變化都重新渲染，因為它訂閱了 store。很多狀態管理函式庫在底層做的就是這件事：資料放在 React 外面，元件訂閱它，再加上「只在用到的那一部分改變時才重新渲染」、開發工具這些功能。這一課的頁面只能匯入 `react` 與 `react-dom`，所以自己寫一個最小的版本，看清楚原理。' },
        { type: 'callout', tone: 'warning', title: 'getSnapshot 在資料沒變時要回傳同一個值', text: 'React 用 `Object.is` 比較 `getSnapshot` 前後兩次的結果，不同就當成資料變了、重新渲染。如果寫成 `getSnapshot: () => [...saved]`，每次呼叫都是新的陣列，React 會以為資料一直在變，不停重新渲染，最後丟出錯誤，畫面消失。所以 store 裡的資料要用不可變的方式更新：改變時換一個新的陣列（像 `toggle` 那樣），沒變時 `getSnapshot` 回傳同一個。' },
      ],
    },
    {
      id: 'fe09-choose', title: '從區域開始，需要時才往上搬',
      blocks: [
        { type: 'p', text: '這一課的工具各有各的位置，也並不互斥：同一台購物車可以同時用 reducer 與 Context；一個頁面裡，大部分的 state 仍然是區域的。避免不必要的全域狀態，最簡單的方法是照順序往上搬，每往上一步都要有理由：' },
        { type: 'list', ordered: true, items: [
          '先用區域狀態：`useState` 放在用它的元件裡。',
          '兩三個相近的元件要用：提升到最近的共同父元件，用 props 傳下去。',
          '變化的種類多、規則複雜：在同一個位置改用 `useReducer`，state 不必因此搬家。',
          '很多相隔很遠的元件都要用：Context（常搭配 reducer），或一個 store。',
          '伺服器的資料：交給負責取得它的 Provider（或資料取得函式庫），不要再複製進全域的 client state。',
        ] },
        { type: 'table', head: ['工具', '資料在哪裡', '改變時誰重新渲染', '適合'], rows: [
          ['`useState` 加 props', '某個元件的 state', '那個元件和它底下的元件', '區域狀態、相近元件共用'],
          ['`useReducer`', '某個元件的 state', '同上', '變化的種類多、規則要集中'],
          ['Context', 'Provider 元件的 state', '讀這個 Context 的每一個元件', '很多相隔很遠的元件共用、變化不太頻繁'],
          ['store 加 `useSyncExternalStore`', 'React 外面的模組', '訂閱它的元件', '全域的 client state，不想多一層 Provider'],
          ['資料取得的 Provider 或函式庫', '負責取得資料的地方', '讀這份資料的元件', '伺服器狀態'],
        ] },
        { type: 'callout', tone: 'tip', title: '先畫出誰需要這份資料', text: '決定一份 state 放哪裡之前，先在元件樹上圈出所有讀它、改它的元件，再照第一節的表由上往下問。答案常常比想像的低：很多看起來「全站都要用」的 state，其實只有一頁、甚至一個元件在用。' },
      ],
    },
  ],
  examples: [],
  exercises: [],
  quiz: [
    {
      id: 'fe09-q1', prompt: '書評卡片上的「看全文」按鈕控制這一則書評展不展開，沒有其他元件需要知道。這份 state 應該放在哪裡？',
      options: [
        '放進全域的 Context，之後別的元件要用比較方便',
        '寫在網址裡，重新整理之後還在',
        '這張書評卡片自己的 `useState`',
        '提升到 `App`，用 props 一路傳下來',
      ],
      answer: 2,
      explanation: '只有一個元件要讀，就是區域狀態：放在那個元件裡，改變時也只有它重新渲染。放進全域 Context 或提升到 `App`，每次展開都會牽動更多元件，也讓不相關的元件拿得到它；「之後也許會用到」不是理由，真的需要時再提升。展開與否不需要分享，也不必在重新整理後保留，不必寫進網址。',
    },
    {
      id: 'fe09-q2', prompt: '購物車的 state 已經有每一本書與數量，頁首要顯示「共 NT$ 1120」。下面哪一種做法最好？',
      options: [
        '渲染時用購物車的內容算出合計，不另外存',
        '另外用 `useState` 存合計，每次改購物車時記得一起更新',
        '把合計放進 Context，讓每個元件都能讀',
        '請伺服器算好合計，每次改數量就重新取得',
      ],
      answer: 0,
      explanation: '合計能從購物車算出來，是衍生值，規則表的第一個問題就把它排除了：渲染時計算即可。另外存一份 state，就得記得每次一起更新，漏一次就對不上；放進 Context 只是把重複的資料放到更多地方；購物車只存在瀏覽器裡，為了算合計去問伺服器，只是多了請求與等待。',
    },
    {
      id: 'fe09-q3', prompt: '按下「加入」之後，購物車的畫面沒有任何變化，主控台也沒有錯誤。問題在哪裡？',
      code: { language: 'TypeScript', text: [
        'function cartReducer(state: CartState, action: CartAction): CartState {',
        '  switch (action.type) {',
        "    case 'add':",
        '      state.lines.push({ book: action.book, quantity: 1 });',
        '      return state;',
        '    // …',
        '  }',
        '}',
      ].join('\n') },
      options: [
        '`useReducer` 的 state 只能是數字或字串',
        'reducer 修改了原本的 state 又回傳同一個物件，React 用 `Object.is` 比較，認為沒有改變而略過重新渲染',
        'React 會擋下 reducer 裡的 `push`，所以這一行沒有執行',
        '`dispatch` 之後還要自己呼叫一個讓畫面重新渲染的函式',
      ],
      answer: 1,
      explanation: 'reducer 回傳的還是同一個 `state` 物件，React 比較新舊 state 發現是同一個，就不重新渲染；資料其實已經被改了，只是畫面不知道。要回傳新的物件：`{ lines: [...state.lines, { book: action.book, quantity: 1 }] }`。`useReducer` 的 state 可以是任何值；React 不會攔下 `push`，也不會提醒你；React 沒有讓你手動要求重新渲染的函式，重新渲染是由新的 state 觸發的。',
    },
    {
      id: 'fe09-q4', prompt: '`CartAction` 是 `add`、`remove`、`setQuantity`、`clear` 四種動作的判別聯集，`dispatch` 來自 `useReducer(cartReducer, …)`。在元件裡寫了 `dispatch({ type: \'restock\' })`，會發生什麼事？',
      options: [
        '編譯器回報 TS2322：`\'restock\'` 不是 `CartAction` 允許的任何一種 `type`',
        '沒有任何錯誤，reducer 會自動略過不認得的動作',
        '編譯器要求在 reducer 的 `switch` 裡加上 `case \'restock\'`',
        'React 會把不認得的動作改成 `clear`',
      ],
      answer: 0,
      explanation: '`dispatch` 的參數型別來自 reducer 的 `action: CartAction`，`type` 只能是四個字面值之一，所以拼錯或不存在的動作在編譯時就被擋下（TS2322）。編譯器不會因此要求你多寫一個 `case`：`CartAction` 裡根本沒有這種動作，要新增動作得先改聯集本身，那時 `default` 的窮舉檢查才會指出每個要處理的 `switch`。reducer 不會自動略過任何東西，React 也不會改寫你的動作。',
    },
    {
      id: 'fe09-q5', prompt: '`CartProvider` 用 `useReducer` 保存購物車，把 `{ cart, dispatch }` 交給 Provider。`App` 渲染 `<CartProvider><Header /><BookList /></CartProvider>`，其中只有 `Header` 裡的 `CartBadge` 和 `BookList` 呼叫了 `useCart()`。加入一本書之後，除了保存 state 的 `CartProvider` 本身，還有哪些元件會重新渲染？',
      options: [
        '`App` 底下的每一個元件',
        '只有 `CartBadge`，因為只有它顯示購物車的內容',
        '`CartBadge` 與 `BookList`：讀了這個 Context 的元件都會重新渲染',
        '都不會，Context 的值改變不會讓元件重新渲染',
      ],
      answer: 2,
      explanation: 'Provider 的 `value` 換成新的物件時，每一個讀這個 Context 的元件都重新渲染；`BookList` 只用了 `dispatch` 也一樣，因為 `value` 是新的物件。`App` 與 `Header` 沒有讀 Context，而 `CartProvider` 的 `children` 是 `App` 先前建好的元素，React 不必重新渲染它們。Context 的值改變一定會讓讀它的元件更新，否則畫面就不會反映購物車的變化。',
    },
    {
      id: 'fe09-q6', prompt: '忘了在上層放 `<CartProvider>` 時，下面兩種 `CartContext` 的寫法會怎樣？',
      code: { language: 'TypeScript', text: [
        '// 寫法甲',
        'const CartContext = createContext<CartContextValue>({ cart: { lines: [] }, dispatch: () => {} });',
        '',
        '// 寫法乙',
        'const CartContext = createContext<CartContextValue | null>(null);',
        'function useCart() {',
        '  const value = useContext(CartContext);',
        "  if (value === null) throw new Error('useCart 必須放在 CartProvider 裡面使用');",
        '  return value;',
        '}',
      ].join('\n') },
      options: [
        '兩種都會在編譯時被擋下來',
        '甲會丟出錯誤，乙會默默使用一台空的購物車',
        '兩種都一樣，React 會自動補上缺少的 Provider',
        '甲：畫面顯示空的購物車，按「加入」沒有反應也沒有錯誤；乙：立刻丟出錯誤，訊息說出少了 CartProvider',
      ],
      answer: 3,
      explanation: '甲的預設值是一台假的購物車，`dispatch` 什麼也不做：少了 Provider 時沒有任何錯誤，只是按鈕失效，很難發現原因。乙以 `null` 當預設值，`useCart` 一讀到 `null` 就丟出錯誤，第一次執行就知道 Provider 放錯了；而且 `useCart()` 的回傳型別不含 `null`，用的人不必再檢查。少了 Provider 不是型別錯誤，編譯器看不出來；說甲會丟出錯誤、乙會默默使用空的購物車，正好把兩者說反了；React 也不會替你補上 Provider。',
    },
    {
      id: 'fe09-q7', prompt: '`TopBook` 與 `BookList` 都呼叫下面的 `useBooks()`。頁面載入後會送出幾次 `GET /api/books`？',
      code: { language: 'TypeScript', text: [
        'function useBooks() {',
        "  const [state, setState] = useState<BooksState>({ status: 'loading' });",
        '  useEffect(() => {',
        "    fetchBooks().then(books => setState({ status: 'success', books }));",
        '  }, []);',
        '  return state;',
        '}',
      ].join('\n') },
      options: [
        '一次：同一個自訂 Hook 會共用同一份 state',
        '兩次：每個呼叫它的元件都有自己的 `useState` 與 Effect',
        '一次：React 會自動合併相同網址的請求',
        '零次：自訂 Hook 裡不能使用 Effect',
      ],
      answer: 1,
      explanation: '自訂 Hook 共用的是程式，不是 state：`TopBook` 與 `BookList` 各自呼叫一次，各有一份 state、各執行一次 Effect，所以送出兩次請求，手上有兩份複本。要共用同一份，就把取得資料的程式移到一個 Provider，`useBooks()` 改成從 Context 讀。React 不會合併請求；自訂 Hook 裡可以使用任何 Hook，包括 `useEffect`。',
    },
    {
      id: 'fe09-q8', prompt: '讀者送出書評（POST 成功）之後，頁面上的書單還顯示舊的書評數。下面哪一種做法最合適？',
      options: [
        '什麼都不做，讀者下次重新整理頁面就會更新',
        '把書單另外存一份到購物車的 Context，之後兩邊一起改',
        '把書單從畫面上移除，直到讀者自己按「重新整理」',
        '重新取得書單（或用伺服器回應的新資料更新複本），等待時先顯示舊的書單並標示「更新中…」',
      ],
      answer: 3,
      explanation: '頁面手上的是伺服器資料的複本，POST 之後它就過期了：重新取得，或用伺服器回應的新資料更新那一本書。等待時先顯示手上的舊資料、標示正在更新，是 stale-while-revalidate 的想法，畫面不會突然變空。什麼都不做，讀者會以為書評沒有送出；多存一份到別的全域 state，只是多一份要記得同步的複本；把書單移除則讓畫面無緣無故變空。',
    },
  ],
  webCode: { examples, exercises },
};
