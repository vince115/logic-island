'use client';

import { useMemo, useState } from 'react';
import { ChevronLeft, ChevronRight, ListChecks, ListRestart, RotateCcw } from 'lucide-react';
import { BY_WORDS, changedRows, DONE_WORDS, END_WORDS, runOf, totals, waysOf, type Args, type Cell, type Row, type CompareExplorer, type Step } from '@/lib/agent/run';
import { LoadingGate } from './hydration-gate';
import { Choice } from './llm-choice';
import { Rich } from './rich';
import base from './curriculum.module.css';
import styles from './llm-explorer.module.css';

/*
 * AE1 (docs/curriculum/AG0_AGENT_CAPABILITY.md §5): the same request done by a fixed flow and by an agent, step by step. The engine is
 * src/lib/agent/run.ts. Its model is a table of rules written by the course, and the page says so.
 */
const OWN = '示意資料：這裡的「模型」是課程寫好的規則，不是真的模型；token 和秒數也是示意。它說明步驟怎麼進行，不能證明哪一種做法比較好。';
const said = (v: Cell) => typeof v === 'boolean' ? v ? '是' : '否' : String(v);
const fields = (row: Row) => Object.entries(row).map(([k, v]) => `${k}：${said(v)}`).join('，');
const callText = (tool: string, args: Args) => `${tool}(${Object.entries(args).map(([k, v]) => `${k}=${said(v)}`).join(', ')})`;
function StepText({ step }: { step: Step }) {
  if (step.by === 'model') return <><strong>{BY_WORDS.model}</strong>：{step.text}{step.say !== undefined && <>回覆：「{step.say}」</>} <span className={base.muted}>（讀 {step.input} 個 token，寫 {step.output} 個）</span></>;
  if (step.by === 'program') return <><strong>{BY_WORDS.program}</strong>：{step.text}</>;
  const { result } = step;
  return <><strong>{BY_WORDS.tool}</strong>：<code>{callText(step.tool, step.args)}</code> <span className={base.muted}>（{step.chosen === 'model' ? '模型決定要用' : '流程寫好要用'}）</span><br/>
    {!result.ok ? `拒絕：${result.error}` : result.rows.length ? result.rows.map(r => fields(r)).join('；') : '什麼都沒找到'}</>;
}

export function RunExplorerView({ explorer }: { explorer: CompareExplorer }) {
  const [id, setId] = useState(explorer.case), [way, setWay] = useState(explorer.way), [at, setAt] = useState<number>();
  const ways = waysOf(explorer), runs = useMemo(() => new Map(waysOf(explorer).flatMap(w => explorer.cases.map(c => [`${w.id} ${c.id}`, runOf(explorer, w.id, c.id)] as const))), [explorer]);
  const task = explorer.cases.find(c => c.id === id)!, run = runs.get(`${way} ${id}`)!, label = ways.find(w => w.id === way)!.label, sum = totals(run), shown = at ?? run.steps.length, changed = changedRows(explorer.world, run.world);
  // Another case or way is another run: it is shown whole again.
  const choose = <T,>(set: (v: T) => void) => (v: T) => { set(v); setAt(undefined); };
  return <LoadingGate><div className={base.example} data-agent-explorer="compare">
    <h3>{explorer.title}</h3>
    <p className={base.muted}><Rich text={explorer.description}/></p>
    <p className={styles.illustrative}>{OWN}</p>
    <Choice name="讀者的要求" all={explorer.cases.map(c => ({ value: c.id, label: c.label }))} value={id} set={choose(setId)}/>
    <Choice name="誰決定下一步" all={ways.map(w => ({ value: w.id, label: w.label }))} value={way} set={choose(setWay)}/>
    <p className={styles.plain}>{task.text}</p>
    <p className={base.muted}>要做到：{task.wants}</p>
    <div className={base.vizControls}>
      <button type="button" onClick={() => setAt(1)}><ListRestart size={14} aria-hidden/>從第一步看</button>
      <button type="button" disabled={shown <= 1} onClick={() => setAt(shown - 1)}><ChevronLeft size={14} aria-hidden/>上一步</button>
      <button type="button" disabled={shown >= run.steps.length} onClick={() => setAt(shown + 1)}><ChevronRight size={14} aria-hidden/>下一步</button>
      <button type="button" disabled={shown >= run.steps.length} onClick={() => setAt(undefined)}><ListChecks size={14} aria-hidden/>全部顯示</button>
      <button type="button" onClick={() => { setId(explorer.case); setWay(explorer.way); setAt(undefined); }}><RotateCcw size={14} aria-hidden/>恢復預設設定</button>
    </div>
    <div className={styles.note} aria-live="polite">
      {shown < run.steps.length ? <p>第 {shown} 步，共 {run.steps.length} 步。輪到：{BY_WORDS[run.steps[shown - 1].by]}。</p>
        : <><p>{label}，「{task.label}」：{DONE_WORDS[run.done ? 1 : 0]}。結束的原因：{END_WORDS[run.end]}。</p>
          <p>問模型 {sum.models} 次，用工具 {sum.tools} 次，共 {sum.tokens.toLocaleString('en-US')} 個 token、{sum.seconds} 秒。</p></>}
    </div>
    <h4 className={styles.subhead}>經過</h4>
    <ol className={styles.ranking}>{run.steps.slice(0, shown).map((s, i) => <li key={i}><StepText step={s}/></li>)}</ol>
    {shown >= run.steps.length && <><h4 className={styles.subhead}>資料表最後的改變</h4>
      {changed.length ? <ul className={styles.ranking}>{changed.map(c => <li key={`${c.table} ${c.id}`}>「{c.table}」{c.added ? '多了' : '改了'}一列（{c.id}）：{fields(c.row)}</li>)}</ul> : <p className={base.muted}>沒有任何改變。</p>}
      <p className={base.muted}>有沒有做到，是程式看這些資料判斷的，不是看模型怎麼說。</p></>}
    <div className={styles.tableWrap} tabIndex={0} role="region" aria-label="每一種要求的結果">
      <table className={styles.table}><caption>每一種要求的結果</caption>
        <thead><tr><th scope="col">要求</th>{ways.map(w => <th key={w.id} scope="col">{w.label}</th>)}</tr></thead>
        <tbody>{explorer.cases.map(c => <tr key={c.id}><th scope="row">{c.label}</th>{ways.map(w => { const r = runs.get(`${w.id} ${c.id}`)!, t = totals(r); return <td key={w.id}>{DONE_WORDS[r.done ? 1 : 0]}<br/><span className={base.muted}>{t.tokens.toLocaleString('en-US')} token，{t.seconds} 秒</span></td>; })}</tr>)}
          <tr><th scope="row">做到幾種</th>{ways.map(w => <td key={w.id}>{explorer.cases.filter(c => runs.get(`${w.id} ${c.id}`)!.done).length}</td>)}</tr></tbody>
      </table>
    </div>
  </div></LoadingGate>;
}
