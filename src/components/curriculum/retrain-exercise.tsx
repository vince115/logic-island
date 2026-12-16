'use client';

import { percent } from '@/lib/devops/pipeline-check';
import { cautions, judged, limitTexts, readPlan, retrainChecks, retrainingById, tryPlan } from '@/lib/devops/retrain-check';
import type { DevopsExercise, DevopsLessonContent } from '@/lib/devops/types';
import { DevopsExerciseBox, type ExerciseStage, type StagePart } from './devops-exercise';
import { PromotionFields } from './promotion-form';
import { TriggerFields } from './retrain-form';
import styles from './devops-explorer.module.css';

/*
 * OPS12: the exercise box of an exercise about a retraining (D7 over the days): the box of every devops exercise, with the
 * checks of retrain-check.ts, the fields of a retrain-plan and what the plan did in each term. A file of its own, so the other
 * lessons do not download it.
 */
function PlanFields({ id, exercise: e, content, values, set }: StagePart & { id: string; set: (key: string, value: string) => void }) {
  if (e.kind !== 'retrain-plan') return null;
  const task = e.retrain, of = (i: number) => retrainingById(content, task.terms[i].retraining);
  return <>
    <p className={styles.facts}>同一個計畫會模擬 {task.terms.length} 個學期，每一個的條件都要符合：</p>
    <ul className={styles.facts}>{task.terms.map((t, i) => <li key={t.label}>{t.label}：{limitTexts(of(i), t.limits).join('；')}。</li>)}</ul>
    {task.approval && <p className={styles.facts}><strong>一定要先由人核准：</strong>{task.approval}</p>}
    <p className={styles.facts}>觸發條件選一到三種，不用的留空白；任何一種成立就再訓練。</p>
    <div className={styles.controls}><TriggerFields id={id} explorer={of(0)} values={values} set={set}/><PromotionFields id={id} pipeline={judged(of(0).pipeline)} values={values} set={set}/></div>
  </>;
}
function PlanResults({ exercise: e, content, values }: StagePart) {
  if (e.kind !== 'retrain-plan') return null;
  const task = e.retrain, { plan } = readPlan(task, content, values);
  if (!plan) return null;
  const trials = tryPlan(task, content, plan), { metric } = retrainingById(content, task.terms[0].retraining).threshold;
  return <>
    <div className={styles.tableWrap}><table className={styles.table}><caption>你的計畫在每個學期的結果</caption>
      <thead><tr>{['學期', '條件', '再訓練', '低於門檻', '最後的模型'].map(h => <th key={h} scope="col">{h}</th>)}</tr></thead>
      <tbody>{trials.map(({ label, outcome: o, broken }) => <tr key={label}><th scope="row">{label}</th><td data-bad={broken.length ? '' : undefined}>{broken.length ? '不符' : '符合'}</td><td>{o.retrains} 次</td><td>{o.below} 天</td><td>{o.live}（{percent(o.end[metric])}）</td></tr>)}</tbody>
    </table></div>
    {trials.every(t => !t.broken.length) && cautions(task, content, plan).map(({ what, why }) => <p key={what} className={styles.facts}><strong>{what}</strong>{why}</p>)}
  </>;
}

const STAGE: ExerciseStage = { checks: retrainChecks, Fields: PlanFields, Results: PlanResults, note: '按「檢查」時，用你的計畫把每個學期重新模擬一次，再檢查每個條件；符合條件的計畫都會通過。百分比最多一位小數。',
  blanksNote: '天數與次數填整數（可以加上單位，例如 12 天、3 次）；模型填訓練它的那一版資料，例如 w0。' };
export const RetrainExerciseBox = (p: { exercise: DevopsExercise; content: DevopsLessonContent }) => <DevopsExerciseBox {...p} stage={STAGE}/>;
