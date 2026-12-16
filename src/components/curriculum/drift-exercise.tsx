'use client';

import { driftById, driftChecks, driftConstraintTexts, evaluateDrift, readDriftRule, weekText } from '@/lib/devops/drift-check';
import type { DevopsExercise, DevopsLessonContent } from '@/lib/devops/types';
import { DevopsExerciseBox, type ExerciseStage, type StagePart } from './devops-exercise';
import { DriftRuleFields } from './drift-form';
import styles from './devops-explorer.module.css';

/*
 * OPS14: the exercise box of an exercise about a drift (D9): the box of every devops exercise, with the checks of drift-check.ts, the
 * fields of a rule on weeks and what the rule did. A file of its own, so the other lessons do not download it.
 */
const taskOf = (e: DevopsExercise) => e.kind === 'alert-rule' && 'drift' in e.plan ? e.plan : undefined;

function RuleFields({ id, exercise, content, values, set }: StagePart & { id: string; set: (key: string, value: string) => void }) {
  const task = taskOf(exercise);
  if (!task) return null;
  const s = driftById(content, task.drift);
  return <>
    <p className={styles.facts}>要抓到的事：{s.incidents!.filter(i => task.incidents.includes(i.id)).map(i => `「${i.label}」（第 ${i.start + 1}–${i.end} ${s.windowLabel}）`).join('、')}。</p>
    <p className={styles.facts}>條件：{driftConstraintTexts(s, task.constraints).join('；')}。</p>
    <DriftRuleFields id={id} scenario={s} values={values} set={set}/>
  </>;
}
function RuleResults({ exercise, content, values }: StagePart) {
  const task = taskOf(exercise);
  if (!task) return null;
  const s = driftById(content, task.drift), { rule } = readDriftRule(s, values);
  if (!rule) return null;
  const r = evaluateDrift(s, rule, task.incidents), wrong = r.intervals.filter(iv => !iv.incident);
  return <p className={styles.facts}>你的規則評估的結果：{r.incidents.map(i => `「${i.label}」${i.detectedAt === undefined ? '沒有通知' : `在${weekText(s, i.detectedAt)}通知`}`).join('；')}；誤報 {r.falseAlerts} 次{wrong.length ? `（${wrong.map(iv => weekText(s, iv.start)).join('、')}）` : ''}。</p>;
}

const STAGE: ExerciseStage = { checks: driftChecks, Fields: RuleFields, Results: RuleResults, note: '按「檢查」時，用你的規則把每一週重新評估一次，再檢查每個條件；符合條件的規則都會通過，但沒有事情時也常常在觸發（超過四分之一的時間）的不算。',
  blanksNote: 'PSI 填三位小數（例如 0.228），比例填到小數一位（例如 40.5%），週次填數字（例如 12）。' };
/** Blanks that are all names: nothing about decimals. */
const NAMES: ExerciseStage = { ...STAGE, blanksNote: '照題目列出的名稱填，不用加引號。' };
const named = (e: DevopsExercise) => e.kind === 'table' && e.blanks.every(b => b.query.task === 'drift' && ['kind', 'action'].includes(b.query.metric));
export const DriftExerciseBox = (p: { exercise: DevopsExercise; content: DevopsLessonContent }) => <DevopsExerciseBox {...p} stage={named(p.exercise) ? NAMES : STAGE}/>;
