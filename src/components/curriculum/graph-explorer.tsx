'use client';

import { useState } from 'react';
import { StepForward } from 'lucide-react';
import { shownLarge } from '@/lib/ml/chart';
import { GRAPH_COLUMNS, type GraphExplorer, type GraphView, type NamedGraph } from '@/lib/ml/learn';
import { backwardGraph, isInput, measuredSlope, pathsFrom, runGraph, tangents, type GraphNode, type GraphOp, type GraphRun, type GraphSpec } from '@/lib/ml/graph';
import { Choose, ExplorerFrame, Range, W, within } from './ml-parts';
import { Table } from './net-parts';
import base from './curriculum.module.css';
import styles from './ml-explorer.module.css';

/*
 * ENG-DL2 (DE3, docs/curriculum/DL2A_GRAPH_TRAINING_ENGINE.md): an expression as a graph. Every number is worked out here
 * by src/lib/ml/graph.ts from the inputs the reader sets.
 */
const VIEW_LABEL: Record<GraphView, string> = { values: '值與局部梯度', backward: '往回傳', forward: '往前傳', check: '用差分檢查' };
const num = (v: number) => Number.isFinite(v) ? shownLarge(v, 2) : '沒有值', factor = (v: number) => v < 0 ? `(${num(v)})` : num(v);
const WRITTEN: Record<GraphOp, (a: string, b: string) => string> = { add: (a, b) => `${a} + ${b}`, sub: (a, b) => `${a} − ${b}`, mul: (a, b) => `${a} × ${b}`, square: a => `${a}²`, exp: a => `e 的 ${a} 次方`, ln: a => `ln ${a}`, sigmoid: a => `sigmoid(${a})`, tanh: a => `tanh(${a})`, relu: a => `ReLU(${a})` };
const written = (n: GraphNode) => isInput(n) ? '輸入' : WRITTEN[n.op](n.from[0], n.from[1]);

export function GraphExplorerView({ explorer: x }: { explorer: GraphExplorer }) {
  const [view, setView] = useState<GraphView>(x.views[0]), [index, setIndex] = useState(0);
  return <ExplorerFrame kind="graph" {...x} dataset={undefined} labels={VIEW_LABEL} view={view} setView={setView} restore={() => setIndex(0)}>
    {x.graphs.length > 1 && <div className={styles.controls}><Choose label="計算圖" value={String(index)} options={x.graphs.map((g, i) => ({ id: String(i), label: g.label }))} set={v => setIndex(Number(v))}/></div>}
    <OneGraph key={index} g={x.graphs[index]} view={view}/>
  </ExplorerFrame>;
}
function OneGraph({ g, view }: { g: NamedGraph; view: GraphView }) {
  const inputs = g.graph.nodes.filter(isInput), [set, setSet] = useState<Record<string, number>>(() => Object.fromEntries(inputs.map(n => [n.id, n.value])));
  // With the reader's numbers in place of the lesson's, so that the differences are taken around them too.
  const graph: GraphSpec = { nodes: g.graph.nodes.map(n => isInput(n) ? { ...n, value: set[n.id] } : n) }, run = runGraph(graph);
  const props = { g, graph, run };
  return <>
    <div className={styles.controls}>{inputs.map(n => <Range key={n.id} label={n.id} shown={num(set[n.id])} {...g.input[n.id]} value={set[n.id]} set={v => setSet(old => ({ ...old, [n.id]: v }))}/>)}</div>
    {view === 'values' ? <ValuesView {...props}/> : view === 'backward' ? <BackwardView key={JSON.stringify(set)} {...props}/> : view === 'forward' ? <ForwardView {...props}/> : <CheckView {...props}/>}
  </>;
}
interface ViewProps { g: NamedGraph; graph: GraphSpec; run: GraphRun }

// ---- the drawing --------------------------------------------------------------------------------------------------
const NODE_W = 54, NODE_H = 38, ROW = 66;
function Drawing({ g: { places }, graph, run, slopes, on, label }: ViewProps & { slopes?: (string | undefined)[]; /** Edges and nodes drawn strong. */ on?: { edges: number[]; nodes: number[] }; label: string }) {
  const at = graph.nodes.map(n => places[n.id]), columns = Math.max(...at.map(p => p[0])), top = Math.min(...at.map(p => p[1])), rows = Math.max(...at.map(p => p[1])) - top, H = rows * ROW + NODE_H + 30;
  const cx = (i: number) => NODE_W / 2 + 4 + (W - NODE_W - 8) * at[i][0] / Math.max(1, Math.min(columns, GRAPH_COLUMNS - 1)), cy = (i: number) => NODE_H / 2 + 6 + (at[i][1] - top) * ROW;
  return <svg className={styles.chart} viewBox={`0 0 ${W} ${H}`} role="img" aria-label={label}>
    {run.edges.map((e, k) => <line key={k} x1={cx(e.from) + NODE_W / 2} y1={cy(e.from)} x2={cx(e.to) - NODE_W / 2} y2={cy(e.to)} className={styles.wire} data-on={on?.edges.includes(k) || undefined}/>)}
    {graph.nodes.map((n, i) => <g key={n.id}>
      <rect x={cx(i) - NODE_W / 2} y={cy(i) - NODE_H / 2} width={NODE_W} height={NODE_H} rx={8} className={styles.node} data-on={on?.nodes.includes(i) || undefined}/>
      <text x={cx(i)} y={cy(i) - 4} textAnchor="middle" className={styles.name}>{n.id}</text><text x={cx(i)} y={cy(i) + 12} textAnchor="middle" className={styles.name}>{num(run.values[i])}</text>
      {slopes?.[i] !== undefined && <text x={cx(i)} y={cy(i) + NODE_H / 2 + 13} textAnchor="middle" className={styles.slope}>{slopes[i]}</text>}
    </g>)}
  </svg>;
}
const answer = (graph: GraphSpec) => graph.nodes[graph.nodes.length - 1].id;

// ---- values and local slopes --------------------------------------------------------------------------------------
function ValuesView(p: ViewProps) {
  const { graph, run } = p;
  return <>
    <Drawing {...p} label={`計算圖，共 ${graph.nodes.length} 個節點；每個節點的算式與值見下方表格`}/>
    <p className={base.muted}>方塊上面是節點的名字，下面是它的值。線從被用到的節點，連到用它的節點。</p>
    <Table name="每個節點的值" head={['節點', '算式', '值']} rows={graph.nodes.map((n, i) => [n.id, written(n), num(run.values[i])])}/>
    <p className={base.muted}>局部梯度：線左邊的節點增加一點點時，右邊那個節點跟著增加幾倍。</p>
    <Table name="每條線的局部梯度" head={['從', '到', '局部梯度']} rows={run.edges.map(e => [graph.nodes[e.from].id, graph.nodes[e.to].id, num(e.slope)])}/>
    <p className={styles.note} role="status" aria-live="polite">{answer(graph)} ＝ <strong>{num(run.values[run.values.length - 1])}</strong>。</p>
  </>;
}

// ---- backward -----------------------------------------------------------------------------------------------------
function BackwardView(p: ViewProps) {
  const { graph, run } = p, [k, setK] = useState(0), { steps, grads } = backwardGraph(run), last = graph.nodes.length - 1, id = (i: number) => graph.nodes[i].id, now = steps[k - 1], done = k === steps.length;
  const total = graph.nodes.map((_, i) => i === last ? 1 : steps.slice(0, k).findLast(s => s.edge.from === i)?.total);
  return <>
    <div className={base.vizControls}><button type="button" disabled={done} onClick={() => setK(k + 1)}><StepForward size={14} aria-hidden/>往回走一條線</button><button type="button" disabled={done} onClick={() => setK(steps.length)}>走到底</button><button type="button" disabled={!k} onClick={() => setK(0)}>重來</button></div>
    <Drawing {...p} slopes={total.map(t => t === undefined ? undefined : num(t))} on={now && { edges: [run.edges.indexOf(now.edge)], nodes: [now.edge.from] }} label={`往回傳了 ${k} 條線，共 ${steps.length} 條；傳到的梯度見下方表格`}/>
    <p className={base.muted}>方塊下面的粗體數字，是目前為止收到的梯度：{within(answer(graph)).trim()} 對那個節點的梯度。</p>
    <div className={styles.note} role="status" aria-live="polite">
      {!now ? <p>從最後一個節點開始：{answer(graph)} 對自己的梯度是 <strong>1</strong>。</p> : <p>{id(now.edge.to)} → {id(now.edge.from)}：{factor(now.arrived)} × {factor(now.edge.slope)} ＝ <strong>{num(now.sent)}</strong>。{now.total !== now.sent && <>{id(now.edge.from)} 已經從別條線收到 {num(now.total - now.sent)}，加起來是 <strong>{num(now.total)}</strong>。</>}</p>}
      {done && <p>走完了。只往回走一趟，{graph.nodes.filter(isInput).length} 個輸入的梯度都有了。</p>}
    </div>
    {k > 0 && <Table name="走過的線" head={['步', '從', '往回到', '收到的梯度', '局部梯度', '送出去']} rows={steps.slice(0, k).map((s, i) => [String(i + 1), id(s.edge.to), id(s.edge.from), num(s.arrived), num(s.edge.slope), num(s.sent)])}/>}
    {done && <Table name="每個輸入的梯度" head={['輸入', '值', `${answer(graph)} 的梯度`, '幾條路']} rows={graph.nodes.flatMap((n, i) => isInput(n) ? [[n.id, num(run.values[i]), num(grads[i]), String(pathsFrom(run, i).length)]] : [])}/>}
  </>;
}

// ---- forward ------------------------------------------------------------------------------------------------------
function ForwardView(p: ViewProps) {
  const { graph, run } = p, inputs = graph.nodes.flatMap((n, i) => isInput(n) ? [i] : []), [picked, setPicked] = useState(inputs[0]), t = tangents(run, picked), name = graph.nodes[picked].id;
  return <>
    <div className={styles.controls}><Choose label="追蹤哪一個輸入" value={String(picked)} options={inputs.map(i => ({ id: String(i), label: graph.nodes[i].id }))} set={v => setPicked(Number(v))}/></div>
    <Drawing {...p} slopes={t.map(num)} on={{ edges: run.edges.flatMap((e, k) => t[e.from] !== 0 ? [k] : []), nodes: [picked] }} label={`每個節點對${within(name)}的梯度，從左往右算；數字見下方表格`}/>
    <p className={base.muted}>方塊下面的粗體數字，是那個節點對{within(name)}的梯度。</p>
    <Table name={`每個節點對 ${name} 的梯度`} head={['節點', '怎麼算', '梯度']} rows={graph.nodes.map((n, i) => [n.id, isInput(n) ? i === picked ? '自己：1' : '不受影響：0' : run.edges.filter(e => e.to === i).map(e => `${factor(t[e.from])} × ${factor(e.slope)}`).join(' + '), num(t[i])])}/>
    <p className={styles.note} role="status" aria-live="polite">{answer(graph)} 對{within(name)}的梯度是 <strong>{num(t[t.length - 1])}</strong>。這一趟只得到一個輸入的梯度；{inputs.length} 個輸入要走 <strong>{inputs.length}</strong> 趟。</p>
  </>;
}

// ---- differences --------------------------------------------------------------------------------------------------
const WIDTHS = [0.5, 0.1, 0.01, 0.001];
function CheckView({ graph, run }: ViewProps) {
  const [h, setH] = useState(WIDTHS[1]), { grads } = backwardGraph(run), rows = graph.nodes.flatMap((n, i) => { if (!isInput(n)) return []; const measured = measuredSlope(graph, n.id, h); return [{ id: n.id, value: run.values[i], slope: grads[i], measured }]; });
  return <>
    <div className={styles.controls}><Choose label="往兩邊各移多少（h）" value={String(h)} options={WIDTHS.map(w => ({ id: String(w), label: String(w) }))} set={v => setH(Number(v))}/></div>
    <Table name="計算圖的梯度與差分" caption="差分 ＝（輸入多 h 時的答案 − 少 h 時的答案）÷ 2h" head={['輸入', '值', '計算圖的梯度', '差分', '相差']} rows={rows.map(r => [r.id, num(r.value), r.slope.toFixed(6), Number.isFinite(r.measured) ? r.measured.toFixed(6) : '沒有值', Number.isFinite(r.measured) ? Math.abs(r.slope - r.measured).toFixed(6) : '—'])}/>
    <p className={styles.note} role="status" aria-live="polite">每個輸入要把整張圖重算 2 次，{rows.length} 個輸入一共 <strong>{2 * rows.length}</strong> 次。</p>
  </>;
}
