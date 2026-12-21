'use client';

import { useState } from 'react';
import { RotateCcw } from 'lucide-react';
import { longOf, outputOf, picked, rightOnes, wordingOf, type AnyChoiceExplorer, type ChoiceExplorer, type OutputExplorer } from '@/lib/agent/choice';
import { LoadingGate } from './hydration-gate';
import { Choice } from './llm-choice';
import { Rich } from './rich';
import base from './curriculum.module.css';
import styles from './llm-explorer.module.css';

/* AE3 (docs/curriculum/AG0_AGENT_CAPABILITY.md §5): which tool is taken for a request, and what a tool gives back. The engine is src/lib/agent/choice.ts. */
export const ChoicesExplorerView = ({ explorer }: { explorer: AnyChoiceExplorer }) => explorer.view === 'choice' ? <ChoiceView explorer={explorer}/> : <OutputView explorer={explorer}/>;

const CHOICE_OWN = '示意資料：這裡只用一份小詞典比較字詞，選最像的工具。真的模型會讀整段說明和對話，結果不會完全一樣。';
function ChoiceView({ explorer }: { explorer: ChoiceExplorer }) {
  const [set, setSet] = useState(explorer.set), [versions, setVersions] = useState(explorer.start);
  const { tools } = explorer.sets.find(s => s.id === set)!, name = (tool: string) => wordingOf(explorer, versions, tool).name;
  return <LoadingGate><div className={base.example} data-agent-explorer="choice">
    <h3>{explorer.title}</h3>
    <p className={base.muted}><Rich text={explorer.description}/></p>
    <p className={styles.illustrative}>{CHOICE_OWN}</p>
    {explorer.sets.length > 1 && <Choice name="工具組" all={explorer.sets.map(s => ({ value: s.id, label: s.label }))} value={set} set={setSet}/>}
    {tools.map(id => explorer.tools.find(t => t.id === id)!).filter(t => t.versions.length > 1).map(t => <Choice key={t.id} name={`「${t.label}」的寫法`} all={t.versions.map(v => ({ value: v.id, label: v.label }))} value={versions[t.id]} set={v => setVersions(old => ({ ...old, [t.id]: v }))}/>)}
    <div className={base.vizControls}><button type="button" onClick={() => { setSet(explorer.set); setVersions(explorer.start); }}><RotateCcw size={14} aria-hidden/>恢復預設設定</button></div>
    <div className={styles.note} aria-live="polite"><p>選對 {rightOnes(explorer, set, versions)}／{explorer.requests.length} 個要求。名稱和說明共 {longOf(explorer, set, versions)} 個字。</p></div>
    <h4 className={styles.subhead}>模型讀到的工具</h4>
    <ul className={styles.ranking}>{tools.map(id => { const v = wordingOf(explorer, versions, id); return <li key={id}><code>{v.name}</code>：{v.description}</li>; })}</ul>
    <h4 className={styles.subhead}>每個要求選到哪一個</h4>
    <ol className={styles.ranking}>{explorer.requests.map(r => {
      const p = picked(explorer, set, versions, r.id), [first, second] = p.scores;
      return <li key={r.id}>「{r.text}」{p.tool !== undefined ? <>→ <code>{name(p.tool)}</code>（{first.score.toFixed(2)}）。<strong>{p.right ? '選對' : '選錯'}</strong>。{second && <span className={base.muted}>第二名：{name(second.tool)}（{second.score.toFixed(2)}）。</span>}</>
        : <><strong>分不出來</strong>：{first.score > 0 ? `${name(first.tool)} 和 ${name(second.tool)} 一樣像。` : '沒有一個工具的說明提到這件事。'}</>}</li>;
    })}</ol>
    <details className={base.details}><summary>小詞典認得的詞（{Object.keys(explorer.words).length}）</summary><p>{Object.keys(explorer.words).join('、')}</p></details>
  </div></LoadingGate>;
}

const OUTPUT_OWN = '示意資料：token 數是課程寫的近似值。真的數字要用你的模型的計數工具量。';
function OutputView({ explorer }: { explorer: OutputExplorer }) {
  const [chosen, setChosen] = useState(explorer.start), [rows, setRows] = useState(explorer.row);
  const { tokens, answers } = outputOf(explorer, chosen, rows), shown = explorer.fields.filter(f => chosen.includes(f.id));
  const missing = (q: OutputExplorer['questions'][number]) => { const without = q.needs.filter(n => !chosen.includes(n)); return without.length ? `缺少 ${without.join('、')}` : `要看到全部 ${explorer.found} 筆`; };
  return <LoadingGate><div className={base.example} data-agent-explorer="output">
    <h3>{explorer.title}</h3>
    <p className={base.muted}><Rich text={explorer.description}/></p>
    <p className={styles.illustrative}>{OUTPUT_OWN}</p>
    <Choice name="最多回傳幾筆" all={explorer.rows.map(n => ({ value: n, label: `${n} 筆` }))} value={rows} set={setRows}/>
    <div role="group" aria-label="回傳哪些欄位">{explorer.fields.map(f => <label key={f.id} className={styles.check}><input type="checkbox" checked={chosen.includes(f.id)} onChange={e => { const on = e.target.checked; setChosen(old => on ? [...old, f.id] : old.filter(k => k !== f.id)); }}/><span><code>{f.id}</code>，例如 <code>{f.sample}</code>，每筆 {f.tokens} 個 token</span></label>)}</div>
    <div className={base.vizControls}><button type="button" onClick={() => { setChosen(explorer.start); setRows(explorer.row); }}><RotateCcw size={14} aria-hidden/>恢復預設設定</button></div>
    <div className={styles.note} aria-live="polite"><p>一次回傳 {Math.min(rows, explorer.found)} 筆，共 {tokens.toLocaleString('en-US')} 個 token。做得到 {answers.length}／{explorer.questions.length} 件事。</p></div>
    <p className={base.muted}>每一筆的樣子：<code>{`{${shown.map(f => `"${f.id}": "${f.sample}"`).join(', ')}}`}</code></p>
    <h4 className={styles.subhead}>模型接下來要做的事</h4>
    <ul className={styles.ranking}>{explorer.questions.map(q => <li key={q.id}>{q.text}：{answers.includes(q.id) ? <strong>做得到</strong> : <><strong>做不到</strong>，{missing(q)}</>}。</li>)}</ul>
  </div></LoadingGate>;
}
