'use client';

import { loadOf } from '@/lib/devops/scaling';
import { readPlan, scalingById, scalingChecks, scalingConstraintTexts, simulateDays } from '@/lib/devops/scaling-check';
import type { DevopsExercise, DevopsLessonContent } from '@/lib/devops/types';
import { DevopsExerciseBox, type ExerciseStage, type StagePart } from './devops-exercise';
import { RuleFields } from './scaling-form';
import styles from './devops-explorer.module.css';

/*
 * OPS08: the exercise box of a lesson with a scaling scenario (D8): the box of every devops lesson, with D8's checks, the
 * fields of a scaling-plan and the table of what it did each day. A file of its own, so the other lessons do not download it.
 */
const n0 = (x: number) => x.toLocaleString('en-US');
const loadText = (load: number[]) => { const most = Math.max(...load); return load.every(x => x === most) ? `每分鐘都是 ${n0(most)} 個` : `尖峰每分鐘 ${n0(most)} 個`; };

function PlanFields({ id, exercise: e, content, values, set }: StagePart & { id: string; set: (key: string, value: string) => void }) {
  if (e.kind !== 'scaling-plan') return null;
  const task = e.scaling, own = loadOf(scalingById(content, task.scaling).scenario);
  return <>
    <p className={styles.facts}>同一組設定會模擬 {task.days.length} 種日子，每一種的條件都要符合：</p>
    <ul className={styles.facts}>{task.days.map(d => <li key={d.label}>{d.label}（{loadText(d.load ?? own)}）：{scalingConstraintTexts(d.constraints).join('、')}。</li>)}</ul>
    <div className={styles.controls}>
      <RuleFields id={id} values={values} set={set}/>
      <label htmlFor={`${id}-queueMax`}>佇列上限（0 到 {n0(task.queueLimit)}，0 代表沒有佇列）</label>
      <input id={`${id}-queueMax`} className={styles.input} value={values.queueMax ?? ''} inputMode="numeric" autoComplete="off" onChange={e => set('queueMax', e.target.value)}/>
    </div>
  </>;
}

function PlanResults({ exercise: e, content, values }: StagePart) {
  if (e.kind !== 'scaling-plan') return null;
  const task = e.scaling, { plan } = readPlan(task, values);
  return plan ? <div className={styles.tableWrap}><table className={styles.table}>
    <caption>你的設定在每一種日子的結果</caption>
    <thead><tr>{['情境', '拒絕', '最久等', '執行個體分鐘', '條件'].map(h => <th key={h} scope="col">{h}</th>)}</tr></thead>
    <tbody>{simulateDays(task, content, plan).map(({ day, result: { totals: t }, broken }) => <tr key={day.label}><th scope="row">{day.label}</th><td>{n0(t.rejected)}</td><td>{t.longestWait} 分鐘</td><td>{n0(t.instanceMinutes)}</td>
      <td data-bad={broken.length ? '' : undefined}>{broken.length ? '不符' : '符合'}</td></tr>)}</tbody>
  </table></div> : null;
}

const STAGE: ExerciseStage = { checks: scalingChecks, Fields: PlanFields, Results: PlanResults, note: '按「檢查」時，用你的設定把每一天重新模擬一次，再檢查每個條件；符合條件的設定都會通過。' };
export const ScalingExerciseBox = (p: { exercise: DevopsExercise; content: DevopsLessonContent }) => <DevopsExerciseBox {...p} stage={STAGE}/>;
