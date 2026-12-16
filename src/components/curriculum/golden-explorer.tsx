'use client';

import { useState } from 'react';
import { RotateCcw } from 'lucide-react';
import { FAULTS, movedTo, MOVES, regression, report, type Fault, type FaultsExplorer, type GoldenExplorer, type Judged, type Move, type Passage, type RegressionExplorer } from '@/lib/llm/golden';
import { LoadingGate } from './hydration-gate';
import { Choice } from './llm-choice';
import { Rich } from './rich';
import base from './curriculum.module.css';
import styles from './llm-explorer.module.css';

/*
 * ENG-LLM-D, its extension (docs/curriculum/LLM21_MODEL_AND_CAPSTONE_ENGINES.md §6): golden questions before and after a change, and what went wrong in an answer that looks
 * passages up. The engine is src/lib/llm/golden.ts. Every state is written in words.
 */
const percent = (p?: number) => p === undefined ? '不適用' : `${(p * 100).toFixed(0)}%`;
const FAULT: Readonly<Record<Fault, string>> = { missed: '沒找到', ignored: '沒照資料', source: '資料有問題' };
const FAULT_TOLD: Readonly<Record<Fault, string>> = { missed: '需要的段落沒有取回來。', ignored: '段落取回來了，回答卻有沒根據的話。', source: '每一句都有根據，還是答錯。要檢查段落本身。' };
const MOVE: Readonly<Record<Move, string>> = { fixed: '修好', broken: '弄壞', wrong: '都錯', right: '都對' };
const Head = ({ x }: { x: GoldenExplorer }) => <><h3>{x.title}</h3><p className={base.muted}><Rich text={x.description}/></p><p className={styles.illustrative}>示意資料：段落、取回的結果和回答都由課程撰寫，哪一句有根據是人工標記的，沒有呼叫任何模型。對錯、比率與錯誤種類由頁面算出。</p></>;
const Answer = ({ row, passages, label }: { row: Judged; passages: readonly Passage[]; label: string }) => <div>
  <p className={styles.field}>{label}：{row.right ? '答對' : <strong>答錯，{FAULT[row.fault!]}</strong>}</p>
  <p className={base.muted}>取回{row.run.passages.length ? `段落 ${row.run.passages.join('、')}` : '的段落：沒有'}</p>
  <ul>{row.run.answer.map((s, i) => <li key={i}>{s.text}<br/><span className={base.muted}>{s.support ? `有根據，段落 ${s.support}「${passages.find(p => p.id === s.support)!.text}」` : s.support === '' ? <strong>沒有根據</strong> : '沒有主張，不計算'}。{s.reason}</span></li>)}</ul>
</div>;
const Asked = ({ row }: { row: Judged }) => <p className={base.muted}>{row.case.kind}{row.case.must && '，必過'}。需要{row.case.needs.length ? `段落 ${row.case.needs.join('、')}` : '拒答，沒有段落可以回答'}。正確答案：{row.case.expected}</p>;

function RegressionView({ explorer }: { explorer: RegressionExplorer }) {
  const [id, setId] = useState(explorer.version), [against, setAgainst] = useState(explorer.against), [only, setOnly] = useState<Move | 'all'>('broken'), r = regression(explorer, against, id), options = explorer.versions.map(v => ({ value: v.id, label: v.label }));
  const version = explorer.versions.find(v => v.id === id)!, other = explorer.versions.find(v => v.id === against)!, kinds = [...new Set(explorer.cases.map(c => c.kind))], shown = explorer.cases.map((c, i) => ({ move: r.moves[i].move, now: r.now.rows[i], before: r.before.rows[i] })).filter(x => only === 'all' || x.move === only);
  return <div className={base.example} data-llm-explorer="regression">
    <Head x={explorer}/>
    <Choice name="新的版本" all={options} value={id} set={setId}/>
    <Choice name="和哪一版比" all={options} value={against} set={setAgainst}/>
    <Choice name="列出哪些題目" all={[...MOVES.map(m => ({ value: m as Move | 'all', label: `${MOVE[m]}（${movedTo(r, m)}）` })), { value: 'all' as const, label: `全部（${explorer.cases.length}）` }]} value={only} set={setOnly}/>
    <div className={base.vizControls}><button type="button" onClick={() => { setId(explorer.version); setAgainst(explorer.against); setOnly('broken'); }}><RotateCcw size={14} aria-hidden/>恢復預設設定</button></div>
    <div className={styles.note} aria-live="polite">
      <p>{version.label}答對 {r.now.right} 題，{other.label}答對 {r.before.right} 題。{id === against ? '和自己比，沒有改變。' : `修好 ${movedTo(r, 'fixed')} 題，弄壞 ${movedTo(r, 'broken')} 題。`}</p>
      <p>{r.blocked.length ? `弄壞了必過的第 ${r.blocked.map(c => c.id).join('、')} 題，不能發布。` : r.release ? '沒有弄壞必過的題目，總分也沒有變低，可以發布。' : '總分變低，不能發布。'}</p>
    </div>
    <p className={base.muted}>{version.label}改了什麼：{version.changed}</p>
    <div className={styles.tableWrap} tabIndex={0} role="region" aria-label="每一類答對幾題">
      <table className={`${styles.table} ${styles.phrases}`}><caption>每一類答對幾題</caption>
        <thead><tr><th scope="col">類別</th>{explorer.versions.map(v => <th key={v.id} scope="col">{v.label}</th>)}</tr></thead>
        <tbody>{kinds.map(k => <tr key={k}><th scope="row">{k}（{explorer.cases.filter(c => c.kind === k).length}）</th>{explorer.versions.map(v => <td key={v.id}>{report(explorer, v.id).rows.filter(x => x.case.kind === k && x.right).length}</td>)}</tr>)}
          <tr><th scope="row">合計（{explorer.cases.length}）</th>{explorer.versions.map(v => <td key={v.id}>{report(explorer, v.id).right}</td>)}</tr></tbody>
      </table>
    </div>
    {shown.length ? shown.map(x => <section key={x.now.case.id} aria-label={`第 ${x.now.case.id} 題`}>
      <h4 className={styles.subhead}>第 {x.now.case.id} 題，{MOVE[x.move]}：{x.now.case.question}</h4>
      <Asked row={x.now}/>
      <div className={styles.pair}><Answer row={x.before} passages={explorer.passages} label={other.label}/>{id !== against && <Answer row={x.now} passages={explorer.passages} label={version.label}/>}</div>
    </section>) : <p className={base.muted}>沒有這樣的題目。</p>}
  </div>;
}

function FaultsView({ explorer }: { explorer: FaultsExplorer }) {
  const [id, setId] = useState(explorer.version), [only, setOnly] = useState<Fault | 'all'>('all'), r = report(explorer, id), wrong = r.rows.length - r.right, rows = r.rows.filter(x => only === 'all' ? !x.right : x.fault === only), version = explorer.versions.find(v => v.id === id)!;
  return <div className={base.example} data-llm-explorer="faults">
    <Head x={explorer}/>
    <Choice name="看哪一版" all={explorer.versions.map(v => ({ value: v.id, label: v.label }))} value={id} set={setId}/>
    <Choice name="哪一種錯誤" all={[{ value: 'all' as const, label: `全部答錯的（${wrong}）` }, ...FAULTS.map(f => ({ value: f as Fault | 'all', label: `${FAULT[f]}（${r.faults[f]}）` }))]} value={only} set={setOnly}/>
    <div className={base.vizControls}><button type="button" onClick={() => { setId(explorer.version); setOnly('all'); }}><RotateCcw size={14} aria-hidden/>恢復預設設定</button></div>
    <div className={styles.note} aria-live="polite">
      <p>{version.label}：{r.rows.length} 題答對 {r.right} 題。取回率 {percent(r.recall)}，忠實度 {percent(r.faithful)}。</p>
      <p>答錯的 {wrong} 題裡，{FAULTS.map(f => `${FAULT[f]} ${r.faults[f]} 題`).join('，')}。</p>
    </div>
    {rows.length ? rows.map(x => <section key={x.case.id} aria-label={`第 ${x.case.id} 題`}>
      <h4 className={styles.subhead}>第 {x.case.id} 題：{x.case.question}</h4>
      <Asked row={x}/>
      <Answer row={x} passages={explorer.passages} label={version.label}/>
      <p className={base.muted}>{FAULT_TOLD[x.fault!]}</p>
    </section>) : <p className={base.muted}>沒有這種錯誤。</p>}
    <div className={styles.tableWrap} tabIndex={0} role="region" aria-label="每一題的結果">
      <table className={`${styles.table} ${styles.phrases}`}><caption>{version.label}：每一題的結果</caption>
        <thead><tr><th scope="col">題</th><th scope="col">取回率</th><th scope="col">忠實度</th><th scope="col">結果</th></tr></thead>
        <tbody>{r.rows.map(x => <tr key={x.case.id} data-near={only !== 'all' && x.fault === only || undefined}><th scope="row">{x.case.id}</th><td>{percent(x.recall)}</td><td>{percent(x.faithful)}</td><td>{x.right ? '答對' : `答錯，${FAULT[x.fault!]}`}</td></tr>)}</tbody>
      </table>
    </div>
  </div>;
}

export function GoldenExplorerView({ explorer }: { explorer: GoldenExplorer }) {
  return <LoadingGate>{explorer.view === 'regression' ? <RegressionView explorer={explorer}/> : <FaultsView explorer={explorer}/>}</LoadingGate>;
}
