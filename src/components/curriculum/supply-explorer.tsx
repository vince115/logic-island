'use client';

import { useId, useState } from 'react';
import type { ExplorerData } from '@/lib/case/supply';
import { Stepper } from './visualizations';
import { LoadingGate } from './hydration-gate';
import { columnWidth } from './column-width';
import styles from './curriculum.module.css';

/*
 * MIS-4a CA10: the week-by-week explorer of a worked supply example (MIS0 §5.4, §7, §16), loaded lazily (case-lazy.tsx).
 * Two native controls change the run (information sharing on or off, the forecast), the shared Stepper moves through the
 * weeks (its focus handling, arrow keys, Home and End), and an aria-live line says what every tier received, got,
 * ordered and holds that week. Below it is the whole run as a table, the explorer's text version; the bars are
 * decoration (aria-hidden), the numbers are in the line and the table. It has no engine code: every setting it offers
 * was run on the server (supply.ts explorerRuns), so the engine and its exact arithmetic never reach the client, and
 * exercises never depend on it. No animation; inline styles only, so no stylesheet changes for other pages.
 */
/** The same words as supply.ts weekLabel, not imported so the engine module stays on the server. */
const weekLabel = (n: number) => `第 ${n} 週`;
const BAR: React.CSSProperties = { display: 'block', height: '0.75rem', background: 'currentColor', opacity: 0.55, borderRadius: 2 };
const RIGHT: React.CSSProperties = { textAlign: 'right' };
const ROW: React.CSSProperties = { minHeight: 44, display: 'inline-flex', alignItems: 'center', gap: '0.3em' };

export function SupplyExplorer({ data, title }: { data: ExplorerData; title: string }) {
  const id = useId();
  const [share, setShare] = useState(data.initial.share);
  const [forecast, setForecast] = useState(data.initial.forecast);
  const [at, setAt] = useState(0);
  const run = data.runs[`${share ? 'share' : 'none'}:${forecast}`];
  const week = Math.min(at, run.demand.length - 1);
  const top = Math.max(1, ...run.tiers.flatMap(t => t.weeks.map(w => w.order)));
  const line = `${weekLabel(week + 1)}（預測：${run.forecast}）：終端需求 ${run.demand[week]}。` + run.tiers.map(t => {
    const w = t.weeks[week];
    return `${t.label}收到 ${w.received}、到貨 ${w.arrival}、訂 ${w.order}${w.cut ? '（算出的訂單小於 0，訂 0）' : ''}、庫存 ${w.inventory}`;
  }).join('；') + '。';
  return <LoadingGate><section className={styles.example} aria-labelledby={`${id}-h`}>
    <h4 id={`${id}-h`}>逐週探索器：{title}</h4>
    <p className={styles.muted}>改變資訊分享或預測方式，再一週一週往前，看每一層的訂單怎麼變。下方表格是這組設定的完整結果。</p>
    <div className={styles.vizControls}>
      <fieldset style={{ border: 0, margin: 0, padding: 0, minInlineSize: 0 }}>
        <legend>資訊分享</legend>
        <label style={{ ...ROW, marginInlineEnd: '1em' }}>
          <input type="radio" name={`${id}-share`} checked={!share} onChange={() => setShare(false)}/>不分享（每一層只看下游的訂單）</label>
        <label style={ROW}>
          <input type="radio" name={`${id}-share`} checked={share} onChange={() => setShare(true)}/>分享（每一層都看終端需求）</label>
      </fieldset>
      <label style={{ ...ROW, gap: '0.4em' }}>預測方式
        <select value={forecast} onChange={e => setForecast(e.target.value)} style={{ fontSize: 16, minHeight: 44, height: 44 }}>
          {data.options.map(o => <option key={o.value} value={o.value}>{o.label}</option>)}
        </select></label>
    </div>
    <Stepper at={week} count={run.demand.length} set={setAt} unit="週" label={(n, count) => `${weekLabel(n + 1)}／共 ${count} 週`}/>
    <p aria-live="polite">{line}</p>
    <div aria-hidden="true" style={{ display: 'grid', gridTemplateColumns: 'max-content 1fr max-content', gap: '0.25rem 0.5rem', alignItems: 'center' }}>
      {run.tiers.map(t => [<span key={`${t.id}-l`}>{t.label}的訂單</span>,
        <span key={`${t.id}-b`}><span style={{ ...BAR, width: `${(t.weeks[week].order / top) * 100}%` }}/></span>,
        <span key={`${t.id}-v`} style={RIGHT}>{t.weeks[week].order}</span>])}
    </div>
    <div className={styles.tableWrap} role="region" aria-label={`${title}：這組設定的逐週結果（可左右捲動）`} tabIndex={0}>
      <table className={styles.table}>
        <caption>這組設定的逐週結果（目前在{weekLabel(week + 1)}，以 ▶ 標出）</caption>
        <thead><tr><th scope="col" style={columnWidth([`▶ ${weekLabel(run.demand.length)}`])}>週</th><th scope="col" style={columnWidth(['終端需求'])}>終端需求</th>
          {run.tiers.map(t => ['訂單', '庫存'].map(h => <th key={`${t.id}-${h}`} scope="col" style={columnWidth([`${t.label}的${h}`])}>{t.label}的{h}</th>))}</tr></thead>
        <tbody>{run.demand.map((d, i) => <tr key={i} aria-current={i === week ? 'step' : undefined} style={i === week ? { fontWeight: 700 } : undefined}>
          <th scope="row">{i === week ? '▶ ' : ''}{weekLabel(i + 1)}</th><td style={RIGHT}>{d}</td>
          {run.tiers.map(t => [<td key={`${t.id}-o`} style={RIGHT}>{t.weeks[i].order}</td>, <td key={`${t.id}-i`} style={RIGHT}>{t.weeks[i].inventory}</td>])}
        </tr>)}</tbody>
      </table>
    </div>
    <p>這組設定下，終端需求的全距是 {run.demandRange}；{run.tiers.map(t => `${t.label}的訂單全距 ${t.range}（放大 ${t.amplification} 倍）`).join('、')}。</p>
  </section></LoadingGate>;
}
