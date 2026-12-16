'use client';

import { useId, useState } from 'react';
import { RotateCcw } from 'lucide-react';
import { graphOf, meanRecall, nearestRun, type NearestExplorer } from '@/lib/llm/graph-search';
import { LoadingGate } from './hydration-gate';
import { Choice } from './llm-choice';
import { Rich } from './rich';
import { Stepper } from './visualizations';
import base from './curriculum.module.css';
import styles from './llm-explorer.module.css';

/*
 * ENG-LLM-H (docs/curriculum/LLM10_APPLICATION_ENGINES.md §5 H): the nearest points, by walking one layer of a graph of neighbours, beside looking
 * at all of them. The engine is src/lib/llm/graph-search.ts.
 */
const SIZE = 420, PAD = 16, at = (n: number) => PAD + n / 100 * (SIZE - 2 * PAD);
const percent = (p: number) => `${Math.round(p * 100)}%`;

export function NearestExplorerView({ explorer }: { explorer: NearestExplorer }) {
  const id = useId(), [query, setQuery] = useState(explorer.query), [width, setWidth] = useState(explorer.width), [step, setStep] = useState(0);
  const q = explorer.queries.find(c => c.id === query)!, r = nearestRun(explorer, query, width), now = r.steps[step], done = step === r.steps.length - 1;
  const graph = graphOf(explorer.points, explorer.links), place = new Map(explorer.points.map(p => [p.id, p]));
  const stood = new Set(r.steps.slice(0, step + 1).map(s => s.at)), seen = new Set([explorer.entry, ...r.steps.slice(0, step + 1).flatMap(s => s.looked)]);
  const best = now.best.slice(0, explorer.k).map(b => b.id), exact = r.exact.map(e => e.id);
  const edges = [...graph].flatMap(([a, to]) => to.filter(b => a < b).map(b => [a, b] as const)), path = [...stood];
  return <LoadingGate><div className={base.example} data-llm-explorer="nearest">
    <h3>{explorer.title}</h3>
    <p className={base.muted}><Rich text={explorer.description}/></p>
    <p className={styles.illustrative}>示意資料：每個點是平面上的一個向量。真正的向量有幾百維，HNSW 也有好幾層，這裡只走最底下的一層。</p>
    <Choice name="找哪一個查詢" all={explorer.queries.map(c => ({ value: c.id, label: c.label }))} value={query} set={v => { setQuery(v); setStep(0); }}/>
    <Choice name="記住幾個候選" all={explorer.widths.map(w => ({ value: w, label: `${w} 個` }))} value={width} set={v => { setWidth(v); setStep(0); }}/>
    <Stepper at={step} count={r.steps.length} set={setStep} unit="步" label={(i, count) => `第 ${i + 1}／${count} 步`}/>
    <div className={base.vizControls}><button type="button" onClick={() => { setQuery(explorer.query); setWidth(explorer.width); setStep(0); }}><RotateCcw size={14} aria-hidden/>恢復預設設定</button></div>
    <div className={styles.note} aria-live="polite">
      <p>站在 {now.at}，新看了 {now.looked.length} 個鄰居。到目前為止算了 {now.count} 次距離；全部都算要 {r.bruteCount} 次。</p>
      <p>{done ? `走完了。真正最近的 ${explorer.k} 個裡，找到 ${Math.round(r.recall * explorer.k)} 個，recall@${explorer.k} 是 ${percent(r.recall)}。` : `目前最近的 ${explorer.k} 個是 ${best.join('、')}，還沒有走完。`}</p>
    </div>
    <svg className={styles.scatter} viewBox={`0 0 ${SIZE} ${SIZE}`} role="img" aria-labelledby={`${id}-title`}>
      <title id={`${id}-title`}>{`${explorer.points.length} 個點的鄰近圖，從 ${explorer.entry} 走到 ${now.at}；走過的點見下方表格`}</title>
      {edges.map(([a, b]) => <line key={`${a} ${b}`} x1={at(place.get(a)!.x)} y1={at(place.get(a)!.y)} x2={at(place.get(b)!.x)} y2={at(place.get(b)!.y)} className={styles.edge} data-walked={(stood.has(a) && seen.has(b)) || (stood.has(b) && seen.has(a)) || undefined}/>)}
      {explorer.points.map(p => { const role = best.includes(p.id) ? 'near' : seen.has(p.id) ? 'query' : 'item';
        return <g key={p.id} data-role={role}><circle cx={at(p.x)} cy={at(p.y)} r={stood.has(p.id) ? 6 : 4} className={styles.point}/>{(best.includes(p.id) || p.id === now.at || p.id === explorer.entry) && <text x={at(p.x) + (p.x > 85 ? -8 : 8)} y={at(p.y) + (p.y < 5 ? 12 : -5)} textAnchor={p.x > 85 ? 'end' : 'start'} className={styles.pointLabel}>{p.id}</text>}</g>; })}
      <g data-role="selected"><rect x={at(q.x) - 6} y={at(q.y) - 6} width={12} height={12} className={styles.point}/></g>
    </svg>
    <p className={base.muted}>方塊是查詢，大圓點是站過的點，深色小點是算過距離的點，淺色的點完全沒有算。有寫編號的是起點、現在的位置和目前最近的 {explorer.k} 個。</p>
    <div className={styles.tableWrap} tabIndex={0} role="region" aria-label="走過的點">
      <table className={styles.table}><caption>走過的點</caption>
        <thead><tr><th scope="col">步</th><th scope="col">站在</th><th scope="col">新看的鄰居</th><th scope="col">目前最近的 {explorer.k} 個</th><th scope="col">算過幾次</th></tr></thead>
        <tbody>{path.map((p, i) => { const s = r.steps[i]; return <tr key={p}><td>{i + 1}</td><th scope="row">{p}</th><td>{s.looked.join('、') || '沒有新的'}</td><td>{s.best.slice(0, explorer.k).map(b => b.id).join('、')}</td><td>{s.count}</td></tr>; })}</tbody>
      </table>
    </div>
    {done && <p>全部都算的答案：{exact.join('、')}。</p>}
    <div className={styles.tableWrap} tabIndex={0} role="region" aria-label="記住幾個候選的差別">
      <table className={styles.table}><caption>{explorer.queries.length} 個查詢的平均</caption>
        <thead><tr><th scope="col">記住幾個</th><th scope="col">recall@{explorer.k}</th><th scope="col">算幾次距離</th></tr></thead>
        <tbody>{explorer.widths.map(w => { const m = meanRecall(explorer, w); return <tr key={w} data-near={w === width || undefined}><th scope="row">{w}</th><td>{percent(m.recall)}</td><td>{m.count.toFixed(1)}</td></tr>; })}<tr><th scope="row">全部都算</th><td>100%</td><td>{r.bruteCount.toFixed(1)}</td></tr></tbody>
      </table>
    </div>
  </div></LoadingGate>;
}
