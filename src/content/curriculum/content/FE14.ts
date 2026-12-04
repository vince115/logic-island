import type { WebExample, WebExercise, WebRoute, WebStep, WebStreamPiece } from '@/lib/webcode/lesson';
import type { LessonContent } from '../schema';

/*
 * FE14 Streaming UI and AI interfaces (FE-5, engine stages W12 + W14 streams: React module pages whose pretend server
 * streams its answers). There is no AI model on these pages: the 「書店助理」 answers are fixed texts the pretend server
 * sends piece by piece on the page's clock, said once in the first section. Why stream (the first words after 0.3 s
 * instead of the whole answer after 1.5 s; response.json() and text() always wait for the end); reading response.body
 * with getReader(), read() in a loop and one TextDecoder with { stream: true } (a Chinese character split across two
 * byte pieces: the broken version shows U+FFFD; a new decoder per piece loses the character); incremental rendering with
 * the functional update (the stale snapshot keeps only the last piece), a message list with id keys, aria-busy while a
 * message streams and a role="status" region written when it is done, text never rendered as HTML (Markdown in one
 * sentence); stop with an AbortController (AbortError is not an error: the partial text stays, 已停止), a stream that
 * breaks off (role="alert", 重試 sends the request again and replaces the partial answer), send disabled while
 * streaming, abort in an Effect's cleanup on unmount; transparency (the label 「AI 產生，可能有誤」 inside the answer's
 * region, sources or 「沒有提供來源」, copy and a named 回報問題 button, guesses marked as guesses).
 *
 * Engine notes (W14b): a route's `responses` answer each call in turn, so "the first attempt breaks, the retry at the
 * same address succeeds" is one address; the `request` check's `state` proves a stream was cancelled, broke off or
 * finished; `for await` over response.body type-checks and is taught as the alternative to getReader(). The compiler
 * message quoted in the text (TS18047) was confirmed by running it.
 * Out of scope (FE14): any AI vendor's SDK or API, server-sent events beyond one sentence, route handlers, real model
 * calls, prompt engineering, Markdown rendering.
 */

/** A module or a page written as it appears in the editor. The pages' own code never uses template literals. */
const code = (text: TemplateStringsArray) => text.raw[0].replace(/^\n/, '').replace(/\n$/, '');
/** A small edit of a reference file, failing loudly when the text to replace is not there. */
const swap = (text: string, from: string, to: string) => {
  if (!text.includes(from)) throw new Error(`FE14: "${from}" is not in the file`);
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
.question {
  color: #555;
}
[role="alert"] {
  color: #b03a2e;
}
[aria-busy="true"]::after {
  content: "▍";
  color: #888;
}
.who {
  font-weight: bold;
  margin-right: 6px;
}
.ai-label {
  display: inline-block;
  margin: 0;
  padding: 0 6px;
  border-radius: 4px;
  background: #fff3cd;
  color: #5c4400;
  font-size: 0.85em;
}`;

/** A streamed answer: each piece of text `delay` ms after the one before it. */
const pieces = (texts: string[], delay: number): WebStreamPiece[] => texts.map(text => ({ text, delay }));

// ---- examples -------------------------------------------------------------------------------------------------------

const SEA = ['推薦《潮汐的故事》：', '作者在海邊住了一年，', '寫下十二個關於潮水、', '漁港與燈塔的小故事，', '每篇都不長，適合睡前讀一篇。'];
const SEA_ANSWER = SEA.join('');

const WAIT_APP = code`
import { useState } from 'react';

function WholeAnswer() {
  const [answer, setAnswer] = useState('');
  const [waiting, setWaiting] = useState(false);

  async function ask() {
    setWaiting(true);
    const response = await fetch('/api/answer/whole');
    const data: { answer: string } = await response.json();
    setAnswer(data.answer);
    setWaiting(false);
  }

  return (
    <section id="whole">
      <h3>等整份回答</h3>
      <button onClick={ask}>問書店助理</button>
      <p className="answer">{waiting ? '等待回答…' : answer}</p>
    </section>
  );
}

function StreamedAnswer() {
  const [answer, setAnswer] = useState('');

  async function ask() {
    setAnswer('');
    const response = await fetch('/api/answer/stream');
    if (!response.body) return;
    const reader = response.body.getReader();
    const decoder = new TextDecoder();
    for (;;) {
      const { done, value } = await reader.read();
      if (done) break;
      setAnswer(text => text + decoder.decode(value, { stream: true }));
    }
  }

  return (
    <section id="streamed">
      <h3>邊收邊顯示</h3>
      <button onClick={ask}>問書店助理</button>
      <p className="answer">{answer}</p>
    </section>
  );
}

export default function App() {
  return (
    <>
      <p className="question">讀者問：有適合送給喜歡海的朋友的書嗎？</p>
      <WholeAnswer />
      <StreamedAnswer />
    </>
  );
}`;

const DECODE_APP = code`
import { useState } from 'react';

function hex(bytes: Uint8Array): string {
  return Array.from(bytes, b => b.toString(16).toUpperCase()).join(' ');
}

export default function App() {
  const [pieces, setPieces] = useState<string[]>([]);
  const [right, setRight] = useState('');
  const [wrong, setWrong] = useState('');

  async function load() {
    const response = await fetch('/api/title');
    if (!response.body) return;
    const reader = response.body.getReader();
    const streaming = new TextDecoder();
    const plain = new TextDecoder();
    for (;;) {
      const { done, value } = await reader.read();
      if (done) break;
      setPieces(list => [...list, hex(value)]);
      setRight(text => text + streaming.decode(value, { stream: true }));
      setWrong(text => text + plain.decode(value));
    }
  }

  return (
    <section>
      <button id="load" onClick={load}>讀取書名</button>
      <p>收到的位元組：<span id="bytes">{pieces.join(' | ')}</span></p>
      <p>加上 stream: true：<span id="right">{right}</span></p>
      <p>沒有加：<span id="wrong">{wrong}</span></p>
    </section>
  );
}`;
// 《 is E3 80 8A, 潮 is E6 BD AE and 汐 is E6 B1 90 in UTF-8: the second piece ends in the middle of 潮.
const TITLE_STREAM: WebStreamPiece[] = [
  { text: '《', delay: 300 },
  { bytes: [0xe6, 0xbd], delay: 300 },
  { bytes: [0xae, 0xe6, 0xb1, 0x90], delay: 300 },
  { text: '的故事》', delay: 300 },
];

const CHAT_APP = code`
import { useRef, useState } from 'react';

interface Message {
  id: number;
  from: 'reader' | 'assistant';
  text: string;
}

export default function App() {
  const [messages, setMessages] = useState<Message[]>([]);
  const [question, setQuestion] = useState('');
  const [answering, setAnswering] = useState<number | null>(null);
  const [notice, setNotice] = useState('');
  const lastId = useRef(0);

  function append(id: number, piece: string) {
    setMessages(list => list.map(m => (m.id === id ? { ...m, text: m.text + piece } : m)));
  }

  async function send(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    if (answering !== null || question.trim() === '') return;
    const askedId = lastId.current + 1;
    const answerId = lastId.current + 2;
    lastId.current += 2;
    setMessages(list => [...list, { id: askedId, from: 'reader', text: question }, { id: answerId, from: 'assistant', text: '' }]);
    setQuestion('');
    setAnswering(answerId);
    setNotice('');
    const response = await fetch('/api/chat', { method: 'POST', body: JSON.stringify({ question }) });
    if (!response.body) return;
    const reader = response.body.getReader();
    const decoder = new TextDecoder();
    for (;;) {
      const { done, value } = await reader.read();
      if (done) break;
      append(answerId, decoder.decode(value, { stream: true }));
    }
    setAnswering(null);
    setNotice('書店助理回答完畢。');
  }

  return (
    <section>
      <ol id="messages">
        {messages.map(m => (
          <li key={m.id} className={m.from} aria-busy={m.id === answering}>
            <span className="who">{m.from === 'reader' ? '你' : '書店助理'}</span>
            <span className="text">{m.text}</span>
          </li>
        ))}
      </ol>
      <p id="notice" role="status">{notice}</p>
      <form onSubmit={send}>
        <label htmlFor="question">問書店助理</label>
        <input id="question" value={question} onChange={e => setQuestion(e.target.value)} />
        <button disabled={answering !== null}>送出</button>
      </form>
    </section>
  );
}`;
const CHAT = ['可以看看《潮汐的故事》：', '作者在海邊住了一年，', '寫下十二個關於潮水與燈塔的小故事。'];
const TYPED_QUESTION = '有關<b>海</b>的書嗎？';

const STOP_RETRY_ASSISTANT = code`
import { useEffect, useRef, useState } from 'react';

type Status = 'idle' | 'answering' | 'done' | 'stopped' | 'error';

const STATUS_TEXT: Record<Status, string> = {
  idle: '',
  answering: '回答中…',
  done: '回答完畢。',
  stopped: '已停止。',
  error: '',
};

export default function Assistant() {
  const [answer, setAnswer] = useState('');
  const [status, setStatus] = useState<Status>('idle');
  const controller = useRef<AbortController | null>(null);

  useEffect(() => {
    return () => controller.current?.abort();
  }, []);

  async function ask() {
    const c = new AbortController();
    controller.current = c;
    setAnswer('');
    setStatus('answering');
    try {
      const response = await fetch('/api/answer', { signal: c.signal });
      if (!response.ok || !response.body) throw new Error('HTTP ' + response.status);
      const reader = response.body.getReader();
      const decoder = new TextDecoder();
      for (;;) {
        const { done, value } = await reader.read();
        if (done) break;
        setAnswer(text => text + decoder.decode(value, { stream: true }));
      }
      setStatus('done');
    } catch (error) {
      if (error instanceof DOMException && error.name === 'AbortError') {
        setStatus('stopped');
      } else {
        setStatus('error');
      }
    }
  }

  const answering = status === 'answering';
  return (
    <section>
      <button id="send" onClick={ask} disabled={answering}>問書店助理</button>
      <button id="stop" onClick={() => controller.current?.abort()} disabled={!answering}>停止</button>
      <p id="answer" aria-busy={answering}>{answer}</p>
      <p id="state" role="status">{STATUS_TEXT[status]}</p>
      <p role="alert">{status === 'error' ? '連線中斷，回答不完整。' : ''}</p>
      {status === 'error' && <button id="retry" onClick={ask}>重試</button>}
    </section>
  );
}`;
const STOP_RETRY_APP = code`
import { useState } from 'react';
import Assistant from './Assistant';

export default function App() {
  const [open, setOpen] = useState(true);

  return (
    <main>
      <p className="question">讀者問：有適合送給喜歡海的朋友的書嗎？</p>
      {open ? <Assistant /> : <p>書店助理已關閉。</p>}
      <button id="close" onClick={() => setOpen(false)} disabled={!open}>關閉助理</button>
    </main>
  );
}`;
const LONG = ['推薦《潮汐的故事》：', '作者在海邊住了一年，', '寫下十二個關於潮水、', '漁港與燈塔的小故事，', '每篇都不長，', '適合睡前讀一篇。'];
/** The first request breaks off after two pieces; every later one at the same address streams the whole answer slowly. */
const stopRetryRoutes: WebRoute[] = [{ path: '/api/answer', responses: [
  { stream: [{ text: LONG[0], delay: 500 }, { text: LONG[1], delay: 500 }, { error: true, delay: 500 }] },
  { stream: pieces(LONG, 500) },
] }];

const ANSWERS_DATA = code`
export interface Source {
  id: number;
  title: string;
  url: string;
}

export interface Answer {
  id: string;
  question: string;
  text: string;
  sources: Source[];
}

export const ANSWERS: Answer[] = [
  {
    id: 'a1',
    question: '《潮汐的故事》有精裝版嗎？',
    text: '有。依書籍頁面，《潮汐的故事》有平裝與精裝兩種版本。',
    sources: [
      { id: 1, title: '《潮汐的故事》書籍頁面', url: 'https://library.example/books/1' },
      { id: 2, title: '島嶼書店：平裝與精裝的差別', url: 'https://library.example/help/editions' },
    ],
  },
  {
    id: 'a2',
    question: '這本書適合幾歲的孩子？',
    text: '我沒有找到出版社建議的閱讀年齡。依內容推測，大約適合國小高年級以上；這只是推測，建議先看書籍頁面的試讀。',
    sources: [],
  },
];`;
const ANSWER_CARD = code`
import type { Answer } from './answers';

interface Props {
  answer: Answer;
  onCopy: (text: string) => void;
  onReport: (answer: Answer) => void;
}

export default function AnswerCard({ answer, onCopy, onReport }: Props) {
  const titleId = answer.id + '-title';
  return (
    <article id={answer.id} aria-labelledby={titleId}>
      <h3 id={titleId}>書店助理回答：{answer.question}</h3>
      <p className="ai-label">AI 產生，可能有誤</p>
      <p className="text">{answer.text}</p>
      <h4>來源</h4>
      {answer.sources.length > 0 ? (
        <ul>
          {answer.sources.map(source => (
            <li key={source.id}><a href={source.url}>{source.title}</a></li>
          ))}
        </ul>
      ) : (
        <p className="no-source">沒有提供來源</p>
      )}
      <button onClick={() => onCopy(answer.text)}>複製</button>
      <button className="report" onClick={() => onReport(answer)}>回報問題</button>
    </article>
  );
}`;
const ANSWERS_APP = code`
import { useState } from 'react';
import AnswerCard from './AnswerCard';
import { ANSWERS } from './answers';

export default function App() {
  const [notice, setNotice] = useState('');

  async function copy(text: string) {
    try {
      await navigator.clipboard.writeText(text);
      setNotice('已複製回答。');
    } catch {
      setNotice('無法複製，請自己選取文字。');
    }
  }

  return (
    <main>
      <p className="question">書店助理可能會出錯。價格、庫存與出版資訊，請以書籍頁面為準。</p>
      {ANSWERS.map(answer => (
        <AnswerCard key={answer.id} answer={answer} onCopy={copy}
          onReport={a => setNotice('已收到關於「' + a.question + '」的回報，謝謝。')} />
      ))}
      <p id="notice" role="status">{notice}</p>
    </main>
  );
}`;

const examples: WebExample[] = [
  {
    id: 'fe14-ex-wait', title: '等整份回答，還是邊收邊顯示',
    description: '同一個問題問兩次。「等整份回答」向 `/api/answer/whole` 要一份 JSON，用 `response.json()` 等它到齊；「邊收邊顯示」向 `/api/answer/stream` 要串流的文字，讀取 `response.body`，收到一段就加到畫面上。兩個模擬伺服器都在 1.5 秒時送完：一個 1.5 秒後一次送出，另一個從 0.3 秒起每 0.3 秒送一段。',
    files: { html: ROOT_PAGE, css: CSS, modules: { 'App.tsx': WAIT_APP, 'main.tsx': MAIN } },
    setup: { api: [
      { path: '/api/answer/whole', body: { answer: SEA_ANSWER }, delay: 1500 },
      { path: '/api/answer/stream', stream: pieces(SEA, 300) },
    ] },
    observe: [
      { do: 'click', selector: '#whole button' },
      { do: 'click', selector: '#streamed button' },
      { do: 'wait', ms: 300 },
      { check: 'text', selector: '#streamed .answer', text: SEA[0], label: '0.3 秒時，串流的那一邊已經顯示第一段「推薦《潮汐的故事》：」' },
      { check: 'text', selector: '#whole .answer', text: '等待回答…', label: '同一時間，`response.json()` 的那一邊還在「等待回答…」' },
      { do: 'wait', ms: 1200 },
      { check: 'text', selector: '#whole .answer', text: SEA_ANSWER, label: '1.5 秒時，整份回答才一次出現' },
      { check: 'text', selector: '#streamed .answer', text: SEA_ANSWER, label: '串流的那一邊也在 1.5 秒時收齊：兩邊花的時間一樣' },
    ],
  },
  {
    id: 'fe14-ex-decode', title: '被切在兩段之間的中文字',
    description: '書名《潮汐的故事》分成四段送來，「潮」的三個位元組 `E6 BD AE` 被切在第二段與第三段之間。同一段位元組交給兩個 `TextDecoder`：一個每次都加上 `{ stream: true }`，另一個沒有加。第一行列出每一段收到的位元組（十六進位）。',
    files: { html: ROOT_PAGE, css: CSS, modules: { 'App.tsx': DECODE_APP, 'main.tsx': MAIN } },
    setup: { api: [{ path: '/api/title', stream: TITLE_STREAM }] },
    observe: [
      { do: 'click', selector: '#load' },
      { do: 'wait', ms: 600 },
      { check: 'text', selector: '#bytes', text: 'E3 80 8A | E6 BD', label: '兩段到了：第二段只有「潮」的前兩個位元組 `E6 BD`' },
      { check: 'text', selector: '#right', text: '《', label: '加上 `stream: true`：半個字先留在解碼器裡，畫面只有「《」' },
      { check: 'text', selector: '#wrong', text: '《�', label: '沒有加：不完整的位元組立刻變成替代字元「�」' },
      { do: 'wait', ms: 600 },
      { check: 'text', selector: '#right', text: '《潮汐的故事》', label: '全部到齊：加上 `stream: true` 的一行完全正確' },
      { check: 'text', selector: '#wrong', text: '《��汐的故事》', label: '沒有加的一行：「潮」變成兩個「�」，再也接不回來' },
    ],
  },
  {
    id: 'fe14-ex-chat', title: '書店助理的對話',
    description: '讀者的問題與助理的回答是一份訊息清單，每則訊息用自己的 `id` 當 `key`。送出問題時，清單後面加上問題與一則空的回答；串流的每一段用函式更新加到那則回答的文字後面。串流中的回答有 `aria-busy="true"`，樣式表用這個屬性在文字後面畫出游標「▍」；回答完畢時，一開始就在頁面上的 `role="status"` 段落寫入一句話。這個模擬伺服器每 0.3 秒送一段。',
    files: { html: ROOT_PAGE, css: CSS, modules: { 'App.tsx': CHAT_APP, 'main.tsx': MAIN } },
    setup: { api: [{ method: 'POST', path: '/api/chat', stream: pieces(CHAT, 300) }] },
    observe: [
      { do: 'input', selector: '#question', value: TYPED_QUESTION },
      { do: 'click', selector: 'form button' },
      { check: 'text', selector: '#messages li:first-child .text', text: TYPED_QUESTION, label: '問題裡的 `<b>海</b>` 原樣顯示成文字，沒有變成 `b` 元素' },
      { check: 'attr', selector: '#messages li:last-child', name: 'aria-busy', value: 'true', label: '串流中的回答標著 `aria-busy="true"`' },
      { do: 'wait', ms: 600 },
      { check: 'text', selector: '#messages li:last-child .text', text: CHAT[0] + CHAT[1], label: '0.6 秒時，回答已經有兩段' },
      { do: 'wait', ms: 300 },
      { check: 'text', selector: '#notice', text: '書店助理回答完畢。', label: '最後一段到了：`role="status"` 的段落寫入「書店助理回答完畢。」' },
      { check: 'attr', selector: '#messages li:last-child', name: 'aria-busy', value: 'false', label: '回答的 `aria-busy` 變回 `false`，游標消失' },
    ],
  },
  {
    id: 'fe14-ex-stop-retry', title: '停止、中斷與重試',
    description: '`Assistant` 用 `AbortController` 做「停止」，用 `role="alert"` 與「重試」處理中斷，元件卸載時在 Effect 的清除函式裡取消請求。這個模擬伺服器對 `/api/answer` 的第 1 次請求在兩段之後斷線，之後同一個位址的請求每 0.5 秒送一段、共六段。',
    files: { html: ROOT_PAGE, css: CSS, modules: { 'App.tsx': STOP_RETRY_APP, 'Assistant.tsx': STOP_RETRY_ASSISTANT, 'main.tsx': MAIN } },
    setup: { api: stopRetryRoutes },
    observe: [
      { do: 'click', selector: '#send' },
      { do: 'wait', ms: 1500 },
      { check: 'text', selector: '#answer', text: LONG[0] + LONG[1], label: '連線在兩段之後中斷：已經收到的兩段留在畫面上' },
      { check: 'text', selector: '[role="alert"]', text: '連線中斷，回答不完整。', label: '`role="alert"` 說明回答不完整，旁邊出現「重試」' },
      { do: 'click', selector: '#retry' },
      { do: 'wait', ms: 1000 },
      { do: 'click', selector: '#stop' },
      { check: 'text', selector: '#state', text: '已停止。', label: '重試的回答寫到一半時按「停止」：狀態是「已停止。」，不是錯誤' },
      { do: 'wait', ms: 3000 },
      { check: 'text', selector: '#answer', text: LONG[0] + LONG[1], label: '重試清掉了舊的半段、重新開始；停止之後不再有新的文字' },
      { check: 'request', path: '/api/answer', count: 2, state: 'cancelled', label: '一共送出兩個請求：第一次與重試，重試的串流被取消了' },
    ],
  },
  {
    id: 'fe14-ex-transparent', title: '說清楚來源的回答卡片',
    description: '兩則已經寫完的回答，各是一個 `article`，用 `aria-labelledby` 借標題當名稱。「AI 產生，可能有誤」放在每則回答裡、標題的下面；有來源就列出來，沒有就寫「沒有提供來源」；每則回答有「複製」與「回報問題」。第二則回答找不到資料，明說那是推測。',
    files: { html: ROOT_PAGE, css: CSS, modules: { 'App.tsx': ANSWERS_APP, 'AnswerCard.tsx': ANSWER_CARD, 'answers.ts': ANSWERS_DATA, 'main.tsx': MAIN } },
    observe: [
      { check: 'text', selector: '#a1', text: 'AI 產生，可能有誤', match: 'includes', label: '「AI 產生，可能有誤」就在第一則回答的 `article` 裡' },
      { check: 'count', selector: '#a1 li', count: 2, label: '第一則回答列出兩個來源' },
      { check: 'text', selector: '#a2 .no-source', text: '沒有提供來源', label: '第二則回答沒有來源，明白寫著「沒有提供來源」' },
      { check: 'name', selector: '#a2', text: '書店助理回答：這本書適合幾歲的孩子？', label: '第二則回答的區域以標題為名稱' },
      { do: 'click', selector: '#a2 .report' },
      { check: 'text', selector: '#notice', text: '已收到關於「這本書適合幾歲的孩子？」的回報，謝謝。', label: '按第二則的「回報問題」：`role="status"` 的段落確認收到了' },
    ],
  },
];

// ---- exercises ------------------------------------------------------------------------------------------------------

// Exercise 1: read the streamed answer with getReader() and one TextDecoder with { stream: true }.
const READ_STARTER = code`
import { useState } from 'react';

export default function App() {
  const [answer, setAnswer] = useState('');
  const [answering, setAnswering] = useState(false);

  async function ask() {
    setAnswer('');
    setAnswering(true);
    const response = await fetch('/api/answer');
    const text = await response.text();
    setAnswer(text);
    setAnswering(false);
  }

  return (
    <section>
      <p className="question">讀者問：可以推薦一本書嗎？</p>
      <button id="ask" onClick={ask} disabled={answering}>問書店助理</button>
      <p id="answer">{answer}</p>
    </section>
  );
}`;
const READ_SOLUTION = swap(READ_STARTER,
  '    const text = await response.text();\n    setAnswer(text);\n',
  [
    '    if (response.body) {',
    '      const reader = response.body.getReader();',
    '      const decoder = new TextDecoder();',
    '      for (;;) {',
    '        const { done, value } = await reader.read();',
    '        if (done) break;',
    '        setAnswer(text => text + decoder.decode(value, { stream: true }));',
    '      }',
    '    }',
    '',
  ].join('\n'));
const READ_NO_STREAM = swap(READ_SOLUTION, 'decoder.decode(value, { stream: true })', 'decoder.decode(value)');
const READ_JSON = swap(READ_STARTER,
  '    const text = await response.text();\n    setAnswer(text);\n',
  '    const data: { answer: string } = await response.json();\n    setAnswer(data.answer);\n');
// 《 is E3 80 8A, 潮 E6 BD AE, 汐 E6 B1 90; 島 E5 B3 B6, 嶼 E5 B6 BC. The second piece ends in the middle of a character.
const READ_MAIN = { first: '推薦你', split: '推薦你《', joined: '推薦你《潮汐', all: '推薦你《潮汐的故事》，書裡有十二個海邊的小故事。' };
const READ_MAIN_STREAM: WebStreamPiece[] = [
  { text: '推薦你', delay: 300 },
  { bytes: [0xe3, 0x80, 0x8a, 0xe6, 0xbd], delay: 300 },
  { bytes: [0xae, 0xe6, 0xb1, 0x90], delay: 300 },
  { text: '的故事》，書裡有十二個海邊的小故事。', delay: 300 },
];
const READ_OTHER = { first: '可以看看', split: '可以看看《', joined: '可以看看《島嶼', all: '可以看看《島嶼植物圖鑑》，裡面畫了兩百多種島上的植物。' };
const READ_OTHER_STREAM: WebStreamPiece[] = [
  { text: '可以看看', delay: 300 },
  { bytes: [0xe3, 0x80, 0x8a, 0xe5, 0xb3], delay: 300 },
  { bytes: [0xb6, 0xe5, 0xb6, 0xbc], delay: 300 },
  { text: '植物圖鑑》，裡面畫了兩百多種島上的植物。', delay: 300 },
];
const readSteps = (t: typeof READ_MAIN, typesToo: boolean): WebStep[] => [
  { do: 'click', selector: '#ask' },
  { do: 'wait', ms: 300 },
  { check: 'text', selector: '#answer', text: t.first, label: `第一段一到，\`#answer\` 就顯示「${t.first}」` },
  { do: 'wait', ms: 300 },
  { check: 'text', selector: '#answer', text: t.split, label: '第二段結尾是半個字：畫面只多出完整的「《」，沒有「�」' },
  { do: 'wait', ms: 300 },
  { check: 'text', selector: '#answer', text: t.joined, label: `第三段補上那個字的最後一個位元組：顯示「${t.joined}」` },
  { do: 'wait', ms: 300 },
  { check: 'text', selector: '#answer', text: t.all, label: '最後一段到了：顯示完整的回答' },
  ...(typesToo ? [{ check: 'types', clean: true, label: '所有模組沒有型別錯誤' } as WebStep] : []),
];

// Exercise 2: a Stop button with an AbortController.
const STOP_STARTER = code`
import { useState } from 'react';

type Status = 'idle' | 'answering' | 'done' | 'stopped' | 'error';

const STATUS_TEXT: Record<Status, string> = {
  idle: '',
  answering: '回答中…',
  done: '回答完畢。',
  stopped: '已停止。',
  error: '',
};

export default function App() {
  const [answer, setAnswer] = useState('');
  const [status, setStatus] = useState<Status>('idle');

  async function ask() {
    setAnswer('');
    setStatus('answering');
    try {
      const response = await fetch('/api/answer');
      if (!response.ok || !response.body) throw new Error('HTTP ' + response.status);
      const reader = response.body.getReader();
      const decoder = new TextDecoder();
      for (;;) {
        const { done, value } = await reader.read();
        if (done) break;
        setAnswer(text => text + decoder.decode(value, { stream: true }));
      }
      setStatus('done');
    } catch {
      setStatus('error');
    }
  }

  function stop() {
    setStatus('stopped');
  }

  const answering = status === 'answering';
  return (
    <section>
      <p className="question">讀者問：有適合送給喜歡海的朋友的書嗎？</p>
      <button id="send" onClick={ask} disabled={answering}>問書店助理</button>
      <button id="stop" onClick={stop} disabled={!answering}>停止</button>
      <p id="answer">{answer}</p>
      <p id="state" role="status">{STATUS_TEXT[status]}</p>
      <p role="alert">{status === 'error' ? '回答中斷了，請再試一次。' : ''}</p>
    </section>
  );
}`;
const STOP_SOLUTION = swap(swap(swap(swap(swap(STOP_STARTER,
  "import { useState } from 'react';", "import { useRef, useState } from 'react';"),
  "  const [status, setStatus] = useState<Status>('idle');\n",
  "  const [status, setStatus] = useState<Status>('idle');\n  const controller = useRef<AbortController | null>(null);\n"),
  "  async function ask() {\n    setAnswer('');",
  "  async function ask() {\n    const c = new AbortController();\n    controller.current = c;\n    setAnswer('');"),
  "      const response = await fetch('/api/answer');\n", "      const response = await fetch('/api/answer', { signal: c.signal });\n"),
  [
    '    } catch {',
    "      setStatus('error');",
    '    }',
    '  }',
    '',
    '  function stop() {',
    "    setStatus('stopped');",
    '  }',
  ].join('\n'),
  [
    '    } catch (error) {',
    "      if (error instanceof DOMException && error.name === 'AbortError') {",
    "        setStatus('stopped');",
    '      } else {',
    "        setStatus('error');",
    '      }',
    '    }',
    '  }',
    '',
    '  function stop() {',
    '    controller.current?.abort();',
    '  }',
  ].join('\n'));
const STOP_CLEARS = swap(STOP_SOLUTION, '    controller.current?.abort();\n', "    controller.current?.abort();\n    setAnswer('');\n");
const STOP_AS_ERROR = swap(STOP_SOLUTION,
  "    } catch (error) {\n      if (error instanceof DOMException && error.name === 'AbortError') {\n        setStatus('stopped');\n      } else {\n        setStatus('error');\n      }\n    }",
  "    } catch {\n      setStatus('error');\n    }");
const STOP_OTHER = ['也可以看看《海風與燈塔》：', '一位燈塔看守人的日記，', '記下一整年的天氣、', '來往的船與島上的居民，', '文字安靜，', '很適合慢慢讀。'];
const NO_ALERT: WebStep = { check: 'count', selector: '[role="alert"]:not(:empty)', count: 0, label: '`role="alert"` 的段落是空的：停止不是錯誤' };
const CANCELLED: WebStep = { check: 'request', path: '/api/answer', count: 1, state: 'cancelled', label: '「網路請求」裡，這個請求的串流是被取消的，不是送完' };

// Exercise 3: a stream that breaks off, and a retry.
const RETRY_STARTER = code`
import { useState } from 'react';

type Status = 'idle' | 'answering' | 'done' | 'error';

export default function App() {
  const [answer, setAnswer] = useState('');
  const [status, setStatus] = useState<Status>('idle');

  async function ask() {
    setAnswer('');
    setStatus('answering');
    const response = await fetch('/api/answer');
    if (!response.ok || !response.body) throw new Error('HTTP ' + response.status);
    const reader = response.body.getReader();
    const decoder = new TextDecoder();
    for (;;) {
      const { done, value } = await reader.read();
      if (done) break;
      setAnswer(text => text + decoder.decode(value, { stream: true }));
    }
    setStatus('done');
  }

  return (
    <section>
      <p className="question">讀者問：可以推薦一本書嗎？</p>
      <button id="send" onClick={ask} disabled={status === 'answering'}>問書店助理</button>
      <p id="answer">{answer}</p>
      <p id="state" role="status">{status === 'answering' ? '回答中…' : status === 'done' ? '回答完畢。' : ''}</p>
    </section>
  );
}`;
const RETRY_SOLUTION = code`
import { useState } from 'react';

type Status = 'idle' | 'answering' | 'done' | 'error';

export default function App() {
  const [answer, setAnswer] = useState('');
  const [status, setStatus] = useState<Status>('idle');

  async function ask() {
    setAnswer('');
    setStatus('answering');
    try {
      const response = await fetch('/api/answer');
      if (!response.ok || !response.body) throw new Error('HTTP ' + response.status);
      const reader = response.body.getReader();
      const decoder = new TextDecoder();
      for (;;) {
        const { done, value } = await reader.read();
        if (done) break;
        setAnswer(text => text + decoder.decode(value, { stream: true }));
      }
      setStatus('done');
    } catch {
      setStatus('error');
    }
  }

  return (
    <section>
      <p className="question">讀者問：可以推薦一本書嗎？</p>
      <button id="send" onClick={ask} disabled={status === 'answering'}>問書店助理</button>
      <p id="answer">{answer}</p>
      <p id="state" role="status">{status === 'answering' ? '回答中…' : status === 'done' ? '回答完畢。' : ''}</p>
      <p role="alert">{status === 'error' ? '連線中斷，回答不完整。' : ''}</p>
      {status === 'error' && <button id="retry" onClick={ask}>重試</button>}
    </section>
  );
}`;
const RETRY_NO_FETCH = swap(RETRY_SOLUTION,
  '<button id="retry" onClick={ask}>重試</button>', "<button id=\"retry\" onClick={() => setStatus('idle')}>重試</button>");
const RETRY_APPENDS = swap(swap(RETRY_SOLUTION,
  "  async function ask() {\n    setAnswer('');\n", '  async function ask() {\n'),
  '<button id="send" onClick={ask}', "<button id=\"send\" onClick={() => { setAnswer(''); ask(); }}");
const RETRY = ['推薦《潮汐的故事》：', '作者在海邊住了一年，', '寫下十二個關於潮水與燈塔的小故事，', '適合睡前讀一篇。'];
const RETRY_ALL = RETRY.join('');
/** The first call at /api/answer breaks off; the next one at the same address (and every later one) streams the whole answer. */
const retryRoutes = (first: WebStreamPiece[]): WebRoute[] => [{ path: '/api/answer', responses: [{ stream: first }, { stream: pieces(RETRY, 300) }] }];

// Exercise 4: label the answer, show its sources, name the report button.
const QUESTION_DATA = (question: string, sources: string) => code`
export interface Source {
  id: number;
  title: string;
  url: string;
}

export const QUESTION = 'QUESTION';

export const SOURCES: Source[] = SOURCES_LIST;`.replace("'QUESTION'", "'" + question + "'").replace('SOURCES_LIST', sources);
const TWO_SOURCES = [
  '[',
  "  { id: 1, title: '《潮汐的故事》書籍頁面', url: 'https://library.example/books/1' },",
  "  { id: 2, title: '島嶼書店：平裝與精裝的差別', url: 'https://library.example/help/editions' },",
  ']',
].join('\n');
const LABEL_APP = code`
import { useEffect, useState } from 'react';
import AnswerCard from './AnswerCard';
import { QUESTION, SOURCES } from './question';

export default function App() {
  const [text, setText] = useState('');
  const [answering, setAnswering] = useState(true);
  const [notice, setNotice] = useState('');

  useEffect(() => {
    const controller = new AbortController();
    async function load() {
      try {
        const response = await fetch('/api/answer', { signal: controller.signal });
        if (!response.ok || !response.body) throw new Error('HTTP ' + response.status);
        const reader = response.body.getReader();
        const decoder = new TextDecoder();
        for (;;) {
          const { done, value } = await reader.read();
          if (done) break;
          setText(t => t + decoder.decode(value, { stream: true }));
        }
      } catch {
        // 停止或中斷時，保留已經收到的文字
      }
      setAnswering(false);
    }
    load();
    return () => controller.abort();
  }, []);

  return (
    <main>
      <p className="question">讀者問：{QUESTION}</p>
      <AnswerCard text={text} answering={answering} sources={SOURCES}
        onReport={() => setNotice('已收到你的回報，謝謝。')} />
      <p id="notice" role="status">{notice}</p>
      <footer><small>本頁部分內容由 AI 產生。</small></footer>
    </main>
  );
}`;
const CARD_STARTER = code`
import type { Source } from './question';

interface Props {
  text: string;
  answering: boolean;
  sources: Source[];
  onReport: () => void;
}

export default function AnswerCard({ text, answering, sources, onReport }: Props) {
  return (
    <article id="answer" aria-labelledby="answer-title">
      <h2 id="answer-title">書店助理的回答</h2>
      <p className="text" aria-busy={answering}>{text}</p>
      <button type="button" className="report" onClick={onReport}>⚑</button>
    </article>
  );
}`;
const CARD_SOLUTION = code`
import type { Source } from './question';

interface Props {
  text: string;
  answering: boolean;
  sources: Source[];
  onReport: () => void;
}

export default function AnswerCard({ text, answering, sources, onReport }: Props) {
  return (
    <article id="answer" aria-labelledby="answer-title">
      <h2 id="answer-title">書店助理的回答</h2>
      <p className="ai-label">AI 產生，可能有誤</p>
      <p className="text" aria-busy={answering}>{text}</p>
      <h3>來源</h3>
      {sources.length > 0 ? (
        <ul>
          {sources.map(source => (
            <li key={source.id}><a href={source.url}>{source.title}</a></li>
          ))}
        </ul>
      ) : (
        <p>沒有提供來源</p>
      )}
      <button type="button" className="report" onClick={onReport}>
        <span aria-hidden="true">⚑</span> 回報問題
      </button>
    </article>
  );
}`;
const CARD_LABEL_OUTSIDE = swap(swap(CARD_SOLUTION,
  '    <article id="answer" aria-labelledby="answer-title">\n      <h2 id="answer-title">書店助理的回答</h2>\n      <p className="ai-label">AI 產生，可能有誤</p>\n',
  '    <>\n      <p className="ai-label">AI 產生，可能有誤</p>\n      <article id="answer" aria-labelledby="answer-title">\n      <h2 id="answer-title">書店助理的回答</h2>\n'),
  '    </article>\n  );', '    </article>\n    </>\n  );');
const CARD_TITLE_ONLY = swap(CARD_SOLUTION,
  '      <button type="button" className="report" onClick={onReport}>\n        <span aria-hidden="true">⚑</span> 回報問題\n      </button>',
  '      <button type="button" className="report" title="回報問題" onClick={onReport}>⚑</button>');
const LABEL = ['有。依書籍頁面，', '《潮汐的故事》有平裝與精裝兩種版本，', '精裝版多了作者手繪的海岸地圖。'];
const LABEL_OTHER = ['我沒有找到出版社建議的閱讀年齡。', '依內容推測，大約適合國小高年級以上，', '但這只是<b>推測</b>，建議先看書籍頁面的試讀。'];

const exercises: WebExercise[] = [
  {
    id: 'fe14-x-read', title: '一段一段讀出回答',
    statement: 'index.html、main.tsx 與 style.css 不能改。App.tsx 的 `ask` 向 `/api/answer` 要書店助理的回答，現在用 `response.text()` 等整份回答到齊才一次顯示。這個伺服器把回答分成四段串流送來，每 300 毫秒一段，其中一個中文字的三個位元組被切在第二段與第三段之間。請改寫 `ask`：用 `response.body.getReader()` 逐段讀取，用同一個 `TextDecoder` 加上 `{ stream: true }` 把位元組轉成文字，每收到一段就把文字加到 `#answer` 原有文字的後面。檢查會在每一段到達之後讀 `#answer` 的文字：被切開的字不能出現「�」，也不能不見。另一個頁面的伺服器送來另一段回答。',
    hints: [
      '`response.body` 的型別包含 `null`：先寫 `if (response.body) { … }`，在裡面 `const reader = response.body.getReader();`。',
      '讀取的迴圈：`for (;;) { const { done, value } = await reader.read(); if (done) break; … }`，`value` 是這一段的位元組。`TextDecoder` 要在迴圈之前建立一次。',
      '迴圈裡寫 `setAnswer(text => text + decoder.decode(value, { stream: true }));`：用函式更新，才不會只剩最後一段。',
    ],
    explanation: '`response.text()` 與 `response.json()` 都要讀到本文的最後一個位元組才完成，串流送得再早也只能等全部。`getReader()` 取得讀取器之後，每次 `await reader.read()` 拿到下一段位元組，`done` 是 `true` 時結束。位元組要經過 `TextDecoder` 才變成文字：一次串流用同一個解碼器，每段都加上 `{ stream: true }`，結尾不完整的位元組會留在解碼器裡，等下一段接起來；不加的話，被切開的字會變成「�」。每一段用函式更新加到 state 後面：迴圈在同一個 `async` 函式裡跑好幾百毫秒，`answer` 是按下按鈕那一次渲染的快照，寫 `setAnswer(answer + …)` 只會留下最後一段。用 `response.body!` 代替 `if` 判斷、用 `while (true)` 寫迴圈、用 `for await (const value of response.body)` 代替讀取器的迴圈（解碼仍然要 `{ stream: true }`），或用 `response.body.pipeThrough(new TextDecoderStream())` 讓瀏覽器負責解碼，也都正確。',
    fixed: { html: ROOT_PAGE, css: CSS, modules: { 'main.tsx': MAIN } },
    setup: { api: [{ path: '/api/answer', stream: READ_MAIN_STREAM }] },
    starter: { modules: { 'App.tsx': READ_STARTER } },
    solution: { modules: { 'App.tsx': READ_SOLUTION } },
    steps: readSteps(READ_MAIN, true),
    variants: [{
      title: '另一段回答',
      setup: { api: [{ path: '/api/answer', stream: READ_OTHER_STREAM }] },
      steps: readSteps(READ_OTHER, false),
    }],
    mistakes: [
      {
        files: { modules: { 'App.tsx': READ_NO_STREAM } },
        why: '`decoder.decode(value)` 沒有加 `{ stream: true }`：解碼器把每一段都當成最後一段，第二段結尾那半個字立刻變成「�」，第三段開頭剩下的位元組接不起來，又是一個「�」。只用英文測試時看不出來，因為英文字母都是一個位元組；中文字是三個位元組，隨時可能被切開。',
      },
      {
        files: { modules: { 'App.tsx': READ_JSON } },
        why: '換成 `response.json()` 仍然要等本文全部到齊，而且這個伺服器串流送來的是純文字，不是 JSON：讀完之後 `JSON.parse` 失敗，Promise 被拒絕，畫面什麼都沒有，主控台多一個錯誤。要邊收邊顯示，就要讀 `response.body`。',
      },
    ],
  },
  {
    id: 'fe14-x-stop', title: '真的停下來的停止按鈕',
    statement: 'index.html、main.tsx 與 style.css 不能改。App.tsx 已經會逐段顯示書店助理的回答，回答中 `#send` 停用，也有「停止」按鈕 `#stop`；但現在的 `stop` 只把狀態改成 `stopped`，請求沒有被取消，文字繼續變長，最後又變成「回答完畢。」。請用 `AbortController` 讓「停止」真的停下來：每次送出時建立一個新的 controller，把它的 `signal` 交給 `fetch`，存在 `useRef` 裡，讓 `stop` 呼叫它的 `abort()`。停止之後：已經收到的文字留在 `#answer`，之後不再增加；`#state` 顯示「已停止。」；`role="alert"` 的段落保持空白，不能出現錯誤訊息；`#send` 立刻可以再按。檢查也會看「網路請求」：這個請求的串流要是被取消的，不能只是畫面不再更新。檢查時伺服器每 500 毫秒送一段、共六段，在第二段之後按「停止」；另一個頁面的回答是另一段文字，在第三段之後停止。',
    hints: [
      '`const controller = useRef<AbortController | null>(null);`。在 `ask` 的開頭建立 `const c = new AbortController();`，存進 `controller.current`，再 `fetch(\'/api/answer\', { signal: c.signal })`。',
      '`stop` 裡呼叫 `controller.current?.abort();`：等待中的 `reader.read()` 會以 `AbortError` 被拒絕，落到 `catch`。',
      '`catch (error)` 先判斷 `error instanceof DOMException && error.name === \'AbortError\'`：是的話 `setStatus(\'stopped\')`，其他錯誤才 `setStatus(\'error\')`。不要在停止時清掉 `answer`。',
    ],
    explanation: '`controller.abort()` 讓這個請求停下來：回應的本文不再送出下一段，等待中的 `reader.read()` 以 `AbortError` 被拒絕，程式落到 `catch`。停止是使用者要的結果，`catch` 要先認出 `AbortError`，把狀態設成 `stopped`，而不是當成連線失敗；已經收到的文字留在畫面上，那是使用者讀過、可能正需要的部分。狀態一離開 `answering`，`#send` 就不再停用。每次送出都建立新的 controller：呼叫過 `abort()` 的 signal 會一直是中止的狀態，拿它送出的下一個請求會立刻被拒絕。只改狀態而不取消請求，畫面雖然說「已停止」，文字卻繼續增加，網路也繼續下載。在 `stop` 裡同時 `abort()` 並 `setStatus(\'stopped\')`、`catch` 遇到 `AbortError` 就直接 `return`，或在 `catch` 裡檢查 `c.signal.aborted`，也都正確。',
    fixed: { html: ROOT_PAGE, css: CSS, modules: { 'main.tsx': MAIN } },
    setup: { api: [{ path: '/api/answer', stream: pieces(LONG, 500) }] },
    starter: { modules: { 'App.tsx': STOP_STARTER } },
    solution: { modules: { 'App.tsx': STOP_SOLUTION } },
    steps: [
      { do: 'click', selector: '#send' },
      { do: 'wait', ms: 1000 },
      { do: 'click', selector: '#stop' },
      { check: 'attr', selector: '#send', name: 'disabled', match: 'absent', label: '按下「停止」之後，「問書店助理」立刻可以再按' },
      { do: 'wait', ms: 3000 },
      { check: 'text', selector: '#answer', text: LONG[0] + LONG[1], label: '停止前收到的兩段留在 `#answer`，之後沒有再增加' },
      { check: 'text', selector: '#state', text: '已停止。', label: '`#state` 顯示「已停止。」' },
      NO_ALERT,
      CANCELLED,
      { check: 'types', clean: true, label: '所有模組沒有型別錯誤' },
    ],
    variants: [{
      title: '另一段回答，第三段之後停止',
      setup: { api: [{ path: '/api/answer', stream: pieces(STOP_OTHER, 500) }] },
      steps: [
        { do: 'click', selector: '#send' },
        { check: 'attr', selector: '#send', name: 'disabled', label: '回答中，「問書店助理」停用' },
        { do: 'wait', ms: 1500 },
        { do: 'click', selector: '#stop' },
        { do: 'wait', ms: 3000 },
        { check: 'text', selector: '#answer', text: STOP_OTHER.slice(0, 3).join(''), label: '停止前收到的三段留著，之後沒有再增加' },
        { check: 'text', selector: '#state', text: '已停止。', label: '顯示「已停止。」' },
        NO_ALERT,
        CANCELLED,
      ],
    }],
    mistakes: [
      {
        files: { modules: { 'App.tsx': STOP_CLEARS } },
        why: '停止時把 `answer` 清空：請求確實取消了，使用者卻失去已經讀到一半的回答。使用者按「停止」，常常是因為已經讀到需要的內容，或看出方向不對、想換個問法；已經收到的文字要留著，只標示「已停止。」。',
      },
      {
        files: { modules: { 'App.tsx': STOP_AS_ERROR } },
        why: '加上了 `AbortController`，`catch` 卻把所有錯誤都當成失敗：`abort()` 讓 `reader.read()` 以 `AbortError` 被拒絕，狀態變成 `error`，使用者一按「停止」就看到「回答中斷了，請再試一次。」，`#state` 也不會顯示「已停止。」。取消是自己要的結果，`catch` 要先認出 `AbortError`。',
      },
    ],
  },
  {
    id: 'fe14-x-retry', title: '中斷之後可以重試',
    statement: 'index.html、main.tsx 與 style.css 不能改。這個練習的模擬伺服器對 `/api/answer` 的第 1 次請求在送出第一段之後斷線；之後對同一個位址的請求每 300 毫秒送一段、共四段。現在的 App.tsx 沒有處理錯誤：連線一斷，`reader.read()` 的拒絕沒有人接住，畫面一直停在「回答中…」。請修改 App.tsx：中斷時，已經收到的文字留在 `#answer`；`role="alert"` 的元素顯示含有「連線中斷」的訊息，例如「連線中斷，回答不完整。」；並出現 `id="retry"`、文字是「重試」的按鈕。按下「重試」時向同一個位址再送一次請求：清掉不完整的舊回答，從頭顯示新的回答，錯誤訊息消失（`role="alert"` 的元素可以留著但要是空的，也可以移除）。檢查也會看「網路請求」：第一個請求的串流中斷，重試的請求完整送完。另一個頁面的伺服器在第一段之前就斷線，這時被拒絕的是 `fetch` 本身。',
    hints: [
      '把從 `fetch` 到讀完的整段程式包進 `try { … } catch { setStatus(\'error\'); }`：`fetch` 的拒絕與 `reader.read()` 的拒絕都會落到這裡。',
      '錯誤時才有內容的訊息：`<p role="alert">{status === \'error\' ? \'連線中斷，回答不完整。\' : \'\'}</p>`；再加上 `{status === \'error\' && <button id="retry" …>重試</button>}`。',
      '重試就是再執行一次 `ask`：`onClick={ask}`。`ask` 開頭的 `setAnswer(\'\')` 清掉舊的半段，`fetch` 再向 `/api/answer` 要一次。',
    ],
    explanation: '`try … catch` 包住整個過程，`fetch` 被拒絕（第一段之前就斷線）與 `reader.read()` 被拒絕（中途斷線）都落到同一個 `catch`，狀態變成 `error`，畫面不再卡在「回答中…」。已經收到的文字留著，但 `role="alert"` 說明回答不完整，使用者不會把半段當成完整的答案。「重試」重新執行 `ask`：先清掉舊的半段，再向同一個位址送出新的請求，從頭讀取新的回答；成功之後狀態是 `done`，錯誤訊息跟著消失。另外寫一個 `retry` 函式、在裡面清空文字再呼叫 `ask`，或讓錯誤訊息只在錯誤時才渲染，也都正確。重試要由使用者決定什麼時候按，不要寫成失敗就立刻自動重送。',
    fixed: { html: ROOT_PAGE, css: CSS, modules: { 'main.tsx': MAIN } },
    setup: { api: retryRoutes([{ text: RETRY[0], delay: 500 }, { error: true, delay: 500 }]) },
    starter: { modules: { 'App.tsx': RETRY_STARTER } },
    solution: { modules: { 'App.tsx': RETRY_SOLUTION } },
    steps: [
      { do: 'click', selector: '#send' },
      { do: 'wait', ms: 1000 },
      { check: 'text', selector: '#answer', text: RETRY[0], label: '中斷之前收到的第一段留在 `#answer`' },
      { check: 'text', selector: '[role="alert"]', text: '連線中斷', match: 'includes', label: '`role="alert"` 的元素說明連線中斷' },
      { check: 'request', path: '/api/answer', count: 1, state: 'error', label: '「網路請求」裡，第一個請求的串流中斷了' },
      { do: 'click', selector: '#retry' },
      { do: 'wait', ms: 1200 },
      { check: 'text', selector: '#answer', text: RETRY_ALL, label: '按「重試」之後，`#answer` 從頭顯示完整的新回答' },
      { check: 'request', path: '/api/answer', count: 2, state: 'done', label: '一共送出兩個請求，重試的串流完整送完' },
      { check: 'types', clean: true, label: '所有模組沒有型別錯誤' },
    ],
    variants: [{
      title: '第一段之前就斷線',
      setup: { api: retryRoutes([{ error: true, delay: 500 }]) },
      steps: [
        { do: 'click', selector: '#send' },
        { do: 'wait', ms: 500 },
        { check: 'text', selector: '[role="alert"]', text: '連線中斷', match: 'includes', label: '`fetch` 被拒絕時也說明連線中斷' },
        { check: 'text', selector: '#answer', text: '', label: '還沒有收到任何文字' },
        { do: 'click', selector: '#retry' },
        { do: 'wait', ms: 1200 },
        { check: 'text', selector: '#answer', text: RETRY_ALL, label: '重試拿到完整的回答' },
        { check: 'count', selector: '[role="alert"]:not(:empty)', count: 0, label: '重試成功之後，錯誤訊息消失' },
        { check: 'request', path: '/api/answer', count: 2, state: 'done', label: '一共送出兩個請求，重試的串流完整送完' },
      ],
    }],
    mistakes: [
      {
        files: { modules: { 'App.tsx': RETRY_NO_FETCH } },
        why: '「重試」只把狀態改回 `idle`：錯誤訊息不見了，看起來像是處理好了，其實沒有送出任何新的請求，畫面上還是那半段回答。重試的意思是把請求再送一次，「網路請求」裡要看得到第二個請求。',
      },
      {
        files: { modules: { 'App.tsx': RETRY_APPENDS } },
        why: '清空文字的 `setAnswer(\'\')` 只寫在「問書店助理」的點擊裡，「重試」直接呼叫 `ask`：新的回答接在舊的半段後面，畫面變成「推薦《潮汐的故事》：推薦《潮汐的故事》：作者……」。重試前要先清掉不完整的舊回答。',
      },
    ],
  },
  {
    id: 'fe14-x-label', title: '標示 AI 產生的回答',
    statement: 'index.html、main.tsx、style.css、App.tsx 與 question.ts 不能改。App.tsx 一打開頁面就串流讀取書店助理的回答（每 300 毫秒一段、共三段），把文字 `text`、是否還在回答 `answering`、這則回答的來源 `sources`（question.ts 的 `Source[]`，可能是空陣列）與 `onReport` 交給 AnswerCard；頁尾只有一行小字「本頁部分內容由 AI 產生。」。請修改 AnswerCard.tsx，讓回答本身說清楚：在 `article#answer` 裡面、回答的旁邊顯示「AI 產生，可能有誤」，從第一段出現時就看得到；在 `#answer` 裡用清單（`ul` 或 `ol`）列出來源，每個來源一個 `li`，顯示 `title`（可以連到 `url`），沒有來源時在 `#answer` 裡寫「沒有提供來源」；`className="report"` 的回報按鈕要是真正的按鈕，無障礙名稱含有「回報問題」，按下時呼叫 `onReport`。回答一律當成文字顯示：另一個頁面的回答沒有任何來源，而且夾帶了看起來像 HTML 標籤的文字 `<b>推測</b>`，它要原樣顯示，不能變成元素。',
    hints: [
      '標示要寫在 `<article id="answer">` 的裡面，例如標題下面放 `<p className="ai-label">AI 產生，可能有誤</p>`；頁尾那一行在 `article` 外面，不算數。',
      '來源：`sources.length > 0 ? <ul>{sources.map(s => <li key={s.id}>…</li>)}</ul> : <p>沒有提供來源</p>`。',
      '只有「⚑」的按鈕，無障礙名稱就是那個符號，`title` 蓋不過按鈕裡的文字（WEB13）。把「回報問題」寫進按鈕，用 `<span aria-hidden="true">⚑</span>` 藏起符號；或寫 `aria-label="回報問題"`。',
    ],
    explanation: '標示要在使用者讀回答的地方：放在 `article#answer` 裡、緊鄰回答，看畫面的人一眼就看到，用螢幕閱讀器在這個區域裡移動的人也會聽到；頁尾的一行小字離回答太遠，也分不出哪一段是 AI 寫的。標示不依 `answering` 決定，第一段出現時就在。來源列成清單，讓使用者自己查證；沒有來源時明白寫「沒有提供來源」，不要留下空白讓人以為有。回報按鈕的名稱來自按鈕裡的文字：只有「⚑」時名稱就是一個符號，`title` 的順位在按鈕的文字之後，加了也沒用；把文字寫進按鈕並用 `aria-hidden="true"` 藏起符號，或用 `aria-label="回報問題"`，名稱才說得出它的作用。回答本身照樣用 `{text}` 顯示：AI 的回答可能夾帶看起來像標籤的文字，改用 `dangerouslySetInnerHTML` 它就會變成真的元素。把標示放在 `header` 或 `small` 裡、用 `ol` 列來源，或讓按鈕只顯示文字「回報問題」，也都正確。',
    fixed: { html: ROOT_PAGE, css: CSS, modules: { 'main.tsx': MAIN, 'App.tsx': LABEL_APP, 'question.ts': QUESTION_DATA('《潮汐的故事》有精裝版嗎？', TWO_SOURCES) } },
    setup: { api: [{ path: '/api/answer', stream: pieces(LABEL, 300) }] },
    starter: { modules: { 'AnswerCard.tsx': CARD_STARTER } },
    solution: { modules: { 'AnswerCard.tsx': CARD_SOLUTION } },
    steps: [
      { do: 'wait', ms: 300 },
      { check: 'text', selector: '#answer', text: 'AI 產生，可能有誤', match: 'includes', label: '第一段一出現，「AI 產生，可能有誤」就在 `#answer` 裡面' },
      { do: 'wait', ms: 600 },
      { check: 'count', selector: '#answer li', count: 2, label: '`#answer` 裡列出兩個來源，各是一個 `li`' },
      { check: 'role', selector: '#answer .report', role: 'button', label: '回報問題的控制項是一個按鈕' },
      { check: 'name', selector: '#answer .report', text: '回報問題', match: 'includes', label: '回報按鈕的無障礙名稱含有「回報問題」' },
      { do: 'click', selector: '#answer .report' },
      { check: 'text', selector: '#notice', text: '已收到你的回報，謝謝。', label: '按下回報按鈕會呼叫 `onReport`' },
      { check: 'types', clean: true, label: '所有模組沒有型別錯誤' },
    ],
    variants: [{
      title: '沒有來源、夾帶標籤文字的回答',
      fixed: { modules: { 'question.ts': QUESTION_DATA('這本書適合幾歲的孩子？', '[]') } },
      setup: { api: [{ path: '/api/answer', stream: pieces(LABEL_OTHER, 300) }] },
      steps: [
        { do: 'wait', ms: 900 },
        { check: 'text', selector: '#answer', text: 'AI 產生，可能有誤', match: 'includes', label: '回答裡有「AI 產生，可能有誤」' },
        { check: 'text', selector: '#answer', text: '沒有提供來源', match: 'includes', label: '沒有來源時寫著「沒有提供來源」' },
        { check: 'count', selector: '#answer li', count: 0, label: '沒有列出任何來源' },
        { check: 'count', selector: '#answer b', count: 0, label: '回答裡的 `<b>推測</b>` 原樣顯示成文字，沒有變成元素' },
      ],
    }],
    mistakes: [
      {
        files: { modules: { 'AnswerCard.tsx': CARD_LABEL_OUTSIDE } },
        why: '標示寫在 `article` 的前面：畫面上看起來離回答不遠，卻不在回答的區域裡。用螢幕閱讀器在回答的區域裡移動的人聽不到它；頁面上有好幾則回答時，也分不出這個標示屬於哪一則。標示要放進 `article#answer` 裡。',
      },
      {
        files: { modules: { 'AnswerCard.tsx': CARD_TITLE_ONLY } },
        why: '替「⚑」按鈕加上 `title="回報問題"`：滑鼠停在上面時看得到提示，但按鈕的無障礙名稱先取按鈕裡的文字，`title` 只是最後的備案，所以名稱仍然是「⚑」（WEB13）。鍵盤與觸控的使用者也看不到 `title`。把「回報問題」寫進按鈕，或用 `aria-label`。',
      },
    ],
  },
];

export const FE14: LessonContent = {
  lessonId: 'FE14',
  motivation: '島嶼書店要加上一個「書店助理」：讀者用一句話描述想找的書，回答一個字一個字地出現。這一課教你把伺服器分段送來的串流回應讀出來、逐步渲染到畫面上，讓使用者可以停止、在中斷之後重試，並在回答旁邊說清楚這段內容由 AI 產生、可能有誤。',
  sections: [
    {
      id: 'fe14-why', title: '為什麼要串流回應',
      blocks: [
        { type: 'p', text: '有些回答要好幾秒才產生得完，例如 AI 服務依讀者的問題寫出的一段推薦。如果伺服器等全部寫完才一次送出，使用者這幾秒只看得到「等待回答…」。串流回應（streaming response）的做法是：伺服器先送出狀態碼與標頭，回應的本文（body）則一邊產生、一邊分段送出，頁面收到一段就顯示一段。整份回答花的時間差不多，但使用者在第一段到達時就開始讀，等待的感覺短得多；看出方向不對時也可以提早停止，不必等到最後。' },
        { type: 'p', text: '先說清楚：這一課的頁面沒有真正的 AI 模型。「書店助理」的回答是頁面的模擬伺服器依照設定好的時間，一段一段送出的固定文字，每次執行都一樣，介面才能被檢查。真正的 AI 服務也是這樣分段送出回答：一個 HTTP 回應，本文邊產生邊傳送；不論頁面直接連到服務、還是經過網站自己的伺服器轉送，頁面這一端讀取的程式都相同。預覽下方的「網路請求」會列出每個串流已經送出幾段，以及它是傳送中、已完成、中斷還是已取消。和 FE08 一樣，這些頁面是模組頁面，React 用的是 production 版本。' },
        { type: 'p', text: '下面的頁面把同一個問題問兩次。「等整份回答」向伺服器要一份 JSON，用 `response.json()` 等它到齊；「邊收邊顯示」讀取 `response.body`，收到一段就加到畫面上。兩個模擬伺服器都在 1.5 秒時送完最後一個字。' },
        { type: 'example', id: 'fe14-ex-wait' },
        { type: 'p', text: '兩個「問書店助理」都按下去：0.3 秒時，下面已經出現第一句「推薦《潮汐的故事》：」，上面還是「等待回答…」；到了 1.5 秒，兩邊的文字一模一樣。`response.json()` 與 `response.text()` 都要讀到本文的最後一個位元組才完成，不管伺服器多早開始送，它們都只能等全部。讀取 `response.body` 的程式，下一節一行一行說明。' },
        { type: 'table', head: ['', '等整份回答', '串流回應'], rows: [
          ['讀取的方式', '`await response.json()`', '`response.body.getReader()`，一段一段 `read()`'],
          ['第一個字出現', '整份回答產生完之後', '第一段到達時'],
          ['中途停止', '只能放棄請求，什麼都拿不到', '停在目前的位置，已收到的文字留著'],
          ['適合', '短、而且要整份一起用的資料，例如書單與價格', '要好幾秒才產生完、可以邊讀邊看的長文字'],
        ] },
      ],
    },
    {
      id: 'fe14-reading', title: '讀取串流：getReader、read 與 TextDecoder',
      blocks: [
        { type: 'p', text: '`response.body` 是一個 `ReadableStream`（可讀串流），從裡面流出來的是一段一段的位元組（`Uint8Array`），不是字串。讀取它分成四步：' },
        { type: 'list', ordered: true, items: [
          '`const reader = response.body.getReader();` 取得讀取器（reader）。一個串流同時只能有一個讀取器，取得之後串流就被鎖住，`response.json()`、`response.text()` 也不能再用。',
          '在迴圈裡寫 `const { done, value } = await reader.read();`：每次等到下一段，`value` 是這一段的位元組。',
          '`done` 是 `true` 表示串流結束，跳出迴圈。',
          '用 `TextDecoder` 把位元組轉成文字：`decoder.decode(value, { stream: true })`，再加到畫面上。',
        ] },
        { type: 'p', text: '型別上，`response.body` 可能是 `null`：沒有本文的回應（例如狀態碼 204）就沒有串流。直接寫 `response.body.getReader()`，編譯器回報 TS18047：`\'response.body\' is possibly \'null\'.`，所以先用 `if (!response.body)` 排除它（或在確定有本文時寫 `response.body!`）。同一件事也可以寫成 `for await (const chunk of response.body) { … }`：每一圈拿到一段位元組，串流結束時迴圈自己停下來，不必判斷 `done`。這個寫法加進瀏覽器的時間比 `getReader()` 晚得多，要支援較舊的瀏覽器時用 `getReader()`；這一課先學 `getReader()`，因為讀取器的每一步都攤在眼前，後面的停止與錯誤也看得清楚。' },
        { type: 'p', text: '為什麼要加 `{ stream: true }`？UTF-8 用三個位元組表示一個常用的中文字，例如「潮」是 `E6 BD AE`。網路分段時不管字的邊界，一個字的位元組可能被切在兩段。`decode(value)` 不加選項時，把這一段當成最後一段：結尾不完整的位元組被換成替代字元「�」（U+FFFD），下一段開頭剩下的位元組也接不起來，又變成一個「�」。加上 `{ stream: true }`，解碼器把結尾不完整的位元組留著，等下一段到了再接起來。下面的頁面把同一串位元組交給兩個解碼器。' },
        { type: 'example', id: 'fe14-ex-decode' },
        { type: 'p', text: '按「讀取書名」，看第一行的位元組：第二段 `E6 BD` 只是「潮」的前兩個位元組。這時加上 `stream: true` 的一行只顯示「《」，半個字先不輸出；沒有加的一行已經多了一個「�」。第三段 `AE E6 B1 90` 到了：前者把「潮」接完整，再加上「汐」；後者的 `AE` 單獨無法解碼，又是一個「�」，「潮」從此接不回來。英文字母在 UTF-8 裡都是一個位元組，只用英文測試的程式永遠看不到這個錯誤，中文介面一定要用中文測。' },
        { type: 'callout', tone: 'warning', title: '每一段都建立新的解碼器', text: '把 `new TextDecoder()` 寫在迴圈裡，每一段用一個新的解碼器：`{ stream: true }` 留下的半個字，跟著舊的解碼器一起被丟掉，下一段開頭的位元組在新的解碼器裡變成「�」。結果被切開的字只剩一個「�」。解碼器要在迴圈之前建立一次，整個串流都用它。' },
        { type: 'p', text: '有些服務把每一段包成 server-sent events 的格式（每段文字以 `data:` 開頭），讀法一樣是讀取 `response.body`，只是取出文字之後還要依格式拆開；這一課的伺服器直接送純文字。' },
      ],
    },
    {
      id: 'fe14-render', title: '逐步渲染：訊息清單、忙碌狀態與即時區域',
      blocks: [
        { type: 'p', text: '逐步渲染（incremental rendering）就是每收到一段，畫面就多出這一段；在 React 裡，這表示每一段都更新一次 state。要小心 FE06 說過的快照：讀取的迴圈寫在同一個 `async` 函式裡，一跑就是好幾秒，迴圈裡讀到的 `answer` 永遠是按下按鈕那一次渲染的值。寫 `setAnswer(answer + piece)`，每一段都是「舊快照加上這一段」，第一次發問時畫面最後只剩最後一段。要用函式更新：`setAnswer(text => text + piece)`，React 每次把目前的值交給它。' },
        { type: 'p', text: '對話介面通常是一份訊息清單：讀者的問題與助理的回答輪流出現，新的訊息只加在後面。每則訊息帶自己的 `id` 當 `key`（FE05），回答變長時 React 只更新那一則的文字；串流的每一段用 `map` 找到 `id` 相同的那則訊息，換成加長了的新物件（FE06 的不可變更新）。訊息多到超出畫面時，可以用 `scrollIntoView()` 讓最新的文字保持看得見，但使用者自己往上捲動閱讀時，不要每來一段就把他拉回底部。' },
        { type: 'p', text: '看得到畫面的人從文字一直變長，就知道助理還在回答；螢幕閱讀器的使用者需要另外的提示。兩個做法一起用。第一，串流中的那則回答設 `aria-busy="true"`，告訴輔助科技這個區域還在更新，可以等更新結束再讀，回答完畢時改回 `false`。第二，頁面上有一個一開始就存在、內容是空的 `role="status"` 區域（WEB13 的即時區域），回答完畢時才寫入一句「書店助理回答完畢。」。' },
        { type: 'example', id: 'fe14-ex-chat' },
        { type: 'p', text: '送出問題，展開 DOM 樹：最後一個 `li` 在串流時是 `aria-busy="true"`，樣式表用同一個屬性在文字後面畫出游標「▍」，畫面上的提示和給輔助科技的提示來自同一份 state；回答完畢時屬性變成 `false`，游標消失，`#notice` 寫入完成的訊息。再試著送出 `有關<b>海</b>的書嗎？`（頁面的事實清單也是這樣做的）：你的問題原樣顯示角括號，DOM 樹裡沒有 `b` 元素。' },
        { type: 'callout', tone: 'warning', title: '把變長中的回答做成即時區域', text: '直接在回答的元素上加 `role="status"` 或 `aria-live`，每來一段文字就觸發一次朗讀：螢幕閱讀器可能一句一句被打斷，或只唸出零碎的片段。讓串流中的回答標著 `aria-busy="true"`，另外用一個一開始就在頁面上的 `role="status"` 區域，在回答完畢時說一句話。' },
        { type: 'p', text: 'AI 產生的文字和使用者輸入的文字一樣，都不是你寫的程式，裡面可能出現任何字元，包括看起來像標籤的文字（例如有人在問題裡貼上 `<img src=x onerror=…>`，回答又引用了它）。React 的 `{text}` 一律建立文字節點（FE05 的跳脫），這正是你要的。不要為了顯示粗體或連結，就用 `dangerouslySetInnerHTML` 把回答當成 HTML 放進頁面：裡面的 `onerror` 這類屬性會被執行，等於讓別人在你的頁面上執行程式（FE01 看過的注入）。回答常常是 Markdown 格式，要畫成標題與清單得先轉成 HTML、再用專門的工具清理（sanitize），這一課只把回答當純文字顯示。' },
      ],
    },
    {
      id: 'fe14-stop-retry', title: '取消與重試：停止、中斷與再試一次',
      blocks: [
        { type: 'p', text: '取消與重試是串流介面一定要有的兩個操作。「停止」用 FE08 的 `AbortController`：每次送出問題時建立一個新的 controller，把 `controller.signal` 交給 `fetch`，並把 controller 存進 `useRef`，讓「停止」按鈕拿得到它。按下「停止」就呼叫 `controller.abort()`：回應還沒到時，`fetch` 以 `AbortError` 被拒絕；已經在讀本文時，等待中的 `reader.read()` 以 `AbortError` 被拒絕，之後不會再有任何一段。兩種都落到同一個 `catch`。停止是使用者要的結果，不是錯誤：`catch` 先認出 `AbortError`，把狀態設成「已停止」，已經收到的文字留在畫面上。' },
        { type: 'p', text: '連線中斷是另一回事：伺服器或網路在中途斷了，`reader.read()` 以 `TypeError` 被拒絕；如果在第一段之前就斷了，被拒絕的是 `fetch` 本身。這時要說清楚發生了什麼：已收到的文字可以留著，但要用 `role="alert"` 說明回答不完整，旁邊放「重試」。重試就是把請求再送一次：清掉不完整的舊回答，從頭讀取新的回答。另外兩件事也不能少：串流進行中停用「送出」（FE07），避免兩個回答同時寫進同一個畫面；元件卸載時，在 Effect 的清除函式裡呼叫 `abort()`（FE08），關掉的助理不會在背景繼續下載。' },
        { type: 'table', head: ['狀態', '按鈕', '畫面上的回答', '狀態與訊息'], rows: [
          ['`answering`（回答中）', '「送出」停用，「停止」可按', '一段一段變長，`aria-busy="true"`', '`role="status"`：回答中…'],
          ['`done`（完成）', '「送出」可按', '完整的回答', '`role="status"`：回答完畢。'],
          ['`stopped`（已停止）', '「送出」可按', '停止前收到的部分', '`role="status"`：已停止。'],
          ['`error`（中斷）', '「送出」與「重試」可按', '中斷前收到的部分', '`role="alert"`：連線中斷，回答不完整。'],
        ] },
        { type: 'example', id: 'fe14-ex-stop-retry' },
        { type: 'p', text: '按「問書店助理」：兩段之後連線中斷，文字留著，下方出現「連線中斷，回答不完整。」與「重試」。按「重試」：向同一個位址再送一次請求，舊的半段被清掉，回答重新開始；趁它還在寫的時候按「停止」，狀態變成「已停止。」，「問書店助理」又可以按了，之後不再有新的文字。「網路請求」裡，第一個請求標成「中斷」，第二個標成「已取消」。最後再問一次，回答進行中按「關閉助理」：`Assistant` 卸載，清除函式取消了請求，「網路請求」同樣顯示「已取消」。' },
        { type: 'callout', tone: 'warning', title: '把停止當成錯誤，或停止時清掉文字', text: '用了 `AbortController`，`catch` 卻把所有錯誤都當成失敗：使用者一按「停止」就看到「連線中斷」，好像系統壞了。另一個常見的錯是停止時把已經收到的文字清掉：使用者常常是讀到需要的內容、或看出方向不對才停的，那段文字正是他要的。' },
        { type: 'callout', tone: 'tip', title: '重試交給使用者決定', text: '不要寫成「失敗就立刻自動重送，一直送到成功」：伺服器出問題時，所有使用者的頁面一起不停重送，只會讓它更難恢復。顯示「重試」讓使用者自己按；真的需要自動重試時，限制次數，而且每一次都等久一點再送。' },
      ],
    },
    {
      id: 'fe14-transparency', title: 'AI 介面的透明度',
      blocks: [
        { type: 'p', text: 'AI 產生的文字讀起來通順、語氣肯定，內容卻可能是錯的：書名、作者、出版年都可能說錯，甚至說出不存在的書。AI 介面的透明度（transparency）是讓使用者隨時知道三件事：這段內容是 AI 產生的、它根據什麼、錯了可以怎麼辦。具體的做法：' },
        { type: 'list', items: [
          '標示放在回答旁邊：在回答的區域裡寫「AI 產生，可能有誤」，而不是只在頁尾放一行小字。使用者讀的是回答，標示就要在他讀的地方；用螢幕閱讀器在回答的區域裡移動的人，也會聽到它。',
          '說出依據：列出回答根據的來源（書籍頁面、說明頁），讓使用者自己查證；沒有來源時明白寫「沒有提供來源」，不要留白讓人以為有。',
          '讓使用者有下一步：複製、重新產生、回報問題。按鈕要有說得出作用的無障礙名稱（WEB13）：只有圖示「⚑」的按鈕，名稱就只是那個符號，沒有一個字說出它的作用。',
          '不把推測說成事實：價格、庫存、出版資訊這類書店自己有資料的事，從書店自己的資料顯示，不要只靠 AI 的一句話；回答裡的推測，要寫明是推測。',
          '先設定期待：在提問的地方說明助理可能出錯，哪些資訊要以哪裡為準。',
        ] },
        { type: 'example', id: 'fe14-ex-transparent' },
        { type: 'p', text: '兩則回答各是一個 `article`，用 `aria-labelledby` 借標題當名稱（WEB13）。第一則根據書籍頁面，列出兩個來源；第二則找不到出版社的資料，回答明說「這只是推測」，來源寫著「沒有提供來源」。「AI 產生，可能有誤」在每則回答的區域裡，緊接在標題下面。按第二則的「回報問題」，`role="status"` 的 `#notice` 確認收到了；真正的網站會把回報連同問題與回答送到伺服器，交給負責的人檢查。「複製」通常用 `navigator.clipboard.writeText(text)`，它可能被瀏覽器拒絕（例如頁面沒有權限），所以範例接住失敗，請使用者自己選取文字。' },
        { type: 'callout', tone: 'warning', title: '標示只放在頁尾', text: '一行「本站部分內容由 AI 產生」放在頁尾，使用者讀回答時看不到，也分不出頁面上哪一段是 AI 寫的、哪一段是書店確認過的資料。標示要跟著每一則回答，放進回答的區域裡。' },
      ],
    },
    {
      id: 'fe14-checklist', title: '整理：串流介面的檢查清單',
      blocks: [
        { type: 'p', text: '寫完一個串流的介面，可以照下面這張表逐項檢查。前四列讓回答順利出現，中間三列處理使用者與網路的意外，最後一列讓使用者知道該怎麼看待這段內容。' },
        { type: 'table', head: ['項目', '做法'], rows: [
          ['讀取', '`getReader()` 的迴圈（或 `for await`）；整個串流用同一個 `TextDecoder`，每段都加 `{ stream: true }`'],
          ['逐步渲染', '函式更新 `setText(t => t + piece)`；每則訊息有自己的 `id` 當 `key`'],
          ['忙碌與完成', '串流中 `aria-busy="true"`；完畢時寫入一開始就在的 `role="status"`'],
          ['純文字', '`{text}` 顯示回答，不用 `dangerouslySetInnerHTML`'],
          ['停止', '`AbortController`；`AbortError` 顯示「已停止」，保留已收到的文字'],
          ['中斷與重試', '`role="alert"` 說明回答不完整；「重試」再送一次請求，清掉舊的半段'],
          ['重複與卸載', '串流中停用「送出」；卸載時在清除函式裡 `abort()`'],
          ['透明度', '回答區域裡的「AI 產生，可能有誤」、來源或「沒有提供來源」、有名稱的回報按鈕'],
        ] },
        { type: 'p', text: '這些做法不只適用於 AI 的回答：任何要好幾秒才送完的內容，例如長的搜尋結果、匯出的報表或伺服器的處理紀錄，都可以用同樣的方式邊收邊顯示，同樣需要停止、重試與清楚的狀態。' },
      ],
    },
  ],
  examples: [],
  exercises: [],
  quiz: [
    {
      id: 'fe14-q1', prompt: '書店助理的回答要 6 秒才產生完。改成串流回應、邊收邊顯示之後，哪一項是真的？',
      options: [
        '產生整份回答的時間變短了，因為伺服器不必等到最後',
        '伺服器不再需要送出狀態碼與標頭',
        '使用者在第一段到達時就開始讀，等待的感覺比較短；看出方向不對時也可以提早停止',
        '瀏覽器會自動把每一段畫到頁面上，頁面不必寫任何讀取的程式',
      ],
      answer: 2,
      explanation: '串流回應改變的是「什麼時候開始看得到」：第一段一到就能顯示，使用者可以邊讀邊等，也能提早停止。產生回答本身的時間沒有變短，範例裡兩種方式都在 1.5 秒時收齊；狀態碼與標頭照樣先送出，只是本文分段傳送；頁面要自己讀取 `response.body`、把每一段加進 state，瀏覽器不會替你畫。',
    },
    {
      id: 'fe14-q2', prompt: '「潮」的三個位元組被切在兩段之間送來。這段程式會讓畫面變成什麼樣子？',
      code: { language: 'TypeScript', text: [
        'const decoder = new TextDecoder();',
        'for (;;) {',
        '  const { done, value } = await reader.read();',
        '  if (done) break;',
        '  setAnswer(text => text + decoder.decode(value));',
        '}',
      ].join('\n') },
      options: [
        '「潮」變成替代字元「�」；要寫 `decoder.decode(value, { stream: true })`，不完整的位元組才會留到下一段',
        '完全正確：`TextDecoder` 會自動等下一段',
        '不會切開：`reader.read()` 一定等到整個字到齊才回傳',
        '編譯器回報型別錯誤，因為 `value` 不是字串',
      ],
      answer: 0,
      explanation: '不加選項的 `decode` 把每一段都當成最後一段：結尾的半個字立刻變成「�」，下一段開頭剩下的位元組也接不起來，又是一個「�」。`TextDecoder` 只有在 `{ stream: true }` 時才把不完整的位元組留著；`reader.read()` 交出的是網路送來的那一段，不管字的邊界；`decode` 本來就接受 `Uint8Array`，型別沒有問題。',
    },
    {
      id: 'fe14-q3', prompt: '回答分成三段送來，這是第一次按下按鈕。最後畫面上的 `answer` 是什麼？',
      code: { language: 'TypeScript', text: [
        "const [answer, setAnswer] = useState('');",
        'async function ask() {',
        "  const response = await fetch('/api/answer');",
        '  const reader = response.body!.getReader();',
        '  const decoder = new TextDecoder();',
        '  for (;;) {',
        '    const { done, value } = await reader.read();',
        '    if (done) break;',
        '    setAnswer(answer + decoder.decode(value, { stream: true }));',
        '  }',
        '}',
      ].join('\n') },
      options: [
        '完整的三段文字',
        '空字串：在 `async` 函式裡不能更新 state',
        '前兩段：最後一段被 React 合併掉了',
        '只有最後一段：`answer` 是按下按鈕那一次渲染的快照（空字串），每一段都是「空字串加上這一段」；改成 `setAnswer(text => text + …)`',
      ],
      answer: 3,
      explanation: '`ask` 執行時讀到的 `answer` 是那一次渲染的快照，迴圈跑多久都不會變，所以每次都設成「空字串加上這一段」，最後留下的是最後一段。`async` 函式裡當然可以設定 state，否則什麼都不會顯示；React 也不會丟掉某一段，被丟掉的是前面幾段的累加。函式更新 `text => text + …` 每次拿到目前的值，三段才會接起來。',
    },
    {
      id: 'fe14-q4', prompt: '書店助理的回答 `text` 裡可能出現任何字元，包括 `<img src=x onerror=…>` 這樣的文字。哪一種顯示方式正確？',
      options: [
        '`<p dangerouslySetInnerHTML={{ __html: text }} />`，回答裡的粗體與連結才顯示得出來',
        '`<p>{text}</p>`：React 把它當成文字，角括號原樣顯示，不會變成元素',
        '先用正規表示式刪掉 `<script>`，再交給 `dangerouslySetInnerHTML`',
        '把 `text` 放進 `title` 屬性，滑鼠停留時才顯示',
      ],
      answer: 1,
      explanation: '`{text}` 一律建立文字節點，回答裡的角括號只是字元，不會變成元素，也不會執行任何東西。`dangerouslySetInnerHTML` 把字串當成 HTML 解析，`<img>` 的 `onerror` 屬性就會執行；只刪掉 `<script>` 擋不住這類屬性。放進 `title` 只是把回答藏起來，鍵盤與觸控的使用者看不到，也不是顯示的方法。',
    },
    {
      id: 'fe14-q5', prompt: '回答寫到一半時，使用者按下「停止」，程式呼叫 `controller.abort()`。接下來會怎樣，畫面該怎麼處理？',
      code: { language: 'TypeScript', text: [
        '} catch (error) {',
        "  if (error instanceof DOMException && error.name === 'AbortError') {",
        "    setStatus('stopped');",
        '  } else {',
        "    setStatus('error');",
        '  }',
        '}',
      ].join('\n') },
      options: [
        '瀏覽器清掉已經收到的文字，畫面回到空白',
        '等待中的 `reader.read()` 以 `AbortError` 被拒絕，落到 `catch`；這是使用者要的結果，所以顯示「已停止」而不是錯誤，已收到的文字留著',
        '伺服器把剩下的回答一次送完，然後才停止',
        '`fetch` 自動重新送出請求，從頭開始回答',
      ],
      answer: 1,
      explanation: '`abort()` 之後串流不再送出下一段，等待中的 `read()` 以 `AbortError` 被拒絕，程式落到 `catch`；用 `error.name === \'AbortError\'` 把它和連線中斷分開，狀態設成「已停止」。已經收到的文字還在 state 裡，沒有人會清掉它，也不該清掉；剩下的回答不會再送來；`fetch` 不會自己重送，重試要由程式（通常是使用者按「重試」）決定。',
    },
    {
      id: 'fe14-q6', prompt: '回答送到一半，連線中斷了。哪一種處理最好？',
      options: [
        '把收到的半段清掉，只顯示「發生錯誤」，不提供其他操作',
        '當作沒事，把收到的半段當成完整的回答',
        '保留已收到的文字並說明回答不完整，用 `role="alert"` 顯示錯誤與「重試」；重試時清掉舊的半段，再送一次請求',
        '在 `catch` 裡立刻重新呼叫自己，一直重送到成功為止',
      ],
      answer: 2,
      explanation: '使用者需要知道兩件事：回答不完整，以及可以怎麼辦。保留已收到的文字並明說不完整，用 `role="alert"` 讓螢幕閱讀器也立刻知道，「重試」把請求再送一次、從頭顯示新的回答。清掉半段又不給操作，使用者只能重新整理頁面；把半段當成完整的回答，是把不完整的內容說成事實；無限制的自動重送在伺服器出問題時只會加重負擔。',
    },
    {
      id: 'fe14-q7', prompt: '串流中的回答也要讓螢幕閱讀器的使用者知道進度。哪一種做法最合適？',
      options: [
        '把正在變長的回答本身設成 `role="alert"`，每一段都馬上唸出來',
        '每收到一段，就把焦點移到回答上',
        '串流結束時，用 `aria-hidden="true"` 把回答藏起來再放回去，讓它被重新唸一次',
        '串流中的回答設 `aria-busy="true"`，結束時改回 `false`；另外用一個一開始就在頁面上的 `role="status"` 區域，在回答完畢時寫入一句「書店助理回答完畢。」',
      ],
      answer: 3,
      explanation: '`aria-busy="true"` 告訴輔助科技這個區域還在更新，可以等更新結束；回答完畢時，一開始就存在的 `role="status"` 區域寫入一句話，螢幕閱讀器會在不打斷使用者的時機唸出來（WEB13）。把變長中的回答做成 `role="alert"`，每一段都會打斷使用者；每來一段就搬動焦點，使用者沒辦法在別處做事；`aria-hidden` 是把內容從無障礙樹拿掉，不會讓它被重新唸出。',
    },
    {
      id: 'fe14-q8', prompt: '哪一個回答卡片的設計，最能讓使用者知道內容由 AI 產生、而且可能有誤？',
      options: [
        '在回答的區域裡、緊鄰回答標示「AI 產生，可能有誤」，列出來源或寫明「沒有提供來源」，並提供有名稱的「回報問題」按鈕',
        '在頁尾放一行小字「本站部分內容由 AI 產生」',
        '回答用和書籍資料完全相同的樣式，看起來比較專業可信',
        '讓回答的語氣一律肯定，不提可能出錯，避免使用者困惑',
      ],
      answer: 0,
      explanation: '標示要在使用者讀回答的地方，來源讓他能查證，「沒有提供來源」避免讓人以為有依據，回報按鈕讓錯誤有地方去，這就是 AI 介面的透明度。頁尾的一行小字離回答太遠，也分不出哪一段是 AI 寫的；和書籍資料同樣的樣式，會讓推測看起來像書店確認過的事實；一律肯定的語氣，正是把可能錯的內容說成事實。',
    },
  ],
  webCode: { examples, exercises },
};
