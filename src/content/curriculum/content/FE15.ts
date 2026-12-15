import type { WebExample, WebExercise, WebFilesPart, WebRoute } from '@/lib/webcode/lesson';
import type { LessonContent } from '../schema';

/*
 * FE15 The frontend development capstone (FE-5): 島嶼書店 as a multi-page Next.js app, built in five stages that each
 * combine earlier lessons, then a last section on rendering strategy and acceptance. Stage 1, routes and layouts: the
 * catalogue, SSG book pages with dynamicParams = false, the root not-found, Link keeping the root layout's search field
 * (FE10). Stage 2, the server/client split: a server-rendered book page with a client AddToCart and a header badge that
 * share a cart through a 'use client' CartProvider wrapping the root layout's children; no function crosses the
 * boundary and the price is formatted on the server (FE11, FE06, FE09). Stage 3, types: Book with a readonly id, a
 * literal-union rating, a discriminated RequestState for the reviews the book page loads in the browser, with probes
 * (FE02, FE03, FE08). Stage 4, a review form with validation, aria-invalid / aria-describedby and focus, and a modal
 * dialog that confirms deleting a review (FE07, FE13). Stage 5, unit and component tests of the cart reducer and the
 * review form, with buggy variants (FE12, FE09). The last section: the build report's kinds, streaming a slow section
 * of a dynamic route, and the acceptance checklist (FE11, FE13).
 *
 * Stages 1–4 are Next app pages (engine W14b: this site's model of the App Router's rules, said once in the text);
 * stage 5 is a test page (W13: the site's teaching subset of Vitest and Testing Library, flat module names). Each
 * example is a finished slice of another screen; each exercise asks for the stage on the book pages; later stages keep
 * the earlier results in their fixed files, and each page carries only the files its stage needs. No new material.
 */

/** A module as it appears in the editor. The modules' own code never uses template literals. */
const code = (text: TemplateStringsArray) => text.raw[0].replace(/^\n/, '').replace(/\n$/, '');
/** A small edit of a reference file, failing loudly when the text to replace is not there. */
const swap = (text: string, from: string, to: string) => {
  if (!text.includes(from)) throw new Error(`FE15: "${from}" is not in the file`);
  return text.split(from).join(to);
};
const lines = (...text: string[]) => text.join('\n');
/** The same module on a test page: flat names, so `@/components/x` and `@/lib/x` become `./x`. */
const flat = (text: string) => text.split("'@/components/").join("'./").split("'@/lib/").join("'./");

const CSS = code`
body {
  font-family: sans-serif;
  margin: 0;
  line-height: 1.5;
}
header {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  justify-content: space-between;
  gap: 4px 12px;
  padding: 8px 12px;
  background-color: #1f4e79;
  color: #ffffff;
}
header a {
  margin-right: 12px;
  color: #ffffff;
}
header p {
  margin: 0;
}
header input {
  width: 9em;
}
main {
  padding: 4px 12px 12px;
}
label {
  display: block;
  margin-top: 8px;
}
.error {
  margin: 2px 0;
  color: #b03a2e;
}
dialog {
  max-width: 300px;
  border: 1px solid #1f4e79;
  border-radius: 8px;
}
dialog::backdrop {
  background-color: rgb(0 0 0 / 0.4);
}`;

// ---- the app's shared modules ---------------------------------------------------------------------------------------

/** The root layout: the document, the shop's name as the tab title, the site's links; a search field or the cart. */
const rootLayout = (o: { links: [string, string][]; search?: boolean; cart?: boolean }) => {
  const header = [
    '<header>',
    '  <nav id="site" aria-label="網站">',
    ...o.links.map(([href, text]) => `    <Link href="${href}">${text}</Link>`),
    '  </nav>',
    ...(o.search ? ['  <input id="search" type="search" aria-label="搜尋全站" />'] : []),
    ...(o.cart ? ['  <CartBadge />'] : []),
    '</header>',
    '<main>{children}</main>',
  ];
  const body = o.cart ? ['<CartProvider>', ...header.map(l => '  ' + l), '</CartProvider>'] : header;
  return lines(
    "import Link from 'next/link';",
    "import type { Metadata } from 'next';",
    ...(o.cart ? ["import CartBadge from '@/components/CartBadge';", "import CartProvider from '@/components/CartProvider';"] : []),
    '',
    "export const metadata: Metadata = { title: '島嶼書店' };",
    '',
    ...(o.cart ? ['// 根 layout 仍是 Server Component：CartProvider 是 Client Component，頁首與每一頁當作 children 交給它'] : []),
    'export default function RootLayout({ children }: { children: React.ReactNode }) {',
    '  return (',
    '    <html lang="zh-Hant">',
    '      <body>',
    ...body.map(l => '        ' + l),
    '      </body>',
    '    </html>',
    '  );',
    '}',
  );
};
const titlePage = (name: string, title: string) => `export default function ${name}() {\n  return <h1>${title}</h1>;\n}`;
const HOME = titlePage('HomePage', '島嶼書店');

interface ShopBook { id: string; title: string; author: string; price: number }
const THREE: ShopBook[] = [
  { id: '1', title: '潮汐的故事', author: '林小潮', price: 320 },
  { id: '2', title: '島嶼植物圖鑑', author: '陳海風', price: 480 },
  { id: '3', title: '星空觀察手冊', author: '王星河', price: 360 },
];
const OTHER: ShopBook[] = [
  { id: '4', title: '海風與燈塔', author: '許燈', price: 280 },
  { id: '7', title: '珊瑚礁的一天', author: '吳珊', price: 420 },
  { id: '12', title: '漁港的四季', author: '張漁', price: 350 },
];

/** lib/types.ts of stages 1 and 2: the book only. */
const TYPES_BOOK = code`
// 島嶼書店的資料型別
export interface Book {
  id: string;
  title: string;
  author: string;
  price: number;
}`;
/** lib/types.ts after stage 3. */
const TYPES_DONE = code`
// 島嶼書店的資料型別
export interface Book {
  readonly id: string;
  title: string;
  author: string;
  price: number;
}

export type Rating = 1 | 2 | 3 | 4 | 5;

export interface Review {
  id: number;
  reader: string;
  rating: Rating;
  text: string;
}

// 一次請求的三種狀態：每一種狀態有哪些欄位，由 status 決定
export type RequestState<T> =
  | { status: 'loading' }
  | { status: 'success'; data: T }
  | { status: 'error'; message: string };`;

/** lib/books.ts: the books are the server's own data (a module, no network). */
const booksModule = (list: ShopBook[]) => lines(
  "import type { Book } from '@/lib/types';",
  '',
  'export const BOOKS: Book[] = [',
  ...list.map(b => `  { id: '${b.id}', title: '${b.title}', author: '${b.author}', price: ${b.price} },`),
  '];',
  '',
  'export function getBook(id: string): Book | undefined {',
  '  return BOOKS.find(book => book.id === id);',
  '}',
);
const BOOKS = booksModule(THREE);

const FORMAT = code`
export function formatPrice(price: number): string {
  return 'NT$ ' + price;
}`;

const CART = code`
import type { Book } from '@/lib/types';

export interface CartLine {
  book: Book;
  quantity: number;
}
export interface CartState {
  lines: CartLine[];
}

export type CartAction =
  | { type: 'add'; book: Book }
  | { type: 'remove'; id: string };

export function cartReducer(state: CartState, action: CartAction): CartState {
  switch (action.type) {
    case 'add': {
      const inCart = state.lines.some(line => line.book.id === action.book.id);
      if (!inCart) return { lines: [...state.lines, { book: action.book, quantity: 1 }] };
      return { lines: state.lines.map(line => (line.book.id === action.book.id ? { ...line, quantity: line.quantity + 1 } : line)) };
    }
    case 'remove':
      return { lines: state.lines.filter(line => line.book.id !== action.id) };
    default: {
      const unexpected: never = action;
      throw new Error('不認得的動作：' + JSON.stringify(unexpected));
    }
  }
}

export function cartCount(state: CartState): number {
  return state.lines.reduce((sum, line) => sum + line.quantity, 0);
}`;

const CART_PROVIDER = code`
'use client';

import { createContext, useContext, useReducer } from 'react';
import { cartReducer, type CartAction, type CartState } from '@/lib/cart';

interface CartContextValue {
  cart: CartState;
  dispatch: (action: CartAction) => void;
}

const CartContext = createContext<CartContextValue | null>(null);

// 包住整個網站：換頁時根 layout 不重新渲染，購物車的 state 就留著
export default function CartProvider({ children }: { children: React.ReactNode }) {
  const [cart, dispatch] = useReducer(cartReducer, { lines: [] });
  return <CartContext.Provider value={{ cart, dispatch }}>{children}</CartContext.Provider>;
}

export function useCart(): CartContextValue {
  const value = useContext(CartContext);
  if (!value) throw new Error('useCart 要在 CartProvider 裡面使用');
  return value;
}`;

const CART_BADGE = code`
'use client';

import { useCart } from '@/components/CartProvider';
import { cartCount } from '@/lib/cart';

export default function CartBadge() {
  const { cart } = useCart();
  return (
    <p id="badge" role="status">
      購物車：<span id="count">{cartCount(cart)}</span> 本
    </p>
  );
}`;

const ADD_TO_CART = code`
'use client';

import { useCart } from '@/components/CartProvider';
import type { Book } from '@/lib/types';

// 只有這顆按鈕需要在瀏覽器執行
export default function AddToCart({ book }: { book: Book }) {
  const { dispatch } = useCart();
  return (
    <button type="button" className="add" aria-label={'把《' + book.title + '》放進購物車'}
      onClick={() => dispatch({ type: 'add', book })}>
      放進購物車
    </button>
  );
}`;

const BOOK_LIST = code`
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
const BOOK_LIST_ANCHOR = swap(swap(swap(BOOK_LIST, "import Link from 'next/link';\n", ''), '<Link href=', '<a href='), '</Link>', '</a>');

/** app/books/[id]/page.tsx after stage 1, with what the page shows below the author (later stages add to it). */
const bookPage = (imports: string[], below: string[]) => lines(
  "import { notFound } from 'next/navigation';",
  ...imports,
  "import { BOOKS, getBook } from '@/lib/books';",
  '',
  '// 沒有列在 generateStaticParams 的編號：404',
  'export const dynamicParams = false;',
  '',
  'export function generateStaticParams() {',
  '  return BOOKS.map(book => ({ id: book.id }));',
  '}',
  '',
  "export default async function BookPage({ params }: PageProps<'/books/[id]'>) {",
  '  const { id } = await params;',
  '  const book = getBook(id);',
  '  if (!book) notFound();',
  '  return (',
  '    <article>',
  '      <h1>{book.title}</h1>',
  '      <p>{book.author} 著</p>',
  ...below.map(l => '      ' + l),
  '    </article>',
  '  );',
  '}',
);
const BOOK_PAGE = bookPage([], []);

const notFoundPage = (href: string, text: string, link = 'Link') => lines(
  ...(link === 'Link' ? ["import Link from 'next/link';", ''] : []),
  'export default function NotFound() {',
  '  return (',
  '    <>',
  '      <h1>找不到這個頁面</h1>',
  `      <${link} href="${href}" id="back">${text}</${link}>`,
  '    </>',
  '  );',
  '}',
);

// ---- stage 3 and 4: the reviews --------------------------------------------------------------------------------------

/** The book page of stages 3 and 4: built at build time; the reviews are loaded in the browser. */
const REVIEWS_BOOK_PAGE = bookPage(["import Reviews from '@/components/Reviews';"], [
  '{/* 書頁在建置時做好；書評常常變，由 Reviews 在瀏覽器裡另外拿 */}',
  '<Reviews bookId={book.id} />',
]);

const FETCH_EFFECT = [
  '  useEffect(() => {',
  '    let ignore = false;',
  "    fetch('/api/books/' + bookId + '/reviews')",
  '      .then(res => {',
  "        if (!res.ok) throw new Error('伺服器回應 ' + res.status);",
  '        return res.json();',
  '      })',
  '      .then((data: Review[]) => {',
  "        if (!ignore) setState({ status: 'success', data });",
  '      })',
  '      .catch((error: Error) => {',
  "        if (!ignore) setState({ status: 'error', message: error.message });",
  '      });',
  '    return () => {',
  '      ignore = true;',
  '    };',
  '  }, [bookId]);',
];
const REVIEWS_STAGE3 = lines(
  "'use client';",
  '',
  "import { useEffect, useState } from 'react';",
  "import ReviewList from '@/components/ReviewList';",
  "import type { RequestState, Review } from '@/lib/types';",
  '',
  'export default function Reviews({ bookId }: { bookId: string }) {',
  "  const [state, setState] = useState<RequestState<Review[]>>({ status: 'loading' });",
  '',
  ...FETCH_EFFECT,
  '',
  '  return (',
  '    <section id="reviews" aria-labelledby="reviews-title">',
  '      <h2 id="reviews-title">讀者書評</h2>',
  '      <ReviewList state={state} />',
  '    </section>',
  '  );',
  '}',
);
const REVIEWS_STAGE4 = lines(
  "'use client';",
  '',
  "import { useEffect, useRef, useState } from 'react';",
  "import ConfirmDialog from '@/components/ConfirmDialog';",
  "import ReviewForm from '@/components/ReviewForm';",
  "import ReviewList from '@/components/ReviewList';",
  "import type { ReviewDraft } from '@/lib/reviews';",
  "import type { RequestState, Review } from '@/lib/types';",
  '',
  'export default function Reviews({ bookId }: { bookId: string }) {',
  "  const [state, setState] = useState<RequestState<Review[]>>({ status: 'loading' });",
  '  const [pending, setPending] = useState<Review | null>(null);',
  '  const titleRef = useRef<HTMLHeadingElement>(null);',
  '  const removed = useRef(false);',
  '',
  ...FETCH_EFFECT,
  '',
  '  // 刪除之後，剛才按的「刪除」已經跟著那一則消失了：把焦點交給書評區的標題',
  '  useEffect(() => {',
  '    if (!removed.current) return;',
  '    removed.current = false;',
  '    titleRef.current?.focus();',
  '  }, [state]);',
  '',
  '  function add(draft: ReviewDraft) {',
  "    if (state.status !== 'success') return;",
  '    const id = Math.max(0, ...state.data.map(review => review.id)) + 1;',
  "    setState({ status: 'success', data: [...state.data, { id, ...draft }] });",
  '  }',
  '',
  '  function remove() {',
  "    if (state.status !== 'success' || pending === null) return;",
  '    const id = pending.id;',
  '    removed.current = true;',
  "    setState({ status: 'success', data: state.data.filter(review => review.id !== id) });",
  '    setPending(null);',
  '  }',
  '',
  '  return (',
  '    <section id="reviews" aria-labelledby="reviews-title">',
  '      <h2 id="reviews-title" ref={titleRef} tabIndex={-1}>讀者書評</h2>',
  '      <ReviewList state={state} onDelete={setPending} />',
  '      <ReviewForm onAdd={add} />',
  '      <ConfirmDialog open={pending !== null} title="要刪除這則書評嗎？" confirmLabel="刪除"',
  '        onConfirm={remove} onClose={() => setPending(null)}>',
  "        <p>{pending ? pending.reader + '的這則書評會被刪除。' : ''}</p>",
  '      </ConfirmDialog>',
  '    </section>',
  '  );',
  '}',
);

/** components/ReviewList.tsx: the four screens of a request, by its state. */
const reviewList = (o: { loose?: boolean; empty?: boolean; remove?: boolean }) => lines(
  "import type { RequestState, Review } from '@/lib/types';",
  '',
  ...(o.remove
    ? ['interface ReviewListProps {', '  state: RequestState<Review[]>;', '  onDelete: (review: Review) => void;', '}', '', 'export default function ReviewList({ state, onDelete }: ReviewListProps) {']
    : ['export default function ReviewList({ state }: { state: RequestState<Review[]> }) {']),
  ...(o.loose ? [
    "  if (state.status === 'loading') return <p role=\"status\">正在載入書評…</p>;",
    "  if (state.status === 'error') return <p role=\"alert\">無法載入書評：{state.message}</p>;",
    '  return (',
    '    <ul id="review-list">',
    '      {state.data!.map(review => (',
    '        <li key={review.id}>',
    '          {review.reader}（{review.rating}／5）：{review.text}',
    '        </li>',
    '      ))}',
    '    </ul>',
    '  );',
  ] : [
    '  switch (state.status) {',
    "    case 'loading':",
    '      return <p role="status">正在載入書評…</p>;',
    "    case 'error':",
    '      return <p role="alert">無法載入書評：{state.message}</p>;',
    "    case 'success':",
    ...(o.empty ? ['      if (state.data.length === 0) return <p id="no-reviews">還沒有書評。</p>;'] : []),
    '      return (',
    '        <ul id="review-list">',
    '          {state.data.map(review => (',
    '            <li key={review.id}>',
    '              {review.reader}（{review.rating}／5）：{review.text}',
    ...(o.remove ? [
      "              <button type=\"button\" className=\"delete\" aria-label={'刪除' + review.reader + '的書評'}",
      '                onClick={() => onDelete(review)}>刪除</button>',
    ] : []),
    '            </li>',
    '          ))}',
    '        </ul>',
    '      );',
    '    default: {',
    '      const unexpected: never = state;',
    "      throw new Error('不認得的狀態：' + JSON.stringify(unexpected));",
    '    }',
    '  }',
  ]),
  '}',
);
const REVIEW_LIST_DONE = reviewList({ empty: true });

const REVIEW_RULES = code`
import type { Rating } from '@/lib/types';

export interface ReviewDraft {
  reader: string;
  rating: Rating;
  text: string;
}

export interface ReviewErrors {
  reader?: string;
  text?: string;
}

// 送出前的檢查：有錯的欄位才有訊息，空物件代表全部正確
export function validateReview(draft: ReviewDraft): ReviewErrors {
  const errors: ReviewErrors = {};
  if (draft.reader.trim() === '') errors.reader = '請填寫暱稱';
  if (draft.text.trim().length < 10) errors.text = '書評至少要寫 10 個字';
  return errors;
}

// 下拉選單的值是字串：轉成 1 到 5 的評分
export function toRating(value: string): Rating {
  const n = Number(value);
  return n === 1 || n === 2 || n === 3 || n === 4 ? n : 5;
}`;

const RATING_SELECT = [
  '      <label htmlFor="rating">評分</label>',
  '      <select id="rating" value={rating} onChange={e => setRating(toRating(e.target.value))}>',
  '        <option value="5">5 顆星</option>',
  '        <option value="4">4 顆星</option>',
  '        <option value="3">3 顆星</option>',
  '        <option value="2">2 顆星</option>',
  '        <option value="1">1 顆星</option>',
  '      </select>',
];
/** components/ReviewForm.tsx. `aria`: the fields carry aria-invalid / aria-describedby; `focus`: how the first wrong field gets focus. */
const reviewForm = (o: { aria: boolean; focus: 'refs' | 'none' | 'query' | 'always-add'; readerInvalid?: boolean }) => lines(
  `import { ${o.focus === 'refs' || o.focus === 'always-add' ? 'useRef, ' : ''}useState } from 'react';`,
  "import { toRating, validateReview, type ReviewErrors, type ReviewDraft } from '@/lib/reviews';",
  "import type { Rating } from '@/lib/types';",
  '',
  'export default function ReviewForm({ onAdd }: { onAdd: (draft: ReviewDraft) => void }) {',
  "  const [reader, setReader] = useState('');",
  '  const [rating, setRating] = useState<Rating>(5);',
  "  const [text, setText] = useState('');",
  '  const [errors, setErrors] = useState<ReviewErrors>({});',
  ...(o.focus === 'refs' || o.focus === 'always-add' ? [
    '  const readerRef = useRef<HTMLInputElement>(null);',
    '  const textRef = useRef<HTMLTextAreaElement>(null);',
  ] : []),
  '',
  '  function handleSubmit(e: React.FormEvent<HTMLFormElement>) {',
  '    e.preventDefault();',
  '    const found = validateReview({ reader, rating, text });',
  '    setErrors(found);',
  ...{
    refs: [
      '    // 焦點用這一次的檢查結果決定：state 要到下一次渲染才會更新',
      '    if (found.reader) {',
      '      readerRef.current?.focus();',
      '      return;',
      '    }',
      '    if (found.text) {',
      '      textRef.current?.focus();',
      '      return;',
      '    }',
    ],
    none: ['    if (found.reader || found.text) return;'],
    query: [
      "    const first = document.querySelector<HTMLElement>('#review-form [aria-invalid=\"true\"]');",
      '    if (first) {',
      '      first.focus();',
      '      return;',
      '    }',
    ],
    'always-add': [
      '    if (found.reader) readerRef.current?.focus();',
      '    else if (found.text) textRef.current?.focus();',
    ],
  }[o.focus],
  '    onAdd({ reader: reader.trim(), rating, text: text.trim() });',
  "    setReader('');",
  "    setText('');",
  '  }',
  '',
  '  return (',
  '    <form id="review-form" aria-labelledby="form-title" onSubmit={handleSubmit}>',
  '      <h3 id="form-title">寫一則書評</h3>',
  '      <label htmlFor="reader">暱稱</label>',
  `      <input id="reader"${o.focus === 'refs' || o.focus === 'always-add' ? ' ref={readerRef}' : ''} value={reader} onChange={e => setReader(e.target.value)}${o.aria ? '' : ' />'}`,
  ...(o.aria ? [
    ...(o.readerInvalid === false ? [] : ['        aria-invalid={errors.reader ? true : undefined}']),
    "        aria-describedby={errors.reader ? 'reader-error' : undefined} />",
  ] : []),
  `      {errors.reader && <p${o.aria ? ' id="reader-error"' : ''} className="error">{errors.reader}</p>}`,
  ...RATING_SELECT,
  '      <label htmlFor="text">書評</label>',
  `      <textarea id="text"${o.focus === 'refs' || o.focus === 'always-add' ? ' ref={textRef}' : ''} rows={3} value={text} onChange={e => setText(e.target.value)}${o.aria ? '' : ' />'}`,
  ...(o.aria ? [
    '        aria-invalid={errors.text ? true : undefined}',
    "        aria-describedby={errors.text ? 'text-error' : undefined} />",
  ] : []),
  `      {errors.text && <p${o.aria ? ' id="text-error"' : ''} className="error">{errors.text}</p>}`,
  '      <button type="submit" id="send">送出書評</button>',
  '    </form>',
  '  );',
  '}',
);
const REVIEW_FORM = reviewForm({ aria: true, focus: 'refs' });

/** components/ConfirmDialog.tsx: a native modal dialog kept in step with `open` (FE13). */
const confirmDialog = (o: { modal: 'showModal' | 'show' | 'attribute'; onClose: boolean }) => lines(
  o.modal === 'attribute' ? "import type { ReactNode } from 'react';" : "import { useEffect, useRef, type ReactNode } from 'react';",
  '',
  'interface ConfirmDialogProps {',
  '  open: boolean;',
  '  title: string;',
  '  confirmLabel: string;',
  '  onConfirm: () => void;',
  '  onClose: () => void;',
  '  children: ReactNode;',
  '}',
  '',
  'export default function ConfirmDialog({ open, title, confirmLabel, onConfirm, onClose, children }: ConfirmDialogProps) {',
  ...(o.modal === 'attribute' ? [] : [
    '  const dialogRef = useRef<HTMLDialogElement>(null);',
    '',
    '  // 畫面更新之後，讓 <dialog> 跟上 open',
    '  useEffect(() => {',
    '    const dialog = dialogRef.current;',
    '    if (!dialog) return;',
    `    if (open && !dialog.open) dialog.${o.modal}();`,
    '    if (!open && dialog.open) dialog.close();',
    '  }, [open]);',
    '',
  ]),
  '  return (',
  o.modal === 'attribute'
    ? '    <dialog open={open}>'
    : `    <dialog ref={dialogRef} aria-labelledby="confirm-title"${o.onClose ? ' onClose={onClose}' : ''}>`,
  '      <h2 id="confirm-title">{title}</h2>',
  '      {children}',
  '      <button type="button" id="confirm-cancel" onClick={onClose}>取消</button>',
  '      <button type="button" id="confirm-ok" onClick={onConfirm}>{confirmLabel}</button>',
  '    </dialog>',
  '  );',
  '}',
);
const CONFIRM_DIALOG = confirmDialog({ modal: 'showModal', onClose: true });

interface ShopReview { id: number; reader: string; rating: number; text: string }
const BOOK1_REVIEWS: ShopReview[] = [
  { id: 1, reader: '阿潮', rating: 5, text: '讀完好想去海邊。' },
  { id: 2, reader: '小燈', rating: 4, text: '插圖很美，適合睡前讀。' },
];
const BOOK2_REVIEWS: ShopReview[] = [{ id: 3, reader: '海鷗', rating: 4, text: '認識了好多海岸植物。' }];
const reviewsRoute = (id: string, body: unknown, status?: number): WebRoute => ({ path: `/api/books/${id}/reviews`, body, ...(status ? { status } : {}) });

// ---- example 1: the authors' section (stage 1) ---------------------------------------------------------------------

const AUTHORS_DATA = code`
export interface Author {
  slug: string;
  name: string;
  bio: string;
}

export const AUTHORS: Author[] = [
  { slug: 'lin', name: '林小潮', bio: '在漁村長大，寫海也寫人。' },
  { slug: 'chen', name: '陳海風', bio: '走遍島上的海岸，替三百種植物畫圖。' },
  { slug: 'wang', name: '王星河', bio: '燈塔旁天文社的社長。' },
];

export function getAuthor(slug: string): Author | undefined {
  return AUTHORS.find(author => author.slug === slug);
}`;
const AUTHORS_LAYOUT = code`
import Link from 'next/link';
import { AUTHORS } from '@/lib/authors';

// 作者區的版面：包住 /authors 與每一位作者的頁面
export default function AuthorsLayout({ children }: { children: React.ReactNode }) {
  return (
    <>
      <nav id="authors" aria-label="作者">
        {AUTHORS.map(author => (
          <Link key={author.slug} href={'/authors/' + author.slug}>{author.name}</Link>
        ))}
      </nav>
      {children}
    </>
  );
}`;
const AUTHOR_PAGE = code`
import { notFound } from 'next/navigation';
import { AUTHORS, getAuthor } from '@/lib/authors';

export const dynamicParams = false;

export function generateStaticParams() {
  return AUTHORS.map(author => ({ slug: author.slug }));
}

export default async function AuthorPage({ params }: PageProps<'/authors/[slug]'>) {
  const { slug } = await params;
  const author = getAuthor(slug);
  if (!author) notFound();
  return (
    <article>
      <h1>{author.name}</h1>
      <p>{author.bio}</p>
    </article>
  );
}`;

// ---- example 2: the home page and the cart (stage 2) ---------------------------------------------------------------

const HOME_PICKS = code`
import AddToCart from '@/components/AddToCart';
import { BOOKS } from '@/lib/books';
import { formatPrice } from '@/lib/format';

// Server Component：書單與價格在伺服器上寫好
export default function HomePage() {
  return (
    <>
      <h1>本週推薦</h1>
      <ul id="picks">
        {BOOKS.map(book => (
          <li key={book.id}>
            《{book.title}》{formatPrice(book.price)} <AddToCart book={book} />
          </li>
        ))}
      </ul>
    </>
  );
}`;

// ---- example 3: the stock note (stage 3) ---------------------------------------------------------------------------

const STOCK_NOTE = code`
'use client';

import { useEffect, useState } from 'react';
import type { RequestState } from '@/lib/types';

interface Stock {
  left: number;
}

function stockText(state: RequestState<Stock>): string {
  switch (state.status) {
    case 'loading':
      return '正在確認庫存…';
    case 'error':
      return '無法確認庫存：' + state.message;
    case 'success':
      return state.data.left === 0 ? '已售完' : '還有 ' + state.data.left + ' 本';
    default: {
      const unexpected: never = state;
      throw new Error('不認得的狀態：' + JSON.stringify(unexpected));
    }
  }
}

// 庫存隨時在變：書頁在建置時做好，庫存在瀏覽器裡另外問
export default function StockNote({ bookId }: { bookId: string }) {
  const [state, setState] = useState<RequestState<Stock>>({ status: 'loading' });

  useEffect(() => {
    let ignore = false;
    fetch('/api/stock/' + bookId)
      .then(res => {
        if (!res.ok) throw new Error('伺服器回應 ' + res.status);
        return res.json();
      })
      .then((data: Stock) => {
        if (!ignore) setState({ status: 'success', data });
      })
      .catch((error: Error) => {
        if (!ignore) setState({ status: 'error', message: error.message });
      });
    return () => {
      ignore = true;
    };
  }, [bookId]);

  return <p id="stock" role="status">{stockText(state)}</p>;
}`;
const STOCK_BOOK_PAGE = bookPage(["import StockNote from '@/components/StockNote';"], ['<StockNote bookId={book.id} />']);

// ---- example 4: the account page's form and dialog (stage 4) -------------------------------------------------------

const ACCOUNT_PAGE = code`
import ClearHistory from '@/components/ClearHistory';
import NicknameForm from '@/components/NicknameForm';

export default function AccountPage() {
  return (
    <>
      <h1>我的帳號</h1>
      <NicknameForm current="阿潮" />
      <ClearHistory />
    </>
  );
}`;
const NICKNAME_FORM = code`
'use client';

import { useRef, useState } from 'react';

// 暱稱要有 2 到 12 個字：有錯時回傳訊息，沒錯時回傳空字串
function nicknameError(value: string): string {
  const length = value.trim().length;
  return length < 2 || length > 12 ? '暱稱要有 2 到 12 個字' : '';
}

export default function NicknameForm({ current }: { current: string }) {
  const [nickname, setNickname] = useState(current);
  const [error, setError] = useState('');
  const [saved, setSaved] = useState('');
  const inputRef = useRef<HTMLInputElement>(null);

  function handleSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const found = nicknameError(nickname);
    setError(found);
    if (found) {
      setSaved('');
      inputRef.current?.focus();
      return;
    }
    setSaved('已把暱稱改成「' + nickname.trim() + '」');
  }

  return (
    <form aria-labelledby="nickname-title" onSubmit={handleSubmit}>
      <h2 id="nickname-title">修改暱稱</h2>
      <label htmlFor="nickname">暱稱</label>
      <input id="nickname" ref={inputRef} value={nickname} onChange={e => setNickname(e.target.value)}
        aria-invalid={error ? true : undefined}
        aria-describedby={error ? 'nickname-error' : undefined} />
      {error && <p id="nickname-error" className="error">{error}</p>}
      <button type="submit" id="save">儲存</button>
      <p role="status">{saved}</p>
    </form>
  );
}`;
const CLEAR_HISTORY = code`
'use client';

import { useState } from 'react';
import ConfirmDialog from '@/components/ConfirmDialog';

export default function ClearHistory() {
  const [asking, setAsking] = useState(false);
  const [cleared, setCleared] = useState(false);

  function clear() {
    setCleared(true);
    setAsking(false);
  }

  return (
    <section aria-labelledby="history-title">
      <h2 id="history-title">最近看過的書</h2>
      <p id="history">{cleared ? '沒有紀錄' : '潮汐的故事、星空觀察手冊'}</p>
      <button type="button" id="clear-history" onClick={() => setAsking(true)}>清除瀏覽紀錄</button>
      <ConfirmDialog open={asking} title="要清除瀏覽紀錄嗎？" confirmLabel="清除"
        onConfirm={clear} onClose={() => setAsking(false)}>
        <p>清除之後，「最近看過的書」會是空的。</p>
      </ConfirmDialog>
    </section>
  );
}`;

// ---- example 5 and exercise 5: the test pages (stage 5) ------------------------------------------------------------

const REVIEW_RULES_TEST = code`
import { describe, expect, it } from 'vitest';
import { toRating, validateReview, type ReviewDraft } from './reviews';

const ok: ReviewDraft = { reader: '小帆', rating: 5, text: '讀完很想去海邊走一走。' };

describe('validateReview', () => {
  it('全部填好：沒有錯誤', () => {
    expect(validateReview(ok)).toEqual({});
  });

  it('剛好 10 個字可以，9 個字不行', () => {
    expect(validateReview({ ...ok, text: '一二三四五六七八九十' })).toEqual({});
    expect(validateReview({ ...ok, text: '一二三四五六七八九' }).text).toBe('書評至少要寫 10 個字');
  });

  it('只有空白的暱稱也算沒填', () => {
    expect(validateReview({ ...ok, reader: '   ' }).reader).toBe('請填寫暱稱');
  });
});

describe('toRating', () => {
  it('把選單的字串變成評分，認不得的值當成 5', () => {
    expect(toRating('3')).toBe(3);
    expect(toRating('9')).toBe(5);
  });
});`;
const CART_UI_TEST = code`
import { describe, expect, it } from 'vitest';
import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import AddToCart from './AddToCart';
import CartBadge from './CartBadge';
import CartProvider from './CartProvider';
import type { Book } from './types';

const tide: Book = { id: '1', title: '潮汐的故事', author: '林小潮', price: 320 };

describe('購物車徽章', () => {
  it('按兩次「放進購物車」：徽章顯示 2 本', async () => {
    const user = userEvent.setup();
    render(
      <CartProvider>
        <CartBadge />
        <AddToCart book={tide} />
      </CartProvider>,
    );
    const add = screen.getByRole('button', { name: '把《潮汐的故事》放進購物車' });
    await user.click(add);
    await user.click(add);
    expect(screen.getByRole('status')).toHaveTextContent('購物車：2 本');
  });
});`;

const CART_FLAT = flat(CART);
const CART_DUPLICATES = swap(CART_FLAT,
  '      const inCart = state.lines.some(line => line.book.id === action.book.id);\n      if (!inCart) return { lines: [...state.lines, { book: action.book, quantity: 1 }] };\n      return { lines: state.lines.map(line => (line.book.id === action.book.id ? { ...line, quantity: line.quantity + 1 } : line)) };',
  '      return { lines: [...state.lines, { book: action.book, quantity: 1 }] };');
const CART_REMOVE_BUG = swap(CART_FLAT, 'line.book.id !== action.id', 'line.book.id === action.id');
const FORM_FLAT = flat(REVIEW_FORM);
const FORM_ALWAYS_ADDS = flat(reviewForm({ aria: true, focus: 'always-add' }));
const FORM_NO_INVALID = flat(reviewForm({ aria: true, focus: 'refs', readerInvalid: false }));
const FORM_RESTYLED = [
  ['<form id="review-form"', '<form id="review-form" className="card"'],
  ['      <label htmlFor="reader">暱稱</label>', '      <div className="field">\n      <label htmlFor="reader" className="field__label">暱稱</label>'],
  ['{errors.reader}</p>}', '{errors.reader}</p>}\n      </div>'],
  ['<button type="submit" id="send">', '<button type="submit" id="send" className="btn btn--primary">'],
].reduce((text, [from, to]) => swap(text, from, to), FORM_FLAT);

const cartTests = (...body: string[]) => lines(
  "import { describe, expect, it } from 'vitest';",
  "import { cartReducer, type CartState } from './cart';",
  "import type { Book } from './types';",
  '',
  "const tide: Book = { id: '1', title: '潮汐的故事', author: '林小潮', price: 320 };",
  "const plants: Book = { id: '2', title: '島嶼植物圖鑑', author: '陳海風', price: 480 };",
  'const empty: CartState = { lines: [] };',
  '',
  "describe('cartReducer', () => {",
  ...body,
  '});',
);
const CART_TEST_ADD = [
  "  it('把一本書加進空的購物車：多一列，數量是 1', () => {",
  "    const cart = cartReducer(empty, { type: 'add', book: tide });",
  '    expect(cart.lines).toHaveLength(1);',
  '    expect(cart.lines[0].quantity).toBe(1);',
  '  });',
];
const CART_TEST_TWICE = [
  "  it('同一本書再加一次：數量變成 2，不多一列', () => {",
  "    const once = cartReducer(empty, { type: 'add', book: tide });",
  "    const twice = cartReducer(once, { type: 'add', book: tide });",
  '    expect(twice.lines).toHaveLength(1);',
  '    expect(twice.lines[0].quantity).toBe(2);',
  '  });',
];
const CART_TEST_REMOVE = [
  "  it('移除一本書：只拿掉那一列', () => {",
  "    const one = cartReducer(empty, { type: 'add', book: tide });",
  "    const two = cartReducer(one, { type: 'add', book: plants });",
  "    const left = cartReducer(two, { type: 'remove', id: '1' });",
  "    expect(left.lines.map(line => line.book.title)).toEqual(['島嶼植物圖鑑']);",
  '  });',
];
const CART_TEST_STARTER = cartTests(
  "  it('把一本書加進空的購物車：多一列，數量是 1', () => {",
  '    // 準備：空的購物車 empty 與一本書 tide',
  "    // 執行：cartReducer(empty, { type: 'add', book: tide })",
  '    // 斷言：只有一列，那一列的數量是 1',
  '  });',
);
const CART_TEST_SOLUTION = cartTests(...CART_TEST_ADD, '', ...CART_TEST_TWICE, '', ...CART_TEST_REMOVE);
const CART_TEST_NO_TWICE = cartTests(...CART_TEST_ADD, '', [
  "  it('加入兩本不同的書：兩列', () => {",
  "    const one = cartReducer(empty, { type: 'add', book: tide });",
  "    const two = cartReducer(one, { type: 'add', book: plants });",
  '    expect(two.lines).toHaveLength(2);',
  '  });',
].join('\n'), '', ...CART_TEST_REMOVE);

const formTests = (...body: string[]) => lines(
  "import { describe, expect, it, vi } from 'vitest';",
  "import { render, screen } from '@testing-library/react';",
  "import userEvent from '@testing-library/user-event';",
  "import ReviewForm from './ReviewForm';",
  '',
  "describe('ReviewForm', () => {",
  ...body,
  '});',
);
const formTestEmpty = (assertions: string[], wait = 'await ') => [
  "  it('什麼都沒填就送出：標出錯誤，不呼叫 onAdd', async () => {",
  '    const user = userEvent.setup();',
  '    const onAdd = vi.fn();',
  '    render(<ReviewForm onAdd={onAdd} />);',
  `    ${wait}user.click(screen.getByRole('button', { name: '送出書評' }));`,
  ...assertions,
  '  });',
];
const EMPTY_ASSERTIONS = [
  "    expect(screen.getByLabelText('暱稱')).toHaveAttribute('aria-invalid', 'true');",
  '    expect(onAdd).not.toHaveBeenCalled();',
];
const FORM_TEST_FILLED = [
  "  it('填好再送出：以填寫的內容呼叫 onAdd', async () => {",
  '    const user = userEvent.setup();',
  '    const onAdd = vi.fn();',
  '    render(<ReviewForm onAdd={onAdd} />);',
  "    await user.type(screen.getByLabelText('暱稱'), '小帆');",
  "    await user.selectOptions(screen.getByLabelText('評分'), '4');",
  "    await user.type(screen.getByLabelText('書評'), '讀完很想去海邊走一走。');",
  "    await user.click(screen.getByRole('button', { name: '送出書評' }));",
  "    expect(onAdd).toHaveBeenCalledWith({ reader: '小帆', rating: 4, text: '讀完很想去海邊走一走。' });",
  '  });',
];
const FORM_TEST_STARTER = formTests(
  "  it('什麼都沒填就送出：標出錯誤，不呼叫 onAdd', async () => {",
  '    const user = userEvent.setup();',
  '    const onAdd = vi.fn();',
  '    render(<ReviewForm onAdd={onAdd} />);',
  '    // 用角色與名稱找到「送出書評」並點它，再斷言：',
  '    // 「暱稱」欄位的 aria-invalid 是 "true"，而且 onAdd 沒有被呼叫',
  '  });',
);
const FORM_TEST_SOLUTION = formTests(...formTestEmpty(EMPTY_ASSERTIONS), '', ...FORM_TEST_FILLED);
const FORM_TEST_NO_AWAIT = formTests(...formTestEmpty(EMPTY_ASSERTIONS, ''), '', ...FORM_TEST_FILLED);
const FORM_TEST_ONLY_ARIA = formTests(...formTestEmpty([EMPTY_ASSERTIONS[0]]), '', ...FORM_TEST_FILLED);

const TYPES_FLAT = TYPES_DONE;
const REVIEW_RULES_FLAT = flat(REVIEW_RULES);
const testPage = (modules: Record<string, string>): WebFilesPart => ({ modules });

// ---- example 6: rendering strategy and streaming (the last section) ------------------------------------------------

const RENDER_ACCOUNT = code`
import { Suspense } from 'react';
import { cookies } from 'next/headers';
import Recommendations from '@/components/Recommendations';

// 讀了 cookies()：每位讀者不同，這個路由在請求時產生
export default async function AccountPage() {
  const reader = (await cookies()).get('reader')?.value ?? '訪客';
  return (
    <>
      <h1>{reader}的帳號</h1>
      <h2>為你推薦</h2>
      <Suspense fallback={<p id="recs-fallback">正在挑選推薦的書…</p>}>
        <Recommendations reader={reader} />
      </Suspense>
    </>
  );
}`;
const RENDER_RECS = code`
// 推薦服務比較慢：它在 Suspense 裡面等，頁面的其他部分先送出
export default async function Recommendations({ reader }: { reader: string }) {
  const res = await fetch('https://library.example/api/recommendations?reader=' + encodeURIComponent(reader));
  const titles: string[] = await res.json();
  return (
    <ul id="recs">
      {titles.map(title => (
        <li key={title}>{title}</li>
      ))}
    </ul>
  );
}`;

// ---- the examples ---------------------------------------------------------------------------------------------------

const page = (modules: Record<string, string>) => ({ html: '', css: CSS, modules });

const examples: WebExample[] = [
  {
    id: 'fe15-ex-authors', title: '第一關的成果：作者區',
    description: '島嶼書店的作者區：`app/authors/layout.tsx` 是作者區的版面，列出每一位作者的 `Link`；`app/authors/[slug]/page.tsx` 在建置時產生每一位作者的頁面，沒有列出的一律 404。「關於我們」放在路由群組 `(info)` 裡。根 layout 的頁首有一個搜尋欄 `#search`。預覽從 `/authors` 開始。',
    files: page({
      'app/layout.tsx': rootLayout({ links: [['/', '首頁'], ['/books', '書目'], ['/authors', '作者'], ['/about', '關於我們']], search: true }),
      'app/page.tsx': HOME,
      'app/(info)/about/page.tsx': titlePage('AboutPage', '關於我們'),
      'app/authors/layout.tsx': AUTHORS_LAYOUT,
      'app/authors/page.tsx': titlePage('AuthorsPage', '全部的作者'),
      'app/authors/[slug]/page.tsx': AUTHOR_PAGE,
      'app/not-found.tsx': notFoundPage('/', '回首頁'),
      'lib/authors.ts': AUTHORS_DATA,
    }),
    setup: { url: '/authors' },
    observe: [
      { check: 'route', path: '/authors/[slug]', kind: 'ssg', params: ['/authors/lin', '/authors/chen', '/authors/wang'], label: '建置報告：`/authors/[slug]` 是 ● SSG，三位作者的頁面在建置時產生' },
      { check: 'route', path: '/about', kind: 'static', label: '`app/(info)/about/page.tsx` 的網址是 `/about`（○ Static）：路由群組不出現在網址裡' },
      { do: 'input', selector: '#search', value: '海' },
      { do: 'click', selector: '#authors a[href="/authors/chen"]' },
      { check: 'text', selector: 'h1', text: '陳海風', label: '在搜尋欄打字，再點作者區的「陳海風」：頁面換成 `/authors/chen`' },
      { check: 'value', selector: '#search', value: '海', label: '`Link` 是用戶端導覽：根 layout 沒有重新產生，搜尋欄的字還在' },
      { check: 'route', path: '/authors/nobody', status: 404, label: '`dynamicParams = false`：不必造訪，建置時就知道沒有列出的 `/authors/nobody` 是 404' },
    ],
  },
  {
    id: 'fe15-ex-home-cart', title: '第二關的成果：首頁的推薦與購物車徽章',
    description: '首頁 `app/page.tsx` 是 Server Component，列出本週推薦的三本書，每本書旁邊是 Client Component `AddToCart`。頁首的購物車徽章 `CartBadge` 在根 layout 裡；兩者透過 `CartProvider`（Context）共用同一台購物車，`CartProvider` 在根 layout 包住頁首與每一頁。',
    files: page({
      'app/layout.tsx': rootLayout({ links: [['/', '首頁'], ['/books', '書目']], cart: true }),
      'app/page.tsx': HOME_PICKS,
      'app/books/page.tsx': BOOK_LIST,
      'components/CartProvider.tsx': CART_PROVIDER,
      'components/CartBadge.tsx': CART_BADGE,
      'components/AddToCart.tsx': ADD_TO_CART,
      'lib/cart.ts': CART,
      'lib/books.ts': BOOKS,
      'lib/types.ts': TYPES_BOOK,
      'lib/format.ts': FORMAT,
    }),
    observe: [
      { check: 'name', selector: '#picks li:nth-child(1) .add', text: '把《潮汐的故事》放進購物車', match: 'equals', label: '「放進購物車」的無障礙名稱帶著書名，三顆按鈕聽起來不一樣' },
      { do: 'click', selector: '#picks li:nth-child(1) .add' },
      { do: 'click', selector: '#picks li:nth-child(3) .add' },
      { do: 'click', selector: '#site a[href="/books"]' },
      { check: 'text', selector: '#count', text: '2', label: '在首頁放進兩本書，再點「書目」換頁：頁首的徽章仍然是 2 本' },
      { check: 'client', module: 'app/layout.tsx', shipped: false, label: '根 layout 畫了 `CartProvider`，自己仍然留在伺服器' },
      { check: 'client', module: 'components/CartProvider.tsx', shipped: true, label: '`CartProvider` 送到瀏覽器：state 在這裡' },
      { check: 'client', module: 'lib/format.ts', shipped: false, label: '價格在伺服器上寫好，`lib/format.ts` 沒有送到瀏覽器' },
    ],
  },
  {
    id: 'fe15-ex-stock', title: '第三關的成果：書頁上的庫存',
    description: '書頁在建置時做好；庫存隨時在變，所以由 Client Component `StockNote` 在瀏覽器裡向模擬伺服器問（100 毫秒後回答）。請求的三種狀態寫成 `lib/types.ts` 的判別聯集 `RequestState<T>`，`stockText` 用 `switch` 依狀態寫出文字。預覽從 `/books/1` 開始。',
    files: page({
      'app/layout.tsx': rootLayout({ links: [['/', '首頁'], ['/books', '書目']] }),
      'app/page.tsx': HOME,
      'app/books/[id]/page.tsx': STOCK_BOOK_PAGE,
      'components/StockNote.tsx': STOCK_NOTE,
      'lib/books.ts': BOOKS,
      'lib/types.ts': TYPES_DONE,
    }),
    setup: { url: '/books/1', api: [{ path: '/api/stock/1', body: { left: 3 } }] },
    observe: [
      { check: 'text', selector: '#stock', text: '正在確認庫存…', label: '剛打開書頁：狀態是 `loading`，顯示「正在確認庫存…」' },
      { do: 'wait', ms: 100 },
      { check: 'text', selector: '#stock', text: '還有 3 本', label: '伺服器回答之後：狀態是 `success`，`data.left` 是 3' },
      { check: 'types', clean: true, label: '所有模組都沒有型別錯誤' },
      { check: 'types', rejects: "import type { RequestState } from '@/lib/types';\n\nexport function peek(state: RequestState<number>) {\n  return state.data;\n}", code: 2339, label: '沒有先看 `status` 就讀 `state.data`：TS2339，載入中與失敗的狀態沒有 `data`' },
      { check: 'client', module: 'lib/types.ts', shipped: false, label: '`StockNote` 只從 `lib/types.ts` 匯入型別：型別在轉譯時拿掉，這個模組沒有送到瀏覽器' },
    ],
  },
  {
    id: 'fe15-ex-account', title: '第四關的成果：我的帳號',
    description: '「我的帳號」有兩個 Client Component：修改暱稱的表單（2 到 12 個字），以及「清除瀏覽紀錄」，按下時用 `ConfirmDialog` 先確認。`ConfirmDialog` 用 ref 與 Effect 開關原生的 `<dialog>`。預覽從 `/account` 開始。',
    files: page({
      'app/layout.tsx': rootLayout({ links: [['/', '首頁'], ['/account', '我的帳號']] }),
      'app/page.tsx': HOME,
      'app/account/page.tsx': ACCOUNT_PAGE,
      'components/NicknameForm.tsx': NICKNAME_FORM,
      'components/ClearHistory.tsx': CLEAR_HISTORY,
      'components/ConfirmDialog.tsx': CONFIRM_DIALOG,
    }),
    setup: { url: '/account' },
    observe: [
      { do: 'input', selector: '#nickname', value: '島' },
      { do: 'click', selector: '#save' },
      { check: 'focus', selector: '#nickname', label: '暱稱只打一個字就儲存：焦點回到「暱稱」欄位' },
      { check: 'attr', selector: '#nickname', name: 'aria-describedby', value: 'nickname-error', label: '欄位的 `aria-describedby` 指向錯誤訊息 `#nickname-error`，螢幕閱讀器會接著唸出原因' },
      { do: 'click', selector: '#clear-history' },
      { check: 'focus', selector: 'dialog:modal #confirm-cancel', label: '按「清除瀏覽紀錄」：對話框以強制回應的方式開啟，焦點在「取消」' },
      { check: 'name', selector: 'dialog', text: '要清除瀏覽紀錄嗎？', label: '對話框的無障礙名稱是它的標題' },
      { do: 'key', selector: '#confirm-cancel', key: 'Escape' },
      { check: 'focus', selector: '#clear-history', label: '按 Escape：對話框關閉，焦點回到「清除瀏覽紀錄」' },
    ],
  },
  {
    id: 'fe15-ex-tests', title: '第五關的成果：書評規則與購物車徽章的測試',
    description: '測試頁面：模組的名稱沒有資料夾，彼此用 `./` 匯入。reviews.test.ts 是 `validateReview` 與 `toRating` 的單元測試；cart-ui.test.tsx 把 `CartProvider`、`CartBadge` 與 `AddToCart` 一起畫出來，像使用者一樣點兩次按鈕，再看徽章。這一頁沒有畫面，結果在「測試結果」面板。',
    files: { html: '', modules: {
      'types.ts': TYPES_FLAT,
      'reviews.ts': REVIEW_RULES_FLAT,
      'cart.ts': CART_FLAT,
      'CartProvider.tsx': flat(CART_PROVIDER),
      'CartBadge.tsx': flat(CART_BADGE),
      'AddToCart.tsx': flat(ADD_TO_CART),
      'reviews.test.ts': REVIEW_RULES_TEST,
      'cart-ui.test.tsx': CART_UI_TEST,
    } },
    observe: [
      { check: 'tests', pass: true, min: 5, label: '五個測試全部通過' },
      { check: 'tests', pass: true, name: '剛好 10 個字', label: '邊界情況「剛好 10 個字可以，9 個字不行」通過' },
      { check: 'tests', pass: true, name: '購物車徽章 >', label: '整合三個元件的測試通過：按鈕是以角色與名稱找到的' },
      { check: 'types', clean: true, label: '所有模組都沒有型別錯誤' },
    ],
  },
  {
    id: 'fe15-ex-render', title: '最後一節：建置報告與串流',
    description: '整個網站的路由：首頁與書目在建置時產生，書頁有 `generateStaticParams`，「我的帳號」讀取 `cookies()`，下面的「為你推薦」由 async 的 Server Component `Recommendations` 向比較慢的推薦服務要資料（1 秒），外面包著 `<Suspense>`。這位讀者的瀏覽器帶著 Cookie `reader=阿潮`。',
    files: page({
      'app/layout.tsx': rootLayout({ links: [['/', '首頁'], ['/books', '書目'], ['/account', '我的帳號']] }),
      'app/page.tsx': HOME,
      'app/books/page.tsx': BOOK_LIST,
      'app/books/[id]/page.tsx': BOOK_PAGE,
      'app/account/page.tsx': RENDER_ACCOUNT,
      'components/Recommendations.tsx': RENDER_RECS,
      'lib/books.ts': BOOKS,
      'lib/types.ts': TYPES_BOOK,
    }),
    setup: { cookies: { reader: '阿潮' }, api: [{ path: '/api/recommendations', body: ['海風與燈塔', '珊瑚礁的一天'], delay: 1000 }] },
    observe: [
      { check: 'route', path: '/books/[id]', kind: 'ssg', params: ['/books/1', '/books/2', '/books/3'], label: '建置報告：`/books/[id]` 是 ● SSG' },
      { check: 'route', path: '/account', kind: 'dynamic', label: '`/account` 讀取了 `cookies()`，是 ƒ Dynamic' },
      { do: 'click', selector: '#site a[href="/account"]' },
      { check: 'text', selector: 'h1', text: '阿潮的帳號', label: '點「我的帳號」：讀者的名字立刻出現' },
      { check: 'text', selector: '#recs-fallback', text: '正在挑選推薦的書…', label: '推薦還沒到：`<Suspense>` 先顯示 fallback' },
      { do: 'wait', ms: 1000 },
      { check: 'count', selector: '#recs li', count: 2, label: '1 秒後推薦到了，換成兩本書' },
    ],
  },
];

// ---- exercise 1: routes and layouts --------------------------------------------------------------------------------

const X1_ROOT = rootLayout({ links: [['/', '首頁'], ['/books', '書目']], search: true });
const X1_BOOK_STARTER = code`
import { getBook } from '@/lib/books';

export default function BookPage({ params }: PageProps<'/books/[id]'>) {
  const book = getBook(params.id);
  if (!book) return <p>沒有這本書。</p>;
  return (
    <article>
      <h1>{book.title}</h1>
      <p>{book.author} 著</p>
    </article>
  );
}`;
const X1_NOT_FOUND_STARTER = code`
export default function NotFound() {
  return <h1>找不到這個頁面</h1>;
}`;
const X1_NO_DYNAMIC_PARAMS = swap(BOOK_PAGE, '// 沒有列在 generateStaticParams 的編號：404\nexport const dynamicParams = false;\n\n', '');
const x1 = (list: string, book: string, missing: string): WebFilesPart => ({ modules: { 'app/books/page.tsx': list, 'app/books/[id]/page.tsx': book, 'app/not-found.tsx': missing } });

// ---- exercise 2: the server/client split ---------------------------------------------------------------------------

const X2_PAGE_STARTER = bookPage(["import AddToCart from '@/components/AddToCart';", "import { formatPrice } from '@/lib/format';"], ['<AddToCart book={book} format={formatPrice} />']);
const X2_PAGE = bookPage(["import AddToCart from '@/components/AddToCart';", "import { formatPrice } from '@/lib/format';"], ['<p id="price">{formatPrice(book.price)}</p>', '<AddToCart book={book} />']);
const X2_PAGE_BOOK_ONLY = bookPage(["import AddToCart from '@/components/AddToCart';"], ['<AddToCart book={book} />']);
const X2_CART_STARTER = code`
'use client';

import { useState } from 'react';
import type { Book } from '@/lib/types';

interface AddToCartProps {
  book: Book;
  format: (price: number) => string;
}

// 數量記在按鈕自己的 state 裡：頁首的購物車徽章看不到它
export default function AddToCart({ book, format }: AddToCartProps) {
  const [count, setCount] = useState(0);
  return (
    <p>
      <span id="price">{format(book.price)}</span>
      <button type="button" className="add" onClick={() => setCount(count + 1)}>
        放進購物車
      </button>
      {count > 0 && <span> 已加入 {count} 本</span>}
    </p>
  );
}`;
const X2_CART_IMPORTS_FORMAT = code`
'use client';

import { useCart } from '@/components/CartProvider';
import { formatPrice } from '@/lib/format';
import type { Book } from '@/lib/types';

export default function AddToCart({ book }: { book: Book }) {
  const { dispatch } = useCart();
  return (
    <p>
      <span id="price">{formatPrice(book.price)}</span>
      <button type="button" className="add" aria-label={'把《' + book.title + '》放進購物車'}
        onClick={() => dispatch({ type: 'add', book })}>
        放進購物車
      </button>
    </p>
  );
}`;
const X2_CART_LOCAL = code`
'use client';

import { useState } from 'react';
import type { Book } from '@/lib/types';

export default function AddToCart({ book }: { book: Book }) {
  const [count, setCount] = useState(0);
  return (
    <p>
      <button type="button" className="add" aria-label={'把《' + book.title + '》放進購物車'}
        onClick={() => setCount(count + 1)}>
        放進購物車
      </button>
      {count > 0 && <span> 已加入 {count} 本</span>}
    </p>
  );
}`;
const X2_FIXED = page({
  'app/layout.tsx': rootLayout({ links: [['/', '首頁'], ['/books', '書目']], cart: true }),
  'app/page.tsx': HOME,
  'app/books/page.tsx': BOOK_LIST,
  'components/CartProvider.tsx': CART_PROVIDER,
  'components/CartBadge.tsx': CART_BADGE,
  'lib/cart.ts': CART,
  'lib/books.ts': BOOKS,
  'lib/types.ts': TYPES_BOOK,
  'lib/format.ts': FORMAT,
});
const x2 = (bookFile: string, button: string): WebFilesPart => ({ modules: { 'app/books/[id]/page.tsx': bookFile, 'components/AddToCart.tsx': button } });

// ---- exercise 3: types -------------------------------------------------------------------------------------------

const X3_TYPES_STARTER = code`
// 島嶼書店的資料型別
export interface Book {
  id: string;
  title: string;
  author: string;
  price: number;
}

export interface Review {
  id: number;
  reader: string;
  rating: number;
  text: string;
}

// 三種狀態擠在同一個物件裡：哪一種狀態有哪些欄位，型別說不出來
export interface RequestState<T> {
  status: string;
  data?: T;
  message?: string;
}`;
const X3_TYPES_NUMBER_RATING = swap(TYPES_DONE, '  rating: Rating;', '  rating: number;');
const X3_TYPES_OPTIONAL_DATA = swap(TYPES_DONE,
  "export type RequestState<T> =\n  | { status: 'loading' }\n  | { status: 'success'; data: T }\n  | { status: 'error'; message: string };",
  "export interface RequestState<T> {\n  status: 'loading' | 'success' | 'error';\n  data?: T;\n  message?: string;\n}");
const X3_LIST_STARTER = reviewList({ loose: true });
const X3_FIXED = page({
  'app/layout.tsx': rootLayout({ links: [['/', '首頁'], ['/books', '書目']] }),
  'app/page.tsx': HOME,
  'app/books/[id]/page.tsx': REVIEWS_BOOK_PAGE,
  'components/Reviews.tsx': REVIEWS_STAGE3,
  'lib/books.ts': BOOKS,
});
const x3 = (types: string, list: string): WebFilesPart => ({ modules: { 'lib/types.ts': types, 'components/ReviewList.tsx': list } });

// ---- exercise 4: the form and the dialog ---------------------------------------------------------------------------

const X4_FIXED = page({
  'app/layout.tsx': rootLayout({ links: [['/', '首頁'], ['/books', '書目']] }),
  'app/page.tsx': HOME,
  'app/books/[id]/page.tsx': REVIEWS_BOOK_PAGE,
  'components/Reviews.tsx': REVIEWS_STAGE4,
  'components/ReviewList.tsx': reviewList({ empty: true, remove: true }),
  'lib/books.ts': BOOKS,
  'lib/types.ts': TYPES_DONE,
  'lib/reviews.ts': REVIEW_RULES,
});
const x4 = (form: string, dialog: string): WebFilesPart => ({ modules: { 'components/ReviewForm.tsx': form, 'components/ConfirmDialog.tsx': dialog } });
const REVIEW_TEXT = '讀完很想去海邊走一走，推薦給大家。';

const exercises: WebExercise[] = [
  {
    id: 'fe15-x-routes', title: '第一關：書目、書頁與找不到的頁面',
    statement: '`app/layout.tsx`、`app/page.tsx`、`lib/types.ts` 與 `lib/books.ts` 不能改；根 layout 的頁首有網站的導覽與一個搜尋欄 `#search`，`lib/books.ts` 匯出書的陣列 `BOOKS` 與 `getBook(id)`。請完成三個檔案。（一）書目 `app/books/page.tsx`：`h1` 是「全部的書」，下面的 `<ul id="list">` 替 `BOOKS` 裡的每一本書放一個 `li`，裡面是連到 `/books/編號` 的連結，文字是書名；從書目換到書頁時，頁首搜尋欄的字要留著。（二）書頁 `app/books/[id]/page.tsx`：現在直接讀 `params.id`，編譯器回報 TS2339，每一本書都顯示「沒有這本書。」。請正確取出編號；在建置時產生 `BOOKS` 裡每一本書的頁面（從 `BOOKS` 算出來，不要手寫編號）；沒有列出的編號一律回應 404；畫面維持 `h1` 書名與作者那一行。（三）根目錄的 `app/not-found.tsx`：`h1`「找不到這個頁面」之外，加上一個 `id` 是 `back`、文字是「回到書目」、連到 `/books` 的連結，回到書目時搜尋欄的字也要留著。檢查會看型別、建置報告，在搜尋欄打字後從書目點一本書，再前往 `/books/9` 並點「回到書目」；另一個頁面換一份書單，並確認不必造訪就知道沒有列出的編號是 404。',
    hints: [
      '書頁的 `params` 是 Promise：頁面寫成 `async` 函式，先 `const { id } = await params;`。`getBook` 可能回傳 `undefined`，查不到時呼叫 `next/navigation` 的 `notFound()`，之後的 `book` 就是 `Book`。',
      '「建置時產生每一本書」是匯出 `generateStaticParams`，回傳 `BOOKS.map(book => ({ id: book.id }))`；「沒有列出的一律 404」是另一行區段設定：`export const dynamicParams = false;`。',
      '書目與 not-found 的連結都用 `import Link from \'next/link\';`：`<Link href={\'/books/\' + book.id}>{book.title}</Link>`、`<Link href="/books" id="back">回到書目</Link>`。普通的 `<a>` 會整頁重新載入，搜尋欄的字就不見了。',
    ],
    explanation: '書頁照 FE10 的寫法：`params` 是 Promise，`await` 之後才拿到 `id`；`generateStaticParams` 從 `BOOKS` 算出每一本書的 `{ id }`，建置報告把 `/books/[id]` 標成 ● SSG，書單變了，下一次建置就跟著產生新的頁面；`dynamicParams = false` 讓沒有列出的編號在建置時就確定是 404，顯示根目錄的 `not-found.tsx`。`if (!book) notFound();` 同時是型別的窄化：`notFound()` 的回傳型別是 `never`，之後的 `book.title` 不必再寫 `?.`。書目與「回到書目」都用 `Link`：用戶端導覽保留根 layout，搜尋欄是同一個元素，打的字留著。查不到書時改成回傳一段 `<p>`，或把型別寫成 `{ params: Promise<{ id: string }> }`，也都正確：沒有列出的編號根本不會產生頁面。',
    fixed: page({ 'app/layout.tsx': X1_ROOT, 'app/page.tsx': HOME, 'lib/types.ts': TYPES_BOOK, 'lib/books.ts': BOOKS }),
    starter: x1(BOOK_LIST_ANCHOR, X1_BOOK_STARTER, X1_NOT_FOUND_STARTER),
    solution: x1(BOOK_LIST, BOOK_PAGE, notFoundPage('/books', '回到書目')),
    steps: [
      { check: 'types', clean: true, label: '所有模組都沒有型別錯誤' },
      { check: 'route', path: '/books/[id]', kind: 'ssg', params: ['/books/1', '/books/2', '/books/3'], label: '建置報告：`/books/[id]` 是 ● SSG，產生了 `BOOKS` 裡每一本書的路徑' },
      { do: 'navigate', path: '/books' },
      { do: 'input', selector: '#search', value: '潮' },
      { do: 'click', selector: '#list a[href="/books/2"]' },
      { check: 'text', selector: 'h1', text: '島嶼植物圖鑑', label: '在搜尋欄打字，再從書目點「島嶼植物圖鑑」：換到 `/books/2`，`h1` 是書名' },
      { check: 'value', selector: '#search', value: '潮', label: '換頁之後，頁首搜尋欄的字還在' },
      { do: 'navigate', path: '/books/9' },
      { check: 'text', selector: 'h1', text: '找不到這個頁面', label: '前往 `/books/9`：顯示根目錄的 not-found 畫面' },
      { do: 'click', selector: '#back' },
      { check: 'text', selector: 'h1', text: '全部的書', label: '點「回到書目」回到 `/books`' },
    ],
    variants: [{
      title: '另一份書單',
      fixed: { modules: { 'lib/books.ts': booksModule(OTHER) } },
      steps: [
        { check: 'route', path: '/books/[id]', kind: 'ssg', params: ['/books/4', '/books/7', '/books/12'], label: '產生三本書的路徑' },
        { check: 'route', path: '/books/2', status: 404, label: '不必造訪，建置時就知道這份書單沒有的 `/books/2` 是 404' },
        { do: 'navigate', path: '/books' },
        { do: 'click', selector: '#list a[href="/books/12"]' },
        { check: 'text', selector: 'h1', text: '漁港的四季', label: '`/books/12` 的書名' },
        { do: 'input', selector: '#search', value: '海' },
        { do: 'navigate', path: '/books/2' },
        { do: 'click', selector: '#back' },
        { check: 'value', selector: '#search', value: '海', label: '從 not-found 點「回到書目」之後，搜尋欄的字還在' },
      ],
    }],
    mistakes: [
      {
        files: x1(BOOK_LIST, X1_NO_DYNAMIC_PARAMS, notFoundPage('/books', '回到書目')),
        why: '少了 `export const dynamicParams = false;`。它的預設值是 `true`：沒有列出的 `/books/9` 不是在建置時就確定是 404，而是有人造訪時才在請求時產生，由 `notFound()` 回應 404。畫面看起來一樣，但每一個亂打的編號都要伺服器在請求時再跑一次頁面；書單完整時，就讓其他編號在建置時就確定是 404。',
      },
      {
        files: x1(BOOK_LIST_ANCHOR, BOOK_PAGE, notFoundPage('/books', '回到書目')),
        why: '書目的連結寫成普通的 `<a>`：點它是整頁重新載入，根 layout 從頭產生，頁首搜尋欄的字就不見了（在這裡的預覽也一樣）。站內的連結要用 `next/link` 的 `Link`。',
      },
      {
        files: x1(BOOK_LIST, BOOK_PAGE, notFoundPage('/books', '回到書目', 'a')),
        why: '書目改用 `Link` 了，not-found 的「回到書目」卻是普通的 `<a>`：從找不到的頁面回到書目時整頁重新載入，搜尋欄的字一樣消失。每一個站內的連結都要用 `Link`，包括找不到頁面時的那一個。',
      },
    ],
  },
  {
    id: 'fe15-x-cart', title: '第二關：書頁留在伺服器，購物車大家共用',
    statement: '除了 `app/books/[id]/page.tsx` 與 `components/AddToCart.tsx`，其他檔案都不能改。根 layout 用 `CartProvider` 包住頁首與每一頁；頁首的 `CartBadge` 用 `useCart()` 讀購物車，把總本數寫在 `#count`。`useCart()`（從 `@/components/CartProvider` 匯入）回傳 `{ cart, dispatch }`，加入一本書是 `dispatch({ type: \'add\', book })`。現在書頁把 `formatPrice` 這個函式當作 props 傳給 Client Component `AddToCart`，模型回報錯誤，整頁沒有畫出來；而且 `AddToCart` 把數量記在自己的 state 裡，頁首的徽章不會變。請修改：（一）書頁仍是 Server Component，在伺服器上用 `formatPrice` 寫好價格，顯示在 `<p id="price">`（例如「NT$ 320」），傳給 `AddToCart` 的只有 `book`；（二）`AddToCart` 是一顆 `class` 為 `add` 的按鈕，文字是「放進購物車」，無障礙名稱是「把《書名》放進購物車」，按下時把這本書加進共用的購物車。`lib/format.ts` 與 `lib/books.ts` 都不送到瀏覽器。檢查從 `/books/1` 開始：看價格、按「放進購物車」，經由書目換到另一本書再按一次，徽章要是 2，再看送到瀏覽器的模組；另一個頁面換一份書單。',
    hints: [
      '先看模型找到的錯誤：函式不能從 Server Component 交給 Client Component。價格不會隨點擊改變，在書頁就把 `formatPrice(book.price)` 算好、畫在 `<p id="price">` 裡，`AddToCart` 只收 `book`。',
      '頁首的徽章看的是 `CartProvider` 裡的 state，不是按鈕自己的 `useState`：在 `AddToCart` 裡 `const { dispatch } = useCart();`，按下時 `dispatch({ type: \'add\', book })`。',
      '`AddToCart` 從 `@/lib/types` 只匯入型別 `Book`；按鈕寫成 `<button type="button" className="add" aria-label={\'把《\' + book.title + \'》放進購物車\'} onClick={() => dispatch({ type: \'add\', book })}>放進購物車</button>`。',
    ],
    explanation: '書頁是 Server Component：它在建置時拿到書、寫好價格，`lib/books.ts` 與 `lib/format.ts` 都只在伺服器執行。跨過邊界的只有可以序列化的資料：`book` 是一般的物件；函式不能傳，程式碼要經由 `import` 才能到瀏覽器，而這裡根本不需要：價格不隨點擊改變，在伺服器寫好就好（FE11 的練習裡小計隨點擊改變，那時格式化才要在瀏覽器做）。購物車的 state 不能放在按鈕裡：頁首的徽章在根 layout，和書頁只有共同的祖先是根 layout，而根 layout 是 Server Component，所以 state 提升到包住頁首與 `children` 的 `CartProvider`（FE06 的提升 state、FE09 的 Context），按鈕用 `useCart()` 拿到 `dispatch`。`CartProvider` 在根 layout 裡，`Link` 換頁時不重新渲染，換到另一本書時購物車還在。按鈕的名稱帶著書名，一頁有好幾顆時也聽得出差別。把 `dispatch` 包成 `add(book)` 之類的函式由 `useCart()` 提供，也一樣正確。',
    fixed: X2_FIXED,
    setup: { url: '/books/1' },
    starter: x2(X2_PAGE_STARTER, X2_CART_STARTER),
    solution: x2(X2_PAGE, ADD_TO_CART),
    steps: [
      { check: 'model-error', match: 'absent', label: '模型沒有回報任何錯誤' },
      { check: 'text', selector: '#price', text: 'NT$ 320', label: '書頁的 `#price` 顯示寫好的價格' },
      { do: 'click', selector: 'article .add' },
      { check: 'text', selector: '#count', text: '1', label: '按「放進購物車」：頁首徽章的 `#count` 變成 1' },
      { do: 'click', selector: '#site a[href="/books"]' },
      { do: 'click', selector: '#list a[href="/books/3"]' },
      { do: 'click', selector: 'article .add' },
      { check: 'text', selector: '#count', text: '2', label: '經由書目換到另一本書再按一次：徽章是 2，換頁沒有清掉購物車' },
      { check: 'client', module: 'app/books/[id]/page.tsx', shipped: false, label: '書頁 `app/books/[id]/page.tsx` 留在伺服器' },
      { check: 'client', module: 'lib/format.ts', shipped: false, label: '價格的格式化 `lib/format.ts` 留在伺服器' },
    ],
    variants: [{
      title: '另一份書單',
      fixed: { modules: { 'lib/books.ts': booksModule(OTHER) } },
      setup: { url: '/books/7' },
      steps: [
        { check: 'route', path: '/books/[id]', kind: 'ssg', params: ['/books/4', '/books/7', '/books/12'], label: '書頁仍是 ● SSG' },
        { check: 'text', selector: '#price', text: 'NT$ 420', label: '價格' },
        { check: 'name', selector: 'article .add', text: '把《珊瑚礁的一天》放進購物車', match: 'equals', label: '按鈕的無障礙名稱帶著書名' },
        { do: 'click', selector: 'article .add' },
        { do: 'click', selector: 'article .add' },
        { check: 'text', selector: '#count', text: '2', label: '同一本按兩次，徽章是 2' },
        { check: 'client', module: 'lib/books.ts', shipped: false, label: '書的資料 `lib/books.ts` 留在伺服器' },
      ],
    }],
    mistakes: [
      {
        files: x2(X2_PAGE_BOOK_ONLY, X2_CART_IMPORTS_FORMAT),
        why: '不再傳函式，改由 `AddToCart` 自己匯入 `formatPrice` 來顯示價格：錯誤消失了，`lib/format.ts` 卻跟著送到瀏覽器。價格不會隨點擊改變，沒有理由在瀏覽器裡格式化；在書頁（伺服器）寫好，按鈕只負責加入購物車。',
      },
      {
        files: x2(X2_PAGE, X2_CART_LOCAL),
        why: '函式的錯誤修好了，按鈕卻還是把數量記在自己的 `useState` 裡：按了之後只有按鈕知道，頁首的徽章一直是 0，換一本書時那份 state 也跟著書頁重新產生。要共用的 state 放在 `CartProvider`，按鈕用 `useCart()` 的 `dispatch` 改它。',
      },
      {
        files: x2("'use client';\n\n" + X2_PAGE, ADD_TO_CART),
        why: '在書頁第一行加上 `\'use client\'`，想讓整頁都在瀏覽器執行：書頁匯出了 `generateStaticParams` 與 `dynamicParams` 這些區段設定，它們只能寫在 Server Component 的路由檔，模型回報建置錯誤。就算拿掉它們，整頁連同 `lib/books.ts` 與 `lib/format.ts` 也都會送到瀏覽器。`\'use client\'` 只寫在需要互動的葉子 `AddToCart` 上。',
      },
    ],
  },
  {
    id: 'fe15-x-types', title: '第三關：書評的型別與四種畫面',
    statement: '除了 `lib/types.ts` 與 `components/ReviewList.tsx`，其他檔案都不能改。書頁在建置時做好；書評常常變，由 Client Component `Reviews` 在瀏覽器裡向模擬伺服器要（100 毫秒後回答），把請求的狀態存成 `RequestState<Review[]>`，交給 `ReviewList` 畫出來。現在 `lib/types.ts` 的型別太寬鬆，編譯器什麼都擋不下來。請把 `lib/types.ts` 改成：`Book` 的 `id` 建立之後不能再改（其餘欄位不變）；`Review` 有 `id`（數字）、`reader`、`text`（字串）與 `rating`，`rating` 只能是 1 到 5 的整數；`RequestState<T>` 是三種狀態的判別聯集：`{ status: \'loading\' }`、`{ status: \'success\'; data: T }`、`{ status: \'error\'; message: string }`。再完成 `ReviewList` 的四種畫面：載入中是 `<p role="status">正在載入書評…</p>`；失敗是 `<p role="alert">`，文字以「無法載入書評：」開頭並接上 `message`；成功但沒有書評時是 `<p id="no-reviews">還沒有書評。</p>`；有書評時是 `<ul id="review-list">`，每一則一個 `li`，文字是「暱稱（評分／5）：內容」，例如「阿潮（5／5）：讀完好想去海邊。」。檢查會試幾種錯的用法、看剛打開與伺服器回答之後的畫面；另外三個頁面的伺服器分別回應 500、回答空的清單、回答另一本書的書評。',
    hints: [
      '先改型別：`readonly id: string;`；評分寫成字面值的聯集 `1 | 2 | 3 | 4 | 5`（可以先取名 `type Rating = …`）；`RequestState<T>` 用 `|` 接起三種物件型別，每一種只有它自己的欄位。',
      '型別改好之後，`ReviewList` 用 `switch (state.status)` 分開處理：在 `case \'success\'` 裡 `state.data` 才一定存在，不需要 `!`。`data` 是空陣列時先回傳「還沒有書評。」。',
      '`case \'error\': return <p role="alert">無法載入書評：{state.message}</p>;`；`default` 裡寫 `const unexpected: never = state;` 再丟出錯誤，將來多一種狀態時編譯器會提醒你。',
    ],
    explanation: '寬鬆的型別讓每個欄位都「可能有」，編譯器只好什麼都放行：成功卻沒有 `data`、評分是 6、改掉書的編號，都不會被擋下。判別聯集把「哪一種狀態有哪些欄位」寫進型別（FE03）：`status` 是 `success` 時一定有 `data`，是 `error` 時一定有 `message`，`switch` 依 `status` 窄化之後，每個 `case` 只能用那一種狀態的欄位。字面值的聯集 `1 | 2 | 3 | 4 | 5` 讓評分只能是這五個數字，`readonly` 讓書的編號建立之後不能再指定。畫面照 FE08 的四種狀態：載入中用 `role="status"`，失敗用 `role="alert"`，空的清單另外說明，有資料才畫清單。型別在轉譯時就被拿掉了：伺服器送來的 JSON 不會被檢查，型別保護的是你自己的程式怎麼使用這些資料。用 `if` 依序判斷取代 `switch`、把評分寫成 `type Rating` 再用在 `Review` 裡，也都正確。',
    fixed: X3_FIXED,
    setup: { url: '/books/1', api: [reviewsRoute('1', BOOK1_REVIEWS)] },
    starter: x3(X3_TYPES_STARTER, X3_LIST_STARTER),
    solution: x3(TYPES_DONE, REVIEW_LIST_DONE),
    steps: [
      { check: 'types', clean: true, label: '所有模組都沒有型別錯誤' },
      { check: 'types', rejects: "import type { Book } from '@/lib/types';\n\nexport function rename(book: Book) {\n  book.id = '9';\n}", code: 2540, label: '改掉一本書的 `id`：被編譯器擋下（TS2540）' },
      { check: 'types', rejects: "import type { Review } from '@/lib/types';\n\nexport const review: Review = { id: 1, reader: '小帆', rating: 6, text: '好看' };", code: 2322, label: '評分是 6 的書評：被編譯器擋下（TS2322）' },
      { check: 'types', rejects: "import type { RequestState, Review } from '@/lib/types';\n\nexport const state: RequestState<Review[]> = { status: 'success' };", code: 2322, label: '成功的狀態卻沒有 `data`：被編譯器擋下（TS2322）' },
      { check: 'text', selector: '#reviews [role="status"]', text: '正在載入書評…', label: '剛打開書頁：書評區顯示「正在載入書評…」' },
      { do: 'wait', ms: 100 },
      { check: 'count', selector: '#review-list li', count: 2, label: '伺服器回答之後：`#review-list` 列出兩則書評' },
    ],
    variants: [
      {
        title: '伺服器回應 500',
        setup: { url: '/books/1', api: [reviewsRoute('1', { error: '伺服器忙碌中' }, 500)] },
        steps: [
          { do: 'wait', ms: 100 },
          { check: 'text', selector: '#reviews [role="alert"]', text: '無法載入書評：', match: 'includes', label: '顯示「無法載入書評：」與原因' },
          { check: 'count', selector: '#review-list', count: 0, label: '沒有書評的清單' },
        ],
      },
      {
        title: '還沒有任何書評',
        setup: { url: '/books/1', api: [reviewsRoute('1', [])] },
        steps: [
          { do: 'wait', ms: 100 },
          { check: 'text', selector: '#no-reviews', text: '還沒有書評。', label: '顯示「還沒有書評。」' },
          { check: 'count', selector: '#review-list', count: 0, label: '沒有空的清單' },
        ],
      },
      {
        title: '另一本書的書評',
        setup: { url: '/books/2', api: [reviewsRoute('2', BOOK2_REVIEWS)] },
        steps: [
          { do: 'wait', ms: 100 },
          { check: 'text', selector: '#review-list li', text: '海鷗（4／5）：認識了好多海岸植物。', label: '每一則是「暱稱（評分／5）：內容」' },
        ],
      },
    ],
    mistakes: [
      {
        files: x3(TYPES_DONE, reviewList({})),
        why: '型別都對了，`ReviewList` 卻少了「成功但是沒有書評」這一種畫面：伺服器回答空的清單時，書評區只剩一個空的 `ul`，讀者不知道是還在載入、壞掉了，還是真的沒有書評。成功的狀態要再分成有資料與沒有資料兩種畫面。',
      },
      {
        files: x3(X3_TYPES_NUMBER_RATING, REVIEW_LIST_DONE),
        why: '`rating` 寫成 `number`：評分 6、0、3.5 都會被接受，畫面上就可能出現「6／5」。評分只有五種可能，用字面值的聯集 `1 | 2 | 3 | 4 | 5` 寫進型別，錯的值在編譯時就被擋下。',
      },
      {
        files: x3(X3_TYPES_OPTIONAL_DATA, REVIEW_LIST_DONE),
        why: '`status` 改成三個字面值了，`data` 與 `message` 卻仍是可選的欄位、放在同一個物件裡：`{ status: \'success\' }` 沒有 `data` 也被接受，`status` 和其他欄位之間沒有關係，`ReviewList` 裡的 `state.data` 在 `case \'success\'` 也還是「可能是 `undefined`」。要寫成三種物件型別的聯集，成功的那一種一定有 `data`，失敗的那一種一定有 `message`。',
      },
    ],
  },
  {
    id: 'fe15-x-review-form', title: '第四關：寫書評的表單與刪除前的確認',
    statement: '除了 `components/ReviewForm.tsx` 與 `components/ConfirmDialog.tsx`，其他檔案都不能改。書頁的書評區（`Reviews`）會把新書評加進清單，按某一則的「刪除」時用 `ConfirmDialog` 先確認；確認刪除之後，焦點由 `Reviews` 移到書評區的標題 `#reviews-title`。`lib/reviews.ts` 的 `validateReview(draft)` 回傳錯誤物件：有錯的欄位才有訊息（`reader`、`text`）。（一）`ReviewForm`：現在送出時會檢查並顯示訊息，但欄位沒有標成有錯，焦點也沒有移動。請讓每個有錯的欄位（`#reader`、`#text`）加上 `aria-invalid="true"`，並用 `aria-describedby` 指向它的訊息，訊息元素的 `id` 是欄位的 `id` 加上 `-error`（`reader-error`、`text-error`）；焦點移到第一個有錯的欄位（先暱稱、再書評）；都正確才呼叫 `onAdd`。（二）`ConfirmDialog`：現在用 `<dialog open={open}>` 顯示，不是強制回應的。請改成 `open` 變成 `true` 時用 `showModal()` 開啟、變成 `false` 時用 `close()` 關閉（有型別的 ref 與 Effect），開啟後焦點在第一顆按鈕「取消」`#confirm-cancel`；對話框的無障礙名稱用 `aria-labelledby` 指向標題 `#confirm-title`；按「取消」或 Escape 關閉後焦點回到剛才按的「刪除」，而且要讓 `Reviews` 知道對話框關了，下一次才開得起來。檢查從 `/books/1` 開始，等書評載入之後操作表單與刪除；另一個頁面打開另一本書。',
    hints: [
      '表單：欄位寫 `aria-invalid={errors.reader ? true : undefined}` 與 `aria-describedby={errors.reader ? \'reader-error\' : undefined}`，訊息寫成 `<p id="reader-error" className="error">`。焦點要用這一次 `validateReview` 的結果決定：`setErrors` 之後畫面還沒更新，去畫面上找 `[aria-invalid="true"]` 只會找到上一次的錯誤。',
      '`const readerRef = useRef<HTMLInputElement>(null);` 交給 `<input ref={readerRef}>`（書評是 `HTMLTextAreaElement`），有錯時 `readerRef.current?.focus()` 並 `return`，不呼叫 `onAdd`。',
      '對話框：`const dialogRef = useRef<HTMLDialogElement>(null);`，`useEffect` 依 `[open]` 呼叫 `showModal()` 或 `close()`，不要再寫 `open={open}`；`<dialog>` 加上 `aria-labelledby="confirm-title"` 與 `onClose={onClose}`：Escape 是瀏覽器關掉的，`Reviews` 要靠 `close` 事件才知道。',
    ],
    explanation: '表單照 FE07：`validateReview` 的結果有兩個用途，存進 state 讓下一次渲染畫出訊息、`aria-invalid` 與 `aria-describedby`，同時在這一次的處理函式裡決定焦點與要不要呼叫 `onAdd`。焦點移到第一個有錯的欄位，螢幕閱讀器會唸出欄位名稱，接著唸出 `aria-describedby` 指向的原因。對話框照 FE13：`<dialog>` 一直在畫面裡，Effect 依 `open` 呼叫 `showModal()` 與 `close()`，強制回應、焦點移進去、背景不能操作、關閉後焦點回到開啟它的按鈕，都由瀏覽器處理。`onClose` 是反方向的同步：按 Escape 時是瀏覽器關閉了對話框，`close` 事件經由 `onClose` 讓 `Reviews` 把 `pending` 設回 `null`；少了它，再按同一則的「刪除」時 state 沒有改變，Effect 不會再執行，對話框再也打不開。確認刪除後，那一則連同它的按鈕一起消失，`Reviews` 把焦點交給書評區的標題，讀者不會掉回頁面的最開頭。用陣列加 `find` 找第一個有錯的欄位，或用 `onCancel` 接住 Escape 送出的 `cancel` 再呼叫 `onClose`，也都正確。',
    fixed: X4_FIXED,
    setup: { url: '/books/1', api: [reviewsRoute('1', BOOK1_REVIEWS)] },
    starter: x4(reviewForm({ aria: false, focus: 'none' }), confirmDialog({ modal: 'attribute', onClose: false })),
    solution: x4(REVIEW_FORM, CONFIRM_DIALOG),
    steps: [
      { do: 'wait', ms: 100 },
      { do: 'click', selector: '#send' },
      { check: 'focus', selector: '#reader', label: '什麼都沒填就送出：焦點移到第一個有錯的欄位「暱稱」' },
      { check: 'attr', selector: '#text', name: 'aria-describedby', value: 'text-error', match: 'includes', label: '「書評」欄位用 `aria-describedby` 指向它的錯誤訊息 `#text-error`' },
      { do: 'input', selector: '#reader', value: '小帆' },
      { do: 'input', selector: '#text', value: REVIEW_TEXT },
      { do: 'click', selector: '#send' },
      { check: 'count', selector: '#review-list li', count: 3, label: '兩欄都填好再送出：書評多了一則，共三則' },
      { do: 'click', selector: '#review-list li:first-child .delete' },
      { check: 'focus', selector: 'dialog:modal #confirm-cancel', label: '按第一則的「刪除」：對話框以強制回應的方式開啟，焦點在「取消」' },
      { do: 'key', selector: '#confirm-cancel', key: 'Escape' },
      { check: 'focus', selector: '#review-list li:first-child .delete', label: '按 Escape：對話框關閉，焦點回到剛才按的「刪除」' },
      { do: 'click', selector: '#review-list li:first-child .delete' },
      { do: 'click', selector: '#confirm-ok' },
      { check: 'count', selector: '#review-list li', count: 2, label: '再按一次「刪除」並確認：那一則被刪除，剩兩則' },
    ],
    variants: [{
      title: '另一本書，只有一則書評',
      setup: { url: '/books/2', api: [reviewsRoute('2', BOOK2_REVIEWS)] },
      steps: [
        { do: 'wait', ms: 100 },
        { do: 'input', selector: '#reader', value: '阿潮' },
        { do: 'click', selector: '#send' },
        { check: 'attr', selector: '#text', name: 'aria-invalid', value: 'true', label: '只填暱稱就送出：「書評」標上 `aria-invalid="true"`' },
        { check: 'focus', selector: '#text', label: '焦點移到「書評」' },
        { do: 'click', selector: '#review-list li:first-child .delete' },
        { check: 'name', selector: 'dialog', text: '要刪除這則書評嗎？', label: '對話框的無障礙名稱是它的標題' },
        { do: 'key', selector: '#confirm-cancel', key: 'Escape' },
        { do: 'click', selector: '#review-list li:first-child .delete' },
        { check: 'count', selector: 'dialog:modal', count: 1, label: '用 Escape 關閉之後，再按「刪除」還開得起來' },
        { do: 'click', selector: '#confirm-ok' },
        { check: 'focus', selector: '#reviews-title', label: '確認刪除之後，焦點在書評區的標題' },
        { check: 'text', selector: '#no-reviews', text: '還沒有書評。', label: '唯一的一則刪掉了：顯示「還沒有書評。」' },
      ],
    }],
    mistakes: [
      {
        files: x4(reviewForm({ aria: true, focus: 'query' }), CONFIRM_DIALOG),
        why: '`aria-invalid` 與 `aria-describedby` 都寫了，焦點卻是在 `setErrors` 之後用 `document.querySelector` 去畫面上找 `[aria-invalid="true"]`：state 是快照，這時畫面還沒重新渲染，第一次送出什麼也找不到，焦點留在按鈕上，程式還以為沒有錯，把空白的書評交給了 `onAdd`。焦點與要不要送出，都要用這一次 `validateReview` 的結果決定。',
      },
      {
        files: x4(REVIEW_FORM, confirmDialog({ modal: 'showModal', onClose: false })),
        why: '對話框用 `showModal()` 開、用 `close()` 關，卻沒有接 `onClose`。按「取消」時 `Reviews` 自己把 `pending` 設成 `null`，沒有問題；按 Escape 時是瀏覽器關掉了對話框，`pending` 還是剛才那一則，再按同一則的「刪除」時 state 沒有改變，Effect 不會再執行，對話框就開不起來了。',
      },
      {
        files: x4(REVIEW_FORM, confirmDialog({ modal: 'show', onClose: true })),
        why: '用了 `show()` 而不是 `showModal()`：對話框開了，焦點也移了進去，但它不是強制回應的：沒有遮罩，背景照樣可以點，Tab 會走出對話框，按 Escape 也關不掉它。刪除這種要先確認的事，要用 `showModal()`。',
      },
    ],
  },
  {
    id: 'fe15-x-tests', title: '第五關：替購物車與書評表單寫測試',
    statement: 'types.ts、cart.ts、reviews.ts 與 ReviewForm.tsx 不能改（它們就是前面幾關的程式，放在沒有資料夾的測試頁面上），只改 cart.test.ts 與 ReviewForm.test.tsx。（一）cart.test.ts：在 `describe(\'cartReducer\', …)` 裡寫至少三個測試：把一本書加進空的購物車；同一本書再加一次（數量變成 2，不多一列）；移除一本書（只拿掉那一列）。起始內容已經準備好兩本書 `tide`、`plants` 與空的購物車 `empty`。（二）ReviewForm.test.tsx：在 `describe(\'ReviewForm\', …)` 裡寫至少兩個測試，用角色或標籤找元素、用 user-event 操作：什麼都沒填就按「送出書評」，斷言「暱稱」欄位的 `aria-invalid` 是 `"true"`，而且 `onAdd`（用 `vi.fn()` 做的替身）沒有被呼叫；填好暱稱與書評再送出，斷言 `onAdd` 收到的內容。檢查會先在正確的程式上執行你的測試，它們都要通過；再換上四個有錯的版本：同一本書再加一次時多一列、移除時拿掉了別的書、有錯時照樣呼叫 `onAdd`、有錯時「暱稱」沒有標上 `aria-invalid`，你的測試在這四個版本上都要失敗；最後換上只改了外層元素與 class 的表單，你的測試要照樣通過。',
    hints: [
      'cart.test.ts 照起始內容的註解寫第一個測試：`const cart = cartReducer(empty, { type: \'add\', book: tide });`，再 `expect(cart.lines).toHaveLength(1)` 與 `expect(cart.lines[0].quantity).toBe(1)`。「多一列」的錯只有在同一本書加兩次時才會現形。',
      'ReviewForm.test.tsx：`await user.click(screen.getByRole(\'button\', { name: \'送出書評\' }));`，再 `expect(screen.getByLabelText(\'暱稱\')).toHaveAttribute(\'aria-invalid\', \'true\')` 與 `expect(onAdd).not.toHaveBeenCalled()`。每個 user-event 操作前面都要 `await`。',
      '第二個表單測試：`await user.type(screen.getByLabelText(\'暱稱\'), \'小帆\')`、`await user.type(screen.getByLabelText(\'書評\'), \'讀完很想去海邊走一走。\')`、點「送出書評」，再 `expect(onAdd).toHaveBeenCalledWith({ reader: \'小帆\', rating: 5, text: \'讀完很想去海邊走一走。\' })`（評分預設是 5）。',
    ],
    explanation: '`cartReducer` 是純函式，單元測試直接給它一個 state 與一個動作，再檢查回傳的新 state（FE12）。三個測試各管一件事，而且測試資料要能讓錯誤現形：只有「同一本書加兩次」才分得出數量加一與多一列，只有「購物車裡有兩本、移除其中一本」才看得出拿錯了哪一本。表單的測試像使用者一樣操作：依角色與名稱找到「送出書評」、依標籤找到欄位，所以只改外層元素與 class 的版本照樣通過；斷言看的是使用者與螢幕閱讀器感覺得到的結果：欄位標成有錯，以及 `onAdd` 有沒有被呼叫、收到什麼。只斷言畫面而不斷言 `onAdd`，就抓不到「有錯時照樣送出」。用 `getByRole(\'textbox\', { name: \'暱稱\' })` 找欄位、多寫幾個測試、在空白送出的測試裡再斷言錯誤訊息或焦點，也都正確。',
    fixed: { html: '', modules: { 'types.ts': TYPES_FLAT, 'cart.ts': CART_FLAT, 'reviews.ts': REVIEW_RULES_FLAT, 'ReviewForm.tsx': FORM_FLAT } },
    starter: testPage({ 'cart.test.ts': CART_TEST_STARTER, 'ReviewForm.test.tsx': FORM_TEST_STARTER }),
    solution: testPage({ 'cart.test.ts': CART_TEST_SOLUTION, 'ReviewForm.test.tsx': FORM_TEST_SOLUTION }),
    steps: [
      { check: 'types', clean: true, label: '所有模組都沒有型別錯誤' },
      { check: 'tests', pass: true, min: 5, label: '至少五個測試，在正確的程式上全部通過' },
      { check: 'tests', pass: true, name: 'cartReducer >', min: 3, label: '`cartReducer` 這一組至少三個測試' },
      { check: 'tests', pass: true, name: 'ReviewForm >', min: 2, label: '`ReviewForm` 這一組至少兩個測試' },
    ],
    variants: [
      { title: '同一本書再加一次時多一列', fixed: { modules: { 'cart.ts': CART_DUPLICATES } }, steps: [{ check: 'tests', pass: false, label: '你的測試抓得到「再加一次時多一列」' }] },
      { title: '移除時拿掉了別的書', fixed: { modules: { 'cart.ts': CART_REMOVE_BUG } }, steps: [{ check: 'tests', pass: false, label: '你的測試抓得到「移除時拿錯了書」' }] },
      { title: '有錯時照樣呼叫 onAdd', fixed: { modules: { 'ReviewForm.tsx': FORM_ALWAYS_ADDS } }, steps: [{ check: 'tests', pass: false, label: '你的測試抓得到「有錯時照樣送出」' }] },
      { title: '有錯時暱稱沒有標上 aria-invalid', fixed: { modules: { 'ReviewForm.tsx': FORM_NO_INVALID } }, steps: [{ check: 'tests', pass: false, label: '你的測試抓得到「欄位沒有標成有錯」' }] },
      { title: '改版：只改了外層元素與 class', fixed: { modules: { 'ReviewForm.tsx': FORM_RESTYLED } }, steps: [{ check: 'tests', pass: true, min: 5, label: '行為沒變，你的測試照樣通過' }] },
    ],
    mistakes: [
      {
        files: testPage({ 'cart.test.ts': CART_TEST_NO_TWICE, 'ReviewForm.test.tsx': FORM_TEST_SOLUTION }),
        why: '三個購物車的測試都通過，卻沒有一個把同一本書加兩次：「再加一次時多一列」的版本在加入一本、加入兩本不同的書、移除時都完全正確，測試照樣通過。替 reducer 想測試時，先問它可能怎麼錯，再挑能讓那種錯露出來的動作順序。',
      },
      {
        files: testPage({ 'cart.test.ts': CART_TEST_SOLUTION, 'ReviewForm.test.tsx': FORM_TEST_NO_AWAIT }),
        why: '第一個表單測試的 `user.click` 前面少了 `await`：點擊還沒發生，下一行的 `expect` 就執行了，「暱稱」還沒被標成有錯，測試在正確的表單上就失敗。user-event 的每個操作都回傳 Promise，要 `await`。',
      },
      {
        files: testPage({ 'cart.test.ts': CART_TEST_SOLUTION, 'ReviewForm.test.tsx': FORM_TEST_ONLY_ARIA }),
        why: '空白送出的測試只斷言了 `aria-invalid`，沒有斷言 `onAdd` 沒被呼叫：「有錯時照樣呼叫 `onAdd`」的版本畫面上一樣標出錯誤，測試照樣通過，空白的書評卻已經送出去了。`vi.fn()` 做的替身要配上 `expect(onAdd).not.toHaveBeenCalled()`。',
      },
    ],
  },
];

export const FE15: LessonContent = {
  lessonId: 'FE15',
  motivation: '前面十三課各學了一件事：路由、元件、型別、表單、無障礙、測試、伺服器與瀏覽器的分工。這一課把它們用在同一個產品上：分五關把島嶼書店做成一個多頁的 Next.js 應用，每一關都有自動的檢查；最後選定每個路由的渲染策略，並照驗收清單確認還要由人來檢查的部分。',
  sections: [
    {
      id: 'fe15-plan', title: '專題說明：把島嶼書店做成 Next.js 應用',
      blocks: [
        { type: 'p', text: '這座島的前十三課，島嶼書店一直是同一個例子：FE01 的購物車、FE06 提升的 state、FE07 的表單、FE09 的 reducer、FE10 的檔案式路由、FE11 的 Server Components、FE12 的測試、FE13 的對話框。這一課沒有新的觀念，只有一個題目：把這些做法組成一個完整的應用架構（application architecture），再用型別與測試確保它的品質。完成之後，讀者可以在書目逛到每一本書，把書放進購物車，頁首的徽章跟著改變，換頁也不會清空；書頁在建置時就做好，書評在瀏覽器裡另外載入，可以寫、可以刪；每一個型別都說得清楚，重要的行為有測試保護，只用鍵盤與螢幕閱讀器也能完成同樣的事。' },
        { type: 'p', text: '專題分成五關，最後再加一節渲染策略與驗收。每一關的安排相同：先說明目標與用到的課，再看網站另一個畫面怎麼做（範例），然後替書目與書頁做同一件事（練習），最後列出這一關的練習檢查什麼。練習是累積的：後面幾關不能改的檔案裡，帶著前面各關完成的結果；為了讓頁面好讀，每一關的頁面只放這一關需要的檔案。' },
        { type: 'table', head: ['關卡', '完成後的樣子', '用到的課', '練習要改的檔案'], rows: [
          ['第一關　路由與版面', '書目、在建置時產生的書頁、找不到時的 404；換頁時頁首的搜尋欄留著', 'FE10', '`app/books/page.tsx`、`app/books/[id]/page.tsx`、`app/not-found.tsx`'],
          ['第二關　Server／Client 分工', '書頁留在伺服器，只有「放進購物車」送到瀏覽器；頁首的徽章與按鈕共用一台購物車', 'FE06、FE09、FE11', '`app/books/[id]/page.tsx`、`components/AddToCart.tsx`'],
          ['第三關　型別', '`Book`、`Review` 與判別聯集 `RequestState`；書評區的四種畫面', 'FE02、FE03、FE08', '`lib/types.ts`、`components/ReviewList.tsx`'],
          ['第四關　表單與無障礙', '寫書評的表單會標出錯誤並移動焦點；刪除前用強制回應的對話框確認', 'FE07、FE13', '`components/ReviewForm.tsx`、`components/ConfirmDialog.tsx`'],
          ['第五關　測試', '購物車 reducer 的單元測試與書評表單的元件測試，抓得到四種錯', 'FE09、FE12', 'cart.test.ts、ReviewForm.test.tsx'],
          ['最後一節　渲染策略與驗收', '每個路由選定 ○、● 或 ƒ，慢的部分用串流補上；照清單驗收', 'FE11、FE13', '沒有練習：讀建置報告，照清單逐項確認'],
        ] },
        { type: 'callout', tone: 'note', title: '這一課的頁面跑的是兩種本站的模型', text: '第一到第四關的頁面是 Next app 頁面：Next.js 需要 Node.js 的伺服器與建置步驟，不能在課程頁的沙盒框架裡執行，所以這些頁面跑的是本站依 Next.js 文件寫的 App Router 模型，不是 Next.js 本身；預覽旁的面板有網址列、像 `next build` 那樣的建置報告、送到瀏覽器的模組，以及模型找到的錯誤。模型依照沒有開啟 Cache Components 的設定，也就是本站自己專案的設定（用 `create-next-app` 新建的專案預設會開啟它，有些快取的規則不同）。第五關是測試頁面，執行的是本站寫的 Vitest 與 Testing Library 寫法的教學子集，匯入的名稱和真實專案相同。真實的專案用 `next dev` 開發、用 `next build` 建置，另外安裝測試的套件執行測試；這一課的做法在真實專案裡一樣適用。' },
        { type: 'p', text: '動手之前，先把「完成」說清楚。下表是這個專題的驗收標準，以及每一項在哪裡驗證得到。最後一欄提醒的是：預覽的檢查確認得了路由、模組與畫面的邏輯，但有一部分只能在真實的專案與真實的瀏覽器裡、由人來確認。' },
        { type: 'table', head: ['需求', '怎麼算完成', '在哪裡驗證'], rows: [
          ['多頁的應用', '每一本書有自己的網址；不存在的網址回應 404；換頁時共用的版面保留狀態', '預覽的檢查（建置報告、`route`）；真實專案的 `next build` 路由表'],
          ['送到瀏覽器的程式少', '只有需要互動的元件寫 `\'use client\'`；資料與格式化留在伺服器', '面板的「送到瀏覽器的模組」；真實專案的 bundle 分析工具'],
          ['型別說得清楚', '`strict` 下沒有型別錯誤；錯的用法被編譯器擋下', '預覽的型別檢查與探針'],
          ['重要的行為有測試', '測試在正確的程式上通過，在有錯的版本上失敗', '測試頁面；真實專案在每次修改後執行測試'],
          ['無障礙', '每個控制項有名稱與角色；錯誤說得出來；焦點去了該去的地方', '預覽的檢查讀名稱、角色與焦點；實際怎麼唸要用螢幕閱讀器聽'],
          ['渲染策略合適', '每個路由是 ○、● 或 ƒ 都有理由；慢的資料不擋住主要內容', '建置報告的理由；在真實的網路上量載入時間'],
        ] },
      ],
    },
    {
      id: 'fe15-routes', title: '第一關　路由與版面：書目、書頁與 404',
      blocks: [
        { type: 'p', text: '第一關的目標：島嶼書店有書目 `/books`，每一本書有自己的網址 `/books/1`、`/books/2`……，書頁在建置時就做好，不存在的編號回應 404。用的是 FE10 的檔案式路由：`app/` 裡的資料夾是網址的一段，`page.tsx` 讓那個網址公開，`layout.tsx` 用 `children` 包住它底下的每一頁；`[id]` 資料夾是動態路由，`params` 是 Promise，要 `await` 才拿到編號；`generateStaticParams` 列出建置時要產生的參數（● SSG），`dynamicParams = false` 讓沒有列出的參數一律 404；`notFound()` 顯示最近的 `not-found.tsx`。站內的連結一律用 `next/link` 的 `Link`。' },
        { type: 'p', text: '下面是同一家書店的作者區，第一關的做法全都用上了：作者區有自己的版面，列出每一位作者的連結；每一位作者的頁面在建置時產生；「關於我們」放在路由群組 `(info)` 裡，網址仍然是 `/about`。根 layout 的頁首有一個搜尋欄，用來看出換頁時哪些東西留著。' },
        { type: 'example', id: 'fe15-ex-authors' },
        { type: 'p', text: '先看面板的建置報告：`/authors/[slug]` 是 ● SSG，底下列出三位作者的路徑；`/about` 是 ○ Static，網址裡沒有 `(info)`。在搜尋欄打幾個字，再點作者區的「陳海風」：頁面換了，搜尋欄的字還在，因為 `Link` 是用戶端導覽，兩個網址共用的根 layout 不重新產生。在網址列輸入 `/authors/nobody` 按「重新載入」：回應是 404，畫面是根目錄的 `not-found.tsx`。這個 404 在建置時就確定了：`dynamicParams = false` 讓沒有列出的 `slug` 根本不會產生頁面。' },
        { type: 'p', text: '練習要你替書目區做同一件事，`lib/books.ts` 已經準備好書的資料。這一關的練習檢查：' },
        { type: 'list', items: [
          '沒有型別錯誤：書頁正確地 `await params`，`getBook` 可能回傳的 `undefined` 也處理了。',
          '建置報告把 `/books/[id]` 標成 ● SSG，產生的路徑正好是 `BOOKS` 裡的每一本書；換一份書單，路徑跟著變。',
          '從書目點一本書會換到它的頁面，頁首搜尋欄的字還在；從找不到的頁面點「回到書目」也一樣。',
          '前往 `/books/9` 顯示根目錄的 not-found 畫面；沒有列出的編號不必造訪，建置時就知道是 404。',
        ] },
        { type: 'callout', tone: 'warning', title: '站內連結寫成普通的 a', text: '`<a href="/books/2">` 看起來和 `Link` 一樣能換頁，但它是瀏覽器原本的換頁：整頁重新載入，根 layout 從頭產生，搜尋欄的字、購物車這類存在版面裡的 state 全部消失。這個模型照同樣的規則處理站內的普通 `<a>`，所以練習裡寫成 `<a>` 的連結，在「搜尋欄的字還在」那一項就會失敗。最容易漏掉的是找不到頁面時的「回到書目」：它也是站內的連結。' },
        { type: 'callout', tone: 'tip', title: '書單要從資料算出來', text: '`generateStaticParams` 寫成 `[{ id: \'1\' }, { id: \'2\' }, { id: \'3\' }]` 也會通過今天的書單，但下一次進了新書，建置時就漏掉它的頁面，加上 `dynamicParams = false`，新書的網址還會變成 404。從 `BOOKS` 用 `map` 算出來，書單變了，建置就跟著變。' },
      ],
    },
    {
      id: 'fe15-boundary', title: '第二關　Server／Client 分工：書頁與購物車',
      blocks: [
        { type: 'p', text: '第二關的目標：書頁照樣在伺服器畫好，只有「放進購物車」這顆按鈕送到瀏覽器；按下之後，頁首的購物車徽章跟著改變，換到另一本書也不會清空。用的是 FE11 的規則：`app/` 裡的元件預設是 Server Components，只有寫了 `\'use client\'` 的模組和它匯入的一切才送到瀏覽器，所以指示要推到需要互動的葉子；從伺服器交給 Client Component 的 props 要能序列化，函式不行。' },
        { type: 'p', text: '難的是共用的 state。徽章在根 layout 的頁首，按鈕在書頁裡，兩者唯一的共同祖先是根 layout。FE06 的做法是把 state 提升到共同的父元件，但根 layout 是 Server Component，不能有 state。解法是把 FE09 的 Context 和 FE11 的 `children` 接起來：寫一個 `\'use client\'` 的 `CartProvider`，在根 layout 用它包住頁首與 `{children}`。`CartProvider` 用 `useReducer` 保存購物車，徽章與按鈕都是它底下的 Client Component，用 `useCart()` 讀同一份 state。根 layout 自己仍然是 Server Component：它只是把畫好的頁首與頁面當作 `children` 交給 `CartProvider`。而根 layout 在 `Link` 換頁時不重新渲染，購物車也就一直在。' },
        { type: 'example', id: 'fe15-ex-home-cart' },
        { type: 'p', text: '在首頁按兩本書的「放進購物車」，頁首變成「購物車：2 本」；點「書目」換頁，徽章還是 2。打開「送到瀏覽器的模組」：只有 `CartProvider`、`CartBadge`、`AddToCart` 與它們用到的 `lib/cart.ts`；根 layout、首頁、`lib/books.ts` 與 `lib/format.ts` 都留在伺服器。首頁在伺服器上用 `formatPrice` 寫好價格，交給 `AddToCart` 的只有 `book` 這個一般的物件。三顆按鈕看起來都是「放進購物車」，無障礙名稱卻各自帶著書名，螢幕閱讀器的使用者聽得出差別。' },
        { type: 'table', head: ['模組', '在哪裡執行', '為什麼'], rows: [
          ['`app/layout.tsx`、`app/books/[id]/page.tsx`', '伺服器', '畫出文件與書頁；匯出 `metadata`、`generateStaticParams` 這些設定'],
          ['`lib/books.ts`、`lib/format.ts`', '伺服器', '資料與格式化在伺服器做完，只送出結果'],
          ['`components/CartProvider.tsx`', '瀏覽器', '購物車的 state 與 Context'],
          ['`components/CartBadge.tsx`、`components/AddToCart.tsx`', '瀏覽器', '讀 Context、回應點擊'],
          ['`lib/cart.ts`', '瀏覽器', '被 `CartProvider` 匯入：reducer 在瀏覽器裡更新購物車'],
        ] },
        { type: 'callout', tone: 'warning', title: '函式不能當作 props 跨過邊界', text: '從 FE06 起，我們習慣由父元件準備好函式再傳下去，例如 `<AddToCart format={formatPrice} />`。父元件是 Server Component 時，這條路走不通：函式的程式碼不會跟著資料送到瀏覽器，模型回報 React 的錯誤，整個路由畫不出來。先問結果會不會隨操作改變：不會（像書的價格），就在伺服器算好再傳資料或直接畫出來；會（像隨點擊改變的小計），就讓 Client Component 自己 `import` 那個函式。' },
        { type: 'p', text: '練習要你修好書頁與 `AddToCart`。這一關的練習檢查：模型沒有回報錯誤；書頁的 `#price` 是伺服器寫好的價格；按「放進購物車」之後徽章變成 1，經由書目換到另一本書再按一次是 2；書頁、`lib/books.ts` 與 `lib/format.ts` 都沒有送到瀏覽器；按鈕的無障礙名稱帶著書名；書頁仍是 ● SSG。' },
      ],
    },
    {
      id: 'fe15-types', title: '第三關　型別：Book、Review 與 RequestState',
      blocks: [
        { type: 'p', text: '第三關的目標：讓資料的型別說清楚它可能是什麼樣子，錯的用法在編譯時就被擋下。書頁是 ● SSG，在建置時做好；書評卻天天在變，所以由一個 Client Component 在瀏覽器裡另外向伺服器要，就是 FE08 的資料取得元件：Effect 裡 `fetch`，畫面要有載入中、成功、沒有資料與失敗四種樣子。請求的狀態用 FE03 的判別聯集 `RequestState<T>` 表示，每一種狀態只有它自己的欄位；書評的評分用字面值的聯集；書的編號用 `readonly`。這些都在 `strict` 模式下檢查，FE02 說過其中最重要的兩件事：沒有隱含的 `any`，`null` 與 `undefined` 要自己處理。' },
        { type: 'p', text: '下面是書頁上的庫存：書頁在建置時做好，庫存在瀏覽器裡另外問。`StockNote` 把請求的狀態存成 `RequestState<Stock>`，`stockText` 用 `switch` 依 `status` 寫出文字，`default` 裡的 `never` 確認每一種狀態都處理過了。' },
        { type: 'example', id: 'fe15-ex-stock' },
        { type: 'p', text: '剛打開時是「正在確認庫存…」，100 毫秒後換成「還有 3 本」。診斷面板沒有任何型別錯誤；這個範例的型別探針試了一個沒先看 `status` 就讀 `state.data` 的函式，編譯器回報 TS2339：在載入中與失敗的狀態裡，`data` 這個屬性根本不存在。再看「送到瀏覽器的模組」：`StockNote` 從 `lib/types.ts` 只匯入了型別，型別在轉譯時就被拿掉，所以 `lib/types.ts` 沒有送到瀏覽器。練習要寫的型別如下：' },
        { type: 'table', head: ['型別', '寫法', '擋下什麼'], rows: [
          ['`Book`', '`readonly id: string`，其餘欄位不變', '`book.id = \'9\'`：書的編號建立之後被改掉'],
          ['`Review` 的評分', '`rating: 1 | 2 | 3 | 4 | 5`（可以取名 `Rating`）', '評分 6、0、3.5'],
          ['`RequestState<T>`', '`{ status: \'loading\' }`、`{ status: \'success\'; data: T }`、`{ status: \'error\'; message: string }` 的聯集', '成功卻沒有 `data`；沒看 `status` 就讀 `data`'],
        ] },
        { type: 'callout', tone: 'warning', title: '一個物件裝下所有狀態', text: '`{ status: string; data?: T; message?: string }` 看起來省事，每個欄位都「可能有」，編譯器卻因此什麼都不能確定：`{ status: \'success\' }` 沒有 `data` 也被接受，畫面上只好到處寫 `state.data!`，等到真的沒有資料時才在執行時出錯。把三種狀態寫成三種物件型別的聯集，`switch` 依 `status` 窄化之後，每個 `case` 拿到的就是那一種狀態的欄位。' },
        { type: 'callout', tone: 'note', title: '型別不檢查伺服器送來的資料', text: '`res.json()` 的結果在型別上是 `any`，寫成 `(data: Review[]) => …` 時編譯器只是相信你。如果伺服器送來的評分是 6，型別擋不下來：型別在轉譯時就被拿掉了，執行時沒有任何東西檢查 JSON 的形狀（FE02、FE03）。型別保護的是你自己的程式怎麼使用這些資料；外部來的資料，要在進入程式的地方另外檢查。' },
        { type: 'p', text: '這一關的練習檢查：所有模組沒有型別錯誤；三個錯的用法（改掉書的編號、評分 6、成功卻沒有 `data`）都被編譯器擋下；剛打開時顯示「正在載入書評…」，伺服器回答後列出書評；另外三個頁面分別確認失敗時的 `role="alert"`、沒有書評時的「還沒有書評。」，以及每一則書評的寫法。' },
      ],
    },
    {
      id: 'fe15-forms', title: '第四關　表單與對話框：寫書評、刪書評',
      blocks: [
        { type: 'p', text: '第四關的目標：讀者可以在書頁寫一則書評，也可以刪除書評，而且只用鍵盤、用螢幕閱讀器也一樣做得到。表單照 FE07：送出時用純函式 `validateReview` 檢查，有錯就不送出；每個有錯的欄位加上 `aria-invalid="true"`，用 `aria-describedby` 指向它的錯誤訊息；焦點移到第一個有錯的欄位。刪除照 FE13：先用原生的 `<dialog>` 確認，Effect 依 state 呼叫 `showModal()` 與 `close()`，`onClose` 把瀏覽器關閉對話框的事告訴 React；刪除之後，被按的按鈕已經不在了，焦點要交給一個合理的地方。' },
        { type: 'p', text: '下面是「我的帳號」：修改暱稱的表單（2 到 12 個字），以及「清除瀏覽紀錄」，按下時先用 `ConfirmDialog` 確認。兩個都是 Client Component，頁面本身仍在伺服器。' },
        { type: 'example', id: 'fe15-ex-account' },
        { type: 'p', text: '暱稱只打一個字就儲存：欄位下方出現原因，焦點回到欄位上，在 DOM 樹裡看得到 `aria-invalid="true"` 與指向 `nickname-error` 的 `aria-describedby`，螢幕閱讀器會唸出欄位名稱，接著唸出原因。按「清除瀏覽紀錄」：對話框以強制回應的方式開啟，背景變暗、按不到，焦點落在「取消」，對話框的名稱來自 `aria-labelledby` 指向的標題；按 Escape 關閉，焦點回到「清除瀏覽紀錄」。「取消」排在前面，焦點先落在不會刪掉東西的選項上。' },
        { type: 'table', head: ['要做到', '寫法', '學過的課'], rows: [
          ['有錯就不送出', '`validateReview` 的結果有任何訊息就 `return`，不呼叫 `onAdd`', 'FE07'],
          ['欄位標成有錯並說出原因', '`aria-invalid="true"`；`aria-describedby` 指向 `id` 是「欄位 id-error」的訊息', 'FE07、WEB13'],
          ['焦點到第一個錯處', '用這一次的檢查結果決定，以 ref 呼叫 `focus()`', 'FE07'],
          ['刪除前確認', '原生 `<dialog>`，Effect 裡 `showModal()`／`close()`，`aria-labelledby` 指向標題', 'FE13'],
          ['Escape 之後還開得起來', '`<dialog onClose={onClose}>` 讓外面的 state 跟著關閉', 'FE13'],
          ['刪除之後焦點有去處', '交給書評區 `tabIndex={-1}` 的標題', 'FE13'],
        ] },
        { type: 'callout', tone: 'warning', title: '在 setErrors 之後去畫面上找錯誤', text: '`setErrors(found)` 之後馬上用 `document.querySelector(\'[aria-invalid="true"]\')` 找第一個錯處，看起來很直接，卻找不到東西：state 是快照，這一次的處理函式執行時，畫面還沒有重新渲染（FE06）。第一次送出時什麼都沒找到，程式以為沒有錯，空白的書評就被送了出去。焦點與要不要送出，都用這一次 `validateReview` 回傳的 `found` 決定。' },
        { type: 'callout', tone: 'warning', title: '只同步了一個方向', text: '對話框的開關有兩個方向。React 的 state 改變時，Effect 呼叫 `showModal()` 或 `close()`；但按 Escape 時，是瀏覽器自己關閉了對話框，React 不知道。少了 `onClose`，外面的 state 還以為對話框開著，下一次按同一個「刪除」時 state 沒有改變，Effect 不會再執行，對話框就再也打不開了。' },
        { type: 'p', text: '練習裡的 `Reviews` 已經處理了刪除之後的焦點：確認之後那一則連同它的按鈕一起消失，`Reviews` 在畫面更新之後把焦點交給書評區的標題。這一關的練習檢查：空白送出時焦點到「暱稱」、「書評」用 `aria-describedby` 指向它的訊息；填好送出後多一則書評；按「刪除」時強制回應的對話框開啟、焦點在「取消」；Escape 之後焦點回到那顆「刪除」；確認之後那一則被刪除。另一個頁面再確認 `aria-invalid`、對話框的名稱、Escape 之後還開得起來，以及刪除後的焦點。' },
      ],
    },
    {
      id: 'fe15-tests', title: '第五關　測試：購物車與書評表單',
      blocks: [
        { type: 'p', text: '第五關的目標：讓前面做好的行為有測試保護，下一次修改時弄壞了，測試會先發現。用的是 FE12 的兩種測試：購物車的 `cartReducer` 是純函式，用單元測試直接給它 state 與動作、檢查回傳的新 state；書評表單是元件，用元件測試把它畫出來，依角色、名稱與標籤找元素，用 user-event 像使用者一樣操作，再斷言使用者感覺得到的結果。依賴的東西用替身換掉：`onAdd` 交一個 `vi.fn()`。' },
        { type: 'p', text: '測試頁面不是 Next app 頁面：模組的名稱沒有資料夾，彼此用 `./` 匯入，所以這一關的檔案是前幾關的同一份程式，只是 `@/lib/cart` 寫成了 `./cart`。寫在元件最上面的 `\'use client\'` 在這裡只是一行字串，沒有作用。下面的測試頁面測了兩件事：書評的檢查規則 `validateReview` 與 `toRating`，以及把 `CartProvider`、`CartBadge`、`AddToCart` 一起畫出來的購物車徽章。' },
        { type: 'example', id: 'fe15-ex-tests' },
        { type: 'p', text: '「測試結果」面板列出五個測試，全部通過。`validateReview` 的測試特別挑了邊界：剛好 10 個字可以、9 個字不行，只有空白的暱稱也算沒填。購物車徽章的測試是一個小小的整合測試：三個元件一起畫出來，以角色與名稱找到「把《潮汐的故事》放進購物車」，點兩次，再看角色是 `status` 的徽章寫著「購物車：2 本」。它不關心 reducer 怎麼寫、Context 怎麼接，只看使用者看得到的結果，所以這些內部的寫法改了，只要行為不變，測試照樣通過。' },
        { type: 'p', text: '練習要你替 `cartReducer` 與 `ReviewForm` 寫測試。決定寫哪些測試時，照 FE12 的規則表：先排除框架自己的工作與實作細節，再挑以前出過錯、邊界情況與有人依賴的行為。這一關的練習檢查：' },
        { type: 'list', items: [
          '沒有型別錯誤；至少五個測試，在正確的程式上全部通過：`cartReducer` 一組至少三個，`ReviewForm` 一組至少兩個。',
          '換上四個有錯的版本時，你的測試都要失敗：同一本書再加一次時多一列、移除時拿掉了別的書、有錯時照樣呼叫 `onAdd`、有錯時「暱稱」沒有標上 `aria-invalid`。',
          '換上只改了外層元素與 class 的表單時，你的測試要照樣通過。',
        ] },
        { type: 'callout', tone: 'warning', title: '測試通過，不代表抓得到錯', text: '空的測試、什麼都不斷言的測試、測試資料剛好碰不到錯誤的測試，在有錯的程式上一樣會通過。所以這一關的檢查一定把「在正確的程式上通過」和「在有錯的版本上失敗」放在一起看：前者確認測試沒有寫錯，後者確認它真的保護了某件事。寫完一個測試，想一想它要抓的是哪一種錯，再故意把程式改錯一次，看它會不會失敗。' },
      ],
    },
    {
      id: 'fe15-render', title: '渲染策略與驗收',
      blocks: [
        { type: 'p', text: '五關做完，最後替每個路由確認渲染策略（rendering strategy），也就是它在建置時還是請求時產生、慢的部分怎麼處理。FE11 的規則：路由預設是靜態的（○）；動態路由加上 `generateStaticParams` 是 SSG（●）；讀取 `cookies()`、`headers()`、`searchParams`，或 `fetch` 寫了 `cache: \'no-store\'`，就在每次請求時產生（ƒ）；動態的路由可以用 `loading.tsx` 或 `<Suspense>` 串流，先送出好了的部分，慢的資料晚一點補上。下面是整個網站的建置報告，以及讀取 Cookie 的「我的帳號」。' },
        { type: 'example', id: 'fe15-ex-render' },
        { type: 'p', text: '建置報告裡，`/` 與 `/books` 是 ○，`/books/[id]` 是 ●，`/account` 因為讀取了 `cookies()` 而是 ƒ，每一列都寫著模型的理由。點「我的帳號」：讀者的名字立刻出現，推薦區先是 fallback「正在挑選推薦的書…」，1 秒後換成兩本書。頁面本身只等了 Cookie，推薦服務的等待被包在 `<Suspense>` 裡，所以主要的內容不被最慢的資料擋住。整個網站的選擇整理如下：' },
        { type: 'table', head: ['路由或區塊', '內容', '選擇', '理由'], rows: [
          ['`/`、`/books`', '每個人看到的都一樣', '○ 靜態', '沒有讀取請求時的資料，建置時產生一次'],
          ['`/books/[id]`', '每個人一樣，依書有很多頁', '● SSG', '有哪些書在建置時就知道；其他編號 404'],
          ['書頁上的書評、庫存', '常常變', '書頁維持 ●，這一塊在瀏覽器裡另外拿', '書頁照樣立刻出現；這一塊有載入中與失敗的畫面'],
          ['`/account`', '每位讀者不同', 'ƒ 動態', '讀取 `cookies()`'],
          ['「為你推薦」', '要等比較慢的服務', '在 ƒ 的路由裡用 `<Suspense>` 串流', '名字先出現，推薦晚一點補上'],
        ] },
        { type: 'p', text: '書評也可以改成另一種做法：書頁變成 ƒ，在伺服器上拿書評，再用 `<Suspense>` 串流。兩種都說得通，取捨在於書頁還能不能在建置時做好：這個專題選擇讓書頁維持 ●，把會變的那一塊交給瀏覽器。接著是驗收。預覽裡的檢查涵蓋了很多項，但不是全部；下面這張清單把每一項和驗證的方法列在一起，在真實的專案裡交付之前逐項確認：' },
        { type: 'table', head: ['項目', '怎麼確認', '預覽的檢查做得到嗎'], rows: [
          ['路由與 404', '`next build` 的路由表；造訪不存在的網址，看狀態碼', '可以：建置報告與 `route` 檢查'],
          ['送到瀏覽器的程式', '每個 `\'use client\'` 都在葉子上；用 bundle 分析工具看每個路由的大小', '部分：面板列出模組，大小是模型的量測'],
          ['型別', '沒有型別錯誤；錯的用法被擋下', '可以：型別檢查與探針'],
          ['測試', '每次修改後執行；有錯的版本會失敗', '可以：測試頁面與有錯的變體'],
          ['只用鍵盤', '從頁首一路 Tab 到最後：寫書評、刪除、取消都做得到，焦點看得見、不會掉到頁面開頭', '部分：檢查看得到焦點在哪裡，看不到焦點的外框清不清楚'],
          ['螢幕閱讀器', '實際開啟螢幕閱讀器，聽按鈕的名稱、錯誤訊息、對話框的標題與購物車徽章的變化', '不行：檢查只讀名稱與角色，聽不到實際唸出的句子'],
          ['載入的速度', '在真實的網路與手機上量主要內容出現的時間（WEB14 的 LCP）', '不行：預覽的時鐘是模擬的'],
        ] },
        { type: 'callout', tone: 'warning', title: '檢查全部通過，還不等於驗收過', text: '五個練習都打了勾，很容易就宣布完成。但那些檢查只證明了邏輯：路由的種類、模組的去處、型別、測試、名稱與焦點。螢幕閱讀器實際怎麼唸、焦點的外框看不看得清楚、在慢的網路上要等多久，還沒有人確認過。FE13 說過，自動的無障礙檢查只抓得到一部分問題；清單上「不行」與「部分」的項目，要在真實的專案裡由人做一次。' },
        { type: 'p', text: '前端開發島到這裡結束。你做出來的不只是一個書店網站，而是一套做法：用檔案樹規畫路由，讓元件預設留在伺服器、只把需要互動的葉子送到瀏覽器，讓型別說清楚資料的樣子，替重要的行為寫會失敗的測試，確認只用鍵盤與螢幕閱讀器也能完成同樣的事，再依內容替每個路由選擇渲染策略。之後換成別的框架，這些問題仍然要一一回答。' },
      ],
    },
  ],
  examples: [],
  exercises: [],
  visualization: {
    kind: 'challenge-stages', title: '島嶼書店的 Next.js 應用：五關與驗收',
    stages: [
      {
        title: '路由與版面', concepts: ['FE10'],
        goal: '書目 /books 列出每一本書，書頁 /books/[id] 在建置時產生、沒有列出的編號 404，找不到的頁面有回到書目的連結；換頁時頁首的搜尋欄留著。',
        detail: '資料夾是網址的一段，page.tsx 讓它公開；params 是 Promise，要 await；generateStaticParams 從資料算出要產生的編號，dynamicParams = false 讓其他編號在建置時就確定是 404。站內的連結一律用 Link，普通的 a 會整頁重新載入，版面裡的 state 都不見。',
      },
      {
        title: 'Server／Client 分工', concepts: ['FE11', 'FE06', 'FE09'],
        goal: '書頁留在伺服器，價格在伺服器寫好；只有放進購物車的按鈕送到瀏覽器；頁首的徽章與按鈕共用一台購物車，換頁也不清空。',
        detail: 'use client 推到需要互動的葉子。根 layout 是 Server Component，共用的 state 放在包住頁首與 children 的 CartProvider，按鈕與徽章用 useCart() 讀同一份。函式不能當作 props 跨過邊界：結果不隨操作改變的，在伺服器算好。',
      },
      {
        title: '型別', concepts: ['FE02', 'FE03', 'FE08'],
        goal: 'Book 的 id 不能改，Review 的評分只能是 1 到 5，RequestState 是三種狀態的判別聯集；書評區有載入中、失敗、沒有書評與清單四種畫面。',
        detail: '一個物件裝下所有狀態，編譯器什麼都擋不下；判別聯集讓 switch 依 status 窄化，每個 case 只能用那一種狀態的欄位，default 的 never 確認每一種都處理過。型別在轉譯時被拿掉，伺服器送來的 JSON 不會被檢查。',
      },
      {
        title: '表單與無障礙', concepts: ['FE07', 'FE13'],
        goal: '寫書評的表單有錯就不送出，有錯的欄位標上 aria-invalid 並用 aria-describedby 指向原因，焦點到第一個錯處；刪除前用強制回應的對話框確認，關閉後焦點回到原處。',
        detail: '焦點與要不要送出用這一次的檢查結果決定，不要在 setErrors 之後去畫面上找。對話框由 Effect 呼叫 showModal 與 close，onClose 讓瀏覽器的關閉同步回 React；刪除之後被按的按鈕不在了，把焦點交給標題。',
      },
      {
        title: '測試', concepts: ['FE12', 'FE09'],
        goal: 'cartReducer 的單元測試與 ReviewForm 的元件測試在正確的程式上通過，在四種有錯的版本上失敗，只改外層元素與 class 的版本照樣通過。',
        detail: '測試資料要讓錯誤現形：同一本書加兩次才分得出多一列。元件測試依角色、名稱與標籤找元素，每個 user-event 操作都要 await，斷言使用者感覺得到的結果，包括替身 onAdd 有沒有被呼叫。',
      },
      {
        title: '渲染策略與驗收', concepts: ['FE11', 'FE13'],
        goal: '首頁與書目 ○，書頁 ●，讀 Cookie 的帳號頁 ƒ，慢的推薦用 Suspense 串流；照驗收清單確認鍵盤、螢幕閱讀器與載入速度。',
        detail: '依內容是不是每個人都一樣、什麼時候會變來選渲染方式；會變的一小塊可以在瀏覽器另外拿，或在動態的路由裡串流。預覽的檢查證明的是邏輯，螢幕閱讀器實際唸出的句子與真實網路上的速度，要由人在真實的專案裡確認。',
      },
    ],
  },
  quiz: [
    {
      id: 'fe15-q1', prompt: '島嶼書店的書頁要在建置時做好 `lib/books.ts` 裡的每一本書，其他編號一律回應 404，而且換頁時頁首搜尋欄的字要留著。哪一組做法正確？',
      options: [
        '建立 `app/books/[id].tsx` 並匯出 `generateStaticParams`；書目用 `<a href>` 連到每一本書',
        '書頁加上 `export const dynamic = \'force-dynamic\'`；查不到書時回傳一段「找不到這本書」的畫面',
        '在 `app/books/[id]/page.tsx` 匯出從 `BOOKS` 算出的 `generateStaticParams` 與 `dynamicParams = false`；書目用 `Link` 連到每一本書',
        '書頁第一行寫 `\'use client\'`，用 `use(params)` 讀編號，並把搜尋欄搬進書頁',
      ],
      answer: 2,
      explanation: '路由來自資料夾裡的 `page.tsx`；`generateStaticParams` 讓每一本書在建置時產生（●），從 `BOOKS` 算出來，書單變了就跟著變；`dynamicParams = false` 讓沒有列出的編號一律 404；`Link` 換頁時保留根 layout，搜尋欄的字留著。`app/books/[id].tsx` 不是頁面，`<a>` 會整頁重新載入；`force-dynamic` 讓每次請求都重做，自己回傳的畫面狀態碼是 200；`\'use client\'` 的書頁不能匯出 `generateStaticParams`，搬進書頁的搜尋欄在換到另一本書時也會跟著重新產生。',
    },
    {
      id: 'fe15-q2', prompt: '購物車徽章在根 layout 的頁首，「放進購物車」在書頁裡。要讓兩者看到同一台購物車，換頁也不清空，最好的做法是哪一個？',
      options: [
        '寫一個 `\'use client\'` 的 `CartProvider`，在根 layout 用它包住頁首與 `{children}`；徽章與按鈕都用 `useCart()` 讀同一份 state',
        '在根 layout 的第一行寫 `\'use client\'`，直接在 layout 裡用 `useReducer` 保存購物車',
        '讓書頁保存購物車的 state，再用 props 傳給根 layout 的徽章',
        '徽章與按鈕各自 `useState`，再用計時器每秒經由 `localStorage` 同步一次',
      ],
      answer: 0,
      explanation: 'state 要放在兩者共同的祖先，但根 layout 是 Server Component；`CartProvider` 是 Client Component，根 layout 把畫好的頁首與頁面當作 `children` 交給它，自己仍留在伺服器。`CartProvider` 在根 layout 裡，`Link` 換頁時不重新渲染，購物車一直在。把整個根 layout 改成 `\'use client\'`，頁首與它匯入的一切都送到瀏覽器，也不能再匯出 `metadata`；書頁不能把 props 往上傳給包住它的 layout，資料只往下流；兩份 state 加上計時器同步，會有對不上的時候，也一直在耗資源。',
    },
    {
      id: 'fe15-q3', prompt: '「我的帳號」依 Cookie 顯示讀者的名字，下面的「為你推薦」要等一個需要 1 秒的推薦服務。哪一種做法最合適？',
      options: [
        '加上 `export const dynamic = \'force-static\'`，讓頁面在建置時產生、比較快',
        '整頁寫成 `\'use client\'`，名字與推薦都在 Effect 裡向伺服器要',
        '替每一位讀者寫 `generateStaticParams`，在建置時做好每個人的帳號頁',
        '讓讀取 `cookies()` 的路由維持 ƒ 動態，把拿推薦的 async Server Component 包進 `<Suspense fallback>`，名字先出現、推薦晚一點補上',
      ],
      answer: 3,
      explanation: '每位讀者的名字不同，讀取 `cookies()` 本身就讓路由在請求時產生；推薦服務的等待放在 `<Suspense>` 裡面，頁面的其他部分不必等它，fallback 先頂上，資料到了再換成清單。`force-static` 讓 `cookies()` 在建置時是空的，每個人都看到同一個預設的名字；整頁 `\'use client\'` 讓程式全部送到瀏覽器，名字也要等頁面載入後再跑一趟；`generateStaticParams` 是替動態區段列出參數用的，這個網址沒有讀者的參數，讀者也不可能在建置時就列得完。',
    },
    {
      id: 'fe15-q4', prompt: '`RequestState<T>` 是三種狀態的判別聯集。這個函式在 `strict` 模式下會怎樣？',
      code: { language: 'TypeScript', text: "type RequestState<T> =\n  | { status: 'loading' }\n  | { status: 'success'; data: T }\n  | { status: 'error'; message: string };\n\nfunction reviewCount(state: RequestState<Review[]>): number {\n  if (state.status === 'error') return 0;\n  return state.data.length;\n}" },
      options: [
        '沒有錯誤：排除了 `error`，剩下的就是成功',
        'TS2339：排除了 `error` 之後，`state` 還可能是 `loading`，那一種沒有 `data`',
        '沒有型別錯誤，但執行時一定丟出錯誤',
        'TS2322：回傳值的型別不是 `number`',
      ],
      answer: 1,
      explanation: '`if` 排除了 `error`，`state` 被窄化成 `loading` 與 `success` 的聯集；`data` 只在 `success` 上，所以讀 `state.data` 得到 TS2339，編譯器指出載入中的狀態沒有這個屬性。這正是判別聯集的用處：漏掉的狀態在編譯時就被指出來，而不是載入中的那一刻在執行時出錯。剩下的不只有成功；回傳值的型別本身沒有問題，問題出在讀不到的 `data`。',
    },
    {
      id: 'fe15-q5', prompt: '`ReviewForm` 的送出處理函式寫成這樣，`setErrors` 與 `validateReview` 都沒有問題。讀者什麼都沒填就第一次按下「送出書評」，結果是？',
      code: { language: 'TypeScript', text: "function handleSubmit(e: React.FormEvent<HTMLFormElement>) {\n  e.preventDefault();\n  setErrors(validateReview({ reader, rating, text }));\n  const first = document.querySelector<HTMLElement>('[aria-invalid=\"true\"]');\n  if (first) first.focus();\n  else onAdd({ reader, rating, text });\n}" },
      options: [
        '焦點移到「暱稱」，`onAdd` 沒有被呼叫',
        '畫面上找不到 `aria-invalid="true"` 的欄位：焦點沒有移動，空白的書評還被交給了 `onAdd`',
        'React 丟出錯誤：事件處理函式裡不能使用 `document.querySelector`',
        '`setErrors` 會立刻重新渲染，所以結果和用 ref 移動焦點一樣',
      ],
      answer: 1,
      explanation: 'state 是快照：`setErrors` 只是排定下一次渲染，這一次的處理函式執行時畫面還沒更新，欄位上還沒有 `aria-invalid`。`querySelector` 什麼都沒找到，程式走進 `else`，把空白的書評交給了 `onAdd`。焦點與要不要送出，要用這一次 `validateReview` 回傳的結果決定，再用 ref 呼叫 `focus()`。處理函式裡用 DOM 的 API 不會讓 React 出錯；`setErrors` 也不會在處理函式結束之前重新渲染。',
    },
    {
      id: 'fe15-q6', prompt: '`ConfirmDialog` 用 Effect 依 `open` 呼叫 `showModal()` 與 `close()`，但 `<dialog>` 上沒有寫 `onClose`。讀者按第一則書評的「刪除」，按 Escape 關掉對話框，再按同一則的「刪除」。會怎樣？',
      options: [
        '對話框照常再開一次',
        '頁面丟出錯誤：同一個 `<dialog>` 不能開兩次',
        '對話框開了，但不是強制回應的',
        '對話框打不開：關閉它的是瀏覽器，外面的 state 還是剛才那一則書評，再按一次 state 沒有改變，Effect 不會再執行',
      ],
      answer: 3,
      explanation: 'Escape 是瀏覽器關閉了對話框，React 不知道；沒有 `onClose`，`Reviews` 的 `pending` 還是那一則書評。再按同一則的「刪除」，`setPending` 設進一樣的值，React 不重新渲染，`open` 沒有改變，Effect 也就不會呼叫 `showModal()`。關閉過的 `<dialog>` 可以再開，不會出錯；它也不會變成非強制回應的，問題是它根本沒有被打開。接上 `onClose`，讓瀏覽器的關閉同步回 React，下一次才開得起來。',
    },
    {
      id: 'fe15-q7', prompt: '`cartReducer` 有一個錯：同一本書再加一次時，購物車多了一列，而不是那一列的數量加一。下列哪一個測試抓得到它？',
      options: [
        '把《潮汐的故事》加兩次，斷言只有一列，而且那一列的數量是 2',
        '加入《潮汐的故事》與《島嶼植物圖鑑》各一次，斷言有兩列',
        '把一本書加進空的購物車，斷言只有一列',
        '斷言 `cartReducer` 回傳的是新的物件，不是原本的 state',
      ],
      answer: 0,
      explanation: '這個錯只在「同一本書加第二次」時才會出現，所以只有真的把同一本書加兩次、再斷言列數與數量的測試會失敗。兩本不同的書本來就是兩列，有錯的版本也答對；只加一本時兩種寫法的結果一樣；有錯的版本照樣回傳新的物件。測試資料要能讓那一種錯露出來，測試才保護得了它。',
    },
    {
      id: 'fe15-q8', prompt: '五關的檢查全部通過了。下列哪一項，仍然一定要在真實的專案與真實的瀏覽器裡由人來確認？',
      options: [
        '`/books/[id]` 在建置報告裡是 ● SSG',
        '`lib/format.ts` 沒有送到瀏覽器',
        '開啟螢幕閱讀器實際走一遍：按鈕的名稱、錯誤訊息與對話框的標題怎麼被唸出來，只用鍵盤能不能寫書評與刪除',
        '`RequestState` 的成功狀態一定有 `data`',
      ],
      answer: 2,
      explanation: '預覽的檢查讀得到名稱、角色與焦點在哪裡，但聽不到螢幕閱讀器實際唸出的句子，也看不出焦點的外框清不清楚；FE13 說過，自動的無障礙檢查只抓得到一部分問題，剩下的要由人實際操作一次。路由的種類有建置報告與 `route` 檢查，模組的去處有「送到瀏覽器的模組」，`RequestState` 的形狀有型別檢查與探針，這三項都已經自動確認了。',
    },
  ],
  webCode: { examples, exercises },
};
