import { explorerRuns, supplyRules, weekLabel } from '@/lib/case/supply';
import type { CaseSupply } from '@/lib/case/types';
import { ScrollTable } from './case-tables';
import { SupplyExplorer } from './supply-lazy';
import styles from './curriculum.module.css';

/*
 * MIS-4a CA10: a scenario's supply chain on the page, drawn on the server (MIS0 §5.4, §7). Its inputs (the tiers with
 * their lead times and starting inventories, the end demand week by week) and the five fixed rules are always shown:
 * they are what a learner works from. The run itself (the virtual tables supply:<tier> and supply:summary) is shown
 * only by a worked example (case-lesson.tsx draws those tables), which also gets the lazily loaded week-by-week
 * explorer (supply-lazy.tsx); an exercise's scenario shows only the inputs and the rules.
 */
const RIGHT: React.CSSProperties = { textAlign: 'right' };

export function SupplyInputs({ supply, title }: { supply: CaseSupply; title: string }) {
  return <>
    <ScrollTable label={`${title}：供應鏈的各層`}><table className={styles.table}>
      <caption>供應鏈的各層（由下游到上游）</caption>
      <thead><tr><th scope="col">層</th><th scope="col">前置時間（週）</th><th scope="col">期初庫存</th></tr></thead>
      <tbody>{supply.tiers.map((t, i) => <tr key={t.id}><th scope="row">{i + 1}. {t.label}</th><td style={RIGHT}>{t.leadTime}</td><td style={RIGHT}>{t.start}</td></tr>)}</tbody>
    </table></ScrollTable>
    <ScrollTable label={`${title}：終端需求`}><table className={styles.table}>
      <caption>終端顧客每週的需求</caption>
      <thead><tr><th scope="col">週</th><th scope="col">終端需求</th></tr></thead>
      <tbody>{supply.demand.map((d, i) => <tr key={i}><th scope="row">{weekLabel(i + 1)}</th><td style={RIGHT}>{d}</td></tr>)}</tbody>
    </table></ScrollTable>
    <p>資訊分享：{supply.share ? '有（各層都看得到終端的銷售資料）' : '沒有（每一層只看得到下游的訂單）'}。</p>
    <p className={styles.muted}>本課固定的訂貨規則（教學用的簡化，不是真實企業的做法）：</p>
    <ol className={styles.list} aria-label={`${title}的訂貨規則`}>{supplyRules(supply).map(r => <li key={r}>{r}</li>)}</ol>
    {!supply.worked && <p className={styles.muted}>這個情境的逐週結果沒有列出：練習要你依上面的規則自己推算。</p>}
  </>;
}

/** The explorer of a worked example (loaded lazily, client-side), with every setting it offers run here on the server. */
export function SupplyWorked({ supply, title }: { supply: CaseSupply; title: string }) {
  return supply.worked ? <SupplyExplorer data={explorerRuns(supply)} title={title}/> : null;
}
