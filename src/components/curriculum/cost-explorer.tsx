'use client';

import { useState } from 'react';
import { ChevronLeft, ChevronRight, ListChecks, ListRestart, RotateCcw } from 'lucide-react';
import { costRun, costTotals, END_WORDS, PICK_WORDS, PICKS, TIER_WORDS, TOOLS_WORDS, type CostExplorer, type CostSettings } from '@/lib/agent/cost';
import { LoadingGate } from './hydration-gate';
import { Choice } from './llm-choice';
import { Rich } from './rich';
import base from './curriculum.module.css';
import styles from './llm-explorer.module.css';

/*
 * AE1 `cost` (docs/curriculum/AG0_AGENT_CAPABILITY.md §5): every call of a model and of a tool in one task, in points and in seconds. The engine is
 * src/lib/agent/cost.ts: the prices, the speeds and the steps are the lesson's own; what the settings do to them is worked out.
 */
const OWN = '示意資料：價格（點）、速度、每一步的 token 數和做什麼，都是課程寫的，沒有呼叫任何模型，也沒有真的收費。快取的壽命這裡設成 60 秒，比真實的短很多，才看得出過期的樣子。每一件任務都從沒有快取開始算。';
const n = (v: number) => v.toLocaleString('en-US'), sec = (ms: number) => (ms / 1000).toFixed(1);
export function CostExplorerView({ explorer }: { explorer: CostExplorer }) {
  const [id, setId] = useState(explorer.case), [set, setSet] = useState<CostSettings>(explorer.settings), [at, setAt] = useState<number>();
  const c = explorer.cases.find(k => k.id === id)!, run = costRun(explorer, id, set), shown = at ?? run.calls.length, whole = shown >= run.calls.length, has = (k: typeof explorer.switches[number]) => explorer.switches.includes(k);
  const change = (patch: Partial<CostSettings>) => { setSet(old => ({ ...old, ...patch })); setAt(undefined); };
  const step = (s: string) => c.steps.find(k => k.id === s)!, tool = (t: string) => explorer.tools.find(k => k.id === t)!, name = (s: string) => `「${step(s).label}」`;
  const variants = [
    ...has('cache') ? [{ label: set.cache ? '關掉提示快取' : '開啟提示快取', set: { ...set, cache: !set.cache } }] : [],
    ...has('pick') ? PICKS.filter(p => p !== set.pick).map(p => ({ label: `改成：${PICK_WORDS[p]}`, set: { ...set, pick: p } })) : [],
    ...has('tools') ? [{ label: set.tools === 'parallel' ? '工具改成一個一個執行' : '工具改成同時執行', set: { ...set, tools: set.tools === 'parallel' ? 'serial' as const : 'parallel' as const } }] : [],
    ...has('check') ? [{ label: set.check ? '不核對答案' : '核對答案，錯了重做', set: { ...set, check: !set.check } }] : [],
  ].map(v => ({ ...v, run: costRun(explorer, id, v.set) }));
  const now = costTotals(explorer, set);
  return <LoadingGate><div className={base.example} data-agent-explorer="cost">
    <h3>{explorer.title}</h3>
    <p className={base.muted}><Rich text={explorer.description}/></p>
    <p className={styles.illustrative}>{OWN}</p>
    <p className={styles.plain}>要做的事：{explorer.request}</p>
    {explorer.cases.length > 1 && <Choice name="任務" all={explorer.cases.map(k => ({ value: k.id, label: k.label }))} value={id} set={v => { setId(v); setAt(undefined); }}/>}
    {has('cache') && <Choice name="提示快取" all={[{ value: 'no', label: '關' }, { value: 'yes', label: '開' }]} value={set.cache ? 'yes' : 'no'} set={v => change({ cache: v === 'yes' })}/>}
    {has('pick') && <Choice name="用哪一種模型" all={PICKS.map(value => ({ value, label: PICK_WORDS[value] }))} value={set.pick} set={v => change({ pick: v })}/>}
    {has('tools') && <Choice name="同一步的工具" all={(['parallel', 'serial'] as const).map(value => ({ value, label: TOOLS_WORDS[value] }))} value={set.tools} set={v => change({ tools: v })}/>}
    {has('check') && <Choice name="答案出來以後" all={[{ value: 'yes', label: '程式核對，錯了重做' }, { value: 'no', label: '不核對' }]} value={set.check ? 'yes' : 'no'} set={v => change({ check: v === 'yes' })}/>}
    {has('limits') && <Choice name="回合上限" all={explorer.rounds.map(v => ({ value: v, label: `${v} 次` }))} value={set.rounds} set={v => change({ rounds: v })}/>}
    {has('limits') && <Choice name="預算上限" all={explorer.budgets.map(v => ({ value: v, label: `${n(v)} 點` }))} value={set.budget} set={v => change({ budget: v })}/>}
    <div className={base.vizControls}>
      <button type="button" onClick={() => setAt(1)}><ListRestart size={14} aria-hidden/>從頭看</button>
      <button type="button" disabled={shown <= 1} onClick={() => setAt(shown - 1)}><ChevronLeft size={14} aria-hidden/>上一步</button>
      <button type="button" disabled={whole} onClick={() => setAt(shown + 1 >= run.calls.length ? undefined : shown + 1)}><ChevronRight size={14} aria-hidden/>下一步</button>
      <button type="button" disabled={whole} onClick={() => setAt(undefined)}><ListChecks size={14} aria-hidden/>全部顯示</button>
      <button type="button" onClick={() => { setId(explorer.case); setSet(explorer.settings); setAt(undefined); }}><RotateCcw size={14} aria-hidden/>恢復預設設定</button>
    </div>
    <div className={styles.note} aria-live="polite">
      {!whole ? <p>第 {shown} 次呼叫，共 {run.calls.length} 次：{name(run.calls[shown - 1].step)}，{TIER_WORDS[run.calls[shown - 1].tier]}{run.calls[shown - 1].redo && '（重做）'}，費用 {n(run.calls[shown - 1].cost)} 點。</p> : <>
        <p>「{c.label}」：{END_WORDS[run.end]}{run.stoppedAt && `（停在${name(run.stoppedAt)}）`}。{run.wrongAt && `小模型在${name(run.wrongAt)}做錯了，${set.check ? `程式核對後，從那一步重做，多呼叫 ${run.redone} 次。` : '沒有人核對，錯的答案就送出去了。'}`}</p>
        <p>呼叫 {run.calls.length} 次，讀進 {n(run.input)} 個 token（其中 {n(run.cached)} 個從快取讀），寫出 {n(run.output)} 個，共花 {n(run.cost)} 點。</p>
        <p>共 {sec(run.ms)} 秒：模型讀輸入 {sec(run.read)} 秒，產生輸出 {sec(run.write)} 秒，等工具 {sec(run.wait)} 秒。</p>
      </>}
    </div>
    <h4 className={styles.subhead}>每一次呼叫</h4>
    <div className={styles.tableWrap} tabIndex={0} role="region" aria-label="每一次呼叫">
      <table className={styles.table}><caption>每一次呼叫模型：從第幾秒開始、做哪一步、用哪個模型、讀進多少、從快取讀多少、寫出多少，花多少點。</caption>
        <thead><tr><th scope="col">次</th><th scope="col">開始（秒）</th><th scope="col">步驟</th><th scope="col">模型</th><th scope="col">讀進</th><th scope="col">從快取讀</th><th scope="col">寫出</th><th scope="col">點數</th><th scope="col">讀加寫（秒）</th><th scope="col">等工具（秒）</th></tr></thead>
        <tbody>{run.calls.slice(0, shown).map((k, i) => <tr key={i}><th scope="row">{i + 1}</th><td className={styles.num}>{sec(k.at)}</td><td className={styles.words}>{step(k.step).label}{k.redo && '（重做）'}</td><td className={styles.num}>{TIER_WORDS[k.tier]}</td><td className={styles.num}>{n(k.input)}</td><td className={styles.num}>{n(k.cached)}</td><td className={styles.num}>{n(k.output)}</td><td className={styles.num}>{n(k.cost)}</td><td className={styles.num}>{sec(k.read + k.write)}</td><td className={styles.words}>{k.tools.length ? `${sec(k.wait)}（${k.tools.map(t => tool(t).label).join('、')}）` : '沒有工具'}</td></tr>)}</tbody>
      </table>
    </div>
    <h4 className={styles.subhead}>只改一個設定，會怎樣</h4>
    <div className={styles.tableWrap} tabIndex={0} role="region" aria-label="只改一個設定">
      <table className={styles.table}><caption>同一件任務，其他設定不變，只換一個。</caption>
        <thead><tr><th scope="col">設定</th><th scope="col">結果</th><th scope="col">呼叫</th><th scope="col">點數</th><th scope="col">秒</th></tr></thead>
        <tbody>{[{ label: '現在這個設定', run }, ...variants].map(v => <tr key={v.label}><th scope="row">{v.label}</th><td>{END_WORDS[v.run.end]}</td><td>{v.run.calls.length}</td><td className={styles.num}>{n(v.run.cost)}</td><td className={styles.num}>{sec(v.run.ms)}</td></tr>)}</tbody>
      </table>
    </div>
    <h4 className={styles.subhead}>全部的任務合起來</h4>
    <div className={styles.tableWrap} tabIndex={0} role="region" aria-label="全部的任務">
      <table className={styles.table}><caption>用現在的設定，每一件任務各做一次。</caption>
        <thead><tr><th scope="col">任務</th><th scope="col">結果</th><th scope="col">呼叫</th><th scope="col">點數</th><th scope="col">秒</th></tr></thead>
        <tbody>{explorer.cases.map(k => { const r = costRun(explorer, k.id, set); return <tr key={k.id}><th scope="row">{k.label}</th><td>{END_WORDS[r.end]}</td><td>{r.calls.length}</td><td className={styles.num}>{n(r.cost)}</td><td className={styles.num}>{sec(r.ms)}</td></tr>; })}</tbody>
      </table>
    </div>
    <p className={base.muted}>做完而且正確的有 {now.right}／{explorer.cases.length} 件，共 {n(now.cost)} 點，最慢的一件 {sec(now.slowest)} 秒。</p>
    <details className={base.details}><summary>這一件任務的步驟與工具（{c.steps.length} 步）</summary>
      <ul className={styles.ranking}>{c.steps.map(k => <li key={k.id}>{k.label}：模型寫出 {n(k.writes)} 個 token{k.hard && '；小模型做這一步會出錯'}。{k.tools.length ? `接著用：${k.tools.map(t => `${tool(t).label}（${tool(t).seconds} 秒，結果 ${n(tool(t).tokens)} 個 token，${tool(t).parallel ? '可以同時做' : '不能和別的同時做'}）`).join('；')}。` : '沒有工具。'}</li>)}</ul>
    </details>
  </div></LoadingGate>;
}
