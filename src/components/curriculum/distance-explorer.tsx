'use client';

import { useState } from 'react';
import { RotateCcw } from 'lucide-react';
import { batchesOf, BIN, binsOf, caseOf, HIGH, LOW, mean, sameNumbers, spread, wholeDistance, type DistanceExplorer } from '@/lib/llm/distance';
import { LoadingGate } from './hydration-gate';
import { Choice } from './llm-choice';
import { Rich } from './rich';
import base from './curriculum.module.css';
import styles from './llm-explorer.module.css';

/*
 * ENG-GEN-GE12 (docs/curriculum/AG0_AGENT_CAPABILITY.md §5): two sets of numbers, the pictures people took and the pictures a setting made, and the distance between
 * them from their mean and spread alone. The engine is src/lib/llm/distance.ts. The numbers are the course's own, so the page says how the distance is read and
 * nothing about any real model. Every state is in words; no colour carries one.
 */
const one = (x: number) => x.toFixed(1);
const binName = (i: number) => `${LOW + i * BIN} 到 ${i === (HIGH - LOW) / BIN - 1 ? HIGH : LOW + (i + 1) * BIN - 1}`;

function DistanceView({ explorer }: { explorer: DistanceExplorer }) {
  const [id, setId] = useState(explorer.cases[0].id), [size, setSize] = useState(explorer.size);
  const c = caseOf(explorer, id), pool = c.real.length, batches = batchesOf(c, size), all = batches.map(b => b.distance), real = binsOf(c.real), made = binsOf(c.made);
  return <div className={base.example} data-llm-explorer="distance">
    <h3>{explorer.title}</h3>
    <p className={base.muted}><Rich text={explorer.description}/></p>
    <p className={styles.illustrative}>示意資料：每一張圖只留一個數字，{explorer.feature}。數字由課程寫定，不是任何模型的輸出。平均、標準差和距離由頁面算出。</p>
    <Choice name="對照" all={explorer.cases.map(k => ({ value: k.id, label: k.label }))} value={id} set={setId}/>
    <Choice name="每批幾張" all={explorer.sizes.map(s => ({ value: s, label: s === pool ? `${s} 張（全部）` : `${s} 張` }))} value={size} set={setSize}/>
    <div className={base.vizControls}><button type="button" onClick={() => { setId(explorer.cases[0].id); setSize(explorer.size); }}><RotateCcw size={14} aria-hidden/>恢復預設設定</button></div>
    <p className={base.muted}>{c.label}：{c.note}</p>
    <div className={styles.note} aria-live="polite">
      <p>實拍照 {pool} 張：平均 {one(mean(c.real))}，標準差 {one(spread(c.real))}。生成的圖 {pool} 張：平均 {one(mean(c.made))}，標準差 {one(spread(c.made))}。</p>
      <p>{pool} 張一起算，距離是 {one(wholeDistance(c))}。{sameNumbers(c) && '平均和標準差一樣，可是每一格的張數不同，圖並不一樣。'}</p>
      {batches.length > 1 && <p>每批 {size} 張，共 {batches.length} 批：距離最小 {one(Math.min(...all))}，最大 {one(Math.max(...all))}。</p>}
    </div>
    <div className={styles.tableWrap} tabIndex={0} role="region" aria-label="每一格有幾張">
      <table className={styles.table}><caption>每一格有幾張</caption>
        <thead><tr><th scope="col">亮度</th><th scope="col">實拍照</th><th scope="col">生成的圖</th><th scope="col">兩邊</th></tr></thead>
        <tbody>{real.map((n, i) => <tr key={i}><th scope="row">{binName(i)}</th><td>{n}</td><td>{made[i]}</td><td>{n === made[i] ? '一樣' : '不同'}</td></tr>)}</tbody>
      </table>
    </div>
    <p className={styles.field}>每一批的距離</p>
    <ul className={styles.ranking} aria-label="每一批的距離">{batches.map((b, j) => <li key={j}>第 {j + 1} 批（第 {j * size + 1} 到 {(j + 1) * size} 張）：實拍平均 {one(mean(b.real))}、標準差 {one(spread(b.real))}；生成平均 {one(mean(b.made))}、標準差 {one(spread(b.made))}；距離 {one(b.distance)}</li>)}</ul>
  </div>;
}

export function DistanceExplorerView({ explorer }: { explorer: DistanceExplorer }) {
  return <LoadingGate><DistanceView explorer={explorer}/></LoadingGate>;
}
