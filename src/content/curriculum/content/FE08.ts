import type { WebExample, WebExercise, WebRoute, WebStep } from '@/lib/webcode/lesson';
import type { LessonContent } from '../schema';

/*
 * FE08 Effects and data fetching (FE-3, engine stage W12: module pages with React). Rendering stays pure; side effects
 * go to event handlers first and to an Effect only to synchronise with something outside React because the component
 * is on screen. useEffect runs after render and commit; its dependency array (compared with Object.is) says when it runs
 * again; its cleanup runs before the next run and on unmount (the order shown with console lines; Strict Mode's extra
 * run in one sentence). Effects that should not exist (a total stored by an Effect with a missing dependency, and its
 * rewrite as a value computed while rendering). Fetching in an Effect with FE03's discriminated union (loading, success,
 * empty, error), `response.ok`, the TS2345 of an async Effect and the TS2339 of reading `books` before narrowing. Races
 * when a category is switched quickly, fixed either with an `ignore` flag set in the cleanup or with an AbortController
 * whose cleanup aborts the request (the pretend fetch honours `signal` since FE-3), with the AbortError skipped in the
 * catch path so a cancelled request never shows an error; the race page shows the unfixed shelf and both fixes side by
 * side, and the race exercise accepts both. Timers in Effects: the stale closure with `[]` and the updater fix, and the
 * interval a missing cleanup leaves running after unmount.
 *
 * Every page is a module page (index.html names main.tsx; main.tsx renders App.tsx). React is the production build: no
 * development warnings, no Strict Mode double run, and an update to an unmounted component is silently ignored, so a
 * leaked timer is made visible by the console line its own callback prints. Every compiler message quoted in the text
 * was confirmed by running it. Out of scope (FE08): useReducer, context, data-fetching libraries' APIs, Suspense for
 * data, server components.
 */

/** A module or a page written as it appears in the editor. The pages' own code never uses template literals. */
const code = (text: TemplateStringsArray) => text.raw[0].replace(/^\n/, '').replace(/\n$/, '');
/** A small edit of a reference file, failing loudly when the text to replace is not there. */
const swap = (text: string, from: string, to: string) => {
  if (!text.includes(from)) throw new Error(`FE08: "${from}" is not in the file`);
  return text.replace(from, to);
};

const ROOT_PAGE = ['<div id="root"></div>', '<script type="module" src="main.tsx"></script>'].join('\n');
const MAIN = code`
import { createRoot } from 'react-dom/client';
import App from './App';

createRoot(document.getElementById('root')!).render(<App />);`;
const CSS = code`
body {
  font-family: sans-serif;
  margin: 12px;
}
button {
  margin: 0 6px 6px 0;
}
[aria-pressed="true"] {
  font-weight: bold;
  text-decoration: underline;
}
[role="alert"] {
  color: #b03a2e;
}`;

// ---- examples -------------------------------------------------------------------------------------------------------

const ORDER_APP = code`
import { useEffect, useState } from 'react';

function BookPreview({ title }: { title: string }) {
  console.log('渲染：' + title);

  useEffect(() => {
    console.log('Effect：' + title);
    document.title = title + '｜島嶼書店';
    return () => {
      console.log('清除：' + title);
      document.title = '島嶼書店';
    };
  }, [title]);

  return <p id="preview">正在預覽：{title}</p>;
}

export default function App() {
  const [title, setTitle] = useState('潮汐的故事');
  const [likes, setLikes] = useState(0);
  const [open, setOpen] = useState(true);

  return (
    <section>
      <button id="next" onClick={() => setTitle('星空觀察手冊')}>換一本</button>
      <button id="like" onClick={() => setLikes(likes + 1)}>喜歡（{likes}）</button>
      <button id="close" onClick={() => setOpen(false)}>關閉預覽</button>
      {open && <BookPreview title={title} />}
    </section>
  );
}`;

const DERIVED_APP = code`
import { useEffect, useState } from 'react';

type Format = 'paperback' | 'hardcover';
interface Line { quantity: number; format: Format }
const PRICES: Record<Format, number> = { paperback: 320, hardcover: 450 };

function StoredTotal({ quantity, format }: Line) {
  const [total, setTotal] = useState(0);
  useEffect(() => {
    setTotal(PRICES[format] * quantity);
  }, [quantity]);
  console.log('Effect 版渲染：NT$ ' + total);
  return <p id="stored">Effect 版合計：NT$ {total}</p>;
}

function ComputedTotal({ quantity, format }: Line) {
  const total = PRICES[format] * quantity;
  return <p id="computed">計算版合計：NT$ {total}</p>;
}

export default function App() {
  const [quantity, setQuantity] = useState(1);
  const [format, setFormat] = useState<Format>('paperback');

  return (
    <section>
      <button id="more" onClick={() => setQuantity(quantity + 1)}>多買一本（{quantity}）</button>
      <select id="format" value={format}
        onChange={e => setFormat(e.target.value === 'hardcover' ? 'hardcover' : 'paperback')}>
        <option value="paperback">平裝 NT$ 320</option>
        <option value="hardcover">精裝 NT$ 450</option>
      </select>
      <StoredTotal quantity={quantity} format={format} />
      <ComputedTotal quantity={quantity} format={format} />
    </section>
  );
}`;

const SHELF_TYPES = code`
export interface Book {
  id: number;
  title: string;
}

export type BooksState =
  | { status: 'loading' }
  | { status: 'success'; books: Book[] }
  | { status: 'error'; message: string };`;

const SHELF_APP = code`
import { useEffect, useState } from 'react';
import type { Book, BooksState } from './books';

const SHELVES = [
  { id: 'new', name: '新書' },
  { id: 'preorder', name: '預購' },
  { id: 'archive', name: '倉庫' },
];

function ShelfView({ state }: { state: BooksState }) {
  if (state.status === 'loading') return <p role="status">載入中…</p>;
  if (state.status === 'error') return <p role="alert">{state.message}</p>;
  if (state.books.length === 0) return <p id="empty">這個書架目前沒有書</p>;
  return (
    <ul>
      {state.books.map(book => <li key={book.id}>{book.title}</li>)}
    </ul>
  );
}

export default function App() {
  const [shelf, setShelf] = useState('new');
  const [state, setState] = useState<BooksState>({ status: 'loading' });

  useEffect(() => {
    setState({ status: 'loading' });
    async function load() {
      try {
        const response = await fetch('/api/shelves/' + shelf);
        if (!response.ok) throw new Error('HTTP ' + response.status);
        const books: Book[] = await response.json();
        setState({ status: 'success', books });
      } catch {
        setState({ status: 'error', message: '書單載入失敗，請稍後再試' });
      }
    }
    load();
  }, [shelf]);

  return (
    <section>
      <nav>
        {SHELVES.map(item => (
          <button key={item.id} aria-pressed={item.id === shelf} onClick={() => setShelf(item.id)}>
            {item.name}
          </button>
        ))}
      </nav>
      <ShelfView state={state} />
    </section>
  );
}`;
const NEW_BOOKS = [
  { id: 1, title: '潮汐的故事' },
  { id: 2, title: '島嶼植物圖鑑' },
  { id: 3, title: '星空觀察手冊' },
];
const shelfRoutes = (newDelay: number): WebRoute[] => [
  { path: '/api/shelves/new', body: NEW_BOOKS, delay: newDelay },
  { path: '/api/shelves/preorder', body: [], delay: 100 },
  { path: '/api/shelves/archive', status: 500, body: { error: '倉庫系統維護中' }, delay: 100 },
];

// The race page: the unfixed shelf and the two fixes side by side, each a module of its own; ShelfView draws them all.
const RACE_VIEW = code`
import type { BooksState } from './books';

const SHELVES = [
  { id: 'new', name: '新書' },
  { id: 'preorder', name: '預購' },
];

interface Props {
  shelf: string;
  onPick: (shelf: string) => void;
  state: BooksState;
}

export default function ShelfView({ shelf, onPick, state }: Props) {
  return (
    <div>
      {SHELVES.map(item => (
        <button key={item.id} aria-pressed={item.id === shelf} onClick={() => onPick(item.id)}>
          {item.name}
        </button>
      ))}
      {state.status === 'loading' && <p role="status">載入中…</p>}
      {state.status === 'error' && <p role="alert">{state.message}</p>}
      {state.status === 'success' && state.books.length === 0 && <p className="empty">這個書架目前沒有書</p>}
      {state.status === 'success' && state.books.length > 0 && (
        <ul>{state.books.map(book => <li key={book.id}>{book.title}</li>)}</ul>
      )}
    </div>
  );
}`;
const RACE_PLAIN = code`
import { useEffect, useState } from 'react';
import ShelfView from './ShelfView';
import type { Book, BooksState } from './books';

export default function PlainShelf() {
  const [shelf, setShelf] = useState('new');
  const [state, setState] = useState<BooksState>({ status: 'loading' });

  useEffect(() => {
    setState({ status: 'loading' });
    async function load() {
      try {
        const response = await fetch('/api/shelves/' + shelf);
        if (!response.ok) throw new Error('HTTP ' + response.status);
        const books: Book[] = await response.json();
        setState({ status: 'success', books });
      } catch {
        setState({ status: 'error', message: '書單載入失敗，請稍後再試' });
      }
    }
    load();
  }, [shelf]);

  return <ShelfView shelf={shelf} onPick={setShelf} state={state} />;
}`;
const RACE_IGNORE = code`
import { useEffect, useState } from 'react';
import ShelfView from './ShelfView';
import type { Book, BooksState } from './books';

export default function IgnoreShelf() {
  const [shelf, setShelf] = useState('new');
  const [state, setState] = useState<BooksState>({ status: 'loading' });

  useEffect(() => {
    let ignore = false;
    setState({ status: 'loading' });
    async function load() {
      try {
        const response = await fetch('/api/shelves/' + shelf);
        if (!response.ok) throw new Error('HTTP ' + response.status);
        const books: Book[] = await response.json();
        if (!ignore) setState({ status: 'success', books });
      } catch {
        if (!ignore) setState({ status: 'error', message: '書單載入失敗，請稍後再試' });
      }
    }
    load();
    return () => {
      ignore = true;
    };
  }, [shelf]);

  return <ShelfView shelf={shelf} onPick={setShelf} state={state} />;
}`;
const RACE_ABORT = code`
import { useEffect, useState } from 'react';
import ShelfView from './ShelfView';
import type { Book, BooksState } from './books';

export default function AbortShelf() {
  const [shelf, setShelf] = useState('new');
  const [state, setState] = useState<BooksState>({ status: 'loading' });

  useEffect(() => {
    const controller = new AbortController();
    setState({ status: 'loading' });
    async function load() {
      try {
        const response = await fetch('/api/shelves/' + shelf, { signal: controller.signal });
        if (!response.ok) throw new Error('HTTP ' + response.status);
        const books: Book[] = await response.json();
        setState({ status: 'success', books });
      } catch (error) {
        if (error instanceof DOMException && error.name === 'AbortError') return;
        setState({ status: 'error', message: '書單載入失敗，請稍後再試' });
      }
    }
    load();
    return () => controller.abort();
  }, [shelf]);

  return <ShelfView shelf={shelf} onPick={setShelf} state={state} />;
}`;
const RACE_PAGE_APP = code`
import AbortShelf from './AbortShelf';
import IgnoreShelf from './IgnoreShelf';
import PlainShelf from './PlainShelf';

export default function App() {
  return (
    <>
      <section id="plain">
        <h3>沒有清除函式</h3>
        <PlainShelf />
      </section>
      <section id="ignore">
        <h3>ignore 旗標</h3>
        <IgnoreShelf />
      </section>
      <section id="abort">
        <h3>AbortController</h3>
        <AbortShelf />
      </section>
    </>
  );
}`;

const TIMERS_APP = code`
import { useEffect, useState } from 'react';

function StaleBanner({ onClose }: { onClose: () => void }) {
  const [left, setLeft] = useState(10);
  useEffect(() => {
    const id = setInterval(() => {
      console.log('A 的計時器：left 是 ' + left);
      setLeft(left - 1);
    }, 1000);
    return () => clearInterval(id);
  }, []);
  return (
    <div className="banner" id="a">
      <p>A（寫成 left - 1）：剩 {left} 秒</p>
      <button onClick={onClose}>關閉 A</button>
    </div>
  );
}

function LeakyBanner({ onClose }: { onClose: () => void }) {
  const [left, setLeft] = useState(10);
  useEffect(() => {
    setInterval(() => {
      console.log('B 的計時器還在跑');
      setLeft(l => l - 1);
    }, 1000);
  }, []);
  return (
    <div className="banner" id="b">
      <p>B（沒有清除函式）：剩 {left} 秒</p>
      <button onClick={onClose}>關閉 B</button>
    </div>
  );
}

export default function App() {
  const [showA, setShowA] = useState(true);
  const [showB, setShowB] = useState(true);
  return (
    <section>
      {showA && <StaleBanner onClose={() => setShowA(false)} />}
      {showB && <LeakyBanner onClose={() => setShowB(false)} />}
    </section>
  );
}`;
const TICKS = (n: number) => Array.from({ length: n }, () => ['A 的計時器：left 是 10', 'B 的計時器還在跑']).flat();

const examples: WebExample[] = [
  {
    id: 'fe08-ex-order', title: '渲染、Effect 與清除的順序',
    description: '`BookPreview` 用 Effect 把正在預覽的書名同步到分頁標題（`document.title`），清除函式把標題改回「島嶼書店」；渲染、Effect 與清除時各在主控台印一行。「喜歡」只改 `App` 的另一個 state，「換一本」改變 `title`，「關閉預覽」讓 `BookPreview` 離開畫面。',
    files: { html: ROOT_PAGE, css: CSS, modules: { 'App.tsx': ORDER_APP, 'main.tsx': MAIN } },
    observe: [
      { check: 'console', lines: ['渲染：潮汐的故事', 'Effect：潮汐的故事'], label: '先渲染，畫面更新之後 Effect 才執行' },
      { do: 'click', selector: '#like' },
      { check: 'console', lines: ['渲染：潮汐的故事', 'Effect：潮汐的故事', '渲染：潮汐的故事'], label: '按「喜歡」：`BookPreview` 重新渲染，但 `title` 沒變，Effect 沒有再執行' },
      { do: 'click', selector: '#next' },
      { check: 'console', lines: ['渲染：潮汐的故事', 'Effect：潮汐的故事', '渲染：潮汐的故事', '渲染：星空觀察手冊', '清除：潮汐的故事', 'Effect：星空觀察手冊'], label: '按「換一本」：先渲染新書，再用舊的值清除，最後用新的值執行 Effect' },
      { do: 'click', selector: '#close' },
      { check: 'console', lines: ['渲染：潮汐的故事', 'Effect：潮汐的故事', '渲染：潮汐的故事', '渲染：星空觀察手冊', '清除：潮汐的故事', 'Effect：星空觀察手冊', '清除：星空觀察手冊'], label: '按「關閉預覽」：元件卸載，只執行清除函式' },
      { check: 'text', selector: 'title', text: '島嶼書店', label: '清除函式把分頁標題改回「島嶼書店」' },
    ],
  },
  {
    id: 'fe08-ex-derived', title: '存起來的合計與算出來的合計',
    description: '同一筆訂購的兩個合計：「Effect 版」把合計存成 state，在 Effect 裡用 `setTotal` 更新，依賴陣列只寫了 `quantity`；「計算版」在渲染時直接算。Effect 版每次渲染都在主控台印出它畫的金額。',
    files: { html: ROOT_PAGE, css: CSS, modules: { 'App.tsx': DERIVED_APP, 'main.tsx': MAIN } },
    observe: [
      { check: 'console', lines: ['Effect 版渲染：NT$ 0', 'Effect 版渲染：NT$ 320'], label: 'Effect 版一開始渲染了兩次：第一次畫的是 NT$ 0' },
      { do: 'select', selector: '#format', value: 'hardcover' },
      { check: 'text', selector: '#computed', text: '計算版合計：NT$ 450', label: '改成精裝：計算版立刻變成 NT$ 450' },
      { check: 'text', selector: '#stored', text: 'Effect 版合計：NT$ 320', label: 'Effect 版停在 NT$ 320：依賴陣列漏了 `format`' },
      { do: 'click', selector: '#more' },
      { check: 'text', selector: '#stored', text: 'Effect 版合計：NT$ 900', label: '按「多買一本」，`quantity` 改變，Effect 版才追上 NT$ 900' },
    ],
  },
  {
    id: 'fe08-ex-shelves', title: '一個請求，四種畫面',
    description: '書架頁：`BooksState` 是 books.ts 裡以 `status` 為判別屬性的判別聯集。Effect 依 `shelf` 向 `/api/shelves/…` 取得書單，`ShelfView` 依狀態渲染。這個模擬伺服器的新書 600 毫秒後回應三本書，預購回應空陣列，倉庫回應 500。',
    files: { html: ROOT_PAGE, css: CSS, modules: { 'App.tsx': SHELF_APP, 'books.ts': SHELF_TYPES, 'main.tsx': MAIN } },
    setup: { api: shelfRoutes(600) },
    observe: [
      { check: 'text', selector: '[role="status"]', text: '載入中…', label: '回應到達之前，畫面顯示「載入中…」' },
      { do: 'wait', ms: 600 },
      { check: 'count', selector: 'li', count: 3, label: '新書的回應到了：狀態變成 `success`，列出三本書' },
      { do: 'click', selector: 'nav button:nth-child(2)' },
      { do: 'wait', ms: 100 },
      { check: 'text', selector: '#empty', text: '這個書架目前沒有書', label: '預購回應 200 與空陣列：這是成功，顯示空狀態，不是錯誤' },
      { do: 'click', selector: 'nav button:nth-child(3)' },
      { do: 'wait', ms: 100 },
      { check: 'text', selector: '[role="alert"]', text: '書單載入失敗，請稍後再試', label: '倉庫回應 500：`response.ok` 是 `false`，丟出的錯誤落到 `catch`' },
      { check: 'types', rejects: "import type { BooksState } from './books';\nconst s: BooksState = { status: 'success' };", code: 2322, label: '`BooksState` 寫不出「成功卻沒有書」：編譯器回報 TS2322' },
    ],
  },
  {
    id: 'fe08-ex-race', title: '三個書架：沒有清除、忽略與取消',
    description: '三個書架都用 ShelfView.tsx 顯示，差別只在 Effect：PlainShelf.tsx 和上一個範例一樣沒有清除函式，IgnoreShelf.tsx 用 `ignore` 旗標，AbortShelf.tsx 用 `AbortController`。這次新書的伺服器很慢，900 毫秒才回應，預購只要 100 毫秒；頁面一打開，就在三個書架各按一次「預購」。',
    files: { html: ROOT_PAGE, css: CSS, modules: { 'App.tsx': RACE_PAGE_APP, 'PlainShelf.tsx': RACE_PLAIN, 'IgnoreShelf.tsx': RACE_IGNORE, 'AbortShelf.tsx': RACE_ABORT, 'ShelfView.tsx': RACE_VIEW, 'books.ts': SHELF_TYPES, 'main.tsx': MAIN } },
    setup: { api: shelfRoutes(900) },
    observe: [
      { do: 'click', selector: '#plain button:nth-child(2)' },
      { do: 'click', selector: '#ignore button:nth-child(2)' },
      { do: 'click', selector: '#abort button:nth-child(2)' },
      { check: 'request', path: '/api/shelves/new', count: 3, label: '三個書架的新書請求都已經送出（AbortController 那一個隨後被取消）' },
      { check: 'text', selector: '#abort [role="status"]', text: '載入中…', label: 'AbortController 的書架：被取消的請求落到 `catch`，`AbortError` 被略過，畫面是「載入中…」而不是錯誤' },
      { do: 'wait', ms: 900 },
      { check: 'count', selector: '#plain li', count: 3, label: '沒有清除函式：900 毫秒時新書的回應晚到，把預購的空書架換成三本新書' },
      { check: 'text', selector: '#ignore .empty', text: '這個書架目前沒有書', label: '`ignore` 旗標：新書的回應到了卻被忽略，畫面停在預購' },
      { check: 'text', selector: '#abort .empty', text: '這個書架目前沒有書', label: '`AbortController`：新書的請求被取消，回應不會到，畫面停在預購' },
    ],
  },
  {
    id: 'fe08-ex-timers', title: '兩個倒數，各少了一樣',
    description: '兩個限時優惠的倒數，都在依賴陣列為 `[]` 的 Effect 裡用 `setInterval` 每秒減一：A 有清除函式，計時器裡卻寫 `setLeft(left - 1)`；B 用了函式更新，卻沒有清除函式。兩個計時器每次執行都在主控台印一行。',
    files: { html: ROOT_PAGE, css: CSS, modules: { 'App.tsx': TIMERS_APP, 'main.tsx': MAIN } },
    observe: [
      { do: 'wait', ms: 3000 },
      { check: 'text', selector: '#b p', text: 'B（沒有清除函式）：剩 7 秒', label: '3 秒後，B 從 10 數到 7' },
      { check: 'text', selector: '#a p', text: 'A（寫成 left - 1）：剩 9 秒', label: 'A 卻停在 9' },
      { check: 'console', lines: TICKS(3), label: 'A 的計時器每一秒讀到的 `left` 都是 10' },
      { do: 'click', selector: '#a button' },
      { do: 'click', selector: '#b button' },
      { do: 'wait', ms: 2000 },
      { check: 'count', selector: '.banner', count: 0, label: '兩個橫幅都關掉了' },
      { check: 'console', lines: [...TICKS(3), 'B 的計時器還在跑', 'B 的計時器還在跑'], label: '關掉之後，A 的計時器停了，B 的計時器還在每秒執行' },
    ],
  },
];

// ---- exercises ------------------------------------------------------------------------------------------------------

// Exercise 1: load the new books on mount, with loading, success, empty and error states.
const LOAD_BOOKS = code`
export interface Book {
  id: number;
  title: string;
}`;
const LOAD_STARTER = code`
import { useState } from 'react';
import type { Book } from './books';

export default function App() {
  const [books, setBooks] = useState<Book[]>([]);
  // 元件出現時，向 /api/books 取得書單

  return (
    <section>
      <h2>島嶼書店的新書</h2>
      <ul>
        {books.map(book => <li key={book.id}>{book.title}</li>)}
      </ul>
    </section>
  );
}`;
const LOAD_SOLUTION = code`
import { useEffect, useState } from 'react';
import type { Book } from './books';

export type BooksState =
  | { status: 'loading' }
  | { status: 'success'; books: Book[] }
  | { status: 'error'; message: string };

function NewBooks({ state }: { state: BooksState }) {
  if (state.status === 'loading') return <p role="status">載入中…</p>;
  if (state.status === 'error') return <p role="alert">{state.message}</p>;
  if (state.books.length === 0) return <p id="empty">目前沒有上架的書</p>;
  return (
    <ul>
      {state.books.map(book => <li key={book.id}>{book.title}</li>)}
    </ul>
  );
}

export default function App() {
  const [state, setState] = useState<BooksState>({ status: 'loading' });

  useEffect(() => {
    async function load() {
      try {
        const response = await fetch('/api/books');
        if (!response.ok) throw new Error('HTTP ' + response.status);
        const books: Book[] = await response.json();
        setState({ status: 'success', books });
      } catch {
        setState({ status: 'error', message: '無法載入書單，請稍後再試' });
      }
    }
    load();
  }, []);

  return (
    <section>
      <h2>島嶼書店的新書</h2>
      <NewBooks state={state} />
    </section>
  );
}`;
const LOAD_NO_OK = swap(LOAD_SOLUTION, "        if (!response.ok) throw new Error('HTTP ' + response.status);\n", '');
const LOAD_NO_EMPTY = swap(LOAD_SOLUTION, "  if (state.books.length === 0) return <p id=\"empty\">目前沒有上架的書</p>;\n", '');
const LOAD_ALERT = '無法載入書單，請稍後再試';
const loadRoute = (route: Omit<WebRoute, 'path'>) => ({ api: [{ path: '/api/books', delay: 500, ...route }] });
const LOAD_THREE = [
  { id: 1, title: '潮汐的故事' },
  { id: 2, title: '海風與燈塔' },
  { id: 3, title: '島嶼植物圖鑑' },
];

// Exercise 2: an Effect whose dependency is an object made anew by the parent on every render.
const DEPS_BOOKS = code`
export interface Book {
  id: number;
  title: string;
}

export type Category = 'essay' | 'novel';

export interface Filter {
  category: Category;
  sort: 'new' | 'popular';
}

export type BooksState =
  | { status: 'loading' }
  | { status: 'success'; books: Book[] }
  | { status: 'error'; message: string };

// 例如 /api/books?category=essay&sort=new
export function booksUrl(filter: Filter): string {
  return '/api/books?category=' + filter.category + '&sort=' + filter.sort;
}`;
const DEPS_APP = code`
import { useState } from 'react';
import BookList from './BookList';
import type { Category } from './books';

export default function App() {
  const [category, setCategory] = useState<Category>('essay');
  const [cart, setCart] = useState<string[]>([]);

  return (
    <main>
      <nav>
        <button id="essay" aria-pressed={category === 'essay'} onClick={() => setCategory('essay')}>散文</button>
        <button id="novel" aria-pressed={category === 'novel'} onClick={() => setCategory('novel')}>小說</button>
      </nav>
      <p id="cart">購物車：{cart.length} 本</p>
      <BookList filter={{ category, sort: 'new' }} onAdd={title => setCart([...cart, title])} />
    </main>
  );
}`;
const DEPS_STARTER = code`
import { useEffect, useState } from 'react';
import { booksUrl, type Book, type BooksState, type Filter } from './books';

interface Props {
  filter: Filter;
  onAdd: (title: string) => void;
}

export default function BookList({ filter, onAdd }: Props) {
  const [state, setState] = useState<BooksState>({ status: 'loading' });

  useEffect(() => {
    setState({ status: 'loading' });
    fetch(booksUrl(filter))
      .then(response => {
        if (!response.ok) throw new Error('HTTP ' + response.status);
        return response.json();
      })
      .then((books: Book[]) => setState({ status: 'success', books }))
      .catch(() => setState({ status: 'error', message: '無法載入書單' }));
  }, [filter]);

  if (state.status === 'loading') return <p role="status">載入中…</p>;
  if (state.status === 'error') return <p role="alert">{state.message}</p>;
  return (
    <ul>
      {state.books.map(book => (
        <li key={book.id}>
          {book.title} <button onClick={() => onAdd(book.title)}>加入購物車</button>
        </li>
      ))}
    </ul>
  );
}`;
const DEPS_SOLUTION = swap(swap(swap(DEPS_STARTER,
  "  const [state, setState] = useState<BooksState>({ status: 'loading' });\n",
  "  const [state, setState] = useState<BooksState>({ status: 'loading' });\n  const { category, sort } = filter;\n"),
  '    fetch(booksUrl(filter))', '    fetch(booksUrl({ category, sort }))'),
  '  }, [filter]);', '  }, [category, sort]);');
const DEPS_ONCE = swap(DEPS_STARTER, '  }, [filter]);', '  }, []);');
const DEPS_NO_FLASH = swap(DEPS_STARTER, "    setState({ status: 'loading' });\n    fetch(", '    fetch(');
/** The variant's App: the sort order can be switched too. */
const DEPS_SORT_APP = swap(swap(swap(DEPS_APP,
  "  const [cart, setCart] = useState<string[]>([]);\n",
  "  const [sort, setSort] = useState<Filter['sort']>('new');\n  const [cart, setCart] = useState<string[]>([]);\n"),
  "import type { Category } from './books';", "import type { Category, Filter } from './books';"),
  "      </nav>\n      <p id=\"cart\">購物車：{cart.length} 本</p>\n      <BookList filter={{ category, sort: 'new' }}",
  "        <button id=\"popular\" aria-pressed={sort === 'popular'} onClick={() => setSort(sort === 'new' ? 'popular' : 'new')}>熱門優先</button>\n      </nav>\n      <p id=\"cart\">購物車：{cart.length} 本</p>\n      <BookList filter={{ category, sort }}");
const ESSAY = [
  { id: 1, title: '潮汐的故事' },
  { id: 2, title: '海邊的一年' },
  { id: 3, title: '山城散步' },
];
const NOVEL = [
  { id: 11, title: '海風與燈塔' },
  { id: 12, title: '深海的光' },
];
const KIDS = [
  { id: 21, title: '海龜的旅行' },
  { id: 22, title: '星星掉進海裡' },
  { id: 23, title: '小島郵差' },
  { id: 24, title: '會說話的燈塔' },
];
const POPULAR_ESSAY = [ESSAY[2], ESSAY[0], ESSAY[1]];
const ESSAY_URL = '/api/books?category=essay&sort=new';
const NOVEL_URL = '/api/books?category=novel&sort=new';
const POPULAR_URL = '/api/books?category=essay&sort=popular';

// Exercise 3: the category race, fixed with an ignore flag set in the cleanup.
const RACE_BOOKS = code`
export interface Book {
  id: number;
  title: string;
}

export type BooksState =
  | { status: 'loading' }
  | { status: 'success'; books: Book[] }
  | { status: 'error'; message: string };

export const CATEGORIES = [
  { id: 'essay', name: '散文' },
  { id: 'novel', name: '小說' },
  { id: 'kids', name: '童書' },
];`;
const RACE_STARTER = code`
import { useEffect, useState } from 'react';
import { CATEGORIES, type Book, type BooksState } from './books';

export default function App() {
  const [category, setCategory] = useState('essay');
  const [state, setState] = useState<BooksState>({ status: 'loading' });

  useEffect(() => {
    setState({ status: 'loading' });
    fetch('/api/books?category=' + category)
      .then(response => {
        if (!response.ok) throw new Error('HTTP ' + response.status);
        return response.json();
      })
      .then((books: Book[]) => {
        setState({ status: 'success', books });
      })
      .catch(() => {
        setState({ status: 'error', message: '無法載入書單' });
      });
  }, [category]);

  return (
    <section>
      <nav>
        {CATEGORIES.map(item => (
          <button key={item.id} aria-pressed={item.id === category} onClick={() => setCategory(item.id)}>
            {item.name}
          </button>
        ))}
      </nav>
      {state.status === 'loading' && <p role="status">載入中…</p>}
      {state.status === 'error' && <p role="alert">{state.message}</p>}
      {state.status === 'success' && (
        <ul>
          {state.books.map(book => <li key={book.id}>{book.title}</li>)}
        </ul>
      )}
    </section>
  );
}`;
const RACE_SOLUTION = swap(swap(swap(swap(RACE_STARTER,
  "  useEffect(() => {\n    setState({ status: 'loading' });\n",
  "  useEffect(() => {\n    let ignore = false;\n    setState({ status: 'loading' });\n"),
  "        setState({ status: 'success', books });\n", "        if (!ignore) setState({ status: 'success', books });\n"),
  "        setState({ status: 'error', message: '無法載入書單' });\n", "        if (!ignore) setState({ status: 'error', message: '無法載入書單' });\n"),
  '      });\n  }, [category]);', '      });\n    return () => {\n      ignore = true;\n    };\n  }, [category]);');
const RACE_SHARED_FLAG = swap(swap(RACE_SOLUTION,
  "export default function App() {\n", "let ignore = false;\n\nexport default function App() {\n"),
  '    let ignore = false;\n', '    ignore = false;\n');
/** Cancels the stale request, but treats the AbortError as a failed load. */
const RACE_ABORT_AS_ERROR = swap(swap(RACE_STARTER,
  "  useEffect(() => {\n    setState({ status: 'loading' });\n    fetch('/api/books?category=' + category)\n",
  "  useEffect(() => {\n    const controller = new AbortController();\n    setState({ status: 'loading' });\n    fetch('/api/books?category=' + category, { signal: controller.signal })\n"),
  '      });\n  }, [category]);', '      });\n    return () => controller.abort();\n  }, [category]);');
const raceRoutes = (essay: number, novel: number): WebRoute[] => [
  { path: '/api/books?category=essay', body: ESSAY, delay: essay },
  { path: '/api/books?category=novel', body: NOVEL, delay: novel },
  { path: '/api/books?category=kids', body: KIDS, delay: 300 },
];

// Exercise 4: a countdown with setInterval: the updater function and the cleanup.
const OFFER = (seconds: number) => code`
export const OFFER_SECONDS = SECONDS;

// 把秒數寫成「分:秒」，例如 597 是 09:57
export function formatLeft(seconds: number): string {
  const s = Math.max(seconds, 0);
  const minutes = Math.floor(s / 60);
  const rest = s % 60;
  return String(minutes).padStart(2, '0') + ':' + String(rest).padStart(2, '0');
}`.replace('= SECONDS;', '= ' + seconds + ';');
const OFFER_APP = code`
import { useState } from 'react';
import OfferBanner from './OfferBanner';
import { OFFER_SECONDS } from './offer';

export default function App() {
  const [showOffer, setShowOffer] = useState(true);

  return (
    <main>
      {showOffer && <OfferBanner seconds={OFFER_SECONDS} onClose={() => setShowOffer(false)} />}
      <h2>本週新書</h2>
      <p>潮汐的故事、島嶼植物圖鑑、星空觀察手冊</p>
    </main>
  );
}`;
const BANNER_STARTER = code`
import { useEffect, useState } from 'react';
import { formatLeft } from './offer';

interface Props {
  seconds: number;
  onClose: () => void;
}

export default function OfferBanner({ seconds, onClose }: Props) {
  const [left, setLeft] = useState(seconds);

  useEffect(() => {
    setInterval(() => {
      console.log('計時器：過了一秒');
      setLeft(left - 1);
    }, 1000);
  }, []);

  return (
    <aside id="offer">
      <p>限時優惠：全館 85 折，還剩 <span id="left">{formatLeft(left)}</span></p>
      <button type="button" onClick={onClose}>關閉優惠</button>
    </aside>
  );
}`;
const BANNER_SOLUTION = swap(swap(BANNER_STARTER,
  '    setInterval(() => {', '    const id = setInterval(() => {'),
  '      setLeft(left - 1);\n    }, 1000);\n  }, []);', '      setLeft(l => l - 1);\n    }, 1000);\n    return () => clearInterval(id);\n  }, []);');
const BANNER_LEAKS = swap(BANNER_STARTER, '      setLeft(left - 1);', '      setLeft(l => l - 1);');
const BANNER_STALE = swap(BANNER_SOLUTION, '      setLeft(l => l - 1);', '      setLeft(left - 1);');
const TICK = '計時器：過了一秒';
const ticks = (n: number) => Array.from({ length: n }, () => TICK);

const LOAD_STEPS: WebStep[] = [
  { check: 'text', selector: '[role="status"]', text: '載入中…', label: '伺服器回應之前，`role="status"` 的段落顯示「載入中…」' },
  { do: 'wait', ms: 500 },
  { check: 'count', selector: 'li', count: 3, label: '回應到了：伺服器給的三本書各是一個 `li`' },
  { check: 'text', selector: 'li:first-child', text: '潮汐的故事', label: '每個 `li` 的文字是書名' },
  { check: 'request', path: '/api/books', count: 1, label: '整個過程只向 `/api/books` 送出一次請求' },
  { check: 'types', clean: true, label: '所有模組沒有型別錯誤' },
  { check: 'types', rejects: "import type { BooksState } from './App';\nconst s: BooksState = { status: 'success' };", code: 2322, label: '匯出的 `BooksState` 是判別聯集：寫成沒有 `books` 的成功狀態會被編譯器擋下（TS2322）' },
];

const exercises: WebExercise[] = [
  {
    id: 'fe08-x-load', title: '載入新書：四種畫面',
    statement: 'index.html、main.tsx 與 books.ts 不能改。books.ts 匯出書的型別 `Book`（`id`、`title`）。請完成 App.tsx 的「島嶼書店的新書」。先匯出狀態的型別 `BooksState`：以 `status` 為判別屬性的判別聯集，三個成員是 `{ status: \'loading\' }`、`{ status: \'success\'; books: Book[] }` 與 `{ status: \'error\'; message: string }`。元件出現時向 `/api/books` 送出一次 GET。等待時顯示 `<p role="status">載入中…</p>`；成功時每本書一個 `li`，文字是書名；成功但陣列是空的時，顯示 `id="empty"` 的段落「目前沒有上架的書」；伺服器的回應不成功（狀態碼不在 200 到 299 之間）或網路斷線時，顯示 `role="alert"` 的段落「無法載入書單，請稍後再試」。檢查用的伺服器 500 毫秒後回應三本書；另外三個頁面會讓伺服器回 500、回空陣列、讓網路斷線。',
    hints: [
      '先寫型別：`export type BooksState = | { status: \'loading\' } | …`，再用 `useState<BooksState>({ status: \'loading\' })` 建立 state。元件一出現就載入，所以從 `loading` 開始。',
      'Effect 的函式不能是 `async`：在 `useEffect(() => { … }, [])` 裡定義 `async function load()` 再呼叫它。`fetch` 之後先檢查 `response.ok`，不成功就丟出錯誤，讓它和斷線一起落到 `catch`。',
      '渲染時依序判斷：`if (state.status === \'loading\') return <p role="status">載入中…</p>;`，`error` 時回傳 `role="alert"` 的段落，`state.books.length === 0` 時回傳 `#empty`，最後才是清單。',
    ],
    explanation: '判別聯集讓每一種狀態只帶它需要的資料：只有 `success` 有 `books`，只有 `error` 有 `message`。畫面先用 `status` 排除載入中與錯誤，剩下的分支才讀得到 `state.books`。依賴陣列是 `[]`，Effect 只在元件出現時執行一次，請求也只送一次。伺服器回 500 時 `fetch` 不會拒絕，所以要先檢查 `response.ok`、自己丟出錯誤，讓它和斷線落到同一個 `catch`。空陣列是成功的回應，要和錯誤分開，顯示「目前沒有上架的書」，不能留下一片空白。用 `.then()` 串接、把畫面直接寫在 `App` 裡，或用 `switch` 搭配 `never` 的窮舉檢查（FE03），也都正確。',
    fixed: { html: ROOT_PAGE, css: CSS, modules: { 'main.tsx': MAIN, 'books.ts': LOAD_BOOKS } },
    setup: loadRoute({ body: LOAD_THREE }),
    starter: { modules: { 'App.tsx': LOAD_STARTER } },
    solution: { modules: { 'App.tsx': LOAD_SOLUTION } },
    steps: LOAD_STEPS,
    variants: [
      {
        title: '伺服器回 500',
        setup: loadRoute({ status: 500, body: { error: '伺服器忙碌' } }),
        steps: [
          { do: 'wait', ms: 500 },
          { check: 'text', selector: '[role="alert"]', text: LOAD_ALERT, label: '顯示錯誤訊息' },
          { check: 'count', selector: 'li', count: 0, label: '沒有任何書' },
        ],
      },
      {
        title: '書架是空的',
        setup: loadRoute({ body: [] }),
        steps: [
          { do: 'wait', ms: 500 },
          { check: 'text', selector: '#empty', text: '目前沒有上架的書', label: '顯示空狀態' },
          { check: 'count', selector: '[role="alert"]', count: 0, label: '空陣列不是錯誤' },
        ],
      },
      {
        title: '網路斷線',
        setup: loadRoute({ fail: true }),
        steps: [
          { do: 'wait', ms: 500 },
          { check: 'text', selector: '[role="alert"]', text: LOAD_ALERT, label: '顯示錯誤訊息' },
          { check: 'count', selector: '[role="status"]', count: 0, label: '不再顯示載入中' },
        ],
      },
    ],
    mistakes: [
      {
        files: { modules: { 'App.tsx': LOAD_NO_OK } },
        why: '少了 `response.ok` 的檢查：伺服器回 500 時 `fetch` 照樣成功，程式把錯誤回應的本文 `{ "error": "伺服器忙碌" }` 當成書單，狀態設成 `success`。`response.json()` 的結果不會被型別檢查，渲染時呼叫 `state.books.map` 才出錯，整個畫面變成空白，使用者看不到任何說明。',
      },
      {
        files: { modules: { 'App.tsx': LOAD_NO_EMPTY } },
        why: '沒有處理空陣列：伺服器回 200 與 `[]` 是成功，畫面卻只剩一個空的 `ul`，什麼字都沒有，使用者會以為頁面壞了或還在載入。成功但沒有資料時，要明白說出「目前沒有上架的書」。',
      },
    ],
  },
  {
    id: 'fe08-x-deps', title: '加入購物車，書單卻重新載入',
    statement: 'index.html、main.tsx、App.tsx 與 books.ts 不能改。App.tsx 保存目前的分類與購物車，把篩選條件寫成 `filter={{ category, sort: \'new\' }}` 交給 BookList；books.ts 的 `booksUrl(filter)` 組出請求的位址，例如 `/api/books?category=essay&sort=new`。現在 BookList.tsx 的依賴陣列是 `[filter]`：每按一次「加入購物車」，`App` 重新渲染，書單就閃回「載入中…」並再送一次請求。請修改 BookList.tsx，讓 Effect 只在分類或排序真的改變時才重新取得書單：連按兩次「加入購物車」，書單一直顯示、散文的請求只有一次；按「小說」時要取得小說的書單。檢查用的伺服器 300 毫秒後回應；另一個頁面的 App.tsx 多了一個切換排序的「熱門優先」按鈕。',
    hints: [
      '`[filter]` 比較的是物件本身：`App` 每次渲染都寫一次 `{ category, sort: \'new\' }`，那是一個新的物件，`Object.is` 認為它變了。',
      '依賴陣列改放基本值：先 `const { category, sort } = filter;`，Effect 裡只用這兩個值。不要改成 `[]`，那樣按「小說」就不會重新取得了。',
      '`fetch(booksUrl({ category, sort }))`，依賴陣列寫 `[category, sort]`。',
    ],
    explanation: 'React 用 `Object.is` 逐一比較依賴陣列的每一項：字串比的是內容，物件比的是「是不是同一個」。`App` 每次渲染都建立一個新的 `filter` 物件，所以購物車一改變，`[filter]` 也算改變，Effect 重新執行，先把狀態設回 `loading`，再送一次請求。改成列出 `category` 與 `sort` 這兩個字串：購物車改變時它們的值相同，Effect 不執行；按「小說」時 `category` 不同，才重新取得。寫成 `[filter.category, filter.sort]` 也正確。另一個方向是讓父元件交下來的物件保持同一個，但這個練習的 App.tsx 不能改。',
    fixed: { html: ROOT_PAGE, css: CSS, modules: { 'main.tsx': MAIN, 'App.tsx': DEPS_APP, 'books.ts': DEPS_BOOKS } },
    setup: { api: [{ path: ESSAY_URL, body: ESSAY, delay: 300 }, { path: NOVEL_URL, body: NOVEL, delay: 300 }] },
    starter: { modules: { 'BookList.tsx': DEPS_STARTER } },
    solution: { modules: { 'BookList.tsx': DEPS_SOLUTION } },
    steps: [
      { do: 'wait', ms: 300 },
      { do: 'click', selector: 'li:first-child button' },
      { do: 'click', selector: 'li:first-child button' },
      { check: 'text', selector: '#cart', text: '購物車：2 本', label: '連按兩次「加入購物車」：購物車有 2 本' },
      { check: 'count', selector: 'li', count: 3, label: '加入購物車之後，散文的三本書仍然顯示，沒有回到「載入中…」' },
      { check: 'request', path: ESSAY_URL, count: 1, label: '散文的書單只請求了一次' },
      { do: 'click', selector: '#novel' },
      { do: 'wait', ms: 300 },
      { check: 'text', selector: 'li:first-child', text: '海風與燈塔', match: 'includes', label: '按「小說」之後，畫面換成小說的書單' },
      { check: 'request', path: NOVEL_URL, count: 1, label: '小說的書單請求了一次' },
      { check: 'types', clean: true, label: '所有模組沒有型別錯誤' },
    ],
    variants: [{
      title: '排序也能切換',
      fixed: { modules: { 'App.tsx': DEPS_SORT_APP } },
      setup: { api: [{ path: ESSAY_URL, body: ESSAY, delay: 300 }, { path: POPULAR_URL, body: POPULAR_ESSAY, delay: 300 }] },
      steps: [
        { do: 'wait', ms: 300 },
        { do: 'click', selector: 'li:first-child button' },
        { do: 'click', selector: '#popular' },
        { do: 'wait', ms: 300 },
        { check: 'request', path: POPULAR_URL, count: 1, label: '切換排序之後，取得了熱門排序的書單' },
        { check: 'text', selector: 'li:first-child', text: '山城散步', match: 'includes', label: '畫面換成熱門排序' },
        { check: 'request', path: ESSAY_URL, count: 1, label: '加入購物車沒有多送請求' },
      ],
    }],
    mistakes: [
      {
        files: { modules: { 'BookList.tsx': DEPS_ONCE } },
        why: '依賴陣列改成 `[]`：重複的請求不見了，但 Effect 從此只在元件出現時執行一次。按「小說」時 `filter.category` 已經變了，Effect 卻不再執行，畫面停在散文。依賴陣列要列出 Effect 用到、而且會改變的值，不能為了少執行幾次就拿掉它們。',
      },
      {
        files: { modules: { 'BookList.tsx': DEPS_NO_FLASH } },
        why: '只拿掉了 Effect 開頭的 `setState({ status: \'loading\' })`：書單不再閃回「載入中…」，看起來修好了，但依賴陣列還是 `[filter]`，每按一次「加入購物車」仍然多送一次請求（「網路請求」裡看得到），切換分類時也不再顯示載入中。要修的是依賴陣列，不是症狀。',
      },
    ],
  },
  {
    id: 'fe08-x-race', title: '快速切換分類，只留最後一次的結果',
    statement: 'index.html、main.tsx 與 books.ts 不能改。App.tsx 依目前的分類（`essay` 散文、`novel` 小說、`kids` 童書）向 `/api/books?category=…` 取得書單。分類切得快時會出錯：散文的伺服器比較慢，使用者打開頁面後立刻改按「小說」，小說的書單先顯示，接著散文的回應才到，把畫面換成散文，被按下的按鈕卻還是「小說」。請替 Effect 加上清除函式，讓過時的請求不再影響畫面：可以用 `ignore` 旗標忽略過時的回應（成功與失敗的結果都只在這一次 Effect 還沒被清除時才設定 state），也可以用 `AbortController` 取消過時的請求。兩個請求都要照樣送出；切換分類之後、新的回應到達之前，畫面要顯示 `role="status"` 的「載入中…」，被取消的請求不能讓畫面出現錯誤訊息。檢查時散文 800 毫秒、小說 100 毫秒後回應；另一個頁面讓小說比較慢。',
    hints: [
      'React 在依賴改變、執行新的 Effect 之前，會先執行上一次的清除函式：在那裡標記「上一次已經過時」。',
      '`ignore` 旗標：在 Effect 的開頭寫 `let ignore = false;`，最後 `return () => { ignore = true; };`；`then` 與 `catch` 設定 state 之前都先看 `if (!ignore)`。旗標要宣告在 Effect 裡面，每一次 Effect 才有自己的一個。',
      '或者用 `AbortController`：`const controller = new AbortController();`、`fetch(url, { signal: controller.signal })`，最後 `return () => controller.abort();`。被取消的請求會以 `AbortError` 落到 `catch`，在那裡寫 `if (error instanceof DOMException && error.name === \'AbortError\') return;`，不要設定錯誤狀態。',
    ],
    explanation: '兩種寫法都在清除函式裡處理上一次的請求。使用者改按「小說」時，React 先執行散文那一次 Effect 的清除函式，再為小說執行新的 Effect。`ignore` 旗標：每執行一次 Effect 就建立一個新的變數，`then` 與 `catch` 記住的是自己那一次的；清除函式把散文那一次的 `ignore` 設成 `true`，散文的回應晚到，就不設定 state。`AbortController`：清除函式呼叫 `abort()`，散文的請求被中止，回應不會到，等待中的 `fetch` 以 `AbortError` 被拒絕；這是自己要的取消，不是載入失敗，所以 `catch` 要略過它，否則一切換就先顯示錯誤訊息。兩種寫法都不會少送請求；元件在回應到達之前卸載時，同一個清除函式也讓晚到的回應不再設定 state。`ignore` 適用於任何非同步工作，`AbortController` 另外省下了不再需要的下載。在 `catch` 裡檢查 `controller.signal.aborted`，結果也一樣。',
    fixed: { html: ROOT_PAGE, css: CSS, modules: { 'main.tsx': MAIN, 'books.ts': RACE_BOOKS } },
    setup: { api: raceRoutes(800, 100) },
    starter: { modules: { 'App.tsx': RACE_STARTER } },
    solution: { modules: { 'App.tsx': RACE_SOLUTION } },
    steps: [
      { do: 'click', selector: 'nav button:nth-child(2)' },
      { check: 'text', selector: '[role="status"]', text: '載入中…', label: '一按「小說」，畫面顯示「載入中…」，沒有錯誤訊息' },
      { do: 'wait', ms: 100 },
      { check: 'text', selector: 'li:first-child', text: '海風與燈塔', label: '100 毫秒後，小說的書單先到，畫面顯示小說' },
      { do: 'wait', ms: 700 },
      { check: 'text', selector: 'li:first-child', text: '海風與燈塔', label: '到了 800 毫秒，散文的請求不再影響畫面：仍然是小說' },
      { check: 'request', path: '/api/books?category=essay', count: 1, label: '散文的請求照樣送出了一次' },
      { check: 'request', path: '/api/books?category=novel', count: 1, label: '小說的請求送出了一次' },
      { check: 'types', clean: true, label: '所有模組沒有型別錯誤' },
    ],
    variants: [{
      title: '小說比較慢',
      setup: { api: raceRoutes(100, 800) },
      steps: [
        { do: 'click', selector: 'nav button:nth-child(2)' },
        { do: 'wait', ms: 300 },
        { check: 'text', selector: '[role="status"]', text: '載入中…', label: '散文的回應被忽略或請求被取消：仍在載入小說，沒有錯誤訊息' },
        { check: 'count', selector: 'li', count: 0, label: '沒有顯示散文的書' },
        { do: 'wait', ms: 500 },
        { check: 'count', selector: 'li', count: 2, label: '小說的書單到了' },
      ],
    }],
    mistakes: [
      {
        files: { modules: { 'App.tsx': RACE_SHARED_FLAG } },
        why: '`ignore` 宣告在元件外面，所有請求共用同一個旗標：切換到小說時，清除函式把它設成 `true`，新的 Effect 一開始又把它設回 `false`，散文晚到的回應看到的是 `false`，照樣蓋掉小說。每一次 Effect 都要用 `let` 在 Effect 裡宣告自己的旗標。',
      },
      {
        files: { modules: { 'App.tsx': RACE_ABORT_AS_ERROR } },
        why: '用 `AbortController` 取消了散文的請求，`catch` 卻把所有錯誤都當成載入失敗：被取消的請求以 `AbortError` 落到 `catch`，一切換到小說，畫面就顯示「無法載入書單」，直到小說的回應到達才消失；小說的伺服器慢的時候，錯誤訊息就一直掛著。取消是自己要的結果，`catch` 要先認出 `AbortError` 並直接返回。',
      },
    ],
  },
  {
    id: 'fe08-x-countdown', title: '限時優惠的倒數與關閉',
    statement: 'index.html、main.tsx、App.tsx 與 offer.ts 不能改。App.tsx 顯示限時優惠的橫幅 `OfferBanner`，把優惠的秒數 `seconds` 交給它；按下橫幅裡的「關閉優惠」，`App` 就把橫幅移除。offer.ts 的 `formatLeft(秒數)` 把秒數寫成「分:秒」，例如 597 是「09:57」。現在的 OfferBanner.tsx 有兩個問題：倒數停在第一秒，而且橫幅關閉之後計時器還在跑。請修改 OfferBanner.tsx：從 `seconds` 開始每秒減一，`#left` 顯示 `formatLeft` 的結果；元件卸載時停止計時器。計時器裡印出「計時器：過了一秒」的那一行請保留，檢查用它確認計時器什麼時候停下來：關閉橫幅之後，主控台不能再多出任何一行。檢查從 600 秒（10:00）開始；另一個頁面從 90 秒開始。',
    hints: [
      '`setLeft(left - 1)` 讀的是 Effect 執行那一次渲染的 `left`：依賴陣列是 `[]`，它永遠是一開始的值。改用 FE06 的函式更新。',
      '`setInterval` 回傳一個編號，把它存起來：`const id = setInterval(…, 1000);`，元件卸載時要用它停止計時器。',
      '`setLeft(l => l - 1);`，Effect 的最後 `return () => clearInterval(id);`。',
    ],
    explanation: 'Effect 的依賴陣列是 `[]`，計時器在橫幅出現時建立一次；交給它的函式記住的是第一次渲染的 `left`，所以 `setLeft(left - 1)` 每一秒都設成同一個值。函式更新 `setLeft(l => l - 1)` 不讀快照，React 每次把目前的值交給它。清除函式 `() => clearInterval(id)` 在元件卸載時執行，計時器停下來，之後不再有任何更新，也不再印出任何一行。沒有清除函式時，React 會靜靜地忽略對已卸載元件的更新，畫面看不出問題，計時器卻永遠不會停。把 `left` 放進依賴陣列、每秒重新建立計時器（同樣要清除），或改用每次設定一個 `setTimeout` 的寫法，也都正確。',
    fixed: { html: ROOT_PAGE, css: CSS, modules: { 'main.tsx': MAIN, 'App.tsx': OFFER_APP, 'offer.ts': OFFER(600) } },
    starter: { modules: { 'OfferBanner.tsx': BANNER_STARTER } },
    solution: { modules: { 'OfferBanner.tsx': BANNER_SOLUTION } },
    steps: [
      { check: 'text', selector: '#left', text: '10:00', label: '一開始顯示 10:00' },
      { do: 'wait', ms: 3000 },
      { check: 'text', selector: '#left', text: '09:57', label: '3 秒後顯示 09:57' },
      { do: 'wait', ms: 2000 },
      { check: 'text', selector: '#left', text: '09:55', label: '再過 2 秒顯示 09:55：每秒都減一' },
      { do: 'click', selector: '#offer button' },
      { check: 'count', selector: '#offer', count: 0, label: '按「關閉優惠」之後，橫幅離開畫面' },
      { do: 'wait', ms: 3000 },
      { check: 'console', lines: ticks(5), label: '關閉之後再等 3 秒，主控台仍然只有關閉前的 5 行：計時器停了' },
      { check: 'types', clean: true, label: '所有模組沒有型別錯誤' },
    ],
    variants: [{
      title: '從 90 秒開始',
      fixed: { modules: { 'offer.ts': OFFER(90) } },
      steps: [
        { check: 'text', selector: '#left', text: '01:30', label: '從 01:30 開始' },
        { do: 'wait', ms: 1000 },
        { check: 'text', selector: '#left', text: '01:29', label: '1 秒後 01:29' },
        { do: 'click', selector: '#offer button' },
        { do: 'wait', ms: 2000 },
        { check: 'console', lines: ticks(1), label: '關閉之後計時器停了' },
      ],
    }],
    mistakes: [
      {
        files: { modules: { 'OfferBanner.tsx': BANNER_LEAKS } },
        why: '倒數正確了，卻沒有清除函式：橫幅關閉之後，計時器每秒仍呼叫一次已卸載元件的 `setLeft`。React 靜靜地忽略這些更新，畫面看不出問題，但主控台的「計時器：過了一秒」一直增加，使用者每開關一次橫幅就多一個停不下來的計時器。Effect 開始了什麼，清除函式就要停止什麼。',
      },
      {
        files: { modules: { 'OfferBanner.tsx': BANNER_STALE } },
        why: '有清除函式，卻寫 `setLeft(left - 1)`：依賴陣列是 `[]`，計時器的函式記住的是第一次渲染的 `left`，每一秒都把它設成「一開始的值減一」，倒數停在 09:59。這是過時的閉包；改用函式更新 `setLeft(l => l - 1)`。',
      },
    ],
  },
];

export const FE08: LessonContent = {
  lessonId: 'FE08',
  motivation: '島嶼書店的書單要在頁面出現時向伺服器要來，使用者快速切換分類時只能顯示最後選的那一類，限時優惠的倒數要每秒更新、在橫幅關閉時停下來。這一課學 React 的 Effect：分辨哪些工作是副作用、該放在哪裡，用 `useEffect` 取得資料並交代載入中、錯誤與沒有資料的畫面，再處理快速切換時的競態與 Effect 裡的計時器。',
  sections: [
    {
      id: 'fe08-effects', title: '副作用與 useEffect',
      blocks: [
        { type: 'p', text: 'FE05 到 FE07 的元件做的事都在畫面之內：依 props 與 state 算出 JSX，在事件處理函式裡改 state。React 對渲染有一個要求：元件函式要是純粹的（pure），同樣的 props 與 state 一定得到同樣的 JSX，而且渲染的過程不改動元件以外的任何東西。React 可能為了一次更新呼叫元件不只一次，也可能算到一半就放棄重來；如果渲染時偷偷送出請求或改了分頁標題，這些事會做幾次、在什麼時候做，就沒有人說得準。' },
        { type: 'p', text: '和元件以外的世界打交道的工作，叫副作用（side effect）：向伺服器送出請求、設定計時器、監聽視窗的事件、改 `document.title`、移動焦點、寫入 `localStorage`。它們不能在渲染時做，要放到兩個地方之一。第一個是事件處理函式：使用者按下「送出書評」，就在 `onSubmit` 裡送出 POST（FE07），這種副作用的原因很清楚，就是那一次操作。第二個是 Effect：有些工作不是哪一次點擊造成的，而是「這個元件出現在畫面上」本身就需要，例如書單一出現就要向伺服器要資料、正在預覽哪本書，分頁標題就要顯示哪本。Effect 用來讓元件和 React 以外的系統保持同步。' },
        { type: 'table', head: ['工作', '為什麼要做', '放在哪裡'], rows: [
          ['按下「加入購物車」，更新購物車', '使用者點了按鈕', '事件處理函式'],
          ['按下「送出書評」，送出 POST', '使用者送出了表單', '事件處理函式（`onSubmit`）'],
          ['書單出現時，向伺服器要資料', '元件出現在畫面上', 'Effect'],
          ['正在預覽哪本書，分頁標題就顯示哪本', '畫面上的書和標題要一致', 'Effect'],
          ['合計是單價乘以數量', '由 state 算得出來', '渲染時直接計算，不是副作用'],
        ] },
        { type: 'p', text: '`useEffect(setup, dependencies)` 的第一個引數是一個函式，React 在渲染完成、把變更寫進 DOM（這一步叫 commit）之後才執行它。這個函式可以回傳另一個函式，叫清除函式（cleanup）：React 在下一次執行這個 Effect 之前、以及元件離開畫面（卸載，unmount）時呼叫它，用來收拾上一次留下的東西。第二個引數是依賴陣列（dependency array），列出 Effect 用到、而且會改變的 props 與 state；每次渲染之後，React 用 `Object.is` 把它和上一次的逐項比較，有任何一項不同，才先清除、再重新執行。下面的預覽元件把書名同步到分頁標題，並在渲染、Effect 與清除時各印一行（在渲染時印一行只是為了看見順序）。' },
        { type: 'example', id: 'fe08-ex-order' },
        { type: 'p', text: '主控台的前兩行是「渲染：潮汐的故事」、「Effect：潮汐的故事」：Effect 等渲染完成、畫面更新之後才執行。按「喜歡」：`App` 的 state 改變，`BookPreview` 跟著重新渲染，但 `title` 和上一次相同，所以沒有 Effect 那一行。按「換一本」：先渲染新書，接著清除函式以舊的值執行（「清除：潮汐的故事」），它是上一次渲染建立的函式，記得的是上一本書；最後才以新的值執行 Effect。按「關閉預覽」：元件卸載，只剩清除，分頁標題回到「島嶼書店」。預覽是課程頁面裡的一個框架，沒有自己的分頁可以顯示標題；展開 DOM 樹，`head` 裡的 `title` 就是分頁標題，它的文字跟著每一步改變。' },
        { type: 'table', head: ['寫法', 'Effect 什麼時候執行', '適合'], rows: [
          ['`useEffect(fn)`（沒有依賴陣列）', '每一次渲染之後', '很少需要；在裡面設定 state 很容易停不下來'],
          ['`useEffect(fn, [])`', '只在第一次渲染之後（元件出現時）；清除在卸載時', '元件出現時載入一次資料、設定一次計時器'],
          ['`useEffect(fn, [title])`', '第一次渲染之後，以及 `title` 改變之後', '依 props 或 state 同步元件以外的東西'],
        ] },
        { type: 'p', text: '開發時，專案如果用 `<StrictMode>` 包住元件，React 會在元件第一次出現時多做一次「執行、清除、再執行」，故意讓少了清除函式的 Effect 現出原形（例如計時器變成兩個）；production 版不會這樣做，這一課的預覽用的就是 production 版。' },
        { type: 'callout', tone: 'warning', title: '沒有依賴陣列，又在 Effect 裡設定 state', text: '`useEffect(() => { fetch(\'/api/books\').then(r => r.json()).then(setBooks); });` 少了第二個引數，每次渲染之後都會執行：資料回來，`setBooks` 設定一個新的陣列，元件重新渲染，Effect 又送一次請求……永遠停不下來，伺服器收到源源不絕的請求。依賴陣列要列出 Effect 用到、而且會改變的 props 與 state，不多也不少。許多 React 專案會啟用 ESLint 的 `react-hooks/exhaustive-deps` 規則，在編輯器裡指出漏掉的依賴；這一課的預覽沒有這項檢查，要靠自己讀。' },
      ],
    },
    {
      id: 'fe08-not-needed', title: '你可能不需要 Effect',
      blocks: [
        { type: 'p', text: 'Effect 是給「和 React 以外的系統同步」用的。初學者多寫的 Effect，常常兩邊其實都在 React 裡面。一種是把算得出來的值存成 state，再用 Effect 跟著更新；另一種是把使用者的操作記成 state，再用 Effect 監看它、做出反應。兩種都讓程式變長、多渲染一次，還多了一個可能寫錯的依賴陣列。' },
        { type: 'p', text: '下面同一筆訂購有兩個合計。「Effect 版」把合計存成 state，在 Effect 裡呼叫 `setTotal`，依賴陣列只寫了 `quantity`；「計算版」在渲染時直接算 `PRICES[format] * quantity`，這是 FE06 說的衍生值。Effect 版每次渲染都在主控台印出它畫的金額。' },
        { type: 'example', id: 'fe08-ex-derived' },
        { type: 'p', text: '主控台顯示 Effect 版一開始渲染了兩次：第一次畫出 NT$ 0，Effect 執行、設定 state 之後，才畫出 NT$ 320。在真正的瀏覽器裡，使用者可能看見 0 閃一下。把版本改成精裝：計算版立刻變成 NT$ 450，Effect 版停在 320，因為依賴陣列漏了 `format`，Effect 根本沒有重新執行；直到按「多買一本」，`quantity` 改變，它才追上 900。就算把依賴陣列寫齊，Effect 版每次仍然多渲染一次；計算版沒有 state、沒有 Effect，也就沒有東西會對不上。' },
        { type: 'table', head: ['想做的事', '不必要的 Effect', '改成'], rows: [
          ['從 props 或 state 算出合計、篩選結果', '存成 state，在 Effect 裡 `setTotal(…)`', '渲染時計算：`const total = …`'],
          ['顯示父元件傳來的資料', '`useState(items)`，再用 Effect 同步', '直接用 props（FE06）'],
          ['按下「訂購」送出 POST', '按鈕把 `submitted` 設成 `true`，Effect 看到才送出', '在 `onClick` 或 `onSubmit` 裡直接送出（FE07）'],
          ['加入購物車後顯示「已加入」', 'Effect 監看購物車的長度', '在同一個事件處理函式裡一起設定'],
        ] },
        { type: 'callout', tone: 'tip', title: '寫 Effect 之前先問兩個問題', text: '第一，這段程式要執行，是因為使用者做了某件事，還是因為元件出現在畫面上？前者放在事件處理函式，後者才是 Effect。第二，這個值能不能從已有的 props 和 state 算出來？能的話，在渲染時計算，不要存成 state。' },
      ],
    },
    {
      id: 'fe08-fetching', title: '取得資料：載入、錯誤與空狀態',
      blocks: [
        { type: 'p', text: '元件一出現就要顯示伺服器的資料，這正是 Effect 的工作：資料在 React 以外，而且是「元件出現」這件事需要它。WEB11 學過 `fetch` 與 `response.ok`，FE03 學過用判別聯集描述一個請求的狀態，這一節把它們放進元件。狀態的型別是 `type BooksState = { status: \'loading\' } | { status: \'success\'; books: Book[] } | { status: \'error\'; message: string };`。比起用 `loading`、`error`、`books` 三個 state 各記各的，判別聯集保證同一時間只有一種狀態，也寫不出「成功卻沒有書」或「載入中卻帶著錯誤訊息」。' },
        { type: 'p', text: '畫面依 `status` 渲染，這就是載入狀態的處理：先用 `if` 排除 `loading` 與 `error`，剩下的就是 `success`，這時才讀得到 `state.books`。在判斷之前就寫 `state.books`，編譯器回報 TS2339，第一行是 `Property \'books\' does not exist on type \'BooksState\'.`。成功還要再分成兩種：有資料時列出來，陣列是空的時候顯示一句說明，這叫空狀態。如果資料要等使用者按下按鈕才載入（例如搜尋），可以再加一個 `{ status: \'idle\' }` 表示還沒開始；元件一出現就載入的頁面，從 `loading` 開始即可。' },
        { type: 'p', text: 'Effect 的函式不能直接寫成 `async`。`async` 函式一定回傳 Promise，React 卻要求 Effect 回傳清除函式或什麼都不回傳；寫成 `useEffect(async () => { … }, [])`，編譯器回報 TS2345：`Argument of type \'() => Promise<void>\' is not assignable to parameter of type \'EffectCallback\'.`。做法是在 Effect 裡定義一個 `async function load()`，再呼叫它：' },
        { type: 'list', ordered: true, items: [
          '依賴改變時，先把狀態設回 `{ status: \'loading\' }`。',
          '`await fetch(…)`，拿到回應先檢查 `response.ok`，不成功就丟出錯誤（WEB11）。',
          '`await response.json()` 讀出書單，設定成 `{ status: \'success\', books }`。',
          '`catch` 接住斷線與自己丟出的錯誤，設定成 `{ status: \'error\', message: … }`，訊息是寫給使用者看的句子。',
        ] },
        { type: 'example', id: 'fe08-ex-shelves' },
        { type: 'p', text: '一開始是「載入中…」，600 毫秒後換成三本新書。按「預購」：`shelf` 改變，Effect 先把狀態設回 `loading`，再送出新的請求；伺服器回 200 與空陣列，這是成功，所以顯示「這個書架目前沒有書」，不是錯誤。按「倉庫」：伺服器回 500，`response.ok` 是 `false`，程式自己丟出錯誤，落到 `catch`；斷線時 `fetch` 被拒絕，走的也是同一個 `catch`。「網路請求」列出每一次切換送出的請求。範例的最後一項檢查把 `{ status: \'success\' }` 交給 `BooksState`，編譯器回報 TS2322：少了 `books` 的成功狀態寫不出來。' },
        { type: 'callout', tone: 'warning', title: '忘了檢查 response.ok', text: '伺服器回 500 時 `fetch` 不會被拒絕（WEB11）。少了這個檢查，程式會把錯誤回應的本文 `{ "error": "…" }` 當成書單，設定成 `success`。`response.json()` 的結果型別是 `any`，標註成 `Book[]` 並不會被檢查，等到渲染時呼叫 `state.books.map` 才出錯，整個畫面變成空白。型別只在編譯時存在；從伺服器來的資料，要靠執行時的檢查。' },
        { type: 'callout', tone: 'warning', title: '依賴陣列裡放了每次都是新的物件', text: '依賴的比較用 `Object.is`：字串與數字比的是值，物件與陣列比的是「是不是同一個」。父元件每次渲染時寫 `filter={{ category, sort: \'new\' }}`，交下來的都是一個新物件，依賴陣列寫 `[filter]` 的 Effect 就會在父元件每次渲染之後重新取得資料，例如每按一次「加入購物車」，書單就閃回「載入中…」。依賴陣列改放物件裡的基本值：`const { category, sort } = filter;`，再寫 `[category, sort]`。' },
      ],
    },
    {
      id: 'fe08-race', title: '競態與取消',
      blocks: [
        { type: 'p', text: '上一個頁面藏著一個問題，要等網路慢的時候才看得到。使用者打開頁面，「新書」的請求送出了；他馬上改按「預購」，第二個請求也送出了。兩個回應誰先回來，不由送出的順序決定：如果新書的伺服器比較慢，預購的空書架先顯示，接著新書的回應才到，`setState` 把畫面換成新書，被按下的按鈕卻還是「預購」。結果取決於哪一個先完成，這種錯誤叫競態（race condition）。修正的方法是讓每一次 Effect 在被清除時，處理掉自己送出的請求。第一種做法是 `ignore` 旗標，讓過時的回應不設定 state：' },
        { type: 'list', ordered: true, items: [
          '在 Effect 的開頭宣告 `let ignore = false;`：每執行一次 Effect，就有自己的一個變數。',
          '設定 state 之前先看它：`if (!ignore) setState({ status: \'success\', books });`，`catch` 裡也一樣。',
          'Effect 的最後 `return () => { ignore = true; };`。',
        ] },
        { type: 'p', text: '使用者改按「預購」時，React 先執行「新書」那一次 Effect 的清除函式，把那一次的 `ignore` 設成 `true`，再為「預購」執行新的 Effect，新的 `ignore` 是 `false`。新書的回應晚到，它看到的是自己那一次的 `ignore`，已經是 `true`，於是什麼也不做。請求仍然送出、回應也仍然收到，被忽略的只是過時的結果。同一個清除函式也處理元件在回應到達前就卸載的情況：卸載時清除函式執行，晚到的回應不會再去設定一個已經不在畫面上的元件。' },
        { type: 'p', text: '第二種做法是真的取消請求：在 Effect 裡 `const controller = new AbortController();`，把 `controller.signal` 交給 `fetch(url, { signal: controller.signal })`，清除函式呼叫 `controller.abort()`。瀏覽器會中止這個請求，回應不會到；等待中的 `fetch`（或還在讀取的本文）改以名為 `AbortError` 的錯誤被拒絕，落到 `catch`。取消是自己要的結果，不是載入失敗，所以 `catch` 一開始先認出它並直接返回：`if (error instanceof DOMException && error.name === \'AbortError\') return;`，也可以改成檢查 `controller.signal.aborted`。下面三個書架都用 ShelfView.tsx 顯示，差別只在 Effect：PlainShelf.tsx 和上一個範例同一份程式，沒有清除函式；IgnoreShelf.tsx 用 `ignore` 旗標；AbortShelf.tsx 用 `AbortController`。' },
        { type: 'example', id: 'fe08-ex-race' },
        { type: 'p', text: '新書的伺服器要 900 毫秒，預購只要 100 毫秒，頁面一打開就在三個書架各按一次「預購」。「沒有清除函式」的書架：預購的空書架先出現，900 毫秒時新書的回應晚到，畫面換成三本新書，`aria-pressed="true"` 的卻是「預購」。「ignore 旗標」的書架：新書的請求照樣完成，「網路請求」裡它得到 200，但結果被忽略，畫面停在預購。「AbortController」的書架：新書的請求在「網路請求」裡標成「已取消」，回應不會到；切換之後立刻顯示「載入中…」，因為 `catch` 略過了 `AbortError`。打開「動手改這個範例」，刪掉 AbortShelf.tsx 裡略過 `AbortError` 的那一行再執行，按下「預購」：書架先閃出錯誤訊息，直到預購的回應到達才消失。這種錯誤在開發者自己的電腦上很少出現，因為本機的伺服器通常回應得很快；使用者的網路一慢就會發生。' },
        { type: 'table', head: ['做法', '過時的請求', '晚到的結果', '適用'], rows: [
          ['`ignore` 旗標', '照樣完成', '收到了，但不設定 state', '任何非同步工作，不只 `fetch`'],
          ['`AbortController`', '被中止，不再下載', '不會到；`fetch` 以 `AbortError` 被拒絕，`catch` 要略過它', '`fetch` 與支援 `signal` 的 API'],
        ] },
        { type: 'callout', tone: 'warning', title: '清除函式要回傳，取消不是錯誤', text: '三個常見的錯。其一，寫好了清除函式（把 `ignore` 設成 `true`，或呼叫 `controller.abort()`）卻沒有 `return` 它：React 只呼叫 Effect 回傳的清除函式，什麼都沒有被忽略或取消。其二，把 `let ignore` 寫在元件外面（模組的最上層），所有請求共用同一個旗標：新的 Effect 一開始又把它設回 `false`，晚到的舊回應照樣通過。其三，用了 `AbortController`，`catch` 卻沒有略過 `AbortError`：每次切換都先顯示一次錯誤訊息。每一次 Effect 都要清理自己的請求，這正是競態與取消要處理的事。' },
      ],
    },
    {
      id: 'fe08-timers', title: 'Effect 裡的計時器',
      blocks: [
        { type: 'p', text: '計時器也是 React 以外的東西：交給 `setInterval` 的函式會一直執行，直到有人呼叫 `clearInterval`（WEB10）。限時優惠的倒數在元件出現時開始，所以放在依賴陣列為 `[]` 的 Effect 裡；元件離開時一定要停下來，所以清除函式呼叫 `clearInterval(id)`。寫這種 Effect 有兩個常見的錯，下面的頁面各示範一個：A 的清除函式寫對了，計時器裡卻寫 `setLeft(left - 1)`；B 用了 FE06 的函式更新 `setLeft(l => l - 1)`，卻沒有清除函式。兩個計時器都在主控台印一行，讓你看見它們什麼時候執行。' },
        { type: 'example', id: 'fe08-ex-timers' },
        { type: 'p', text: '等 3 秒：B 從 10 數到 7，A 卻停在 9。主控台說出原因：A 的計時器每一次讀到的 `left` 都是 10。Effect 的依賴陣列是 `[]`，它只在第一次渲染後執行一次，交給 `setInterval` 的函式記住的是那一次渲染的 `left`（FE06：state 是快照），之後每一秒都是「把 10 減 1」，設定成 9。這叫過時的閉包（stale closure）。修正方法是函式更新：`setLeft(l => l - 1)` 不讀快照，React 每次把目前的值交給它。另一種寫法是把 `left` 放進依賴陣列，每一秒都清除舊的計時器、建立新的，也正確，只是繞了一點。' },
        { type: 'p', text: '接著兩個橫幅都關掉：A 有清除函式，它的計時器停了；B 沒有，計時器還在每秒呼叫一次已經卸載的元件的 `setLeft`。現在的 React 會靜靜地忽略這些更新，不會在主控台警告，畫面上也看不出任何異狀，但計時器永遠不會停：使用者每開關一次橫幅，就多一個計時器在背景執行；計時器裡如果還送出請求或寫入儲存空間，這些副作用也照樣發生。這就是清除函式要防止的事：元件離開之後，它開始的工作不能還在進行。' },
        { type: 'table', head: ['Effect 裡開始的事', '清除函式要做的事'], rows: [
          ['`const id = setInterval(…)`', '`clearInterval(id)`'],
          ['`const id = setTimeout(…)`', '`clearTimeout(id)`'],
          ['`window.addEventListener(\'resize\', onResize)`', '`window.removeEventListener(\'resize\', onResize)`（同一個函式）'],
          ['`fetch(…)` 之後設定 state', '`ignore = true`，或 `controller.abort()`'],
          ['把 `document.title` 改成書名', '改回原本的標題'],
        ] },
        { type: 'callout', tone: 'warning', title: '畫面正常，不代表計時器停了', text: '少了清除函式的計時器，在畫面上看不出問題：元件已經不在，React 忽略它的更新。要確認，就在計時器的函式裡暫時印一行，關掉元件再看主控台有沒有繼續增加；在真正的專案裡，開發時的 `<StrictMode>` 也會讓這種 Effect 多出一個計時器，幫你提早發現。' },
      ],
    },
    {
      id: 'fe08-summary', title: '整理：什麼時候用 Effect',
      blocks: [
        { type: 'p', text: '寫一個會取得資料或計時的元件時，可以照下面的清單檢查一遍：' },
        { type: 'list', items: [
          '渲染時只計算，不做副作用；算得出來的值不存成 state。',
          '使用者的操作造成的副作用，放在事件處理函式裡。',
          '元件在畫面上就需要的同步（取得資料、計時器、訂閱事件、分頁標題），才用 Effect。',
          '依賴陣列列出 Effect 用到、而且會改變的 props 與 state；在渲染時建立的物件每次都是新的，改列出裡面的基本值。',
          'Effect 開始了什麼，清除函式就停止什麼；取得資料時用 `ignore` 旗標（或 `AbortController`）避開競態。',
          '載入中、成功、空狀態與錯誤，每一種都有畫面；拿到回應先檢查 `response.ok`。',
          '計時器裡要依舊值計算時，用函式更新，避開過時的閉包。',
        ] },
        { type: 'p', text: '手寫 Effect 取得資料，每個元件都要自己處理載入、錯誤與競態，而且還有這一課沒有處理的事：兩個元件要同一份資料時各送一次請求、切換回看過的分類又要重新等待、伺服器上的資料改變了要重新取得。所以實際的專案常把資料取得交給框架的資料載入或專門的資料取得函式庫：框架可以在伺服器上先取得資料再送出畫面（FE10、FE11 會看到 Next.js 的做法），函式庫則負責快取、合併重複的請求與在背景更新。它們各有取捨，沒有哪一種適合所有情況；底下要解決的，都是這一課看到的問題。下一課 FE09 會把這種從伺服器來的資料，當成一種要管理的狀態來討論。' },
      ],
    },
  ],
  examples: [],
  exercises: [],
  quiz: [
    {
      id: 'fe08-q1', prompt: '下面哪一項工作最適合放在 Effect 裡？',
      options: [
        '使用者按下「送出書評」時，向伺服器送出 POST',
        '依購物車裡的書算出合計金額',
        '書單元件出現在畫面上時，向伺服器要書單',
        '使用者按下「加入購物車」時，把書加進購物車的 state',
      ],
      answer: 2,
      explanation: '書單是「元件出現」這件事需要的資料，不是哪一次點擊造成的，而且要和 React 以外的伺服器同步，這正是 Effect 的工作。送出書評與加入購物車都是使用者的操作造成的，放在事件處理函式裡，原因清楚、只執行一次；合計能從購物車算出來，在渲染時計算就好，它不是副作用，也不需要 state。',
    },
    {
      id: 'fe08-q2', prompt: '`useEffect(() => { … }, [bookId])` 裡的 Effect 什麼時候執行？',
      options: [
        '第一次渲染之後執行一次；之後只有 `bookId` 和上一次渲染不同時，才在那次渲染之後再執行',
        '每次渲染之前執行，`bookId` 改變時執行兩次',
        '只在第一次渲染之後執行一次，`bookId` 改變也不再執行',
        '每次渲染之後都執行，`bookId` 只是傳給 Effect 的參數',
      ],
      answer: 0,
      explanation: '依賴陣列告訴 React 何時重新執行：第一次渲染之後一定執行，之後每次渲染完，React 用 `Object.is` 比較 `bookId` 的新舊值，不同才先清除、再重新執行。Effect 一律在渲染與 commit 之後執行，不是之前；只執行一次的是空陣列 `[]`；每次渲染之後都執行的，是完全不寫依賴陣列。',
    },
    {
      id: 'fe08-q3', prompt: '`title` 從「海風」變成「燈塔」之後，主控台會多印出哪幾行？',
      code: { language: 'TypeScript', text: [
        'function Preview({ title }: { title: string }) {',
        '  useEffect(() => {',
        "    console.log('開始 ' + title);",
        "    return () => console.log('結束 ' + title);",
        '  }, [title]);',
        '  return <p>{title}</p>;',
        '}',
      ].join('\n') },
      options: [
        '只有「開始 燈塔」',
        '「開始 燈塔」、「結束 海風」',
        '「結束 燈塔」、「開始 燈塔」',
        '「結束 海風」、「開始 燈塔」',
      ],
      answer: 3,
      explanation: '依賴改變時，React 先執行上一次 Effect 的清除函式，它是上一次渲染建立的函式，記得的 `title` 是「海風」，所以先印「結束 海風」；接著以新的值執行 Effect，印出「開始 燈塔」。清除一定在下一次執行之前，不會排在後面；清除函式也讀不到新的 `title`；有清除函式時，React 不會跳過它。',
    },
    {
      id: 'fe08-q4', prompt: '這段程式依 `query` 篩選書單。比較好的寫法是什麼？',
      code: { language: 'TypeScript', text: [
        'const [visible, setVisible] = useState<Book[]>([]);',
        'useEffect(() => {',
        '  setVisible(books.filter(book => book.title.includes(query)));',
        '}, [books, query]);',
      ].join('\n') },
      options: [
        '把依賴陣列改成 `[]`，只篩選一次，比較省時間',
        '拿掉 state 與 Effect，在渲染時直接寫 `const visible = books.filter(book => book.title.includes(query));`',
        '把篩選搬到 `setTimeout` 裡，讓它晚一點執行',
        '沒有問題，篩選結果本來就該用 Effect 存成 state',
      ],
      answer: 1,
      explanation: '篩選結果能從 `books` 與 `query` 算出來，在渲染時計算就好：少一個 state、少一次渲染，也沒有依賴陣列漏寫而對不上的機會。原本的寫法每次 `query` 改變，都先用舊的 `visible` 渲染一次，Effect 再設定 state、又渲染一次。改成 `[]` 之後，輸入關鍵字再也不會重新篩選；搬進 `setTimeout` 只是更晚、更容易出錯。',
    },
    {
      id: 'fe08-q5', prompt: '伺服器回 500，本文是 `{ "error": "維護中" }`。這個 Effect 會怎樣？',
      code: { language: 'TypeScript', text: [
        'useEffect(() => {',
        '  async function load() {',
        '    try {',
        "      const response = await fetch('/api/books');",
        '      const books: Book[] = await response.json();',
        "      setState({ status: 'success', books });",
        '    } catch {',
        "      setState({ status: 'error', message: '無法載入書單' });",
        '    }',
        '  }',
        '  load();',
        '}, []);',
      ].join('\n') },
      options: [
        '`fetch` 被拒絕，進到 `catch`，畫面顯示「無法載入書單」',
        '編譯器回報型別錯誤，因為 `{ "error": "維護中" }` 不是 `Book[]`',
        '狀態變成 `success`，`books` 其實是 `{ error: \'維護中\' }`，渲染時呼叫 `state.books.map` 才出錯；要先檢查 `response.ok`',
        'React 看到 500，自動把狀態設成 `error`',
      ],
      answer: 2,
      explanation: '`fetch` 只在拿不到回應時才被拒絕，500 也是一個回應，所以程式往下讀本文，把 `{ error: \'維護中\' }` 當成書單，設定成 `success`，渲染時呼叫 `state.books.map` 才出錯。編譯器不知道伺服器會回什麼：`response.json()` 的結果是 `any`，標註成 `Book[]` 不會被檢查；React 也不知道請求的狀態碼。拿到回應先檢查 `response.ok`，不成功就丟出錯誤，讓它落到 `catch`。',
    },
    {
      id: 'fe08-q6', prompt: '分類的 Effect 沒有清除函式。使用者先點「散文」再立刻點「小說」，散文的回應比小說晚到。畫面最後會怎樣？',
      options: [
        '先顯示小說，接著被晚到的散文蓋掉，被按下的按鈕卻是「小說」；在 Effect 裡宣告 `ignore` 旗標、由清除函式設成 `true`，就能修正',
        '顯示小說：React 會自動丟掉過時的回應',
        '一直顯示「載入中…」，因為兩個回應互相抵銷',
        '瀏覽器只會送出最後一個請求，所以不會有問題',
      ],
      answer: 0,
      explanation: '兩個請求都送出了，誰先回來誰就先設定 state：小說先顯示，晚到的散文最後設定，畫面停在錯的分類，這就是競態。React 不知道你的 `fetch`，不會替你丟掉舊的回應；兩個回應都設定了 state，所以不會停在載入中；瀏覽器也會把每個請求都送出去。切換分類時，React 先執行舊那一次的清除函式，把它的 `ignore` 設成 `true`，晚到的回應就被忽略；也可以在清除函式裡用 `AbortController` 取消舊的請求。',
    },
    {
      id: 'fe08-q7', prompt: '5 秒之後，畫面上的 `left` 是多少？',
      code: { language: 'TypeScript', text: [
        'const [left, setLeft] = useState(10);',
        'useEffect(() => {',
        '  const id = setInterval(() => setLeft(left - 1), 1000);',
        '  return () => clearInterval(id);',
        '}, []);',
      ].join('\n') },
      options: [
        '5',
        '9',
        '0',
        '每秒在 10 和 9 之間跳動',
      ],
      answer: 1,
      explanation: '依賴陣列是 `[]`，Effect 只在第一次渲染後執行，計時器的函式記住的是那一次渲染的 `left`，也就是 10，之後每一秒都是 `setLeft(10 - 1)`，結果停在 9。它不會數到 5 或 0，因為計時器從來沒有讀到新的值；也不會跳回 10，因為沒有任何程式把它設回 10。改成函式更新 `setLeft(l => l - 1)`，每次拿到的都是目前的值，才會一秒少一。',
    },
    {
      id: 'fe08-q8', prompt: '每次 `App` 因為購物車改變而重新渲染，`BookList` 都重新取得一次書單。原因是什麼？',
      code: { language: 'TypeScript', text: [
        '// App.tsx',
        "<BookList filter={{ category, sort: 'new' }} />",
        '',
        '// BookList.tsx',
        'useEffect(() => {',
        '  // 依 filter 取得書單',
        '}, [filter]);',
      ].join('\n') },
      options: [
        '`category` 每次渲染都會變',
        '父元件重新渲染時，子元件的每個 Effect 都一定重新執行',
        '`filter` 應該宣告成 `readonly`',
        '`App` 每次渲染都建立一個新的物件，`Object.is` 認為它和上一次不同，Effect 就重新執行；依賴陣列應該改成 `filter.category` 與 `filter.sort`',
      ],
      answer: 3,
      explanation: 'React 用 `Object.is` 比較依賴：物件比的是「是不是同一個」。`App` 每次渲染都寫一次 `{ category, sort: \'new\' }`，交下來的是新物件，所以 `[filter]` 每次都算改變。`category` 在購物車改變時並沒有變；父元件重新渲染時，依賴沒變的 Effect 不會執行；`readonly` 只管能不能修改，和比較無關。改列出 `filter.category` 與 `filter.sort` 這兩個字串，值相同時 Effect 就不會執行。',
    },
  ],
  webCode: { examples, exercises },
};
