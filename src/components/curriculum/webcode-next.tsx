import { useId, useState, type FormEvent } from 'react';
import type { WebReport } from '@/lib/webcode/lesson';
import { nextPart } from '@/lib/webcode/next-frame';
import { nextPlan, nextResult, type NextRouteReport, type NextTools } from '@/lib/webcode/next-model';
import lesson from './webcode-lesson.module.css';
import styles from './webcode-next.module.css';

/*
 * W14 (FE-4): what a Next app page adds to the lesson page, in a chunk of its own that the module support loads the first
 * time a page is one (lib/webcode/modules-frame.ts): the plan of the app and the frame's Next part (lib/webcode/next-model.ts,
 * next-frame.ts), the answers to the route, client and model-error checks, and this panel beside the preview. Every other
 * page, module pages included, never loads it.
 *
 * The panel shows what the preview's frame did: the address bar (the URL the model shows, and a reload at another URL, as
 * typing it into a browser's address bar), the build report as `next build` prints its route table (each route's kind
 * with the reason the model decided it), the modules sent to the browser (the model's measure: their source size), and
 * the rules the model found broken. It says plainly that it is a model.
 */
const KIND = { static: ['○', 'Static：建置時產生'], ssg: ['●', 'SSG：由 generateStaticParams 在建置時產生'], dynamic: ['ƒ', 'Dynamic：每次請求時產生'] } as const;
const bytes = (n: number) => n < 1024 ? `${n} B` : `${(n / 1024).toFixed(1)} KB`;

function RouteRow({ route }: { route: NextRouteReport }) {
  const [symbol, words] = KIND[route.kind];
  return <li className={styles.route}>
    <span><span className={styles.symbol} aria-hidden>{symbol}</span><code>{route.pattern}</code>　{words}</span>
    <span className={lesson.note}>{route.reasons.join('；')}</span>
    {route.kind === 'ssg' && route.paths.length > 0 && <ul className={styles.paths} aria-label={`${route.pattern} 預先產生的路徑`}>
      {route.paths.map(p => <li key={p.path}>├ <code>{p.path}</code>{p.status !== 200 ? `（${p.status}）` : ''}</li>)}
    </ul>}
    {route.fetched.length > 0 && <span className={lesson.note}>建置時的請求：{route.fetched.map((f, i) => <code key={i}>{f} </code>)}</span>}
    {(route.logs?.length ?? 0) > 0 && <span className={lesson.note}>建置時伺服器的輸出：{route.logs!.map((l, i) => <code key={i}>{l} </code>)}</span>}
    {route.error && <span className={styles.errors}>建置失敗：{route.error}</span>}
  </li>;
}

export function NextPanel({ title, report: preview, send }: { title: string; report?: Pick<WebReport, 'next'>; send?: (message: { kind: string; url?: string }) => void }) {
  const report = preview?.next, id = useId();
  const [typed, setTyped] = useState<{ url: string; from: string } | null>(null);
  const shown = report?.url ?? '/';
  const value = typed && typed.from === shown ? typed.url : shown;
  const last = report?.visits.at(-1);
  const go = (e: FormEvent) => { e.preventDefault(); const url = value.trim(); if (url.startsWith('/')) send?.({ kind: 'next-load', url }); };
  const total = report?.shipped.reduce((sum, s) => sum + s.bytes, 0) ?? 0;
  return <figure className={lesson.file}>
    <figcaption>Next.js App Router 模型（本站依 Next.js 文件寫的教學模型，不是 Next.js 本身）</figcaption>
    <div className={styles.next} role="status" aria-label={`${title}：Next.js 模型`}>
      <form className={styles.address} onSubmit={go}>
        <label htmlFor={id}>網址</label>
        <input id={id} value={value} onChange={e => setTyped({ url: e.target.value, from: shown })} spellCheck={false} autoCapitalize="off" autoCorrect="off" autoComplete="off"/>
        <button type="submit">重新載入</button>
        {last && <span className={styles.status}>回應 {last.status}</span>}
      </form>
      {report === undefined ? <p>正在建置…</p> : report === null ? <p>模型沒有回報。</p> : <>
        {report.building && <p>正在建置…</p>}
        <section aria-label="建置報告">
          <h5>建置報告（像 <code>next build</code> 的路由表）</h5>
          <ul className={styles.list}>{report.routes.map(r => <RouteRow key={r.pattern} route={r}/>)}</ul>
          <p className={lesson.note}>○ Static 在建置時產生；● SSG 由 generateStaticParams 列出的參數在建置時產生；ƒ Dynamic 每次請求時產生。這個專案沒有開啟 Cache Components，所以依「沒有 Cache Components」的規則。</p>
        </section>
        <section aria-label="送到瀏覽器的模組">
          <h5>送到瀏覽器的模組（{report.shipped.length} 個，{bytes(total)}）</h5>
          {report.shipped.length ? <ul className={styles.list}>{report.shipped.map(s => <li key={s.name}><code>{s.name}</code>　{bytes(s.bytes)}</li>)}</ul> : <p>沒有：每個模組都是 Server Component 的模組。</p>}
          <p className={lesson.note}>以模組原始碼的大小（UTF-8 位元組）當作模型的量測；真實的 bundle 還有 React 與 Next.js 自己的程式，而且經過編譯與壓縮。</p>
        </section>
        {report.errors.length > 0 && <section aria-label="模型找到的錯誤">
          <h5>模型找到的錯誤</h5>
          <ul className={`${styles.list} ${styles.errors}`}>{report.errors.map((e, i) => <li key={i}>{e.file && <><code>{e.file}</code>：</>}{e.message}</li>)}</ul>
        </section>}
      </>}
    </div>
  </figure>;
}

/** The Next support the module support hands a Next app page (WebModuleSupport.prepare's `next`, and the module support's own tools). */
export const NEXT_SUPPORT: NextTools = { plan: nextPlan, part: nextPart, result: nextResult, Panel: NextPanel };
