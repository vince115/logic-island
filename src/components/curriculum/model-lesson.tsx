import type { LessonContent } from '@/content/curriculum/schema';
import { fixedContext, itemLabel } from '@/lib/model/check';
import { ruleDef, ruleLabel } from '@/lib/model/rules';
import type { ModelContext, ModelDiagramExample, ModelExercise, ModelFailure, ModelLessonContent, ModelNotation } from '@/lib/model/types';
import { exampleContext, exampleViolations } from '@/lib/model/validate';
import { ImpactList } from './model-component-view';
import { ModelDiagramView, ModelLegend } from './model-diagram';
import { ModelEditorBox } from './model-lazy';
import { Rich } from './rich';
import styles from './curriculum.module.css';

/*
 * MD1: the model-diagram capability's part of a lesson page. Example diagrams are drawn here on the server (SVG and text
 * version, no client code) and shown in sections by id; an example that shows a mistake on purpose lists the rules it
 * breaks, as the engine finds them (never written in the lesson). The exercises' editor loads lazily (model-lazy.tsx),
 * only on the lessons that have one.
 * MD2: an example reads the lesson's other examples (a DFD's level, numbers and balance come from the diagram it
 * refines), and an exercise shows its fixed diagrams read-only above the editor. MD4: a sequence diagram example that
 * says `play` lets the reader step through a scenario's messages (the editor's lazy chunk, model-sequence-player.tsx).
 * MD5: a state machine that says `play` lets the reader send it events (model-state-player.tsx). MD6: an example may name
 * elements whose change it follows (`impact`).
 */

/** Element id → the labels of the rules it breaks. */
function violationMap(notation: ModelDiagramExample['diagram']['notation'], failures: readonly ModelFailure[]) {
  const out = new Map<string, string[]>();
  for (const f of failures) for (const el of f.elements ?? []) out.set(el, [...out.get(el) ?? [], ruleLabel(notation, f.rule)]);
  return out;
}

export function ModelDiagramExampleView({ example, context }: { example: ModelDiagramExample; context?: ModelContext }) {
  const n = example.diagram.notation, failures = exampleViolations(example, context);
  return <div className={styles.example}>
    <h3>{example.title}</h3>
    <p className={styles.muted}><Rich text={example.description}/></p>
    {failures.length > 0 && <div role="note">
      <p>這張圖刻意示範錯誤。網站檢查出的問題：</p>
      <ul className={styles.list}>{[...new Set(failures.map(f => f.rule))].map(rule => <li key={rule}>
        <strong>{ruleLabel(n, rule)}</strong>：{failures.filter(f => f.rule === rule).map(f => f.message).join('')}
        {ruleDef(rule)?.note && <span className={styles.muted}>（{ruleDef(rule)!.note}）</span>}
      </li>)}</ul>
    </div>}
    <ModelDiagramView diagram={example.diagram} title={example.title} at={example.at} violations={violationMap(n, failures)} context={context}/>
    {example.impact && <ImpactList diagram={example.diagram} names={example.impact}/>}
    {example.play ? <><ModelLegend notation={n}/><ModelEditorBox play={example.diagram} title={example.title}/></> : <ModelLegend notation={n}/>}
  </div>;
}

export function modelExamples(content: LessonContent): [string, React.ReactNode][] {
  const examples = content.models?.diagrams ?? [], context = exampleContext(examples);
  return examples.map(d => [d.id, <ModelDiagramExampleView key={d.id} example={d} context={context}/>]);
}

/** What the exercises check, said once above them (the use-case wording, kept as it was published with MD1). */
export const MODEL_EXERCISE_NOTICE = '建模練習依圖的結構檢查：先看記法的規則，再看題目列出的需求。標明「本課的規則」的，是本站為了教學與自動檢查而比記法本身嚴格的限制，不是所有場合都必須遵守；其餘是記法本身的規定。元素依名稱比對（不分大小寫與全形半形），關聯不分方向，include、extend 與一般化要看方向。不通過時會說出是哪一條規則或需求、你的圖裡哪些元素不對，但不會直接給答案。';
const NOTICE_HEAD = '建模練習依圖的結構檢查：先看記法的規則，再看題目列出的需求。標明「本課的規則」的，是本站為了教學與自動檢查而比記法本身嚴格的限制，不是所有場合都必須遵守；其餘是記法本身的規定。元素依名稱比對（不分大小寫與全形半形）';
const NOTICE_TAIL = '不通過時會說出是哪一條規則或需求、你的圖裡哪些元素不對，但不會直接給答案。';
const NOTICE_EDGES: Record<ModelNotation, string> = {
  'use-case': '關聯不分方向，include、extend 與一般化要看方向',
  bpmn: '順序流與訊息流要看方向，條件與訊息依名稱比對',
  dfd: '資料流要看方向，資料名稱依名稱比對',
  class: '關聯不分方向，其他關係要看方向，多重性依兩端的範圍比對（* 與 0..* 相同），成員依名稱與參數比對',
  sequence: '訊息要看送出者、接收者與順序，訊息的文字依名稱比對',
  activity: '控制流要看方向，守衛依名稱比對',
  state: '轉移要看方向，事件、守衛與動作依名稱比對',
  component: '每種關係都要看種類與方向，說明依名稱比對',
  sitemap: '上下層關係要看哪一頁在上',
};

/** MD2: the notice for the notations a lesson's exercises use (exactly MODEL_EXERCISE_NOTICE for use-case only). */
export function modelExerciseNotice(models: ModelLessonContent | undefined): string {
  const notations = [...new Set((models?.exercises ?? []).map(e => e.solution.notation))];
  if (!notations.length) return '';
  return `${NOTICE_HEAD}，${notations.map(n => NOTICE_EDGES[n]).join('；')}。${NOTICE_TAIL}`;
}

export function ModelExerciseView({ exercise }: { exercise: ModelExercise }) {
  const others = exercise.alternatives?.length ?? 0;
  return <article className={styles.exercise} aria-labelledby={`${exercise.id}-title`}>
    <h3 id={`${exercise.id}-title`}>{exercise.title}</h3>
    <p><Rich text={exercise.statement}/></p>
    <p className={styles.muted}>{exercise.solution.notation === 'sitemap' ? '從詞庫選一頁，再選它的「上一層」，新增到網站地圖裡；改選別的上一層，這一頁會連同它底下的頁面一起移動。' : '從詞庫選一個詞與它要畫成的種類新增元素，再選關係的種類與兩端把元素連起來；'}不需要拖曳，圖由網站自動排版，下方的文字版隨每次修改更新。詞庫裡有些詞不需要畫進圖裡。{exercise.members?.length ? '類別的屬性與操作從成員庫選，加進它所屬的類別；成員庫裡也可能有不需要的成員。' : exercise.solution.notation === 'sequence' ? '循序圖的關係是訊息，依時間由上往下排列，用「上移／下移」調整順序；片段包住連續的幾則訊息。' : exercise.solution.notation === 'state' ? '狀態圖的關係是轉移：選它從哪個狀態到哪個狀態，再選讓它發生的事件；一個狀態可以有到自己的轉移。' : exercise.solution.notation === 'component' ? '架構圖的關係從主動的一方指向對方；圖上有層時，用「上移／下移」調整層的上下順序。' : ''}</p>
    {exercise.fixed?.map(f => <ModelDiagramView key={f.id} diagram={f.diagram} title={f.title} context={fixedContext(exercise)}/>)}
    <ModelEditorBox exercise={exercise}/>
    <details className={styles.details}><summary>提示（{exercise.hints.length}）</summary><ul>{exercise.hints.map(h => <li key={h}><Rich text={h}/></li>)}</ul></details>
    <details className={styles.details}><summary>常見錯誤（{exercise.mistakes.length}）</summary><ul>{exercise.mistakes.map(m => <li key={m.why}>
      <Rich text={m.why}/>（違反：{itemLabel(exercise, m.rule)}）</li>)}</ul></details>
    <details className={styles.details}><summary>參考答案</summary>
      <ModelDiagramView diagram={exercise.solution} title={`${exercise.title}：參考答案`} context={fixedContext(exercise)}/>
      {others > 0 && <p className={styles.muted}>另外還有 {others} 種畫法同樣正確；符合每一條規則與需求的圖都會通過。</p>}
      <p><Rich text={exercise.explanation}/></p>
    </details>
  </article>;
}
