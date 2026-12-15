import type { WebExample, WebExercise, WebStep } from '@/lib/webcode/lesson';
import type { LessonContent } from '../schema';

/*
 * FE07 Events, forms and controlled components (FE-2, engine stage W12: module pages with React). Handlers are passed,
 * not called (the `onClick={f()}` bug with its TS2322 and its render-time calls); the event object and its types
 * (ChangeEvent, KeyboardEvent, FormEvent) with the TS2322 of a handler typed for the wrong element; preventDefault;
 * controlled text, number, select, checkbox and textarea fields; validation on submit with an errors object,
 * aria-invalid, aria-describedby and focus by ref; and the submit flow against the pretend server (idle, submitting,
 * success, error; disabled button, one request for two clicks, the server's message, a network error, reset).
 *
 * Every page is a module page (index.html names main.tsx; main.tsx renders App.tsx). React is the production build:
 * no development warnings, so every claim is checked through what the page renders and does. The preview never leaves
 * the page on a form submission, so the pages about submitting carry a small fixed inline script that shows, on the
 * page, what a real browser would do when a submission is not cancelled (it listens on `document`, after React's root).
 * Every compiler message quoted in the text was confirmed by running it. Out of scope (FE07): form libraries, useEffect,
 * useReducer, server actions, Next.js.
 */

/** A module or a page written as it appears in the editor. The pages' own code never uses template literals. */
const code = (text: TemplateStringsArray) => text.raw[0].replace(/^\n/, '').replace(/\n$/, '');
/** A small edit of a reference file, failing loudly when the text to replace is not there. */
const swap = (text: string, from: string, to: string) => {
  if (!text.includes(from)) throw new Error(`FE07: "${from}" is not in the file`);
  return text.replace(from, to);
};

const ENTRY = '<script type="module" src="main.tsx"></script>';
const ROOT_PAGE = ['<div id="root"></div>', ENTRY].join('\n');
/** A page whose form submissions show what a real browser would do when they are not cancelled. */
const GUARD_PAGE = code`
<div id="root"></div>
<p id="page-note" hidden>送出沒有被取消：真的瀏覽器這時會照表單的預設行為送出，載入新的頁面，畫面上的資料全部消失。</p>
<script>
  // 預覽不會真的離開這一頁；這段固定的小指令稿在送出沒有被取消時，把真的瀏覽器會發生的事寫在頁面上
  document.addEventListener('submit', (event) => {
    if (!event.defaultPrevented) document.getElementById('page-note').hidden = false;
  });
</script>
<script type="module" src="main.tsx"></script>`;
const MAIN = code`
import { createRoot } from 'react-dom/client';
import App from './App';

createRoot(document.getElementById('root')!).render(<App />);`;
const FORM_CSS = code`
body {
  font-family: sans-serif;
  margin: 12px;
}
label {
  display: block;
  margin-top: 8px;
}
.error,
[role="alert"],
#page-note {
  color: #b03a2e;
}
[aria-invalid="true"] {
  border: 2px solid #b03a2e;
}`;

// ---- examples -------------------------------------------------------------------------------------------------------

const HANDLERS_APP = code`
import { useState } from 'react';

const START = [
  { id: 1, title: '潮汐的故事' },
  { id: 2, title: '島嶼植物圖鑑' },
  { id: 3, title: '星空觀察手冊' },
];

export default function App() {
  const [cart, setCart] = useState(START);

  function remove(id: number) {
    setCart(cart.filter(book => book.id !== id));
  }
  function clearAll() {
    setCart([]);
  }
  function printList() {
    console.log('書單：' + cart.map(book => book.title).join('、'));
  }

  return (
    <section>
      <ul>
        {cart.map(book => (
          <li key={book.id}>
            {book.title} <button onClick={() => remove(book.id)}>移除</button>
          </li>
        ))}
      </ul>
      <button id="clear-all" onClick={clearAll}>全部清空</button>
      <button id="print" onClick={printList()}>印出書單</button>
    </section>
  );
}`;

const EVENT_TYPES_APP = code`
import { useState } from 'react';

type Shelf = '小說' | '散文';
interface Wish { id: number; text: string }

export default function App() {
  const [title, setTitle] = useState('');
  const [shelf, setShelf] = useState<Shelf>('散文');
  const [wishes, setWishes] = useState<Wish[]>([]);

  function handleTitle(e: React.ChangeEvent<HTMLInputElement>) {
    setTitle(e.target.value);
  }
  function handleShelf(e: React.ChangeEvent<HTMLInputElement>) {
    setShelf(e.target.value === '小說' ? '小說' : '散文');
  }
  function handleKeyDown(e: React.KeyboardEvent<HTMLInputElement>) {
    if (e.key === 'Escape') setTitle('');
  }
  function handleSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    if (title.trim() === '') return;
    setWishes([...wishes, { id: wishes.length + 1, text: title.trim() + '（' + shelf + '）' }]);
    setTitle('');
  }

  return (
    <form onSubmit={handleSubmit}>
      <label htmlFor="title">想讀的書</label>
      <input id="title" value={title} onChange={handleTitle} onKeyDown={handleKeyDown} />
      <label htmlFor="shelf">書架</label>
      <select id="shelf" value={shelf} onChange={handleShelf}>
        <option value="散文">散文</option>
        <option value="小說">小說</option>
      </select>
      <button>加入</button>
      <ul>{wishes.map(wish => <li key={wish.id}>{wish.text}</li>)}</ul>
    </form>
  );
}`;

const CONTROLLED_APP = code`
import { useState } from 'react';

type Format = 'paperback' | 'hardcover';
interface GiftOrder {
  to: string;
  quantity: number;
  format: Format;
  wrap: boolean;
  note: string;
}
const PRICES: Record<Format, number> = { paperback: 320, hardcover: 450 };
const START: GiftOrder = { to: '小安', quantity: 1, format: 'paperback', wrap: false, note: '' };

export default function App() {
  const [order, setOrder] = useState(START);
  const total = PRICES[order.format] * order.quantity + (order.wrap ? 30 : 0);
  const name = order.format === 'hardcover' ? '精裝' : '平裝';

  return (
    <form>
      <label htmlFor="to">收件人</label>
      <input id="to" value={order.to}
        onChange={e => setOrder({ ...order, to: e.target.value })} />
      <label htmlFor="quantity">數量</label>
      <input id="quantity" type="number" min={1} value={order.quantity}
        onChange={e => setOrder({ ...order, quantity: Number(e.target.value) })} />
      <label htmlFor="format">版本</label>
      <select id="format" value={order.format}
        onChange={e => setOrder({ ...order, format: e.target.value === 'hardcover' ? 'hardcover' : 'paperback' })}>
        <option value="paperback">平裝 NT$ 320</option>
        <option value="hardcover">精裝 NT$ 450</option>
      </select>
      <label><input id="wrap" type="checkbox" checked={order.wrap}
        onChange={e => setOrder({ ...order, wrap: e.target.checked })} /> 禮物包裝（加 NT$ 30）</label>
      <label htmlFor="note">卡片留言</label>
      <textarea id="note" maxLength={50} value={order.note}
        onChange={e => setOrder({ ...order, note: e.target.value })} />
      <p id="summary">{'送給 ' + order.to + '：' + name + ' ' + order.quantity + ' 本' + (order.wrap ? '，含禮物包裝' : '') + '，共 NT$ ' + total}</p>
      <p id="note-count">卡片留言 {order.note.length} / 50 字</p>
    </form>
  );
}`;

const VALIDATION_APP = code`
import { useRef, useState } from 'react';

interface Member { name: string; email: string }
interface Errors { name?: string; email?: string }

function validate(member: Member): Errors {
  const errors: Errors = {};
  if (member.name.trim() === '') errors.name = '請填寫姓名';
  if (!member.email.includes('@')) errors.email = 'email 裡要有 @';
  return errors;
}

export default function App() {
  const [member, setMember] = useState<Member>({ name: '', email: '' });
  const [errors, setErrors] = useState<Errors>({});
  const [ready, setReady] = useState(false);
  const nameRef = useRef<HTMLInputElement>(null);
  const emailRef = useRef<HTMLInputElement>(null);

  function handleSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const found = validate(member);
    setErrors(found);
    setReady(!found.name && !found.email);
    if (found.name) nameRef.current?.focus();
    else if (found.email) emailRef.current?.focus();
  }

  return (
    <form onSubmit={handleSubmit} noValidate>
      <label htmlFor="name">姓名</label>
      <input id="name" ref={nameRef} required value={member.name}
        onChange={e => setMember({ ...member, name: e.target.value })}
        aria-invalid={errors.name ? true : undefined}
        aria-describedby={errors.name ? 'name-error' : undefined} />
      {errors.name && <p id="name-error" className="error">{errors.name}</p>}
      <label htmlFor="email">email</label>
      <input id="email" ref={emailRef} type="email" required value={member.email}
        onChange={e => setMember({ ...member, email: e.target.value })}
        aria-invalid={errors.email ? true : undefined}
        aria-describedby={errors.email ? 'email-error' : undefined} />
      {errors.email && <p id="email-error" className="error">{errors.email}</p>}
      <button>申請會員</button>
      <p role="status">{ready ? '資料都填好了，可以送出' : ''}</p>
    </form>
  );
}`;

const SUBMIT_APP = code`
import { useState } from 'react';

type Status = 'idle' | 'submitting' | 'success' | 'error';

export default function App() {
  const [email, setEmail] = useState('');
  const [status, setStatus] = useState<Status>('idle');
  const [message, setMessage] = useState('');

  async function handleSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    if (status === 'submitting') return;
    setStatus('submitting');
    try {
      const response = await fetch('/api/subscriptions', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email }),
      });
      if (!response.ok) {
        const data: { error?: string } = await response.json();
        setMessage(data.error ?? '訂閱失敗');
        setStatus('error');
        return;
      }
      setEmail('');
      setStatus('success');
    } catch {
      setMessage('無法連線，請稍後再試');
      setStatus('error');
    }
  }

  const sending = status === 'submitting';
  return (
    <form onSubmit={handleSubmit}>
      <label htmlFor="email">新書通知的 email</label>
      <input id="email" type="email" value={email} onChange={e => setEmail(e.target.value)} />
      <button disabled={sending}>{sending ? '送出中…' : '訂閱'}</button>
      <p role="status">{status === 'success' ? '訂閱成功，新書上架時會通知你' : ''}</p>
      <p role="alert">{status === 'error' ? message : ''}</p>
    </form>
  );
}`;

const examples: WebExample[] = [
  {
    id: 'fe07-handlers', title: '交出函式，還是呼叫函式',
    description: '購物車的三種按鈕：「移除」用箭頭函式帶著書的 `id`，「全部清空」直接交出 `clearAll`，「印出書單」卻寫成 `printList()`。先看主控台，再按按鈕。',
    files: { html: ROOT_PAGE, modules: { 'App.tsx': HANDLERS_APP, 'main.tsx': MAIN } },
    observe: [
      { check: 'types', error: 2322, file: 'App.tsx', line: 32, label: '第 32 行：`onClick={printList()}` 交給 React 的是呼叫的結果 `void`，不是函式，編譯器回報 TS2322' },
      { check: 'console', lines: ['書單：潮汐的故事、島嶼植物圖鑑、星空觀察手冊'], label: '還沒有人按任何按鈕，主控台已經印出書單：`printList()` 在渲染時就執行了' },
      { do: 'click', selector: 'li:nth-child(2) button' },
      { check: 'text', selector: 'li:nth-child(2)', text: '星空觀察手冊 移除', label: '按第二本的「移除」：`() => remove(book.id)` 在點擊時才執行，帶著島嶼植物圖鑑的 `id`，它被移除了' },
      { check: 'console', lines: ['書單：潮汐的故事、島嶼植物圖鑑、星空觀察手冊', '書單：潮汐的故事、星空觀察手冊'], label: '購物車一變，畫面重新渲染，`printList()` 又執行了一次' },
      { do: 'click', selector: '#print' },
      { check: 'console', lines: ['書單：潮汐的故事、島嶼植物圖鑑、星空觀察手冊', '書單：潮汐的故事、星空觀察手冊'], label: '真的按下「印出書單」卻什麼也沒發生：`onClick` 拿到的是 `undefined`' },
    ],
  },
  {
    id: 'fe07-event-types', title: '事件物件的型別與取消預設送出',
    description: '「想讀的書」清單：欄位的 `onChange` 與 `onKeyDown`、表單的 `onSubmit` 都是另外寫好、標了事件型別的函式。書架下拉選單的處理函式故意寫錯了元素型別。頁面下方藏著一段提示，送出沒有被取消時才會出現。',
    files: { html: GUARD_PAGE, css: FORM_CSS, modules: { 'App.tsx': EVENT_TYPES_APP, 'main.tsx': MAIN } },
    observe: [
      { check: 'types', error: 2322, file: 'App.tsx', line: 32, label: '第 32 行：`handleShelf` 的事件寫成 `HTMLInputElement` 的，卻交給了 `<select>`，編譯器回報 TS2322' },
      { do: 'input', selector: '#title', value: '潮汐的故事' },
      { do: 'key', selector: '#title', key: 'Enter' },
      { check: 'text', selector: 'li', text: '潮汐的故事（散文）', label: '在欄位裡按 Enter：表單送出，`handleSubmit` 收到 `React.FormEvent<HTMLFormElement>`，清單多了一本書' },
      { check: 'count', selector: '#page-note[hidden]', count: 1, label: '`e.preventDefault()` 取消了瀏覽器的預設送出：提示仍然藏著' },
      { do: 'select', selector: '#shelf', value: '小說' },
      { do: 'input', selector: '#title', value: '海風與燈塔' },
      { do: 'click', selector: 'form button' },
      { check: 'text', selector: 'li:nth-child(2)', text: '海風與燈塔（小說）', label: '型別寫錯了，程式照樣執行：選「小說」有效，因為型別在轉譯時就被拿掉了' },
      { do: 'input', selector: '#title', value: '寫錯了' },
      { do: 'key', selector: '#title', key: 'Escape' },
      { check: 'value', selector: '#title', value: '', label: '在欄位裡按 Escape：`handleKeyDown` 讀到 `e.key` 是 `Escape`，把欄位清空' },
    ],
  },
  {
    id: 'fe07-gift-order', title: '五種受控欄位，一個 state 物件',
    description: '送禮訂單的收件人、數量、版本、禮物包裝與卡片留言，全部由同一個 `order` 物件控制；下方的摘要與字數每次渲染時從 `order` 算出來。',
    files: { html: ROOT_PAGE, css: FORM_CSS, modules: { 'App.tsx': CONTROLLED_APP, 'main.tsx': MAIN } },
    observe: [
      { check: 'types', clean: true, label: '所有模組沒有型別錯誤：每個欄位寫回 `order` 的值都符合 `GiftOrder` 的型別' },
      { do: 'input', selector: '#quantity', value: '3' },
      { do: 'select', selector: '#format', value: 'hardcover' },
      { check: 'text', selector: '#summary', text: '送給 小安：精裝 3 本，共 NT$ 1350', label: '數量改成 3、版本改成精裝：`Number()` 把欄位的文字轉成數字，450 × 3 = 1350' },
      { do: 'check', selector: '#wrap', checked: true },
      { check: 'text', selector: '#summary', text: '送給 小安：精裝 3 本，含禮物包裝，共 NT$ 1380', label: '勾選禮物包裝：核取方塊的狀態從 `e.target.checked` 讀，總價多 30 元' },
      { do: 'input', selector: '#note', value: '生日快樂！' },
      { check: 'text', selector: '#note-count', text: '卡片留言 5 / 50 字', label: '多行文字欄位也是 `value` 加 `onChange`，字數跟著留言更新' },
      { do: 'input', selector: '#quantity', value: '' },
      { check: 'value', selector: '#quantity', value: '0', label: '把數量欄位清空：`Number(\'\')` 是 0，state 變成 0，欄位立刻顯示 0' },
    ],
  },
  {
    id: 'fe07-member-form', title: '送出時驗證，錯誤寫在欄位旁',
    description: '會員申請表單：`validate` 是元件外的純函式，回傳錯誤物件；送出時把錯誤存進 state，有錯的欄位加上 `aria-invalid` 與 `aria-describedby`，焦點移到第一個有錯的欄位。表單有 `noValidate`，欄位仍保留 `required` 與 `type="email"`。',
    files: { html: ROOT_PAGE, css: FORM_CSS, modules: { 'App.tsx': VALIDATION_APP, 'main.tsx': MAIN } },
    observe: [
      { do: 'click', selector: 'form button' },
      { check: 'text', selector: '#name-error', text: '請填寫姓名', label: '什麼都沒填就按「申請會員」：`onSubmit` 照樣執行（`noValidate`），姓名下方出現錯誤訊息' },
      { check: 'attr', selector: '#name', name: 'aria-invalid', value: 'true', label: '姓名欄位被標上 `aria-invalid="true"`' },
      { check: 'attr', selector: '#name', name: 'aria-describedby', value: 'name-error', label: '姓名欄位的 `aria-describedby` 指向錯誤訊息的 `id`：`name-error`' },
      { check: 'focus', selector: '#name', label: '焦點移到第一個有錯的欄位：姓名' },
      { do: 'input', selector: '#name', value: '林小安' },
      { do: 'input', selector: '#email', value: 'lin.example.com' },
      { do: 'click', selector: 'form button' },
      { check: 'focus', selector: '#email', label: '填好姓名、email 少了 @ 再送出：第一個有錯的欄位變成 email，焦點移到那裡' },
    ],
  },
  {
    id: 'fe07-subscribe', title: '送出中、成功與失敗',
    description: '訂閱新書通知：送出時狀態變成 `submitting`，按鈕停用並顯示「送出中…」；這個模擬伺服器回應 409，本文是 `{ "error": "這個 email 已經訂閱過了" }`，頁面把這段文字顯示在 `role="alert"` 的段落。',
    files: { html: ROOT_PAGE, css: FORM_CSS, modules: { 'App.tsx': SUBMIT_APP, 'main.tsx': MAIN } },
    setup: { api: [{ method: 'POST', path: '/api/subscriptions', status: 409, body: { error: '這個 email 已經訂閱過了' }, delay: 300 }] },
    observe: [
      { do: 'input', selector: '#email', value: 'an@example.com' },
      { do: 'click', selector: 'form button' },
      { do: 'click', selector: 'form button' },
      { check: 'attr', selector: 'form button', name: 'disabled', label: '送出之後、回應回來之前，按鈕是停用的（文字是「送出中…」）' },
      { check: 'request', method: 'POST', path: '/api/subscriptions', count: 1, body: { email: 'an@example.com' }, label: '連按兩次，只送出一次 POST，本文是 `{ "email": "an@example.com" }`' },
      { do: 'wait', ms: 300 },
      { check: 'text', selector: '[role="alert"]', text: '這個 email 已經訂閱過了', label: '伺服器回 409：`response.ok` 是 `false`，頁面顯示回應本文裡的 `error`' },
      { check: 'attr', selector: 'form button', name: 'disabled', match: 'absent', label: '回應回來之後，按鈕恢復可用' },
      { check: 'value', selector: '#email', value: 'an@example.com', label: '失敗時不清空欄位，使用者可以修改後再送' },
    ],
  },
];

// ---- exercises ------------------------------------------------------------------------------------------------------

const BOOKS = code`
export interface Book {
  id: number;
  title: string;
}

export const BOOKS: Book[] = [
  { id: 1, title: '潮汐的故事' },
  { id: 2, title: '海邊的一年' },
  { id: 3, title: '島嶼植物圖鑑' },
  { id: 4, title: '海風與燈塔' },
  { id: 5, title: '星空觀察手冊' },
];`;
const OTHER_BOOKS = code`
export interface Book {
  id: number;
  title: string;
}

export const BOOKS: Book[] = [
  { id: 11, title: '海龜的旅行' },
  { id: 12, title: '山城散步' },
  { id: 13, title: '深海的光' },
  { id: 14, title: '海港食堂' },
];`;
const SEARCH_STARTER = code`
import { useState } from 'react';
import { BOOKS } from './books';

export default function App() {
  const [query, setQuery] = useState('');
  // 依照 query 篩選書名
  const results = BOOKS;

  function clear() {
    setQuery('');
  }

  return (
    <section>
      <label htmlFor="search">搜尋書名</label>
      <input id="search" type="search" size={12} value={query} />
      <button type="button" onClick={clear}>清除</button>
      <ul>
        {results.map(book => <li key={book.id}>{book.title}</li>)}
      </ul>
    </section>
  );
}`;
const SEARCH_SOLUTION = code`
import { useState } from 'react';
import { BOOKS } from './books';

export default function App() {
  const [query, setQuery] = useState('');
  const keyword = query.trim();
  const results = BOOKS.filter(book => book.title.includes(keyword));

  function clear() {
    setQuery('');
  }

  return (
    <section>
      <label htmlFor="search">搜尋書名</label>
      <input id="search" type="search" size={12} value={query} onChange={e => setQuery(e.target.value)} />
      <button type="button" onClick={clear}>清除</button>
      <ul>
        {results.map(book => <li key={book.id}>{book.title}</li>)}
      </ul>
      {results.length === 0 && <p id="empty">找不到書名含「{keyword}」的書</p>}
    </section>
  );
}`;
const SEARCH_STORED = code`
import { useState } from 'react';
import { BOOKS } from './books';

export default function App() {
  const [query, setQuery] = useState('');
  const [results, setResults] = useState(BOOKS);

  function handleChange(e: React.ChangeEvent<HTMLInputElement>) {
    setQuery(e.target.value);
    setResults(results.filter(book => book.title.includes(e.target.value.trim())));
  }
  function clear() {
    setQuery('');
  }

  return (
    <section>
      <label htmlFor="search">搜尋書名</label>
      <input id="search" type="search" size={12} value={query} onChange={handleChange} />
      <button type="button" onClick={clear}>清除</button>
      <ul>
        {results.map(book => <li key={book.id}>{book.title}</li>)}
      </ul>
      {results.length === 0 && <p id="empty">找不到書名含「{query.trim()}」的書</p>}
    </section>
  );
}`;

const SHOP = code`
export type Format = 'paperback' | 'hardcover';

export interface OrderLine {
  quantity: number;
  format: Format;
  giftWrap: boolean;
}

// 購物車裡已經有的本數
export const IN_CART = 2;
const PRICES: Record<Format, number> = { paperback: 320, hardcover: 450 };

// 下拉選單給的是文字，換成 Format
export function toFormat(value: string): Format {
  return value === 'hardcover' ? 'hardcover' : 'paperback';
}

export function summary(line: OrderLine): string {
  const name = line.format === 'hardcover' ? '精裝' : '平裝';
  const total = PRICES[line.format] * line.quantity + (line.giftWrap ? 30 : 0);
  const wrap = line.giftWrap ? '，含禮物包裝' : '';
  return name + ' ' + line.quantity + ' 本' + wrap + '，共 NT$ ' + total + '；加入後購物車共 ' + (IN_CART + line.quantity) + ' 本';
}`;
const orderApp = (handlers: string, gift: string) => code`
import { useState } from 'react';
import { summary, toFormat, type Format } from './shop';

export default function App() {
  const [quantity, setQuantity] = useState(1);
  const [format, setFormat] = useState<Format>('paperback');
  const [giftWrap, setGiftWrap] = useState(false);

HANDLERS
  function reset() {
    setQuantity(1);
    setFormat('paperback');
    setGiftWrap(false);
  }

  return (
    <form>
      <label htmlFor="quantity">數量</label>
      <input id="quantity" type="number" min={1} value={quantity} onChange={handleQuantity} />
      <label htmlFor="format">版本</label>
      <select id="format" value={format} onChange={handleFormat}>
        <option value="paperback">平裝 NT$ 320</option>
        <option value="hardcover">精裝 NT$ 450</option>
      </select>
      GIFT
      <p id="summary">{summary({ quantity, format, giftWrap })}</p>
      <button type="button" id="reset" onClick={reset}>重設</button>
    </form>
  );
}`.replace('HANDLERS', handlers).replace('GIFT', gift);
const handlers = (...text: string[]) => text.map(t => '  ' + t).join('\n');
const QUANTITY_ANY = ['function handleQuantity(e: any) {', '  setQuantity(e.target.value);', '}'];
const QUANTITY_TYPED = ['function handleQuantity(e: React.ChangeEvent<HTMLInputElement>) {', '  setQuantity(Number(e.target.value));', '}'];
const FORMAT_WRONG = ['function handleFormat(e: React.ChangeEvent<HTMLInputElement>) {', '  setFormat(toFormat(e.target.value));', '}'];
const FORMAT_TYPED = ['function handleFormat(e: React.ChangeEvent<HTMLSelectElement>) {', '  setFormat(toFormat(e.target.value));', '}'];
const GIFT_TYPED = ['function handleGiftWrap(e: React.ChangeEvent<HTMLInputElement>) {', '  setGiftWrap(e.target.checked);', '}'];
const GIFT_UNCONTROLLED = '<label><input id="gift" type="checkbox" /> 禮物包裝（加 NT$ 30）</label>';
const GIFT_CONTROLLED = '<label><input id="gift" type="checkbox" checked={giftWrap} onChange={handleGiftWrap} /> 禮物包裝（加 NT$ 30）</label>';
const ORDER_STARTER = orderApp(handlers(...QUANTITY_ANY, ...FORMAT_WRONG), GIFT_UNCONTROLLED);
const ORDER_SOLUTION = orderApp(handlers(...QUANTITY_TYPED, ...FORMAT_TYPED, ...GIFT_TYPED), GIFT_CONTROLLED);

const ORDERS = code`
export interface OrderForm {
  name: string;
  email: string;
  address: string;
}
// 有錯的欄位才有訊息；空物件表示全部正確
export interface OrderErrors {
  name?: string;
  email?: string;
  address?: string;
}

export function validate(form: OrderForm): OrderErrors {
  const errors: OrderErrors = {};
  if (form.name.trim() === '') errors.name = '請填寫收件人姓名';
  if (!form.email.includes('@')) errors.email = '請填寫有效的 email';
  if (form.address.trim().length < 6) errors.address = '地址至少要 6 個字';
  return errors;
}

export async function sendOrder(form: OrderForm): Promise<void> {
  await fetch('/api/orders', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(form),
  });
}`;
const CHECKOUT_STARTER = code`
import { useState } from 'react';
import { sendOrder, validate, type OrderForm } from './orders';

export default function App() {
  const [form, setForm] = useState<OrderForm>({ name: '', email: '', address: '' });

  function handleSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    sendOrder(form);
  }

  return (
    <form onSubmit={handleSubmit} noValidate>
      <label htmlFor="name">收件人姓名</label>
      <input id="name" value={form.name} onChange={e => setForm({ ...form, name: e.target.value })} />
      <label htmlFor="email">email</label>
      <input id="email" type="email" value={form.email} onChange={e => setForm({ ...form, email: e.target.value })} />
      <label htmlFor="address">地址</label>
      <input id="address" value={form.address} onChange={e => setForm({ ...form, address: e.target.value })} />
      <button>送出訂單</button>
    </form>
  );
}`;
const CHECKOUT_SOLUTION = code`
import { useRef, useState } from 'react';
import { sendOrder, validate, type OrderErrors, type OrderForm } from './orders';

export default function App() {
  const [form, setForm] = useState<OrderForm>({ name: '', email: '', address: '' });
  const [errors, setErrors] = useState<OrderErrors>({});
  const nameRef = useRef<HTMLInputElement>(null);
  const emailRef = useRef<HTMLInputElement>(null);
  const addressRef = useRef<HTMLInputElement>(null);

  function handleSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const found = validate(form);
    setErrors(found);
    if (found.name) nameRef.current?.focus();
    else if (found.email) emailRef.current?.focus();
    else if (found.address) addressRef.current?.focus();
    else sendOrder(form);
  }

  return (
    <form onSubmit={handleSubmit} noValidate>
      <label htmlFor="name">收件人姓名</label>
      <input id="name" ref={nameRef} value={form.name} onChange={e => setForm({ ...form, name: e.target.value })}
        aria-invalid={errors.name ? true : undefined} aria-describedby={errors.name ? 'name-error' : undefined} />
      {errors.name && <p id="name-error" className="error">{errors.name}</p>}
      <label htmlFor="email">email</label>
      <input id="email" ref={emailRef} type="email" value={form.email} onChange={e => setForm({ ...form, email: e.target.value })}
        aria-invalid={errors.email ? true : undefined} aria-describedby={errors.email ? 'email-error' : undefined} />
      {errors.email && <p id="email-error" className="error">{errors.email}</p>}
      <label htmlFor="address">地址</label>
      <input id="address" ref={addressRef} value={form.address} onChange={e => setForm({ ...form, address: e.target.value })}
        aria-invalid={errors.address ? true : undefined} aria-describedby={errors.address ? 'address-error' : undefined} />
      {errors.address && <p id="address-error" className="error">{errors.address}</p>}
      <button>送出訂單</button>
    </form>
  );
}`;
const CHECKOUT_SENDS_ANYWAY = swap(CHECKOUT_SOLUTION, '    else sendOrder(form);', '    sendOrder(form);');
const CHECKOUT_QUERY_FOCUS = swap(swap(swap(swap(swap(CHECKOUT_SOLUTION,
  "import { useRef, useState } from 'react';", "import { useState } from 'react';"),
  '  const nameRef = useRef<HTMLInputElement>(null);\n  const emailRef = useRef<HTMLInputElement>(null);\n  const addressRef = useRef<HTMLInputElement>(null);\n', ''),
  "    if (found.name) nameRef.current?.focus();\n    else if (found.email) emailRef.current?.focus();\n    else if (found.address) addressRef.current?.focus();\n    else sendOrder(form);",
  "    const first = document.querySelector<HTMLInputElement>('[aria-invalid=\"true\"]');\n    if (first) first.focus();\n    else sendOrder(form);"),
  ' ref={nameRef}', ''), ' ref={emailRef}', '').replace(' ref={addressRef}', '');

const REVIEW_STARTER = code`
import { useState } from 'react';

type Status = 'idle' | 'submitting' | 'success' | 'error';

export default function App() {
  const [text, setText] = useState('');
  const [status, setStatus] = useState<Status>('idle');
  const [message, setMessage] = useState('');

  async function handleSubmit(e: React.FormEvent<HTMLFormElement>) {
    await fetch('/api/books/7/reviews', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ text }),
    });
    setStatus('success');
  }

  return (
    <form onSubmit={handleSubmit}>
      <label htmlFor="review">潮汐的故事：你的書評</label>
      <textarea id="review" rows={3} value={text} onChange={e => setText(e.target.value)} />
      <button>送出書評</button>
      <p role="status">{status === 'success' ? '已收到你的書評，謝謝！' : ''}</p>
      <p role="alert">{status === 'error' ? message : ''}</p>
    </form>
  );
}`;
const REVIEW_SOLUTION = code`
import { useState } from 'react';

type Status = 'idle' | 'submitting' | 'success' | 'error';

export default function App() {
  const [text, setText] = useState('');
  const [status, setStatus] = useState<Status>('idle');
  const [message, setMessage] = useState('');

  async function handleSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    if (status === 'submitting') return;
    setStatus('submitting');
    try {
      const response = await fetch('/api/books/7/reviews', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ text }),
      });
      if (!response.ok) {
        const data: { error?: string } = await response.json();
        setMessage(data.error ?? '送出失敗');
        setStatus('error');
        return;
      }
      setText('');
      setStatus('success');
    } catch {
      setMessage('無法連線，請稍後再試');
      setStatus('error');
    }
  }

  const sending = status === 'submitting';
  return (
    <form onSubmit={handleSubmit}>
      <label htmlFor="review">潮汐的故事：你的書評</label>
      <textarea id="review" rows={3} value={text} onChange={e => setText(e.target.value)} />
      <button disabled={sending}>{sending ? '送出中…' : '送出書評'}</button>
      <p role="status">{status === 'success' ? '已收到你的書評，謝謝！' : ''}</p>
      <p role="alert">{status === 'error' ? message : ''}</p>
    </form>
  );
}`;
const REVIEW_NO_PREVENT = swap(REVIEW_SOLUTION, '    e.preventDefault();\n', '');
const REVIEW_TWICE = swap(swap(REVIEW_SOLUTION, "    if (status === 'submitting') return;\n", ''), '<button disabled={sending}>', '<button>');
const REVIEW_TEXT = '讀完想去看海，推薦給喜歡散文的人。';
const reviewRoute = (status: number, body: unknown) => ({ api: [{ method: 'POST' as const, path: '/api/books/7/reviews', status, body, delay: 300 }] });
const failedReview = (text: string): WebStep[] => [
  { do: 'input', selector: '#review', value: text },
  { do: 'click', selector: 'form button' },
  { do: 'wait', ms: 300 },
];

const exercises: WebExercise[] = [
  {
    id: 'fe07-x-search', title: '受控的搜尋欄位',
    statement: 'index.html、main.tsx 與 books.ts 不能改。App.tsx 的搜尋欄位 `#search` 寫了 `value={query}`，卻沒有 `onChange`：打字沒有反應，清單也沒有篩選。請把它做成受控元件：輸入的文字寫進 `query`，清單只列出書名包含關鍵字（去掉前後空白）的書；一本都不符合時，在清單下方加一個 `id="empty"` 的段落，顯示「找不到書名含「關鍵字」的書」，例如「找不到書名含「火山」的書」。按「清除」要讓欄位變回空白、五本書全部回來。檢查會輸入「海」、「火山」，再輸入「海」並按「清除」；另一個頁面會用另一份書單再檢查一次。',
    hints: [
      '受控元件要兩樣東西：`value` 來自 state，`onChange` 把 `e.target.value` 寫回 state。',
      '篩選後的清單不必存進 state：每次渲染時用 `BOOKS.filter(…)` 從 `BOOKS` 與 `query` 算出來，`clear` 只要把 `query` 設回空字串。',
      '`onChange={e => setQuery(e.target.value)}`；`const results = BOOKS.filter(book => book.title.includes(query.trim()));`；沒有結果時 `{results.length === 0 && <p id="empty">…</p>}`。',
    ],
    explanation: '欄位的 `value` 來自 `query`，`onChange` 把每次輸入寫回 `query`，React 重新渲染時欄位顯示的就是 state，所以「清除」只要 `setQuery(\'\')`，欄位和清單會一起回到原狀。清單是從 `BOOKS` 與 `query` 算出來的值：每次渲染重新篩選一次，永遠從完整的書單開始，刪掉或清除關鍵字時被篩掉的書就會回來。`includes(\'\')` 對任何字串都是 `true`，所以關鍵字是空的時候五本書都在。另外寫一個標了 `React.ChangeEvent<HTMLInputElement>` 的處理函式也一樣正確。',
    fixed: { html: ROOT_PAGE, modules: { 'main.tsx': MAIN, 'books.ts': BOOKS } },
    starter: { modules: { 'App.tsx': SEARCH_STARTER } },
    solution: { modules: { 'App.tsx': SEARCH_SOLUTION } },
    steps: [
      { do: 'input', selector: '#search', value: '海' },
      { check: 'count', selector: 'li', count: 2, label: '輸入「海」：清單只剩書名包含「海」的 2 本書' },
      { do: 'input', selector: '#search', value: '火山' },
      { check: 'text', selector: '#empty', text: '找不到書名含「火山」的書', label: '一本都不符合時，`#empty` 顯示「找不到書名含「火山」的書」' },
      { do: 'input', selector: '#search', value: '海' },
      { do: 'click', selector: 'section button' },
      { check: 'value', selector: '#search', value: '', label: '按「清除」之後，欄位變回空白' },
      { check: 'count', selector: 'li', count: 5, label: '按「清除」之後，五本書全部回來' },
      { check: 'types', clean: true, label: '所有模組沒有型別錯誤' },
    ],
    variants: [{
      title: '另一份書單',
      fixed: { modules: { 'books.ts': OTHER_BOOKS } },
      steps: [
        { do: 'input', selector: '#search', value: '海' },
        { check: 'count', selector: 'li', count: 3, label: '另一份書單裡有 3 本書名包含「海」' },
        { do: 'click', selector: 'section button' },
        { check: 'count', selector: 'li', count: 4, label: '清除之後 4 本書都回來' },
      ],
    }],
    mistakes: [
      {
        files: { modules: { 'App.tsx': swap(SEARCH_SOLUTION, 'value={query} onChange', 'defaultValue="" onChange') } },
        why: '欄位改成 `defaultValue`，就不再由 state 控制：輸入時清單照樣篩選，但按「清除」只改了 `query`，欄位裡的「海」還在，畫面和 state 對不上了。要讓 state 能清空欄位，欄位的 `value` 必須來自 state。',
      },
      {
        files: { modules: { 'App.tsx': SEARCH_STORED } },
        why: '把篩選結果另外存成 state，每次都從上一次的結果再篩一次：輸入「火山」之後清單已經空了，再輸入「海」或按「清除」，被篩掉的書都回不來。清單是從 `BOOKS` 與 `query` 算出來的值，每次渲染重新計算就好，不必存。',
      },
    ],
  },
  {
    id: 'fe07-x-order-line', title: '數量、版本與禮物包裝',
    statement: 'index.html、main.tsx 與 shop.ts 不能改。shop.ts 的 `summary(line)` 把一筆訂購資料變成 `#summary` 裡的文字，它要的 `quantity` 是數字、`format` 是 `\'paperback\' | \'hardcover\'`、`giftWrap` 是布林值；`toFormat` 把下拉選單的文字換成 `Format`。App.tsx 的三個欄位各有一個問題：數量的處理函式用了 `any`，把欄位的文字直接存進數字的 state；版本的處理函式寫成 `HTMLInputElement` 的事件，編譯器回報 TS2322；禮物包裝的核取方塊 `#gift` 沒有接上 `giftWrap`。請讓三個欄位都成為受控元件，每個處理函式的事件都標上對應元素的型別（不要用 `any`），`#summary` 隨著每個欄位更新。「重設」按鈕已經寫好，它只把三個 state 設回初始值：欄位受控時，畫面也會跟著回去。檢查會把數量改成 3、版本改成精裝，勾選、取消、再勾選禮物包裝，最後按「重設」。',
    hints: [
      '先把 `e: any` 換成 `e: React.ChangeEvent<HTMLInputElement>`，看編譯器對 `setQuantity(e.target.value)` 說什麼：欄位給的是文字。',
      '下拉選單的事件是 `React.ChangeEvent<HTMLSelectElement>`；核取方塊要用 `checked={giftWrap}`，勾選狀態從 `e.target.checked` 讀。',
      '`setQuantity(Number(e.target.value));`，再寫一個 `function handleGiftWrap(e: React.ChangeEvent<HTMLInputElement>) { setGiftWrap(e.target.checked); }`，交給 `<input id="gift" type="checkbox" checked={giftWrap} onChange={handleGiftWrap} />`。',
    ],
    explanation: '欄位的 `e.target.value` 一律是字串，`type="number"` 也一樣。`any` 讓編譯器看不到這件事，文字「3」被存進數字的 state，`IN_CART + quantity` 就成了字串相接的「23」。把事件標成 `React.ChangeEvent<HTMLInputElement>` 之後，編譯器在 `setQuantity(e.target.value)` 回報 TS2345，提醒你用 `Number()` 轉換。事件型別的 `<…>` 要寫觸發它的元素：下拉選單是 `HTMLSelectElement`，寫錯就是 TS2322。核取方塊的狀態在 `checked`，不是 `value`；用 `checked={giftWrap}` 讓它受控，「重設」改了 state，勾選也跟著消失。直接在 JSX 裡寫箭頭函式（`onChange={e => setQuantity(Number(e.target.value))}`）也正確，參數的型別會從 `onChange` 推論出來。',
    fixed: { html: ROOT_PAGE, css: FORM_CSS, modules: { 'main.tsx': MAIN, 'shop.ts': SHOP } },
    starter: { modules: { 'App.tsx': ORDER_STARTER } },
    solution: { modules: { 'App.tsx': ORDER_SOLUTION } },
    steps: [
      { check: 'types', clean: true, label: '所有模組沒有型別錯誤：每個處理函式的事件型別都對應它的元素' },
      { do: 'input', selector: '#quantity', value: '3' },
      { check: 'text', selector: '#summary', text: '平裝 3 本，共 NT$ 960；加入後購物車共 5 本', label: '數量改成 3：共 960 元，加入後購物車共 5 本（數量是數字，不是文字）' },
      { do: 'select', selector: '#format', value: 'hardcover' },
      { do: 'check', selector: '#gift', checked: true },
      { check: 'text', selector: '#summary', text: '精裝 3 本，含禮物包裝，共 NT$ 1380；加入後購物車共 5 本', label: '版本改成精裝、勾選禮物包裝：摘要跟著更新，總價加 30 元' },
      { do: 'check', selector: '#gift', checked: false },
      { check: 'text', selector: '#summary', text: '精裝 3 本，共 NT$ 1350；加入後購物車共 5 本', label: '取消禮物包裝：摘要回到沒有包裝的樣子' },
      { do: 'check', selector: '#gift', checked: true },
      { do: 'click', selector: '#reset' },
      { check: 'value', selector: '#gift', value: false, label: '再勾選一次後按「重設」：state 回到初始值，核取方塊也跟著取消勾選' },
      { check: 'value', selector: '#quantity', value: '1', label: '按「重設」之後，數量欄位也回到 1' },
    ],
    mistakes: [
      {
        files: { modules: { 'App.tsx': orderApp(handlers(...QUANTITY_ANY, ...FORMAT_TYPED, ...GIFT_TYPED), GIFT_CONTROLLED) } },
        why: '數量的處理函式還是 `e: any`：編譯器沒有抱怨，但存進 state 的是文字「3」。乘法會把文字轉成數字，所以總價看起來是對的；加法卻變成字串相接，「加入後購物車共 23 本」。把事件標上型別，編譯器就會指出這裡少了 `Number()`。',
      },
      {
        files: { modules: { 'App.tsx': orderApp(handlers(...QUANTITY_TYPED, ...FORMAT_TYPED, 'function handleGiftWrap(e: React.ChangeEvent<HTMLInputElement>) {', "  setGiftWrap(e.target.value === 'on');", '}'), GIFT_CONTROLLED) } },
        why: '核取方塊的 `value` 不管有沒有勾都是 `\'on\'`（沒寫 `value` 屬性時的預設值），所以這樣寫永遠得到 `true`：勾得起來，卻取消不掉。勾選狀態要從 `e.target.checked` 讀。',
      },
    ],
  },
  {
    id: 'fe07-x-checkout', title: '送出前驗證訂單',
    statement: 'index.html、style.css、main.tsx 與 orders.ts 不能改。orders.ts 的 `validate(form)` 回傳錯誤物件，有錯的欄位才有訊息（`name`、`email`、`address`）；`sendOrder(form)` 向 `/api/orders` 送出 POST。現在的 App.tsx 一按「送出訂單」就呼叫 `sendOrder`，什麼都不檢查。請在送出時先驗證：有錯時不送出任何請求，在每個有錯的欄位後面顯示 `validate` 給的訊息，訊息元素的 `id` 是欄位的 `id` 加上 `-error`（`name-error`、`email-error`、`address-error`）；有錯的欄位加上 `aria-invalid="true"`，並用 `aria-describedby` 指向它的訊息；焦點移到第一個有錯的欄位（依姓名、email、地址的順序）。三欄都正確才呼叫 `sendOrder`。表單的 `noValidate` 請保留。檢查會先只填姓名就送出，再把三欄填好送出；另一個頁面會什麼都不填就送出。',
    hints: [
      '在 `handleSubmit` 裡先呼叫 `validate(form)`，把結果存進一個錯誤的 state（型別可以用 orders.ts 的 `OrderErrors`），用它決定要不要送出。',
      '每個欄位：`aria-invalid={errors.email ? true : undefined}`、`aria-describedby={errors.email ? \'email-error\' : undefined}`，後面接 `{errors.email && <p id="email-error">{errors.email}</p>}`。',
      '焦點要用這次 `validate` 的結果決定，不要去畫面上找：`const emailRef = useRef<HTMLInputElement>(null);`、欄位寫 `ref={emailRef}`，有錯時 `emailRef.current?.focus()`，最後 `else sendOrder(form);`。',
    ],
    explanation: '`validate` 的結果有兩個用途：存進 state，讓下一次渲染把訊息、`aria-invalid` 與 `aria-describedby` 畫出來；同時在這次的處理函式裡決定焦點與要不要送出。焦點必須用這份結果決定，因為 state 是快照：呼叫 `setErrors` 之後，這次執行中的畫面還沒有更新，去找 `[aria-invalid="true"]` 只會找到上一次的錯誤。ref 讓你拿到欄位的 DOM 元素，`focus()` 把使用者直接帶到要修正的地方，螢幕閱讀器也會唸出 `aria-describedby` 指向的訊息。有錯時不呼叫 `sendOrder`，伺服器就不會收到不完整的訂單；不過伺服器仍然要自己再驗證一次。用陣列加 `find` 找出第一個有錯的欄位，或用 `document.getElementById` 取得欄位再 `focus()`，也都正確。',
    fixed: { html: ROOT_PAGE, css: FORM_CSS, modules: { 'main.tsx': MAIN, 'orders.ts': ORDERS } },
    setup: { api: [{ method: 'POST', path: '/api/orders', status: 201, body: { id: 1024 } }] },
    starter: { modules: { 'App.tsx': CHECKOUT_STARTER } },
    solution: { modules: { 'App.tsx': CHECKOUT_SOLUTION } },
    steps: [
      { do: 'input', selector: '#name', value: '林小安' },
      { do: 'click', selector: 'form button' },
      { check: 'text', selector: '#email-error', text: '請填寫有效的 email', label: '只填姓名就送出：`#email-error` 顯示 email 的錯誤訊息' },
      { check: 'attr', selector: '#email', name: 'aria-invalid', value: 'true', label: 'email 欄位被標上 `aria-invalid="true"`' },
      { check: 'attr', selector: '#email', name: 'aria-describedby', value: 'email-error', match: 'includes', label: 'email 欄位的 `aria-describedby` 指向 `email-error`' },
      { check: 'focus', selector: '#email', label: '焦點移到第一個有錯的欄位：姓名已經填好，所以是 email' },
      { check: 'request', method: 'POST', path: '/api/orders', count: 0, label: '有錯時沒有送出任何請求' },
      { do: 'input', selector: '#email', value: 'lin@example.com' },
      { do: 'input', selector: '#address', value: '海港路 12 號 3 樓' },
      { do: 'click', selector: 'form button' },
      { do: 'wait', ms: 100 },
      { check: 'request', method: 'POST', path: '/api/orders', count: 1, body: { name: '林小安', email: 'lin@example.com', address: '海港路 12 號 3 樓' }, label: '三欄都正確再送出：只送出一次 POST，本文是三個欄位的值' },
    ],
    variants: [{
      title: '什麼都不填就送出',
      setup: { api: [{ method: 'POST', path: '/api/orders', status: 201, body: { id: 1024 } }] },
      steps: [
        { do: 'click', selector: 'form button' },
        { check: 'focus', selector: '#name', label: '焦點在姓名' },
        { check: 'text', selector: '#name-error', text: '請填寫收件人姓名', label: '姓名的訊息' },
        { check: 'text', selector: '#address-error', text: '地址至少要 6 個字', label: '地址的訊息' },
        { check: 'attr', selector: '#address', name: 'aria-invalid', value: 'true', label: '地址被標成不正確' },
        { check: 'request', method: 'POST', path: '/api/orders', count: 0, label: '沒有送出' },
      ],
    }],
    mistakes: [
      {
        files: { modules: { 'App.tsx': CHECKOUT_SENDS_ANYWAY } },
        why: '錯誤找到了、也顯示了，卻沒有在那裡停下來：`sendOrder(form)` 不在 `else` 裡，每次都會執行，伺服器收到一張沒有 email 的訂單。有錯時要停止送出（`return`，或像參考解答一樣放在最後的 `else`）。',
      },
      {
        files: { modules: { 'App.tsx': CHECKOUT_QUERY_FOCUS } },
        why: '`setErrors` 之後馬上用 `document.querySelector(\'[aria-invalid="true"]\')` 找欄位：state 是快照，這次的處理函式執行時畫面還沒有重新渲染，第一次送出什麼也找不到，焦點停在按鈕上，程式還以為沒有錯，把沒有 email 的訂單送了出去（下一次送出找到的則是上一次的錯誤）。用這次 `validate` 的結果決定焦點與要不要送出，再用 ref 拿到那個欄位。',
      },
    ],
  },
  {
    id: 'fe07-x-review', title: '書評的送出流程',
    statement: 'index.html 與 main.tsx 不能改。書評表單要向 `/api/books/7/reviews` 送出 POST，本文是 JSON `{ "text": 書評內容 }`。現在的 App.tsx 送得出去，但是：沒有取消瀏覽器的預設送出（頁面下方會出現提示）、送出中按鈕還能再按、伺服器回錯誤或網路斷線時什麼也不顯示、成功後欄位沒有清空。請完成送出流程：送出中按鈕停用（`disabled`），連按兩次也只送出一次請求；伺服器回應成功時，`role="status"` 的段落顯示「已收到你的書評，謝謝！」，清空 `#review`，按鈕恢復可用；回應不成功（例如 400）時，`role="alert"` 的段落顯示回應本文裡 `error` 的文字（例如本文是 `{ "error": "書評至少要 10 個字" }` 就顯示「書評至少要 10 個字」），欄位保留使用者寫的內容，按鈕恢復可用；網路錯誤時 `role="alert"` 顯示「無法連線，請稍後再試」。檢查用的伺服器 300 毫秒後回應；另外兩個頁面會讓伺服器回 400、讓網路斷線。',
    hints: [
      '處理函式的第一行是 `e.preventDefault();`。接著用 `status` 擋住送出中的第二次送出，再把狀態設成 `\'submitting\'`，按鈕寫 `disabled={status === \'submitting\'}`。',
      '`fetch` 只有在網路錯誤時才會失敗（進到 `catch`）；伺服器回 400 時它照樣成功，要自己檢查 `response.ok`，不成功就 `await response.json()` 讀出 `error`。',
      '用 `try { … } catch { … }` 包住 `fetch`：`!response.ok` 時 `setMessage(data.error ?? \'送出失敗\'); setStatus(\'error\'); return;`；成功時 `setText(\'\'); setStatus(\'success\');`；`catch` 裡 `setMessage(\'無法連線，請稍後再試\'); setStatus(\'error\');`。',
    ],
    explanation: '送出流程是一個狀態機：`idle` → `submitting` → `success` 或 `error`。`e.preventDefault()` 讓瀏覽器不做自己的送出，頁面留在原地等回應。進入 `submitting` 時按鈕停用，使用者看得到「正在送」，也按不出第二次；處理函式開頭的 `if (status === \'submitting\') return;` 再替不經過按鈕的送出多擋一層。`fetch` 在伺服器回 400 時不會拒絕，所以先看 `response.ok`，再從本文讀出伺服器說的原因；真正的網路錯誤才會進到 `catch`，這時沒有回應可讀，只能顯示自己準備的訊息。成功後才清空欄位，失敗時保留使用者寫的內容，讓他修改後再送。用 `.then()` 串接、或另外用一個布林值的 state 表示「送出中」，也都正確。',
    fixed: { html: GUARD_PAGE, css: FORM_CSS, modules: { 'main.tsx': MAIN } },
    setup: reviewRoute(201, { id: 31 }),
    starter: { modules: { 'App.tsx': REVIEW_STARTER } },
    solution: { modules: { 'App.tsx': REVIEW_SOLUTION } },
    steps: [
      { do: 'input', selector: '#review', value: REVIEW_TEXT },
      { do: 'click', selector: 'form button' },
      { do: 'click', selector: 'form button' },
      { check: 'attr', selector: 'form button', name: 'disabled', label: '送出之後、伺服器回應之前，按鈕是停用的' },
      { check: 'request', method: 'POST', path: '/api/books/7/reviews', count: 1, body: { text: REVIEW_TEXT }, label: '連按兩次只送出一次 POST，本文是 `{ "text": 書評 }`' },
      { check: 'count', selector: '#page-note[hidden]', count: 1, label: '送出被取消了：頁面下方的提示沒有出現' },
      { do: 'wait', ms: 300 },
      { check: 'text', selector: '[role="status"]', text: '已收到你的書評，謝謝！', label: '伺服器回應成功：`role="status"` 的段落顯示「已收到你的書評，謝謝！」' },
      { check: 'value', selector: '#review', value: '', label: '成功之後，書評欄位被清空' },
      { check: 'attr', selector: 'form button', name: 'disabled', match: 'absent', label: '回應回來之後，按鈕恢復可用' },
    ],
    variants: [
      {
        title: '伺服器回 400 與錯誤訊息',
        setup: reviewRoute(400, { error: '今天已經寫過這本書的書評' }),
        steps: [
          ...failedReview('好看'),
          { check: 'text', selector: '[role="alert"]', text: '今天已經寫過這本書的書評', label: '顯示伺服器的 error' },
          { check: 'value', selector: '#review', value: '好看', label: '欄位保留原本的內容' },
          { check: 'attr', selector: 'form button', name: 'disabled', match: 'absent', label: '按鈕恢復可用' },
        ],
      },
      {
        title: '網路斷線',
        setup: { api: [{ method: 'POST', path: '/api/books/7/reviews', fail: true, delay: 300 }] },
        steps: [
          ...failedReview(REVIEW_TEXT),
          { check: 'text', selector: '[role="alert"]', text: '無法連線，請稍後再試', label: '顯示無法連線' },
          { check: 'value', selector: '#review', value: REVIEW_TEXT, label: '欄位保留原本的內容' },
          { check: 'attr', selector: 'form button', name: 'disabled', match: 'absent', label: '按鈕恢復可用' },
        ],
      },
    ],
    mistakes: [
      {
        files: { modules: { 'App.tsx': REVIEW_NO_PREVENT } },
        why: '少了 `e.preventDefault()`：React 的處理函式照樣執行，請求也送出了，但瀏覽器接著做它自己的送出，真的網頁會在這時載入新的頁面，等待中的回應與所有 state 都跟著消失。頁面下方的提示說的就是這件事。',
      },
      {
        files: { modules: { 'App.tsx': REVIEW_TWICE } },
        why: '送出中沒有停用按鈕，處理函式開頭也沒有擋住：連按兩次就送出兩則一模一樣的書評。進入 `submitting` 時要讓按鈕 `disabled`，並在處理函式開頭檢查目前的狀態。',
      },
    ],
  },
];

export const FE07: LessonContent = {
  lessonId: 'FE07',
  motivation: '島嶼書店的搜尋框、訂購數量、結帳表單與書評，都要接住使用者的點擊與輸入，再把結果送到伺服器。這一課教你把事件處理函式交給 React 並標上正確的事件型別，用受控元件讓每個欄位的值都來自 state，在送出前驗證、把錯誤清楚地標在欄位旁，最後寫出一個不會重複送出、成功與失敗都有回饋的送出流程。',
  sections: [
    {
      id: 'fe07-events', title: '事件處理：交出函式，不要呼叫它',
      blocks: [
        { type: 'p', text: 'FE05 用函式元件與 JSX 描述畫面、以穩定的 `key` 渲染清單；FE06 用 props 把資料往下傳、用 `useState` 保存會變動的資料，並把共用的狀態提升到共同的父元件。state 是一張快照：呼叫 `setCart` 會讓元件重新渲染，但這一次執行中的 `cart` 不會變。這一課處理資料的另一個來源：使用者的點擊、輸入與送出。' },
        { type: 'p', text: 'WEB09 用 `addEventListener` 替元素加上監聽器。在 React 裡，事件處理（event handling）直接寫在 JSX 的屬性上：`onClick`、`onChange`、`onSubmit`、`onKeyDown`，名稱是駝峰式，值是一個函式。React 先把這個函式收著，事件真的發生時才呼叫它。所以大括號裡要放「函式本身」：不需要引數時寫名稱就好，例如 `onClick={clearAll}`；需要引數時包一層箭頭函式，例如 `onClick={() => remove(book.id)}`，點擊時箭頭函式才執行，再帶著這本書的 `id` 呼叫 `remove`。' },
        { type: 'p', text: '這一課的頁面和 FE05、FE06 一樣是模組頁面：index.html 載入 main.tsx，main.tsx 把 App.tsx 的 `App` 渲染進 `#root`，瀏覽器執行的是編譯器轉成的 JavaScript。頁面用的是 React 的 production 版本，開發版才有的警告不會出現在主控台。下面的購物車有三種按鈕，其中「印出書單」寫錯了。' },
        { type: 'example', id: 'fe07-handlers' },
        { type: 'p', text: '先看診斷：第 32 行是 TS2322，`Type \'void\' is not assignable to type \'MouseEventHandler<HTMLButtonElement> | undefined\'.`。`printList()` 有括號，表示「現在就呼叫」，交給 `onClick` 的是它的回傳值 `void`，不是函式。再看主控台：還沒有人按任何按鈕，書單已經印出來了，因為渲染 JSX 時就執行了 `printList()`；移除一本書，畫面重新渲染，它又執行一次；真的按下「印出書單」反而什麼也沒發生。改成 `onClick={printList}` 或 `onClick={() => printList()}` 就對了。打開「動手改這個範例」試試看，改完之後主控台只在按下按鈕時才出現書單。' },
        { type: 'table', head: ['寫法', '交給 React 的是什麼', '什麼時候執行'], rows: [
          ['`onClick={clearAll}`', '函式 `clearAll` 本身', '點擊時'],
          ['`onClick={() => remove(book.id)}`', '一個新的箭頭函式', '點擊時，箭頭函式再呼叫 `remove(book.id)`'],
          ['`onClick={printList()}`', '`printList` 的回傳值（這裡是 `undefined`）', '每次渲染時；點擊時什麼也不做'],
        ] },
        { type: 'callout', tone: 'warning', title: '在渲染時呼叫會改 state 的函式', text: '如果寫成 `onClick={clear()}`，而 `clear` 裡呼叫了 `setQuery(\'\')`，問題更嚴重：渲染時改 state，React 就要再渲染一次，再渲染又改一次 state，永遠停不下來。React 會偵測到這種情況並丟出錯誤，整個元件不再顯示，畫面一片空白。看到 `onClick`、`onChange` 的大括號裡有一個「名稱加括號」，先懷疑這個錯誤。' },
      ],
    },
    {
      id: 'fe07-event-object', title: '事件物件與它的型別',
      blocks: [
        { type: 'p', text: 'React 呼叫處理函式時，會傳入一個事件物件。它是 React 包裝過的事件，常用的成員和瀏覽器的事件相同：`e.target` 是觸發事件的元素，`e.key` 是按下的鍵，`e.preventDefault()` 取消瀏覽器的預設行為。處理函式直接寫在 JSX 裡時，TypeScript 會從它所在的位置推論參數的型別；另外寫成具名的函式時，就要自己標上型別，否則在 strict 模式下得到 TS7006：`Parameter \'e\' implicitly has an \'any\' type.`。React 的型別以 `React.` 開頭，這些頁面不必另外匯入就能使用；也可以寫 `import { type ChangeEvent } from \'react\';`，之後直接寫 `ChangeEvent<HTMLInputElement>`。' },
        { type: 'table', head: ['事件屬性', '參數的型別', '常用的成員'], rows: [
          ['`onChange`（文字欄位、核取方塊）', '`React.ChangeEvent<HTMLInputElement>`', '`e.target.value`、`e.target.checked`'],
          ['`onChange`（下拉選單）', '`React.ChangeEvent<HTMLSelectElement>`', '`e.target.value`'],
          ['`onChange`（多行文字）', '`React.ChangeEvent<HTMLTextAreaElement>`', '`e.target.value`'],
          ['`onKeyDown`', '`React.KeyboardEvent<HTMLInputElement>`', '`e.key`，例如 `Enter`、`Escape`'],
          ['`onSubmit`', '`React.FormEvent<HTMLFormElement>`', '`e.preventDefault()`'],
          ['`onClick`', '`React.MouseEvent<HTMLButtonElement>`', '很多時候用不到事件物件'],
        ] },
        { type: 'p', text: '角括號裡寫的是觸發事件的元素，它決定 `e.target` 有哪些成員：`HTMLInputElement` 有 `value` 與 `checked`，`HTMLSelectElement` 有 `value` 與 `options`。另一件要事是 `onSubmit` 的第一行。WEB04 學過，表單會把資料送到 `action` 指定的網址；瀏覽器接著載入新的頁面，沒寫 `action` 時送往目前的網址，等於重新載入這一頁。在 React 的頁面裡，這等於丟掉所有 state。所以 `onSubmit` 的處理函式一開始就呼叫 `e.preventDefault()`，由程式自己處理送出。預覽不會真的離開這一頁，所以下面的頁面放了一段固定的小指令稿：送出沒有被取消時，它把真的瀏覽器會發生的事寫在頁面上。' },
        { type: 'example', id: 'fe07-event-types' },
        { type: 'p', text: '第 32 行的 TS2322 訊息第一行是 `Type \'(e: ChangeEvent<HTMLInputElement, Element>) => void\' is not assignable to type \'ChangeEventHandler<HTMLSelectElement, HTMLSelectElement>\'.`，意思是「接受文字欄位事件的函式，不能當成下拉選單的處理函式」；縮排的下面幾行逐層說明原因，最後一行列出 `HTMLSelectElement` 缺少哪些 `HTMLInputElement` 的成員。把 `handleShelf` 的型別改成 `React.ChangeEvent<HTMLSelectElement>`，診斷就消失。型別寫錯時頁面照樣執行，選「小說」也有效，因為型別在轉譯時就被拿掉了；編譯器的工作是在執行之前指出不一致。在欄位裡按 Enter 會送出表單（WEB04 的隱式送出），`handleSubmit` 收到事件、先取消預設送出，所以提示一直藏著。在範例裡刪掉 `e.preventDefault();` 再按「加入」，提示就會出現。' },
        { type: 'callout', tone: 'tip', title: '事件寫在 JSX 裡，型別自動推論', text: '`<input onChange={e => setTitle(e.target.value)} />` 裡的 `e` 不必標型別，TypeScript 從 `onChange` 推論出它是 `React.ChangeEvent<HTMLInputElement>`。處理函式比較長、或要給好幾個元素共用時，才另外寫成具名的函式並標上型別。不論哪一種，都不要寫 `e: any`：它關掉了檢查，後面讀 `e.target.value` 得到的值也跟著變成 `any`。' },
      ],
    },
    {
      id: 'fe07-controlled', title: '受控元件：欄位的值來自 state',
      blocks: [
        { type: 'p', text: '一般的 `<input>` 自己記著使用者打的字。如果 React 的 state 也記著一份，畫面上就有兩個「真正的值」，遲早對不上：程式把 state 清空了，欄位卻還留著舊字，這正是 FE01 看過的不同步。受控元件（controlled component）的做法是只留一個來源：欄位的 `value` 來自 state，`onChange` 把新的值寫回 state。使用者每按一個鍵，經過「`onChange` → 設定 state → 重新渲染 → 欄位顯示 state」這一圈，欄位顯示的永遠是 state。好處是 state 可以反過來控制欄位：清空、預先填好、改成大寫，或一邊打字一邊算出結果。' },
        { type: 'table', head: ['欄位', '由 state 控制的屬性', '從事件讀出新值', '要注意的事'], rows: [
          ['文字 `<input>`', '`value`', '`e.target.value`', '初始值用 `\'\'`，不要用 `undefined`'],
          ['數字 `<input type="number">`', '`value`', '`Number(e.target.value)`', '`e.target.value` 一律是字串'],
          ['下拉選單 `<select>`', '`<select>` 的 `value`', '`e.target.value`', '也是字串；要換成聯集型別時先檢查'],
          ['核取方塊 `<input type="checkbox">`', '`checked`', '`e.target.checked`', '`value` 和勾選無關'],
          ['多行文字 `<textarea>`', '`value`', '`e.target.value`', '不是把文字寫在標籤中間'],
        ] },
        { type: 'p', text: '下面的送禮訂單把五個欄位放在同一個 state 物件 `order` 裡，每個 `onChange` 用展開運算子複製其他欄位、只換掉自己那一個（FE06 的不可變更新）。摘要與字數不另外存，每次渲染時從 `order` 算出來。' },
        { type: 'example', id: 'fe07-gift-order' },
        { type: 'p', text: '在預覽裡改數量、換版本、勾選禮物包裝，摘要立刻跟著變。數量欄位明明是 `type="number"`，`e.target.value` 仍然是字串「3」，所以要用 `Number()` 轉換；`order` 的型別說 `quantity` 是 `number`，忘了轉換時編譯器會指出來。最後一項檢查把數量欄位清空：`Number(\'\')` 是 0，state 變成 0，欄位立刻顯示 0，使用者沒辦法讓它暫時空著。需要允許空白時，可以在 state 裡存欄位的文字，用到時再轉成數字。核取方塊要看 `checked`：它的 `value` 沒寫時固定是 `\'on\'`，不論有沒有勾選。' },
        { type: 'callout', tone: 'warning', title: '只寫 value 不寫 onChange，欄位就打不進字', text: '`<input value={query} />` 而沒有 `onChange`，欄位的值永遠等於 `query`：使用者按鍵，React 重新渲染時又把它設回 state 的值，看起來就像欄位壞了。另一個常見的錯是初始值寫成 `undefined`，之後才變成字串：欄位一開始不受控、後來變成受控。React 的開發版會在主控台警告這兩件事，這裡用的 production 版不會，所以要靠自己記得：`value` 一定配 `onChange`，初始值用 `\'\'`。' },
        { type: 'p', text: '一個欄位一個 `useState`，還是整張表單一個 state 物件？前者每個更新函式都很單純，適合欄位少、彼此無關的表單；後者把表單的資料放在一起，送出時直接拿整個物件，但每次更新都要記得 `{ ...order, … }` 複製其他欄位。兩種都正確，依表單大小選擇。也有不受控的寫法：用 `defaultValue`（核取方塊用 `defaultChecked`）只給初始值，之後由欄位自己記著，送出時再用 ref 或 `FormData` 讀出來。它的程式比較短，適合送出時才需要讀取內容的簡單表單；但欄位的值不由 state 決定，改 state 不會改變欄位，「清除」「重設」這類按鈕就做不到，state 與畫面也可能對不上。' },
      ],
    },
    {
      id: 'fe07-validation', title: '表單驗證：送出前檢查，錯誤寫在欄位旁',
      blocks: [
        { type: 'p', text: 'WEB04 的原生驗證屬性（`required`、`type="email"`、`min`）仍然有用：手機通常會依 `type` 換成適合的鍵盤，`required` 也讓輔助科技知道這一欄必填。但只靠它們不夠：錯誤訊息的文字與樣式由瀏覽器決定，「地址至少 6 個字」這種店家自己的規則要寫程式，而且瀏覽器裡的一切都可以被繞過，有人可以不經過表單直接送請求。所以伺服器一定要再驗證一次；瀏覽器端的表單驗證（form validation）是為了讓使用者早點知道哪裡要改，不是安全措施。' },
        { type: 'p', text: '常見的做法是：表單加上 `noValidate`，讓送出一定會到達你的 `onSubmit`（屬性仍然留著當說明）；寫一個純函式 `validate(form)`，回傳錯誤物件，例如 `{ email: \'email 裡要有 @\' }`，空物件代表全部正確；送出時呼叫它、把結果存進 state，有錯就不送出。畫面上，每個有錯的欄位後面放一段錯誤訊息並給它 `id`，欄位加上 `aria-invalid="true"` 與指向這個 `id` 的 `aria-describedby`（WEB13）：焦點回到欄位時，螢幕閱讀器除了欄位名稱，通常也會接著唸出錯誤訊息。最後把焦點移到第一個有錯的欄位，使用者不必自己找。' },
        { type: 'p', text: '移動焦點需要拿到欄位的 DOM 元素，React 的做法是 ref：`const nameRef = useRef<HTMLInputElement>(null);` 建立一個在每次渲染之間都保留的小盒子，把它交給欄位的 `ref={nameRef}`，畫面建好後 `nameRef.current` 就是那個 `<input>`，可以呼叫 `nameRef.current?.focus()`。這裡用 `?.` 是因為型別上它可能是 `null`。' },
        { type: 'example', id: 'fe07-member-form' },
        { type: 'p', text: '什麼都不填就按「申請會員」：因為有 `noValidate`，瀏覽器不攔下送出，`handleSubmit` 執行，姓名下方出現「請填寫姓名」，欄位被標上 `aria-invalid="true"`、`aria-describedby="name-error"`，焦點也移到姓名。填好姓名、email 少了 @ 再送出，第一個有錯的欄位變成 email，焦點跟著過去。驗證也可以在欄位失去焦點時（`onBlur`）做一次，但最好等使用者離開過這一欄之後才顯示錯誤，不要在他還沒打完字時就責備他。' },
        { type: 'callout', tone: 'warning', title: '設定 state 之後，這次的畫面還沒變', text: '焦點要用這次 `validate` 的結果決定，不能在 `setErrors(found)` 之後馬上用 `document.querySelector(\'[aria-invalid="true"]\')` 去畫面上找。state 是快照：處理函式執行完、React 重新渲染之後，新的 `aria-invalid` 才會出現在畫面上。在那之前去找，第一次送出什麼也找不到，第二次找到的則是上一次的錯誤。' },
        { type: 'callout', tone: 'warning', title: '瀏覽器端的驗證不能取代伺服器', text: '`validate` 擋得住一般使用者的手誤，擋不住刻意繞過頁面送來的請求。伺服器要用自己的規則再檢查一次，不通過時回應錯誤，例如狀態碼 400 與 `{ "error": "…" }`。頁面要把伺服器說的原因顯示出來，下一節的送出流程就會處理這件事。' },
      ],
    },
    {
      id: 'fe07-submit', title: '送出流程：送出中、成功與失敗',
      blocks: [
        { type: 'p', text: '把表單送到伺服器需要時間，這段時間裡畫面要說出正在發生什麼事，也不能讓使用者一急就送出兩次。把送出流程想成幾個狀態，用 FE03 的字面值聯集寫下來：`type Status = \'idle\' | \'submitting\' | \'success\' | \'error\';`。每一種狀態決定按鈕、訊息與欄位的樣子，畫面只要依照目前的狀態渲染。' },
        { type: 'table', head: ['狀態', '按鈕', '訊息', '欄位'], rows: [
          ['`idle`（還沒送）', '可以按', '沒有', '使用者正在填'],
          ['`submitting`（送出中）', '停用，文字「送出中…」', '沒有', '保留'],
          ['`success`（成功）', '可以按', '`role="status"` 說成功了', '清空，準備下一次'],
          ['`error`（失敗）', '可以按', '`role="alert"` 說出原因', '保留，讓使用者修改後再送'],
        ] },
        { type: 'list', ordered: true, items: [
          '`e.preventDefault()`，由程式自己處理送出。',
          '如果已經是 `submitting` 就直接 `return`，不再送一次。',
          '把狀態設成 `submitting`：按鈕因此停用並顯示「送出中…」。',
          '用 `fetch` 送出 POST，本文是 `JSON.stringify` 後的資料（WEB11）。',
          '`response.ok` 是 `false` 時，讀出回應本文裡伺服器說的原因，狀態設成 `error`。',
          '網路錯誤會讓 `fetch` 拒絕，在 `catch` 裡顯示自己準備的訊息，狀態設成 `error`。',
          '成功時狀態設成 `success`，並把欄位的 state 設回初始值，表單就清空了。',
        ] },
        { type: 'example', id: 'fe07-subscribe' },
        { type: 'p', text: '這個模擬伺服器 300 毫秒後回應 409，本文是 `{ "error": "這個 email 已經訂閱過了" }`。連按兩次「訂閱」：第一次點擊後狀態變成 `submitting`，React 重新渲染，按鈕已經停用，第二次點擊不會觸發送出，所以「網路請求」裡只有一個 POST。回應回來之後，`response.ok` 是 `false`（WEB11 說過，`fetch` 只有在網路錯誤時才會拒絕），程式讀出 `error`，把它放進 `role="alert"` 的段落，按鈕恢復可用，欄位保留使用者寫的 email。成功的分支在程式裡：狀態變成 `success`，`setEmail(\'\')` 清空欄位。' },
        { type: 'callout', tone: 'tip', title: '訊息的區域從一開始就在頁面上', text: 'WEB13 說過，即時區域要先存在、之後只改它的文字，螢幕閱讀器才可靠地唸出變化。所以範例一直渲染兩個段落：成功的訊息放在 `role="status"`，失敗的原因放在 `role="alert"`，沒有訊息時內容是空字串，而不是等出錯時才把整個段落加進畫面。' },
        { type: 'callout', tone: 'warning', title: '重複送出：停用按鈕，也在處理函式裡擋住', text: '沒有停用按鈕的表單，使用者在等待時多按一下，伺服器就收到兩筆一模一樣的訂單或書評。`disabled` 讓使用者看得到「正在送」、也按不出第二次；處理函式開頭的 `if (status === \'submitting\') return;` 則替不經過那顆按鈕的送出（例如程式呼叫的送出）再擋一層。兩者一起用。伺服器那一端最好也能辨認重複的請求，但那是後端的課題。' },
        { type: 'p', text: '寫完一張表單，可以照下面這張清單檢查一遍：' },
        { type: 'list', items: [
          '每個欄位都是受控元件，`value`（或 `checked`）配 `onChange`，數字記得轉換。',
          '處理函式交出函式本身，具名的處理函式標上事件型別。',
          '`onSubmit` 先 `e.preventDefault()`，再驗證；有錯就標出欄位、移動焦點、不送出。',
          '送出時進入 `submitting`，停用按鈕；成功、伺服器錯誤、網路錯誤各有自己的畫面。',
          '伺服器仍要自己驗證；把它說的原因顯示給使用者。',
        ] },
      ],
    },
  ],
  examples: [],
  exercises: [],
  quiz: [
    {
      id: 'fe07-q1', prompt: '`App` 渲染下面這顆按鈕。會發生什麼事？',
      code: { language: 'TypeScript', text: [
        'function addToCart() {',
        "  console.log('加入購物車');",
        '}',
        '// …',
        '<button onClick={addToCart()}>加入購物車</button>',
      ].join('\n') },
      options: [
        '按下按鈕時印出「加入購物車」，和 `onClick={addToCart}` 完全一樣',
        'React 會自動把它改成 `() => addToCart()`，所以沒有差別',
        '每次渲染都印出一次「加入購物車」，真的按下按鈕卻什麼也不做；編譯器也回報 TS2322',
        '只有第一次渲染時印出，之後每按一次都會再印一次',
      ],
      answer: 2,
      explanation: '有括號的 `addToCart()` 是「現在就呼叫」，在渲染 JSX 時執行，交給 `onClick` 的是它的回傳值 `void`，不是函式，所以編譯器回報 TS2322，按下按鈕也沒有函式可以呼叫。和 `onClick={addToCart}` 不一樣，後者交出的是函式本身；React 不會替你改寫程式；它也不是「第一次執行、之後點擊才執行」，每次渲染都會再呼叫一次，點擊則從來不會。',
    },
    {
      id: 'fe07-q2', prompt: '`handleShelf` 要交給 `<select onChange={handleShelf}>`。參數 `e` 該標什麼型別？',
      code: { language: 'TypeScript', text: [
        'function handleShelf(e: ___) {',
        '  setShelf(e.target.value);',
        '}',
      ].join('\n') },
      options: [
        '`React.ChangeEvent<HTMLSelectElement>`',
        '`React.ChangeEvent<HTMLInputElement>`：所有欄位的變更都用它',
        '`React.FormEvent<HTMLFormElement>`：下拉選單在表單裡',
        '`Event`：瀏覽器原本的事件型別',
      ],
      answer: 0,
      explanation: '事件型別的角括號裡寫觸發事件的元素，下拉選單是 `HTMLSelectElement`，所以是 `React.ChangeEvent<HTMLSelectElement>`。寫成 `HTMLInputElement` 的函式交給 `<select>`，編譯器回報 TS2322；`FormEvent<HTMLFormElement>` 是表單 `onSubmit` 的事件，`e.target` 也不是下拉選單；瀏覽器的 `Event` 不是 React 傳來的事件物件，交給 `onChange` 同樣是 TS2322。',
    },
    {
      id: 'fe07-q3', prompt: '這個 React 表單的 `handleSubmit` 沒有呼叫 `e.preventDefault()`。在真的瀏覽器裡按下送出按鈕，會怎樣？',
      code: { language: 'TypeScript', text: [
        'function handleSubmit(e: React.FormEvent<HTMLFormElement>) {',
        '  setStatus(\'submitting\');',
        '  sendOrder(form);',
        '}',
        '// …',
        '<form onSubmit={handleSubmit}>…</form>',
      ].join('\n') },
      options: [
        'React 會自動取消預設送出，沒有任何影響',
        '`handleSubmit` 不會執行，因為瀏覽器先送出了表單',
        '編譯器回報錯誤：`onSubmit` 的處理函式必須呼叫 `preventDefault`',
        '`handleSubmit` 會執行，接著瀏覽器照預設行為送出表單、載入新的頁面，state 全部消失',
      ],
      answer: 3,
      explanation: '`onSubmit` 的處理函式會先執行，然後瀏覽器做它的預設行為：把表單送到 `action` 的網址並載入新的頁面（沒寫 `action` 就是重新載入同一頁），React 的 state 與等待中的請求都跟著消失。React 不會替你取消預設行為；處理函式也不是被跳過，而是執行之後頁面被換掉；這不是型別錯誤，編譯器不會要求你呼叫任何方法。',
    },
    {
      id: 'fe07-q4', prompt: '`quantity` 的 state 是 `useState(1)`。編譯器對下面的 `onChange` 會說什麼？',
      code: { language: 'TypeScript', text: [
        'const [quantity, setQuantity] = useState(1);',
        '// …',
        '<input type="number" value={quantity}',
        '  onChange={e => setQuantity(e.target.value)} />',
      ].join('\n') },
      options: [
        '沒有錯誤：`type="number"` 的欄位給的是數字',
        '回報 TS2345：`e.target.value` 是字串，不能交給接受數字的 `setQuantity`，要寫 `Number(e.target.value)`',
        '回報 TS7006：`e` 沒有標型別',
        '沒有錯誤，但執行時 React 會自動把文字轉成數字',
      ],
      answer: 1,
      explanation: '欄位的 `e.target.value` 一律是字串，`type="number"` 改變的是欄位的外觀、鍵盤與原生驗證，不是 `value` 的型別，所以把它交給 `SetStateAction<number>` 是 TS2345，要先用 `Number()` 轉換。寫在 JSX 裡的箭頭函式會從 `onChange` 推論出 `e` 的型別，不會有 TS7006；React 也不會替你轉換型別，存進去的就是字串。',
    },
    {
      id: 'fe07-q5', prompt: '使用者在這個欄位裡打字，會看到什麼？',
      code: { language: 'TypeScript', text: [
        "const [name, setName] = useState('');",
        '// …',
        '<input id="name" value={name} />',
      ].join('\n') },
      options: [
        '欄位正常顯示打的字，`name` 也跟著更新',
        '欄位顯示打的字，但 `name` 一直是空字串',
        'React 自動補上 `onChange`，欄位與 `name` 一起更新',
        '欄位打不進任何字：它的值永遠等於 `name`，而沒有程式更新 `name`',
      ],
      answer: 3,
      explanation: '有 `value` 就是受控元件，欄位顯示的永遠是 `name`；沒有 `onChange`，就沒有程式把新的值寫回 state，React 重新渲染時把欄位設回空字串，看起來像打不進字。欄位和 state 都不會變，所以前兩個選項不對；React 不會自動補上 `onChange`。要讓欄位可以輸入，加上 `onChange={e => setName(e.target.value)}`。',
    },
    {
      id: 'fe07-q6', prompt: '第一次按送出時，姓名是空的。焦點會到哪裡？',
      code: { language: 'TypeScript', text: [
        'function handleSubmit(e: React.FormEvent<HTMLFormElement>) {',
        '  e.preventDefault();',
        '  const found = validate(form);',
        '  setErrors(found);',
        "  document.querySelector<HTMLInputElement>('[aria-invalid=\"true\"]')?.focus();",
        '}',
      ].join('\n') },
      options: [
        '移到姓名欄位：`setErrors` 已經把 `aria-invalid` 加上去了',
        '不會移到姓名欄位：這時畫面還沒有重新渲染，`querySelector` 找不到 `aria-invalid="true"` 的欄位',
        '移到表單裡的第一個欄位，不論有沒有錯',
        'React 回報錯誤：處理函式裡不能使用 `document`',
      ],
      answer: 1,
      explanation: 'state 是快照：`setErrors(found)` 只是請 React 之後重新渲染，這次的處理函式還在執行時，畫面上的欄位還沒有 `aria-invalid`，`querySelector` 回傳 `null`，焦點留在原地。等到下一次送出，找到的卻是上一次的錯誤。`querySelector` 也不會退而求其次地找第一個欄位；React 並不禁止使用 `document`。正確的做法是用這次的 `found` 決定焦點，再用 ref 拿到欄位。',
    },
    {
      id: 'fe07-q7', prompt: 'email 欄位沒有通過驗證。下面哪一種寫法，最能讓螢幕閱讀器的使用者知道錯在哪裡？',
      options: [
        '`<input id="email" aria-invalid="true" aria-describedby="email-error">`，後面接 `<p id="email-error">email 裡要有 @</p>`',
        '把錯誤訊息寫進 `placeholder`',
        '只把欄位的邊框改成紅色',
        '`<input id="email" aria-label="email 裡要有 @">`',
      ],
      answer: 0,
      explanation: '`aria-invalid="true"` 說出欄位的狀態，`aria-describedby` 把錯誤訊息登記為欄位的說明，焦點回到欄位時，螢幕閱讀器除了名稱也會唸出這段說明。`placeholder` 在使用者輸入後就消失，也不是錯誤訊息的位置；只改顏色，看不到顏色的人完全不知道；`aria-label` 會取代欄位原本的名稱，使用者聽到的是錯誤訊息，卻不知道這是哪一欄。',
    },
    {
      id: 'fe07-q8', prompt: '送出書評時伺服器回應 400，本文是 `{ "error": "書評至少要 10 個字" }`。下面的程式會怎樣？',
      code: { language: 'TypeScript', text: [
        'try {',
        "  const response = await fetch('/api/books/7/reviews', { method: 'POST', body: JSON.stringify({ text }) });",
        "  setStatus('success');",
        '} catch {',
        "  setMessage('無法連線，請稍後再試');",
        "  setStatus('error');",
        '}',
      ].join('\n') },
      options: [
        '`fetch` 遇到 400 會拒絕，進到 `catch`，顯示「無法連線，請稍後再試」',
        '`response.json()` 自動被呼叫，畫面顯示「書評至少要 10 個字」',
        '`fetch` 照樣成功，程式把狀態設成 `success`，使用者以為送出成功；要先檢查 `response.ok`，再讀出 `error` 顯示',
        'React 偵測到 400，自動把狀態設成 `error`',
      ],
      answer: 2,
      explanation: '`fetch` 只有在網路錯誤時才會拒絕；伺服器回 400 是一個正常收到的回應，所以程式繼續往下，錯誤地顯示成功。要先看 `response.ok`，不成功時 `await response.json()` 讀出 `error`，把伺服器說的原因顯示給使用者。`catch` 只接得到網路錯誤，這裡不會執行；本文不會自動被讀出；React 也不知道你的請求得到什麼狀態碼。',
    },
  ],
  webCode: { examples, exercises },
};
