'use client';

import { useId, useState } from 'react';
import { RotateCcw } from 'lucide-react';
import { cdfGap, psiParts, psiThousandths } from '@/lib/devops/drift';
import { driftRuleAnswer, evaluateDrift, percentText, psiText, QUALITY, readDriftRule, ruleText, sourcesOf, WEEK_STATE, weekText, windowsOf, type DriftSource } from '@/lib/devops/drift-check';
import type { AlertCondition } from '@/lib/devops/alerts';
import type { Incident } from '@/lib/devops/incident';
import type { DriftExplorer } from '@/lib/devops/types';
import { DriftRuleFields } from './drift-form';
import { LoadingGate } from './hydration-gate';
import { Rich } from './rich';
import { Stepper } from './visualizations';
import base from './curriculum.module.css';
import styles from './devops-explorer.module.css';

/*
 * OPS14, devops-explorer stage D9 (docs/curriculum/OPS5_ENGINES.md §7): what the model received in a week beside what it was built
 * on, how far that is, and how many answers were right, as it is known at the end of the chosen week: later weeks are not there yet,
 * nor what went wrong in them and what a rule made of them, and a score that has not come in is written as such, never as 0. The
 * charts only show what the table under them says. While a number is half typed the last rule stays, so the page does not move.
 */
const CW = 600, CH = 120, PL = 44, PR = 8, PT = 10, PB = 20;
function WeekChart({ source, values, low, high, now, threshold, incidents, title, missing }: { source: DriftSource; values: (number | undefined)[]; low: number; high: number; now: number; threshold?: number; incidents: readonly Incident[]; title: string; missing?: string }) {
  const id = useId(), n = values.length, w = (CW - PL - PR) / n, x = (t: number) => PL + (t + 0.5) * w, y = (v: number) => PT + (high - Math.min(high, Math.max(low, v))) / (high - low) * (CH - PT - PB), bottom = CH - PB;
  const marks = [low, ...threshold === undefined ? [] : [threshold], high];
  return <svg className={styles.chart} viewBox={`0 0 ${CW} ${CH}`} role="img" aria-labelledby={`${id}-t`} data-series={source.id}>
    <title id={`${id}-t`}>{title}</title>
    {incidents.map(i => <rect key={i.id} data-incident={i.id} x={PL + i.start * w} y={PT} width={(i.end - i.start) * w} height={bottom - PT} className={styles.incident}/>)}
    <rect x={PL + now * w} y={PT} width={w} height={bottom - PT} className={styles.cursor}/>
    <line x1={PL} x2={CW - PR} y1={bottom} y2={bottom} className={styles.grid}/>
    {threshold !== undefined && <line x1={PL} x2={CW - PR} y1={y(threshold)} y2={y(threshold)} className={styles.threshold}/>}
    {marks.map(v => <text key={v} x={PL - 4} y={y(v) + 3} textAnchor="end" className={styles.tick}>{source.id === QUALITY ? `${v / 10}%` : v / 1000}</text>)}
    <path d={values.map((v, t) => v === undefined ? '' : `${values[t - 1] === undefined ? 'M' : 'L'}${x(t).toFixed(1)},${y(v).toFixed(1)}`).join('')} className={styles.line}/>
    {values.map((v, t) => v !== undefined ? <circle key={t} cx={x(t)} cy={y(v)} r={3} className={styles.to}/> : missing && t <= now ? <text key={t} x={x(t)} y={bottom - 6} textAnchor="middle" className={styles.tick}>{missing}</text> : null)}
    {values.map((_, t) => t === 0 || (t + 1) % 4 === 0 ? <text key={t} x={x(t)} y={CH - 6} textAnchor="middle" className={styles.tick}>{t + 1}</text> : null)}
  </svg>;
}
/** A share as a bar: the reference is an outline, the week is filled, so the two can be told apart without their colours. */
const Bar = ({ share, reference }: { share: number; reference?: boolean }) => <svg viewBox="0 0 100 8" width="100%" height="8" preserveAspectRatio="none" aria-hidden><rect x={reference ? 0.5 : 0} y={reference ? 1 : 0} width={Math.max(reference ? 1 : 0, share * 100 - (reference ? 1 : 0))} height={reference ? 6 : 8} className={reference ? styles.strip : styles.to} vectorEffect="non-scaling-stroke"/></svg>;
const percent = (share: number) => `${(share * 100).toFixed(1)}%`;

export function DriftView({ explorer: s }: { explorer: DriftExplorer }) {
  const id = useId(), n = windowsOf(s), W = s.windowLabel, first: AlertCondition = s.rules?.[0] ?? { series: s.features[0].id, op: '>', threshold: 250, forMinutes: 0 };
  const [chosen, choose] = useState(s.features[0].id), [now, setNow] = useState(n - 1), [values, setValues] = useState(() => driftRuleAnswer(first)), [rule, setRule] = useState(first), { messages } = readDriftRule(s, values);
  const set = (k: string, v: string) => { const next = { ...values, [k]: v }, read = readDriftRule(s, next); setValues(next); if (read.rule) setRule(read.rule); };
  const f = s.features.find(x => x.id === chosen)!, parts = psiParts(f.reference, f.windows[now]), distance = psiThousandths(f.reference, f.windows[now]), top = parts.reduce((a, p, i) => p.part > parts[a].part ? i : a, 0);
  const incidents = (s.incidents ?? []).filter(i => i.start <= now).map(i => ({ ...i, end: Math.min(i.end, now + 1) })), sources = sourcesOf(s), far = sources.find(x => x.id === chosen)!, delay = s.labels?.delay ?? 0, told = sources.find(x => x.id === QUALITY);
  // The score stands at the week of its answers; at the end of week `now` the last `delay` of them have none yet.
  const scores = told?.values.map((_, t) => t + delay <= now ? told.values[t + delay] : undefined), r = evaluateDrift(s, rule, (s.incidents ?? []).map(i => i.id)), sent = r.intervals.filter(iv => iv.start <= now), stray = sent.filter(iv => !iv.incident).length;
  const highest = Math.max(...far.values.map(v => v ?? 0), rule.series === chosen ? rule.threshold : 0, 100), seen = (xs: (number | undefined)[]) => xs.map((v, t) => t <= now ? v : undefined);
  return <LoadingGate><div className={base.example} data-devops-explorer="drift">
    <h3>{s.title}</h3>
    <p className={base.muted}><Rich text={s.description}/></p>
    <p className={styles.illustrative}>示意資料：每{W}的個數與評分都是課程設定的，PSI 與告警由固定的規則算出，不是任何服務的紀錄。</p>
    <div className={styles.controls}>
      <label htmlFor={`${id}-feature`}>看哪一種分布</label>
      <select id={`${id}-feature`} className={styles.select} value={chosen} onChange={e => choose(e.target.value)}>{s.features.map(x => <option key={x.id} value={x.id}>{x.label}</option>)}</select>
    </div>
    <Stepper at={now} count={n} set={setNow} unit={W} label={(t, count) => `${weekText(s, t)}結束時（共 ${count} ${W}）`}/>
    <p className={styles.facts} aria-live="polite">{weekText(s, now)}，{f.label}的 PSI 是 <strong>{psiText(distance)}</strong>。{parts[top].part > 0 && <>貢獻最大的是「{f.bins[top]}」：從 {percent(parts[top].reference)} 變成 {percent(parts[top].current)}。</>}{f.ordered && `累積比例的最大差距是 ${(cdfGap(f.reference, f.windows[now]) * 100).toFixed(1)} 個百分點。`}</p>
    <div className={styles.tableWrap}><table className={styles.table}><caption>{f.label}：基準（空心）和{weekText(s, now)}（實心）</caption>
      <thead><tr>{['', '基準', '這一' + W, '對 PSI 的貢獻'].map((h, i) => <th key={i} scope="col">{h}</th>)}</tr></thead>
      <tbody>{f.bins.map((b, i) => <tr key={b}><th scope="row">{b}</th><td>{percent(parts[i].reference)}<Bar share={parts[i].reference} reference/></td><td>{percent(parts[i].current)}<Bar share={parts[i].current}/></td><td>{parts[i].part.toFixed(3)}</td></tr>)}</tbody>
    </table></div>
    <p className={styles.chartTitle}>{f.label}的 PSI</p>
    <WeekChart source={far} values={seen(far.values)} low={0} high={Math.ceil(highest / 100) * 100} now={now} threshold={rule.series === chosen ? rule.threshold : undefined} incidents={incidents} title={`${f.label}每${W}的 PSI，到${weekText(s, now)}為止最大 ${psiText(Math.max(...far.values.slice(0, now + 1).map(v => v ?? 0)))}。數字見下方表格`}/>
    {told && scores && <><p className={styles.chartTitle}>抽樣評分的正確率</p>
      <WeekChart source={told} values={scores} low={600} high={1000} now={now} threshold={rule.series === QUALITY ? rule.threshold : undefined} incidents={incidents} missing="?" title={`每${W}抽樣評分的正確率，晚 ${delay} ${W}才知道；問號是還沒有分數。數字見下方表格`}/></>}
    <p className={styles.facts}>橫軸是第幾{W}；{incidents.length > 0 && `紅底是有事情發生的${W}次，是事後才查出來的（${incidents.map(i => `${i.label}：第 ${i.start + 1}${i.end > i.start + 1 ? `–${i.end}` : ''} ${W}`).join('；')}）；`}藍色的一欄是現在看的這一{W}，{delay > 0 && '「?」是分數還沒有出來，'}虛線是告警的門檻。</p>
    <h4 className={styles.subhead}>告警規則</h4>
    <DriftRuleFields id={id} scenario={s} values={values} set={set} invalid={messages.length > 0} describedBy={`${id}-issues`}/>
    <div className={base.vizControls}><button type="button" onClick={() => { setValues(driftRuleAnswer(first)); setRule(first); }}><RotateCcw size={14} aria-hidden/>恢復課程的規則</button></div>
    {messages.length > 0 && <ul id={`${id}-issues`} className={styles.issues} role="alert">{messages.map(m => <li key={m}>{m}</li>)}<li>下面還是上一條規則的結果。</li></ul>}
    <div aria-live="polite">
      <p className={styles.facts}><strong>{ruleText(s, rule)}</strong>：{now + 1} {W}裡通知 {sent.length} 次{stray > 0 && `，其中 ${stray} 次不在紅底的${W}次裡`}。</p>
      <ul className={styles.facts}>{r.incidents.filter(i => i.start <= now).map(i => <li key={i.id}>{i.label}（{weekText(s, i.start)}開始）：{i.detectedAt === undefined || i.detectedAt > now ? now === n - 1 ? '這條規則沒有通知' : `到${weekText(s, now)}結束時還沒有通知` : `${weekText(s, i.detectedAt)}通知${i.delay ? `，晚了 ${i.delay} ${W}` : ''}`}。</li>)}</ul>
    </div>
    <div className={styles.tableWrap}><table className={styles.table}><caption>每{W}的數字（圖的文字版，到{weekText(s, now)}結束時為止）</caption>
      <thead><tr>{[`第幾${W}`, `${f.label}的 PSI`, ...told ? ['正確率'] : [], '告警'].map(h => <th key={h} scope="col">{h}</th>)}</tr></thead>
      <tbody>{far.values.slice(0, now + 1).map((v, t) => <tr key={t} data-current={t === now ? '' : undefined}><th scope="row">{t + 1}</th><td>{psiText(v!)}</td>{scores && <td>{scores[t] === undefined ? '尚未評分' : percentText(scores[t])}</td>}<td data-bad={r.states[t] === 'firing' ? '' : undefined}>{WEEK_STATE[r.states[t]]}{rule.series === QUALITY && r.values[t] !== undefined && `（看到 ${percentText(r.values[t])}）`}</td></tr>)}</tbody>
    </table></div>
    {rule.series === QUALITY && delay > 0 && <p className={styles.facts}>告警只看得到當時已經知道的分數，也就是 {delay} {W}前的回答，所以括號裡是上一{W}的正確率。</p>}
  </div></LoadingGate>;
}
