'use client';

import { useId, useState } from 'react';
import { RotateCcw } from 'lucide-react';
import { metricLabel, MODE_TEXT, percent, PROMOTION_FIELDS, promotionText } from '@/lib/devops/pipeline-check';
import type { PromotionRule } from '@/lib/devops/pipeline';
import { happenings, judged, outcomeOf, points, readTriggers, simulateRetraining, stretches, triggerAnswer, triggerText, type Stretch } from '@/lib/devops/retrain-check';
import type { RetrainingExplorer } from '@/lib/devops/types';
import { LoadingGate } from './hydration-gate';
import { TriggerFields } from './retrain-form';
import { Rich } from './rich';
import base from './curriculum.module.css';
import styles from './devops-explorer.module.css';

/*
 * OPS12, devops-explorer stage D7 over the days (docs/curriculum/OPS5_ENGINES.md §5): what starts a training and who decides,
 * simulated again whenever one of them changes. The days on which something happened are a list; the chart only shows what
 * the table under it says. While a number is half typed the last result stays, so the page does not move under the reader.
 */
const CW = 600, CH = 170, PL = 40, PR = 8, PT = 10, PB = 20;
function Chart({ parts, metric, min, days, title }: { parts: Stretch[]; metric: string; min: number; days: number; title: string }) {
  const id = useId(), all = [...parts.map(s => s.metrics[metric]), min], low = Math.floor(Math.min(...all) / 10) * 10 - 10, high = Math.ceil(Math.max(...all) / 10) * 10 + 10;
  const x = (day: number) => PL + day / days * (CW - PL - PR), y = (v: number) => PT + (high - v) / (high - low) * (CH - PT - PB), bottom = CH - PB;
  return <svg className={styles.chart} viewBox={`0 0 ${CW} ${CH}`} role="img" aria-labelledby={`${id}-t`}>
    <title id={`${id}-t`}>{title}</title>
    {parts.filter(s => s.metrics[metric] < min).map(s => <rect key={s.from} x={x(s.from - 1)} y={PT} width={x(s.to) - x(s.from - 1)} height={bottom - PT} className={styles.incident}/>)}
    <line x1={PL} x2={CW - PR} y1={bottom} y2={bottom} className={styles.grid}/>
    <line x1={PL} x2={CW - PR} y1={y(min)} y2={y(min)} className={styles.threshold}/>
    {[low, min, high].map(v => <text key={v} x={PL - 4} y={y(v) + 3} textAnchor="end" className={styles.tick}>{points(v)}%</text>)}
    <polyline className={styles.line} points={parts.flatMap(s => [s.from - 1, s.to].map(d => `${x(d)},${y(s.metrics[metric])}`)).join(' ')}/>
    {parts.slice(1).filter((s, i) => s.live !== parts[i].live).map(s => <circle key={s.from} cx={x(s.from - 1)} cy={y(s.metrics[metric])} r={4} className={styles.deploy}/>)}
    {Array.from({ length: Math.floor(days / 10) + 1 }, (_, i) => i * 10).map(d => <text key={d} x={x(d)} y={CH - 6} textAnchor={d === days ? 'end' : 'middle'} className={styles.tick}>{d}</text>)}
  </svg>;
}

export function RetrainingTimelineView({ explorer: x }: { explorer: RetrainingExplorer }) {
  const id = useId(), p = x.pipeline, rule = p.promotion!, { metric, min } = x.threshold, name = metricLabel(p, metric);
  const [values, setValues] = useState(() => triggerAnswer(p.triggers!)), [triggers, setTriggers] = useState(p.triggers!), [mode, setMode] = useState(rule.mode), { messages } = readTriggers(x, values);
  const set = (k: string, v: string) => { const next = { ...values, [k]: v }, read = readTriggers(x, next); setValues(next); if (read.triggers) setTriggers(read.triggers); };
  // Less than a hundred days: simulated on every render, as the scaling is.
  const plan = { triggers, promotion: { ...rule, mode } }, t = simulateRetraining(x, plan), o = outcomeOf(x, t), { days, idle } = happenings(x, plan, t), parts = stretches(x, t);
  const shown = judged(p).metrics, scores = parts.map(s => s.metrics[metric]), bound = `低於 ${points(min)}%`;
  return <LoadingGate><div className={base.example} data-devops-explorer="retraining">
    <h3>{x.title}</h3>
    <p className={base.muted}><Rich text={x.description}/></p>
    <p className={styles.illustrative}>示意資料：每一版資料的日期、筆數與分數都是課程設定的，哪天訓練、哪天上線由固定的規則算出，不是任何服務的紀錄。</p>
    <div className={styles.controls}>
      <TriggerFields id={id} explorer={x} values={values} set={set} invalid={messages.length > 0} describedBy={`${id}-issues`}/>
      <label htmlFor={`${id}-mode`}>{PROMOTION_FIELDS.mode}</label>
      <select id={`${id}-mode`} className={styles.select} value={mode} onChange={e => setMode(e.target.value as PromotionRule['mode'])}>{Object.entries(MODE_TEXT).map(([v, text]) => <option key={v} value={v}>{text}</option>)}</select>
    </div>
    <p className={styles.facts}>不用的觸發條件留空白；填了兩種以上，任何一種成立就開始。</p>
    <div className={base.vizControls}><button type="button" onClick={() => { setValues(triggerAnswer(p.triggers!)); setTriggers(p.triggers!); setMode(rule.mode); }}><RotateCcw size={14} aria-hidden/>恢復課程的設定</button></div>
    {messages.length > 0 && <ul id={`${id}-issues`} className={styles.issues} role="alert">{messages.map(m => <li key={m}>{m}</li>)}<li>下面還是上一次的結果。</li></ul>}
    <div aria-live="polite">
      <p className={styles.facts}><strong>{triggers.map(y => triggerText(x, y)).join('，或')}就再訓練</strong>。上線的規則：{promotionText(p, plan.promotion)}。</p>
      <dl className={styles.metrics} aria-label={`${p.days} 天的結果`}>
        <div><dt>再訓練</dt><dd>{o.retrains} 次<small>所有執行一共 {t.totals.minutes} 分鐘</small></dd></div>
        <div><dt>{name}{bound}</dt><dd>{o.below} 天<small>一共 {p.days} 天</small></dd></div>
        <div><dt>最後一天的模型</dt><dd>{o.live}<small>{shown.map(m => `${m.label} ${percent(o.end[m.id])}`).join('、')}</small></dd></div>
      </dl>
    </div>
    <p className={styles.chartTitle}>正式環境的{name}</p>
    <Chart parts={parts} metric={metric} min={min} days={p.days} title={`第 1 到 ${p.days} 天正式環境的${name}：最低 ${percent(Math.min(...scores))}，最高 ${percent(Math.max(...scores))}；${bound}的有 ${o.below} 天。數字見下方表格`}/>
    <p className={styles.facts}>橫軸是第幾天；虛線是 {points(min)}%，塗色的日子低於它，圓點是換了模型上線。</p>
    <div className={styles.tableWrap}><table className={styles.table}><caption>每一段日子在正式環境的模型（圖的文字版）</caption>
      <thead><tr>{['第幾天', '模型', ...shown.map(m => m.label)].map(h => <th key={h} scope="col">{h}</th>)}</tr></thead>
      <tbody>{parts.map(s => <tr key={s.from}><th scope="row">{s.from === s.to ? s.from : `${s.from}–${s.to}`}</th><td>{s.live}</td>{shown.map(m => { const bad = m.id === metric && s.metrics[m.id] < min; return <td key={m.id} data-bad={bad ? '' : undefined}>{percent(s.metrics[m.id])}{bad && `（${bound}）`}</td>; })}</tr>)}</tbody>
    </table></div>
    <h4 className={styles.subhead}>有事情發生的日子</h4>
    <ul className={styles.facts}>{days.map(d => <li key={d.day}><strong>{d.day ? `第 ${d.day} 天` : '一開始'}</strong>：{d.notes.join('。')}。</li>)}</ul>
    {idle > 0 && <p className={styles.facts}>另外有 {idle} 天觸發條件也成立，但從上一次執行到那天都沒有新資料，再訓練只會得到一樣的模型，所以沒有執行。</p>}
  </div></LoadingGate>;
}
