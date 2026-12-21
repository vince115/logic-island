'use client';

import { useId, useState } from 'react';
import { ChevronLeft, ChevronRight, ListChecks, ListRestart, RotateCcw } from 'lucide-react';
import { END, graphRun, type GraphEvent, type GraphExplorer, type GraphNode, type GraphSettings, type GraphStep, type Value } from '@/lib/agent/graph';
import { LoadingGate } from './hydration-gate';
import { Choice } from './llm-choice';
import { Rich } from './rich';
import base from './curriculum.module.css';
import styles from './llm-explorer.module.css';

/*
 * AE2 `graph` (docs/curriculum/AG0_AGENT_CAPABILITY.md §5): steps that share a state, what is saved after each, and what a program that falls over,
 * or goes back on purpose, does a second time. The engine is src/lib/agent/graph.ts; what the steps find out is the lesson's.
 */
const OWN = '示意資料：每一步的結果、時間和 token 都是課程寫的，重做時會得到一樣的結果。真的模型重做一次，答案可能不同。';
const BY: Readonly<Record<GraphNode['by'], string>> = { model: '模型', tool: '工具', code: '程式' };
const say = (v: Value) => typeof v === 'number' ? v.toLocaleString('en-US') : v;
export function StateGraphExplorerView({ explorer }: { explorer: GraphExplorer }) {
  const menu = useId(), first = { crash: 0, from: -1, change: '', save: explorer.settings.save, key: explorer.settings.key };
  const [id, setId] = useState(explorer.case), [picked, setPicked] = useState<Omit<GraphSettings, 'crash' | 'from' | 'change'> & { crash: number; from: number; change: string }>(first), [at, setAt] = useState<number>();
  const c = explorer.cases.find(k => k.id === id)!, { save, key, crash, from, change } = picked, run = graphRun(explorer, id, { save, key, ...crash ? { crash } : {}, ...from >= 0 ? { from, ...change ? { change } : {} } : {} });
  const { events } = run, shown = at ?? events.length, whole = shown >= events.length, now = events[shown - 1], steps = events.flatMap(e => e.kind === 'step' ? [e] : []), plain = graphRun(explorer, id, { save: 'every', key: false }).events as GraphStep[];
  const set = (patch: Partial<typeof picked>) => { setPicked(old => ({ ...old, ...patch })); setAt(undefined); }, has = (s: GraphExplorer['switches'][number]) => explorer.switches.includes(s);
  const node = (n: string) => explorer.nodes.find(k => k.id === n)!, name = (n: string) => `「${node(n).label}」`, label = (f: string) => explorer.fields.find(k => k.id === f)!.label, go = (n: string) => n === END ? '就結束' : `去${name(n)}`, then = (n: string) => n === END ? '接著結束' : `接著${name(n)}`;
  const value = (f: string, state = now.state) => { const v = state[f]; return v === undefined ? '還沒有' : typeof v === 'object' ? v.join('、') : say(v); };
  const wrote = (e: GraphStep) => Object.entries(e.gave).map(([f, v]) => explorer.fields.find(k => k.id === f)!.list ? `${label(f)} 多了「${say(v)}」` : `${label(f)}：${say(v)}`).join('、') || '沒有';
  const why = (e: GraphStep) => { const way = node(e.node).next; if (typeof way === 'string') return then(e.next); const both = `${label(way.field)} ${value(way.field, e.state)} ${e.took === 'yes' ? '沒有超過' : '大於'} ${label(way.upTo)} ${value(way.upTo, e.state)}`; return `${both}，${e.took === 'over' ? `已經是第 ${way.most} 次，` : ''}${go(e.next)}`; };
  const back = (e: Extract<GraphEvent, { kind: 'resume' }>, i: number) => {
    const next = events[i + 1], onto = next?.kind === 'step' ? name(next.node) : '', saved = e.from ? `第 ${e.from} 步之後` : '最前面', as = e.change ? `，改成「${explorer.changes!.find(k => k.id === e.change)!.label}」` : '';
    return crash ? e.from ? `重新啟動：讀回${saved}的存檔，從${onto}接著做。` : '重新啟動：沒有存檔，從頭開始。' : onto ? `回到${saved}的存檔${as}，從${onto}再走一次。` : `回到${saved}的存檔：後面沒有步驟，什麼都不會做。`;
  };
  const done = Object.entries(run.effects).map(([n, times]) => { const more = times - steps.filter(s => s.node === n && !s.again).length; return `${node(n).effect} ${times} 次${more ? `（多了 ${more} 次）` : ''}`; }).join('、');
  const select = (text: string, v: string, options: readonly (readonly [string, string])[], pick: (v: string) => void) => <><label htmlFor={`${menu}-${text}`}>{text}</label><div><select id={`${menu}-${text}`} className={styles.select} value={v} onChange={e => pick(e.target.value)}>{options.map(([k, t]) => <option key={k} value={k}>{t}</option>)}</select></div></>;
  return <LoadingGate><div className={base.example} data-agent-explorer="graph">
    <h3>{explorer.title}</h3>
    <p className={base.muted}><Rich text={explorer.description}/></p>
    <p className={styles.illustrative}>{OWN}</p>
    <p className={styles.plain}>{explorer.request}</p>
    {explorer.cases.length > 1 && <Choice name="狀況" all={explorer.cases.map(k => ({ value: k.id, label: k.label }))} value={id} set={v => { setId(v); set({ crash: 0, from: -1, change: '' }); }}/>}
    {(has('crash') || has('from')) && <div className={styles.controls}>
      {has('crash') && select('程式在哪裡當掉', String(crash), [['0', '不會當掉'], ...plain.map((e, i) => [String(i + 1), `第 ${i + 1} 步${name(e.node)}做完，還沒存檔`] as const)], v => set({ crash: Number(v) }))}
      {has('from') && select('回到哪一個存檔', String(from), [['-1', '不回去'], ['0', '最前面'], ...plain.map((e, i) => [String(i + 1), `第 ${i + 1} 步${name(e.node)}之後`] as const)], v => set(Number(v) < 0 ? { from: -1, change: '' } : { from: Number(v) }))}
      {has('from') && from >= 0 && !!explorer.changes?.length && select('改掉什麼', change, [['', '什麼都不改'], ...explorer.changes.map(k => [k.id, k.label] as const)], v => set({ change: v }))}
    </div>}
    {has('save') && <Choice name="存檔" all={[{ value: 'every', label: '每一步之後都存' }, { value: 'none', label: '不存檔' }]} value={save === 'none' ? 'none' : 'every'} set={v => set({ save: v as 'every' | 'none' })}/>}
    {has('key') && <Choice name="冪等鍵" all={[{ value: 'no', label: '不帶' }, { value: 'yes', label: '重做時帶同一把鍵' }]} value={key ? 'yes' : 'no'} set={v => set({ key: v === 'yes' })}/>}
    <div className={base.vizControls}>
      <button type="button" onClick={() => setAt(1)}><ListRestart size={14} aria-hidden/>從頭看</button>
      <button type="button" disabled={shown <= 1} onClick={() => setAt(shown - 1)}><ChevronLeft size={14} aria-hidden/>上一步</button>
      <button type="button" disabled={whole} onClick={() => setAt(shown + 1 >= events.length ? undefined : shown + 1)}><ChevronRight size={14} aria-hidden/>下一步</button>
      <button type="button" disabled={whole} onClick={() => setAt(undefined)}><ListChecks size={14} aria-hidden/>全部顯示</button>
      <button type="button" onClick={() => { setId(explorer.case); setPicked(first); setAt(undefined); }}><RotateCcw size={14} aria-hidden/>恢復預設設定</button>
    </div>
    <div className={styles.note} aria-live="polite">
      {!whole ? <p>第 {shown} 步，共 {events.length} 步：{now.kind === 'step' ? `${name(now.node)}。` : back(now, shown - 1)}</p> : <>
        <p>「{c.label}」：最後一步是{name(steps.at(-1)!.node)}。</p>
        <p>走了 {run.steps} 步，{run.seconds} 秒，{run.tokens.toLocaleString('en-US')} 個 token。{run.again > 0 && `其中重做了 ${run.again} 步。`}</p>
        <p>{done ? `在外面做的事：${done}。` : '在外面沒有做任何事。'}</p>
      </>}
    </div>
    <h4 className={styles.subhead}>現在的狀態</h4>
    <ul className={styles.ranking} data-graph-state>{explorer.fields.map(f => <li key={f.id}><strong>{f.label}</strong>：{value(f.id)}</li>)}</ul>
    <h4 className={styles.subhead}>經過</h4>
    <div className={styles.tableWrap} tabIndex={0} role="region" aria-label="經過">
      <table className={styles.table}><caption>每一步寫進狀態的內容，以及下一步為什麼是那裡。</caption>
        <thead><tr><th scope="col">步</th><th scope="col">節點</th><th scope="col">寫進狀態</th><th scope="col">下一步</th></tr></thead>
        <tbody>{events.slice(0, shown).map((e, i) => e.kind === 'resume' ? <tr key={i}><td colSpan={4}><strong>{back(e, i)}</strong></td></tr>
          : <tr key={i}><th scope="row">{steps.indexOf(e) + 1}</th><td>{node(e.node).label}{e.again && '（重做）'}</td><td>{wrote(e)}{e.effect && `。${e.effect === 'done' ? `在外面做了：${node(e.node).effect}` : '對方認得這把鍵，沒有再做一次'}`}</td><td>{e.lost ? <strong>程式當掉，這一步沒有存檔</strong> : why(e)}</td></tr>)}</tbody>
      </table>
    </div>
    <details className={base.details}><summary>這張圖的節點（{explorer.nodes.length}）</summary>
      <ul className={styles.ranking}>{explorer.nodes.map(n => <li key={n.id}>{n.label}（{BY[n.by]}，{n.seconds} 秒{n.tokens > 0 && `，${n.tokens.toLocaleString('en-US')} 個 token`}）。{n.effect && `在外面做的事：${n.effect}。`}{typeof n.next === 'string' ? then(n.next) : `${label(n.next.field)} 沒有超過 ${label(n.next.upTo)}，${go(n.next.yes)}；超過，${go(n.next.no)}${n.next.over === undefined ? '' : `；第 ${n.next.most} 次還是超過，${go(n.next.over)}`}`}。</li>)}</ul>
    </details>
  </div></LoadingGate>;
}
