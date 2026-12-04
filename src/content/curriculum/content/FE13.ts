import type { WebExample, WebExercise } from '@/lib/webcode/lesson';
import type { LessonContent } from '../schema';

/*
 * FE13 Accessible components (FE-3, engine stage W12: module pages with React). ARIA patterns as the W3C's guide
 * describes them, with the first rule of ARIA before them and ARIA states written from React state; the modal dialog as
 * a native <dialog> opened and closed by an Effect through a typed ref, with onClose keeping the state in step, compared
 * with a hand-made div dialog (role, aria-modal, inert, a focus trap, Escape, focus given back); the Tabs pattern (roles,
 * aria-selected, aria-controls, aria-labelledby, roving tabindex, arrow keys with wrapping, Home and End, automatic and
 * manual activation); focus management after a deletion (the next item, the previous one, a heading with tabIndex -1),
 * a route change in one sentence and :focus-visible kept; automatic and manual accessibility testing.
 *
 * Every page is a module page (index.html names main.tsx; main.tsx renders App.tsx). React is the production build, so
 * every claim is checked through what the page renders and does. A check's Escape on a modal <dialog> fires a
 * cancelable `cancel` and closes it unless cancelled, and Tab stays inside an open modal dialog, as in a browser, so the
 * dialog pages need no help to be checked. Every compiler message quoted in the text was confirmed
 * by running it. Out of scope (FE13): component libraries, portals beyond one sentence, live regions beyond one
 * sentence, Next.js.
 */

/** A module or a page written as it appears in the editor. The pages' own code never uses template literals. */
const code = (text: TemplateStringsArray) => text.raw[0].replace(/^\n/, '').replace(/\n$/, '');
/** A small edit of a reference file, failing loudly when the text to replace is not there. */
const swap = (text: string, from: string, to: string) => {
  if (!text.includes(from)) throw new Error(`FE13: "${from}" is not in the file`);
  return text.replace(from, to);
};
const lines = (...text: string[]) => text.join('\n');

const ROOT_PAGE = lines('<div id="root"></div>', '<script type="module" src="main.tsx"></script>');
const MAIN = code`
import { createRoot } from 'react-dom/client';
import App from './App';

createRoot(document.getElementById('root')!).render(<App />);`;

const BASE_CSS = code`
body {
  font-family: sans-serif;
  margin: 12px;
}
button {
  font: inherit;
  padding: 4px 10px;
}
:focus-visible {
  outline: 3px solid #d35400;
  outline-offset: 2px;
}`;
const VISUALLY_HIDDEN = code`
.visually-hidden {
  position: absolute;
  width: 1px;
  height: 1px;
  overflow: hidden;
  clip-path: inset(50%);
  white-space: nowrap;
}`;
const DIALOG_CSS = BASE_CSS + '\n' + code`
dialog {
  max-width: 300px;
  border: 1px solid #1a5276;
  border-radius: 8px;
}
dialog::backdrop {
  background-color: rgb(0 0 0 / 0.4);
}`;
const OVERLAY_CSS = BASE_CSS + '\n' + code`
.backdrop {
  position: fixed;
  inset: 0;
  background-color: rgb(0 0 0 / 0.4);
}
[role="dialog"] {
  max-width: 280px;
  margin: 40px auto;
  padding: 12px;
  border-radius: 8px;
  background-color: white;
}`;
const TABS_CSS = BASE_CSS + '\n' + code`
.tab-row,
[role="tablist"] {
  display: flex;
  gap: 4px;
  border-bottom: 2px solid #1a5276;
}
.tab-row button {
  border: 1px solid #1a5276;
  border-bottom: none;
  background-color: white;
}
.tab-row .current,
[role="tab"][aria-selected="true"] {
  background-color: #1a5276;
  color: white;
}
.panel {
  padding: 8px;
}`;

// ---- examples -------------------------------------------------------------------------------------------------------

const BOOK_ACTIONS_APP = code`
import { useState } from 'react';

export default function App() {
  const [saved, setSaved] = useState(false);
  const [open, setOpen] = useState(false);

  return (
    <article>
      <h1>潮汐的故事</h1>
      <p>林小潮 著，NT$ 320</p>
      <button type="button" id="save" aria-pressed={saved} onClick={() => setSaved(!saved)}>
        <span aria-hidden="true">{saved ? '♥' : '♡'}</span> 收藏
      </button>
      <button type="button" id="share" aria-label="分享這本書">↗</button>
      <button type="button" id="more" aria-expanded={open} aria-controls="details"
        onClick={() => setOpen(!open)}>
        書籍資料
      </button>
      <dl id="details" hidden={!open}>
        <dt>出版</dt>
        <dd>島嶼書店出版部</dd>
        <dt>頁數</dt>
        <dd>212 頁</dd>
      </dl>
    </article>
  );
}`;

const NATIVE_DIALOG_APP = code`
import { useEffect, useRef, useState } from 'react';

export default function App() {
  const [asking, setAsking] = useState(false);
  const [status, setStatus] = useState('訂單 #1024：處理中');
  const dialogRef = useRef<HTMLDialogElement>(null);

  // 畫面更新之後，讓 <dialog> 跟上 asking
  useEffect(() => {
    const dialog = dialogRef.current;
    if (!dialog) return;
    if (asking && !dialog.open) dialog.showModal();
    if (!asking && dialog.open) dialog.close();
  }, [asking]);

  function cancelOrder() {
    setStatus('訂單 #1024：已取消');
    setAsking(false);
  }

  return (
    <main>
      <p id="status">{status}</p>
      <button type="button" id="ask" onClick={() => setAsking(true)}>取消訂單</button>
      <dialog ref={dialogRef} aria-labelledby="ask-title" onClose={() => setAsking(false)}>
        <h2 id="ask-title">要取消訂單 #1024 嗎？</h2>
        <p>取消之後，這筆訂單的書會放回架上。</p>
        <button type="button" id="keep" onClick={() => setAsking(false)}>保留訂單</button>
        <button type="button" id="confirm" onClick={cancelOrder}>確定取消</button>
      </dialog>
    </main>
  );
}`;

const DIV_DIALOG_APP = code`
import { useEffect, useRef, useState } from 'react';

export default function App() {
  const [open, setOpen] = useState(false);
  const openerRef = useRef<HTMLButtonElement>(null);
  const dialogRef = useRef<HTMLDivElement>(null);
  const wasOpen = useRef(false);

  // 畫面更新之後才搬焦點：打開時移進對話框，關上時還給按鈕
  useEffect(() => {
    if (open) dialogRef.current?.querySelector('button')?.focus();
    else if (wasOpen.current) openerRef.current?.focus();
    wasOpen.current = open;
  }, [open]);

  function handleKeyDown(e: React.KeyboardEvent<HTMLDivElement>) {
    if (e.key === 'Escape') setOpen(false);
    if (e.key !== 'Tab') return;
    const buttons = dialogRef.current!.querySelectorAll('button');
    const first = buttons[0];
    const last = buttons[buttons.length - 1];
    if (!e.shiftKey && document.activeElement === last) {
      e.preventDefault();
      first.focus();
    } else if (e.shiftKey && document.activeElement === first) {
      e.preventDefault();
      last.focus();
    }
  }

  return (
    <>
      <div id="page" inert={open}>
        <h1>我的訂單</h1>
        <button type="button" id="ask" ref={openerRef} onClick={() => setOpen(true)}>取消訂單</button>
      </div>
      {open && (
        <div className="backdrop">
          <div role="dialog" aria-modal="true" aria-labelledby="ask-title" ref={dialogRef} onKeyDown={handleKeyDown}>
            <h2 id="ask-title">要取消訂單 #1024 嗎？</h2>
            <button type="button" id="keep" onClick={() => setOpen(false)}>保留訂單</button>
            <button type="button" id="confirm" onClick={() => setOpen(false)}>確定取消</button>
          </div>
        </div>
      )}
    </>
  );
}`;

const TABS_APP = code`
import { useRef, useState } from 'react';

const TABS = [
  { id: 'intro', label: '內容簡介', text: '燈塔看守人記下一整年的潮汐，也記下了島上的人。' },
  { id: 'author', label: '作者', text: '林小潮，在島上長大，寫海也寫人。' },
  { id: 'reviews', label: '讀者書評', text: '目前有 12 則書評，平均 4.5 顆星。' },
];

export default function App() {
  const [selected, setSelected] = useState(0);
  const tabRefs = useRef<(HTMLButtonElement | null)[]>([]);

  function handleKeyDown(e: React.KeyboardEvent<HTMLDivElement>) {
    const last = TABS.length - 1;
    let next: number;
    if (e.key === 'ArrowRight') next = selected === last ? 0 : selected + 1;
    else if (e.key === 'ArrowLeft') next = selected === 0 ? last : selected - 1;
    else return;
    e.preventDefault();
    setSelected(next);
    tabRefs.current[next]?.focus();
  }

  return (
    <main>
      <h1>潮汐的故事</h1>
      <div role="tablist" aria-label="書籍資訊" onKeyDown={handleKeyDown}>
        {TABS.map((tab, i) => (
          <button key={tab.id} type="button" role="tab" id={'tab-' + tab.id}
            ref={el => { tabRefs.current[i] = el; }}
            aria-selected={i === selected} aria-controls={'panel-' + tab.id}
            tabIndex={i === selected ? 0 : -1} onClick={() => setSelected(i)}>
            {tab.label}
          </button>
        ))}
      </div>
      {TABS.map((tab, i) => (
        <div key={tab.id} role="tabpanel" id={'panel-' + tab.id} className="panel"
          aria-labelledby={'tab-' + tab.id} tabIndex={0} hidden={i !== selected}>
          {tab.text}
        </div>
      ))}
    </main>
  );
}`;

/** A page that shows, for watching only, which element has focus (every 0.2 s, on the check's clock too). */
const FOCUS_PAGE = code`
<div id="root"></div>
<p id="focus-now"></p>
<script>
  // 觀察用：每 0.2 秒寫出目前有焦點的元素（真正的網站不需要這段）
  setInterval(() => {
    const el = document.activeElement;
    const now = !el || el === document.body ? '沒有（焦點在 body 上）' : el.getAttribute('aria-label') || el.textContent;
    document.getElementById('focus-now').textContent = '目前的焦點：' + now;
  }, 200);
</script>
<script type="module" src="main.tsx"></script>`;
const FOCUS_CSS = BASE_CSS + '\n' + code`
#focus-now {
  margin-top: 16px;
  color: #555555;
  font-size: 14px;
}`;

const FOCUS_LOST_APP = code`
import { useRef, useState } from 'react';

const START = ['潮汐的故事', '島嶼植物圖鑑', '海鳥觀察手冊'];

export default function App() {
  const [titles, setTitles] = useState(START);
  const headingRef = useRef<HTMLHeadingElement>(null);

  // 還沒處理焦點：按下的按鈕跟著那一列一起消失
  function remove(title: string) {
    setTitles(titles.filter(t => t !== title));
  }
  function removeAll() {
    setTitles([]);
    headingRef.current?.focus();
  }

  return (
    <main>
      <h1 id="read-title" ref={headingRef} tabIndex={-1}>已讀清單</h1>
      <ul id="read">
        {titles.map(title => (
          <li key={title}>
            {title} <button type="button" aria-label={'移除《' + title + '》'} onClick={() => remove(title)}>移除</button>
          </li>
        ))}
      </ul>
      {titles.length > 0
        ? <button type="button" id="remove-all" onClick={removeAll}>全部移除</button>
        : <p>清單是空的</p>}
    </main>
  );
}`;

const examples: WebExample[] = [
  {
    id: 'fe13-book-actions', title: '從 state 算出 ARIA 的狀態',
    description: '書籍頁上的三顆原生按鈕：「收藏」是切換按鈕，`aria-pressed` 來自 `saved`；只有箭頭符號的「分享」用 `aria-label` 取名；「書籍資料」用 `aria-expanded` 與 `hidden` 控制下方的資料，兩者都來自 `open`。',
    files: { html: ROOT_PAGE, css: BASE_CSS, modules: { 'App.tsx': BOOK_ACTIONS_APP, 'main.tsx': MAIN } },
    observe: [
      { check: 'name', selector: '#share', text: '分享這本書', label: '只有箭頭符號的 `#share`，無障礙名稱是 `aria-label` 寫的「分享這本書」' },
      { check: 'attr', selector: '#save', name: 'aria-pressed', value: 'false', label: '`aria-pressed={saved}` 的 `false`，在 DOM 裡寫成字串 `"false"`' },
      { do: 'click', selector: '#save' },
      { check: 'attr', selector: '#save', name: 'aria-pressed', value: 'true', label: '點「收藏」：`saved` 變成 `true`，重新渲染時 `aria-pressed` 跟著變成 `"true"`' },
      { do: 'key', selector: '#more', key: 'Enter' },
      { check: 'attr', selector: '#more', name: 'aria-expanded', value: 'true', label: '在「書籍資料」上按 Enter：原生按鈕觸發 `onClick`，`aria-expanded` 變成 `"true"`' },
      { check: 'count', selector: '#details[hidden]', count: 0, label: '同一次渲染也拿掉了 `#details` 的 `hidden`：畫面與狀態來自同一個 `open`' },
    ],
  },
  {
    id: 'fe13-native-dialog', title: '用 ref 與 Effect 開關原生對話框',
    description: '「取消訂單」把 `asking` 設成 `true`；Effect 在畫面更新之後呼叫 `showModal()` 或 `close()`，讓 `<dialog>` 跟上 state；`onClose` 在瀏覽器關閉對話框時把 `asking` 設回 `false`。',
    files: { html: ROOT_PAGE, css: DIALOG_CSS, modules: { 'App.tsx': NATIVE_DIALOG_APP, 'main.tsx': MAIN } },
    observe: [
      { do: 'click', selector: '#ask' },
      { check: 'focus', selector: 'dialog:modal #keep', label: '按「取消訂單」：Effect 呼叫 `showModal()`，對話框以強制回應的方式開啟，焦點在裡面第一個按鈕「保留訂單」上' },
      { check: 'name', selector: 'dialog', text: '要取消訂單 #1024 嗎？', label: '對話框的無障礙名稱來自 `aria-labelledby` 指向的標題' },
      { do: 'key', selector: '#keep', key: 'Escape' },
      { check: 'focus', selector: '#ask', label: '按 Escape：對話框關閉，焦點回到「取消訂單」按鈕' },
      { do: 'click', selector: '#ask' },
      { check: 'count', selector: 'dialog:modal', count: 1, label: '再按一次「取消訂單」，對話框又開了：`onClose` 已經把 `asking` 設回 `false`' },
      { do: 'click', selector: '#confirm' },
      { check: 'text', selector: '#status', text: '訂單 #1024：已取消', label: '按「確定取消」：狀態改成「已取消」，`asking` 變回 `false`，Effect 呼叫 `close()`' },
    ],
  },
  {
    id: 'fe13-div-dialog', title: '自己用 div 做的對話框',
    description: '同一個「取消訂單」，改用 `<div role="dialog" aria-modal="true">` 自己做：對話框以外的內容包在 `#page` 裡並加上 `inert`，Effect 負責把焦點移進去與還回來，`onKeyDown` 處理 Escape 與 Tab 的焦點陷阱。',
    files: { html: ROOT_PAGE, css: OVERLAY_CSS, modules: { 'App.tsx': DIV_DIALOG_APP, 'main.tsx': MAIN } },
    observe: [
      { do: 'click', selector: '#ask' },
      { check: 'focus', selector: '#keep', label: '按「取消訂單」：Effect 在對話框畫出來之後，把焦點移到「保留訂單」' },
      { check: 'attr', selector: '#page', name: 'inert', label: '對話框以外的內容 `#page` 加上了 `inert`' },
      { do: 'tab' },
      { do: 'tab' },
      { check: 'focus', selector: '#keep', label: '按兩次 Tab：到了「確定取消」之後，焦點陷阱把它繞回「保留訂單」' },
      { do: 'key', selector: '#keep', key: 'Escape' },
      { check: 'focus', selector: '#ask', label: '按 Escape：對話框從畫面移除，Effect 把焦點還給「取消訂單」' },
      { check: 'attr', selector: '#page', name: 'inert', match: 'absent', label: '`#page` 的 `inert` 拿掉了' },
    ],
  },
  {
    id: 'fe13-book-tabs', title: '書籍資訊的分頁',
    description: '三個頁籤「內容簡介」「作者」「讀者書評」：`tablist`、`tab`、`tabpanel` 三種角色，`aria-selected`、`aria-controls`、`aria-labelledby` 與 roving tabindex 都從 `selected` 算出；左右方向鍵在 tablist 的 `onKeyDown` 裡處理（自動啟用）。',
    files: { html: ROOT_PAGE, css: TABS_CSS, modules: { 'App.tsx': TABS_APP, 'main.tsx': MAIN } },
    observe: [
      { check: 'attr', selector: '#tab-author', name: 'tabindex', value: '-1', label: '沒有被選取的頁籤是 `tabindex="-1"`：整排頁籤只有選取中的那一個在 Tab 順序裡' },
      { do: 'tab' },
      { do: 'tab' },
      { check: 'focus', selector: '#panel-intro', label: '從頁面開頭按兩次 Tab：第一次停在選取中的「內容簡介」，第二次直接進到它的面板' },
      { do: 'key', selector: '#tab-intro', key: 'ArrowRight' },
      { check: 'focus', selector: '#tab-author[aria-selected="true"]', label: '在「內容簡介」上按右方向鍵：焦點移到「作者」，它同時被選取' },
      { check: 'name', selector: '[role="tabpanel"]:not([hidden])', text: '作者', label: '顯示中的面板換成作者的那一個，它的名稱來自 `aria-labelledby` 指向的頁籤' },
      { do: 'key', selector: '#tab-author', key: 'ArrowRight' },
      { do: 'key', selector: '#tab-reviews', key: 'ArrowRight' },
      { check: 'focus', selector: '#tab-intro[aria-selected="true"]', label: '在最後一個頁籤「讀者書評」上再按右方向鍵，繞回第一個「內容簡介」' },
    ],
  },
  {
    id: 'fe13-focus-lost', title: '移除之後，焦點去了哪裡',
    description: '已讀清單：每本書有一顆「移除」，名稱是「移除《書名》」，它還沒有處理焦點；「全部移除」在清空之後把焦點移到 `tabIndex={-1}` 的標題。index.html 裡有一段觀察用的小指令稿，每 0.2 秒把目前有焦點的元素寫在最下面的 `#focus-now`。',
    files: { html: FOCUS_PAGE, css: FOCUS_CSS, modules: { 'App.tsx': FOCUS_LOST_APP, 'main.tsx': MAIN } },
    observe: [
      { do: 'click', selector: '#read li:nth-child(2) button' },
      { check: 'count', selector: '#read li', count: 2, label: '按第二本的「移除」：《島嶼植物圖鑑》那一列連同按鈕一起被移除' },
      { do: 'wait', ms: 200 },
      { check: 'text', selector: '#focus-now', text: '目前的焦點：沒有（焦點在 body 上）', label: '這時沒有任何元素有焦點：焦點跟著按鈕消失，掉回 `<body>`' },
      { do: 'click', selector: '#remove-all' },
      { check: 'focus', selector: '#read-title', label: '按「全部移除」：處理函式把焦點移到標題「已讀清單」' },
      { check: 'attr', selector: '#read-title', name: 'tabindex', value: '-1', label: '標題是 `tabindex="-1"`：程式移得過去，Tab 不會停在它上面' },
      { check: 'count', selector: '#remove-all', count: 0, label: '「全部移除」自己也在這次渲染裡消失了，焦點早已離開它' },
    ],
  },
];

// ---- exercises ------------------------------------------------------------------------------------------------------

// Exercise 1: names for icon buttons, and a real button for checkout.
const cartData = (...rows: [number, string, number][]) => lines(
  'export interface Line {',
  '  id: number;',
  '  title: string;',
  '  quantity: number;',
  '}',
  '',
  'export const START: Line[] = [',
  ...rows.map(([id, title, quantity]) => `  { id: ${id}, title: '${title}', quantity: ${quantity} },`),
  '];',
);
const CART_DATA = cartData([1, '潮汐的故事', 1], [2, '島嶼植物圖鑑', 2]);
const OTHER_CART_DATA = cartData([5, '海鳥觀察手冊', 1], [6, '燈塔看守人', 1], [7, '風的故事', 2]);
const CART_APP = code`
import { useState } from 'react';
import { START, type Line } from './cart';
import { Cart } from './Cart';

export default function App() {
  const [lines, setLines] = useState<Line[]>(START);
  const [status, setStatus] = useState('');

  function change(id: number, by: number) {
    setLines(lines.map(line => line.id === id ? { ...line, quantity: Math.max(1, line.quantity + by) } : line));
  }
  function remove(id: number) {
    setLines(lines.filter(line => line.id !== id));
  }
  function checkout() {
    const total = lines.reduce((sum, line) => sum + line.quantity, 0);
    setStatus('前往結帳：共 ' + total + ' 本');
  }

  return (
    <main>
      <h1>購物車</h1>
      <Cart lines={lines} onChange={change} onRemove={remove} onCheckout={checkout} />
      <p id="status" role="status">{status}</p>
    </main>
  );
}`;
const CART_CSS = BASE_CSS + '\n' + code`
#cart li {
  margin: 6px 0;
}
.title {
  display: inline-block;
  min-width: 110px;
}
.qty {
  display: inline-block;
  min-width: 24px;
  text-align: center;
}
.checkout {
  display: inline-block;
  padding: 6px 14px;
  border-radius: 4px;
  background-color: #1a5276;
  color: white;
  cursor: pointer;
}` + '\n' + VISUALLY_HIDDEN;
const cartModule = (minus: string, plus: string, remove: string, checkout: string) => code`
import type { Line } from './cart';

interface CartProps {
  lines: Line[];
  onChange: (id: number, by: number) => void;
  onRemove: (id: number) => void;
  onCheckout: () => void;
}

export function Cart({ lines, onChange, onRemove, onCheckout }: CartProps) {
  return (
    <>
      <ul id="cart">
        {lines.map(line => (
          <li key={line.id}>
            <span className="title">{line.title}</span>
            MINUS
            <span className="qty">{line.quantity}</span>
            PLUS
            REMOVE
          </li>
        ))}
      </ul>
      CHECKOUT
    </>
  );
}`.replace('MINUS', minus).replace('PLUS', plus).replace('REMOVE', remove).replace('CHECKOUT', checkout);
const iconButton = (cls: string, by: string, attr: string, symbol: string) => `<button type="button" className="${cls}"${attr} onClick={${by}}>${symbol}</button>`;
const MINUS_PLAIN = iconButton('minus', '() => onChange(line.id, -1)', '', '−');
const PLUS_PLAIN = iconButton('plus', '() => onChange(line.id, 1)', '', '＋');
const REMOVE_PLAIN = iconButton('remove', '() => onRemove(line.id)', '', '✕');
const named = (verb: string) => ` aria-label={'${verb}《' + line.title + '》'}`;
const MINUS_NAMED = iconButton('minus', '() => onChange(line.id, -1)', named('減少'), '−');
const PLUS_NAMED = iconButton('plus', '() => onChange(line.id, 1)', named('增加'), '＋');
const REMOVE_NAMED = iconButton('remove', '() => onRemove(line.id)', named('移除'), '✕');
const CHECKOUT_DIV = '<div id="checkout" className="checkout" onClick={onCheckout}>前往結帳</div>';
const CHECKOUT_BUTTON = '<button type="button" id="checkout" className="checkout" onClick={onCheckout}>前往結帳</button>';
const CART_STARTER = cartModule(MINUS_PLAIN, PLUS_PLAIN, REMOVE_PLAIN, CHECKOUT_DIV);
const CART_SOLUTION = cartModule(MINUS_NAMED, PLUS_NAMED, REMOVE_NAMED, CHECKOUT_BUTTON);
const CART_ROLE_DIV = cartModule(MINUS_NAMED, PLUS_NAMED, REMOVE_NAMED, '<div id="checkout" className="checkout" role="button" tabIndex={0} onClick={onCheckout}>前往結帳</div>');
const CART_TITLES = cartModule(
  iconButton('minus', '() => onChange(line.id, -1)', ` title={'減少《' + line.title + '》'}`, '−'),
  iconButton('plus', '() => onChange(line.id, 1)', ` title={'增加《' + line.title + '》'}`, '＋'),
  iconButton('remove', '() => onRemove(line.id)', ` title={'移除《' + line.title + '》'}`, '✕'),
  CHECKOUT_BUTTON,
);
const CART_SAME_NAMES = cartModule(
  iconButton('minus', '() => onChange(line.id, -1)', ' aria-label="減少"', '−'),
  iconButton('plus', '() => onChange(line.id, 1)', ' aria-label="增加"', '＋'),
  iconButton('remove', '() => onRemove(line.id)', ' aria-label="移除"', '✕'),
  CHECKOUT_BUTTON,
);

// Exercise 2: the Tabs pattern.
const bookData = (title: string, tabs: [string, string, string][]) => lines(
  'export interface TabItem {',
  '  id: string;',
  '  label: string;',
  '  text: string;',
  '}',
  '',
  `export const TITLE = '${title}';`,
  'export const TABS: TabItem[] = [',
  ...tabs.map(([id, label, text]) => `  { id: '${id}', label: '${label}', text: '${text}' },`),
  '];',
);
const BOOK_DATA = bookData('島嶼植物圖鑑', [
  ['intro', '內容簡介', '收錄島上一百二十種植物，從海岸林到山頂的草原。'],
  ['author', '作者', '吳海帆，島上國小的自然老師，走遍每一條步道。'],
  ['reviews', '讀者書評', '目前有 8 則書評，平均 4.8 顆星。'],
]);
const OTHER_BOOK_DATA = bookData('海鳥觀察手冊', [
  ['intro', '內容簡介', '一本帶得出門的海鳥圖鑑。'],
  ['author', '作者', '陳小鷗，研究海鳥二十年。'],
  ['toc', '目錄', '一、海岸；二、礁岩；三、外海。'],
  ['reviews', '讀者書評', '目前有 3 則書評。'],
]);
const TABS_PAGE_APP = code`
import { TABS, TITLE } from './book';
import { BookTabs } from './BookTabs';

export default function App() {
  return (
    <main>
      <h1>{TITLE}</h1>
      <BookTabs tabs={TABS} />
      <button type="button" id="add">加入購物車</button>
    </main>
  );
}`;
const TABS_STARTER = code`
import { useState } from 'react';
import type { TabItem } from './book';

export function BookTabs({ tabs }: { tabs: TabItem[] }) {
  const [selected, setSelected] = useState(0);

  return (
    <div>
      <div className="tab-row">
        {tabs.map((tab, i) => (
          <button key={tab.id} type="button" id={'tab-' + tab.id}
            className={i === selected ? 'current' : undefined} onClick={() => setSelected(i)}>
            {tab.label}
          </button>
        ))}
      </div>
      {tabs.map((tab, i) => (
        <div key={tab.id} id={'panel-' + tab.id} className="panel" hidden={i !== selected}>
          {tab.text}
        </div>
      ))}
    </div>
  );
}`;
const tabsModule = (keys: string, tabIndex: string) => code`
import { useRef, useState } from 'react';
import type { TabItem } from './book';

export function BookTabs({ tabs }: { tabs: TabItem[] }) {
  const [selected, setSelected] = useState(0);
  const tabRefs = useRef<(HTMLButtonElement | null)[]>([]);

  function handleKeyDown(e: React.KeyboardEvent<HTMLDivElement>) {
    const last = tabs.length - 1;
    let next: number;
KEYS
    else return;
    e.preventDefault();
    setSelected(next);
    tabRefs.current[next]?.focus();
  }

  return (
    <div>
      <div role="tablist" aria-label="書籍資訊" className="tab-row" onKeyDown={handleKeyDown}>
        {tabs.map((tab, i) => (
          <button key={tab.id} type="button" role="tab" id={'tab-' + tab.id}
            ref={el => { tabRefs.current[i] = el; }}
            aria-selected={i === selected} aria-controls={'panel-' + tab.id}TABINDEX
            onClick={() => setSelected(i)}>
            {tab.label}
          </button>
        ))}
      </div>
      {tabs.map((tab, i) => (
        <div key={tab.id} role="tabpanel" id={'panel-' + tab.id} className="panel"
          aria-labelledby={'tab-' + tab.id} tabIndex={0} hidden={i !== selected}>
          {tab.text}
        </div>
      ))}
    </div>
  );
}`.replace('KEYS', keys).replace('TABINDEX', tabIndex);
const ARROWS = [
  "    if (e.key === 'ArrowRight') next = selected === last ? 0 : selected + 1;",
  "    else if (e.key === 'ArrowLeft') next = selected === 0 ? last : selected - 1;",
];
const HOME_END = ["    else if (e.key === 'Home') next = 0;", "    else if (e.key === 'End') next = last;"];
const ROVING = '\n            tabIndex={i === selected ? 0 : -1}';
const TABS_SOLUTION = tabsModule(lines(...ARROWS, ...HOME_END), ROVING);
const TABS_ALL_IN_ORDER = tabsModule(lines(...ARROWS, ...HOME_END), '');
const TABS_NO_HOME_END = tabsModule(lines(...ARROWS), ROVING);
const TABS_NO_KEYS = swap(swap(swap(TABS_SOLUTION,
  "import { useRef, useState } from 'react';", "import { useState } from 'react';"),
  TABS_SOLUTION.slice(TABS_SOLUTION.indexOf('  const tabRefs'), TABS_SOLUTION.indexOf('  return (')), ''),
  ' onKeyDown={handleKeyDown}', '').replace('\n            ref={el => { tabRefs.current[i] = el; }}', '');

// Exercise 3: a confirm dialog.
const shelfData = (...books: [number, string][]) => lines(
  'export interface Book {',
  '  id: number;',
  '  title: string;',
  '}',
  '',
  'export const BOOKS: Book[] = [',
  ...books.map(([id, title]) => `  { id: ${id}, title: '${title}' },`),
  '];',
);
const CONFIRM_DATA = shelfData([1, '潮汐的故事'], [2, '島嶼植物圖鑑'], [3, '海鳥觀察手冊']);
const ONE_BOOK_DATA = shelfData([7, '風的故事']);
const CONFIRM_APP = code`
import { useState } from 'react';
import { BOOKS } from './cart';
import { ConfirmDialog } from './ConfirmDialog';

export default function App() {
  const [books, setBooks] = useState(BOOKS);
  const [asking, setAsking] = useState(false);

  function clear() {
    setBooks([]);
    setAsking(false);
  }

  return (
    <main>
      <h1>購物車</h1>
      <ul id="cart">{books.map(book => <li key={book.id}>{book.title}</li>)}</ul>
      {books.length === 0 && <p id="empty">購物車是空的</p>}
      <button type="button" id="clear" onClick={() => setAsking(true)}>清空購物車</button>
      <ConfirmDialog open={asking} title="要清空購物車嗎？" confirmLabel="清空"
        onConfirm={clear} onClose={() => setAsking(false)}>
        <p>購物車裡的 {books.length} 本書都會移除。</p>
      </ConfirmDialog>
    </main>
  );
}`;
const confirmModule = (imports: string, setup: string, open: string, extra: string) => code`
IMPORTS

interface ConfirmDialogProps {
  open: boolean;
  title: string;
  confirmLabel: string;
  onConfirm: () => void;
  onClose: () => void;
  children: ReactNode;
}

export function ConfirmDialog({ open, title, confirmLabel, onConfirm, onClose, children }: ConfirmDialogProps) {
SETUP
  return (
    <dialog OPENEXTRA>
      <h2 id="confirm-title">{title}</h2>
      {children}
      <button type="button" id="confirm-cancel" onClick={onClose}>取消</button>
      <button type="button" id="confirm-ok" onClick={onConfirm}>{confirmLabel}</button>
    </dialog>
  );
}`.replace('IMPORTS', imports).replace('SETUP', setup).replace('OPEN', open).replace('EXTRA', extra);
const EFFECT = (open: string) => lines(
  '  const dialogRef = useRef<HTMLDialogElement>(null);',
  '',
  '  useEffect(() => {',
  '    const dialog = dialogRef.current;',
  '    if (!dialog) return;',
  `    if (open && !dialog.open) dialog.${open}();`,
  '    if (!open && dialog.open) dialog.close();',
  '  }, [open]);',
  '',
);
const HOOKS = "import { useEffect, useRef, type ReactNode } from 'react';";
const CONFIRM_STARTER = confirmModule("import type { ReactNode } from 'react';", '', 'open={open}', '');
const CONFIRM_SOLUTION = confirmModule(HOOKS, EFFECT('showModal'), 'ref={dialogRef}', ' aria-labelledby="confirm-title" onClose={onClose}');
const CONFIRM_NO_SYNC = confirmModule(HOOKS, EFFECT('showModal'), 'ref={dialogRef}', ' aria-labelledby="confirm-title"');
const CONFIRM_SHOW = confirmModule(HOOKS, EFFECT('show'), 'ref={dialogRef}', ' aria-labelledby="confirm-title" onClose={onClose}');
const CONFIRM_UNMOUNT = confirmModule(HOOKS, lines(
  '  const dialogRef = useRef<HTMLDialogElement>(null);',
  '',
  '  useEffect(() => {',
  '    if (open) dialogRef.current?.showModal();',
  '  }, [open]);',
  '',
  '  if (!open) return null;',
  '',
), 'ref={dialogRef}', ' aria-labelledby="confirm-title" onClose={onClose}');

// Exercise 4: focus after a deletion.
const wishlistData = (...books: [number, string][]) => lines(
  'export interface Book {',
  '  id: number;',
  '  title: string;',
  '}',
  '',
  'export const WISHLIST: Book[] = [',
  ...books.map(([id, title]) => `  { id: ${id}, title: '${title}' },`),
  '];',
);
const WISHLIST_DATA = wishlistData([1, '潮汐的故事'], [2, '島嶼植物圖鑑'], [3, '海鳥觀察手冊'], [4, '燈塔看守人']);
const ONE_WISH_DATA = wishlistData([9, '風的故事']);
const OTHER_WISH_DATA = wishlistData([11, '海龜的旅行'], [12, '山城散步'], [13, '深海的光']);
const WISH_STARTER = code`
import { useState } from 'react';
import { WISHLIST } from './wishlist';

export default function App() {
  const [books, setBooks] = useState(WISHLIST);

  function remove(index: number) {
    setBooks(books.filter((_, i) => i !== index));
  }

  return (
    <main>
      <h1 id="list-title">想讀清單（{books.length} 本）</h1>
      <ul id="list">
        {books.map((book, index) => (
          <li key={book.id}>
            {book.title}{' '}
            <button type="button" aria-label={'移除《' + book.title + '》'} onClick={() => remove(index)}>移除</button>
          </li>
        ))}
      </ul>
      {books.length === 0 && <p>清單是空的</p>}
    </main>
  );
}`;
const WISH_SOLUTION = code`
import { useRef, useState } from 'react';
import { WISHLIST } from './wishlist';

export default function App() {
  const [books, setBooks] = useState(WISHLIST);
  const titleRef = useRef<HTMLHeadingElement>(null);
  const buttonRefs = useRef(new Map<number, HTMLButtonElement>());

  function remove(index: number) {
    const next = books[index + 1] ?? books[index - 1];
    setBooks(books.filter((_, i) => i !== index));
    if (next) buttonRefs.current.get(next.id)?.focus();
    else titleRef.current?.focus();
  }

  return (
    <main>
      <h1 id="list-title" ref={titleRef} tabIndex={-1}>想讀清單（{books.length} 本）</h1>
      <ul id="list">
        {books.map((book, index) => (
          <li key={book.id}>
            {book.title}{' '}
            <button type="button" aria-label={'移除《' + book.title + '》'}
              ref={el => { if (el) buttonRefs.current.set(book.id, el); else buttonRefs.current.delete(book.id); }}
              onClick={() => remove(index)}>移除</button>
          </li>
        ))}
      </ul>
      {books.length === 0 && <p>清單是空的</p>}
    </main>
  );
}`;
const WISH_QUERY_AFTER = swap(swap(swap(WISH_SOLUTION,
  "    const next = books[index + 1] ?? books[index - 1];\n    setBooks(books.filter((_, i) => i !== index));\n    if (next) buttonRefs.current.get(next.id)?.focus();\n    else titleRef.current?.focus();",
  "    setBooks(books.filter((_, i) => i !== index));\n    // 移除之後，第 index 顆按鈕應該就是下一本的了\n    const buttons = document.querySelectorAll<HTMLButtonElement>('#list button');\n    if (buttons[index]) buttons[index].focus();\n    else titleRef.current?.focus();"),
  '  const buttonRefs = useRef(new Map<number, HTMLButtonElement>());\n', ''),
  "\n              ref={el => { if (el) buttonRefs.current.set(book.id, el); else buttonRefs.current.delete(book.id); }}", '');
const WISH_NEXT_ONLY = swap(WISH_SOLUTION, 'const next = books[index + 1] ?? books[index - 1];', 'const next = books[index + 1];');
const WISH_HEADING_PLAIN = swap(WISH_SOLUTION, ' ref={titleRef} tabIndex={-1}>', ' ref={titleRef}>');
const WISH_CSS = BASE_CSS + '\n' + code`
#list li {
  margin: 6px 0;
}`;

const exercises: WebExercise[] = [
  {
    id: 'fe13-x-cart', title: '購物車的圖示按鈕與結帳按鈕',
    statement: 'index.html、style.css、main.tsx、App.tsx 與 cart.ts 不能改。Cart.tsx 列出購物車裡的每一本書，每一列有三顆只有符號的按鈕：`.minus`（−）、`.plus`（＋）與 `.remove`（✕）；最下面的「前往結帳」`#checkout` 卻是一個只有 `onClick` 的 `<div>`。請修改 Cart.tsx：一、三顆符號按鈕的無障礙名稱要說出動作與書名，格式是「減少《書名》」「增加《書名》」「移除《書名》」，例如第一本的 `.minus` 是「減少《潮汐的故事》」；書名從 `line.title` 來，符號照樣留在畫面上。二、把 `#checkout` 換成原生的 `<button>`（保留 `id`、`className` 與文字），讓它在鍵盤上也能用。三顆符號按鈕的 `className` 也請保留。檢查會讀名稱與角色，並在 `#checkout` 上按 Enter 或空白鍵；另一個頁面會用另一個購物車再檢查一次。',
    hints: [
      '名稱寫在 `<button>` 上：`aria-label` 的順位比按鈕裡的符號高（WEB13）。JSX 裡的 `aria-label` 照原樣寫，不改成駝峰式。',
      '名稱裡有書名，所以值是運算式，不是固定的字串：`aria-label={\'減少《\' + line.title + \'》\'}`。',
      '`#checkout` 寫成 `<button type="button" id="checkout" className="checkout" onClick={onCheckout}>前往結帳</button>`：原生按鈕在 Enter 與空白鍵時會自己觸發 `onClick`。',
    ],
    explanation: '三顆符號按鈕的 `aria-label` 由 `line.title` 組出來，每一列的按鈕都有說得出對象的名稱：螢幕閱讀器的使用者在一長串「移除」之間，也聽得出這一顆移除的是哪一本。符號仍然在畫面上，`aria-label` 只取代了名稱。WEB13 的另一種寫法也正確：把符號包進 `aria-hidden="true"` 的 `<span>`，後面接 `<span className="visually-hidden">減少《{line.title}》</span>`（style.css 裡已經有這個類別）。`#checkout` 換成 `<button>` 之後，角色、焦點、Enter 與空白鍵一次到位，App 傳下來的 `onCheckout` 不必改。',
    fixed: { html: ROOT_PAGE, css: CART_CSS, modules: { 'main.tsx': MAIN, 'App.tsx': CART_APP, 'cart.ts': CART_DATA } },
    starter: { modules: { 'Cart.tsx': CART_STARTER } },
    solution: { modules: { 'Cart.tsx': CART_SOLUTION } },
    steps: [
      { check: 'name', selector: '#cart li:nth-child(1) .minus', text: '減少《潮汐的故事》', label: '第一本的「−」，無障礙名稱是「減少《潮汐的故事》」' },
      { check: 'name', selector: '#cart li:nth-child(2) .plus', text: '增加《島嶼植物圖鑑》', label: '第二本的「＋」，無障礙名稱是「增加《島嶼植物圖鑑》」' },
      { check: 'name', selector: '#cart li:nth-child(2) .remove', text: '移除《島嶼植物圖鑑》', label: '第二本的「✕」，無障礙名稱是「移除《島嶼植物圖鑑》」' },
      { check: 'role', selector: '#checkout', role: 'button', label: '「前往結帳」`#checkout` 的角色是 button' },
      { do: 'key', selector: '#checkout', key: 'Enter' },
      { check: 'text', selector: '#status', text: '前往結帳：共 3 本', label: '焦點在「前往結帳」上按 Enter，`#status` 顯示「前往結帳：共 3 本」' },
      { check: 'count', selector: 'button#checkout', count: 1, label: '`#checkout` 是原生的 `button` 元素' },
    ],
    variants: [{
      title: '另一個購物車',
      fixed: { modules: { 'cart.ts': OTHER_CART_DATA } },
      steps: [
        { check: 'name', selector: '#cart li:nth-child(3) .minus', text: '減少《風的故事》', label: '第三本的減少' },
        { check: 'name', selector: '#cart li:nth-child(1) .plus', text: '增加《海鳥觀察手冊》', label: '第一本的增加' },
        { check: 'name', selector: '#cart li:nth-child(2) .remove', text: '移除《燈塔看守人》', label: '第二本的移除' },
        { do: 'key', selector: '#checkout', key: ' ' },
        { check: 'text', selector: '#status', text: '前往結帳：共 4 本', label: '空白鍵也能結帳' },
      ],
    }],
    mistakes: [
      {
        files: { modules: { 'Cart.tsx': CART_ROLE_DIV } },
        why: '替 `<div>` 加上 `role="button"` 與 `tabIndex={0}`：角色對了，焦點也到得了，但按 Enter 沒有任何反應。`role` 只改變說法，鍵盤操作要自己寫；換成原生的 `<button>`，什麼都不用補。',
      },
      {
        files: { modules: { 'Cart.tsx': CART_TITLES } },
        why: '用 `title` 取名。按鈕裡已經有符號，名稱就是「−」「＋」「✕」，輪不到排在最後的 `title`；而且 `title` 只在滑鼠停留時顯示，鍵盤與觸控的使用者通常看不到。',
      },
      {
        files: { modules: { 'Cart.tsx': CART_SAME_NAMES } },
        why: '名稱寫成固定的「減少」「增加」「移除」：每一列的按鈕聽起來一模一樣，使用者分不出要減少的是哪一本。名稱要帶上 `line.title`。',
      },
    ],
  },
  {
    id: 'fe13-x-tabs', title: '照 Tabs 模式完成書籍資訊',
    statement: 'index.html、style.css、main.tsx、App.tsx 與 book.ts 不能改。BookTabs.tsx 把 `tabs` 畫成一排按鈕與幾個面板，點按鈕可以切換，但沒有任何角色，每個按鈕都在 Tab 順序裡，方向鍵也沒有作用。請照 Tabs 模式完成它，用自動啟用（焦點移到哪個頁籤，就選取哪個）：包住頁籤的容器是 `role="tablist"`；每個頁籤 `role="tab"`，有 `aria-selected`（選取中的是 `true`，其他是 `false`）與指向自己面板的 `aria-controls`；只有選取中的頁籤 `tabIndex={0}`，其他是 `-1`；每個面板 `role="tabpanel"`，`aria-labelledby` 指向自己的頁籤，`tabIndex={0}`，沒有選取的面板加上 `hidden`。焦點在頁籤上時，右方向鍵到下一個、左方向鍵到上一個（在兩端時繞到另一端），Home 到第一個、End 到最後一個，焦點與選取一起移動。頁籤與面板的 `id`（`tab-` 與 `panel-` 加上 `tab.id`）請保留。檢查會從頁面開頭按 Tab，再在頁籤上按方向鍵、Home 與 End；另一個頁面會用一本有四個頁籤的書再檢查一次。',
    hints: [
      '屬性都從 `selected` 算出來：`aria-selected={i === selected}`、`tabIndex={i === selected ? 0 : -1}`、`hidden={i !== selected}`。',
      '方向鍵寫在 tablist 的 `onKeyDown` 上：算出下一個索引 `next`，`setSelected(next)`，再把焦點移到那個頁籤。用 ref 拿到頁籤：`const tabRefs = useRef<(HTMLButtonElement | null)[]>([]);`，每個頁籤寫 `ref={el => { tabRefs.current[i] = el; }}`。',
      '`if (e.key === \'ArrowRight\') next = selected === last ? 0 : selected + 1;`，ArrowLeft 反過來，Home 是 `0`、End 是 `last`；其他按鍵直接 `return`。處理了的按鍵先 `e.preventDefault()`，最後 `setSelected(next); tabRefs.current[next]?.focus();`。',
    ],
    explanation: '角色與狀態都在渲染時從 `selected` 算出來，所以 `aria-selected`、`tabIndex` 與 `hidden` 永遠一致。roving tabindex 讓整排頁籤在 Tab 順序裡只佔選取中的那一格，下一個 Tab 就進到面板；面板裡只有文字，所以面板自己是 `tabIndex={0}`。鍵盤的監聽器登記在 tablist 上，靠冒泡接住每個頁籤的按鍵；它同時改 state 與移動焦點，焦點與選取一起前進。目標頁籤一直在 DOM 裡，只是 `tabindex="-1"`，對它呼叫 `focus()` 有效。在每個頁籤上各寫 `onKeyDown`、用那個頁籤的索引計算下一個，或用 `document.getElementById(\'tab-\' + tabs[next].id)` 取得元素，也都正確。',
    fixed: { html: ROOT_PAGE, css: TABS_CSS, modules: { 'main.tsx': MAIN, 'App.tsx': TABS_PAGE_APP, 'book.ts': BOOK_DATA } },
    starter: { modules: { 'BookTabs.tsx': TABS_STARTER } },
    solution: { modules: { 'BookTabs.tsx': TABS_SOLUTION } },
    steps: [
      { check: 'count', selector: '[role="tablist"] [role="tab"][aria-selected="false"][tabindex="-1"]', count: 2, label: '`role="tablist"` 裡，沒有被選取的兩個 `role="tab"` 是 `aria-selected="false"` 與 `tabindex="-1"`' },
      { do: 'tab' },
      { do: 'tab' },
      { check: 'focus', selector: '#panel-intro[role="tabpanel"]', label: '從頁面開頭按兩次 Tab：先到選取中的頁籤，再直接進到它的面板' },
      { do: 'key', selector: '#tab-intro', key: 'ArrowRight' },
      { check: 'focus', selector: '#tab-author[aria-selected="true"]', label: '在「內容簡介」上按右方向鍵：焦點移到「作者」，它同時被選取' },
      { check: 'name', selector: '[role="tabpanel"]:not([hidden])', text: '作者', label: '顯示中的面板換成作者的，名稱來自它的頁籤' },
      { do: 'key', selector: '#tab-author', key: 'End' },
      { check: 'focus', selector: '#tab-reviews[aria-selected="true"]', label: '按 End：焦點與選取移到最後一個「讀者書評」' },
      { do: 'key', selector: '#tab-reviews', key: 'Home' },
      { check: 'focus', selector: '#tab-intro[aria-selected="true"]', label: '按 Home：回到第一個「內容簡介」' },
    ],
    variants: [{
      title: '有四個頁籤的書',
      fixed: { modules: { 'book.ts': OTHER_BOOK_DATA } },
      steps: [
        { do: 'key', selector: '#tab-intro', key: 'ArrowLeft' },
        { check: 'focus', selector: '#tab-reviews[aria-selected="true"]', label: '左方向鍵從第一個繞到最後一個' },
        { do: 'key', selector: '#tab-reviews', key: 'ArrowRight' },
        { check: 'focus', selector: '#tab-intro[aria-selected="true"]', label: '右方向鍵從最後一個繞回第一個' },
        { do: 'key', selector: '#tab-intro', key: 'End' },
        { check: 'count', selector: '[role="tabpanel"][hidden]', count: 3, label: '另外三個面板都有 hidden' },
        { check: 'name', selector: '[role="tabpanel"]:not([hidden])', text: '讀者書評', label: '顯示最後一個面板' },
        { check: 'attr', selector: '#tab-toc', name: 'aria-controls', value: 'panel-toc', label: '頁籤指向自己的面板' },
      ],
    }],
    mistakes: [
      {
        files: { modules: { 'BookTabs.tsx': TABS_ALL_IN_ORDER } },
        why: '每個頁籤都留在 Tab 順序裡：方向鍵可以用了，但從選取中的頁籤按 Tab，焦點停在下一個頁籤，鍵盤使用者要一格一格走完整排才進得到內容，和 `role="tab"` 告訴他的不一樣。只有選取中的頁籤是 `tabIndex={0}`。',
      },
      {
        files: { modules: { 'BookTabs.tsx': TABS_NO_KEYS } },
        why: '角色、狀態與 roving tabindex 都做了，卻沒有處理方向鍵：其他頁籤是 `tabindex="-1"`，Tab 到不了，方向鍵又沒有反應，只用鍵盤的人永遠只看得到第一個面板。',
      },
      {
        files: { modules: { 'BookTabs.tsx': TABS_NO_HOME_END } },
        why: '只處理了左右方向鍵，Home 與 End 沒有反應。題目要求這兩個鍵：頁籤一多，使用者要連按好幾次方向鍵才到得了頭尾。',
      },
    ],
  },
  {
    id: 'fe13-x-confirm', title: '清空購物車前先確認',
    statement: 'index.html、style.css、main.tsx、App.tsx 與 cart.ts 不能改。App 用 `ConfirmDialog` 確認「清空購物車」：按 `#clear` 時把 `open` 設成 `true`；元件呼叫 `onConfirm` 時清空購物車；呼叫 `onClose` 時只把 `open` 設回 `false`。現在的 ConfirmDialog.tsx 用 `<dialog open={open}>` 顯示，它不是強制回應的：焦點不會移進去，Escape 也關不掉。請修改 ConfirmDialog.tsx：一、`open` 變成 `true` 時用 `showModal()` 開啟，變成 `false` 時用 `close()` 關閉（用有型別的 ref 與 Effect），開啟後焦點在第一顆按鈕「取消」`#confirm-cancel` 上；二、對話框的無障礙名稱用 `aria-labelledby` 指向標題 `#confirm-title`；三、按「取消」或按 Escape 都會關閉，關閉後焦點回到 `#clear`，而且 App 的 `open` 要跟著變回 `false`，下一次按 `#clear` 才開得起來。檢查會開啟後按「取消」、再開啟後按 Escape，然後再開一次；另一個頁面會開啟並按下確認的按鈕。',
    hints: [
      '`const dialogRef = useRef<HTMLDialogElement>(null);`，交給 `<dialog ref={dialogRef}>`。型別要寫：`useRef(null)` 之後呼叫 `showModal()`，編譯器回報 TS2339。',
      '`useEffect(() => { … }, [open]);` 裡：`open` 而且 `!dialog.open` 時 `dialog.showModal()`；`!open` 而且 `dialog.open` 時 `dialog.close()`。`<dialog>` 上不要再寫 `open={open}`。',
      'Escape 是瀏覽器關閉對話框的，App 不知道：在 `<dialog>` 上寫 `onClose={onClose}`。名稱：`aria-labelledby="confirm-title"`。',
    ],
    explanation: '`<dialog>` 一直留在畫面上，開關由 Effect 依 `open` 呼叫 `showModal()` 與 `close()`：強制回應、遮罩、焦點移到第一顆按鈕、背景不能操作，以及 `close()` 之後焦點回到 `#clear`，都由瀏覽器處理。「取消」排在前面，焦點先落在不會清空購物車的選項上。`onClose` 是反方向的同步：按 Escape 時是瀏覽器關閉了對話框，`close` 事件經由 `onClose` 告訴 App，`open` 才會變回 `false`；少了它，App 以為對話框還開著，再按 `#clear` 時 state 沒有改變，Effect 不會再執行。按「取消」或確認時，App 先把 `open` 設成 `false`，Effect 呼叫 `close()`，接著的 `close` 事件再呼叫一次 `onClose`，把 `false` 設成 `false`，沒有影響。用 `onCancel` 接住 Escape 送出的 `cancel`、在裡面呼叫 `onClose` 也可以；Effect 裡寫成 `if (open) dialog.showModal(); else dialog.close();` 也正確，關閉一個沒有開著的對話框不會出錯。',
    fixed: { html: ROOT_PAGE, css: DIALOG_CSS, modules: { 'main.tsx': MAIN, 'App.tsx': CONFIRM_APP, 'cart.ts': CONFIRM_DATA } },
    starter: { modules: { 'ConfirmDialog.tsx': CONFIRM_STARTER } },
    solution: { modules: { 'ConfirmDialog.tsx': CONFIRM_SOLUTION } },
    steps: [
      { do: 'click', selector: '#clear' },
      { check: 'focus', selector: 'dialog:modal #confirm-cancel', label: '按「清空購物車」：對話框以強制回應的方式開啟，焦點在裡面的「取消」上' },
      { check: 'name', selector: 'dialog', text: '要清空購物車嗎？', label: '對話框的無障礙名稱是標題「要清空購物車嗎？」' },
      { do: 'click', selector: '#confirm-cancel' },
      { check: 'focus', selector: '#clear', label: '按「取消」：對話框關閉，焦點回到「清空購物車」' },
      { do: 'click', selector: '#clear' },
      { do: 'key', selector: '#confirm-cancel', key: 'Escape' },
      { check: 'focus', selector: '#clear', label: '再開一次後按 Escape：對話框關閉，焦點同樣回到「清空購物車」' },
      { do: 'click', selector: '#clear' },
      { check: 'count', selector: 'dialog:modal', count: 1, label: '用 Escape 關閉之後，再按「清空購物車」還開得起來（`open` 已經變回 `false`）' },
      { check: 'types', clean: true, label: '所有模組沒有型別錯誤' },
    ],
    variants: [{
      title: '只有一本書的購物車',
      fixed: { modules: { 'cart.ts': ONE_BOOK_DATA } },
      steps: [
        { do: 'click', selector: '#clear' },
        { do: 'tab' },
        { do: 'tab' },
        { check: 'focus', selector: 'dialog:modal #confirm-cancel', label: '按兩次 Tab，焦點在對話框裡繞回「取消」' },
        { do: 'click', selector: '#confirm-ok' },
        { check: 'count', selector: '#cart li', count: 0, label: '確認之後購物車清空' },
        { check: 'count', selector: 'dialog[open]', count: 0, label: '對話框關閉' },
        { check: 'focus', selector: '#clear', label: '焦點回到「清空購物車」' },
        { check: 'text', selector: '#empty', text: '購物車是空的', label: '顯示購物車是空的' },
      ],
    }],
    mistakes: [
      {
        files: { modules: { 'ConfirmDialog.tsx': CONFIRM_NO_SYNC } },
        why: '開啟與關閉都對了，卻沒有在 `<dialog>` 上接 `onClose`。按「取消」時 App 自己把 `open` 設成 `false`，沒有問題；按 Escape 時是瀏覽器關閉了對話框，App 的 `open` 還是 `true`，再按「清空購物車」時 state 沒有改變，Effect 不會再執行，對話框就再也打不開了。',
      },
      {
        files: { modules: { 'ConfirmDialog.tsx': CONFIRM_UNMOUNT } },
        why: '`open` 是 `false` 時元件回傳 `null`，對話框一關就從 DOM 移除：沒有經過 `close()`，瀏覽器不會把焦點還給「清空購物車」，焦點掉到 `<body>`，鍵盤使用者不知道自己在哪裡。讓 `<dialog>` 一直留在畫面上，用 `close()` 關閉。',
      },
      {
        files: { modules: { 'ConfirmDialog.tsx': CONFIRM_SHOW } },
        why: '用 `show()` 開啟：對話框是非強制回應的，沒有遮罩，後面的頁面照樣能操作，Escape 也不會關閉它。要使用者先回答才能繼續的確認，用 `showModal()`。',
      },
    ],
  },
  {
    id: 'fe13-x-remove-focus', title: '移除之後，焦點不能遺失',
    statement: 'index.html、style.css、main.tsx 與 wishlist.ts 不能改。App.tsx 的想讀清單裡，每本書有一顆「移除」，無障礙名稱是「移除《書名》」。現在按下「移除」之後，那顆按鈕跟著那一列消失，焦點就遺失了。請替焦點安排去處：移除一本書之後，焦點移到接替它位置的下一本的「移除」；移除的是最後一本，就移到前一本（新的最後一本）的「移除」；清單空了，就移到標題 `#list-title`。標題要能由程式取得焦點，但不能變成 Tab 會停的地方，所以是 `tabIndex={-1}`。檢查會移除第 2 本、再移除最後一本，然後從第一本開始把剩下的兩本移除；另外兩個頁面會用只有一本書的清單與另一份清單再檢查一次。',
    hints: [
      '先決定目標：按下時，下一本是 `books[index + 1]`，沒有的話是 `books[index - 1]`，兩個都沒有就是標題。這些都要從目前的 `books` 算出來，不必等畫面更新。',
      '下一本的按鈕在按下的這一刻還在 DOM 裡，可以在處理函式裡直接 `focus()`。用 ref 拿到它：`const buttonRefs = useRef(new Map<number, HTMLButtonElement>());`，每顆按鈕寫 `ref={el => { if (el) buttonRefs.current.set(book.id, el); else buttonRefs.current.delete(book.id); }}`。',
      '標題：`const titleRef = useRef<HTMLHeadingElement>(null);`，`<h1 id="list-title" ref={titleRef} tabIndex={-1}>`。處理函式的最後：`if (next) buttonRefs.current.get(next.id)?.focus(); else titleRef.current?.focus();`。',
    ],
    explanation: '焦點的去處在按下的那一刻就能決定：目前的 `books` 是這次渲染的快照，`books[index + 1]` 是接替的那一本，`books[index - 1]` 是移除最後一本時的退路。兩個目標此刻都在 DOM 裡，所以在處理函式裡直接 `focus()`；React 接著重新渲染、移除那一列時，焦點已經在別的按鈕上了。`key` 用書的 `id`，React 保留其他列的 DOM 元素，焦點所在的按鈕不會被換掉。清單空了，標題是合理的落腳處：使用者聽到「想讀清單（0 本）」，就知道清單已經清空。`tabIndex={-1}` 讓標題的 `focus()` 有效，又不會多出一個 Tab 停留點。在 `setBooks` 之前用 `document.querySelectorAll(\'#list button\')` 找到下一顆按鈕，或把目標存進 state、在 Effect 裡移動焦點，也都正確。',
    fixed: { html: ROOT_PAGE, css: WISH_CSS, modules: { 'main.tsx': MAIN, 'wishlist.ts': WISHLIST_DATA } },
    starter: { modules: { 'App.tsx': WISH_STARTER } },
    solution: { modules: { 'App.tsx': WISH_SOLUTION } },
    steps: [
      { do: 'click', selector: '#list li:nth-child(2) button' },
      { check: 'focus', selector: '[aria-label="移除《海鳥觀察手冊》"]', label: '移除第 2 本《島嶼植物圖鑑》：焦點移到接替它的《海鳥觀察手冊》的「移除」' },
      { check: 'count', selector: '#list li', count: 3, label: '清單剩下 3 本' },
      { do: 'click', selector: '#list li:last-child button' },
      { check: 'focus', selector: '[aria-label="移除《海鳥觀察手冊》"]', label: '移除最後一本《燈塔看守人》：後面沒有書了，焦點移到前一本《海鳥觀察手冊》' },
      { do: 'click', selector: '#list li:first-child button' },
      { do: 'click', selector: '#list li:first-child button' },
      { check: 'focus', selector: '#list-title', label: '從第一本開始移除剩下的兩本：清單空了，焦點移到標題 `#list-title`' },
      { check: 'attr', selector: '#list-title', name: 'tabindex', value: '-1', label: '標題是 `tabindex="-1"`：程式移得過去，Tab 不會停在它上面' },
      { check: 'types', clean: true, label: '所有模組沒有型別錯誤' },
    ],
    variants: [
      {
        title: '只有一本書的清單',
        fixed: { modules: { 'wishlist.ts': ONE_WISH_DATA } },
        steps: [
          { do: 'click', selector: '#list li button' },
          { check: 'count', selector: '#list li', count: 0, label: '清單空了' },
          { check: 'focus', selector: '#list-title', label: '焦點在標題' },
        ],
      },
      {
        title: '另一份清單',
        fixed: { modules: { 'wishlist.ts': OTHER_WISH_DATA } },
        steps: [
          { do: 'click', selector: '#list li:last-child button' },
          { check: 'focus', selector: '[aria-label="移除《山城散步》"]', label: '移除最後一本，焦點到前一本' },
          { do: 'click', selector: '#list li:first-child button' },
          { check: 'focus', selector: '[aria-label="移除《山城散步》"]', label: '移除第一本，焦點到下一本' },
        ],
      },
    ],
    mistakes: [
      {
        files: { modules: { 'App.tsx': WISH_QUERY_AFTER } },
        why: '`setBooks` 之後馬上找「新的」第 `index` 顆按鈕：state 是快照，這時畫面還沒有重新渲染，找到的正是剛按下、即將被移除的那一顆，焦點最後還是跟著它一起遺失。目標要從目前的 `books` 算出來，或在畫面更新之前就找出下一顆。',
      },
      {
        files: { modules: { 'App.tsx': WISH_NEXT_ONLY } },
        why: '只想到「下一本」：移除最後一本時沒有下一本，焦點直接跳到標題，使用者被帶離了清單，還得走回來才能繼續。後面沒有書時，要退到前一本。',
      },
      {
        files: { modules: { 'App.tsx': WISH_HEADING_PLAIN } },
        why: '標題少了 `tabIndex={-1}`：`<h1>` 原本不能取得焦點，`titleRef.current?.focus()` 沒有任何效果，也不會報錯，清單空了焦點照樣遺失。',
      },
    ],
  },
];

export const FE13: LessonContent = {
  lessonId: 'FE13',
  motivation: '島嶼書店的確認對話框、書籍資訊的分頁、購物車的移除按鈕，用滑鼠點都沒問題，換成鍵盤或螢幕閱讀器卻常常卡住：焦點進不了對話框、方向鍵沒有反應、刪掉一本書之後焦點就不見了。這一課照著 ARIA 模式用 React 把它們做對，管好開啟、關閉與刪除之後的焦點，並分清楚哪些問題自動檢查抓得到、哪些要親手測。',
  sections: [
    {
      id: 'fe13-patterns', title: 'ARIA 模式：先找原生元素，再照模式補齊',
      blocks: [
        { type: 'p', text: 'WEB13 用純 JavaScript 學過無障礙樹上的三項資訊：角色、無障礙名稱與狀態，也學過第一條 ARIA 規則（先用原生元素）與基本的焦點管理；FE07 用 ref 把焦點移到有錯的欄位。這一課把它們帶進 React，做出三種最常見、也最常做錯的元件：強制回應（modal）的對話框、分頁，以及刪除項目之後不會弄丟焦點的清單，最後整理怎麼做無障礙測試。' },
        { type: 'p', text: '元件該有哪些角色與狀態、該回應哪些按鍵，不需要自己發明。W3C 的 ARIA Authoring Practices Guide（APG，ARIA 實作指引）把常見的元件整理成一個個 ARIA 模式（ARIA pattern）：對話框、分頁、選單按鈕、手風琴、組合方塊……每個模式寫明四件事：用哪些角色、名稱從哪裡來、要維持哪些狀態與屬性，以及鍵盤操作（keyboard interaction）：哪個鍵做什麼、焦點應該在哪裡。把模式當成元件的規格書：動手之前先查，寫完之後照著它的鍵盤表逐項試。' },
        { type: 'p', text: '查模式之前，先問第一條 ARIA 規則：有沒有原生元素已經做到？有的話，模式要的角色、狀態與鍵盤操作大多由瀏覽器提供；沒有，才用 ARIA 自己補。' },
        { type: 'table', head: ['想做的元件', '原生元素', '還要自己補的'], rows: [
          ['按鈕', '`<button>`', '只有圖示時的名稱'],
          ['切換按鈕（收藏、靜音）', '`<button>`', '`aria-pressed` 表示開或關'],
          ['展開與收合', '`<details>` 與 `<summary>`，或 `<button>`', '用 `<button>` 時，`aria-expanded` 表示展開或收合'],
          ['強制回應的對話框', '`<dialog>` 與 `showModal()`', '名稱（`aria-labelledby`），以及什麼時候開、什麼時候關'],
          ['分頁', '沒有', '角色、狀態、方向鍵與焦點，全部照模式來'],
        ] },
        { type: 'p', text: '在 React 裡寫 ARIA，有兩件和純 HTML 不同的事。第一，`aria-*` 屬性在 JSX 裡照原樣寫，不改成駝峰式：`aria-pressed`、`aria-expanded`；而 `tabIndex`、`htmlFor` 這些一般屬性要用駝峰式。寫成 `ariaPressed` 或 `tabindex`，編譯器會回報 TS2322，訊息最後還會問你是不是要寫 `"aria-pressed"` 或 `tabIndex`。第二件更重要：狀態屬性的值直接從 state 算出來，例如 `aria-pressed={saved}`，布林值會寫成字串 `"true"` 或 `"false"`。WEB13 每次改變狀態都要記得 `setAttribute`，漏一次就不同步；在 React 裡，畫面與 ARIA 的狀態在同一次渲染中由同一個 state 產生，不會各說各話。' },
        { type: 'example', id: 'fe13-book-actions' },
        { type: 'p', text: '看下方「這個頁面在瀏覽器裡的事實」：只有箭頭符號的 `#share`，名稱來自 `aria-label`。「收藏」裡的愛心放在 `aria-hidden="true"` 的 `<span>` 裡，所以名稱只有「收藏」；按下之後愛心換成實心，名稱不變，開或關改由 `aria-pressed` 說出來。點「收藏」或在「書籍資料」上按 Enter，再展開預覽下方的 DOM 樹：`aria-pressed`、`aria-expanded` 與 `hidden` 都跟著 state 改了。這三顆都是原生的 `<button>`，Enter 與空白鍵不必另外處理。' },
        { type: 'callout', tone: 'warning', title: '狀態寫成固定的字串，就再也不會變', text: '`<button aria-expanded="false">` 在 JSX 裡是一個寫死的字串：清單展開了，它還是說收合。React 不會替你把屬性和 state 連起來，編譯器也不會抱怨，因為 `"false"` 是合法的值。狀態屬性一律寫成運算式，例如 `aria-expanded={open}`、`aria-selected={i === selected}`，讓它和畫面來自同一個 state。' },
      ],
    },
    {
      id: 'fe13-dialog', title: '強制回應對話框：用原生的 dialog',
      blocks: [
        { type: 'p', text: '對話框（dialog）模式要求的事情不少：角色是 dialog，名稱通常用 `aria-labelledby` 指向標題；開啟時焦點移進對話框；開著的時候 Tab 只在對話框裡移動，後面的頁面不能操作；按 Escape 會關閉；關閉之後焦點回到開啟它的按鈕。MOB02 用過原生的 `<dialog>`：用 `showModal()` 開啟時，除了名稱，其他幾件事瀏覽器全部代勞。' },
        { type: 'p', text: '在 React 裡要解決的是「什麼時候呼叫 `showModal()`」。強制回應沒有對應的 JSX 屬性，只能對 DOM 元素呼叫方法，所以需要兩樣工具。一是 ref：`const dialogRef = useRef<HTMLDialogElement>(null);`，交給 `<dialog ref={dialogRef}>`，畫面建好之後 `dialogRef.current` 就是那個元素，和 FE07 移動焦點的方法相同。型別要寫：只寫 `useRef(null)`，之後呼叫 `showModal()` 會得到 TS2339：`Property \'showModal\' does not exist on type \'never\'.`。二是 Effect（FE08 的主題）：`useEffect(() => { … }, [open])` 裡的函式在 React 更新完畫面之後才執行，陣列裡的 `open` 表示「`open` 改變時再執行一次」。用它讓 `<dialog>` 跟上 state：`open` 是 `true` 而對話框還沒開，就 `showModal()`；`open` 是 `false` 而對話框還開著，就 `close()`。' },
        { type: 'p', text: '反方向也要處理。使用者按 Escape 時，是瀏覽器自己關閉了對話框，React 並不知道：瀏覽器先在對話框上送出 `cancel` 事件，沒有被取消就關閉它，再送出 `close` 事件。在 `<dialog>` 上寫 `onClose`，把「已經關了」交回給擁有 state 的元件，state 才會跟著變回 `false`。不論是按鈕、Escape 還是 `close()` 關的，都會經過這裡。' },
        { type: 'example', id: 'fe13-native-dialog' },
        { type: 'p', text: '按「取消訂單」：`asking` 變成 `true`，React 重新渲染，Effect 呼叫 `showModal()`，焦點落在對話框裡第一個可以聚焦的元素「保留訂單」上。在預覽裡親手試：按 Tab，焦點只會停在對話框裡的兩顆按鈕上，到不了後面的「取消訂單」（在真正的網頁上，走過最後一顆之後會到瀏覽器自己的工具列；在這個預覽裡則可能離開預覽的框）。按 Escape，對話框關閉，`onClose` 把 `asking` 設回 `false`，焦點回到「取消訂單」，所以再按一次還開得起來。按「確定取消」，處理函式改了狀態並把 `asking` 設成 `false`，Effect 呼叫 `close()`，焦點同樣回到原處。「保留訂單」排在前面不是巧合：確認一件難以復原的事時，焦點先落在不會造成損失的選項上，使用者不小心按了 Enter 也不會出事。想讓焦點先落在別的元素，可以在 `showModal()` 之後用 ref 呼叫它的 `focus()`。' },
        { type: 'callout', tone: 'warning', title: '不要用 open 屬性或條件渲染開關對話框', text: '`<dialog open={asking}>` 看起來最像 React 的寫法，但 `open` 屬性顯示的是非強制回應的對話框：沒有遮罩，焦點不會移進去，按 Escape 不會關閉，後面的頁面照樣能操作。另一種常見的寫法是 `{asking && <dialog>…</dialog>}`，掛上時再呼叫 `showModal()`：關閉時整個元素直接從 DOM 移除，沒有經過 `close()`，瀏覽器不會把焦點還回去，焦點就掉到 `<body>` 上。讓 `<dialog>` 一直留在畫面裡，用 ref 與 Effect 呼叫 `showModal()` 與 `close()`。' },
        { type: 'p', text: '還有三件小事。`onCancel` 收得到 Escape 送出的 `cancel` 事件，在裡面呼叫 `e.preventDefault()` 可以擋下這次關閉，例如表單還沒存；但不要用它把使用者困在對話框裡。確認、警告這類一定要使用者回應的對話框，APG 另有 alertdialog 模式：在 `<dialog>` 上寫 `role="alertdialog"`，再用 `aria-describedby` 指向說明文字，其他做法相同。React 的 `createPortal` 能把元素渲染到 DOM 的別處，常被用來讓對話框不被父元素的樣式裁切；`showModal()` 開啟的對話框本來就在最上層（top layer），不受父元素的 `overflow` 與 `z-index` 影響，所以這裡用不到它。' },
      ],
    },
    {
      id: 'fe13-handmade', title: '自己做的對話框要補上什麼',
      blocks: [
        { type: 'p', text: '很多既有的專案與元件庫，對話框是用 `div` 自己做的。用 ARIA 描述它並不難：`role="dialog"`、`aria-modal="true"`、`aria-labelledby` 指向標題。難的是 ARIA 不負責的那些行為，全部要自己寫：' },
        { type: 'list', items: [
          '開啟時把焦點移進對話框。',
          '開著的時候，Tab 與 Shift+Tab 只在對話框裡繞圈，這叫焦點陷阱（focus trap）。',
          '對話框以外的內容不能操作：加上 MOB02 的 `inert`。',
          '按 Escape 要關閉。',
          '關閉之後，把焦點還給開啟它的按鈕。',
        ] },
        { type: 'example', id: 'fe13-div-dialog' },
        { type: 'p', text: '這個範例把五件事都做了，程式明顯比原生版長。先看焦點：對話框是條件渲染的，按下「取消訂單」的那一刻它還不存在，處理函式沒辦法把焦點移進去，要等 React 把它畫出來，再在 Effect 裡移。關閉時也一樣：`#page` 的 `inert={open}` 要等重新渲染才拿掉，對還在 `inert` 裡的按鈕呼叫 `focus()` 沒有效果（MOB02 的提醒），所以還焦點也寫在 Effect 裡；`wasOpen` 這個 ref 記住「剛才是不是開著」，避免頁面一載入就把焦點搶到按鈕上。Tab 的處理在對話框的 `onKeyDown`：焦點在最後一顆按鈕上按 Tab，就取消預設動作、把焦點移到第一顆；Shift+Tab 反過來。把兩種做法並排比較：' },
        { type: 'table', head: ['要做的事', '原生 dialog 與 showModal()', '自己做的 div'], rows: [
          ['角色與名稱', '角色本來就是 dialog，名稱用 `aria-labelledby`', '`role="dialog"`、`aria-modal="true"`、`aria-labelledby`'],
          ['開啟時移動焦點', '瀏覽器移到第一個可以聚焦的元素', '畫面更新之後自己呼叫 `focus()`'],
          ['後面的頁面不能操作', '瀏覽器處理', '把其他內容包起來，加上 `inert`'],
          ['Tab 留在對話框裡', '瀏覽器處理', '自己寫焦點陷阱'],
          ['Escape 關閉', '瀏覽器處理，並送出 `cancel` 與 `close`', '自己處理 `keydown`'],
          ['關閉後還焦點', '`close()` 時瀏覽器處理', '記住開啟它的按鈕，關閉後自己 `focus()`'],
          ['遮罩與疊在最上面', '`::backdrop` 與最上層', '自己寫定位、遮罩與疊放順序'],
        ] },
        { type: 'p', text: '結論和第一條 ARIA 規則一樣：能用 `<dialog>` 就用它。要維護的程式少，漏掉一項的機會也少，使用者在每個網站遇到的行為也一致。只有在維護既有的元件、或要支援還不能用 `<dialog>` 的環境時，才需要上面這一整套。' },
        { type: 'callout', tone: 'warning', title: 'aria-modal 不會讓背景變得不能操作', text: '`aria-modal="true"` 只告訴輔助科技「對話框以外的內容現在不必理會」，它不會移動焦點、不會攔住 Tab，也不會讓背景的按鈕點不到。只寫了 `role="dialog"` 與 `aria-modal="true"` 的 `div`，鍵盤使用者按 Tab 照樣走到後面的頁面。行為要靠 `inert`、焦點陷阱與自己寫的程式，或者直接用 `<dialog>`。' },
      ],
    },
    {
      id: 'fe13-tabs', title: '分頁：tablist、tab 與 tabpanel',
      blocks: [
        { type: 'p', text: '分頁（tabs）把同一個主題的幾塊內容疊在同一個位置，一次只顯示一塊。HTML 沒有分頁元素，所以它是要照 ARIA 模式自己做的元件。APG 的 Tabs 模式規定的結構與屬性如下：' },
        { type: 'table', head: ['元素', '角色與屬性', '說明'], rows: [
          ['包住頁籤的容器', '`role="tablist"`，用 `aria-label` 或 `aria-labelledby` 取名', '整排頁籤是一個元件'],
          ['每個頁籤（用 `<button>`）', '`role="tab"`、`aria-selected`、`aria-controls`', '只有選取中的頁籤 `aria-selected` 是 `true`；`aria-controls` 是它的面板的 `id`'],
          ['每個面板', '`role="tabpanel"`、`aria-labelledby`、`hidden`', '名稱來自它的頁籤；沒有選取的面板加上 `hidden`'],
        ] },
        { type: 'p', text: '鍵盤操作是分頁和一排普通按鈕最大的不同。整排頁籤在 Tab 順序裡只佔一個位置：只有選取中的頁籤 `tabIndex={0}`，其他都是 `tabIndex={-1}`，頁籤之間改用方向鍵移動。這種「同一組裡只有一個成員能用 Tab 到達，焦點移到誰就把 `0` 交給誰」的做法叫 roving tabindex（漫遊的 tabindex）。好處是頁籤再多，鍵盤使用者按一次 Tab 就越過整排頁籤、進到內容。面板裡沒有可以聚焦的元素時，面板自己加上 `tabIndex={0}`，Tab 的下一站就是內容。' },
        { type: 'table', head: ['按鍵', '焦點在頁籤上時做什麼'], rows: [
          ['Tab', '離開頁籤列，到選取中頁籤的面板（或頁面上的下一個元素）'],
          ['右方向鍵', '移到下一個頁籤；在最後一個時繞回第一個'],
          ['左方向鍵', '移到上一個頁籤；在第一個時繞到最後一個'],
          ['Home、End', '移到第一個、最後一個頁籤（模式列為可選的鍵，這一課的練習要做）'],
          ['Enter、空白鍵', '選取焦點所在的頁籤（手動啟用時才需要）'],
        ] },
        { type: 'example', id: 'fe13-book-tabs' },
        { type: 'p', text: '一開始，「作者」與「讀者書評」都是 `tabindex="-1"`。先用滑鼠點一下預覽裡的書名，再按兩次 Tab：第一次停在選取中的「內容簡介」，第二次直接進到它的面板。在頁籤上按右方向鍵，焦點與選取一起移到「作者」，顯示中的面板也跟著換。鍵盤處理寫在 tablist 的 `onKeyDown`：`keydown` 從頁籤冒泡上來（WEB09），一個監聽器管整排。它先算出下一個索引，用 `e.preventDefault()` 擋下方向鍵原本可能造成的捲動，再做兩件事：`setSelected(next)` 讓下一次渲染換掉 `aria-selected`、`tabIndex` 與 `hidden`；`tabRefs.current[next]?.focus()` 把焦點移過去。那個頁籤此刻已經在 DOM 裡，只是 `tabindex="-1"`，程式可以直接對它呼叫 `focus()`，不必等渲染。`tabRefs` 是一個 ref 陣列，每個頁籤用 `ref={el => { tabRefs.current[i] = el; }}` 把自己放進去。大括號不能省：React 把 ref 回呼傳回的函式當成清理函式，型別只接受「不傳回值」或「傳回函式」；寫成 `el => (tabRefs.current[i] = el)` 會傳回元素，編譯器回報 TS2322。' },
        { type: 'p', text: '範例用的是自動啟用（automatic activation）：焦點移到哪個頁籤，就選取哪個。APG 建議在面板能立刻顯示時這樣做。如果每個面板都要等伺服器的資料，自動啟用會讓使用者每按一次方向鍵就送出一次請求；這時改用手動啟用（manual activation）：方向鍵只移動焦點，按 Enter 或空白鍵才選取。頁籤是原生的 `<button>`，Enter 與空白鍵本來就會觸發 `onClick`。直排的頁籤在 tablist 上加 `aria-orientation="vertical"`，改用上下方向鍵。' },
        { type: 'callout', tone: 'warning', title: '寫了 role="tab"，就要照分頁的方式回應鍵盤', text: '`role="tab"` 讓輔助科技把這些按鈕說成分頁，使用者就會照分頁的習慣按方向鍵，並預期按一次 Tab 就離開頁籤列。只加角色、不做方向鍵與 roving tabindex，等於給了錯的說明書：方向鍵沒有反應，Tab 又一個一個停在每個頁籤上。做不完整個模式，就先不要加這些角色。' },
      ],
    },
    {
      id: 'fe13-focus', title: '焦點管理：元素消失之後，焦點去哪裡',
      blocks: [
        { type: 'p', text: '焦點管理（focus management）最常遇到的問題是：有焦點的元素不見了，焦點該去哪裡？使用者按下清單裡的「移除」，那顆按鈕跟著那一列一起被移除，瀏覽器不會替你找下一個位置，焦點掉回 `<body>`：畫面上沒有任何焦點外框，螢幕閱讀器的使用者也不知道自己現在在哪裡。原則是：誰讓元素消失，誰就決定焦點的去處。常見的選擇有這幾種：' },
        { type: 'list', items: [
          '移到接替它位置的下一項，通常是同一個動作的按鈕，使用者可以連續移除。',
          '移除的是最後一項，就移到前一項。',
          '清單空了，移到清單的標題。標題原本不能聚焦，加上 `tabIndex={-1}`：程式可以把焦點移過去，Tab 不會停在它上面（WEB13 的 `tabindex` 表）。',
          '另外用 `role="status"` 的區域說一聲「已移除《潮汐的故事》」也很好（WEB13 的即時區域），但它不能取代焦點的去處。',
        ] },
        { type: 'p', text: '在 React 裡拿到要聚焦的元素，用的仍然是 ref。單一元素用 `useRef<HTMLHeadingElement>(null)`；清單的每一項可以用一個 `Map` 當 ref 的內容，在每顆按鈕的 ref 回呼裡登記與移除：`ref={el => { if (el) refs.current.set(book.id, el); else refs.current.delete(book.id); }}`。時機是關鍵：目標如果在按下的這一刻已經在 DOM 裡（下一項的按鈕、標題），可以在處理函式裡直接 `focus()`；目標要等渲染之後才出現（剛開啟的區塊、新加入的項目），就像自己做的對話框那樣，在 Effect 裡移。' },
        { type: 'example', id: 'fe13-focus-lost' },
        { type: 'p', text: '這個範例故意只處理了一半。最下面那一行是 index.html 裡觀察用的小指令稿寫的，它每 0.2 秒寫出目前有焦點的元素。用鍵盤試最清楚：先點一下標題「已讀清單」，按兩次 Tab 走到第二本的「移除」，再按 Enter：那一列不見了，橘色的焦點外框也不見了，最下面那一行寫著焦點在 body 上。按「全部移除」：處理函式先 `setTitles([])`，再把焦點移到 `tabIndex={-1}` 的標題；「全部移除」這顆按鈕也在這次渲染裡消失了，但焦點早就離開了它。練習四會請你替單本的「移除」安排焦點的去處。' },
        { type: 'p', text: '同樣的問題也出現在換頁。單頁應用程式換頁時，瀏覽器並沒有載入新的文件，焦點留在剛才按的連結上，或隨著舊頁面的內容一起消失；常見的做法是把焦點移到新頁面的 `<h1>`（同樣加上 `tabIndex={-1}`），FE10 會再遇到它。' },
        { type: 'callout', tone: 'warning', title: '不要拿掉焦點外框', text: '焦點移到了對的地方，使用者還要看得到才有用。`outline: none` 會讓只用鍵盤的人完全看不出焦點在哪裡。這一課每個頁面的樣式表都用 `:focus-visible` 畫了橘色的外框：瀏覽器判斷需要顯示焦點時（例如用鍵盤操作）才出現，用滑鼠點按鈕通常不會，所以不必為了外觀把它關掉。' },
      ],
    },
    {
      id: 'fe13-testing', title: '無障礙測試：自動檢查與手動檢查',
      blocks: [
        { type: 'p', text: '元件寫完，怎麼知道它真的能用？無障礙測試（accessibility testing）分成兩種，互相補足。自動檢查交給工具：例如開放原始碼的檢查程式庫 axe-core，可以在瀏覽器的擴充功能裡執行，也可以放進自動化測試；多數瀏覽器的開發者工具也有 Accessibility（無障礙）面板，選取元素就看得到瀏覽器替它算出的角色、名稱與狀態。工具很快、每次都能跑，擅長找出規則明確的問題：沒有名稱的按鈕與欄位、拼錯或不存在的角色、用錯地方的 ARIA 屬性、文字與背景的對比不足。' },
        { type: 'p', text: '工具做不到的，是需要「操作」與「判斷」的部分：名稱說得通嗎（「按鈕 1」也是一個名稱）？按方向鍵、Escape 之後焦點去了哪裡？移除一項之後焦點還在不在？Tab 的順序和畫面一致嗎？放大之後內容有沒有被裁掉？這些要靠手動檢查。' },
        { type: 'p', text: '這一課的檢查介於兩者之間：它們自動執行，但會按 Tab、方向鍵與 Escape，再檢查名稱、角色、`aria-*` 的狀態與焦點的位置，所以抓得到「移除之後焦點遺失」這種靜態掃描看不出的錯。它們仍然是簡化的模型：按鍵是指令稿送出的，Escape 關閉對話框、Tab 停在對話框裡，都是照瀏覽器的做法模擬出來的；角色與名稱用的是簡化過的規則；也沒有任何一套真正的螢幕閱讀器在聽。所以下表最右欄的事，仍然要你親手做。' },
        { type: 'table', head: ['要確認的事', '自動檢查做得到的', '要親手做的'], rows: [
          ['每個控制項都有名稱與正確的角色', '工具與本課的 `name`、`role` 檢查', '聽一遍：名稱說得通、彼此不重複、和畫面上的文字一致'],
          ['狀態跟著操作改變', '檢查 `aria-expanded`、`aria-selected` 等屬性的值', '確認螢幕閱讀器在操作之後說出新的狀態'],
          ['只用鍵盤能完成每件事', '本課的檢查會按 Tab、Enter 與方向鍵', '把滑鼠移開，用 Tab、Shift+Tab、Enter、空白鍵、方向鍵與 Escape 走一遍'],
          ['開啟、關閉、移除之後焦點的去處', '本課檢查焦點在哪個元素上', '看得到焦點外框嗎？位置合理嗎？'],
          ['看得清楚', '工具檢查文字與背景的對比', '把頁面放大到 200%，內容沒有被裁掉，功能都還能用'],
        ] },
        { type: 'list', ordered: true, items: [
          '鍵盤：把滑鼠推開，從網址列按 Tab 進入頁面，用鍵盤把每個功能做一次，特別是開啟與關閉對話框、切換分頁、移除項目。',
          '螢幕閱讀器：照 MOB11 的測試腳本，用電腦或手機內建的螢幕閱讀器把元件聽一遍，視線離開螢幕。',
          '放大：把瀏覽器的縮放調到 200%，確認內容沒有被裁掉、沒有互相重疊。',
        ] },
        { type: 'callout', tone: 'tip', title: '自動檢查全部通過，不代表能用', text: '`<div role="button" tabIndex={0} aria-label="前往結帳">` 在多數自動檢查裡都過關：它有角色、有名稱、可以聚焦。但沒有人替它處理 Enter 與空白鍵，鍵盤使用者按了沒有反應。工具只能告訴你哪裡一定有問題，不能保證哪裡一定沒問題，所以手動測試要排進每一次改動。之後寫元件測試時，也可以用角色與名稱找出元素、再模擬使用者按鍵，把「能不能用」寫成可以重複執行的測試。' },
      ],
    },
  ],
  examples: [],
  exercises: [],
  quiz: [
    {
      id: 'fe13-q1', prompt: '「收藏」按鈕用 `saved` 這個 state 記住有沒有收藏。下面哪一種寫法，能讓螢幕閱讀器一直拿到正確的狀態？',
      options: [
        '`<button aria-pressed="false" onClick={() => setSaved(!saved)}>收藏</button>`',
        '`<button aria-pressed={saved} onClick={() => setSaved(!saved)}>收藏</button>`',
        '`<button ariaPressed={saved} onClick={() => setSaved(!saved)}>收藏</button>`',
        '`<div role="button" aria-pressed={saved} onClick={() => setSaved(!saved)}>收藏</div>`',
      ],
      answer: 1,
      explanation: '`aria-pressed={saved}` 每次渲染都從 state 算出來，布林值寫成字串 `"true"` 或 `"false"`，畫面與狀態永遠一致；它又是原生的 `<button>`，鍵盤也能操作。寫死的 `"false"` 不會跟著 state 改，收藏了還說沒收藏。`ariaPressed` 是駝峰式的寫法，編譯器回報 TS2322 並問你是不是要寫 `"aria-pressed"`，它也不會變成 ARIA 屬性。`<div role="button">` 的狀態雖然正確，卻不能聚焦，也不回應 Enter 與空白鍵。',
    },
    {
      id: 'fe13-q2', prompt: '對話框元件寫成下面這樣。`asking` 變成 `true` 時會怎樣？',
      code: { language: 'TypeScript', text: '<dialog open={asking} aria-labelledby="title">\n  <h2 id="title">要清空購物車嗎？</h2>\n  …\n</dialog>' },
      options: [
        '和 `showModal()` 一樣：有遮罩，焦點移進去，按 Escape 可以關閉',
        '什麼都不顯示：`<dialog>` 一定要呼叫 `showModal()` 才看得到',
        '編譯器回報錯誤：`<dialog>` 沒有 `open` 這個屬性',
        '對話框會顯示，但它是非強制回應的：焦點留在原地，後面的頁面照樣能操作，按 Escape 也不會關閉',
      ],
      answer: 3,
      explanation: '`open` 屬性讓對話框顯示出來，但不是以強制回應的方式：沒有遮罩、不在最上層，焦點不會移進去，背景照常可以操作，Escape 也不會關閉它。要強制回應，得對元素呼叫 `showModal()`，所以 React 裡用 ref 與 Effect 來呼叫。第一個選項把兩者混為一談；它也不是什麼都不顯示；`open` 是 `<dialog>` 合法的屬性，編譯器不會回報錯誤。',
    },
    {
      id: 'fe13-q3', prompt: '下面的元件用 Effect 呼叫 `showModal()` 與 `close()`，「取消」按鈕呼叫 `onClose`。使用者按 Escape 關閉對話框之後，再按「清空購物車」，對話框卻打不開了。最可能少了什麼？',
      code: { language: 'TypeScript', text: 'useEffect(() => {\n  const dialog = dialogRef.current;\n  if (!dialog) return;\n  if (open && !dialog.open) dialog.showModal();\n  if (!open && dialog.open) dialog.close();\n}, [open]);\n\nreturn (\n  <dialog ref={dialogRef} aria-labelledby="confirm-title">\n    …\n    <button type="button" onClick={onClose}>取消</button>\n  </dialog>\n);' },
      options: [
        '`<dialog>` 上的 `onClose={onClose}`：Escape 是瀏覽器關閉的，要讓父元件的 `open` 也變回 `false`',
        'Effect 的陣列要拿掉，讓它每次渲染都執行',
        '`aria-labelledby`：少了名稱，瀏覽器不讓它再次開啟',
        '「取消」按鈕要改成 `<div role="button">`',
      ],
      answer: 0,
      explanation: '按 Escape 時是瀏覽器關閉了對話框，父元件的 `open` 還是 `true`。再按「清空購物車」只是把 `true` 設成 `true`，state 沒有改變，Effect 不會再執行，`showModal()` 也就不會被呼叫。在 `<dialog>` 上接 `onClose`，瀏覽器送出 `close` 事件時把 `open` 設回 `false`，兩邊就同步了。拿掉陣列不會修好問題，還會讓 Effect 在每次渲染都執行；名稱和能不能開啟無關；把按鈕換成 `div` 只會讓它失去鍵盤操作。',
    },
    {
      id: 'fe13-q4', prompt: '用 `<div role="dialog" aria-modal="true" aria-labelledby="t">` 自己做對話框，除了顯示與隱藏之外沒有寫其他程式。開啟時，只用鍵盤的使用者會遇到什麼？',
      options: [
        '沒有問題：`aria-modal="true"` 會讓後面的頁面不能操作，焦點也會自動移進去',
        '瀏覽器會把它放到最上層，並加上 `::backdrop` 遮罩',
        '焦點不會自己移進去，按 Tab 也會走到後面的頁面：`aria-modal` 只告訴輔助科技，不改變任何行為',
        '按 Escape 會自動關閉它',
      ],
      answer: 2,
      explanation: '`aria-modal="true"` 只是告訴輔助科技「對話框以外的內容現在不必理會」，它不移動焦點、不攔住 Tab、不讓背景變得不能操作，也不處理 Escape。這些都要自己寫：Effect 裡移動焦點、焦點陷阱、`inert`、`keydown`。最上層與 `::backdrop` 是 `<dialog>` 用 `showModal()` 開啟時才有的，`div` 加上 ARIA 也得不到。',
    },
    {
      id: 'fe13-q5', prompt: '一組分頁有三個頁籤，目前選取第二個「作者」。照 Tabs 模式，三個頁籤的 `tabIndex` 應該是？',
      options: [
        '三個都是 `0`，每個頁籤都要能用 Tab 到達',
        '三個都是 `-1`，焦點只能用方向鍵移進去',
        '「作者」是 `0`，另外兩個是 `-1`',
        '第一個頁籤是 `0`，不論選取的是哪一個',
      ],
      answer: 2,
      explanation: 'roving tabindex：整排頁籤在 Tab 順序裡只佔一個位置，就是選取中的頁籤，所以「作者」是 `0`，其他是 `-1`，頁籤之間用方向鍵移動。三個都是 `0`，鍵盤使用者要一個一個走過每個頁籤；三個都是 `-1`，用 Tab 根本進不了頁籤列；固定讓第一個是 `0`，使用者用 Tab 回到頁籤列時會落在沒有被選取的頁籤上，而不是目前顯示的那一個。',
    },
    {
      id: 'fe13-q6', prompt: '一組分頁的每個面板都要向伺服器請求資料，選取之後要等一會兒才顯示。照 APG 的建議，比較適合哪一種做法？',
      options: [
        '手動啟用：方向鍵只移動焦點，按 Enter 或空白鍵才選取並載入那個面板',
        '自動啟用：方向鍵移到哪個頁籤就選取哪個，每一組分頁都只能這樣做',
        '不處理方向鍵，讓每個頁籤都留在 Tab 順序裡',
        '面板要等伺服器時不能做成分頁，只能做成一整頁',
      ],
      answer: 0,
      explanation: 'APG 建議在面板能立刻顯示時用自動啟用；面板要等一會兒時，自動啟用會讓使用者每按一次方向鍵就觸發一次載入，從第一個移到第三個，中間的第二個也會被載入一次。手動啟用讓方向鍵只移動焦點，選定之後再按 Enter 或空白鍵。自動啟用不是唯一的做法；拿掉方向鍵、讓頁籤都留在 Tab 順序裡，就不符合 `role="tab"` 告訴使用者的行為；面板需要載入時間並不妨礙做成分頁。',
    },
    {
      id: 'fe13-q7', prompt: '想讀清單有三本書，焦點在最後一本的「移除」上。按下之後，下面哪一種處理最符合這一課的做法？',
      options: [
        '什麼都不做：瀏覽器會自動把焦點移到下一個元素',
        '把焦點移到頁面最上方的網站標誌',
        '呼叫 `document.activeElement.blur()`，讓頁面沒有焦點',
        '把焦點移到前一本（現在的最後一本）的「移除」；清單空了，才移到清單的標題',
      ],
      answer: 3,
      explanation: '被移除的是最後一本，沒有「下一本」可以接替，退到前一本最接近原來的位置，使用者可以繼續移除；清單空了，再移到 `tabIndex={-1}` 的標題。瀏覽器不會替你找下一個元素，什麼都不做焦點就掉回 `<body>`；移到頁面最上方，使用者得從頭走回清單；`blur()` 等於主動讓焦點遺失。',
    },
    {
      id: 'fe13-q8', prompt: '一個元件通過了自動檢查工具（例如 axe-core）的所有規則。下面哪一個問題，仍然最可能要靠手動測試才找得到？',
      options: [
        '一顆只有圖示的按鈕沒有無障礙名稱',
        '關閉對話框之後，焦點跑到頁面最上方，而不是回到開啟它的按鈕',
        '`role` 的值拼錯了，不是 ARIA 定義的角色',
        '文字和背景的顏色對比不足',
      ],
      answer: 1,
      explanation: '自動檢查工具看的是頁面當下的狀態，擅長規則明確的問題：沒有名稱的按鈕、不存在的角色、對比不足，這三項它都找得到。關閉對話框之後焦點去了哪裡，要真的開啟、關閉一次才看得出來，而且「應該回到哪裡」需要判斷，這正是手動測試（或像本課這樣會按鍵的檢查）的工作。',
    },
  ],
  webCode: { examples, exercises },
};
