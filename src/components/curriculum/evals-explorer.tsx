'use client';

import { useMemo, useState } from 'react';
import { RotateCcw } from 'lucide-react';
import { changes, checkVersion, passedCount, ruleNames, ruleText, type Change, type EvalExplorer } from '@/lib/llm/evals';
import { LoadingGate } from './hydration-gate';
import { Choice } from './llm-choice';
import { Rich } from './rich';
import base from './curriculum.module.css';
import styles from './llm-explorer.module.css';

/*
 * ENG-LLM-D (docs/curriculum/LLM10_APPLICATION_ENGINES.md §5 D): versions of a prompt on the same cases. The engine is src/lib/llm/evals.ts.
 * The answers are the course's own, so it shows how to compare prompts and never which way of writing one is better: the page says so.
 */
const OWN = '示意資料：提示和每一份回應都由課程撰寫，不是任何模型的輸出。這裡練習的是怎麼比較，不能證明哪一種寫法比較好。';
const CHANGE: Readonly<Record<Change, string>> = { better: '變好', worse: '變差', same: '沒有改變' };
type Filter = 'all' | 'failed' | 'changed';

export function EvalsExplorerView({ explorer }: { explorer: EvalExplorer }) {
  const { cases, versions } = explorer;
  const [id, setId] = useState(explorer.version), [against, setAgainst] = useState(explorer.against), [filter, setFilter] = useState<Filter>('all');
  const all = useMemo(() => new Map(versions.map(v => [v.id, checkVersion(explorer, v.id)])), [explorer, versions]);
  const version = versions.find(v => v.id === id)!, other = versions.find(v => v.id === against)!, checked = all.get(id)!, moved = changes(explorer, against, id), names = ruleNames(explorer);
  const count = (c: Change) => moved.filter(m => m.change === c).length;
  const rows = checked.map((c, i) => ({ ...c, change: moved[i].change })).filter(c => filter === 'all' || (filter === 'failed' ? !c.passed : c.change !== 'same'));
  const options = versions.map(v => ({ value: v.id, label: v.label }));
  return <LoadingGate><div className={base.example} data-llm-explorer="versions">
    <h3>{explorer.title}</h3>
    <p className={base.muted}><Rich text={explorer.description}/></p>
    <p className={styles.illustrative}>{OWN}</p>
    <Choice name="看哪一版" all={options} value={id} set={setId}/>
    <Choice name="和哪一版比" all={options} value={against} set={setAgainst}/>
    <div className={base.vizControls}><button type="button" onClick={() => { setId(explorer.version); setAgainst(explorer.against); setFilter('all'); }}><RotateCcw size={14} aria-hidden/>恢復預設設定</button></div>
    <div className={styles.note} aria-live="polite">
      <p>{version.label}：{cases.length} 個情境通過 {passedCount(checked)} 個。{names.length > 1 && `只看一項時，${names.map(n => `「${n}」通過 ${passedCount(checked, n)} 個`).join('，')}。`}</p>
      <p>{id === against ? '和自己比，沒有改變。選另一版來比。' : `和${other.label}比：變好 ${count('better')} 個，變差 ${count('worse')} 個。`}</p>
    </div>
    <h4 className={styles.subhead}>{version.label}的提示</h4>
    <p className={base.muted}>改了什麼：{version.changed}</p>
    <pre className={styles.plain}>{version.prompt}</pre>
    <div className={styles.tableWrap} tabIndex={0} role="region" aria-label="每一版的結果">
      <table className={styles.table}><caption>每一版的結果</caption>
        <thead><tr><th scope="col">情境</th>{versions.map(v => <th key={v.id} scope="col">{v.label}</th>)}</tr></thead>
        <tbody>{cases.map((c, i) => <tr key={c.id}><th scope="row">{c.id}</th>{versions.map(v => <td key={v.id}>{all.get(v.id)![i].passed ? '通過' : '失敗'}</td>)}</tr>)}
          <tr><th scope="row">通過</th>{versions.map(v => <td key={v.id}>{passedCount(all.get(v.id)!)}</td>)}</tr></tbody>
      </table>
    </div>
    <h4 className={styles.subhead}>{version.label}的回應</h4>
    <Choice name="只看哪些" all={[{ value: 'all', label: `全部（${cases.length}）` }, { value: 'failed', label: `失敗（${cases.length - passedCount(checked)}）` }, { value: 'changed', label: `有改變（${count('better') + count('worse')}）` }]} value={filter} set={setFilter}/>
    {rows.length ? <div className={styles.pair}>{rows.map(({ case: c, answer, passed, broken, change }) => <section key={c.id} aria-label={`情境 ${c.id}`}>
      <h5 className={styles.subhead}>情境 {c.id}：{passed ? '通過' : '失敗'}{change !== 'same' && `（${CHANGE[change]}）`}</h5>
      <p className={base.muted}>輸入：{c.input}</p>
      <p className={styles.plain}>{answer}</p>
      <p className={base.muted}>正確答案：{c.expected}</p>
      {c.rules.map(r => <p key={`${r.name}${ruleText(r)}`} className={base.muted}>{broken.includes(r) ? <strong>不符合</strong> : '符合'}「{r.name}」：{ruleText(r)}</p>)}
    </section>)}</div> : <p className={base.muted}>{filter === 'failed' ? '這一版沒有失敗的情境。' : '沒有改變的情境。'}</p>}
  </div></LoadingGate>;
}
