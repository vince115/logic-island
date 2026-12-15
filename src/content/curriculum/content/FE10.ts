import type { WebExample, WebExercise, WebRoute, WebSetup } from '@/lib/webcode/lesson';
import type { LessonContent } from '../schema';

/*
 * FE10 Next.js App Router: routes and layouts (FE-4, engine stage W14: Next app pages run by this site's explicit model
 * of the App Router, not by Next.js). Why multi-page React needs a router, code splitting and data loading, and Next.js as
 * one framework that turns a file tree into routes; file-system routing (app/, page.tsx, nested folders, colocated files
 * that are not routes, a route group, private folders in the table, the @/ alias) with the model's build report; layouts
 * (children, the root layout's <html> and <body>, a nested section layout whose state survives Link navigation, Link
 * versus a plain <a>); dynamic routes (app/books/[id]/page.tsx, params as a Promise awaited in an async page, PageProps,
 * data from the pretend server with a whole URL); static params (generateStaticParams shown as ● SSG with its paths,
 * dynamicParams = false); and not-found handling (notFound() and the nearest not-found.tsx, the root one for unknown
 * URLs, 404 against 200, and the status a dynamic URL has only after a visit). The running product is 島嶼書店.
 *
 * Every Next.js claim follows the installed docs in node_modules/next/dist/docs/01-app/ (project structure, layouts and
 * pages, linking and navigating, dynamic routes, page, layout, route groups, generateStaticParams, dynamicParams,
 * notFound, not-found, loading's status codes, building's route table, caching's note on create-next-app). The model
 * follows the configuration without Cache Components, which is this project's (said once in the text). Every compiler
 * message quoted was confirmed by running it; every model behaviour a page or a check relies on was probed first.
 * Out of scope (FE10): Server Actions, route handlers, middleware or proxy, redirect and error/template files beyond one
 * sentence, useSearchParams, ISR, Cache Components, deployment; Server and Client Components are FE11's.
 */

/** A module as it appears in the editor. The modules' own code never uses template literals. */
const code = (text: TemplateStringsArray) => text.raw[0].replace(/^\n/, '').replace(/\n$/, '');

const CSS = code`
body {
  font-family: sans-serif;
  margin: 12px;
  line-height: 1.5;
}
aside {
  border: 1px solid #c9d3e0;
  border-radius: 8px;
  padding: 4px 12px;
  margin: 8px 0;
}
ul {
  padding-left: 20px;
}`;

/** The root layout: the document, the shop's name as the tab title, and the site's links. */
const rootLayout = (links: [string, string][], extra?: string) => [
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
  '          <nav id="site">',
  '            ' + links.map(([href, text]) => `<Link href="${href}">${text}</Link>`).join('｜'),
  '          </nav>',
  ...(extra ? ['          ' + extra] : []),
  '        </header>',
  '        <main>{children}</main>',
  '      </body>',
  '    </html>',
  '  );',
  '}',
].join('\n');
/** A page that only shows its title. */
const titlePage = (name: string, title: string) => `export default function ${name}() {\n  return <h1>${title}</h1>;\n}`;

interface ShopBook { id: string; title: string; price: number }
const THREE: ShopBook[] = [
  { id: '1', title: '潮汐的故事', price: 320 },
  { id: '2', title: '島嶼植物圖鑑', price: 480 },
  { id: '3', title: '星空觀察手冊', price: 360 },
];
/** lib/books.ts with the books in the module (examples 1, exercise 3). */
const localBooks = (books: ShopBook[]) => [
  'export interface Book {',
  '  id: string;',
  '  title: string;',
  '  price: number;',
  '}',
  '',
  'export const BOOKS: Book[] = [',
  ...books.map(b => `  { id: '${b.id}', title: '${b.title}', price: ${b.price} },`),
  '];',
  '',
  'export function getBook(id: string): Book | undefined {',
  '  return BOOKS.find(book => book.id === id);',
  '}',
].join('\n');
/** lib/books.ts that asks the pretend server, with a whole URL (examples 3–5, exercise 4). */
const SERVER_BOOKS = code`
export interface Book {
  id: string;
  title: string;
  price: number;
}

// 伺服器上的程式沒有「目前的網址」可以接，要寫完整的網址
const API = 'https://library.example/api/books';

export async function getBooks(): Promise<Book[]> {
  const res = await fetch(API);
  return res.json();
}

export async function getBook(id: string): Promise<Book | undefined> {
  const res = await fetch(API + '/' + id);
  return res.ok ? res.json() : undefined;
}`;
/** The pretend server's routes for a list of books: the list, and each book by its id (any other id answers 404). */
const bookRoutes = (books: ShopBook[]): WebRoute[] => [
  { path: '/api/books', body: books },
  ...books.map(b => ({ path: `/api/books/${b.id}`, body: b })),
];
const SERVER: WebSetup = { api: bookRoutes(THREE) };
/** app/books/page.tsx: the list of books from the server, each a Link to its page. */
const BOOK_LIST = code`
import Link from 'next/link';
import { getBooks } from '@/lib/books';

export default async function BooksPage() {
  const books = await getBooks();
  return (
    <>
      <h1>全部的書</h1>
      <ul id="list">
        {books.map(book => (
          <li key={book.id}>
            <Link href={'/books/' + book.id}>{book.title}</Link>
          </li>
        ))}
      </ul>
    </>
  );
}`;
const BOOKS_ROOT = rootLayout([['/', '首頁'], ['/books', '書目']]);
const HOME = titlePage('HomePage', '島嶼書店');

// ---- examples -------------------------------------------------------------------------------------------------------

const TREE_BOOKS_PAGE = code`
import { BookShelf } from './BookShelf';

export default function BooksPage() {
  return (
    <>
      <h1>全部的書</h1>
      <BookShelf />
    </>
  );
}`;
const TREE_SHELF = code`
import { BOOKS } from '@/lib/books';

// 和 page.tsx 放在同一個資料夾，但檔名不是 page：它不是路由
export function BookShelf() {
  return (
    <ul>
      {BOOKS.map(book => <li key={book.id}>{book.title}</li>)}
    </ul>
  );
}`;

const SECTION_LAYOUT = code`
import Link from 'next/link';

export default function BooksLayout({ children }: { children: React.ReactNode }) {
  return (
    <>
      <aside>
        <nav id="categories">
          <Link href="/books">全部</Link>｜<Link href="/books/novels">小說</Link>｜<Link href="/books/travel">旅行</Link>
        </nav>
        <label>
          購書筆記 <input id="note" size={16} />
        </label>
      </aside>
      {children}
    </>
  );
}`;

const DYNAMIC_PAGE = code`
import { getBook } from '@/lib/books';

export default async function BookPage({ params }: PageProps<'/books/[id]'>) {
  const { id } = await params;
  const book = await getBook(id);
  if (!book) return <p>沒有編號 {id} 的書。</p>;
  return (
    <article>
      <h1>{book.title}</h1>
      <p>編號 {id}，定價 NT$ {book.price}</p>
    </article>
  );
}`;
const PARAMS_PROBE = "export default async function Page({ params }: PageProps<'/books/[id]'>) {\n  return <h1>{params.id}</h1>;\n}";

const SSG_PAGE = code`
import { getBook, getBooks } from '@/lib/books';

// 沒有列在 generateStaticParams 的編號：404
export const dynamicParams = false;

export async function generateStaticParams() {
  const books = await getBooks();
  return books.map(book => ({ id: book.id }));
}

export default async function BookPage({ params }: PageProps<'/books/[id]'>) {
  const { id } = await params;
  const book = await getBook(id);
  if (!book) return <p>沒有編號 {id} 的書。</p>;
  return (
    <article>
      <h1>{book.title}</h1>
      <p>編號 {id}，定價 NT$ {book.price}</p>
    </article>
  );
}`;

const ROOT_NOT_FOUND = code`
import Link from 'next/link';

export default function NotFound() {
  return (
    <>
      <h2>這個網址沒有頁面</h2>
      <Link href="/">回首頁</Link>
    </>
  );
}`;
const SHELF_LAYOUT = code`
export default function BooksLayout({ children }: { children: React.ReactNode }) {
  return (
    <section>
      <p id="shelf">島嶼書店的書架</p>
      {children}
    </section>
  );
}`;
/** W14b: the books layout with a note field: what a client-side navigation keeps and a full page load loses. */
const SHELF_NOTE_LAYOUT = code`
export default function BooksLayout({ children }: { children: React.ReactNode }) {
  return (
    <section>
      <p id="shelf">島嶼書店的書架</p>
      <input id="note" aria-label="購書筆記" />
      {children}
    </section>
  );
}`;
const NOT_FOUND_PAGE = code`
import { notFound } from 'next/navigation';
import { getBook } from '@/lib/books';

export default async function BookPage({ params }: PageProps<'/books/[id]'>) {
  const { id } = await params;
  const book = await getBook(id);
  if (!book) notFound();
  return (
    <article>
      <h1>{book.title}</h1>
      <p>定價 NT$ {book.price}</p>
    </article>
  );
}`;
const BOOK_NOT_FOUND = code`
import Link from 'next/link';

export default function BookNotFound() {
  return (
    <>
      <h2>找不到這本書</h2>
      <Link href="/books">看看其他的書</Link>
    </>
  );
}`;

const examples: WebExample[] = [
  {
    id: 'fe10-ex-tree', title: '一棵檔案樹，五個網址',
    description: '島嶼書店的 `app/` 資料夾：首頁、關於我們、書目、本週新書，以及放在路由群組 `(shop)` 裡的購物車。`app/books/BookShelf.tsx` 是書目頁用的元件，和 `page.tsx` 放在同一個資料夾；`lib/books.ts` 是書的資料，用 `@/` 匯入。',
    files: { html: '', css: CSS, modules: {
      'app/layout.tsx': rootLayout([['/', '首頁'], ['/about', '關於我們'], ['/books', '書目'], ['/books/new', '新書'], ['/cart', '購物車']]),
      'app/page.tsx': HOME,
      'app/about/page.tsx': titlePage('AboutPage', '關於我們'),
      'app/books/page.tsx': TREE_BOOKS_PAGE,
      'app/books/BookShelf.tsx': TREE_SHELF,
      'app/books/new/page.tsx': titlePage('NewBooksPage', '本週新書'),
      'app/(shop)/cart/page.tsx': titlePage('CartPage', '購物車'),
      'lib/books.ts': localBooks(THREE),
    } },
    observe: [
      { check: 'route', path: '/books/new', kind: 'static', label: '巢狀的資料夾 `app/books/new` 裡有 `page.tsx`：`/books/new` 是一個路由（○ Static）' },
      { check: 'route', path: '/books/BookShelf', status: 404, label: '`BookShelf.tsx` 不是路由：網址 `/books/BookShelf` 沒有頁面，回應 404' },
      { do: 'navigate', path: '/cart' },
      { check: 'text', selector: 'h1', text: '購物車', label: '`(shop)` 是路由群組，不出現在網址裡：`app/(shop)/cart/page.tsx` 的網址是 `/cart`' },
      { check: 'route', path: '/shop/cart', status: 404, label: '網址 `/shop/cart` 沒有頁面（404）' },
      { do: 'navigate', path: '/books' },
      { check: 'count', selector: 'main li', count: 3, label: '`/books` 用同一個資料夾的 `BookShelf` 列出三本書' },
    ],
  },
  {
    id: 'fe10-ex-layouts', title: '書目區的版面：換頁之後還在',
    description: '`app/books/layout.tsx` 是書目區的版面：一個分類導覽（三個 `Link`）和一個「購書筆記」欄位，包住 `/books`、`/books/novels` 與 `/books/travel` 三頁。根 layout 有整個網站的導覽。預覽從 `/books` 開始。',
    files: { html: '', css: CSS, modules: {
      'app/layout.tsx': rootLayout([['/', '首頁'], ['/books', '書目'], ['/about', '關於我們']]),
      'app/page.tsx': HOME,
      'app/about/page.tsx': titlePage('AboutPage', '關於我們'),
      'app/books/layout.tsx': SECTION_LAYOUT,
      'app/books/page.tsx': titlePage('AllBooksPage', '全部的書'),
      'app/books/novels/page.tsx': titlePage('NovelsPage', '小說'),
      'app/books/travel/page.tsx': titlePage('TravelPage', '旅行'),
    } },
    setup: { url: '/books' },
    observe: [
      { do: 'input', selector: '#note', value: '送給小安的生日禮物' },
      { do: 'click', selector: '#categories a[href="/books/novels"]' },
      { check: 'text', selector: 'h1', text: '小說', label: '點分類導覽的「小說」：頁面的部分換成 `/books/novels`' },
      { check: 'value', selector: '#note', value: '送給小安的生日禮物', label: '書目區的 layout 沒有重新渲染：筆記欄裡的字還在' },
      { do: 'click', selector: '#site a[href="/about"]' },
      { check: 'count', selector: '#note', count: 0, label: '前往 `/about`：它不在 `app/books` 底下，書目區的 layout 不見了' },
      { do: 'click', selector: '#site a[href="/books"]' },
      { check: 'text', selector: 'h1', text: '全部的書', label: '再回到 `/books`' },
      { check: 'value', selector: '#note', value: '', label: '書目區的 layout 重新掛載，筆記欄是空的' },
    ],
  },
  {
    id: 'fe10-ex-dynamic', title: '一個 [id] 資料夾，每一本書的頁面',
    description: '`app/books/[id]/page.tsx` 負責每一本書的頁面：它從 `params` 取出編號，再用 `lib/books.ts` 的 `getBook` 向模擬伺服器要那本書（完整的網址 `https://library.example/api/books/編號`，伺服器 100 毫秒後回答）。書目頁 `/books` 列出每本書的連結。預覽從 `/books` 開始。',
    files: { html: '', css: CSS, modules: {
      'app/layout.tsx': BOOKS_ROOT,
      'app/page.tsx': HOME,
      'app/books/page.tsx': BOOK_LIST,
      'app/books/[id]/page.tsx': DYNAMIC_PAGE,
      'lib/books.ts': SERVER_BOOKS,
    } },
    setup: { ...SERVER, url: '/books' },
    observe: [
      { do: 'click', selector: '#list a[href="/books/2"]' },
      { check: 'text', selector: 'h1', text: '全部的書', label: '點「島嶼植物圖鑑」：頁面要在請求時才產生，伺服器拿到資料之前，畫面還是書目' },
      { do: 'wait', ms: 100 },
      { check: 'text', selector: 'h1', text: '島嶼植物圖鑑', label: '100 毫秒後資料回來，`/books/2` 的頁面出現：`params` 取出的 `id` 是 `\'2\'`' },
      { check: 'request', path: '/api/books/2', label: '伺服器在請求時向 `/api/books/2` 要了這本書' },
      { check: 'route', path: '/books/[id]', kind: 'dynamic', label: '建置報告：`/books/[id]` 是 ƒ Dynamic（沒有 `generateStaticParams`）' },
      { check: 'types', rejects: PARAMS_PROBE, code: 2339, label: '不 `await` 就讀 `params.id`：`params` 是 Promise，編譯器回報 TS2339' },
    ],
  },
  {
    id: 'fe10-ex-ssg', title: '建置時先做好三本書的頁面',
    description: '和上一頁同一家書店，`app/books/[id]/page.tsx` 多了兩樣東西：`generateStaticParams` 向伺服器要書單，回傳每一本書的 `{ id }`；`dynamicParams = false` 讓沒有列出的編號一律 404。這個網站沒有任何 `not-found.tsx`。',
    files: { html: '', css: CSS, modules: {
      'app/layout.tsx': BOOKS_ROOT,
      'app/page.tsx': HOME,
      'app/books/page.tsx': BOOK_LIST,
      'app/books/[id]/page.tsx': SSG_PAGE,
      'lib/books.ts': SERVER_BOOKS,
    } },
    setup: SERVER,
    observe: [
      { check: 'route', path: '/books/[id]', kind: 'ssg', params: ['/books/1', '/books/2', '/books/3'], label: '建置報告：`/books/[id]` 是 ● SSG，建置時產生了 `/books/1`、`/books/2`、`/books/3`' },
      { do: 'navigate', path: '/books/2' },
      { check: 'text', selector: 'h1', text: '島嶼植物圖鑑', label: '前往 `/books/2`：頁面立刻出現，不必等伺服器' },
      { check: 'request', path: '/api/books/2', count: 0, label: '這次造訪沒有發出請求：資料在建置時就拿到了' },
      { do: 'navigate', path: '/books/9' },
      { check: 'route', path: '/books/9', status: 404, label: '沒有列出的 `/books/9`：`dynamicParams = false`，回應 404' },
      { check: 'text', selector: 'h1', text: '404', label: '沒有 `not-found.tsx`：顯示 Next.js 預設的 404 畫面' },
    ],
  },
  {
    id: 'fe10-ex-not-found', title: 'notFound() 與最近的 not-found.tsx',
    description: '書目區有自己的 layout（書架的標題 `#shelf`）。`app/books/[id]/page.tsx` 查不到書時呼叫 `notFound()`；`app/books/[id]/not-found.tsx` 是這一段的「找不到」畫面，`app/not-found.tsx` 是整個網站的。模擬伺服器只有編號 1 到 3 的書。',
    files: { html: '', css: CSS, modules: {
      'app/layout.tsx': BOOKS_ROOT,
      'app/page.tsx': HOME,
      'app/not-found.tsx': ROOT_NOT_FOUND,
      'app/books/layout.tsx': SHELF_LAYOUT,
      'app/books/page.tsx': BOOK_LIST,
      'app/books/[id]/page.tsx': NOT_FOUND_PAGE,
      'app/books/[id]/not-found.tsx': BOOK_NOT_FOUND,
      'lib/books.ts': SERVER_BOOKS,
    } },
    setup: SERVER,
    observe: [
      { do: 'navigate', path: '/books/9' },
      { do: 'wait', ms: 100 },
      { check: 'text', selector: 'h2', text: '找不到這本書', label: '伺服器沒有 9 號書，頁面呼叫 `notFound()`：顯示最近的 `app/books/[id]/not-found.tsx`' },
      { check: 'count', selector: '#shelf', count: 1, label: '它在書目區的 layout 裡面：書架的標題還在' },
      { check: 'route', path: '/books/9', status: 404, label: '`/books/9` 的回應是 404' },
      { do: 'navigate', path: '/abuot' },
      { check: 'text', selector: 'h2', text: '這個網址沒有頁面', label: '打錯字的 `/abuot` 沒有任何路由符合：顯示根目錄的 `app/not-found.tsx`' },
      { check: 'route', path: '/abuot', status: 404, label: '`/abuot` 的回應也是 404' },
    ],
  },
];

// ---- exercises ------------------------------------------------------------------------------------------------------

// Exercise 1: the file tree.
const TREE_ROOT = rootLayout([['/', '首頁'], ['/about', '關於我們'], ['/books', '書目']], '<input id="search" type="search" aria-label="搜尋全站" />');
const STUB = titlePage('Page', '新頁面');
const STUB_LAYOUT = code`
export default function BooksLayout({ children }: { children: React.ReactNode }) {
  return <section>{children}</section>;
}`;
const SHELF_NAV_LAYOUT = code`
import Link from 'next/link';

export default function BooksLayout({ children }: { children: React.ReactNode }) {
  return (
    <section>
      <nav id="shelf">
        <Link href="/books">全部</Link>｜<Link href="/books/new">新書</Link>
      </nav>
      {children}
    </section>
  );
}`;
const treeFiles = (files: { about?: string; books?: string; fresh?: string; layout?: string }) => ({ modules: {
  'app/about/page.tsx': files.about ?? titlePage('AboutPage', '關於我們'),
  'app/books/layout.tsx': files.layout ?? SHELF_NAV_LAYOUT,
  'app/books/page.tsx': files.books ?? titlePage('BooksPage', '全部的書'),
  'app/books/new/page.tsx': files.fresh ?? titlePage('NewBooksPage', '本週新書'),
} });

// Exercise 2: the shop's layout.
interface Category { slug: string; name: string }
const categoriesModule = (list: Category[]) => [
  'export interface Category {',
  '  slug: string;',
  '  name: string;',
  '}',
  '',
  'export const CATEGORIES: Category[] = [',
  ...list.map(c => `  { slug: '${c.slug}', name: '${c.name}' },`),
  '];',
  '',
  'export function getCategory(slug: string): Category | undefined {',
  '  return CATEGORIES.find(c => c.slug === slug);',
  '}',
].join('\n');
const SHOP_ASIDE = (link: (href: string, text: string) => string) => [
  '      <aside>',
  '        <input id="search" type="search" aria-label="搜尋書名" />',
  '        <ul id="categories">',
  '          {CATEGORIES.map(c => (',
  `            <li key={c.slug}>${link("'/shop/' + c.slug", 'c.name')}</li>`,
  '          ))}',
  '        </ul>',
  '      </aside>',
];
const LINK = (href: string, text: string) => `<Link href={${href}}>{${text}}</Link>`;
const ANCHOR = (href: string, text: string) => `<a href={${href}}>{${text}}</a>`;
const shopLayout = (aside: string[] | null, link = true) => [
  ...(aside && link ? ["import Link from 'next/link';"] : []),
  ...(aside ? ["import { CATEGORIES } from '@/lib/categories';", ''] : []),
  'export default function ShopLayout({ children }: { children: React.ReactNode }) {',
  '  return (',
  '    <div>',
  ...(aside ?? []),
  '      {children}',
  '    </div>',
  '  );',
  '}',
].join('\n');
const categoryPage = (aside: string[] | null, link = false) => [
  ...(aside && link ? ["import Link from 'next/link';"] : []),
  `import { ${aside ? 'CATEGORIES, getCategory' : 'getCategory'} } from '@/lib/categories';`,
  '',
  "export default async function CategoryPage({ params }: PageProps<'/shop/[category]'>) {",
  '  const { category } = await params;',
  '  const current = getCategory(category);',
  ...(aside ? [
    '  return (',
    '    <div>',
    ...aside,
    "      <h1>{current ? current.name : '沒有這個分類'}</h1>",
    '    </div>',
    '  );',
  ] : ["  return <h1>{current ? current.name : '沒有這個分類'}</h1>;"]),
  '}',
].join('\n');
const SHOP_ROOT = rootLayout([['/', '首頁'], ['/shop/novels', '逛分類']]);
const shopFiles = (layout: string, page: string) => ({ modules: { 'app/shop/layout.tsx': layout, 'app/shop/[category]/page.tsx': page } });

// Exercise 3: static params.
const SSG_TAIL = [
  '  const book = getBook(id);',
  '  if (!book) return <p>沒有這本書。</p>;',
  '  return (',
  '    <article>',
  '      <h1>{book.title}</h1>',
  '      <p className="price">定價 NT$ {book.price}</p>',
  '    </article>',
  '  );',
  '}',
];
const ssgPage = (head: string[], signature: string, first: string[] = ['  const { id } = await params;']) => [
  ...head,
  signature,
  ...first,
  ...SSG_TAIL,
].join('\n');
const SSG_LIST = ['export function generateStaticParams() {', '  return BOOKS.map(book => ({ id: book.id }));', '}', ''];
const SSG_HEAD = ["import { BOOKS, getBook } from '@/lib/books';", '', 'export const dynamicParams = false;', '', ...SSG_LIST];
const SSG_SIGNATURE = "export default async function BookPage({ params }: PageProps<'/books/[id]'>) {";
const SSG_ROOT_NOT_FOUND = titlePage('NotFound', '這個網址沒有頁面').replace('<h1>', '<h2 id="missing">').replace('</h1>', '</h2>');
/** app/books/page.tsx of exercise 3: the books of lib/books.ts, each a Link to its page. */
const LOCAL_LIST = code`
import Link from 'next/link';
import { BOOKS } from '@/lib/books';

export default function BooksPage() {
  return (
    <>
      <h1>全部的書</h1>
      <ul id="list">
        {BOOKS.map(book => (
          <li key={book.id}>
            <Link href={'/books/' + book.id}>{book.title}</Link>
          </li>
        ))}
      </ul>
    </>
  );
}`;
const SIX: ShopBook[] = [
  { id: '4', title: '海風', price: 250 },
  { id: '7', title: '燈塔', price: 300 },
  { id: '12', title: '海鳥觀察手冊', price: 420 },
  { id: '15', title: '島嶼小吃地圖', price: 280 },
];

// Exercise 4: notFound() and the books section's not-found.
const NF_STARTER_PAGE = code`
import { getBook } from '@/lib/books';

export default async function BookPage({ params }: PageProps<'/books/[id]'>) {
  const { id } = await params;
  const book = await getBook(id);
  return (
    <article>
      <h1>{book?.title}</h1>
      <p className="price">定價 NT$ {book?.price}</p>
    </article>
  );
}`;
const NF_PAGE = code`
import { notFound } from 'next/navigation';
import { getBook } from '@/lib/books';

export default async function BookPage({ params }: PageProps<'/books/[id]'>) {
  const { id } = await params;
  const book = await getBook(id);
  if (!book) notFound();
  return (
    <article>
      <h1>{book.title}</h1>
      <p className="price">定價 NT$ {book.price}</p>
    </article>
  );
}`;
const NF_RETURN_PAGE = code`
import Link from 'next/link';
import { getBook } from '@/lib/books';

export default async function BookPage({ params }: PageProps<'/books/[id]'>) {
  const { id } = await params;
  const book = await getBook(id);
  if (!book) {
    return (
      <>
        <h2>找不到這本書</h2>
        <Link href="/books" id="back">回到書目</Link>
      </>
    );
  }
  return (
    <article>
      <h1>{book.title}</h1>
      <p className="price">定價 NT$ {book.price}</p>
    </article>
  );
}`;
const NF_STARTER = code`
export default function BookNotFound() {
  return <h2>找不到這本書</h2>;
}`;
const NF_SOLUTION = code`
import Link from 'next/link';

export default function BookNotFound() {
  return (
    <>
      <h2>找不到這本書</h2>
      <Link href="/books" id="back">回到書目</Link>
    </>
  );
}`;
const NF_ANCHOR = code`
export default function BookNotFound() {
  return (
    <>
      <h2>找不到這本書</h2>
      <a href="/books" id="back">回到書目</a>
    </>
  );
}`;
const OTHER_SHELF: ShopBook[] = [
  { id: '5', title: '海風', price: 250 },
  { id: '9', title: '燈塔', price: 300 },
];
const nfFiles = (page: string, notFoundFile: string) => ({ modules: { 'app/books/[id]/page.tsx': page, 'app/books/not-found.tsx': notFoundFile } });

const exercises: WebExercise[] = [
  {
    id: 'fe10-x-tree', title: '依網址填好檔案樹',
    statement: '`app/layout.tsx` 與 `app/page.tsx` 不能改。島嶼書店要有四個網址，每一頁唯一的 `h1` 是它的標題：`/` 是「島嶼書店」（已經完成）、`/about` 是「關於我們」、`/books` 是「全部的書」、`/books/new` 是「本週新書」。檔案樹已經建好，但三個頁面現在都只顯示「新頁面」：請找出每個 `page.tsx` 對應哪個網址，寫上正確的標題。另外，書目區的兩頁 `/books` 與 `/books/new` 的標題上方都要有書目區的導覽 `<nav id="shelf">`，裡面有兩個 `Link`：「全部」連到 `/books`，「新書」連到 `/books/new`。這個導覽是書目區兩頁共用的，想一想它該寫在哪個檔案。網站頂端有一個搜尋欄（在不能改的根 layout 裡）。檢查會確認：`/books/new` 是一個路由、三個網址的標題，以及兩頁都有書目區的導覽；它會在 `/books` 的搜尋欄打字，再點導覽的「新書」前往 `/books/new`，確認搜尋欄的字還在，所以導覽的連結要用 `Link`。',
    hints: [
      '網址的每一段是一個資料夾，`page.tsx` 是那個資料夾的頁面：`app/about/page.tsx` 對應 `/about`，`app/books/new/page.tsx` 對應 `/books/new`。',
      '兩頁共用的導覽放在它們共同的資料夾 `app/books` 的 `layout.tsx`：兩個頁面都會成為這個 layout 的 `children`。',
      '在 `app/books/layout.tsx` 加上 `import Link from \'next/link\';`，回傳 `<section><nav id="shelf"><Link href="/books">全部</Link>｜<Link href="/books/new">新書</Link></nav>{children}</section>`。',
    ],
    explanation: '在 App Router 裡，資料夾對應網址的一段，資料夾裡的 `page.tsx` 讓那個網址公開：`app/about/page.tsx` 是 `/about`，`app/books/page.tsx` 是 `/books`，`app/books/new/page.tsx` 是 `/books/new`。`app/books/layout.tsx` 包住 `app/books` 這一段與它底下的每一個路由，所以導覽寫在這裡，`/books` 與 `/books/new` 都看得到，`/` 與 `/about` 則沒有。layout 一定要把 `{children}` 放進回傳的畫面，頁面才有地方出現。導覽的連結用 `Link`，換頁時根 layout 不重新產生，搜尋欄的字留著；寫成普通的 `<a>` 會整頁重新載入，字就不見了。用 `<ul>` 排連結，或在 layout.tsx 裡把導覽寫成另一個小元件再放進 layout，都一樣正確。',
    fixed: { html: '', css: CSS, modules: { 'app/layout.tsx': TREE_ROOT, 'app/page.tsx': HOME } },
    starter: { modules: { 'app/about/page.tsx': STUB, 'app/books/layout.tsx': STUB_LAYOUT, 'app/books/page.tsx': STUB, 'app/books/new/page.tsx': STUB } },
    solution: treeFiles({}),
    steps: [
      { check: 'route', path: '/books/new', kind: 'static', label: '`/books/new` 是一個路由（○ Static）' },
      { do: 'navigate', path: '/about' },
      { check: 'text', selector: 'h1', text: '關於我們', label: '`/about` 的標題是「關於我們」' },
      { do: 'navigate', path: '/books' },
      { check: 'text', selector: 'h1', text: '全部的書', label: '`/books` 的標題是「全部的書」' },
      { do: 'input', selector: '#search', value: '海' },
      { do: 'click', selector: '#shelf a[href="/books/new"]' },
      { check: 'text', selector: 'h1', text: '本週新書', label: '點導覽的「新書」前往 `/books/new`，標題是「本週新書」' },
      { check: 'count', selector: '#shelf a', count: 2, label: '`/books/new` 也有書目區的導覽，裡面有兩個連結' },
      { check: 'value', selector: '#search', value: '海', label: '換頁之後，網站頂端搜尋欄裡的「海」還在（導覽用的是 `Link`）' },
    ],
    mistakes: [
      {
        files: treeFiles({ layout: STUB_LAYOUT, books: code`
import Link from 'next/link';

export default function BooksPage() {
  return (
    <>
      <nav id="shelf">
        <Link href="/books">全部</Link>｜<Link href="/books/new">新書</Link>
      </nav>
      <h1>全部的書</h1>
    </>
  );
}` }),
        why: '導覽寫在 `app/books/page.tsx` 裡：它只是 `/books` 這一頁自己的內容，`/books/new` 用的是另一個 page，那裡就沒有導覽。好幾頁共用的部分，要放在它們共同資料夾的 `layout.tsx`。',
      },
      {
        files: treeFiles({ layout: code`
import Link from 'next/link';

export default function BooksLayout({ children }: { children: React.ReactNode }) {
  return (
    <nav id="shelf">
      <Link href="/books">全部</Link>｜<Link href="/books/new">新書</Link>
    </nav>
  );
}` }),
        why: 'layout 畫了導覽，卻沒有把 `{children}` 放進去：頁面就是 layout 的 `children`，沒放進回傳的畫面，`/books` 與 `/books/new` 都只剩導覽，看不到標題。',
      },
    ],
  },
  {
    id: 'fe10-x-search', title: '切換分類時，搜尋欄的字留著',
    statement: '`app/layout.tsx`、`app/page.tsx` 與 `lib/categories.ts` 不能改。商店的每個分類是一個網址 `/shop/分類代號`，由 `app/shop/[category]/page.tsx` 顯示分類名稱的 `h1`；分類清單 `CATEGORIES` 在 `lib/categories.ts`。現在搜尋欄 `#search` 和分類清單 `#categories` 都寫在分類頁裡，而且分類連結是普通的 `<a>`：在搜尋欄打了字再換分類，字就不見了。請把搜尋欄與分類清單搬到商店的 layout `app/shop/layout.tsx`，放在頁面上方，每個分類一個 `Link`，文字是分類名稱，`href` 寫成 `/shop/分類代號`（例如 `/shop/travel`）；分類頁只留下 `h1`。`#search` 與 `#categories` 的 `id`、清單用 `ul` 與 `li` 都保持原樣，整頁只能有一個 `#search`。檢查從 `/shop/novels` 開始：在搜尋欄打字，依序點兩個分類，每次都確認標題換了、搜尋欄的字還在。另一個頁面會用其他的分類再檢查一次。',
    hints: [
      '換頁時，兩個網址共用的 layout 不會重新渲染；`[category]` 那一段的值變了，就是另一頁，裡面的東西全部重新產生。要留住的東西該放在哪個檔案？',
      '把 `<aside>`（搜尋欄與分類清單）整段搬到 `app/shop/layout.tsx`，放在 `{children}` 前面，並在 layout 匯入 `CATEGORIES`；分類頁只回傳 `h1`。',
      '分類連結改用 `import Link from \'next/link\';` 的 `<Link href={\'/shop/\' + c.slug}>{c.name}</Link>`；普通的 `<a>` 會讓瀏覽器整頁重新載入。',
    ],
    explanation: '`/shop/novels` 與 `/shop/travel` 共用 `app/layout.tsx` 與 `app/shop/layout.tsx`。用 `Link` 換分類是用戶端導覽：共用的 layout 不重新渲染，裡面的搜尋欄是同一個元素，打的字留著；只有 `[category]` 這一段換成新的頁面。搜尋欄若留在分類頁裡，換分類時它跟著整頁重新產生，字就沒了。分類連結從 `CATEGORIES` 產生，換了一份分類資料也會跟著改變。把 `<aside>` 寫成同一個檔案裡的另一個小元件、再放進 layout，或把搜尋欄放在分類清單後面，只要 `#search`、`#categories` 與 `Link` 都在 layout 裡，都一樣正確。',
    fixed: { html: '', css: CSS, modules: {
      'app/layout.tsx': SHOP_ROOT,
      'app/page.tsx': HOME,
      'lib/categories.ts': categoriesModule([{ slug: 'novels', name: '小說' }, { slug: 'picture-books', name: '繪本' }, { slug: 'travel', name: '旅行' }]),
    } },
    starter: shopFiles(shopLayout(null), categoryPage(SHOP_ASIDE(ANCHOR))),
    solution: shopFiles(shopLayout(SHOP_ASIDE(LINK)), categoryPage(null)),
    setup: { url: '/shop/novels' },
    steps: [
      { do: 'input', selector: '#search', value: '海' },
      { do: 'click', selector: '#categories a[href="/shop/travel"]' },
      { check: 'text', selector: 'h1', text: '旅行', label: '點「旅行」：頁面的部分換成 `/shop/travel`，標題是「旅行」' },
      { check: 'value', selector: '#search', value: '海', label: '換了分類，搜尋欄裡的「海」還在' },
      { do: 'click', selector: '#categories a[href="/shop/picture-books"]' },
      { check: 'text', selector: 'h1', text: '繪本', label: '再點「繪本」：標題是「繪本」' },
      { check: 'value', selector: '#search', value: '海', label: '搜尋欄裡的字仍然留著' },
      { check: 'count', selector: '#search', count: 1, label: '整頁只有一個搜尋欄' },
      { check: 'count', selector: '#categories li', count: 3, label: '分類清單有三個分類' },
    ],
    variants: [{
      title: '其他的分類',
      fixed: { modules: { 'lib/categories.ts': categoriesModule([{ slug: 'poetry', name: '詩集' }, { slug: 'science', name: '科普' }, { slug: 'cooking', name: '料理' }, { slug: 'comics', name: '漫畫' }]) } },
      setup: { url: '/shop/poetry' },
      steps: [
        { do: 'input', selector: '#search', value: '貓' },
        { do: 'click', selector: '#categories a[href="/shop/cooking"]' },
        { check: 'text', selector: 'h1', text: '料理', label: '前往「料理」' },
        { check: 'value', selector: '#search', value: '貓', label: '搜尋欄的字還在' },
        { check: 'count', selector: '#categories li', count: 4, label: '四個分類' },
      ],
    }],
    mistakes: [
      {
        files: shopFiles(shopLayout(null), categoryPage(SHOP_ASIDE(LINK), true)),
        why: '分類連結改成 `Link` 了，搜尋欄和清單卻還留在 `[category]` 的頁面裡：換分類時網址那一段的值變了，Next.js 把它當成另一頁，整段重新產生，搜尋欄也是新的，字就不見了。要跨頁留住的東西放在共用的 layout。',
      },
      {
        files: shopFiles(shopLayout(SHOP_ASIDE(ANCHOR), false), categoryPage(null)),
        why: '搜尋欄和清單搬到 layout 了，連結卻還是普通的 `<a>`：在真正的網站上，點它是瀏覽器整頁重新載入，layout 也從頭產生，搜尋欄的字一樣會消失。（這裡的預覽也一樣：標題換了，搜尋欄的字卻不見了。）換頁要用 `next/link` 的 `Link`。',
      },
    ],
  },
  {
    id: 'fe10-x-ssg', title: '三本書的頁面，在建置時先做好',
    statement: '除了 `app/books/[id]/page.tsx`，其他檔案都不能改。書目頁 `/books` 列出每一本書的連結。`lib/books.ts` 匯出書的陣列 `BOOKS`（每本書有字串的 `id`、`title`、`price`）與 `getBook(id)`。請完成 `app/books/[id]/page.tsx`：（1）現在的頁面直接讀 `params.id`，但 `params` 是 Promise，編譯器回報 TS2339，每一本書也都顯示「沒有這本書。」，請改成正確取出 `id`；（2）匯出 `generateStaticParams`，依 `BOOKS` 列出每一本書，讓建置時產生每一本書的頁面；（3）沒有列出的編號一律 404，顯示根目錄的 not-found 畫面。頁面的畫面（`h1` 書名、`.price` 定價）保持原樣。檢查會確認沒有型別錯誤、建置報告的 ● SSG 與產生的路徑、`/books/2` 的書名，以及前往 `/books/9` 之後回應 404。另一個頁面會換一份書單再檢查一次。',
    hints: [
      '`params` 是 Promise：把頁面改成 `async` 函式，先寫 `const { id } = await params;`，再用 `id` 查書。',
      '在同一個檔案匯出 `generateStaticParams`，回傳每一本書的 `{ id: book.id }`，從 `BOOKS` 算出來，不要手寫編號（另一個頁面的書不一樣）。',
      '`export function generateStaticParams() { return BOOKS.map(book => ({ id: book.id })); }`，再加一行 `export const dynamicParams = false;`。',
    ],
    explanation: '`params` 是 Promise，`await params` 之後才拿到 `{ id: \'2\' }`；用 `PageProps<\'/books/[id]\'>` 寫型別，直接讀 `params.id` 就會被編譯器擋下。`generateStaticParams` 回傳的每一組參數，建置時各產生一頁：建置報告把 `/books/[id]` 標成 ● SSG，列出 `/books/1`、`/books/2`、`/books/3`，造訪時立刻顯示。它從 `BOOKS` 算出清單，下次建置時新增的書也會自動列進去。`dynamicParams = false` 讓沒有列出的 `/books/9` 直接回應 404，顯示根目錄的 `not-found.tsx`；少了這一行，`/books/9` 會在請求時產生一頁「沒有這本書。」，回應卻是 200。把 `generateStaticParams` 寫成 `async`、型別寫成 `{ params: Promise<{ id: string }> }`，都一樣正確。',
    fixed: { html: '', css: CSS, modules: { 'app/layout.tsx': BOOKS_ROOT, 'app/page.tsx': HOME, 'app/not-found.tsx': SSG_ROOT_NOT_FOUND, 'app/books/page.tsx': LOCAL_LIST, 'lib/books.ts': localBooks(THREE) } },
    starter: { modules: { 'app/books/[id]/page.tsx': ssgPage(["import { getBook } from '@/lib/books';", ''], "export default function BookPage({ params }: PageProps<'/books/[id]'>) {", ['  const id = params.id;']) } },
    solution: { modules: { 'app/books/[id]/page.tsx': ssgPage(SSG_HEAD, SSG_SIGNATURE) } },
    steps: [
      { check: 'types', clean: true, label: '所有模組都沒有型別錯誤' },
      { check: 'route', path: '/books/[id]', kind: 'ssg', params: ['/books/1', '/books/2', '/books/3'], label: '建置報告：`/books/[id]` 是 ● SSG，產生了三本書的路徑' },
      { do: 'navigate', path: '/books/2' },
      { check: 'text', selector: 'h1', text: '島嶼植物圖鑑', label: '`/books/2` 顯示「島嶼植物圖鑑」' },
      { do: 'navigate', path: '/books/9' },
      { check: 'route', path: '/books/9', status: 404, label: '前往沒有這本書的 `/books/9`：回應 404' },
      { check: 'text', selector: '#missing', text: '這個網址沒有頁面', label: '`/books/9` 顯示根目錄的 not-found 畫面' },
    ],
    variants: [{
      title: '另一份書單',
      fixed: { modules: { 'lib/books.ts': localBooks(SIX) } },
      steps: [
        { check: 'route', path: '/books/[id]', kind: 'ssg', params: ['/books/4', '/books/7', '/books/12', '/books/15'], label: '產生四本書的路徑' },
        { do: 'navigate', path: '/books/12' },
        { check: 'text', selector: 'h1', text: '海鳥觀察手冊', label: '`/books/12` 的書名' },
        { do: 'navigate', path: '/books/2' },
        { check: 'route', path: '/books/2', status: 404, label: '這份書單沒有 2 號：404' },
      ],
    }],
    mistakes: [
      {
        files: { modules: { 'app/books/[id]/page.tsx': ssgPage(["import { BOOKS, getBook } from '@/lib/books';", '', ...SSG_LIST], SSG_SIGNATURE) } },
        why: '`generateStaticParams` 寫對了，卻少了 `export const dynamicParams = false;`：它的預設值是 `true`，沒列出的 `/books/9` 會在請求時產生一頁「沒有這本書。」，回應是 200 而不是 404。',
      },
      {
        files: { modules: { 'app/books/[id]/page.tsx': ssgPage(SSG_HEAD, 'export default function BookPage({ params }: { params: { id: string } }) {', ['  const id = params.id;']) } },
        why: '把 `params` 的型別手寫成 `{ id: string }`，這個檔案的型別檢查就相信了，不再回報 TS2339；但執行時 `params` 仍是 Promise，`params.id` 是 `undefined`，每一本書都顯示「沒有這本書。」。型別要照實寫成 Promise（或用 `PageProps`），再 `await params`。',
      },
    ],
  },
  {
    id: 'fe10-x-not-found', title: '找不到這本書：notFound() 與書目區的 not-found',
    statement: '除了 `app/books/[id]/page.tsx` 與 `app/books/not-found.tsx`，其他檔案都不能改。書的資料來自模擬伺服器：`lib/books.ts` 的 `getBook(id)` 在伺服器沒有這本書（回應 404）時回傳 `undefined`。現在前往 `/books/9`，頁面顯示空的書名與「定價 NT$」，回應卻是 200。請在 `app/books/[id]/page.tsx` 查不到書時呼叫 `notFound()`，並完成書目區的 `app/books/not-found.tsx`：一個 `h2`「找不到這本書」，以及一個 `id` 是 `back`、文字是「回到書目」、連到 `/books` 的 `Link`。它要顯示在書目區的 layout 裡（書架的標題 `#shelf` 仍在），不是根目錄的 not-found。檢查會前往 `/books/9`、等伺服器回答，確認畫面、回應 404 與回到書目的連結（在書目區 layout 的「購書筆記」打字後點它，回到 `/books` 時字還在），再確認伺服器有的書（`/books/2`）照常顯示。另一個頁面的伺服器有另一份書單。',
    hints: [
      '從 `next/navigation` 匯入 `notFound`，在 `const book = await getBook(id);` 之後寫 `if (!book) notFound();`：它會結束這一段的渲染，不必 `return`。',
      '`notFound()` 之後，Next.js 從丟出的地方往上找最近的 `not-found.tsx`：`app/books/not-found.tsx` 在書目區的 layout 裡面，所以書架的標題會留著。',
      '`app/books/not-found.tsx` 回傳 `<><h2>找不到這本書</h2><Link href="/books" id="back">回到書目</Link></>`，記得 `import Link from \'next/link\';`。',
    ],
    explanation: '`notFound()` 丟出一個特別的錯誤，結束這一段的渲染；Next.js 從丟出的地方往上找，最近的是書目區的 `app/books/not-found.tsx`，它在 `app/books/layout.tsx` 裡面，所以書架的標題還在，網站的 `app/not-found.tsx` 則用不到。回應還沒開始送出，所以狀態碼是 404，搜尋引擎不會把它當成一本書的頁面。`notFound()` 的回傳型別是 `never`，`if (!book) notFound();` 之後 `book` 就是 `Book`，`book.title` 不必再寫 `?.`。回到書目用 `Link`，書目區的 layout 不會重新產生，「購書筆記」的字也留著。把 not-found 放在 `app/books/[id]/not-found.tsx` 也一樣在書目區的 layout 裡，同樣正確；但這個練習只能改 `app/books/not-found.tsx`。',
    fixed: { html: '', css: CSS, modules: {
      'app/layout.tsx': BOOKS_ROOT,
      'app/page.tsx': HOME,
      'app/not-found.tsx': ROOT_NOT_FOUND,
      'app/books/layout.tsx': SHELF_NOTE_LAYOUT,
      'app/books/page.tsx': BOOK_LIST,
      'lib/books.ts': SERVER_BOOKS,
    } },
    starter: nfFiles(NF_STARTER_PAGE, NF_STARTER),
    solution: nfFiles(NF_PAGE, NF_SOLUTION),
    setup: SERVER,
    steps: [
      { do: 'navigate', path: '/books/9' },
      { do: 'wait', ms: 100 },
      { check: 'text', selector: 'h2', text: '找不到這本書', label: '`/books/9` 顯示「找不到這本書」' },
      { check: 'count', selector: '#shelf', count: 1, label: '它在書目區的 layout 裡：書架的標題還在' },
      { check: 'route', path: '/books/9', status: 404, label: '`/books/9` 的回應是 404' },
      { do: 'input', selector: '#note', value: '小王子' },
      { do: 'click', selector: '#back' },
      { check: 'text', selector: 'h1', text: '全部的書', label: '點「回到書目」前往 `/books`' },
      { check: 'value', selector: '#note', value: '小王子', label: '回到 `/books` 時書目區的 layout 留著：「購書筆記」的字還在' },
      { do: 'navigate', path: '/books/2' },
      { do: 'wait', ms: 100 },
      { check: 'text', selector: 'h1', text: '島嶼植物圖鑑', label: '伺服器有的 `/books/2` 照常顯示書名' },
    ],
    variants: [{
      title: '另一份書單',
      setup: { api: bookRoutes(OTHER_SHELF) },
      steps: [
        { do: 'navigate', path: '/books/2' },
        { do: 'wait', ms: 100 },
        { check: 'text', selector: 'h2', text: '找不到這本書', label: '這個伺服器沒有 2 號書' },
        { check: 'route', path: '/books/2', status: 404, label: '404' },
        { do: 'navigate', path: '/books/9' },
        { do: 'wait', ms: 100 },
        { check: 'text', selector: 'h1', text: '燈塔', label: '9 號是「燈塔」' },
      ],
    }],
    mistakes: [
      {
        files: nfFiles(NF_RETURN_PAGE, NF_SOLUTION),
        why: '查不到書時，頁面自己回傳「找不到這本書」的畫面：看起來一樣，回應卻是 200，對瀏覽器與搜尋引擎來說，這是一個正常存在的頁面。要呼叫 `notFound()`，讓 Next.js 回應 404，並顯示最近的 `not-found.tsx`。',
      },
      {
        files: nfFiles(NF_PAGE, NF_ANCHOR),
        why: '「回到書目」寫成普通的 `<a>`：在真正的網站上，點它是瀏覽器整頁重新載入，layout 也從頭產生。這裡的預覽也一樣：回到 `/books` 時整頁重新產生，「購書筆記」的字不見了。站內的連結用 `next/link` 的 `Link`。',
      },
    ],
  },
];

export const FE10: LessonContent = {
  lessonId: 'FE10',
  motivation: '島嶼書店不只一頁：首頁、書目、每一本書、關於我們。這一課用 Next.js 的 App Router 讓資料夾變成網址：用 `page.tsx` 建立頁面，用 `layout.tsx` 讓一整區共用導覽並在換頁時保留狀態，用一個 `[id]` 資料夾負責所有書的頁面、在建置時先做好，再讓不存在的書與打錯的網址得到真正的 404。',
  sections: [
    {
      id: 'fe10-why', title: '從單頁到多頁：為什麼用框架',
      blocks: [
        { type: 'p', text: 'FE05 到 FE09 的頁面都只有一個畫面：index.html 載入 main.tsx，`createRoot` 把 `App` 畫進 `#root`。島嶼書店卻有很多頁：首頁、書目、每一本書、關於我們、購物車。每一頁要有自己的網址，讀者才能分享某一本書的連結、把它加進書籤，按瀏覽器的上一頁也要回到剛才那一頁。只用 React 做這樣的多頁應用程式，至少要自己補上三樣東西：' },
        { type: 'list', items: [
          '路由器（router）：讀網址決定畫哪一個元件，攔下站內連結的點擊、改成在頁面裡切換，並處理上一頁與下一頁。',
          '程式碼分割（code splitting）：每一頁只下載自己用得到的程式，不必第一次就把整個網站的程式送到瀏覽器。',
          '資料載入：每一頁的資料在哪裡取得、什麼時候取得。FE08 在 Effect 裡取得資料，畫面得先顯示「載入中」，等瀏覽器自己去要。',
        ] },
        { type: 'p', text: '這些事每個專案都要做，框架（framework）把它們整理成固定的慣例。Next.js 是一個以 React 為基礎的框架：在它的 App Router 裡，`app/` 資料夾的檔案樹就是網站的網址，這叫檔案式路由（file-system based routing）；它也會依路由自動分割程式，並讓頁面在伺服器上就拿到資料。其他框架也有類似的做法，例如 Vue 的 Nuxt、Svelte 的 SvelteKit 也依資料夾建立路由；這一課只用 Next.js 當例子。Next.js 另有一套較早的 Pages Router（`pages/` 資料夾），這一課只談 App Router。' },
        { type: 'table', head: ['要做的事', '只用 React 的單頁應用程式', 'Next.js 的 App Router'], rows: [
          ['決定一個網址顯示哪一頁', '自己寫路由器，解析網址', '資料夾與 `page.tsx`（檔案式路由）'],
          ['好幾頁共用的頁首與導覽', '每一頁自己放，或自己包一層', '`layout.tsx`（版面）'],
          ['每一本書的頁面', '自己從網址切出編號', '`[id]` 資料夾與 `params`（動態路由）'],
          ['事先做好的頁面', '沒有：瀏覽器拿到程式才開始畫', '`generateStaticParams`（靜態參數）'],
          ['不存在的書', '自己判斷、自己畫', '`notFound()` 與 `not-found.tsx`'],
        ] },
        { type: 'callout', tone: 'note', title: '這一課的頁面跑的是本站的模型，不是 Next.js', text: 'Next.js 需要 Node.js 的伺服器與建置步驟，不能在課程頁的沙盒框架裡執行。所以這一課的頁面跑的是本站依 Next.js 文件寫的 App Router 模型：它照文件的規則把檔案樹變成路由、畫出 layout 與 page，預覽旁的面板有網址列、像 `next build` 那樣的建置報告，以及模型找到的錯誤（「送到瀏覽器的模組」那一欄是下一課 FE11 的主題）。真實的專案用 `next dev` 開發、用 `next build` 建置；這一課學的檔案慣例與規則，在真實的專案裡一樣適用。這些頁面的樣式放在預覽的 style.css，真實的專案通常在根 layout 匯入一個全域的 CSS 檔（例如 `import \'./globals.css\'`）。' },
        { type: 'callout', tone: 'note', title: '沒有 Cache Components 的設定', text: 'Next.js 有一個叫 Cache Components 的設定，開啟之後，快取與渲染的規則有些不同，例如這一課的 `dynamicParams` 在那時就不能用。用 `create-next-app` 依建議的預設值建立的新專案會開啟它；本站的專案沒有開，這一課與模型都依「沒有 Cache Components」的規則。' },
      ],
    },
    {
      id: 'fe10-routing', title: '檔案式路由：資料夾就是網址',
      blocks: [
        { type: 'p', text: '`app/` 資料夾放所有的路由。資料夾對應網址的一段（segment）：`app/books/new` 這個資料夾對應 `/books/new`，巢狀的資料夾就是巢狀的網址。但資料夾本身不會變成網址：裡面要有 `page.tsx` 這個特別的檔名，那個網址才公開。`page.tsx` 預設匯出（`export default`）一個 React 元件，它畫出來的就是那一頁；`app/page.tsx` 是首頁 `/`。' },
        { type: 'table', head: ['檔案', '網址', '說明'], rows: [
          ['`app/page.tsx`', '`/`', '首頁'],
          ['`app/about/page.tsx`', '`/about`', '資料夾 `about` 是網址的一段'],
          ['`app/books/new/page.tsx`', '`/books/new`', '巢狀的資料夾，巢狀的網址'],
          ['`app/books/BookShelf.tsx`', '不是路由', '檔名不是特別的名稱：可以和頁面放在一起'],
          ['`app/(shop)/cart/page.tsx`', '`/cart`', '路由群組：括號裡的名稱不出現在網址'],
          ['`app/_drafts/page.tsx`', '不是路由', '私有資料夾：底線開頭，它和底下都不是路由'],
          ['`components/`、`lib/`', '不是路由', '放在 `app/` 外面的共用程式'],
        ] },
        { type: 'p', text: '只有特別的檔名（`page`、`layout`、`not-found`…）對路由有意義；同一個資料夾裡的其他檔案，即使匯出了元件，也不會變成網址，所以頁面專用的元件可以就放在頁面旁邊；這種把相關檔案放在一起的做法，文件稱為 colocation。整個網站共用的元件與資料，常放在 `app/` 外面的 `components/` 與 `lib/`：這兩個名稱只是慣例，Next.js 不賦予它們特別的意義。匯入它們時寫 `@/lib/books`：`@/` 是專案在 tsconfig.json 設定的路徑別名，指向專案的根，不論檔案在幾層資料夾裡，都不必寫成 `../../../lib/books`。它是專案的設定，不是 JavaScript 的語法；用 `create-next-app` 建立的專案預設就有 `@/*` 這個別名。' },
        { type: 'p', text: '括號包住的資料夾是路由群組（route group），例如 `(shop)`：它只用來整理資料夾，或讓其中幾個路由共用一個 layout（下一節），名稱不會出現在網址裡。下面的頁面就是一棵這樣的檔案樹。' },
        { type: 'example', id: 'fe10-ex-tree' },
        { type: 'p', text: '先看面板的「建置報告」：它像 `next build` 印出的路由表，列出 `/`、`/about`、`/books`、`/books/new` 與 `/cart` 五個路由，每一個都是 ○ Static，也就是在建置時就產生好的頁面（第五節會看到另外兩種）。`BookShelf.tsx` 不在表上，`(shop)` 也沒有出現在網址裡。點頁首的「購物車」，網址列顯示 `/cart`。再在網址列輸入 `/books/BookShelf` 或 `/shop/cart`，按「重新載入」：旁邊的「回應」是 404，畫面是 Next.js 預設的 404 畫面。' },
        { type: 'callout', tone: 'warning', title: '網址是資料夾，不是檔名', text: '常見的錯是寫成 `app/about.tsx`，以為它就是 `/about`（這是 Next.js 較早的 Pages Router 的規則：`pages/about.tsx` 是 `/about`）。在 App Router 裡，它只是 `app` 資料夾裡的一個普通檔案，`/about` 仍是 404；要建立資料夾 `about`，在裡面放 `page.tsx`。同樣地，`app/about/index.tsx` 也不會成為頁面：App Router 只認 `page`。' },
      ],
    },
    {
      id: 'fe10-layouts', title: '版面：layout.tsx 包住一整區',
      blocks: [
        { type: 'p', text: '很多頁共用同一塊畫面：網站頂端的導覽、書目區旁邊的分類清單。把它寫在每一個 `page.tsx` 裡，不只重複，換頁時那一塊也會跟著頁面重新產生。`layout.tsx` 就是這種共用的版面（layout）：它預設匯出一個元件，接收 `children`，包住同一個資料夾的頁面，以及底下每一層的路由。版面會巢狀：`app/layout.tsx` 包住整個網站，`app/books/layout.tsx` 包住 `/books` 與 `/books/...`。顯示 `/books/novels` 時，根 layout 的 `children` 是書目區的 layout，書目區 layout 的 `children` 才是 `app/books/novels/page.tsx`。' },
        { type: 'p', text: '`app/layout.tsx` 叫根 layout（root layout），一定要有，而且要畫出 `<html>` 與 `<body>`：Next.js 的網站沒有 index.html，整份文件由根 layout 產生，`<html lang="zh-Hant">` 的語言也寫在這裡。分頁的標題不要自己寫 `<title>`，而是在 layout 或 page 匯出 `export const metadata = { title: \'島嶼書店\' }`，由 Next.js 放進文件的 head。這一課每個根 layout 都這樣做。' },
        { type: 'example', id: 'fe10-ex-layouts' },
        { type: 'p', text: '在「購書筆記」打幾個字，再點分類導覽的「小說」：標題換成「小說」，筆記欄的字還在。Next.js 的文件是這麼說的：換頁時，版面保留狀態、維持可以操作，而且不重新渲染。從 `/books` 到 `/books/novels`，兩個網址共用根 layout 與書目區的 layout，它們原封不動，只有頁面的部分換成新的。點頁首的「關於我們」：`/about` 不在 `app/books` 底下，書目區的 layout 不見了；再點「書目」回來，它重新掛載，筆記欄是空的。' },
        { type: 'table', head: ['用 Link 從哪裡到哪裡', '根 layout', '書目區的 layout', '頁面'], rows: [
          ['`/books` → `/books/novels`', '保留', '保留', '換成新的'],
          ['`/books/novels` → `/about`', '保留', '卸下', '換成新的'],
          ['`/about` → `/books`', '保留', '重新掛載（狀態從頭開始）', '換成新的'],
        ] },
        { type: 'p', text: '這些都要靠 `next/link` 的 `Link`。`<Link href="/books/novels">` 畫出來是一個 `<a>`，但它攔下點擊，改成用戶端導覽（client-side navigation）：保留共用的版面，只換掉不同的部分。普通的 `<a href="/books/novels">` 則讓瀏覽器整頁重新載入，版面也從頭產生，筆記欄的字、捲動的位置都不見了。站內的連結用 `Link`，連到別的網站才用 `<a>`。這一課的預覽照同樣的規則：站內的普通 `<a>` 讓模型整頁重新載入那個網址，所有的 layout 從頭產生、捲動回到頂端；連到別的網站的連結、有 `target` 的連結則只會被記錄，不會前往。打開「動手改這個範例」，把分類導覽的三個 `Link` 換成 `<a>`（結尾的 `</Link>` 也改成 `</a>`）再執行，在筆記欄打字後點「小說」：標題換了，筆記欄卻空了。' },
        { type: 'callout', tone: 'warning', title: '根 layout 少了 html 與 body', text: '習慣了 FE05 的 `createRoot` 的人，常把根 layout 寫成 `return <div>{children}</div>;`：在 Next.js 裡，文件就是根 layout 畫出來的，沒有 `<html>` 與 `<body>` 就不是一份完整的文件。這一課的模型這時會回報 root-layout 錯誤，整個網站什麼都不畫。另一個常見的錯是 layout 忘了把 `{children}` 放進回傳的畫面：導覽出現了，頁面卻沒有地方出現。' },
      ],
    },
    {
      id: 'fe10-dynamic', title: '動態路由：一個 [id] 資料夾，每一本書',
      blocks: [
        { type: 'p', text: '書有幾百本，不可能每本建一個資料夾。把資料夾名稱寫在方括號裡，例如 `[id]`，它就是動態區段（dynamic segment）：`app/books/[id]/page.tsx` 這一個檔案，負責 `/books/1`、`/books/2`……每一本書的網址，這就是動態路由（dynamic route）。方括號裡的名字是參數的名稱，網址那一段的值會交給頁面的 `params`：`/books/2` 的 `params` 是 `{ id: \'2\' }`。值永遠是字串，因為網址是文字。' },
        { type: 'p', text: '在這個版本的 Next.js，`params` 是一個 Promise，要 `await` 才拿得到值：頁面寫成 `async` 函式，第一行 `const { id } = await params;`。型別可以手寫成 `{ params: Promise<{ id: string }> }`，或用 Next.js 依路由產生的全域型別 `PageProps<\'/books/[id]\'>`（不必匯入；真實的專案在 `next dev`、`next build` 時產生它）。用了 `PageProps`，直接寫 `params.id` 會被編譯器擋下：TS2339 `Property \'id\' does not exist on type \'Promise<{ id: string; }>\'.`，意思是 Promise 上沒有 `id` 這個屬性。' },
        { type: 'p', text: 'layout 與 page 預設在伺服器上執行（下一課 FE11 會說明伺服器與瀏覽器的分工），所以頁面可以直接 `await` 資料，不必寫 Effect。這裡的 `lib/books.ts` 向模擬伺服器要書，網址寫成完整的 `https://library.example/api/books/2`：伺服器上的程式不在任何一個網頁裡，沒有「目前的網址」可以補上主機名稱，相對網址 `/api/books/2` 會讓 `fetch` 丟出錯誤（模型和 Node.js 一樣）。' },
        { type: 'example', id: 'fe10-ex-dynamic' },
        { type: 'p', text: '點「島嶼植物圖鑑」：畫面先停在書目，100 毫秒後模擬伺服器回答，書的頁面才出現。建置報告把 `/books/[id]` 標成 ƒ Dynamic：沒有人知道會有哪些編號，頁面在每次請求時才產生，換頁時得等伺服器做完。「網路請求」裡那個標著「伺服器」的 `GET /api/books/2`，就是頁面在請求時發出的。想讓等待時先出現「載入中」，可以在資料夾裡放一個 `loading.tsx`，FE11 談串流時會用到。在網址列輸入 `/books/7`，按「重新載入」：伺服器沒有 7 號書，頁面顯示「沒有編號 7 的書。」，最後一節會把它變成真正的 404。' },
        { type: 'callout', tone: 'warning', title: '忘了 await params', text: '從舊的寫法學來的人常寫 `{ params }: { params: { id: string } }`，再直接讀 `params.id`。型別是你自己寫的，編譯器在這個檔案裡只能相信它，不會回報錯誤；可是執行時 `params` 仍是 Promise，`params.id` 是 `undefined`，每一本書都查不到。型別照實寫成 Promise，或用 `PageProps<\'/books/[id]\'>`，讓編譯器替你抓出這個錯。' },
      ],
    },
    {
      id: 'fe10-static-params', title: '靜態參數：在建置時先做好每一本書',
      blocks: [
        { type: 'p', text: 'ƒ 的頁面每次有人來，伺服器都要重做一次、再等一次資料。書的內容不常改，可以在建置時就把每一本書的頁面做好。在動態路由的 page 匯出 `generateStaticParams`，回傳一個陣列，每一項是一組參數，例如 `[{ id: \'1\' }, { id: \'2\' }, { id: \'3\' }]`：這就是靜態參數（static params）。`next build` 會先呼叫它，再用每一組參數各產生一頁；建置報告把這個路由標成 ● SSG，下面列出產生的路徑。參數的值和 `params` 一樣是字串。清單通常從資料算出來（`books.map(book => ({ id: book.id }))`），不要手寫：書單變了，下一次建置就會跟著產生新的頁面。' },
        { type: 'p', text: '沒有列出的編號怎麼辦？由區段設定（route segment config）`dynamicParams` 決定：它的預設值是 `true`，沒列出的編號在請求時才產生，就像上一節的 ƒ 頁面；在 page 寫 `export const dynamicParams = false;`，沒列出的編號一律回應 404。書單是完整的、不在名單上的就是不存在時，就用 `false`。' },
        { type: 'example', id: 'fe10-ex-ssg' },
        { type: 'p', text: '建置報告的 ● SSG 底下列出 `/books/1`、`/books/2`、`/books/3`，「建置時的請求」列出 `generateStaticParams` 要的書單，以及三本書各自的資料。前往 `/books/2`，書名立刻出現，「網路請求」也沒有新的請求：這一頁在建置時就做好了。前往 `/books/9`：網址列旁的「回應」是 404，這個網站沒有寫任何 `not-found.tsx`，所以顯示 Next.js 預設的 404 畫面（`404` 與 This page could not be found.）。' },
        { type: 'table', head: ['page 的寫法', '建置報告', '列出的編號', '沒列出的編號'], rows: [
          ['沒有 `generateStaticParams`', 'ƒ Dynamic', '（沒有清單）', '請求時產生'],
          ['有 `generateStaticParams`', '● SSG', '建置時產生', '請求時產生（`dynamicParams` 預設是 `true`）'],
          ['再加上 `dynamicParams = false`', '● SSG', '建置時產生', '回應 404'],
        ] },
        { type: 'callout', tone: 'warning', title: '參數的值要是字串', text: '如果資料的編號是數字，寫成 `books.map(book => ({ id: book.id }))` 就會回傳 `{ id: 1 }`。Next.js 文件寫明 `generateStaticParams` 回傳的參數值是字串（和 `params` 一樣）；這一課的模型遇到數字會在主控台與「模型找到的錯誤」回報這幾組參數，建置時一頁也不產生，再加上 `dynamicParams = false`，每一本書都變成 404。數字要先轉成字串：`{ id: String(book.id) }`。' },
      ],
    },
    {
      id: 'fe10-not-found', title: '找不到頁面：notFound() 與 not-found.tsx',
      blocks: [
        { type: 'p', text: '「找不到」有兩種。第一種是網址根本沒有對應的路由，例如打錯字的 `/abuot`：Next.js 自己就知道，顯示根目錄的 `app/not-found.tsx`，沒有這個檔案時就是預設的 404 畫面。第二種是網址對得上路由、資料卻不存在，例如 `/books/9`：`[id]` 接受任何值，只有頁面問過伺服器才知道沒有 9 號書。這時從 `next/navigation` 匯入 `notFound()`，查不到資料就呼叫它。' },
        { type: 'p', text: '`notFound()` 會丟出一個特別的錯誤，結束這一段的渲染，所以不必寫 `return notFound()`。TypeScript 也知道它的回傳型別是 `never`：`if (!book) notFound();` 之後，`book` 被窄化成 `Book`，`book.title` 不必再寫 `?.`；少了這一行，`book.title` 會得到 TS18048 `\'book\' is possibly \'undefined\'.`。Next.js 從丟出錯誤的地方往上，找最近的 `not-found.tsx` 顯示；它上面各層的 layout（包括同一層的）都在它外面，照常顯示，所以書目區的版面仍在。' },
        { type: 'example', id: 'fe10-ex-not-found' },
        { type: 'p', text: '看網址列旁的「回應」：`/books/9` 是 404，`/abuot` 也是。兩者都顯示了「找不到」的畫面，但 `/books/9` 用的是 `app/books/[id]/not-found.tsx`，書架的標題還在；`/abuot` 沒有任何路由，用的是根目錄的 `app/not-found.tsx`。動態網址的狀態碼要等頁面在請求時產生之後才知道，所以在預覽裡要先去過那個網址（點連結，或在網址列重新載入），「回應」才會顯示它的狀態碼。' },
        { type: 'p', text: '還有一個例外要知道：路由有 `loading.tsx` 時，載入中的畫面一送出，回應就以 200 開始串流，之後才呼叫的 `notFound()` 改不了狀態碼，仍是 200，Next.js 會在頁面加上 `noindex`，請搜尋引擎不要收錄。另外，把使用者送到別的網址的 `redirect()`，以及處理錯誤的 `error.tsx`，是同一類的工具，這一課不談，這一課的模型也沒有它們。' },
        { type: 'callout', tone: 'warning', title: '畫面一樣，狀態碼卻是 200', text: '查不到書時寫 `if (!book) return <h2>找不到這本書</h2>;`，畫面看起來沒有差別，回應卻是 200：對瀏覽器、搜尋引擎與網站的監控來說，這是一個正常存在的頁面，會被收錄、也不會被算成錯誤。要呼叫 `notFound()`，讓回應是 404，畫面交給 `not-found.tsx`。' },
      ],
    },
  ],
  examples: [],
  exercises: [],
  quiz: [
    {
      id: 'fe10-q1', prompt: '在 App Router 裡，要讓網址 `/books/new` 顯示一個頁面，應該建立哪一個檔案？',
      options: [
        '`app/books/new.tsx`',
        '`app/books/new/index.tsx`',
        '`app/books/new/page.tsx`',
        '`app/books/new/layout.tsx`',
      ],
      answer: 2,
      explanation: '資料夾對應網址的一段，資料夾裡的 `page.tsx` 讓那個網址公開，所以是 `app/books/new/page.tsx`。`app/books/new.tsx` 是 Pages Router 的習慣，在 `app` 裡它只是一個普通檔案；App Router 不認 `index.tsx`；只有 `layout.tsx` 而沒有 `page.tsx` 的資料夾，網址仍然不公開。',
    },
    {
      id: 'fe10-q2', prompt: '檔案 `app/(shop)/cart/page.tsx` 的網址是什麼？',
      options: [
        '`/cart`',
        '`/(shop)/cart`',
        '`/shop/cart`',
        '它不是路由，括號開頭的資料夾被路由排除在外',
      ],
      answer: 0,
      explanation: '括號包住的資料夾是路由群組：它只用來整理資料夾或共用 layout，名稱不出現在網址裡，所以是 `/cart`。網址裡不會有括號，也不會把群組名稱當成一段；會被路由排除的是底線開頭的私有資料夾（`_drafts`），不是括號。',
    },
    {
      id: 'fe10-q3', prompt: '這個 `app/layout.tsx` 有什麼問題？',
      code: { language: 'TypeScript', text: "export default function RootLayout({ children }: { children: React.ReactNode }) {\n  return <div id=\"app\">{children}</div>;\n}" },
      options: [
        '沒有問題：Next.js 會把它放進 index.html 的 `#root`',
        '只有首頁能顯示，其他頁面都是 404',
        'layout 不能接收 `children`，要改用 `props.page`',
        '根 layout 必須畫出 `<html>` 與 `<body>`：整份文件由它產生',
      ],
      answer: 3,
      explanation: 'Next.js 的網站沒有 index.html，整份文件由根 layout 產生，所以根 layout 一定要有 `<html>` 與 `<body>`，這一課的模型會回報 root-layout 錯誤。這裡沒有 `#root` 可以放；問題也不只影響部分頁面，因為根 layout 包住每一頁；layout 本來就是用 `children` 接收頁面或下一層的 layout。',
    },
    {
      id: 'fe10-q4', prompt: '在 `app/shop/layout.tsx` 的搜尋欄打了字，接著點 layout 裡的 `<Link href="/shop/travel">`（目前在 `/shop/novels`）。結果是？',
      options: [
        '整頁重新載入，搜尋欄被清空',
        '商店的 layout 不重新渲染，搜尋欄的字還在；只有頁面的部分換成旅行',
        '商店的 layout 重新渲染，搜尋欄被清空，只有根 layout 保留',
        '網址改變了，畫面卻要重新整理才會換',
      ],
      answer: 1,
      explanation: '兩個網址共用根 layout 與 `app/shop/layout.tsx`。用 `Link` 換頁是用戶端導覽：共用的版面保留狀態、不重新渲染，只換掉不同的那一段，所以搜尋欄的字還在。整頁重新載入是普通 `<a>` 的行為；共用的 layout 不會因為換頁而重新渲染；`Link` 會立刻換上新的頁面，不必重新整理。',
    },
    {
      id: 'fe10-q5', prompt: '把上一題的 `<Link href="/shop/travel">` 換成 `<a href="/shop/travel">`，在真正的 Next.js 網站上點它，會怎樣？',
      options: [
        '和 `Link` 完全一樣，Next.js 會自動攔下所有 `<a>`',
        '什麼都不會發生，`<a>` 在 Next.js 裡不能用',
        '只換頁面的部分，只是少了預先載入',
        '瀏覽器整頁重新載入：版面也從頭產生，搜尋欄的字與捲動位置都不見了',
      ],
      answer: 3,
      explanation: '普通的 `<a>` 是瀏覽器原本的換頁：整頁重新載入，所有狀態清空，捲動回到頂端。`Link` 才會攔下點擊、改成保留版面的用戶端導覽。Next.js 不會攔下普通的 `<a>`；`<a>` 當然能用，連到別的網站就該用它；「只換頁面的部分」正是 `<a>` 做不到的事，不只是少了預先載入。',
    },
    {
      id: 'fe10-q6', prompt: '這個頁面會發生什麼事？',
      code: { language: 'TypeScript', text: "export default async function BookPage({ params }: PageProps<'/books/[id]'>) {\n  const book = await getBook(params.id);\n  return <h1>{book?.title}</h1>;\n}" },
      options: [
        '正常：`/books/2` 的 `params.id` 是 `\'2\'`',
        '編譯器回報 TS2339：`params` 是 Promise，上面沒有 `id`；要先 `const { id } = await params;`',
        '執行時 `params` 是 `undefined`，頁面丟出錯誤',
        '頁面不能是 `async` 函式，要改用 `useParams()`',
      ],
      answer: 1,
      explanation: '`params` 是 Promise，`PageProps` 把它寫成 `Promise<{ id: string }>`，所以讀 `params.id` 得到 TS2339，執行時 `params.id` 也是 `undefined`。`params` 本身不是 `undefined`，它是一個還沒 `await` 的 Promise；在伺服器上執行的 page 正是寫成 `async` 函式、`await params`，不是用 Hook。',
    },
    {
      id: 'fe10-q7', prompt: '`app/books/[id]/page.tsx` 的 `generateStaticParams` 回傳 `[{ id: \'1\' }, { id: \'2\' }, { id: \'3\' }]`，而且寫了 `export const dynamicParams = false;`。有人前往 `/books/4`，結果是？',
      options: [
        '在請求時才產生 4 號的頁面',
        '整個網站建置失敗',
        '回應 404',
        '顯示最接近的 3 號書',
      ],
      answer: 2,
      explanation: '`dynamicParams = false` 表示沒有列在 `generateStaticParams` 的參數一律 404，所以 `/books/4` 回應 404。在請求時才產生是 `dynamicParams` 預設 `true` 的行為；建置時只產生列出的三頁，不會因為沒列出 4 號而失敗；Next.js 不會替你挑一個「最接近」的參數。',
    },
    {
      id: 'fe10-q8', prompt: '`app/books/layout.tsx`、`app/not-found.tsx` 與 `app/books/[id]/not-found.tsx` 都存在。`app/books/[id]/page.tsx` 查不到 9 號書時寫了 `if (!book) notFound();`（這個路由沒有 `loading.tsx`）。前往 `/books/9` 會看到什麼？',
      options: [
        '`app/books/[id]/not-found.tsx` 的畫面，在書目區的 layout 裡，回應 404',
        '`app/not-found.tsx` 的畫面，因為找不到時一律用根目錄的那一個',
        '`app/books/[id]/not-found.tsx` 的畫面，但回應是 200',
        '一個空白的頁面，因為 `notFound()` 之後沒有 `return`',
      ],
      answer: 0,
      explanation: '`notFound()` 丟出錯誤後，Next.js 往上找最近的 `not-found.tsx`，就是 `app/books/[id]/not-found.tsx`，它在書目區的 layout 裡面；回應還沒開始串流，所以是 404。根目錄的 not-found 用在沒有路由符合的網址，或底下沒有更近的 not-found 時；回應維持 200 只發生在 `loading.tsx` 先送出畫面之後；`notFound()` 本身就結束了渲染，不需要 `return`。',
    },
  ],
  webCode: { examples, exercises },
};
