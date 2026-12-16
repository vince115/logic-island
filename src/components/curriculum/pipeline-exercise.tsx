'use client';

import { productionOf } from '@/lib/devops/pipeline';
import { modelById, percent, pipelineById, pipelineChecks, readPromotion, runsOf, tryPromotion } from '@/lib/devops/pipeline-check';
import type { DevopsExercise, DevopsLessonContent } from '@/lib/devops/types';
import { DevopsExerciseBox, type ExerciseStage, type StagePart } from './devops-exercise';
import { PromotionFields } from './promotion-form';
import styles from './devops-explorer.module.css';

/*
 * OPS09: the exercise box of an exercise about a pipeline (D7): the box of every devops exercise, with D7's checks, the fields
 * of a promotion-rule and what that rule says about each challenger. A file of its own, so the other lessons do not download it.
 */
const decision = (promote: boolean) => promote ? '晉升' : '擋下';

function RuleFields({ id, exercise: e, content, values, set }: StagePart & { id: string; set: (key: string, value: string) => void }) {
  if (e.kind !== 'promotion-rule') return null;
  const task = e.promotion, x = pipelineById(content, task.pipeline), p = x.pipeline, made = runsOf(x);
  return <>
    {task.approval && <p className={styles.facts}><strong>一定要先由人核准：</strong>{task.approval}</p>}
    <div className={styles.tableWrap}><table className={`${styles.table} ${styles.records}`}><caption>規則要做到的結果（都用 {Object.values(task.on).join('、')} 評估）</caption>
      <thead><tr>{['模型', ...p.metrics.map(m => m.label), '結果'].map(h => <th key={h} scope="col">{h}</th>)}</tr></thead>
      <tbody>{[{ model: task.champion, text: '正式環境' }, ...task.cases.map(c => ({ model: c.model, text: decision(c.promote) }))].map(r => <tr key={r.model}><th scope="row">{r.model}</th>{p.metrics.map(m => <td key={m.id}>{percent(productionOf(p, modelById(made, r.model), m.id, 0, task.on))}</td>)}<td>{r.text}</td></tr>)}</tbody>
    </table></div>
    <div className={styles.controls}><PromotionFields id={id} pipeline={p} values={values} set={set}/></div>
  </>;
}
function RuleResults({ exercise: e, content, values }: StagePart) {
  if (e.kind !== 'promotion-rule') return null;
  const { rule } = readPromotion(pipelineById(content, e.promotion.pipeline).pipeline, values);
  return rule ? <div className={styles.tableWrap}><table className={styles.table}><caption>你的規則對每個挑戰者的結果</caption>
    <thead><tr>{['模型', '你的規則', '和要求'].map(h => <th key={h} scope="col">{h}</th>)}</tr></thead>
    <tbody>{tryPromotion(e.promotion, content, rule).map(t => <tr key={t.model}><th scope="row">{t.model}</th><td>{decision(t.verdict.pass)}</td><td data-bad={t.ok ? undefined : ''}>{t.ok ? '符合' : '不符'}</td></tr>)}</tbody>
  </table></div> : null;
}

const STAGE: ExerciseStage = { checks: pipelineChecks, Fields: RuleFields, Results: RuleResults, note: '按「檢查」時，用你的規則逐一判斷每個挑戰者，再和要求的結果比對；做得到的規則都會通過。百分比最多一位小數。' };
export const PipelineExerciseBox = (p: { exercise: DevopsExercise; content: DevopsLessonContent }) => <DevopsExerciseBox {...p} stage={STAGE}/>;
