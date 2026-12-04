import type { WebExample, WebExercise, WebFilesPart } from '@/lib/webcode/lesson';
import type { LessonContent } from '../schema';

/*
 * FE12 Frontend testing: unit and component tests (FE-3, engine stage W13: test pages). Why test (regressions, behaviour
 * written down, safe refactoring; the pyramid and the trophy in words; a failing test that names the problem, shown on a
 * shipping fee with a boundary bug that two typical tests miss); unit tests of pure functions (describe / it / expect,
 * toBe, toEqual, toContain, toHaveLength, toThrow and .not, arrange–act–assert, one behaviour per test, edge cases);
 * component tests with render, screen, user-event and the DOM matchers; querying the way a user perceives the page (a
 * class-based test that breaks on a harmless restyle beside a role-based one that survives it); test doubles (vi.fn as a
 * stub and a spy, injection through props, the pretend server, findBy after async work, vi.mock named only as absent);
 * and deciding what is worth testing, as a rule table the last exercise implements against a fixed test file.
 *
 * Every page is a test page: modules named *.test.ts(x) run in the frame with this site's teaching subset of Vitest and
 * Testing Library (same imports and names as a real project; anything outside the subset is a type error). Exercises
 * pair `tests` pass: true with `min` on the main page with `pass: false` on variants that swap in a buggy fixed module,
 * and a variant with a harmless markup change that must still pass. Every runner message quoted in the text was
 * confirmed by running it, and is presented as this site's runner's words. Out of scope: end-to-end tools' APIs,
 * snapshot testing beyond one sentence, coverage as a goal, fake timers, Next.js.
 */

/** A module or a page written as it appears in the editor. The pages' own code never uses template literals. */
const code = (text: TemplateStringsArray) => text.raw[0].replace(/^\n/, '').replace(/\n$/, '');
/** A small edit of a reference file, failing loudly when the text to replace is not there. */
const swap = (text: string, from: string, to: string) => {
  if (!text.includes(from)) throw new Error(`FE12: "${from}" is not in the file`);
  return text.split(from).join(to);
};

const ROOT_PAGE = ['<div id="root"></div>', '<script type="module" src="main.tsx"></script>'].join('\n');

// ---- example 1: a failing test that names the problem ---------------------------------------------------------------

const SHIPPING = code`
// 小計滿 1000 元免運費，未滿收 60 元
export function shippingFee(subtotal: number): number {
  return subtotal > 1000 ? 0 : 60;
}`;

const SHIPPING_TEST = code`
import { describe, expect, it } from 'vitest';
import { shippingFee } from './shipping';

describe('shippingFee', () => {
  it('未滿 1000 元，運費 60 元', () => {
    expect(shippingFee(450)).toBe(60);
  });

  it('超過 1000 元，免運費', () => {
    expect(shippingFee(1500)).toBe(0);
  });

  it('剛好 1000 元，也免運費', () => {
    expect(shippingFee(1000)).toBe(0);
  });
});`;

// ---- example 2: unit tests of two pure functions --------------------------------------------------------------------

const ORDER = code`
export interface Line {
  id: number;
  title: string;
  price: number;
  quantity: number;
}

// 把一本書加進購物車：已經有的數量加一，沒有的多一列。回傳新的陣列。
export function addLine(lines: Line[], book: { id: number; title: string; price: number }): Line[] {
  if (lines.some(line => line.id === book.id)) {
    return lines.map(line => line.id === book.id ? { ...line, quantity: line.quantity + 1 } : line);
  }
  return [...lines, { ...book, quantity: 1 }];
}

// 把欄位裡的文字變成數量：只接受 1 到 99 的整數
export function parseQuantity(text: string): number {
  const n = Number(text);
  if (!Number.isInteger(n) || n < 1 || n > 99) {
    throw new RangeError('數量要是 1 到 99 的整數');
  }
  return n;
}`;

const ORDER_TEST = code`
import { describe, expect, it } from 'vitest';
import { addLine, parseQuantity, type Line } from './order';

const tide = { id: 7, title: '潮汐的故事', price: 320 };

describe('addLine', () => {
  it('空的購物車加一本書：多一列，數量是 1', () => {
    const lines: Line[] = [];              // 準備
    const result = addLine(lines, tide);   // 執行
    expect(result).toEqual([{ id: 7, title: '潮汐的故事', price: 320, quantity: 1 }]); // 斷言
  });

  it('同一本書再加一次：數量加一，不多一列', () => {
    const result = addLine(addLine([], tide), tide);
    expect(result).toHaveLength(1);
    expect(result[0].quantity).toBe(2);
  });

  it('回傳新的陣列，原本的不變', () => {
    const lines = addLine([], tide);
    const result = addLine(lines, { id: 9, title: '海鳥觀察手冊', price: 280 });
    expect(result).not.toBe(lines);
    expect(lines).toHaveLength(1);
    expect(result.map(line => line.title)).toContain('海鳥觀察手冊');
  });
});

describe('parseQuantity', () => {
  it('把文字變成數字', () => {
    expect(parseQuantity('3')).toBe(3);
  });

  it('上下限 1 與 99 都可以', () => {
    expect(parseQuantity('1')).toBe(1);
    expect(parseQuantity('99')).toBe(99);
  });

  it('0、100、空白與不是數字的文字都丟出錯誤', () => {
    expect(() => parseQuantity('0')).toThrow('1 到 99');
    expect(() => parseQuantity('100')).toThrow('1 到 99');
    expect(() => parseQuantity('')).toThrow('1 到 99');
    expect(() => parseQuantity('三')).toThrow('1 到 99');
  });
});`;

// ---- example 3: a component test --------------------------------------------------------------------------------

const COUPON = code`
import { useState } from 'react';

const DISCOUNTS: Record<string, number | undefined> = { ISLAND50: 50, SEA100: 100 };

export function CouponForm({ onApply }: { onApply: (discount: number) => void }) {
  const [code, setCode] = useState('');
  const [message, setMessage] = useState('');

  function handleSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const discount = DISCOUNTS[code.trim().toUpperCase()];
    if (discount === undefined) {
      setMessage('找不到這個折扣碼');
      return;
    }
    setMessage('已折抵 ' + discount + ' 元');
    onApply(discount);
  }

  return (
    <form onSubmit={handleSubmit}>
      <label htmlFor="coupon">折扣碼</label>
      <input id="coupon" value={code} onChange={e => setCode(e.target.value)} />
      <button disabled={code.trim() === ''}>套用</button>
      <p role="status">{message}</p>
    </form>
  );
}`;

const COUPON_MAIN = code`
import { createRoot } from 'react-dom/client';
import { CouponForm } from './CouponForm';

createRoot(document.getElementById('root')!).render(
  <CouponForm onApply={discount => console.log('折抵 ' + discount + ' 元')} />
);`;

const COUPON_TEST = code`
import { describe, expect, it, vi } from 'vitest';
import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { CouponForm } from './CouponForm';

describe('CouponForm', () => {
  it('還沒輸入折扣碼時，不能按「套用」', () => {
    render(<CouponForm onApply={vi.fn()} />);
    expect(screen.getByRole('button', { name: '套用' })).toBeDisabled();
  });

  it('輸入有效的折扣碼並套用：顯示折抵的金額', async () => {
    const user = userEvent.setup();
    const onApply = vi.fn();
    render(<CouponForm onApply={onApply} />);
    await user.type(screen.getByLabelText('折扣碼'), 'island50');
    await user.click(screen.getByRole('button', { name: '套用' }));
    expect(screen.getByRole('status')).toHaveTextContent('已折抵 50 元');
    expect(onApply).toHaveBeenCalledWith(50);
  });

  it('無效的折扣碼：說明原因，不折抵', async () => {
    const user = userEvent.setup();
    const onApply = vi.fn();
    render(<CouponForm onApply={onApply} />);
    await user.type(screen.getByLabelText('折扣碼'), 'free');
    await user.click(screen.getByRole('button', { name: '套用' }));
    expect(screen.getByRole('status')).toHaveTextContent('找不到這個折扣碼');
    expect(onApply).not.toHaveBeenCalled();
  });
});`;

const COUPON_CSS = [
  'body { margin: 0; padding: 12px; font-family: system-ui, sans-serif; line-height: 1.5; }',
  'label { display: block; }',
  'input { margin: 4px 8px 4px 0; padding: 4px; }',
].join('\n');

// ---- example 4: by class, or by role and text ---------------------------------------------------------------------

const OLD_PAGER = code`
import { useState } from 'react';

export function OldPager({ pages }: { pages: number }) {
  const [page, setPage] = useState(1);
  return (
    <div className="pager">
      <button className="prev" disabled={page === 1} onClick={() => setPage(page - 1)}>上一頁</button>
      <span className="label">第 {page} 頁，共 {pages} 頁</span>
      <button className="next" disabled={page === pages} onClick={() => setPage(page + 1)}>下一頁</button>
    </div>
  );
}`;

const NEW_PAGER = code`
import { useState } from 'react';

export function NewPager({ pages }: { pages: number }) {
  const [page, setPage] = useState(1);
  return (
    <nav className="pagination" aria-label="分頁">
      <button className="pagination__btn" disabled={page === 1} onClick={() => setPage(page - 1)}>上一頁</button>
      <p className="pagination__status">第 {page} 頁，共 {pages} 頁</p>
      <button className="pagination__btn pagination__btn--next" disabled={page === pages} onClick={() => setPage(page + 1)}>下一頁</button>
    </nav>
  );
}`;

const BY_CLASS_TEST = code`
import { expect, it } from 'vitest';
import { render } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { OldPager } from './OldPager';
import { NewPager } from './NewPager';

for (const Pager of [OldPager, NewPager]) {
  it('依 class 找元素：' + Pager.name, async () => {
    const { container } = render(<Pager pages={3} />);
    await userEvent.setup().click(container.querySelector('.next')!);
    expect(container.querySelector('.label')).toHaveTextContent('第 2 頁，共 3 頁');
  });
}`;

const BY_ROLE_TEST = code`
import { expect, it } from 'vitest';
import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { OldPager } from './OldPager';
import { NewPager } from './NewPager';

for (const Pager of [OldPager, NewPager]) {
  it('依角色與文字找元素：' + Pager.name, async () => {
    render(<Pager pages={3} />);
    await userEvent.setup().click(screen.getByRole('button', { name: '下一頁' }));
    expect(screen.getByText('第 2 頁，共 3 頁')).toBeInTheDocument();
    expect(screen.getByRole('button', { name: '上一頁' })).toBeEnabled();
  });
}`;

// ---- example 5: test doubles ----------------------------------------------------------------------------------------

const REVIEWS_API = code`
export interface Review {
  id: number;
  reader: string;
  text: string;
}

// 向伺服器要一本書的書評；回應不成功時丟出錯誤
export async function fetchReviews(bookId: number): Promise<Review[]> {
  const response = await fetch('/api/books/' + bookId + '/reviews');
  if (!response.ok) throw new Error('HTTP ' + response.status);
  return response.json();
}`;

const REVIEWS = code`
import { useState } from 'react';
import { fetchReviews, type Review } from './reviews';

interface ReviewsProps {
  bookId: number;
  // 取得書評的函式；沒有傳時向伺服器要
  load?: (bookId: number) => Promise<Review[]>;
}

export function Reviews({ bookId, load = fetchReviews }: ReviewsProps) {
  const [reviews, setReviews] = useState<Review[]>([]);
  const [error, setError] = useState('');

  async function show() {
    try {
      setReviews(await load(bookId));
    } catch {
      setError('無法載入書評');
    }
  }

  return (
    <section>
      <button type="button" onClick={show}>顯示書評</button>
      <ul>{reviews.map(r => <li key={r.id}>{r.reader}：{r.text}</li>)}</ul>
      <p role="alert">{error}</p>
    </section>
  );
}`;

const REVIEWS_TEST = code`
import { describe, expect, it, vi } from 'vitest';
import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { Reviews } from './Reviews';

describe('Reviews', () => {
  it('交一個替身當 load：畫出替身給的書評', async () => {
    const load = vi.fn().mockResolvedValue([{ id: 9, reader: '測試用讀者', text: '這則書評來自替身。' }]);
    render(<Reviews bookId={7} load={load} />);
    await userEvent.setup().click(screen.getByRole('button', { name: '顯示書評' }));
    expect(await screen.findByText('測試用讀者：這則書評來自替身。')).toBeInTheDocument();
    expect(load).toHaveBeenCalledWith(7);
  });

  it('不傳 load：由模擬伺服器回答兩則書評', async () => {
    render(<Reviews bookId={7} />);
    await userEvent.setup().click(screen.getByRole('button', { name: '顯示書評' }));
    expect(await screen.findAllByRole('listitem')).toHaveLength(2);
  });

  it('伺服器回 500：顯示無法載入', async () => {
    render(<Reviews bookId={8} />);
    await userEvent.setup().click(screen.getByRole('button', { name: '顯示書評' }));
    expect(await screen.findByText('無法載入書評')).toHaveAttribute('role', 'alert');
  });
});`;

const REVIEWS_SETUP = {
  api: [
    { path: '/api/books/7/reviews', body: [{ id: 1, reader: '小帆', text: '讀完想去看海。' }, { id: 2, reader: '阿潮', text: '適合在渡輪上讀。' }] },
    { path: '/api/books/8/reviews', status: 500, body: { error: '伺服器忙碌中' } },
  ],
};

const examples: WebExample[] = [
  {
    id: 'fe12-ex-shipping', title: '第一個測試頁面：三個測試抓到一個錯',
    description: 'shipping.ts 的 `shippingFee` 依小計算運費，shipping.test.ts 是它的測試檔，裡面有三個測試。這一頁沒有畫面：測試的結果列在預覽旁的「測試結果」面板。',
    files: { html: '', modules: { 'shipping.ts': SHIPPING, 'shipping.test.ts': SHIPPING_TEST } },
    observe: [
      { check: 'tests', pass: true, name: '未滿 1000 元', label: '「未滿 1000 元，運費 60 元」通過' },
      { check: 'tests', pass: true, name: '超過 1000 元', label: '「超過 1000 元，免運費」也通過：有錯的程式在這兩個數字上剛好算對' },
      { check: 'tests', pass: false, name: '剛好 1000 元', label: '「剛好 1000 元，也免運費」失敗：它抓到了 `>` 應該是 `>=` 的錯' },
      { check: 'types', clean: true, label: 'shipping.ts 與 shipping.test.ts 都沒有型別錯誤' },
      { check: 'types', rejects: "import { expect } from 'vitest';\nexpect([1, 2]).toHaveProperty('length');", code: 2339, label: '教學子集沒有的比對方法（例如 `toHaveProperty`）在這些頁面上是型別錯誤（TS2339）' },
    ],
  },
  {
    id: 'fe12-ex-unit', title: '替兩個純函式寫單元測試',
    description: 'order.ts 的 `addLine` 把一本書加進購物車並回傳新的陣列，`parseQuantity` 把欄位裡的文字變成 1 到 99 的數量。order.test.ts 用兩個 `describe` 分組，每個 `it` 檢查一個行為。',
    files: { html: '', modules: { 'order.ts': ORDER, 'order.test.ts': ORDER_TEST } },
    observe: [
      { check: 'tests', pass: true, min: 6, label: '六個測試全部通過' },
      { check: 'tests', pass: true, name: 'addLine >', min: 3, label: '面板上的名稱是「群組 > 測試」：`addLine` 這一組有三個測試，都通過' },
      { check: 'tests', pass: true, name: '上下限', label: '邊界情況「上下限 1 與 99 都可以」通過' },
      { check: 'types', clean: true, label: '兩個模組都沒有型別錯誤' },
    ],
  },
  {
    id: 'fe12-ex-coupon', title: '替折扣碼表單寫元件測試',
    description: '`CouponForm` 是一個受控的折扣碼表單：沒輸入時「套用」停用，套用有效的折扣碼時呼叫 `onApply` 並顯示折抵的金額。CouponForm.test.tsx 用 `render`、`screen` 與 user-event 測它；main.tsx 也把它畫在預覽裡。',
    files: { html: ROOT_PAGE, css: COUPON_CSS, modules: { 'CouponForm.tsx': COUPON, 'main.tsx': COUPON_MAIN, 'CouponForm.test.tsx': COUPON_TEST } },
    observe: [
      { check: 'tests', pass: true, min: 3, label: '三個元件測試全部通過' },
      { check: 'tests', pass: true, name: '無效的折扣碼', label: '「無效的折扣碼：說明原因，不折抵」通過：`onApply` 沒有被呼叫' },
      { do: 'input', selector: '#coupon', value: 'sea100' },
      { do: 'click', selector: 'form button' },
      { check: 'text', selector: '[role="status"]', text: '已折抵 100 元', label: '測試結束後，預覽裡的表單照常可以操作：輸入 sea100 並套用，顯示「已折抵 100 元」' },
      { check: 'console', lines: ['折抵 100 元'], match: 'equals', label: '主控台只有 main.tsx 印出的「折抵 100 元」：測試裡的 `onApply` 是 `vi.fn()` 做的替身，什麼都沒印' },
      { check: 'types', clean: true, label: '三個模組都沒有型別錯誤' },
    ],
  },
  {
    id: 'fe12-ex-pager', title: '改版之後：依 class 與依角色的測試',
    description: '`OldPager` 是改版前的分頁元件，`NewPager` 是改版後的：外層換成 `nav`、頁碼換成段落、class 全部改名，行為完全相同。by-class.test.tsx 依 class 找元素，by-role.test.tsx 依角色與文字找元素，兩個測試檔都測兩個版本。',
    files: { html: '', modules: { 'OldPager.tsx': OLD_PAGER, 'NewPager.tsx': NEW_PAGER, 'by-class.test.tsx': BY_CLASS_TEST, 'by-role.test.tsx': BY_ROLE_TEST } },
    observe: [
      { check: 'tests', pass: true, name: '依 class 找元素：OldPager', label: '依 class 找元素的測試，在改版前的 `OldPager` 上通過' },
      { check: 'tests', pass: false, name: '依 class 找元素：NewPager', label: '同一個測試在改版後的 `NewPager` 上失敗，雖然行為沒有變' },
      { check: 'tests', pass: true, name: '依角色與文字找元素', min: 2, label: '依角色與文字找元素的測試，在兩個版本上都通過' },
      { check: 'types', clean: true, label: '四個模組都沒有型別錯誤' },
    ],
  },
  {
    id: 'fe12-ex-reviews', title: '測試替身與模擬伺服器',
    description: '`Reviews` 按下「顯示書評」時呼叫 `load(bookId)`；`load` 是一個 prop，沒有傳時用 reviews.ts 向伺服器要資料的 `fetchReviews`。這一頁的模擬伺服器有第 7 本書的兩則書評，第 8 本書則回應 500。',
    files: { html: '', modules: { 'reviews.ts': REVIEWS_API, 'Reviews.tsx': REVIEWS, 'Reviews.test.tsx': REVIEWS_TEST } },
    setup: REVIEWS_SETUP,
    observe: [
      { check: 'tests', pass: true, min: 3, label: '三個測試全部通過' },
      { check: 'request', path: '/api/books/7/reviews', count: 1, label: '整頁只送出一次 `/api/books/7/reviews` 的請求：第一個測試的書評來自替身，沒有連到伺服器' },
      { check: 'request', path: '/api/books/8/reviews', count: 1, label: '第三個測試向 `/api/books/8/reviews` 送出請求，模擬伺服器回應 500' },
      { check: 'types', clean: true, label: '三個模組都沒有型別錯誤' },
    ],
  },
];

// ---- exercise 1: unit tests for cartTotal ------------------------------------------------------------------------

const CART = code`
export interface CartLine {
  title: string;
  price: number;
  quantity: number;
}

// 購物車的合計：每一列的價格乘上數量，再加起來；空的購物車是 0
export function cartTotal(lines: CartLine[]): number {
  let total = 0;
  for (const line of lines) {
    total += line.price * line.quantity;
  }
  return total;
}`;
const CART_NO_QUANTITY = swap(CART, 'total += line.price * line.quantity;', 'total += line.price;');
const CART_EMPTY_BUG = code`
export interface CartLine {
  title: string;
  price: number;
  quantity: number;
}

// 購物車的合計：每一列的價格乘上數量，再加起來；空的購物車是 0
export function cartTotal(lines: CartLine[]): number {
  return lines.map(line => line.price * line.quantity).reduce((sum, n) => sum + n);
}`;

const cartTests = (...body: string[]) => [
  "import { describe, expect, it } from 'vitest';",
  "import { cartTotal, type CartLine } from './cart';",
  '',
  "describe('cartTotal', () => {",
  ...body,
  '});',
].join('\n');
const CART_STARTER = cartTests(
  "  it('一列：價格乘上數量', () => {",
  '    // 準備：一列「潮汐的故事」，320 元，買 2 本',
  '    // 執行：用 cartTotal 算出合計',
  '    // 斷言：合計是 640',
  '  });',
);
const ONE_LINE = [
  "  it('一列：價格乘上數量', () => {",
  "    const lines: CartLine[] = [{ title: '潮汐的故事', price: 320, quantity: 2 }];",
  '    expect(cartTotal(lines)).toBe(640);',
  '  });',
];
const TWO_LINES = [
  "  it('好幾列：每一列的小計加起來', () => {",
  '    const lines: CartLine[] = [',
  "      { title: '潮汐的故事', price: 320, quantity: 2 },",
  "      { title: '海鳥觀察手冊', price: 280, quantity: 1 },",
  '    ];',
  '    expect(cartTotal(lines)).toBe(920);',
  '  });',
];
const EMPTY_CART = [
  "  it('空的購物車，合計是 0', () => {",
  '    expect(cartTotal([])).toBe(0);',
  '  });',
];
const CART_SOLUTION = cartTests(...ONE_LINE, '', ...TWO_LINES, '', ...EMPTY_CART);
const CART_ONLY_SINGLES = cartTests(
  "  it('一本書', () => {",
  "    expect(cartTotal([{ title: '潮汐的故事', price: 320, quantity: 1 }])).toBe(320);",
  '  });',
  '',
  "  it('兩本不同的書', () => {",
  "    expect(cartTotal([{ title: '潮汐的故事', price: 320, quantity: 1 }, { title: '海鳥觀察手冊', price: 280, quantity: 1 }])).toBe(600);",
  '  });',
  '',
  ...EMPTY_CART,
);
const CART_NO_EMPTY = cartTests(
  ...ONE_LINE,
  '',
  ...TWO_LINES,
  '',
  "  it('同一本書買 3 本', () => {",
  "    expect(cartTotal([{ title: '海鳥觀察手冊', price: 280, quantity: 3 }])).toBe(840);",
  '  });',
);

// ---- exercise 2: a component test for BookCard ------------------------------------------------------------------

const BOOK_CARD = code`
export interface Book {
  id: number;
  title: string;
  price: number;
  stock: number;
}

export function BookCard({ book, onAdd }: { book: Book; onAdd: (id: number) => void }) {
  return (
    <div className="book-card">
      <h3>{book.title}</h3>
      <p className="price">NT$ {book.price}</p>
      <button type="button" className="add-btn" disabled={book.stock === 0} onClick={() => onAdd(book.id)}>
        加入購物車
      </button>
    </div>
  );
}`;
const BOOK_CARD_ICON = swap(BOOK_CARD, '        加入購物車\n', '        <span aria-hidden="true">＋</span>\n');
const BOOK_CARD_INVERTED = swap(BOOK_CARD, 'disabled={book.stock === 0}', 'disabled={book.stock > 0}');
const BOOK_CARD_PRICE = swap(BOOK_CARD, 'onAdd(book.id)', 'onAdd(book.price)');
const BOOK_CARD_RESTYLED = [
  ['<div className="book-card">', '<article className="card">'],
  ['</div>', '</article>'],
  ['<h3>', '<h3 className="card__title">'],
  ['className="price"', 'className="card__price"'],
  ['className="add-btn"', 'className="btn btn--primary"'],
].reduce((text, [from, to]) => swap(text, from, to), BOOK_CARD);

const cardTests = (...body: string[]) => [
  "import { describe, expect, it, vi } from 'vitest';",
  "import { render, screen } from '@testing-library/react';",
  "import userEvent from '@testing-library/user-event';",
  "import { BookCard, type Book } from './BookCard';",
  '',
  "const tide: Book = { id: 7, title: '潮汐的故事', price: 320, stock: 3 };",
  '',
  "describe('BookCard', () => {",
  ...body,
  '});',
].join('\n');
const SHOWS_TITLE = [
  "  it('顯示書名與價格', () => {",
  '    render(<BookCard book={tide} onAdd={vi.fn()} />);',
  "    expect(screen.getByRole('heading', { name: '潮汐的故事' })).toBeInTheDocument();",
  "    expect(screen.getByText('NT$ 320')).toBeInTheDocument();",
  '  });',
];
const CARD_STARTER = cardTests(
  "  it('顯示書名與價格', () => {",
  '    render(<BookCard book={tide} onAdd={vi.fn()} />);',
  '    // 用 screen 的查詢找到書名與價格，再寫下 expect',
  '  });',
);
const clickTest = (...body: string[]) => [
  "  it('按「加入購物車」：以這本書的 id 呼叫 onAdd', async () => {",
  '    const user = userEvent.setup();',
  '    const onAdd = vi.fn();',
  ...body,
  '  });',
];
const CARD_SOLUTION = cardTests(
  ...SHOWS_TITLE,
  '',
  ...clickTest(
    '    render(<BookCard book={tide} onAdd={onAdd} />);',
    "    await user.click(screen.getByRole('button', { name: '加入購物車' }));",
    '    expect(onAdd).toHaveBeenCalledWith(7);',
  ),
);
const CARD_BY_CLASS = cardTests(
  ...SHOWS_TITLE,
  '',
  ...clickTest(
    '    const { container } = render(<BookCard book={tide} onAdd={onAdd} />);',
    "    await user.click(container.querySelector('.add-btn')!);",
    '    expect(onAdd).toHaveBeenCalledWith(7);',
  ),
);
const CARD_NOT_ASSERTED = cardTests(
  ...SHOWS_TITLE,
  '',
  ...clickTest(
    '    render(<BookCard book={tide} onAdd={onAdd} />);',
    "    await user.click(screen.getByRole('button', { name: '加入購物車' }));",
  ),
);

// ---- exercise 3: rewrite a brittle test ---------------------------------------------------------------------------

const BUY_BOX_NEW = code`
import { useState } from 'react';

export function BuyBox({ title, onAdd }: { title: string; onAdd: (quantity: number) => void }) {
  const [quantity, setQuantity] = useState(1);
  return (
    <section className="purchase">
      <h2 className="purchase__title">{title}</h2>
      <div className="stepper">
        <button type="button" className="stepper__btn" aria-label="減少一本" disabled={quantity === 1} onClick={() => setQuantity(quantity - 1)}>−</button>
        <output className="stepper__value">{quantity} 本</output>
        <button type="button" className="stepper__btn" aria-label="增加一本" onClick={() => setQuantity(quantity + 1)}>＋</button>
      </div>
      <button type="button" className="purchase__submit" onClick={() => onAdd(quantity)}>加入購物車</button>
    </section>
  );
}`;
const BUY_BOX_OLD = code`
import { useState } from 'react';

export function BuyBox({ title, onAdd }: { title: string; onAdd: (quantity: number) => void }) {
  const [quantity, setQuantity] = useState(1);
  return (
    <div className="buy-box">
      <h3 className="buy-title">{title}</h3>
      <button type="button" className="btn-minus" disabled={quantity === 1} onClick={() => setQuantity(quantity - 1)}>減少一本</button>
      <span className="qty">{quantity} 本</span>
      <button type="button" className="btn-plus" onClick={() => setQuantity(quantity + 1)}>增加一本</button>
      <button type="button" className="btn-add" onClick={() => onAdd(quantity)}>加入購物車</button>
    </div>
  );
}`;
const BUY_BOX_NO_QUANTITY = swap(BUY_BOX_NEW, 'onClick={() => onAdd(quantity)}', 'onClick={() => onAdd(1)}');
const BUY_BOX_MINUS_ENABLED = swap(BUY_BOX_NEW, ' disabled={quantity === 1}', '');

const buyTests = (rtl: string, twoCopies: string[], minusDisabled: string[]) => [
  "import { describe, expect, it, vi } from 'vitest';",
  `import { ${rtl} } from '@testing-library/react';`,
  "import userEvent from '@testing-library/user-event';",
  "import { BuyBox } from './BuyBox';",
  '',
  "describe('BuyBox', () => {",
  "  it('買兩本：加入購物車時帶著數量 2', async () => {",
  '    const user = userEvent.setup();',
  '    const onAdd = vi.fn();',
  ...twoCopies,
  '  });',
  '',
  "  it('數量是 1 時，不能再減少', () => {",
  ...minusDisabled,
  '  });',
  '});',
].join('\n');
const BUY_STARTER = buyTests('render', [
  '    const { container } = render(<BuyBox title="潮汐的故事" onAdd={onAdd} />);',
  "    await user.click(container.querySelector('.btn-plus')!);",
  "    expect(container.querySelector('.qty')).toHaveTextContent('2 本');",
  "    await user.click(container.querySelector('.btn-add')!);",
  '    expect(onAdd).toHaveBeenCalledWith(2);',
], [
  '    const { container } = render(<BuyBox title="潮汐的故事" onAdd={vi.fn()} />);',
  "    expect(container.querySelector('.btn-minus')).toBeDisabled();",
]);
const BUY_SOLUTION = buyTests('render, screen', [
  '    render(<BuyBox title="潮汐的故事" onAdd={onAdd} />);',
  "    await user.click(screen.getByRole('button', { name: '增加一本' }));",
  "    expect(screen.getByText('2 本')).toBeInTheDocument();",
  "    await user.click(screen.getByRole('button', { name: '加入購物車' }));",
  '    expect(onAdd).toHaveBeenCalledWith(2);',
], [
  '    render(<BuyBox title="潮汐的故事" onAdd={vi.fn()} />);',
  "    expect(screen.getByRole('button', { name: '減少一本' })).toBeDisabled();",
]);
const BUY_NEW_CLASSES = buyTests('render', [
  '    const { container } = render(<BuyBox title="潮汐的故事" onAdd={onAdd} />);',
  "    await user.click(container.querySelectorAll('.stepper__btn')[1]);",
  "    expect(container.querySelector('.stepper__value')).toHaveTextContent('2 本');",
  "    await user.click(container.querySelector('.purchase__submit')!);",
  '    expect(onAdd).toHaveBeenCalledWith(2);',
], [
  '    const { container } = render(<BuyBox title="潮汐的故事" onAdd={vi.fn()} />);',
  "    expect(container.querySelector('.stepper__btn')).toBeDisabled();",
]);
const BUY_CALLED_ONLY = swap(BUY_SOLUTION, 'expect(onAdd).toHaveBeenCalledWith(2);', 'expect(onAdd).toHaveBeenCalled();');

// ---- exercise 4: worthTesting(scenario) against a fixed test file --------------------------------------------------

const SCENARIO = code`
// 一個想寫的測試：它要檢查的是什麼
export interface Scenario {
  title: string;
  // 測試看的是：看得到的行為、實作細節，還是框架自己的工作
  looksAt: 'behaviour' | 'detail' | 'framework';
  // 這裡以前出過 bug
  brokeBefore: boolean;
  // 空的、零、上下限這類邊界情況
  edgeCase: boolean;
  // 使用者或其他程式依賴這個結果
  reliedOn: boolean;
}

// 前兩種不寫，中間三種要寫，最後一種先不寫
export type Verdict = 'skip-framework' | 'skip-detail' | 'regression' | 'edge-case' | 'behaviour' | 'not-now';`;

const worthTests = (cases: [string, string, string][]) => [
  "import { describe, expect, it } from 'vitest';",
  "import type { Scenario } from './scenario';",
  "import { worthTesting } from './worth';",
  '',
  "const plain: Scenario = { title: '', looksAt: 'behaviour', brokeBefore: false, edgeCase: false, reliedOn: false };",
  '',
  "describe('worthTesting', () => {",
  ...cases.flatMap(([title, fields, verdict], i) => [
    ...(i > 0 ? [''] : []),
    `  it('${title}', () => {`,
    `    expect(worthTesting({ ...plain, title: '${title}'${fields ? ', ' + fields : ''} })).toBe('${verdict}');`,
    '  });',
  ]),
  '});',
].join('\n');
const WORTH_TEST = worthTests([
  ['React 在 state 改變後重新渲染', "looksAt: 'framework', reliedOn: true", 'skip-framework'],
  ['購物車元件內部的 state 陣列，這裡以前出過 bug', "looksAt: 'detail', brokeBefore: true", 'skip-detail'],
  ['折扣碼曾經被套用兩次', 'brokeBefore: true, reliedOn: true', 'regression'],
  ['空的購物車，合計是 0', 'edgeCase: true, reliedOn: true', 'edge-case'],
  ['按「加入購物車」會呼叫 onAdd', 'reliedOn: true', 'behaviour'],
  ['沒有人依賴、也沒出過問題的提示文字', '', 'not-now'],
]);
const WORTH_TEST_OTHER = worthTests([
  ['結帳按鈕的 class 是 btn-primary', "looksAt: 'detail', reliedOn: true", 'skip-detail'],
  ['useState 記住上一次的值，這裡以前出過 bug', "looksAt: 'framework', brokeBefore: true", 'skip-framework'],
  ['數量曾經可以輸入 100，這也是上限', 'brokeBefore: true, edgeCase: true, reliedOn: true', 'regression'],
  ['搜尋關鍵字是空白', 'edgeCase: true', 'edge-case'],
  ['圖示按鈕的無障礙名稱', 'reliedOn: true', 'behaviour'],
  ['除錯用的版本號文字', '', 'not-now'],
  ['分頁元件的 div 換成 nav', "looksAt: 'detail'", 'skip-detail'],
]);
const worthModule = (...body: string[]) => [
  "import type { Scenario, Verdict } from './scenario';",
  '',
  'export function worthTesting(s: Scenario): Verdict {',
  '  // 由上往下，第一條符合的規則就是答案',
  ...body,
  '}',
].join('\n');
const WORTH_STARTER = worthModule(
  "  if (s.looksAt === 'framework') return 'skip-framework';",
  "  return 'behaviour';",
);
const WORTH_SOLUTION = worthModule(
  "  if (s.looksAt === 'framework') return 'skip-framework';",
  "  if (s.looksAt === 'detail') return 'skip-detail';",
  "  if (s.brokeBefore) return 'regression';",
  "  if (s.edgeCase) return 'edge-case';",
  "  if (s.reliedOn) return 'behaviour';",
  "  return 'not-now';",
);
const WORTH_BUG_FIRST = worthModule(
  "  if (s.looksAt === 'framework') return 'skip-framework';",
  "  if (s.brokeBefore) return 'regression';",
  "  if (s.looksAt === 'detail') return 'skip-detail';",
  "  if (s.edgeCase) return 'edge-case';",
  "  if (s.reliedOn) return 'behaviour';",
  "  return 'not-now';",
);
const WORTH_NO_FALLBACK = worthModule(
  "  if (s.looksAt === 'framework') return 'skip-framework';",
  "  if (s.looksAt === 'detail') return 'skip-detail';",
  "  if (s.brokeBefore) return 'regression';",
  "  if (s.edgeCase) return 'edge-case';",
  "  return 'behaviour';",
);
const WORTH_PROBE_SCENARIO = "{ title: '首頁的標題', looksAt: 'behaviour', brokeBefore: false, edgeCase: false, reliedOn: true }";

const testFile = (name: string, text: string): WebFilesPart => ({ modules: { [name]: text } });

const exercises: WebExercise[] = [
  {
    id: 'fe12-x-cart-total', title: '替 cartTotal 寫單元測試',
    statement: 'cart.ts 不能改，只改 cart.test.ts。cart.ts 的 `cartTotal(lines)` 計算購物車的合計：每一列的 `price` 乘上 `quantity`，再全部加起來；空的購物車（空陣列）合計是 0。請在 `describe(\'cartTotal\', …)` 裡寫至少三個測試，每個測試檢查一件事，其中一個測試的名稱含「空的購物車」，確認空陣列的合計是 0。檢查會先在正確的 `cartTotal` 上執行你的測試，它們都要通過；再換上兩個有錯的版本，一個忘了乘上數量，一個遇到空的購物車就出錯，你的測試在這兩個版本上都要失敗。',
    hints: [
      '先照起始內容的註解完成第一個測試：準備一個陣列，呼叫 `cartTotal`，用 `expect(…).toBe(…)` 斷言合計。',
      '「忘了乘上數量」的版本，在每一列都只買一本時算得完全正確：至少要有一個測試的某一列買了不只一本。',
      '`expect(cartTotal([{ title: \'潮汐的故事\', price: 320, quantity: 2 }])).toBe(640);`，再加一個好幾列的測試，以及 `it(\'空的購物車，合計是 0\', () => { expect(cartTotal([])).toBe(0); });`。',
    ],
    explanation: '三個測試各管一件事：一列的價格乘上數量、好幾列的小計加起來、空的購物車是 0。只有在測試資料真的會讓錯誤現形時，測試才抓得到錯：數量都是 1 時，「忘了乘上數量」的版本算出一樣的合計，所以至少要有一列買了 2 本以上；空陣列是另一個邊界，有錯的版本在那裡出錯，正確的版本回傳 0。先想「這個函式可能怎麼錯」，再挑能讓那種錯露出來的輸入，是寫單元測試的基本功。資料寫在 `const lines: CartLine[] = …` 裡、或直接寫在 `cartTotal(…)` 的括號裡都可以；多寫幾個測試、用別的書和數量也都正確。',
    fixed: { html: '', modules: { 'cart.ts': CART } },
    starter: testFile('cart.test.ts', CART_STARTER),
    solution: testFile('cart.test.ts', CART_SOLUTION),
    steps: [
      { check: 'types', clean: true, label: '所有模組都沒有型別錯誤' },
      { check: 'tests', pass: true, min: 3, label: '至少三個測試，在正確的 `cartTotal` 上全部通過' },
      { check: 'tests', pass: true, name: '空的購物車', label: '有一個名稱含「空的購物車」的測試，而且通過' },
    ],
    variants: [
      { title: 'cartTotal 忘了乘上數量', fixed: { modules: { 'cart.ts': CART_NO_QUANTITY } }, steps: [{ check: 'tests', pass: false, label: '你的測試抓得到「忘了乘上數量」這個錯誤' }] },
      { title: 'cartTotal 遇到空的購物車就出錯', fixed: { modules: { 'cart.ts': CART_EMPTY_BUG } }, steps: [{ check: 'tests', pass: false, label: '你的測試抓得到「空的購物車出錯」這個錯誤' }] },
    ],
    mistakes: [
      {
        files: testFile('cart.test.ts', CART_ONLY_SINGLES),
        why: '三個測試都通過，可是每一列都只買一本：「忘了乘上數量」的版本把價格直接加起來，在這些資料上算出一模一樣的合計，測試照樣通過。測試資料要能讓錯誤露出來，至少一列要買 2 本以上。',
      },
      {
        files: testFile('cart.test.ts', CART_NO_EMPTY),
        why: '數量的情況都測到了，卻沒有測空的購物車。「遇到空的購物車就出錯」的版本在有書時完全正確，只在空陣列時出錯：邊界情況要自己寫成測試，它才會被檢查。',
      },
    ],
  },
  {
    id: 'fe12-x-bookcard', title: '替 BookCard 寫元件測試',
    statement: 'BookCard.tsx 不能改，只改 BookCard.test.tsx。`BookCard` 畫出一本書的書名（`h3`）、價格（例如「NT$ 320」）和「加入購物車」按鈕；按下按鈕時呼叫 `onAdd(book.id)`，庫存是 0 時按鈕停用。請在 `describe(\'BookCard\', …)` 裡寫兩個測試，都用起始內容裡庫存 3 本的 `tide`：第一個「顯示書名與價格」，用 `screen` 的查詢確認書名與價格出現；第二個的名稱含「加入購物車」，用 `vi.fn()` 當 `onAdd`，以角色與名稱找到按鈕、用 user-event 點擊，斷言 `onAdd` 收到這本書的 id 7。檢查還會換上四個版本：按鈕只剩圖示、沒有無障礙名稱；庫存的條件寫反了，有庫存時按鈕反而停用；按鈕交給 `onAdd` 的是價格而不是 id，這三個版本上你的測試要失敗；第四個只改了標籤與 class，行為相同，你的測試要照樣通過。',
    hints: [
      '書名是一個標題：`screen.getByRole(\'heading\', { name: \'潮汐的故事\' })`；價格是一段文字：`screen.getByText(\'NT$ 320\')`。找到之後用 `toBeInTheDocument()` 斷言。',
      '`const onAdd = vi.fn();` 交給 `<BookCard book={tide} onAdd={onAdd} />`；點擊要 `await`，所以這個 `it` 的函式要標上 `async`。',
      '`await user.click(screen.getByRole(\'button\', { name: \'加入購物車\' }));` 之後寫 `expect(onAdd).toHaveBeenCalledWith(7);`。',
    ],
    explanation: '以角色與名稱找按鈕，正是使用者（和螢幕閱讀器）找到它的方式：按鈕只剩圖示、失去名稱時，`getByRole` 找不到它，測試失敗，替無障礙守住了一道關；只改標籤與 class 時，角色與名稱都沒變，測試照樣通過。`vi.fn()` 是測試替身：它不做事，只記下被呼叫時收到的引數，`toHaveBeenCalledWith(7)` 確認點擊真的交出了這本書的 id。庫存條件寫反時，按鈕是停用的，點擊什麼也不發生，只有斷言了 `onAdd` 的測試才發現；按鈕交出價格時，id 與價格都是 `number`，編譯器分不出來，只寫 `toHaveBeenCalled()` 的測試也會放過它，要 `toHaveBeenCalledWith(7)` 才抓得到。用 `getByText(\'加入購物車\')` 找按鈕、或用 `toHaveTextContent` 檢查價格，也都正確。',
    fixed: { html: '', modules: { 'BookCard.tsx': BOOK_CARD } },
    starter: testFile('BookCard.test.tsx', CARD_STARTER),
    solution: testFile('BookCard.test.tsx', CARD_SOLUTION),
    steps: [
      { check: 'types', clean: true, label: '所有模組都沒有型別錯誤' },
      { check: 'tests', pass: true, min: 2, label: '至少兩個測試，在 `BookCard` 上全部通過' },
      { check: 'tests', pass: true, name: '加入購物車', label: '有一個名稱含「加入購物車」的測試，而且通過' },
    ],
    variants: [
      { title: '按鈕只剩圖示，沒有無障礙名稱', fixed: { modules: { 'BookCard.tsx': BOOK_CARD_ICON } }, steps: [{ check: 'tests', pass: false, label: '你的測試抓得到「按鈕沒有名稱」' }] },
      { title: '庫存的條件寫反了', fixed: { modules: { 'BookCard.tsx': BOOK_CARD_INVERTED } }, steps: [{ check: 'tests', pass: false, label: '你的測試抓得到「有庫存時按鈕停用」' }] },
      { title: '交給 onAdd 的是價格', fixed: { modules: { 'BookCard.tsx': BOOK_CARD_PRICE } }, steps: [{ check: 'tests', pass: false, label: '你的測試抓得到「交出的是價格，不是 id」' }] },
      { title: '改版：只改了標籤與 class', fixed: { modules: { 'BookCard.tsx': BOOK_CARD_RESTYLED } }, steps: [{ check: 'tests', pass: true, min: 2, label: '行為沒變，你的測試照樣通過' }] },
    ],
    mistakes: [
      {
        files: testFile('BookCard.test.tsx', CARD_BY_CLASS),
        why: '用 `container.querySelector(\'.add-btn\')` 依 class 找按鈕：改版的書卡把 class 改名，行為完全沒變，測試卻失敗；反過來，按鈕只剩圖示、沒有名稱時，class 還在，測試照樣通過，沒能替使用者發現問題。改用 `screen.getByRole(\'button\', { name: \'加入購物車\' })`。',
      },
      {
        files: testFile('BookCard.test.tsx', CARD_NOT_ASSERTED),
        why: '點了按鈕，卻沒有斷言 `onAdd`：測試只要沒丟出錯誤就通過。庫存條件寫反時，按鈕是停用的，點擊什麼也沒發生，這個測試照樣通過。`vi.fn()` 做的替身要配上 `expect(onAdd).toHaveBeenCalledWith(7)`，才真的檢查了點擊的結果。',
      },
    ],
  },
  {
    id: 'fe12-x-buy-box', title: '修好改版後失敗的測試',
    statement: 'BuyBox.tsx 不能改，只改 BuyBox.test.tsx。設計師把購買區塊 `BuyBox` 改版了：外層換成 `section`、加減按鈕改成只有「−」「＋」圖示並以 `aria-label` 命名為「減少一本」「增加一本」、數量放進 `output`、class 全部改名；行為完全沒變：數量從 1 開始，「減少一本」在數量是 1 時停用，數量顯示為「N 本」，按「加入購物車」時呼叫 `onAdd(數量)`。原本的兩個測試依 class 找元素，現在全部失敗。請改用角色與名稱（或文字）查詢，保留兩個測試的名稱「買兩本：加入購物車時帶著數量 2」與「數量是 1 時，不能再減少」，讓它們在改版後的 `BuyBox` 上通過。檢查還會換上三個版本：改版前的 `BuyBox`（測試要照樣通過）；加入購物車時沒有帶數量、「減少一本」一直可以按（這兩個版本上測試要失敗）。',
    hints: [
      '按鈕用 `screen.getByRole(\'button\', { name: \'增加一本\' })` 找：`aria-label` 就是它的無障礙名稱，改版前的按鈕則以文字命名，兩種都找得到。',
      '數量用 `screen.getByText(\'2 本\')` 找；`render` 回傳的 `container` 就不需要了，記得從 `@testing-library/react` 匯入 `screen`。',
      '第二個測試：`render(<BuyBox title="潮汐的故事" onAdd={vi.fn()} />);` 之後 `expect(screen.getByRole(\'button\', { name: \'減少一本\' })).toBeDisabled();`。',
    ],
    explanation: '改版改的是標籤、class 與按鈕上的字，沒有改「這顆按鈕叫什麼」：圖示按鈕用 `aria-label` 命名為「增加一本」，改版前的按鈕以文字「增加一本」命名，`getByRole(\'button\', { name: \'增加一本\' })` 兩個版本都找得到。依 class 找元素的測試把自己綁在畫面的寫法上，只要寫法變了就失敗；以使用者角度查詢的測試只在使用者會感覺到的事改變時才失敗，例如加入購物車沒帶數量。保留原本的斷言（`toHaveBeenCalledWith(2)`、`toBeDisabled()`）很重要：重寫查詢不是為了讓測試變寬鬆。用 `getByText(\'加入購物車\')` 找送出的按鈕，或用 `toHaveTextContent` 檢查數量，也都正確。',
    fixed: { html: '', modules: { 'BuyBox.tsx': BUY_BOX_NEW } },
    starter: testFile('BuyBox.test.tsx', BUY_STARTER),
    solution: testFile('BuyBox.test.tsx', BUY_SOLUTION),
    steps: [
      { check: 'types', clean: true, label: '所有模組都沒有型別錯誤' },
      { check: 'tests', pass: true, min: 2, label: '至少兩個測試，在改版後的 `BuyBox` 上全部通過' },
      { check: 'tests', pass: true, name: '買兩本', label: '「買兩本：加入購物車時帶著數量 2」還在，而且通過' },
      { check: 'tests', pass: true, name: '不能再減少', label: '「數量是 1 時，不能再減少」還在，而且通過' },
    ],
    variants: [
      { title: '改版前的 BuyBox', fixed: { modules: { 'BuyBox.tsx': BUY_BOX_OLD } }, steps: [{ check: 'tests', pass: true, min: 2, label: '在改版前的 `BuyBox` 上也通過' }] },
      { title: '加入購物車時沒有帶數量', fixed: { modules: { 'BuyBox.tsx': BUY_BOX_NO_QUANTITY } }, steps: [{ check: 'tests', pass: false, label: '你的測試抓得到「沒有帶數量」' }] },
      { title: '「減少一本」一直可以按', fixed: { modules: { 'BuyBox.tsx': BUY_BOX_MINUS_ENABLED } }, steps: [{ check: 'tests', pass: false, label: '你的測試抓得到「減少一本沒有停用」' }] },
    ],
    mistakes: [
      {
        files: testFile('BuyBox.test.tsx', BUY_NEW_CLASSES),
        why: '把 class 換成改版後的新名字（`.stepper__btn`、`.purchase__submit`）：這次在新版上通過了，可是改版前的 `BuyBox` 上全部失敗，下一次改版又要重寫一遍；還用了「第二個 `.stepper__btn`」這種位置。要找的是使用者認得的東西：角色與名稱。',
      },
      {
        files: testFile('BuyBox.test.tsx', BUY_CALLED_ONLY),
        why: '查詢改對了，斷言卻放寬成 `toHaveBeenCalled()`：只確認有呼叫，不管帶了什麼。加入購物車時一律送出 1 本的版本也會通過。重寫測試時要保留原本檢查的內容：`toHaveBeenCalledWith(2)`。',
      },
    ],
  },
  {
    id: 'fe12-x-worth', title: '把規則表寫成 worthTesting',
    statement: 'scenario.ts 與 worth.test.ts 不能改，只改 worth.ts。scenario.ts 定義了 `Scenario`（一個想寫的測試：`looksAt` 是它看的東西，`brokeBefore`、`edgeCase`、`reliedOn` 三個布林值）與答案的型別 `Verdict`。請依這一課的規則表完成 `worthTesting(s)`，由上往下，第一條符合的就是答案：`looksAt` 是 `\'framework\'` 回答 `\'skip-framework\'`；`looksAt` 是 `\'detail\'` 回答 `\'skip-detail\'`；`brokeBefore` 回答 `\'regression\'`；`edgeCase` 回答 `\'edge-case\'`；`reliedOn` 回答 `\'behaviour\'`；都不符合回答 `\'not-now\'`。worth.test.ts 是寫好的測試，讀它就知道每一種情境該得到什麼。檢查會執行它（六個測試都要通過），還會換一份情境不同的測試檔再執行一次；`worthTesting` 的參數與回傳值要保留 `Scenario` 與 `Verdict` 型別。',
    hints: [
      '先看測試結果面板：哪幾個測試失敗了？每個失敗的訊息都寫著得到什麼、預期什麼。',
      '規則的順序很重要：「以前出過 bug」排在「實作細節」之後，所以一個看實作細節、以前又出過 bug 的情境，答案是 `\'skip-detail\'`。',
      '六行 `if`：`if (s.looksAt === \'detail\') return \'skip-detail\';`、`if (s.brokeBefore) return \'regression\';`、`if (s.edgeCase) return \'edge-case\';`、`if (s.reliedOn) return \'behaviour\';`，最後 `return \'not-now\';`。',
    ],
    explanation: '先排除不該寫的測試，再看值得寫的理由：框架的工作有框架自己的測試，實作細節在重構時一定會變；就算以前在內部的 state 出過 bug，回歸測試也要從看得到的行為寫，所以「實作細節」排在「以前出過 bug」前面。接著是回歸、邊界與有人依賴的行為；什麼都不符合的，先不寫。這一題的檢查本身就是一個測試檔：它把每條規則寫成一個有名字的測試，讀測試就知道函式該做什麼，這正是測試「記錄行為」的用處。用 `switch (s.looksAt)` 處理前兩條，或把條件寫成一連串的三元運算子，也都正確。',
    fixed: { html: '', modules: { 'scenario.ts': SCENARIO, 'worth.test.ts': WORTH_TEST } },
    starter: { modules: { 'worth.ts': WORTH_STARTER } },
    solution: { modules: { 'worth.ts': WORTH_SOLUTION } },
    steps: [
      { check: 'types', clean: true, label: '所有模組都沒有型別錯誤' },
      { check: 'tests', pass: true, min: 6, label: 'worth.test.ts 的六個測試全部通過' },
      { check: 'types', accepts: `import { worthTesting } from './worth';\nimport type { Verdict } from './scenario';\nconst v: Verdict = worthTesting(${WORTH_PROBE_SCENARIO});`, label: '`worthTesting` 的結果可以放進 `Verdict` 型別的變數' },
      { check: 'types', rejects: `import { worthTesting } from './worth';\nconst n: number = worthTesting(${WORTH_PROBE_SCENARIO});`, code: 2322, label: '把結果放進 `number` 變數，被編譯器擋下（TS2322）：回傳值不是 `any`' },
      { check: 'types', rejects: "import { worthTesting } from './worth';\nworthTesting({ title: '只寫了名稱' });", code: 2345, label: '只有 `title` 的物件交給 `worthTesting`，被編譯器擋下（TS2345）：參數是 `Scenario`' },
    ],
    variants: [
      { title: '另一份情境', fixed: { modules: { 'worth.test.ts': WORTH_TEST_OTHER } }, steps: [{ check: 'tests', pass: true, min: 7, label: '另一份測試檔的七個情境也都答對' }] },
    ],
    mistakes: [
      {
        files: { modules: { 'worth.ts': WORTH_BUG_FIRST } },
        why: '先看「以前出過 bug」，再看「實作細節」：內部的 state 以前出過 bug 的情境，就被判成要寫回歸測試。但測試內部的 state 正是重構時會壞、又抓不到使用者問題的寫法；回歸測試要從看得到的行為寫。規則表先排除不該寫的，順序不能換。',
      },
      {
        files: { modules: { 'worth.ts': WORTH_NO_FALLBACK } },
        why: '最後一律回答 `\'behaviour\'`，少了「有人依賴」這個條件：沒有人依賴、也沒出過問題的提示文字，也被當成非寫不可。規則表的最後一列是「其他：先不寫」，所以要先檢查 `reliedOn`，都不符合才回答 `\'not-now\'`。',
      },
    ],
  },
];

export const FE12: LessonContent = {
  lessonId: 'FE12',
  motivation: '島嶼書店的程式越寫越多，每改一個地方，就得把網站重新點一遍，確認沒有弄壞別的功能。這一課教你讓程式檢查程式：替純函式寫單元測試，以使用者看到的角色與名稱測試 React 元件，用測試替身換掉網路與注入的函式，並判斷哪些情境值得測試、哪些不值得。',
  sections: [
    {
      id: 'fe12-why', title: '為什麼要寫測試',
      blocks: [
        { type: 'p', text: 'FE07 完成了島嶼書店的表單：受控欄位、送出前的驗證、送出中與失敗的畫面。每改一次程式，你大概都會打開預覽，自己輸入、點擊、看主控台，確認一切正常。這種手動檢查很有用，但很慢，也容易漏：改了運費的算法，誰會記得回頭再試一次購物車的合計？測試（test）就是檢查程式的程式：把「給這個輸入，應該得到這個結果」寫成程式碼，之後每次修改都能在幾秒內全部重跑。它有三個用處：' },
        { type: 'list', items: [
          '抓出回歸（regression）：原本正常的功能被新的修改弄壞時，測試馬上失敗，不必等使用者發現。',
          '記錄行為：一個名稱是「滿 1000 元免運費」的測試，就是一段會自己驗證的說明。',
          '讓重構（refactoring）安心：改寫內部的寫法之後測試仍然通過，就知道外面看得到的行為沒有變。',
        ] },
        { type: 'p', text: '真實的前端專案常用 Vitest 這類測試執行器，搭配 Testing Library 測試元件，在命令列或編輯器裡執行。這一課的頁面執行的是本站自己寫的教學子集：測試檔匯入的名稱（`vitest`、`@testing-library/react`、`@testing-library/user-event`）和裡面的函式名稱，都和真實專案的寫法相同，這裡學到的測試可以照樣搬到真實專案，只是真實專案要另外安裝那些套件。子集沒有的 API，在這些頁面上是型別錯誤，不會變成默默通過的測試。' },
        { type: 'p', text: '測試頁面的結構很簡單：被測試的模組 shipping.ts，和名稱以 `.test.ts` 結尾的測試檔 shipping.test.ts 放在一起。這一頁沒有畫面，頁面載入後由框架執行測試檔，結果列在預覽旁的「測試結果」面板：每個測試是通過還是失敗，失敗的附上訊息、測試檔與行號。下面的 `shippingFee` 計算運費，規則是「小計滿 1000 元免運費，未滿收 60 元」。' },
        { type: 'example', id: 'fe12-ex-shipping' },
        { type: 'p', text: '先看面板：前兩個測試通過，第三個「剛好 1000 元，也免運費」失敗，訊息是 `expected 60 to be 0 // Object.is equality`，後面標著「shipping.test.ts 第 14 行」：那一行預期得到 0，實際得到 60。原因在 shipping.ts：「滿 1000 元」包含 1000，條件卻寫成 `subtotal > 1000`。打開「動手改這個範例」，把 `>` 改成 `>=` 再執行，三個測試都會通過。也請注意前兩個測試在有錯的版本上照樣通過：測試只保護它真的檢查到的情況，這個錯就藏在它們沒碰到的那個數字上。面板訊息的寫法模仿 Vitest，但這是本站執行器自己的文字，真實的 Vitest 寫法相近、細節不一定相同。' },
        { type: 'callout', tone: 'note', title: '測試金字塔', text: '一個專案的測試通常分成三層。最多的是單元測試（unit test）：一次測一個函式或一小段邏輯，跑得快，失敗時一眼就知道是哪裡。其次是元件測試（component test）：把一個元件畫出來，像使用者一樣點擊、輸入，再檢查畫面。最少的是端對端測試（end-to-end test）：用 Playwright、Cypress 這類工具開啟真的瀏覽器，走完整個網站的流程，最接近真實，但慢，也最容易因為無關的原因失敗。畫成金字塔，就是底層多、頂層少；也有人畫成獎盃，讓中間「好幾個單位一起」的整合測試佔最大塊，因為它最接近使用者的操作，又比端對端測試快。這一課教前兩層。' },
      ],
    },
    {
      id: 'fe12-unit', title: '單元測試：一次檢查一個行為',
      blocks: [
        { type: 'p', text: '單元測試（unit test）把一小段程式單獨拿出來檢查，最適合的對象是純函式：同樣的輸入永遠得到同樣的輸出，不碰畫面、不連網路。島嶼書店已經有很多這樣的函式：FE04 判斷版本範圍的 `allowedBy`、FE07 送出前的 `validate`、購物車的加入與合計，FE09 的 reducer 也是。下一頁測試 order.ts 的兩個函式：`addLine` 把一本書加進購物車並回傳新的陣列（FE06 的不可變更新），`parseQuantity` 把欄位裡的文字變成 1 到 99 的數量，其他的文字一律丟出錯誤。' },
        { type: 'p', text: '測試檔的骨架只有三個函式。`describe(\'addLine\', () => { … })` 把同一個函式的測試放成一組；`it(\'名稱\', () => { … })` 是一個測試（也可以寫成 `test`）；`expect(實際的值)` 後面接一個比對方法（matcher），例如 `.toBe(預期的值)`。面板上的名稱是「群組 > 測試」，例如「addLine > 同一本書再加一次：數量加一，不多一列」。每個測試只檢查一個行為，名稱用一句中文寫出那個行為：失敗時，光看名稱就知道哪裡壞了。測試的內容通常分成三段，叫做 Arrange–Act–Assert：準備（arrange）輸入的資料，執行（act）要測的函式，再斷言（assert）結果。第一個測試用註解標出了這三段。' },
        { type: 'example', id: 'fe12-ex-unit' },
        { type: 'p', text: '六個測試都通過。看看用到的比對方法：`toBe` 用 `Object.is` 比較，適合數字、字串與布林值，也用來確認「是不是同一個物件」；`addLine` 回傳的是新的陣列，所以第一個測試用 `toEqual` 逐層比較內容。第三個測試的 `expect(result).not.toBe(lines)` 反過來斷言「不是同一個陣列」，再確認原本的 `lines` 還是只有一列，這正是不可變更新該做到的事。' },
        { type: 'table', head: ['比對方法', '檢查什麼', '例子'], rows: [
          ['`toBe`', '和預期是同一個值（`Object.is`）：數字、字串、布林值，或同一個物件', '`expect(parseQuantity(\'3\')).toBe(3)`'],
          ['`toEqual`', '內容相同：逐層比較陣列與物件', '`expect(result).toEqual([{ id: 7, … }])`'],
          ['`toContain`', '陣列裡有這一項，或字串裡有這段文字', '`expect(titles).toContain(\'海鳥觀察手冊\')`'],
          ['`toHaveLength`', '陣列或字串的長度', '`expect(result).toHaveLength(1)`'],
          ['`toThrow`', '執行這個函式時丟出錯誤（訊息含這段文字）', '`expect(() => parseQuantity(\'0\')).toThrow(\'1 到 99\')`'],
          ['`.not`', '把後面的比對反過來', '`expect(result).not.toBe(lines)`'],
        ] },
        { type: 'p', text: '`parseQuantity` 的測試特別挑了邊界情況（edge case）：上下限 1 與 99 要可以，剛好超出的 0 與 100 要丟出錯誤，空白的欄位與「三」這種文字也一樣。bug 最常躲在邊界：上一節的 `>` 與 `>=`、空的購物車、數量是 0。替一個函式想測試時，先列出一般的情況，再問：空的時候呢？零呢？剛好在上限、剛好超過上限呢？' },
        { type: 'callout', tone: 'warning', title: 'toThrow 要拿到一個函式', text: '`expect(parseQuantity(\'0\')).toThrow(\'1 到 99\')` 看起來合理，卻一定失敗：JavaScript 先計算括號裡的 `parseQuantity(\'0\')`，錯誤在 `expect` 拿到任何東西之前就丟出來，測試以這個錯誤失敗，面板上是 `RangeError: 數量要是 1 到 99 的整數`。要把呼叫包進箭頭函式：`expect(() => parseQuantity(\'0\'))`，`toThrow` 才能自己呼叫它、接住錯誤、檢查訊息。' },
      ],
    },
    {
      id: 'fe12-component', title: '元件測試：像使用者一樣操作',
      blocks: [
        { type: 'p', text: '元件測試（component test）把一個 React 元件畫出來，像使用者一樣找到畫面上的東西、點擊、輸入，再檢查畫面變成什麼樣子。三樣工具分工：`render(<CouponForm onApply={…} />)` 把元件畫進文件；`screen` 提供查詢，在整份文件裡找元素；user-event 模擬使用者的操作。每個測試結束後，`render` 畫出的元件會被移除，下一個測試從空白的頁面開始，測試之間不會互相影響。' },
        { type: 'p', text: '查詢要照使用者認得的方式找。`screen.getByRole(\'button\', { name: \'套用\' })` 找角色是按鈕、無障礙名稱是「套用」的元素（WEB13 的角色與名稱）；`screen.getByLabelText(\'折扣碼\')` 找標籤是「折扣碼」的欄位；`screen.getByText(\'…\')` 找文字。`getBy` 開頭的查詢找不到、或找到不只一個時都會丟出錯誤：依角色找不到時，訊息列出頁面上有哪些角色與名稱，依文字找不到時則印出頁面的結構，幫你看出差在哪裡。' },
        { type: 'p', text: '操作用 user-event：先 `const user = userEvent.setup();`，再 `await user.type(欄位, \'island50\')` 逐字輸入（每個字都經過元件的 `onChange`，和真的打字一樣），`await user.click(按鈕)` 點擊。最後用 DOM 的比對方法斷言：`toBeInTheDocument()`（在文件裡）、`toHaveTextContent(\'…\')`（文字包含這一段）、`toBeDisabled()`（停用）。真實的專案裡，這些 DOM 比對方法來自另外安裝的 `@testing-library/jest-dom`。' },
        { type: 'example', id: 'fe12-ex-coupon' },
        { type: 'p', text: '面板上 `CouponForm` 的三個測試都通過：沒輸入時「套用」停用；輸入 `island50` 並套用，`role="status"` 的段落顯示「已折抵 50 元」，`onApply` 收到 50；無效的折扣碼顯示原因，`onApply` 沒有被呼叫。`onApply` 是 `vi.fn()` 做的假函式，它記下每一次被呼叫時收到的引數，第五節會再仔細介紹。這一頁也有進入點 main.tsx：測試在頁面載入後執行，執行時頁面自己的內容先移開，結束後放回，所以預覽裡的表單照常可以試，套用成功時主控台會印出折抵的金額。' },
        { type: 'callout', tone: 'warning', title: '每個 user-event 操作前面都要 await', text: '`user.click`、`user.type` 都回傳 Promise，操作要等這個 Promise 完成才算做完。少了 `await`，下一行的 `expect` 在點擊或輸入還沒發生時就執行：`onApply` 還沒被呼叫，欄位裡也還沒有字，測試因此失敗。寫了 `await` 的測試，它的函式也要標上 `async`：`it(\'…\', async () => { … })`。' },
        { type: 'callout', tone: 'tip', title: 'getByText 看的是元素自己的文字', text: '`<p>目前有 <b>3</b> 本</p>` 裡，`p` 自己的文字只有「目前有」與「本」，「3」屬於 `b`，所以 `getByText(\'目前有 3 本\')` 找不到它。要比對整段文字，就先找到那個段落，再用 `toHaveTextContent(\'目前有 3 本\')`；只想比對一部分，就用正規表示式：`getByText(/目前有/)`。' },
      ],
    },
    {
      id: 'fe12-queries', title: '以使用者角度查詢：改版也不會壞的測試',
      blocks: [
        { type: 'p', text: '使用者看不到 class 的名稱，也不在乎按鈕外面包的是 `div` 還是 `nav`；他們看到的是一顆叫「下一頁」的按鈕，和「第 2 頁，共 3 頁」這行字。以使用者角度查詢，就是照這樣找元素。用 `container.querySelector(\'.next\')` 這種 class 或結構去找的測試，在設計師把 class 改名、把 `div` 換成 `nav` 時就會失敗，雖然使用者什麼差別都感覺不到：這種測試一直發出假警報，大家很快就不再相信它。Testing Library 建議了查詢的優先順序，下表列出這個子集有的部分，能用前面的就不用後面的：' },
        { type: 'table', head: ['順序', '查詢', '適合找什麼'], rows: [
          ['1', '`getByRole(角色, { name })`', '按鈕、連結、標題、欄位、清單，幾乎所有互動元素'],
          ['2', '`getByLabelText`', '有 `<label>` 的表單欄位'],
          ['3', '`getByPlaceholderText`', '只有 placeholder 的欄位（最好還是補上標籤）'],
          ['4', '`getByText`', '不能互動的文字，例如訊息與段落'],
          ['5', '`getByTestId`', '最後的手段：找只給測試看的 `data-testid` 屬性，使用者看不到它'],
        ] },
        { type: 'p', text: '下一頁有兩個分頁元件：`OldPager` 是改版前的樣子，`NewPager` 是設計師改版後的，外層換成 `nav`、頁碼換成段落、class 全部改名，行為完全一樣。兩個測試檔用同樣的步驟測它們：按「下一頁」，確認顯示「第 2 頁，共 3 頁」；差別只在找元素的方法。測試檔裡的 `for` 迴圈替兩個版本各登記一個測試，`Pager.name` 是元件函式的名字。' },
        { type: 'example', id: 'fe12-ex-pager' },
        { type: 'p', text: '依 class 找元素的測試，在 `OldPager` 上通過，在 `NewPager` 上失敗：`.next` 已經不存在，`querySelector` 傳回 `null`，點擊根本做不了。依角色與文字找元素的測試，在兩個版本上都通過。兩個版本的行為相同，所以好的測試一個都不該失敗。以角色與名稱查詢還有一個附帶的好處：它順便檢查了無障礙。按鈕如果只剩圖示、沒有無障礙名稱，`getByRole(\'button\', { name: \'下一頁\' })` 就找不到它，而螢幕閱讀器的使用者也一樣找不到。FE13 會實作更多可存取的元件，並用這種方式測試它們。' },
        { type: 'callout', tone: 'warning', title: '依位置找，也是一種脆弱的寫法', text: '`screen.getAllByRole(\'button\')[1]` 雖然用了角色，靠的卻是「第二顆按鈕」這個位置：版面多了一顆按鈕或順序調換，測試就按錯；它也不檢查按鈕有沒有名稱。需要從幾個同樣的元素裡挑一個時，用名稱區分；名稱相同時（例如每張書卡都有「加入購物車」），先找到外層的那一張，再用 `within(那張書卡)` 在它裡面查詢。' },
      ],
    },
    {
      id: 'fe12-doubles', title: '測試替身：換掉網路與注入的函式',
      blocks: [
        { type: 'p', text: '元件常常依賴自己控制不了的東西：網路、伺服器的資料、別人的服務。測試如果真的連到伺服器，就會變慢、會因為網路不穩而失敗，資料一變結果也跟著變，也很難故意製造「伺服器回 500」。測試替身（test double）就是在測試裡代替真正依賴的東西，像電影裡代替演員做危險動作的替身。要能替換，依賴就要從外面交進來：函式用參數，元件用 props，這叫依賴注入（dependency injection）。' },
        { type: 'p', text: '下一頁的 `Reviews` 按下「顯示書評」時呼叫 `load(bookId)` 取得書評。`load` 是一個 prop，沒有傳的時候用 reviews.ts 裡真正向伺服器要資料的 `fetchReviews`：正式的頁面不必傳它，測試則可以交一個替身進去。`vi.fn()` 建立的模擬函式（mock function）有兩種用法。當作 stub 時，它照事先準備的答案回答：`vi.fn().mockResolvedValue([…])` 被呼叫時回傳一個會得到那份陣列的 Promise，元件因此拿到固定的資料。當作 spy 時，它記下自己被怎麼呼叫，讓測試斷言，例如 `expect(load).toHaveBeenCalledWith(7)`；`vi.spyOn(物件, \'方法\')` 則把一個已經存在的方法包起來記錄，預設仍然呼叫原本的方法。' },
        { type: 'p', text: '網路本身也有替身：這些頁面的模擬伺服器（`setup.api`）回答 `fetch`，在測試裡也一樣；真實的專案則用攔截請求的工具做同一件事。伺服器的資料不會立刻出現，所以點擊之後要用 `findBy` 開頭的查詢：它會一再重試，等到元素出現為止（預設最多 1000 毫秒），前面要加 `await`。`getBy` 只看當下，這時資料還沒回來，它會立刻丟出錯誤。' },
        { type: 'example', id: 'fe12-ex-reviews' },
        { type: 'p', text: '三個測試都通過。第一個測試交了一個 stub 當 `load`，畫面上出現的是替身給的書評，預覽下方的「網路請求」也證明它沒有連到伺服器：整頁只有第二個測試向 `/api/books/7/reviews` 送出一次請求。第二個測試沒有傳 `load`，走真正的 `fetchReviews`，由模擬伺服器回答兩則書評。第三個測試問的是第 8 本書，模擬伺服器回應 500，`fetchReviews` 丟出錯誤，畫面顯示「無法載入書評」：故意製造伺服器錯誤，正是替身最大的用處之一。Vitest 另外有 `vi.mock`，可以把整個模組換成替身；這個教學子集沒有它，要替換的東西一律用參數或 props 交進去，依賴也因此一目了然。' },
        { type: 'callout', tone: 'warning', title: '不必替換自己的程式', text: '替身是為了隔開外面的世界：網路、伺服器、別人的服務。自己寫的純函式，例如計算合計的 `cartTotal`、排序或格式化書評的函式，直接用真的就好。如果 `Reviews` 的測試把這些也全換成替身，測試通過只代表「替身照劇本演出」，真正的程式出錯也看不出來，重構時還得跟著改一堆替身。' },
      ],
    },
    {
      id: 'fe12-decide', title: '哪些情境值得測試',
      blocks: [
        { type: 'p', text: '測試要花時間寫，也要跟著程式一起維護，所以要挑。值得寫的，是有人依賴的行為：使用者看到的結果、點擊之後發生的事、其他程式呼叫你的函式時拿到的值；以前出過的 bug，替它寫一個回歸測試，同一個 bug 就不會悄悄回來；空的、零、上下限這類邊界情況；還有互動元件的無障礙，例如按鈕有沒有名稱。不值得寫的，是實作細節：元件內部的 state 長什麼樣、私有的函式有沒有被呼叫、確切的標籤與 class，這些重構時一定會變，測試卻抓不到使用者遇到的問題；以及框架本身：React 會不會在 state 改變後重新渲染、`useState` 會不會記住值，那是 React 自己的測試在負責。' },
        { type: 'p', text: '把這些寫成由上往下的規則，第一條符合的就是答案：先排除不該寫的，再看值得寫的理由。第四個練習要你把這張表寫成函式 `worthTesting(scenario)`，而檢查你答案的，正是一個已經寫好的測試檔：讀它，就知道每一條規則該回答什麼，這也是測試「記錄行為」的用處。' },
        { type: 'table', head: ['順序', '測試看的是', '答案', '理由'], rows: [
          ['1', '框架自己的工作', '不寫（`skip-framework`）', '框架有自己的測試'],
          ['2', '實作細節：內部的 state、私有函式的呼叫、確切的標籤與 class', '不寫（`skip-detail`）', '重構就會壞；這裡以前出過 bug，也改從看得到的行為寫'],
          ['3', '以前出過 bug 的行為', '寫（`regression`）', '回歸測試：同一個 bug 不再回來'],
          ['4', '邊界情況：空的、零、上下限', '寫（`edge-case`）', 'bug 最常躲在邊界'],
          ['5', '使用者或其他程式依賴的行為，包括互動元件的角色與名稱', '寫（`behaviour`）', '這正是測試要保護的東西'],
          ['6', '其他', '先不寫（`not-now`）', '等它有人依賴或出過問題再補'],
        ] },
        { type: 'p', text: '還有兩個常見的誤會。覆蓋率（coverage）工具告訴你哪幾行程式在測試時執行過，可以用來找漏掉的地方，但數字本身不是目標：執行過不等於檢查過，一個沒有任何 `expect` 的測試也會讓覆蓋率上升。快照測試（snapshot test）把一次的輸出存起來、之後逐字比對，這個子集沒有它，這一課也不教。至於整個網站的流程，例如從搜尋、加入購物車到結帳，就交給少數幾個端對端測試，用 Playwright、Cypress 這類工具在真的瀏覽器裡執行。' },
        { type: 'callout', tone: 'warning', title: '沒有斷言的測試什麼都沒檢查', text: '一個點了「加入購物車」卻沒有任何 `expect` 的測試，只要沒丟出錯誤就通過，連壞掉的版本也一樣。寫完一個測試，先故意把被測試的程式改壞，看它會不會失敗：不會失敗的測試比沒有測試更危險，因為它讓人以為有保護。' },
        { type: 'p', text: '寫完一組測試，可以照這張清單檢查一遍：' },
        { type: 'list', items: [
          '每個測試檢查一個行為，名稱用一句話說出那個行為。',
          '準備、執行、斷言三段分明；斷言比對的是結果，不是內部的寫法。',
          '元件用角色與名稱查詢，其次是標籤與文字，`getByTestId` 留到最後。',
          'user-event 的操作與 `findBy` 查詢前面都有 `await`。',
          '網路與注入的函式用替身，自己的純函式用真的。',
          '把程式故意改壞一次，確認測試會失敗。',
        ] },
      ],
    },
  ],
  examples: [],
  exercises: [],
  quiz: [
    {
      id: 'fe12-q1', prompt: '運費的規則是「小計滿 1000 元免運費，未滿收 60 元」，程式卻寫成 `subtotal > 1000 ? 0 : 60`。下面哪一個測試抓得到這個錯？',
      options: [
        '`expect(shippingFee(500)).toBe(60)`',
        '`expect(shippingFee(2000)).toBe(0)`',
        '`expect(shippingFee(1000)).toBe(0)`',
        '`expect(typeof shippingFee(1000)).toBe(\'number\')`',
      ],
      answer: 2,
      explanation: '錯誤只出現在剛好 1000 元：規則說滿 1000 元就免運費，`>` 卻讓 1000 元收 60 元，所以只有預期 `shippingFee(1000)` 是 0 的測試會失敗。500 與 2000 離邊界很遠，有錯的版本在那裡也算對，這兩個測試照樣通過；只檢查結果是 `number` 的測試，對任何回傳數字的版本都通過，等於沒有檢查結果。',
    },
    {
      id: 'fe12-q2', prompt: '下面的測試失敗了，`addLine` 卻沒有錯。原因是什麼？',
      code: { language: 'TypeScript', text: [
        "const result = addLine([], { id: 7, title: '潮汐的故事', price: 320 });",
        "expect(result).toBe([{ id: 7, title: '潮汐的故事', price: 320, quantity: 1 }]);",
      ].join('\n') },
      options: [
        '`toBe` 用 `Object.is` 比較，兩個不同的陣列永遠不是同一個；比較內容要用 `toEqual`',
        '`addLine` 應該修改並回傳原本的陣列，而不是建立新的陣列',
        '`toBe` 只能比較數字與字串，陣列要改用 `toContain`',
        '測試少了 `await`：`addLine` 還沒算完，`expect` 就執行了',
      ],
      answer: 0,
      explanation: '`toBe` 問的是「是不是同一個值」，對陣列與物件來說就是「是不是同一個」。`addLine` 回傳的陣列和測試裡新寫的陣列內容相同，卻是兩個不同的陣列，所以失敗；逐層比較內容的 `toEqual` 才是這裡要的。`addLine` 回傳新陣列是對的（FE06 的不可變更新），不該修改原本的陣列；`toBe` 什麼值都能比，只是比的是「同一個」，`toContain` 檢查的則是「有沒有這一項」；`addLine` 是同步的函式，不需要 `await`。',
    },
    {
      id: 'fe12-q3', prompt: '`parseQuantity(\'0\')` 會丟出 `RangeError`，訊息是「數量要是 1 到 99 的整數」。這個測試會怎樣？',
      code: { language: 'TypeScript', text: [
        "it('0 會丟出錯誤', () => {",
        "  expect(parseQuantity('0')).toThrow('1 到 99');",
        '});',
      ].join('\n') },
      options: [
        '通過：`toThrow` 接住了 `parseQuantity` 丟出的錯誤，訊息也包含「1 到 99」',
        '編譯器回報型別錯誤：`toThrow` 只能接在函式型別的值後面',
        '通過，但測試結果面板會把它標成警告，提醒你改寫',
        '失敗：錯誤在 `expect` 拿到東西之前就丟出了，要寫成 `expect(() => parseQuantity(\'0\'))`',
      ],
      answer: 3,
      explanation: 'JavaScript 先計算 `expect(…)` 括號裡的引數，`parseQuantity(\'0\')` 在那時就丟出錯誤，`expect` 與 `toThrow` 都還沒執行，測試以這個 `RangeError` 失敗。`toThrow` 需要一個函式，由它自己呼叫才接得住錯誤，所以要包成箭頭函式。這不是型別錯誤：`expect` 接受任何值，`toThrow` 也不限定接在什麼型別後面；測試的結果也沒有「通過但警告」這回事，它直接失敗。',
    },
    {
      id: 'fe12-q4', prompt: '這個測試失敗了，訊息說 `onAdd` 沒有被呼叫，可是在預覽裡按下按鈕明明有作用。問題最可能出在哪裡？',
      code: { language: 'TypeScript', text: [
        "it('按下按鈕會呼叫 onAdd', () => {",
        '  const user = userEvent.setup();',
        '  const onAdd = vi.fn();',
        '  render(<BookCard book={tide} onAdd={onAdd} />);',
        "  user.click(screen.getByRole('button', { name: '加入購物車' }));",
        '  expect(onAdd).toHaveBeenCalledWith(7);',
        '});',
      ].join('\n') },
      options: [
        '`vi.fn()` 不能當作 props 交給元件，要改傳一個真的函式',
        '`user.click` 回傳 Promise，前面少了 `await`：`expect` 執行時點擊還沒發生',
        '`getByRole` 找不到按鈕，應該改用 `getByTestId`',
        '`toHaveBeenCalledWith` 只能檢查沒有引數的呼叫',
      ],
      answer: 1,
      explanation: 'user-event 的操作是非同步的：`user.click(…)` 回傳一個 Promise，沒有 `await` 時，下一行的 `expect` 馬上執行，這時點擊還沒發生，`onAdd` 當然還沒被呼叫。改成 `await user.click(…)`，並把測試的函式寫成 `async () => { … }`。`vi.fn()` 正是用來當 props 的替身；按鈕有「加入購物車」這個名稱，`getByRole` 找得到它（找不到時錯誤會說找不到按鈕，而不是 `onAdd` 沒被呼叫）；`toHaveBeenCalledWith` 檢查的就是呼叫時的引數。',
    },
    {
      id: 'fe12-q5', prompt: '分頁元件裡有「上一頁」與「下一頁」兩顆按鈕。測試要點「下一頁」，哪一種找法最好？',
      options: [
        '`container.querySelector(\'.pagination__btn--next\')`',
        '`screen.getAllByRole(\'button\')[1]`',
        '`screen.getByTestId(\'next-page\')`，並替按鈕加上 `data-testid`',
        '`screen.getByRole(\'button\', { name: \'下一頁\' })`',
      ],
      answer: 3,
      explanation: '角色加上名稱，就是使用者認得這顆按鈕的方式：改 class、換外層的標籤、調整版面都不影響它；按鈕如果失去名稱，測試也會失敗，順便守住無障礙。class 會隨著改版改名；「第二顆按鈕」靠的是位置，版面一變就按錯；`data-testid` 使用者看不到，只在沒有更好的辦法時才用。',
    },
    {
      id: 'fe12-q6', prompt: '`Reviews` 要等按下「顯示書評」後才向伺服器要資料，伺服器 100 毫秒後回答。點擊之後，下一行該怎麼寫？',
      options: [
        '`expect(await screen.findByText(\'小帆：讀完想去看海。\')).toBeInTheDocument();`',
        '`expect(screen.getByText(\'小帆：讀完想去看海。\')).toBeInTheDocument();`',
        '`expect(screen.queryByText(\'小帆：讀完想去看海。\')).toBeNull();`',
        '先 `await new Promise(r => setTimeout(r, 5000));` 等五秒，再用 `getByText`',
      ],
      answer: 0,
      explanation: '`findByText` 會一再重試，等到元素出現（預設最多 1000 毫秒），前面要加 `await`。`getByText` 只看當下，回應還沒到，它立刻丟出錯誤；`queryByText(…)` 配上 `toBeNull()` 斷言的是「書評不在」，檢查的是相反的事；固定等五秒既浪費時間，伺服器變慢時又不一定夠，而且 Vitest 預設每個測試最多 5 秒，等這麼久就逾時了。',
    },
    {
      id: 'fe12-q7', prompt: '測試裡寫了 `const load = vi.fn().mockResolvedValue([{ id: 9, reader: \'測試用讀者\', text: \'這則書評來自替身。\' }]);`，再 `render(<Reviews bookId={7} load={load} />)`。這個 `load` 是什麼？',
      options: [
        '一個端對端測試：`Reviews` 會在真的瀏覽器裡連到伺服器取得書評',
        '`fetchReviews` 本身，只是換了一個名字，呼叫時照樣向伺服器要資料',
        '測試替身：照準備好的答案回答（stub），也記下自己被怎麼呼叫（spy）',
        '一張快照：記錄上一次伺服器的回應，之後拿來逐字比對',
      ],
      answer: 2,
      explanation: '`vi.fn()` 做出的模擬函式取代了真正的 `fetchReviews`：`mockResolvedValue` 讓它回答準備好的書評，元件因此拿到固定的資料，也不必連網路；它同時記下每次呼叫的引數，測試可以斷言它收到了書的編號 7。它不是端對端測試，也不會連到伺服器；它和 `fetchReviews` 是兩個不同的函式，`Reviews` 只是在有傳 `load` 時改用它；快照是另一種測試，和替身無關。',
    },
    {
      id: 'fe12-q8', prompt: '依這一課的規則表，下面哪一個測試最不值得寫？',
      options: [
        '空的購物車，合計是 0',
        '按兩次「加入購物車」之後，購物車元件內部的 `items` state 陣列有兩筆',
        '曾經被套用兩次的折扣碼，現在只折抵一次',
        '只有圖示的「關閉」按鈕有無障礙名稱',
      ],
      answer: 1,
      explanation: '元件內部的 state 長什麼樣是實作細節：改用 reducer、換個變數名稱，測試就壞，使用者卻什麼都沒感覺到；該測的是畫面上看得到的結果，例如購物車顯示 2 本。空的購物車是邊界情況，曾經出過的折扣碼 bug 值得一個回歸測試，圖示按鈕的名稱是互動元件的無障礙，這三個都值得寫。',
    },
  ],
  webCode: { examples, exercises },
};
