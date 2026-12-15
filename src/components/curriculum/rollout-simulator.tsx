'use client';

import { Fragment, useId, useState } from 'react';
import { RotateCcw } from 'lucide-react';
import { parsePlan, planAnswer, scenarioFor } from '@/lib/devops/rollout-check';
import { simulateRollout, STRATEGY_KINDS, STRATEGY_LABEL, strategyIssues, strategyText, type MinuteRow, type RolloutResult, type RolloutScenario, type Strategy, type StrategyKind } from '@/lib/devops/rollout';
import { readShadow, shadowFieldsOf } from '@/lib/devops/shadow-form';
import type { RolloutExplorer } from '@/lib/devops/types';
import { Rich } from './rich';
import { ShadowFields, ShadowReport } from './shadow-view';
import { Stepper } from './visualizations';
import { LoadingGate } from './hydration-gate';
import base from './curriculum.module.css';
import styles from './devops-explorer.module.css';

/*
 * CICD-0 devops-explorer, D2: the rollout simulator (the deployment-simulator activity), computed as the deployment
 * history is (deployment-history.tsx). Each chart is an SVG with a title and a table holding the same numbers; every
 * control is a labelled form control, and the minute stepper answers the arrow keys.
 */

const ILLUSTRATIVE = '示意資料：由課程撰寫的教學模型，用來說明原理，不是任何真實團隊、服務或產品的數據。';
const n0 = (x: number) => x.toLocaleString('en-US');

const DEFAULT_PARAMS: Record<Exclude<StrategyKind, 'recreate'>, Record<string, string>> = {
  rolling: { maxSurge: '1', maxUnavailable: '0' },
  'blue-green': { verifyMinutes: '1', keepBlueMinutes: '3' },
  canary: { steps: '10/2, 50/2, 100/2' },
};
const initialParams = (st: Strategy): Record<StrategyKind, Record<string, string>> =>
  ({ recreate: {}, ...DEFAULT_PARAMS, ...(st.kind !== 'recreate' ? { [st.kind]: planAnswer(st) } : {}) });
/** The learner's strategy, or why it cannot be simulated. */
function readStrategy(kind: StrategyKind, params: Record<string, string>, instances: number): { strategy?: Strategy; issues: string[] } {
  if (kind === 'recreate') return { strategy: { kind }, issues: [] };
  const { strategy, messages } = parsePlan(kind, params);
  if (!strategy) return { issues: messages };
  const issues = strategyIssues(strategy, instances).map(i => i.zh);
  return issues.length ? { issues } : { strategy, issues };
}

const CW = 600, CH = 120, PL = 34, PR = 8, PT = 8, PB = 18;
type Segment = { value: number; className: string };
/** One stacked bar per minute; the selected minute is shaded. */
function StackedChart({ title, rows, max, segments, minute, target, unit }: {
  title: string; rows: MinuteRow[]; max: number; segments: (r: MinuteRow) => Segment[]; minute: number; target?: number; unit: string;
}) {
  const id = useId();
  const w = (CW - PL - PR) / rows.length, top = Math.max(1, max);
  const y = (v: number) => CH - PB - v / top * (CH - PT - PB);
  const every = Math.max(1, Math.ceil(rows.length / 12));
  return <svg className={styles.chart} viewBox={`0 0 ${CW} ${CH}`} role="img" aria-labelledby={`${id}-t`}>
    <title id={`${id}-t`}>{title}</title>
    <rect x={PL + minute * w} y={PT} width={w} height={CH - PT - PB} className={styles.cursor}/>
    <line x1={PL} x2={CW - PR} y1={y(0)} y2={y(0)} className={styles.grid}/>
    <text x={PL - 4} y={y(0) + 3} textAnchor="end" className={styles.tick}>0</text>
    <text x={PL - 4} y={y(top) + 8} textAnchor="end" className={styles.tick}>{n0(top)}</text>
    {target !== undefined && target !== top && <><line x1={PL} x2={CW - PR} y1={y(target)} y2={y(target)} className={styles.target}/>
      <text x={PL - 4} y={y(target) + 3} textAnchor="end" className={styles.tick}>{n0(target)}</text></>}
    {rows.map(r => {
      let at = 0;
      return <g key={r.minute}>{segments(r).filter(s => s.value > 0).map((s, i) => {
        const y0 = y(at + s.value), hgt = y(at) - y0;
        at += s.value;
        return <rect key={i} x={PL + r.minute * w + 0.5} y={y0} width={Math.max(0.5, w - 1)} height={hgt} className={s.className}/>;
      })}</g>;
    })}
    {rows.filter(r => r.minute % every === 0).map(r => <text key={r.minute} x={PL + r.minute * w + w / 2} y={CH - 5} textAnchor="middle" className={styles.tick}>{r.minute}</text>)}
    <desc>{`縱軸單位：${unit}；橫軸：第幾分鐘`}</desc>
  </svg>;
}

function minuteText(r: MinuteRow, s: RolloutScenario): string {
  const pool = (label: string, p: MinuteRow['instances']['from']) => p.ready + p.starting ? `${label} ${p.ready + p.starting} 個（就緒 ${p.ready}${p.starting ? `、啟動中 ${p.starting}` : ''}）` : `${label} 0 個`;
  const parts = [
    `第 ${r.minute} 分鐘：執行中 ${r.running} 個——${pool(s.from.label, r.instances.from)}、${pool(s.to.label, r.instances.to)}。`,
    `${r.weight !== undefined ? `路由把 ${r.weight}% 的流量給 ${s.to.label}；` : ''}${n0(r.requests)} 個請求中 ${s.from.label} 承接 ${n0(r.served.from)}、${s.to.label} 承接 ${n0(r.served.to)}${r.dropped ? `，丟棄 ${n0(r.dropped)}` : ''}；錯誤 ${s.from.label} ${r.errors.from}、${s.to.label} ${r.errors.to}。`,
  ];
  if (r.incompatible.from || r.incompatible.to) parts.push(`資料庫缺少${[r.incompatible.from ? s.from.label : '', r.incompatible.to ? s.to.label : ''].filter(Boolean).join('、')}需要的欄位，它承接的請求全部失敗。`);
  if (Object.keys(r.exposure).length) parts.push(`功能旗標開放：${Object.entries(r.exposure).map(([k, v]) => `${s.flags!.find(f => f.id === k)!.label} ${v}%`).join('、')}。`);
  if (r.events.length) parts.push(`這一分鐘：${r.events.join('；')}。`);
  return parts.join('');
}

export function RolloutSimulatorView({ explorer }: { explorer: RolloutExplorer }) {
  const id = useId();
  const s0 = explorer.scenario, N = s0.fleet.instances;
  const [kind, setKind] = useState<StrategyKind>(s0.strategy.kind);
  const [params, setParams] = useState(() => initialParams(s0.strategy));
  const [gateOn, setGateOn] = useState(!!s0.gate);
  const own = s0.shadow && shadowFieldsOf(s0.shadow), [shadow, setShadow] = useState(own);
  const [minute, setMinute] = useState(0);
  const read = readStrategy(kind, params[kind], N);
  // A few thousand integer operations: simulated on every render, no cache needed.
  const copied = shadow && readShadow(shadow), s: RolloutScenario | undefined = read.strategy && !copied?.issues.length ? { ...scenarioFor(s0, read.strategy, gateOn ? undefined : null), shadow: copied?.shadow } : undefined;
  const result: RolloutResult | undefined = s && simulateRollout(s);
  const at = Math.min(minute, s0.minutes - 1);
  const reset = () => { setKind(s0.strategy.kind); setParams(initialParams(s0.strategy)); setGateOn(!!s0.gate); setShadow(own); setMinute(0); };
  const set = (k: string, v: string) => setParams(p => ({ ...p, [kind]: { ...p[kind], [k]: v } }));
  const fields = kind === 'recreate' ? {} : { rolling: { maxSurge: 'maxSurge（個數或 %）', maxUnavailable: 'maxUnavailable（個數或 %）' },
    'blue-green': { verifyMinutes: '切換前驗證（分鐘）', keepBlueMinutes: '切換後保留藍色（分鐘）' }, canary: { steps: '步驟（流量%/觀察分鐘）' } }[kind];
  const v = (x: typeof s0.from) => `${x.label}：錯誤率 ${x.errorPermille}‰、p95 ${x.p95Ms} ms、啟動 ${x.startSeconds} 秒${x.requires?.length ? `、需要欄位 ${x.requires.join('、')}` : ''}`;
  const gateText = s0.gate ? `${s0.gate.metric === 'error-rate' ? `新版本錯誤率 ≤ ${s0.gate.max}‰` : `新版本 p95 ≤ ${s0.gate.max} ms`}，至少 ${n0(s0.gate.minRequests)} 個請求` : '';
  const row = result?.rows[at];
  return <LoadingGate><div className={base.example} data-devops-explorer="rollout">
    <h3>{explorer.title}</h3>
    <p className={base.muted}><Rich text={explorer.description}/></p>
    <p className={styles.illustrative}>{ILLUSTRATIVE}以整分鐘為單位逐步模擬，規則見課程說明，不代表任何調度系統或負載平衡器的實際行為。</p>
    <p className={styles.facts}>{N} 個執行個體，每個每分鐘最多承接 {n0(s0.fleet.capacityRpm)} 個請求；服務每分鐘收到 {n0(s0.fleet.rpm)} 個請求。{v(s0.from)}；{v(s0.to)}。</p>
    {(s0.migrations?.length || s0.flags?.length) ? <ul className={styles.facts}>
      {s0.schema && <li>資料庫一開始的欄位：{s0.schema.join('、') || '（無）'}</li>}
      {s0.migrations?.map((m, i) => <li key={i}>第 {m.at} 分鐘{m.kind === 'expand' ? '擴充（expand）：新增' : '收縮（contract）：刪除'}欄位 {m.columns.join('、')}</li>)}
      {s0.flags?.map(f => <li key={f.id}>功能旗標「{f.label}」在 {f.version} 的程式裡，走新功能的請求錯誤率 {f.errorPermille}‰；開放比例：{f.exposure.map(e => `第 ${e.at} 分鐘 ${e.percent}%`).join('、')}</li>)}
    </ul> : null}
    <div className={styles.controls}>
      <label htmlFor={`${id}-kind`}>部署策略</label>
      <select id={`${id}-kind`} className={styles.select} value={kind} onChange={e => { setKind(e.target.value as StrategyKind); setMinute(0); }}>
        {STRATEGY_KINDS.map(k => <option key={k} value={k}>{STRATEGY_LABEL[k]}</option>)}
      </select>
      {Object.entries(fields).map(([k, label]) => <Fragment key={k}>
        <label htmlFor={`${id}-${k}`}>{label}</label>
        <input id={`${id}-${k}`} className={styles.input} value={params[kind][k] ?? ''} inputMode={k === 'steps' ? 'text' : 'numeric'} spellCheck={false} autoComplete="off"
          aria-invalid={read.issues.length ? true : undefined} aria-describedby={read.issues.length ? `${id}-issues` : undefined} onChange={e => set(k, e.target.value)}/>
      </Fragment>)}
      {s0.gate && <label className={`${styles.check} ${styles.wide}`}><input type="checkbox" checked={gateOn} onChange={e => setGateOn(e.target.checked)}/>
        啟用閘門（{gateText}；只用於{s0.shadow && '影子階段、'}金絲雀與藍綠）</label>}
    </div>
    {shadow && <ShadowFields fields={shadow} set={setShadow} newer={s0.to.label}/>}
    <div className={base.vizControls}><button type="button" onClick={reset}><RotateCcw size={14} aria-hidden/>恢復課程的設定</button></div>
    {read.issues.length > 0 && <ul id={`${id}-issues`} className={styles.issues} role="alert">{read.issues.map(m => <li key={m}>{m}</li>)}</ul>}
    {result && row && <>
      <div aria-live="polite">
        <p className={styles.facts}><strong>{strategyText(read.strategy!)}</strong>：{result.outcome === 'completed' ? `第 ${result.completedAt} 分鐘完成` : result.outcome === 'rolled-back' ? `第 ${result.rolledBackAt} 分鐘回滾${result.abortedStep ? `（第 ${result.abortedStep} 步的閘門未通過）` : ''}` : `${s0.minutes} 分鐘內沒有完成`}
          {result.switchAt !== undefined ? `；第 ${result.switchAt} 分鐘切換流量` : ''}{result.rolling ? `；maxSurge = ${result.rolling.surge} 個、maxUnavailable = ${result.rolling.unavailable} 個` : ''}。</p>
        <dl className={styles.metrics} aria-label="整段時間的總計">
          <div><dt>錯誤的請求</dt><dd>{n0(result.totals.errors)}<small>{s0.from.label} {n0(result.totals.errorsBy.from)}、{s0.to.label} {n0(result.totals.errorsBy.to)}</small></dd></div>
          <div><dt>丟棄的請求</dt><dd>{n0(result.totals.dropped)}<small>{result.totals.droppedMinutes} 分鐘容量不足或沒有可用的執行個體</small></dd></div>
          <div><dt>同時執行的尖峰</dt><dd>{result.totals.peakInstances} 個<small>平常是 {N} 個</small></dd></div>
          <div><dt>額外的執行個體分鐘</dt><dd>{n0(result.totals.extraInstanceMinutes)}<small>超過 {N} 個的部分逐分鐘加總</small></dd></div>
        </dl>
      </div>
      {s?.shadow && <ShadowReport scenario={s} result={result}/>}
      <p className={styles.chartTitle}>執行個體</p>
      <StackedChart title={`每分鐘執行中的執行個體（${s0.from.label} 與 ${s0.to.label}，就緒與啟動中）；虛線是平常的 ${N} 個，尖峰 ${result.totals.peakInstances} 個。數字見下方表格`}
        rows={result.rows} minute={at} unit="個" max={Math.max(N, result.totals.peakInstances)} target={N}
        segments={r => [{ value: r.instances.from.ready, className: styles.from }, { value: r.instances.from.starting, className: `${styles.from} ${styles.starting}` },
          { value: r.instances.to.ready, className: styles.to }, { value: r.instances.to.starting, className: `${styles.to} ${styles.starting}` }]}/>
      <p className={styles.chartTitle}>請求</p>
      <StackedChart title={`每分鐘的請求：${s0.from.label} 承接、${s0.to.label} 承接與丟棄；共丟棄 ${n0(result.totals.dropped)} 個。數字見下方表格`}
        rows={result.rows} minute={at} unit="個請求" max={s0.fleet.rpm}
        segments={r => [{ value: r.served.from, className: styles.from }, { value: r.served.to, className: styles.to }, { value: r.dropped, className: styles.dropped }]}/>
      <p className={styles.chartTitle}>錯誤</p>
      <StackedChart title={`每分鐘的錯誤請求（${s0.from.label} 與 ${s0.to.label}）；共 ${n0(result.totals.errors)} 個。數字見下方表格`}
        rows={result.rows} minute={at} unit="個錯誤" max={Math.max(...result.rows.map(r => r.errors.from + r.errors.to))}
        segments={r => [{ value: r.errors.from, className: styles.from }, { value: r.errors.to, className: styles.to }]}/>
      <ul className={styles.legend}>
        <li><span className={`${styles.swatch} ${styles.from}`}/>{s0.from.label}（舊版本）</li>
        <li><span className={`${styles.swatch} ${styles.to}`}/>{s0.to.label}（新版本）</li>
        <li><span className={`${styles.swatch} ${styles.starting}`}/>啟動中（還不承接請求）</li>
        <li><span className={`${styles.swatch} ${styles.dropped}`}/>丟棄的請求</li>
      </ul>
      <Stepper at={at} count={s0.minutes} set={setMinute} unit="分鐘" label={(m, count) => `第 ${m} 分鐘（共 ${count} 分鐘）`}/>
      <div className={styles.note} aria-live="polite"><p>{minuteText(row, s0)}</p></div>
      {result.gates.length > 0 && <div className={styles.tableWrap}><table className={styles.table}>
        <caption>閘門的判定（新版本在觀察期間的請求）</caption>
        <thead><tr><th scope="col">階段</th><th scope="col">觀察期間（分鐘）</th><th scope="col">請求</th><th scope="col">錯誤</th><th scope="col">錯誤率</th><th scope="col">p95</th><th scope="col">判定</th></tr></thead>
        <tbody>{result.gates.map(g => <tr key={g.step}><th scope="row">{g.step ? `第 ${g.step} 步` : '切換後觀察'}</th><td>{g.from}–{g.to}</td><td>{n0(g.requests)}</td><td>{g.errors}</td><td>{g.permille}‰</td><td>{g.p95Ms} ms</td>
          <td data-bad={g.verdict !== 'pass' ? '' : undefined}>{g.verdict === 'pass' ? '通過' : g.verdict === 'fail' ? '未通過' : '樣本不足（視同未通過）'}</td></tr>)}</tbody>
      </table></div>}
      <details className={base.details}><summary>逐分鐘的表格（三張圖的文字版）</summary>
        <div className={styles.tableWrap}><table className={styles.table}>
          <caption>每分鐘的執行個體、請求、錯誤與事件</caption>
          <thead><tr><th scope="col">分鐘</th><th scope="col">{s0.from.label} 執行（就緒）</th><th scope="col">{s0.to.label} 執行（就緒）</th><th scope="col">{s0.to.label} 流量</th>
            <th scope="col">{s0.from.label} 承接</th><th scope="col">{s0.to.label} 承接</th><th scope="col">丟棄</th><th scope="col">{s0.from.label} 錯誤</th><th scope="col">{s0.to.label} 錯誤</th><th scope="col">事件</th></tr></thead>
          <tbody>{result.rows.map(r => <tr key={r.minute} data-current={r.minute === at ? '' : undefined}>
            <th scope="row">{r.minute}</th>
            <td>{r.instances.from.ready + r.instances.from.starting}（{r.instances.from.ready}）</td><td>{r.instances.to.ready + r.instances.to.starting}（{r.instances.to.ready}）</td>
            <td>{r.weight !== undefined ? `${r.weight}%` : '依就緒數'}</td><td>{n0(r.served.from)}</td><td>{n0(r.served.to)}</td>
            <td data-bad={r.dropped ? '' : undefined}>{n0(r.dropped)}</td><td data-bad={r.incompatible.from ? '' : undefined}>{r.errors.from}</td><td data-bad={r.incompatible.to ? '' : undefined}>{r.errors.to}</td>
            <td className={styles.wrap}>{r.events.join('；') || '—'}</td>
          </tr>)}</tbody>
        </table></div>
      </details>
    </>}
  </div></LoadingGate>;
}
