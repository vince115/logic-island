import type { LessonContent } from '@/content/curriculum/schema';
import type { MlDataset } from '@/lib/ml/data';
import { blanksOf, datasetOf, type MlExercise, type MlExplorer } from '@/lib/ml/lesson';
import { BayesExplorerView, ClassificationExplorerView, DataExplorerView, EnsembleExplorerView, MlExerciseBox, RegressionExplorerView, TreeExplorerView } from './ml-lazy';
import { Rich } from './rich';
import styles from './curriculum.module.css';

/*
 * ENG-ML1a: the ml-explorer capability's part of a lesson page, for both bodies (an ml-explorer lesson's activity body
 * and a python-code lesson's program body): the explorers by id, for the sections that show them, and the exercises.
 */
export function mlExamples(content: LessonContent): [string, React.ReactNode][] {
  const ml = content.ml;
  return ml ? ml.explorers.map(x => [x.id, <MlExplorerView key={x.id} explorer={x} dataset={datasetOf(ml, x.dataset)}/>]) : [];
}
function MlExplorerView({ explorer: x, dataset }: { explorer: MlExplorer; dataset: MlDataset }) {
  switch (x.type) {
    case 'regression': return <RegressionExplorerView explorer={x} dataset={dataset}/>;
    case 'classification': return <ClassificationExplorerView explorer={x} dataset={dataset}/>;
    case 'bayes': return <BayesExplorerView explorer={x} dataset={dataset}/>;
    case 'tree': return <TreeExplorerView explorer={x} dataset={dataset}/>;
    case 'ensemble': return <EnsembleExplorerView explorer={x} dataset={dataset}/>;
    default: return <DataExplorerView explorer={x} dataset={dataset}/>;
  }
}

/** What the exercises check, said once above them. */
export const ML_EXERCISE_NOTICE = '資料練習的答案由課內的示意資料當場算出（統計量、切分、前處理與模型分數），再和你的答案比對；數字容許題目說明的誤差。分類題依每一項的理由判斷。';

export function MlExerciseView({ exercise }: { exercise: MlExercise }) {
  return <article className={styles.exercise} aria-labelledby={`${exercise.id}-title`}>
    <h3 id={`${exercise.id}-title`}>{exercise.title}</h3>
    <p><Rich text={exercise.statement}/></p>
    <MlExerciseBox exercise={exercise}/>
    <details className={styles.details}><summary>提示（{exercise.hints.length}）</summary><ul>{exercise.hints.map(h => <li key={h}><Rich text={h}/></li>)}</ul></details>
    <details className={styles.details}><summary>常見錯誤（{exercise.mistakes.length}）</summary><ul>{exercise.mistakes.map(m => <li key={m.why}><Rich text={m.why}/></li>)}</ul></details>
    <details className={styles.details}><summary>參考解答</summary>
      {exercise.kind === 'choice' ? <p>答案：<Rich text={exercise.options[exercise.answer]}/></p>
        : exercise.kind === 'classify' ? <ul>{exercise.items.map(i => <li key={i.id}><Rich text={i.text}/>：{exercise.categories[i.answer]}。<Rich text={i.why}/></li>)}</ul>
        : <ul>{blanksOf(exercise).map(b => <li key={b.id}><Rich text={b.label}/>：<code>{b.answer}</code></li>)}</ul>}
      <p><Rich text={exercise.explanation}/></p>
    </details>
  </article>;
}
