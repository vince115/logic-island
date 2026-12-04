import type { WebExample, WebExercise, WebFiles, WebRoute, WebSetup } from '@/lib/webcode/lesson';
import type { LessonContent } from '../schema';

/*
 * FE11 Server and Client Components, and rendering strategies (FE-4, engine stage W14: Next app pages run by the site's
 * explicit model of the App Router, in the configuration without Cache Components, which is this project's). Server
 * Components as the default in app/ (async, awaiting data, never shipped, no state, effects or handlers: the model's
 * build error for useState and React's errors for an event handler or a function crossing the boundary, quoted as the
 * model prints them); Client Components with 'use client' (a module and all it imports); the boundary pushed down to the
 * interactive leaf, server-rendered content passed as children, serializable props; static, SSG and dynamic rendering
 * with the reasons the model reports (cookies(), searchParams, fetch no-store, force-dynamic, a dynamic segment without
 * generateStaticParams; force-static emptying cookies()); streaming with loading.tsx and <Suspense>; and keeping what is
 * sent to the browser small. The running product is 島嶼書店, as in FE01–FE09.
 *
 * Every page is a Next app page: modules under app/, components/ and lib/, empty HTML, a style sheet. The model's
 * messages, kinds, reasons, shipped lists and timings quoted in the text were all confirmed by running them in the copy
 * before writing. Out of scope (FE11): Server Actions, route handlers, Cache Components and 'use cache', Partial
 * Prerendering, the edge runtime, deployment.
 */

/** A module written as it appears in the editor. The pages' own code never uses template literals. */
const code = (text: TemplateStringsArray) => text.raw[0].replace(/^\n/, '').replace(/\n$/, '');
/** A small edit of a reference file, failing loudly when the text to replace is not there. */
const swap = (text: string, from: string, to: string) => {
  if (!text.includes(from)) throw new Error(`FE11: "${from}" is not in the file`);
  return text.replace(from, to);
};

const CSS = code`
body {
  font-family: sans-serif;
  margin: 0;
  line-height: 1.5;
}
header {
  background: #1f4e79;
  padding: 8px 12px;
}
header a {
  color: #fff;
  margin-right: 14px;
}
main {
  padding: 4px 12px 12px;
}
button {
  margin: 4px 8px 4px 0;
}
#loading,
#recs-fallback,
#recs-loading {
  color: #555;
}`;

/** The root layout: the shop's name, and the links of the header. */
const layout = (links: [string, string][] = []) => [
  "import Link from 'next/link';",
  "import type { Metadata } from 'next';",
  '',
  "export const metadata: Metadata = { title: '島嶼書店' };",
  '',
  'export default function RootLayout({ children }: { children: React.ReactNode }) {',
  '  return (',
  '    <html lang="zh-Hant">',
  '      <body>',
  '        <header>',
  '          <Link href="/">島嶼書店</Link>',
  ...links.map(([href, text]) => `          <Link href="${href}">${text}</Link>`),
  '        </header>',
  '        {children}',
  '      </body>',
  '    </html>',
  '  );',
  '}',
].join('\n');
const LAYOUT = layout();

interface ShopBook { id: string; title: string; price: number; summary: string }
const SHOP: ShopBook[] = [
  { id: '1', title: '潮汐的故事', price: 320, summary: '漁村的孩子跟著潮汐長大，學會等待，也學會出發。' },
  { id: '2', title: '島嶼植物圖鑑', price: 480, summary: '從海岸到山頂，三百種島上植物的圖與說明。' },
  { id: '3', title: '星空觀察手冊', price: 360, summary: '不用望遠鏡，在島上就看得到的二十個星座。' },
];
/** The shop's server: the list, and each book at its own address (100 ms each, the pretend server's default). */
const bookRoutes = (books: ShopBook[]): WebRoute[] => [
  { path: '/api/books', body: books },
  ...books.map(b => ({ path: `/api/books/${b.id}`, body: b })),
];

/** lib/books.ts of the pages that ask the shop's server. */
const BOOKS_FETCH = code`
export interface Book {
  id: string;
  title: string;
  price: number;
  summary: string;
}

// 在伺服器上執行的 fetch 要寫完整的網址
export async function getBooks(): Promise<Book[]> {
  const res = await fetch('https://library.example/api/books');
  return res.json();
}

export async function getBook(id: string): Promise<Book> {
  const res = await fetch('https://library.example/api/books/' + id);
  return res.json();
}`;

/** lib/books.ts of the pages whose books are the server's own data (a module, no network). */
const booksLocal = (books: ShopBook[], async: boolean) => [
  'export interface Book {',
  '  id: string;',
  '  title: string;',
  '  price: number;',
  '  summary: string;',
  '}',
  '',
  '// 書的資料就在伺服器自己的資料裡，不必等網路',
  'const BOOKS: Book[] = [',
  ...books.map(b => `  { id: '${b.id}', title: '${b.title}', price: ${b.price}, summary: '${b.summary}' },`),
  '];',
  '',
  async ? 'export async function getBook(id: string): Promise<Book> {' : 'export function getBook(id: string): Book {',
  '  const book = BOOKS.find(b => b.id === id);',
  "  if (!book) throw new Error('沒有這本書：' + id);",
  '  return book;',
  '}',
].join('\n');

const FORMAT_PRICE = code`
export function formatPrice(price: number): string {
  return 'NT$ ' + price;
}`;

// ---- example 1: a Server Component page with one Client Component --------------------------------------------------

const SPLIT_PAGE = code`
import AddToCart from '@/components/AddToCart';
import { getBook } from '@/lib/books';
import { formatPrice } from '@/lib/format';

// 沒有 'use client'：app/ 裡的 page 預設是 Server Component
export default async function BookPage() {
  const book = await getBook('1');
  console.log('BookPage 在伺服器上渲染：' + book.title);
  return (
    <main>
      <h1>{book.title}</h1>
      <p>{book.summary}</p>
      <p id="price">{formatPrice(book.price)}</p>
      <AddToCart title={book.title} />
    </main>
  );
}`;
const ADD_TO_CART = code`
'use client';

import { useState } from 'react';

export default function AddToCart({ title }: { title: string }) {
  const [count, setCount] = useState(0);
  return (
    <p>
      <button type="button" onClick={() => setCount(count + 1)}>
        把《{title}》放進購物車
      </button>
      <span id="added">{count === 0 ? '還沒加入' : '已加入 ' + count + ' 本'}</span>
    </p>
  );
}`;

// ---- example 2: useState in a Server Component ----------------------------------------------------------------------

const HOOK_PAGE = code`
import Favorite from '@/components/Favorite';

export default function BookPage() {
  return (
    <main>
      <h1>潮汐的故事</h1>
      <p>漁村的孩子跟著潮汐長大，學會等待，也學會出發。</p>
      <Favorite />
    </main>
  );
}`;
const FAVORITE = code`
import { useState } from 'react';

export default function Favorite() {
  const [saved, setSaved] = useState(false);
  return (
    <button type="button" aria-pressed={saved} onClick={() => setSaved(!saved)}>
      {saved ? '已加入想讀' : '加入想讀'}
    </button>
  );
}`;

// ---- example 3: a Client Component wrapping server-rendered children ----------------------------------------------

const CHILDREN_PAGE = code`
import Collapsible from '@/components/Collapsible';
import Reviews from '@/components/Reviews';

export default function BookPage() {
  return (
    <main>
      <h1>潮汐的故事</h1>
      <Collapsible label="讀者書評">
        <Reviews />
      </Collapsible>
    </main>
  );
}`;
const COLLAPSIBLE = code`
'use client';

import { useState } from 'react';

export default function Collapsible({ label, children }: { label: string; children: React.ReactNode }) {
  const [open, setOpen] = useState(true);
  return (
    <section>
      <button type="button" id="toggle" aria-expanded={open} onClick={() => setOpen(!open)}>
        {label}
      </button>
      {open && children}
    </section>
  );
}`;
const REVIEWS = code`
import { REVIEWS } from '@/lib/reviews';
import { formatDate } from '@/lib/format';

// 沒有 'use client'：Server Component
export default function Reviews() {
  return (
    <ul id="reviews">
      {REVIEWS.map(review => (
        <li key={review.id}>
          {review.text}（{review.reader}，{formatDate(review.date)}）
        </li>
      ))}
    </ul>
  );
}`;
const REVIEW_DATA = code`
export interface Review {
  id: number;
  reader: string;
  text: string;
  date: string;
}

export const REVIEWS: Review[] = [
  { id: 1, reader: '阿潮', text: '讀完好想去海邊。', date: '2026-11-02' },
  { id: 2, reader: '小燈', text: '插圖很美，適合睡前讀。', date: '2026-11-15' },
  { id: 3, reader: '海鷗', text: '結尾讓人想再讀一次。', date: '2026-11-20' },
];`;
const FORMAT_DATE = code`
// 把 2026-11-02 寫成 2026 年 11 月 2 日
export function formatDate(iso: string): string {
  const [year, month, day] = iso.split('-');
  return year + ' 年 ' + Number(month) + ' 月 ' + Number(day) + ' 日';
}`;

// ---- example 4: the build report ------------------------------------------------------------------------------------

const BUILD_HOME = code`
export default function Home() {
  return (
    <main>
      <h1>歡迎來到島嶼書店</h1>
      <p>從上方的連結逛逛書目、你的帳號與今日庫存。</p>
    </main>
  );
}`;
const BUILD_CATALOGUE = code`
import Link from 'next/link';
import { getBooks } from '@/lib/books';

export default async function Catalogue() {
  const books = await getBooks();
  return (
    <main>
      <h1>全部的書</h1>
      <ul>
        {books.map(book => (
          <li key={book.id}>
            <Link href={'/books/' + book.id}>{book.title}</Link>
          </li>
        ))}
      </ul>
    </main>
  );
}`;
const BUILD_BOOK = code`
import { getBook, getBooks } from '@/lib/books';
import { formatPrice } from '@/lib/format';

export async function generateStaticParams() {
  const books = await getBooks();
  return books.map(book => ({ id: book.id }));
}

export default async function BookPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const book = await getBook(id);
  return (
    <main>
      <h1>{book.title}</h1>
      <p>{book.summary}</p>
      <p>{formatPrice(book.price)}</p>
    </main>
  );
}`;
const BUILD_ACCOUNT = code`
import { cookies } from 'next/headers';

export default async function Account() {
  const cookieStore = await cookies();
  const reader = cookieStore.get('reader')?.value ?? '訪客';
  return (
    <main>
      <h1>{reader}，歡迎回來</h1>
    </main>
  );
}`;
const BUILD_STOCK = code`
interface Stock {
  title: string;
  left: number;
}

export default async function StockPage() {
  const res = await fetch('https://library.example/api/stock', { cache: 'no-store' });
  const stock: Stock[] = await res.json();
  return (
    <main>
      <h1>今日庫存</h1>
      <ul>
        {stock.map(item => (
          <li key={item.title}>{item.title}：剩 {item.left} 本</li>
        ))}
      </ul>
    </main>
  );
}`;

// ---- example 5: streaming -------------------------------------------------------------------------------------------

const STREAM_HOME = code`
import Link from 'next/link';

export default function Home() {
  return (
    <main>
      <h1>本週推薦</h1>
      <p>
        <Link href="/books/1" id="open">潮汐的故事</Link>
      </p>
    </main>
  );
}`;
const STREAM_LOADING = code`
export default function Loading() {
  return <p id="loading">正在載入書的資料…</p>;
}`;
const STREAM_PAGE = code`
import { Suspense } from 'react';
import Recommendations from '@/components/Recommendations';
import { getBook } from '@/lib/books';

export default async function BookPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const book = await getBook(id);
  return (
    <main>
      <h1>{book.title}</h1>
      <p>{book.summary}</p>
      <h2>你可能也喜歡</h2>
      <Suspense fallback={<p id="recs-fallback">正在找你可能也喜歡的書…</p>}>
        <Recommendations id={id} />
      </Suspense>
    </main>
  );
}`;
const STREAM_RECS = code`
// 推薦服務比較慢：它自己拿資料，外面的 Suspense 先顯示 fallback
export default async function Recommendations({ id }: { id: string }) {
  const res = await fetch('https://library.example/api/recommendations/' + id);
  const titles: string[] = await res.json();
  return (
    <ul id="recs">
      {titles.map(title => (
        <li key={title}>{title}</li>
      ))}
    </ul>
  );
}`;

const page = (modules: Record<string, string>): WebFiles => ({ html: '', css: CSS, modules });

const examples: WebExample[] = [
  {
    id: 'fe11-ex-split', title: '書頁：伺服器拿資料，按鈕在瀏覽器',
    description: '《潮汐的故事》的書頁。app/page.tsx 是 async 的 Server Component：用 lib/books.ts 的 `getBook` 向書店的伺服器拿書，用 lib/format.ts 寫出價格，並用 `console.log` 印一行。只有 components/AddToCart.tsx 寫了 `\'use client\'`。',
    files: page({ 'app/layout.tsx': LAYOUT, 'app/page.tsx': SPLIT_PAGE, 'components/AddToCart.tsx': ADD_TO_CART, 'lib/books.ts': BOOKS_FETCH, 'lib/format.ts': FORMAT_PRICE }),
    setup: { api: bookRoutes(SHOP) },
    observe: [
      { check: 'text', selector: 'h1', text: '潮汐的故事', label: '書名是 Server Component 用伺服器的資料畫出來的，頁面一出現就在' },
      { check: 'console', lines: [], label: '瀏覽器的主控台是空的：`console.log` 在伺服器上執行' },
      { do: 'click', selector: 'main button' },
      { check: 'text', selector: '#added', text: '已加入 1 本', label: '按「放進購物車」：Client Component 的 state 在瀏覽器裡改變' },
      { check: 'client', module: 'app/page.tsx', shipped: false, label: '`app/page.tsx` 的程式碼沒有送到瀏覽器' },
      { check: 'client', module: 'components/AddToCart.tsx', shipped: true, label: '`components/AddToCart.tsx` 送到了瀏覽器' },
    ],
  },
  {
    id: 'fe11-ex-hook', title: '在 Server Component 裡用了 useState',
    description: '書頁匯入了 components/Favorite.tsx：一個「加入想讀」的切換按鈕，用 `useState` 記住按過沒有，但它沒有寫 `\'use client\'`。',
    files: page({ 'app/layout.tsx': LAYOUT, 'app/page.tsx': HOOK_PAGE, 'components/Favorite.tsx': FAVORITE }),
    expectErrors: true,
    observe: [
      { check: 'model-error', rule: 'hook-in-server', file: 'components/Favorite.tsx', label: '模型回報建置錯誤：`components/Favorite.tsx` 在 Server Component 的模組圖裡用了 `useState`' },
      { check: 'count', selector: 'body *', count: 0, label: '建置失敗，頁面什麼都沒有畫' },
      { check: 'types', clean: true, label: '型別檢查沒有任何錯誤：編譯器看不出這個問題' },
    ],
  },
  {
    id: 'fe11-ex-children', title: '收合的書評：用 children 包住伺服器畫好的內容',
    description: '書頁（Server Component）寫了 `<Collapsible label="讀者書評"><Reviews /></Collapsible>`。`Collapsible` 是 Client Component，用 state 決定要不要顯示 `children`；`Reviews` 是 Server Component，用 lib/reviews.ts 的資料與 lib/format.ts 的 `formatDate` 畫出書評。',
    files: page({ 'app/layout.tsx': LAYOUT, 'app/page.tsx': CHILDREN_PAGE, 'components/Collapsible.tsx': COLLAPSIBLE, 'components/Reviews.tsx': REVIEWS, 'lib/reviews.ts': REVIEW_DATA, 'lib/format.ts': FORMAT_DATE }),
    observe: [
      { check: 'text', selector: '#reviews li', text: '讀完好想去海邊。（阿潮，2026 年 11 月 2 日）', label: '書評由 `Reviews` 在伺服器上畫好，日期已經格式化' },
      { do: 'click', selector: '#toggle' },
      { check: 'count', selector: '#reviews', count: 0, label: '按「讀者書評」，書評收起來：這是 `Collapsible` 在瀏覽器裡的 state' },
      { check: 'client', module: 'components/Collapsible.tsx', shipped: true, label: '`Collapsible` 送到了瀏覽器' },
      { check: 'client', module: 'components/Reviews.tsx', shipped: false, label: '`Reviews` 畫在 `Collapsible` 裡面，程式碼卻沒有送到瀏覽器' },
      { check: 'client', module: 'lib/format.ts', shipped: false, label: '日期的格式化 `lib/format.ts` 也留在伺服器' },
    ],
  },
  {
    id: 'fe11-ex-build', title: '建置報告：○ 靜態、● SSG 與 ƒ 動態',
    description: '書店有五個路由：首頁 `/`、全部書目 `/books`、每本書的 `/books/[id]`（有 `generateStaticParams`）、讀取 `cookies()` 的「我的帳號」`/account`，以及 `fetch` 寫了 `cache: \'no-store\'` 的「今日庫存」`/stock`。這位讀者的瀏覽器帶著 Cookie `reader=阿潮`。',
    files: page({
      'app/layout.tsx': layout([['/books', '書目'], ['/account', '我的帳號'], ['/stock', '今日庫存']]),
      'app/page.tsx': BUILD_HOME, 'app/books/page.tsx': BUILD_CATALOGUE, 'app/books/[id]/page.tsx': BUILD_BOOK,
      'app/account/page.tsx': BUILD_ACCOUNT, 'app/stock/page.tsx': BUILD_STOCK, 'lib/books.ts': BOOKS_FETCH, 'lib/format.ts': FORMAT_PRICE,
    }),
    setup: { cookies: { reader: '阿潮' }, api: [...bookRoutes(SHOP), { path: '/api/stock', body: [{ title: '潮汐的故事', left: 3 }, { title: '島嶼植物圖鑑', left: 0 }] }] },
    observe: [
      { check: 'route', path: '/books', kind: 'static', label: '`/books` 是 ○ Static：書單在建置時就拿好了' },
      { check: 'route', path: '/books/[id]', kind: 'ssg', params: ['/books/1', '/books/2', '/books/3'], label: '`/books/[id]` 是 ● SSG：三本書的頁面在建置時產生' },
      { check: 'route', path: '/account', kind: 'dynamic', label: '`/account` 讀取了 `cookies()`，是 ƒ Dynamic' },
      { check: 'route', path: '/stock', kind: 'dynamic', label: '`/stock` 的 `fetch` 寫了 `cache: \'no-store\'`，是 ƒ Dynamic' },
      { do: 'navigate', path: '/account' },
      { check: 'text', selector: 'h1', text: '阿潮，歡迎回來', label: '造訪 `/account`：伺服器在這次請求裡讀到讀者的 Cookie' },
    ],
  },
  {
    id: 'fe11-ex-stream', title: '串流：先送出頁框，推薦晚一點補上',
    description: '首頁連到《潮汐的故事》。app/books/[id]/loading.tsx 在書的資料到之前顯示載入中；書頁拿到書就畫出書名與簡介，推薦區由 components/Recommendations.tsx 自己向比較慢的推薦服務拿資料，外面包著 `<Suspense>`。書在 0.5 秒後回來，推薦要再等 1.5 秒。',
    files: page({
      'app/layout.tsx': LAYOUT, 'app/page.tsx': STREAM_HOME, 'app/books/[id]/loading.tsx': STREAM_LOADING, 'app/books/[id]/page.tsx': STREAM_PAGE,
      'components/Recommendations.tsx': STREAM_RECS, 'lib/books.ts': BOOKS_FETCH,
    }),
    setup: { api: [{ path: '/api/books/1', body: SHOP[0], delay: 500 }, { path: '/api/recommendations/1', body: ['海風與燈塔', '星空觀察手冊'], delay: 1500 }] },
    observe: [
      { do: 'click', selector: '#open' },
      { check: 'text', selector: '#loading', text: '正在載入書的資料…', label: '0 秒：`loading.tsx` 立刻出現，頁首也在' },
      { do: 'wait', ms: 500 },
      { check: 'text', selector: 'h1', text: '潮汐的故事', label: '0.5 秒：書到了，書名與簡介出現' },
      { check: 'text', selector: '#recs-fallback', text: '正在找你可能也喜歡的書…', label: '同時，推薦區先顯示 `<Suspense>` 的 fallback' },
      { do: 'wait', ms: 1500 },
      { check: 'count', selector: '#recs li', count: 2, label: '2 秒：推薦到了，換成兩本書' },
      { check: 'count', selector: '#recs-fallback', count: 0, label: 'fallback 不見了' },
    ],
  },
];

// ---- exercise 1: move 'use client' to the leaf ----------------------------------------------------------------------

const X1_PAGE = code`
import AddToCart from '@/components/AddToCart';
import { getBook } from '@/lib/books';
import { formatPrice } from '@/lib/format';

export default function BookPage() {
  const book = getBook('1');
  return (
    <main>
      <h1>{book.title}</h1>
      <p>{book.summary}</p>
      <p id="price">{formatPrice(book.price)}</p>
      <AddToCart title={book.title} />
    </main>
  );
}`;
const X1_BUTTON = swap(ADD_TO_CART, "'use client';\n\n", '');
const X1_STARTER_PAGE = "'use client';\n\n" + X1_PAGE;
const X1_FIXED = { css: CSS, html: '', modules: { 'app/layout.tsx': LAYOUT, 'lib/books.ts': booksLocal(SHOP, false), 'lib/format.ts': FORMAT_PRICE } };
const OTHER_FIRST: ShopBook[] = [{ id: '1', title: '海風與燈塔', price: 280, summary: '燈塔看守人和一隻海鷗的十二個月。' }, SHOP[1], SHOP[2]];

// ---- exercise 2: two boundary errors --------------------------------------------------------------------------------

const X2_PAGE_STARTER = code`
import AddToCart from '@/components/AddToCart';
import Favorite from '@/components/Favorite';
import { getBooks } from '@/lib/books';
import { formatPrice } from '@/lib/format';

export default async function NewBooks() {
  const books = await getBooks();
  return (
    <main>
      <h1>本週新書</h1>
      <ul>
        {books.map(book => (
          <li key={book.id} id={'book-' + book.id}>
            《{book.title}》{formatPrice(book.price)}
            <br />
            <Favorite />
            <AddToCart price={book.price} formatPrice={formatPrice} />
          </li>
        ))}
      </ul>
    </main>
  );
}`;
const X2_CART_STARTER = code`
'use client';

import { useState } from 'react';

interface Props {
  price: number;
  formatPrice: (price: number) => string;
}

export default function AddToCart({ price, formatPrice }: Props) {
  const [count, setCount] = useState(0);
  return (
    <>
      <button type="button" className="add" onClick={() => setCount(count + 1)}>
        加入購物車
      </button>
      <output className="subtotal">{count === 0 ? '' : count + ' 本，小計 ' + formatPrice(price * count)}</output>
    </>
  );
}`;
const X2_FAV_STARTER = code`
import { useState } from 'react';

export default function Favorite() {
  const [saved, setSaved] = useState(false);
  return (
    <button type="button" className="fav" aria-pressed={saved} onClick={() => setSaved(!saved)}>
      {saved ? '已加入想讀' : '加入想讀'}
    </button>
  );
}`;
const X2_PAGE = swap(X2_PAGE_STARTER, ' formatPrice={formatPrice} />', ' />');
const X2_CART = code`
'use client';

import { useState } from 'react';
import { formatPrice } from '@/lib/format';

export default function AddToCart({ price }: { price: number }) {
  const [count, setCount] = useState(0);
  return (
    <>
      <button type="button" className="add" onClick={() => setCount(count + 1)}>
        加入購物車
      </button>
      <output className="subtotal">{count === 0 ? '' : count + ' 本，小計 ' + formatPrice(price * count)}</output>
    </>
  );
}`;
const X2_FAV = "'use client';\n\n" + X2_FAV_STARTER;
const X2_FIXED = { css: CSS, html: '', modules: { 'app/layout.tsx': LAYOUT, 'lib/books.ts': BOOKS_FETCH, 'lib/format.ts': FORMAT_PRICE } };
const x2 = (page: string, cart: string, fav: string) => ({ modules: { 'app/page.tsx': page, 'components/AddToCart.tsx': cart, 'components/Favorite.tsx': fav } });
const NEW_BOOKS: ShopBook[] = [
  { id: '1', title: '海風與燈塔', price: 280, summary: '燈塔看守人和一隻海鷗的十二個月。' },
  { id: '2', title: '星空觀察手冊', price: 360, summary: '不用望遠鏡，在島上就看得到的二十個星座。' },
];

// ---- exercise 3: the right rendering for each route -----------------------------------------------------------------

const X3_CATALOGUE = BUILD_CATALOGUE;
const X3_CATALOGUE_STARTER = swap(X3_CATALOGUE, "\nexport default", "\n// 每次都重新產生，比較保險？\nexport const dynamic = 'force-dynamic';\n\nexport default");
const X3_BOOK_STARTER = code`
import { getBook } from '@/lib/books';

export default async function BookPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const book = await getBook(id);
  return (
    <main>
      <h1>{book.title}</h1>
      <p>{book.summary}</p>
    </main>
  );
}`;
const X3_BOOK = swap(X3_BOOK_STARTER, "import { getBook } from '@/lib/books';\n", "import { getBook, getBooks } from '@/lib/books';\n\nexport async function generateStaticParams() {\n  const books = await getBooks();\n  return books.map(book => ({ id: book.id }));\n}\n");
const X3_REVIEWS = code`
import { cookies } from 'next/headers';

interface Review {
  id: number;
  book: string;
  text: string;
}

export default async function MyReviews() {
  const reader = (await cookies()).get('reader')?.value ?? '訪客';
  const res = await fetch('https://library.example/api/reviews?reader=' + encodeURIComponent(reader));
  const reviews: Review[] = await res.json();
  return (
    <main>
      <h1>{reader}的書評</h1>
      <ul id="reviews">
        {reviews.map(review => (
          <li key={review.id}>《{review.book}》{review.text}</li>
        ))}
      </ul>
    </main>
  );
}`;
const X3_REVIEWS_STARTER = swap(X3_REVIEWS, '\nexport default', "\n// 全部都靜態，網站比較快？\nexport const dynamic = 'force-static';\n\nexport default");
const X3_FIXED = { css: CSS, html: '', modules: { 'app/layout.tsx': layout([['/books', '書目'], ['/reviews', '我的書評']]), 'lib/books.ts': BOOKS_FETCH } };
const x3 = (catalogue: string, book: string, reviews: string) => ({ modules: { 'app/books/page.tsx': catalogue, 'app/books/[id]/page.tsx': book, 'app/reviews/page.tsx': reviews } });
const X3_SETUP: WebSetup = { cookies: { reader: '阿潮' }, api: [...bookRoutes(SHOP), { path: '/api/reviews', body: [{ id: 1, book: '潮汐的故事', text: '讀完好想去海邊。' }, { id: 2, book: '星空觀察手冊', text: '第一次認出獵戶座。' }] }] };
const OTHER_SHELF: ShopBook[] = [
  { id: '11', title: '海風與燈塔', price: 280, summary: '燈塔看守人和一隻海鷗的十二個月。' },
  { id: '12', title: '珊瑚礁的一天', price: 420, summary: '從清晨到深夜，礁石上的生物怎麼過日子。' },
  { id: '13', title: '島上的麵包店', price: 300, summary: '一家只在漲潮時開門的麵包店。' },
  { id: '14', title: '漁港的四季', price: 350, summary: '漁港一年裡的船、魚與人。' },
];

// ---- exercise 4: stream the slow part -------------------------------------------------------------------------------

const X4_STARTER = code`
import { getBook } from '@/lib/books';
import { getRecommendations } from '@/lib/recommendations';

export default async function BookPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const book = await getBook(id);
  const titles = await getRecommendations(id);
  return (
    <main>
      <h1>{book.title}</h1>
      <p>{book.summary}</p>
      <h2>你可能也喜歡</h2>
      <ul id="recs">
        {titles.map(title => (
          <li key={title}>{title}</li>
        ))}
      </ul>
    </main>
  );
}`;
const X4_SOLUTION = code`
import { Suspense } from 'react';
import { getBook } from '@/lib/books';
import { getRecommendations } from '@/lib/recommendations';

async function Recommendations({ id }: { id: string }) {
  const titles = await getRecommendations(id);
  return (
    <ul id="recs">
      {titles.map(title => (
        <li key={title}>{title}</li>
      ))}
    </ul>
  );
}

export default async function BookPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const book = await getBook(id);
  return (
    <main>
      <h1>{book.title}</h1>
      <p>{book.summary}</p>
      <h2>你可能也喜歡</h2>
      <Suspense fallback={<p id="recs-loading">正在找你可能也喜歡的書…</p>}>
        <Recommendations id={id} />
      </Suspense>
    </main>
  );
}`;
/** The boundary is there, but the page itself still waits for the recommendations, above it. */
const X4_WRONG_PLACE = code`
import { Suspense } from 'react';
import { getBook } from '@/lib/books';
import { getRecommendations } from '@/lib/recommendations';

export default async function BookPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const book = await getBook(id);
  const titles = await getRecommendations(id);
  return (
    <main>
      <h1>{book.title}</h1>
      <p>{book.summary}</p>
      <h2>你可能也喜歡</h2>
      <Suspense fallback={<p id="recs-loading">正在找你可能也喜歡的書…</p>}>
        <ul id="recs">
          {titles.map(title => (
            <li key={title}>{title}</li>
          ))}
        </ul>
      </Suspense>
    </main>
  );
}`;
/** Its own async component, but no boundary around it. */
const X4_NO_BOUNDARY = swap(swap(X4_SOLUTION, "import { Suspense } from 'react';\n", ''),
  '      <Suspense fallback={<p id="recs-loading">正在找你可能也喜歡的書…</p>}>\n        <Recommendations id={id} />\n      </Suspense>', '      <Recommendations id={id} />');
const X4_RECS = code`
// 推薦服務比較慢：大約 1.5 秒才回應
export async function getRecommendations(id: string): Promise<string[]> {
  const res = await fetch('https://library.example/api/recommendations/' + id);
  return res.json();
}`;
const X4_HOME = code`
import Link from 'next/link';

export default function Home() {
  return (
    <main>
      <h1>本週推薦</h1>
      <ul>
        <li><Link href="/books/1">潮汐的故事</Link></li>
        <li><Link href="/books/2">島嶼植物圖鑑</Link></li>
      </ul>
    </main>
  );
}`;
const X4_FIXED = { css: CSS, html: '', modules: { 'app/layout.tsx': LAYOUT, 'app/page.tsx': X4_HOME, 'lib/books.ts': booksLocal(SHOP, true), 'lib/recommendations.ts': X4_RECS } };

const exercises: WebExercise[] = [
  {
    id: 'fe11-x-leaf', title: '把 use client 移到按鈕上',
    statement: 'app/layout.tsx、lib/books.ts 與 lib/format.ts 不能改。《潮汐的故事》的書頁 app/page.tsx 第一行寫著 `\'use client\'`，於是整頁連同它匯入的 lib/books.ts、lib/format.ts 與 components/AddToCart.tsx 全都送到了瀏覽器，可是只有「放進購物車」的按鈕需要 state。請讓 app/page.tsx 回到 Server Component，只讓 components/AddToCart.tsx 成為 Client Component，畫面不變：`h1` 是書名，`#price` 是 `formatPrice` 寫出的價格，按一下按鈕，`#added` 顯示「已加入 1 本」。檢查會看面板的「送到瀏覽器的模組」、模型有沒有回報錯誤，以及畫面；另一個頁面的 lib/books.ts 是另一本書。',
    hints: [
      '`\'use client\'` 標的是瀏覽器模組圖的入口：寫在頁面上，頁面匯入的一切都跟著送出。真正用到 `useState` 與 `onClick` 的是哪一個元件？',
      '把 app/page.tsx 第一行的 `\'use client\';` 刪掉，寫到 components/AddToCart.tsx 的第一行（在所有 `import` 之前）。',
      '只刪不加的話，`AddToCart` 會變成用了 `useState` 的 Server Component，模型會回報建置錯誤。',
    ],
    explanation: 'Server Component 是 `app/` 裡的預設，刪掉頁面的 `\'use client\'`，書頁、lib/books.ts 與 lib/format.ts 就只在伺服器執行：書名與價格在伺服器畫好，格式化函式不必送出。`AddToCart` 用了 `useState` 與 `onClick`，要在瀏覽器執行，所以它的模組第一行寫上 `\'use client\'`，成為這一小塊在瀏覽器的入口；書頁照樣匯入並渲染它，傳過去的 `title` 是字串，可以序列化。寫成雙引號的 `"use client"`、或在指示的上一行留一行註解，也都正確。',
    fixed: X1_FIXED,
    starter: { modules: { 'app/page.tsx': X1_STARTER_PAGE, 'components/AddToCart.tsx': X1_BUTTON } },
    solution: { modules: { 'app/page.tsx': X1_PAGE, 'components/AddToCart.tsx': ADD_TO_CART } },
    steps: [
      { check: 'text', selector: '#price', text: 'NT$ 320', label: '`#price` 顯示格式化後的價格' },
      { do: 'click', selector: 'main button' },
      { check: 'text', selector: '#added', text: '已加入 1 本', label: '按一下「放進購物車」，`#added` 顯示「已加入 1 本」' },
      { check: 'client', module: 'app/page.tsx', shipped: false, label: '書頁 `app/page.tsx` 不送到瀏覽器' },
      { check: 'client', module: 'components/AddToCart.tsx', shipped: true, label: '`components/AddToCart.tsx` 送到瀏覽器' },
      { check: 'client', module: 'lib/format.ts', shipped: false, label: '價格的格式化 `lib/format.ts` 留在伺服器' },
      { check: 'model-error', match: 'absent', label: '模型沒有回報任何錯誤' },
    ],
    variants: [{
      title: 'lib/books.ts 裡的另一本書',
      fixed: { modules: { 'lib/books.ts': booksLocal(OTHER_FIRST, false) } },
      steps: [
        { check: 'text', selector: 'h1', text: '海風與燈塔', label: '書名' },
        { check: 'text', selector: '#price', text: 'NT$ 280', label: '價格' },
        { do: 'click', selector: 'main button' },
        { check: 'text', selector: '#added', text: '已加入 1 本', label: '按鈕' },
        { check: 'client', module: 'app/page.tsx', shipped: false, label: '書頁留在伺服器' },
      ],
    }],
    mistakes: [
      {
        files: { modules: { 'app/page.tsx': X1_STARTER_PAGE, 'components/AddToCart.tsx': ADD_TO_CART } },
        why: '`AddToCart` 寫上了 `\'use client\'`，但 app/page.tsx 第一行的那一行還在：頁面仍是瀏覽器模組圖的入口，書頁、lib/books.ts 與 lib/format.ts 照樣全部送出。指示要從頁面移走，而不是兩個地方都寫。',
      },
      {
        files: { modules: { 'app/page.tsx': X1_PAGE, 'components/AddToCart.tsx': X1_BUTTON } },
        why: '只刪掉了頁面的 `\'use client\'`，沒有加到 `AddToCart`：`AddToCart` 跟著變成 Server Component，它的 `useState` 讓模型在建置時回報錯誤，頁面什麼都沒有畫。用到 state 與事件的元件，要在自己的模組寫上 `\'use client\'`。',
      },
    ],
  },
  {
    id: 'fe11-x-boundary', title: '修好兩個跨越邊界的錯誤',
    statement: 'app/layout.tsx、lib/books.ts 與 lib/format.ts 不能改。「本週新書」app/page.tsx 是 Server Component，向伺服器拿書單，每本書是一個 `li`（`#book-1`、`#book-2`…），裡面有兩個按鈕：components/Favorite.tsx 畫的 `.fav`「加入想讀」，按一下切換，`aria-pressed` 變成 `true`；components/AddToCart.tsx 畫的 `.add`「加入購物車」，旁邊的 `.subtotal` 用 `formatPrice` 寫出本數與小計，例如加入兩次 NT$ 480 的書是「2 本，小計 NT$ 960」。現在模型回報建置錯誤，頁面什麼都沒有。請修好兩個問題：一個用了 `useState` 的元件被當成 Server Component，以及一個函式從 Server Component 當作 props 傳給 Client Component。書單頁本身要留在伺服器。檢查會點按鈕、看模型的錯誤與送到瀏覽器的模組；另一個頁面的伺服器有另一份書單。',
    hints: [
      '先看模型回報的錯誤：哪一個檔案用了 `useState`，卻沒有寫 `\'use client\'`？修好它再執行，下一個錯誤才會出現。',
      '第二個錯誤來自 `formatPrice={formatPrice}`：函式不能跨過邊界。小計會隨點擊改變，格式化要在瀏覽器做，所以讓 `AddToCart` 自己匯入 `formatPrice`。',
      'components/Favorite.tsx 第一行加上 `\'use client\';`；components/AddToCart.tsx 加上 `import { formatPrice } from \'@/lib/format\';`，props 只留下 `price`；app/page.tsx 只傳 `price={book.price}`。',
    ],
    explanation: '`Favorite` 用 `useState` 記住按過沒有，是要在瀏覽器執行的元件，所以在它自己的模組寫上 `\'use client\'`；寫在書單頁上雖然也能消掉錯誤，卻讓整頁和它匯入的一切都送到瀏覽器。函式不能當作 props 從伺服器交給瀏覽器，程式碼不會跟著資料過去，它要經由 `import` 跨過邊界：小計依點擊的次數在瀏覽器裡計算，所以 `AddToCart` 自己匯入 `formatPrice`，書單頁只傳可以序列化的數字 `price`。lib/format.ts 因此也送到瀏覽器，這正是需要它的地方。`AddToCart` 自己寫出「NT$ 」加上數字而不用 `formatPrice`，也能通過檢查，只是同一種格式寫在兩個地方。',
    fixed: X2_FIXED,
    setup: { api: bookRoutes(SHOP) },
    starter: x2(X2_PAGE_STARTER, X2_CART_STARTER, X2_FAV_STARTER),
    solution: x2(X2_PAGE, X2_CART, X2_FAV),
    steps: [
      { check: 'model-error', rule: 'hook-in-server', match: 'absent', label: '沒有 Server Component 使用 `useState`' },
      { check: 'model-error', rule: 'function-prop', match: 'absent', label: '沒有函式當作 props 從 Server Component 傳給 Client Component' },
      { check: 'client', module: 'app/page.tsx', shipped: false, label: '書單頁 `app/page.tsx` 留在伺服器' },
      { do: 'click', selector: '#book-1 .fav' },
      { check: 'attr', selector: '#book-1 .fav', name: 'aria-pressed', value: 'true', label: '按一下第 1 本的「加入想讀」，它的 `aria-pressed` 變成 `true`' },
      { do: 'click', selector: '#book-2 .add' }, { do: 'click', selector: '#book-2 .add' },
      { check: 'text', selector: '#book-2 .subtotal', text: '2 本，小計 NT$ 960', label: '第 2 本加入兩次，`.subtotal` 顯示「2 本，小計 NT$ 960」' },
      { check: 'types', clean: true, label: '所有模組都沒有型別錯誤' },
    ],
    variants: [{
      title: '伺服器上的另一份書單',
      setup: { api: bookRoutes(NEW_BOOKS) },
      steps: [
        { do: 'click', selector: '#book-2 .add' }, { do: 'click', selector: '#book-2 .add' }, { do: 'click', selector: '#book-2 .add' },
        { check: 'text', selector: '#book-2 .subtotal', text: '3 本，小計 NT$ 1080', label: '小計' },
        { do: 'click', selector: '#book-1 .fav' },
        { check: 'attr', selector: '#book-1 .fav', name: 'aria-pressed', value: 'true', label: '想讀' },
        { check: 'model-error', match: 'absent', label: '沒有錯誤' },
      ],
    }],
    mistakes: [
      {
        files: x2(X2_PAGE_STARTER, X2_CART_STARTER, X2_FAV),
        why: '`Favorite` 寫上了 `\'use client\'`，但書單頁仍把 `formatPrice` 這個函式當作 props 傳給 `AddToCart`。函式不能從伺服器送到瀏覽器，模型回報 React 的錯誤，整頁沒有畫出來。讓 `AddToCart` 自己匯入 `formatPrice`，頁面只傳數字。',
      },
      {
        files: x2(X2_PAGE, X2_CART, X2_FAV_STARTER),
        why: '函式的問題修好了，可是 `Favorite` 還是沒有 `\'use client\'`：它是用了 `useState` 的 Server Component，模型在建置時回報錯誤，頁面什麼都沒有畫。用到 state 的元件要在自己的模組寫上 `\'use client\'`。',
      },
    ],
  },
  {
    id: 'fe11-x-render', title: '替三個路由選對渲染方式',
    statement: 'app/layout.tsx 與 lib/books.ts 不能改；lib/books.ts 的 `getBooks()` 與 `getBook(id)` 向書店的伺服器拿資料。三個路由各有一個問題：全部書目 app/books/page.tsx 對每位讀者都一樣，卻寫了 `export const dynamic = \'force-dynamic\'`；書頁 app/books/[id]/page.tsx 沒有預先產生；「我的書評」app/reviews/page.tsx 依 Cookie `reader` 顯示讀者的名字，卻寫了 `export const dynamic = \'force-static\'`，所以每個人都看到「訪客的書評」。請改成：`/books` 是 ○ 靜態；`/books/[id]` 是 ● SSG，用 `generateStaticParams` 依 `getBooks()` 的結果產生每一本書的頁面（另一個頁面的伺服器有不同的書）；`/reviews` 因為讀取 `cookies()` 而是 ƒ 動態，`h1` 顯示「（讀者的名字）的書評」。檢查會看建置報告，並造訪 `/reviews` 與一本書的頁面。',
    hints: [
      '先看面板的建置報告：每個路由後面都寫著模型判斷的理由。哪一個 `export const dynamic` 是多餘的，哪一個讓 `cookies()` 變成空的？',
      '`/books` 沒有讀任何請求時的資料，刪掉 `force-dynamic` 就是 ○；`/reviews` 刪掉 `force-static`，`cookies()` 自然讓它在請求時產生。',
      '書頁加上 `export async function generateStaticParams() { const books = await getBooks(); return books.map(book => ({ id: book.id })); }`，並從 `@/lib/books` 匯入 `getBooks`。',
    ],
    explanation: '書目對每位讀者都一樣，路由預設就是靜態的：`force-dynamic` 只會讓每一次造訪都重新拿書單、重新畫，刪掉它，書單在建置時拿一次。書頁有很多頁，但有哪些書在建置時就知道：`generateStaticParams` 回傳 `getBooks()` 裡每一本書的 `{ id }`，每一本在建置時各產生一頁（● SSG），造訪時立刻顯示。「我的書評」每位讀者不同，讀取 `cookies()` 本身就讓路由變成動態；`force-static` 讓 `cookies()` 在建置時回傳空的值，名字因此永遠是「訪客」。書評頁改寫成 `export const dynamic = \'force-dynamic\'` 也會通過，但不需要：`cookies()` 已經說明了它為什麼是動態的。',
    fixed: X3_FIXED,
    setup: X3_SETUP,
    starter: x3(X3_CATALOGUE_STARTER, X3_BOOK_STARTER, X3_REVIEWS_STARTER),
    solution: x3(X3_CATALOGUE, X3_BOOK, X3_REVIEWS),
    steps: [
      { check: 'route', path: '/books', kind: 'static', label: '`/books` 是 ○ 靜態' },
      { check: 'route', path: '/books/[id]', kind: 'ssg', params: ['/books/1', '/books/2', '/books/3'], label: '`/books/[id]` 是 ● SSG，三本書的頁面在建置時產生' },
      { check: 'route', path: '/reviews', kind: 'dynamic', label: '`/reviews` 是 ƒ 動態' },
      { do: 'navigate', path: '/reviews' }, { do: 'wait', ms: 100 },
      { check: 'text', selector: 'h1', text: '阿潮的書評', label: '造訪 `/reviews`：`h1` 顯示 Cookie 裡的讀者名字' },
      { do: 'navigate', path: '/books/2' },
      { check: 'text', selector: 'h1', text: '島嶼植物圖鑑', label: '造訪 `/books/2`：書名立刻出現，不必等伺服器' },
      { check: 'types', clean: true, label: '所有模組都沒有型別錯誤' },
    ],
    variants: [{
      title: '另一家分店：四本書與另一位讀者',
      setup: { cookies: { reader: '海鷗' }, api: [...bookRoutes(OTHER_SHELF), { path: '/api/reviews', body: [{ id: 7, book: '漁港的四季', text: '想去看漁船進港。' }] }] },
      steps: [
        { check: 'route', path: '/books/[id]', kind: 'ssg', params: ['/books/11', '/books/12', '/books/13', '/books/14'], label: '四本書' },
        { check: 'route', path: '/books', kind: 'static', label: '書目' },
        { do: 'navigate', path: '/reviews' }, { do: 'wait', ms: 100 },
        { check: 'text', selector: 'h1', text: '海鷗的書評', label: '讀者' },
      ],
    }],
    mistakes: [
      {
        files: x3(X3_CATALOGUE_STARTER, X3_BOOK, X3_REVIEWS),
        why: '書目頁還留著 `export const dynamic = \'force-dynamic\'`：它對每位讀者都一樣，卻在每一次造訪時重新向伺服器拿書單、重新畫，讀者也得等。沒有讀任何請求時的資料，就讓它保持預設的靜態。',
      },
      {
        files: x3(X3_CATALOGUE, X3_BOOK, X3_REVIEWS_STARTER),
        why: '書評頁還留著 `force-static`：路由在建置時產生，`cookies()` 回傳空的值，每位讀者都看到「訪客的書評」。讀取 Cookie 的頁面要讓它動態，刪掉這一行就好。',
      },
    ],
  },
  {
    id: 'fe11-x-stream', title: '讓書名先出現，推薦晚一點補上',
    statement: 'app/layout.tsx、app/page.tsx、lib/books.ts 與 lib/recommendations.ts 不能改。書頁 app/books/[id]/page.tsx 是動態路由：`getBook(id)` 從伺服器自己的資料拿書，馬上就有；`getRecommendations(id)` 要問推薦服務，大約 1.5 秒才回來。現在頁面一開始就 `await` 兩份資料，讀者要等 1.5 秒才看到任何東西。請用 `<Suspense>` 串流推薦區：書名 `h1` 與簡介一打開就出現；推薦還沒到時，推薦區顯示 `<p id="recs-loading">`，文字是「正在找你可能也喜歡的書…」；推薦到了，換成 `<ul id="recs">`，每本書一個 `li`。檢查從 `/books/1` 開始，先看剛打開的畫面，再等 1.5 秒；另一個頁面會打開另一本書。',
    hints: [
      '`<Suspense>` 只能讓「在它裡面等待的元件」晚一點出現。現在等推薦的 `await` 寫在頁面元件自己身上，它不等完就交不出任何 JSX。',
      '在同一個檔案寫一個 async 元件 `async function Recommendations({ id }: { id: string })`，把 `await getRecommendations(id)` 和畫 `ul#recs` 的 JSX 搬進去；頁面不再 `await` 推薦。',
      '頁面的 JSX 寫 `<Suspense fallback={<p id="recs-loading">正在找你可能也喜歡的書…</p>}><Recommendations id={id} /></Suspense>`，並從 `react` 匯入 `Suspense`。',
    ],
    explanation: '`<Suspense>` 邊界外面的內容不必等邊界裡面的元件：拿推薦的 `await` 搬進 async 的 `Recommendations` 之後，頁面拿到書就交出書名與簡介，模型（和 Next.js）先送出這一部分，邊界裡先顯示 `fallback`；推薦一到，fallback 換成清單。總時間沒有變短，但主要內容不再被最慢的資料擋住。如果只把推薦的 JSX 包進 `<Suspense>`，`await` 還在頁面上，整頁照樣要等；改用 `loading.tsx` 則是替整個 page 顯示載入畫面，書名也要等推薦。fallback 外面多包一層 `section`、把 `h2` 也放進邊界裡，或先呼叫 `getRecommendations(id)` 再把 Promise 交給在邊界裡 `await` 它的元件，也都正確。',
    fixed: X4_FIXED,
    setup: { url: '/books/1', api: [{ path: '/api/recommendations/1', body: ['海風與燈塔', '星空觀察手冊'], delay: 1500 }] },
    starter: { modules: { 'app/books/[id]/page.tsx': X4_STARTER } },
    solution: { modules: { 'app/books/[id]/page.tsx': X4_SOLUTION } },
    steps: [
      { check: 'text', selector: 'h1', text: '潮汐的故事', label: '剛打開，`h1` 就是書名' },
      { check: 'text', selector: '#recs-loading', text: '正在找你可能也喜歡的書', match: 'includes', label: '推薦還沒到，`#recs-loading` 顯示等待的文字' },
      { do: 'wait', ms: 1500 },
      { check: 'count', selector: '#recs li', count: 2, label: '1.5 秒後，`#recs` 列出兩本推薦的書' },
      { check: 'count', selector: '#recs-loading', count: 0, label: '等待的文字不見了' },
      { check: 'types', clean: true, label: '所有模組都沒有型別錯誤' },
    ],
    variants: [{
      title: '打開另一本書',
      setup: { url: '/books/2', api: [{ path: '/api/recommendations/2', body: ['珊瑚礁的一天', '漁港的四季', '星空觀察手冊'], delay: 1500 }] },
      steps: [
        { check: 'text', selector: 'h1', text: '島嶼植物圖鑑', label: '書名' },
        { check: 'count', selector: '#recs-loading', count: 1, label: '等待的文字' },
        { do: 'wait', ms: 1500 },
        { check: 'count', selector: '#recs li', count: 3, label: '推薦' },
      ],
    }],
    mistakes: [
      {
        files: { modules: { 'app/books/[id]/page.tsx': X4_WRONG_PLACE } },
        why: '`<Suspense>` 包住了推薦的 JSX，但 `await getRecommendations(id)` 還寫在頁面元件的開頭：等待發生在頁面自己身上、在邊界的外面，頁面要等推薦到了才交出 JSX，書名照樣晚 1.5 秒，fallback 從來沒有出現。拿資料的 `await` 要搬進邊界裡面的 async 元件。',
      },
      {
        files: { modules: { 'app/books/[id]/page.tsx': X4_NO_BOUNDARY } },
        why: '拿推薦的程式搬進了 async 的 `Recommendations`，卻沒有用 `<Suspense>` 包住它：沒有邊界，回應要等頁面裡每一個元件都好了才送出，書名一樣晚 1.5 秒。async 元件要放在 `<Suspense fallback={…}>` 裡，邊界外的內容才不必等它。',
      },
    ],
  },
];

export const FE11: LessonContent = {
  lessonId: 'FE11',
  motivation: '從 FE05 起，島嶼書店的每個 React 元件都在讀者的瀏覽器裡執行：所有元件的程式碼都要下載，書單也得等頁面載入之後再用 Effect 去拿。Next.js 的 App Router 讓元件預設在伺服器執行：書名、價格與書評在伺服器就畫好，只有按鈕這類需要互動的小元件才送到瀏覽器。這一課教你決定每個元件在哪裡執行、每個頁面在建置時還是請求時產生、慢的資料怎麼用串流晚一點補上，讓送到瀏覽器的程式越少越好。',
  sections: [
    {
      id: 'fe11-server', title: '預設在伺服器執行：Server Components',
      blocks: [
        { type: 'p', text: 'FE10 用 `app/` 資料夾的檔案建立路由：`page.tsx` 讓資料夾的路徑成為一個頁面，`layout.tsx` 包住它底下的每一頁，`[id]` 資料夾是動態路由，`generateStaticParams` 在建置時列出要預先產生的參數。這一課換一個問題：這些元件在哪裡執行？FE05 到 FE09 的元件全都在瀏覽器裡執行，每個元件的程式碼都要下載到讀者的瀏覽器，書單也要等頁面載入、Effect 執行之後才向伺服器要（FE08），讀者先看到的是「載入中…」。' },
        { type: 'p', text: 'App Router 換了預設：`app/` 裡的 layout 與 page，以及它們匯入的元件，預設都是 Server Components（伺服器元件）。Server Component 在伺服器上執行，時間點是建置時（`next build`）或請求時（第四節說明怎麼決定）；它把畫好的結果交給瀏覽器，元件的程式碼本身從來不會送到瀏覽器。因為在伺服器執行，Server Component 可以是 `async` 函式，在渲染時直接 `await` 資料：呼叫 `fetch`、查資料庫，畫面需要的資料在元件裡就拿得到，不需要 Effect，也不需要「載入中」的 state。需要互動的部分，例如按了會改變的按鈕，交給 Client Components（客戶端元件），下一節介紹。' },
        { type: 'callout', tone: 'note', title: '這一課的頁面跑的是 Next.js 規則的模型', text: 'Next.js 需要 Node 伺服器與建置步驟，沒辦法在課程頁的沙盒框架裡執行，所以這一課的頁面跑的是本站依照 Next.js 文件寫的教學模型，不是 Next.js 本身。模型照 Next.js 的規則決定哪些元件在伺服器執行、哪些模組送到瀏覽器、每個路由是靜態還是動態；預覽旁的面板列出網址列、像 `next build` 那樣的建置報告，以及「送到瀏覽器的模組」。真實的專案用 `next dev` 開發、用 `next build` 建置，這一課學到的規則一樣適用。模型依照的是沒有開啟 Cache Components 的設定，也就是本站自己專案的設定；用 `create-next-app` 新建的專案預設會開啟 Cache Components，那時有些快取的寫法與建置報告的符號不同，這一課不介紹。' },
        { type: 'p', text: '下面是《潮汐的故事》的書頁。`app/page.tsx` 沒有寫任何指示，所以是 Server Component：它是 `async` 函式，用 lib/books.ts 的 `getBook` 向書店的伺服器拿書，再用 lib/format.ts 的 `formatPrice` 把價格寫成「NT$ 320」，還用 `console.log` 印了一行。只有「放進購物車」的 components/AddToCart.tsx 在第一行寫了 `\'use client\'`，是 Client Component。注意 lib/books.ts 的 `fetch` 寫的是完整的網址 `https://library.example/api/books/1`：Server Component 在伺服器上執行，那裡沒有「目前頁面的網址」可以當基準，相對網址 `/api/books/1` 會失敗。' },
        { type: 'example', id: 'fe11-ex-split' },
        { type: 'p', text: '書名、簡介與價格一出現就在，沒有「載入中」：這一頁在建置時就畫好了（第四節說明為什麼），面板的建置報告在 `/` 底下列出建置時的請求 `GET /api/books/1`，頁面在瀏覽器裡一個請求也沒有發。看「送到瀏覽器的模組」：只有 components/AddToCart.tsx，`app/page.tsx`、lib/books.ts 與 lib/format.ts 都只在伺服器執行。主控台也是空的：`console.log` 那一行在伺服器上執行，這一頁又是在建置時渲染，所以它列在建置報告的「建置時伺服器的輸出」；真實的專案裡，建置時的輸出出現在執行 `next build` 的終端機。最後按「放進購物車」，旁邊變成「已加入 1 本」：這個 state 屬於瀏覽器裡的 Client Component。' },
      ],
    },
    {
      id: 'fe11-client', title: 'Client Components：需要互動的地方',
      blocks: [
        { type: 'p', text: 'Server Component 在伺服器上執行一次就交出結果，瀏覽器裡沒有它的程式碼，所以它做不到會隨時間或操作改變的事：`useState`、`useEffect`，以及 `onClick`、`onChange` 這些事件處理函式，都需要在瀏覽器裡執行、回應讀者的程式。伺服器上也沒有 `window`、`localStorage` 這些瀏覽器的 API。這些工作交給 Client Components：在模組的最上面、所有 `import` 之前寫上 `\'use client\'`，這個模組的元件就是 Client Component，程式碼會送到瀏覽器，可以使用 state、Effect、事件與瀏覽器的 API，和 FE05 到 FE09 寫的元件一樣。指示一定要是模組的第一個敘述，前面只能有註解與空行；寫在 `import` 之後就不算數。' },
        { type: 'table', head: ['比較', 'Server Component', 'Client Component'], rows: [
          ['怎麼寫', '`app/` 裡的預設，不寫任何指示', '模組第一行寫 `\'use client\'`，或被這樣的模組匯入'],
          ['在哪裡執行', '只在伺服器：建置時或請求時', '瀏覽器；第一次載入時，Next.js 也會先在伺服器把它畫成 HTML'],
          ['程式碼送到瀏覽器嗎', '不送', '送，連同它匯入的模組'],
          ['可以是 async 函式嗎', '可以，在渲染時直接 `await` 資料', '不行；資料由 Server Component 用 props 傳進來，或用 FE08 的 Effect 去拿'],
          ['state、Effect、事件處理函式', '不能用', '可以'],
          ['瀏覽器的 API（`window`、`localStorage`）', '沒有', '可以'],
          ['API 金鑰這類秘密', '可以在這裡使用，不會送出', '不要放：程式碼會被下載'],
        ] },
        { type: 'p', text: '表裡「先在伺服器畫成 HTML」是真實 Next.js 的做法：第一次載入時，讀者先看到伺服器畫好的 HTML，Client Component 的程式碼下載之後再接上事件處理函式，讓它能互動，這一步叫 hydration。這個模型省略了這一步，Client Component 只在瀏覽器畫；這不影響這一課要看的重點：哪些程式碼送到了瀏覽器。' },
        { type: 'p', text: 'Server Component 用了只有 Client Component 能用的 API，Next.js 在建置時就會報錯，模型也一樣。下面的書頁匯入了 components/Favorite.tsx：一個「加入想讀」的切換按鈕，用 `useState` 記住按過沒有，可是它忘了寫 `\'use client\'`。它被 Server Component 匯入，自己也就成了 Server Component。' },
        { type: 'example', id: 'fe11-ex-hook' },
        { type: 'p', text: '頁面一片空白。主控台與面板的「模型找到的錯誤」都列出這則訊息：「You\'re importing a module that depends on `useState` into a React Server Component module. This API is only available in Client Components. To fix, mark the file (or its parent) with the `"use client"` directive.」意思是：一個依賴 `useState` 的模組被匯入了 Server Component 的模組，這個 API 只能在 Client Component 使用，修法是在這個檔案（或匯入它的上層檔案）標上 `"use client"`。型別檢查卻完全沒有錯：TypeScript 只看型別，不知道一個元件會在伺服器還是瀏覽器執行，這種錯誤要靠框架的建置抓出來。打開「動手改這個範例」，在 components/Favorite.tsx 的第一行加上 `\'use client\';` 再執行：書頁出現，按鈕按得動，`aria-pressed` 跟著改變，「送到瀏覽器的模組」多了 components/Favorite.tsx。' },
        { type: 'p', text: '在 Server Component 的 `<button>` 上直接寫 `onClick`，也是同一類問題。模型（和 Next.js 用的 React）回報 `Event handlers cannot be passed to Client Component props.`：事件處理函式是一個函式，沒辦法從伺服器交到瀏覽器。修法一樣，把按鈕抽成一個寫了 `\'use client\'` 的小元件。' },
        { type: 'callout', tone: 'warning', title: '不要為了消掉錯誤，把 use client 寫在頁面上', text: '錯誤訊息說可以標在「這個檔案（或它的上層）」。最省事的做法是在 `app/page.tsx` 寫上 `\'use client\'`，錯誤確實會消失，但整個頁面和它匯入的一切都變成 Client Component：程式碼全部送到瀏覽器，頁面也不能再是 `async` 函式、不能再直接 `await` 伺服器的資料。把指示寫在真正需要互動的那個小元件上，下一節說明為什麼。' },
      ],
    },
    {
      id: 'fe11-boundary', title: '邊界：只在需要互動的葉子寫 use client',
      blocks: [
        { type: 'p', text: '`\'use client\'` 畫出的是一條邊界（boundary），不只標出一個元件：寫了它的模組，加上它匯入的每一個模組（以及那些模組再匯入的），全部屬於瀏覽器的模組圖（module graph），全部送到瀏覽器。所以同一棵子樹只需要在入口寫一次，不必每個檔案都寫。反過來說，寫得越上層，送出去的程式越多：寫在 `app/page.tsx`，整頁的元件、拿資料的函式與格式化函式全都跟著送出。好的做法是把指示往下推，推到真正需要互動的葉子（leaf）元件，例如書頁裡「放進購物車」的按鈕，書頁本身留在伺服器；練習 1 就做這件事。' },
        { type: 'p', text: '有時候需要互動的元件包在外面：一個可以收合的區塊，裡面是用伺服器資料畫出來的書評。如果讓 `Collapsible` 自己匯入 `Reviews`，`Reviews` 就成了瀏覽器模組圖的一部分，書評資料與格式化函式全都跟著送出。辦法是由 Server Component 把畫好的內容當作 `children` 交給它：在書頁裡寫 `<Collapsible><Reviews /></Collapsible>`。`Reviews` 寫在書頁的 JSX 裡，所以在伺服器上渲染；`Collapsible` 收到的只是畫好的結果，決定要不要顯示，從來沒有拿到 `Reviews` 的程式碼。' },
        { type: 'example', id: 'fe11-ex-children' },
        { type: 'p', text: '書評一開始就在，日期已經寫成「2026 年 11 月 2 日」：這是 `Reviews` 在伺服器上用 lib/reviews.ts 的資料與 lib/format.ts 的 `formatDate` 畫好的。按「讀者書評」，書評收起來，按鈕的 `aria-expanded` 變成 `false`（DOM 樹裡看得到）：這是 `Collapsible` 在瀏覽器裡的 state。「送到瀏覽器的模組」只有 components/Collapsible.tsx；`Reviews` 雖然畫在 `Collapsible` 裡面，它的程式碼、書評資料與格式化函式都留在伺服器。' },
        { type: 'p', text: '從 Server Component 交給 Client Component 的 props，要從伺服器送到瀏覽器，所以必須能被 React 序列化（serialize），也就是能寫成可以傳送的資料。字串、數字、布林、`null`、一般的物件與陣列、`Date`，還有畫好的 JSX 元素（像上面的 `children`）都可以；函式不行，class 的實例（例如 `new URL(…)`）也不行。把格式化函式交給 Client Component，例如 `<AddToCart formatPrice={formatPrice} />`，模型回報 React 的錯誤 `Functions cannot be passed directly to Client Components unless you explicitly expose it by marking it with "use server". Or maybe you meant to call this function rather than return it.`，訊息裡的 `"use server"` 是另一種機制，不在這一課的範圍。這裡的修法有兩種：Client Component 真的需要這個函式，就自己 `import` 它，因為程式碼是經由匯入跨過邊界的；或者由伺服器先算好結果，只把資料當作 props 傳過去。' },
        { type: 'callout', tone: 'warning', title: '事件處理函式要寫在 Client Component 裡面', text: '從 FE06 起，我們習慣由父元件寫好處理函式，用 `onAdd={…}` 傳給按鈕。父元件是 Server Component 時，這條路走不通：函式不能跨過邊界，傳一個 `onAdd` 給 Client Component，模型同樣回報 `Event handlers cannot be passed to Client Component props.`。處理點擊的程式要寫在 Client Component 裡面；幾個 Client Component 要共用 state 時，就在瀏覽器這一側提升：把它們放進同一個 Client Component，或放進 FE09 的 Context Provider（它本身也要是 Client Component）。' },
      ],
    },
    {
      id: 'fe11-render', title: '靜態與動態渲染：建置時還是請求時',
      blocks: [
        { type: 'p', text: 'Server Component 什麼時候執行？有兩個時間點。靜態渲染（static rendering，Next.js 的文件也稱為預先渲染 prerendering）在建置時執行一次，把結果存起來，之後每一位讀者拿到的都是同一份，伺服器不必為每個請求重新畫，最快也最省。動態渲染（dynamic rendering）在每一次請求時才執行，畫面可以依這一位讀者、這一個時刻而不同，代價是每個請求都要等伺服器畫完。靜態與動態渲染不是在每個元件上切換的開關：Next.js 在建置時看一個路由用了什麼，替整個路由決定，結果列在 `next build` 輸出的路由表，面板的建置報告就是照它做的。' },
        { type: 'p', text: '這一課的模型（和本站的專案）依照沒有 Cache Components 的規則：路由預設是靜態的；渲染時用到只有請求時才知道的東西，就變成動態。建置報告用三個符號表示：' },
        { type: 'table', head: ['路由裡寫了', '建置報告', '為什麼'], rows: [
          ['沒有特別的東西；`fetch` 沒有指定 `cache`', '○ Static', '在建置時產生；`fetch` 在建置時執行一次，結果成為頁面的一部分'],
          ['動態路由 `[id]` 加上 `generateStaticParams`', '● SSG', '列出的每一組參數，在建置時各產生一頁'],
          ['`cookies()` 或 `headers()`（從 `next/headers` 匯入）', 'ƒ Dynamic', '每位讀者的 Cookie 與請求標頭只有請求時才知道'],
          ['page 讀取 `searchParams`', 'ƒ Dynamic', '網址的查詢字串每次請求都可能不同'],
          ['`fetch(url, { cache: \'no-store\' })`', 'ƒ Dynamic', '這份資料每一次請求都要重新拿'],
          ['`export const dynamic = \'force-dynamic\'`', 'ƒ Dynamic', '直接要求每次請求時產生'],
          ['動態路由 `[id]` 沒有 `generateStaticParams`', 'ƒ Dynamic', '建置時不知道會有哪些 `id`'],
        ] },
        { type: 'p', text: '路由一旦是動態的，裡面沒有指定 `cache` 的 `fetch` 也改成每次請求時執行。下面的書店有五個路由。打開面板的建置報告，每一列都寫著模型的判斷與理由，`/books/[id]` 底下還列出建置時預先產生的三個路徑；這位讀者的瀏覽器帶著 Cookie `reader=阿潮`，「儲存的資料」裡看得到它。' },
        { type: 'example', id: 'fe11-ex-build' },
        { type: 'p', text: '`/` 與 `/books` 是 ○：`/books` 雖然用 `fetch` 拿了書單，但沒有讀任何請求時的資料，所以書單在建置時拿一次，報告的「建置時的請求」列著 `GET /api/books`，讀者點「書目」時伺服器不必再要一次。`/account` 讀了 `cookies()`、`/stock` 的 `fetch` 寫了 `cache: \'no-store\'`，兩個都是 ƒ。點「我的帳號」，伺服器在這一次請求裡讀到 Cookie，畫出「阿潮，歡迎回來」；點「今日庫存」，「網路請求」多了一個標著「伺服器」的 `GET /api/stock`：那是伺服器在請求時替這一頁拿的資料。讀取 `searchParams` 的頁面也一樣是 ƒ，例如依 `/search?q=燈塔` 顯示搜尋結果的頁面。' },
        { type: 'p', text: '怎麼選？從這一頁的內容「是不是每個人都一樣、什麼時候會變」來想：' },
        { type: 'table', head: ['頁面的內容', '島嶼書店的例子', '選擇', '怎麼做'], rows: [
          ['每個人看到的都一樣', '首頁、全部書目、關於我們', '○ 靜態', '什麼都不用做，這是預設'],
          ['每個人都一樣，但依資料有很多頁', '每一本書的頁面', '● SSG', '動態路由加上 `generateStaticParams`'],
          ['每次請求都可能不同', '即時庫存、依查詢字串的搜尋結果', 'ƒ 動態', '`fetch` 加上 `cache: \'no-store\'`，或讀取 `searchParams`'],
          ['每位讀者不同', '我的帳號、我的書評', 'ƒ 動態', '讀取 `cookies()`'],
        ] },
        { type: 'callout', tone: 'warning', title: 'force-static 會讓 cookies() 變成空的', text: '`export const dynamic = \'force-static\'` 強制這個路由在建置時產生，同時讓 `cookies()` 與 `headers()` 回傳空的值，因為建置時根本沒有讀者。把它加在依 Cookie 顯示讀者名字的頁面上，建置不會失敗，每一位讀者卻都拿到同一份畫面，名字變成程式裡的預設值（例如「訪客」）。讀者專屬的頁面就讓它保持動態。' },
        { type: 'callout', tone: 'warning', title: '不要為了保險把路由變成動態', text: '在書目頁寫 `export const dynamic = \'force-dynamic\'`，想確保「資料永遠最新」，代價是每一位讀者的每一次造訪，伺服器都要重新拿書單、重新畫，讀者也跟著等；書目一天才變一次，這些都是白做的工。只有內容真的依請求而不同的路由才需要動態。要讓靜態頁面每隔一段時間重新產生另有做法，不在這一課的範圍。' },
      ],
    },
    {
      id: 'fe11-stream', title: '串流：先送出頁框，慢的部分晚一點補上',
      blocks: [
        { type: 'p', text: '動態的路由在請求時才畫，畫面要等資料。下面的書頁要等兩份資料：書本身（書店的伺服器 0.5 秒回應），以及「你可能也喜歡」的推薦（推薦服務比較慢，要 1.5 秒）。如果所有資料都到齊才送出頁面，讀者點了連結之後要等上 2 秒才看到這一頁，即使書名早就拿到了。串流（streaming）讓伺服器把頁面分成幾塊，好了的先送：先送出頁框與已經畫好的內容，還在等資料的地方先放一個替代的畫面（fallback），資料到了再把真正的內容換上去。' },
        { type: 'p', text: 'App Router 有兩種寫法。第一種是在路由的資料夾放一個 `loading.tsx`：它包住同一段的 page，page 的資料還沒好時先顯示 `loading.tsx` 畫的內容，上面的 layout 照常顯示。第二種是 React 的 `<Suspense fallback={…}>`：把一個會等資料的 async Server Component 包起來，邊界外面的內容不必等它，邊界裡面先顯示 `fallback`。其實 `loading.tsx` 就是 Next.js 替整個 page 包上的一層 `<Suspense>`；自己寫 `<Suspense>` 可以只包住慢的那一塊。' },
        { type: 'p', text: '下面的書頁兩種都用了：app/books/[id]/loading.tsx 在書到之前顯示「正在載入書的資料…」；推薦區由 components/Recommendations.tsx 自己拿資料，外面包著 `<Suspense>`。從首頁點《潮汐的故事》，盯著畫面看；想再看一次，點頁首的「島嶼書店」回到首頁再點一次。' },
        { type: 'example', id: 'fe11-ex-stream' },
        { type: 'p', text: '時間軸是這樣：' },
        { type: 'table', head: ['時間', '畫面上', '為什麼'], rows: [
          ['0 秒', '頁首與「正在載入書的資料…」', 'layout 不必等資料；page 在等書，`loading.tsx` 先頂上'],
          ['0.5 秒', '書名與簡介；推薦區是「正在找你可能也喜歡的書…」', '書到了，page 畫好；`Recommendations` 這時才開始拿推薦，`<Suspense>` 先顯示 fallback'],
          ['2 秒', '兩本推薦的書', '推薦到了，換掉 fallback'],
        ] },
        { type: 'p', text: '如果把 `loading.tsx` 與 `<Suspense>` 都拿掉，點了連結之後，畫面停在首頁，到 2 秒才一次換成整個書頁。串流沒有讓資料變快，總時間一樣是 2 秒，但讀者在 0.5 秒就看到書名與簡介，主要內容早早畫出來，WEB14 的 LCP（最大內容繪製）也就有機會提早；慢的推薦不再擋住其他內容。串流處理的是請求時要等的資料：○ 與 ● 的頁面在建置時就把資料拿好了，請求時沒有要等的東西。' },
        { type: 'callout', tone: 'warning', title: 'Suspense 要包住真正在等資料的元件', text: '`<Suspense>` 只對在它裡面等待的元件有作用。常見的錯是在 page 開頭先寫 `const titles = await getRecommendations(id);`，再把畫推薦的 JSX 包進 `<Suspense>`：等待發生在 page 自己身上、在邊界的外面，page 要等推薦到了才交出 JSX，整頁照樣晚到，fallback 一次也不會出現。要把「拿資料」也搬進一個 async 元件（像 `Recommendations`），讓它在邊界裡面等。' },
      ],
    },
    {
      id: 'fe11-bundle', title: '減少送到瀏覽器的 JavaScript',
      blocks: [
        { type: 'p', text: '送到瀏覽器的每一行程式，讀者都要下載、解析、執行，Client Component 還要 hydrate 之後才按得動；在手機或慢的網路上，這些時間都看得出來。Server Components 讓很多程式根本不必送出。把這一課的做法整理成幾條：' },
        { type: 'list', items: [
          '資料取得留在伺服器：在 Server Component 裡 `await`，不要為了拿資料把頁面變成 Client Component、再用 Effect 去拿。',
          '重的格式化與計算留在伺服器：日期、價格、排序這類「把資料變成畫面」的工作，在 Server Component 做完，只送出結果。',
          'Client Component 保持小，放在葉子：`\'use client\'` 寫在真正需要 state、事件或瀏覽器 API 的元件上，不要寫在頁面或版面上。',
          '需要互動的外框，用 `children` 包住伺服器畫好的內容，不要讓它自己匯入那些內容。',
          '只在伺服器用的模組，不要被 Client Component 匯入：`next/headers` 被瀏覽器的模組圖匯入是建置錯誤；放著 API 金鑰或資料庫查詢的模組即使沒有報錯，也不該送到瀏覽器。Next.js 的文件介紹了 `server-only` 套件：在這種模組裡寫 `import \'server-only\'`，它被 Client Component 匯入時就會在建置時報錯（這一課的模型沒有這個套件）。',
        ] },
        { type: 'p', text: '回到第三節的範例親手比較：打開「動手改這個範例」，在 app/page.tsx 的第一行加上 `\'use client\';` 再執行。畫面和互動完全一樣，但「送到瀏覽器的模組」從 1 個變成 5 個：書頁、`Reviews`、書評資料與日期格式化全都送出，合計的位元組數也跟著變大。面板的大小是模型的量測（模組原始碼的位元組數）；真實的 bundle 還有 React 與 Next.js 自己的程式，而且經過編譯與壓縮。真實的專案可以用 Next.js 的 Bundle Analyzer（`next analyze`）看每個路由在瀏覽器與伺服器各有哪些模組、各有多大。' },
        { type: 'table', head: ['這段程式', '放在哪裡', '理由'], rows: [
          ['向伺服器或資料庫拿書單', 'Server Component', '靠近資料，程式不必送出，讀者也不必等瀏覽器再跑一趟'],
          ['把日期、價格寫成文字', 'Server Component', '只送出結果'],
          ['「放進購物車」的數量', 'Client Component', '要 state 與點擊事件'],
          ['讀 `localStorage` 裡的深色模式設定', 'Client Component', '瀏覽器的 API'],
          ['用 API 金鑰呼叫別的服務', 'Server Component', '金鑰不能出現在送到瀏覽器的程式裡'],
          ['可以收合、裡面是書評的區塊', '外框是 Client Component，書評是 Server Component', '只有開關需要 state，書評用 `children` 傳進去'],
        ] },
        { type: 'callout', tone: 'tip', title: '先從 Server Component 開始', text: '新寫一個元件時，先讓它是 Server Component；等它真的需要 state、事件或瀏覽器的 API，再把需要的那一小塊抽成 Client Component。這和 FE09「從區域開始，需要時才往上搬」是同一種想法：每一次移動都要有理由。' },
      ],
    },
  ],
  examples: [],
  exercises: [],
  quiz: [
    {
      id: 'fe11-q1', prompt: '島嶼書店的書頁由下面四個元件組成。在 App Router 裡，哪一個需要寫成 Client Component？',
      options: [
        '`BookInfo`：用 `await getBook(id)` 拿到書，畫出書名與簡介',
        '`ReviewList`：把伺服器的書評依日期排序、格式化後列出',
        '`FavoriteButton`：按一下，在「加入想讀」與「已加入想讀」之間切換',
        '`Footer`：顯示書店的地址與營業時間',
      ],
      answer: 2,
      explanation: '`FavoriteButton` 要記住按過沒有（state），還要回應點擊（事件處理函式），這兩件事都要在瀏覽器執行，所以它的模組要寫 `\'use client\'`。`BookInfo` 是 async 元件、在渲染時 `await` 資料，正是 Server Component 的工作；`ReviewList` 的排序與格式化在伺服器做完，只送出結果；`Footer` 是固定的內容。這三個留在伺服器，程式碼就不必送到瀏覽器。',
    },
    {
      id: 'fe11-q2', prompt: '`app/page.tsx` 沒有 `\'use client\'`，它匯入的 components/Counter.tsx 也沒有，而 `Counter` 裡用了 `useState`。這個模型（和 Next.js）會怎樣？',
      options: [
        '建置失敗：錯誤指出依賴 `useState` 的模組被匯入了 Server Component，要在這個檔案（或它的上層）標上 `"use client"`',
        'TypeScript 回報型別錯誤，因為 Server Component 的型別不允許 `useState`',
        '頁面照常顯示，只是按鈕按了沒有反應',
        '`Counter` 自動被當成 Client Component，什麼都不用改',
      ],
      answer: 0,
      explanation: '`app/` 裡沒有 `\'use client\'` 的模組都在 Server Component 的模組圖裡，`Counter` 被這樣的頁面匯入，也就成了 Server Component；`useState` 只能在 Client Component 使用，所以建置時就報錯，頁面什麼都不畫，錯誤訊息還告訴你要標上 `"use client"`。型別檢查看不出這種錯誤：TypeScript 不知道元件會在哪裡執行。框架不會猜你的意思、自動把它改成 Client Component，也不會默默畫出一個按不動的按鈕。',
    },
    {
      id: 'fe11-q3', prompt: '`app/page.tsx` 的第一行是 `\'use client\'`，它匯入 components/BookList.tsx，`BookList` 又匯入 lib/format.ts 與 components/LikeButton.tsx，只有 `LikeButton` 用了 state。哪些模組會送到瀏覽器？',
      options: [
        '只有 `LikeButton`，因為只有它用到 state',
        '只有 app/page.tsx，因為只有它寫了 `\'use client\'`',
        '全部都不送，頁面在伺服器先畫好了',
        'app/page.tsx、`BookList`、lib/format.ts 與 `LikeButton`：寫了指示的模組和它匯入的一切',
      ],
      answer: 3,
      explanation: '`\'use client\'` 畫的是模組圖的邊界：寫了它的模組，以及它直接或間接匯入的每一個模組，都屬於瀏覽器的模組圖，全部送出。只送 `LikeButton` 是把指示移到葉子之後才有的結果；指示也不是只作用在寫了它的那一個檔案；Client Component 即使在伺服器先畫成 HTML，程式碼仍然要送到瀏覽器才按得動。',
    },
    {
      id: 'fe11-q4', prompt: 'Server Component 的書頁寫了 `<AddToCart price={book.price} formatPrice={formatPrice} />`。`AddToCart` 是 Client Component，用 `formatPrice` 顯示隨點擊改變的小計。模型回報函式不能直接傳給 Client Component 的錯誤。最好的修法是？',
      options: [
        '在 app/page.tsx 加上 `\'use client\'`，讓兩邊都在瀏覽器',
        '`AddToCart` 自己 `import { formatPrice } from \'@/lib/format\'`，書頁只傳 `price`',
        '把 `formatPrice` 改寫成箭頭函式再傳',
        '用 `JSON.stringify(formatPrice)` 把函式轉成字串再傳',
      ],
      answer: 1,
      explanation: '小計隨點擊的次數在瀏覽器裡改變，格式化就要在瀏覽器執行：程式碼經由 `import` 跨過邊界，資料經由 props。`AddToCart` 自己匯入 `formatPrice`，書頁只傳可以序列化的數字。在頁面寫 `\'use client\'` 雖然能消掉錯誤，卻把整頁和它匯入的一切都送到瀏覽器；箭頭函式也是函式，一樣不能傳；`JSON.stringify` 一個函式得到的是 `undefined`，不是可以呼叫的程式。',
    },
    {
      id: 'fe11-q5', prompt: '島嶼書店有三種頁面：全部書目（每個人看到的一樣，一天更新一次）、每一本書的頁面（有哪些書在建置時就知道）、我的購物車（依讀者的 Cookie 而不同）。在沒有 Cache Components 的設定下，最合適的組合是？',
      options: [
        '三個都寫 `export const dynamic = \'force-dynamic\'`，資料永遠最新',
        '書目 ○ 靜態、書頁 ● SSG（`generateStaticParams`）、購物車 ƒ 動態（讀取 `cookies()`）',
        '書目 ƒ 動態、書頁 ○ 靜態、購物車 ● SSG',
        '三個都靜態，購物車再加上 `export const dynamic = \'force-static\'` 讓它更快',
      ],
      answer: 1,
      explanation: '對每個人都一樣的書目，在建置時產生一次就好（○）；書頁依資料有很多頁，而且有哪些書在建置時就知道，`generateStaticParams` 讓每一本在建置時各產生一頁（●）；購物車每位讀者不同，讀取 `cookies()` 讓它在每次請求時產生（ƒ）。全部 `force-dynamic` 讓每一次造訪都重新拿資料、重新畫，白白多了伺服器的工作與讀者的等待；書目做成動態、購物車做成 SSG 正好顛倒，購物車也沒有可以預先列出的參數；`force-static` 會讓 `cookies()` 回傳空的值，每位讀者看到同一台空的購物車。',
    },
    {
      id: 'fe11-q6', prompt: '「我的書評」頁面用 `(await cookies()).get(\'reader\')?.value ?? \'訪客\'` 取得讀者的名字。有人為了「讓網站快一點」，在檔案裡加上 `export const dynamic = \'force-static\'`。在沒有 Cache Components 的設定下會怎樣？',
      options: [
        '建置失敗，因為靜態的頁面不能呼叫 `cookies()`',
        '頁面照常依每位讀者的 Cookie 顯示名字，只是變快了',
        '`force-static` 被忽略：讀了 `cookies()` 的路由一定是 ƒ 動態',
        '路由在建置時產生，`cookies()` 回傳空的值，每一位讀者都看到「訪客」',
      ],
      answer: 3,
      explanation: '`force-static` 強制路由在建置時產生，並讓 `cookies()`、`headers()` 回傳空的值。建置時沒有讀者，名字落到預設的「訪客」，這一份畫面再送給每一個人。它不會讓建置失敗，也不會被忽略：反而是它蓋過了 `cookies()` 讓路由變成動態的效果，名字也就不可能依讀者而不同。讀者專屬的頁面要保持動態，拿掉這一行就好。',
    },
    {
      id: 'fe11-q7', prompt: '這個動態的書頁想讓書名先出現、推薦晚一點補上（`getBook` 很快，`getRecommendations` 要 1.5 秒），結果整頁一起晚 1.5 秒才出現，fallback 從來沒有顯示。原因是什麼？',
      code: { language: 'TypeScript', text: [
        'export default async function BookPage({ params }: { params: Promise<{ id: string }> }) {',
        '  const { id } = await params;',
        '  const book = await getBook(id);',
        '  const titles = await getRecommendations(id);',
        '  return (',
        '    <main>',
        '      <h1>{book.title}</h1>',
        '      <Suspense fallback={<p>正在找推薦…</p>}>',
        '        <RecList titles={titles} />',
        '      </Suspense>',
        '    </main>',
        '  );',
        '}',
      ].join('\n') },
      options: [
        '等推薦的 `await` 寫在頁面元件自己身上、在 `<Suspense>` 外面：頁面等推薦到了才交出 JSX，邊界裡已經沒有要等的東西',
        '`<Suspense>` 只能用在 Client Component 裡',
        '`fallback` 只能是字串，不能是 JSX',
        '動態的路由不能串流，要先改成 ● SSG',
      ],
      answer: 0,
      explanation: '`<Suspense>` 只對在它裡面等待的元件有作用。這裡的 `await getRecommendations(id)` 寫在頁面函式裡，頁面要等它完成才回傳任何 JSX，`RecList` 拿到的已經是現成的陣列，邊界沒有東西可等。把拿推薦的 `await` 搬進一個 async 元件、放在 `<Suspense>` 裡面，書名就能先送出。Server Component 也能用 `<Suspense>`（`loading.tsx` 背後就是它）；`fallback` 可以是任何 JSX；串流正是用在請求時才渲染的路由上，● SSG 的頁面在建置時就把資料拿好了。',
    },
    {
      id: 'fe11-q8', prompt: '書頁（Server Component）寫了 `<Collapsible><Reviews /></Collapsible>`。`Collapsible` 是寫了 `\'use client\'` 的元件；`Reviews` 沒有 `\'use client\'`，用 lib/format.ts 格式化日期。哪一個說法正確？',
      options: [
        '`Reviews` 放進了 Client Component 裡，所以它也變成 Client Component，程式碼送到瀏覽器',
        '這樣寫是錯的：Client Component 的 `children` 只能是文字',
        '`Reviews` 在伺服器上渲染，`Collapsible` 收到的是畫好的結果；`Reviews` 與 lib/format.ts 都不送到瀏覽器',
        '`Collapsible` 會在瀏覽器重新執行 `Reviews`，所以 lib/format.ts 要送出',
      ],
      answer: 2,
      explanation: '`Reviews` 寫在書頁的 JSX 裡，所以由書頁在伺服器上渲染，結果當作 `children` 交給 `Collapsible`。`Collapsible` 只是決定要不要顯示這段結果，從來沒有匯入、也拿不到 `Reviews` 的程式碼，所以「送到瀏覽器的模組」只有 `Collapsible`。只有被 Client Component 匯入的模組才會變成瀏覽器的，放在它裡面顯示並不會；`children` 可以是任何畫好的 JSX，不只是文字。',
    },
  ],
  webCode: { examples, exercises },
};
